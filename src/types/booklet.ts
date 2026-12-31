import type {
  AlgebraScene,
  AppLanguage,
  ChemistryScene,
  GeometryScene,
  PhysicsScene,
  QuestionOption,
} from './exam';

export type BookletFormat =
  | 'a4_portrait'
  | 'a5_pocket'
  | 'b5_textbook'
  | 'slides_16_9'
  | 'handout_2up'
  | 'handout_4up';

export type BookletBindingMode = 'spiral' | 'staple' | 'perfect' | 'digital';

export type BookletSubjectCategory =
  | 'all'
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'arabic'
  | 'english'
  | 'languages'
  | 'humanities'
  | 'islamic'
  | 'computer'
  | 'commerce'
  | 'technical'
  | 'medical'
  | 'university'
  | 'arts_culture'
  | 'law_philosophy'
  | 'general_studies'
  | 'primary_kids';

export type BookletStageBand =
  | 'primary'
  | 'preparatory'
  | 'secondary'
  | 'university'
  | 'vocational'
  | 'adult_training'
  | 'general';

export type BookletBlockType =
  | 'heading'
  | 'text'
  | 'definition'
  | 'law_formula'
  | 'tip_note'
  | 'warning'
  | 'worked_example'
  | 'quick_exercise'
  | 'summary'
  | 'comparison_table'
  | 'mind_steps'
  | 'question_item'
  | 'vocabulary_table'
  | 'code_lab'
  | 'quote_verse'
  | 'diagram_scene'
  | 'image_figure'
  | 'student_notes'
  | 'flashcard_grid'
  | 'grammar_rule'
  | 'checklist_goals'
  | 'chapter_divider'
  | 'bilingual_glossary'
  | 'formula_sheet'
  | 'full_page_image'
  | 'magazine_article'
  | 'solved_qa_pair'
  | 'unit_cover_card'
  | 'blank_page'
  | 'poetry_verses'
  | 'dialogue_bubbles'
  | 'timeline_flow'
  | 'math_steps'
  | 'handwriting_trace'
  | 'qr_media_card'
  | 'labeled_diagram'
  | 'page_break';

export type BookletPageSurface =
  | 'pure_blank'
  | 'lined'
  | 'grid_graph'
  | 'dot_grid'
  | 'cornell_notes'
  | 'draft_workspace'
  | 'custom_image';

export type BookletAnswerSpaceStyle =
  | 'lined'
  | 'grid'
  | 'dotted'
  | 'blank_box';

export type BookletBoxStyleId =
  | 'editorial_hairline'
  | 'classic_double'
  | 'modern_tinted'
  | 'blueprint_grid'
  | 'bracket_frame'
  | 'ribbon_header'
  | 'floating_tab'
  | 'minimal_underline'
  | 'academic_rule'
  | 'shadow_paper'
  | 'ornate_corner'
  | 'solid_banner'
  | 'gradient_pill_tab'
  | 'notecard_pinned'
  | 'double_side_accent'
  | 'arched_header_box'
  | 'corner_ribbon_box'
  | 'dotted_notebook_box'
  | 'frosted_tint_card'
  | 'editorial_quote_frame'
  | 'side_num_badge'
  | 'soft_gradient_top'
  | 'folded_tape_note'
  | 'editorial_callout_bar'
  | 'clean_serif_plaque'
  | 'dual_corner_marks'
  | 'magazine_highlight_box'
  | 'lined_study_card'
  | 'header_notch_card'
  | 'minimal_left_dot';

export type BookletQuestionBoxStyleId =
  | 'q_classic_numbered'
  | 'q_card_hairline'
  | 'q_split_answer'
  | 'q_exam_badge'
  | 'q_dotted_worksheet'
  | 'q_minimal_clean'
  | 'q_two_column_grid'
  | 'q_flash_drill'
  | 'q_stapled_card'
  | 'q_floating_ribbon_num'
  | 'q_hex_badge'
  | 'q_ticket_stub'
  | 'q_vertical_spine_num'
  | 'q_folded_corner_tag'
  | 'q_spiral_margin'
  | 'q_stamp_framed'
  | 'q_dual_ring_medallion'
  | 'q_textbook_callout'
  | 'q_master_gold_ribbon'
  | 'q_editorial_drop_index'
  | 'q_exam_bubble_row'
  | 'q_split_side_marks'
  | 'q_blueprint_spec_box'
  | 'q_luxury_double_crest'
  | 'q_emerald_check_strip'
  | 'q_royal_badge_header'
  | 'q_english_worksheet_bar'
  | 'q_arabic_calligraphy_idx'
  | 'q_shaded_number_col'
  | 'q_compact_pill_free'
  | 'q_modern_pill_index'
  | 'q_clean_accent_top'
  | 'q_dotted_answer_box'
  | 'q_side_star_difficulty'
  | 'q_notebook_ruled_card'
  | 'q_royal_ribbon_crest'
  | 'q_exam_grid_header'
  | 'q_minimal_arabic_paren'
  | 'q_split_marks_badge'
  | 'q_soft_card_elevated';

export type BookletPageFrameId =
  | 'none'
  | 'thin_hairline'
  | 'classic_double'
  | 'royal_ornate'
  | 'modern_corners'
  | 'blueprint_ticks'
  | 'editorial_top_bottom'
  | 'islamic_arch'
  | 'side_spine_bar'
  | 'dotted_frame'
  | 'academic_triple'
  | 'rounded_soft'
  | 'minimal_offset'
  | 'technical_grid'
  | 'islamic_geometric'
  | 'corner_medallions'
  | 'spiral_margin'
  | 'vintage_bookplate'
  | 'blueprint_coordinates'
  | 'botanical_corners'
  | 'ribbon_spine'
  | 'diploma_engraved'
  | 'grand_calligraphy_border'
  | 'oxford_folio_frame'
  | 'scientific_double_rule'
  | 'editorial_magazine_edge'
  | 'art_deco_corners'
  | 'master_revision_rail'
  | 'imperial_arabesque'
  | 'laurel_academic_frame'
  | 'mosaic_border_band'
  | 'textbook_studio_frame'
  | 'celestial_compass_frame'
  | 'manuscript_filigree'
  | 'swiss_editorial_grid'
  | 'emerald_botanical_vine'
  | 'gilded_arch_corners'
  | 'quantum_wave_border'
  | 'library_classic_folio'
  | 'prism_diagonal_frame';

export type BookletPageNumberBadgeId =
  | 'classic_plain'
  | 'ribbon_banner'
  | 'shield_crest'
  | 'folded_corner'
  | 'double_circle'
  | 'hex_tech'
  | 'ticket_notch'
  | 'arch_medallion'
  | 'stacked_fraction'
  | 'ornate_star'
  | 'blueprint_tag'
  | 'side_tab'
  | 'laurel_crest'
  | 'royal_diamond_seal'
  | 'arabesque_rosette'
  | 'open_book_folio'
  | 'bookmark_dangle'
  | 'compass_star'
  | 'vintage_scroll'
  | 'swiss_vertical_bar'
  | 'emerald_leaf_seal'
  | 'crescent_arch_folio'
  | 'ribbon_swallowtail'
  | 'double_hex_stamp'
  | 'classic_book_spine_num'
  | 'minimal_dot_rule';

export type BookletHeadingStyleId =
  | 'underline_accent'
  | 'editorial_ribbon'
  | 'numbered_medallion'
  | 'royal_double_rule'
  | 'arch_crest'
  | 'magazine_kicker'
  | 'bookmark_flag'
  | 'blueprint_spec'
  | 'gradient_banner'
  | 'shaded_bar'
  | 'laurel_title_band'
  | 'split_number_slab'
  | 'corner_tab_heading'
  | 'double_diamond_center'
  | 'pill_kicker_modern'
  | 'vintage_book_banner';

export type BookletImageTextLayout =
  | 'top'
  | 'bottom'
  | 'wrap_right'
  | 'wrap_left'
  | 'split_50_50'
  | 'magazine_card';

export type BookletRunningStyleId =
  | 'classic_centered'
  | 'editorial_split'
  | 'modern_bar'
  | 'minimal_hairline'
  | 'accent_block'
  | 'academic_serif'
  | 'technical_spec'
  | 'framed_pill_free'
  | 'ornate_divider'
  | 'clean_folio'
  | 'master_gradient_band'
  | 'crest_centered_rule'
  | 'magazine_masthead_bar'
  | 'dual_ribbon_folio';

export type BookletTocStyleId =
  | 'dotted_classic'
  | 'editorial_numbered'
  | 'two_column_clean'
  | 'chapter_cards'
  | 'ruled_ledger'
  | 'modern_sidebar'
  | 'timeline_vertical'
  | 'compact_syllabus'
  | 'academic_roman'
  | 'bold_magazine';

export type BookletDividerStyleId =
  | 'full_accent_hero'
  | 'editorial_minimal'
  | 'split_geometry'
  | 'classic_ornate_band'
  | 'numbered_giant'
  | 'technical_blueprint'
  | 'ribbon_centered'
  | 'clean_half_tint';

export type BookletCoverPattern =
  | 'geometric_lines'
  | 'radial_rings'
  | 'diagonal_hatch'
  | 'dot_matrix'
  | 'arch_islamic'
  | 'circuit_grid'
  | 'wave_contours'
  | 'editorial_grid'
  | 'molecular_hex'
  | 'plain_minimal'
  | 'layered_waves'
  | 'corner_ornaments'
  | 'math_golden_spiral'
  | 'physics_orbital_wave'
  | 'chemistry_flask_lattice'
  | 'biology_dna_helix'
  | 'arabic_arabesque_star'
  | 'literature_book_quill'
  | 'geography_compass_contours'
  | 'engineering_gears_cad'
  | 'medical_ecg_cross'
  | 'arts_cultural_mosaic';

export interface BookletCoverTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  category: BookletSubjectCategory;
  stage: BookletStageBand;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  pattern: BookletCoverPattern;
  layout:
    | 'centered_frame'
    | 'split_vertical'
    | 'top_banner'
    | 'bottom_editorial'
    | 'diagonal_slice'
    | 'minimal_border'
    | 'badge_emblem'
    | 'arch_classic'
    | 'magazine_masthead'
    | 'luxury_spine_foil'
    | 'split_diagonal_photo'
    | 'arch_gallery_frame'
    | 'band_editorial_stack'
    | 'royal_medallion_seal';
  isDarkCover?: boolean;
}

export interface BookletThemePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  category: BookletSubjectCategory;
  stage: BookletStageBand;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tintBg: string;
  fontFamily: 'ibm_plex' | 'amiri' | 'readex' | 'cairo_safe' | 'mono_tech';
  frameId: BookletPageFrameId;
  boxStyleId: BookletBoxStyleId;
  questionBoxStyleId: BookletQuestionBoxStyleId;
  runningStyleId: BookletRunningStyleId;
  tocStyleId: BookletTocStyleId;
  dividerStyleId: BookletDividerStyleId;
  defaultCoverId: string;
}

export interface BookletTableRow {
  cells: string[];
}

export interface BookletMindStep {
  title: string;
  detail: string;
}

export interface BookletVocabRow {
  term: string;
  pronunciation?: string;
  meaning: string;
  example?: string;
}

export interface BookletDiagramRef {
  kind: 'geometry' | 'physics' | 'chemistry' | 'algebra';
  shapeId?: string;
  title?: string;
  scene: GeometryScene | PhysicsScene | ChemistryScene | AlgebraScene;
  scalePct?: number;
}

export interface BookletBlock {
  id: string;
  type: BookletBlockType;
  title?: string;
  badgeText?: string;
  bodyHtml: string;
  solutionHtml?: string;
  formulaLatex?: string;
  accentColor?: string;
  boxStyleOverride?: BookletBoxStyleId;
  questionBoxOverride?: BookletQuestionBoxStyleId;
  // Question item fields (can be imported directly from Question Bank)
  sourceQuestionId?: string;
  questionMarks?: number;
  questionOptions?: QuestionOption[];
  questionTypeLabel?: string;
  // Table / comparison fields
  tableHeaders?: string[];
  tableRows?: BookletTableRow[];
  // Mind-map / flow steps
  steps?: BookletMindStep[];
  // Language vocabulary / glossary rows
  vocabRows?: BookletVocabRow[];
  // Code / Technical lab snippet
  codeLanguage?: string;
  codeSnippet?: string;
  codeOutput?: string;
  // Verse / Poetry / Quote attribution
  attribution?: string;
  // Media & diagrams
  imageUrl?: string;
  imageCaption?: string;
  imageScalePct?: number;
  diagram?: BookletDiagramRef;
  // Spacing & student writing space
  writingLines?: number;
  drawingBoxHeightMm?: number;
  keepTogether?: boolean;
  startNewPageBefore?: boolean;
  columns?: 1 | 2;
  // Extended authoring block payloads (flashcards, grammar rule, self-check goals, formula sheet)
  flashcards?: Array<{ front: string; back: string }>;
  grammarPattern?: string;
  checklistItems?: string[];
  formulaItems?: Array<{ label: string; latex: string; note?: string }>;
  // Rich editorial long-text + image fusion, full-page image sheets, solved Q&A, and future library bridge
  imageTextLayout?: BookletImageTextLayout;
  dropCap?: boolean;
  secondaryImageUrl?: string;
  qaQuestionHtml?: string;
  qaAnswerHtml?: string;
  fullPageFit?: 'cover' | 'contain';
  hideHeaderFooterOnPage?: boolean;
  linkedLibrarySlug?: string;
  linkedAssetTitle?: string;
  // Flexible blank / draft / ruled / graph / Cornell / custom uploaded sheets anywhere in the booklet
  pageSurface?: BookletPageSurface;
  lineSpacingMm?: number;
  repeatCount?: number;
  answerSpaceStyle?: BookletAnswerSpaceStyle;
  // Margin note for 70/30 Cornell/Split academic lesson layout
  sidebarNote?: string;
  // Specialized creative block payloads (Stage 3)
  poetryLines?: Array<{ right: string; left: string; note?: string }>;
  dialogueLines?: Array<{ speaker: string; text: string; translation?: string; side?: 'start' | 'end' }>;
  timelineEvents?: Array<{ date: string; title: string; detail: string }>;
  mathStepRows?: Array<{ expr: string; reason?: string }>;
  traceItems?: Array<{ text: string; phonetic?: string; repeats?: number }>;
  qrUrl?: string;
  qrLabel?: string;
  qrKind?: 'video' | 'audio' | 'worksheet' | 'link';
  pins?: Array<{ num: number; xPct: number; yPct: number; label: string; detail?: string }>;
  // Per-block live visual editor overrides (plain-on-page vs boxed, custom styling, role & flow)
  frameless?: boolean; // Write directly on page with no box/border/fill
  roleTag?: 'intro' | 'conclusion' | 'explanation' | 'question' | 'activity' | 'custom';
  customBgColor?: string;
  customBorderColor?: string;
  customBorderStyle?: 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
  customBorderWidthPx?: number; // 0..6
  customRadiusPx?: number; // 0..28
  customPaddingPx?: number; // 0..36
  customMarginTopMm?: number; // 0..24
  customMarginBottomMm?: number; // 0..24
  customFontSizePt?: number; // 8..28
  customLineHeight?: number; // 1.1..2.4
  customTextAlign?: 'right' | 'center' | 'left' | 'justify';
  customTextColor?: string;
  customShadow?: 'none' | 'soft' | 'crisp';
  teacherOnly?: boolean;
  hideDefaultBadge?: boolean; // Leave box cleanly without auto "Definition/Explanation" label
  dir?: 'rtl' | 'ltr' | 'auto'; // Independent per-block writing direction for multilingual books
  widthPct?: 100 | 66 | 50 | 33; // Flexible block width on the page
  alignSelf?: 'start' | 'center' | 'end'; // Free horizontal alignment on the page
  keepWithNext?: boolean;
  pageBreakAfter?: boolean;
}

export interface BookletChapter {
  id: string;
  orderIndex: number;
  partTitle?: string; // Multi-part book grouping (e.g. "Part 1: Mechanics" / "الباب الأول")
  numberLabel?: string;
  title: string;
  subtitle?: string;
  objectivesHtml?: string;
  showDividerPage?: boolean;
  layoutMode?: 'full' | 'cornell_split'; // 70/30 academic sidebar layout
  accentColor?: string;
  hidden?: boolean;
  // Independent per-lesson running header (never leaks across lessons)
  runningHeaderText?: string;
  runningHeaderSubtext?: string;
  hideRunningHeader?: boolean;
  // Per-chapter language direction & custom structural unit term (e.g. Unit / Lesson / الباب / Unità)
  dir?: 'rtl' | 'ltr';
  unitTermOverride?: string;
  blocks: BookletBlock[];
}

export interface BookletCoverConfig {
  templateId: string;
  customCoverImageUrl?: string;
  customBackCoverImageUrl?: string;
  logoUrl?: string;
  seriesLabel?: string;
  institutionName?: string;
  title: string;
  subtitle?: string;
  subjectLabel?: string;
  gradeLabel?: string;
  termLabel?: string;
  authorName?: string;
  authorTitle?: string;
  contactLine?: string;
  editionLabel?: string;
  yearLabel?: string;
  showBackCover: boolean;
  backCoverNote?: string;
  showBarcodeOrQrOnBack?: boolean;
  // Back-cover & Spine publishing metadata (Stage 5)
  authorBio?: string;
  seriesIndex?: string;
  isbnOrCode?: string;
  backPhone?: string;
  backWebsite?: string;
  paperWeightGsm?: 70 | 80 | 100 | 120;
}

export interface BookletProtectionConfig {
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkOpacity: number; // 0.04..0.28
  watermarkStyle: 'diagonal' | 'tiled' | 'footer_stamp';
  batchStampEnabled: boolean;
  batchRecipientLabel?: string;
  qrVerificationEnabled: boolean;
  copyrightFooter: string;
  serialCode: string;
  disableScreenCopy?: boolean;
  allowPrintExport?: boolean;
}

export interface BookletDesignConfig {
  format: BookletFormat;
  bindingMode: BookletBindingMode;
  language: AppLanguage;
  themeId: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tintBg: string;
  fontFamily: 'ibm_plex' | 'amiri' | 'readex' | 'cairo_safe' | 'mono_tech';
  fontSizePt: number; // 9..15
  lineHeight: number; // 1.3..1.9
  marginMm: number; // 10..26
  gutterExtraMm: number; // 0..14
  alternatingMargins: boolean;
  contentColumns: 1 | 2;
  frameId: BookletPageFrameId;
  boxStyleId: BookletBoxStyleId;
  questionBoxStyleId: BookletQuestionBoxStyleId;
  runningStyleId: BookletRunningStyleId;
  tocStyleId: BookletTocStyleId;
  dividerStyleId: BookletDividerStyleId;
  showCover: boolean;
  showToc: boolean;
  showAnswerAppendix: boolean;
  showRunningHeader: boolean;
  showRunningFooter: boolean;
  showPageNumbers: boolean;
  pageNumberFormat: 'plain' | 'dash' | 'of_total' | 'parens';
  pageNumberBadgeId?: BookletPageNumberBadgeId;
  headingStyleId?: BookletHeadingStyleId;
  pageTextureUrl?: string;
  pageTextureOpacity?: number;
  headerTeacherName?: string;
  headerTeacherPhone?: string;
  headerSocialHandle?: string;
  showHeaderSubjectBadge?: boolean;
  preventOrphanHeadings?: boolean;
  headerTextLeft?: string;
  headerTextRight?: string;
  footerTextCenter?: string;
  numeralMode: 'arabic_indic' | 'western';
  // Multilingual authoring & custom textbook terminology (independent of UI language)
  contentDir?: 'rtl' | 'ltr';
  contentLanguageLabel?: string; // e.g. العربية / English / Italiano / Français / Deutsch / Español / custom
  unitTermLabel?: string; // e.g. الفصل / الوحدة / الباب / الدرس / Unit / Chapter / Module / Unità / ''
  unitNumberStyle?: 'arabic' | 'western' | 'roman' | 'alpha_en' | 'alpha_ar' | 'words_ar' | 'none';
  // Dual-edition authoring & Pre-Press publishing controls (Stages 2 & 5)
  editionMode?: 'student' | 'teacher';
  inkSaverMode?: boolean;
  showCropMarks?: boolean;
  bleedMm?: number;
  showListOfFigures?: boolean;
  showFormulaIndex?: boolean;
  showGlossaryIndex?: boolean;
  showSpineBadge?: boolean;
  cover: BookletCoverConfig;
  protection: BookletProtectionConfig;
}

export interface BookletRecord {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  category: BookletSubjectCategory;
  stage: BookletStageBand;
  gradeLevel: string;
  language: AppLanguage;
  description?: string;
  pageCountEstimate: number;
  config: BookletDesignConfig;
  chapters: BookletChapter[];
  createdAt: string;
  updatedAt: string;
}

export interface BookletExportRecord {
  id: string;
  bookletId: string;
  teacherId: string;
  format: BookletFormat;
  fileType: 'pdf' | 'docx' | 'json';
  pageCount: number;
  recipientStamp?: string;
  verificationHash: string;
  createdAt: string;
}

export interface BookletLibrarySettings {
  defaultFormat: BookletFormat;
  defaultBindingMode: BookletBindingMode;
  defaultThemeId: string;
  defaultWatermarkText: string;
  defaultAuthorName: string;
  defaultContactLine: string;
  defaultShowToc: boolean;
  defaultShowAnswerAppendix: boolean;
}

export interface BookletBrandKit {
  brandName: string;
  institutionName: string;
  authorName: string;
  authorTitle: string;
  contactLine: string;
  headerTeacherPhone: string;
  headerSocialHandle: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: BookletDesignConfig['fontFamily'];
  copyrightFooter: string;
  watermarkText: string;
}

export interface BookletCustomBlockTemplate {
  id: string;
  name: string;
  blockType: BookletBlockType;
  savedAt: string;
  block: Omit<BookletBlock, 'id'>;
}

export interface BookletSnapshot {
  id: string;
  bookletId: string;
  label: string;
  createdAt: string;
  pageCount: number;
  config: BookletDesignConfig;
  chapters: BookletChapter[];
}
