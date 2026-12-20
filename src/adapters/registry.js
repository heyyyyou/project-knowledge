import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const SKILL_NAME = "project-knowledge";

const IGNORED_DOTDIRS = new Set([
	".git",
	".hg",
	".svn",
	".npm",
	".pnpm",
	".yarn",
	".cache",
	".local",
	".ssh",
	".gnupg",
	".vscode",
	".vscode-insiders",
	".idea",
	".project-knowledge",
	".github", // handled explicitly by copilot
	".config", // scanned separately one level deeper
]);

/**
 * Known mainstream Agent skill conventions.
 * Unknown tools with `.<tool>/skills/` or `.<tool>/agent/skills/` are picked up
 * automatically by runtime scanning — no CLI change required.
 */
const KNOWN_SPECS = [
	{
		id: "cursor",
		label: "Cursor",
		projectRel: [".cursor", "skills", SKILL_NAME],
		userRel: [".cursor", "skills", SKILL_NAME],
		detectProject: [[".cursor"]],
		detectUser: [[".cursor"]],
	},
	{
		id: "claude",
		label: "Claude Code",
		projectRel: [".claude", "skills", SKILL_NAME],
		userRel: [".claude", "skills", SKILL_NAME],
		detectProject: [[".claude"]],
		detectUser: [[".claude"]],
	},
	{
		id: "agents",
		label: "Agent Skills (通用标准)",
		projectRel: [".agents", "skills", SKILL_NAME],
		userRel: [".agents", "skills", SKILL_NAME],
		detectProject: [[".agents"]],
		detectUser: [[".agents"]],
	},
	{
		id: "codex",
		label: "Codex CLI",
		projectRel: [".codex", "skills", SKILL_NAME],
		userRel: [".codex", "skills", SKILL_NAME],
		detectProject: [[".codex"]],
		detectUser: [[".codex"]],
	},
	{
		id: "opencode",
		label: "OpenCode",
		projectRel: [".opencode", "skills", SKILL_NAME],
		userRel: [".config", "opencode", "skills", SKILL_NAME],
		detectProject: [[".opencode"]],
		detectUser: [[".config", "opencode"], [".opencode"]],
	},
	{
		id: "windsurf",
		label: "Windsurf",
		projectRel: [".windsurf", "skills", SKILL_NAME],
		userRel: [".codeium", "windsurf", "skills", SKILL_NAME],
		detectProject: [[".windsurf"]],
		detectUser: [[".codeium", "windsurf"], [".windsurf"]],
	},
	{
		id: "copilot",
		label: "GitHub Copilot",
		projectRel: [".github", "skills", SKILL_NAME],
		userRel: [".copilot", "skills", SKILL_NAME],
		detectProject: [[".github", "skills"], [".github", "copilot-instructions.md"]],
		detectUser: [[".copilot"]],
	},
	{
		id: "gemini",
		label: "Gemini CLI",
		projectRel: [".gemini", "skills", SKILL_NAME],
		userRel: [".gemini", "skills", SKILL_NAME],
		detectProject: [[".gemini"]],
		detectUser: [[".gemini"]],
	},
	{
		id: "cline",
		label: "Cline",
		projectRel: [".cline", "skills", SKILL_NAME],
		userRel: [".cline", "skills", SKILL_NAME],
		detectProject: [[".cline"]],
		detectUser: [[".cline"]],
	},
	{
		id: "roo",
		label: "Roo Code",
		projectRel: [".roo", "skills", SKILL_NAME],
		userRel: [".roo", "skills", SKILL_NAME],
		detectProject: [[".roo"]],
		detectUser: [[".roo"]],
	},
	{
		id: "trae",
		label: "Trae",
		projectRel: [".trae", "skills", SKILL_NAME],
		userRel: [".trae", "skills", SKILL_NAME],
		detectProject: [[".trae"]],
		detectUser: [[".trae"]],
	},
	{
		id: "kiro",
		label: "Kiro",
		projectRel: [".kiro", "skills", SKILL_NAME],
		userRel: [".kiro", "skills", SKILL_NAME],
		detectProject: [[".kiro"]],
		detectUser: [[".kiro"]],
	},
	{
		id: "pi",
		label: "Pi",
		projectRel: [".pi", "skills", SKILL_NAME],
		userRel: [".pi", "agent", "skills", SKILL_NAME],
		detectProject: [[".pi"]],
		detectUser: [[".pi"]],
	},
];

function isDir(p) {
	try {
		return statSync(p).isDirectory();
	} catch {
		return false;
	}
}

function makeAdapterFromSpec(spec, { detected, source, homeDir }) {
	return {
		id: spec.id,
		label: spec.label,
		relativeDir: spec.projectRel.join("/"),
		detected,
		source,
		skillInstallDir({ scope, projectRoot }) {
			if (scope === "user") {
				return join(homeDir, ...spec.userRel);
			}
			return join(projectRoot, ...spec.projectRel);
		},
	};
}

/**
 * Scan a root directory (projectRoot or homeDir) for `.<name>/skills`
 * or `.<name>/agent/skills` (plus `<home>/.config/<name>/skills`).
 */
function scanRootForSkillDirs(rootDir, { isHome = false } = {}) {
	const found = [];
	if (!rootDir || !existsSync(rootDir)) return found;
	let entries = [];
	try {
		entries = readdirSync(rootDir);
	} catch {
		return found;
	}

	for (const name of entries) {
		if (!name.startsWith(".") || name.length < 2) continue;
		if (IGNORED_DOTDIRS.has(name)) continue;
		const full = join(rootDir, name);
		if (!isDir(full)) continue;

		const id = name.slice(1).toLowerCase();
		if (!/^[a-z0-9][a-z0-9._-]*$/.test(id)) continue;

		if (isDir(join(full, "skills"))) {
			found.push({ id, dotName: name, sub: ["skills"], inConfig: false });
		} else if (isDir(join(full, "agent", "skills"))) {
			found.push({ id, dotName: name, sub: ["agent", "skills"], inConfig: false });
		}
	}

	if (isHome) {
		const cfgDir = join(rootDir, ".config");
		if (isDir(cfgDir)) {
			try {
				for (const name of readdirSync(cfgDir)) {
					const full = join(cfgDir, name);
					if (!isDir(full)) continue;
					const id = name.toLowerCase();
					if (!/^[a-z0-9][a-z0-9._-]*$/.test(id)) continue;
					if (isDir(join(full, "skills"))) {
						found.push({ id, dotName: `.${id}`, sub: ["skills"], inConfig: true, configName: name });
					}
				}
			} catch {
				/* ignore */
			}
		}
	}

	return found;
}

/**
 * Build full adapter list = known mainstream agents + dynamically scanned
 * unknown `.<tool>/skills` directories in projectRoot and homeDir.
 */
export function scanAgentAdapters(projectRoot, { homeDir = homedir() } = {}) {
	const byId = new Map();

	for (const spec of KNOWN_SPECS) {
		const hitProject =
			!!projectRoot &&
			spec.detectProject.some((segs) => existsSync(join(projectRoot, ...segs)));
		const hitUser = spec.detectUser.some((segs) => existsSync(join(homeDir, ...segs)));
		byId.set(
			spec.id,
			makeAdapterFromSpec(spec, {
				detected: hitProject || hitUser,
				source: "known",
				homeDir,
			}),
		);
	}

	const scanned = [
		...scanRootForSkillDirs(projectRoot, { isHome: false }),
		...scanRootForSkillDirs(homeDir, { isHome: true }),
	];

	for (const item of scanned) {
		if (byId.has(item.id)) continue;
		const spec = {
			id: item.id,
			label: `${item.id} (scanned)`,
			projectRel: [item.dotName, ...item.sub, SKILL_NAME],
			userRel: item.inConfig
				? [".config", item.configName, ...item.sub, SKILL_NAME]
				: [item.dotName, ...item.sub, SKILL_NAME],
		};
		byId.set(
			item.id,
			makeAdapterFromSpec(spec, {
				detected: true,
				source: "scanned",
				homeDir,
			}),
		);
	}

	return [...byId.values()];
}
