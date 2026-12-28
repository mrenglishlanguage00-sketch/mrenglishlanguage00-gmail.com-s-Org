import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type {
  BookletBlock,
  BookletChapter,
  BookletDesignConfig,
  BookletRecord,
} from '../types/booklet';
import { BOOKLET_BLOCK_META, BOOKLET_FORMAT_SPECS } from './bookletPresets';

export interface BookletTocEntry {
  chapterId: string;
  partTitle?: string;
  numberLabel: string;
  title: string;
  subtitle?: string;
  pageNumber: number;
  blockCount: number;
  accentColor?: string;
}

export interface BookletAnswerEntry {
  index: number;
  chapterTitle: string;
  label: string;
  solutionHtml: string;
  marks?: number;
}

export interface BookletIndexEntry {
  label: string;
  detail?: string;
  pageNumber: number;
}

export type BookletVirtualPageKind =
  | 'cover'
  | 'toc'
  | 'chapter_divider'
  | 'content'
  | 'answer_appendix'
  | 'list_of_figures'
  | 'formula_index'
  | 'glossary_index'
  | 'back_cover';

export interface BookletVirtualPage {
  id: string;
  pageNumber: number; // 1-indexed printed folio
  displayNumber: number;
  totalContentPages: number;
  kind: BookletVirtualPageKind;
  isEvenSide: boolean;
  chapter?: BookletChapter;
  blocks: BookletBlock[];
  tocEntries?: BookletTocEntry[];
  answerEntries?: BookletAnswerEntry[];
  indexEntries?: BookletIndexEntry[];
  slideSubtitle?: string;
  slideIndex?: number;
}

export function formatBookletNumber(n: number, mode: BookletDesignConfig['numeralMode']): string {
  const s = String(n);
  if (mode !== 'arabic_indic') return s;
  return s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

export function formatBookletPageLabel(
  pageNumber: number,
  totalPages: number,
  style: BookletDesignConfig['pageNumberFormat'],
  numeralMode: BookletDesignConfig['numeralMode'],
  lang: 'ar' | 'en'
): string {
  const p = formatBookletNumber(pageNumber, numeralMode);
  const t = formatBookletNumber(totalPages, numeralMode);
  if (style === 'dash') return `— ${p} —`;
  if (style === 'parens') return `(${p})`;
  if (style === 'of_total') {
    return lang === 'ar' ? `صفحة ${p} من ${t}` : `Page ${p} of ${t}`;
  }
  return p;
}

export function computeBookletVerificationHash(booklet: Pick<BookletRecord, 'title' | 'config' | 'chapters'>): string {
  const raw = [
    booklet.config.protection.serialCode,
    booklet.title,
    booklet.config.protection.batchRecipientLabel || '',
    String(booklet.chapters.length),
    String(booklet.chapters.reduce((sum, ch) => sum + ch.blocks.length, 0)),
  ].join('|');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const partB = (h2 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `ES-${partA.slice(0, 4)}-${partB.slice(0, 4)}`;
}

function stripHtmlPlain(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Estimates vertical block height in millimeters so pages paginate cleanly
 * across A4, B5, A5, and 16:9 slide canvases without awkward clipping.
 */
function estimateBlockHeightMm(block: BookletBlock, config: BookletDesignConfig): number {
  if (block.type === 'page_break') return 9999;

  const spec = BOOKLET_FORMAT_SPECS[config.format === 'handout_2up' || config.format === 'handout_4up' ? 'slides_16_9' : config.format];
  const isSlide = config.format === 'slides_16_9' || config.format === 'handout_2up' || config.format === 'handout_4up';
  const fontScale = config.fontSizePt / 11;
  const lineMm = 4.6 * fontScale * (config.lineHeight / 1.55);
  const availWidthMm = Math.max(80, spec.widthMm - config.marginMm * 2 - config.gutterExtraMm);
  const effectiveCols = isSlide ? 1 : config.contentColumns;
  const charsPerLine = Math.max(24, Math.floor((availWidthMm / effectiveCols) * 0.68 / fontScale));

  const bodyLen = stripHtmlPlain(block.bodyHtml).length;
  const solLen = stripHtmlPlain(block.solutionHtml).length;
  const bodyLines = Math.ceil(bodyLen / charsPerLine);
  const solLines = Math.ceil(solLen / charsPerLine);

  let h = 10; // Base box padding + margin

  switch (block.type) {
    case 'heading':
      return 14 * fontScale;
    case 'text':
      return Math.max(12, bodyLines * lineMm + 8);
    case 'definition':
    case 'tip_note':
    case 'warning':
    case 'summary':
    case 'quote_verse':
      h = 16 + Math.max(1, bodyLines) * lineMm + (block.title ? 8 : 0);
      break;
    case 'law_formula':
      h = 26 + Math.max(1, bodyLines) * lineMm + (block.formulaLatex ? 14 : 0);
      break;
    case 'worked_example':
      h = 24 + Math.max(1, bodyLines) * lineMm + Math.max(1, solLines) * lineMm + 8;
      break;
    case 'quick_exercise':
      h = 18 + Math.max(1, bodyLines) * lineMm + (block.writingLines || 0) * 7.5;
      break;
    case 'question_item': {
      const optCount = block.questionOptions?.length || 0;
      const optRows = optCount > 0 ? Math.ceil(optCount / 2) : 0;
      h = 18 + Math.max(1, bodyLines) * lineMm + optRows * 8.5 + (block.writingLines || 0) * 7.5 + (block.drawingBoxHeightMm || 0);
      break;
    }
    case 'comparison_table': {
      const rows = (block.tableRows?.length || 2) + 1;
      h = 16 + rows * 9.5;
      break;
    }
    case 'vocabulary_table': {
      const rows = (block.vocabRows?.length || 2) + 1;
      h = 16 + rows * 10;
      break;
    }
    case 'mind_steps': {
      const steps = block.steps?.length || 3;
      h = 16 + Math.ceil(steps / 2) * 20;
      break;
    }
    case 'code_lab': {
      const lines = (block.codeSnippet || '').split('\n').length;
      h = 22 + lines * 4.7 + (block.codeOutput ? 12 : 0) + bodyLines * lineMm;
      break;
    }
    case 'diagram_scene': {
      const pct = (block.diagram?.scalePct || 75) / 100;
      h = 18 + Math.max(36, 72 * pct);
      break;
    }
    case 'image_figure': {
      const pct = (block.imageScalePct || 80) / 100;
      h = 20 + Math.max(36, 82 * pct);
      break;
    }
    case 'student_notes':
      h = 14 + (block.writingLines || 6) * 7.5 + (block.drawingBoxHeightMm || 0);
      break;
    case 'flashcard_grid': {
      const count = block.flashcards?.length || 4;
      h = 14 + Math.ceil(count / 2) * 26;
      break;
    }
    case 'grammar_rule':
      h = 26 + bodyLines * lineMm;
      break;
    case 'checklist_goals': {
      const count = block.checklistItems?.length || 3;
      h = 14 + count * 8;
      break;
    }
    case 'chapter_divider':
      h = 26;
      break;
    case 'bilingual_glossary': {
      const rows = (block.vocabRows?.length || 2) + 1;
      h = 14 + rows * 9.5;
      break;
    }
    case 'formula_sheet': {
      const count = block.formulaItems?.length || 2;
      h = 14 + Math.ceil(count / 2) * 24;
      break;
    }
    case 'full_page_image':
      return 9998; // Forces its own dedicated full sheet
    case 'blank_page':
      return 9997; // Dedicated arbitrary blank / draft / lined / grid / custom page
    case 'magazine_article': {
      const hasVisual = Boolean(block.imageUrl || block.diagram);
      const imgScale = (block.imageScalePct || 40) / 100;
      const layout = block.imageTextLayout || 'wrap_left';
      if (!hasVisual) {
        h = 18 + Math.max(2, bodyLines) * lineMm + (block.title ? 8 : 0);
      } else if (layout === 'top' || layout === 'bottom' || layout === 'magazine_card') {
        h = 24 + Math.max(36, 70 * imgScale) + Math.max(2, bodyLines) * lineMm;
      } else if (layout === 'split_50_50') {
        const halfLines = Math.ceil(bodyLen / Math.max(16, charsPerLine * 0.5));
        h = 22 + Math.max(48, halfLines * lineMm + 8, 66 * imgScale);
      } else {
        // wrap_right / wrap_left — text flows beside then beneath the floated image
        const narrowChars = Math.max(18, Math.floor(charsPerLine * (1 - Math.min(0.55, imgScale))));
        const wrapLines = Math.ceil(bodyLen / narrowChars);
        h = 22 + Math.max(46, Math.min(bodyLines * lineMm + 28, wrapLines * lineMm + 12));
      }
      break;
    }
    case 'solved_qa_pair': {
      const qLen = stripHtmlPlain(block.qaQuestionHtml || block.bodyHtml).length;
      const aLen = stripHtmlPlain(block.qaAnswerHtml || block.solutionHtml).length;
      const qLines = Math.ceil(qLen / charsPerLine);
      const aLines = Math.ceil(aLen / charsPerLine);
      h = 28 + Math.max(1, qLines) * lineMm + Math.max(1, aLines) * lineMm;
      break;
    }
    case 'unit_cover_card': {
      const goals = block.checklistItems?.length || 0;
      h = 44 + Math.max(1, bodyLines) * lineMm + goals * 7;
      break;
    }
    case 'poetry_verses': {
      const verses = block.poetryLines?.length || 2;
      h = 22 + verses * 15;
      break;
    }
    case 'dialogue_bubbles': {
      const lines = block.dialogueLines?.length || 2;
      h = 18 + lines * 18;
      break;
    }
    case 'timeline_flow': {
      const evs = block.timelineEvents?.length || 3;
      h = 20 + evs * 18;
      break;
    }
    case 'math_steps': {
      const rows = block.mathStepRows?.length || 3;
      h = 18 + rows * 11;
      break;
    }
    case 'handwriting_trace': {
      const items = block.traceItems?.length || 2;
      const totalRows = block.traceItems
        ? block.traceItems.reduce((s, it) => s + Math.max(1, it.repeats || 2), 0)
        : items * 2;
      h = 18 + totalRows * 12;
      break;
    }
    case 'qr_media_card':
      h = 38;
      break;
    case 'labeled_diagram': {
      const pinRows = Math.ceil((block.pins?.length || 2) / 2);
      h = 24 + 62 + pinRows * 10;
      break;
    }
    default:
      h = 24;
  }

  // Divide height when flowing inside 2-column layout (except wide blocks)
  if (
    !isSlide &&
    config.contentColumns === 2 &&
    ![
      'comparison_table',
      'vocabulary_table',
      'bilingual_glossary',
      'flashcard_grid',
      'formula_sheet',
      'chapter_divider',
      'diagram_scene',
      'image_figure',
      'code_lab',
      'mind_steps',
      'magazine_article',
      'unit_cover_card',
      'full_page_image',
      'blank_page',
      'poetry_verses',
      'dialogue_bubbles',
      'timeline_flow',
      'math_steps',
      'handwriting_trace',
      'labeled_diagram',
    ].includes(block.type)
  ) {
    h = h * 0.62;
  }

  return Math.max(12, Math.round(h));
}

export function collectAnswerAppendix(chapters: BookletChapter[]): BookletAnswerEntry[] {
  const entries: BookletAnswerEntry[] = [];
  let idx = 1;
  for (const ch of chapters) {
    if (ch.hidden) continue;
    for (const blk of ch.blocks) {
      if (blk.solutionHtml && stripHtmlPlain(blk.solutionHtml).length > 0 && blk.type !== 'worked_example') {
        entries.push({
          index: idx++,
          chapterTitle: ch.title,
          label: blk.title || blk.badgeText || `${idx - 1}`,
          solutionHtml: blk.solutionHtml,
          marks: blk.questionMarks,
        });
      }
    }
  }
  return entries;
}

export function paginateBooklet(booklet: BookletRecord): {
  pages: BookletVirtualPage[];
  tocEntries: BookletTocEntry[];
  answerEntries: BookletAnswerEntry[];
} {
  const { config } = booklet;
  const visibleChapters = booklet.chapters.filter((ch) => !ch.hidden);
  const isDeck = config.format === 'slides_16_9' || config.format === 'handout_2up' || config.format === 'handout_4up';
  const baseSpec = BOOKLET_FORMAT_SPECS[isDeck ? 'slides_16_9' : config.format];

  const headerReserveMm = config.showRunningHeader ? (isDeck ? 11 : 14) : 4;
  const footerReserveMm = config.showRunningFooter || config.showPageNumbers ? (isDeck ? 10 : 13) : 4;
  const pageBodyCapacityMm = Math.max(
    75,
    baseSpec.heightMm - config.marginMm * 2 - headerReserveMm - footerReserveMm
  );

  const pages: BookletVirtualPage[] = [];
  const tocEntries: BookletTocEntry[] = [];
  const answerEntries = config.showAnswerAppendix ? collectAnswerAppendix(visibleChapters) : [];

  const pushPage = (p: Omit<BookletVirtualPage, 'pageNumber' | 'displayNumber' | 'totalContentPages' | 'isEvenSide'>) => {
    const seq = pages.length + 1;
    pages.push({
      ...p,
      pageNumber: seq,
      displayNumber: seq,
      totalContentPages: 0,
      isEvenSide: seq % 2 === 0,
    });
  };

  // 1. Cover page
  if (config.showCover) {
    pushPage({
      id: 'pg_cover',
      kind: 'cover',
      blocks: [],
    });
  }

  // Reserve TOC page(s) slot — dynamically compute pages needed based on chapter count
  const tocStartIndex = pages.length;
  const chaptersPerTocPage = isDeck ? 8 : config.format === 'a5_pocket' ? 10 : 16;
  const tocPageCount =
    config.showToc && visibleChapters.length > 0
      ? Math.max(1, Math.ceil(visibleChapters.length / chaptersPerTocPage))
      : 0;

  for (let i = 0; i < tocPageCount; i++) {
    pushPage({
      id: `pg_toc_${i + 1}`,
      kind: 'toc',
      blocks: [],
      tocEntries: [],
    });
  }

  // 2. Chapters & Content Pages
  for (const ch of visibleChapters) {
    const chStartPageNumber = pages.length + 1;
    tocEntries.push({
      chapterId: ch.id,
      partTitle: ch.partTitle,
      numberLabel: ch.numberLabel || '',
      title: ch.title,
      subtitle: ch.subtitle,
      pageNumber: chStartPageNumber,
      blockCount: ch.blocks.filter((b) => b.type !== 'page_break').length,
      accentColor: ch.accentColor,
    });

    if (ch.showDividerPage || isDeck) {
      pushPage({
        id: `pg_div_${ch.id}`,
        kind: 'chapter_divider',
        chapter: ch,
        blocks: [],
      });
    }

    let currentBlocks: BookletBlock[] = [];
    let currentUsedMm = 0;
    let chPageIdx = 1;

    const flush = () => {
      if (currentBlocks.length === 0) return;
      pushPage({
        id: `pg_${ch.id}_${chPageIdx++}`,
        kind: 'content',
        chapter: ch,
        blocks: currentBlocks,
        slideIndex: pages.length + 1,
        slideSubtitle: ch.title,
      });
      currentBlocks = [];
      currentUsedMm = 0;
    };

    for (let bi = 0; bi < ch.blocks.length; bi++) {
      const blk = ch.blocks[bi];
      if (blk.type === 'page_break') {
        flush();
        continue;
      }
      if (blk.type === 'full_page_image') {
        flush();
        pushPage({
          id: `pg_${ch.id}_img_${chPageIdx++}`,
          kind: 'content',
          chapter: ch,
          blocks: [blk],
          slideIndex: pages.length + 1,
          slideSubtitle: blk.title || ch.title,
        });
        continue;
      }
      if (blk.type === 'blank_page') {
        flush();
        const copies = Math.max(1, Math.min(10, Math.round(blk.repeatCount || 1)));
        for (let r = 0; r < copies; r++) {
          pushPage({
            id: `pg_${ch.id}_blank_${chPageIdx++}_${r}`,
            kind: 'content',
            chapter: ch,
            blocks: [{ ...blk, id: copies > 1 ? `${blk.id}_c${r + 1}` : blk.id }],
            slideIndex: pages.length + 1,
            slideSubtitle: blk.title || ch.title,
          });
        }
        continue;
      }
      if (blk.startNewPageBefore && currentBlocks.length > 0) {
        flush();
      }
      const estMm = estimateBlockHeightMm(blk, config);

      // Orphan-heading prevention: keep headings / section dividers attached to the following block
      if (
        !isDeck &&
        config.preventOrphanHeadings !== false &&
        (blk.type === 'heading' || blk.type === 'chapter_divider') &&
        currentBlocks.length > 0
      ) {
        const nextBlk = ch.blocks[bi + 1];
        if (nextBlk && nextBlk.type !== 'page_break' && nextBlk.type !== 'full_page_image') {
          const nextMm = estimateBlockHeightMm(nextBlk, config);
          if (currentUsedMm + estMm + Math.min(nextMm, 48) > pageBodyCapacityMm) {
            flush();
          }
        }
      }

      // Slide mode favors crisp, airy slides (max ~2 blocks or 1 heavy block per slide)
      const slideOverfull = isDeck && (currentBlocks.length >= 2 || (currentBlocks.length >= 1 && currentUsedMm + estMm > pageBodyCapacityMm * 0.92));
      const printOverfull = !isDeck && currentBlocks.length > 0 && currentUsedMm + estMm > pageBodyCapacityMm;
      if (slideOverfull || printOverfull) {
        flush();
      }
      currentBlocks.push(blk);
      currentUsedMm += estMm;
    }
    flush();

    if (ch.blocks.length === 0 && !ch.showDividerPage && !isDeck) {
      pushPage({
        id: `pg_${ch.id}_empty`,
        kind: 'content',
        chapter: ch,
        blocks: [],
      });
    }
  }

  // 3. Auto-Generated Book Indexes (List of Figures, Formula Index, Glossary Index)
  if (config.showListOfFigures) {
    const figures: BookletIndexEntry[] = [];
    for (const p of pages) {
      if (p.kind !== 'content') continue;
      for (const blk of p.blocks) {
        if (blk.type === 'image_figure' || blk.type === 'diagram_scene' || blk.type === 'labeled_diagram' || blk.type === 'full_page_image') {
          figures.push({
            label: blk.title || blk.imageCaption || p.chapter?.title || 'Figure',
            detail: blk.imageCaption && blk.title ? blk.imageCaption : p.chapter?.title,
            pageNumber: p.pageNumber,
          });
        }
      }
    }
    if (figures.length > 0) {
      pushPage({ id: 'pg_idx_figures', kind: 'list_of_figures', blocks: [], indexEntries: figures });
    }
  }

  if (config.showFormulaIndex) {
    const formulas: BookletIndexEntry[] = [];
    for (const p of pages) {
      if (p.kind !== 'content') continue;
      for (const blk of p.blocks) {
        if (blk.type === 'law_formula' && blk.formulaLatex) {
          formulas.push({ label: blk.title || p.chapter?.title || 'Law', detail: blk.formulaLatex, pageNumber: p.pageNumber });
        } else if (blk.type === 'formula_sheet' && blk.formulaItems) {
          for (const fi of blk.formulaItems) {
            formulas.push({ label: fi.label, detail: fi.latex, pageNumber: p.pageNumber });
          }
        }
      }
    }
    if (formulas.length > 0) {
      pushPage({ id: 'pg_idx_formulas', kind: 'formula_index', blocks: [], indexEntries: formulas });
    }
  }

  if (config.showGlossaryIndex) {
    const terms: BookletIndexEntry[] = [];
    for (const p of pages) {
      if (p.kind !== 'content') continue;
      for (const blk of p.blocks) {
        if ((blk.type === 'vocabulary_table' || blk.type === 'bilingual_glossary') && blk.vocabRows) {
          for (const vr of blk.vocabRows) {
            if (vr.term) terms.push({ label: vr.term, detail: vr.meaning, pageNumber: p.pageNumber });
          }
        }
      }
    }
    if (terms.length > 0) {
      terms.sort((a, b) => a.label.localeCompare(b.label));
      pushPage({ id: 'pg_idx_glossary', kind: 'glossary_index', blocks: [], indexEntries: terms });
    }
  }

  // 4. Answer Key Appendix (shown in Teacher Edition, or in Student Edition when toggle is on)
  if (answerEntries.length > 0 && (config.editionMode === 'teacher' || config.showAnswerAppendix)) {
    const perPage = isDeck ? 4 : config.format === 'a5_pocket' ? 6 : 10;
    for (let i = 0; i < answerEntries.length; i += perPage) {
      pushPage({
        id: `pg_ans_${Math.floor(i / perPage) + 1}`,
        kind: 'answer_appendix',
        blocks: [],
        answerEntries: answerEntries.slice(i, i + perPage),
      });
    }
  }

  // 5. Back Cover
  if (config.showCover && config.cover.showBackCover) {
    pushPage({
      id: 'pg_back_cover',
      kind: 'back_cover',
      blocks: [],
    });
  }

  // Inject real computed TOC entries into reserved TOC page(s)
  for (let i = 0; i < tocPageCount; i++) {
    const slice = tocEntries.slice(i * chaptersPerTocPage, (i + 1) * chaptersPerTocPage);
    if (pages[tocStartIndex + i]) {
      pages[tocStartIndex + i].tocEntries = slice;
    }
  }

  // Compute display folio numbers (skip front/back covers from numeric folio count)
  const contentPages = pages.filter((p) => p.kind !== 'cover' && p.kind !== 'back_cover');
  const totalContent = contentPages.length;
  let runningDisplay = 0;
  for (const p of pages) {
    if (p.kind !== 'cover' && p.kind !== 'back_cover') {
      runningDisplay += 1;
      p.displayNumber = runningDisplay;
      p.totalContentPages = totalContent;
    } else {
      p.displayNumber = 0;
      p.totalContentPages = totalContent;
    }
  }

  // Sync TOC and Index page numbers to exact displayNumber so printed folio matches 100%
  const rawToDisplay = new Map<number, number>();
  for (const p of pages) {
    rawToDisplay.set(p.pageNumber, p.displayNumber);
  }
  for (const p of pages) {
    if (p.indexEntries) {
      for (const ie of p.indexEntries) {
        ie.pageNumber = rawToDisplay.get(ie.pageNumber) || ie.pageNumber;
      }
    }
  }
  for (const entry of tocEntries) {
    const matchPage = pages.find(
      (pg) => (pg.kind === 'chapter_divider' || pg.kind === 'content') && pg.chapter?.id === entry.chapterId
    );
    if (matchPage) {
      entry.pageNumber = matchPage.displayNumber;
    }
  }

  return { pages, tocEntries, answerEntries };
}

/**
 * Exports all rendered booklet pages (`[data-booklet-page="true"]`) inside containerEl
 * into a multi-page PDF matching the selected format (A4, B5, A5, 16:9 Landscape, or Handout).
 */
export async function exportBookletToPdf(
  containerEl: HTMLElement | null,
  filename: string,
  format: BookletDesignConfig['format'],
  options?: { dpi?: 150 | 200 | 300; onProgress?: (done: number, total: number) => void }
): Promise<number> {
  if (!containerEl) throw new Error('Booklet preview container is not mounted');
  const spec = BOOKLET_FORMAT_SPECS[format];
  const dpi = options?.dpi || 200;
  const pixelRatio = dpi === 300 ? 2.6 : dpi === 200 ? 2 : 1.5;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const pages = Array.from(containerEl.querySelectorAll<HTMLElement>('[data-booklet-page="true"]'));
  if (pages.length === 0) {
    throw new Error('No pages rendered to export');
  }

  // Temporarily clear zoom/transform on preview wrapper
  const stageEls = Array.from(containerEl.querySelectorAll<HTMLElement>('[data-booklet-scale="true"]'));
  const saved = stageEls.map((el) => ({ el, t: el.style.transform, z: el.style.zoom }));
  try {
    stageEls.forEach((el) => {
      el.style.transform = 'none';
      el.style.zoom = '1';
    });
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));

    const pdf = new jsPDF({
      orientation: spec.orientation,
      unit: 'mm',
      format: [spec.widthMm, spec.heightMm],
      compress: true,
    });

    for (let i = 0; i < pages.length; i++) {
      const el = pages[i];
      const w = el.offsetWidth || spec.previewW;
      const h = el.offsetHeight || spec.previewH;
      const png = await toPng(el, {
        width: w,
        height: h,
        pixelRatio,
        backgroundColor: '#ffffff',
        cacheBust: true,
        style: {
          transform: 'none',
          zoom: '1',
          margin: '0',
          boxShadow: 'none',
          borderRadius: '0',
        },
      });
      if (i > 0) {
        pdf.addPage([spec.widthMm, spec.heightMm], spec.orientation);
      }
      pdf.addImage(png, 'PNG', 0, 0, spec.widthMm, spec.heightMm, undefined, dpi === 300 ? 'SLOW' : 'FAST');
      options?.onProgress?.(i + 1, pages.length);
      // Yield to browser paint loop so 100-300 page books never freeze the UI
      if ((i + 1) % 2 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    const safeName = (filename || 'booklet').replace(/[^\w\u0600-\u06FF.-]+/g, '_');
    pdf.save(safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`);
    return pages.length;
  } finally {
    saved.forEach(({ el, t, z }) => {
      el.style.transform = t;
      el.style.zoom = z;
    });
  }
}

/**
 * Exports the booklet into an editable Microsoft Word (.docx) file
 * preserving RTL/LTR direction, chapters, study boxes, tables, vocab, and answer appendix.
 */
export async function exportBookletToDocx(booklet: BookletRecord): Promise<void> {
  const isRtl = booklet.language === 'ar';
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const children: Array<Paragraph | Table> = [];

  // Title Page Block
  if (booklet.config.cover.seriesLabel) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        bidirectional: isRtl,
        spacing: { before: 400, after: 120 },
        children: [new TextRun({ text: booklet.config.cover.seriesLabel, bold: true, size: 22, color: booklet.config.accentColor.replace('#', '') })],
      })
    );
  }
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: isRtl,
      spacing: { before: 300, after: 160 },
      children: [new TextRun({ text: booklet.config.cover.title || booklet.title, bold: true, size: 48, color: booklet.config.primaryColor.replace('#', '') })],
    })
  );
  if (booklet.config.cover.subtitle) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        bidirectional: isRtl,
        spacing: { after: 200 },
        children: [new TextRun({ text: booklet.config.cover.subtitle, size: 24, color: '475569' })],
      })
    );
  }
  const metaLine = [booklet.subject, booklet.gradeLevel, booklet.config.cover.authorName].filter(Boolean).join('  ·  ');
  if (metaLine) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        bidirectional: isRtl,
        spacing: { after: 400 },
        children: [new TextRun({ text: metaLine, size: 22, color: '334155', bold: true })],
      })
    );
  }
  if (booklet.config.protection.copyrightFooter) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        bidirectional: isRtl,
        spacing: { before: 200, after: 200 },
        children: [new TextRun({ text: booklet.config.protection.copyrightFooter, size: 18, color: '64748B' })],
      })
    );
  }

  for (const ch of booklet.chapters.filter((c) => !c.hidden)) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: align,
        bidirectional: isRtl,
        pageBreakBefore: true,
        spacing: { before: 200, after: 140 },
        children: [
          new TextRun({
            text: `${ch.numberLabel ? `${ch.numberLabel}: ` : ''}${ch.title}`,
            bold: true,
            size: 34,
            color: (ch.accentColor || booklet.config.primaryColor).replace('#', ''),
          }),
        ],
      })
    );
    if (ch.subtitle) {
      children.push(
        new Paragraph({
          alignment: align,
          bidirectional: isRtl,
          spacing: { after: 160 },
          children: [new TextRun({ text: ch.subtitle, italics: true, size: 22, color: '475569' })],
        })
      );
    }

    for (const blk of ch.blocks) {
      if (blk.type === 'page_break') {
        children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
        continue;
      }
      if (blk.type === 'blank_page') {
        const copies = Math.max(1, Math.min(10, Math.round(blk.repeatCount || 1)));
        for (let r = 0; r < copies; r++) {
          children.push(
            new Paragraph({
              pageBreakBefore: true,
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 200 },
              children: [
                ...(blk.title ? [new TextRun({ text: blk.title, bold: true, size: 24, color: booklet.config.primaryColor.replace('#', '') })] : []),
              ],
            })
          );
          if (blk.bodyHtml && stripHtmlPlain(blk.bodyHtml)) {
            children.push(
              new Paragraph({
                alignment: align,
                bidirectional: isRtl,
                spacing: { after: 200 },
                children: [new TextRun({ text: stripHtmlPlain(blk.bodyHtml), size: 20, color: '475569' })],
              })
            );
          }
          if (blk.pageSurface === 'lined' || blk.pageSurface === 'draft_workspace' || blk.pageSurface === 'cornell_notes') {
            for (let li = 0; li < 20; li++) {
              children.push(
                new Paragraph({
                  spacing: { after: 220 },
                  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' } },
                  children: [],
                })
              );
            }
          }
        }
        continue;
      }
      const meta = BOOKLET_BLOCK_META[blk.type];
      const label = blk.badgeText || (isRtl ? meta.labelAr : meta.labelEn);
      if (blk.title || (label && blk.type !== 'text')) {
        children.push(
          new Paragraph({
            alignment: align,
            bidirectional: isRtl,
            spacing: { before: 180, after: 60 },
            children: [
              ...(label && blk.type !== 'heading' && blk.type !== 'text'
                ? [new TextRun({ text: `[${label}] `, bold: true, size: 20, color: booklet.config.accentColor.replace('#', '') })]
                : []),
              ...(blk.title
                ? [new TextRun({ text: blk.title, bold: true, size: blk.type === 'heading' ? 28 : 24, color: '0F172A' })]
                : []),
            ],
          })
        );
      }
      if (blk.formulaLatex) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 60, after: 80 },
            children: [new TextRun({ text: blk.formulaLatex, bold: true, size: 24, color: booklet.config.primaryColor.replace('#', '') })],
          })
        );
      }
      const plain = stripHtmlPlain(blk.bodyHtml);
      if (plain) {
        children.push(
          new Paragraph({
            alignment: align,
            bidirectional: isRtl,
            spacing: { after: 100 },
            children: [new TextRun({ text: plain, size: 22 })],
          })
        );
      }
      if (blk.codeSnippet) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { before: 60, after: 80 },
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
              right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            },
            children: [new TextRun({ text: blk.codeSnippet, font: 'Courier New', size: 19, color: '0F172A' })],
          })
        );
      }
      if (blk.type === 'comparison_table' && blk.tableHeaders && blk.tableRows) {
        const rows = [
          new TableRow({
            children: blk.tableHeaders.map(
              (h) =>
                new TableCell({
                  children: [new Paragraph({ alignment: align, bidirectional: isRtl, children: [new TextRun({ text: h, bold: true, size: 20 })] })],
                })
            ),
          }),
          ...blk.tableRows.map(
            (r) =>
              new TableRow({
                children: r.cells.map(
                  (c) =>
                    new TableCell({
                      children: [new Paragraph({ alignment: align, bidirectional: isRtl, children: [new TextRun({ text: c, size: 20 })] })],
                    })
                ),
              })
          ),
        ];
        children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
      }
      if (blk.type === 'vocabulary_table' && blk.vocabRows) {
        const rows = [
          new TableRow({
            children: (isRtl ? ['المصطلح', 'النطق', 'المعنى', 'مثال'] : ['Term', 'IPA', 'Meaning', 'Example']).map(
              (h) =>
                new TableCell({
                  children: [new Paragraph({ alignment: align, bidirectional: isRtl, children: [new TextRun({ text: h, bold: true, size: 20 })] })],
                })
            ),
          }),
          ...blk.vocabRows.map(
            (v) =>
              new TableRow({
                children: [v.term, v.pronunciation || '', v.meaning, v.example || ''].map(
                  (c) =>
                    new TableCell({
                      children: [new Paragraph({ alignment: align, bidirectional: isRtl, children: [new TextRun({ text: c, size: 19 })] })],
                    })
                ),
              })
          ),
        ];
        children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
      }
      if (blk.type === 'bilingual_glossary' && blk.vocabRows) {
        const rows = [
          new TableRow({
            children: ['Term (EN)', 'المعنى بالعربية', 'Example / Note'].map(
              (h) =>
                new TableCell({
                  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, size: 20 })] })],
                })
            ),
          }),
          ...blk.vocabRows.map(
            (v) =>
              new TableRow({
                children: [v.term, v.meaning, v.example || ''].map(
                  (c) =>
                    new TableCell({
                      children: [new Paragraph({ alignment: align, bidirectional: isRtl, children: [new TextRun({ text: c, size: 19 })] })],
                    })
                ),
              })
          ),
        ];
        children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
      }
      if (blk.type === 'grammar_rule' && blk.grammarPattern) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            bidirectional: false,
            spacing: { before: 60, after: 80 },
            children: [new TextRun({ text: blk.grammarPattern, bold: true, size: 22, color: '1E3A8A' })],
          })
        );
      }
      if (blk.type === 'checklist_goals' && blk.checklistItems) {
        for (const item of blk.checklistItems) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 50 },
              children: [new TextRun({ text: `☐  ${item}`, size: 20 })],
            })
          );
        }
      }
      if (blk.type === 'flashcard_grid' && blk.flashcards) {
        for (const fc of blk.flashcards) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 60 },
              children: [
                new TextRun({ text: `${fc.front}: `, bold: true, size: 20 }),
                new TextRun({ text: fc.back, size: 20 }),
              ],
            })
          );
        }
      }
      if (blk.type === 'formula_sheet' && blk.formulaItems) {
        for (const fi of blk.formulaItems) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 60 },
              children: [
                new TextRun({ text: `${fi.label}: `, bold: true, size: 20 }),
                new TextRun({ text: `${fi.latex}${fi.note ? `  (${fi.note})` : ''}`, size: 20 }),
              ],
            })
          );
        }
      }
      if (blk.solutionHtml && blk.type === 'worked_example') {
        children.push(
          new Paragraph({
            alignment: align,
            bidirectional: isRtl,
            spacing: { after: 120 },
            children: [new TextRun({ text: stripHtmlPlain(blk.solutionHtml), size: 21, color: '065F46' })],
          })
        );
      }
      if (blk.type === 'solved_qa_pair') {
        if (blk.qaQuestionHtml) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { before: 60, after: 40 },
              children: [new TextRun({ text: `${isRtl ? 'س:' : 'Q:'} ${stripHtmlPlain(blk.qaQuestionHtml)}`, bold: true, size: 21, color: '0F172A' })],
            })
          );
        }
        if (blk.qaAnswerHtml) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 120 },
              children: [new TextRun({ text: `${isRtl ? 'ج:' : 'A:'} ${stripHtmlPlain(blk.qaAnswerHtml)}`, size: 21, color: '065F46' })],
            })
          );
        }
      }
      if (blk.type === 'unit_cover_card' && blk.checklistItems) {
        for (const item of blk.checklistItems) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 40 },
              children: [new TextRun({ text: `✦ ${item}`, size: 20, color: '334155' })],
            })
          );
        }
      }
      if (blk.type === 'full_page_image' && blk.imageCaption) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            bidirectional: isRtl,
            spacing: { before: 120, after: 120 },
            children: [new TextRun({ text: `[${blk.imageCaption}]`, italics: true, size: 20, color: '64748B' })],
          })
        );
      }
      if (blk.questionOptions && blk.questionOptions.length > 0) {
        for (let oi = 0; oi < blk.questionOptions.length; oi++) {
          const opt = blk.questionOptions[oi];
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 40 },
              children: [new TextRun({ text: `${oi + 1}) ${stripHtmlPlain(opt.textHtml)}`, size: 21 })],
            })
          );
        }
      }
      if (blk.type === 'poetry_verses' && blk.poetryLines) {
        for (const pl of blk.poetryLines) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              bidirectional: isRtl,
              spacing: { after: 60 },
              children: [
                new TextRun({ text: `${pl.right}    ✦    ${pl.left}`, bold: true, size: 22 }),
                ...(pl.note ? [new TextRun({ text: `   (${pl.note})`, italics: true, size: 18, color: '64748B' })] : []),
              ],
            })
          );
        }
      }
      if (blk.type === 'dialogue_bubbles' && blk.dialogueLines) {
        for (const dl of blk.dialogueLines) {
          children.push(
            new Paragraph({
              alignment: dl.side === 'end' ? (isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT) : align,
              bidirectional: isRtl,
              spacing: { after: 60 },
              children: [
                new TextRun({ text: `${dl.speaker}: `, bold: true, size: 21, color: booklet.config.primaryColor.replace('#', '') }),
                new TextRun({ text: dl.text, size: 21 }),
                ...(dl.translation ? [new TextRun({ text: `  [${dl.translation}]`, italics: true, size: 18, color: '64748B' })] : []),
              ],
            })
          );
        }
      }
      if (blk.type === 'timeline_flow' && blk.timelineEvents) {
        for (const ev of blk.timelineEvents) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 70 },
              children: [
                new TextRun({ text: `[${ev.date}] `, bold: true, size: 20, color: booklet.config.accentColor.replace('#', '') }),
                new TextRun({ text: `${ev.title}: `, bold: true, size: 21 }),
                new TextRun({ text: ev.detail, size: 20, color: '334155' }),
              ],
            })
          );
        }
      }
      if (blk.type === 'math_steps' && blk.mathStepRows) {
        for (const ms of blk.mathStepRows) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: { after: 55 },
              children: [
                new TextRun({ text: ms.expr, bold: true, font: 'Courier New', size: 21 }),
                ...(ms.reason ? [new TextRun({ text: `    ← ${ms.reason}`, italics: true, size: 19, color: '475569' })] : []),
              ],
            })
          );
        }
      }
      if (blk.type === 'handwriting_trace' && blk.traceItems) {
        for (const tr of blk.traceItems) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 80 },
              border: { bottom: { style: BorderStyle.DOTTED, size: 4, color: '94A3B8' } },
              children: [
                new TextRun({ text: tr.text, bold: true, size: 28, color: '94A3B8' }),
                ...(tr.phonetic ? [new TextRun({ text: `   ${tr.phonetic}`, size: 18, color: '64748B' })] : []),
              ],
            })
          );
        }
      }
      if (blk.type === 'qr_media_card' && blk.qrUrl) {
        children.push(
          new Paragraph({
            alignment: align,
            bidirectional: isRtl,
            spacing: { after: 80 },
            children: [
              new TextRun({ text: `${blk.qrLabel || 'Link'}: `, bold: true, size: 20 }),
              new TextRun({ text: blk.qrUrl, size: 19, color: '1D4ED8' }),
            ],
          })
        );
      }
      if (blk.type === 'labeled_diagram' && blk.pins) {
        for (const pin of blk.pins) {
          children.push(
            new Paragraph({
              alignment: align,
              bidirectional: isRtl,
              spacing: { after: 45 },
              children: [
                new TextRun({ text: `(${pin.num}) ${pin.label}: `, bold: true, size: 20 }),
                new TextRun({ text: pin.detail || '', size: 20, color: '475569' }),
              ],
            })
          );
        }
      }
    }
  }

  // Answer Appendix
  const answers = booklet.config.showAnswerAppendix ? collectAnswerAppendix(booklet.chapters) : [];
  if (answers.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: align,
        bidirectional: isRtl,
        pageBreakBefore: true,
        spacing: { before: 200, after: 140 },
        children: [new TextRun({ text: isRtl ? 'ملحق الإجابات النموذجية' : 'Model Answer Appendix', bold: true, size: 32, color: booklet.config.primaryColor.replace('#', '') })],
      })
    );
    for (const ans of answers) {
      children.push(
        new Paragraph({
          alignment: align,
          bidirectional: isRtl,
          spacing: { after: 90 },
          children: [
            new TextRun({ text: `${ans.index}. ${ans.label}: `, bold: true, size: 21 }),
            new TextRun({ text: stripHtmlPlain(ans.solutionHtml), size: 21, color: '065F46' }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (booklet.title || 'booklet').replace(/[^\w\u0600-\u06FF.-]+/g, '_');
  saveAs(blob, `${safeName}.docx`);
}
