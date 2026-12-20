import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "../core/args.js";
import { skillRoot } from "../paths.js";

const WORKFLOW_DIR = join(skillRoot, "workflows");

export function listWorkflows() {
	if (!existsSync(WORKFLOW_DIR)) return [];
	return readdirSync(WORKFLOW_DIR)
		.filter((f) => f.endsWith(".md"))
		.map((f) => f.replace(/\.md$/, ""))
		.sort();
}

/**
 * Pure terminal / agent-agnostic entry point.
 * Prints paths or full markdown prompt so any CLI agent, web AI, or human
 * can run the workflow without installing .cursor/skills/.
 */
export function buildPromptOutput(workflow, { full = false, paths = false } = {}) {
	const available = listWorkflows();
	const skillFile = join(skillRoot, "SKILL.md");

	if (!workflow) {
		const lines = [
			"Available workflows (use: pk prompt <workflow> [--paths|--full]):",
			...available.map((w) => `  - ${w}`),
			"",
			`SKILL.md: ${skillFile}`,
			`Skill dir: ${skillRoot}`,
		];
		return lines.join("\n");
	}

	if (!available.includes(workflow)) {
		throw new Error(
			`unknown workflow: ${workflow}. Available: ${available.join(", ")}`,
		);
	}

	const wfFile = join(WORKFLOW_DIR, `${workflow}.md`);
	if (paths) {
		return [skillFile, wfFile].join("\n");
	}

	if (full) {
		const skillText = readFileSync(skillFile, "utf8");
		const wfText = readFileSync(wfFile, "utf8");
		return [
			`# Project Knowledge — ${workflow}`,
			"",
			`<!-- Source: ${skillFile} -->`,
			skillText.trim(),
			"",
			"---",
			"",
			`<!-- Source: ${wfFile} -->`,
			wfText.trim(),
		].join("\n");
	}

	const lines = [
		`Follow the Project Knowledge workflow "${workflow}" for the current repository:`,
		`1. Read entry rules: ${skillFile}`,
		`2. Read workflow:    ${wfFile}`,
		`3. Read references on demand from: ${join(skillRoot, "references")}`,
		"",
		"Hard constraints:",
		"- Analysis authorization != write authorization.",
		workflow === "init"
			? "- HARD-STOP: output the Init review package only; do NOT create knowledge files until approved."
			: "- Do NOT modify knowledge files unless explicitly authorized for this task.",
	];
	return lines.join("\n");
}

export function runPrompt(argv) {
	const flags = parseArgs(argv);
	const wf = flags.positional[0];
	console.log(
		buildPromptOutput(wf, {
			full: flags.full,
			paths: flags.paths,
		}),
	);
}
