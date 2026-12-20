import { resolve, join } from "node:path";
import { existsSync } from "node:fs";
import { parseArgs } from "../core/args.js";
import {
	resolveInstallTargets,
	discoverInstalledTargets,
} from "../core/agent-detection.js";
import { planInstall, applyInstall } from "../core/install-manager.js";
import { readManifest } from "../core/manifest.js";

/** Safe upgrade of installed skill(s). Auto-discovers installed adapters + customTargets. */
export function runUpdate(argv) {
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
		console.log(
			`No installed skill found (scope=${flags.scope}). Run: pk init${flags.scope === "user" ? " --scope user" : ""}`,
		);
		process.exit(1);
	}

	let exit = 0;
	for (const t of targets) {
		const hasSkill = existsSync(join(t.dir, "SKILL.md"));
		const hasManifest = !!readManifest(t.dir);
		if (!existsSync(t.dir) || (!hasSkill && !hasManifest)) {
			console.log(`[${t.agent}] not installed: ${t.dir} (run pk init first)`);
			exit = 1;
			continue;
		}
		if (hasSkill && !hasManifest) {
			console.log(`[${t.agent}] legacy install without manifest — adopting via safe plan`);
		}
		const plan = planInstall(t.dir, { force: flags.force });
		const result = applyInstall(t.dir, plan, {
			scope: flags.scope,
			agent: t.agent,
			dryRun: flags.dryRun,
		});
		const n = (result.wrote || result.wouldWrite || []).length;
		console.log(`[${t.agent}] update ${flags.dryRun ? "(dry-run) " : ""}→ ${t.dir}`);
		console.log(`  write=${n} conflicts=${plan.conflicts.length}`);
		for (const c of plan.conflicts) console.log(`  ! ${c.rel}`);
		if (plan.hasConflicts && !flags.force) exit = 2;
	}
	if (exit) process.exit(exit);
}
