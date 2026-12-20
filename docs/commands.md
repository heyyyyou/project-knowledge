# 可选命令行工具：安装、接入与维护

**`pk` 是项目知识体系的辅助工具，不是知识搭建的主流程。** 实际让 AI 理解项目、创建/修订文档的方法见 [用 AI 和文档体系读懂整个项目](building-the-knowledge-base.md)。本页把可选命令集中列清；不想用 CLI 时，可以直接使用 [单独导入 Skill](standalone-skill.md)。

## 把 Skill 装给不同的 AI

先确认本机安装过 CLI（见 [安装方式](#安装方式)），再进入**业务项目根目录**安装 Skill：

`pk` 本身不调用模型。安装后必须在能访问业务项目的 AI 里发起任务，才能按规则进行分析、写文档与更新。`pk init` 安装工作流、模板和校验脚本；骨架是另一项可选项。安装位置决定对应客户端是否能用 Skill 自动发现，并不表示其他客户端也一定读取这个目录。

已有 `pk` 时无需重复装 CLI：

```bash
cd <你的项目目录>

pk init --agent agents --no-scaffold    # 支持 .agents/skills 的客户端
pk init --agent codex --no-scaffold     # Codex CLI：.codex/skills/project-knowledge
pk init --agent cursor --no-scaffold    # Cursor：.cursor/skills/project-knowledge
pk init --agent claude --no-scaffold    # Claude Code：.claude/skills/project-knowledge
pk init --agent copilot --no-scaffold   # GitHub Copilot：.github/skills/project-knowledge

pk init --agent cursor --scope user     # 用户级；其他遵循该目录规则的 Cursor 项目也可使用
pk init --agent codex --scope user --no-scaffold   # 用户级安装且不建知识区骨架
```

不确定选哪个 `--agent` 时，可在业务项目根目录运行 `pk init` 看发现的工具；`a` 展开已知工具，`c` 指定自己产品确认的目录。产品支持通用 Skills 时也可导入 [Skill 目录](../skill/README.md)，或者按 [手动导入说明](standalone-skill.md) 操作。自定义 `--target` 只保证写入该位置；不保证客户端会扫描。

## 命令行与 AI 工作流的分工

在能读取项目文件的 AI 里说 `understand`、`document`、`update` 等，AI 才执行对应过程；在终端运行 `pk prompt understand --full` 等，不是执行分析，而是输出可提供给 AI 的规则。**先按项目文档体系组织页面、按 [搭建路线](building-the-knowledge-base.md) 写入正文与导航；不要用 `pk prompt update --full` 代替让 AI 实际阅读该项目，也不要以为执行过 `pk update` 就更新了知识正文。**

## 安装方式

先安装运行时与 CLI，**再**进入自己的项目执行上面的 `pk init --agent …`。项目根目录不是 `project-knowledge` 源码目录；这条命令只在所选客户端被支持的目录放入 Skill，不创建知识正文。

需要 [Node.js](https://nodejs.org/) **18 或更高版本**，`npm` 随 Node.js 提供。从公开仓库的源码包安装不需要 Git；命令行安装的全局前缀要位于 `PATH`：

```bash
npm install -g https://github.com/heyyyyou/project-knowledge/archive/refs/heads/main.tar.gz
pk version
```

也可使用 `npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main`，必要时先 `gh auth login`、`gh auth setup-git`。克隆后 `npm install -g ./project-knowledge` 与在源码根目录的 `npm pack` 生成离线包均可用；离线包的安装方式是 `npm install -g ./project-knowledge-0.5.0.tgz`。找不到 `pk` 时先查 `npm prefix -g` 并确认全局命令目录在 `PATH` 中。

## 知识区：先规划，再按需建骨架

**最推荐交给 AI `init` 做只读规划**：你批准方案后，由 AI 按现有文件与项目内容写入口、架构和必要的流程，逐步补索引导航。不必提前把模板变成文件。

如果仅想先有一个可填写的知识区骨架，`pk init --agent <实际使用的AI> --scaffold` 可以根据预设建空白目录与入口文件；`--knowledge-root docs/kb` 可以取仓库内的安全相对路径。预设不是体系硬规则；可按自己项目的边界写查询路线和目录：

| `--preset` | 预建目录 |
|---|---|
| `minimal` | 无子目录；仅骨架入口 |
| `standard` | `architecture`、`runtime/flows`、`runtime/state-machines`、`runtime/protocols`、`troubleshooting/playbooks`、`troubleshooting/incidents`、`evolution` |
| `service` | `architecture`、`runtime`、`protocols`、`troubleshooting`、`operations` |
| `frontend` | `architecture`、`runtime`、`frontend`、`troubleshooting` |
| 逗号分隔的路径 | 自定义子目录，例如 `architecture,workflows,data` |

例如 `pk init --agent codex --scaffold --preset standard` 会安装 Skill，并建这些目录和 `README.md`、`INDEX.md`、`project-knowledge.config.md`。它只提供起点：不编辑已有文件、不会将模板展开成正文、不会自动填入正确的关系与证据。知识区自有 `README.md` 建议由 AI 根据 [搭建指南](building-the-knowledge-base.md) 和实际架构来写，不能只把它当成空标题表。`--agent none` 只跳过复制 Skill；它不会因此自动创建一个知识区骨架，两者分别指定。

已有知识库时，`pk` 能识别由知识区入口和正文文件构成的常见目录，或配置中登记的 `knowledgeRoot`；它不会替你覆盖和重组已有文档。对已有但不是在标准位置的知识文档，可在 AI 对话里指示它先查找、沿已有组织使用，再用 `pk check -- <仓库内知识区路径>` 明确校验；不要为了适配预设而搬迁。`pk status` 显示的是工具读取的配置、骨架、正文计数与装过的 Skill，不等于内容质量。

## 平时用 CLI 做什么

| 终端命令 | 用于何种目的 |
|---|---|
| `pk status` | 查看项目知识标记、正文数、项目级 Skill；不是 `status` 工作流的内容覆盖审查 |
| `pk check` | 检查格式、必要元数据和定位标题、可读的本地连接及相关索引。`-- <路径>` 可指定自定义知识区；不评估跨模块逻辑或事实是否准确 |
| `pk init --dry-run` 或 `pk init --agent <工具> --no-scaffold --dry-run` | 在安装前预览将要写入或跳过的文件 |
| `pk update --scope project --dry-run` | 预览当前业务项目的 Skill 文件更新；去掉 `--dry-run` 才写入 |
| `pk update --scope user --dry-run` | 若 Skill 装在用户级，预览对应安装；写明 `--agent` 或 `--target` 可定位明确目标 |
| `pk uninstall --scope project --dry-run` | 先看可卸载托管文件；不带 `--dry-run` 才移除，不删除知识正文 |
| `pk doctor` / `pk where` | 查看 Agent 能力和 Skill 安装健康、工具/规则路径；它不是对业务项目的可信度审计 |

全局 CLI 不会因为代码目录变了就自动在运行中升级。用新版本源码包/仓库重装全局 `pk`，然后若使用个人副本再执行 `pk update --scope project` 或实际安装的用户级 `--scope user`。这升级的是 Skill 文件，**不是重写业务知识文档**；手改过的 Skill 遇到冲突会保留，不应用 `--force` 代替确认。

## 使用规则但不自动发现 Skill 的 AI

在业务项目目录执行 `pk prompt init --full`，把完整输出交给 AI 以及你的实际任务。之后按需要选择 `understand` / `document` / `update` 等获取相应完整指引，不需要先初始化项目。`pk prompt` 不自动分析仓库或写文档，没有文件访问能力的聊天只能使用手动提供的材料。其具体示例见 [AI 使用手册](ai-usage.md#如何提供-pk-prompt-的文本)。

## 维护工具包

工具自身开发用 `npm test` 验证回归；`npm pack --dry-run` 查看离线包内容。离线生成用 `npm pack`，无需发布到公共 npm。如果是从此公开仓库直接获取源码，自行维护自己的分支时须确保代码与文档一起提交；项目的知识正文保存在各业务仓库，不写进本工具仓库当作通用规范。
