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
 * Prints portable prompts or paths. A project-capable AI needs the current
 * repository; this command does not execute the workflow or modify files.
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
	const scope = [
		`Task: apply project-knowledge (${workflow}) to the current consuming project.`,
		"Use the project files for evidence; do not assume this prompt proves anything about them.",
		"",
	];
	if (paths) {
		return [skillFile, wfFile].join("\n");
	}

	if (full) {
		const skillText = readFileSync(skillFile, "utf8").replace(/\r\n/g, "\n");
		const frontmatter = skillText.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[0] ?? "";
		const fmLines = frontmatter.split("\n");
		const start = fmLines.findIndex((line) => line.startsWith("description:"));
		const next = fmLines.findIndex((line, idx) => idx > start && /^\S/.test(line));
		const end = next < 0 ? fmLines.length : next;
		let description = start < 0 ? "" : fmLines[start].replace(/^description:[ \t]*[>|][-+]?[ \t]*/, "");
		for (let i = start + 1; i < end; i++) description += " " + fmLines[i].trim();
		description = description.replace(/\s+/g, " ").trim();
		const wfText = readFileSync(wfFile, "utf8");
		return [
			`# Project Knowledge — ${workflow}`,
			"",
			"## Skill entry",
			"",
			"---",
			"name: project-knowledge",
			"description: |",
			...(description ?? "").split(/\n/).map((line) => `  ${line}`),
			"---",
			"",
			skillText.replace(frontmatter, "").trim(),
			"",
			"---",
			"",
			`## Workflow — ${workflow}`,
			"",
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
	const text = buildPromptOutput(wf, { full: flags.full, paths: flags.paths });
	const task = wf && !flags.paths ? [
		`Task: apply project-knowledge (${wf}) to the current consuming project.`,
		"Use the project files for evidence; do not assume this prompt proves anything about them.",
		"",
	].join("\n") : "";
	console.log(task + text);
}
