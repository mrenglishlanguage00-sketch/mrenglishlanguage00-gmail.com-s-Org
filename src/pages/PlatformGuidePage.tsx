import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  Grid,
  HelpCircle,
  Layers,
  Lock,
  Search,
  Settings,
} from 'lucide-react';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { PlatformFooter } from '../components/PlatformFooter';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import { pickDialect } from '../i18n/translations';
import { ACADEMIC_PRESETS } from '../lib/templatePresets';
import type { AppRoute } from './LandingPage';

interface GuideChapter {
  id: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  icon: React.ReactNode;
  stepsAr: Array<{ title: string; body: string }>;
  stepsEn: Array<{ title: string; body: string }>;
}

export function PlatformGuidePage({
  onNavigate,
  embedded = false,
}: {
  onNavigate?: (r: AppRoute) => void;
  embedded?: boolean;
}) {
  const { language, dialect } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [searchQuery, setSearchQuery] = useState('');
  const [activeChapterId, setActiveChapterId] = useState<string>('all');

  const chapters: GuideChapter[] = useMemo(
    () => [
      {
        id: 'presets',
        titleAr: '1. الإعدادات الذكية وقوالب المعلم الثابتة',
        titleEn: '1. Smart Presets & Default Teacher Settings',
        summaryAr: 'اضبط لغة امتحاناتك (عربي RTL أو إنجليزي LTR) وشعار المؤسسة والترويسة مرة واحدة لتُطبق تلقائياً على كل امتحان جديد.',
        summaryEn: 'Set your default exam direction (RTL/LTR), school/college naming, logo, and footer once so every new exam inherits them.',
        icon: <Settings className="w-5 h-5" />,
        stepsAr: [
          {
            title: `اختيار النمط الأكاديمي الجاهز (${ACADEMIC_PRESETS.length} فورمة رسمية متنوعة)`,
            body: 'من صفحة «الإعدادات والتفضيلات» أو مصمم القالب يمكنك اختيار أي شكل رسمي: المدرسة العربية، النموذج الوزاري المختوم بالباركود، الجامعة والكليات، كراسات STEM بشريط الثوابت، المدارس الدولية (LTR)، الاختبار المضغوط (نسختين بالصفحة)، كراسة الإجابة المسطرة، أو الكنترول المدمج.',
          },
          {
            title: 'تخصيص معلمي اللغة الإنجليزية والمواد الأجنبية',
            body: 'عند اختيار أي قالب إنجليزي (LTR)، تصبح ورقة الامتحان من اليسار لليمين تلقائياً وتتحول مسميات الترويسة إلى Subject و Class و College/University مع دعم العمودين وتصميم الاختبارات الدولية.',
          },
          {
            title: 'حفظ الشعار والتذييل الافتراضي',
            body: 'ارفع شعار مدرستك أو كليتك واكتب عبارة التذييل وتوقيع المصحح ليظهر آلياً في كل مجلد امتحان تنشئه لاحقاً.',
          },
        ],
        stepsEn: [
          {
            title: `${ACADEMIC_PRESETS.length} Ready Official Form Archetypes`,
            body: 'From Presets & Settings or the Template Designer, apply diverse structural templates including Ministerial Sealed QR, STEM Constants Booklets, International LTR, Compact 2-Up Quiz, Integrated Lined Answer Booklets, and Committee Audit Sheets.',
          },
          {
            title: 'English & International Teachers',
            body: 'Selecting any English (LTR) preset automatically sets left-to-right paper direction and English header labels (Subject, Class, College/University) with optional two-column layout.',
          },
          {
            title: 'Default Logo & Footer',
            body: 'Upload your institutional logo and examiner signature footer once so all new exam folders start ready to print.',
          },
        ],
      },
      {
        id: 'folders_bulk',
        titleAr: '2. مجلدات الامتحانات والترتيب والاستكمال الذكي',
        titleEn: '2. Exam Folders, Reordering & Smart Auto-Fill',
        summaryAr: 'نظّم كل امتحان في مجلد مستقل، واستنسخ أي مجلد، واستكمل الدرجة المتبقية من البنك بضغطة زر أو استورد من Excel / CSV.',
        summaryEn: 'Organize exams in folders, duplicate entire exams, auto-complete missing marks from your bank, or bulk import via CSV/Excel.',
        icon: <FileSpreadsheet className="w-5 h-5" />,
        stepsAr: [
          {
            title: 'استنساخ المجلدات وإعادة ترتيب الأسئلة',
            body: 'يمكنك نسخ أي مجلد امتحان بالكامل لعمل نسخة جديدة منه، كما يمكنك تغيير ترتيب الأسئلة داخل المجلد بالسحب والإفلات أو بأزرار التحريك لأعلى ولأسفل.',
          },
          {
            title: 'الاستكمال الذكي للدرجات والنسخ من البنك',
            body: 'إذا بقي درجات ناقصة داخل المجلد عن الدرجة الكلية للامتحان، تقترح المنصة أسئلة مناسبة من بنكك لإضافتها أو إكمال الدرجة تلقائياً في ثانية.',
          },
          {
            title: 'الاستيراد الجماعي (CSV / Excel)',
            body: 'حمّل ملف النموذج الجاهز، اكتب أسئلتك في Excel أو انسخها مباشرة في صفحة الاستيراد الجماعي، وراجع المعاينة قبل إضافتها للمجلد بضغطة واحدة.',
          },
        ],
        stepsEn: [
          {
            title: 'Duplicate Folders & Reorder Questions',
            body: 'Clone any exam folder with all its questions in one click, and reorder items inside a folder using drag-and-drop or quick Move Up/Down buttons.',
          },
          {
            title: 'Smart Bank Marks Completion',
            body: 'When a folder is short of its target total marks, Exam Store highlights matching bank questions that fit the remaining marks and offers one-click auto-completion.',
          },
          {
            title: 'Bulk CSV / Excel Upload',
            body: 'Download the sample CSV template, prepare rows in Excel or paste directly, verify the live preview table, and import in one click.',
          },
        ],
      },
      {
        id: 'authoring',
        titleAr: '3. محرر الأسئلة المتقدم والصور والمعادلات',
        titleEn: '3. Rich Question Editor, Images & Equations',
        summaryAr: 'أنشئ أكثر من 26 نوعاً من الأسئلة مع الصور داخل رأس السؤال والاختيارات، والمعادلات العلمية، وقطع الفهم.',
        summaryEn: 'Author 26+ question types with stem and per-option images, math equations, reading passages, and mandatory model answers.',
        icon: <Layers className="w-5 h-5" />,
        stepsAr: [
          {
            title: 'صور في رأس السؤال وداخل كل اختيار',
            body: 'يمكنك إرفاق صورة توضيحية في رأس السؤال، كما يمكنك في أسئلة الاختيار من متعدد رفع صورة مستقلة داخل كل اختيار (أ، ب، ج، د).',
          },
          {
            title: 'كتابة المعادلات الرياضية والكيميائية',
            body: 'استخدم محرر المعادلات المدمج مع لوحة الرموز السريعة لكتابة الكسور والجذور والتكامل والمعادلات الكيميائية ومعاينتها فوراً.',
          },
          {
            title: 'قطع الفهم ودراسات الحالة ونموذج الإجابة',
            body: 'اكتب القطعة مرة واحدة بالأعلى وأضف تحتها عدداً غير محدود من الأسئلة الفرعية، مع كتابة الإجابة النموذجية لكل سؤال لتجهيز كتيب التصحيح.',
          },
        ],
        stepsEn: [
          {
            title: 'Images in Stems & Inside Options',
            body: 'Attach visuals to question stems and upload distinct images inside individual multiple-choice options.',
          },
          {
            title: 'Math & Science Equations',
            body: 'Use the built-in equation drawer with quick symbol buttons and instant preview for fractions, roots, integrals, and formulas.',
          },
          {
            title: 'Passages & Model Answers',
            body: 'Write a reading passage or case study once and attach unlimited sub-questions, each with its marks and mandatory model answer.',
          },
        ],
      },
      {
        id: 'a4_designer',
        titleAr: '4. مصمم الورقة الرسمية A4 والترقيم التلقائي',
        titleEn: '4. Official A4 Designer & Automatic Pagination',
        summaryAr: 'تحكّم في الترويسة كمربعات مرنة وبيانات الطالب والإطار الخارجي وشاهد الورقة بحجم الطباعة الحقيقي A4.',
        summaryEn: 'Customize flexible header boxes, student fields, page borders, watermarks, and watch A4 pages auto-paginate live.',
        icon: <FileText className="w-5 h-5" />,
        stepsAr: [
          {
            title: 'أشكال الترويسة، الإطارات، ونظام العمودين',
            body: 'اختر من 4 أشكال للترويسة الرسمية و8 إطارات ورقية، وبدّل بين نظام العمود الواحد أو العمودين للأسئلة مع التحكم في حجم الخط وشكل الترقيم.',
          },
          {
            title: 'استوديو العلامة المائية المتكامل',
            body: 'أضف علامة مائية مائلة أو أفقية أو شبكة متكررة أو ختماً دائرياً مع ضبط الشفافية، أو ارفع صورة/شعاراً كعلامة مائية مخصصة للورقة.',
          },
          {
            title: 'توزيع الصفحات والترقيم التلقائي',
            body: 'توزع المنصة الأسئلة على صفحات A4 تلقائياً مع ترقيم الصفحات أسفل كل ورقة، ويمكنك إجبار أي سؤال على البدء في صفحة جديدة.',
          },
        ],
        stepsEn: [
          {
            title: 'Header Layouts, Borders & 2-Column Mode',
            body: 'Pick from 4 header layouts and 8 official paper borders, toggle 1-column vs 2-column question flow, and control font size and numbering style.',
          },
          {
            title: 'Full Watermark Studio',
            body: 'Style watermarks as diagonal, horizontal, tiled grid, or corner stamp with an opacity slider, or upload a custom watermark image/crest.',
          },
          {
            title: 'Automatic Page Numbering',
            body: 'Pages auto-paginate cleanly to A4 dimensions with automatic numbering, plus per-question page-break controls.',
          },
        ],
      },
      {
        id: 'versions_omr',
        titleAr: '5. توليد النماذج الذكي التكيّفي والحزمة الشاملة',
        titleEn: '5. Adaptive Multi-Version Generator & Full Bundle',
        summaryAr: 'تكيّف المنصة أدواتها تلقائياً مع نوع أسئلة امتحانك (مقالي أم اختياري أم مختلط) وتنتج النماذج ومفاتيح الإجابة وأوراق التظليل.',
        summaryEn: 'Controls automatically adapt to essay-only, objective, or mixed exams, generating balanced booklets, Answer Keys, and Bubble Sheets.',
        icon: <Grid className="w-5 h-5" />,
        stepsAr: [
          {
            title: 'ذكاء تكيّفي حسب نوع الأسئلة',
            body: 'إذا كان الامتحان مقالياً بالكامل، تُخفي المنصة تلقائياً خيارات تشتيت الاختيارات وأوراق التظليل غير المناسبة، وتركّز على ترتيب الأسئلة والاستبدال المكافئ فقط.',
          },
          {
            title: 'تسمية النماذج وضمان التكافؤ',
            body: 'اختر عدد النماذج وتسميتها (أ، ب، ج أو A, B, C أو 1, 2, 3). تحافظ المنصة على الدرجة الكلية وتوزيع الصعوبة وتمنع تكرار نمط الإجابة 3 مرات متتالية.',
          },
          {
            title: 'الحزمة الشاملة وورقة التظليل OMR',
            body: 'اطبع كل النماذج ومفاتيح إجابتها وأوراق التظليل الخاصة بها في حزمة PDF واحدة متسلسلة بضغطة زر مع علامات الزوايا ورمز QR.',
          },
        ],
        stepsEn: [
          {
            title: 'Context-Aware Adaptive Intelligence',
            body: 'For essay-only exams, irrelevant choice shuffling and OMR bubble sheets are automatically hidden while focusing cleanly on question ordering and bank substitution.',
          },
          {
            title: 'Balanced Multi-Form Creation',
            body: 'Generate up to 20 forms preserving total marks and difficulty balance while preventing predictable answer streaks on objective questions.',
          },
          {
            title: 'Full Print Bundle & OMR Sheet',
            body: 'Switch to Full Bundle to export all booklets, answer keys, and matched A4 OMR bubble sheets together in one pass.',
          },
        ],
      },
      {
        id: 'objective_grader',
        titleAr: '6. التصحيح الآلي السريع للأسئلة الاختيارية',
        titleEn: '6. Fast Objective Auto-Grader & OMR Scanner',
        summaryAr: 'صحّح أسئلة الاختياري وصح/خطأ بسرعة البرق بالكيبورد أو بمسح ورقة التظليل، مع بقاء المقالي تحت التقدير البشري.',
        summaryEn: 'Grade MCQ and True/False items instantly via keyboard tap or bubble-sheet photo scan, while keeping essay questions strictly under human scoring.',
        icon: <CheckSquare className="w-5 h-5" />,
        stepsAr: [
          {
            title: 'الاختياري آلياً — والمقالي تصحيح بشري',
            body: 'تتولى المنصة تصحيح الاختيار من متعدد وصح/خطأ تلقائياً وفق نموذج الطالب (أ، ب، ج...)، بينما تُترك الأسئلة المقالية لتصحيح المعلم البشري مع خانة اختيارية لجمع درجة المقالي في المجموع النهائي.',
          },
          {
            title: 'النقر السريع واختصارات الكيبورد أو مسح OMR',
            body: 'استخدم مفاتيح (1–4) أو (A–D) للتصحيح والانتقال للسؤال التالي تلقائياً، أو ارفع صورة ورقة التظليل لقراءة الإجابات ومراجعتها قبل الحفظ.',
          },
          {
            title: 'تحليل الأخطاء وتصدير كشف الدرجات',
            body: 'احفظ درجات الطلاب وشاهد نسبة النجاح والأسئلة الأكثر خطأً، ثم صدّر الكشف الكامل إلى ملف Excel / CSV بضغطة واحدة.',
          },
        ],
        stepsEn: [
          {
            title: 'Objective Auto-Graded — Essays Human-Graded',
            body: 'Multiple-choice and True/False items are scored automatically against each student form key, while essay questions remain exclusively under human teacher grading with an optional manual score box.',
          },
          {
            title: 'Fast Keyboard Tap & OMR Photo Scan',
            body: 'Press keys (1–4) or (A–D) to select and auto-advance in seconds, or upload a filled Bubble Sheet photo for automatic detection and instant review.',
          },
          {
            title: 'Item Analytics & CSV Gradebook',
            body: 'Save student grades, inspect class average, pass rate, and most-missed questions, and export the full gradebook to Excel / CSV.',
          },
        ],
      },
      {
        id: 'security_lock',
        titleAr: '7. سرية الامتحانات وقفل المجلدات',
        titleEn: '7. Exam Confidentiality & Folder Locking',
        summaryAr: 'احمِ أسئلتك من التعديل أو الحذف غير المقصود، وتابع سجل الأمان الخاص بحسابك في أي وقت.',
        summaryEn: 'Lock finalized exams against accidental edits or deletion and monitor your private security activity log.',
        icon: <Lock className="w-5 h-5" />,
        stepsAr: [
          {
            title: 'قفل مجلد الامتحان بعد المراجعة',
            body: 'بعد اعتماد أسئلة الامتحان، اضغط «قفل السرية» داخل المجلد لمنع أي تعديل أو حذف عرضي للأسئلة حتى تقوم بفك القفل بنفسك.',
          },
          {
            title: 'عزل تام لحساب كل معلم',
            body: 'لا يمكن لأي مستخدم آخر الاطلاع على بنوك أسئلتك أو امتحاناتك أو صور هويتك المرفوعة، مع سجل متابعة أمني متاح في صفحة الإعدادات.',
          },
        ],
        stepsEn: [
          {
            title: 'Lock Exam Folders',
            body: 'Once finalized, click Lock Exam inside the folder header to block accidental edits or deletions until you unlock it.',
          },
          {
            title: 'Strict Account Isolation',
            body: 'Your exam folders, question banks, and verification documents remain strictly private to your account, backed by a personal security activity log.',
          },
        ],
      },
    ],
    []
  );

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chapters.filter((ch) => {
      if (activeChapterId !== 'all' && ch.id !== activeChapterId) return false;
      if (!q) return true;
      const hay = `${ch.titleAr} ${ch.titleEn} ${ch.summaryAr} ${ch.summaryEn} ${ch.stepsAr
        .map((s) => `${s.title} ${s.body}`)
        .join(' ')} ${ch.stepsEn.map((s) => `${s.title} ${s.body}`).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [chapters, activeChapterId, searchQuery]);

  return (
    <div className={embedded ? 'space-y-8' : 'min-h-screen bg-[#F8FAFC] dark:bg-[#070B14] bg-blueprint-grid text-slate-900 dark:text-slate-100 flex flex-col'}>
      {!embedded && onNavigate && (
        <header className="sticky top-0 z-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/92 dark:bg-[#070B14]/92 backdrop-blur-xl px-6 py-3.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <BackIcon className="w-4 h-4" />
              <span>{pickDialect(dialect, 'العودة للرئيسية', 'رجوع للرئيسية', 'Back to Home')}</span>
            </button>
            <div className="hidden sm:flex items-center gap-2.5 font-bold">
              <img src="/assets/aistudio/image_23b4a220.png" alt="Exam Store" className="w-7 h-7 rounded-lg bg-white p-0.5 border border-slate-200 object-contain" />
              <span className="font-display">
                {pickDialect(dialect, 'دليل المعلم — Exam Store', 'دليل الاستخدام — Exam Store', 'Exam Store — Educator Guide')}
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <DialectSwitcher />
              <ThemeToggleSwitch size="sm" />
            </div>
          </div>
        </header>
      )}

      <div className={embedded ? 'space-y-8' : 'flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-8'}>
        {/* Institutional Guide Header & Interactive Index */}
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-blue-800 via-blue-900 to-slate-900 text-white border border-blue-700/60 space-y-5 shadow-lg">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-blue-200 shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {pickDialect(dialect, 'دليل الاستخدام التفاعلي للمعلمين', 'شرح تفاعلي لكل أدوات المنصة', 'Interactive Educator User Guide')}
              </h1>
              <p className="text-sm text-blue-100/85 leading-relaxed">
                {pickDialect(
                  dialect,
                  'شرح عملي ومبسّط لكل أداة في المنصة من إنشاء الحساب وضبط إعداداتك الافتراضية حتى طباعة النماذج وأوراق التظليل.',
                  'شرح واضح وبسيط لكل أداة من أول فتح الحساب والإعدادات لحد طباعة النماذج والبابل شيت.',
                  'Clear, step-by-step guidance for every tool in Exam Store — from smart presets to A4 booklets and OMR bubble sheets.'
                )}
              </p>
            </div>
          </div>

          <div className="relative max-w-xl">
            <Search className="w-4 h-4 absolute top-3.5 start-3.5 text-blue-200/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث في الدليل (مثال: معلم إنجليزية، صور، معادلات، تظليل، استيراد)...'
                  : 'Search user guide (e.g. English LTR, images, equations, bubble sheet, CSV)...'
              }
              className="w-full ps-10 pe-4 py-2.5 text-sm rounded-xl border border-white/20 bg-slate-950/35 text-white placeholder:text-blue-200/65"
            />
          </div>

          {/* Electronic Index (Clickable Chapters) */}
          <div className="pt-3 border-t border-white/15">
            <div className="text-xs font-semibold text-blue-200 mb-2.5">
              {isAr ? 'الفهرس الإلكتروني السريع:' : 'Quick Interactive Index:'}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveChapterId('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  activeChapterId === 'all'
                    ? 'bg-white text-blue-900 border-white'
                    : 'border-white/20 text-blue-100 hover:bg-white/10'
                }`}
              >
                {isAr ? 'عرض كل الفصول' : 'All Chapters'}
              </button>
              {chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChapterId(ch.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    activeChapterId === ch.id
                      ? 'bg-white text-blue-900 border-white'
                      : 'border-white/20 text-blue-100 hover:bg-white/10'
                  }`}
                >
                  {isAr ? ch.titleAr : ch.titleEn}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chapters List */}
        {filteredChapters.length === 0 ? (
          <div className="p-12 rounded-2xl surface-card text-center space-y-2">
            <HelpCircle className="w-8 h-8 mx-auto text-slate-400" />
            <div className="text-sm font-semibold">
              {isAr ? 'لا توجد نتائج مطابقة لبحثك في الدليل.' : 'No matching topics found in the guide.'}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredChapters.map((ch) => {
              const steps = isAr ? ch.stepsAr : ch.stepsEn;
              return (
                <section
                  key={ch.id}
                  className="p-6 rounded-2xl surface-card space-y-4"
                >
                  <div className="flex items-start gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 shrink-0">
                      {ch.icon}
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                        {isAr ? ch.titleAr : ch.titleEn}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        {isAr ? ch.summaryAr : ch.summaryEn}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {steps.map((step, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="text-xs font-bold text-blue-700 dark:text-blue-400">
                          <span>{step.title}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{step.body}</p>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {!embedded && <PlatformFooter variant="compact" />}
    </div>
  );
}
