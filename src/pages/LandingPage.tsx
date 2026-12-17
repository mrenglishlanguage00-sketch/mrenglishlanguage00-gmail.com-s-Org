import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Compass,
  Cpu,
  Database,
  Edit3,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  Printer,
  QrCode,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  ZoomIn,
} from 'lucide-react';
import heroAtelierImg from '../assets/images/hero_exam_atelier_1796000918111.jpg';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { PlatformFooter } from '../components/PlatformFooter';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import { getUiCopy, pickDialect } from '../i18n/translations';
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
type HeroStageMode = 'atelier' | 'versions' | 'cad' | 'shield';
type CapabilitySpotlight = 'a4' | 'banks' | 'versions' | 'omr' | 'security';

export function LandingPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { language, dialect, plans, user } = useApp();
  const isAr = language === 'ar';
  const copy = getUiCopy(dialect);

  const [heroStage, setHeroStage] = useState<HeroStageMode>('atelier');
  const [sampleTab, setSampleTab] = useState<SampleDocTab>('form_a');
  const [sampleStyle, setSampleStyle] = useState<SampleTemplateStyle>('ministerial');
  const [specimenZoom, setSpecimenZoom] = useState<'90' | '100'>('100');
  const [activeCapability, setActiveCapability] = useState<CapabilitySpotlight>('a4');

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  // Specimen language switches cleanly to English LTR when 'international' archetype is selected
  const specimenLtr = sampleStyle === 'international';
  const specimenDir = specimenLtr ? 'ltr' : 'rtl';

  const frameClass =
    sampleStyle === 'ministerial'
      ? 'border-[3px] border-double border-slate-900 shadow-xl'
      : sampleStyle === 'stem'
      ? 'border-2 border-blue-900 shadow-xl'
      : 'border border-slate-800 shadow-xl';

  const headerBandClass =
    sampleStyle === 'ministerial'
      ? 'border-b-2 border-slate-900 pb-3'
      : sampleStyle === 'stem'
      ? 'border-b-2 border-blue-900 bg-blue-50/80 -mx-5 sm:-mx-7 -mt-5 sm:-mt-7 px-5 sm:px-7 pt-5 pb-3 mb-3'
      : 'border-b border-slate-800 pb-3';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 transition-colors duration-300 flex flex-col">
      {/* Calligraphic Bismillah Crown at the Head of the Platform */}
      <div
        dir="rtl"
        className="border-b border-slate-200/80 dark:border-slate-800/80 bg-gradient-to-b from-blue-50/75 via-white to-white dark:from-[#0B1325] dark:via-[#080E1B] dark:to-[#070B14] py-2.5 px-4"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-4">
          <span aria-hidden="true" className="hidden sm:block w-14 h-px bg-gradient-to-r from-transparent to-blue-700/40 dark:to-blue-400/40" />
          <p className="bismillah-calligraphy text-lg sm:text-xl font-bold text-slate-900 dark:text-blue-100 tracking-normal select-none">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <span aria-hidden="true" className="hidden sm:block w-14 h-px bg-gradient-to-l from-transparent to-blue-700/40 dark:to-blue-400/40" />
        </div>
      </div>

      {/* Strict 3-Zone Institutional Top Bar */}
      <header className="sticky top-0 z-30 bg-white/92 dark:bg-[#070B14]/92 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/image_23b4a220.png"
              alt="Exam Store"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-slate-200 dark:border-slate-700"
            />
            <span className="font-display text-base sm:text-lg whitespace-nowrap shrink-0">{copy.brand}</span>
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#specimen"
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'معاينة الورقة A4', 'شكل الورقة A4', 'A4 Specimen')}
            </a>
            <a
              href="#capabilities"
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'منظومة التقييم', 'منظومة الاختبارات', 'Assessment Suite')}
            </a>
            <a
              href="#libraries"
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'المكتبات التخصصية', 'استوديوهات الرسم', 'Studios & Libraries')}
            </a>
            <a
              href="#pricing"
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navPricing}
            </a>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navGuide}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate(user.role === 'admin' ? 'admin' : 'dashboard')}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                {copy.dashboard}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                {copy.login}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Clean Institutional Hero Stage */}
      <section id="top" className="bg-blueprint-grid border-b border-slate-200/90 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 pt-5 pb-18">
          {/* Unboxed Institutional Context Strip & Language / Theme Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-10 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                {pickDialect(
                  dialect,
                  'منصة التقييم والاختبارات المؤسسية',
                  'منصة صناعة وإدارة الامتحانات الرسمية',
                  'Institutional Assessment & Exam Engineering'
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {pickDialect(dialect, 'قياس طباعة A4 210×297 مم', 'مقاس طباعة A4 مظبوط', 'Exact A4 210×297mm Print')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {pickDialect(dialect, 'عربي RTL وإنجليزي LTR', 'دعم عربي وإنجليزي كامل', 'Bilingual Arabic RTL & English LTR')}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <DialectSwitcher />
              <ThemeToggleSwitch size="md" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Editorial Value Proposition */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-mono font-semibold tracking-wide text-blue-700 dark:text-blue-400">
                {pickDialect(
                  dialect,
                  'بنوك الأسئلة · تصميم الورقة الرسمية A4 · النماذج المتوازنة · التصحيح الآلي',
                  'بنوك الأسئلة · الورقة الرسمية A4 · تعدد النماذج · البابل شيت',
                  'Question Banks · Official A4 Authoring · Multi-Version Engine · OMR Grading'
                )}
              </div>

              <h1
                className="font-display font-bold text-slate-950 dark:text-white leading-[1.18] max-w-2xl"
                style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
              >
                {copy.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {copy.heroSubtitle}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-1" />
                  <span>
                    {pickDialect(
                      dialect,
                      'بنوك أسئلة مصنّفة بمستوى الفهم والتطبيق وتحويل فوري لامتحان',
                      'بنوك أسئلة مترتبة حسب الفهم والصعوبة وتحولها لامتحان بضغطة واحدة',
                      'Skill-tagged question banks with one-click exam conversion'
                    )}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-1" />
                  <span>
                    {pickDialect(
                      dialect,
                      'استوديوهات رسم الجبر والهندسة والفيزياء والكيمياء من الصفر',
                      'استوديوهات رسم جاهزة وحرة للجبر والهندسة والفيزياء والكيمياء',
                      'From-scratch Algebra, Geometry, Physics & Chemistry studios'
                    )}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-1" />
                  <span>
                    {pickDialect(
                      dialect,
                      'توليد حتى 20 نموذجاً متكافئاً مع كسر تكرار الحروف',
                      'اعمل لحد 20 نموذج مختلفين وموزونين ومن غير تكرار لنفس الحرف',
                      'Up to 20 balanced versions with anti-streak answer remapping'
                    )}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-1" />
                  <span>
                    {pickDialect(
                      dialect,
                      'أوراق التظليل (بابل شيت) والتصحيح الآلي السريع وختم الأمان',
                      'ورق البابل شيت والتصحيح الآلي السريع مع ختم حماية للامتحان',
                      'Matched bubble-sheet grading & signed paper QR seals'
                    )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'register')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{user ? copy.dashboard : copy.heroCtaPrimary}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
                <a
                  href="#specimen"
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-600 dark:hover:border-blue-500 rounded-xl shadow-2xs transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <span>{pickDialect(dialect, 'معاينة امتحان كامل A4', 'شوف شكل امتحان كامل A4', 'Inspect A4 Exam Sample')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="inline-flex items-center gap-2 px-3 py-3 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{copy.heroCtaSecondary}</span>
                </button>
              </div>
            </div>

            {/* Clean Light/Dark Adaptive Enterprise Preview Console */}
            <div className="lg:col-span-6">
              <div className="h-full rounded-2xl assessment-stage p-4 sm:p-5 flex flex-col justify-between gap-4">
                {/* Stage Switcher Tabs */}
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800">
                    {(
                      [
                        {
                          id: 'atelier',
                          ar: 'بيئة الإعداد',
                          eg: 'استوديو الورق',
                          en: 'Atelier',
                        },
                        {
                          id: 'versions',
                          ar: 'تعدد النماذج',
                          eg: 'تعدد النماذج',
                          en: 'Versions',
                        },
                        {
                          id: 'cad',
                          ar: 'استوديوهات CAD',
                          eg: 'الرسم الهندسي',
                          en: 'CAD Studio',
                        },
                        {
                          id: 'shield',
                          ar: 'درع الحماية',
                          eg: 'الأمان والختم',
                          en: 'Shield',
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHeroStage(tab.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          heroStage === tab.id
                            ? 'bg-blue-700 text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                        }`}
                      >
                        {pickDialect(dialect, tab.ar, tab.eg, tab.en)}
                      </button>
                    ))}
                  </div>
                  <span className="hidden sm:inline text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    A4 · 210×297 MM
                  </span>
                </div>

                {/* Stage Viewport Body */}
                <div className="flex-1 min-h-[265px] flex flex-col justify-between">
                  {heroStage === 'atelier' && (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-64 sm:h-68">
                      <img
                        src={heroAtelierImg}
                        alt={pickDialect(
                          dialect,
                          'أوراق امتحانات رسمية مطبوعة بدقة A4 على مكتب أكاديمي',
                          'ورق امتحانات رسمية مطبوع بدقة A4',
                          'Printed A4 examination booklets arranged on an academic desk'
                        )}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                      <div className="absolute bottom-4 inset-x-4 flex items-end justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-mono text-blue-300">
                            {isAr ? 'مطبوعة جاهزة · PDF A4 + Word DOCX' : 'PRINT-READY · PDF A4 + DOCX'}
                          </div>
                          <div className="text-sm sm:text-base font-bold mt-0.5 text-white">
                            {pickDialect(
                              dialect,
                              'ترويسة الصفحة الأولى فقط، وتوقيعات الاعتماد في الورقة الأخيرة فقط',
                              'ترويسة الامتحان في أول صفحة، والتوقيعات والتمنيات في آخر صفحة تلقائياً',
                              'Page-1 institutional headers and final-page signature blocks'
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {heroStage === 'versions' && (
                    <div className="grid grid-cols-2 gap-3 h-64 sm:h-68">
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between">
                        <div>
                          <div className="text-[11px] font-mono font-semibold text-blue-700 dark:text-blue-400">
                            FORM (A) · #48102
                          </div>
                          <div className="text-sm font-bold mt-1 text-slate-950 dark:text-white">
                            {isAr ? 'نموذج ( أ )' : 'Form (A)'}
                          </div>
                        </div>
                        <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex justify-between">
                            <span>{isAr ? 'س١: الدائرة الكهربية' : 'Q1: DC Circuit'}</span>
                            <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                              {isAr ? 'ب' : 'B'}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex justify-between">
                            <span>{isAr ? 'س٢: المثلث القائم' : 'Q2: Right Triangle'}</span>
                            <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                              {isAr ? 'ج' : 'C'}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex justify-between">
                            <span>{isAr ? 'س٣: حفظ الطاقة' : 'Q3: Energy Law'}</span>
                            <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                              {isAr ? 'صح' : 'T'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 flex flex-col justify-between">
                        <div>
                          <div className="text-[11px] font-mono font-semibold text-blue-700 dark:text-blue-300">
                            FORM (B) · #91744
                          </div>
                          <div className="text-sm font-bold mt-1 text-slate-950 dark:text-white">
                            {isAr ? 'نموذج ( ب ) المتوازن' : 'Form (B) Balanced'}
                          </div>
                        </div>
                        <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-blue-200/80 dark:border-slate-800 flex justify-between">
                            <span>{isAr ? 'س١: المثلث القائم' : 'Q1: Right Triangle'}</span>
                            <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                              {isAr ? 'ب' : 'B'}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-blue-200/80 dark:border-slate-800 flex justify-between">
                            <span>{isAr ? 'س٢: حفظ الطاقة' : 'Q2: Energy Law'}</span>
                            <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                              {isAr ? 'صح' : 'T'}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-blue-200/80 dark:border-slate-800 flex justify-between">
                            <span>{isAr ? 'س٣: الدائرة الكهربية' : 'Q3: DC Circuit'}</span>
                            <span className="font-mono font-bold text-blue-700 dark:text-blue-400">
                              {isAr ? 'د' : 'D'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {heroStage === 'cad' && (
                    <div className="grid grid-cols-2 gap-3 h-64 sm:h-68">
                      <div className="rounded-xl bg-white text-slate-900 p-3 flex flex-col justify-between border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between text-[11px] font-bold text-blue-800">
                          <span>{isAr ? 'الهندسة المستوية CAD' : 'Plane Geometry CAD'}</span>
                          <span className="font-mono tabular-nums">{GEOMETRY_PRESETS.length}+</span>
                        </div>
                        <svg viewBox="0 0 180 115" className="w-full h-36">
                          <circle cx="90" cy="64" r="32" fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
                          <polygon points="36,96 90,18 148,96" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="2" strokeLinejoin="round" />
                          <line x1="90" y1="18" x2="90" y2="96" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 2" />
                          <polyline points="90,86 100,86 100,96" fill="none" stroke="#0f172a" strokeWidth="1.3" />
                          <text x="90" y="13" fontSize="10" textAnchor="middle" fontWeight="700" fill="#0f172a">أ</text>
                          <text x="27" y="103" fontSize="10" fontWeight="700" fill="#0f172a">ب</text>
                          <text x="152" y="103" fontSize="10" fontWeight="700" fill="#0f172a">جـ</text>
                        </svg>
                        <div className="text-[11px] text-slate-600">
                          {isAr ? 'تحريك حر للأطوال والزوايا بالماوس واللمس' : 'Drag labels, angles & lengths live'}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white text-slate-900 p-3 flex flex-col justify-between border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between text-[11px] font-bold text-amber-800">
                          <span>{isAr ? 'الفيزياء والدوائر CAD' : 'Physics & Circuits CAD'}</span>
                          <span className="font-mono tabular-nums">{PHYSICS_PRESETS.length}+</span>
                        </div>
                        <svg viewBox="0 0 180 115" className="w-full h-36">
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
                        <div className="text-[11px] text-slate-600">
                          {isAr ? 'أسلاك ملونة · توصيل متسلسل · عربي/EN' : 'Multi-color wires · Chain routing · Bilingual'}
                        </div>
                      </div>
                    </div>
                  )}

                  {heroStage === 'shield' && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 h-64 sm:h-68 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-bold text-sm">
                          <ShieldCheck className="w-5 h-5" />
                          <span>{isAr ? 'طبقات الحماية النشطة' : 'Active Multi-Layer Defense'}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">ZERO-TRUST</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span>{isAr ? 'عزل قواعد البيانات والملفات لكل معلم' : 'Strict per-educator data & media isolation'}</span>
                          <span className="font-mono font-bold text-teal-700 dark:text-teal-400">RLS</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span>{isAr ? 'رصد محاولات التلاعب وحظر الجهاز تلقائياً' : 'Automated intrusion detection & device ban'}</span>
                          <span className="font-mono font-bold text-red-600 dark:text-red-400">GUARD</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span>{isAr ? 'ختم أصالة غير قابل للتزوير على كل ورقة' : 'HMAC-SHA256 cryptographic paper QR seal'}</span>
                          <span className="font-mono font-bold text-blue-700 dark:text-blue-400">HMAC</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Crisp Stage Summary Metrics Strip */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-blue-700 dark:text-blue-400">
                      <span>FORMS</span>
                      <Shuffle className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-sm font-bold text-slate-950 dark:text-white tabular-nums">
                      {isAr ? 'حتى 20 نموذجاً' : 'Up to 20 Forms'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'مع كسر نمط الإجابات' : 'Anti-streak balanced'}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-teal-700 dark:text-teal-400">
                      <span>SEAL</span>
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-sm font-bold font-mono text-slate-950 dark:text-white">HMAC-256</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'ختم QR + حظر الاختراق' : 'QR seal + active shield'}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-amber-700 dark:text-amber-400">
                      <span>EXPORT</span>
                      <Printer className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-sm font-bold text-slate-950 dark:text-white">PDF + DOCX</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? '+ ورق تظليل OMR' : '+ Matched OMR sheets'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Institutional Specification Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                val: `${ACADEMIC_PRESETS.length}+`,
                ar: 'فورمة رسمية A4 جاهزة ومتنوعة',
                eg: 'فورمة رسمية A4 جاهزة ومتنوعة',
                en: 'Diverse Official A4 Formats',
                subAr: 'وزاري · جامعي · أزهري · STEM · دولي',
                subEn: 'Ministerial · University · STEM · Intl',
              },
              {
                val: '26+',
                ar: 'نوع سؤال ومعادلات KaTeX',
                eg: 'أكتر من 26 نوع سؤال ومعادلات',
                en: 'Question Types & KaTeX',
                subAr: 'اختياري · مقالي · توصيل · قطع فهم',
                subEn: 'MCQ · Essay · Matching · Passages',
              },
              {
                val: `${GEOMETRY_PRESETS.length + PHYSICS_PRESETS.length}+`,
                ar: 'قالباً هندسياً وفيزيائياً + رسم حر',
                eg: 'قوالب هندسية وفيزيائية + رسم من الصفر',
                en: 'CAD Presets + From-Scratch Draw',
                subAr: 'تحرير حر بالماوس واللمس للأشكال والنصوص',
                subEn: 'Live mouse/touch vector & text editing',
              },
              {
                val: '4 SIZES',
                ar: 'تحكم دقيق بحجم صور السؤال والاختيارات',
                eg: '4 مقاسات مظبوطة لصور السؤال والاختيارات',
                en: '4-Tier Precision Media Sizing',
                subAr: 'واضح · متوسط · مصغر · مصغر جداً',
                subEn: 'Full · Medium · Small · Micro thumbnail',
              },
            ].map((stat) => (
              <div
                key={stat.val}
                className="p-5 rounded-2xl surface-card space-y-1.5 hover:border-blue-500/70 transition-colors"
              >
                <div className="text-2xl font-bold font-mono tracking-tight text-blue-700 dark:text-blue-400 tabular-nums">
                  {stat.val}
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                  {pickDialect(dialect, stat.ar, stat.eg, stat.en)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr ? stat.subAr : stat.subEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Progressive Expansive Stage 1: Interactive Official A4 Exam Specimen Workbench */}
      <section id="specimen" className="bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="text-xs font-mono font-semibold tracking-wider text-blue-700 dark:text-blue-400">
                {pickDialect(
                  dialect,
                  'طاولة المعاينة التفاعلية للورقة الرسمية A4',
                  'معاينة تفاعلية حية لورقة الامتحان A4',
                  'Interactive Official A4 Specimen Workbench'
                )}
              </div>
              <h2
                className="font-display text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'عينة تفاعلية لامتحان رسمي متكامل بجميع نماذجه ومفاتيح إجابته',
                  'جرب بنفسك شكل الامتحان الرسمي والنماذج ومفتاح الإجابة والبابل شيت',
                  'Complete Official A4 Exam Specimen — Multi-Form & Answer Keys'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {pickDialect(
                  dialect,
                  'بدّل بين القالب الرسمي والنماذج المختلفة (نموذج أ، نموذج ب، مفاتيح الإجابة، وورقة التظليل OMR) لترى كيف تتغيّر أرقام الأسئلة وترتيب الاختيارات تلقائياً مع الحفاظ على الدوائر الكهربائية والأشكال الهندسية.',
                  'بدّل بين القالب الرسمي والنماذج المختلفة وشوف إزاي الأسئلة والاختيارات بتترتب من جديد مع الحفاظ على كل الرسومات والمعادلات.',
                  'Switch live between official templates, Form A, Form B, synchronized Answer Keys, and the matched OMR Bubble Sheet to inspect exact A4 layout and automatic answer remapping.'
                )}
              </p>
            </div>

            {/* Template Archetype Switcher + Zoom */}
            <div className="flex flex-wrap items-center gap-3 self-start">
              <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: 'ministerial', ar: 'الوزاري المختوم', en: 'Ministerial Seal' },
                    { id: 'stem', ar: 'كراسة STEM', en: 'STEM Booklet' },
                    { id: 'international', ar: 'الدولي LTR', en: 'International LTR' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSampleStyle(st.id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      sampleStyle === st.id
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? st.ar : st.en}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSpecimenZoom((z) => (z === '100' ? '90' : '100'))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <ZoomIn className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span className="font-mono tabular-nums">{specimenZoom}%</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Document Switcher + Architectural Highlights */}
            <div className="lg:col-span-4 space-y-5">
              <div className="p-5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {pickDialect(dialect, 'اختر مستند الحزمة للمعاينة:', 'اختار المستند اللي عايز تعاينه:', 'Inspect Package Document:')}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      {
                        id: 'form_a',
                        ar: 'نموذج (أ) — ورقة الأسئلة الرسمية',
                        en: 'Form (A) — Official Question Booklet',
                        subAr: 'الترتيب الأساسي مع الرسومات الفيزيائية والهندسية',
                        subEn: 'Base sequence with Physics & Geometry figures',
                      },
                      {
                        id: 'form_b',
                        ar: 'نموذج (ب) — المعاد ترتيبه تلقائياً',
                        en: 'Form (B) — Balanced Shuffled Form',
                        subAr: 'تبديل ذكي للأسئلة والاختيارات وكسر نمط الحروف',
                        subEn: 'Smart question & choice shuffle + anti-streak guard',
                      },
                      {
                        id: 'key_a',
                        ar: 'مفتاح إجابة نموذج (أ)',
                        en: 'Form (A) Official Answer Key',
                        subAr: 'جدول الحروف المعتمدة + معيار تصحيح المقالي',
                        subEn: 'Synced answer table + essay grading rubric',
                      },
                      {
                        id: 'key_b',
                        ar: 'مفتاح إجابة نموذج (ب)',
                        en: 'Form (B) Official Answer Key',
                        subAr: 'تحديث آلي لرموز الإجابات بعد الخلط المتكافئ',
                        subEn: 'Auto-remapped answer letters matching Form B',
                      },
                      {
                        id: 'omr',
                        ar: 'ورقة التظليل الآلي (البابل شيت)',
                        en: 'Matched OMR Bubble Sheet',
                        subAr: 'دوائر تظليل + مربعات رقم الجلوس وعلامات المسح',
                        subEn: 'Candidate seat grid + alignment fiducials',
                      },
                    ] as const
                  ).map((tab) => {
                    const active = sampleTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSampleTab(tab.id)}
                        className={`text-start p-3.5 rounded-xl border transition-all ${
                          active
                            ? 'bg-blue-700 border-blue-700 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-500'
                        }`}
                      >
                        <div className={`text-xs font-bold ${active ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                          {isAr ? tab.ar : tab.en}
                        </div>
                        <div className={`text-[11px] mt-0.5 ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                          {isAr ? tab.subAr : tab.subEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                <div className="font-bold text-sm text-slate-950 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <span>{isAr ? 'مزايا القالب الذكي في العينة:' : 'Smart Paper Architecture Highlights:'}</span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? 'ترويسة الصفحة الأولى تظهر في الورقة الأولى فقط، والتوقيعات والتمنيات في الورقة الأخيرة فقط.'
                      : 'Top institutional header appears on Page 1 only; signatures & wishes appear on the final page only.'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? 'رسومات الفيزياء والهندسة تُدرج بدقة فيكتور فائقة الوضوح وتنتقل مع سؤالها في كل نموذج.'
                      : 'Vector Physics & Geometry figures stay locked with their questions across every generated version.'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>
                    {isAr
                      ? 'دعم أوضاع الطباعة: كراسة إجابة خارجية أو أسئلة بأسطر إجابة مدمجة.'
                      : 'Supports both External Answer Sheet and Integrated Lined Booklet printing modes.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Drafting Board Staging the Crisp White A4 Paper */}
            <div className="lg:col-span-8">
              <div className="rounded-2xl bg-drafting-board p-4 sm:p-8 border border-slate-800 shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pb-3 mb-5 border-b border-slate-800/80">
                  <span>A4 DRAFTING VIEWPORT · 210 × 297 MM</span>
                  <span className="text-blue-400">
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

                <div
                  dir={specimenDir}
                  style={specimenZoom === '90' ? { transform: 'scale(0.92)', transformOrigin: 'top center' } : undefined}
                  className={`bg-white text-slate-900 p-5 sm:p-7 rounded-sm space-y-4 text-xs sm:text-[13px] leading-relaxed transition-transform duration-200 ${frameClass}`}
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

                  {/* Body Content per Active Tab */}
                  {(sampleTab === 'form_a' || sampleTab === 'form_b') && (
                    <div className="space-y-4">
                      {/* Section I */}
                      <div className="bg-slate-100 border-y border-slate-800 px-3 py-1 font-bold text-xs flex items-center justify-between">
                        <span>
                          {specimenLtr
                            ? 'Section I: Objective Questions (Physics & Geometry)'
                            : 'القسم الأول: الأسئلة الموضوعية (الفيزياء والهندسة المستوية)'}
                        </span>
                        <span className="tabular-nums font-mono">
                          {specimenLtr ? '[14 Marks]' : '[14 درجة]'}
                        </span>
                      </div>

                      {(sampleTab === 'form_a' ? ['physics', 'geometry', 'tf'] : ['geometry', 'tf', 'physics']).map(
                        (itemKey, qIdx) => {
                          const qNum = qIdx + 1;

                          if (itemKey === 'physics') {
                            const opts =
                              sampleTab === 'form_a'
                                ? [
                                    { l: specimenLtr ? 'A' : 'أ', v: '1.5 A' },
                                    { l: specimenLtr ? 'B' : 'ب', v: '2.0 A' },
                                    { l: specimenLtr ? 'C' : 'ج', v: '3.0 A' },
                                    { l: specimenLtr ? 'D' : 'د', v: '6.0 A' },
                                  ]
                                : [
                                    { l: specimenLtr ? 'A' : 'أ', v: '3.0 A' },
                                    { l: specimenLtr ? 'B' : 'ب', v: '1.5 A' },
                                    { l: specimenLtr ? 'C' : 'ج', v: '6.0 A' },
                                    { l: specimenLtr ? 'D' : 'د', v: '2.0 A' },
                                  ];

                            return (
                              <div key="physics" className="grid grid-cols-12 gap-3 items-center pb-3 border-b border-slate-200">
                                <div className="col-span-7 sm:col-span-8 space-y-2">
                                  <p className="font-bold text-slate-950">
                                    {specimenLtr
                                      ? `Q${qNum}. In the DC circuit shown (EMF = 12 V, R = 6 Ω), what is the ammeter reading (I)? [5 pts]`
                                      : `س${qNum}: في الدائرة الكهربائية المقابلة (ق.د.ك = 12 فولت، م = 6 أوم)، ما قراءة الأميتر (I)؟ [5 درجات]`}
                                  </p>
                                  <div className="grid grid-cols-2 gap-1.5 text-[12px] text-slate-800">
                                    {opts.map((o) => (
                                      <div key={o.l} className="font-medium tabular-nums">
                                        ({o.l}) {o.v}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div className="col-span-5 sm:col-span-4 border border-slate-300 rounded p-1.5 bg-white">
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

                          if (itemKey === 'geometry') {
                            const opts =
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
                                  ];

                            return (
                              <div key="geometry" className="grid grid-cols-12 gap-3 items-center pb-3 border-b border-slate-200">
                                <div className="col-span-7 sm:col-span-8 space-y-2">
                                  <p className="font-bold text-slate-950">
                                    {specimenLtr
                                      ? `Q${qNum}. In right triangle ABC (∠B = 90°, ∠A = 30°), find the measure of ∠C: [5 pts]`
                                      : `س${qNum}: في المثلث القائم الزاوية أ ب جـ (قياس زاوية ب = 90°، زاوية أ = 30°)، أوجد قياس زاوية جـ: [5 درجات]`}
                                  </p>
                                  <div className="grid grid-cols-2 gap-1.5 text-[12px] text-slate-800">
                                    {opts.map((o) => (
                                      <div key={o.l} className="font-medium tabular-nums">
                                        ({o.l}) {o.v}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div className="col-span-5 sm:col-span-4 border border-slate-300 rounded p-1.5 bg-white">
                                  <svg viewBox="0 0 210 120" className="w-full h-24" aria-label="Right Triangle Geometry Diagram">
                                    <polygon points="38,98 38,24 176,98" fill="#eff6ff" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
                                    <polyline points="38,84 52,84 52,98" fill="none" stroke="#1d4ed8" strokeWidth="1.8" />
                                    <text x="32" y="18" fontSize="11" fontWeight="700" fill="#0f172a">{specimenLtr ? 'A' : 'أ'}</text>
                                    <text x="27" y="106" fontSize="11" fontWeight="700" fill="#0f172a">{specimenLtr ? 'B' : 'ب'}</text>
                                    <text x="182" y="104" fontSize="11" fontWeight="700" fill="#0f172a">{specimenLtr ? 'C' : 'جـ'}</text>
                                    <text x="53" y="45" fontSize="10" fontWeight="700" fill="#1d4ed8">30°</text>
                                    <text x="148" y="92" fontSize="10" fontWeight="700" fill="#b45309">?</text>
                                  </svg>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div key="tf" className="pb-2 border-b border-slate-200 space-y-1">
                              <p className="font-bold text-slate-950">
                                {specimenLtr
                                  ? `Q${qNum}. Mechanical energy of an isolated system remains conserved in the absence of friction. [4 pts]`
                                  : `س${qNum}: تبقى الطاقة الميكانيكية للنظام المعزول محفوظة عند انعدام قوى الاحتكاك. [4 درجات]`}
                              </p>
                              <div className="text-[12px] text-slate-700 font-medium">
                                {specimenLtr ? '(   ) True       (   ) False' : '(   ) صح       (   ) خطأ'}
                              </div>
                            </div>
                          );
                        }
                      )}

                      {/* Section II: Essay Question */}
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
                            ? 'Q4. State Ohm’s Law mathematically and explain what happens to current if resistance doubles at constant voltage.'
                            : 'س4: اكتب الصيغة الرياضية لقانون أوم، ووضّح ماذا يحدث لشدة التيار الكهربائي عند مضاعفة المقاومة مع ثبوت فرق الجهد.'}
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
                            <th className="border border-slate-800 p-2 text-start">{specimenLtr ? 'Topic' : 'الموضوع'}</th>
                            <th className="border border-slate-800 p-2 text-center">{specimenLtr ? 'Correct Key' : 'الإجابة الصحيحة'}</th>
                            <th className="border border-slate-800 p-2 text-center">{specimenLtr ? 'Marks' : 'الدرجة'}</th>
                          </tr>
                        </thead>
                        <tbody className="tabular-nums">
                          {(sampleTab === 'key_a'
                            ? [
                                {
                                  q: specimenLtr ? 'Q1' : 'س1',
                                  topic: specimenLtr ? 'DC Circuit (Ammeter)' : 'الدائرة الكهربائية (قراءة الأميتر)',
                                  ans: specimenLtr ? '(B) 2.0 A' : '(ب) 2.0 A',
                                  pts: '5',
                                },
                                {
                                  q: specimenLtr ? 'Q2' : 'س2',
                                  topic: specimenLtr ? 'Right Triangle Angle C' : 'المثلث القائم — زاوية جـ',
                                  ans: specimenLtr ? '(C) 60°' : '(ج) 60°',
                                  pts: '5',
                                },
                                {
                                  q: specimenLtr ? 'Q3' : 'س3',
                                  topic: specimenLtr ? 'Mechanical Energy Conservation' : 'حفظ الطاقة الميكانيكية',
                                  ans: specimenLtr ? 'True (✓)' : 'صح (✓)',
                                  pts: '4',
                                },
                              ]
                            : [
                                {
                                  q: specimenLtr ? 'Q1' : 'س1',
                                  topic: specimenLtr ? 'Right Triangle Angle C' : 'المثلث القائم — زاوية جـ',
                                  ans: specimenLtr ? '(B) 60°' : '(ب) 60°',
                                  pts: '5',
                                },
                                {
                                  q: specimenLtr ? 'Q2' : 'س2',
                                  topic: specimenLtr ? 'Mechanical Energy Conservation' : 'حفظ الطاقة الميكانيكية',
                                  ans: specimenLtr ? 'True (✓)' : 'صح (✓)',
                                  pts: '4',
                                },
                                {
                                  q: specimenLtr ? 'Q3' : 'س3',
                                  topic: specimenLtr ? 'DC Circuit (Ammeter)' : 'الدائرة الكهربائية (قراءة الأميتر)',
                                  ans: specimenLtr ? '(D) 2.0 A' : '(د) 2.0 A',
                                  pts: '5',
                                },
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
                          {specimenLtr ? 'Q4 Model Answer & Rubric [6 pts]:' : 'الإجابة النموذجية للسؤال الرابع ومعيار التصحيح [6 درجات]:'}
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
                    <div className="space-y-4 py-1 relative">
                      <div className="flex items-center justify-between text-[11px] font-bold border border-slate-800 px-3 py-2 bg-slate-50">
                        <span>
                          {specimenLtr ? 'Shade the matching circle completely with dark ink' : 'ظلّل الدائرة المناسبة بالكامل بالقلم الأزرق أو الأسود'}
                        </span>
                        <span className="font-mono">OMR-A4-PRO</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          { q: specimenLtr ? 'Q1' : 'س1', type: 'mcq', filledIdx: 1 },
                          { q: specimenLtr ? 'Q2' : 'س2', type: 'mcq', filledIdx: 2 },
                          { q: specimenLtr ? 'Q3' : 'س3', type: 'tf', filledIdx: 0 },
                        ].map((row) => (
                          <div
                            key={row.q}
                            className="flex items-center justify-between border border-slate-400 rounded px-3 py-2 bg-white"
                          >
                            <span className="font-bold text-xs">{row.q}</span>
                            <div className="flex items-center gap-2">
                              {(row.type === 'tf'
                                ? specimenLtr
                                  ? ['T', 'F']
                                  : ['ص', 'خ']
                                : specimenLtr
                                ? ['A', 'B', 'C', 'D']
                                : ['أ', 'ب', 'ج', 'د']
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

      {/* Progressive Expansive Stage 2: Interactive Assessment Platform Spotlight */}
      <section id="capabilities" className="bg-blueprint-dots border-b border-slate-200/80 dark:border-slate-800/80 py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="text-xs font-mono font-semibold tracking-wider text-blue-700 dark:text-blue-400">
                {pickDialect(
                  dialect,
                  'البنية الهندسية المتكاملة لمنصة التقييم',
                  'قدرات متكاملة تغنيك عن الوورد وأدوات التنسيق اليدوي',
                  'End-to-End Assessment Architecture'
                )}
              </div>
              <h2
                className="font-display text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'بيئة مؤسسية ذكية لكل مراحل إعداد وتوزيع وتصحيح الامتحانات',
                  'منصة متطورة لكل خطوة من أول بنك الأسئلة لحد طباعة النماذج والتصحيح',
                  'Purpose-Built Assessment Suite From Authoring to Grading'
                )}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'register')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap self-start shrink-0"
            >
              <span>{pickDialect(dialect, 'جرّب مساحة العمل الآن', 'ابدأ دلوقتي مجاناً', 'Launch Workspace')}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Expandable Capability Selector + Large Visual Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 space-y-2.5">
              {(
                [
                  {
                    id: 'a4' as const,
                    icon: FileText,
                    arT: `${ACADEMIC_PRESETS.length}+ فورمة رسمية A4 وتخطيط تكيّفي`,
                    egT: `${ACADEMIC_PRESETS.length}+ شكل رسمي A4 جاهز للطباعة`,
                    enT: `${ACADEMIC_PRESETS.length}+ Official A4 Form Archetypes`,
                    arD: 'تحكم كامل بمربعات الترويسة، الشعار، رقم الجلوس، ونظامي التصحيح المدمج أو الكراسة الخارجية.',
                    egD: 'ترويسة مرنة بمربعات مستقلة، شعار المؤسسة، ونظام التصحيح في نفس الورقة أو كراسة منفصلة.',
                    enD: 'Modular header boxes, candidate seat grids, and In-Paper or External Booklet grading modes.',
                  },
                  {
                    id: 'banks' as const,
                    icon: Database,
                    arT: 'بنوك الأسئلة المعزولة والصور بـ 4 مقاسات',
                    egT: 'بنك أسئلة خاص وصور بـ 4 مقاسات',
                    enT: 'Isolated Question Banks & 4 Media Tiers',
                    arD: 'تنظيم الأسئلة حسب المادة ومستوى بلوم والصعوبة مع استكمال الدرجات الناقصة تلقائياً.',
                    egD: 'رتّب أسئلتك حسب المادة والصعوبة وحوّل البنك لامتحان كامل أو كمّل درجاته بضغطة.',
                    enD: 'Tag items by Bloom & difficulty, attach 4-size visuals per option, and auto-fill missing marks.',
                  },
                  {
                    id: 'versions' as const,
                    icon: Shuffle,
                    arT: 'توليد النماذج المتكافئة وكسر تكرار الإجابات',
                    egT: 'نماذج متعددة متوازنة من غير تكرار الحروف',
                    enT: 'Anti-Streak Multi-Version Generation',
                    arD: 'تبديل ذكي حسب نوع الامتحان (اختياري أو مقالي) مع ضمان تساوي الدرجة الكلية والصعوبة.',
                    egD: 'بتفهم لو الامتحان مقالي فتخفي اختيارات الخلط غير المناسبة، وتمنع تكرار الحرف الصحيح 3 مرات.',
                    enD: 'Context-aware shuffling adapts to essay vs objective exams and prevents 3-in-a-row answer streaks.',
                  },
                  {
                    id: 'omr' as const,
                    icon: CheckSquare,
                    arT: 'أوراق البابل شيت والتصحيح الآلي السريع',
                    egT: 'بابل شيت وتصحيح سريع بالكيبورد أو الكاميرا',
                    enT: 'OMR Bubble Sheets & Rapid Auto-Grader',
                    arD: 'تصدير أوراق التظليل لكل نموذج وتصحيح الاختياري بالكيبورد أو مسح الصورة وتحليل الأخطاء.',
                    egD: 'اطبع ورق التظليل مع النماذج وصحح الاختياري في ثواني بالكيبورد أو بصورة الورقة.',
                    enD: 'Print matched bubble sheets per form and score objective items via keyboard or photo scan.',
                  },
                  {
                    id: 'security' as const,
                    icon: ShieldCheck,
                    arT: 'درع الحماية النشط وختم الأصالة HMAC QR',
                    egT: 'حماية شاملة وختم QR ضد التزوير',
                    enT: 'Active Intrusion Shield & HMAC QR Seal',
                    arD: 'قفل مجلدات الامتحان، عزل قواعد البيانات لكل معلم، وفحص أصالة كل ورقة من لوحة الاعتماد.',
                    egD: 'اقفل المجلد بعد المراجعة وامنع التعديل، وكل ورقة عليها رمز QR مشفر للتأكد من صحتها.',
                    enD: 'Lock finalized exams, isolate educator workspaces with RLS, and verify paper seals via QR.',
                  },
                ]
              ).map((item) => {
                const Icon = item.icon;
                const active = activeCapability === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveCapability(item.id)}
                    className={`w-full text-start p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                      active
                        ? 'bg-gradient-to-br from-blue-800 via-blue-900 to-slate-900 text-white border-blue-700 shadow-md'
                        : 'surface-card hover:border-blue-500/60'
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        active
                          ? 'bg-white/15 text-blue-200'
                          : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className={`text-sm font-bold ${active ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
                        {pickDialect(dialect, item.arT, item.egT, item.enT)}
                      </div>
                      <p className={`text-xs leading-relaxed ${active ? 'text-blue-100/90' : 'text-slate-600 dark:text-slate-400'}`}>
                        {pickDialect(dialect, item.arD, item.egD, item.enD)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Expanded Interactive Showcase Panel */}
            <div className="lg:col-span-7">
              <div className="h-full rounded-2xl assessment-stage p-6 sm:p-8 flex flex-col justify-between gap-6">
                {activeCapability === 'a4' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                        OFFICIAL A4 LAYOUT ENGINE
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                        {pickDialect(
                          dialect,
                          'ترتيب آلي للصفحات دون قصور أو تداخل في الطباعة',
                          'توزيع تلقائي مظبوط للأسئلة على صفحات A4 من غير ما تنسيق يبوظ',
                          'Precision A4 Pagination Without Manual Spacing'
                        )}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pickDialect(
                          dialect,
                          'يحسب المحرك الارتفاع الفعلي للترويسة، بيانات الطالب، الصور، المعادلات، وأسطر الإجابة بالمليمتر قبل الطباعة.',
                          'النظام بيحسب طول كل سؤال وصورة ومعادلة بالمليمتر ويوزعهم على ورق A4 صح في كل نموذج.',
                          'Measures headers, stems, visuals, KaTeX equations, and answer lines in millimeters before pagination.'
                        )}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      {[
                        {
                          title: pickDialect(dialect, 'ترويسة الصفحة 1 فقط', 'الترويسة في أول صفحة بس', 'Page-1 Only Header'),
                          desc: pickDialect(dialect, 'توفير مساحة الطباعة في باقي الأوراق', 'بيوفر مساحة للأسئلة في باقي الورق', 'Saves space across continuation pages'),
                        },
                        {
                          title: pickDialect(dialect, 'أنظمة الإطارات الرسمية', '8 إطارات رسمية للورقة', '8 Official Paper Borders'),
                          desc: pickDialect(dialect, 'مزدوج، وزاري مزخرف، أكاديمي، حديث', 'كلاسيكي، وزاري، حديث، وبدون إطار', 'Double, Ministerial, Academic, Modern'),
                        },
                        {
                          title: pickDialect(dialect, 'تصدير PDF + DOCX', 'حفظ PDF و Word مفتوح', 'PDF + Editable DOCX'),
                          desc: pickDialect(dialect, 'جودة طباعة حقيقية 210×297 مم', 'جاهز للطباعة أو التعديل الفوري', 'True 210×297mm print & Word export'),
                        },
                      ].map((card) => (
                        <div key={card.title} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-1">
                          <div className="font-bold text-slate-950 dark:text-white">{card.title}</div>
                          <div className="text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {activeCapability === 'banks' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                        QUESTION BANK ARCHITECTURE
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                        {pickDialect(
                          dialect,
                          'بنوك أسئلة مستقلة لكل مادة ومستوى دراسي',
                          'بنك أسئلة منظم لكل مادة وسنة دراسية',
                          'Structured Educator Question Banks'
                        )}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pickDialect(
                          dialect,
                          'احفظ آلاف الأسئلة مصنّفة بمستوى بلوم والصعوبة والوسوم، وحوّل أي بنك أو مجموعة أسئلة مختارة إلى مجلد امتحان في ثوانٍ.',
                          'اجمع أسئلتك في بنوك حسب المنهج والصعوبة، وارفع صور للأسئلة أو الاختيارات بـ 4 مقاسات وحولهم لامتحان فوراً.',
                          'Categorize items by Bloom taxonomy, difficulty, and tags, then convert any bank or subset into a printable exam.'
                        )}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                      {[
                        { tag: '26+', label: pickDialect(dialect, 'نمط سؤال', 'نوع سؤال', 'Question Types') },
                        { tag: '6', label: pickDialect(dialect, 'مستويات بلوم', 'مستويات بلوم', 'Bloom Levels') },
                        { tag: '4', label: pickDialect(dialect, 'مقاسات صور', 'أحجام للصور', 'Image Sizes') },
                        { tag: 'CSV', label: pickDialect(dialect, 'استيراد Excel', 'رفع ملف إكسيل', 'Excel Import') },
                      ].map((m) => (
                        <div key={m.tag} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="font-mono text-xl font-bold text-blue-700 dark:text-blue-400">{m.tag}</div>
                          <div className="font-semibold text-slate-900 dark:text-white mt-1">{m.label}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {activeCapability === 'versions' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                        DETERMINISTIC SEED ENGINE
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                        {pickDialect(
                          dialect,
                          'خوارزميات ذكية توازن النماذج وتكسر الأنماط المتوقعة',
                          'خوارزمية ذكية بتعمل نماذج متكافئة وتمنع تكرار الإجابات',
                          'Constrained Shuffle & Anti-Streak Balancing'
                        )}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pickDialect(
                          dialect,
                          'تحافظ على تماسك قطع الفهم وأسئلتها الفرعية وتعيد ربط مفتاح الإجابة لكل نموذج مع كسر أي تسلسل متكرر (مثل أ-أ-أ).',
                          'بتحافظ على قطع الفهم وأسئلتها مع بعض، وتحدّث مفتاح التصحيح تلقائي وتمنع تكرار نفس الحرف 3 مرات ورا بعض.',
                          'Keeps reading passages locked with their sub-questions, remaps answer keys, and prevents 3 consecutive identical letters.'
                        )}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="font-mono font-bold text-blue-700 dark:text-blue-400">Mulberry32 + FNV-1a</div>
                        <div className="text-slate-700 dark:text-slate-300">
                          {pickDialect(dialect, 'بذرة رقمية فريدة لكل نموذج قابلة للتحقق عبر QR', 'كود بذرة خاص بكل نموذج بيتحفظ في رمز QR', 'Deterministic unique seed encoded into paper QR seal')}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <div className="font-mono font-bold text-teal-700 dark:text-teal-400">Anti-Streak Guard</div>
                        <div className="text-slate-700 dark:text-slate-300">
                          {pickDialect(dialect, 'فحص تسلسل الحروف الصحيحة وإعادة موازنتها آلياً', 'كسر تلقائي لتتابع نفس حرف الإجابة أكتر من مرتين', 'Automatic streak breaking across objective answer sequences')}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activeCapability === 'omr' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                        OPTICAL MARK & FAST GRADING
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                        {pickDialect(
                          dialect,
                          'ورقة تظليل مرافقة لكل نموذج وتصحيح فوري مع تحليل الأخطاء',
                          'بابل شيت متطابق مع كل نموذج وتصحيح بالكيبورد أو صورة الورقة',
                          'Matched Bubble Sheets & Fast Objective Grading'
                        )}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pickDialect(
                          dialect,
                          'تُصحح الأسئلة الموضوعية آلياً وفق مفتاح كل نموذج، بينما تبقى الأسئلة المقالية للتقييم البشري الدقيق مع كشوف Excel.',
                          'الأسئلة الاختيارية وصح وغلط تتصحح فوراً حسب نموذج الطالب، والمقالي يتصحح يدوياً بدقة مع تصدير الكشوف.',
                          'Objective items grade instantaneously per version key while essays remain strictly under educator review.'
                        )}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      {[
                        pickDialect(dialect, 'ربط مباشر مع كل نموذج (أ/ب/ج/د)', 'مربوط بكل نموذج أوتوماتيك', 'Synced to every form key'),
                        pickDialect(dialect, 'تصحيح بالكيبورد أو رفع الصورة', 'تصحيح سريع بالكيبورد أو المسح', 'Keyboard tap & photo scan'),
                        pickDialect(dialect, 'تحليل نسبة النجاح وتصدير CSV', 'تقرير بالأسئلة الصعبة وتصدير Excel', 'Item analytics & CSV export'),
                      ].map((line) => (
                        <div key={line} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold text-slate-900 dark:text-slate-100">
                          {line}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {activeCapability === 'security' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-bold text-red-700 dark:text-red-400">
                        ZERO-TRUST EXAM ISOLATION
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                        {pickDialect(
                          dialect,
                          'حماية متعددة الطبقات لسرية الأسئلة واعتماد الأوراق الرسمية',
                          'حماية كاملة لأسئلتك وختم أصالة على كل ورقة امتحان',
                          'Multi-Layer Security Shield & Paper Authenticity Seal'
                        )}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {pickDialect(
                          dialect,
                          'عزل تام لحسابات المعلمين على مستوى قاعدة البيانات والتخزين، مع ربط الجلسات وبصمة الجهاز وحماية من التسريب.',
                          'حسابك وأسئلتك معزولين تماماً ومحدش يقدر يشوفهم، مع قفل مجلدات الامتحان بعد الاعتماد.',
                          'Strict database & storage isolation per educator, active session guarding, and one-click folder locking.'
                        )}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="font-bold text-teal-700 dark:text-teal-400">RLS ISOLATION</div>
                        <div className="font-sans text-slate-600 dark:text-slate-400 mt-1">
                          {isAr ? 'عزل بيانات كل معلم' : 'Per-educator isolation'}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="font-bold text-blue-700 dark:text-blue-400">HMAC-SHA256</div>
                        <div className="font-sans text-slate-600 dark:text-slate-400 mt-1">
                          {isAr ? 'ختم توثيق الأوراق' : 'Tamper-proof paper QR'}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="font-bold text-red-700 dark:text-red-400">DEVICE SHIELD</div>
                        <div className="font-sans text-slate-600 dark:text-slate-400 mt-1">
                          {isAr ? 'رصد وحظر الاختراق' : 'Active defense & audit'}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {pickDialect(
                      dialect,
                      'كل الأدوات مترابطة في بيئة عمل واحدة وسلسة',
                      'كل المميزات دي شغالة مع بعض بسلاسة في حساب واحد',
                      'All assessment engines operate seamlessly inside one unified workspace'
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('guide')}
                    className="font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>{pickDialect(dialect, 'استعرض الدليل الكامل', 'اقرأ شرح الأدوات بالكامل', 'Read Full Guide')}</span>
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Progressive Expansive Stage 3: Specialized Libraries & CAD Studios */}
      <section id="libraries" className="bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-2xl">
              <div className="text-xs font-mono font-semibold tracking-wider text-blue-700 dark:text-blue-400">
                {pickDialect(
                  dialect,
                  'متجر الاستوديوهات والمكتبات التخصصية',
                  'مكتبات واستوديوهات رسم وتصميم مدمجة',
                  'Specialized CAD & Publishing Libraries'
                )}
              </div>
              <h2
                className="font-display text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {pickDialect(
                  dialect,
                  'مكتبات هندسية وفيزيائية قابلة للتعديل الكامل والرسم السريع من الصفر',
                  'ارسم وعدّل الأشكال الهندسية والدوائر الفيزيائية والمعادلات بكل حرية',
                  'Modular Specialized Libraries & Rapid From-Scratch CAD'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                {pickDialect(
                  dialect,
                  'كل ما تنشئه داخل المنصة قابل للتعديل الحر — من القيم والأرقام والنصوص داخل الرسومات، إلى ألوان الأسلاك والأقواس، إلى كل مربع في ترويسة الورقة.',
                  'ثبّت من متجر المنصة المكتبات اللي تناسب مادتك فقط عشان تفضل مساحة شغلك خفيفة وسريعة.',
                  'Everything across our specialized libraries is 100% editable — labels, numeric values, node coordinates, wire colors, and every header cell.'
                )}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-xs font-semibold shrink-0">
              <Edit3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>{isAr ? 'تعديل مباشر وحر بنسبة 100%' : '100% Live Editable Elements'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Library 1: Plane Geometry CAD */}
            <div className="p-6 sm:p-7 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4 hover:border-blue-500/60 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-blue-700 text-white">
                    <Compass className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      {isAr ? 'مكتبة الهندسة المستوية CAD' : 'Plane Geometry CAD Studio'}
                    </h3>
                    <div className="text-xs font-mono text-blue-700 dark:text-blue-400 tabular-nums">
                      {isAr ? `${GEOMETRY_PRESETS.length} قالباً هندسياً + رسم حر من الصفر` : `${GEOMETRY_PRESETS.length} Presets + From-Scratch Draw`}
                    </div>
                  </div>
                </div>
                <div className="w-28 h-16 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1 shrink-0">
                  <svg viewBox="0 0 120 70" className="w-full h-full">
                    <circle cx="60" cy="35" r="24" fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
                    <polygon points="36,52 60,13 88,52" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.8" />
                    <line x1="60" y1="13" x2="60" y2="52" stroke="#0284c7" strokeWidth="1.3" strokeDasharray="2 2" />
                    <circle cx="60" cy="13" r="2.3" fill="#0f172a" />
                    <circle cx="36" cy="52" r="2.3" fill="#0f172a" />
                    <circle cx="88" cy="52" r="2.3" fill="#0f172a" />
                  </svg>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'تغطي المثلثات، الدوائر والمماسات، المتوازيات، الأشكال الرباعية، الزوايا، الإحداثيات، والتطابق والتشابه. اختر قالباً جاهزاً أو ارسم مضلعاً حراً ومحوراً إحداثياً بلمسة واحدة.'
                  : 'Covers triangles, circles, tangents, parallels, polygons, and coordinate planes. Pick a preset or draw from scratch in one click.'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                <div>· {isAr ? 'رسم مسار مضلع متصل بلمسات متتابعة' : 'Continuous polyline & polygon draw'}</div>
                <div>· {isAr ? 'سحب حر للنصوص بالماوس واللمس' : 'Drag labels freely with touch/mouse'}</div>
                <div>· {isAr ? 'محاذاة ذكية أفقية ورأسية وزوايا ١٥°' : 'Smart H/V & 15° snap alignment'}</div>
                <div>· {isAr ? 'مربعات نص حرة بإطار أو بدونه' : 'Framed or borderless text boxes'}</div>
              </div>
            </div>

            {/* Library 2: Physics & Circuits CAD */}
            <div className="p-6 sm:p-7 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4 hover:border-amber-500/60 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-amber-600 text-white">
                    <Cpu className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      {isAr ? 'استوديو الفيزياء والدوائر والميكانيكا' : 'Physics, Circuits & Mechanics Studio'}
                    </h3>
                    <div className="text-xs font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                      {isAr ? `${PHYSICS_PRESETS.length} مخططاً جاهزاً + تركيب سريع من الصفر` : `${PHYSICS_PRESETS.length} Schematics + Rapid Builder`}
                    </div>
                  </div>
                </div>
                <div className="w-28 h-16 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1 shrink-0">
                  <svg viewBox="0 0 120 70" className="w-full h-full">
                    <rect x="18" y="16" width="84" height="38" fill="none" stroke="#0f172a" strokeWidth="1.8" />
                    <rect x="44" y="10" width="32" height="12" fill="#ffffff" stroke="#b45309" strokeWidth="1.6" />
                    <circle cx="18" cy="35" r="9" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.6" />
                    <text x="18" y="38.5" fontSize="9" textAnchor="middle" fill="#1d4ed8" fontWeight="700">A</text>
                    <line x1="56" y1="47" x2="56" y2="61" stroke="#0f172a" strokeWidth="2.4" />
                    <line x1="64" y1="44" x2="64" y2="64" stroke="#0f172a" strokeWidth="1.6" />
                  </svg>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'رسم متكامل للبطاريات المتصلة بالأسلاك متعددة الألوان، المقاومات والمكثفات والأميتر والفولتميتر، القوى والبكرات والنوابض، والعدسات والمرايا، مع أطر جاهزة للرسم من الصفر.'
                  : 'Connected batteries with multi-color wires, resistors, meters, forces, pulleys, springs, and optical lenses with instant starter frames.'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                <div>· {isAr ? 'مسميات عربية وإنجليزية متزامنة' : 'Synced Arabic & English symbols'}</div>
                <div>· {isAr ? 'إطار دائرة مغلقة ومحاور قوى بلمسة' : '1-click loop frames & force axes'}</div>
                <div>· {isAr ? 'أسلاك متعددة الألوان وتوصيل متسلسل' : 'Multi-color wires & chain routing'}</div>
                <div>· {isAr ? 'إدراج مباشر للسؤال وبنك الأسئلة' : 'One-click insert into exam/bank'}</div>
              </div>
            </div>

            {/* Library 3: Official A4 Designer */}
            <div className="p-6 sm:p-7 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4 hover:border-teal-500/60 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-teal-700 text-white">
                    <Sliders className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      {isAr ? 'مصمم القوالب الرسمية A4 وحفظ الفورمات' : 'Official A4 Template Designer & Custom Library'}
                    </h3>
                    <div className="text-xs font-mono text-teal-700 dark:text-teal-400 tabular-nums">
                      {isAr ? `${ACADEMIC_PRESETS.length} فورمة جاهزة + قوالب المعلم الخاصة` : `${ACADEMIC_PRESETS.length} Ready Archetypes + Personal Presets`}
                    </div>
                  </div>
                </div>
                <div className="w-28 h-16 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1.5 shrink-0">
                  <div className="w-full h-full border-2 border-double border-slate-400 p-1 flex flex-col justify-between">
                    <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-2xs" />
                    <div className="space-y-1">
                      <div className="h-1 bg-slate-300 dark:bg-slate-600 w-5/6" />
                      <div className="h-1 bg-slate-300 dark:bg-slate-600 w-3/4" />
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'تحكّم في عدد الأسئلة بالصفحة أو التوزيع الذكي، عرض مربع البيانات والترويسة في الورقة الأولى فقط، وتخصيص كامل لحقول رقم الجلوس والعلامة المائية.'
                  : 'Control questions per page or smart auto-flow, first-page-only header visibility, seat number grids, and watermark studios.'}
              </p>
            </div>

            {/* Library 4: Bulk CSV & OMR Suite */}
            <div className="p-6 sm:p-7 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4 hover:border-blue-500/60 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-slate-800 dark:bg-blue-700 text-white">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      {isAr ? 'الاستيراد الجماعي من Excel وورق البابل شيت' : 'Bulk CSV Importer & Bubble Sheet Engine'}
                    </h3>
                    <div className="text-xs font-mono text-blue-700 dark:text-blue-400">
                      {isAr ? 'من ملف Excel إلى امتحان جاهز في ثوانٍ' : 'From Excel spreadsheets to graded sheets in seconds'}
                    </div>
                  </div>
                </div>
                <div className="w-28 h-16 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1.5 flex items-center justify-center shrink-0">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                      <span
                        key={idx}
                        className={`w-3.5 h-3.5 rounded-full border ${
                          idx === 1 || idx === 6
                            ? 'bg-blue-700 border-blue-700'
                            : 'border-slate-400'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'ارفع عشرات الأسئلة دفعة واحدة من Excel أو CSV، ثم اطبع أوراق التظليل (Bubble Sheet) وصحح الإجابات الموضوعية بالكيبورد أو برفع صورة الورقة مع إحصائيات الأخطاء.'
                  : 'Import dozens of questions from CSV/Excel, print matched OMR bubble sheets, and grade objective items via keyboard or image scan.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Progressive Expansive Stage 4: 4-Step Educator Workflow */}
      <section id="workflow" className="bg-blueprint-grid py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="mb-10 space-y-2">
            <div className="text-xs font-mono font-semibold tracking-wider text-blue-700 dark:text-blue-400">
              {pickDialect(dialect, 'مسار العمل السريع للمعلم', 'خطوات الشغل جوه المنصة', '4-Step Educator Workflow')}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white">
              {pickDialect(dialect, 'كيف تبدأ العمل في المنصة؟', 'بتبدأ إزاي في 4 خطوات سهلة؟', 'How Exam Store Works')}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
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
                egD: 'اعمل مجلد مستقل لكل امتحان أو جمّع أسئلتك في بنك وحوله لامتحان في أي وقت.',
                enD: 'Organize each exam inside its own folder or build subject banks convertible to exams.',
              },
              {
                num: '03',
                arT: 'تحرير الأسئلة والرسومات',
                egT: 'كتابة الأسئلة وتصميم الورقة',
                enT: 'Author Questions & CAD Figures',
                arD: 'أضف أسئلتك وصورك مع تحكم بـ 4 مقاسات واستوديوهات الهندسة والفيزياء وتصميم القالب A4.',
                egD: 'اكتب أسئلتك وارفع صور بأحجام مختلفة واستخدم استوديو الهندسة والفيزياء ومصمم A4.',
                enD: 'Add rich questions, 4-size images, Geometry/Physics CAD visuals, and your A4 template.',
              },
              {
                num: '04',
                arT: 'توليد النماذج والطباعة',
                egT: 'توليد النماذج والتصدير',
                enT: 'Generate Forms & Print',
                arD: 'أنشئ عدة نماذج متكافئة مع مفاتيح إجابتها وأوراق OMR واطبعها بصيغة PDF أو Word.',
                egD: 'طلّع نماذج مختلفة بنفس الدرجات ومعاها نموذج الإجابة والبابل شيت واطبع PDF أو Word.',
                enD: 'Generate parallel forms with matched answer keys & OMR sheets and export A4 PDF or DOCX.',
              },
            ].map((step) => (
              <div key={step.num} className="p-6 rounded-2xl surface-card space-y-3 hover:border-blue-500/60 transition-colors">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-700 text-white font-mono text-xs font-bold tabular-nums">
                  {step.num}
                </div>
                <h3 className="font-bold text-base text-slate-950 dark:text-white">
                  {pickDialect(dialect, step.arT, step.egT, step.enT)}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {pickDialect(dialect, step.arD, step.egD, step.enD)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Progressive Expansive Stage 5: Plans & Institutional Call to Action */}
      <section id="pricing" className="bg-white dark:bg-[#0B1120] border-t border-slate-200 dark:border-slate-800 py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-14">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-950 dark:text-white">
              {pickDialect(
                dialect,
                'الخطط والباقات (مجانية في المرحلة التأسيسية)',
                'الباقات والخطط (مفتوحة مجاناً حالياً)',
                'Plans & Institutional Tiers'
              )}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2.5">
              {pickDialect(
                dialect,
                'جميع المزايا الأساسية متاحة مجاناً للمعلمين الجدد لتجربة المنصة وبناء امتحاناتهم الرسمية.',
                'كل الأدوات الأساسية شغالة مجاناً دلوقتي للمعلمين عشان تجرب المنصة وتعمل امتحاناتك.',
                'Free launch access is active for individual educators, with expandable quotas for departments.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan, pIdx) => {
              const featured = pIdx === 1;
              return (
                <div
                  key={plan.id}
                  className={`p-6 sm:p-7 rounded-2xl border flex flex-col justify-between space-y-6 transition-colors ${
                    featured
                      ? 'bg-gradient-to-br from-blue-800 via-blue-900 to-slate-900 text-white border-blue-700 shadow-lg'
                      : 'surface-card'
                  }`}
                >
                  <div className="space-y-3">
                    <h3 className={`text-lg font-bold ${featured ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
                      {isAr ? plan.nameAr : plan.nameEn}
                    </h3>
                    <p className={`text-xs leading-relaxed ${featured ? 'text-blue-100/90' : 'text-slate-600 dark:text-slate-400'}`}>
                      {isAr ? plan.descriptionAr : plan.descriptionEn}
                    </p>
                    <div className="pt-2 flex items-baseline gap-1">
                      <span className={`text-3xl font-bold tabular-nums ${featured ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
                        {plan.priceMonthly === 0 ? (isAr ? 'مجاناً' : 'Free') : `$${plan.priceMonthly}`}
                      </span>
                      {plan.priceMonthly > 0 && (
                        <span className={`text-xs ${featured ? 'text-blue-200' : 'text-slate-500'}`}>
                          {isAr ? '/ شهرياً' : '/ month'}
                        </span>
                      )}
                    </div>
                    <ul
                      className={`pt-3 border-t space-y-2 text-xs tabular-nums ${
                        featured
                          ? 'border-blue-700/70 text-blue-100'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <li>{isAr ? `حتى ${plan.maxExams} مجلد امتحان` : `Up to ${plan.maxExams} exam folders`}</li>
                      <li>{isAr ? `حتى ${plan.maxQuestions} سؤال في البنك` : `Up to ${plan.maxQuestions} bank questions`}</li>
                      <li>{isAr ? `حتى ${plan.maxVersionsPerExam} نماذج لكل امتحان` : `Up to ${plan.maxVersionsPerExam} forms per exam`}</li>
                      <li>{isAr ? 'تصدير PDF A4 و DOCX ومفاتيح الإجابة' : 'A4 PDF, DOCX & Answer Key export'}</li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className={`w-full py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
                      featured
                        ? 'bg-white text-blue-900 hover:bg-blue-50'
                        : 'border border-blue-700 text-blue-700 dark:text-blue-400 dark:border-blue-500 hover:bg-blue-700 hover:text-white'
                    }`}
                  >
                    {pickDialect(dialect, 'ابدأ بهذه الخطة', 'ابدأ بالباقة دي', 'Start with this plan')}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Clearly labeled demo scenarios */}
          <div className="pt-10 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                {isAr ? 'نماذج تجريبية لاستخدام أعضاء هيئة التدريس' : 'Illustrative Educator Use Cases (Demo Examples)'}
              </h3>
              <span className="text-xs text-slate-500">
                {isAr ? 'أمثلة توضيحية لتجربة الاستخدام' : 'Labeled Demo Scenarios'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? '«أصبح إعداد 4 نماذج مختلفة لامتحان الفيزياء مع رسومات الدوائر الكهربائية وتوليد مفتاح إجابة لكل نموذج يستغرق دقائق معدودة بدلاً من ساعات التنسيق.»'
                    : '“Creating 4 balanced versions of our Physics midterm with vector circuit schematics and matched answer keys now takes minutes instead of manual formatting.”'}
                </p>
                <div className="text-xs text-slate-500">
                  {isAr ? 'مثال تجريبي — أستاذ مساعد فيزياء' : 'Demo Scenario — Assistant Professor of Physics'}
                </div>
              </div>
              <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? '«إمكانية تعديل الأشكال الهندسية والأرقام بحرية مع قطعة الفهم المقروء وترقيم الصفحات التلقائي حلت أكبر مشكلة كانت تواجهنا عند طباعة أوراق المرحلة الثانوية.»'
                    : '“Editing geometry figures directly alongside reading passages and automatic A4 numbering solved our biggest printing bottleneck.”'}
                </p>
                <div className="text-xs text-slate-500">
                  {isAr ? 'مثال تجريبي — معلم أول رياضيات وهندسة' : 'Demo Scenario — Senior Secondary Mathematics Educator'}
                </div>
              </div>
            </div>
          </div>

          {/* Final Onboarding Stage CTA */}
          <div className="rounded-2xl bg-gradient-to-br from-blue-800 via-blue-900 to-slate-950 text-white p-7 sm:p-10 border border-blue-700/60 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-blue-200">
                <Sparkles className="w-4 h-4 text-teal-300" />
                <span>{isAr ? 'جاهز للبدء في مساحة عملك؟' : 'READY TO AUTHOR YOUR NEXT EXAM?'}</span>
              </div>
              <h3 className="font-display text-xl sm:text-3xl font-bold text-white">
                {pickDialect(
                  dialect,
                  'أنشئ حسابك الأكاديمي وابدأ بتصميم أول ورقة رسمية A4 اليوم',
                  'افتح حساب معلم جديد وابدأ جهّز امتحاناتك الرسمية دلوقتي',
                  'Open Your Educator Workspace & Publish Official A4 Exams Today'
                )}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(user ? (user.role === 'admin' ? 'admin' : 'dashboard') : 'register')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 text-sm font-bold shadow-sm transition-colors whitespace-nowrap"
              >
                <span>{user ? copy.dashboard : copy.heroCtaPrimary}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-white/25 text-white hover:bg-white/10 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                <span>{copy.login}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <PlatformFooter
        variant="full"
        links={
          <>
            <button type="button" onClick={() => onNavigate('guide')} className="hover:text-blue-700 dark:hover:text-white whitespace-nowrap">
              {copy.navGuide}
            </button>
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-blue-700 dark:hover:text-white whitespace-nowrap">
              {copy.login}
            </button>
            <button type="button" onClick={() => onNavigate('register')} className="hover:text-blue-700 dark:hover:text-white whitespace-nowrap">
              {copy.register}
            </button>
          </>
        }
      />
    </div>
  );
}
