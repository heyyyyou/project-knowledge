import {
	existsSync,
	mkdirSync,
	writeFileSync,
	unlinkSync,
	rmSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { readFileSync } from "node:fs";
import { packageRoot } from "../paths.js";
import { hashFile } from "./hash.js";
import {
	readManifest,
	writeManifest,
	createManifest,
	MANIFEST_NAME,
	LEGACY_INSTALL,
} from "./manifest.js";
import {
	listBundledSkillFiles,
	bundledFileHash,
	readBundledFile,
	listInstallDirFiles,
} from "./skill-files.js";

export function toolkitVersion() {
	try {
		return JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")).version;
	} catch {
		return "0.0.0";
	}
}

/**
 * Plan install/upgrade into installDir.
 * Returns { actions, conflicts, keptUser, removedFromTool, summary }
 */
export function planInstall(installDir, { force = false } = {}) {
	const bundled = listBundledSkillFiles();
	const bundledSet = new Set(bundled);
	const manifest = readManifest(installDir);
	const onDisk = listInstallDirFiles(installDir);
	const onDiskSet = new Set(onDisk);

	const actions = []; // { rel, op: 'write'|'skip'|'conflict' }
	const conflicts = [];
	const keptUser = [];
	const removedFromTool = [];

	const managed = manifest?.managedFiles || {};

	for (const rel of bundled) {
		const target = join(installDir, rel);
		const toolHash = bundledFileHash(rel);
		const diskHash = hashFile(target);

		if (!existsSync(target)) {
			actions.push({ rel, op: "write", reason: "missing", toolHash });
			continue;
		}

		const prev = managed[rel];
		if (prev?.installedHash) {
			if (diskHash === prev.installedHash) {
				if (diskHash === toolHash) {
					actions.push({ rel, op: "skip", reason: "unchanged" });
				} else {
					actions.push({ rel, op: "write", reason: "safe-update", toolHash });
				}
			} else if (diskHash === toolHash) {
				// user coincidentally matches new tool — adopt
				actions.push({ rel, op: "skip", reason: "already-matches-tool", toolHash });
			} else if (force) {
				actions.push({ rel, op: "write", reason: "force-overwrite", toolHash });
			} else {
				actions.push({ rel, op: "conflict", reason: "user-modified" });
				conflicts.push({ rel, diskHash, installedHash: prev.installedHash, toolHash });
			}
			continue;
		}

		// No manifest entry (legacy or first adopt)
		if (diskHash === toolHash) {
			actions.push({ rel, op: "skip", reason: "matches-tool", toolHash });
		} else if (force) {
			actions.push({ rel, op: "write", reason: "force-overwrite", toolHash });
		} else if (!manifest) {
			// first install over non-empty without manifest: treat as conflict if different
			actions.push({ rel, op: "conflict", reason: "exists-different-no-manifest" });
			conflicts.push({ rel, diskHash, installedHash: null, toolHash });
		} else {
			// manifest exists but file not managed — user file colliding with new tool path
			actions.push({ rel, op: "conflict", reason: "user-file-collision" });
			conflicts.push({ rel, diskHash, installedHash: null, toolHash });
		}
	}

	for (const rel of onDisk) {
		if (bundledSet.has(rel)) continue;
		if (rel === MANIFEST_NAME || rel === LEGACY_INSTALL) continue;
		keptUser.push(rel);
	}

	if (manifest?.managedFiles) {
		for (const rel of Object.keys(manifest.managedFiles)) {
			if (!bundledSet.has(rel)) {
				removedFromTool.push(rel);
			}
		}
	}

	return {
		actions,
		conflicts,
		keptUser,
		removedFromTool,
		bundledCount: bundled.length,
		hasConflicts: conflicts.length > 0,
	};
}

export function applyInstall(installDir, plan, { scope, agent, dryRun = false } = {}) {
	const writes = plan.actions.filter((a) => a.op === "write");
	const managedFiles = {};

	// Start from previous managed that still exist in bundle and weren't conflict-left
	const prev = readManifest(installDir)?.managedFiles || {};
	for (const a of plan.actions) {
		if (a.op === "conflict") {
			// keep old installedHash if any so future upgrades still detect user edit
			if (prev[a.rel]) managedFiles[a.rel] = { ...prev[a.rel], conflict: true };
			continue;
		}
		const toolHash = a.toolHash || bundledFileHash(a.rel);
		if (a.op === "write" || a.op === "skip") {
			managedFiles[a.rel] = { installedHash: toolHash };
		}
	}

	if (dryRun) {
		return {
			dryRun: true,
			wouldWrite: writes.map((w) => w.rel),
			conflicts: plan.conflicts,
			keptUser: plan.keptUser,
			removedFromTool: plan.removedFromTool,
		};
	}

	if (plan.hasConflicts && writes.length === 0 && plan.actions.every((a) => a.op !== "write")) {
		// only conflicts / skips — still refresh manifest for skips
	}

	mkdirSync(installDir, { recursive: true });
	for (const a of writes) {
		const abs = join(installDir, a.rel);
		mkdirSync(dirname(abs), { recursive: true });
		writeFileSync(abs, readBundledFile(a.rel));
		managedFiles[a.rel] = { installedHash: bundledFileHash(a.rel) };
	}

	// For skips that match tool, ensure managedFiles has hash
	for (const a of plan.actions) {
		if (a.op === "skip" && !managedFiles[a.rel]) {
			managedFiles[a.rel] = { installedHash: a.toolHash || bundledFileHash(a.rel) };
		}
	}

	const version = toolkitVersion();
	const manifest = createManifest({
		version,
		scope,
		agent,
		managedFiles,
	});
	writeManifest(installDir, manifest);

	const legacy = join(installDir, LEGACY_INSTALL);
	if (existsSync(legacy)) {
		try {
			unlinkSync(legacy);
		} catch {
			/* ignore */
		}
	}

	return {
		dryRun: false,
		wrote: writes.map((w) => w.rel),
		skipped: plan.actions.filter((a) => a.op === "skip").map((a) => a.rel),
		conflicts: plan.conflicts,
		keptUser: plan.keptUser,
		removedFromTool: plan.removedFromTool,
		installDir,
		version,
	};
}

/**
 * Uninstall managed files that still match installedHash.
 */
export function planUninstall(installDir) {
	const manifest = readManifest(installDir);
	if (!manifest) {
		return { error: "no-manifest", filesToRemove: [], preserve: [] };
	}
	const filesToRemove = [];
	const preserve = [];
	for (const [rel, meta] of Object.entries(manifest.managedFiles || {})) {
		const abs = join(installDir, rel);
		const diskHash = hashFile(abs);
		if (!existsSync(abs)) continue;
		if (diskHash === meta.installedHash) filesToRemove.push(rel);
		else preserve.push({ rel, reason: "user-modified" });
	}
	const extras = listInstallDirFiles(installDir).filter(
		(rel) =>
			rel !== MANIFEST_NAME &&
			!(manifest.managedFiles || {})[rel],
	);
	for (const rel of extras) preserve.push({ rel, reason: "user-added" });

	return { filesToRemove, preserve, manifest };
}

export function applyUninstall(installDir, plan, { dryRun = false, removeDirIfEmpty = true } = {}) {
	if (plan.error) throw new Error(`cannot uninstall: ${plan.error}`);
	if (dryRun) {
		return { dryRun: true, wouldRemove: plan.filesToRemove, preserve: plan.preserve };
	}
	for (const rel of plan.filesToRemove) {
		const abs = join(installDir, rel);
		try {
			unlinkSync(abs);
		} catch {
			/* ignore */
		}
		// prune empty dirs lightly — skip for simplicity
	}
	const remaining = {};
	for (const p of plan.preserve) {
		if (p.reason === "user-modified" && plan.manifest.managedFiles[p.rel]) {
			remaining[p.rel] = plan.manifest.managedFiles[p.rel];
		}
	}
	if (Object.keys(remaining).length === 0 && plan.preserve.filter((p) => p.reason === "user-added").length === 0) {
		const mp = join(installDir, MANIFEST_NAME);
		if (existsSync(mp)) unlinkSync(mp);
		if (removeDirIfEmpty) {
			const left = listInstallDirFiles(installDir);
			if (left.length === 0) {
				try {
					rmSync(installDir, { recursive: true, force: true });
				} catch {
					/* ignore */
				}
			}
		}
	} else {
		writeManifest(
			installDir,
			createManifest({
				version: plan.manifest.version,
				scope: plan.manifest.scope,
				agent: plan.manifest.agent,
				managedFiles: remaining,
			}),
		);
	}
	return {
		dryRun: false,
		removed: plan.filesToRemove,
		preserve: plan.preserve,
		installDir,
	};
}

export function verifyIntegrity(installDir) {
	const manifest = readManifest(installDir);
	if (!manifest) {
		return { ok: false, reason: "no-manifest", issues: [] };
	}
	const issues = [];
	for (const [rel, meta] of Object.entries(manifest.managedFiles || {})) {
		const abs = join(installDir, rel);
		if (!existsSync(abs)) {
			issues.push({ rel, kind: "missing" });
			continue;
		}
		const disk = hashFile(abs);
		if (disk !== meta.installedHash) {
			issues.push({ rel, kind: "modified" });
		}
	}
	return {
		ok: issues.filter((i) => i.kind === "missing").length === 0,
		version: manifest.version,
		scope: manifest.scope,
		agent: manifest.agent,
		issues,
		modifiedCount: issues.filter((i) => i.kind === "modified").length,
		missingCount: issues.filter((i) => i.kind === "missing").length,
	};
}
