import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Database, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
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
  'true_false',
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
  onImported,
  onBack,
}: {
  exam: ExamFolder | null;
  banks?: QuestionBank[];
  defaultBankId?: string | null;
  onImported: (questions: Question[]) => void;
  onBack: () => void;
}) {
  const { language, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [selectedBankId, setSelectedBankId] = useState<string>(defaultBankId || '');
  const [rawText, setRawText] = useState<string>(
    `type,stem,opt1,opt2,opt3,opt4,correct,marks,difficulty,modelAnswer,bloom
mcq_single,ما وحدة قياس الشغل في النظام الدولي للوحدات؟,الجول,النيوتن,الواط,الأمبير,1,2,easy,الجول (J) هو وحدة قياس الشغل والطاقة.,remember
true_false,تتحول الطاقة الكهربائية إلى حرارة عند مرور تيار في مقاومة أومية.,,,,,true,1,easy,صح — وفقاً لتأثير جول الحراري.,understand
fill_blank,تعتمد شدة الصوت على _____ الموجة الصوتية.,,,,,سعة,2,medium,سعة الموجة الصوتية.,apply
short_essay,قارن بين التوصيل على التوالي والتوصيل على التوازي من حيث شدة التيار وفرق الجهد.,,,,,"",4,medium,في التوالي تتساوى شدة التيار ويتجزأ الجهد؛ وفي التوازي يتساوى الجهد وتتجزأ شدة التيار.,analyze`
  );
  const [submitting, setSubmitting] = useState(false);

  const selectedBank = useMemo(
    () => banks.find((b) => b.id === selectedBankId) || null,
    [banks, selectedBankId]
  );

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
      if (!stem) {
        valid = false;
        errorMsg = isAr ? 'نص السؤال فارغ' : 'Missing stem';
      } else if (
        (rawType === 'mcq_single' || rawType === 'mcq_multi') &&
        opts.length < 2
      ) {
        valid = false;
        errorMsg = isAr ? 'يلزم خياران على الأقل' : 'Needs >= 2 options';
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
          (opts[Math.max(0, (Number(correctRaw) || 1) - 1)] || correctRaw || stem),
        valid,
        errorMsg,
      };
    });
  }, [rawText, isAr]);

  const validRows = parsedRows.filter((r) => r.valid);

  const handleDownloadSampleCsv = () => {
    const sample =
      `\uFEFFtype,stem,opt1,opt2,opt3,opt4,correct,marks,difficulty,modelAnswer,bloom\n` +
      `mcq_single,"ما وحدة قياس القوة في النظام الدولي؟","النيوتن","الجول","الواط","الباسكال",1,2,easy,"وحدة قياس القوة هي النيوتن (N)",remember\n` +
      `mcq_multi,"اختر الوحدات الأساسية في النظام الدولي (إجابتان):","المتر","النيوتن","الكيلوجرام","الجول","1;3",3,medium,"المتر والكيلوجرام من الوحدات الأساسية",understand\n` +
      `true_false,"تتناسب شدة التيار الكهربائي طردياً مع فرق الجهد عند ثبوت درجة الحرارة.",,,,,"true",1,easy,"صح — وفقاً لقانون أوم",understand\n` +
      `fill_blank,"القوة المحصلة تساوي حاصل ضرب الكتلة في _____.",,,,,"التسارع",2,easy,"التسارع (a)",apply\n` +
      `short_essay,"عرّف الطاقة الحركية واكتب علاقتها الرياضية.",,,,,"",,3,medium,"هي الطاقة التي يمتلكها الجسم بسبب حركته وتساوي نصف الكتلة في مربع السرعة",analyze\n`;
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exam_store_bulk_template.csv';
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

        const options: QuestionOption[] | undefined =
          r.type === 'mcq_single' || r.type === 'mcq_multi'
            ? r.options.map((optText, oIdx) => ({
                id: `opt_${Date.now()}_${idx}_${oIdx}`,
                textHtml: `<p>${escapeHtmlBasic(optText)}</p>`,
                isCorrect:
                  correctIndices.length > 0 ? correctIndices.includes(oIdx + 1) : oIdx === 0,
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
          subject: exam?.subject || selectedBank?.subject || 'General',
          gradeLevel: exam?.gradeLevel || selectedBank?.gradeLevel || '',
          language: exam?.language || selectedBank?.language || language,
          tags: ['bulk-import'],
          options,
          correctBoolean: r.type === 'true_false' ? isTrue : undefined,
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
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <BackIcon className="w-4 h-4" />
            <span>{isAr ? 'رجوع' : 'Back'}</span>
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-950 dark:text-white">
              {isAr ? 'الاستيراد الجماعي للأسئلة (CSV / Excel)' : 'Bulk Question Import (CSV / Excel)'}
            </h1>
            <div className="text-xs text-slate-500">
              {exam
                ? `${isAr ? 'الوجهة: مجلد امتحان' : 'Target Exam:'} ${exam.title}`
                : selectedBank
                ? `${isAr ? 'الوجهة: بنك الأسئلة' : 'Target Bank:'} ${selectedBank.title}`
                : isAr
                ? 'الوجهة: أرشيف الأسئلة العام'
                : 'Target: General Question Archive'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تحميل ملف نموذج CSV جاهز' : 'Download Sample CSV'}</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-800 text-white cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{isAr ? 'رفع ملف CSV' : 'Upload CSV File'}</span>
            <input type="file" accept=".csv,.txt" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      {/* Target Question Bank Selector (when importing to Question Banks) */}
      {!exam && banks.length > 0 && (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
            <Database className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{isAr ? 'حفظ الأسئلة المستوردة مباشرة داخل بنك:' : 'Assign Imported Questions to Bank:'}</span>
          </div>
          <select
            value={selectedBankId}
            onChange={(e) => setSelectedBankId(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-w-[240px]"
          >
            <option value="">
              {isAr ? 'الأرشيف العام (بدون ربط ببنك محدد)' : 'General Archive (Unassigned)'}
            </option>
            {banks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} {b.subject ? `— ${b.subject}` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Paste / Edit Area */}
      <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FileSpreadsheet className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{isAr ? 'الصق بيانات الأسئلة أو حمّل ملف CSV (UTF-8)' : 'Paste CSV Rows or Upload UTF-8 CSV File'}</span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            type,stem,opt1,opt2,opt3,opt4,correct,marks,difficulty,modelAnswer,bloom
          </span>
        </div>
        <textarea
          dir="auto"
          rows={8}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          className="w-full p-3.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 leading-relaxed"
        />
      </div>

      {/* Live Preview Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-bold tabular-nums">
            {isAr
              ? `معاينة الأسئلة الجاهزة للاستيراد (${validRows.length} صالح من ${parsedRows.length})`
              : `Import Preview (${validRows.length} valid of ${parsedRows.length})`}
          </div>
          <button
            type="button"
            disabled={submitting || validRows.length === 0}
            onClick={handleImportSubmit}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {submitting
                ? '...'
                : isAr
                ? `استيراد ${validRows.length} سؤالاً الآن`
                : `Import ${validRows.length} Questions`}
            </span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 text-start w-12">#</th>
                <th className="p-3 text-start">{isAr ? 'النوع' : 'Type'}</th>
                <th className="p-3 text-start">{isAr ? 'رأس السؤال' : 'Question Stem'}</th>
                <th className="p-3 text-start">{isAr ? 'الاختيارات / الإجابة' : 'Options / Key'}</th>
                <th className="p-3 text-start">{isAr ? 'بلوم' : 'Bloom'}</th>
                <th className="p-3 text-start">{isAr ? 'الدرجة' : 'Marks'}</th>
                <th className="p-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {parsedRows.map((row) => (
                <tr key={row.rowNum}>
                  <td className="p-3 font-mono tabular-nums">{row.rowNum}</td>
                  <td className="p-3 font-mono">{row.type}</td>
                  <td className="p-3 max-w-xs truncate">{row.stem}</td>
                  <td className="p-3 max-w-xs truncate text-slate-500">
                    {row.options.length > 0 ? `${row.options.length} opts (${row.correctRaw})` : row.correctRaw || 'Essay'}
                  </td>
                  <td className="p-3 font-mono text-slate-500">{row.bloomLevel}</td>
                  <td className="p-3 tabular-nums">{row.marks}</td>
                  <td className="p-3">
                    {row.valid ? (
                      <span className="text-emerald-600 font-semibold">{isAr ? 'جاهز' : 'Valid'}</span>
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
  );
}
