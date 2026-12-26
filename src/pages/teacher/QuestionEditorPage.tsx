import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  CheckSquare,
  ClipboardPaste,
  Database,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Lock,
  Palette,
  Plus,
  Save,
  Search,
  Shuffle,
  Sparkles,
  Table2,
  Trash2,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import { AlgebraSvgRenderer } from '../../components/AlgebraSvgRenderer';
import { ChemistrySvgRenderer } from '../../components/ChemistrySvgRenderer';
import { GeometrySvgRenderer } from '../../components/GeometrySvgRenderer';
import { PhysicsSvgRenderer } from '../../components/PhysicsSvgRenderer';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SafeRichContent } from '../../components/SafeRichContent';
import { useApp } from '../../context/AppContext';
import {
  IMAGE_SIZE_SPECS,
  cleanHtmlToPlainText,
  getOptionLabel,
  isSideMediaPlacement,
  resolveMediaScalePct,
  resolveQuestionImageSize,
} from '../../lib/examEngine';
import { BLOOM_LABELS, DIFFICULTY_LABELS, pickDialect, QUESTION_TYPES } from '../../i18n/translations';
import type {
  BloomLevel,
  ClassificationItem,
  DifficultyLevel,
  ExamFolder,
  GeometryPlacement,
  MatchingPair,
  Question,
  QuestionBank,
  QuestionImageSize,
  QuestionMediaPlacement,
  QuestionOption,
  QuestionType,
  SubQuestion,
} from '../../types/exam';

interface QuestionEditorPageProps {
  exam?: ExamFolder | null;
  banks?: QuestionBank[];
  initialBankId?: string | null;
  initialQuestion?: Question | null;
  initialType?: QuestionType;
  onBankCreated?: (bank: QuestionBank) => void;
  onCancel: () => void;
  onSaved: (q: Question) => void;
  onSavedAndAddAnother?: (q: Question) => void;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function createFreshMcqOptions(count: number): QuestionOption[] {
  const safeCount = Math.max(3, Math.min(6, count));
  return Array.from({ length: safeCount }, () => ({
    id: makeId('opt'),
    textHtml: '',
    isCorrect: false,
  }));
}

function hasFixedOrderChoicePhrase(opts?: QuestionOption[]): boolean {
  if (!opts || opts.length === 0) return false;
  const pattern =
    /(جميع ما سبق|كل ما سبق|كلّ ما سبق|لا شيء مما سبق|ليس أياً مما سبق|ليس ايا مما سبق|كلا من|كلاهما|الإجابتين|معاً|أ\s*[،,و]\s*ب|all of the above|all the above|none of the above|both [a-d1-4] and [a-d1-4]|both of the above|neither [a-d1-4] nor [a-d1-4])/i;
  return opts.some((o) => pattern.test((o.textHtml || '').replace(/<[^>]+>/g, ' ').trim()));
}

const NO_RUBRIC_TYPES: QuestionType[] = ['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'];
const LINED_DEFAULT_TYPES: QuestionType[] = ['short_essay', 'long_essay', 'cause_effect', 'translation'];


interface ParsedMcqResult {
  stem: string;
  options: { text: string; isCorrect: boolean }[];
}

function parseRawMcqText(raw: string): ParsedMcqResult | null {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  let explicitAnswerToken = '';
  const bodyLines: string[] = [];
  for (const line of lines) {
    const ansMatch = line.match(/^(?:الإجابة(?:\s+الصحيحة)?|الجواب|Answer|Key)\s*[:：\-]?\s*([أبجدهـوa-fA-F1-6])\b/i);
    if (ansMatch) {
      explicitAnswerToken = ansMatch[1].toUpperCase();
    } else {
      bodyLines.push(line);
    }
  }

  const optRegex = /^(?:[([]?([أبجدهـوa-fA-F]|[1-6])[)\].,:\-–])\s+(.+)$/;
  const stemLines: string[] = [];
  const extractedOpts: { token: string; text: string; isCorrect: boolean }[] = [];

  for (const line of bodyLines) {
    const m = line.match(optRegex);
    if (m) {
      const token = m[1].toUpperCase();
      let text = m[2].trim();
      let isCorrect = false;
      if (/[*✓✔]/.test(text) || /\((?:صح|صحيح|correct)\)|\[(?:صح|صحيح|correct)\]/i.test(text)) {
        isCorrect = true;
        text = text
          .replace(/[*✓✔]/g, '')
          .replace(/\((?:صح|صحيح|correct)\)|\[(?:صح|صحيح|correct)\]/gi, '')
          .trim();
      }
      extractedOpts.push({ token, text, isCorrect });
    } else if (extractedOpts.length === 0) {
      stemLines.push(line);
    } else {
      extractedOpts[extractedOpts.length - 1].text += ` ${line}`;
    }
  }

  if (extractedOpts.length < 2) return null;

  if (explicitAnswerToken && !extractedOpts.some((o) => o.isCorrect)) {
    const tokenMap: Record<string, number> = {
      أ: 0, ا: 0, A: 0, '1': 0,
      ب: 1, B: 1, '2': 1,
      ج: 2, C: 2, '3': 2,
      د: 3, D: 3, '4': 3,
      ه: 4, 'هـ': 4, E: 4, '5': 4,
      و: 5, F: 5, '6': 5,
    };
    const idxMatch = extractedOpts.findIndex((o) => o.token === explicitAnswerToken);
    const mappedIdx = idxMatch >= 0 ? idxMatch : tokenMap[explicitAnswerToken] ?? -1;
    if (mappedIdx >= 0 && mappedIdx < extractedOpts.length) {
      extractedOpts[mappedIdx].isCorrect = true;
    }
  }

  return {
    stem: stemLines.join(' ').trim() || bodyLines[0],
    options: extractedOpts.map((o) => ({ text: o.text, isCorrect: o.isCorrect })),
  };
}

export function QuestionEditorPage({
  exam,
  banks,
  initialBankId,
  initialQuestion,
  initialType,
  onBankCreated,
  onCancel,
  onSaved,
  onSavedAndAddAnother,
}: QuestionEditorPageProps) {
  const { language, dialect, apiFetch, uploadImage, notify, user } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const prefs = user?.preferences;
  const requireBank = prefs?.requireBankSelection !== false;
  const autoSyncModelAnswer = prefs?.autoSyncMcqModelAnswer !== false;
  const defaultMcqOptionCount = Math.max(3, Math.min(5, prefs?.defaultMcqOptionCount || 4));
  const defaultMarksVal = Math.max(0.5, Number(prefs?.defaultMarksPerQuestion) || 2);

  const [localBanks, setLocalBanks] = useState<QuestionBank[]>(banks || []);
  useEffect(() => {
    setLocalBanks(banks || []);
  }, [banks]);

  const initialResolvedType: QuestionType =
    initialQuestion?.type || initialType || prefs?.defaultQuestionType || 'mcq_single';

  const [type, setType] = useState<QuestionType>(initialResolvedType);
  const [bankId, setBankId] = useState<string>(
    initialQuestion?.bankId || initialBankId || (!exam && (banks || []).length === 1 ? banks![0].id : '')
  );
  const [quickBankOpen, setQuickBankOpen] = useState(false);
  const [quickBankTitle, setQuickBankTitle] = useState('');
  const [quickBankSubject, setQuickBankSubject] = useState('');
  const [creatingBank, setCreatingBank] = useState(false);
  const [qTypeSearch, setQTypeSearch] = useState('');

  const activeBankObj = useMemo(
    () => localBanks.find((b) => b.id === bankId),
    [localBanks, bankId]
  );
  const [sectionId, setSectionId] = useState<string>(
    initialQuestion?.sectionId || exam?.sections[0]?.id || 'default'
  );
  const [stemHtml, setStemHtml] = useState(initialQuestion?.stemHtml || '<p></p>');
  const [imageUrl, setImageUrl] = useState(initialQuestion?.imageUrl || '');
  const [stemImageSize, setStemImageSize] = useState<QuestionImageSize>(
    resolveQuestionImageSize(
      initialQuestion?.imageSize,
      exam?.template.defaultQuestionImageSize || prefs?.defaultQuestionImageSize
    )
  );
  const [imageScalePct, setImageScalePct] = useState<number>(
    resolveMediaScalePct(
      initialQuestion?.imageScalePct,
      initialQuestion?.imageSize,
      exam?.template.defaultQuestionImageSize || prefs?.defaultQuestionImageSize
    )
  );
  const [imagePlacement, setImagePlacement] = useState<QuestionMediaPlacement>(
    initialQuestion?.imagePlacement || 'below'
  );
  const [attachedShapeId, setAttachedShapeId] = useState<string | undefined>(initialQuestion?.geometryShapeId);
  const [geometryPlacement, setGeometryPlacement] = useState<GeometryPlacement>(
    initialQuestion?.geometryPlacement || 'below'
  );
  const [geometryScalePct, setGeometryScalePct] = useState<number>(
    initialQuestion?.geometryScalePct ?? 55
  );
  const [attachedGeometryScene, setAttachedGeometryScene] = useState(initialQuestion?.geometryScene);
  const [attachedPhysicsShapeId, setAttachedPhysicsShapeId] = useState<string | undefined>(
    initialQuestion?.physicsShapeId
  );
  const [physicsPlacement, setPhysicsPlacement] = useState<GeometryPlacement>(
    initialQuestion?.physicsPlacement || 'below'
  );
  const [physicsScalePct, setPhysicsScalePct] = useState<number>(
    initialQuestion?.physicsScalePct ?? 55
  );
  const [attachedPhysicsScene, setAttachedPhysicsScene] = useState(initialQuestion?.physicsScene);
  const [attachedChemistryShapeId, setAttachedChemistryShapeId] = useState<string | undefined>(
    initialQuestion?.chemistryShapeId
  );
  const [chemistryPlacement, setChemistryPlacement] = useState<GeometryPlacement>(
    initialQuestion?.chemistryPlacement || 'below'
  );
  const [chemistryScalePct, setChemistryScalePct] = useState<number>(
    initialQuestion?.chemistryScalePct ?? 55
  );
  const [attachedChemistryScene, setAttachedChemistryScene] = useState(initialQuestion?.chemistryScene);
  const [attachedAlgebraShapeId, setAttachedAlgebraShapeId] = useState<string | undefined>(
    initialQuestion?.algebraShapeId
  );
  const [algebraPlacement, setAlgebraPlacement] = useState<GeometryPlacement>(
    initialQuestion?.algebraPlacement || 'below'
  );
  const [algebraScalePct, setAlgebraScalePct] = useState<number>(
    initialQuestion?.algebraScalePct ?? 55
  );
  const [attachedAlgebraScene, setAttachedAlgebraScene] = useState(initialQuestion?.algebraScene);
  const [marks, setMarks] = useState<number>(initialQuestion?.marks ?? defaultMarksVal);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialQuestion?.difficulty || prefs?.defaultDifficulty || 'medium'
  );
  const [bloomLevel, setBloomLevel] = useState<BloomLevel>(
    initialQuestion?.bloomLevel || prefs?.defaultBloomLevel || 'understand'
  );
  const [subject, setSubject] = useState(
    initialQuestion?.subject || exam?.subject || activeBankObj?.subject || ''
  );
  const [gradeLevel, setGradeLevel] = useState(
    initialQuestion?.gradeLevel || exam?.gradeLevel || activeBankObj?.gradeLevel || ''
  );
  const initLang: 'ar' | 'en' =
    initialQuestion?.language || exam?.language || activeBankObj?.language || prefs?.defaultExamLanguage || 'ar';
  const [qLang, setQLang] = useState<'ar' | 'en'>(initLang);
  const [contentDir, setContentDir] = useState<'auto' | 'rtl' | 'ltr'>(
    initialQuestion?.contentDir || prefs?.defaultContentDir || 'auto'
  );
  const [translationDirection, setTranslationDirection] = useState<'auto' | 'en_to_ar' | 'ar_to_en'>(
    initialQuestion?.translationDirection || prefs?.defaultTranslationDirection || 'auto'
  );
  const [vennLeft, setVennLeft] = useState<string>(initialQuestion?.vennLabels?.left || '');
  const [vennMiddle, setVennMiddle] = useState<string>(initialQuestion?.vennLabels?.middle || '');
  const [vennRight, setVennRight] = useState<string>(initialQuestion?.vennLabels?.right || '');
  const [timelineCount, setTimelineCount] = useState<number>(initialQuestion?.timelineCount || 4);
  const qDir: 'rtl' | 'ltr' =
    contentDir === 'rtl' ? 'rtl' : contentDir === 'ltr' ? 'ltr' : qLang === 'en' ? 'ltr' : 'rtl';
  const [tagsText, setTagsText] = useState((initialQuestion?.tags || []).join('، '));
  const [learningObjective, setLearningObjective] = useState(initialQuestion?.learningObjective || '');

  const [options, setOptions] = useState<QuestionOption[]>(
    initialQuestion?.options || createFreshMcqOptions(defaultMcqOptionCount)
  );
  const [lockOptionOrder, setLockOptionOrder] = useState<boolean>(
    initialQuestion ? Boolean(initialQuestion.lockOptionOrder) : true
  );

  const [correctBoolean, setCorrectBoolean] = useState<boolean>(
    initialQuestion?.correctBoolean !== undefined ? initialQuestion.correctBoolean : true
  );

  const [matchingPairs, setMatchingPairs] = useState<MatchingPair[]>(
    initialQuestion?.matchingPairs || [
      { id: makeId('mp'), promptHtml: '', matchHtml: '' },
      { id: makeId('mp'), promptHtml: '', matchHtml: '' },
    ]
  );

  const [orderingItems, setOrderingItems] = useState<string[]>(
    initialQuestion?.orderingItems ||
      (initLang === 'en' ? ['Step 1', 'Step 2', 'Step 3'] : ['الخطوة الأولى', 'الخطوة الثانية', 'الخطوة الثالثة'])
  );

  const [classificationItems, setClassificationItems] = useState<ClassificationItem[]>(
    initialQuestion?.classificationItems || [
      { id: makeId('ci'), itemHtml: '', category: initLang === 'en' ? 'Group A' : 'المجموعة أ' },
      { id: makeId('ci'), itemHtml: '', category: initLang === 'en' ? 'Group B' : 'المجموعة ب' },
    ]
  );

  const [subQuestions, setSubQuestions] = useState<SubQuestion[]>(
    initialQuestion?.subQuestions || [
      {
        id: makeId('sq'),
        type: 'mcq_single',
        stemHtml: '',
        marks: 2,
        options: [
          { id: makeId('sqo'), textHtml: '', isCorrect: false },
          { id: makeId('sqo'), textHtml: '', isCorrect: false },
        ],
        lockOptionOrder: true,
        modelAnswerHtml: '',
      },
    ]
  );

  const [modelAnswerHtml, setModelAnswerHtml] = useState(initialQuestion?.modelAnswerHtml || '<p></p>');
  const [rubricHtml, setRubricHtml] = useState(initialQuestion?.rubricHtml || '');
  const [answerSpaceLines, setAnswerSpaceLines] = useState<number>(
    initialQuestion?.answerSpaceLines ??
      (LINED_DEFAULT_TYPES.includes(initialResolvedType) ? Number(prefs?.defaultAnswerSpaceLines) || 0 : 0)
  );
  const [drawingBoxHeightMm, setDrawingBoxHeightMm] = useState<number>(initialQuestion?.drawingBoxHeightMm || 0);
  const [wordBankWords, setWordBankWords] = useState<string[]>(
    initialQuestion?.wordBankWords && initialQuestion.wordBankWords.length > 0
      ? initialQuestion.wordBankWords
      : ['', '', '', '']
  );
  const [calloutCount, setCalloutCount] = useState<number>(initialQuestion?.calloutCount || 0);
  const [typeCategoryFilter, setTypeCategoryFilter] = useState<
    'all' | 'objective' | 'structured' | 'subjective' | 'bloom'
  >('all');
  const [forceNewPageBefore, setForceNewPageBefore] = useState(Boolean(initialQuestion?.forceNewPageBefore));
  const [isolateOnOwnPage, setIsolateOnOwnPage] = useState(Boolean(initialQuestion?.isolateOnOwnPage));
  const [accentColor, setAccentColor] = useState<string>(initialQuestion?.accentColor || '');
  const [stemBgColor, setStemBgColor] = useState<string>(initialQuestion?.stemBgColor || '');
  const [stemTextColor, setStemTextColor] = useState<string>(initialQuestion?.stemTextColor || '');
  const [saving, setSaving] = useState(false);
  const [sessionSavedCount, setSessionSavedCount] = useState(0);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [rawPasteText, setRawPasteText] = useState('');

  // Dedicated Interactive Table Question Builder State (for table_completion, data_table, comparison)
  type BuilderCell = { text: string; isBlank: boolean; answerText: string; bg: string; fg: string };
  type TableBorderPreset = 'full_grid' | 'outer_only' | 'dashed' | 'horizontal_minimal' | 'striped';
  const [tablePrompt, setTablePrompt] = useState<string>(
    qLang === 'en' ? 'Complete the missing cells in the table below:' : 'أكمل الخانات الناقصة في الجدول التالي:'
  );
  const [tblRows, setTblRows] = useState<number>(4);
  const [tblCols, setTblCols] = useState<number>(3);
  const [tblHasHeader, setTblHasHeader] = useState<boolean>(true);
  const [tblBorderPreset, setTblBorderPreset] = useState<TableBorderPreset>('full_grid');
  const [tblBorderColor, setTblBorderColor] = useState<string>('#334155');
  const [tblHeaderBg, setTblHeaderBg] = useState<string>('#e2e8f0');
  const [tblHeaderFg, setTblHeaderFg] = useState<string>('#0f172a');
  const [tblSelectedCell, setTblSelectedCell] = useState<{ r: number; c: number } | null>({ r: 1, c: 1 });
  const [tblCells, setTblCells] = useState<BuilderCell[][]>(() => {
    const en = qLang === 'en';
    return [
      [
        { text: en ? 'Concept / Item' : 'المفهوم / العنصر', isBlank: false, answerText: '', bg: '', fg: '' },
        { text: en ? 'Symbol / Formula' : 'الرمز / الصيغة', isBlank: false, answerText: '', bg: '', fg: '' },
        { text: en ? 'Unit / Property' : 'الوحدة / الخاصية', isBlank: false, answerText: '', bg: '', fg: '' },
      ],
      [
        { text: en ? 'Electric Current' : 'شدة التيار الكهربي', isBlank: false, answerText: '', bg: '', fg: '' },
        { text: '', isBlank: true, answerText: en ? 'I' : 'ت', bg: '', fg: '' },
        { text: en ? 'Ampere (A)' : 'أمبير (A)', isBlank: false, answerText: '', bg: '', fg: '' },
      ],
      [
        { text: en ? 'Potential Difference' : 'فرق الجهد الكهربي', isBlank: false, answerText: '', bg: '', fg: '' },
        { text: en ? 'V' : 'جـ', isBlank: false, answerText: '', bg: '', fg: '' },
        { text: '', isBlank: true, answerText: en ? 'Volt (V)' : 'فولت (V)', bg: '', fg: '' },
      ],
      [
        { text: '', isBlank: true, answerText: en ? 'Electrical Resistance' : 'المقاومة الكهربية', bg: '', fg: '' },
        { text: en ? 'R' : 'م', isBlank: false, answerText: '', bg: '', fg: '' },
        { text: en ? 'Ohm (Ω)' : 'أوم (Ω)', isBlank: false, answerText: '', bg: '', fg: '' },
      ],
    ];
  });

  const isMcq =
    type === 'mcq_single' ||
    type === 'mcq_multi' ||
    type === 'mcq_justify' ||
    type === 'assertion_reason';
  const showGradingRubric = !NO_RUBRIC_TYPES.includes(type);
  const isParentPassage = type === 'reading_passage' || type === 'case_study';
  const isTableQuestion =
    type === 'regular_table' ||
    type === 'table_completion' ||
    type === 'data_table' ||
    type === 'comparison';

  const handleQLangChange = (nextLang: 'ar' | 'en') => {
    setQLang(nextLang);
    const toEn = nextLang === 'en';
    setOrderingItems((prev) => {
      const arDef = ['الخطوة الأولى', 'الخطوة الثانية', 'الخطوة الثالثة'];
      const enDef = ['Step 1', 'Step 2', 'Step 3'];
      if (prev.length === 3 && prev.every((v, i) => v === (toEn ? arDef[i] : enDef[i]))) {
        return toEn ? enDef : arDef;
      }
      return prev;
    });
    setClassificationItems((prev) =>
      prev.map((c, idx) => {
        if (toEn && c.category === 'المجموعة أ') return { ...c, category: 'Group A' };
        if (toEn && c.category === 'المجموعة ب') return { ...c, category: 'Group B' };
        if (!toEn && c.category === 'Group A') return { ...c, category: 'المجموعة أ' };
        if (!toEn && c.category === 'Group B') return { ...c, category: 'المجموعة ب' };
        if (idx > 1) return c;
        return c;
      })
    );
    setTablePrompt((prev) => {
      if (toEn && prev === 'أكمل الخانات الناقصة في الجدول التالي:') return 'Complete the missing cells in the table below:';
      if (!toEn && prev === 'Complete the missing cells in the table below:') return 'أكمل الخانات الناقصة في الجدول التالي:';
      return prev;
    });
  };

  const filteredQuestionTypes = useMemo(() => {
    const q = qTypeSearch.trim().toLowerCase();
    return QUESTION_TYPES.filter((qt) => {
      if (qt.value === type) return true;
      const catOk = typeCategoryFilter === 'all' || qt.category === typeCategoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        qt.labelAr.toLowerCase().includes(q) ||
        qt.labelEn.toLowerCase().includes(q) ||
        qt.value.toLowerCase().includes(q)
      );
    });
  }, [qTypeSearch, typeCategoryFilter, type]);

  const handleQuickCreateBank = async () => {
    const title = quickBankTitle.trim();
    if (!title) {
      notify(isAr ? 'أدخل اسم بنك الأسئلة الجديد أولاً' : 'Enter a bank name first', 'error');
      return;
    }
    setCreatingBank(true);
    try {
      const res = await apiFetch<{ bank: QuestionBank }>('/api/question-banks', {
        method: 'POST',
        body: JSON.stringify({
          title,
          subject: quickBankSubject.trim() || subject.trim(),
          gradeLevel: gradeLevel.trim(),
          language: qLang,
          color: '#1d4ed8',
        }),
      });
      setLocalBanks((prev) => [res.bank, ...prev.filter((b) => b.id !== res.bank.id)]);
      setBankId(res.bank.id);
      if (!subject && res.bank.subject) setSubject(res.bank.subject);
      onBankCreated?.(res.bank);
      setQuickBankTitle('');
      setQuickBankSubject('');
      setQuickBankOpen(false);
      notify(isAr ? `تم إنشاء بنك "${res.bank.title}" وربطه بالسؤال` : `Created bank "${res.bank.title}"`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bank creation failed', 'error');
    } finally {
      setCreatingBank(false);
    }
  };

  const resizeTblGrid = (nextR: number, nextC: number) => {
    const rClamped = Math.max(2, Math.min(8, nextR));
    const cClamped = Math.max(2, Math.min(6, nextC));
    setTblRows(rClamped);
    setTblCols(cClamped);
    setTblCells((prev) =>
      Array.from({ length: rClamped }, (_, rIdx) =>
        Array.from({ length: cClamped }, (__, cIdx) => {
          const existing = prev[rIdx]?.[cIdx];
          if (existing) return existing;
          return {
            text: rIdx === 0 ? `${qLang === 'en' ? 'Col' : 'عمود'} ${cIdx + 1}` : '',
            isBlank: false,
            answerText: '',
            bg: '',
            fg: '',
          };
        })
      )
    );
  };

  const escapeHtmlInline = (txt: string) =>
    txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const buildInteractiveTableHtml = (mode: 'stem' | 'answer'): string => {
    const bCol = /^#[0-9a-fA-F]{3,8}$/.test(tblBorderColor) ? tblBorderColor : '#334155';
    const outerBorder =
      tblBorderPreset === 'dashed'
        ? `1.5px dashed ${bCol}`
        : tblBorderPreset === 'horizontal_minimal'
        ? 'none'
        : `1.5px solid ${bCol}`;
    const tblStyle = `width:100%;border-collapse:collapse;margin:0.5rem 0;${
      tblBorderPreset === 'horizontal_minimal'
        ? `border-top:2px solid ${bCol};border-bottom:2px solid ${bCol};`
        : `border:${outerBorder};`
    }`;

    let html = `<table data-custom-table="true" data-border-style="${tblBorderPreset}" data-border-color="${bCol}" style="${tblStyle}"><tbody>`;
    for (let i = 0; i < tblRows; i++) {
      html += '<tr>';
      for (let j = 0; j < tblCols; j++) {
        const cell = tblCells[i]?.[j] || { text: '', isBlank: false, answerText: '', bg: '', fg: '' };
        const isHdr = tblHasHeader && i === 0;
        const tag = isHdr ? 'th' : 'td';
        const defaultStripedBg = tblBorderPreset === 'striped' && !isHdr && i % 2 === 1 ? '#f8fafc' : '';
        let bg = cell.bg || (isHdr ? tblHeaderBg : defaultStripedBg);
        let fg = cell.fg || (isHdr ? tblHeaderFg : '#0f172a');
        if (mode === 'answer' && cell.isBlank && !isHdr) {
          bg = bg || '#ecfdf5';
          fg = cell.fg || '#065f46';
        }
        const cellBorderCss =
          tblBorderPreset === 'outer_only'
            ? isHdr
              ? `border-bottom:1.5px solid ${bCol}`
              : 'border:none'
            : tblBorderPreset === 'horizontal_minimal'
            ? `border:none;border-bottom:${isHdr ? `1.5px solid ${bCol}` : `1px solid ${bCol}`}`
            : tblBorderPreset === 'dashed'
            ? `border:1px dashed ${bCol}`
            : `border:1px solid ${bCol}`;
        const styleParts = [
          cellBorderCss,
          'padding:6px 8px',
          'text-align:center',
          bg ? `background-color:${bg}` : '',
          fg ? `color:${fg}` : '',
          isHdr || (mode === 'answer' && cell.isBlank) ? 'font-weight:700' : '',
        ]
          .filter(Boolean)
          .join(';');

        let cellDisplay = '';
        if (cell.isBlank && !isHdr) {
          cellDisplay =
            mode === 'stem'
              ? cell.text.trim() || '................'
              : cell.answerText.trim() || cell.text.trim() || '—';
        } else {
          cellDisplay = cell.text.trim();
        }
        const content = cellDisplay ? escapeHtmlInline(cellDisplay) : '&nbsp;';
        html += `<${tag} style="${styleParts}">${content}</${tag}>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    return html;
  };

  const applyTableToStem = () => {
    const promptPart = tablePrompt.trim() ? `<p>${escapeHtmlInline(tablePrompt.trim())}</p>` : '';
    setStemHtml(`${promptPart}${buildInteractiveTableHtml('stem')}`);
    notify(isAr ? 'تم إدراج الجدول في رأس السؤال' : 'Table inserted into question stem', 'success');
  };

  const applyTableToAnswer = () => {
    setModelAnswerHtml(buildInteractiveTableHtml('answer'));
    notify(isAr ? 'تم توليد جدول الإجابة النموذجية المعبّأ' : 'Filled model answer table generated', 'success');
  };

  const applyBlueprint = (
    blueprint:
      | 'mcq4'
      | 'tf_justify'
      | 'blank'
      | 'proof_lines'
      | 'passage2'
      | 'compare_table'
      | 'table_fill'
      | 'word_bank'
      | 'error_correct'
      | 'sci_term'
      | 'formal_proof'
  ) => {
    const isEnQ = qLang === 'en';
    if (blueprint === 'mcq4') {
      setType('mcq_single');
      setMarks(defaultMarksVal);
      setBloomLevel('understand');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setStemHtml(isEnQ ? '<p>Choose the correct answer for the following:</p>' : '<p>اختر الإجابة الصحيحة مما يلي:</p>');
      setOptions([
        { id: makeId('opt'), textHtml: isEnQ ? '<p>Option A</p>' : '<p>الاختيار الأول</p>', isCorrect: false },
        { id: makeId('opt'), textHtml: isEnQ ? '<p>Option B</p>' : '<p>الاختيار الثاني</p>', isCorrect: false },
        { id: makeId('opt'), textHtml: isEnQ ? '<p>Option C</p>' : '<p>الاختيار الثالث</p>', isCorrect: false },
        { id: makeId('opt'), textHtml: isEnQ ? '<p>Option D</p>' : '<p>الاختيار الرابع</p>', isCorrect: false },
      ]);
      setModelAnswerHtml('<p></p>');
      notify(
        isAr
          ? 'تم تطبيق قالب الاختيار من متعدد — حدّد الإجابة الصحيحة بالنقر عليها.'
          : 'MCQ blueprint applied — click the correct choice to set the key.',
        'info'
      );
      return;
    } else if (blueprint === 'tf_justify') {
      setType('true_false_justify');
      setMarks(2);
      setBloomLevel('analyze');
      setCorrectBoolean(true);
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setStemHtml(
        isEnQ
          ? '<p>State whether the following statement is True or False, and justify or correct if false:</p>'
          : '<p>ضع علامة (✓) أو (✗) أمام العبارة التالية مع التعليل أو تصويب الخطأ:</p>'
      );
      setModelAnswerHtml(isEnQ ? '<p>True — because ...</p>' : '<p>العبارة صحيحة — والتعليل: ...</p>');
    } else if (blueprint === 'blank') {
      setType('fill_blank');
      setMarks(2);
      setBloomLevel('remember');
      setAnswerSpaceLines(1);
      setDrawingBoxHeightMm(0);
      setStemHtml(
        isEnQ
          ? '<p>Complete the missing term: The primary unit of measurement is ......................</p>'
          : '<p>أكمل الفراغ بالكلمة المناسبة: تُقاس هذه الكمية بوحدة ......................</p>'
      );
      setModelAnswerHtml(isEnQ ? '<p>Standard SI Unit</p>' : '<p>الوحدة القياسية المعتمدة</p>');
    } else if (blueprint === 'proof_lines') {
      setType('mathematics');
      setMarks(5);
      setBloomLevel('apply');
      setAnswerSpaceLines(5);
      setDrawingBoxHeightMm(35);
      setStemHtml(
        isEnQ
          ? '<p>Prove step by step and calculate the required value showing all formulas:</p>'
          : '<p>برهن بالخطوات الرياضية الكاملة وأوجد القيمة المطلوبة مع كتابة القوانين المستخدمة:</p>'
      );
      setModelAnswerHtml(
        isEnQ
          ? '<p>Step 1: State the theorem. Step 2: Substitute values and compute final answer.</p>'
          : '<p>الخطوة ١: كتابة القانون. الخطوة ٢: التعويض المباشر وإيجاد الناتج النهائي مع الوحدة.</p>'
      );
    } else if (blueprint === 'passage2') {
      setType('reading_passage');
      setMarks(6);
      setBloomLevel('analyze');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setStemHtml(
        isEnQ
          ? '<p>Read the following passage carefully, then answer the sub-questions below:</p><p><em>[Write the passage text here...]</em></p>'
          : '<p>اقرأ الفقرة التالية بعناية، ثم أجب عن الأسئلة الفرعية التي تليها:</p><p><em>[اكتب نص القطعة أو دراسة الحالة هنا...]</em></p>'
      );
      setSubQuestions([
        {
          id: makeId('sq'),
          type: 'mcq_single',
          stemHtml: isEnQ ? 'What is the main idea of the passage?' : 'ما الفكرة الرئيسة في القطعة السابقة؟',
          marks: 3,
          options: [
            { id: makeId('sqo'), textHtml: isEnQ ? 'Main concept A' : 'الفكرة الأولى', isCorrect: true },
            { id: makeId('sqo'), textHtml: isEnQ ? 'Concept B' : 'الفكرة الثانية', isCorrect: false },
            { id: makeId('sqo'), textHtml: isEnQ ? 'Concept C' : 'الفكرة الثالثة', isCorrect: false },
          ],
          modelAnswerHtml: isEnQ ? 'Main concept A' : 'الفكرة الأولى',
        },
        {
          id: makeId('sq'),
          type: 'short_essay',
          stemHtml: isEnQ ? 'Explain one conclusion derived from the text.' : 'استنتج سبباً أو دلالة واحدة وردت في النص.',
          marks: 3,
          modelAnswerHtml: isEnQ ? 'Expected concise explanation from passage.' : 'تُقبل الإجابة الصحيحة المستندة إلى معطيات النص.',
        },
      ]);
      setModelAnswerHtml(isEnQ ? '<p>Refer to the nested sub-question keys above.</p>' : '<p>راجع إجابات الأسئلة الفرعية المرفقة.</p>');
    } else if (blueprint === 'compare_table') {
      setType('comparison');
      setMarks(4);
      setBloomLevel('analyze');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      const tableHtml = isEnQ
        ? '<p>Compare between the following concepts in the table below:</p><table><tbody><tr><th>Criterion</th><th>Concept A</th><th>Concept B</th></tr><tr><td>Definition</td><td></td><td></td></tr><tr><td>Example</td><td></td><td></td></tr></tbody></table>'
        : '<p>قارن في الجدول التالي بين المفهومين من حيث التعريف والمثال:</p><table><tbody><tr><th>وجه المقارنة</th><th>المفهوم الأول</th><th>المفهوم الثاني</th></tr><tr><td>التعريف</td><td></td><td></td></tr><tr><td>مثال تطبيقي</td><td></td><td></td></tr></tbody></table>';
      setStemHtml(tableHtml);
      setModelAnswerHtml(isEnQ ? '<p>Complete accurate comparison points for both columns.</p>' : '<p>نقاط مقارنة علمية صحيحة لكل من التعريف والمثال.</p>');
    } else if (blueprint === 'word_bank') {
      setType('word_bank_fill');
      setMarks(3);
      setBloomLevel('understand');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setWordBankWords(
        isEnQ
          ? ['Velocity', 'Acceleration', 'Mass', 'Momentum']
          : ['السرعة', 'العجلة', 'الكتلة', 'كمية التحرك']
      );
      setStemHtml(
        isEnQ
          ? '<p>Complete the sentences using words from the box above: The rate of change of velocity is called ......................</p>'
          : '<p>أكمل العبارات التالية مما بين القوسين: معدل التغير في السرعة بالنسبة للزمن يُسمى ......................</p>'
      );
      setModelAnswerHtml(isEnQ ? '<p>Acceleration</p>' : '<p>العجلة</p>');
    } else if (blueprint === 'error_correct') {
      setType('error_correction');
      setMarks(2);
      setBloomLevel('evaluate');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setStemHtml(
        isEnQ
          ? '<p>Correct the underlined part in the sentence: The unit of electrical resistance is the <u>Volt</u>.</p>'
          : '<p>صوّب ما تحته خط في العبارة التالية: وحدة قياس المقاومة الكهربائية هي <u>الفولت</u>.</p>'
      );
      setModelAnswerHtml(isEnQ ? '<p>Ohm</p>' : '<p>الأوم</p>');
    } else if (blueprint === 'sci_term') {
      setType('scientific_term');
      setMarks(2);
      setBloomLevel('remember');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setStemHtml(
        isEnQ
          ? '<p>Write the scientific term: The amount of work done to transfer a unit charge between two points.</p>'
          : '<p>اكتب المصطلح العلمي الدال على العبارة: مقدار الشغل المبذول لنقل وحدة الشحنات الكهربائية بين نقطتين.</p>'
      );
      setModelAnswerHtml(isEnQ ? '<p>Electric Potential Difference</p>' : '<p>فرق الجهد الكهربائي</p>');
    } else if (blueprint === 'formal_proof') {
      setType('proof_geometry');
      setMarks(5);
      setBloomLevel('analyze');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      setStemHtml(
        isEnQ
          ? '<p>In the given figure, prove step by step that the two triangles are congruent.</p>'
          : '<p>في الشكل المقابل، برهن بالخطوات الهندسية أن المثلثين متطابقان.</p>'
      );
      setModelAnswerHtml(
        isEnQ
          ? '<p>Given: ... To Prove: ... Proof: By SAS congruence...</p>'
          : '<p>المعطيات: ... المطلوب: ... البرهان: بتطبيق حالة التطابق (ضلع - زاوية - ضلع)...</p>'
      );
    } else if (blueprint === 'table_fill') {
      setType('table_completion');
      setMarks(4);
      setBloomLevel('apply');
      setAnswerSpaceLines(0);
      setDrawingBoxHeightMm(0);
      const promptTxt = isEnQ
        ? 'Complete the missing cells in the table below:'
        : 'أكمل الخانات الناقصة في الجدول التالي:';
      setTablePrompt(promptTxt);
      setStemHtml(`<p>${promptTxt}</p>${buildInteractiveTableHtml('stem')}`);
      setModelAnswerHtml(buildInteractiveTableHtml('answer'));
    }
    notify(isAr ? 'تم تطبيق القالب السريع على المحرر' : 'Question blueprint applied', 'success');
  };

  const handleApplySmartPaste = () => {
    const parsed = parseRawMcqText(rawPasteText);
    if (!parsed) {
      notify(
        isAr
          ? 'تعذر فصل الاختيارات تلقائياً. تأكد من بدء كل اختيار برمز مثل: أ) أو A) أو 1)'
          : 'Could not detect options. Prefix options with A), B), 1), or أ), ب)',
        'error'
      );
      return;
    }
    setType('mcq_single');
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    setStemHtml(`<p>${esc(parsed.stem)}</p>`);
    const nextOpts: QuestionOption[] = parsed.options.map((o) => ({
      id: makeId('opt'),
      textHtml: `<p>${esc(o.text)}</p>`,
      isCorrect: o.isCorrect,
    }));
    setOptions(nextOpts);
    setLockOptionOrder(true);
    const markedOpts = nextOpts
      .map((opt, idx) => ({ opt, idx }))
      .filter(({ opt }) => opt.isCorrect);
    if (markedOpts.length > 0) {
      const parts = markedOpts.map(({ opt, idx }) => {
        const letter = getOptionLabel(idx, qLang);
        const plain = cleanHtmlToPlainText(opt.textHtml);
        return plain ? `(${letter}) ${plain}` : `(${letter})`;
      });
      setModelAnswerHtml(`<p>${parts.map(esc).join(' — ')}</p>`);
    } else {
      setModelAnswerHtml('<p></p>');
    }
    setPasteModalOpen(false);
    setRawPasteText('');
    notify(
      markedOpts.length > 0
        ? isAr
          ? `تم استخلاص رأس السؤال و${nextOpts.length} اختيارات بنجاح`
          : `Extracted stem and ${nextOpts.length} options`
        : isAr
        ? `تم استخلاص ${nextOpts.length} اختيارات — حدّد الاختيار الصحيح الآن`
        : `Extracted ${nextOpts.length} options — mark the correct choice now`,
      markedOpts.length > 0 ? 'success' : 'info'
    );
  };

  const previewQuestionObj = useMemo<Question>(
    () => ({
      id: initialQuestion?.id || 'preview_q',
      examId: exam?.id,
      bankId: bankId || undefined,
      sectionId,
      orderIndex: 0,
      teacherId: initialQuestion?.teacherId || '',
      type,
      stemHtml,
      imageUrl: imageUrl || undefined,
      imageSize: imageUrl ? stemImageSize : undefined,
      imageScalePct: imageUrl ? imageScalePct : undefined,
      imagePlacement: imageUrl ? imagePlacement : undefined,
      geometryShapeId: attachedShapeId,
      geometryPlacement: attachedGeometryScene ? geometryPlacement : undefined,
      geometryScalePct: attachedGeometryScene ? geometryScalePct : undefined,
      geometryScene: attachedGeometryScene,
      physicsShapeId: attachedPhysicsShapeId,
      physicsPlacement: attachedPhysicsScene ? physicsPlacement : undefined,
      physicsScalePct: attachedPhysicsScene ? physicsScalePct : undefined,
      physicsScene: attachedPhysicsScene,
      chemistryShapeId: attachedChemistryShapeId,
      chemistryPlacement: attachedChemistryScene ? chemistryPlacement : undefined,
      chemistryScalePct: attachedChemistryScene ? chemistryScalePct : undefined,
      chemistryScene: attachedChemistryScene,
      algebraShapeId: attachedAlgebraShapeId,
      algebraPlacement: attachedAlgebraScene ? algebraPlacement : undefined,
      algebraScalePct: attachedAlgebraScene ? algebraScalePct : undefined,
      algebraScene: attachedAlgebraScene,
      marks: Number(marks) || 1,
      difficulty,
      bloomLevel,
      subject,
      gradeLevel,
      language: qLang,
      tags: [],
      options: isMcq ? options : undefined,
      lockOptionOrder: isMcq ? lockOptionOrder : undefined,
      correctBoolean: type === 'true_false' || type === 'true_false_justify' ? correctBoolean : undefined,
      matchingPairs: type === 'matching' ? matchingPairs : undefined,
      orderingItems: type === 'ordering' ? orderingItems : undefined,
      classificationItems: type === 'classification' ? classificationItems : undefined,
      subQuestions: isParentPassage ? subQuestions : undefined,
      wordBankWords:
        type === 'word_bank_fill' || type === 'cloze_passage'
          ? wordBankWords.map((w) => w.trim()).filter(Boolean)
          : undefined,
      calloutCount:
        (type === 'map_chart_label' || type === 'diagram_label') && calloutCount > 0 ? calloutCount : undefined,
      modelAnswerHtml,
      answerSpaceLines,
      drawingBoxHeightMm,
      accentColor: accentColor || undefined,
      stemBgColor: stemBgColor || undefined,
      stemTextColor: stemTextColor || undefined,
      contentDir,
      translationDirection: type === 'translation' ? translationDirection : undefined,
      vennLabels:
        type === 'venn_diagram'
          ? { left: vennLeft.trim(), middle: vennMiddle.trim() || undefined, right: vennRight.trim() }
          : undefined,
      timelineCount: type === 'timeline_order' ? timelineCount : undefined,
      createdAt: '',
      updatedAt: '',
    }),
    [
      initialQuestion?.id,
      initialQuestion?.teacherId,
      attachedShapeId,
      geometryPlacement,
      geometryScalePct,
      attachedGeometryScene,
      attachedPhysicsShapeId,
      physicsPlacement,
      physicsScalePct,
      attachedPhysicsScene,
      attachedChemistryShapeId,
      chemistryPlacement,
      chemistryScalePct,
      attachedChemistryScene,
      attachedAlgebraShapeId,
      algebraPlacement,
      algebraScalePct,
      attachedAlgebraScene,
      exam?.id,
      bankId,
      sectionId,
      type,
      stemHtml,
      imageUrl,
      stemImageSize,
      imageScalePct,
      imagePlacement,
      marks,
      difficulty,
      bloomLevel,
      subject,
      gradeLevel,
      qLang,
      isMcq,
      options,
      lockOptionOrder,
      correctBoolean,
      matchingPairs,
      orderingItems,
      classificationItems,
      isParentPassage,
      subQuestions,
      wordBankWords,
      calloutCount,
      modelAnswerHtml,
      answerSpaceLines,
      drawingBoxHeightMm,
      accentColor,
      stemBgColor,
      stemTextColor,
      contentDir,
      translationDirection,
      vennLeft,
      vennMiddle,
      vennRight,
      timelineCount,
    ]
  );

  const handleStemImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, 'question');
      const nextSize = resolveQuestionImageSize(
        undefined,
        exam?.template.defaultQuestionImageSize || prefs?.defaultQuestionImageSize
      );
      setImageUrl(url);
      setStemImageSize(nextSize);
      setImageScalePct(resolveMediaScalePct(undefined, nextSize));
      notify(isAr ? 'تم رفع صورة السؤال من جهازك' : 'Question image uploaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleOptionImageUpload = async (optId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, 'question');
      const defaultOptSize = resolveQuestionImageSize(
        undefined,
        exam?.template.defaultOptionImageSize || prefs?.defaultOptionImageSize
      );
      setOptions((prev) =>
        prev.map((o) =>
          o.id === optId
            ? {
                ...o,
                imageUrl: url,
                imageSize: o.imageSize || defaultOptSize,
                imageScalePct: o.imageScalePct ?? resolveMediaScalePct(undefined, o.imageSize || defaultOptSize),
                imagePlacement: o.imagePlacement || 'below',
              }
            : o
        )
      );
      notify(isAr ? 'تم إرفاق صورة للاختيار بنجاح' : 'Option image uploaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const syncModelAnswerFromMcq = (nextOptions: QuestionOption[], targetType: QuestionType) => {
    if (!autoSyncModelAnswer) return;
    const correctOpts = nextOptions
      .map((opt, idx) => ({ opt, idx }))
      .filter(({ opt }) => opt.isCorrect);
    if (correctOpts.length === 0) {
      setModelAnswerHtml('<p></p>');
      return;
    }
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const parts = correctOpts.map(({ opt, idx }) => {
      const letter = getOptionLabel(idx, qLang);
      const plain = cleanHtmlToPlainText(opt.textHtml);
      return plain ? `(${letter}) ${plain}` : `(${letter})`;
    });
    const suffix =
      targetType === 'mcq_justify'
        ? qLang === 'en'
          ? ' — Justification: '
          : ' — التعليل: '
        : '';
    setModelAnswerHtml(`<p>${parts.map(esc).join(' — ')}${esc(suffix)}</p>`);
  };

  const syncModelAnswerFromBoolean = (val: boolean, targetType: QuestionType) => {
    if (!autoSyncModelAnswer) return;
    const ans = val
      ? qLang === 'en'
        ? 'True (✓)'
        : 'صح (✓)'
      : qLang === 'en'
      ? 'False (✗)'
      : 'خطأ (✗)';
    const suffix =
      targetType === 'true_false_justify'
        ? qLang === 'en'
          ? ' — Justification: '
          : ' — التعليل: '
        : '';
    setModelAnswerHtml(`<p>${ans}${suffix}</p>`);
  };

  const handleSyncModelAnswerFromObjective = () => {
    if (isMcq) {
      const correctOpts = options
        .map((opt, idx) => ({ opt, idx }))
        .filter(({ opt }) => opt.isCorrect);
      if (correctOpts.length === 0) {
        notify(isAr ? 'حدّد خياراً صحيحاً واحداً على الأقل أولاً.' : 'Mark at least one correct option first.', 'error');
        return;
      }
      const parts = correctOpts.map(({ opt, idx }) => {
        const letter = getOptionLabel(idx, qLang);
        const plain = cleanHtmlToPlainText(opt.textHtml);
        return plain ? `(${letter}) ${plain}` : `(${letter})`;
      });
      const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const suffix =
        type === 'mcq_justify'
          ? qLang === 'en'
            ? ' — Justification: '
            : ' — التعليل: '
          : '';
      setModelAnswerHtml(`<p>${parts.map(esc).join(' — ')}${esc(suffix)}</p>`);
      notify(isAr ? 'تم استخراج نموذج الإجابة من الاختيار الصحيح' : 'Model answer synced from marked choice(s)', 'success');
    } else if (type === 'true_false' || type === 'true_false_justify') {
      const ans = correctBoolean
        ? qLang === 'en'
          ? 'True (✓)'
          : 'صح (✓)'
        : qLang === 'en'
        ? 'False (✗)'
        : 'خطأ (✗)';
      const suffix =
        type === 'true_false_justify'
          ? qLang === 'en'
            ? ' — Justification: '
            : ' — التعليل: '
          : '';
      setModelAnswerHtml(`<p>${ans}${suffix}</p>`);
      notify(isAr ? 'تم تحديث نموذج الإجابة تلقائياً' : 'Model answer synced', 'success');
    }
  };

  const resetForNextQuestion = () => {
    const defSize = resolveQuestionImageSize(
      undefined,
      exam?.template.defaultQuestionImageSize || prefs?.defaultQuestionImageSize
    );
    setStemHtml('<p></p>');
    setImageUrl('');
    setStemImageSize(defSize);
    setImageScalePct(resolveMediaScalePct(undefined, defSize));
    setImagePlacement('below');
    setAttachedShapeId(undefined);
    setAttachedGeometryScene(undefined);
    setGeometryScalePct(55);
    setAttachedPhysicsShapeId(undefined);
    setAttachedPhysicsScene(undefined);
    setPhysicsScalePct(55);
    setAttachedChemistryShapeId(undefined);
    setAttachedChemistryScene(undefined);
    setChemistryScalePct(55);
    setAttachedAlgebraShapeId(undefined);
    setAttachedAlgebraScene(undefined);
    setAlgebraScalePct(55);
    setOptions(createFreshMcqOptions(defaultMcqOptionCount));
    setLockOptionOrder(true);
    setCorrectBoolean(true);
    setMatchingPairs([
      { id: makeId('mp'), promptHtml: '', matchHtml: '' },
      { id: makeId('mp'), promptHtml: '', matchHtml: '' },
    ]);
    setOrderingItems(qLang === 'en' ? ['Step 1', 'Step 2', 'Step 3'] : ['الخطوة الأولى', 'الخطوة الثانية', 'الخطوة الثالثة']);
    setClassificationItems([
      { id: makeId('ci'), itemHtml: '', category: qLang === 'en' ? 'Group A' : 'المجموعة أ' },
      { id: makeId('ci'), itemHtml: '', category: qLang === 'en' ? 'Group B' : 'المجموعة ب' },
    ]);
    setWordBankWords(['', '', '', '']);
    setModelAnswerHtml('<p></p>');
    setRubricHtml('');
    setForceNewPageBefore(false);
    setIsolateOnOwnPage(false);
    setAccentColor('');
    setStemBgColor('');
    setStemTextColor('');
  };

  const submitQuestion = async (stayAndAddAnother: boolean) => {
    const targetExamId = exam?.id || initialQuestion?.examId;
    if (!targetExamId && requireBank && !bankId) {
      notify(
        isAr
          ? 'يرجى اختيار بنك أسئلة محدد لحفظ السؤال داخله أو إنشاء بنك جديد في الخطوة 1.'
          : 'Please select a Question Bank (or quick-create one in Step 1) before saving.',
        'error'
      );
      return;
    }

    const plainStem = stemHtml.replace(/<[^>]+>/g, '').trim();
    const plainAnswer = modelAnswerHtml.replace(/<[^>]+>/g, '').trim();
    if (!plainStem && !imageUrl && !attachedGeometryScene && !attachedPhysicsScene && !attachedChemistryScene && !attachedAlgebraScene) {
      notify(isAr ? 'يرجى كتابة نص السؤال أو إرفاق صورة.' : 'Question stem text or image is required.', 'error');
      return;
    }
    if (isMcq && !options.some((o) => o.isCorrect)) {
      notify(
        isAr
          ? 'يرجى النقر على الاختيار الصحيح في سؤال الاختيار من متعدد أولاً.'
          : 'Please mark the correct option in the MCQ builder before saving.',
        'error'
      );
      return;
    }
    if (!plainAnswer) {
      notify(
        isAr
          ? 'نموذج الإجابة إلزامي لكل سؤال حتى يتم توليد كتيب الإجابة تلقائياً.'
          : 'Model answer is required for automatic Answer Key generation.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const tags = tagsText
        .split(/[,،]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const payload: Partial<Question> = {
        examId: targetExamId,
        bankId: bankId || undefined,
        sectionId: exam ? sectionId : initialQuestion?.sectionId,
        type,
        stemHtml,
        imageUrl: imageUrl || undefined,
        imageSize: imageUrl ? stemImageSize : undefined,
        imageScalePct: imageUrl ? imageScalePct : undefined,
        imagePlacement: imageUrl ? imagePlacement : undefined,
        geometryShapeId: attachedShapeId,
        geometryPlacement: attachedGeometryScene ? geometryPlacement : undefined,
        geometryScalePct: attachedGeometryScene ? geometryScalePct : undefined,
        geometryScene: attachedGeometryScene,
        physicsShapeId: attachedPhysicsShapeId,
        physicsPlacement: attachedPhysicsScene ? physicsPlacement : undefined,
        physicsScalePct: attachedPhysicsScene ? physicsScalePct : undefined,
        physicsScene: attachedPhysicsScene,
        chemistryShapeId: attachedChemistryShapeId,
        chemistryPlacement: attachedChemistryScene ? chemistryPlacement : undefined,
        chemistryScalePct: attachedChemistryScene ? chemistryScalePct : undefined,
        chemistryScene: attachedChemistryScene,
        algebraShapeId: attachedAlgebraShapeId,
        algebraPlacement: attachedAlgebraScene ? algebraPlacement : undefined,
        algebraScalePct: attachedAlgebraScene ? algebraScalePct : undefined,
        algebraScene: attachedAlgebraScene,
        marks: Number(marks) || 1,
        difficulty,
        bloomLevel,
        subject,
        gradeLevel,
        language: qLang,
        tags,
        learningObjective: learningObjective.trim() || undefined,
        options: isMcq ? options : undefined,
        lockOptionOrder: isMcq ? lockOptionOrder : undefined,
        correctBoolean: type === 'true_false' || type === 'true_false_justify' ? correctBoolean : undefined,
        matchingPairs: type === 'matching' ? matchingPairs : undefined,
        orderingItems: type === 'ordering' ? orderingItems : undefined,
        classificationItems: type === 'classification' ? classificationItems : undefined,
        subQuestions: isParentPassage ? subQuestions : undefined,
        wordBankWords:
          type === 'word_bank_fill' || type === 'cloze_passage'
            ? wordBankWords.map((w) => w.trim()).filter(Boolean)
            : undefined,
        calloutCount:
          type === 'map_chart_label' || type === 'diagram_label' ? Math.max(0, Number(calloutCount) || 0) : undefined,
        modelAnswerHtml,
        rubricHtml: showGradingRubric && rubricHtml.replace(/<[^>]+>/g, '').trim() ? rubricHtml : undefined,
        answerSpaceLines: Number(answerSpaceLines) || 0,
        drawingBoxHeightMm: Number(drawingBoxHeightMm) || 0,
        forceNewPageBefore,
        isolateOnOwnPage,
        accentColor: accentColor || undefined,
        stemBgColor: stemBgColor || undefined,
        stemTextColor: stemTextColor || undefined,
        contentDir,
        translationDirection: type === 'translation' ? translationDirection : undefined,
        vennLabels:
          type === 'venn_diagram'
            ? { left: vennLeft.trim(), middle: vennMiddle.trim() || undefined, right: vennRight.trim() }
            : undefined,
        timelineCount: type === 'timeline_order' ? timelineCount : undefined,
      };

      const res = initialQuestion
        ? await apiFetch<{ question: Question }>(`/api/questions/${initialQuestion.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ question: Question }>('/api/questions', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      if (stayAndAddAnother && !initialQuestion && onSavedAndAddAnother) {
        onSavedAndAddAnother(res.question);
        resetForNextQuestion();
        setSessionSavedCount((c) => c + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        notify(
          isAr ? 'تم حفظ السؤال — يمكنك الآن كتابة السؤال التالي مباشرة' : 'Question saved — ready for next question',
          'success'
        );
      } else {
        notify(isAr ? 'تم حفظ السؤال بنجاح' : 'Question saved successfully', 'success');
        onSaved(res.question);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitQuestion(false);
  };

  const hasBankSelected = Boolean(exam?.id || initialQuestion?.examId || !requireBank || bankId);
  const hasStemContent = Boolean(
    stemHtml.replace(/<[^>]+>/g, '').trim() ||
      imageUrl ||
      attachedGeometryScene ||
      attachedPhysicsScene ||
      attachedChemistryScene ||
      attachedAlgebraScene
  );
  const hasModelAnsContent = Boolean(modelAnswerHtml.replace(/<[^>]+>/g, '').trim());
  const hasMcqChoiceMarked = !isMcq || options.some((o) => o.isCorrect);

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-16">
      {/* Open Architectural Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <BackIcon className="w-4 h-4" />
            <span>{pickDialect(dialect, 'رجوع', 'رجوع', 'Back')}</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {initialQuestion
                ? pickDialect(dialect, 'تحرير السؤال الأكاديمي', 'تعديل السؤال', 'Edit Academic Question')
                : pickDialect(dialect, 'إنشاء سؤال جديد في المنصة', 'إضافة سؤال جديد', 'Create New Question')}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 tabular-nums mt-0.5">
              {exam && (
                <span>
                  {pickDialect(dialect, 'مجلد الامتحان:', 'مجلد الامتحان:', 'Exam Folder:')} {exam.title}
                </span>
              )}
              {sessionSavedCount > 0 && (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  {pickDialect(
                    dialect,
                    `· تم حفظ ${sessionSavedCount} أسئلة في هذه الجلسة`,
                    `· اتحفظ ${sessionSavedCount} أسئلة في الجلسة دي`,
                    `· ${sessionSavedCount} saved this session`
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPasteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <ClipboardPaste className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{pickDialect(dialect, 'لصق ذكي لسؤال اختياري', 'لصق ذكي لسؤال اختيارات', 'Smart Paste MCQ')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLivePreview((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
              showLivePreview
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {showLivePreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{pickDialect(dialect, 'معاينة A4 حية', 'معاينة A4 لايف', 'Live A4 Preview')}</span>
          </button>
          {!initialQuestion && onSavedAndAddAnother && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submitQuestion(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? '...' : pickDialect(dialect, 'حفظ وإضافة سؤال آخر', 'احفظ وضيف سؤال تاني', 'Save & Add Another')}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? '...' : pickDialect(dialect, 'حفظ السؤال ونموذج الإجابة', 'احفظ السؤال ومفتاح الإجابة', 'Save Question & Key')}</span>
          </button>
        </div>
      </div>

      {/* Unified Architectural Readiness & 1-Click Blueprints Bar */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center gap-4 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            {pickDialect(dialect, 'تحقق الجاهزية:', 'جاهزية الحفظ:', 'Readiness:')}
          </span>
          {!exam && !initialQuestion?.examId && (
            <span className={`inline-flex items-center gap-1 font-medium ${hasBankSelected ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
              {hasBankSelected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{pickDialect(dialect, 'بنك الأسئلة (إلزامي)', 'بنك الأسئلة (مطلوب)', 'Question Bank (Required)')}</span>
            </span>
          )}
          <span className={`inline-flex items-center gap-1 font-medium ${hasStemContent ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
            {hasStemContent ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
            <span>{pickDialect(dialect, 'رأس السؤال', 'نص السؤال', 'Question Stem')}</span>
          </span>
          {isMcq && (
            <span className={`inline-flex items-center gap-1 font-medium ${hasMcqChoiceMarked ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
              {hasMcqChoiceMarked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{pickDialect(dialect, 'تحديد الاختيار الصحيح', 'تحديد الإجابة الصح', 'Correct Option Marked')}</span>
            </span>
          )}
          <span className={`inline-flex items-center gap-1 font-medium ${hasModelAnsContent ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
            {hasModelAnsContent ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
            <span>{pickDialect(dialect, 'نموذج الإجابة (إلزامي)', 'نموذج الإجابة (مطلوب)', 'Model Answer (Required)')}</span>
          </span>
        </div>

        <div className="p-3.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 me-1">
            <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>{pickDialect(dialect, 'قوالب تأليف بنقرة:', 'قوالب سريعة بضغطة:', '1-Click Blueprints:')}</span>
          </span>
          {[
            { key: 'mcq4' as const, ar: 'اختيار من متعدد (4)', en: '4-Option MCQ' },
            { key: 'tf_justify' as const, ar: 'صح/خطأ مع التعليل', en: 'T/F + Justification' },
            { key: 'word_bank' as const, ar: 'أكمل من بنك الكلمات', en: 'Word Bank Fill' },
            { key: 'sci_term' as const, ar: 'المصطلح العلمي', en: 'Scientific Term' },
            { key: 'error_correct' as const, ar: 'صوّب ما تحته خط', en: 'Error Correction' },
            { key: 'blank' as const, ar: 'أكمل الفراغ', en: 'Fill-in-Blank' },
            { key: 'formal_proof' as const, ar: 'برهان هندسي رسمي', en: 'Formal Proof' },
            { key: 'proof_lines' as const, ar: 'مسألة + أسطر ورسم', en: 'Problem + Lines' },
            { key: 'passage2' as const, ar: 'قطعة فهم + فرعيان', en: 'Passage + 2 Sub' },
            { key: 'table_fill' as const, ar: 'جدول إكمال تفاعلي', en: 'Interactive Table' },
            { key: 'compare_table' as const, ar: 'جدول مقارنة', en: 'Comparison Table' },
          ].map((bp) => (
            <button
              key={bp.key}
              type="button"
              onClick={() => applyBlueprint(bp.key)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-600 hover:bg-blue-50/70 dark:hover:bg-blue-950/30 transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? bp.ar : bp.en}
            </button>
          ))}
        </div>
      </div>

      {/* Live A4 Paper Question Preview */}
      {showLivePreview && (
        <div className="p-5 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>
              {isAr ? 'معاينة شكل السؤال داخل الورقة الرسمية A4' : 'Live A4 Exam Paper Appearance'}
              {' · '}
              {qLang === 'ar' ? 'RTL (عربي)' : 'LTR (English)'}
            </span>
            <span className="tabular-nums">
              {previewQuestionObj.marks} {qLang === 'ar' ? 'درجة' : 'pts'}
            </span>
          </div>
          <div
            dir={qLang === 'ar' ? 'rtl' : 'ltr'}
            style={{
              ...(previewQuestionObj.accentColor
                ? { borderInlineStart: `4px solid ${previewQuestionObj.accentColor}` }
                : {}),
              ...(previewQuestionObj.stemBgColor
                ? { backgroundColor: previewQuestionObj.stemBgColor }
                : {}),
              ...(previewQuestionObj.stemTextColor
                ? { color: previewQuestionObj.stemTextColor }
                : {}),
            }}
            className="bg-white text-slate-900 border border-slate-300 rounded-md p-6 max-w-[780px] mx-auto shadow-sm font-exam-serif space-y-3"
          >
            {(() => {
              const hasGeo = Boolean(previewQuestionObj.geometryScene);
              const hasPhy = !hasGeo && Boolean(previewQuestionObj.physicsScene);
              const hasChem = !hasGeo && !hasPhy && Boolean(previewQuestionObj.chemistryScene);
              const hasAlg = !hasGeo && !hasPhy && !hasChem && Boolean(previewQuestionObj.algebraScene);
              const hasImg = !hasGeo && !hasPhy && !hasChem && !hasAlg && Boolean(imageUrl);
              const activePlacement = hasGeo
                ? geometryPlacement
                : hasPhy
                ? physicsPlacement
                : hasChem
                ? chemistryPlacement
                : hasAlg
                ? algebraPlacement
                : imagePlacement;
              const activeScale = hasGeo
                ? geometryScalePct
                : hasPhy
                ? physicsScalePct
                : hasChem
                ? chemistryScalePct
                : hasAlg
                ? algebraScalePct
                : imageScalePct;
              const isSide = isSideMediaPlacement(activePlacement);
              const qRtl = qLang === 'ar';
              const sideRowCls =
                activePlacement === 'right'
                  ? qRtl
                    ? 'flex-row-reverse'
                    : 'flex-row'
                  : activePlacement === 'left'
                  ? qRtl
                    ? 'flex-row'
                    : 'flex-row-reverse'
                  : activePlacement === 'side_start'
                  ? 'flex-row-reverse'
                  : 'flex-row';

              const stemRow = (
                <div className="flex items-start justify-between gap-4 flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <span className="font-bold shrink-0">{qRtl ? 'س١:' : 'Q1.'}</span>
                    <div className="flex-1 min-w-0 text-[13.5px] leading-relaxed">
                      <SafeRichContent html={stemHtml} dir={qDir} />
                    </div>
                  </div>
                  <span className="text-xs font-semibold border border-slate-400 px-2 py-0.5 rounded shrink-0 tabular-nums">
                    {previewQuestionObj.marks} {qRtl ? 'درجة' : 'pts'}
                  </span>
                </div>
              );

              if (isSide && (hasGeo || hasPhy || hasChem || hasAlg || hasImg)) {
                const sideWidthPct = Math.max(18, Math.min(54, Math.round(activeScale * 0.55)));
                return (
                  <div className={`flex items-start justify-between gap-4 ${sideRowCls}`}>
                    {stemRow}
                    <div className="shrink-0" style={{ width: `${sideWidthPct}%` }}>
                      {hasGeo && previewQuestionObj.geometryScene ? (
                        <GeometrySvgRenderer
                          scene={previewQuestionObj.geometryScene}
                          className="w-full border border-slate-200 rounded bg-white"
                        />
                      ) : hasPhy && previewQuestionObj.physicsScene ? (
                        <PhysicsSvgRenderer
                          scene={previewQuestionObj.physicsScene}
                          className="w-full border border-slate-200 rounded bg-white"
                        />
                      ) : hasChem && previewQuestionObj.chemistryScene ? (
                        <ChemistrySvgRenderer
                          scene={previewQuestionObj.chemistryScene}
                          className="w-full border border-slate-200 rounded bg-white"
                        />
                      ) : hasAlg && previewQuestionObj.algebraScene ? (
                        <AlgebraSvgRenderer
                          scene={previewQuestionObj.algebraScene}
                          className="w-full border border-slate-200 rounded bg-white"
                        />
                      ) : hasImg ? (
                        <img
                          src={imageUrl}
                          alt="Question visual"
                          referrerPolicy="no-referrer"
                          className="w-full h-auto max-h-60 object-contain rounded border border-slate-200 bg-white"
                        />
                      ) : null}
                    </div>
                  </div>
                );
              }

              const belowWidthPct = `${Math.max(15, Math.min(100, activeScale))}%`;
              const belowWrapperCls =
                activePlacement === 'center' ? 'flex justify-center pt-1' : 'pt-1 ps-6';
              return (
                <>
                  {stemRow}
                  {hasGeo && previewQuestionObj.geometryScene ? (
                    <div className={belowWrapperCls}>
                      <div style={{ width: belowWidthPct, maxWidth: '100%' }}>
                        <GeometrySvgRenderer scene={previewQuestionObj.geometryScene} className="w-full" />
                      </div>
                    </div>
                  ) : hasPhy && previewQuestionObj.physicsScene ? (
                    <div className={belowWrapperCls}>
                      <div style={{ width: belowWidthPct, maxWidth: '100%' }}>
                        <PhysicsSvgRenderer scene={previewQuestionObj.physicsScene} className="w-full" />
                      </div>
                    </div>
                  ) : hasChem && previewQuestionObj.chemistryScene ? (
                    <div className={belowWrapperCls}>
                      <div style={{ width: belowWidthPct, maxWidth: '100%' }}>
                        <ChemistrySvgRenderer scene={previewQuestionObj.chemistryScene} className="w-full" />
                      </div>
                    </div>
                  ) : hasAlg && previewQuestionObj.algebraScene ? (
                    <div className={belowWrapperCls}>
                      <div style={{ width: belowWidthPct, maxWidth: '100%' }}>
                        <AlgebraSvgRenderer scene={previewQuestionObj.algebraScene} className="w-full" />
                      </div>
                    </div>
                  ) : hasImg ? (
                    <div className={belowWrapperCls}>
                      <img
                        src={imageUrl}
                        alt="Question visual"
                        referrerPolicy="no-referrer"
                        style={{ width: belowWidthPct, maxWidth: '100%', height: 'auto' }}
                        className="max-h-[120mm] object-contain rounded border border-slate-200"
                      />
                    </div>
                  ) : null}
                </>
              );
            })()}

            {isMcq && (
              <div className="space-y-2 ps-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px]">
                  {options.map((opt, oIdx) => {
                    const optPlacement = opt.imagePlacement || 'below';
                    const optSide = optPlacement === 'right' || optPlacement === 'left';
                    const optPct = resolveMediaScalePct(
                      opt.imageScalePct,
                      opt.imageSize,
                      exam?.template.defaultOptionImageSize || prefs?.defaultOptionImageSize
                    );
                    const qRtl = qLang === 'ar';
                    const optRowCls =
                      optPlacement === 'right'
                        ? qRtl
                          ? 'flex-row-reverse'
                          : 'flex-row'
                        : qRtl
                        ? 'flex-row'
                        : 'flex-row-reverse';
                    return (
                      <div
                        key={opt.id}
                        className={`flex ${opt.imageUrl && optSide ? 'items-center' : 'items-baseline'} gap-2 leading-snug min-w-0`}
                      >
                        <span className="font-bold shrink-0 leading-snug">({getOptionLabel(oIdx, qLang)})</span>
                        <div
                          className={`flex-1 min-w-0 leading-snug ${
                            opt.imageUrl && optSide ? `flex items-center justify-between gap-2 ${optRowCls}` : 'space-y-1'
                          }`}
                        >
                          <div className="min-w-0 leading-snug">
                            <SafeRichContent html={opt.textHtml} dir={qDir} className="uniform-option-text leading-snug" />
                          </div>
                          {opt.imageUrl && (
                            <div
                              className={
                                optSide
                                  ? 'shrink-0'
                                  : optPlacement === 'center'
                                  ? 'flex justify-center'
                                  : ''
                              }
                              style={
                                optSide
                                  ? { width: `${Math.max(20, Math.min(60, Math.round(optPct * 0.6)))}%` }
                                  : undefined
                              }
                            >
                              <img
                                src={opt.imageUrl}
                                alt=""
                                referrerPolicy="no-referrer"
                                style={
                                  !optSide
                                    ? { width: `${optPct}%`, maxWidth: '100%', height: 'auto' }
                                    : undefined
                                }
                                className={`${
                                  optSide ? 'w-full h-auto max-h-28' : 'max-h-48'
                                } object-contain rounded border border-slate-200`}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {type === 'mcq_justify' && (
                  <div className="text-xs text-slate-600 border-b border-dotted border-slate-400 pb-1 pt-1">
                    {qLang === 'ar' ? 'التعليل / التفسير:' : 'Justification / Reason:'}
                  </div>
                )}
              </div>
            )}

            {(type === 'word_bank_fill' || type === 'cloze_passage') &&
              wordBankWords.some((w) => w.trim()) && (
                <div className="ms-6 border border-slate-700 rounded px-3 py-1.5 bg-slate-50 text-center text-[13px] font-semibold">
                  ( {wordBankWords.map((w) => w.trim()).filter(Boolean).join('   |   ')} )
                </div>
              )}

            {(type === 'true_false' || type === 'true_false_justify') && (
              <div className="ps-6 space-y-2 text-[13px]">
                <div className="flex items-center gap-6">
                  <span>{qLang === 'ar' ? '(   ) صح' : '(   ) True'}</span>
                  <span>{qLang === 'ar' ? '(   ) خطأ' : '(   ) False'}</span>
                </div>
                {type === 'true_false_justify' && (
                  <div className="text-xs text-slate-600 border-b border-dotted border-slate-400 pb-1">
                    {qLang === 'ar' ? 'التعليل / التصويب:' : 'Justification / Correction:'}
                  </div>
                )}
              </div>
            )}

            {type === 'scientific_term' && (
              <div className="ps-6 text-[13px] font-semibold text-slate-700">
                [ ........................................................................ ]
              </div>
            )}

            {(type === 'error_correction' || type === 'find_mistake') && (
              <div className="ps-6 text-[13px] font-semibold text-slate-700">
                {qLang === 'ar'
                  ? 'التصويب الصحيح: ................................................................'
                  : 'Correction: ................................................................'}
              </div>
            )}

            {type === 'proof_geometry' && answerSpaceLines === 0 && (
              <div className="ps-6 space-y-2 text-xs text-slate-700">
                <div className="border-b border-dotted border-slate-400 pb-1">
                  {qLang === 'ar' ? 'المعطيات:' : 'Given:'}
                </div>
                <div className="border-b border-dotted border-slate-400 pb-1">
                  {qLang === 'ar' ? 'المطلوب إثباته:' : 'To Prove:'}
                </div>
                <div className="border-b border-dotted border-slate-400 pb-1">
                  {qLang === 'ar' ? 'البرهان:' : 'Proof:'}
                </div>
                <div className="border-b border-dotted border-slate-400 h-3" />
              </div>
            )}

            {(type === 'map_chart_label' || type === 'diagram_label') && calloutCount > 0 && (
              <div className="ps-6 grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-800">
                {Array.from({ length: calloutCount }).map((_, idx) => (
                  <div key={idx} className="flex items-end gap-1.5">
                    <span className="font-bold tabular-nums">({idx + 1})</span>
                    <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                  </div>
                ))}
              </div>
            )}

            {type === 'situation_response' && (
              <div className="ps-6 space-y-1.5 text-xs text-slate-700 border border-slate-200 rounded p-2 bg-slate-50/70">
                <div className="font-bold">{qLang === 'ar' ? 'الرد المناسب في هذا الموقف:' : 'Your appropriate response:'}</div>
                <div className="border-b border-dotted border-slate-400 h-3" />
                <div className="border-b border-dotted border-slate-400 h-3" />
              </div>
            )}

            {type === 'translation' && (() => {
              const isEnToAr = translationDirection === 'en_to_ar' || (translationDirection === 'auto' && qLang === 'en');
              return (
                <div dir={isEnToAr ? 'rtl' : 'ltr'} className="ps-6 space-y-1.5 text-xs text-slate-700 border border-slate-200 rounded p-2 bg-slate-50/70">
                  <div className="font-bold flex items-center justify-between">
                    <span>{isEnToAr ? 'الترجمة إلى العربية:' : 'Translation into English:'}</span>
                    <span dir="ltr" className="font-mono text-slate-400">{isEnToAr ? 'EN → AR' : 'AR → EN'}</span>
                  </div>
                  <div className="border-b border-dotted border-slate-400 h-3" />
                  <div className="border-b border-dotted border-slate-400 h-3" />
                </div>
              );
            })()}

            {type === 'venn_diagram' && (
              <div className="ps-6 flex justify-center">
                <svg viewBox="0 0 420 140" className="w-full max-w-[340px] h-auto border border-slate-200 bg-white rounded">
                  <circle cx="155" cy="74" r="52" fill="rgba(59,130,246,0.06)" stroke="#0f172a" strokeWidth="1.5" />
                  <circle cx="265" cy="74" r="52" fill="rgba(16,185,129,0.06)" stroke="#0f172a" strokeWidth="1.5" />
                  <text x="122" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">{vennLeft || (qLang === 'ar' ? 'المفهوم الأول' : 'Concept A')}</text>
                  <text x="210" y="18" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">{vennMiddle || (qLang === 'ar' ? 'أوجه التشابه' : 'Both')}</text>
                  <text x="298" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">{vennRight || (qLang === 'ar' ? 'المفهوم الثاني' : 'Concept B')}</text>
                </svg>
              </div>
            )}

            {type === 'timeline_order' && (() => {
              const steps = Math.max(3, Math.min(6, timelineCount || 4));
              const gap = 360 / steps;
              return (
                <div className="ps-6 flex justify-center">
                  <svg viewBox="0 0 420 76" className="w-full max-w-[380px] h-auto border border-slate-200 bg-white rounded">
                    <line x1="22" y1="38" x2="394" y2="38" stroke="#0f172a" strokeWidth="2" />
                    <polygon points="394,33 406,38 394,43" fill="#0f172a" />
                    {Array.from({ length: steps }).map((_, idx) => {
                      const cx = 48 + idx * gap;
                      return (
                        <g key={idx}>
                          <circle cx={cx} cy="38" r="5" fill="#fff" stroke="#0f172a" strokeWidth="2" />
                          <rect x={cx - 24} y="8" width="48" height="18" rx="2" fill="#f8fafc" stroke="#64748b" strokeDasharray="2 2" />
                          <rect x={cx - 24} y="49" width="48" height="18" rx="2" fill="#f8fafc" stroke="#64748b" strokeDasharray="2 2" />
                          <text x={cx} y="21" textAnchor="middle" fontSize="9" fill="#475569">{idx + 1}</text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}

            {isParentPassage && subQuestions.length > 0 && (
              <div className="space-y-2.5 ps-6 pt-1 border-t border-slate-200">
                {subQuestions.map((sq, sIdx) => (
                  <div key={sq.id} className="space-y-1 text-[13px]">
                    <div className="flex justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 min-w-0 flex-1 leading-snug">
                        <strong className="shrink-0 leading-snug">{sIdx + 1}.</strong>
                        <SafeRichContent html={sq.stemHtml} dir={qDir} className="min-w-0 flex-1 leading-snug" />
                      </div>
                      <span className="text-xs text-slate-600 tabular-nums shrink-0">[{sq.marks}]</span>
                    </div>
                    {(sq.type === 'mcq_single' || sq.type === 'mcq_multi' || sq.type === 'mcq_justify') && sq.options && (
                      <div className="space-y-1 ps-4">
                        <div className="grid grid-cols-2 gap-1.5 text-xs leading-snug">
                          {sq.options.map((so, soIdx) => (
                            <div key={so.id} className="flex items-baseline gap-1.5 leading-snug min-w-0">
                              <strong className="shrink-0 leading-snug">({getOptionLabel(soIdx, qLang)})</strong>
                              <SafeRichContent html={so.textHtml} dir={qDir} className="uniform-option-text leading-snug min-w-0" />
                            </div>
                          ))}
                        </div>
                        {sq.type === 'mcq_justify' && (
                          <div className="text-xs text-slate-600 border-b border-dotted border-slate-400 pb-0.5">
                            {qLang === 'ar' ? 'التعليل:' : 'Justification:'}
                          </div>
                        )}
                      </div>
                    )}
                    {(sq.type === 'true_false' || sq.type === 'true_false_justify') && (
                      <div className="ps-4 text-xs text-slate-700">
                        {qLang === 'ar' ? '(   ) صح      (   ) خطأ' : '(   ) True      (   ) False'}
                      </div>
                    )}
                    {sq.type === 'matching' && sq.matchingPairs && sq.matchingPairs.length > 0 && (
                      <div className="ps-4 grid grid-cols-2 gap-2 text-xs border border-slate-300 p-1.5 rounded">
                        <div className="space-y-0.5">
                          {sq.matchingPairs.map((mp, mIdx) => (
                            <div key={mp.id}>{mIdx + 1}. {mp.promptHtml.replace(/<[^>]+>/g, '')}</div>
                          ))}
                        </div>
                        <div className="space-y-0.5">
                          {sq.matchingPairs.map((mp, mIdx) => (
                            <div key={mp.id}>({getOptionLabel(mIdx, qLang)}) {mp.matchHtml.replace(/<[^>]+>/g, '')}</div>
                          ))}
                        </div>
                      </div>
                    )}
                    {sq.type === 'ordering' && sq.orderingItems && sq.orderingItems.length > 0 && (
                      <div className="ps-4 flex flex-wrap gap-1.5 text-xs">
                        {sq.orderingItems.map((it, oIdx) => (
                          <span key={oIdx} className="border border-slate-300 px-1.5 py-0.5 rounded">{it}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {answerSpaceLines > 0 && (
              <div className="space-y-4 pt-2 ps-6">
                {Array.from({ length: answerSpaceLines }).map((_, lineIdx) => (
                  <div key={lineIdx} className="border-b border-dashed border-slate-400 h-3" />
                ))}
              </div>
            )}

            {drawingBoxHeightMm > 0 ? (
              <div
                style={{ height: `${Math.min(180, drawingBoxHeightMm * 2.2)}px` }}
                className="border border-dashed border-slate-400 rounded flex items-center justify-center text-xs text-slate-400 ms-6"
              >
                {qLang === 'ar' ? `مساحة الرسم / البرهان (${drawingBoxHeightMm} مم)` : `Diagram / Proof Box (${drawingBoxHeightMm} mm)`}
              </div>
            ) : type === 'graph_plot' ? (
              <div
                className="ms-6 border border-slate-500 h-24 relative rounded-xs"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <span className="absolute top-1 end-2 text-xs text-slate-500 bg-white/85 px-1.5 rounded">
                  {qLang === 'ar' ? 'شبكة الرسم البياني' : 'Graph Plot Grid'}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Smart Paste Modal */}
      {pasteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {isAr ? 'استخلاص سؤال اختيار من متعدد باللصق الذكي' : 'Smart Paste-to-MCQ Splitter'}
              </h2>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? 'الصق نص السؤال واختياراته من Word أو أي ملف؛ ضع نجمة (*) بجانب الاختيار الصحيح أو اكتب في آخر سطر (الإجابة: ب) وسيتم تفكيكه فوراً.'
                : 'Paste raw stem + options prefixed with A), B), 1), or أ), ب). Add * next to the right choice or end with "Answer: B".'}
            </p>
            <textarea
              dir={qDir}
              rows={7}
              value={rawPasteText}
              onChange={(e) => setRawPasteText(e.target.value)}
              placeholder={
                qLang === 'en'
                  ? 'What is the sum of angles around a point?\nA) 180°\nB) 360° *\nC) 90°\nD) 270°'
                  : 'مجموع قياسات الزوايا المتجمعة حول نقطة واحدة يساوي:\nأ) 180 درجة\nب) 360 درجة *\nج) 90 درجة\nد) 270 درجة'
              }
              className="w-full p-3 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleApplySmartPaste}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isAr ? 'تفكيك وإدراج في المحرر' : 'Extract into Editor'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 1: Destination & Strict Question Bank Binding */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
              1
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                {isAr ? 'الوجهة وحفظ السؤال (المجلد أو بنك الأسئلة)' : 'Destination & Question Bank Binding'}
              </h2>
              <p className="text-xs text-slate-500">
                {exam
                  ? isAr
                    ? 'حدد القسم داخل الامتحان، ويمكنك أيضاً ربط نسخة من السؤال بأحد بنوك الأسئلة.'
                    : 'Choose the exam section and optionally archive a linked copy in a Question Bank.'
                  : isAr
                  ? 'كل سؤال خارج الامتحانات يجب ربطه ببنك أسئلة منظم لسهولة البحث والتوليد.'
                  : 'Questions authored outside an exam must belong to an organized Question Bank.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setQuickBankOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            <span>{isAr ? 'إنشاء بنك أسئلة جديد' : 'Quick Create Bank'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exam && exam.sections.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'القسم داخل مجلد الامتحان' : 'Exam Section'}
              </label>
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {exam.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={`space-y-1.5 ${!exam || exam.sections.length === 0 ? 'md:col-span-2' : ''}`}>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Database className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>
                {exam
                  ? isAr
                    ? 'نسخ في بنك الأسئلة (اختياري)'
                    : 'Also Link to Question Bank (Optional)'
                  : isAr
                  ? 'بنك الأسئلة المستهدف (إلزامي)'
                  : 'Target Question Bank (Required)'}
              </span>
            </label>
            <select
              value={bankId}
              onChange={(e) => {
                const nextId = e.target.value;
                setBankId(nextId);
                const found = localBanks.find((b) => b.id === nextId);
                if (found) {
                  if (!subject && found.subject) setSubject(found.subject);
                  if (!gradeLevel && found.gradeLevel) setGradeLevel(found.gradeLevel);
                  if (!exam && !initialQuestion) {
                    handleQLangChange(found.language || prefs?.defaultExamLanguage || 'ar');
                  }
                }
              }}
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-slate-950 ${
                !exam && !initialQuestion?.examId && requireBank && !bankId
                  ? 'border-amber-500 ring-1 ring-amber-400/40'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <option value="">
                {exam || initialQuestion?.examId
                  ? isAr
                    ? 'داخل هذا الامتحان فقط (بدون ربط ببنك)'
                    : 'This Exam Only (No Bank Link)'
                  : requireBank
                  ? isAr
                    ? '— اختر بنك الأسئلة (إلزامي) أو أنشئ بنكاً جديداً —'
                    : '— Select a Question Bank (Required) —'
                  : isAr
                  ? 'الأرشيف العام'
                  : 'General Archive'}
              </option>
              {localBanks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} {b.subject ? `· ${b.subject}` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {quickBankOpen && (
          <div className="p-3.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
            <div className="flex-1 space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'اسم البنك الجديد *' : 'New Bank Name *'}
              </label>
              <input
                type="text"
                value={quickBankTitle}
                onChange={(e) => setQuickBankTitle(e.target.value)}
                placeholder={isAr ? 'مثال: بنك الفيزياء — الفصل الدراسي الأول' : 'e.g. Physics — Term 1 Bank'}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="sm:w-48 space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'المادة (اختياري)' : 'Subject (Optional)'}
              </label>
              <input
                type="text"
                value={quickBankSubject}
                onChange={(e) => setQuickBankSubject(e.target.value)}
                placeholder={isAr ? 'الفيزياء / الجبر...' : 'Physics / Algebra...'}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={creatingBank}
                onClick={handleQuickCreateBank}
                className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap"
              >
                {creatingBank ? '...' : isAr ? 'إنشاء واختيار' : 'Create & Select'}
              </button>
              <button
                type="button"
                onClick={() => setQuickBankOpen(false)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* STAGE 2: Question Type Picker with Live Search across all 45 types */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
              2
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                {isAr ? `نوع السؤال الورقي (${QUESTION_TYPES.length} نوعاً متاحاً)` : `Question Type (${QUESTION_TYPES.length} Formats)`}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr
                  ? 'اختر من الأزرار السريعة أو ابحث باسم أي نوع (مثل: تعليل، جدول، مصفوفات، برهان، قطعة)'
                  : 'Pick a quick format or search across all 45 paper question types'}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={qTypeSearch}
              onChange={(e) => setQTypeSearch(e.target.value)}
              placeholder={isAr ? 'ابحث في أنواع الأسئلة (45 نوعاً)...' : 'Search 45 question types...'}
              className="w-full ps-8 pe-8 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            {qTypeSearch && (
              <button
                type="button"
                onClick={() => setQTypeSearch('')}
                className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { val: 'mcq_single' as const, ar: 'اختر من متعدد', en: 'Multiple Choice' },
              { val: 'mcq_justify' as const, ar: 'اختر مع التعليل', en: 'MCQ + Justification' },
              { val: 'true_false' as const, ar: 'صح وخطأ', en: 'True / False' },
              { val: 'true_false_justify' as const, ar: 'صح/خطأ مع التعليل', en: 'T/F + Justification' },
              { val: 'fill_blank' as const, ar: 'أكمل الفراغ', en: 'Fill in Blank' },
              { val: 'regular_table' as const, ar: 'جدول بيانات عادي', en: 'Regular Table' },
              { val: 'table_completion' as const, ar: 'جدول بيانات تفاعلي', en: 'Table Completion' },
              { val: 'comparison' as const, ar: 'مقارنة في جدول', en: 'Table Comparison' },
              { val: 'short_essay' as const, ar: 'مقالي قصير', en: 'Short Essay' },
              { val: 'long_essay' as const, ar: 'مقالي مطوّل', en: 'Long Essay' },
              { val: 'cause_effect' as const, ar: 'علل / بم تفسر', en: 'Cause & Effect' },
              { val: 'matching' as const, ar: 'توصيل عمودين', en: 'Matching' },
              { val: 'reading_passage' as const, ar: 'قطعة فهم بأسئلة فرعية', en: 'Passage + Sub-Q' },
              { val: 'mathematics' as const, ar: 'مسألة رياضية / فيزيائية', en: 'Math / Physics Problem' },
              { val: 'image_based' as const, ar: 'سؤال مصوّر', en: 'Image-Based Question' },
            ]
          ).map((qt) => (
            <button
              key={qt.val}
              type="button"
              onClick={() => setType(qt.val)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                type === qt.val
                  ? 'bg-blue-700 border-blue-700 text-white'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
              }`}
            >
              {isAr ? qt.ar : qt.en}
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {isAr
                ? `جميع الأنواع المطابقة (${filteredQuestionTypes.length})`
                : `Matching Formats (${filteredQuestionTypes.length})`}
            </span>
            <div className="flex flex-wrap gap-1">
              {[
                { id: 'all' as const, ar: `الكل (${QUESTION_TYPES.length})`, en: `All (${QUESTION_TYPES.length})` },
                { id: 'objective' as const, ar: 'موضوعي', en: 'Objective' },
                { id: 'structured' as const, ar: 'مركّب', en: 'Structured' },
                { id: 'subjective' as const, ar: 'مقالي وعلمي', en: 'Subjective' },
                { id: 'bloom' as const, ar: 'بلوم', en: 'Bloom' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTypeCategoryFilter(cat.id)}
                  className={`px-2 py-0.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                    typeCategoryFilter === cat.id
                      ? 'bg-slate-900 dark:bg-blue-700 border-slate-900 dark:border-blue-700 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? cat.ar : cat.en}
                </button>
              ))}
            </div>
          </div>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as QuestionType)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            {filteredQuestionTypes.map((qt) => (
              <option key={qt.value} value={qt.value}>
                {isAr ? qt.labelAr : qt.labelEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* STAGE 3: Marks, Difficulty, Bloom & Language */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
            3
          </span>
          <h2 className="text-sm font-bold text-slate-950 dark:text-white">
            {isAr ? 'الدرجة والمستوى الأكاديمي ولغة السؤال' : 'Marks, Difficulty, Bloom & Language'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">{isAr ? 'الدرجة' : 'Marks'}</label>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">{isAr ? 'الصعوبة' : 'Difficulty'}</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((d) => (
                <option key={d} value={d}>
                  {isAr ? DIFFICULTY_LABELS[d].ar : DIFFICULTY_LABELS[d].en}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">{isAr ? 'مستوى بلوم' : 'Bloom Level'}</label>
            <select
              value={bloomLevel}
              onChange={(e) => setBloomLevel(e.target.value as BloomLevel)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {(Object.keys(BLOOM_LABELS) as BloomLevel[]).map((b) => (
                <option key={b} value={b}>
                  {isAr ? BLOOM_LABELS[b].ar : BLOOM_LABELS[b].en}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">{isAr ? 'لغة السؤال واتجاهه' : 'Question Language'}</label>
            <select
              value={qLang}
              onChange={(e) => handleQLangChange(e.target.value === 'en' ? 'en' : 'ar')}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="ar">{isAr ? 'العربية (RTL)' : 'Arabic (RTL)'}</option>
              <option value="en">{isAr ? 'الإنجليزية (LTR)' : 'English (LTR)'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* STAGE 4: Rich Stem Editor + Stem Image */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
              4
            </span>
            <h2 className="text-base font-bold">
              {isParentPassage
                ? isAr ? 'نص القطعة / دراسة الحالة الأساسية' : 'Passage / Case Study Prompt'
                : isAr ? 'رأس السؤال (النص، المعادلات، والصورة المرفقة)' : 'Question Stem (Text, Equations & Device Image)'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center p-0.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold"
              title={isAr ? 'اتجاه كتابة هذا السؤال (يمكن تغييره لهذا السؤال فقط)' : 'Per-question writing direction override'}
            >
              <button
                type="button"
                onClick={() => handleQLangChange('ar')}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  qLang === 'ar'
                    ? 'bg-slate-900 dark:bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {isAr ? 'عربي (RTL)' : 'Arabic RTL'}
              </button>
              <button
                type="button"
                onClick={() => handleQLangChange('en')}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  qLang === 'en'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                English (LTR)
              </button>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-950/60 transition-colors whitespace-nowrap shrink-0">
              <ImagePlus className="w-4 h-4" />
              <span>{isAr ? 'رفع صورة للسؤال من الجهاز' : 'Upload Image from Device'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleStemImageUpload} />
            </label>
          </div>
        </div>

        <RichTextEditor
          dir={qDir}
          value={stemHtml}
          onChange={setStemHtml}
          placeholder={qLang === 'en' ? 'Write question stem here...' : 'اكتب رأس السؤال هنا مع التنسيق أو المعادلات الرياضية...'}
        />

        {attachedGeometryScene && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
              <div className="bg-white rounded border border-slate-200 p-1.5 shrink-0">
                <GeometrySvgRenderer scene={attachedGeometryScene} className="h-28 w-auto" />
              </div>
              <div className="space-y-2 text-xs flex-1 min-w-0">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'شكل هندسي مرفق من مكتبة الهندسة المستوية' : 'Attached Plane Geometry Figure'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 me-1">
                    {isAr ? 'الموضع:' : 'Placement:'}
                  </span>
                  {(
                    [
                      { id: 'right', ar: 'يمين النص', en: 'Right' },
                      { id: 'left', ar: 'يسار النص', en: 'Left' },
                      { id: 'center', ar: 'توسيط', en: 'Center' },
                      { id: 'below', ar: 'أسفل النص', en: 'Below' },
                    ] as const
                  ).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setGeometryPlacement(pl.id)}
                      className={`px-2.5 py-1 rounded-md border font-semibold whitespace-nowrap ${
                        geometryPlacement === pl.id
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? pl.ar : pl.en}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {isAr ? 'المقياس بالورقة:' : 'Scale:'}
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={geometryScalePct}
                    onChange={(e) => setGeometryScalePct(Number(e.target.value))}
                    className="w-32 accent-blue-700"
                  />
                  <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                    {geometryScalePct}%
                  </span>
                  {[30, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setGeometryScalePct(pct)}
                      className={`px-1.5 py-0.5 rounded border text-xs font-bold tabular-nums ${
                        geometryScalePct === pct
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedGeometryScene(undefined);
                setAttachedShapeId(undefined);
              }}
              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline whitespace-nowrap shrink-0 self-start lg:self-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'فصل الشكل الهندسي' : 'Detach Figure'}</span>
            </button>
          </div>
        )}

        {attachedPhysicsScene && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
              <div className="bg-white rounded border border-slate-200 p-1.5 shrink-0">
                <PhysicsSvgRenderer scene={attachedPhysicsScene} className="h-28 w-auto" />
              </div>
              <div className="space-y-2 text-xs flex-1 min-w-0">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'مخطط فيزيائي/كهربائي مرفق من المختبر' : 'Attached Physics & Circuits Schematic'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 me-1">
                    {isAr ? 'الموضع:' : 'Placement:'}
                  </span>
                  {(
                    [
                      { id: 'right', ar: 'يمين النص', en: 'Right' },
                      { id: 'left', ar: 'يسار النص', en: 'Left' },
                      { id: 'center', ar: 'توسيط', en: 'Center' },
                      { id: 'below', ar: 'أسفل النص', en: 'Below' },
                    ] as const
                  ).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setPhysicsPlacement(pl.id)}
                      className={`px-2.5 py-1 rounded-md border font-semibold whitespace-nowrap ${
                        physicsPlacement === pl.id
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? pl.ar : pl.en}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {isAr ? 'المقياس بالورقة:' : 'Scale:'}
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={physicsScalePct}
                    onChange={(e) => setPhysicsScalePct(Number(e.target.value))}
                    className="w-32 accent-blue-700"
                  />
                  <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                    {physicsScalePct}%
                  </span>
                  {[30, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setPhysicsScalePct(pct)}
                      className={`px-1.5 py-0.5 rounded border text-xs font-bold tabular-nums ${
                        physicsScalePct === pct
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedPhysicsScene(undefined);
                setAttachedPhysicsShapeId(undefined);
              }}
              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline whitespace-nowrap shrink-0 self-start lg:self-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'فصل المخطط الفيزيائي' : 'Detach Schematic'}</span>
            </button>
          </div>
        )}

        {attachedChemistryScene && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
              <div className="bg-white rounded border border-slate-200 p-1.5 shrink-0">
                <ChemistrySvgRenderer scene={attachedChemistryScene} className="h-28 w-auto" />
              </div>
              <div className="space-y-2 text-xs flex-1 min-w-0">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'بنية كيميائية / مخطط تفاعل مرفق من المختبر' : 'Attached Chemistry Structure / Reaction'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 me-1">
                    {isAr ? 'الموضع:' : 'Placement:'}
                  </span>
                  {(
                    [
                      { id: 'right', ar: 'يمين النص', en: 'Right' },
                      { id: 'left', ar: 'يسار النص', en: 'Left' },
                      { id: 'center', ar: 'توسيط', en: 'Center' },
                      { id: 'below', ar: 'أسفل النص', en: 'Below' },
                    ] as const
                  ).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setChemistryPlacement(pl.id)}
                      className={`px-2.5 py-1 rounded-md border font-semibold whitespace-nowrap ${
                        chemistryPlacement === pl.id
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? pl.ar : pl.en}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {isAr ? 'المقياس بالورقة:' : 'Scale:'}
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={chemistryScalePct}
                    onChange={(e) => setChemistryScalePct(Number(e.target.value))}
                    className="w-32 accent-blue-700"
                  />
                  <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                    {chemistryScalePct}%
                  </span>
                  {[30, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setChemistryScalePct(pct)}
                      className={`px-1.5 py-0.5 rounded border text-xs font-bold tabular-nums ${
                        chemistryScalePct === pct
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedChemistryScene(undefined);
                setAttachedChemistryShapeId(undefined);
              }}
              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline whitespace-nowrap shrink-0 self-start lg:self-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'فصل البنية الكيميائية' : 'Detach Structure'}</span>
            </button>
          </div>
        )}

        {attachedAlgebraScene && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
              <div className="bg-white rounded border border-slate-200 p-1.5 shrink-0">
                <AlgebraSvgRenderer scene={attachedAlgebraScene} className="h-28 w-auto" />
              </div>
              <div className="space-y-2 text-xs flex-1 min-w-0">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'رسم بياني / مخطط جبر وتفاضل مرفق من المختبر' : 'Attached Algebra / Calculus Diagram'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 me-1">
                    {isAr ? 'الموضع:' : 'Placement:'}
                  </span>
                  {(
                    [
                      { id: 'right', ar: 'يمين النص', en: 'Right' },
                      { id: 'left', ar: 'يسار النص', en: 'Left' },
                      { id: 'center', ar: 'توسيط', en: 'Center' },
                      { id: 'below', ar: 'أسفل النص', en: 'Below' },
                    ] as const
                  ).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setAlgebraPlacement(pl.id)}
                      className={`px-2.5 py-1 rounded-md border font-semibold whitespace-nowrap ${
                        algebraPlacement === pl.id
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? pl.ar : pl.en}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {isAr ? 'المقياس بالورقة:' : 'Scale:'}
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={algebraScalePct}
                    onChange={(e) => setAlgebraScalePct(Number(e.target.value))}
                    className="w-32 accent-blue-700"
                  />
                  <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                    {algebraScalePct}%
                  </span>
                  {[30, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setAlgebraScalePct(pct)}
                      className={`px-1.5 py-0.5 rounded border text-xs font-bold tabular-nums ${
                        algebraScalePct === pct
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedAlgebraScene(undefined);
                setAttachedAlgebraShapeId(undefined);
              }}
              className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline whitespace-nowrap shrink-0 self-start lg:self-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'فصل الرسم الرياضي' : 'Detach Graph'}</span>
            </button>
          </div>
        )}

        {imageUrl && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/70">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
              <div className="bg-white rounded-lg border border-slate-200 p-1.5 shrink-0 max-w-[200px]">
                <img
                  src={imageUrl}
                  alt="Stem visual"
                  referrerPolicy="no-referrer"
                  style={{ width: `${Math.max(40, Math.round(imageScalePct * 1.8))}px`, maxWidth: '100%', height: 'auto' }}
                  className="max-h-36 rounded object-contain"
                />
              </div>
              <div className="space-y-2.5 flex-1 min-w-0 text-xs">
                <div className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تخصيص موضع ومقياس صورة السؤال (A4 و Word):' : 'Image Placement & Scale (A4 & Word):'}
                </div>

                {/* Placement selector */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 me-1">
                    {isAr ? 'الموضع:' : 'Placement:'}
                  </span>
                  {(
                    [
                      { id: 'right', ar: 'يمين النص', en: 'Right' },
                      { id: 'left', ar: 'يسار النص', en: 'Left' },
                      { id: 'center', ar: 'توسيط', en: 'Center' },
                      { id: 'below', ar: 'أسفل النص', en: 'Below' },
                    ] as const
                  ).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setImagePlacement(pl.id)}
                      className={`px-2.5 py-1 rounded-md border font-semibold whitespace-nowrap ${
                        imagePlacement === pl.id
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
                      }`}
                    >
                      {isAr ? pl.ar : pl.en}
                    </button>
                  ))}
                </div>

                {/* Fine scale slider + percentage presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {isAr ? 'الحجم المرن:' : 'Scale:'}
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={5}
                    value={imageScalePct}
                    onChange={(e) => setImageScalePct(Number(e.target.value))}
                    className="w-36 accent-blue-700"
                  />
                  <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                    {imageScalePct}%
                  </span>
                  {[25, 45, 60, 85, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setImageScalePct(pct)}
                      className={`px-2 py-0.5 rounded border text-xs font-bold tabular-nums ${
                        imageScalePct === pct
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>

                {/* Preset labels */}
                <div className="flex flex-wrap gap-1.5">
                  {(['large', 'medium', 'compact', 'tiny'] as QuestionImageSize[]).map((sz) => {
                    const spec = IMAGE_SIZE_SPECS[sz];
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setStemImageSize(sz);
                          setImageScalePct(resolveMediaScalePct(undefined, sz));
                        }}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          stemImageSize === sz
                            ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-600 text-blue-700 dark:text-blue-300'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500'
                        }`}
                      >
                        {isAr ? spec.labelAr : spec.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setImageUrl('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg self-start lg:self-center whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'حذف الصورة' : 'Remove Image'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Type-Specific Interactive Builders */}
      {isTableQuestion && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-blue-200 dark:border-blue-900/70 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
                <Table2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white">
                  {isAr ? 'مصمم أسئلة الجداول التفاعلي (السؤال + نموذج الإجابة)' : 'Interactive Table Question Builder (Stem & Model Key)'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isAr
                    ? 'اختر عدد الصفوف والأعمدة، الإطار واللون، وحدد أي خانة كفراغ للطالب ليتم توليد ورقة الأسئلة وكتيب الإجابة المعبّأ تلقائياً.'
                    : 'Configure rows, columns, frame style, colors, and mark student blank cells to generate both question and model answer tables.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTblCells((prev) =>
                    prev.map((row) =>
                      row.map((cell) => ({
                        ...cell,
                        isBlank: false,
                        text: cell.text || cell.answerText || '',
                      }))
                    )
                  );
                  notify(isAr ? 'تم تحويل الجدول إلى جدول بيانات ممتلئ (عادي)' : 'All cells converted to filled data cells', 'success');
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {isAr ? 'إلغاء كل الفراغات (جدول عادي)' : 'Fill All Cells (Regular)'}
              </button>
              <button
                type="button"
                onClick={applyTableToStem}
                className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                {isAr ? 'إدراج الجدول في رأس السؤال' : 'Insert Table into Stem'}
              </button>
              <button
                type="button"
                onClick={applyTableToAnswer}
                className="px-3.5 py-2 text-xs font-bold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 whitespace-nowrap"
              >
                {isAr ? 'توليد جدول الإجابة النموذجية المعبّأ' : 'Generate Filled Model Answer Table'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="md:col-span-5 space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'عنوان / نص رأس الجدول:' : 'Table Question Prompt:'}
              </label>
              <input
                type="text"
                dir={qDir}
                value={tablePrompt}
                onChange={(e) => setTablePrompt(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                placeholder={qLang === 'en' ? 'Complete the table below:' : 'أكمل الجدول التالي بما يناسبه:'}
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">{isAr ? 'الصفوف' : 'Rows'}</label>
              <input
                type="number"
                min={2}
                max={8}
                value={tblRows}
                onChange={(e) => resizeTblGrid(Number(e.target.value) || 2, tblCols)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">{isAr ? 'الأعمدة' : 'Cols'}</label>
              <input
                type="number"
                min={2}
                max={6}
                value={tblCols}
                onChange={(e) => resizeTblGrid(tblRows, Number(e.target.value) || 2)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">{isAr ? 'نمط إطار الجدول' : 'Frame Style'}</label>
              <select
                value={tblBorderPreset}
                onChange={(e) => setTblBorderPreset(e.target.value as typeof tblBorderPreset)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="full_grid">{isAr ? 'شبكة كاملة (كلاسيكي)' : 'Full Grid'}</option>
                <option value="outer_only">{isAr ? 'إطار خارجي فقط' : 'Outer Frame Only'}</option>
                <option value="dashed">{isAr ? 'إطار وحدود متقطعة' : 'Dashed Grid'}</option>
                <option value="horizontal_minimal">{isAr ? 'خطوط أفقية أكاديمية' : 'Horizontal Minimal'}</option>
                <option value="striped">{isAr ? 'صفوف متبادلة التظليل' : 'Zebra Striped'}</option>
              </select>
            </div>

            <div className="md:col-span-12 flex flex-wrap items-center gap-4 pt-1 border-t border-slate-200 dark:border-slate-800">
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={tblHasHeader}
                  onChange={(e) => setTblHasHeader(e.target.checked)}
                  className="w-4 h-4 accent-blue-700"
                />
                <span>{isAr ? 'صف ترويسة أول مميز' : 'Styled Header Row'}</span>
              </label>

              <label className="inline-flex items-center gap-1.5 font-semibold">
                <span>{isAr ? 'لون الإطار:' : 'Border:'}</span>
                <input
                  type="color"
                  value={tblBorderColor}
                  onChange={(e) => setTblBorderColor(e.target.value)}
                  className="w-7 h-6 rounded border border-slate-300 cursor-pointer"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 font-semibold">
                <span>{isAr ? 'تظليل الرأس:' : 'Header Bg:'}</span>
                <input
                  type="color"
                  value={tblHeaderBg}
                  onChange={(e) => setTblHeaderBg(e.target.value)}
                  className="w-7 h-6 rounded border border-slate-300 cursor-pointer"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 font-semibold">
                <span>{isAr ? 'خط الرأس:' : 'Header Text:'}</span>
                <input
                  type="color"
                  value={tblHeaderFg}
                  onChange={(e) => setTblHeaderFg(e.target.value)}
                  className="w-7 h-6 rounded border border-slate-300 cursor-pointer"
                />
              </label>

              {tblSelectedCell && tblCells[tblSelectedCell.r]?.[tblSelectedCell.c] && (
                <div className="flex flex-wrap items-center gap-2 ms-auto bg-white dark:bg-slate-900 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    {isAr
                      ? `الخلية (${tblSelectedCell.r + 1},${tblSelectedCell.c + 1}):`
                      : `Cell (${tblSelectedCell.r + 1},${tblSelectedCell.c + 1}):`}
                  </span>
                  {['', '#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#f1f5f9'].map((sw) => (
                    <button
                      key={sw || 'none'}
                      type="button"
                      onClick={() =>
                        setTblCells((prev) =>
                          prev.map((row, rI) =>
                            rI === tblSelectedCell.r
                              ? row.map((c, cI) => (cI === tblSelectedCell.c ? { ...c, bg: sw } : c))
                              : row
                          )
                        )
                      }
                      title={sw ? sw : isAr ? 'بدون خلفية' : 'No fill'}
                      className={`w-4 h-4 rounded-xs border ${
                        tblCells[tblSelectedCell.r][tblSelectedCell.c].bg === sw
                          ? 'ring-2 ring-blue-600 border-slate-900'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: sw || '#ffffff' }}
                    />
                  ))}
                  <input
                    type="color"
                    title={isAr ? 'لون خط الخلية' : 'Cell Text Color'}
                    value={tblCells[tblSelectedCell.r][tblSelectedCell.c].fg || '#0f172a'}
                    onChange={(e) =>
                      setTblCells((prev) =>
                        prev.map((row, rI) =>
                          rI === tblSelectedCell.r
                            ? row.map((c, cI) => (cI === tblSelectedCell.c ? { ...c, fg: e.target.value } : c))
                            : row
                        )
                      )
                    }
                    className="w-6 h-5 rounded border border-slate-300 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Interactive Cell Editor Grid */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-slate-950">
            <table
              className="w-full border-collapse text-xs"
              style={{
                border:
                  tblBorderPreset === 'dashed'
                    ? `1.5px dashed ${tblBorderColor}`
                    : tblBorderPreset === 'horizontal_minimal'
                    ? 'none'
                    : `1.5px solid ${tblBorderColor}`,
                borderTop: tblBorderPreset === 'horizontal_minimal' ? `2px solid ${tblBorderColor}` : undefined,
                borderBottom: tblBorderPreset === 'horizontal_minimal' ? `2px solid ${tblBorderColor}` : undefined,
              }}
            >
              <tbody>
                {tblCells.slice(0, tblRows).map((row, rIdx) => {
                  const isHdr = tblHasHeader && rIdx === 0;
                  return (
                    <tr key={rIdx}>
                      {row.slice(0, tblCols).map((cell, cIdx) => {
                        const isSelected = tblSelectedCell?.r === rIdx && tblSelectedCell?.c === cIdx;
                        const defaultStriped =
                          tblBorderPreset === 'striped' && !isHdr && rIdx % 2 === 1 ? '#f8fafc' : '';
                        const bg = cell.bg || (isHdr ? tblHeaderBg : defaultStriped || '#ffffff');
                        const fg = cell.fg || (isHdr ? tblHeaderFg : '#0f172a');
                        const cellBorder =
                          tblBorderPreset === 'outer_only'
                            ? isHdr
                              ? `1.5px solid ${tblBorderColor}`
                              : 'none'
                            : tblBorderPreset === 'horizontal_minimal'
                            ? 'none'
                            : tblBorderPreset === 'dashed'
                            ? `1px dashed ${tblBorderColor}`
                            : `1px solid ${tblBorderColor}`;
                        return (
                          <td
                            key={cIdx}
                            onClick={() => setTblSelectedCell({ r: rIdx, c: cIdx })}
                            style={{
                              backgroundColor: bg,
                              color: fg,
                              border: tblBorderPreset === 'outer_only' || tblBorderPreset === 'horizontal_minimal' ? 'none' : cellBorder,
                              borderBottom:
                                tblBorderPreset === 'outer_only' && isHdr
                                  ? `1.5px solid ${tblBorderColor}`
                                  : tblBorderPreset === 'horizontal_minimal'
                                  ? `${isHdr ? '1.5px' : '1px'} solid ${tblBorderColor}`
                                  : undefined,
                            }}
                            className={`p-2 align-top transition-shadow ${
                              isSelected ? 'ring-2 ring-inset ring-blue-600' : ''
                            }`}
                          >
                            <div className="space-y-1.5">
                              {!isHdr && (
                                <label className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer select-none px-1.5 py-0.5 rounded bg-white/80 text-slate-700 border border-slate-300">
                                  <CheckSquare
                                    className={`w-3 h-3 ${cell.isBlank ? 'text-amber-600' : 'text-slate-400'}`}
                                  />
                                  <input
                                    type="checkbox"
                                    checked={cell.isBlank}
                                    onChange={(e) =>
                                      setTblCells((prev) =>
                                        prev.map((rw, rI) =>
                                          rI === rIdx
                                            ? rw.map((cl, cI) =>
                                                cI === cIdx ? { ...cl, isBlank: e.target.checked } : cl
                                              )
                                            : rw
                                        )
                                      )
                                    }
                                    className="hidden"
                                  />
                                  <span>{isAr ? (cell.isBlank ? 'فراغ للطالب' : 'تحديد كفراغ') : cell.isBlank ? 'Student Blank' : 'Mark Blank'}</span>
                                </label>
                              )}

                              {cell.isBlank && !isHdr ? (
                                <div className="space-y-1">
                                  <div className="px-2 py-1 rounded bg-amber-50 border border-amber-300 text-amber-900 font-mono text-center text-xs">
                                    {cell.text.trim() || '................'}
                                  </div>
                                  <input
                                    type="text"
                                    dir={qDir}
                                    value={cell.answerText}
                                    onChange={(e) =>
                                      setTblCells((prev) =>
                                        prev.map((rw, rI) =>
                                          rI === rIdx
                                            ? rw.map((cl, cI) =>
                                                cI === cIdx ? { ...cl, answerText: e.target.value } : cl
                                              )
                                            : rw
                                        )
                                      )
                                    }
                                    placeholder={qLang === 'en' ? 'Model answer for cell...' : 'الإجابة النموذجية للخانة...'}
                                    className="w-full px-2 py-1 text-xs rounded border border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold placeholder:text-emerald-600/60"
                                  />
                                </div>
                              ) : (
                                <input
                                  type="text"
                                  dir={qDir}
                                  value={cell.text}
                                  onChange={(e) =>
                                    setTblCells((prev) =>
                                      prev.map((rw, rI) =>
                                        rI === rIdx
                                          ? rw.map((cl, cI) =>
                                              cI === cIdx ? { ...cl, text: e.target.value } : cl
                                            )
                                          : rw
                                      )
                                    )
                                  }
                                  placeholder={
                                    isHdr
                                      ? qLang === 'en' ? `Header ${cIdx + 1}` : `عنوان ${cIdx + 1}`
                                      : qLang === 'en' ? 'Cell value...' : 'محتوى الخلية...'
                                  }
                                  style={{ color: fg }}
                                  className={`w-full px-2 py-1 text-xs rounded border border-slate-300/80 bg-white/75 text-center ${
                                    isHdr ? 'font-bold' : ''
                                  }`}
                                />
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isMcq && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                5
              </span>
              <div>
                <h2 className="text-base font-bold">
                  {isAr ? 'الاختيارات (حدّد الإجابة الصحيحة بوضوح)' : 'Answer Options (Mark the Correct Choice)'}
                </h2>
                <p className="text-xs text-slate-500">
                  {type === 'mcq_justify'
                    ? isAr
                      ? 'سيتم طباعة سطر مخصص للتعليل أسفل الاختيارات في الورقة الرسمية، مع مزامنة نموذج الإجابة تلقائياً.'
                      : 'A dedicated justification line will print below options on A4, and model answer syncs automatically.'
                    : autoSyncModelAnswer
                    ? isAr
                      ? 'عند النقر على الاختيار الصحيح يُحدّث نموذج الإجابة تلقائياً في الأسفل.'
                      : 'Marking the correct option automatically updates the Model Answer below.'
                    : isAr
                    ? 'يدعم إضافة صور وتنسيقات مستقلة لكل اختيار.'
                    : 'Supports per-option text formatting and attached images.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setOptions((prev) => [...prev, { id: makeId('opt'), textHtml: '', isCorrect: false }])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة اختيار' : 'Add Option'}</span>
            </button>
          </div>

          {/* Quick status indicator above options; main Yes/No decision box sits directly after options */}

          {!hasMcqChoiceMarked && (
            <div className="px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-xs font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {isAr
                  ? 'لم يتم تحديد الإجابة الصحيحة بعد — انقر على الدائرة/المربع أمام الاختيار الصحيح.'
                  : 'No correct option marked yet — select the right choice below.'}
              </span>
            </div>
          )}

          <div className="space-y-4">
            {options.map((opt, idx) => (
              <div
                key={opt.id}
                className={`p-4 rounded-lg border space-y-3 transition-colors ${
                  opt.isCorrect
                    ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
                    <input
                      type={type === 'mcq_multi' ? 'checkbox' : 'radio'}
                      name="correctOption"
                      checked={opt.isCorrect}
                      onChange={() => {
                        const updated =
                          type === 'mcq_multi'
                            ? options.map((o) => (o.id === opt.id ? { ...o, isCorrect: !o.isCorrect } : o))
                            : options.map((o) => ({ ...o, isCorrect: o.id === opt.id }));
                        setOptions(updated);
                        syncModelAnswerFromMcq(updated, type);
                      }}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>
                      {isAr
                        ? `الاختيار (${getOptionLabel(idx, qLang)}) ${opt.isCorrect ? '— الإجابة الصحيحة' : ''}`
                        : `Option (${getOptionLabel(idx, qLang)}) ${opt.isCorrect ? '— Correct Key' : ''}`}
                    </span>
                  </label>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'صورة للاختيار' : 'Option Image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleOptionImageUpload(opt.id, e)}
                      />
                    </label>
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = options.filter((o) => o.id !== opt.id);
                          setOptions(updated);
                          if (opt.isCorrect) syncModelAnswerFromMcq(updated, type);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <RichTextEditor
                  compact
                  dir={qDir}
                  minHeightClass="min-h-[70px]"
                  value={opt.textHtml}
                  onChange={(html) => {
                    const updated = options.map((o) => (o.id === opt.id ? { ...o, textHtml: html } : o));
                    setOptions(updated);
                    if (opt.isCorrect && type !== 'mcq_justify') {
                      syncModelAnswerFromMcq(updated, type);
                    }
                  }}
                  placeholder={qLang === 'en' ? `Option (${getOptionLabel(idx, qLang)}) text...` : `نص الاختيار (${getOptionLabel(idx, qLang)})...`}
                />

                {opt.imageUrl && (() => {
                  const optSize = resolveQuestionImageSize(
                    opt.imageSize,
                    exam?.template.defaultOptionImageSize || prefs?.defaultOptionImageSize
                  );
                  const optPct = resolveMediaScalePct(opt.imageScalePct, opt.imageSize, optSize);
                  const optPlacement = opt.imagePlacement || 'below';
                  return (
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
                        <img
                          src={opt.imageUrl}
                          alt="Option visual"
                          referrerPolicy="no-referrer"
                          style={{ width: `${Math.max(36, Math.round(optPct * 1.15))}px`, maxWidth: '100%', height: 'auto' }}
                          className="max-h-24 rounded border border-slate-200 object-contain shrink-0"
                        />
                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 me-1">
                              {isAr ? 'الموضع:' : 'Place:'}
                            </span>
                            {(
                              [
                                { id: 'right', ar: 'يمين', en: 'Right' },
                                { id: 'left', ar: 'يسار', en: 'Left' },
                                { id: 'center', ar: 'وسط', en: 'Center' },
                                { id: 'below', ar: 'أسفل', en: 'Below' },
                              ] as const
                            ).map((pl) => (
                              <button
                                key={pl.id}
                                type="button"
                                onClick={() =>
                                  setOptions((prev) =>
                                    prev.map((o) => (o.id === opt.id ? { ...o, imagePlacement: pl.id } : o))
                                  )
                                }
                                className={`px-2 py-0.5 text-xs font-bold rounded border whitespace-nowrap ${
                                  optPlacement === pl.id
                                    ? 'bg-blue-700 border-blue-700 text-white'
                                    : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {isAr ? pl.ar : pl.en}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                              {isAr ? 'الحجم:' : 'Size:'}
                            </span>
                            <input
                              type="range"
                              min={15}
                              max={100}
                              step={5}
                              value={optPct}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setOptions((prev) =>
                                  prev.map((o) => (o.id === opt.id ? { ...o, imageScalePct: val } : o))
                                );
                              }}
                              className="w-28 accent-blue-700"
                            />
                            <span className="font-mono font-bold tabular-nums text-blue-700 dark:text-blue-300">
                              {optPct}%
                            </span>
                            {[25, 45, 70, 100].map((pct) => (
                              <button
                                key={pct}
                                type="button"
                                onClick={() =>
                                  setOptions((prev) =>
                                    prev.map((o) => (o.id === opt.id ? { ...o, imageScalePct: pct } : o))
                                  )
                                }
                                className={`px-1.5 py-0.5 rounded border text-xs font-bold tabular-nums ${
                                  optPct === pct
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {pct}%
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setOptions((prev) =>
                            prev.map((o) =>
                              o.id === opt.id
                                ? { ...o, imageUrl: undefined, imageSize: undefined, imageScalePct: undefined, imagePlacement: undefined }
                                : o
                            )
                          )
                        }
                        className="text-xs font-semibold text-red-600 hover:underline self-start lg:self-center shrink-0"
                      >
                        {isAr ? 'إزالة الصورة' : 'Remove'}
                      </button>
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>

          {/* Explicit Post-Options Shuffle Decision (Default: Keep Fixed Order) */}
          <div className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-950/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              {lockOptionOrder ? (
                <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Shuffle className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-bold text-slate-950 dark:text-white">
                  {pickDialect(
                    dialect,
                    'هل تريد ترتيب اختيارات هذا السؤال عشوائياً عند توليد النماذج المختلفة؟',
                    'هل عايز ترتب اختيارات السؤال ده ترتيب عشوائي في النماذج المختلفة؟',
                    'Shuffle this question’s options randomly across generated exam forms?'
                  )}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {lockOptionOrder
                    ? pickDialect(
                        dialect,
                        'الوضع الحالي: لا — يظل الترتيب كما هو (افتراضي). لن تتغير أماكن الاختيارات في أي نموذج.',
                        'الاختيار الحالي: لا — يظل الترتيب كما هو (افتراضي). لو سبتها بدون اختيار مش هتتبدل الاختيارات.',
                        'Selected: No — keep option order fixed (default). Option positions remain identical across all forms.'
                      )
                    : pickDialect(
                        dialect,
                        'الوضع الحالي: نعم — سيتم خلط الاختيارات عشوائياً في كل نموذج وإعادة ربط مفتاح الإجابة تلقائياً.',
                        'الاختيار الحالي: نعم — الاختيارات هتترتب عشوائياً في كل نموذج ومفتاح الإجابة هيتحدث تلقائي.',
                        'Selected: Yes — options will shuffle randomly per form with automatic answer-key remapping.'
                      )}
                </div>
              </div>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shrink-0 self-start lg:self-center">
              <button
                type="button"
                onClick={() => setLockOptionOrder(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-bold transition-colors whitespace-nowrap ${
                  lockOptionOrder
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'لا — يظل الترتيب كما هو (افتراضي)', 'لا — يظل كما هو (افتراضي)', 'No — Keep Fixed (Default)')}</span>
              </button>
              <button
                type="button"
                onClick={() => setLockOptionOrder(false)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-bold transition-colors whitespace-nowrap ${
                  !lockOptionOrder
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'نعم — رتّب الاختيارات عشوائياً', 'نعم — ترتيب عشوائي', 'Yes — Shuffle Randomly')}</span>
              </button>
            </div>
          </div>

          {!lockOptionOrder && hasFixedOrderChoicePhrase(options) && (
            <div className="px-3.5 py-2.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <span>
                  {pickDialect(
                    dialect,
                    'تنبيه ذكي: يبدو أن أحد الاختيارات يعتمد على موضعه مثل («جميع ما سبق» أو «كلا من...»). يُنصح باختيار «لا» لتثبيت ترتيب الاختيارات.',
                    'تنبيه ذكي: فيه اختيار زي («جميع ما سبق» أو «كلا من...») ماينفعش يتلخبط مكانه. يفضل تختار «لا» عشان الترتيب يفضل ثابت.',
                    'Smart Hint: An option like "All of the above" or "Both A & B" was detected. Keeping option order fixed ("No") is recommended.'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLockOptionOrder(true)}
                className="px-3 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap"
              >
                {pickDialect(dialect, 'تثبيت الترتيب الآن (لا)', 'ثبّت الترتيب دلوقتي (لا)', 'Keep Fixed (No)')}
              </button>
            </div>
          )}
        </div>
      )}

      {(type === 'true_false' || type === 'true_false_justify') && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
              5
            </span>
            <h2 className="text-base font-bold">{isAr ? 'الإجابة الصحيحة' : 'Correct Answer'}</h2>
          </div>
          <div className="flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                checked={correctBoolean === true}
                onChange={() => {
                  setCorrectBoolean(true);
                  syncModelAnswerFromBoolean(true, type);
                }}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'صح (True)' : 'True'}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                checked={correctBoolean === false}
                onChange={() => {
                  setCorrectBoolean(false);
                  syncModelAnswerFromBoolean(false, type);
                }}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'خطأ (False)' : 'False'}</span>
            </label>
          </div>
          {type === 'true_false_justify' && (
            <p className="text-xs text-slate-500">
              {isAr
                ? 'سيتم طباعة سطر مخصص للتعليل / تصويب الخطأ تلقائياً أسفل الاختيارين في ورقة الامتحان A4.'
                : 'A dedicated justification / correction line will print automatically below True/False on the A4 sheet.'}
            </p>
          )}
        </div>
      )}

      {(type === 'word_bank_fill' || type === 'cloze_passage') && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                {isAr ? 'كلمات بنك الكلمات المعطاة للطالب' : 'Student Word Bank List'}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr
                  ? 'تُطبع هذه الكلمات داخل إطار أفقي أنيق أعلى أو أسفل نص السؤال ليختار الطالب منها.'
                  : 'Printed inside a clean horizontal box so students can pick terms into the blanks.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWordBankWords((prev) => [...prev, ''])}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 whitespace-nowrap shrink-0"
            >
              + {isAr ? 'إضافة كلمة' : 'Add Word'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {wordBankWords.map((word, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  dir={qDir}
                  value={word}
                  onChange={(e) =>
                    setWordBankWords((prev) => prev.map((w, i) => (i === idx ? e.target.value : w)))
                  }
                  placeholder={`${qLang === 'en' ? 'Word' : 'كلمة'} ${idx + 1}`}
                  className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                {wordBankWords.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setWordBankWords((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(type === 'map_chart_label' || type === 'diagram_label') && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                {isAr ? 'خانات مدلولات الأرقام على الخريطة / المخطط' : 'Numbered Map / Diagram Callouts'}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr
                  ? 'حدد عدد الأرقام المراد كتابة مدلولاتها أسفل الرسم أو الخريطة (مثال: (1) ...... (2) ......).'
                  : 'Specify how many numbered blanks (1).... (2).... should print beneath the figure.'}
              </p>
            </div>
            <input
              type="number"
              min={0}
              max={20}
              value={calloutCount}
              onChange={(e) => setCalloutCount(Math.min(20, Math.max(0, Number(e.target.value) || 0)))}
              className="w-24 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </div>
          {calloutCount > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-500 pt-1">
              {Array.from({ length: calloutCount }).map((_, idx) => (
                <div key={idx} className="border-b border-dotted border-slate-300 dark:border-slate-700 pb-1">
                  ({idx + 1}) ..........................
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {type === 'matching' && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">{isAr ? 'أزواج التوصيل (العمود أ ↔ العمود ب)' : 'Matching Pairs'}</h2>
            <button
              type="button"
              onClick={() => setMatchingPairs((p) => [...p, { id: makeId('mp'), promptHtml: '', matchHtml: '' }])}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              + {isAr ? 'إضافة صف' : 'Add Pair'}
            </button>
          </div>
          {matchingPairs.map((pair, idx) => (
            <div key={pair.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <input
                type="text"
                dir={qDir}
                value={pair.promptHtml}
                onChange={(e) =>
                  setMatchingPairs((prev) =>
                    prev.map((p) => (p.id === pair.id ? { ...p, promptHtml: e.target.value } : p))
                  )
                }
                placeholder={`${qLang === 'en' ? 'Column A' : 'عنصر العمود أ'} #${idx + 1}`}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  dir={qDir}
                  value={pair.matchHtml}
                  onChange={(e) =>
                    setMatchingPairs((prev) =>
                      prev.map((p) => (p.id === pair.id ? { ...p, matchHtml: e.target.value } : p))
                    )
                  }
                  placeholder={`${qLang === 'en' ? 'Column B match' : 'المطابق في العمود ب'} #${idx + 1}`}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                {matchingPairs.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setMatchingPairs((prev) => prev.filter((p) => p.id !== pair.id))}
                    className="p-2 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {type === 'ordering' && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">{isAr ? 'عناصر الترتيب الصحيح' : 'Sequence Items'}</h2>
            <button
              type="button"
              onClick={() => setOrderingItems((p) => [...p, ''])}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              + {isAr ? 'إضافة عنصر' : 'Add Step'}
            </button>
          </div>
          {orderingItems.map((item, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <span className="text-xs font-bold tabular-nums w-6">{idx + 1}.</span>
              <input
                type="text"
                dir={qDir}
                value={item}
                onChange={(e) =>
                  setOrderingItems((prev) => prev.map((it, i) => (i === idx ? e.target.value : it)))
                }
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          ))}
        </div>
      )}

      {type === 'classification' && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">{isAr ? 'عناصر التصنيف والفئات' : 'Classification Items'}</h2>
            <button
              type="button"
              onClick={() => setClassificationItems((p) => [...p, { id: makeId('ci'), itemHtml: '', category: '' }])}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              + {isAr ? 'إضافة عنصر' : 'Add Item'}
            </button>
          </div>
          {classificationItems.map((ci) => (
            <div key={ci.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                dir={qDir}
                value={ci.itemHtml}
                onChange={(e) =>
                  setClassificationItems((prev) =>
                    prev.map((x) => (x.id === ci.id ? { ...x, itemHtml: e.target.value } : x))
                  )
                }
                placeholder={qLang === 'en' ? 'Item' : 'العنصر المطلوب تصنيفه'}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                dir={qDir}
                value={ci.category}
                onChange={(e) =>
                  setClassificationItems((prev) =>
                    prev.map((x) => (x.id === ci.id ? { ...x, category: e.target.value } : x))
                  )
                }
                placeholder={qLang === 'en' ? 'Category Name' : 'اسم المجموعة / الفئة'}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          ))}
        </div>
      )}

      {isParentPassage && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                {pickDialect(
                  dialect,
                  'الأسئلة الفرعية التابعة للقطعة (كل الأنواع مدعومة)',
                  'الأسئلة الفرعية التابعة للقطعة (اختياري، مقالي، توصيل، صح وغلط...)',
                  'Nested Sub-Questions Linked to Passage (All Question Types)'
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {pickDialect(
                  dialect,
                  'تبقى القطعة ثابتة أعلى جميع أسئلتها دائماً؛ وعند توليد النماذج تترتب الفروع فيما بينها تحت القطعة فقط دون أن يسبق أي فرع نصَّ القطعة.',
                  'القطعة هتفضل دايماً فوق أسئلتها، وفي النماذج الأسئلة الفرعية تترتب عشوائي بينها وبين بعضيها تحت القطعة بس.',
                  'Passage stays anchored above its sub-questions; sub-questions can shuffle safely among themselves beneath the passage without ever preceding it.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const totalSubMarks = subQuestions.reduce((acc, s) => acc + (Number(s.marks) || 0), 0);
                  if (totalSubMarks > 0) setMarks(totalSubMarks);
                  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                  const combined = subQuestions
                    .map((s, idx) => {
                      const plain = (s.modelAnswerHtml || '').replace(/<[^>]+>/g, ' ').trim();
                      return `<p><strong>(${idx + 1})</strong> ${esc(plain || '-')}</p>`;
                    })
                    .join('');
                  if (combined) setModelAnswerHtml(combined);
                  notify(
                    isAr
                      ? `تم تحديث الدرجة الكلية للقطعة (${totalSubMarks}) وتجميع نموذج الإجابة`
                      : `Synced total marks (${totalSubMarks}) & compiled model answer`,
                    'success'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'مزامنة الدرجات والإجابة النموذجية' : 'Sync Total Marks & Key'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSubQuestions((prev) => [
                    ...prev,
                    {
                      id: makeId('sq'),
                      type: 'mcq_single',
                      stemHtml: '',
                      marks: 2,
                      options: [
                        { id: makeId('sqo'), textHtml: '', isCorrect: false },
                        { id: makeId('sqo'), textHtml: '', isCorrect: false },
                        { id: makeId('sqo'), textHtml: '', isCorrect: false },
                        { id: makeId('sqo'), textHtml: '', isCorrect: false },
                      ],
                      lockOptionOrder: true,
                      modelAnswerHtml: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة سؤال فرعي' : 'Add Sub-Question'}</span>
              </button>
            </div>
          </div>

          {subQuestions.map((sq, sIdx) => {
            const sqIsMcq = sq.type === 'mcq_single' || sq.type === 'mcq_multi' || sq.type === 'mcq_justify';
            const sqIsTf = sq.type === 'true_false' || sq.type === 'true_false_justify';
            const sqHasFixedPhrase = sqIsMcq && hasFixedOrderChoicePhrase(sq.options);

            const updateSq = (patch: Partial<SubQuestion>) => {
              setSubQuestions((prev) => prev.map((x) => (x.id === sq.id ? { ...x, ...patch } : x)));
            };

            const moveSubQuestion = (dir: -1 | 1) => {
              const target = sIdx + dir;
              if (target < 0 || target >= subQuestions.length) return;
              setSubQuestions((prev) => {
                const copy = [...prev];
                [copy[sIdx], copy[target]] = [copy[target], copy[sIdx]];
                return copy;
              });
            };

            return (
              <div key={sq.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-700 text-white text-xs font-bold tabular-nums">
                      {isAr ? `الفرع ${sIdx + 1}` : `Sub-Q ${sIdx + 1}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={sIdx === 0}
                        onClick={() => moveSubQuestion(-1)}
                        className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-35"
                        title={isAr ? 'تحريك لأعلى' : 'Move Up'}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={sIdx === subQuestions.length - 1}
                        onClick={() => moveSubQuestion(1)}
                        className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-35"
                        title={isAr ? 'تحريك لأسفل' : 'Move Down'}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={sq.type}
                      onChange={(e) => {
                        const nextType = e.target.value as SubQuestion['type'];
                        const patch: Partial<SubQuestion> = { type: nextType };
                        if ((nextType === 'mcq_single' || nextType === 'mcq_multi' || nextType === 'mcq_justify' || nextType === 'assertion_reason')) {
                          if (!sq.options || sq.options.length < 2) {
                            patch.options = [
                              { id: makeId('sqo'), textHtml: '', isCorrect: false },
                              { id: makeId('sqo'), textHtml: '', isCorrect: false },
                              { id: makeId('sqo'), textHtml: '', isCorrect: false },
                              { id: makeId('sqo'), textHtml: '', isCorrect: false },
                            ];
                          }
                          if (typeof sq.lockOptionOrder !== 'boolean') {
                            patch.lockOptionOrder = true;
                          }
                        }
                        if ((nextType === 'true_false' || nextType === 'true_false_justify') && sq.correctBoolean === undefined) {
                          patch.correctBoolean = true;
                        }
                        if (nextType === 'matching' && (!sq.matchingPairs || sq.matchingPairs.length === 0)) {
                          patch.matchingPairs = [
                            { id: makeId('sqmp'), promptHtml: '', matchHtml: '' },
                            { id: makeId('sqmp'), promptHtml: '', matchHtml: '' },
                          ];
                        }
                        if (nextType === 'ordering' && (!sq.orderingItems || sq.orderingItems.length === 0)) {
                          patch.orderingItems = ['', '', ''];
                        }
                        if (nextType === 'classification' && (!sq.classificationItems || sq.classificationItems.length === 0)) {
                          patch.classificationItems = [
                            { id: makeId('sqci'), itemHtml: '', category: isAr ? 'المجموعة أ' : 'Group A' },
                            { id: makeId('sqci'), itemHtml: '', category: isAr ? 'المجموعة ب' : 'Group B' },
                          ];
                        }
                        if ((nextType === 'word_bank_fill' || nextType === 'cloze_passage') && (!sq.wordBankWords || sq.wordBankWords.length === 0)) {
                          patch.wordBankWords = ['', '', '', ''];
                        }
                        updateSq(patch);
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="mcq_single">{isAr ? 'اختيار من متعدد (مفرد)' : 'MCQ (Single)'}</option>
                      <option value="mcq_multi">{isAr ? 'اختيار متعدد الإجابات' : 'MCQ (Multi)'}</option>
                      <option value="mcq_justify">{isAr ? 'اختر مع التعليل' : 'MCQ + Justify'}</option>
                      <option value="true_false">{isAr ? 'صح أم خطأ' : 'True / False'}</option>
                      <option value="true_false_justify">{isAr ? 'صح أم خطأ مع التعليل' : 'True / False + Justify'}</option>
                      <option value="short_answer">{isAr ? 'إجابة قصيرة / استخرج' : 'Short Answer / Extract'}</option>
                      <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Essay'}</option>
                      <option value="long_essay">{isAr ? 'مقالي تحليلي / شرح' : 'Long / Analytical Essay'}</option>
                      <option value="fill_blank">{isAr ? 'أكمل الفراغ' : 'Fill in the Blank'}</option>
                      <option value="word_bank_fill">{isAr ? 'بنك الكلمات' : 'Word Bank Fill'}</option>
                      <option value="matching">{isAr ? 'التوصيل (العمود أ ↔ ب)' : 'Matching Pairs'}</option>
                      <option value="ordering">{isAr ? 'الترتيب التسلسلي' : 'Ordering / Sequence'}</option>
                      <option value="classification">{isAr ? 'التصنيف في مجموعات' : 'Classification'}</option>
                      <option value="grammar_parsing">{isAr ? 'قواعد وإعراب' : 'Grammar / Parsing'}</option>
                      <option value="translation">{isAr ? 'ترجمة' : 'Translation'}</option>
                      <option value="scientific_term">{isAr ? 'المصطلح العلمي' : 'Scientific Term'}</option>
                      <option value="cause_effect">{isAr ? 'علل / بم تفسر / ما النتائج' : 'Cause & Effect'}</option>
                      <option value="error_correction">{isAr ? 'صوّب الخطأ' : 'Error Correction'}</option>
                      <option value="math_problem">{isAr ? 'مسألة حسابية / تطبيقية' : 'Math / Applied Problem'}</option>
                      <option value="proof_geometry">{isAr ? 'برهان / إثبات' : 'Formal Proof'}</option>
                    </select>
                    <label className="flex items-center gap-1 text-xs">
                      <span className="text-slate-500">{isAr ? 'الدرجة:' : 'Pts:'}</span>
                      <input
                        type="number"
                        min={0.25}
                        step={0.5}
                        value={sq.marks}
                        onChange={(e) => updateSq({ marks: Number(e.target.value) || 0.5 })}
                        className="w-16 px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                      />
                    </label>
                    {subQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSubQuestions((prev) => prev.filter((x) => x.id !== sq.id))}
                        className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950 p-1.5 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  dir={qDir}
                  value={sq.stemHtml}
                  onChange={(e) => updateSq({ stemHtml: e.target.value })}
                  placeholder={qLang === 'en' ? 'Sub-question prompt...' : 'اكتب نص السؤال الفرعي...'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />

                {/* Sub-Question: MCQ Options + Post-Options Yes/No Shuffle Control */}
                {sqIsMcq && sq.options && (
                  <div className="space-y-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {isAr ? 'اختيارات السؤال الفرعي:' : 'Sub-Question Options:'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSq({
                            options: [...(sq.options || []), { id: makeId('sqo'), textHtml: '', isCorrect: false }],
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{isAr ? 'اختيار' : 'Option'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {sq.options.map((opt, oIdx) => (
                        <div key={opt.id} className="flex items-center gap-2">
                          <input
                            type={sq.type === 'mcq_multi' ? 'checkbox' : 'radio'}
                            name={`sq_corr_${sq.id}`}
                            checked={opt.isCorrect}
                            onChange={() => {
                              const nextOpts =
                                sq.type === 'mcq_multi'
                                  ? sq.options!.map((o) => (o.id === opt.id ? { ...o, isCorrect: !o.isCorrect } : o))
                                  : sq.options!.map((o) => ({ ...o, isCorrect: o.id === opt.id }));
                              const corrSummary = nextOpts
                                .map((o, i) =>
                                  o.isCorrect
                                    ? `(${getOptionLabel(i, qLang)}) ${cleanHtmlToPlainText(o.textHtml)}`.trim()
                                    : null
                                )
                                .filter(Boolean)
                                .join(' — ');
                              updateSq({
                                options: nextOpts,
                                modelAnswerHtml: corrSummary || sq.modelAnswerHtml,
                              });
                            }}
                            className="accent-blue-700 shrink-0"
                          />
                          <span className="text-xs font-bold text-slate-500 shrink-0">
                            ({getOptionLabel(oIdx, qLang)})
                          </span>
                          <input
                            type="text"
                            dir={qDir}
                            value={opt.textHtml}
                            onChange={(e) => {
                              const val = e.target.value;
                              const nextOpts = sq.options!.map((o) =>
                                o.id === opt.id ? { ...o, textHtml: val } : o
                              );
                              const corrSummary = nextOpts
                                .map((o, i) =>
                                  o.isCorrect
                                    ? `(${getOptionLabel(i, qLang)}) ${cleanHtmlToPlainText(o.textHtml)}`.trim()
                                    : null
                                )
                                .filter(Boolean)
                                .join(' — ');
                              updateSq({
                                options: nextOpts,
                                ...(opt.isCorrect && corrSummary ? { modelAnswerHtml: corrSummary } : {}),
                              });
                            }}
                            placeholder={`${qLang === 'en' ? 'Option' : 'اختيار'} ${oIdx + 1}`}
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          {sq.options!.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSq({
                                  options: sq.options!.filter((o) => o.id !== opt.id),
                                })
                              }
                              className="p-1 text-red-600 hover:bg-red-50 rounded shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-950/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {pickDialect(
                          dialect,
                          'ترتيب اختيارات هذا السؤال الفرعي عشوائياً في النماذج؟',
                          'ترتيب اختيارات السؤال الفرعي ده عشوائياً في النماذج؟',
                          'Shuffle this sub-question’s options across forms?'
                        )}
                      </span>
                      <div className="inline-flex items-center p-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => updateSq({ lockOptionOrder: true })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold whitespace-nowrap ${
                            sq.lockOptionOrder
                              ? 'bg-amber-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          <span>{isAr ? 'لا — يظل كما هو' : 'No — Keep Fixed'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSq({ lockOptionOrder: false })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold whitespace-nowrap ${
                            !sq.lockOptionOrder
                              ? 'bg-blue-700 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>{isAr ? 'نعم — عشوائي' : 'Yes — Shuffle'}</span>
                        </button>
                      </div>
                    </div>

                    {!sq.lockOptionOrder && sqHasFixedPhrase && (
                      <div className="px-2.5 py-1.5 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                        <span>
                          {isAr
                            ? 'رُصد خيار يعتمد على الترتيب (مثل: جميع ما سبق) — يُفضل اختيار «لا» لتثبيت الترتيب.'
                            : 'Detected order-sensitive choice (e.g. All of the above). Keeping fixed ("No") recommended.'}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateSq({ lockOptionOrder: true })}
                          className="px-2 py-0.5 rounded bg-amber-600 text-white font-bold whitespace-nowrap"
                        >
                          {isAr ? 'تثبيت (لا)' : 'Keep Fixed'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Sub-Question: True / False */}
                {sqIsTf && (
                  <div className="flex flex-wrap items-center gap-5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {isAr ? 'الإجابة الصحيحة:' : 'Correct Answer:'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <input
                        type="radio"
                        name={`sq_tf_${sq.id}`}
                        checked={sq.correctBoolean !== false}
                        onChange={() =>
                          updateSq({
                            correctBoolean: true,
                            modelAnswerHtml: qLang === 'en' ? 'True (✓)' : 'صح (✓)',
                          })
                        }
                        className="accent-blue-700"
                      />
                      <span>{isAr ? 'صح (True)' : 'True'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <input
                        type="radio"
                        name={`sq_tf_${sq.id}`}
                        checked={sq.correctBoolean === false}
                        onChange={() =>
                          updateSq({
                            correctBoolean: false,
                            modelAnswerHtml: qLang === 'en' ? 'False (✗)' : 'خطأ (✗)',
                          })
                        }
                        className="accent-blue-700"
                      />
                      <span>{isAr ? 'خطأ (False)' : 'False'}</span>
                    </label>
                  </div>
                )}

                {/* Sub-Question: Matching */}
                {sq.type === 'matching' && (
                  <div className="space-y-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{isAr ? 'أزواج التوصيل (العمود أ ↔ العمود ب)' : 'Matching Pairs'}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSq({
                            matchingPairs: [
                              ...(sq.matchingPairs || []),
                              { id: makeId('sqmp'), promptHtml: '', matchHtml: '' },
                            ],
                          })
                        }
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold"
                      >
                        + {isAr ? 'إضافة صف' : 'Add Pair'}
                      </button>
                    </div>
                    {(sq.matchingPairs || []).map((mp, mIdx) => (
                      <div key={mp.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                        <input
                          type="text"
                          dir={qDir}
                          value={mp.promptHtml}
                          onChange={(e) =>
                            updateSq({
                              matchingPairs: (sq.matchingPairs || []).map((p) =>
                                p.id === mp.id ? { ...p, promptHtml: e.target.value } : p
                              ),
                            })
                          }
                          placeholder={`${qLang === 'en' ? 'Col A' : 'العمود أ'} #${mIdx + 1}`}
                          className="px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            dir={qDir}
                            value={mp.matchHtml}
                            onChange={(e) =>
                              updateSq({
                                matchingPairs: (sq.matchingPairs || []).map((p) =>
                                  p.id === mp.id ? { ...p, matchHtml: e.target.value } : p
                                ),
                              })
                            }
                            placeholder={`${qLang === 'en' ? 'Col B Match' : 'المطابق بالعمود ب'} #${mIdx + 1}`}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          {(sq.matchingPairs || []).length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSq({
                                  matchingPairs: (sq.matchingPairs || []).filter((p) => p.id !== mp.id),
                                })
                              }
                              className="p-1 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Sub-Question: Ordering */}
                {sq.type === 'ordering' && (
                  <div className="space-y-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{isAr ? 'عناصر الترتيب الصحيح' : 'Sequence Items'}</span>
                      <button
                        type="button"
                        onClick={() => updateSq({ orderingItems: [...(sq.orderingItems || []), ''] })}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold"
                      >
                        + {isAr ? 'عنصر' : 'Step'}
                      </button>
                    </div>
                    {(sq.orderingItems || []).map((item, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <span className="text-xs font-bold tabular-nums w-5">{oIdx + 1}.</span>
                        <input
                          type="text"
                          dir={qDir}
                          value={item}
                          onChange={(e) =>
                            updateSq({
                              orderingItems: (sq.orderingItems || []).map((it, idx) =>
                                idx === oIdx ? e.target.value : it
                              ),
                            })
                          }
                          placeholder={`${qLang === 'en' ? 'Step' : 'الخطوة'} ${oIdx + 1}`}
                          className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        {(sq.orderingItems || []).length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSq({
                                orderingItems: (sq.orderingItems || []).filter((_, idx) => idx !== oIdx),
                              })
                            }
                            className="p-1 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Sub-Question: Classification */}
                {sq.type === 'classification' && (
                  <div className="space-y-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{isAr ? 'عناصر التصنيف والفئات' : 'Classification Items'}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSq({
                            classificationItems: [
                              ...(sq.classificationItems || []),
                              { id: makeId('sqci'), itemHtml: '', category: '' },
                            ],
                          })
                        }
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold"
                      >
                        + {isAr ? 'عنصر' : 'Item'}
                      </button>
                    </div>
                    {(sq.classificationItems || []).map((ci) => (
                      <div key={ci.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                        <input
                          type="text"
                          dir={qDir}
                          value={ci.itemHtml}
                          onChange={(e) =>
                            updateSq({
                              classificationItems: (sq.classificationItems || []).map((x) =>
                                x.id === ci.id ? { ...x, itemHtml: e.target.value } : x
                              ),
                            })
                          }
                          placeholder={qLang === 'en' ? 'Item' : 'العنصر'}
                          className="px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            dir={qDir}
                            value={ci.category}
                            onChange={(e) =>
                              updateSq({
                                classificationItems: (sq.classificationItems || []).map((x) =>
                                  x.id === ci.id ? { ...x, category: e.target.value } : x
                                ),
                              })
                            }
                            placeholder={qLang === 'en' ? 'Category' : 'اسم المجموعة'}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          {(sq.classificationItems || []).length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateSq({
                                  classificationItems: (sq.classificationItems || []).filter((x) => x.id !== ci.id),
                                })
                              }
                              className="p-1 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Sub-Question: Word Bank */}
                {(sq.type === 'word_bank_fill' || sq.type === 'cloze_passage') && (
                  <div className="space-y-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{isAr ? 'كلمات بنك الكلمات للفرع' : 'Word Bank List'}</span>
                      <button
                        type="button"
                        onClick={() => updateSq({ wordBankWords: [...(sq.wordBankWords || []), ''] })}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold"
                      >
                        + {isAr ? 'كلمة' : 'Word'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(sq.wordBankWords || []).map((w, wIdx) => (
                        <input
                          key={wIdx}
                          type="text"
                          dir={qDir}
                          value={w}
                          onChange={(e) =>
                            updateSq({
                              wordBankWords: (sq.wordBankWords || []).map((x, i) =>
                                i === wIdx ? e.target.value : x
                              ),
                            })
                          }
                          placeholder={`${qLang === 'en' ? 'Word' : 'كلمة'} ${wIdx + 1}`}
                          className="px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Optional Answer Lines for non-objective sub-questions + Model Answer */}
                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <input
                    type="text"
                    dir={qDir}
                    value={sq.modelAnswerHtml}
                    onChange={(e) => updateSq({ modelAnswerHtml: e.target.value })}
                    placeholder={qLang === 'en' ? 'Model answer for sub-question...' : 'الإجابة النموذجية للسؤال الفرعي (تُدرج في مفتاح الإجابة)...'}
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  {!sqIsMcq && !sqIsTf && (
                    <label className="flex items-center gap-1.5 text-xs shrink-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                      <span className="text-slate-600 dark:text-slate-400">
                        {isAr ? 'أسطر الإجابة:' : 'Lines:'}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={12}
                        value={sq.answerSpaceLines || 0}
                        onChange={(e) => updateSq({ answerSpaceLines: Math.max(0, Math.min(12, Number(e.target.value) || 0)) })}
                        className="w-12 px-1.5 py-0.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums text-center"
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STAGE 6: Mandatory Model Answer & Conditional Grading Rubric */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
              6
            </span>
            <div>
              <h2 className="text-base font-bold">
                {showGradingRubric
                  ? isAr
                    ? 'نموذج الإجابة ومعايير التصحيح (إلزامي للطباعة الآلية)'
                    : 'Model Answer & Grading Rubric (Required)'
                  : isAr
                  ? 'مفتاح الإجابة التلقائي (إلزامي لكتيب التصحيح)'
                  : 'Automatic Answer Key (Required)'}
              </h2>
              <p className="text-xs text-slate-500">
                {showGradingRubric
                  ? isAr
                    ? 'يُدرج تلقائياً في كتيب نموذج الإجابة المنفصل مع توزيع الدرجات.'
                    : 'Automatically compiled into the separate Answer Key booklet with scoring distribution.'
                  : isAr
                  ? 'يُزامَن تلقائياً من الاختيار المحدد ويُطبع مباشرة في كتيب الإجابة ونموذج التصحيح الآلي.'
                  : 'Syncs automatically from your marked choice and prints into the Answer Key booklet.'}
              </p>
            </div>
          </div>
          {(isMcq || type === 'true_false' || type === 'true_false_justify') && (
            <button
              type="button"
              onClick={handleSyncModelAnswerFromObjective}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'استخراج من الإجابة المحددة' : 'Sync from Marked Choice'}</span>
            </button>
          )}
        </div>

        <RichTextEditor
          compact
          dir={qDir}
          minHeightClass="min-h-[100px]"
          value={modelAnswerHtml}
          onChange={setModelAnswerHtml}
          placeholder={
            type === 'mcq_justify'
              ? qLang === 'en'
                ? 'Select correct option above, then add expected justification...'
                : 'حدّد الاختيار الصحيح أعلاه ثم أضف التعليل المطلوب هنا...'
              : qLang === 'en'
              ? 'Write the exact model answer...'
              : 'اكتب الإجابة النموذجية الدقيقة هنا...'
          }
        />

        {showGradingRubric && (
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold">
                {isAr ? 'معايير توزيع الدرجات (Rubric - اختياري)' : 'Grading Rubric (Optional)'}
              </label>
              {(type === 'mcq_justify' || type === 'true_false_justify') && (
                <button
                  type="button"
                  onClick={() => {
                    const half = Number((Math.max(1, Number(marks) || 2) / 2).toFixed(1));
                    const text = qLang === 'en'
                      ? `${half} pt for correct selection + ${half} pt for accurate justification.`
                      : `${half} درجة للاختيار الصحيح + ${half} درجة للتعليل العلمي السليم.`;
                    setRubricHtml(`<p>${text}</p>`);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {isAr ? 'توزيع تلقائي: نصف للاختيار + نصف للتعليل' : 'Auto Split: Choice + Justification'}
                </button>
              )}
            </div>
            <RichTextEditor
              compact
              dir={qDir}
              minHeightClass="min-h-[80px]"
              value={rubricHtml}
              onChange={setRubricHtml}
              placeholder={
                type === 'mcq_justify'
                  ? qLang === 'en'
                    ? 'e.g. 1 pt choice + 1 pt justification...'
                    : 'مثال: ١ درجة للاختيار الصحيح + ١ درجة للتعليل...'
                  : qLang === 'en'
                  ? 'e.g. 1 pt formula, 2 pts substitution...'
                  : 'مثال: درجة للقانون، درجتان للتعويض، درجة للوحدة...'
              }
            />
          </div>
        )}
      </div>

      {/* Print Layout & Metadata Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="space-y-3">
          <h3 className="text-sm font-bold">{isAr ? 'الوسوم والهدف التعليمي' : 'Tags & Curriculum Alignment'}</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              dir={qDir}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isAr ? 'المادة' : 'Subject'}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              dir={qDir}
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              placeholder={isAr ? 'الصف / الفرقة' : 'Grade / Level'}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <input
            type="text"
            dir={qDir}
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder={isAr ? 'الوسوم مفصولة بفاصلة (مثال: الميكانيكا، الفصل الأول)' : 'Tags (comma separated)'}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <input
            type="text"
            dir={qDir}
            value={learningObjective}
            onChange={(e) => setLearningObjective(e.target.value)}
            placeholder={isAr ? 'الهدف التعليمي المرتبط بالسؤال' : 'Learning objective'}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <select
            value={qLang}
            onChange={(e) => handleQLangChange(e.target.value === 'en' ? 'en' : 'ar')}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="ar">{isAr ? 'لغة السؤال: العربية' : 'Language: Arabic'}</option>
            <option value="en">{isAr ? 'لغة السؤال: الإنجليزية' : 'Language: English'}</option>
          </select>
          <select
            value={contentDir}
            onChange={(e) => setContentDir(e.target.value as 'auto' | 'rtl' | 'ltr')}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="auto">{isAr ? 'اتجاه النص: تلقائي حسب لغة الامتحان' : 'Text Direction: Auto (Exam Language)'}</option>
            <option value="ltr">{isAr ? 'إجبار من اليسار لليمين (LTR — إنجليزي)' : 'Force LTR (Left-to-Right / English)'}</option>
            <option value="rtl">{isAr ? 'إجبار من اليمين لليسار (RTL — عربي)' : 'Force RTL (Right-to-Left / Arabic)'}</option>
          </select>
          {type === 'translation' && (
            <select
              value={translationDirection}
              onChange={(e) => setTranslationDirection(e.target.value as 'auto' | 'en_to_ar' | 'ar_to_en')}
              className="w-full px-3 py-2 text-xs rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50/40 dark:bg-blue-950/30 font-semibold"
            >
              <option value="auto">{isAr ? 'اتجاه الترجمة: تلقائي' : 'Translation Direction: Auto'}</option>
              <option value="en_to_ar">{isAr ? 'من الإنجليزية إلى العربية (EN → AR)' : 'English → Arabic (EN → AR)'}</option>
              <option value="ar_to_en">{isAr ? 'من العربية إلى الإنجليزية (AR → EN)' : 'Arabic → English (AR → EN)'}</option>
            </select>
          )}
          {type === 'venn_diagram' && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <input
                type="text"
                value={vennLeft}
                onChange={(e) => setVennLeft(e.target.value)}
                placeholder={isAr ? 'عنوان الدائرة اليمنى/الأولى' : 'Left Circle Label'}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={vennMiddle}
                onChange={(e) => setVennMiddle(e.target.value)}
                placeholder={isAr ? 'منطقة التشابه' : 'Overlap Label'}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={vennRight}
                onChange={(e) => setVennRight(e.target.value)}
                placeholder={isAr ? 'عنوان الدائرة الثانية' : 'Right Circle Label'}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          )}
          {type === 'timeline_order' && (
            <label className="flex items-center justify-between gap-2 text-xs pt-1">
              <span>{isAr ? 'عدد محطات الخط الزمني (3–6):' : 'Timeline Stations (3–6):'}</span>
              <input
                type="number"
                min={3}
                max={6}
                value={timelineCount}
                onChange={(e) => setTimelineCount(Math.max(3, Math.min(6, Number(e.target.value) || 4)))}
                className="w-20 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
              />
            </label>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold">{isAr ? 'توزيع الصفحة الورقية A4' : 'A4 Paper Layout Overrides'}</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span>{isAr ? 'سطور فارغة لإجابة الطالب' : 'Ruled Answer Lines'}</span>
              <input
                type="number"
                min={0}
                max={20}
                value={answerSpaceLines}
                onChange={(e) => setAnswerSpaceLines(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span>{isAr ? 'صندوق رسم / برهان (مم)' : 'Drawing Box Height (mm)'}</span>
              <input
                type="number"
                min={0}
                max={150}
                step={5}
                value={drawingBoxHeightMm}
                onChange={(e) => setDrawingBoxHeightMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={forceNewPageBefore}
              onChange={(e) => setForceNewPageBefore(e.target.checked)}
              className="w-4 h-4 accent-blue-700"
            />
            <span>{isAr ? 'بدء صفحة جديدة قبل هذا السؤال' : 'Start a new A4 page before this question'}</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isolateOnOwnPage}
              onChange={(e) => setIsolateOnOwnPage(e.target.checked)}
              className="w-4 h-4 accent-blue-700"
            />
            <span>{isAr ? 'وضع هذا السؤال بمفرده في صفحة مستقلة' : 'Isolate this question on its own A4 page'}</span>
          </label>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Palette className="w-3.5 h-3.5 text-blue-600" />
              <span>{isAr ? 'شريط تمييز لوني للسؤال في الورقة (اختياري):' : 'Optional Question Accent Stripe:'}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { val: '', label: isAr ? 'بدون' : 'None' },
                { val: '#1d4ed8', label: isAr ? 'أزرق' : 'Blue' },
                { val: '#059669', label: isAr ? 'أخضر' : 'Emerald' },
                { val: '#7c3aed', label: isAr ? 'بنفسجي' : 'Violet' },
                { val: '#b91c1c', label: isAr ? 'أحمر' : 'Crimson' },
                { val: '#d97706', label: isAr ? 'عنبر' : 'Amber' },
              ].map((sw) => (
                <button
                  key={sw.val || 'none'}
                  type="button"
                  onClick={() => setAccentColor(sw.val)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                    accentColor === sw.val
                      ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-900 dark:ring-white'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                  }`}
                >
                  {sw.val ? (
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: sw.val }} />
                  ) : null}
                  <span>{sw.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-2 space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'لون خلفية كتلة السؤال (اختياري):' : 'Optional Question Background Tint:'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { val: '', label: isAr ? 'شفاف' : 'None' },
                  { val: '#f8fafc', label: isAr ? 'رمادي ناعم' : 'Soft Slate' },
                  { val: '#eff6ff', label: isAr ? 'سماوي' : 'Soft Blue' },
                  { val: '#ecfdf5', label: isAr ? 'زمردي' : 'Soft Mint' },
                  { val: '#fffbeb', label: isAr ? 'كريمي' : 'Soft Cream' },
                  { val: '#fef2f2', label: isAr ? 'وردي' : 'Soft Rose' },
                ].map((bg) => (
                  <button
                    key={bg.val || 'none-bg'}
                    type="button"
                    onClick={() => setStemBgColor(bg.val)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                      stemBgColor === bg.val
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-900 dark:ring-white'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {bg.val ? (
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: bg.val }}
                      />
                    ) : null}
                    <span>{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isAr ? 'لون خط نص السؤال الأساسي:' : 'Question Stem Text Color:'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { val: '', label: isAr ? 'افتراضي' : 'Default' },
                  { val: '#0f172a', label: isAr ? 'حبر داكن' : 'Ink' },
                  { val: '#1e3a8a', label: isAr ? 'كحلي' : 'Navy' },
                  { val: '#065f46', label: isAr ? 'أخضر داكن' : 'Forest' },
                  { val: '#991b1b', label: isAr ? 'عنابي' : 'Crimson' },
                  { val: '#5b21b6', label: isAr ? 'بنفسجي' : 'Royal' },
                ].map((tc) => (
                  <button
                    key={tc.val || 'default-tc'}
                    type="button"
                    onClick={() => setStemTextColor(tc.val)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all ${
                      stemTextColor === tc.val
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-900 dark:ring-white'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {tc.val ? (
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: tc.val }} />
                    ) : null}
                    <span>{tc.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
