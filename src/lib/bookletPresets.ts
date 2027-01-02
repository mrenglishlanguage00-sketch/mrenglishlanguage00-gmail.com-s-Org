import type {
  BookletAnswerSpaceStyle,
  BookletBindingMode,
  BookletBlock,
  BookletBlockType,
  BookletBoxStyleId,
  BookletChapter,
  BookletCoverTemplate,
  BookletDesignConfig,
  BookletDividerStyleId,
  BookletFormat,
  BookletImageTextLayout,
  BookletLibrarySettings,
  BookletPageFrameId,
  BookletPageNumberBadgeId,
  BookletPageSurface,
  BookletQuestionBoxStyleId,
  BookletRecord,
  BookletRunningStyleId,
  BookletStageBand,
  BookletSubjectCategory,
  BookletThemePreset,
  BookletTocStyleId,
} from '../types/booklet';

export const BOOKLET_FORMAT_SPECS: Record<
  BookletFormat,
  {
    id: BookletFormat;
    labelAr: string;
    labelEn: string;
    descAr: string;
    descEn: string;
    widthMm: number;
    heightMm: number;
    orientation: 'portrait' | 'landscape';
    previewW: number;
    previewH: number;
    defaultMarginMm: number;
    defaultFontPt: number;
  }
> = {
  a4_portrait: {
    id: 'a4_portrait',
    labelAr: 'ملزمة A4 رسمية',
    labelEn: 'A4 Printable Booklet',
    descAr: '210×297 مم · مثالية للطباعة والسلك والتدبيس',
    descEn: '210×297mm · Ideal for spiral & staple binding',
    widthMm: 210,
    heightMm: 297,
    orientation: 'portrait',
    previewW: 794,
    previewH: 1123,
    defaultMarginMm: 16,
    defaultFontPt: 11,
  },
  b5_textbook: {
    id: 'b5_textbook',
    labelAr: 'كتاب جامعي B5',
    labelEn: 'B5 Academic Textbook',
    descAr: '176×250 مم · مقاس الكتب الدراسية والجامعية',
    descEn: '176×250mm · Classic textbook & course pack size',
    widthMm: 176,
    heightMm: 250,
    orientation: 'portrait',
    previewW: 665,
    previewH: 945,
    defaultMarginMm: 14,
    defaultFontPt: 10.5,
  },
  a5_pocket: {
    id: 'a5_pocket',
    labelAr: 'كتيب مراجعة A5',
    labelEn: 'A5 Pocket Summary',
    descAr: '148×210 مم · مراجعة نهائية سريعة وملخصات',
    descEn: '148×210mm · Compact pocket revision guide',
    widthMm: 148,
    heightMm: 210,
    orientation: 'portrait',
    previewW: 560,
    previewH: 794,
    defaultMarginMm: 12,
    defaultFontPt: 9.5,
  },
  slides_16_9: {
    id: 'slides_16_9',
    labelAr: 'عروض شرائح 16:9',
    labelEn: '16:9 Presentation Slides',
    descAr: '297×167 مم · للشرح على الشاشة التفاعلية والأونلاين',
    descEn: '297×167mm · Widescreen classroom & online deck',
    widthMm: 297,
    heightMm: 167,
    orientation: 'landscape',
    previewW: 1123,
    previewH: 631,
    defaultMarginMm: 14,
    defaultFontPt: 13.5,
  },
  handout_2up: {
    id: 'handout_2up',
    labelAr: 'ورق توزيع (شريحتان/A4)',
    labelEn: '2-up Handout Sheet',
    descAr: 'شريحتان في ورقة A4 مع أسطر لملاحظات الطالب',
    descEn: '2 slides per A4 portrait with student note lines',
    widthMm: 210,
    heightMm: 297,
    orientation: 'portrait',
    previewW: 794,
    previewH: 1123,
    defaultMarginMm: 12,
    defaultFontPt: 10,
  },
  handout_4up: {
    id: 'handout_4up',
    labelAr: 'مكثف طباعة (4 شرائح/A4)',
    labelEn: '4-up Compact Handout',
    descAr: '4 شرائح بالورقة A4 لتوفير تكلفة الطباعة',
    descEn: '4 slides per A4 sheet for economical printing',
    widthMm: 210,
    heightMm: 297,
    orientation: 'portrait',
    previewW: 794,
    previewH: 1123,
    defaultMarginMm: 10,
    defaultFontPt: 9,
  },
};

export const BOOKLET_BINDING_OPTIONS: Array<{
  id: BookletBindingMode;
  labelAr: string;
  labelEn: string;
  gutterMm: number;
  alternating: boolean;
}> = [
  { id: 'spiral', labelAr: 'تجليد سلك / حلزوني (+10 مم)', labelEn: 'Spiral / Coil (+10mm)', gutterMm: 10, alternating: true },
  { id: 'perfect', labelAr: 'تجليد كعب / كتاب (+12 مم)', labelEn: 'Perfect / Book Spine (+12mm)', gutterMm: 12, alternating: true },
  { id: 'staple', labelAr: 'تدبيس جانبي (+6 مم)', labelEn: 'Side Staple (+6mm)', gutterMm: 6, alternating: true },
  { id: 'digital', labelAr: 'رقمي متماثل (PDF/شاشات)', labelEn: 'Digital Symmetric', gutterMm: 0, alternating: false },
];

export const BOOKLET_CATEGORIES: Array<{ id: BookletSubjectCategory; labelAr: string; labelEn: string }> = [
  { id: 'all', labelAr: 'جميع التخصصات', labelEn: 'All Subjects' },
  { id: 'math', labelAr: 'الرياضيات', labelEn: 'Mathematics' },
  { id: 'physics', labelAr: 'الفيزياء', labelEn: 'Physics' },
  { id: 'chemistry', labelAr: 'الكيمياء', labelEn: 'Chemistry' },
  { id: 'biology', labelAr: 'الأحياء والجيولوجيا', labelEn: 'Biology & Earth' },
  { id: 'arabic', labelAr: 'اللغة العربية', labelEn: 'Arabic Language' },
  { id: 'english', labelAr: 'اللغة الإنجليزية', labelEn: 'English' },
  { id: 'languages', labelAr: 'اللغات الأخرى', labelEn: 'World Languages' },
  { id: 'humanities', labelAr: 'التاريخ والجغرافيا', labelEn: 'Social Studies' },
  { id: 'islamic', labelAr: 'الشرعيات والأزهر', labelEn: 'Islamic Studies' },
  { id: 'computer', labelAr: 'الحاسب والبرمجة', labelEn: 'CS & Programming' },
  { id: 'commerce', labelAr: 'التجارة والمحاسبة والقانون', labelEn: 'Business & Law' },
  { id: 'technical', labelAr: 'التعليم الفني والهندسي', labelEn: 'Technical & Vocational' },
  { id: 'medical', labelAr: 'الطب والصيدلة والتمريض', labelEn: 'Medicine & Health' },
  { id: 'university', labelAr: 'الجامعة والدراسات العليا', labelEn: 'University & Research' },
  { id: 'arts_culture', labelAr: 'الفنون والثقافة والموسيقى', labelEn: 'Arts, Culture & Music' },
  { id: 'law_philosophy', labelAr: 'القانون والفلسفة والمنطق', labelEn: 'Law & Philosophy' },
  { id: 'general_studies', labelAr: 'المواد العامة والثقافية', labelEn: 'General & Interdisciplinary' },
  { id: 'primary_kids', labelAr: 'التعليم الأساسي والتأسيس', labelEn: 'Primary & Foundations' },
];

export const BOOKLET_STAGES: Array<{ id: BookletStageBand; labelAr: string; labelEn: string }> = [
  { id: 'primary', labelAr: 'المرحلة الابتدائية', labelEn: 'Primary' },
  { id: 'preparatory', labelAr: 'المرحلة الإعدادية', labelEn: 'Preparatory' },
  { id: 'secondary', labelAr: 'المرحلة الثانوية', labelEn: 'Secondary' },
  { id: 'university', labelAr: 'التعليم الجامعي', labelEn: 'University' },
  { id: 'vocational', labelAr: 'التعليم الفني والمهني', labelEn: 'Vocational / Tech' },
  { id: 'adult_training', labelAr: 'مراكز التدريب واللغات', labelEn: 'Training Centers' },
  { id: 'general', labelAr: 'عام لجميع المراحل', labelEn: 'All Levels' },
];

export const BOOKLET_FONT_OPTIONS: Array<{
  id: BookletDesignConfig['fontFamily'];
  labelAr: string;
  labelEn: string;
  cssFamily: string;
}> = [
  { id: 'ibm_plex', labelAr: 'أكاديمي حديث (IBM Plex Arabic)', labelEn: 'IBM Plex Sans Arabic', cssFamily: '"IBM Plex Sans Arabic", system-ui, sans-serif' },
  { id: 'amiri', labelAr: 'كلاسيكي طباعي (Amiri)', labelEn: 'Amiri Editorial Serif', cssFamily: '"Amiri", Georgia, serif' },
  { id: 'readex', labelAr: 'عصري واضح (Readex Pro)', labelEn: 'Readex Pro Display', cssFamily: '"Readex Pro", "IBM Plex Sans Arabic", sans-serif' },
  { id: 'cairo_safe', labelAr: 'مناهج وملازم (Sans Clear)', labelEn: 'Clean Curriculum Sans', cssFamily: '"IBM Plex Sans Arabic", "Readex Pro", sans-serif' },
  { id: 'mono_tech', labelAr: 'تقني وبرمجي (Mono + Sans)', labelEn: 'Technical Mono + Sans', cssFamily: '"IBM Plex Sans Arabic", "JetBrains Mono", monospace' },
];

export const BOOKLET_PAGE_FRAMES: Array<{ id: BookletPageFrameId; labelAr: string; labelEn: string }> = [
  { id: 'none', labelAr: 'بدون إطار (تحريري مفتوح)', labelEn: 'Frameless Open' },
  { id: 'thin_hairline', labelAr: 'خط شعري دقيق', labelEn: 'Fine Hairline' },
  { id: 'classic_double', labelAr: 'إطار مزدوج كلاسيكي', labelEn: 'Classic Double' },
  { id: 'royal_ornate', labelAr: 'إطار رسمي بزوايا مزخرفة', labelEn: 'Royal Corner Ornate' },
  { id: 'modern_corners', labelAr: 'زوايا هندسية حديثة', labelEn: 'Modern Corner L-Brackets' },
  { id: 'blueprint_ticks', labelAr: 'إطار هندسي بعلامات قياس', labelEn: 'Blueprint Scale Ticks' },
  { id: 'editorial_top_bottom', labelAr: 'خطان علوي وسفلي للكتاب', labelEn: 'Top & Bottom Editorial Rules' },
  { id: 'islamic_arch', labelAr: 'إطار أزهري / عربي مزدوج', labelEn: 'Heritage Double Arch' },
  { id: 'side_spine_bar', labelAr: 'شريط كعب جانبي ملون', labelEn: 'Colored Spine Band' },
  { id: 'dotted_frame', labelAr: 'إطار منقط للأنشطة والتدريب', labelEn: 'Dotted Worksheet Frame' },
  { id: 'academic_triple', labelAr: 'ثلاثي الخطوط الجامعي', labelEn: 'University Triple Rule' },
  { id: 'rounded_soft', labelAr: 'إطار ناعم للتعليم الأساسي', labelEn: 'Soft Rounded Frame' },
  { id: 'minimal_offset', labelAr: 'إطار متداخل عصري', labelEn: 'Offset Layered Frame' },
  { id: 'technical_grid', labelAr: 'هامش تقني محدد بالزوايا', labelEn: 'Technical Crosshair Margin' },
  { id: 'islamic_geometric', labelAr: 'زخرفة هندسية إسلامية فاخرة', labelEn: 'Islamic Geometric Border' },
  { id: 'corner_medallions', labelAr: 'ميداليات زوايا ملكية', labelEn: 'Royal Corner Medallions' },
  { id: 'spiral_margin', labelAr: 'حلقات سلك حلزوني جانبية', labelEn: 'Spiral Binding Margin' },
  { id: 'vintage_bookplate', labelAr: 'لوحة كتاب كلاسيكية عريقة', labelEn: 'Vintage Bookplate Frame' },
  { id: 'blueprint_coordinates', labelAr: 'إحداثيات هندسية ومقياس رسم', labelEn: 'Blueprint Coordinate Grid' },
  { id: 'botanical_corners', labelAr: 'أقواس وأوراق زوايا رقيقة', labelEn: 'Botanical Corner Flourish' },
  { id: 'ribbon_spine', labelAr: 'شريط كعب جانبي بعلامة وحدة', labelEn: 'Ribbon Spine Tab Frame' },
  { id: 'diploma_engraved', labelAr: 'إطار شهادة ودبلوم محفور', labelEn: 'Engraved Diploma Border' },
  { id: 'grand_calligraphy_border', labelAr: 'إطار الخط العربي والمخطوطات الفاخر', labelEn: 'Grand Calligraphy Border' },
  { id: 'oxford_folio_frame', labelAr: 'إطار الكتب المرجعية الكبرى (Oxford)', labelEn: 'Oxford Folio Reference' },
  { id: 'scientific_double_rule', labelAr: 'شريط علمي مزدوج بمؤشر الزاوية', labelEn: 'Scientific Double Rule' },
  { id: 'editorial_magazine_edge', labelAr: 'حافة مجلة عالمية فاخرة', labelEn: 'Global Magazine Edge' },
  { id: 'art_deco_corners', labelAr: 'زوايا آرت ديكو هندسية مذهّبة', labelEn: 'Art Deco Gilded Corners' },
  { id: 'master_revision_rail', labelAr: 'مسار المراجعة الشاملة لكبار المعلمين', labelEn: 'Master Revision Rail' },
  { id: 'imperial_arabesque', labelAr: 'أرابيسك ملكي بأركان مذهّبة', labelEn: 'Imperial Arabesque Filigree' },
  { id: 'laurel_academic_frame', labelAr: 'إطار أكاديمي بإكليل غار محفور', labelEn: 'Academic Laurel Frame' },
  { id: 'mosaic_border_band', labelAr: 'شريط فسيفساء هندسي فاخر', labelEn: 'Geometric Mosaic Border' },
  { id: 'textbook_studio_frame', labelAr: 'إطار كتاب مدرسي عالمي حديث', labelEn: 'Modern Textbook Frame' },
  { id: 'celestial_compass_frame', labelAr: 'إطار البوصلة الفلكية والعلمية', labelEn: 'Celestial Compass Frame' },
  { id: 'manuscript_filigree', labelAr: 'زخرفة مخطوطات وتذهيب تراثي', labelEn: 'Gilded Manuscript Filigree' },
  { id: 'swiss_editorial_grid', labelAr: 'إطار النشر السويسري الشبكي', labelEn: 'Swiss Editorial Grid' },
  { id: 'emerald_botanical_vine', labelAr: 'إطار أوراق وأغصان ناعمة', labelEn: 'Botanical Vine Border' },
  { id: 'gilded_arch_corners', labelAr: 'أقواس وزوايا معمارية مذهّبة', labelEn: 'Gilded Arch Corners' },
  { id: 'quantum_wave_border', labelAr: 'شريط أمواج علمية حديثة', labelEn: 'Quantum Wave Border' },
  { id: 'library_classic_folio', labelAr: 'إطار الموسوعات والمكتبات الكبرى', labelEn: 'Classic Library Folio' },
  { id: 'prism_diagonal_frame', labelAr: 'حواف منشور هندسي متدرج', labelEn: 'Prism Diagonal Frame' },
  { id: 'cobalt_double_ribbon', labelAr: 'شريط كوبالت مزدوج للطباعة الفاخرة', labelEn: 'Cobalt Double Ribbon' },
  { id: 'gold_filigree_royal', labelAr: 'إطار مذهّب بزخرفة ملكية رفيعة', labelEn: 'Royal Gold Filigree' },
  { id: 'emerald_crest_border', labelAr: 'إطار زمردي رسمي للشرح والمراجعة', labelEn: 'Emerald Crest Border' },
  { id: 'crimson_scholar_frame', labelAr: 'إطار قرمزي أكاديمي للأدب واللغات', labelEn: 'Crimson Scholar Frame' },
  { id: 'nordic_hairline_grid', labelAr: 'حدود إسكندنافية فائقة النعومة', labelEn: 'Nordic Hairline Grid' },
  { id: 'editorial_notch_frame', labelAr: 'حواف مقطوعة بأسلوب كتب النشر', labelEn: 'Editorial Notched Frame' },
  { id: 'twin_spine_accent', labelAr: 'خطّان جانبيان ملونان للكتب الطويلة', labelEn: 'Twin Spine Accent' },
  { id: 'academic_bracket_page', labelAr: 'أقواس علوية وسفلية مزدوجة', labelEn: 'Academic Bracket Frame' },
  { id: 'parchment_vintage_edge', labelAr: 'حافة عاجية تراثية للمذكرات الأدبية', labelEn: 'Parchment Vintage Edge' },
  { id: 'diagonal_corner_tape', labelAr: 'أركان مائلة عصرية للملخصات', labelEn: 'Diagonal Corner Accent' },
  { id: 'subtle_dot_border', labelAr: 'إطار نقطي خفيف للتدريب والأنشطة', labelEn: 'Subtle Dotted Border' },
  { id: 'navy_top_footer_band', labelAr: 'حزمتان كحليتان أعلى وأسفل الصفحة', labelEn: 'Navy Top & Bottom Band' },
  { id: 'arch_corner_medallion', labelAr: 'أقواس زوايا معمارية راقية', labelEn: 'Arch Corner Medallions' },
  { id: 'swiss_column_rail', labelAr: 'مسطرة هامش سويسرية دقيقة', labelEn: 'Swiss Column Rail' },
];

export const BOOKLET_BOX_STYLES: Array<{ id: BookletBoxStyleId; labelAr: string; labelEn: string }> = [
  { id: 'editorial_hairline', labelAr: 'إطار شعري ناعم', labelEn: 'Editorial Hairline' },
  { id: 'classic_double', labelAr: 'صندوق مزدوج رسمي', labelEn: 'Classic Double Box' },
  { id: 'modern_tinted', labelAr: 'خلفية لونية هادئة', labelEn: 'Soft Tinted Surface' },
  { id: 'blueprint_grid', labelAr: 'شبكة هندسية علمية', labelEn: 'Blueprint Grid Box' },
  { id: 'bracket_frame', labelAr: 'أقواس زوايا مفتوحة', labelEn: 'Open Corner Brackets' },
  { id: 'ribbon_header', labelAr: 'شريط عنوان علوي ملون', labelEn: 'Top Ribbon Header' },
  { id: 'floating_tab', labelAr: 'عنوان بارز فوق الإطار', labelEn: 'Floating Tab Label' },
  { id: 'minimal_underline', labelAr: 'خط سفلي تحريري فقط', labelEn: 'Minimal Underline' },
  { id: 'academic_rule', labelAr: 'شريط علوي وسفلي أكاديمي', labelEn: 'Academic Top/Bottom Rule' },
  { id: 'shadow_paper', labelAr: 'ورقة بارزة بظل طباعي', labelEn: 'Elevated Paper Card' },
  { id: 'ornate_corner', labelAr: 'زوايا ماسية للكتب', labelEn: 'Ornate Diamond Corners' },
  { id: 'solid_banner', labelAr: 'عنوان كامل بلون قوي', labelEn: 'Solid Color Header Banner' },
  { id: 'gradient_pill_tab', labelAr: 'تبويب متدرج بارز أعلى المربع', labelEn: 'Gradient Header Tab' },
  { id: 'notecard_pinned', labelAr: 'بطاقة ملاحظة مثبّتة', labelEn: 'Pinned Notecard' },
  { id: 'double_side_accent', labelAr: 'شريط جانبي مزدوج أنيق', labelEn: 'Dual Side Accent Rule' },
  { id: 'arched_header_box', labelAr: 'مربع بقمة مقوّسة تراثية', labelEn: 'Arched Header Callout' },
  { id: 'corner_ribbon_box', labelAr: 'شريط زاوية بارز للملخصات', labelEn: 'Corner Ribbon Box' },
  { id: 'dotted_notebook_box', labelAr: 'مربع دفتر منقّط للتدريب', labelEn: 'Dotted Notebook Card' },
  { id: 'frosted_tint_card', labelAr: 'بطاقة شفافة ناعمة وحديثة', labelEn: 'Soft Frosted Tint Card' },
  { id: 'editorial_quote_frame', labelAr: 'إطار اقتباس وتعريف أدبي', labelEn: 'Editorial Quote Frame' },
  { id: 'side_num_badge', labelAr: 'شريط جانبي عريض للكتب', labelEn: 'Bold Side Accent Card' },
  { id: 'soft_gradient_top', labelAr: 'بطاقة متدرجة ناعمة من الأعلى', labelEn: 'Soft Gradient Header' },
  { id: 'folded_tape_note', labelAr: 'ورقة ملاحظة بشريط لاصق علوي', labelEn: 'Taped Study Note' },
  { id: 'editorial_callout_bar', labelAr: 'فقرة بارزة بخط رأسي رفيع', labelEn: 'Clean Editorial Callout' },
  { id: 'clean_serif_plaque', labelAr: 'لوحة كلاسيكية مزدوجة الحواف', labelEn: 'Classic Serif Plaque' },
  { id: 'dual_corner_marks', labelAr: 'علامات زاوية هندسية حرة', labelEn: 'Corner Tick Frame' },
  { id: 'magazine_highlight_box', labelAr: 'مربع إبراز بأسلوب المجلات', labelEn: 'Magazine Feature Box' },
  { id: 'lined_study_card', labelAr: 'بطاقة دفتر مسطّرة خفيفة', labelEn: 'Ruled Study Card' },
  { id: 'header_notch_card', labelAr: 'مربع بلسان عنوان مقطوع', labelEn: 'Notched Header Card' },
  { id: 'minimal_left_dot', labelAr: 'نظيف ومفتوح بنقطة لونية', labelEn: 'Minimal Accent Rule' },
  { id: 'cobalt_glass_card', labelAr: 'بطاقة كوبالت زجاجية متدرجة', labelEn: 'Cobalt Glass Card' },
  { id: 'gold_crest_callout', labelAr: 'صندوق مذهّب للخلاصات والدرر', labelEn: 'Gold Crest Callout' },
  { id: 'editorial_stripe_box', labelAr: 'مربع بشريط مخطط أنيق', labelEn: 'Editorial Stripe Box' },
  { id: 'dashed_activity_box', labelAr: 'إطار متقطع للأنشطة والملاحظات', labelEn: 'Dashed Activity Box' },
  { id: 'twin_accent_corners', labelAr: 'مربع بأركان مزدوجة بارزة', labelEn: 'Twin Accent Corners' },
  { id: 'deep_navy_header_box', labelAr: 'شريط كحلي عميق مع جسم أبيض', labelEn: 'Deep Navy Header Box' },
  { id: 'emerald_soft_ribbon', labelAr: 'شريط زمردي هادئ للقواعد والتعاريف', labelEn: 'Emerald Soft Ribbon' },
  { id: 'parchment_heritage_box', labelAr: 'بطاقة عاجية تراثية للشعر والنحو', labelEn: 'Parchment Heritage Box' },
  { id: 'tech_bracket_card', labelAr: 'مربع تقني بأقواس هندسية جانبية', labelEn: 'Tech Bracket Card' },
  { id: 'split_label_callout', labelAr: 'فقرة مقسمة بعنوان جانبي مستقل', labelEn: 'Split Label Callout' },
  { id: 'soft_shadow_sheet', labelAr: 'ورقة شرح بيضاء بظل ناعم مرتفع', labelEn: 'Soft Shadow Sheet' },
  { id: 'prism_edge_box', labelAr: 'حافة علوية متدرجة متعددة الألوان', labelEn: 'Prism Edge Box' },
  { id: 'underline_badge_box', labelAr: 'عنوان تحته خط لوني وخلفية نقية', labelEn: 'Underline Badge Box' },
  { id: 'double_border_tint', labelAr: 'إطار مزدوج رفيع مع تظليل خفيف', labelEn: 'Double Border Tint' },
  { id: 'minimal_bracket_rule', labelAr: 'قوس جانبي مفتوح للفقرات السريعة', labelEn: 'Minimal Bracket Rule' },
  { id: 'notebook_margin_card', labelAr: 'بطاقة دفتر بهامش أحمر/لوني', labelEn: 'Notebook Margin Card' },
];

export const BOOKLET_QUESTION_BOX_STYLES: Array<{ id: BookletQuestionBoxStyleId; labelAr: string; labelEn: string }> = [
  { id: 'q_classic_numbered', labelAr: 'سؤال مرقّم رسمي بالدرجة', labelEn: 'Classic Numbered + Marks' },
  { id: 'q_card_hairline', labelAr: 'بطاقة سؤال منظمة', labelEn: 'Hairline Question Card' },
  { id: 'q_split_answer', labelAr: 'مقسم: السؤال + مساحة الحل', labelEn: 'Split Stem & Solution Area' },
  { id: 'q_exam_badge', labelAr: 'نمط امتحان وزاري رسمي', labelEn: 'Official Exam Strip' },
  { id: 'q_dotted_worksheet', labelAr: 'ورقة عمل بأسطر حل واضحة', labelEn: 'Dotted Worksheet Lines' },
  { id: 'q_minimal_clean', labelAr: 'نظيف ومباشر (الكتب الجامعية)', labelEn: 'Minimal University Style' },
  { id: 'q_two_column_grid', labelAr: 'بطاقة مضغوطة للمراجعات', labelEn: 'Compact Drill Card' },
  { id: 'q_flash_drill', labelAr: 'بطاقة «اختبر نفسك» التفاعلية', labelEn: 'Quick Self-Check Card' },
  { id: 'q_stapled_card', labelAr: 'ورقة دبوس/مشبك معدني', labelEn: 'Stapled Paper Card' },
  { id: 'q_floating_ribbon_num', labelAr: 'شريط رقم عائم متدلي', labelEn: 'Floating Ribbon Number' },
  { id: 'q_hex_badge', labelAr: 'شارة سداسية تقنية بارزة', labelEn: 'Hexagonal Tech Badge' },
  { id: 'q_ticket_stub', labelAr: 'تذكرة سؤال مثقّبة الجوانب', labelEn: 'Perforated Ticket Stub' },
  { id: 'q_vertical_spine_num', labelAr: 'عمود فهرسة رأسي بالرقم', labelEn: 'Vertical Spine Index' },
  { id: 'q_folded_corner_tag', labelAr: 'بطاقة بزاوية مطوية مبتكرة', labelEn: 'Folded Corner Note' },
  { id: 'q_spiral_margin', labelAr: 'مربع دفتر سلك بحلقات', labelEn: 'Spiral Notebook Box' },
  { id: 'q_stamp_framed', labelAr: 'إطار طابع مثقّب احترافي', labelEn: 'Postage Stamp Frame' },
  { id: 'q_dual_ring_medallion', labelAr: 'ميدالية دائرية مزدوجة', labelEn: 'Dual-Ring Medallion' },
  { id: 'q_textbook_callout', labelAr: 'تصميم الكتاب المدرسي العالمي', labelEn: 'Global Textbook Callout' },
  { id: 'q_master_gold_ribbon', labelAr: 'شريط الأستاذ المذهّب الفاخر', labelEn: 'Master Gold Ribbon' },
  { id: 'q_editorial_drop_index', labelAr: 'فهرسة تحريرية برقم عملاق', labelEn: 'Giant Editorial Drop Index' },
  { id: 'q_exam_bubble_row', labelAr: 'بطاقة سؤال بدوائر تظليل فورية', labelEn: 'Bubble-Sheet Ready Card' },
  { id: 'q_split_side_marks', labelAr: 'مقسم جانبي للرقم والدرجة والتقييم', labelEn: 'Split Side Score Rail' },
  { id: 'q_blueprint_spec_box', labelAr: 'صندوق مواصفات هندسي دقيق', labelEn: 'Blueprint Spec Box' },
  { id: 'q_luxury_double_crest', labelAr: 'إطار الدرع المزدوج الملكي', labelEn: 'Luxury Double Crest' },
  { id: 'q_emerald_check_strip', labelAr: 'شريط تحقّق وتميّز جانبي', labelEn: 'Emerald Check Strip' },
  { id: 'q_royal_badge_header', labelAr: 'رأس شارة ملكي فاخر', labelEn: 'Royal Badge Header' },
  { id: 'q_english_worksheet_bar', labelAr: 'شريط أوراق عمل اللغات (EN)', labelEn: 'Language Worksheet Bar' },
  { id: 'q_arabic_calligraphy_idx', labelAr: 'فهرسة عربية مزخرفة', labelEn: 'Arabic Calligraphy Index' },
  { id: 'q_shaded_number_col', labelAr: 'عمود رقم مظلّل نظيف', labelEn: 'Shaded Number Column' },
  { id: 'q_compact_pill_free', labelAr: 'سؤال مراجعة مدمج بدون إطار ثقيل', labelEn: 'Clean Compact Drill' },
  { id: 'q_modern_pill_index', labelAr: 'مربع عصري بزاوية رقم دائرية', labelEn: 'Modern Round Index' },
  { id: 'q_clean_accent_top', labelAr: 'خط علوي ملون مفتوح الجوانب', labelEn: 'Top-Ruled Open Question' },
  { id: 'q_dotted_answer_box', labelAr: 'إطار منقط للواجبات المنزلية', labelEn: 'Dotted Homework Card' },
  { id: 'q_side_star_difficulty', labelAr: 'بطاقة تحدّي وتميّز مذهّبة', labelEn: 'Challenge Highlight Box' },
  { id: 'q_notebook_ruled_card', labelAr: 'بطاقة كراسة مسطّرة منظمة', labelEn: 'Ruled Notebook Question' },
  { id: 'q_royal_ribbon_crest', labelAr: 'تاج علوي مزدوج للنماذج الرسمية', labelEn: 'Royal Crest Question' },
  { id: 'q_exam_grid_header', labelAr: 'شريط رأسي جدولي للامتحانات', labelEn: 'Tabular Exam Box' },
  { id: 'q_minimal_arabic_paren', labelAr: 'تنسيق كتب الوزارة النظيف', labelEn: 'Textbook Minimal' },
  { id: 'q_split_marks_badge', labelAr: 'بطاقة مقسّمة بخانة درجة واضحة', labelEn: 'Split Marks Card' },
  { id: 'q_soft_card_elevated', labelAr: 'ورقة سؤال بيضاء بظل ناعم', labelEn: 'Elevated Soft Card' },
  { id: 'q_cobalt_index_bar', labelAr: 'شريط رقم كوبالت بارز على الجانب', labelEn: 'Cobalt Side Index' },
  { id: 'q_gold_exam_crest', labelAr: 'سؤال امتحاني مذهّب للتميّز', labelEn: 'Gold Exam Crest' },
  { id: 'q_dashed_worksheet_pro', labelAr: 'ورقة عمل منقطة مرتّبة للحل', labelEn: 'Dashed Worksheet Pro' },
  { id: 'q_twin_corner_marks', labelAr: 'أركان هندسية نظيفة للسؤال', labelEn: 'Twin Corner Question' },
  { id: 'q_floating_badge_top', labelAr: 'شارة سؤال علوية بارزة ومريحة', labelEn: 'Top Floating Badge' },
  { id: 'q_striped_side_rail', labelAr: 'مسطرة جانبية متدرجة للسؤال', labelEn: 'Striped Side Rail' },
  { id: 'q_parchment_classic', labelAr: 'بطاقة تراثية دافئة لأسئلة الأدب', labelEn: 'Parchment Classic Q' },
  { id: 'q_university_clean_num', labelAr: 'أسلوب المحاضرات والكتب الجامعية', labelEn: 'University Clean Num' },
  { id: 'q_emerald_banner_q', labelAr: 'رأس زمردي واضح للسؤال والتدريب', labelEn: 'Emerald Banner Q' },
  { id: 'q_crimson_challenge_q', labelAr: 'بطاقة «تحدي المتفوقين» قرمزية', labelEn: 'Crimson Challenge Q' },
  { id: 'q_indigo_grid_box', labelAr: 'خلفية شبكية خفيفة لمسائل الرياضة', labelEn: 'Indigo Math Grid Q' },
  { id: 'q_soft_tint_rounded', labelAr: 'صندوق دائري ناعم بلون هادئ', labelEn: 'Soft Tinted Rounded' },
  { id: 'q_double_bottom_rule', labelAr: 'خط مزدوج سفلي أنيق ومفتوح', labelEn: 'Double Bottom Rule' },
  { id: 'q_tech_notch_card', labelAr: 'بطاقة تقنية بحافة زاوية مقطوعة', labelEn: 'Tech Notch Card' },
  { id: 'q_open_left_index', labelAr: 'فهرسة مفتوحة بدون إطار ثقيل', labelEn: 'Open Minimal Index' },
  { id: 'q_shadow_stack_card', labelAr: 'ورقة سؤال مزدوجة الطبقات بظل', labelEn: 'Layered Stack Card' },
];

export const BOOKLET_PAGE_SURFACES: Array<{ id: BookletPageSurface; labelAr: string; labelEn: string }> = [
  { id: 'pure_blank', labelAr: 'بيضاء صافية تماماً', labelEn: 'Pure Blank Sheet' },
  { id: 'lined', labelAr: 'مسطّرة للكتابة والحل', labelEn: 'Ruled Writing Lines' },
  { id: 'grid_graph', labelAr: 'شبكة مربعات / رسم بياني', labelEn: 'Graph / Math Grid' },
  { id: 'dot_grid', labelAr: 'شبكة نقاط إبداعية', labelEn: 'Dot Grid Journal' },
  { id: 'cornell_notes', labelAr: 'ملاحظات كورنيل الأكاديمية', labelEn: 'Cornell Notes Sheet' },
  { id: 'draft_workspace', labelAr: 'صفحة مسودة وتلخيص مؤطرة', labelEn: 'Structured Draft Pad' },
  { id: 'custom_image', labelAr: 'صورة صفحة كاملة مرفوعة', labelEn: 'Full Uploaded Page Image' },
];

export const BOOKLET_ANSWER_SPACE_STYLES: Array<{ id: BookletAnswerSpaceStyle; labelAr: string; labelEn: string }> = [
  { id: 'lined', labelAr: 'أسطر مسطّرة', labelEn: 'Ruled Lines' },
  { id: 'grid', labelAr: 'شبكة مربعات', labelEn: 'Math Grid' },
  { id: 'dotted', labelAr: 'نقاط خفيفة', labelEn: 'Dotted Space' },
  { id: 'blank_box', labelAr: 'مربع أبيض مفتوح', labelEn: 'Open White Box' },
];

export const BOOKLET_PAGE_NUMBER_BADGES: Array<{ id: BookletPageNumberBadgeId; labelAr: string; labelEn: string }> = [
  { id: 'classic_plain', labelAr: 'كلاسيكي أنيق', labelEn: 'Classic Clean' },
  { id: 'ribbon_banner', labelAr: 'شريط علَمي متدلي', labelEn: 'Ribbon Banner' },
  { id: 'shield_crest', labelAr: 'درع أكاديمي', labelEn: 'Academic Shield' },
  { id: 'folded_corner', labelAr: 'ورقة بزاوية مطوية', labelEn: 'Folded Corner' },
  { id: 'double_circle', labelAr: 'دائرة مزدوجة محفورة', labelEn: 'Double Ring Circle' },
  { id: 'hex_tech', labelAr: 'سداسي هندسي', labelEn: 'Hexagon Badge' },
  { id: 'ticket_notch', labelAr: 'تذكرة مثقّبة', labelEn: 'Ticket Notch' },
  { id: 'arch_medallion', labelAr: 'قوس تراثي فاخر', labelEn: 'Heritage Arch' },
  { id: 'stacked_fraction', labelAr: 'بسط ومقام رأسي', labelEn: 'Stacked Fraction' },
  { id: 'ornate_star', labelAr: 'نجمة زخرفية مثمّنة', labelEn: 'Ornate Octagram' },
  { id: 'blueprint_tag', labelAr: 'وسم هندسي دقيق', labelEn: 'Blueprint Tag' },
  { id: 'side_tab', labelAr: 'لسان فهرس جانبي', labelEn: 'Book Edge Tab' },
  { id: 'laurel_crest', labelAr: 'إكليل غار أكاديمي محفور', labelEn: 'Engraved Laurel Crest' },
  { id: 'royal_diamond_seal', labelAr: 'ختم ماسي ملكي مزدوج', labelEn: 'Royal Diamond Seal' },
  { id: 'arabesque_rosette', labelAr: 'وردة عربية بثماني بتلات', labelEn: 'Arabesque Rosette' },
  { id: 'open_book_folio', labelAr: 'رمز كتاب مفتوح فاخر', labelEn: 'Open Book Folio' },
  { id: 'bookmark_dangle', labelAr: 'علامة كتاب متدلية', labelEn: 'Hanging Bookmark Tag' },
  { id: 'compass_star', labelAr: 'نجمة بوصلة علمية', labelEn: 'Compass Star Seal' },
  { id: 'vintage_scroll', labelAr: 'لافتة مخطوطة كلاسيكية', labelEn: 'Vintage Scroll Banner' },
  { id: 'swiss_vertical_bar', labelAr: 'شريط مجلة سويسرية رأسي', labelEn: 'Swiss Magazine Bar' },
  { id: 'emerald_leaf_seal', labelAr: 'ختم ورق الغار الناعم', labelEn: 'Botanical Leaf Seal' },
  { id: 'crescent_arch_folio', labelAr: 'هلال وقوس الصفحات التراثي', labelEn: 'Crescent Arch Folio' },
  { id: 'ribbon_swallowtail', labelAr: 'شريط ذيل السنونو الرسمي', labelEn: 'Swallowtail Ribbon' },
  { id: 'double_hex_stamp', labelAr: 'ختم سداسي مزدوج تقني', labelEn: 'Double Hexagon Stamp' },
  { id: 'classic_book_spine_num', labelAr: 'شارة كعب الكتاب المرجعي', labelEn: 'Classic Spine Number' },
  { id: 'minimal_dot_rule', labelAr: 'فاصل نقاط تحريري نظيف', labelEn: 'Minimal Dot Rule' },
  { id: 'cobalt_pill_num', labelAr: 'كبسولة كوبالت ملكية بارزة', labelEn: 'Cobalt Pill Folio' },
  { id: 'gold_diamond_num', labelAr: 'معيّن مذهّب في وسط التذييل', labelEn: 'Gold Diamond Seal' },
  { id: 'framed_square_folio', labelAr: 'مربع محفور بحدود مزدوجة', labelEn: 'Framed Square Folio' },
  { id: 'ribbon_fold_num', labelAr: 'شريط مطوي على الجانب', labelEn: 'Folded Ribbon Tag' },
  { id: 'circle_accent_ring', labelAr: 'حلقة لونية دائرية متدرجة', labelEn: 'Accent Ring Circle' },
  { id: 'brackets_modern_num', labelAr: 'أقواس معاصرة حول رقم الصفحة', labelEn: 'Modern Brackets' },
  { id: 'chevron_badge_num', labelAr: 'شارة سهمية أنيقة للتنقل', labelEn: 'Chevron Folio Badge' },
  { id: 'double_rule_center_num', labelAr: 'رقم وسط خطين مزدوجين', labelEn: 'Double Rule Center' },
  { id: 'notch_corner_num', labelAr: 'زاوية مقطوعة تقنية للرقم', labelEn: 'Notched Corner Tag' },
  { id: 'split_slash_folio', labelAr: 'رقم مقسوم بفاصل مائل أنيق', labelEn: 'Split Slash Folio' },
  { id: 'emerald_pill_folio', labelAr: 'شارة زمردية واضحة للكتب', labelEn: 'Emerald Pill Folio' },
  { id: 'royal_shield_num', labelAr: 'درع كحلي ومذهّب للرقم', labelEn: 'Royal Shield Seal' },
  { id: 'underline_bar_num', labelAr: 'شريط سفلي عريض تحت الرقم', labelEn: 'Underline Bar Seal' },
  { id: 'dotted_circle_num', labelAr: 'دائرة نقطية رقيقة للرقم', labelEn: 'Dotted Circle Folio' },
];

export const BOOKLET_HEADING_STYLES: Array<{ id: NonNullable<import('../types/booklet').BookletHeadingStyleId>; labelAr: string; labelEn: string }> = [
  { id: 'editorial_ribbon', labelAr: 'شريط عنوان بلسان ملون', labelEn: 'Editorial Ribbon' },
  { id: 'numbered_medallion', labelAr: 'ميدالية هندسية متدرجة', labelEn: 'Diamond Medallion' },
  { id: 'royal_double_rule', labelAr: 'ملكي بخطين مزدوجين ومعيّن', labelEn: 'Royal Double Rule' },
  { id: 'arch_crest', labelAr: 'قوس تراثي فاخر', labelEn: 'Heritage Arch Crest' },
  { id: 'magazine_kicker', labelAr: 'أسلوب المجلات العالمية', labelEn: 'Magazine Kicker' },
  { id: 'bookmark_flag', labelAr: 'شارة إشارة مرجعية بارزة', labelEn: 'Bookmark Flag Bar' },
  { id: 'blueprint_spec', labelAr: 'شريط هندسي بإحداثيات', labelEn: 'Blueprint Spec Header' },
  { id: 'gradient_banner', labelAr: 'بانر متدرج فاخر', labelEn: 'Gradient Hero Banner' },
  { id: 'shaded_bar', labelAr: 'خلفية هادئة بشريط مزدوج', labelEn: 'Shaded Dual-Rail Bar' },
  { id: 'underline_accent', labelAr: 'تحريري بخط سفلي مزدوج', labelEn: 'Classic Underline Rule' },
  { id: 'laurel_title_band', labelAr: 'بانر إكليل أكاديمي متوسّط', labelEn: 'Laurel Title Band' },
  { id: 'split_number_slab', labelAr: 'عنوان مقسّم بكتلة رقمية بارزة', labelEn: 'Split Number Slab' },
  { id: 'corner_tab_heading', labelAr: 'لسان زاوية معاصر للعناوين', labelEn: 'Modern Corner Tab' },
  { id: 'double_diamond_center', labelAr: 'معيّنان ملكيان بمنتصف السطر', labelEn: 'Centered Dual Diamonds' },
  { id: 'pill_kicker_modern', labelAr: 'مؤشر علوي حديث مع خط نظيف', labelEn: 'Modern Kicker Header' },
  { id: 'vintage_book_banner', labelAr: 'لافتة الكتب والمخطوطات الكلاسيكية', labelEn: 'Vintage Book Banner' },
  { id: 'cobalt_side_block', labelAr: 'كتلة كوبالت جانبية بارزة', labelEn: 'Cobalt Side Block' },
  { id: 'gold_underline_title', labelAr: 'خط ذهبي مزدوج أسفل العنوان', labelEn: 'Gold Double Underline' },
  { id: 'editorial_number_bar', labelAr: 'شريط تحريري بفاصل متدرج', labelEn: 'Editorial Number Bar' },
  { id: 'rounded_soft_banner', labelAr: 'بانر دائري ناعم بلون هادئ', labelEn: 'Soft Rounded Banner' },
  { id: 'split_accent_title', labelAr: 'تقسيم لوني مزدوج للعنوان', labelEn: 'Split Accent Heading' },
  { id: 'minimal_dot_prefix', labelAr: 'مؤشر دائري بسيط وعصري', labelEn: 'Minimal Dot Prefix' },
  { id: 'double_frame_plaque', labelAr: 'لوحة عنوان مزدوجة الإطار', labelEn: 'Double Frame Plaque' },
  { id: 'emerald_ribbon_head', labelAr: 'شريط زمردي واضح للوحدات', labelEn: 'Emerald Ribbon Head' },
  { id: 'tech_bracket_head', labelAr: 'أقواس هندسية حول العنوان', labelEn: 'Tech Bracket Heading' },
  { id: 'gradient_underline_head', labelAr: 'تسطير متدرج أنيق للعنوان', labelEn: 'Gradient Underline' },
  { id: 'classic_centered_ornate', labelAr: 'عنوان متوسّط بزخرفة معيّنة', labelEn: 'Centered Ornate Rule' },
  { id: 'magazine_left_stripe', labelAr: 'شريط مجلة عمودي عريض', labelEn: 'Magazine Bold Stripe' },
];

export const BOOKLET_IMAGE_TEXT_LAYOUTS: Array<{ id: BookletImageTextLayout; labelAr: string; labelEn: string }> = [
  { id: 'top', labelAr: 'فوق النص', labelEn: 'Above Text' },
  { id: 'bottom', labelAr: 'تحت النص', labelEn: 'Below Text' },
  { id: 'inline_start', labelAr: 'يمين النص (جنب بعض)', labelEn: 'Side Start (Next to Text)' },
  { id: 'inline_end', labelAr: 'يسار النص (جنب بعض)', labelEn: 'Side End (Next to Text)' },
  { id: 'wrap_right', labelAr: 'التفاف النص حول الصورة (يمين)', labelEn: 'Wrap Around (Right)' },
  { id: 'wrap_left', labelAr: 'التفاف النص حول الصورة (يسار)', labelEn: 'Wrap Around (Left)' },
  { id: 'split_50_50', labelAr: 'تقسيم متوازن 50 / 50', labelEn: 'Split 50/50 Columns' },
  { id: 'magazine_card', labelAr: 'بطاقة مجلة تحريرية', labelEn: 'Editorial Magazine Card' },
];

export const BOOKLET_RUNNING_STYLES: Array<{ id: BookletRunningStyleId; labelAr: string; labelEn: string }> = [
  { id: 'classic_centered', labelAr: 'توسيط كلاسيكي', labelEn: 'Classic Centered' },
  { id: 'editorial_split', labelAr: 'موزع يمين ويسار', labelEn: 'Editorial Split' },
  { id: 'modern_bar', labelAr: 'شريط علوي خفيف', labelEn: 'Modern Tinted Bar' },
  { id: 'minimal_hairline', labelAr: 'خط شعري بسيط', labelEn: 'Minimal Hairline' },
  { id: 'accent_block', labelAr: 'مربع رقم صفحة ملون', labelEn: 'Solid Page Number Block' },
  { id: 'academic_serif', labelAr: 'طباعي بالخط الكلاسيكي', labelEn: 'Academic Serif Line' },
  { id: 'technical_spec', labelAr: 'مواصفات فنية مقسمة', labelEn: 'Technical Spec Strip' },
  { id: 'framed_pill_free', labelAr: 'مزدوج الخطوط بدون حشو', labelEn: 'Double Rule Clean' },
  { id: 'ornate_divider', labelAr: 'فاصل ماسي وسط السطر', labelEn: 'Ornate Center Divider' },
  { id: 'clean_folio', labelAr: 'رقم صفحة صافي فقط', labelEn: 'Clean Folio Number' },
  { id: 'master_gradient_band', labelAr: 'شريط تدرج فخم للأستاذ والسلسلة', labelEn: 'Master Gradient Band' },
  { id: 'crest_centered_rule', labelAr: 'شعار مركزي بفاصل مزدوج ملكي', labelEn: 'Centered Crest Double Rule' },
  { id: 'magazine_masthead_bar', labelAr: 'ترويسة مجلة تعليمية عالمية', labelEn: 'Magazine Masthead Strip' },
  { id: 'dual_ribbon_folio', labelAr: 'شريطا مادة وفصل متقابلان', labelEn: 'Dual Ribbon Running Bar' },
];

export const BOOKLET_TOC_STYLES: Array<{ id: BookletTocStyleId; labelAr: string; labelEn: string }> = [
  { id: 'dotted_classic', labelAr: 'فهرس نقاط كلاسيكي', labelEn: 'Classic Dotted Leader' },
  { id: 'editorial_numbered', labelAr: 'فهرس مرقّم تحريري', labelEn: 'Editorial Big Numbers' },
  { id: 'two_column_clean', labelAr: 'عمودان مضغوطان', labelEn: 'Compact Two-Column' },
  { id: 'chapter_cards', labelAr: 'بطاقات وحدات ملونة', labelEn: 'Chapter Overview Cards' },
  { id: 'ruled_ledger', labelAr: 'جدول محتويات مسطّر', labelEn: 'Ruled Contents Ledger' },
  { id: 'modern_sidebar', labelAr: 'عمود أرقام جانبي', labelEn: 'Numbered Index Column' },
  { id: 'timeline_vertical', labelAr: 'خطة دراسية متسلسلة', labelEn: 'Sequential Syllabus Flow' },
  { id: 'compact_syllabus', labelAr: 'دليل المقرر المختصر', labelEn: 'Compact Course Outline' },
  { id: 'academic_roman', labelAr: 'أكاديمي بأقواس رسمية', labelEn: 'Formal Academic Index' },
  { id: 'bold_magazine', labelAr: 'تصميم مجلة تعليمية', labelEn: 'Modern Magazine Contents' },
];

export const BOOKLET_DIVIDER_STYLES: Array<{ id: BookletDividerStyleId; labelAr: string; labelEn: string }> = [
  { id: 'full_accent_hero', labelAr: 'صفحة كاملة بلون الوحدة', labelEn: 'Full Color Chapter Hero' },
  { id: 'editorial_minimal', labelAr: 'فاصل تحريري أبيض فاخر', labelEn: 'Luxury White Editorial' },
  { id: 'split_geometry', labelAr: 'مقسم نصفين هندسي', labelEn: 'Split Geometric Panel' },
  { id: 'classic_ornate_band', labelAr: 'شريط رسمي بزوايا كلاسيكية', labelEn: 'Classic Ornate Band' },
  { id: 'numbered_giant', labelAr: 'رقم وحدة بارز ومهيب', labelEn: 'Prominent Chapter Numeral' },
  { id: 'technical_blueprint', labelAr: 'لوحة تقنية شبكية', labelEn: 'Technical Blueprint Sheet' },
  { id: 'ribbon_centered', labelAr: 'إطار مركزي بالأهداف', labelEn: 'Centered Objectives Frame' },
  { id: 'clean_half_tint', labelAr: 'نصف ملون هادئ بالأسفل', labelEn: 'Half-Tinted Calm Divider' },
];

export const BOOKLET_BLOCK_META: Record<
  BookletBlockType,
  { labelAr: string; labelEn: string; defaultBadgeAr: string; defaultBadgeEn: string; group: 'content' | 'study' | 'practice' | 'media' }
> = {
  heading: { labelAr: 'عنوان فرعي', labelEn: 'Subheading', defaultBadgeAr: '', defaultBadgeEn: '', group: 'content' },
  text: { labelAr: 'فقرة شرح غنية', labelEn: 'Rich Explanation', defaultBadgeAr: '', defaultBadgeEn: '', group: 'content' },
  definition: { labelAr: 'تعريف / مفهوم أساسي', labelEn: 'Definition / Concept', defaultBadgeAr: 'تعريف', defaultBadgeEn: 'Definition', group: 'study' },
  law_formula: { labelAr: 'قانون / قاعدة رياضية', labelEn: 'Law / Formula (KaTeX)', defaultBadgeAr: 'قانون', defaultBadgeEn: 'Formula', group: 'study' },
  tip_note: { labelAr: 'ملاحظة مهمة / فكرة', labelEn: 'Key Tip / Insight', defaultBadgeAr: 'ملاحظة', defaultBadgeEn: 'Key Note', group: 'study' },
  warning: { labelAr: 'خطأ شائع / انتبه', labelEn: 'Warning / Pitfall', defaultBadgeAr: 'انتبه', defaultBadgeEn: 'Watch Out', group: 'study' },
  worked_example: { labelAr: 'مثال محلول بالخطوات', labelEn: 'Worked Example', defaultBadgeAr: 'مثال محلول', defaultBadgeEn: 'Worked Example', group: 'study' },
  quick_exercise: { labelAr: 'جرّب بنفسك (تطبيق)', labelEn: 'Try Yourself', defaultBadgeAr: 'تطبيق سريع', defaultBadgeEn: 'Practice', group: 'practice' },
  summary: { labelAr: 'خلاصة ذهبية للدرس', labelEn: 'Golden Summary', defaultBadgeAr: 'خلاصة الدرس', defaultBadgeEn: 'Summary', group: 'study' },
  comparison_table: { labelAr: 'جدول مقارنة منظم', labelEn: 'Comparison Table', defaultBadgeAr: 'مقارنة', defaultBadgeEn: 'Comparison', group: 'content' },
  mind_steps: { labelAr: 'خريطة خطوات / تسلسل', labelEn: 'Mind-Map / Flow Steps', defaultBadgeAr: 'خطوات الحل', defaultBadgeEn: 'Process Flow', group: 'study' },
  question_item: { labelAr: 'سؤال (أو من بنك الأسئلة)', labelEn: 'Question Item', defaultBadgeAr: 'سؤال', defaultBadgeEn: 'Question', group: 'practice' },
  vocabulary_table: { labelAr: 'جدول مفردات وترجمة', labelEn: 'Vocabulary & Glossary', defaultBadgeAr: 'المفردات', defaultBadgeEn: 'Vocabulary', group: 'content' },
  code_lab: { labelAr: 'كود برمجي / خطوة فنية', labelEn: 'Code / Technical Lab', defaultBadgeAr: 'مختبر عملي', defaultBadgeEn: 'Lab Snippet', group: 'media' },
  quote_verse: { labelAr: 'آية / حديث / نص / شاهد', labelEn: 'Verse / Quote / Text', defaultBadgeAr: 'نص وشاهد', defaultBadgeEn: 'Citation', group: 'content' },
  diagram_scene: { labelAr: 'رسم علمي CAD من المكتبات', labelEn: 'CAD Vector Diagram', defaultBadgeAr: 'شكل توضيحي', defaultBadgeEn: 'Figure', group: 'media' },
  image_figure: { labelAr: 'صورة أو لوحة بتعليق', labelEn: 'Image Figure', defaultBadgeAr: 'صورة', defaultBadgeEn: 'Figure', group: 'media' },
  student_notes: { labelAr: 'مساحة تدوين / رسم للطالب', labelEn: 'Student Notes / Grid', defaultBadgeAr: 'ملاحظاتك', defaultBadgeEn: 'Notes', group: 'practice' },
  flashcard_grid: { labelAr: 'بطاقات استذكار سريعة (Flashcards)', labelEn: 'Flashcards Study Grid', defaultBadgeAr: 'بطاقات حفظ', defaultBadgeEn: 'Flashcards', group: 'study' },
  grammar_rule: { labelAr: 'صندوق القاعدة اللغوية والنحوية', labelEn: 'Grammar / Syntax Rule', defaultBadgeAr: 'قاعدة لغوية', defaultBadgeEn: 'Grammar Rule', group: 'study' },
  checklist_goals: { labelAr: 'قائمة أهداف ومراجعة ذاتية', labelEn: 'Self-Check Goals List', defaultBadgeAr: 'تأكد من فهمك', defaultBadgeEn: 'Checklist', group: 'practice' },
  chapter_divider: { labelAr: 'فاصل درس / قسم زخرفي', labelEn: 'Section / Lesson Divider', defaultBadgeAr: '', defaultBadgeEn: '', group: 'content' },
  bilingual_glossary: { labelAr: 'قاموس ثنائي اللغة (AR ⇄ EN)', labelEn: 'Bilingual Glossary (AR ⇄ EN)', defaultBadgeAr: 'قاموس ثنائي', defaultBadgeEn: 'Bilingual Glossary', group: 'content' },
  formula_sheet: { labelAr: 'ورقة القوانين المركّزة (KaTeX)', labelEn: 'Quick Formula Sheet', defaultBadgeAr: 'ملخص القوانين', defaultBadgeEn: 'Formula Sheet', group: 'study' },
  full_page_image: { labelAr: 'صفحة صورة كاملة (مخطط / غلاف داخلي)', labelEn: 'Full-Page Image Sheet', defaultBadgeAr: 'لوحة كاملة', defaultBadgeEn: 'Full Sheet', group: 'media' },
  magazine_article: { labelAr: 'مقال / شرح طويل ملتف حول صورة', labelEn: 'Long Text + Image Wrap', defaultBadgeAr: 'شرح مصوّر', defaultBadgeEn: 'Feature Guide', group: 'content' },
  solved_qa_pair: { labelAr: 'بطاقة سؤال وجواب نموذجي (س & ج)', labelEn: 'Solved Q&A Pair Card', defaultBadgeAr: 'س & ج', defaultBadgeEn: 'Q & A', group: 'practice' },
  unit_cover_card: { labelAr: 'بطاقة افتتاح وحدة / فصل مصممة', labelEn: 'Unit / Lesson Opener Card', defaultBadgeAr: 'وحدة جديدة', defaultBadgeEn: 'Unit Opener', group: 'content' },
  blank_page: { labelAr: 'صفحة فارغة / مسودة / مسطرة / رسم بياني', labelEn: 'Blank / Draft / Ruled / Grid Page', defaultBadgeAr: 'صفحة خاصة', defaultBadgeEn: 'Custom Sheet', group: 'practice' },
  poetry_verses: { labelAr: 'أبيات شعرية (صدر وعجز + معاني)', labelEn: 'Poetry Couplets & Meaning', defaultBadgeAr: 'نص شعري', defaultBadgeEn: 'Poetry', group: 'content' },
  dialogue_bubbles: { labelAr: 'حوار وقصة بالفقاعات (لغات/تأسيس)', labelEn: 'Dialogue Speech Bubbles', defaultBadgeAr: 'حوار تفاعلي', defaultBadgeEn: 'Dialogue', group: 'content' },
  timeline_flow: { labelAr: 'خط زمني تاريخي / مسار علمي', labelEn: 'Chronological Timeline', defaultBadgeAr: 'خط زمني', defaultBadgeEn: 'Timeline', group: 'study' },
  math_steps: { labelAr: 'خطوات حل الرياضيات المتراصة مع السبب', labelEn: 'Aligned Math Derivation Steps', defaultBadgeAr: 'برهان بالخطوات', defaultBadgeEn: 'Proof Steps', group: 'study' },
  handwriting_trace: { labelAr: 'سطور خط وتتبع منقّط + نطق', labelEn: 'Handwriting Trace & Phonetics', defaultBadgeAr: 'تدرّب على الخط', defaultBadgeEn: 'Trace Sheet', group: 'practice' },
  qr_media_card: { labelAr: 'بطاقة QR لشرح صوتي أو فيديو', labelEn: 'QR Audio / Video Lesson Card', defaultBadgeAr: 'شرح مرئي / صوتي', defaultBadgeEn: 'Scan to Learn', group: 'media' },
  labeled_diagram: { labelAr: 'صورة بدبابيس مرقّمة وجدول شرح', labelEn: 'Labeled Diagram with Pins', defaultBadgeAr: 'مخطط مرقّم', defaultBadgeEn: 'Labeled Figure', group: 'media' },
  page_break: { labelAr: 'فاصل صفحة جديدة', labelEn: 'Page Break', defaultBadgeAr: '', defaultBadgeEn: '', group: 'content' },
};

// ──────────────────────────────────────────────────────────────────────────
// 64 DISTINCT PROFESSIONAL COVER TEMPLATES (every subject, stage, language)
// ──────────────────────────────────────────────────────────────────────────
type CoverSeed = [
  id: string,
  nameAr: string,
  nameEn: string,
  cat: BookletSubjectCategory,
  stage: BookletStageBand,
  p: string,
  s: string,
  a: string,
  bg: string,
  txt: string,
  pat: BookletCoverTemplate['pattern'],
  layout: BookletCoverTemplate['layout'],
  dark?: boolean
];

const COVER_SEEDS: CoverSeed[] = [
  // Mathematics (6)
  ['cov_math_blueprint', 'المخطط الهندسي الأزرق', 'Blue Geometry Grid', 'math', 'secondary', '#0f296b', '#1d4ed8', '#38bdf8', '#f8fafc', '#0f172a', 'geometric_lines', 'split_vertical'],
  ['cov_math_royal', 'الرياضيات الملكي الداكن', 'Royal Dark Calculus', 'math', 'university', '#0b132b', '#1c2541', '#f59e0b', '#0b132b', '#ffffff', 'radial_rings', 'centered_frame', true],
  ['cov_math_emerald', 'جبر وهندسة كلاسيكي', 'Emerald Proof Edition', 'math', 'preparatory', '#064e3b', '#047857', '#d97706', '#ffffff', '#0f172a', 'corner_ornaments', 'minimal_border'],
  ['cov_math_chalk', 'موسوعة المسائل التفاعلية', 'Diagonal Problem Set', 'math', 'secondary', '#1e3a8a', '#2563eb', '#0d9488', '#f8fafc', '#0f172a', 'diagonal_hatch', 'diagonal_slice'],
  ['cov_math_primary', 'أبطال الحساب المبتكر', 'Bright Primary Math', 'math', 'primary', '#0369a1', '#0284c7', '#f59e0b', '#ffffff', '#0f172a', 'dot_matrix', 'top_banner'],
  ['cov_math_pure', 'تحليل رياضي جامعي', 'Pure Monograph White', 'math', 'university', '#1e293b', '#334155', '#2563eb', '#ffffff', '#0f172a', 'editorial_grid', 'bottom_editorial'],

  // Physics (5)
  ['cov_phy_circuit', 'الدوائر والكهربية الداكن', 'Dark Circuit Lab', 'physics', 'secondary', '#0a192f', '#172a45', '#f59e0b', '#0a192f', '#f8fafc', 'circuit_grid', 'split_vertical', true],
  ['cov_phy_optics', 'البصريات والموجات الحديثة', 'Optics Wave Spectrum', 'physics', 'secondary', '#1e293b', '#0284c7', '#f97316', '#f8fafc', '#0f172a', 'wave_contours', 'top_banner'],
  ['cov_phy_mechanics', 'الميكانيكا والديناميكا', 'Mechanics Slate Edition', 'physics', 'university', '#1f2937', '#374151', '#0ea5e9', '#ffffff', '#0f172a', 'geometric_lines', 'diagonal_slice'],
  ['cov_phy_amber', 'الكهرومغناطيسية المتقدمة', 'Amber Induction Cover', 'physics', 'secondary', '#78350f', '#b45309', '#fbbf24', '#fffbeb', '#1c1917', 'radial_rings', 'badge_emblem'],
  ['cov_phy_clean', 'الفيزياء التحليلية البسيطة', 'Analytical Clean Frame', 'physics', 'university', '#0f172a', '#1d4ed8', '#06b6d4', '#ffffff', '#0f172a', 'dot_matrix', 'centered_frame'],

  // Chemistry (5)
  ['cov_chem_hex', 'حلقات الكيمياء العضوية', 'Organic Hex Lattice', 'chemistry', 'secondary', '#065f46', '#059669', '#0d9488', '#f0fdf4', '#064e3b', 'molecular_hex', 'split_vertical'],
  ['cov_chem_dark', 'المختبر الكيميائي الداكن', 'Obsidian Lab Monograph', 'chemistry', 'university', '#042f2e', '#0f766e', '#2dd4bf', '#042f2e', '#f8fafc', 'molecular_hex', 'bottom_editorial', true],
  ['cov_chem_stoich', 'المعادلات والاتزان الكيميائي', 'Emerald Top Banner', 'chemistry', 'secondary', '#115e59', '#0d9488', '#d97706', '#ffffff', '#0f172a', 'wave_contours', 'top_banner'],
  ['cov_chem_acid', 'التحليلية والكهربية', 'Analytical Indigo Teal', 'chemistry', 'university', '#1e3a5f', '#0d9488', '#f59e0b', '#f8fafc', '#0f172a', 'geometric_lines', 'diagonal_slice'],
  ['cov_chem_minimal', 'مراجعة الكيمياء السريعة', 'Clean Formula Cover', 'chemistry', 'preparatory', '#047857', '#10b981', '#0f172a', '#ffffff', '#0f172a', 'plain_minimal', 'minimal_border'],

  // Biology (4)
  ['cov_bio_botany', 'الأحياء وعلوم الحياة', 'Botanical Emerald', 'biology', 'secondary', '#14532d', '#15803d', '#84cc16', '#f7fee7', '#14532d', 'layered_waves', 'split_vertical'],
  ['cov_bio_dna', 'الوراثة والبيولوجيا الجزيئية', 'Deep Forest Genetics', 'biology', 'university', '#052e16', '#166534', '#22c55e', '#052e16', '#f8fafc', 'dot_matrix', 'centered_frame', true],
  ['cov_bio_earth', 'الجيولوجيا وعلوم الأرض', 'Terra Strata Edition', 'biology', 'secondary', '#44403c', '#78716c', '#0d9488', '#fafaf9', '#1c1917', 'wave_contours', 'bottom_editorial'],
  ['cov_bio_clean', 'تشريح ووظائف الأعضاء', 'Clinical Bio Guide', 'biology', 'university', '#0f766e', '#0d9488', '#e11d48', '#ffffff', '#0f172a', 'editorial_grid', 'top_banner'],

  // Arabic Language (5)
  ['cov_ar_heritage', 'التراث والديوان العربي', 'Classic Arabic Heritage', 'arabic', 'secondary', '#7f1d1d', '#991b1b', '#b45309', '#fffdf9', '#1c1917', 'arch_islamic', 'arch_classic'],
  ['cov_ar_royal', 'النحو والبلاغة الملكي', 'Royal Crimson Rhetoric', 'arabic', 'secondary', '#450a0a', '#7f1d1d', '#d97706', '#450a0a', '#fef3c7', 'arch_islamic', 'centered_frame', true],
  ['cov_ar_modern', 'القواعد والأدب المعاصر', 'Modern Ink Arabic', 'arabic', 'preparatory', '#1e293b', '#991b1b', '#ca8a04', '#ffffff', '#0f172a', 'corner_ornaments', 'minimal_border'],
  ['cov_ar_primary', 'لغتي الجميلة (تأسيس)', 'Primary Arabic Bright', 'arabic', 'primary', '#0f766e', '#14b8a6', '#d97706', '#ffffff', '#0f172a', 'dot_matrix', 'badge_emblem'],
  ['cov_ar_callig', 'فنون الخط والنصوص', 'Manuscript Cream Arch', 'arabic', 'university', '#3b2f2f', '#7c2d12', '#b45309', '#fdfbf7', '#292524', 'arch_islamic', 'top_banner'],

  // English Language (4)
  ['cov_en_oxford', 'أوكسفورد الإنجليزية الكلاسيكي', 'Oxford Navy Classic', 'english', 'secondary', '#0f172a', '#1e3a8a', '#be123c', '#ffffff', '#0f172a', 'editorial_grid', 'split_vertical'],
  ['cov_en_cambridge', 'كامبريدج للمحادثة والمهارات', 'Modern Cambridge Teal', 'english', 'adult_training', '#134e4a', '#0f766e', '#f59e0b', '#f8fafc', '#0f172a', 'diagonal_hatch', 'diagonal_slice'],
  ['cov_en_dark', 'الإنجليزي المتقدم والآيلتس', 'IELTS Executive Dark', 'english', 'adult_training', '#111827', '#1f2937', '#38bdf8', '#111827', '#f8fafc', 'geometric_lines', 'bottom_editorial', true],
  ['cov_en_kids', 'إنجليزي التأسيس المرح', 'Primary English Edition', 'english', 'primary', '#1d4ed8', '#3b82f6', '#f59e0b', '#ffffff', '#0f172a', 'dot_matrix', 'top_banner'],

  // World Languages (4)
  ['cov_lang_french', 'اللغة الفرنسية والأدب', 'Tricolore Académique', 'languages', 'secondary', '#1e3a8a', '#334155', '#dc2626', '#f8fafc', '#0f172a', 'editorial_grid', 'split_vertical'],
  ['cov_lang_german', 'اللغة الألمانية الحديثة', 'Deutsch Struktur', 'languages', 'secondary', '#18181b', '#3f3f46', '#d97706', '#ffffff', '#0f172a', 'geometric_lines', 'minimal_border'],
  ['cov_lang_spanish', 'الإسبانية والإيطالية', 'Mediterranean Warmth', 'languages', 'adult_training', '#9a3412', '#c2410c', '#0284c7', '#fff7ed', '#1c1917', 'layered_waves', 'top_banner'],
  ['cov_lang_poly', 'معهد اللغات والترجمة', 'Polyglot Translation Deck', 'languages', 'university', '#312e81', '#4338ca', '#14b8a6', '#f8fafc', '#0f172a', 'corner_ornaments', 'badge_emblem'],

  // Humanities & Social Studies (4)
  ['cov_hum_history', 'التاريخ والحضارات العريقة', 'Ancient Chronicle', 'humanities', 'secondary', '#451a03', '#78350f', '#d97706', '#fefce8', '#292524', 'arch_islamic', 'centered_frame'],
  ['cov_hum_geo', 'الجغرافيا والخرائط والأطلس', 'Atlas Contour Edition', 'humanities', 'preparatory', '#1e3a5f', '#0369a1', '#b45309', '#f8fafc', '#0f172a', 'wave_contours', 'split_vertical'],
  ['cov_hum_civics', 'الفلسفة والاجتماع والمنطق', 'Philosophy Monograph', 'humanities', 'secondary', '#27272a', '#52525b', '#0d9488', '#fafafa', '#18181b', 'editorial_grid', 'bottom_editorial'],
  ['cov_hum_dark', 'الدراسات الاستراتيجية الداكن', 'Midnight Archive', 'humanities', 'university', '#1c1917', '#292524', '#ca8a04', '#1c1917', '#fafaf9', 'corner_ornaments', 'minimal_border', true],

  // Islamic & Azhar Studies (4)
  ['cov_isl_azhar', 'الأزهري الزمردي الفاخر', 'Emerald Heritage Arch', 'islamic', 'secondary', '#064e3b', '#065f46', '#ca8a04', '#fafaf5', '#064e3b', 'arch_islamic', 'arch_classic'],
  ['cov_isl_gold', 'القرآن وعلومه بالذهب الداكن', 'Night Gold Sanctuary', 'islamic', 'general', '#022c22', '#064e3b', '#eab308', '#022c22', '#fef9c3', 'arch_islamic', 'centered_frame', true],
  ['cov_isl_fiqh', 'الفقه والأصول الكلاسيكي', 'Classic Manuscript Fiqh', 'islamic', 'university', '#3f2e1f', '#713f12', '#a16207', '#fefdf9', '#1c1917', 'corner_ornaments', 'minimal_border'],
  ['cov_isl_kids', 'التربية الإسلامية المبسطة', 'Gentle Heritage Primary', 'islamic', 'primary', '#0f766e', '#047857', '#d97706', '#ffffff', '#0f172a', 'radial_rings', 'badge_emblem'],

  // Computer Science & AI (4)
  ['cov_cs_terminal', 'هندسة البرمجيات الداكن', 'Slate Code Architecture', 'computer', 'university', '#090d16', '#1e293b', '#10b981', '#090d16', '#e2e8f0', 'circuit_grid', 'diagonal_slice', true],
  ['cov_cs_systems', 'الشبكات والنظم الرقمية', 'Digital Systems Blue', 'computer', 'secondary', '#0f172a', '#0369a1', '#38bdf8', '#f8fafc', '#0f172a', 'circuit_grid', 'split_vertical'],
  ['cov_cs_ai', 'الذكاء الاصطناعي والبيانات', 'Data Science Indigo', 'computer', 'university', '#1e1b4b', '#312e81', '#2dd4bf', '#1e1b4b', '#f8fafc', 'dot_matrix', 'top_banner', true],
  ['cov_cs_clean', 'الحاسب الآلي وتكنولوجيا المعلومات', 'Clean IT Curriculum', 'computer', 'preparatory', '#1e293b', '#2563eb', '#06b6d4', '#ffffff', '#0f172a', 'editorial_grid', 'minimal_border'],

  // Commerce, Accounting & Law (4)
  ['cov_com_finance', 'المحاسبة والاقتصاد المؤسسي', 'Executive Finance Navy', 'commerce', 'university', '#0f172a', '#1e3a8a', '#059669', '#ffffff', '#0f172a', 'editorial_grid', 'top_banner'],
  ['cov_com_law', 'القانون والشريعة الإدارية', 'Legal Counsel Dark', 'commerce', 'university', '#18181b', '#27272a', '#d97706', '#18181b', '#f4f4f5', 'corner_ornaments', 'centered_frame', true],
  ['cov_com_biz', 'إدارة الأعمال والتسويق', 'Corporate Strategy Split', 'commerce', 'secondary', '#1e293b', '#0f766e', '#d97706', '#f8fafc', '#0f172a', 'diagonal_hatch', 'split_vertical'],
  ['cov_com_ledger', 'التجاري والمالية المبسطة', 'Accounting Ledger Clean', 'commerce', 'vocational', '#064e3b', '#0f766e', '#1e293b', '#ffffff', '#0f172a', 'plain_minimal', 'bottom_editorial'],

  // Technical & Vocational Engineering (4)
  ['cov_tech_cad', 'الهندسة الصناعية والميكانيكا', 'Industrial CAD Blueprint', 'technical', 'vocational', '#1e3a8a', '#0369a1', '#f97316', '#f0f9ff', '#0f172a', 'circuit_grid', 'split_vertical'],
  ['cov_tech_safety', 'التشغيل والصيانة والسلامة', 'Amber Workshop Manual', 'technical', 'vocational', '#1f2937', '#374151', '#f59e0b', '#1f2937', '#f9fafb', 'diagonal_hatch', 'top_banner', true],
  ['cov_tech_elec', 'التحكم الآلي والكهرباء الصناعية', 'Automation Control Spec', 'technical', 'vocational', '#0f172a', '#0e7490', '#eab308', '#f8fafc', '#0f172a', 'geometric_lines', 'diagonal_slice'],
  ['cov_tech_arch', 'المعماري والإنشائي والزخرفة', 'Architectural Draft Sheet', 'technical', 'vocational', '#334155', '#475569', '#ea580c', '#fafaf9', '#0f172a', 'editorial_grid', 'minimal_border'],

  // Medical, Pharmacy & Nursing (4)
  ['cov_med_clinical', 'الطب الإكلينيكي والعلوم الصحية', 'Clinical Slate & Teal', 'medical', 'university', '#0f172a', '#0d9488', '#e11d48', '#ffffff', '#0f172a', 'editorial_grid', 'top_banner'],
  ['cov_med_pharma', 'الصيدلة وعلم الأدوية', 'Pharmacy Clean Aqua', 'medical', 'university', '#115e59', '#0f766e', '#38bdf8', '#f0fdfa', '#134e4a', 'molecular_hex', 'split_vertical'],
  ['cov_med_nursing', 'التمريض والرعاية الصحية', 'Nursing Trust Blue', 'medical', 'vocational', '#0369a1', '#0284c7', '#10b981', '#ffffff', '#0f172a', 'layered_waves', 'badge_emblem'],
  ['cov_med_dark', 'الجراحة والتشريح المتقدم', 'Surgical Monograph Dark', 'medical', 'university', '#082f49', '#0c4a6e', '#2dd4bf', '#082f49', '#f0f9ff', 'radial_rings', 'centered_frame', true],

  // University & Research (4)
  ['cov_uni_thesis', 'مذكرة المحاضرات الجامعية', 'Academic Press Classic', 'university', 'university', '#1e293b', '#334155', '#1d4ed8', '#ffffff', '#0f172a', 'corner_ornaments', 'centered_frame'],
  ['cov_uni_journal', 'الدورية البحثية والمراجع', 'Editorial Research Band', 'university', 'university', '#172554', '#1e3a8a', '#ca8a04', '#f8fafc', '#0f172a', 'editorial_grid', 'bottom_editorial'],
  ['cov_uni_dark', 'الدراسات العليا المميزة', 'Obsidian Graduate Press', 'university', 'university', '#09090b', '#18181b', '#eab308', '#09090b', '#fafaf9', 'plain_minimal', 'minimal_border', true],
  ['cov_uni_clean', 'ملخص المقرر المكثف', 'Minimal Course Syllabus', 'university', 'university', '#334155', '#475569', '#0d9488', '#ffffff', '#0f172a', 'dot_matrix', 'split_vertical'],

  // Primary & Early Foundations (3)
  ['cov_kids_sky', 'تأسيس الصفوف الأولى', 'Bright Sky Foundations', 'primary_kids', 'primary', '#0284c7', '#0ea5e9', '#f59e0b', '#f0f9ff', '#0f172a', 'layered_waves', 'top_banner'],
  ['cov_kids_mint', 'الأنشطة والأوراق المرحة', 'Fresh Mint Activity Book', 'primary_kids', 'primary', '#059669', '#10b981', '#f97316', '#f0fdf4', '#064e3b', 'dot_matrix', 'badge_emblem'],
  ['cov_kids_plum', 'مهارات القراءة والحساب', 'Warm Plum Notebook', 'primary_kids', 'primary', '#6b21a8', '#7e22ce', '#eab308', '#faf5ff', '#3b0764', 'radial_rings', 'centered_frame'],

  // 12 Signature Editorial Covers (Expanded Collection — 76)
  ['cov_en_cambridge_classic', 'كامبريدج الكلاسيكي للغة الإنجليزية', 'Cambridge English Classic', 'english', 'secondary', '#1e3a8a', '#1d4ed8', '#dc2626', '#f8fafc', '#0f172a', 'editorial_grid', 'centered_frame'],
  ['cov_en_ielts', 'تحضير الاختبارات الدولية والمهارات', 'International Exam Prep Slate', 'english', 'university', '#0f172a', '#334155', '#2563eb', '#ffffff', '#0f172a', 'diagonal_hatch', 'split_vertical'],
  ['cov_ar_majestic', 'المذكرة العربية الملكية المذهّبة', 'Royal Arabic Anthology', 'arabic', 'secondary', '#064e3b', '#047857', '#d97706', '#fefdf7', '#064e3b', 'arch_islamic', 'arch_classic'],
  ['cov_ar_rhetoric_mod', 'النحو والبلاغة الحديث', 'Modern Arabic Rhetoric', 'arabic', 'preparatory', '#7c2d12', '#9a3412', '#f59e0b', '#fffbeb', '#451a03', 'corner_ornaments', 'top_banner'],
  ['cov_math_olympiad', 'أولمبياد الرياضيات والمسائل المتقدمة', 'Math Olympiad Obsidian', 'math', 'secondary', '#090d16', '#1e293b', '#38bdf8', '#090d16', '#f8fafc', 'geometric_lines', 'diagonal_slice', true],
  ['cov_phy_quantum', 'الفيزياء الحديثة والكمّية', 'Quantum Physics Indigo', 'physics', 'university', '#1e1b4b', '#3730a3', '#06b6d4', '#1e1b4b', '#eef2ff', 'radial_rings', 'centered_frame', true],
  ['cov_chem_organic', 'الكيمياء العضوية والمختبرات', 'Organic Lab Emerald', 'chemistry', 'secondary', '#065f46', '#0d9488', '#eab308', '#f0fdfa', '#064e3b', 'molecular_hex', 'split_vertical'],
  ['cov_bio_genetics', 'علم الوراثة والبيولوجيا الجزيئية', 'Genetics & Life Sciences', 'biology', 'university', '#14532d', '#15803d', '#84cc16', '#f7fee7', '#14532d', 'layered_waves', 'bottom_editorial'],
  ['cov_med_atlas', 'أطلس المراجعة الطبية المكثف', 'Clinical Rapid Review Atlas', 'medical', 'university', '#881337', '#be123c', '#0f766e', '#fff1f2', '#4c0519', 'dot_matrix', 'top_banner'],
  ['cov_cs_cyber', 'الأمن السيبراني والذكاء الاصطناعي', 'Cyber & AI Dark Monograph', 'computer', 'university', '#020617', '#0f172a', '#22d3ee', '#020617', '#e2e8f0', 'circuit_grid', 'minimal_border', true],
  ['cov_hum_atlas', 'الأطلس التاريخي والحضارات', 'Civilizations Heritage Atlas', 'humanities', 'secondary', '#451a03', '#78350f', '#d97706', '#fffdf5', '#292524', 'wave_contours', 'centered_frame'],
  ['cov_kids_sunny', 'مذكرة التفوق للناشئين', 'Sunny Junior Workbook', 'primary_kids', 'primary', '#ea580c', '#f59e0b', '#0ea5e9', '#fff7ed', '#431407', 'layered_waves', 'badge_emblem'],

  // 24 Brand-New Flagship Covers (100 Total Unique Covers Across Every Subject & Stage)
  ['cov_math_calculus_pro', 'التفاضل والتكامل المتقدم', 'Advanced Calculus Graphite', 'math', 'secondary', '#0f172a', '#1d4ed8', '#f59e0b', '#f8fafc', '#0f172a', 'geometric_lines', 'badge_emblem'],
  ['cov_math_stat_mint', 'الإحصاء والاحتمالات التطبيقية', 'Applied Statistics Teal', 'math', 'university', '#134e4a', '#0f766e', '#2dd4bf', '#f0fdfa', '#134e4a', 'dot_matrix', 'bottom_editorial'],
  ['cov_phy_relativity', 'الفيزياء النووية والنسبية', 'Nuclear & Relativity Dusk', 'physics', 'university', '#312e81', '#4338ca', '#f97316', '#312e81', '#eef2ff', 'radial_rings', 'diagonal_slice', true],
  ['cov_phy_statics', 'الإستاتيكا والهندسة الميكانيكية', 'Statics Vector White', 'physics', 'secondary', '#1e293b', '#0284c7', '#f59e0b', '#ffffff', '#0f172a', 'editorial_grid', 'minimal_border'],
  ['cov_chem_pharma', 'الكيمياء الحيوية والدوائية', 'Biochemistry Cyan Pearl', 'chemistry', 'university', '#155e75', '#0891b2', '#10b981', '#ecfeff', '#164e63', 'molecular_hex', 'centered_frame'],
  ['cov_chem_industrial', 'التحاليل الصناعية والبتروكيماويات', 'Petrochem Industrial Slate', 'chemistry', 'vocational', '#1f2937', '#0f766e', '#f59e0b', '#1f2937', '#f8fafc', 'molecular_hex', 'top_banner', true],
  ['cov_bio_ecology', 'علم البيئة والاستدامة', 'Ecology Sage Edition', 'biology', 'preparatory', '#166534', '#22c55e', '#d97706', '#f0fdf4', '#14532d', 'layered_waves', 'arch_classic'],
  ['cov_bio_anatomy', 'أطلس التشريح والفسيولوجي', 'Anatomy Atlas Rose', 'biology', 'university', '#4c0519', '#9f1239', '#0d9488', '#fff1f2', '#4c0519', 'wave_contours', 'split_vertical'],
  ['cov_ar_balagha_gold', 'البلاغة والنقد الأدبي المذهّب', 'Golden Rhetoric Edition', 'arabic', 'secondary', '#451a03', '#78350f', '#eab308', '#fefce8', '#451a03', 'corner_ornaments', 'centered_frame'],
  ['cov_ar_poetry_ink', 'ديوان الشعر والنصوص الأدبية', 'Anthology Ink Manuscript', 'arabic', 'university', '#1c1917', '#44403c', '#b45309', '#fafaf9', '#1c1917', 'arch_islamic', 'bottom_editorial'],
  ['cov_en_literature', 'الأدب الإنجليزي والرواية', 'English Literature Burgundy', 'english', 'university', '#4c0519', '#881337', '#d97706', '#fffdf9', '#1c1917', 'corner_ornaments', 'centered_frame'],
  ['cov_en_conversation', 'المحادثة والطلاقة والمهارات الصوتية', 'Fluency & Speaking Coral', 'english', 'adult_training', '#0f766e', '#14b8a6', '#f43f5e', '#f0fdfa', '#134e4a', 'wave_contours', 'top_banner'],
  ['cov_lang_italian', 'اللغة الإيطالية والسياحة', 'Italiano Cultura Verde', 'languages', 'adult_training', '#14532d', '#15803d', '#dc2626', '#ffffff', '#0f172a', 'editorial_grid', 'diagonal_slice'],
  ['cov_lang_chinese', 'اللغات الآسيوية والترجمة الدولية', 'East Asian Crimson Gold', 'languages', 'university', '#7f1d1d', '#b91c1c', '#f59e0b', '#fef2f2', '#450a0a', 'geometric_lines', 'badge_emblem'],
  ['cov_hum_psychology', 'علم النفس والاجتماع التطبيقي', 'Psychology Violet Calm', 'humanities', 'secondary', '#3b0764', '#6d28d9', '#06b6d4', '#faf5ff', '#2e1065', 'radial_rings', 'split_vertical'],
  ['cov_hum_economy', 'الجغرافيا السياسية والاقتصاد', 'Geopolitics Navy Bronze', 'humanities', 'university', '#0f172a', '#1e3a5f', '#ca8a04', '#f8fafc', '#0f172a', 'wave_contours', 'minimal_border'],
  ['cov_isl_tafsir', 'علوم التفسير والحديث الشريف', 'Tafsir & Hadith Emerald', 'islamic', 'university', '#064e3b', '#047857', '#ca8a04', '#fcfdf8', '#064e3b', 'arch_islamic', 'top_banner'],
  ['cov_isl_tajweed', 'التجويد والقراءات الميسّرة', 'Tajweed Soft Sage', 'islamic', 'general', '#134e4a', '#0d9488', '#b45309', '#f0fdfa', '#134e4a', 'corner_ornaments', 'arch_classic'],
  ['cov_cs_web_modern', 'تطوير الويب والتطبيقات الحديثة', 'Modern Web Dev Dark', 'computer', 'vocational', '#0f172a', '#334155', '#6366f1', '#0f172a', '#f1f5f9', 'circuit_grid', 'split_vertical', true],
  ['cov_com_banking', 'البنوك والأسواق المالية', 'Banking & Markets Slate', 'commerce', 'university', '#172554', '#1e40af', '#10b981', '#ffffff', '#0f172a', 'diagonal_hatch', 'bottom_editorial'],
  ['cov_tech_automotive', 'هندسة السيارات والميكاترونكس', 'Automotive Tech Carbon', 'technical', 'vocational', '#18181b', '#27272a', '#ef4444', '#18181b', '#f4f4f5', 'diagonal_hatch', 'diagonal_slice', true],
  ['cov_tech_hvac', 'التبريد والتكييف والطاقة الشمسية', 'Energy & Solar Blue', 'technical', 'vocational', '#0369a1', '#0284c7', '#eab308', '#f0f9ff', '#0c4a6e', 'circuit_grid', 'top_banner'],
  ['cov_med_dentistry', 'طب الأسنان والتقويم الرقمي', 'Dentistry Crisp Azure', 'medical', 'university', '#0c4a6e', '#0369a1', '#14b8a6', '#f0f9ff', '#0c4a6e', 'dot_matrix', 'minimal_border'],
  ['cov_kids_stem', 'نادي العلوم والروبوت للناشئين', 'Junior STEM Explorer', 'primary_kids', 'primary', '#1d4ed8', '#7c3aed', '#f59e0b', '#f5f3ff', '#1e1b4b', 'dot_matrix', 'badge_emblem'],

  // 32 Brand-New Master-Teacher Luxury Covers with Bespoke Subject-Native Vector Art (132 Total Covers!)
  ['cov_m_math_golden', 'المرجع الذهبي في الرياضيات والهندسة', 'Golden Ratio Math Monograph', 'math', 'secondary', '#0b1e3f', '#1d4ed8', '#d4a017', '#faf8f2', '#0b1e3f', 'math_golden_spiral', 'luxury_spine_foil'],
  ['cov_m_math_obsidian', 'ليالي الامتحان — تفاضل وتكامل فاخر', 'Obsidian Calculus Master', 'math', 'secondary', '#0f172a', '#1e3a8a', '#38bdf8', '#0a1222', '#f8fafc', 'math_golden_spiral', 'royal_medallion_seal', true],
  ['cov_m_math_magazine', 'مجلة الجبر والإحصاء التفاعلية', 'Algebra Magazine Masthead', 'math', 'preparatory', '#1e3a8a', '#0284c7', '#f59e0b', '#ffffff', '#0f172a', 'math_golden_spiral', 'magazine_masthead'],
  ['cov_m_phy_orbital_dark', 'موسوعة الفيزياء الحديثة والأطياف', 'Quantum Orbital Luxury Dark', 'physics', 'secondary', '#0b1224', '#0e7490', '#f59e0b', '#080e1c', '#f8fafc', 'physics_orbital_wave', 'split_diagonal_photo', true],
  ['cov_m_phy_mechanics', 'المرجع الشامل في الميكانيكا والكهربية', 'Master Mechanics Foil Edition', 'physics', 'secondary', '#132a4c', '#0284c7', '#e11d48', '#f8fafc', '#0f172a', 'physics_orbital_wave', 'luxury_spine_foil'],
  ['cov_m_phy_optics', 'عالم الضوء والموجات البصرية', 'Optics Prism Gallery', 'physics', 'university', '#1e1b4b', '#4f46e5', '#14b8a6', '#f5f3ff', '#1e1b4b', 'physics_orbital_wave', 'arch_gallery_frame'],
  ['cov_m_chem_lab_royal', 'الأكاديمية الملكية للكيمياء العضوية', 'Organic Chemistry Royal Flask', 'chemistry', 'secondary', '#064e3b', '#0f766e', '#d97706', '#f3faf7', '#064e3b', 'chemistry_flask_lattice', 'royal_medallion_seal'],
  ['cov_m_chem_dark_spec', 'بنك أفكار الكيمياء الفيزيائية والتحليلية', 'Analytical Chem Dark Edition', 'chemistry', 'secondary', '#0b1f24', '#155e75', '#22c55e', '#09181c', '#ecfeff', 'chemistry_flask_lattice', 'band_editorial_stack', true],
  ['cov_m_chem_elements', 'موسوعة العناصر والروابط الكيميائية', 'Molecular Elements Masthead', 'chemistry', 'preparatory', '#0e7490', '#0369a1', '#f59e0b', '#ffffff', '#0c4a6e', 'chemistry_flask_lattice', 'magazine_masthead'],
  ['cov_m_bio_helix_emerald', 'أطلس الأحياء والبيولوجيا الجزيئية', 'DNA Helix Luxury Atlas', 'biology', 'secondary', '#064e3b', '#15803d', '#eab308', '#f2fbf5', '#052e16', 'biology_dna_helix', 'luxury_spine_foil'],
  ['cov_m_bio_genetics_dark', 'الوراثة والتكنولوجيا الحيوية المتقدمة', 'Genetics Noir Monograph', 'biology', 'university', '#0d261c', '#0f766e', '#38bdf8', '#081a13', '#ecfdf5', 'biology_dna_helix', 'royal_medallion_seal', true],
  ['cov_m_bio_geo_atlas', 'موسوعة الجيولوجيا وعلوم الأرض', 'Earth Strata Gallery Edition', 'biology', 'secondary', '#451a03', '#92400e', '#0d9488', '#fdf9f3', '#3b1d0a', 'geography_compass_contours', 'band_editorial_stack'],
  ['cov_m_ar_grand_arabesque', 'إصدار القمة في اللغة العربية والبلاغة', 'Grand Arabesque Heritage', 'arabic', 'secondary', '#1c3a2b', '#065f46', '#c9a227', '#fbf8ee', '#172e22', 'arabic_arabesque_star', 'arch_gallery_frame'],
  ['cov_m_ar_diwan_ink', 'ديوان النحو والصرف والأدب العربي', 'Master Diwan Spine Foil', 'arabic', 'secondary', '#2c1810', '#5c2d1e', '#d4a017', '#fdfaf3', '#2c1810', 'arabic_arabesque_star', 'luxury_spine_foil'],
  ['cov_m_ar_editorial_dark', 'موسوعة ليالي الامتحان — عربي فاخر', 'Arabic Crown Dark Gold', 'arabic', 'secondary', '#14110f', '#3d2817', '#eab308', '#14110f', '#fefce8', 'arabic_arabesque_star', 'royal_medallion_seal', true],
  ['cov_m_isl_quran_emerald', 'المرجع المذهّب في العلوم الشرعية والأزهر', 'Sacred Heritage Gold Foil', 'islamic', 'general', '#064e3b', '#047857', '#d4a017', '#faf8ef', '#064e3b', 'arabic_arabesque_star', 'royal_medallion_seal'],
  ['cov_m_en_oxford_lit', 'موسوعة اللغة الإنجليزية والأدب العالمي', 'Oxford Quill Monograph', 'english', 'secondary', '#172554', '#1e40af', '#b91c1c', '#faf9f5', '#0f172a', 'literature_book_quill', 'luxury_spine_foil'],
  ['cov_m_en_cambridge_mag', 'إصدار الإتقان في الإنجليزية والترجمة', 'Global English Masthead', 'english', 'secondary', '#0f172a', '#be123c', '#f59e0b', '#ffffff', '#0f172a', 'literature_book_quill', 'magazine_masthead'],
  ['cov_m_lang_french_salon', 'الأدب والثقافة واللغة الفرنسية', 'French Cultural Salon', 'languages', 'secondary', '#1e3a5f', '#be123c', '#d4a017', '#fbfaf7', '#1e293b', 'literature_book_quill', 'arch_gallery_frame'],
  ['cov_m_lang_german_bauhaus', 'اللغة الألمانية والدراسات الثقافية', 'German Bauhaus Edition', 'languages', 'adult_training', '#18181b', '#3f3f46', '#d97706', '#fafafa', '#09090b', 'literature_book_quill', 'band_editorial_stack'],
  ['cov_m_lang_world_polyglot', 'دليل تعدد اللغات والترجمة المقارنة', 'Polyglot Globe Master', 'languages', 'university', '#0f4c5c', '#1f7a8c', '#e36414', '#f8fafc', '#0f172a', 'geography_compass_contours', 'split_diagonal_photo'],
  ['cov_m_hum_history_atlas', 'أطلس التاريخ والحضارات الكبرى', 'Imperial History Atlas', 'humanities', 'secondary', '#3e2723', '#6d4c41', '#c9a227', '#fbf6ec', '#2e1c18', 'geography_compass_contours', 'arch_gallery_frame'],
  ['cov_m_hum_geo_navy', 'أطلس الجغرافيا والخرائط والبيئة', 'Cartography Navy Edition', 'humanities', 'preparatory', '#0c2340', '#1d4e89', '#d4a017', '#f5f8fb', '#0c2340', 'geography_compass_contours', 'magazine_masthead'],
  ['cov_m_art_fine_gallery', 'الفنون الجميلة والتذوق البصري', 'Fine Arts Gallery Press', 'arts_culture', 'general', '#2e1065', '#be123c', '#f59e0b', '#fdfaf6', '#1e1b4b', 'arts_cultural_mosaic', 'magazine_masthead'],
  ['cov_m_art_music_cultural', 'الموسيقى والتراث الثقافي والسينما', 'Cultural Mosaic Edition', 'arts_culture', 'adult_training', '#1e293b', '#0f766e', '#e11d48', '#f8fafc', '#0f172a', 'arts_cultural_mosaic', 'arch_gallery_frame'],
  ['cov_m_art_design_dark', 'معرض الإبداع والتصميم والفكر الثقافي', 'Curator Dark Mosaic', 'arts_culture', 'university', '#12121a', '#4c1d95', '#f59e0b', '#12121a', '#f8fafc', 'arts_cultural_mosaic', 'split_diagonal_photo', true],
  ['cov_m_law_scales_navy', 'موسوعة القانون والدستور والفلسفة', 'Jurisprudence Navy Crest', 'law_philosophy', 'university', '#0f1c30', '#1e3a5f', '#c9a227', '#f9f8f4', '#0f1c30', 'literature_book_quill', 'royal_medallion_seal'],
  ['cov_m_law_ethics_burgundy', 'الفلسفة والمنطق والأخلاق الإنسانية', 'Philosophy Burgundy Folio', 'law_philosophy', 'secondary', '#4a0e1f', '#7f1d1d', '#d4a017', '#fcf9f5', '#2a0812', 'literature_book_quill', 'luxury_spine_foil'],
  ['cov_m_gen_encyclopedia', 'الموسوعة الثقافية والمعرفة العامة', 'General Knowledge Edition', 'general_studies', 'general', '#0f2942', '#0d9488', '#d97706', '#f8fafc', '#0f172a', 'geography_compass_contours', 'band_editorial_stack'],
  ['cov_m_tech_cad_gears', 'المرجع الهندسي والتصميم الميكانيكي CAD', 'Engineering Gears Blueprint', 'technical', 'vocational', '#0f172a', '#0369a1', '#f97316', '#0b1420', '#f0f9ff', 'engineering_gears_cad', 'split_diagonal_photo', true],
  ['cov_m_med_ecg_atlas', 'الأطلس السريري والطب التشخيصي الحديث', 'Clinical ECG Monograph', 'medical', 'university', '#0c4a6e', '#0d9488', '#e11d48', '#f7fcfc', '#083344', 'medical_ecg_cross', 'band_editorial_stack'],
  ['cov_m_cs_cyber_dark', 'هندسة البرمجيات والذكاء والأنظمة الرقمية', 'Systems Architecture Dark', 'computer', 'university', '#090f1d', '#1e293b', '#06b6d4', '#090f1d', '#e2e8f0', 'engineering_gears_cad', 'royal_medallion_seal', true],
  ['cov_l_arabesque_ivory', 'التفسير والبيان العربي — الأرابيسك الإمبراطوري', 'Imperial Arabesque Ivory', 'islamic', 'general', '#134e4a', '#0f766e', '#ca8a04', '#fdfcf6', '#042f2e', 'arabic_arabesque_star', 'royal_medallion_seal'],
  ['cov_l_laurel_academy', 'دليل المتفوقين — إكليل الغار الأكاديمي', 'Laurel Crest Honor Press', 'university', 'university', '#1e293b', '#334155', '#b45309', '#faf9f5', '#0f172a', 'literature_book_quill', 'luxury_spine_foil'],
  ['cov_l_mosaic_heritage', 'سجل الفسيفساء والحضارات الإسلامية', 'Mosaic Heritage Gallery', 'humanities', 'secondary', '#1e3a5f', '#0f766e', '#d97706', '#f8fafc', '#0f172a', 'arts_cultural_mosaic', 'arch_gallery_frame'],
  ['cov_l_textbook_studio', 'الكتاب المدرسي التفاعلي — طبعة الاستوديو', 'Modern Textbook Studio', 'general_studies', 'preparatory', '#1d4ed8', '#0284c7', '#14b8a6', '#f8fbff', '#0f172a', 'editorial_grid', 'band_editorial_stack'],
  ['cov_l_quantum_indigo', 'موسوعة الفيزياء الكمية والفلك الحديث', 'Quantum Obsidian Glass', 'physics', 'university', '#0b1021', '#312e81', '#38bdf8', '#090e1d', '#f1f5f9', 'physics_orbital_wave', 'split_diagonal_photo', true],
  ['cov_l_bio_atlas_teal', 'أطلس علم الأجنة والأحياء الحديثة', 'Cellular Atlas Teal', 'biology', 'university', '#0f3d3e', '#0d9488', '#eab308', '#f2fbfa', '#042f2e', 'biology_dna_helix', 'magazine_masthead'],
  ['cov_l_en_ivory_press', 'مرجع القراءة والكتابة الإنجليزية المتقدمة', 'Cambridge Ivory Press', 'english', 'secondary', '#172554', '#1e40af', '#ca8a04', '#fdfcf8', '#0f172a', 'literature_book_quill', 'arch_gallery_frame'],
  ['cov_l_kids_pastel_star', 'كراسة الإبداع والأنشطة المصوّرة للأطفال', 'Kids Creative Mosaic', 'primary_kids', 'primary', '#0369a1', '#0d9488', '#f59e0b', '#f0f9ff', '#0c4a6e', 'arts_cultural_mosaic', 'magazine_masthead'],

  // 24 Brand-New Flagship Publishing Covers (Diverse Aesthetics Across All Disciplines — 164 Total!)
  ['cov_p_nordic_math', 'الرياضيات المعاصرة — التصميم الإسكندنافي', 'Nordic Minimalist Math', 'math', 'secondary', '#0f172a', '#0b4ce6', '#38bdf8', '#f5f9ff', '#0a2558', 'editorial_grid', 'minimal_border'],
  ['cov_p_cobalt_final', 'المراجعة النهائية — الأزرق الملكي الزجاجي', 'Royal Cobalt Revision', 'general_studies', 'secondary', '#0a2558', '#0b4ce6', '#f59e0b', '#f5f9ff', '#0a2558', 'layered_waves', 'split_diagonal_photo'],
  ['cov_p_ar_naskh_emerald', 'فنون النحو والإعراب — الطبعة الزمردية', 'Emerald Syntax Master', 'arabic', 'secondary', '#064e3b', '#059669', '#d4a017', '#f4fbf7', '#052e16', 'arabic_arabesque_star', 'luxury_spine_foil'],
  ['cov_p_ar_story_warm', 'النصوص والقراءة المتحررة — العاج الدافئ', 'Warm Ivory Reading', 'arabic', 'preparatory', '#78350f', '#b45309', '#0d9488', '#fffdf6', '#451a03', 'corner_ornaments', 'magazine_masthead'],
  ['cov_p_en_grammar_navy', 'قواعد اللغة الإنجليزية — الأزرق الأكاديمي', 'Academic Grammar Pro', 'english', 'preparatory', '#1e3a8a', '#2563eb', '#f97316', '#f8fbff', '#0f172a', 'diagonal_hatch', 'top_banner'],
  ['cov_p_en_essays_crimson', 'المقال والترجمة المتقدمة — القرمزي الكلاسيكي', 'Crimson Essay Press', 'english', 'secondary', '#7f1d1d', '#be123c', '#ca8a04', '#fff9f9', '#450a0a', 'literature_book_quill', 'royal_medallion_seal'],
  ['cov_p_phy_vectors_slate', 'الفيزياء والكهربية — الرمادي الهندسي', 'Slate Electromagnetics', 'physics', 'secondary', '#0f172a', '#0284c7', '#10b981', '#0b1220', '#f8fafc', 'physics_orbital_wave', 'luxury_spine_foil', true],
  ['cov_p_phy_waves_sky', 'الصوت والضوء والحركة الموجية', 'Acoustic Waves Sky', 'physics', 'preparatory', '#0369a1', '#0ea5e9', '#f59e0b', '#f0f9ff', '#0c4a6e', 'wave_contours', 'band_editorial_stack'],
  ['cov_p_chem_titration', 'المعايرة والتحليل الكيميائي — الفيروزي', 'Analytical Titration Teal', 'chemistry', 'secondary', '#134e4a', '#0d9488', '#f43f5e', '#f0fdfa', '#042f2e', 'chemistry_flask_lattice', 'arch_gallery_frame'],
  ['cov_p_chem_noir_gold', 'بنك أفكار الكيمياء — الأسود المذهّب', 'Chemistry Noir Gold', 'chemistry', 'secondary', '#111827', '#1f2937', '#eab308', '#0b0f19', '#fefce8', 'molecular_hex', 'royal_medallion_seal', true],
  ['cov_p_bio_botany_leaf', 'علم النبات والوراثة الحديثة', 'Botanical Green Atlas', 'biology', 'preparatory', '#14532d', '#16a34a', '#f59e0b', '#f7fee7', '#14532d', 'biology_dna_helix', 'magazine_masthead'],
  ['cov_p_bio_neuro_plum', 'الأحياء الطبية والجهاز العصبي', 'Neuroscience Plum Dark', 'biology', 'university', '#3b0764', '#6d28d9', '#38bdf8', '#170a28', '#f5f3ff', 'radial_rings', 'split_diagonal_photo', true],
  ['cov_p_math_pocket_qbank', 'كتيب الجيب — بنك مسائل الرياضيات', 'Pocket Math Q-Bank', 'math', 'secondary', '#172554', '#0b4ce6', '#14b8a6', '#ffffff', '#0f172a', 'dot_matrix', 'badge_emblem'],
  ['cov_p_math_trigonometry', 'حساب المثلثات والهندسة التحليلية', 'Analytic Trig Edition', 'math', 'preparatory', '#1e1b4b', '#4338ca', '#f59e0b', '#f5f3ff', '#1e1b4b', 'math_golden_spiral', 'top_banner'],
  ['cov_p_isl_azhar_cream', 'المذكرة الشرعية — التراث المذهّب', 'Heritage Cream Gold', 'islamic', 'secondary', '#065f46', '#047857', '#ca8a04', '#fffef5', '#064e3b', 'arch_islamic', 'arch_classic'],
  ['cov_p_hum_egypt_sand', 'الحضارات والتاريخ القديم — الرمال الذهبية', 'Ancient Sand Chronicle', 'humanities', 'preparatory', '#78350f', '#92400e', '#0b4ce6', '#fefaf0', '#451a03', 'geography_compass_contours', 'luxury_spine_foil'],
  ['cov_p_hum_modern_world', 'الجغرافيا الحديثة والاقتصاد العالمي', 'Modern Globe Cobalt', 'humanities', 'secondary', '#0c4a6e', '#0b4ce6', '#10b981', '#f5f9ff', '#0a2558', 'geography_compass_contours', 'band_editorial_stack'],
  ['cov_p_lang_french_rose', 'اللغة الفرنسية — الطبعة الباريسية', 'Parisian French Folio', 'languages', 'secondary', '#1e293b', '#9f1239', '#d4a017', '#fff8f9', '#1e293b', 'literature_book_quill', 'arch_gallery_frame'],
  ['cov_p_lang_spanish_sun', 'اللغة الإسبانية والمحادثة اليومية', 'Spanish Sun Editorial', 'languages', 'adult_training', '#9a3412', '#ea580c', '#0284c7', '#fff7ed', '#431407', 'wave_contours', 'diagonal_slice'],
  ['cov_p_cs_python_dark', 'أساسيات البرمجة والخوارزميات', 'Code Monograph Dark', 'computer', 'secondary', '#020617', '#1e293b', '#38bdf8', '#020617', '#e2e8f0', 'circuit_grid', 'band_editorial_stack', true],
  ['cov_p_com_accounting', 'المحاسبة المالية والإدارة الحديثة', 'Financial Ledger Navy', 'commerce', 'university', '#0a2558', '#1e40af', '#059669', '#f8fbff', '#0f172a', 'editorial_grid', 'split_vertical'],
  ['cov_p_med_pharma_clean', 'علم الأدوية والعلاج الإكلينيكي', 'Clinical Pharma White', 'medical', 'university', '#0f766e', '#0d9488', '#0b4ce6', '#ffffff', '#042f2e', 'medical_ecg_cross', 'minimal_border'],
  ['cov_p_art_design_pastel', 'الفنون والتصميم الجرافيكي الحديث', 'Modern Studio Palette', 'arts_culture', 'general', '#4c1d95', '#db2777', '#f59e0b', '#fdf4ff', '#3b0764', 'arts_cultural_mosaic', 'split_diagonal_photo'],
  ['cov_p_gen_workbook_pro', 'كراسة التدريبات الشاملة والامتحانات', 'Master Workbook Edition', 'general_studies', 'general', '#0b4ce6', '#1e3a8a', '#f59e0b', '#f5f9ff', '#0a2558', 'geometric_lines', 'centered_frame'],

  // 36 Brand-New 2027 Collector Front & Back Cover Templates (200 Covers Total!)
  ['cov_27_sky_master_ar', 'سلسلة القمة — سماء وأزرق ملكي', 'Sky Cobalt Crown', 'arabic', 'secondary', '#0a2558', '#0b4ce6', '#38bdf8', '#f4f9ff', '#0a2558', 'arabic_arabesque_star', 'luxury_spine_foil'],
  ['cov_27_gold_exam_bank', 'بنك الامتحانات الوزارية المذهّب', 'Gold Exam Bank', 'general_studies', 'secondary', '#1e293b', '#0f172a', '#d97706', '#fffdf7', '#0f172a', 'editorial_grid', 'royal_medallion_seal'],
  ['cov_27_math_obsidian', 'الرياضيات المتقدمة — أوبسيديان وأزرق', 'Obsidian Calculus Folio', 'math', 'secondary', '#020617', '#0b4ce6', '#22d3ee', '#071125', '#f8fafc', 'math_golden_spiral', 'split_diagonal_photo', true],
  ['cov_27_math_sage_geo', 'الهندسة المستوية والفراغية الحديثة', 'Sage Geometry Press', 'math', 'preparatory', '#065f46', '#0d9488', '#f59e0b', '#f2fbf8', '#042f2e', 'geometric_lines', 'arch_gallery_frame'],
  ['cov_27_phy_laser_navy', 'الفيزياء الحديثة والليزر والأطياف', 'Laser Optics Navy', 'physics', 'secondary', '#0c1f4a', '#1d4ed8', '#f43f5e', '#f5f9ff', '#0a2558', 'physics_orbital_wave', 'magazine_masthead'],
  ['cov_27_phy_kinetic_dark', 'الميكانيكا والحركة والديناميكا', 'Kinetic Dark Studio', 'physics', 'university', '#090f1d', '#334155', '#38bdf8', '#0b1220', '#f1f5f9', 'circuit_grid', 'band_editorial_stack', true],
  ['cov_27_chem_emerald_lab', 'أسرار الكيمياء والروابط والتفاعلات', 'Emerald Chem Lab', 'chemistry', 'secondary', '#064e3b', '#10b981', '#eab308', '#f4fcf8', '#052e16', 'chemistry_flask_lattice', 'luxury_spine_foil'],
  ['cov_27_chem_rose_acid', 'الكيمياء العضوية والمشتقات الحديثة', 'Rose Organic Press', 'chemistry', 'university', '#881337', '#be123c', '#0b4ce6', '#fff5f7', '#4c0519', 'molecular_hex', 'centered_frame'],
  ['cov_27_bio_helix_sky', 'البيولوجيا الجزيئية والحمض النووي', 'Helix Sky Monograph', 'biology', 'secondary', '#0369a1', '#0284c7', '#10b981', '#f0f9ff', '#0c4a6e', 'biology_dna_helix', 'split_vertical'],
  ['cov_27_bio_forest_atlas', 'الأحياء البيئية وعلم الحيوان', 'Forest Life Atlas', 'biology', 'preparatory', '#14532d', '#15803d', '#ca8a04', '#f7fee7', '#14532d', 'layered_waves', 'arch_gallery_frame'],
  ['cov_27_ar_balagha_gold', 'البلاغة والأدب والنقد العربي', 'Gilded Rhetoric Press', 'arabic', 'secondary', '#3b0764', '#581c87', '#d4a017', '#faf7ff', '#2e1065', 'arabic_arabesque_star', 'royal_medallion_seal'],
  ['cov_27_ar_qeraa_mint', 'القراءة المتحررة والفهم العميق', 'Fresh Mint Reading', 'arabic', 'preparatory', '#0f766e', '#14b8a6', '#f59e0b', '#f0fdfa', '#134e4a', 'corner_ornaments', 'top_banner'],
  ['cov_27_ar_primary_sky', 'لغتي الجميلة — للصفوف الابتدائية', 'Primary Arabic Sky', 'arabic', 'primary', '#0284c7', '#0b4ce6', '#f59e0b', '#f0f9ff', '#0a2558', 'dot_matrix', 'magazine_masthead'],
  ['cov_27_en_london_royal', 'قواعد وإتقان الإنجليزية — طبعة ملكية', 'London Royal English', 'english', 'secondary', '#172554', '#1e40af', '#dc2626', '#f8fbff', '#0f172a', 'literature_book_quill', 'luxury_spine_foil'],
  ['cov_27_en_vocab_teal', 'قاموس المفردات والتعبيرات اليومية', 'Teal Vocabulary Studio', 'english', 'preparatory', '#0f766e', '#0891b2', '#f97316', '#f0fdfa', '#0f172a', 'diagonal_hatch', 'band_editorial_stack'],
  ['cov_27_en_kids_sunny', 'أهلاً بالإنجليزية — الأنشطة المصوّرة', 'Sunny Kids English', 'english', 'primary', '#ea580c', '#f59e0b', '#0b4ce6', '#fffaf0', '#431407', 'wave_contours', 'badge_emblem'],
  ['cov_27_lang_italian_olive', 'اللغة الإيطالية والثقافة المتوسطية', 'Italian Olive Edition', 'languages', 'adult_training', '#166534', '#0f766e', '#dc2626', '#f7fee7', '#052e16', 'literature_book_quill', 'arch_gallery_frame'],
  ['cov_27_lang_arabic_non', 'العربية للناطقين بغيرها — حديث', 'Arabic Global Studio', 'languages', 'general', '#0a2558', '#0d9488', '#d97706', '#f5f9ff', '#0a2558', 'arabic_arabesque_star', 'split_diagonal_photo'],
  ['cov_27_isl_fiqh_deep', 'الفقه وأصول الدين — الطبعة الفاخرة', 'Deep Emerald Fiqh', 'islamic', 'secondary', '#064e3b', '#065f46', '#eab308', '#fafaf2', '#052e16', 'arch_islamic', 'royal_medallion_seal'],
  ['cov_27_isl_seerah_warm', 'السيرة النبوية والتربية الإسلامية', 'Warm Seerah Folio', 'islamic', 'preparatory', '#713f12', '#a16207', '#059669', '#fffef7', '#422006', 'corner_ornaments', 'luxury_spine_foil'],
  ['cov_27_hum_modern_hist', 'التاريخ الحديث والمعاصر — أطلس مرجعي', 'Modern History Press', 'humanities', 'secondary', '#450a0a', '#7f1d1d', '#ca8a04', '#fffaf8', '#450a0a', 'geography_compass_contours', 'magazine_masthead'],
  ['cov_27_hum_eco_cobalt', 'الجغرافيا السياسية والاقتصاد الكلي', 'Geo-Economics Cobalt', 'humanities', 'university', '#0a2558', '#1d4ed8', '#14b8a6', '#f5f9ff', '#0f172a', 'editorial_grid', 'band_editorial_stack'],
  ['cov_27_cs_ai_midnight', 'علم البيانات والذكاء والحوسبة الحديثة', 'AI Systems Midnight', 'computer', 'university', '#0f172a', '#312e81', '#38bdf8', '#070b18', '#f1f5f9', 'circuit_grid', 'royal_medallion_seal', true],
  ['cov_27_cs_web_teal', 'تطوير الويب وتصميم قواعد البيانات', 'Web Craft Teal', 'computer', 'vocational', '#134e4a', '#0284c7', '#f59e0b', '#f0fdfa', '#0f172a', 'dot_matrix', 'diagonal_slice'],
  ['cov_27_com_finance_gold', 'التمويل والاستثمار والبنوك الحديثة', 'Finance Gold Ledger', 'commerce', 'university', '#0f172a', '#1e3a5f', '#ca8a04', '#fafaf7', '#0f172a', 'editorial_grid', 'luxury_spine_foil'],
  ['cov_27_com_marketing_sky', 'التسويق الرقمي وإدارة الأعمال', 'Growth Marketing Sky', 'commerce', 'adult_training', '#0b4ce6', '#2563eb', '#ec4899', '#f5f9ff', '#0a2558', 'layered_waves', 'split_diagonal_photo'],
  ['cov_27_med_anatomy_navy', 'علم التشريح والأعضاء — طبعة مرجعية', 'Clinical Anatomy Navy', 'medical', 'university', '#0c4a6e', '#0369a1', '#e11d48', '#f8fcff', '#082f49', 'medical_ecg_cross', 'arch_gallery_frame'],
  ['cov_27_med_nursing_mint', 'التمريض والرعاية الصحية التطبيقية', 'Nursing Care Mint', 'medical', 'vocational', '#0f766e', '#10b981', '#0b4ce6', '#f0fdfa', '#042f2e', 'medical_ecg_cross', 'minimal_border'],
  ['cov_27_tech_arch_slate', 'العمارة والتصميم الهندسي والرسم الفني', 'Architecture Slate CAD', 'technical', 'university', '#1e293b', '#475569', '#f97316', '#f8fafc', '#0f172a', 'engineering_gears_cad', 'split_vertical'],
  ['cov_27_tech_auto_amber', 'التكنولوجيا الصناعية والميكانيكا', 'Industrial Amber Tech', 'technical', 'vocational', '#431407', '#9a3412', '#38bdf8', '#fffaf5', '#431407', 'engineering_gears_cad', 'band_editorial_stack'],
  ['cov_27_law_justice_royal', 'القانون المدني والمرافعات الرسمية', 'Justice Royal Seal', 'law_philosophy', 'university', '#0a1e46', '#1e3a8a', '#d4a017', '#fbfaf6', '#0a1e46', 'plain_minimal', 'royal_medallion_seal'],
  ['cov_27_art_callig_indigo', 'فنون الخط العربي والتشكيل البصري', 'Calligraphy Indigo Art', 'arts_culture', 'general', '#1e1b4b', '#4338ca', '#f59e0b', '#f8f7ff', '#1e1b4b', 'arts_cultural_mosaic', 'luxury_spine_foil'],
  ['cov_27_kids_math_joy', 'الرياضيات المرحة والألعاب الذكية', 'Joyful Kids Math', 'primary_kids', 'primary', '#0284c7', '#10b981', '#f59e0b', '#f0f9ff', '#0c4a6e', 'radial_rings', 'magazine_masthead'],
  ['cov_27_gen_night_rev', 'ليالي الامتحان — إصدار خاص داكن', 'Night Revision Luxury', 'general_studies', 'secondary', '#070b14', '#0a2558', '#f59e0b', '#070b14', '#f8fafc', 'radial_rings', 'royal_medallion_seal', true],
  ['cov_27_gen_back_classic', 'الغلاف الخلفي الرسمي للملازم والكتب', 'Official Back Cover Classic', 'general_studies', 'general', '#0a2558', '#0b4ce6', '#38bdf8', '#f5f9ff', '#0a2558', 'geometric_lines', 'centered_frame'],
  ['cov_27_gen_back_minimal', 'غلاف خلفي تحريري نظيف بالختم', 'Minimal Seal Back Cover', 'general_studies', 'general', '#1e293b', '#334155', '#d97706', '#ffffff', '#0f172a', 'plain_minimal', 'minimal_border'],
];

export const BOOKLET_COVER_TEMPLATES: BookletCoverTemplate[] = COVER_SEEDS.map(
  ([id, nameAr, nameEn, category, stage, primaryColor, secondaryColor, accentColor, surfaceColor, textColor, pattern, layout, isDarkCover]) => ({
    id,
    nameAr,
    nameEn,
    category,
    stage,
    primaryColor,
    secondaryColor,
    accentColor,
    surfaceColor,
    textColor,
    pattern,
    layout,
    isDarkCover: Boolean(isDarkCover),
  })
);

// ──────────────────────────────────────────────────────────────────────────
// 36 DISTINCT FULL EDITORIAL BOOKLET THEMES (all disciplines & levels)
// ──────────────────────────────────────────────────────────────────────────
type ThemeSeed = [
  id: string,
  nameAr: string,
  nameEn: string,
  cat: BookletSubjectCategory,
  stage: BookletStageBand,
  p: string,
  s: string,
  a: string,
  tint: string,
  font: BookletDesignConfig['fontFamily'],
  frame: BookletPageFrameId,
  box: BookletBoxStyleId,
  qBox: BookletQuestionBoxStyleId,
  run: BookletRunningStyleId,
  toc: BookletTocStyleId,
  div: BookletDividerStyleId,
  coverId: string
];

const THEME_SEEDS: ThemeSeed[] = [
  ['thm_math_classic', 'الرياضيات الأكاديمية الرسمية', 'Academic Math Classic', 'math', 'secondary', '#0f296b', '#1d4ed8', '#0284c7', '#eff6ff', 'ibm_plex', 'classic_double', 'ribbon_header', 'q_classic_numbered', 'editorial_split', 'dotted_classic', 'split_geometry', 'cov_math_blueprint'],
  ['thm_math_proof', 'موسوعة البراهين والهندسة', 'Geometry Proof Edition', 'math', 'preparatory', '#064e3b', '#047857', '#d97706', '#ecfdf5', 'ibm_plex', 'modern_corners', 'bracket_frame', 'q_split_answer', 'minimal_hairline', 'editorial_numbered', 'numbered_giant', 'cov_math_emerald'],
  ['thm_math_uni', 'التحليل والجبر الجامعي', 'University Algebra Press', 'math', 'university', '#1e293b', '#334155', '#2563eb', '#f8fafc', 'amiri', 'academic_triple', 'academic_rule', 'q_minimal_clean', 'academic_serif', 'academic_roman', 'editorial_minimal', 'cov_math_pure'],
  ['thm_math_primary', 'حساب التأسيس المبسط', 'Primary Math Workbook', 'math', 'primary', '#0369a1', '#0284c7', '#f59e0b', '#f0f9ff', 'readex', 'rounded_soft', 'floating_tab', 'q_dotted_worksheet', 'modern_bar', 'chapter_cards', 'clean_half_tint', 'cov_math_primary'],

  ['thm_phy_lab', 'مختبر الفيزياء والدوائر', 'Physics Circuit Blueprint', 'physics', 'secondary', '#0f172a', '#1e3a8a', '#f59e0b', '#f8fafc', 'ibm_plex', 'blueprint_ticks', 'blueprint_grid', 'q_exam_badge', 'technical_spec', 'ruled_ledger', 'technical_blueprint', 'cov_phy_circuit'],
  ['thm_phy_optics', 'البصريات والموجات الحديثة', 'Optics & Waves Editorial', 'physics', 'secondary', '#0369a1', '#0284c7', '#f97316', '#f0f9ff', 'readex', 'editorial_top_bottom', 'modern_tinted', 'q_card_hairline', 'editorial_split', 'two_column_clean', 'full_accent_hero', 'cov_phy_optics'],
  ['thm_phy_uni', 'الفيزياء النظرية والميكانيكا', 'Theoretical Physics Press', 'physics', 'university', '#1f2937', '#374151', '#0ea5e9', '#f9fafb', 'ibm_plex', 'thin_hairline', 'academic_rule', 'q_minimal_clean', 'clean_folio', 'compact_syllabus', 'editorial_minimal', 'cov_phy_mechanics'],

  ['thm_chem_organic', 'الكيمياء العضوية والمختبر', 'Organic Chemistry Lab', 'chemistry', 'secondary', '#065f46', '#059669', '#0d9488', '#f0fdf4', 'ibm_plex', 'modern_corners', 'ribbon_header', 'q_classic_numbered', 'accent_block', 'dotted_classic', 'split_geometry', 'cov_chem_hex'],
  ['thm_chem_analytic', 'الكيمياء التحليلية والاتزان', 'Analytical Chemistry', 'chemistry', 'university', '#115e59', '#0d9488', '#d97706', '#f0fdfa', 'ibm_plex', 'classic_double', 'editorial_hairline', 'q_split_answer', 'editorial_split', 'ruled_ledger', 'technical_blueprint', 'cov_chem_acid'],
  ['thm_chem_review', 'مراجعة المعادلات السريعة', 'Quick Equations Review', 'chemistry', 'preparatory', '#047857', '#10b981', '#0f172a', '#ecfdf5', 'readex', 'minimal_offset', 'floating_tab', 'q_flash_drill', 'modern_bar', 'two_column_clean', 'clean_half_tint', 'cov_chem_minimal'],

  ['thm_bio_life', 'الأحياء وعلوم الحياة', 'Biology & Life Science', 'biology', 'secondary', '#14532d', '#15803d', '#0d9488', '#f7fee7', 'readex', 'thin_hairline', 'modern_tinted', 'q_card_hairline', 'editorial_split', 'chapter_cards', 'full_accent_hero', 'cov_bio_botany'],
  ['thm_bio_genetics', 'الوراثة والأحياء الجزيئية', 'Genetics Monograph', 'biology', 'university', '#166534', '#15803d', '#2563eb', '#f0fdf4', 'ibm_plex', 'editorial_top_bottom', 'academic_rule', 'q_classic_numbered', 'academic_serif', 'timeline_vertical', 'numbered_giant', 'cov_bio_dna'],
  ['thm_bio_geo', 'الجيولوجيا وعلوم الأرض', 'Earth Science Strata', 'biology', 'secondary', '#44403c', '#57534e', '#0d9488', '#fafaf9', 'ibm_plex', 'side_spine_bar', 'editorial_hairline', 'q_exam_badge', 'minimal_hairline', 'editorial_numbered', 'clean_half_tint', 'cov_bio_earth'],

  ['thm_ar_turath', 'اللغة العربية والتراث', 'Classic Arabic Heritage', 'arabic', 'secondary', '#7f1d1d', '#991b1b', '#b45309', '#fffbeb', 'amiri', 'islamic_arch', 'ornate_corner', 'q_classic_numbered', 'ornate_divider', 'dotted_classic', 'classic_ornate_band', 'cov_ar_heritage'],
  ['thm_ar_nahw', 'النحو والبلاغة المنظمة', 'Structured Grammar & Balagha', 'arabic', 'preparatory', '#1e293b', '#991b1b', '#ca8a04', '#f8fafc', 'ibm_plex', 'classic_double', 'ribbon_header', 'q_split_answer', 'classic_centered', 'ruled_ledger', 'ribbon_centered', 'cov_ar_modern'],
  ['thm_ar_adab', 'الأدب والنصوص والديوان', 'Literature & Anthology', 'arabic', 'university', '#3b2f2f', '#7c2d12', '#b45309', '#fdfbf7', 'amiri', 'editorial_top_bottom', 'minimal_underline', 'q_minimal_clean', 'academic_serif', 'academic_roman', 'editorial_minimal', 'cov_ar_callig'],

  ['thm_en_oxford', 'أوكسفورد للغة الإنجليزية', 'Oxford English Edition', 'english', 'secondary', '#0f172a', '#1e3a8a', '#be123c', '#f8fafc', 'readex', 'editorial_top_bottom', 'ribbon_header', 'q_card_hairline', 'editorial_split', 'bold_magazine', 'split_geometry', 'cov_en_oxford'],
  ['thm_en_ielts', 'اللغة الإنجليزية والآيلتس', 'IELTS Skills Mastery', 'english', 'adult_training', '#134e4a', '#0f766e', '#d97706', '#f0fdfa', 'ibm_plex', 'thin_hairline', 'modern_tinted', 'q_two_column_grid', 'accent_block', 'timeline_vertical', 'full_accent_hero', 'cov_en_cambridge'],
  ['thm_en_primary', 'تأسيس اللغة الإنجليزية', 'Primary English Guide', 'english', 'primary', '#1d4ed8', '#2563eb', '#f59e0b', '#eff6ff', 'readex', 'rounded_soft', 'floating_tab', 'q_dotted_worksheet', 'modern_bar', 'chapter_cards', 'clean_half_tint', 'cov_en_kids'],

  ['thm_lang_fr', 'اللغة الفرنسية والأدب', 'French Curriculum Style', 'languages', 'secondary', '#1e3a8a', '#334155', '#dc2626', '#f8fafc', 'readex', 'thin_hairline', 'solid_banner', 'q_classic_numbered', 'editorial_split', 'editorial_numbered', 'split_geometry', 'cov_lang_french'],
  ['thm_lang_de', 'اللغة الألمانية الحديثة', 'German Structured Pack', 'languages', 'secondary', '#18181b', '#3f3f46', '#d97706', '#fafafa', 'ibm_plex', 'modern_corners', 'bracket_frame', 'q_card_hairline', 'technical_spec', 'ruled_ledger', 'numbered_giant', 'cov_lang_german'],
  ['thm_lang_center', 'معاهد اللغات والترجمة', 'Translation & Polyglot', 'languages', 'adult_training', '#312e81', '#4338ca', '#14b8a6', '#eef2ff', 'ibm_plex', 'side_spine_bar', 'floating_tab', 'q_flash_drill', 'modern_bar', 'two_column_clean', 'clean_half_tint', 'cov_lang_poly'],

  ['thm_hum_hist', 'التاريخ والحضارات القديمة', 'History & Civilizations', 'humanities', 'secondary', '#78350f', '#92400e', '#b45309', '#fffbeb', 'amiri', 'royal_ornate', 'ornate_corner', 'q_classic_numbered', 'ornate_divider', 'dotted_classic', 'classic_ornate_band', 'cov_hum_history'],
  ['thm_hum_geo', 'الجغرافيا والأطلس التعليمي', 'Geography & Maps', 'humanities', 'preparatory', '#1e3a5f', '#0369a1', '#b45309', '#f0f9ff', 'readex', 'side_spine_bar', 'modern_tinted', 'q_exam_badge', 'editorial_split', 'chapter_cards', 'split_geometry', 'cov_hum_geo'],
  ['thm_hum_phil', 'الفلسفة والمنطق والاجتماع', 'Philosophy & Logic Press', 'humanities', 'secondary', '#27272a', '#52525b', '#0d9488', '#fafafa', 'amiri', 'editorial_top_bottom', 'minimal_underline', 'q_minimal_clean', 'academic_serif', 'compact_syllabus', 'editorial_minimal', 'cov_hum_civics'],

  ['thm_isl_azhar', 'الأزهري الرسمي الفاخر', 'Official Heritage Islamic', 'islamic', 'secondary', '#064e3b', '#065f46', '#b45309', '#f0fdf4', 'amiri', 'islamic_arch', 'ornate_corner', 'q_classic_numbered', 'ornate_divider', 'dotted_classic', 'classic_ornate_band', 'cov_isl_azhar'],
  ['thm_isl_fiqh', 'الفقه وأصول الدين الجامعي', 'Jurisprudence Scholarly', 'islamic', 'university', '#3f2e1f', '#713f12', '#a16207', '#fefce8', 'amiri', 'royal_ornate', 'classic_double', 'q_minimal_clean', 'classic_centered', 'academic_roman', 'ribbon_centered', 'cov_isl_fiqh'],

  ['thm_cs_dev', 'هندسة البرمجيات والحاسب', 'Software Engineering Lab', 'computer', 'university', '#0f172a', '#1e293b', '#059669', '#f8fafc', 'mono_tech', 'technical_grid', 'blueprint_grid', 'q_split_answer', 'technical_spec', 'ruled_ledger', 'technical_blueprint', 'cov_cs_terminal'],
  ['thm_cs_net', 'تكنولوجيا المعلومات والشبكات', 'IT & Networks Pack', 'computer', 'secondary', '#0f172a', '#0369a1', '#0ea5e9', '#f0f9ff', 'ibm_plex', 'modern_corners', 'ribbon_header', 'q_card_hairline', 'accent_block', 'timeline_vertical', 'full_accent_hero', 'cov_cs_systems'],

  ['thm_com_fin', 'المحاسبة والمالية المؤسسية', 'Accounting & Finance', 'commerce', 'university', '#0f172a', '#1e3a8a', '#059669', '#f8fafc', 'ibm_plex', 'academic_triple', 'academic_rule', 'q_classic_numbered', 'editorial_split', 'ruled_ledger', 'editorial_minimal', 'cov_com_finance'],
  ['thm_com_law', 'القانون والدراسات الإدارية', 'Law & Governance', 'commerce', 'university', '#18181b', '#27272a', '#b45309', '#fafafa', 'amiri', 'classic_double', 'classic_double', 'q_minimal_clean', 'academic_serif', 'academic_roman', 'classic_ornate_band', 'cov_com_law'],

  ['thm_tech_ind', 'التعليم الفني والهندسة الصناعية', 'Industrial & Technical CAD', 'technical', 'vocational', '#1e3a8a', '#0369a1', '#ea580c', '#f0f9ff', 'mono_tech', 'blueprint_ticks', 'blueprint_grid', 'q_exam_badge', 'technical_spec', 'ruled_ledger', 'technical_blueprint', 'cov_tech_cad'],
  ['thm_tech_auto', 'الورش والصيانة والتشغيل', 'Workshop Safety Manual', 'technical', 'vocational', '#1f2937', '#374151', '#d97706', '#fffbeb', 'ibm_plex', 'side_spine_bar', 'solid_banner', 'q_split_answer', 'accent_block', 'timeline_vertical', 'full_accent_hero', 'cov_tech_safety'],

  ['thm_med_clin', 'الطب الإكلينيكي والعلوم الصحية', 'Clinical Medical Press', 'medical', 'university', '#0f172a', '#0d9488', '#be123c', '#f0fdfa', 'ibm_plex', 'thin_hairline', 'ribbon_header', 'q_card_hairline', 'editorial_split', 'compact_syllabus', 'split_geometry', 'cov_med_clinical'],
  ['thm_med_pharm', 'الصيدلة وعلم الأدوية', 'Pharmacology Reference', 'medical', 'university', '#115e59', '#0f766e', '#0284c7', '#f0fdfa', 'ibm_plex', 'modern_corners', 'editorial_hairline', 'q_flash_drill', 'minimal_hairline', 'two_column_clean', 'clean_half_tint', 'cov_med_pharma'],

  ['thm_uni_monograph', 'المذكرة الجامعية الكلاسيكية', 'University Monograph', 'university', 'university', '#1e293b', '#334155', '#1d4ed8', '#f8fafc', 'ibm_plex', 'academic_triple', 'shadow_paper', 'q_minimal_clean', 'framed_pill_free', 'academic_roman', 'editorial_minimal', 'cov_uni_thesis'],

  // 12 Brand-New Flagship Editorial Themes (48 Total Themes)
  ['thm_isl_geometric_royal', 'الهندسة الإسلامية المذهّبة', 'Royal Islamic Geometric', 'islamic', 'secondary', '#064e3b', '#065f46', '#ca8a04', '#fcfdf8', 'amiri', 'islamic_geometric', 'ornate_corner', 'q_dual_ring_medallion', 'ornate_divider', 'dotted_classic', 'classic_ornate_band', 'cov_isl_tafsir'],
  ['thm_ar_diploma_gold', 'ديوان النخبة واللغة العربية', 'Arabic Diploma Engraved', 'arabic', 'secondary', '#451a03', '#78350f', '#b45309', '#fffdf5', 'amiri', 'diploma_engraved', 'classic_double', 'q_folded_corner_tag', 'academic_serif', 'academic_roman', 'classic_ornate_band', 'cov_ar_balagha_gold'],
  ['thm_math_stapled_drill', 'موسوعة التمارين والمسائل المثبّتة', 'Stapled Practice Workbook', 'math', 'secondary', '#0f296b', '#1d4ed8', '#ea580c', '#f8fafc', 'ibm_plex', 'spiral_margin', 'ribbon_header', 'q_stapled_card', 'editorial_split', 'chapter_cards', 'numbered_giant', 'cov_math_calculus_pro'],
  ['thm_phy_blueprint_coords', 'الفيزياء الهندسية بإحداثيات CAD', 'Blueprint Coordinates Physics', 'physics', 'secondary', '#0f172a', '#0284c7', '#f59e0b', '#f0f9ff', 'mono_tech', 'blueprint_coordinates', 'blueprint_grid', 'q_hex_badge', 'technical_spec', 'ruled_ledger', 'technical_blueprint', 'cov_phy_statics'],
  ['thm_en_magazine_pro', 'مجلة اللغة الإنجليزية العالمية', 'Global English Magazine', 'english', 'secondary', '#1e3a8a', '#1d4ed8', '#be123c', '#f8fafc', 'readex', 'ribbon_spine', 'modern_tinted', 'q_textbook_callout', 'editorial_split', 'bold_magazine', 'split_geometry', 'cov_en_cambridge_classic'],
  ['thm_bio_botanical_press', 'موسوعة علوم الحياة النباتية', 'Botanical Science Press', 'biology', 'secondary', '#14532d', '#15803d', '#0d9488', '#f7fee7', 'readex', 'botanical_corners', 'floating_tab', 'q_floating_ribbon_num', 'modern_bar', 'timeline_vertical', 'clean_half_tint', 'cov_bio_ecology'],
  ['thm_cs_ticket_lab', 'مختبر البرمجة والتحديات الرقمية', 'Tech Challenge Ticket Lab', 'computer', 'vocational', '#0f172a', '#334155', '#0ea5e9', '#f8fafc', 'mono_tech', 'blueprint_coordinates', 'blueprint_grid', 'q_ticket_stub', 'technical_spec', 'compact_syllabus', 'technical_blueprint', 'cov_cs_web_modern'],
  ['thm_hum_vintage_book', 'الكتاب التاريخي والأدبي العريق', 'Vintage Bookplate Chronicle', 'humanities', 'university', '#3b2f2f', '#78350f', '#ca8a04', '#fdfbf7', 'amiri', 'vintage_bookplate', 'academic_rule', 'q_vertical_spine_num', 'academic_serif', 'editorial_numbered', 'editorial_minimal', 'cov_hum_atlas'],
  ['thm_med_medallion_atlas', 'الأطلس الطبي والسريري المتكامل', 'Clinical Medallion Atlas', 'medical', 'university', '#0c4a6e', '#0d9488', '#be123c', '#f0fdfa', 'ibm_plex', 'corner_medallions', 'shadow_paper', 'q_stamp_framed', 'editorial_split', 'two_column_clean', 'full_accent_hero', 'cov_med_atlas'],
  ['thm_kids_spiral_fun', 'دفتر السلك التفاعلي للناشئين', 'Interactive Spiral Kids', 'primary_kids', 'primary', '#0284c7', '#7c3aed', '#f59e0b', '#f0f9ff', 'readex', 'spiral_margin', 'floating_tab', 'q_spiral_margin', 'modern_bar', 'chapter_cards', 'clean_half_tint', 'cov_kids_stem'],
  ['thm_tech_mech_auto', 'دليل الهندسة الصناعية والسيارات', 'Industrial Tech Manual', 'technical', 'vocational', '#18181b', '#27272a', '#ef4444', '#fafafa', 'mono_tech', 'ribbon_spine', 'solid_banner', 'q_hex_badge', 'technical_spec', 'ruled_ledger', 'technical_blueprint', 'cov_tech_automotive'],
  ['thm_com_executive_stamp', 'موسوعة المحاسبة والقانون التنفيذية', 'Executive Stamp & Ledger', 'commerce', 'university', '#172554', '#1e40af', '#059669', '#f8fafc', 'ibm_plex', 'corner_medallions', 'classic_double', 'q_stamp_framed', 'framed_pill_free', 'ruled_ledger', 'ribbon_centered', 'cov_com_banking'],

  // 8 Brand-New Flagship Master-Teacher Themes (56 Total Themes)
  ['thm_master_arabic_crown', 'إصدار القمة الذهبي — اللغة العربية', 'Master Arabic Gold Crown', 'arabic', 'secondary', '#1c3a2b', '#065f46', '#c9a227', '#fbf8ee', 'amiri', 'grand_calligraphy_border', 'ornate_corner', 'q_master_gold_ribbon', 'crest_centered_rule', 'academic_roman', 'classic_ornate_band', 'cov_m_ar_grand_arabesque'],
  ['thm_master_math_oxford', 'موسوعة الرياضيات والهندسة الكبرى', 'Master Math Oxford Folio', 'math', 'secondary', '#0b1e3f', '#1d4ed8', '#d4a017', '#faf8f2', 'ibm_plex', 'oxford_folio_frame', 'classic_double', 'q_luxury_double_crest', 'master_gradient_band', 'chapter_cards', 'numbered_giant', 'cov_m_math_golden'],
  ['thm_master_phy_modern', 'سلسلة العباقرة في الفيزياء الحديثة', 'Master Physics Rail Edition', 'physics', 'secondary', '#0b1224', '#0284c7', '#e11d48', '#f8fafc', 'ibm_plex', 'master_revision_rail', 'ribbon_header', 'q_blueprint_spec_box', 'dual_ribbon_folio', 'ruled_ledger', 'technical_blueprint', 'cov_m_phy_mechanics'],
  ['thm_master_chem_sci', 'المرجع العلمي المتقدم للكيمياء', 'Scientific Chem Double Rule', 'chemistry', 'secondary', '#064e3b', '#0f766e', '#d97706', '#f3faf7', 'ibm_plex', 'scientific_double_rule', 'floating_tab', 'q_exam_bubble_row', 'dual_ribbon_folio', 'compact_syllabus', 'split_geometry', 'cov_m_chem_lab_royal'],
  ['thm_master_en_magazine', 'مجلة الإنجليزية العالمية المتقدمة', 'Global English Magazine Edge', 'english', 'secondary', '#172554', '#1e40af', '#be123c', '#faf9f5', 'readex', 'editorial_magazine_edge', 'modern_tinted', 'q_editorial_drop_index', 'magazine_masthead_bar', 'bold_magazine', 'split_geometry', 'cov_m_en_cambridge_mag'],
  ['thm_master_arts_deco', 'موسوعة الفنون والثقافة العالمية', 'Arts & Culture Art Deco', 'arts_culture', 'general', '#2e1065', '#be123c', '#f59e0b', '#fdfaf6', 'amiri', 'art_deco_corners', 'shadow_paper', 'q_editorial_drop_index', 'magazine_masthead_bar', 'bold_magazine', 'editorial_minimal', 'cov_m_art_fine_gallery'],
  ['thm_master_law_crest', 'أكاديمية القانون والفلسفة والمنطق', 'Law & Philosophy Crest', 'law_philosophy', 'university', '#0f1c30', '#1e3a5f', '#c9a227', '#f9f8f4', 'amiri', 'oxford_folio_frame', 'academic_rule', 'q_split_side_marks', 'crest_centered_rule', 'academic_roman', 'classic_ornate_band', 'cov_m_law_scales_navy'],
  ['thm_master_general_guide', 'الكتاب المرجعي للمواد العامة والتثقيف', 'General Studies Reference', 'general_studies', 'general', '#0f2942', '#0d9488', '#d97706', '#f8fafc', 'readex', 'master_revision_rail', 'editorial_hairline', 'q_split_side_marks', 'master_gradient_band', 'two_column_clean', 'clean_half_tint', 'cov_m_gen_encyclopedia'],

  // 12 Brand-New Bespoke Themes Showcasing Ornate SVG Frames (68 Total Themes!)
  ['thm_imp_arabesque_emerald', 'الأرابيسك الإمبراطوري — زمردي ومذهّب', 'Imperial Arabesque Emerald', 'islamic', 'general', '#134e4a', '#0f766e', '#ca8a04', '#fdfcf6', 'amiri', 'imperial_arabesque', 'ornate_corner', 'q_master_gold_ribbon', 'crest_centered_rule', 'dotted_classic', 'classic_ornate_band', 'cov_l_arabesque_ivory'],
  ['thm_imp_arabesque_royal', 'ديوان الأدب — الأرابيسك الملكي الكحلي', 'Imperial Arabesque Navy', 'arabic', 'secondary', '#0f2942', '#1d4e89', '#c9a227', '#fbfaf5', 'amiri', 'imperial_arabesque', 'classic_double', 'q_luxury_double_crest', 'crest_centered_rule', 'academic_roman', 'classic_ornate_band', 'cov_m_ar_grand_arabesque'],
  ['thm_laurel_honors_navy', 'إكليل الغار الأكاديمي — طبعة الشرف', 'Laurel Crest Honors', 'university', 'university', '#1e293b', '#334155', '#b45309', '#faf9f5', 'amiri', 'laurel_academic_frame', 'academic_rule', 'q_stamp_framed', 'academic_serif', 'editorial_numbered', 'editorial_minimal', 'cov_l_laurel_academy'],
  ['thm_laurel_law_burgundy', 'موسوعة الحقوق والفلسفة — غار عنابي', 'Laurel Burgundy Folio', 'law_philosophy', 'university', '#4a0e1f', '#7f1d1d', '#d4a017', '#fcf9f5', 'amiri', 'laurel_academic_frame', 'classic_double', 'q_folded_corner_tag', 'crest_centered_rule', 'academic_roman', 'classic_ornate_band', 'cov_m_law_ethics_burgundy'],
  ['thm_mosaic_civilizations', 'أطلس الحضارات — إطار الفسيفساء', 'Mosaic Civilizations Atlas', 'humanities', 'secondary', '#1e3a5f', '#0f766e', '#d97706', '#f8fafc', 'readex', 'mosaic_border_band', 'floating_tab', 'q_editorial_drop_index', 'dual_ribbon_folio', 'timeline_vertical', 'split_geometry', 'cov_l_mosaic_heritage'],
  ['thm_mosaic_arts_gallery', 'غاليري الفنون والثقافة — فسيفساء فاخرة', 'Mosaic Fine Arts Press', 'arts_culture', 'general', '#312e81', '#be123c', '#f59e0b', '#fdfaf6', 'readex', 'mosaic_border_band', 'shadow_paper', 'q_floating_ribbon_num', 'magazine_masthead_bar', 'bold_magazine', 'full_accent_hero', 'cov_m_art_fine_gallery'],
  ['thm_studio_math_blue', 'استوديو الكتاب الحديث — رياضيات', 'Textbook Studio Math', 'math', 'secondary', '#1d4ed8', '#0284c7', '#14b8a6', '#f8fbff', 'readex', 'textbook_studio_frame', 'ribbon_header', 'q_blueprint_spec_box', 'master_gradient_band', 'chapter_cards', 'numbered_giant', 'cov_l_textbook_studio'],
  ['thm_studio_phy_quantum', 'استوديو الفيزياء الكمية والحديثة', 'Textbook Studio Quantum', 'physics', 'university', '#1e1b4b', '#312e81', '#0284c7', '#f5f7ff', 'mono_tech', 'textbook_studio_frame', 'blueprint_grid', 'q_hex_badge', 'technical_spec', 'ruled_ledger', 'technical_blueprint', 'cov_l_quantum_indigo'],
  ['thm_studio_bio_teal', 'أطلس الأحياء الخلوية — استوديو تركوازي', 'Cellular Biology Studio', 'biology', 'secondary', '#0f3d3e', '#0d9488', '#ca8a04', '#f2fbfa', 'ibm_plex', 'textbook_studio_frame', 'modern_tinted', 'q_textbook_callout', 'dual_ribbon_folio', 'two_column_clean', 'clean_half_tint', 'cov_l_bio_atlas_teal'],
  ['thm_studio_en_ivory', 'كامبريدج العاجي — لغة إنجليزية', 'Cambridge Ivory Laurel', 'english', 'secondary', '#172554', '#1e40af', '#ca8a04', '#fdfcf8', 'ibm_plex', 'laurel_academic_frame', 'editorial_hairline', 'q_editorial_drop_index', 'magazine_masthead_bar', 'bold_magazine', 'split_geometry', 'cov_l_en_ivory_press'],
  ['thm_mosaic_kids_play', 'عالم الأنشطة والإبداع — ناشئين', 'Creative Mosaic Kids', 'primary_kids', 'primary', '#0369a1', '#0d9488', '#f59e0b', '#f0f9ff', 'readex', 'mosaic_border_band', 'floating_tab', 'q_floating_ribbon_num', 'modern_bar', 'chapter_cards', 'clean_half_tint', 'cov_l_kids_pastel_star'],
  ['thm_arabesque_chem_gold', 'أسرار الكيمياء — زخرفة أرابيسك معاصرة', 'Modern Arabesque Chem', 'chemistry', 'secondary', '#064e3b', '#047857', '#d97706', '#f4fbf7', 'ibm_plex', 'imperial_arabesque', 'floating_tab', 'q_dual_ring_medallion', 'dual_ribbon_folio', 'compact_syllabus', 'split_geometry', 'cov_m_chem_lab_royal'],
];

export const BOOKLET_THEMES: BookletThemePreset[] = THEME_SEEDS.map(
  ([
    id,
    nameAr,
    nameEn,
    category,
    stage,
    primaryColor,
    secondaryColor,
    accentColor,
    tintBg,
    fontFamily,
    frameId,
    boxStyleId,
    questionBoxStyleId,
    runningStyleId,
    tocStyleId,
    dividerStyleId,
    defaultCoverId,
  ]) => ({
    id,
    nameAr,
    nameEn,
    category,
    stage,
    primaryColor,
    secondaryColor,
    accentColor,
    tintBg,
    fontFamily,
    frameId,
    boxStyleId,
    questionBoxStyleId,
    runningStyleId,
    tocStyleId,
    dividerStyleId,
    defaultCoverId,
  })
);

export function buildDefaultBookletLibrarySettings(
  lang: 'ar' | 'en' = 'ar',
  teacherName = ''
): BookletLibrarySettings {
  return {
    defaultFormat: 'a4_portrait',
    defaultBindingMode: 'spiral',
    defaultThemeId: lang === 'ar' ? 'thm_math_classic' : 'thm_en_oxford',
    defaultWatermarkText: teacherName || (lang === 'ar' ? 'نسخة تعليمية محفوظة' : 'Protected Course Edition'),
    defaultAuthorName: teacherName,
    defaultContactLine: '',
    defaultShowToc: true,
    defaultShowAnswerAppendix: true,
  };
}

export function generateBookletSerial(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'BK-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function createEmptyBlock(type: BookletBlockType, lang: 'ar' | 'en' = 'ar'): BookletBlock {
  const meta = BOOKLET_BLOCK_META[type];
  const id = `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const isAr = lang === 'ar';

  const base: BookletBlock = {
    id,
    type,
    badgeText: isAr ? meta.defaultBadgeAr : meta.defaultBadgeEn,
    bodyHtml: '',
  };

  switch (type) {
    case 'heading':
      return { ...base, title: isAr ? 'أولاً: الفكرة الأساسية للدرس' : '1. Core Concept', bodyHtml: '' };
    case 'text':
      return {
        ...base,
        bodyHtml: isAr
          ? '<p>اكتب هنا شرحاً مفصلاً ومنسقاً للدرس، مع إمكانية إضافة المعادلات والجداول والألوان والتأكيد على النقاط الجوهرية.</p>'
          : '<p>Write a clear, structured explanation here. Format equations, tables, colors, and highlights seamlessly.</p>',
      };
    case 'definition':
      return {
        ...base,
        title: isAr ? 'مفهوم جديد' : 'Key Term',
        bodyHtml: isAr ? '<p>نص التعريف العلمي الدقيق والمعتمد في المنهج.</p>' : '<p>Precise formal definition aligned with the syllabus.</p>',
      };
    case 'law_formula':
      return {
        ...base,
        title: isAr ? 'القانون العام' : 'Fundamental Law',
        formulaLatex: 'F = m \\cdot a',
        bodyHtml: isAr ? '<p>حيث ترمز الرموز إلى الكميات الفيزيائية بالوحدات الدولية القياسية.</p>' : '<p>Where each variable uses standard SI units.</p>',
      };
    case 'tip_note':
      return {
        ...base,
        title: isAr ? 'فكرة سريعة للحل' : 'Exam Shortcut',
        bodyHtml: isAr ? '<p>ابدأ دائماً بتحديد المعطيات والمطلوب قبل التعويض المباشر في القانون.</p>' : '<p>Always list known values and units before substituting into formulas.</p>',
      };
    case 'warning':
      return {
        ...base,
        title: isAr ? 'تجنب هذا الخطأ الشائع' : 'Common Mistake to Avoid',
        bodyHtml: isAr ? '<p>انتبه لتحويل الوحدات قبل إجراء العمليات الحسابية.</p>' : '<p>Double-check unit conversions before computing final answers.</p>',
      };
    case 'worked_example':
      return {
        ...base,
        title: isAr ? 'مثال (1)' : 'Example 1',
        bodyHtml: isAr ? '<p>اكتب نص المسألة أو السؤال النموذجي هنا.</p>' : '<p>State the worked problem prompt clearly here.</p>',
        solutionHtml: isAr ? '<p><strong>الحل:</strong> الخطوة 1 ... الخطوة 2 ... الناتج النهائي.</p>' : '<p><strong>Solution:</strong> Step 1 ... Step 2 ... Final result.</p>',
      };
    case 'quick_exercise':
      return {
        ...base,
        title: isAr ? 'جرّب بنفسك' : 'Your Turn',
        bodyHtml: isAr ? '<p>طبّق نفس الفكرة السابقة لحل التدريب التالي.</p>' : '<p>Apply the same method to solve the exercise below.</p>',
        writingLines: 3,
      };
    case 'summary':
      return {
        ...base,
        title: isAr ? 'أهم ما يجب تذكره' : 'Key Takeaways',
        bodyHtml: isAr
          ? '<ul><li>النقطة الأولى الأساسية.</li><li>النقطة الثانية للربط والتطبيق.</li><li>النقطة الثالثة للمراجعة النهائية.</li></ul>'
          : '<ul><li>First essential takeaway.</li><li>Second core connection.</li><li>Third exam-ready fact.</li></ul>',
      };
    case 'comparison_table':
      return {
        ...base,
        title: isAr ? 'مقارنة منظمة' : 'Structured Comparison',
        tableHeaders: isAr ? ['وجه المقارنة', 'النوع الأول', 'النوع الثاني'] : ['Criterion', 'Type A', 'Type B'],
        tableRows: [
          { cells: isAr ? ['التعريف', '—', '—'] : ['Definition', '—', '—'] },
          { cells: isAr ? ['الاستخدام', '—', '—'] : ['Use Case', '—', '—'] },
        ],
      };
    case 'mind_steps':
      return {
        ...base,
        title: isAr ? 'خطوات العمل المتسلسلة' : 'Step-by-Step Flow',
        steps: [
          { title: isAr ? '1. قراءة المعطيات' : '1. Identify Inputs', detail: isAr ? 'استخراج القيم والرموز' : 'Extract given values' },
          { title: isAr ? '2. اختيار القاعدة' : '2. Select Rule', detail: isAr ? 'ربط المطلوب بالقانون المناسب' : 'Match the proper theorem' },
          { title: isAr ? '3. التحقق النهائي' : '3. Verify Output', detail: isAr ? 'مراجعة الوحدة والإشارة' : 'Check units & signs' },
        ],
      };
    case 'vocabulary_table':
      return {
        ...base,
        title: isAr ? 'المفردات والتعبيرات الأساسية' : 'Core Vocabulary',
        vocabRows: [
          { term: 'Hypothesis', pronunciation: '/haɪˈpɒθəsɪs/', meaning: isAr ? 'فرضية علمية' : 'Scientific guess', example: 'Test the hypothesis in the lab.' },
          { term: 'Equation', pronunciation: '/ɪˈkweɪʒən/', meaning: isAr ? 'معادلة' : 'Balanced statement', example: 'Solve the linear equation.' },
        ],
      };
    case 'code_lab':
      return {
        ...base,
        title: isAr ? 'تطبيق برمجي / عملي' : 'Code & Lab Walkthrough',
        codeLanguage: 'python',
        codeSnippet: 'def calculate_average(values):\n    return sum(values) / len(values)\n\nprint(calculate_average([18, 20, 16]))',
        codeOutput: '18.0',
        bodyHtml: isAr ? '<p>اشرح فكرة الكود أو خطوات التجربة العملية للمتعلم.</p>' : '<p>Explain how the code or workshop procedure works.</p>',
      };
    case 'quote_verse':
      return {
        ...base,
        title: isAr ? 'شاهد ونص مختار' : 'Selected Citation',
        bodyHtml: isAr ? '<p>«اطلبوا العلم من المهد إلى اللحد»</p>' : '<p>“Education is the most powerful weapon which you can use to change the world.”</p>',
        attribution: isAr ? 'حكمة تعليمية' : 'Nelson Mandela',
      };
    case 'question_item':
      return {
        ...base,
        title: isAr ? 'سؤال تدريبي' : 'Practice Question',
        questionMarks: 2,
        questionTypeLabel: isAr ? 'سؤال تطبيقي' : 'Applied Item',
        bodyHtml: isAr ? '<p>اكتب نص السؤال هنا أو اسحبه مباشرة من بنك الأسئلة.</p>' : '<p>Write your question or import it from your Question Bank.</p>',
        writingLines: 3,
        solutionHtml: isAr ? '<p>الإجابة النموذجية.</p>' : '<p>Model answer.</p>',
      };
    case 'student_notes':
      return {
        ...base,
        title: isAr ? 'مساحة ملاحظات الطالب' : 'Student Notes & Sketch Space',
        writingLines: 6,
        drawingBoxHeightMm: 0,
      };
    case 'image_figure':
      return {
        ...base,
        title: isAr ? 'شكل توضيحي' : 'Figure',
        imageCaption: isAr ? 'وصف الشكل التوضيحي ومصدره' : 'Figure caption & reference',
        imageScalePct: 80,
      };
    case 'diagram_scene':
      return {
        ...base,
        title: isAr ? 'مخطط علمي من المكتبة' : 'Vector Diagram Figure',
        imageCaption: isAr ? 'شكل هندسي / فيزيائي / كيميائي / جبري بدقة الطباعة' : 'Print-resolution vector figure',
      };
    case 'flashcard_grid':
      return {
        ...base,
        title: isAr ? 'بطاقات استذكار سريعة للمراجعة' : 'Quick Revision Flashcards',
        flashcards: [
          { front: isAr ? 'المفهوم الأول' : 'Key Term 1', back: isAr ? 'التعريف المختصر أو القانون' : 'Concise definition or rule' },
          { front: isAr ? 'المفهوم الثاني' : 'Key Term 2', back: isAr ? 'الشرح أو المثال السريع' : 'Short explanation or example' },
          { front: isAr ? 'المفهوم الثالث' : 'Key Term 3', back: isAr ? 'النتيجة أو الاستخدام' : 'Outcome or usage note' },
          { front: isAr ? 'المفهوم الرابع' : 'Key Term 4', back: isAr ? 'ملاحظة للحفظ السريع' : 'Memory anchor' },
        ],
      };
    case 'grammar_rule':
      return {
        ...base,
        title: isAr ? 'قاعدة لغوية أساسية' : 'Core Grammar Rule',
        grammarPattern: isAr ? 'Subject + had + Past Participle (V3)' : 'Subject + had + Past Participle (V3)',
        bodyHtml: isAr
          ? '<p>يُستخدم للتعبير عن حدث تم قبل حدث آخر في الماضي.</p><ul><li>She <b>had finished</b> her homework before dinner.</li></ul>'
          : '<p>Used for an action completed before another past action.</p><ul><li>She <b>had finished</b> her homework before dinner.</li></ul>',
      };
    case 'checklist_goals':
      return {
        ...base,
        title: isAr ? 'قائمة المراجعة الذاتية بعد الدرس' : 'Student Mastery Checklist',
        checklistItems: isAr
          ? ['أستطيع تعريف المصطلحات الأساسية للدرس.', 'حللت جميع الأمثلة المحلولة بنفسي.', 'أتممت التدريب السريع دون أخطاء.']
          : ['I can define all key lesson terms.', 'I worked through every solved example.', 'I completed the practice check accurately.'],
      };
    case 'chapter_divider':
      return {
        ...base,
        title: isAr ? 'الجزء الثاني: التطبيقات والتدريبات' : 'Part II: Practice & Applications',
        bodyHtml: isAr ? '<p>مجموعة مختارة من الأسئلة والتطبيقات المتدرجة.</p>' : '<p>A curated set of progressive exercises and reviews.</p>',
      };
    case 'bilingual_glossary':
      return {
        ...base,
        title: isAr ? 'قاموس المصطلحات ثنائي اللغة' : 'Bilingual Key Glossary',
        vocabRows: [
          { term: 'Acceleration', meaning: isAr ? 'التسارع / العجلة' : 'التسارع', example: 'a = Δv / Δt' },
          { term: 'Momentum', meaning: isAr ? 'كمية الحركة (الزخم)' : 'كمية الحركة', example: 'p = m × v' },
        ],
      };
    case 'formula_sheet':
      return {
        ...base,
        title: isAr ? 'ورقة القوانين السريعة' : 'Quick Formula Reference',
        formulaItems: [
          { label: isAr ? 'السرعة المتوسطة' : 'Average Velocity', latex: 'v = \\frac{d}{t}', note: isAr ? 'وحدة القياس: m/s' : 'Unit: m/s' },
          { label: isAr ? 'قانون نيوتن الثاني' : 'Newton’s 2nd Law', latex: 'F = m \\cdot a', note: isAr ? 'وحدة القياس: N' : 'Unit: N' },
        ],
      };
    case 'full_page_image':
      return {
        ...base,
        title: isAr ? 'لوحة مصوّرة كاملة الصفحة' : 'Full-Page Illustrated Sheet',
        imageCaption: isAr ? 'يمكنك رفع غلاف داخلي أو خريطة ذهنية أو مخطط كامل الصفحة بدقة الطباعة.' : 'Upload a full-page mind map, chart, or visual sheet.',
        fullPageFit: 'contain',
        hideHeaderFooterOnPage: true,
        startNewPageBefore: true,
      };
    case 'magazine_article':
      return {
        ...base,
        title: isAr ? 'شرح تحريري مصوّر (التفاف النص حول الصورة)' : 'Editorial Illustrated Article',
        bodyHtml: isAr
          ? '<p>اكتب هنا شرحاً طويلاً ومعمقاً يلتف بسلاسة حول الصورة أو الرسم العلمي بجانبه تماماً مثل الكتب والمجلات العالمية. يمكنك التحكم في موضع الصورة (يمين / يسار / أعلى / أسفل / تقسيم متوازن) وحجمها ونوع الحرف الافتتاحي الكبير.</p><p>أضف فقرات إضافية أو قوائم نقطية وستنساب بسلاسة تحت الصورة عند امتلاء المساحة الجانبية.</p>'
          : '<p>Write an extended editorial explanation that wraps smoothly around the paired image or diagram—just like published textbooks and magazines. Switch layout between wrap right, wrap left, top, bottom, split 50/50, or magazine card.</p><p>Additional paragraphs flow naturally beneath the image once the wrap height is cleared.</p>',
        imageTextLayout: isAr ? 'wrap_left' : 'wrap_right',
        imageScalePct: 40,
        dropCap: true,
        imageCaption: isAr ? 'شكل توضيحي مرفق بالشرح' : 'Paired editorial illustration',
      };
    case 'solved_qa_pair':
      return {
        ...base,
        title: isAr ? 'سؤال وجواب نموذجي للمراجعة السريعة' : 'Model Q&A Review Card',
        qaQuestionHtml: isAr
          ? '<p>اشرح بإيجاز السبب العلمي أو الفكرة الجوهرية في هذا الجزء من المنهج؟</p>'
          : '<p>Briefly explain the key principle or cause behind this topic?</p>',
        qaAnswerHtml: isAr
          ? '<p>الإجابة النموذجية المرتّبة بنقاط واضحة تساعد الطالب على الفهم والحفظ السريع ليلة الامتحان.</p>'
          : '<p>A concise, structured model answer formatted for rapid exam revision.</p>',
        questionMarks: 2,
      };
    case 'unit_cover_card':
      return {
        ...base,
        badgeText: isAr ? 'الوحدة الأولى' : 'Unit 01',
        title: isAr ? 'مقدمة الوحدة وأهداف التعلم' : 'Unit Overview & Learning Goals',
        bodyHtml: isAr
          ? '<p>يتناول هذا القسم أهم المفاهيم والتطبيقات العملية والمهارات المطلوبة لإتقان الوحدة بالكامل.</p>'
          : '<p>This section introduces the core concepts, visual models, and mastery goals for the entire unit.</p>',
        checklistItems: isAr
          ? ['استيعاب المفاهيم الأساسية', 'تطبيق القوانين والأمثلة', 'اجتياز أسئلة التقييم']
          : ['Master core concepts', 'Apply worked examples', 'Pass unit checkpoints'],
      };
    case 'blank_page':
      return {
        ...base,
        title: isAr ? 'مسودة / صفحة كتابة مخصصة' : 'Custom / Draft / Notes Sheet',
        bodyHtml: '',
        pageSurface: 'lined',
        lineSpacingMm: 8,
        repeatCount: 1,
        fullPageFit: 'contain',
        hideHeaderFooterOnPage: false,
      };
    case 'poetry_verses':
      return {
        ...base,
        title: isAr ? 'مختارات شعرية وشرح المفردات' : 'Classical Verse Analysis',
        attribution: isAr ? 'الشاعر / القصيدة' : 'Poet / Anthology',
        poetryLines: isAr
          ? [
              { right: 'قِف للمعلِّمِ وَفِّهِ التَّبجيلا', left: 'كادَ المعلِّمُ أنْ يكونَ رسولا', note: 'أمر للتعظيم والتوقير' },
              { right: 'أعَلِمتَ أشرفَ أو أجلَّ من الذي', left: 'يبني ويُنشئُ أنفُساً وعقولا', note: 'استفهام غرضه التقرير' },
            ]
          : [
              { right: 'Two roads diverged in a yellow wood,', left: 'And sorry I could not travel both', note: 'Symbol of life choices' },
              { right: 'And be one traveler, long I stood', left: 'And looked down one as far as I could', note: 'Reflective pause & tone' },
            ],
      };
    case 'dialogue_bubbles':
      return {
        ...base,
        title: isAr ? 'محادثة تطبيقية في الموقف' : 'Practical Conversation',
        dialogueLines: isAr
          ? [
              { speaker: 'سارة', text: 'Hello! How do you prepare for the science exam?', translation: 'مرحباً! كيف تستعدين لامتحان العلوم؟', side: 'start' },
              { speaker: 'عمر', text: 'I review the summaries first, then solve three drills.', translation: 'أراجع الخلاصة أولاً ثم أحل ثلاثة تدريبات.', side: 'end' },
            ]
          : [
              { speaker: 'Maya', text: 'Could you explain how photosynthesis stores energy?', translation: 'Optional native hint', side: 'start' },
              { speaker: 'Adam', text: 'Sure! Sunlight converts water and CO2 into glucose.', translation: 'Key science takeaway', side: 'end' },
            ],
      };
    case 'timeline_flow':
      return {
        ...base,
        title: isAr ? 'التسلسل الزمني للأحداث الرئيسية' : 'Key Chronological Milestones',
        timelineEvents: isAr
          ? [
              { date: 'المرحلة 1', title: 'البداية والتمهيد', detail: 'تأسيس المفهوم الأول وظهور الأسباب الرئيسية.' },
              { date: 'المرحلة 2', title: 'نقطة التحول', detail: 'أهم حدث أو اكتشاف غيّر مسار الموضوع.' },
              { date: 'المرحلة 3', title: 'النتيجة والاستنتاج', detail: 'تثبيت الأثر النهائي وتطبيقاته الحالية.' },
            ]
          : [
              { date: 'Phase 1', title: 'Origin & Context', detail: 'Initial conditions and foundational drivers.' },
              { date: 'Phase 2', title: 'Turning Point', detail: 'Primary breakthrough or decisive event.' },
              { date: 'Phase 3', title: 'Modern Impact', detail: 'Lasting outcomes and exam takeaways.' },
            ],
      };
    case 'math_steps':
      return {
        ...base,
        title: isAr ? 'حل متدرج بالخطوات والمبررات' : 'Aligned Step-by-Step Proof',
        mathStepRows: isAr
          ? [
              { expr: '2x + 6 = 14', reason: 'المعادلة المعطاة' },
              { expr: '2x = 14 - 6 = 8', reason: 'بطرح 6 من الطرفين' },
              { expr: 'x = 4', reason: 'بالقسمة على 2' },
            ]
          : [
              { expr: '2x + 6 = 14', reason: 'Given equation' },
              { expr: '2x = 14 - 6 = 8', reason: 'Subtract 6 from both sides' },
              { expr: 'x = 4', reason: 'Divide both sides by 2' },
            ],
      };
    case 'handwriting_trace':
      return {
        ...base,
        title: isAr ? 'ورقة تأسيس وتتبع خط اليد' : 'Handwriting & Letter Tracing',
        traceItems: isAr
          ? [
              { text: 'العِلمُ نورٌ', phonetic: 'Al-‘ilmu nūrun', repeats: 3 },
              { text: 'Knowledge', phonetic: '/ˈnɒl.ɪdʒ/', repeats: 3 },
            ]
          : [
              { text: 'Aa  Bb  Cc', phonetic: 'Upper & lower case', repeats: 3 },
              { text: 'Science', phonetic: '/ˈsaɪ.əns/', repeats: 3 },
            ],
      };
    case 'qr_media_card':
      return {
        ...base,
        title: isAr ? 'شاهد أو استمع لشرح هذا الدرس' : 'Scan for Video / Audio Walkthrough',
        qrKind: 'video',
        qrLabel: isAr ? 'امسح الرمز بكاميرا الهاتف لفتح الشرح التفاعلي المرفق بالدرس' : 'Point your phone camera here to open the paired lesson resource.',
        qrUrl: 'https://example.com/lesson',
      };
    case 'labeled_diagram':
      return {
        ...base,
        title: isAr ? 'مخطط تشريحي / توضيحي مرقّم' : 'Annotated Diagram with Pins',
        imageCaption: isAr ? 'ارفع صورة من خصائص العنصر ثم انقر عليها لإضافة دبابيس الشرح المرقّمة' : 'Upload an image in the inspector, then click to place numbered callout pins.',
        pins: isAr
          ? [
              { num: 1, xPct: 30, yPct: 35, label: 'الجزء الأول', detail: 'وصف وظيفته أو خصائصه باختصار.' },
              { num: 2, xPct: 68, yPct: 60, label: 'الجزء الثاني', detail: 'ملاحظة مهمة أو موضع سؤال امتحاني.' },
            ]
          : [
              { num: 1, xPct: 30, yPct: 35, label: 'Component A', detail: 'Brief function or exam property.' },
              { num: 2, xPct: 68, yPct: 60, label: 'Component B', detail: 'Key interaction note.' },
            ],
      };
    default:
      return base;
  }
}

export function buildConfigFromTheme(
  theme: BookletThemePreset,
  overrides?: Partial<BookletDesignConfig>,
  opts?: { teacherName?: string; institution?: string; lang?: 'ar' | 'en'; title?: string }
): BookletDesignConfig {
  const lang = opts?.lang || 'ar';
  const format: BookletFormat = overrides?.format || 'a4_portrait';
  const spec = BOOKLET_FORMAT_SPECS[format];
  return {
    format,
    bindingMode: 'spiral',
    language: lang,
    themeId: theme.id,
    primaryColor: theme.primaryColor,
    secondaryColor: theme.secondaryColor,
    accentColor: theme.accentColor,
    tintBg: theme.tintBg,
    fontFamily: theme.fontFamily,
    fontSizePt: spec.defaultFontPt,
    lineHeight: 1.55,
    marginMm: spec.defaultMarginMm,
    gutterExtraMm: 8,
    alternatingMargins: true,
    contentColumns: 1,
    frameId: theme.frameId,
    boxStyleId: theme.boxStyleId,
    questionBoxStyleId: theme.questionBoxStyleId,
    runningStyleId: theme.runningStyleId,
    tocStyleId: theme.tocStyleId,
    dividerStyleId: theme.dividerStyleId,
    showCover: true,
    showToc: true,
    showAnswerAppendix: true,
    showRunningHeader: true,
    showRunningFooter: true,
    showPageNumbers: true,
    pageNumberFormat: 'of_total',
    headingStyleId:
      theme.frameId === 'imperial_arabesque'
        ? 'arch_crest'
        : theme.frameId === 'laurel_academic_frame' || theme.frameId === 'oxford_folio_frame'
        ? 'royal_double_rule'
        : theme.frameId === 'mosaic_border_band'
        ? 'bookmark_flag'
        : theme.frameId === 'textbook_studio_frame'
        ? 'gradient_banner'
        : theme.frameId === 'blueprint_coordinates' || theme.frameId === 'blueprint_ticks'
        ? 'blueprint_spec'
        : 'editorial_ribbon',
    pageNumberBadgeId:
      theme.frameId === 'imperial_arabesque'
        ? 'arabesque_rosette'
        : theme.frameId === 'laurel_academic_frame'
        ? 'laurel_crest'
        : theme.frameId === 'mosaic_border_band'
        ? 'royal_diamond_seal'
        : theme.frameId === 'textbook_studio_frame'
        ? 'open_book_folio'
        : theme.frameId === 'islamic_geometric' || theme.frameId === 'islamic_arch'
        ? 'ornate_star'
        : theme.frameId === 'blueprint_coordinates' || theme.frameId === 'blueprint_ticks' || theme.frameId === 'technical_grid'
        ? 'hex_tech'
        : theme.frameId === 'diploma_engraved' || theme.frameId === 'corner_medallions'
        ? 'shield_crest'
        : theme.frameId === 'spiral_margin'
        ? 'folded_corner'
        : 'ribbon_banner',
    showHeaderSubjectBadge: true,
    preventOrphanHeadings: true,
    headerTeacherName: opts?.teacherName || '',
    headerTextRight: opts?.institution || (lang === 'ar' ? 'سلسلة المذكرات التعليمية المعتمدة' : 'Official Study Guide Series'),
    headerTextLeft: opts?.title || (lang === 'ar' ? theme.nameAr : theme.nameEn),
    footerTextCenter: opts?.teacherName || '',
    numeralMode: lang === 'ar' ? 'arabic_indic' : 'western',
    cover: {
      templateId: theme.defaultCoverId,
      seriesLabel: lang === 'ar' ? 'سلسلة التميز التعليمية' : 'Academic Excellence Series',
      institutionName: opts?.institution || '',
      title: opts?.title || (lang === 'ar' ? theme.nameAr : theme.nameEn),
      subtitle:
        lang === 'ar'
          ? 'شرح شامل مبسّط · أمثلة محلولة · تدريبات متدرجة · نموذج إجابة'
          : 'Structured Lessons · Worked Examples · Drills · Answer Key',
      subjectLabel: lang === 'ar' ? theme.nameAr : theme.nameEn,
      gradeLabel: lang === 'ar' ? 'الفصل الدراسي الأول' : 'Semester I',
      termLabel: lang === 'ar' ? 'طبعة منقحة ومطورة' : 'Revised Edition',
      authorName: opts?.teacherName || '',
      authorTitle: lang === 'ar' ? 'إعداد وتأليف' : 'Prepared by',
      contactLine: '',
      editionLabel: lang === 'ar' ? 'النسخة الرسمية' : 'Official Edition',
      yearLabel: String(new Date().getFullYear()),
      showBackCover: true,
      backCoverNote:
        lang === 'ar'
          ? 'جميع الحقوق العلمية والفكرية محفوظة للمؤلف. يُمنع إعادة الطبع أو التوزيع الرقمي بدون إذن خطي.'
          : 'All intellectual rights reserved to the author. Unauthorized reproduction or sharing is prohibited.',
      showBarcodeOrQrOnBack: true,
    },
    protection: {
      watermarkEnabled: true,
      watermarkText: opts?.teacherName || (lang === 'ar' ? 'نسخة تعليمية محفوظة' : 'Protected Edition'),
      watermarkOpacity: 0.08,
      watermarkStyle: 'diagonal',
      batchStampEnabled: false,
      batchRecipientLabel: '',
      qrVerificationEnabled: true,
      copyrightFooter: opts?.teacherName
        ? lang === 'ar'
          ? `© ${new Date().getFullYear()} ${opts.teacherName} — جميع الحقوق محفوظة`
          : `© ${new Date().getFullYear()} ${opts.teacherName} — All Rights Reserved`
        : lang === 'ar'
        ? `© ${new Date().getFullYear()} نسخة تعليمية مرخصة`
        : `© ${new Date().getFullYear()} Licensed Study Guide`,
      serialCode: generateBookletSerial(),
      disableScreenCopy: false,
      allowPrintExport: true,
    },
    ...overrides,
  };
}

export interface BookletStarterBlueprint {
  id: string;
  titleAr: string;
  titleEn: string;
  subjectAr: string;
  subjectEn: string;
  category: BookletSubjectCategory;
  stage: BookletStageBand;
  gradeAr: string;
  gradeEn: string;
  themeId: string;
  buildChapters: (lang: 'ar' | 'en') => BookletChapter[];
}

export const BOOKLET_STARTER_BLUEPRINTS: BookletStarterBlueprint[] = [
  {
    id: 'bp_physics_dc',
    titleAr: 'المذكرة الشاملة في التيار الكهربي وقانون أوم',
    titleEn: 'Complete Guide to DC Circuits & Ohm’s Law',
    subjectAr: 'الفيزياء',
    subjectEn: 'Physics',
    category: 'physics',
    stage: 'secondary',
    gradeAr: 'الصف الثالث الثانوي',
    gradeEn: 'Grade 12 Science',
    themeId: 'thm_phy_lab',
    buildChapters: (lang) => [
      {
        id: 'ch_1',
        orderIndex: 0,
        numberLabel: lang === 'ar' ? 'الفصل الأول' : 'Chapter 1',
        title: lang === 'ar' ? 'شدة التيار وفرق الجهد والمقاومة' : 'Current, Voltage & Resistance',
        subtitle: lang === 'ar' ? 'المفاهيم الأساسية والربط بقوانين أوم' : 'Core definitions and Ohm’s Law foundations',
        objectivesHtml:
          lang === 'ar'
            ? '<ul><li>حساب شدة التيار الكهربي وعدد الإلكترونات المارة.</li><li>تطبيق قانون أوم وتحديد العوامل المؤثرة في المقاومة.</li><li>تحليل دوائر التوالي والتوازي وحساب المقاومة المكافئة.</li></ul>'
            : '<ul><li>Compute electric current from charge flow.</li><li>Apply Ohm’s Law and resistivity relations.</li><li>Analyze series & parallel resistor networks.</li></ul>',
        showDividerPage: true,
        blocks: [
          {
            id: 'b_def1',
            type: 'definition',
            badgeText: lang === 'ar' ? 'تعريف' : 'Definition',
            title: lang === 'ar' ? 'شدة التيار الكهربي (I)' : 'Electric Current (I)',
            bodyHtml:
              lang === 'ar'
                ? '<p>هي كمية الشحنة الكهربية المارة عبر مقطع من موصل في الثانية الواحدة، وتُقاس بوحدة <strong>الأمبير (A)</strong>.</p>'
                : '<p>The rate of electric charge flowing through a conductor cross-section per second, measured in <strong>Amperes (A)</strong>.</p>',
          },
          {
            id: 'b_law1',
            type: 'law_formula',
            badgeText: lang === 'ar' ? 'قانون' : 'Formula',
            title: lang === 'ar' ? 'قانون أوم للدارة المغلقة' : 'Ohm’s Law',
            formulaLatex: 'V = I \\cdot R \\qquad,\\qquad P = I^2 R = \\frac{V^2}{R}',
            bodyHtml:
              lang === 'ar'
                ? '<p>عند ثبوت درجة الحرارة يتناسب فرق الجهد بين طرفي موصل طردياً مع شدة التيار المار فيه.</p>'
                : '<p>At constant temperature, potential difference is directly proportional to current through an ohmic resistor.</p>',
          },
          {
            id: 'b_warn1',
            type: 'warning',
            badgeText: lang === 'ar' ? 'انتبه' : 'Common Mistake',
            title: lang === 'ar' ? 'إعادة تشكيل السلك وتمديده' : 'Wire Stretching Trap',
            bodyHtml:
              lang === 'ar'
                ? '<p>عند سحب سلك بانتظام ليصبح طوله ضعف الطول الأصلي مع ثبوت الحجم، تقل مساحة مقطعه إلى النصف وبالتالي تزداد مقاومته إلى <strong>4 أضعاف</strong> وليس الضعف!</p>'
                : '<p>When a wire is stretched to double its length at constant volume, its area halves — so resistance increases by <strong>4×</strong>, not 2×!</p>',
          },
          {
            id: 'b_ex1',
            type: 'worked_example',
            badgeText: lang === 'ar' ? 'مثال محلول' : 'Worked Example',
            title: lang === 'ar' ? 'حساب شدة التيار والقدرة' : 'Current & Power Dissipation',
            bodyHtml:
              lang === 'ar'
                ? '<p>مقاومة مقدارها 6 أوم متصلة بمصدر فرق جهده 12 فولت. احسب شدة التيار المار والقدرة الكهربية المستنفذة.</p>'
                : '<p>A 6 Ω resistor is connected across a 12 V DC supply. Find the current and dissipated power.</p>',
            solutionHtml:
              lang === 'ar'
                ? '<p>شدة التيار: I = V / R = 12 / 6 = <strong>2 أمبير</strong>.<br/>القدرة: P = V × I = 12 × 2 = <strong>24 واط</strong>.</p>'
                : '<p>Current: I = 12 / 6 = <strong>2 A</strong>.<br/>Power: P = 12 × 2 = <strong>24 W</strong>.</p>',
          },
          {
            id: 'b_cmp1',
            type: 'comparison_table',
            badgeText: lang === 'ar' ? 'مقارنة' : 'Comparison',
            title: lang === 'ar' ? 'مقارنة بين التوصيل على التوالي والتوازي' : 'Series vs Parallel Connection',
            bodyHtml: '',
            tableHeaders: lang === 'ar' ? ['المعيار', 'التوصيل على التوالي', 'التوصيل على التوازي'] : ['Property', 'Series', 'Parallel'],
            tableRows: [
              { cells: lang === 'ar' ? ['شدة التيار', 'ثابتة في جميع المقاومات', 'تتجزأ حسب نسب المقاومات'] : ['Current (I)', 'Identical everywhere', 'Divides across branches'] },
              { cells: lang === 'ar' ? ['فرق الجهد', 'يتجزأ (مجموعه يساوي الكلي)', 'ثابت عبر جميع الأفرع'] : ['Voltage (V)', 'Sums across elements', 'Equal across branches'] },
              { cells: lang === 'ar' ? ['المقاومة المكافئة', 'أكبر من أكبر مقاومة', 'أصغر من أصغر مقاومة'] : ['Equivalent R', 'Greater than largest R', 'Smaller than smallest R'] },
            ],
          },
          {
            id: 'b_q1',
            type: 'question_item',
            badgeText: lang === 'ar' ? 'تدريب الفصل' : 'Chapter Drill',
            title: lang === 'ar' ? 'سؤال تطبيقي' : 'Applied Check',
            questionMarks: 3,
            questionTypeLabel: lang === 'ar' ? 'اختر من متعدد' : 'MCQ',
            bodyHtml:
              lang === 'ar'
                ? '<p>ثلاث مقاومات متماثلة قيمة كل منها 9 أوم وصلت على التوازي، فتكون المقاومة المكافئة لها:</p>'
                : '<p>Three identical 9 Ω resistors are connected in parallel. What is the equivalent resistance?</p>',
            questionOptions: [
              { id: 'o1', textHtml: lang === 'ar' ? '27 أوم' : '27 Ω', isCorrect: false },
              { id: 'o2', textHtml: lang === 'ar' ? '9 أوم' : '9 Ω', isCorrect: false },
              { id: 'o3', textHtml: lang === 'ar' ? '3 أوم' : '3 Ω', isCorrect: true },
              { id: 'o4', textHtml: lang === 'ar' ? '1 أوم' : '1 Ω', isCorrect: false },
            ],
            solutionHtml: lang === 'ar' ? '<p><strong>3 أوم</strong> لأن R_eq = 9 / 3 = 3 Ω.</p>' : '<p><strong>3 Ω</strong> since Req = 9 / 3 = 3 Ω.</p>',
          },
        ],
      },
      {
        id: 'ch_2',
        orderIndex: 1,
        numberLabel: lang === 'ar' ? 'الفصل الثاني' : 'Chapter 2',
        title: lang === 'ar' ? 'قانونا كيرشوف والدارات المركبة' : 'Kirchhoff’s Laws & Complex Networks',
        subtitle: lang === 'ar' ? 'تحليل العقد والمسارات المغلقة بخطوات منظمة' : 'Node and loop analysis workflow',
        showDividerPage: false,
        blocks: [
          {
            id: 'b_steps2',
            type: 'mind_steps',
            badgeText: lang === 'ar' ? 'خريطة الحل' : 'Method',
            title: lang === 'ar' ? 'خطوات حل مسائل كيرشوف بلا أخطاء' : 'Error-Free Kirchhoff Workflow',
            bodyHtml: '',
            steps: [
              { title: lang === 'ar' ? '1. فرض اتجاهات التيارات' : '1. Label Currents', detail: lang === 'ar' ? 'اختر اتجاهاً لكل فرع على الرسم' : 'Assign branch directions' },
              { title: lang === 'ar' ? '2. تطبيق قانون التيار (KCL)' : '2. Apply KCL', detail: lang === 'ar' ? 'مجموع الداخل = مجموع الخارج' : 'Sum in = Sum out' },
              { title: lang === 'ar' ? '3. مسارين مغلقين (KVL)' : '3. Apply KVL', detail: lang === 'ar' ? 'مجموع الفروق حول المسار = صفر' : 'Loop voltages sum to zero' },
            ],
          },
          {
            id: 'b_sum2',
            type: 'summary',
            badgeText: lang === 'ar' ? 'خلاصة ذهبية' : 'Key Takeaways',
            title: lang === 'ar' ? 'ملخص الفصل الثاني للمراجعة النهائية' : 'Final Revision Summary',
            bodyHtml:
              lang === 'ar'
                ? '<ul><li>قانون كيرشوف الأول يحقق مبدأ حفظ الشحنة الكهربية.</li><li>قانون كيرشوف الثاني يحقق مبدأ حفظ الطاقة الكهربية.</li><li>إذا ظهر التيار بإشارة سالبة فهذا يعني أن الاتجاه الفعلي عكس الفرض فقط.</li></ul>'
                : '<ul><li>KCL expresses conservation of electric charge.</li><li>KVL expresses conservation of energy.</li><li>A negative current result simply reverses the assumed arrow.</li></ul>',
          },
          {
            id: 'b_notes2',
            type: 'student_notes',
            badgeText: lang === 'ar' ? 'مساحة الطالب' : 'Notes',
            title: lang === 'ar' ? 'ملاحظاتك ورسومك أثناء الشرح' : 'Lecture Notes & Diagrams',
            bodyHtml: '',
            writingLines: 5,
          },
        ],
      },
    ],
  },
  {
    id: 'bp_english_unit',
    titleAr: 'مذكرة اللغة الإنجليزية — القواعد والمفردات والكتابة',
    titleEn: 'English Mastery Unit — Grammar, Vocab & Writing',
    subjectAr: 'اللغة الإنجليزية',
    subjectEn: 'English Language',
    category: 'english',
    stage: 'secondary',
    gradeAr: 'الصف الثاني الثانوي',
    gradeEn: 'Grade 11',
    themeId: 'thm_en_oxford',
    buildChapters: () => [
      {
        id: 'en_ch1',
        orderIndex: 0,
        numberLabel: 'Unit 01',
        title: 'Academic Communication & Present Perfect',
        subtitle: 'Vocabulary, grammar structures, error analysis & guided practice',
        showDividerPage: true,
        blocks: [
          {
            id: 'en_v1',
            type: 'vocabulary_table',
            badgeText: 'Vocabulary',
            title: 'Essential Unit Vocabulary',
            bodyHtml: '',
            vocabRows: [
              { term: 'Achievement', pronunciation: '/əˈtʃiːvmənt/', meaning: 'إنجاز متميز', example: 'Winning the Olympiad was a major achievement.' },
              { term: 'Consistent', pronunciation: '/kənˈsɪstənt/', meaning: 'ثابت / منتظم', example: 'Consistent practice builds lasting fluency.' },
              { term: 'Evaluate', pronunciation: '/ɪˈvæljueɪt/', meaning: 'يُقيّم بدقة', example: 'Teachers evaluate essays using a clear rubric.' },
            ],
          },
          {
            id: 'en_tip1',
            type: 'tip_note',
            badgeText: 'Grammar Rule',
            title: 'Present Perfect vs. Past Simple',
            bodyHtml:
              '<p>Use <strong>have/has + past participle</strong> for unfinished time or present results (<em>already, yet, since, for</em>). Use <strong>Past Simple</strong> when a finished time is stated (<em>yesterday, in 2022, ago</em>).</p>',
          },
          {
            id: 'en_ex1',
            type: 'quick_exercise',
            badgeText: 'Practice',
            title: 'Complete with the correct form',
            bodyHtml: '<p>1. She __________ (already / finish) her research booklet.<br/>2. We __________ (visit) the museum two days ago.</p>',
            writingLines: 3,
            solutionHtml: '<p>1. has already finished &nbsp;|&nbsp; 2. visited</p>',
          },
        ],
      },
    ],
  },
  {
    id: 'bp_arabic_nahw',
    titleAr: 'المرجع الميسّر في النحو والبلاغة والتطبيقات',
    titleEn: 'Arabic Grammar & Rhetoric Essentials',
    subjectAr: 'اللغة العربية',
    subjectEn: 'Arabic Language',
    category: 'arabic',
    stage: 'secondary',
    gradeAr: 'المرحلة الثانوية',
    gradeEn: 'Secondary Track',
    themeId: 'thm_ar_turath',
    buildChapters: () => [
      {
        id: 'ar_ch1',
        orderIndex: 0,
        numberLabel: 'الوحدة الأولى',
        title: 'الجملة الاسمية ونواسخها',
        subtitle: 'كان وأخواتها وإنّ وأخواتها بأمثلة تطبيقية وإعراب نموذجي',
        showDividerPage: true,
        blocks: [
          {
            id: 'ar_q1',
            type: 'quote_verse',
            badgeText: 'شاهد بلاغي',
            title: 'قيمة العلم والبيان',
            bodyHtml: '<p>«إنَّ العِلْمَ نُورٌ يَسْتَضِيءُ بِهِ العَقْلُ فِي طَرِيقِ البِنَاءِ»</p>',
            attribution: 'نموذج تطبيقي لإعراب الحرف الناسخ',
          },
          {
            id: 'ar_t1',
            type: 'comparison_table',
            badgeText: 'مقارنة نحوية',
            title: 'الفرق الدقيق بين الأفعال الناسخة والحروف الناسخة',
            bodyHtml: '',
            tableHeaders: ['وجه المقارنة', 'كان وأخواتها', 'إنّ وأخواتها'],
            tableRows: [
              { cells: ['النوع', 'أفعال ماضية ناقصة ناسخة', 'حروف مشبهة بالفعل'] },
              { cells: ['العمل الإعرابي', 'ترفع المبتدأ وتنصب الخبر', 'تنصب المبتدأ وترفع الخبر'] },
              { cells: ['مثال تطبيقي', 'كان الدرسُ ممتعاً', 'إنّ الدرسَ ممتعٌ'] },
            ],
          },
          {
            id: 'ar_ex1',
            type: 'worked_example',
            badgeText: 'إعراب نموذجي',
            title: 'أعرب ما تحته خط',
            bodyHtml: '<p>أصبحَ <u>المعلمُ</u> <u>حريصاً</u> على إتقان الشرح.</p>',
            solutionHtml:
              '<p><strong>المعلمُ:</strong> اسم أصبح مرفوع وعلامة رفعه الضمة الظاهرة.<br/><strong>حريصاً:</strong> خبر أصبح منصوب وعلامة نصبه الفتحة الظاهرة.</p>',
          },
        ],
      },
    ],
  },
  {
    id: 'bp_cs_python',
    titleAr: 'مذكرة البرمجة العملية والخوارزميات (Python)',
    titleEn: 'Practical Python & Algorithms Handbook',
    subjectAr: 'الحاسب الآلي والبرمجة',
    subjectEn: 'Computer Science',
    category: 'computer',
    stage: 'vocational',
    gradeAr: 'ثانوي فني / جامعي',
    gradeEn: 'Technical / CS101',
    themeId: 'thm_cs_dev',
    buildChapters: (lang) => [
      {
        id: 'cs_ch1',
        orderIndex: 0,
        numberLabel: lang === 'ar' ? 'الوحدة 01' : 'Module 01',
        title: lang === 'ar' ? 'الدوال والقوائم ومعالجة البيانات' : 'Functions, Lists & Data Processing',
        subtitle: lang === 'ar' ? 'أمثلة عملية قابلة للتنفيذ والتجربة' : 'Executable patterns and lab exercises',
        showDividerPage: true,
        blocks: [
          {
            id: 'cs_code1',
            type: 'code_lab',
            badgeText: lang === 'ar' ? 'تطبيق عملي' : 'Lab Code',
            title: lang === 'ar' ? 'حساب المتوسط وأعلى درجة' : 'Compute Average & Top Score',
            codeLanguage: 'python',
            codeSnippet: 'scores = [84, 92, 78, 96, 88]\navg = sum(scores) / len(scores)\nprint(f"Average: {avg:.1f}, Max: {max(scores)}")',
            codeOutput: 'Average: 87.6, Max: 96',
            bodyHtml:
              lang === 'ar'
                ? '<p>استخدمنا الدوال المدمجة <code>sum</code> و<code>len</code> و<code>max</code> لكتابة كود مختصر وواضح.</p>'
                : '<p>Built-in functions keep aggregation logic concise and readable.</p>',
          },
          {
            id: 'cs_tr1',
            type: 'quick_exercise',
            badgeText: lang === 'ar' ? 'تحدي المختبر' : 'Lab Challenge',
            title: lang === 'ar' ? 'عدّل الكود لاستخراج أقل درجة' : 'Extend to Find Minimum',
            bodyHtml:
              lang === 'ar'
                ? '<p>اكتب السطر البرمجي اللازم لطباعة أقل درجة وعدد الدرجات الأكبر من 85.</p>'
                : '<p>Print the lowest score and count how many students scored above 85.</p>',
            writingLines: 4,
          },
        ],
      },
    ],
  },
  {
    id: 'bp_math_algebra',
    titleAr: 'مذكرة الجبر والدوال التربيعية والتمثيل البياني',
    titleEn: 'Algebra & Quadratic Functions Workbook',
    subjectAr: 'الرياضيات',
    subjectEn: 'Mathematics',
    category: 'math',
    stage: 'secondary',
    gradeAr: 'الصف الأول الثانوي',
    gradeEn: 'Grade 10',
    themeId: 'thm_math_classic',
    buildChapters: (lang) => [
      {
        id: 'm_ch1',
        orderIndex: 0,
        numberLabel: lang === 'ar' ? 'الدرس الأول' : 'Lesson 1',
        title: lang === 'ar' ? 'حل المعادلة التربيعية والمميز' : 'Quadratic Formula & Discriminant',
        showDividerPage: true,
        blocks: [
          {
            id: 'm_law1',
            type: 'law_formula',
            badgeText: lang === 'ar' ? 'القانون العام' : 'Formula',
            title: lang === 'ar' ? 'جذرا المعادلة التربيعية' : 'Quadratic Formula',
            formulaLatex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} \\qquad,\\qquad \\Delta = b^2 - 4ac',
            bodyHtml:
              lang === 'ar'
                ? '<p>إذا كان المميز Δ > 0 يوجد جذران حقيقيان مختلفان، وإذا كان Δ = 0 يوجد جذر حقيقي مكرر.</p>'
                : '<p>Δ > 0 gives two distinct real roots; Δ = 0 gives one repeated real root.</p>',
          },
          {
            id: 'm_ex1',
            type: 'worked_example',
            badgeText: lang === 'ar' ? 'مثال محلول' : 'Worked Example',
            title: lang === 'ar' ? 'أوجد مجموعة الحل' : 'Solve the Equation',
            bodyHtml: '<p>x² − 5x + 6 = 0</p>',
            solutionHtml: lang === 'ar' ? '<p>(x − 2)(x − 3) = 0 ⟹ مجموعة الحل {2 ، 3}</p>' : '<p>(x − 2)(x − 3) = 0 ⟹ Solution set: {2, 3}</p>',
          },
        ],
      },
    ],
  },
];

export function createNewBookletFromBlueprint(
  bp: BookletStarterBlueprint,
  teacherName: string,
  institution: string,
  lang: 'ar' | 'en'
): Omit<BookletRecord, 'id' | 'teacherId' | 'createdAt' | 'updatedAt'> {
  const theme = BOOKLET_THEMES.find((t) => t.id === bp.themeId) || BOOKLET_THEMES[0];
  const title = lang === 'ar' ? bp.titleAr : bp.titleEn;
  const subject = lang === 'ar' ? bp.subjectAr : bp.subjectEn;
  const gradeLevel = lang === 'ar' ? bp.gradeAr : bp.gradeEn;
  const chapters = bp.buildChapters(lang);

  const config = buildConfigFromTheme(theme, {}, { teacherName, institution, lang, title });
  config.cover.subjectLabel = subject;
  config.cover.gradeLabel = gradeLevel;

  return {
    title,
    subject,
    category: bp.category,
    stage: bp.stage,
    gradeLevel,
    language: lang,
    description: lang === 'ar' ? `مذكرة ${subject} جاهزة للتخصيص والطباعة والشرائح` : `Ready-to-customize ${subject} booklet & slides`,
    pageCountEstimate: Math.max(4, chapters.length * 3),
    config,
    chapters,
  };
}

export interface BookletContentLanguagePreset {
  id: string;
  label: string;
  nativeLabel: string;
  dir: 'rtl' | 'ltr';
  defaultUnitTerm: string;
  defaultNumberStyle: NonNullable<BookletRecord['config']['unitNumberStyle']>;
  numeralMode: 'arabic_indic' | 'western';
  appLangFallback: 'ar' | 'en';
  recommendedFont: BookletRecord['config']['fontFamily'];
}

export const BOOKLET_CONTENT_LANGUAGE_PRESETS: BookletContentLanguagePreset[] = [
  { id: 'ar', label: 'العربية', nativeLabel: 'العربية', dir: 'rtl', defaultUnitTerm: 'الفصل', defaultNumberStyle: 'arabic', numeralMode: 'arabic_indic', appLangFallback: 'ar', recommendedFont: 'ibm_plex' },
  { id: 'en', label: 'English (إنجليزي)', nativeLabel: 'English', dir: 'ltr', defaultUnitTerm: 'Unit', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'it', label: 'Italiano (إيطالي)', nativeLabel: 'Italiano', dir: 'ltr', defaultUnitTerm: 'Unità', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'fr', label: 'Français (فرنسي)', nativeLabel: 'Français', dir: 'ltr', defaultUnitTerm: 'Unité', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'de', label: 'Deutsch (ألماني)', nativeLabel: 'Deutsch', dir: 'ltr', defaultUnitTerm: 'Kapitel', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'es', label: 'Español (إسباني)', nativeLabel: 'Español', dir: 'ltr', defaultUnitTerm: 'Unidad', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'tr', label: 'Türkçe (تركي)', nativeLabel: 'Türkçe', dir: 'ltr', defaultUnitTerm: 'Ünite', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'ru', label: 'Русский (روسي)', nativeLabel: 'Русский', dir: 'ltr', defaultUnitTerm: 'Глава', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
  { id: 'ur', label: 'اردو / فارسی (RTL)', nativeLabel: 'اردو / فارسی', dir: 'rtl', defaultUnitTerm: 'باب', defaultNumberStyle: 'arabic', numeralMode: 'arabic_indic', appLangFallback: 'ar', recommendedFont: 'amiri' },
  { id: 'bilingual_ar_en', label: 'ثنائي (عربي + English)', nativeLabel: 'عربي + English', dir: 'rtl', defaultUnitTerm: 'الوحدة', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'ar', recommendedFont: 'ibm_plex' },
  { id: 'bilingual_en_ar', label: 'Bilingual (EN + عربي)', nativeLabel: 'EN + عربي', dir: 'ltr', defaultUnitTerm: 'Unit', defaultNumberStyle: 'western', numeralMode: 'western', appLangFallback: 'en', recommendedFont: 'readex' },
];

export interface BookletUnitTermPreset {
  value: string;
  label: string;
  group: 'ar' | 'en' | 'intl';
}

export const BOOKLET_UNIT_TERM_PRESETS: BookletUnitTermPreset[] = [
  // Arabic curricula & books
  { value: 'الفصل', label: 'الفصل', group: 'ar' },
  { value: 'الوحدة', label: 'الوحدة', group: 'ar' },
  { value: 'الباب', label: 'الباب', group: 'ar' },
  { value: 'الدرس', label: 'الدرس', group: 'ar' },
  { value: 'المحور', label: 'المحور', group: 'ar' },
  { value: 'الموضوع', label: 'الموضوع', group: 'ar' },
  { value: 'المحاضرة', label: 'المحاضرة', group: 'ar' },
  { value: 'القسم', label: 'القسم', group: 'ar' },
  { value: 'الجزء', label: 'الجزء', group: 'ar' },
  { value: 'الحصة', label: 'الحصة', group: 'ar' },
  { value: 'المراجعة', label: 'المراجعة', group: 'ar' },
  { value: 'التدريبات', label: 'التدريبات', group: 'ar' },
  { value: 'الملحق', label: 'الملحق', group: 'ar' },
  // English / International
  { value: 'Unit', label: 'Unit', group: 'en' },
  { value: 'Chapter', label: 'Chapter', group: 'en' },
  { value: 'Module', label: 'Module', group: 'en' },
  { value: 'Lesson', label: 'Lesson', group: 'en' },
  { value: 'Part', label: 'Part', group: 'en' },
  { value: 'Section', label: 'Section', group: 'en' },
  { value: 'Topic', label: 'Topic', group: 'en' },
  { value: 'Lecture', label: 'Lecture', group: 'en' },
  { value: 'Session', label: 'Session', group: 'en' },
  { value: 'Review', label: 'Review', group: 'en' },
  { value: 'Workbook', label: 'Workbook', group: 'en' },
  { value: 'Appendix', label: 'Appendix', group: 'en' },
  // European & World Languages
  { value: 'Unità', label: 'Unità (IT)', group: 'intl' },
  { value: 'Capitolo', label: 'Capitolo (IT)', group: 'intl' },
  { value: 'Lezione', label: 'Lezione (IT)', group: 'intl' },
  { value: 'Unité', label: 'Unité (FR)', group: 'intl' },
  { value: 'Chapitre', label: 'Chapitre (FR)', group: 'intl' },
  { value: 'Leçon', label: 'Leçon (FR)', group: 'intl' },
  { value: 'Unidad', label: 'Unidad (ES)', group: 'intl' },
  { value: 'Tema', label: 'Tema (ES)', group: 'intl' },
  { value: 'Kapitel', label: 'Kapitel (DE)', group: 'intl' },
  { value: 'Lektion', label: 'Lektion (DE)', group: 'intl' },
  { value: 'Ünite', label: 'Ünite (TR)', group: 'intl' },
  { value: 'Ders', label: 'Ders (TR)', group: 'intl' },
];

export const BOOKLET_UNIT_NUMBER_STYLES: Array<{
  id: NonNullable<BookletRecord['config']['unitNumberStyle']>;
  labelAr: string;
  labelEn: string;
  sample: string;
}> = [
  { id: 'western', labelAr: 'أرقام دولية (1, 2, 3)', labelEn: 'Western (1, 2, 3)', sample: '1' },
  { id: 'arabic', labelAr: 'أرقام عربية (١، ٢، ٣)', labelEn: 'Arabic-Indic (١، ٢، ٣)', sample: '١' },
  { id: 'roman', labelAr: 'رومانية (I, II, III)', labelEn: 'Roman (I, II, III)', sample: 'I' },
  { id: 'words_ar', labelAr: 'ترتيب لفظي (الأول، الثاني)', labelEn: 'Arabic Ordinals', sample: 'الأول' },
  { id: 'alpha_en', labelAr: 'حروف (A, B, C)', labelEn: 'Letters (A, B, C)', sample: 'A' },
  { id: 'alpha_ar', labelAr: 'أبجدية (أ، ب، ج)', labelEn: 'Arabic Letters', sample: 'أ' },
  { id: 'none', labelAr: 'بدون ترقيم', labelEn: 'No Number', sample: '—' },
];

const ARABIC_ORDINALS = [
  'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس',
  'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر',
  'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر',
];

const ARABIC_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك', 'ل', 'م', 'ن'];

function toRomanNumeral(num: number): string {
  const pairs: Array<[number, string]> = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of pairs) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function toArabicIndicStr(num: number): string {
  return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

export function formatChapterNumberLabel(
  oneBasedIndex: number,
  config: BookletRecord['config'],
  termOverride?: string
): string {
  const term =
    termOverride !== undefined
      ? termOverride.trim()
      : config.unitTermLabel !== undefined
      ? config.unitTermLabel.trim()
      : config.contentDir === 'ltr' || config.language !== 'ar'
      ? 'Unit'
      : 'الفصل';
  const style =
    config.unitNumberStyle ||
    (config.numeralMode === 'arabic_indic' && (config.contentDir ?? (config.language === 'ar' ? 'rtl' : 'ltr')) === 'rtl'
      ? 'arabic'
      : 'western');
  if (style === 'none') return term;
  let numPart = String(oneBasedIndex);
  if (style === 'arabic') numPart = toArabicIndicStr(oneBasedIndex);
  else if (style === 'roman') numPart = toRomanNumeral(oneBasedIndex);
  else if (style === 'words_ar') numPart = ARABIC_ORDINALS[oneBasedIndex - 1] || toArabicIndicStr(oneBasedIndex);
  else if (style === 'alpha_en') numPart = String.fromCharCode(65 + ((oneBasedIndex - 1) % 26));
  else if (style === 'alpha_ar') numPart = ARABIC_LETTERS[oneBasedIndex - 1] || String(oneBasedIndex);
  return term ? `${term} ${numPart}` : numPart;
}

