import * as vscode from 'vscode';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { parseGlossary } from './glossary/parser';
import type { GlossaryModel } from './glossary/types';
import { getWebviewHtml } from './webview/html';

const REFRESH_DEBOUNCE_MS = 180;
const VIEW_TYPE = 'detshGlossary.preview';

function parseDocument(document: vscode.TextDocument, revision: number): GlossaryModel {
  return parseGlossary(document.getText(), {
    uri: document.uri.toString(),
    fileName: path.basename(document.fileName || 'glossary.md'),
    revision,
  });
}

export class GlossaryPanelManager implements vscode.Disposable {
  private readonly panels = new Map<string, GlossaryPanel>();

  constructor(private readonly context: vscode.ExtensionContext) {}

  async openPreview(): Promise<void> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showWarningMessage('请先打开一个 Markdown 术语表文件，再运行“打开术语表可视化”。');
      return;
    }

    const document = editor.document;
    const isMarkdown =
      document.languageId === 'markdown' || document.fileName.toLowerCase().endsWith('.md');
    if (!isMarkdown) {
      void vscode.window.showWarningMessage('当前文件不是 Markdown。术语表可视化只解析 Markdown 术语表。');
      return;
    }

    const key = document.uri.toString();
    const existing = this.panels.get(key);
    if (existing) {
      existing.reveal();
      return;
    }

    const model = parseDocument(document, 0);
    if (model.stats.terms === 0) {
      void vscode.window.showWarningMessage(
        '未在该文件中解析到术语声明。需要形如 “### *术语类型/* `术语全名` · English Name” 的三级标题。已打开可视化页面以便查看解析说明。',
      );
    }

    const panel = new GlossaryPanel(this.context, this, document, model, vscode.ViewColumn.Beside);
    this.panels.set(key, panel);
  }

  refreshActive(): void {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      void vscode.window.showInformationMessage('没有活动的 Markdown 编辑器可刷新。');
      return;
    }
    const panel = this.panels.get(editor.document.uri.toString());
    if (panel) {
      panel.refresh();
    } else {
      void this.openPreview();
    }
  }

  openInBeside(document: vscode.TextDocument): void {
    const key = document.uri.toString();
    const existing = this.panels.get(key);
    if (existing) {
      existing.reveal();
      return;
    }
    const model = parseDocument(document, 0);
    const panel = new GlossaryPanel(this.context, this, document, model, vscode.ViewColumn.Beside);
    this.panels.set(key, panel);
  }

  remove(key: string): void {
    this.panels.delete(key);
  }

  dispose(): void {
    for (const panel of [...this.panels.values()]) panel.dispose();
    this.panels.clear();
  }
}

export class GlossaryPanel implements vscode.Disposable {
  private readonly panel: vscode.WebviewPanel;
  private readonly disposables: vscode.Disposable[] = [];
  private model: GlossaryModel;
  private revision = 0;
  private refreshTimer: ReturnType<typeof setTimeout> | undefined;
  private lastParsedVersion = -1;
  private disposed = false;

  constructor(
    context: vscode.ExtensionContext,
    private readonly manager: GlossaryPanelManager,
    private document: vscode.TextDocument,
    initialModel: GlossaryModel,
    column: vscode.ViewColumn,
  ) {
    this.model = initialModel;
    this.lastParsedVersion = document.version;

    const mediaRoot = vscode.Uri.joinPath(context.extensionUri, 'media');
    this.panel = vscode.window.createWebviewPanel(
      VIEW_TYPE,
      `${path.basename(document.fileName || '术语表')} · 术语表`,
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [mediaRoot],
      },
    );
    this.panel.iconPath = vscode.Uri.joinPath(mediaRoot, 'icon.png');
    this.panel.webview.options = {
      enableScripts: true,
      localResourceRoots: [mediaRoot],
    };
    const html = this.html(context, mediaRoot);

    this.disposables.push(
      this.panel.onDidDispose(() => this.dispose()),
      this.panel.webview.onDidReceiveMessage(message => void this.onMessage(message)),
      vscode.workspace.onDidChangeTextDocument(event => {
        if (event.document.uri.toString() === this.document.uri.toString()) {
          if (this.document !== event.document) this.lastParsedVersion = -1;
          this.document = event.document;
          this.scheduleRefresh();
        }
      }),
      vscode.workspace.onDidSaveTextDocument(saved => {
        if (saved.uri.toString() === this.document.uri.toString()) {
          if (this.document !== saved) this.lastParsedVersion = -1;
          this.document = saved;
          this.refresh();
        }
      }),
    );

    // Register the message listener before loading the webview so the initial
    // `ready` message cannot race the handler.
    this.panel.webview.html = html;
  }

  private html(context: vscode.ExtensionContext, mediaRoot: vscode.Uri): string {
    const nonce = randomBytes(16).toString('hex');
    const webview = this.panel.webview;
    return getWebviewHtml({
      title: `${path.basename(this.document.fileName || '术语表')} · 术语表可视化`,
      scriptUri: webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'main.js')).toString(),
      styleUri: webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, 'main.css')).toString(),
      cspSource: webview.cspSource,
      nonce,
    });
  }

  reveal(): void {
    this.panel.reveal(this.panel.viewColumn, false);
  }

  refresh(): void {
    if (this.disposed) return;
    this.revision += 1;
    try {
      const next = parseDocument(this.document, this.revision);
      this.lastParsedVersion = this.document.version;
      this.model = next;
      void this.panel.webview.postMessage({ type: 'model', model: next });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      void this.panel.webview.postMessage({ type: 'error', message });
    }
  }

  private scheduleRefresh(): void {
    if (this.disposed) return;
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = undefined;
      if (this.document.version !== this.lastParsedVersion) this.refresh();
    }, REFRESH_DEBOUNCE_MS);
  }

  private async onMessage(message: unknown): Promise<void> {
    if (!message || typeof message !== 'object') return;
    const data = message as Record<string, unknown>;

    switch (data.type) {
      case 'ready':
        if (this.document.version !== this.lastParsedVersion) {
          this.refresh();
        } else {
          void this.panel.webview.postMessage({ type: 'model', model: this.model });
        }
        break;

      case 'refresh':
        this.refresh();
        break;

      case 'reveal': {
        const line =
          typeof data.line === 'number'
            ? data.line
            : typeof data.termId === 'string'
              ? this.model.terms.find(term => term.id === data.termId)?.zeroBasedLine
              : undefined;
        if (typeof line === 'number') await this.revealLine(line);
        break;
      }

      case 'open-link': {
        if (typeof data.href === 'string') await this.openLink(data.href);
        break;
      }

      case 'copy': {
        if (typeof data.text === 'string') {
          await vscode.env.clipboard.writeText(data.text);
        }
        break;
      }

      default:
        break;
    }
  }

  private async revealLine(zeroBasedLine: number): Promise<void> {
    const document =
      vscode.workspace.textDocuments.find(
        candidate => candidate.uri.toString() === this.document.uri.toString(),
      ) ?? this.document;
    this.document = document;
    const line = Math.max(0, Math.min(zeroBasedLine, Math.max(0, document.lineCount - 1)));
    const range = new vscode.Range(line, 0, line, 0);
    const visible = vscode.window.visibleTextEditors.find(
      editor => editor.document.uri.toString() === document.uri.toString(),
    );
    const editor = await vscode.window.showTextDocument(document, {
      viewColumn: visible?.viewColumn ?? vscode.ViewColumn.One,
      selection: range,
      preserveFocus: false,
    });
    editor.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  }

  private async openLink(href: string): Promise<void> {
    try {
      const uri = vscode.Uri.parse(href, true);
      if (uri.scheme === 'http' || uri.scheme === 'https' || uri.scheme === 'mailto') {
        await vscode.env.openExternal(uri);
      }
    } catch {
      // Ignore malformed links from user content.
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    for (const disposable of this.disposables.splice(0)) disposable.dispose();
    this.manager.remove(this.document.uri.toString());
    this.panel.dispose();
  }
}
