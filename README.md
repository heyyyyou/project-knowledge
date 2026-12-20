# Project Knowledge

**让 AI 读懂当前项目，并把值得长期保留的代码机制写成你能审阅、维护的项目知识。** `project-knowledge` 提供一套多 Agent 工作流和本地 CLI `pk`。知识库随每个业务项目保存，不绑定某一 AI 产品、也不要求先把知识库建好才可以使用。

需要能读取当前项目的 AI 执行分析；要写入知识文件，还须赋予对应工作区写权限。CLI 本身不调用 AI、不上传代码，也无第三方 npm 依赖。**安装只是准备；使用从在 AI 里提出「理解某模块」、或「更新哪些知识文档」开始。**

## 先看怎么用：每个 Skill 给 AI 的指令

进入**自己的业务项目**，打开能读取当前仓库的 AI 会话。支持 Agent Skills 的客户端可先用 `pk init` 安装（见 [安装与接入](#安装与接入)）；否则可用 `pk prompt <工作流> --full` 提供规则，见 [没有 Skills 自动发现时](#没有-skills-自动发现时)。

下面两条提示最常用，把方括号里的内容换成自己的模块或文档路径：

```text
【理解，不改文件】
用 project-knowledge 的 understand 工作流，只读理解本项目的【登录入口到发放凭证】。
给我真实调用链、状态或数据写入者、异常分支、文件和符号、未知与文档冲突。先不要修改文件。
```

```text
【代码改完，复核知识】
用 project-knowledge 的 update 工作流，对照本次代码变化和已有知识，先给影响清单：
哪些文档、哪些章节要改，各自依据什么？只读，先不要修改。
```

收到 `update` 的影响清单后，你可以批准具体范围：

```text
同意更新【docs/project-knowledge/runtime/flows/登录流程.md】里的【异常路径和重试字段】。
请对照当前代码复核后修改这两处，列清核验范围；其他未核实的章节保留 needs-review。
```

AI 改完文档后运行 `pk check`，再查看实际差异并提交。**`update` 是让 AI 修订知识正文；`pk update` 只是更新已安装的 Skill 文件。** `review`（抽查知识质量）、`incident`（沉淀真实故障）、`status`（看覆盖和待复核项）也各有用途。

### 七个 Skill，分别做什么

| 工作流（在 AI 里点名） | 什么时候用 | 你给它什么 | 它会交付什么 / 默认写入范围 |
|---|---|---|---|
| `init` | 第一次为项目制定知识接入方案 | 当前项目；可选指定必须了解的模块 | 已有文档盘点、适配和目录提案、首批 3–8 项的取证入口；**只提案，不建文件** |
| `understand` | 想搞懂某模块、调用链、协议或设计取舍 | 一个具体问题或入口，例如「下单后库存何时扣减」 | 按证据组织的解释、链路和各异常分支、文件与符号、未知/冲突；**只分析，不改文档** |
| `document` | 想把刚才核实过的知识留下来 | 已理解的主题、一个允许写入的路径或范围 | 按模板写选定章节、定位和核验范围，必要时登记 INDEX；写入前要批准 |
| `update` | 代码/需求变了，判断旧知识还能不能用 | 本次变更的范围，以及已有知识目录或路径 | 影响清单（直接/关联/待判断），给出要复核的章节和依据；**获批后才改对应内容** |
| `incident` | 已经发生过一次有价值的故障，要记录根因和检查法 | 现象、环境、日志或复现线索，以及批准的记录路径 | 保留事实、推测与已排除方向，整理定位/修复/回归；区分单次案例与可复用 Playbook |
| `review` | 批量检查已有知识是否可信、过时或重复 | 抽查文件或一个范围；例如「核查最近未核实的状态机」 | 区分错误事实、缺失证据、过时定位和覆盖缺口；先报告，不悄悄重写 |
| `status` | 想安排下一次知识维护工作 | 当前项目，或指定知识区 | 基于实际正文、核验日期和缺口列出优先事项；默认不改知识文件，不按篇数评质量 |

这是给 AI 的操作说明，不是七个新的 CLI 命令；要使用 `pk prompt` 提供指引，工作流名写作小写。`understand` 可以只做讲解，不创建任何目录；想保存时再明说「按刚才理解结果，用 `document` 写到这个路径」。需求变了但没有新代码，也能请 AI 用 `update` 对比旧文档；纯样式调整通常不需要更新知识。完整提示词、批准与更新后的核对步骤见 [对话与维护手册](docs/ai-usage.md) 和 [工作流细节](skill/README.md)。

## 安装与接入

需要 [Node.js](https://nodejs.org/) **18 或更高版本**，以及 `git`。

```bash
# 推荐：从 GitHub 的 Git 引用安装，升级后重跑同一命令即可
npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main

# 也可以用 GitHub CLI（先运行 gh auth login）
gh auth setup-git
npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main
pk version
```

公开仓库使用 npm 的 Git 地址安装时可能需要本机 Git 的 HTTPS 凭据，也可以用 GitHub tarball 安装默认分支：

```bash
gh auth setup-git
npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main

# 无需本地 Git 凭据：直接安装默认分支的源码包
npm install -g https://github.com/heyyyyou/project-knowledge/archive/refs/heads/main.tar.gz
```

也可以先 clone 再安装：

```bash
git clone https://github.com/heyyyyou/project-knowledge.git
npm install -g ./project-knowledge
```

或直接用 `npm link` 将当前工作副本链接为全局 `pk`（适合开发调试）。离线分发请运行 `npm pack`，再将生成的 `.tgz` 安装：`npm install -g ./project-knowledge-0.5.0.tgz`。

**安装 `pk` 后，在要分析的业务项目根目录给当前 AI 装 Skill：**

```bash
pk init                               # 交互选择自动发现的工具，或 [c] 指定目录
pk init --agent codex --no-scaffold  # 明确给当前项目的 Codex 装 Skill；客户端须支持该技能目录
pk init --agent agents --no-scaffold # 通用 Agent Skills 目录；须客户端支持
```

其他内置工具用相应 `--agent <id>`；**用 `--scope user` 可装到当前用户，用于其他满足该客户端规则的仓库。** 产品是否自动发现技能目录由客户端决定。Skill 写入指定目录不等于已经会自动触发，也不等于已经建好知识库。支持手动导入的助手可直接使用 [完整 Skill 目录](skill/README.md)，或下载整个 [skill 文件夹](https://github.com/heyyyyou/project-knowledge/tree/main/skill)。安装成功后回到上面的 [工作流示例](#先看怎么用每个-skill-给-ai-的指令)。

### 没有 Skills 自动发现时

在业务项目根目录执行 `pk prompt understand --full`（或 `document`、`update`），把完整输出和你的实际问题交给能访问该项目的 AI。不需要把工具仓库作为工作目录，也不必先初始化知识。**CLI 不会自行启动 AI；只有聊天能力且无法读取文件的网页，只能辅助分析提供的材料。** 如果已安装 Skill 但不自动触发，直接点名 Skill 和任务，或尝试「先读取当前项目的 `project-knowledge` Skill，再……」。完整平台和目录对照见 [任意项目使用说明](docs/using-in-your-project.md) 和 [不安装 CLI 的方式](docs/standalone-skill.md)。

## 项目结构与本地验证

```text
project-knowledge/
├── bin/pk.js
├── src/adapters/registry.js   # 主流注册表 + 运行时动态扫描 .<tool>/skills/
├── src/commands + src/core
├── skill/                     # 多 Agent 的工作流、模板和校验脚本
├── docs/                      # 业务项目指南、独立导入方式和安装说明
├── test/                      # 零依赖测试
└── .github/workflows/ci.yml   # GitHub Actions 测试
```

```bash
npm test                 # CLI、安装、升级、卸载和校验回归测试
npm pack --dry-run       # 查看离线包清单，不依赖外部 registry
```

更多场景和排障见 [USAGE.md](USAGE.md)；任务模板见 [Agent 工作流说明](skill/README.md)。贡献见 [CONTRIBUTING.md](CONTRIBUTING.md)，许可证：[MIT](LICENSE)。

## 自动扫描机制

1. **主流注册表**（13 个）：`cursor` / `claude` / `agents` / `codex` / `opencode` / `windsurf` / `copilot` / `gemini` / `cline` / `roo` / `trae` / `kiro` / `pi`。  
2. **动态扫描**：自动发现项目根与用户目录下任何含 `skills/` 或 `agent/skills/`（及 `~/.config/<name>/skills/`）的未知 Agent，标记 `[scanned]` 并可直接选用。  
3. **自定义兜底**：`--target <dir>` 或交互菜单 `[c]` 输任意目录，记录到 `.project-knowledge/config.json`，`update` / `uninstall` / `doctor` 自动追踪。  
4. **不自动安装 Skill**：`--agent none`（或菜单选 `0`）；若要建骨架须显式加 `--scaffold`，也可用 `pk prompt` 给任意 AI 提供规则。

## 常用命令

| 命令 | 作用 |
|---|---|
| `pk init` | 安装 Skill、选择预设；可不建业务正文，也可跳过 AI 只建骨架 |
| `pk init --agent <id\|all\|none> --scaffold` | 非交互一键建骨架（可配 `--knowledge-root` 和 `--preset minimal\|standard\|service\|frontend\|a,b`） |
| `pk init --target <dir>` | 安装到任意自定义路径 |
| `pk update` / `pk uninstall` | 自动发现已装 Agent + 自定义路径，安全升级 / 卸载 |
| `pk status` | 查看当前业务项目的配置、骨架与知识正文数、项目级 Skill 安装 |
| `pk check` | 检查文档格式、缺失的本地引用和定位标题（可接入 CI）；不核验语义 |
| `pk doctor` | 校验本机 CLI、Agent 扫描及 Skill 安装完整性 |
| `pk prompt [workflow] --full` | 生成供有文件权限的 AI 使用的完整工作流指引 |

也可用 `pk help`、`pk prompt --help`、`pk init --help` 和 `pk update --help` 查看选项。
