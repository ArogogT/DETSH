const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');
const fs = require('node:fs');

const root = process.cwd();
const glossaryPath = path.resolve(root, '../DETSH.GLOSSARY.md');
const source = fs.readFileSync(glossaryPath, 'utf8');

async function main() {

class Disposable {
  constructor(fn) {
    this.fn = fn;
  }
  dispose() {
    this.fn?.();
  }
}

class EventEmitter {
  constructor() {
    this.listeners = [];
    this.event = listener => {
      this.listeners.push(listener);
      return new Disposable(() => {
        this.listeners = this.listeners.filter(item => item !== listener);
      });
    };
  }
  fire(value) {
    for (const listener of [...this.listeners]) listener(value);
  }
}

class Uri {
  constructor(fsPath, scheme = 'file') {
    this.fsPath = fsPath;
    this.scheme = scheme;
    this.path = fsPath.replace(/\\/g, '/');
  }
  static file(fsPath) {
    return new Uri(fsPath);
  }
  static joinPath(base, ...parts) {
    return new Uri(path.join(base.fsPath, ...parts));
  }
  static parse(value) {
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1] ?? 'file';
    return new Uri(value, scheme);
  }
  toString() {
    return this.scheme === 'file' ? `file:///${this.path.replace(/^\//, '')}` : this.path;
  }
}

class Range {
  constructor(startLine, startChar, endLine, endChar) {
    this.start = { line: startLine, character: startChar };
    this.end = { line: endLine, character: endChar };
  }
}

const commands = new Map();
const messages = [];
let activeEditor;
let panel;
let disposedCount = 0;
const changeEmitter = new EventEmitter();
const saveEmitter = new EventEmitter();
const receivedMessageEmitter = new EventEmitter();
const panelDisposeEmitter = new EventEmitter();

const document = {
  uri: Uri.file(glossaryPath),
  fileName: glossaryPath,
  languageId: 'markdown',
  version: 3,
  lineCount: source.split('\n').length,
  getText: () => source,
};

const editor = {
  document,
  viewColumn: 1,
  revealRange() {},
};

activeEditor = editor;

const webview = {
  html: '',
  options: {},
  cspSource: 'vscode-resource:',
  asWebviewUri: uri => uri,
  onDidReceiveMessage: receivedMessageEmitter.event,
  postMessage: async message => {
    messages.push(message);
    return true;
  },
};

panel = {
  viewColumn: 1,
  webview,
  iconPath: undefined,
  onDidDispose: panelDisposeEmitter.event,
  reveal() {},
  dispose() {
    disposedCount += 1;
    panelDisposeEmitter.fire();
  },
};

const vscode = {
  Uri,
  Range,
  ViewColumn: { One: 1, Beside: -2 },
  TextEditorRevealType: { InCenterIfOutsideViewport: 2 },
  window: {
    get activeTextEditor() {
      return activeEditor;
    },
    visibleTextEditors: [editor],
    createWebviewPanel: () => panel,
    showTextDocument: async () => editor,
    showWarningMessage: async () => undefined,
    showInformationMessage: async () => undefined,
  },
  workspace: {
    textDocuments: [document],
    onDidChangeTextDocument: changeEmitter.event,
    onDidSaveTextDocument: saveEmitter.event,
  },
  commands: {
    registerCommand(id, handler) {
      commands.set(id, handler);
      return new Disposable(() => commands.delete(id));
    },
  },
  env: {
    clipboard: { writeText: async () => undefined },
    openExternal: async () => true,
  },
};

const originalLoad = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (request === 'vscode') return vscode;
  return originalLoad.call(this, request, parent, isMain);
};

try {
  const extension = require(path.resolve(root, 'dist/extension.js'));
  const context = {
    extensionUri: Uri.file(root),
    subscriptions: [],
  };
  extension.activate(context);
  assert.ok(commands.has('detshGlossary.openPreview'), 'command registered');
  assert.ok(commands.has('detshGlossary.refresh'), 'refresh command registered');

  commands.get('detshGlossary.openPreview')();
  assert.ok(webview.html.includes('main.js'), 'webview html references main.js');
  assert.ok(webview.html.includes('main.css'), 'webview html references main.css');
  assert.ok(webview.html.includes('Content-Security-Policy'), 'CSP present');
  assert.ok(webview.html.includes('nonce-'), 'nonce present');
  assert.ok(panel.iconPath, 'panel icon set');

  receivedMessageEmitter.fire({ type: 'ready' });
  const modelMessage = messages.find(message => message.type === 'model');
  assert.ok(modelMessage, 'model message sent');
  assert.equal(modelMessage.model.terms.length, 117);
  assert.equal(modelMessage.model.stats.references, 93);

  receivedMessageEmitter.fire({ type: 'reveal', termId: modelMessage.model.terms[0].id });
  receivedMessageEmitter.fire({ type: 'copy', text: 'hello' });
  receivedMessageEmitter.fire({ type: 'open-link', href: 'https://example.com/' });
  receivedMessageEmitter.fire({ type: 'refresh' });
  assert.ok(messages.some(message => message.type === 'model' && message.model.revision > 0));

  // Simulate an edit and a save; both should refresh the model.
  const before = messages.length;
  document.version += 1;
  changeEmitter.fire({ document });
  await new Promise(resolve => setTimeout(resolve, 260));
  assert.ok(messages.length > before, 'debounced document change refreshed the model');
  saveEmitter.fire(document);
  assert.ok(messages.length > before, 'save refreshed the model');

  context.subscriptions.forEach(subscription => subscription.dispose?.());
  assert.ok(disposedCount > 0, 'panel disposed');
  console.log('EXTENSION SMOKE OK', {
    terms: modelMessage.model.terms.length,
    messages: messages.length,
    disposed: disposedCount,
  });
} finally {
  Module._load = originalLoad;
}
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
