# project-knowledge (`pk`) 使用与分享说明

`pk` 是一个本地命令行工具，内置一套跨工具的**项目知识库规范与模板**。它帮你做两件事：

1. 把知识库目录骨架（`README.md`、`INDEX.md`、`project-knowledge.config.md` 和子目录）一键建好，不依赖打开 AI 对话。
2. 把对应的 Skill 规则装进你本机在用的 AI 编程工具（Cursor、Claude Code、Codex、Windsurf、Trae 等，也支持纯终端），并负责后续安全升级与校验。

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

从 GitHub 获取请先看 [README 的安装步骤](README.md#github-获取与安装)。以下是离线包、本地工作副本和其他分发形式的安装方式。

### 方式 1：拿到单个 `.tgz` 压缩包（最常用）

```bash
npm install -g ./project-knowledge-0.5.0.tgz
```

> Windows PowerShell 下如果路径带空格，请给安装路径加引号，例如 `npm install -g "./my downloads/project-knowledge-0.5.0.tgz"`。

### 方式 2：拿到本地源码目录或已经 clone 的仓库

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

命令行会自动做两件事：

1. **扫描本机和当前项目里的 AI 工具**（内置 13 个主流工具，同时自动发现其他 `.<tool>/skills` 目录）：
   - 输入序号选择要安装的工具，多个用逗号隔开（如 `1,2`）
   - 输入 `0`：不装到任何 AI 工具（纯终端使用）
   - 输入 `c`：手动输入任意自定义 Skill 目录
   - 输入 `a`：展开全部支持的 13 个工具列表
2. **询问是否直接建立知识库目录骨架**（如果项目里还没有知识库）：
   - 确认后可选知识库根目录（默认 `docs/project-knowledge`）
   - 可选 4 套预设或手输目录名：
     - `1` 极简（仅入口文件，不预建空子目录）
     - `2` 通用四层（`architecture` / `runtime` / `troubleshooting` / `evolution`）
     - `3` 服务端项目（`architecture` / `runtime/flows` / `runtime/protocols` / `troubleshooting` / `operations`）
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

> 骨架建好后立即可以通过 `pk check` 检查。它**只建结构和入口文件，不会编造业务文档**，也不会覆盖任何已存在的文件。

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

### 场景 D：给用户全局安装 Skill（所有项目共用）

不想在每个项目下放一份 Skill 文件，可以装到本机用户目录（例如 `~/.cursor/skills/project-knowledge`）：

```bash
pk init --scope user
# 或指定工具
pk init --agent cursor,claude --scope user
```

`--scope user` 的交互菜单仍会扫描本机，不会自动给所有 Agent 复制文件；无交互环境请指定 `--agent` 或 `--target`。

### 场景 E：不用 AI IDE，纯终端或搭配网页版大模型

```bash
pk init --agent none --scaffold
pk prompt init --paths    # 查看本地规范与模板文件的绝对路径
pk prompt document --full # 输出完整工作流规则，可直接贴给任意 AI 工具
```

可用工作流名称：`init` / `understand` / `document` / `update` / `incident` / `review` / `status`。

---

## 四、日常常用命令速查

| 命令 | 做什么 |
|---|---|
| `pk init` | 扫描 AI 工具 + 安装 Skill +（可选）直接建知识库骨架 |
| `pk status` | 查看当前项目知识库状态（未初始化 / 已建骨架 / 已初始化及文档数） |
| `pk check` | 检查知识库文档格式、索引链接和必填项（可接入 CI 或 git hook） |
| `pk doctor` | 体检：检查 CLI 版本、已安装的 Skill 完整性、是否有本地修改冲突 |
| `pk update` | 安全升级项目里已装的 Skill（跳过被你手改过的文件，加 `--force` 强制覆盖） |
| `pk uninstall` | 卸载本项目里的 Skill（只删未修改的托管文件，**绝不删知识库文档**） |
| `pk prompt [workflow]` | 输出指定工作流的路径或完整指引 |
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

以下为离线分享和可选的其他分发方式。

### 方式 1：发单个 `.tgz` 离线包（无需外部服务）

在源码仓库根目录执行打包：

```bash
npm pack
```

当前目录会生成一个单文件：`project-knowledge-0.5.0.tgz`（包含 CLI、全部 Skill 文件和顶层 README/USAGE）。生成物已被 Git 忽略，不应提交；发布包内容可用 `npm pack --dry-run` 核对。

直接把这一个 `.tgz` 文件通过微信 / 飞书 / 邮件 / 内网网盘发给同事即可。

**你可以直接把下面这段话连同 `.tgz` 发给对方：**

> 这是项目知识库初始化工具 `pk`（需要 Node.js >= 18，无需联网）。安装和用法：
> 1. 安装：`npm install -g ./project-knowledge-0.5.0.tgz`
> 2. 验证：`pk version`
> 3. 到你的项目根目录执行：`pk init`（按提示选你用的 AI 工具和目录预设，选完直接把知识库结构建好）
> 4. 日常校验：`pk check` / 查看状态：`pk status` / 帮助：`pk help`

### 方式 2：分享自己的 GitHub 仓库（协作与持续更新）

协作时将提交推送到指定分支。向项目贡献无需获得 `main` 写入权限；可先 fork，再在自己的分支上开发并提交 Pull Request。请勿把访问令牌写进 remote URL 或 README：

```bash
npm test
git add .
git commit -m "fix: describe the change"
git push -u origin main
```

同事安装（或日后升级）只需一条命令：

```bash
git clone https://github.com/heyyyyou/project-knowledge.git
npm install -g ./project-knowledge
```

### 方式 3：发到公司内网 npm 私服（Verdaccio / Nexus / GitLab Registry）

仅当你希望发到 npm 私服时，先确认包名与目标 registry 的命名空间和权限。本项目的 `private` 未启用，指定私有 registry 不会代替 npm 登录：

```bash
npm publish --registry https://your-internal-npm-registry/
```

同事只需：

```bash
npm install -g project-knowledge --registry https://your-internal-npm-registry/
```

### 日后发新版本时，接收方怎么升级？

1. 更新全局命令行：重跑一遍 `npm install -g ./project-knowledge-<新版本>.tgz`（或 `npm install -g git+https://github.com/heyyyyou/project-knowledge.git#main`）。
2. 在各业务项目里运行 `pk update`，安全更新项目里的 Skill 模板文件（不影响已写好的知识库文档）。

---

## 七、常见问题排障

### 1. 装完后提示 `'pk' 不是内部或外部命令`

npm 全局 bin 目录未加入系统 `PATH`。查看全局前缀：

```bash
npm prefix -g
```

把输出路径（Windows 上通常是 `C:\Users\<用户名>\AppData\Roaming\npm`；macOS/Linux 通常是 `<prefix>/bin`）加入环境变量 `PATH`，重开终端即可。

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
