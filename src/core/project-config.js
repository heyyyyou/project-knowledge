import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

export const CONFIG_DIR = ".project-knowledge";
export const CONFIG_FILE = "config.json";

export function configDir(projectRoot) {
	return join(projectRoot, CONFIG_DIR);
}

export function configPath(projectRoot) {
	return join(configDir(projectRoot), CONFIG_FILE);
}

function countKnowledgeContentDocs(rootDir) {
	if (!existsSync(rootDir)) return 0;
	let count = 0;
	const walk = (d) => {
		let entries = [];
		try {
			entries = readdirSync(d, { withFileTypes: true });
		} catch {
			return;
		}
		for (const e of entries) {
			const p = join(d, e.name);
			if (e.isDirectory()) {
				if (e.name === "templates") continue;
				walk(p);
			} else if (e.name.endsWith(".md")) {
				if (
					e.name === "README.md" ||
					e.name === "INDEX.md" ||
					e.name === "project-knowledge.config.md"
				) {
					continue;
				}
				count++;
			}
		}
	};
	walk(rootDir);
	return count;
}

function inspectKnowledgeDir(dir) {
	if (!existsSync(dir)) return { hasEntry: false, hasScaffoldPair: false, count: 0 };
	const hasReadme = existsSync(join(dir, "README.md"));
	const hasIndex = existsSync(join(dir, "INDEX.md"));
	const count = countKnowledgeContentDocs(dir);
	return {
		hasEntry: hasReadme || hasIndex,
		hasScaffoldPair: hasReadme && hasIndex,
		count,
	};
}

/**
 * Read-only check whether the repository already has a knowledge base or scaffold.
 * - initialized: has >= 1 content doc (or config.initialized === true with existing dir)
 * - scaffolded:  has README.md + INDEX.md (or config.scaffolded === true with existing dir)
 * - empty dir with neither does NOT count.
 */
export function detectExistingKnowledgeBase(projectRoot) {
	const cfg = readProjectConfig(projectRoot);
	if (cfg?.initialized && cfg?.knowledgeRoot) {
		const abs = join(projectRoot, cfg.knowledgeRoot);
		if (existsSync(abs)) {
			return {
				initialized: true,
				scaffolded: true,
				source: "config",
				knowledgeRoot: cfg.knowledgeRoot.replaceAll("\\", "/"),
				absRoot: abs,
				contentFileCount: countKnowledgeContentDocs(abs),
			};
		}
	}

	const candidates = [];
	if (cfg?.knowledgeRoot) candidates.push(cfg.knowledgeRoot);
	candidates.push("docs/project-knowledge");

	for (const rel of [...new Set(candidates)]) {
		const abs = join(projectRoot, rel);
		const info = inspectKnowledgeDir(abs);
		if (info.hasEntry && info.count >= 1) {
			return {
				initialized: true,
				scaffolded: true,
				source: "existing-dir",
				knowledgeRoot: rel.replaceAll("\\", "/"),
				absRoot: abs,
				contentFileCount: info.count,
			};
		}
		if (info.hasScaffoldPair || (cfg?.scaffolded && cfg?.knowledgeRoot === rel && existsSync(abs))) {
			return {
				initialized: false,
				scaffolded: true,
				source: cfg?.scaffolded ? "config" : "existing-scaffold",
				knowledgeRoot: rel.replaceAll("\\", "/"),
				absRoot: abs,
				contentFileCount: info.count,
			};
		}
	}

	return {
		initialized: false,
		scaffolded: false,
		source: null,
		knowledgeRoot: cfg?.knowledgeRoot ?? null,
		absRoot: null,
		contentFileCount: 0,
	};
}

export function defaultConfig({
	agent = "none",
	agents = [],
	customTargets = [],
	initialized = false,
	scaffolded = false,
	knowledgeRoot = null,
	documentationSources = [],
} = {}) {
	const list = agents.length ? agents : agent && agent !== "none" ? [agent] : [];
	const cfg = {
		version: 1,
		initialized,
		scaffolded: initialized || scaffolded,
		agent: list.length ? list.join(",") : customTargets.length ? "custom" : "none",
		agents: list,
		knowledgeRoot,
		documentationSources,
		projectAdaptation: null,
	};
	if (customTargets.length) cfg.customTargets = customTargets;
	return cfg;
}

export function readProjectConfig(projectRoot) {
	const p = configPath(projectRoot);
	if (!existsSync(p)) return null;
	return JSON.parse(readFileSync(p, "utf8"));
}

/**
 * Create config if missing (auto-adopting an existing knowledge base or newly created scaffold).
 * Never overwrites user fields.
 */
export function ensureProjectConfig(
	projectRoot,
	{
		agent = "none",
		agents = [],
		customTargets = [],
		knowledgeRoot = null,
		documentationSources = [],
		scaffolded = false,
		dryRun = false,
	} = {},
) {
	const p = configPath(projectRoot);
	const detectedKb = detectExistingKnowledgeBase(projectRoot);
	const normalizedCustom = customTargets.map((t) => {
		const rel = relative(projectRoot, t);
		return rel && !rel.startsWith("..") ? rel.replaceAll("\\", "/") : t;
	});

	const resolvedKnowledgeRoot =
		knowledgeRoot || (detectedKb.initialized || detectedKb.scaffolded ? detectedKb.knowledgeRoot : null);
	const resolvedScaffolded = Boolean(scaffolded || detectedKb.scaffolded || detectedKb.initialized);

	if (existsSync(p)) {
		const existing = readProjectConfig(projectRoot);
		let changed = false;
		let adopted = false;

		if (normalizedCustom.length) {
			const merged = [...new Set([...(existing.customTargets || []), ...normalizedCustom])];
			if (merged.length !== (existing.customTargets || []).length) {
				existing.customTargets = merged;
				changed = true;
			}
		}
		if (!existing.initialized && detectedKb.initialized) {
			existing.initialized = true;
			adopted = true;
			changed = true;
		}
		if (!existing.scaffolded && resolvedScaffolded) {
			existing.scaffolded = true;
			changed = true;
		}
		if (!existing.knowledgeRoot && resolvedKnowledgeRoot) {
			existing.knowledgeRoot = resolvedKnowledgeRoot;
			changed = true;
		}
		if (documentationSources.length && (!existing.documentationSources || existing.documentationSources.length === 0)) {
			existing.documentationSources = documentationSources;
			changed = true;
		}
		if (changed && !dryRun) {
			writeFileSync(p, JSON.stringify(existing, null, 2) + "\n");
		}
		return { created: false, adopted, path: p, config: existing, detectedKb };
	}

	const config = defaultConfig({
		agent,
		agents,
		customTargets: normalizedCustom,
		initialized: detectedKb.initialized,
		scaffolded: resolvedScaffolded,
		knowledgeRoot: resolvedKnowledgeRoot,
		documentationSources,
	});
	if (dryRun) {
		return {
			created: false,
			adopted: detectedKb.initialized,
			dryRun: true,
			wouldCreate: p,
			config,
			detectedKb,
		};
	}
	mkdirSync(configDir(projectRoot), { recursive: true });
	writeFileSync(p, JSON.stringify(config, null, 2) + "\n");
	return {
		created: true,
		adopted: detectedKb.initialized,
		path: p,
		config,
		detectedKb,
	};
}

export function resolveKnowledgeRoot(projectRoot, config) {
	if (config?.knowledgeRoot) {
		return join(projectRoot, config.knowledgeRoot);
	}
	const fallback = join(projectRoot, "docs", "project-knowledge");
	if (existsSync(fallback)) return fallback;
	return null;
}
