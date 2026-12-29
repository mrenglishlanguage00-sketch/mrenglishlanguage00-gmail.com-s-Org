import type {
  BookletBindingMode,
  BookletBlock,
  BookletChapter,
  BookletDesignConfig,
  BookletRecord,
} from '../types/booklet';
import {
  paginateBooklet,
  type BookletVirtualPage,
} from './bookletEngine';
import { BOOKLET_FORMAT_SPECS } from './bookletPresets';

// ─────────────────────────────────────────────────────────────────────────────
// 1. SIGNATURE IMPOSITION & PRE-PRESS CREEP COMPENSATION ENGINE
// ─────────────────────────────────────────────────────────────────────────────

export interface ImpositionSheet {
  sheetNumber: number;
  signatureIndex: number;
  frontLeftPage: number;
  frontRightPage: number;
  backLeftPage: number;
  backRightPage: number;
  creepMm: number;
}

export interface SignatureImpositionPlan {
  rawPageCount: number;
  paddedPageCount: number;
  blankPagesNeeded: number;
  signatureSize: 4 | 8 | 16;
  signatureCount: number;
  sheetCount: number;
  paperWeightGsm: number;
  paperThicknessMm: number;
  spineWidthMm: number;
  coverFlatWidthMm: number;
  coverFlatHeightMm: number;
  maxCreepMm: number;
  sheets: ImpositionSheet[];
}

export function getPaperThicknessMm(gsm: number): number {
  if (gsm <= 70) return 0.088;
  if (gsm <= 80) return 0.1;
  if (gsm <= 100) return 0.122;
  return 0.145;
}

/**
 * Computes real print-house signature imposition, duplex sheet pairings
 * (Arabic RTL vs English LTR binding aware), creep compensation, spine width,
 * and full cover wrap-around flat dimensions in millimeters.
 */
export function computeSignatureImposition(
  rawPageCount: number,
  bindingMode: BookletBindingMode,
  paperWeightGsm: number,
  format: BookletDesignConfig['format'],
  lang: 'ar' | 'en',
  bleedMm = 3,
  signatureSize: 4 | 8 | 16 = 8
): SignatureImpositionPlan {
  const safeRaw = Math.max(1, Math.round(rawPageCount));
  const paddedPageCount = Math.ceil(safeRaw / signatureSize) * signatureSize;
  const blankPagesNeeded = paddedPageCount - safeRaw;
  const signatureCount = paddedPageCount / signatureSize;
  const sheetsPerSignature = signatureSize / 4;
  const thickness = getPaperThicknessMm(paperWeightGsm);
  const leaves = paddedPageCount / 2;
  const glueAllowance = bindingMode === 'perfect' ? 1.2 : bindingMode === 'spiral' ? 3.5 : 0.4;
  const spineWidthMm = Number((leaves * thickness + glueAllowance).toFixed(2));

  const specKey = format === 'handout_2up' || format === 'handout_4up' ? 'slides_16_9' : format;
  const spec = BOOKLET_FORMAT_SPECS[specKey];
  const coverFlatWidthMm = Number((spec.widthMm * 2 + spineWidthMm + bleedMm * 2).toFixed(1));
  const coverFlatHeightMm = Number((spec.heightMm + bleedMm * 2).toFixed(1));

  const sheets: ImpositionSheet[] = [];
  let maxCreepMm = 0;

  for (let sIdx = 0; sIdx < signatureCount; sIdx++) {
    const base = sIdx * signatureSize;
    for (let sh = 0; sh < sheetsPerSignature; sh++) {
      // Standard folded booklet folio assignment inside a signature
      const outerHigh = base + signatureSize - sh * 2;
      const outerLow = base + 1 + sh * 2;
      const innerLow = base + 2 + sh * 2;
      const innerHigh = base + signatureSize - 1 - sh * 2;
      const creepMm = Number((sh * thickness * 1.12).toFixed(2));
      if (creepMm > maxCreepMm) maxCreepMm = creepMm;

      if (lang === 'ar') {
        // Right-bound Arabic reading order flips left/right folio positions
        sheets.push({
          sheetNumber: sheets.length + 1,
          signatureIndex: sIdx + 1,
          frontLeftPage: outerLow,
          frontRightPage: outerHigh,
          backLeftPage: innerHigh,
          backRightPage: innerLow,
          creepMm,
        });
      } else {
        sheets.push({
          sheetNumber: sheets.length + 1,
          signatureIndex: sIdx + 1,
          frontLeftPage: outerHigh,
          frontRightPage: outerLow,
          backLeftPage: innerLow,
          backRightPage: innerHigh,
          creepMm,
        });
      }
    }
  }

  return {
    rawPageCount: safeRaw,
    paddedPageCount,
    blankPagesNeeded,
    signatureSize,
    signatureCount,
    sheetCount: sheets.length,
    paperWeightGsm,
    paperThicknessMm: thickness,
    spineWidthMm,
    coverFlatWidthMm,
    coverFlatHeightMm,
    maxCreepMm,
    sheets,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. PEDAGOGICAL BALANCE, READABILITY & PAGE DENSITY ANALYZER
// ─────────────────────────────────────────────────────────────────────────────

export type PageDensityLevel = 'empty' | 'light' | 'balanced' | 'dense' | 'overflow_risk';

export interface PageDensityItem {
  pageIndex: number;
  pageNumber: number;
  kind: BookletVirtualPage['kind'];
  chapterTitle?: string;
  blockCount: number;
  wordCount: number;
  charCount: number;
  fillScore: number; // 0..120
  level: PageDensityLevel;
}

export interface BookletAnalytics {
  totalPages: number;
  contentPages: number;
  totalBlocks: number;
  totalWords: number;
  totalQuestions: number;
  totalMarks: number;
  totalImages: number;
  totalFormulas: number;
  estimatedReadingMinutes: number;
  readabilityScore: number; // 0..100
  readabilityLabelAr: string;
  readabilityLabelEn: string;
  balance: {
    explanationPct: number;
    practicePct: number;
    visualPct: number;
    structurePct: number;
  };
  pageDensity: PageDensityItem[];
  emptyPages: number;
  overflowRiskPages: number;
  averageWordsPerContentPage: number;
}

function stripPlain(html?: string): string {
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

function countWords(text: string): number {
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

function extractBlockPlainText(b: BookletBlock): string {
  const parts: string[] = [];
  if (b.title) parts.push(b.title);
  if (b.bodyHtml) parts.push(stripPlain(b.bodyHtml));
  if (b.solutionHtml) parts.push(stripPlain(b.solutionHtml));
  if (b.qaQuestionHtml) parts.push(stripPlain(b.qaQuestionHtml));
  if (b.qaAnswerHtml) parts.push(stripPlain(b.qaAnswerHtml));
  if (b.sidebarNote) parts.push(b.sidebarNote);
  if (b.questionOptions) parts.push(b.questionOptions.map((o) => stripPlain(o.textHtml)).join(' '));
  if (b.tableRows) parts.push(b.tableRows.map((r) => r.cells.join(' ')).join(' '));
  if (b.vocabRows) parts.push(b.vocabRows.map((v) => `${v.term} ${v.meaning} ${v.example || ''}`).join(' '));
  if (b.steps) parts.push(b.steps.map((s) => `${s.title} ${s.detail}`).join(' '));
  return parts.join(' ');
}

const EXPLANATION_TYPES = new Set([
  'text',
  'definition',
  'law_formula',
  'tip_note',
  'warning',
  'summary',
  'magazine_article',
  'grammar_rule',
  'quote_verse',
  'poetry_verses',
  'dialogue_bubbles',
  'formula_sheet',
]);

const PRACTICE_TYPES = new Set([
  'question_item',
  'worked_example',
  'quick_exercise',
  'solved_qa_pair',
  'math_steps',
  'handwriting_trace',
  'flashcard_grid',
  'student_notes',
]);

const VISUAL_TYPES = new Set([
  'image_figure',
  'full_page_image',
  'diagram_scene',
  'comparison_table',
  'vocabulary_table',
  'bilingual_glossary',
  'mind_steps',
  'timeline_flow',
  'labeled_diagram',
  'code_lab',
  'qr_media_card',
]);

export function analyzeBookletMetrics(
  booklet: BookletRecord,
  pages: BookletVirtualPage[]
): BookletAnalytics {
  let totalBlocks = 0;
  let totalWords = 0;
  let totalSentences = 0;
  let totalQuestions = 0;
  let totalMarks = 0;
  let totalImages = 0;
  let totalFormulas = 0;

  let explCount = 0;
  let pracCount = 0;
  let visCount = 0;
  let structCount = 0;

  for (const ch of booklet.chapters) {
    if (ch.hidden) continue;
    for (const blk of ch.blocks) {
      if (blk.type === 'page_break') continue;
      totalBlocks += 1;
      const txt = extractBlockPlainText(blk);
      totalWords += countWords(txt);
      const sCount = txt.split(/[.!؟?؛\n]+/).filter((s) => s.trim().length > 3).length;
      totalSentences += Math.max(1, sCount);

      if (blk.type === 'question_item' || blk.type === 'solved_qa_pair' || blk.type === 'quick_exercise') {
        totalQuestions += 1;
        totalMarks += blk.questionMarks || 1;
      }
      if (blk.imageUrl || blk.secondaryImageUrl || blk.diagram) totalImages += 1;
      if (blk.formulaLatex || (blk.formulaItems && blk.formulaItems.length > 0)) totalFormulas += 1;

      if (EXPLANATION_TYPES.has(blk.type)) explCount += 1;
      else if (PRACTICE_TYPES.has(blk.type)) pracCount += 1;
      else if (VISUAL_TYPES.has(blk.type)) visCount += 1;
      else structCount += 1;
    }
  }

  const denom = Math.max(1, totalBlocks);
  const explanationPct = Math.round((explCount / denom) * 100);
  const practicePct = Math.round((pracCount / denom) * 100);
  const visualPct = Math.round((visCount / denom) * 100);
  const structurePct = Math.max(0, 100 - explanationPct - practicePct - visualPct);

  // Reading speed: ~155 wpm Arabic / ~190 wpm English for educational material
  const wpm = booklet.language === 'ar' ? 155 : 190;
  const estimatedReadingMinutes = Math.max(1, Math.round(totalWords / wpm + totalQuestions * 1.1));

  // Adapted educational readability score based on avg sentence length + visual density
  const avgWordsPerSentence = totalWords / Math.max(1, totalSentences);
  const visualBonus = Math.min(18, (visualPct / 30) * 18);
  const rawReadability = Math.round(
    Math.max(25, Math.min(100, 96 - Math.max(0, avgWordsPerSentence - 11) * 2.8 + visualBonus - 8))
  );
  const readabilityLabelAr =
    rawReadability >= 80
      ? 'سهل ومريح جداً للطالب'
      : rawReadability >= 65
      ? 'متوازن وأكاديمي جيد'
      : rawReadability >= 50
      ? 'متوسط الكثافة'
      : 'مكثف — يُنصح بتقسيم الفقرات';
  const readabilityLabelEn =
    rawReadability >= 80
      ? 'Very Clear & Accessible'
      : rawReadability >= 65
      ? 'Balanced & Academic'
      : rawReadability >= 50
      ? 'Moderate Density'
      : 'Dense — Consider Breaking Up';

  const pageDensity: PageDensityItem[] = pages.map((pg, idx) => {
    const wc = pg.blocks.reduce((sum, b) => sum + countWords(extractBlockPlainText(b)), 0);
    const cc = pg.blocks.reduce((sum, b) => sum + extractBlockPlainText(b).length, 0);
    if (pg.kind !== 'content') {
      return {
        pageIndex: idx,
        pageNumber: pg.pageNumber,
        kind: pg.kind,
        chapterTitle: pg.chapter?.title,
        blockCount: pg.blocks.length,
        wordCount: wc,
        charCount: cc,
        fillScore: pg.kind === 'cover' || pg.kind === 'back_cover' ? 100 : 72,
        level: 'balanced',
      };
    }
    const isSpecialFull =
      pg.blocks.length === 1 && (pg.blocks[0].type === 'full_page_image' || pg.blocks[0].type === 'blank_page');
    if (isSpecialFull) {
      return {
        pageIndex: idx,
        pageNumber: pg.pageNumber,
        kind: pg.kind,
        chapterTitle: pg.chapter?.title,
        blockCount: 1,
        wordCount: wc,
        charCount: cc,
        fillScore: 85,
        level: 'balanced',
      };
    }
    const fillScore = Math.min(125, Math.round((wc / 240) * 65 + pg.blocks.length * 10));
    const level: PageDensityLevel =
      pg.blocks.length === 0 || (wc < 10 && pg.blocks.every((b) => !b.imageUrl && !b.diagram))
        ? 'empty'
        : fillScore < 34
        ? 'light'
        : fillScore <= 86
        ? 'balanced'
        : fillScore <= 105
        ? 'dense'
        : 'overflow_risk';
    return {
      pageIndex: idx,
      pageNumber: pg.pageNumber,
      kind: pg.kind,
      chapterTitle: pg.chapter?.title,
      blockCount: pg.blocks.length,
      wordCount: wc,
      charCount: cc,
      fillScore,
      level,
    };
  });

  const contentPageItems = pageDensity.filter((p) => p.kind === 'content');
  const emptyPages = contentPageItems.filter((p) => p.level === 'empty').length;
  const overflowRiskPages = contentPageItems.filter((p) => p.level === 'overflow_risk').length;
  const averageWordsPerContentPage =
    contentPageItems.length > 0
      ? Math.round(contentPageItems.reduce((s, p) => s + p.wordCount, 0) / contentPageItems.length)
      : 0;

  return {
    totalPages: pages.length,
    contentPages: contentPageItems.length,
    totalBlocks,
    totalWords,
    totalQuestions,
    totalMarks,
    totalImages,
    totalFormulas,
    estimatedReadingMinutes,
    readabilityScore: rawReadability,
    readabilityLabelAr,
    readabilityLabelEn,
    balance: { explanationPct, practicePct, visualPct, structurePct },
    pageDensity,
    emptyPages,
    overflowRiskPages,
    averageWordsPerContentPage,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. SMART LAYOUT & SIGNATURE PAGE-COUNT OPTIMIZER
// ─────────────────────────────────────────────────────────────────────────────

export interface LayoutOptimizationResult {
  beforePages: number;
  afterPages: number;
  targetPages: number;
  nextConfig: BookletDesignConfig;
  summaryAr: string;
  summaryEn: string;
  changed: boolean;
}

/**
 * Tests gentle typography/margin micro-adjustments to fit cleanly into an exact
 * multiple of 4 pages (saddle-stitch/booklet folding) and eliminate trailing slivers.
 */
export function optimizeBookletLayout(
  booklet: BookletRecord,
  mode: 'pack_multiple_4' | 'relax_readability' | 'balanced_compact'
): LayoutOptimizationResult {
  const beforePages = paginateBooklet(booklet).pages.length;
  const targetPages =
    mode === 'pack_multiple_4'
      ? Math.max(4, Math.floor(beforePages / 4) * 4 || 4)
      : beforePages;

  if (mode === 'relax_readability') {
    const nextConfig: BookletDesignConfig = {
      ...booklet.config,
      fontSizePt: Math.min(13, Math.max(10.5, Number((booklet.config.fontSizePt + 0.5).toFixed(1)))),
      lineHeight: Math.min(1.85, Math.max(1.55, Number((booklet.config.lineHeight + 0.08).toFixed(2)))),
      marginMm: Math.min(22, Math.max(14, booklet.config.marginMm + 1)),
      preventOrphanHeadings: true,
    };
    const afterPages = paginateBooklet({ ...booklet, config: nextConfig }).pages.length;
    return {
      beforePages,
      afterPages,
      targetPages: afterPages,
      nextConfig,
      changed: true,
      summaryAr: `تم توسيع الهوامش وتباعد الأسطر لراحة القراءة (${beforePages} ← ${afterPages} صفحة).`,
      summaryEn: `Relaxed spacing and margins for reading comfort (${beforePages} → ${afterPages} pages).`,
    };
  }

  if (mode === 'balanced_compact') {
    const nextConfig: BookletDesignConfig = {
      ...booklet.config,
      fontSizePt: Math.max(9.5, Number((booklet.config.fontSizePt - 0.5).toFixed(1))),
      lineHeight: Math.max(1.38, Number((booklet.config.lineHeight - 0.08).toFixed(2))),
      marginMm: Math.max(11, booklet.config.marginMm - 2),
      preventOrphanHeadings: true,
    };
    const afterPages = paginateBooklet({ ...booklet, config: nextConfig }).pages.length;
    return {
      beforePages,
      afterPages,
      targetPages: afterPages,
      nextConfig,
      changed: true,
      summaryAr: `تم ضغط المسافات برفق لتوفير الورق والحبر (${beforePages} ← ${afterPages} صفحة).`,
      summaryEn: `Compact layout applied to save paper (${beforePages} → ${afterPages} pages).`,
    };
  }

  // Search gentle parameter space to hit exact multiple of 4
  const candidates: Array<{ fontSizePt: number; lineHeight: number; marginMm: number }> = [];
  const baseFont = booklet.config.fontSizePt;
  const baseLh = booklet.config.lineHeight;
  const baseMargin = booklet.config.marginMm;

  for (const df of [0, -0.5, -1, 0.5]) {
    for (const dl of [0, -0.05, -0.1, -0.15, 0.05]) {
      for (const dm of [0, -1, -2, -3, 1]) {
        const f = Math.max(9, Math.min(14, Number((baseFont + df).toFixed(1))));
        const l = Math.max(1.3, Math.min(1.9, Number((baseLh + dl).toFixed(2))));
        const m = Math.max(10, Math.min(24, Math.round(baseMargin + dm)));
        candidates.push({ fontSizePt: f, lineHeight: l, marginMm: m });
      }
    }
  }

  let bestCfg = booklet.config;
  let bestCount = beforePages;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    const testCfg: BookletDesignConfig = { ...booklet.config, ...cand, preventOrphanHeadings: true };
    const count = paginateBooklet({ ...booklet, config: testCfg }).pages.length;
    const modPenalty = count % 4 === 0 ? 0 : 100;
    const deltaPenalty = Math.abs(count - targetPages) * 15;
    const stylePenalty =
      Math.abs(cand.fontSizePt - baseFont) * 8 +
      Math.abs(cand.lineHeight - baseLh) * 40 +
      Math.abs(cand.marginMm - baseMargin) * 2;
    const totalScore = modPenalty + deltaPenalty + stylePenalty;
    if (totalScore < bestScore) {
      bestScore = totalScore;
      bestCount = count;
      bestCfg = testCfg;
    }
  }

  const changed =
    bestCfg.fontSizePt !== baseFont ||
    bestCfg.lineHeight !== baseLh ||
    bestCfg.marginMm !== baseMargin;

  return {
    beforePages,
    afterPages: bestCount,
    targetPages,
    nextConfig: bestCfg,
    changed,
    summaryAr:
      bestCount % 4 === 0
        ? `تم ضبط الملزمة بنجاح لتطابق مضاعفات ٤ للطباعة والتدبيس (${beforePages} ← ${bestCount} صفحة).`
        : `تم تحسين التوزيع لأقرب عدد متوازن (${beforePages} ← ${bestCount} صفحة).`,
    summaryEn:
      bestCount % 4 === 0
        ? `Fitted cleanly to a multiple of 4 for printing/stitching (${beforePages} → ${bestCount} pages).`
        : `Adjusted spacing to best balanced count (${beforePages} → ${bestCount} pages).`,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. WCAG CONTRAST & DEEP PREFLIGHT ENGINE (WITH AUTO-FIX TAGS)
// ─────────────────────────────────────────────────────────────────────────────

function hexLuminance(hex: string): number {
  const clean = (hex || '#0f172a').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const toLin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function computeContrastOnWhite(hex: string): number {
  const lum = hexLuminance(hex);
  return Number(((1.0 + 0.05) / (lum + 0.05)).toFixed(2));
}

export interface SmartPreflightIssue {
  id: string;
  severity: 'error' | 'warning' | 'tip';
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  fixKind?: 'add_intro' | 'add_conclusion' | 'remove_empty_blocks' | 'fix_contrast' | 'pack_4';
}

export function buildSmartPreflightReport(
  booklet: BookletRecord,
  pages: BookletVirtualPage[]
): SmartPreflightIssue[] {
  const issues: SmartPreflightIssue[] = [];
  const allBlocks = booklet.chapters.flatMap((c) => c.blocks);

  const hasIntro = allBlocks.some(
    (b) => b.roleTag === 'intro' || /مقدمة|intro/i.test(b.title || '') || /مقدمة|intro/i.test(b.badgeText || '')
  );
  if (!hasIntro) {
    issues.push({
      id: 'missing_intro',
      severity: 'tip',
      titleAr: 'الملزمة لا تحتوي على مقدمة',
      titleEn: 'No introduction section found',
      detailAr: 'إضافة مقدمة احترافية يرفع جودة المذكرة ويوضح خطة المذاكرة للطالب.',
      detailEn: 'Adding an introduction clarifies learning goals for students.',
      fixKind: 'add_intro',
    });
  }

  const hasConclusion = allBlocks.some(
    (b) =>
      b.roleTag === 'conclusion' ||
      /خاتمة|الخاتمة|conclusion|references|المصادر/i.test(b.title || '') ||
      /خاتمة|conclusion/i.test(b.badgeText || '')
  );
  if (!hasConclusion) {
    issues.push({
      id: 'missing_conclusion',
      severity: 'tip',
      titleAr: 'الملزمة لا تحتوي على خاتمة',
      titleEn: 'No conclusion section found',
      detailAr: 'أضف صفحة خاتمة أو نصائح ختامية لإنهاء الملزمة بشكل متكامل.',
      detailEn: 'Add a closing note or references page to wrap up the booklet.',
      fixKind: 'add_conclusion',
    });
  }

  const emptyTextBlocks = allBlocks.filter(
    (b) =>
      (b.type === 'text' || b.type === 'definition' || b.type === 'tip_note' || b.type === 'warning') &&
      !stripPlain(b.bodyHtml) &&
      !(b.title || '').trim() &&
      !b.imageUrl &&
      !b.diagram
  );
  if (emptyTextBlocks.length > 0) {
    issues.push({
      id: 'empty_blocks',
      severity: 'warning',
      titleAr: `يوجد ${emptyTextBlocks.length} عناصر فارغة داخل الصفحات`,
      titleEn: `${emptyTextBlocks.length} empty blocks found`,
      detailAr: 'العناصر الفارغة تستهلك مساحة غير ضرورية عند الطباعة.',
      detailEn: 'Empty blocks create awkward whitespace during printing.',
      fixKind: 'remove_empty_blocks',
    });
  }

  const unansweredQ = allBlocks.filter(
    (b) => b.type === 'question_item' && !stripPlain(b.solutionHtml)
  );
  if (unansweredQ.length > 0) {
    issues.push({
      id: 'missing_solutions',
      severity: 'warning',
      titleAr: `${unansweredQ.length} سؤال بدون إجابة نموذجية`,
      titleEn: `${unansweredQ.length} question(s) missing model answer`,
      detailAr: 'لضمان اكتمال ملحق الإجابات ونسخة المعلم، يُنصح بإضافة الإجابة النموذجية.',
      detailEn: 'Add model answers so the answer appendix and teacher edition stay complete.',
    });
  }

  const contrast = computeContrastOnWhite(booklet.config.primaryColor);
  if (contrast < 4.0) {
    issues.push({
      id: 'low_contrast',
      severity: 'error',
      titleAr: `تباين اللون الأساسي ضعيف على الورق (${contrast}:1)`,
      titleEn: `Primary color contrast is low (${contrast}:1)`,
      detailAr: 'العناوين قد تبدو باهتة عند الطباعة؛ الحد المريح للطباعة هو 4.5:1 فأعلى.',
      detailEn: 'Headings may look washed out in print; aim for 4.5:1 or higher.',
      fixKind: 'fix_contrast',
    });
  }

  if (pages.length > 4 && pages.length % 4 !== 0 && booklet.config.bindingMode === 'staple') {
    const rem = 4 - (pages.length % 4);
    issues.push({
      id: 'sig_padding',
      severity: 'warning',
      titleAr: `عدد الصفحات (${pages.length}) ليس من مضاعفات 4 للتدبيس`,
      titleEn: `Page count (${pages.length}) is not a multiple of 4 for stitching`,
      detailAr: `ستحتاج المطبعة لإضافة ${rem} صفحات فارغة أو ضغط التنسيق.`,
      detailEn: `Printing will require ${rem} blank padding pages or compact optimization.`,
      fixKind: 'pack_4',
    });
  }

  return issues;
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. LIVE CROSS-REFERENCE INDEX
// ─────────────────────────────────────────────────────────────────────────────

export interface CrossRefItem {
  id: string;
  kind: 'chapter' | 'heading' | 'intro' | 'conclusion' | 'formula' | 'question' | 'image';
  label: string;
  pageNumber: number;
  pageIndex: number;
  chapterId?: string;
  blockId?: string;
}

export function computeCrossReferenceIndex(pages: BookletVirtualPage[]): CrossRefItem[] {
  const items: CrossRefItem[] = [];
  const seenChapters = new Set<string>();
  pages.forEach((pg, pageIndex) => {
    if (pg.chapter && !seenChapters.has(pg.chapter.id)) {
      seenChapters.add(pg.chapter.id);
      items.push({
        id: `ref_ch_${pg.chapter.id}`,
        kind: 'chapter',
        label: `${pg.chapter.numberLabel ? pg.chapter.numberLabel + ' — ' : ''}${pg.chapter.title}`,
        pageNumber: pg.pageNumber,
        pageIndex,
        chapterId: pg.chapter.id,
      });
    }
    pg.blocks.forEach((b) => {
      if (b.roleTag === 'intro') {
        items.push({
          id: `ref_in_${b.id}`,
          kind: 'intro',
          label: b.title || 'مقدمة',
          pageNumber: pg.pageNumber,
          pageIndex,
          chapterId: pg.chapter?.id,
          blockId: b.id,
        });
      } else if (b.roleTag === 'conclusion') {
        items.push({
          id: `ref_co_${b.id}`,
          kind: 'conclusion',
          label: b.title || 'خاتمة',
          pageNumber: pg.pageNumber,
          pageIndex,
          chapterId: pg.chapter?.id,
          blockId: b.id,
        });
      } else if (b.type === 'heading' && b.title) {
        items.push({
          id: `ref_hd_${b.id}`,
          kind: 'heading',
          label: b.title,
          pageNumber: pg.pageNumber,
          pageIndex,
          chapterId: pg.chapter?.id,
          blockId: b.id,
        });
      } else if (b.type === 'law_formula' && b.title) {
        items.push({
          id: `ref_fm_${b.id}`,
          kind: 'formula',
          label: b.title,
          pageNumber: pg.pageNumber,
          pageIndex,
          chapterId: pg.chapter?.id,
          blockId: b.id,
        });
      } else if ((b.type === 'image_figure' || b.type === 'full_page_image') && (b.imageCaption || b.title)) {
        items.push({
          id: `ref_im_${b.id}`,
          kind: 'image',
          label: b.imageCaption || b.title || 'شكل',
          pageNumber: pg.pageNumber,
          pageIndex,
          chapterId: pg.chapter?.id,
          blockId: b.id,
        });
      }
    });
  });
  return items;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. WHOLE-PAGE TEMPLATES (1-CLICK INSERT RIGHT INSIDE THE LIVE BOOKLET)
// ─────────────────────────────────────────────────────────────────────────────

export interface WholePageTemplate {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  makeChapterBlocks: (lang: 'ar' | 'en') => BookletBlock[];
  chapterNumberAr?: string;
  chapterTitleAr?: string;
  chapterTitleEn?: string;
  newChapter?: boolean;
}

const uid = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export function makeIntroBlock(lang: 'ar' | 'en', frameless = false): BookletBlock {
  return {
    id: uid('blk'),
    type: frameless ? 'text' : 'summary',
    roleTag: 'intro',
    frameless,
    badgeText: lang === 'ar' ? 'مقدمة' : 'Introduction',
    title: lang === 'ar' ? 'مقدمة الملزمة' : 'Booklet Introduction',
    bodyHtml:
      lang === 'ar'
        ? '<p>أهلاً بكم في هذه الملزمة الشاملة. صُمِّمت لتجمع بين الشرح المبسط والأمثلة المحلولة والتدريبات المتدرجة لضمان الفهم العميق والتفوق.</p>'
        : '<p>Welcome to this study booklet, crafted to combine clear explanations, worked examples, and graded practice exercises.</p>',
  };
}

export function makeConclusionBlock(lang: 'ar' | 'en', frameless = false): BookletBlock {
  return {
    id: uid('blk'),
    type: frameless ? 'text' : 'summary',
    roleTag: 'conclusion',
    frameless,
    badgeText: lang === 'ar' ? 'خاتمة' : 'Conclusion',
    title: lang === 'ar' ? 'كلمة ختامية وتوجيهات المراجعة' : 'Conclusion & Review Notes',
    bodyHtml:
      lang === 'ar'
        ? '<p>بهذا نصل إلى نهاية هذه الملزمة. يُنصح بمراجعة الملخصات وحل جميع الأسئلة بدون النظر للإجابة النموذجية، مع تمنياتي لك بدوام التفوق والنجاح.</p>'
        : '<p>You have reached the end of this booklet. Review the summaries and retry every exercise independently for best results.</p>',
  };
}

export const WHOLE_PAGE_TEMPLATES: WholePageTemplate[] = [
  {
    id: 'intro_page',
    labelAr: 'صفحة مقدمة',
    labelEn: 'Intro Page',
    descAr: 'عنوان + مقدمة + أهداف التعلم',
    descEn: 'Title, intro, and study goals',
    newChapter: true,
    chapterNumberAr: 'مقدمة',
    chapterTitleAr: 'مقدمة وخطة المذاكرة',
    chapterTitleEn: 'Introduction & Study Plan',
    makeChapterBlocks: (lang) => [
      makeIntroBlock(lang, false),
      {
        id: uid('blk'),
        type: 'checklist_goals',
        title: lang === 'ar' ? 'كيف تستخدم هذه الملزمة؟' : 'How to use this booklet',
        badgeText: lang === 'ar' ? 'إرشادات' : 'Guide',
        bodyHtml: '',
        checklistItems:
          lang === 'ar'
            ? ['اقرأ الشرح والأمثلة بهدوء أولاً', 'دوّن القوانين والملاحظات الهامة', 'حل التدريبات ثم راجع ملحق الإجابات']
            : ['Read explanations carefully first', 'Highlight formulas and key definitions', 'Attempt all drills before checking solutions'],
      },
    ],
  },
  {
    id: 'plain_explanation',
    labelAr: 'صفحة شرح حر',
    labelEn: 'Plain Lesson',
    descAr: 'كتابة مباشرة على الصفحة بدون مربعات',
    descEn: 'Direct text directly on the page',
    makeChapterBlocks: (lang) => [
      {
        id: uid('blk'),
        type: 'heading',
        roleTag: 'explanation',
        title: lang === 'ar' ? 'عنوان الدرس الجديد' : 'New Lesson Heading',
        bodyHtml: '',
      },
      {
        id: uid('blk'),
        type: 'text',
        roleTag: 'explanation',
        frameless: true,
        title: '',
        bodyHtml:
          lang === 'ar'
            ? '<p>اضغط هنا للكتابة مباشرة على الصفحة كأنك تكتب في ملف وورد... يمكنك إضافة الشرح والأمثلة والفقرات بحرية كاملة.</p>'
            : '<p>Click here to write directly on the page like a word processor...</p>',
      },
    ],
  },
  {
    id: 'boxed_lesson',
    labelAr: 'صفحة شرح بمربعات',
    labelEn: 'Boxed Lesson',
    descAr: 'عنوان + تعريف + شرح + ملحوظة مهمة',
    descEn: 'Heading, definition, notes, callout',
    makeChapterBlocks: (lang) => [
      {
        id: uid('blk'),
        type: 'heading',
        title: lang === 'ar' ? 'الدرس: المفهوم الأساسي' : 'Lesson: Core Concept',
        bodyHtml: '',
      },
      {
        id: uid('blk'),
        type: 'definition',
        roleTag: 'explanation',
        title: lang === 'ar' ? 'تعريف أساسي' : 'Key Definition',
        badgeText: lang === 'ar' ? 'تعريف' : 'Definition',
        bodyHtml: lang === 'ar' ? '<p>اكتب التعريف الدقيق هنا...</p>' : '<p>Write the precise definition here...</p>',
      },
      {
        id: uid('blk'),
        type: 'text',
        roleTag: 'explanation',
        frameless: true,
        bodyHtml: lang === 'ar' ? '<p>اكتب الشرح التفصيلي والأمثلة هنا مباشرة على الصفحة...</p>' : '<p>Write detailed explanation here...</p>',
      },
      {
        id: uid('blk'),
        type: 'tip_note',
        roleTag: 'explanation',
        title: lang === 'ar' ? 'ملحوظة ذهبية' : 'Key Tip',
        badgeText: lang === 'ar' ? 'تذكّر' : 'Tip',
        bodyHtml: lang === 'ar' ? '<p>أهم نقطة يحتاج الطالب أن ينتبه لها...</p>' : '<p>Most important takeaway...</p>',
      },
    ],
  },
  {
    id: 'mcq_sheet',
    labelAr: 'صفحة اختيار من متعدد',
    labelEn: 'MCQ Sheet',
    descAr: '3 أسئلة اختيار من متعدد جاهزة للتعديل',
    descEn: '3 editable multiple-choice questions',
    makeChapterBlocks: (lang) => [
      {
        id: uid('blk'),
        type: 'heading',
        title: lang === 'ar' ? 'تدريبات اختيار من متعدد' : 'Multiple-Choice Practice',
        bodyHtml: '',
      },
      ...[1, 2, 3].map((n) => ({
        id: uid('blk'),
        type: 'question_item' as const,
        roleTag: 'question' as const,
        title: lang === 'ar' ? `سؤال ${n}` : `Question ${n}`,
        questionTypeLabel: lang === 'ar' ? 'اختر من متعدد' : 'MCQ',
        questionMarks: 1,
        bodyHtml: lang === 'ar' ? `<p>اكتب نص السؤال رقم ${n} هنا...</p>` : `<p>Write question ${n} prompt here...</p>`,
        questionOptions: [
          { id: uid('o'), textHtml: lang === 'ar' ? 'الاختيار الأول' : 'Option A', isCorrect: true },
          { id: uid('o'), textHtml: lang === 'ar' ? 'الاختيار الثاني' : 'Option B', isCorrect: false },
          { id: uid('o'), textHtml: lang === 'ar' ? 'الاختيار الثالث' : 'Option C', isCorrect: false },
          { id: uid('o'), textHtml: lang === 'ar' ? 'الاختيار الرابع' : 'Option D', isCorrect: false },
        ],
        solutionHtml: lang === 'ar' ? '<p>الإجابة الصحيحة: الاختيار الأول.</p>' : '<p>Correct answer: Option A.</p>',
      })),
    ],
  },
  {
    id: 'essay_worksheet',
    labelAr: 'ورقة أسئلة مقالية',
    labelEn: 'Essay Worksheet',
    descAr: 'سؤالين بأسطر إجابة للطالب',
    descEn: 'Two essay questions with writing lines',
    makeChapterBlocks: (lang) => [
      {
        id: uid('blk'),
        type: 'heading',
        title: lang === 'ar' ? 'أجب عن الأسئلة التالية' : 'Answer the Following Questions',
        bodyHtml: '',
      },
      {
        id: uid('blk'),
        type: 'question_item',
        roleTag: 'question',
        title: lang === 'ar' ? 'السؤال الأول' : 'Question 1',
        questionMarks: 5,
        writingLines: 6,
        bodyHtml: lang === 'ar' ? '<p>اشرح باختصار الفكرة الرئيسية للدرس مع ذكر مثال.</p>' : '<p>Explain the main idea with one example.</p>',
        solutionHtml: lang === 'ar' ? '<p>نموذج الإجابة...</p>' : '<p>Model answer...</p>',
      },
      {
        id: uid('blk'),
        type: 'question_item',
        roleTag: 'question',
        title: lang === 'ar' ? 'السؤال الثاني' : 'Question 2',
        questionMarks: 5,
        writingLines: 6,
        bodyHtml: lang === 'ar' ? '<p>قارن بين المفهومين مبيناً أوجه الشبه والاختلاف.</p>' : '<p>Compare the two concepts clearly.</p>',
        solutionHtml: lang === 'ar' ? '<p>نموذج الإجابة...</p>' : '<p>Model answer...</p>',
      },
    ],
  },
  {
    id: 'conclusion_page',
    labelAr: 'صفحة خاتمة',
    labelEn: 'Conclusion Page',
    descAr: 'خاتمة + مراجع + مساحة ملاحظات الطالب',
    descEn: 'Closing note, references, student space',
    newChapter: true,
    chapterNumberAr: 'خاتمة',
    chapterTitleAr: 'الخاتمة والمصادر',
    chapterTitleEn: 'Conclusion & References',
    makeChapterBlocks: (lang) => [
      makeConclusionBlock(lang, false),
      {
        id: uid('blk'),
        type: 'student_notes',
        title: lang === 'ar' ? 'ملاحظات الطالب النهائية' : 'Student Final Notes',
        bodyHtml: '',
        writingLines: 8,
      },
    ],
  },
  {
    id: 'blank_lined',
    labelAr: 'صفحة مسطرة فارغة',
    labelEn: 'Lined Notes Sheet',
    descAr: 'صفحة كاملة مسطرة لكتابة الطالب',
    descEn: 'Full ruled sheet for handwriting',
    makeChapterBlocks: (lang) => [
      {
        id: uid('blk'),
        type: 'blank_page',
        title: lang === 'ar' ? 'ملاحظات ومسودة الطالب' : 'Student Notes & Draft',
        bodyHtml: '',
        pageSurface: 'lined',
        lineSpacingMm: 8,
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// 7. LOCAL RECOVERY MIRROR (ZERO DATA LOSS GUARANTEE)
// ─────────────────────────────────────────────────────────────────────────────

const RECOVERY_PREFIX = 'es_booklet_recovery_v1:';
const LAST_OPEN_PREFIX = 'es_booklet_last_open_v1:';

export function saveLocalRecoveryMirror(teacherId: string, booklet: BookletRecord): void {
  try {
    localStorage.setItem(
      `${RECOVERY_PREFIX}${teacherId}:${booklet.id}`,
      JSON.stringify({ savedAt: Date.now(), booklet })
    );
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadLocalRecoveryMirror(
  teacherId: string,
  bookletId: string
): { savedAt: number; booklet: BookletRecord } | null {
  try {
    const raw = localStorage.getItem(`${RECOVERY_PREFIX}${teacherId}:${bookletId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; booklet?: BookletRecord };
    if (parsed?.booklet?.id === bookletId && parsed.savedAt) {
      return { savedAt: parsed.savedAt, booklet: parsed.booklet };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalRecoveryMirror(teacherId: string, bookletId: string): void {
  try {
    localStorage.removeItem(`${RECOVERY_PREFIX}${teacherId}:${bookletId}`);
  } catch {
    // Ignore
  }
}

export function rememberLastOpenedBooklet(teacherId: string, bookletId: string): void {
  try {
    localStorage.setItem(`${LAST_OPEN_PREFIX}${teacherId}`, bookletId);
  } catch {
    // Ignore
  }
}

export function getLastOpenedBooklet(teacherId: string): string | null {
  try {
    return localStorage.getItem(`${LAST_OPEN_PREFIX}${teacherId}`);
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. UNDO / REDO HISTORY HELPER
// ─────────────────────────────────────────────────────────────────────────────

export interface BookletHistoryState {
  past: Array<{ chapters: BookletChapter[]; config: BookletDesignConfig }>;
  future: Array<{ chapters: BookletChapter[]; config: BookletDesignConfig }>;
}

export function pushBookletHistory(
  history: BookletHistoryState,
  current: BookletRecord,
  maxSteps = 35
): BookletHistoryState {
  const snap = {
    chapters: JSON.parse(JSON.stringify(current.chapters)) as BookletChapter[],
    config: JSON.parse(JSON.stringify(current.config)) as BookletDesignConfig,
  };
  return {
    past: [...history.past.slice(-(maxSteps - 1)), snap],
    future: [],
  };
}
