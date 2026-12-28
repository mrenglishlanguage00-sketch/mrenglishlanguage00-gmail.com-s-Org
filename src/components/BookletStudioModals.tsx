import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Info,
  Layers,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type { BookletVirtualPage } from '../lib/bookletEngine';
import {
  BOOKLET_CATEGORIES,
  BOOKLET_FONT_OPTIONS,
  BOOKLET_STAGES,
  BOOKLET_THEMES,
} from '../lib/bookletPresets';
import {
  auditBookletQuality,
  buildGuidedBookletDraft,
  buildRevisionChapterFromBank,
  computeSpineWidthMm,
  convertExamToChapter,
  exportBookletMarketingMockupPng,
  parseCsvToTableBlock,
  parseRawTextToBlocks,
  type BookletQualityIssue,
  type GuidedBookletGoal,
} from '../lib/bookletSmartTools';
import type {
  BookletBlock,
  BookletBrandKit,
  BookletChapter,
  BookletCustomBlockTemplate,
  BookletRecord,
  BookletSnapshot,
  BookletStageBand,
  BookletSubjectCategory,
  BookletThemePreset,
} from '../types/booklet';
import type { ExamFolder, Question, QuestionBank } from '../types/exam';

// ──────────────────────────────────────────────────────────────────────────
// SHARED MODAL SHELL
// ──────────────────────────────────────────────────────────────────────────
function ModalShell({
  title,
  subtitle,
  onClose,
  isAr,
  maxWidth = 'max-w-3xl',
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  isAr: boolean;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 1. GUIDED 3-STEP BEGINNER CREATION WIZARD
// ──────────────────────────────────────────────────────────────────────────
const GOAL_CARDS: Array<{ id: GuidedBookletGoal; labelAr: string; labelEn: string; descAr: string; descEn: string }> = [
  {
    id: 'comprehensive_explanation',
    labelAr: 'ملزمة شرح شاملة',
    labelEn: 'Full Study Guide',
    descAr: 'أهداف، تعريفات، قوانين، أمثلة محلولة وتطبيقات.',
    descEn: 'Goals, definitions, rules, worked examples & summary.',
  },
  {
    id: 'exam_revision',
    labelAr: 'مراجعة ليلة الامتحان',
    labelEn: 'Final Exam Review',
    descAr: 'ملخصات، أخطاء شائعة، بطاقات حفظ وسؤال وجواب.',
    descEn: 'Summaries, pitfalls, flashcards & Q&A pairs.',
  },
  {
    id: 'practice_workbook',
    labelAr: 'كراسة تدريبات ومسائل',
    labelEn: 'Practice Workbook',
    descAr: 'تمارين متدرجة بأسطر حل ومسودات للكتابة.',
    descEn: 'Progressive drills with lined/dotted workspace.',
  },
  {
    id: 'language_course',
    labelAr: 'كورس لغات وتأسيس',
    labelEn: 'Language & Foundations',
    descAr: 'مفردات، حوارات، قواعد، تتبع خط وQR صوتي.',
    descEn: 'Vocabulary, dialogues, grammar, trace & audio QR.',
  },
  {
    id: 'university_handbook',
    labelAr: 'مرجع جامعي / هامش جانبي',
    labelEn: 'University Cornell Notes',
    descAr: 'تقسيم 70/30 مع هامش ملاحظات وجداول ومصطلحات.',
    descEn: '70/30 split margin layout, diagrams & glossary.',
  },
];

export function BookletWizardModal({
  isAr,
  defaultTeacherName,
  defaultInstitution,
  defaultSubject,
  onClose,
  onCreate,
}: {
  isAr: boolean;
  defaultTeacherName: string;
  defaultInstitution: string;
  defaultSubject: string;
  onClose: () => void;
  onCreate: (draft: ReturnType<typeof buildGuidedBookletDraft>) => Promise<void>;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState(isAr ? 'مذكرتي الاحترافية الجديدة' : 'My New Study Guide');
  const [subject, setSubject] = useState(defaultSubject || (isAr ? 'عام' : 'General'));
  const [category, setCategory] = useState<BookletSubjectCategory>('math');
  const [stage, setStage] = useState<BookletStageBand>('secondary');
  const [gradeLevel, setGradeLevel] = useState(isAr ? 'الصف الدراسي' : 'Grade Level');
  const [goal, setGoal] = useState<GuidedBookletGoal>('comprehensive_explanation');
  const [targetPages, setTargetPages] = useState<20 | 40 | 80 | 120>(40);
  const [chapterCount, setChapterCount] = useState(4);
  const [editionMode, setEditionMode] = useState<'student' | 'teacher'>('student');
  const [authorName, setAuthorName] = useState(defaultTeacherName);
  const [institutionName, setInstitutionName] = useState(defaultInstitution);
  const [busy, setBusy] = useState(false);

  const recommendedTheme = useMemo(
    () =>
      BOOKLET_THEMES.find((t) => t.category === category && t.stage === stage) ||
      BOOKLET_THEMES.find((t) => t.category === category) ||
      BOOKLET_THEMES[0],
    [category, stage]
  );

  const handleFinish = async () => {
    setBusy(true);
    try {
      const draft = buildGuidedBookletDraft({
        title: title.trim() || (isAr ? 'مذكرة تعليمية' : 'Study Guide'),
        subject: subject.trim(),
        category,
        stage,
        gradeLevel: gradeLevel.trim(),
        language: isAr ? 'ar' : 'en',
        goal,
        targetPages,
        chapterCount,
        teacherName: authorName.trim(),
        institutionName: institutionName.trim(),
        editionMode,
        themeId: recommendedTheme.id,
      });
      await onCreate(draft);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      isAr={isAr}
      title={isAr ? 'معالج الإنشاء الذكي (من الصفر إلى كتاب جاهز)' : 'Guided Creation Wizard'}
      subtitle={isAr ? `الخطوة ${step} من 3 — تُنشأ المذكرة كاملة الفصول والهوية والتخطيط تلقائياً` : `Step ${step} of 3`}
      onClose={onClose}
    >
      <div className="space-y-5 text-sm">
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${
                s <= step ? 'bg-blue-700' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {isAr ? 'عنوان المذكرة أو الكتاب' : 'Booklet Title'}
              </span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{isAr ? 'التخصص' : 'Category'}</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BookletSubjectCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {BOOKLET_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>{isAr ? c.labelAr : c.labelEn}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{isAr ? 'المرحلة' : 'Stage'}</span>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value as BookletStageBand)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {BOOKLET_STAGES.map((st) => (
                    <option key={st.id} value={st.id}>{isAr ? st.labelAr : st.labelEn}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{isAr ? 'اسم المادة' : 'Subject'}</span>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{isAr ? 'الصف / الفرقة' : 'Grade Level'}</span>
                <input
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {isAr ? 'اختر نوع المذكرة المطلوب بناؤها تلقائياً:' : 'Choose booklet structure:'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {GOAL_CARDS.map((gc) => (
                <button
                  key={gc.id}
                  type="button"
                  onClick={() => setGoal(gc.id)}
                  className={`p-3.5 rounded-xl border text-start transition-colors ${
                    goal === gc.id
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                    {isAr ? gc.labelAr : gc.labelEn}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {isAr ? gc.descAr : gc.descEn}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([20, 40, 80, 120] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTargetPages(n)}
                  className={`py-2.5 rounded-lg border font-bold text-xs tabular-nums ${
                    targetPages === n
                      ? 'border-blue-600 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isAr ? `~${n} صفحة` : `~${n} Pages`}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {isAr ? `عدد الفصول الأولية (${chapterCount})` : `Initial Chapters (${chapterCount})`}
                </span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={chapterCount}
                  onChange={(e) => setChapterCount(Number(e.target.value))}
                  className="w-full accent-blue-700"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {isAr ? 'النسخة الافتراضية' : 'Default Edition'}
                </span>
                <select
                  value={editionMode}
                  onChange={(e) => setEditionMode(e.target.value as 'student' | 'teacher')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="student">{isAr ? 'نسخة الطالب (أسطر حل وإخفاء الإجابات)' : 'Student Edition'}</option>
                  <option value="teacher">{isAr ? 'نسخة المعلم (إظهار كل الحلول النموذجية)' : 'Teacher Edition'}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{isAr ? 'اسم المعلم / المؤلف' : 'Author Name'}</span>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{isAr ? 'الجهة / الأكاديمية' : 'Institution'}</span>
                <input
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40">
              <div className="text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'الهوية البصرية المقترحة تلقائياً:' : 'Auto-matched Visual Theme:'}
                </div>
                <div className="text-slate-500">{isAr ? recommendedTheme.nameAr : recommendedTheme.nameEn}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full border border-white" style={{ backgroundColor: recommendedTheme.primaryColor }} />
                <span className="w-5 h-5 rounded-full border border-white" style={{ backgroundColor: recommendedTheme.accentColor }} />
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
          >
            {isAr ? 'السابق' : 'Back'}
          </button>
          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
            >
              {isAr ? 'التالي' : 'Next'}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={handleFinish}
              className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Wand2 className="w-4 h-4" />
              <span>{busy ? (isAr ? 'جاري الإنشاء...' : 'Creating...') : (isAr ? 'أنشئ المذكرة الآن' : 'Generate Booklet')}</span>
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 2. SMART IMPORT MODAL (Raw Text / CSV / Full Exam / Smart Bank Quiz)
// ──────────────────────────────────────────────────────────────────────────
export function BookletSmartImportModal({
  isAr,
  exams,
  banks,
  questions,
  onClose,
  onInsertBlocks,
  onInsertChapter,
}: {
  isAr: boolean;
  exams: ExamFolder[];
  banks: QuestionBank[];
  questions: Question[];
  onClose: () => void;
  onInsertBlocks: (blocks: BookletBlock[]) => void;
  onInsertChapter: (ch: BookletChapter) => void;
}) {
  const [tab, setTab] = useState<'text' | 'csv' | 'exam' | 'quiz'>('text');
  const [rawText, setRawText] = useState('');
  const [csvText, setCsvText] = useState('');
  const [csvMode, setCsvMode] = useState<'comparison_table' | 'vocabulary_table'>('vocabulary_table');
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || '');
  const [quizTitle, setQuizTitle] = useState(isAr ? 'مراجعة متدرجة من بنك الأسئلة' : 'Smart Balanced Revision');
  const [quizCount, setQuizCount] = useState(10);
  const [quizBankId, setQuizBankId] = useState('');
  const [easyPct, setEasyPct] = useState(30);
  const [mediumPct, setMediumPct] = useState(50);

  const previewParsed = useMemo(() => parseRawTextToBlocks(rawText, isAr ? 'ar' : 'en'), [rawText, isAr]);
  const hardPct = Math.max(0, 100 - easyPct - mediumPct);

  return (
    <ModalShell
      isAr={isAr}
      title={isAr ? 'الاستيراد الذكي وتوفير 90% من وقت التأليف' : 'Smart Content Importer'}
      subtitle={isAr ? 'حوّل نصوصك وجداولك وامتحاناتك مباشرة إلى عناصر وفصول منسّقة' : 'Turn raw text, CSV tables, exams, or bank sets into formatted pages'}
      onClose={onClose}
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold">
          <button type="button" onClick={() => setTab('text')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'text' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <FileText className="w-3.5 h-3.5" />
            <span>{isAr ? 'لصق نص خام' : 'Raw Text'}</span>
          </button>
          <button type="button" onClick={() => setTab('csv')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'csv' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{isAr ? 'جدول CSV' : 'CSV Table'}</span>
          </button>
          <button type="button" onClick={() => setTab('exam')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'exam' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <Layers className="w-3.5 h-3.5" />
            <span>{isAr ? 'مجلد امتحان' : 'Full Exam'}</span>
          </button>
          <button type="button" onClick={() => setTab('quiz')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'quiz' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'توليد من البنك' : 'Smart Bank'}</span>
          </button>
        </div>

        {tab === 'text' && (
          <div className="space-y-3">
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                isAr
                  ? 'الصق نصاً من Word أو مذكرة قديمة — اترك سطراً فارغاً بين كل فقرة.\nيتعرف تلقائياً على: العناوين، تعريف:، انتبه:، ملاحظة:، مثال:، خلاصة:، وأسئلة الاختيار من متعدد.'
                  : 'Paste raw notes separated by blank lines.\nAuto-detects headings, Definition:, Warning:, Example:, Summary:, and MCQs (A) B) C) D)).'
              }
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-sans text-sm"
            />
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold tabular-nums">
                {isAr ? `تم اكتشاف ${previewParsed.length} عنصراً تلقائياً` : `Detected ${previewParsed.length} structured blocks`}
              </span>
              <button
                type="button"
                disabled={previewParsed.length === 0}
                onClick={() => {
                  onInsertBlocks(previewParsed);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-40"
              >
                {isAr ? 'إدراج في الفصل الحالي' : 'Insert Into Chapter'}
              </button>
            </div>
          </div>
        )}

        {tab === 'csv' && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <select
                value={csvMode}
                onChange={(e) => setCsvMode(e.target.value as 'comparison_table' | 'vocabulary_table')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              >
                <option value="vocabulary_table">{isAr ? 'جدول مفردات (الكلمة، المعنى، النطق، مثال)' : 'Vocabulary Table'}</option>
                <option value="comparison_table">{isAr ? 'جدول مقارنة عام (الصف الأول عناوين)' : 'Comparison Table'}</option>
              </select>
            </div>
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={
                csvMode === 'vocabulary_table'
                  ? 'Gravity,الجاذبية,/ˈɡrævɪti/,Gravity pulls objects downward.'
                  : (isAr ? 'وجه المقارنة,الخلية النباتية,الخلية الحيوانية\nالجدار الخلوي,يوجد,لا يوجد' : 'Criterion,Plant Cell,Animal Cell\nCell Wall,Present,Absent')
              }
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const blk = parseCsvToTableBlock(csvText, csvMode, isAr ? 'ar' : 'en');
                  if (blk) {
                    onInsertBlocks([blk]);
                    onClose();
                  }
                }}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold"
              >
                {isAr ? 'إنشاء الجدول وإدراجه' : 'Parse & Insert Table'}
              </button>
            </div>
          </div>
        )}

        {tab === 'exam' && (
          <div className="space-y-3">
            {exams.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 text-slate-500">
                {isAr ? 'لا توجد مجلدات امتحانات حالياً.' : 'No exam folders available yet.'}
              </div>
            ) : (
              <>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  {exams.map((ex) => {
                    const cnt = questions.filter((q) => q.examId === ex.id).length;
                    return (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({cnt} {isAr ? 'سؤال' : 'Q'})
                      </option>
                    );
                  })}
                </select>
                <p className="text-slate-500">
                  {isAr
                    ? 'سيُضاف مجلد الامتحان بالكامل كفصل تدريبات مستقل مع نقل الإجابات النموذجية تلقائياً إلى ملحق الإجابة ونسخة المعلم.'
                    : 'Imports the entire exam as a Practice Chapter with answers flowing to the Appendix & Teacher Edition.'}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const ex = exams.find((x) => x.id === selectedExamId);
                      if (!ex) return;
                      onInsertChapter(convertExamToChapter(ex, questions, isAr ? 'ar' : 'en'));
                      onClose();
                    }}
                    className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold"
                  >
                    {isAr ? 'تحويل الامتحان إلى فصل تدريبات' : 'Import Exam as Chapter'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'quiz' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'عنوان الفصل الجديد' : 'Chapter Title'}</span>
                <input
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'المصدر' : 'Source Bank'}</span>
                <select
                  value={quizBankId}
                  onChange={(e) => setQuizBankId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">{isAr ? `جميع الأسئلة (${questions.length})` : `All Questions (${questions.length})`}</option>
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>{b.title}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <label className="space-y-1">
                <span className="font-bold">{isAr ? `عدد الأسئلة (${quizCount})` : `Count (${quizCount})`}</span>
                <input type="number" min={1} max={100} value={quizCount} onChange={(e) => setQuizCount(Number(e.target.value) || 5)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-emerald-700">{isAr ? `سهل (${easyPct}%)` : `Easy (${easyPct}%)`}</span>
                <input type="range" min={0} max={100} step={10} value={easyPct} onChange={(e) => setEasyPct(Number(e.target.value))} className="w-full accent-emerald-600" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-amber-700">{isAr ? `متوسط (${mediumPct}%)` : `Med (${mediumPct}%)`}</span>
                <input type="range" min={0} max={100 - easyPct} step={10} value={mediumPct} onChange={(e) => setMediumPct(Number(e.target.value))} className="w-full accent-amber-600" />
              </label>
            </div>
            <div className="text-slate-500 tabular-nums">
              {isAr ? `توزيع الصعوبة: ${easyPct}% سهل · ${mediumPct}% متوسط · ${hardPct}% صعب` : `Mix: ${easyPct}% Easy · ${mediumPct}% Medium · ${hardPct}% Hard`}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={questions.length === 0}
                onClick={() => {
                  onInsertChapter(
                    buildRevisionChapterFromBank(questions, {
                      title: quizTitle,
                      totalCount: quizCount,
                      easyPct,
                      mediumPct,
                      hardPct,
                      bankId: quizBankId || null,
                      lang: isAr ? 'ar' : 'en',
                    })
                  );
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-40"
              >
                {isAr ? 'توليد فصل المراجعة وإدراجه' : 'Generate Revision Chapter'}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 3. ONE-CLICK STYLE SWITCHER MODAL
// ──────────────────────────────────────────────────────────────────────────
export function BookletStyleSwitcherModal({
  isAr,
  currentThemeId,
  category,
  onClose,
  onApplyTheme,
}: {
  isAr: boolean;
  currentThemeId: string;
  category: BookletSubjectCategory;
  onClose: () => void;
  onApplyTheme: (theme: BookletThemePreset) => void;
}) {
  const curated = useMemo(() => {
    const matched = BOOKLET_THEMES.filter((t) => t.category === category);
    const others = BOOKLET_THEMES.filter((t) => t.category !== category);
    return [...matched, ...others].slice(0, 12);
  }, [category]);

  return (
    <ModalShell
      isAr={isAr}
      title={isAr ? 'تبديل التصميم والهوية بالكامل بنقرة واحدة' : 'One-Click Visual Identity Switcher'}
      subtitle={isAr ? 'يُحدّث الألوان والخط والإطار وترويسة الصفحات وصناديق الأسئلة مع الحفاظ على محتواك' : 'Restyles colors, typography, frames, headers & boxes while keeping all content'}
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {curated.map((th) => {
          const isCurrent = th.id === currentThemeId;
          return (
            <button
              key={th.id}
              type="button"
              onClick={() => {
                onApplyTheme(th);
                onClose();
              }}
              className={`rounded-xl border overflow-hidden text-start transition-all ${
                isCurrent
                  ? 'border-blue-600 ring-2 ring-blue-500/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              <div className="h-20 p-3 flex flex-col justify-between" style={{ background: `linear-gradient(135deg, ${th.primaryColor}, ${th.secondaryColor})` }}>
                <div className="flex items-center justify-between">
                  <span className="h-1.5 w-14 rounded-full" style={{ backgroundColor: th.accentColor }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-white/70" style={{ backgroundColor: th.accentColor }} />
                </div>
                <div className="text-white font-extrabold text-sm truncate">
                  {isAr ? th.nameAr : th.nameEn}
                </div>
              </div>
              <div className="p-2.5 bg-white dark:bg-slate-900 flex items-center justify-between text-[11px] text-slate-500">
                <span>{BOOKLET_FONT_OPTIONS.find((f) => f.id === th.fontFamily)?.[isAr ? 'labelAr' : 'labelEn']?.split('(')[0]}</span>
                {isCurrent && <span className="font-bold text-blue-700 dark:text-blue-400">{isAr ? 'الحالي' : 'Active'}</span>}
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 4. VISUAL QUALITY PREFLIGHT MODAL
// ──────────────────────────────────────────────────────────────────────────
export function BookletPreflightModal({
  isAr,
  booklet,
  pages,
  onClose,
  onApplyFix,
}: {
  isAr: boolean;
  booklet: BookletRecord;
  pages: BookletVirtualPage[];
  onClose: () => void;
  onApplyFix: (fix: NonNullable<BookletQualityIssue['fixAction']>) => void;
}) {
  const issues = useMemo(() => auditBookletQuality(booklet, pages), [booklet, pages]);
  const spineMm = computeSpineWidthMm(pages.length, booklet.config.cover.paperWeightGsm || 80, booklet.config.bindingMode);

  return (
    <ModalShell
      isAr={isAr}
      title={isAr ? 'فحص الجودة البصرية قبل الطباعة (Preflight)' : 'Print Quality Preflight Check'}
      subtitle={
        isAr
          ? `${pages.length} صفحة · سمك الكعب التقديري ${spineMm} مم`
          : `${pages.length} pages · Est. spine ${spineMm} mm`
      }
      onClose={onClose}
    >
      <div className="space-y-3 text-xs">
        {issues.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-800 space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
            <div className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
              {isAr ? 'ممتاز! المذكرة جاهزة تماماً للطباعة الاحترافية' : 'Excellent! Your booklet is print-ready'}
            </div>
          </div>
        ) : (
          issues.map((it) => {
            const Icon = it.severity === 'error' ? AlertTriangle : it.severity === 'warning' ? AlertTriangle : Info;
            const tone =
              it.severity === 'error'
                ? 'border-red-200 bg-red-50/70 dark:bg-red-950/25 dark:border-red-900'
                : it.severity === 'warning'
                ? 'border-amber-200 bg-amber-50/70 dark:bg-amber-950/25 dark:border-amber-900'
                : 'border-slate-200 bg-slate-50 dark:bg-slate-800/50 dark:border-slate-700';
            return (
              <div key={it.id} className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${tone}`}>
                <div className="flex items-start gap-2.5">
                  <Icon className="w-4 h-4 shrink-0 mt-0.5 text-slate-700 dark:text-slate-200" />
                  <div>
                    <div className="font-extrabold text-slate-900 dark:text-white">{isAr ? it.titleAr : it.titleEn}</div>
                    <div className="text-slate-600 dark:text-slate-300 mt-0.5">{isAr ? it.detailAr : it.detailEn}</div>
                  </div>
                </div>
                {it.fixAction && (
                  <button
                    type="button"
                    onClick={() => onApplyFix(it.fixAction!)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold shrink-0"
                  >
                    {isAr ? 'إصلاح' : 'Fix'}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </ModalShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 5. BATCH WATERMARK STAMPED EXPORT MODAL (Anti-Leak Protection)
// ──────────────────────────────────────────────────────────────────────────
export function BookletBatchExportModal({
  isAr,
  busy,
  progressText,
  onClose,
  onRunBatch,
}: {
  isAr: boolean;
  busy: boolean;
  progressText: string;
  onClose: () => void;
  onRunBatch: (recipients: string[], dpi: 150 | 200 | 300) => Promise<void>;
}) {
  const [rawList, setRawList] = useState('');
  const [dpi, setDpi] = useState<150 | 200 | 300>(150);

  const recipients = useMemo(
    () => rawList.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 20),
    [rawList]
  );

  return (
    <ModalShell
      isAr={isAr}
      title={isAr ? 'توليد نسخ مدموغة لكل طالب أو سنتر (حماية من التسريب)' : 'Batch Watermarked PDF Copies'}
      subtitle={isAr ? 'تُصدَّر كل نسخة بعلامة مائية واسم ورقم تسلسلي مستقل لتتبع مصدر أي تسريب' : 'Exports individual PDFs stamped with unique recipient labels'}
      onClose={onClose}
    >
      <div className="space-y-4 text-xs">
        <label className="block space-y-1">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            {isAr ? 'اكتب اسم كل طالب أو سنتر في سطر مستقل (حتى 20 نسخة بالدفعة):' : 'One recipient name/ID per line (max 20 per batch):'}
          </span>
          <textarea
            rows={6}
            value={rawList}
            onChange={(e) => setRawList(e.target.value)}
            placeholder={isAr ? 'سنتر الأوائل - فرع 1\nمكتبة النور\nالطالب: أحمد محمود - #1042' : 'Center A - Branch 1\nStudent: John Doe #1042'}
            className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2">
            <span className="font-bold">{isAr ? 'دقة التصدير:' : 'DPI:'}</span>
            <select
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value) as 150 | 200 | 300)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value={150}>{isAr ? '150 DPI (سريع ومناسب للدفعات)' : '150 DPI (Fast)'}</option>
              <option value={200}>{isAr ? '200 DPI (جودة عالية)' : '200 DPI (High)'}</option>
              <option value={300}>{isAr ? '300 DPI (مطبعة فاخرة)' : '300 DPI (Press)'}</option>
            </select>
          </label>
          <button
            type="button"
            disabled={busy || recipients.length === 0}
            onClick={() => onRunBatch(recipients, dpi)}
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {busy
                ? progressText || (isAr ? 'جاري التصدير...' : 'Exporting...')
                : isAr ? `تصدير ${recipients.length} نسخة مدموغة` : `Export ${recipients.length} Copies`}
            </span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 6. BRAND KIT, PRIVATE SAVED BLOCKS, SNAPSHOTS & MARKETING MOCKUP MODAL
// ──────────────────────────────────────────────────────────────────────────
export function BookletBrandAndSnapshotsModal({
  isAr,
  booklet,
  pageCount,
  brandKit,
  customBlocks,
  snapshots,
  onClose,
  onSaveBrandKit,
  onApplyBrandKit,
  onInsertCustomBlock,
  onDeleteCustomBlock,
  onCreateSnapshot,
  onRestoreSnapshot,
}: {
  isAr: boolean;
  booklet: BookletRecord;
  pageCount: number;
  brandKit: BookletBrandKit | null;
  customBlocks: BookletCustomBlockTemplate[];
  snapshots: BookletSnapshot[];
  onClose: () => void;
  onSaveBrandKit: (kit: BookletBrandKit) => void;
  onApplyBrandKit: (kit: BookletBrandKit) => void;
  onInsertCustomBlock: (tpl: BookletCustomBlockTemplate) => void;
  onDeleteCustomBlock: (id: string) => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreSnapshot: (snap: BookletSnapshot) => void;
}) {
  const [tab, setTab] = useState<'brand' | 'blocks' | 'snapshots'>('brand');
  const [snapLabel, setSnapLabel] = useState('');
  const [kit, setKit] = useState<BookletBrandKit>(
    brandKit || {
      brandName: booklet.config.cover.seriesLabel || '',
      institutionName: booklet.config.cover.institutionName || '',
      authorName: booklet.config.cover.authorName || '',
      authorTitle: booklet.config.cover.authorTitle || '',
      contactLine: booklet.config.cover.contactLine || '',
      headerTeacherPhone: booklet.config.headerTeacherPhone || '',
      headerSocialHandle: booklet.config.headerSocialHandle || '',
      logoUrl: booklet.config.cover.logoUrl,
      primaryColor: booklet.config.primaryColor,
      secondaryColor: booklet.config.secondaryColor,
      accentColor: booklet.config.accentColor,
      fontFamily: booklet.config.fontFamily,
      copyrightFooter: booklet.config.protection.copyrightFooter,
      watermarkText: booklet.config.protection.watermarkText,
    }
  );
  const spineMm = computeSpineWidthMm(pageCount, booklet.config.cover.paperWeightGsm || 80, booklet.config.bindingMode);

  return (
    <ModalShell
      isAr={isAr}
      title={isAr ? 'الهوية الموحدة، القوالب الخاصة، النسخ المحفوظة والتسويق' : 'Brand Kit, My Blocks & Snapshots'}
      subtitle={isAr ? 'كل البيانات خاصة بحسابك فقط ولا تُشارك مع أي جهة أخرى' : 'Strictly private to your account — zero external sharing'}
      onClose={onClose}
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold">
          <button type="button" onClick={() => setTab('brand')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'brand' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <Palette className="w-3.5 h-3.5" />
            <span>{isAr ? 'الهوية الموحدة' : 'Brand Kit'}</span>
          </button>
          <button type="button" onClick={() => setTab('blocks')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'blocks' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isAr ? `قوالبي (${customBlocks.length})` : `My Blocks (${customBlocks.length})`}</span>
          </button>
          <button type="button" onClick={() => setTab('snapshots')} className={`py-2 rounded-lg inline-flex items-center justify-center gap-1 ${tab === 'snapshots' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs' : ''}`}>
            <History className="w-3.5 h-3.5" />
            <span>{isAr ? `نقاط الحفظ (${snapshots.length})` : `Snapshots (${snapshots.length})`}</span>
          </button>
        </div>

        {tab === 'brand' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input value={kit.authorName} onChange={(e) => setKit({ ...kit, authorName: e.target.value })} placeholder={isAr ? 'اسم المعلم / المؤلف' : 'Author Name'} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input value={kit.institutionName} onChange={(e) => setKit({ ...kit, institutionName: e.target.value })} placeholder={isAr ? 'اسم الأكاديمية / المدرسة' : 'Institution'} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input value={kit.brandName} onChange={(e) => setKit({ ...kit, brandName: e.target.value })} placeholder={isAr ? 'اسم السلسلة' : 'Series Name'} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input value={kit.headerTeacherPhone} onChange={(e) => setKit({ ...kit, headerTeacherPhone: e.target.value })} placeholder={isAr ? 'رقم التواصل' : 'Phone'} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" dir="ltr" />
              <input value={kit.watermarkText} onChange={(e) => setKit({ ...kit, watermarkText: e.target.value })} placeholder={isAr ? 'نص العلامة المائية الافتراضي' : 'Default Watermark'} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input value={kit.copyrightFooter} onChange={(e) => setKit({ ...kit, copyrightFooter: e.target.value })} placeholder={isAr ? 'سطر الحقوق في التذييل' : 'Copyright Footer'} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1"><span>{isAr ? 'الرئيسي' : 'Primary'}</span><input type="color" value={kit.primaryColor} onChange={(e) => setKit({ ...kit, primaryColor: e.target.value })} className="w-full h-8 rounded cursor-pointer" /></label>
              <label className="space-y-1"><span>{isAr ? 'الثانوي' : 'Secondary'}</span><input type="color" value={kit.secondaryColor} onChange={(e) => setKit({ ...kit, secondaryColor: e.target.value })} className="w-full h-8 rounded cursor-pointer" /></label>
              <label className="space-y-1"><span>{isAr ? 'المميّز' : 'Accent'}</span><input type="color" value={kit.accentColor} onChange={(e) => setKit({ ...kit, accentColor: e.target.value })} className="w-full h-8 rounded cursor-pointer" /></label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => exportBookletMarketingMockupPng(booklet, pageCount, spineMm)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isAr ? 'تحميل صورة تسويقية للغلاف (PNG)' : 'Download Cover Mockup PNG'}</span>
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onSaveBrandKit(kit)} className="px-3.5 py-2 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-400 font-bold">
                  {isAr ? 'حفظ كهويتي' : 'Save Kit'}
                </button>
                <button type="button" onClick={() => { onSaveBrandKit(kit); onApplyBrandKit(kit); onClose(); }} className="px-4 py-2 rounded-lg bg-blue-700 text-white font-bold">
                  {isAr ? 'تطبيق على المذكرة' : 'Apply Now'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'blocks' && (
          <div className="space-y-2.5">
            {customBlocks.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 text-slate-500">
                {isAr
                  ? 'يمكنك حفظ أي صندوق من لوحة الخصائص بزر «حفظ كقالب خاص» لإعادة استخدامه في كل ملازمك.'
                  : 'Use "Save as My Block" on any block inside the editor to build your personal reusable library.'}
              </div>
            ) : (
              customBlocks.map((tpl) => (
                <div key={tpl.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">{tpl.name}</div>
                    <div className="text-[11px] text-slate-500">{tpl.blockType}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => { onInsertCustomBlock(tpl); onClose(); }} className="px-3 py-1 rounded bg-blue-700 text-white font-bold">
                      {isAr ? 'إدراج' : 'Insert'}
                    </button>
                    <button type="button" onClick={() => onDeleteCustomBlock(tpl.id)} className="p-1.5 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'snapshots' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                value={snapLabel}
                onChange={(e) => setSnapLabel(e.target.value)}
                placeholder={isAr ? 'مثال: قبل تعديل الفصل الثالث' : 'e.g. Before editing Ch.3'}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => {
                  onCreateSnapshot(snapLabel);
                  setSnapLabel('');
                }}
                className="px-4 py-2 rounded-lg bg-blue-700 text-white font-bold shrink-0"
              >
                {isAr ? 'حفظ نقطة جديدة' : 'Save Snapshot'}
              </button>
            </div>
            {snapshots.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 text-slate-500">
                {isAr ? 'لا توجد نقاط حفظ بعد.' : 'No snapshots saved yet.'}
              </div>
            ) : (
              snapshots.map((sn) => (
                <div key={sn.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">{sn.label}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(sn.createdAt).toLocaleString()} · {sn.pageCount} {isAr ? 'صفحة' : 'pages'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreSnapshot(sn);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-400 font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'استرجاع' : 'Restore'}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </ModalShell>
  );
}
