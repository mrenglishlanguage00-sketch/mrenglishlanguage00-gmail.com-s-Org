import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Clock,
  Compass,
  Cpu,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Layers,
  Lock,
  Play,
  QrCode,
  ShieldCheck,
  Sliders,
  Star,
  TrendingUp,
} from 'lucide-react';
import heroGlass3dImg from '../assets/images/hero_exam_glass_3d_1798738468509.jpg';
import versionsFlatlayImg from '../assets/images/exam_landing_versions_1797679164780.jpg';
import studiosBannerImg from '../assets/images/exam_landing_studios_1797679165314.jpg';
import {
  A4AnswerKeyRenderer,
  A4BubbleSheetRenderer,
  A4ExamRenderer,
} from '../components/A4PaperRenderer';
import {
  BookletFrameOverlay,
  BookletHeadingVisual,
  BookletPageNumberBadge,
} from '../components/BookletRenderer';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { Floating3DOrnaments } from '../components/Interactive3DBook';
import { LibraryPreviewArtwork } from '../components/LibraryPreviewArtwork';
import { InteractiveManualBook } from '../components/guide/InteractiveManualBook';
import { PlatformFooter } from '../components/PlatformFooter';
import { GlassIconTile, ScrollReveal } from '../components/ScrollReveal';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import { getCanonicalAddonLibraries } from '../lib/canonicalLibraries';
import { getUiCopy, pickDialect } from '../i18n/translations';
import { ALGEBRA_PRESETS } from '../lib/algebraEngine';
import {
  BOOKLET_COVER_TEMPLATES,
  BOOKLET_HEADING_STYLES,
  BOOKLET_PAGE_FRAMES,
  BOOKLET_PAGE_NUMBER_BADGES,
  BOOKLET_QUESTION_BOX_STYLES,
  BOOKLET_THEMES,
} from '../lib/bookletPresets';
import { CHEMISTRY_PRESETS } from '../lib/chemistryEngine';
import { GEOMETRY_PRESETS } from '../lib/geometryEngine';
import { getLandingSpecimenBundle, type SpecimenArchetype } from '../lib/landingSpecimen';
import { PHYSICS_PRESETS } from '../lib/physicsEngine';
import { ACADEMIC_PRESETS } from '../lib/templatePresets';

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'reset'
  | 'admin-setup'
  | 'guide'
  | 'dashboard'
  | 'admin';

type SpecimenDocView = 'paper' | 'answer_key' | 'omr';
type CapabilitySpotlight = 'a4' | 'banks' | 'versions' | 'omr' | 'security';

export function LandingPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { language, dialect, plans, user } = useApp();
  const isRtl = language === 'ar';
  const copy = getUiCopy(dialect);

  const [specimenArchetype, setSpecimenArchetype] = useState<SpecimenArchetype>('royal_official');
  const [specimenDocView, setSpecimenDocView] = useState<SpecimenDocView>('paper');
  const [selectedVersionIdx, setSelectedVersionIdx] = useState<number>(0);
  const [activeCapability, setActiveCapability] = useState<CapabilitySpotlight>('a4');
  const [showcasePaletteIdx, setShowcasePaletteIdx] = useState<number>(0);

  const SHOWCASE_PALETTES = [
    { nameAr: 'أزرق أكاديمي', nameEn: 'Academic Cobalt', primary: '#1e3a8a', accent: '#0d9488' },
    { nameAr: 'زمردي ومذهّب', nameEn: 'Emerald Gold', primary: '#064e3b', accent: '#ca8a04' },
    { nameAr: 'عنابي ملكي', nameEn: 'Royal Burgundy', primary: '#4a0e1f', accent: '#c9a227' },
    { nameAr: 'نيلي عصري', nameEn: 'Obsidian Indigo', primary: '#1e1b4b', accent: '#0284c7' },
  ] as const;
  const activePalette = SHOWCASE_PALETTES[showcasePaletteIdx] || SHOWCASE_PALETTES[0];

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const [catalogCat, setCatalogCat] = useState<'all' | 'active' | 'upcoming' | 'math' | 'science' | 'languages' | 'humanities' | 'publishing'>('all');
  const allLibraries = useMemo(() => getCanonicalAddonLibraries(), []);
  const liveLibCount = allLibraries.filter((l) => l.isAvailable).length;
  const upcomingLibCount = allLibraries.length - liveLibCount;
  const filteredCatalogLibs = useMemo(() => {
    if (catalogCat === 'all') return allLibraries;
    if (catalogCat === 'active') return allLibraries.filter((l) => l.isAvailable);
    if (catalogCat === 'upcoming') return allLibraries.filter((l) => !l.isAvailable);
    return allLibraries.filter((l) => l.category === catalogCat);
  }, [allLibraries, catalogCat]);

  const specimenBundle = useMemo(
    () => getLandingSpecimenBundle(specimenArchetype),
    [specimenArchetype]
  );
  const activeSpecimenVersion =
    specimenBundle.versions[selectedVersionIdx] ?? specimenBundle.versions[0];

  return (
    <div className="min-h-screen w-full bg-[#F5F9FF] dark:bg-[#060C18] text-slate-900 dark:text-slate-100 transition-colors duration-200 flex flex-col">
      {/* Subtle Full-Width Bismillah Calligraphic Crown — Preserved as requested */}
      <div
        dir="rtl"
        className="w-full border-b border-blue-100/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#081020] py-2 px-4"
      >
        <div className="page-band flex items-center justify-center gap-5">
          <span
            aria-hidden="true"
            className="hidden sm:block h-px flex-1 max-w-44 bg-gradient-to-r from-transparent to-[#0B4CE6]/30 dark:to-blue-400/30"
          />
          <p className="bismillah-calligraphy text-lg sm:text-xl font-bold text-[#0A2558] dark:text-blue-100 select-none">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <span
            aria-hidden="true"
            className="hidden sm:block h-px flex-1 max-w-44 bg-gradient-to-l from-transparent to-[#0B4CE6]/30 dark:to-blue-400/30"
          />
        </div>
      </div>

      {/* ACT I — AIRY LIGHT-BLUE GLASSMORPHIC HERO SHOWCASE (180° Redesign Matching Reference) */}
      <section
        id="top"
        className="w-full relative overflow-hidden pt-4 sm:pt-6 pb-10 sm:pb-14 px-3 sm:px-6 lg:px-8"
      >
        {/* Ambient Soft Sky Backdrop Wave */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-[#EAF2FF]/90 via-[#F4F8FF]/70 to-transparent dark:from-[#0C1D3A]/60 dark:via-[#081224]/30 dark:to-transparent"
        />

        {/* Rounded Glass Hero Card Shell (mirrors reference silhouette) */}
        <div className="relative max-w-[1380px] mx-auto rounded-[2rem] bg-white dark:bg-[#0B1528] border border-blue-100/90 dark:border-blue-900/40 shadow-[0_24px_70px_-28px_rgba(11,76,230,0.22)] dark:shadow-[0_24px_70px_-28px_rgba(0,0,0,0.65)] overflow-hidden">
          {/* Soft Diagonal Blue Wave Background Ribbon Inside Hero Card */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 620"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-90 dark:opacity-25"
          >
            <defs>
              <linearGradient id="heroWaveSoft" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EFF6FF" />
                <stop offset="55%" stopColor="#DBEAFE" />
                <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.6" />
              </linearGradient>
              <linearGradient id="heroWaveDeep" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#0B4CE6" stopOpacity="0.32" />
              </linearGradient>
            </defs>
            <path
              d="M660,0 C740,150 560,290 690,460 C770,560 980,620 1200,620 L1200,0 Z"
              fill="url(#heroWaveSoft)"
            />
            <path
              d="M840,0 C900,140 780,260 940,390 C1040,470 1120,510 1200,520 L1200,0 Z"
              fill="url(#heroWaveDeep)"
            />
          </svg>
          <Floating3DOrnaments variant="hero" />

          {/* Clean Minimal Inside-Card Sticky-Style Masthead */}
          <header className="relative z-20 px-5 sm:px-9 lg:px-12 pt-5 sm:pt-6 pb-4 flex items-center justify-between gap-4">
            {/* Zone 1: Brand Emblem & Wordmark */}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2.5 text-[#0A2558] dark:text-white whitespace-nowrap shrink-0"
            >
              <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-800/60 shadow-sm p-1 flex items-center justify-center">
                <img
                  src="/assets/aistudio/image_23b4a220.png"
                  alt="Exam Store"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight">
                {copy.brand}
              </span>
            </a>

            {/* Zone 2: Minimal Centered 5-Link Single-Line Navigation */}
            <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600 dark:text-slate-300">
              <a
                href="#specimen"
                className="hover:text-[#0B4CE6] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {pickDialect(dialect, 'الامتحانات', 'الامتحانات', 'Exams')}
              </a>
              <a
                href="#booklet-showcase"
                className="hover:text-[#0B4CE6] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {pickDialect(dialect, 'الملازم والكتب', 'المذكرات والملازم', 'Booklets')}
              </a>
              <a
                href="#capabilities"
                className="hover:text-[#0B4CE6] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navFeatures}
              </a>
              <a
                href="#pricing"
                className="hover:text-[#0B4CE6] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navPricing}
              </a>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="hover:text-[#0B4CE6] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
              >
                {copy.navGuide}
              </button>
            </nav>

            {/* Zone 3: Language + Theme + Clean Login CTA */}
            <div className="flex items-center gap-2 shrink-0">
              <DialectSwitcher compact />
              <ThemeToggleSwitch size="sm" />
              <button
                type="button"
                onClick={() =>
                  onNavigate(user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'login')
                }
                className="px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white bg-[#0B4CE6] hover:bg-[#083AB3] rounded-full shadow-md shadow-blue-600/20 transition-all whitespace-nowrap shrink-0 min-h-[38px]"
              >
                {user ? copy.dashboard : copy.login}
              </button>
            </div>
          </header>

          {/* Hero Main 2-Column Content (Copy + 3D Glossy Illustration) */}
          <div className="relative z-10 px-5 sm:px-9 lg:px-12 pt-5 sm:pt-8 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Start Column: Bold Navy Headline, Concise Lead & Pill CTA + Play Button */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <h1
                className="font-display font-extrabold text-[#0A2558] dark:text-white leading-[1.18] tracking-tight max-w-[18ch]"
                style={{ fontSize: 'clamp(2.05rem, 3.65vw, 3.55rem)', textWrap: 'balance' }}
              >
                {copy.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-[52ch]">
                {pickDialect(
                  dialect,
                  'منظومة تعليمية شاملة تتوسّع باستمرار بمكتبات متخصصة جديدة — ملازم وكتب فاخرة، امتحانات رسمية A4، بنوك أسئلة، معامل رسم علمي، والمزيد في كل تحديث — بالعربية والإنجليزية.',
                  'منصة تعليمية كاملة ومفتوحة للمستقبل، كل فترة بتنزل فيها مكتبات وخدمات جديدة: ملازم ومذكرات فخمة، امتحانات A4، بنوك أسئلة، معامل رسم، وحاجات تانية كتير — عربي وإنجليزي.',
                  'An evolving multi-service publishing platform where new specialized libraries arrive continuously — luxury booklets, balanced A4 exams, question banks, STEM CAD labs, and more.'
                )}
              </p>

              {/* Signature CTA Row: Vibrant Blue Pill Button + Circular Play Preview Button */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'register')
                  }
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[50px] text-sm sm:text-base font-extrabold text-white bg-[#0B4CE6] hover:bg-[#083AB3] rounded-full shadow-[0_12px_28px_-8px_rgba(11,76,230,0.55)] hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0"
                >
                  <span>{user ? copy.dashboard : copy.heroCtaPrimary}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>

                <a
                  href="#booklet-showcase"
                  aria-label={pickDialect(dialect, 'معاينة المذكرات والنماذج الحية', 'شوف عينة حية للمذكرات والامتحانات', 'Preview live booklets & exams')}
                  className="group inline-flex items-center gap-2.5 text-sm font-bold text-[#0A2558] dark:text-blue-200 hover:text-[#0B4CE6] dark:hover:text-white transition-colors"
                >
                  <span className="w-12 h-12 rounded-full bg-white dark:bg-slate-800/90 border border-blue-200/90 dark:border-blue-700/60 shadow-md shadow-blue-900/10 flex items-center justify-center text-[#0B4CE6] dark:text-blue-400 group-hover:scale-105 group-hover:bg-[#0B4CE6] group-hover:text-white group-hover:border-[#0B4CE6] transition-all shrink-0">
                    <Play className="w-4 h-4 fill-current ms-0.5" />
                  </span>
                  <span className="hidden sm:inline">
                    {pickDialect(dialect, 'استعراض الملازم والنماذج', 'شاهد المعاينة الحية', 'Watch Live Preview')}
                  </span>
                </a>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{pickDialect(dialect, 'عربي فصحى · مصري · English', 'فصحى · مصري · English', 'Arabic · Egyptian · English')}</span>
                <span aria-hidden="true">·</span>
                <span>A4 · B5 · A5 · 16:9</span>
                <span aria-hidden="true">·</span>
                <span>PDF 300 DPI · DOCX</span>
              </div>
            </div>

            {/* End Column: Bespoke Glossy 3D Exam & Booklet Illustration */}
            <div className="lg:col-span-6 relative flex items-center justify-center">
              <div className="relative w-full max-w-[580px] aspect-[4/3] flex items-center justify-center">
                <img
                  src={heroGlass3dImg}
                  alt={pickDialect(
                    dialect,
                    'منظومة Exam Store لإنشاء الامتحانات والمذكرات ثلاثية الأبعاد',
                    'منصة Exam Store لتصميم الامتحانات والملازم بشكل احترافي',
                    'Exam Store 3D glassmorphic exam and booklet publishing suite'
                  )}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-[1.5rem] dark:rounded-[1.75rem] dark:ring-1 dark:ring-blue-400/20 dark:shadow-2xl select-none"
                />
              </div>
            </div>
          </div>

          {/* Signature Bottom 3-Card Elevated Glass Highlight Strip (Star · Clock · Growth Chart) */}
          <div className="relative z-10 px-5 sm:px-9 lg:px-12 pb-7 sm:pb-9 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <a
                href="#booklet-showcase"
                className="group rounded-2xl bg-white/92 dark:bg-[#101C34]/90 backdrop-blur-md border border-blue-100/90 dark:border-blue-900/50 shadow-[0_10px_30px_-14px_rgba(10,37,88,0.14)] hover:border-amber-300 dark:hover:border-amber-500/50 hover:-translate-y-0.5 transition-all p-4 sm:p-5 flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-700/40 flex items-center justify-center shrink-0">
                  <Star className="w-6 h-6 text-amber-500 fill-amber-400" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="font-display font-extrabold text-sm sm:text-base text-[#0A2558] dark:text-white truncate">
                    {pickDialect(dialect, 'ملازم وكتب A4 فاخرة', 'ملازم ومذكرات فخمة', 'Premium Booklets Studio')}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {pickDialect(
                      dialect,
                      `${BOOKLET_THEMES.length} هوية · ${BOOKLET_COVER_TEMPLATES.length} غلافاً · ${BOOKLET_PAGE_FRAMES.length} إطاراً`,
                      `${BOOKLET_THEMES.length} ثيم · ${BOOKLET_COVER_TEMPLATES.length} غلاف · ${BOOKLET_PAGE_FRAMES.length} إطار`,
                      `${BOOKLET_THEMES.length} themes · ${BOOKLET_COVER_TEMPLATES.length} covers · ${BOOKLET_PAGE_FRAMES.length} frames`
                    )}
                  </div>
                </div>
              </a>

              <a
                href="#specimen"
                className="group rounded-2xl bg-white/92 dark:bg-[#101C34]/90 backdrop-blur-md border border-blue-100/90 dark:border-blue-900/50 shadow-[0_10px_30px_-14px_rgba(10,37,88,0.14)] hover:border-blue-300 dark:hover:border-blue-500/50 hover:-translate-y-0.5 transition-all p-4 sm:p-5 flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-700/40 flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-[#0B4CE6] dark:text-blue-400" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="font-display font-extrabold text-sm sm:text-base text-[#0A2558] dark:text-white truncate">
                    {pickDialect(dialect, 'توليد النماذج في دقائق', 'نماذج امتحان في دقايق', 'Instant Multi-Form Exams')}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {pickDialect(
                      dialect,
                      `${ACADEMIC_PRESETS.length}+ فورمة · 26+ نوع سؤال · QR`,
                      `${ACADEMIC_PRESETS.length}+ فورمة · خلط ذكي · QR`,
                      `${ACADEMIC_PRESETS.length}+ forms · Smart shuffle · QR`
                    )}
                  </div>
                </div>
              </a>

              <a
                href="#libraries"
                className="group rounded-2xl bg-white/92 dark:bg-[#101C34]/90 backdrop-blur-md border border-blue-100/90 dark:border-blue-900/50 shadow-[0_10px_30px_-14px_rgba(10,37,88,0.14)] hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:-translate-y-0.5 transition-all p-4 sm:p-5 flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-700/40 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-6 h-6 text-[#0B4CE6] dark:text-indigo-400" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="font-display font-extrabold text-sm sm:text-base text-[#0A2558] dark:text-white truncate">
                    {pickDialect(dialect, 'رسومات علمية وتصدير مطبعي', 'معامل رسم وطباعة دقيقة', 'STEM Labs & Print Export')}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {pickDialect(
                      dialect,
                      `${GEOMETRY_PRESETS.length + PHYSICS_PRESETS.length + CHEMISTRY_PRESETS.length + ALGEBRA_PRESETS.length}+ مخطط CAD · PDF · DOCX`,
                      `${GEOMETRY_PRESETS.length + PHYSICS_PRESETS.length + CHEMISTRY_PRESETS.length + ALGEBRA_PRESETS.length}+ رسم جاهز · PDF و Word`,
                      `${GEOMETRY_PRESETS.length + PHYSICS_PRESETS.length + CHEMISTRY_PRESETS.length + ALGEBRA_PRESETS.length}+ CAD presets · PDF · DOCX`
                    )}
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ACT I.B — INTERACTIVE 3D FLIPPING BOOK & EVOLVING MULTI-LIBRARY ECOSYSTEM */}
      <section
        id="ecosystem"
        className="relative w-full overflow-hidden bg-gradient-to-b from-[#F5F9FF] via-white to-[#EEF4FF] dark:from-[#060C18] dark:via-[#081224] dark:to-[#0A162D] border-b border-blue-100/90 dark:border-blue-900/40 py-14 sm:py-22"
      >
        <Floating3DOrnaments variant="showcase" />
        <div className="relative z-10 page-band grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Copy Column */}
          <ScrollReveal direction="up" className="lg:col-span-5 space-y-5">
            <div className="text-xs sm:text-sm font-extrabold tracking-wide text-[#0B4CE6] dark:text-sky-400">
              {pickDialect(
                dialect,
                `الأساس: الامتحانات الرسمية المتنوعة + ${liveLibCount} مكتبات نشطة تتوسع باستمرار`,
                `الأساس: الامتحانات المختلفة + ${liveLibCount} مكتبات شغالة وبتزيد باستمرار`,
                `Core: Official A4 Exams + ${liveLibCount} Live Expanding Libraries`
              )}
            </div>
            <h2
              className="font-display font-extrabold text-[#0A2558] dark:text-white leading-[1.2] tracking-tight"
              style={{ fontSize: 'clamp(1.75rem, 2.7vw, 2.75rem)', textWrap: 'balance' }}
            >
              {pickDialect(
                dialect,
                'منظومة امتحانات شاملة ومكتبات متجددة — ومعك دليلها الكامل (108 صفحة)',
                'امتحانات مختلفة ومكتبات بتزيد كل فترة — ومعاك كتاب شرحها الكامل',
                'Official Exams & Expanding Libraries — With a 108-Page Live Guide'
              )}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {pickDialect(
                dialect,
                `تركّز Exam Store أساساً على هندسة الامتحانات الرسمية المتنوعة (أكثر من ${ACADEMIC_PRESETS.length} فورمة A4، 26+ نوع سؤال، نماذج متكافئة ومفاتيح إجابة وOMR)، وتضم بجانبها كتالوجاً من المكتبات التخصصية المتوفرة حالياً (الملازم والكتب بـ ${BOOKLET_COVER_TEMPLATES.length} غلافاً، الهندسة، الفيزياء، الكيمياء، الجبر) مع مكتبات جديدة تُضاف دورياً كل فترة. قلّب الكتاب التفاعلي المقابل أو افتحه بملء الشاشة لمعرفة كل تفصيلة.`,
                `الأساس عندنا في Exam Store هو الامتحانات المختلفة بأنواعها (${ACADEMIC_PRESETS.length}+ فورمة A4، 26+ نوع سؤال، نماذج متعددة ومفاتيح إجابة)، وجنبه كتالوج مكتبات متكامل (الملازم بـ ${BOOKLET_COVER_TEMPLATES.length} غلاف، الهندسة، الفيزياء، الكيمياء، الجبر) وكل فترة بتنزل مكتبات جديدة تخدم كل المواد. قلّب الكتاب التفاعلي أو كبّره عشان تعرف كل تفصيلة.`,
                `Exam Store centers on official A4 examination engineering (${ACADEMIC_PRESETS.length}+ formats, 26+ question types, balanced multi-forms, answer keys & OMR), surrounded by a modular catalog of active libraries (Booklets with ${BOOKLET_COVER_TEMPLATES.length} covers, Geometry, Physics, Chemistry, Algebra) plus new subject labs rolling out regularly.`
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                {
                  tone: 'blue' as const,
                  icon: <BookOpen className="w-4 h-4" />,
                  title: pickDialect(dialect, 'مكتبة الملازم والكتب', 'مكتبة الملازم والكتب', 'Booklet Studio'),
                  meta: pickDialect(dialect, `${BOOKLET_PAGE_FRAMES.length} إطاراً · ${BOOKLET_QUESTION_BOX_STYLES.length} قالب سؤال`, `${BOOKLET_PAGE_FRAMES.length} إطار · ${BOOKLET_HEADING_STYLES.length} عنوان`, `${BOOKLET_PAGE_FRAMES.length} frames · ${BOOKLET_HEADING_STYLES.length} headings`),
                },
                {
                  tone: 'indigo' as const,
                  icon: <FileCheck2 className="w-4 h-4" />,
                  title: pickDialect(dialect, 'محرك الامتحانات A4', 'امتحانات A4 الرسمية', 'A4 Exam Engine'),
                  meta: pickDialect(dialect, 'نماذج متعددة · QR · OMR', '6 نماذج · مفتاح إجابة', 'Multi-form · Keys · OMR'),
                },
                {
                  tone: 'teal' as const,
                  icon: <Layers className="w-4 h-4" />,
                  title: pickDialect(dialect, 'بنك الأسئلة الذكي', 'بنك الأسئلة والتصنيف', 'Smart Question Bank'),
                  meta: pickDialect(dialect, '26+ نوع سؤال · استيراد سريع', '26+ نوع · استيراد CSV', '26+ types · Bulk CSV'),
                },
                {
                  tone: 'amber' as const,
                  icon: <Compass className="w-4 h-4" />,
                  title: pickDialect(dialect, 'مكتبات قادمة ومتجددة', 'مكتبات جديدة قادمة', 'Future Libraries'),
                  meta: pickDialect(dialect, 'توسع مستمر حسب التخصص', 'أدوات متجددة لكل مادة', 'Expanding by discipline'),
                },
              ].map((card, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-blue-100/90 dark:border-blue-900/40 bg-white/90 dark:bg-[#0B1528]/90 backdrop-blur-md p-3.5 shadow-[0_10px_24px_-16px_rgba(11,76,230,0.22)] flex items-start gap-3"
                >
                  <GlassIconTile tone={card.tone} size="sm">
                    {card.icon}
                  </GlassIconTile>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#0A2558] dark:text-white truncate">
                      {card.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
                      {card.meta}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* Interactive 108-Page Flipping Platform Manual Column */}
          <ScrollReveal direction="scale" delayMs={100} className="lg:col-span-7 flex justify-center">
            <InteractiveManualBook
              variant="showcase"
              isAr={isRtl}
              allowFullscreen
              onNavigate={onNavigate}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* ACT II — CRISP COBALT & GLASS REAL A4 SPECIMEN THEATRE (Single Subject · 6 Live Forms) */}
      <section
        id="specimen"
        className="w-full bg-[#0A1E46] dark:bg-[#071125] text-white border-y border-blue-900/30 py-14 sm:py-20"
      >
        <ScrollReveal direction="up" className="page-band space-y-8">
          {/* Header & Official Template Selector Row */}
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-6 border-b border-white/12">
            <div className="space-y-2.5 max-w-4xl">
              <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-blue-200">
                <img
                  src="/assets/aistudio/image_23b4a220.png"
                  alt="Exam Store"
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded bg-white p-0.5 object-contain shrink-0"
                />
                <span>
                  {pickDialect(
                    dialect,
                    'تجربة عينة رسمية كاملة من منصة Exam Store · مادة واحدة (الفيزياء)',
                    'تجربة عينة حية كاملة من منصة Exam Store · مادة واحدة (الفيزياء)',
                    'Official Live Specimen by Exam Store · Single Subject (Physics)'
                  )}
                </span>
              </div>
              <h2
                className="font-display font-bold text-white leading-tight"
                style={{ fontSize: 'clamp(1.75rem, 2.7vw, 2.75rem)', textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'امتحان فيزياء متكامل بـ 15 نوع سؤال و6 نماذج مختلفة مع مفاتيح الإجابة',
                  'امتحان فيزياء كامل فيه كل أنواع الأسئلة في 6 نماذج مختلفة بإجاباتها',
                  'Complete 15-Type Physics Exam Across 6 Distinct Forms & Answer Keys'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {pickDialect(
                  dialect,
                  'معروضة بأفضل قالب رسمي (الإطار الملكي المزدوج + جدول المصحح + خانات رقم الجلوس + الثوابت الفيزيائية + QR). بدّل بين أي من النماذج الستة وشاهد إعادة الترتيب الفورية في الورقة ومفتاح الإجابة والبابل شيت.',
                  'معروضة على أفضل قالب رسمي في المنصة بشعار Exam Store. بدّل بين الـ 6 نماذج وشوف إزاي ترتيب الأسئلة والاختيارات ومفتاح الإجابة والبابل شيت بيتغيروا لوحدهم بدقة تامة.',
                  'Rendered with our flagship Royal Double-Box Official Template, live CAD Physics diagrams, and real seeded shuffling. Switch across all 6 forms and inspect synchronized Answer Keys and OMR sheets.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white/8 border border-white/15 shrink-0">
              {(
                [
                  { id: 'royal_official', ar: 'الرسمي الملكي الجدولي', eg: 'الرسمي الملكي', en: 'Royal Official' },
                  { id: 'classic_double', ar: 'الكلاسيكي 3 أعمدة', eg: 'الكلاسيكي 3 أعمدة', en: 'Classic 3-Col' },
                  { id: 'international_ltr', ar: 'الدولي (EN · LTR)', eg: 'الدولي (EN · LTR)', en: 'International LTR' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSpecimenArchetype(st.id);
                    setSelectedVersionIdx(0);
                  }}
                  className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    specimenArchetype === st.id
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {pickDialect(dialect, st.ar, st.eg, st.en)}
                </button>
              ))}
            </div>
          </div>

          {/* 6-Form Selector & Document Type Control Bar */}
          <div className="rounded-2xl bg-white/5 border border-white/12 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* 6 Generated Forms */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-blue-300">
                {pickDialect(
                  dialect,
                  'اختر النموذج (6 نماذج مُولَّدة حياً بنفس الدرجة الكلية 60/60):',
                  'اختار أي نموذج من الـ 6 نماذج (كلهم 60/60 درجة):',
                  'Select Form (6 Live Seeded Forms · 60/60 Marks Each):'
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {specimenBundle.versions.map((ver, idx) => {
                  const active = idx === selectedVersionIdx;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => setSelectedVersionIdx(idx)}
                      className={`px-4 py-2 rounded-xl border text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/30'
                          : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      <span>
                        {specimenArchetype === 'international_ltr'
                          ? `Form ${ver.versionLabel}`
                          : `نموذج (${ver.versionLabel})`}
                      </span>
                      <span className={`font-mono text-xs tabular-nums ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                        #{String(ver.seed).slice(0, 5)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3 Document Views per Form */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-[#050C1B]/80 border border-white/12 shrink-0">
              {(
                [
                  { id: 'paper', icon: FileText, ar: 'ورقة الامتحان A4', eg: 'ورقة الامتحان A4', en: 'Exam Paper A4' },
                  { id: 'answer_key', icon: FileCheck2, ar: 'نموذج الإجابة A4', eg: 'نموذج الإجابة A4', en: 'Answer Key A4' },
                  { id: 'omr', icon: QrCode, ar: 'البابل شيت OMR', eg: 'البابل شيت OMR', en: 'OMR Sheet' },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = specimenDocView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSpecimenDocView(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{pickDialect(dialect, tab.ar, tab.eg, tab.en)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Open Asymmetric Theatre Grid: Concise Spec Rail + Full-Scale Live A4 Booklet */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Compact Specimen Summary Rail */}
            <div className="xl:col-span-3 space-y-5 xl:sticky xl:top-24">
              <div className="rounded-2xl bg-white/5 border border-white/12 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/12">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/aistudio/image_23b4a220.png"
                      alt="Exam Store"
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-lg bg-white p-0.5 object-contain shrink-0"
                    />
                    <div>
                      <div className="text-sm font-bold text-white">Exam Store</div>
                      <div className="text-xs text-blue-300">
                        {specimenArchetype === 'international_ltr'
                          ? `Form ${activeSpecimenVersion.versionLabel}`
                          : `نموذج (${activeSpecimenVersion.versionLabel})`}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs px-2.5 py-1 rounded bg-white/10 text-emerald-300 tabular-nums font-bold">
                    {activeSpecimenVersion.totalMarks} / {specimenBundle.exam.totalMarks}
                  </span>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-300 tabular-nums">
                  <div className="flex items-center justify-between">
                    <span>{pickDialect(dialect, 'المادة الواحدة', 'المادة', 'Subject')}</span>
                    <span className="font-bold text-white">
                      {specimenArchetype === 'international_ltr' ? 'Physics' : 'الفيزياء'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{pickDialect(dialect, 'عدد الأسئلة', 'عدد الأسئلة', 'Questions')}</span>
                    <span className="font-bold text-white">{specimenBundle.questions.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{pickDialect(dialect, 'أنماط الأسئلة', 'أنواع الأسئلة', 'Question Types')}</span>
                    <span className="font-bold text-white">15</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{pickDialect(dialect, 'بذرة النموذج', 'Seed', 'Form Seed')}</span>
                    <span className="font-mono font-bold text-blue-300">#{String(activeSpecimenVersion.seed).slice(0, 6)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/12 space-y-2.5 text-xs text-slate-300 leading-relaxed">
                  <div className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      {pickDialect(
                        dialect,
                        'خيار «جميع ما سبق» مُثبّت في الموضع (د) عبر جميع النماذج الستة.',
                        '«جميع ما سبق» ثابت في (د) في كل الـ 6 نماذج.',
                        '“All of the above” stays locked at (D) across all 6 forms.'
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Layers className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                    <span>
                      {pickDialect(
                        dialect,
                        'فروع قطعة البصريات تتبدل داخلياً أسفل النص ولا تتقدم عليه مطلقاً.',
                        'فروع قطعة العدسة بتتبدل تحتها بس ومش بتسبقها أبداً.',
                        'Optics passage sub-questions shuffle only underneath the passage.'
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Cpu className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>
                      {pickDialect(
                        dialect,
                        'رسوم فيزيائية متجهية حقيقية (دائرة أوم، توصيل مختلط، عدسة محدّبة).',
                        'رسومات فيزياء حقيقية بدقة طباعة جوه نفس الورقة.',
                        'Live CAD Physics schematics rendered directly inside A4 pages.'
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/12 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-200">
                  {pickDialect(dialect, 'الأنماط المضمّنة في هذه العينة:', 'أنواع الأسئلة الموجودة في العينة:', 'Question Types Included:')}
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {(specimenArchetype === 'international_ltr'
                    ? [
                        'MCQ Single',
                        'MCQ Multi',
                        'T/F + Justify',
                        'Sci Term',
                        'Word Bank',
                        'Assertion-Reason',
                        'Fill Blank',
                        'Matching',
                        'Ordering',
                        'Classification',
                        'Comparison',
                        'Case Study',
                        'Word Problem',
                        'Sketch Box',
                        'Long Essay',
                      ]
                    : [
                        'اختر مفرد',
                        'اختر متعدد',
                        'صح/خطأ وتعليل',
                        'مصطلح علمي',
                        'بنك كلمات',
                        'ادعاء وتعليل',
                        'أكمل الفراغ',
                        'توصيل عمودين',
                        'ترتيب تسلسلي',
                        'تصنيف مجموعات',
                        'جدول مقارنة',
                        'دراسة حالة',
                        'مسألة حسابية',
                        'صندوق رسم',
                        'مقالي تحليلي',
                      ]
                  ).map((lbl) => (
                    <span
                      key={lbl}
                      className="px-2.5 py-1 rounded-md bg-white/8 border border-white/10 text-slate-200"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Full-Scale Real Multi-Page A4 Document Stage */}
            <div className="xl:col-span-9 min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-300 pb-2.5 border-b border-white/12">
                <span>
                  ISO 216 · A4 · 210 × 297 MM ·{' '}
                  {specimenDocView === 'paper'
                    ? pickDialect(dialect, 'كتيب الأسئلة الكامل (مرّر لأسفل لرؤية باقي الصفحات)', 'ورقة الأسئلة كاملة (انزل تحت لباقي الصفحات)', 'Full Question Booklet (scroll for all pages)')
                    : specimenDocView === 'answer_key'
                    ? pickDialect(dialect, 'مفتاح الإجابة الرسمي المنفصل', 'كتيب الإجابة النموذجية المنفصل', 'Separate Official Answer Key Booklet')
                    : pickDialect(dialect, 'ورقة التظليل الآلي المرتبطة برمز QR', 'ورقة البابل شيت المرتبطة بنفس النموذج', 'Synced Optical Bubble Sheet (OMR)')}
                </span>
                <span className="text-blue-300 font-bold tabular-nums">
                  {specimenDocView === 'paper'
                    ? `FORM-${activeSpecimenVersion.versionLabel}`
                    : specimenDocView === 'answer_key'
                    ? `KEY-${activeSpecimenVersion.versionLabel}`
                    : `OMR-${activeSpecimenVersion.versionLabel}`}
                </span>
              </div>

              <div className="w-full rounded-2xl bg-[#0F1B33] border border-white/12 p-3 sm:p-5 max-h-[82vh] overflow-y-auto overflow-x-hidden shadow-inner">
                {specimenDocView === 'paper' && (
                  <A4ExamRenderer
                    exam={specimenBundle.exam}
                    questions={specimenBundle.questions}
                    version={activeSpecimenVersion}
                  />
                )}
                {specimenDocView === 'answer_key' && (
                  <A4AnswerKeyRenderer
                    exam={specimenBundle.exam}
                    version={activeSpecimenVersion}
                  />
                )}
                {specimenDocView === 'omr' && (
                  <A4BubbleSheetRenderer
                    exam={specimenBundle.exam}
                    version={activeSpecimenVersion}
                  />
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ACT II.B — LIVE BOOKLET & NOTES STUDIO SHOWCASE (Glassy Slide Reveal) */}
      <section
        id="booklet-showcase"
        className="w-full bg-gradient-to-b from-[#F4F7FC] via-white to-[#F7F9FD] dark:from-[#070D1B] dark:via-[#060B15] dark:to-[#091020] border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24 overflow-hidden"
      >
        <div className="page-band space-y-12">
          <ScrollReveal direction="up" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-3">
                <GlassIconTile tone="indigo" size="sm">
                  <BookOpen className="w-4 h-4" />
                </GlassIconTile>
                <span className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                  {pickDialect(
                    dialect,
                    'استوديو تأليف وتصميم المذكرات والملازم الاحترافية',
                    'استوديو تصميم وكتابة الملازم والمذكرات بجودة دار نشر',
                    'Professional Booklet & Textbook Publishing Studio'
                  )}
                </span>
              </div>
              <h2
                className="font-display font-bold text-slate-950 dark:text-white leading-tight"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.85rem)', textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'اكتب مباشرة على الصفحة وشاهد الإطارات والعناوين وشارات الترقيم تتشكّل أمامك لحظياً',
                  'اكتب جوه الصفحة مباشرة وشوف الإطارات والعناوين والأرقام المزخرفة بتتغير قدامك',
                  'Write Directly on Live Pages With Ornate Frames, Headings & Emblems'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {pickDialect(
                  dialect,
                  `${BOOKLET_THEMES.length} هوية كاملة · ${BOOKLET_COVER_TEMPLATES.length} غلافاً · ${BOOKLET_PAGE_FRAMES.length} إطاراً هندسياً وزخرفياً · ${BOOKLET_QUESTION_BOX_STYLES.length} شكل سؤال · ${BOOKLET_PAGE_NUMBER_BADGES.length} شارة ترقيم · مع استيراد سريع من بنوك أسئلتك ومجلدات الامتحانات.`,
                  `${BOOKLET_THEMES.length} ثيم كامل · ${BOOKLET_COVER_TEMPLATES.length} غلاف · ${BOOKLET_PAGE_FRAMES.length} إطار · ${BOOKLET_QUESTION_BOX_STYLES.length} شكل مربع سؤال · ${BOOKLET_PAGE_NUMBER_BADGES.length} شكل رقم صفحة مزخرف.`,
                  `${BOOKLET_THEMES.length} full themes · ${BOOKLET_COVER_TEMPLATES.length} covers · ${BOOKLET_PAGE_FRAMES.length} frames · ${BOOKLET_QUESTION_BOX_STYLES.length} question boxes · ${BOOKLET_PAGE_NUMBER_BADGES.length} folio emblems.`
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl glass-panel shrink-0">
              {SHOWCASE_PALETTES.map((pal, idx) => {
                const active = showcasePaletteIdx === idx;
                return (
                  <button
                    key={pal.nameEn}
                    type="button"
                    onClick={() => setShowcasePaletteIdx(idx)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                      active
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-3 h-3 rounded-full border border-white/60 shadow-2xs shrink-0"
                      style={{ background: `linear-gradient(135deg, ${pal.primary}, ${pal.accent})` }}
                    />
                    <span>{isRtl ? pal.nameAr : pal.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          {/* 3-Column Progressive Slide Showcase: Frames · Headings · Folio Emblems */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Ornate SVG Frames Mini Gallery */}
            <ScrollReveal direction="start" delayMs={60} className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, `إطارات زخرفية وهندسية (${BOOKLET_PAGE_FRAMES.length})`, `إطارات صفحات فاخرة (${BOOKLET_PAGE_FRAMES.length})`, `Ornate SVG Frames (${BOOKLET_PAGE_FRAMES.length})`)}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">A4 · B5 · A5</span>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {(['imperial_arabesque', 'laurel_academic_frame', 'mosaic_border_band', 'textbook_studio_frame'] as const).map((frId) => {
                  const meta = BOOKLET_PAGE_FRAMES.find((f) => f.id === frId);
                  return (
                    <div key={frId} className="flex flex-col items-center gap-2">
                      <div className="relative w-full aspect-[3/4] rounded-lg bg-white border border-slate-200 shadow-sm overflow-hidden">
                        <div className="absolute inset-0 origin-top-left" style={{ width: '380%', height: '380%', transform: 'scale(0.263)' }}>
                          <BookletFrameOverlay
                            frameId={frId}
                            primary={activePalette.primary}
                            accent={activePalette.accent}
                            marginMm={10}
                          />
                          <div className="absolute inset-x-10 top-14 space-y-2.5 opacity-20">
                            <div className="h-3 rounded bg-slate-800 w-3/4 mx-auto" />
                            <div className="h-2 rounded bg-slate-600 w-full" />
                            <div className="h-2 rounded bg-slate-600 w-5/6" />
                            <div className="h-2 rounded bg-slate-600 w-full" />
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight line-clamp-2">
                        {isRtl ? meta?.labelAr : meta?.labelEn}
                      </span>
                    </div>
                  );
                })}
              </div>
            </ScrollReveal>

            {/* Designer Headings Mini Gallery */}
            <ScrollReveal direction="up" delayMs={140} className="lg:col-span-4 glass-panel rounded-3xl p-6 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, `عناوين الفقرات (${BOOKLET_HEADING_STYLES.length})`, `أشكال العناوين (${BOOKLET_HEADING_STYLES.length})`, `Heading Styles (${BOOKLET_HEADING_STYLES.length})`)}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">WYSIWYG</span>
              </div>
              <div className="space-y-3 pointer-events-none">
                {(['arch_crest', 'gradient_banner', 'numbered_medallion', 'bookmark_flag'] as const).map((hsId, i) => (
                  <div key={hsId} className="rounded-xl bg-white p-2 border border-slate-100 shadow-2xs overflow-hidden">
                    <BookletHeadingVisual
                      styleId={hsId}
                      title={
                        isRtl
                          ? ['المفهوم الأساسي للدرس', 'ملخص القوانين الهامة', 'تطبيقات محلولة بالتفصيل', 'تدريبات قياس الفهم'][i]
                          : ['Core Lesson Concept', 'Key Laws Summary', 'Worked Applications', 'Check Understanding'][i]
                      }
                      primary={activePalette.primary}
                      accent={activePalette.accent}
                      fontSizePt={8.5}
                      dir={isRtl ? 'rtl' : 'ltr'}
                      indexLabel={isRtl ? ['٠١', '٠٢', '٠٣', '٠٤'][i] : `0${i + 1}`}
                    />
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* Artistic Folio Number Emblems */}
            <ScrollReveal direction="end" delayMs={220} className="lg:col-span-3 glass-panel rounded-3xl p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, `شارات الترقيم (${BOOKLET_PAGE_NUMBER_BADGES.length})`, `أرقام الصفحات (${BOOKLET_PAGE_NUMBER_BADGES.length})`, `Folio Emblems (${BOOKLET_PAGE_NUMBER_BADGES.length})`)}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 pointer-events-none">
                {(['laurel_crest', 'arabesque_rosette', 'open_book_folio', 'royal_diamond_seal', 'compass_star', 'vintage_scroll'] as const).map((bdId, idx) => (
                  <div
                    key={bdId}
                    className="rounded-xl bg-white border border-slate-100 p-3 flex items-center justify-center min-h-[68px] shadow-2xs"
                  >
                    <BookletPageNumberBadge
                      badgeId={bdId}
                      displayNumber={idx + 4}
                      totalContentPages={24}
                      pageLabel={isRtl ? `${idx + 4} / 24` : `${idx + 4} / 24`}
                      primary={activePalette.primary}
                      accent={activePalette.accent}
                      numeralMode={isRtl ? 'arabic_indic' : 'western'}
                    />
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ACT III — FULL-BLEED EDITORIAL CAPABILITIES INDEX */}
      <section
        id="capabilities"
        className="w-full bg-white dark:bg-[#060B15] border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          <ScrollReveal direction="up" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              <div className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                {pickDialect(
                  dialect,
                  'البنية المتكاملة لمنصة التقييم',
                  'منظومة تغنيك عن التنسيق اليدوي المتعب',
                  'End-to-End Assessment Architecture'
                )}
              </div>
              <h2
                className="font-display font-bold text-slate-950 dark:text-white leading-tight"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.85rem)', textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'كل مراحل إعداد وتوزيع وتصحيح الامتحانات في بيئة مؤسسية واحدة',
                  'كل مراحل الامتحان من أول بنك الأسئلة لحد طباعة النماذج والتصحيح',
                  'Purpose-Built Assessment Suite From Authoring to Grading'
                )}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'register')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B152A] hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-sm font-semibold transition-colors whitespace-nowrap self-start shrink-0"
            >
              <span>{pickDialect(dialect, 'فتح مساحة العمل', 'ادخل لمساحة العمل', 'Open Workspace')}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </ScrollReveal>

          <ScrollReveal direction="up" delayMs={100} className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-start">
            {/* Flowing Hairline Chapter Index */}
            <div className="lg:col-span-5 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              {(
                [
                  {
                    id: 'a4' as const,
                    num: '01',
                    arT: `${ACADEMIC_PRESETS.length}+ فورمة رسمية A4 وتخطيط تكيّفي`,
                    egT: `${ACADEMIC_PRESETS.length}+ شكل رسمي A4 جاهز للطباعة`,
                    enT: `${ACADEMIC_PRESETS.length}+ Official A4 Form Archetypes`,
                    arD: 'تحكم كامل بمربعات الترويسة، الشعار، رقم الجلوس، ونظامي التصحيح المدمج أو الكراسة الخارجية.',
                    egD: 'ترويسة مرنة بمربعات مستقلة، شعار المؤسسة، ونظام التصحيح في الورقة أو كراسة منفصلة.',
                    enD: 'Modular header boxes, seat grids, and In-Paper or External Booklet grading modes.',
                  },
                  {
                    id: 'banks' as const,
                    num: '02',
                    arT: 'بنوك الأسئلة المعزولة وقطع الفهم الشاملة',
                    egT: 'بنك أسئلة خاص وسؤال القطعة لكل الأنواع',
                    enT: 'Isolated Question Banks & Passage Containers',
                    arD: 'قطع قراءة أو دراسات حالة تضم اختيارياً ومقالياً وتوصيلاً وصح وخطأ مع حفظها في البنك.',
                    egD: 'سؤال القطعة يشيل أي نوع سؤال جواه (اختياري، مقالي، توصيل، صح وغلط) ويتحفظ في البنك.',
                    enD: 'Author multi-type passage items inside isolated Bloom-tagged subject banks.',
                  },
                  {
                    id: 'versions' as const,
                    num: '03',
                    arT: 'توليد النماذج المتكافئة وتثبيت «جميع ما سبق»',
                    egT: 'تعدد النماذج مع تثبيت اختيارات «جميع ما سبق»',
                    enT: 'Constrained Shuffle & Per-Question Choice Lock',
                    arD: 'تبديل مستقل للأسئلة والاختيارات وفروع القطعة داخلياً دون سبقها للقطعة.',
                    egD: 'تحكم منفصل في ترتيب الأسئلة والاختيارات وفروع القطعة وتثبيت أسئلة «جميع ما سبق».',
                    enD: 'Independent question, option, and intra-passage shuffling with choice lock support.',
                  },
                  {
                    id: 'omr' as const,
                    num: '04',
                    arT: 'أوراق البابل شيت والتصحيح الآلي السريع',
                    egT: 'بابل شيت وتصحيح سريع بالكيبورد أو الكاميرا',
                    enT: 'OMR Bubble Sheets & Rapid Auto-Grader',
                    arD: 'تصدير أوراق التظليل لكل نموذج وتصحيح الاختياري بالكيبورد أو مسح الصورة وتحليل الأخطاء.',
                    egD: 'اطبع ورق التظليل مع النماذج وصحح الاختياري في ثوانٍ بالكيبورد أو بصورة الورقة.',
                    enD: 'Print matched bubble sheets per form and score objective items via keyboard or scan.',
                  },
                  {
                    id: 'security' as const,
                    num: '05',
                    arT: 'قفل المجلدات وختم الأصالة HMAC QR',
                    egT: 'قفل المجلدات وختم QR ضد التزوير',
                    enT: 'Folder Locking & HMAC QR Verification',
                    arD: 'قفل مجلدات الامتحان، عزل قواعد البيانات لكل معلم، وفحص أصالة كل ورقة.',
                    egD: 'اقفل المجلد بعد المراجعة وامنع التعديل، وكل ورقة عليها رمز QR مشفر.',
                    enD: 'Lock finalized exams, isolate workspaces with RLS, and verify paper seals via QR.',
                  },
                ]
              ).map((item) => {
                const active = activeCapability === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveCapability(item.id)}
                    className={`w-full text-start py-5 px-4 transition-colors flex items-start gap-4 ${
                      active
                        ? 'bg-[#F4F7FC] dark:bg-blue-950/35'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-900/40'
                    }`}
                  >
                    <span
                      className={`font-mono text-sm font-bold tabular-nums pt-0.5 ${
                        active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400'
                      }`}
                    >
                      {item.num}
                    </span>
                    <div className="space-y-1">
                      <div className={`text-base font-bold ${active ? 'text-blue-800 dark:text-blue-300' : 'text-slate-950 dark:text-white'}`}>
                        {pickDialect(dialect, item.arT, item.egT, item.enT)}
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {pickDialect(dialect, item.arD, item.egD, item.enD)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Airy Open Specification Canvas */}
            <div className="lg:col-span-7 py-2 space-y-8">
              {activeCapability === 'a4' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                      01 · A4 MILLIMETER LAYOUT ENGINE
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white leading-snug">
                      {pickDialect(
                        dialect,
                        'ترتيب آلي للصفحات دون قصور أو تداخل في الطباعة',
                        'توزيع تلقائي مظبوط للأسئلة على صفحات A4 بدون ما التنسيق يبوظ',
                        'Precision A4 Pagination Without Manual Spacing'
                      )}
                    </h3>
                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {pickDialect(
                        dialect,
                        'يحسب المحرك الارتفاع الفعلي للترويسة، بيانات الطالب، الصور، المعادلات، القطع، وأسطر الإجابة بالمليمتر قبل توزيع الأسئلة على الصفحات.',
                        'النظام بيحسب طول كل سؤال وصورة ومعادلة وقطعة بالمليمتر ويوزعهم على ورق A4 مظبوط في كل نموذج.',
                        'Measures headers, stems, passage blocks, visuals, KaTeX equations, and answer lines in millimeters before pagination.'
                      )}
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-8">
                    <div className="space-y-1">
                      <div className="font-bold text-base text-slate-950 dark:text-white">{pickDialect(dialect, 'ترويسة الصفحة الأولى فقط', 'الترويسة في أول صفحة بس', 'Page-1 Only Header')}</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'توفير مساحة الطباعة في باقي الأوراق', 'بيوفر مساحة للأسئلة في باقي الورق', 'Clean continuation pages')}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-base text-slate-950 dark:text-white">{pickDialect(dialect, '8 إطارات ورقية رسمية', '8 إطارات رسمية للورقة', '8 Paper Borders')}</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'مزدوج، وزاري مزخرف، أكاديمي، حديث', 'كلاسيكي، وزاري، حديث، وبدون إطار', 'Double, Ministerial & Modern')}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-base text-slate-950 dark:text-white">{pickDialect(dialect, 'تصدير PDF + DOCX', 'حفظ PDF و Word مفتوح', 'PDF + Editable DOCX')}</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'جودة طباعة حقيقية 210×297 مم', 'جاهز للطباعة أو التعديل الفوري', 'True 210×297mm fidelity')}</p>
                    </div>
                  </div>
                </div>
              )}

              {activeCapability === 'banks' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                      02 · QUESTION BANK &amp; PASSAGE CONTAINER
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white leading-snug">
                      {pickDialect(dialect, 'بنوك أسئلة مستقلة وقطع شاملة لجميع أنواع الأسئلة', 'بنك أسئلة منظم لكل مادة وسؤال القطعة لكل الأنواع', 'Structured Educator Banks & Universal Passage Blocks')}
                    </h3>
                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {pickDialect(dialect, 'احفظ أسئلتك مصنّفة بمستوى بلوم والصعوبة والوسوم، وأنشئ قطعاً تضم اختيارياً ومقالياً وتوصيلاً وصح وخطأ وترتيباً وتصنيفاً تحت نص واحد.', 'اجمع أسئلتك في بنوك حسب المنهج والصعوبة، واكتب القطعة وتحتها كل فروعها (اختياري، مقالي، توصيل، صح وغلط) في مكان واحد.', 'Organize items by Bloom taxonomy and tags, and nest MCQ, Essay, Matching, Ordering, or True/False sub-items inside one passage.')}
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-8 tabular-nums">
                    {[
                      { tag: '26+', label: pickDialect(dialect, 'نمط سؤال', 'نوع سؤال', 'Question Types') },
                      { tag: '20', label: pickDialect(dialect, 'نوع فرعي بالقطعة', 'نوع فرعي للقطعة', 'Passage Sub-Types') },
                      { tag: '4', label: pickDialect(dialect, 'مقاسات صور', 'أحجام للصور', 'Image Sizes') },
                      { tag: 'CSV', label: pickDialect(dialect, 'استيراد Excel', 'رفع ملف إكسيل', 'Excel Import') },
                    ].map((m) => (
                      <div key={m.tag} className="space-y-1">
                        <div className="font-display text-3xl font-bold text-blue-700 dark:text-blue-400">{m.tag}</div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">{m.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeCapability === 'versions' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                      03 · CONSTRAINED SHUFFLE &amp; LOCK ENGINE
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white leading-snug">
                      {pickDialect(dialect, 'ترتيب مُحكم للأسئلة والقطع مع احترام الأسئلة مثبّتة الاختيارات', 'ترتيب ذكي ومضبوط للأسئلة والاختيارات والقطع بدون أخطاء', 'Tight Constrained Shuffling & Choice-Order Preservation')}
                    </h3>
                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {pickDialect(dialect, 'يرصد المحرك تلقائياً عبارات مثل «جميع ما سبق» أو «كلا من أ و ب» لتثبيت ترتيب اختياراتها، كما يمنع أي فرع قطعة من التقدم على القطعة نفسها.', 'النظام بيكتشف لو في «جميع ما سبق» أو «كلا من أ و ب» عشان يثبّت اختياراته، وبيسمح بترتيب فروع القطعة تحتها بس.', 'Auto-detects "All of the above" / "Both A & B" to lock option order, while guaranteeing passage sub-questions shuffle only below their passage.')}
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div className="space-y-1.5">
                      <div className="font-bold text-base text-amber-700 dark:text-amber-400">Option Lock + Anti-Streak</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'تحكم في خلط الاختيارات على مستوى كل سؤال وعلى مستوى كل نموذج مع كسر تكرار الحروف.', 'تحكم منفصل لكل سؤال في تثبيت اختياراته وتوليد النماذج بدون تكرار نفس الحرف.', 'Per-question option-order lock respected by both shuffler and anti-streak guard.')}</p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-bold text-base text-indigo-700 dark:text-indigo-400">Passage-Anchored Tree</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'القطعة تظل رأس الكتلة دائماً والفروع تتبدل داخلها فقط مع تحديث مفتاح الإجابة.', 'القطعة دايماً فوق أسئلتها ومفيش سؤال فرعي يسبقها أبداً في أي نموذج.', 'Passages stay anchored above nested items while updating all keys & OMR sheets.')}</p>
                    </div>
                  </div>
                </div>
              )}

              {activeCapability === 'omr' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                      04 · OMR &amp; RAPID AUTO-GRADING
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white leading-snug">
                      {pickDialect(dialect, 'التصحيح الآلي السريع للأسئلة الاختيارية وصح/خطأ', 'تصحيح سريع للأسئلة الاختيارية بالكيبورد أو صورة البابل شيت', 'High-Speed Objective Grading & Bubble Sheet Scanning')}
                    </h3>
                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {pickDialect(dialect, 'يصحّح الاختيار من متعدد وصح/خطأ وفروع القطعة الموضوعية فوراً لكل نموذج مع تحليل الأسئلة الأكثر خطأً وتصدير كشف الدرجات.', 'صحح أسئلة الاختياري وصح/غلط بسرعة لكل نموذج مع إحصائية للأخطاء وتصدير الدرجات Excel.', 'Scores MCQ, True/False, and objective passage branches per form with item analytics and CSV export.')}
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-8">
                    <div className="space-y-1.5">
                      <div className="font-bold text-base text-slate-950 dark:text-white">{pickDialect(dialect, 'وضع الكيبورد السريع', 'التصحيح بلوحة المفاتيح', 'Keyboard Rapid-Tap Mode')}</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'أدخل الإجابات بالمفاتيح (1–4 أو A–D) مع انتقال تلقائي للسؤال التالي.', 'اضغط 1–4 أو A–D للتصحيح والانتقال التلقائي في ثوانٍ.', 'Press keys 1–4 or A–D to record answers instantly.')}</p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-bold text-base text-slate-950 dark:text-white">{pickDialect(dialect, 'مسح ورقة البابل شيت', 'قراءة ورقة البابل شيت بالصورة', 'Bubble Sheet Photo Scanner')}</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'ارفع صورة ورقة التظليل لالتقاط الدوائر المظللة ومراجعتها قبل الحفظ.', 'ارفع صورة الورقة لقراءة التظليل ومراجعته قبل اعتماد الدرجة.', 'Upload scanned OMR sheet photos for detection & audit.')}</p>
                    </div>
                  </div>
                </div>
              )}

              {activeCapability === 'security' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                      05 · ISOLATION &amp; PAPER SEAL
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white leading-snug">
                      {pickDialect(dialect, 'خصوصية تامة لبنوك المعلم وفحص أصالة الأوراق المطبوعة', 'حماية كاملة لبنك أسئلتك وفحص صحة أي ورقة امتحان', 'Strict Account Isolation & Cryptographic Paper Seals')}
                    </h3>
                    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      {pickDialect(dialect, 'كل معلم يعمل داخل مساحة معزولة تماماً، وتُوقّع الأوراق المصدرة بختم HMAC-SHA256 مرتبط برمز البذرة للتحقق من سلامتها.', 'حسابك وبنك أسئلتك مفصولين تماماً عن أي معلم تاني، وكل ورقة طالعة مختومة برمز QR موثق.', 'Educators operate inside strictly isolated workspaces, and generated papers carry HMAC-SHA256 QR verification seals.')}
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-8">
                    <div className="space-y-1">
                      <div className="font-bold text-base text-teal-700 dark:text-teal-400">RLS Isolation</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'عزل كامل لأسئلة كل معلم', 'فصل تام لأسئلة كل معلم', 'Per-teacher data isolation')}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-base text-blue-700 dark:text-blue-400">Exam Lock</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'قفل المجلدات المعتمدة', 'قفل المجلد بعد المراجعة', 'Lock approved exam folders')}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-base text-slate-900 dark:text-white">HMAC-256</div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{pickDialect(dialect, 'فحص صحة الورقة عبر QR', 'التأكد من أصل الورقة بـ QR', 'Instant QR seal check')}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ACT IV — FULL-BLEED EDITORIAL DIPTYCH & SPECIALIST LABS */}
      <section
        id="libraries"
        className="w-full band-alabaster border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          <ScrollReveal direction="up" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                {pickDialect(
                  dialect,
                  'المختبرات التخصصية الاختيارية حسب مادتك',
                  'معامل رسم اختيارية تركّبها بس لو مادتك محتاجاها',
                  'Optional Subject Labs — Activate Only What You Teach'
                )}
              </div>
              <h2
                className="font-display font-bold text-slate-950 dark:text-white leading-tight"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.85rem)', textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'مساحة عمل نقية لمعلم اللغة، ومختبرات رسم متقدمة لمعلمي الرياضيات والعلوم',
                  'واجهة نضيفة لمعلم اللغات، ومعامل رسم جاهزة لمعلمي الرياضة والعلوم',
                  'Clean Workspace for Every Subject, CAD Labs When Needed'
                )}
              </h2>
            </div>
            <p className="lg:col-span-5 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {pickDialect(
                dialect,
                'لا تظهر لك أزرار أي مكتبة غير مثبتة في حسابك؛ فعّل من المتجر فقط المختبرات المرتبطة بمادتك لتندمج مباشرة داخل الورقة الرسمية A4.',
                'مش هيظهرلك أي أزرار لمكتبات ما ركّبتهاش؛ فعّل بس المعامل اللي محتاجها في مادتك واطبعها جوه ورق A4.',
                'Uninstalled libraries never clutter your authoring bars. Activate only the labs matching your discipline.'
              )}
            </p>
          </ScrollReveal>

          {/* Full-Width Balanced 2-Photo Editorial Diptych */}
          <ScrollReveal direction="scale" delayMs={80} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 relative rounded-3xl overflow-hidden min-h-[260px] lg:min-h-[380px] bg-slate-100 dark:bg-slate-900">
              <img
                src={studiosBannerImg}
                alt={pickDialect(
                  dialect,
                  'أدوات رسم هندسي ومنشور زجاجي وخطوط هندسية وجزيئية دقيقة على ورق أبيض',
                  'أدوات رسم هندسي وبصريات وكيمياء على ورق أبيض فاخر',
                  'Precision drafting compass, optical crystal prism, and geometric linework'
                )}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/78 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-6 inset-x-7 flex flex-wrap items-end justify-between gap-4 text-white">
                <div className="space-y-1 max-w-xl">
                  <div className="text-xs sm:text-sm font-medium text-blue-200">
                    {pickDialect(dialect, 'متجر المكتبات الموحّد · متزامن لحظياً محلياً وسحابياً', 'متجر مكتبات موحّد · كامل ومحدّث دايماً', 'Unified Add-on Store · Synced Everywhere')}
                  </div>
                  <div className="font-display text-lg sm:text-2xl font-bold leading-snug">
                    {pickDialect(dialect, 'هندسة مستوية · فيزياء ودوائر · كيمياء وتفاعلات · جبر شامل', 'هندسة · فيزياء · كيمياء · جبر متكامل', 'Geometry · Physics & Circuits · Chemistry · Algebra')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'dashboard' : 'register')}
                  className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-white text-slate-950 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {pickDialect(dialect, 'استكشف المختبرات', 'افتح المتجر', 'Explore Labs')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 relative rounded-3xl overflow-hidden min-h-[240px] lg:min-h-[380px] bg-slate-100 dark:bg-slate-900">
              <img
                src={versionsFlatlayImg}
                alt={pickDialect(dialect, 'أربعة نماذج ورقية رسمية متكافئة A4', 'أربع نماذج امتحان A4 متكافئة', 'Four fanned official A4 examination forms')}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
              <div className="absolute bottom-6 inset-x-6 text-white space-y-1">
                <div className="font-mono text-xs text-blue-200 tabular-nums">A · B · C · D</div>
                <div className="font-display text-lg font-bold">
                  {pickDialect(dialect, 'نماذج متعددة متوازنة الدرجة', 'نماذج متكافئة بنفس الدرجات', 'Balanced Multi-Form Output')}
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Complete Live Libraries Catalog (All Active & Upcoming Libraries from Single Source of Truth) */}
          <div className="space-y-6 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-[#0B4CE6] dark:text-sky-400">
                  {pickDialect(
                    dialect,
                    `كتالوج المكتبات المتوفرة حالياً (${liveLibCount} نشطة · ${upcomingLibCount} قيد الإضافة الدورية)`,
                    `كتالوج كل المكتبات الموجودة دلوقتي (${liveLibCount} شغالة · ${upcomingLibCount} بتنزل قريباً)`,
                    `Live Libraries Catalog (${liveLibCount} Active · ${upcomingLibCount} Rolling Out)`
                  )}
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-black text-[#0A2558] dark:text-white">
                  {pickDialect(
                    dialect,
                    'تصفّح جميع المكتبات الحالية — وتُضاف مكتبات تخصصية جديدة كل فترة',
                    'شوف كل المكتبات الحالية — وكل فترة بنزود مكتبات جديدة لكل التخصصات',
                    'Browse Every Available Library — New Ones Added Periodically'
                  )}
                </h3>
              </div>

              {/* Catalog Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', ar: `الكل (${allLibraries.length})`, en: `All (${allLibraries.length})` },
                  { id: 'active', ar: `متاحة الآن (${liveLibCount})`, en: `Active (${liveLibCount})` },
                  { id: 'upcoming', ar: `قادمة (${upcomingLibCount})`, en: `Upcoming (${upcomingLibCount})` },
                  { id: 'publishing', ar: 'الملازم والامتحانات', en: 'Publishing' },
                  { id: 'math', ar: 'الرياضيات', en: 'Math' },
                  { id: 'science', ar: 'العلوم', en: 'Science' },
                  { id: 'languages', ar: 'اللغات', en: 'Languages' },
                  { id: 'humanities', ar: 'الإنسانيات', en: 'Humanities' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCatalogCat(f.id as typeof catalogCat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      catalogCat === f.id
                        ? 'bg-[#0B4CE6] text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#0B4CE6]'
                    }`}
                  >
                    {language === 'en' ? f.en : f.ar}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredCatalogLibs.map((lib) => (
                <div
                  key={lib.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-blue-100/90 dark:border-blue-900/50 bg-white dark:bg-[#0B1528] shadow-[0_14px_34px_-22px_rgba(10,37,88,0.28)] hover:border-[#0B4CE6]/60 hover:-translate-y-0.5 transition-all"
                >
                  {/* Visual Preview Header */}
                  <div className="relative border-b border-slate-100 dark:border-slate-800 bg-[#F5F9FF] dark:bg-[#091224] p-2">
                    <LibraryPreviewArtwork slug={lib.slug} />
                    <span
                      className={`absolute top-3.5 end-3.5 rounded-lg px-2.5 py-0.5 text-[10.5px] font-black shadow-sm ${
                        lib.isAvailable
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {lib.isAvailable
                        ? language === 'en'
                          ? 'Available Now'
                          : 'متاحة الآن'
                        : language === 'en'
                        ? 'Coming Soon'
                        : 'قريباً'}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col p-4 space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-[#0B4CE6] dark:text-sky-400">
                        <span className="truncate">
                          {language === 'en' ? lib.targetAudienceEn : lib.targetAudienceAr}
                        </span>
                        <span className="font-mono text-slate-400 shrink-0">v{lib.version}</span>
                      </div>
                      <h4 className="font-display text-base font-black text-[#0A2558] dark:text-white leading-snug">
                        {language === 'en' ? lib.nameEn : lib.nameAr}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                        {language === 'en' ? lib.taglineEn : lib.taglineAr}
                      </p>
                    </div>

                    <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 flex-1">
                      {(language === 'en' ? lib.featuresEn : lib.featuresAr).slice(0, 2).map((feat, i) => (
                        <li key={i} className="flex items-start gap-1.5 leading-snug">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#0B4CE6] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                        {lib.isAvailable
                          ? language === 'en'
                            ? 'Ready in Store'
                            : 'جاهزة داخل المتجر'
                          : language === 'en'
                          ? 'Scheduled Rollout'
                          : 'ضمن التحديثات القادمة'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate(user ? 'dashboard' : 'register')}
                        className="px-3 py-1.5 rounded-lg bg-[#F4F9FF] dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[11px] font-black text-[#0B4CE6] dark:text-sky-200 hover:bg-[#0B4CE6] hover:text-white transition-colors cursor-pointer"
                      >
                        {lib.isAvailable
                          ? language === 'en'
                            ? 'Explore'
                            : 'جرّبها الآن'
                          : language === 'en'
                          ? 'Join Waitlist'
                          : 'ترقّب الإطلاق'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ScrollReveal direction="up" delayMs={100} className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="group flex items-start gap-4">
              <GlassIconTile tone="teal" size="md" className="mt-0.5">
                <Sliders className="w-5 h-5" />
              </GlassIconTile>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, `مصمم القوالب الرسمية A4 (${ACADEMIC_PRESETS.length}+ فورمة)`, `مصمم ورق A4 (${ACADEMIC_PRESETS.length}+ فورمة)`, `Official A4 Designer (${ACADEMIC_PRESETS.length}+ Formats)`)}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickDialect(dialect, 'ترويسة الصفحة الأولى فقط، خانات رقم الجلوس، العلامة المائية، ورمز QR مع حفظ قوالبك الخاصة.', 'ترويسة أول صفحة بس، خانات رقم الجلوس، العلامة المائية، ورمز QR وحفظ قوالبك.', 'Page-1-only headers, seat boxes, custom watermarks, and QR seals.')}
                </p>
              </div>
            </div>
            <div className="group flex items-start gap-4">
              <GlassIconTile tone="blue" size="md" className="mt-0.5">
                <FileSpreadsheet className="w-5 h-5" />
              </GlassIconTile>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, 'الاستيراد الجماعي CSV وورق البابل شيت OMR', 'رفع الأسئلة من Excel وتصحيح البابل شيت', 'Bulk CSV Import & OMR Bubble Sheets')}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickDialect(dialect, 'استورد عشرات الأسئلة دفعة واحدة مع ضبط افتراضي لتثبيت ترتيب الاختيارات، واطبع أوراق التظليل المطابقة لكل نموذج.', 'ارفع عشرات الأسئلة مرة واحدة مع تثبيت افتراضي للاختيارات، واطبع البابل شيت المطابق لكل نموذج.', 'Import dozens of items with safe default fixed choices and print matched OMR sheets.')}
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ACT V — OPEN HORIZONTAL 4-STEP TIMELINE */}
      <section
        id="workflow"
        className="w-full bg-white dark:bg-[#060B15] border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          <ScrollReveal direction="up" className="space-y-2.5 max-w-2xl">
            <div className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
              {pickDialect(dialect, 'مسار العمل المنهجي للمعلم', 'خطوات العمل داخل المنصة', '4-Step Educator Workflow')}
            </div>
            <h2
              className="font-display font-bold text-slate-950 dark:text-white"
              style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.65rem)' }}
            >
              {pickDialect(dialect, 'كيف تبدأ العمل في المنصة؟', 'بتبدأ شغلك إزاي في 4 خطوات؟', 'How Exam Store Works')}
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 xl:gap-12">
            {[
              {
                num: '01',
                arT: 'التسجيل والتحقق الأكاديمي',
                egT: 'تسجيل حسابك واعتماده',
                enT: 'Verified Registration',
                arD: 'سجّل باسمك الرباعي العربي وصورة الهوية، وتراجع الإدارة طلبك لتفعيل الحساب.',
                egD: 'سجّل باسمك الرباعي وصورة الهوية، والإدارة بتراجع الطلب وتفعّل حسابك بسرعة.',
                enD: 'Register with verified academic profile and ID image for fast admin approval.',
              },
              {
                num: '02',
                arT: 'إنشاء مجلد أو بنك أسئلة',
                egT: 'مجلد امتحان أو بنك أسئلة',
                enT: 'Create Folder or Bank',
                arD: 'افتح مجلداً مستقلاً لكل امتحان أو ابنِ بنوك أسئلة حسب المادة وحوّلها لامتحان لاحقاً.',
                egD: 'اعمل مجلد مستقل لكل امتحان أو جمّع أسئلتك في بنك وحوّله لامتحان في أي وقت.',
                enD: 'Organize each exam inside its own folder or build subject banks convertible to exams.',
              },
              {
                num: '03',
                arT: 'تحرير الأسئلة والقطع والرسومات',
                egT: 'كتابة الأسئلة والقطع وتصميم الورقة',
                enT: 'Author Items, Passages & CAD',
                arD: 'أضف أسئلتك وقطع الفهم مع تثبيت اختيارات «جميع ما سبق» ومختبرات الرسم وتصميم القالب A4.',
                egD: 'اكتب أسئلتك والقطع وفروعها وثبّت اختيارات «جميع ما سبق» وصمم ورقة A4 الرسمية.',
                enD: 'Author questions, passages, locked-option MCQs, STEM CAD labs, and A4 headers.',
              },
              {
                num: '04',
                arT: 'توليد النماذج والطباعة',
                egT: 'توليد النماذج والتصدير',
                enT: 'Generate Forms & Print',
                arD: 'أنشئ عدة نماذج متكافئة مع مفاتيح إجابتها وأوراق OMR واطبعها بصيغة PDF أو Word.',
                egD: 'طلّع نماذج مختلفة بنفس الدرجات ومعاها نموذج الإجابة والبابل شيت واطبع PDF أو Word.',
                enD: 'Generate parallel forms with matched answer keys & OMR sheets and export PDF or DOCX.',
              },
            ].map((step, idx) => (
              <ScrollReveal key={step.num} direction="up" delayMs={idx * 95} className="group space-y-4">
                <div className="flex items-center gap-3">
                  <GlassIconTile tone={idx % 2 === 0 ? 'blue' : 'teal'} size="md">
                    <span className="font-mono text-sm font-extrabold tabular-nums">{step.num}</span>
                  </GlassIconTile>
                  {idx < 3 && (
                    <span className="hidden lg:block h-px flex-1 bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
                  )}
                </div>
                <h3 className="font-bold text-lg text-slate-950 dark:text-white">
                  {pickDialect(dialect, step.arT, step.egT, step.enT)}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-sm sm:text-base">
                  {pickDialect(dialect, step.arD, step.egD, step.enD)}
                </p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ACT VI — FULL-WIDTH INSTITUTIONAL PLANS & SCENARIOS */}
      <section id="pricing" className="w-full band-alabaster py-16 sm:py-24">
        <div className="page-band space-y-12">
          <ScrollReveal direction="up" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                {pickDialect(dialect, 'تراخيص الاستخدام والأرصدة', 'باقات الاشتراك والاستخدام', 'Plans & Institutional Quotas')}
              </div>
              <h2
                className="font-display font-bold text-slate-950 dark:text-white"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.65rem)' }}
              >
                {pickDialect(dialect, 'الخطط والباقات المؤسسية', 'الخطط والباقات المتاحة', 'Institutional Plans & Licensing Tiers')}
              </h2>
            </div>
            <p className="text-base text-slate-600 dark:text-slate-400 max-w-xl">
              {pickDialect(
                dialect,
                'اختر السعة المناسبة لحجم امتحاناتك وبنك أسئلتك، مع مرونة الترقية أو إضافة رصيد امتحانات حسب الاحتياج.',
                'اختار الباقة المناسبة لعدد امتحاناتك وأسئلتك، وتقدر تزوّد رصيدك أو ترقّي باقتك في أي وقت.',
                'Select the tier matched to your exam volume and bank size, with flexible credit packs and upgrades.'
              )}
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan, pIdx) => {
              const featured = pIdx === 1;
              return (
                <ScrollReveal
                  key={plan.id}
                  direction="up"
                  delayMs={pIdx * 100}
                  className={`p-8 sm:p-9 rounded-3xl flex flex-col justify-between space-y-8 transition-all ${
                    featured
                      ? 'bg-[#0A1326] text-white shadow-2xl shadow-slate-950/20'
                      : 'bg-white dark:bg-[#0D1526] border border-slate-200/85 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`font-display text-xl font-bold ${featured ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
                        {isRtl ? plan.nameAr : plan.nameEn}
                      </h3>
                      {featured && (
                        <span className="text-xs font-semibold text-blue-300">
                          {pickDialect(dialect, 'الأكثر اختياراً', 'الأكثر طلباً', 'Recommended')}
                        </span>
                      )}
                    </div>
                    <p className={`text-sm leading-relaxed ${featured ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>
                      {isRtl ? plan.descriptionAr : plan.descriptionEn}
                    </p>
                    <div className="pt-1 flex items-baseline gap-2">
                      <span className={`font-display text-4xl font-bold tabular-nums ${featured ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
                        {plan.priceMonthly === 0
                          ? pickDialect(dialect, 'الباقة التأسيسية', 'الباقة التأسيسية', 'Foundation Tier')
                          : `$${plan.priceMonthly}`}
                      </span>
                      {plan.priceMonthly > 0 && (
                        <span className={`text-sm ${featured ? 'text-slate-300' : 'text-slate-500'}`}>
                          {pickDialect(dialect, '/ شهرياً', '/ شهرياً', '/ month')}
                        </span>
                      )}
                    </div>
                    <ul
                      className={`pt-5 border-t space-y-3 text-sm tabular-nums ${
                        featured
                          ? 'border-white/15 text-slate-200'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <li>{pickDialect(dialect, `حتى ${plan.maxExams} مجلد امتحان`, `لحد ${plan.maxExams} مجلد امتحان`, `Up to ${plan.maxExams} exam folders`)}</li>
                      <li>{pickDialect(dialect, `حتى ${plan.maxQuestions} سؤالاً في البنك`, `لحد ${plan.maxQuestions} سؤال في البنك`, `Up to ${plan.maxQuestions} bank questions`)}</li>
                      <li>{pickDialect(dialect, `حتى ${plan.maxVersionsPerExam} نماذج لكل امتحان`, `لحد ${plan.maxVersionsPerExam} نماذج للامتحان`, `Up to ${plan.maxVersionsPerExam} forms per exam`)}</li>
                      <li>{pickDialect(dialect, 'تصدير PDF A4 و Word (.docx) ومفاتيح الإجابة', 'تصدير PDF A4 و Word ونماذج الإجابة', 'A4 PDF, DOCX & synchronized Answer Keys')}</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className={`w-full py-3.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap min-h-[46px] ${
                      featured
                        ? 'bg-white text-slate-950 hover:bg-blue-50'
                        : 'bg-[#0B152A] dark:bg-blue-700 text-white hover:bg-blue-700 dark:hover:bg-blue-600'
                    }`}
                  >
                    {pickDialect(dialect, 'اختيار هذه الخطة', 'ابدأ بالباقة دي', 'Select This Tier')}
                  </button>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="pt-12 border-t border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                {pickDialect(dialect, 'نماذج تطبيقية لاستخدام أعضاء هيئة التدريس', 'أمثلة عملية لشغل المعلمين جوه المنصة', 'Illustrative Academic Use Cases')}
              </h3>
              <span className="text-xs sm:text-sm text-slate-500">
                {pickDialect(dialect, 'سيناريوهات توضيحية للاستخدام', 'أمثلة توضيحية', 'Sample Scenarios')}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-base">
              <div className="space-y-3">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {pickDialect(
                    dialect,
                    '«أصبح إعداد 4 نماذج مختلفة لامتحان الفيزياء مع تثبيت اختيارات الأسئلة المترابطة وتوليد مفتاح إجابة لكل نموذج يستغرق دقائق معدودة بدلاً من ساعات التنسيق.»',
                    '«تجهيز 4 نماذج لامتحان الفيزياء مع تثبيت اختيارات «جميع ما سبق» ومفتاح إجابة لكل نموذج بقى ياخد دقايق بدل ساعات التنسيق.»',
                    '“Creating 4 balanced versions of our Physics midterm with locked composite choices and matched answer keys now takes minutes instead of manual formatting.”'
                  )}
                </p>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {pickDialect(dialect, 'نموذج استخدام — أستاذ مساعد فيزياء', 'مثال توضيحي — أستاذ فيزياء', 'Sample Scenario — Assistant Professor of Physics')}
                </div>
              </div>
              <div className="space-y-3 md:border-s md:border-slate-200 dark:md:border-slate-800 md:ps-10">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {pickDialect(
                    dialect,
                    '«جمع الأسئلة الاختيارية والمقالية والتوصيل داخل قطعة فهم واحدة مع ترتيب فروعها تحتها فقط وترقيم الصفحات التلقائي حلت أكبر عقبة عند طباعة الأوراق.»',
                    '«وضع أسئلة اختياري ومقالي وتوصيل جوه قطعة واحدة مع ترتيب فروعها تحتها بس وترقيم الصفحات التلقائي حلّ أكبر مشكلة وقت الطباعة.»',
                    '“Nesting MCQ, essay, and matching items inside a single passage that shuffles only internally solved our biggest A4 printing bottleneck.”'
                  )}
                </p>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {pickDialect(dialect, 'نموذج استخدام — أستاذ لغة عربية وإنجليزية', 'مثال توضيحي — معلم لغات', 'Sample Scenario — Languages Educator')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PlatformFooter
        variant="full"
        links={
          <>
            <a href="#specimen" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
              {pickDialect(dialect, 'نموذج A4', 'عينة A4', 'A4 Specimen')}
            </a>
            <a href="#capabilities" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
              {copy.navFeatures}
            </a>
            <a href="#libraries" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
              {pickDialect(dialect, 'مختبرات التخصص', 'معامل المواد', 'Subject Labs')}
            </a>
            <a href="#pricing" className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors">
              {copy.navPricing}
            </a>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              {copy.navGuide}
            </button>
          </>
        }
      />
    </div>
  );
}
