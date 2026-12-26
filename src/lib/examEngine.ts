import {
  AnswerKeyEntry,
  AppLanguage,
  DifficultyLevel,
  ExamFolder,
  ExamTemplateConfig,
  ExamVersion,
  GenerationConfig,
  Question,
  QuestionImageSize,
  QuestionOption,
  SubQuestion,
} from '../types/exam';

export const IMAGE_SIZE_SPECS: Record<
  QuestionImageSize,
  {
    labelAr: string;
    labelEn: string;
    descAr: string;
    descEn: string;
    stemClass: string;
    stemHeightMm: number;
    stemDocx: { width: number; height: number };
    optionClass: string;
    optionRowHeightMm: number;
    optionDocx: { width: number; height: number };
  }
> = {
  large: {
    labelAr: 'واضح جداً (كبير)',
    labelEn: 'Very Clear (Large)',
    descAr: 'حجم كبير وواضح للصور والرسوم الغنية بالتفاصيل',
    descEn: 'Large, prominent size for detailed figures',
    stemClass: 'max-h-64 max-w-full',
    stemHeightMm: 64,
    stemDocx: { width: 420, height: 265 },
    optionClass: 'max-h-40 max-w-full',
    optionRowHeightMm: 46,
    optionDocx: { width: 210, height: 140 },
  },
  medium: {
    labelAr: 'متوسط قياسي',
    labelEn: 'Medium Standard',
    descAr: 'حجم متوازن وملائم لمعظم أسئلة الورقة الرسمية',
    descEn: 'Balanced footprint for standard paper questions',
    stemClass: 'max-h-40 max-w-[380px]',
    stemHeightMm: 44,
    stemDocx: { width: 295, height: 185 },
    optionClass: 'max-h-24 max-w-[200px]',
    optionRowHeightMm: 32,
    optionDocx: { width: 145, height: 96 },
  },
  compact: {
    labelAr: 'مصغّر (يا دوب)',
    labelEn: 'Compact Small',
    descAr: 'مصغّر بوضوح مناسب لتقليل المساحة على الورقة',
    descEn: 'Compact clarity to conserve A4 vertical space',
    stemClass: 'max-h-24 max-w-[230px]',
    stemHeightMm: 26,
    stemDocx: { width: 200, height: 125 },
    optionClass: 'max-h-14 max-w-[130px]',
    optionRowHeightMm: 20,
    optionDocx: { width: 95, height: 64 },
  },
  tiny: {
    labelAr: 'مصغّر خالص',
    labelEn: 'Extra Tiny',
    descAr: 'صورة رمزية صغيرة جداً بجانب النص',
    descEn: 'Extra compact micro visual',
    stemClass: 'max-h-14 max-w-[140px]',
    stemHeightMm: 17,
    stemDocx: { width: 130, height: 82 },
    optionClass: 'max-h-9 max-w-[85px]',
    optionRowHeightMm: 14,
    optionDocx: { width: 65, height: 44 },
  },
};

export function resolveQuestionImageSize(
  explicit?: QuestionImageSize,
  fallback?: QuestionImageSize
): QuestionImageSize {
  if (explicit && explicit in IMAGE_SIZE_SPECS) return explicit;
  if (fallback && fallback in IMAGE_SIZE_SPECS) return fallback;
  return 'medium';
}

export function isSideMediaPlacement(placement?: string): boolean {
  return (
    placement === 'side_end' ||
    placement === 'side_start' ||
    placement === 'right' ||
    placement === 'left'
  );
}

export function resolveMediaScalePct(
  explicitPct?: number,
  sizePreset?: QuestionImageSize,
  fallbackPreset?: QuestionImageSize
): number {
  if (typeof explicitPct === 'number' && Number.isFinite(explicitPct)) {
    return Math.max(15, Math.min(100, Math.round(explicitPct)));
  }
  const sz = resolveQuestionImageSize(sizePreset, fallbackPreset);
  if (sz === 'large') return 85;
  if (sz === 'compact') return 36;
  if (sz === 'tiny') return 22;
  return 55;
}

export interface ExamCompositionProfile {
  totalQuestions: number;
  objectiveCount: number;
  mcqCount: number;
  tfCount: number;
  essayCount: number;
  passageCount: number;
  hasChoices: boolean;
  hasObjective: boolean;
  hasEssay: boolean;
  lockedOptionCount: number;
  mode: 'empty' | 'essay_only' | 'tf_only' | 'objective_only' | 'mixed';
}

export function analyzeExamComposition(questions: Question[]): ExamCompositionProfile {
  let objectiveCount = 0;
  let mcqCount = 0;
  let tfCount = 0;
  let essayCount = 0;
  let passageCount = 0;
  let lockedOptionCount = 0;

  questions.forEach((q) => {
    if ((q.type === 'reading_passage' || q.type === 'case_study') && q.subQuestions && q.subQuestions.length > 0) {
      passageCount++;
      let hasObjSub = false;
      let hasEssSub = false;
      q.subQuestions.forEach((sq) => {
        if (sq.type === 'mcq_single' || sq.type === 'mcq_multi' || sq.type === 'mcq_justify' || sq.type === 'assertion_reason') {
          mcqCount++;
          objectiveCount++;
          hasObjSub = true;
          if (sq.lockOptionOrder) lockedOptionCount++;
        } else if (sq.type === 'true_false' || sq.type === 'true_false_justify') {
          tfCount++;
          objectiveCount++;
          hasObjSub = true;
        } else {
          essayCount++;
          hasEssSub = true;
        }
      });
      if (!hasObjSub && !hasEssSub) essayCount++;
    } else if (q.type === 'mcq_single' || q.type === 'mcq_multi' || q.type === 'mcq_justify' || q.type === 'assertion_reason') {
      mcqCount++;
      objectiveCount++;
      if (q.lockOptionOrder) lockedOptionCount++;
    } else if (q.type === 'true_false' || q.type === 'true_false_justify') {
      tfCount++;
      objectiveCount++;
    } else {
      essayCount++;
    }
  });

  const hasChoices = mcqCount > 0;
  const hasObjective = objectiveCount > 0;
  const hasEssay = essayCount > 0;

  let mode: ExamCompositionProfile['mode'] = 'mixed';
  if (questions.length === 0) mode = 'empty';
  else if (!hasObjective) mode = 'essay_only';
  else if (!hasChoices && hasObjective && !hasEssay) mode = 'tf_only';
  else if (!hasEssay) mode = 'objective_only';
  else mode = 'mixed';

  return {
    totalQuestions: questions.length,
    objectiveCount,
    mcqCount,
    tfCount,
    essayCount,
    passageCount,
    hasChoices,
    hasObjective,
    hasEssay,
    lockedOptionCount,
    mode,
  };
}

/**
 * Deterministic string hash (FNV-1a 32-bit) for reproducible version seeds.
 */
export function hashStringToSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 seeded pseudo-random number generator (PRNG).
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates unbiased shuffle powered by a seeded PRNG.
 */
export function seededFisherYates<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generate version labels according to teacher's chosen scheme.
 */
export function resolveVersionLabels(config: GenerationConfig): string[] {
  const arabicLetters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي'];
  const latinLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const count = Math.max(1, Math.min(20, config.count));

  if (config.namingScheme === 'custom' && config.customLabels && config.customLabels.length > 0) {
    const labels: string[] = [];
    for (let i = 0; i < count; i++) {
      labels.push(config.customLabels[i]?.trim() || `نموذج ${i + 1}`);
    }
    return labels;
  }

  const labels: string[] = [];
  for (let i = 0; i < count; i++) {
    if (config.namingScheme === 'arabic_letters') {
      labels.push(arabicLetters[i] || `نموذج ${i + 1}`);
    } else if (config.namingScheme === 'latin_letters') {
      labels.push(latinLetters[i] || `V${i + 1}`);
    } else {
      labels.push(String(i + 1));
    }
  }
  return labels;
}

export function getOptionLabel(index: number, language: AppLanguage): string {
  const ar = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  const en = ['A', 'B', 'C', 'D', 'E', 'F'];
  const list = language === 'ar' ? ar : en;
  return list[index] || String(index + 1);
}

/**
 * Decodes HTML entities (including double-escaped ones like &amp;nbsp;) and strips HTML tags
 * into clean readable plain text with normalized spacing.
 */
export function cleanHtmlToPlainText(raw: string | undefined | null): string {
  if (!raw) return '';
  let text = String(raw)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(?:p|div|li|tr)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  for (let pass = 0; pass < 2; pass++) {
    text = text
      .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
      .replace(/&lt;|&#60;/gi, '<')
      .replace(/&gt;|&#62;/gi, '>')
      .replace(/&quot;|&#34;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&amp;|&#38;/gi, '&');
  }
  return text.replace(/[\u00A0\u200B]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function escapePlainForHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function cleanInlineOptionHtmlForKey(raw: string | undefined | null): string {
  if (!raw) return '';
  const scrubbed = String(raw)
    .replace(/&amp;(?:nbsp|#160|#xA0);/gi, ' ')
    .replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
    .replace(/[\u00A0\u200B]+/g, ' ')
    .trim();
  if (!scrubbed) return '';

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(scrubbed, 'text/html');
    const keepInlineTags = new Set(['sub', 'sup', 'b', 'strong', 'i', 'em', 'u', 's', 'code', 'bdi']);
    const serializeNode = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) {
        const cleaned = (node.textContent || '')
          .replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
          .replace(/[\u00A0\u200B]+/g, ' ');
        return escapePlainForHtml(cleaned);
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (el.hasAttribute('data-latex')) {
        const latex = el.getAttribute('data-latex') || '';
        const display = el.getAttribute('data-display') === 'true' ? ' data-display="true"' : '';
        return `<span data-latex="${escapePlainForHtml(latex).replace(/"/g, '&quot;')}"${display}></span>`;
      }
      if (tag === 'br') return ' ';
      const inner = Array.from(el.childNodes).map(serializeNode).join('');
      if (keepInlineTags.has(tag)) {
        const dirAttr = el.getAttribute('dir');
        const safeDir = dirAttr === 'rtl' || dirAttr === 'ltr' ? ` dir="${dirAttr}"` : '';
        return `<${tag}${safeDir}>${inner}</${tag}>`;
      }
      if (tag === 'p' || tag === 'div' || tag === 'li') {
        return ` ${inner} `;
      }
      return inner;
    };
    return Array.from(doc.body.childNodes)
      .map(serializeNode)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return escapePlainForHtml(cleanHtmlToPlainText(scrubbed));
}

/**
 * Computes the authoritative Answer Key letter (`correctLabel`) AND matching `modelAnswerHtml`
 * directly from the question's current (shuffled or unshuffled) `options` array.
 * Guarantees 100% consistency between the Key column and Model Answer column on every form.
 */
export function buildSyncedMcqModelAnswerHtml(
  options: Array<{ textHtml?: string; isCorrect?: boolean }> | undefined,
  language: AppLanguage,
  opts?: {
    type?: Question['type'];
    existingModelAnswerHtml?: string;
    asPlainInline?: boolean;
  }
): { correctLabel: string; modelAnswerHtml: string } | null {
  if (!options || options.length === 0) return null;
  const correctItems = options
    .map((opt, idx) => ({ opt, idx }))
    .filter(({ opt }) => Boolean(opt.isCorrect));
  if (correctItems.length === 0) return null;

  const correctLabel = correctItems.map(({ idx }) => getOptionLabel(idx, language)).join(' ، ');
  const parts = correctItems.map(({ opt, idx }) => {
    const letter = getOptionLabel(idx, language);
    const body = cleanInlineOptionHtmlForKey(opt.textHtml);
    return body ? `(${letter}) ${body}` : `(${letter})`;
  });

  let extraNote = '';
  if (opts?.type === 'mcq_justify' && opts.existingModelAnswerHtml) {
    const existingPlain = cleanHtmlToPlainText(opts.existingModelAnswerHtml);
    const m = existingPlain.match(/(?:—|-)\s*(?:Justification|Reason|التعليل|التفسير)\s*:\s*(.+)$/i);
    if (m && m[1]?.trim()) {
      extraNote =
        language === 'ar'
          ? ` — التعليل: ${escapePlainForHtml(m[1].trim())}`
          : ` — Justification: ${escapePlainForHtml(m[1].trim())}`;
    }
  }

  const joined = `${parts.join(' — ')}${extraNote}`;
  return {
    correctLabel,
    modelAnswerHtml: opts?.asPlainInline ? joined : `<p>${joined}</p>`,
  };
}

/**
 * Anti-streak constraint solver:
 * Ensures MCQ single-choice questions do not produce 3 consecutive identical correct option letters
 * (e.g. A, A, A) by rotating/re-indexing the options of the offending question when safe.
 */
function applyAntiStreakGuard(questions: Question[], rng: () => number): Question[] {
  const result: Question[] = questions.map((q) => ({
    ...q,
    options: q.options ? q.options.map((o) => ({ ...o })) : undefined,
    subQuestions: q.subQuestions
      ? q.subQuestions.map((sq) => ({
          ...sq,
          options: sq.options ? sq.options.map((o) => ({ ...o })) : undefined,
        }))
      : undefined,
  }));

  let prevCorrectIdx = -1;
  let streak = 0;

  for (let i = 0; i < result.length; i++) {
    const q = result[i];
    if ((q.type === 'mcq_single' || q.type === 'mcq_justify') && q.options && q.options.length >= 3) {
      const correctIdx = q.options.findIndex((o) => o.isCorrect);
      if (correctIdx === prevCorrectIdx && correctIdx !== -1) {
        streak++;
      } else {
        streak = 1;
      }

      if (streak >= 3 && !q.lockOptionOrder) {
        // Rotate or swap correct option to a different valid index
        const candidates = q.options
          .map((_, idx) => idx)
          .filter((idx) => idx !== correctIdx);
        const targetIdx = candidates[Math.floor(rng() * candidates.length)];
        const temp = q.options[correctIdx];
        q.options[correctIdx] = q.options[targetIdx];
        q.options[targetIdx] = temp;
        prevCorrectIdx = targetIdx;
        streak = 1;
      } else {
        prevCorrectIdx = correctIdx;
      }
    } else {
      prevCorrectIdx = -1;
      streak = 0;
    }

    // Also break consecutive answer streaks inside Passage / Case Study sub-questions (respecting sq.lockOptionOrder)
    const subList: SubQuestion[] | undefined = q.subQuestions;
    if (subList && subList.length >= 3) {
      let subPrevIdx = -1;
      let subStreak = 0;
      for (let s = 0; s < subList.length; s++) {
        const sq: SubQuestion = subList[s];
        const sqOpts: QuestionOption[] | undefined = sq.options;
        if ((sq.type === 'mcq_single' || sq.type === 'mcq_justify') && sqOpts && sqOpts.length >= 3) {
          const sCorr = sqOpts.findIndex((o: QuestionOption) => o.isCorrect);
          if (sCorr === subPrevIdx && sCorr !== -1) {
            subStreak++;
          } else {
            subStreak = 1;
          }
          if (subStreak >= 3 && !sq.lockOptionOrder) {
            const cands: number[] = sqOpts.map((_: QuestionOption, idx: number) => idx).filter((idx: number) => idx !== sCorr);
            const targetIdx = cands[Math.floor(rng() * cands.length)];
            const tmp = sqOpts[sCorr];
            sqOpts[sCorr] = sqOpts[targetIdx];
            sqOpts[targetIdx] = tmp;
            subPrevIdx = targetIdx;
            subStreak = 1;
          } else {
            subPrevIdx = sCorr;
          }
        } else {
          subPrevIdx = -1;
          subStreak = 0;
        }
      }
    }
  }

  return result;
}

/**
 * Finds an equivalent parallel question from the teacher's bank matching
 * topic/tags, difficulty, marks, and type while avoiding duplicates already in the version.
 */
function findParallelCandidate(
  original: Question,
  bankQuestions: Question[],
  usedIds: Set<string>,
  rng: () => number,
  preserveDifficulty: boolean,
  preserveTotalMarks: boolean
): Question | null {
  const candidates = bankQuestions.filter((cand) => {
    if (cand.id === original.id || usedIds.has(cand.id)) return false;
    if (cand.type !== original.type) return false;
    if (preserveDifficulty && cand.difficulty !== original.difficulty) return false;
    if (preserveTotalMarks && cand.marks !== original.marks) return false;
    if (original.tags.length > 0 && cand.tags.length > 0) {
      const sharesTag = original.tags.some((t) => cand.tags.includes(t));
      if (!sharesTag) return false;
    }
    return true;
  });

  if (candidates.length === 0) return null;
  return candidates[Math.floor(rng() * candidates.length)];
}

/**
 * Core Version Generator:
 * Generates N equivalent exam versions + synchronized answer keys using:
 * 1) Seeded Fisher-Yates shuffle
 * 2) Constraint Satisfaction (sections, total marks, difficulty balance, parallel bank matching, no repeats)
 * 3) Anti-pattern streak breaking
 */
export function generateExamVersions(
  exam: ExamFolder,
  examQuestions: Question[],
  bankQuestions: Question[],
  config: GenerationConfig
): ExamVersion[] {
  const labels = resolveVersionLabels(config);
  const versions: ExamVersion[] = [];
  const baseSeedInput = config.baseSeed?.trim() || `${exam.id}-${Date.now()}`;

  // Group base exam questions by sectionId preserving section order
  const sectionOrder = exam.sections.length > 0
    ? [...exam.sections].sort((a, b) => a.orderIndex - b.orderIndex).map((s) => s.id)
    : ['default'];

  const lockedSet = new Set(config.lockedQuestionIds || []);

  const shouldShuffleQuestions =
    config.shuffleQuestions !== undefined
      ? config.shuffleQuestions
      : config.strategy === 'shuffle_questions' || config.strategy === 'hybrid';
  const shouldShuffleOptions =
    config.shuffleOptions !== undefined
      ? config.shuffleOptions
      : config.strategy === 'shuffle_options' || config.strategy === 'hybrid';
  const shouldShuffleSubQuestions =
    config.shufflePassageSubQuestions !== undefined
      ? config.shufflePassageSubQuestions
      : shouldShuffleQuestions;

  // Strict Exam-Folder Isolation:
  // External substitution from other exams or question banks is strictly disabled unless explicitly opted in.
  const allowExternalSubstitution = config.allowExternalBankSubstitution === true;

  const processSectionGroup = (
    sectionQs: Question[],
    vIdx: number,
    usedIds: Set<string>,
    rng: () => number
  ): Question[] => {
    const sorted = [...sectionQs].sort((a, b) => a.orderIndex - b.orderIndex);

    // Step 1: Clone strictly from this exam's own questions (external substitution forbidden by default)
    let workingQs = sorted.map((q) => {
      if (
        allowExternalSubstitution &&
        vIdx > 0 &&
        !lockedSet.has(q.id) &&
        config.strategy === 'parallel_bank' &&
        q.type !== 'reading_passage' &&
        q.type !== 'case_study'
      ) {
        const substitute = findParallelCandidate(
          q,
          bankQuestions,
          usedIds,
          rng,
          config.preserveDifficulty,
          config.preserveTotalMarks
        );
        if (substitute) {
          usedIds.add(substitute.id);
          return { ...substitute, sectionId: q.sectionId };
        }
      }
      usedIds.add(q.id);
      return { ...q };
    });

    // Step 2: Shuffle question order strictly INSIDE this section while pinning locked slots.
    // Reading passages & case studies stay cohesive blocks (sub-questions never leave their passage).
    if (shouldShuffleQuestions && workingQs.length > 1) {
      if (lockedSet.size > 0 && sorted.some((q) => lockedSet.has(q.id))) {
        const pinnedFlags = sorted.map((q) => lockedSet.has(q.id));
        const unlockedItems = workingQs.filter((_, idx) => !pinnedFlags[idx]);
        const shuffledUnlocked = seededFisherYates(unlockedItems, rng);
        let uCursor = 0;
        workingQs = workingQs.map((q, idx) =>
          pinnedFlags[idx] ? q : shuffledUnlocked[uCursor++]
        );
      } else {
        workingQs = seededFisherYates(workingQs, rng);
      }
    }

    // Step 2B + Step 3: Internal sub-question shuffling (strictly inside each passage)
    // + option shuffling (strictly respecting lockOptionOrder on both questions and sub-questions).
    return workingQs.map((q) => {
      const nextOptions = q.options
        ? shouldShuffleOptions && !q.lockOptionOrder && q.options.length > 1
          ? seededFisherYates(q.options.map((o) => ({ ...o })), rng)
          : q.options.map((o) => ({ ...o }))
        : undefined;

      let nextSubQuestions = q.subQuestions
        ? q.subQuestions.map((sq) => ({
            ...sq,
            options: sq.options
              ? shouldShuffleOptions && !sq.lockOptionOrder && sq.options.length > 1
                ? seededFisherYates(sq.options.map((o) => ({ ...o })), rng)
                : sq.options.map((o) => ({ ...o }))
              : undefined,
          }))
        : undefined;

      if (
        shouldShuffleSubQuestions &&
        (q.type === 'reading_passage' || q.type === 'case_study') &&
        nextSubQuestions &&
        nextSubQuestions.length > 1
      ) {
        nextSubQuestions = seededFisherYates(nextSubQuestions, rng);
      }

      return {
        ...q,
        options: nextOptions,
        subQuestions: nextSubQuestions,
      };
    });
  };

  for (let vIdx = 0; vIdx < labels.length; vIdx++) {
    const label = labels[vIdx];
    const seed = hashStringToSeed(`${baseSeedInput}::${label}::${vIdx}`);
    const rng = createSeededRng(seed);
    const usedIds = new Set<string>();

    let orderedQuestions: Question[] = [];

    // Preserve exact order of all exam sections (e.g., Part 1, Part 2, Session 1, ...)
    for (const secId of sectionOrder) {
      const sectionQs = examQuestions.filter((q) => (q.sectionId || 'default') === secId);
      if (sectionQs.length === 0) continue;
      orderedQuestions = orderedQuestions.concat(processSectionGroup(sectionQs, vIdx, usedIds, rng));
    }

    // Fallback for any exam question whose sectionId did not match exam.sections:
    // keep them grouped by their original sectionId and run through the exact same pipeline.
    const includedIds = new Set(orderedQuestions.map((q) => q.id));
    const remaining = examQuestions.filter((q) => !includedIds.has(q.id));
    if (remaining.length > 0) {
      const leftoverSectionIds = Array.from(new Set(remaining.map((q) => q.sectionId || 'default')));
      for (const secId of leftoverSectionIds) {
        const groupQs = remaining.filter((q) => (q.sectionId || 'default') === secId);
        orderedQuestions = orderedQuestions.concat(processSectionGroup(groupQs, vIdx, usedIds, rng));
      }
    }

    // Step 4: Anti-streak constraint solver (only when option shuffling is enabled; respects lockOptionOrder)
    if (config.antiStreakGuard && shouldShuffleOptions) {
      orderedQuestions = applyAntiStreakGuard(orderedQuestions, rng);
    }

    // Step 5: Re-number & build synchronized Answer Key
    const difficultyBreakdown: Record<DifficultyLevel, number> = { easy: 0, medium: 0, hard: 0 };
    let totalMarks = 0;

    const answerKey: AnswerKeyEntry[] = orderedQuestions.map((q, idx) => {
      totalMarks += Number(q.marks) || 0;
      difficultyBreakdown[q.difficulty] = (difficultyBreakdown[q.difficulty] || 0) + 1;

      let correctLabel: string | undefined;
      let resolvedModelAnswerHtml = q.modelAnswerHtml;
      if ((q.type === 'mcq_single' || q.type === 'mcq_multi' || q.type === 'mcq_justify') && q.options) {
        const synced = buildSyncedMcqModelAnswerHtml(q.options, exam.language, {
          type: q.type,
          existingModelAnswerHtml: q.modelAnswerHtml,
        });
        if (synced) {
          correctLabel = synced.correctLabel;
          resolvedModelAnswerHtml = synced.modelAnswerHtml;
        } else {
          correctLabel = '';
        }
      } else if (q.type === 'true_false' || q.type === 'true_false_justify') {
        correctLabel = q.correctBoolean
          ? exam.language === 'ar' ? 'صح (✓)' : 'True (✓)'
          : exam.language === 'ar' ? 'خطأ (✗)' : 'False (✗)';
      }

      const subAnswers = q.subQuestions?.map((sq, sIdx) => {
        let subLabel: string | undefined;
        let subModelAnswerHtml = sq.modelAnswerHtml;
        if ((sq.type === 'mcq_single' || sq.type === 'mcq_multi' || sq.type === 'mcq_justify') && sq.options) {
          const subSynced = buildSyncedMcqModelAnswerHtml(sq.options, exam.language, {
            type: sq.type,
            existingModelAnswerHtml: sq.modelAnswerHtml,
            asPlainInline: true,
          });
          if (subSynced) {
            subLabel = subSynced.correctLabel;
            subModelAnswerHtml = subSynced.modelAnswerHtml;
          } else {
            subLabel = '';
          }
        } else if (sq.type === 'true_false' || sq.type === 'true_false_justify') {
          subLabel = sq.correctBoolean
            ? exam.language === 'ar' ? 'صح' : 'True'
            : exam.language === 'ar' ? 'خطأ' : 'False';
        }
        return {
          subNumber: `${idx + 1}.${sIdx + 1}`,
          correctLabel: subLabel,
          modelAnswerHtml: subModelAnswerHtml,
          marks: sq.marks,
        };
      });

      return {
        questionNumber: idx + 1,
        questionId: q.id,
        type: q.type,
        marks: q.marks,
        correctLabel,
        modelAnswerHtml: resolvedModelAnswerHtml,
        rubricHtml: q.rubricHtml,
        subAnswers,
      };
    });

    versions.push({
      id: `ver_${seed}_${vIdx}`,
      examId: exam.id,
      teacherId: exam.teacherId,
      versionLabel: label,
      seed,
      strategy: config.strategy,
      questions: orderedQuestions.map((q, idx) => ({ ...q, orderIndex: idx })),
      answerKey,
      totalMarks,
      difficultyBreakdown,
      createdAt: new Date().toISOString(),
    });
  }

  return versions;
}

/**
 * Estimates vertical height (in mm) of a question for A4 automatic pagination.
 */
export function estimateQuestionHeightMm(q: Question, tpl?: ExamTemplateConfig): number {
  const fontScale = Math.max(0.82, Math.min(1.85, (tpl?.fontSizePt || 11) / 11));
  const plainText = (q.stemHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const isTwoCol = tpl?.layoutColumns === 2;
  const marginAdjust =
    tpl?.pageMarginMm === 'narrow' ? 1.04 : tpl?.pageMarginMm === 'wide' ? 0.94 : 1;
  const isLatinText = /^[\x00-\x7F\s“”‘’—–…°]+$/.test(plainText.slice(0, 60));
  const baseChars = isTwoCol ? 42 : isLatinText ? 86 : 78;
  const charsPerLine = Math.max(30, Math.round((baseChars * marginAdjust) / fontScale));
  const lines = Math.max(1, Math.ceil(plainText.length / charsPerLine));
  const tableRowsCount = (q.stemHtml || '').match(/<tr\b/gi)?.length || 0;
  let height =
    5.5 +
    lines * (5.2 * fontScale) +
    (tableRowsCount > 0 ? tableRowsCount * (6.8 * fontScale) + 4 : 0);

  if (q.geometryScene) {
    const scaleFactor = (q.geometryScalePct ?? 55) / 55;
    if (isSideMediaPlacement(q.geometryPlacement)) {
      height = Math.max(height, Math.round(44 * Math.max(0.65, Math.min(1.4, scaleFactor))));
    } else {
      height += Math.round(50 * Math.max(0.55, Math.min(1.6, scaleFactor)));
    }
  } else if (q.physicsScene) {
    const scaleFactor = (q.physicsScalePct ?? 55) / 55;
    if (isSideMediaPlacement(q.physicsPlacement)) {
      height = Math.max(height, Math.round(46 * Math.max(0.65, Math.min(1.4, scaleFactor))));
    } else {
      height += Math.round(54 * Math.max(0.55, Math.min(1.6, scaleFactor)));
    }
  } else if (q.chemistryScene) {
    const scaleFactor = (q.chemistryScalePct ?? 55) / 55;
    if (isSideMediaPlacement(q.chemistryPlacement)) {
      height = Math.max(height, Math.round(46 * Math.max(0.65, Math.min(1.4, scaleFactor))));
    } else {
      height += Math.round(52 * Math.max(0.55, Math.min(1.6, scaleFactor)));
    }
  } else if (q.algebraScene) {
    const scaleFactor = (q.algebraScalePct ?? 55) / 55;
    if (isSideMediaPlacement(q.algebraPlacement)) {
      height = Math.max(height, Math.round(46 * Math.max(0.65, Math.min(1.4, scaleFactor))));
    } else {
      height += Math.round(54 * Math.max(0.55, Math.min(1.6, scaleFactor)));
    }
  } else if (q.imageUrl) {
    if (typeof q.imageScalePct === 'number') {
      const pct = Math.max(15, Math.min(100, q.imageScalePct));
      if (isSideMediaPlacement(q.imagePlacement)) {
        height = Math.max(height, Math.round(22 + pct * 0.45));
      } else {
        height += Math.round(14 + pct * 0.62);
      }
    } else {
      const stemSpec = IMAGE_SIZE_SPECS[resolveQuestionImageSize(q.imageSize, tpl?.defaultQuestionImageSize)];
      if (isSideMediaPlacement(q.imagePlacement)) {
        height = Math.max(height, Math.round(stemSpec.stemHeightMm * 0.9));
      } else {
        height += stemSpec.stemHeightMm;
      }
    }
  }

  if (q.options && q.options.length > 0) {
    const hasOptionImages = q.options.some((o: QuestionOption) => Boolean(o.imageUrl));
    if (hasOptionImages) {
      const maxOptHeight = q.options.reduce((mx, o) => {
        if (!o.imageUrl) return mx;
        if (typeof o.imageScalePct === 'number') {
          return Math.max(mx, Math.round(10 + o.imageScalePct * 0.42));
        }
        const spec = IMAGE_SIZE_SPECS[resolveQuestionImageSize(o.imageSize, tpl?.defaultOptionImageSize)];
        return Math.max(mx, spec.optionRowHeightMm);
      }, 24);
      height += Math.ceil(q.options.length / 2) * maxOptHeight;
    } else {
      const longOptThreshold = Math.round(26 / Math.sqrt(fontScale));
      const hasLongOptions = q.options.some(
        (o) => (o.textHtml || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().length > longOptThreshold
      );
      if (hasLongOptions) {
        const veryLongOptions = q.options.some(
          (o) => (o.textHtml || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().length > 52
        );
        const rows = veryLongOptions ? q.options.length : Math.ceil(q.options.length / 2);
        height += rows * 6.8 * fontScale + 1.5;
      } else {
        // Matches A4PaperRenderer's 4-column grid (sm:grid-cols-4) for short MCQ options
        const rows = Math.ceil(q.options.length / (tpl?.layoutColumns === 2 ? 2 : 4));
        height += rows * 6.6 * fontScale + 1.5;
      }
    }
  }

  if (q.matchingPairs && q.matchingPairs.length > 0) {
    height += q.matchingPairs.length * (8.5 * fontScale) + 9;
  }

  if (q.orderingItems && q.orderingItems.length > 0) {
    height += q.orderingItems.length * (7.5 * fontScale) + 8;
  }

  if (q.classificationItems && q.classificationItems.length > 0) {
    height += q.classificationItems.length * (7.5 * fontScale) + 13;
  }

  const hasSubQuestions = Boolean(q.subQuestions && q.subQuestions.length > 0);
  if (hasSubQuestions && q.subQuestions) {
    const sqChars = Math.max(32, Math.round(70 / fontScale));
    height += q.subQuestions.reduce((acc, sq) => {
      const sqLines = Math.max(1, Math.ceil((sq.stemHtml || '').replace(/<[^>]+>/g, '').length / sqChars));
      let extra = 0;
      if (sq.options && sq.options.length > 0) {
        const sqLong = sq.options.some(
          (o) => (o.textHtml || '').replace(/<[^>]+>/g, '').trim().length > 26
        );
        extra += Math.ceil(sq.options.length / (sqLong ? 2 : 4)) * (6.2 * fontScale) + 1;
      }
      if (sq.type === 'mcq_justify' || sq.type === 'true_false_justify') extra += 7;
      if (sq.type === 'true_false' || sq.type === 'true_false_justify') extra += 6;
      if (sq.matchingPairs && sq.matchingPairs.length > 0) extra += sq.matchingPairs.length * (7.5 * fontScale) + 8;
      if (sq.orderingItems && sq.orderingItems.length > 0) extra += sq.orderingItems.length * (6.5 * fontScale) + 6;
      if (sq.classificationItems && sq.classificationItems.length > 0) extra += sq.classificationItems.length * (6.5 * fontScale) + 11;
      if (sq.wordBankWords && sq.wordBankWords.length > 0) extra += 10;
      if (sq.answerSpaceLines && sq.answerSpaceLines > 0) extra += sq.answerSpaceLines * 6;
      if (sq.drawingBoxHeightMm && sq.drawingBoxHeightMm > 0) extra += sq.drawingBoxHeightMm + 4;
      if (extra === 0) extra = 8;
      return acc + 8 + sqLines * (5.2 * fontScale) + extra;
    }, 6);
  }

  if (q.wordBankWords && q.wordBankWords.length > 0) {
    height += 11 * fontScale;
  }

  const isExternalSheet = tpl?.paperGradingMode === 'external_sheet';

  if (q.type === 'true_false') {
    height += 7.5;
  } else if (q.type === 'true_false_justify') {
    height += isExternalSheet ? 7.5 : 14;
  } else if (q.type === 'mcq_justify' && !isExternalSheet) {
    height += 8.5;
  }

  if (!isExternalSheet) {
    if (q.type === 'scientific_term' || q.type === 'error_correction' || q.type === 'find_mistake') {
      height += 8.5;
    } else if (
      (q.type === 'cause_effect' ||
        q.type === 'rewrite_transform' ||
        q.type === 'sentence_combining' ||
        q.type === 'punctuation_fix') &&
      !(q.answerSpaceLines && q.answerSpaceLines > 0) &&
      tpl?.answerLinesMode !== 'generous_lined'
    ) {
      height += 12;
    } else if (q.type === 'situation_response' || q.type === 'translation') {
      height += 20;
    } else if (q.type === 'venn_diagram') {
      height += 44;
    } else if (q.type === 'timeline_order') {
      height += 26;
    } else if (q.type === 'proof_geometry' && !(q.answerSpaceLines && q.answerSpaceLines > 0)) {
      height += 28;
    } else if (q.type === 'graph_plot' && !(q.drawingBoxHeightMm && q.drawingBoxHeightMm > 0)) {
      height += 28;
    }

    if ((q.type === 'map_chart_label' || q.type === 'diagram_label') && q.calloutCount && q.calloutCount > 0) {
      height += Math.ceil(q.calloutCount / 2) * 6.5 + 4;
    }

    const skipGenericLines =
      hasSubQuestions ||
      [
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

    if (q.answerSpaceLines && q.answerSpaceLines > 0) {
      height += q.answerSpaceLines * 6;
    } else if (tpl?.answerLinesMode === 'generous_lined' && !skipGenericLines) {
      height += 18;
    } else if (tpl?.answerLinesMode === 'grid_graph' && !skipGenericLines) {
      height += 28;
    } else if (tpl?.answerLinesMode === 'rubric_table') {
      height += 20;
    }

    if (q.drawingBoxHeightMm && q.drawingBoxHeightMm > 0) {
      height += q.drawingBoxHeightMm + 4;
    }
  }

  return Math.min(235, Math.max(12, height));
}

export interface A4PageSlice {
  pageNumber: number;
  isFirstPage: boolean;
  questions: Array<{ question: Question; displayNumber: number }>;
}

/**
 * Automatic A4 Pagination Engine:
 * Accounts for official header + student info + instructions on page 1,
 * respects teacher's maxQuestionsPerPage and per-question page isolation rules,
 * and distributes questions across A4 sheets cleanly without overflowing margins.
 */
export function paginateExamToA4(
  exam: ExamFolder,
  questions: Question[]
): A4PageSlice[] {
  if (!questions || questions.length === 0) {
    return [{ pageNumber: 1, isFirstPage: true, questions: [] }];
  }

  const tpl = exam.template;
  const headerBoxes = Array.isArray(tpl.headerBoxes) ? tpl.headerBoxes : [];
  const studentFields = Array.isArray(tpl.studentFields) ? tpl.studentFields : [];
  const sections = Array.isArray(exam.sections) ? exam.sections : [];
  const instructionsPlain = (tpl.instructionsHtml || '').replace(/<[^>]+>/g, '').trim();

  const isExternalSheet = tpl.paperGradingMode === 'external_sheet';
  const pageTotalUsableMm =
    tpl.pageMarginMm === 'narrow' ? 271 : tpl.pageMarginMm === 'wide' ? 257 : 265;
  const baseHeaderMm =
    tpl.headerLayout === 'compact_two_up_bar' || tpl.headerLayout === 'minimal_academic'
      ? 19
      : tpl.headerLayout === 'oxford_ledger' ||
        tpl.headerLayout === 'boxed_table' ||
        tpl.headerLayout === 'schedule_grid_header' ||
        tpl.headerLayout === 'crest_centered_framed' ||
        tpl.headerLayout === 'ministry_crest_ledger' ||
        tpl.headerLayout === 'university_senate' ||
        tpl.headerLayout === 'bilingual_split_bar' ||
        tpl.headerLayout === 'clean_rubric_grid' ||
        tpl.headerLayout === 'sovereign_crest_bar'
      ? 32
      : 26;
  let firstPageHeaderMm = baseHeaderMm + Math.ceil(headerBoxes.length / 3) * 6.5;
  if (tpl.showStudentBlock && studentFields.length > 0) {
    const hasBoxes = studentFields.some((f) => f.valueMode === 'blank_boxes');
    firstPageHeaderMm += (hasBoxes ? 11 : 8) + Math.ceil(studentFields.length / 2) * 6.5;
  }
  if (tpl.showInstructions && instructionsPlain) {
    const instrLines = Math.max(1, Math.min(4, Math.ceil(instructionsPlain.length / 95)));
    firstPageHeaderMm += 7 + instrLines * 4.5;
  }
  if (tpl.showConstantsStrip && tpl.constantsStripText?.trim()) {
    const cLines = Math.max(1, tpl.constantsStripText.split('\n').length);
    firstPageHeaderMm += 8 + Math.min(18, cLines * 4.5);
  }
  if (!isExternalSheet && tpl.showExaminerMarksGrid && (tpl.marksGridPlacement || 'top') === 'top') {
    firstPageHeaderMm += 13;
  }

  const isTwoCol = tpl.layoutColumns === 2;
  const firstPageCapacity = Math.max(95, pageTotalUsableMm - firstPageHeaderMm) * (isTwoCol ? 1.85 : 1);
  const nextPageCapacity = (pageTotalUsableMm - 13) * (isTwoCol ? 1.85 : 1);
  const hasMultipleSections = sections.length > 1;

  const pages: A4PageSlice[] = [];
  let currentQuestions: Array<{ question: Question; displayNumber: number }> = [];
  let currentUsedMm = 0;
  let currentCapacity = firstPageCapacity;
  let lastSectionId: string | undefined;

  questions.forEach((q, idx) => {
    const sectionExtraMm =
      hasMultipleSections && q.sectionId && q.sectionId !== lastSectionId ? 10 : 0;
    const qHeight = estimateQuestionHeightMm(q, tpl) + sectionExtraMm;
    const maxPerPage = tpl.maxQuestionsPerPage;

    const shouldBreakForIsolate = q.isolateOnOwnPage && currentQuestions.length > 0;
    const shouldBreakForManual = q.forceNewPageBefore && currentQuestions.length > 0;
    const shouldBreakForMaxCount =
      maxPerPage !== null && maxPerPage > 0 && currentQuestions.length >= maxPerPage;
    const shouldBreakForHeight =
      currentQuestions.length > 0 && currentUsedMm + qHeight > currentCapacity;

    if (
      shouldBreakForIsolate ||
      shouldBreakForManual ||
      shouldBreakForMaxCount ||
      shouldBreakForHeight
    ) {
      pages.push({
        pageNumber: pages.length + 1,
        isFirstPage: pages.length === 0,
        questions: currentQuestions,
      });
      currentQuestions = [];
      currentUsedMm = 0;
      currentCapacity = nextPageCapacity;
    }

    currentQuestions.push({ question: q, displayNumber: idx + 1 });
    currentUsedMm += qHeight;
    lastSectionId = q.sectionId;

    if (q.isolateOnOwnPage) {
      pages.push({
        pageNumber: pages.length + 1,
        isFirstPage: pages.length === 0,
        questions: currentQuestions,
      });
      currentQuestions = [];
      currentUsedMm = 0;
      currentCapacity = nextPageCapacity;
    }
  });

  if (currentQuestions.length > 0) {
    pages.push({
      pageNumber: pages.length + 1,
      isFirstPage: pages.length === 0,
      questions: currentQuestions,
    });
  }

  return pages;
}

export function formatPageNumber(
  page: number,
  total: number,
  style: ExamFolder['template']['pageNumberStyle'],
  language: AppLanguage
): string {
  switch (style) {
    case 'arabic_of':
      return `صفحة ${page} من ${total}`;
    case 'english_of':
      return `Page ${page} of ${total}`;
    case 'dashes':
      return `- ${page} -`;
    case 'parentheses':
      return `(${page})`;
    case 'simple':
    default:
      return language === 'ar' ? `ص ${page} / ${total}` : `${page} / ${total}`;
  }
}

export function formatQuestionNumber(
  num: number,
  style: ExamFolder['template']['questionNumberStyle'],
  isRtl: boolean
): string {
  switch (style) {
    case 'paren':
      return `(${num})`;
    case 'dot':
      return `${num}.`;
    case 'q_dot':
      return isRtl ? `س (${num}):` : `Q${num}.`;
    case 's_colon':
    default:
      return isRtl ? `س${num}:` : `Q${num}.`;
  }
}

