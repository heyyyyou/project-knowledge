# Project Knowledge

一个可移植的项目知识库 CLI 与多 Agent Skill：让任意项目中的 AI 助手先读真实代码，理解模块和链路，再按你的批准写入项目知识、随代码变更维护。CLI 名称为 `pk`。

**CLI 本身不调用 AI，也无第三方 npm 依赖。** 真正的项目理解与知识维护需要能读取项目、写入知识文档的 AI 助手；使用现有 AI 即可，`pk` 不是模型、不会上传代码或调用外部接口。从 GitHub 首次获取或升级需要网络。`pk init` 自动扫描当前项目及本机上的 Agent 应用（不限于某几个），也支持指定 `--target <dir>` 与 `pk prompt` 指引。

## GitHub 获取与安装

需要 [Node.js](https://nodejs.org/) **18 或更高版本**，以及 `git`。

```bash
# 推荐：从 GitHub 的 Git 引用安装，升级后重跑同一命令即可
npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main

# 也可以用 GitHub CLI（先运行 gh auth login）
gh auth setup-git
npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main
pk version
```

仓库设为**公开仓库**后，npm 从 Git 地址安装通常需要本地 Git 的 HTTPS 凭据。可先运行 `gh auth login` 并配置 Git 凭据，也可以直接把默认分支的源码包安装到全局：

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

## 在任意项目中使用

**进入要分析的业务项目，而不是在这个工具的源码目录里执行。** 只需 `pk` 和一个可用的 AI，不要求先建立知识库；每个业务项目的知识都保存在那个项目。

**第一步：把它接入项目中的 AI**

先尝试自然语言触发（推荐，从实际使用的常用 AI 里选一个）：

```bash
pk init                               # 交互选择自动发现的工具，或 [c] 指定目录
pk init --agent codex --no-scaffold  # 明确给当前项目的 Codex 装 Skill；客户端须支持该技能目录
pk init --agent agents --no-scaffold # 通用 Agent Skills 目录；须客户端支持
```

若产品支持 Skills，用相应 ID 装到当前项目，或 `--scope user` 放用户级目录；不同客户端是否自动发现由工具决定。不知道对应 ID、客户端不支持，或想用于网页对话时，在业务项目根目录执行 `pk prompt understand --full`，将输出交给可访问当前文件的 AI；它只生成指引，不会自行运行 AI。也可以 [单独导入 Skill 目录](docs/standalone-skill.md)，不需要 CLI。**安装 Skill 不等于已建知识库。**

**第二步：在 AI 里先理解，再选择写入和更新**

在业务项目内打开 AI，把具体任务和下面的提示发给它。用普通网页对话时，规则文本可选择 `pk prompt` 输出；若该对话无法访问项目文件，只能辅助分析已提供的材料，不能自动跟踪本地代码变更。

```text
使用 project-knowledge，先只读理解本项目从「用户登录」入口到「凭证发放」的真实链路。
给出事实、假设、未知/冲突及代码定位，暂不写文件。
```

看懂后，需要沉淀时可说：

```text
把刚了解的登录链路写成项目知识。只允许写 docs/project-knowledge/runtime/flows/login.md，
并登记到 INDEX；只写已证实的机制，列明核验范围，未知部分保留 needs-review 或标未知。
```

**改代码后更新知识：** 在实际修改和测试之后的 AI 会话中说：

```text
使用 project-knowledge 的 update 工作流，对照本次代码变化复核已有知识。
先输出应更新的文档、章节和核验范围，不要修改文件。
```

审阅后批准具体范围即可写入，随后用 `pk check` 检查格式和本地引用。**AI 的 `update` 更新知识正文；命令 `pk update` 更新已安装的 Skill，不扫描本次变更，也不自动改业务知识。** `document` 新建知识、`review` 审查、`incident` 复盘真实故障、`status` 盘点覆盖与待复核项。参见 [项目使用与更新指南](docs/using-in-your-project.md)、[工作流和对话示例](USAGE.md)。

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
