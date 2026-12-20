# Workflow: review — 知识质量审查

**目标：** 检查知识是否仍可信、可导航、与代码一致。  
**触发：** 用户说终审/审查知识区；大收编后；发版前；`status` 暴露大量 `needs-review`。

读：`evidence-rules.md`、`documentation-policy.md`、`layer-and-index.md`。

---

## 审查维度

| 检查项 | 重点 |
|---|---|
| 准确性 | 关键断言是否符合当前代码/测试 |
| 证据 | 代码定位；验证依据是否可复验 |
| 核验范围 | `last_verified` 是否夸大（只核两节却暗示全文） |
| 完整性 | 关键分支/异常是否缺失 |
| 一致性 / 冲突 | 按 evidence-rules 冲突表处理，不静默覆盖 |
| 重复性 | 双抄正式规格或层间复制 |
| 时效性 | 归档断链、定位失效 |
| 机械完整性 | related、frontmatter、INDEX（若有）、配置中的禁链模式 |

---

## 步骤

1. 跑机械自检（安装 CLI 时用 `pk check`，或 Skill 的 `scripts/check-knowledge-docs.mjs`）。  
2. 读 INDEX：active / needs-review / 待写 / historical 分布。  
3. 抽查高价值篇（跨模块 Flow、State 写入者、排障入口）——**对代码**，不凭印象。  
4. 抽查层间引用：前端↔runtime、playbook↔flow。  
5. 输出报告（下表）；P0 先修断链与错误事实。  
6. 大改仍须用户确认；断链/错字/INDEX 对账可直接修并汇报。

---

## 报告模板

```markdown
## 知识审查报告
范围：…
机械自检：N 问题（摘要）
| 级 | 文档 | 问题 | 建议 |
抽查结论：…
未覆盖的高价值缺口（若有）：…
```

分级：P0 断链/错误事实/私有词泄漏；P1 自述与现状矛盾、缺定位；P2 深度不足；P3 行号漂移等。
