---
artifact: ART-DETSH-PREDEFINED
node: NODE-DETSH
kind: spec
schema: detsh/predefined@0.1
status: proposal
authority: design
write: user / llm
created: 2026-11-01
scope: 预定义资料的清单、Schema、解析器、MCU→MGU 映射、依赖边与落盘机制
related:
  - DETSH.GLOSSARY.md
  - DETSH.ARCHITECTURE.md
  - DETSH.PENDENS.md
---

# DETSH 预定义资料体系（v0.1）

> **定位**：本文定义 **harness 目标形态**下的预定义资料体系，不要求当前 DETSH 项目按此自举。当前项目仍是手写文档；本文的作用是给后续实现提供确定的 schema、解析器、映射与依赖规则。
>
> **术语**以 `DETSH.GLOSSARY.md` 为准；本文只补充结构细节。仍属顶层未决的，见 `DETSH.PENDENS.md`，不在此处反复论证。

---

## 0 范围与非目标

### 0.1 范围

本文回答五个问题：

1. harness 目标形态下有哪些**预定义资料类型**；
2. 每种类型的 **Schema** 与**解析器**是什么；
3. 解析出的 MCU 如何**映射**为 MGU；
4. 预定义资料之间的**依赖边**如何声明、如何传播；
5. 内存对象如何通过**全局落盘**回到文件。

### 0.2 非目标

| 不做 | 原因 |
|---|---|
| 当前项目文档的自举 | 没有解析器/自动化治理，强行自举只会膨胀 |
| 自动元控制 | MVP 只做静态配置 |
| 通用资料适配器 | 先做 Markdown、YAML、C# 三个 |
| 图形界面 / 提示词细节 | 后续模块设计 |
| 蓝图变更的全部边界情况 | 见 PENDENS，先给规则骨架 |

---

## 1 模型回顾

| 概念 | 一句话 | 边界 |
|---|---|---|
| 节点资料 | 节点目录下所有非子节点目录的文件 | 总称 |
| 文件 | 可原子替换的存储单元 | 持久化层 |
| 文档 | 说明程序的文本 | 节点资料子集 |
| 制品 | 可解析的节点资料 | 文档 + 代码 + 测试 + 状态 |
| 素材 | 不可解析的节点资料 | 整文件治理 |
| MCU | 解析器产出的一块完整数据 | 语义最小块 |
| MGU | 承载依赖与变更传播的最小治理单元 | 一个或多个 MCU，唯一节点归属 |
| 记录 | 治理数据库中的持久化条目 | MGU/边/状态的存储形态 |

**硬单元**：内置解析器 + 固定 schema/映射/边格式；随 harness 版本变化。
**软单元**：外部解析器插件；解析/映射可变；边较弱，按需追踪。

---

## 2 预定义资料总表

> `适用`：A = 所有节点，L = 叶节点，F = 有子节点的非叶节点。
> `硬/软`：硬 = 内置解析器；软 = 外部插件。

| # | 类型 | 适用 | 硬/软 | 一句话职责 | 主要消费者 |
|---|---|---|---|---|---|
| 1 | `README` | A | 硬 | 节点入口与读路径 | 用户、LLM |
| 2 | `ARCHITECTURE` | A | 硬 | 蓝图：核心利益、边界契约、子节点、家庭依赖 | 负责人、子节点、变更传播 |
| 3 | `GLOSSARY` | A | 硬 | 术语权威；一条术语一个 MGU | 用户、LLM、所有文档 |
| 4 | `PENDENS` | A | 硬 | 待决问题清单 | 用户、负责人 |
| 5 | `DR` | A | 硬 | 重大决议记录 | 负责人、审计 |
| 6 | `NOTES` | A | 硬 | 用户自由笔记 | 用户 |
| 7 | `STATE` | A | 硬 | 节点/事务状态 | 运行时、恢复 |
| 8 | `ESTABLISHMENT` | A（可选） | 硬 | 软资料的解析器/映射配置 | 解析器、元控制 |
| 9 | `DEMAND` | L | 硬 | 需求与澄清 | 叶负责人、PLAN |
| 10 | `PLAN` | L | 硬 | 实施计划 | 叶负责人、TESTSCHEMA |
| 11 | `TESTSCHEMA` | L | 硬 | 测试方案 | 叶负责人、TESTCODE |
| 12 | `CODE` | L | 硬（C#）/软（其他） | 实现代码 | 运行时、REPORT |
| 13 | `TESTCODE` | L | 硬（C#）/软（其他） | 测试代码 | REPORT |
| 14 | `REPORT` | L | 硬 | 实施/测试报告 | 上级、AGG* |
| 15 | `AGGTESTSCHEMA` | F | 硬 | 家庭集成测试方案 | 家庭负责人 |
| 16 | `AGGTESTCODE` | F | 硬（C#）/软（其他） | 家庭集成测试代码 | AGGREPORT |
| 17 | `AGGREPORT` | F | 硬 | 家庭集成报告 | 上级 |

**不在表中的旧类型**：`COMPOSER`、`DISCIPLINE`、`AGGTEST*` 之外的旧槽位、`OVERVIEW` 等。它们属于旧模型，不再作为预定义类型。

---

## 3 解析器模型

### 3.1 内置解析器接口

内置解析器是 harness 自带、确定性、无外部依赖的解析逻辑。其职责只有三件：

```
parse(file bytes) -> { mcu[], diagnostics }
render(mgu) -> file bytes
match(path, front-matter) -> bool
```

约束：

1. 不调用 LLM、不访问网络、不读时钟；
2. 同一输入逐字节同一输出；
3. 解析失败产出诊断与降级单元，不抛异常；
4. 写回后必须重新解析并比对预期 MCU 哈希；
5. 不理解的字节进入 `opaque` 单元，不丢弃。

**物理格式已定（D-017）**：front-matter + Markdown 正文 + 固定 `<!-- detsh:data ... -->` 数据块（YAML/JSON）；扁平列表可用固定表头表格。解析器只读这三个入口，不猜正文。

### 3.2 解析器清单（MVP）

| 解析器 | 处理的类型 | 产出 MCU | 写回 |
|---|---|---|---|
| `md-readme@1` | README | 节 | 是 |
| `md-arch@1` | ARCHITECTURE | 节 + 表行 | 是 |
| `md-glossary@1` | GLOSSARY | 表行（一条术语） | 是 |
| `md-pendens@1` | PENDENS | 表行（一条待决） | 是 |
| `md-dr@1` | DR | 表行（一条决议） | 是 |
| `md-notes@1` | NOTES | 节（一条笔记） | 是 |
| `yaml-state@1` | STATE | 一条状态记录 | 是 |
| `md-establishment@1` | ESTABLISHMENT | 表行/节 | 是 |
| `md-demand@1` | DEMAND | 表行 | 是 |
| `md-plan@1` | PLAN | 表行（一个步骤） | 是 |
| `md-test@1` | TESTSCHEMA / AGGTESTSCHEMA | 表行（一个用例） | 是 |
| `yaml-report@1` | REPORT / AGGREPORT | 一条报告记录 | 是 |
| `ad-csharp@1` | CODE / TESTCODE / AGGTESTCODE | 符号/文件 | 是（通过 C# 适配器） |
| `opaque@1` | 素材 | 整文件 | 否 |

### 3.3 解析器稳定性

| 级别 | 含义 | 适用 |
|---|---|---|
| S0 | 固定 schema + 固定解析 + 固定映射；仅随 harness 版本变化 | 硬单元、预定义文档 |
| S1 | 解析/映射随插件版本变化；需版本记录与迁移 | 软单元、外部资料 |

硬单元只允许 S0。软单元必须声明 S1，并记录 `parser_id@version`；升级时需重解析、重映射、必要时迁移 MGU 身份。

### 3.4 解析与语义分离

解析器只产出结构（MCU）与键，不判断“这条术语是否重要”“这个变更是否影响谁”。语义关系由 MGU 记录中的依赖边声明；解析器不写边。

---

## 4 MCU → MGU 映射

### 4.1 映射规则

```
for each MCU:
  key = mcu.stable_key
  mgu = mapping.rule(mcu.type, key)
  if mgu is null: mgu = unclassified_bucket(node)
  mgu.add(mcu)
```

约束：

1. 每个 MCU 必须映射到恰好一个 MGU；
2. 每个 MGU 必须有恰好一个节点归属；
3. 映射规则按类型固定；硬单元不允许用户改映射；
4. 未分类 MCU 进入 `UNCLASSIFIED` 桶，该桶不参与依赖传播，但纳入覆盖检查；
5. 复合 MGU 由多个 MCU 组成，成员必须同节点。

**映射粒度已定（D-018）**：一条术语/待决/决议/需求/步骤/用例/报告各一个 MGU；ARCHITECTURE 按节点头、核心利益、边界契约、子节点、家庭依赖、划分理由分；README 整篇一个；NOTES 一条一个；CODE 一个符号/文件一个。实现时不得把多条术语合并成一个 MGU。

这是**硬单元的默认配置**；软单元可在 `ESTABLISHMENT` 中覆盖映射规则，但仍须满足“每个 MCU 唯一 MGU、每个 MGU 唯一节点”。

### 4.2 稳定键

| 类型 | 稳定键 | 说明 |
|---|---|---|
| 术语 | `term:<ascii-slug>` | 由术语名生成，重命名保留重定向 |
| 决议 | `dec:<id>` | 显式 ID |
| 待决 | `pd:<id>` | 显式 ID |
| 子节点 | `child:<node-id>` | 节点 ID |
| 边界契约 | `contract:<node-id>:<direction>` | provided/required |
| 需求 | `req:<id>` | 显式 ID |
| 步骤 | `step:<id>` | 显式 ID |
| 测试用例 | `case:<id>` | 显式 ID |
| 代码符号 | `sym:<language>:<fully-qualified-name>` | 由适配器提供 |
| 报告 | `report:<id>` | 显式 ID |

**禁止**用行号、数组下标、标题文本哈希作为稳定键。

### 4.3 术语表的特殊规则

- **一条术语 = 一个 MCU = 一个 MGU**；
- 不允许把多条术语合并成一个 MGU；
- 如果两条术语看起来可以合并，说明它们其实是同一条术语，应修改术语定义，而不是改映射。

---

## 5 各类型 Schema

> 所有文档使用 YAML front-matter；正文用固定标题与表格。解析器只读取固定标题/表头，其他内容作为 `opaque` 单元保留。

### 5.1 README

```yaml
---
type: README
node: NODE-...
schema: detsh/readme@1
hard: true
status: active
---
```

| 节 | 内容 | MGU |
|---|---|---|
| `# <节点名>` | 节点名 | 1 个（整篇） |
| `## 状态` | 当前阶段、阻塞、最近事务 | 并入整篇 |
| `## 读什么` | 按顺序列出本节点应读的文档 | 并入整篇 |
| `## 边界` | 不做什么 | 并入整篇 |
| `## 变更` | 最近变更 | 并入整篇 |

- 依赖：`ARCHITECTURE`、`GLOSSARY`、`STATE`（视图来源）。
- 生命周期：可重建视图；丢失不触发变更。
- 消费者：用户、LLM；无入边。

### 5.2 ARCHITECTURE

```yaml
---
type: ARCHITECTURE
node: NODE-...
parent: NODE-... | null
schema: detsh/architecture@1
hard: true
status: active
---
```

**核心利益**

```markdown
## 核心利益

<一段话：本节点为什么存在、对家庭的价值>
```

**边界契约**

字段按 D-019 最小五字段；`direction` 由“提供/要求”两节表达，表中不再重复。

```markdown
## 边界契约

### 提供

| ID | 能力 | 语义 | 稳定性 |
|---|---|---|---|
| C-... | ... | ... | stable/evolving/experimental |

### 要求

| ID | 能力 | 语义 | 稳定性 |
|---|---|---|---|
| C-... | ... | ... | stable/evolving/experimental |
```

> 这是**资料层边界契约视图**，用于 a/b 判断；完整契约、重声明、约分、接口绑定、组合器仍按 Part I 契约体系管理。两者的衔接见 PENDENS P-09。

**子节点**

```markdown
## 子节点

| 节点 ID | 名称 | 核心利益 | 边界契约 | 状态 |
|---|---|---|---|---|
| NODE-... | ... | ... | ... | active/planned |
```

**家庭依赖**

```markdown
## 家庭依赖

| From | To | 说明 |
|---|---|---|
| NODE-... | NODE-... | ... |
```

**划分理由**

```markdown
## 划分理由

<为什么这样划、否决了什么>
```

MGU 映射：

| MCU | MGU |
|---|---|
| 节点头 | `arch:<node>:head` |
| 核心利益 | `arch:<node>:interest` |
| 边界契约（提供/要求） | `arch:<node>:contract:provided` / `required` |
| 每个子节点行 | `arch:<node>:child:<child-id>` |
| 每条家庭依赖行 | `arch:<node>:dep:<from>:<to>` |
| 划分理由 | `arch:<node>:rationale` |

- 蓝图层：ARCHITECTURE 自身及其硬/活依赖者。
- 依赖：父 `ARCHITECTURE`（硬）、`GLOSSARY`（软）、`DR`（软）。
- 生命周期：随蓝图变更立即更新；不进入遗产。

### 5.3 GLOSSARY

```markdown
| ID | 术语 | 英文 | 定义 | 状态 | 别名 |
|---|---|---|---|---|---|
| TERM-... | ... | ... | ... | active/deprecated | ... |
```

- 一条术语 = 一个 MCU = 一个 MGU。
- 依赖：`DR`（定义决议，软）、父术语（软）。
- 生命周期：active/deprecated；deprecated 保留，不删除。
- 消费者：所有文档、用户、LLM。

### 5.4 PENDENS

```markdown
| ID | 问题 | 选项 | 建议 | 阻塞 | 回答 | 状态 |
|---|---|---|---|---|---|---|
| PD-... | ... | A/B/C | ... | 是/否 | ... | open/resolved |
```

- 一条待决 = 一个 MGU。
- 依赖：可引用 `ARCHITECTURE`/`DR`（软）。
- 生命周期：open → resolved；resolved 保留。
- 消费者：用户、负责人。

### 5.5 DR

```markdown
| ID | 决议 | 理由 | 后果 | 状态 | 取代 |
|---|---|---|---|---|---|
| DEC-... | ... | ... | ... | active/superseded | ... |
```

- 一条决议 = 一个 MGU。
- 依赖：可引用 `PENDENS`（软）、`ARCHITECTURE`（软）。
- 生命周期：active → superseded；正文不可改，状态可变。
- 消费者：负责人、审计。

### 5.6 NOTES

```markdown
## N-... · <标题>

<自由内容>
```

- 一条笔记 = 一个 MCU = 一个 MGU（粗）。
- 依赖：可引用任何东西（软、可丢弃）。
- 生命周期：追加；不参与传播。
- 消费者：用户。

### 5.7 STATE

```yaml
type: STATE
node: NODE-...
state: DIVIDING | DIVIDED | ACCEPTED | APOPTOTIC | RETIRED
counters:
  impl_iteration: 0
tx:
  id: null
  state: IDLE | ACTIVE | FROZEN | WAITING
checkpoint:
  seq: 0
  ref: null
```

- 每节点一条记录；机器写，人只读。
- 依赖：无；由运行时生成。
- 生命周期：全局落盘覆盖；历史在 `state.log.jsonl`。

### 5.8 ESTABLISHMENT

```markdown
## 素材规则

| ID | 匹配 | 解析器 | 映射 | 边强度 |
|---|---|---|---|---|
| MAT-... | ... | ... | ... | hard/soft |

## 解析器绑定

| ID | 插件 | 版本 | 稳定性 |
|---|---|---|---|
| P-... | ... | ... | S0/S1 |
```

- 一条规则/绑定 = 一个 MGU。
- 依赖：harness spec。
- 生命周期：版本化；硬单元不需要此文档。

### 5.9 DEMAND

```markdown
## 继承约束

| ID | 来源 | 约束 | 类型 |
|---|---|---|---|
| R-... | ARCHITECTURE/C-... | ... | hard/soft |

## 澄清

| ID | 问题 | 回答 | 来源 |
|---|---|---|---|
| CL-... | ... | ... | user/llm |

## 验收判据

| ID | 判据 | 验证方式 |
|---|---|---|
| AC-... | ... | test:T-... |
```

- 一行 = 一个 MGU；`R-*`、`CL-*`、`AC-*` 各自键。
- 依赖：父 `ARCHITECTURE`（硬）、`GLOSSARY`（软）、`DR`（软）。
- 生命周期：版本化；蓝图变更时可能重建。

### 5.10 PLAN

```markdown
| ID | 步骤 | 依赖 | 交付物 | 验收 |
|---|---|---|---|---|
| S-... | ... | S-... | ... | AC-... |
```

- 一行 = 一个 MGU。
- 依赖：`DEMAND`（硬）。
- 生命周期：版本化；蓝图变更时可能重建。

### 5.11 TESTSCHEMA

```markdown
| ID | 用例 | 需求 | 类型 | 输入 | 预期 | 级别 |
|---|---|---|---|---|---|---|
| T-... | ... | AC-... | unit/integration | ... | ... | must/should |
```

- 一行 = 一个 MGU。
- 依赖：`DEMAND`、`PLAN`（硬）。
- 生命周期：版本化；过期用例标 `obsolete`，不删除。

### 5.12 CODE

- C# 源文件；由 `ad-csharp@1` 解析。
- 一个符号（类型/方法/属性）或一个文件 = 一个 MGU。
- 依赖：`PLAN`（硬）、边界契约（硬）。
- 生命周期：版本化；随实现变更。

### 5.13 TESTCODE

- C# 测试文件；由 `ad-csharp@1` 或 `opaque@1` 解析。
- 一个测试文件/符号 = 一个 MGU。
- 依赖：`TESTSCHEMA`（硬）。
- 生命周期：版本化。

### 5.14 REPORT

```yaml
type: REPORT
id: RPT-...
scope: leaf | family
inputs:
  - mgu: UNIT-...
    hash: sha256:...
results:
  - case: T-...
    status: pass | fail | skip
verdict: pass | fail | partial
immutable: true
```

- 一份报告 = 一个 MGU。
- 依赖：`PLAN`、`TESTSCHEMA`、`CODE`、`TESTCODE`（硬引用，输入哈希）。
- 生命周期：不可变；无人依赖它。

### 5.15 AGGTESTSCHEMA / AGGTESTCODE / AGGREPORT

- 与 `TESTSCHEMA` / `TESTCODE` / `REPORT` 同 schema，`scope: family`。
- 依赖：`ARCHITECTURE` 的边界契约、子节点 `REPORT`（硬）。
- 生命周期：同叶节点对应类型。

---

## 6 依赖模型

### 6.1 两类边

| 边 | 所在图 | 语义 | 传播 |
|---|---|---|---|
| **树边** | 分治榕树 | 父子、家庭依赖 | 蓝图变更 |
| **MGU 依赖边** | MGU 依赖图 | “我依赖谁” | 非蓝图变更通知 |

树边由 `ARCHITECTURE` 的子节点/家庭依赖表声明；MGU 依赖边由 MGU 记录声明。**两者不混用。**

### 6.2 MGU 依赖边字段

```yaml
from: UNIT-...        # 依赖方
to: UNIT-...          # 被依赖方
lifecycle: active | once | expired
strength: hard | soft
on_change: propagate | notify | ignore
reason: ...
```

| 字段 | 含义 |
|---|---|
| `lifecycle` | `active` 生效中；`once` 仅一次；`expired` 已失效 |
| `strength` | `hard` 必须通知/处理；`soft` 尽力通知，可丢弃 |
| `on_change` | `propagate` 升级为蓝图变更；`notify` 非蓝图通知；`ignore` 不传播 |

### 6.3 预定义依赖骨架

```
ARCHITECTURE (父)
  ← ARCHITECTURE (子)       硬，live
  ← DEMAND                 硬，live
  ← GLOSSARY               软
  ← DR                     软

GLOSSARY
  ← DR                     软

DEMAND
  ← PLAN                   硬
  ← TESTSCHEMA             硬

PLAN
  ← CODE                   硬
  ← TESTSCHEMA             硬

TESTSCHEMA
  ← TESTCODE               硬

CODE / TESTCODE
  ← REPORT                 硬（输入引用）

子 REPORT
  ← AG*                    硬

AGGREPORT
  ← 父 REPORT / 上级       硬
```

**两条特别说明**：

1. `DR` 对 `ARCHITECTURE` 的引用是**静态引用**（`soft` + `on_change: ignore`），不算活依赖；蓝图域判定时排除。否则所有引用过架构的决议都会被算进蓝图域。
2. 子 `REPORT` → 父 `AGGREPORT` 是**跨节点 MGU 依赖**，登记在 `GC.MGU` 的依赖图中；它不改变树边。树层面的验收依赖（父节点要求子节点提交报告）属于蓝图/流程约束，不能只靠这条 MGU 边表达。

> **P-09 待定**：MGU 记录可增加可选 `contract: C-...`，用于与 Part I 的完整契约/组合器体系衔接；是否加、加在哪一层，见 PENDENS P-09。

### 6.4 蓝图域判定

一个 MGU 属于蓝图域，当且仅当：

1. 它是 `ARCHITECTURE` 的 MGU；或
2. 它有一条 **直接、active、hard** 的依赖边指向 `ARCHITECTURE` 的 MGU。

**直接**：不传递。若 A 依赖 ARCHITECTURE、B 依赖 A，B 不因此自动成为蓝图域；B 是否随蓝图变化，由 A 的变更传播决定。

> 这个判定是当前提案；是否改为传递闭包、是否把 `DEMAND` 全部算作蓝图域，见 PENDENS。

### 6.5 环

- 树边（父子/家庭依赖）必须无环；
- MGU 依赖边**不要求无环**：非蓝图传播是单向通知，不递归等待；环由负责人截断或丢弃。
- 如果某个环导致同一 MGU 在短窗口内反复变更，记录 `HOWL` 事件并降级为人工处理。

### 6.6 非蓝图通知与负责人信箱

非蓝图变更只在**负责人之间**通信；收件人由依赖邻接表实时查询，按负责人 ID 投递。

```yaml
msg_id: ...
from_owner: NODE-...
to_owner: NODE-...
changed_mgus: [UNIT-...]
affected_mgus: [UNIT-...]
summary: ...
tx_id: TX-...
seq: ...
created_at: ...
```

规则：

- 同一事务的多个 MGU 合并为一条消息；
- 不要求回执、不重试、不背压；
- 积压超过阈值告警给收件负责人与用户；
- 允许静默丢弃；丢失视同未通知；
- 信箱持久化但不重放，重启后只保留未读；
- 负责人不在线/凋亡时转父节点。

---

## 7 内存对象与全局落盘

### 7.1 对象状态

```
CLEAN → DIRTY → RENDERING → PERSISTED → CLEAN
                  ↓ failure
               DIRTY (保留旧文件)
```

- `CLEAN`：内存与文件一致；
- `DIRTY`：内存已改，未落盘；
- `RENDERING`：解析器正在反向还原；
- `PERSISTED`：文件已原子替换，等待数据库提交。

### 7.2 全局落盘协议

1. 全局写锁：所有负责人暂停新的写操作；
2. 收集所有 `DIRTY` 记录；
3. 按文件分组，调用对应解析器 `render`；
4. 校验渲染结果可被同一解析器重新解析，且 MCU 哈希匹配；
5. 原子替换文件（临时文件 + rename）；
6. 提交数据库（记录、边、状态、变更日志）；
7. 释放写锁，恢复负责人。

**失败处置**：任一步失败，保留旧文件、回滚数据库、记录仍为 `DIRTY`、向负责人报告；不部分提交。

**持久化保障**：落盘前写 journal（意图）与 WAL（数据库变更）；提交顺序为“文件替换 → 数据库提交 → 清 journal”；失败按 journal 回滚。

### 7.3 为什么需要全局落盘

- 负责人只看内存对象，不直接写文件；
- 一个文件可能承载多个 MGU，多个负责人可能间接影响同一文件；
- 只有全局落盘能保证“文件内容 = 全部 MGU 的渲染结果”；
- 代价是所有负责人短暂停顿；MVP 可接受。

---

## 8 蓝图变更对 MGU 的影响（骨架）

> 这是当前最不完整的部分，详见 PENDENS。以下只是规则骨架。

| 蓝图操作 | 蓝图域 MGU | 非蓝图域 MGU |
|---|---|---|
| 新增子节点 | 新节点的 ARCHITECTURE/边界契约 MGU 新建 | 无 |
| 删除子节点 | 该节点及其子树的蓝图域 MGU 删除，不复用 | 随节点进入遗产或删除（按策略） |
| 拆分 | 旧节点的蓝图域 MGU 重写；新节点新建 | 按资料归属拆分；记录随节点移动 |
| 合并 | 目标节点蓝图域 MGU 重写；被合并节点的蓝图域 MGU 删除 | 记录归入目标节点；边保留或重定向 |
| 拓展/缩紧 | 该节点蓝图域 MGU 重写；子树按新契约传播 | 受影响 MGU 按非蓝图传播 |

**待定**：MGU 跨节点移动时的身份是否保持、边是否重定向、记录是否复制/迁移；见 PENDENS P-01/P-04。

---

## 9 检查（MVP）

| ID | 检查 | 方式 |
|---|---|---|
| C-1 | front-matter 符合 schema | 自动 |
| C-2 | 每个文件被分类；无未分类 | 自动 |
| C-3 | 每个 MCU 有唯一 MGU 归属 | 自动 |
| C-4 | 每个 MGU 有唯一节点归属，不跨节点 | 自动 |
| C-5 | 依赖边端点存在 | 自动 |
| C-6 | 树边无环 | 自动 |
| C-7 | 蓝图域 MGU 可追溯到 ARCHITECTURE | 自动 |
| C-8 | 全局落盘后文件与记录哈希一致 | 自动 |
| C-9 | 预定义文档按适用节点存在或声明为空 | 自动 |

MVP 只做 C-1～C-6；C-7～C-9 在蓝图变更与落盘打通后启用。

---

## 10 MVP 切片

| 步 | 内容 | 验收 |
|---|---|---|
| 1 | 解析根节点的 `ARCHITECTURE` + `GLOSSARY` | 产出 MCU/MGU，键稳定 |
| 2 | 解析一个子节点的 `ARCHITECTURE` | 父子依赖边正确 |
| 3 | 手工改一条术语 | 产生非蓝图变更记录 |
| 4 | 依赖筛选 + 负责人信箱消息 | 目标负责人收到消息 |
| 5 | 全局落盘 | 文件被正确写回，哈希一致 |
| 6 | 一次蓝图变更（拆分一个子节点） | 子节点/边/记录按规则调整 |

MVP 不做：自动元控制、指标、跨语言、图像/二进制解析、完整蓝图变更边界情况。

---

## 11 未决

见 `DETSH.PENDENS.md`。本文中明确标为“提案/骨架”的地方，不要在实现前当作定论。

**本版已定、不再列入 PENDENS 的**：物理格式（D-017）、MCU→MGU 映射粒度（D-018）、边界契约最小字段（D-019）。若要推翻，改 DECISIONS，不在此处另开待决。
