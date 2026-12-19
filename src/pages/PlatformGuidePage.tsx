import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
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

interface GuideStep {
  title: string;
  body: string;
}

interface GuideChapter {
  id: string;
  code: string;
  titleAr: string;
  titleEg: string;
  titleEn: string;
  summaryAr: string;
  summaryEg: string;
  summaryEn: string;
  icon: React.ReactNode;
  stepsAr: GuideStep[];
  stepsEg: GuideStep[];
  stepsEn: GuideStep[];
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
        code: '01',
        titleAr: 'الإعدادات الذكية وقوالب المعلم الثابتة',
        titleEg: 'الإعدادات الذكية والقوالب الجاهزة',
        titleEn: 'Smart Presets & Default Settings',
        summaryAr: 'اضبط لغة امتحاناتك (عربي RTL أو إنجليزي LTR) وشعار المؤسسة والترويسة مرة واحدة لتُطبق تلقائياً على كل امتحان جديد.',
        summaryEg: 'اضبط اتجاه ورقك وشعار مدرستك أو كليتك والترويسة مرة واحدة عشان يطبقوا تلقائياً على أي امتحان جديد.',
        summaryEn: 'Set your default exam direction (RTL/LTR), school/college naming, logo, and footer once so every new exam inherits them.',
        icon: <Settings className="w-4 h-4" />,
        stepsAr: [
          {
            title: `اختيار النمط الأكاديمي الجاهز (${ACADEMIC_PRESETS.length} فورمة رسمية متنوعة)`,
            body: 'من صفحة «الإعدادات والتفضيلات» أو مصمم القالب اختر أي شكل رسمي: المدرسة العربية، النموذج الوزاري المختوم بالباركود، الجامعة والكليات، كراسات STEM، المدارس الدولية (LTR)، الاختبار المضغوط، أو كراسة الإجابة المسطرة.',
          },
          {
            title: 'تخصيص معلمي اللغة الإنجليزية والمواد الأجنبية',
            body: 'عند اختيار أي قالب إنجليزي (LTR)، تصبح ورقة الامتحان من اليسار لليمين تلقائياً وتتحول مسميات الترويسة إلى Subject و Class و College/University مع دعم العمودين.',
          },
          {
            title: 'حفظ الشعار والتذييل الافتراضي',
            body: 'ارفع شعار مؤسستك واكتب عبارة التذييل وتوقيع المصحح ليظهر آلياً في كل مجلد امتحان تنشئه لاحقاً.',
          },
        ],
        stepsEg: [
          {
            title: `اختيار الفورمة الرسمية (${ACADEMIC_PRESETS.length} فورمة متنوعة)`,
            body: 'من الإعدادات أو مصمم الورقة تقدر تختار الفورمة المناسبة لمادتك: مدرسي عربي، وزاري بالباركود، جامعي، STEM، لغات LTR، أو كراسة مسطرة.',
          },
          {
            title: 'قوالب معلمي الإنجليزي واللغات',
            body: 'أول ما تختار قالب LTR الورقة بتقلب من الشمال لليمين والترويسة بتتغير لـ Subject و Class مع إمكانية العمودين.',
          },
          {
            title: 'حفظ الشعار والتوقيع مرة واحدة',
            body: 'ارفع شعار مدرستك أو كليتك واحفظ التذييل وتوقيع المصحح عشان ينزلوا أوتوماتيك في كل امتحان جديد.',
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
        code: '02',
        titleAr: 'مجلدات الامتحانات والترتيب والاستكمال الذكي',
        titleEg: 'مجلدات الامتحانات والترتيب والاستيراد',
        titleEn: 'Exam Folders, Reordering & Auto-Fill',
        summaryAr: 'نظّم كل امتحان في مجلد مستقل، واستنسخ أي مجلد، واستكمل الدرجة المتبقية من البنك بضغطة زر أو استورد من Excel / CSV.',
        summaryEg: 'رتّب كل امتحان في مجلده الخاص، وانسخه أو كمّل درجاته الناقصة من البنك بضغطة زر، أو استورد أسئلتك من Excel.',
        summaryEn: 'Organize exams in folders, duplicate entire exams, auto-complete missing marks from your bank, or bulk import via CSV/Excel.',
        icon: <FileSpreadsheet className="w-4 h-4" />,
        stepsAr: [
          {
            title: 'استنساخ المجلدات وإعادة ترتيب الأسئلة',
            body: 'انسخ أي مجلد امتحان بالكامل لعمل نسخة جديدة منه، وغيّر ترتيب الأسئلة داخل المجلد بالسحب والإفلات أو بأزرار التحريك.',
          },
          {
            title: 'الاستكمال الذكي للدرجات من البنك',
            body: 'إذا تبقّت درجات ناقصة عن الدرجة الكلية للامتحان، تقترح المنصة أسئلة مناسبة من بنكك لإضافتها أو إكمال الدرجة تلقائياً.',
          },
          {
            title: 'الاستيراد الجماعي (CSV / Excel)',
            body: 'حمّل نموذج Excel/CSV، اكتب أسئلتك أو الصقها في صفحة الاستيراد الجماعي، وراجع المعاينة قبل إضافتها للمجلد.',
          },
        ],
        stepsEg: [
          {
            title: 'نسخ المجلد وترتيب الأسئلة',
            body: 'تقدر تعمل نسخة كاملة من أي امتحان في ثانية، وترتّب الأسئلة جوه المجلد بالسحب أو بأسهم الترتيب.',
          },
          {
            title: 'تكميل الدرجات الناقصة من البنك',
            body: 'لو لسه باقي درجات عشان تكمل مجموع الامتحان، المنصة بترشحلك أسئلة من بنكك تقفّل الدرجة على طول.',
          },
          {
            title: 'رفع أسئلة كتير مرة واحدة (Excel / CSV)',
            body: 'نزّل الشيت الجاهز، اكتب الأسئلة في Excel وارفعها دفعة واحدة وراجعها قبل الإضافة.',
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
        code: '03',
        titleAr: 'محرر الأسئلة المتقدم والصور والمعادلات',
        titleEg: 'محرر الأسئلة والصور والمعادلات',
        titleEn: 'Question Editor, Images & Equations',
        summaryAr: 'أنشئ أكثر من 26 نوعاً من الأسئلة مع الصور داخل رأس السؤال والاختيارات، والمعادلات العلمية، وقطع الفهم.',
        summaryEg: 'اكتب أكتر من 26 نوع سؤال بالصور في السؤال والاختيارات، ومعادلات الرياضة والكيمياء وقطع القراءة.',
        summaryEn: 'Author 26+ question types with stem and per-option images, math equations, reading passages, and mandatory model answers.',
        icon: <Layers className="w-4 h-4" />,
        stepsAr: [
          {
            title: 'صور في رأس السؤال وداخل كل اختيار',
            body: 'أرفق صورة توضيحية في رأس السؤال، كما يمكنك في أسئلة الاختيار من متعدد رفع صورة مستقلة داخل كل اختيار.',
          },
          {
            title: 'كتابة المعادلات الرياضية والكيميائية',
            body: 'استخدم محرر المعادلات المدمج مع لوحة الرموز السريعة لكتابة الكسور والجذور والتكامل والمعادلات ومعاينتها فوراً.',
          },
          {
            title: 'قطع الفهم ونموذج الإجابة الإلزامي',
            body: 'اكتب القطعة مرة واحدة بالأعلى وأضف تحتها عدداً غير محدود من الأسئلة الفرعية بدرجة وإجابة نموذجية لكل فرع.',
          },
        ],
        stepsEg: [
          {
            title: 'صور للسؤال وكمان جوه كل اختيار',
            body: 'ارفع صورة توضيحية في السؤال، وكمان تقدر تحط صورة مستقلة جوه كل اختيار من اختيارات أ و ب و ج و د.',
          },
          {
            title: 'محرر معادلات بالمعاينة الفورية',
            body: 'اكتب الكسور والجذور والتكامل ورموز الكيمياء من لوحة الرموز وشوف شكلها فوراً قبل الحفظ.',
          },
          {
            title: 'قطع الفهم ونموذج الإجابة',
            body: 'اكتب قطعة القراءة أو دراسة الحالة مرة واحدة وحط تحتها أي عدد من الأسئلة الفرعية بإجابتها النموذجية.',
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
        code: '04',
        titleAr: 'مصمم الورقة الرسمية A4 والترقيم التلقائي',
        titleEg: 'مصمم ورقة A4 والترقيم التلقائي',
        titleEn: 'Official A4 Designer & Pagination',
        summaryAr: 'تحكّم في الترويسة كمربعات مرنة وبيانات الطالب والإطار الخارجي وشاهد الورقة بحجم الطباعة الحقيقي A4.',
        summaryEg: 'صمّم الترويسة وخانات الطالب والإطار والعلامة المائية وشوف صفحات A4 بتترقم لوحدها قدامك.',
        summaryEn: 'Customize flexible header boxes, student fields, page borders, watermarks, and watch A4 pages auto-paginate live.',
        icon: <FileText className="w-4 h-4" />,
        stepsAr: [
          {
            title: 'أشكال الترويسة، الإطارات، ونظام العمودين',
            body: 'اختر من 4 أشكال للترويسة الرسمية و8 إطارات ورقية، وبدّل بين نظام العمود الواحد أو العمودين للأسئلة مع ضبط الخط.',
          },
          {
            title: 'مصمم العلامة المائية المتكامل',
            body: 'أضف علامة مائية مائلة أو أفقية أو شبكة متكررة أو ختماً دائرياً مع ضبط الشفافية، أو ارفع شعاراً كعلامة مائية.',
          },
          {
            title: 'توزيع الصفحات والترقيم التلقائي',
            body: 'توزع المنصة الأسئلة على صفحات A4 تلقائياً مع ترقيم الصفحات أسفل كل ورقة والتحكم في فواصل الصفحات.',
          },
        ],
        stepsEg: [
          {
            title: 'ترويسة وإطارات ونظام عمودين',
            body: 'اختار شكل الترويسة والإطار الرسمي المناسب، وقدّر تقلب بين عمود واحد أو عمودين حسب نوع المادة.',
          },
          {
            title: 'مصمم العلامة المائية واللوجو',
            body: 'حط علامة مائية مايلة أو أفقية أو ختم دائري أو ارفع لوجو مؤسستك واضبط شفافيته براحتك.',
          },
          {
            title: 'توزيع وترقيم أوتوماتيك على A4',
            body: 'الأسئلة بتتوزع على صفحات A4 تلقائياً بالترقيم في آخر كل صفحة بدون أي ترحيل أو تنسيق متعب.',
          },
        ],
        stepsEn: [
          {
            title: 'Header Layouts, Borders & 2-Column Mode',
            body: 'Pick from 4 header layouts and 8 official paper borders, toggle 1-column vs 2-column question flow, and control font size and numbering style.',
          },
          {
            title: 'Full Watermark Designer',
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
        code: '05',
        titleAr: 'توليد النماذج الذكي والحزمة الشاملة',
        titleEg: 'توليد النماذج المختلفة وورق OMR',
        titleEn: 'Adaptive Multi-Version Generator',
        summaryAr: 'تكيّف المنصة أدواتها تلقائياً مع نوع أسئلة امتحانك (مقالي أم اختياري أم مختلط) وتنتج النماذج ومفاتيح الإجابة وأوراق التظليل.',
        summaryEg: 'المنصة بتفهم طبيعة امتحانك سواء مقالي أو اختياري وتطلعلك النماذج ومفاتيح الإجابة وأوراق التظليل في حزمة واحدة.',
        summaryEn: 'Controls automatically adapt to essay-only, objective, or mixed exams, generating balanced booklets, Answer Keys, and Bubble Sheets.',
        icon: <Grid className="w-4 h-4" />,
        stepsAr: [
          {
            title: 'ذكاء تكيّفي حسب نوع الأسئلة',
            body: 'في الامتحانات المقالية الكاملة تُخفى خيارات تشتيت الاختيارات وأوراق التظليل تلقائياً، ويُركّز على ترتيب الأسئلة والاستبدال المكافئ.',
          },
          {
            title: 'تسمية النماذج وضمان التكافؤ',
            body: 'اختر عدد النماذج وتسميتها (أ، ب، ج أو A, B, C أو 1, 2, 3) مع منع تكرار الإجابة بنفس الرمز 3 مرات متتالية.',
          },
          {
            title: 'الحزمة الشاملة وورقة التظليل OMR',
            body: 'اطبع كل النماذج ومفاتيح إجابتها وأوراق التظليل الخاصة بها في ملف PDF واحد أو صدّر نسخ Word (.docx).',
          },
        ],
        stepsEg: [
          {
            title: 'أدوات ذكية حسب نوع الامتحان',
            body: 'لو الامتحان مقالي بس، خيارات تبديل الاختيارات والبابل شيت بتختفي تلقائياً عشان الشاشة تفضل مركزة.',
          },
          {
            title: 'تسمية النماذج وكسر النمط المتكرر',
            body: 'حدد عدد النماذج وأسمائها والنظام يضمن تساوي الدرجات ويمنع تكرار نفس الحرف الصحيح 3 مرات ورا بعض.',
          },
          {
            title: 'الحزمة الكاملة للطباعة',
            body: 'اطبع النماذج ومفاتيح الإجابة وأوراق التظليل في مرة واحدة أو نزّل ملف Word قابل للتعديل.',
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
        code: '06',
        titleAr: 'التصحيح الآلي السريع للأسئلة الاختيارية',
        titleEg: 'التصحيح السريع للأسئلة الاختيارية',
        titleEn: 'Objective Auto-Grader & OMR Scanner',
        summaryAr: 'صحّح أسئلة الاختياري وصح/خطأ بسرعة عبر لوحة المفاتيح أو مسح ورقة التظليل، مع بقاء المقالي تحت التقدير البشري.',
        summaryEg: 'صحّح الاختياري وصح وغلط بالكيبورد أو بتصوير ورقة التظليل في ثواني، والمقالي بتصححه إنت بنفسك.',
        summaryEn: 'Grade MCQ and True/False items instantly via keyboard tap or bubble-sheet photo scan, while keeping essay questions strictly under human scoring.',
        icon: <CheckSquare className="w-4 h-4" />,
        stepsAr: [
          {
            title: 'الاختياري آلياً — والمقالي تصحيح بشري',
            body: 'تصحح المنصة الاختيار من متعدد وصح/خطأ تلقائياً وفق نموذج الطالب، وتُترك الأسئلة المقالية لتصحيح المعلم البشري.',
          },
          {
            title: 'النقر السريع بالكيبورد أو مسح OMR',
            body: 'استخدم مفاتيح (1–4) أو (A–D) للانتقال السريع، أو ارفع صورة ورقة التظليل لقراءة الإجابات ومراجعتها قبل الحفظ.',
          },
          {
            title: 'تحليل الأخطاء وتصدير كشف الدرجات',
            body: 'احفظ درجات الطلاب وشاهد نسبة النجاح والأسئلة الأكثر خطأً، وصدّر الكشف الكامل إلى Excel / CSV.',
          },
        ],
        stepsEg: [
          {
            title: 'الاختياري أوتوماتيك والمقالي تقدير بشري',
            body: 'النظام يصحح أسئلة الاختياري وصح وغلط حسب نموذج الطالب، وفيه خانة تجمع فيها درجة المقالي بعد تصحيحه.',
          },
          {
            title: 'سرعة الكيبورد أو مسح البابل شيت',
            body: 'صحح بالأزرار (1-4) أو ارفع صورة ورقة التظليل عشان يقرأ الدوائر أوتوماتيك وتراجعها قبل الحفظ.',
          },
          {
            title: 'تحليل النتائج وكشف Excel',
            body: 'تابع متوسط الدرجات والأسئلة اللي الطلاب غلطوا فيها ونزّل كشف الدرجات Excel بضغطة زر.',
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
        code: '07',
        titleAr: 'سرية الامتحانات وقفل المجلدات',
        titleEg: 'تأمين السرية وقفل المجلدات',
        titleEn: 'Confidentiality & Folder Locking',
        summaryAr: 'احمِ أسئلتك من التعديل أو الحذف غير المقصود، وتابع سجل الأمان الخاص بحسابك في أي وقت.',
        summaryEg: 'اقفل مجلد الامتحان بعد ما تخلصه عشان محدش يعدل فيه بالغلط، واطّمن على خصوصية بنك أسئلتك.',
        summaryEn: 'Lock finalized exams against accidental edits or deletion and monitor your private security activity log.',
        icon: <Lock className="w-4 h-4" />,
        stepsAr: [
          {
            title: 'قفل مجلد الامتحان بعد المراجعة',
            body: 'بعد اعتماد أسئلة الامتحان، اضغط «قفل السرية» داخل المجلد لمنع أي تعديل أو حذف عرضي للأسئلة حتى تفك القفل بنفسك.',
          },
          {
            title: 'عزل تام لحساب كل معلم',
            body: 'لا يمكن لأي مستخدم آخر الاطلاع على بنوك أسئلتك أو امتحاناتك أو صور هويتك المرفوعة، مع سجل متابعة أمني متاح في الإعدادات.',
          },
        ],
        stepsEg: [
          {
            title: 'قفل المجلد بعد الاعتماد',
            body: 'بعد ما تراجع امتحانك اضغط «قفل السرية» عشان محدش يقدر يعدل أو يمسح سؤال بالغلط لحد ما تفتحه تاني.',
          },
          {
            title: 'خصوصية كاملة لحسابك',
            body: 'كل أسئلتك ومجلداتك معزولة تماماً ومحدش يقدر يشوفها غيرك مع سجل أمان واضح في صفحة الإعدادات.',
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
      const hay = `${ch.titleAr} ${ch.titleEg} ${ch.titleEn} ${ch.summaryAr} ${ch.summaryEg} ${ch.summaryEn} ${ch.stepsAr
        .map((s) => `${s.title} ${s.body}`)
        .join(' ')} ${ch.stepsEg.map((s) => `${s.title} ${s.body}`).join(' ')} ${ch.stepsEn
        .map((s) => `${s.title} ${s.body}`)
        .join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [chapters, activeChapterId, searchQuery]);

  return (
    <div className={embedded ? 'space-y-8' : 'min-h-screen bg-white dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col'}>
      {!embedded && onNavigate && (
        <header className="sticky top-0 z-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#070B14]/95 backdrop-blur-xl px-6 py-3.5">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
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

      {/* Open Editorial Header Band */}
      <div className={embedded ? 'space-y-6' : 'border-b border-slate-200 dark:border-slate-800 bg-[#F4F7FB] dark:bg-[#090F1D]'}>
        <div className={embedded ? 'space-y-5' : 'max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-6'}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-blue-400">
                {pickDialect(dialect, 'الوثائق التشغيلية للمنصة', 'دليل الاستخدام خطوة بخطوة', 'EDUCATOR DOCUMENTATION')}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
                {pickDialect(dialect, 'دليل الاستخدام التفاعلي للمعلمين', 'شرح تفاعلي لكل أدوات المنصة', 'Interactive Educator User Guide')}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {pickDialect(
                  dialect,
                  'شرح عملي ومبسّط لكل أداة في المنصة من إنشاء الحساب وضبط إعداداتك الافتراضية حتى طباعة النماذج وأوراق التظليل.',
                  'شرح واضح وبسيط لكل أداة من أول فتح الحساب والإعدادات لحد طباعة النماذج والبابل شيت.',
                  'Clear, step-by-step guidance for every tool in Exam Store — from smart presets to A4 booklets and OMR bubble sheets.'
                )}
              </p>
            </div>

            <div className="relative w-full lg:w-96 shrink-0">
              <Search className="w-4 h-4 absolute top-3 start-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={pickDialect(
                  dialect,
                  'ابحث في الدليل (صور، معادلات، تظليل، Excel)...',
                  'ابحث في الشرح (صور، معادلات، بابل شيت)...',
                  'Search guide (LTR, images, equations, OMR)...'
                )}
                className="w-full ps-10 pe-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1526] text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Hairline Horizontal Chapter Filter Bar */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200/80 dark:border-slate-800 pt-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveChapterId('all')}
              className={`pb-1.5 border-b-2 transition-colors whitespace-nowrap ${
                activeChapterId === 'all'
                  ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {pickDialect(dialect, 'جميع الفصول', 'كل الفصول', 'All Chapters')}
            </button>
            {chapters.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChapterId(ch.id)}
                className={`pb-1.5 border-b-2 transition-colors whitespace-nowrap tabular-nums ${
                  activeChapterId === ch.id
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {ch.code}. {pickDialect(dialect, ch.titleAr, ch.titleEg, ch.titleEn)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chapters Ledger */}
      <div className={embedded ? 'space-y-8' : 'flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-10 py-10'}>
        {filteredChapters.length === 0 ? (
          <div className="py-16 border-y border-slate-200 dark:border-slate-800 text-center space-y-2">
            <HelpCircle className="w-7 h-7 mx-auto text-slate-400" />
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {pickDialect(
                dialect,
                'لا توجد نتائج مطابقة لبحثك في الدليل.',
                'مفيش نتائج مطابقة لكلمة البحث في الدليل.',
                'No matching topics found in the guide.'
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredChapters.map((ch, idx) => {
              const steps = dialect === 'en' ? ch.stepsEn : dialect === 'ar_egyptian' ? ch.stepsEg : ch.stepsAr;
              return (
                <section
                  key={ch.id}
                  className={idx === 0 ? 'pb-10 space-y-6' : 'py-10 space-y-6'}
                >
                  <div className="flex items-start gap-4">
                    <div className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400 pt-1 tabular-nums shrink-0 flex items-center gap-2">
                      <span>{ch.code}</span>
                      <span className="text-slate-300 dark:text-slate-700">/</span>
                      {ch.icon}
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
                        {pickDialect(dialect, ch.titleAr, ch.titleEg, ch.titleEn)}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
                        {pickDialect(dialect, ch.summaryAr, ch.summaryEg, ch.summaryEn)}
                      </p>
                    </div>
                  </div>

                  {/* Open Hairline-Separated Specification Strip (Zero Nested Boxes) */}
                  <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D1526] divide-y md:divide-y-0 md:divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
                    {steps.map((step, sIdx) => (
                      <div key={sIdx} className="p-5 space-y-2">
                        <div className="text-xs font-bold text-blue-700 dark:text-blue-400 leading-snug">
                          {step.title}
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
