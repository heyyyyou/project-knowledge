import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, relative, isAbsolute } from "node:path";
import { createInterface } from "node:readline/promises";

export const SCAFFOLD_PRESETS = {
	minimal: {
		id: "minimal",
		label: "Minimal (入口文件 only)",
		dirs: [],
	},
	standard: {
		id: "standard",
		label: "Standard (通用四层)",
		dirs: [
			"architecture",
			"runtime/flows",
			"runtime/state-machines",
			"runtime/protocols",
			"troubleshooting/playbooks",
			"troubleshooting/incidents",
			"evolution",
		],
	},
	service: {
		id: "service",
		label: "Backend / CLI / MCP 服务",
		dirs: ["architecture", "runtime", "protocols", "troubleshooting", "operations"],
	},
	frontend: {
		id: "frontend",
		label: "Frontend / 全栈 UI",
		dirs: ["architecture", "runtime", "frontend", "troubleshooting"],
	},
};

const PRESET_ORDER = ["minimal", "standard", "service", "frontend"];

/** Parse preset choice: number 1-4, preset id, or custom comma-separated subdirs. */
export function parseScaffoldPreset(rawInput) {
	const text = (rawInput ?? "").trim();
	if (!text) return { preset: "standard", dirs: [...SCAFFOLD_PRESETS.standard.dirs] };

	const lower = text.toLowerCase();
	const num = Number(lower);
	if (Number.isInteger(num) && num >= 1 && num <= PRESET_ORDER.length) {
		const id = PRESET_ORDER[num - 1];
		return { preset: id, dirs: [...SCAFFOLD_PRESETS[id].dirs] };
	}
	if (SCAFFOLD_PRESETS[lower]) {
		return { preset: lower, dirs: [...SCAFFOLD_PRESETS[lower].dirs] };
	}

	const parts = text
		.split(/[,\s]+/)
		.map((s) => s.trim().replaceAll("\\", "/").replace(/^\/+|\/+$/g, ""))
		.filter(Boolean);
	if (parts.length === 0) {
		return { preset: "minimal", dirs: [] };
	}
	for (const p of parts) {
		if (p.includes("..") || isAbsolute(p) || !/^[a-zA-Z0-9._/-]+$/.test(p)) {
			throw new Error(`invalid directory name in preset: "${p}"`);
		}
	}
	return { preset: "custom", dirs: [...new Set(parts)] };
}

/** Read-only scan of common existing docs in repository. */
export function scanDocSources(projectRoot, knowledgeRootRel = "docs/project-knowledge") {
	const candidates = [
		"README.md",
		"AGENTS.md",
		"CLAUDE.md",
		"docs",
		"doc",
		"Documentation",
		"docs/adr",
		"docs/archive",
	];
	const kbNorm = knowledgeRootRel.replaceAll("\\", "/").replace(/\/+$/, "");
	const found = [];
	for (const rel of candidates) {
		if (rel === kbNorm) continue;
		if (existsSync(join(projectRoot, rel))) {
			found.push(rel);
		}
	}
	return found;
}

function buildReadmeContent(dirs, docSources) {
	const topDirs = [...new Set(dirs.map((d) => d.split("/")[0]))];
	const queryRows = [];
	if (topDirs.includes("architecture")) {
		queryRows.push("| 模块职责、依赖关系、入口在哪 | `architecture/` |");
	}
	if (topDirs.includes("runtime")) {
		queryRows.push("| 调用链、状态机、关键运行机制 | `runtime/` |");
	}
	if (topDirs.includes("operations")) {
		queryRows.push("| 部署、配置、运行与运维流程 | `operations/` |");
	}
	if (topDirs.includes("protocols")) {
		queryRows.push("| API、事件、消息字段与本侧协议行为 | `protocols/` |");
	}
	if (topDirs.includes("frontend")) {
		queryRows.push("| 前端组件地图、实现模式、纯 UI 链路 | `frontend/` |");
	}
	if (topDirs.includes("operations")) {
		queryRows.push("| 部署、配置、运行与运维流程 | `operations/` |");
	}
	if (topDirs.includes("troubleshooting")) {
		queryRows.push("| 排查顺序与历史故障根因 | `troubleshooting/` |");
	}
	if (topDirs.includes("evolution")) {
		queryRows.push("| 架构决策（ADR）、技术债、兼容约束 | `evolution/` |");
	}
	for (const d of topDirs) {
		if (
			![
				"architecture",
				"runtime",
				"protocols",
				"frontend",
				"troubleshooting",
				"evolution",
			].includes(d)
		) {
			queryRows.push(`| ${d} 相关机制 | \`${d}/\` |`);
		}
	}
	if (queryRows.length === 0) {
		queryRows.push("| 所有已沉淀机制 | 见 `INDEX.md` |");
	}

	const sourceNote = docSources.length
		? docSources.map((s) => `\`${s}\``).join("、")
		: "（仓库当前未扫描到其他正式文档目录）";

	return `# Project Knowledge（项目知识库）

项目级长期机制知识区。回答：模块在哪、链路怎么跑、状态谁来写、坏了先查哪。

检索入口：[INDEX.md](./INDEX.md) · 本仓适配：[project-knowledge.config.md](./project-knowledge.config.md)

## 从这里开始阅读

这是本项目知识区的入口，在 AI 对话中指定本区 docs/project-knowledge/README.md。
先用 AI 盘点当前仓库、补全阅读路线并撰写系统总览，再逐步补核心流程及状态、协议等专题。
写完一篇知识时把它接到这条路线或 INDEX；尚未核实的主题只标待写，不创建空篇。
可参考 https://github.com/heyyyyou/project-knowledge/blob/main/docs/building-the-knowledge-base.md 。

## 查询路径

| 你想回答的问题 | 先查 |
|---|---|
${queryRows.join("\n")}

已有文档参考（本区引用，不复制全文）：${sourceNote}

## 硬规则

1. **每份知识文档必须有「代码定位」节**（文件 + 函数/符号），不以大目录糊弄。
2. **事实 / 推断 / 未知分开标注**；多源冲突时标明冲突并核验，不静默覆盖。
3. **不重复源码**：记录跨模块关键机制、状态写入者与异常路径，不翻译每个 \`if\`。
4. **验证依据写明核验范围**：更新 \`last_verified\` 时标出本次核验了哪些章节。
5. 改完知识文档后可运行 \`pk check\` 自检链接、frontmatter 与定位节。
`;
}

function buildIndexContent() {
	return `# 知识索引

已写进项目的知识在下面登记。状态：\`active\`（已核验）| \`needs-review\`（待复核）| \`historical\`（历史）| \`待写\`（先在 README 的待写计划中登记，未写正文时不在此建链接）。

| 路径 | 层/类型 | 主题 | 状态 | 说明 |
|---|---|---|---|---|
`;
}

function buildProjectConfigMd(knowledgeRootRel, docSources) {
	const official = docSources.length ? docSources.join("、") : "无";
	return `# Project Knowledge — 本仓适配

| 项 | 值 |
|---|---|
| 知识区根 | ${knowledgeRootRel} |
| 正式规格（成稿可链） | ${official} |
| 过程/私有材料（可读取证） | 无（如项目有本地过程区，按需填写） |
| 过程材料成稿 | 默认禁止链接 gitignore 过程区 |
| 变更说明落点 | 无独立类型（如项目另有约定，按需填写） |
| INDEX | 使用 |
| 自检命令 | 可选；安装 CLI 后运行 \`pk check\` |
| 代码分析工具 | 搜索 / LSP / 按本机环境 |
`;
}

/**
 * Create deterministic knowledge-base directory scaffold + entry files.
 * Never overwrites existing files; never fabricates business docs.
 */
export function createKnowledgeScaffold({
	projectRoot,
	knowledgeRootRel = "docs/project-knowledge",
	dirs = [],
	dryRun = false,
}) {
	const cleanRel = knowledgeRootRel
		.trim()
		.replaceAll("\\", "/")
		.replace(/\/+$/g, "");
	if (!cleanRel || cleanRel.split("/").includes("..") || isAbsolute(knowledgeRootRel)) {
		throw new Error(`knowledgeRoot must be a safe relative path inside project: "${knowledgeRootRel}"`);
	}

	const projectAbs = resolve(projectRoot);
	const knowledgeRootAbs = resolve(projectAbs, cleanRel);
	const relCheck = relative(projectAbs, knowledgeRootAbs);
	if (!relCheck || relCheck === ".." || relCheck.startsWith(`..${"\\"}`) || relCheck.startsWith("../") || isAbsolute(relCheck)) {
		throw new Error(`knowledgeRoot escapes project root: "${knowledgeRootRel}"`);
	}

	const documentationSources = scanDocSources(projectRoot, cleanRel);
	const allDirs = [knowledgeRootAbs, ...dirs.map((d) => join(knowledgeRootAbs, d))];
	const entryFiles = [
		{ name: "README.md", content: buildReadmeContent(dirs, documentationSources) },
		{ name: "INDEX.md", content: buildIndexContent() },
		{
			name: "project-knowledge.config.md",
			content: buildProjectConfigMd(cleanRel, documentationSources),
		},
	];

	const createdDirs = [];
	const createdFiles = [];
	const skippedFiles = [];

	for (const d of allDirs) {
		if (!existsSync(d)) {
			createdDirs.push(relative(projectAbs, d).replaceAll("\\", "/"));
			if (!dryRun) mkdirSync(d, { recursive: true });
		}
	}

	for (const f of entryFiles) {
		const abs = join(knowledgeRootAbs, f.name);
		const rel = relative(projectAbs, abs).replaceAll("\\", "/");
		if (existsSync(abs)) {
			skippedFiles.push(rel);
		} else {
			createdFiles.push(rel);
			if (!dryRun) writeFileSync(abs, f.content);
		}
	}

	return {
		knowledgeRootRel: cleanRel,
		knowledgeRootAbs,
		createdDirs,
		createdFiles,
		skippedFiles,
		documentationSources,
	};
}

/** Interactive TTY prompts for creating knowledge scaffold directly from CLI. */
export async function promptScaffoldOptions({ projectRoot }) {
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	try {
		const ans = (
			await rl.question("\nCreate knowledge base directory scaffold now? [Y/n]: ")
		)
			.trim()
			.toLowerCase();
		if (ans === "n" || ans === "no") {
			return { scaffold: false };
		}

		const pathAns = (
			await rl.question("Knowledge base path [Enter = docs/project-knowledge]: ")
		).trim();
		const knowledgeRootRel = pathAns || "docs/project-knowledge";

		console.log("Choose directory layout preset (or type custom comma-separated dirs):");
		PRESET_ORDER.forEach((id, idx) => {
			const p = SCAFFOLD_PRESETS[id];
			const preview = p.dirs.length ? p.dirs.join(", ") : "README + INDEX + config";
			console.log(`  [${idx + 1}] ${p.label.padEnd(28)} ${preview}`);
		});
		console.log("  Or custom dirs, e.g.: architecture,pipeline,data");

		while (true) {
			const presetAns = await rl.question(
				"Preset number/name or custom dirs [Enter = 2 (Standard)]: ",
			);
			try {
				const parsed = parseScaffoldPreset(presetAns);
				return {
					scaffold: true,
					knowledgeRootRel,
					preset: parsed.preset,
					dirs: parsed.dirs,
				};
			} catch (e) {
				console.log(`  ${e.message} — try again.`);
			}
		}
	} finally {
		rl.close();
	}
}
