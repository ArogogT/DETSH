import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const root = process.cwd();
const overviewUrl = pathToFileURL(path.resolve(root, 'preview/overview.html')).href;

const browser = await chromium.launch({ executablePath: edge, headless: true });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('console', message => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', error => errors.push(String(error)));

await page.goto(overviewUrl, { waitUntil: 'load' });
await page.waitForSelector('.section-card .tree-row', { timeout: 5000 });
await page.waitForTimeout(250);

const overview = await page.evaluate(() => {
  const rows = [...document.querySelectorAll('.tree-row')];
  const truncated = rows.filter(row => {
    const label = row.querySelector('.row-label');
    return label instanceof HTMLElement && label.scrollWidth > label.clientWidth + 1;
  });
  const world = document.getElementById('world');
  const cards = [...document.querySelectorAll('.section-card')].map(card => {
    const cardRows = [...card.querySelectorAll('.tree-row')];
    const last = cardRows[cardRows.length - 1];
    return {
      title: card.querySelector('.section-name')?.textContent,
      width: card.getBoundingClientRect().width,
      height: card.getBoundingClientRect().height,
      rows: cardRows.length,
      clipped:
        !!last &&
        last.getBoundingClientRect().bottom > card.getBoundingClientRect().bottom + 1,
    };
  });
  return {
    view: document.getElementById('app')?.getAttribute('data-view'),
    title: document.getElementById('doc-title')?.textContent,
    stats: [...document.querySelectorAll('.stat b')].map(node => node.textContent),
    sectionCards: document.querySelectorAll('.section-card').length,
    rows: rows.length,
    emptyChips: document.querySelectorAll('.empty-chip').length,
    truncated: truncated.length,
    truncatedLabels: truncated.slice(0, 15).map(row => row.querySelector('.row-label')?.textContent),
    cards,
    boardWidth: world?.style.width,
    boardHeight: world?.style.height,
    worldTransform: world?.style.transform,
    zoom: document.getElementById('zoom-level')?.textContent,
  };
});
console.log('OVERVIEW', JSON.stringify(overview, null, 2));
assert.equal(overview.view, 'overview');
assert.deepEqual(overview.stats, ['117', '93', '18']);
assert.equal(overview.sectionCards, 7);
assert.equal(overview.rows, 117);
assert.equal(overview.emptyChips, 11);
assert.equal(overview.truncated, 0);
assert.ok(overview.cards.every(card => !card.clipped));
await page.screenshot({ path: 'preview/ui-overview.png' });

// Collapse / expand a whole section.
const firstSection = page.locator('.section-card').filter({
  has: page.locator('.section-name', { hasText: '1 基础概念' }),
});
await firstSection.locator('.section-header').click();
await page.waitForTimeout(120);
assert.equal(await page.locator('.tree-row').count(), 105);
// Simulate a document edit: the collapsed state and view must survive the new model.
await page.evaluate(() => {
  const model = structuredClone(window.__GLOSSARY_PREVIEW__.model);
  model.revision += 1;
  window.__GLOSSARY_DEBUG__.applyModel(model);
});
await page.waitForTimeout(120);
assert.equal(await page.locator('#app').getAttribute('data-view'), 'overview');
assert.equal(await page.locator('.tree-row').count(), 105);
await firstSection.locator('.section-header').click();
await page.waitForTimeout(120);
assert.equal(await page.locator('.tree-row').count(), 117);
console.log('COLLAPSE ok');

// Warnings popover.
await page.locator('#warnings-btn').click();
await page.waitForSelector('#warnings-popover:not([hidden])');
const warningCount = await page.locator('.warning-item').count();
assert.equal(warningCount, 3);
await page.screenshot({ path: 'preview/ui-warnings.png' });
await page.mouse.click(800, 980);
await page.waitForTimeout(80);
assert.equal(await page.locator('#warnings-popover').isHidden(), true);
console.log('WARNINGS ok', warningCount);

// Open a term with both outgoing and incoming references.
const productTerm = page.locator('.tree-row').filter({
  has: page.locator('.row-label', { hasText: /^资料成熟度分类$/ }),
});
await productTerm.click();
await page.waitForSelector('#detail-view:not([hidden])');
const detail = await page.evaluate(() => ({
  view: document.getElementById('app')?.getAttribute('data-view'),
  title: document.querySelector('.term-title')?.textContent,
  fullName: document.querySelector('.fullname-code')?.textContent,
  type: document.querySelector('.type-badge')?.textContent,
  refs: [...document.querySelectorAll('.refs-card')].map(card => ({
    title: card.querySelector('.section-title')?.textContent,
    count: card.querySelectorAll('.ref-item').length,
  })),
  contentLength: document.querySelector('.markdown-body')?.textContent?.length ?? 0,
  contentLinks: document.querySelectorAll('.markdown-body a.md-term-link').length,
}));
console.log('DETAIL', JSON.stringify(detail, null, 2));
assert.equal(detail.view, 'detail');
assert.equal(detail.title, '资料成熟度分类');
assert.equal(detail.fullName, '资料成熟度分类');
assert.deepEqual(detail.refs, [
  { title: '引用', count: 4 },
  { title: '被引', count: 4 },
]);
assert.ok(detail.contentLength > 500);
assert.ok(detail.contentLinks > 0);
await page.screenshot({ path: 'preview/ui-detail.png' });

// A live model refresh must keep the selected term open.
await page.evaluate(() => {
  const model = structuredClone(window.__GLOSSARY_PREVIEW__.model);
  model.revision += 2;
  window.__GLOSSARY_DEBUG__.applyModel(model);
});
await page.waitForTimeout(120);
assert.equal(await page.locator('#app').getAttribute('data-view'), 'detail');
assert.equal(await page.locator('.fullname-code').textContent(), detail.fullName);
console.log('DETAIL REFRESH ok');

// Inline reference inside rendered Markdown.
const beforeLink = detail.fullName;
await page.locator('.markdown-body a.md-term-link').first().click();
const afterLink = await page.locator('.fullname-code').textContent();
assert.notEqual(afterLink, beforeLink);
assert.equal(await page.locator('#app').getAttribute('data-view'), 'detail');
console.log('CONTENT LINK ok', beforeLink, '->', afterLink);

// Back goes to the previously shown term, then to overview.
await page.locator('.detail-back').click();
assert.equal(await page.locator('.fullname-code').textContent(), beforeLink);
await page.locator('.detail-back').click();
await page.waitForSelector('#overview-view:not([hidden])');
assert.equal(await page.locator('#app').getAttribute('data-view'), 'overview');
console.log('HISTORY ok');

// Duplicate declaration notice and switch.
const sectionFive = page.locator('.section-card').filter({
  has: page.locator('.section-name', { hasText: '5 变更传播' }),
});
await sectionFive
  .locator('.tree-row')
  .filter({ has: page.locator('.row-label', { hasText: /^变更传播$/ }) })
  .click();
await page.waitForSelector('.duplicate-notice');
assert.equal(await page.locator('.duplicate-switches .mini-btn').count(), 1);
const firstLine = await page.locator('.line-btn').textContent();
await page.screenshot({ path: 'preview/ui-duplicate.png' });
await page.locator('.duplicate-switches .mini-btn').click();
const secondLine = await page.locator('.line-btn').textContent();
assert.notEqual(firstLine, secondLine);
assert.equal(await page.locator('.duplicate-notice').count(), 1);
console.log('DUPLICATE ok', firstLine, '->', secondLine);
await page.locator('.detail-overview').click();
await page.waitForSelector('#overview-view:not([hidden])');

// Space-drag pan.
const viewport = page.locator('#viewport');
const box = await viewport.boundingBox();
if (!box) throw new Error('no viewport box');
const beforePan = await page.locator('#world').evaluate(node => node.style.transform);
await page.keyboard.down('Space');
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 60, { steps: 6 });
await page.mouse.up();
await page.keyboard.up('Space');
const panTransform = await page.locator('#world').evaluate(node => node.style.transform);
assert.notEqual(panTransform, beforePan);
console.log('PAN ok', panTransform);

// Wheel zoom.
const zoomBefore = await page.locator('#zoom-level').textContent();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.wheel(0, -400);
await page.waitForTimeout(100);
const zoomAfter = await page.locator('#zoom-level').textContent();
assert.notEqual(zoomAfter, zoomBefore);
console.log('ZOOM ok', zoomBefore, '->', zoomAfter);

// Fit returns to a centering transform.
await page.locator('#fit-btn').click();
const fitTransform = await page.locator('#world').evaluate(node => node.style.transform);
assert.notEqual(fitTransform, panTransform);
console.log('FIT ok', fitTransform);

assert.deepEqual(errors, []);
console.log('CONSOLE ERRORS none');
await browser.close();
