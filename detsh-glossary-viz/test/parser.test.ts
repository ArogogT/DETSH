import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseGlossary } from '../src/glossary/parser';

function fixture(markdown: string) {
  return parseGlossary(markdown, { fileName: 'fixture.md', uri: 'file:///fixture.md' });
}

function findTerm(model: ReturnType<typeof parseGlossary>, fullName: string) {
  return model.terms.find(term => term.fullName === fullName);
}

test('解析真实的 DETSH 术语表', () => {
  const source = readFileSync(path.resolve(process.cwd(), '../DETSH.GLOSSARY.md'), 'utf8');
  const model = parseGlossary(source, {
    fileName: 'DETSH.GLOSSARY.md',
    uri: 'file:///DETSH.GLOSSARY.md',
  });

  console.log('actual stats', model.stats);
  assert.equal(model.title, 'DETSH 术语表');
  assert.equal(model.terms.length, 117);
  assert.equal(model.sections.length, 18);
  assert.equal(model.stats.ignoredHeadings, 6);
  assert.equal(model.stats.missingSeparators, 11);
  assert.equal(model.stats.ambiguousReferences, 0);

  const contracts = findTerm(model, '实现优先级::DDD生态位::通用契约');
  assert.ok(contracts);
  assert.equal(contracts.type, '概念定义');
  assert.equal(contracts.englishName, 'Contracts');
  assert.equal(contracts.shortName, '通用契约');
  assert.equal(contracts.sectionTitle, '2 划分过程');
  assert.equal(contracts.headingLine, 399);
  assert.ok(contracts.contentHtml.length > 100);

  const priority = findTerm(model, '实现优先级');
  assert.ok(priority);
  assert.deepEqual(
    priority.outRefs.map(ref => model.terms.find(term => term.id === ref.termId)?.fullName).sort(),
    ['实现优先级::DDD生态位::组合根', '实现优先级::DDD生态位::通用契约'].sort(),
  );

  const governance = findTerm(model, '治理');
  assert.ok(governance);
  assert.ok(governance.outRefs.some(ref => ref.termId === findTerm(model, '性质传播')?.id));

  const propagation = findTerm(model, '性质传播');
  assert.ok(propagation);
  const incomingNames = propagation.inRefs
    .map(ref => model.terms.find(term => term.id === ref.termId)?.fullName)
    .filter(Boolean);
  assert.ok(incomingNames.includes('治理'));

  const noEnglish = findTerm(model, '变更执行人');
  assert.ok(noEnglish);
  assert.equal(noEnglish.englishName, undefined);

  const legacyTerms = [
    '蓝图变更传播',
    '边界契约',
    'a 类变更',
    'b 类变更',
    '蓝图变更操作',
    '非蓝图变更传播',
    '三张图',
    '蓝图域',
    '活依赖',
    '依赖边',
    '依赖邻接表',
    '负责人信箱',
    '啸叫',
    '静默丢弃',
  ];
  for (const name of legacyTerms) {
    assert.ok(findTerm(model, name), `missing legacy term ${name}`);
  }

  const blueprint = findTerm(model, '蓝图变更传播');
  assert.ok(blueprint);
  assert.ok(!blueprint.contentMarkdown.includes('### *资料治理/*'));
  assert.ok(blueprint.contentMarkdown.includes('冻结终止'));

  const duplicate = model.terms.filter(term => term.fullName === '变更传播');
  assert.equal(duplicate.length, 2);
  assert.equal(duplicate[0].sameNameIds.length, 2);
  assert.equal(duplicate[1].sameNameIds.length, 2);
  assert.ok(model.warnings.some(warning => warning.kind === 'duplicate-name'));

  const separatorWarning = model.warnings.find(warning => warning.kind === 'missing-separator');
  assert.ok(separatorWarning);
  assert.equal(separatorWarning.lines?.length, 11);

  const ignoredWarning = model.warnings.find(warning => warning.kind === 'ignored-heading');
  assert.ok(ignoredWarning);
  assert.equal(ignoredWarning.lines?.length, 6);
});

test('术语声明头、别名与英文名', () => {
  const model = fixture(`# 表

## 章

### *概念定义/* \`体系::甲\` （\`A\`,\`甲甲\`） · Alpha Name

正文。

---

### *概念定义/* \`乙\` · Beta Name

引用 \`A\`。

---

### *概念定义/* \`丙\` · Gamma Name

引用 \`甲\`。
`);
  assert.equal(model.terms.length, 3);
  const jia = findTerm(model, '体系::甲');
  assert.ok(jia);
  assert.equal(jia.shortName, '甲');
  assert.deepEqual(jia.aliases, ['A', '甲甲']);
  assert.equal(jia.englishName, 'Alpha Name');
  assert.deepEqual(jia.identifiers, ['体系::甲', '甲', 'A', '甲甲']);

  const yi = findTerm(model, '乙');
  assert.ok(yi);
  assert.equal(yi.outRefs.length, 1);
  assert.equal(yi.outRefs[0].via[0], 'A');

  const bing = findTerm(model, '丙');
  assert.ok(bing);
  assert.equal(bing.outRefs.length, 1);
  assert.equal(bing.outRefs[0].termId, jia.id);
});

test('无 · 的英文名兼容', () => {
  const model = fixture(`# 表

### *概念定义/* \`传播\` Propagation of Nature

正文。
`);
  const term = findTerm(model, '传播');
  assert.ok(term);
  assert.equal(term.englishName, 'Propagation of Nature');
});

test('只有内嵌代码算依赖，代码块与行内非术语代码被静默忽略', () => {
  const model = fixture(`# 表

## 章

### *概念定义/* \`甲\` · Alpha

引用 \`乙\`。

\`\`\`text
\`乙\`
\`\`\`

其他代码 \`不是术语\`。

---

### *概念定义/* \`乙\` · Beta

正文。
`);
  const alpha = findTerm(model, '甲');
  assert.ok(alpha);
  assert.equal(alpha.outRefs.length, 1);
  assert.equal(alpha.outRefs[0].count, 1);
  assert.equal(model.stats.unresolvedCodeSpans, 1);
});

test('自我引用被忽略', () => {
  const model = fixture(`# 表

### *概念定义/* \`甲\` · Alpha

引用 \`甲\` 与 \`甲\`。

---
`);
  const alpha = findTerm(model, '甲');
  assert.ok(alpha);
  assert.equal(alpha.outRefs.length, 0);
  assert.equal(model.stats.selfReferences, 2);
});

test('名称不唯一时引用被忽略', () => {
  const model = fixture(`# 表

## 章

### *概念定义/* \`重复\` · One

正文。

---

### *概念定义/* \`重复\` · Two

正文。

---

### *概念定义/* \`引用者\` · Referrer

引用 \`重复\`。

---
`);
  assert.equal(model.terms.filter(term => term.fullName === '重复').length, 2);
  const referrer = findTerm(model, '引用者');
  assert.ok(referrer);
  assert.equal(referrer.outRefs.length, 0);
  assert.equal(model.stats.ambiguousReferences, 1);
  assert.ok(model.warnings.some(warning => warning.kind === 'duplicate-name'));
});

test('兼容缺少 --- 分隔线的连续术语标题', () => {
  const model = fixture(`# 表

## 章

### *概念定义/* \`甲\` · Alpha

甲的内容。

### *概念定义/* \`乙\` · Beta

乙的内容。

---
`);
  assert.equal(model.terms.length, 2);
  const alpha = findTerm(model, '甲');
  const beta = findTerm(model, '乙');
  assert.ok(alpha && beta);
  assert.equal(alpha.contentMarkdown, '甲的内容。');
  assert.equal(beta.contentMarkdown, '乙的内容。');
  assert.equal(model.stats.missingSeparators, 1);
  assert.ok(model.warnings.some(warning => warning.kind === 'missing-separator'));
});

test('忽略缺少内嵌代码名称的三级标题', () => {
  const model = fixture(`# 表

## 章

### *机制/弃用* · Deprecation

这段不是术语。

### *概念定义/* \`甲\` · Alpha

正文。

---
`);
  assert.equal(model.terms.length, 1);
  assert.equal(model.stats.ignoredHeadings, 1);
});

test('忽略 YAML frontmatter', () => {
  const model = fixture(`---
artifact: X
kind: glossary
---

# 表

### *概念定义/* \`甲\` · Alpha

正文。

---
`);
  assert.equal(model.title, '表');
  assert.equal(model.terms.length, 1);
  assert.equal(model.terms[0].headingLine, 8);
});

test('多名称标题会生成多个术语声明', () => {
  const model = fixture(`# 表

## 章

### *资料治理/* \`甲\` / \`乙\` · Alpha / Beta

两者共用的正文，引用 \`丙\`。

---

### *概念定义/* \`丙\` · Gamma

正文。
`);
  assert.equal(model.terms.length, 3);
  const alpha = findTerm(model, '甲');
  const beta = findTerm(model, '乙');
  const gamma = findTerm(model, '丙');
  assert.ok(alpha && beta && gamma);
  assert.equal(alpha.englishName, 'Alpha / Beta');
  assert.equal(beta.englishName, 'Alpha / Beta');
  assert.equal(alpha.outRefs[0].termId, gamma.id);
  assert.equal(beta.outRefs[0].termId, gamma.id);
});

test('未分节术语归入合成章节', () => {
  const model = fixture(`# 表

### *概念定义/* \`甲\` · Alpha

正文。
`);
  assert.equal(model.sections.length, 1);
  assert.equal(model.sections[0].title, '（未分节）');
  assert.equal(model.sections[0].termIds.length, 1);
});

test('详细内容中的已解析引用渲染为可点击链接，原始 HTML 被禁用', () => {
  const model = fixture(`# 表

## 章

### *概念定义/* \`甲\` · Alpha

引用 \`乙\`，不引用 \`未知\`。

<script>alert(1)</script>

| 列 | 值 |
| - | - |
| A | B |

---

### *概念定义/* \`乙\` · Beta

正文。
`);
  const alpha = findTerm(model, '甲');
  assert.ok(alpha);
  assert.ok(alpha.contentHtml.includes('class="md-term-link"'));
  assert.ok(alpha.contentHtml.includes(`data-term-id="${findTerm(model, '乙')?.id}"`));
  assert.ok(!alpha.contentHtml.includes('<script>'));
  assert.ok(alpha.contentHtml.includes('&lt;script&gt;'));
  assert.ok(alpha.contentHtml.includes('<table>'));
  assert.ok(!alpha.contentHtml.includes('未知</code></a>'));
});

