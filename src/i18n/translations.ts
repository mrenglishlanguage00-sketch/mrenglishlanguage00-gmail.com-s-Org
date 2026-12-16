import type { AppLanguage, BloomLevel, DifficultyLevel, QuestionType, UiDialect } from '../types/exam';

export function pickDialect<T>(dialect: UiDialect, fusha: T, egyptian: T, en: T): T {
  if (dialect === 'en') return en;
  if (dialect === 'ar_egyptian') return egyptian;
  return fusha;
}

export const UI_DIALECT_LABELS: Record<UiDialect, { short: string; full: string }> = {
  ar_fusha: { short: 'فصحى', full: 'العربية الفصحى' },
  ar_egyptian: { short: 'مصري', full: 'العربية المصرية' },
  en: { short: 'EN', full: 'English' },
};

export interface QuestionTypeDescriptor {
  value: QuestionType;
  labelAr: string; // Fus'ha
  labelEg: string; // Egyptian Arabic
  labelEn: string;
  hintAr: string;
  hintEg: string;
  hintEn: string;
  category: 'objective' | 'subjective' | 'structured' | 'bloom';
  group: 'objective' | 'essay_lang' | 'tables_matching' | 'stem_diagrams';
}

export const QUESTION_TYPES: QuestionTypeDescriptor[] = [
  {
    value: 'mcq_single',
    labelAr: 'اختيار من متعدد (إجابة واحدة)',
    labelEg: 'اختيار من متعدد (إجابة واحدة صح)',
    labelEn: 'Multiple Choice (Single)',
    hintAr: 'سؤال مع اختيارات يحدد الطالب إجابة واحدة صحيحة فقط.',
    hintEg: 'سؤال فيه اختيارات والطالب بيختار إجابة واحدة بس.',
    hintEn: 'Single correct choice among multiple options.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'mcq_multi',
    labelAr: 'اختيار من متعدد (أكثر من إجابة)',
    labelEg: 'اختيار من متعدد (ينفع أكتر من إجابة)',
    labelEn: 'Multiple Choice (Multi)',
    hintAr: 'يسمح باختيار أكثر من إجابة صحيحة.',
    hintEg: 'ممكن يكون فيه إجابتين أو أكتر صح في السؤال.',
    hintEn: 'Allow selecting more than one correct answer.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'true_false',
    labelAr: 'صح أم خطأ',
    labelEg: 'صح ولا غلط',
    labelEn: 'True / False',
    hintAr: 'عبارة يضع الطالب أمامها علامة (صح) أو (خطأ).',
    hintEg: 'جملة والطالب يكتب صح ولا غلط.',
    hintEn: 'Statement evaluated as True or False.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'true_false_justify',
    labelAr: 'صح أم خطأ مع التعليل أو التصويب',
    labelEg: 'صح ولا غلط مع تصحيح الغلط أو ذكر السبب',
    labelEn: 'True / False with Justification',
    hintAr: 'يختار الطالب صح/خطأ مع كتابة السبب أو تصويب الخطأ.',
    hintEg: 'يختار صح ولا غلط ويكتب السبب أو يصلح الغلط.',
    hintEn: 'True/False with an added justification or correction line.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'fill_blank',
    labelAr: 'أكمل الفراغ',
    labelEg: 'أكمل النقط / الفراغ',
    labelEn: 'Fill in the Blank',
    hintAr: 'جملة بها موضع فارغ يكمله الطالب بإجابة قصيرة.',
    hintEg: 'جملة ناقصة كلمة أو رقم والطالب يكملها.',
    hintEn: 'Sentence with blank space completed by the student.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'word_bank_fill',
    labelAr: 'أكمل من الكلمات المعطاة',
    labelEg: 'اختار من الكلمات اللي بين القوسين وكمل',
    labelEn: 'Fill from Word List',
    hintAr: 'قائمة كلمات بأعلى السؤال يختار منها الطالب لإكمال الجمل.',
    hintEg: 'شوية كلمات في صندوق فوق والطالب يوزعها في الفراغات.',
    hintEn: 'Box of given words to fill blanks below.',
    category: 'structured',
    group: 'objective',
  },
  {
    value: 'cloze_passage',
    labelAr: 'أكمل الفراغات داخل النص',
    labelEg: 'قطعة كاملة فيها فراغات تتكمل من فوق',
    labelEn: 'Passage with Blanks',
    hintAr: 'فقرة متكاملة بها عدة فراغات مرقمة يكملها الطالب.',
    hintEg: 'فقرة مترابطة فيها كذا مكان فاضي والطالب يكملهم.',
    hintEn: 'Connected paragraph with multiple numbered blanks.',
    category: 'structured',
    group: 'objective',
  },
  {
    value: 'scientific_term',
    labelAr: 'اكتب المصطلح العلمي',
    labelEg: 'اكتب المصطلح العلمي المناسب',
    labelEn: 'Write the Scientific Term',
    hintAr: 'تعريف يكتب الطالب أمامه الاسم أو المصطلح الدال عليه.',
    hintEg: 'وصف أو تعريف والطالب يكتب اسم المصطلح بتاعه.',
    hintEn: 'Student writes the exact term matching the definition.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'error_correction',
    labelAr: 'صوّب ما تحته خط',
    labelEg: 'صلّح الكلمة اللي تحتها خط',
    labelEn: 'Error Correction',
    hintAr: 'جملة بها كلمة خاطئة يكتب الطالب تصويبها.',
    hintEg: 'جملة فيها كلمة غلط تحتها خط والطالب يكتب الصح بتاعها.',
    hintEn: 'Student corrects the underlined word or phrase.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'find_mistake',
    labelAr: 'اكتشف الخطأ وصحّحه',
    labelEg: 'طلّع الغلطة الموجودة وصلّحها',
    labelEn: 'Spot & Fix the Mistake',
    hintAr: 'مسألة أو عبارة تحتوي على خطأ غير محدد يكتشفه الطالب ويصححه.',
    hintEg: 'حل أو جملة فيها غلطة والطالب يدور عليها ويصححها.',
    hintEn: 'Find the hidden mistake in a statement or solution and fix it.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'assertion_reason',
    labelAr: 'العبارة والتعليل (السبب والنتيجة)',
    labelEg: 'العبارة والسبب بتاعها (هل التعليل صح؟)',
    labelEn: 'Statement & Reason',
    hintAr: 'عبارة أولى وتعليل ثانٍ يحدد الطالب مدى صحة كل منهما والربط بينهما.',
    hintEg: 'جملتين (عبارة وسبب) والطالب يختار إذا كان السبب بيفسر العبارة ولا لأ.',
    hintEn: 'Evaluate two statements and whether the second explains the first.',
    category: 'objective',
    group: 'objective',
  },
  {
    value: 'regular_table',
    labelAr: 'جدول عادي (بيانات مع سؤال)',
    labelEg: 'جدول عادي فيه بيانات وعليه سؤال',
    labelEn: 'Regular Data Table & Prompt',
    hintAr: 'جدول منظم بصفوف وأعمدة كاملة وإطار مخصص، يقرأه الطالب ويجيب عن السؤال تحته.',
    hintEg: 'جدول منسق تعمله بالصفوف والأعمدة والإطار اللي تحبه وتكتب عليه سؤال للطالب.',
    hintEn: 'Standard formatted table with full cells and a student prompt underneath.',
    category: 'structured',
    group: 'tables_matching',
  },
  {
    value: 'table_completion',
    labelAr: 'جدول إكمال الفراغات',
    labelEg: 'جدول فيه خانات فاضية يكملها الطالب',
    labelEn: 'Fill-in-the-Blanks Table',
    hintAr: 'جدول به خانات فارغة يستنتج الطالب قيمها ويكتبها داخل الخلايا.',
    hintEg: 'جدول فيه كام خانة فاضية والطالب يكمل الناقص فيها.',
    hintEn: 'Table containing blank cells for the student to fill in.',
    category: 'structured',
    group: 'tables_matching',
  },
  {
    value: 'data_table',
    labelAr: 'قراءة وتحليل جدول إحصائي',
    labelEg: 'قراءة واستنتاج أرقام من جدول',
    labelEn: 'Data Table Analysis',
    hintAr: 'جدول قيم أو قياسات يستخرج الطالب منه علاقات أو نسباً أو نتائج.',
    hintEg: 'جدول أرقام أو تجارب والطالب يحسب أو يستنتج منه المطلوب.',
    hintEn: 'Analyze numerical or experimental table values.',
    category: 'structured',
    group: 'tables_matching',
  },
  {
    value: 'comparison',
    labelAr: 'مقارنة (جدول أوجه الشبه والاختلاف)',
    labelEg: 'قارن بين حاجتين في جدول',
    labelEn: 'Comparison Table',
    hintAr: 'مقارنة منظمة بين مفهومين أو عنصرين في عدة أوجه.',
    hintEg: 'مقارنة واضحة بين مصطلحين أو حالتين في جدول منسق.',
    hintEn: 'Structured comparison table between two concepts.',
    category: 'subjective',
    group: 'tables_matching',
  },
  {
    value: 'matching',
    labelAr: 'توصيل (العمود أ بالعمود ب)',
    labelEg: 'وصّل العمود (أ) باللي يناسبه في (ب)',
    labelEn: 'Matching Pairs',
    hintAr: 'عمودان متقابلان يصل الطالب بين كل عنصر وما يوافقه.',
    hintEg: 'قائمتين قصاد بعض والطالب يوصل كل جملة بالصح بتاعها.',
    hintEn: 'Match each item in Column A with Column B.',
    category: 'structured',
    group: 'tables_matching',
  },
  {
    value: 'ordering',
    labelAr: 'رتّب الأحداث أو الخطوات',
    labelEg: 'رتّب الخطوات أو الأحداث بالترتيب الصح',
    labelEn: 'Sequencing / Ordering',
    hintAr: 'عناصر مبعثرة يرتبها الطالب تصاعدياً أو زمنياً أو منطقياً.',
    hintEg: 'حاجات مش مترتبة والطالب يرتبها من الأول للآخر.',
    hintEn: 'Arrange scrambled steps, numbers, or events in order.',
    category: 'structured',
    group: 'tables_matching',
  },
  {
    value: 'classification',
    labelAr: 'صنّف في مجموعات',
    labelEg: 'قسّم وصنّف العناصر في مجموعات',
    labelEn: 'Classification / Categorize',
    hintAr: 'توزيع مجموعة مفردات تحت فئتين أو أكثر.',
    hintEg: 'كلمات أو عناصر والطالب يوزع كل واحدة في الخانة المناسبة ليها.',
    hintEn: 'Sort given items into named categories.',
    category: 'structured',
    group: 'tables_matching',
  },
  {
    value: 'reading_passage',
    labelAr: 'قطعة فهم مقروء (مع أسئلة فرعية)',
    labelEg: 'قطعة قراءة وعليها كذا سؤال تحتها',
    labelEn: 'Reading Passage (+ Sub-questions)',
    hintAr: 'نص قرائي واحد يليه عدد من الأسئلة الفرعية المتنوعة.',
    hintEg: 'نص واحد تكتبه مرة وتضيف تحته أسئلة اختيارات ومقالي براحتك.',
    hintEn: 'Passage text with linked sub-questions underneath.',
    category: 'structured',
    group: 'essay_lang',
  },
  {
    value: 'case_study',
    labelAr: 'دراسة حالة (مع أسئلة فرعية)',
    labelEg: 'موقف أو تجربة عملية وعليها أسئلة',
    labelEn: 'Case Study (+ Sub-questions)',
    hintAr: 'موقف علمي أو عملي يتبعه عدة أسئلة فرعية.',
    hintEg: 'حالة أو مسألة مجمعة وتحتها أسئلة متفرعة.',
    hintEn: 'Real-world scenario followed by linked sub-questions.',
    category: 'structured',
    group: 'essay_lang',
  },
  {
    value: 'short_answer',
    labelAr: 'إجابة قصيرة مباشرة',
    labelEg: 'سؤال إجابته مختصرة في سطر أو سطرين',
    labelEn: 'Direct Short Answer',
    hintAr: 'سؤال مباشر يحتاج إجابة محددة وموجزة في سطر واحد أو سطرين.',
    hintEg: 'سؤال خفيف إجابته كلمة أو سطر واحد مباشر.',
    hintEn: 'Concise 1–2 line direct response question.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'short_essay',
    labelAr: 'مقالي قصير / وضح واشرح',
    labelEg: 'سؤال مقالي صغير (اشرح / وضح)',
    labelEn: 'Short Essay / Explain',
    hintAr: 'إجابة مفتوحة موجزة تشرح فكرة أو سبباً.',
    hintEg: 'سؤال مقالي مختصر يشرح فيه الطالب الإجابة في كام سطر.',
    hintEn: 'Focused open-ended explanation question.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'long_essay',
    labelAr: 'مقالي مطوّل / موضوع تعبير',
    labelEg: 'مقال طويل أو موضوع تعبير',
    labelEn: 'Long Essay / Composition',
    hintAr: 'كتابة مقال متكامل أو شرح تفصيلي بعدة فقرات.',
    hintEg: 'سؤال يحتاج كتابة طويلة أو موضوع تعبير متكامل.',
    hintEn: 'Extended essay or full composition prompt.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'definition',
    labelAr: 'عرّف / ما المقصود بـ',
    labelEg: 'عرّف أو إيه المقصود بـ',
    labelEn: 'Define / What is Meant By',
    hintAr: 'سؤال يطلب تعريفاً دقيقاً لمفهوم أو قاعدة.',
    hintEg: 'يطلب من الطالب يكتب تعريف مصطلح أو قانون.',
    hintEn: 'Ask the student to define key concepts clearly.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'cause_effect',
    labelAr: 'علل / بم تفسر / ما النتائج المترتبة',
    labelEg: 'علل / ليه بيحصل كذا / ما النتائج',
    labelEn: 'Cause & Effect / Explain Why',
    hintAr: 'بيان السبب العلمي أو النتائج المترتبة على ظاهرة أو حدث.',
    hintEg: 'أسئلة علل وبم تفسر وما النتائج المترتبة.',
    hintEn: 'Explain why something happens or its outcomes.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'grammar_parsing',
    labelAr: 'نحو وإعراب واستخراج',
    labelEg: 'نحو وإعراب واستخراج من الفقرة',
    labelEn: 'Grammar & Parsing',
    hintAr: 'إعراب كلمات وتراكيب واستخراج قواعد نحوية أو صرفية.',
    hintEg: 'أعرب ما تحته خط واستخرج من القطعة.',
    hintEn: 'Sentence parsing, syntax, and grammar extraction.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'poetry_rhetoric',
    labelAr: 'نصوص وبلاغة ومواطن جمال',
    labelEg: 'أبيات شعر وبلاغة ومظاهر جمال',
    labelEn: 'Literature, Poetry & Rhetoric',
    hintAr: 'تحليل أبيات شعرية أو مواطن جمالية وصور بيانية.',
    hintEg: 'أبيات شعر أو نص أدبي وأسئلة على الجماليات والمعاني.',
    hintEn: 'Poetry appreciation, literary devices, and rhetoric.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'dialogue_completion',
    labelAr: 'أكمل الحوار / المحادثة',
    labelEg: 'كمّل المحادثة بين شخصين',
    labelEn: 'Complete the Dialogue',
    hintAr: 'حوار بين طرفين به عبارات ناقصة يكملها الطالب.',
    hintEg: 'محادثة بين اتنين فيها كلام ناقص والطالب يكمله.',
    hintEn: 'Two-person dialogue with missing turns to complete.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'rewrite_transform',
    labelAr: 'أعد كتابة الجملة / حوّل الصيغة',
    labelEg: 'عيد كتابة الجملة بالصيغة المطلوبة',
    labelEn: 'Rewrite / Transform Sentence',
    hintAr: 'إعادة صياغة جملة مع تغيير الزمن أو الأسلوب أو الأداة.',
    hintEg: 'غيّر زمن الجملة أو استخدم الكلمة اللي بين القوسين.',
    hintEn: 'Rewrite using the requested grammatical form.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'translation',
    labelAr: 'ترجمة',
    labelEg: 'ترجمة (من وإلى العربية)',
    labelEn: 'Translation',
    hintAr: 'ترجمة فقرة أو جمل بين العربية واللغة الأجنبية.',
    hintEg: 'ترجم الجملة للعربي أو للإنجليزي.',
    hintEn: 'Translate sentences or passages accurately.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'listening_prompt',
    labelAr: 'سؤال استماع أو إملاء',
    labelEg: 'سؤال استماع أو نص إملاء',
    labelEn: 'Listening / Dictation Prompt',
    hintAr: 'سؤال يُلقى شفهياً أو عبر تسجيل صوتي في الاختبار.',
    hintEg: 'سؤال بيسمعه الطالب من المدرس في اللجنه أو من التسجيل.',
    hintEn: 'Oral listening comprehension or dictation question.',
    category: 'subjective',
    group: 'essay_lang',
  },
  {
    value: 'mathematics',
    labelAr: 'مسألة رياضية / جبر',
    labelEg: 'مسألة رياضة / جبر بخطوات الحل',
    labelEn: 'Mathematics / Algebra Problem',
    hintAr: 'مسألة حسابية أو جبرية تتطلب خطوات حل واضحة.',
    hintEg: 'مسألة جبر أو حساب الطالب يكتب خطواتها.',
    hintEn: 'Algebraic or numerical math problem with steps.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'proof_geometry',
    labelAr: 'برهان هندسي (معطيات / مطلوب / برهان)',
    labelEg: 'برهان هندسة (بالمعطيات والمطلوب)',
    labelEn: 'Geometry Proof',
    hintAr: 'يُطبع بنظام البرهان الهندسي المنظم مع مساحة للرسم والخطوات.',
    hintEg: 'مسألة برهان هندسي منظمة فيها المعطيات والمطلوب والبرهان.',
    hintEn: 'Structured proof with Given, To Prove, and Proof lines.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'graph_plot',
    labelAr: 'رسم بياني / تمثيل دالة',
    labelEg: 'ارسم الدالة أو مثّل على الشبكة البيانية',
    labelEn: 'Graph Plotting / Sketch Curve',
    hintAr: 'يطلب من الطالب تمثيل دالة أو بيانات على شبكة رسم بياني.',
    hintEg: 'الطالب يرسم المنحنى أو يحدد النقط على الشبكة.',
    hintEn: 'Plot a function, line, or data curve on a grid.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'word_problem',
    labelAr: 'مسألة كلامية / تطبيقية',
    labelEg: 'مسألة كلامية من الحياة العملية',
    labelEn: 'Applied Word Problem',
    hintAr: 'مشكلة حياتية أو علمية تتحول إلى معادلة وخطوات حل.',
    hintEg: 'مسألة قصة كلامية يحولها الطالب لحسابات ومعادلات.',
    hintEn: 'Story or real-life quantitative problem.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'equations',
    labelAr: 'معادلات كيميائية أو فيزيائية',
    labelEg: 'معادلات كيمياء أو فيزياء وموزونتها',
    labelEn: 'Physics / Chemistry Equations',
    hintAr: 'كتابة وموازنة المعادلات الكيميائية أو تطبيق القوانين الفيزيائية.',
    hintEg: 'أكمل المعادلة الكيميائية أو حل بقانون الفيزياء.',
    hintEn: 'Chemical reaction equations or physics derivations.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'diagram_label',
    labelAr: 'تسمية رسم أو أجزاء شكل',
    labelEg: 'اكتب البيانات على الرسم',
    labelEn: 'Diagram Drawing / Labeling',
    hintAr: 'رسم علمي أو جهاز مع أرقام يكتب الطالب مدلول كل رقم.',
    hintEg: 'رسمة عليها أرقام والطالب يكتب اسم كل جزء.',
    hintEn: 'Label numbered parts on a figure or draw a diagram.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'map_chart_label',
    labelAr: 'خريطة صمّاء أو نموذج مرقّم',
    labelEg: 'خريطة عليها أرقام وبيانات',
    labelEn: 'Map / Chart Numbered Labels',
    hintAr: 'خريطة أو رسم توضيحي بأرقام يحدد الطالب بياناتها.',
    hintEg: 'خريطة جغرافية أو رسم بياني بأرقام والطالب يكمل البيانات.',
    hintEn: 'Numbered map or chart callouts for identification.',
    category: 'structured',
    group: 'stem_diagrams',
  },
  {
    value: 'image_based',
    labelAr: 'سؤال معتمد على صورة',
    labelEg: 'سؤال عليه صورة أو لقطة توضيحية',
    labelEn: 'Image-Based Question',
    hintAr: 'صورة أو تجربة مصورة يُطرح حولها سؤال تحليلي.',
    hintEg: 'صورة يبص عليها الطالب ويجاوب على السؤال.',
    hintEn: 'Question centered on an uploaded image or photo.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'coding',
    labelAr: 'برمجة وتتبع كود',
    labelEg: 'كود برمجة وتتبع مخرجاته',
    labelEn: 'Coding / Algorithm Trace',
    hintAr: 'مقطع برمجي أو خوارزمية يكتب الطالب مخرجاتها أو يكملها.',
    hintEg: 'كود برمجة والطالب يتوقّع الناتج أو يكتب الدالة.',
    hintEn: 'Code snippet tracing or algorithm writing.',
    category: 'subjective',
    group: 'stem_diagrams',
  },
  {
    value: 'bloom_application',
    labelAr: 'سؤال تطبيق عملي مباشر',
    labelEg: 'سؤال تطبيق عملي على الدرس',
    labelEn: 'Practical Application',
    hintAr: 'تطبيق القاعدة العلمية في موقف جديد.',
    hintEg: 'تطبيق مباشر للقانون اللي اتشرح في الدرس.',
    hintEn: 'Apply learned rules to solve a practical scenario.',
    category: 'bloom',
    group: 'stem_diagrams',
  },
  {
    value: 'bloom_analysis',
    labelAr: 'سؤال تحليل واستنتاج',
    labelEg: 'سؤال تفكير واستنتاج العلاقات',
    labelEn: 'Analysis & Reasoning',
    hintAr: 'تفكيك الظاهرة واستنتاج العلاقة بين السبب والنتيجة.',
    hintEg: 'سؤال محتاج تفكير وربط بين المعطيات.',
    hintEn: 'Break down evidence and infer relationships.',
    category: 'bloom',
    group: 'essay_lang',
  },
  {
    value: 'bloom_synthesis',
    labelAr: 'سؤال ابتكار وتصميم حل',
    labelEg: 'سؤال ابتكار وربط أفكار جديدة',
    labelEn: 'Synthesis & Design',
    hintAr: 'دمج أكثر من فكرة لبناء حل جديد أو مقترح.',
    hintEg: 'سؤال يخلي الطالب يربط كذا فكرة ويطلع بحل جديد.',
    hintEn: 'Combine concepts to propose or design a new solution.',
    category: 'bloom',
    group: 'essay_lang',
  },
  {
    value: 'bloom_evaluation',
    labelAr: 'سؤال تقييم وإبداء الرأي العلمي',
    labelEg: 'سؤال تقييم ورأي بالدليل',
    labelEn: 'Evaluation & Critique',
    hintAr: 'الحكم على صحة موقف أو اختيار الحل الأفضل مع التعليل.',
    hintEg: 'الطالب يقول رأيه أو يقيّم إجابة بالدليل.',
    hintEn: 'Judge, critique, or defend a conclusion with evidence.',
    category: 'bloom',
    group: 'essay_lang',
  },
];

export const DIFFICULTY_LABELS: Record<DifficultyLevel, { ar: string; eg: string; en: string }> = {
  easy: { ar: 'سهل', eg: 'سهل', en: 'Easy' },
  medium: { ar: 'متوسط', eg: 'متوسط', en: 'Medium' },
  hard: { ar: 'صعب', eg: 'صعب / للمتفوقين', en: 'Hard' },
};

export const BLOOM_LABELS: Record<BloomLevel, { ar: string; eg: string; en: string }> = {
  remember: { ar: 'تذكر وحفظ', eg: 'حفظ وتذكر', en: 'Remember' },
  understand: { ar: 'فهم واستيعاب', eg: 'فهم واستيعاب', en: 'Understand' },
  apply: { ar: 'تطبيق عملي', eg: 'تطبيق وحل', en: 'Apply' },
  analyze: { ar: 'تحليل واستنتاج', eg: 'تفكير وتحليل', en: 'Analyze' },
  evaluate: { ar: 'تقييم وحكم', eg: 'تقييم ورأي', en: 'Evaluate' },
  create: { ar: 'إبداع وابتكار', eg: 'إبداع وربط', en: 'Create' },
};

export function getQuestionTypeLabel(
  type: QuestionType,
  langOrDialect: AppLanguage | UiDialect
): string {
  const found = QUESTION_TYPES.find((t) => t.value === type);
  if (!found) return type;
  if (langOrDialect === 'en') return found.labelEn;
  if (langOrDialect === 'ar_egyptian') return found.labelEg;
  return found.labelAr;
}

export function getQuestionTypeHint(
  type: QuestionType,
  dialect: UiDialect
): string {
  const found = QUESTION_TYPES.find((t) => t.value === type);
  if (!found) return '';
  if (dialect === 'en') return found.hintEn;
  if (dialect === 'ar_egyptian') return found.hintEg;
  return found.hintAr;
}

export function getDifficultyLabel(level: DifficultyLevel, langOrDialect: AppLanguage | UiDialect): string {
  const item = DIFFICULTY_LABELS[level];
  if (!item) return level;
  if (langOrDialect === 'en') return item.en;
  if (langOrDialect === 'ar_egyptian') return item.eg;
  return item.ar;
}

export function getBloomLabel(level: BloomLevel, langOrDialect: AppLanguage | UiDialect): string {
  const item = BLOOM_LABELS[level];
  if (!item) return level;
  if (langOrDialect === 'en') return item.en;
  if (langOrDialect === 'ar_egyptian') return item.eg;
  return item.ar;
}

export const UI_COPY = {
  ar: {
    brand: 'Exam Store',
    navFeatures: 'الإمكانيات',
    navWorkflow: 'آلية العمل',
    navPricing: 'الخطط',
    navGuide: 'دليل الاستخدام',
    login: 'تسجيل الدخول',
    register: 'إنشاء حساب معلم',
    dashboard: 'لوحة التحكم',
    logout: 'تسجيل الخروج',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    switchLang: 'English',
    heroTitle: 'صناعة الامتحانات الورقية الرسمية وتوليد النماذج المتكافئة بدقة A4',
    heroSubtitle:
      'منصة متكاملة للمعلمين وأعضاء هيئة التدريس: صمّم ترويسة امتحانك، أضف أسئلتك بالصور والمعادلات، وولّد نماذج متعددة (أ، ب، ج، د) متكافئة الدرجة والصعوبة مع مفاتيح إجابة وورقة تظليل جاهزة للطباعة.',
    heroCtaPrimary: 'أنشئ حساب معلم الآن',
    heroCtaSecondary: 'تصفح دليل الاستخدام',
  },
  ar_egyptian: {
    brand: 'Exam Store',
    navFeatures: 'المميزات',
    navWorkflow: 'بيشتغل إزاي',
    navPricing: 'الباقات',
    navGuide: 'شرح المنصة',
    login: 'تسجيل الدخول',
    register: 'افتح حساب معلم',
    dashboard: 'مساحة شغلك',
    logout: 'تسجيل الخروج',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    switchLang: 'English',
    heroTitle: 'اعمل امتحاناتك الرسمية والنماذج المختلفة في دقائق وبمقاس A4 مظبوط',
    heroSubtitle:
      'كل اللي محتاجه المدرس في مكان واحد: صمّم ترويسة الامتحان، اكتب الأسئلة أو ارسم أشكال الجبر والهندسة والفيزياء والكيمياء، وطلّع نماذج (أ، ب، ج، د) متوازنة بنفس الدرجات ومعاها نموذج الإجابة وورقة البابل شيت.',
    heroCtaPrimary: 'سجّل حساب معلم جديد',
    heroCtaSecondary: 'شوف دليل الاستخدام',
  },
  en: {
    brand: 'Exam Store',
    navFeatures: 'Capabilities',
    navWorkflow: 'Workflow',
    navPricing: 'Plans',
    navGuide: 'User Guide',
    login: 'Sign In',
    register: 'Teacher Sign Up',
    dashboard: 'Workspace',
    logout: 'Sign Out',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    switchLang: 'العربية',
    heroTitle: 'Official A4 Paper Exam Authoring & Balanced Multi-Version Generation',
    heroSubtitle:
      'Built for educators and university faculty: design institutional headers, author rich questions with images and equations, and generate equivalent Forms (A, B, C, D) with synchronized answer keys and OMR bubble sheets.',
    heroCtaPrimary: 'Create Teacher Account',
    heroCtaSecondary: 'Explore User Guide',
  },
};

export function getUiCopy(dialect: UiDialect) {
  if (dialect === 'en') return UI_COPY.en;
  if (dialect === 'ar_egyptian') return UI_COPY.ar_egyptian;
  return UI_COPY.ar;
}
