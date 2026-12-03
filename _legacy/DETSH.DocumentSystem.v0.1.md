---
artifact: ART-DETSH-DOCSYSTEM
node: NODE-DETSH
kind: proposal
schema: detsh/design@0.1
status: proposal
conformance: L0
authority: none
write: user / llm
source: 手工撰写
created: 2026-10-28
scope: 预定义文档的模型、格式、解析、治理单元、控制回路、变更传播与元控制
related:
  - DETSH.PENDENS.md
  - DETSH.DocumentMigration.md
  - DETSH.ARCHITECTURE.md
  - SCDMG/SCDMG.ARCHITECTURE.md
---

# DETSH 资料视同代码治理体系 · 设计提案（v0.1）

> **效力**：本文是**提案**，不是规范。它回答“如果按这套设计做，具体长什么样”，并把仍须裁决的点交给 `DETSH.PENDENS.md`。文中出现的 `P-xx` 均指该文档的条目。
>
> **读法**：先读 §1（AC 到底是什么）与 §2（模型），再按需读 §6（每份文档的详规）。§8–§10 是实现者最需要的部分。附录是可抄的样例。

---

## 0 本提案要解决什么

用户原提案给出的是一套**机制清单**：分治树、最小治理单元、解析插件、变更传播三步、元控制 L0–L3、18 类预定义文档。它回答了“应该有哪些部件”，但没有回答“这些部件之间靠什么契约咬合”。

本提案补三件事：

1. **一个可判定的 AC 定义**：什么算“视同代码”，什么不算；
2. **一个统一的数据模型**：Node / Artifact / Unit / Material / Record / Edge / Change 各自是什么，谁拥有谁；
3. **一套可执行的契约**：解析、渲染、检查、传播、元控制分别在什么条件下成立，失败时怎么办。

不补这三件事，18 类文档只会变成 18 个新的“看起来是规范”的 Markdown。

**十个关键决定**（先看这张表，再看细节）：

| # | 决定 | 对应 |
|---|---|---|
| 1 | AC = 稳定身份 + 确定性解析 + 类型校验 + 声明边 + 可审计变更 | §1 |
| 2 | 四层模型：Node / Artifact / Unit / Material；Unit 不再是 Node | §2.1 |
| 3 | 文件所有权原子化；跨节点只引用不共享 | §5.2 |
| 4 | 单元 = 满足 T1–T3 的**最粗**切片，不是最小可解析 | §5.1 |
| 5 | Ledger 为源、View 为渲染、Form 为输入、Blob 为自由资料 | §2.3 |
| 6 | 传播只走**已激活的声明边**；解析不碰语义 | §4.6 |
| 7 | 一个决策账本；PENDENS 是未决表单，DR 是已决视图 | §6.6 |
| 8 | 新增 `STATE`；`ARCHITECTURE` 与 `RATIONALE` 拆分 | §6.3、§6.8 |
| 9 | 三步事务 + 单令牌 + 包/回执 + 分层防啸叫 | §8 |
| 10 | L0–L3 + 宪法检查 + profile；L2 范围内自动、越界升级 | §9 |

---

## 1 AC 的定义：视同代码到底视同什么

### 1.1 五条件

一份资料是“视同代码治理”的，当且仅当它同时满足：

| # | 条件 | 含义 | 不满足的后果 |
|---|---|---|---|
| **A1** | **稳定身份** | 有 ID，不随路径、行号、标题、数组下标变化 | 重命名即断链，历史无法追溯 |
| **A2** | **确定性解析** | 有解析器把它分解为可寻址单元；同输入必同输出；失败可降级但不丢内容 | 无法定位、无法比较、无法传播 |
| **A3** | **类型化校验** | 每个单元有 schema/kind；自由内容至少是 `opaque` 类型；可被检查 | “看起来对”无法变成“通过/不通过” |
| **A4** | **显式依赖边** | 单元之间的影响关系被声明、可查询；传播只走声明边 | 影响范围靠猜，漏报不可避免 |
| **A5** | **可审计变更** | 变更是有事务边界、有类别、有负责人、有记录的事件；可重放 | 变更不可复现，责任不可追溯 |

**git、Markdown、diff 只是持久化，不是治理。** 五条缺一，就退回“文档在 git 里”。

**自由资料不被排除**：一张图、一篇散文、一个测试夹具，作为 `opaque` 单元同样满足 A1–A5——有文件级身份、有哈希、有变更事件；它只是粒度粗、语义边少。AC 不要求“结构化”，要求“可治理”。这也是本设计能把“任何资料”纳入同一底座的原因。

### 1.2 与代码治理的逐项类比

| 代码世界 | 文档世界 | 本设计中的落点 |
|---|---|---|
| 编译器 / 类型检查 | 全量一致性检查 | §10 的 A/U/E/C/M 规则；L2 符合度 |
| 单元测试 / 集成测试 | 追溯性、渲染往返、链接解析、抽样语义审计 | §10 的 G 组 + §7 的门禁 |
| Lint / 格式 | schema、命名、规模、front-matter | A1–A10 |
| 依赖图 | 类型化边 | §5.5 |
| 构建 | 确定性渲染 | §4.3、§6 的 view |
| Code review | 变更事务的审批矩阵 | §9.2 |
| 弃用 | `status: retired` + 重定向 + `_legacy/` | §5.4、§6.14 |
| CI | 门禁流水线 | §7.4 |

### 1.3 一个反例：上一次凋亡为什么无效

上一次凋亡产出了 `DETSH.HANDOVER.md`。它满足 A1（有名字）、部分 A2（人能读）、不满足 A3（无 schema）、A4（无声明边）、A5（无事务、无负责人、无回执）。所以它不是“治理”，只是“整理”。

**有效的凋亡必须是一次变更事务**：冻结 → 检查点 → 转移单元所有权 → 生成可审计报告 → 世代切换 → 冷启动验证。见 §11.3。

---

## 2 规范模型

### 2.1 四层：Node / Artifact / Unit / Material

| 层 | 定义 | 例子 | 谁拥有 |
|---|---|---|---|
| **Node** | 分治树上的一个治理节点；对应一个目录、一个负责人 actor | `SCDMG` | 树（父节点创建） |
| **Artifact** | 一个有名字、有 schema、有归属节点的治理制品 | `SCDMG.ARCHITECTURE` | 一个 Node |
| **Unit** | Artifact 内可独立变更、定边、归属的切片 | 契约 `C-SCDMG-SPI-1`；术语“治理单元”；决议 `DEC-SCDMG-0007` | 继承 Artifact 的 Node |
| **Material** | 任意字节；可能不属于任何 Artifact | 参考图、测试夹具、生成的二进制 | 文件所属 Node |

再加两个派生概念：

- **Record**：Unit 在账本中的序列化形式（YAML/JSONL 的一行/一条）。
- **Edge**：Unit 之间的类型化关系（§5.5）。

**硬规则**：`Material → 恰好一个 Node`；`Unit.owner = Artifact.owner = Material 所属 Node`；**不存在跨 Node 的 Unit**。跨节点共享用引用，不用共享文件（P-04）。

### 2.2 两个平面：治理面与产品面

提案把“节点资料”与“项目资料”混在一起，导致非叶节点“不直接管资料”与“每个节点都有 README/GLOSSARY/DR”自相矛盾。拆成两个平面：

| 平面 | 存在于 | 内容 | 控制回路 |
|---|---|---|---|
| **治理面** | 每个 Node | ESTABLISHMENT / STATE / README / GLOSSARY / DECISIONS / CHECKS / RATIONALE | 元控制 + 策略控制 |
| **产品面** | 仅叶 Node | DEMAND / PLAN / TESTSCHEMA / CODE / TESTCODE / REPORT / COMPOSER / AGG* | 执行控制 + 策略控制 |

非叶节点**不管理产品资料的内容**，但**管理治理面的资料**。这就解释了为什么 `ARCHITECTURE` 属于治理面（它描述划分，不描述实现），而 `DEMAND` 属于产品面（它描述这个叶子要做什么）。

### 2.3 四种存储形态

| 形态 | 定义 | 谁写 | 能否重渲染 | 例子 |
|---|---|---|---|---|
| **Ledger** | 规范化、有 schema 的记录集合（YAML/JSONL） | 工具，或按权限的人/LLM | 不适用（它是源） | `terms.yaml`、`decisions.yaml`、`contracts.yaml` |
| **View** | 由 Ledger 确定性渲染的 Markdown | 仅工具 | 是，且必须可重建 | `README`、`ARCHITECTURE`、`DR` |
| **Form** | 带输入区的 View；输入被回写到 Ledger | 用户/LLM 填，工具回写 | 是（输入区除外） | `PENDENS` |
| **Blob** | 不透明资料；只做粗粒度解析（整文件/单单元）或由领域适配器解析 | 用户/LLM | 否 | `NOTES`、代码、测试项目、图片 |

一个 Artifact 只能有一种主形态；混合形态（如 `DEMAND`）用“Blob 主体 + 内嵌数据块”表达，但仍归为 Blob，数据块由解析器单独提取。

### 2.4 术语修订

| 原提案用词 | 本设计用词 | 说明 |
|---|---|---|
| 治理单元（指树节点） | **治理节点（Node）** | 负责人、目录、子树的所有者 |
| 最小治理单元 | **治理单元（Unit）** | 可独立变更/定边/归属的切片；不再与 Node 混用 |
| 资料 / 文档 / 文件 | **Material / Artifact / Unit** | 字节 / 有 schema 的制品 / 切片 |
| 台账 | **Ledger** | 规范化记录集合 |
| 负责人 | **Node owner** | 一个 actor；一个 Node 一个 owner |
| 缓存区 | **Unit cache**（ephemeral） | 按 `unit_id + hash` 键控，可重建，绝不作为源 |

> 本文以下一律用新词。旧文档中的“治理单元”在迁移时逐处判定是 Node 还是 Unit。

### 2.5 与现有 DETSH 概念的映射

| 现有概念 | 在本设计中的位置 |
|---|---|
| 契约 / 契约台账 | `contracts.yaml` Ledger；`ARCHITECTURE` 是其 View；契约是 Unit |
| 负责人树 / `TMM` | Node 树 + 单元注册表 + 信箱 |
| `EACG` 槽位 / 操作语义 | Artifact 的 kind / form / write policy；被本设计吸收并扩展 |
| `STATE` | 每 Node 的 `STATE` Ledger（P-09） |
| `V1–V27` / `E-1–E-29` | `CHECKS` Ledger 中的规则记录，保留 `legacy_id` |
| `FAW` 渲染器 | View 的渲染器；输入是 Ledger，不是 Markdown |
| `NVTA` | 检查执行器；规则来自 `CHECKS`，不硬编码 |
| `TSAS` | 代码 Blob 的解析器；产出 symbol/interface Unit |
| `FWGC` | Material IO、哈希、git 锚点 |
| `EACG` 的内部扩展（DSM/MGP/SCI/SAP） | 资料模型 / 解析管线 / 一致性 / 快照；见 P-23 |
| `SCDMG/CCG` + `TMM` | 变更事务语义 / 单元与节点注册表 / 信箱；见 P-23 |

**四类“非代码资料”的落点**（对应用户原提案点名的四类）：

| 资料 | 归属 | 治理方式 |
|---|---|---|
| 工具状态 | `STATE` Ledger | 工具写、检查点、随事务提交；人只读 |
| 上下文历史 | `LUDP`/`OLC` 的运行日志 | **不作为治理制品**（日志可进 git，但不进文档图）；`STATE` 存引用，`REPORT` 存摘要；AOC 只追加，不压缩、不改写 |
| 规范文档 | harness 的版本化 spec | `ESTABLISHMENT.spec` 引用版本，不复制进每个项目；旧项目靠 spec 版本回溯 |
| 自由资料 | `NOTES` / `_legacy` / Blob | 分类、哈希、覆盖；不强行结构化；引用必须显式 |

这张表回答“如何把这些东西交给治理单元”：**状态进 `STATE`，历史留日志，规范引版本，自由资料做 Blob。** 不把四类东西硬塞进同一种“文档”。

---

## 3 身份与元数据

### 3.1 ID 语法

```
NODE-<ABBR>                         NODE-SCDMG
ART-<ABBR>-<ROLE>                  ART-SCDMG-ARCH
UNIT-<ABBR>-<KIND>-<KEY>           UNIT-SCDMG-CONTRACT-C-SCDMG-SPI-1
UNIT-<ABBR>-<KIND>-<KEY>           UNIT-DETSH-TERM-0001
EDGE-<ABBR>-<SEQ>                  EDGE-DETSH-000123
TX-<ABBR>-<SEQ>                    TX-SCDMG-0007
EV-<SEQ>                           EV-000123
PD-<ABBR>-<SEQ>                    PD-DETSH-0003   （kind: pending）
DEC-<ABBR>-<SEQ>                   DEC-DETSH-0001  （decision/insight/event/debt）
TERM-<ABBR>-<SEQ>                  TERM-DETSH-0001
CHK-<ABBR>-<SEQ>                   CHK-DETSH-0001
RPT-<ABBR>-<SEQ>                   RPT-SCDMG-0003
DEBT-<ABBR>-<SEQ>                  DEBT-DETSH-0002
PKG-<ABBR>-<SEQ>                   PKG-SCDMG-0011
```

规则：

1. `ABBR` 来自节点注册表，冻结后不改；
2. `KEY` 必须是**显式写在源里的稳定键**：术语用 ASCII slug，契约沿用既有契约 ID，决议用序号，章节用显式 `{#key}`；
3. **禁止**用行号、数组下标、标题文本的哈希作为 `KEY`；
4. 移动不改 ID；重命名保留 `redirect`；拆分/合并保留连续性记录（§5.4）。

### 3.2 Front-matter

每个 Artifact 的 Markdown 文件以 YAML front-matter 开头；Ledger 文件以顶层 `schema` 字段开头。

```yaml
---
artifact: ART-SCDMG-ARCH
node: NODE-SCDMG
kind: view
schema: detsh/architecture@0.1
authority: none
write: tool-only
parser: md-view@1
units: contract-entry
lifecycle: derived
source: [_ledger/contracts.yaml, _ledger/tree.yaml, _ledger/bindings.yaml, _ledger/state.yaml]
checks: [A1, A4, A5, G6]
---
```

字段含义：

| 字段 | 取值 | 作用 |
|---|---|---|
| `artifact` | `ART-*` | 稳定身份 |
| `node` | `NODE-*` | 归属 |
| `kind` | `ledger / view / form / blob / proposal` | 形态 |
| `schema` | `<namespace>/<name>@<version>` | 解析与校验依据 |
| `authority` | `none / term / decision / contract / requirement / plan / test / state` | 权威域；`none` 表示纯视图 |
| `write` | `tool-only / user-only / llm-allowed / append-only` | 写权限 |
| `parser` | 插件 ID | 解析器 |
| `units` | 单元类型 | 映射到治理单元 |
| `lifecycle` | `derived / authored / ephemeral` | 丢失后的处置（P-07） |
| `source` | 账本/单元的 ID 列表 | 派生来源；view 必填 |
| `checks` | 规则 ID | 适用的检查 |
| `status` | `draft / active / proposal / retired` | 制品状态 |

> 这组字段就是 P-02 的七个正交描述符在文件头的落点：`kind`（存储形态）、`schema`（结构符合度）、`authority`、`source`/`lifecycle`（派生方式）、`write`（写权限）、`status`（生命周期）、`checks`（控制回路）。一个字段只决定一个机制。

### 3.3 账本布局

每个 Node 目录下：

```
<node>/
├── <ABBR>.ESTABLISHMENT.yaml     ← 体制（Ledger）
├── <ABBR>.STATE.yaml             ← 状态（Ledger）
├── <ABBR>.README.md              ← 视图
├── <ABBR>.ARCHITECTURE.md        ← 视图
├── <ABBR>.RATIONALE.md           ← Blob（authored）
├── <ABBR>.GLOSSARY.md            ← 视图
├── <ABBR>.DECISIONS.md           ← 视图（DR）
├── <ABBR>.PENDENS.md             ← 表单
├── <ABBR>.NOTES.md               ← Blob（append-only）
├── <ABBR>.CHECKS.yaml            ← 规则（Ledger）
├── _ledger/
│   ├── tree.yaml                 ← 子节点、角色、状态
│   ├── terms.yaml                ← 术语
│   ├── decisions.yaml            ← 决议/待决/洞见/事件/债务
│   ├── contracts.yaml            ← 契约
│   ├── bindings.yaml             ← 组合器/接口绑定
│   ├── units.yaml                ← 单元注册表（含 key/owner/hash）
│   ├── edges.yaml                ← 边
│   ├── reports.yaml              ← 不可变报告
│   └── changes.jsonl             ← 变更事件（append-only）
├── _legacy/                      ← 退休制品 + INDEX + redirects
├── <subnode>/                    ← 递归
└── <material dirs/files>         ← 代码、测试项目、参考材料
```

**为什么不是一个总账本**：合并冲突、diff 噪声、访问控制、append-only 日志的写法都不同。一个 Node 一个 `_ledger/` 是可合并的最小单元；单个 Node 内再用文件分域。

**为什么允许 `_ledger/`**：旧规范 P2 只允许 `_legacy/` 与子模块目录。机器账本必须有一个固定位置，否则“视同代码”会退化成“藏在 Markdown 表格里”。这是对 P2 的显式修订：允许 `_ledger/` 与 `_legacy/` 两个保留目录，其余仍扁平/按材料组织。

### 3.4 版本与重定向

| 场景 | 记录 |
|---|---|
| 内容修订 | `hash` 变化 + `changes.jsonl` 一条 `EV`，ID 不变 |
| 拆分 | 新 Unit 带 `derived_from: [old]`；旧 Unit `status: split` + `redirect_to` |
| 合并 | 新 Unit 带 `merges: [old...]`；旧 Unit `status: merged` + `redirect_to` |
| 移动 | ID 不变；`units.yaml` 的 `path` 更新 |
| 退休 | `status: retired` + `superseded_by`；默认禁止新引用 |
| 重命名 key | 旧 key 进 `redirects.yaml`；新 key 生效 |

`_legacy/redirects.yaml` 是旧文档/旧 ID 的映射表，迁移时一次性建立，之后只增不改。

---

## 4 解析契约

### 4.1 管线

```
scan → classify → parse → normalize → map → register → report
```

| 步 | 输入 | 输出 | 失败时 |
|---|---|---|---|
| scan | 目录树 | 文件清单 + 哈希 + 编码 | 不可读 → 记 `UNREADABLE`，不中断 |
| classify | 清单 + ESTABLISHMENT | 每文件一个类别 | 无匹配 → `UNCLASSIFIED` 隔离 |
| parse | 文件 + 插件 | 候选单元 + 字节区间 + 诊断 | 插件失败 → `opaque` 单单元 + 诊断 |
| normalize | 候选单元 | 稳定 ID、规范哈希、排序 | ID 冲突 → 隔离并报错 |
| map | 候选 + 映射规则 | 治理单元（一对一/多对一） | 无映射 → `UNCLASSIFIED` |
| register | 治理单元 | `units.yaml` / `edges.yaml` | 写失败 → 事务回滚 |
| report | 全部 | 覆盖率、未分类、诊断 | 报告本身是视图 |

**总函数要求**：每个字节要么属于一个 Unit，要么属于一个显式的 `ignored` 区间并带理由。覆盖率不是“尽量高”，而是“100% 或明确列出缺口”。

### 4.2 插件接口

```ts
// 伪代码，语言无关；实现可以是 C# / TypeScript / 任意
interface Parser {
  id: string;                 // md-doc@1
  version: string;            // 语义化版本，升级即 L1
  match(input: ArtifactInput): boolean;
  parse(input: ArtifactInput): ParseResult;
  render?(units: Unit[]): string;   // 确定性；仅 view 需要
  apply?(source: string, patch: UnitPatch): string; // 仅可写 Blob 需要
}

interface ParseResult {
  units: ParsedUnit[];        // {key, kind, range, hash, data?}
  ignored: IgnoredRange[];    // {range, reason}
  diagnostics: Diagnostic[];  // 失败是数据，不是异常
}
```

`apply` 的约束：确定性、幂等；写回后必须重新解析并比对预期单元哈希，不一致则回滚。若插件不提供 `apply`，该单元视为只读，修改走“整文件重写 + diff 审核 + 重解析”，不得静默部分写入。

**内置插件**（零外部依赖）：

| ID | 适用 | 产出单元 |
|---|---|---|
| `yaml-ledger@1` | `_ledger/*.yaml`、`*.ESTABLISHMENT.yaml`、`*.STATE.yaml` | 一条记录 = 一个单元 |
| `md-doc@1` | 普通 `.md` | front-matter + 按显式 `{#key}` 或二级标题切分；无 key 则整篇一个单元 |
| `md-data@1` | 带 `<!-- detsh:data ... -->` 的混合文档 | 数据块一个单元 + 散文一个或多个单元 |
| `md-view@1` | view | 只读；按 `<!-- detsh:section key=... -->` 切分；不用于传播 |
| `opaque@1` | 其余 | 整文件一个单元 |
| `tsas@1` | 代码 | 符号/文件；由 `TSAS` 提供 |

### 4.3 确定性七条

1. 不读时钟、随机数、网络、locale、环境变量；
2. UTF-8、LF、去除 BOM；输出排序稳定；
3. 不写绝对路径；路径一律相对 Node 根；
4. **不调用 LLM**；
5. 插件版本固定；解析结果带 `parser_version`；
6. 对字节相同的输入，输出必须逐字节相同；
7. 失败不抛异常，产出 `diagnostics` + 降级单元。

### 4.4 覆盖与未分类

| 类别 | 含义 | 处置 |
|---|---|---|
| `governed` | 进 git、进治理 | 正常解析、建边、可传播 |
| `legacy` | 进 git、只读、不治理 | 只做整文件单元；不建传播边 |
| `unmanaged-declared` | 进 git、明确不管（如生成物） | 必须写理由；覆盖率报告列出 |
| `excluded` | 不进 git、**永不读取/索引** | 安全检查：治理制品不得引用 |

未匹配任何规则的文件 → `UNCLASSIFIED`：隔离、报警、阻塞该文件的传播，直到有人认领。**不允许默认治理，也不允许默认忽略。**

### 4.5 失败降级

| 失败 | 降级 | 影响 |
|---|---|---|
| 插件缺失/版本不匹配 | `opaque@1`，整文件一个单元 | 不能细粒度传播；节点降为 L1 |
| 解析异常 | 同上 + `diagnostics` | 同上 |
| 映射缺失 | `UNCLASSIFIED` 单元 | 该单元不传播；节点 L1 |
| ID 冲突 | 隔离冲突单元 | 节点 L1；必须人工裁决 |
| 账本不可写 | 事务回滚 | 节点只读 |

**原则：宁可粗，不可丢；宁可隔离，不可静默。**

**关于“低层绕过”**：节点可以把某份资料声明为 `opaque`（放弃细粒度），这等价于“本层不再划分”，是合法的；但它不能因此隐藏应归子节点管理的资料、不能绕过覆盖/所有权/边检查。非叶节点不得用 `opaque` 把子节点目录整体吞掉——那是把治理问题藏起来，不是解决它。

### 4.6 语义注解分离（声明边制）

解析器只产出**结构**。语义关系由以下来源进入 `edges.yaml`：

| 来源 | 权限 | 状态 |
|---|---|---|
| 显式引用（ID、契约号、术语名） | 工具自动提取 | `proposed` → 可批量激活 |
| 作者/负责人声明 | 人/LLM 通过工具 | `active`（需理由） |
| LLM 推断 | LLM | `proposed`，不得直接 `active` |
| 迁移导入 | 一次性脚本 + 人工复核 | `active`，带 `legacy_id` |

**传播只走 `active` 边。** 这条规则是 P-11 的落点，也是“确定性”与“语义判断”之间的唯一合法接口。

---

## 5 治理单元

### 5.1 定义

> **治理单元（Unit）是在满足三条独立性判据的前提下，数量最少的那组切片。**

三条判据（P-03）：

| 判据 | 问题 | 不通过 |
|---|---|---|
| **T1 独立变更** | 改 A 是否必然要求改 B？ | 合并 |
| **T2 传播差异** | A、B 的受影响单元集合是否不同？ | 合并 |
| **T3 单一归属** | A、B 能否归同一个 Node？ | 合并，或提升为 Node |

解析器给**候选**；映射器给**最粗可行切分**；检查器验证每条切分有 T1–T3 的声明理由。这样“最小”指**单元数量最少**，不是“切得最细”。

### 5.2 所有权不变量

```
I-OWN-1  Material → exactly one Node
I-OWN-2  Unit.owner = Artifact.owner = Node(Material)
I-OWN-3  No Unit spans two Nodes
I-OWN-4  No two Nodes share a mutable cache/context
I-OWN-5  A file edited by a Node is never concurrently edited by another Node
```

跨节点协作通过 `Edge`（引用/契约/决议）表达，不通过共享文件。`I-OWN-4` 是原提案“缓存区独立”的正式化：缓存按 `node_id + unit_id + hash` 键控，只读、可重建。

### 5.3 单元类型

| 类型 | 例子 | 单元键 | 典型 Artifact |
|---|---|---|---|
| `term` | “治理单元” | ASCII slug | GLOSSARY |
| `pending` | `PD-DETSH-0003` | 序号 | PENDENS |
| `decision` | `DEC-SCDMG-0007` | 决议序号 | DECISIONS |
| `debt` | `DEBT-DETSH-0002` | 债务序号 | DEBT |
| `contract` | `C-SCDMG-SPI-1` | 契约 ID | ARCHITECTURE / contracts |
| `requirement` | `R-SCDMG-001` | 显式 ID | DEMAND |
| `step` | `S-003` | 显式 ID | PLAN |
| `testcase` | `T-012` | 显式 ID | TESTSCHEMA |
| `section` | `{#division-rationale}` | 显式 key | RATIONALE |
| `symbol` | `SCDMG.CCG.Redeclare` | TSAS 符号 ID | CODE |
| `composite` | 跨多文件的同一概念 | 显式 ID | 虚拟单元（无字节） |
| `opaque` | 整个文件 | 文件相对路径 | NOTES / 图片 |

> 表中的 `PD-*` / `DEC-*` / `C-*` / `R-*` 是**记录 ID**；边与 `units.yaml` 使用**单元 ID** `UNIT-<ABBR>-<KIND>-<KEY>`（如 `UNIT-DETSH-TERM-0001` 对应 `TERM-DETSH-0001`）。每条记录必须有 `unit` 字段指向其单元；**边端点一律用单元 ID**。这样记录可以重排/改名，图不受影响。

> **复合单元（composite）**：当一组 Unit 必须一起治理（一个概念跨多份文档、一个符号跨多个 partial file），用一个 `composite` Unit 引用成员，成员用 `member_of` 边指向它。composite 不直接对应字节，不参与解析，只参与归属与传播；成员必须同属一个 Node。这样既支持原提案的“一个治理单元管多个文件/片段”，又不破坏文件原子所有权。

### 5.4 单元生命周期

```
proposed → active → (revised*) → split | merged | retired
```

| 操作 | 记录 | 边的影响 |
|---|---|---|
| 创建 | `created_by`, `derived_from` | 新边从 0 开始 |
| 修订 | `hash` 变更 + `EV` | 边不变；传播按变更类别 |
| 拆分 | 新 ID + `derived_from`；旧 ID `split` + `redirect_to` | 旧入边重定向到新 ID（或人工分配） |
| 合并 | 新 ID + `merges`；旧 ID `merged` + `redirect_to` | 旧入边重定向 |
| 移动 | `path` 更新 | 不变 |
| 退休 | `status: retired` + `superseded_by` | 新引用报错；历史报告豁免 |

**连续性记录**是拆分/合并的必填项，否则检查器判 `U6` 失败。没有它，边会在一次重构后静默消失。

### 5.5 边类型

| 类型 | 语义 | 传播 | 允许环 | 例子 |
|---|---|---|---|---|
| `derives_from` | B 由 A 派生/权威依赖 A | 是（A→B） | 否 | DEMAND → 父 ARCHITECTURE |
| `constrains` | A 约束 B（规则/决议/术语） | 是（A→B） | 否 | DEC → ARCHITECTURE |
| `implements` | 代码/组合器实现契约 | 是（反向影响） | 否 | CODE symbol → 契约 |
| `verifies` | 测试验证需求/契约 | 是（反向影响） | 否 | TESTCASE → 需求 |
| `supersedes` | 版本替代 | 是（状态） | 否 | 新 DEC → 旧 DEC |
| `cites` | 仅引用/说明 | **否** | **是** | RATIONALE ↔ DR |
| `member_of` | 成员 → 复合单元 | 否（复合单元哈希聚合成员） | 否（结构） | CODE symbol → composite |
| `owns` | Node 拥有 Unit | 结构 | 不适用 | NODE → UNIT |

**传播子图** = `derives_from` + `constrains` + `implements` + `verifies` + `supersedes`。传播子图与 `member_of` 都要求无环（P-19）；`cites` 允许成环，且不触发传播。检查器必须能区分三者，否则会把写作中的正常互引误判为环。

**节点级依赖图**由 Unit 边诱导：若存在跨节点边 `UNIT-A → UNIT-B`，则 `NODE(A) → NODE(B)`。Unit 传播子图无环 ⇒ 节点级无环；检查器在报错时同时给出节点级环路径，便于负责人定位。家庭横向依赖不需要单独的图，它是 Unit 图在节点粒度上的投影。

### 5.6 单元缓存

每个 Unit 可有一个 ephemeral 缓存：

```yaml
cache:
  unit: UNIT-SCDMG-CONTRACT-C-SCDMG-SPI-1
  hash: sha256:...
  summary: ...          # LLM/工具生成的摘要，可重建
  last_read_by: NODE-...
  built_at_seq: 41
```

规则：缓存不是源；`hash` 不匹配即失效；缓存不跨 Node 共享；缓存丢失不影响治理。

---

## 6 预定义制品详规

### 6.0 通用模板

每个 Artifact 必须能回答以下 12 个问题；缺一项，不得进入预定义集（P-05 的“文档合同”）：

| # | 字段 | 说明 |
|---|---|---|
| 1 | 目的 | 支撑哪个控制决策 |
| 2 | 消费者 | 谁、在哪个门禁读 |
| 3 | 权威域 | 对什么事实权威；冲突时优先级 |
| 4 | 形态 | ledger / view / form / blob |
| 5 | Schema | 机器可校验的结构 |
| 6 | 解析器 | 插件 ID + 确定性要求 |
| 7 | 单元粒度 | 键与类型 |
| 8 | 写权限 | 用户/LLM/工具；哪些字段 |
| 9 | 出边 | 依赖谁 |
| 10 | 入边 | 谁依赖它（由边账本反查，不手写） |
| 11 | 生命周期 | derived / authored / ephemeral；退休规则 |
| 12 | 检查与失败 | 适用规则；失败时怎么办 |

> **虚拟制品**：profile 要求的制品在 schema 中“存在”，但未首次写入时不物化文件；检查把“未物化”视为空。这样既保留“形式必须建立”的治理要求，又避免每个节点先造一堆空文档。首次写入即物化，之后不得以“空”为由删除（除非 profile 降级）。

### 6.1 总表：原提案 18 类 → 本设计

| 原提案文档 | 本设计 | 形态 | 关键变化 |
|---|---|---|---|
| README | `README` | view | 不再由 LLM 自由生成；由账本渲染 |
| ESTABLISHMENT | `ESTABLISHMENT` | ledger | 保留；加 profile / plugins / checks / meta；内置解析 |
| `.gitignore` | `.gitignore` | generated | 生成物，漂移检查；不是源 |
| GLOSSARY | `GLOSSARY` + `terms.yaml` | ledger + view | 词条为 Unit；引用变边 |
| PENDENS | `PENDENS` | form | 未决视图/表单；回答即写决策账本 |
| NOTES | `NOTES` | blob | 保留自由；可提升为记录 |
| DR | `DR`（`DECISIONS.md`） | view | 已决视图；不可变 |
| DEMAND | `DEMAND` | mixed | 结构化继承 + 主观澄清 |
| PLAN | `PLAN` | mixed | 步骤 ID + 依赖 + 验收 |
| TESTSCHEMA | `TESTSCHEMA` | mixed | 用例 ID + 需求追溯 |
| 实现代码 | `CODE` | blob/TSAS | 不变 |
| FULFILLMENTREPORT | `REPORT`（scope=leaf） | ledger + view | 合并；不可变；引用输入 |
| 测试项目 | `TESTCODE` | blob | 不变 |
| ARCHITECTURE | `ARCHITECTURE` | view | 拆分出 `RATIONALE` |
| 组合器代码（原“Coposer”） | `COMPOSER` | blob/TSAS | 拼写修正；契约桥 |
| AGGTESTSCHEMA | `AGGTESTSCHEMA` | mixed | 同 TESTSCHEMA，scope=family |
| AGGREPORT | `REPORT`（scope=family） | ledger + view | 合并 |
| 集成测试项目 | `AGGTESTCODE` | blob | 不变 |
| — | `STATE` | ledger + view | **新增**（P-09） |
| — | `RATIONALE` | blob | **新增**（拆分，P-08） |
| — | `CHECKS` | ledger | **新增**（吸收 DISCIPLINE） |
| — | `DEBT` | view | **新增**（决策账本的债务视图） |

> 18 类 → **13 个 schema 家族**：view（README/ARCHITECTURE/DR）、form（PENDENS）、blob（NOTES/RATIONALE）、establishment、state、term、decision（含 debt）、demand、plan、testschema（含 AGG）、code（含 testcode/composer/aggtestcode）、report（含 FULFILLMENT/AGG/HANDOVER）、checks。REPORT 合并两类，PENDENS/DR 共用决策账本，AGGTESTSCHEMA 复用 TESTSCHEMA。这是 P-05 的减负落点。

**写权限、生命周期与一致性总览**（细节见各节）：

| Artifact | 写权限 | 用户填写界限 | 生命周期 | 主检查 |
|---|---|---|---|---|
| ESTABLISHMENT | 用户 L1/L2；LLM 提议 | 分类/映射/插件/L1–L2 参数；L0 不可改 | authored | M1/M7/G1 |
| STATE | tool-only | 不填；意见写 NOTES | authored + checkpoint | A5/C1 |
| README | tool-only | 不填；改源 | derived | A4/A10 |
| GLOSSARY | 用户/LLM 经术语工具 | 定义、状态、引用 | authored | U1/G5 |
| DECISIONS（DR） | 用户批准；LLM 起草 | 决议正文、理由、批准 | authored, immutable | G4/M2 |
| PENDENS | 用户填回答；LLM 起草 | 只填回答块 | ephemeral | C6 |
| NOTES | 用户/LLM 追加 | 全文自由 | append-only | 无（仅 cites） |
| ARCHITECTURE | tool-only | 不填 | derived | A4/G6 |
| RATIONALE | 用户/LLM | 核心思想、划分理由、备选 | authored | E5 |
| CHECKS | 用户 L2 | 规则、谓词、级别 | authored | M1/M3 |
| DEMAND | LLM + 用户 | `clarifications` 与 `criteria`；`inherits` 自动 | authored | G2 |
| PLAN | LLM 工具 | 步骤/依赖/验收的确认 | authored | G3 |
| TESTSCHEMA | LLM 工具 | 用例/预期/级别的确认 | authored | G3 |
| CODE/TESTCODE/COMPOSER | 用户/LLM | 正常编码 | versioned | G4 |
| REPORT | tool-only | 不填 | immutable | G5 |
| AGGTESTSCHEMA/AGGTESTCODE | LLM 工具 | 同 TESTSCHEMA，scope=family | authored | G8 |

> **“用户填写界限”不是“用户能不能打开文件”，而是“哪个字段的最终决定权属于用户”**。视图可以随便看，但改它无效；账本可以看，但只有列出的字段可写。

### 6.2 ESTABLISHMENT（体制）

**目的**：定义“见到这些资料应该怎么管”。它是元控制的配置入口，但不是万能配置（L0 不可改）。

**权威域**：资料分类、解析插件绑定、单元映射、边激活策略、profile、检查开关、L1/L2 参数。

**形态**：Ledger，`<ABBR>.ESTABLISHMENT.yaml`。**内置 `yaml-ledger@1` 解析，零外部插件**；解析失败 → 节点 `L0_DEGRADED`，禁止传播。

**Schema（节选）**：

```yaml
schema: detsh/establishment@0.1
node: NODE-DETSH
spec: detsh/ac@0.1
profile: standard
status: active
summary: "本节点一句话定位；README 的首行来源"

materials:                      # 顺序即优先级：首个匹配生效
  - id: MAT-001
    match: "_legacy/**"
    class: legacy
    parser: opaque@1
  - id: MAT-002
    match: "**/*.secret"
    class: excluded
    read: never
  - id: MAT-003
    match: "**/*.md"
    class: governed
    parser: md-doc@1
    unit_key: front-matter.id | heading.key | whole

units:
  - id: UNIT-DETSH-TERM-0001
    artifact: ART-DETSH-GLOSSARY
    kind: term
    key: governance-unit
    owner: NODE-DETSH
    t1: "定义变更不强制改其他词条"
    t2: "只影响引用该词的文档"
    t3: "同属 DETSH"

edges:
  - from: UNIT-DETSH-TERM-0001
    to: UNIT-SCDMG-CONTRACT-C-SCDMG-SPI-1
    type: constrains
    status: active
    rationale: "契约使用该术语"

plugins:
  - id: md-doc@1
    kind: builtin
    determinism: verified
    status: active
  - id: tsas@1
    kind: module
    provider: NODE-TSAS
    status: planned

checks:
  - id: CHK-DETSH-0001
    level: L1
    mode: blocking
    enabled: true

meta:
  propagation.max_fanout: { level: L2, value: 8 }
  propagation.coalesce_window: { level: L2, value: 3 }
  report.granularity: { level: L2, value: standard }
```

**写边界**：

| 部分 | 谁可写 | 层级 |
|---|---|---|
| `materials` / `units` / `edges` | 用户批准；LLM 只能提议 | L1 |
| `plugins` 绑定/升级 | 用户批准 | L1 |
| `checks.enabled` | 用户/负责人 | L1/L2 |
| `meta.*` | 按 key 的 level | L2/L3 |
| `profile` | 用户 | L1 |
| L0 不变量 | **任何人** | 不可配置 |

**继承**：子节点默认继承父节点的 `materials` 与 `plugins`，只写 `delta`；`units`/`edges` 不继承，必须显式。这样避免每个节点复制一份全量配置。层叠覆盖的**直觉**类似 `.gitignore`，但语义不同：`.gitignore` 是“最后匹配优先”，本设计是“显式分类的全函数”，未匹配不会被静默忽略。

**不可删除的东西**：内置必需制品（按 profile）与 L0/L1 规则不可从 `ESTABLISHMENT` 删除；它只能调整 profile、映射、参数与 `delta`。想“不管理”某类资料，只能声明为 `legacy` / `unmanaged-declared` 并写理由，且仍受覆盖检查与安全规则约束。**“改配置”不等于“取消治理”。**

**检查**：A1（schema）、M1（level）、M7（插件确定性）、G1（分类全覆盖）。

### 6.3 STATE（状态）

**目的**：治理状态的权威；渲染器、恢复、凋亡、事务的输入。

**形态**：Ledger `<ABBR>.STATE.yaml` + 可选 View `<ABBR>.STATE.md`。

```yaml
schema: detsh/state@0.1
node: NODE-SCDMG
machine_state: DIVIDING          # DIVIDING | DIVIDED | ACCEPTED | APOPTOTIC | RETIRED
milestones:
  children_complete: false
  auto_check: pending
counters:
  acceptance_retry: 0
  impl_iteration: 3
tx:
  id: null
  state: IDLE                    # IDLE | ACTIVE | FROZEN | WAITING | ESCALATED
  owner: null
checkpoint:
  seq: 41
  ref: CHKPT-SCDMG-0041
  hash: sha256:...
last_seq: 41
```

**写边界**：仅工具。人可以在 `NOTES` 里评论，但不能改 `STATE`。

**提交策略**（建议答案，替代 ST3/ST4）：状态变更与触发它的代码/文档变更**同一提交**，提交信息含 `TX-*`；周期性快照单独提交 `chore(state): checkpoint`；`changes.jsonl` 追加，不重写。

**检查**：A1、A5、C1、G4。

### 6.4 README

**目的**：节点入口的“读路径索引”，让人/LLM 在最少 token 内知道：这是什么、现在什么状态、下一步读什么。

**形态**：View，源 = `ESTABLISHMENT` + `STATE` + `GLOSSARY` + `ARCHITECTURE` + `DECISIONS`。

**结构**（渲染器固定输出）：

```markdown
# <节点名>

> <一句话定位，来自 ESTABLISHMENT>

## 当前状态
<STATE 摘要：状态机、阻塞项、最近事务>

## 读什么
1. 术语：<本节点活跃术语数> 条，见 GLOSSARY
2. 契约：<契约数> 条，见 ARCHITECTURE §2
3. 生效决议：<最近 5 条>
4. 待决：<本节点 open pending 数>

## 边界
<本节点不做什么，来自 ESTABLISHMENT/RATIONALE>

## 变更
<最近 3 个事务>
```

**写边界**：工具。人若想改简介，改 `ESTABLISHMENT.summary` 或 `RATIONALE`，不直接改 README。

**规模**：`standard` profile 下 ≤ 80 行；超限报警（A10），提示拆分或上移。

### 6.5 GLOSSARY

**目的**：本节点术语的唯一权威；跨节点引用按 ID。

**形态**：Ledger `_ledger/terms.yaml` + View `GLOSSARY.md`。

```yaml
- id: TERM-DETSH-0001
  unit: UNIT-DETSH-TERM-0001
  term: 治理单元
  en: Governance Unit
  status: active                # active | deprecated | superseded
  owner: NODE-DETSH
  definition: |
    在满足 T1–T3 判据的前提下，数量最少的那组切片。
  scope: 本节点
  refs:
    - { type: cites, target: UNIT-DETSH-TERM-0002 }
    - { type: derives_from, target: UNIT-DETSH-DECISION-0007 }
  supersedes: null
  superseded_by: null
  legacy_anchor: "DETSH.GLOSSARY.md#治理单元"
  hash: sha256:...
```

**写边界**：用户/LLM 通过术语工具；每次修改产生一个 `term` 事件。删除术语 = `status: deprecated` + `superseded_by`，不物理删除。

**一致性**：同节点术语名唯一；引用必须解析；父节点术语可被引用但不可被重定义；跨节点同名术语由父节点在 `DECISIONS` 中仲裁（关闭旧 DOC21）。

**视图**：按类别/字母排序；每条含定义、引用、状态；`deprecated` 单独一节。

### 6.6 DECISIONS / DR / PENDENS / DEBT

这是本设计对原提案改动最大的一处（P-06）。

**一个账本**：`_ledger/decisions.yaml`，记录 `kind`：

| kind | 含义 | 视图 |
|---|---|---|
| `decision` | 已决、仍生效/已失效的决议 | `DR`（`DECISIONS.md`） |
| `pending` | 待用户/负责人决断的问题 | `PENDENS` |
| `insight` | 洞见/判断，不一定可执行 | `DR` 的“洞见”节 |
| `event` | 关键事件（凋亡、迁移、事故） | `DR` 的“事件”节 |
| `debt` | 债务 | `DEBT` 视图（可并入 DR） |

**ID 与解决关系**：`pending` 用 `PD-*`，其余用 `DEC-*`。解决一条 pending 时，新建 `DEC-*` 记录，pending 保留并标 `status: resolved` + `resolution: DEC-*`；**不把 pending 改写成 decision**。这样“问题”与“答案”都保留，审计链不断。

**Schema**：

```yaml
- id: DEC-SCDMG-0007
  unit: UNIT-SCDMG-DECISION-0007
  kind: decision
  status: active               # proposed | open | active | superseded | obsolete | accepted | repaid | transferred
  title: 采用声明边制
  scope: [NODE-SCDMG, ART-SCDMG-ARCH]
  question: 变更传播的边从哪来？
  options:
    - { id: A, text: 传播时由 LLM 推断 }
    - { id: B, text: 声明边，LLM 只提议 }
  recommendation: B
  decision: B
  rationale: |
    确定性、可审计、可重放是硬要求；推断必须离线。
  consequences: |
    作者需维护边；工具提供自动候选。
  approver: user
  decided_at: 2026-10-28
  supersedes: []
  refs:
    - { type: constrains, target: UNIT-SCDMG-CONTRACT-C-SCDMG-SPI-1 }
    - { type: cites, target: UNIT-DETSH-TERM-0012 }
  source: DETSH.PENDENS.md#P-11
  legacy_id: C23
```

**PENDENS 表单协议**：

- `PENDENS.md` 是渲染出的表单，每条待决有：问题、选项、建议、阻塞、回答区；
- 回答区是一个受控块：

```markdown
<!-- detsh:answers
PD-DETSH-0003:
  decision: B
  note: 采纳声明边制
-->
```

- 保存后，工具在一个事务里：创建/更新 `decision` 记录、关闭 `pending`、更新受影响的术语/契约/文档、记录 `EV`；
- **不允许**只改 Markdown 而不回写账本；检查器比对表单与账本，漂移即阻断。

**不可变性**：`decision` 一旦 `active`，正文不可改；只能改 `status`（`superseded`/`obsolete`）或新增 `supersedes` 记录。理由：决议的价值在于“当时为什么这么定”，改正文等于篡改历史。

**检查**：G4（引用解析）、U2（有主）、M2（L1 有批准）、A8（决议不得依赖 view）。

### 6.7 NOTES

**目的**：用户的自由笔记、疑问、推理假设；不强制结构。

**形态**：Blob，`append-only`。最小结构（可选）：

```markdown
## N-013 · 洞见：注意力是验收瓶颈

**内容**：...
**可提升为**：DEC-... / TERM-... / PENDENS
```

规则：

- 只追加，不修改；要改，追加一条“修正 N-013”；
- 可被提升为 `insight`/`pending`/`term` 记录，记录带 `source: NOTES#N-013`；
- 不被任何东西依赖（除 `cites`）；不进传播；
- 凋亡时整份归档，不重写。

### 6.8 ARCHITECTURE / RATIONALE

**拆分理由**：现有 `ARCHITECTURE` 一半是契约/划分（可渲染），一半是核心思想/划分理由（主观）。混在一起导致“完全结构化”无法成立（P-08）。

| 制品 | 形态 | 内容 | 写 |
|---|---|---|---|
| `ARCHITECTURE` | view | 节点身份、继承、契约台账、分治树、绑定摘要、依赖、验证规则、状态摘要 | 工具 |
| `RATIONALE` | blob | 核心思想、划分依据、备选方案、否决理由、开放问题 | 用户/LLM |

**ARCHITECTURE 的源**：`contracts.yaml` + `tree.yaml` + `bindings.yaml` + `state.yaml` + 子节点上报。渲染必须确定性：排序、无时间戳、无环境依赖。

**RATIONALE 的治理**：每节一个 Unit（显式 `{#key}`）；变更类别 `authored`；可 `cites` 决议与契约；只有被 `constrains` 显式声明时才影响其他单元。这样“主观论证”也被治理，但不会被误当成可渲染数据。

**迁移**：先把现有 `ARCHITECTURE` 的契约/划分表抽到账本，渲染出新视图；其余段落移入 `RATIONALE`，逐节加 key。

### 6.9 DEMAND

> **设计制品的共同骨架**：`DEMAND` / `PLAN` / `TESTSCHEMA` / `AGGTESTSCHEMA` 共享同一套骨架——front-matter + 数据块 + 散文；生命周期 `authored`；变更走事务；一致性由“需求 ↔ 步骤 ↔ 用例 ↔ 报告”的追溯三角保证；写入是“LLM 生成数据块，用户确认关键字段，散文可主观补充”。以下只写各自的差异。

**目的**：叶节点对父节点要求的继承 + 面向实现的澄清；执行环的输入。

**形态**：mixed。front-matter + 数据块 + 散文。

```markdown
---
artifact: ART-SCDMG-LEAF-DEMAND
node: NODE-...
kind: blob
schema: detsh/demand@0.1
authority: requirement
write: llm-allowed
parser: md-data@1
units: requirement | clarification
lifecycle: authored
---

## 继承约束

<!-- detsh:data
{
  "inherits": [
    {"contract": "C-SCDMG-SPI-1", "requirement": "R-001", "source": "ART-SCDMG-ARCH"},
    {"constraint": "只依赖 DETSHContracts", "source": "ART-SCDMG-RATIONALE#boundary"}
  ],
  "clarifications": [
    {"id": "CL-001", "text": "...", "author": "user"}
  ],
  "criteria": [
    {"id": "AC-001", "text": "...", "check": "test:T-001"}
  ]
}
-->

## 澄清与设想

<散文：为什么这样理解、有哪些实现设想、哪些还没定>
```

**写边界**：`inherits` 由工具从父契约/架构派生，人不能改；`clarifications` 用户/LLM 可写；`criteria` 由用户确认。**这是“引用部分自动生成，澄清部分主观填入”的落点。**

**丢失**：authored。重建会触发变更，不是无损。

### 6.10 PLAN

**形态**：mixed。数据块：

```json
{
  "steps": [
    {"id": "S-001", "text": "...", "depends_on": [], "deliverable": "...", "acceptance": ["AC-001"]}
  ],
  "risks": [{"id": "RK-001", "text": "...", "mitigation": "..."}]
}
```

散文：方案选择、为什么这样拆、风险判断。

**写边界**：LLM 通过工具生成；用户可改 `steps` 的顺序/验收，但每次改动是一个 `plan` 事件，触发 `TESTSCHEMA` 的追溯检查。

**约束**：每个 `step` 必须映射到至少一个 `criterion`；每个 `criterion` 至少被一个 `step` 覆盖（G3）。

### 6.11 TESTSCHEMA

**形态**：mixed。数据块：

```json
{
  "cases": [
    {"id": "T-001", "requirement": "AC-001", "kind": "unit", "input": "...", "expected": "...", "level": "must"}
  ]
}
```

**写边界**：LLM 生成，用户确认；过期用例标 `status: obsolete`，不删除。

**追溯**：`T-* → AC-* → R-* → 契约` 必须闭合；报告必须引用实际执行的 `T-*`。

### 6.12 CODE / TESTCODE / COMPOSER

**形态**：Blob，由 `TSAS` 解析为 `symbol`/`file` Unit。

- `CODE`：实现；`implements` 边指向契约；
- `TESTCODE`：测试；`verifies` 边指向 `TESTSCHEMA` 用例/需求；
- `COMPOSER`：组合器；`implements` 边指向家庭对外契约；
- 代码单元不直接连散文；只经契约/需求 Unit 连文档（P-25）。

**写边界**：用户/LLM 正常写代码；禁止手改生成的视图/账本。风格与静态检查由 `CHECKS` 执行。

### 6.13 REPORT（合并 FULFILLMENT / AGG / HANDOVER）

**目的**：不可变的执行/验收证据。

**形态**：Ledger `reports.yaml` + View（列表/详情按需渲染）。

```yaml
- id: RPT-SCDMG-0003
  scope: leaf | family | handover
  kind: implementation | integration | apoptosis
  tx: TX-SCDMG-0007
  inputs:
    - { unit: UNIT-SCDMG-PLAN-S-003, hash: sha256:... }
    - { unit: UNIT-SCDMG-TEST-T-012, hash: sha256:... }
    - { commit: abc123 }
    - { env: "windows/csharp/net8" }
  results:
    - { check: CHK-..., status: pass }
  verdict: pass | fail | partial
  notes: |
    ...
  immutable: true
```

**规则**：只引用输入，无人引用报告；`immutable` 后不可改；失败报告也保留。`HANDOVER` 是 `scope: handover` 的一种，由凋亡事务生成。

### 6.14 AGGTESTSCHEMA / AGGTESTCODE

与 `TESTSCHEMA`/`TESTCODE` 同 schema，`scope: family`；`verifies` 边指向家庭契约/组合器。`AGGTESTCODE` 在节点目录的 `_aggtest/` 下，作为 Blob 管理。

### 6.15 CHECKS（原 DISCIPLINE）

**目的**：把“纪律”变成可执行规则，而不是散文。

```yaml
- id: CHK-DETSH-0001
  legacy_id: E-3
  title: 依赖单向无环
  scope: [ART-DETSH-ARCH]
  mode: auto            # auto | semi | manual
  severity: block       # block | warn | info
  level: L1
  predicate: graph.no_cycle(edges, types=[derives_from, constrains, implements, verifies])
  message: "传播子图存在环：{cycle}"
  rationale: "环会导致变更震荡"
  enabled: true
```

- `mode: manual` 表示“约定”，由人或 LLM 在门禁中签署，不自动执行；
- 规则本身是 Unit，变更走 L1/L2；
- `legacy_id` 保留 E-1–E-29 / V1–V27 的映射。

---

## 7 控制回路落地

### 7.1 四个回路

| 回路 | 范围 | 读 | 写 | 门禁 |
|---|---|---|---|---|
| 执行环 | 叶节点内部 | DEMAND / PLAN / TESTSCHEMA / CODE / TESTCODE | CODE / TESTCODE / REPORT | G2–G5 |
| 策略前馈 | 划分与设计 | RATIONALE / ARCHITECTURE / 父契约 | ARCHITECTURE / DEMAND | G6–G7 |
| 策略反馈 | 汇总与验收 | AGG* / 子报告 / 静态分析 | REPORT / 契约调整 | G8–G9 |
| 元控制 | 全树 | 指标 / ESTABLISHMENT / CHECKS | 配置 / 规则 | G10–G11 |

### 7.2 门禁表

| 门 | 回路 | 输入 | 检查 | 失败处置 |
|---|---|---|---|---|
| **G1 入口** | 全部 | ESTABLISHMENT / STATE | manifest 可解析；符合度达标；无阻塞待决 | 阻断进入 |
| **G2 需求** | 执行 | DEMAND | `inherits` 有效；澄清已答；`criteria` 非空 | 阻断 |
| **G3 计划** | 执行 | PLAN / TESTSCHEMA | 步骤↔验收↔用例三方追溯 | 阻断 |
| **G4 实现** | 执行 | CODE / TESTCODE | 编译、单测、依赖方向、静态检查 | 阻断 |
| **G5 报告** | 执行 | REPORT | 输入存在且哈希匹配；结论有证据 | 阻断 |
| **G6 架构** | 策略 FF | ARCHITECTURE | 契约/树/绑定完备；传播子图无环 | 阻断 |
| **G7 需求传播** | 策略 FF | DEMAND | 父约束变更已反映 | 阻断 |
| **G8 聚合** | 策略 FB | AGG* / 子报告 | 子报告齐全；集成测试；契约覆盖 | 阻断 |
| **G9 变更** | 策略 | TX | 单一负责人；闭包=范围；决议已记录；包已回执 | 阻断 |
| **G10 元** | 元 | ESTABLISHMENT / CHECKS | 层级合法；宪法检查通过；审计完整 | 阻断 |
| **G11 迁移** | 元 | 全部 | 符合度；无遗留边进入治理区 | 警告/阻断 |
| **G12 凋亡** | 全部 | STATE / REPORT | 检查点；无无主 Unit；交接包完整 | 阻断 |

### 7.3 门禁与文档的对应

- 没有 `DEMAND`，G2 无法运行 → 执行环不启动；
- 没有 `TESTSCHEMA`，G3 失败 → 不允许进入实现；
- 没有 `REPORT`，G5 失败 → 不允许向上报告“完成”；
- 没有 `ARCHITECTURE`/`RATIONALE`，G6 失败 → 不允许向下创建子节点；
- 没有 `STATE`，G1/G9/G12 失败 → 不允许事务、不允许凋亡。

这就是“文档进入治理”的具体含义：**每份文档都对应一个门；没有它，流程走不下去。**

---

## 8 变更传播底座

### 8.1 事件与事务

**事件**（`changes.jsonl` 一行）：

```yaml
id: EV-000123
tx: TX-SCDMG-0007
unit: UNIT-SCDMG-TERM-0012
artifact: ART-SCDMG-GLOSSARY
old_hash: sha256:aaa
new_hash: sha256:bbb
class: substantive        # trivial | clarify | substantive | structural
cause: DEC-SCDMG-0031
actor: NODE-SCDMG
seq: 123
caused_by: [EV-000120]
```

**事务**（`STATE.tx` + `changes.jsonl` 的事务头）：

```yaml
id: TX-SCDMG-0007
state: ACTIVE
owner: NODE-SCDMG
base_seq: 122
scope: [UNIT-SCDMG-TERM-0012]
closure: [UNIT-SCDMG-CONTRACT-..., UNIT-...]
decision: null
deadline: 2026-11-04T00:00:00+08:00
```

**边界**：一次显式工具调用 / 一个 git commit / 一次用户“应用” = 一个事务。未提交的编辑不产生事件；事务提交时批量生成事件。这样避免“保存即传播”的噪声。

### 8.2 三步协议（修订版）

> **全树视角 vs 事务范围**：全树用于冲突检测、LCA 判定与全局不变量检查；单次事务的范围是**受影响单元的边闭包**，不是整棵树。要求“每次变更冻结全树”会把吞吐压到零，也不是原提案“整棵树级别考虑”的本意。

#### ① 确定负责人

输入：事件、Unit 注册表、边。

```
owner = units[event.unit].owner
if owner is null or owner != artifact.node: quarantine + escalate
freeze(owner): STATE.tx.state=FROZEN, checkpoint, accept only tx messages + child change requests
assess(owner): 本节点是否有权吸收？
  - 不跨契约边界
  - 不改 Unit 归属
  - 不违反 L0
if yes: owner = this node
else: escalate(parent, packet)
```

“冻结”的准确含义：

- 停止接受新的外部指令（子节点的变更请求除外，作为评估输入排队）；
- 写完当前原子单元，落检查点；
- 不修改任何 Unit，直到事务进入 ②；
- 对外表现为 `state.tx.state=FROZEN`，不是流程回退。

#### ② 信息收集与分析决策

输入：事件、闭包、当前设计/计划/决议。

```
closure = reverse_closure(event.unit, edges=[derives_from, constrains, implements, verifies])
compare(implementation, plan, intent):
  - 是否触动核心利益/仍生效的决议？
  - 继承/重声明/架构是否仍成立？
  - 契约形式是否要变？
  - 实现/测试是否要改？
decide: accept | reject | defer
record: DEC-*（含理由、受影响单元、需要谁做什么）
if user input needed: create pending + PENDENS; tx=WAITING; 不假设
```

**②只落“决定”，不落“改动”**：`DEC` 记录的是这次要不要改、为什么、改成什么；文档/契约/代码的实际修改在 ③ 才发生。事务被拒绝时，`DEC` 标为 `rejected` 或由新决议 `superseded`，不删除。这样既保留审计，又不会把“模拟方案”提前写进制品。

产出 `ChangePlan`：

```yaml
tx: TX-...
decision: DEC-...
impacted: [UNIT-...]
edits:
  - { unit: ..., action: modify | split | merge | retire, reason: ... }
tests:
  - { case: ..., action: update | add | retire }
user_decisions: [PD-...]
```

#### ③ 实际传播

```
apply own edits; commit events
for each impacted owner node:
  package = changed units that its units depend on + diff + required actions + deadline
  send(package); await ack
target: re-enter at ② (not ①), with package as input
on ack: update tx; if all applied/rejected: close
close: write REPORT; update STATE; record EV
```

**为什么目标是②而不是①**：目标节点已经知道“这是谁发来的、为什么”，不需要重新做负责人判定；它只需要评估“这对我意味着什么、我接受还是拒绝”。这保留了“三步界限分明”，又避免重复冻结。

### 8.3 冻结、唤醒与 liveness

| 规则 | 内容 |
|---|---|
| **单令牌** | 一个事务任一时刻只有一个活动负责人；升级时令牌转移 |
| **升级** | 原负责人 `WAITING`，保留检查点；不得自行解冻 |
| **唤醒** | 令牌持有者可通过事务消息唤醒下游；下游只能处理该事务的消息 |
| **超时** | 每步有 deadline；超时 → `ESCALATED` → 决策包给用户 |
| **最大深度** | 升级链长度上限（默认 3）；超过 → 用户 |
| **LCA 串行** | 两个事务闭包相交 → 由最近公共祖先仲裁，串行执行 |
| **不相交并发** | 闭包不相交的事务可并行 |
| **检查点** | 冻结前必须落盘；不得停在半写状态 |

**决策包**（升级到用户时）：一条 `PD-*` + 受影响 Unit 列表 + 2–3 个选项 + 建议 + 不决策的后果 + 截止时间。用户只回答这一包，不被拉进全树上下文；这是“注意力节约”的具体落点。

### 8.4 打包与回执

```yaml
package:
  id: PKG-SCDMG-0011
  tx: TX-SCDMG-0007
  from: NODE-SCDMG
  to: NODE-EACG
  base_hashes: { UNIT-EACG-CONTRACT-...: sha256:... }
  changed_units: [ ... ]
  required_actions: [ review, rederive, retest, acknowledge ]
  deadline: ...
  rationale: ...
```

```yaml
ack:
  package: PKG-SCDMG-0011
  status: received | applied | rejected | escalated
  new_hashes: { ... }
  notes: ...
```

规则：至少一次投递 + 幂等消费；超时升级；死信保留；回执是事务关闭的必要条件（C5）。

### 8.5 并发与冲突

| 场景 | 处置 |
|---|---|
| 两事务闭包不相交 | 并行 |
| 闭包相交 | LCA 串行；后到者等待 |
| 同一 Unit 被两事务改 | base hash 不匹配 → 后到者重算；冲突则 LCA 裁决 |
| 事务进行中 Unit 被移动 | 包内带 base hash + path；目标重解析 |
| 负责人消失/凋亡 | 事务升级到父；父决定是否转移 |

### 8.6 防啸叫

| 层 | 机制 | 触发 |
|---|---|---|
| 1 | 幂等：`EV.id` 去重 | 重复投递 |
| 2 | 空变更抑制：单元规范哈希不变 → 不产事件 | 格式化/保存 |
| 3 | 合并窗口：同一 Unit 在窗口内多次变更合并 | 连续编辑 |
| 4 | 因果环检测：事件的 `caused_by` 祖先集包含自身 Unit | 循环传播 |
| 5 | 扇出/深度上限 | 单事务影响过大 |
| 6 | 反转检测：同一 Unit 在窗口内被反复改回 | 震荡 |
| 7 | 急停：`propagation.paused`（L1） | 人工/自动 |
| 8 | `HOWL` 事件记录 | 任何触发 |

`HOWL` 记录：环路径、参与 Unit、时间窗、处置（暂停/升级/回滚）。没有记录就不算“有防啸叫”。

### 8.7 失败模式

| 失败 | 检测 | 默认处置 | 负责人 |
|---|---|---|---|
| 解析器缺失 | G1/M7 | opaque 降级；节点 L1 | 节点 |
| 未分类 Unit | G1/U7 | 隔离；阻塞该单元传播 | 节点 |
| 悬挂边 | E1 | 阻断事务；要求修复 | 边所有者 |
| 环 | E3 | 阻断；输出环路径 | LCA |
| 包过期 | base hash 不匹配 | 重算；冲突则 LCA | 发起方 |
| 回执超时 | deadline | 升级一级；再超时给用户 | 负责人 |
| 冻结过久 | deadline | 升级；强制检查点 | 父节点 |
| 视图漂移 | A4 | 重渲染；若有人改，隔离 diff | 工具 |
| 手改禁写 | A5 | 回滚 + 警告 + 记录 | 工具 |
| 并发冲突 | 闭包相交 | LCA 串行 | 调度 |
| 事件丢失 | 回执缺口 | 从 `changes.jsonl` 重放 | 传播器 |
| 密钥泄漏 | G1/安全扫描 | 阻断；隔离；不读入上下文 | 工具 |

---

## 9 元控制

### 9.1 配置层级

| 层 | 内容 | 谁可改 | 记录 |
|---|---|---|---|
| **L0** | 所有权、无环、三步协议、声明边、排除资料、检查器完整性、日志 append-only | 无人 | 硬编码 + 哈希钉住 |
| **L1** | 树划分、单元注册、映射、边激活、profile、插件绑定、传播策略 | 用户批准 | `DEC` + 审计 |
| **L2** | 阈值、检查频率、提示词、报告颗粒度、测试生成、打包规则 | 范围内自动；越界升级 L1 | 审计 + 可回滚 |
| **L3** | 展示格式、命名、摘要风格 | 负责人/工具 | 可选记录 |

> **L2 的“自动”**：配置键声明 `range`；值在范围内时工具可直接应用并留审计，不需逐次人工批准；越界即视为 L1，必须用户批准。这样既满足“可自动+审计”，又不让一个参数悄悄绕过 L0。

### 9.2 审批矩阵

| 变更 | 提案者 | 批准者 | 验证 |
|---|---|---|---|
| L1 | 负责人/LLM | 用户 | 宪法检查 + 干跑 |
| L2 | 负责人/LLM/工具 | 范围内自动；越界由用户批准 | 规则检查 + 抽样 + 回滚演练 |
| L3 | 工具/负责人 | 节点负责人 | 格式检查 |
| L0 | — | — | 不可变 |

### 9.3 宪法检查

任何 L1/L2 变更在应用前必须通过：

1. schema 校验；
2. 对“变更后的模型”做 L0 不变量干跑：所有权、无环、声明边、排除资料、检查器哈希；
3. 审计日志可写；
4. 回滚计划存在（L1/L2）。

任一项失败 → 整体拒绝，不部分应用。

### 9.4 元控制回路

```
监测（M1–M6）→ 异常检测 → LLM 提议 → 按层级裁决 → 金丝雀应用 → 验证 → 保留/回滚 → 记录 DEC
```

- 监测频率：每事务 + 每周期；
- 提议必须带“预期影响 + 如何验证”；
- 金丝雀：在接下来 N 个事务中观察，指标恶化则自动回滚；
- 每次元变更是一条 `DEC`，不是一次“改配置”。

监测指标（与 PENDENS P-21 对齐）：

| # | 指标 | 含义 | 目标 |
|---|---|---|---|
| M1 | 每次变更的用户决策次数 | 自动化程度 | 越低越好；>1 说明自动化不足 |
| M2 | 节点入口上下文 token 数 | 读路径成本 | 有上限；超限说明该拆/该删 |
| M3 | 单任务阅读的 Artifact 数 | 注意力成本 | 越低越好 |
| M4 | 传播准确率/召回率（抽样） | 漏报/误报 | 漏报优先于误报 |
| M5 | 未分类/无主/悬挂边比例 | 静默失败 | 0 |
| M6 | 文档变更/代码变更比 | 文档膨胀 | 观察，不设硬阈值 |

### 9.5 Profile

| profile | 制品 | 检查 | 符合度 | 适用 |
|---|---|---|---|---|
| `minimal` | ESTABLISHMENT / STATE / README / GLOSSARY / DECISIONS；叶：DEMAND / PLAN / TESTSCHEMA / REPORT | A1–A3、U1–U3、G1 | L2 | 小项目、v1 模块占位 |
| `standard` | minimal + RATIONALE / CHECKS / PENDENS / AGG* | + A4–A10、U4–U8、E1–E7 | L2–L3 | DETSH 自身 |
| `full` | standard + 全量边、元回路、逐单元审计 | 全部 | L3 | 高保障 |

### 9.6 插件注册表

```yaml
- id: tsas@1
  kind: module
  provider: NODE-TSAS
  determinism: verified
  capabilities: [symbol, interface, dependency]
  status: active
  pinned: true
  fallback: opaque@1
```

升级插件是 L1：需用户批准、确定性测试、回滚路径。插件失败时按 §4.5 降级，不阻断读取。

---

## 10 检查目录

> 这是文档体系的“编译器 + 测试 + lint”。完整清单可作为 `NVTA` 的初始规则库；`mode` 指执行方式，`severity` 指失败后果。

### 10.1 Artifact（A）

| ID | 检查 | mode | severity |
|---|---|---|---|
| A1 | front-matter 符合 schema | auto | block |
| A2 | 受治理文件已登记；无未登记文件 | auto | block |
| A3 | profile 要求的制品已物化或声明为空 | auto | block |
| A4 | view 与 ledger 哈希一致（无漂移） | auto | block |
| A5 | tool-only 制品未被手改（作者/哈希） | semi | block |
| A6 | 制品状态/生命周期合法 | auto | block |
| A7 | 退休制品有重定向 | auto | block |
| A8 | 边不指向 view | auto | block |
| A9 | 治理制品不引用 excluded 路径 | auto | block |
| A10 | README/入口包不超规模预算 | auto | warn |

### 10.2 Unit（U）

| ID | 检查 | mode | severity |
|---|---|---|---|
| U1 | Unit ID 唯一 | auto | block |
| U2 | Unit 恰有一个 owner | auto | block |
| U3 | Unit owner = Artifact node | auto | block |
| U4 | Unit key 稳定（非下标/行号） | semi | block |
| U5 | 无孤儿 Unit（除根） | auto | warn |
| U6 | 拆分/合并有连续性记录 | auto | block |
| U7 | 未分类 Unit 已隔离 | auto | block |
| U8 | 覆盖率 100%（含显式忽略） | auto | block |

### 10.3 Edge（E）

| ID | 检查 | mode | severity |
|---|---|---|---|
| E1 | 端点存在 | auto | block |
| E2 | 类型合法 | auto | block |
| E3 | 传播子图无环 | auto | block |
| E4 | 无自环 | auto | block |
| E5 | 语义边有理由 | semi | warn |
| E6 | `cites` 不用于传播 | auto | block |
| E7 | 跨节点边类型受限 | auto | block |

### 10.4 Change（C）

| ID | 检查 | mode | severity |
|---|---|---|---|
| C1 | 事务有且仅有一个活动负责人 | auto | block |
| C2 | 事务范围 = 闭包 | auto | block |
| C3 | 事件哈希匹配 | auto | block |
| C4 | 实质变更必须有决议 | auto | block |
| C5 | 包已回执 | auto | block |
| C6 | 范围内无阻塞待决 | auto | block |
| C7 | 未超 deadline | auto | warn |
| C8 | 重放幂等 | auto | block |
| C9 | `changes.jsonl` 只追加 | auto | block |
| C10 | 未触发啸叫 | auto | block |

### 10.5 Meta（M）

| ID | 检查 | mode | severity |
|---|---|---|---|
| M1 | 配置键 level 合法 | auto | block |
| M2 | L1 有用户批准 + DEC | auto | block |
| M3 | 宪法检查通过 | auto | block |
| M4 | 检查器哈希匹配 | auto | block |
| M5 | 审计记录完整 | auto | block |
| M6 | L1/L2 有回滚计划 | semi | block |
| M7 | 插件确定性已验证 | semi | block |
| M8 | profile 合法 | auto | block |

### 10.6 Governance（G）

| ID | 检查 | mode | severity |
|---|---|---|---|
| G1 | 文件分类是全函数 | auto | block |
| G2 | 无跨节点 Unit | auto | block |
| G3 | 重定向可解析 | auto | block |
| G4 | 决议引用可解析 | auto | block |
| G5 | 术语引用可解析；同节点不重名 | auto | block |
| G6 | 报告输入可解析且哈希匹配 | auto | block |

---

## 11 自举与凋亡

### 11.1 自举顺序

```
冻结 → 清单 → 创世 ESTABLISHMENT → 抽取账本 → 渲染视图 → 报告模式检查 → 一次 dry-run 事务 → 批准
```

**构建顺序**（文档版的 T23）：`tree → manifest → units → edges → views → checks → propagation`。原因：没有树就不知道归属；没有 manifest 就不知道解析规则；没有 units/edges 就没有传播；没有 checks 就不能验证；views 必须最后渲染，否则会基于半成品。

### 11.2 符合度分级

| 级别 | 含义 | 能力 |
|---|---|---|
| L0 | 已声明 | 可读、可引用（标 legacy），不传播 |
| L1 | 已解析 | 结构检查，不传播 |
| L2 | 已校验 | 人工确认的变更事务 |
| L3 | 已治理 | 自动传播、元控制 |

**不允许跳级**：L3 必须先经过 L2 的 dry-run 与抽样审计。

### 11.3 凋亡作为治理事务

上一次凋亡失败的根因是“只产出散文，不改变任何状态”。新的凋亡协议：

| 步 | 动作 | 产物 |
|---|---|---|
| 1 | 冻结节点；落 `STATE` 检查点 | `CHKPT-*` |
| 2 | 检查所有 Unit 有主、有边；未分类隔离 | 覆盖报告 |
| 3 | 关闭/转移 open pending 与 decision；无主项升级 | `DEC-*` |
| 4 | 生成 `REPORT(scope=handover)`：状态、决议、开放问题、受影响 Unit、读路径 | 报告 |
| 5 | 世代切换：新会话；旧制品 `superseded_by`；视图重渲染 | 新 `STATE` |
| 6 | 转移 Unit 所有权；不做任何内存交接 | `units.yaml` |
| 7 | 冷启动验证：新上下文只读账本+视图，回答入口问题 | 验收记录 |

**成功判据**：新 owner 在 15 分钟内能回答“我在哪、有哪些契约、哪些决议生效、哪些问题待用户、下一步做什么”，且不需要读旧的散文移交文档。

**失败判据**：必须读旧 prose 才能接手 → 说明账本/视图不完整，凋亡无效，回滚到冻结前。

---

## 12 未决与下一步

本文依赖 `DETSH.PENDENS.md` 的裁决。**在 Wave 0（P-01～P-04、P-19）关闭前，不应实现解析器或迁移文件。**

建议的下一步：

1. 用户对 PENDENS 的 Wave 0 五项给出裁决；
2. 按裁决修订本文 §2/§5，冻结 v0.2；
3. 写根 `ESTABLISHMENT` 与 `SCDMG` 的试点 schema；
4. 执行迁移 Phase 0–1（冻结 + 清单），不移动文件；
5. 用一份 `SCDMG` 的术语/契约做 dry-run，验证“解析→单元→边→视图→检查”；
6. 再决定是否进入 L3。

---

## 附录 A · 根 ESTABLISHMENT 样例（节选）

```yaml
schema: detsh/establishment@0.1
node: NODE-DETSH
spec: detsh/ac@0.1
profile: standard
status: active

summary: "DETSH：面向程序设计项目的可持续治理 harness"

materials:                      # 首个匹配生效
  - { id: MAT-001, match: "_legacy/**", class: legacy, parser: opaque@1 }
  - { id: MAT-002, match: "**/*.secret", class: excluded, read: never }
  - { id: MAT-003, match: "**/bin/**", class: unmanaged-declared, reason: "构建产物" }
  - { id: MAT-004, match: "_ledger/*.yaml", class: governed, parser: yaml-ledger@1 }
  - { id: MAT-005, match: "_ledger/changes.jsonl", class: governed, parser: yaml-ledger@1 }
  - { id: MAT-006, match: "*.md", class: governed, parser: md-doc@1 }

plugins:
  - { id: md-doc@1, kind: builtin, determinism: verified, status: active }
  - { id: yaml-ledger@1, kind: builtin, determinism: verified, status: active }
  - { id: md-view@1, kind: builtin, determinism: verified, status: active }
  - { id: tsas@1, kind: module, provider: NODE-TSAS, status: planned }

checks:
  - { id: CHK-DETSH-0001, level: L1, mode: blocking, enabled: true }  # 覆盖
  - { id: CHK-DETSH-0002, level: L1, mode: blocking, enabled: true }  # 所有权
  - { id: CHK-DETSH-0003, level: L1, mode: blocking, enabled: true }  # 悬挂边

meta:
  propagation.max_fanout: { level: L2, value: 8 }
  propagation.max_depth: { level: L2, value: 3 }
  propagation.coalesce_window: { level: L2, value: 3 }
  propagation.paused: { level: L1, value: false }
```

## 附录 B · 术语记录与视图

```yaml
# _ledger/terms.yaml（节选）
- id: TERM-DETSH-0001
  unit: UNIT-DETSH-TERM-0001
  term: 治理单元
  en: Governance Unit
  status: active
  owner: NODE-DETSH
  definition: |
    在满足 T1–T3 判据的前提下，数量最少的那组切片。
  refs:
    - { type: cites, target: UNIT-DETSH-TERM-0002 }
  legacy_anchor: "DETSH.GLOSSARY.md#治理单元"
  hash: sha256:...
```

```markdown
<!-- GLOSSARY.md 由账本渲染；禁止手改 -->
## 治理单元 · Governance Unit

> 在满足 T1–T3 判据的前提下，数量最少的那组切片。

- 状态：active
- 引用：`TERM-DETSH-0002`
- 历史锚点：`DETSH.GLOSSARY.md#治理单元`
```

## 附录 C · 决议与 PENDENS 表单

```yaml
# _ledger/decisions.yaml（节选）
- id: DEC-DETSH-0001
  unit: UNIT-DETSH-DECISION-0001
  kind: decision
  status: active
  title: 采用声明边制
  scope: [NODE-DETSH]
  question: 变更传播的边从哪来？
  options:
    - { id: A, text: 传播时 LLM 推断 }
    - { id: B, text: 声明边，LLM 只提议 }
  recommendation: B
  decision: B
  rationale: 确定性与可审计是硬要求。
  approver: user
  decided_at: 2026-10-28
  supersedes: []
  refs: []
  resolves: [PD-DETSH-0011]
  source: DETSH.PENDENS.md#P-11
```

```markdown
<!-- PENDENS.md 表单片段；保存后回写 decisions.yaml -->
### PD-DETSH-0003 · 单元粒度

- 问题：术语表按词条切，还是整表一个单元？
- 建议：按词条切（T1/T2 通过）
- 阻塞：是

<!-- detsh:answers
PD-DETSH-0003:
  decision: 按词条切
  note: 采纳 T1–T3 判据
-->
```

## 附录 D · 一次变更事务

```yaml
# changes.jsonl（事务头 + 事件）
{"tx":"TX-SCDMG-0007","owner":"NODE-SCDMG","base_seq":122,"scope":["UNIT-SCDMG-TERM-0012"],"closure":["UNIT-SCDMG-CONTRACT-C-SCDMG-SPI-1"],"deadline":"2026-11-04T00:00:00+08:00"}
{"id":"EV-000123","tx":"TX-SCDMG-0007","unit":"UNIT-SCDMG-TERM-0012","old_hash":"sha256:aaa","new_hash":"sha256:bbb","class":"substantive","cause":"DEC-SCDMG-0031","actor":"NODE-SCDMG","seq":123,"caused_by":["EV-000120"]}
```

```yaml
# 发出的包
package:
  id: PKG-SCDMG-0011
  tx: TX-SCDMG-0007
  from: NODE-SCDMG
  to: NODE-EACG
  base_hashes:
    UNIT-EACG-CONTRACT-C-EACG-SPI-1: sha256:ccc
  changed_units:
    - UNIT-SCDMG-TERM-0012
  required_actions: [review, rederive, acknowledge]
  deadline: 2026-11-04T00:00:00+08:00
  rationale: "术语定义变更影响 EACG 的资料模型契约"
```
