/**
 * Parse argv flags.
 * Supports: --scope project|user, --global/-g, --agent <id|id1,id2|all|none>,
 *           --target <dir>, --scaffold / --no-scaffold, --knowledge-root <path>,
 *           --preset <minimal|standard|service|frontend|a,b>,
 *           --force/-f, --dry-run, --full, --paths
 */
export function parseArgs(argv) {
	const flags = {
		force: false,
		dryRun: false,
		full: false,
		paths: false,
		scaffold: null, // null = ask if TTY, true = --scaffold, false = --no-scaffold
		knowledgeRoot: null,
		preset: null,
		scope: "project",
		scopeExplicit: false,
		agent: null,
		targets: [],
		positional: [],
	};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === "--force" || a === "-f") flags.force = true;
		else if (a === "--dry-run") flags.dryRun = true;
		else if (a === "--full") flags.full = true;
		else if (a === "--paths") flags.paths = true;
		else if (a === "--scaffold") flags.scaffold = true;
		else if (a === "--no-scaffold") flags.scaffold = false;
		else if (a === "--global" || a === "-g") {
			flags.scope = "user";
			flags.scopeExplicit = true;
		} else if (a === "--scope") {
			const v = argv[++i];
			if (v !== "project" && v !== "user") throw new Error(`invalid --scope ${v}`);
			flags.scope = v;
			flags.scopeExplicit = true;
		} else if (a.startsWith("--scope=")) {
			const v = a.slice(8);
			if (v !== "project" && v !== "user") throw new Error(`invalid --scope ${v}`);
			flags.scope = v;
			flags.scopeExplicit = true;
		} else if (a === "--agent") {
			const v = argv[++i];
			if (!v) throw new Error("--agent requires a value");
			flags.agent = v;
		} else if (a.startsWith("--agent=")) {
			flags.agent = a.slice(8);
		} else if (a === "--target") {
			const v = argv[++i];
			if (!v) throw new Error("--target requires a directory path");
			flags.targets.push(v);
		} else if (a.startsWith("--target=")) {
			const v = a.slice(9);
			if (!v) throw new Error("--target requires a directory path");
			flags.targets.push(v);
		} else if (a === "--knowledge-root") {
			const v = argv[++i];
			if (!v) throw new Error("--knowledge-root requires a path");
			flags.knowledgeRoot = v;
		} else if (a.startsWith("--knowledge-root=")) {
			const v = a.slice(17);
			if (!v) throw new Error("--knowledge-root requires a path");
			flags.knowledgeRoot = v;
		} else if (a === "--preset") {
			const v = argv[++i];
			if (!v) throw new Error("--preset requires a value");
			flags.preset = v;
		} else if (a.startsWith("--preset=")) {
			flags.preset = a.slice(9);
		} else if (a.startsWith("-")) {
			throw new Error(`unknown flag: ${a}`);
		} else {
			flags.positional.push(a);
		}
	}
	return flags;
}
