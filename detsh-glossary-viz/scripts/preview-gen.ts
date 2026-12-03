import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseGlossary } from '../src/glossary/parser';
import { getWebviewHtml } from '../src/webview/html';

const root = process.cwd();
const sourcePath = process.argv[2] ?? path.resolve(root, '../DETSH.GLOSSARY.md');
const detailName = process.argv[3] ?? '资料成熟度分类';
const outDir = path.resolve(root, 'preview');
mkdirSync(outDir, { recursive: true });

const model = parseGlossary(readFileSync(sourcePath, 'utf8'), {
  fileName: path.basename(sourcePath),
  uri: sourcePath,
});
writeFileSync(path.join(outDir, 'model.json'), JSON.stringify(model, null, 2), 'utf8');

const detailTerm = model.terms.find(term => term.fullName === detailName);
if (!detailTerm) {
  console.warn(`Detail term not found: ${detailName}`);
}

function html(termId?: string): string {
  return getWebviewHtml({
    title: `${model.title} · 预览`,
    scriptUri: '../media/main.js',
    styleUri: '../media/main.css',
    bodyClass: 'vscode-dark',
    previewData: { model, termId },
  });
}

writeFileSync(path.join(outDir, 'overview.html'), html(), 'utf8');
writeFileSync(path.join(outDir, 'detail.html'), html(detailTerm?.id), 'utf8');
console.log(`Wrote preview/overview.html and preview/detail.html (${detailTerm?.fullName ?? 'no detail term'}).`);
console.log(model.stats);
