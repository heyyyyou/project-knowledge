import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { packageRoot } from "../src/paths.js";
import { SCAFFOLD_PRESETS, createKnowledgeScaffold, parseScaffoldPreset } from "../src/core/scaffold.js";
import { parseAgentSelection } from "../src/core/select-agents.js";
import { planInstall, applyInstall, planUninstall, applyUninstall, verifyIntegrity } from "../src/core/install-manager.js";
import { listBundledSkillFiles } from "../src/core/skill-files.js";
import { MANIFEST_NAME, readManifest, writeManifest } from "../src/core/manifest.js";

const version = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")).version;
const cli = join(packageRoot, "bin", "pk.js");
// Use a dedicated short directory offline; host TEMP aliases may change write casing.
const testRoot = resolve(packageRoot, ".pk-test");
const temp = (t) => {
	mkdirSync(testRoot, { recursive: true });
	const dir = mkdtempSync(join(testRoot, "case-"));
	t.after(() => {
		rmSync(dir, { recursive: true, force: true });
		try { if (readdirSync(testRoot).length === 0) rmSync(testRoot, { recursive: true, force: true }); } catch { /* shared runner may remove it */ }
	});
	return dir;
};
const sameFile = (a, b) => realpathSync(a) === realpathSync(b);
const statSignature = (file) => { const s = statSync(file, { bigint: true }); return [s.mtimeNs, s.ctimeNs, s.ino].join("/"); };
const pk = (t, args, options = {}) => new Promise((resolveResult, reject) => {
	const child = spawn(process.execPath, [cli, ...args], { ...options, windowsHide: true });
	let stdout = "", stderr = "";
	child.stdout.on("data", (chunk) => { stdout += chunk; });
	child.stderr.on("data", (chunk) => { stderr += chunk; });
	// A diagnostic helper for failures; set PK_TEST_SHOW_OUTPUT=1 to relay live output.
	if (process.env.PK_TEST_SHOW_OUTPUT) { child.stdout.pipe(process.stdout, { end: false }); child.stderr.pipe(process.stderr, { end: false }); }
	const timer = setTimeout(() => child.kill(), 15000);
	t.after(() => clearTimeout(timer));
	child.once("error", (err) => { clearTimeout(timer); reject(err); });
	child.once("close", (status) => { clearTimeout(timer); resolveResult({ status, stdout, stderr }); });
});
const expectExit = (result, status) => assert.equal(result.status, status, result.stdout + result.stderr);
const write = (file, content = "original") => {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, content);
};
const snapshot = (root) => listBundledSkillFiles().map((rel) => {
	const path = join(root, rel);
	return [rel, existsSync(path) ? readFileSync(path, "utf8") : null];
});
const snapshotDisk = (root, plan) => plan.actions.map((a) => [a.rel, a.op, a.toolHash, readFileSync(join(root, a.rel), "utf8")]);
const install = (dir) => applyInstall(dir, planInstall(dir), { scope: "project", agent: "custom" });
const fixtureEnv = (t) => {
	const root = temp(t), home = temp(t);
	return { root, home, cwd: root, env: { ...process.env, HOME: home, USERPROFILE: home } };
};

test("CLI exposes its version and usage", async (t) => {
	const r = await pk(t, ["version"]);
	expectExit(r, 0);
	assert.equal(r.stdout.trim(), version);
	assert.match((await pk(t, ["--help"])).stdout, /pk uninstall/);
	assert.equal(readFileSync(join(packageRoot, "LICENSE"), "utf8").includes("Permission is hereby granted"), true);
});

test("scaffolding creates entry points and preserves pre-existing content", (t) => {
	const { root } = fixtureEnv(t);
	const existing = join(root, "docs/project-knowledge/README.md");
	write(existing, "keep-existing");
	const opts = { projectRoot: root, knowledgeRootRel: "docs/project-knowledge", dirs: SCAFFOLD_PRESETS.standard.dirs };
	const result = createKnowledgeScaffold(opts);
	assert.deepEqual(result.skippedFiles, ["docs/project-knowledge/README.md"]);
	assert.equal(result.createdFiles.length, 2);
	assert.equal(readFileSync(existing, "utf8"), "keep-existing");
	for (const name of SCAFFOLD_PRESETS.standard.dirs) assert.equal(existsSync(join(root, result.knowledgeRootRel, name)), true);
	assert.equal(createKnowledgeScaffold(opts).createdFiles.length, 0);
});

test("scaffold input cannot escape its target", (t) => {
	assert.equal(parseScaffoldPreset("2").preset, "standard");
	assert.equal(parseScaffoldPreset("Frontend").preset, "frontend");
	assert.deepEqual(parseScaffoldPreset("api/,ui, api").dirs, ["api", "ui"]);
	for (const value of ["..", "../outside", "a/../b"]) assert.throws(() => parseScaffoldPreset(value), `expected rejection for ${JSON.stringify(value)}`);
	const { root, home } = fixtureEnv(t);
	for (const p of ["../escape", "safe/../../escape", "/outside", "C:\\outside", "\u0000invalid"]) {
		assert.throws(() => createKnowledgeScaffold({ projectRoot: root, knowledgeRootRel: p }), `expected rejection for ${JSON.stringify(p)}`);
	}
	assert.deepEqual(readdirSync(dirname(root)).filter((n) => n.startsWith(root.split(/[\\/]/).at(-1))), [root.split(/[\\/]/).at(-1)]);
	assert.deepEqual(readdirSync(home), []);
});

test("non-interactive init does not silently choose agent paths", async (t) => {
	const f = fixtureEnv(t);
	const r = await pk(t, ["init", "--dry-run"], f);
	expectExit(r, 1);
	assert.match(r.stderr, /--agent none/);
	assert.deepEqual(readdirSync(f.root), []);
});

test("agent selection accepts detected menus, custom paths, and no-agent mode", () => {
	const opts = [
		{ id: "cursor", detected: true },
		{ id: "codex", detected: true },
		{ id: "agents" },
	];
	assert.deepEqual(parseAgentSelection("1, codex,1", opts.slice(0, 2), opts, ["none"]), { kind: "select", ids: ["cursor", "codex"] });
	assert.deepEqual(parseAgentSelection("all", opts.slice(0, 2), opts, ["none"]), { kind: "select", ids: ["cursor", "codex"] });
	assert.deepEqual(parseAgentSelection("0", opts, opts, ["cursor"]), { kind: "select", ids: ["none"] });
	assert.equal(parseAgentSelection("c", opts, opts, ["none"]).kind, "custom");
	assert.equal(parseAgentSelection("a", opts, opts, ["none"]).kind, "expand");
	assert.throws(() => parseAgentSelection("unknown", opts, opts, ["none"]));
});

test("installing into a custom target does not touch unrelated files", async (t) => {
	const f = fixtureEnv(t);
	const target = join(f.root, ".myide", "skills", "project-knowledge");
	const sentinel = join(target, "my-notes.md");
	write(sentinel, "my notes");
	const args = ["init", "--target", target, "--scaffold"];
	expectExit(await pk(t, args, f), 0);
	assert.equal(readFileSync(sentinel, "utf8"), "my notes");
	assert.deepEqual(readManifest(target).agent, "custom");
	assert.deepEqual(readdirSync(f.root).sort(), [".myide", ".project-knowledge", "docs"]);
	expectExit(await pk(t, ["check"], f), 0);
	assert.match((await pk(t, ["status"], f)).stdout, /scaffolded/);
	const before = snapshot(target);
	expectExit(await pk(t, args, f), 0);
	assert.deepEqual(snapshot(target), before);
});

test("plans preserve user edits, missing managed entries, and custom files", async (t) => {
	const root = temp(t);
	install(root);
	const rel = "references/evidence-rules.md";
	const diskRel = "references" + String.fromCharCode(92) + "evidence-rules.md";
	const user = "user revision";
	writeFileSync(join(root, rel), user);
	write(join(root, "notes.md"), "private notes");
	const plan = planInstall(root);
	assert.equal(plan.hasConflicts, true);
	assert.equal(plan.conflicts.length, 1);
	const before = snapshotDisk(root, plan);
	assert.deepEqual(before.find(([p]) => p === rel).slice(1), ["conflict", undefined, user]);
	const result = applyInstall(root, plan, { scope: "project", agent: "custom" });
	assert.equal(result.wrote.length, 0);
	assert.equal(result.keptUser.includes("notes.md"), true);
	assert.deepEqual(snapshotDisk(root, plan), before);
	const updateArgs = ["update", root, "--agent", "none", "--target", root];
	expectExit(await pk(t, updateArgs), 2);
	assert.deepEqual(snapshotDisk(root, plan), before);
	const forced = planInstall(root, { force: true });
	assert.equal(forced.conflicts.length, 0);
	applyInstall(root, forced, { scope: "project", agent: "custom" });
	assert.deepEqual(snapshot(root), listBundledSkillFiles().map((p) => [p, readFileSync(join(packageRoot, "skill", p), "utf8")]));
	assert.notEqual(readFileSync(join(root, rel), "utf8"), user);
	assert.equal(readFileSync(join(root, "notes.md"), "utf8"), "private notes");

	rmSync(join(root, diskRel));
	assert.equal(existsSync(join(root, diskRel)), false);
	assert.equal(planInstall(root).hasConflicts, false);
	assert.equal(verifyIntegrity(root).missingCount, 1);
	const uninstallPlan = planUninstall(root);
	assert.equal(uninstallPlan.filesToRemove.includes(rel), false);
	assert.equal(uninstallPlan.preserve.some((p) => p.rel === "notes.md"), true);
	const un = applyUninstall(root, uninstallPlan);
	assert.equal(un.removed.includes("notes.md"), false);
	assert.equal(existsSync(join(root, "SKILL.md")), false);
	assert.equal(existsSync(join(root, "notes.md")), true);
	assert.equal(un.preserve.some((p) => p.rel === rel && p.reason === "user-modified"), false);
	assert.equal(existsSync(join(root, diskRel)), false);
});

test("installing over untracked files requires explicit force", (t) => {
	const { root } = fixtureEnv(t);
	const target = join(root, "references/evidence-rules.md");
	write(target, "untracked");
	const plan = planInstall(root);
	assert.equal(plan.hasConflicts, true);
	assert.equal(plan.conflicts[0].rel, "references/evidence-rules.md");
	applyInstall(root, plan, { scope: "project", agent: "custom" });
	assert.equal(readFileSync(target, "utf8"), "untracked");
	assert.equal(readManifest(root).managedFiles["references/evidence-rules.md"], undefined);
	const forced = planInstall(root, { force: true });
	applyInstall(root, forced, { scope: "project", agent: "custom" });
	assert.equal(snapshot(root).some(([rel, content]) => rel === "references/evidence-rules.md" && !content.includes("untracked")), true);
});

test("doctor passes installed fixture and reports damaged install without touching project", async (t) => {
	const f = fixtureEnv(t);
	const args = ["doctor", "--scope", "user", "--agent", "cursor"];
	expectExit(await pk(t, ["init", "--scope", "user", "--agent", "cursor"], f), 0);
	const skill = join(f.home, ".cursor/skills/project-knowledge");
	const report = await pk(t, args, f);
	expectExit(report, 0);
	assert.match(report.stdout, /Installation healthy/);
	rmSync(join(skill, "SKILL.md"));
	const broken = await pk(t, args, f);
	expectExit(broken, 1);
	assert.match(broken.stdout, /Missing managed files: 1/);
	assert.deepEqual(readdirSync(f.root), []);
});

test("installed tool performs a safe upgrade after a previous version", async (t) => {
	const root = temp(t);
	install(root);
	writeManifest(root, { ...readManifest(root), version: "0.0.1" });
	assert.equal(readManifest(root).version, "0.0.1");
	const edited = "temporary edit";
	writeFileSync(join(root, "SKILL.md"), edited);
	const notTouched = "personal note";
	write(join(root, "custom.md"), notTouched);
	const updateArgs = ["update", "--agent", "none", "--target", root];
	// The fixture carries a manifest from an earlier version. Keep taking the update path.
	expectExit(await pk(t, updateArgs), 2);
	assert.equal(readFileSync(join(root, "SKILL.md"), "utf8"), edited);
	assert.equal(readFileSync(join(root, "custom.md"), "utf8"), notTouched);
	assert.equal(verifyIntegrity(root).modifiedCount, 1);
	assert.equal(readFileSync(join(root, ".pk-manifest.json"), "utf8").includes('"version": "0.5.0"'), true, `manifest version after update: ${readManifest(root).version}`);
	rmSync(join(root, "SKILL.md"));
	expectExit(await pk(t, updateArgs), 0);
	assert.equal(readFileSync(join(root, "SKILL.md"), "utf8"), readFileSync(join(packageRoot, "skill", "SKILL.md"), "utf8"));
	assert.equal(readFileSync(join(root, "custom.md"), "utf8"), notTouched);
	assert.equal(verifyIntegrity(root).ok, true);
	assert.equal(readManifest(root).version, version);
});

test("uninstall dry-run does not delete and missing manifests fail safely", async (t) => {
	const f = fixtureEnv(t);
	const target = join(f.root, ".custom/skills/project-knowledge");
	write(join(target, "SKILL.md"), "untracked");
	expectExit(await pk(t, ["uninstall", f.root, "--target", target, "--dry-run"], f), 0);
	assert.equal(readFileSync(join(target, "SKILL.md"), "utf8"), "untracked");
	assert.equal(MANIFEST_NAME, ".pk-manifest.json");
	expectExit(await pk(t, ["uninstall", f.root, "--target", target], f), 0);
	assert.equal(readFileSync(join(target, "SKILL.md"), "utf8"), "untracked");
});

test("no-agent init skips all scannable folders and writes only project config", async (t) => {
	const f = fixtureEnv(t);
	expectExit(await pk(t, ["init", "--agent", "none", "--no-scaffold"], f), 0);
	assert.deepEqual(readdirSync(f.root), [".project-knowledge"]);
	assert.deepEqual(readdirSync(f.home), []);
	assert.equal(existsSync(join(f.root, ".cursor")), false);
});

test("installing the generic Skill works in any isolated project and keeps project rules portable", async (t) => {
	const f = fixtureEnv(t);
	expectExit(await pk(t, ["init", "--agent", "agents", "--no-scaffold", "--knowledge-root="], f), 1);
	assert.deepEqual(readdirSync(f.root), []);
	expectExit(await pk(t, ["init", "--agent", "agents", "--no-scaffold"], f), 0);
	const installed = join(f.root, ".agents/skills/project-knowledge");
	assert.equal(existsSync(join(installed, "SKILL.md")), true);
	assert.equal(existsSync(join(f.root, "docs")), false);
	assert.equal(existsSync(join(f.home, ".agents")), false);
	assert.equal(readdirSync(f.root).includes(".agents"), true);
	assert.equal(readManifest(installed).scope, "project");
	assert.deepEqual(snapshot(installed), listBundledSkillFiles().map((p) => [p, readFileSync(join(packageRoot, "skill", p), "utf8")]));
	expectExit(await pk(t, ["init", "--scope", "user", "--agent", "agents", "--no-scaffold"], f), 0);
	assert.equal(existsSync(join(f.home, ".agents/skills/project-knowledge/SKILL.md")), true);
});

test("user-level installed rules work from a separate client project, with no cross-project path", async (t) => {
	const f = fixtureEnv(t);
	expectExit(await pk(t, ["init", "--scope", "user", "--agent", "agents"], f), 0);
	const client = temp(t);
	write(join(client, "entry.js"), "export function answer() { return 42; }\n");
	const skill = join(f.home, ".agents/skills/project-knowledge");
	const guide = spawnSync(process.execPath, [join(skill, "scripts/check-knowledge-docs.mjs"), "--", "kb"], {
		cwd: client, encoding: "utf8", timeout: 8000,
	});
	assert.equal(guide.status, 2, "a client without a knowledge base must not inherit the toolkit's own kb");
	expectExit(await pk(t, ["init", "--agent", "none", "--knowledge-root", "kb"], { ...f, cwd: client }), 0);
	assert.equal(existsSync(join(client, "kb")), false);
	assert.equal(existsSync(join(client, "kb/README.md")), false);
	assert.equal(existsSync(join(client, ".agents")), false);
	expectExit(await pk(t, ["check", "--", "kb"], { ...f, cwd: client }), 0);
	assert.equal(existsSync(join(f.root, "kb")), false);
	assert.equal(existsSync(join(f.root, "docs")), false);
	const text = readFileSync(join(skill, "SKILL.md"), "utf8");
	assert.match(text, /project-adaptation/);
	assert.equal(text.includes(client), false);
});

test("prompt output is a portable instruction and includes the update and documentation workflows", async (t) => {
	const f = fixtureEnv(t);
	for (const workflow of ["understand", "document", "update"]) {
		const out = await pk(t, ["prompt", workflow, "--full"], f);
		expectExit(out, 0);
		const text = out.stdout;
		assert.match(text, /name: project-knowledge/);
		assert.match(text, new RegExp(`Workflow: ${workflow}`));
		assert.match(text, /写入授权/);
		assert.ok(text.trim().length > 4000);
		if (workflow === "update") assert.match(text, /默认不改文件|不要修改/);
	}
	const brief = await pk(t, ["prompt", "update"], f);
	expectExit(brief, 0);
	assert.match(brief.stdout, /Do NOT modify knowledge files/);
	assert.equal(brief.stdout.includes("name: project-knowledge"), false);
	const help = await pk(t, ["prompt", "--help"], f);
	expectExit(help, 0);
	assert.match(help.stdout, /does not/);
	assert.match((await pk(t, ["update", "--help"], f)).stdout, /NOT a project knowledge-document update/);
	assert.deepEqual(readdirSync(f.root), []);
});

test("service preset includes operations and uses the knowledge model", async (t) => {
	const { root } = fixtureEnv(t);
	const { createdDirs, knowledgeRootAbs } = createKnowledgeScaffold({ projectRoot: root, dirs: SCAFFOLD_PRESETS.service.dirs });
	assert.equal(createdDirs.includes("docs/project-knowledge/operations"), true);
	assert.match(readFileSync(join(knowledgeRootAbs, "README.md"), "utf8"), /\| 部署、配置、运行与运维流程 \| `operations\/` \|/);
	const index = readFileSync(join(knowledgeRootAbs, "INDEX.md"), "utf8");
	assert.equal(index.includes("| 路径 |"), true);
	assert.match(index, /未写正文时不在此建链接/);
	assert.equal(index.includes("order.md"), false);
	const readme = readFileSync(join(knowledgeRootAbs, "README.md"), "utf8");
	assert.match(readme, /## 从这里开始阅读/);
	assert.ok(readme.indexOf("## 从这里开始阅读") < readme.indexOf("## 查询路径"));
	assert.match(readme, /先用 AI 盘点当前仓库.*撰写系统总览/);
	expectExit(await pk(t, ["check", "--", relative(root, knowledgeRootAbs)], { cwd: root }), 0);
});

test("knowledge check is scoped to the consuming project and accepts portable related forms", (t) => {
	const { root, home } = fixtureEnv(t);
	const kb = join(root, "kb");
	const markdown = (body, front = "") => `---\ntitle: test\nstatus: active\nlast_verified: 2026-12-20\ndomain: demo\n${front}---\n\n${body}\n`;
	const check = (args = []) => spawnSync(process.execPath, [join(packageRoot, "skill/scripts/check-knowledge-docs.mjs"), ...args], { cwd: root, encoding: "utf8" });
	assert.equal(check([]).status, 2);
	write(join(kb, "flow.md"), markdown("# Flow\n\n## 代码定位（必填）\n\n[related: 状态](states/order.md) 和 [spec](../docs/api.md#events)\n\n```md\n[broken example](/not-a-real-link.md)\nrelated:\n  - [link syntax]\n```", "related:\n  - states/order.md\n"));
	write(join(kb, "states/order.md"), markdown("# State\n\n## 代码定位（必填）\n\n[返回](../flow.md) [external](https://example.com/a)"));
	write(join(root, "docs/api.md"), "# API\n\n## Events\n");
	write(join(kb, "INDEX.md"), "# Index\n\n| 路径 | 类型 | 主题 | 状态 | 说明 |\n|---|---|---|---|---|\n| states/order.md | state | 订单 | active | 一个示例 |\n");
	let result = check([relative(root, kb)]);
	assert.equal(result.status, 0, result.stderr);
	write(join(kb, "states/broken.md"), markdown("# Broken\n\n## 代码定位（必填）\n\n[missing](does-not-exist.md)"));
	result = check([relative(root, kb)]);
	assert.equal(result.status, 1);
	assert.match(result.stderr, /broken link/);
	rmSync(join(kb, "states/broken.md"));
	write(join(kb, "project-knowledge.config.md"), "| 项 | 值 |\n|---|---|\n| 成稿禁链模式 | `internal\\/private` |\n");
	result = check([relative(root, kb)]);
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /ban=on/);
	write(join(kb, "flow.md"), markdown("# Flow\n\n## 代码定位（必填）\n\n[leak](internal/private/notes.md)"));
	result = check([relative(root, kb)]);
	assert.equal(result.status, 1);
	assert.match(result.stderr, /forbidden link pattern/);
	result = check(["--", relative(root, kb)]);
	assert.equal(result.status, 1);
	assert.deepEqual(readdirSync(home), []);
});
