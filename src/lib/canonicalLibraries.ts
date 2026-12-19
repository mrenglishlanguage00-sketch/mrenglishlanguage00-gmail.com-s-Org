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
      nameEn: 'Plane Geometry & Math Diagrams Studio',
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
      version: '1.0.0',
      featuresAr: [
        '+375 نموذجاً هندسياً مستوياً جاهزاً: فيثاغورس، إقليدس، طاليس والتشابه، الدوائر المتداخلة والمتماسة، المضلعات، والمزيد',
        'تبديل فوري بين الأرقام العربية (٠١٢٣) والإنجليزية (0123) ولوحة رموز عربية سريعة (أ، ب، جـ، د، هـ، م)',
        'رسم حر من الصفر مع تحريك الرؤوس بالسحب، وإضافة علامات القائمة والتساوي والتوازي وتظليل المساحات',
        'حفظ الأشكال في مكتبتك الخاصة وتأليف السؤال وإدراجه مباشرة في الامتحان مع بقاء الشكل ملتصقاً بالسؤال في كل النماذج',
      ],
      featuresEn: [
        '375+ pure Plane Geometry presets: Pythagoras, Euclid, Thales similarity, concentric & tangent circles, cyclic quads, and polygons',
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
      nameEn: 'Organic Chemistry, Reactions & Lab Studio',
      taglineAr:
        'استوديو كيمياء متكامل: حلقات البنزين والهيدروكربونات، موازن معادلات وحاسبة الكتلة المولية، خلايا جلفانية ومنحنيات الطاقة.',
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
      version: '2.0.0',
      featuresAr: [
        'موازن معادلات كيميائية ذكي وحاسبة كتلة مولية (g/mol) فورية مع نسخ مباشر للسؤال أو نموذج الإجابة',
        'قوالب جاهزة شاملة: البنزين، الفينول، الهيدروكربونات، التفاعلات المتزنة، خلية دانيال الجلفانية، المعايرة بالسحاحة، وذرة بور',
        'رسم حر من الصفر: ختم الحلقات السداسية والخماسية، روابط أحادية/ثنائية/ثلاثية/إسفينية/تناسقية، وزجاجيات المختبر',
        'إدراج مرتبط بسؤال الامتحان يطبع بدقة متناهية على ورقة A4 ويُصدّر بصيغة Word وPNG',
      ],
      featuresEn: [
        'Automatic stoichiometric equation balancer & exact molar mass (g/mol) calculator with 1-click answer insertion',
        '20+ rich presets: Benzene, Phenol, hydrocarbons, Haber equilibrium, Daniell galvanic cell, titration burette, and Bohr atoms',
        'Interactive molecular CAD: ring stamps, single/double/triple/wedge/dashed bonds, reaction arrows, and lab glassware',
        'Atomic question binding for A4 print, PDF, and crisp DOCX export',
      ],
    },
    {
      id: 'lib_physics_circuits',
      slug: 'physics_circuits',
      nameAr: 'مكتبة الفيزياء المتقدمة والدوائر الكهربائية والبصريات',
      nameEn: 'Advanced Physics, Circuits & Optics Lab Studio',
      taglineAr:
        'استوديو فيزيائي وهندسي متكامل: دوائر تيار مستمر ومتردد، كيرشوف، بوابات منطقية، عدسات ومرايا، وميكانيكا القوى مع محلل قياسات لحظي.',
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
      version: '2.0.0',
      featuresAr: [
        'محاكاة وحساب لحظي للدوائر الكهربائية: المقاومة المكافئة R_eq، شدة التيار الكلي، القدرة، محصلة القوى، ومعادلة العدسات والمرايا',
        '٦ مجالات فيزيائية شاملة: قانون أوم والتوالي/التوازي، كيرشوف وويتستون، البوابات المنطقية، البصريات والمنشور، الميكانيكا والبكرات، الكهرومغناطيسية والموجات',
        'تبديل فوري بين الرموز العربية (م، بط، ت، ح، أوم، فولت، ٠١٢٣) والإنجليزية (R, V, I, Ω, 0123) وبين معيار IEC الأوروبي وIEEE الأمريكي',
        'رسم هندسي فيزيائي حر من الصفر بالسحب والربط والتعديل المزدوج لأي قيمة، مع إدراج مباشر في الورقة الرسمية A4 وتصدير Word عالي الدقة',
      ],
      featuresEn: [
        'Real-time physics solver: Nodal DC analysis (Req, current, power), thin-lens image magnification, and vector net force calculation',
        '6 complete domains: DC Ohm/Series/Parallel, Kirchhoff/Wheatstone/RLC, Logic Gates, Lenses/Mirrors/Prisms, Inclines/Pulleys/Springs, Solenoids/Waves',
        'Instant RTL Arabic ↔ LTR English unit & symbol switching plus IEC rectangular / IEEE zigzag resistor toggle',
        'Interactive scratch schematic CAD with direct Question Authoring, A4 print fidelity, and crisp DOCX raster export',
      ],
    },
    {
      id: 'lib_algebra_studio',
      slug: 'algebra_studio',
      nameAr: 'مكتبة الجبر الشاملة (من الابتدائي للجامعي)',
      nameEn: 'Complete Algebra Studio (Primary to University)',
      taglineAr:
        'استوديو متخصص بالكامل في الجبر فقط: خط الأعداد والميزان الجبري، الدوال وكثيرات الحدود، المتباينات، الأعداد المركبة ومستوى أرجاند، والمصفوفات والمحددات.',
      taglineEn:
        '100% Pure Algebra studio: primary number lines & balance scales, polynomials & functions, inequalities, complex Argand plane, and matrices & determinants.',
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
      version: '3.0.0',
      featuresAr: [
        'تغطية شاملة للجبر فقط من الابتدائي للجامعي: قفزات خط الأعداد، ميزان المعادلات، جدول المدخلات والمخرجات، الدوال الجبرية، المتباينات، مستوى أرجاند، والمصفوفات',
        'تعريب وأنجلزة ١٠٠٪ لكل العناصر: د(س) وس² وجا ولو وت وأرقام عربية ٠١٢٣ بالعربية ↔ f(x), x², sin, log, i والأرقام اللاتينية بالإنجليزية',
        'محلل جبري لحظي متعدد الوحدات: حل التربيعية، الأنظمة الخطية ٢×٢ و٣×٣، الأعداد المركبة والصورة القطبية وديموافر، ومحدد ومعكوس المصفوفات',
        '٤٥+ قالباً منهجياً جاهزاً في الجبر مع إدراج مباشر في الورقة الرسمية A4 وتصدير Word عالي الدقة',
      ],
      featuresEn: [
        '100% Pure Algebra from Primary to University: number-line hops, balance scales, function tables, polynomials, inequalities, Argand complex plane, and matrices',
        'Complete bilingual Arabic ↔ English math engine: د(س), س², جا, لو, ت, ٠١٢٣ ↔ f(x), x², sin, log, i, 0123 across labels, axes, and expressions',
        'Multi-module live Algebra solver: quadratic roots/vertex, 2×2 & 3×3 systems, complex polar & De Moivre roots, and matrix determinants/inverses',
        '45+ pure Algebra curriculum presets with direct A4 exam binding and crisp Word (.docx) export',
      ],
    },
    {
      id: 'lib_calculus_analysis',
      slug: 'calculus_analysis',
      nameAr: 'مكتبة التفاضل والتكامل والتحليل الرياضي',
      nameEn: 'Calculus & Mathematical Analysis Studio',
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
      nameEn: 'Statistics, Probability & Data Studio',
      taglineAr:
        'مكتبة متخصصة مستقلة للمدرجات التكرارية، منحنى التوزيع الطبيعي (جاوس)، الصندوق وطرفيه، أشجار الاحتمالات، وأشكال فن والارتباط.',
      taglineEn:
        'Dedicated Statistics & Probability studio for histograms, normal bell curves, box plots, probability trees, Venn diagrams, and regression.',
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
