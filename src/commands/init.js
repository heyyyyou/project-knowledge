import { resolve, join } from "node:path";
import { parseArgs } from "../core/args.js";
import { detectAgents, resolveInstallTargets } from "../core/agent-detection.js";
import { promptSelectAgents } from "../core/select-agents.js";
import { planInstall, applyInstall } from "../core/install-manager.js";
import {
	ensureProjectConfig,
	detectExistingKnowledgeBase,
} from "../core/project-config.js";
import {
	parseScaffoldPreset,
	createKnowledgeScaffold,
	promptScaffoldOptions,
} from "../core/scaffold.js";
import { skillRoot } from "../paths.js";

function printResult(label, result, plan) {
	console.log(`${label}`);
	if (result.dryRun) {
		console.log(`  dry-run would write: ${result.wouldWrite.length} file(s)`);
		for (const r of result.wouldWrite.slice(0, 20)) console.log(`    + ${r}`);
		if (result.wouldWrite.length > 20) console.log(`    …`);
	} else {
		console.log(`  wrote: ${result.wrote.length}  skipped: ${result.skipped.length}`);
		console.log(`  → ${result.installDir}`);
		console.log(`  version: ${result.version}`);
	}
	if (plan.conflicts.length) {
		console.log(`  conflicts (kept user copies): ${plan.conflicts.length}`);
		for (const c of plan.conflicts) {
			console.log(`    ! ${c.rel} (${c.reason || "user-modified"})`);
		}
		console.log(`  use --force to overwrite conflicts`);
	}
	if (plan.keptUser.length) {
		console.log(`  user-added preserved: ${plan.keptUser.length}`);
	}
	if (plan.removedFromTool.length) {
		console.log(`  removed from toolkit (not deleted on disk): ${plan.removedFromTool.length}`);
		for (const r of plan.removedFromTool) console.log(`    ~ ${r}`);
	}
}

function printNonInteractiveHint(options) {
	const detected = options.filter((o) => o.detected);
	console.error("No --agent or --target specified in non-interactive mode.");
	if (detected.length) {
		console.error("Detected / scanned agents on this machine:");
		for (const o of detected) {
			const tag = o.source === "scanned" ? " [scanned]" : " [detected]";
			console.error(`  --agent ${o.id.padEnd(12)} ${o.relativeDir}${tag}`);
		}
	}
	console.error(`All supported ids: ${options.map((o) => o.id).join(", ")}`);
	console.error("Special values:");
	console.error("  --agent all          install to all detected/scanned agents");
	console.error("  --agent none         No Skill copy (--no-scaffold: project config only)");
	console.error("  --target <dir>       install to any custom skill directory");
	console.error("Optional scaffold flags:");
	console.error("  --scaffold [--knowledge-root docs/project-knowledge] [--preset minimal|standard|service|frontend|a,b]");
	console.error("Next: open the consuming project and ask your AI to use project-knowledge.");
	console.error("  For compatible AI clients: install the Skill with --agent or --target.");
	console.error("  Other project-capable AI: pk prompt understand --full (output is AI guidance).");
}

export async function runInit(argv) {
	const flags = parseArgs(argv);
	const projectRoot = resolve(flags.positional[0] || process.cwd());
	const scannedOptions = detectAgents(projectRoot);
	const existingKb = detectExistingKnowledgeBase(projectRoot);
	const isTTY = Boolean(process.stdin.isTTY && process.stdout.isTTY);

	if (existingKb.initialized && flags.scope === "project") {
		console.log(
			`Detected existing knowledge base: ${existingKb.knowledgeRoot} (${existingKb.contentFileCount} content doc(s)) — already initialized.`,
		);
	} else if (existingKb.scaffolded && flags.scope === "project") {
		console.log(
			`Detected existing knowledge scaffold: ${existingKb.knowledgeRoot} (0 content docs yet).`,
		);
	}

	let agentSpec = flags.agent;
	let customTargets = [...flags.targets];

	if (!agentSpec && customTargets.length === 0) {
		if (isTTY) {
			const picked = await promptSelectAgents({
				options: scannedOptions,
				scope: flags.scope,
			});
			agentSpec = picked.agentIds.length ? picked.agentIds.join(",") : null;
			customTargets = picked.customTargets;
		} else {
			printNonInteractiveHint(scannedOptions);
			process.exit(1);
		}
	}

	const targets = resolveInstallTargets({
		agent: agentSpec,
		customTargets,
		scope: flags.scope,
		projectRoot,
	});

	console.log(
		`Install plan: scope=${flags.scope} agent=${agentSpec || (customTargets.length ? "custom" : "none")} dryRun=${flags.dryRun} force=${flags.force}`,
	);

	let exit = 0;
	let totalWrote = 0;
	if (targets.length === 0) {
		if (agentSpec === "all") {
			console.log("No compatible Agent detected; skipping skill file installation.");
		} else {
			console.log("Skill copy skipped (--agent none); no agent directory created.");
		}
	}

	for (const t of targets) {
		const plan = planInstall(t.dir, { force: flags.force });
		const result = applyInstall(t.dir, plan, {
			scope: flags.scope,
			agent: t.agent,
			dryRun: flags.dryRun,
		});
		totalWrote += (result.wrote || result.wouldWrite || []).length;
		printResult(`[${t.agent}] ${t.dir}`, result, plan);
		if (plan.hasConflicts && !flags.force) exit = 2;
	}

	// Optional deterministic knowledge scaffold (never overwrites existing KB or files)
	let scaffoldResult = null;
	if (flags.scope === "project" && !existingKb.initialized && !existingKb.scaffolded) {
		let wantScaffold = false;
		let kbRel = flags.knowledgeRoot || "docs/project-knowledge";
		let dirs = [];

		if (flags.scaffold === true) {
			wantScaffold = true;
			const parsed = parseScaffoldPreset(flags.preset || "standard");
			dirs = parsed.dirs;
		} else if (flags.scaffold === false) {
			wantScaffold = false;
		} else if (isTTY) {
			const pickedScaffold = await promptScaffoldOptions({ projectRoot });
			if (pickedScaffold.scaffold) {
				wantScaffold = true;
				kbRel = pickedScaffold.knowledgeRootRel;
				dirs = pickedScaffold.dirs;
			}
		}

		if (wantScaffold) {
			scaffoldResult = createKnowledgeScaffold({
				projectRoot,
				knowledgeRootRel: kbRel,
				dirs,
				dryRun: flags.dryRun,
			});
			const prefix = flags.dryRun ? "Dry-run would scaffold" : "Scaffolded knowledge base";
			console.log(`\n${prefix} → ${scaffoldResult.knowledgeRootRel}`);
			if (scaffoldResult.createdDirs.length) {
				console.log(`  dirs (${scaffoldResult.createdDirs.length}): ${scaffoldResult.createdDirs.join(", ")}`);
			}
			if (scaffoldResult.createdFiles.length) {
				console.log(`  files (${scaffoldResult.createdFiles.length}): ${scaffoldResult.createdFiles.join(", ")}`);
			}
			if (scaffoldResult.skippedFiles.length) {
				console.log(`  preserved existing: ${scaffoldResult.skippedFiles.join(", ")}`);
			}
		}
	} else if (flags.scope === "project" && flags.scaffold === true) {
		console.log(
			`\nSkipped scaffold: ${existingKb.knowledgeRoot} already exists (never overwritten).`,
		);
	}

	const selectedAgents = targets.filter((t) => !t.custom).map((t) => t.agent);
	const installedCustomDirs = targets.filter((t) => t.custom).map((t) => t.dir);
	let cfgResult = null;
	if (flags.scope === "project") {
		cfgResult = ensureProjectConfig(projectRoot, {
			agent: selectedAgents.length
				? selectedAgents.join(",")
				: installedCustomDirs.length
					? "custom"
					: "none",
			agents: selectedAgents,
			customTargets: installedCustomDirs,
			knowledgeRoot: scaffoldResult?.knowledgeRootRel || null,
			documentationSources: scaffoldResult?.documentationSources || [],
			scaffolded: Boolean(scaffoldResult),
			dryRun: flags.dryRun,
		});
		if (cfgResult.dryRun) {
			console.log(
				`Would ensure project config: ${cfgResult.wouldCreate} (initialized=${cfgResult.config.initialized}, scaffolded=${cfgResult.config.scaffolded})`,
			);
		} else if (cfgResult.created) {
			console.log(
				`Created project config: ${cfgResult.path} (initialized=${cfgResult.config.initialized}, scaffolded=${cfgResult.config.scaffolded})`,
			);
		} else if (cfgResult.adopted) {
			console.log(
				`Adopted existing knowledge base into config: ${cfgResult.path} (initialized=true)`,
			);
		} else {
			console.log(
				`Project config present: ${cfgResult.path} (initialized=${cfgResult.config.initialized}, scaffolded=${cfgResult.config.scaffolded})`,
			);
		}
	}

	const isAlreadyInitialized =
		existingKb.initialized || Boolean(cfgResult?.config?.initialized);
	const isScaffolded =
		Boolean(scaffoldResult) || existingKb.scaffolded || Boolean(cfgResult?.config?.scaffolded);

	console.log("");
	if (isAlreadyInitialized) {
		if (totalWrote === 0 && !cfgResult?.created && exit === 0) {
			console.log("Already initialized — nothing to re-initialize.");
		} else {
			console.log("Knowledge base is already initialized — no need to run Agent init again.");
		}
		console.log("Recommended next commands:");
		console.log("  pk status               # inspect config and skill installs");
		console.log("  pk check                # lint existing knowledge docs");
		console.log("  pk prompt update        # assess doc impact after code changes");
		console.log("  pk prompt review        # audit existing knowledge docs");
	} else if (isScaffolded) {
		const kbDir = scaffoldResult?.knowledgeRootRel || existingKb.knowledgeRoot;
		console.log(`Knowledge structure is ready at ${kbDir}/ (no Agent chat required to create dirs).`);
		console.log("Next:");
		console.log(`  - Write docs directly (templates: ${join(skillRoot, "templates")})`);
		console.log("  - Or ask any Agent to understand/document a real flow into the folders");
		console.log("  - Run: pk check");
	} else if (targets.length > 0) {
		console.log("Next (Agent chat — hard-stop, or re-run with --scaffold to create dirs now):");
		console.log("  用 project-knowledge 做 init，先交审核包，不要建文件。");
		console.log("Or from any terminal:");
		console.log("  pk init --agent none --scaffold");
		console.log("  pk prompt init");
	} else {
		console.log("Next (terminal / any AI / human):");
		console.log("  pk init --agent none --scaffold   # create directory scaffold directly");
		console.log("  pk prompt init                    # print paths & rules for any CLI AI");
		console.log("  pk prompt init --full             # print full markdown for web AI");
	}

	if (exit) process.exit(exit);
}
