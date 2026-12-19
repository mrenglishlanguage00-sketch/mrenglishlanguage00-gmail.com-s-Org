import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Database, Download, FileSpreadsheet, FolderPlus, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import type {
  BloomLevel,
  DifficultyLevel,
  ExamFolder,
  Question,
  QuestionBank,
  QuestionOption,
  QuestionType,
} from '../../types/exam';

interface ParsedImportRow {
  rowNum: number;
  type: QuestionType;
  stem: string;
  options: string[];
  correctRaw: string;
  marks: number;
  difficulty: DifficultyLevel;
  bloomLevel: BloomLevel;
  modelAnswer: string;
  valid: boolean;
  errorMsg?: string;
}

const VALID_BLOOM: BloomLevel[] = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'];
const ALLOWED_IMPORT_TYPES: QuestionType[] = [
  'mcq_single',
  'mcq_multi',
  'mcq_justify',
  'true_false',
  'true_false_justify',
  'fill_blank',
  'short_essay',
  'long_essay',
];

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function escapeHtmlBasic(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function BulkImportPage({
  exam,
  banks = [],
  defaultBankId = null,
  onBankCreated,
  onImported,
  onBack,
}: {
  exam: ExamFolder | null;
  banks?: QuestionBank[];
  defaultBankId?: string | null;
  onBankCreated?: (bank: QuestionBank) => void;
  onImported: (questions: Question[]) => void;
  onBack: () => void;
}) {
  const { language, dialect, apiFetch, notify, user } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const requireBank = user?.preferences?.requireBankSelection !== false;

  const [localBanks, setLocalBanks] = useState<QuestionBank[]>(banks);
  useEffect(() => {
    setLocalBanks(banks);
  }, [banks]);

  const [selectedBankId, setSelectedBankId] = useState<string>(
    defaultBankId || (!exam && banks.length === 1 ? banks[0].id : '')
  );
  const [quickBankOpen, setQuickBankOpen] = useState(false);
  const [quickBankTitle, setQuickBankTitle] = useState('');
  const [creatingBank, setCreatingBank] = useState(false);

  const [bulkShuffleMcqOptions, setBulkShuffleMcqOptions] = useState(false);

  const selectedBank = useMemo(
    () => localBanks.find((b) => b.id === selectedBankId) || null,
    [localBanks, selectedBankId]
  );

  const defaultAuthoringLang: 'ar' | 'en' =
    user?.preferences?.defaultExamLanguage || user?.preferredLanguage || language;
  const targetLang: 'ar' | 'en' = exam?.language || selectedBank?.language || defaultAuthoringLang;
  const targetDir: 'rtl' | 'ltr' = targetLang === 'en' ? 'ltr' : 'rtl';

  const SAMPLE_CSV_AR = `type,stem,opt1,opt2,opt3,opt4,correct,marks,difficulty,modelAnswer,bloom
mcq_single,ما وحدة قياس الشغل في النظام الدولي للوحدات؟,الجول,النيوتن,الواط,الأمبير,1,2,easy,الجول (J) هو وحدة قياس الشغل والطاقة.,remember
mcq_justify,تزداد مقاومة موصل فلزي بزيادة طوله عند ثبوت درجة الحرارة لأن العلاقة بينهما:,طردية,عكسية,ثابتة,تربيعية,1,2,medium,(أ) طردية — التعليل: لأن المقاومة تتناسب طردياً مع الطول وفق القانون R=ρL/A.,understand
true_false,تتحول الطاقة الكهربائية إلى حرارة عند مرور تيار في مقاومة أومية.,,,,,true,1,easy,صح — وفقاً لتأثير جول الحراري.,understand
fill_blank,تعتمد شدة الصوت على _____ الموجة الصوتية.,,,,,سعة,2,medium,سعة الموجة الصوتية.,apply
short_essay,قارن بين التوصيل على التوالي والتوصيل على التوازي من حيث شدة التيار وفرق الجهد.,,,,,"",4,medium,في التوالي تتساوى شدة التيار ويتجزأ الجهد؛ وفي التوازي يتساوى الجهد وتتجزأ شدة التيار.,analyze`;

  const SAMPLE_CSV_EN = `type,stem,opt1,opt2,opt3,opt4,correct,marks,difficulty,modelAnswer,bloom
mcq_single,What is the SI unit of mechanical work?,Joule,Newton,Watt,Ampere,1,2,easy,The Joule (J) is the SI unit of work and energy.,remember
mcq_justify,The electrical resistance of a metal wire increases with its length because the relation is:,Direct,Inverse,Constant,Quadratic,1,2,medium,(A) Direct — Justification: Resistance is directly proportional to length (R = ρL/A).,understand
true_false,Electrical energy converts to heat when current flows through an ohmic resistor.,,,,,true,1,easy,True — due to Joule heating.,understand
fill_blank,The loudness of a sound depends on the _____ of the sound wave.,,,,,amplitude,2,medium,amplitude of the sound wave.,apply
short_essay,Compare series and parallel circuits in terms of current and potential difference.,,,,,"",4,medium,In series current is constant and voltage divides; in parallel voltage is constant and current divides.,analyze`;

  const [rawText, setRawText] = useState<string>(() =>
    (exam?.language ||
      banks.find((b) => b.id === (defaultBankId || (!exam && banks.length === 1 ? banks[0].id : '')))?.language ||
      defaultAuthoringLang) === 'en'
      ? SAMPLE_CSV_EN
      : SAMPLE_CSV_AR
  );

  useEffect(() => {
    setRawText((prev) => {
      if (targetLang === 'en' && prev === SAMPLE_CSV_AR) return SAMPLE_CSV_EN;
      if (targetLang === 'ar' && prev === SAMPLE_CSV_EN) return SAMPLE_CSV_AR;
      return prev;
    });
  }, [targetLang]);

  const [submitting, setSubmitting] = useState(false);

  const handleQuickCreateBank = async () => {
    const title = quickBankTitle.trim();
    if (!title) {
      notify(isAr ? 'أدخل اسم بنك الأسئلة أولاً' : 'Enter a bank name first', 'error');
      return;
    }
    setCreatingBank(true);
    try {
      const res = await apiFetch<{ bank: QuestionBank }>('/api/question-banks', {
        method: 'POST',
        body: JSON.stringify({
          title,
          language: targetLang,
          color: '#1d4ed8',
        }),
      });
      setLocalBanks((prev) => [res.bank, ...prev.filter((b) => b.id !== res.bank.id)]);
      setSelectedBankId(res.bank.id);
      onBankCreated?.(res.bank);
      setQuickBankTitle('');
      setQuickBankOpen(false);
      notify(isAr ? `تم إنشاء بنك "${res.bank.title}" واختياره` : `Created bank "${res.bank.title}"`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bank creation failed', 'error');
    } finally {
      setCreatingBank(false);
    }
  };

  const parsedRows = useMemo<ParsedImportRow[]>(() => {
    const lines = rawText
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return [];
    const startIdx = lines[0].toLowerCase().startsWith('type,') ? 1 : 0;

    return lines.slice(startIdx).map((line, i) => {
      const cols = parseCsvLine(line);
      const candidateType = (cols[0] || 'mcq_single').toLowerCase() as QuestionType;
      const rawType: QuestionType = ALLOWED_IMPORT_TYPES.includes(candidateType) ? candidateType : 'mcq_single';
      const stem = cols[1] || '';
      const opts = [cols[2] || '', cols[3] || '', cols[4] || '', cols[5] || ''].filter(Boolean);
      const correctRaw = cols[6] || '';
      const marks = Math.max(0.5, Number(cols[7]) || 2);
      const diffRaw = (cols[8] || 'medium').toLowerCase();
      const difficulty: DifficultyLevel =
        diffRaw === 'easy' || diffRaw === 'hard' ? diffRaw : 'medium';
      const modelAnswer = cols[9] || '';
      const bloomRaw = (cols[10] || 'understand').toLowerCase() as BloomLevel;
      const bloomLevel: BloomLevel = VALID_BLOOM.includes(bloomRaw) ? bloomRaw : 'understand';

      let valid = true;
      let errorMsg = '';
      const isMcqRow = rawType === 'mcq_single' || rawType === 'mcq_multi' || rawType === 'mcq_justify';
      const parsedIndices = correctRaw
        .split(/[;|]/)
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n) && n >= 1 && n <= opts.length);

      if (!stem) {
        valid = false;
        errorMsg = isAr ? 'نص السؤال فارغ' : 'Missing stem';
      } else if (isMcqRow && opts.length < 2) {
        valid = false;
        errorMsg = isAr ? 'يلزم خياران على الأقل' : 'Needs >= 2 options';
      } else if (isMcqRow && parsedIndices.length === 0) {
        valid = false;
        errorMsg = isAr ? 'حدد رقم الإجابة الصحيحة في عمود correct' : 'Specify valid choice number in correct column';
      }

      return {
        rowNum: i + 1,
        type: rawType,
        stem,
        options: opts,
        correctRaw,
        marks,
        difficulty,
        bloomLevel,
        modelAnswer:
          modelAnswer ||
          (parsedIndices.length > 0 ? opts[parsedIndices[0] - 1] : correctRaw || stem),
        valid,
        errorMsg,
      };
    });
  }, [rawText, isAr]);

  const validRows = parsedRows.filter((r) => r.valid);

  const handleDownloadSampleCsv = () => {
    const sample = `\uFEFF${targetLang === 'en' ? SAMPLE_CSV_EN : SAMPLE_CSV_AR}\n`;
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = targetLang === 'en' ? 'exam_store_bulk_template_en.csv' : 'exam_store_bulk_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleImportSubmit = async () => {
    if (!exam && requireBank && !selectedBankId) {
      notify(
        isAr
          ? 'يرجى اختيار بنك أسئلة محدد (أو إنشاء بنك جديد) قبل تنفيذ الاستيراد.'
          : 'Please select or quick-create a Question Bank before importing.',
        'error'
      );
      return;
    }
    if (validRows.length === 0) {
      notify(isAr ? 'لا توجد أسئلة صالحة للاستيراد' : 'No valid rows to import', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const targetBankId = !exam && selectedBankId ? selectedBankId : undefined;
      const payloadQuestions = validRows.map((r, idx) => {
        const correctIndices = r.correctRaw
          .split(/[;|]/)
          .map((s) => Number(s.trim()))
          .filter((n) => !Number.isNaN(n) && n >= 1);

        const isMcqType = r.type === 'mcq_single' || r.type === 'mcq_multi' || r.type === 'mcq_justify';
        const options: QuestionOption[] | undefined = isMcqType
          ? r.options.map((optText, oIdx) => ({
              id: `opt_${Date.now()}_${idx}_${oIdx}`,
              textHtml: `<p>${escapeHtmlBasic(optText)}</p>`,
              isCorrect: correctIndices.includes(oIdx + 1),
            }))
          : undefined;

        const isTrue =
          r.correctRaw.toLowerCase() === 'true' ||
          r.correctRaw === '1' ||
          r.correctRaw === 'صح';

        return {
          examId: exam?.id,
          bankId: targetBankId,
          sectionId: exam?.sections[0]?.id,
          type: r.type,
          stemHtml: `<p>${escapeHtmlBasic(r.stem)}</p>`,
          marks: r.marks,
          difficulty: r.difficulty,
          bloomLevel: r.bloomLevel,
          subject: exam?.subject || selectedBank?.subject || (targetLang === 'en' ? 'General' : 'عام'),
          gradeLevel: exam?.gradeLevel || selectedBank?.gradeLevel || '',
          language: targetLang,
          tags: ['bulk-import'],
          options,
          lockOptionOrder: isMcqType ? !bulkShuffleMcqOptions : undefined,
          correctBoolean:
            r.type === 'true_false' || r.type === 'true_false_justify' ? isTrue : undefined,
          modelAnswerHtml: `<p>${escapeHtmlBasic(r.modelAnswer)}</p>`,
        };
      });

      const res = await apiFetch<{ questions: Question[] }>('/api/questions/bulk', {
        method: 'POST',
        body: JSON.stringify({
          examId: exam?.id,
          bankId: targetBankId,
          sectionId: exam?.sections[0]?.id,
          items: payloadQuestions,
        }),
      });

      onImported(res.questions || []);
      notify(
        isAr
          ? `تم استيراد ${res.questions.length} سؤالاً بنجاح`
          : `Successfully imported ${res.questions.length} questions`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk import failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Open Architectural Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <BackIcon className="w-4 h-4" />
            <span>{pickDialect(dialect, 'رجوع', 'رجوع', 'Back')}</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(dialect, 'الاستيراد الجماعي للأسئلة (CSV / Excel)', 'استيراد أسئلة بالجملة (CSV / Excel)', 'Bulk Question Import (CSV / Excel)')}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {exam
                ? `${pickDialect(dialect, 'الوجهة: مجلد امتحان', 'هيتحفظ في امتحان:', 'Target Exam:')} ${exam.title}`
                : selectedBank
                ? `${pickDialect(dialect, 'الوجهة: بنك الأسئلة', 'هيتحفظ في بنك:', 'Target Bank:')} ${selectedBank.title}`
                : pickDialect(dialect, 'الوجهة: أرشيف الأسئلة العام', 'هيتحفظ في الأرشيف العام', 'Target: General Question Archive')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{pickDialect(dialect, 'تحميل ملف نموذج CSV جاهز', 'نزّل نموذج CSV جاهز', 'Download Sample CSV')}</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-800 text-white cursor-pointer hover:bg-slate-800 transition-colors">
            <Upload className="w-4 h-4" />
            <span>{pickDialect(dialect, 'رفع ملف CSV', 'ارفع ملف CSV', 'Upload CSV File')}</span>
            <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      {/* Unified Architectural Import Workbench */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
        {/* Target Question Bank Selector */}
        {!exam && (
          <div className="p-5 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Database className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>
                  {requireBank
                    ? pickDialect(
                        dialect,
                        'حفظ الأسئلة المستوردة داخل بنك الأسئلة (إلزامي):',
                        'احفظ الأسئلة المستوردة جوه بنك الأسئلة (مطلوب):',
                        'Target Question Bank (Required):'
                      )
                    : pickDialect(dialect, 'حفظ الأسئلة المستوردة داخل بنك:', 'احفظ الأسئلة جوه بنك:', 'Assign Imported Questions to Bank:')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(e.target.value)}
                  className={`px-3 py-2 text-xs rounded-lg border bg-white dark:bg-slate-950 min-w-[240px] ${
                    requireBank && !selectedBankId
                      ? 'border-amber-500 ring-1 ring-amber-400/40'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <option value="">
                    {requireBank
                      ? pickDialect(dialect, '— اختر بنك الأسئلة (إلزامي) —', '— اختار بنك الأسئلة (مطلوب) —', '— Select a Question Bank (Required) —')
                      : pickDialect(dialect, 'الأرشيف العام (بدون ربط ببنك محدد)', 'الأرشيف العام (من غير بنك معين)', 'General Archive (Unassigned)')}
                  </option>
                  {localBanks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} {b.subject ? `— ${b.subject}` : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setQuickBankOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  <span>{pickDialect(dialect, 'بنك جديد', 'بنك جديد', 'New Bank')}</span>
                </button>
              </div>
            </div>

            {quickBankOpen && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <input
                  type="text"
                  value={quickBankTitle}
                  onChange={(e) => setQuickBankTitle(e.target.value)}
                  placeholder={pickDialect(dialect, 'اسم بنك الأسئلة الجديد...', 'اكتب اسم بنك الأسئلة الجديد...', 'New question bank name...')}
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="button"
                  disabled={creatingBank}
                  onClick={handleQuickCreateBank}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
                >
                  {creatingBank ? '...' : pickDialect(dialect, 'إنشاء واختيار', 'أنشئ واختاره', 'Create & Select')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Paste / Edit CSV Area */}
        <div className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <FileSpreadsheet className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>
                {pickDialect(
                  dialect,
                  'الصق بيانات الأسئلة أو حمّل ملف CSV (UTF-8)',
                  'الزق بيانات الأسئلة أو ارفع ملف CSV (UTF-8)',
                  'Paste CSV Rows or Upload UTF-8 CSV File'
                )}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">
              type,stem,opt1,opt2,opt3,opt4,correct,marks,difficulty,modelAnswer,bloom
            </span>
          </div>
          <textarea
            dir={targetDir}
            rows={8}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full p-3.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 leading-relaxed"
          />
        </div>

        {/* Live Preview Ledger */}
        <div>
          <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold text-slate-950 dark:text-white tabular-nums">
              {pickDialect(
                dialect,
                `معاينة الأسئلة الجاهزة للاستيراد (${validRows.length} صالح من ${parsedRows.length})`,
                `معاينة الأسئلة الجاهزة للاستيراد (${validRows.length} سليم من ${parsedRows.length})`,
                `Import Preview (${validRows.length} valid of ${parsedRows.length})`
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {isAr ? 'ترتيب اختيارات الأسئلة المستوردة في النماذج:' : 'Imported MCQ Option Order:'}
                </span>
                <button
                  type="button"
                  onClick={() => setBulkShuffleMcqOptions(false)}
                  className={`px-2 py-0.5 rounded font-bold transition-colors ${
                    !bulkShuffleMcqOptions
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'لا — ثابت (افتراضي)' : 'No — Fixed (Default)'}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkShuffleMcqOptions(true)}
                  className={`px-2 py-0.5 rounded font-bold transition-colors ${
                    bulkShuffleMcqOptions
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'نعم — عشوائي' : 'Yes — Shuffle'}
                </button>
              </div>
              <button
                type="button"
                disabled={submitting || validRows.length === 0 || (!exam && requireBank && !selectedBankId)}
                onClick={handleImportSubmit}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? '...'
                    : pickDialect(
                        dialect,
                        `استيراد ${validRows.length} سؤالاً الآن`,
                        `استورد ${validRows.length} سؤال دلوقتي`,
                        `Import ${validRows.length} Questions`
                      )}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3 text-start w-12">#</th>
                  <th className="p-3 text-start">{pickDialect(dialect, 'النوع', 'النوع', 'Type')}</th>
                  <th className="p-3 text-start">{pickDialect(dialect, 'رأس السؤال', 'نص السؤال', 'Question Stem')}</th>
                  <th className="p-3 text-start">{pickDialect(dialect, 'الاختيارات / الإجابة', 'الاختيارات / المفتاح', 'Options / Key')}</th>
                  <th className="p-3 text-start">{pickDialect(dialect, 'بلوم', 'بلوم', 'Bloom')}</th>
                  <th className="p-3 text-start">{pickDialect(dialect, 'الدرجة', 'الدرجة', 'Marks')}</th>
                  <th className="p-3 text-start">{pickDialect(dialect, 'الحالة', 'الحالة', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {parsedRows.map((row) => (
                  <tr key={row.rowNum} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="p-3 font-mono tabular-nums">{row.rowNum}</td>
                    <td className="p-3 font-mono">{row.type}</td>
                    <td dir={targetDir} className="p-3 max-w-xs truncate">{row.stem}</td>
                    <td dir={targetDir} className="p-3 max-w-xs truncate text-slate-500">
                      {row.options.length > 0 ? `${row.options.length} opts (${row.correctRaw})` : row.correctRaw || 'Essay'}
                    </td>
                    <td className="p-3 font-mono text-slate-500">{row.bloomLevel}</td>
                    <td className="p-3 tabular-nums">{row.marks}</td>
                    <td className="p-3">
                      {row.valid ? (
                        <span className="text-emerald-600 font-semibold">{pickDialect(dialect, 'جاهز', 'تمام', 'Valid')}</span>
                      ) : (
                        <span className="text-red-600 font-semibold">{row.errorMsg}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
