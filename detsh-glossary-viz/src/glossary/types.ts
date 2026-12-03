/**
 * 术语表可视化使用的数据模型。
 *
 * 解析器（扩展宿主侧）产出该模型，Webview 只负责渲染与交互。
 * 术语的 markdown 内容已经渲染为 HTML，并带有可点击的术语引用链接。
 */

export type WarningKind =
  | 'missing-separator'
  | 'ignored-heading'
  | 'duplicate-name'
  | 'ambiguous-reference';

export interface ParseWarning {
  kind: WarningKind;
  message: string;
  /** 1-based line numbers referenced by the warning. */
  lines?: number[];
}

export interface TermReference {
  /** Target term id. */
  termId: string;
  /** Identifiers used in the source document (full name, short name, or alias). */
  via: string[];
  /** Number of inline-code occurrences that resolved to this target. */
  count: number;
}

export interface GlossaryTerm {
  id: string;
  fullName: string;
  /** Last `::` segment. */
  shortName: string;
  aliases: string[];
  identifiers: string[];
  type: string;
  englishName?: string;
  sectionId: string;
  sectionTitle: string;
  /** 1-based line number of the term heading. */
  headingLine: number;
  /** 0-based line number, ready for the VS Code API. */
  zeroBasedLine: number;
  /** Raw markdown of the declaration body (without heading and separator). */
  contentMarkdown: string;
  /** Rendered HTML of contentMarkdown, with resolved references linked. */
  contentHtml: string;
  outRefs: TermReference[];
  inRefs: TermReference[];
  /** Other declarations sharing the exact same full name. */
  sameNameIds: string[];
  /** Declaration order in the document (0-based). */
  order: number;
}

export interface GlossarySection {
  id: string;
  title: string;
  /** 1-based line number of the `##` heading. */
  line: number;
  termIds: string[];
}

export interface GlossaryStats {
  terms: number;
  sections: number;
  /** Resolved outgoing reference occurrences. */
  references: number;
  /** Unique term-to-term edges. */
  edges: number;
  ignoredHeadings: number;
  missingSeparators: number;
  ambiguousReferences: number;
  /** Inline code spans that do not resolve to a term (silently ignored by rule). */
  unresolvedCodeSpans: number;
  selfReferences: number;
}

export interface GlossaryModel {
  kind: 'detsh-glossary';
  revision: number;
  uri: string;
  fileName: string;
  title: string;
  sections: GlossarySection[];
  terms: GlossaryTerm[];
  stats: GlossaryStats;
  warnings: ParseWarning[];
}

export interface ParseGlossaryOptions {
  uri?: string;
  fileName?: string;
  revision?: number;
}

export interface HtmlOptions {
  title: string;
  scriptUri: string;
  styleUri: string;
  cspSource?: string;
  nonce?: string;
  bodyClass?: string;
  /** Inline JSON for the browser-only preview harness. */
  previewData?: unknown;
}
