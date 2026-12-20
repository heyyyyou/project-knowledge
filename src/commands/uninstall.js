import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { parseArgs } from "../core/args.js";
import {
	resolveInstallTargets,
	discoverInstalledTargets,
} from "../core/agent-detection.js";
import { planUninstall, applyUninstall } from "../core/install-manager.js";

export function runUninstall(argv) {
	const flags = parseArgs(argv);
	const projectRoot = resolve(flags.positional[0] || process.cwd());
	const targets =
		flags.agent || flags.targets.length
			? resolveInstallTargets({
					agent: flags.agent,
					customTargets: flags.targets,
					scope: flags.scope,
					projectRoot,
				})
			: discoverInstalledTargets({
					scope: flags.scope,
					projectRoot,
				});

	if (targets.length === 0) {
		console.log(`Nothing to uninstall (scope=${flags.scope}).`);
		console.log("Note: project knowledge docs and .project-knowledge/config.json are never deleted.");
		return;
	}

	for (const t of targets) {
		if (!existsSync(t.dir)) {
			console.log(`[${t.agent}] nothing to uninstall: ${t.dir}`);
			continue;
		}
		const plan = planUninstall(t.dir);
		if (plan.error) {
			console.log(`[${t.agent}] ${t.dir}: ${plan.error} (refusing blind delete)`);
			continue;
		}
		const result = applyUninstall(t.dir, plan, { dryRun: flags.dryRun });
		console.log(`[${t.agent}] uninstall ${flags.dryRun ? "(dry-run) " : ""}→ ${t.dir}`);
		console.log(`  remove managed intact: ${(result.removed || result.wouldRemove || []).length}`);
		console.log(`  preserve: ${plan.preserve.length}`);
		for (const p of plan.preserve) console.log(`    keep ${p.rel} (${p.reason})`);
	}
	console.log("Note: project knowledge docs and .project-knowledge/config.json are never deleted.");
}
