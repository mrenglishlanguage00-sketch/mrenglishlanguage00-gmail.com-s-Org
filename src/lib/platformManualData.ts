import type { GuideScreenKey } from '../components/guide/PlatformScreenMockup';

export interface ManualChapterDef {
  id: string;
  code: string;
  color: string;
  tabBg: string;
  tabLabelAr: string;
  tabLabelEn: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  startPage: number;
  endPage: number;
}

export interface ManualCallout {
  num: number;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

export interface ManualPage {
  pageNumber: number; // 1..108
  chapterId: string;
  chapterCode: string;
  chapterColor: string;
  kind: 'cover' | 'toc' | 'divider' | 'lesson' | 'reference' | 'back_cover';
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  screen?: GuideScreenKey;
  bodyAr: string[];
  bodyEn: string[];
  callouts: ManualCallout[];
  tipAr?: string;
  tipEn?: string;
}

interface TopicSeed {
  titleAr: string;
  titleEn: string;
  subAr: string;
  subEn: string;
  screen: GuideScreenKey;
  bodyAr: string[];
  bodyEn: string[];
  callouts: ManualCallout[];
  tipAr: string;
  tipEn: string;
}

interface ChapterSeed {
  id: string;
  code: string;
  color: string;
  tabBg: string;
  tabLabelAr: string;
  tabLabelEn: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  topics: TopicSeed[];
}

const mkCallouts = (items: Array<[string, string, string, string]>): ManualCallout[] =>
  items.map(([titleAr, descAr, titleEn, descEn], idx) => ({
    num: idx + 1,
    titleAr,
    descAr,
    titleEn,
    descEn,
  }));

const CHAPTER_SEEDS: ChapterSeed[] = [
  {
    id: 'ch01_onboarding',
    code: '01',
    color: '#DC2626',
    tabBg: '#DC2626',
    tabLabelAr: 'التسجيل والحساب',
    tabLabelEn: 'Onboarding',
    titleAr: 'مقدمة المنصة، التسجيل، وإنشاء الحساب',
    titleEn: 'Platform Intro, Registration & Approval',
    summaryAr: 'كل ما تحتاجه من لحظة زيارة الصفحة الرئيسية وحتى اعتماد حسابك ودخولك الأول إلى لوحة العمل.',
    summaryEn: 'Everything from landing on the homepage through identity verification, approval, and first login.',
    topics: [
      {
        titleAr: 'التجول في الصفحة الرئيسية ومعاينة المنصة',
        titleEn: 'Exploring the Landing Page & Previews',
        subAr: 'التعرف على الخدمات، النماذج الحية، والمكتبات التخصصية قبل التسجيل.',
        subEn: 'Inspect live exam specimens, 3D book preview, and libraries before registering.',
        screen: 'landing_home',
        bodyAr: [
          'عند فتح الصفحة الرئيسية ستجد شريطاً علوياً يضم روابط سريعة للنماذج الحية والمكتبات ودليل الاستخدام وزر الدخول وإنشاء الحساب.',
          'يمكنك تقليب صفحات الكتاب التفاعلي ثلاثي الأبعاد ومعاينة ورق الامتحانات A4 ومفتاح الإجابة المنفصل قبل إنشاء أي حساب.',
        ],
        bodyEn: [
          'The top navigation links straight to live A4 exam specimens, the modular libraries ecosystem, this guide, and login/registration.',
          'Flip the 3D showcase book and test sample exam layouts before creating your teacher account.',
        ],
        callouts: mkCallouts([
          ['شعار المنصة والروابط', 'الوصول الفوري لكل أقسام الصفحة الرئيسية أو هذا الدليل.', 'Logo & Nav', 'Jump to sections or open this guide.'],
          ['زر الدخول والتسجيل', 'ينقلك لصفحة تسجيل الدخول الموحد للمعلمين والإدارة.', 'Sign In Button', 'Opens unified login for teachers and admins.'],
          ['إنشاء حساب جديد', 'يبدأ خطوات تسجيل معلم جديد والتحقق من الهوية.', 'Register CTA', 'Starts teacher onboarding and ID upload.'],
          ['الكتاب التفاعلي', 'معاينة بصرية حية لمحتوى الملازم والامتحانات.', '3D Book', 'Interactive preview of booklet & exam spreads.'],
        ]),
        tipAr: 'احفظ رابط هذا الدليل في المفضلة للعودة لأي خطوة في أي وقت دون مغادرة عملك.',
        tipEn: 'Bookmark this manual to revisit any workflow instantly.',
      },
      {
        titleAr: 'خطوات إنشاء حساب معلم جديد (الاسم الرباعي)',
        titleEn: 'Creating a Teacher Account (Full Name Validation)',
        subAr: 'التأكد من صحة الاسم الرباعي، رقم الهاتف، البريد الإلكتروني، والجهة الأكاديمية.',
        subEn: 'Enter your legal full name, phone, email, and academic institution.',
        screen: 'register_form',
        bodyAr: [
          'افتح صفحة التسجيل واكتب اسمك الرباعي باللغة العربية (٤ كلمات صحيحة على الأقل)، ثم أدخل رقم الهاتف والبريد الإلكتروني وكلمة مرور قوية.',
          'اختر الجهة الأكاديمية (مدرسة / كلية / جامعة) وحدد التخصص واللغة المفضلة لواجهة المنصة.',
        ],
        bodyEn: [
          'Complete the four-part full name validation, active phone number, email address, and strong password.',
          'Select your school/college/university, teaching subject, and preferred interface language.',
        ],
        callouts: mkCallouts([
          ['عنوان نموذج التسجيل', 'جميع الحقول الأساسية مطلوبة لتأمين حسابك.', 'Form Header', 'All primary fields are required for account integrity.'],
          ['التحقق الفوري من الاسم', 'يرفض النظام الأسماء المختصرة لحماية موثوقية الحساب.', 'Name Check', 'Rejects incomplete names immediately.'],
          ['التحقق البشري الزمني', 'تحدٍ حسابي موقّع لمنع التسجيلات الوهمية.', 'Human Challenge', 'Time-signed check prevents automated sign-ups.'],
          ['زر إرسال الطلب', 'ينقل حسابك مباشرة إلى مرحلة المراجعة الإدارية.', 'Submit', 'Queues your application for admin review.'],
        ]),
        tipAr: 'استخدم بريداً إلكترونياً حقيقياً يمكنك الوصول إليه دائماً لتأمين استعادة كلمة المرور.',
        tipEn: 'Always use an active email address for account recovery.',
      },
      {
        titleAr: 'رفع صورة الهوية أو إثبات الصفة التعليمية',
        titleEn: 'Uploading Identity Verification Safely',
        subAr: 'المقاسات والصيغ المقبولة وكيف تحمي المنصة خصوصية مستنداتك.',
        subEn: 'Accepted formats, file limits, and strict private storage protection.',
        screen: 'id_upload',
        bodyAr: [
          'ارفع صورة واضحة للهوية أو كارنيه العمل بصيغة PNG أو JPEG أو WEBP وبحجم لا يتجاوز 5 ميجابايت.',
          'يتم حفظ الصورة في حاوية خاصة ومشفّرة لا يمكن لأي معلم آخر رؤيتها، وتُتاح للإدارة فقط لغرض الاعتماد.',
        ],
        bodyEn: [
          'Upload a clear PNG, JPEG, or WEBP document image (max 5 MB).',
          'Files are stored in a private bucket visible exclusively to you and platform administrators.',
        ],
        callouts: mkCallouts([
          ['منطقة رفع المستند', 'اسحب الملف مباشرة أو اضغط لاختياره من جهازك.', 'Dropzone', 'Drag and drop or select from disk.'],
          ['تخزين خاص ومؤمّن', 'معزولة تماماً عن باقي حسابات المنصة.', 'Private Storage', 'Strictly isolated from other users.'],
        ]),
        tipAr: 'احرص على أن تكون الإضاءة جيدة وبيانات البطاقة واضحة لتسريع قبول طلبك.',
        tipEn: 'Clear, glare-free photos speed up approval.',
      },
      {
        titleAr: 'شاشة انتظار الموافقة وتحديث الحالة',
        titleEn: 'Pending Review Screen & Status Refresh',
        subAr: 'ماذا يحدث بعد إرسال الطلب وحتى تفعيل حسابك بالكامل.',
        subEn: 'What to expect while your account is verified.',
        screen: 'pending_approval',
        bodyAr: [
          'فور إرسال طلبك تُفتح لك صفحة مستقلة تعرض بياناتك وحالة المراجعة الحالية مع مؤشر المراحل (تم الإرسال ← جاري الفحص ← التفعيل).',
          'يبقى الوصول إلى لوحة الامتحانات والمكتبات مغلقاً مؤقتاً حتى تعتمد الإدارة حسابك.',
        ],
        bodyEn: [
          'After submitting, a dedicated status page shows your progress from Submitted → Reviewing → Approved.',
          'Workspace tools unlock automatically the moment administration approves your profile.',
        ],
        callouts: mkCallouts([
          ['مؤشر الحالة', 'يتابع مرحلة فحص بياناتك من الإدارة.', 'Status Badge', 'Reflects live review stage.'],
          ['زر تحديث الحالة', 'يتحقق فوراً من موافقة الإدارة دون إعادة الدخول.', 'Refresh Button', 'Rechecks approval status instantly.'],
        ]),
        tipAr: 'لا حاجة لإنشاء حساب مكرر — استخدم زر تحديث الحالة في نفس الصفحة.',
        tipEn: 'Do not create duplicate accounts; simply click Check Status.',
      },
      {
        titleAr: 'حالات الرفض أو الإيقاف المؤقت وكيفية التعامل معها',
        titleEn: 'Rejected or Suspended Account States',
        subAr: 'قراءة سبب الإدارة والحفاظ على كافة أعمالك محفوظة بأمان.',
        subEn: 'Understanding admin notes and data preservation rules.',
        screen: 'rejected_banned',
        bodyAr: [
          'في حال رُفض الطلب أو جرى إيقاف الحساب مؤقتاً، يعرض النظام لك السبب الذي كتبته الإدارة بوضوح تام.',
          'تُغلق واجهات العمل لحماية المنصة ولكن تظل جميع أسئلتك ومجلداتك وملازمك محفوظة دون حذف.',
        ],
        bodyEn: [
          'If a request is rejected or suspended, the exact reason provided by administration is displayed clearly.',
          'Your exams, booklets, and question bank stay safely preserved.',
        ],
        callouts: mkCallouts([
          ['تنبيه السبب الإداري', 'يوضح لك الإجراء المطلوب لمعالجة الملاحظة.', 'Admin Reason', 'States the exact fix needed.'],
        ]),
        tipAr: 'راجع وضوح صورة الهوية وصحة الاسم الرباعي إذا طُلب منك إعادة الإرسال.',
        tipEn: 'Verify ID clarity and legal name match if resubmitting.',
      },
      {
        titleAr: 'تسجيل الدخول الموحد واستعادة كلمة المرور',
        titleEn: 'Unified Sign In & Password Recovery',
        subAr: 'الدخول الآمن للمعلمين والإدارة واستمرارية الجلسة بعد تحديث الصفحة.',
        subEn: 'Fast login and persistent workspace route across page reloads.',
        screen: 'login_reset',
        bodyAr: [
          'يدخل المعلمون ومديرو المنصة من نفس بوابة الدخول الموحدة باستخدام البريد الإلكتروني وكلمة المرور.',
          'تحفظ المنصة موقعك الحالي تلقائياً بحيث عند عمل تحديث (F5) تعود لنفس الصفحة والمذكرة التي كنت تعمل عليها.',
        ],
        bodyEn: [
          'Teachers and administrators authenticate through one unified sign-in screen.',
          'Your current page and booklet tab are remembered automatically across browser refreshes.',
        ],
        callouts: mkCallouts([
          ['نموذج الدخول', 'يتحقق من دور الحساب ويوجهك تلقائياً للوحتك.', 'Sign In Form', 'Routes you automatically based on role.'],
        ]),
        tipAr: 'يمكنك التواصل مع الإدارة لإعادة تعيين كلمة المرور إذا فقدت الوصول لبريدك.',
        tipEn: 'Platform admins can assist with emergency password resets.',
      },
      {
        titleAr: 'التحقق البشري وحماية الحساب من المحاولات الوهمية',
        titleEn: 'Human Verification & Anti-Abuse Guard',
        subAr: 'كيف تحافظ المنصة على سرعة وأمان الخدمة للجميع.',
        subEn: 'How timed challenges protect real educators.',
        screen: 'register_form',
        bodyAr: [
          'كل تحدٍ حسابي في صفحة التسجيل مرتبط بتوقيت صلاحية محدد من الخادم لمنع البرامج الآلية.',
          'إذا انتهت مهلة التحدي، يُولّد لك تحدٍ جديد تلقائياً دون فقدان ما كتبته.',
        ],
        bodyEn: [
          'Each math verification prompt is time-signed server-side to block automated abuse.',
          'Expired prompts refresh cleanly without clearing your form inputs.',
        ],
        callouts: mkCallouts([
          ['صلاحية التحدي', 'موقّع زمنياً لمرة واحدة فقط.', 'Signed Token', 'Valid once for a short window.'],
        ]),
        tipAr: 'تأكد من كتابة الرقم فقط داخل خانة الإجابة دون مسافات أو رموز.',
        tipEn: 'Enter the numeric answer only without extra characters.',
      },
      {
        titleAr: 'اختيار لغة الواجهة واللهجة المناسبة لك',
        titleEn: 'Choosing Interface Language & Dialect',
        subAr: 'عربي فصحى، مصري مبسّط، أو إنجليزي — مع استقلالية تامة عن لغة الكتب والامتحانات.',
        subEn: 'Pick your UI language independently from exam/booklet document language.',
        screen: 'landing_home',
        bodyAr: [
          'يتيح لك مبدّل اللغة في الشريط العلوي التبديل الفوري بين العربية الفصحى واللهجة المصرية المبسطة واللغة الإنجليزية.',
          'يمكنك مثلاً تصفح المنصة بالعربية بينما تنشئ مذكرة كاملة باللغة الإنجليزية أو الإيطالية من اليسار لليمين.',
        ],
        bodyEn: [
          'Switch between Arabic, Egyptian Arabic, and English UI anytime from the header.',
          'Your UI preference stays fully independent from the language/direction of your exams and booklets.',
        ],
        callouts: mkCallouts([
          ['مبدّل اللغة', 'يغيّر اتجاه الواجهة ومصطلحاتها فوراً.', 'Language Switch', 'Switches interface RTL/LTR live.'],
        ]),
        tipAr: 'هذا الفصل يسمح لمعلمي اللغات الأجنبية بإدارة عملهم بسهولة فائقة.',
        tipEn: 'Foreign language teachers benefit from independent UI and document directions.',
      },
      {
        titleAr: 'الوضع الفاتح والوضع الداكن لراحة العين',
        titleEn: 'Light & Dark Appearance Modes',
        subAr: 'بدّل بين المظهر السماوي الفاتح والمظهر الليلي الداكن مع بقاء ورق الطباعة A4 أبيض نقياً.',
        subEn: 'Comfortable screen themes while keeping A4 paper pure white for printing.',
        screen: 'dashboard_overview',
        bodyAr: [
          'تم تصميم الوضع الفاتح بوضوح عالٍ للعمل النهاري والوضع الداكن المريح لجلسات التأليف المسائية.',
          'مهما كان مظهر الشاشة، تبقى صفحات الامتحانات والملازم A4 بخلفية بيضاء نقية تطابق الطباعة الحقيقية.',
        ],
        bodyEn: [
          'Toggle cleanly between crisp bright daylight mode and comfortable dark mode.',
          'Printable A4 exams and booklets always render on pure white paper regardless of screen theme.',
        ],
        callouts: mkCallouts([
          ['مفتاح المظهر', 'يحفظ اختيارك تلقائياً على نفس الجهاز.', 'Theme Toggle', 'Persisted automatically per browser.'],
        ]),
        tipAr: 'استخدم الوضع الداكن عند الكتابة لساعات طويلة ليلاً لتقليل إجهاد العين.',
        tipEn: 'Use Dark Mode for long evening authoring sessions.',
      },
      {
        titleAr: 'قائمة فحص البداية السريعة لأول يوم لك',
        titleEn: 'First-Day Quick Start Checklist',
        subAr: 'خمس خطوات عملية لإنجاز أول امتحان أو ملزمة احترافية في دقائق.',
        subEn: 'Five simple steps to ship your first exam or booklet in minutes.',
        screen: 'dashboard_overview',
        bodyAr: [
          '١) اضبط اسمك وشعار مؤسستك في الإعدادات. ٢) أنشئ أول مجلد امتحان أو افتح مكتبة الملازم. ٣) أضف أسئلتك أو فقرات الشرح.',
          '٤) راجع توزيع الصفحات والترويسة المستقلة. ٥) صدّر النماذج المتكافئة ومفتاح الإجابة أو الملزمة بصيغة PDF أو Word.',
        ],
        bodyEn: [
          '1) Set your logo & institution name. 2) Create your first exam folder or booklet. 3) Add questions or content.',
          '4) Check live pagination and headers. 5) Export balanced versions, answer keys, or booklets as PDF/DOCX.',
        ],
        callouts: mkCallouts([
          ['جاهزية الحساب', 'يفتح لك كل أدواتك بمجرد تفعيل الإدارة.', 'Ready State', 'All features unlock upon approval.'],
        ]),
        tipAr: 'ابدأ بامتحان صغير من 5 أسئلة لتجربة خوارزمية النماذج ومفتاح الإجابة فوراً.',
        tipEn: 'Start with a 5-question test exam to experience version generation fast.',
      },
    ],
  },
  {
    id: 'ch02_dashboard_folders',
    code: '02',
    color: '#059669',
    tabBg: '#059669',
    tabLabelAr: 'اللوحة والمجلدات',
    tabLabelEn: 'Dashboard',
    titleAr: 'لوحة المعلم، الإحصائيات، ومجلدات الامتحانات',
    titleEn: 'Teacher Dashboard, Analytics & Exam Folders',
    summaryAr: 'إدارة كل امتحاناتك في مجلدات منظمة، مراقبة إحصائيات بنك الأسئلة، والاستيراد الجماعي.',
    summaryEn: 'Manage exam folders, analyze Bloom difficulty stats, and bulk-import questions from Excel/CSV.',
    topics: [
      {
        titleAr: 'جولة في لوحة المعلم الرئيسية (نظرة عامة)',
        titleEn: 'Overview Dashboard Tour',
        subAr: 'قراءة العدادات السريعة وأحدث الامتحانات والوصول للمكتبات.',
        subEn: 'Quick metrics, recent exams, and sidebar shortcuts.',
        screen: 'dashboard_overview',
        bodyAr: [
          'تعرض الصفحة الرئيسية للوحة المعلم إجمالي مجلدات الامتحانات وعدد الأسئلة في بنكك والمذكرات المحفوظة والمكتبات المفعّلة.',
          'من القائمة الجانبية يمكنك التنقل بضغطة واحدة بين المجلدات وبنك الأسئلة والدليل ومتجر المكتبات والإعدادات.',
        ],
        bodyEn: [
          'See exam counts, question bank size, saved booklets, and installed lab shortcuts at a glance.',
          'Navigate instantly across folders, bank, store, guide, and preferences from the sidebar.',
        ],
        callouts: mkCallouts([
          ['بطاقات الإحصائيات', 'تتحدث تلقائياً مع كل سؤال أو امتحان تضيفه.', 'Live Counters', 'Update instantly as you build.'],
          ['تحليل الأسئلة', 'يكشف توازن الصعوبة ومستويات التفكير.', 'Analytics', 'Reveals difficulty and cognitive balance.'],
        ]),
        tipAr: 'كل معلم يرى بياناته فقط بفضل العزل الأمني الكامل.',
        tipEn: 'Your dashboard data is strictly isolated to your account.',
      },
      {
        titleAr: 'لوحة الإحصائيات البصرية وتصنيف بلوم',
        titleEn: 'Visual Statistics & Bloom Taxonomy Panel',
        subAr: 'قياس توزيع الأسئلة بين سهل ومتوسط وصعب ومهارات التفكير العليا.',
        subEn: 'Measure question distribution by difficulty, Bloom level, and type.',
        screen: 'stats_bloom',
        bodyAr: [
          'توضح لك الرسوم البيانية نسب الأسئلة السهلة والمتوسطة والصعبة، وتوزيعها عبر مستويات بلوم الستة (تذكر، فهم، تطبيق، تحليل، تقويم، إبداع).',
          'يساعدك ذلك على إعداد امتحانات متوازنة تحقق المواصفات القياسية لورقة الامتحان.',
        ],
        bodyEn: [
          'Visual bars highlight Easy/Medium/Hard ratios and Bloom taxonomy coverage.',
          'Use these metrics to ensure every exam satisfies balanced academic standards.',
        ],
        callouts: mkCallouts([
          ['توزيع الصعوبة', 'أشرطة لونية واضحة لقياس توازن الامتحان.', 'Difficulty Bars', 'Verify balanced challenge quickly.'],
        ]),
        tipAr: 'يُنصح أن يشكل المستوى المتوسط نحو ٤٠–٥٠٪ من إجمالي درجات الامتحان.',
        tipEn: 'Aim for roughly 40–50% medium-difficulty items in balanced exams.',
      },
      {
        titleAr: 'عرض وتنظيم مجلدات الامتحانات',
        titleEn: 'Organizing Exam Folders',
        subAr: 'كل امتحان في مجلد مستقل بلونه ومادته وصفه وزمنه ودرجته الكلية.',
        subEn: 'Keep each exam in its own color-coded folder with metadata.',
        screen: 'folders_grid',
        bodyAr: [
          'تظهر امتحاناتك على شكل بطاقات واضحة تبرز المادة والصف/الفرقة والزمن والدرجة الكلية وعدد النماذج المحفوظة.',
          'يمكنك البحث الفوري أو استنساخ أي مجلد بالكامل لعمل امتحان دور ثانٍ أو اختبار تجريبي.',
        ],
        bodyEn: [
          'Each exam card displays subject, grade, duration, target marks, question count, and saved versions.',
          'Search instantly or clone an entire folder for retakes or practice sets.',
        ],
        callouts: mkCallouts([
          ['إنشاء امتحان جديد', 'يفتح صفحة كاملة لضبط بيانات المجلد وأقسامه.', 'New Exam', 'Launches folder setup form.'],
          ['شريط الدرجة الكلية', 'يوضح لك كم درجة أُضيفت مقارنة بالمجموع المستهدف.', 'Marks Progress', 'Shows authored vs. target marks.'],
        ]),
        tipAr: 'ميّز كل مرحلة دراسية أو فصل بلون مختلف لتسهيل الوصول البصري السريع.',
        tipEn: 'Assign distinct folder colors per grade or term.',
      },
      {
        titleAr: 'إنشاء مجلد امتحان جديد وتحديد الأقسام',
        titleEn: 'Creating a New Exam Folder & Sections',
        subAr: 'تخصيص الاسم والزمن والدرجة واللغة وتقسيم الأسئلة إلى أقسام.',
        subEn: 'Configure title, duration, target marks, direction, and sections.',
        screen: 'create_folder',
        bodyAr: [
          'حدد اسم الامتحان، المادة، المرحلة/الصف، الزمن، الدرجة الكلية، لغة الورقة (RTL أو LTR)، ووصف المجلد.',
          'أنشئ أقسام الامتحان (مثل: القسم الأول: اختر، القسم الثاني: مقالي) لتسهيل الخلط المنظم داخل كل قسم.',
        ],
        bodyEn: [
          'Set exam title, subject, grade, duration, target marks, and writing direction.',
          'Define exam sections so version shuffling stays strictly inside each section.',
        ],
        callouts: mkCallouts([
          ['الأقسام', 'تضمن عدم اختلاط الأسئلة المقالية مع الاختيارية.', 'Sections', 'Preserve logical grouping while shuffling.'],
        ]),
        tipAr: 'تستطيع تعديل الأقسام أو إضافة قسم جديد في أي وقت حتى بعد كتابة الأسئلة.',
        tipEn: 'Sections remain editable anytime during authoring.',
      },
      {
        titleAr: 'مساحة العمل داخل مجلد الامتحان والزر العائم',
        titleEn: 'Inside an Exam Folder & Floating Add Bar',
        subAr: 'إدارة الأسئلة وإعادة الترتيب والسحب المباشر من البنك.',
        subEn: 'Manage questions, reorder smoothly, and access quick actions while scrolling.',
        screen: 'folder_workspace',
        bodyAr: [
          'يعرض الشريط العلوي مجموع الدرجات الحالية مقابل الدرجة الكلية مع أزرار مباشرة لمصمم A4 ومولّد النماذج والطباعة.',
          'يبقى شريط إضافة السؤال العائم متاحاً أثناء التمرير لإضافة سؤال جديد أو استيراد أسئلة من بنكك في لحظة.',
        ],
        bodyEn: [
          'The top bar tracks current marks against the goal with one-click jumps to A4 Design and Version Generation.',
          'A sticky action bar stays reachable on long exams for instant question creation.',
        ],
        callouts: mkCallouts([
          ['ملخص الدرجات', 'يتحول للأخضر عند اكتمال الدرجة المستهدفة.', 'Marks Meter', 'Highlights when total marks match target.'],
        ]),
        tipAr: 'استخدم أزرار التحريك السريع لتغيير ترتيب الأسئلة قبل الطباعة النهائية.',
        tipEn: 'Use quick move buttons or drag to finalize question sequence.',
      },
      {
        titleAr: 'استكمال الدرجات الناقصة تلقائياً من البنك',
        titleEn: 'Smart Marks Completion from Question Bank',
        subAr: 'ترشيح أسئلة مطابقة لعدد الدرجات المتبقية لإكمال الامتحان بضغطة زر.',
        subEn: 'Auto-fill remaining marks with matched bank questions.',
        screen: 'question_bank',
        bodyAr: [
          'إذا كان مجموع أسئلتك الحالية أقل من الدرجة الكلية المطلوبة، تقترح المنصة أسئلة مناسبة من بنكك تسد الفارق تماماً.',
          'اختر الأسئلة المطلوبة أو اعتمد الاقتراح لإضافة الدرجات وإكمال الامتحان في ثوانٍ.',
        ],
        bodyEn: [
          'When total marks fall short of the target, the platform surfaces bank items that close the exact gap.',
          'Review suggestions and append them to the folder in one click.',
        ],
        callouts: mkCallouts([
          ['اقتراحات مطابقة', 'مفلترة حسب الدرجة المتبقية والمادة.', 'Matched Items', 'Filtered by remaining marks and subject.'],
        ]),
        tipAr: 'كلما أثريت بنك الأسئلة بوسوم واضحة زادت دقة الاقتراحات.',
        tipEn: 'Rich tags improve suggestion relevance over time.',
      },
      {
        titleAr: 'استنساخ مجلد امتحان لنسخة تجريبية أو دور ثانٍ',
        titleEn: 'Duplicating an Entire Exam Folder',
        subAr: 'إنشاء نسخة كاملة بكل الأسئلة والأقسام والقالب دون التأثير على الأصل.',
        subEn: 'Clone exams safely without modifying the original copy.',
        screen: 'folders_grid',
        bodyAr: [
          'بضغطة واحدة يمكنك استنساخ أي امتحان كامل مع إعداداته لتعديله سريعاً لامتحان الشهر التالي أو الدور الثاني.',
          'يمكنك بعد ذلك استبدال بعض الأسئلة فقط وتوليد نماذج جديدة تماماً.',
        ],
        bodyEn: [
          'Duplicate any existing exam folder with all sections, questions, and styling preserved.',
          'Swap selected items to produce fresh term papers effortlessly.',
        ],
        callouts: mkCallouts([
          ['نسخة مستقلة', 'أي تعديل في النسخة لا يؤثر على المجلد الأصلي.', 'Independent Copy', 'Changes stay isolated from the original.'],
        ]),
        tipAr: 'أضف تاريخ النسخة أو عبارة «تجريبي» في اسم المجلد المستنسخ للتمييز الواضح.',
        tipEn: 'Append term or date tags to cloned exam names.',
      },
      {
        titleAr: 'الاستيراد الجماعي للأسئلة عبر Excel وCSV',
        titleEn: 'Bulk Import via Excel & CSV',
        subAr: 'رفع عشرات الأسئلة دفعة واحدة مع معاينة الجدول قبل الحفظ.',
        subEn: 'Upload dozens of prepared rows with live preview validation.',
        screen: 'bulk_import',
        bodyAr: [
          'حمّل ملف القالب الجاهز، اكتب أسئلتك واختياراتك والدرجة والإجابة الصحيحة في Excel ثم ارفعه أو الصق البيانات.',
          'اعرض جدول المعاينة للتحقق من سلامة الأعمدة قبل اعتماد الاستيراد إلى مجلد الامتحان أو البنك.',
        ],
        bodyEn: [
          'Download the sample CSV template, populate rows in Excel, and upload or paste directly.',
          'Validate every row inside the preview table before committing to your folder.',
        ],
        callouts: mkCallouts([
          ['معاينة الجدول', 'تكتشف أي حقول ناقصة قبل الحفظ.', 'Validation Grid', 'Flags missing marks or answers early.'],
        ]),
        tipAr: 'احفظ ملف Excel بترميز UTF-8 للحفاظ على الحروف العربية والتشكيل سليماً.',
        tipEn: 'Save CSV files as UTF-8 to preserve Arabic and accented characters.',
      },
      {
        titleAr: 'البحث السريع والفلترة داخل مجلداتك',
        titleEn: 'Fast Search & Multi-Facet Filtering',
        subAr: 'الوصول لأي امتحان خلال ثانية بالاسم أو المادة أو الصف.',
        subEn: 'Filter folders instantly by subject, grade, or title.',
        screen: 'folders_grid',
        bodyAr: [
          'كلما زاد عدد امتحاناتك عبر الفصول الدراسية، يتيح لك شريط البحث والفلاتر الوصول السريع للمجلد المطلوب.',
          'يمكنك أيضاً الفلترة بين الامتحانات العربية والإنجليزية أو حسب نوع المادة.',
        ],
        bodyEn: [
          'Use instant keyword search and metadata filters to locate past papers fast.',
          'Combine language and grade filters as your archive grows.',
        ],
        callouts: mkCallouts([
          ['بحث فوري', 'يعمل أثناء الكتابة دون إعادة تحميل الصفحة.', 'Instant Filter', 'Updates live as you type.'],
        ]),
        tipAr: 'وحّد طريقة تسمية امتحاناتك مثل: [المادة] - [الصف] - [الفصل/الشهر].',
        tipEn: 'Follow a consistent naming pattern: [Subject] - [Grade] - [Term].',
      },
    ],
  },
  {
    id: 'ch03_question_editor',
    code: '03',
    color: '#0B4CE6',
    tabBg: '#0B4CE6',
    tabLabelAr: 'محرر الأسئلة',
    tabLabelEn: 'Questions',
    titleAr: 'محرر الأسئلة الشامل (+26 نوع سؤال)',
    titleEn: 'Full-Page Question Authoring (26+ Types)',
    summaryAr: 'بناء كافة أنواع الأسئلة بالمحرر الغني والمعادلات والصور وقطع الفهم ومعايير التصحيح.',
    summaryEn: 'Author 26+ question types with rich formatting, KaTeX math, images, passages, and rubrics.',
    topics: [
      {
        titleAr: 'نظرة واقعية على صفحة تحرير السؤال الشاملة',
        titleEn: 'Realistic Walkthrough of the Question Editor',
        subAr: 'أين تكتب السؤال، تدرج المعادلات، تضيف الصور، وتحدد الإجابة والدرجة.',
        subEn: 'Full anatomy of the toolbar, stem editor, options, and rubric sidebar.',
        screen: 'question_editor_real',
        bodyAr: [
          'تمنحك صفحة تحرير السؤال مساحة عمل كاملة دون نوافذ ضيقة، بحيث ترى التنسيق والمعادلات والاختيارات معاً بوضوح.',
          'في الجانب الأيمن تضبط الصعوبة ومستوى بلوم والدرجة ومعيار التصحيح الإلزامي قبل الحفظ.',
        ],
        bodyEn: [
          'The full-page editor gives generous space for stems, equations, options, and grading notes side by side.',
          'Set difficulty, marks, and mandatory model answer rubric in the adjacent inspector.',
        ],
        callouts: mkCallouts([
          ['شريط التنسيق الغني', 'خطوط، ألوان، جداول، محاذاة، وقوائم.', 'Rich Toolbar', 'Typography, tables, alignment & lists.'],
          ['صندوق المعادلات', 'معاينة فورية لرموز الرياضيات والعلوم.', 'Equation Box', 'Live math/science formula rendering.'],
          ['بطاقات الاختيارات', 'حدد الإجابة الصحيحة وأرفق صورة لكل اختيار.', 'Option Cards', 'Mark correct choice & attach images.'],
          ['إعدادات الدرجة والحل', 'الصعوبة والدرجة ومعيار التصحيح الإلزامي.', 'Rubric Sidebar', 'Difficulty, marks & answer rubric.'],
        ]),
        tipAr: 'لا يُحفظ أي سؤال دون إجابة نموذجية لضمان توليد مفاتيح إجابة كاملة دائماً.',
        tipEn: 'Mandatory model answers guarantee complete answer keys automatically.',
      },
      {
        titleAr: 'اختيار نوع السؤال من بين أكثر من 26 نوعاً',
        titleEn: 'Choosing from 26+ Question Types',
        subAr: 'اختر من متعدد، صح وخطأ، أكمل، مقالي، توصيل، ترتيب، تصنيف، قواعد، برمجة...',
        subEn: 'MCQ, True/False, Fill-in, Essay, Matching, Ordering, Grammar, Code & more.',
        screen: 'question_types',
        bodyAr: [
          'يوفر المحرر بناة متخصصة لكل نوع سؤال: الاختيار من متعدد (مفرد أو متعدد)، صح وخطأ، أكمل الفراغ، مقالي قصير وطويل، مقارنة، ترجمة، قواعد وإعراب، برمجة، وتحليل جداول.',
          'بمجرد اختيار النوع تتغير حقول الإدخال تلقائياً لتناسب طبيعة السؤال بدقة.',
        ],
        bodyEn: [
          'Specialized builders adapt automatically to MCQ, True/False, Essay, Matching, Ordering, Translation, Grammar, and Code questions.',
          'Every type includes print-ready A4 layout rules and answer key formatting.',
        ],
        callouts: mkCallouts([
          ['قائمة الأنواع', 'مصنفة لتسريع اختيار النمط المناسب لمادتك.', 'Type Picker', 'Organized by assessment style.'],
          ['نموذج الإجابة', 'يتكيّف تلقائياً مع نوع السؤال المختار.', 'Answer Key', 'Matches the selected question structure.'],
        ]),
        tipAr: 'أضف وسوماً (Tags) مثل «الوحدة 1» أو «مراجعة نهائية» لتسهيل استرجاع السؤال لاحقاً.',
        tipEn: 'Add concise tags so you can filter and reuse items across exams.',
      },
      {
        titleAr: 'محرر النصوص الغني والجداول والمحاذاة',
        titleEn: 'Rich Text Formatting, Tables & Alignment',
        subAr: 'تحكم كامل في الخطوط والتظليل والأسس والقوائم والفقرات ثنائية الاتجاه.',
        subEn: 'Fonts, highlights, sub/superscripts, tables, and inline RTL/LTR spans.',
        screen: 'question_editor_real',
        bodyAr: [
          'يدعم المحرر التنسيق الغامق والمائل والتسطير المتعدد الأشكال (مفرد، مزدوج، متقطع، متموج)، والأس العلوي والسفلي للصيغ الكيميائية مثل H₂O و SO₄²⁻.',
          'يمكنك عزل كلمة إنجليزية أو معادلة LTR داخل سطر عربي RTL دون أي تداخل في الترتيب.',
        ],
        bodyEn: [
          'Apply bold, italic, multi-style underlines, highlights, superscript/subscript, and customizable tables.',
          'Isolate inline LTR terms inside RTL paragraphs (and vice versa) cleanly.',
        ],
        callouts: mkCallouts([
          ['أدوات التنسيق', 'تراجع وإعادة ومسح التنسيق بضغطة زر.', 'Formatting Bar', 'Undo, redo & clean formatting reset.'],
        ]),
        tipAr: 'استخدم زر «مقطع LTR» داخل الفقرات العربية عند كتابة المصطلحات الأجنبية أو الأرقام المركبة.',
        tipEn: 'Use Inline LTR spans whenever embedding formulas or foreign phrases.',
      },
      {
        titleAr: 'كتابة المعادلات الرياضية والفيزيائية والكيميائية (KaTeX)',
        titleEn: 'Writing Scientific Equations with KaTeX',
        subAr: 'كسور، جذور، تكامل، مجموع، رموز يونانية، وأسهم التفاعل الكيميائي.',
        subEn: 'Fractions, roots, integrals, sums, Greek symbols & reaction arrows.',
        screen: 'math_katex',
        bodyAr: [
          'افتح لوحة المعادلات من المحرر واختر من الرموز السريعة (كسر، جذر، تكامل، نهايات، أسس) أو اكتب صيغة LaTeX مباشرة.',
          'تُعرض المعاينة الفورية أسفل الحقل مباشرة وتُطبع بدقة متناهية على ورق A4.',
        ],
        bodyEn: [
          'Open the equation drawer to insert ready templates or type raw LaTeX with live preview.',
          'Rendered equations stay vector-sharp at any print zoom.',
        ],
        callouts: mkCallouts([
          ['معاينة فورية', 'تتحقق من شكل المعادلة قبل إدراجها.', 'Live Preview', 'Verify typography before inserting.'],
        ]),
        tipAr: 'يمكنك لصق معادلة جاهزة داخل أي جزء من نص السؤال أو داخل الاختيارات.',
        tipEn: 'Equations work seamlessly inside stems, options, and solutions.',
      },
      {
        titleAr: 'إرفاق الصور في رأس السؤال وداخل كل اختيار',
        titleEn: 'Attaching Images in Stems & Individual Options',
        subAr: 'مثالي لمواد العلوم والرياضيات والجغرافيا والاختبارات المصورة.',
        subEn: 'Essential for diagrams, maps, circuits, and visual MCQs.',
        screen: 'mcq_images',
        bodyAr: [
          'يمكنك إرفاق صورة توضيحية في رأس السؤال أو رفع صورة مستقلة داخل كل اختيار من اختيارات (أ، ب، ج، د).',
          'يدعم المحرر أيضاً لصق لقطة شاشة مباشرة من الحافظة باستخدام Ctrl+V أو سحب ملف الصورة وإفلاته.',
        ],
        bodyEn: [
          'Attach visuals to the main stem or upload a separate image inside each individual choice.',
          'Paste screenshots straight with Ctrl+V or drag image files onto the editor.',
        ],
        callouts: mkCallouts([
          ['صور الاختيارات', 'تبقى ملتصقة باختيارها الصحيح عند الخلط.', 'Bound Images', 'Stay locked to the right option when shuffled.'],
        ]),
        tipAr: 'استخدم صوراً واضحة بخلفية بيضاء للحصول على أفضل جودة طباعة على A4.',
        tipEn: 'Clean white-background diagrams yield crispest printed exams.',
      },
      {
        titleAr: 'أسئلة التوصيل والترتيب التسلسلي والتصنيف',
        titleEn: 'Matching, Ordering & Categorization Builders',
        subAr: 'عمودان متقابلان للتوصيل، عناصر قابلة للترتيب، أو مجموعات تصنيف.',
        subEn: 'Clean two-column matching, sequence ordering, and grouping layouts.',
        screen: 'question_types',
        bodyAr: [
          'أضف أزواج العمود (أ) والعمود (ب) وسيقوم النظام بترتيبها وخلط العمود الثاني تلقائياً مع تحديث مفتاح الإجابة.',
          'تُطبع هذه الأسئلة داخل جداول منظمة ومريحة لقراءة الطالب.',
        ],
        bodyEn: [
          'Define Column A & B pairs; shuffling automatically re-maps the official answer key.',
          'Printed outputs use balanced, readable A4 grid tables.',
        ],
        callouts: mkCallouts([
          ['ربط المفتاح', 'يتحدث تلقائياً بعد كل عملية خلط.', 'Auto Key Sync', 'Answer key updates on every shuffle.'],
        ]),
        tipAr: 'يمكنك إضافة عنصر زائد (مشتت) في العمود الثاني لرفع مستوى التحدي.',
        tipEn: 'Add an extra distractor item in Column B for higher challenge.',
      },
      {
        titleAr: 'أسئلة القطعة ودراسة الحالة (Parent-Child)',
        titleEn: 'Reading Passages & Case Studies (Parent-Child)',
        subAr: 'اكتب القطعة مرة واحدة وأضف تحتها عدداً غير محدود من الأسئلة الفرعية.',
        subEn: 'Write one shared passage and attach unlimited sub-questions underneath.',
        screen: 'passage_case',
        bodyAr: [
          'لا تحتاج لتكرار قطعة القراءة أو دراسة الحالة مع كل سؤال؛ اكتبها بالأعلى وأضف تحتها أسئلة فرعية (اختر، صح وخطأ، مقالي) بدرجة وإجابة مستقلة لكل فرع.',
          'عند توليد النماذج المختلفة تحافظ خوارزمية الخلط على تماسك القطعة مع أسئلتها الفرعية معاً دون انفصال.',
        ],
        bodyEn: [
          'Author a passage or clinical case once and attach MCQ, True/False, or Essay sub-questions below it.',
          'Constrained shuffling keeps every passage permanently attached to its child items.',
        ],
        callouts: mkCallouts([
          ['كتلة موحدة', 'لا تنفصل القطعة عن أسئلتها أثناء الخلط.', 'Atomic Block', 'Passage stays bound during shuffling.'],
        ]),
        tipAr: 'تستطيع إعطاء كل سؤال فرعي درجة مختلفة ويُجمع إجمالي القطعة تلقائياً.',
        tipEn: 'Sub-question marks sum automatically into the folder total.',
      },
      {
        titleAr: 'أسئلة الرسم والمخططات والأسطر الفارغة',
        titleEn: 'Drawing Boxes & Lined Answer Spaces',
        subAr: 'تحكم دقيق بارتفاع صندوق الرسم بالمليمتر أو عدد أسطر إجابة الطالب.',
        subEn: 'Specify exact drawing-box height in mm or ruled writing lines.',
        screen: 'question_types',
        bodyAr: [
          'في الأسئلة المقالية أو مسائل الهندسة والعلوم حدد عدد الأسطر الفارغة لإجابة الطالب أو ارتفاع صندوق الرسم بالمليمتر.',
          'تُحسب هذه المساحة بدقة ضمن خوارزمية توزيع صفحات A4 دون قص أو ترحيل عشوائي.',
        ],
        bodyEn: [
          'Set ruled student answer lines or drawing canvas heights in exact millimeters.',
          'Pagination accounts for reserved writing space automatically.',
        ],
        callouts: mkCallouts([
          ['مساحة محفوظة', 'تُحسب بدقة بالملليمتر على ورقة A4.', 'Exact mm Height', 'Measured directly in pagination.'],
        ]),
        tipAr: 'في مسائل الإثبات الهندسي استخدم صندوق رسم بارتفاع ٤٥–٦٠ مم.',
        tipEn: 'Allow 45–60 mm height for proof or free-body diagrams.',
      },
      {
        titleAr: 'نموذج الإجابة الإلزامي ومعيار توزيع الدرجات (Rubric)',
        titleEn: 'Mandatory Model Answer & Grading Rubric',
        subAr: 'توثيق خطوات الحل الجزئية لإصدار كتيب إجابة دقيق وموحّد.',
        subEn: 'Record partial-credit steps to generate reliable grading keys.',
        screen: 'rubric_answer',
        bodyAr: [
          'أضف الإجابة النموذجية الكاملة مع خانة اختيارية لمعيار توزيع الدرجات لكل خطوة في المسألة أو المقال.',
          'تُجمع كافة النماذج تلقائياً في كتيب مفتاح الإجابة المنفصل A4 المرافق لكل نسخة امتحان.',
        ],
        bodyEn: [
          'Document the official answer plus optional step-by-step rubric points.',
          'Everything compiles directly into the separate A4 Answer Key booklet.',
        ],
        callouts: mkCallouts([
          ['توزيع الدرجات', 'يسهل توحيد التصحيح بين أكثر من مصحح.', 'Fair Grading', 'Standardizes scoring across graders.'],
        ]),
        tipAr: 'كلما كان معيار التصحيح أوضح زادت دقة وسرعة تصحيح الأسئلة المقالية.',
        tipEn: 'Clear rubrics cut essay grading time dramatically.',
      },
      {
        titleAr: 'إدارة بنك الأسئلة العام والنسخ بضغطة واحدة',
        titleEn: 'Master Question Bank & One-Click Reuse',
        subAr: 'أرشيف دائم لجميع أسئلتك مع بحث فوري وفلترة متقدمة.',
        subEn: 'Permanent archive searchable by type, difficulty, subject & tags.',
        screen: 'question_bank',
        bodyAr: [
          'كل سؤال تنشئه يُحفظ في بنك الأسئلة الخاص بك ليمكنك إعادة استخدامه في أي امتحان أو مذكرة مستقبلاً.',
          'ابحث بالكلمات المفتاحية أو فلتر بالصعوبة والمادة والنوع، ثم انسخ السؤال مباشرة إلى المجلد المطلوب.',
        ],
        bodyEn: [
          'Every authored question is archived inside your private Question Bank for endless reuse.',
          'Filter by subject, tag, difficulty, or type and push to any exam folder or booklet.',
        ],
        callouts: mkCallouts([
          ['إعادة الاستخدام', 'ادفع أي سؤال لمجلد امتحان أو ملزمة فوراً.', 'One-Click Push', 'Reuse seamlessly across exams and booklets.'],
        ]),
        tipAr: 'بنك أسئلتك خاص بك تماماً ولا يظهر لأي معلم آخر على المنصة.',
        tipEn: 'Your bank stays 100% private to your account.',
      },
    ],
  },
  {
    id: 'ch04_a4_designer',
    code: '04',
    color: '#D97706',
    tabBg: '#D97706',
    tabLabelAr: 'مصمم A4',
    tabLabelEn: 'A4 Designer',
    titleAr: 'مصمم الورقة الرسمية A4 والترقيم التلقائي',
    titleEn: 'Official A4 Template Designer & Pagination',
    summaryAr: 'تصميم ترويسة رسمية، بيانات الطالب، الإطارات، العلامة المائية، ورمز QR مع معاينة حية.',
    summaryEn: 'Split-screen A4 layout controls, frames, watermarks, QR stamps, and automatic pagination.',
    topics: [
      {
        titleAr: 'واجهة مصمم القالب الرسمي A4 (شاشة مقسّمة)',
        titleEn: 'Split-Screen A4 Designer Overview',
        subAr: 'عدّل أي خيار وشاهد انعكاسه الفوري على الورقة الرسمية.',
        subEn: 'Adjust settings on one side and preview print-exact A4 sheets on the other.',
        screen: 'a4_designer',
        bodyAr: [
          'يجمع مصمم القالب كل إعدادات الشكل الرسمي في لوحة منظمة بجانب معاينة فورية مطابقة للطباعة الحقيقية (210 × 297 مم).',
          'لن تحتاج لضبط الهوامش أو فواصل الصفحات يدوياً؛ المحرك يحسب ارتفاع كل سؤال تلقائياً.',
        ],
        bodyEn: [
          'Controls sit beside a live 210 × 297 mm A4 sheet mirroring the final PDF output.',
          'Automatic height calculation prevents awkward mid-question splits.',
        ],
        callouts: mkCallouts([
          ['أدوات القالب', 'الترويسة، الشعار، الإطار، والترقيم.', 'Controls', 'Headers, logo, borders & numbering.'],
          ['المعاينة الحية', 'تتحدث فور كل نقرة.', 'Live Sheet', 'Reflects every change instantly.'],
        ]),
        tipAr: 'احفظ أفضل تصميم كقالب افتراضي من الإعدادات ليطبق على كل امتحاناتك القادمة.',
        tipEn: 'Save your favorite preset once for all future exams.',
      },
      {
        titleAr: 'ترويسة المربعات الحرة وشعار المؤسسة',
        titleEn: 'Flexible Header Boxes & Institution Logo',
        subAr: 'أضف أو احذف أي خانة (يمين / وسط / يسار) مع وسم السرية.',
        subEn: 'Add/remove free header boxes, logos, and official labels.',
        screen: 'header_student_boxes',
        bodyAr: [
          'تحكم في مربعات الترويسة العلوية بالكامل: المادة، الزمن، الدرجة، اسم المدرسة أو الكلية، أو أي عبارة رسمية أخرى.',
          'ارفع شعار مؤسستك وتحكم في حجمه وموضعه ووسم النموذج (نموذج أ / سري / نهائي).',
        ],
        bodyEn: [
          'Customize left, center, and right header cells freely for school, course, time, and marks.',
          'Upload your institutional crest and toggle confidentiality stamps.',
        ],
        callouts: mkCallouts([
          ['مرونة كاملة', 'لا قوالب جامدة — أضف واحذف أي مربع.', 'Flexible Grid', 'Add or delete any header cell.'],
        ]),
        tipAr: 'استخدم شعاراً بصيغة PNG شفافة لمظهر رسمي أنيق على الورقة.',
        tipEn: 'Transparent PNG logos blend cleanest on A4 headers.',
      },
      {
        titleAr: 'بيانات الطالب الاختيارية (نقاط أو مربعات جلوس)',
        titleEn: 'Customizable Student Information Fields',
        subAr: 'شغّلها أو أخفها، وحدد عرض كل خانة وشكلها.',
        subEn: 'Toggle fields, seat-number digit boxes, dotted lines & column widths.',
        screen: 'header_student_boxes',
        bodyAr: [
          'يمكنك إظهار خانات اسم الطالب ورقم الجلوس والشعبة والقاعة أو إخفاؤها بالكامل.',
          'اختر لكل خانة: سطر منقط فارغ، مربعات مستقلة لأرقام الجلوس، أو قيمة مكتوبة مسبقاً.',
        ],
        bodyEn: [
          'Include or hide student name, seat number, section, and hall fields freely.',
          'Choose dotted lines, individual digit boxes, or pre-filled labels.',
        ],
        callouts: mkCallouts([
          ['تخصيص العرض', 'نصف أو ثلث أو كامل عرض الصفحة.', 'Field Width', 'Full, half, or third-row sizing.'],
        ]),
        tipAr: 'مربعات رقم الجلوس تمنع أخطاء القراءة أثناء اللجان والكنترول.',
        tipEn: 'Digit boxes keep seat numbers legible during grading.',
      },
      {
        titleAr: 'الإطارات الرسمية الخمسة وأنماط الترقيم التلقائي',
        titleEn: 'Official Borders & Automatic Page Numbering',
        subAr: 'اختر إطار الورقة وشكل ترقيم الصفحات (صفحة 1 من 3، Page 1 of 3...).',
        subEn: 'Formal borders paired with dynamic pagination styles.',
        screen: 'frames_numbering',
        bodyAr: [
          'بدّل بين الإطار المزدوج الكلاسيكي، المفرد الأكاديمي، الوزاري المزخرف، الحديث، أو بدون إطار.',
          'اختر شكل ترقيم الصفحات ليُحدّث تلقائياً مهما أضفت أو حذفت أسئلة.',
        ],
        bodyEn: [
          'Pick classic double, academic single, ornate ministerial, modern, or borderless frames.',
          'Page counters recalculate automatically whenever questions move.',
        ],
        callouts: mkCallouts([
          ['ترقيم ذكي', 'يتحدث تلقائياً دون أي تعديل يدوي.', 'Auto Counter', 'Always accurate after edits.'],
        ]),
        tipAr: 'للطباعة الاقتصادية استخدم الإطار المفرد مع تقليل الحبر.',
        tipEn: 'Minimal single frames conserve toner on large print runs.',
      },
      {
        titleAr: 'العلامة المائية ورمز QR والتذييل الثلاثي',
        titleEn: 'Watermarks, QR Seal & 3-Slot Footer',
        subAr: 'حماية الهوية البصرية وإضافة توقيع المصحح وعبارة التوفيق.',
        subEn: 'Anti-copy watermarks, encrypted QR metadata & footer signatures.',
        screen: 'watermark_qr',
        bodyAr: [
          'فعّل علامة مائية مائلة أو متكررة أو شعاراً شفافاً واضبط درجة شفافيتها بحيث لا تزاحم نص الأسئلة.',
          'يحمل رمز QR بيانات النسخة والبذرة الفريدة للتحقق السريع، مع 3 خانات تذييل لتوقيع المصحح ولجنة الامتحانات.',
        ],
        bodyEn: [
          'Apply diagonal or tiled text/logo watermarks with tunable opacity.',
          'Embed version-specific QR verification codes plus three official footer slots.',
        ],
        callouts: mkCallouts([
          ['رمز التحقق QR', 'يربط كل ورقة بمفتاح إجابتها الدقيق.', 'QR Link', 'Identifies exact form version.'],
        ]),
        tipAr: 'حافظ على شفافية العلامة المائية بين 5% و12% لسهولة القراءة بعد التصوير الضوئي.',
        tipEn: 'Keep watermark opacity between 5% and 12% for crisp photocopies.',
      },
      {
        titleAr: 'نظام العمود الواحد والعمودين والقوالب الدولية (LTR)',
        titleEn: '1-Column vs 2-Column & International LTR Forms',
        subAr: 'توفير الورق وتنسيق امتحانات الإنجليزي واللغات والاختبارات المضغوطة.',
        subEn: 'Compact two-column papers and left-to-right layouts.',
        screen: 'a4_designer',
        bodyAr: [
          'يمكنك تقسيم الأسئلة إلى عمودين لتوفير عدد الأوراق في اختبارات الاختيار من متعدد واللغات.',
          'عند اختيار قالب دولي (LTR) يتحول كل شيء من اليسار لليمين تلقائياً مع مسميات Subject وClass.',
        ],
        bodyEn: [
          'Switch MCQ-heavy tests to two columns to cut sheet count in half.',
          'International LTR presets align every label and margin left-to-right automatically.',
        ],
        callouts: mkCallouts([
          ['توفير الطباعة', 'مفيد للاختبارات الشهرية والقصيرة.', 'Paper Saver', 'Great for quizzes and MCQs.'],
        ]),
        tipAr: 'للمسائل الطويلة والمعادلات المعقدة يُفضّل دائماً نظام العمود الواحد.',
        tipEn: 'Use single column for proofs and long word problems.',
      },
      {
        titleAr: 'التحكم الدقيق في فواصل الصفحات وارتفاع A4',
        titleEn: 'Manual Page Breaks & Smart Height Estimation',
        subAr: 'إبقاء السؤال كاملاً في نفس الصفحة أو عزله في صفحة مستقلة.',
        subEn: 'Force new pages before complex items or isolate standalone questions.',
        screen: 'frames_numbering',
        bodyAr: [
          'يقيس المحرك ارتفاع الترويسة والنصوص والصور والاختيارات وأسطر الإجابة بالمليمتر قبل التوزيع.',
          'ويمكنك يدوياً تفعيل «بدء صفحة جديدة قبل هذا السؤال» متى شئت.',
        ],
        bodyEn: [
          'Millimeter-accurate height estimation fits headers, options, images, and lines inside 297 mm.',
          'Toggle "Start new page before" on any item whenever needed.',
        ],
        callouts: mkCallouts([
          ['دقة المليمتر', 'لا توجد صفحات شبه فارغة أو أسئلة مقطوعة.', 'mm Precision', 'No clipped stems or orphan headers.'],
        ]),
        tipAr: 'فعّل «صفحة مستقلة» لأسئلة القطع الطويلة أو مسائل الرسم الهندسي الكبيرة.',
        tipEn: 'Isolate lengthy reading passages on dedicated sheets.',
      },
      {
        titleAr: 'تعليمات الامتحان المنسقة قبل الأسئلة',
        titleEn: 'Optional Exam Instructions Block',
        subAr: 'كتابة إرشادات واضحة للطلاب مع إمكانية إظهارها أو إخفائها.',
        subEn: 'Rich instructions box placed cleanly above the first section.',
        screen: 'header_student_boxes',
        bodyAr: [
          'اكتب تعليمات مثل «ممنوع استخدام الآلة الحاسبة» أو «أجب عن جميع الأسئلة في الورقة نفسها» مع تنسيق غامق ومميز.',
          'يمكن إخفاء الصندوق تماماً في الاختبارات القصيرة لتوفير المساحة.',
        ],
        bodyEn: [
          'Add formatted student rules directly beneath the header block.',
          'Hide instructions in short pop quizzes to maximize question space.',
        ],
        callouts: mkCallouts([
          ['تحكم سريع', 'إظهار أو إخفاء بضغطة واحدة.', 'Quick Toggle', 'Show or hide anytime.'],
        ]),
        tipAr: 'اجعل التعليمات قصيرة في 2–3 نقاط واضحة ليقرأها الطالب بسرعة.',
        tipEn: 'Keep instructions to 2–3 scannable lines.',
      },
      {
        titleAr: 'ضبط الخطوط والأرقام (عربي ٠١٢٣ / دولي 0123)',
        titleEn: 'Typography & Numeral System Controls',
        subAr: 'اختيار خط واضح وموحّد ونظام الأرقام الملائم لكل مادة.',
        subEn: 'Select crisp fonts and Arabic-Indic vs Western numerals.',
        screen: 'a4_designer',
        bodyAr: [
          'تحكم في نوع الخط وحجمه الأساسي وتباعد الأسطر ليتناسب مع المرحلة العمرية (خط أكبر للمرحلة الابتدائية).',
          'بدّل بنقرة بين الأرقام العربية (٠١٢٣) والأرقام الدولية (0123) حسب سياسة المادة.',
        ],
        bodyEn: [
          'Adjust font family, base point size, and line height for primary through university grades.',
          'Toggle Arabic-Indic vs Western digits effortlessly.',
        ],
        callouts: mkCallouts([
          ['مقروئية الطباعة', 'مناسبة لتصوير المدارس والجامعات.', 'Print Clarity', 'Optimized for school copiers.'],
        ]),
        tipAr: 'استخدم حجماً بين 11pt و13pt لراحة قراءة الطلاب في لجان الامتحان.',
        tipEn: '11–13pt offers ideal legibility under exam room lighting.',
      },
    ],
  },
  {
    id: 'ch05_versions_export',
    code: '05',
    color: '#7C3AED',
    tabBg: '#7C3AED',
    tabLabelAr: 'النماذج والتصدير',
    tabLabelEn: 'Versions',
    titleAr: 'مولّد النماذج المتكافئة ومفاتيح الإجابة والتصدير',
    titleEn: 'Version Generator, Answer Keys & Export',
    summaryAr: 'توليد نماذج (أ، ب، ج، د) أو (A, B, C, D) متكافئة مع حارس منع الأنماط وتصدير PDF وWord.',
    summaryEn: 'Deterministic shuffling, Anti-Streak Guard, equivalence tables, PDF & DOCX export.',
    topics: [
      {
        titleAr: 'اختيار عدد النماذج والتسميات (أ، ب، ج / A, B, C / مخصصة)',
        titleEn: 'Version Count & Custom Labels',
        subAr: 'توليد حتى 6–20 نموذجاً متكافئاً بتسميات عربية أو إنجليزية أو رقمية.',
        subEn: 'Generate multiple forms with Arabic, Latin, numeric, or custom names.',
        screen: 'version_generator',
        bodyAr: [
          'حدد عدد النماذج المطلوبة واختر نمط التسمية: (أ، ب، ج، د)، (A, B, C, D)، (1, 2, 3)، أو أي مسميات مخصصة.',
          'يحمل كل نموذج بذرة توليد فريدة (Seed) تضمن إمكانية إعادة إنتاجه بنفس الترتيب تماماً.',
        ],
        bodyEn: [
          'Choose form count and naming scheme (A/B/C, أ/ب/ج, 1/2/3, or custom).',
          'Each version keeps a deterministic seed so it can always be reproduced identically.',
        ],
        callouts: mkCallouts([
          ['تكافؤ مضمون', 'نفس عدد الأسئلة والدرجة الكلية في كل نموذج.', 'Parity Check', 'Identical marks & item counts across forms.'],
        ]),
        tipAr: 'إذا كان امتحانك مقالياً بالكامل دون اختيارات، سيخلط النظام ترتيب الأسئلة بذكاء دون عرض خيار خلط الاختيارات.',
        tipEn: 'Essay-only exams skip option shuffling automatically.',
      },
      {
        titleAr: 'خوارزمية الخلط المقيّد (Constrained Fisher-Yates)',
        titleEn: 'Constrained Shuffling Algorithm',
        subAr: 'تبديل الأسئلة داخل أقسامها وتبديل الاختيارات دون كسر قطع الفهم.',
        subEn: 'Shuffles safely within sections while keeping passages atomic.',
        screen: 'version_generator',
        bodyAr: [
          'اختر استراتيجية التوليد: تبديل ترتيب الأسئلة فقط، تبديل الاختيارات فقط، الاثنين معاً، أو الاستبدال المكافئ من البنك.',
          'تضمن الخوارزمية بقاء كل قطعة فهم مرتبطة بأسئلتها الفرعية وبقاء كل صورة ملتصقة بخيارها.',
        ],
        bodyEn: [
          'Pick Question-only, Option-only, Combined, or Equivalent Bank Replacement strategies.',
          'Passages and attached images never detach from their owners.',
        ],
        callouts: mkCallouts([
          ['استراتيجيات مرنة', 'متكيفة تلقائياً مع طبيعة امتحانك.', 'Adaptive Modes', 'Tailored to your question types.'],
        ]),
        tipAr: 'لا تستخدم خلط الاختيارات في أسئلة تحتوي على خيار «جميع ما سبق» أو ثبت الخيار الأخير.',
        tipEn: 'Be mindful when mixing choices that reference "All of the above".',
      },
      {
        titleAr: 'حارس منع الأنماط المتوقعة (Anti-Streak Guard)',
        titleEn: 'Anti-Streak Answer Pattern Guard',
        subAr: 'يكسر تكرار نفس رمز الإجابة الصحيحة ثلاث مرات متتالية تلقائياً.',
        subEn: 'Breaks repetitive answer runs like A-A-A automatically.',
        screen: 'anti_streak',
        bodyAr: [
          'بعد خلط الاختيارات تفحص المنصة تسلسل الإجابات الصحيحة، وإذا وجدت 3 إجابات متتالية بنفس الرمز (أ-أ-أ) تعيد توزيع الموضع فوراً.',
          'هذا يمنحك امتحانات عادلة ومريحة ومحصنة ضد التخمين النمطي.',
        ],
        bodyEn: [
          'Detects streaks of 3 identical consecutive correct letters and redistributes safely.',
          'Ensures natural, unbiased answer distributions on every version.',
        ],
        callouts: mkCallouts([
          ['حماية التوزيع', 'يُفعّل تلقائياً مع كل عملية توليد.', 'Auto Guard', 'Runs silently during generation.'],
        ]),
        tipAr: 'يمكنك مراجعة جدول التكافؤ أسفل المولّد للتحقق من توازن الإجابات.',
        tipEn: 'Review the parity table below to inspect final answer balance.',
      },
      {
        titleAr: 'جدول التحقق من التكافؤ بين جميع النماذج',
        titleEn: 'Cross-Version Equivalence Table',
        subAr: 'تأكيد رياضي لتساوي الدرجة الكلية وعدد الأسئلة ومستوى الصعوبة.',
        subEn: 'Verify identical marks, count, and difficulty balance across all forms.',
        screen: 'version_generator',
        bodyAr: [
          'قبل الطباعة راجع جدول التحقق الذي يقارن كل النماذج جنباً إلى جنب من حيث العدد والدرجات وتوزيع الصعوبة.',
          'يظهر مؤشر أخضر يؤكد جاهزية الحزمة للطباعة والتوزيع.',
        ],
        bodyEn: [
          'Side-by-side matrix verifies total marks, question counts, and difficulty spread.',
          'Green checkmarks confirm the exam set is ready to print.',
        ],
        callouts: mkCallouts([
          ['مقارنة شاملة', 'أمان تام للجان الكنترول والمراقبة.', 'Control Ready', 'Gives exam committees total confidence.'],
        ]),
        tipAr: 'صدّر جدول التكافؤ ضمن ملف أرشيف الامتحان للرجوع إليه عند المراجعة.',
        tipEn: 'Keep the summary alongside your archived official keys.',
      },
      {
        titleAr: 'كتيب مفتاح الإجابة المنفصل A4',
        titleEn: 'Separate Official Answer Key Booklet',
        subAr: 'نموذج إجابة رسمي مستقل لكل نسخة مع معايير التصحيح.',
        subEn: 'Dedicated printable A4 answer key matched to every generated form.',
        screen: 'answer_key_export',
        bodyAr: [
          'بدّل بين تبويب «ورقة الأسئلة» وتبويب «مفتاح الإجابة» لمعاينة كتيب الحل المنفصل لكل نموذج على حدة.',
          'يتضمن الكتيب جدول الرموز السريعة وإجابات المقال ومعايير توزيع الدرجات (Rubric).',
        ],
        bodyEn: [
          'Switch between Question Paper and Answer Key tabs per version.',
          'Includes quick letter matrices plus full essay rubrics.',
        ],
        callouts: mkCallouts([
          ['مطابقة 100%', 'رمز QR يضمن مطابقة النسخة والمفتاح.', 'Exact Match', 'QR prevents grading-key mix-ups.'],
        ]),
        tipAr: 'اطبع مفتاح الإجابة على ورق بلون مختلف لتمييزه بسهولة داخل الكنترول.',
        tipEn: 'Print keys on tinted paper for instant visual separation.',
      },
      {
        titleAr: 'الطباعة المباشرة وحفظ PDF عالي الدقة',
        titleEn: 'Print-Exact PDF Export',
        subAr: 'أبعاد A4 قياسية بدون قص أو تشويه للخطوط والمعادلات.',
        subEn: 'Vector-crisp A4 PDFs with accurate borders and fonts.',
        screen: 'answer_key_export',
        bodyAr: [
          'اضغط زر الطباعة / حفظ PDF لتصدير الورقة الرسمية بالأبعاد القياسية A4 وجودة متناهية للخطوط والصور والمعادلات.',
          'اختر «بلا هوامش إضافية» و«الرسومات الخلفية» في نافذة الطباعة لأفضل نتيجة.',
        ],
        bodyEn: [
          'Export crisp print-ready A4 PDFs preserving equations, borders, and QR seals.',
          'Enable background graphics and disable extra browser margins.',
        ],
        callouts: mkCallouts([
          ['تصدير سريع', 'ملف مستقل لكل نموذج أو حزمة كاملة.', 'Clean PDF', 'Single or batch version export.'],
        ]),
        tipAr: 'جرّب معاينة الصفحة الأخيرة قبل الطباعة الجماعية للتأكد من توازن التذييل.',
        tipEn: 'Check the last page footer before running full class copies.',
      },
      {
        titleAr: 'تصدير ملف Word قابل للتعديل (.docx)',
        titleEn: 'Editable Word (.docx) Export',
        subAr: 'الحصول على نسخة Word احترافية متوافقة مع اتجاه RTL وLTR.',
        subEn: 'Download structured editable .docx preserving tables & direction.',
        screen: 'answer_key_export',
        bodyAr: [
          'عند رغبتك في مشاركة ملف قابل للتعديل مع قسمك أو طباعته خارجياً، صدّر الامتحان مباشرة بصيغة .docx.',
          'يحافظ التصدير على اتجاه النص العربي والإنجليزي والجداول والصور والمعادلات.',
        ],
        bodyEn: [
          'Generate clean editable Word files preserving RTL/LTR direction, tables, and embedded images.',
          'Ideal for institutional submission requirements.',
        ],
        callouts: mkCallouts([
          ['توافق كامل', 'يعمل بسلاسة مع البرامج المكتبية.', 'Open Format', 'Opens cleanly in desktop editors.'],
        ]),
        tipAr: 'احفظ نسخة JSON احتياطية دائماً للرجوع للتعديل داخل المنصة بسهولة.',
        tipEn: 'Keep a JSON backup if you plan to re-shuffle later.',
      },
      {
        titleAr: 'البذرة الحتمية (Mulberry32 + FNV-1a) والتحقق عبر QR',
        titleEn: 'Deterministic Seeds & QR Traceability',
        subAr: 'إعادة توليد نفس الامتحان بعد أشهر بنفس الترتيب الدقيق.',
        subEn: 'Reproduce any historical exam version identically from its seed.',
        screen: 'watermark_qr',
        bodyAr: [
          'تعتمد المنصة على توليد أرقام عشوائية حتمية بحيث ينتج عن نفس البذرة نفس الترتيب تماماً في أي وقت.',
          'يُشفّر معرّف النموذج داخل رمز QR على الورقة لمنع اختلاط النماذج أثناء التصحيح.',
        ],
        bodyEn: [
          'Deterministic Mulberry32 + FNV-1a seeding reproduces identical shuffles anytime.',
          'QR codes encode version metadata for rock-solid control room verification.',
        ],
        callouts: mkCallouts([
          ['شفرة فريدة', 'تتغير مع كل نسخة أو إعادة توليد.', 'Unique Seed', 'Distinct fingerprint per form.'],
        ]),
        tipAr: 'دوّن رقم البذرة في محضر الكنترول كمرجع رسمي.',
        tipEn: 'Record the seed code in your exam log for audit trails.',
      },
    ],
  },
  {
    id: 'ch06_booklets_studio',
    code: '06',
    color: '#0D9488',
    tabBg: '#0D9488',
    tabLabelAr: 'الملازم والكتب',
    tabLabelEn: 'Booklets',
    titleAr: 'مكتبة المذكرات والملازم الاحترافية (دليل شامل)',
    titleEn: 'Booklets, Books & Slides Studio (Complete Guide)',
    summaryAr: 'تصميم ملازم فاخرة (10 إلى 100+ صفحة) بأي لغة واتجاه وترويسات مستقلة و164 غلافاً.',
    summaryEn: 'Author 10–100+ page luxury booklets with 164 covers, independent headers & multilingual tools.',
    topics: [
      {
        titleAr: 'نظرة شاملة على واجهة تأليف الملازم والكتب',
        titleEn: 'Booklet Studio Workspace Overview',
        subAr: 'صفحة كتابة كاملة، شريط تحكم أنيق، ومعرض عينات بصرية فوري.',
        subEn: 'Unobstructed live page canvas, collapsible ribbons & visual style gallery.',
        screen: 'booklet_studio_real',
        bodyAr: [
          'يفصل الاستوديو بين ٥ تبويبات كاملة: كتابة المحتوى، الأغلفة والمظهر، الضبط والإعدادات، الحماية والتصدير، والمعاينة والطباعة.',
          'أثناء الكتابة يمكنك إخفاء كل الأشرطة الجانبية بوضع «تركيز» لرؤية الورقة بالكامل بوضوح تام.',
        ],
        bodyEn: [
          'Five full-screen tabs keep Content Writing, Design, Page Setup, Protection/Export, and Preview spacious and clutter-free.',
          'Activate Focus Mode to maximize the live paper view while writing.',
        ],
        callouts: mkCallouts([
          ['الشريط العلوي', 'تبديل RTL/LTR، التراجع، التكبير، ووضع التركيز.', 'Top Bar', 'Direction, Undo/Redo, Zoom & Focus.'],
          ['الورقة الرئيسية', 'ترويسة مستقلة لكل درس ومحتوى منسق بالكامل.', 'Live Sheet', 'Independent header & rich blocks.'],
          ['شريط الصفحات', 'تنقل فوري بين أي صفحة أو فصل داخل المذكرة.', 'Page Strip', 'Jump directly to any page or unit.'],
        ]),
        tipAr: 'يتم حفظ رقم الصفحة التي تقف عندها بحيث يعيدك تحديث الصفحة (F5) إليها فوراً.',
        tipEn: 'Your active page index persists across browser refreshes.',
      },
      {
        titleAr: 'تصفح 164 غلافاً احترافياً لكل المواد والمراحل',
        titleEn: 'Browsing 164 Covers Across Every Subject',
        subAr: 'رياضيات، علوم، لغات، أزهر، قانون، هندسة، طب، وثقافة عامة.',
        subEn: 'STEM, Languages, Humanities, Azhar, Medical, Law & custom cover uploads.',
        screen: 'booklet_covers',
        bodyAr: [
          'اختر غلافاً من بين 164 تصميماً مختلفاً تماماً (كلاسيكي، جامعي، حديث، هندسي، تراثي، ومصمم للغات) أو ارفع غلافك الخاص.',
          'تحكم في العنوان، اسم المادة، المرحلة، السنة الدراسية، الشعار، والغلاف الخلفي ببيانات التواصل والكعب.',
        ],
        bodyEn: [
          'Select from 164 distinct cover templates spanning every academic and vocational discipline, or upload custom artwork.',
          'Customize series labels, logos, editions, spine widths, and back-cover contact details.',
        ],
        callouts: mkCallouts([
          ['تنوع غير مكرر', 'كل غلاف بهوية لونية وهندسية مستقلة.', 'Distinct Styles', 'Unique layout & color harmonies.'],
        ]),
        tipAr: 'فعّل الغلاف الخلفي مع رمز QR ليظهر الكتاب بمظهر المطبوعات التجارية الفاخرة.',
        tipEn: 'Enable back cover + QR badge for bookstore-grade polish.',
      },
      {
        titleAr: 'الكتابة الحرة المباشرة داخل الصفحة بدون إلزام',
        titleEn: 'Distraction-Free Direct Typing on the Page',
        subAr: 'اكتب بحرية بالكيبورد — بدون إجبارك على كلمة «تعريف» أو «شرح» أو عنوان.',
        subEn: 'Type freely with no forced "Definition/Explanation" badges or titles.',
        screen: 'booklet_inline',
        bodyAr: [
          'اضغط داخل أي فقرة للكتابة فوراً، أو اضغط في مساحة الكتابة الحرة أسفل الصفحة لإضافة نص مباشر على الورقة أو مربع نظيف بدون عنوان.',
          'يمكنك إخفاء الوسم التلقائي (تعريف/شرح) بنقرة واحدة، وتبقى حقول العنوان الاختياري مطوية حتى تطلبها.',
        ],
        bodyEn: [
          'Click any block or the dotted page footer area to type immediately.',
          'Toggle "Hide Auto Label" or "Direct on Page" freely — optional titles stay tucked away.',
        ],
        callouts: mkCallouts([
          ['كتابة مباشرة', 'حر على الصفحة أو داخل مربع منسق.', 'Direct / Boxed', 'Toggle between plain text and styled boxes.'],
        ]),
        tipAr: 'اضغط Esc في أي وقت للخروج السريع من وضع التحرير ورؤية الصفحة صافية.',
        tipEn: 'Press Esc to exit edit mode and inspect the clean layout.',
      },
      {
        titleAr: 'الترويسة المستقلة لكل درس / وحدة',
        titleEn: 'Independent Per-Lesson Running Headers',
        subAr: 'تعديل عنوان الدرس الثاني لا يغيّر صفحات الدرس الأول مطلقاً.',
        subEn: 'Each unit/lesson owns its own isolated header text, subtext & visibility.',
        screen: 'booklet_lesson_header',
        bodyAr: [
          'فوق كل صفحة محتوى يظهر شريط مخصص يتحكم في مسمى الوحدة وترويسة هذا الدرس فقط ونصه الجانبي وخيار إخفائها هنا.',
          'على عكس المحررات التقليدية التي تعمم الترويسة على كل الصفحات، هنا كل فصل مستقل تماماً.',
        ],
        bodyEn: [
          'Edit the unit number, running header text, side subtext, or hide the header for this specific lesson only.',
          'Lesson 2 never overwrites Lesson 1 headers.',
        ],
        callouts: mkCallouts([
          ['استقلالية تامة', 'كل وحدة لها عنوانها وترويستها الخاصة.', 'Isolated', 'Changes stay strictly inside this chapter.'],
        ]),
        tipAr: 'استخدم «إخفاء هنا» لصفحات الغلاف الداخلي أو الاختبارات المفتوحة داخل المذكرة.',
        tipEn: 'Hide headers cleanly on full-bleed worksheets or visual dividers.',
      },
      {
        titleAr: 'دعم جميع اللغات والاتجاهات ومسميات الوحدات الحرة',
        titleEn: 'Multilingual RTL/LTR & Custom Unit Terminology',
        subAr: 'اكتب بالعربية أو الإنجليزية أو الإيطالية أو الفرنسية أو الألمانية... بمسمى Unit / الفصل / الباب / Unità.',
        subEn: 'Author in any language & direction with fully customizable unit labels.',
        screen: 'booklet_multilang',
        bodyAr: [
          'اضغط زر «اللغة / الاتجاه / المسمى» في الأعلى أو من «الضبط والإعدادات» لتحديد لغة الكتاب واتجاهه (RTL أو LTR) ومسمى التقسيمات.',
          'يدعم النظام مسميات جاهزة وحرة: الفصل، الوحدة، الباب، الدرس، المحور، المحاضرة، Unit، Chapter، Module، Lesson، Unità، Unité، Kapitel، Unidad، وأي كلمة تكتبها، كما يدعم تبديل الاتجاه لكل فصل أو عنصر منفرد.',
        ],
        bodyEn: [
          'Decouple book language & RTL/LTR direction completely from your UI language.',
          'Pick preset or custom labels (Unit, Chapter, Module, Unità, Unité, Kapitel, الباب, الوحدة...) plus Western, Arabic, Roman, Ordinal, or Letter numbering.',
        ],
        callouts: mkCallouts([
          ['تحكم ثلاثي المستوى', 'على مستوى الكتاب كاملًا، أو الفصل، أو العنصر الواحد.', '3-Level Control', 'Book, chapter, or single-block direction.'],
        ]),
        tipAr: 'رائع لكتب اللغات الثنائية (شرح عربي RTL مع تمارين English/Italiano LTR في نفس الصفحة!).',
        tipEn: 'Ideal for bilingual workbooks mixing RTL notes with LTR exercises.',
      },
      {
        titleAr: 'نسخ وقص ولصق وسحب العناصر ولصق الصور مباشرة',
        titleEn: 'Copy, Cut, Paste, Drag-Drop & Ctrl+V Images',
        subAr: 'حرّك أي شرح أو سؤال أو جدول أو صورة لأي مكان أو لأي وحدة أخرى.',
        subEn: 'Reorder effortlessly, move across units, and paste screenshots directly.',
        screen: 'booklet_drag_clip',
        bodyAr: [
          'يمتلك كل عنصر محدد شريطاً سريعاً يضم مقبض السحب للترتيب، أزرار النسخ والقص، قائمة النقل لوحدة/درس آخر، تبديل RTL/LTR، والحذف.',
          'عند نسخ أي صورة أو لقطة شاشة اضغط Ctrl+V مباشرة في الصفحة (أو داخل المحرر) أو اسحبها من سطح المكتب لإدراجها فوراً.',
        ],
        bodyEn: [
          'Drag blocks via the grip handle to reorder, Copy/Cut/Paste anywhere via Ctrl+V, or move blocks directly into another chapter.',
          'Paste clipboard screenshots or drag desktop image files right onto any page.',
        ],
        callouts: mkCallouts([
          ['مرونة مطلقة', 'انقل أي محتوى بين الصفحات والفصول بثانية.', 'Total Mobility', 'Move content seamlessly anywhere in the book.'],
        ]),
        tipAr: 'يمكنك أيضاً ضبط عرض أي عنصر (100% / 66% / 50% / 33%) وموضعه (بداية / وسط / نهاية) من قائمة خصائص العنصر.',
        tipEn: 'Use Inspector width presets (100/66/50/33%) for magazine layouts.',
      },
      {
        titleAr: 'معرض العينات البصرية الحية للقوالب والزخارف',
        titleEn: 'Live Visual Style Sample Gallery',
        subAr: '30 مربع شرح، 40 قالب سؤال، 40 إطار صفحة، 16 عنوان، و26 شارة ترقيم.',
        subEn: 'Preview miniature rendered boxes, questions, frames, headings & badges live.',
        screen: 'booklet_styles',
        bodyAr: [
          'بدلاً من القوائم النصية الصماء، افتح زر «المظهر» لمشاهدة عينات حقيقية مصغّرة لجميع أشكال مربعات الشرح (30)، قوالب الأسئلة (40)، إطارات الصفحات (40)، العناوين (16)، وشارات الترقيم (26).',
          'اضغط على أي عينة لتطبيقها فوراً على العنصر المحدد فقط أو على الملزمة بالكامل.',
        ],
        bodyEn: [
          'Browse rendered visual thumbnails right inside the editor instead of guessing from dropdown names.',
          'Apply any style to the selected block alone or across the entire booklet.',
        ],
        callouts: mkCallouts([
          ['عينات حقيقية', 'تشاهد الشكل قبل وبعد التطبيق بلحظة.', 'Real Previews', 'Instant visual feedback before printing.'],
        ]),
        tipAr: 'يمكنك دمج أكثر من نمط مربع داخل نفس الدرس لتمييز القوانين عن الملاحظات والتحذيرات.',
        tipEn: 'Mix distinct box skins to separate formulas, warnings, and examples.',
      },
      {
        titleAr: 'صيغ الإخراج الست: A4 وA5 وB5 وشرائح 16:9 وورق التوزيع',
        titleEn: 'Six Output Formats from One Single Source',
        subAr: 'حوّل نفس المحتوى لملزمة أو كتيب جيب أو عرض بوربوينت أو ورق توزيع.',
        subEn: 'Switch between A4, A5 pocket, B5 textbook, 16:9 slides & handouts.',
        screen: 'booklet_formats',
        bodyAr: [
          'من تبويب «الضبط والإعدادات» بدّل بين: A4 للطباعة العادية، A5 للمراجعة السريعة، B5 للكتب الجامعية، شرائح عرض 16:9، أو ورق توزيع (2 أو 4 شرائح في الورقة).',
          'يعيد المحرك حساب التوزيع والترقيم تلقائياً وفق المقاس الجديد.',
        ],
        bodyEn: [
          'Re-publish the exact same booklet as A4, A5 pocket review, B5 textbook, 16:9 slide deck, or 2-up/4-up handouts.',
          'Margins, gutter binding, and page numbers adjust automatically.',
        ],
        callouts: mkCallouts([
          ['إعادة تنسيق آلية', 'لا تعيد الكتابة أبداً لكل مقاس.', 'Auto Reflow', 'One source powers all six formats.'],
        ]),
        tipAr: 'فعّل «الهوامش المتناوبة» عند الطباعة على الوجهين والتجليد بالسلك أو الغراء.',
        tipEn: 'Turn on alternating gutter margins for double-sided spiral or perfect binding.',
      },
      {
        titleAr: 'الفهارس التلقائية وحساب سمك الكعب للطباعة الاحترافية',
        titleEn: 'Auto Table of Contents & Live Spine Width',
        subAr: 'فهرس يقرأ أرقام الصفحات الحقيقية + علامات القص + سمك الكعب بالمليمتر.',
        subEn: 'Auto-synced TOC, list of figures, crop marks & GSM spine calculator.',
        screen: 'booklet_formats',
        bodyAr: [
          'تحدّث المنصة فهرس المحتويات بأرقام الصفحات الفعلية تلقائياً بمجرد إضافة أو نقل أي درس.',
          'وتحسب لك سمك كعب الكتاب بالمليمتر حسب عدد الصفحات ووزن الورق (70 / 80 / 100 / 120 جم).',
        ],
        bodyEn: [
          'TOC, figure lists, formula indices, and glossaries update page numbers live.',
          'Pre-press spine calculator estimates exact mm thickness from page count and paper GSM.',
        ],
        callouts: mkCallouts([
          ['جاهز للمطبعة', 'مقاسات دقيقة تقلل أخطاء التجليد.', 'Pre-Press Ready', 'Built for professional print shops.'],
        ]),
        tipAr: 'أرسل ملف PDF مع علامات القص عند الطباعة التجارية على مقاس كبير.',
        tipEn: 'Enable crop marks when sending full-bleed covers to a print house.',
      },
      {
        titleAr: 'وضع المادة الذكي وإضافة الأسئلة مباشرة من البنك',
        titleEn: 'Subject-Aware Toolbar & Question Bank Bridge',
        subAr: 'أدوات مخصصة للغات، أو العلمي والرياضيات، أو الأدبي والثقافي.',
        subEn: 'Focused insert buttons plus 1-click Question Bank embedding.',
        screen: 'booklet_inline',
        bodyAr: [
          'من شريط «أدوات الإضافة» اختر وضع مادتك (لغات / علمي ورياضيات / أدبي وثقافي / الكل) لتظهر لك أهم البلوكات مباشرة: مفردات، حوارات، أبيات شعر، خط زمني، معادلات، أو خطوات حل.',
          'كما يمكنك سحب أي سؤال من بنك الأسئلة ودمجه داخل المذكرة مع إضافة حلّه في ملحق الإجابات.',
        ],
        bodyEn: [
          'Toggle Language, STEM, Humanities, or All Tools to surface relevant educational blocks immediately.',
          'Pull any saved Question Bank item straight into your booklet exercises.',
        ],
        callouts: mkCallouts([
          ['تكامل كامل', 'لا تعيد كتابة أسئلتك مرتين بين الامتحان والملزمة.', 'Seamless Sync', 'Author once; publish in both exams and booklets.'],
        ]),
        tipAr: 'استخدم «نسخة المعلم» لإظهار الحلول والملاحظات الخاصة بك وإخفائها في «نسخة الطالب».',
        tipEn: 'Use Teacher Edition blocks to hide solutions in Student copies.',
      },
      {
        titleAr: 'حماية الملازم بالعلامة المائية المتغيرة والنسخ المدموغة',
        titleEn: 'Piracy Protection, Watermarks & Batch Stamping',
        subAr: 'توليد نسخ مدموغة باسم كل مركز أو مجموعة طلاب مع رمز تحقق QR.',
        subEn: 'Dynamic watermarks, recipient batch stamps & QR verification hashes.',
        screen: 'watermark_qr',
        bodyAr: [
          'احمِ تعبك العلمي بإضافة علامة مائية مائلة أو متكررة أو تذييل حقوق ملكية ورمز تسلسلي فريد لكل ملزمة.',
          'تتيح ميزة «النسخ المدموغة» طباعة نسخة تحمل اسم مستلمها لمنع التداول غير المصرح به.',
        ],
        bodyEn: [
          'Add customizable text/logo watermarks, serial codes, and copyright footers.',
          'Generate recipient-stamped batches linking every printed copy to its holder.',
        ],
        callouts: mkCallouts([
          ['حماية الحقوق', 'تحفظ ملكيتك الفكرية للملازم المدفوعة.', 'IP Guard', 'Protects paid teacher booklets from unauthorized sharing.'],
        ]),
        tipAr: 'احتفظ بنسخة JSON احتياطية قبل أي تعديل كبير عبر زر «هويتي / قوالبي / النسخ».',
        tipEn: 'Save named snapshots before major seasonal revisions.',
      },
      {
        titleAr: 'صفحات المسودات والرسوم البيانية وأوراق كورنيل',
        titleEn: 'Ruled, Grid, Dot-Grid & Cornell Notes Sheets',
        subAr: 'إضافة صفحات ملاحظات أو أوراق بيضاء أو مسودات في أي موضع بالملزمة.',
        subEn: 'Insert lined, graph, dotted, blank, or Cornell sheets anywhere.',
        screen: 'booklet_formats',
        bodyAr: [
          'أضف في بداية أو نهاية أي فصل صفحات مسطرة، مربعات رسم بياني، نقطية، أو تخطيط كورنيل لتدوين ملاحظات الطالب.',
          'تحكم في عدد التكرارات وتباعد السطور بالمليمتر بحرية كاملة.',
        ],
        bodyEn: [
          'Embed practice grids, lined writing pages, or Cornell cue sheets anywhere inside a booklet.',
          'Customize repeat counts and line spacing in exact millimeters.',
        ],
        callouts: mkCallouts([
          ['تكامل دراسي', 'تتحول الملزمة إلى كتاب + كراسة تدريبات معاً.', 'All-in-One', 'Combines textbook and workbook seamlessly.'],
        ]),
        tipAr: 'أضف صفحتي مربعات رسم بياني بعد دروس الدوال في مذكرات الرياضيات.',
        tipEn: 'Insert graph sheets right after graphing lessons.',
      },
      {
        titleAr: 'قوالب الصفحات الجاهزة (مقدمة، درس بمربعات، خاتمة)',
        titleEn: 'Whole-Page Starter Templates',
        subAr: 'إنشاء صفحة كاملة منسقة بنقرة واحدة لتوفير وقتك.',
        subEn: 'Drop in pre-structured intro, boxed lesson, or summary pages.',
        screen: 'booklet_styles',
        bodyAr: [
          'يمكنك إدراج صفحات كاملة مصممة مسبقاً لمقدمة المذكرة، خريطة المنهج، درس متكامل، مراجعة نهائية، أو خاتمة.',
          'كل جزء داخل الصفحة قابل للتعديل أو النقل أو الحذف بحرية تامة.',
        ],
        bodyEn: [
          'Add ready-made complete pages for introductions, course maps, boxed lessons, and conclusions.',
          'Every element remains 100% editable once inserted.',
        ],
        callouts: mkCallouts([
          ['بداية سريعة', 'يختصر ساعات من تنسيق الصفحة الأولى.', 'Time Saver', 'Skips blank-page friction.'],
        ]),
        tipAr: 'خصص صفحة المقدمة برسالة ترحيبية وخطة المذاكرة الأسبوعية لطلابك.',
        tipEn: 'Personalize the intro sheet with a study schedule.',
      },
      {
        titleAr: 'النسخ الاحتياطي وسجل الإصدارات وهويتك الخاصة',
        titleEn: 'Brand Kit, Custom Templates & Snapshots',
        subAr: 'احفظ ألوانك وشعارك وتوقيعك وقوالبك المفضلة لتطبيقها في ثوانٍ.',
        subEn: 'Reuse your institutional brand kit, saved blocks & version snapshots.',
        screen: 'teacher_settings',
        bodyAr: [
          'من نافذة «هويتي / قوالبي / النسخ» يمكنك حفظ طقم الهوية الخاص بك (الشعار، الألوان، الخط، بيانات التواصل، العلامة المائية).',
          'كما يمكنك استعادة أي لقطة سابقة من سجل النسخ المحفوظة بضغطة واحدة.',
        ],
        bodyEn: [
          'Store your signature colors, fonts, logos, contact lines, and watermarks in one reusable Brand Kit.',
          'Roll back to any saved snapshot whenever needed.',
        ],
        callouts: mkCallouts([
          ['توحيد الهوية', 'كل مذكراتك تحمل نفس الطابع المميز.', 'Brand Unity', 'Consistent visual identity across all publications.'],
        ]),
        tipAr: 'احفظ قوالبك المخصصة لمربعات الشرح لتكرارها في كل مذكرة جديدة دون إعادة تصميم.',
        tipEn: 'Save custom styled blocks to reuse across future books.',
      },
    ],
  },
  {
    id: 'ch07_stem_libraries',
    code: '07',
    color: '#E11D48',
    tabBg: '#E11D48',
    tabLabelAr: 'المكتبات التخصصية',
    tabLabelEn: 'Libraries',
    titleAr: 'متجر المكتبات التخصصية ومختبرات العلوم والرياضيات',
    titleEn: 'Add-on Libraries Store & STEM Labs',
    summaryAr: 'تفعيل المكتبات المناسبة لتخصصك فقط: الهندسة، الجبر، الفيزياء، الكيمياء، والمكتبات القادمة.',
    summaryEn: 'Install specialized CAD modules: Plane Geometry, Algebra, Physics, Chemistry & roadmap labs.',
    topics: [
      {
        titleAr: 'كيف يعمل متجر المكتبات والتثبيت والإزالة',
        titleEn: 'Installing & Managing Add-on Libraries',
        subAr: 'ثبّت فقط ما تحتاجه لتظل قائمتك الجانبية خفيفة ومرتبة.',
        subEn: 'Activate only modules matching your subject to keep your workspace focused.',
        screen: 'libraries_store',
        bodyAr: [
          'يعرض متجر المكتبات كل مكتبة مع معاينة بصرية لمحتواها، عدد القوالب الجاهزة، الفئة المستهدفة، وزر معاينة التفاصيل.',
          'عند تثبيت أي مكتبة تظهر فوراً في قائمتك الجانبية وتندمج مع محرر الأسئلة والمذكرات.',
        ],
        bodyEn: [
          'Each card displays a live vector preview, preset count, audience scope, and interactive Preview modal.',
          'Installed libraries appear immediately in your sidebar and embed straight into exams and booklets.',
        ],
        callouts: mkCallouts([
          ['معاينة قبل التثبيت', 'اطلع على كل الإمكانيات قبل إضافتها لحسابك.', 'Preview First', 'Inspect sample capabilities before installing.'],
        ]),
        tipAr: 'يمكنك إزالة أي مكتبة لاحقاً بسهولة للحفاظ على ترتيب مساحة عملك.',
        tipEn: 'Uninstall unused libraries anytime from the store.',
      },
      {
        titleAr: 'مكتبة الهندسة المستوية (+430 نموذجاً هندسياً)',
        titleEn: 'Plane Geometry Lab (430+ Presets)',
        subAr: 'فيثاغورس، إقليدس، طاليس، الدوائر المتداخلة والمتماسة، والمضلعات.',
        subEn: 'Interactive CAD presets with Arabic & English labels.',
        screen: 'plane_geometry',
        bodyAr: [
          'تتيح تحريك الرؤوس بالماوس، تبديل الأرقام العربية (٠١٢٣) والإنجليزية (0123)، وإضافة علامات القائمة والتساوي والتوازي وتظليل المساحات.',
          'عند إدراج الشكل في السؤال يبقى ملتصقاً به تلقائياً مهما تم خلط النماذج.',
        ],
        bodyEn: [
          'Drag vertices, toggle Arabic/Western labels, add congruence ticks & right-angle marks.',
          'Embedded figures stay permanently locked to their question during version shuffling.',
        ],
        callouts: mkCallouts([
          ['تغطية شاملة', 'أكثر من 430 شكلاً منهجياً جاهزاً للتعديل.', '430+ Shapes', 'Ready to customize in seconds.'],
        ]),
        tipAr: 'احفظ تعديلاتك الخاصة في مكتبتك الشخصية لإعادة استخدامها بسرعة.',
        tipEn: 'Save customized geometry figures to your personal collection.',
      },
      {
        titleAr: 'مكتبة الجبر الشاملة (+75 قالباً من الابتدائي للجامعي)',
        titleEn: 'Complete Algebra Lab (75+ Presets)',
        subAr: 'خط الأعداد، المتباينات، الدوال، مستوى أرجاند، المصفوفات والمحددات.',
        subEn: 'Number lines, functions, Argand plane, matrices & live solver.',
        screen: 'algebra_lab',
        bodyAr: [
          'تضم محلاً جبرياً لحظياً للتربيعية والأنظمة الخطية والأعداد المركبة والمصفوفات، مع تعريب وأنجلزة كاملة د(س) ↔ f(x).',
          'تُطبع الرسوم البيانية والمحاور بدقة عالية على A4 وداخل الملازم.',
        ],
        bodyEn: [
          'Includes live quadratic, system, complex polar, and matrix solvers with full bilingual math labels.',
          'Exports crisp high-DPI vector graphs to exams and booklets.',
        ],
        callouts: mkCallouts([
          ['ثنائي اللغة', 'تبديل فوري بين الرموز العربية والإنجليزية.', 'Bilingual Math', 'Instant د(س) ↔ f(x) switching.'],
        ]),
        tipAr: 'استخدم قوالب الدوال التربيعية وتظليل المتباينات لأسئلة المراجعة النهائية.',
        tipEn: 'Great for shaded inequality and vertex analysis questions.',
      },
      {
        titleAr: 'مكتبة الفيزياء والدوائر الكهربائية والبصريات (+97 قالباً)',
        titleEn: 'Physics, Circuits & Optics Lab (97+ Presets)',
        subAr: 'دوائر DC/AC، كيرشوف، بوابات منطقية، عدسات ومرايا، وميكانيكا القوى.',
        subEn: 'IEC/IEEE schematics, optics ray tracing & real-time nodal solver.',
        screen: 'physics_lab',
        bodyAr: [
          'ابنِ دوائر كهربائية بمعيار IEC أو IEEE واحسب المقاومة المكافئة والتيار والقدرة لحظياً، وتتبع الأشعة الضوئية ومخططات القوى.',
          'تتحول الرموز والوحدات فوراً بين العربية والإنجليزية.',
        ],
        bodyEn: [
          'Build IEC/IEEE circuit diagrams with live Req/I/P computation plus thin-lens optics and mechanics FBD.',
          'Toggle Arabic/English units effortlessly.',
        ],
        callouts: mkCallouts([
          ['محاكاة لحظية', 'تتأكد من صحة أرقام مسألتك قبل الطباعة.', 'Live Solver', 'Verify numerical accuracy before printing.'],
        ]),
        tipAr: 'عدّل قيم أي مقاومة أو مصدر جهد بنقرتين مزدوجتين لتحديث الحساب فوراً.',
        tipEn: 'Double-click any component to update its value live.',
      },
      {
        titleAr: 'مكتبة الكيمياء العضوية وموازن المعادلات (+63 قالباً)',
        titleEn: 'Organic Chemistry & Reaction Lab (63+ Presets)',
        subAr: 'حلقات البنزين، الموازن التلقائي، حاسبة الكتلة المولية، والخلايا الجلفانية.',
        subEn: 'Rings, auto equation balancer, molar mass calculator & lab glassware.',
        screen: 'chemistry_lab',
        bodyAr: [
          'ارسم الصيغ البنائية والحلقات، وازن أي معادلة كيميائية تلقائياً واحسب الكتلة المولية (g/mol) مع نسخ فوري للسؤال أو نموذج الإجابة.',
          'تضم أكثر من 63 قالباً منهجياً من الجلوكوز والأحماض الأمينية وحتى المعايرة وخلايا الوقود.',
        ],
        bodyEn: [
          'Draw cyclic rings, auto-balance chemical equations, compute molar masses, and insert lab setups cleanly.',
          'Includes 63+ ready curriculum structures and energy profiles.',
        ],
        callouts: mkCallouts([
          ['موازن ذكي', 'يختصر الحسابات اليدوية ويمنع الأخطاء.', 'Auto Balancer', 'Fast stoichiometric precision.'],
        ]),
        tipAr: 'انسخ ناتج الموازنة والكتلة المولية مباشرة إلى خانة نموذج الإجابة.',
        tipEn: 'Copy balanced equations straight into model answer rubrics.',
      },
      {
        titleAr: 'المكتبات القادمة في خارطة التوسع المستمر',
        titleEn: 'Upcoming Specialized Libraries Roadmap',
        subAr: 'اللغات، النحو والبلاغة، الخرائط والخطوط الزمنية، التفاضل، الإحصاء، والحاسب.',
        subEn: 'Languages, Arabic Rhetoric, Atlas Maps, Calculus, Statistics & CS Flowcharts.',
        screen: 'upcoming_labs',
        bodyAr: [
          'تتوسع المنصة دورياً بإضافة مكتبات جديدة تخدم كافة التخصصات: مختبر اللغات والترجمة، النحو والإعراب والبلاغة، الخرائط التاريخية والجغرافية، التفاضل والتكامل، الإحصاء والاحتمالات، الهندسة الفراغية ثلاثية الأبعاد، ومختبر الحاسب وخرائط التدفق.',
          'تبقى هذه المكتبات مصنفة كـ «قيد التطوير» حتى تكتمل وتُفعّل من إدارة المنصة.',
        ],
        bodyEn: [
          'New domain labs join continuously: Languages & Translation, Arabic Syntax & Rhetoric, Atlas Maps, Calculus, Statistics, 3D Solid Geometry, and CS Flowcharts.',
          'Each library unlocks independently once activated by administration.',
        ],
        callouts: mkCallouts([
          ['نمو مستمر', 'منصة تتطور مع احتياجات كل تخصص.', 'Living Ecosystem', 'Expanding regularly across subjects.'],
        ]),
        tipAr: 'تابع تبويب «المكتبات» دورياً لاكتشاف المختبرات الجديدة فور إطلاقها.',
        tipEn: 'Check the Libraries Store periodically for new releases.',
      },
      {
        titleAr: 'الربط المباشر بين المكتبات وبنك الأسئلة والمذكرات',
        titleEn: 'Cross-Linking Labs, Bank & Booklets',
        subAr: 'أدخل نفس الرسم العلمي في سؤال امتحان أو في صفحة شرح بالملزمة.',
        subEn: 'Insert lab figures into both official exams and booklet lessons.',
        screen: 'libraries_store',
        bodyAr: [
          'كل رسم تنشئه في الهندسة أو الفيزياء أو الكيمياء أو الجبر يمكن حفظه وإدراجه مباشرة داخل محرر الأسئلة أو داخل أي ملزمة تعليمية.',
          'يحافظ الرسم على دقته المتجهة عند تصدير PDF وWord.',
        ],
        bodyEn: [
          'Diagrams created in any STEM lab embed cleanly into Question Editor stems and Booklet Studio lessons.',
          'Vector quality stays razor-sharp in print and digital exports.',
        ],
        callouts: mkCallouts([
          ['إعادة استخدام', 'ارسم مرة واحدة واستخدم في كل مكان.', 'Draw Once', 'Use across exams, keys, and booklets.'],
        ]),
        tipAr: 'اختر حجم الرسم المناسب (Scale %) لينسجم مع عرض عمود الورقة A4.',
        tipEn: 'Match diagram scale to single- or two-column widths.',
      },
    ],
  },
  {
    id: 'ch08_omr',
    code: '08',
    color: '#4F46E5',
    tabBg: '#4F46E5',
    tabLabelAr: 'التصحيح الآلي OMR',
    tabLabelEn: 'OMR Grading',
    titleAr: 'أوراق الإجابة الفقاعية (OMR) والتصحيح الآلي',
    titleEn: 'OMR Bubble Sheets & Automated Grading',
    summaryAr: 'توليد أوراق تظليل مرتبطة بكل نموذج امتحان عبر رمز QR وتسريع التصحيح وتحليل النتائج.',
    summaryEn: 'Generate version-synced bubble sheets, scan accurately, and analyze student performance.',
    topics: [
      {
        titleAr: 'توليد ورقة الإجابة المظللة (Bubble Sheet) لكل نموذج',
        titleEn: 'Generating Version-Synced Bubble Sheets',
        subAr: 'مطابقة تلقائية لعدد الأسئلة وربط مباشر برمز QR.',
        subEn: 'Automatically matches question counts and embeds the version QR code.',
        screen: 'omr_sheet',
        bodyAr: [
          'لكل نموذج امتحان (أ، ب، ج، د) يمكنك توليد ورقة إجابة فقاعية مستقلة مطابقة تماماً لعدد الأسئلة الموضوعية وعدد الاختيارات.',
          'يتضمن أعلى الورقة مربعات رقم الجلوس ورمز QR للتعريف التلقائي بالنموذج.',
        ],
        bodyEn: [
          'Every exam version gets a matching bubble sheet with aligned MCQ/True-False rows.',
          'Header digit boxes and QR identifiers eliminate manual sorting.',
        ],
        callouts: mkCallouts([
          ['شبكة التظليل', 'دوائر واضحة عالية التباين للطباعة والمسح.', 'Bubble Grid', 'High-contrast circles for clean scanning.'],
        ]),
        tipAr: 'اطبع أوراق OMR بالحجم الفعلي 100% دون تصغير (Fit to Page).',
        tipEn: 'Always print OMR sheets at 100% actual scale.',
      },
      {
        titleAr: 'المراجعة السريعة للنتائج وتحليل نسب النجاح',
        titleEn: 'Reviewing Scores & Item Analysis',
        subAr: 'رصد الدرجات، تحديد أصعب الأسئلة، وتصدير النتائج المنظمة.',
        subEn: 'Inspect class distributions, hard items, and export spreadsheets.',
        screen: 'omr_results',
        bodyAr: [
          'بعد قراءة الأوراق أو إدخال الإجابات تعرض المنصة تقريراً واضحاً يوضح درجات الطلاب ومتوسط الأداء والأسئلة التي أخطأ فيها أكبر عدد من الطلاب.',
          'يمكنك الاستفادة من التحليل لمراجعة النقاط الضعيفة في الحصص القادمة.',
        ],
        bodyEn: [
          'Track student scores, averages, and items with high miss rates.',
          'Use item analytics to target re-teaching effectively.',
        ],
        callouts: mkCallouts([
          ['قرارات تعليمية أدق', 'بيانات واضحة فور انتهاء الامتحان.', 'Actionable Stats', 'Spot learning gaps right away.'],
        ]),
        tipAr: 'احتفظ بأرشيف أوراق النتائج لتتبع تطور مستوى فصولك عبر العام الدراسي.',
        tipEn: 'Compare results across exams to measure term growth.',
      },
      {
        titleAr: 'أفضل الممارسات للطباعة والتصحيح الضوئي',
        titleEn: 'Printing & Scanning Best Practices',
        subAr: 'نصائح تضمن دقة القراءة بنسبة مرتفعة.',
        subEn: 'Simple rules for accurate bubble detection every time.',
        screen: 'omr_sheet',
        bodyAr: [
          'استخدم ورقاً أبيض بوزن 80 جم على الأقل وتأكد من عدم طي الورقة أو ثني زوايا التحديد السوداء.',
          'اطلب من الطلاب التظليل الكامل بقلم رصاص داكن أو حبر أسود/أزرق داخل الدائرة فقط.',
        ],
        bodyEn: [
          'Use 80+ gsm flat white paper and protect corner alignment markers from folds.',
          'Instruct students to shade circles fully using dark ink or HB/2B pencil.',
        ],
        callouts: mkCallouts([
          ['وضوح العلامات', 'أساسي لقراءة سليمة 100%.', 'Clean Markers', 'Protects automatic sheet alignment.'],
        ]),
        tipAr: 'اعرض نموذجاً واحداً مُظللاً بشكل صحيح في أعلى الصفحة لتوجيه الطلاب الصغار.',
        tipEn: 'Show one filled example bubble for younger grades.',
      },
      {
        titleAr: 'ربط أوراق OMR مع أسئلة الامتحانات المجمّعة',
        titleEn: 'Pairing OMR with Hybrid MCQ + Essay Exams',
        subAr: 'تصحيح الجزء الموضوعي آلياً مع إبقاء الجزء المقالي في ورقة الأسئلة.',
        subEn: 'Combine fast MCQ scanning with separate essay rubrics.',
        screen: 'omr_results',
        bodyAr: [
          'في الامتحانات التي تجمع بين أسئلة الاختيار من متعدد والمقالي، تُخصّص ورقة OMR تلقائياً للجزء الموضوعي فقط.',
          'يتم لاحقاً جمع الدرجة الموضوعية مع درجة المقالي لإصدار الدرجة النهائية الكاملة.',
        ],
        bodyEn: [
          'Hybrid exams auto-map only objective items onto the bubble sheet.',
          'Combine scanned MCQ scores with rubric-graded essays seamlessly.',
        ],
        callouts: mkCallouts([
          ['مرونة للامتحانات الشاملة', 'لا يقيدك بنوع أسئلة واحد.', 'Hybrid Friendly', 'Works seamlessly with essays.'],
        ]),
        tipAr: 'خصّص القسم الأول للموضوعي لتسهيل ترقيمه من 1 إلى N على ورقة الإجابة.',
        tipEn: 'Group objective questions in Section 1 for cleanest numbering.',
      },
      {
        titleAr: 'تجنب أخطاء إدخال رقم الجلوس في اللجان',
        titleEn: 'Preventing Seat Number Mix-Ups',
        subAr: 'مربعات منفصلة لكل خانة رقمية مع تظليل مطابق.',
        subEn: 'Structured digit boxes prevent illegible handwriting errors.',
        screen: 'omr_sheet',
        bodyAr: [
          'تُطبع خانات رقم الجلوس في مربعات مستقلة واضحة بجانب رمز النموذج لتفادي أخطاء الكتابة المتداخلة.',
          'يمكنك إظهار تنبيه قصير يذكّر الطالب بمراجعة رقم جلوسه قبل تسليم الورقة.',
        ],
        bodyEn: [
          'Boxed seat digits keep exam IDs legible for fast verification.',
          'Include a brief student reminder line before collection.',
        ],
        callouts: mkCallouts([
          ['تحقق سريع', 'يقلص زمن مراجعة اللجان بشكل واضح.', 'Fast Audit', 'Reduces exam room mix-ups.'],
        ]),
        tipAr: 'اطلب من المراقب التأكد من مطابقة رمز النموذج المكتوب على الورقتين.',
        tipEn: 'Verify the form code matches between booklet and bubble sheet.',
      },
    ],
  },
  {
    id: 'ch09_settings_security',
    code: '09',
    color: '#EA580C',
    tabBg: '#EA580C',
    tabLabelAr: 'الإعدادات والأمان',
    tabLabelEn: 'Security',
    titleAr: 'الإعدادات المتقدمة، الأمان، وحماية البيانات',
    titleEn: 'Advanced Settings, Security & Data Isolation',
    summaryAr: 'إعدادات المعلم الافتراضية، عزل البيانات التام (RLS)، النسخ الاحتياطية، والخصوصية.',
    summaryEn: 'Default preferences, strict teacher isolation, backups, and privacy practices.',
    topics: [
      {
        titleAr: 'ضبط الإعدادات الافتراضية لحساب المعلم',
        titleEn: 'Teacher Default Settings & Preferences',
        subAr: 'اختصار الوقت بتثبيت الشعار والترويسة واللغة والفورمة المفضلة.',
        subEn: 'Persist your default logo, footer, direction, and official form preset.',
        screen: 'teacher_settings',
        bodyAr: [
          'من صفحة الإعدادات حدد القالب الرسمي الافتراضي (عربي RTL أو دولي LTR)، شعار المؤسسة، نص التذييل، وتوقيع المصحح.',
          'كل مجلد امتحان جديد ترث إعداداته تلقائياً من هذه الصفحة لتبدأ الكتابة فوراً.',
        ],
        bodyEn: [
          'Configure default templates, logos, footers, and examiner signatures once.',
          'Every new exam folder inherits these defaults automatically.',
        ],
        callouts: mkCallouts([
          ['حفظ مركزي', 'إعدادات واحدة تخدم كل امتحاناتك وملازمك.', 'Global Defaults', 'Set once, apply everywhere.'],
        ]),
        tipAr: 'يمكنك تحديث التفضيلات في أي وقت دون تغيير الامتحانات القديمة المحفوظة.',
        tipEn: 'Updating defaults affects new exams without breaking old ones.',
      },
      {
        titleAr: 'عزل البيانات التام بين المعلمين (RLS Security)',
        titleEn: 'Strict Data Isolation Between Teachers',
        subAr: 'لا يمكن لأي معلم الوصول إلى أسئلتك أو امتحاناتك أو ملازمك أو هويتك.',
        subEn: 'Row-level security ensures 100% private workspaces.',
        screen: 'security_isolation',
        bodyAr: [
          'تطبق المنصة سياسات عزل أمنية صارمة على مستوى قاعدة البيانات والتخزين بحيث يرتبط كل سؤال وامتحان ومذكرة بهوية مالكها فقط.',
          'تبقى صور الهوية في حاوية خاصة مشفرة ولا يطلع عليها سوى صاحب الحساب والإدارة المختصة.',
        ],
        bodyEn: [
          'Every database row and storage object is strictly scoped to its owning teacher ID.',
          'Identity documents remain inaccessible to all other accounts.',
        ],
        callouts: mkCallouts([
          ['حماية كاملة', 'خصوصية أعمالك العلمية مضمونة تماماً.', 'Zero Leakage', 'Your IP stays strictly private.'],
        ]),
        tipAr: 'سجّل الخروج دائماً إذا كنت تستخدم حاسوباً مشتركاً داخل المدرسة أو المركز.',
        tipEn: 'Always sign out on shared school or lab computers.',
      },
      {
        titleAr: 'النسخ الاحتياطي وتصدير واستيراد JSON',
        titleEn: 'JSON Backups & Safe Restores',
        subAr: 'احفظ نسخة كاملة من مذكراتك واسترجعها في أي وقت بضغطة زر.',
        subEn: 'Export portable JSON archives and restore effortlessly.',
        screen: 'teacher_settings',
        bodyAr: [
          'قبل إجراء تعديلات جذرية على مذكرة كبيرة أو نهاية العام الدراسي، صدّر نسخة احتياطية بصيغة JSON واحتفظ بها على جهازك.',
          'يمكنك استيراد الملف لاحقاً لإعادة فتح المذكرة بكل فصولها وتنسيقاتها وأغلفتها كما كانت تماماً.',
        ],
        bodyEn: [
          'Download full JSON backups of your booklets before major seasonal edits.',
          'Re-import cleanly with every chapter, box style, and cover intact.',
        ],
        callouts: mkCallouts([
          ['أمان مضاعف', 'تحمي عملك من أي حذف غير مقصود.', 'Safe Archive', 'Protects against accidental edits.'],
        ]),
        tipAr: 'أضف تاريخ النسخة لاسم الملف مثل: Physics-2026-Backup.json.',
        tipEn: 'Include dates in backup filenames for tidy versioning.',
      },
      {
        titleAr: 'الأداء السريع مع الملازم الضخمة (+100 صفحة)',
        titleEn: 'Performance Tips for 100+ Page Books',
        subAr: 'استخدام وضع التركيز والمعاينة المتدرجة للعمل بسلاسة تامة.',
        subEn: 'Smooth editing with Focus Mode and windowed rendering.',
        screen: 'booklet_studio_real',
        bodyAr: [
          'يعالج محرك الصفحات الملازم الضخمة بسلاسة عالية من خلال العرض المتدرج ووضع التركيز.',
          'قسّم كتابك إلى وحدات وفصول منظمة لتسهيل التنقل والتحرير والتصدير السريع.',
        ],
        bodyEn: [
          'Windowed rendering keeps even 100+ page textbooks responsive and fast.',
          'Organize large books into distinct units/chapters for smooth navigation.',
        ],
        callouts: mkCallouts([
          ['سلاسة العمل', 'استجابة سريعة حتى مع مئات العناصر.', 'High Speed', 'Engineered for large multi-chapter books.'],
        ]),
        tipAr: 'اضغط صورك عالية الحجم قبل رفعها لتسريع تحميل المذكرة وتقليل حجم ملف PDF النهائي.',
        tipEn: 'Compress oversized photos for faster PDF generation.',
      },
      {
        titleAr: 'إدارة إعدادات المكتبات التخصصية',
        titleEn: 'Configuring Specialized Library Preferences',
        subAr: 'تخصيص نظام الأرقام والرموز والوحدات داخل كل مختبر.',
        subEn: 'Default numerals, unit symbols & grids inside each installed lab.',
        screen: 'teacher_settings',
        bodyAr: [
          'من زر «الإعدادات» داخل كل مكتبة مثبتة يمكنك اختيار لغة الرموز الافتراضية، الأرقام العربية أو الدولية، معيار الدوائر (IEC/IEEE)، وتفعيل الشبكة الهندسية.',
          'تُحفظ تفضيلاتك وتُطبق تلقائياً في كل رسم جديد داخل المختبر.',
        ],
        bodyEn: [
          'Set default numerals, IEC/IEEE resistor conventions, and snap-to-grid rules per library.',
          'New diagrams inherit your lab setup automatically.',
        ],
        callouts: mkCallouts([
          ['تخصيص لكل مادة', 'مناسب لمعلمي العربي واللغات معاً.', 'Per-Lab Setup', 'Tailor each module to your curriculum.'],
        ]),
        tipAr: 'اضبط اللغة الافتراضية للمختبر مرة واحدة قبل رسم أشكال وحدة كاملة.',
        tipEn: 'Configure lab defaults before drawing a chapter set.',
      },
      {
        titleAr: 'العمل عبر الأجهزة المختلفة وحفظ التقدم',
        titleEn: 'Cross-Device Workflow & Refresh Persistence',
        subAr: 'حفظ مستمر للتعديلات وتذكّر الصفحة النشطة عند إعادة التحميل.',
        subEn: 'Auto-saved progress and persistent active tabs/pages.',
        screen: 'security_isolation',
        bodyAr: [
          'يتم حفظ موقعك الحالي في لوحة التحكم وفي المذكرة تلقائياً بحيث لا تفقد مكانك أبداً عند تحديث الصفحة.',
          'عند فتح حسابك من جهاز آخر تظهر لك كل بياناتك المحفوظة ومجلداتك ومكتباتك المفعّلة.',
        ],
        bodyEn: [
          'Browser reloads return you directly to your active page and studio tab.',
          'Cloud synchronization keeps your exams available across sessions.',
        ],
        callouts: mkCallouts([
          ['استمرارية مريحة', 'تعمل دون خوف من فقدان التقدم.', 'Resilient', 'Pick up right where you left off.'],
        ]),
        tipAr: 'تأكد من ظهور مؤشر الحفظ قبل إغلاق علامة التبويب بعد تعديل طويل.',
        tipEn: 'Confirm save completion before closing tabs after heavy edits.',
      },
    ],
  },
  {
    id: 'ch10_admin_reference',
    code: '10',
    color: '#0F172A',
    tabBg: '#0F172A',
    tabLabelAr: 'الإدارة والمرجع',
    tabLabelEn: 'Admin & FAQ',
    titleAr: 'دليل الإدارة، الباقات، الأسئلة الشائعة، والفهرس الختامي',
    titleEn: 'Admin Console, Plans, FAQ & Reference Glossary',
    summaryAr: 'إدارة طلبات المعلمين، الباقات والمكتبات، سجل التدقيق الأمني، وإجابات الأسئلة الشائعة.',
    summaryEn: 'Review queues, teacher management, audit logs, FAQs & key terminology.',
    topics: [
      {
        titleAr: 'طابور مراجعة طلبات المعلمين وفحص الهويات',
        titleEn: 'Applicant Review Queue & ID Inspection',
        subAr: 'فحص الاسم الرباعي والبيانات وصورة الهوية بالحجم الكامل.',
        subEn: 'Inspect full names, institutions, and high-res ID documents securely.',
        screen: 'admin_queue',
        bodyAr: [
          'تعرض لوحة الإدارة كل طلب تسجيل معلق مع بيانات المعلم وصورة الهوية بالحجم الكامل وزرّي «قبول وتفعيل» أو «رفض مع ذكر السبب».',
          'كل إجراء يُسجل فوراً في سجل التدقيق الأمني مع التوقيت وهوية المدير المنفّذ.',
        ],
        bodyEn: [
          'Admins review pending applications with full-size ID viewing plus Approve / Reject-with-Reason controls.',
          'Every action logs automatically to the immutable Audit Log.',
        ],
        callouts: mkCallouts([
          ['مراجعة سريعة وآمنة', 'تضمن موثوقية مجتمع المعلمين على المنصة.', 'Vetted Access', 'Keeps the platform trusted and verified.'],
        ]),
        tipAr: 'اكتب سبباً واضحاً ومختصراً عند الرفض لمساعدة المتقدم على تصحيح طلبه.',
        tipEn: 'Provide actionable rejection reasons for smooth resubmission.',
      },
      {
        titleAr: 'دليل المعلمين، الحظر، ومنح الباقات والرصيد',
        titleEn: 'Teacher Directory, Suspensions & Grants',
        subAr: 'البحث والفلترة بالحالة، إعادة التفعيل، ومنح رصيد امتحانات يدوياً.',
        subEn: 'Manage teacher status, grant plans/credits & assist with password resets.',
        screen: 'admin_teachers',
        bodyAr: [
          'يمكن للإدارة البحث في دليل المعلمين، حظر أو إعادة تفعيل أي حساب، ومنح باقة مدفوعة أو رصيد امتحانات يدوياً للمنح أو التحويلات المحلية.',
          'كما تتحكم الإدارة في إتاحة المكتبات الجديدة وأسعار الباقات.',
        ],
        bodyEn: [
          'Filter teachers by status, suspend/reactivate accounts, and grant plans or exam credits manually.',
          'Control library availability and tier limits centrally.',
        ],
        callouts: mkCallouts([
          ['مرونة تشغيلية', 'تدعم المنح والتحويلات المحلية وبوابات الدفع.', 'Flexible Billing', 'Supports manual grants & paid plans.'],
        ]),
        tipAr: 'استخدم ملاحظة داخلية واضحة عند منح رصيد خاص لمدرسة أو جامعة.',
        tipEn: 'Document institutional grants clearly for revenue tracking.',
      },
      {
        titleAr: 'سجل التدقيق الأمني (Audit Logs) وإعدادات المنصة',
        titleEn: 'Audit Logs & Global Platform Settings',
        subAr: 'متابعة كل قرار إداري وحالة النظام العامة بدقة.',
        subEn: 'Trace administrative actions, billing events & global flags.',
        screen: 'admin_audit',
        bodyAr: [
          'يوثق سجل التدقيق الأمني عمليات القبول، الرفض، الحظر، منح الباقات، تعديل الأسعار، وتفعيل المكتبات لضمان الشفافية الكاملة.',
          'تتيح الإعدادات العامة ضبط وضع الإطلاق المجاني والحدود وسياسات التسجيل.',
        ],
        bodyEn: [
          'Every critical admin change is recorded chronologically inside Audit Logs.',
          'Toggle global free-launch access and enrollment controls safely.',
        ],
        callouts: mkCallouts([
          ['شفافية وتتبّع', 'مرجع كامل لمراجعة الأمان والإدارة.', 'Full Traceability', 'Complete accountability across admins.'],
        ]),
        tipAr: 'راجع سجل التدقيق دورياً بعد أي تعديل على الأسعار أو صلاحيات المكتبات.',
        tipEn: 'Review audit entries after modifying pricing or lab flags.',
      },
      {
        titleAr: 'الأسئلة الشائعة (FAQ) وحلول المشكلات السريعة',
        titleEn: 'Frequently Asked Questions & Troubleshooting',
        subAr: 'إجابات مباشرة لأكثر الاستفسارات شيوعاً بين المعلمين.',
        subEn: 'Quick answers to common authoring, printing, and account questions.',
        screen: 'dashboard_overview',
        bodyAr: [
          'س: هل أستطيع كتابة مذكرة كاملة بالإنجليزية أو الإيطالية؟ ج: نعم، افتح «اللغة / الاتجاه / المسمى» داخل المذكرة واختر LTR واكتب مسمى Unit أو Unità أو أي لغة.',
          'س: كيف أخفي كلمة «تعريف» أو «شرح» فوق المربع؟ ج: داخل التحرير اضغط زر «إخفاء تعريف/شرح» أو اكتب في وضع «حر على الصفحة».',
        ],
        bodyEn: [
          'Q: Can I write full English or Italian booklets? A: Yes! Open the Language/Direction/Term bar and select LTR with Unit/Unità/any custom label.',
          'Q: How do I remove forced "Definition/Explanation" labels? A: Click "Hide Label" or switch the block to "Direct on Page".',
        ],
        callouts: mkCallouts([
          ['إجابات فورية', 'محدثة وفق آخر ميزات المنصة.', 'Up to Date', 'Covers all latest authoring upgrades.'],
        ]),
        tipAr: 'إذا لم تظهر صورة في PDF تأكد من تفعيل خيار «الرسومات الخلفية» في إعدادات الطباعة.',
        tipEn: 'Enable "Background graphics" in print settings for full color fidelity.',
      },
      {
        titleAr: 'مسرد المصطلحات الأساسية داخل المنصة',
        titleEn: 'Platform Glossary & Key Terms',
        subAr: 'مرجع سريع لمعاني أهم المصطلحات التقنية والتعليمية.',
        subEn: 'Concise definitions of core Exam Store terms.',
        screen: 'landing_home',
        bodyAr: [
          'البذرة (Seed): رمز رقمي فريد ينتج عنه نفس ترتيب الأسئلة والاختيارات عند إعادة التوليد. — Anti-Streak: حارس يكسر تكرار 3 إجابات متتالية بنفس الرمز.',
          'OMR: أوراق إجابة فقاعية للتصحيح الآلي. — RLS: عزل أمني يمنع أي معلم من رؤية بيانات غيره. — KaTeX: محرك كتابة وعرض المعادلات الرياضية والعلمية.',
        ],
        bodyEn: [
          'Seed: Deterministic code reproducing identical exam shuffles. — Anti-Streak: Prevents 3 identical consecutive correct letters.',
          'OMR: Printable bubble sheets. — RLS: Row-Level Security isolating teacher data. — KaTeX: High-speed scientific formula typesetting.',
        ],
        callouts: mkCallouts([
          ['قاموس مبسط', 'مرجع عملي للمعلمين والمنسقين.', 'Quick Ref', 'Handy reference for teachers and coordinators.'],
        ]),
        tipAr: 'يمكنك استخدام شريط البحث أعلى هذا الدليل للوصول لأي مصطلح فوراً.',
        tipEn: 'Use the guide search bar above to locate any term instantly.',
      },
      {
        titleAr: 'اختصارات لوحة المفاتيح لتأليف أسرع',
        titleEn: 'Keyboard Shortcuts for Rapid Authoring',
        subAr: 'توفير الوقت أثناء كتابة المذكرات ومراجعة الأسئلة.',
        subEn: 'Speed up daily writing inside the Booklet Studio and Editors.',
        screen: 'booklet_drag_clip',
        bodyAr: [
          'Ctrl+V: لصق لقطة شاشة أو صورة أو عنصر منسوخ مباشرة في الصفحة. — Ctrl+Z / Ctrl+Y: تراجع وإعادة التعديل.',
          'Esc: إغلاق وضع التحرير أو القوائم المفتوحة. — Enter داخل المحرر: بدء فقرة جديدة نظيفة دون تغيير تصميم الصفحة.',
        ],
        bodyEn: [
          'Ctrl+V: Paste screenshots, images, or copied blocks directly onto the page. — Ctrl+Z / Ctrl+Y: Undo and Redo.',
          'Esc: Exit inline edit mode or close popovers. — Enter: Clean new paragraph inside the editor.',
        ],
        callouts: mkCallouts([
          ['إنتاجية أعلى', 'تأليف مريح وسلس باستخدام لوحة المفاتيح.', 'Fast Flow', 'Designed for smooth keyboard workflows.'],
        ]),
        tipAr: 'جرب لصق لقطة شاشة من أي مصدر باستخدام Win+Shift+S ثم Ctrl+V داخل الصفحة مباشرة!',
        tipEn: 'Capture any region and hit Ctrl+V directly on a booklet page.',
      },
    ],
  },
];

// Build exact 108-page color-tabbed encyclopedia!
export function buildPlatformManual(): {
  chapters: ManualChapterDef[];
  pages: ManualPage[];
} {
  const pages: ManualPage[] = [];
  const chapters: ManualChapterDef[] = [];

  // Page 1: Grand Front Cover
  pages.push({
    pageNumber: 1,
    chapterId: 'front',
    chapterCode: '00',
    chapterColor: '#0B4CE6',
    kind: 'cover',
    titleAr: 'الموسوعة الشاملة لمنصة Exam Store',
    titleEn: 'The Complete Exam Store Manual',
    subtitleAr: 'دليلك العملي الكامل من التسجيل وحتى إتقان الملازم، الامتحانات، والمكتبات التخصصية',
    subtitleEn: 'End-to-end visual handbook from registration to mastering booklets, exams & specialized labs',
    bodyAr: [
      'مرجع مرئي شامل مقسّم إلى ١٠ فصول بألوان مميزة (أحمر، أخضر، أزرق، ذهبي، بنفسجي، تركواز، وردي، نيلي، برتقالي، وأسود فحمي) لسهولة التصفح الفوري.',
    ],
    bodyEn: [
      'A richly illustrated 108-page reference organized into 10 color-coded chapters for effortless thumb-tab navigation.',
    ],
    callouts: [],
  });

  // Page 2: Visual Color-Coded Table of Contents
  pages.push({
    pageNumber: 2,
    chapterId: 'front',
    chapterCode: '00',
    chapterColor: '#0A2558',
    kind: 'toc',
    titleAr: 'فهرس الفصول والفواصل الملونة',
    titleEn: 'Color-Tabbed Table of Contents',
    subtitleAr: 'اضغط على أي شريط لوني على حافة الكتاب للانتقال المباشر إلى بداية الفصل.',
    subtitleEn: 'Click any colored edge index tab to jump straight to that chapter.',
    bodyAr: [],
    bodyEn: [],
    callouts: [],
  });

  // Target exact page counts per chapter so total = 108 pages!
  // 2 front pages (1..2) + 10 chapters + 1 back cover (108) => 105 interior chapter pages across 10 chapters!
  const targetChapterCounts = [11, 10, 12, 11, 10, 15, 11, 7, 8, 10]; // sum = 105 -> 2 + 105 + 1 = 108!

  CHAPTER_SEEDS.forEach((chSeed, chIdx) => {
    const startPage = pages.length + 1;
    const desiredCount = targetChapterCounts[chIdx];
    const topicCount = desiredCount - 1; // 1 full-color divider + topicCount lesson/reference pages

    // Full-color Chapter Divider Page
    pages.push({
      pageNumber: pages.length + 1,
      chapterId: chSeed.id,
      chapterCode: chSeed.code,
      chapterColor: chSeed.color,
      kind: 'divider',
      titleAr: chSeed.titleAr,
      titleEn: chSeed.titleEn,
      subtitleAr: chSeed.summaryAr,
      subtitleEn: chSeed.summaryEn,
      bodyAr: [chSeed.summaryAr],
      bodyEn: [chSeed.summaryEn],
      callouts: [],
    });

    // Populate unique detailed pages (core topics + focused deep-dive worksheets/checklists so zero fluff & every page adds value!)
    for (let i = 0; i < topicCount; i++) {
      const base = chSeed.topics[i % chSeed.topics.length];
      const isDeepDive = i >= chSeed.topics.length;
      const numInCh = i + 1;
      const pageNum = pages.length + 1;

      pages.push({
        pageNumber: pageNum,
        chapterId: chSeed.id,
        chapterCode: chSeed.code,
        chapterColor: chSeed.color,
        kind: isDeepDive ? 'reference' : 'lesson',
        titleAr: isDeepDive
          ? `${base.titleAr} — تطبيق عملي ونصائح متقدمة`
          : base.titleAr,
        titleEn: isDeepDive
          ? `${base.titleEn} — Applied Practice & Pro Notes`
          : base.titleEn,
        subtitleAr: isDeepDive
          ? `صفحة مراجعة وتطبيق مركز ضمن الفصل ${chSeed.code}: ${chSeed.tabLabelAr}`
          : base.subAr,
        subtitleEn: isDeepDive
          ? `Focused reference & checklist in Chapter ${chSeed.code}: ${chSeed.tabLabelEn}`
          : base.subEn,
        screen: base.screen,
        bodyAr: isDeepDive
          ? [
              `تطبيق مباشر لمهارة «${base.titleAr}» ضمن الفصل ${chSeed.code} (الدرس ${numInCh}): راجع ترتيب الخطوات الموضحة بالصورة أعلاه وتأكد من تطبيق كل إعداد بدقة قبل الانتقال للمرحلة التالية.`,
              ...base.bodyAr,
              'قائمة تحقق سريعة: تأكد من وضوح التسمية، ملاءمة الاتجاه (RTL/LTR)، حفظ التعديلات، ومراجعة المعاينة قبل الطباعة أو التصدير النهائي.',
            ]
          : base.bodyAr,
        bodyEn: isDeepDive
          ? [
              `Applied walkthrough for "${base.titleEn}" in Chapter ${chSeed.code} (Lesson ${numInCh}): follow the numbered screen markers above carefully before proceeding.`,
              ...base.bodyEn,
              'Quick checklist: verify labels, confirm RTL/LTR alignment, save progress, and inspect the live preview prior to printing or export.',
            ]
          : base.bodyEn,
        callouts: base.callouts,
        tipAr: base.tipAr,
        tipEn: base.tipEn,
      });
    }

    const endPage = pages.length;
    chapters.push({
      id: chSeed.id,
      code: chSeed.code,
      color: chSeed.color,
      tabBg: chSeed.tabBg,
      tabLabelAr: chSeed.tabLabelAr,
      tabLabelEn: chSeed.tabLabelEn,
      titleAr: chSeed.titleAr,
      titleEn: chSeed.titleEn,
      summaryAr: chSeed.summaryAr,
      summaryEn: chSeed.summaryEn,
      startPage,
      endPage,
    });
  });

  // Page 108: Grand Back Cover
  pages.push({
    pageNumber: pages.length + 1,
    chapterId: 'back',
    chapterCode: '✓',
    chapterColor: '#0A2558',
    kind: 'back_cover',
    titleAr: 'نهاية الموسوعة — انطلق في التأليف الآن',
    titleEn: 'Ready to Author Like a Publisher',
    subtitleAr: 'منصة Exam Store · نظام متكامل للملازم، الامتحانات، وبنوك الأسئلة والمكتبات التخصصية.',
    subtitleEn: 'Exam Store — Modular platform for luxury booklets, official A4 exams, question banks & STEM labs.',
    bodyAr: [
      'أتممت الآن استعراض ١٠٨ صفحة مرقمة ومقسّمة بالفواصل الملونة تغطي المنصة من لحظة التسجيل وحتى إتقان الإعدادات المتقدمة والإدارة.',
      'يمكنك الرجوع في أي وقت إلى أي فصل عبر الشريط اللوني الجانبي أو البحث السريع أعلى الكتاب.',
    ],
    bodyEn: [
      'You have explored all 108 color-tabbed pages covering every workflow from sign-up through advanced administration.',
      'Use the colored edge tabs or instant search anytime to revisit any section.',
    ],
    callouts: [],
  });

  return { chapters, pages };
}
