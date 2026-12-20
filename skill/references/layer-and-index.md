# Layer & Index — 认知模型与导航（非强制目录）

成熟知识区常能回答四类问题。这是**检索与选型视角**，不是所有项目必须遵守的物理目录树。

---

## 四层提问（认知模型）

| 读者问题 | 认知层 | 常见知识类型 |
|---|---|---|
| 功能/模块去哪找？ | 导航 | Architecture |
| 一次操作怎么跑？状态谁写？协议？ | 运行 | Flow / State / Protocol |
| 坏了先查哪？出过什么事？ | 诊断 | Playbook / Incident |
| 为什么是这样？债与兼容？ | 演进 | Evolution / ADR |

可选：UI 重改频繁时再增加「前端/组件」认知域（地图 / 模式 / 纯 UI 链）；带服务端的链路**引用**运行层知识，不复制。

**物理目录**由 `project-adaptation` + 项目配置决定：可合并层、可改名、可只要 Flow+Architecture。普通 CRUD 可不建演进目录；数据管道可自增 Pipeline 视角。

---

## 层间引用，禁止双抄

- Flow：时间序；状态细节 → State；字段全表 → Protocol。  
- Playbook：检查顺序；机制 → Flow；个案 → Incident。  
- 正式规格：链出 + 本侧差异。  
- 知识写**实际怎么跑**；「应该怎样」属于规格/变更说明，换类型或改写。

---

## INDEX（可选导航）

若项目使用 INDEX：

- 表：路径 | 类型或层 | 主题 | status | 一句话  
- **待写只占行，不建空文件**  
- 与正文对账  

不使用 INDEX 时：用知识区 README 的查询路径表，或项目已有目录 README。不强制统一 INDEX 格式。

---

## 归档与收编

有大量一次性说明时：迁到 archive（或等价）→ 知识文链接双改（正文 + related）→ 跑自检。  
活文档留正式 docs。映射表可放 archive 侧或知识区 README。

---

## 机械自检

建议覆盖：frontmatter、代码定位节、related/正文链接、INDEX 路径（若有）、项目配置列出的「成稿禁链」模式。  
通用脚本：`../scripts/check-knowledge-docs.mjs`。
