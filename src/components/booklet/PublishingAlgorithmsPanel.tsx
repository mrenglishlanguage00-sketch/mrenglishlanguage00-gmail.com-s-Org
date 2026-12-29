import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Cpu,
  Gauge,
  Layers,
  ListChecks,
  Printer,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  analyzeBookletMetrics,
  buildSmartPreflightReport,
  computeCrossReferenceIndex,
  computeSignatureImposition,
  optimizeBookletLayout,
  type SmartPreflightIssue,
} from '../../lib/bookletEngineAlgorithms';
import type { BookletVirtualPage } from '../../lib/bookletEngine';
import type { BookletRecord } from '../../types/booklet';

interface PublishingAlgorithmsPanelProps {
  booklet: BookletRecord;
  pages: BookletVirtualPage[];
  isAr: boolean;
  onClose: () => void;
  onApplyOptimizedConfig: (nextConfig: BookletRecord['config'], summary: string) => void;
  onRunAutoFix: (fixKind: NonNullable<SmartPreflightIssue['fixKind']>) => void;
  onJumpToPage: (pageIndex: number) => void;
}

export function PublishingAlgorithmsPanel({
  booklet,
  pages,
  isAr,
  onClose,
  onApplyOptimizedConfig,
  onRunAutoFix,
  onJumpToPage,
}: PublishingAlgorithmsPanelProps) {
  const dir = isAr ? 'rtl' : 'ltr';
  const [tab, setTab] = useState<'analytics' | 'optimizer' | 'imposition' | 'preflight' | 'index'>('analytics');
  const [sigSize, setSigSize] = useState<4 | 8 | 16>(8);

  const analytics = useMemo(() => analyzeBookletMetrics(booklet, pages), [booklet, pages]);
  const issues = useMemo(() => buildSmartPreflightReport(booklet, pages), [booklet, pages]);
  const crossRefs = useMemo(() => computeCrossReferenceIndex(pages), [pages]);
  const imposition = useMemo(
    () =>
      computeSignatureImposition(
        pages.length,
        booklet.config.bindingMode,
        booklet.config.cover.paperWeightGsm || 80,
        booklet.config.format,
        booklet.language,
        booklet.config.bleedMm ?? 3,
        sigSize
      ),
    [pages.length, booklet.config.bindingMode, booklet.config.cover.paperWeightGsm, booklet.config.format, booklet.language, booklet.config.bleedMm, sigSize]
  );

  const runOpt = (mode: 'pack_multiple_4' | 'relax_readability' | 'balanced_compact') => {
    const res = optimizeBookletLayout(booklet, mode);
    onApplyOptimizedConfig(res.nextConfig, isAr ? res.summaryAr : res.summaryEn);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-xs"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <div>
              <h2 className="font-extrabold text-sm text-slate-950 dark:text-white">
                {isAr ? 'مركز خوارزميات النشر والتحليل الذكي' : 'Publishing Algorithms & Pre-Press Center'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {isAr
                  ? 'توزيع الملازم للمطبعة · موازنة الصفحات · قياس القراءة · الفحص والإصلاح التلقائي'
                  : 'Signature imposition · Layout optimizer · Readability · Auto-fix preflight'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub Tabs */}
        <div className="px-5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex flex-wrap gap-1.5">
          {(
            [
              ['analytics', Gauge, isAr ? 'التحليل والتوازن' : 'Analytics'],
              ['optimizer', Sparkles, isAr ? 'مُحسّن الصفحات' : 'Optimizer'],
              ['imposition', Printer, isAr ? 'تخطيط الملازم للمطبعة' : 'Imposition'],
              ['preflight', ListChecks, isAr ? `الفحص والإصلاح (${issues.length})` : `Preflight (${issues.length})`],
              ['index', BookOpenCheck, isAr ? `فهرس الإشارات (${crossRefs.length})` : `Cross-Refs (${crossRefs.length})`],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1.5 ${
                tab === id
                  ? 'bg-blue-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'analytics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  [isAr ? 'إجمالي الكلمات' : 'Total Words', analytics.totalWords.toLocaleString()],
                  [isAr ? 'زمن القراءة المقدر' : 'Reading Time', `${analytics.estimatedReadingMinutes} ${isAr ? 'دقيقة' : 'min'}`],
                  [isAr ? 'الأسئلة / الدرجات' : 'Questions / Marks', `${analytics.totalQuestions} / ${analytics.totalMarks}`],
                  [isAr ? 'مؤشر سهولة القراءة' : 'Readability', `${analytics.readabilityScore}/100`],
                ].map(([k, v]) => (
                  <div key={String(k)} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-1">
                    <div className="text-[11px] font-bold text-slate-500">{k}</div>
                    <div className="text-xl font-extrabold text-slate-950 dark:text-white tabular-nums">{v}</div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm">
                    {isAr ? 'التوازن التعليمي للملزمة' : 'Pedagogical Content Balance'}
                  </h3>
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    {isAr ? analytics.readabilityLabelAr : analytics.readabilityLabelEn}
                  </span>
                </div>
                <div className="h-4 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                  <div style={{ width: `${analytics.balance.explanationPct}%` }} className="bg-blue-600" />
                  <div style={{ width: `${analytics.balance.practicePct}%` }} className="bg-emerald-600" />
                  <div style={{ width: `${analytics.balance.visualPct}%` }} className="bg-amber-500" />
                  <div style={{ width: `${analytics.balance.structurePct}%` }} className="bg-slate-400" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-bold tabular-nums">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" />{isAr ? `شرح: ${analytics.balance.explanationPct}%` : `Explain: ${analytics.balance.explanationPct}%`}</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />{isAr ? `تدريب وأسئلة: ${analytics.balance.practicePct}%` : `Practice: ${analytics.balance.practicePct}%`}</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />{isAr ? `بصري وجداول: ${analytics.balance.visualPct}%` : `Visuals: ${analytics.balance.visualPct}%`}</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-400" />{isAr ? `هيكلي: ${analytics.balance.structurePct}%` : `Structure: ${analytics.balance.structurePct}%`}</div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="font-extrabold text-sm">
                  {isAr ? 'خريطة كثافة الصفحات (اضغط للانتقال)' : 'Page Density Heatmap (Click to jump)'}
                </h3>
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {analytics.pageDensity.map((pd) => {
                    const cls =
                      pd.level === 'empty'
                        ? 'bg-slate-100 border-slate-300 text-slate-500'
                        : pd.level === 'light'
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : pd.level === 'balanced'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : pd.level === 'dense'
                        ? 'bg-orange-50 border-orange-300 text-orange-800'
                        : 'bg-red-50 border-red-400 text-red-800';
                    return (
                      <button
                        key={pd.pageIndex}
                        type="button"
                        onClick={() => {
                          onJumpToPage(pd.pageIndex);
                          onClose();
                        }}
                        className={`p-2 rounded-xl border text-center tabular-nums hover:scale-105 transition-transform ${cls}`}
                      >
                        <div className="font-mono font-extrabold">P{pd.pageNumber}</div>
                        <div className="text-[10px] font-bold">{pd.wordCount} {isAr ? 'ك' : 'w'}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'optimizer' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/30 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <Sparkles className="w-6 h-6 text-blue-700" />
                  <h3 className="font-extrabold text-sm">{isAr ? 'ضبط لمضاعفات 4 (للتدبيس)' : 'Fit Multiple of 4'}</h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAr
                      ? 'يبحث تلقائياً عن أدق تعديل بسيط للخط والهوامش لتصبح الملزمة مناسبة للطي والتدبيس بدون صفحات بيضاء ضائعة.'
                      : 'Searches gentle font, line-height, and margin tweaks to fit cleanly into folded 4-page signatures.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => runOpt('pack_multiple_4')}
                  className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold"
                >
                  {isAr ? 'تطبيق الآن' : 'Optimize Now'}
                </button>
              </div>

              <div className="p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/30 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <Layers className="w-6 h-6 text-emerald-700" />
                  <h3 className="font-extrabold text-sm">{isAr ? 'توسيع مريح للقراءة' : 'Relax for Readability'}</h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAr
                      ? 'يزيد حجم الخط وتباعد الأسطر والهوامش برفق لجعل المذكرة مريحة جداً لطلاب المراحل الصغيرة أو القراءة الطويلة.'
                      : 'Gently increases font size, line spacing, and margins for effortless reading.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => runOpt('relax_readability')}
                  className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                >
                  {isAr ? 'تطبيق التوسيع' : 'Apply Relaxed'}
                </button>
              </div>

              <div className="p-5 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/30 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <Printer className="w-6 h-6 text-amber-700" />
                  <h3 className="font-extrabold text-sm">{isAr ? 'ضغط اقتصادي لتوفير الورق' : 'Compact Paper-Saver'}</h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAr
                      ? 'يقلل الهوامش وتباعد الأسطر بذكاء لتخفيض تكلفة التصوير والطباعة مع الحفاظ التام على وضوح النص.'
                      : 'Trims margins and spacing slightly to lower printing cost while preserving clarity.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => runOpt('balanced_compact')}
                  className="w-full py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold"
                >
                  {isAr ? 'تطبيق الضغط' : 'Apply Compact'}
                </button>
              </div>
            </div>
          )}

          {tab === 'imposition' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-extrabold">
                  {isAr ? 'خطة توزيع الملازم للمطبعة وإزاحة الزحف' : 'Print-House Signature Plan & Creep'}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-500">{isAr ? 'حجم الملزمة:' : 'Signature:'}</span>
                  {([4, 8, 16] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSigSize(sz)}
                      className={`px-2.5 py-1 rounded-lg font-bold border ${
                        sigSize === sz ? 'bg-blue-700 text-white border-blue-700' : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {sz} {isAr ? 'صفحة' : 'pg'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500">{isAr ? 'الصفحات الفعلية / المطبوعة' : 'Raw / Padded'}</div>
                  <div className="font-extrabold text-base">{imposition.rawPageCount} / {imposition.paddedPageCount}</div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500">{isAr ? 'عرض الكعب (Spine)' : 'Spine Width'}</div>
                  <div className="font-extrabold text-base">{imposition.spineWidthMm} mm</div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500">{isAr ? 'مقاس الغلاف المفرود' : 'Flat Cover Wrap'}</div>
                  <div className="font-extrabold text-base">{imposition.coverFlatWidthMm}×{imposition.coverFlatHeightMm}</div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                  <div className="text-[11px] text-slate-500">{isAr ? 'أقصى إزاحة زحف (Creep)' : 'Max Creep'}</div>
                  <div className="font-extrabold text-base">{imposition.maxCreepMm} mm</div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 font-bold">
                    <tr>
                      <th className="p-2.5 text-start">{isAr ? 'فرخ #' : 'Sheet #'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'ملزمة #' : 'Sig #'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'الوجه (يمين | يسار)' : 'Front (L | R)'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'الظهر (يمين | يسار)' : 'Back (L | R)'}</th>
                      <th className="p-2.5 text-start">{isAr ? 'إزاحة الزحف' : 'Creep'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                    {imposition.sheets.map((sh) => (
                      <tr key={sh.sheetNumber}>
                        <td className="p-2.5 font-bold">{sh.sheetNumber}</td>
                        <td className="p-2.5">{sh.signatureIndex}</td>
                        <td className="p-2.5">{isAr ? `${sh.frontRightPage} | ${sh.frontLeftPage}` : `${sh.frontLeftPage} | ${sh.frontRightPage}`}</td>
                        <td className="p-2.5">{isAr ? `${sh.backRightPage} | ${sh.backLeftPage}` : `${sh.backLeftPage} | ${sh.backRightPage}`}</td>
                        <td className="p-2.5">{sh.creepMm} mm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'preflight' && (
            <div className="space-y-3">
              {issues.length === 0 ? (
                <div className="p-10 text-center rounded-2xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 space-y-2">
                  <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
                  <p className="font-extrabold text-sm text-emerald-900 dark:text-emerald-200">
                    {isAr ? 'ممتاز! الملزمة سليمة وجاهزة للطباعة بنسبة 100%.' : 'All clear! Booklet passes preflight.'}
                  </p>
                </div>
              ) : (
                issues.map((it) => (
                  <div
                    key={it.id}
                    className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      it.severity === 'error'
                        ? 'border-red-300 bg-red-50/70 dark:bg-red-950/30'
                        : it.severity === 'warning'
                        ? 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-blue-200 bg-blue-50/50 dark:bg-blue-950/20'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          it.severity === 'error' ? 'text-red-600' : it.severity === 'warning' ? 'text-amber-600' : 'text-blue-600'
                        }`}
                      />
                      <div>
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {isAr ? it.titleAr : it.titleEn}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {isAr ? it.detailAr : it.detailEn}
                        </div>
                      </div>
                    </div>
                    {it.fixKind && (
                      <button
                        type="button"
                        onClick={() => onRunAutoFix(it.fixKind!)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold inline-flex items-center gap-1"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إصلاح تلقائي' : 'Auto-Fix'}</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'index' && (
            <div className="space-y-2">
              {crossRefs.length === 0 ? (
                <p className="text-center py-8 text-slate-500">
                  {isAr ? 'لا توجد عناوين أو قوانين مفهرسة بعد.' : 'No indexed entries yet.'}
                </p>
              ) : (
                crossRefs.map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => {
                      onJumpToPage(ref.pageIndex);
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 flex items-center justify-between gap-3 text-start"
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                      {ref.label}
                    </span>
                    <span className="font-mono font-extrabold text-blue-700 dark:text-blue-400 shrink-0 tabular-nums">
                      {isAr ? `ص ${ref.pageNumber}` : `p.${ref.pageNumber}`}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
