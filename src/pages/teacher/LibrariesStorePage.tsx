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
  const { dialect, user, setUser, authToken, apiFetch, notify } = useApp();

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
        if (active)
          notify(
            err instanceof Error
              ? err.message
              : pickDialect(dialect, 'تعذر تحميل متجر المكتبات', 'تعذر فتح المتجر', 'Failed to load store'),
            'error'
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch, dialect, notify]);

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
        pickDialect(
          dialect,
          `تم تثبيت «${lib.nameAr}» وإضافتها إلى قائمتك الجانبية بنجاح.`,
          `اتركبت مكتبة «${lib.nameAr}» وظهرت في قائمتك الجانبية.`,
          `Installed "${lib.nameEn}" into your workspace.`
        ),
        'success'
      );
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : pickDialect(dialect, 'تعذر تثبيت المكتبة', 'حصلت مشكلة في التثبيت', 'Installation failed'),
        'error'
      );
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
        pickDialect(
          dialect,
          `تم حذف وإزالة «${lib.nameAr}»${
            deleteDrawings ? ' مع حذف جميع الرسومات والأشكال المحفوظة بداخلها.' : ' مع الإبقاء على أشكالك محفوظة.'
          }`,
          `اتشالت مكتبة «${lib.nameAr}»${deleteDrawings ? ' واتمسحت الرسومات المحفوظة جواها.' : '.'}`,
          `Uninstalled "${lib.nameEn}"${deleteDrawings ? ' and deleted its saved drawings.' : '.'}`
        ),
        'info'
      );
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : pickDialect(dialect, 'تعذر إزالة المكتبة', 'حصلت مشكلة في الحذف', 'Uninstall failed'),
        'error'
      );
    } finally {
      setBusySlug(null);
    }
  };

  const filtered = libraries.filter((lib) => categoryFilter === 'all' || lib.category === categoryFilter);
  const isEn = dialect === 'en';

  return (
    <div className="space-y-8">
      {/* Open Architectural Header Band (No Boxy Gradient Card) */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
              <Store className="w-4 h-4" />
              <span>
                {pickDialect(
                  dialect,
                  'متجر الإضافات والمكتبات التخصصية',
                  'متجر المكتبات التخصصية',
                  'SPECIALIZED ADD-ON LIBRARIES'
                )}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(
                dialect,
                'مكتبات مساعدة متخصصة حسب مادتك الدراسية',
                'مكتبات رسم وهندسة وعلوم مخصصة لمادتك',
                'Subject-Specific Studio Libraries'
              )}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {pickDialect(
                dialect,
                'أضف إلى مساحة عملك أدوات رسم وهندسة ودوائر ومخططات فيزيائية احترافية تندمج مباشرة مع محرر الأسئلة والورقة الرسمية A4.',
                'ركّب الأدوات اللي محتاجها في مادتك عشان تدخل رسومات الهندسة والفيزياء والكيمياء والجبر مباشرة في ورق A4.',
                'Extend your workspace with specialized diagram and studio libraries integrated directly into your A4 exams.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 shrink-0">
            {(['all', 'math', 'science'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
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

        {/* Clean Hairline Policy Note */}
        <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 bg-[#F4F7FB] dark:bg-slate-900/50 border-y border-slate-200/80 dark:border-slate-800 px-4 py-3 rounded-lg">
          <Info className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-slate-900 dark:text-white">
              {pickDialect(dialect, 'إرشاد تنظيمي: ', 'ملحوظة مهمة: ', 'Workspace Policy: ')}
            </strong>
            {pickDialect(
              dialect,
              'راجع وصف كل مكتبة والفئة المستهدفة قبل التثبيت؛ ثبّت فقط المكتبات المناسبة لتخصصك لتظل قائمتك الجانبية مركزة ومنظمة.',
              'اقرأ وصف كل مكتبة وثبّت بس اللي محتاجه في تخصصك عشان تفضل قائمتك الجانبية مرتبة وخفيفة.',
              'Review the target audience & usage instructions on each library before installing to keep your sidebar focused on your subject.'
            )}
          </p>
        </div>
      </div>

      {/* Architectural 2x2 Matrix / Clean Divider Layout */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#0D1526]">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 p-7 animate-pulse bg-slate-50/40 dark:bg-slate-900/40" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#0D1526]">
          {filtered.map((lib, idx) => {
            const isInstalled = installedSlugs.includes(lib.slug);
            const isBusy = busySlug === lib.slug;
            const savedCount =
              lib.slug === 'plane_geometry'
                ? diagramCounts.plane_geometry
                : lib.slug === 'physics_circuits'
                ? diagramCounts.physics_circuits
                : lib.slug === 'chemistry_organic'
                ? diagramCounts.chemistry_organic
                : diagramCounts.algebra_studio;

            return (
              <div
                key={lib.id}
                className={`p-6 sm:p-7 flex flex-col justify-between gap-6 border-slate-200 dark:border-slate-800 ${
                  idx % 2 === 1 ? 'lg:border-s' : ''
                } ${idx >= 2 ? 'border-t' : ''} ${
                  isInstalled ? 'bg-blue-50/20 dark:bg-blue-950/15' : ''
                }`}
              >
                <div className="space-y-4">
                  {/* Studio Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <LibraryIconBadge lib={lib} size="lg" />
                      <div>
                        <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug">
                          {isEn ? lib.nameEn : lib.nameAr}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {isEn ? lib.targetAudienceEn : lib.targetAudienceAr} · v{lib.version}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-xs font-bold shrink-0 tabular-nums">
                      {!lib.isAvailable ? (
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          {pickDialect(dialect, 'قيد التجهيز', 'قريباً', 'Coming Soon')}
                        </span>
                      ) : lib.isFree ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {pickDialect(dialect, 'مشمولة في الباقة', 'متاحة في حسابك', 'Included in Account')}
                        </span>
                      ) : freeLaunchMode ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {pickDialect(
                            dialect,
                            `مفعّلة ضمن الصلاحية ($${lib.priceMonthly})`,
                            `متاحة في صلاحيتك ($${lib.priceMonthly})`,
                            `Active Entitlement ($${lib.priceMonthly})`
                          )}
                        </span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400">
                          {pickDialect(
                            dialect,
                            `$${lib.priceMonthly}/شهرياً · أو 1 رصيد`,
                            `$${lib.priceMonthly}/شهرياً · أو رصيد واحد`,
                            `$${lib.priceMonthly}/mo · or 1 credit`
                          )}
                        </span>
                      )}

                      {isInstalled && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 dark:text-blue-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {pickDialect(dialect, 'مثبّتة لديك', 'راكبة عندك', 'Installed')}
                          {typeof savedCount === 'number' && (
                            <span className="text-slate-500 dark:text-slate-400 font-normal">
                              {' · '}
                              {pickDialect(dialect, `${savedCount} عنصر محفوظ`, `${savedCount} شكل محفوظ`, `${savedCount} saved`)}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {isEn ? lib.taglineEn : lib.taglineAr}
                  </p>

                  {/* Hairline-Separated Usage Scope (Zero Nested Boxes) */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-900 dark:text-slate-200">
                      {pickDialect(dialect, 'دليل الاستخدام والفئة المستهدفة: ', 'مناسبة لمين وطريقة شغلها: ', 'Scope & Usage: ')}
                    </span>
                    {isEn ? lib.usageGuideEn : lib.usageGuideAr}
                  </div>

                  {/* Features List */}
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {(isEn ? lib.featuresEn : lib.featuresAr).map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Actions Footer */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  {!lib.isAvailable ? (
                    <button
                      type="button"
                      disabled
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{pickDialect(dialect, 'ستُفعّل من إدارة المنصة قريباً', 'هتتوفر قريباً من الإدارة', 'Pending Platform Release')}</span>
                    </button>
                  ) : isInstalled ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenLibrary(lib.slug)}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        <LibraryIcon lib={lib} className="w-4 h-4 text-white dark:text-white" />
                        <span>{pickDialect(dialect, 'فتح الاستوديو الآن', 'افتح المكتبة دلوقتي', 'Open Library Studio')}</span>
                      </button>
                      {onOpenSettings && (
                        <button
                          type="button"
                          onClick={onOpenSettings}
                          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                          title={pickDialect(dialect, 'ضبط إعدادات المكتبة التخصصية', 'إعدادات المكتبة', 'Configure Library Settings')}
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>{pickDialect(dialect, 'الإعدادات', 'الإعدادات', 'Settings')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmUninstallLib(lib)}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{pickDialect(dialect, 'إزالة', 'حذف', 'Uninstall')}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleInstall(lib)}
                      className="w-full px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {isBusy
                          ? pickDialect(dialect, 'جاري التثبيت...', 'بيتم التثبيت...', 'Installing...')
                          : lib.isFree || freeLaunchMode
                          ? pickDialect(dialect, 'تثبيت وتفعيل المكتبة', 'ركّب المكتبة دلوقتي', 'Install & Activate Library')
                          : pickDialect(
                              dialect,
                              `تفعيل وتثبيت ($${lib.priceMonthly}/شهرياً)`,
                              `تفعيل وتركيب ($${lib.priceMonthly}/شهرياً)`,
                              `Unlock & Install ($${lib.priceMonthly}/mo)`
                            )}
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
                  {pickDialect(
                    dialect,
                    `تفعيل مكتبة «${unlockChoiceLib.nameAr}»`,
                    `تفعيل مكتبة «${unlockChoiceLib.nameAr}»`,
                    `Unlock "${unlockChoiceLib.nameEn}"`
                  )}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed tabular-nums">
                  {pickDialect(
                    dialect,
                    `هذه المكتبة مفعّلة ضمن الباقة المتقدمة ($${unlockChoiceLib.priceMonthly}/شهرياً). يمكنك تفعيلها بخصم 1 رصيد (${user?.examCredits || 0} رصيد متاح) أو التفعيل الفوري.`,
                    `المكتبة دي ضمن الباقات المتقدمة ($${unlockChoiceLib.priceMonthly}/شهرياً). تقدر تفتحها بـ 1 رصيد (${user?.examCredits || 0} متاح) أو بالتفعيل الفوري.`,
                    `This studio add-on is a paid tier ($${unlockChoiceLib.priceMonthly}/mo). Unlock using 1 credit (${user?.examCredits || 0} available), instant checkout, or request an admin grant.`
                  )}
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
                  <span>{pickDialect(dialect, 'التفعيل بخصم 1 رصيد من محفظتك', 'تفعيل بخصم رصيد واحد', 'Unlock Using 1 Credit')}</span>
                </span>
                <span className="tabular-nums">
                  {pickDialect(dialect, `المتاح: ${user?.examCredits || 0}`, `المتاح: ${user?.examCredits || 0}`, `Available: ${user?.examCredits || 0}`)}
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
                  <span>{pickDialect(dialect, 'تفعيل فوري للمكتبة', 'تفعيل فوري دلوقتي', 'Instant Activation')}</span>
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
                {pickDialect(dialect, 'إغلاق', 'قفل', 'Close')}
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
                  {pickDialect(dialect, 'تنبيه قبل حذف المكتبة', 'تنبيه قبل مسح المكتبة', 'Uninstall Library Warning')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickDialect(
                    dialect,
                    `سيتم حذف المكتبة «${confirmUninstallLib.nameAr}» بالكامل بجميع الرسومات والأشكال المحفوظة بداخلها وإزالتها من حسابك. هل أنت متأكد؟`,
                    `المكتبة «${confirmUninstallLib.nameAr}» هتتمسح بكل الرسومات والأشكال اللي جواها. متأكد تكمل؟`,
                    `Deleting "${confirmUninstallLib.nameEn}" will permanently remove all saved drawings inside it from your account. Continue?`
                  )}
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
                {pickDialect(dialect, 'تراجع', 'إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={Boolean(busySlug)}
                onClick={() => handleUninstall(confirmUninstallLib, true)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {pickDialect(dialect, 'حذف المكتبة وكل الرسومات', 'احذف المكتبة والرسومات', 'Delete Library & Drawings')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
