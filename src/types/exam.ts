export type UserRole = 'teacher' | 'admin';
export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'banned';
export type AppLanguage = 'ar' | 'en';
export type UiDialect = 'ar_fusha' | 'ar_egyptian' | 'en';
export type AppTheme = 'light' | 'dark';

export type QuestionType =
  | 'mcq_single'
  | 'mcq_multi'
  | 'mcq_justify'
  | 'true_false'
  | 'true_false_justify'
  | 'fill_blank'
  | 'word_bank_fill'
  | 'cloze_passage'
  | 'error_correction'
  | 'find_mistake'
  | 'scientific_term'
  | 'definition'
  | 'cause_effect'
  | 'rewrite_transform'
  | 'dialogue_completion'
  | 'poetry_rhetoric'
  | 'matching'
  | 'ordering'
  | 'classification'
  | 'reading_passage'
  | 'case_study'
  | 'short_answer'
  | 'short_essay'
  | 'long_essay'
  | 'grammar_parsing'
  | 'translation'
  | 'mathematics'
  | 'proof_geometry'
  | 'graph_plot'
  | 'word_problem'
  | 'equations'
  | 'diagram_label'
  | 'map_chart_label'
  | 'image_based'
  | 'listening_prompt'
  | 'coding'
  | 'regular_table'
  | 'data_table'
  | 'table_completion'
  | 'assertion_reason'
  | 'comparison'
  | 'venn_diagram'
  | 'timeline_order'
  | 'situation_response'
  | 'punctuation_fix'
  | 'sentence_combining'
  | 'bloom_application'
  | 'bloom_analysis'
  | 'bloom_synthesis'
  | 'bloom_evaluation';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type BloomLevel = 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';

export type QuestionImageSize = 'large' | 'medium' | 'compact' | 'tiny';
export type QuestionMediaPlacement = 'below' | 'right' | 'left' | 'center';

export interface QuestionOption {
  id: string;
  textHtml: string;
  imageUrl?: string;
  imageSize?: QuestionImageSize;
  imageScalePct?: number;
  imagePlacement?: QuestionMediaPlacement;
  isCorrect: boolean;
}

export interface MatchingPair {
  id: string;
  promptHtml: string;
  matchHtml: string;
}

export interface ClassificationItem {
  id: string;
  itemHtml: string;
  category: string;
}

export interface SubQuestion {
  id: string;
  type: Exclude<QuestionType, 'reading_passage' | 'case_study'>;
  stemHtml: string;
  imageUrl?: string;
  imageSize?: QuestionImageSize;
  imageScalePct?: number;
  imagePlacement?: QuestionMediaPlacement;
  marks: number;
  options?: QuestionOption[];
  lockOptionOrder?: boolean;
  correctBoolean?: boolean;
  matchingPairs?: MatchingPair[];
  orderingItems?: string[];
  classificationItems?: ClassificationItem[];
  wordBankWords?: string[];
  answerSpaceLines?: number;
  drawingBoxHeightMm?: number;
  modelAnswerHtml: string;
  rubricHtml?: string;
}

export interface QuestionBank {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  gradeLevel: string;
  institution?: string;
  chapter?: string;
  description?: string;
  language: AppLanguage;
  bankColor: string;
  questionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  teacherId: string;
  examId?: string; // Optional when stored in a Question Bank
  bankId?: string; // Optional reference to a dedicated QuestionBank folder
  sectionId?: string;
  orderIndex: number;
  type: QuestionType;
  stemHtml: string;
  imageUrl?: string;
  imageSize?: QuestionImageSize;
  imageScalePct?: number;
  imagePlacement?: QuestionMediaPlacement;
  marks: number;
  difficulty: DifficultyLevel;
  bloomLevel: BloomLevel;
  subject: string;
  gradeLevel: string;
  language: AppLanguage;
  tags: string[];
  learningObjective?: string;
  options?: QuestionOption[];
  lockOptionOrder?: boolean;
  correctBoolean?: boolean;
  matchingPairs?: MatchingPair[];
  orderingItems?: string[];
  classificationItems?: ClassificationItem[];
  wordBankWords?: string[];
  calloutCount?: number;
  subQuestions?: SubQuestion[];
  geometryShapeId?: string;
  geometryPlacement?: GeometryPlacement;
  geometryScalePct?: number;
  geometryScene?: GeometryScene;
  physicsShapeId?: string;
  physicsPlacement?: GeometryPlacement;
  physicsScalePct?: number;
  physicsScene?: PhysicsScene;
  chemistryShapeId?: string;
  chemistryPlacement?: GeometryPlacement;
  chemistryScalePct?: number;
  chemistryScene?: ChemistryScene;
  algebraShapeId?: string;
  algebraPlacement?: GeometryPlacement;
  algebraScalePct?: number;
  algebraScene?: AlgebraScene;
  modelAnswerHtml: string;
  rubricHtml?: string;
  answerSpaceLines?: number;
  drawingBoxHeightMm?: number;
  accentColor?: string;
  stemBgColor?: string;
  stemTextColor?: string;
  contentDir?: 'auto' | 'rtl' | 'ltr';
  translationDirection?: 'auto' | 'en_to_ar' | 'ar_to_en';
  vennLabels?: { left: string; middle?: string; right: string };
  timelineCount?: number;
  forceNewPageBefore?: boolean;
  isolateOnOwnPage?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type GeometryPlacement = 'below' | 'side_end' | 'side_start' | 'right' | 'left' | 'center';
export type GeometryNumeralMode = 'arabic_indic' | 'western';

export interface GeometryPoint {
  id: string;
  label: string;
  x: number; // 0..480 canvas space
  y: number; // 0..300 canvas space
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
  hidden?: boolean;
}

export interface GeometrySegment {
  id: string;
  fromId: string;
  toId: string;
  style?: 'solid' | 'dashed';
  color?: string;
  label?: string; // Custom symbolic or numeric text e.g. "٥ سم" or "٢س + ١"
  showAutoLength?: boolean; // Automatically shows Euclidean scaled length
  ticks?: 0 | 1 | 2 | 3; // Congruence tick marks
  parallelArrows?: 0 | 1 | 2; // Parallelism arrows
  arrowStart?: boolean; // Ray/line arrowhead at start point
  arrowEnd?: boolean; // Ray/line arrowhead at end point
  labelOffsetPx?: number; // Distance perpendicular to segment edge (px)
  flipLabelSide?: boolean; // Flip label to the opposite side of segment
  labelDx?: number; // Custom free-drag offset X (px)
  labelDy?: number; // Custom free-drag offset Y (px)
  hideLabel?: boolean;
}

export interface GeometryCircle {
  id: string;
  centerId: string;
  radius: number; // px in 480x300 space
  style?: 'solid' | 'dashed';
  color?: string;
  fillColor?: string;
  label?: string; // e.g. "نق = ٧ سم"
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface GeometryAngle {
  id: string;
  aId: string;
  vertexId: string;
  cId: string;
  isRight?: boolean;
  label?: string; // e.g. "٦٠°" or "س°"
  showAutoMeasure?: boolean;
  color?: string;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface GeometryPolygonFill {
  id: string;
  pointIds: string[];
  fillColor: string;
}

export interface GeometryTextLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  color?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  boxStyle?: 'none' | 'solid' | 'dashed';
  borderColor?: string;
  bgColor?: string;
  borderRadius?: number;
  padding?: number;
}

export interface GeometryScene {
  presetKey?: string;
  width: number;
  height: number;
  numeralMode: GeometryNumeralMode;
  scaleUnitPerPx?: number; // e.g. 0.05 -> 100px = 5 cm
  unitLabel?: string; // e.g. "سم" or "cm"
  showGrid?: boolean;
  showAxes?: boolean;
  vertexStyle?: 'normal' | 'subtle' | 'hidden';
  points: GeometryPoint[];
  segments: GeometrySegment[];
  circles: GeometryCircle[];
  angles: GeometryAngle[];
  fills?: GeometryPolygonFill[];
  labels: GeometryTextLabel[];
}

export interface PlaneGeometryLibrarySettings {
  defaultNumeralMode: GeometryNumeralMode;
  defaultUnitLabel: string;
  defaultScalePxPerUnit: number;
  defaultSnapToGrid: boolean;
  defaultShowGrid: boolean;
  defaultShowAutoLengths: boolean;
  defaultShowAutoAngles: boolean;
  defaultVertexLabelSet: 'arabic_classic' | 'arabic_math' | 'latin_upper';
  defaultVertexStyle?: 'normal' | 'subtle' | 'hidden';
  defaultStrokeColor: string;
  defaultQuestionType: QuestionType;
  defaultPrintWidth: 'compact' | 'medium' | 'wide';
  defaultGeometryPlacement?: GeometryPlacement;
}

export interface PlaneGeometryShapeRecord {
  id: string;
  teacherId: string;
  title: string;
  gradeBand: 'primary' | 'preparatory' | 'secondary' | 'general';
  category?: string;
  presetKey?: string;
  tags?: string[];
  scene: GeometryScene;
  linkedQuestionId?: string;
  linkedExamId?: string;
  previewPngUrl?: string;
  previewImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type PhysicsDomain =
  | 'dc_circuits'
  | 'ac_kirchhoff_bridges'
  | 'logic_gates'
  | 'optics_rays'
  | 'mechanics_forces'
  | 'em_waves';

export type PhysicsElementKind =
  | 'wire'
  | 'resistor'
  | 'variable_resistor'
  | 'battery'
  | 'ac_source'
  | 'switch_open'
  | 'switch_closed'
  | 'bulb'
  | 'ammeter'
  | 'voltmeter'
  | 'galvanometer'
  | 'capacitor'
  | 'inductor'
  | 'diode'
  | 'led'
  | 'ground'
  | 'logic_and'
  | 'logic_or'
  | 'logic_not'
  | 'logic_nand'
  | 'logic_nor'
  | 'logic_xor'
  | 'lens_convex'
  | 'lens_concave'
  | 'mirror_concave'
  | 'mirror_convex'
  | 'mirror_plane'
  | 'prism'
  | 'optical_axis'
  | 'ray_incident'
  | 'ray_virtual'
  | 'object_arrow'
  | 'image_arrow'
  | 'pulley'
  | 'mass_block'
  | 'spring'
  | 'inclined_plane'
  | 'vector_force'
  | 'solenoid'
  | 'magnetic_field_in'
  | 'magnetic_field_out'
  | 'wave_sine'
  | 'transformer'
  | 'fuse'
  | 'pendulum';

export interface PhysicsNode {
  id: string;
  x: number; // 0..540 canvas space
  y: number; // 0..340 canvas space
  label?: string;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
  showDot?: boolean;
}

export interface PhysicsElement {
  id: string;
  kind: PhysicsElementKind;
  fromId: string;
  toId: string;
  label?: string; // Symbol e.g. "R₁", "م₁"
  value?: number; // Numeric magnitude e.g. 12, 6, 150
  unit?: string; // e.g. "Ω", "V", "A", "μF", "N", "cm"
  color?: string;
  style?: 'solid' | 'dashed';
  arrowDirection?: 'none' | 'forward' | 'reverse';
  arrowLabel?: string; // e.g. "I₁"
  flip?: boolean;
  scale?: number; // Optional visual multiplier (0.5..2.0)
  labelDx?: number; // Free-drag caption X offset (px)
  labelDy?: number; // Free-drag caption Y offset (px)
  hideLabel?: boolean;
}

export interface PhysicsAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
  color?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  style?: 'plain' | 'badge' | 'formula';
  boxStyle?: 'none' | 'solid' | 'dashed';
  borderColor?: string;
  bgColor?: string;
  borderRadius?: number;
  padding?: number;
  align?: 'center' | 'start' | 'end';
}

export interface PhysicsScene {
  presetKey?: string;
  domain: PhysicsDomain;
  notationStandard: 'iec' | 'ieee';
  width: number;
  height: number;
  numeralMode: GeometryNumeralMode;
  showGrid?: boolean;
  showNodeDots?: boolean;
  showValues?: boolean;
  showCurrentArrows?: boolean;
  nodes: PhysicsNode[];
  elements: PhysicsElement[];
  annotations: PhysicsAnnotation[];
}

export interface PhysicsLibrarySettings {
  defaultNumeralMode: GeometryNumeralMode;
  defaultNotationStandard: 'iec' | 'ieee';
  defaultDomain: PhysicsDomain;
  defaultSnapToGrid: boolean;
  defaultShowGrid: boolean;
  defaultShowValues: boolean;
  defaultShowCurrentArrows: boolean;
  defaultStrokeColor: string;
  defaultQuestionType: QuestionType;
  defaultPrintWidth: 'compact' | 'medium' | 'wide';
  defaultPhysicsPlacement?: GeometryPlacement;
}

export interface PhysicsDiagramRecord {
  id: string;
  teacherId: string;
  title: string;
  domain: PhysicsDomain;
  gradeBand: 'preparatory' | 'secondary' | 'university' | 'general';
  category?: string;
  presetKey?: string;
  tags?: string[];
  scene: PhysicsScene;
  linkedQuestionId?: string;
  linkedExamId?: string;
  previewPngUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type ChemistryDomain =
  | 'organic_structures'
  | 'reactions_stoichiometry'
  | 'electrochemistry_labs'
  | 'atomic_bonding'
  | 'thermodynamics_kinetics';

export type ChemistryBondOrder =
  | 'single'
  | 'double'
  | 'triple'
  | 'aromatic'
  | 'dashed'
  | 'wedge'
  | 'dative'
  | 'ionic';

export interface ChemistryAtom {
  id: string;
  label: string;
  x: number;
  y: number;
  charge?: string;
  valence?: number;
  hiddenCarbon?: boolean;
  color?: string;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface ChemistryBond {
  id: string;
  fromId: string;
  toId: string;
  order: ChemistryBondOrder;
  color?: string;
  label?: string;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export type ChemistryArrowKind =
  | 'forward'
  | 'equilibrium'
  | 'resonance'
  | 'retrosynthesis'
  | 'no_reaction';

export interface ChemistryArrow {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: ChemistryArrowKind;
  aboveText?: string;
  belowText?: string;
  aboveDx?: number;
  aboveDy?: number;
  belowDx?: number;
  belowDy?: number;
  hideLabels?: boolean;
  color?: string;
}

export type ChemistryApparatusKind =
  | 'beaker'
  | 'erlenmeyer'
  | 'burette'
  | 'round_flask'
  | 'galvanic_cell'
  | 'burner'
  | 'bohr_atom'
  | 'enthalpy_curve'
  | 'electrolysis_cell'
  | 'distillation_unit'
  | 'test_tube_rack'
  | 'ph_meter_setup';

export interface ChemistryApparatus {
  id: string;
  kind: ChemistryApparatusKind;
  x: number;
  y: number;
  scale?: number;
  label?: string;
  subLabel?: string;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
  color?: string;
  liquidColor?: string;
  atomicNumber?: number;
}

export interface ChemistryAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
  color?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  boxStyle?: 'none' | 'solid' | 'dashed';
  borderColor?: string;
  bgColor?: string;
  borderRadius?: number;
  padding?: number;
}

export interface ChemistryScene {
  presetKey?: string;
  domain: ChemistryDomain;
  width: number;
  height: number;
  numeralMode: GeometryNumeralMode;
  showGrid?: boolean;
  showImplicitCarbons?: boolean;
  showBondAngles?: boolean;
  atoms: ChemistryAtom[];
  bonds: ChemistryBond[];
  arrows: ChemistryArrow[];
  apparatus: ChemistryApparatus[];
  annotations: ChemistryAnnotation[];
}

export interface ChemistryLibrarySettings {
  defaultNumeralMode: GeometryNumeralMode;
  defaultDomain: ChemistryDomain;
  defaultSnapToGrid: boolean;
  defaultShowGrid: boolean;
  defaultShowImplicitCarbons: boolean;
  defaultStrokeColor: string;
  defaultQuestionType: QuestionType;
  defaultPrintWidth: 'compact' | 'medium' | 'wide';
  defaultChemistryPlacement?: GeometryPlacement;
}

export interface ChemistryDiagramRecord {
  id: string;
  teacherId: string;
  title: string;
  domain: ChemistryDomain;
  gradeBand: 'preparatory' | 'secondary' | 'university' | 'general';
  category?: string;
  presetKey?: string;
  tags?: string[];
  scene: ChemistryScene;
  linkedQuestionId?: string;
  linkedExamId?: string;
  previewPngUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type AlgebraDomain =
  | 'foundations_arithmetic'
  | 'linear_equations_systems'
  | 'inequalities_intervals'
  | 'polynomials_functions'
  | 'complex_numbers_argand'
  | 'matrices_determinants'
  | 'sequences_conics';

export type AlgebraDiagramMode =
  | 'cartesian'
  | 'number_line'
  | 'argand_plane'
  | 'balance_scale'
  | 'matrix_panel'
  | 'function_table'
  | 'venn'
  | 'chart';

export interface AlgebraFunctionCurve {
  id: string;
  expression: string;
  label?: string;
  color: string;
  style: 'solid' | 'dashed';
  domainMin?: number;
  domainMax?: number;
  fillToAxis?: 'none' | 'above' | 'below';
  fillFromX?: number;
  fillToX?: number;
  fillColor?: string;
  showRoots?: boolean;
  showExtrema?: boolean;
  tangentAtX?: number;
  tangentColor?: string;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface AlgebraPoint {
  id: string;
  x: number;
  y: number;
  label?: string;
  kind: 'solid' | 'open' | 'root' | 'vertex' | 'origin';
  color?: string;
  showCoords?: boolean;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface AlgebraSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  style: 'solid' | 'dashed' | 'ray' | 'vector' | 'asymptote';
  color?: string;
  label?: string;
  arrowEnd?: boolean;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface AlgebraNumberLineInterval {
  id: string;
  from: number | null;
  to: number | null;
  fromInclusive: boolean;
  toInclusive: boolean;
  yOffset?: number;
  color?: string;
  label?: string;
}

export interface AlgebraInequalityRegion {
  id: string;
  expression: string;
  relation: 'lt' | 'lte' | 'gt' | 'gte';
  color?: string;
  label?: string;
}

export interface AlgebraVennConfig {
  sets: 2 | 3;
  universalLabel: string;
  labelA: string;
  labelB: string;
  labelC?: string;
  regionTextU?: string;
  regionTextA?: string;
  regionTextB?: string;
  regionTextAB?: string;
  regionTextC?: string;
  regionTextAC?: string;
  regionTextBC?: string;
  regionTextABC?: string;
  shadedRegions?: Array<'A' | 'B' | 'C' | 'AB' | 'AC' | 'BC' | 'ABC' | 'U'>;
  accentColor?: string;
}

export interface AlgebraBarItem {
  id: string;
  label: string;
  value: number;
  color?: string;
}

export interface AlgebraBellCurveConfig {
  mean: number;
  stdDev: number;
  shadeFromZ?: number;
  shadeToZ?: number;
  showStdMarkers?: boolean;
  label?: string;
}

export interface AlgebraMatrixBlock {
  id: string;
  title?: string;
  leftLabel?: string;
  scalarLeft?: string;
  brackets: 'square' | 'determinant' | 'round' | 'augmented';
  rows: string[][];
  operatorRight?: string;
  secondRows?: string[][];
  resultLabel?: string;
  resultRows?: string[][];
}

export interface AlgebraComplexNumber {
  id: string;
  re: number;
  im: number;
  label?: string;
  color?: string;
  showPolar?: boolean;
  showProjections?: boolean;
  showConjugate?: boolean;
  dashed?: boolean;
  labelDx?: number;
  labelDy?: number;
  hideLabel?: boolean;
}

export interface AlgebraNumberLineJump {
  id: string;
  from: number;
  to: number;
  label?: string;
  color?: string;
  arcDirection?: 'up' | 'down';
}

export interface AlgebraBalanceConfig {
  unknownSymbol: string;
  leftXCount: number;
  leftConst: number;
  rightXCount: number;
  rightConst: number;
  leftLabel?: string;
  rightLabel?: string;
  tilt: 'balanced' | 'left_heavy' | 'right_heavy';
  accentColor?: string;
}

export interface AlgebraFunctionTableConfig {
  title?: string;
  ruleLabel?: string;
  inputHeader: string;
  outputHeader: string;
  rows: Array<{ input: string; output: string }>;
  accentColor?: string;
}

export interface AlgebraAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
  color?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  boxStyle?: 'none' | 'solid' | 'dashed';
  borderColor?: string;
  bgColor?: string;
}

export interface AlgebraParameter {
  id: string;
  symbolAr: string;
  symbolEn: string;
  value: number;
  min: number;
  max: number;
  step: number;
}

export interface AlgebraScene {
  presetKey?: string;
  domain: AlgebraDomain;
  mode: AlgebraDiagramMode;
  width: number;
  height: number;
  numeralMode: GeometryNumeralMode;
  axisLang?: 'ar' | 'en';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  stepX: number;
  stepY: number;
  showGrid?: boolean;
  showAxes?: boolean;
  showAxisNumbers?: boolean;
  xAxisLabel?: string;
  yAxisLabel?: string;
  parameters?: AlgebraParameter[];
  functions: AlgebraFunctionCurve[];
  points: AlgebraPoint[];
  segments: AlgebraSegment[];
  intervals: AlgebraNumberLineInterval[];
  numberLineJumps?: AlgebraNumberLineJump[];
  inequalities?: AlgebraInequalityRegion[];
  complexNumbers?: AlgebraComplexNumber[];
  argandCircleRadius?: number;
  argandPolygonConnect?: boolean;
  balanceScale?: AlgebraBalanceConfig;
  functionTable?: AlgebraFunctionTableConfig;
  venn?: AlgebraVennConfig;
  chartBars?: AlgebraBarItem[];
  chartKind?: 'bar' | 'histogram' | 'bell_curve';
  bellCurve?: AlgebraBellCurveConfig;
  matrix?: AlgebraMatrixBlock;
  annotations: AlgebraAnnotation[];
}

export interface AlgebraLibrarySettings {
  defaultNumeralMode: GeometryNumeralMode;
  defaultDomain: AlgebraDomain;
  defaultAxisLang: 'ar' | 'en';
  defaultShowGrid: boolean;
  defaultShowAxisNumbers: boolean;
  defaultStrokeColor: string;
  defaultQuestionType: QuestionType;
  defaultPrintWidth: 'compact' | 'medium' | 'wide';
  defaultAlgebraPlacement?: GeometryPlacement;
}

export interface AlgebraDiagramRecord {
  id: string;
  teacherId: string;
  title: string;
  domain: AlgebraDomain;
  gradeBand: 'preparatory' | 'secondary' | 'university' | 'general';
  category?: string;
  presetKey?: string;
  tags?: string[];
  scene: AlgebraScene;
  linkedQuestionId?: string;
  linkedExamId?: string;
  previewPngUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AddonLibrary {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  usageGuideAr: string;
  usageGuideEn: string;
  targetAudienceAr: string;
  targetAudienceEn: string;
  iconName: string;
  version: string;
  category: 'math' | 'science' | 'languages' | 'humanities' | 'publishing';
  isAvailable: boolean;
  isFree: boolean;
  priceMonthly: number;
  featuresAr: string[];
  featuresEn: string[];
  installedCount?: number;
}

export interface TeacherCustomTemplate {
  id: string;
  teacherId: string;
  name: string;
  description?: string;
  language: AppLanguage;
  template: ExamTemplateConfig;
  createdAt: string;
  updatedAt: string;
}

export interface HeaderBox {
  id: string;
  side: 'right' | 'center' | 'left';
  label: string;
  value: string;
}

export interface StudentField {
  id: string;
  label: string;
  valueMode: 'blank_dots' | 'blank_boxes' | 'prefilled';
  prefilledValue?: string;
  width: 'third' | 'half' | 'full';
}

export type BorderFrameStyle =
  | 'classic_double'
  | 'academic_single'
  | 'modern_corner'
  | 'ornate_official'
  | 'top_bottom_accent'
  | 'shadow_official'
  | 'royal_double_box'
  | 'minimal_none'
  | 'corner_brackets'
  | 'header_rule_double'
  | 'ribbon_frame'
  | 'dotted_worksheet'
  | 'engraved_double'
  | 'inner_hairline_box'
  | 'editorial_rule_sides'
  | 'side_accent_bar'
  | 'harvard_classic_inset'
  | 'minimal_footer_rule';

export type HeaderLayoutStyle =
  | 'three_column'
  | 'boxed_table'
  | 'banner_top'
  | 'minimal_academic'
  | 'split_emblem'
  | 'sidebar_stripe'
  | 'oxford_ledger'
  | 'compact_two_up_bar'
  | 'crest_centered_framed'
  | 'dual_corner_cards'
  | 'certificate_ribbon_bar'
  | 'schedule_grid_header'
  | 'ministry_crest_ledger'
  | 'university_senate'
  | 'bilingual_split_bar'
  | 'clean_rubric_grid'
  | 'sovereign_crest_bar'
  | 'cambridge_editorial'
  | 'arabic_ministry_royal'
  | 'stem_lab_blueprint'
  | 'bilingual_dual_crest';

export type PaperGradingMode = 'in_paper' | 'external_sheet';
export type SectionDividerStyle = 'band' | 'underline' | 'boxed' | 'minimal';
export type HeaderAccentTone = 'classic_ink' | 'navy_academic' | 'emerald_heritage';

export type WatermarkStyle =
  | 'diagonal'
  | 'horizontal'
  | 'tiled_grid'
  | 'corner_stamp';

export type QuestionNumberStyle = 's_colon' | 'paren' | 'dot' | 'q_dot';

export type PageNumberStyle =
  | 'arabic_of'
  | 'english_of'
  | 'dashes'
  | 'parentheses'
  | 'simple';

export type AnswerLinesMode = 'default' | 'generous_lined' | 'grid_graph' | 'rubric_table';

export interface ExamTemplateConfig {
  examTitle: string;
  institutionName: string;
  confidentialityLabel: string;
  showInstitutionName?: boolean;
  showExamTitle?: boolean;
  showConfidentialityLabel?: boolean;
  showVersionBadge?: boolean;
  hideMasterCopyBadge?: boolean;
  customMasterBadgeText?: string;
  logoUrl?: string;
  headerBoxes: HeaderBox[];
  headerLayout?: HeaderLayoutStyle;
  headerAccentTone?: HeaderAccentTone;
  layoutColumns?: 1 | 2;
  questionNumberStyle?: QuestionNumberStyle;
  sectionDividerStyle?: SectionDividerStyle;
  showStudentBlock: boolean;
  studentFields: StudentField[];
  studentBoxCount?: number;
  studentBoxSize?: 'standard' | 'large';
  showInstructions: boolean;
  instructionsHtml: string;
  showConstantsStrip?: boolean;
  constantsStripTitle?: string;
  constantsStripText?: string;
  borderStyle: BorderFrameStyle;
  pageNumberStyle: PageNumberStyle;
  showWatermark: boolean;
  watermarkText: string;
  watermarkStyle?: WatermarkStyle;
  watermarkOpacity?: number;
  watermarkImageUrl?: string;
  showQrCode: boolean;
  showBarcode?: boolean;
  barcodeStyle?: 'square' | 'linear';
  barcodeCustomLabel?: string;
  paperGradingMode?: PaperGradingMode;
  hideQuestionMarks?: boolean;
  showBloomLevel?: boolean;
  marksGridPlacement?: 'top' | 'bottom';
  showExaminerMarksGrid?: boolean;
  showQuestionMarkBox?: boolean;
  answerLinesMode?: AnswerLinesMode;
  halfPageTwoUp?: boolean;
  antiCopyProtection?: boolean;
  sealedExamMode?: boolean;
  pageMarginMm?: 'narrow' | 'normal' | 'wide';
  geometryPrintSize?: 'compact' | 'medium' | 'wide';
  defaultQuestionImageSize?: QuestionImageSize;
  defaultOptionImageSize?: QuestionImageSize;
  fontFamily: 'ibm_plex' | 'amiri' | 'plus_jakarta';
  fontSizePt: number;
  maxQuestionsPerPage: number | null;
  footerRight: string;
  footerCenter: string;
  footerLeft: string;
  showFooterSignaturesOnLastPageOnly?: boolean;
  showClosingWishesOnLastPage?: boolean;
  closingWishesText?: string;
}

export interface ExamSection {
  id: string;
  title: string;
  instructions?: string;
  orderIndex: number;
}

export interface ExamFolder {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  gradeLevel: string;
  durationMinutes: number;
  totalMarks: number;
  language: AppLanguage;
  description: string;
  folderColor: string;
  sections: ExamSection[];
  template: ExamTemplateConfig;
  isLocked?: boolean;
  questionCount?: number;
  versionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type VersionNamingScheme = 'arabic_letters' | 'latin_letters' | 'numbers' | 'custom';
export type GenerationStrategy =
  | 'shuffle_questions'
  | 'shuffle_options'
  | 'parallel_bank'
  | 'hybrid';

export interface GenerationConfig {
  count: number;
  namingScheme: VersionNamingScheme;
  customLabels?: string[];
  strategy: GenerationStrategy;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  shufflePassageSubQuestions?: boolean;
  preserveDifficulty: boolean;
  preserveTotalMarks: boolean;
  preventRepeats: boolean;
  antiStreakGuard: boolean;
  keepPassageGroupsTogether: boolean;
  lockedQuestionIds?: string[];
  baseSeed?: string;
  allowExternalBankSubstitution?: boolean;
}

export interface AnswerKeyEntry {
  questionNumber: number;
  questionId: string;
  type: QuestionType;
  marks: number;
  correctLabel?: string; // e.g., "أ" or "B" or "صح"
  modelAnswerHtml: string;
  rubricHtml?: string;
  subAnswers?: Array<{
    subNumber: string;
    correctLabel?: string;
    modelAnswerHtml: string;
    marks: number;
  }>;
}

export interface ExamVersion {
  id: string;
  examId: string;
  teacherId: string;
  versionLabel: string; // e.g. "أ", "ب", "A", "B", "1"
  seed: number;
  integrityHash?: string;
  strategy: GenerationStrategy;
  questions: Question[];
  answerKey: AnswerKeyEntry[];
  totalMarks: number;
  difficultyBreakdown: Record<DifficultyLevel, number>;
  createdAt: string;
}

export interface ExamExportRecord {
  id: string;
  examId: string;
  teacherId: string;
  title: string;
  versionLabel: string;
  exportFormat: 'pdf' | 'docx' | 'print' | 'snapshot';
  templateName: string;
  templateSnapshot: ExamTemplateConfig;
  examLanguage: AppLanguage;
  durationMinutes: number;
  totalMarks: number;
  sections: ExamSection[];
  questions: Question[];
  answerKey?: AnswerKeyEntry[];
  seed?: number;
  integrityDigest: string;
  createdAt: string;
}

export type AcademicPresetKey =
  | 'arabic_school'
  | 'arabic_ministry'
  | 'university_academic'
  | 'azhar_official'
  | 'english_international'
  | 'british_igcse'
  | 'american_midterm'
  | 'compact_quiz'
  | 'lined_answer_booklet'
  | 'lab_practical_sheet'
  | 'split_comprehension'
  | 'oral_rubric_card'
  | 'math_geometry_sheet'
  | 'science_equations_paper'
  | 'primary_illustrated'
  | 'diagnostic_placement'
  | 'final_term_comprehensive'
  | 'english_listening_speaking'
  | 'preparatory_certificate_box'
  | 'secondary_bilingual_stem'
  | 'engineering_faculty_exam'
  | 'medical_osce_clinical'
  | 'law_humanities_essay'
  | 'arabic_grammar_literature'
  | 'quran_islamic_studies'
  | 'primary_colorful_friendly'
  | 'sat_act_american_standardized'
  | 'ap_college_board_frq'
  | 'ib_diploma_paper'
  | 'french_bac_section'
  | 'weekly_pop_quiz_compact'
  | 'monthly_evaluation_report'
  | 'thanawiya_general_official'
  | 'gulf_unified_ministry'
  | 'azhar_sharia_booklet'
  | 'arabic_bilingual_dual_header'
  | 'computer_science_coding'
  | 'social_studies_maps'
  | 'chemistry_organic_reactions'
  | 'economics_commerce_tables'
  | 'cambridge_a_level_structured'
  | 'oxford_ib_extended_essay'
  | 'german_abitur_stem'
  | 'digital_sat_print_module'
  | 'midterm_practical_hybrid'
  | 'final_revision_worksheet'
  | 'arabic_dual_column_exam'
  | 'arabic_compact_revision'
  | 'arabic_lined_strict_box'
  | 'arabic_official_evaluation'
  | 'arabic_oral_practical_combo'
  | 'bilingual_stem_grid'
  | 'english_formal_final'
  | 'english_double_column_mcq'
  | 'english_essay_booklet'
  | 'math_grid_coordinate_paper'
  | 'science_lab_observation'
  | 'language_translation_sheet'
  | 'primary_reading_writing'
  | 'omr_friendly_objective_sheet'
  | 'diagnostic_pre_post_test'
  | 'arabic_clean_minimal_no_border'
  | 'arabic_mirrored_split_header'
  | 'arabic_large_print_14pt'
  | 'arabic_two_up_fast_quiz'
  | 'arabic_double_col_sealed'
  | 'arabic_amiri_heritage_frame'
  | 'arabic_wide_margin_review'
  | 'arabic_shadow_ledger_exam'
  | 'arabic_accent_ribbon_quiz'
  | 'arabic_open_book_sheet'
  | 'arabic_oral_criteria_matrix'
  | 'arabic_answer_sheet_ruled_plus'
  | 'arabic_compact_three_field'
  | 'arabic_two_col_omr_grid'
  | 'english_clean_borderless_modern'
  | 'english_wide_margin_seminar'
  | 'english_large_print_13pt'
  | 'english_two_column_sealed_omr'
  | 'english_shadow_card_midterm'
  | 'english_banner_rubric_combo'
  | 'english_compact_half_sheet_drill'
  | 'english_graph_workbook_ltr'
  | 'english_dual_box_certificate'
  | 'bilingual_side_by_side_arabic'
  | 'stem_formula_grid_arabic'
  | 'coding_trace_two_col_ltr'
  | 'applied_data_tables_arabic'
  | 'case_analysis_ruled_arabic'
  | 'language_dictation_wide_ltr'
  | 'essentials_classic_rtl'
  | 'essentials_boxed_rtl'
  | 'essentials_banner_rtl'
  | 'essentials_minimal_rtl'
  | 'essentials_oxford_rtl'
  | 'essentials_split_emblem_rtl'
  | 'essentials_classic_ltr'
  | 'essentials_oxford_ltr'
  | 'corner_brackets_rtl'
  | 'corner_brackets_ltr'
  | 'sidebar_stripe_rtl'
  | 'sidebar_stripe_ltr'
  | 'ribbon_certificate_rtl'
  | 'ribbon_certificate_ltr'
  | 'dotted_worksheet_rtl'
  | 'dotted_worksheet_ltr'
  | 'header_rule_double_rtl'
  | 'header_rule_double_ltr'
  | 'split_emblem_booklet_rtl'
  | 'split_emblem_booklet_ltr'
  | 'two_up_compact_bar_rtl'
  | 'two_up_compact_bar_ltr'
  | 'external_sheet_classic_rtl'
  | 'external_sheet_boxed_rtl'
  | 'external_sheet_two_col_rtl'
  | 'external_sheet_minimal_rtl'
  | 'external_sheet_classic_ltr'
  | 'external_sheet_two_col_ltr'
  | 'crest_framed_formal_rtl'
  | 'crest_framed_external_ltr'
  | 'dual_corner_official_rtl'
  | 'dual_corner_official_ltr'
  | 'certificate_ribbon_formal_rtl'
  | 'certificate_ribbon_formal_ltr'
  | 'schedule_grid_pro_rtl'
  | 'schedule_grid_pro_ltr'
  | 'in_paper_navy_booklet_rtl'
  | 'in_paper_emerald_heritage_rtl'
  | 'in_paper_bottom_grid_rtl'
  | 'external_sheet_clean_no_marks_rtl'
  | 'in_paper_large_seat_booklet_rtl'
  | 'external_sheet_oxford_ltr'
  | 'in_paper_crest_amiri_rtl'
  | 'external_sheet_schedule_navy_rtl'
  | 'external_sheet_no_marks_boxed_rtl'
  | 'in_paper_two_col_modern_rtl'
  | 'in_paper_half_page_card_rtl'
  | 'external_sheet_half_page_quiz_rtl'
  | 'in_paper_oxford_ruled_rtl'
  | 'in_paper_grid_math_booklet_rtl'
  | 'in_paper_rubric_structured_rtl'
  | 'external_sheet_sealed_secret_rtl'
  | 'in_paper_sealed_committee_rtl'
  | 'in_paper_large_font_accessible_rtl'
  | 'external_sheet_banner_clean_rtl'
  | 'in_paper_split_emblem_emerald_rtl'
  | 'external_sheet_dual_corner_ltr'
  | 'in_paper_schedule_grid_ltr'
  | 'in_paper_crest_navy_ltr'
  | 'external_sheet_ribbon_clean_ltr'
  | 'in_paper_oxford_seminar_ltr'
  | 'in_paper_half_page_drill_ltr'
  | 'external_sheet_two_col_omr_ltr'
  | 'in_paper_grid_engineering_ltr'
  | 'in_paper_rubric_criteria_ltr'
  | 'external_sheet_minimal_audit_ltr'
  | 'engraved_official_rtl'
  | 'engraved_official_ltr'
  | 'inner_hairline_exam_rtl'
  | 'inner_hairline_exam_ltr'
  | 'editorial_sides_rtl'
  | 'editorial_sides_ltr'
  | 'side_accent_academy_rtl'
  | 'side_accent_academy_ltr'
  | 'harvard_inset_rtl'
  | 'harvard_inset_ltr'
  | 'minimal_footer_external_rtl'
  | 'minimal_footer_external_ltr'
  | 'balanced_three_per_page_rtl'
  | 'balanced_three_per_page_ltr'
  | 'two_per_page_detailed_rtl'
  | 'two_per_page_detailed_ltr'
  | 'physics_constants_official_rtl'
  | 'physics_constants_official_ltr'
  | 'science_lab_circuits_rtl'
  | 'science_lab_circuits_ltr'
  | 'geometry_proof_booklet_rtl'
  | 'geometry_proof_booklet_ltr'
  | 'ministerial_seal_barcode_rtl'
  | 'ministerial_seal_barcode_ltr'
  | 'stem_formula_booklet_rtl'
  | 'stem_formula_booklet_ltr'
  | 'bilingual_split_dual_rtl'
  | 'committee_compact_audit_rtl'
  | 'ministry_crest_official_rtl'
  | 'ministry_crest_official_ltr'
  | 'university_senate_honor_rtl'
  | 'university_senate_honor_ltr'
  | 'bilingual_split_executive_rtl'
  | 'bilingual_split_executive_ltr'
  | 'rubric_scorecard_assessment_rtl'
  | 'rubric_scorecard_assessment_ltr'
  | 'faculty_midterm_seal_rtl'
  | 'faculty_midterm_seal_ltr'
  | 'azhar_council_classic_rtl'
  | 'prep_stage_balanced_rtl'
  | 'secondary_control_secret_rtl'
  | 'international_ib_senate_ltr'
  | 'practical_lab_rubric_rtl'
  | 'external_sheet_senate_rtl'
  | 'sovereign_official_rtl'
  | 'sovereign_official_ltr'
  | 'sovereign_external_rtl'
  | 'sovereign_two_col_rtl'
  | 'cambridge_editorial_ltr'
  | 'cambridge_editorial_booklet_ltr'
  | 'cambridge_editorial_rtl'
  | 'royal_arabic_ministry_rtl'
  | 'royal_arabic_control_rtl'
  | 'royal_arabic_two_col_rtl'
  | 'stem_lab_blueprint_ltr'
  | 'stem_lab_blueprint_rtl'
  | 'stem_olympiad_compact_ltr'
  | 'bilingual_dual_crest_ar'
  | 'bilingual_dual_crest_en'
  | 'bilingual_dual_crest_external';

export type EssayPaperStyle = 'lined' | 'wide_lined' | 'grid_math' | 'blank_framed';

export type OmrItemAuditStatus =
  | 'correct'
  | 'wrong'
  | 'blank'
  | 'flagged_x'
  | 'flagged_multi'
  | 'flagged_ambiguous'
  | 'manual_resolved';

export interface GradedItemResult {
  key: string;
  numLabel: string;
  selectedLabel: string;
  correctLabel: string;
  isCorrect: boolean;
  marksEarned: number;
  marksMax: number;
  status?: OmrItemAuditStatus;
  flagReason?: string;
  confidence?: number;
}

export interface GradedSubmission {
  id: string;
  examId: string;
  teacherId: string;
  versionId: string;
  versionLabel: string;
  studentName: string;
  studentSeatNo: string;
  objectiveScore: number;
  objectiveMax: number;
  manualEssayScore: number;
  manualEssayMax: number;
  totalScore: number;
  totalMax: number;
  percentage: number;
  answers: Record<string, string>;
  itemResults: GradedItemResult[];
  gradedByMode: 'omr_scan' | 'quick_tap';
  flaggedReviewCount?: number;
  essayStatus?: 'not_applicable' | 'graded' | 'pending_manual';
  createdAt: string;
}

export interface TeacherPreferences {
  defaultExamLanguage: AppLanguage;
  presetKey: AcademicPresetKey;
  customTemplateId?: string;
  defaultInstitutionName: string;
  defaultLogoUrl?: string;
  defaultConfidentialityLabel: string;
  defaultHeaderLayout?: HeaderLayoutStyle;
  defaultHeaderAccentTone?: HeaderAccentTone;
  defaultSectionDividerStyle?: SectionDividerStyle;
  defaultQuestionNumberStyle?: QuestionNumberStyle;
  defaultPageMarginMm?: 'narrow' | 'normal' | 'wide';
  defaultGeometryPrintSize?: 'compact' | 'medium' | 'wide';
  defaultBorderStyle: BorderFrameStyle;
  defaultPageNumberStyle: PageNumberStyle;
  defaultFontFamily: ExamTemplateConfig['fontFamily'];
  defaultFontSizePt?: number;
  defaultLayoutColumns?: 1 | 2;
  defaultAnswerLinesMode?: AnswerLinesMode;
  defaultPaperGradingMode?: PaperGradingMode;
  defaultHideQuestionMarks?: boolean;
  defaultShowBloomLevel?: boolean;
  defaultShowInstitutionName?: boolean;
  defaultShowExamTitle?: boolean;
  defaultShowConfidentialityLabel?: boolean;
  defaultShowVersionBadge?: boolean;
  defaultMarksGridPlacement?: 'top' | 'bottom';
  defaultStudentBoxCount?: number;
  defaultStudentBoxSize?: 'standard' | 'large';
  defaultShowExaminerMarksGrid?: boolean;
  defaultShowQuestionMarkBox?: boolean;
  defaultAntiCopyProtection?: boolean;
  defaultSealedExamMode?: boolean;
  defaultShowStudentBlock: boolean;
  defaultShowQrCode: boolean;
  defaultShowBarcode?: boolean;
  defaultShowWatermark: boolean;
  defaultFooterRight: string;
  defaultFooterCenter: string;
  defaultFooterLeft: string;
  defaultShowFooterLastPageOnly?: boolean;
  defaultQuestionImageSize?: QuestionImageSize;
  defaultOptionImageSize?: QuestionImageSize;
  defaultQuestionType?: QuestionType;
  defaultBloomLevel?: BloomLevel;
  defaultDifficulty?: DifficultyLevel;
  autoSyncMcqModelAnswer?: boolean;
  requireBankSelection?: boolean;
  defaultMcqOptionCount?: 3 | 4 | 5;
  defaultMarksPerQuestion?: number;
  defaultAnswerSpaceLines?: number;
  defaultNumeralStyle?: 'arabic_indic' | 'western' | 'auto';
  defaultContentDir?: 'auto' | 'rtl' | 'ltr';
  defaultTranslationDirection?: 'auto' | 'en_to_ar' | 'ar_to_en';
  defaultHeaderBoxes?: HeaderBox[];
  defaultStudentFields?: StudentField[];
  librarySettings?: {
    plane_geometry?: PlaneGeometryLibrarySettings;
    physics_circuits?: PhysicsLibrarySettings;
    chemistry_organic?: ChemistryLibrarySettings;
    algebra_studio?: AlgebraLibrarySettings;
    booklets_studio?: import('./booklet').BookletLibrarySettings;
  };
  isSandbox?: boolean;
  sandboxCreatedAt?: string;
  sandboxCreatedBy?: string;
}

export interface UserProfile {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  institution: string;
  specialization: string;
  preferredLanguage: AppLanguage;
  status: AccountStatus;
  statusReason?: string;
  idImageUrl?: string;
  avatarUrl?: string;
  planId: string;
  subscriptionStatus: 'active' | 'trial' | 'expired';
  examCredits?: number;
  adminNotes?: string;
  installedLibraries?: string[];
  preferences?: TeacherPreferences;
  emailVerified?: boolean;
  emailVerifiedAt?: string;
  lastLoginAt?: string;
  createdAt: string;
}

export interface AuthTokenRecord {
  id: string;
  userId?: string;
  email: string;
  purpose: 'password_reset' | 'email_verify';
  tokenHash: string;
  attempts: number;
  expiresAt: string;
  consumedAt?: string;
  createdAt: string;
}

export interface Plan {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceMonthly: number;
  currency: string;
  maxExams: number;
  maxQuestions: number;
  maxQuestionBanks?: number;
  maxVersionsPerExam: number;
  allowDocxExport: boolean;
  allowCustomWatermark: boolean;
  isActive: boolean;
}

export interface Purchase {
  id: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  planId: string;
  planName: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: 'paid' | 'pending' | 'refunded';
  isMockCheckout: boolean;
  invoiceNumber: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface PlatformSettings {
  platformName: string;
  registrationOpen: boolean;
  requireAdminApproval: boolean;
  defaultPlanId: string;
  defaultPresetKey?: AcademicPresetKey;
  defaultPaperGradingMode?: PaperGradingMode;
  maintenanceBannerAr: string;
  maintenanceBannerEn: string;
  monetizationEnabled: boolean;
  freeLaunchMode?: boolean;
  payPerExamPrice?: number;
}

export type ThreatSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface BannedDeviceRecord {
  id: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  reason: string;
  triggerCategory: string;
  threatScore: number;
  actorUserId?: string;
  actorEmail?: string;
  bannedBy: 'auto_shield' | 'admin';
  expiresAt: string | null;
  blockedAttemptsCount: number;
  createdAt: string;
  lastSeenAt: string;
}

export interface ThreatEventRecord {
  id: string;
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  actorUserId?: string;
  actorEmail?: string;
  category: string;
  severity: ThreatSeverity;
  pointsAdded: number;
  cumulativeScore: number;
  path: string;
  method: string;
  details: string;
  actionTaken: 'logged' | 'terminated_session' | 'device_banned';
  createdAt: string;
}

