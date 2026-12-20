import { resolve, join } from "node:path";
import { existsSync } from "node:fs";
import { parseArgs } from "../core/args.js";
import {
	readProjectConfig,
	detectExistingKnowledgeBase,
	configPath,
} from "../core/project-config.js";
import {
	resolveInstallTargets,
	discoverInstalledTargets,
} from "../core/agent-detection.js";
import { readManifest } from "../core/manifest.js";

export function runStatus(argv) {
	const flags = parseArgs(argv);
	const projectRoot = resolve(flags.positional[0] || process.cwd());

	console.log(`Project: ${projectRoot}`);
	const cfg = readProjectConfig(projectRoot);
	const kb = detectExistingKnowledgeBase(projectRoot);

	if (!cfg) {
		console.log("Config: absent");
	} else {
		console.log(`Config: ${configPath(projectRoot)}`);
		console.log(`  agent: ${cfg.agent}`);
		if (cfg.customTargets?.length) {
			console.log(`  customTargets: ${cfg.customTargets.join(", ")}`);
		}
		console.log(`  documentationSources: ${(cfg.documentationSources || []).length}`);
	}

	if (kb.initialized) {
		console.log(
			`Knowledge: initialized (${kb.source}) @ ${kb.knowledgeRoot} (${kb.contentFileCount} content doc(s))`,
		);
	} else if (kb.scaffolded) {
		console.log(
			`Knowledge: scaffolded (${kb.source}) @ ${kb.knowledgeRoot} (0 content docs yet)`,
		);
	} else {
		console.log("Knowledge: not initialized");
	}

	console.log("\nSkill installs (this project scope):");
	try {
		const targets =
			flags.agent || flags.targets.length
				? resolveInstallTargets({
						agent: flags.agent,
						customTargets: flags.targets,
						scope: "project",
						projectRoot,
					})
				: discoverInstalledTargets({ scope: "project", projectRoot });

		if (targets.length === 0) {
			console.log("  (none installed in project scope)");
		} else {
			for (const t of targets) {
				const m = readManifest(t.dir);
				const legacy = !m && existsSync(join(t.dir, "SKILL.md"));
				const state = m ? `v${m.version}` : legacy ? "legacy (no manifest)" : "not installed";
				console.log(`  ${t.agent.padEnd(12)}: ${state} @ ${t.dir}`);
			}
		}
	} catch (e) {
		console.log(`  ${e.message}`);
	}
}
