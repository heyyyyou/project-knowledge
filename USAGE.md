# project-knowledge (`pk`) 使用说明

`pk` 是一个本地命令行工具，内置一套跨工具的**项目知识库规范与模板**。它帮你：

1. 把 Skill 安装给当前项目或用户下实际支持的 AI；同一套规则也适用于其他项目。没有自动发现时，用 `pk prompt` 提供指引。
2. 按需生成知识目录骨架、登记项目，提供安装/更新的保护与 Markdown 基础校验。

**使用入口：** 先看 [用 AI 和文档体系读懂整个项目](docs/building-the-knowledge-base.md)——从已有资料盘点、总览与导航开始，沿主链写流程，补状态/协议与排障，再随项目变化维护。本文件侧重 `pk` 的安装、目录和其他可选命令，不必先读完才能开始搭文档。

**真正理解和写知识的是 AI。** 安装 CLI/Skill 不会自动分析代码、改写业务文档或创建知识库正文。在业务项目里完成安装后该说什么、怎么批准与更新，先看 [在任意项目中使用](docs/using-in-your-project.md)。不想装 CLI 的可看 [单独导入 Skill](docs/standalone-skill.md)。

**只想先试理解、再写一篇、以后再更新？** 在业务项目的 AI 会话中依次使用下面的说法；`understand`、`document`、`update` 是 Skill 工作流，无需先把它们变成终端命令。完整示例见 [AI 对话与维护手册](docs/ai-usage.md)。

| Skill / AI 工作流 | 触发用的话 | 实际产出 |
|---|---|---|
| `init` | “用 `project-knowledge` 的 `init` 盘点仓库，给我目录提案和 3–8 篇优先知识主题，先别写文件。” | 适配已有文档的接入计划；是否建目录仍由你决定 |
| `understand` | “用 `understand` 理解当前项目【登录流程】，只读，给我事实/未知、调用链与代码定位，不要修改文件。” | 对话里的有证据分析，先不必建立知识库 |
| `document` | “把刚理解的【登录流程】用 `document` 写到【批准的路径】，只写已核实的机制并登记 INDEX。” | 实际知识正文、代码定位、核验范围；只在批准后写入 |
| `update` | “用 `update` 对照本次修改的代码，列出哪些知识文档/章节需要复核。先给清单，不要改。” | 有依据的影响清单；确认范围后批准改对应知识 |
| `review` | “用 `review` 抽查【知识区】和当前代码是否一致，报告过时事实、缺失证据、重复内容。” | 知识质量审查；`pk check` 只是其中的基础格式和引用检查 |
| `incident` | “用 `incident` 整理一次真实故障，标注已证实根因、排除的假设和回归证据，写前确认允许的路径。” | 故障记录、修复及复用的排查线索 |
| `status` | “用 `status` 看已有知识、待复核和缺口，建议下一步。先只读。” | 覆盖与维护重点；不放任一份空模板来冲篇数 |

若 AI 没有自动读取规则：`pk prompt understand --full` 或 `pk prompt update --full` 会输出对应入口和完整规则；把它贴入自己的 AI 对话会话语境并指出当前业务项目，详见 [指令粘贴和权限](docs/ai-usage.md#如何提供-pk-prompt-的文本)。**本工具不自行调用 AI，不会自动生成知识的更新摘要，也不能代替代码与文档的真实变更。** 没有 GitHub 登录也可离线安装和使用；没有可访问代码的 AI，不能自动跟踪本项目后续的改动。

---

## 一、环境要求

- **Node.js >= 18**（零第三方 npm 依赖，离线环境也能直接装）
- **Git**（仅从 GitHub 获取或升级工具时需要；安装后的知识库创建和校验不需要 Git）
- 支持 Windows（PowerShell / CMD）、macOS、Linux

验证环境：

```bash
node -v
```

---

## 二、安装（拿到工具后第一步）

从 GitHub 获取请先看 [README 的安装步骤](README.md#开始协作的工具准备)。以下是离线包和本地工作副本的安装方式。

### 离线包安装

```bash
npm install -g ./project-knowledge-0.5.0.tgz
```

> Windows PowerShell 下如果路径带空格，请给安装路径加引号，例如 `npm install -g "./my downloads/project-knowledge-0.5.0.tgz"`。

### 本地源码或 Git 仓库安装

```bash
# 本地目录直接装
npm install -g /path/to/project-knowledge

# 开发调试：用 npm link 注册全局 pk（取消链接用 npm unlink -g project-knowledge）
npm link
# 从本项目的公开仓库安装（npm 从 Git 地址安装需要先配置 Git 的 HTTPS 授权）
npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main

# 或直接安装默认分支的公开源码包，无需配置 Git 的远端授权
npm install -g https://github.com/heyyyyou/project-knowledge/archive/refs/heads/main.tar.gz
```

### 验证安装成功

```bash
pk version
# 应输出当前版本号，例如 0.5.0
```

> 卸载全局命令行：`npm uninstall -g project-knowledge`（不会删除任何项目的知识库文档）。

---

## 三、在项目里怎么用

进入你的业务项目根目录（`cd /path/to/your-project`），按场景选命令：

### 场景 A：第一次接入，交互式一步到位（推荐）

```bash
pk init
```

命令行会按需做两件事（骨架与项目配置仅在当前业务项目缺少知识区时选择创建）：

1. **扫描本机和当前项目里的 AI 工具**（内置 13 个主流工具，同时自动发现其他 `.<tool>/skills` 目录）：
   - 输入序号选择要安装的工具，多个用逗号隔开（如 `1,2`）
   - 输入 `0`：不装到任何 AI 工具（纯终端使用）
   - 输入 `c`：手动输入任意自定义 Skill 目录
   - 输入 `a`：展开可指定的工具列表
2. **可选建立知识库目录骨架**（已有知识区则跳过）：
   - 确认后可选知识库根目录（默认 `docs/project-knowledge`）
   - 可选 4 套预设或手输目录名：
     - `1` 极简（仅入口文件，不预建空子目录）
     - `2` 通用四层（`architecture` / `runtime` / `troubleshooting` / `evolution`）
     - `3` 服务端项目（`architecture` / `runtime` / `protocols` / `troubleshooting` / `operations`）
     - `4` 前端项目（`architecture` / `frontend` / `runtime` / `troubleshooting`）
     - 或直接输入逗号分隔的目录名，例如 `architecture,data,troubleshooting`

完成后项目里会生成：

```text
your-project/
├── .project-knowledge/config.json             # 记录知识库路径、已有文档源、自定义目标
└── docs/project-knowledge/                    # 知识库根目录（路径可自定义）
    ├── README.md                              # 知识库维护规则与准入标准
    ├── INDEX.md                               # 总索引表（后续新文档在此登记）
    ├── project-knowledge.config.md            # 本项目文档映射（自动扫描出 README / docs 等）
    └── <你选的子目录>/
```

> 骨架建好后可通过 `pk check` 做基础检查。它**不会编造或分析业务文档**，也不会覆盖已有文件。`INDEX.md` 的链接示例可能是模板用词；`pk check` 会提示 `待写` 对应文件未建，可在写完真实文档后登记。**安装 Skill 不等于已初始化业务知识，建好骨架也不等于已有可复用的正文。**

### 场景 B：一条命令跳过交互（适合脚本或熟悉参数后）

```bash
# 纯命令行建通用四层骨架，不装任何 AI Skill
pk init --agent none --scaffold

# 同时装给 Cursor 并建服务端骨架
pk init --agent cursor --scaffold --preset service

# 自定义知识库位置和子目录
pk init --agent claude --scaffold --knowledge-root docs/kb --preset architecture,runtime,troubleshooting

# 先预览会建哪些文件，不实际写入
pk init --agent cursor --scaffold --dry-run
```

> 如果只需要装 Skill，不想建目录，加 `--no-scaffold`。

### 场景 C：项目里已经有知识库文档

直接运行 `pk init` 或 `pk init --agent cursor`：

- `pk` 会自动检测到已有知识库（有入口文件和正文文档），**跳过建骨架步骤，绝不覆盖已有内容**，只补装 Skill 并把现有路径登记到 `.project-knowledge/config.json`。

### 场景 D：给用户级安装 Skill（在有此规则的项目中共用）

不想在每个项目下放一份 Skill 文件，可以装到本机用户目录（例如 `~/.cursor/skills/project-knowledge`）：

```bash
pk init --scope user
# 或指定工具
pk init --agent cursor,claude --scope user
```

`--scope user` 的交互菜单仍会扫描本机，不会自动给所有 Agent 复制文件；无交互环境请指定 `--agent` 或 `--target`。只有实际使用该 Skill 的 AI 才会尝试按规则分析，且以当前所在项目的配置和数据为准。不保证所有客户端从任意目录装载规则。详见 [安装与已有知识库](docs/usage-guide.md#pk-init-安装-skill-与建骨架的区别)。

### 场景 E：不用 AI IDE，纯终端或搭配网页版大模型

```bash
pk init --agent none --scaffold
pk prompt understand --full # 把完整工作流规则贴给有当前项目访问权限的 AI
pk prompt update --full     # 把更新知识文档的指引贴给 AI，不自动改知识
pk prompt document --full   # 把新建项目知识文档的规则贴给具备读写权限的 AI
pk prompt init --paths      # 查看本地规范和工作流文件的绝对路径
```

`pk prompt` 只生成文本，不自己运行 AI 或自动写进某个聊天窗口。可用名称：`init` / `understand` / `document` / `update` / `incident` / `review` / `status`；[常用流程和粘贴方式](docs/using-in-your-project.md#其他任意-ai-助手从-pk-prompt-开始)。

例如，粘贴 `pk prompt update --full` 的输出后，再追加：

```text
以下才是本次任务：请检查当前项目刚改过的【模块】对已有知识的影响。
先只列相关文档、拟改章节和依据，暂不修改。我要更新的是知识正文，不是 Skill。
```

---

## 四、日常常用命令速查

| 命令 | 做什么 |
|---|---|
| `pk init` | 扫描 AI 工具 + 安装 Skill +（可选）直接建知识库骨架 |
| `pk status` | 查看当前业务项目知识标记、骨架与正文数量、项目级 Skill 安装情况 |
| `pk check [知识区根]` | 检查文档格式、缺失的本地引用、定位标题和可读性；不核验代码与语义；配置登记了根之外可用 `-- <目录>` 明确传入 |
| `pk doctor` | 体检：检查 CLI 版本、已安装的 Skill 完整性、是否有本地修改冲突 |
| `pk update --scope project` | 用当前 `pk` 的内置 Skill 安全更新已装副本，保留手改文件；与 AI 的 `update` 工作流不同 |
| `pk uninstall` | 卸载本项目里的 Skill（只删未修改的托管文件，**绝不删知识库文档**） |
| `pk prompt [workflow] --full` | 给有文件访问权的 AI 提供可解释的完整工作流指引 |
| `pk where` | 查看当前 `pk` CLI 和内置 Skill 文件的本机安装路径 |
| `pk version` / `pk help` | 查看版本号 / 命令帮助 |

---

## 五、安全边界（升级和卸载会不会误删东西）

- **不覆盖已有文件**：建骨架时遇到已存在的 `README.md`、`INDEX.md` 等文件会直接跳过（`skip (exists)`）。
- **升级保护手改文件**：每次安装会在 Skill 目录内生成 `.pk-manifest.json` 记录文件哈希。`pk update` 发现某个文件被你手动改过时，会报冲突并保留你的版本，只有显式加 `--force` 才覆盖；你自己新增的文件永远保留。
- **卸载不碰业务数据**：`pk uninstall` 只移除未改动的托管 Skill 文件，**绝不删除** `docs/project-knowledge/` 里的任何文档，也不删除 `.project-knowledge/config.json`。

---

## 六、分发与发布

仓库提供 CI 和自动 `prepack` 测试。GitHub `main` 是源码入口，不自动发布到 npm registry；从 Git 安装不需要先进行 `npm publish`。

发版（维护者）：先运行 `npm test` 和 `npm pack --dry-run`，更新 `package.json` 版本与验证信息后，提交并推送一个版本标签（如 `v0.5.0`）。重跑 `npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main` 或指定标签即可更新全局 CLI；各业务项目再执行 `pk update` 刷新 Skill 文件。

### 离线包：本地打包与安装

在源码仓库根目录执行打包，生成的 `.tgz` 可在自己的电脑上离线安装或归档：

```bash
npm pack
```

当前目录会生成 `project-knowledge-0.5.0.tgz`（包含 CLI、全部 Skill 文件和文档）。生成物已被 Git 忽略，不应提交；发布包内容可用 `npm pack --dry-run` 核对。

在自己的电脑上安装并验证：

1. 安装：`npm install -g ./project-knowledge-0.5.0.tgz`
2. 验证：`pk version`
3. 按 [任意项目使用指南](docs/using-in-your-project.md) 将 Skill 接入现有 AI，再下发理解、建档或更新任务。
4. 日常校验：`pk check`；查看项目状态：`pk status`；查看命令：`pk help`。

### 公开仓库：克隆与安装

在任意电脑克隆公开的源码仓库，然后在本机安装：

```bash
git clone https://github.com/heyyyyou/project-knowledge.git
npm install -g ./project-knowledge
```

### 本机升级与维护

1. 更新全局命令行：重装离线包或公开仓库的新版本，例如 `npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main`。
2. 在已有 Agent Skill 的业务项目里运行 `pk update --scope project`（用户级安装加 `--scope user`）更新 Skill。先检查 `--dry-run`；不影响知识正文。仅按 `pk prompt` 使用规则时，重新获取公开仓库的新版规则即可；代码修改后的知识更新由 AI 的 `update` 工作流完成。

---

## 七、常见问题排障

### 1. 装完后提示 `'pk' 不是内部或外部命令`

npm 全局 bin 目录未加入系统 `PATH`。查看全局前缀：

```bash
npm prefix -g
```

把 `npm prefix -g` 的输出加入环境变量 `PATH`（Windows 全局 bin 通常使用该目录，macOS/Linux 通常是 `<prefix>/bin`），重开终端即可。**已安装的 Skill 不会让任意 AI 自动理解一个新项目**：还需该 AI 能读取项目，并遵循 Skill 或 `pk prompt --full` 的流程。

### 2. Windows PowerShell 提示 `无法加载文件 pk.ps1，因为在此系统上禁止运行脚本`

在当前用户下允许本地脚本运行一次即可：

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

或者临时用 CMD / Git Bash 执行 `pk` 命令。

### 3. CI 或非交互终端运行 `pk init` 报错退出

非交互终端无法弹出选择菜单，工具不会擅自默认装到 `.cursor/`。请显式指定目标：

```bash
pk init --agent none --scaffold
# 或
pk init --agent cursor --scaffold --preset standard
```
