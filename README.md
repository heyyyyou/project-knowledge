# Project Knowledge

**用 AI 和一套项目文档，把整个项目理解清楚。** 从系统边界到核心流程，再到重要状态与排障经验，逐步搭出能带着人和 AI 阅读、修改代码的知识体系。

一个项目一套知识文档，保存在项目自己的仓库中；`project-knowledge` 提供构建和维护这套体系的 Skill 与辅助 CLI。**重点是把文档体系搭起来、串得起来、持续有用，不是运行多少 `pk` 命令。**

## 从文档体系开始

整套路线见 [用 AI 和文档体系读懂整个项目](docs/building-the-knowledge-base.md)。先用一张总览地图认识系统，再沿真实业务主线写流程；必要时补状态、协议或排障专题。文档的入口和关联应带读者到具体实现，读者再查文档并回看当前代码。

这里的“搭建”是**让 AI 配合你整理现有资料、核实当前项目并写入知识正文**，不是仅安装 CLI 或铺好空文件夹。需要能访问当前项目的 AI；写入文档要你明确批准范围。原来的正式规范继续在原处维护，知识区补充实现机制、证据和导航。

### 可选的建档路线

1. **盘点与地图。** 在业务项目里让 AI 用 `init` 盘点已有资料，先给出少量优先主题与理由。选一张好用的系统总览和一条值得优先理解的链路，不必一开始补满所有类型。
2. **理解一条主线，形成第一篇。** `understand` 追踪实际入口、调用方/被调用方、关键分支；确认结果后以 `document` 保存成流程或架构文档。让知识区的 `README.md` 告诉读者接着去看哪篇；再让已写的文档相互链接。
3. **围绕功能扩容。** 补充与主线紧邻的状态机、协议和另一条重要业务链；有真实故障再记录 `incident`，将常见诊断顺序与具体案例区分开。每个主题只留下说明结构、规则或取舍所需的证据和机制。
4. **使用、复核和修整。** 从知识区入口和索引让 AI 找答案、再按定位查源码；`review` 检查是否仍准确，`status` 找覆盖与待办，`update` 在修改后先找受影响文档，再经批准修改相应章节和导航。

如何选目录、每篇写什么、如何安排先后、怎样判断读得懂，以及每一步可直接发给 AI 的提示，都在 [文档体系搭建指南](docs/building-the-knowledge-base.md)。本仓库的 [知识类型说明](skill/references/knowledge-model.md) 和 [分层与索引原则](skill/references/layer-and-index.md) 是判断材料角色的参考，不是强制复制一套空目录。

### 几句能直接用的 AI 指令

先在有项目访问权的 AI 会话中点名需要的工作流。下面只是示例，方括号要换成自己的主题或范围：

```text
用 project-knowledge 的 init 工作流，先只读理解当前项目的入口、模块边界与已有文档。
建议一套阅读路线和最多 3–8 篇优先知识主题，各给取证入口和理由。先交方案，别写文件。
```

```text
用 project-knowledge 的 understand 工作流，只读梳理【登录从入口到凭证发放】的真实链路。
标清跨模块入口、关键分支与写入者、源码/测试证据及未知，先不要改知识文档。
```

```text
根据已经核实的内容，把【登录凭证发放】整理成 docs/project-knowledge/runtime/flows/login.md。
只允许写这一篇并更新知识区 README/INDEX 的导航；写实际机制与核验范围，未知留待复核。
```

```text
这次改了【支付重试策略】。用 project-knowledge 的 update 先审查哪些知识文档的哪些章节受影响，
列出依据和复核范围，暂不修改。我要更新项目知识，不是更新 Skill。
```

[完整 AI 对话与维护手册](docs/ai-usage.md) 展开这七个工作流；[Skill 正文](skill/README.md) 给 AI 读取实际规则。

## 开始协作的工具准备

有按 Agent Skills 规范工作的 AI（如 Cursor、Claude Code、Codex CLI）时，安装后把规则装进**当前业务项目**或用户目录，再在 AI 里提出上面这类任务。`pk` 命令、支持的工具、安装方式和目录预设集中写在 [工具安装与维护](docs/commands.md)，不需要先学会这些命令再搭文档。

例如可显式使用通用 Agent Skills 目录（客户端须支持）：

```bash
# 首次获取工具时可安装公开仓库的源码包，无需 npm registry
npm install -g https://github.com/heyyyyou/project-knowledge/archive/refs/heads/main.tar.gz

# 进入自己的业务项目，安装 Skill；不会创建业务知识正文
pk init --agent agents --no-scaffold
```

不知道客户端读哪个目录或工具不自动识别 Skill 时，可用 `pk prompt init --full` 把它生成的规则完整交给有项目访问权限的 AI。也可以 [手工导入整个 Skill](docs/standalone-skill.md)，不要求安装 CLI。**`pk` 不自行调用 AI；没有项目访问权的网页聊天只能依据你提供的材料辅助。**

## 文档体系与工具分别放在哪里

```text
业务项目/
├── docs/…                     # 你原有的正式规范、接口与设计文档
├── docs/project-knowledge/    # 可选起点：本项目的机制说明、定位、关系与导航
└── .agents/skills/…           # 可选：供 AI 调用的工作流与模板，不存你的业务机制

project-knowledge/             # 本工具包，不会替你存业务知识
├── docs/                      # 文档体系搭建指南、使用范例、工具安装与发布说明
├── skill/                     # 生成和维护项目知识的规则与模板
├── src/、bin/                 # 可选的 CLI；不参与模型的代码理解
├── test/、.github/workflows/  # 回归测试和 CI
└── USAGE.md                   # 命令参考；偏好从文档体系入手时不需要先读
```

工具本身也向使用它的项目示范拆分：正式文档、使用指南和 Skill 各在其位。在业务项目里，以 **`docs/project-knowledge/README.md` 作为阅读起点、`INDEX.md` 作为按需查询的目录**，保持实际路径与项目约定一致即可。

## 环境、发布与开发

使用 CLI 时要求 Node.js 18+、零第三方 npm 依赖；安装本项目自身时可能需要 Git 或网络。已有 AI 可以直接通过 [Skill 目录](skill/README.md) 使用知识工作流。仓库由维护者更新，未自动发布到 npm 或市场；从公开仓库安装与手动导入均不要求团队账号。

修改工具代码后在本仓库运行 `npm test`，用 `npm pack --dry-run` 检查离线包清单。贡献见 [CONTRIBUTING.md](CONTRIBUTING.md)；许可证 [MIT](LICENSE)。
