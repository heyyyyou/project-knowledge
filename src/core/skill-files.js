import { readdirSync, statSync, readFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { hashBuffer, hashFile } from "./hash.js";
import { skillRoot } from "../paths.js";
import { MANIFEST_NAME, LEGACY_INSTALL } from "./manifest.js";

const SKIP_NAMES = new Set([MANIFEST_NAME, LEGACY_INSTALL, "INSTALL.json"]);

function walkFiles(dir, base = dir, out = []) {
	for (const name of readdirSync(dir)) {
		if (SKIP_NAMES.has(name)) continue;
		const p = join(dir, name);
		const st = statSync(p);
		if (st.isDirectory()) walkFiles(p, base, out);
		else out.push(relative(base, p).replaceAll("\\", "/"));
	}
	return out;
}

/** Relative paths of bundled skill files. */
export function listBundledSkillFiles() {
	if (!existsSync(skillRoot)) throw new Error(`skill root missing: ${skillRoot}`);
	return walkFiles(skillRoot).sort();
}

export function bundledFileAbsolute(rel) {
	return join(skillRoot, rel);
}

export function bundledFileHash(rel) {
	return hashFile(bundledFileAbsolute(rel));
}

export function readBundledFile(rel) {
	return readFileSync(bundledFileAbsolute(rel));
}

/** All files under installDir (relative), excluding manifest. */
export function listInstallDirFiles(installDir) {
	if (!existsSync(installDir)) return [];
	return walkFiles(installDir).sort();
}
