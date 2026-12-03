# DETSH 项目简介

> 本文档面向项目外部读者。项目内部概念与定义见 `DETSH.ARCHITECTURE.md` 与 `DETSH.GLOSSARY.md`。

---

## 这是什么

DETSH 是一套**面向程序设计项目的可持续治理工具与规范体系**。它通过对项目进行递归的、以内聚性为唯一依据的模块划分，把任何规模的任务拆解为规模有限、边界明确的上下文，再由人类与 LLM 协作逐一完成，并在此过程中保持所有项目资料的**可读、可 git、可交接**。

它不是代码生成器，也不是项目管理看板。它解决的问题是：**当代码的生成速度远快于理解、验证与重组速度时，项目如何不腐化。**

---

## 名称

| 项 | 内容 |
|---|---|
| 中文全称 | 面 向可持续分治模式与代码同等项目管理的高缓存命中驾驭工具 |
| 正式英文全称 | Digh Every Tasc Sustainable Harness |
| 缩写 | `DETSH` |
| 口号 | Divide every Task, Git every State, Hit every Cache, a Sustainable Harness |
| 目录与文件前缀 | `DETSH` |

名称的构造方式：取口号中四个词组的首字母得到 `DiGH-Every-TaSC Sustainable Harness`，展开为 "Digh Every Tasc Sustainable Harness"。

> **[待决·R1] 项目名称的构造链自洽性问题。**
> 口号中的四个词组是 "Divide" / "Git" / "Hit" / "a Sustainable Harness"，而展开得到的词是 "Digh" / "Every" / "Tasc" / "Sustainable Harness"。也就是说：`DETSH` 的五个字母里，`E`（Every）并非来自口号中任何词组的首字母位置，`Tasc` 也不是一个英文单词（`Task` 才是）。目前的构造链需要读者知道一句未写明的前提才能还原。
> 请择一并手动修改本表：
> - **甲案**：承认这是"约定俗成的造词"，在口号后补一句显式说明，不再要求可从全称逐字母推出。
> - **乙案**：改全称为可逐字母推出的形式，例如 `Divide Every Task, Git Every State, Sustainable Harness`。
> - **丙案**：改变缩写本身。
>
> 注：原设计《划分与文档规范》§5.2 对**模块**缩写有强约束——"必须能由其全称按字母顺序推出，且必须在一开始就确定好，不得后续更改"。该约束是否同样适用于**项目**缩写，本表未定义。

---

## 一句话价值主张

LLM 让编码变便宜了，但没有让**判断、验证与交接**变便宜。DETSH 把项目治理中"必须由人和流程保证"的部分固化下来，把"可以由 LLM 完成"的部分交出去，并用一套只追加、可回溯、视同代码的状态管理把两者粘在一起。

---

## 三条核心利益

1. **项目治理的可持续性（主要）**——通过分治、形式化验证、洞见注入、变更传播、视同代码管理，对抗项目熵增与架构隐性漂移。
2. **开发状态可传递性（次要）**——所有工具状态视同代码管理，以高可读文本记录，利用成熟 Git 框架提升可传递性。
3. **最大限度利用 LLM 缓存（次要）**——不裁切、不压缩，单个上下文周期内对话仅追加；凋亡后清零；使用 Git 分支时也尽量维持高缓存命中。

详见 `DETSH.ARCHITECTURE.md` §1.3。

---

## 当前阶段

**尚未开始实施。** 当前处于"蓝图与规范确立"阶段：先把设计思想、划分规范与文档规范定稿，再用这套规范治理 DETSH 自身（自举）。

> **[待决·R2] 项目的第一个交付物是什么。**
> 本 README 说明的是"当前阶段"，但未定义阶段之间的转移条件——即"规范定稿"到"开始实现"的判据是什么。该问题已登记为 `[待决·R2]`，见 `DETSH.ARCHITECTURE.md` §8.1。

---

## 适用范围

DETSH 在理论上适用于任何规模、任何语言的程序设计任务。

**MVP 阶段的实际限定**：

| 限定项 | 内容 | 可扩展点 |
|---|---|---|
| 平台 | Windows | 未定义 |
| 语言 | 单一 C# 项目 | 规模度量的替换点位于 `PCMA` 的语言适配层；契约载体需重新定义 |
| 资源 | 不涉及多媒体资源调配 | 未定义 |
| 项目类型 | 未定义 | 见 `DETSH.ARCHITECTURE.md` §9.2 `[待决·R4]` |

> **[待决·R3] MVP 的"面向对象"限定含义不明。**
> 草案中出现"当前面向对象的 MVP 思路"的表述。需要明确此处指的是：
> - **甲案**：**实现语言**限定为 C#（面向对象语言）；
> - **乙案**：**被治理的项目的架构风格**限定为面向对象；
> - **丙案**：**DETSH 自身的实现风格**采用面向对象（DDD 分层、依赖注入、接口主权）。
>
> 三者含义不同且可以同时成立或分别成立。请拆开写明。

> **[待决·R4] MVP 的排他清单缺失。**
> 需要一份"MVP 阶段明确不做"的清单，否则无法判断首版范围是否收敛。至少需要回答：
> 1. 7 个顶层模块中，哪些属于 MVP 必需、哪些可以延后或空实现？
> 2. `NVTA` 的形式化验证在 MVP 阶段做到什么程度（完整验证器 / 规则检查器 / 仅勾选必填项）？
> 3. `SSPE` 职责（沙箱、加密、权限）是否在 MVP 内？
> 4. 单 CAC / 多 CAC 嵌套、自举运行时是否在 MVP 内？

---

## 如何阅读本项目

| 你想知道 | 读哪份 |
|---|---|
| 这个项目要解决什么问题、怎么划成模块 | `DETSH.ARCHITECTURE.md` |
| 某个概念的确切含义 | `DETSH.GLOSSARY.md` |
| 划分的原则是什么、划分结果必须包含什么 | `DETSH.DivisionSpecification.md`（**v1，已列入退休计划**；现行讨论见 `DETSH.PENDENS.md`） |
| 目录怎么建、每份文档叫什么、写什么 | `DETSH.DocumentSpecification.md`（**v1，已列入退休计划**；新设计见 `DETSH.DocumentSystem.md`） |
| 某个具体模块的设计 | `<模块缩写>/<缩写>.ARCHITECTURE.md` |
| 其余模块准备怎么划 | `DETSH.ModuleDivisionProposals.md` |
| 有哪些还没定的问题 | `DETSH.PENDENS.md`（本轮待决清单），以及各文档内的 `[待决]` 条目 |
| **文档治理体系怎么设计、下一步裁决什么** | **`DETSH.PENDENS.md` + `DETSH.DocumentSystem.md` + `DETSH.DocumentMigration.md`**（提案，未生效） |
| **项目此刻停在哪、下一步谈什么** | **`DETSH.HANDOVER.md`**（移交文档，非权威，但信息最集中） |

> **注意**：根目录有部分文档仍是旧世代口径（详见 `DETSH.HANDOVER.md` §3.3）。阅读前请先确认世代，**不要默认根目录的文档都是现行的**。其中 `DivisionSpecification` / `DocumentSpecification` / `DISCIPLINE` 已列入退休计划（见 `DETSH.DocumentMigration.md`），在 AC 体系生效前不应再把它们当作现行规范。

---

## 状态

| 项 | 值 |
|---|---|
| 实施状态 | 未开始 |
| 规范状态 | 第二版起草中（契约-组合器-接口体系已确立，细则待补） |
| 文档治理 | AC 体系提案 v0.1（`DETSH.PENDENS.md` / `DETSH.DocumentSystem.md` / `DETSH.DocumentMigration.md`），待用户裁决 Wave 0 |
| 已知未决项 | `DETSH.PENDENS.md`（本轮）、`DETSH.GLOSSARY.md` 附录 C、`DETSH.ARCHITECTURE.md` §8.1、`SCDMG/SCDMG.ARCHITECTURE.md` §8.3 |
