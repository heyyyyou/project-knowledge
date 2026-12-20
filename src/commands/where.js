import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { packageRoot, skillRoot } from "../paths.js";
import {
	detectAgents,
	discoverInstalledTargets,
} from "../core/agent-detection.js";
import { configPath } from "../core/project-config.js";

export function runWhere() {
	const projectRoot = resolve(process.cwd());
	console.log(`packageRoot: ${packageRoot}`);
	console.log(`skillRoot:   ${skillRoot}`);
	if (existsSync(join(skillRoot, "SKILL.md"))) {
		console.log(`skillEntry:  ${join(skillRoot, "SKILL.md")}`);
	}

	const all = detectAgents(projectRoot);
	const detected = all.filter((a) => a.detected);
	console.log(`detected agents (${detected.length} / ${all.length} total):`);
	for (const a of detected) {
		const tag = a.source === "scanned" ? " [scanned]" : "";
		console.log(`  ${a.id.padEnd(12)}: ${a.relativeDir}${tag}`);
	}

	for (const scope of ["project", "user"]) {
		const installed = discoverInstalledTargets({ scope, projectRoot });
		console.log(`installed skills (${scope}):`);
		if (installed.length === 0) {
			console.log("  (none)");
		} else {
			for (const t of installed) {
				console.log(`  ${t.agent.padEnd(12)}: ${t.dir}`);
			}
		}
	}

	console.log(
		`projectConfig: ${configPath(projectRoot)} ${existsSync(configPath(projectRoot)) ? "(present)" : "(absent)"}`,
	);
}
