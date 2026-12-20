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
const args = process.argv.slice(2);
const rootArg = args.indexOf("--");
const explicitRoot = args.find((arg, idx) => (!arg.startsWith("--") || (rootArg >= 0 && idx > rootArg)));
const PK = resolve(REPO, explicitRoot || "docs/project-knowledge");

if (!existsSync(PK)) {
	console.error(`knowledge root not found: ${PK}`);
	process.exit(2);
}

function loadBanRegex() {
	const cfg = join(PK, "project-knowledge.config.md");
	if (!existsSync(cfg)) return null;
	const t = readFileSync(cfg, "utf8");
	const row = t.split(/\r?\n/).find((line) => line.trim().startsWith("|") && line.split("|").map((cell) => cell.trim())[1] === "成稿禁链模式");
	if (!row) return null;
	const pattern = row.split("|")[2].trim().replace(/^`(.*)`$/, "$1");
	if (!pattern || /[<>]|（可选|无则|pattern1/i.test(pattern)) return null;
	try {
		return new RegExp(pattern);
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

const metaFiles = new Set(["README.md", "INDEX.md", "project-knowledge.config.md"].map((name) => join(PK, name)));
const content = files.filter((f) => !metaFiles.has(f) && !relative(PK, f).split(/[\\/]/).includes("templates"));
const issues = [];
const linked = (target, file, seen) => {
	if (seen.has(target)) return [];
	seen.add(target);
	if (!existsSync(target)) return [`broken link ${relative(PK, file).replaceAll("\\", "/")} -> ${relative(PK, target).replaceAll("\\", "/")}`];
	if (files.includes(target)) return [...checkTarget(target, seen, false)];
	return [];
};

const checkTarget = (f, seen, full) => {
	const t = readFileSync(f, "utf8");
	const rel = relative(PK, f).replaceAll("\\", "/");
	const problems = [];
	const fm = t.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
	if (!fm) return [`missing frontmatter ${rel}`];
	if (!full) {
		for (const k of ["title", "status", "last_verified"]) {
			if (!new RegExp(`^${k}:\\s*["']?\\S`, "m").test(fm[1])) problems.push(`missing ${k} ${rel}`);
		}
		const date = fm[1].match(/^last_verified:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m);
		if (!date || isNaN(Date.parse(date[1])) || new Date(`${date[1]}T00:00:00Z`).toISOString().slice(0, 10) !== date[1]) {
			problems.push(`invalid last_verified date ${rel}`);
		}
		if (!/^##\s+(?:\d+\.\s*)?代码定位/m.test(t.split(/^#[ \t]+.*$/m).slice(1).join("\n"))) problems.push(`missing 代码定位 section ${rel}`);
		if (BAN && (BAN.global ? new RegExp(BAN.source, BAN.flags.replaceAll("g", "")) : BAN).test(t)) problems.push(`forbidden link pattern ${rel}`);
	}
	const fmRefs = fm[1].match(/^related:\s*\[([^\]]*)\]/m);
	if (fmRefs) {
		for (const raw of fmRefs[1].split(",").map((x) => x.trim()).filter(Boolean)) {
			const def = raw.match(/^(['"])(.*)\1$/);
			const target = def ? def[2] : raw;
			if (!def && !/\.md$/.test(target)) problems.push(`unquoted related entry ${rel} -> ${raw}`);
			else problems.push(...linked(resolve(dirname(f), target), f, seen));
		}
	}
	let related = false;
	let inFence = false;
	const lines = t.split(/\r?\n/);
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; continue; }
		if (inFence) continue;
		if (/^related\s*:\s*$/.test(line)) related = true;
		else if (related && /^\s+- ([^\s]+)\s*$/.exec(line)) {
			const ref = line.match(/^\s+- ([^\s]+)\s*$/)[1];
			if (!/\.md$/i.test(ref)) problems.push(`unquoted related entry ${rel} -> ${ref}`);
			else problems.push(...linked(resolve(dirname(f), ref), f, seen));
		} else if (related && /^\S/.test(line)) related = false;
		if (!/\[[^\]]+\]\([^)]*\)|^\[[^\]]+\]:\s*\S|^\[[^\]]+\]:\s*$/.test(line) && !/^\s{0,3}\[related\d+\]\s*:/.test(line)) continue;
		const references = /^\[[^\]]+\]:\s*$/.test(line) ? lines[i + 1]?.trim() ?? "" : line;
		// Only literal relative file references are portable. Fenced examples and template syntax are skipped.
		for (const m of references.matchAll(/\[[^\]]+\]\(([^)]+)\)|^(?:\[[^\]]+\]:\s*|\[related\d+\]:\s*)(\S+)/g)) {
			let target = (m[1] ?? m[2]).trim().split(/\s+/)[0].replace(/^<|>$/g, "").split(/[?#]/)[0];
			if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || /\\|\[|\{|{%/.test(target)) continue;
			try { target = decodeURIComponent(target); } catch { problems.push(`invalid link encoding ${rel} -> ${target}`); continue; }
			try { problems.push(...linked(resolve(dirname(f), target), f, seen)); }
			catch { problems.push(`invalid link ${rel} -> ${target}`); }
		}
	}
	return problems;
};

for (const f of content) {
	issues.push(...checkTarget(f, new Set(), false));
}

const indexPath = join(PK, "INDEX.md");
if (existsSync(indexPath)) {
	const idx = readFileSync(indexPath, "utf8");
	for (const m of idx.matchAll(/^\s*\|\s*([^|]+)/gm)) {
		const item = m[1].trim().match(/^(?:\[[^\]]+\]\(([^)]+)\)|`([^`]+\.md)`|([^\s]+\.md))$/);
		if (!item) continue;
		const link = item[1] ?? item[2] ?? item[3];
		if (/^[a-z][a-z0-9+.-]*:|[<>\\]|\[|\{|{%/.test(link)) continue;
		issues.push(...linked(resolve(PK, link), indexPath, new Set([indexPath])));
	}
}

if (issues.length) {
	const unique = [...new Set(issues)];
	console.error(`check-knowledge-docs: ${unique.length} issue(s)`);
	for (const i of unique) console.error(`  - ${i}`);
	process.exit(1);
}
console.log(
	`check-knowledge-docs: ok (${content.length} content files; ban=${BAN ? "on" : "off"})`,
);
