import type {
  BookletBlock,
  BookletBrandKit,
  BookletChapter,
  BookletCustomBlockTemplate,
  BookletDesignConfig,
  BookletRecord,
  BookletSnapshot,
  BookletStageBand,
  BookletSubjectCategory,
} from '../types/booklet';
import type { ExamFolder, Question } from '../types/exam';
import type { BookletVirtualPage } from './bookletEngine';
import {
  BOOKLET_THEMES,
  buildConfigFromTheme,
  createEmptyBlock,
} from './bookletPresets';

// ──────────────────────────────────────────────────────────────────────────
// 1. REAL PRINTING-PRESS SPINE WIDTH CALCULATOR
// ──────────────────────────────────────────────────────────────────────────
export function computeSpineWidthMm(
  pageCount: number,
  paperWeightGsm: number = 80,
  bindingMode: BookletDesignConfig['bindingMode'] = 'perfect'
): number {
  const safePages = Math.max(2, pageCount);
  const sheets = Math.ceil(safePages / 2);
  // Standard uncoated woodfree sheet caliper approximations (mm per sheet)
  const caliper =
    paperWeightGsm <= 70 ? 0.088 :
    paperWeightGsm <= 80 ? 0.104 :
    paperWeightGsm <= 100 ? 0.125 :
    0.15;
  const coverBoard = bindingMode === 'perfect' ? 0.6 : bindingMode === 'spiral' ? 1.8 : 0.25;
  return Number((sheets * caliper + coverBoard).toFixed(1));
}

// ──────────────────────────────────────────────────────────────────────────
// 2. STAGE 1 — GUIDED BEGINNER CREATION WIZARD
//    Builds a richly pre-filled multi-chapter booklet in 3 clicks
// ──────────────────────────────────────────────────────────────────────────
export type GuidedBookletGoal =
  | 'comprehensive_explanation'
  | 'exam_revision'
  | 'practice_workbook'
  | 'language_course'
  | 'university_handbook';

export interface GuidedWizardOptions {
  title: string;
  subject: string;
  category: BookletSubjectCategory;
  stage: BookletStageBand;
  gradeLevel: string;
  language: 'ar' | 'en';
  goal: GuidedBookletGoal;
  targetPages: 20 | 40 | 80 | 120;
  chapterCount: number;
  teacherName: string;
  institutionName: string;
  editionMode: 'student' | 'teacher';
  themeId?: string;
}

export function buildGuidedBookletDraft(
  opts: GuidedWizardOptions
): Omit<BookletRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'> {
  const isAr = opts.language === 'ar';
  const matchedTheme =
    BOOKLET_THEMES.find((t) => t.id === opts.themeId) ||
    BOOKLET_THEMES.find((t) => t.category === opts.category && t.stage === opts.stage) ||
    BOOKLET_THEMES.find((t) => t.category === opts.category) ||
    BOOKLET_THEMES[0];

  const config = buildConfigFromTheme(
    matchedTheme,
    {
      format: opts.targetPages >= 80 ? 'b5_textbook' : 'a4_portrait',
      bindingMode: opts.targetPages >= 60 ? 'perfect' : 'spiral',
      editionMode: opts.editionMode,
      showToc: true,
      showAnswerAppendix: true,
      showListOfFigures: opts.targetPages >= 40,
      showFormulaIndex: opts.category === 'math' || opts.category === 'physics' || opts.category === 'chemistry',
      showGlossaryIndex: opts.category === 'english' || opts.category === 'languages' || opts.category === 'arabic',
      showSpineBadge: opts.targetPages >= 40,
      cover: {
        ...buildConfigFromTheme(matchedTheme, {}, {
          teacherName: opts.teacherName,
          institution: opts.institutionName,
          lang: opts.language,
          title: opts.title,
        }).cover,
        subjectLabel: opts.subject,
        gradeLabel: opts.gradeLevel,
        showBackCover: true,
        paperWeightGsm: opts.targetPages >= 80 ? 80 : 100,
      },
    },
    {
      teacherName: opts.teacherName,
      institution: opts.institutionName,
      lang: opts.language,
      title: opts.title,
    }
  );

  const count = Math.max(1, Math.min(12, opts.chapterCount));
  const chapters: BookletChapter[] = [];

  for (let i = 0; i < count; i++) {
    const chNum = i + 1;
    const blocks: BookletBlock[] = [];
    blocks.push({
      ...createEmptyBlock('unit_cover_card', opts.language),
      badgeText: isAr ? `الوحدة ${chNum}` : `Unit ${chNum}`,
      title: isAr ? `أهداف وخريطة الوحدة ${chNum}` : `Unit ${chNum} Overview & Goals`,
    });

    if (opts.goal === 'comprehensive_explanation') {
      blocks.push(createEmptyBlock('definition', opts.language));
      blocks.push(createEmptyBlock('text', opts.language));
      if (opts.category === 'math' || opts.category === 'physics' || opts.category === 'chemistry') {
        blocks.push(createEmptyBlock('law_formula', opts.language));
        blocks.push(createEmptyBlock('math_steps', opts.language));
      } else if (opts.category === 'arabic') {
        blocks.push(createEmptyBlock('poetry_verses', opts.language));
        blocks.push(createEmptyBlock('grammar_rule', opts.language));
      } else if (opts.category === 'humanities' || opts.category === 'islamic') {
        blocks.push(createEmptyBlock('timeline_flow', opts.language));
        blocks.push(createEmptyBlock('quote_verse', opts.language));
      } else {
        blocks.push(createEmptyBlock('tip_note', opts.language));
      }
      blocks.push(createEmptyBlock('worked_example', opts.language));
      blocks.push(createEmptyBlock('quick_exercise', opts.language));
      blocks.push(createEmptyBlock('summary', opts.language));
    } else if (opts.goal === 'exam_revision') {
      blocks.push(createEmptyBlock('summary', opts.language));
      blocks.push(createEmptyBlock('warning', opts.language));
      blocks.push(createEmptyBlock('solved_qa_pair', opts.language));
      blocks.push(createEmptyBlock('flashcard_grid', opts.language));
      blocks.push(createEmptyBlock('question_item', opts.language));
      blocks.push(createEmptyBlock('checklist_goals', opts.language));
    } else if (opts.goal === 'practice_workbook') {
      blocks.push(createEmptyBlock('tip_note', opts.language));
      blocks.push(createEmptyBlock('worked_example', opts.language));
      blocks.push({ ...createEmptyBlock('question_item', opts.language), writingLines: 4, answerSpaceStyle: 'lined' });
      blocks.push({ ...createEmptyBlock('question_item', opts.language), writingLines: 4, answerSpaceStyle: 'dotted' });
      blocks.push({ ...createEmptyBlock('blank_page', opts.language), pageSurface: 'draft_workspace', repeatCount: 1 });
    } else if (opts.goal === 'language_course') {
      blocks.push(createEmptyBlock('vocabulary_table', opts.language));
      blocks.push(createEmptyBlock('dialogue_bubbles', opts.language));
      blocks.push(createEmptyBlock('grammar_rule', opts.language));
      blocks.push(createEmptyBlock('handwriting_trace', opts.language));
      blocks.push(createEmptyBlock('qr_media_card', opts.language));
      blocks.push(createEmptyBlock('quick_exercise', opts.language));
    } else {
      blocks.push(createEmptyBlock('text', opts.language));
      blocks.push(createEmptyBlock('comparison_table', opts.language));
      blocks.push(createEmptyBlock('labeled_diagram', opts.language));
      blocks.push(createEmptyBlock('worked_example', opts.language));
      blocks.push(createEmptyBlock('bilingual_glossary', opts.language));
    }

    chapters.push({
      id: `ch_wiz_${Date.now().toString(36)}_${i}`,
      orderIndex: i,
      partTitle: count >= 4 ? (i < Math.ceil(count / 2) ? (isAr ? 'الجزء الأول' : 'Part I') : (isAr ? 'الجزء الثاني' : 'Part II')) : undefined,
      numberLabel: isAr ? `الفصل ${chNum}` : `Chapter ${chNum}`,
      title: isAr ? `عنوان الفصل ${chNum} — بدّل هذا النص` : `Chapter ${chNum} — Replace this title`,
      subtitle: isAr ? 'ملخص تمهيدي قصير يظهر تحت عنوان الفصل' : 'Brief chapter subtitle',
      showDividerPage: true,
      layoutMode: opts.goal === 'university_handbook' ? 'cornell_split' : 'full',
      blocks,
    });
  }

  return {
    title: opts.title,
    subject: opts.subject,
    category: opts.category,
    stage: opts.stage,
    gradeLevel: opts.gradeLevel,
    language: opts.language,
    description: isAr
      ? `تم إنشاء هذه المذكرة عبر المعالج الذكي (${opts.targetPages} صفحة تقريباً).`
      : `Created via Guided Wizard (~${opts.targetPages} target pages).`,
    pageCountEstimate: opts.targetPages,
    config,
    chapters,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// 3. STAGE 4 — SMART RAW TEXT / CSV / EXAM / BANK IMPORTERS
// ──────────────────────────────────────────────────────────────────────────
function escapeHtmlSimple(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function parseRawTextToBlocks(rawText: string, lang: 'ar' | 'en' = 'ar'): BookletBlock[] {
  const isAr = lang === 'ar';
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const sections = normalized.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const blocks: BookletBlock[] = [];
  const makeId = (i: number) => `blk_imp_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`;

  sections.forEach((sec, idx) => {
    const lines = sec.split('\n').map((l) => l.trim()).filter(Boolean);
    const first = lines[0] || '';
    const rest = lines.slice(1).join('\n');

    // Heading (# Heading or short line ending with ":")
    if (/^#{1,3}\s+/.test(first) || (lines.length === 1 && first.length <= 72 && (first.endsWith(':') || first.endsWith('：')))) {
      blocks.push({
        id: makeId(idx),
        type: 'heading',
        title: first.replace(/^#{1,3}\s+/, '').replace(/[:：]$/, '').trim(),
        bodyHtml: '',
      });
      return;
    }

    // Definition
    if (/^(تعريف|مفهوم|Definition|Term)\s*[:：-]/i.test(first)) {
      blocks.push({
        id: makeId(idx),
        type: 'definition',
        badgeText: isAr ? 'تعريف' : 'Definition',
        title: first.replace(/^(تعريف|مفهوم|Definition|Term)\s*[:：-]\s*/i, '').trim().slice(0, 80),
        bodyHtml: `<p>${escapeHtmlSimple(rest || first).replace(/\n/g, '<br/>')}</p>`,
      });
      return;
    }

    // Warning / Tip / Summary
    if (/^(انتبه|تنبيه|تحذير|خطأ شائع|Warning|Watch Out|Note|ملاحظة|فكرة)\s*[:：-]/i.test(first)) {
      const isWarn = /^(انتبه|تنبيه|تحذير|خطأ شائع|Warning|Watch Out)/i.test(first);
      blocks.push({
        id: makeId(idx),
        type: isWarn ? 'warning' : 'tip_note',
        badgeText: isWarn ? (isAr ? 'انتبه' : 'Watch Out') : (isAr ? 'ملاحظة' : 'Tip'),
        title: first.split(/[:：]/)[0].trim(),
        bodyHtml: `<p>${escapeHtmlSimple(sec.replace(/^[^:：]+[:：]\s*/, '')).replace(/\n/g, '<br/>')}</p>`,
      });
      return;
    }

    if (/^(خلاصة|ملخص|Summary|Key Takeaways)/i.test(first)) {
      const items = lines.slice(1).map((l) => `<li>${escapeHtmlSimple(l.replace(/^[-*•\d.)]+\s*/, ''))}</li>`).join('');
      blocks.push({
        id: makeId(idx),
        type: 'summary',
        badgeText: isAr ? 'خلاصة الدرس' : 'Summary',
        title: first.replace(/[:：]$/, ''),
        bodyHtml: items ? `<ul>${items}</ul>` : `<p>${escapeHtmlSimple(first)}</p>`,
      });
      return;
    }

    // Worked Example (with optional Answer/الحل line)
    if (/^(مثال|Example)\s*[\d١-٩()]*\s*[:：-]?/i.test(first)) {
      const splitAns = sec.split(/\n(?=الحل|الإجابة|Solution|Answer)\s*[:：]/i);
      const promptPart = splitAns[0] || sec;
      const ansPart = splitAns[1] || '';
      blocks.push({
        id: makeId(idx),
        type: 'worked_example',
        badgeText: isAr ? 'مثال محلول' : 'Worked Example',
        title: first.slice(0, 60),
        bodyHtml: `<p>${escapeHtmlSimple(promptPart.replace(/^[^\n]*\n?/, '') || promptPart).replace(/\n/g, '<br/>')}</p>`,
        solutionHtml: ansPart ? `<p>${escapeHtmlSimple(ansPart).replace(/\n/g, '<br/>')}</p>` : undefined,
      });
      return;
    }

    // MCQ Question detection (stem + lines starting with A) / B) / أ) / ب))
    const optStartIdx = lines.findIndex((l) => /^([A-Da-dأبجد])\s*[).\-–:]\s+/.test(l));
    if (optStartIdx >= 1 && lines.length - optStartIdx >= 2) {
      const stem = lines.slice(0, optStartIdx).join(' ');
      const optLines = lines.slice(optStartIdx);
      const answerLine = optLines.find((l) => /^(الإجابة|الجواب|Answer|Key)\s*[:：]/i.test(l));
      const cleanOptLines = optLines.filter((l) => !/^(الإجابة|الجواب|Answer|Key)\s*[:：]/i.test(l));
      const answerToken = answerLine ? answerLine.replace(/^[^:：]+[:：]\s*/, '').trim().charAt(0).toUpperCase() : '';
      const options = cleanOptLines.slice(0, 6).map((ol, oIdx) => {
        const m = ol.match(/^([A-Da-dأبجد])\s*[).\-–:]\s+(.*)$/);
        const letter = (m?.[1] || '').toUpperCase();
        const text = (m?.[2] || ol).trim();
        const isCorrect = Boolean(answerToken && letter && (letter === answerToken || (answerLine || '').includes(text)));
        return {
          id: `opt_${idx}_${oIdx}`,
          textHtml: `<p>${escapeHtmlSimple(text)}</p>`,
          isCorrect,
        };
      });
      blocks.push({
        id: makeId(idx),
        type: 'question_item',
        badgeText: isAr ? 'سؤال' : 'Question',
        title: isAr ? `سؤال ${idx + 1}` : `Question ${idx + 1}`,
        bodyHtml: `<p>${escapeHtmlSimple(stem.replace(/^(س|Q)?\s*\d*[).\-–:]?\s*/i, ''))}</p>`,
        questionOptions: options,
        questionMarks: 1,
        questionTypeLabel: 'mcq_single',
        solutionHtml: answerLine ? `<p>${escapeHtmlSimple(answerLine)}</p>` : undefined,
      });
      return;
    }

    // Bullet list
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      blocks.push({
        id: makeId(idx),
        type: 'text',
        bodyHtml: `<ul>${lines.map((l) => `<li>${escapeHtmlSimple(l.replace(/^[-*•]\s+/, ''))}</li>`).join('')}</ul>`,
      });
      return;
    }

    // Default rich text paragraph
    blocks.push({
      id: makeId(idx),
      type: 'text',
      bodyHtml: `<p>${escapeHtmlSimple(sec).replace(/\n/g, '<br/>')}</p>`,
    });
  });

  return blocks;
}

export function parseCsvToTableBlock(
  csvText: string,
  mode: 'comparison_table' | 'vocabulary_table',
  lang: 'ar' | 'en' = 'ar'
): BookletBlock | null {
  const isAr = lang === 'ar';
  const rows = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const sep = line.includes('\t') ? '\t' : ',';
      return line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    })
    .filter((r) => r.some(Boolean));

  if (rows.length < 2) return null;
  const id = `blk_csv_${Date.now().toString(36)}`;

  if (mode === 'vocabulary_table') {
    const startIdx = /^(term|word|الكلمة|المصطلح)/i.test(rows[0][0] || '') ? 1 : 0;
    return {
      id,
      type: 'vocabulary_table',
      badgeText: isAr ? 'المفردات' : 'Vocabulary',
      title: isAr ? 'جدول مفردات مستورد' : 'Imported Vocabulary Table',
      bodyHtml: '',
      vocabRows: rows.slice(startIdx, startIdx + 80).map((r) => ({
        term: r[0] || '',
        meaning: r[1] || '',
        pronunciation: r[2] || undefined,
        example: r[3] || undefined,
      })),
    };
  }

  const headers = rows[0].slice(0, 6);
  return {
    id,
    type: 'comparison_table',
    badgeText: isAr ? 'مقارنة' : 'Comparison',
    title: isAr ? 'جدول مقارنة مستورد' : 'Imported Comparison Table',
    bodyHtml: '',
    tableHeaders: headers,
    tableRows: rows.slice(1, 45).map((r) => ({
      cells: headers.map((_, ci) => r[ci] || ''),
    })),
  };
}

export function convertExamToChapter(
  exam: ExamFolder,
  allQuestions: Question[],
  lang: 'ar' | 'en' = 'ar'
): BookletChapter {
  const isAr = lang === 'ar';
  const examQs = allQuestions
    .filter((q) => q.examId === exam.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const blocks: BookletBlock[] = examQs.map((q, idx) => ({
    id: `blk_exq_${Date.now().toString(36)}_${idx}`,
    type: 'question_item',
    title: `${isAr ? 'سؤال' : 'Question'} ${idx + 1}`,
    badgeText: exam.subject || (isAr ? 'تدريب امتحان' : 'Exam Drill'),
    bodyHtml: q.stemHtml,
    solutionHtml: q.modelAnswerHtml,
    sourceQuestionId: q.id,
    questionMarks: q.marks,
    questionOptions: q.options,
    questionTypeLabel: q.type,
    writingLines: q.answerSpaceLines || (q.options?.length ? 0 : 3),
    drawingBoxHeightMm: q.drawingBoxHeightMm || 0,
    diagram: q.geometryScene
      ? { kind: 'geometry', scene: q.geometryScene, scalePct: q.geometryScalePct || 70 }
      : q.physicsScene
      ? { kind: 'physics', scene: q.physicsScene, scalePct: q.physicsScalePct || 70 }
      : q.chemistryScene
      ? { kind: 'chemistry', scene: q.chemistryScene, scalePct: q.chemistryScalePct || 70 }
      : q.algebraScene
      ? { kind: 'algebra', scene: q.algebraScene, scalePct: q.algebraScalePct || 70 }
      : undefined,
  }));

  return {
    id: `ch_exam_${Date.now().toString(36)}`,
    orderIndex: 99,
    numberLabel: isAr ? 'تدريبات' : 'Practice',
    title: exam.title,
    subtitle: isAr
      ? `${examQs.length} سؤالاً · ${exam.totalMarks} درجة`
      : `${examQs.length} questions · ${exam.totalMarks} marks`,
    showDividerPage: true,
    blocks,
  };
}

export function buildRevisionChapterFromBank(
  allQuestions: Question[],
  opts: {
    title: string;
    totalCount: number;
    easyPct: number;
    mediumPct: number;
    hardPct: number;
    bankId?: string | null;
    lang: 'ar' | 'en';
  }
): BookletChapter {
  const isAr = opts.lang === 'ar';
  const pool = allQuestions.filter((q) => (opts.bankId ? q.bankId === opts.bankId : true));
  const easy = pool.filter((q) => q.difficulty === 'easy');
  const med = pool.filter((q) => q.difficulty === 'medium');
  const hard = pool.filter((q) => q.difficulty === 'hard');

  const n = Math.max(1, Math.min(opts.totalCount, pool.length || 1));
  const eWant = Math.round((n * opts.easyPct) / 100);
  const mWant = Math.round((n * opts.mediumPct) / 100);
  const hWant = Math.max(0, n - eWant - mWant);

  const pick = (arr: Question[], count: number) => arr.slice(0, count);
  const selected = [...pick(easy, eWant), ...pick(med, mWant), ...pick(hard, hWant)];
  const usedIds = new Set(selected.map((q) => q.id));
  for (const q of pool) {
    if (selected.length >= n) break;
    if (!usedIds.has(q.id)) {
      selected.push(q);
      usedIds.add(q.id);
    }
  }

  return {
    id: `ch_quiz_${Date.now().toString(36)}`,
    orderIndex: 99,
    numberLabel: isAr ? 'مراجعة' : 'Review',
    title: opts.title || (isAr ? 'مراجعة متدرجة من بنك الأسئلة' : 'Smart Bank Revision'),
    subtitle: isAr
      ? `${selected.length} سؤالاً متوازناً حسب الصعوبة`
      : `${selected.length} balanced questions`,
    showDividerPage: true,
    blocks: selected.map((q, idx) => ({
      id: `blk_rv_${Date.now().toString(36)}_${idx}`,
      type: 'question_item',
      title: `${isAr ? 'سؤال' : 'Q'}${idx + 1}`,
      badgeText: q.difficulty === 'easy' ? (isAr ? 'سهل' : 'Easy') : q.difficulty === 'hard' ? (isAr ? 'صعب' : 'Hard') : (isAr ? 'متوسط' : 'Medium'),
      bodyHtml: q.stemHtml,
      solutionHtml: q.modelAnswerHtml,
      sourceQuestionId: q.id,
      questionMarks: q.marks,
      questionOptions: q.options,
      questionTypeLabel: q.type,
      writingLines: q.answerSpaceLines || (q.options?.length ? 0 : 2),
    })),
  };
}

// ──────────────────────────────────────────────────────────────────────────
// 4. STAGE 1 — VISUAL QUALITY PREFLIGHT AUDITOR
// ──────────────────────────────────────────────────────────────────────────
export interface BookletQualityIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  fixAction?: 'enable_orphan_guard' | 'remove_empty_chapters' | 'add_author_info' | 'enable_alternating' | 'enable_toc';
}

export function auditBookletQuality(
  booklet: BookletRecord,
  pages: BookletVirtualPage[]
): BookletQualityIssue[] {
  const issues: BookletQualityIssue[] = [];
  const { config, chapters } = booklet;

  if (config.preventOrphanHeadings === false) {
    issues.push({
      id: 'orphan_guard_off',
      severity: 'warning',
      titleAr: 'حارس منع العناوين اليتيمة متوقف',
      titleEn: 'Orphan heading guard is disabled',
      detailAr: 'قد يظهر عنوان في أسفل صفحة بينما ينتقل شرحه للصفحة التالية.',
      detailEn: 'A heading might sit at the bottom of a page without its content.',
      fixAction: 'enable_orphan_guard',
    });
  }

  const emptyCh = chapters.filter((c) => !c.hidden && c.blocks.length === 0);
  if (emptyCh.length > 0) {
    issues.push({
      id: 'empty_chapters',
      severity: 'warning',
      titleAr: `${emptyCh.length} فصل بدون محتوى`,
      titleEn: `${emptyCh.length} empty chapter(s)`,
      detailAr: `الفصول الفارغة تُنشئ صفحات خالية عند الطباعة (${emptyCh.map((c) => c.title).slice(0, 2).join('، ')}).`,
      detailEn: 'Empty chapters generate blank printed pages.',
      fixAction: 'remove_empty_chapters',
    });
  }

  if (config.showCover && !config.cover.authorName?.trim()) {
    issues.push({
      id: 'missing_author',
      severity: 'info',
      titleAr: 'اسم المؤلف/المعلم غير مكتوب على الغلاف',
      titleEn: 'Author name missing on cover',
      detailAr: 'إضافة اسمك ومؤسستك يمنح الملزمة هوية رسمية ويحفظ حقوقك.',
      detailEn: 'Adding your name protects attribution and looks published.',
      fixAction: 'add_author_info',
    });
  }

  if (pages.length >= 20 && !config.showToc) {
    issues.push({
      id: 'missing_toc',
      severity: 'warning',
      titleAr: 'مذكرة كبيرة بدون فهرس تلقائي',
      titleEn: 'Large booklet missing Table of Contents',
      detailAr: `تجاوز عدد الصفحات ${pages.length} صفحة؛ يُنصح بتفعيل الفهرس التلقائي لتسهيل التصفح.`,
      detailEn: 'With 20+ pages, a Table of Contents dramatically improves usability.',
      fixAction: 'enable_toc',
    });
  }

  if (pages.length >= 40 && !config.alternatingMargins) {
    issues.push({
      id: 'no_alternating',
      severity: 'warning',
      titleAr: 'الهوامش المتقابلة للطباعة على الوجهين غير مفعّلة',
      titleEn: 'Alternating duplex gutter margins disabled',
      detailAr: 'للملازم السميكة (40+ صفحة)، تبديل هامش التجليد يمنع ضياع النص داخل السلك أو الكعب.',
      detailEn: 'Enable alternating margins for thick double-sided printed books.',
      fixAction: 'enable_alternating',
    });
  }

  const missingAnswers = chapters
    .flatMap((c) => c.blocks)
    .filter((b) => b.type === 'question_item' && (!b.solutionHtml || !b.solutionHtml.replace(/<[^>]+>/g, '').trim()));
  if (missingAnswers.length > 0) {
    issues.push({
      id: 'missing_answers',
      severity: 'warning',
      titleAr: `${missingAnswers.length} سؤال بدون إجابة نموذجية`,
      titleEn: `${missingAnswers.length} question(s) missing model answer`,
      detailAr: 'لن تظهر هذه الأسئلة في ملحق الإجابة أو في نسخة المعلم المحلولة.',
      detailEn: 'These items will not appear in the Answer Key or Teacher Edition.',
    });
  }

  const uncaptionedImgs = chapters
    .flatMap((c) => c.blocks)
    .filter((b) => (b.type === 'image_figure' || b.type === 'labeled_diagram') && b.imageUrl && !b.imageCaption?.trim());
  if (uncaptionedImgs.length > 0) {
    issues.push({
      id: 'uncaptioned_images',
      severity: 'info',
      titleAr: `${uncaptionedImgs.length} شكل بدون تعليق توضيحي`,
      titleEn: `${uncaptionedImgs.length} figure(s) without caption`,
      detailAr: 'إضافة عنوان مختصر يساعد في دقة فهرس الأشكال والرسوم.',
      detailEn: 'Adding a caption enriches the auto-generated List of Figures.',
    });
  }

  const sparseCount = pages.filter((p) => p.kind === 'content' && p.blocks.length === 1 && p.blocks[0].type === 'heading').length;
  if (sparseCount > 0) {
    issues.push({
      id: 'sparse_pages',
      severity: 'error',
      titleAr: `${sparseCount} صفحة تحتوي عنواناً وحيداً فقط`,
      titleEn: `${sparseCount} page(s) with only a lone heading`,
      detailAr: 'تحقق من فواصل الصفحات اليدوية قبل هذه العناوين.',
      detailEn: 'Check manual page breaks before those headings.',
    });
  }

  return issues;
}

// ──────────────────────────────────────────────────────────────────────────
// 5. PRIVATE PER-TEACHER WORKSPACE (Brand Kit, Custom Blocks, Snapshots)
//    Strictly keyed by user.id — zero cross-user sharing or leakage
// ──────────────────────────────────────────────────────────────────────────
function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadTeacherBrandKit(teacherId: string): BookletBrandKit | null {
  if (!teacherId) return null;
  return safeReadJson<BookletBrandKit | null>(`es_brand_kit_${teacherId}`, null);
}

export function saveTeacherBrandKit(teacherId: string, kit: BookletBrandKit): void {
  if (!teacherId) return;
  try {
    localStorage.setItem(`es_brand_kit_${teacherId}`, JSON.stringify(kit));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCustomBlockTemplates(teacherId: string): BookletCustomBlockTemplate[] {
  if (!teacherId) return [];
  return safeReadJson<BookletCustomBlockTemplate[]>(`es_custom_blocks_${teacherId}`, []);
}

export function saveCustomBlockTemplates(teacherId: string, list: BookletCustomBlockTemplate[]): void {
  if (!teacherId) return;
  try {
    localStorage.setItem(`es_custom_blocks_${teacherId}`, JSON.stringify(list.slice(0, 40)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadBookletSnapshots(teacherId: string, bookletId: string): BookletSnapshot[] {
  if (!teacherId || !bookletId) return [];
  const all = safeReadJson<BookletSnapshot[]>(`es_bk_snaps_${teacherId}_${bookletId}`, []);
  return Array.isArray(all) ? all : [];
}

export function saveBookletSnapshot(
  teacherId: string,
  booklet: BookletRecord,
  pageCount: number,
  label: string
): BookletSnapshot[] {
  if (!teacherId) return [];
  const prev = loadBookletSnapshots(teacherId, booklet.id);
  const snap: BookletSnapshot = {
    id: `snap_${Date.now().toString(36)}`,
    bookletId: booklet.id,
    label: label.trim() || new Date().toLocaleTimeString(),
    createdAt: new Date().toISOString(),
    pageCount,
    config: JSON.parse(JSON.stringify(booklet.config)),
    chapters: JSON.parse(JSON.stringify(booklet.chapters)),
  };
  // Keep latest 8 snapshots per booklet to keep local storage lean
  const next = [snap, ...prev].slice(0, 8);
  try {
    localStorage.setItem(`es_bk_snaps_${teacherId}_${booklet.id}`, JSON.stringify(next));
  } catch {
    // If quota is tight, keep only the newest 3 snapshots
    try {
      localStorage.setItem(`es_bk_snaps_${teacherId}_${booklet.id}`, JSON.stringify(next.slice(0, 3)));
    } catch {
      // Ignore silently
    }
  }
  return next;
}

// ──────────────────────────────────────────────────────────────────────────
// 6. STAGE 6 — PROMOTIONAL COVER + SPREAD MOCKUP GENERATOR (100% LOCAL)
// ──────────────────────────────────────────────────────────────────────────
export function exportBookletMarketingMockupPng(
  booklet: BookletRecord,
  pageCount: number,
  spineMm: number
): void {
  const W = 1280;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isAr = booklet.language === 'ar';
  const p = booklet.config.primaryColor || '#0f172a';
  const s = booklet.config.secondaryColor || '#1d4ed8';
  const a = booklet.config.accentColor || '#d97706';

  // Studio backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative grid arc
  ctx.save();
  ctx.strokeStyle = 'rgba(15,23,42,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  // Soft floor shadow under 3D book
  ctx.fillStyle = 'rgba(15,23,42,0.22)';
  ctx.beginPath();
  ctx.ellipse(390, 610, 210, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Book spine
  const bookX = 220;
  const bookY = 110;
  const bookW = 340;
  const bookH = 480;
  const spineW = Math.min(48, Math.max(22, Math.round(spineMm * 1.4 + 18)));
  ctx.fillStyle = p;
  ctx.fillRect(bookX - spineW, bookY + 12, spineW, bookH - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(bookX - spineW + 4, bookY + 12, 4, bookH - 12);

  // Front cover body
  const covGrad = ctx.createLinearGradient(bookX, bookY, bookX + bookW, bookY + bookH);
  covGrad.addColorStop(0, p);
  covGrad.addColorStop(0.65, s);
  covGrad.addColorStop(1, p);
  ctx.fillStyle = covGrad;
  ctx.fillRect(bookX, bookY, bookW, bookH);

  // Gold editorial border on cover
  ctx.strokeStyle = a;
  ctx.lineWidth = 4;
  ctx.strokeRect(bookX + 16, bookY + 16, bookW - 32, bookH - 32);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(bookX + 24, bookY + 24, bookW - 48, bookH - 48);

  // Cover text
  ctx.fillStyle = a;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(booklet.subject || (isAr ? 'إصدار تعليمي' : 'Edition'), bookX + bookW / 2, bookY + 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  const titleWords = (booklet.config.cover.title || booklet.title).slice(0, 48).split(' ');
  const line1 = titleWords.slice(0, Math.ceil(titleWords.length / 2)).join(' ');
  const line2 = titleWords.slice(Math.ceil(titleWords.length / 2)).join(' ');
  ctx.fillText(line1, bookX + bookW / 2, bookY + 210, bookW - 60);
  if (line2) ctx.fillText(line2, bookX + bookW / 2, bookY + 248, bookW - 60);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(booklet.gradeLevel || '', bookX + bookW / 2, bookY + 305, bookW - 60);

  ctx.fillStyle = a;
  ctx.fillRect(bookX + bookW / 2 - 42, bookY + 340, 84, 3);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(booklet.config.cover.authorName || '', bookX + bookW / 2, bookY + 410, bookW - 60);

  // Right side: editorial marketing card
  const infoX = 640;
  ctx.textAlign = isAr ? 'right' : 'left';
  const tx = isAr ? W - 90 : infoX;
  ctx.fillStyle = a;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(
    isAr ? 'إصدار رسمي جاهز للطباعة' : 'PRINT-READY EDITION',
    tx,
    185
  );

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText((booklet.config.cover.title || booklet.title).slice(0, 34), tx, 248, 520);

  ctx.fillStyle = '#334155';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(
    [booklet.subject, booklet.gradeLevel].filter(Boolean).join('  ·  '),
    tx,
    296,
    520
  );

  // Clean spec bars
  const specs = isAr
    ? [
        `عدد الصفحات: ${pageCount} صفحة`,
        `عدد الفصول والوحدات: ${booklet.chapters.filter((c) => !c.hidden).length} فصلاً`,
        `سمك الكعب التقديري: ${spineMm} مم`,
        booklet.config.cover.authorName ? `إعداد: ${booklet.config.cover.authorName}` : '',
      ].filter(Boolean)
    : [
        `Total Pages: ${pageCount}`,
        `Chapters: ${booklet.chapters.filter((c) => !c.hidden).length}`,
        `Est. Spine Width: ${spineMm} mm`,
        booklet.config.cover.authorName ? `Author: ${booklet.config.cover.authorName}` : '',
      ].filter(Boolean);

  specs.forEach((line, idx) => {
    const sy = 365 + idx * 52;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(infoX, sy - 30, 550, 40);
    ctx.fillStyle = s;
    ctx.fillRect(isAr ? infoX + 544 : infoX, sy - 30, 6, 40);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(line, isAr ? infoX + 528 : infoX + 20, sy - 3, 500);
  });

  if (booklet.config.cover.contactLine) {
    ctx.fillStyle = '#475569';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(booklet.config.cover.contactLine, tx, 610, 520);
  }

  // Trigger download
  const safeName = (booklet.title || 'booklet').replace(/[^\w\u0600-\u06FF.-]+/g, '_');
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `${safeName}_mockup.png`;
  link.click();
}
