# `_legacy/` 索引

> **只读历史区。** 这里的文档不再维护，也不作当前权威。当前术语见 `../DETSH.GLOSSARY.md`，当前划分见 `../DETSH.ARCHITECTURE.md`，当前决议见 `../DETSH.DECISIONS.md`。
>
> 保留原则：不删除、只归档；每份都注明“为什么退役、被什么取代”。

---

## 1 本轮归档（v3 及第一轮提案）

| 文件 | 原身份 | 退役原因 | 当前替代 |
|---|---|---|---|
| `DETSH.README.v3.md` | 项目入口 | 旧阅读导航、旧规范链接 | `../DETSH.README.md` |
| `DETSH.ARCHITECTURE.v3.md` | v3 顶层架构（9 模块/契约/组合器） | 模块划分文档已归档；**契约/组合器语义保留** | `../DETSH.ARCHITECTURE.md`（v4） |
| `DETSH.GLOSSARY.v3.md` | v3 术语表（69 条旧术语） | 已合并进新术语表 Part I，原文保留 | `../DETSH.GLOSSARY.md` |
| `DETSH.GLOSSARY.v4-draft.md` | 上一版精简术语表草稿 | 已由“旧术语 + 新资料治理”合并版取代 | `../DETSH.GLOSSARY.md` |
| `DETSH.PENDENS.round1.md` | 第一轮 25 项待决及用户裁决 | 已整理为决议 | `../DETSH.DECISIONS.md` + `../DETSH.PENDENS.md` |
| `DETSH.NOTES.v3.md` | N-001–N-013 历史笔记 | 旧模型语境；保留历史 | `../DETSH.NOTES.md` |
| `DETSH.HANDOVER.1.md` | 第一次凋亡移交文档 | 凋亡产物，已被后续整理取代 | `../DETSH.DECISIONS.md` / `_legacy/INDEX.md` |
| `DETSH.Overview.v1.md` | v1 项目总览 | 已作废，内容散落旧文档 | 无 |
| `DETSH.DivisionSpecification.v1.md` | v1 划分规范 | 旧规范，引用失效 | `../DETSH.ARCHITECTURE.md` + `../DETSH.PREDEFINED.md` |
| `DETSH.DocumentSpecification.v1.md` | v1 文档规范 | 旧槽位/文档体系已废止 | `../DETSH.PREDEFINED.md` |
| `DETSH.DISCIPLINE.v1.md` | v1 纪律 | 旧规则体系；不再维护 | `../DETSH.PREDEFINED.md` 的检查节 |
| `DETSH.STATE.v1.md` | v1 状态占位 | 从未生效；新模型用 STATE 记录 | `../DETSH.PREDEFINED.md` §5.7 |
| `DETSH.DocumentSystem.v0.1.md` | 第一轮 AC 设计提案 | 已被新预定义资料体系取代 | `../DETSH.PREDEFINED.md` |
| `DETSH.DocumentMigration.v0.1.md` | 第一轮迁移方案 | 本轮已实际归档，方案过期 | `_legacy/INDEX.md` |
| `DETSH.ModuleDivisionProposals.v2.5.md` | 旧 8 模块划分建议 | 旧模块划分已废止 | `../DETSH.ARCHITECTURE.md`（v4） |

---

## 2 旧模块文档（v1/v3）

| 文件 | 旧模块 | 退役原因 | 当前归属 |
|---|---|---|---|
| `SCDMG/SCDMG.ARCHITECTURE.md` | `SCDMG` 领域核心 | 契约/组合器体系废止 | `GC` 治理核心 |
| `EACG/EACG.ARCHITECTURE.md` | `EACG` 资料管理 | 旧资料模型 | `MS` 资料体系 |
| `NVTA/NVTA.ARCHITECTURE.md` | `NVTA` 验证 | 旧验证规则体系 | `MS`/`GC` 内部检查 |
| `HRO/HRO.ARCHITECTURE.md` | `HRO` 应用层 | 旧应用层契约 | `RT` 运行时 |
| `PCMA/PCMA.ARCHITECTURE.md` | `PCMA` 事实容器 | 旧事实模型 | `MS.GRAPH` |
| `FWGC/FWGC.ARCHITECTURE.md` | `FWGC` 文件/版本 | 旧持久化模型 | `PS` 持久化 |
| `LUDP/LUDP.ARCHITECTURE.md` | `LUDP` 决策/LLM | 旧交互模型 | `IX` 交互 |
| `OLC/OLC.ARCHITECTURE.md` | `OLC` 观测 | 旧观测模型 | `RT.LOG` |

---

## 3 更早世代（v0–v2）

| 文件 | 世代 | 说明 |
|---|---|---|
| `CACArchitecture.md` | v0 | 原始设计 |
| `CDMGArchitecture.md` | v0 | 原始设计 |
| `DivisionSpecification.md` | v0 | 原始划分规范 |
| `SMDDG/SMDDG.ARCHITECTURE.md` | v1 | 第一版新架构 |
| `CDMDC/CDMDC.ARCHITECTURE.md` | v2 | 第二版 |
| `README.md` | — | 旧归档说明 |

---

## 4 使用规则

1. **可以读**：需要考古、追溯旧决策、理解旧术语时读。
2. **不要引用为权威**：新文档不得把 `_legacy/` 的内容当作当前依据；如需引用，标明“历史”。
3. **不要再写**：除本索引外，不在 `_legacy/` 新增或修改文档。
4. **不要复制**：旧文档中的规则/术语若要复活，先写入当前术语表或决议，再引用当前文档。
