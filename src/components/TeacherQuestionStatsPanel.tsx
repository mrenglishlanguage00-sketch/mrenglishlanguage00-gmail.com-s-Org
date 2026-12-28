import React, { useMemo, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, ArrowUpRight } from 'lucide-react';
import {
  getBloomLabel,
  getDifficultyLabel,
  getQuestionTypeLabel,
  pickDialect,
} from '../i18n/translations';
import type {
  BloomLevel,
  DifficultyLevel,
  ExamFolder,
  Question,
  QuestionBank,
  QuestionType,
  UiDialect,
} from '../types/exam';

interface TeacherQuestionStatsPanelProps {
  questions: Question[];
  exams: ExamFolder[];
  banks: QuestionBank[];
  dialect: UiDialect;
  onInspectFilter?: (filter: {
    difficulty?: DifficultyLevel | 'all';
    bloom?: BloomLevel | 'all';
    type?: QuestionType | 'all';
    bankId?: string | null;
    examId?: string | null;
  }) => void;
  onCreateFirst?: () => void;
}

const BLOOM_ORDER: BloomLevel[] = [
  'remember',
  'understand',
  'apply',
  'analyze',
  'evaluate',
  'create',
];

const BLOOM_COLORS: Record<BloomLevel, string> = {
  remember: '#64748b',
  understand: '#2563eb',
  apply: '#0d9488',
  analyze: '#0284c7',
  evaluate: '#d97706',
  create: '#be123c',
};

const DIFF_ORDER: DifficultyLevel[] = ['easy', 'medium', 'hard'];

const DIFF_META: Record<DifficultyLevel, { color: string; track: string }> = {
  easy: { color: '#059669', track: '#d1fae5' },
  medium: { color: '#d97706', track: '#fef3c7' },
  hard: { color: '#dc2626', track: '#fee2e2' },
};

const TYPE_PALETTE = [
  '#1d4ed8',
  '#0f766e',
  '#0369a1',
  '#334155',
  '#b45309',
  '#be123c',
  '#475569',
];

export function TeacherQuestionStatsPanel({
  questions,
  exams,
  banks,
  dialect,
  onInspectFilter,
  onCreateFirst,
}: TeacherQuestionStatsPanelProps) {
  const isAr = dialect !== 'en';
  const [scope, setScope] = useState<'all' | 'exam' | 'bank'>('all');
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [showAllTypes, setShowAllTypes] = useState(false);

  const scopedQuestions = useMemo(() => {
    if (scope === 'exam' && selectedExamId) {
      return questions.filter((q) => q.examId === selectedExamId);
    }
    if (scope === 'bank' && selectedBankId) {
      return questions.filter((q) => q.bankId === selectedBankId);
    }
    return questions;
  }, [questions, scope, selectedExamId, selectedBankId]);

  const total = scopedQuestions.length;

  // 1. Difficulty distribution
  const difficultyStats = useMemo(() => {
    const counts: Record<DifficultyLevel, number> = { easy: 0, medium: 0, hard: 0 };
    for (const q of scopedQuestions) {
      const key: DifficultyLevel =
        q.difficulty === 'easy' || q.difficulty === 'hard' ? q.difficulty : 'medium';
      counts[key] += 1;
    }
    return DIFF_ORDER.map((level) => ({
      level,
      label: getDifficultyLabel(level, dialect),
      count: counts[level],
      pct: total > 0 ? Math.round((counts[level] / total) * 100) : 0,
      color: DIFF_META[level].color,
    }));
  }, [scopedQuestions, total, dialect]);

  // SVG Donut math
  const donutSegments = useMemo(() => {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return difficultyStats.map((seg) => {
      const fraction = total > 0 ? seg.count / total : 0;
      const dash = fraction * circumference;
      const item = {
        ...seg,
        radius,
        circumference,
        dasharray: `${dash} ${Math.max(0, circumference - dash)}`,
        dashoffset: -offset,
      };
      offset += dash;
      return item;
    });
  }, [difficultyStats, total]);

  // 2. Bloom's Taxonomy distribution
  const bloomStats = useMemo(() => {
    const counts: Record<BloomLevel, number> = {
      remember: 0,
      understand: 0,
      apply: 0,
      analyze: 0,
      evaluate: 0,
      create: 0,
    };
    for (const q of scopedQuestions) {
      const key: BloomLevel = BLOOM_ORDER.includes(q.bloomLevel) ? q.bloomLevel : 'understand';
      counts[key] += 1;
    }
    const maxCount = Math.max(1, ...Object.values(counts));
    const higherOrderCount = counts.analyze + counts.evaluate + counts.create;
    const higherOrderPct = total > 0 ? Math.round((higherOrderCount / total) * 100) : 0;
    return {
      rows: BLOOM_ORDER.map((level) => ({
        level,
        label: getBloomLabel(level, dialect),
        count: counts[level],
        pct: total > 0 ? Math.round((counts[level] / total) * 100) : 0,
        barPct: total > 0 ? Math.max(counts[level] > 0 ? 4 : 0, Math.round((counts[level] / maxCount) * 100)) : 0,
        color: BLOOM_COLORS[level],
        isHigher: level === 'analyze' || level === 'evaluate' || level === 'create',
      })),
      higherOrderCount,
      higherOrderPct,
    };
  }, [scopedQuestions, total, dialect]);

  // 3. Question types distribution
  const typeStats = useMemo(() => {
    const map = new Map<QuestionType, number>();
    for (const q of scopedQuestions) {
      map.set(q.type, (map.get(q.type) || 0) + 1);
    }
    const sorted = Array.from(map.entries())
      .map(([type, count]) => ({
        type,
        label: getQuestionTypeLabel(type, dialect),
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const maxCount = Math.max(1, sorted[0]?.count || 1);
    const visible = showAllTypes ? sorted : sorted.slice(0, 6);
    const hiddenItems = showAllTypes ? [] : sorted.slice(6);
    const hiddenCount = hiddenItems.reduce((sum, item) => sum + item.count, 0);

    return {
      totalTypes: sorted.length,
      visible: visible.map((item, idx) => ({
        ...item,
        barPct: Math.max(item.count > 0 ? 4 : 0, Math.round((item.count / maxCount) * 100)),
        color: TYPE_PALETTE[idx % TYPE_PALETTE.length],
      })),
      hiddenCount,
      hiddenPct: total > 0 ? Math.round((hiddenCount / total) * 100) : 0,
      hiddenTypeCount: hiddenItems.length,
    };
  }, [scopedQuestions, total, showAllTypes, dialect]);

  // Aggregate total marks in current scope
  const totalMarks = useMemo(
    () => scopedQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0),
    [scopedQuestions]
  );

  const handleScopeChange = (next: 'all' | 'exam' | 'bank') => {
    setScope(next);
    if (next === 'exam' && !selectedExamId && exams[0]) {
      setSelectedExamId(exams[0].id);
    }
    if (next === 'bank' && !selectedBankId && banks[0]) {
      setSelectedBankId(banks[0].id);
    }
  };

  return (
    <section
      aria-label={pickDialect(
        dialect,
        'إحصائيات وتوزيع الأسئلة',
        'تحليل وتوزيع الأسئلة',
        'Question Distribution Analytics'
      )}
      className="rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 overflow-hidden"
    >
      {/* Header Toolbar */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(
                dialect,
                'تحليل توزيع الأسئلة البصري',
                'توزيع الأسئلة ومستوياتها',
                'Question Distribution Analytics'
              )}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {total}{' '}
            {pickDialect(dialect, 'سؤالاً', 'سؤال', 'questions')}
            {' · '}
            {typeStats.totalTypes}{' '}
            {pickDialect(dialect, 'نمط سؤال نشط', 'نوع سؤال', 'active types')}
            {' · '}
            {Math.round(totalMarks * 10) / 10}{' '}
            {pickDialect(dialect, 'إجمالي الدرجات', 'إجمالي الدرجات', 'total marks')}
            {' · '}
            {bloomStats.higherOrderPct}%{' '}
            {pickDialect(dialect, 'مهارات تفكير عليا', 'تفكير عليا', 'higher-order thinking')}
          </p>
        </div>

        {/* Interactive Scope Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            role="tablist"
          >
            {(
              [
                { id: 'all', ar: 'كل الأسئلة', eg: 'كل الأسئلة', en: 'All' },
                { id: 'exam', ar: 'امتحان محدد', eg: 'امتحان', en: 'By Exam' },
                { id: 'bank', ar: 'بنك محدد', eg: 'بنك', en: 'By Bank' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={scope === tab.id}
                disabled={(tab.id === 'exam' && exams.length === 0) || (tab.id === 'bank' && banks.length === 0)}
                onClick={() => handleScopeChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                  scope === tab.id
                    ? 'bg-white dark:bg-[#0D1526] text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {pickDialect(dialect, tab.ar, tab.eg, tab.en)}
              </button>
            ))}
          </div>

          {scope === 'exam' && exams.length > 0 && (
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              aria-label={isAr ? 'اختر مجلد الامتحان' : 'Select exam folder'}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 max-w-[220px]"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          )}

          {scope === 'bank' && banks.length > 0 && (
            <select
              value={selectedBankId}
              onChange={(e) => setSelectedBankId(e.target.value)}
              aria-label={isAr ? 'اختر بنك الأسئلة' : 'Select question bank'}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 max-w-[220px]"
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Empty State */}
      {total === 0 ? (
        <div className="px-6 py-12 text-center space-y-3">
          <BarChart3 className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {pickDialect(
              dialect,
              'لا توجد أسئلة ضمن هذا النطاق لعرض التحليل البصري بعد.',
              'لسه مفيش أسئلة في الاختيار ده عشان نعرضلك توزيعها.',
              'No questions in this scope yet to visualize.'
            )}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {pickDialect(
              dialect,
              'أضف أسئلة داخل أي مجلد امتحان أو بنك أسئلة ليظهر تلقائياً توزيع الصعوبة ومستويات بلوم والأنماط.',
              'ضيف أسئلة في أي امتحان أو بنك وهتلاقي الرسم البياني اتحدّث فوراً.',
              'Add questions to any exam folder or bank to populate difficulty, Bloom taxonomy, and type breakdowns.'
            )}
          </p>
          {onCreateFirst && (
            <button
              type="button"
              onClick={onCreateFirst}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
            >
              {pickDialect(dialect, 'الانتقال لإضافة سؤال', 'ابدأ بإضافة سؤال', 'Go to Add Questions')}
            </button>
          )}
        </div>
      ) : (
        /* Three-Column Flat Editorial Grid with Hairline Dividers (No Nested Cards) */
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          {/* Column 1: Difficulty Level Donut (4 cols) */}
          <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {pickDialect(dialect, 'مستوى الصعوبة', 'مستوى الصعوبة', 'Difficulty Level')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {pickDialect(
                  dialect,
                  'التوازن بين الأسئلة السهلة والمتوسطة والصعبة',
                  'توازن الأسئلة بين السهل والمتوسط والصعب',
                  'Balance across easy, medium, and hard items'
                )}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
              <div className="relative w-36 h-36 shrink-0">
                <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label={isAr ? 'رسم دائري لتوزيع الصعوبة' : 'Difficulty distribution donut chart'}>
                  <circle
                    cx="70"
                    cy="70"
                    r="56"
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="16"
                  />
                  {donutSegments.map((seg) =>
                    seg.count > 0 ? (
                      <circle
                        key={seg.level}
                        cx="70"
                        cy="70"
                        r={seg.radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                        strokeLinecap="butt"
                        className="transition-opacity duration-200 hover:opacity-80 cursor-pointer"
                        onClick={() => onInspectFilter?.({ difficulty: seg.level })}
                      >
                        <title>{`${seg.label}: ${seg.count} (${seg.pct}%)`}</title>
                      </circle>
                    ) : null
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-2xl font-bold text-slate-950 dark:text-white tabular-nums leading-none">
                    {total}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {pickDialect(dialect, 'سؤال', 'سؤال', 'items')}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2.5">
                {difficultyStats.map((seg) => (
                  <button
                    key={seg.level}
                    type="button"
                    onClick={() => onInspectFilter?.({ difficulty: seg.level })}
                    className="w-full flex items-center justify-between gap-3 py-1.5 px-2 -mx-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/70 transition-colors text-start group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {seg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs tabular-nums shrink-0">
                      <span className="font-bold text-slate-950 dark:text-white">{seg.count}</span>
                      <span className="text-slate-500 dark:text-slate-400 w-9 text-end">{seg.pct}%</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-blue-600 transition-colors" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Segmented proportion strip */}
            <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800" aria-hidden="true">
              {difficultyStats.map((seg) =>
                seg.count > 0 ? (
                  <div
                    key={seg.level}
                    style={{
                      width: `${(seg.count / total) * 100}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                ) : null
              )}
            </div>
          </div>

          {/* Column 2: Bloom's Taxonomy Horizontal Bars (4 cols) */}
          <div className="lg:col-span-4 p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {pickDialect(
                    dialect,
                    'مستويات بلوم المعرفية',
                    'هرم بلوم للمهارات',
                    "Bloom's Taxonomy Levels"
                  )}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {bloomStats.higherOrderCount}{' '}
                  {pickDialect(dialect, 'سؤال تحليل/تقويم/إبداع', 'سؤال تفكير عليا', 'higher-order items')}
                  {' · '}
                  {bloomStats.higherOrderPct}%
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {bloomStats.rows.map((row) => (
                <button
                  key={row.level}
                  type="button"
                  onClick={() => onInspectFilter?.({ bloom: row.level })}
                  className="w-full text-start space-y-1 group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-950 dark:text-white">{row.count}</strong> · {row.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200 group-hover:opacity-85"
                      style={{
                        width: `${row.barPct}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Column 3: Question Types Distribution (4 cols) */}
          <div className="lg:col-span-4 p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {pickDialect(dialect, 'توزيع أنماط الأسئلة', 'أنواع الأسئلة المستخدمة', 'Question Types')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {typeStats.totalTypes}{' '}
                  {pickDialect(dialect, 'نمطاً مختلفاً في هذا النطاق', 'نوع مختلف', 'distinct formats')}
                </p>
              </div>
              {typeStats.totalTypes > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllTypes((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>
                    {showAllTypes
                      ? pickDialect(dialect, 'إخفاء', 'أقل', 'Less')
                      : pickDialect(dialect, `الكل (${typeStats.totalTypes})`, `الكل (${typeStats.totalTypes})`, `All (${typeStats.totalTypes})`)}
                  </span>
                  {showAllTypes ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>

            <div className={`space-y-2.5 ${showAllTypes ? 'max-h-72 overflow-y-auto pe-1' : ''}`}>
              {typeStats.visible.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onInspectFilter?.({ type: item.type })}
                  className="w-full text-start space-y-1 group"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                      <strong className="text-slate-950 dark:text-white">{item.count}</strong> · {item.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200 group-hover:opacity-85"
                      style={{
                        width: `${item.barPct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </button>
              ))}

              {!showAllTypes && typeStats.hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllTypes(true)}
                  className="w-full pt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                >
                  <span>
                    {pickDialect(
                      dialect,
                      `+${typeStats.hiddenTypeCount} أنماط أخرى`,
                      `+${typeStats.hiddenTypeCount} أنواع تانية`,
                      `+${typeStats.hiddenTypeCount} more types`
                    )}
                  </span>
                  <span className="font-mono tabular-nums">
                    {typeStats.hiddenCount} · {typeStats.hiddenPct}%
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
