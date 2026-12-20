---
name: project-knowledge
description: >-
  Use when initializing or maintaining a project's durable technical knowledge base;
  when the user asks to init/understand/document/update/review project knowledge,
  build runtime flows / state machines / protocols / incidents / playbooks from code,
  audit knowledge docs against implementation, or decide what is worth documenting
  after a code change. Also when the user says 项目知识、知识体系、知识文档、知识终审、
  knowledge init, or similar. Not for ephemeral scratch notes or one-off change-announcement
  docs unless the project maps those into this skill via its knowledge config.
---

# Project Knowledge

面向 AI Agent 的**项目知识构建与持续维护**能力。

把经**代码证据**验证的机制（结构、运行、状态、协议、故障经验）沉淀为**属于当前仓库**的知识，并随开发持续维护。

**成功标准（不是篇数）：**

1. 新 Agent 能否靠知识区更快理解项目；  
2. 代码变化后，能否知道**哪些知识需要重新核验**。

**边界：** Skill 不维护自己的知识库；只帮助当前项目建立/维护其知识库。Skill 与知识库独立升级。

**独立性：** 通用规则不依赖本机个人 skill、不依赖某一仓的过程区名称。项目特有文档体系由 `init` 探测并写入**项目级配置**（见 `project-adaptation.md`）。

---

## 核心原则（不可弱化）

1. **项目自适应** — 先探测再落笔；目录与类型由项目决定。  
2. **代码证据优先** — 描述实际实现，不用推测冒充事实。  
3. **持续维护优先** — 初始化只是起点。  
4. **人类审核 + 权限边界** — 分析授权 ≠ 写入授权；见下节。  
5. **知识与工具分离** — Skill ≠ 项目知识资产。  
6. **不重复源码** — 关键机制，不翻译每个 `if`。

---

## 写入权限边界（全 workflow 统一）

| 操作 | 默认 |
|---|---|
| 扫描 / 读代码与文档 / 分析机制 | **允许** |
| 提出目录与文档方案、影响清单、冲突报告 | **允许** |
| 新建知识文档 | 仅**已批准范围**（init 批准或用户点名路径） |
| 修改已有知识文档 | 须有**本任务写入授权**（用户明确说更新/按此修改，或批准的清单内） |
| 删除知识文档 / 大规模重组目录 | **必须确认** |
| 修改项目原有文档规范（README 约定、正式 specs 组织） | **必须确认** |
| 理解模块时顺手改多篇知识 + INDEX | **禁止**（分析授权不含写入） |

`update` 默认只输出复核清单与建议；确认前不改文件。  
断链、错字、INDEX 对账等机械修复：可改，但须在回报中列出路径。

---

## 何时用 / 不用

**用：** init / understand / document / update / incident / review / status。

**不用：**

- 纯样式/文案、与机制无关的琐碎改动 → 通常不触发知识更新  
- 把正式规格或 README **全文再存一份**进知识区  
- 用户只要一次性变更公告、且项目把该类文档交给别的流程 → 按**项目配置**分流，不硬编码外部 skill 名

---

## 必做步骤

1. **Announce**：`Using project-knowledge → <workflow>`  
2. **读项目配置**（若有 `docs/project-knowledge/project-knowledge.config.md` 或配置中写明的路径）  
3. **探测本仓**（无配置时走 `project-adaptation`；有配置则只补缺口）  
4. **打开一个 workflow** + 至多 1–2 份 references  
5. 执行；缺证据先补读  
6. 自检；有写入则列出改动路径  

---

## 探测清单（通用）

| 探什么 | 常见信号 | 决定 |
|---|---|---|
| 知识区 | `docs/project-knowledge/`、配置中的根路径、团队等价物 | 适配 vs 新建 |
| 正式规格 / 对接文 | `docs/`、OpenAPI、ADR、Wiki 导出 | 成稿可链的权威 |
| 过程 / 私有材料 | gitignore 笔记、本地 change 区、个人目录 | **取证可读**；成稿是否可链由**项目配置**写明 |
| 变更类正式说明 | `docs/*说明*`、changelog、发布说明 | 与知识区分工 |
| 既有知识范例 | 知识区内 active 文 | 结构跟范例 |
| 测试与检查命令 | CI、`test`/`check` scripts | 验证依据 |
| 代码分析工具 | LSP、图谱 MCP、AST、或仅有搜索 | 见 evidence-rules（工具可选） |
| 语言 | 现有 docs 语言 | 正文跟仓；符号原文 |

---

## 工作路由（七个，不再增加）

| 意图 | Workflow |
|---|---|
| 首次接入 / 结构提案 | [workflows/init.md](workflows/init.md) |
| 理解模块或链路 | [workflows/understand.md](workflows/understand.md) |
| 写成知识文档 | [workflows/document.md](workflows/document.md) |
| 变更后维护 | [workflows/update.md](workflows/update.md) |
| 故障沉淀 | [workflows/incident.md](workflows/incident.md) |
| 质量审查 | [workflows/review.md](workflows/review.md) |
| 体系状态 | [workflows/status.md](workflows/status.md) |

Architecture / Protocol / Data 等分析 → 都走 **understand**，不新开 workflow。

References（按需）：

| 文件 | 何时读 |
|---|---|
| [knowledge-model.md](references/knowledge-model.md) | 选型 |
| [layer-and-index.md](references/layer-and-index.md) | 认知层、导航、层间引用 |
| [evidence-rules.md](references/evidence-rules.md) | 取证、冲突处理 |
| [documentation-policy.md](references/documentation-policy.md) | 写不写、写多深 |
| [maintenance-policy.md](references/maintenance-policy.md) | 更新、核验范围、影响追踪 |
| [project-adaptation.md](references/project-adaptation.md) | 配置、目录、可移植边界 |

模板（选用，**不必填满每一节**）：`architecture` · `flow` · `state-machine` · `protocol`（有协议需求时）· `incident` · `playbook`。

自检：[scripts/check-knowledge-docs.mjs](scripts/check-knowledge-docs.mjs)。

---

## 知识类型与元数据（摘要）

类型菜单见 `knowledge-model.md`。元数据建议：`title` / `status` / `domain` / `last_verified` / `related`；项目已有约定则沿用。

**核验范围意识：** 更新 `last_verified` 时，必须在验证依据（或回报）中写清**本次核验了哪些机制/章节**；未核验部分不得因日期刷新而显得「整篇可信」。不强制章节级 YAML。

---

## 硬禁止

- 无写入授权时改知识正文或重组目录  
- 推倒已有知识区或项目文档组织  
- 批量空壳 md；把认知「四层」强制成唯一物理目录  
- 推断升格为事实；冲突未确认就覆盖  
- 成稿链接项目配置禁止引用的私有/过程路径  
- 用篇数或代码覆盖率衡量知识质量  
- 把 Skill 目录当作项目知识落点  

---

## 验证姿态

1. 不同项目不同知识需求  
2. 利用已有文档而非重造  
3. 从代码建立准确运行链路  
4. 按变更决定更新与否  
5. 避免过度文档化  
6. **无 OpenSpec / 无兄弟 skill 的仓也能跑通**（靠项目配置）  
