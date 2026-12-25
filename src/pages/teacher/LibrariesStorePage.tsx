import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  Info,
  Lock,
  Search,
  Settings,
  Store,
  Trash2,
  Wallet,
} from 'lucide-react';
import { LibraryIcon, LibraryIconBadge } from '../../components/LibraryIcon';
import { getOrCreateDeviceFingerprint, useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import { ALGEBRA_PRESETS } from '../../lib/algebraEngine';
import { BOOKLET_COVER_TEMPLATES, BOOKLET_THEMES } from '../../lib/bookletPresets';
import { CHEMISTRY_PRESETS } from '../../lib/chemistryEngine';
import { GEOMETRY_PRESETS } from '../../lib/geometryEngine';
import { PHYSICS_PRESETS } from '../../lib/physicsEngine';
import type { AddonLibrary } from '../../types/exam';

const LIVE_PRESET_COUNTS: Record<string, number> = {
  plane_geometry: GEOMETRY_PRESETS.length,
  physics_circuits: PHYSICS_PRESETS.length,
  chemistry_organic: CHEMISTRY_PRESETS.length,
  algebra_studio: ALGEBRA_PRESETS.length,
  booklets_studio: BOOKLET_COVER_TEMPLATES.length + BOOKLET_THEMES.length,
};

function sanitizeLabDisplayText(raw: string, dialect: string): string {
  const s = String(raw || '');
  if (dialect === 'en') {
    return s.replace(/\bstudio\b/gi, 'Lab');
  }
  const replacement = dialect === 'ar_egyptian' ? 'معمل' : 'مختبر';
  return s.replace(/استوديو|ستوديو/g, replacement);
}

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
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'math' | 'science' | 'publishing'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'installed' | 'available'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [diagramCounts, setDiagramCounts] = useState<{
    plane_geometry?: number;
    physics_circuits?: number;
    chemistry_organic?: number;
    algebra_studio?: number;
    booklets_studio?: number;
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
        if (slugs.includes('booklets_studio')) {
          tasks.push(
            apiFetch<{ booklets: unknown[] }>('/api/booklets')
              .then((r) => {
                if (active) setDiagramCounts((prev) => ({ ...prev, booklets_studio: (r.booklets || []).length }));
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

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filtered = libraries.filter((lib) => {
    if (categoryFilter !== 'all' && lib.category !== categoryFilter) return false;
    const isInstalled = installedSlugs.includes(lib.slug);
    if (statusFilter === 'installed' && !isInstalled) return false;
    if (statusFilter === 'available' && !lib.isAvailable) return false;
    if (normalizedSearch) {
      const hay = `${lib.nameAr} ${lib.nameEn} ${lib.taglineAr} ${lib.taglineEn} ${lib.targetAudienceAr} ${lib.targetAudienceEn}`.toLowerCase();
      if (!hay.includes(normalizedSearch)) return false;
    }
    return true;
  });
  const isEn = dialect === 'en';
  const totalLivePresets =
    GEOMETRY_PRESETS.length +
    PHYSICS_PRESETS.length +
    CHEMISTRY_PRESETS.length +
    ALGEBRA_PRESETS.length +
    BOOKLET_COVER_TEMPLATES.length +
    BOOKLET_THEMES.length;

  return (
    <div className="space-y-8">
      {/* Open Architectural Header Band (No Boxy Gradient Card) */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono font-bold text-blue-700 dark:text-blue-400">
              <Store className="w-4 h-4" />
              <span>
                {pickDialect(
                  dialect,
                  `متجر الإضافات والمكتبات التخصصية · ${totalLivePresets}+ قالباً جاهزاً`,
                  `متجر المكتبات التخصصية · ${totalLivePresets}+ قالب جاهز`,
                  `SPECIALIZED ADD-ON LIBRARIES · ${totalLivePresets}+ PRESETS`
                )}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(
                dialect,
                'مكتبات مساعدة متخصصة حسب مادتك الدراسية',
                'مكتبات رسم وهندسة وعلوم مخصصة لمادتك',
                'Subject-Specific Lab Libraries'
              )}
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {pickDialect(
                dialect,
                'أضف إلى مساحة عملك أدوات رسم وهندسة ودوائر ومخططات فيزيائية احترافية تندمج مباشرة مع محرر الأسئلة والورقة الرسمية A4.',
                'ركّب الأدوات اللي محتاجها في مادتك عشان تدخل رسومات الهندسة والفيزياء والكيمياء والجبر مباشرة في ورق A4.',
                'Extend your workspace with specialized diagram and lab libraries integrated directly into your A4 exams.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
              {(['all', 'publishing', 'math', 'science'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {cat === 'all'
                    ? pickDialect(dialect, 'جميع المكتبات', 'كل المكتبات', 'All Libraries')
                    : cat === 'publishing'
                    ? pickDialect(dialect, 'المذكرات والنشر التعليمي', 'المذكرات والملازم', 'Booklets & Publishing')
                    : cat === 'math'
                    ? pickDialect(dialect, 'الرياضيات والهندسة', 'الرياضيات والهندسة', 'Math & Geometry')
                    : pickDialect(dialect, 'العلوم والكيمياء والفيزياء', 'الفيزياء والكيمياء', 'Science & Labs')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search + Availability Filter Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pickDialect(
                dialect,
                'ابحث عن مكتبة أو أداة رسم...',
                'دوّر على مكتبة أو أداة...',
                'Search libraries or lab tools...'
              )}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 native-segmented w-fit">
            {([
              { id: 'all', ar: 'الكل', eg: 'الكل', en: 'All' },
              { id: 'available', ar: 'المتاحة للتفعيل', eg: 'المتاحة دلوقتي', en: 'Available' },
              { id: 'installed', ar: `المثبّتة (${installedSlugs.length})`, eg: `الراكبة (${installedSlugs.length})`, en: `Installed (${installedSlugs.length})` },
            ] as const).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === st.id
                    ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {pickDialect(dialect, st.ar, st.eg, st.en)}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Hairline Policy Note */}
        <div className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-400 bg-[#F4F7FB] dark:bg-slate-900/50 border-y border-slate-200/80 dark:border-slate-800 px-4 py-3 rounded-lg">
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

      {/* Balanced Responsive Card Grid (Full-Width on 2K/4K Screens) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-6 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 rounded-2xl surface-card text-center space-y-2">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            {pickDialect(dialect, 'لا توجد مكتبات مطابقة للبحث', 'مفيش مكتبات مطابقة لبحثك', 'No libraries match your filters')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
              setStatusFilter('all');
            }}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
          >
            {pickDialect(dialect, 'عرض جميع المكتبات', 'عرض كل المكتبات', 'Reset filters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-6">
          {filtered.map((lib) => {
            const isInstalled = installedSlugs.includes(lib.slug);
            const isBusy = busySlug === lib.slug;
            const livePresetCount = LIVE_PRESET_COUNTS[lib.slug];
            const savedCount =
              lib.slug === 'plane_geometry'
                ? diagramCounts.plane_geometry
                : lib.slug === 'physics_circuits'
                ? diagramCounts.physics_circuits
                : lib.slug === 'chemistry_organic'
                ? diagramCounts.chemistry_organic
                : lib.slug === 'booklets_studio'
                ? diagramCounts.booklets_studio
                : diagramCounts.algebra_studio;

            return (
              <div
                key={lib.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 transition-all bg-white dark:bg-[#0D1526] ${
                  isInstalled
                    ? 'border-blue-300 dark:border-blue-700/70 ring-1 ring-blue-100 dark:ring-blue-900/40'
                    : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="space-y-4">
                  {/* Lab Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <LibraryIconBadge lib={lib} size="lg" />
                      <div>
                        <h2 className="text-lg font-bold text-slate-950 dark:text-white leading-snug">
                          {sanitizeLabDisplayText(isEn ? lib.nameEn : lib.nameAr, dialect)}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {isEn ? lib.targetAudienceEn : lib.targetAudienceAr} · v{lib.version}
                          {livePresetCount ? ` · ${livePresetCount}+ ${pickDialect(dialect, 'قالب', 'قالب', 'presets')}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-xs sm:text-sm font-bold shrink-0 tabular-nums">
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
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 dark:text-blue-400">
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

                  <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
                    {sanitizeLabDisplayText(isEn ? lib.taglineEn : lib.taglineAr, dialect)}
                  </p>

                  {/* Hairline-Separated Usage Scope (Zero Nested Boxes) */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-900 dark:text-slate-200">
                      {pickDialect(dialect, 'دليل الاستخدام والفئة المستهدفة: ', 'مناسبة لمين وطريقة شغلها: ', 'Scope & Usage: ')}
                    </span>
                    {sanitizeLabDisplayText(isEn ? lib.usageGuideEn : lib.usageGuideAr, dialect)}
                  </div>

                  {/* Features List */}
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {(isEn ? lib.featuresEn : lib.featuresAr).map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{sanitizeLabDisplayText(feat, dialect)}</span>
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
                        <span>{pickDialect(dialect, 'فتح المختبر الآن', 'افتح المعمل دلوقتي', 'Open Lab')}</span>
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
                    `This lab add-on is a paid tier ($${unlockChoiceLib.priceMonthly}/mo). Unlock using 1 credit (${user?.examCredits || 0} available), instant checkout, or request an admin grant.`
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
