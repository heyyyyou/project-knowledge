# 安装 Skill 与已有知识库

在项目根目录执行 `pk init`，先选择要装 Skill 的 AI，再决定是否建立目录。**安装和建空骨架只做准备；怎样组织文档、写入口与导航、搭起整个项目的知识体系，请看 [用 AI 和文档体系读懂整个项目](building-the-knowledge-base.md)。** 本页是目录和安装选项参考，新手可从搭建指南开始。

## `pk init` 安装 Skill 与建骨架的区别

```text
可选工具目录（装给 AI）                    可选知识目录（存本项目的知识）
.agents/skills/project-knowledge/  ─────>  docs/project-knowledge/
项目自带规则和模板                            实际业务机制、代码定位与审核记录
```

- 安装 Skill 可以选择当前项目或用户级。**不选目录不等于不能分析**：没有安装到项目的 AI 也可以按 `pk prompt --full` 指引工作。
- 知识只属于当前业务项目，默认 `docs/project-knowledge/` 也是相对业务项目根目录。`--knowledge-root` 可以改成该仓库内另一个安全相对路径。
- `--scaffold` 在当前项目建入口、骨架和项目配置；`--no-scaffold` 只装 Skill。建骨架不写虚构业务内容；已有知识文件不覆盖。**不要在工具自己的源码仓库里演示初始化，先切换到消费它的项目。**

自主接入时多数 AI 会先扫描现存 `.agents/skills`、`.codex/skills` 等；只挑实际使用的工具，不要理所当然地让所有 AI 读所有目录。需要知道扫到哪些可执行 `pk init`、展开列表，或 `pk doctor`。可用 `--dry-run` 先看写入目标，无需猜测目录。

## 可用预设

| `--preset` | 为示例骨架预建的目录（不预建业务正文） |
|---|---|
| `minimal` | 只有 `README.md`、`INDEX.md`、`project-knowledge.config.md` |
| `standard` | `architecture`、`runtime/flows`、`runtime/state-machines`、`runtime/protocols`、`troubleshooting/playbooks`、`troubleshooting/incidents`、`evolution` |
| `service` | `architecture`、`runtime`、`protocols`、`troubleshooting`、`operations` |
| `frontend` | `architecture`、`runtime`、`frontend`、`troubleshooting` |
| `a,b,...` | 自定义逗号隔开的安全相对目录名 |

预设是起点，不是知识分类的强制规范。可以在 AI 接入方案中根据实际项目调整，保留已有目录与文档。

## 常见用法与命令

```bash
# 脚本/非交互：仅装当前项目的通用 Agent Skill，不建知识目录
pk init --agent agents --no-scaffold

# 装给 Claude Code 并生成服务预设骨架（已有知识区会跳过建骨架）
pk init --agent claude --scaffold --preset service

# 仅给当前用户装的 Skill 放在用户级目录（下列只是已存在时复用）
pk init --scope user --agent cursor,claude --no-scaffold

# 只预览项目级安装
pk init --target .agents/skills/project-knowledge --scaffold --dry-run
```

非交互工具如果不给 `--agent`/`--target`，会以错误退出并提示；不会默认挑一个 AI。`--scope user` 的交互方式也可能列出本机检测到的工具，输出目录以实际选择为准；用指定的 ID/target 可避免全装。仅用户级装 Skill 时不需要建立业务项目配置。

## 旧文档与目录

`pk init --agent my-agent` 已识别你已有 `docs/project-knowledge/` 的正文入口和正文文件，或 `config.json` 中指定的已有知识区。**当前 CLI 只自动探测常见文件/目录信号，不等于全面理解业务文档。** 对不使用默认路径的已有知识体系，直接告诉 AI 读取什么，参考其中已有文档和规则；需要项目定位记录时可 `pk init --target <Skill 目录> --knowledge-root <该仓库内路径> --no-scaffold`。它不会搬移或覆盖你的正式文档，也不要因为预设和现有结构不同就强行搬迁。

`project-knowledge.config.md` 是 AI 写文档时可按需填写的项目适配表；`.project-knowledge/config.json` 是工具的路径与安装记录。CLI 自动检测不会把所有项目的知识自动索引或建立向量图谱，AI 每次按实际项目解析，有 INDEX 可用来导航。

## 工具自身的生命周期

这些命令只动“工具或 Agent 的托管文件”，不充当知识更新的触发器。工具命令例子如下（在业务项目根目录运行）：

```bash
pk status                         # 项目配置、骨架/正文情况、装到哪些项目级工具
pk doctor                         # 扫描本机工具与检测到的安装，检查托管文件/待更新
pk check                          # 校验项目知识区；支持自定义知识根的一部分自动关联
pk update --scope project         # 从当前全局 pk 更新已识别的项目 Skill 副本
pk update --scope project --dry-run
pk update --target path/to/skill
pk uninstall --scope project --dry-run
```

**卸载/更新前选用自己安装的 scope/目标。** 卸载只移未修改的托管副本，保留手改文件、额外文件和知识正文；`--force` 仅用于明确覆盖 Skill 冲突，不要用强制更新代替知识修订。修改源代码后全局安装的 `pk` 不会自动热更新，需要重装全局包；之后再按需要的 scope `pk update`。独立 Skill 版本需从其来源获取。

关于项目实际知识区：`pk check -- <路径>` 可明确传入一个尚未在工具配置里登记的自定义根；`pk status`、`pk doctor` 对该自定义根的建议可能不如在 AI 中手动指定可靠。`project-knowledge.config.md` 的 `成稿禁链模式` 由正则控制；`pk check` 通过并不保证事实正确、安全脱敏或真正的外部链接可访问。
