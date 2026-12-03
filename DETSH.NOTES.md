---
artifact: ART-DETSH-NOTES
node: NODE-DETSH
kind: notes
schema: detsh/notes@2
status: active
authority: none
write: user
created: 2026-11-01
---

# DETSH 笔记

> 当前用户笔记。旧 N-001–N-013 已完整移入 `_legacy/DETSH.NOTES.v3.md`，只作历史；当前决策以 `DETSH.DECISIONS.md` 为准，术语以 `DETSH.GLOSSARY.md` 为准。
>
> 这里只记“还没有必要变成正式决议、但不想忘”的内容；顶层问题进 `DETSH.PENDENS.md`，重大决议进 `DETSH.DECISIONS.md`。

---

## N-014 · 事件：第二轮整理

**做了什么**：

1. 把第一轮 PENDENS 的全部裁决整理为 `DETSH.DECISIONS.md`（D-001–D-025）；
2. 整理并合并 `DETSH.GLOSSARY.md`：Part I 保留旧的核心概念、模块划分、契约/接口/重声明、AOC/EAC 等论证；Part II 新增 Node/MGU/MCU/记录/文档/制品/素材、硬/软单元、两类变更传播；
3. 新写 `DETSH.PREDEFINED.md`：17 类预定义资料、Schema、解析器、MCU→MGU 映射、依赖边、全局落盘；
4. 新写 `DETSH.ARCHITECTURE.md` v4 提案：7 模块（GC/MS/PS/IX/AD/RT/CM），保留契约/组合器语义；
5. 把旧规范、旧提案、旧模块文档、旧 NOTES 全部移入 `_legacy/`；
6. 新写 `DETSH.PENDENS.md`：只保留 P-01–P-09 这 9 个顶层问题。

**当前文档集**：README / GLOSSARY / ARCHITECTURE / PREDEFINED / DECISIONS / PENDENS / NOTES。

**没有做的事**：没有实现解析器；没有开始模块代码；没有把当前文档自举；没有删除任何旧文档（都在 `_legacy/`）。

---

## N-015 · 下一轮焦点

按依赖顺序：

1. 先裁决 P-01/P-02/P-03（蓝图变更时的 MGU 迁移、蓝图域判定、三张图权威）；
2. 再裁决 P-04/P-05（硬/软单元、预定义清单）；
3. 然后 P-06/P-07/P-08（落盘、漏报边界、信箱）；
4. 最后 P-06/P-07/P-08/P-09（模块边界、MVP 验收、a/b 判定、契约兑现）。

**原则**：在 P-01～P-03 关闭前，不写蓝图变更实现；在 P-04/P-05 关闭前，不定解析器接口。
