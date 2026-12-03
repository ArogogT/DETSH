import type {
  GlossaryModel,
  GlossaryTerm,
  ParseWarning,
  TermReference,
} from '../glossary/types';

interface VsCodeApi {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

declare global {
  interface Window {
    __GLOSSARY_PREVIEW__?: {
      model: GlossaryModel;
      termId?: string;
    };
  }
}

type ViewMode = 'loading' | 'overview' | 'detail' | 'empty' | 'error';

type NodeKind = 'root' | 'section' | 'term' | 'group';

interface UiNode {
  key: string;
  label: string;
  kind: NodeKind;
  termIds: string[];
  children: UiNode[];
  parent?: UiNode;
  sectionId?: string;
  termCount?: number;
  meta?: string;
  collapsed: boolean;
}

interface RowLayout {
  node: UiNode;
  depth: number;
}

interface SectionColumn {
  node: UiNode;
  x: number;
  w: number;
  h: number;
  rows: RowLayout[];
}

interface EmptyColumn {
  x: number;
  w: number;
  h: number;
  nodes: UiNode[];
}

interface LayoutResult {
  root: UiNode;
  boardW: number;
  boardH: number;
  rootW: number;
  rootH: number;
  rootX: number;
  rootTop: number;
  columnsTop: number;
  busY: number;
  sections: SectionColumn[];
  empty?: EmptyColumn;
}

const PREVIEW = window.__GLOSSARY_PREVIEW__;
const VSCODE: VsCodeApi | null = PREVIEW ? null : acquireVsCodeApi();

const MIN_ZOOM = 0.035;
const MAX_ZOOM = 2.6;
const WORLD_PADDING = 30;
const BOARD_GAP = 18;
const EMPTY_GAP = 26;
const ROW_HEIGHT = 22;
const SECTION_HEADER_HEIGHT = 42;
const EMPTY_HEADER_HEIGHT = 40;
const EMPTY_ROW_HEIGHT = 28;
const INDENT_STEP = 16;
const ROW_BASE_INDENT = 10;
const ROOT_BUS_GAP = 20;
const ROOT_COLUMN_GAP = 16;

const TYPE_COLORS: Record<string, string> = {
  概念定义: '#a78bfa',
  结构化数据: '#38bdf8',
  业务实体: '#34d399',
  业务逻辑: '#fbbf24',
  规约: '#fb7185',
  资料治理: '#f472b6',
};

function mustGet<T extends Element = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as unknown as T;
}

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function span(className?: string, text?: string): HTMLSpanElement {
  return h('span', className, text);
}

function div(className?: string, text?: string): HTMLDivElement {
  return h('div', className, text);
}

function button(className: string, text?: string): HTMLButtonElement {
  const element = h('button', className, text);
  element.type = 'button';
  return element;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function typeColor(type: string): string {
  const known = TYPE_COLORS[type];
  if (known) return known;
  let hash = 0;
  for (let i = 0; i < type.length; i++) hash = (hash * 31 + type.charCodeAt(i)) >>> 0;
  return `hsl(${hash % 360} 65% 62%)`;
}

class GlossaryApp {
  private readonly app = mustGet('app');
  private readonly loading = mustGet('loading');
  private readonly errorView = mustGet('error-view');
  private readonly errorMessage = mustGet('error-message');
  private readonly errorRetry = mustGet<HTMLButtonElement>('error-retry');
  private readonly topbar = mustGet('topbar');
  private readonly docTitle = mustGet('doc-title');
  private readonly docSubtitle = mustGet('doc-subtitle');
  private readonly statTerms = mustGet('stat-terms');
  private readonly statRefs = mustGet('stat-refs');
  private readonly statSections = mustGet('stat-sections');
  private readonly warningsBtn = mustGet<HTMLButtonElement>('warnings-btn');
  private readonly warningsPopover = mustGet('warnings-popover');
  private readonly fitBtn = mustGet<HTMLButtonElement>('fit-btn');
  private readonly zoomIn = mustGet<HTMLButtonElement>('zoom-in');
  private readonly zoomOut = mustGet<HTMLButtonElement>('zoom-out');
  private readonly zoomLevel = mustGet('zoom-level');
  private readonly overviewView = mustGet('overview-view');
  private readonly viewport = mustGet('viewport');
  private readonly world = mustGet('world');
  private readonly edges = mustGet<SVGSVGElement>('edges');
  private readonly nodesEl = mustGet('nodes');
  private readonly detailView = mustGet('detail-view');
  private readonly emptyView = mustGet('empty-view');

  private model: GlossaryModel | null = null;
  private termById = new Map<string, GlossaryTerm>();
  private view: ViewMode = 'loading';
  private selectedTermId: string | null = null;
  private detailHistory: string[] = [];
  private warningsOpen = false;

  private root: UiNode | null = null;
  private layout: LayoutResult | null = null;
  private readonly collapsedKeys = new Set<string>();
  private readonly nodeByKey = new Map<string, UiNode>();
  private readonly nodeEls = new Map<string, HTMLElement>();

  private zoom = 1;
  private panX = 0;
  private panY = 0;
  private hasUserAdjusted = false;

  private spaceDown = false;
  private panning = false;
  private panPointerId = -1;
  private panStartClientX = 0;
  private panStartClientY = 0;
  private panStartX = 0;
  private panStartY = 0;
  private didPan = false;
  private suppressClick = false;

  private readonly canvas = document.createElement('canvas').getContext('2d');
  private readonly fontFamily =
    getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';

  constructor() {
    this.bindEvents();
    this.errorRetry.addEventListener('click', () => this.post({ type: 'refresh' }));

    if (PREVIEW) {
      this.applyModel(PREVIEW.model);
      if (PREVIEW.termId) this.openDetail(PREVIEW.termId, { push: false });
      (
        window as Window & {
          __GLOSSARY_DEBUG__?: { applyModel: (model: GlossaryModel) => void };
        }
      ).__GLOSSARY_DEBUG__ = {
        applyModel: model => this.applyModel(model),
      };
    } else {
      window.addEventListener('message', event => this.onMessage(event));
      this.post({ type: 'ready' });
    }
  }

  private post(message: unknown): void {
    VSCODE?.postMessage(message);
  }

  private onMessage(event: MessageEvent): void {
    const data = event.data as { type?: string; model?: GlossaryModel; message?: string } | undefined;
    if (!data) return;
    if (data.type === 'model' && data.model) {
      this.applyModel(data.model);
    } else if (data.type === 'error') {
      this.showError(data.message || '解析失败。');
    }
  }

  private bindEvents(): void {
    this.fitBtn.addEventListener('click', () => this.fitView());
    this.zoomIn.addEventListener('click', () =>
      this.zoomAtViewportCenter(1.25),
    );
    this.zoomOut.addEventListener('click', () =>
      this.zoomAtViewportCenter(1 / 1.25),
    );

    this.viewport.addEventListener(
      'wheel',
      event => {
        if (this.view !== 'overview') return;
        event.preventDefault();
        const rect = this.viewport.getBoundingClientRect();
        const factor = Math.exp(-event.deltaY * 0.0015);
        this.zoomAt(event.clientX - rect.left, event.clientY - rect.top, factor);
      },
      { passive: false },
    );

    this.viewport.addEventListener('pointerdown', event => this.onPointerDown(event));
    this.viewport.addEventListener('pointermove', event => this.onPointerMove(event));
    this.viewport.addEventListener('pointerup', event => this.onPointerUp(event));
    this.viewport.addEventListener('pointercancel', event => this.onPointerUp(event));
    this.viewport.addEventListener('dblclick', event => {
      if ((event.target as Element | null)?.closest('.node')) return;
      this.fitView();
    });

    document.addEventListener('keydown', event => this.onKeyDown(event));
    document.addEventListener('keyup', event => this.onKeyUp(event));
    window.addEventListener('blur', () => {
      this.spaceDown = false;
      this.viewport.classList.remove('space-ready');
      this.endPan();
    });

    this.warningsBtn.addEventListener('click', event => {
      event.stopPropagation();
      this.toggleWarnings();
    });
    document.addEventListener('click', event => {
      if (
        this.warningsOpen &&
        !this.warningsPopover.contains(event.target as Node) &&
        event.target !== this.warningsBtn
      ) {
        this.closeWarnings();
      }
    });

    this.detailView.addEventListener('click', event => this.onDetailClick(event));

    const resizeObserver = new ResizeObserver(() => {
      if (!this.layout || this.view !== 'overview') return;
      if (!this.hasUserAdjusted) this.fitView();
      else this.applyTransform();
    });
    resizeObserver.observe(this.viewport);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.warningsOpen) {
        this.closeWarnings();
        return;
      }
      if (this.view === 'detail') {
        this.showOverview();
        return;
      }
    }

    if (this.view !== 'overview' || isEditable(event.target)) return;

    if (event.code === 'Space') {
      event.preventDefault();
      if (!this.spaceDown) {
        this.spaceDown = true;
        this.viewport.classList.add('space-ready');
      }
      return;
    }

    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      this.zoomAtViewportCenter(1.25);
    } else if (event.key === '-') {
      event.preventDefault();
      this.zoomAtViewportCenter(1 / 1.25);
    } else if (event.key === '0') {
      event.preventDefault();
      this.fitView();
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    if (event.code === 'Space') {
      this.spaceDown = false;
      this.viewport.classList.remove('space-ready');
      this.endPan();
    }
  }

  private onPointerDown(event: PointerEvent): void {
    if (this.view !== 'overview') return;
    const wantsPan = this.spaceDown || event.button === 1 || event.pointerType === 'touch';
    if (!wantsPan) return;
    event.preventDefault();
    this.panning = true;
    this.panPointerId = event.pointerId;
    this.panStartClientX = event.clientX;
    this.panStartClientY = event.clientY;
    this.panStartX = this.panX;
    this.panStartY = this.panY;
    this.didPan = false;
    this.viewport.setPointerCapture(event.pointerId);
    this.viewport.classList.add('is-panning');
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.panning || event.pointerId !== this.panPointerId) return;
    const dx = event.clientX - this.panStartClientX;
    const dy = event.clientY - this.panStartClientY;
    if (Math.abs(dx) + Math.abs(dy) > 3) this.didPan = true;
    this.panX = this.panStartX + dx;
    this.panY = this.panStartY + dy;
    this.hasUserAdjusted = true;
    this.applyTransform();
  }

  private onPointerUp(event: PointerEvent): void {
    if (!this.panning || event.pointerId !== this.panPointerId) return;
    this.suppressClick = this.didPan;
    this.endPan();
    if (this.suppressClick) {
      setTimeout(() => {
        this.suppressClick = false;
      }, 60);
    }
  }

  private endPan(): void {
    if (!this.panning) return;
    this.panning = false;
    this.panPointerId = -1;
    this.viewport.classList.remove('is-panning');
  }

  private applyModel(next: GlossaryModel): void {
    if (this.model && next.revision < this.model.revision) return;
    const previous = this.model;
    const keepDetail = this.view === 'detail' && !!this.selectedTermId;
    this.model = next;
    this.termById = new Map(next.terms.map(term => [term.id, term]));
    this.updateHeader();

    if (next.terms.length === 0) {
      this.showEmpty();
      return;
    }

    this.root = this.buildTree(next);
    const knownKeys = this.collectKeys(this.root);
    for (const key of [...this.collapsedKeys]) {
      if (!knownKeys.has(key)) this.collapsedKeys.delete(key);
    }
    this.applyCollapseState(this.root);
    this.layoutAndRender();

    if (keepDetail && this.selectedTermId && this.termById.has(this.selectedTermId)) {
      this.renderDetail(this.termById.get(this.selectedTermId)!, true);
    } else if (this.view === 'detail') {
      this.showOverview();
    } else if (
      this.view === 'loading' ||
      this.view === 'empty' ||
      this.view === 'error' ||
      this.view === 'overview'
    ) {
      this.showOverview();
    }

    if (!previous) {
      requestAnimationFrame(() => {
        if (!this.hasUserAdjusted) this.fitView();
      });
    } else if (!this.hasUserAdjusted && this.view === 'overview') {
      requestAnimationFrame(() => {
        if (!this.hasUserAdjusted) this.fitView();
      });
    }
  }

  private collectKeys(node: UiNode, output = new Set<string>()): Set<string> {
    output.add(node.key);
    for (const child of node.children) this.collectKeys(child, output);
    return output;
  }

  private updateHeader(): void {
    if (!this.model) return;
    this.docTitle.textContent = this.model.title;
    this.docSubtitle.textContent = `${this.model.fileName} · 实时解析 · 仅预览`;
    this.statTerms.textContent = String(this.model.stats.terms);
    this.statRefs.textContent = String(this.model.stats.references);
    this.statSections.textContent = String(this.model.stats.sections);

    const warnings = this.model.warnings;
    this.warningsBtn.hidden = warnings.length === 0;
    this.warningsBtn.textContent = `⚠ ${warnings.length}`;
    this.warningsBtn.title = warnings.map(warning => warning.message).join('\n');
    this.warningsBtn.setAttribute('aria-expanded', String(this.warningsOpen));
    this.renderWarnings(warnings);
    if (warnings.length === 0) this.closeWarnings();
  }

  private renderWarnings(warnings: ParseWarning[]): void {
    this.warningsPopover.replaceChildren();
    if (warnings.length === 0) {
      this.warningsPopover.hidden = true;
      this.warningsOpen = false;
      return;
    }

    const head = div('warnings-head');
    head.append(span('warnings-title', '解析提示'), span('warnings-count', `${warnings.length} 条`));
    this.warningsPopover.append(head);

    for (const warning of warnings) {
      const item = div(`warning-item warning-${warning.kind}`);
      item.append(div('warning-message', warning.message));
      if (warning.lines && warning.lines.length) {
        const lines = div('warning-lines');
        warning.lines.slice(0, 30).forEach((line, index) => {
          const lineButton = button('warning-line', `第 ${line} 行`);
          lineButton.addEventListener('click', () => {
            this.post({ type: 'reveal', line: line - 1 });
          });
          lines.append(lineButton);
          if (index < Math.min(warning.lines!.length, 30) - 1) {
            lines.append(span('warning-comma', '、'));
          }
        });
        if (warning.lines.length > 30) {
          lines.append(span('warning-more', `等 ${warning.lines.length} 行`));
        }
        item.append(lines);
      }
      this.warningsPopover.append(item);
    }
    this.warningsPopover.hidden = !this.warningsOpen;
  }

  private toggleWarnings(): void {
    if (this.warningsBtn.hidden) return;
    this.warningsOpen = !this.warningsOpen;
    this.warningsPopover.hidden = !this.warningsOpen;
    this.warningsBtn.setAttribute('aria-expanded', String(this.warningsOpen));
    this.warningsBtn.classList.toggle('is-open', this.warningsOpen);
  }

  private closeWarnings(): void {
    this.warningsOpen = false;
    this.warningsPopover.hidden = true;
    this.warningsBtn.classList.remove('is-open');
    this.warningsBtn.setAttribute('aria-expanded', 'false');
  }

  private showEmpty(): void {
    this.view = 'empty';
    this.app.dataset.view = 'empty';
    this.loading.hidden = true;
    this.errorView.hidden = true;
    this.topbar.hidden = false;
    this.overviewView.hidden = true;
    this.detailView.hidden = true;
    this.emptyView.hidden = false;
  }

  private showError(message: string): void {
    this.view = 'error';
    this.app.dataset.view = 'error';
    this.loading.hidden = true;
    this.topbar.hidden = true;
    this.overviewView.hidden = true;
    this.detailView.hidden = true;
    this.emptyView.hidden = true;
    this.errorMessage.textContent = message;
    this.errorView.hidden = false;
  }

  private showOverview(): void {
    if (!this.model || this.model.terms.length === 0) {
      this.showEmpty();
      return;
    }
    this.view = 'overview';
    this.app.dataset.view = 'overview';
    this.loading.hidden = true;
    this.errorView.hidden = true;
    this.emptyView.hidden = true;
    this.detailView.hidden = true;
    this.overviewView.hidden = false;
    this.topbar.hidden = false;
    this.selectedTermId = null;
    this.detailHistory = [];
    this.spaceDown = false;
    this.viewport.classList.remove('space-ready');
    this.endPan();
    this.updateTreeSelection();
    this.applyTransform();
    requestAnimationFrame(() => {
      if (!this.hasUserAdjusted) this.fitView();
    });
  }

  private buildTree(model: GlossaryModel): UiNode {
    const root: UiNode = {
      key: 'root',
      label: model.title,
      kind: 'root',
      termIds: [],
      children: [],
      meta: `${model.stats.terms} 术语 · ${model.stats.sections} 章节`,
      collapsed: false,
    };

    for (const section of model.sections) {
      const sectionNode: UiNode = {
        key: `section:${section.id}`,
        label: section.title,
        kind: 'section',
        termIds: [],
        children: [],
        parent: root,
        sectionId: section.id,
        termCount: section.termIds.length,
        collapsed: false,
      };

      interface TrieNode {
        label: string;
        path: string[];
        termIds: string[];
        children: Map<string, TrieNode>;
      }
      const trieRoot: TrieNode = { label: '', path: [], termIds: [], children: new Map() };

      for (const termId of section.termIds) {
        const term = this.termById.get(termId);
        if (!term) continue;
        const parts = term.fullName
          .split('::')
          .map(part => part.trim())
          .filter(Boolean);
        if (parts.length === 0) parts.push(term.fullName);
        let trie = trieRoot;
        for (const part of parts) {
          let child = trie.children.get(part);
          if (!child) {
            child = {
              label: part,
              path: [...trie.path, part],
              termIds: [],
              children: new Map(),
            };
            trie.children.set(part, child);
          }
          trie = child;
        }
        trie.termIds.push(termId);
      }

      const convert = (trie: TrieNode): UiNode[] =>
        [...trie.children.values()].map(child => {
          const node: UiNode = {
            key: `trie:${section.id}:${JSON.stringify(child.path)}`,
            label: child.label,
            kind: child.termIds.length ? 'term' : 'group',
            termIds: child.termIds,
            children: convert(child),
            parent: sectionNode,
            sectionId: section.id,
            collapsed: false,
          };
          for (const nested of node.children) nested.parent = node;
          return node;
        });

      sectionNode.children = convert(trieRoot);
      root.children.push(sectionNode);
    }

    return root;
  }

  private applyCollapseState(root: UiNode): void {
    const visit = (node: UiNode): void => {
      node.collapsed = this.collapsedKeys.has(node.key);
      for (const child of node.children) visit(child);
    };
    visit(root);
  }

  private layoutAndRender(): void {
    if (!this.root) return;
    this.nodeByKey.clear();
    const layout = this.layoutBoard(this.root);
    this.layout = layout;
    this.renderBoard(layout);
  }

  private measureText(text: string, size: number, weight: number): number {
    if (!this.canvas) return text.length * size * 0.62;
    this.canvas.font = `${weight} ${size}px ${this.fontFamily}`;
    return this.canvas.measureText(text).width;
  }

  private measureRowWidth(row: RowLayout): number {
    const { node, depth } = row;
    const labelWidth = this.measureText(node.label, 12.5, node.kind === 'term' ? 550 : 500);
    const firstTerm = node.termIds.length ? this.termById.get(node.termIds[0]) : undefined;
    const duplicateCount = firstTerm?.sameNameIds.length ?? node.termIds.length;
    return (
      ROW_BASE_INDENT +
      depth * INDENT_STEP +
      (node.children.length ? 14 : 0) +
      (node.kind === 'term' ? 9 : 0) +
      labelWidth +
      (duplicateCount > 1 ? 22 : 0) +
      28
    );
  }

  private flattenRows(section: UiNode): RowLayout[] {
    const rows: RowLayout[] = [];
    if (section.collapsed) return rows;
    const walk = (node: UiNode, depth: number): void => {
      rows.push({ node, depth });
      if (node.collapsed) return;
      for (const child of node.children) walk(child, depth + 1);
    };
    for (const child of section.children) walk(child, 0);
    return rows;
  }

  private layoutBoard(root: UiNode): LayoutResult {
    const filledSections = root.children.filter(node => (node.termCount ?? 0) > 0);
    const emptySections = root.children.filter(node => (node.termCount ?? 0) === 0);

    const rootLabelWidth = this.measureText(root.label, 17, 700);
    const rootMetaWidth = this.measureText(root.meta ?? '', 10.5, 500);
    const rootW = clamp(Math.ceil(Math.max(rootLabelWidth + 56, rootMetaWidth + 40, 236)), 236, 470);
    const rootH = 52;

    const sections: SectionColumn[] = [];
    let cursor = 0;
    for (const node of filledSections) {
      const rows = this.flattenRows(node);
      let width = this.measureText(node.label, 13.5, 650) + 68;
      for (const row of rows) width = Math.max(width, this.measureRowWidth(row));
      const w = clamp(Math.ceil(width), 176, 360);
      const h = SECTION_HEADER_HEIGHT + rows.length * ROW_HEIGHT + (rows.length ? 10 : 0);
      sections.push({ node, x: cursor, w, h, rows });
      cursor += w + BOARD_GAP;
    }
    if (sections.length) cursor -= BOARD_GAP;

    let empty: EmptyColumn | undefined;
    if (emptySections.length) {
      if (sections.length) cursor += EMPTY_GAP;
      let width = 136;
      for (const node of emptySections) {
        width = Math.max(width, this.measureText(node.label, 11.5, 600) + 28);
      }
      const w = clamp(Math.ceil(width), 136, 214);
      empty = {
        x: cursor,
        w,
        h: EMPTY_HEADER_HEIGHT + emptySections.length * EMPTY_ROW_HEIGHT + 12,
        nodes: emptySections,
      };
      cursor += w;
    }

    const contentW = cursor;
    const rootX = WORLD_PADDING + contentW / 2;
    const rootTop = WORLD_PADDING;
    const busY = rootTop + rootH + ROOT_BUS_GAP;
    const columnsTop = busY + ROOT_COLUMN_GAP;
    const maxColumnHeight = Math.max(
      0,
      ...sections.map(section => section.h),
      empty?.h ?? 0,
    );
    return {
      root,
      boardW: contentW + WORLD_PADDING * 2,
      boardH: columnsTop + maxColumnHeight + WORLD_PADDING,
      rootW,
      rootH,
      rootX,
      rootTop,
      columnsTop,
      busY,
      sections,
      empty,
    };
  }

  private renderBoard(layout: LayoutResult): void {
    this.world.style.width = `${layout.boardW}px`;
    this.world.style.height = `${layout.boardH}px`;
    this.edges.setAttribute('width', String(layout.boardW));
    this.edges.setAttribute('height', String(layout.boardH));
    this.edges.setAttribute('viewBox', `0 0 ${layout.boardW} ${layout.boardH}`);

    while (this.edges.firstChild) this.edges.removeChild(this.edges.firstChild);
    this.renderBus(layout);

    this.nodesEl.replaceChildren();
    this.nodeEls.clear();
    this.nodeByKey.clear();

    const board = div('tree-board');
    board.style.width = `${layout.boardW}px`;
    board.style.height = `${layout.boardH}px`;
    board.append(this.createRootCard(layout));

    for (const column of layout.sections) {
      board.append(this.createSectionColumn(column, layout.columnsTop));
    }
    if (layout.empty) {
      board.append(this.createEmptyColumn(layout.empty, layout.columnsTop));
    }

    this.nodesEl.append(board);
    this.updateTreeSelection();
    this.applyTransform();
  }

  private renderBus(layout: LayoutResult): void {
    const centers: number[] = [];
    for (const section of layout.sections) {
      centers.push(WORLD_PADDING + section.x + section.w / 2);
    }
    if (layout.empty) {
      centers.push(WORLD_PADDING + layout.empty.x + layout.empty.w / 2);
    }
    if (centers.length === 0) return;

    const minX = Math.min(...centers);
    const maxX = Math.max(...centers);
    const rootBottom = layout.rootTop + layout.rootH;
    const paths: string[] = [
      `M ${layout.rootX.toFixed(2)} ${rootBottom.toFixed(2)} V ${layout.busY.toFixed(2)}`,
      `M ${minX.toFixed(2)} ${layout.busY.toFixed(2)} H ${maxX.toFixed(2)}`,
    ];
    for (const center of centers) {
      paths.push(
        `M ${center.toFixed(2)} ${layout.busY.toFixed(2)} V ${layout.columnsTop.toFixed(2)}`,
      );
    }

    for (const d of paths) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', 'edge edge-bus');
      this.edges.append(path);
    }
  }

  private createRootCard(layout: LayoutResult): HTMLElement {
    const card = div('root-card');
    card.style.left = `${layout.rootX - layout.rootW / 2}px`;
    card.style.top = `${layout.rootTop}px`;
    card.style.width = `${layout.rootW}px`;
    card.style.height = `${layout.rootH}px`;
    card.append(span('root-title', layout.root.label));
    if (layout.root.meta) card.append(span('root-meta', layout.root.meta));
    return card;
  }

  private createSectionColumn(column: SectionColumn, top: number): HTMLElement {
    const card = div('section-card');
    card.style.left = `${WORLD_PADDING + column.x}px`;
    card.style.top = `${top}px`;
    card.style.width = `${column.w}px`;
    card.style.height = `${column.h}px`;
    card.dataset.key = column.node.key;
    if (column.node.collapsed) card.classList.add('is-collapsed');

    const header = div('section-header');
    header.tabIndex = 0;
    header.setAttribute('role', 'button');
    header.setAttribute(
      'aria-label',
      `${column.node.label}，${column.node.termCount ?? 0} 个术语，可折叠`,
    );
    header.setAttribute('aria-expanded', String(!column.node.collapsed));
    header.title = column.node.label;
    if (column.node.children.length) {
      header.append(span('chev', column.node.collapsed ? '▸' : '▾'));
    }
    header.append(span('section-name', column.node.label));
    header.append(span('count-badge', String(column.node.termCount ?? 0)));
    header.addEventListener('click', event => {
      if (this.suppressClick) return;
      if ((event.target as Element | null)?.closest('button')) return;
      this.toggleCollapse(column.node);
    });
    header.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.toggleCollapse(column.node);
      } else if (event.key === 'ArrowRight' && column.node.collapsed) {
        event.preventDefault();
        this.toggleCollapse(column.node);
      } else if (event.key === 'ArrowLeft' && !column.node.collapsed) {
        event.preventDefault();
        this.toggleCollapse(column.node);
      }
    });

    card.append(header);
    if (!column.node.collapsed) {
      const body = div('section-body');
      for (const row of column.rows) body.append(this.createRow(row));
      card.append(body);
    }
    return card;
  }

  private createRow(row: RowLayout): HTMLElement {
    const { node, depth } = row;
    const element = div(`tree-row tree-row--${node.kind}`);
    element.dataset.key = node.key;
    if (node.termIds.length) element.dataset.termIds = node.termIds.join('|');
    element.style.paddingLeft = `${ROW_BASE_INDENT + depth * INDENT_STEP}px`;
    element.tabIndex = 0;
    element.setAttribute('role', 'button');

    if (depth > 0) {
      const lines = span('tree-lines');
      for (let d = 0; d < depth; d++) {
        const vertical = span('tree-line tree-line-v');
        vertical.style.left = `${ROW_BASE_INDENT + d * INDENT_STEP}px`;
        lines.append(vertical);
      }
      const horizontal = span('tree-line tree-line-h');
      horizontal.style.left = `${ROW_BASE_INDENT + (depth - 1) * INDENT_STEP}px`;
      horizontal.style.width = `${INDENT_STEP}px`;
      lines.append(horizontal);
      element.append(lines);
    }

    if (node.children.length) {
      element.setAttribute('aria-expanded', String(!node.collapsed));
      const chevron = span('chev', node.collapsed ? '▸' : '▾');
      chevron.setAttribute('aria-hidden', 'true');
      chevron.addEventListener('click', event => {
        event.stopPropagation();
        if (this.suppressClick) return;
        this.toggleCollapse(node);
      });
      element.append(chevron);
    }

    if (node.kind === 'term') {
      const term = this.termById.get(node.termIds[0]);
      const dot = span('type-dot');
      if (term) {
        dot.style.background = typeColor(term.type);
        element.style.setProperty('--type-color', typeColor(term.type));
        element.setAttribute('aria-label', `${term.shortName}，${term.type}，点击查看细节`);
      }
      element.append(dot);
    } else {
      element.setAttribute('aria-label', `${node.label}，分组`);
    }

    element.append(span('row-label', node.label));

    const firstTerm = node.termIds.length ? this.termById.get(node.termIds[0]) : undefined;
    const duplicateCount = firstTerm?.sameNameIds.length ?? node.termIds.length;
    if (node.kind === 'term' && duplicateCount > 1) {
      const badge = span('dup-badge', String(duplicateCount));
      badge.title = `${duplicateCount} 个同名声明`;
      element.append(badge);
    }

    element.addEventListener('click', event => {
      if (this.suppressClick) return;
      if ((event.target as Element | null)?.closest('.chev')) return;
      if (node.kind === 'term') {
        this.openDetail(node.termIds[0], { push: false });
      } else if (node.children.length) {
        this.toggleCollapse(node);
      }
    });

    element.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (node.kind === 'term') this.openDetail(node.termIds[0], { push: false });
        else if (node.children.length) this.toggleCollapse(node);
      } else if (event.key === 'ArrowRight' && node.collapsed) {
        event.preventDefault();
        this.toggleCollapse(node);
      } else if (event.key === 'ArrowLeft' && !node.collapsed) {
        event.preventDefault();
        this.toggleCollapse(node);
      }
    });

    this.nodeByKey.set(node.key, node);
    this.nodeEls.set(node.key, element);
    return element;
  }

  private createEmptyColumn(column: EmptyColumn, top: number): HTMLElement {
    const card = div('empty-column');
    card.style.left = `${WORLD_PADDING + column.x}px`;
    card.style.top = `${top}px`;
    card.style.width = `${column.w}px`;
    card.style.height = `${column.h}px`;

    const header = div('empty-header');
    header.append(span('empty-title', '空章节'), span('count-badge', String(column.nodes.length)));
    card.append(header);

    const list = div('empty-list');
    for (const node of column.nodes) {
      const chip = div('empty-chip', node.label);
      chip.title = node.label;
      chip.setAttribute('aria-label', `${node.label}，无术语`);
      list.append(chip);
    }
    card.append(list);
    return card;
  }

  private toggleCollapse(node: UiNode): void {
    if (!node.children.length) return;
    if (this.collapsedKeys.has(node.key)) {
      this.collapsedKeys.delete(node.key);
      node.collapsed = false;
    } else {
      this.collapsedKeys.add(node.key);
      node.collapsed = true;
    }
    this.layoutAndRender();
  }

  private updateTreeSelection(): void {
    for (const [key, element] of this.nodeEls) {
      const node = this.nodeByKey.get(key);
      const selected =
        !!this.selectedTermId && !!node && node.termIds.includes(this.selectedTermId);
      element.classList.toggle('is-selected', selected);
    }
  }

  private applyTransform(): void {
    this.world.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${this.zoom})`;
    this.zoomLevel.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  private fitView(): void {
    if (!this.layout || this.view !== 'overview') return;
    const width = this.viewport.clientWidth;
    const height = this.viewport.clientHeight;
    if (width < 10 || height < 10) return;
    const padding = 24;
    const scale = clamp(
      Math.min(
        (width - padding * 2) / this.layout.boardW,
        (height - padding * 2) / this.layout.boardH,
      ),
      MIN_ZOOM,
      1.12,
    );
    this.zoom = scale;
    this.panX = (width - this.layout.boardW * scale) / 2;
    this.panY = (height - this.layout.boardH * scale) / 2;
    this.hasUserAdjusted = false;
    this.applyTransform();
  }

  private zoomAtViewportCenter(factor: number): void {
    this.zoomAt(this.viewport.clientWidth / 2, this.viewport.clientHeight / 2, factor);
  }

  private zoomAt(px: number, py: number, factor: number): void {
    const next = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(next - this.zoom) < 1e-6) return;
    this.panX = px - ((px - this.panX) * next) / this.zoom;
    this.panY = py - ((py - this.panY) * next) / this.zoom;
    this.zoom = next;
    this.hasUserAdjusted = true;
    this.applyTransform();
  }

  private openDetail(termId: string, options: { push?: boolean } = {}): void {
    const term = this.termById.get(termId);
    if (!term) return;
    if (this.view === 'detail' && this.selectedTermId && this.selectedTermId !== termId) {
      if (options.push !== false) this.detailHistory.push(this.selectedTermId);
    } else if (this.view !== 'detail') {
      this.detailHistory = [];
    }
    this.selectedTermId = termId;
    this.view = 'detail';
    this.app.dataset.view = 'detail';
    this.loading.hidden = true;
    this.errorView.hidden = true;
    this.emptyView.hidden = true;
    this.overviewView.hidden = true;
    this.detailView.hidden = false;
    this.topbar.hidden = false;
    this.spaceDown = false;
    this.viewport.classList.remove('space-ready');
    this.endPan();
    this.renderDetail(term, false);
    this.updateTreeSelection();
  }

  private goBack(): void {
    while (this.detailHistory.length) {
      const previous = this.detailHistory.pop();
      if (previous && this.termById.has(previous)) {
        const term = this.termById.get(previous)!;
        this.view = 'detail';
        this.app.dataset.view = 'detail';
        this.selectedTermId = previous;
        this.renderDetail(term, false);
        this.updateTreeSelection();
        return;
      }
    }
    this.showOverview();
  }

  private renderDetail(term: GlossaryTerm, preserveScroll: boolean): void {
    const previousScroll = preserveScroll
      ? (this.detailView.querySelector('.detail-scroll') as HTMLElement | null)?.scrollTop ?? 0
      : 0;

    this.detailView.replaceChildren();

    const back = button('btn detail-back', '← 返回');
    back.addEventListener('click', () => this.goBack());

    const overview = button('btn detail-overview', '总览');
    overview.addEventListener('click', () => this.showOverview());

    const topbar = div('detail-topbar');
    const crumbs = div('detail-crumbs');
    crumbs.append(span('crumb-root', this.model?.title ?? '术语表'));
    crumbs.append(span('crumb-sep', '/'));
    crumbs.append(span('crumb-section', term.sectionTitle));
    for (const part of term.fullName.split('::').map(value => value.trim()).filter(Boolean)) {
      crumbs.append(span('crumb-sep', '/'));
      crumbs.append(span('crumb-part', part));
    }
    const topbarSpacer = div('detail-topbar-spacer');
    topbar.append(back, crumbs, topbarSpacer, overview);

    const scroll = div('detail-scroll');
    const main = div('detail-main');

    const header = div('detail-header');
    const titleRow = div('term-title-row');
    const title = h('h1', 'term-title', term.shortName);
    titleRow.append(title);
    if (term.englishName) {
      titleRow.append(span('term-en', `· ${term.englishName}`));
    }
    header.append(titleRow);

    const fullRow = div('fullname-row');
    fullRow.append(span('meta-label', '全称'));
    const fullCode = h('code', 'fullname-code', term.fullName);
    const copy = button('mini-btn copy-btn', '复制');
    copy.title = '复制术语全称';
    copy.addEventListener('click', () => {
      this.copyText(term.fullName);
      copy.textContent = '已复制';
      setTimeout(() => {
        copy.textContent = '复制';
      }, 1200);
    });
    fullRow.append(fullCode, copy);
    header.append(fullRow);

    const metaRow = div('meta-row');
    const typeBadge = span('type-badge', term.type);
    typeBadge.style.setProperty('--type-color', typeColor(term.type));
    metaRow.append(typeBadge);
    const sectionMeta = span('meta-text');
    sectionMeta.append(span('meta-label', '章节'), document.createTextNode(term.sectionTitle));
    metaRow.append(sectionMeta);
    const lineButton = button('mini-btn line-btn', `第 ${term.headingLine} 行`);
    lineButton.title = '在源文件中定位';
    lineButton.addEventListener('click', () => {
      this.post({ type: 'reveal', termId: term.id, line: term.zeroBasedLine });
    });
    metaRow.append(lineButton);
    header.append(metaRow);

    if (term.aliases.length) {
      const aliasRow = div('alias-row');
      aliasRow.append(span('meta-label', '别称'));
      for (const alias of term.aliases) aliasRow.append(h('code', 'alias-code', alias));
      header.append(aliasRow);
    }

    if (term.sameNameIds.length > 1) {
      header.append(this.renderDuplicateNotice(term));
    }

    main.append(header);
    main.append(this.renderRefs(term));

    const content = h('article', 'detail-content');
    const contentHead = div('content-head');
    contentHead.append(h('h2', 'section-title', '详细内容'));
    content.append(contentHead);
    if (term.contentHtml) {
      const body = div('markdown-body');
      body.innerHTML = term.contentHtml;
      content.append(body);
    } else {
      content.append(div('empty-inline', '该术语声明没有正文内容。'));
    }
    const sourceFoot = div('source-foot');
    sourceFoot.append(span('source-path', `${this.model?.fileName ?? ''} · 第 ${term.headingLine} 行`));
    content.append(sourceFoot);
    main.append(content);

    scroll.append(main);
    const shell = div('detail-shell');
    shell.append(topbar, scroll);
    this.detailView.append(shell);
    scroll.scrollTop = previousScroll;
  }

  private renderDuplicateNotice(term: GlossaryTerm): HTMLElement {
    const notice = div('duplicate-notice');
    notice.append(
      div(
        'duplicate-title',
        `全名「${term.fullName}」在文档中有 ${term.sameNameIds.length} 个声明`,
      ),
    );
    notice.append(
      div(
        'duplicate-desc',
        '按“引用标识符必须唯一”的解析规则，指向该全名的引用会因歧义被忽略；可以切换到其他声明查看。',
      ),
    );
    const switches = div('duplicate-switches');
    for (const id of term.sameNameIds) {
      if (id === term.id) continue;
      const other = this.termById.get(id);
      if (!other) continue;
      const switchButton = button('mini-btn', `第 ${other.headingLine} 行 · ${other.type}`);
      switchButton.addEventListener('click', () => this.openDetail(id, { push: true }));
      switches.append(switchButton);
    }
    notice.append(switches);
    return notice;
  }

  private renderRefs(term: GlossaryTerm): HTMLElement {
    const wrap = div('refs-grid');
    wrap.append(this.renderRefSection(term, term.outRefs, 'out'));
    wrap.append(this.renderRefSection(term, term.inRefs, 'in'));
    return wrap;
  }

  private renderRefSection(
    term: GlossaryTerm,
    refs: TermReference[],
    direction: 'out' | 'in',
  ): HTMLElement {
    const section = div(`refs-card refs-${direction}`);
    const head = div('refs-head');
    const titleWrap = div('refs-title-wrap');
    const dot = span('refs-dot');
    titleWrap.append(dot, h('h2', 'section-title', direction === 'out' ? '引用' : '被引'));
    const count = span('refs-count', String(refs.length));
    head.append(titleWrap, count);
    section.append(head);
    section.append(
      div(
        'refs-subtitle',
        direction === 'out'
          ? '本术语的正文中引用了这些术语'
          : '这些术语的正文中引用了本术语',
      ),
    );

    if (refs.length === 0) {
      section.append(div('refs-empty', direction === 'out' ? '没有引用其他术语。' : '没有被其他术语引用。'));
      return section;
    }

    const list = div('ref-list');
    for (const ref of refs) {
      const target = this.termById.get(ref.termId);
      if (!target) continue;
      const item = button('ref-item');
      item.style.setProperty('--type-color', typeColor(target.type));
      item.title = target.fullName;

      const arrow = span('ref-arrow', direction === 'out' ? '→' : '←');
      const main = span('ref-main');
      main.append(span('ref-name', target.shortName));
      if (target.fullName !== target.shortName) {
        main.append(span('ref-full', target.fullName));
      }
      const meta = span('ref-meta');
      const typeDot = span('ref-type-dot');
      typeDot.style.background = typeColor(target.type);
      meta.append(typeDot, span('ref-type', target.type));
      const via = span('ref-via');
      via.append(document.createTextNode('经 '));
      ref.via.slice(0, 2).forEach((code, index) => {
        if (index > 0) via.append(document.createTextNode('、'));
        via.append(h('code', 'via-code', code));
      });
      if (ref.via.length > 2) via.append(document.createTextNode(` +${ref.via.length - 2}`));
      meta.append(via);
      if (ref.count > 1) meta.append(span('ref-count', `×${ref.count}`));

      item.append(arrow, main, meta);
      item.addEventListener('click', () => this.openDetail(target.id, { push: true }));
      list.append(item);
    }
    section.append(list);
    return section;
  }

  private onDetailClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (!target) return;

    const termLink = target.closest('a.md-term-link') as HTMLAnchorElement | null;
    if (termLink) {
      event.preventDefault();
      const id = termLink.dataset.termId;
      if (id) this.openDetail(id, { push: true });
      return;
    }

    const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
    if (anchor) {
      event.preventDefault();
      const href = anchor.getAttribute('href') ?? '';
      if (href.startsWith('#')) {
        const id = decodeURIComponent(href.slice(1));
        const destination = document.getElementById(id);
        destination?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else {
        this.post({ type: 'open-link', href });
      }
    }
  }

  private async copyText(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      this.post({ type: 'copy', text });
    }
  }
}

function isEditable(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return (
    element.tagName === 'INPUT' ||
    element.tagName === 'TEXTAREA' ||
    element.tagName === 'SELECT' ||
    element.isContentEditable
  );
}

new GlossaryApp();
