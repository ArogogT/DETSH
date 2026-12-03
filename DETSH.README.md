---
artifact: ART-DETSH-README
node: NODE-DETSH
kind: readme
schema: detsh/readme@2
status: active
authority: none
write: user / llm
created: 2026-11-01
---

# DETSH

> 面向程序设计项目的**树状分治治理 harness**：把项目划为节点树，把节点资料解析为最小认知单元（MCU）、映射为最小治理单元（MGU），用**蓝图变更**与**非蓝图变更**两套协议维护三张图，并以 EAC/AOC 保持可交接。

---

## 当前阶段

**蓝图与规范设计期，尚未开始实现。**

本轮已完成：

1. 整理第一轮全部裁决，形成 `DETSH.DECISIONS.md`；
2. 整理并合并术语表：保留旧的核心概念、核心竞争力、模块划分、契约/接口/重声明、AOC/EAC 等论证；新增 Node/MGU/MCU/记录/文档/制品/素材/硬软单元等资料治理术语；
3. 给出预定义资料的 Schema、解析器、MCU→MGU 映射、依赖边与全局落盘骨架；
4. 提出新的 7 模块顶层划分（`GC` / `MS` / `PS` / `IX` / `AD` / `RT` / `CM`）；
5. 把旧规范、旧提案、旧模块文档全部移入 `_legacy/`；
6. 只保留下一轮真正需要维护的最少文档。

---

## 读什么

| 你想知道 | 读 |
|---|---|
| 某个词到底什么意思 | `DETSH.GLOSSARY.md`（当前唯一术语权威） |
| 项目怎么划分模块 | `DETSH.ARCHITECTURE.md`（v4 提案） |
| 有哪些预定义资料、怎么解析/映射/依赖 | `DETSH.PREDEFINED.md` |
| 已经定了什么、为什么 | `DETSH.DECISIONS.md` |
| 还有哪些顶层问题没定 | `DETSH.PENDENS.md` |
| 用户的自由记录 | `DETSH.NOTES.md` |
| 旧文档、旧术语、历史决策 | `_legacy/`（只读，不作当前依据） |

---

## 当前最少文档集

```
DETSH.README.md        本项目入口
DETSH.GLOSSARY.md      术语权威
DETSH.ARCHITECTURE.md  模块划分记录
DETSH.PREDEFINED.md    预定义资料体系
DETSH.DECISIONS.md     重大决议
DETSH.PENDENS.md       顶层待决
DETSH.NOTES.md         用户自由记录
_legacy/               历史资料，只读
```

**当前不自举。** 没有解析器与自动化治理，因此不维护空文档、细节引用、权威源链；等 harness 的解析器与变更传播可运行后，再把这些文档逐步纳入目标体系。

---

## 三条核心主张

1. **分治**：项目是榕树；节点是负责人与业务上下文；MGU 是节点内部可独立治理的量子，不跨节点。
2. **两类变更**：蓝图变更走“上报—决策—冻结—向下执行”；非蓝图变更走“负责人信箱单向通知”。前者强制，后者宽松。
3. **视同代码**：不是“文档进 git”，而是“MCU/MGU 有身份、有解析、有依赖、有变更生命周期”；文件只是解析器的来源与落点。
