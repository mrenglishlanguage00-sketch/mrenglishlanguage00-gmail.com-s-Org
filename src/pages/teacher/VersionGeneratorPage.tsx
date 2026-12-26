import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookmarkCheck, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Download, FileDown, FileKey2, FileText, Grid, Layers, Lock, Pin, Printer, RefreshCw, ShieldCheck, Shuffle, Sparkles, X, XCircle } from 'lucide-react';
import { A4AnswerKeyRenderer, A4BubbleSheetRenderer, A4EssayBookletRenderer, A4ExamRenderer } from '../../components/A4PaperRenderer';
import { useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import { exportExamVersionToDocx } from '../../lib/docxExport';
import { exportA4ContainerToPdf } from '../../lib/pdfExport';
import { buildExamBarcodeCode } from '../../lib/barcode';
import { analyzeExamComposition, cleanHtmlToPlainText, generateExamVersions } from '../../lib/examEngine';
import { computeOmrSheetLayout } from '../../lib/omrLayout';
import type {
  EssayPaperStyle,
  ExamExportRecord,
  ExamFolder,
  ExamVersion,
  GenerationConfig,
  GenerationStrategy,
  Question,
  VersionNamingScheme,
} from '../../types/exam';

export function VersionGeneratorPage({
  exam,
  examQuestions,
  bankQuestions: _bankQuestions,
  savedVersions,
  onVersionsSaved,
  onExportArchived,
  onToggleLockExam,
  onBack,
}: {
  exam: ExamFolder;
  examQuestions: Question[];
  bankQuestions: Question[];
  savedVersions: ExamVersion[];
  onVersionsSaved: (versions: ExamVersion[]) => void;
  onExportArchived?: (record: ExamExportRecord) => void;
  onToggleLockExam?: (exam: ExamFolder) => Promise<void> | void;
  onBack: () => void;
}) {
  const { language, dialect, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [count, setCount] = useState<number>(Math.max(3, savedVersions.length || 3));
  const [namingScheme, setNamingScheme] = useState<VersionNamingScheme>(
    exam.language === 'ar' ? 'arabic_letters' : 'latin_letters'
  );
  const [customLabelsText, setCustomLabelsText] = useState('نموذج 1، نموذج 2، نموذج 3');
  const [strategy, setStrategy] = useState<GenerationStrategy>('hybrid');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [shufflePassageSubQuestions, setShufflePassageSubQuestions] = useState(true);
  const [preserveDifficulty, setPreserveDifficulty] = useState(true);
  const [preserveTotalMarks, setPreserveTotalMarks] = useState(true);
  const [preventRepeats, setPreventRepeats] = useState(true);
  const [antiStreakGuard, setAntiStreakGuard] = useState(true);
  const [keepPassageGroupsTogether, setKeepPassageGroupsTogether] = useState(true);
  const [lockedQuestionIds, setLockedQuestionIds] = useState<string[]>([]);
  const [pinPanelOpen, setPinPanelOpen] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [baseSeed, setBaseSeed] = useState('');

  const [versions, setVersions] = useState<ExamVersion[]>(savedVersions);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'exam' | 'key' | 'bubble' | 'essay_booklet' | 'bundle'>('exam');
  const [essayPagesCount, setEssayPagesCount] = useState<number>(2);
  const [essayPaperStyle, setEssayPaperStyle] = useState<EssayPaperStyle>('lined');
  const [generating, setGenerating] = useState(false);
  const [reseedingIdx, setReseedingIdx] = useState<number | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfDpi, setPdfDpi] = useState<200 | 300>(300);
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number } | null>(null);
  const a4OutputRef = useRef<HTMLDivElement | null>(null);
  const activeVersion = versions[selectedIdx] || null;

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyPayloadInput, setVerifyPayloadInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    status: string;
    examTitle?: string;
    versionLabel?: string;
    seed?: number;
    questionCount?: number;
    totalMarks?: number;
    integrityDigest?: string;
    messageAr: string;
    messageEn: string;
  } | null>(null);

  const composition = useMemo(() => analyzeExamComposition(examQuestions), [examQuestions]);

  useEffect(() => {
    if (!composition.hasChoices && strategy === 'shuffle_options') {
      setStrategy('shuffle_questions');
    }
    if (!composition.hasChoices) {
      setShuffleOptions(false);
    }
    if (!composition.hasObjective && viewMode === 'bubble') {
      setViewMode('exam');
    }
  }, [composition.hasChoices, composition.hasObjective, strategy, viewMode]);

  const handleStrategySelect = (nextStrategy: GenerationStrategy) => {
    setStrategy(nextStrategy);
    if (nextStrategy === 'hybrid') {
      setShuffleQuestions(true);
      if (composition.hasChoices) setShuffleOptions(true);
    } else if (nextStrategy === 'shuffle_questions') {
      setShuffleQuestions(true);
      setShuffleOptions(false);
    } else if (nextStrategy === 'shuffle_options') {
      setShuffleQuestions(false);
      if (composition.hasChoices) setShuffleOptions(true);
    } else {
      setStrategy('shuffle_questions');
      setShuffleQuestions(true);
      setShuffleOptions(false);
    }
  };

  const logSecurityEvent = (
    action: 'EXAM_PRINTED' | 'EXAM_EXPORTED_DOCX' | 'EXAM_EXPORTED_PDF' | 'ANSWER_KEY_VIEWED' | 'OMR_SHEET_PRINTED',
    details: string
  ) => {
    apiFetch('/api/security/log-event', {
      method: 'POST',
      body: JSON.stringify({ action, examId: exam.id, details }),
    }).catch(() => {
      // Non-blocking audit telemetry
    });
  };

  const [archivingSnapshot, setArchivingSnapshot] = useState(false);

  const archiveExportSnapshot = async (
    exportFormat: 'pdf' | 'docx' | 'print' | 'snapshot',
    silent = true
  ) => {
    if (!activeVersion) return;
    if (!silent) setArchivingSnapshot(true);
    try {
      const res = await apiFetch<{ exportRecord: ExamExportRecord }>('/api/exam-exports', {
        method: 'POST',
        body: JSON.stringify({
          examId: exam.id,
          title: exam.template.examTitle || exam.title,
          versionLabel: activeVersion.versionLabel,
          exportFormat,
          templateName: exam.template.headerLayout || 'three_column',
          templateSnapshot: exam.template,
          examLanguage: exam.language,
          durationMinutes: exam.durationMinutes,
          totalMarks: activeVersion.totalMarks || exam.totalMarks,
          sections: exam.sections,
          questions: activeVersion.questions,
          answerKey: activeVersion.answerKey,
          seed: activeVersion.seed,
        }),
      });
      if (res.exportRecord) {
        onExportArchived?.(res.exportRecord);
      }
      if (!silent) {
        notify(
          isAr
            ? `تم حفظ نسخة النموذج (${activeVersion.versionLabel}) على القالب الحالي في أرشيف المجلد`
            : `Saved Form (${activeVersion.versionLabel}) snapshot to folder template archive`,
          'success'
        );
      }
    } catch (err) {
      if (!silent) {
        notify(err instanceof Error ? err.message : 'Archive save failed', 'error');
      }
    } finally {
      if (!silent) setArchivingSnapshot(false);
    }
  };

  const handleDownloadDirectPdf = async () => {
    if (!activeVersion) return;
    setExportingPdf(true);
    setPdfProgress(null);
    try {
      const suffix =
        viewMode === 'bundle'
          ? 'full_bundle'
          : `${viewMode}_${activeVersion.versionLabel}`;
      const singleCode = buildExamBarcodeCode(
        exam.id,
        activeVersion.versionLabel,
        activeVersion.seed,
        exam.template.barcodeCustomLabel
      );
      await exportA4ContainerToPdf(a4OutputRef.current, `${exam.title}_${suffix}_${singleCode}`, {
        dpi: pdfDpi,
        onProgress: (done, total) => setPdfProgress({ done, total }),
      });
      archiveExportSnapshot('pdf', true);
      logSecurityEvent(
        'EXAM_EXPORTED_PDF',
        `Downloaded ${pdfDpi} DPI A4 PDF (${suffix}) for exam ${exam.title}`
      );
      notify(isAr ? `تم تنزيل ملف PDF A4 بدقة ${pdfDpi} DPI وحفظ نسخة في أرشيف القوالب` : `A4 PDF (${pdfDpi} DPI) downloaded & archived`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'PDF export failed', 'error');
    } finally {
      setExportingPdf(false);
      setPdfProgress(null);
    }
  };

  const runGeneration = async (overrideCount?: number, overrideScheme?: VersionNamingScheme) => {
    const finalCount = overrideCount ?? count;
    const finalScheme = overrideScheme ?? namingScheme;
    if (overrideCount !== undefined) setCount(overrideCount);
    if (overrideScheme !== undefined) setNamingScheme(overrideScheme);

    if (exam.isLocked) {
      notify(
        isAr
          ? 'هذا الامتحان مقفل لحماية السرية — قم بإلغاء القفل أولاً قبل إعادة توليد النماذج.'
          : 'This exam is locked — unlock it first before regenerating forms.',
        'error'
      );
      return;
    }
    if (examQuestions.length === 0) {
      notify(isAr ? 'أضف أسئلة إلى مجلد الامتحان أولاً.' : 'Add questions to the exam folder first.', 'error');
      return;
    }

    setGenerating(true);
    try {
      const config: GenerationConfig = {
        count: finalCount,
        namingScheme: finalScheme,
        customLabels: customLabelsText
          .split(/[,،]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        strategy,
        shuffleQuestions,
        shuffleOptions: composition.hasChoices ? shuffleOptions : false,
        shufflePassageSubQuestions,
        preserveDifficulty,
        preserveTotalMarks,
        preventRepeats,
        antiStreakGuard,
        keepPassageGroupsTogether,
        lockedQuestionIds,
        baseSeed: baseSeed.trim() || undefined,
        allowExternalBankSubstitution: false,
      };

      const generated = generateExamVersions(exam, examQuestions, [], config);
      const res = await apiFetch<{ versions: ExamVersion[] }>('/api/versions/batch', {
        method: 'POST',
        body: JSON.stringify({ examId: exam.id, versions: generated }),
      });

      setVersions(res.versions);
      onVersionsSaved(res.versions);
      setSelectedIdx(0);
      notify(
        isAr
          ? `تم توليد ${res.versions.length} نماذج متكافئة ومفاتيح إجابتها بنجاح`
          : `Generated ${res.versions.length} balanced forms & answer keys`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = () => runGeneration();

  const handleReseedSingleVersion = async (targetIndex: number) => {
    const targetVer = versions[targetIndex];
    if (!targetVer || exam.isLocked || examQuestions.length === 0) return;

    setReseedingIdx(targetIndex);
    try {
      const freshConfig: GenerationConfig = {
        count: 1,
        namingScheme: 'custom',
        customLabels: [targetVer.versionLabel],
        strategy,
        shuffleQuestions,
        shuffleOptions: composition.hasChoices ? shuffleOptions : false,
        shufflePassageSubQuestions,
        preserveDifficulty,
        preserveTotalMarks,
        preventRepeats,
        antiStreakGuard,
        keepPassageGroupsTogether,
        lockedQuestionIds,
        baseSeed: `${baseSeed.trim() || exam.id}-RESEED-${Date.now()}-${targetIndex}`,
        allowExternalBankSubstitution: false,
      };
      const [rebuilt] = generateExamVersions(exam, examQuestions, [], freshConfig);
      if (!rebuilt) return;
      const nextVersions = versions.map((v, idx) =>
        idx === targetIndex ? { ...rebuilt, id: `ver_${rebuilt.seed}_${targetIndex}` } : v
      );
      const res = await apiFetch<{ versions: ExamVersion[] }>('/api/versions/batch', {
        method: 'POST',
        body: JSON.stringify({ examId: exam.id, versions: nextVersions }),
      });
      setVersions(res.versions);
      onVersionsSaved(res.versions);
      notify(
        isAr
          ? `تمت إعادة خلط النموذج (${targetVer.versionLabel}) وتحديث مفتاح إجابته`
          : `Re-shuffled Form (${targetVer.versionLabel}) and updated its key`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Re-seed failed', 'error');
    } finally {
      setReseedingIdx(null);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Open Architectural Command Header */}
      <div className="no-print pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <BackIcon className="w-4 h-4" />
            <span>{pickDialect(dialect, 'العودة للمجلد', 'رجوع للمجلد', 'Back to Folder')}</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(dialect, 'مولّد النماذج المتكافئة ومفاتيح الإجابة', 'مولّد النماذج المتكافئة ومفاتيح الإجابة', 'Balanced Multi-Form Generator & Answer Keys')}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{exam.title}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onToggleLockExam && (
            <button
              type="button"
              onClick={() => onToggleLockExam(exam)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                exam.isLocked
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{exam.isLocked ? (isAr ? 'مقفل (فك القفل)' : 'Locked (Unlock)') : isAr ? 'قفل واعتماد النماذج' : 'Lock & Protect'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (activeVersion) {
                setVerifyPayloadInput(
                  JSON.stringify({
                    examId: exam.id,
                    form: activeVersion.versionLabel,
                    seed: activeVersion.seed,
                    fp: `${activeVersion.seed.toString(36).toUpperCase()}-${exam.id.slice(-4).toUpperCase()}`,
                  })
                );
              }
              setVerifyResult(null);
              setVerifyOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isAr ? 'التحقق من ختم الورقة (QR)' : 'Verify Paper Seal'}</span>
          </button>
          {activeVersion && (
            <>
              <div className="native-segmented inline-flex items-center p-0.5 rounded-lg text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPdfDpi(300)}
                  className={`px-2 py-1 rounded-md transition-colors ${pdfDpi === 300 ? 'native-seg-active' : 'native-seg-idle'}`}
                  title={isAr ? 'جودة طباعة فائقة 300 DPI' : 'High-resolution 300 DPI'}
                >
                  300 DPI
                </button>
                <button
                  type="button"
                  onClick={() => setPdfDpi(200)}
                  className={`px-2 py-1 rounded-md transition-colors ${pdfDpi === 200 ? 'native-seg-active' : 'native-seg-idle'}`}
                  title={isAr ? 'حجم أخف 200 DPI' : 'Fast 200 DPI'}
                >
                  200 DPI
                </button>
              </div>
              <button
                type="button"
                disabled={exportingPdf}
                onClick={handleDownloadDirectPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-60 whitespace-nowrap shrink-0 tabular-nums"
              >
                <FileDown className="w-4 h-4" />
                <span>
                  {exportingPdf
                    ? pdfProgress
                      ? isAr
                        ? `تصدير ${pdfProgress.done}/${pdfProgress.total}...`
                        : `Exporting ${pdfProgress.done}/${pdfProgress.total}...`
                      : isAr
                      ? 'جاري التصدير...'
                      : 'Exporting...'
                    : isAr
                    ? `تنزيل PDF (${pdfDpi} DPI)`
                    : `Download PDF (${pdfDpi} DPI)`}
                </span>
              </button>
              <button
                type="button"
                disabled={archivingSnapshot}
                onClick={() => archiveExportSnapshot('snapshot', false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0 disabled:opacity-50"
                title={isAr ? 'حفظ هذه الورقة على هذا القالب في أرشيف المجلد للرجوع إليها مستقبلاً' : 'Save this formatted snapshot to folder archive'}
              >
                <BookmarkCheck className="w-4 h-4" />
                <span>{archivingSnapshot ? '...' : isAr ? 'حفظ في أرشيف القوالب' : 'Save Template Archive'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logSecurityEvent(
                    'EXAM_EXPORTED_DOCX',
                    `Exported DOCX (${activeVersion.versionLabel}) for exam ${exam.title}`
                  );
                  exportExamVersionToDocx(exam, activeVersion, activeVersion.questions, true);
                  archiveExportSnapshot('docx', true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>{isAr ? 'تصدير DOCX + المفتاح' : 'Export DOCX + Key'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  archiveExportSnapshot('print', true);
                  logSecurityEvent(
                    viewMode === 'bubble' ? 'OMR_SHEET_PRINTED' : 'EXAM_PRINTED',
                    `Printed ${viewMode} (${activeVersion.versionLabel}) for exam ${exam.title}`
                  );
                  window.print();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>
                  {viewMode === 'exam'
                    ? isAr
                      ? `طباعة / PDF (${activeVersion.versionLabel})`
                      : `Print / PDF (Form ${activeVersion.versionLabel})`
                    : viewMode === 'key'
                    ? isAr
                      ? `طباعة مفتاح الإجابة (${activeVersion.versionLabel})`
                      : `Print Answer Key (${activeVersion.versionLabel})`
                    : viewMode === 'bubble'
                    ? isAr
                      ? `طباعة ورقة التظليل OMR (${activeVersion.versionLabel})`
                      : `Print Bubble Sheet (${activeVersion.versionLabel})`
                    : viewMode === 'essay_booklet'
                    ? isAr
                      ? `طباعة كراسة المقالي (${essayPagesCount} ورقات)`
                      : `Print Essay Booklet (${essayPagesCount}p)`
                    : isAr
                    ? `طباعة الحزمة الكاملة (${versions.length} نماذج)`
                    : `Print Full Bundle (${versions.length} Forms)`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Paper Integrity & QR Seal Verifier Modal */}
      {verifyOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>{isAr ? 'فاحص أصالة الورقة الامتحانية (QR & HMAC)' : 'Exam Paper Integrity & Seal Verifier'}</span>
              </div>
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? 'الصق محتوى رمز QR المطبوع على الورقة أو أدخل رقم البذرة (Seed) للتحقق الفوري من الخادم من أصالة النموذج وعدم التلاعب به.'
                : 'Paste the scanned QR payload or enter the paper seed number to verify authenticity against server records.'}
            </p>
            <textarea
              dir="ltr"
              rows={3}
              value={verifyPayloadInput}
              onChange={(e) => setVerifyPayloadInput(e.target.value)}
              placeholder='{"examId":"...","form":"أ","seed":12345,"fp":"..."}'
              className="w-full p-3 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            {verifyResult && (
              <div
                className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                  verifyResult.valid
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {verifyResult.valid ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  <span>{isAr ? verifyResult.messageAr : verifyResult.messageEn}</span>
                </div>
                {verifyResult.integrityDigest && (
                  <div className="font-mono text-xs tabular-nums">
                    HMAC Digest: {verifyResult.integrityDigest} · {verifyResult.questionCount} Q · {verifyResult.totalMarks} pts
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="button"
                disabled={verifying || !verifyPayloadInput.trim()}
                onClick={async () => {
                  setVerifying(true);
                  try {
                    const res = await apiFetch<typeof verifyResult>('/api/security/verify-paper', {
                      method: 'POST',
                      body: JSON.stringify({ qrPayload: verifyPayloadInput.trim(), examId: exam.id }),
                    });
                    setVerifyResult(res);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Verification failed', 'error');
                  } finally {
                    setVerifying(false);
                  }
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50"
              >
                {verifying ? '...' : isAr ? 'تحقق الآن' : 'Verify Seal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {exam.isLocked && (
        <div className="no-print p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-semibold">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            {isAr
              ? 'هذا الامتحان مقفل حالياً لحماية النماذج المعتمدة — يمكنك المعاينة والطباعة والتصدير، ولا يمكن إعادة توليد النماذج إلا بعد فك القفل من داخل المجلد.'
              : 'This exam is locked to protect approved forms — preview, print, and export remain enabled, while regeneration requires unlocking.'}
          </span>
        </div>
      )}

      {/* Smart Exam Composition Architectural Callout */}
      {examQuestions.length > 0 && (
        <div className="no-print border-s-2 border-blue-700 dark:border-blue-400 ps-4 py-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold text-slate-900 dark:text-white">
                {composition.mode === 'essay_only'
                  ? pickDialect(dialect, 'تكيّف ذكي: امتحان مقالي / تطبيقي بالكامل', 'تكيّف ذكي: الامتحان مقالي / تطبيقي بالكامل', 'Smart Adaptation: Essay / Applied Exam Only')
                  : composition.mode === 'tf_only'
                  ? pickDialect(dialect, 'تكيّف ذكي: امتحان صح وخطأ', 'تكيّف ذكي: امتحان صح وغلط بس', 'Smart Adaptation: True / False Exam')
                  : composition.mode === 'objective_only'
                  ? pickDialect(dialect, 'تكيّف ذكي: امتحان موضوعي / اختياري بالكامل', 'تكيّف ذكي: الامتحان موضوعي / اختيارات بالكامل', 'Smart Adaptation: Fully Objective Exam')
                  : pickDialect(dialect, 'تكيّف ذكي: امتحان مختلط (اختياري + مقالي)', 'تكيّف ذكي: امتحان مختلط (اختيارات + مقالي)', 'Smart Adaptation: Mixed Exam (Objective + Essay)')}
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {composition.mode === 'essay_only'
                  ? isAr
                    ? 'تم رصد أن هذا الامتحان لا يحتوي على اختيارات — تم إخفاء خيارات تشتيت الاختيارات وكسر النمط وورقة التظليل OMR تلقائياً للتركيز على ترتيب الأسئلة والاستبدال المكافئ.'
                    : 'No choice-based items detected — choice shuffling, answer-streak guard, and OMR bubble sheet controls were hidden automatically.'
                  : composition.mode === 'tf_only'
                  ? isAr
                    ? 'يحتوي الامتحان على أسئلة صح وخطأ فقط — تم إخفاء خلط الاختيارات مع إتاحة ترتيب الأسئلة وورقة التظليل OMR ومفتاح الإجابة.'
                    : 'Only True/False items detected — MCQ choice shuffling was hidden while keeping question shuffling and OMR bubble sheet.'
                  : composition.mode === 'objective_only'
                  ? isAr
                    ? 'جميع أسئلة هذا الامتحان موضوعية — تم تفعيل خلط الاختيارات وكسر النمط المتوقع وورقة التظليل OMR تلقائياً.'
                    : 'All items are objective — choice shuffling, anti-streak guard, and OMR bubble sheet are active.'
                  : isAr
                  ? 'يطبّق خلط الاختيارات وكسر النمط على الأسئلة الاختيارية فقط مع الحفاظ على تماسك الأسئلة المقالية وقطع الفهم.'
                  : 'Choice shuffling and anti-streak guard apply strictly to objective items while preserving essay prompts and passages.'}
              </p>
            </div>
          </div>
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
            {pickDialect(
              dialect,
              `اختياري: ${composition.mcqCount} · صح/خطأ: ${composition.tfCount} · مقالي: ${composition.essayCount}`,
              `اختياري: ${composition.mcqCount} · صح/غلط: ${composition.tfCount} · مقالي: ${composition.essayCount}`,
              `MCQ: ${composition.mcqCount} · T/F: ${composition.tfCount} · Essay: ${composition.essayCount}`
            )}
          </div>
        </div>
      )}

      {/* Architectural Configuration Ledger */}
      <div className="no-print rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
        {/* 1-Click Fast Form Bundles */}
        <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {pickDialect(dialect, 'حزم التوليد السريع بنقرة واحدة:', 'ولّد حزم نماذج بضغطة واحدة:', 'One-Click Quick Form Bundles:')}
          </span>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { cnt: 2, scheme: 'arabic_letters', ar: 'نموذجان (أ، ب)', en: '2 Forms (أ، ب)' },
                { cnt: 3, scheme: 'arabic_letters', ar: '٣ نماذج (أ، ب، ج)', en: '3 Forms (أ، ب، ج)' },
                { cnt: 4, scheme: 'arabic_letters', ar: '٤ نماذج (أ، ب، ج، د)', en: '4 Forms (أ، ب، ج، د)' },
                { cnt: 3, scheme: 'latin_letters', ar: '٣ نماذج (A, B, C)', en: '3 Forms (A, B, C)' },
                { cnt: 4, scheme: 'latin_letters', ar: '٤ نماذج (A, B, C, D)', en: '4 Forms (A, B, C, D)' },
              ] as const
            ).map((bundle) => {
              const isSelected = count === bundle.cnt && namingScheme === bundle.scheme;
              return (
                <button
                  key={`${bundle.cnt}-${bundle.scheme}`}
                  type="button"
                  disabled={generating || Boolean(exam.isLocked)}
                  onClick={() => runGeneration(bundle.cnt, bundle.scheme)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isAr ? bundle.ar : bundle.en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 space-y-5">
        {(() => {
          const sumMarks = examQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
          if (Math.abs(sumMarks - (Number(exam.totalMarks) || 0)) <= 0.01) return null;
          return (
            <div className="px-3.5 py-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
              <span>
                {pickDialect(
                  dialect,
                  `تنبيه: مجموع درجات الأسئلة الفعلية (${sumMarks}) يختلف عن الدرجة الكلية المكتوبة للامتحان (${exam.totalMarks}). راجع الإعدادات أو درجات الأسئلة قبل الطباعة.`,
                  `تنبيه: مجموع درجات الأسئلة (${sumMarks}) مختلف عن الدرجة الكلية للامتحان (${exam.totalMarks}). راجع الدرجات قبل ما تطبع.`,
                  `Warning: Question marks sum (${sumMarks}) differs from exam total marks (${exam.totalMarks}). Verify marks before printing.`
                )}
              </span>
              <span className="font-mono tabular-nums shrink-0">{sumMarks} / {exam.totalMarks}</span>
            </div>
          );
        })()}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/25 text-xs text-emerald-900 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span>
              {pickDialect(
                dialect,
                `مصدر الأسئلة مقفول على هذا المجلد فقط (${examQuestions.length} سؤالاً) — لا تُسحب أي أسئلة من بنوك أو امتحانات أخرى.`,
                `الأسئلة بتتولد من نفس المجلد ده بس (${examQuestions.length} سؤال) — ممنوع سحب أي سؤال من بره الامتحان.`,
                `Locked to this exam folder only (${examQuestions.length} questions) — zero external bank or cross-exam questions.`
              )}
            </span>
          </div>
          <span className="font-bold tabular-nums shrink-0">
            {pickDialect(
              dialect,
              `ترتيب الأقسام محفوظ (${Math.max(1, exam.sections.length)})`,
              `ترتيب الأقسام ثابت (${Math.max(1, exam.sections.length)})`,
              `Section order preserved (${Math.max(1, exam.sections.length)})`
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="font-semibold">{pickDialect(dialect, 'عدد النماذج المطلوب توليدها', 'عدد النماذج المطلوبة', 'Number of Forms')}</span>
            <input
              type="number"
              min={1}
              max={20}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value))))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </label>

          <label className="space-y-1.5">
            <span className="font-semibold">{pickDialect(dialect, 'نظام تسمية النماذج', 'تسمية النماذج', 'Version Naming Scheme')}</span>
            <select
              value={namingScheme}
              onChange={(e) => setNamingScheme(e.target.value as VersionNamingScheme)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="arabic_letters">{pickDialect(dialect, 'أ، ب، ج، د، هـ، و...', 'أ، ب، ج، د، هـ، و...', 'Arabic Letters (أ، ب، ج)')}</option>
              <option value="latin_letters">A, B, C, D, E, F...</option>
              <option value="numbers">1, 2, 3, 4...</option>
              <option value="custom">{pickDialect(dialect, 'تسمية مخصصة', 'تسمية مخصصة', 'Custom Labels')}</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="font-semibold">{pickDialect(dialect, 'خوارزمية التوليد', 'نظام خلط النماذج', 'Generation Strategy')}</span>
            <select
              value={strategy === 'parallel_bank' ? 'shuffle_questions' : strategy}
              onChange={(e) => handleStrategySelect(e.target.value as GenerationStrategy)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="hybrid">
                {composition.hasChoices
                  ? pickDialect(dialect, 'تبديل الأسئلة داخل الأقسام + ترتيب الاختيارات', 'تغيير ترتيب الأسئلة جوه الأقسام + الاختيارات', 'Shuffle Questions (in Sections) + Choices')
                  : pickDialect(dialect, 'تبديل ترتيب الأسئلة داخل الأقسام', 'تغيير ترتيب الأسئلة جوه الأقسام', 'Shuffle Questions Within Sections')}
              </option>
              <option value="shuffle_questions">{pickDialect(dialect, 'تبديل ترتيب الأسئلة داخل الأقسام فقط', 'تغيير ترتيب الأسئلة جوه الأقسام بس', 'Shuffle Questions Within Sections Only')}</option>
              {composition.hasChoices && (
                <option value="shuffle_options">{pickDialect(dialect, 'تبديل ترتيب الاختيارات فقط (ثبات الأسئلة)', 'تغيير ترتيب الاختيارات بس (ثبات الأسئلة)', 'Shuffle Choices Only (Keep Question Order)')}</option>
              )}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="font-semibold">{pickDialect(dialect, 'بذرة التوليد (Seed - اختياري)', 'كود التوليد (Seed - اختياري)', 'Custom Seed (Optional)')}</span>
            <input
              type="text"
              dir="ltr"
              value={baseSeed}
              onChange={(e) => setBaseSeed(e.target.value)}
              placeholder="e.g. FALL-2026-MID"
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </label>
        </div>

        {namingScheme === 'custom' && (
          <div className="text-xs space-y-1">
            <span className="font-semibold">{pickDialect(dialect, 'الأسماء المخصصة (مفصولة بفاصلة):', 'الأسماء المخصصة (افصل بينها بفاصلة):', 'Custom Labels (comma separated):')}</span>
            <input
              type="text"
              value={customLabelsText}
              onChange={(e) => setCustomLabelsText(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        )}

        {/* Precision Shuffling & Passage Integrity Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
          <label
            className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
              shuffleQuestions
                ? 'border-blue-600/60 bg-blue-50/60 dark:bg-blue-950/25'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
            }`}
          >
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-blue-700 shrink-0"
            />
            <div className="space-y-0.5">
              <div className="font-bold text-slate-900 dark:text-white">
                {pickDialect(dialect, 'ترتيب الأسئلة عشوائياً داخل الأقسام', 'لخبطة ترتيب الأسئلة جوه الأقسام', 'Shuffle Questions Across Forms')}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {pickDialect(
                  dialect,
                  'إعادة ترتيب الأسئلة الرئيسية في كل نموذج مع احترام الأسئلة المثبتة.',
                  'تغيير ترتيب الأسئلة الرئيسية في كل نموذج مع الحفاظ على الأسئلة المثبتة.',
                  'Randomizes top-level question order per version while respecting pinned slots.'
                )}
              </div>
            </div>
          </label>

          {composition.hasChoices && (() => {
            const shuffleableOptionCount = Math.max(0, composition.mcqCount - composition.lockedOptionCount);
            const allOptionsLocked = composition.mcqCount > 0 && composition.lockedOptionCount >= composition.mcqCount;
            return (
              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  shuffleOptions
                    ? allOptionsLocked
                      ? 'border-amber-500/70 bg-amber-50/70 dark:bg-amber-950/25'
                      : 'border-blue-600/60 bg-blue-50/60 dark:bg-blue-950/25'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-blue-700 shrink-0"
                />
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {pickDialect(dialect, 'ترتيب الاختيارات عشوائياً في النماذج', 'لخبطة ترتيب الاختيارات في النماذج', 'Shuffle Choice Options')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300">
                        <Shuffle className="w-2.5 h-2.5" />
                        {pickDialect(dialect, `عشوائي: ${shuffleableOptionCount}`, `عشوائي: ${shuffleableOptionCount}`, `Shuffle: ${shuffleableOptionCount}`)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                        <Lock className="w-2.5 h-2.5" />
                        {pickDialect(dialect, `مُثبّت: ${composition.lockedOptionCount}`, `مُثبّت: ${composition.lockedOptionCount}`, `Fixed: ${composition.lockedOptionCount}`)}
                      </span>
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {composition.lockedOptionCount > 0
                      ? pickDialect(
                          dialect,
                          `يتحكم في ${shuffleableOptionCount} سؤالاً قابلاً للترتيب العشوائي ويحفظ ${composition.lockedOptionCount} سؤالاً مُثبّت الاختيارات.`,
                          `بيطبق على ${shuffleableOptionCount} سؤال مسموح بترتيبهم وبيسيب ${composition.lockedOptionCount} سؤال مقفول زي ما هو.`,
                          `Shuffles ${shuffleableOptionCount} unlocked MCQ(s) and keeps ${composition.lockedOptionCount} fixed question(s) unchanged.`
                        )
                      : pickDialect(
                          dialect,
                          'يعيد توزيع (أ، ب، ج، د) وتحديث مفتاح الإجابة والـ OMR تلقائياً.',
                          'يعيد ترتيب (أ، ب، ج، د) ويحدّث مفتاح الإجابة تلقائياً.',
                          'Shuffles choices & remaps answer keys automatically.'
                        )}
                  </div>
                  {shuffleOptions && allOptionsLocked && (
                    <div className="mt-1 p-1.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-100/70 dark:bg-amber-950/50 text-[10.5px] font-semibold text-amber-900 dark:text-amber-200">
                      {pickDialect(
                        dialect,
                        'تنبيه: جميع أسئلة الاختيار في هذا الامتحان مضبوطة حالياً على «لا — يظل كما هو». يمكنك تفعيل الترتيب العشوائي لكل سؤال من مجلد الامتحان أو محرر السؤال.',
                        'تنبيه: كل أسئلة الاختيارات هنا متثبتة على «لا». فعّل العشوائي لكل سؤال عايزه من مجلد الامتحان أو محرر السؤال.',
                        'Note: All MCQ questions in this exam are currently set to Fixed ("No"). Enable shuffling per question inside the Exam Folder or Question Editor.'
                      )}
                    </div>
                  )}
                </div>
              </label>
            );
          })()}

          {composition.passageCount > 0 && (
            <label
              className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                shufflePassageSubQuestions
                  ? 'border-indigo-600/60 bg-indigo-50/60 dark:bg-indigo-950/25'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
              }`}
            >
              <input
                type="checkbox"
                checked={shufflePassageSubQuestions}
                onChange={(e) => setShufflePassageSubQuestions(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-indigo-700 shrink-0"
              />
              <div className="space-y-0.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  {pickDialect(dialect, 'ترتيب الأسئلة الفرعية داخل القطعة عشوائياً', 'لخبطة أسئلة القطعة بين بعضها فقط', 'Shuffle Sub-Questions Inside Passages')}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {pickDialect(
                    dialect,
                    `تبقى القطعة (${composition.passageCount}) ثابتة أعلى أسئلتها دائماً وتترتب الفروع تحتها فقط.`,
                    `القطعة (${composition.passageCount}) دايماً تفضل فوق أسئلتها ومفيش فرع يسبقها أبداً.`,
                    `Passages (${composition.passageCount}) always stay anchored above their sub-questions.`
                  )}
                </div>
              </div>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={preserveDifficulty} onChange={(e) => setPreserveDifficulty(e.target.checked)} className="w-4 h-4 accent-blue-700" />
            <span>{pickDialect(dialect, 'تطابق توزيع الصعوبة', 'تطابق توزيع الصعوبة', 'Preserve Difficulty Balance')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={preserveTotalMarks} onChange={(e) => setPreserveTotalMarks(e.target.checked)} className="w-4 h-4 accent-blue-700" />
            <span>{pickDialect(dialect, 'تطابق الدرجة الكلية', 'تطابق الدرجة النهائية', 'Preserve Total Marks')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={preventRepeats} onChange={(e) => setPreventRepeats(e.target.checked)} className="w-4 h-4 accent-blue-700" />
            <span>{pickDialect(dialect, 'منع تكرار الأسئلة داخل النموذج', 'منع تكرار الأسئلة في النموذج', 'Prevent Duplicate Questions')}</span>
          </label>
          {composition.hasChoices && shuffleOptions && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={antiStreakGuard} onChange={(e) => setAntiStreakGuard(e.target.checked)} className="w-4 h-4 accent-blue-700" />
              <span>{pickDialect(dialect, 'منع الأنماط المتوقعة للإجابات (Anti-Streak)', 'منع تكرار نفس حرف الإجابة ورا بعض', 'Anti-Streak Answer Guard')}</span>
            </label>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={keepPassageGroupsTogether} onChange={(e) => setKeepPassageGroupsTogether(e.target.checked)} className="w-4 h-4 accent-blue-700" />
            <span>{pickDialect(dialect, 'إبقاء قطع الفهم مع أسئلتها', 'تثبيت قطع الفهم مع أسئلتها', 'Keep Passage Groups Intact')}</span>
          </label>
          {examQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => setPinPanelOpen((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border font-semibold transition-colors ${
                pinPanelOpen || lockedQuestionIds.length > 0
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {pickDialect(
                  dialect,
                  `تثبيت مواقع أسئلة (${lockedQuestionIds.length})`,
                  `تثبيت مكان أسئلة (${lockedQuestionIds.length})`,
                  `Pin Question Positions (${lockedQuestionIds.length})`
                )}
              </span>
              {pinPanelOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {pinPanelOpen && examQuestions.length > 0 && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                {pickDialect(
                  dialect,
                  'اختر الأسئلة التي تريد تثبيت رقمها وموقعها في جميع النماذج (بينما تُخلط بقية الأسئلة حولها):',
                  'اختار الأسئلة اللي عايز تثبت رقمها ومكانها في كل النماذج:',
                  'Pin questions to keep their exact position across all forms while other questions shuffle around them:'
                )}
              </div>
              {lockedQuestionIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLockedQuestionIds([])}
                  className="text-blue-700 dark:text-blue-400 font-semibold hover:underline"
                >
                  {pickDialect(dialect, 'إلغاء تثبيت الكل', 'فك تثبيت الكل', 'Unpin All')}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto">
              {examQuestions.map((q, qIdx) => {
                const isPinned = lockedQuestionIds.includes(q.id);
                const snippet = q.stemHtml.replace(/<[^>]+>/g, ' ').trim() || (isAr ? 'سؤال مرئي/مرفق' : 'Visual Question');
                return (
                  <label
                    key={q.id}
                    className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      isPinned
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={() =>
                        setLockedQuestionIds((prev) =>
                          prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                        )
                      }
                      className="mt-0.5 w-3.5 h-3.5 accent-blue-700 shrink-0"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      <strong className="tabular-nums me-1">{isAr ? `س${qIdx + 1}:` : `Q${qIdx + 1}:`}</strong>
                      {snippet}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={generating || Boolean(exam.isLocked)}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
          >
            <Shuffle className="w-4 h-4" />
            <span>
              {generating
                ? '...'
                : exam.isLocked
                ? pickDialect(dialect, 'الامتحان مقفل (فك القفل للتوليد)', 'الامتحان مقفول (فك القفل الأول)', 'Exam Locked')
                : pickDialect(dialect, 'توليد النماذج ومفاتيح الإجابة الآن', 'ولّد النماذج ومفاتيح الإجابة دلوقتي', 'Generate Forms & Answer Keys')}
            </span>
          </button>
        </div>
        </div>
      </div>

      {/* Generated Versions Parity Matrix + Interactive Tabbed A4 Preview */}
      {versions.length > 0 && activeVersion && (
        <div className="space-y-6">
          {/* Parity Verification Table */}
          <div className="no-print overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isAr ? 'تقرير تكافؤ النماذج وموثوقية التوليد' : 'Form Parity & Generation Integrity Report'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('key');
                    if (activeVersion) {
                      logSecurityEvent(
                        'ANSWER_KEY_VIEWED',
                        `Viewed answer key (${activeVersion.versionLabel}) for exam ${exam.title}`
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                >
                  <FileKey2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'معاينة مفتاح الإجابة فوراً' : 'Open Answer Key'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixOpen((m) => !m)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Grid className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  <span>
                    {matrixOpen
                      ? isAr
                        ? 'إخفاء مصفوفة تتبع الأسئلة والإجابات'
                        : 'Hide Question & Key Matrix'
                      : isAr
                      ? 'عرض مصفوفة تتبع الأسئلة ومفاتيح الإجابة'
                      : 'Show Question & Key Matrix'}
                  </span>
                  {matrixOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200">
                <tr>
                  <th className="p-3 text-start">{isAr ? 'النموذج' : 'Form'}</th>
                  <th className="p-3 text-start">{isAr ? 'معرّف التوليد (Seed)' : 'Seed'}</th>
                  <th className="p-3 text-start">{isAr ? 'عدد الأسئلة' : 'Questions'}</th>
                  <th className="p-3 text-start">{isAr ? 'الدرجة الكلية' : 'Total Marks'}</th>
                  <th className="p-3 text-start">{isAr ? 'توزيع الصعوبة (سهل / متوسط / صعب)' : 'Difficulty (E / M / H)'}</th>
                  {!exam.isLocked && <th className="p-3 text-end">{isAr ? 'إجراء' : 'Action'}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {versions.map((v, idx) => (
                  <tr
                    key={v.id}
                    onClick={() => setSelectedIdx(idx)}
                    className={`cursor-pointer transition-colors ${
                      idx === selectedIdx
                        ? 'bg-blue-50/70 dark:bg-blue-950/30 font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="p-3">{isAr ? `نموذج (${v.versionLabel})` : `Form (${v.versionLabel})`}</td>
                    <td className="p-3 font-mono text-slate-500">#{v.seed}</td>
                    <td className="p-3">{v.questions.length}</td>
                    <td className="p-3">{v.totalMarks}</td>
                    <td className="p-3">
                      {v.difficultyBreakdown.easy} / {v.difficultyBreakdown.medium} / {v.difficultyBreakdown.hard}
                    </td>
                    {!exam.isLocked && (
                      <td className="p-3 text-end" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={reseedingIdx !== null}
                          onClick={() => handleReseedSingleVersion(idx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-xs font-semibold disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${reseedingIdx === idx ? 'animate-spin' : ''}`} />
                          <span>{isAr ? 'إعادة خلط' : 'Re-seed'}</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {matrixOpen && examQuestions.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {isAr
                    ? 'مصفوفة مقارنة مواقع الأسئلة ومفتاح الإجابة الصحيح عبر كل نموذج'
                    : 'Cross-Version Question Position & Answer Key Comparison Matrix'}
                </div>
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-xs text-start border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 sticky top-0">
                      <tr>
                        <th className="p-2 border border-slate-200 dark:border-slate-700 text-start">
                          {isAr ? 'السؤال الأساسي' : 'Base Question'}
                        </th>
                        {versions.map((ver) => (
                          <th key={ver.id} className="p-2 border border-slate-200 dark:border-slate-700 text-center">
                            {isAr ? `نموذج (${ver.versionLabel})` : `Form (${ver.versionLabel})`}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                      {examQuestions.map((baseQ, bIdx) => {
                        const snippet = cleanHtmlToPlainText(baseQ.stemHtml).slice(0, 48);
                        return (
                          <tr key={baseQ.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                            <td className="p-2 border border-slate-200 dark:border-slate-700 max-w-[240px]">
                              <span className="font-bold text-slate-900 dark:text-white me-1">
                                {isAr ? `س${bIdx + 1}:` : `Q${bIdx + 1}:`}
                              </span>
                              <span className="text-slate-600 dark:text-slate-400">{snippet || '...'}</span>
                            </td>
                            {versions.map((ver) => {
                              const posIdx = ver.questions.findIndex((vq) => vq.id === baseQ.id);
                              const keyEntry = posIdx >= 0 ? ver.answerKey[posIdx] : undefined;
                              return (
                                <td key={ver.id} className="p-2 border border-slate-200 dark:border-slate-700 text-center">
                                  {posIdx >= 0 ? (
                                    <div className="flex items-center justify-center gap-1.5">
                                      <span className="font-bold text-blue-700 dark:text-blue-400">
                                        {isAr ? `س${posIdx + 1}` : `Q${posIdx + 1}`}
                                      </span>
                                      {keyEntry?.correctLabel && (
                                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                          [{keyEntry.correctLabel}]
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 font-medium">—</span>
                                  )}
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
          </div>

          {/* Version & Document Mode Architectural Bar */}
          <div className="no-print rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 pt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 pb-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
                {versions.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      idx === selectedIdx
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {pickDialect(dialect, `نموذج (${v.versionLabel})`, `نموذج (${v.versionLabel})`, `Form (${v.versionLabel})`)}
                  </button>
                ))}
              </div>
              {!exam.isLocked && (
                <button
                  type="button"
                  disabled={reseedingIdx !== null}
                  onClick={() => handleReseedSingleVersion(selectedIdx)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${reseedingIdx === selectedIdx ? 'animate-spin' : ''}`} />
                  <span>{pickDialect(dialect, 'إعادة خلط هذا النموذج', 'أعد خلط النموذج ده', 'Re-seed Form')}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1 overflow-x-auto -mb-px">
              <button
                type="button"
                onClick={() => setViewMode('exam')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'exam'
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'ورقة الأسئلة A4', 'ورقة الأسئلة A4', 'Exam Paper A4')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('key');
                  if (activeVersion) {
                    logSecurityEvent(
                      'ANSWER_KEY_VIEWED',
                      `Viewed answer key (${activeVersion.versionLabel}) for exam ${exam.title}`
                    );
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'key'
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <FileKey2 className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'مفتاح الإجابة المنفصل A4', 'مفتاح الإجابة المنفصل A4', 'Separate Answer Key A4')}</span>
              </button>
              {composition.hasObjective && (
                <button
                  type="button"
                  onClick={() => setViewMode('bubble')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                    viewMode === 'bubble'
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>{pickDialect(dialect, 'ورقة التظليل Bubble Sheet A4', 'ورقة التظليل البابل شيت A4', 'Bubble Sheet OMR A4')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode('essay_booklet')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'essay_booklet'
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'ورق الإجابة المقالية المنفصل A4', 'كراسة إجابة المقالي A4', 'Essay Answer Booklet A4')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('bundle')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  viewMode === 'bundle'
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'الحزمة الشاملة (كل النماذج)', 'الملف الشامل (كل النماذج)', 'Full Bundle (All Forms)')}</span>
              </button>
            </div>
          </div>

          {/* Essay Booklet Page-Count & Ruling Configurator */}
          {(viewMode === 'essay_booklet' || (viewMode === 'bundle' && composition.hasEssay)) && (
            <div className="no-print p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-slate-950 dark:text-white">
                  {isAr ? 'إعدادات كراسة الإجابة المقالية المنفصلة (تُدبّس مع البابل شيت)' : 'Separate Essay Answer Booklet Settings'}
                </div>
                <div className="text-xs text-slate-500">
                  {isAr
                    ? 'اسم الطالب وبياناته تظهر في الورقة الأولى فقط، بينما الصفحات التالية تتبّعها وتُدبّس خلفها للتصحيح اليدوي.'
                    : 'Student Name & ID appear strictly on Page 1; continuation sheets staple cleanly behind Page 1.'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'عدد الأوراق:' : 'Pages:'}
                  </span>
                  {[1, 2, 3, 4, 6, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setEssayPagesCount(n)}
                      className={`w-7 h-7 rounded-md font-bold tabular-nums border transition-colors ${
                        essayPagesCount === n
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={essayPagesCount}
                    onChange={(e) => setEssayPagesCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="w-14 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold text-center tabular-nums"
                  />
                </div>

                <label className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {isAr ? 'التسطير:' : 'Ruling:'}
                  </span>
                  <select
                    value={essayPaperStyle}
                    onChange={(e) => setEssayPaperStyle(e.target.value as EssayPaperStyle)}
                    className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                  >
                    <option value="lined">{isAr ? 'مسطر قياسي' : 'Standard Lined'}</option>
                    <option value="wide_lined">{isAr ? 'مسطر واسع' : 'Wide Lined'}</option>
                    <option value="grid_math">{isAr ? 'شبكة بيانية للرياضيات والفيزياء' : 'Math / Physics Grid'}</option>
                    <option value="blank_framed">{isAr ? 'إطار حر غير مسطر' : 'Blank Framed'}</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {/* Printable A4 Output */}
          <div
            ref={a4OutputRef}
            className="bg-slate-200/70 dark:bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-300 dark:border-slate-800 overflow-x-auto"
          >
            {viewMode === 'exam' ? (
              <A4ExamRenderer exam={exam} questions={activeVersion.questions} version={activeVersion} />
            ) : viewMode === 'key' ? (
              <A4AnswerKeyRenderer exam={exam} version={activeVersion} />
            ) : viewMode === 'bubble' && composition.hasObjective ? (
              <A4BubbleSheetRenderer exam={exam} version={activeVersion} />
            ) : viewMode === 'essay_booklet' ? (
              <A4EssayBookletRenderer
                exam={exam}
                version={activeVersion}
                pagesCount={essayPagesCount}
                paperStyle={essayPaperStyle}
                essayQuestionLabels={computeOmrSheetLayout(activeVersion, exam.language).essayRows.map((r) =>
                  exam.language === 'ar' ? `س${r.numLabel}` : `Q${r.numLabel}`
                )}
              />
            ) : (
              <div className="space-y-10">
                {versions.map((ver) => {
                  const verLayout = computeOmrSheetLayout(ver, exam.language);
                  return (
                    <div key={ver.id} className="space-y-6">
                      <div className="no-print text-center text-xs font-bold text-slate-600 dark:text-slate-300">
                        {isAr ? `=== حزمة نموذج (${ver.versionLabel}) ===` : `=== Form (${ver.versionLabel}) Package ===`}
                      </div>
                      <A4ExamRenderer exam={exam} questions={ver.questions} version={ver} />
                      <A4AnswerKeyRenderer exam={exam} version={ver} />
                      {composition.hasObjective && <A4BubbleSheetRenderer exam={exam} version={ver} />}
                      {composition.hasEssay && (
                        <A4EssayBookletRenderer
                          exam={exam}
                          version={ver}
                          pagesCount={essayPagesCount}
                          paperStyle={essayPaperStyle}
                          essayQuestionLabels={verLayout.essayRows.map((r) =>
                            exam.language === 'ar' ? `س${r.numLabel}` : `Q${r.numLabel}`
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
