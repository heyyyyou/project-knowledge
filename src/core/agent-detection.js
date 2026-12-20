import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { scanAgentAdapters } from "../adapters/registry.js";
import { readManifest } from "./manifest.js";
import { readProjectConfig } from "./project-config.js";

export function detectAgents(projectRoot, opts) {
	return scanAgentAdapters(projectRoot, opts);
}

export function listAdapters(projectRoot, opts) {
	return scanAgentAdapters(projectRoot, opts).map((a) => a.id);
}

/**
 * Resolve install targets from agent spec and/or explicit --target dirs.
 * - agent="none" → []
 * - agent="all"  → all detected (known + dynamically scanned) adapters
 * - agent="cursor,workbuddy" → comma-separated list of known or scanned ids
 * - customTargets → arbitrary directories (agent="custom")
 */
export function resolveInstallTargets({
	agent,
	customTargets = [],
	scope,
	projectRoot,
	homeDir,
}) {
	const all = scanAgentAdapters(projectRoot, { homeDir });
	const byId = new Map(all.map((a) => [a.id, a]));
	const out = [];
	const seenDirs = new Set();

	const pushUnique = (entry) => {
		const norm = resolve(entry.dir);
		if (seenDirs.has(norm)) return;
		seenDirs.add(norm);
		out.push({ ...entry, dir: norm });
	};

	if (agent && agent !== "none") {
		if (agent === "all") {
			for (const ad of all) {
				if (ad.detected) {
					pushUnique({
						agent: ad.id,
						dir: ad.skillInstallDir({ scope, projectRoot }),
					});
				}
			}
		} else {
			const parts = String(agent)
				.split(",")
				.map((s) => s.trim().toLowerCase())
				.filter(Boolean);
			for (const id of parts) {
				if (id === "none") continue;
				const ad = byId.get(id);
				if (!ad) {
					throw new Error(
						`unsupported agent: ${id}. Available: ${[...byId.keys()].join(", ")}, all, none (or pass --target <dir>)`,
					);
				}
				pushUnique({
					agent: ad.id,
					dir: ad.skillInstallDir({ scope, projectRoot }),
				});
			}
		}
	}

	for (const raw of customTargets) {
		const dir = resolve(projectRoot, raw);
		pushUnique({ agent: "custom", dir, custom: true });
	}

	return out;
}

/** Return all registered + scanned adapter targets (plus recorded customTargets in project scope). */
export function allAdapterTargets({ scope, projectRoot, homeDir }) {
	const all = scanAgentAdapters(projectRoot, { homeDir });
	const out = all.map((ad) => ({
		agent: ad.id,
		dir: ad.skillInstallDir({ scope, projectRoot }),
	}));
	if (scope === "project" && projectRoot) {
		const cfg = readProjectConfig(projectRoot);
		for (const relOrAbs of cfg?.customTargets || []) {
			out.push({
				agent: "custom",
				dir: resolve(projectRoot, relOrAbs),
				custom: true,
			});
		}
	}
	return out;
}

/** Discover adapters/custom dirs that already have a manifest or SKILL.md installed. */
export function discoverInstalledTargets({ scope, projectRoot, homeDir }) {
	return allAdapterTargets({ scope, projectRoot, homeDir }).filter(
		(t) => !!readManifest(t.dir) || existsSync(join(t.dir, "SKILL.md")),
	);
}
