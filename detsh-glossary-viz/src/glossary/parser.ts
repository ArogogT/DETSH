import path from 'node:path';
import MarkdownIt from 'markdown-it';
import type {
  GlossaryModel,
  GlossarySection,
  GlossaryStats,
  GlossaryTerm,
  ParseGlossaryOptions,
  ParseWarning,
  TermReference,
} from './types';

type MdToken = {
  type: string;
  tag: string;
  level: number;
  content: string;
  map?: number[] | null;
  markup?: string;
  children?: MdToken[] | null;
  attrSet(name: string, value: string): void;
};

interface CodeSpan {
  content: string;
  start: number;
  end: number;
}

interface HeadingInfo {
  type: string;
  names: string[];
  aliases: string[];
  englishName?: string;
}

interface BodyEnd {
  /** 0-based line index where the body stops. */
  line: number;
  reason: 'hr' | 'heading' | 'eof';
  headingTag?: string;
}

interface MutableRef {
  termId: string;
  via: Set<string>;
  count: number;
}

const MD_OPTIONS = {
  html: false,
  linkify: false,
  breaks: false,
  typographer: false,
} as const;

const md = new MarkdownIt(MD_OPTIONS);

interface RenderEnv {
  termLinks?: Map<string, string>;
  [key: string]: unknown;
  [key: symbol]: unknown;
}

const defaultCodeInline = md.renderer.rules.code_inline;

md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const target = (env as RenderEnv | undefined)?.termLinks?.get(token.content.trim());
  if (!target) {
    return defaultCodeInline
      ? defaultCodeInline(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options);
  }
  return (
    `<a class="md-term-link" href="#" data-term-id="${md.utils.escapeHtml(target)}">` +
    `<code>${md.utils.escapeHtml(token.content)}</code></a>`
  );
};

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet('rel', 'noopener noreferrer');
  tokens[idx].attrSet('target', '_blank');
  return self.renderToken(tokens, idx, options);
};

/**
 * 把开头的 YAML frontmatter 替换为等量空行，保持行号不变。
 * 术语表可能在 frontmatter 中包含 `---`，不能让它参与分割线判断。
 */
function blankFrontmatter(source: string): string {
  if (!source.startsWith('---')) return source;
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
  if (!match) return source;
  if (!/^[A-Za-z0-9_-]+\s*:/m.test(match[1])) return source;
  return match[0].replace(/[^\n]/g, ' ') + source.slice(match[0].length);
}

function inlineTokenAt(tokens: MdToken[], index: number): MdToken | undefined {
  const next = tokens[index + 1];
  return next && next.type === 'inline' ? next : undefined;
}

function inlineText(token: MdToken | undefined): string {
  if (!token) return '';
  if (!token.children) return token.content;
  let text = '';
  for (const child of token.children) {
    switch (child.type) {
      case 'text':
      case 'code_inline':
      case 'html_inline':
        text += child.content;
        break;
      case 'softbreak':
      case 'hardbreak':
        text += ' ';
        break;
      default:
        break;
    }
  }
  return text;
}

function findFirstEm(children: MdToken[]): number {
  let first = -1;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.type === 'text' && !child.content.trim()) continue;
    first = i;
    break;
  }
  return first >= 0 && children[first].type === 'em_open' ? first : -1;
}

function emText(children: MdToken[], openIndex: number): string {
  let text = '';
  let depth = 0;
  for (let i = openIndex + 1; i < children.length; i++) {
    const child = children[i];
    if (child.type === 'em_open') {
      depth += 1;
    } else if (child.type === 'em_close') {
      if (depth === 0) break;
      depth -= 1;
    } else if (child.type === 'text' || child.type === 'code_inline') {
      text += child.content;
    }
  }
  return text;
}

function normalizeCodeContent(value: string): string {
  let content = value.replace(/\n/g, ' ');
  if (
    content.length >= 2 &&
    content.startsWith(' ') &&
    content.endsWith(' ') &&
    /[^ ]/.test(content)
  ) {
    content = content.slice(1, -1);
  }
  return content;
}

/** CommonMark 风格的内嵌代码扫描，返回源码位置，用于区分名称与别称。 */
function scanCodeSpans(raw: string): CodeSpan[] {
  const spans: CodeSpan[] = [];
  let i = 0;
  while (i < raw.length) {
    if (raw[i] !== '`') {
      i += 1;
      continue;
    }
    let backslashes = 0;
    for (let k = i - 1; k >= 0 && raw[k] === '\\'; k--) backslashes += 1;
    if (backslashes % 2 === 1) {
      i += 1;
      continue;
    }

    let run = 1;
    while (raw[i + run] === '`') run += 1;
    const start = i;
    let cursor = i + run;
    let close = -1;
    while (cursor < raw.length) {
      if (raw[cursor] !== '`') {
        cursor += 1;
        continue;
      }
      let closeRun = 1;
      while (raw[cursor + closeRun] === '`') closeRun += 1;
      if (closeRun === run) {
        close = cursor;
        break;
      }
      cursor += closeRun;
    }

    if (close < 0) {
      i = start + run;
      continue;
    }

    spans.push({
      content: normalizeCodeContent(raw.slice(start + run, close)),
      start,
      end: close + run,
    });
    i = close + run;
  }
  return spans;
}

function isInsideParentheses(raw: string, target: CodeSpan, spans: CodeSpan[]): boolean {
  const chars = raw.split('');
  for (const span of spans) {
    if (span.end <= target.start) {
      for (let i = span.start; i < span.end; i++) chars[i] = ' ';
    }
  }
  let depth = 0;
  for (let i = 0; i < target.start; i++) {
    if (chars[i] === '（' || chars[i] === '(') depth += 1;
    else if (chars[i] === '）' || chars[i] === ')') depth = Math.max(0, depth - 1);
  }
  return depth > 0;
}

function lastMarkerOutsideSpans(raw: string, spans: CodeSpan[]): number {
  let marker = -1;
  let spanIndex = 0;
  let i = 0;
  while (i < raw.length) {
    const span = spans[spanIndex];
    if (span && i === span.start) {
      i = span.end;
      spanIndex += 1;
      continue;
    }
    if (raw[i] === '·') marker = i;
    i += 1;
  }
  return marker;
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

/**
 * 解析三级标题中的术语声明头：
 *   ### *术语类型/* `术语全名` （`别称A`,`别称B`） · English Name
 *
 * 名称与别称都来自 markdown 解析出的内嵌代码；括号内的内嵌代码视为别称。
 * 一些历史条目缺少 `·`（例如“性质传播 Propagation of Nature”），把最后一个
 * 内嵌代码之后的文字兼容性地当作英文名。
 */
function parseTermHeading(raw: string, inline: MdToken | undefined): HeadingInfo | null {
  if (!inline || !inline.children) return null;
  const children = inline.children;
  const emIndex = findFirstEm(children);
  if (emIndex < 0) return null;

  const typeText = emText(children, emIndex).trim();
  if (!typeText) return null;
  const type = typeText.replace(/\/+\s*$/, '').trim() || '未分类';

  const spans = scanCodeSpans(raw);
  if (spans.length === 0) return null;

  const marker = lastMarkerOutsideSpans(raw, spans);
  const nameLimit = marker >= 0 ? marker : raw.length;
  const names: string[] = [];
  const aliases: string[] = [];
  for (const span of spans) {
    if (span.start >= nameLimit) continue;
    if (isInsideParentheses(raw, span, spans)) aliases.push(span.content);
    else names.push(span.content);
  }

  const dedupedNames = uniqueStrings(names);
  if (dedupedNames.length === 0) return null;

  let english = '';
  if (marker >= 0) {
    english = raw.slice(marker + 1).trim();
  } else {
    const lastSpan = spans[spans.length - 1];
    const rest = raw.slice(lastSpan.end).trim();
    if (rest && !/^[\s·\-—:：/|]+$/.test(rest)) english = rest;
  }
  english = english.replace(/^[·\s:：\-—/]+/, '').trim();
  if (english && !/[A-Za-z\u3400-\u9fff]/.test(english)) english = '';
  english = english.replace(/\*\*/g, '').replace(/`/g, '').trim();

  return {
    type,
    names: dedupedNames,
    aliases: uniqueStrings(aliases).filter(alias => !dedupedNames.includes(alias)),
    englishName: english || undefined,
  };
}

/** 术语声明在第一个 `---` 或下一个章节/术语标题处结束（兼容漏写分隔线的文档）。 */
function findBodyEnd(tokens: MdToken[], headingIndex: number, lineCount: number): BodyEnd {
  for (let i = headingIndex + 1; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.level !== 0) continue;
    if (token.type === 'hr') {
      return { line: token.map?.[0] ?? lineCount, reason: 'hr' };
    }
    if (token.type === 'heading_open' && /^h[1-3]$/.test(token.tag)) {
      return {
        line: token.map?.[0] ?? lineCount,
        reason: 'heading',
        headingTag: token.tag,
      };
    }
  }
  return { line: lineCount, reason: 'eof' };
}

function longNameShortName(fullName: string): string {
  const parts = fullName.split('::');
  return (parts[parts.length - 1] ?? fullName).trim();
}

function escapeId(fullName: string): string {
  return encodeURIComponent(fullName);
}

function makeRefMap(refs: TermReference[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const ref of refs) {
    for (const via of ref.via) map.set(via, ref.termId);
  }
  return map;
}

function renderMarkdown(markdown: string, termLinks: Map<string, string>): string {
  return md.render(markdown, { termLinks } as RenderEnv);
}

function collectInlineCode(tokens: MdToken[]): string[] {
  const result: string[] = [];
  const visit = (list: MdToken[]): void => {
    for (const token of list) {
      if (token.type === 'inline' && token.children) {
        for (const child of token.children) {
          if (child.type === 'code_inline') result.push(child.content);
        }
      }
      if (token.children && token.type !== 'inline') visit(token.children);
    }
  };
  visit(tokens);
  return result;
}

function collectCodeSpansFromBody(body: string): string[] {
  if (!body.trim()) return [];
  return collectInlineCode(md.parse(body, {}));
}

export function parseGlossary(source: string, options: ParseGlossaryOptions = {}): GlossaryModel {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const originalLines = normalized.split('\n');
  const text = blankFrontmatter(normalized);
  const tokens = md.parse(text, {});

  const terms: GlossaryTerm[] = [];
  const sections: GlossarySection[] = [];
  const warnings: ParseWarning[] = [];
  const missingSeparatorLines: number[] = [];
  const ignoredHeadingLines: number[] = [];
  const nameOccurrences = new Map<string, number>();

  let title = '';
  let currentSection: GlossarySection | undefined;

  const ensureSection = (line: number): GlossarySection => {
    if (!currentSection) {
      currentSection = {
        id: 'sec-unsectioned',
        title: '（未分节）',
        line,
        termIds: [],
      };
      sections.push(currentSection);
    }
    return currentSection;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type !== 'heading_open' || token.level !== 0) continue;
    const level = Number(token.tag.slice(1));
    if (!Number.isFinite(level) || level < 1 || level > 3) continue;

    const lineIndex = token.map?.[0] ?? 0;
    const headingLine = lineIndex + 1;
    const rawHeading = (originalLines[lineIndex] ?? '').replace(/\r$/, '');
    const inline = inlineTokenAt(tokens, i);

    if (level === 1) {
      if (!title) title = inlineText(inline).trim();
      continue;
    }

    if (level === 2) {
      currentSection = {
        id: `sec-${sections.length}`,
        title: inlineText(inline).trim() || `章节 ${sections.length + 1}`,
        line: headingLine,
        termIds: [],
      };
      sections.push(currentSection);
      continue;
    }

    const headingInfo = parseTermHeading(rawHeading, inline);
    if (!headingInfo) {
      if (inline && findFirstEm(inline.children ?? []) >= 0) {
        ignoredHeadingLines.push(headingLine);
      }
      continue;
    }

    const section = ensureSection(headingLine);
    const bodyEnd = findBodyEnd(tokens, i, originalLines.length);
    if (bodyEnd.reason === 'heading') {
      missingSeparatorLines.push(headingLine);
    }
    const bodyStart = token.map?.[1] ?? lineIndex + 1;
    const contentMarkdown = originalLines
      .slice(bodyStart, bodyEnd.line)
      .join('\n')
      .trim();

    for (const fullName of headingInfo.names) {
      const occurrence = nameOccurrences.get(fullName) ?? 0;
      nameOccurrences.set(fullName, occurrence + 1);
      const shortName = longNameShortName(fullName);
      const identifiers = uniqueStrings([fullName, shortName, ...headingInfo.aliases]);
      const term: GlossaryTerm = {
        id: `term-${occurrence}-${escapeId(fullName)}`,
        fullName,
        shortName,
        aliases: headingInfo.aliases,
        identifiers,
        type: headingInfo.type,
        englishName: headingInfo.englishName,
        sectionId: section.id,
        sectionTitle: section.title,
        headingLine,
        zeroBasedLine: lineIndex,
        contentMarkdown,
        contentHtml: '',
        outRefs: [],
        inRefs: [],
        sameNameIds: [],
        order: terms.length,
      };
      terms.push(term);
      section.termIds.push(term.id);
    }
  }

  const byId = new Map<string, GlossaryTerm>();
  for (const term of terms) byId.set(term.id, term);

  // 全名重复声明：保留所有声明，但标记出来；引用解析会按“唯一匹配”规则忽略歧义。
  const byFullName = new Map<string, GlossaryTerm[]>();
  for (const term of terms) {
    const list = byFullName.get(term.fullName);
    if (list) list.push(term);
    else byFullName.set(term.fullName, [term]);
  }
  for (const list of byFullName.values()) {
    if (list.length < 2) continue;
    const ids = list.map(term => term.id);
    for (const term of list) term.sameNameIds = ids;
    warnings.push({
      kind: 'duplicate-name',
      message: `全名「${list[0].fullName}」在文档中有 ${list.length} 个声明；按规则，引用该名称会因歧义被忽略。`,
      lines: list.map(term => term.headingLine),
    });
  }

  const owners = new Map<string, GlossaryTerm[]>();
  for (const term of terms) {
    for (const identifier of term.identifiers) {
      const list = owners.get(identifier);
      if (list) {
        if (!list.includes(term)) list.push(term);
      } else {
        owners.set(identifier, [term]);
      }
    }
  }

  let unresolvedCodeSpans = 0;
  let ambiguousReferences = 0;
  let selfReferences = 0;

  for (const term of terms) {
    const outMap = new Map<string, MutableRef>();
    for (const rawCode of collectCodeSpansFromBody(term.contentMarkdown)) {
      const code = rawCode.trim();
      if (!code) {
        unresolvedCodeSpans += 1;
        continue;
      }
      if (term.identifiers.includes(code)) {
        selfReferences += 1;
        continue;
      }
      const candidates = owners.get(code) ?? [];
      if (candidates.length === 0) {
        unresolvedCodeSpans += 1;
        continue;
      }
      if (candidates.length > 1) {
        ambiguousReferences += 1;
        continue;
      }
      const target = candidates[0];
      const existing = outMap.get(target.id);
      if (existing) {
        existing.via.add(code);
        existing.count += 1;
      } else {
        outMap.set(target.id, { termId: target.id, via: new Set([code]), count: 1 });
      }
    }
    term.outRefs = [...outMap.values()].map(ref => ({
      termId: ref.termId,
      via: [...ref.via],
      count: ref.count,
    }));
  }

  const incoming = new Map<string, Map<string, MutableRef>>();
  for (const term of terms) incoming.set(term.id, new Map());
  for (const source of terms) {
    for (const ref of source.outRefs) {
      const targetMap = incoming.get(ref.termId);
      if (!targetMap) continue;
      const existing = targetMap.get(source.id);
      if (existing) {
        for (const via of ref.via) existing.via.add(via);
        existing.count += ref.count;
      } else {
        targetMap.set(source.id, {
          termId: source.id,
          via: new Set(ref.via),
          count: ref.count,
        });
      }
    }
  }
  for (const term of terms) {
    term.inRefs = [...(incoming.get(term.id) ?? new Map()).values()].map(ref => ({
      termId: ref.termId,
      via: [...ref.via],
      count: ref.count,
    }));
  }

  let resolvedReferences = 0;
  let edgeCount = 0;
  for (const term of terms) {
    resolvedReferences += term.outRefs.reduce((sum, ref) => sum + ref.count, 0);
    edgeCount += term.outRefs.length;
    term.contentHtml = renderMarkdown(term.contentMarkdown, makeRefMap(term.outRefs));
  }

  if (missingSeparatorLines.length) {
    warnings.push({
      kind: 'missing-separator',
      message: `检测到 ${missingSeparatorLines.length} 个术语标题缺少 --- 分隔线；已自动在下一个标题处结束上一条术语。`,
      lines: missingSeparatorLines,
    });
  }
  if (ignoredHeadingLines.length) {
    warnings.push({
      kind: 'ignored-heading',
      message: `有 ${ignoredHeadingLines.length} 个三级标题带有术语类型，但缺少内嵌代码形式的名；未作为术语解析。`,
      lines: ignoredHeadingLines,
    });
  }
  if (ambiguousReferences > 0) {
    warnings.push({
      kind: 'ambiguous-reference',
      message: `有 ${ambiguousReferences} 处内嵌代码同时匹配多个术语；按规则已忽略这些引用。`,
    });
  }

  const uniqueEdgeKeys = new Set<string>();
  for (const term of terms) {
    for (const ref of term.outRefs) uniqueEdgeKeys.add(`${term.id}\u0000${ref.termId}`);
  }

  const stats: GlossaryStats = {
    terms: terms.length,
    sections: sections.length,
    references: resolvedReferences,
    edges: uniqueEdgeKeys.size,
    ignoredHeadings: ignoredHeadingLines.length,
    missingSeparators: missingSeparatorLines.length,
    ambiguousReferences,
    unresolvedCodeSpans,
    selfReferences,
  };

  const fileName =
    options.fileName ?? (options.uri ? path.basename(options.uri) : 'glossary.md');

  return {
    kind: 'detsh-glossary',
    revision: options.revision ?? 0,
    uri: options.uri ?? '',
    fileName,
    title: title || fileName.replace(/\.[^.]+$/, ''),
    sections,
    terms,
    stats,
    warnings,
  };
}
