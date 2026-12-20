# Project Knowledge — 使用说明

面向 AI Agent 的**项目知识构建与持续维护** Skill。

- **Skill 是什么：** 教能访问项目文件的 Agent「怎么发现、怎么写、怎么维护」长期机制知识。装上后不自动生成项目知识；要明确提出理解、编辑或更新任务。不把任意网页聊天自动接上本地代码。  
- **Skill 不是什么：** 不是某个仓库里的 `docs/project-knowledge/` 内容本身。  
- **成功标准：** 新 Agent 更快理解项目；代码变了能知道该复核哪篇知识——**不是文档篇数**。

安装位置（Cursor）：放入个人或项目的 skills 目录，例如：

```text
~/.cursor/skills/project-knowledge/
# 或
<repo>/.cursor/skills/project-knowledge/
```

保证目录内有 `SKILL.md`，重启/新开对话后即可被描述触发。

一般推荐使用 `pk` 自动检测并安装到实际支持的 Agent，见 [项目主页](../README.md) 和 [在任意项目中使用](../docs/using-in-your-project.md)。下文是规范本身的使用说明，独立于 CLI 也可阅读。

---

## 1. 什么时候用

| 你说 / 场景 | Agent 应走 |
|---|---|
| 给这个项目建知识体系、做 init | `init` |
| 理解某某流程 / 模块 / 状态机 | `understand` |
| 把理解写成知识文档 | `document` |
| 改完代码，知识要不要更新 | `update` |
| 复盘一次故障 | `incident` |
| 知识区终审 / 抽查 | `review` |
| 知识体系建到哪了 | `status` |

**不要用本 Skill 做：** 纯样式文案琐事；把 README/规格全文再抄一份；无写入授权时改知识库。

与其它文档工作的关系（由**项目配置**决定具体路径，Skill 不硬绑某一工具名）：

| 材料 | 角色 |
|---|---|
| 正式规格 / 对接文 | 成稿可链的权威 |
| 过程/私有笔记 | 可读取证；成稿是否可链见配置 |
| 变更说明（若有） | 「这次改了什么」；知识区管「长期怎么跑」 |
| 本 Skill 产出 | 机制 + 代码定位 + 可维护 |

---

## 2. 怎么用（对人）

### 首次接入（推荐顺序）

1. 对新开 Agent 说：  
   `用 project-knowledge 做 init，先交审核包，不要建文件。`
2. 检查审核包：事实/推断/未知、文档体系适配表、首批 3–8 项、硬停。  
3. 回复例如：`按方案建` / 或删改首批后再批。  
4. Agent 仅在批准范围内创建：知识区 README、（可选）INDEX、**`project-knowledge.config.md`**、首批文档按你的授权一篇篇来。

### 日常理解与落档

```text
用 project-knowledge 理解 <主题>，先出理解结果，不要改知识文件。
```

确认后再：

```text
按刚才 understand 的理解结果，用 document 写到 docs/project-knowledge/runtime/flows/登录流程.md，
只允许写这一篇并登记 INDEX；只写已证实的机制，未知部分保留 needs-review。
```

### 改代码之后

```text
用 project-knowledge update：根据本次 diff 出知识影响清单，先不要改文件。
```

看清单后再授权，例如：

```text
同意更新清单第 2、3 项，只修改「异常路径」和「重试参数」两节。
对着当前代码和测试再核实，更新后写清这次核验范围，不改其他文档，其他未核实节保持 needs-review。
```

### 审查 / 状态

```text
对 docs/project-knowledge 做 review
# 或
project-knowledge status
```

### 自检（可选）

在仓库根：

```bash
node <path-to-skill>/scripts/check-knowledge-docs.mjs [知识区根]
# 默认知识区根：docs/project-knowledge
```

扩展配置中可写 `成稿禁链模式: <正则>` 一行；新骨架的表里也可填 `成稿禁链模式` 项，值为正则表达式。脚本会在有有效配置时检查成稿是否误链，无该项则跳过。此检查不是外部网页可用性或真实性的验证。

---

## 3. 权限（务必知道）

| 操作 | 默认 |
|---|---|
| 扫描、读代码、分析、交方案/清单 | 允许 |
| 新建知识文档 | 仅已批准范围 |
| 修改已有知识 | 须本任务明确写入授权 |
| 删除 / 大规模重组 / 改项目文档规范 | 必须确认 |
| 「理解一下」顺手改五篇知识 | **禁止** |

**分析授权 ≠ 写入授权。**

**写法和更新示例：** 想长期保存时要在理解之后点名一个小范围，例如“允许写 `docs/project-knowledge/runtime/flows/login.md`，核对后的范围包括正常调用链；异常分支尚未确认，保留 `needs-review`”。更新时先说“用 `update` 对照当前变更，先给影响清单”，批准具体文档/章节后再改；不要直接要求“全部重写”。CLI 的 `pk update` 是 Skill 宿主的升级命令，不负责业务知识正文。

---

## 4. 项目配置（可移植核心）

批准 init 后，建议在知识区根生成 `project-knowledge.config.md`，记录：

- 知识区根路径  
- 正式规格（成稿可链）  
- 过程材料（可读取证）及成稿是否禁链  
- 是否用 INDEX  
- 自检命令、代码分析工具（可写「无」）  
- 可选：`成稿禁链模式` 正则  

**没有 OpenSpec、没有其它文档 skill 的仓库也能用**——适配表写「无」即可。

---

## 5. 目录里有什么

```text
project-knowledge/
├── SKILL.md                 # Agent 入口（原则、权限、路由）
├── README.md                # 本使用说明
├── references/              # 按需读的规范
│   ├── knowledge-model.md   # 知识类型菜单
│   ├── layer-and-index.md   # 四层认知（非强制目录）、导航
│   ├── evidence-rules.md    # 取证、冲突处理
│   ├── documentation-policy.md
│   ├── maintenance-policy.md  # 核验范围、影响追踪
│   └── project-adaptation.md  # 配置与目录自适应
├── workflows/               # 七个任务（勿再加）
│   ├── init.md
│   ├── understand.md
│   ├── document.md
│   ├── update.md
│   ├── incident.md
│   ├── review.md
│   └── status.md
├── templates/               # 选用，不必填满每一节
│   ├── architecture.md
│   ├── flow.md
│   ├── state-machine.md
│   ├── protocol.md
│   ├── incident.md
│   └── playbook.md
└── scripts/
    └── check-knowledge-docs.mjs
```

Agent 每次应：**SKILL.md + 一个 workflow + 至多 1～2 份 reference**，不要整包塞进上下文。

---

## 6. 好知识长什么样（验收感）

- 有**代码定位**（文件 + 符号）  
- 事实 / 推断 / 未知分开  
- 验证依据里写清**本次核验范围**（避免 `last_verified` 假全文可信）  
- 与正式规格不双份抄录；层间不双抄（Flow 不重写整份 State）  
- 冲突先报告，未确认不覆盖  

---

## 7. 打包分发（推荐走 CLI 包）

本目录是多 Agent Skill 的规范正文，位于源码仓库与命令行包的 `skill/` 下。推荐先从 [项目主页安装 CLI](../README.md)：

```bash
npm install -g <本机包路径或 .tgz>
pk init              # 交互选择该项目的 Agent 目标（Cursor 对应 .cursor/skills/）
pk init --scope user --agent cursor   # 仅在用户级安装到 Cursor
```

勿把某仓的 `docs/project-knowledge/` 打进本 Skill。知识内容始终留在各项目仓库。
