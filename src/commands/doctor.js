import { resolve, join } from "node:path";
import { existsSync } from "node:fs";
import { parseArgs } from "../core/args.js";
import {
	detectAgents,
	resolveInstallTargets,
	allAdapterTargets,
} from "../core/agent-detection.js";
import { toolkitVersion, verifyIntegrity, planInstall } from "../core/install-manager.js";
import { readManifest } from "../core/manifest.js";
import {
	readProjectConfig,
	detectExistingKnowledgeBase,
	configPath,
} from "../core/project-config.js";
import { packageRoot, skillRoot } from "../paths.js";

export function runDoctor(argv) {
	const flags = parseArgs(argv);
	const projectRoot = resolve(flags.positional[0] || process.cwd());
	const ver = toolkitVersion();

	console.log("Project Knowledge Toolkit\n");
	console.log("CLI");
	console.log(`  ✓ Installed: ${ver}`);
	console.log(`  ✓ Package: ${packageRoot}`);
	console.log(`  ${existsSync(skillRoot) ? "✓" : "✗"} Bundled skill: ${skillRoot}`);

	const allAgents = detectAgents(projectRoot);
	const detected = allAgents.filter((a) => a.detected);
	console.log(`\nAgents (detected ${detected.length} / ${allAgents.length} scanned+known)`);
	if (detected.length === 0) {
		console.log("  - None detected (CLI-only mode works via: pk prompt init)");
	} else {
		for (const a of detected) {
			const tag = a.source === "scanned" ? " [scanned]" : "";
			console.log(`  ✓ ${a.id.padEnd(12)} (${a.label}) ${a.relativeDir}${tag}`);
		}
	}

	console.log("\nSkill");
	let skillOk = true;
	const scopes = flags.scopeExplicit ? [flags.scope] : ["project", "user"];
	try {
		let anyInstalled = false;
		for (const scope of scopes) {
			const targets =
				flags.agent || flags.targets.length
					? resolveInstallTargets({
							agent: flags.agent,
							customTargets: flags.targets,
							scope,
							projectRoot,
						})
					: allAdapterTargets({ scope, projectRoot });

			for (const t of targets) {
				const man = readManifest(t.dir);
				const hasSkill = existsSync(join(t.dir, "SKILL.md"));
				if (!man && !hasSkill) continue;
				anyInstalled = true;
				if (!man && hasSkill) {
					console.log(`  ! Legacy install (${scope}/${t.agent}, no .pk-manifest.json): ${t.dir}`);
					console.log(`    run: pk update --scope ${scope} --agent ${t.agent}`);
					continue;
				}
				const integ = verifyIntegrity(t.dir);
				console.log(`  ✓ Installed (${scope}/${t.agent}): ${t.dir}`);
				console.log(`    Manifest: v${man.version} scope=${man.scope} agent=${man.agent}`);
				if (integ.missingCount) {
					console.log(`    ✗ Missing managed files: ${integ.missingCount}`);
					skillOk = false;
				} else {
					console.log(`    ✓ Managed files present`);
				}
				if (integ.modifiedCount) {
					console.log(
						`    ! User-modified managed files: ${integ.modifiedCount} (ok — not an install failure)`,
					);
				} else {
					console.log(`    ✓ Files match manifest hashes`);
				}
				const plan = planInstall(t.dir, { force: false });
				const pending = plan.actions.filter((a) => a.op === "write").length;
				if (pending) {
					console.log(
						`    ! Toolkit updates available: ${pending} — pk update --scope ${scope}`,
					);
				}
			}
		}
		if (!anyInstalled) {
			console.log("  - No Agent skill directory installed (CLI-only mode works via: pk prompt init)");
		}
	} catch (e) {
		console.log(`  ✗ ${e.message}`);
		skillOk = false;
	}

	console.log("\nProject Knowledge");
	const cfg = readProjectConfig(projectRoot);
	const kb = detectExistingKnowledgeBase(projectRoot);
	if (cfg) {
		console.log(`  ✓ Config: ${configPath(projectRoot)}`);
		console.log(`  - agent(s): ${cfg.agent ?? "none"}`);
	} else {
		console.log(`  - Config: absent (${configPath(projectRoot)})`);
	}
	if (kb.initialized) {
		console.log(
			`  ✓ Initialized (${kb.source}): ${kb.knowledgeRoot} (${kb.contentFileCount} content doc(s))`,
		);
	} else if (kb.scaffolded) {
		console.log(
			`  ✓ Scaffolded (${kb.source}): ${kb.knowledgeRoot} (0 content docs yet — ready to write)`,
		);
	} else {
		console.log(`  - Not initialized (not an install failure)`);
	}

	console.log(`\nResult: ${skillOk ? "Installation healthy" : "Installation has problems"}`);
	if (!skillOk) process.exit(1);
}
