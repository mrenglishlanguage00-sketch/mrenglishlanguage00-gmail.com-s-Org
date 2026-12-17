import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  Info,
  Lock,
  Settings,
  Store,
  Trash2,
  Wallet,
} from 'lucide-react';
import { LibraryIcon, LibraryIconBadge } from '../../components/LibraryIcon';
import { getOrCreateDeviceFingerprint, useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import type { AddonLibrary } from '../../types/exam';

export function LibrariesStorePage({
  onOpenLibrary,
  onOpenSettings,
}: {
  onOpenLibrary: (slug: string) => void;
  onOpenSettings?: () => void;
}) {
  const { language, dialect, user, setUser, authToken, apiFetch, notify } = useApp();
  const isRtl = language === 'ar';

  const [libraries, setLibraries] = useState<AddonLibrary[]>([]);
  const [installedSlugs, setInstalledSlugs] = useState<string[]>(user?.installedLibraries || []);
  const [freeLaunchMode, setFreeLaunchMode] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [confirmUninstallLib, setConfirmUninstallLib] = useState<AddonLibrary | null>(null);
  const [unlockChoiceLib, setUnlockChoiceLib] = useState<AddonLibrary | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'math' | 'science'>('all');
  const [diagramCounts, setDiagramCounts] = useState<{
    plane_geometry?: number;
    physics_circuits?: number;
    chemistry_organic?: number;
    algebra_studio?: number;
  }>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<{
      libraries: AddonLibrary[];
      installedSlugs: string[];
      freeLaunchMode?: boolean;
    }>('/api/libraries')
      .then((res) => {
        if (!active) return;
        const slugs = res.installedSlugs || [];
        setLibraries(res.libraries || []);
        setInstalledSlugs(slugs);
        setFreeLaunchMode(Boolean(res.freeLaunchMode));

        // Fetch user's saved asset counts for installed libraries
        const tasks: Array<Promise<void>> = [];
        if (slugs.includes('plane_geometry')) {
          tasks.push(
            apiFetch<{ shapes: unknown[] }>('/api/geometry-shapes')
              .then((r) => {
                if (active) setDiagramCounts((prev) => ({ ...prev, plane_geometry: (r.shapes || []).length }));
              })
              .catch(() => {})
          );
        }
        if (slugs.includes('physics_circuits')) {
          tasks.push(
            apiFetch<{ shapes: unknown[] }>('/api/physics-shapes')
              .then((r) => {
                if (active) setDiagramCounts((prev) => ({ ...prev, physics_circuits: (r.shapes || []).length }));
              })
              .catch(() => {})
          );
        }
        if (slugs.includes('chemistry_organic')) {
          tasks.push(
            apiFetch<{ shapes: unknown[] }>('/api/chemistry-shapes')
              .then((r) => {
                if (active) setDiagramCounts((prev) => ({ ...prev, chemistry_organic: (r.shapes || []).length }));
              })
              .catch(() => {})
          );
        }
        if (slugs.includes('algebra_studio')) {
          tasks.push(
            apiFetch<{ shapes: unknown[] }>('/api/algebra-shapes')
              .then((r) => {
                if (active) setDiagramCounts((prev) => ({ ...prev, algebra_studio: (r.shapes || []).length }));
              })
              .catch(() => {})
          );
        }
        void Promise.all(tasks);
      })
      .catch((err) => {
        if (active) notify(err instanceof Error ? err.message : 'تعذر تحميل المتجر', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch, notify]);

  const handleInstall = async (
    lib: AddonLibrary,
    unlockMethod?: 'free' | 'credits' | 'mock_purchase'
  ) => {
    setBusySlug(lib.slug);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Device-Fingerprint': getOrCreateDeviceFingerprint(),
      };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const rawRes = await fetch(`/api/libraries/${lib.id}/install`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(unlockMethod ? { unlockMethod } : {}),
      });
      const data = (await rawRes.json().catch(() => ({}))) as {
        user?: typeof user;
        installedSlugs?: string[];
        requiresPurchase?: boolean;
        error?: string;
      };
      if (rawRes.status === 402 && data.requiresPurchase && !unlockMethod) {
        setUnlockChoiceLib(lib);
        return;
      }
      if (!rawRes.ok) {
        throw new Error(data.error || `Request failed (${rawRes.status})`);
      }
      setInstalledSlugs(data.installedSlugs || []);
      if (data.user) setUser(data.user);
      setUnlockChoiceLib(null);
      notify(
        isRtl
          ? `تم تثبيت «${lib.nameAr}» وإضافتها إلى قائمتك الجانبية بنجاح.`
          : `Installed "${lib.nameEn}" into your workspace.`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر تثبيت المكتبة', 'error');
    } finally {
      setBusySlug(null);
    }
  };

  const handleUninstall = async (lib: AddonLibrary, deleteDrawings: boolean) => {
    setBusySlug(lib.slug);
    try {
      const res = await apiFetch<{
        user: typeof user;
        installedSlugs: string[];
        deletedDrawingsCount?: number;
      }>(`/api/libraries/${lib.id}/uninstall`, {
        method: 'POST',
        body: JSON.stringify({ deleteDrawings }),
      });
      setInstalledSlugs(res.installedSlugs || []);
      if (res.user) setUser(res.user);
      setConfirmUninstallLib(null);
      notify(
        isRtl
          ? `تم حذف وإزالة «${lib.nameAr}»${
              deleteDrawings ? ' مع حذف جميع الرسومات والأشكال المحفوظة بداخلها.' : ' مع الإبقاء على أشكالك محفوظة.'
            }`
          : `Uninstalled "${lib.nameEn}"${deleteDrawings ? ' and deleted its saved drawings.' : '.'}`,
        'info'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر إزالة المكتبة', 'error');
    } finally {
      setBusySlug(null);
    }
  };

  const filtered = libraries.filter((lib) => categoryFilter === 'all' || lib.category === categoryFilter);

  return (
    <div className="space-y-6">
      {/* Institutional Cobalt Store Banner */}
      <div className="bg-gradient-to-br from-blue-800 via-blue-900 to-slate-900 text-white border border-blue-700/40 rounded-2xl p-6 sm:p-8 shadow-lg shadow-blue-900/10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-cyan-200">
              <Store className="w-4 h-4" />
              <span>
                {pickDialect(
                  dialect,
                  'متجر الإضافات والمكتبات التخصصية',
                  'متجر المكتبات التخصصية',
                  'SPECIALIZED ADD-ON LIBRARIES STORE'
                )}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {pickDialect(
                dialect,
                'مكتبات مساعدة متخصصة حسب مادتك الدراسية',
                'مكتبات رسم وهندسة وعلوم مخصصة لمادتك',
                'Subject-Specific Add-on Libraries'
              )}
            </h1>
            <p className="text-sm text-blue-100/85 max-w-3xl">
              {pickDialect(
                dialect,
                'أضف إلى مساحة عملك أدوات رسم وهندسة ودوائر ومخططات فيزيائية احترافية تندمج مباشرة مع محرر الأسئلة والورقة الرسمية A4.',
                'ركّب الأدوات اللي محتاجها في مادتك عشان تدخل رسومات الهندسة والفيزياء والكيمياء والجبر مباشرة في ورق A4.',
                'Extend your workspace with specialized diagram and studio libraries integrated directly into your A4 exams.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(['all', 'math', 'science'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white text-blue-900 border-white shadow-sm'
                    : 'bg-white/10 text-blue-100 border-white/15 hover:bg-white/20'
                }`}
              >
                {cat === 'all'
                  ? pickDialect(dialect, 'جميع المكتبات', 'كل المكتبات', 'All Libraries')
                  : cat === 'math'
                  ? pickDialect(dialect, 'الرياضيات والهندسة', 'الرياضيات والهندسة', 'Math & Geometry')
                  : pickDialect(dialect, 'العلوم والكيمياء والفيزياء', 'الفيزياء والكيمياء', 'Science & Labs')}
              </button>
            ))}
          </div>
        </div>

        {/* Usage Guidance Notice */}
        <div className="mt-5 rounded-xl border border-white/15 bg-white/10 backdrop-blur-xs p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-blue-50 leading-relaxed">
            <strong className="font-bold text-white">
              {pickDialect(dialect, 'إرشاد تنظيمي قبل التثبيت: ', 'ملحوظة مهمة: ', 'Workspace Policy: ')}
            </strong>
            {pickDialect(
              dialect,
              'اقرأ بطاقة الوصف والفئة المستهدفة لكل مكتبة قبل التثبيت؛ ثبّت فقط المكتبات التي تحتاجها في تخصصك لتبقى قائمتك الجانبية نظيفة وسريعة ومناسبة لطبيعة امتحاناتك.',
              'اقرأ وصف كل مكتبة وثبّت بس اللي محتاجه في تخصصك عشان تفضل قائمتك الجانبية خفيفة ومرتبة.',
              'Review the target audience & usage instructions on each card before installing. Install only what fits your teaching subject to keep your workspace clean.'
            )}
          </div>
        </div>
      </div>

      {/* Libraries Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((lib) => {
            const isInstalled = installedSlugs.includes(lib.slug);
            const isBusy = busySlug === lib.slug;

            return (
              <div
                key={lib.id}
                className={`surface-card rounded-2xl p-6 flex flex-col justify-between gap-5 transition-all ${
                  isInstalled
                    ? 'border-blue-500/60 dark:border-blue-500/60 ring-1 ring-blue-500/20'
                    : ''
                }`}
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <LibraryIconBadge lib={lib} size="lg" />
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                          {isRtl ? lib.nameAr : lib.nameEn}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {isRtl ? lib.targetAudienceAr : lib.targetAudienceEn} · v{lib.version}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-xs font-bold shrink-0 tabular-nums">
                      {!lib.isAvailable ? (
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          {isRtl ? 'قيد التجهيز' : 'Coming Soon'}
                        </span>
                      ) : lib.isFree ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {isRtl ? 'متاحة مجاناً' : 'Free & Active'}
                        </span>
                      ) : freeLaunchMode ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {isRtl ? `مفتوحة مجاناً بالمرحلة التأسيسية ($${lib.priceMonthly})` : `Free Launch ($${lib.priceMonthly})`}
                        </span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400">
                          {isRtl ? `$${lib.priceMonthly}/شهرياً · أو 1 رصيد` : `$${lib.priceMonthly}/mo · or 1 credit`}
                        </span>
                      )}
                      {isInstalled && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 dark:text-blue-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isRtl ? 'مثبتة لديك' : 'Installed'}
                          {lib.slug === 'plane_geometry' && typeof diagramCounts.plane_geometry === 'number' && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' · '}
                              {isRtl ? `${diagramCounts.plane_geometry} شكل محفوظ` : `${diagramCounts.plane_geometry} saved`}
                            </span>
                          )}
                          {lib.slug === 'physics_circuits' && typeof diagramCounts.physics_circuits === 'number' && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' · '}
                              {isRtl ? `${diagramCounts.physics_circuits} مخطط محفوظ` : `${diagramCounts.physics_circuits} saved`}
                            </span>
                          )}
                          {lib.slug === 'chemistry_organic' && typeof diagramCounts.chemistry_organic === 'number' && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' · '}
                              {isRtl ? `${diagramCounts.chemistry_organic} بنية محفوظة` : `${diagramCounts.chemistry_organic} saved`}
                            </span>
                          )}
                          {lib.slug === 'algebra_studio' && typeof diagramCounts.algebra_studio === 'number' && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' · '}
                              {isRtl ? `${diagramCounts.algebra_studio} رسم جبري محفوظ` : `${diagramCounts.algebra_studio} saved`}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {isRtl ? lib.taglineAr : lib.taglineEn}
                  </p>

                  {/* Usage Policy & Instructions Box */}
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <div className="font-bold text-slate-900 dark:text-white mb-1">
                      {isRtl ? 'دليل الاستخدام والفئة المستهدفة:' : 'Usage Guide & Target Audience:'}
                    </div>
                    {isRtl ? lib.usageGuideAr : lib.usageGuideEn}
                  </div>

                  {/* Features List */}
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {(isRtl ? lib.featuresAr : lib.featuresEn).map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  {!lib.isAvailable ? (
                    <button
                      type="button"
                      disabled
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{isRtl ? 'ستُفعّل من إدارة المنصة قريباً' : 'Pending Platform Release'}</span>
                    </button>
                  ) : isInstalled ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenLibrary(lib.slug)}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        <LibraryIcon lib={lib} className="w-4 h-4 text-white dark:text-white" />
                        <span>{isRtl ? 'فتح المكتبة الآن' : 'Open Library Studio'}</span>
                      </button>
                      {onOpenSettings && (
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                          title={isRtl ? 'ضبط إعدادات المكتبة التخصصية' : 'Configure Library Settings'}
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'الإعدادات' : 'Settings'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmUninstallLib(lib)}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'حذف وإزالة' : 'Uninstall'}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleInstall(lib)}
                      className="w-full px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap shadow-sm shadow-blue-700/15"
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {isBusy
                          ? isRtl
                            ? 'جاري التثبيت...'
                            : 'Installing...'
                          : isRtl
                          ? lib.isFree || freeLaunchMode
                            ? 'تثبيت المكتبة مجاناً'
                            : `تفعيل وتثبيت ($${lib.priceMonthly}/شهرياً)`
                          : lib.isFree || freeLaunchMode
                          ? 'Install Library Free'
                          : `Unlock & Install ($${lib.priceMonthly}/mo)`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Paid Library Unlock Modal */}
      {unlockChoiceLib && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !busySlug && setUnlockChoiceLib(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <LibraryIconBadge lib={unlockChoiceLib} size="md" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  {isRtl ? `تفعيل مكتبة «${unlockChoiceLib.nameAr}»` : `Unlock "${unlockChoiceLib.nameEn}"`}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed tabular-nums">
                  {isRtl
                    ? `هذه المكتبة الاحترافية مدفوعة ($${unlockChoiceLib.priceMonthly}/شهرياً). يمكنك فتحها عبر رصيدك (${user?.examCredits || 0} رصيد متاح) أو التفعيل التجريبي الفوري أو طلب المنحة من الإدارة.`
                    : `This studio add-on is a paid tier ($${unlockChoiceLib.priceMonthly}/mo). Unlock using 1 credit (${user?.examCredits || 0} available), mock checkout, or request an admin grant.`}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(busySlug) || (user?.examCredits || 0) < 1}
                onClick={() => handleInstall(unlockChoiceLib, 'credits')}
                className="w-full px-4 py-2.5 rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 text-xs font-bold flex items-center justify-between gap-2 disabled:opacity-50 hover:bg-blue-100 dark:hover:bg-blue-950/70"
              >
                <span className="inline-flex items-center gap-2">
                  <Wallet className="w-4 h-4" />
                  <span>{isRtl ? 'التفعيل بخصم 1 رصيد من محفظتك' : 'Unlock Using 1 Credit'}</span>
                </span>
                <span className="tabular-nums">
                  {isRtl ? `المتاح: ${user?.examCredits || 0}` : `Available: ${user?.examCredits || 0}`}
                </span>
              </button>

              <button
                type="button"
                disabled={Boolean(busySlug)}
                onClick={() => handleInstall(unlockChoiceLib, 'mock_purchase')}
                className="w-full px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-between gap-2 disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  <span>{isRtl ? 'دفع وتفعيل فوري (بيئة تجريبية)' : 'Mock Purchase & Instant Unlock'}</span>
                </span>
                <span className="tabular-nums">${unlockChoiceLib.priceMonthly}</span>
              </button>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={Boolean(busySlug)}
                onClick={() => setUnlockChoiceLib(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmUninstallLib && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !busySlug && setConfirmUninstallLib(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  {isRtl ? 'تنبيه قبل حذف المكتبة' : 'Uninstall Library Warning'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl
                    ? `سيتم حذف المكتبة «${confirmUninstallLib.nameAr}» بالكامل بجميع الرسومات والأشكال المحفوظة بداخلها وإزالتها من حسابك. هل أنت متأكد؟`
                    : `Deleting "${confirmUninstallLib.nameEn}" will permanently remove all saved drawings inside it from your account. Continue?`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={Boolean(busySlug)}
                onClick={() => setConfirmUninstallLib(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                {isRtl ? 'تراجع' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={Boolean(busySlug)}
                onClick={() => handleUninstall(confirmUninstallLib, true)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {isRtl ? 'حذف المكتبة وكل الرسومات' : 'Delete Library & Drawings'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
