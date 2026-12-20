#!/usr/bin/env node
/**
 * Generic knowledge-base lint (no deps).
 * Usage (repo root):
 *   node <path>/check-knowledge-docs.mjs [knowledgeRoot]
 * Default: docs/project-knowledge
 *
 * Optional: knowledgeRoot/project-knowledge.config.md may contain
 *   成稿禁链模式: pattern1|pattern2
 * If absent, private-link check is skipped (portable).
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve, dirname, relative } from "node:path";

const REPO = resolve(process.cwd());
const PK = resolve(REPO, process.argv[2] || "docs/project-knowledge");

if (!existsSync(PK)) {
	console.error(`knowledge root not found: ${PK}`);
	process.exit(2);
}

function loadBanRegex() {
	const cfg = join(PK, "project-knowledge.config.md");
	if (!existsSync(cfg)) return null;
	const t = readFileSync(cfg, "utf8");
	const m = t.match(/成稿禁链模式\s*[:：]\s*(.+)/);
	if (!m) return null;
	try {
		return new RegExp(m[1].trim());
	} catch {
		console.error("invalid 成稿禁链模式 regex in project-knowledge.config.md");
		process.exit(2);
	}
}

const BAN = loadBanRegex();
const files = [];
const walk = (d) => {
	for (const e of readdirSync(d, { withFileTypes: true })) {
		const p = join(d, e.name);
		if (e.isDirectory()) walk(p);
		else if (e.name.endsWith(".md")) files.push(p);
	}
};
walk(PK);

const skipMeta = (f) =>
	/(?:^|[/\\])(README|INDEX|project-knowledge\.config)\.md$|[/\\]templates[/\\]/.test(f);
const content = files.filter((f) => !skipMeta(f));
const issues = [];

for (const f of content) {
	const t = readFileSync(f, "utf8");
	const rel = relative(PK, f).replaceAll("\\", "/");
	const fm = t.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!fm) {
		issues.push(`missing frontmatter ${rel}`);
		continue;
	}
	for (const k of ["title:", "status:", "last_verified:"]) {
		if (!fm[1].includes(k)) issues.push(`missing ${k} ${rel}`);
	}
	if (!/代码定位/.test(t)) issues.push(`missing 代码定位 section ${rel}`);
	if (BAN && BAN.test(t)) issues.push(`forbidden link pattern ${rel}`);
	for (const m of fm[1].matchAll(/^\s*-\s+(\S+\.md)\s*$/gm)) {
		const target = resolve(dirname(f), m[1]);
		if (!existsSync(target)) issues.push(`broken related ${rel} -> ${m[1]}`);
	}
}

const indexPath = join(PK, "INDEX.md");
if (existsSync(indexPath)) {
	const idx = readFileSync(indexPath, "utf8");
	for (const m of idx.matchAll(/^\|\s*([a-zA-Z0-9_./-]+\.md)\s*\|/gm)) {
		if (!existsSync(join(PK, m[1]))) issues.push(`INDEX missing file ${m[1]}`);
	}
}

if (issues.length) {
	console.error(`check-knowledge-docs: ${issues.length} issue(s)`);
	for (const i of issues) console.error(`  - ${i}`);
	process.exit(1);
}
console.log(
	`check-knowledge-docs: ok (${content.length} content files; ban=${BAN ? "on" : "off"})`,
);
