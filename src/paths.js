import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Package root (…/project-knowledge) */
export const packageRoot = join(__dirname, "..");

/** Bundled multi-agent skill directory */
export const skillRoot = join(packageRoot, "skill");

/** User Cursor skills home (kept for path compatibility; adapters handle other agents) */
export function cursorSkillsHome() {
	return join(homedir(), ".cursor", "skills");
}

export function projectSkillDir(projectRoot) {
	return join(projectRoot, ".cursor", "skills", "project-knowledge");
}

export function globalSkillDir() {
	return join(cursorSkillsHome(), "project-knowledge");
}
