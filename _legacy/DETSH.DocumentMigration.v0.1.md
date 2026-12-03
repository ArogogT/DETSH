---
artifact: ART-DETSH-MIGRATION
node: NODE-DETSH
kind: proposal
schema: detsh/migration@0.1
status: proposal
conformance: L0
authority: none
write: user / llm
source: 手工撰写
created: 2026-10-28
scope: 把现有 25 个文件整理到 AC 文档体系；只给方案，不执行移动
related:
  - DETSH.PENDENS.md
  - DETSH.DocumentSystem.md
  - DETSH.HANDOVER.md
---

# DETSH 文档迁移方案（v0.1）

> **定位**：本文回答“现有 DETSH 文档可以如何按规范整理”。它是一份**待批准的执行方案**，不是已执行的记录。
>
> **约束**：在用户批准 `DETSH.PENDENS.md` 的 Wave 0（P-01～P-04、P-19）之前，**不移动、不删除、不重写任何现有文件**。本文的 Phase 0 只做冻结与清单。
>
> **原则**：不删除、只退休；不重写、先拆分；不追求一次到位、先跑通一个节点。

---

## 0 结论摘要

现状是 **25 个文件**（18 份活跃 + 1 份移交 + 6 份已归档），其中至少 10 份口径过时。问题不是“文件太多”，而是：

1. 旧规范（`DivisionSpecification` / `DocumentSpecification` / `DISCIPLINE`）仍在根目录，**看起来是现行规范**；
2. 旧文档没有**稳定身份、单元、边**，所以无法被变更传播消费；
3. 唯一一次凋亡产出的是**散文移交文档**，没有改变任何单元归属，所以无效。

整理目标不是“根目录变短”，而是：

> **根目录只剩“当前有效的治理面 + 一个账本区 + 一个遗留区”；每份留下的文档都有 ID、有 schema、有边、有门禁；退休的文档可追溯、可重定向。**

目标根目录（Phase 5 完成后）：

```
DETSH/
├── DETSH.ESTABLISHMENT.yaml     体制（Ledger）
├── DETSH.STATE.yaml             状态（Ledger）
├── DETSH.README.md              视图
├── DETSH.ARCHITECTURE.md        视图（契约/划分）
├── DETSH.RATIONALE.md           主观论证（authored）
├── DETSH.GLOSSARY.md            视图（术语账本）
├── DETSH.DECISIONS.md           视图（DR）
├── DETSH.PENDENS.md             表单（未决）
├── DETSH.NOTES.md               自由笔记（append-only）
├── DETSH.CHECKS.yaml            规则（Ledger）
├── DETSH.ModuleDivisionProposals.md   提案（status: proposal，非权威）
├── _ledger/                     树/术语/决议/契约/单元/边/报告/变更
├── _legacy/                     退休文档 + INDEX + redirects
└── <9 个模块目录>/                SCDMG 完整；其余 8 个为 planned stub（TSAS 需新建目录）
```

根目录仍是 **11 个文件**，但组成变了：**10 份治理制品 + 1 份明确标注的提案**；其中 6 份旧文档（`Overview` / 两份旧规范 / `DISCIPLINE` / `HANDOVER` / 旧 `STATE.md`）退休到 `_legacy/`，留下者全部账本化（有 ID、schema、边、门禁）。文件数不追求变少，追求**每一份都知道自己为什么在、谁在读、缺了会怎样**。

---

## 1 现状清点

### 1.1 文件清单（25）

| # | 文件 | 世代 | 现状判定 |
|---|---|---|---|
| 1 | `DETSH.README.md` | v3 | 可保留内容，但结构与链接过时 |
| 2 | `DETSH.ARCHITECTURE.md` | v3 | 一半可渲染、一半主观；契约表有效 |
| 3 | `DETSH.GLOSSARY.md` | v3 | 术语权威；但形态是散文 + 表格，不可解析 |
| 4 | `DETSH.NOTES.md` | 混合 | 有效；N-001–N-012 需分诊 |
| 5 | `DETSH.STATE.md` | v1 | 占位符，从未生效 |
| 6 | `DETSH.HANDOVER.md` | 新 | 凋亡产物；信息集中但无结构 |
| 7 | `DETSH.ModuleDivisionProposals.md` | v2.5 | 提案；8 模块的唯一划分建议 |
| 8 | `DETSH.DivisionSpecification.md` | v1 | 过时规范；20 处引用失效 |
| 9 | `DETSH.DocumentSpecification.md` | v1 | 过时规范；将被本设计取代 |
| 10 | `DETSH.DISCIPLINE.md` | v1 | 规则可抽取，散文过时 |
| 11 | `DETSH.Overview.md` | v1 | 已作废；仅考古价值 |
| 12 | `SCDMG/SCDMG.ARCHITECTURE.md` | v3 | 有效；同样需拆分 |
| 13 | `EACG/EACG.ARCHITECTURE.md` | v1 | 过时框架 |
| 14 | `NVTA/NVTA.ARCHITECTURE.md` | v1 | 过时框架 |
| 15 | `HRO/HRO.ARCHITECTURE.md` | v1 | 过时框架 |
| 16 | `PCMA/PCMA.ARCHITECTURE.md` | v1 | 过时框架 |
| 17 | `FWGC/FWGC.ARCHITECTURE.md` | v1 | 过时框架 |
| 18 | `LUDP/LUDP.ARCHITECTURE.md` | v1 | 过时框架 |
| 19 | `OLC/OLC.ARCHITECTURE.md` | v1 | 过时框架 |
| 20 | `_legacy/README.md` | — | 归档说明 |
| 21 | `_legacy/CACArchitecture.md` | v0 | 已归档 |
| 22 | `_legacy/CDMGArchitecture.md` | v0 | 已归档 |
| 23 | `_legacy/DivisionSpecification.md` | v0 | 已归档 |
| 24 | `_legacy/SMDDG/SMDDG.ARCHITECTURE.md` | v1 | 已归档 |
| 25 | `_legacy/CDMDC/CDMDC.ARCHITECTURE.md` | v2 | 已归档 |

> 注：`DETSH.HANDOVER.md` 是第 19 份活跃文件，不计入原“18 份活跃”。本表按实际 25 份计。

### 1.2 三个“看起来是规范”的陷阱

| 文件 | 为什么危险 | 处置 |
|---|---|---|
| `DETSH.DivisionSpecification.md` | 位于根目录、标题是“规范”，但引用已关闭的 C1/C4/C5/C7/C11/C31 与已废止概念 | 退休到 `_legacy/`；有效内容转 `CHECKS`/`RATIONALE` |
| `DETSH.DocumentSpecification.md` | 同上；整套组织原则将被 AC 体系替换 | 退休；由 `DETSH.DocumentSystem.md` 提案取代，最终由 harness spec 取代 |
| `DETSH.DISCIPLINE.md` | 规则仍有效，但形态是散文；与 `ARCHITECTURE §7`、`GLOSSARY §7` 三处重复 | 抽成 `CHECKS.yaml`，散文退休 |

**迁移的第一优先级不是补模块文档，而是拆掉这三个陷阱。** 只要它们还在根目录，任何新读者都会先读错。

---

## 2 目标模型

### 2.1 根节点制品

| 制品 | 形态 | 权威域 | 来源 | 门禁 |
|---|---|---|---|---|
| `ESTABLISHMENT` | ledger | 资料分类/解析/映射/profile | 手写 + 元控制 | G1/G10 |
| `STATE` | ledger | 节点状态/事务/检查点 | 工具 | G1/G9/G12 |
| `README` | view | 无 | 账本渲染 | G1 |
| `ARCHITECTURE` | view | 无（契约的视图） | `contracts.yaml` + `tree.yaml` + `bindings.yaml` | G6 |
| `RATIONALE` | blob | 划分理由/核心思想 | 人/LLM | G6（引用） |
| `GLOSSARY` | view | 无（术语账本的视图） | `terms.yaml` | G1 |
| `DECISIONS`（DR） | view | 无（决议账本的视图） | `decisions.yaml` | G9/G10 |
| `PENDENS` | form | 无（未决视图） | `decisions.yaml` | G1/G9 |
| `NOTES` | blob | 用户意图（自由） | 人 | 无 |
| `CHECKS` | ledger | 规则 | 人 + 元控制 | G10 |
| `ModuleDivisionProposals` | blob | 无（提案） | 人 | 无（L0） |

### 2.2 `_ledger/` 布局

| 文件 | 内容 | 写入 |
|---|---|---|
| `tree.yaml` | 子节点、角色、状态、profile | L1 |
| `terms.yaml` | 术语 | 术语工具 |
| `decisions.yaml` | 决议/待决/洞见/事件/债务 | 事务 |
| `contracts.yaml` | 契约 | 事务 |
| `bindings.yaml` | 组合器/接口绑定 | 事务 |
| `units.yaml` | 单元注册表（id/key/owner/path/hash） | 解析器 |
| `edges.yaml` | 边 | 声明/激活 |
| `reports.yaml` | 不可变报告 | 事务 |
| `changes.jsonl` | 变更事件 | append-only |

### 2.3 模块节点

| 节点 | 目标符合度 | 本次动作 |
|---|---|---|
| `SCDMG` | L2 | 拆分 + 抽账本 + 试点 |
| `DETSHContracts` | L0 | 仅 `ESTABLISHMENT` stub + 契约清单 |
| `EACG` / `NVTA` / `HRO` / `PCMA` / `FWGC` / `LUDP` / `OLC` / `TSAS` | L0 | 前 7 个迁 v1 文档到 `_legacy/` 并写 stub；`TSAS` 当前无目录/文档，新建 stub |
| `DETSHComposer` | L0 | stub；其契约由根 `contracts.yaml` 承载 |

**planned stub** 是本次迁移的关键机制：一个节点可以在树中存在、被父节点引用，但只有 `ESTABLISHMENT`，没有 `ARCHITECTURE`/`README`。`tree.yaml` 标记 `status: planned`，G6 只对 `active` 节点生效。这样不会为了“目录完整”而重写 7 份过时文档。

---

## 3 逐份处置表

> 动作：`保留-改造` / `拆分` / `抽取后退休` / `退休` / `保留` / `新建`。
> 所有“退休”均为移动到 `_legacy/`，不删除。

| # | 现有文件 | 动作 | 目标 | 说明 |
|---|---|---|---|---|
| 1 | `DETSH.README.md` | 保留-改造 | `DETSH.README.md`（view） | 重写为账本渲染；移除对旧规范的引用 |
| 2 | `DETSH.ARCHITECTURE.md` | 拆分 | `DETSH.ARCHITECTURE.md`（view）+ `DETSH.RATIONALE.md` | 契约/划分→账本；核心思想/理由→RATIONALE |
| 3 | `DETSH.GLOSSARY.md` | 抽取后改造 | `DETSH.GLOSSARY.md`（view）+ `_ledger/terms.yaml` | 约 70 条术语逐条抽取；保留 `legacy_anchor` |
| 4 | `DETSH.NOTES.md` | 保留 | `DETSH.NOTES.md`（append-only） | 补 N-013；N-001–N-012 分诊为决议/洞见，但原文不删 |
| 5 | `DETSH.STATE.md` | 退休 | `_legacy/DETSH.STATE.v1.md` + `DETSH.STATE.yaml` | 旧文件是占位符；新状态账本落地 |
| 6 | `DETSH.HANDOVER.md` | 抽取后退休 | `_legacy/DETSH.HANDOVER.1.md` | §4 D1–D10 → 待决记录；§5 → 债务/决议；§3.3 → 本迁移方案 |
| 7 | `DETSH.ModuleDivisionProposals.md` | 保留 | 同名（blob，`status: proposal`） | 8 模块唯一建议；每写完一个模块，退休对应章节 |
| 8 | `DETSH.DivisionSpecification.md` | 抽取后退休 | `_legacy/DETSH.DivisionSpecification.v1.md` | 仍有效的划分规则 → `CHECKS`/`RATIONALE`；其余作废 |
| 9 | `DETSH.DocumentSpecification.md` | 退休 | `_legacy/DETSH.DocumentSpecification.v1.md` | 由 `DETSH.DocumentSystem.md` 提案取代；最终规范随 harness 发布 |
| 10 | `DETSH.DISCIPLINE.md` | 抽取后退休 | `DETSH.CHECKS.yaml` + `_legacy/DETSH.DISCIPLINE.v1.md` | E-1–E-29 → 规则记录；`[约定]` → `mode: manual` |
| 11 | `DETSH.Overview.md` | 退休 | `_legacy/DETSH.Overview.v1.md` | 已作废；仅考古 |
| 12 | `SCDMG/SCDMG.ARCHITECTURE.md` | 拆分 | `SCDMG/SCDMG.ARCHITECTURE.md` + `SCDMG/SCDMG.RATIONALE.md` + `SCDMG/_ledger/contracts.yaml` | 试点；契约/机制/构建顺序分别落账本 |
| 13 | `EACG/EACG.ARCHITECTURE.md` | 退休 | `_legacy/EACG/EACG.ARCHITECTURE.v1.md` + `EACG/EACG.ESTABLISHMENT.yaml` | v1 框架已废；写 planned stub |
| 14 | `NVTA/NVTA.ARCHITECTURE.md` | 退休 | 同上 | 同上 |
| 15 | `HRO/HRO.ARCHITECTURE.md` | 退休 | 同上 | 同上 |
| 16 | `PCMA/PCMA.ARCHITECTURE.md` | 退休 | 同上 | 同上 |
| 17 | `FWGC/FWGC.ARCHITECTURE.md` | 退休 | 同上 | 同上 |
| 18 | `LUDP/LUDP.ARCHITECTURE.md` | 退休 | 同上 | 同上 |
| 19 | `OLC/OLC.ARCHITECTURE.md` | 退休 | 同上 | 同上 |
| 20 | `_legacy/README.md` | 保留 | `_legacy/README.md` | 补充归档规则 |
| 21 | `_legacy/CACArchitecture.md` | 保留 | 不动 | 已归档 |
| 22 | `_legacy/CDMGArchitecture.md` | 保留 | 不动 | 已归档 |
| 23 | `_legacy/DivisionSpecification.md` | 保留 | 不动 | 已归档 |
| 24 | `_legacy/SMDDG/SMDDG.ARCHITECTURE.md` | 保留 | 不动 | 已归档 |
| 25 | `_legacy/CDMDC/CDMDC.ARCHITECTURE.md` | 保留 | 不动 | 已归档 |

### 3.1 新增文件

| 新文件 | 用途 | 何时 |
|---|---|---|
| `DETSH.ESTABLISHMENT.yaml` | 根体制 | Phase 1 |
| `DETSH.STATE.yaml` | 根状态 | Phase 2 |
| `DETSH.DECISIONS.md` / `DETSH.PENDENS.md` | 决议视图/未决表单 | Phase 3 |
| `DETSH.CHECKS.yaml` | 规则 | Phase 3 |
| `_ledger/*` | 账本 | Phase 2 |
| `_legacy/INDEX.md` / `_legacy/redirects.yaml` | 归档索引/重定向 | Phase 5 |
| 7 个模块的 `ESTABLISHMENT.yaml` | planned stub | Phase 5 |

---

## 4 分期执行

> 每期都有 **Gate** 与 **Rollback**。任何 Gate 失败，停在当期，不进入下一期。

### Phase 0 · 冻结与基线（半天）

| 步 | 动作 |
|---|---|
| 0.0 | **当前 `C:\Projects\DETSH` 不是 git 仓库（实测）**：先 `git init` + 首次提交，或生成完整目录快照；否则本方案的 tag / `git mv` 回滚不成立 |
| 0.1 | git tag `pre-ac-0`（若无 git，先初始化/备份） |
| 0.2 | 生成 25 个现有文件 + 本轮 3 份提案的哈希清单 `_legacy/inventory.json`（共 28） |
| 0.3 | 冻结：除本方案三个文档外，不再新增/修改文档 |
| 0.4 | 用户批准本方案与 PENDENS Wave 0 |

**Gate**：用户签字；哈希清单完整。
**Rollback**：无改动，删 tag 即可。

### Phase 1 · 创世清单（1–2 天）

| 步 | 动作 |
|---|---|
| 1.1 | 写 `DETSH.ESTABLISHMENT.yaml`：materials/plugins/profile（`standard`）/checks（report-only） |
| 1.2 | 写 `_ledger/tree.yaml`：根 + 11 个子节点；仅 `SCDMG` 为 active，其余为 planned（L0） |
| 1.3 | 对 25 个文件跑分类：governed/legacy/unmanaged/excluded |
| 1.4 | 产出覆盖率报告：每个文件一行，未分类必须为 0 |

**Gate**：G1 通过；覆盖率 100%；无 `UNCLASSIFIED`。
**Rollback**：删除新增的两个文件与报告。

### Phase 2 · 抽取账本（3–5 天，最重）

按“先术语、再决议、再契约、再规则”的顺序：

| 子期 | 来源 | 目标 | 校验 |
|---|---|---|---|
| 2a 术语 | `GLOSSARY.md` 全部 `###` 条目 + 附录 A/D | `_ledger/terms.yaml` | 条目数一致；每条有 `legacy_anchor`；无重复 ID |
| 2b 决议/待决/洞见/事件/债务 | `NOTES` N-001–N-012；`ARCHITECTURE §8`；`GLOSSARY 附录 B/C`；`HANDOVER §4/§5` | `_ledger/decisions.yaml` | 所有 `[待决·*]` 有 `legacy_id`；D1–D10 有对应记录；无丢失 |
| 2c 契约/绑定 | `ARCHITECTURE §2`；`SCDMG §2/§5.8` | `_ledger/contracts.yaml`、`bindings.yaml` | 契约 ID 不变；每条有六项构成；绑定方向正确 |
| 2d 规则 | `DISCIPLINE E-1–E-29`；`ARCHITECTURE §7`；`GLOSSARY §7 V1–V27` | `_ledger/checks.yaml`（或 `DETSH.CHECKS.yaml`） | 每条有 `legacy_id`；`[约定]`→`manual`；可执行→`auto` |
| 2e 树 | `ARCHITECTURE §0/§3`；`ModuleDivisionProposals` | `_ledger/tree.yaml` | 9 模块 + Contracts/Composer + 状态 + 角色 |
| 2f 状态 | `STATE.md` 提案 + 当前实际状态 | `DETSH.STATE.yaml` | ST1–ST4 决议；根聚合；检查点 |

**抽取方法**：先跑 dry-run 脚本，输出 `extraction-report.json`（条目数、未解析引用、重复项、疑似丢失），人工抽查 10%；确认后再写账本。**不要直接手写 70 条术语。**

**Gate**：数量对得上；抽查通过；所有旧 `[待决]` 都有落点（open 或 legacy）。
**Rollback**：账本全部是新增文件，删除即可；旧文档未动。

### Phase 3 · 渲染视图（2–3 天）

| 步 | 动作 |
|---|---|
| 3.1 | 实现最小渲染器（或先用脚本 + 手工模板） |
| 3.2 | 渲染 `README` / `ARCHITECTURE` / `GLOSSARY` / `DECISIONS` / `PENDENS` |
| 3.3 | 若渲染器未就绪，手写视图并在 front-matter 标 `derived_manually: true` |
| 3.4 | 对比新旧内容，确认没有信息丢失 |

**Gate**：视图与账本一致；所有链接可解析；`derived_manually` 数量可接受（建议 ≤ 3）。
**Rollback**：保留旧文档；删除新视图。

> **注意**：`derived_manually` 是临时豁免，A4 检查对它只警告不阻断；渲染器上线后必须清零。

### Phase 4 · 拆分 ARCHITECTURE / RATIONALE（2 天，根 + SCDMG）

| 步 | 动作 |
|---|---|
| 4.1 | 把 `ARCHITECTURE` 的契约表、划分表、绑定摘要移到账本/渲染器 |
| 4.2 | 把核心思想、划分理由、备选方案移到 `RATIONALE`，每节加 `{#key}` |
| 4.3 | 把 §7 验证规则移到 `CHECKS`；§8 待决/债务移到 `DECISIONS` |
| 4.4 | 生成新的 `ARCHITECTURE` 视图，确认没有“无来源的段落” |

**Gate**：`ARCHITECTURE` 只含可渲染内容；`RATIONALE` 每节有 key；无重复。
**Rollback**：旧文件在 git 中；恢复即可。

### Phase 5 · 退休与重定向（1–2 天）

| 步 | 动作 |
|---|---|
| 5.1 | 移动 #5/#6/#8/#9/#10/#11/#13–#19 到 `_legacy/`，保留代次 |
| 5.2 | 写 `_legacy/INDEX.md`：文件、世代、退休原因、替代品 |
| 5.3 | 写 `_legacy/redirects.yaml`：旧路径/旧 ID → 新 ID/新路径 |
| 5.4 | 为 8 个模块 + `DETSHContracts`/`DETSHComposer` 写 planned stub（共 10 个） |
| 5.5 | 扫描活跃文档中的旧引用，改为重定向或新 ID |

**Gate**：根目录无 v1 “规范”文档；每个退休文件有 redirect；活跃文档无断链。
**Rollback**：`git mv` 反向；redirects 删除。

### Phase 6 · 检查上线（2 天，report-only）

| 步 | 动作 |
|---|---|
| 6.1 | 启用 A1–A3、U1–U3、U4、E1、G1、G4、G5，`mode: report` |
| 6.2 | 跑全量检查，修 top 问题 |
| 6.3 | 把 `report` 改 `block` 的清单交给用户批准 |

**Gate**：未分类 0、悬挂边 0、重复 ID 0；警告已分诊。
**Rollback**：`enabled: false`。

### Phase 7 · 一次 dry-run 变更事务（1–2 天）

选一个低风险真实变更，例如：

> 把术语“治理单元”拆成“治理节点/治理单元”，更新 `GLOSSARY`、`ARCHITECTURE` 的契约引用、`SCDMG` 的一条 SPI 描述。

| 步 | 动作 |
|---|---|
| 7.1 | 建 `TX-DETSH-0001`，冻结根节点，落检查点 |
| 7.2 | 计算闭包；生成包；发给 `SCDMG`（以及受影响的 `EACG`） |
| 7.3 | 目标节点回执；根节点记录 `DEC`；关闭事务 |
| 7.4 | 生成 `REPORT`；跑冷启动测试 |

**Gate**：冷启动测试通过（新上下文 15 分钟内回答入口问题）；无啸叫；所有回执齐。
**Rollback**：revert 变更；保留 `changes.jsonl` 作为教训记录。

### Phase 8 · 批准（半天）

| 步 | 动作 |
|---|---|
| 8.1 | 用户批准根与 `SCDMG` 进入 L2 |
| 8.2 | 写 `DEC`；更新 `STATE`；关闭本迁移提案 |
| 8.3 | 恢复模块线：先写 `SCDMG` 的完整 `ARCHITECTURE`，再逐个模块 |

**Gate**：用户签字。
**Rollback**：降回 L1；保留账本。

---

## 5 抽取细则

### 5.1 术语（`GLOSSARY.md` → `terms.yaml`）

**条目模式**：

```
### *类别/* `术语` · English
<body>
---
```

抽取规则：

| 字段 | 来源 |
|---|---|
| `id` | `TERM-DETSH-####`，按出现顺序 |
| `term` / `en` | 标题 |
| `category` | `*类别/*` |
| `definition` | body 原文（Markdown） |
| `legacy_anchor` | `DETSH.GLOSSARY.md#<标题>` |
| `refs` | body 中的 `[待决·X]`、`[注·X]`、术语名、契约 ID |
| `status` | 默认 `active`；附录 A 的废止词 → `deprecated` |
| `aliases` | 附录 D 的旧名 |

难点：

- **术语互相引用**：按名称匹配；匹配不到 → `proposed` 边 + 警告；不阻断。
- **正文中的表格**：原样保留在 `definition`，不强行结构化；它们是术语的说明，不是独立单元。
- **重复术语**：保留一个 `active`，其余 `deprecated` + `superseded_by`，并在 `DECISIONS` 记一条。
- **`[待决]` 嵌套**：术语正文里的待决项抽成 `pending` 记录，正文保留引用；避免“待决只存在于散文里”。

### 5.2 决议/待决（`NOTES` + 各文档 → `decisions.yaml`）

| 来源 | kind | 处理 |
|---|---|---|
| `NOTES` N-001–N-005、N-010 | `decision` | 已有结论；补 `rationale`/`consequences`/`approver` |
| `NOTES` N-006、N-007、N-009 | `insight` | 保留原文；标 `status: active` |
| `NOTES` N-008 | `pending` | 真实源问题；部分被 P-02/P-09 吸收，保留 `legacy` |
| `NOTES` N-011 | `insight` | 四分类提案；`status: superseded`，由 P-02 取代 |
| `NOTES` N-012 | `event` | 凋亡事件 |
| `ARCHITECTURE §8.1` A2–A21 | `pending` | 逐条；`legacy_id: Axx` |
| `ARCHITECTURE §8.2` 债务 1–9 | `debt` | 补 owner/trigger |
| `GLOSSARY 附录 B` | `decision` | 已决议项；`legacy_id` |
| `GLOSSARY 附录 C` | `pending` | 逐条；`legacy_id` |
| `HANDOVER §4` D1–D10 | `pending` | 本轮重新表述为 P-xx 的映射 |
| `HANDOVER §5` Q1–Q3 | `debt` | 结构性债务 |

原则：**原文不丢**。`definition`/`rationale` 保留原文；抽取只加结构，不改写。

### 5.3 契约（`ARCHITECTURE §2` → `contracts.yaml`）

| 字段 | 来源 |
|---|---|
| `id` | 原契约 ID（不变） |
| `type` | 确立/声明/重声明/依赖 |
| `relation` | 四类关系 |
| `capabilities` | 能力项列表 |
| `semantics` | 前置/后置/错误/一致性 |
| `structure` | 可见性/依赖规则 |
| `interaction` | 异步性/幂等/原子/丢失后果 |
| `performance` | 原文 |
| `owner` | 节点 |
| `bindings` | 组合器/接口绑定 |

注意：`ARCHITECTURE §2.1` 的 5 条对外契约与 `DETSHContracts` 的 10 条要分开；后者进 `contracts.yaml` 的 `project-general` 段。`SCDMG §2` 的 5 条 SPI 单独抽取，`bindings.yaml` 记录 supply 目标。

### 5.4 状态（`STATE.md` → `STATE.yaml`）

旧 `STATE.md` 的 ST1–ST4 建议答案：

| 旧项 | 建议答案 | 理由 |
|---|---|---|
| ST1 层级 | 甲：每节点一份 + 根聚合 | 与树同构；根不重复存子状态 |
| ST2 形态 | 丙：YAML 账本为权威 + Markdown 视图 | 机器可读、人可读，二者不冲突 |
| ST3 git 待遇 | 进 git；用 append-only `state.log.jsonl` + 周期快照降低噪声 | 不另开仓库，MVP 不做 |
| ST4 提交粒度 | 与触发变更同一提交，消息含 `TX-*`；周期快照单独提交 | 保持事务原子性，又不污染历史 |

这四项可以在 Phase 2 一并写成 `DEC`，关闭旧 C39/ST1–4。

### 5.5 规则（`DISCIPLINE` + `V*` → `CHECKS.yaml`）

| 旧标记 | 新 `mode` |
|---|---|
| `[可校验]` | `auto`（若谓词可实现）或 `semi` |
| `[约定]` | `manual` |
| `V1–V27` | `auto` / `semi`，按原表 |
| 已失效的 E（如阈值相关） | `status: retired`，保留 `legacy_id` |

**不要**把规则写成 prompt；规则是数据，执行器是 `NVTA`。

---

## 6 旧 ID → 新 ID 映射

| 旧 | 新 | 规则 |
|---|---|---|
| `[待决·Cxx]` / `[待决·Txx]` / `[待决·Axx]` | `PD-DETSH-####`（`legacy_id`） | 保留原 ID；状态 `open`/`legacy`/`superseded` |
| `[注·Xxx]` | `DEC-*`（`kind: insight`）或 `NOTES` | 有结论的进决议；纯提醒留 notes |
| `V1–V27` | `CHK-DETSH-####`（`legacy_id: Vxx`） | 谓词尽量保留 |
| `E-1–E-29` | `CHK-DETSH-####`（`legacy_id: Exx`） | `[约定]`→manual |
| `C-...` / `I-...` / `B-...` | `UNIT-...-CONTRACT-<原ID>` | 契约 ID 本身不变 |
| `N-001–N-012` | `DEC-*` / `source: NOTES#N-xxx` | 原文保留 |
| 文档路径 | `ART-*` + `supersedes: {path, hash}` | 退休后在 redirects 中映射 |

### 6.1 重定向样例

```yaml
# _legacy/redirects.yaml
- from: "DETSH.DocumentSpecification.md"
  to: "ART-DETSH-DOCSYSTEM"       # 提案；最终由 harness spec 取代
  kind: document
  note: "旧规范退休；新规范随 harness 发布"
- from: "DETSH.STATE.md"
  to: "ART-DETSH-STATE"
  kind: document
- from: "C39"
  to: "PD-DETSH-0009"
  kind: pending
- from: "V1"
  to: "CHK-DETSH-0001"
  kind: check
```

---

## 7 一致性检查清单

### 7.1 迁移前

- [ ] 25 个现有文件 + 3 份提案全部有哈希
- [ ] `pre-ac-0` tag 存在
- [ ] 用户批准 PENDENS Wave 0
- [ ] 抽取脚本 dry-run 通过

### 7.2 迁移后（Phase 8 的 Definition of Done）

- [ ] 根目录：10 份治理制品 + 1 份 proposal + `_ledger/` + `_legacy/`
- [ ] 每个文件都有分类；`UNCLASSIFIED` = 0
- [ ] 每个 Unit 有且仅有一个 owner；跨节点 Unit = 0
- [ ] 悬挂边 = 0；重复 ID = 0；传播子图无环
- [ ] 所有旧 `[待决]` 有落点（open / legacy / superseded）
- [ ] 所有退休文件有 redirect；活跃文档无断链
- [ ] 视图与账本一致（或 `derived_manually` 已登记）
- [ ] `SCDMG` 达到 L2；7 个模块为 L0 planned stub
- [ ] 一次 dry-run 事务完整关闭，有 `REPORT`
- [ ] 冷启动测试通过（15 分钟）
- [ ] 用户批准根与 `SCDMG` 进入 L2

### 7.3 冷启动测试（凋亡是否有效的判据）

给一个全新上下文（不读旧 prose）只提供：

- `DETSH.STATE.yaml`
- `DETSH.GLOSSARY.md`
- `DETSH.ARCHITECTURE.md`
- `DETSH.DECISIONS.md`
- `DETSH.PENDENS.md`
- `SCDMG` 的对应制品

要求它在 15 分钟内回答：

1. 项目现在处于什么阶段？
2. `SCDMG` 有哪些契约？谁兑现？
3. 哪些决议仍生效？哪些已失效？
4. 哪些问题待用户决断？
5. 下一步最该做什么？

答不出 → 账本/视图不完整，迁移不算完成。

---

## 8 风险与回滚

| 风险 | 概率 | 影响 | 缓解 |
|---|---|---|---|
| 抽取错误（术语/决议丢失） | 中 | 高 | dry-run + 10% 抽查 + 原文保留 |
| 渲染器未就绪 | 高 | 中 | 手写视图 + `derived_manually`；不声称 L2 完成 |
| 旧文档仍被引用 | 高 | 中 | redirects + 活跃文档断链扫描 |
| 用户注意力被迁移吸干 | 高 | 高 | 分批；只让用户裁决 PENDENS，不让用户逐文件确认 |
| 8 模块重写范围蔓延 | 中 | 高 | 只写 stubs；Phase 8 后再排期 |
| git 历史噪声 | 中 | 低 | 每 Phase 一个提交；状态用 append-only |
| 双份真相（旧+新） | 高 | 高 | Phase 0 冻结；旧文档标 `status: retiring`；不同步修改 |

**总回滚**：所有移动用 `git mv`；所有新增在独立提交；任何 Phase 失败，`git reset --hard <phase-tag>` 回到上一期。旧文档不删除，所以最坏情况是“回到今天”。

---

## 9 本轮明确不做的事

| 不做 | 原因 |
|---|---|
| 移动/删除任何文件 | 等用户批准与 Phase 0 完成 |
| 重写 7 个 v1 模块文档 | 先写 stub；模块线在 Phase 8 之后 |
| 实现完整渲染器 | Phase 3 允许手工视图 + 标记 |
| 启用阻断检查 | Phase 6 先 report-only |
| 声称达到 L3 | 只到 L2；L3 需自动传播与元控制 |
| 把 `ModuleDivisionProposals` 并入 `RATIONALE` | 它仍有工作价值；先标 proposal，写完模块再退休章节 |
| 修复所有旧 `[待决]` | 只处理阻塞 AC 的；其余标 legacy 待分诊 |

---

## 10 与移交文档十项决断的对应

| 旧决断 | 本方案的处理 |
|---|---|
| D1 四分类是否采纳 | 不单独采纳；其“治理强度”直觉吸收进 P-02 的权威/写权限维度 |
| D2 12 项移入 `_legacy/` | 改为 Phase 5 的 13 项（6 份根文档 + 7 份 v1 模块文档）；不含两份规范的重写，改为退休 |
| D3 三份规范是否重写 | 不重写；`DivisionSpecification`/`DocumentSpecification` 退休，规范随 harness 发布；`STATE` 重建为账本 |
| D4 README/Proposals 归类 | README = view；Proposals = proposal blob（L0） |
| D5 ARCHITECTURE 拆分 | 采纳，Phase 4 执行 |
| D6 术语表改造 | 采纳，Phase 2a 抽取 + 渲染 |
| D7 DISCIPLINE 取消 | 采纳，抽成 `CHECKS` |
| D8 `_refs/` 是否开设 | 不开；材料留在节点目录，机器记录进 `_ledger/` |
| D9 元数据手写还是渲染 | view 渲染；ledger 手写/工具写；front-matter 是两者的统一信封 |
| D10 规模阈值 | 不恢复硬阈值；改用 M1/M2/M5 指标 + 人工判断 |

---

## 附录 A · 迁移后根目录预览

```
DETSH/
├── DETSH.ESTABLISHMENT.yaml
├── DETSH.STATE.yaml
├── DETSH.README.md
├── DETSH.ARCHITECTURE.md
├── DETSH.RATIONALE.md
├── DETSH.GLOSSARY.md
├── DETSH.DECISIONS.md
├── DETSH.PENDENS.md
├── DETSH.NOTES.md
├── DETSH.CHECKS.yaml
├── DETSH.ModuleDivisionProposals.md      ← status: proposal, L0
├── _ledger/
│   ├── tree.yaml
│   ├── terms.yaml
│   ├── decisions.yaml
│   ├── contracts.yaml
│   ├── bindings.yaml
│   ├── units.yaml
│   ├── edges.yaml
│   ├── reports.yaml
│   └── changes.jsonl
├── _legacy/
│   ├── INDEX.md
│   ├── redirects.yaml
│   ├── DETSH.Overview.v1.md
│   ├── DETSH.DivisionSpecification.v1.md
│   ├── DETSH.DocumentSpecification.v1.md
│   ├── DETSH.DISCIPLINE.v1.md
│   ├── DETSH.STATE.v1.md
│   ├── DETSH.HANDOVER.1.md
│   ├── EACG/...
│   ├── NVTA/...
│   └── ...
├── SCDMG/
│   ├── SCDMG.ESTABLISHMENT.yaml
│   ├── SCDMG.STATE.yaml
│   ├── SCDMG.README.md
│   ├── SCDMG.ARCHITECTURE.md
│   ├── SCDMG.RATIONALE.md
│   ├── SCDMG.GLOSSARY.md
│   ├── SCDMG.DECISIONS.md
│   ├── SCDMG.PENDENS.md
│   ├── SCDMG.NOTES.md
│   ├── SCDMG.CHECKS.yaml
│   └── _ledger/
├── EACG/EACG.ESTABLISHMENT.yaml          ← planned
├── NVTA/NVTA.ESTABLISHMENT.yaml
├── HRO/HRO.ESTABLISHMENT.yaml
├── PCMA/PCMA.ESTABLISHMENT.yaml
├── FWGC/FWGC.ESTABLISHMENT.yaml
├── LUDP/LUDP.ESTABLISHMENT.yaml
├── OLC/OLC.ESTABLISHMENT.yaml
├── TSAS/TSAS.ESTABLISHMENT.yaml
├── DETSHContracts/DETSHContracts.ESTABLISHMENT.yaml
└── DETSHComposer/DETSHComposer.ESTABLISHMENT.yaml
```

## 附录 B · 第一批建议裁决

按依赖顺序，只需要用户先答这 5 个：

1. **P-01** 四层术语是否采纳？
2. **P-02** 七维描述符是否采纳？
3. **P-03** 单元是否按 T1–T3 的最粗切片定义？
4. **P-04** 文件所有权是否原子化？
5. **P-19** 边是否分型、只有传播边与成员边要求无环？

答完这 5 个，Phase 0–1 就可以启动；其余裁决可以随后按 Wave 1–3 推进。
