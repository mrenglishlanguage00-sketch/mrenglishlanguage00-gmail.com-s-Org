import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HighlightColor,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
  type ISectionOptions,
} from 'docx';
import fileSaver from 'file-saver';
import { BLOOM_LABELS } from '../i18n/translations';
import { BorderFrameStyle, ExamFolder, ExamVersion, HeaderBox, Question } from '../types/exam';
import {
  buildExamBarcodeCode,
  renderCode128PngDataUrl,
  renderSquareBarcodePngDataUrl,
} from './barcode';
import {
  IMAGE_SIZE_SPECS,
  buildSyncedMcqModelAnswerHtml,
  formatQuestionNumber,
  getOptionLabel,
  isSideMediaPlacement,
  resolveMediaScalePct,
  resolveQuestionImageSize,
} from './examEngine';
import { renderAlgebraSceneToPngDataUrl } from './algebraEngine';
import { renderChemistrySceneToPngDataUrl } from './chemistryEngine';
import { renderGeometrySceneToPngDataUrl } from './geometryEngine';
import { renderPhysicsSceneToPngDataUrl } from './physicsEngine';

interface ImagePayload {
  bytes: Uint8Array;
  type: 'png' | 'jpg' | 'gif';
  width?: number;
  height?: number;
}

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
} as const;

const SUBTLE_GRID_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '475569' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
} as const;

const CELL_MARGINS = {
  top: 80,
  bottom: 80,
  left: 115,
  right: 115,
} as const;

const TIGHT_CELL_MARGINS = {
  top: 55,
  bottom: 55,
  left: 90,
  right: 90,
} as const;

const COMPACT_CELL_MARGINS = {
  top: 35,
  bottom: 35,
  left: 65,
  right: 65,
} as const;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function toSuperscript(expr: string): string {
  const map: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
    '+': '⁺',
    '-': '⁻',
    '=': '⁼',
    '(': '⁽',
    ')': '⁾',
    n: 'ⁿ',
    i: 'ⁱ',
  };
  if (/^[0-9+\-=()ni]+$/.test(expr)) {
    return expr
      .split('')
      .map((ch) => map[ch] || ch)
      .join('');
  }
  return `^(${expr})`;
}

function toSubscript(expr: string): string {
  const map: Record<string, string> = {
    '0': '₀',
    '1': '₁',
    '2': '₂',
    '3': '₃',
    '4': '₄',
    '5': '₅',
    '6': '₆',
    '7': '₇',
    '8': '₈',
    '9': '₉',
    '+': '₊',
    '-': '₋',
    '=': '₌',
    '(': '₍',
    ')': '₎',
  };
  if (/^[0-9+\-=()]+$/.test(expr)) {
    return expr
      .split('')
      .map((ch) => map[ch] || ch)
      .join('');
  }
  return `_${expr}`;
}

/**
 * Converts KaTeX / LaTeX source into clean Unicode math readable in MS Word.
 */
export function convertLatexToReadableMath(rawLatex: string): string {
  let s = decodeHtmlEntities(rawLatex || '').trim();
  if (!s) return '';

  s = s.replace(/\\left\s*/g, '').replace(/\\right\s*/g, '');
  s = s.replace(/\\(?:text|mathrm|mathbf|mathit)\{([^{}]*)\}/g, '$1');
  s = s.replace(/\\overline\{([^{}]*)\}/g, '$1\u0304');
  s = s.replace(/\\vec\{([^{}]*)\}/g, '$1\u20D7');
  s = s.replace(/\\hat\{([^{}]*)\}/g, '$1\u0302');

  s = s.replace(/\^\{?\s*\\circ\s*\}?/g, '°');
  s = s.replace(/\\degree\b/g, '°');
  s = s.replace(/\\circ\b/g, '°');

  for (let pass = 0; pass < 4; pass++) {
    s = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
    s = s.replace(/\\sqrt\[([^{}]+)\]\{([^{}]+)\}/g, '$1√($2)');
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
  }

  const replacements: Array<[RegExp, string]> = [
    [/\\times\b/g, '×'],
    [/\\div\b/g, '÷'],
    [/\\cdot\b/g, '·'],
    [/\\pm\b/g, '±'],
    [/\\mp\b/g, '∓'],
    [/\\leq?\b/g, '≤'],
    [/\\geq?\b/g, '≥'],
    [/\\neq\b/g, '≠'],
    [/\\approx\b/g, '≈'],
    [/\\equiv\b/g, '≡'],
    [/\\infty\b/g, '∞'],
    [/\\angle\b/g, '∠'],
    [/\\measuredangle\b/g, '∡'],
    [/\\triangle\b/g, '△'],
    [/\\square\b/g, '□'],
    [/\\perp\b/g, '⊥'],
    [/\\parallel\b/g, '∥'],
    [/\\cong\b/g, '≅'],
    [/\\sim\b/g, '∼'],
    [/\\therefore\b/g, '∴'],
    [/\\because\b/g, '∵'],
    [/\\in\b/g, '∈'],
    [/\\notin\b/g, '∉'],
    [/\\subset\b/g, '⊂'],
    [/\\cup\b/g, '∪'],
    [/\\cap\b/g, '∩'],
    [/\\forall\b/g, '∀'],
    [/\\exists\b/g, '∃'],
    [/\\xrightarrow(?:\[[^\]]*\])?\{([^{}]*)\}/g, '→($1)'],
    [/\\xleftarrow(?:\[[^\]]*\])?\{([^{}]*)\}/g, '←($1)'],
    [/\\rightleftharpoons\b/g, '⇌'],
    [/\\rightleftarrows\b/g, '⇄'],
    [/\\longrightarrow\b/g, '⟶'],
    [/\\rightarrow|\\to\b/g, '→'],
    [/\\leftarrow\b/g, '←'],
    [/\\leftrightarrow\b/g, '↔'],
    [/\\Rightarrow\b/g, '⇒'],
    [/\\Leftrightarrow\b/g, '⇔'],
    [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'],
    [/\\gamma\b/g, 'γ'],
    [/\\delta\b/g, 'δ'],
    [/\\Delta\b/g, 'Δ'],
    [/\\theta\b/g, 'θ'],
    [/\\lambda\b/g, 'λ'],
    [/\\mu\b/g, 'μ'],
    [/\\pi\b/g, 'π'],
    [/\\sigma\b/g, 'σ'],
    [/\\Sigma\b/g, 'Σ'],
    [/\\phi\b/g, 'φ'],
    [/\\omega\b/g, 'ω'],
    [/\\Omega\b/g, 'Ω'],
    [/\\sum\b/g, '∑'],
    [/\\prod\b/g, '∏'],
    [/\\int\b/g, '∫'],
    [/\\partial\b/g, '∂'],
    [/\\sin\b/g, 'sin'],
    [/\\cos\b/g, 'cos'],
    [/\\tan\b/g, 'tan'],
    [/\\log\b/g, 'log'],
    [/\\ln\b/g, 'ln'],
  ];

  for (const [rx, sym] of replacements) {
    s = s.replace(rx, sym);
  }

  s = s.replace(/\^\{([^{}]+)\}/g, (_, g1: string) => toSuperscript(g1));
  s = s.replace(/\^([0-9a-zA-Z+\-])/g, (_, g1: string) => toSuperscript(g1));
  s = s.replace(/_\{([^{}]+)\}/g, (_, g1: string) => toSubscript(g1));
  s = s.replace(/_([0-9a-zA-Z])/g, (_, g1: string) => toSubscript(g1));

  s = s.replace(/\\[,;:!]/g, ' ').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  return s;
}

function htmlToReadableText(html: string): string {
  if (!html) return '';
  let processed = html.replace(
    /<span\b[^>]*\bdata-latex=(["'])([\s\S]*?)\1[^>]*>[\s\S]*?<\/span>/gi,
    (_, _quote: string, latex: string) => ` ${convertLatexToReadableMath(latex)} `
  );

  processed = processed
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<t[dh][^>]*>/gi, ' ')
    .replace(/<\/t[dh]>/gi, ' | ')
    .replace(/<[^>]+>/g, '');

  return decodeHtmlEntities(decodeHtmlEntities(processed))
    .replace(/[\u00A0\u200B]+/g, ' ')
    .replace(/مسسئول/g, 'مسؤول')
    .replace(/\bgreat\s+eat\s+cities\b/gi, 'great cities')
    .replace(/(^|\n)\.\s+(?=(?:_{2,}|\.{3,}|…))/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function cssColorToHex6(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s.slice(1).toUpperCase();
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return `${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toUpperCase();
  }
  const rgbMatch = s.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  if (rgbMatch) {
    return [rgbMatch[1], rgbMatch[2], rgbMatch[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return undefined;
}

function cssBgToDocxHighlight(
  raw: string | undefined
): (typeof HighlightColor)[keyof typeof HighlightColor] | undefined {
  const hex = cssColorToHex6(raw);
  if (!hex) return undefined;
  if (hex === 'FEF08A' || hex === 'FFFF00') return HighlightColor.YELLOW;
  if (hex === 'BFDBFE' || hex === '93C5FD') return HighlightColor.CYAN;
  if (hex === 'BBF7D0' || hex === '86EFAC') return HighlightColor.GREEN;
  if (hex === 'FECDD3' || hex === 'FDA4AF') return HighlightColor.MAGENTA;
  return HighlightColor.YELLOW;
}

interface RichRunState {
  font: string;
  size: number;
  bold?: boolean;
  italics?: boolean;
  strike?: boolean;
  subScript?: boolean;
  superScript?: boolean;
  color?: string;
  highlight?: (typeof HighlightColor)[keyof typeof HighlightColor];
  underlineType?: (typeof UnderlineType)[keyof typeof UnderlineType];
  underlineColor?: string;
}

function mapCssUnderlineToDocx(
  styleStr: string,
  thickStr: string
): (typeof UnderlineType)[keyof typeof UnderlineType] {
  if (styleStr === 'double') return UnderlineType.DOUBLE;
  if (styleStr === 'dotted') return UnderlineType.DOTTED;
  if (styleStr === 'dashed') return UnderlineType.DASH;
  if (styleStr === 'wavy') return UnderlineType.WAVE;
  if (thickStr === '3px') return UnderlineType.THICK;
  return UnderlineType.SINGLE;
}

function deriveNextStateFromElement(el: HTMLElement, state: RichRunState): RichRunState {
  const tag = el.tagName.toLowerCase();
  const next: RichRunState = { ...state };
  if (tag === 'b' || tag === 'strong' || tag === 'th') next.bold = true;
  if (tag === 'i' || tag === 'em') next.italics = true;
  if (tag === 's' || tag === 'strike' || tag === 'del') next.strike = true;
  if (tag === 'sub') next.subScript = true;
  if (tag === 'sup') next.superScript = true;
  if (tag === 'u') next.underlineType = next.underlineType || UnderlineType.SINGLE;
  if (tag === 'code' || tag === 'pre') next.font = 'Courier New';

  if (tag === 'font') {
    const c = cssColorToHex6(el.getAttribute('color') || undefined);
    if (c) next.color = c;
    const f = el.getAttribute('face');
    if (f) next.font = f.split(',')[0].trim();
    const sAttr = el.getAttribute('size')?.trim();
    if (sAttr) {
      const legacyHalfPtMap: Record<string, number> = {
        '1': 18,
        '2': 21,
        '3': 24,
        '4': 28,
        '5': 36,
        '6': 48,
        '7': 64,
      };
      if (legacyHalfPtMap[sAttr]) {
        next.size = legacyHalfPtMap[sAttr];
      }
    }
  }

  const st = el.style;
  if (st) {
    const col = cssColorToHex6(st.color);
    if (col) next.color = col;
    const bg = cssBgToDocxHighlight(st.backgroundColor);
    if (bg) next.highlight = bg;
    if (st.fontFamily) {
      const primary = st.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
      if (primary) next.font = primary;
    }
    if (st.fontSize) {
      const ptM = st.fontSize.match(/^(\d+(?:\.\d+)?)pt$/i);
      const pxM = st.fontSize.match(/^(\d+(?:\.\d+)?)px$/i);
      if (ptM) next.size = Math.max(14, Math.min(72, Math.round(Number(ptM[1]) * 2)));
      else if (pxM) next.size = Math.max(14, Math.min(72, Math.round(Number(pxM[1]) * 1.5)));
    }
    if (st.fontWeight) {
      const numW = Number(st.fontWeight);
      if (st.fontWeight === 'bold' || (Number.isFinite(numW) && numW >= 600)) {
        next.bold = true;
      } else if (st.fontWeight === 'normal' || (Number.isFinite(numW) && numW < 600)) {
        next.bold = false;
      }
    }
    if (st.fontStyle === 'italic') next.italics = true;
    const decoLine = (st.textDecorationLine || st.textDecoration || '').toLowerCase();
    if (decoLine.includes('underline')) {
      next.underlineType = mapCssUnderlineToDocx(
        (st.textDecorationStyle || 'solid').toLowerCase(),
        (st.textDecorationThickness || '').toLowerCase()
      );
      const uCol = cssColorToHex6(st.textDecorationColor);
      if (uCol) next.underlineColor = uCol;
    }
    if (decoLine.includes('line-through')) next.strike = true;
  }
  return next;
}

function htmlNodesToRuns(nodes: ChildNode[], initialState: RichRunState, lockSize = false): TextRun[] {
  const runs: TextRun[] = [];
  let hasOutput = false;

  const pushText = (text: string, state: RichRunState) => {
    const clean = text
      .replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
      .replace(/[\u00A0\u200B]+/g, ' ');
    if (!clean) return;
    hasOutput = true;
    runs.push(
      new TextRun({
        text: clean,
        font: state.font,
        size: lockSize ? initialState.size : state.size,
        bold: state.bold,
        italics: state.italics,
        strike: state.strike,
        subScript: state.subScript,
        superScript: state.superScript,
        color: state.color,
        highlight: state.highlight,
        underline: state.underlineType
          ? { type: state.underlineType, color: state.underlineColor || state.color }
          : undefined,
      })
    );
  };

  const walk = (node: ChildNode, state: RichRunState) => {
    if (node.nodeType === Node.TEXT_NODE) {
      pushText(node.textContent || '', state);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    const latex = el.getAttribute('data-latex');
    if (latex !== null) {
      pushText(` ${convertLatexToReadableMath(latex)} `, state);
      return;
    }
    if (tag === 'br') {
      if (hasOutput) runs.push(new TextRun({ text: '', break: 1 }));
      return;
    }
    if (tag === 'img') return;

    const next = deriveNextStateFromElement(el, state);
    const isBlock = tag === 'p' || tag === 'div' || tag === 'li' || tag === 'tr';
    if (isBlock && hasOutput) {
      runs.push(new TextRun({ text: '', break: 1 }));
    }
    if (tag === 'li') {
      pushText('• ', next);
    }

    Array.from(el.childNodes).forEach((child) => walk(child, next));
  };

  nodes.forEach((child) => walk(child, initialState));
  return runs;
}

function htmlToDocxTextRuns(
  html: string,
  base: { font: string; size: number; bold?: boolean; italics?: boolean; color?: string; lockSize?: boolean }
): TextRun[] {
  if (!html || !html.trim()) return [];
  if (typeof DOMParser === 'undefined') {
    const plain = htmlToReadableText(html);
    return plain
      ? [
          new TextRun({
            text: plain,
            font: base.font,
            size: base.size,
            bold: base.bold,
            italics: base.italics,
            color: base.color,
          }),
        ]
      : [];
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const runs = htmlNodesToRuns(
    Array.from(doc.body.childNodes),
    {
      font: base.font,
      size: base.size,
      bold: base.bold,
      italics: base.italics,
      color: base.color,
    },
    Boolean(base.lockSize)
  );

  if (runs.length === 0) {
    const fallback = htmlToReadableText(html);
    if (fallback) {
      runs.push(
        new TextRun({
          text: fallback,
          font: base.font,
          size: base.size,
          bold: base.bold,
          italics: base.italics,
          color: base.color,
        })
      );
    }
  }
  return runs;
}

/**
 * Lightweight HTML Table regex converter for Node / headless verification when DOMParser is absent,
 * plus full DOMParser rich block converter (Paragraph + real styled Table + Pre + Blockquote).
 */
function resolveCustomDocxTableBorders(
  borderPreset: string | undefined,
  borderColorHex: string | undefined
) {
  const bColor = borderColorHex || '475569';
  if (borderPreset === 'outer_only') {
    return {
      top: { style: BorderStyle.SINGLE, size: 8, color: bColor },
      bottom: { style: BorderStyle.SINGLE, size: 8, color: bColor },
      left: { style: BorderStyle.SINGLE, size: 8, color: bColor },
      right: { style: BorderStyle.SINGLE, size: 8, color: bColor },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    };
  }
  if (borderPreset === 'dashed') {
    return {
      top: { style: BorderStyle.DASHED, size: 6, color: bColor },
      bottom: { style: BorderStyle.DASHED, size: 6, color: bColor },
      left: { style: BorderStyle.DASHED, size: 6, color: bColor },
      right: { style: BorderStyle.DASHED, size: 6, color: bColor },
      insideHorizontal: { style: BorderStyle.DASHED, size: 4, color: bColor },
      insideVertical: { style: BorderStyle.DASHED, size: 4, color: bColor },
    };
  }
  if (borderPreset === 'horizontal_minimal') {
    return {
      top: { style: BorderStyle.SINGLE, size: 10, color: bColor },
      bottom: { style: BorderStyle.SINGLE, size: 10, color: bColor },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: bColor },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    };
  }
  return {
    top: { style: BorderStyle.SINGLE, size: 8, color: bColor },
    bottom: { style: BorderStyle.SINGLE, size: 8, color: bColor },
    left: { style: BorderStyle.SINGLE, size: 8, color: bColor },
    right: { style: BorderStyle.SINGLE, size: 8, color: bColor },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: bColor },
    insideVertical: { style: BorderStyle.SINGLE, size: 4, color: bColor },
  };
}

function regexTableHtmlToDocx(
  tableHtml: string,
  opts: { font: string; size: number; isRtl: boolean; softShadeHex: string }
): Table | null {
  const rowMatches = tableHtml.match(/<tr\b[\s\S]*?<\/tr>/gi);
  if (!rowMatches || rowMatches.length === 0) return null;

  const borderStyleM = tableHtml.match(/\bdata-border-style\s*=\s*["']([^"']+)["']/i);
  const borderColorM = tableHtml.match(/\bdata-border-color\s*=\s*["']([^"']+)["']/i);
  const borderPreset = borderStyleM?.[1];
  const borderColorHex = cssColorToHex6(borderColorM?.[1]);
  const tableBorders =
    borderPreset || borderColorHex
      ? resolveCustomDocxTableBorders(borderPreset, borderColorHex)
      : SUBTLE_GRID_BORDERS;

  const rows: TableRow[] = [];
  rowMatches.forEach((rowHtml, rIdx) => {
    const cellMatches = rowHtml.match(/<t[hd]\b[\s\S]*?<\/t[hd]>/gi);
    if (!cellMatches || cellMatches.length === 0) return;
    const isHeaderRow = rIdx === 0 && /<th\b/i.test(rowHtml);
    const cells = cellMatches.map((cellHtml) => {
      const isTh = /^<th\b/i.test(cellHtml);
      const colSpanM = cellHtml.match(/\bcolspan\s*=\s*["']?(\d+)/i);
      const rowSpanM = cellHtml.match(/\browspan\s*=\s*["']?(\d+)/i);
      const colSpan = colSpanM ? Math.max(1, Number(colSpanM[1])) : undefined;
      const rowSpan = rowSpanM ? Math.max(1, Number(rowSpanM[1])) : undefined;
      const styleM = cellHtml.match(/\bstyle\s*=\s*["']([^"']*)["']/i);
      const styleStr = styleM?.[1] || '';
      const bgM = styleStr.match(/(?:^|;)\s*background-color\s*:\s*([^;]+)/i);
      const fgM = styleStr.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
      const alignM = styleStr.match(/(?:^|;)\s*text-align\s*:\s*([^;]+)/i);
      const weightBold = /(?:^|;)\s*font-weight\s*:\s*(?:bold|[6-9]\d{2})/i.test(styleStr);

      const cellBg =
        cssColorToHex6(bgM?.[1]) ||
        (borderPreset === 'striped' && !isTh && rIdx % 2 === 1 ? 'F8FAFC' : undefined) ||
        (isTh || isHeaderRow ? opts.softShadeHex : undefined);
      const cellFg = cssColorToHex6(fgM?.[1]) || '0F172A';
      const cellAlign = alignM?.[1]
        ? mapCssTextAlign(alignM[1], null, opts.isRtl)
        : isTh || isHeaderRow
        ? AlignmentType.CENTER
        : opts.isRtl
        ? AlignmentType.RIGHT
        : AlignmentType.LEFT;

      const text = htmlToReadableText(cellHtml.replace(/^<t[hd][^>]*>|<\/t[hd]>$/gi, ''));
      return new TableCell({
        columnSpan: colSpan && colSpan > 1 ? colSpan : undefined,
        rowSpan: rowSpan && rowSpan > 1 ? rowSpan : undefined,
        margins: COMPACT_CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        shading: cellBg ? { fill: cellBg, type: ShadingType.CLEAR, color: 'auto' } : undefined,
        borders:
          borderPreset === 'outer_only' && (isTh || isHeaderRow)
            ? {
                bottom: {
                  style: BorderStyle.SINGLE,
                  size: 8,
                  color: borderColorHex || '475569',
                },
              }
            : undefined,
        children: [
          new Paragraph({
            bidirectional: opts.isRtl,
            alignment: cellAlign,
            children: [
              new TextRun({
                text: text || ' ',
                bold: isTh || isHeaderRow || weightBold,
                size: Math.max(17, opts.size - 1),
                font: opts.font,
                color: cellFg,
              }),
            ],
          }),
        ],
      });
    });
    if (cells.length > 0) {
      rows.push(new TableRow({ cantSplit: true, children: cells }));
    }
  });

  if (rows.length === 0) return null;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    visuallyRightToLeft: opts.isRtl,
    borders: tableBorders,
    rows,
  });
}

function htmlHasRichBlockNodes(html: string): boolean {
  return /<(table|pre|blockquote|ol|ul)\b/i.test(html || '');
}

function splitHtmlWithTablesFallback(
  html: string,
  opts: {
    font: string;
    size: number;
    bold?: boolean;
    color?: string;
    isRtl: boolean;
    softShadeHex: string;
    indentStart?: number;
  }
): Array<Paragraph | Table> {
  const parts = html.split(/(<table\b[\s\S]*?<\/table>)/gi).filter((p) => p && p.trim());
  const out: Array<Paragraph | Table> = [];
  for (const part of parts) {
    if (/^<table\b/i.test(part)) {
      const tbl = regexTableHtmlToDocx(part, opts);
      if (tbl) out.push(tbl);
    } else {
      const text = htmlToReadableText(part);
      if (text) {
        out.push(
          new Paragraph({
            bidirectional: opts.isRtl,
            alignment: opts.isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            indent: opts.indentStart ? { start: opts.indentStart } : undefined,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text,
                font: opts.font,
                size: opts.size,
                bold: opts.bold,
                color: opts.color,
              }),
            ],
          })
        );
      }
    }
  }
  return out;
}

function mapCssTextAlign(
  align: string | undefined,
  dirAttr: string | null,
  defaultIsRtl: boolean
): (typeof AlignmentType)[keyof typeof AlignmentType] {
  const a = (align || '').trim().toLowerCase();
  if (a === 'center') return AlignmentType.CENTER;
  if (a === 'justify') return AlignmentType.JUSTIFIED;
  if (a === 'left') return AlignmentType.LEFT;
  if (a === 'right') return AlignmentType.RIGHT;
  if (dirAttr === 'ltr') return AlignmentType.LEFT;
  if (dirAttr === 'rtl') return AlignmentType.RIGHT;
  return defaultIsRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
}

function domTableToDocx(
  tableEl: HTMLTableElement,
  opts: { font: string; size: number; isRtl: boolean; softShadeHex: string }
): Table | null {
  const trs = Array.from(tableEl.querySelectorAll('tr'));
  if (trs.length === 0) return null;

  const borderPreset = tableEl.getAttribute('data-border-style') || undefined;
  const borderColorHex = cssColorToHex6(tableEl.getAttribute('data-border-color') || undefined);
  const tableBorders =
    borderPreset || borderColorHex
      ? resolveCustomDocxTableBorders(borderPreset, borderColorHex)
      : SUBTLE_GRID_BORDERS;

  const rows: TableRow[] = [];
  trs.forEach((tr, rIdx) => {
    const cellEls = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === 'td' || c.tagName.toLowerCase() === 'th'
    ) as HTMLTableCellElement[];
    if (cellEls.length === 0) return;

    const inThead = tr.parentElement?.tagName.toLowerCase() === 'thead';
    const cells = cellEls.map((cellEl) => {
      const isTh = cellEl.tagName.toLowerCase() === 'th' || inThead;
      const colSpan = Math.max(1, Number(cellEl.getAttribute('colspan') || '1') || 1);
      const rowSpan = Math.max(1, Number(cellEl.getAttribute('rowspan') || '1') || 1);
      const cellBg =
        cssColorToHex6(cellEl.style?.backgroundColor) ||
        (borderPreset === 'striped' && !isTh && rIdx % 2 === 1 ? 'F8FAFC' : undefined) ||
        (isTh ? opts.softShadeHex : undefined);
      const cellFg = cssColorToHex6(cellEl.style?.color) || '0F172A';
      const cellBold =
        isTh ||
        cellEl.style?.fontWeight === 'bold' ||
        Number(cellEl.style?.fontWeight || 0) >= 600;
      const cellAlign = mapCssTextAlign(
        cellEl.style?.textAlign,
        cellEl.getAttribute('dir'),
        opts.isRtl
      );
      const runs = htmlNodesToRuns(Array.from(cellEl.childNodes), {
        font: opts.font,
        size: Math.max(17, opts.size - 1),
        bold: cellBold,
        color: cellFg,
      });
      return new TableCell({
        columnSpan: colSpan > 1 ? colSpan : undefined,
        rowSpan: rowSpan > 1 ? rowSpan : undefined,
        margins: COMPACT_CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        shading: cellBg ? { fill: cellBg, type: ShadingType.CLEAR, color: 'auto' } : undefined,
        borders:
          borderPreset === 'outer_only' && isTh
            ? {
                bottom: {
                  style: BorderStyle.SINGLE,
                  size: 8,
                  color: borderColorHex || '475569',
                },
              }
            : undefined,
        children: [
          new Paragraph({
            bidirectional: opts.isRtl,
            alignment:
              cellEl.style?.textAlign || cellEl.getAttribute('dir')
                ? cellAlign
                : isTh
                ? AlignmentType.CENTER
                : opts.isRtl
                ? AlignmentType.RIGHT
                : AlignmentType.LEFT,
            children: runs.length > 0 ? runs : [new TextRun({ text: ' ', font: opts.font, size: 18 })],
          }),
        ],
      });
    });

    if (cells.length > 0) {
      rows.push(new TableRow({ cantSplit: true, children: cells }));
    }
  });

  if (rows.length === 0) return null;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    visuallyRightToLeft: opts.isRtl,
    borders: tableBorders,
    rows,
  });
}

function htmlToDocxBlocks(
  html: string,
  opts: {
    font: string;
    size: number;
    bold?: boolean;
    color?: string;
    isRtl: boolean;
    softShadeHex: string;
    accentHex: string;
    indentStart?: number;
  }
): Array<Paragraph | Table> {
  if (!html || !html.trim()) return [];
  if (typeof DOMParser === 'undefined') {
    return splitHtmlWithTablesFallback(html, opts);
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks: Array<Paragraph | Table> = [];
  let inlineBuffer: ChildNode[] = [];

  const flushInline = () => {
    if (inlineBuffer.length === 0) return;
    const runs = htmlNodesToRuns(inlineBuffer, {
      font: opts.font,
      size: opts.size,
      bold: opts.bold,
      color: opts.color,
    });
    inlineBuffer = [];
    if (runs.length > 0) {
      blocks.push(
        new Paragraph({
          bidirectional: opts.isRtl,
          alignment: opts.isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: opts.indentStart ? { start: opts.indentStart } : undefined,
          spacing: { after: 55 },
          children: runs,
        })
      );
    }
  };

  const processNode = (node: ChildNode) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent || '').trim()) {
        inlineBuffer.push(node);
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'table') {
      flushInline();
      const tbl = domTableToDocx(el as HTMLTableElement, opts);
      if (tbl) blocks.push(tbl);
      return;
    }

    if (tag === 'pre') {
      flushInline();
      const codeText = (el.textContent || '').replace(/\u200B/g, '').trimEnd();
      if (codeText) {
        const codeLines = codeText.split('\n');
        const runs: TextRun[] = [];
        codeLines.forEach((line, i) => {
          runs.push(
            new TextRun({
              text: line || ' ',
              font: 'Courier New',
              size: Math.max(17, opts.size - 2),
              color: '0F172A',
              break: i > 0 ? 1 : undefined,
            })
          );
        });
        blocks.push(
          new Paragraph({
            bidirectional: false,
            alignment: AlignmentType.LEFT,
            indent: opts.indentStart ? { start: opts.indentStart } : undefined,
            spacing: { before: 50, after: 70 },
            shading: { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' },
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              left: { style: BorderStyle.SINGLE, size: 12, color: opts.accentHex },
              right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            },
            children: runs,
          })
        );
      }
      return;
    }

    if (tag === 'blockquote') {
      flushInline();
      const runs = htmlNodesToRuns(Array.from(el.childNodes), {
        font: opts.font,
        size: opts.size,
        italics: true,
        color: '334155',
      });
      if (runs.length > 0) {
        blocks.push(
          new Paragraph({
            bidirectional: opts.isRtl,
            alignment: mapCssTextAlign(el.style?.textAlign, el.getAttribute('dir'), opts.isRtl),
            indent: { start: (opts.indentStart || 0) + 240 },
            spacing: { before: 40, after: 60 },
            border: {
              left: !opts.isRtl
                ? { style: BorderStyle.SINGLE, size: 14, color: opts.accentHex }
                : undefined,
              right: opts.isRtl
                ? { style: BorderStyle.SINGLE, size: 14, color: opts.accentHex }
                : undefined,
            },
            children: runs,
          })
        );
      }
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      flushInline();
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
      items.forEach((li, liIdx) => {
        const prefix = tag === 'ol' ? `${liIdx + 1}. ` : '• ';
        const liEl = li as HTMLElement;
        const runs = htmlNodesToRuns(Array.from(liEl.childNodes), {
          font: opts.font,
          size: opts.size,
          bold: opts.bold,
          color: opts.color,
        });
        if (runs.length > 0) {
          blocks.push(
            new Paragraph({
              bidirectional: opts.isRtl,
              alignment: mapCssTextAlign(liEl.style?.textAlign, liEl.getAttribute('dir'), opts.isRtl),
              indent: { start: (opts.indentStart || 0) + 220 },
              spacing: { after: 35 },
              children: [
                new TextRun({ text: prefix, bold: true, font: opts.font, size: opts.size }),
                ...runs,
              ],
            })
          );
        }
      });
      return;
    }

    if (tag === 'p' || tag === 'div' || /^h[1-6]$/.test(tag)) {
      if (el.querySelector('table, pre, ul, ol, blockquote')) {
        flushInline();
        Array.from(el.childNodes).forEach((ch) => processNode(ch));
        flushInline();
        return;
      }
      flushInline();
      const runs = htmlNodesToRuns(Array.from(el.childNodes), {
        font: opts.font,
        size: /^h[1-3]$/.test(tag) ? Math.min(32, opts.size + 2) : opts.size,
        bold: /^h[1-6]$/.test(tag) ? true : opts.bold,
        color: opts.color,
      });
      if (runs.length > 0) {
        const dirAttr = el.getAttribute('dir');
        const pIsRtl = dirAttr === 'ltr' ? false : dirAttr === 'rtl' ? true : opts.isRtl;
        blocks.push(
          new Paragraph({
            bidirectional: pIsRtl,
            alignment: mapCssTextAlign(el.style?.textAlign, dirAttr, pIsRtl),
            indent: opts.indentStart ? { start: opts.indentStart } : undefined,
            spacing: { after: 55 },
            children: runs,
          })
        );
      }
      return;
    }

    inlineBuffer.push(node);
  };

  Array.from(doc.body.childNodes).forEach((ch) => processNode(ch));
  flushInline();
  return blocks;
}

/**
 * Extracts exact pixel dimensions from PNG / JPEG / GIF binary headers (works in Browser & Node).
 */
export function extractImageDimensions(
  bytes: Uint8Array,
  type: 'png' | 'jpg' | 'gif'
): { width: number; height: number } | undefined {
  try {
    if (type === 'png' && bytes.length >= 24) {
      // PNG signature 89 50 4E 47 0D 0A 1A 0A + IHDR
      if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const w = view.getUint32(16, false);
        const h = view.getUint32(20, false);
        if (w > 0 && h > 0 && w < 20000 && h < 20000) return { width: w, height: h };
      }
    }
    if (type === 'gif' && bytes.length >= 10) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const w = view.getUint16(6, true);
      const h = view.getUint16(8, true);
      if (w > 0 && h > 0) return { width: w, height: h };
    }
    if (type === 'jpg' && bytes.length >= 4) {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) {
          i++;
          continue;
        }
        const marker = bytes[i + 1];
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          i += 2;
          continue;
        }
        const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
        if (segLen < 2) break;
        const isSof =
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf);
        if (isSof && i + 8 < bytes.length) {
          const h = (bytes[i + 5] << 8) | bytes[i + 6];
          const w = (bytes[i + 7] << 8) | bytes[i + 8];
          if (w > 0 && h > 0) return { width: w, height: h };
        }
        i += 2 + segLen;
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function fitImageDimensions(
  payload: ImagePayload,
  targetWidth: number,
  maxHeight?: number
): { width: number; height: number } {
  const natW = payload.width;
  const natH = payload.height;
  if (natW && natH && natW > 0 && natH > 0) {
    const ratio = natH / natW;
    let w = Math.max(16, Math.round(targetWidth));
    let h = Math.max(12, Math.round(w * ratio));
    if (maxHeight && h > maxHeight) {
      h = Math.round(maxHeight);
      w = Math.max(16, Math.round(h / ratio));
    }
    return { width: w, height: h };
  }
  const h = Math.round(targetWidth * 0.65);
  return {
    width: Math.round(targetWidth),
    height: maxHeight ? Math.min(maxHeight, h) : h,
  };
}

function dataUrlToPayload(dataUrl: string): ImagePayload | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/') || !dataUrl.includes(',')) return null;
  const header = dataUrl.slice(5, dataUrl.indexOf(',')).toLowerCase();
  let type: 'png' | 'jpg' | 'gif' = 'png';
  if (header.includes('jpeg') || header.includes('jpg')) type = 'jpg';
  else if (header.includes('gif')) type = 'gif';
  else if (!header.includes('png')) return null;

  const base64 = dataUrl.split(',')[1];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const dims = extractImageDimensions(bytes, type);
  return { bytes, type, width: dims?.width, height: dims?.height };
}

async function rasterizeImageUrlToPng(url: string): Promise<ImagePayload | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 300;
        const h = img.naturalHeight || img.height || 200;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const payload = dataUrlToPayload(canvas.toDataURL('image/png'));
        if (payload) {
          payload.width = w;
          payload.height = h;
        }
        resolve(payload);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function resolveImageUrlToPayload(url?: string): Promise<ImagePayload | null> {
  if (!url || !url.trim()) return null;
  try {
    if (url.startsWith('data:image/')) {
      const direct = dataUrlToPayload(url);
      if (direct) return direct;
      return await rasterizeImageUrlToPng(url);
    }

    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (
      contentType.includes('png') ||
      contentType.includes('jpeg') ||
      contentType.includes('jpg') ||
      contentType.includes('gif')
    ) {
      const buf = await res.arrayBuffer();
      const type: 'png' | 'jpg' | 'gif' =
        contentType.includes('jpeg') || contentType.includes('jpg')
          ? 'jpg'
          : contentType.includes('gif')
          ? 'gif'
          : 'png';
      const bytes = new Uint8Array(buf);
      const dims = extractImageDimensions(bytes, type);
      return { bytes, type, width: dims?.width, height: dims?.height };
    }
    return await rasterizeImageUrlToPng(url);
  } catch {
    return null;
  }
}

async function resolveQuestionFigure(q: Question): Promise<ImagePayload | null> {
  if (q.geometryScene) {
    try {
      const dataUrl = await renderGeometrySceneToPngDataUrl(q.geometryScene);
      if (dataUrl) return dataUrlToPayload(dataUrl);
    } catch {
      return null;
    }
  }
  if (q.physicsScene) {
    try {
      const dataUrl = await renderPhysicsSceneToPngDataUrl(q.physicsScene);
      if (dataUrl) return dataUrlToPayload(dataUrl);
    } catch {
      return null;
    }
  }
  if (q.chemistryScene) {
    try {
      const dataUrl = await renderChemistrySceneToPngDataUrl(q.chemistryScene);
      if (dataUrl) return dataUrlToPayload(dataUrl);
    } catch {
      return null;
    }
  }
  if (q.algebraScene) {
    try {
      const dataUrl = await renderAlgebraSceneToPngDataUrl(q.algebraScene);
      if (dataUrl) return dataUrlToPayload(dataUrl);
    } catch {
      return null;
    }
  }
  if (q.imageUrl) {
    return await resolveImageUrlToPayload(q.imageUrl);
  }
  return null;
}

function mapPageBorders(borderStyle: BorderFrameStyle | undefined, accentHex: string) {
  switch (borderStyle) {
    case 'classic_double':
    case 'ornate_official':
    case 'royal_double_box':
    case 'engraved_double':
    case 'harvard_classic_inset': {
      const side = { style: BorderStyle.DOUBLE, size: 12, color: accentHex, space: 16 };
      return { pageBorders: { top: side, bottom: side, left: side, right: side } };
    }
    case 'academic_single':
    case 'modern_corner':
    case 'shadow_official':
    case 'ribbon_frame':
    case 'corner_brackets':
    case 'inner_hairline_box': {
      const side = { style: BorderStyle.SINGLE, size: 12, color: accentHex, space: 16 };
      return { pageBorders: { top: side, bottom: side, left: side, right: side } };
    }
    case 'side_accent_bar': {
      const thickSide = { style: BorderStyle.SINGLE, size: 24, color: accentHex, space: 16 };
      const thinSide = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 16 };
      return { pageBorders: { top: thinSide, bottom: thinSide, left: thickSide, right: thickSide } };
    }
    case 'editorial_rule_sides': {
      const hSide = { style: BorderStyle.SINGLE, size: 18, color: accentHex, space: 16 };
      const vSide = { style: BorderStyle.SINGLE, size: 6, color: '475569', space: 16 };
      return { pageBorders: { top: hSide, bottom: hSide, left: vSide, right: vSide } };
    }
    case 'dotted_worksheet': {
      const side = { style: BorderStyle.DASHED, size: 8, color: '334155', space: 16 };
      return { pageBorders: { top: side, bottom: side, left: side, right: side } };
    }
    case 'header_rule_double':
    case 'top_bottom_accent':
    case 'minimal_footer_rule': {
      const side = { style: BorderStyle.DOUBLE, size: 8, color: accentHex, space: 16 };
      return { pageBorders: { top: side, bottom: side } };
    }
    default:
      return undefined;
  }
}

function buildBalancedHeaderBoxesTable(
  boxes: HeaderBox[],
  isRtl: boolean,
  baseFont: string,
  accentHex: string,
  softShadeHex: string,
  topBorderConnected = true
): Table | null {
  if (!boxes || boxes.length === 0) return null;
  const len = boxes.length;
  const cols = len === 1 ? 1 : len === 2 || len === 4 ? 2 : 3;
  const rows: TableRow[] = [];

  for (let i = 0; i < len; i += cols) {
    const chunk = boxes.slice(i, i + cols);
    rows.push(
      new TableRow({
        cantSplit: true,
        children: chunk.map((box, idx) => {
          const isLastInShortRow = idx === chunk.length - 1 && chunk.length < cols;
          const span = isLastInShortRow ? cols - chunk.length + 1 : 1;
          const cellWidth = Math.round((100 / cols) * span);
          return new TableCell({
            width: { size: cellWidth, type: WidthType.PERCENTAGE },
            columnSpan: span > 1 ? span : undefined,
            margins: TIGHT_CELL_MARGINS,
            verticalAlign: VerticalAlign.CENTER,
            shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                bidirectional: isRtl,
                alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                children: [
                  new TextRun({
                    text: `${box.label}: `,
                    bold: true,
                    size: 19,
                    font: baseFont,
                    color: '0F172A',
                  }),
                  new TextRun({
                    text: box.value || '________',
                    size: 19,
                    font: baseFont,
                    color: '334155',
                  }),
                ],
              }),
            ],
          });
        }),
      })
    );
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    visuallyRightToLeft: isRtl,
    borders: {
      ...SUBTLE_GRID_BORDERS,
      top: topBorderConnected
        ? { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
        : { style: BorderStyle.SINGLE, size: 6, color: accentHex },
      left: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
      right: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
      bottom: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
    },
    rows,
  });
}

function buildExaminerMarksGridTable(
  questions: Question[],
  isRtl: boolean,
  baseFont: string,
  accentHex: string,
  softShadeHex: string
): Table | null {
  if (!questions || questions.length === 0) return null;
  const slice = questions.slice(0, 10);
  const totalMarks = questions.reduce((acc, q) => acc + Number(q.marks || 0), 0);
  const colPctLabel = 24;
  const colPctTotal = 12;
  const colPctQ = Math.max(5, Math.floor((100 - colPctLabel - colPctTotal) / slice.length));

  const headerCells: TableCell[] = [
    new TableCell({
      width: { size: colPctLabel, type: WidthType.PERCENTAGE },
      margins: COMPACT_CELL_MARGINS,
      shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
      verticalAlign: VerticalAlign.CENTER,
      children: [
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [
            new TextRun({
              text: isRtl ? 'رقم السؤال' : 'Question',
              bold: true,
              size: 17,
              font: baseFont,
              color: '0F172A',
            }),
          ],
        }),
      ],
    }),
    ...slice.map((_, qIdx) =>
      new TableCell({
        width: { size: colPctQ, type: WidthType.PERCENTAGE },
        margins: COMPACT_CELL_MARGINS,
        shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            bidirectional: isRtl,
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: isRtl ? `س${qIdx + 1}` : `Q${qIdx + 1}`,
                bold: true,
                size: 17,
                font: baseFont,
                color: '0F172A',
              }),
            ],
          }),
        ],
      })
    ),
    new TableCell({
      width: { size: colPctTotal, type: WidthType.PERCENTAGE },
      margins: COMPACT_CELL_MARGINS,
      shading: { fill: 'E2E8F0', type: ShadingType.CLEAR, color: 'auto' },
      verticalAlign: VerticalAlign.CENTER,
      children: [
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: isRtl ? 'المجموع' : 'Total',
              bold: true,
              size: 17,
              font: baseFont,
              color: '0F172A',
            }),
          ],
        }),
      ],
    }),
  ];

  const scoreCells: TableCell[] = [
    new TableCell({
      margins: COMPACT_CELL_MARGINS,
      verticalAlign: VerticalAlign.CENTER,
      children: [
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [
            new TextRun({
              text: isRtl ? 'الدرجة المستحقة / العظمى' : 'Score / Max',
              bold: true,
              size: 17,
              font: baseFont,
              color: '0F172A',
            }),
          ],
        }),
      ],
    }),
    ...slice.map((q) =>
      new TableCell({
        margins: COMPACT_CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            bidirectional: isRtl,
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `__ / ${q.marks}`,
                size: 17,
                font: baseFont,
                color: '334155',
              }),
            ],
          }),
        ],
      })
    ),
    new TableCell({
      margins: COMPACT_CELL_MARGINS,
      verticalAlign: VerticalAlign.CENTER,
      children: [
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: `__ / ${totalMarks}`,
              bold: true,
              size: 17,
              font: baseFont,
              color: '0F172A',
            }),
          ],
        }),
      ],
    }),
  ];

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    visuallyRightToLeft: isRtl,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
      bottom: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
      left: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
      right: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
    },
    rows: [
      new TableRow({ cantSplit: true, children: headerCells }),
      new TableRow({ cantSplit: true, children: scoreCells }),
    ],
  });
}

function buildExamHeaderDocxNodes(params: {
  exam: ExamFolder;
  version: ExamVersion | null;
  versionTitle: string;
  showInstitution: boolean;
  showExamTitle: boolean;
  showConfidentiality: boolean;
  showVersionBadge: boolean;
  showBarcode: boolean;
  isSquareBarcode: boolean;
  isRtl: boolean;
  baseFont: string;
  accentHex: string;
  softShadeHex: string;
  logoPayload: ImagePayload | null;
  barcodePayload: ImagePayload | null;
}): Array<Paragraph | Table> {
  const {
    exam,
    version,
    versionTitle,
    showInstitution,
    showExamTitle,
    showConfidentiality,
    showVersionBadge,
    showBarcode,
    isSquareBarcode,
    isRtl,
    baseFont,
    accentHex,
    softShadeHex,
    logoPayload,
    barcodePayload,
  } = params;
  const tpl = exam.template;
  const headerLayout = tpl.headerLayout || 'three_column';
  const headerBoxes = Array.isArray(tpl.headerBoxes) ? tpl.headerBoxes : [];
  const totalMarksVal = version ? version.totalMarks : exam.totalMarks;
  const nodes: Array<Paragraph | Table> = [];

  const makeBarcodeRuns = (targetWidth: number, targetHeight: number) =>
    barcodePayload
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: barcodePayload.bytes,
                transformation: fitImageDimensions(barcodePayload, targetWidth, targetHeight + 12),
                type: barcodePayload.type,
              }),
            ],
          }),
        ]
      : [];

  const makeLogoRun = (sizePx: number) =>
    logoPayload
      ? new ImageRun({
          data: logoPayload.bytes,
          transformation: fitImageDimensions(logoPayload, sizePx, sizePx),
          type: logoPayload.type,
        })
      : null;

  // 1) Sovereign Crest Bar (Innovative Architectural Header)
  if (headerLayout === 'sovereign_crest_bar') {
    const instLabel = showInstitution
      ? tpl.institutionName
      : isRtl
      ? 'الامتحان الرسمي المعتمد'
      : 'OFFICIAL EXAMINATION AUTHORITY';
    const rightRibbonParts = [
      showConfidentiality ? tpl.confidentialityLabel : '',
      showVersionBadge ? `[ ${versionTitle} ]` : '',
    ].filter(Boolean);

    const ribbonRow = new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          columnSpan: 2,
          margins: TIGHT_CELL_MARGINS,
          shading: { fill: accentHex, type: ShadingType.CLEAR, color: 'auto' },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              bidirectional: isRtl,
              alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
              children: [
                new TextRun({
                  text: `▪  ${instLabel}`,
                  bold: true,
                  size: 20,
                  font: baseFont,
                  color: 'FFFFFF',
                }),
                ...(rightRibbonParts.length > 0
                  ? [
                      new TextRun({
                        text: `     —     ${rightRibbonParts.join('   |   ')}`,
                        bold: true,
                        size: 18,
                        font: baseFont,
                        color: 'E2E8F0',
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        }),
      ],
    });

    const identityParas: Paragraph[] = [];
    if (logoPayload) {
      const logoRun = makeLogoRun(46);
      if (logoRun) {
        identityParas.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            spacing: { after: 40 },
            children: [
              logoRun,
              ...(showExamTitle
                ? [
                    new TextRun({
                      text: `   ${tpl.examTitle || exam.title}`,
                      bold: true,
                      size: 28,
                      font: baseFont,
                      color: '0F172A',
                    }),
                  ]
                : []),
            ],
          })
        );
      }
    } else if (showExamTitle) {
      identityParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: { after: 35 },
          children: [
            new TextRun({
              text: tpl.examTitle || exam.title,
              bold: true,
              size: 28,
              font: baseFont,
              color: '0F172A',
            }),
          ],
        })
      );
    }
    const subParts = [exam.subject, exam.gradeLevel].filter(Boolean);
    if (subParts.length > 0) {
      identityParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [
            new TextRun({
              text: subParts.join('  ·  '),
              size: 19,
              font: baseFont,
              color: '475569',
            }),
          ],
        })
      );
    }
    if (identityParas.length === 0) identityParas.push(new Paragraph({ text: '' }));

    const kpiParas: Paragraph[] = [
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 35 },
        children: [
          new TextRun({
            text: `${isRtl ? 'الدرجة الكلية' : 'TOTAL MARKS'}: ${totalMarksVal}   |   ${
              isRtl ? 'الزمن' : 'DURATION'
            }: ${exam.durationMinutes} ${isRtl ? 'د' : 'min'}`,
            bold: true,
            size: 19,
            font: baseFont,
            color: '0F172A',
          }),
        ],
      }),
      ...makeBarcodeRuns(isSquareBarcode ? 52 : 114, isSquareBarcode ? 58 : 28),
    ];

    const bodyRow = new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 62, type: WidthType.PERCENTAGE },
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: identityParas,
        }),
        new TableCell({
          width: { size: 38, type: WidthType.PERCENTAGE },
          margins: TIGHT_CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
          children: kpiParas,
        }),
      ],
    });

    nodes.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        visuallyRightToLeft: isRtl,
        borders: {
          top: { style: BorderStyle.SINGLE, size: 12, color: accentHex },
          bottom: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          left: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          right: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          insideHorizontal: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
          insideVertical: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
        },
        rows: [ribbonRow, bodyRow],
      })
    );
    const metaTbl = buildBalancedHeaderBoxesTable(headerBoxes, isRtl, baseFont, accentHex, 'FFFFFF', true);
    if (metaTbl) nodes.push(metaTbl);
    return nodes;
  }

  // 2) Clean Rubric Scorecard Header
  if (headerLayout === 'clean_rubric_grid') {
    const leftParas: Paragraph[] = [];
    if (showInstitution) {
      leftParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: { after: 25 },
          children: [new TextRun({ text: tpl.institutionName, bold: true, size: 20, font: baseFont, color: '334155' })],
        })
      );
    }
    if (showExamTitle) {
      leftParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: { after: 25 },
          children: [new TextRun({ text: tpl.examTitle || exam.title, bold: true, size: 28, font: baseFont, color: '0F172A' })],
        })
      );
    }
    if (showConfidentiality) {
      leftParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [new TextRun({ text: tpl.confidentialityLabel, size: 17, font: baseFont, color: '64748B' })],
        })
      );
    }
    if (leftParas.length === 0) leftParas.push(new Paragraph({ text: '' }));

    const rightParas: Paragraph[] = [];
    if (showVersionBadge) {
      rightParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          spacing: { after: 30 },
          shading: { fill: accentHex, type: ShadingType.CLEAR, color: 'auto' },
          children: [new TextRun({ text: ` ${versionTitle} `, bold: true, size: 20, font: baseFont, color: 'FFFFFF' })],
        })
      );
    }
    rightParas.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [
          new TextRun({
            text: `${isRtl ? 'الدرجة' : 'Marks'}: ${totalMarksVal}  ·  ${exam.durationMinutes}${isRtl ? 'د' : 'm'}`,
            bold: true,
            size: 19,
            font: baseFont,
            color: '0F172A',
          }),
        ],
      }),
      ...makeBarcodeRuns(isSquareBarcode ? 50 : 106, isSquareBarcode ? 56 : 26)
    );

    const cells: TableCell[] = [];
    if (logoPayload) {
      const lr = makeLogoRun(46);
      cells.push(
        new TableCell({
          width: { size: 14, type: WidthType.PERCENTAGE },
          margins: TIGHT_CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: lr ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [lr] })] : [new Paragraph({ text: '' })],
        })
      );
    }
    cells.push(
      new TableCell({
        width: { size: logoPayload ? 54 : 68, type: WidthType.PERCENTAGE },
        margins: CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        children: leftParas,
      }),
      new TableCell({
        width: { size: 32, type: WidthType.PERCENTAGE },
        margins: TIGHT_CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
        children: rightParas,
      })
    );

    nodes.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        visuallyRightToLeft: isRtl,
        borders: {
          top: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          bottom: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          left: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          right: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
          insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
          insideVertical: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
        },
        rows: [new TableRow({ cantSplit: true, children: cells })],
      })
    );
    const metaTbl = buildBalancedHeaderBoxesTable(headerBoxes, isRtl, baseFont, accentHex, 'FFFFFF', true);
    if (metaTbl) nodes.push(metaTbl);
    return nodes;
  }

  // 3) Symmetric 3-Column / Crest Centered / Dual Cards / Split Emblem
  const isThreeColStyle =
    headerLayout === 'three_column' ||
    headerLayout === 'crest_centered_framed' ||
    headerLayout === 'dual_corner_cards' ||
    headerLayout === 'split_emblem';

  if (isThreeColStyle) {
    const rightBoxes = headerBoxes.filter((b) => b.side === 'right');
    const leftBoxes = headerBoxes.filter((b) => b.side === 'left');
    const centerBoxes = headerBoxes.filter((b) => b.side === 'center');
    const startBoxes =
      rightBoxes.length > 0
        ? rightBoxes
        : leftBoxes.length === 0 && centerBoxes.length > 0
        ? centerBoxes.slice(0, Math.ceil(centerBoxes.length / 2))
        : headerBoxes.slice(0, Math.ceil(headerBoxes.length / 2));
    const endBoxes =
      leftBoxes.length > 0
        ? leftBoxes
        : headerBoxes.slice(startBoxes.length);

    const makeBoxParas = (list: HeaderBox[]) =>
      list.map(
        (b) =>
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            spacing: { after: 25 },
            children: [
              new TextRun({ text: `${b.label}: `, bold: true, size: 18, font: baseFont, color: '0F172A' }),
              new TextRun({ text: b.value || '________', size: 18, font: baseFont, color: '334155' }),
            ],
          })
      );

    const startParas = makeBoxParas(startBoxes);
    if (startParas.length === 0 && showConfidentiality) {
      startParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [new TextRun({ text: tpl.confidentialityLabel, bold: true, size: 18, font: baseFont, color: '334155' })],
        })
      );
    }
    if (startParas.length === 0) startParas.push(new Paragraph({ text: '' }));

    const centerParas: Paragraph[] = [];
    const lr = makeLogoRun(46);
    if (lr) {
      centerParas.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 30 }, children: [lr] }));
    }
    if (showInstitution) {
      centerParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          spacing: { after: 25 },
          children: [new TextRun({ text: tpl.institutionName, bold: true, size: 20, font: baseFont, color: '334155' })],
        })
      );
    }
    if (showExamTitle) {
      centerParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          spacing: { after: 30 },
          children: [new TextRun({ text: tpl.examTitle || exam.title, bold: true, size: 27, font: baseFont, color: '0F172A' })],
        })
      );
    }
    if (showVersionBadge) {
      centerParas.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: `[ ${versionTitle} ]`, bold: true, size: 19, font: baseFont, color: accentHex })],
        })
      );
    }
    if (centerParas.length === 0) centerParas.push(new Paragraph({ text: '' }));

    const endParas: Paragraph[] = [
      ...(showConfidentiality
        ? [
            new Paragraph({
              bidirectional: isRtl,
              alignment: AlignmentType.CENTER,
              spacing: { after: 25 },
              children: [
                new TextRun({
                  text: tpl.confidentialityLabel,
                  bold: true,
                  size: 17,
                  font: baseFont,
                  color: '334155',
                  underline: { type: UnderlineType.SINGLE },
                }),
              ],
            }),
          ]
        : []),
      ...makeBoxParas(endBoxes),
      ...makeBarcodeRuns(isSquareBarcode ? 48 : 108, isSquareBarcode ? 54 : 26),
    ];
    if (endParas.length === 0) endParas.push(new Paragraph({ text: '' }));

    const framedFill = headerLayout === 'crest_centered_framed' ? softShadeHex : undefined;
    const isCardBorders =
      headerLayout === 'crest_centered_framed' || headerLayout === 'dual_corner_cards';

    nodes.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        visuallyRightToLeft: isRtl,
        borders: isCardBorders
          ? {
              top: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
              bottom: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
              left: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
              right: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
              insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              insideVertical: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
            }
          : {
              ...NO_BORDERS,
              bottom: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
              insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            },
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 32, type: WidthType.PERCENTAGE },
                margins: TIGHT_CELL_MARGINS,
                verticalAlign: VerticalAlign.CENTER,
                shading: framedFill ? { fill: framedFill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
                children: startParas,
              }),
              new TableCell({
                width: { size: 36, type: WidthType.PERCENTAGE },
                margins: TIGHT_CELL_MARGINS,
                verticalAlign: VerticalAlign.CENTER,
                shading: framedFill ? { fill: framedFill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
                children: centerParas,
              }),
              new TableCell({
                width: { size: 32, type: WidthType.PERCENTAGE },
                margins: TIGHT_CELL_MARGINS,
                verticalAlign: VerticalAlign.CENTER,
                shading: framedFill ? { fill: framedFill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
                children: endParas,
              }),
            ],
          }),
        ],
      })
    );
    return nodes;
  }

  // 4) Remaining Formal Banners, Ledgers, Ministry Crest, University Senate, Sidebar, Compact
  const isSolidBannerLayout =
    headerLayout === 'banner_top' ||
    headerLayout === 'certificate_ribbon_bar' ||
    headerLayout === 'bilingual_split_bar' ||
    headerLayout === 'schedule_grid_header';
  const isSenateOrFramedLayout =
    headerLayout === 'university_senate' ||
    headerLayout === 'oxford_ledger' ||
    headerLayout === 'ministry_crest_ledger' ||
    headerLayout === 'boxed_table';
  const isSidebarLayout = headerLayout === 'sidebar_stripe';

  const bannerCells: TableCell[] = [];
  const bannerFill = isSolidBannerLayout ? accentHex : undefined;
  const titleTextColor = isSolidBannerLayout ? 'FFFFFF' : '0F172A';
  const subTextColor = isSolidBannerLayout ? 'E2E8F0' : '475569';

  if (isSidebarLayout) {
    bannerCells.push(
      new TableCell({
        width: { size: 4, type: WidthType.PERCENTAGE },
        shading: { fill: accentHex, type: ShadingType.CLEAR, color: 'auto' },
        children: [new Paragraph({ text: '' })],
      })
    );
  }

  if (logoPayload) {
    const lr = makeLogoRun(48);
    bannerCells.push(
      new TableCell({
        width: { size: isSidebarLayout ? 15 : 16, type: WidthType.PERCENTAGE },
        margins: TIGHT_CELL_MARGINS,
        verticalAlign: VerticalAlign.CENTER,
        shading: bannerFill ? { fill: bannerFill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
        children: lr ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [lr] })] : [new Paragraph({ text: '' })],
      })
    );
  }

  const centerParas: Paragraph[] = [];
  if (showInstitution) {
    centerParas.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [
          new TextRun({ text: tpl.institutionName, bold: true, size: 20, font: baseFont, color: subTextColor }),
        ],
      })
    );
  }
  if (showExamTitle) {
    centerParas.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [
          new TextRun({ text: tpl.examTitle || exam.title, bold: true, size: 28, font: baseFont, color: titleTextColor }),
        ],
      })
    );
  }
  if (showConfidentiality) {
    centerParas.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: tpl.confidentialityLabel, size: 17, font: baseFont, color: subTextColor }),
        ],
      })
    );
  }
  if (centerParas.length === 0) centerParas.push(new Paragraph({ text: '' }));

  const centerWidthPct = (isSidebarLayout ? 96 : 100) - (logoPayload ? (isSidebarLayout ? 15 : 16) : 0) - 27;
  bannerCells.push(
    new TableCell({
      width: { size: centerWidthPct, type: WidthType.PERCENTAGE },
      margins: CELL_MARGINS,
      verticalAlign: VerticalAlign.CENTER,
      shading: bannerFill ? { fill: bannerFill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
      children: centerParas,
    })
  );

  const rightBadgeParas: Paragraph[] = [];
  if (showVersionBadge) {
    rightBadgeParas.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [
          new TextRun({ text: versionTitle, bold: true, size: 20, font: baseFont, color: accentHex }),
        ],
      })
    );
  }
  rightBadgeParas.push(
    new Paragraph({
      bidirectional: isRtl,
      alignment: AlignmentType.CENTER,
      spacing: { after: barcodePayload ? 40 : 0 },
      children: [
        new TextRun({
          text: `${isRtl ? 'الدرجة الكلية' : 'Total Marks'}: ${totalMarksVal}`,
          bold: true,
          size: 18,
          font: baseFont,
          color: '1E293B',
        }),
      ],
    }),
    ...makeBarcodeRuns(isSquareBarcode ? 50 : 110, isSquareBarcode ? 56 : 28)
  );

  bannerCells.push(
    new TableCell({
      width: { size: 27, type: WidthType.PERCENTAGE },
      margins: TIGHT_CELL_MARGINS,
      verticalAlign: VerticalAlign.CENTER,
      shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
      children: rightBadgeParas,
    })
  );

  const bannerTableBorders = isSenateOrFramedLayout
    ? {
        top: { style: BorderStyle.DOUBLE, size: 12, color: accentHex },
        bottom: { style: BorderStyle.DOUBLE, size: 12, color: accentHex },
        left: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
        right: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      }
    : {
        top: { style: BorderStyle.SINGLE, size: 10, color: accentHex },
        bottom: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
        left: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
        right: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      };

  nodes.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      visuallyRightToLeft: isRtl,
      borders: bannerTableBorders,
      rows: [new TableRow({ cantSplit: true, children: bannerCells })],
    })
  );

  const metaTbl = buildBalancedHeaderBoxesTable(headerBoxes, isRtl, baseFont, accentHex, 'F8FAFC', true);
  if (metaTbl) nodes.push(metaTbl);
  return nodes;
}

export async function buildExamDocxDocument(
  exam: ExamFolder,
  version: ExamVersion | null,
  questions: Question[],
  includeAnswerKey: boolean
): Promise<Document> {
  const isRtl = exam.language === 'ar';
  const tpl = exam.template;
  const isExternalSheet = tpl.paperGradingMode === 'external_sheet';
  const showVersionBadge =
    tpl.showVersionBadge !== false && (Boolean(version) || !tpl.hideMasterCopyBadge);
  const versionTitle = version
    ? isRtl
      ? `نموذج (${version.versionLabel})`
      : `Form (${version.versionLabel})`
    : tpl.customMasterBadgeText?.trim() || (isRtl ? 'النسخة الأساسية' : 'Master Copy');

  const baseFont =
    tpl.fontFamily === 'amiri'
      ? 'Amiri'
      : tpl.fontFamily === 'plus_jakarta'
      ? 'Calibri'
      : 'Arial';
  const baseFontHalfPt = Math.max(16, Math.min(44, Math.round((tpl.fontSizePt || 14) * 2)));
  const marginTwips = tpl.pageMarginMm === 'narrow' ? 454 : tpl.pageMarginMm === 'wide' ? 907 : 680;
  const isTwoColumns = tpl.layoutColumns === 2;
  const usablePageWidthPx = isTwoColumns ? 265 : 530;

  const accentHex =
    tpl.headerAccentTone === 'navy_academic'
      ? '172554'
      : tpl.headerAccentTone === 'emerald_heritage'
      ? '064E3B'
      : '0F172A';
  const softShadeHex =
    tpl.headerAccentTone === 'navy_academic'
      ? 'EFF6FF'
      : tpl.headerAccentTone === 'emerald_heritage'
      ? 'ECFDF5'
      : 'F8FAFC';

  const showInstitution = tpl.showInstitutionName !== false && Boolean(tpl.institutionName);
  const showExamTitle = tpl.showExamTitle !== false;
  const showConfidentiality =
    tpl.showConfidentialityLabel !== false && Boolean(tpl.confidentialityLabel);
  const showBarcode = tpl.showBarcode !== false;
  const showQrCode = Boolean(tpl.showQrCode);
  const showAnyCode = showBarcode || showQrCode;
  const isSquareBarcode = (tpl.barcodeStyle || 'square') !== 'linear';
  const showBloom = Boolean(tpl.showBloomLevel);
  const marksPlacement = tpl.marksGridPlacement || 'top';
  const sectionDividerStyle = tpl.sectionDividerStyle || 'band';

  const logoPayload = await resolveImageUrlToPayload(tpl.logoUrl);
  const barcodeCode = buildExamBarcodeCode(
    exam.id,
    version?.versionLabel,
    version?.seed,
    tpl.barcodeCustomLabel
  );
  const barcodeDataUrl = showAnyCode
    ? isSquareBarcode
      ? await renderSquareBarcodePngDataUrl(
          JSON.stringify({
            examId: exam.id,
            form: version?.versionLabel || 'MASTER',
            seed: version?.seed || 0,
            bc: barcodeCode,
          }),
          {
            sizePx: 120,
            captionText: showBarcode ? barcodeCode : '',
          }
        )
      : await renderCode128PngDataUrl(barcodeCode, { modulePx: 2, barHeightPx: 42, showText: true })
    : '';
  const barcodePayload = barcodeDataUrl ? dataUrlToPayload(barcodeDataUrl) : null;

  const list = version ? version.questions : questions;
  const headerAndIntroChildren: Array<Paragraph | Table> = [];
  const questionsChildren: Array<Paragraph | Table> = [];
  const closingAndKeyChildren: Array<Paragraph | Table> = [];

  // 1. Official Top Header Architecture + Header Metadata Boxes
  headerAndIntroChildren.push(
    ...buildExamHeaderDocxNodes({
      exam,
      version,
      versionTitle,
      showInstitution,
      showExamTitle,
      showConfidentiality,
      showVersionBadge,
      showBarcode,
      isSquareBarcode,
      isRtl,
      baseFont,
      accentHex,
      softShadeHex,
      logoPayload,
      barcodePayload,
    })
  );

  // 2. Structured 12-Unit Student Identity Grid
  if (tpl.showStudentBlock && tpl.studentFields && tpl.studentFields.length > 0) {
    const boxCount = Math.min(8, Math.max(4, tpl.studentBoxCount ?? 6));
    const digitBoxesStr = Array.from({ length: boxCount }).map(() => '□').join(' ');

    const packedRows: Array<Array<{ field: (typeof tpl.studentFields)[number]; units: number }>> = [];
    let curRow: Array<{ field: (typeof tpl.studentFields)[number]; units: number }> = [];
    let curSum = 0;

    tpl.studentFields.forEach((f) => {
      const baseUnits = f.width === 'full' ? 12 : f.width === 'third' ? 4 : 6;
      const units = f.valueMode === 'blank_boxes' && boxCount >= 6 && baseUnits === 4 ? 6 : baseUnits;
      if (curSum + units > 12 && curRow.length > 0) {
        packedRows.push(curRow);
        curRow = [];
        curSum = 0;
      }
      curRow.push({ field: f, units });
      curSum += units;
    });
    if (curRow.length > 0) packedRows.push(curRow);

    const studentRows: TableRow[] = packedRows.map((row) => {
      const rowTotal = row.reduce((acc, item) => acc + item.units, 0);
      return new TableRow({
        cantSplit: true,
        children: row.map((item, idx) => {
          const effectiveUnits =
            idx === row.length - 1 && rowTotal < 12 ? item.units + (12 - rowTotal) : item.units;
          const pctWidth = Math.round((effectiveUnits / 12) * 100);
          const f = item.field;
          const valText =
            f.valueMode === 'prefilled'
              ? f.prefilledValue || ''
              : f.valueMode === 'blank_boxes'
              ? digitBoxesStr
              : '..............................';
          return new TableCell({
            width: { size: pctWidth, type: WidthType.PERCENTAGE },
            margins: CELL_MARGINS,
            verticalAlign: VerticalAlign.CENTER,
            shading:
              f.valueMode === 'blank_boxes'
                ? { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' }
                : undefined,
            children: [
              new Paragraph({
                bidirectional: isRtl,
                alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                spacing: { before: 15, after: 15 },
                children: [
                  new TextRun({
                    text: `${f.label}: `,
                    bold: true,
                    size: 20,
                    font: baseFont,
                    color: '0F172A',
                  }),
                  new TextRun({
                    text: valText,
                    size: f.valueMode === 'blank_boxes' ? 21 : 20,
                    font: baseFont,
                    color: f.valueMode === 'prefilled' ? '0F172A' : '475569',
                  }),
                ],
              }),
            ],
          });
        }),
      });
    });

    headerAndIntroChildren.push(new Paragraph({ spacing: { before: 65, after: 25 }, children: [] }));
    headerAndIntroChildren.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        visuallyRightToLeft: isRtl,
        borders: {
          ...SUBTLE_GRID_BORDERS,
          top: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
          bottom: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
          left: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
          right: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
        },
        rows: studentRows,
      })
    );
  }

  // 3. Optional Instructions Block (Full Rich HTML Blocks in Bordered Container)
  if (tpl.showInstructions && tpl.instructionsHtml) {
    const instBlocks = htmlToDocxBlocks(tpl.instructionsHtml, {
      font: baseFont,
      size: Math.max(16, baseFontHalfPt - 2),
      color: '1E293B',
      isRtl,
      softShadeHex,
      accentHex,
    });
    if (instBlocks.length > 0) {
      headerAndIntroChildren.push(new Paragraph({ spacing: { before: 55, after: 15 }, children: [] }));
      headerAndIntroChildren.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          visuallyRightToLeft: isRtl,
          borders: {
            top: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
            bottom: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
            left: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
            right: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
            insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          },
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  margins: TIGHT_CELL_MARGINS,
                  shading: { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' },
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                      spacing: { after: 35 },
                      children: [
                        new TextRun({
                          text: isRtl ? 'تعليمات هامة للطالب:' : 'Examination Instructions:',
                          bold: true,
                          size: Math.max(18, baseFontHalfPt - 1),
                          font: baseFont,
                          color: '0F172A',
                        }),
                      ],
                    }),
                    ...instBlocks,
                  ],
                }),
              ],
            }),
          ],
        })
      );
    }
  }

  // 4. Optional Constants & Equations Reference Strip
  if (tpl.showConstantsStrip && tpl.constantsStripText?.trim()) {
    const stripTitle =
      tpl.constantsStripTitle?.trim() ||
      (isRtl ? 'ثوابت ومعادلات مساعدة:' : 'Reference Constants & Equations:');
    const lines = tpl.constantsStripText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const runs: TextRun[] = [
      new TextRun({ text: stripTitle, bold: true, size: Math.max(18, baseFontHalfPt - 1), font: baseFont, color: '0F172A' }),
    ];
    lines.forEach((line) => {
      runs.push(new TextRun({ text: line, size: Math.max(16, baseFontHalfPt - 2), font: 'Courier New', break: 1 }));
    });
    headerAndIntroChildren.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { before: 90, after: 110 },
        shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
        border: {
          top: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
          left: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
          right: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
        },
        children: runs,
      })
    );
  }

  // 4b. Examiner Marks Tally Grid (Top placement when in_paper)
  if (!isExternalSheet && tpl.showExaminerMarksGrid && marksPlacement === 'top') {
    const gridTbl = buildExaminerMarksGridTable(list, isRtl, baseFont, accentHex, softShadeHex);
    if (gridTbl) {
      headerAndIntroChildren.push(new Paragraph({ spacing: { before: 55, after: 15 }, children: [] }));
      headerAndIntroChildren.push(gridTbl);
    }
  }

  // 5. Questions Body (Section Dividers + Side/Below Proportional Figures + Rich Tables + Smart MCQ Grid + Workspaces)
  const sectionMap = new Map(exam.sections.map((s) => [s.id, s]));
  const hasMultipleSections = exam.sections.length > 1;
  let lastSectionId: string | undefined;

  for (let idx = 0; idx < list.length; idx++) {
    const q = list[idx];
    const displayNum = idx + 1;

    // Section Divider Banner (supports all 4 sectionDividerStyle variants + keepNext)
    if (hasMultipleSections && q.sectionId && q.sectionId !== lastSectionId) {
      lastSectionId = q.sectionId;
      const sec = sectionMap.get(q.sectionId);
      if (sec) {
        const secTitleText = `${sec.title}${sec.instructions ? ` — ${sec.instructions}` : ''}`;
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            keepNext: true,
            spacing: { before: 180, after: 90 },
            shading:
              sectionDividerStyle === 'band'
                ? { fill: accentHex, type: ShadingType.CLEAR, color: 'auto' }
                : sectionDividerStyle === 'boxed'
                ? { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' }
                : undefined,
            border:
              sectionDividerStyle === 'boxed'
                ? {
                    top: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
                    bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
                    left: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
                    right: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
                  }
                : sectionDividerStyle === 'underline'
                ? { bottom: { style: BorderStyle.SINGLE, size: 10, color: accentHex } }
                : undefined,
            children: [
              new TextRun({
                text: sectionDividerStyle === 'band' ? `  ${secTitleText}  ` : secTitleText,
                bold: true,
                size: Math.min(48, baseFontHalfPt + 2),
                font: baseFont,
                color: sectionDividerStyle === 'band' ? 'FFFFFF' : '0F172A',
              }),
            ],
          })
        );
      }
    }

    const qNumLabel = formatQuestionNumber(displayNum, tpl.questionNumberStyle, isRtl);
    const marksBadge = !tpl.hideQuestionMarks
      ? !isExternalSheet && tpl.showQuestionMarkBox
        ? isRtl
          ? `  [    / ${q.marks} ]`
          : `  [Total: ${q.marks}]`
        : `  [${q.marks} ${isRtl ? 'درجة' : 'pts'}]`
      : '';
    const bloomInfo = BLOOM_LABELS[q.bloomLevel];
    const bloomText = showBloom && bloomInfo ? `  (${isRtl ? bloomInfo.ar : bloomInfo.en})` : '';

    const qAccentHex = cssColorToHex6(q.accentColor);
    const stemBgHex = cssColorToHex6(q.stemBgColor);
    const stemTextHex = cssColorToHex6(q.stemTextColor) || '0F172A';
    const stemHasRichBlocks = htmlHasRichBlockNodes(q.stemHtml || '');
    const stemTrailingBlocks: Array<Paragraph | Table> = stemHasRichBlocks
      ? htmlToDocxBlocks(q.stemHtml || '', {
          font: baseFont,
          size: baseFontHalfPt,
          color: stemTextHex,
          isRtl,
          softShadeHex,
          accentHex,
          indentStart: 280,
        })
      : [];

    const inlineStemRuns = !stemHasRichBlocks
      ? htmlToDocxTextRuns(q.stemHtml, {
          bold: true,
          size: baseFontHalfPt,
          font: baseFont,
          color: stemTextHex,
        })
      : [];

    const hasFollowupContent = Boolean(
      stemHasRichBlocks ||
        (q.options && q.options.length > 0) ||
        q.type === 'true_false' ||
        q.type === 'true_false_justify' ||
        (q.subQuestions && q.subQuestions.length > 0) ||
        q.geometryScene ||
        q.physicsScene ||
        q.chemistryScene ||
        q.algebraScene ||
        q.imageUrl
    );

    const stemParagraph = new Paragraph({
      bidirectional: isRtl,
      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
      pageBreakBefore: Boolean(q.forceNewPageBefore || q.isolateOnOwnPage),
      keepNext: hasFollowupContent,
      keepLines: true,
      spacing: { before: 150, after: stemHasRichBlocks ? 45 : 70 },
      shading: stemBgHex
        ? { fill: stemBgHex, type: ShadingType.CLEAR, color: 'auto' }
        : undefined,
      border: qAccentHex
        ? isRtl
          ? { right: { style: BorderStyle.SINGLE, size: 18, space: 8, color: qAccentHex } }
          : { left: { style: BorderStyle.SINGLE, size: 18, space: 8, color: qAccentHex } }
        : undefined,
      children: [
        new TextRun({
          text: `${qNumLabel} `,
          bold: true,
          size: baseFontHalfPt,
          font: baseFont,
          color: stemTextHex,
        }),
        ...inlineStemRuns,
        ...(bloomText
          ? [
              new TextRun({
                text: bloomText,
                size: Math.max(16, baseFontHalfPt - 4),
                font: baseFont,
                color: '64748B',
              }),
            ]
          : []),
        ...(marksBadge
          ? [
              new TextRun({
                text: marksBadge,
                bold: true,
                size: Math.max(18, baseFontHalfPt - 2),
                font: baseFont,
                color: '334155',
              }),
            ]
          : []),
      ],
    });

    const figPayload = await resolveQuestionFigure(q);
    const activePlacement = q.geometryScene
      ? q.geometryPlacement
      : q.physicsScene
      ? q.physicsPlacement
      : q.chemistryScene
      ? q.chemistryPlacement
      : q.algebraScene
      ? q.algebraPlacement
      : q.imagePlacement;
    const activeScalePct = q.geometryScene
      ? q.geometryScalePct
      : q.physicsScene
      ? q.physicsScalePct
      : q.chemistryScene
      ? q.chemistryScalePct
      : q.algebraScene
      ? q.algebraScalePct
      : q.imageScalePct;
    const placement = activePlacement || 'below';
    const isSide = isSideMediaPlacement(placement);

    if (figPayload && isSide) {
      const sidePct =
        typeof activeScalePct === 'number'
          ? Math.max(20, Math.min(54, Math.round(activeScalePct * 0.55)))
          : 38;
      const stemPct = 100 - sidePct;
      const sideFigW = Math.round(usablePageWidthPx * 0.9 * (sidePct / 100));
      const sideDims = fitImageDimensions(figPayload, sideFigW, isTwoColumns ? 160 : 240);

      const stemCell = new TableCell({
        width: { size: stemPct, type: WidthType.PERCENTAGE },
        verticalAlign: VerticalAlign.TOP,
        children: [stemParagraph, ...stemTrailingBlocks],
      });
      const figureCell = new TableCell({
        width: { size: sidePct, type: WidthType.PERCENTAGE },
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: figPayload.bytes,
                transformation: sideDims,
                type: figPayload.type,
              }),
            ],
          }),
        ],
      });

      const figureFirst =
        placement === 'side_start' ||
        (placement === 'right' && isRtl) ||
        (placement === 'left' && !isRtl);
      const cells = figureFirst ? [figureCell, stemCell] : [stemCell, figureCell];
      questionsChildren.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          layout: TableLayoutType.FIXED,
          visuallyRightToLeft: isRtl,
          borders: NO_BORDERS,
          rows: [new TableRow({ cantSplit: true, children: cells })],
        })
      );
    } else {
      questionsChildren.push(stemParagraph);
      if (stemTrailingBlocks.length > 0) {
        questionsChildren.push(...stemTrailingBlocks);
      }
      if (figPayload) {
        const isSceneFigure = Boolean(q.geometryScene || q.physicsScene || q.chemistryScene || q.algebraScene);
        const stemSizeSpec =
          IMAGE_SIZE_SPECS[resolveQuestionImageSize(q.imageSize, tpl.defaultQuestionImageSize)];
        let targetW = isSceneFigure
          ? tpl.geometryPrintSize === 'compact'
            ? 230
            : tpl.geometryPrintSize === 'wide'
            ? 370
            : 295
          : stemSizeSpec.stemDocx.width;

        if (typeof activeScalePct === 'number') {
          const clampedPct = Math.max(15, Math.min(100, activeScalePct));
          targetW = Math.round(460 * (clampedPct / 100));
        }
        if (isTwoColumns) {
          targetW = Math.min(targetW, 235);
        }
        const figDims = fitImageDimensions(figPayload, targetW, isTwoColumns ? 190 : 320);

        const belowAlign =
          placement === 'center'
            ? AlignmentType.CENTER
            : isRtl
            ? AlignmentType.RIGHT
            : AlignmentType.LEFT;

        questionsChildren.push(
          new Paragraph({
            alignment: belowAlign,
            keepNext: Boolean(q.options && q.options.length > 0),
            spacing: { before: 45, after: 80 },
            children: [
              new ImageRun({
                data: figPayload.bytes,
                transformation: figDims,
                type: figPayload.type,
              }),
            ],
          })
        );
      }
    }

    // MCQ / Assertion-Reason Options (Smart 4-Col / 2-Col Grid OR Structured Option Images)
    if (q.options && q.options.length > 0) {
      const optionPayloads = await Promise.all(
        q.options.map((opt) => (opt.imageUrl ? resolveImageUrlToPayload(opt.imageUrl) : Promise.resolve(null)))
      );
      const anyOptImage = optionPayloads.some(Boolean);
      const maxOptTextLen = Math.max(
        0,
        ...q.options.map((o) => htmlToReadableText(o.textHtml || '').length)
      );
      const anyRichOptTable = q.options.some((o) => htmlHasRichBlockNodes(o.textHtml || ''));

      const canUseInlineGrid = !anyOptImage && !anyRichOptTable && maxOptTextLen <= 44;
      const gridCols = canUseInlineGrid
        ? !isTwoColumns && maxOptTextLen <= 22 && q.options.length <= 4
          ? q.options.length
          : 2
        : 1;

      if (gridCols > 1) {
        const optRows: TableRow[] = [];
        for (let i = 0; i < q.options.length; i += gridCols) {
          const chunk = q.options.slice(i, i + gridCols);
          const cellPct = Math.floor(100 / gridCols);
          const rowCells: TableCell[] = chunk.map((opt, cIdx) => {
            const oIdx = i + cIdx;
            const span =
              cIdx === chunk.length - 1 && chunk.length < gridCols
                ? gridCols - chunk.length + 1
                : 1;
            return new TableCell({
              width: { size: cellPct * span, type: WidthType.PERCENTAGE },
              columnSpan: span > 1 ? span : undefined,
              margins: COMPACT_CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  spacing: { after: 20 },
                  children: [
                    new TextRun({
                      text: `(${getOptionLabel(oIdx, exam.language)}) `,
                      bold: true,
                      size: Math.max(18, baseFontHalfPt - 1),
                      font: baseFont,
                      color: '0F172A',
                    }),
                    ...htmlToDocxTextRuns(opt.textHtml, {
                      size: Math.max(18, baseFontHalfPt - 1),
                      font: baseFont,
                      lockSize: true,
                    }),
                  ],
                }),
              ],
            });
          });
          optRows.push(new TableRow({ cantSplit: true, children: rowCells }));
        }

        questionsChildren.push(
          new Table({
            width: { size: 96, type: WidthType.PERCENTAGE },
            visuallyRightToLeft: isRtl,
            borders: NO_BORDERS,
            rows: optRows,
          })
        );
      } else {
        for (let oIdx = 0; oIdx < q.options.length; oIdx++) {
          const opt = q.options[oIdx];
          const optImg = optionPayloads[oIdx];
          const optPlacement = opt.imagePlacement || 'below';
          const optSide = optPlacement === 'right' || optPlacement === 'left';
          const optSizeSpec =
            IMAGE_SIZE_SPECS[resolveQuestionImageSize(opt.imageSize, tpl.defaultOptionImageSize)];
          const optPct = resolveMediaScalePct(opt.imageScalePct, opt.imageSize, tpl.defaultOptionImageSize);
          const hasCustomOptPct = typeof opt.imageScalePct === 'number';
          const optTargetW = hasCustomOptPct
            ? Math.round(240 * (optPct / 100))
            : optSizeSpec.optionDocx.width;
          const optDims = optImg ? fitImageDimensions(optImg, optTargetW, 180) : null;

          const optTextPara = new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            spacing: { after: 30 },
            indent: optSide ? undefined : { start: 320 },
            children: [
              new TextRun({
                text: `(${getOptionLabel(oIdx, exam.language)}) `,
                bold: true,
                size: Math.max(18, baseFontHalfPt - 1),
                font: baseFont,
              }),
              ...htmlToDocxTextRuns(opt.textHtml, {
                size: Math.max(18, baseFontHalfPt - 1),
                font: baseFont,
                lockSize: true,
              }),
            ],
          });

          if (optImg && optDims && optSide) {
            const optSideW = Math.min(48, Math.max(20, Math.round(optPct * 0.55)));
            const sideDims = fitImageDimensions(optImg, Math.min(180, optTargetW), 125);
            const optTextCell = new TableCell({
              width: { size: 100 - optSideW, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.CENTER,
              children: [optTextPara],
            });
            const optImgCell = new TableCell({
              width: { size: optSideW, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new ImageRun({
                      data: optImg.bytes,
                      transformation: sideDims,
                      type: optImg.type,
                    }),
                  ],
                }),
              ],
            });
            const imgFirst =
              (optPlacement === 'right' && isRtl) || (optPlacement === 'left' && !isRtl);
            questionsChildren.push(
              new Table({
                width: { size: 94, type: WidthType.PERCENTAGE },
                layout: TableLayoutType.FIXED,
                visuallyRightToLeft: isRtl,
                borders: NO_BORDERS,
                rows: [
                  new TableRow({
                    cantSplit: true,
                    children: imgFirst ? [optImgCell, optTextCell] : [optTextCell, optImgCell],
                  }),
                ],
              })
            );
          } else {
            questionsChildren.push(optTextPara);
            if (optImg && optDims) {
              questionsChildren.push(
                new Paragraph({
                  alignment:
                    optPlacement === 'center'
                      ? AlignmentType.CENTER
                      : isRtl
                      ? AlignmentType.RIGHT
                      : AlignmentType.LEFT,
                  indent: optPlacement === 'center' ? undefined : { start: 480 },
                  spacing: { after: 55 },
                  children: [
                    new ImageRun({
                      data: optImg.bytes,
                      transformation: optDims,
                      type: optImg.type,
                    }),
                  ],
                })
              );
            }
          }
        }
      }
      if (q.type === 'mcq_justify' && !isExternalSheet) {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            indent: { start: 320 },
            spacing: { before: 20, after: 65 },
            children: [
              new TextRun({
                text: isRtl
                  ? 'التعليل / التفسير: ........................................................................'
                  : 'Justification / Reason: ................................................................',
                size: Math.max(16, baseFontHalfPt - 2),
                font: baseFont,
                color: '475569',
              }),
            ],
          })
        );
      }
    }

    // Word Bank Box (for Word Bank / Cloze Passage)
    if (
      (q.type === 'word_bank_fill' || q.type === 'cloze_passage') &&
      q.wordBankWords &&
      q.wordBankWords.length > 0
    ) {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          spacing: { before: 40, after: 80 },
          shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
            bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
            left: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
            right: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
          },
          children: [
            new TextRun({
              text: `( ${q.wordBankWords.join('   |   ')} )`,
              bold: true,
              size: Math.max(18, baseFontHalfPt - 1),
              font: baseFont,
            }),
          ],
        })
      );
    }

    // True / False (+ optional Justification line)
    if (q.type === 'true_false' || q.type === 'true_false_justify') {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { after: q.type === 'true_false_justify' && !isExternalSheet ? 30 : 60 },
          children: [
            new TextRun({
              text: isRtl ? '(   ) صح          (   ) خطأ' : '(   ) True          (   ) False',
              size: Math.max(18, baseFontHalfPt - 1),
              font: baseFont,
            }),
          ],
        })
      );
      if (q.type === 'true_false_justify' && !isExternalSheet) {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            indent: { start: 320 },
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: isRtl
                  ? 'التعليل / التصويب: ........................................................................'
                  : 'Justification / Correction: ................................................................',
                size: Math.max(16, baseFontHalfPt - 2),
                font: baseFont,
                color: '475569',
              }),
            ],
          })
        );
      }
    }

    // Scientific Term / Error Correction
    if (q.type === 'scientific_term' && !isExternalSheet) {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: '[ ............................................................................ ]',
              size: Math.max(16, baseFontHalfPt - 1),
              font: baseFont,
            }),
          ],
        })
      );
    }

    if ((q.type === 'error_correction' || q.type === 'find_mistake') && !isExternalSheet) {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: isRtl
                ? 'التصويب الصحيح: ................................................................'
                : 'Correction: ................................................................',
              size: Math.max(16, baseFontHalfPt - 1),
              font: baseFont,
            }),
          ],
        })
      );
    }

    // Cause & Effect / Rewrite / Sentence Combining / Punctuation Fix
    if (
      (q.type === 'cause_effect' ||
        q.type === 'rewrite_transform' ||
        q.type === 'sentence_combining' ||
        q.type === 'punctuation_fix') &&
      !isExternalSheet &&
      !(q.answerSpaceLines && q.answerSpaceLines > 0)
    ) {
      for (let l = 0; l < 2; l++) {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            indent: { start: 320 },
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: '....................................................................................',
                size: Math.max(16, baseFontHalfPt - 1),
                color: '64748B',
              }),
            ],
          })
        );
      }
    }

    // Situation Response
    if (q.type === 'situation_response' && !isExternalSheet) {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { before: 40, after: 30 },
          children: [
            new TextRun({
              text: isRtl ? 'الرد المناسب في هذا الموقف:' : 'Your appropriate response:',
              bold: true,
              size: Math.max(16, baseFontHalfPt - 2),
              font: baseFont,
            }),
          ],
        })
      );
      for (let l = 0; l < 2; l++) {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            indent: { start: 320 },
            spacing: { after: 45 },
            children: [
              new TextRun({
                text: '....................................................................................',
                size: Math.max(16, baseFontHalfPt - 2),
                color: '64748B',
              }),
            ],
          })
        );
      }
    }

    // Bidirectional Translation Scaffold
    if (q.type === 'translation' && !isExternalSheet) {
      const tDir = q.translationDirection || 'auto';
      const isEnToAr = tDir === 'en_to_ar' || (tDir === 'auto' && !isRtl);
      questionsChildren.push(
        new Paragraph({
          bidirectional: isEnToAr,
          alignment: isEnToAr ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { before: 40, after: 30 },
          children: [
            new TextRun({
              text: isEnToAr ? 'الترجمة إلى العربية (EN → AR):' : 'Translation into English (AR → EN):',
              bold: true,
              size: Math.max(16, baseFontHalfPt - 2),
              font: baseFont,
            }),
          ],
        })
      );
      for (let l = 0; l < 2; l++) {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isEnToAr,
            indent: { start: 320 },
            spacing: { after: 45 },
            children: [
              new TextRun({
                text: '....................................................................................',
                size: Math.max(16, baseFontHalfPt - 2),
                color: '64748B',
              }),
            ],
          })
        );
      }
    }

    // Venn Diagram Table Fallback in DOCX
    if (q.type === 'venn_diagram' && !isExternalSheet) {
      const leftLabel = q.vennLabels?.left || (isRtl ? 'المفهوم الأول' : 'Concept A');
      const midLabel = q.vennLabels?.middle || (isRtl ? 'أوجه التشابه' : 'Both');
      const rightLabel = q.vennLabels?.right || (isRtl ? 'المفهوم الثاني' : 'Concept B');
      questionsChildren.push(
        new Table({
          width: { size: 95, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              cantSplit: true,
              children: [leftLabel, midLabel, rightLabel].map(
                (lbl) =>
                  new TableCell({
                    width: { size: 33, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        bidirectional: isRtl,
                        children: [new TextRun({ text: lbl, bold: true, font: baseFont, size: Math.max(16, baseFontHalfPt - 2) })],
                      }),
                    ],
                  })
              ),
            }),
            new TableRow({
              cantSplit: true,
              children: [0, 1, 2].map(
                () =>
                  new TableCell({
                    width: { size: 33, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({ text: ' ', spacing: { after: 280 } }),
                      new Paragraph({ text: ' ', spacing: { after: 280 } }),
                    ],
                  })
              ),
            }),
          ],
        })
      );
    }

    // Timeline Order Table Fallback in DOCX
    if (q.type === 'timeline_order' && !isExternalSheet) {
      const steps = Math.max(3, Math.min(6, q.timelineCount || 4));
      questionsChildren.push(
        new Table({
          width: { size: 95, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              cantSplit: true,
              children: Array.from({ length: steps }).map(
                (_, i) =>
                  new TableCell({
                    width: { size: Math.floor(100 / steps), type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new TextRun({ text: `${i + 1}`, bold: true, font: baseFont, size: Math.max(16, baseFontHalfPt - 2) })],
                      }),
                      new Paragraph({ text: '................', alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120 } }),
                    ],
                  })
              ),
            }),
          ],
        })
      );
    }

    // Formal Geometry Proof Scaffold
    if (
      q.type === 'proof_geometry' &&
      !isExternalSheet &&
      !(q.answerSpaceLines && q.answerSpaceLines > 0)
    ) {
      const scaffoldLabels = isRtl
        ? [
            'المعطيات: ........................................................................',
            'المطلوب إثباته: .................................................................',
            'البرهان: .........................................................................',
            '....................................................................................',
          ]
        : [
            'Given: ........................................................................',
            'To Prove: .....................................................................',
            'Proof: ........................................................................',
            '....................................................................................',
          ];
      scaffoldLabels.forEach((lineText) => {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            indent: { start: 320 },
            spacing: { after: 50 },
            children: [new TextRun({ text: lineText, size: Math.max(16, baseFontHalfPt - 2), font: baseFont })],
          })
        );
      });
    }

    // Numbered Map / Diagram Callouts
    if (
      (q.type === 'map_chart_label' || q.type === 'diagram_label') &&
      q.calloutCount &&
      q.calloutCount > 0 &&
      !isExternalSheet
    ) {
      const calloutRows: TableRow[] = [];
      for (let i = 0; i < q.calloutCount; i += 2) {
        const leftText = `(${i + 1}) .................................`;
        const rightText = i + 1 < q.calloutCount ? `(${i + 2}) .................................` : '';
        calloutRows.push(
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    bidirectional: isRtl,
                    children: [new TextRun({ text: leftText, size: Math.max(16, baseFontHalfPt - 2), font: baseFont })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    bidirectional: isRtl,
                    children: [new TextRun({ text: rightText, size: Math.max(16, baseFontHalfPt - 2), font: baseFont })],
                  }),
                ],
              }),
            ],
          })
        );
      }
      questionsChildren.push(
        new Table({
          width: { size: 94, type: WidthType.PERCENTAGE },
          visuallyRightToLeft: isRtl,
          borders: NO_BORDERS,
          rows: calloutRows,
        })
      );
    }

    // Matching Pairs Table
    if (q.type === 'matching' && q.matchingPairs && q.matchingPairs.length > 0) {
      const subSz = Math.max(18, baseFontHalfPt - 1);
      const matchRows: TableRow[] = [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              margins: TIGHT_CELL_MARGINS,
              shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  children: [
                    new TextRun({
                      text: isRtl ? 'العمود (أ)' : 'Column A',
                      bold: true,
                      size: subSz,
                      font: baseFont,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              margins: TIGHT_CELL_MARGINS,
              shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  children: [
                    new TextRun({
                      text: isRtl ? 'العمود (ب)' : 'Column B',
                      bold: true,
                      size: subSz,
                      font: baseFont,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        ...q.matchingPairs.map(
          (pair, pIdx) =>
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  margins: TIGHT_CELL_MARGINS,
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      children: [
                        new TextRun({
                          text: `${pIdx + 1}. `,
                          bold: true,
                          size: subSz,
                          font: baseFont,
                        }),
                        ...htmlToDocxTextRuns(pair.promptHtml, { size: subSz, font: baseFont }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  margins: TIGHT_CELL_MARGINS,
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      children: [
                        new TextRun({
                          text: `(${getOptionLabel(pIdx, exam.language)}) `,
                          bold: true,
                          size: subSz,
                          font: baseFont,
                        }),
                        ...htmlToDocxTextRuns(pair.matchHtml, { size: subSz, font: baseFont }),
                      ],
                    }),
                  ],
                }),
              ],
            })
        ),
      ];

      questionsChildren.push(
        new Table({
          width: { size: 96, type: WidthType.PERCENTAGE },
          visuallyRightToLeft: isRtl,
          borders: SUBTLE_GRID_BORDERS,
          rows: matchRows,
        })
      );
    }

    // Ordering Items
    if (q.type === 'ordering' && q.orderingItems && q.orderingItems.length > 0) {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { before: 40, after: 80 },
          children: [
            new TextRun({
              text: q.orderingItems.map((item) => `[ ${item} ]`).join('   —   '),
              size: Math.max(18, baseFontHalfPt - 1),
              font: baseFont,
            }),
          ],
        })
      );
    }

    // Classification Items & Category Grid
    if (q.type === 'classification' && q.classificationItems && q.classificationItems.length > 0) {
      questionsChildren.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          indent: { start: 320 },
          spacing: { before: 40, after: 60 },
          children: [
            new TextRun({
              text: q.classificationItems
                .map((ci) => `[ ${htmlToReadableText(ci.itemHtml)} ]`)
                .join('   '),
              size: Math.max(18, baseFontHalfPt - 1),
              font: baseFont,
            }),
          ],
        })
      );
      const cats = Array.from(new Set(q.classificationItems.map((c) => c.category)));
      if (cats.length > 0) {
        const colPct = Math.floor(100 / cats.length);
        questionsChildren.push(
          new Table({
            width: { size: 96, type: WidthType.PERCENTAGE },
            visuallyRightToLeft: isRtl,
            borders: SUBTLE_GRID_BORDERS,
            rows: [
              new TableRow({
                cantSplit: true,
                children: cats.map(
                  (cat) =>
                    new TableCell({
                      width: { size: colPct, type: WidthType.PERCENTAGE },
                      shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
                      children: [
                        new Paragraph({
                          bidirectional: isRtl,
                          alignment: AlignmentType.CENTER,
                          children: [new TextRun({ text: cat, bold: true, size: Math.max(18, baseFontHalfPt - 1), font: baseFont })],
                        }),
                        new Paragraph({ text: '' }),
                        new Paragraph({ text: '' }),
                      ],
                    })
                ),
              }),
            ],
          })
        );
      }
    }

    // Reading Passage / Case Study Sub-questions + Sub-options
    const hasSubQuestions = Boolean(q.subQuestions && q.subQuestions.length > 0);
    if (hasSubQuestions && q.subQuestions) {
      q.subQuestions.forEach((sq, sIdx) => {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
            keepNext: Boolean((sq.options && sq.options.length > 0) || sq.type === 'true_false'),
            spacing: { before: 75, after: 35 },
            indent: { start: 300 },
            children: [
              new TextRun({
                text: `${displayNum}.${sIdx + 1}) `,
                bold: true,
                size: Math.max(18, baseFontHalfPt - 1),
                font: baseFont,
              }),
              ...htmlToDocxTextRuns(sq.stemHtml, {
                bold: true,
                size: Math.max(18, baseFontHalfPt - 1),
                font: baseFont,
              }),
              ...(!tpl.hideQuestionMarks
                ? [
                    new TextRun({
                      text: `  [${sq.marks}]`,
                      size: Math.max(16, baseFontHalfPt - 3),
                      font: baseFont,
                      color: '475569',
                    }),
                  ]
                : []),
            ],
          })
        );

        if (sq.options && sq.options.length > 0) {
          sq.options.forEach((opt, oIdx) => {
            questionsChildren.push(
              new Paragraph({
                bidirectional: isRtl,
                alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                indent: { start: 500 },
                spacing: { after: 25 },
                children: [
                  new TextRun({
                    text: `(${getOptionLabel(oIdx, exam.language)}) `,
                    bold: true,
                    size: Math.max(18, baseFontHalfPt - 2),
                    font: baseFont,
                  }),
                  ...htmlToDocxTextRuns(opt.textHtml, {
                    size: Math.max(18, baseFontHalfPt - 2),
                    font: baseFont,
                    lockSize: true,
                  }),
                ],
              })
            );
          });
        }

        if (sq.type === 'mcq_justify' && !isExternalSheet) {
          questionsChildren.push(
            new Paragraph({
              bidirectional: isRtl,
              alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
              indent: { start: 500 },
              spacing: { after: 25 },
              children: [
                new TextRun({
                  text: isRtl
                    ? 'التعليل / التفسير: ..................................................................'
                    : 'Justification / Reason: ............................................................',
                  size: Math.max(16, baseFontHalfPt - 3),
                  font: baseFont,
                  color: '475569',
                }),
              ],
            })
          );
        }

        if (sq.type === 'true_false' || sq.type === 'true_false_justify') {
          questionsChildren.push(
            new Paragraph({
              bidirectional: isRtl,
              alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
              indent: { start: 500 },
              spacing: { after: 25 },
              children: [
                new TextRun({
                  text: isRtl ? '(   ) صح      (   ) خطأ' : '(   ) True      (   ) False',
                  size: Math.max(18, baseFontHalfPt - 2),
                  font: baseFont,
                }),
              ],
            })
          );
          if (sq.type === 'true_false_justify' && !isExternalSheet) {
            questionsChildren.push(
              new Paragraph({
                bidirectional: isRtl,
                alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                indent: { start: 500 },
                spacing: { after: 25 },
                children: [
                  new TextRun({
                    text: isRtl
                      ? 'التعليل / التصويب: ..................................................................'
                      : 'Justification / Correction: .......................................................',
                    size: Math.max(16, baseFontHalfPt - 3),
                    font: baseFont,
                    color: '475569',
                  }),
                ],
              })
            );
          }
        }

        if ((sq.type === 'word_bank_fill' || sq.type === 'cloze_passage') && sq.wordBankWords && sq.wordBankWords.length > 0) {
          questionsChildren.push(
            new Paragraph({
              bidirectional: isRtl,
              alignment: AlignmentType.CENTER,
              indent: { start: 400 },
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: `( ${sq.wordBankWords.join('   |   ')} )`,
                  bold: true,
                  size: Math.max(17, baseFontHalfPt - 2),
                  font: baseFont,
                }),
              ],
            })
          );
        }

        if (sq.type === 'matching' && sq.matchingPairs && sq.matchingPairs.length > 0) {
          const sqSubSz = Math.max(17, baseFontHalfPt - 2);
          questionsChildren.push(
            new Table({
              width: { size: 92, type: WidthType.PERCENTAGE },
              visuallyRightToLeft: isRtl,
              borders: SUBTLE_GRID_BORDERS,
              rows: [
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 50, type: WidthType.PERCENTAGE },
                      shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
                      children: [
                        new Paragraph({
                          bidirectional: isRtl,
                          children: [new TextRun({ text: isRtl ? 'العمود (أ)' : 'Column A', bold: true, size: sqSubSz, font: baseFont })],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 50, type: WidthType.PERCENTAGE },
                      shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
                      children: [
                        new Paragraph({
                          bidirectional: isRtl,
                          children: [new TextRun({ text: isRtl ? 'العمود (ب)' : 'Column B', bold: true, size: sqSubSz, font: baseFont })],
                        }),
                      ],
                    }),
                  ],
                }),
                ...sq.matchingPairs.map(
                  (mp, mIdx) =>
                    new TableRow({
                      cantSplit: true,
                      children: [
                        new TableCell({
                          width: { size: 50, type: WidthType.PERCENTAGE },
                          children: [
                            new Paragraph({
                              bidirectional: isRtl,
                              children: [
                                new TextRun({ text: `${mIdx + 1}. `, bold: true, size: sqSubSz, font: baseFont }),
                                ...htmlToDocxTextRuns(mp.promptHtml, { size: sqSubSz, font: baseFont }),
                              ],
                            }),
                          ],
                        }),
                        new TableCell({
                          width: { size: 50, type: WidthType.PERCENTAGE },
                          children: [
                            new Paragraph({
                              bidirectional: isRtl,
                              children: [
                                new TextRun({ text: `(${getOptionLabel(mIdx, exam.language)}) `, bold: true, size: sqSubSz, font: baseFont }),
                                ...htmlToDocxTextRuns(mp.matchHtml, { size: sqSubSz, font: baseFont }),
                              ],
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              ],
            })
          );
        }

        if (sq.type === 'ordering' && sq.orderingItems && sq.orderingItems.length > 0) {
          questionsChildren.push(
            new Paragraph({
              bidirectional: isRtl,
              alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
              indent: { start: 500 },
              spacing: { after: 35 },
              children: [
                new TextRun({
                  text: sq.orderingItems.map((it) => `[ ${it} ]`).join('   —   '),
                  size: Math.max(17, baseFontHalfPt - 2),
                  font: baseFont,
                }),
              ],
            })
          );
        }

        if (!isExternalSheet && sq.answerSpaceLines && sq.answerSpaceLines > 0) {
          for (let l = 0; l < sq.answerSpaceLines; l++) {
            questionsChildren.push(
              new Paragraph({
                bidirectional: isRtl,
                indent: { start: 500 },
                spacing: { after: 45 },
                border: { bottom: { style: BorderStyle.DOTTED, size: 4, color: '94A3B8' } },
                children: [new TextRun({ text: ' ', size: 18 })],
              })
            );
          }
        }
      });
    }

    // Answer Writing Lines (explicit answerSpaceLines OR tpl.answerLinesMode === 'generous_lined')
    const objectiveNoLines = [
      'mcq_single',
      'mcq_multi',
      'mcq_justify',
      'true_false',
      'true_false_justify',
      'assertion_reason',
      'scientific_term',
      'error_correction',
      'find_mistake',
      'table_completion',
      'regular_table',
      'graph_plot',
    ].includes(q.type);
    const linesCount =
      !isExternalSheet && q.answerSpaceLines && q.answerSpaceLines > 0
        ? q.answerSpaceLines
        : !isExternalSheet &&
          tpl.answerLinesMode === 'generous_lined' &&
          !hasSubQuestions &&
          !objectiveNoLines
        ? 3
        : 0;

    if (linesCount > 0) {
      for (let l = 0; l < linesCount; l++) {
        questionsChildren.push(
          new Paragraph({
            bidirectional: isRtl,
            indent: { start: 320 },
            spacing: { after: 55 },
            border: {
              bottom: {
                style:
                  q.answerSpaceLines && q.answerSpaceLines > 0
                    ? BorderStyle.DOTTED
                    : BorderStyle.SINGLE,
                size: 4,
                color: '94A3B8',
              },
            },
            children: [new TextRun({ text: ' ', size: 18 })],
          })
        );
      }
    }

    // Drawing / Lab Grid Workspace (explicit drawingBoxHeightMm OR tpl.answerLinesMode === 'grid_graph' OR graph_plot)
    const noGraphGridForObjective = [
      'mcq_single',
      'mcq_multi',
      'mcq_justify',
      'true_false',
      'true_false_justify',
      'assertion_reason',
      'scientific_term',
      'error_correction',
      'find_mistake',
      'table_completion',
      'regular_table',
    ].includes(q.type);
    const showDrawBox =
      !isExternalSheet &&
      ((q.drawingBoxHeightMm && q.drawingBoxHeightMm > 0) ||
        ((tpl.answerLinesMode === 'grid_graph' || q.type === 'graph_plot') &&
          !hasSubQuestions &&
          !noGraphGridForObjective));
    if (showDrawBox) {
      const boxHeightMm = q.drawingBoxHeightMm && q.drawingBoxHeightMm > 0 ? q.drawingBoxHeightMm : 26;
      const spacerCount = Math.max(3, Math.min(12, Math.round(boxHeightMm / 8)));
      const boxTitle =
        (tpl.answerLinesMode === 'grid_graph' || q.type === 'graph_plot') &&
        !(q.drawingBoxHeightMm && q.drawingBoxHeightMm > 0)
          ? isRtl
            ? 'شبكة الحل العملي / الرسم البياني:'
            : 'Lab / Graph Grid Workspace:'
          : isRtl
          ? 'مساحة الرسم والحل:'
          : 'Drawing & Workspace:';

      questionsChildren.push(
        new Table({
          width: { size: 96, type: WidthType.PERCENTAGE },
          borders: SUBTLE_GRID_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  margins: CELL_MARGINS,
                  shading:
                    tpl.answerLinesMode === 'grid_graph'
                      ? { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' }
                      : undefined,
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                      children: [
                        new TextRun({ text: boxTitle, size: 17, color: '64748B', font: baseFont }),
                      ],
                    }),
                    ...Array.from({ length: spacerCount }).map(() => new Paragraph({ text: '' })),
                  ],
                }),
              ],
            }),
          ],
        })
      );
    }

    // Oral & Performance Rubric Table (tpl.answerLinesMode === 'rubric_table')
    if (!isExternalSheet && tpl.answerLinesMode === 'rubric_table') {
      const rubricRows = [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 52, type: WidthType.PERCENTAGE },
              margins: COMPACT_CELL_MARGINS,
              shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  children: [new TextRun({ text: isRtl ? 'معيار التقييم' : 'Criterion', bold: true, size: 17, font: baseFont })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              margins: COMPACT_CELL_MARGINS,
              shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: isRtl ? 'المستوى / الملاحظة' : 'Rating', bold: true, size: 17, font: baseFont })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 18, type: WidthType.PERCENTAGE },
              margins: COMPACT_CELL_MARGINS,
              shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: isRtl ? 'الدرجة' : 'Score', bold: true, size: 17, font: baseFont })],
                }),
              ],
            }),
          ],
        }),
        ...[
          isRtl ? 'دقة الإجابة والاستيعاب' : 'Accuracy & Comprehension',
          isRtl ? 'سلامة النطق والتعبير' : 'Fluency & Delivery',
        ].map(
          (critLabel) =>
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  margins: COMPACT_CELL_MARGINS,
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                      children: [new TextRun({ text: critLabel, size: 17, font: baseFont })],
                    }),
                  ],
                }),
                new TableCell({
                  margins: COMPACT_CELL_MARGINS,
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: isRtl ? 'ممتاز / جيد / ضعيف' : 'E / G / N',
                          size: 16,
                          color: '64748B',
                          font: baseFont,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  margins: COMPACT_CELL_MARGINS,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: '____', size: 17, font: baseFont })],
                    }),
                  ],
                }),
              ],
            })
        ),
      ];

      questionsChildren.push(
        new Paragraph({ spacing: { before: 35, after: 0 }, children: [] }),
        new Table({
          width: { size: 96, type: WidthType.PERCENTAGE },
          visuallyRightToLeft: isRtl,
          borders: SUBTLE_GRID_BORDERS,
          rows: rubricRows,
        })
      );
    }
  }

  // 5b. Closing End-of-Questions Marker + Bottom Examiner Marks Grid + End Signatures
  if (tpl.showClosingWishesOnLastPage !== false) {
    const closingText =
      tpl.closingWishesText?.trim() ||
      (/(تمني|توفيق|نجاح|wish|success|luck)/i.test(tpl.footerCenter || '')
        ? isRtl
          ? '❖ انتهت الأسئلة ❖'
          : '❖ End of Questions ❖'
        : isRtl
        ? '❖ انتهت الأسئلة — مع أطيب التمنيات بالنجاح والتوفيق ❖'
        : '❖ End of Questions — Best Wishes for Success ❖');
    closingAndKeyChildren.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 100 },
        border: { top: { style: BorderStyle.DASHED, size: 4, color: 'CBD5E1' } },
        children: [
          new TextRun({
            text: closingText,
            bold: true,
            size: Math.max(18, baseFontHalfPt - 1),
            font: baseFont,
            color: '1E293B',
          }),
        ],
      })
    );
  }

  if (!isExternalSheet && tpl.showExaminerMarksGrid && marksPlacement === 'bottom') {
    const bottomGrid = buildExaminerMarksGridTable(list, isRtl, baseFont, accentHex, softShadeHex);
    if (bottomGrid) {
      closingAndKeyChildren.push(bottomGrid);
    }
  }

  const endFooterTexts = [tpl.footerRight, tpl.footerCenter, tpl.footerLeft]
    .map((t) => (t || '').trim())
    .filter(Boolean);
  if (endFooterTexts.length > 0) {
    closingAndKeyChildren.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { before: 110, after: 140 },
        children: [
          new TextRun({
            text: endFooterTexts.join('   |   '),
            size: 18,
            font: baseFont,
            color: '475569',
          }),
        ],
      })
    );
  }

  // 6. Optional Separate Answer Key Section (supports both generated ExamVersion AND Master Exam!)
  const answerKeyChildren: Array<Paragraph | Table> = [];
  if (includeAnswerKey && (version || list.length > 0)) {
    const rawAkItems = version
      ? version.answerKey.map((entry) => {
          const matchedQ =
            version.questions.find((q) => q.id === entry.questionId) ||
            version.questions[entry.questionNumber - 1];
          let correctLabel = entry.correctLabel;
          let modelAnswerHtml = entry.modelAnswerHtml;
          if (
            matchedQ &&
            (matchedQ.type === 'mcq_single' || matchedQ.type === 'mcq_multi' || matchedQ.type === 'mcq_justify') &&
            matchedQ.options &&
            matchedQ.options.length > 0
          ) {
            const synced = buildSyncedMcqModelAnswerHtml(matchedQ.options, exam.language, {
              type: matchedQ.type,
              existingModelAnswerHtml: entry.modelAnswerHtml,
            });
            if (synced) {
              correctLabel = synced.correctLabel;
              modelAnswerHtml = synced.modelAnswerHtml;
            }
          }
          const subAnswers = entry.subAnswers?.map((sa, sIdx) => {
            const matchedSq = matchedQ?.subQuestions?.[sIdx];
            if (
              matchedSq &&
              (matchedSq.type === 'mcq_single' || matchedSq.type === 'mcq_multi' || matchedSq.type === 'mcq_justify') &&
              matchedSq.options &&
              matchedSq.options.length > 0
            ) {
              const subSynced = buildSyncedMcqModelAnswerHtml(matchedSq.options, exam.language, {
                type: matchedSq.type,
                existingModelAnswerHtml: sa.modelAnswerHtml,
                asPlainInline: true,
              });
              if (subSynced) {
                return {
                  ...sa,
                  correctLabel: subSynced.correctLabel,
                  modelAnswerHtml: subSynced.modelAnswerHtml,
                };
              }
            }
            return sa;
          });
          return { ...entry, correctLabel, modelAnswerHtml, subAnswers };
        })
      : list.map((q, idx) => {
          let correctLabel: string | undefined;
          let modelAnswerHtml = q.modelAnswerHtml || '';
          if ((q.type === 'mcq_single' || q.type === 'mcq_multi' || q.type === 'mcq_justify') && q.options && q.options.length > 0) {
            const synced = buildSyncedMcqModelAnswerHtml(q.options, exam.language, {
              type: q.type,
              existingModelAnswerHtml: q.modelAnswerHtml,
            });
            if (synced) {
              correctLabel = synced.correctLabel;
              modelAnswerHtml = synced.modelAnswerHtml;
            }
          } else {
            const correctOptIdx =
              q.options && q.options.length > 0 ? q.options.findIndex((o) => o.isCorrect) : -1;
            correctLabel =
              correctOptIdx >= 0
                ? getOptionLabel(correctOptIdx, exam.language)
                : q.type === 'true_false' || q.type === 'true_false_justify'
                ? q.correctBoolean
                  ? isRtl
                    ? 'صح'
                    : 'True'
                  : isRtl
                  ? 'خطأ'
                  : 'False'
                : undefined;
          }
          return {
            questionId: q.id,
            questionNumber: idx + 1,
            correctLabel,
            modelAnswerHtml,
            rubricHtml: q.rubricHtml || '',
            marks: q.marks,
            subAnswers: q.subQuestions?.map((sq, sIdx) => {
              let subLabel: string | undefined;
              let subModelHtml = sq.modelAnswerHtml || '';
              if ((sq.type === 'mcq_single' || sq.type === 'mcq_multi' || sq.type === 'mcq_justify') && sq.options && sq.options.length > 0) {
                const subSynced = buildSyncedMcqModelAnswerHtml(sq.options, exam.language, {
                  type: sq.type,
                  existingModelAnswerHtml: sq.modelAnswerHtml,
                  asPlainInline: true,
                });
                if (subSynced) {
                  subLabel = subSynced.correctLabel;
                  subModelHtml = subSynced.modelAnswerHtml;
                }
              } else {
                const sCorrectIdx =
                  sq.options && sq.options.length > 0 ? sq.options.findIndex((o) => o.isCorrect) : -1;
                subLabel =
                  sCorrectIdx >= 0
                    ? getOptionLabel(sCorrectIdx, exam.language)
                    : sq.type === 'true_false' || sq.type === 'true_false_justify'
                    ? sq.correctBoolean
                      ? isRtl
                        ? 'صح'
                        : 'True'
                      : isRtl
                      ? 'خطأ'
                      : 'False'
                    : undefined;
              }
              return {
                subNumber: `${idx + 1}.${sIdx + 1}`,
                correctLabel: subLabel,
                modelAnswerHtml: subModelHtml,
                marks: sq.marks,
              };
            }),
          };
        });
    const akItems = rawAkItems;

    answerKeyChildren.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: barcodePayload ? 80 : 160 },
        children: [
          new TextRun({
            text: isRtl
              ? `نموذج الإجابة الرسمي ومعايير التصحيح — ${versionTitle}`
              : `Official Answer Key & Grading Rubric — ${versionTitle}`,
            bold: true,
            size: 28,
            font: baseFont,
            color: '0F172A',
          }),
        ],
      })
    );
    if (barcodePayload) {
      answerKeyChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [
            new ImageRun({
              data: barcodePayload.bytes,
              transformation: fitImageDimensions(
                barcodePayload,
                isSquareBarcode ? 58 : 150,
                isSquareBarcode ? 66 : 40
              ),
              type: barcodePayload.type,
            }),
          ],
        })
      );
    }

    const akHeadSz = Math.max(18, baseFontHalfPt - 1);
    const akBodySz = Math.max(16, baseFontHalfPt - 2);
    const akRows: TableRow[] = [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 10, type: WidthType.PERCENTAGE },
            margins: TIGHT_CELL_MARGINS,
            shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                bidirectional: isRtl,
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: isRtl ? 'س' : 'Q#', bold: true, size: akHeadSz, font: baseFont })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 16, type: WidthType.PERCENTAGE },
            margins: TIGHT_CELL_MARGINS,
            shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                bidirectional: isRtl,
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: isRtl ? 'الرمز' : 'Key', bold: true, size: akHeadSz, font: baseFont })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 62, type: WidthType.PERCENTAGE },
            margins: TIGHT_CELL_MARGINS,
            shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                bidirectional: isRtl,
                children: [
                  new TextRun({
                    text: isRtl ? 'الإجابة النموذجية ومعيار التصحيح' : 'Model Answer & Rubric',
                    bold: true,
                    size: akHeadSz,
                    font: baseFont,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 12, type: WidthType.PERCENTAGE },
            margins: TIGHT_CELL_MARGINS,
            shading: { fill: softShadeHex, type: ShadingType.CLEAR, color: 'auto' },
            children: [
              new Paragraph({
                bidirectional: isRtl,
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: isRtl ? 'الدرجة' : 'Marks', bold: true, size: akHeadSz, font: baseFont })],
              }),
            ],
          }),
        ],
      }),
    ];

    akItems.forEach((ak) => {
      const answerBlocks = htmlToDocxBlocks(ak.modelAnswerHtml, {
        size: akBodySz,
        font: baseFont,
        isRtl,
        softShadeHex,
        accentHex,
      });
      const answerCellChildren: Array<Paragraph | Table> =
        answerBlocks.length > 0
          ? answerBlocks
          : [new Paragraph({ bidirectional: isRtl, children: [new TextRun({ text: '—', size: akBodySz, font: baseFont })] })];

      if (ak.rubricHtml) {
        const rubricText = htmlToReadableText(ak.rubricHtml);
        if (rubricText) {
          answerCellChildren.push(
            new Paragraph({
              bidirectional: isRtl,
              spacing: { before: 35 },
              children: [
                new TextRun({
                  text: `${isRtl ? 'معيار التصحيح: ' : 'Rubric: '}${rubricText}`,
                  italics: true,
                  size: Math.max(16, akBodySz - 1),
                  font: baseFont,
                  color: '475569',
                }),
              ],
            })
          );
        }
      }

      if (ak.subAnswers && ak.subAnswers.length > 0) {
        ak.subAnswers.forEach((sa) => {
          answerCellChildren.push(
            new Paragraph({
              bidirectional: isRtl,
              spacing: { before: 30 },
              children: [
                new TextRun({
                  text: `${sa.subNumber}: ${sa.correctLabel ? `[${sa.correctLabel}] ` : ''}${htmlToReadableText(
                    sa.modelAnswerHtml
                  )}`,
                  size: Math.max(16, akBodySz - 1),
                  font: baseFont,
                }),
              ],
            })
          );
        });
      }

      akRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              margins: TIGHT_CELL_MARGINS,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: `${isRtl ? 'س' : 'Q'}${ak.questionNumber}`,
                      bold: true,
                      size: akBodySz,
                      font: baseFont,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              margins: TIGHT_CELL_MARGINS,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: ak.correctLabel || '—',
                      bold: true,
                      size: akBodySz,
                      font: baseFont,
                      color: '1D4ED8',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({ margins: TIGHT_CELL_MARGINS, children: answerCellChildren }),
            new TableCell({
              margins: TIGHT_CELL_MARGINS,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: `${ak.marks}`, bold: true, size: akBodySz, font: baseFont }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
    });

    answerKeyChildren.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        visuallyRightToLeft: isRtl,
        borders: SUBTLE_GRID_BORDERS,
        rows: akRows,
      })
    );
  }

  // Native Word Running Header (Pages 2+) + Structured 3-Column Footer with Dynamic Page Numbers
  const buildPageNumberRuns = (): Array<TextRun | typeof PageNumber.CURRENT | typeof PageNumber.TOTAL_PAGES> => {
    const numStyle = tpl.pageNumberStyle;
    const tr = (text: string, bold = false) =>
      new TextRun({ text, font: baseFont, size: 17, bold, color: '334155' });
    const currRun = () =>
      new TextRun({ children: [PageNumber.CURRENT], font: baseFont, size: 17, bold: true, color: '0F172A' });
    const totRun = () =>
      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: baseFont, size: 17, bold: true, color: '0F172A' });
    if (numStyle === 'dashes') return [tr('— '), currRun(), tr(' —')];
    if (numStyle === 'parentheses') return [tr('('), currRun(), tr(')')];
    if (numStyle === 'simple') return [currRun(), tr(' / '), totRun()];
    if (numStyle === 'english_of' || (!isRtl && numStyle !== 'arabic_of')) {
      return [tr('Page '), currRun(), tr(' of '), totRun()];
    }
    return [tr('صفحة '), currRun(), tr(' من '), totRun()];
  };

  const buildWordFooter = () => {
    const startText =
      tpl.showFooterSignaturesOnLastPageOnly === false
        ? (tpl.footerRight || '').trim()
        : (tpl.examTitle || exam.title || '').trim();
    const endText = (tpl.footerLeft || '').trim();
    return new Footer({
      children: [
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          visuallyRightToLeft: isRtl,
          borders: {
            ...NO_BORDERS,
            top: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
          },
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 34, type: WidthType.PERCENTAGE },
                  margins: { top: 60, bottom: 0, left: 40, right: 40 },
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                      children: startText
                        ? [new TextRun({ text: startText, font: baseFont, size: 17, color: '475569' })]
                        : [],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 32, type: WidthType.PERCENTAGE },
                  margins: { top: 60, bottom: 0, left: 40, right: 40 },
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: AlignmentType.CENTER,
                      children: buildPageNumberRuns() as TextRun[],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 34, type: WidthType.PERCENTAGE },
                  margins: { top: 60, bottom: 0, left: 40, right: 40 },
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
                      children: endText
                        ? [new TextRun({ text: endText, font: baseFont, size: 17, color: '475569' })]
                        : [],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });
  };

  const continuationHeader = new Header({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        visuallyRightToLeft: isRtl,
        borders: {
          ...NO_BORDERS,
          bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        },
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 70, type: WidthType.PERCENTAGE },
                margins: { top: 0, bottom: 50, left: 40, right: 40 },
                children: [
                  new Paragraph({
                    bidirectional: isRtl,
                    alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                    children: [
                      new TextRun({
                        text: `${tpl.examTitle || exam.title}${showInstitution ? ` — ${tpl.institutionName}` : ''}`,
                        bold: true,
                        font: baseFont,
                        size: 17,
                        color: '475569',
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                margins: { top: 0, bottom: 50, left: 40, right: 40 },
                children: [
                  new Paragraph({
                    bidirectional: isRtl,
                    alignment: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
                    children: showVersionBadge
                      ? [
                          new TextRun({
                            text: versionTitle,
                            bold: true,
                            font: baseFont,
                            size: 17,
                            color: accentHex,
                          }),
                        ]
                      : [],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const pageBordersConfig = mapPageBorders(tpl.borderStyle, accentHex);
  const basePageProps = {
    size: { width: 11906, height: 16838 }, // Exact A4 portrait in twips
    margin: {
      top: marginTwips,
      right: marginTwips,
      bottom: marginTwips,
      left: marginTwips,
    },
    ...(pageBordersConfig || {}),
  };

  const sections: ISectionOptions[] = [];

  if (isTwoColumns && questionsChildren.length > 0) {
    // Full-width Page-1 Header + Student Grid + Instructions
    sections.push({
      headers: { first: new Header({ children: [] }), default: continuationHeader },
      footers: { first: buildWordFooter(), default: buildWordFooter() },
      properties: { titlePage: true, page: basePageProps },
      children: headerAndIntroChildren,
    });
    // Continuous 2-Column Questions Body
    sections.push({
      headers: { default: continuationHeader },
      footers: { default: buildWordFooter() },
      properties: {
        type: SectionType.CONTINUOUS,
        column: { count: 2, space: 360, separate: true },
        page: basePageProps,
      },
      children: questionsChildren,
    });
    // Full-width Continuous Closing Wishes + Bottom Tally Grid
    if (closingAndKeyChildren.length > 0) {
      sections.push({
        headers: { default: continuationHeader },
        footers: { default: buildWordFooter() },
        properties: {
          type: SectionType.CONTINUOUS,
          page: basePageProps,
        },
        children: closingAndKeyChildren,
      });
    }
  } else {
    sections.push({
      headers: { first: new Header({ children: [] }), default: continuationHeader },
      footers: { first: buildWordFooter(), default: buildWordFooter() },
      properties: { titlePage: true, page: basePageProps },
      children: [...headerAndIntroChildren, ...questionsChildren, ...closingAndKeyChildren],
    });
  }

  if (answerKeyChildren.length > 0) {
    sections.push({
      headers: { default: continuationHeader },
      footers: { default: buildWordFooter() },
      properties: {
        type: SectionType.NEXT_PAGE,
        page: basePageProps,
      },
      children: answerKeyChildren,
    });
  }

  return new Document({ sections });
}

export async function exportExamVersionToDocx(
  exam: ExamFolder,
  version: ExamVersion | null,
  questions: Question[],
  includeAnswerKey: boolean
): Promise<void> {
  const doc = await buildExamDocxDocument(exam, version, questions, includeAnswerKey);
  const blob = await Packer.toBlob(doc);
  const safeName = (exam.title || 'exam').replace(/[^\w\u0600-\u06FF-]+/g, '_');
  const singleCode = buildExamBarcodeCode(
    exam.id,
    version ? version.versionLabel : 'master',
    version ? version.seed : 0,
    exam.template?.barcodeCustomLabel
  );
  const fileName = `${safeName}_${version ? version.versionLabel : 'master'}_${singleCode}.docx`;
  const saver = fileSaver as unknown as {
    saveAs?: (b: Blob, n: string) => void;
    default?: (b: Blob, n: string) => void;
  };
  const fn = typeof saver === 'function' ? saver : saver?.saveAs || saver?.default;
  if (typeof fn === 'function') {
    fn(blob, fileName);
  } else if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
