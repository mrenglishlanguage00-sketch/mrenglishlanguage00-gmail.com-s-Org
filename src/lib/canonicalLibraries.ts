import type { AddonLibrary } from '../types/exam';

/**
 * Single source of truth for the official Exam Store Add-on Libraries catalog.
 * Shared across Node/Express server (`server/db.ts`), Cloudflare Pages Edge API
 * (`functions/api/[[path]].ts`), and client UI so local and Cloudflare deployments
 * always advertise identical libraries, versions, and features.
 */
export function getCanonicalAddonLibraries(): AddonLibrary[] {
  return [
    {
      id: 'lib_plane_geometry',
      slug: 'plane_geometry',
      nameAr: 'مكتبة الهندسة المستوية والأشكال الرياضية',
      nameEn: 'Plane Geometry & Math Diagrams Lab',
      taglineAr: 'بيئة رسم هندسي تفاعلية بالرموز والأرقام العربية (أ، ب، جـ، ٠١٢٣) مع ربط مباشر بأسئلة الامتحان.',
      taglineEn: 'Interactive CAD & curriculum geometry presets with Arabic/English symbols and direct exam insertion.',
      usageGuideAr:
        'تنويه هام: هذه المكتبة مخصصة لمعلمي الرياضيات والهندسة (المرحلة الابتدائية والإعدادية والثانوية). تتيح لك تعديل أطوال الأضلاع والزوايا بالماوس، رسم الدوائر المتداخلة والمثلثات المتشابهة، وكتابة السؤال بفقراته وإدراجه مباشرة في الامتحان كوحدة واحدة لا تنفصل عند خلط النماذج.',
      usageGuideEn:
        'Intended for Mathematics & Geometry teachers (Primary, Preparatory, Secondary). Edit lengths/angles interactively, build concentric circles and similar triangles, author multi-part proof or MCQ questions, and insert atomically into any exam.',
      category: 'math',
      targetAudienceAr: 'معلمو الرياضيات والهندسة (ابتدائي · إعدادي · ثانوي)',
      targetAudienceEn: 'Math & Geometry Teachers (Grades 4–12)',
      iconName: 'Compass',
      isAvailable: true,
      isFree: true,
      priceMonthly: 0,
      version: '1.1.0',
      featuresAr: [
        '+430 نموذجاً هندسياً مستوياً جاهزاً: فيثاغورس، إقليدس، طاليس والتشابه، الدوائر المتداخلة والمتماسة، المضلعات، والمزيد',
        'تبديل فوري بين الأرقام العربية (٠١٢٣) والإنجليزية (0123) ولوحة رموز عربية سريعة (أ، ب، جـ، د، هـ، م)',
        'رسم حر من الصفر مع تحريك الرؤوس بالسحب، وإضافة علامات القائمة والتساوي والتوازي وتظليل المساحات',
        'حفظ الأشكال في مكتبتك الخاصة وتأليف السؤال وإدراجه مباشرة في الامتحان مع بقاء الشكل ملتصقاً بالسؤال في كل النماذج',
      ],
      featuresEn: [
        '430+ pure Plane Geometry presets: Pythagoras, Euclid, Thales similarity, concentric & tangent circles, cyclic quads, and polygons',
        'Instant toggle between Arabic-Indic and Western numerals with Arabic vertex labels',
        'Scratch CAD canvas: drag vertices, right-angle markers, congruence ticks, parallel arrows, shaded fills',
        'Save shapes to personal library & insert complete questions bound to the figure across shuffled versions',
      ],
    },
    {
      id: 'lib_solid_geometry_3d',
      slug: 'solid_geometry_3d',
      nameAr: 'مكتبة الهندسة الفراغية والمجسمات ثلاثية الأبعاد',
      nameEn: '3D Solid Geometry & Stereometry',
      taglineAr: 'مكعبات، مخاريط، أهرامات، أسطوانات، ومقاطع مستوية ثلاثية الأبعاد للمرحلة الثانوية.',
      taglineEn: 'Prisms, pyramids, cones, spheres, and cross-sections for high school geometry.',
      usageGuideAr:
        'مخصصة لمعلمي الرياضيات في المرحلة الثانوية (الهندسة الفراغية). تُفعّل من الإدارة عند جاهزيتها للتشغيل.',
      usageGuideEn: 'Intended for Secondary Solid Geometry educators. Will unlock once activated by platform admin.',
      category: 'math',
      targetAudienceAr: 'معلمو الرياضيات — المرحلة الثانوية',
      targetAudienceEn: 'High School Math Teachers',
      iconName: 'Box',
      isAvailable: false,
      isFree: false,
      priceMonthly: 6,
      version: '0.9.0-beta',
      featuresAr: [
        'توليد تلقائي للأحرف المخفية المتقطعة والارتفاعات العمودية',
        'تدوير المنظور وإظهار المساقط الهندسية بدقة الطباعة',
      ],
      featuresEn: [
        'Automatic hidden dashed edges and perpendicular altitudes',
        'Perspective rotation and crisp printable projections',
      ],
    },
    {
      id: 'lib_chemistry_organic',
      slug: 'chemistry_organic',
      nameAr: 'مكتبة الكيمياء العضوية والمعادلات والأدوات المخبرية',
      nameEn: 'Organic Chemistry, Reactions & Lab Module',
      taglineAr:
        'مختبر كيمياء متكامل: حلقات البنزين والهيدروكربونات، موازن معادلات وحاسبة الكتلة المولية، خلايا جلفانية ومنحنيات الطاقة.',
      taglineEn:
        'Complete Chemistry CAD: benzene & cyclic structures, automatic equation balancer & molar mass calculator, galvanic cells, and enthalpy diagrams.',
      usageGuideAr:
        'مخصصة لمعلمي الكيمياء والعلوم والجامعات. تتيح رسم الصيغ البنائية والحلقات العضوية، موازنة أي معادلة كيميائية تلقائياً وحساب الكتلة المولية، رسم أدوات المعامل والخلايا الجلفانية ونماذج بور، وإدراجها في أسئلة الامتحان.',
      usageGuideEn:
        'Built for Chemistry and Science educators. Draw skeletal rings and functional groups, auto-balance chemical equations, compute molar masses, place lab glassware & galvanic cells, and embed directly in A4 exams.',
      category: 'science',
      targetAudienceAr: 'معلمو الكيمياء والعلوم (إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Chemistry & Science Educators',
      iconName: 'FlaskConical',
      isAvailable: true,
      isFree: true,
      priceMonthly: 0,
      version: '2.1.0',
      featuresAr: [
        'موازن معادلات كيميائية ذكي وحاسبة كتلة مولية (g/mol) فورية مع نسخ مباشر للسؤال أو نموذج الإجابة',
        '+63 قالباً منهجياً جاهزاً: الجلوكوز، الجلايسين، اليوريا، الساليسيليك، البيريدين، SN2، الفرن العالي، خلية الوقود الهيدروجيني، والمعايرة',
        'رسم حر من الصفر: ختم الحلقات السداسية والخماسية، روابط أحادية/ثنائية/ثلاثية/إسفينية/تناسقية، وزجاجيات المختبر',
        'إدراج مرتبط بسؤال الامتحان يطبع بدقة متناهية على ورقة A4 ويُصدّر بصيغة Word وPNG',
      ],
      featuresEn: [
        'Automatic stoichiometric equation balancer & exact molar mass (g/mol) calculator with 1-click answer insertion',
        '63+ rich presets: Glucose, Glycine, Urea, Salicylic acid, Pyridine, SN2, blast furnace, H₂/O₂ fuel cell, and titration pH',
        'Interactive molecular CAD: ring stamps, single/double/triple/wedge/dashed bonds, reaction arrows, and lab glassware',
        'Atomic question binding for A4 print, PDF, and crisp DOCX export',
      ],
    },
    {
      id: 'lib_physics_circuits',
      slug: 'physics_circuits',
      nameAr: 'مكتبة الفيزياء المتقدمة والدوائر الكهربائية والبصريات',
      nameEn: 'Advanced Physics, Circuits & Optics Lab',
      taglineAr:
        'مختبر فيزيائي وهندسي متكامل: دوائر تيار مستمر ومتردد، كيرشوف، بوابات منطقية، عدسات ومرايا، وميكانيكا القوى مع محلل قياسات لحظي.',
      taglineEn:
        'Full Physics & Electrical CAD lab: DC/AC/Kirchhoff circuits, logic gates, optics ray tracing, mechanics FBD, and live circuit solver.',
      usageGuideAr:
        'مخصصة لمعلمي الفيزياء والعلوم والهندسة الكهربائية (الإعدادي والثانوي والجامعي). تتيح بناء الدوائر بالرموز القياسية (IEC/IEEE)، حساب المقاومة المكافئة والتيار والقدرة لحظياً، تتبع الأشعة الضوئية ومخططات القوى، وتوليد سؤال امتحان رسمي متكامل بمفتاح الحل.',
      usageGuideEn:
        'Built for Physics, Science, and Electrical Engineering educators. Construct IEC/IEEE schematics, compute real-time Req/I/P via nodal analysis, trace optical rays and force vectors, and insert exam questions directly.',
      category: 'science',
      targetAudienceAr: 'معلمو الفيزياء والهندسة الكهربائية (إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Physics & Electrical Engineering Educators',
      iconName: 'Cpu',
      isAvailable: true,
      isFree: false,
      priceMonthly: 9,
      version: '2.1.0',
      featuresAr: [
        'محاكاة وحساب لحظي للدوائر الكهربائية: المقاومة المكافئة R_eq، شدة التيار الكلي، القدرة، محصلة القوى، ومعادلة العدسات والمرايا',
        '+97 قالباً فيزيائياً وهندسياً جاهزاً في 6 مجالات: DC، كيرشوف والتيار المتردد، البوابات المنطقية، البصريات، الميكانيكا، والكهرومغناطيسية',
        'تبديل فوري بين الرموز العربية (م، بط، ت، ح، أوم، فولت، ٠١٢٣) والإنجليزية (R, V, I, Ω, 0123) وبين معيار IEC الأوروبي وIEEE الأمريكي',
        'رسم هندسي فيزيائي حر من الصفر بالسحب والربط والتعديل المزدوج لأي قيمة، مع إدراج مباشر في الورقة الرسمية A4 وتصدير Word عالي الدقة',
      ],
      featuresEn: [
        'Real-time physics solver: Nodal DC analysis (Req, current, power), thin-lens image magnification, and vector net force calculation',
        '97+ presets across 6 domains: DC circuits, AC/RLC/rectifiers, logic & majority gates, lenses/mirrors/prisms, mechanics & springs, EM & transformers',
        'Instant RTL Arabic ↔ LTR English unit & symbol switching plus IEC rectangular / IEEE zigzag resistor toggle',
        'Interactive scratch schematic CAD with direct Question Authoring, A4 print fidelity, and crisp DOCX raster export',
      ],
    },
    {
      id: 'lib_algebra_studio',
      slug: 'algebra_studio',
      nameAr: 'مكتبة الجبر الشاملة (من الابتدائي للجامعي)',
      nameEn: 'Complete Algebra Lab (Primary to University)',
      taglineAr:
        'مختبر متخصص بالكامل في الجبر فقط: خط الأعداد والميزان الجبري، الدوال وكثيرات الحدود، المتباينات، الأعداد المركبة ومستوى أرجاند، والمصفوفات والمحددات.',
      taglineEn:
        '100% Pure Algebra lab: primary number lines & balance scales, polynomials & functions, inequalities, complex Argand plane, and matrices & determinants.',
      usageGuideAr:
        'مخصصة حصرياً لمعلمي الرياضيات والجبر عبر جميع المراحل (الابتدائية والإعدادية والثانوية والجامعية). تتيح رسم الدوال الجبرية، تمثيل الأعداد المركبة على مستوى أرجاند والصورة القطبية، بناء المصفوفات والمحددات، وحل المعادلات التربيعية والمركبة والأنظمة والمصفوفات لحظياً بالعربية أو الإنجليزية.',
      usageGuideEn:
        'Dedicated exclusively to Algebra educators across Primary, Prep, Secondary, and University levels. Plot algebraic functions, visualize complex numbers on the Argand plane, construct matrices & determinants, and solve equations/systems/complex numbers in full Arabic or English notation.',
      category: 'math',
      targetAudienceAr: 'معلمو الرياضيات والجبر (ابتدائي · إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Algebra Educators (Grades 1–12 & University)',
      iconName: 'Calculator',
      isAvailable: true,
      isFree: true,
      priceMonthly: 0,
      version: '3.1.0',
      featuresAr: [
        'تغطية شاملة للجبر فقط من الابتدائي للجامعي: قفزات خط الأعداد الصحيحة، المتباينات المركبة، ميزان المعادلات، الدوال، مستوى أرجاند، والقطوع والمصفوفات',
        'تعريب وأنجلزة ١٠٠٪ لكل العناصر: د(س) وس² وجا ولو وت وأرقام عربية ٠١٢٣ بالعربية ↔ f(x), x², sin, log, i والأرقام اللاتينية بالإنجليزية',
        'محلل جبري لحظي متعدد الوحدات: حل التربيعية، الأنظمة الخطية ٢×٢ و٣×٣، الأعداد المركبة والصورة القطبية وديموافر، ومحدد ومعكوس المصفوفات',
        '+75 قالباً منهجياً جاهزاً في الجبر مع إدراج مباشر في الورقة الرسمية A4 وتصدير Word عالي الدقة',
      ],
      featuresEn: [
        '100% Pure Algebra from Primary to University: signed hops, compound inequalities, polynomials, rational oblique asymptotes, Argand loci, matrices, and conics',
        'Complete bilingual Arabic ↔ English math engine: د(س), س², جا, لو, ت, ٠١٢٣ ↔ f(x), x², sin, log, i, 0123 across labels, axes, and expressions',
        'Multi-module live Algebra solver: quadratic roots/vertex, 2×2 & 3×3 systems, complex polar & De Moivre roots, and matrix determinants/inverses',
        '75+ pure Algebra curriculum presets with direct A4 exam binding and crisp Word (.docx) export',
      ],
    },
    {
      id: 'lib_calculus_analysis',
      slug: 'calculus_analysis',
      nameAr: 'مكتبة التفاضل والتكامل والتحليل الرياضي',
      nameEn: 'Calculus & Mathematical Analysis Lab',
      taglineAr:
        'مكتبة متخصصة مستقلة للنهايات، المشتقات، المماسات والعموديات، التقعر ونقاط الانقلاب، والتكامل المحدد والمساحات المحصورة.',
      taglineEn:
        'Dedicated Calculus library for limits, derivatives, tangents & normals, concavity, definite integrals, and solids of revolution.',
      usageGuideAr:
        'مخصصة لمعلمي الرياضيات في المرحلة الثانوية والجامعية لمادة التفاضل والتكامل والتحليل الرياضي. تُفعّل عند جاهزية إطلاقها المستقل.',
      usageGuideEn:
        'Dedicated to Secondary & University Calculus educators. Unlocks independently when activated by platform administration.',
      category: 'math',
      targetAudienceAr: 'معلمو التفاضل والتكامل (ثانوي · جامعي)',
      targetAudienceEn: 'Calculus Educators (High School & University)',
      iconName: 'TrendingUp',
      isAvailable: false,
      isFree: false,
      priceMonthly: 8,
      version: '0.9.0-beta',
      featuresAr: [
        'رسم المماسات والعموديات ونقاط الانقلاب والقيم الحرجة وتظليل المساحة بين منحنيين',
        'تمثيل النهايات والاتصال ومجاميع ريمان وخطوط التقارب المائلة بالعربية والإنجليزية',
      ],
      featuresEn: [
        'Tangents, normals, inflection points, critical extrema, and shaded area between curves',
        'Limits, continuity holes, Riemann sums, and oblique asymptotes in Arabic & English',
      ],
    },
    {
      id: 'lib_statistics_probability',
      slug: 'statistics_probability',
      nameAr: 'مكتبة الإحصاء والاحتمالات والتمثيل البياني',
      nameEn: 'Statistics, Probability & Data Lab',
      taglineAr:
        'مكتبة متخصصة مستقلة للمدرجات التكرارية، منحنى التوزيع الطبيعي (جاوس)، الصندوق وطرفيه، أشجار الاحتمالات، وأشكال فن والارتباط.',
      taglineEn:
        'Dedicated Statistics & Probability lab for histograms, normal bell curves, box plots, probability trees, Venn diagrams, and regression.',
      usageGuideAr:
        'مخصصة لمعلمي الإحصاء والاحتمالات في المراحل الإعدادية والثانوية والجامعية. تُفعّل عند جاهزية إطلاقها المستقل.',
      usageGuideEn:
        'Dedicated to Statistics & Probability educators across Prep, Secondary, and University. Unlocks independently when activated by admin.',
      category: 'math',
      targetAudienceAr: 'معلمو الإحصاء والاحتمالات (إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Statistics & Probability Educators',
      iconName: 'BarChart3',
      isAvailable: false,
      isFree: false,
      priceMonthly: 7,
      version: '0.9.0-beta',
      featuresAr: [
        'المدرج والمضلع التكراري، المنحنى الطبيعي وتظليل المساحات المعيارية Z، ومخطط الصندوق والانتشار',
        'أشجار الاحتمالات الشرطية، أشكال فن المظللة للعمليات، وحاسبة مقاييس النزعة والتشتت',
      ],
      featuresEn: [
        'Histograms, frequency polygons, standard normal Z-shaded curves, box plots, and scatter regression',
        'Conditional probability trees, shaded Venn set operations, and descriptive statistics solver',
      ],
    },
    {
      id: 'lib_booklets_studio',
      slug: 'booklets_studio',
      nameAr: 'مكتبة المذكرات والملازم والعروض الاحترافية',
      nameEn: 'Booklets, Study Guides & Slides Studio',
      taglineAr:
        'منصة نشر تعليمي متكاملة لتصميم الملازم والمذكرات (من ١٠ إلى ١٠٠+ صفحة) والشرائح 16:9 وورق التوزيع لجميع المواد واللغات والمراحل.',
      taglineEn:
        'Complete educational publishing engine for printable A4/A5/B5 booklets (10–100+ pages), 16:9 presentation slides, and 2-up/4-up handouts across every subject.',
      usageGuideAr:
        'مخصصة للمدرسين، أعضاء هيئة التدريس، مراكز التدريب، والتعليم الفني والمهني في جميع التخصصات واللغات (RTL/LTR). تضم ٢٠٠ غلاف احترافي (وجه وظهر)، ٥٤ إطاراً للصفحات، ٤٦ نمطاً لصناديق الشرح، ٥٦ قالباً للأسئلة، ٤٠ شارة ترقيم، ٢٨ نمط عناوين، زوم حتى ٢٥٠٪، تحريك حر للصور (يمين/يسار/فوق/تحت/التفاف/جنب النص)، لصق ذكي لنص كامل، ودعم لغات عالمية ومسميات حرة (Unit / الفصل / الباب / Unità).',
      usageGuideEn:
        'Built for teachers, professors, vocational instructors, and language centers across every discipline (RTL/LTR). Includes 200 front/back covers, 54 page frames, 46 explanation box skins, 56 question cards, 40 page number badges, 28 heading styles, 250% zoom, free image positioning & wrapping, smart bulk text paste, multilingual unit labels, Question Bank embedding, and QR/watermark protection.',
      category: 'publishing',
      targetAudienceAr: 'جميع المعلمين والدكاترة والتعليم الفني والمهني واللغات',
      targetAudienceEn: 'All Educators, Professors, Vocational & Language Centers',
      iconName: 'BookOpen',
      isAvailable: true,
      isFree: false,
      priceMonthly: 14,
      version: '2.6.0',
      featuresAr: [
        '200 غلاف (وجه وظهر) + 54 إطار صفحة + 46 مربع شرح + 56 قالب سؤال + 40 شارة ترقيم + 28 نمط عنوان',
        'تحريك حر للصور (يمين/يسار/فوق/تحت/التفاف/جنب النص) + زوم حتى 250% مع Ctrl+Scroll',
        'لصق ذكي لنص كامل يحوّله لعناوين وفقرات وأسئلة تلقائياً + نسخ/قص/لصق وسحب وإفلات + Ctrl+V للصور',
        '6 صيغ إخراج (A4/A5/B5/16:9/2-up/4-up) + دعم جميع اللغات (RTL/LTR) + حماية QR والعلامة المائية',
      ],
      featuresEn: [
        '200 front/back covers, 54 page frames, 46 explanation boxes, 56 question cards, 40 page badges & 28 headings',
        'Free image placement (above/below/side-by-side/wrap + X/Y nudge) & smooth zoom up to 250% with Ctrl+Scroll',
        'Smart bulk text paste converting full lessons into blocks + copy/cut/paste, drag-drop & direct Ctrl+V images',
        '6 output formats (A4/A5/B5/16:9/2-up/4-up), full multilingual RTL/LTR & QR/watermark protection',
      ],
    },
    {
      id: 'lib_languages_translation',
      slug: 'languages_translation_lab',
      nameAr: 'مختبر اللغات والترجمة والمفردات الصوتية',
      nameEn: 'Languages, Vocabulary & Translation Lab',
      taglineAr:
        'جداول مفردات ثنائية اللغة، نصوص قراءة واستيعاب، حوارات صوتية بـ QR، وتدريبات القواعد للإنجليزية والإيطالية والفرنسية والألمانية والإسبانية.',
      taglineEn:
        'Bilingual glossary builders, reading comprehension templates, dialogue cards with audio QR, and grammar drills for English, Italian, French, German & Spanish.',
      usageGuideAr:
        'مخصص لمعلمي اللغات الأجنبية ومراكز الترجمة واللغات. يُفعّل من إدارة المنصة فور اكتمال حزمة التمارين الذكية.',
      usageGuideEn: 'Designed for foreign language teachers and language academies. Releases once activated by platform admin.',
      category: 'languages',
      targetAudienceAr: 'معلمو اللغات الأجنبية (إنجليزي · إيطالي · فرنسي · ألماني · إسباني)',
      targetAudienceEn: 'Foreign Language Educators (EN · IT · FR · DE · ES)',
      iconName: 'Languages',
      isAvailable: false,
      isFree: true,
      priceMonthly: 0,
      version: '0.8.0-beta',
      featuresAr: [
        'قوالب مفردات وترجمة مع النطق الصوتي والأمثلة التطبيقية داخل الملازم والامتحانات',
        'منشئ حوارات وقطع فهم متعددة المستويات (CEFR A1–C1) مع ربط ملفات الاستماع عبر رمز QR',
      ],
      featuresEn: [
        'Bilingual vocabulary tables with phonetic transcription and contextual examples',
        'CEFR A1–C1 reading passages and dialogue bubbles paired with QR audio links',
      ],
    },
    {
      id: 'lib_arabic_rhetoric',
      slug: 'arabic_grammar_rhetoric',
      nameAr: 'مختبر اللغة العربية والنحو والإعراب والبلاغة',
      nameEn: 'Arabic Grammar, Syntax & Rhetoric Lab',
      taglineAr:
        'أشجار الإعراب التفاعلية، أوزان الصرف، تنسيق الأبيات الشعرية والمشجرات البلاغية، وإملاء النصوص بالتشكيل الكامل.',
      taglineEn:
        'Interactive Arabic syntax trees (I‘rab), morphology templates, dual-column classical poetry typesetting, and diacritics tools.',
      usageGuideAr:
        'مخصص لمعلمي اللغة العربية والأزهر والجامعات. يُفعّل من الإدارة عند جاهزيته للتشغيل الكامل.',
      usageGuideEn: 'Built for Arabic literature, syntax, and Azhar educators. Unlocks independently when activated.',
      category: 'languages',
      targetAudienceAr: 'معلمو اللغة العربية والأدب والنحو والبلاغة',
      targetAudienceEn: 'Arabic Language & Literature Educators',
      iconName: 'BookOpen',
      isAvailable: false,
      isFree: true,
      priceMonthly: 0,
      version: '0.8.0-beta',
      featuresAr: [
        'جداول إعراب وأشجار نحوية جاهزة مع تنسيق أبيات الشعر العمودي والحر بدقة مطبعية',
        'قوالب البلاغة (التشبيه، الاستعارة، الكناية) مع بنوك شواهد شعرية ونثرية مصنفة',
      ],
      featuresEn: [
        'Ready-to-use syntax parsing tables and classical poetry column formatting',
        'Rhetoric visual organizers paired with curated literary evidence',
      ],
    },
    {
      id: 'lib_history_geography',
      slug: 'history_geography_atlas',
      nameAr: 'مختبر الخرائط التاريخية والجغرافية والخطوط الزمنية',
      nameEn: 'Atlas Maps & Historical Timelines Lab',
      taglineAr:
        'خرائط صماء قابلة للترقيم للتدريب والامتحان، خطوط زمنية للأحداث التاريخية، ومقارنات الحضارات والتضاريس والمناخ.',
      taglineEn:
        'Blank numbered outline maps for exam labeling, historical timelines, and geography relief/climate comparison sheets.',
      usageGuideAr:
        'مخصص لمعلمي الدراسات الاجتماعية والتاريخ والجغرافيا. يُفعّل عند جاهزية حزمة الخرائط المتجهة.',
      usageGuideEn: 'Built for History, Geography, and Social Studies teachers. Releases upon vector atlas completion.',
      category: 'humanities',
      targetAudienceAr: 'معلمو التاريخ والجغرافيا والدراسات الاجتماعية',
      targetAudienceEn: 'History & Geography Educators',
      iconName: 'Globe2',
      isAvailable: false,
      isFree: false,
      priceMonthly: 6,
      version: '0.7.0-beta',
      featuresAr: [
        'خرائط صماء عالية الدقة للطباعة A4 مع دبابيس ترقيم تلقائية ومفتاح إجابة مرافق',
        'خطوط زمنية أفقية ورأسية لتنظيم الأحداث التاريخية والمعاهدات والفترات',
      ],
      featuresEn: [
        'Crisp printable outline maps with numbered pins and automatic answer keys',
        'Horizontal and vertical historical timeline builders for chapters & exams',
      ],
    },
    {
      id: 'lib_omr_bubble_grader',
      slug: 'omr_bubble_grader',
      nameAr: 'مختبر أوراق الإجابة الفقاعية (OMR) والتصحيح الآلي',
      nameEn: 'OMR Bubble Sheets & Automated Grading Lab',
      taglineAr:
        'توليد ورقة تظليل (Bubble Sheet) مخصصة لكل نموذج امتحان ومرتبطة برمز QR مع تصحيح آلي سريع وتحليل نسب النجاح.',
      taglineEn:
        'Generate version-linked printable bubble sheets with QR codes, fast automated grading workflows, and item-level analytics.',
      usageGuideAr:
        'مخصص لجميع المعلمين والمدارس والجامعات لتسريع تصحيح الاختبارات الموضوعية (اختيار من متعدد وصح/خطأ).',
      usageGuideEn: 'Ideal for schools and universities running objective MCQ/True-False exams at scale.',
      category: 'publishing',
      targetAudienceAr: 'المدارس · الجامعات · المراكز التعليمية',
      targetAudienceEn: 'Schools, Universities & Exam Centers',
      iconName: 'FileSpreadsheet',
      isAvailable: false,
      isFree: false,
      priceMonthly: 10,
      version: '0.9.0-beta',
      featuresAr: [
        'توليد ورقة إجابة مظلّلة مطابقة تماماً لعدد أسئلة النموذج وربطها برمز QR الفريد',
        'تقرير تحليل صعوبة الأسئلة وتوزيع درجات الطلاب وتصدير النتائج إلى Excel',
      ],
      featuresEn: [
        'Auto-generated bubble sheets synchronized to each exam version QR seed',
        'Item difficulty analysis, score histograms, and one-click Excel export',
      ],
    },
    {
      id: 'lib_computer_flowcharts',
      slug: 'computer_flowcharts',
      nameAr: 'مختبر الحاسب والبرمجة وخرائط التدفق',
      nameEn: 'Computer Science & Flowcharts Lab',
      taglineAr:
        'رسم خرائط التدفق (Flowcharts)، جداول الحقيقة (Truth Tables)، البوابات المنطقية، وتمثيل هياكل البيانات والمقتطفات البرمجية.',
      taglineEn:
        'Build crisp flowcharts, truth tables, logic diagrams, data structure visuals, and syntax-highlighted code snippets.',
      usageGuideAr:
        'مخصص لمعلمي الحاسب الآلي وتكنولوجيا المعلومات وكليات الهندسة والحاسبات.',
      usageGuideEn: 'Built for Computer Science, IT, and Software Engineering instructors.',
      category: 'science',
      targetAudienceAr: 'معلمو الحاسب الآلي والبرمجة والهندسة',
      targetAudienceEn: 'CS, IT & Engineering Educators',
      iconName: 'Sparkles',
      isAvailable: false,
      isFree: true,
      priceMonthly: 0,
      version: '0.8.0-beta',
      featuresAr: [
        'عناصر خرائط التدفق القياسية (بداية، قرار، إدخال/إخراج، حلقة) مع ربط الأسهم تلقائياً',
        'تنسيق الأكواد البرمجية مع تتبع المخرجات وإدراجها كأمثلة أو أسئلة تتبع في الامتحان',
      ],
      featuresEn: [
        'Standard flowchart symbols with clean auto-routed connectors',
        'Formatted code blocks paired with output tracing exam exercises',
      ],
    },
  ];
}

export function addonLibraryToSupabaseRow(lib: AddonLibrary): Record<string, unknown> {
  return {
    id: lib.id,
    slug: lib.slug,
    name_ar: lib.nameAr,
    name_en: lib.nameEn,
    tagline_ar: lib.taglineAr,
    tagline_en: lib.taglineEn,
    usage_guide_ar: lib.usageGuideAr,
    usage_guide_en: lib.usageGuideEn,
    category: lib.category,
    target_audience_ar: lib.targetAudienceAr,
    target_audience_en: lib.targetAudienceEn,
    icon_name: lib.iconName,
    is_available: lib.isAvailable,
    is_free: lib.isFree,
    price_monthly: lib.priceMonthly,
    version: lib.version,
    features_ar: lib.featuresAr,
    features_en: lib.featuresEn,
  };
}
