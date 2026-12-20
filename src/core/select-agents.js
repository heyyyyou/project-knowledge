import { createInterface } from "node:readline/promises";

/**
 * Build the default compact menu list:
 * all detected/scanned agents + generic "agents" standard (if not already included).
 */
export function compactMenuOptions(allOptions) {
	const list = allOptions.filter((o) => o.detected);
	const hasGeneric = list.some((o) => o.id === "agents");
	if (!hasGeneric) {
		const g = allOptions.find((o) => o.id === "agents");
		if (g) list.push(g);
	}
	return list;
}

/**
 * Pure parser for interactive selection input.
 * Returns { kind: "expand" | "custom" | "select", ids?: string[] }
 */
export function parseAgentSelection(rawInput, visibleOptions, allOptions, defaultIds) {
	const text = (rawInput ?? "").trim().toLowerCase();
	if (!text) return { kind: "select", ids: [...defaultIds] };
	if (text === "a" || text === "more") return { kind: "expand" };
	if (text === "c" || text === "custom") return { kind: "custom" };
	if (text === "0" || text === "none") return { kind: "select", ids: ["none"] };
	if (text === "all") {
		const det = allOptions.filter((o) => o.detected).map((o) => o.id);
		return { kind: "select", ids: det.length ? det : ["none"] };
	}

	const parts = text
		.split(/[,\s]+/)
		.map((s) => s.trim())
		.filter(Boolean);
	const out = [];
	const seen = new Set();

	for (const p of parts) {
		if (p === "0" || p === "none") return { kind: "select", ids: ["none"] };
		let matched = null;
		const num = Number(p);
		if (Number.isInteger(num) && num >= 1 && num <= visibleOptions.length) {
			matched = visibleOptions[num - 1].id;
		} else {
			const byId = allOptions.find((o) => o.id === p);
			if (byId) matched = byId.id;
		}
		if (!matched) {
			throw new Error(`invalid selection: "${p}"`);
		}
		if (!seen.has(matched)) {
			seen.add(matched);
			out.push(matched);
		}
	}
	return { kind: "select", ids: out.length ? out : [...defaultIds] };
}

function printMenu(visible, { expanded, totalCount, scope }) {
	console.log(`Scanned environment — select target Agent(s) (scope=${scope}):`);
	visible.forEach((opt, idx) => {
		const tag =
			opt.source === "scanned"
				? " [scanned]"
				: opt.detected
					? " [detected]"
					: "";
		console.log(`  [${idx + 1}] ${opt.label.padEnd(28)} ${opt.relativeDir}${tag}`);
	});
	if (!expanded && visible.length < totalCount) {
		console.log(`  [a] ${"Show all known agents".padEnd(28)} (${totalCount} total)`);
	}
	console.log(`  [c] ${"Custom directory".padEnd(28)} (enter any skill install path)`);
	console.log(
		`  [0] ${"None / CLI only".padEnd(28)} (no skill copy; only config & pk prompt/check)`,
	);
}

/**
 * Interactive openspec-style picker backed by live scan results.
 * Returns { agentIds: string[], customTargets: string[] }.
 */
export async function promptSelectAgents({ options, scope }) {
	const detectedIds = options.filter((o) => o.detected).map((o) => o.id);
	const defaultIds = detectedIds.length ? detectedIds : ["none"];
	const defaultLabel = defaultIds.join(",");

	let expanded = false;
	let visible = compactMenuOptions(options);
	if (visible.length === 0) {
		visible = options;
		expanded = true;
	}

	const rl = createInterface({ input: process.stdin, output: process.stdout });
	try {
		while (true) {
			printMenu(visible, { expanded, totalCount: options.length, scope });
			const answer = await rl.question(
				`Choose numbers/names (e.g. 1,2), 'all', 'a', 'c', or 0 [Enter = ${defaultLabel}]: `,
			);
			let parsed;
			try {
				parsed = parseAgentSelection(answer, visible, options, defaultIds);
			} catch (e) {
				console.log(`  ${e.message} — try again.\n`);
				continue;
			}
			if (parsed.kind === "expand") {
				expanded = true;
				visible = options;
				console.log("");
				continue;
			}
			if (parsed.kind === "custom") {
				const rawPath = (
					await rl.question("Enter target skill directory (relative to project or absolute): ")
				).trim();
				if (!rawPath) {
					console.log("  empty path — cancelled.\n");
					continue;
				}
				return { agentIds: [], customTargets: [rawPath] };
			}
			return { agentIds: parsed.ids, customTargets: [] };
		}
	} finally {
		rl.close();
	}
}
