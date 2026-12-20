import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { existsSync } from "node:fs";
import { skillRoot } from "../paths.js";
import {
	readProjectConfig,
	resolveKnowledgeRoot,
} from "../core/project-config.js";

/**
 * Lint project knowledge docs. Not an install check (see pk doctor).
 * Exit 0 with message if knowledge not initialized.
 */
export function runCheck(argv) {
	const projectRoot = process.cwd();
	const explicit = argv.find((a) => !a.startsWith("-"));
	const cfg = readProjectConfig(projectRoot);
	const knowledgeRoot = explicit
		? resolve(explicit)
		: resolveKnowledgeRoot(projectRoot, cfg) || resolve("docs/project-knowledge");

	if (!existsSync(knowledgeRoot)) {
		console.log(`Knowledge not initialized (missing ${knowledgeRoot}).`);
		console.log("This is not a CLI install failure. Use: pk doctor");
		console.log("After Agent+human knowledge init, re-run: pk check");
		process.exit(0);
	}

	const script = join(skillRoot, "scripts", "check-knowledge-docs.mjs");
	if (!existsSync(script)) throw new Error(`check script missing: ${script}`);
	const r = spawnSync(process.execPath, [script, knowledgeRoot], {
		stdio: "inherit",
		cwd: projectRoot,
	});
	process.exit(r.status ?? 1);
}
