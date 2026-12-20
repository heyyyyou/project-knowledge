import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MANIFEST_NAME = ".pk-manifest.json";
export const LEGACY_INSTALL = "INSTALL.json";

export function manifestPath(installDir) {
	return join(installDir, MANIFEST_NAME);
}

export function readManifest(installDir) {
	const p = manifestPath(installDir);
	if (!existsSync(p)) return null;
	return JSON.parse(readFileSync(p, "utf8"));
}

export function writeManifest(installDir, manifest) {
	writeFileSync(manifestPath(installDir), JSON.stringify(manifest, null, 2) + "\n");
}

export function createManifest({ version, scope, agent, managedFiles }) {
	return {
		tool: "project-knowledge",
		version,
		scope,
		agent,
		installedAt: new Date().toISOString(),
		managedFiles,
	};
}
