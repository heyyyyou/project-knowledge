# Project Knowledge

一个可移植的项目知识库 CLI 与多 Agent Skill：先用代码证据沉淀项目运行机制，再随代码变更复核、维护知识文档。CLI 名称为 `pk`。

**主要流程可在离线环境运行，无需安装 npm 依赖、Node 内置以外的任何包或在线 AI。** 从 GitHub 首次获取或升级代码需要网络访问。`pk init` 运行时自动扫描当前项目与本机上的 Agent 应用（不限于某几个），也支持任意 `--target <dir>` 与纯终端模式。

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

仓库设为**公开仓库**后，npm 从 Git 地址安装通常需要本地 Git 的 HTTPS 凭据。可先运行 `gh auth login`，再为 Git 配置凭据；也可以直接把默认分支的源码包安装到全局：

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

**快速上手（在你的项目根目录）：**

```bash
pk init                    # 交互选择 Agent，并按需要建立知识库骨架
pk init --agent none --scaffold   # 不安装 Agent Skill，只建通用四层骨架
pk status                  # 查看知识库状态
```

详见 [使用与分享说明](USAGE.md)、[Agent 工作流说明](skill/README.md)。安装或卸载 Skill 不会删除业务项目知识文档。

```text
project-knowledge/
├── bin/pk.js
├── src/adapters/registry.js   # 主流注册表 + 运行时动态扫描 .<tool>/skills/
├── src/commands + src/core
├── skill/                     # Markdown 工作流、模板与知识库校验脚本
├── test/                      # 零依赖测试
└── .github/workflows/ci.yml   # GitHub Actions 测试
```

## 本地验证与贡献

```bash
npm test                 # CLI、安装、升级、卸载和校验回归测试
npm pack --dry-run       # 查看离线包清单，不依赖外部 registry
```

完整交互流程、离线使用与常见问题排障见 [USAGE.md](USAGE.md)。贡献与反馈请见 [CONTRIBUTING.md](CONTRIBUTING.md)。许可证：[MIT](LICENSE)。

## 自动扫描机制

1. **主流注册表**（13 个）：`cursor` / `claude` / `agents` / `codex` / `opencode` / `windsurf` / `copilot` / `gemini` / `cline` / `roo` / `trae` / `kiro` / `pi`。  
2. **动态扫描**：自动发现项目根与用户目录下任何含 `skills/` 或 `agent/skills/`（及 `~/.config/<name>/skills/`）的未知 Agent，标记 `[scanned]` 并可直接选用。  
3. **自定义兜底**：`--target <dir>` 或交互菜单 `[c]` 输任意目录，记录到 `.project-knowledge/config.json`，`update` / `uninstall` / `doctor` 自动追踪。  
4. **纯终端 / 无 Agent**：`--agent none`（或菜单选 `0`）+ `pk prompt init [--full|--paths]` + `pk check`。

## 常用命令

| 命令 | 作用 |
|---|---|
| `pk init` | 自动扫描并弹出交互菜单（选完 Agent 后可直接选目录预设建知识库骨架，不必开 Agent 对话） |
| `pk init --agent <id\|all\|none> --scaffold` | 非交互一键建骨架（可配 `--knowledge-root` 和 `--preset minimal\|standard\|service\|frontend\|a,b`） |
| `pk init --target <dir>` | 安装到任意自定义路径 |
| `pk update` / `pk uninstall` | 自动发现已装 Agent + 自定义路径，安全升级 / 卸载 |
| `pk doctor` / `pk status` / `pk check` | 健康检查 / 项目状态 / 知识库校验 |
| `pk prompt [workflow]` | 纯终端 / 任意 AI 入口 |
