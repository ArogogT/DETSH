import type { HtmlOptions } from '../glossary/types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function serializePreviewData(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Webview 的静态外壳。扩展与浏览器预览工具共用同一份 HTML，
 * 保证截图验收看到的就是实际界面。
 */
export function getWebviewHtml(options: HtmlOptions): string {
  const nonceAttr = options.nonce ? ` nonce="${escapeHtml(options.nonce)}"` : '';
  const csp = options.cspSource
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${escapeHtml(
        options.cspSource,
      )} data: https:; style-src ${escapeHtml(
        options.cspSource,
      )} 'unsafe-inline'; script-src 'nonce-${escapeHtml(
        options.nonce ?? '',
      )}'; font-src ${escapeHtml(options.cspSource)};">`
    : '';
  const previewScript =
    options.previewData !== undefined
      ? `<script>window.__GLOSSARY_PREVIEW__ = ${serializePreviewData(options.previewData)};</script>`
      : '';
  const bodyClass = options.bodyClass ? ` class="${escapeHtml(options.bodyClass)}"` : '';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${csp}
<title>${escapeHtml(options.title)}</title>
<link rel="stylesheet" href="${escapeHtml(options.styleUri)}">
</head>
<body${bodyClass}>
<div id="app" data-view="loading">
  <div id="loading" class="loading">
    <div class="loading-mark" aria-hidden="true"><span></span><span></span><span></span></div>
    <p>正在解析术语表…</p>
  </div>

  <div id="error-view" class="state-card" hidden>
    <div class="state-icon">!</div>
    <h2>无法解析这个术语表</h2>
    <p id="error-message"></p>
    <button id="error-retry" class="btn btn-primary" type="button">重新解析</button>
  </div>

  <header id="topbar" hidden>
    <div class="brand">
      <div class="logo-mark" aria-hidden="true"><span class="logo-root"></span><span class="logo-branch"></span></div>
      <div class="brand-text">
        <h1 id="doc-title"></h1>
        <p id="doc-subtitle"></p>
      </div>
    </div>
    <div class="topbar-right">
      <button id="warnings-btn" class="warn-btn" type="button" hidden></button>
      <div class="stat-group" aria-label="统计">
        <span class="stat"><b id="stat-terms">0</b><em>术语</em></span>
        <span class="stat-sep"></span>
        <span class="stat"><b id="stat-refs">0</b><em>引用</em></span>
        <span class="stat-sep"></span>
        <span class="stat"><b id="stat-sections">0</b><em>章节</em></span>
      </div>
      <div class="toolbar-actions">
        <button id="fit-btn" class="btn btn-icon" type="button" title="适应窗口（0）">适应</button>
        <div class="zoom-group">
          <button id="zoom-out" class="btn btn-icon" type="button" title="缩小（-）">−</button>
          <span id="zoom-level" class="zoom-level">100%</span>
          <button id="zoom-in" class="btn btn-icon" type="button" title="放大（+）">+</button>
        </div>
      </div>
    </div>
  </header>

  <main id="overview-view" hidden>
    <div id="viewport" class="viewport" tabindex="0" aria-label="术语树总览">
      <div id="world" class="world">
        <svg id="edges" class="edges" aria-hidden="true"></svg>
        <div id="nodes" class="nodes"></div>
      </div>
      <div class="preview-badge" aria-hidden="true"><span></span>仅预览</div>
      <div id="canvas-hint" class="canvas-hint">
        <kbd>空格</kbd><span>按住拖动</span><i></i><kbd>滚轮</kbd><span>缩放</span><i></i><span>点击术语查看细节</span>
      </div>
    </div>
    <footer class="hintbar">
      <span class="hintbar-dot"></span>
      <span>总览仅展示简称</span>
      <span class="hintbar-sep"></span>
      <span>引用关系与详细内容在术语细节中查看</span>
    </footer>
  </main>

  <section id="detail-view" class="detail-view" hidden></section>

  <div id="empty-view" class="state-card" hidden>
    <div class="state-icon">∅</div>
    <h2>没有找到术语声明</h2>
    <p>术语声明需要是一个三级标题，并且名称使用内嵌代码：</p>
    <pre class="sample">### *概念定义/* \`术语全名\` · English Name</pre>
    <p class="muted">如果文件里已有这样的标题，请确认术语声明以 <code>---</code> 或下一个标题结束。</p>
  </div>

  <div id="warnings-popover" class="warnings-popover" hidden></div>
</div>
${previewScript}
<script${nonceAttr} src="${escapeHtml(options.scriptUri)}"></script>
</body>
</html>`;
}
