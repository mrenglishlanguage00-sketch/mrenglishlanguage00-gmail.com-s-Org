import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Cpu,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Layers,
  Lock,
  QrCode,
  ShieldCheck,
  Sliders,
  ZoomIn,
} from 'lucide-react';
import heroAtelierImg from '../assets/images/exam_landing_hero_1797679164477.jpg';
import versionsFlatlayImg from '../assets/images/exam_landing_versions_1797679164780.jpg';
import studiosBannerImg from '../assets/images/exam_landing_studios_1797679165314.jpg';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { PlatformFooter } from '../components/PlatformFooter';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import { getUiCopy, pickDialect } from '../i18n/translations';
import { ALGEBRA_PRESETS } from '../lib/algebraEngine';
import { CHEMISTRY_PRESETS } from '../lib/chemistryEngine';
import { GEOMETRY_PRESETS } from '../lib/geometryEngine';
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

type SampleDocTab = 'form_a' | 'form_b' | 'key_a' | 'key_b' | 'omr';
type SampleTemplateStyle = 'ministerial' | 'stem' | 'international';
type HeroStageMode = 'overview' | 'versions' | 'cad' | 'shield';
type CapabilitySpotlight = 'a4' | 'banks' | 'versions' | 'omr' | 'security';

export function LandingPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { language, dialect, plans, user } = useApp();
  const isRtl = language === 'ar';
  const copy = getUiCopy(dialect);

  const [heroStage, setHeroStage] = useState<HeroStageMode>('overview');
  const [sampleTab, setSampleTab] = useState<SampleDocTab>('form_a');
  const [sampleStyle, setSampleStyle] = useState<SampleTemplateStyle>('ministerial');
  const [specimenZoom, setSpecimenZoom] = useState<'90' | '100'>('100');
  const [activeCapability, setActiveCapability] = useState<CapabilitySpotlight>('a4');

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // Specimen sheet automatically switches direction to LTR for International archetype
  const specimenLtr = sampleStyle === 'international';
  const specimenDir = specimenLtr ? 'ltr' : 'rtl';

  const frameClass =
    sampleStyle === 'ministerial'
      ? 'border-[3px] border-double border-slate-900'
      : sampleStyle === 'stem'
      ? 'border-2 border-blue-900'
      : 'border border-slate-800';

  const headerBandClass =
    sampleStyle === 'ministerial'
      ? 'border-b-2 border-slate-900 pb-3'
      : sampleStyle === 'stem'
      ? 'border-b-2 border-blue-900 bg-blue-50/85 -mx-5 sm:-mx-7 -mt-5 sm:-mt-7 px-5 sm:px-7 pt-5 pb-3 mb-3'
      : 'border-b border-slate-800 pb-3';

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#060B15] text-slate-900 dark:text-slate-100 transition-colors duration-200 flex flex-col">
      {/* Subtle Full-Width Bismillah Calligraphic Crown */}
      <div
        dir="rtl"
        className="w-full border-b border-slate-200/75 dark:border-slate-800/80 bg-[#FAFBFD] dark:bg-[#091121] py-2 px-4"
      >
        <div className="page-band flex items-center justify-center gap-5">
          <span
            aria-hidden="true"
            className="hidden sm:block h-px flex-1 max-w-44 bg-gradient-to-r from-transparent to-blue-800/25 dark:to-blue-400/30"
          />
          <p className="bismillah-calligraphy text-lg sm:text-xl font-bold text-slate-900 dark:text-blue-100 select-none">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <span
            aria-hidden="true"
            className="hidden sm:block h-px flex-1 max-w-44 bg-gradient-to-l from-transparent to-blue-800/25 dark:to-blue-400/30"
          />
        </div>
      </div>

      {/* Strict 3-Zone Edge-to-Edge Sticky Masthead */}
      <header className="sticky top-0 z-30 w-full bg-white/95 dark:bg-[#060B15]/92 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="page-band h-16 sm:h-[4.25rem] flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/image_23b4a220.png"
              alt="Exam Store"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-slate-200 dark:border-slate-700"
            />
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
              {copy.brand}
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#specimen"
              className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'نموذج A4', 'عينة A4', 'A4 Specimen')}
            </a>
            <a
              href="#capabilities"
              className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navFeatures}
            </a>
            <a
              href="#libraries"
              className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'مختبرات التخصص', 'معامل المواد', 'Subject Labs')}
            </a>
            <a
              href="#pricing"
              className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navPricing}
            </a>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navGuide}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                onNavigate(user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'login')
              }
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B152A] hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {user ? copy.dashboard : copy.login}
            </button>
          </div>
        </div>
      </header>

      {/* ACT I — FULL-BLEED ARCHITECTURAL SPLIT HERO (Zero Side Voids on Any Screen) */}
      <section
        id="top"
        className="w-full border-b border-slate-200/80 dark:border-slate-800/80 grid grid-cols-1 lg:grid-cols-12 lg:min-h-[min(86svh,860px)]"
      >
        {/* Editorial Content Plane — Scales Fluidly Across 360px → 2560px+ */}
        <div className="lg:col-span-7 bg-blueprint-grid flex flex-col justify-between gap-10 px-[clamp(1.25rem,4.2vw,5.25rem)] py-7 sm:py-10 lg:py-12">
          {/* Calm Context & Mode Switch Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-white">
                {pickDialect(
                  dialect,
                  'منظومة التأليف والقياس الأكاديمي للامتحانات',
                  'منصة إعداد الامتحانات الرسمية والنماذج',
                  'Institutional Examination & Assessment Platform'
                )}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="font-mono text-xs tabular-nums">A4 · 210×297 mm</span>
            </div>
            <div className="flex items-center gap-2.5">
              <DialectSwitcher />
              <ThemeToggleSwitch size="md" />
            </div>
          </div>

          {/* Monumental Balanced Headline & Actions */}
          <div className="space-y-6 lg:space-y-7 my-auto py-2">
            <h1
              className="font-display font-bold text-slate-950 dark:text-white leading-[1.16] max-w-[19ch]"
              style={{ fontSize: 'clamp(2.1rem, 3.4vw, 3.9rem)', textWrap: 'balance' }}
            >
              {copy.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-[58ch]">
              {copy.heroSubtitle}
            </p>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onNavigate(user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'register')
                }
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] text-sm sm:text-base font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-lg shadow-blue-700/20 transition-all whitespace-nowrap shrink-0"
              >
                <span>{user ? copy.dashboard : copy.heroCtaPrimary}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>

              <a
                href="#specimen"
                className="inline-flex items-center gap-2 py-2.5 text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 underline decoration-slate-300 dark:decoration-slate-700 hover:decoration-blue-600 underline-offset-8 transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                <span>{pickDialect(dialect, 'معاينة ورقة A4', 'عينة ورقة A4', 'Inspect A4 Sheet')}</span>
              </a>

              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="inline-flex items-center gap-1.5 py-2.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>{copy.heroCtaSecondary}</span>
              </button>
            </div>
          </div>

          {/* Flush Bottom Architectural Key Figures Ledger */}
          <div className="pt-7 border-t border-slate-200/85 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5">
            {[
              {
                val: `${ACADEMIC_PRESETS.length}+`,
                label: pickDialect(dialect, 'فورمة رسمية A4', 'فورمة A4 جاهزة', 'Official A4 Forms'),
                sub: pickDialect(dialect, 'وزاري · جامعي · دولي', 'مدارس وجامعات ودولي', 'School · Univ · Intl'),
              },
              {
                val: '26+',
                label: pickDialect(dialect, 'نوع سؤال + القطع', 'نوع سؤال والقطع', 'Types & Passages'),
                sub: pickDialect(dialect, 'تثبيت بدائل اختياري', 'تثبيت «جميع ما سبق»', 'Choice-order lock'),
              },
              {
                val: `${GEOMETRY_PRESETS.length + PHYSICS_PRESETS.length + CHEMISTRY_PRESETS.length + ALGEBRA_PRESETS.length}+`,
                label: pickDialect(dialect, 'مخطط علمي جاهز', 'رسم هندسي وعلمي', 'CAD Lab Presets'),
                sub: pickDialect(dialect, 'هندسة · فيزياء · كيمياء · جبر', '4 معامل متكاملة', 'Geo · Phys · Chem · Alg'),
              },
              {
                val: 'PDF · DOCX',
                label: pickDialect(dialect, 'تصدير طباعة وWord', 'حفظ PDF و Word', 'Print & Word'),
                sub: pickDialect(dialect, 'ترقيم تلقائي دقيق', 'توزيع صفحات تلقائي', 'Auto mm pagination'),
              },
            ].map((stat) => (
              <div key={stat.val} className="space-y-0.5">
                <div className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-blue-700 dark:text-blue-400 tabular-nums whitespace-nowrap">
                  {stat.val}
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white leading-snug">
                  {stat.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {stat.sub}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Full-Bleed Architectural Photographic Stage (Zero Floating Box Borders) */}
        <div className="lg:col-span-5 relative bg-[#0B152A] flex flex-col justify-between min-h-[400px] sm:min-h-[460px] lg:min-h-full overflow-hidden">
          {/* Dynamic Full-Bleed Background Media */}
          <img
            src={
              heroStage === 'versions'
                ? versionsFlatlayImg
                : heroStage === 'cad'
                ? studiosBannerImg
                : heroAtelierImg
            }
            alt={pickDialect(
              dialect,
              'بيئة إعداد وطباعة الامتحانات الورقية الرسمية A4',
              'ورق امتحانات رسمي ومخططات دقيقة A4',
              'Official A4 printed examination booklets and precision drafting tools'
            )}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
          />

          {/* Measured Contrast Scrim */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-colors duration-300 ${
              heroStage === 'shield'
                ? 'bg-[#071022]/94'
                : heroStage === 'overview'
                ? 'bg-gradient-to-t from-[#050C1B]/95 via-[#050C1B]/55 to-[#050C1B]/12'
                : 'bg-[#060D1E]/78 backdrop-blur-[2px]'
            }`}
          />

          {/* Top Quiet Specimen Stamp */}
          <div className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-7 pt-6 text-xs sm:text-sm font-mono text-white/90 drop-shadow-sm">
            <span className="shrink-0">EXAM STORE</span>
            <span className="tabular-nums shrink-0">ISO 216 · A4</span>
          </div>

          {/* Interactive Lens Showcase */}
          <div className={`relative z-10 px-6 sm:px-8 py-6 ${heroStage === 'overview' ? 'mt-auto pt-20 pb-7 bg-gradient-to-t from-[#050C1B]/95 via-[#050C1B]/72 to-transparent' : 'my-auto'}`}>
            {heroStage === 'overview' && (
              <div className="space-y-2.5 text-white max-w-lg">
                <div className="text-xs sm:text-sm font-medium text-blue-200">
                  {pickDialect(
                    dialect,
                    'طباعة معتمدة · PDF A4 (300 DPI) + Word (.docx)',
                    'مطبوعات جاهزة · PDF A4 و Word مفتوح',
                    'Print Output · A4 PDF (300 DPI) + Editable DOCX'
                  )}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                  {pickDialect(
                    dialect,
                    'ترويسة الصفحة الأولى فقط، قطع فهم مترابطة، وتوزيع تلقائي للأسئلة دون تدخل يدوي',
                    'ترويسة أول صفحة بس، قطع فهم مترابطة، وترقيم وتوزيع مظبوط على ورق A4',
                    'Page-1 headers, anchored reading passages, and exact millimeter pagination'
                  )}
                </h2>
              </div>
            )}

            {heroStage === 'versions' && (
              <div className="rounded-2xl bg-white/95 dark:bg-[#0D1526]/95 text-slate-900 dark:text-slate-100 p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="font-display text-base font-bold">
                    {pickDialect(dialect, 'مقارنة نموذج (أ) ونموذج (ب)', 'مقارنة نموذج (أ) مع نموذج (ب)', 'Form (A) vs. Form (B) Parity')}
                  </h3>
                  <span className="font-mono text-xs text-blue-700 dark:text-blue-400 tabular-nums">#48102 / #91744</span>
                </div>
                <div className="grid grid-cols-2 gap-5 text-xs sm:text-sm tabular-nums">
                  <div className="space-y-2">
                    <div className="font-bold text-slate-950 dark:text-white">{pickDialect(dialect, 'نموذج ( أ )', 'نموذج ( أ )', 'Form (A)')}</div>
                    <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between gap-2">
                        <span>{pickDialect(dialect, 'س1: الدائرة', 'س1: الدائرة', 'Q1: Circuit')}</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">{pickDialect(dialect, '(د) ثابت', '(د) مقفول', '(D) Fixed')}</span>
                      </div>
                      <div className="font-medium text-slate-900 dark:text-white">{pickDialect(dialect, 'س2: القطعة وفروعها', 'س2: القطعة وفروعها', 'Q2: Case Passage')}</div>
                      <div className="text-xs text-slate-500">{pickDialect(dialect, '٢.١ اختياري · ٢.٢ مقالي', '2.1 اختياري · 2.2 مقالي', '2.1 MCQ · 2.2 Essay')}</div>
                    </div>
                  </div>
                  <div className="space-y-2 border-s border-slate-200 dark:border-slate-800 ps-4">
                    <div className="font-bold text-blue-700 dark:text-blue-400">{pickDialect(dialect, 'نموذج ( ب )', 'نموذج ( ب )', 'Form (B)')}</div>
                    <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                      <div className="font-medium text-slate-900 dark:text-white">{pickDialect(dialect, 'س1: القطعة وفروعها', 'س1: القطعة وفروعها', 'Q1: Case Passage')}</div>
                      <div className="text-xs text-slate-500">{pickDialect(dialect, '١.١ مقالي · ١.٢ اختياري', '1.1 مقالي · 1.2 اختياري', '1.1 Essay · 1.2 MCQ')}</div>
                      <div className="flex justify-between gap-2">
                        <span>{pickDialect(dialect, 'س2: الدائرة', 'س2: الدائرة', 'Q2: Circuit')}</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">{pickDialect(dialect, '(د) ثابت', '(د) مقفول', '(D) Fixed')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {heroStage === 'cad' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/96 p-4 shadow-2xl space-y-2">
                  <svg viewBox="0 0 180 115" className="w-full h-32">
                    <circle cx="90" cy="64" r="32" fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
                    <polygon points="36,96 90,18 148,96" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" strokeLinejoin="round" />
                    <line x1="90" y1="18" x2="90" y2="96" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 2" />
                    <polyline points="90,86 100,86 100,96" fill="none" stroke="#0f172a" strokeWidth="1.3" />
                    <text x="90" y="13" fontSize="10" textAnchor="middle" fontWeight="700" fill="#0f172a">أ</text>
                    <text x="27" y="103" fontSize="10" fontWeight="700" fill="#0f172a">ب</text>
                    <text x="152" y="103" fontSize="10" fontWeight="700" fill="#0f172a">جـ</text>
                  </svg>
                  <div className="text-xs font-bold text-slate-900">
                    {pickDialect(dialect, 'مختبر الهندسة المستوية', 'معمل الهندسة المستوية', 'Plane Geometry Lab')}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/96 p-4 shadow-2xl space-y-2">
                  <svg viewBox="0 0 180 115" className="w-full h-32">
                    <rect x="26" y="24" width="128" height="68" fill="none" stroke="#0f172a" strokeWidth="2" />
                    <rect x="64" y="16" width="52" height="16" fill="#ffffff" stroke="#b45309" strokeWidth="1.8" />
                    <text x="90" y="28" fontSize="9.5" textAnchor="middle" fontWeight="700" fill="#0f172a">6 Ω</text>
                    <circle cx="26" cy="58" r="11" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.8" />
                    <text x="26" y="61.5" fontSize="10" textAnchor="middle" fontWeight="700" fill="#1d4ed8">A</text>
                    <rect x="76" y="84" width="28" height="14" fill="#ffffff" />
                    <line x1="84" y1="81" x2="84" y2="102" stroke="#0f172a" strokeWidth="2.8" />
                    <line x1="95" y1="77" x2="95" y2="106" stroke="#0f172a" strokeWidth="1.8" />
                    <text x="90" y="113" fontSize="9" textAnchor="middle" fontWeight="700" fill="#0f172a">12 V</text>
                  </svg>
                  <div className="text-xs font-bold text-slate-900">
                    {pickDialect(dialect, 'مختبر الفيزياء والدوائر', 'معمل الفيزياء والدوائر', 'Physics & Circuits Lab')}
                  </div>
                </div>
              </div>
            )}

            {heroStage === 'shield' && (
              <div className="text-white space-y-4">
                <div className="flex items-center gap-2.5 text-teal-300">
                  <ShieldCheck className="w-6 h-6" />
                  <h3 className="font-display text-xl font-bold">
                    {pickDialect(dialect, 'طبقات العزل والتوثيق الأمني', 'طبقات الحماية والتوثيق', 'Isolation & Paper Verification')}
                  </h3>
                </div>
                <div className="divide-y divide-white/15 border-y border-white/15 text-sm">
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-200">{pickDialect(dialect, 'عزل كامل لبنك أسئلة وملفات كل معلم', 'فصل تام لبنك أسئلة وملفات كل معلم', 'Per-educator row & storage isolation')}</span>
                    <span className="font-mono text-xs font-bold text-teal-300 shrink-0">RLS</span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-200">{pickDialect(dialect, 'قفل مجلدات الامتحانات المعتمدة', 'قفل المجلدات بعد المراجعة', 'Finalized exam folder lock')}</span>
                    <span className="font-mono text-xs font-bold text-blue-300 shrink-0">LOCK</span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <span className="text-slate-200">{pickDialect(dialect, 'ختم أصالة QR موقّع زمنياً لكل ورقة', 'ختم QR مشفر على كل ورقة امتحان', 'HMAC-SHA256 paper QR seal')}</span>
                    <span className="font-mono text-xs font-bold text-white shrink-0">HMAC</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Edge Architectural Lens Switcher */}
          <div className="relative z-10 border-t border-white/15 bg-[#050C1B]/70 backdrop-blur-md grid grid-cols-2 sm:grid-cols-4">
            {(
              [
                { id: 'overview', num: '01', ar: 'الورقة A4', eg: 'الورقة A4', en: 'A4 Sheet' },
                { id: 'versions', num: '02', ar: 'النماذج', eg: 'النماذج', en: 'Forms' },
                { id: 'cad', num: '03', ar: 'المختبرات', eg: 'المعامل', en: 'CAD Labs' },
                { id: 'shield', num: '04', ar: 'الأمان', eg: 'الحماية', en: 'Security' },
              ] as const
            ).map((tab) => {
              const active = heroStage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHeroStage(tab.id)}
                  className={`py-3.5 px-3 sm:px-4 text-start transition-colors border-t-2 min-w-0 ${
                    active
                      ? 'border-blue-400 bg-white/12 text-white'
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-white/6'
                  }`}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold min-w-0">
                    <span className={`font-mono text-xs tabular-nums shrink-0 ${active ? 'text-blue-300' : 'text-slate-400'}`}>
                      {tab.num}
                    </span>
                    <span className="truncate">{pickDialect(dialect, tab.ar, tab.eg, tab.en)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ACT II — FULL-BLEED DEEP OBSIDIAN SPECIMEN THEATRE */}
      <section
        id="specimen"
        className="w-full bg-[#081122] text-white border-b border-white/10 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          {/* Header & Format Selector Row */}
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8 pb-8 border-b border-white/12">
            <div className="space-y-3 max-w-3xl">
              <div className="text-xs sm:text-sm font-semibold text-blue-300">
                {pickDialect(
                  dialect,
                  'المعاينة الحية للورقة الرسمية A4',
                  'جرب بنفسك شكل ورقة الامتحان A4 والنماذج',
                  'Interactive Official A4 Specimen Theatre'
                )}
              </div>
              <h2
                className="font-display font-bold text-white leading-tight"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.85rem)', textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'شاهد تحوّل الامتحان بين النماذج ومفاتيح الإجابة والبابل شيت',
                  'بدّل بين نموذج (أ) و(ب) وشوف الترتيب وثبات «جميع ما سبق» والقطعة',
                  'Inspect Balanced Forms, Locked Options & Matched Answer Keys'
                )}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/12">
                {(
                  [
                    { id: 'ministerial', ar: 'الوزاري المختوم', eg: 'الوزاري المختوم', en: 'Ministerial Seal' },
                    { id: 'stem', ar: 'كراسة STEM', eg: 'كراسة STEM', en: 'STEM Booklet' },
                    { id: 'international', ar: 'الدولي LTR', eg: 'الدولي LTR', en: 'International LTR' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSampleStyle(st.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      sampleStyle === st.id
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {pickDialect(dialect, st.ar, st.eg, st.en)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSpecimenZoom((z) => (z === '100' ? '90' : '100'))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-white/18 bg-white/5 hover:bg-white/12 text-white whitespace-nowrap shrink-0"
              >
                <ZoomIn className="w-4 h-4 text-blue-300" />
                <span className="font-mono tabular-nums">{specimenZoom}%</span>
              </button>
            </div>
          </div>

          {/* Open Asymmetric Theatre Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 xl:gap-12 items-start">
            {/* Sleek Document Index Rail */}
            <div className="xl:col-span-4 space-y-6">
              <div className="divide-y divide-white/12 border-y border-white/12">
                {(
                  [
                    {
                      id: 'form_a',
                      num: '01',
                      ar: 'نموذج (أ) — ورقة الأسئلة الرسمية',
                      eg: 'نموذج (أ) — ورقة الأسئلة الأساسية',
                      en: 'Form (A) — Official Question Booklet',
                      subAr: 'سؤال الدائرة (تثبيت «جميع ما سبق») + القطعة التحليلية',
                      subEg: 'سؤال الدائرة («جميع ما سبق» ثابت) + القطعة وفروعها',
                      subEn: 'Circuit MCQ (Locked D) + Anchored Passage block',
                    },
                    {
                      id: 'form_b',
                      num: '02',
                      ar: 'نموذج (ب) — المعاد ترتيبه بإحكام',
                      eg: 'نموذج (ب) — مترتب بذكاء وإحكام',
                      en: 'Form (B) — Constrained Shuffle',
                      subAr: 'تبديل فروع القطعة أسفلها دون سبقها + ثبات «جميع ما سبق»',
                      subEg: 'ترتيب فروع القطعة تحتها بس + ثبات «جميع ما سبق»',
                      subEn: 'Sub-items shuffled under passage + locked choice kept',
                    },
                    {
                      id: 'key_a',
                      num: '03',
                      ar: 'مفتاح إجابة نموذج (أ)',
                      eg: 'نموذج إجابة (أ)',
                      en: 'Form (A) Answer Key',
                      subAr: 'جدول إجابات الأسئلة وفروع القطعة + معيار المقالي',
                      subEg: 'جدول الإجابات وفروع القطعة + درجات المقالي',
                      subEn: 'Synced answers incl. passage sub-items & rubric',
                    },
                    {
                      id: 'key_b',
                      num: '04',
                      ar: 'مفتاح إجابة نموذج (ب)',
                      eg: 'نموذج إجابة (ب)',
                      en: 'Form (B) Answer Key',
                      subAr: 'إعادة ربط تلقائية لترتيب الأسئلة والفروع الجديدة',
                      subEg: 'تحديث تلقائي لأرقام الأسئلة وحروف الإجابة',
                      subEn: 'Auto-remapped keys matching Form B hierarchy',
                    },
                    {
                      id: 'omr',
                      num: '05',
                      ar: 'ورقة التظليل الآلي (البابل شيت)',
                      eg: 'ورقة التظليل الآلي (بابل شيت)',
                      en: 'Matched OMR Bubble Sheet',
                      subAr: 'دوائر الأسئلة وفروع القطعة الموضوعية + رقم الجلوس',
                      subEg: 'دوائر الأسئلة وفروع القطعة + خانات رقم الجلوس',
                      subEn: 'Candidate seat grid + objective passage bubbles',
                    },
                  ] as const
                ).map((tab) => {
                  const active = sampleTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSampleTab(tab.id)}
                      className={`w-full text-start py-4 px-4 transition-colors flex items-start gap-4 ${
                        active ? 'bg-blue-600/25 text-white' : 'text-slate-300 hover:bg-white/6'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs font-bold tabular-nums pt-1 shrink-0 ${
                          active ? 'text-blue-300' : 'text-slate-500'
                        }`}
                      >
                        {tab.num}
                      </span>
                      <span className="space-y-1 min-w-0">
                        <span className="block text-sm sm:text-base font-bold text-white">
                          {pickDialect(dialect, tab.ar, tab.eg, tab.en)}
                        </span>
                        <span className="block text-xs text-slate-300/90 leading-snug">
                          {pickDialect(dialect, tab.subAr, tab.subEg, tab.subEn)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 text-sm text-slate-300 px-1">
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
                  <span>
                    {pickDialect(
                      dialect,
                      'يُثبّت خيار «جميع ما سبق» في الموضع (د) بينما تُرتب باقي البدائل تلقائياً.',
                      'خيار «جميع ما سبق» بيفضل ثابت في مكانه (د) حتى مع إعادة ترتيب باقي الاختيارات.',
                      'Locked option stays fixed at (D) while (A, B, C) shuffle cleanly.'
                    )}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Layers className="w-4 h-4 text-blue-300 shrink-0 mt-1" />
                  <span>
                    {pickDialect(
                      dialect,
                      'أسئلة القطعة تتبدل داخلياً أسفل النص ولا تتقدم عليه مطلقاً.',
                      'أسئلة القطعة ممكن تترتب بين بعضها تحتها بس من غير ما فرع يسبق القطعة.',
                      'Passage sub-questions shuffle only underneath their parent passage.'
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Crisp Floating A4 Exam Paper */}
            <div className="xl:col-span-8">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 pb-3 mb-4 border-b border-white/12">
                <span>ISO 216 · A4 · 210 × 297 MM</span>
                <span className="text-blue-300">
                  {sampleTab === 'form_a'
                    ? 'FORM-A'
                    : sampleTab === 'form_b'
                    ? 'FORM-B'
                    : sampleTab === 'key_a'
                    ? 'KEY-A'
                    : sampleTab === 'key_b'
                    ? 'KEY-B'
                    : 'OMR-SHEET'}
                </span>
              </div>

              <div className="overflow-x-auto pb-2">
                <div
                  dir={specimenDir}
                  style={
                    specimenZoom === '90'
                      ? { transform: 'scale(0.92)', transformOrigin: 'top center' }
                      : undefined
                  }
                  className={`bg-white text-slate-900 min-w-[600px] xl:min-w-0 p-6 sm:p-8 rounded-sm space-y-4 text-xs sm:text-[13px] leading-relaxed shadow-[0_32px_70px_-20px_rgba(0,0,0,0.65)] transition-transform duration-200 ${frameClass}`}
                >
                  {/* Official 3-Column Header Box */}
                  <div className={`grid grid-cols-12 gap-3 items-center ${headerBandClass}`}>
                    <div className="col-span-4 space-y-0.5 text-[11px]">
                      <div className="font-bold text-slate-950">
                        {specimenLtr ? 'Department of Physics & Math' : 'قطاع العلوم والرياضيات'}
                      </div>
                      <div>{specimenLtr ? 'Grade: Secondary — Year 3' : 'الصف: الثالث الثانوي العلمي'}</div>
                      <div className="tabular-nums">
                        {specimenLtr ? 'Duration: 90 Minutes' : 'الزمن: ساعة ونصف'}
                      </div>
                      <div className="tabular-nums font-semibold">
                        {specimenLtr ? 'Total Marks: 20 Pts' : 'الدرجة الكلية: 20 درجة'}
                      </div>
                    </div>

                    <div className="col-span-4 text-center space-y-1">
                      <div className="flex items-center justify-center gap-2">
                        <img
                          src="/assets/aistudio/image_23b4a220.png"
                          alt="Seal"
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 object-contain"
                        />
                        <span className="font-bold text-sm sm:text-base text-slate-950">
                          {specimenLtr ? 'Final Term Exam' : 'امتحان نهاية الفصل الدراسي'}
                        </span>
                      </div>
                      <div className="inline-block border-2 border-slate-900 px-3 py-0.5 font-bold text-[11px] bg-slate-100">
                        {sampleTab === 'form_a'
                          ? specimenLtr ? 'FORM (A)' : 'نموذج ( أ )'
                          : sampleTab === 'form_b'
                          ? specimenLtr ? 'FORM (B)' : 'نموذج ( ب )'
                          : sampleTab === 'key_a'
                          ? specimenLtr ? 'ANSWER KEY — FORM (A)' : 'مفتاح الإجابة — نموذج ( أ )'
                          : sampleTab === 'key_b'
                          ? specimenLtr ? 'ANSWER KEY — FORM (B)' : 'مفتاح الإجابة — نموذج ( ب )'
                          : specimenLtr ? 'OMR BUBBLE SHEET — FORM (A)' : 'ورقة التظليل الآلي — نموذج ( أ )'}
                      </div>
                    </div>

                    <div className="col-span-4 flex items-center justify-end gap-2.5 text-[10px]">
                      <div className="text-end font-mono tabular-nums space-y-0.5 text-slate-600">
                        <div className="font-bold text-slate-900">
                          {sampleTab === 'form_b' || sampleTab === 'key_b' ? 'Seed #91744' : 'Seed #48102'}
                        </div>
                        <div>HMAC-SHA256</div>
                        <div>{specimenLtr ? 'Code: PHY-302' : 'كود: PHY-302'}</div>
                      </div>
                      <div className="w-11 h-11 border border-slate-800 rounded p-1 flex items-center justify-center bg-white shrink-0">
                        <QrCode className="w-9 h-9 text-slate-900" />
                      </div>
                    </div>
                  </div>

                  {/* Student Metadata Grid */}
                  <div className="grid grid-cols-12 gap-2 border border-slate-800 p-2.5 bg-slate-50/70 text-[11px]">
                    <div className="col-span-5 flex items-center gap-1.5">
                      <span className="font-bold shrink-0">{specimenLtr ? 'Student Name:' : 'اسم الطالب:'}</span>
                      <span className="flex-1 border-b border-dotted border-slate-500 h-4" />
                    </div>
                    <div className="col-span-4 flex items-center gap-1.5">
                      <span className="font-bold shrink-0">{specimenLtr ? 'Seat No:' : 'رقم الجلوس:'}</span>
                      <div className="flex items-center gap-0.5" dir="ltr">
                        {[0, 1, 2, 3, 4].map((box) => (
                          <span key={box} className="w-4 h-4 border border-slate-800 bg-white inline-block" />
                        ))}
                      </div>
                    </div>
                    <div className="col-span-3 flex items-center gap-1.5">
                      <span className="font-bold shrink-0">{specimenLtr ? 'Hall:' : 'اللجنة:'}</span>
                      <span className="flex-1 border-b border-dotted border-slate-500 h-4" />
                    </div>
                  </div>

                  {/* Form A / Form B Body */}
                  {(sampleTab === 'form_a' || sampleTab === 'form_b') && (
                    <div className="space-y-4">
                      <div className="bg-slate-100 border-y border-slate-800 px-3 py-1 font-bold text-xs flex items-center justify-between">
                        <span>
                          {specimenLtr
                            ? 'Section I: Circuit Analysis & Scientific Case Passage'
                            : 'القسم الأول: الأسئلة الموضوعية والقطعة العلمية المتكاملة'}
                        </span>
                        <span className="tabular-nums font-mono">
                          {specimenLtr ? '[14 Marks]' : '[14 درجة]'}
                        </span>
                      </div>

                      {(sampleTab === 'form_a' ? ['physics', 'passage'] : ['passage', 'physics']).map((block, idx) => {
                        const qNum = idx + 1;
                        if (block === 'physics') {
                          const opts =
                            sampleTab === 'form_a'
                              ? [
                                  { l: specimenLtr ? 'A' : 'أ', v: specimenLtr ? 'Ammeter reads 2.0 A' : 'قراءة الأميتر تساوي 2.0 أمبير' },
                                  { l: specimenLtr ? 'B' : 'ب', v: specimenLtr ? 'Power dissipated = 24 W' : 'القدرة المستنفذة = 24 واط' },
                                  { l: specimenLtr ? 'C' : 'ج', v: specimenLtr ? 'Voltage across R = 12 V' : 'فرق الجهد عبر المقاومة = 12 فولت' },
                                  { l: specimenLtr ? 'D' : 'د', v: specimenLtr ? 'All of the above (Order Locked)' : 'جميع ما سبق (ترتيب الخيار مُثبّت)', locked: true },
                                ]
                              : [
                                  { l: specimenLtr ? 'A' : 'أ', v: specimenLtr ? 'Voltage across R = 12 V' : 'فرق الجهد عبر المقاومة = 12 فولت' },
                                  { l: specimenLtr ? 'B' : 'ب', v: specimenLtr ? 'Ammeter reads 2.0 A' : 'قراءة الأميتر تساوي 2.0 أمبير' },
                                  { l: specimenLtr ? 'C' : 'ج', v: specimenLtr ? 'Power dissipated = 24 W' : 'القدرة المستنفذة = 24 واط' },
                                  { l: specimenLtr ? 'D' : 'د', v: specimenLtr ? 'All of the above (Order Locked)' : 'جميع ما سبق (ترتيب الخيار مُثبّت)', locked: true },
                                ];

                          return (
                            <div key="physics" className="grid grid-cols-12 gap-3 items-center pb-3 border-b border-slate-200">
                              <div className="col-span-8 space-y-2">
                                <p className="font-bold text-slate-950">
                                  {specimenLtr
                                    ? `Q${qNum}. In the DC circuit shown (EMF = 12 V, R = 6 Ω), which statement(s) hold true? [5 pts]`
                                    : `س${qNum}: في الدائرة الكهربائية المقابلة (ق.د.ك = 12 فولت، م = 6 أوم)، أي العبارات التالية صحيحة؟ [5 درجات]`}
                                </p>
                                <div className="grid grid-cols-2 gap-1.5 text-[11.5px] text-slate-800">
                                  {opts.map((o) => (
                                    <div
                                      key={o.l}
                                      className={`font-medium px-1.5 py-0.5 rounded ${
                                        o.locked ? 'bg-amber-50 border border-amber-300 font-bold text-amber-950' : ''
                                      }`}
                                    >
                                      ({o.l}) {o.v}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div className="col-span-4 border border-slate-300 rounded p-1.5 bg-white">
                                <svg viewBox="0 0 210 120" className="w-full h-24" aria-label="DC Circuit Diagram">
                                  <rect x="24" y="26" width="162" height="72" fill="none" stroke="#0f172a" strokeWidth="2.2" />
                                  <rect x="86" y="92" width="38" height="14" fill="#ffffff" />
                                  <line x1="97" y1="88" x2="97" y2="108" stroke="#0f172a" strokeWidth="2.8" />
                                  <line x1="112" y1="82" x2="112" y2="114" stroke="#0f172a" strokeWidth="2" />
                                  <text x="105" y="117" fontSize="9.5" textAnchor="middle" fill="#0f172a" fontWeight="700">12 V</text>
                                  <rect x="78" y="18" width="54" height="16" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                                  <text x="105" y="30" fontSize="10" textAnchor="middle" fill="#0f172a" fontWeight="700">6 Ω</text>
                                  <circle cx="24" cy="62" r="12" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2" />
                                  <text x="24" y="66" fontSize="11" textAnchor="middle" fill="#1d4ed8" fontWeight="700">A</text>
                                  <polygon points="164,26 156,21 156,31" fill="#0284c7" />
                                  <text x="158" y="18" fontSize="9" textAnchor="middle" fill="#0284c7" fontWeight="700">I</text>
                                </svg>
                              </div>
                            </div>
                          );
                        }

                        type SpecimenSub = { key: string; stem: string; opts?: { l: string; v: string }[] };
                        const subGeo: SpecimenSub = {
                          key: 'geo',
                          stem: specimenLtr
                            ? 'In right triangle ABC (∠B = 90°, ∠A = 30°), what is the measure of ∠C? [5 pts]'
                            : 'في المثلث القائم الزاوية أ ب جـ الموضح (∠ب = 90°، ∠أ = 30°)، ما قياس زاوية جـ؟ [5 درجات]',
                          opts:
                            sampleTab === 'form_a'
                              ? [
                                  { l: specimenLtr ? 'A' : 'أ', v: '30°' },
                                  { l: specimenLtr ? 'B' : 'ب', v: '45°' },
                                  { l: specimenLtr ? 'C' : 'ج', v: '60°' },
                                  { l: specimenLtr ? 'D' : 'د', v: '90°' },
                                ]
                              : [
                                  { l: specimenLtr ? 'A' : 'أ', v: '45°' },
                                  { l: specimenLtr ? 'B' : 'ب', v: '60°' },
                                  { l: specimenLtr ? 'C' : 'ج', v: '90°' },
                                  { l: specimenLtr ? 'D' : 'د', v: '30°' },
                                ],
                        };
                        const subTf: SpecimenSub = {
                          key: 'tf',
                          stem: specimenLtr
                            ? 'True or False: Mechanical energy remains conserved when friction is negligible. [4 pts]'
                            : 'صح أم خطأ: تبقى الطاقة الميكانيكية للنظام المعزول محفوظة عند انعدام الاحتكاك. [4 درجات]',
                        };
                        const orderedSubs: SpecimenSub[] = sampleTab === 'form_a' ? [subGeo, subTf] : [subTf, subGeo];

                        return (
                          <div key="passage" className="border border-slate-300 rounded p-3 bg-slate-50/70 space-y-2.5">
                            <div className="grid grid-cols-12 gap-3 items-center pb-2 border-b border-slate-300">
                              <div className="col-span-8 space-y-1">
                                <div className="font-bold text-slate-950">
                                  {specimenLtr
                                    ? `Q${qNum}. [Case Passage] Read the experimental context below carefully, then answer (${qNum}.1–${qNum}.2): [9 pts]`
                                    : `س${qNum}: [قطعة علمية متكاملة] اقرأ السياق التجريبي التالي بعناية ثم أجب عن الفروع (${qNum}.١ – ${qNum}.٢) أسفله: [9 درجات]`}
                                </div>
                                <p className="text-[11.5px] text-slate-700 leading-relaxed">
                                  {specimenLtr
                                    ? 'An inclined frictionless track launches a block from rest while an optical protractor measures right triangle ABC geometry at the base.'
                                    : 'في مختبر الميكانيكا والهندسة، ينزلق جسم على مسار أملس عديم الاحتكاك بينما تُقاس زاوية المثلث القائم أ ب جـ أسفل المسار.'}
                                </p>
                              </div>
                              <div className="col-span-4 border border-slate-300 rounded p-1 bg-white">
                                <svg viewBox="0 0 210 110" className="w-full h-20" aria-label="Right Triangle Geometry Diagram">
                                  <polygon points="38,90 38,20 176,90" fill="#eff6ff" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
                                  <polyline points="38,76 52,76 52,90" fill="none" stroke="#1d4ed8" strokeWidth="1.8" />
                                  <text x="32" y="15" fontSize="11" fontWeight="700" fill="#0f172a">{specimenLtr ? 'A' : 'أ'}</text>
                                  <text x="27" y="98" fontSize="11" fontWeight="700" fill="#0f172a">{specimenLtr ? 'B' : 'ب'}</text>
                                  <text x="182" y="96" fontSize="11" fontWeight="700" fill="#0f172a">{specimenLtr ? 'C' : 'جـ'}</text>
                                  <text x="53" y="42" fontSize="10" fontWeight="700" fill="#1d4ed8">30°</text>
                                  <text x="148" y="84" fontSize="10" fontWeight="700" fill="#b45309">?</text>
                                </svg>
                              </div>
                            </div>

                            <div className="space-y-2 ps-3 border-s-2 border-indigo-600">
                              {orderedSubs.map((sub, sIdx) => (
                                <div key={sub.key} className="space-y-1 text-[11.5px]">
                                  <div className="font-bold text-slate-900">
                                    {qNum}.{sIdx + 1}) {sub.stem}
                                  </div>
                                  {sub.opts ? (
                                    <div className="grid grid-cols-4 gap-1.5 text-slate-800">
                                      {sub.opts.map((o) => (
                                        <span key={o.l} className="font-medium tabular-nums">
                                          ({o.l}) {o.v}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-slate-700 font-medium">
                                      {specimenLtr ? '(   ) True       (   ) False' : '(   ) صح       (   ) خطأ'}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}

                      <div className="bg-slate-100 border-y border-slate-800 px-3 py-1 font-bold text-xs flex items-center justify-between">
                        <span>
                          {specimenLtr ? 'Section II: Analytical Essay Question' : 'القسم الثاني: السؤال المقالي التحليلي'}
                        </span>
                        <span className="tabular-nums font-mono">
                          {specimenLtr ? '[6 Marks]' : '[6 درجات]'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <p className="font-bold text-slate-950">
                          {specimenLtr
                            ? 'Q3. State Ohm’s Law mathematically and explain what happens to current if resistance doubles at constant voltage.'
                            : 'س3: اكتب الصيغة الرياضية لقانون أوم، ووضّح ماذا يحدث لشدة التيار الكهربائي عند مضاعفة المقاومة مع ثبوت فرق الجهد.'}
                        </p>
                        <div className="space-y-2.5 pt-1">
                          <div className="border-b border-dashed border-slate-400 h-4" />
                          <div className="border-b border-dashed border-slate-400 h-4" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Answer Key A / B Tab */}
                  {(sampleTab === 'key_a' || sampleTab === 'key_b') && (
                    <div className="space-y-4 py-1">
                      <div className="p-3 rounded border border-emerald-700 bg-emerald-50 text-emerald-950 text-xs font-semibold flex items-center justify-between">
                        <span>
                          {sampleTab === 'key_a'
                            ? specimenLtr ? 'Official Key — Synchronized to Form (A)' : 'مفتاح التصحيح المعتمد — مطابق لنموذج ( أ )'
                            : specimenLtr ? 'Official Key — Synchronized to Form (B)' : 'مفتاح التصحيح المعتمد — مطابق لنموذج ( ب )'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {sampleTab === 'key_a' ? 'Seed #48102' : 'Seed #91744'}
                        </span>
                      </div>

                      <table className="w-full border-collapse border border-slate-800 text-xs">
                        <thead>
                          <tr className="bg-slate-100 text-slate-950">
                            <th className="border border-slate-800 p-2 text-start">{specimenLtr ? 'Q#' : 'رقم السؤال'}</th>
                            <th className="border border-slate-800 p-2 text-start">{specimenLtr ? 'Item / Passage Branch' : 'البند / فرع القطعة'}</th>
                            <th className="border border-slate-800 p-2 text-center">{specimenLtr ? 'Correct Key' : 'الإجابة الصحيحة'}</th>
                            <th className="border border-slate-800 p-2 text-center">{specimenLtr ? 'Marks' : 'الدرجة'}</th>
                          </tr>
                        </thead>
                        <tbody className="tabular-nums">
                          {(sampleTab === 'key_a'
                            ? [
                                { q: specimenLtr ? 'Q1' : 'س1', topic: specimenLtr ? 'DC Circuit (Locked Option D)' : 'الدائرة الكهربائية (تثبيت الخيار د)', ans: specimenLtr ? '(D) All of the above' : '(د) جميع ما سبق', pts: '5' },
                                { q: specimenLtr ? 'Q2.1' : 'س2.1', topic: specimenLtr ? 'Passage — Right Triangle ∠C' : 'القطعة — قياس زاوية جـ', ans: specimenLtr ? '(C) 60°' : '(ج) 60°', pts: '5' },
                                { q: specimenLtr ? 'Q2.2' : 'س2.2', topic: specimenLtr ? 'Passage — Mechanical Energy' : 'القطعة — حفظ الطاقة', ans: specimenLtr ? 'True (✓)' : 'صح (✓)', pts: '4' },
                              ]
                            : [
                                { q: specimenLtr ? 'Q1.1' : 'س1.1', topic: specimenLtr ? 'Passage — Mechanical Energy' : 'القطعة — حفظ الطاقة', ans: specimenLtr ? 'True (✓)' : 'صح (✓)', pts: '4' },
                                { q: specimenLtr ? 'Q1.2' : 'س1.2', topic: specimenLtr ? 'Passage — Right Triangle ∠C' : 'القطعة — قياس زاوية جـ', ans: specimenLtr ? '(B) 60°' : '(ب) 60°', pts: '5' },
                                { q: specimenLtr ? 'Q2' : 'س2', topic: specimenLtr ? 'DC Circuit (Locked Option D)' : 'الدائرة الكهربائية (تثبيت الخيار د)', ans: specimenLtr ? '(D) All of the above' : '(د) جميع ما سبق', pts: '5' },
                              ]
                          ).map((row) => (
                            <tr key={row.q}>
                              <td className="border border-slate-800 p-2 font-bold">{row.q}</td>
                              <td className="border border-slate-800 p-2">{row.topic}</td>
                              <td className="border border-slate-800 p-2 text-center font-bold text-blue-800">{row.ans}</td>
                              <td className="border border-slate-800 p-2 text-center font-mono">{row.pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="p-3 border border-slate-800 bg-slate-50 text-xs space-y-1">
                        <div className="font-bold text-slate-950">
                          {specimenLtr ? 'Q3 Model Answer & Rubric [6 pts]:' : 'الإجابة النموذجية للسؤال الثالث ومعيار التصحيح [6 درجات]:'}
                        </div>
                        <p className="text-slate-700">
                          {specimenLtr
                            ? 'V = I × R (3 pts). Doubling resistance R at constant V reduces current I to half its original value (3 pts).'
                            : 'جـ = ت × م (3 درجات). عند مضاعفة المقاومة مع ثبوت فرق الجهد تقل شدة التيار الكهربائي إلى النصف (3 درجات).'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* OMR Bubble Sheet Tab */}
                  {sampleTab === 'omr' && (
                    <div className="space-y-4 py-1">
                      <div className="flex items-center justify-between text-[11px] font-bold border border-slate-800 px-3 py-2 bg-slate-50">
                        <span>
                          {specimenLtr ? 'Shade the matching circle completely with dark ink' : 'ظلّل الدائرة المناسبة بالكامل بالقلم الأزرق أو الأسود'}
                        </span>
                        <span className="font-mono">OMR-A4-PRO</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          { q: specimenLtr ? 'Q1' : 'س1', type: 'mcq', filledIdx: 3 },
                          { q: specimenLtr ? 'Q2.1' : 'س2.1', type: 'mcq', filledIdx: 2 },
                          { q: specimenLtr ? 'Q2.2' : 'س2.2', type: 'tf', filledIdx: 0 },
                        ].map((row) => (
                          <div
                            key={row.q}
                            className="flex items-center justify-between border border-slate-400 rounded px-3 py-2 bg-white"
                          >
                            <span className="font-bold text-xs">{row.q}</span>
                            <div className="flex items-center gap-2">
                              {(row.type === 'tf'
                                ? specimenLtr ? ['T', 'F'] : ['ص', 'خ']
                                : specimenLtr ? ['A', 'B', 'C', 'D'] : ['أ', 'ب', 'ج', 'د']
                              ).map((lbl, idx) => (
                                <span
                                  key={lbl}
                                  className={`w-6 h-6 rounded-full border text-[11px] font-bold flex items-center justify-center ${
                                    idx === row.filledIdx
                                      ? 'bg-slate-900 border-slate-900 text-white'
                                      : 'border-slate-700 text-slate-700'
                                  }`}
                                >
                                  {lbl}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Official Last-Page Footer */}
                  <div className="pt-3 mt-2 border-t-2 border-slate-800 space-y-2">
                    <div className="text-center font-bold text-xs text-slate-900">
                      {specimenLtr ? 'Best Wishes for Success and Excellence' : 'مع أطيب التمنيات بالنجاح والتوفيق'}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-700 tabular-nums">
                      <span>{specimenLtr ? 'Examiner Signature: ................' : 'توقيع أستاذ المادة: ................'}</span>
                      <span>{specimenLtr ? 'Exam Committee Seal' : 'اعتماد لجنة الامتحانات'}</span>
                      <span>{specimenLtr ? 'Page 1 of 1' : 'صفحة 1 من 1'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACT III — FULL-BLEED EDITORIAL CAPABILITIES INDEX */}
      <section
        id="capabilities"
        className="w-full bg-white dark:bg-[#060B15] border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-start">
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
          </div>
        </div>
      </section>

      {/* ACT IV — FULL-BLEED EDITORIAL DIPTYCH & SPECIALIST LABS */}
      <section
        id="libraries"
        className="w-full band-alabaster border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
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
          </div>

          {/* Full-Width Balanced 2-Photo Editorial Diptych */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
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
          </div>

          {/* Open Full-Width Hairline Lab Ledger */}
          <div className="divide-y divide-slate-200/90 dark:divide-slate-800 border-y border-slate-200/90 dark:border-slate-800">
            {[
              {
                num: '01',
                icon: <Compass className="w-6 h-6 text-blue-700 dark:text-blue-400" />,
                title: pickDialect(dialect, 'مختبر الهندسة المستوية CAD', 'معمل الهندسة المستوية', 'Plane Geometry CAD Lab'),
                meta: `${GEOMETRY_PRESETS.length}+ ${pickDialect(dialect, 'قالباً جاهزاً', 'شكل جاهز', 'Presets')}`,
                desc: pickDialect(dialect, 'مثلثات ودوائر ومماسات وتوازي وإحداثيات مع سحب حر للنصوص والأطوال وتسمية عربية وإنجليزية.', 'مثلثات ودوائر ومماسات وتوازي وإحداثيات وتحريك حر للحروف والأطوال.', 'Triangles, circles, tangents, parallels, and coordinate planes with live drag editing.'),
              },
              {
                num: '02',
                icon: <Cpu className="w-6 h-6 text-amber-700 dark:text-amber-400" />,
                title: pickDialect(dialect, 'مختبر الفيزياء والدوائر والبصريات', 'معمل الفيزياء والدوائر', 'Physics, Circuits & Optics Lab'),
                meta: `${PHYSICS_PRESETS.length}+ ${pickDialect(dialect, 'مخططاً علمياً', 'مخطط جاهز', 'Schematics')}`,
                desc: pickDialect(dialect, 'دوائر IEC/IEEE، محلل لحظي للتيار والمقاومة المكافئة، قوى وبكرات وميكانيكا، وعدسات ومرايا ومنشور.', 'دوائر كهربائية ومحلل فوري للمقاومة والتيار وقوى وبكرات وعدسات ومرايا.', 'IEC/IEEE circuits, live nodal solver, force vectors, pulleys, and optical ray tracing.'),
              },
              {
                num: '03',
                icon: <FlaskConical className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />,
                title: pickDialect(dialect, 'مختبر الكيمياء العضوية والمعادلات', 'معمل الكيمياء والتفاعلات', 'Organic Chemistry & Reactions Lab'),
                meta: pickDialect(dialect, 'موازن معادلات + كتلة مولية', 'موازن معادلات وحساب مولات', 'Balancer + Molar Mass'),
                desc: pickDialect(dialect, 'حلقات البنزين والروابط التساهمية والأدوات المخبرية والخلايا الجلفانية مع موازنة تلقائية للمعادلات.', 'حلقات بنزين وروابط وأدوات معمل وخلايا جلفانية وموازنة تلقائية للمعادلات.', 'Benzene rings, skeletal bonds, lab glassware, galvanic cells, and stoichiometric balancing.'),
              },
              {
                num: '04',
                icon: <Calculator className="w-6 h-6 text-indigo-700 dark:text-indigo-400" />,
                title: pickDialect(dialect, 'مختبر الجبر الشامل', 'معمل الجبر الشامل', 'Complete Algebra Lab'),
                meta: pickDialect(dialect, 'من الابتدائي للجامعي', 'كل المراحل الدراسية', 'Primary to University'),
                desc: pickDialect(dialect, 'خط الأعداد، الدوال وكثيرات الحدود، المتباينات، الأعداد المركبة ومستوى أرجاند، والمصفوفات والمحددات.', 'خط الأعداد والدوال والمتباينات والأعداد المركبة ومستوى أرجاند والمصفوفات.', 'Number lines, polynomials, inequalities, Argand complex plane, and matrix solvers.'),
              },
            ].map((row) => (
              <div
                key={row.num}
                className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-white/75 dark:hover:bg-slate-900/40 px-2 transition-colors"
              >
                <div className="md:col-span-5 flex items-center gap-4">
                  <span className="font-mono text-sm font-semibold text-slate-400 tabular-nums shrink-0">{row.num}</span>
                  <div className="shrink-0">{row.icon}</div>
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug">{row.title}</h3>
                    <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">{row.meta}</div>
                  </div>
                </div>
                <p className="md:col-span-7 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{row.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="flex items-start gap-4">
              <Sliders className="w-6 h-6 text-teal-700 dark:text-teal-400 shrink-0 mt-1" />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, `مصمم القوالب الرسمية A4 (${ACADEMIC_PRESETS.length}+ فورمة)`, `مصمم ورق A4 (${ACADEMIC_PRESETS.length}+ فورمة)`, `Official A4 Designer (${ACADEMIC_PRESETS.length}+ Formats)`)}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickDialect(dialect, 'ترويسة الصفحة الأولى فقط، خانات رقم الجلوس، العلامة المائية، ورمز QR مع حفظ قوالبك الخاصة.', 'ترويسة أول صفحة بس، خانات رقم الجلوس، العلامة المائية، ورمز QR وحفظ قوالبك.', 'Page-1-only headers, seat boxes, custom watermarks, and QR seals.')}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <FileSpreadsheet className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0 mt-1" />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, 'الاستيراد الجماعي CSV وورق البابل شيت OMR', 'رفع الأسئلة من Excel وتصحيح البابل شيت', 'Bulk CSV Import & OMR Bubble Sheets')}
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickDialect(dialect, 'استورد عشرات الأسئلة دفعة واحدة مع ضبط افتراضي لتثبيت ترتيب الاختيارات، واطبع أوراق التظليل المطابقة لكل نموذج.', 'ارفع عشرات الأسئلة مرة واحدة مع تثبيت افتراضي للاختيارات، واطبع البابل شيت المطابق لكل نموذج.', 'Import dozens of items with safe default fixed choices and print matched OMR sheets.')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACT V — OPEN HORIZONTAL 4-STEP TIMELINE */}
      <section
        id="workflow"
        className="w-full bg-white dark:bg-[#060B15] border-b border-slate-200/80 dark:border-slate-800/80 py-16 sm:py-24"
      >
        <div className="page-band space-y-12">
          <div className="space-y-2.5 max-w-2xl">
            <div className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
              {pickDialect(dialect, 'مسار العمل المنهجي للمعلم', 'خطوات العمل داخل المنصة', '4-Step Educator Workflow')}
            </div>
            <h2
              className="font-display font-bold text-slate-950 dark:text-white"
              style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.65rem)' }}
            >
              {pickDialect(dialect, 'كيف تبدأ العمل في المنصة؟', 'بتبدأ شغلك إزاي في 4 خطوات؟', 'How Exam Store Works')}
            </h2>
          </div>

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
              <div key={step.num} className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#0B152A] dark:bg-blue-700 text-white font-mono text-sm font-bold flex items-center justify-center tabular-nums shrink-0">
                    {step.num}
                  </span>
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
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT VI — FULL-WIDTH INSTITUTIONAL PLANS & SCENARIOS */}
      <section id="pricing" className="w-full band-alabaster py-16 sm:py-24">
        <div className="page-band space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan, pIdx) => {
              const featured = pIdx === 1;
              return (
                <div
                  key={plan.id}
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
                </div>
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
