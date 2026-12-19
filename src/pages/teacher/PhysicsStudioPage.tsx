import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Blocks,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  CornerDownLeft,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Grid,
  Link2,
  Lock,
  Magnet,
  Maximize2,
  MousePointer2,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import { PhysicsSvgRenderer } from '../../components/PhysicsSvgRenderer';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SafeRichContent } from '../../components/SafeRichContent';
import { useApp } from '../../context/AppContext';
import {
  PHYSICS_PRESETS,
  PHYSICS_STAMP_BLOCKS,
  PHYSICS_SYMBOL_GLOSSARY,
  analyzePhysicsScene,
  applyPhysicsStampBlock,
  clonePhysicsScene,
  fitPhysicsSceneToCanvas,
  formatPhysicsNumber,
  getDefaultUnitForKind,
  localizePhysicsScene,
  renderPhysicsSceneToPngDataUrl,
  toArabicIndic,
} from '../../lib/physicsEngine';
import { buildDefaultPhysicsLibrarySettings } from '../../lib/templatePresets';
import type {
  DifficultyLevel,
  ExamFolder,
  GeometryNumeralMode,
  GeometryPlacement,
  PhysicsAnnotation,
  PhysicsDiagramRecord,
  PhysicsDomain,
  PhysicsElement,
  PhysicsElementKind,
  PhysicsNode,
  PhysicsScene,
  Question,
  QuestionBank,
  QuestionOption,
  QuestionType,
} from '../../types/exam';

interface PhysicsStudioPageProps {
  exams: ExamFolder[];
  banks?: QuestionBank[];
  initialEditQuestion?: Question | null;
  initialShapeId?: string | null;
  defaultExamId?: string;
  defaultBankId?: string;
  onBack: () => void;
  onQuestionInserted: (question: Question, targetExamId?: string) => void;
  onBankCreated?: (bank: QuestionBank) => void;
}

type StudioTool =
  | { mode: 'select' }
  | { mode: 'place_component'; kind: PhysicsElementKind }
  | { mode: 'place_annotation' };

const DOMAIN_META: Array<{ id: PhysicsDomain | 'all'; ar: string; en: string }> = [
  { id: 'all', ar: 'كل المجالات', en: 'All Domains' },
  { id: 'dc_circuits', ar: 'تيار مستمر وأوم', en: 'DC & Ohm’s Law' },
  { id: 'ac_kirchhoff_bridges', ar: 'كيرشوف وويتستون وRLC', en: 'Kirchhoff, Bridges & AC' },
  { id: 'logic_gates', ar: 'البوابات المنطقية', en: 'Digital Logic Gates' },
  { id: 'optics_rays', ar: 'البصريات والعدسات', en: 'Optics & Lenses' },
  { id: 'mechanics_forces', ar: 'الميكانيكا والقوى', en: 'Mechanics & Forces' },
  { id: 'em_waves', ar: 'المغناطيسية والموجات', en: 'EM & Waves' },
];

const COMPONENT_PALETTE: Array<{
  groupAr: string;
  groupEn: string;
  items: Array<{ kind: PhysicsElementKind; ar: string; en: string; defaultLabelAr: string; defaultLabelEn: string; defaultVal?: number }>;
}> = [
  {
    groupAr: 'أسلاك ومفاتيح ومصادر',
    groupEn: 'Wires, Switches & Sources',
    items: [
      { kind: 'wire', ar: 'سلك توصيل', en: 'Wire', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'battery', ar: 'بطارية مستمرة', en: 'DC Battery', defaultLabelAr: 'ق.د.ك', defaultLabelEn: 'EMF', defaultVal: 12 },
      { kind: 'ac_source', ar: 'مصدر متردد', en: 'AC Source', defaultLabelAr: 'متردد', defaultLabelEn: 'AC', defaultVal: 220 },
      { kind: 'switch_open', ar: 'مفتاح مفتوح', en: 'Open Switch', defaultLabelAr: 'مفتاح', defaultLabelEn: 'K' },
      { kind: 'switch_closed', ar: 'مفتاح مغلق', en: 'Closed Switch', defaultLabelAr: 'مفتاح', defaultLabelEn: 'K' },
      { kind: 'ground', ar: 'أرضي', en: 'Ground', defaultLabelAr: '', defaultLabelEn: '' },
    ],
  },
  {
    groupAr: 'عناصر وأجهزة قياس',
    groupEn: 'Passives & Meters',
    items: [
      { kind: 'resistor', ar: 'مقاومة ثابتة', en: 'Resistor', defaultLabelAr: 'م', defaultLabelEn: 'R', defaultVal: 6 },
      { kind: 'variable_resistor', ar: 'ريوستات متغير', en: 'Rheostat', defaultLabelAr: 'م_م', defaultLabelEn: 'Rv', defaultVal: 10 },
      { kind: 'bulb', ar: 'مصباح كهربائي', en: 'Lamp Bulb', defaultLabelAr: 'مصباح', defaultLabelEn: 'Lamp', defaultVal: 12 },
      { kind: 'ammeter', ar: 'أميتر (A)', en: 'Ammeter', defaultLabelAr: 'أميتر', defaultLabelEn: 'A' },
      { kind: 'voltmeter', ar: 'فولتميتر (V)', en: 'Voltmeter', defaultLabelAr: 'فولتميتر', defaultLabelEn: 'V' },
      { kind: 'galvanometer', ar: 'جلفانوميتر (G)', en: 'Galvanometer', defaultLabelAr: 'جلفانو', defaultLabelEn: 'G', defaultVal: 20 },
      { kind: 'capacitor', ar: 'مكثف كهربائي', en: 'Capacitor', defaultLabelAr: 'مكثف', defaultLabelEn: 'C', defaultVal: 20 },
      { kind: 'inductor', ar: 'ملف حث', en: 'Inductor', defaultLabelAr: 'ملف', defaultLabelEn: 'L', defaultVal: 0.2 },
      { kind: 'transformer', ar: 'محول كهربائي', en: 'Transformer', defaultLabelAr: 'N₁:N₂', defaultLabelEn: 'N1:N2' },
      { kind: 'fuse', ar: 'منصهر أمان', en: 'Safety Fuse', defaultLabelAr: 'منصهر', defaultLabelEn: 'Fuse', defaultVal: 5 },
      { kind: 'diode', ar: 'وصلة ثنائية', en: 'Diode', defaultLabelAr: 'D', defaultLabelEn: 'D' },
      { kind: 'led', ar: 'ثنائي ضوئي', en: 'LED', defaultLabelAr: 'LED', defaultLabelEn: 'LED' },
    ],
  },
  {
    groupAr: 'بوابات منطقية رقمية',
    groupEn: 'Logic Gates',
    items: [
      { kind: 'logic_and', ar: 'بوابة AND', en: 'AND Gate', defaultLabelAr: 'AND', defaultLabelEn: 'AND' },
      { kind: 'logic_or', ar: 'بوابة OR', en: 'OR Gate', defaultLabelAr: 'OR', defaultLabelEn: 'OR' },
      { kind: 'logic_not', ar: 'بوابة NOT', en: 'NOT Gate', defaultLabelAr: 'NOT', defaultLabelEn: 'NOT' },
      { kind: 'logic_nand', ar: 'بوابة NAND', en: 'NAND Gate', defaultLabelAr: 'NAND', defaultLabelEn: 'NAND' },
      { kind: 'logic_nor', ar: 'بوابة NOR', en: 'NOR Gate', defaultLabelAr: 'NOR', defaultLabelEn: 'NOR' },
      { kind: 'logic_xor', ar: 'بوابة XOR', en: 'XOR Gate', defaultLabelAr: 'XOR', defaultLabelEn: 'XOR' },
    ],
  },
  {
    groupAr: 'بصريات وأشعة',
    groupEn: 'Optics & Rays',
    items: [
      { kind: 'optical_axis', ar: 'محور أصلي', en: 'Optical Axis', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'lens_convex', ar: 'عدسة محدبة', en: 'Convex Lens', defaultLabelAr: 'ب', defaultLabelEn: 'F', defaultVal: 10 },
      { kind: 'lens_concave', ar: 'عدسة مقعرة', en: 'Concave Lens', defaultLabelAr: 'ب', defaultLabelEn: 'F', defaultVal: 10 },
      { kind: 'mirror_concave', ar: 'مرآة مقعرة', en: 'Concave Mirror', defaultLabelAr: 'ب', defaultLabelEn: 'F', defaultVal: 10 },
      { kind: 'mirror_convex', ar: 'مرآة محدبة', en: 'Convex Mirror', defaultLabelAr: 'ب', defaultLabelEn: 'F', defaultVal: 10 },
      { kind: 'mirror_plane', ar: 'مرآة مستوية', en: 'Plane Mirror', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'prism', ar: 'منشور ثلاثي', en: 'Glass Prism', defaultLabelAr: 'A=60°', defaultLabelEn: 'A=60°' },
      { kind: 'ray_incident', ar: 'شعاع ضوئي', en: 'Light Ray', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'ray_virtual', ar: 'امتداد تقديري', en: 'Virtual Ray', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'object_arrow', ar: 'سهم الجسم', en: 'Object Arrow', defaultLabelAr: 'جسم', defaultLabelEn: 'Object', defaultVal: 16 },
      { kind: 'image_arrow', ar: 'سهم الصورة', en: 'Image Arrow', defaultLabelAr: 'صورة', defaultLabelEn: 'Image' },
    ],
  },
  {
    groupAr: 'ميكانيكا ومغناطيسية وموجات',
    groupEn: 'Mechanics, EM & Waves',
    items: [
      { kind: 'vector_force', ar: 'متجه قوة', en: 'Force Vector', defaultLabelAr: 'ق', defaultLabelEn: 'F', defaultVal: 25 },
      { kind: 'mass_block', ar: 'كتلة (صندوق)', en: 'Mass Block', defaultLabelAr: 'ك', defaultLabelEn: 'm', defaultVal: 5 },
      { kind: 'pulley', ar: 'بكرة ملساء', en: 'Pulley', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'spring', ar: 'زنبرك حلزوني', en: 'Spring', defaultLabelAr: 'ثابت ك', defaultLabelEn: 'k', defaultVal: 200 },
      { kind: 'pendulum', ar: 'بندول بسيط', en: 'Pendulum', defaultLabelAr: 'ل', defaultLabelEn: 'L', defaultVal: 90 },
      { kind: 'inclined_plane', ar: 'مستوى مائل', en: 'Inclined Plane', defaultLabelAr: '', defaultLabelEn: '', defaultVal: 30 },
      { kind: 'solenoid', ar: 'ملف لولبي', en: 'Solenoid', defaultLabelAr: 'N=200', defaultLabelEn: 'N=200' },
      { kind: 'magnetic_field_in', ar: 'مجال للداخل (×)', en: 'B-Field In (×)', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'magnetic_field_out', ar: 'مجال للخارج (•)', en: 'B-Field Out (•)', defaultLabelAr: '', defaultLabelEn: '' },
      { kind: 'wave_sine', ar: 'موجة جيبية', en: 'Sine Wave', defaultLabelAr: 'تردد', defaultLabelEn: 'f', defaultVal: 50 },
    ],
  },
];

function stripPhysicsHtmlPlain(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function ensurePhysicsRichHtml(val?: string): string {
  const s = (val || '').trim();
  if (!s) return '';
  if (/<[a-z][\s\S]*>/i.test(s)) return s;
  return `<p>${s.replace(/\n/g, '<br/>')}</p>`;
}

const PHYSICS_COLOR_SWATCHES: Array<{ hex: string; ar: string; en: string }> = [
  { hex: '#0f172a', ar: 'أسود داكن', en: 'Ink Black' },
  { hex: '#dc2626', ar: 'أحمر (موجب / شعاع)', en: 'Crimson Red' },
  { hex: '#1d4ed8', ar: 'أزرق (تيار / سالب)', en: 'Cobalt Blue' },
  { hex: '#047857', ar: 'أخضر (توصيل / أرضي)', en: 'Emerald Green' },
  { hex: '#d97706', ar: 'كهرماني (إضاءة)', en: 'Amber Gold' },
  { hex: '#7c3aed', ar: 'بنفسجي (متردد)', en: 'Violet Purple' },
  { hex: '#64748b', ar: 'رمادي (مرجع)', en: 'Slate Gray' },
];

export const PhysicsStudioPage: React.FC<PhysicsStudioPageProps> = ({
  exams,
  banks = [],
  initialEditQuestion,
  initialShapeId,
  defaultExamId,
  defaultBankId,
  onBack,
  onQuestionInserted,
  onBankCreated,
}) => {
  const { language, user, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const requireBank = user?.preferences?.requireBankSelection !== false;
  const autoSyncMcqAnswer = user?.preferences?.autoSyncMcqModelAnswer !== false;

  const defaultAuthoringLang: 'ar' | 'en' =
    user?.preferences?.defaultExamLanguage || user?.preferredLanguage || language;

  const libCfg = useMemo(() => {
    const saved = user?.preferences?.librarySettings?.physics_circuits;
    return saved || buildDefaultPhysicsLibrarySettings(defaultAuthoringLang);
  }, [user?.preferences?.librarySettings?.physics_circuits, defaultAuthoringLang]);

  const initialPreset = useMemo(
    () =>
      PHYSICS_PRESETS.find((p) => p.domain === libCfg.defaultDomain) ||
      PHYSICS_PRESETS[0],
    [libCfg.defaultDomain]
  );

  const [scene, setScene] = useState<PhysicsScene>(() => {
    const base = clonePhysicsScene(initialPreset.scene);
    base.notationStandard = libCfg.defaultNotationStandard || 'iec';
    base.showGrid = libCfg.defaultShowGrid ?? true;
    base.showValues = libCfg.defaultShowValues ?? true;
    base.showCurrentArrows = libCfg.defaultShowCurrentArrows ?? true;
    return localizePhysicsScene(base, libCfg.defaultNumeralMode);
  });

  const [history, setHistory] = useState<PhysicsScene[]>([]);
  const [redoStack, setRedoStack] = useState<PhysicsScene[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [leftTab, setLeftTab] = useState<'tools' | 'saved'>('tools');
  const [showPresetsDrawer, setShowPresetsDrawer] = useState<boolean>(false);
  const [showQuickInsertBar, setShowQuickInsertBar] = useState<boolean>(false);
  const [domainFilter, setDomainFilter] = useState<PhysicsDomain | 'all'>('all');
  const [presetSearch, setPresetSearch] = useState('');
  const [paletteSearch, setPaletteSearch] = useState('');
  const [savedSearch, setSavedSearch] = useState('');

  const [tool, setTool] = useState<StudioTool>({ mode: 'select' });
  const [snapToGrid, setSnapToGrid] = useState<boolean>(libCfg.defaultSnapToGrid ?? true);
  const [orthoSnap, setOrthoSnap] = useState<boolean>(true);
  const [activeColor, setActiveColor] = useState<string>(libCfg.defaultStrokeColor || '#0f172a');
  const [activeLineStyle, setActiveLineStyle] = useState<'solid' | 'dashed'>('solid');
  const [continuousChain, setContinuousChain] = useState<boolean>(true);
  const [lBendWire, setLBendWire] = useState<boolean>(false);
  const [showGlossaryModal, setShowGlossaryModal] = useState<boolean>(false);
  const [pendingFromNodeId, setPendingFromNodeId] = useState<string | null>(null);
  const [hoverCursor, setHoverCursor] = useState<{ x: number; y: number } | null>(null);
  const dragBaseSceneRef = useRef<PhysicsScene | null>(null);

  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);

  // Double-click quick edit modal
  const [editModal, setEditModal] = useState<
    | { kind: 'element'; id: string; label: string; valueStr: string; unit: string; arrowDirection: 'none' | 'forward' | 'reverse'; arrowLabel: string; color: string; flip: boolean }
    | { kind: 'node'; id: string; label: string; showDot: boolean }
    | {
        kind: 'annotation';
        id: string;
        text: string;
        color: string;
        fontSize: number;
        fontWeight: 'bold' | 'normal';
        boxStyle: 'none' | 'solid' | 'dashed';
        borderColor: string;
        bgColor: string;
        borderRadius: number;
        padding: number;
      }
    | null
  >(null);

  // Saved Library Diagrams
  const [savedShapes, setSavedShapes] = useState<PhysicsDiagramRecord[]>([]);
  const [diagramTitle, setDiagramTitle] = useState<string>(isAr ? initialPreset.titleAr : initialPreset.titleEn);
  const [editingShapeId, setEditingShapeId] = useState<string | null>(null);
  const [savingShape, setSavingShape] = useState(false);

  // Atomic Exam Question Composer State
  const [localBanks, setLocalBanks] = useState<QuestionBank[]>(banks);
  useEffect(() => {
    setLocalBanks(banks);
  }, [banks]);
  const [quickBankOpen, setQuickBankOpen] = useState(false);
  const [quickBankTitle, setQuickBankTitle] = useState('');
  const [creatingBank, setCreatingBank] = useState(false);

  const [targetDestination, setTargetDestination] = useState<'exam' | 'bank'>(
    defaultBankId && !defaultExamId ? 'bank' : exams.length > 0 ? 'exam' : 'bank'
  );
  const [targetExamId, setTargetExamId] = useState<string>(defaultExamId || exams[0]?.id || '');
  const [targetBankId, setTargetBankId] = useState<string>(defaultBankId || banks[0]?.id || '');
  useEffect(() => {
    if (!targetBankId && localBanks.length > 0) {
      setTargetBankId(localBanks[0].id);
    }
  }, [localBanks, targetBankId]);
  const [targetSectionId, setTargetSectionId] = useState<string>(exams[0]?.sections[0]?.id || '');
  const [qType, setQType] = useState<QuestionType>(libCfg.defaultQuestionType || 'mathematics');
  const [qMarks, setQMarks] = useState<number>(5);
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('medium');
  const [physicsPlacement, setPhysicsPlacement] = useState<GeometryPlacement>(
    libCfg.defaultPhysicsPlacement || 'below'
  );
  const [stemHtml, setStemHtml] = useState<string>(
    ensurePhysicsRichHtml(isAr ? initialPreset.suggestedStemAr : initialPreset.suggestedStemEn)
  );
  const [modelAnswerHtml, setModelAnswerHtml] = useState<string>(
    ensurePhysicsRichHtml(isAr ? initialPreset.suggestedModelAnswerAr : initialPreset.suggestedModelAnswerEn)
  );
  const [rubricHtml, setRubricHtml] = useState<string>('');
  const [mcqOptions, setMcqOptions] = useState<QuestionOption[]>([
    { id: 'po1', textHtml: defaultAuthoringLang === 'ar' ? '<p>٢ أمبير</p>' : '<p>2 A</p>', isCorrect: false },
    { id: 'po2', textHtml: defaultAuthoringLang === 'ar' ? '<p>٤ أمبير</p>' : '<p>4 A</p>', isCorrect: false },
    { id: 'po3', textHtml: defaultAuthoringLang === 'ar' ? '<p>٦ أمبير</p>' : '<p>6 A</p>', isCorrect: false },
    { id: 'po4', textHtml: defaultAuthoringLang === 'ar' ? '<p>١٢ أمبير</p>' : '<p>12 A</p>', isCorrect: false },
  ]);
  const [lockOptionOrder, setLockOptionOrder] = useState<boolean>(
    initialEditQuestion ? Boolean(initialEditQuestion.lockOptionOrder) : true
  );
  const [langOverride, setLangOverride] = useState<'ar' | 'en' | null>(
    initialEditQuestion?.language || null
  );
  const [insertingQuestion, setInsertingQuestion] = useState(false);

  const studioTargetExam = targetDestination === 'exam' ? exams.find((ex) => ex.id === targetExamId) : undefined;
  const studioTargetBank = targetDestination === 'bank' ? localBanks.find((b) => b.id === targetBankId) : undefined;
  const studioLang: 'ar' | 'en' =
    langOverride ||
    studioTargetExam?.language ||
    studioTargetBank?.language ||
    user?.preferences?.defaultExamLanguage ||
    (scene.numeralMode === 'arabic_indic' ? 'ar' : 'en');
  const studioDir: 'rtl' | 'ltr' = studioLang === 'en' ? 'ltr' : 'rtl';

  const commitScene = useCallback((next: PhysicsScene) => {
    setScene((prev) => {
      setHistory((h) => [...h.slice(-24), clonePhysicsScene(prev)]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const last = h[h.length - 1];
      setScene((curr) => {
        setRedoStack((r) => [clonePhysicsScene(curr), ...r.slice(0, 24)]);
        return last;
      });
      return h.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const [first, ...rest] = r;
      setScene((curr) => {
        setHistory((h) => [...h.slice(-24), clonePhysicsScene(curr)]);
        return first;
      });
      return rest;
    });
  }, []);

  const loadSavedShapes = useCallback(async () => {
    try {
      const res = await apiFetch<{ shapes: PhysicsDiagramRecord[] }>('/api/physics-shapes');
      setSavedShapes(res.shapes || []);
    } catch {
      // silent if none yet
    }
  }, [apiFetch]);

  useEffect(() => {
    loadSavedShapes();
  }, [loadSavedShapes]);

  // Hydrate when editing existing question or opening saved diagram
  useEffect(() => {
    if (initialEditQuestion?.physicsScene) {
      setScene(clonePhysicsScene(initialEditQuestion.physicsScene));
      setEditingShapeId(initialEditQuestion.physicsShapeId || null);
      setQType(initialEditQuestion.type);
      setQMarks(initialEditQuestion.marks);
      setQDifficulty(initialEditQuestion.difficulty);
      setPhysicsPlacement(initialEditQuestion.physicsPlacement || 'below');
      setStemHtml(ensurePhysicsRichHtml(initialEditQuestion.stemHtml));
      setModelAnswerHtml(ensurePhysicsRichHtml(initialEditQuestion.modelAnswerHtml));
      setRubricHtml(ensurePhysicsRichHtml(initialEditQuestion.rubricHtml || ''));
      if (initialEditQuestion.options && initialEditQuestion.options.length > 0) {
        setMcqOptions(initialEditQuestion.options);
      }
      setLockOptionOrder(Boolean(initialEditQuestion.lockOptionOrder));
      setLangOverride(initialEditQuestion.language || null);
      if (initialEditQuestion.examId) {
        setTargetDestination('exam');
        setTargetExamId(initialEditQuestion.examId);
      } else if (initialEditQuestion.bankId) {
        setTargetDestination('bank');
        setTargetBankId(initialEditQuestion.bankId);
      }
      if (initialEditQuestion.sectionId) setTargetSectionId(initialEditQuestion.sectionId);
    }
  }, [initialEditQuestion]);

  useEffect(() => {
    if (!initialShapeId || savedShapes.length === 0) return;
    const found = savedShapes.find((s) => s.id === initialShapeId);
    if (found) {
      setScene(clonePhysicsScene(found.scene));
      setDiagramTitle(found.title);
      setEditingShapeId(found.id);
    }
  }, [initialShapeId, savedShapes]);

  useEffect(() => {
    const ex = exams.find((e) => e.id === targetExamId);
    if (ex && ex.sections.length > 0 && !ex.sections.some((s) => s.id === targetSectionId)) {
      setTargetSectionId(ex.sections[0].id);
    }
  }, [targetExamId, exams, targetSectionId]);

  const analysis = useMemo(() => analyzePhysicsScene(scene), [scene]);

  const handleLoadPreset = (presetKey: string) => {
    const found = PHYSICS_PRESETS.find((p) => p.key === presetKey);
    if (!found) return;
    const localized = localizePhysicsScene(found.scene, scene.numeralMode);
    localized.notationStandard = scene.notationStandard;
    localized.showGrid = scene.showGrid;
    localized.showValues = scene.showValues;
    localized.showCurrentArrows = scene.showCurrentArrows;
    commitScene(localized);
    setDiagramTitle(isAr ? found.titleAr : found.titleEn);
    setEditingShapeId(null);
    setSelectedElementId(null);
    setSelectedNodeId(null);
    setSelectedAnnotationId(null);
    setPendingFromNodeId(null);
    setStemHtml(ensurePhysicsRichHtml(isAr ? found.suggestedStemAr : found.suggestedStemEn));
    setModelAnswerHtml(
      ensurePhysicsRichHtml(isAr ? found.suggestedModelAnswerAr : found.suggestedModelAnswerEn)
    );
  };

  const handleStartBlankCanvas = () => {
    commitScene({
      domain: domainFilter === 'all' ? 'dc_circuits' : domainFilter,
      notationStandard: scene.notationStandard,
      width: 540,
      height: 340,
      numeralMode: scene.numeralMode,
      showGrid: true,
      showNodeDots: true,
      showValues: true,
      showCurrentArrows: true,
      nodes: [],
      elements: [],
      annotations: [],
    });
    setDiagramTitle(isAr ? 'مخطط فيزيائي جديد' : 'Custom Physics Schematic');
    setEditingShapeId(null);
    setSelectedElementId(null);
    setSelectedNodeId(null);
    setSelectedAnnotationId(null);
    setPendingFromNodeId(null);
    setLeftTab('tools');
    setTool({ mode: 'place_component', kind: 'resistor' });
  };

  const handleToggleNumeralMode = (mode: GeometryNumeralMode) => {
    commitScene(localizePhysicsScene(scene, mode));
  };

  const findPaletteMeta = (kind: PhysicsElementKind) => {
    for (const grp of COMPONENT_PALETTE) {
      const m = grp.items.find((i) => i.kind === kind);
      if (m) return m;
    }
    return null;
  };

  const handlePlaceBetweenNodes = (
    fromId: string,
    toId: string,
    kind: PhysicsElementKind,
    nextNodes: PhysicsNode[],
    options?: { keepChain?: boolean }
  ) => {
    const meta = findPaletteMeta(kind);
    const isIndic = scene.numeralMode === 'arabic_indic';
    const countSame = scene.elements.filter((e) => e.kind === kind).length + 1;
    const baseSym = meta ? (isIndic ? meta.defaultLabelAr : meta.defaultLabelEn) : '';
    const numberedKinds: PhysicsElementKind[] = ['resistor', 'variable_resistor', 'battery', 'capacitor', 'inductor', 'vector_force', 'mass_block'];
    const numStr = isIndic ? toArabicIndic(countSame) : String(countSame);
    const numberedLabel =
      baseSym && numberedKinds.includes(kind)
        ? baseSym.length > 1 && isIndic
          ? `${baseSym} ${numStr}`
          : `${baseSym}${numStr}`
        : baseSym;

    const next = clonePhysicsScene(scene);
    next.nodes = nextNodes;

    const fromNode = nextNodes.find((n) => n.id === fromId);
    const toNode = nextNodes.find((n) => n.id === toId);
    const isLBendEligible =
      lBendWire &&
      (kind === 'wire' || kind === 'ray_incident' || kind === 'ray_virtual') &&
      fromNode &&
      toNode &&
      Math.abs(fromNode.x - toNode.x) >= 16 &&
      Math.abs(fromNode.y - toNode.y) >= 16;

    if (isLBendEligible && fromNode && toNode) {
      const cornerId = `n_${Date.now().toString(36)}_c_${Math.random().toString(36).slice(2, 5)}`;
      const cornerNode: PhysicsNode = { id: cornerId, x: toNode.x, y: fromNode.y, showDot: false };
      next.nodes.push(cornerNode);
      const id1 = `el_${Date.now().toString(36)}_1_${Math.random().toString(36).slice(2, 5)}`;
      const id2 = `el_${Date.now().toString(36)}_2_${Math.random().toString(36).slice(2, 5)}`;
      next.elements.push(
        { id: id1, kind, fromId, toId: cornerId, color: activeColor, style: activeLineStyle },
        { id: id2, kind, fromId: cornerId, toId, color: activeColor, style: activeLineStyle }
      );
      commitScene(next);
      setSelectedElementId(id2);
    } else {
      const newEl: PhysicsElement = {
        id: `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        kind,
        fromId,
        toId,
        label: numberedLabel || undefined,
        value: meta?.defaultVal,
        unit: meta?.defaultVal !== undefined ? getDefaultUnitForKind(kind, scene.numeralMode) : undefined,
        color: activeColor || libCfg.defaultStrokeColor || '#0f172a',
        style: activeLineStyle,
      };
      next.elements.push(newEl);
      commitScene(next);
      setSelectedElementId(newEl.id);
    }

    const canChain =
      Boolean(options?.keepChain ?? continuousChain) &&
      kind !== 'magnetic_field_in' &&
      kind !== 'magnetic_field_out' &&
      fromId !== toId;
    setPendingFromNodeId(canChain ? toId : null);
  };

  const handleReverseElementTerminals = (elementId: string) => {
    const next = clonePhysicsScene(scene);
    next.elements = next.elements.map((e) =>
      e.id === elementId ? { ...e, fromId: e.toId, toId: e.fromId } : e
    );
    commitScene(next);
  };

  const handleDuplicateElement = (elementId: string) => {
    const src = scene.elements.find((e) => e.id === elementId);
    if (!src) return;
    const a = scene.nodes.find((n) => n.id === src.fromId);
    const b = scene.nodes.find((n) => n.id === src.toId);
    if (!a || !b) return;
    const shiftY = a.y + 40 < scene.height - 20 ? 40 : -40;
    const n1Id = `n_${Date.now().toString(36)}_d1`;
    const n2Id = `n_${Date.now().toString(36)}_d2`;
    const next = clonePhysicsScene(scene);
    next.nodes.push(
      { id: n1Id, x: a.x, y: a.y + shiftY, showDot: a.showDot },
      ...(src.fromId === src.toId ? [] : [{ id: n2Id, x: b.x, y: b.y + shiftY, showDot: b.showDot }])
    );
    const clonedEl: PhysicsElement = {
      ...src,
      id: `el_${Date.now().toString(36)}_dup`,
      fromId: n1Id,
      toId: src.fromId === src.toId ? n1Id : n2Id,
    };
    next.elements.push(clonedEl);
    commitScene(next);
    setSelectedElementId(clonedEl.id);
  };

  const openAnnotationEditor = (ann: PhysicsAnnotation) => {
    setEditModal({
      kind: 'annotation',
      id: ann.id,
      text: ann.text,
      color: ann.color || '#0f172a',
      fontSize: ann.fontSize || 12,
      fontWeight: ann.fontWeight === 'normal' ? 'normal' : 'bold',
      boxStyle: ann.boxStyle || (ann.style === 'badge' ? 'solid' : 'none'),
      borderColor: ann.borderColor || '#0f172a',
      bgColor: ann.bgColor || (ann.style === 'badge' ? '#f8fafc' : 'transparent'),
      borderRadius: ann.borderRadius ?? 6,
      padding: ann.padding ?? 8,
    });
  };

  const handleCanvasClick = (pt: { x: number; y: number }) => {
    if (tool.mode === 'place_annotation') {
      const newAnn: PhysicsAnnotation = {
        id: `ann_${Date.now().toString(36)}`,
        x: pt.x,
        y: pt.y,
        text: isAr ? 'نص توضيحي' : 'Text Note',
        color: '#0f172a',
        fontSize: 12,
        fontWeight: 'bold',
        boxStyle: 'solid',
        borderColor: '#0f172a',
        bgColor: '#ffffff',
        borderRadius: 6,
        padding: 8,
        style: 'plain',
      };
      const next = clonePhysicsScene(scene);
      next.annotations.push(newAnn);
      commitScene(next);
      setSelectedAnnotationId(newAnn.id);
      openAnnotationEditor(newAnn);
      return;
    }

    if (tool.mode === 'place_component') {
      const singleNodeKinds: PhysicsElementKind[] = ['magnetic_field_in', 'magnetic_field_out'];
      if (singleNodeKinds.includes(tool.kind)) {
        const nodeId = `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        const nextNodes = [...scene.nodes, { id: nodeId, x: pt.x, y: pt.y }];
        handlePlaceBetweenNodes(nodeId, nodeId, tool.kind, nextNodes, { keepChain: false });
        return;
      }

      const existingNear = scene.nodes.find((n) => Math.hypot(n.x - pt.x, n.y - pt.y) <= 14);
      const clickedNodeId = existingNear?.id || `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const updatedNodes = existingNear
        ? [...scene.nodes]
        : [...scene.nodes, { id: clickedNodeId, x: pt.x, y: pt.y, showDot: false }];

      if (!pendingFromNodeId) {
        if (!existingNear) {
          const next = clonePhysicsScene(scene);
          next.nodes = updatedNodes;
          commitScene(next);
        }
        setPendingFromNodeId(clickedNodeId);
        return;
      }

      if (pendingFromNodeId === clickedNodeId) {
        setPendingFromNodeId(null);
        return;
      }
      // If connecting back to an already-existing node (loop closure), stop chaining automatically
      handlePlaceBetweenNodes(pendingFromNodeId, clickedNodeId, tool.kind, updatedNodes, {
        keepChain: continuousChain && !existingNear,
      });
      return;
    }

    setSelectedElementId(null);
    setSelectedNodeId(null);
    setSelectedAnnotationId(null);
    setPendingFromNodeId(null);
  };

  const handleQuickPlaceSegment = (fromPt: { x: number; y: number }, toPt: { x: number; y: number }) => {
    if (tool.mode !== 'place_component') return;
    if (Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y) < 12) return;
    const singleNodeKinds: PhysicsElementKind[] = ['magnetic_field_in', 'magnetic_field_out'];
    if (singleNodeKinds.includes(tool.kind)) {
      const nodeId = `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      handlePlaceBetweenNodes(nodeId, nodeId, tool.kind, [...scene.nodes, { id: nodeId, x: fromPt.x, y: fromPt.y }], { keepChain: false });
      return;
    }

    const updatedNodes = [...scene.nodes];
    const nearA = updatedNodes.find((n) => Math.hypot(n.x - fromPt.x, n.y - fromPt.y) <= 14);
    const idA = nearA?.id || `n_${Date.now().toString(36)}_a_${Math.random().toString(36).slice(2, 5)}`;
    if (!nearA) updatedNodes.push({ id: idA, x: fromPt.x, y: fromPt.y, showDot: false });

    const nearB = updatedNodes.find((n) => n.id !== idA && Math.hypot(n.x - toPt.x, n.y - toPt.y) <= 14);
    const idB = nearB?.id || `n_${Date.now().toString(36)}_b_${Math.random().toString(36).slice(2, 5)}`;
    if (!nearB) updatedNodes.push({ id: idB, x: toPt.x, y: toPt.y, showDot: false });

    handlePlaceBetweenNodes(idA, idB, tool.kind, updatedNodes, { keepChain: continuousChain && !nearB });
  };

  const handleSelectNodeOnCanvas = (nodeId: string) => {
    if (tool.mode === 'place_component') {
      const singleNodeKinds: PhysicsElementKind[] = ['magnetic_field_in', 'magnetic_field_out'];
      if (singleNodeKinds.includes(tool.kind)) return;
      if (!pendingFromNodeId) {
        setPendingFromNodeId(nodeId);
        return;
      }
      if (pendingFromNodeId === nodeId) {
        setPendingFromNodeId(null);
        return;
      }
      handlePlaceBetweenNodes(pendingFromNodeId, nodeId, tool.kind, scene.nodes, { keepChain: false });
      return;
    }
    setSelectedNodeId(nodeId);
    setSelectedElementId(null);
    setSelectedAnnotationId(null);
  };

  const captureDragBase = () => {
    if (!dragBaseSceneRef.current) {
      dragBaseSceneRef.current = clonePhysicsScene(scene);
    }
  };

  const handleDragCommit = () => {
    const base = dragBaseSceneRef.current;
    dragBaseSceneRef.current = null;
    if (!base) return;
    setHistory((h) => [...h.slice(-24), base]);
    setRedoStack([]);
  };

  const handleMoveNode = (nodeId: string, x: number, y: number) => {
    captureDragBase();
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, x, y } : n)),
    }));
  };

  const handleMoveElementLabel = (elementId: string, dx: number, dy: number) => {
    captureDragBase();
    const clampedDx = Math.max(-240, Math.min(240, Math.round(dx)));
    const clampedDy = Math.max(-240, Math.min(240, Math.round(dy)));
    setScene((prev) => ({
      ...prev,
      elements: prev.elements.map((e) => (e.id === elementId ? { ...e, labelDx: clampedDx, labelDy: clampedDy } : e)),
    }));
  };

  const handleMoveNodeLabel = (nodeId: string, dx: number, dy: number) => {
    captureDragBase();
    const clampedDx = Math.max(-240, Math.min(240, Math.round(dx)));
    const clampedDy = Math.max(-240, Math.min(240, Math.round(dy)));
    setScene((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, labelDx: clampedDx, labelDy: clampedDy } : n)),
    }));
  };

  const handleMoveAnnotation = (annId: string, x: number, y: number) => {
    captureDragBase();
    setScene((prev) => ({
      ...prev,
      annotations: prev.annotations.map((a) => (a.id === annId ? { ...a, x, y } : a)),
    }));
  };

  const handleDeleteElementLabel = (elementId: string) => {
    const next = clonePhysicsScene(scene);
    next.elements = next.elements.map((e) => (e.id === elementId ? { ...e, hideLabel: true } : e));
    commitScene(next);
  };

  const handleDeleteNodeLabel = (nodeId: string) => {
    const next = clonePhysicsScene(scene);
    next.nodes = next.nodes.map((n) => (n.id === nodeId ? { ...n, hideLabel: true } : n));
    commitScene(next);
  };

  const handleDeleteAnnotation = (annId: string) => {
    const next = clonePhysicsScene(scene);
    next.annotations = next.annotations.filter((a) => a.id !== annId);
    if (selectedAnnotationId === annId) setSelectedAnnotationId(null);
    commitScene(next);
  };

  const handleInsertQuickTextBox = (framed: boolean) => {
    const offset = (scene.annotations.length % 4) * 20;
    const newAnn: PhysicsAnnotation = {
      id: `ann_${Date.now().toString(36)}`,
      x: 270,
      y: 65 + offset,
      text: isAr ? 'ملاحظة أو معادلة' : 'Text Note',
      color: '#0f172a',
      fontSize: 12,
      fontWeight: 'bold',
      boxStyle: framed ? 'solid' : 'none',
      borderColor: '#0f172a',
      bgColor: framed ? '#ffffff' : 'transparent',
      borderRadius: 6,
      padding: 8,
      style: 'plain',
    };
    const next = clonePhysicsScene(scene);
    next.annotations.push(newAnn);
    commitScene(next);
    setSelectedAnnotationId(newAnn.id);
    setSelectedElementId(null);
    setSelectedNodeId(null);
    openAnnotationEditor(newAnn);
  };

  const handleInsertStampBlock = (blockId: string) => {
    const next = applyPhysicsStampBlock(scene, blockId);
    commitScene(next);
    notify(isAr ? 'تم إدراج الوحدة الجاهزة على اللوحة' : 'Inserted building block onto canvas', 'success');
  };

  const handleRotateScene90 = () => {
    const cx = scene.width / 2;
    const cy = scene.height / 2;
    const next = clonePhysicsScene(scene);
    next.nodes = next.nodes.map((n) => {
      const dx = n.x - cx;
      const dy = n.y - cy;
      return {
        ...n,
        x: Math.max(20, Math.min(scene.width - 20, Math.round(cx - dy))),
        y: Math.max(20, Math.min(scene.height - 20, Math.round(cy + dx))),
      };
    });
    next.annotations = next.annotations.map((a) => {
      const dx = a.x - cx;
      const dy = a.y - cy;
      return {
        ...a,
        x: Math.max(24, Math.min(scene.width - 24, Math.round(cx - dy))),
        y: Math.max(20, Math.min(scene.height - 20, Math.round(cy + dx))),
      };
    });
    commitScene(next);
  };

  const handleUpdateAnnotationInline = (annId: string, patch: Partial<PhysicsAnnotation>) => {
    const next = clonePhysicsScene(scene);
    next.annotations = next.annotations.map((a) => (a.id === annId ? { ...a, ...patch } : a));
    commitScene(next);
  };

  const handleResetSelectedLabelPos = () => {
    if (selectedElementId) {
      handleUpdateElementInline(selectedElementId, { labelDx: 0, labelDy: 0 });
    } else if (selectedNodeId) {
      const next = clonePhysicsScene(scene);
      next.nodes = next.nodes.map((n) => (n.id === selectedNodeId ? { ...n, labelDx: 0, labelDy: 0 } : n));
      commitScene(next);
    }
  };

  const openElementEditor = (elementId: string) => {
    const el = scene.elements.find((e) => e.id === elementId);
    if (!el) return;
    setEditModal({
      kind: 'element',
      id: el.id,
      label: el.label || '',
      valueStr: typeof el.value === 'number' ? String(el.value) : '',
      unit: el.unit || getDefaultUnitForKind(el.kind, scene.numeralMode),
      arrowDirection: el.arrowDirection || 'none',
      arrowLabel: el.arrowLabel || '',
      color: el.color || '#0f172a',
      flip: Boolean(el.flip),
    });
  };

  const handleUpdateElementInline = (elementId: string, patch: Partial<PhysicsElement>) => {
    const next = clonePhysicsScene(scene);
    next.elements = next.elements.map((e) => (e.id === elementId ? { ...e, ...patch } : e));
    commitScene(next);
  };

  const handleToggleSwitchElement = (elementId: string) => {
    const el = scene.elements.find((e) => e.id === elementId);
    if (!el || (el.kind !== 'switch_open' && el.kind !== 'switch_closed')) return;
    handleUpdateElementInline(elementId, {
      kind: el.kind === 'switch_open' ? 'switch_closed' : 'switch_open',
    });
  };

  const handleDeleteSelected = useCallback(() => {
    if (selectedElementId) {
      const next = clonePhysicsScene(scene);
      next.elements = next.elements.filter((e) => e.id !== selectedElementId);
      commitScene(next);
      setSelectedElementId(null);
    } else if (selectedNodeId) {
      const next = clonePhysicsScene(scene);
      next.nodes = next.nodes.filter((n) => n.id !== selectedNodeId);
      next.elements = next.elements.filter((e) => e.fromId !== selectedNodeId && e.toId !== selectedNodeId);
      commitScene(next);
      setSelectedNodeId(null);
    } else if (selectedAnnotationId) {
      const next = clonePhysicsScene(scene);
      next.annotations = next.annotations.filter((a) => a.id !== selectedAnnotationId);
      commitScene(next);
      setSelectedAnnotationId(null);
    }
  }, [selectedElementId, selectedNodeId, selectedAnnotationId, scene, commitScene]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (editModal) {
        if (e.key === 'Escape') setEditModal(null);
        return;
      }
      if (e.key === 'Escape') {
        setPendingFromNodeId(null);
        setTool({ mode: 'select' });
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId || selectedNodeId || selectedAnnotationId) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedElementId) {
        e.preventDefault();
        handleDuplicateElement(selectedElementId);
      } else if (e.key.toLowerCase() === 'r' && selectedElementId && !e.ctrlKey && !e.metaKey) {
        const el = scene.elements.find((x) => x.id === selectedElementId);
        if (el) {
          const next = clonePhysicsScene(scene);
          next.elements = next.elements.map((x) => (x.id === el.id ? { ...x, flip: !x.flip } : x));
          commitScene(next);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editModal, selectedElementId, selectedNodeId, selectedAnnotationId, scene, commitScene, handleDeleteSelected, handleUndo, handleRedo]);

  const handleSaveModalEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    const next = clonePhysicsScene(scene);
    if (editModal.kind === 'element') {
      const parsedVal = editModal.valueStr.trim() === '' ? undefined : Number(editModal.valueStr);
      next.elements = next.elements.map((el) =>
        el.id === editModal.id
          ? {
              ...el,
              label: editModal.label.trim() || undefined,
              value: parsedVal !== undefined && Number.isFinite(parsedVal) ? parsedVal : undefined,
              unit: editModal.unit.trim() || undefined,
              arrowDirection: editModal.arrowDirection,
              arrowLabel: editModal.arrowLabel.trim() || undefined,
              color: editModal.color,
              flip: editModal.flip,
            }
          : el
      );
    } else if (editModal.kind === 'node') {
      next.nodes = next.nodes.map((n) =>
        n.id === editModal.id ? { ...n, label: editModal.label.trim() || undefined, showDot: editModal.showDot } : n
      );
    } else if (editModal.kind === 'annotation') {
      next.annotations = next.annotations.map((a) =>
        a.id === editModal.id
          ? {
              ...a,
              text: editModal.text.trim() ? editModal.text : a.text,
              color: editModal.color,
              fontSize: editModal.fontSize,
              fontWeight: editModal.fontWeight,
              boxStyle: editModal.boxStyle,
              borderColor: editModal.borderColor,
              bgColor: editModal.bgColor,
              borderRadius: editModal.borderRadius,
              padding: editModal.padding,
              style: 'plain',
            }
          : a
      );
    }
    commitScene(next);
    setEditModal(null);
  };

  const handleSaveToPhysicsLibrary = async () => {
    if (!diagramTitle.trim()) {
      notify(isAr ? 'اكتب عنواناً للمخطط قبل الحفظ.' : 'Please enter a schematic title.', 'error');
      return;
    }
    setSavingShape(true);
    try {
      const payload = {
        title: diagramTitle.trim(),
        domain: scene.domain,
        gradeBand: 'secondary',
        presetKey: scene.presetKey,
        scene,
      };
      const res = editingShapeId
        ? await apiFetch<{ shape: PhysicsDiagramRecord }>(`/api/physics-shapes/${editingShapeId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ shape: PhysicsDiagramRecord }>('/api/physics-shapes', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      setEditingShapeId(res.shape.id);
      await loadSavedShapes();
      notify(isAr ? 'تم حفظ المخطط الفيزيائي في مكتبتك الخاصة' : 'Schematic saved to your Physics Library', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSavingShape(false);
    }
  };

  const handleDownloadPng = async () => {
    const png = await renderPhysicsSceneToPngDataUrl(scene);
    if (!png) {
      notify(isAr ? 'تعذر تصدير الصورة.' : 'Failed to export PNG.', 'error');
      return;
    }
    const a = document.createElement('a');
    a.href = png;
    a.download = `${(diagramTitle || 'physics_schematic').replace(/\s+/g, '_')}.png`;
    a.click();
  };

  const handleQuickCreateBank = async () => {
    const title = quickBankTitle.trim();
    if (!title) {
      notify(isAr ? 'أدخل اسم بنك الأسئلة الجديد.' : 'Enter a bank name.', 'error');
      return;
    }
    setCreatingBank(true);
    try {
      const res = await apiFetch<{ bank: QuestionBank }>('/api/question-banks', {
        method: 'POST',
        body: JSON.stringify({ title, subject: isAr ? 'الفيزياء' : 'Physics', language: isAr ? 'ar' : 'en' }),
      });
      setLocalBanks((prev) => [res.bank, ...prev]);
      setTargetBankId(res.bank.id);
      setQuickBankTitle('');
      setQuickBankOpen(false);
      onBankCreated?.(res.bank);
      notify(isAr ? 'تم إنشاء بنك الأسئلة واختياره.' : 'Bank created and selected.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create bank', 'error');
    } finally {
      setCreatingBank(false);
    }
  };

  const syncPhysicsMcqModelAnswer = (nextOpts: QuestionOption[], qTypeVal: QuestionType) => {
    if (!autoSyncMcqAnswer) return;
    if (!['mcq_single', 'mcq_multi', 'mcq_justify'].includes(qTypeVal)) return;
    const isArAnswer = studioLang === 'ar';
    const letters = isArAnswer ? ['أ', 'ب', 'ج', 'د', 'هـ', 'و'] : ['A', 'B', 'C', 'D', 'E', 'F'];
    const picked = nextOpts
      .map((o, idx) => ({ o, idx }))
      .filter((x) => x.o.isCorrect)
      .map((x) => {
        const plain = stripPhysicsHtmlPlain(x.o.textHtml);
        return `(${letters[x.idx] || x.idx + 1})${plain ? ` ${plain}` : ''}`;
      });
    if (picked.length > 0) {
      setModelAnswerHtml(
        isArAnswer
          ? `<p>الإجابة الصحيحة: ${picked.join(' ، ')}</p>`
          : `<p>Correct answer: ${picked.join(', ')}</p>`
      );
    }
  };

  const handleInsertIntoExam = async () => {
    if (!stripPhysicsHtmlPlain(stemHtml) || !stripPhysicsHtmlPlain(modelAnswerHtml)) {
      notify(isAr ? 'نص السؤال ونموذج الإجابة إلزاميان.' : 'Question stem and model answer are required.', 'error');
      return;
    }
    const targetExam = targetDestination === 'exam' ? exams.find((ex) => ex.id === targetExamId) : undefined;
    if (targetDestination === 'exam' && !targetExam) {
      notify(isAr ? 'اختر مجلد الامتحان الهدف أولاً.' : 'Select a target exam folder.', 'error');
      return;
    }
    if (targetExam?.isLocked) {
      notify(isAr ? 'مجلد الامتحان الهدف مقفول حالياً.' : 'Target exam folder is locked.', 'error');
      return;
    }
    if (targetDestination === 'bank' && requireBank && !targetBankId) {
      notify(isAr ? 'اختر بنك الأسئلة الهدف أو أنشئ بنكاً جديداً أولاً.' : 'Select or create a target question bank first.', 'error');
      return;
    }
    const isMcq = qType === 'mcq_single' || qType === 'mcq_multi' || qType === 'mcq_justify';
    if (isMcq && !mcqOptions.some((o) => o.isCorrect)) {
      notify(isAr ? 'حدّد الاختيار الصحيح في سؤال الاختيار من متعدد.' : 'Mark at least one correct choice.', 'error');
      return;
    }

    setInsertingQuestion(true);
    try {
      // Save/update diagram record first so physicsShapeId binds reliably
      let linkedShapeId = editingShapeId;
      try {
        const shapeRes = editingShapeId
          ? await apiFetch<{ shape: PhysicsDiagramRecord }>(`/api/physics-shapes/${editingShapeId}`, {
              method: 'PUT',
              body: JSON.stringify({ title: diagramTitle.trim() || 'Physics Diagram', scene }),
            })
          : await apiFetch<{ shape: PhysicsDiagramRecord }>('/api/physics-shapes', {
              method: 'POST',
              body: JSON.stringify({
                title: diagramTitle.trim() || 'Physics Diagram',
                domain: scene.domain,
                gradeBand: 'secondary',
                presetKey: scene.presetKey,
                scene,
              }),
            });
        linkedShapeId = shapeRes.shape.id;
        setEditingShapeId(linkedShapeId);
      } catch {
        // still allow direct scene attachment
      }

      const showRubric = !['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(qType);
      const payload: Partial<Question> = {
        examId: targetExam ? targetExam.id : undefined,
        bankId: targetDestination === 'bank' ? targetBankId || undefined : undefined,
        sectionId: targetExam ? targetSectionId || targetExam.sections[0]?.id : undefined,
        type: qType,
        stemHtml: ensurePhysicsRichHtml(stemHtml),
        modelAnswerHtml: ensurePhysicsRichHtml(modelAnswerHtml),
        rubricHtml: showRubric && stripPhysicsHtmlPlain(rubricHtml) ? ensurePhysicsRichHtml(rubricHtml) : undefined,
        marks: Number(qMarks) || 1,
        difficulty: qDifficulty,
        bloomLevel: 'apply',
        subject: targetExam?.subject || studioTargetBank?.subject || (studioLang === 'ar' ? 'الفيزياء' : 'Physics'),
        gradeLevel: targetExam?.gradeLevel || studioTargetBank?.gradeLevel || '',
        language: studioLang,
        tags: [scene.domain, diagramTitle.trim()].filter(Boolean),
        options: isMcq
          ? mcqOptions.map((o) => ({ ...o, textHtml: ensurePhysicsRichHtml(o.textHtml) }))
          : undefined,
        lockOptionOrder: isMcq ? lockOptionOrder : undefined,
        physicsShapeId: linkedShapeId || undefined,
        physicsPlacement,
        physicsScene: clonePhysicsScene(scene),
        answerSpaceLines: qType === 'mcq_single' || qType === 'mcq_multi' || qType === 'true_false' ? 0 : qType === 'mcq_justify' ? 1 : 4,
      };

      const res = initialEditQuestion
        ? await apiFetch<{ question: Question }>(`/api/questions/${initialEditQuestion.id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ question: Question }>('/api/questions', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      notify(
        targetExam
          ? isAr
            ? `تم إدراج السؤال الفيزيائي في «${targetExam.title}»`
            : `Inserted physics question into "${targetExam.title}"`
          : isAr
          ? 'تم حفظ السؤال الفيزيائي في بنك الأسئلة'
          : 'Saved physics question to Question Bank',
        'success'
      );
      onQuestionInserted(res.question, targetExam?.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Insert failed', 'error');
    } finally {
      setInsertingQuestion(false);
    }
  };

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    return PHYSICS_PRESETS.filter((p) => {
      if (domainFilter !== 'all' && p.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        p.titleAr.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.subtitleAr.toLowerCase().includes(q) ||
        p.subtitleEn.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, presetSearch]);

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-5 pb-14">
      {/* Top Frosted Native Toolbar */}
      <div className="native-toolbar rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <BackIcon className="w-4 h-4" />
            <span>{isAr ? 'رجوع' : 'Back'}</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h1 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-white">
                {isAr ? 'استوديو الفيزياء والدوائر الكهربائية والبصريات' : 'Physics, Circuits & Optics Lab Studio'}
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? 'تصميم تفاعلي للدوائر بالمعيارين IEC و IEEE، تحليل لحظي للقيم، وإدراج مباشر في الورقة الرسمية A4'
                : 'Interactive IEC/IEEE schematic CAD with live nodal circuit / optics / force solver & A4 binding'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGlossaryModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/80 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 hover:bg-sky-100 whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{isAr ? 'دليل الرموز (عربي ↔ إنجليزي)' : 'Symbol Key (AR ↔ EN)'}</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            title={isAr ? 'تراجع' : 'Undo'}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            title={isAr ? 'إعادة' : 'Redo'}
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRotateScene90}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isAr ? 'تدوير المخطط ٩٠°' : 'Rotate Schematic 90°'}
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => commitScene(fitPhysicsSceneToCanvas(scene))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'ضبط وتوسيط' : 'Fit View'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            disabled={savingShape}
            onClick={handleSaveToPhysicsLibrary}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50 whitespace-nowrap shrink-0 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingShape ? '...' : isAr ? 'حفظ في المكتبة' : 'Save Schematic'}</span>
          </button>
        </div>
      </div>

      {/* Live Scientific Solver Ribbon (Adaptive Swiss Card) */}
      <div className="surface-card border-sky-200/80 dark:border-sky-900 bg-gradient-to-l from-sky-50/70 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-600/10 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                {isAr ? 'المحلل الفيزيائي المباشر (التيار والجهد والمحصلة والمعوقة)' : 'Live Physics Solver (Circuit / AC RLC / Optics / Forces)'}
              </div>
              <div className="text-xs sm:text-sm font-mono tabular-nums font-bold text-sky-900 dark:text-sky-200 truncate">
                {isAr ? analysis.summaryAr : analysis.summaryEn}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums shrink-0">
            {analysis.mode === 'dc_circuit' && analysis.validClosedCircuit && (
              <>
                {analysis.equivalentResistanceOhm !== undefined && (
                  <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500">Req: </span>
                    <strong className="text-slate-900 dark:text-white">{formatPhysicsNumber(analysis.equivalentResistanceOhm, scene.numeralMode)} Ω</strong>
                  </div>
                )}
                <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500">I: </span>
                  <strong className="text-emerald-700 dark:text-emerald-400">{formatPhysicsNumber(analysis.totalCurrentA ?? 0, scene.numeralMode)} A</strong>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500">P: </span>
                  <strong className="text-amber-700 dark:text-amber-300">{formatPhysicsNumber(analysis.totalPowerW ?? 0, scene.numeralMode)} W</strong>
                </div>
              </>
            )}
            {analysis.mode === 'ac_circuit' && analysis.acImpedanceOhm !== undefined && (
              <>
                <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500">Z: </span>
                  <strong className="text-sky-700 dark:text-sky-300">{formatPhysicsNumber(analysis.acImpedanceOhm, scene.numeralMode)} Ω</strong>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500">Irms: </span>
                  <strong className="text-emerald-700 dark:text-emerald-400">{formatPhysicsNumber(analysis.totalCurrentA ?? 0, scene.numeralMode)} A</strong>
                </div>
                {analysis.acResonanceHz !== undefined && (
                  <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-500">f₀: </span>
                    <strong className="text-indigo-700 dark:text-indigo-300">{formatPhysicsNumber(analysis.acResonanceHz, scene.numeralMode)} Hz</strong>
                  </div>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                const branchLines =
                  analysis.elementBreakdown && analysis.elementBreakdown.length > 0
                    ? '<br/>' +
                      analysis.elementBreakdown
                        .map((b) => `${b.label}: I=${b.currentA}A, V=${b.voltageV}V, P=${b.powerW}W`)
                        .join(' | ')
                    : '';
                setModelAnswerHtml(`<p>${isAr ? analysis.summaryAr : analysis.summaryEn}${branchLines}</p>`);
                notify(isAr ? 'تم نقل حساب المحلل وتفاصيل الفروع إلى نموذج الإجابة' : 'Solver readout copied to Model Answer', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-sans font-bold whitespace-nowrap shrink-0 shadow-sm"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isAr ? 'نسخ الناتج لنموذج الإجابة' : 'Copy Result to Key'}</span>
            </button>
          </div>
        </div>

        {/* DC Branch-by-Branch Current & Voltage Chips */}
        {analysis.mode === 'dc_circuit' && analysis.validClosedCircuit && analysis.elementBreakdown && analysis.elementBreakdown.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-sky-200/60 dark:border-slate-800 text-[11px] font-mono tabular-nums">
            <span className="font-sans font-bold text-slate-500 me-1">
              {isAr ? 'تفصيل الفروع:' : 'Branches:'}
            </span>
            {analysis.elementBreakdown.map((b) => (
              <span
                key={b.id}
                className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <strong className="text-sky-700 dark:text-sky-300">{b.label}</strong>: I={formatPhysicsNumber(b.currentA, scene.numeralMode)}A · V={formatPhysicsNumber(b.voltageV, scene.numeralMode)}V · P={formatPhysicsNumber(b.powerW, scene.numeralMode)}W
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Curriculum Presets & Quick-Insert Control Header */}
      <div className="surface-card rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {isAr
                ? `مكتبة المخططات الفيزيائية الجاهزة (${PHYSICS_PRESETS.length})`
                : `Physics Presets Library (${PHYSICS_PRESETS.length})`}
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-semibold truncate max-w-[220px]">
              {diagramTitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                handleStartBlankCanvas();
                setShowPresetsDrawer(false);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {isAr ? 'رسم حر من الصفر' : 'Draw From Scratch'}
            </button>
            <button
              type="button"
              onClick={() => setShowQuickInsertBar((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showQuickInsertBar
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              {showQuickInsertBar ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {isAr
                ? showQuickInsertBar
                  ? 'إخفاء الإدراج السريع'
                  : `إدراج سريع للوحدات (${PHYSICS_STAMP_BLOCKS.length})`
                : showQuickInsertBar
                ? 'Hide Quick Insert'
                : `Quick Insert (${PHYSICS_STAMP_BLOCKS.length})`}
            </button>
            <button
              type="button"
              onClick={() => setShowPresetsDrawer((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showPresetsDrawer
                  ? 'bg-sky-700 text-white border-sky-700'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-sky-500'
              }`}
            >
              {showPresetsDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {isAr
                ? showPresetsDrawer
                  ? 'إغلاق معرض القوالب'
                  : 'تصفح القوالب الجاهزة'
                : showPresetsDrawer
                ? 'Close Presets'
                : 'Browse Presets'}
            </button>
          </div>
        </div>

        {showPresetsDrawer && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث: أوم، كيرشوف، محول، بندول، عدسة...' : 'Search: Ohm, Kirchhoff, transformer...'}
                  className="ps-8 pe-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 w-72"
                />
                {presetSearch && (
                  <button
                    type="button"
                    onClick={() => setPresetSearch('')}
                    className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DOMAIN_META.map((dm) => (
                  <button
                    key={dm.id}
                    type="button"
                    onClick={() => setDomainFilter(dm.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      domainFilter === dm.id
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? dm.ar : dm.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {filteredPresets.map((preset) => {
                const active = scene.presetKey === preset.key;
                const previewScene = localizePhysicsScene(preset.scene, scene.numeralMode);
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => handleLoadPreset(preset.key)}
                    className={`shrink-0 w-[200px] text-start p-2 rounded-xl border transition-colors flex flex-col gap-1.5 ${
                      active
                        ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-sky-400'
                    }`}
                  >
                    <div className="w-full h-[76px] rounded-lg border border-slate-200 bg-white overflow-hidden pointer-events-none">
                      <PhysicsSvgRenderer scene={previewScene} className="w-full h-full object-contain" />
                    </div>
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {isAr ? preset.titleAr : preset.titleEn}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {isAr ? preset.subtitleAr : preset.subtitleEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Asymmetric Split Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT CONTROL DECK: Scratch CAD Tools & Saved Diagrams */}
        <div className="lg:col-span-4 surface-card overflow-hidden flex flex-col">
          <div className="p-2 border-b border-slate-200/80 dark:border-slate-800">
            <div className="native-segmented w-full grid grid-cols-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLeftTab('tools')}
                className={leftTab === 'tools' ? 'native-seg-active' : 'native-seg-idle'}
              >
                {isAr ? 'أدوات الرسم من الصفر' : 'Scratch CAD Tools'}
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('saved')}
                className={leftTab === 'saved' ? 'native-seg-active' : 'native-seg-idle'}
              >
                {isAr ? `محفوظاتي (${savedShapes.length})` : `Saved (${savedShapes.length})`}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3 max-h-[680px] overflow-y-auto">

            {leftTab === 'tools' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTool({ mode: 'select' });
                      setPendingFromNodeId(null);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border ${
                      tool.mode === 'select'
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <MousePointer2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تحديد وسحب' : 'Select & Drag'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool({ mode: 'place_annotation' });
                      setPendingFromNodeId(null);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border ${
                      tool.mode === 'place_annotation'
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مربع نص بالنقر' : 'Place Text Box'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertQuickTextBox(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-bold rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 hover:bg-sky-100"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>{isAr ? '+ مربع نص بإطار' : '+ Framed Box'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertQuickTextBox(false)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-bold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>{isAr ? '+ نص حر بدون إطار' : '+ Frameless Text'}</span>
                  </button>
                </div>

                {/* Active Color & Line Style Controls for Scratch Drawing */}
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? 'لون ونمط الرسم النشط:' : 'Active Stroke & Style:'}
                    </span>
                    <div className="inline-flex rounded border border-slate-300 dark:border-slate-700 overflow-hidden text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setActiveLineStyle('solid')}
                        className={`px-2 py-0.5 ${activeLineStyle === 'solid' ? 'bg-sky-700 text-white' : 'bg-white dark:bg-slate-900'}`}
                      >
                        {isAr ? 'متصل' : 'Solid'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveLineStyle('dashed')}
                        className={`px-2 py-0.5 ${activeLineStyle === 'dashed' ? 'bg-sky-700 text-white' : 'bg-white dark:bg-slate-900'}`}
                      >
                        {isAr ? 'متقطع' : 'Dashed'}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PHYSICS_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => setActiveColor(sw.hex)}
                        title={isAr ? sw.ar : sw.en}
                        style={{ backgroundColor: sw.hex }}
                        className={`w-6 h-6 rounded-md border transition-transform ${
                          activeColor === sw.hex ? 'ring-2 ring-sky-500 scale-110 border-white' : 'border-slate-300 dark:border-slate-700'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={activeColor}
                      onChange={(e) => setActiveColor(e.target.value)}
                      title={isAr ? 'لون مخصص' : 'Custom color'}
                      className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setContinuousChain((v) => !v)}
                      className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold border ${
                        continuousChain
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'توصيل متسلسل' : 'Chain Wire'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLBendWire((v) => !v)}
                      className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold border ${
                        lBendWire
                          ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-500 text-sky-800 dark:text-sky-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <CornerDownLeft className="w-3.5 h-3.5" />
                      <span>{isAr ? 'زاوية ٩٠° تلقائية' : 'Auto 90° Bend'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'للرسم السريع: اختر سلكاً أو عنصراً ثم انقر نقطتين متتاليتين (أو اسحب). التوصيل المتسلسل يكمل المسار تلقائياً حتى إغلاق الحلقة أو الضغط على Esc.'
                    : 'Fast CAD: pick a component and click two points (or drag). Chain Wire continues automatically until loop closure or Esc.'}
                </div>

                {/* Component & Stamp Palette Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={paletteSearch}
                    onChange={(e) => setPaletteSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث في الأدوات (مقاومة، أميتر، عدسة، بوابة...)...' : 'Search CAD components & blocks...'}
                    className="w-full ps-8 pe-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  {paletteSearch && (
                    <button
                      type="button"
                      onClick={() => setPaletteSearch('')}
                      className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* One-click Building Block Stamps */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                    <Blocks className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تركيب وحدات جاهزة على اللوحة' : 'Insert Building-Block Stamps'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PHYSICS_STAMP_BLOCKS.filter((blk) => {
                      const q = paletteSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        blk.titleAr.toLowerCase().includes(q) ||
                        blk.titleEn.toLowerCase().includes(q) ||
                        blk.descAr.toLowerCase().includes(q) ||
                        blk.descEn.toLowerCase().includes(q)
                      );
                    }).map((blk) => (
                      <button
                        key={blk.id}
                        type="button"
                        onClick={() => handleInsertStampBlock(blk.id)}
                        title={isAr ? blk.descAr : blk.descEn}
                        className="px-2.5 py-2 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/50 dark:hover:bg-sky-950/30 text-start truncate"
                      >
                        + {isAr ? blk.titleAr : blk.titleEn}
                      </button>
                    ))}
                  </div>
                </div>

                {COMPONENT_PALETTE.map((grp) => {
                  const q = paletteSearch.trim().toLowerCase();
                  const items = !q
                    ? grp.items
                    : grp.items.filter(
                        (item) =>
                          item.ar.toLowerCase().includes(q) ||
                          item.en.toLowerCase().includes(q) ||
                          item.defaultLabelAr.toLowerCase().includes(q) ||
                          item.defaultLabelEn.toLowerCase().includes(q)
                      );
                  if (items.length === 0) return null;
                  return (
                    <div key={grp.groupEn} className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        {isAr ? grp.groupAr : grp.groupEn}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {items.map((item) => {
                          const isSelected = tool.mode === 'place_component' && tool.kind === item.kind;
                          return (
                            <button
                              key={item.kind}
                              type="button"
                              onClick={() => {
                                setTool({ mode: 'place_component', kind: item.kind });
                                setPendingFromNodeId(null);
                              }}
                              className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold border text-start transition-colors truncate ${
                                isSelected
                                  ? 'bg-sky-700 border-sky-700 text-white'
                                  : 'border-slate-200 dark:border-slate-800 hover:border-sky-400 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {isAr ? item.ar : item.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'saved' && (
              <div className="space-y-2.5">
                {savedShapes.length > 0 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={savedSearch}
                      onChange={(e) => setSavedSearch(e.target.value)}
                      placeholder={isAr ? 'بحث في المخططات المحفوظة...' : 'Search saved schematics...'}
                      className="w-full ps-8 pe-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    {savedSearch && (
                      <button
                        type="button"
                        onClick={() => setSavedSearch('')}
                        className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
                {(() => {
                  const sq = savedSearch.trim().toLowerCase();
                  const visibleSaved = sq
                    ? savedShapes.filter((rec) => rec.title.toLowerCase().includes(sq))
                    : savedShapes;
                  if (savedShapes.length === 0) {
                    return (
                      <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                        {isAr ? 'لا توجد مخططات فيزيائية محفوظة بعد.' : 'No saved schematics yet.'}
                      </div>
                    );
                  }
                  if (visibleSaved.length === 0) {
                    return (
                      <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                        {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No matching schematics.'}
                      </div>
                    );
                  }
                  return visibleSaved.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="border border-slate-200 dark:border-slate-700 rounded bg-white overflow-hidden">
                        <PhysicsSvgRenderer scene={rec.scene} className="w-full h-24" />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{rec.title}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              commitScene(clonePhysicsScene(rec.scene));
                              setDiagramTitle(rec.title);
                              setEditingShapeId(rec.id);
                            }}
                            className="px-2 py-1 text-[11px] font-semibold rounded bg-sky-700 text-white"
                          >
                            {isAr ? 'فتح' : 'Load'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/api/physics-shapes/${rec.id}`, { method: 'DELETE' });
                                setSavedShapes((prev) => prev.filter((x) => x.id !== rec.id));
                                notify(isAr ? 'تم حذف المخطط' : 'Deleted', 'info');
                              } catch {
                                // ignore
                              }
                            }}
                            className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            )}
          </div>
        </div>

        {/* CENTER-RIGHT LAB STAGE & QUICK INSPECTOR */}
        <div className="lg:col-span-8 space-y-4">
          {/* Canvas Toolbar */}
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
              <input
                type="text"
                value={diagramTitle}
                onChange={(e) => setDiagramTitle(e.target.value)}
                placeholder={isAr ? 'عنوان المخطط الفيزيائي...' : 'Schematic Title...'}
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              />
              <select
                value={scene.domain}
                onChange={(e) => commitScene({ ...clonePhysicsScene(scene), domain: e.target.value as PhysicsDomain })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              >
                {DOMAIN_META.filter((d) => d.id !== 'all').map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr ? d.ar : d.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Arabic vs Western Numerals + Units Toggle */}
              <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleToggleNumeralMode('arabic_indic')}
                  className={`px-2.5 py-1 font-bold ${
                    scene.numeralMode === 'arabic_indic' ? 'bg-sky-700 text-white' : 'bg-white dark:bg-slate-950'
                  }`}
                >
                  عربي (م، أوم، ٠١٢٣)
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleNumeralMode('western')}
                  className={`px-2.5 py-1 font-bold ${
                    scene.numeralMode === 'western' ? 'bg-sky-700 text-white' : 'bg-white dark:bg-slate-950'
                  }`}
                >
                  EN (R, Ω, 0123)
                </button>
              </div>

              {/* IEC vs IEEE Standard */}
              <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => commitScene({ ...clonePhysicsScene(scene), notationStandard: 'iec' })}
                  className={`px-2.5 py-1 font-bold ${
                    scene.notationStandard === 'iec' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950' : 'bg-white dark:bg-slate-950'
                  }`}
                >
                  IEC
                </button>
                <button
                  type="button"
                  onClick={() => commitScene({ ...clonePhysicsScene(scene), notationStandard: 'ieee' })}
                  className={`px-2.5 py-1 font-bold ${
                    scene.notationStandard === 'ieee' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950' : 'bg-white dark:bg-slate-950'
                  }`}
                >
                  IEEE
                </button>
              </div>
            </div>
          </div>

          {/* Interactive CAD Viewport */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(scene.showGrid)}
                    onChange={(e) => commitScene({ ...clonePhysicsScene(scene), showGrid: e.target.checked })}
                    className="accent-sky-600"
                  />
                  <Grid className="w-3.5 h-3.5" />
                  <span>{isAr ? 'شبكة' : 'Grid'}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={snapToGrid}
                    onChange={(e) => setSnapToGrid(e.target.checked)}
                    className="accent-sky-600"
                  />
                  <Magnet className="w-3.5 h-3.5" />
                  <span>{isAr ? 'التقاط' : 'Snap'}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orthoSnap}
                    onChange={(e) => setOrthoSnap(e.target.checked)}
                    className="accent-sky-600"
                  />
                  <Compass className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تقييد ٤٥°/٩٠°' : 'Ortho 45°/90°'}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scene.showValues !== false}
                    onChange={(e) => commitScene({ ...clonePhysicsScene(scene), showValues: e.target.checked })}
                    className="accent-sky-600"
                  />
                  <span>{isAr ? 'إظهار القيم' : 'Show Values'}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scene.showCurrentArrows !== false}
                    onChange={(e) => commitScene({ ...clonePhysicsScene(scene), showCurrentArrows: e.target.checked })}
                    className="accent-sky-600"
                  />
                  <span>{isAr ? 'أسهم التيار' : 'Current Arrows'}</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pendingFromNodeId && (
                  <button
                    type="button"
                    onClick={() => setPendingFromNodeId(null)}
                    className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold"
                  >
                    {isAr ? 'إلغاء الطرف المعلّق' : 'Cancel Wire'}
                  </button>
                )}
                {(selectedElementId || selectedNodeId) && (
                  <button
                    type="button"
                    onClick={handleResetSelectedLabelPos}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                    title={isAr ? 'إرجاع النص لموضعه الافتراضي' : 'Reset Label Position'}
                  >
                    {isAr ? 'إعادة موضع النص' : 'Reset Label'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleInsertQuickTextBox(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 font-semibold"
                >
                  <Square className="w-3 h-3" />
                  <span>{isAr ? '+ مربع نص' : '+ Text Box'}</span>
                </button>
                {(selectedElementId || selectedNodeId || selectedAnnotationId) && (
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isAr ? 'حذف المحدد' : 'Delete Selected'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStartBlankCanvas}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isAr ? 'تفريغ' : 'Clear'}</span>
                </button>
              </div>
            </div>

            {/* Collapsible Rapid From-Scratch Schematic & Stamp Bar (Hidden by default) */}
            {showQuickInsertBar && (
              <div className="space-y-2 px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-slate-600 dark:text-slate-300 me-1 whitespace-nowrap">
                      {isAr ? 'إدراج سريع من الصفر:' : 'Quick Insert:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTool({ mode: 'place_component', kind: 'wire' });
                        setContinuousChain(true);
                        setPendingFromNodeId(null);
                      }}
                      className={`px-2 py-1 rounded border font-bold whitespace-nowrap ${
                        tool.mode === 'place_component' && tool.kind === 'wire'
                          ? 'bg-sky-700 border-sky-700 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? '+ سلك (متسلسل)' : '+ Chain Wire'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool({ mode: 'place_component', kind: 'resistor' });
                        setPendingFromNodeId(null);
                      }}
                      className={`px-2 py-1 rounded border font-bold whitespace-nowrap ${
                        tool.mode === 'place_component' && tool.kind === 'resistor'
                          ? 'bg-sky-700 border-sky-700 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? '+ مقاومة' : '+ Resistor'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool({ mode: 'place_component', kind: 'battery' });
                        setPendingFromNodeId(null);
                      }}
                      className={`px-2 py-1 rounded border font-bold whitespace-nowrap ${
                        tool.mode === 'place_component' && tool.kind === 'battery'
                          ? 'bg-sky-700 border-sky-700 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? '+ بطارية' : '+ Battery'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool({ mode: 'place_component', kind: 'vector_force' });
                        setPendingFromNodeId(null);
                      }}
                      className={`px-2 py-1 rounded border font-bold whitespace-nowrap ${
                        tool.mode === 'place_component' && tool.kind === 'vector_force'
                          ? 'bg-sky-700 border-sky-700 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? '+ سهم قوة' : '+ Force Vector'}
                    </button>
                    {PHYSICS_STAMP_BLOCKS.map((blk) => (
                      <button
                        key={blk.id}
                        type="button"
                        onClick={() => handleInsertStampBlock(blk.id)}
                        title={isAr ? blk.descAr : blk.descEn}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold hover:border-sky-500 whitespace-nowrap"
                      >
                        + {isAr ? blk.titleAr : blk.titleEn}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTool({ mode: 'select' })}
                      className={`px-2 py-1 rounded border font-bold whitespace-nowrap ${
                        tool.mode === 'select'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isAr ? 'تحديد وسحب' : 'Select'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuickInsertBar(false)}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      {isAr ? 'إخفاء' : 'Hide'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Empty Canvas Fast Launchpad */}
            {scene.elements.length === 0 && scene.nodes.length === 0 && scene.annotations.length === 0 && (
              <div className="p-3 rounded-lg bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sky-950 dark:text-sky-200">
                    {isAr
                      ? 'اللوحة فارغة — ابدأ مخططك من الصفر بنقرة واحدة أو تصفح القوالب:'
                      : 'Blank Schematic — Start from scratch in one click:'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleInsertStampBlock('closed_loop_frame')}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-bold whitespace-nowrap"
                  >
                    {isAr ? 'ابدأ بإطار دائرة مغلقة' : 'Start Closed DC Loop'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertStampBlock('kirchhoff_two_loop_frame')}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-sky-500 whitespace-nowrap"
                  >
                    {isAr ? '+ شبكة كيرشوف حلقتين' : '+ Kirchhoff 2-Loop'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertStampBlock('force_axes_2d')}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-sky-500 whitespace-nowrap"
                  >
                    {isAr ? '+ محاور تحليل القوى' : '+ Force Axes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertStampBlock('ray_mirror_axis')}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-sky-500 whitespace-nowrap"
                  >
                    {isAr ? '+ مرآة ومحور بصري' : '+ Mirror + Axis'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPresetsDrawer(true)}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-sky-500 whitespace-nowrap"
                  >
                    {isAr ? `تصفح ${PHYSICS_PRESETS.length} مخططاً جاهزاً` : `Browse ${PHYSICS_PRESETS.length} Presets`}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {isAr
                  ? 'انقر نقراً مزدوجاً على أي عنصر أو عقدة أو تسمية للتحرير الفوري للرمز والقيمة والوحدة'
                  : 'Double-click any element, node, or label on canvas for instant symbol/value/unit editing'}
              </span>
            </div>

            <div className="rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white">
              <PhysicsSvgRenderer
                svgRef={svgRef}
                scene={scene}
                interactive
                snapToGrid={snapToGrid}
                orthoSnap={orthoSnap}
                selectedElementId={selectedElementId}
                selectedNodeId={selectedNodeId}
                selectedAnnotationId={selectedAnnotationId}
                pendingFromNodeId={pendingFromNodeId}
                hoverCursor={hoverCursor}
                activePlacementKind={tool.mode === 'place_component' ? tool.kind : null}
                onCanvasPointerMove={setHoverCursor}
                onCanvasClick={handleCanvasClick}
                onQuickPlaceSegment={handleQuickPlaceSegment}
                onSelectElement={(id) => {
                  setSelectedElementId(id);
                  setSelectedNodeId(null);
                  setSelectedAnnotationId(null);
                }}
                onSelectNode={handleSelectNodeOnCanvas}
                onSelectAnnotation={(id) => {
                  setSelectedAnnotationId(id);
                  setSelectedElementId(null);
                  setSelectedNodeId(null);
                }}
                onDoubleClickElement={openElementEditor}
                onDoubleClickNode={(nodeId) => {
                  const n = scene.nodes.find((x) => x.id === nodeId);
                  if (n) setEditModal({ kind: 'node', id: n.id, label: n.label || '', showDot: Boolean(n.showDot) });
                }}
                onDoubleClickAnnotation={(annId) => {
                  const a = scene.annotations.find((x) => x.id === annId);
                  if (a) openAnnotationEditor(a);
                }}
                onMoveNode={handleMoveNode}
                onMoveElementLabel={handleMoveElementLabel}
                onMoveNodeLabel={handleMoveNodeLabel}
                onMoveAnnotation={handleMoveAnnotation}
                onDeleteElementLabel={handleDeleteElementLabel}
                onDeleteNodeLabel={handleDeleteNodeLabel}
                onDeleteAnnotation={handleDeleteAnnotation}
                onDragCommit={handleDragCommit}
                className="w-full h-auto max-h-[420px]"
              />
            </div>

            {/* Selected Component Quick Inspector Bar */}
            {selectedElementId && (() => {
              const selEl = scene.elements.find((e) => e.id === selectedElementId);
              if (!selEl) return null;
              const isSw = selEl.kind === 'switch_open' || selEl.kind === 'switch_closed';
              return (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-sky-200 dark:border-sky-900 flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-bold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                    {findPaletteMeta(selEl.kind)?.[isAr ? 'ar' : 'en'] || selEl.kind}:
                  </span>
                  <input
                    type="text"
                    value={selEl.label || ''}
                    onChange={(e) => handleUpdateElementInline(selEl.id, { label: e.target.value, hideLabel: false })}
                    placeholder={isAr ? 'الرمز' : 'Symbol'}
                    className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    step="any"
                    value={selEl.value ?? ''}
                    onChange={(e) =>
                      handleUpdateElementInline(selEl.id, {
                        value: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    placeholder={isAr ? 'القيمة' : 'Val'}
                    className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <input
                    type="text"
                    value={selEl.unit || ''}
                    onChange={(e) => handleUpdateElementInline(selEl.id, { unit: e.target.value })}
                    placeholder={isAr ? 'الوحدة' : 'Unit'}
                    className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />

                  {/* Color swatches */}
                  <div className="flex items-center gap-1">
                    {PHYSICS_COLOR_SWATCHES.slice(0, 6).map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => handleUpdateElementInline(selEl.id, { color: sw.hex })}
                        title={isAr ? sw.ar : sw.en}
                        style={{ backgroundColor: sw.hex }}
                        className={`w-5 h-5 rounded border ${
                          (selEl.color || '#0f172a') === sw.hex ? 'ring-2 ring-sky-500 border-white' : 'border-slate-400'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={selEl.color || '#0f172a'}
                      onChange={(e) => handleUpdateElementInline(selEl.id, { color: e.target.value })}
                      className="w-5 h-5 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>

                  {/* Line style */}
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateElementInline(selEl.id, {
                        style: selEl.style === 'dashed' ? 'solid' : 'dashed',
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                  >
                    {selEl.style === 'dashed' ? (isAr ? 'متقطع' : 'Dashed') : isAr ? 'متصل' : 'Solid'}
                  </button>

                  {/* Reverse Terminals / Flip Polarity */}
                  <button
                    type="button"
                    onClick={() => handleReverseElementTerminals(selEl.id)}
                    title={isAr ? 'عكس الأقطاب / اتجاه العنصر' : 'Reverse Terminals / Polarity'}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 font-semibold whitespace-nowrap shrink-0"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>{isAr ? 'عكس الأقطاب' : 'Flip Polarity'}</span>
                  </button>

                  {isSw && (
                    <button
                      type="button"
                      onClick={() => handleToggleSwitchElement(selEl.id)}
                      className="px-2.5 py-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold whitespace-nowrap shrink-0"
                    >
                      {selEl.kind === 'switch_open' ? (isAr ? 'غلق المفتاح' : 'Close Switch') : isAr ? 'فتح المفتاح' : 'Open Switch'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleUpdateElementInline(selEl.id, { flip: !selEl.flip })}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                  >
                    {isAr ? 'تبديل جهة النص (R)' : 'Flip Label (R)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateElementInline(selEl.id, { hideLabel: !selEl.hideLabel })}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                  >
                    {selEl.hideLabel ? (isAr ? 'إظهار التسمية' : 'Show Label') : isAr ? 'إخفاء التسمية' : 'Hide Label'}
                  </button>

                  <select
                    value={selEl.arrowDirection || 'none'}
                    onChange={(e) =>
                      handleUpdateElementInline(selEl.id, {
                        arrowDirection: e.target.value as 'none' | 'forward' | 'reverse',
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    title={isAr ? 'اتجاه سهم التيار على الفرع' : 'Branch current arrow'}
                  >
                    <option value="none">{isAr ? 'بدون سهم تيار' : 'No Arrow'}</option>
                    <option value="forward">{isAr ? 'سهم تيار للأمام ➔' : 'Arrow Forward ➔'}</option>
                    <option value="reverse">{isAr ? 'سهم تيار للخلف ⬅' : 'Arrow Reverse ⬅'}</option>
                  </select>

                  {selEl.arrowDirection && selEl.arrowDirection !== 'none' && (
                    <input
                      type="text"
                      value={selEl.arrowLabel || ''}
                      onChange={(e) => handleUpdateElementInline(selEl.id, { arrowLabel: e.target.value })}
                      placeholder={isAr ? 'رمز السهم (ت / I)' : 'Arrow (I)'}
                      className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => handleDuplicateElement(selEl.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                    title="Ctrl+D"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تكرار' : 'Clone'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openElementEditor(selEl.id)}
                    className="ms-auto px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-800 text-white font-semibold whitespace-nowrap shrink-0"
                  >
                    {isAr ? 'خيارات متقدمة' : 'More Options'}
                  </button>
                </div>
              );
            })()}

            {/* Selected Node Quick Alignment & Dot Inspector */}
            {selectedNodeId && !selectedElementId && !selectedAnnotationId && (() => {
              const selNode = scene.nodes.find((n) => n.id === selectedNodeId);
              if (!selNode) return null;
              const otherNodes = scene.nodes.filter((n) => n.id !== selNode.id);
              const nearestOther = otherNodes.reduce<PhysicsNode | null>((best, cand) => {
                if (!best) return cand;
                const d1 = Math.hypot(cand.x - selNode.x, cand.y - selNode.y);
                const d0 = Math.hypot(best.x - selNode.x, best.y - selNode.y);
                return d1 < d0 ? cand : best;
              }, null);
              return (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-sky-200 dark:border-sky-900 flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-bold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                    {isAr ? 'العقدة المحددة:' : 'Selected Node:'}
                  </span>
                  <input
                    type="text"
                    value={selNode.label || ''}
                    onChange={(e) => {
                      const next = clonePhysicsScene(scene);
                      next.nodes = next.nodes.map((n) =>
                        n.id === selNode.id ? { ...n, label: e.target.value || undefined, hideLabel: false } : n
                      );
                      commitScene(next);
                    }}
                    placeholder={isAr ? 'حرف العقدة (أ / A)' : 'Node label'}
                    className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  />
                  {selNode.label && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = clonePhysicsScene(scene);
                        next.nodes = next.nodes.map((n) =>
                          n.id === selNode.id ? { ...n, hideLabel: !n.hideLabel } : n
                        );
                        commitScene(next);
                      }}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                    >
                      {selNode.hideLabel ? (isAr ? 'إظهار الحرف' : 'Show Label') : isAr ? 'إخفاء الحرف' : 'Hide Label'}
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <input
                      type="checkbox"
                      checked={Boolean(selNode.showDot)}
                      onChange={(e) => {
                        const next = clonePhysicsScene(scene);
                        next.nodes = next.nodes.map((n) =>
                          n.id === selNode.id ? { ...n, showDot: e.target.checked } : n
                        );
                        commitScene(next);
                      }}
                      className="accent-sky-600"
                    />
                    <span>{isAr ? 'إظهار نقطة التوصيل' : 'Show Junction Dot'}</span>
                  </label>
                  {nearestOther && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const next = clonePhysicsScene(scene);
                          next.nodes = next.nodes.map((n) =>
                            n.id === selNode.id ? { ...n, y: nearestOther.y } : n
                          );
                          commitScene(next);
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                      >
                        {isAr ? 'محاذاة أفقي ↔' : 'Align H ↔'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = clonePhysicsScene(scene);
                          next.nodes = next.nodes.map((n) =>
                            n.id === selNode.id ? { ...n, x: nearestOther.x } : n
                          );
                          commitScene(next);
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold whitespace-nowrap shrink-0"
                      >
                        {isAr ? 'محاذاة رأسي ↕' : 'Align V ↕'}
                      </button>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Selected Text Box Quick Styling Bar */}
            {selectedAnnotationId && (() => {
              const ann = scene.annotations.find((a) => a.id === selectedAnnotationId);
              if (!ann) return null;
              return (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-sky-200 dark:border-sky-900 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-sky-700 dark:text-sky-300">
                    {isAr ? 'مربع النص المحدد:' : 'Selected Text Box:'}
                  </span>
                  <input
                    type="text"
                    value={ann.text.replace(/\n/g, ' ↵ ')}
                    readOnly
                    onClick={() => openAnnotationEditor(ann)}
                    className="w-40 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer truncate"
                    title={isAr ? 'انقر لتحرير النص المتعدد الأسطر' : 'Click to edit multiline text'}
                  />
                  <select
                    value={ann.boxStyle || 'none'}
                    onChange={(e) =>
                      handleUpdateAnnotationInline(ann.id, {
                        boxStyle: e.target.value as 'none' | 'solid' | 'dashed',
                        borderColor: ann.borderColor || '#0f172a',
                        bgColor: e.target.value !== 'none' && !ann.bgColor ? '#ffffff' : ann.bgColor,
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    <option value="none">{isAr ? 'بدون إطار' : 'No Frame'}</option>
                    <option value="solid">{isAr ? 'إطار متصل' : 'Solid Frame'}</option>
                    <option value="dashed">{isAr ? 'إطار متقطع' : 'Dashed Frame'}</option>
                  </select>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500">{isAr ? 'الإطار:' : 'Border:'}</span>
                    {['#ffffff', '#0f172a', '#1d4ed8', '#b91c1c', '#047857'].map((bc) => (
                      <button
                        key={bc}
                        type="button"
                        onClick={() =>
                          handleUpdateAnnotationInline(ann.id, {
                            boxStyle: ann.boxStyle === 'none' || !ann.boxStyle ? 'solid' : ann.boxStyle,
                            borderColor: bc,
                          })
                        }
                        style={{ backgroundColor: bc }}
                        className={`w-5 h-5 rounded border ${
                          ann.borderColor === bc ? 'ring-2 ring-sky-500 border-sky-600' : 'border-slate-400'
                        }`}
                        title={bc}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500">{isAr ? 'الخلفية:' : 'Fill:'}</span>
                    {[
                      { val: 'transparent', label: '∅' },
                      { val: '#ffffff', label: '' },
                      { val: '#fef9c3', label: '' },
                      { val: '#e0f2fe', label: '' },
                      { val: '#0f172a', label: '' },
                    ].map((bg) => (
                      <button
                        key={bg.val}
                        type="button"
                        onClick={() =>
                          handleUpdateAnnotationInline(ann.id, {
                            bgColor: bg.val,
                            color: bg.val === '#0f172a' ? '#ffffff' : ann.color === '#ffffff' ? '#0f172a' : ann.color,
                          })
                        }
                        style={{ backgroundColor: bg.val === 'transparent' ? undefined : bg.val }}
                        className={`w-5 h-5 rounded border text-[10px] font-bold flex items-center justify-center ${
                          ann.bgColor === bg.val ? 'ring-2 ring-sky-500 border-sky-600' : 'border-slate-400'
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                  </div>
                  <select
                    value={ann.fontSize || 12}
                    onChange={(e) => handleUpdateAnnotationInline(ann.id, { fontSize: Number(e.target.value) })}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold tabular-nums"
                    title={isAr ? 'حجم الخط' : 'Font size'}
                  >
                    {[10, 11, 12, 14, 16, 18].map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}px
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateAnnotationInline(ann.id, {
                        fontWeight: ann.fontWeight === 'normal' ? 'bold' : 'normal',
                      })
                    }
                    className={`px-2 py-1 rounded border font-bold ${
                      ann.fontWeight !== 'normal'
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                    }`}
                    title={isAr ? 'خط عريض' : 'Bold'}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => openAnnotationEditor(ann)}
                    className="ms-auto px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-800 text-white font-semibold"
                  >
                    {isAr ? 'تحرير كامل (متعدد الأسطر)' : 'Full Text Box Editor'}
                  </button>
                </div>
              );
            })()}
          </div>

          {/* All-Element Direct Value & Symbol Editor Table (100% Editable Presets!) */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                {isAr
                  ? 'جدول التعديل المباشر لكل عناصر المخطط (تعديل القيم والرموز والألوان فوراً)'
                  : 'Direct Component Inspector (Edit Any Symbol, Value, Color & Unit)'}
              </h2>
              <span className="text-[11px] text-slate-500 tabular-nums">
                {scene.elements.length} {isAr ? 'عنصر' : 'components'}
              </span>
            </div>

            {scene.elements.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center">
                {isAr
                  ? 'اللوحة فارغة — اختر قالباً جاهزاً أو انتقل لتبويب «الرسم من الصفر» لإضافة العناصر.'
                  : 'Canvas empty — load a preset or switch to Scratch CAD to place components.'}
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-2.5 py-2 text-start">{isAr ? 'العنصر' : 'Component'}</th>
                      <th className="px-2.5 py-2 text-start">{isAr ? 'الرمز' : 'Symbol'}</th>
                      <th className="px-2.5 py-2 text-start">{isAr ? 'القيمة' : 'Value'}</th>
                      <th className="px-2.5 py-2 text-start">{isAr ? 'الوحدة' : 'Unit'}</th>
                      <th className="px-2.5 py-2 text-start">{isAr ? 'القياس اللحظي' : 'Live I / V'}</th>
                      <th className="px-2.5 py-2 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {scene.elements.map((el) => {
                      const calcI = analysis.elementCurrents[el.id];
                      const calcV = analysis.elementVoltages[el.id];
                      const isSwitch = el.kind === 'switch_open' || el.kind === 'switch_closed';
                      return (
                        <tr
                          key={el.id}
                          onClick={() => setSelectedElementId(el.id)}
                          className={
                            selectedElementId === el.id
                              ? 'bg-sky-50/70 dark:bg-sky-950/30'
                              : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                          }
                        >
                          <td className="px-2.5 py-1.5 font-semibold whitespace-nowrap">
                            {findPaletteMeta(el.kind)?.[isAr ? 'ar' : 'en'] || el.kind}
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={el.label || ''}
                              onChange={(e) => handleUpdateElementInline(el.id, { label: e.target.value })}
                              className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                              placeholder="-"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              step="any"
                              value={el.value ?? ''}
                              onChange={(e) =>
                                handleUpdateElementInline(el.id, {
                                  value: e.target.value === '' ? undefined : Number(e.target.value),
                                })
                              }
                              className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                              placeholder="-"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={el.unit || ''}
                              onChange={(e) => handleUpdateElementInline(el.id, { unit: e.target.value })}
                              className="w-20 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                              placeholder="-"
                            />
                          </td>
                          <td className="px-2.5 py-1.5 font-mono text-[11px] text-sky-700 dark:text-sky-400 whitespace-nowrap">
                            {calcI !== undefined || calcV !== undefined
                              ? `${calcI ?? 0}A · ${calcV ?? 0}V`
                              : '—'}
                          </td>
                          <td className="px-2.5 py-1.5 text-end whitespace-nowrap space-x-1 rtl:space-x-reverse">
                            {isSwitch && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleSwitchElement(el.id);
                                }}
                                className="px-2 py-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold"
                              >
                                {el.kind === 'switch_open' ? (isAr ? 'غلق' : 'Close') : isAr ? 'فتح' : 'Open'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openElementEditor(el.id);
                              }}
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                            >
                              {isAr ? 'خيارات' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const next = clonePhysicsScene(scene);
                                next.elements = next.elements.filter((x) => x.id !== el.id);
                                commitScene(next);
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ATOMIC EXAM QUESTION COMPOSER & A4 INSERTION DECK */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                {isAr
                  ? 'تأليف سؤال الامتحان المرتبط بالمخطط وإدراجه مباشرة في الورقة A4'
                  : 'Atomic Physics Question Composer & Direct A4 Exam Insertion'}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr
                  ? 'يبقى الرسم الفيزيائي مرتبطاً بالسؤال تلقائياً في نماذج الامتحان وتصدير PDF و Word.'
                  : 'The vector schematic remains atomically bound to this question across A4 printing, versions, and DOCX.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={insertingQuestion}
            onClick={handleInsertIntoExam}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg bg-sky-700 hover:bg-sky-800 text-white disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {insertingQuestion
                ? '...'
                : initialEditQuestion
                ? isAr
                  ? 'حفظ تعديلات السؤال والمخطط'
                  : 'Save Question & Schematic'
                : isAr
                ? 'إدراج السؤال في الامتحان / البنك'
                : 'Insert Question into Exam / Bank'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="space-y-1.5">
            <span className="font-semibold flex items-center gap-1">
              <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
              <span>{isAr ? 'وجهة الإدراج' : 'Target Destination'}</span>
            </span>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setTargetDestination('exam')}
                className={`px-2 py-1 rounded-md border text-[11px] font-bold ${
                  targetDestination === 'exam'
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                }`}
              >
                {isAr ? 'امتحان' : 'Exam'}
              </button>
              <button
                type="button"
                onClick={() => setTargetDestination('bank')}
                className={`px-2 py-1 rounded-md border text-[11px] font-bold ${
                  targetDestination === 'bank'
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                }`}
              >
                {isAr ? 'بنك أسئلة' : 'Bank'}
              </button>
            </div>
            {targetDestination === 'exam' ? (
              <select
                value={targetExamId}
                onChange={(e) => setTargetExamId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">{isAr ? '-- اختر الامتحان --' : '-- Select Exam --'}</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} {ex.isLocked ? (isAr ? '(مقفل)' : '(Locked)') : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-slate-500">
                    {isAr ? 'البنك' : 'Bank'}{requireBank ? ' *' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickBankOpen((v) => !v)}
                    className="text-[10px] font-bold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    {isAr ? '+ بنك جديد' : '+ New Bank'}
                  </button>
                </div>
                <select
                  value={targetBankId}
                  onChange={(e) => setTargetBankId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">{isAr ? '-- اختر بنك الأسئلة --' : '-- Select Bank --'}</option>
                  {localBanks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
                {quickBankOpen && (
                  <div className="flex items-center gap-1 pt-0.5">
                    <input
                      type="text"
                      value={quickBankTitle}
                      onChange={(e) => setQuickBankTitle(e.target.value)}
                      placeholder={isAr ? 'اسم البنك...' : 'Bank name...'}
                      className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                    />
                    <button
                      type="button"
                      disabled={creatingBank}
                      onClick={() => void handleQuickCreateBank()}
                      className="px-2 py-1 rounded bg-sky-700 text-white text-[10px] font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      {creatingBank ? '...' : isAr ? 'حفظ' : 'Add'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'نوع السؤال' : 'Question Type'}</span>
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as QuestionType)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="mathematics">{isAr ? 'مسألة فيزيائية / حسابية' : 'Physics Calculation Problem'}</option>
              <option value="mcq_single">{isAr ? 'اختيار من متعدد (إجابة واحدة)' : 'Multiple Choice (Single)'}</option>
              <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ with Justification'}</option>
              <option value="mcq_multi">{isAr ? 'اختيار من متعدد (أكثر من إجابة)' : 'Multiple Choice (Multi)'}</option>
              <option value="true_false">{isAr ? 'صح أم خطأ' : 'True / False'}</option>
              <option value="diagram_label">{isAr ? 'تحديد بيانات على المخطط' : 'Diagram Labeling'}</option>
              <option value="short_essay">{isAr ? 'علّل / فسّر فيزيائياً' : 'Short Physics Explanation'}</option>
              <option value="long_essay">{isAr ? 'سؤال مقالي / استنتاج مطوّل' : 'Long Derivation / Essay'}</option>
              <option value="equations">{isAr ? 'إثبات وقوانين ومعادلات' : 'Formula & Proof'}</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'موضع الرسم بالورقة' : 'Figure Placement'}</span>
            <select
              value={physicsPlacement}
              onChange={(e) => setPhysicsPlacement(e.target.value as GeometryPlacement)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="below">{isAr ? 'أسفل نص السؤال' : 'Below Stem'}</option>
              <option value="side_end">{isAr ? 'بجانب السؤال (نهاية السطر)' : 'Side End'}</option>
              <option value="side_start">{isAr ? 'بجانب السؤال (بداية السطر)' : 'Side Start'}</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'الدرجة' : 'Marks'}</span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={qMarks}
              onChange={(e) => setQMarks(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'مستوى الصعوبة' : 'Difficulty'}</span>
            <select
              value={qDifficulty}
              onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
              <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
              <option value="hard">{isAr ? 'صعب' : 'Hard'}</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {isAr ? 'نص السؤال (رأس السؤال — تنسيق كامل وأس/منخفض) *' : 'Question Stem (Rich Text & Sub/Sup) *'}
              </span>
              <div className="flex items-center gap-1.5">
                <div
                  className="inline-flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[10px] font-bold"
                  title={isAr ? 'اتجاه كتابة هذا السؤال (يمكن تغييره لهذا السؤال فقط)' : 'Per-question writing direction override'}
                >
                  <button
                    type="button"
                    onClick={() => setLangOverride('ar')}
                    className={`px-2 py-0.5 rounded whitespace-nowrap ${
                      studioLang === 'ar'
                        ? 'bg-slate-900 dark:bg-sky-700 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isAr ? 'عربي RTL' : 'AR RTL'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLangOverride('en')}
                    className={`px-2 py-0.5 rounded whitespace-nowrap ${
                      studioLang === 'en'
                        ? 'bg-sky-700 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    EN LTR
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickInsertBar((v) => !v)}
                  className="px-2 py-0.5 rounded-md border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                >
                  {showQuickInsertBar
                    ? isAr ? 'إخفاء الإدراج السريع' : 'Hide Quick Insert'
                    : isAr ? '+ إدراج سريع في اللوحة' : '+ Quick Insert on Canvas'}
                </button>
              </div>
            </div>
            <RichTextEditor
              value={stemHtml}
              onChange={setStemHtml}
              dir={studioDir}
              placeholder={studioLang === 'ar' ? 'اكتب نص المسألة الفيزيائية مع المعادلات والوحدات...' : 'Write physics question stem...'}
              minHeightClass="min-h-[100px]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="font-bold text-slate-800 dark:text-slate-200 block">
              {isAr ? 'نموذج الإجابة الإلزامي (لمفتاح التصحيح) *' : 'Mandatory Model Answer (for Answer Key) *'}
            </span>
            <RichTextEditor
              value={modelAnswerHtml}
              onChange={setModelAnswerHtml}
              dir={studioDir}
              placeholder={studioLang === 'ar' ? 'اكتب خطوات الحل والناتج النهائي بالوحدة...' : 'Write full solution & final value...'}
              minHeightClass="min-h-[100px]"
            />
          </div>
        </div>

        {!['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(qType) && (
          <div className="space-y-1.5 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300 block">
              {qType === 'mcq_justify'
                ? isAr
                  ? 'توزيع الدرجات (الاختيار + التعليل) — اختياري'
                  : 'Score Split (Choice + Justification) — Optional'
                : isAr
                ? 'معيار توزيع الدرجات (اختياري — Rubric)'
                : 'Scoring Rubric (Optional)'}
            </span>
            <RichTextEditor
              value={rubricHtml}
              onChange={setRubricHtml}
              dir={studioDir}
              placeholder={
                qType === 'mcq_justify'
                  ? studioLang === 'ar'
                    ? 'مثال: درجة للاختيار الصحيح + درجتان للتفسير الفيزيائي...'
                    : 'e.g., 1pt choice + 2pt explanation...'
                  : studioLang === 'ar'
                  ? 'مثال: درجة للقانون + درجتان للتعويض + درجة للناتج والوحدة...'
                  : 'e.g., Formula 1pt + Substitution 2pt + Unit 1pt...'
              }
              compact
              minHeightClass="min-h-[54px]"
            />
          </div>
        )}

        {(qType === 'mcq_single' || qType === 'mcq_multi' || qType === 'mcq_justify') && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {qType === 'mcq_justify'
                  ? isAr
                    ? 'اختيارات السؤال (حدّد الإجابة الصحيحة — ويُطبع سطر للتعليل أسفل الاختيارات)'
                    : 'Answer Choices (with Justification Line)'
                  : isAr
                  ? 'اختيارات السؤال (حدّد الإجابة الصحيحة يدوياً — يدعم الأس والمنخفض والخطوط)'
                  : 'Answer Choices (mark correct option)'}
              </div>
              <button
                type="button"
                onClick={() =>
                  setMcqOptions((prev) => [
                    ...prev,
                    { id: `po_${Date.now().toString(36)}`, textHtml: '', isCorrect: false },
                  ])
                }
                className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline"
              >
                {isAr ? '+ إضافة اختيار' : '+ Add Choice'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {mcqOptions.map((opt, idx) => (
                <div key={opt.id} className="flex items-start gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
                  <input
                    type={qType === 'mcq_multi' ? 'checkbox' : 'radio'}
                    name="physics_mcq_correct"
                    checked={opt.isCorrect}
                    onChange={() => {
                      const nextOpts = mcqOptions.map((o, i) =>
                        qType === 'mcq_multi'
                          ? i === idx
                            ? { ...o, isCorrect: !o.isCorrect }
                            : o
                          : { ...o, isCorrect: i === idx }
                      );
                      setMcqOptions(nextOpts);
                      syncPhysicsMcqModelAnswer(nextOpts, qType);
                    }}
                    className="accent-emerald-600 mt-2"
                  />
                  <div className="flex-1 min-w-0">
                    <RichTextEditor
                      value={opt.textHtml}
                      dir={studioDir}
                      onChange={(html) => {
                        const nextOpts = mcqOptions.map((o, i) => (i === idx ? { ...o, textHtml: html } : o));
                        setMcqOptions(nextOpts);
                        if (opt.isCorrect) syncPhysicsMcqModelAnswer(nextOpts, qType);
                      }}
                      compact
                      minHeightClass="min-h-[42px]"
                    />
                  </div>
                  {mcqOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setMcqOptions((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded mt-1"
                      title={isAr ? 'حذف الاختيار' : 'Remove option'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-950/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {isAr
                  ? 'هل تريد ترتيب اختيارات هذا السؤال عشوائياً في النماذج المختلفة؟'
                  : 'Shuffle this question’s options randomly across generated forms?'}
              </span>
              <div className="inline-flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]">
                <button
                  type="button"
                  onClick={() => setLockOptionOrder(true)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold whitespace-nowrap ${
                    lockOptionOrder ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  <span>{isAr ? 'لا — يظل كما هو (افتراضي)' : 'No — Keep Fixed'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLockOptionOrder(false)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold whitespace-nowrap ${
                    !lockOptionOrder ? 'bg-sky-700 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Shuffle className="w-3 h-3" />
                  <span>{isAr ? 'نعم — عشوائي' : 'Yes — Shuffle'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mini A4 Print Preview */}
        <div className="p-4 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <Eye className="w-3.5 h-3.5" />
            <span>{isAr ? 'معاينة ظهور السؤال والمخطط في الورقة A4' : 'A4 Paper Appearance Preview'}</span>
          </div>
          <div
            dir={studioDir}
            className="bg-white text-slate-900 p-4 rounded border border-slate-300 text-sm"
          >
            {physicsPlacement === 'side_end' || physicsPlacement === 'side_start' ? (
              <div
                className={`flex items-start justify-between gap-4 ${
                  physicsPlacement === 'side_start' ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div className="flex-1 space-y-1">
                  <span className="font-bold">{studioLang === 'ar' ? 'س١:' : 'Q1.'}</span>
                  <SafeRichContent html={ensurePhysicsRichHtml(stemHtml)} dir={studioDir} />
                </div>
                <PhysicsSvgRenderer scene={scene} className="w-48 shrink-0 border border-slate-200 rounded bg-white" />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <span className="font-bold">{studioLang === 'ar' ? 'س١:' : 'Q1.'}</span>
                  <SafeRichContent html={ensurePhysicsRichHtml(stemHtml)} dir={studioDir} />
                </div>
                <PhysicsSvgRenderer scene={scene} className="max-w-xs w-full mx-auto border border-slate-200 rounded bg-white" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Double-Click Quick Edit Modal */}
      {editModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditModal(null)}
        >
          <form
            onSubmit={handleSaveModalEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-base">
              {editModal.kind === 'element'
                ? isAr
                  ? 'تعديل خصائص العنصر الفيزيائي'
                  : 'Edit Component Properties'
                : editModal.kind === 'node'
                ? isAr
                  ? 'تعديل نقطة/عقدة التوصيل'
                  : 'Edit Node Junction'
                : isAr
                ? 'تعديل النص التوضيحي'
                : 'Edit Annotation Label'}
            </h3>

            {editModal.kind === 'element' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span>{isAr ? 'الرمز (م١ / R1)' : 'Symbol'}</span>
                    <input
                      type="text"
                      autoFocus
                      value={editModal.label}
                      onChange={(e) => setEditModal({ ...editModal, label: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>{isAr ? 'القيمة الرقمية' : 'Value'}</span>
                    <input
                      type="number"
                      step="any"
                      value={editModal.valueStr}
                      onChange={(e) => setEditModal({ ...editModal, valueStr: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>{isAr ? 'الوحدة' : 'Unit'}</span>
                    <input
                      type="text"
                      value={editModal.unit}
                      onChange={(e) => setEditModal({ ...editModal, unit: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span>{isAr ? 'سهم اتجاه التيار' : 'Current Arrow'}</span>
                    <select
                      value={editModal.arrowDirection}
                      onChange={(e) =>
                        setEditModal({
                          ...editModal,
                          arrowDirection: e.target.value as 'none' | 'forward' | 'reverse',
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="none">{isAr ? 'بدون سهم' : 'None'}</option>
                      <option value="forward">{isAr ? 'للأمام →' : 'Forward →'}</option>
                      <option value="reverse">{isAr ? 'للعكس ←' : 'Reverse ←'}</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span>{isAr ? 'تسمية التيار (ت١ / I1)' : 'Current Label'}</span>
                    <input
                      type="text"
                      value={editModal.arrowLabel}
                      onChange={(e) => setEditModal({ ...editModal, arrowLabel: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editModal.flip}
                      onChange={(e) => setEditModal({ ...editModal, flip: e.target.checked })}
                      className="accent-sky-600"
                    />
                    <span>{isAr ? 'عكس جهة كتابة القيمة' : 'Flip Label Side'}</span>
                  </label>
                  <input
                    type="color"
                    value={editModal.color}
                    onChange={(e) => setEditModal({ ...editModal, color: e.target.value })}
                    className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {editModal.kind === 'node' && (
              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span>{isAr ? 'تسمية العقدة (أ، ب، A، B)' : 'Node Label'}</span>
                  <input
                    type="text"
                    autoFocus
                    value={editModal.label}
                    onChange={(e) => setEditModal({ ...editModal, label: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editModal.showDot}
                    onChange={(e) => setEditModal({ ...editModal, showDot: e.target.checked })}
                    className="accent-sky-600"
                  />
                  <span>{isAr ? 'إظهار نقطة تفرع داكنة (Junction Dot)' : 'Show Solid Junction Dot'}</span>
                </label>
              </div>
            )}

            {editModal.kind === 'annotation' && (
              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold">{isAr ? 'النص أو المعادلة (يدعم عدة أسطر)' : 'Multiline Text or Formula'}</span>
                  <textarea
                    rows={3}
                    autoFocus
                    value={editModal.text}
                    onChange={(e) => setEditModal({ ...editModal, text: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span>{isAr ? 'نمط الإطار' : 'Frame Style'}</span>
                    <select
                      value={editModal.boxStyle}
                      onChange={(e) => setEditModal({ ...editModal, boxStyle: e.target.value as 'none' | 'solid' | 'dashed' })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="none">{isAr ? 'بدون إطار' : 'No Frame'}</option>
                      <option value="solid">{isAr ? 'إطار متصل' : 'Solid Frame'}</option>
                      <option value="dashed">{isAr ? 'إطار متقطع' : 'Dashed Frame'}</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span>{isAr ? 'حجم الخط' : 'Font Size'}</span>
                    <input
                      type="number"
                      min={9}
                      max={24}
                      value={editModal.fontSize}
                      onChange={(e) => setEditModal({ ...editModal, fontSize: Math.max(9, Math.min(24, Number(e.target.value) || 12)) })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>{isAr ? 'سُمك الخط' : 'Weight'}</span>
                    <select
                      value={editModal.fontWeight}
                      onChange={(e) => setEditModal({ ...editModal, fontWeight: e.target.value as 'bold' | 'normal' })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="bold">{isAr ? 'عريض' : 'Bold'}</option>
                      <option value="normal">{isAr ? 'عادي' : 'Normal'}</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span>{isAr ? 'لون الإطار (أبيض / أسود / ألوان)' : 'Border Color'}</span>
                    <div className="flex items-center gap-1.5">
                      {['#ffffff', '#0f172a', '#94a3b8', '#1d4ed8', '#b91c1c', '#047857'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditModal({ ...editModal, borderColor: c, boxStyle: editModal.boxStyle === 'none' ? 'solid' : editModal.boxStyle })}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded border ${editModal.borderColor === c ? 'ring-2 ring-sky-500 border-sky-600' : 'border-slate-400'}`}
                        />
                      ))}
                      <input
                        type="color"
                        value={editModal.borderColor}
                        onChange={(e) => setEditModal({ ...editModal, borderColor: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span>{isAr ? 'خلفية المربع' : 'Box Background'}</span>
                    <div className="flex items-center gap-1.5">
                      {[
                        { val: 'transparent', lbl: '∅' },
                        { val: '#ffffff', lbl: '' },
                        { val: '#fef9c3', lbl: '' },
                        { val: '#e0f2fe', lbl: '' },
                        { val: '#0f172a', lbl: '' },
                      ].map((bg) => (
                        <button
                          key={bg.val}
                          type="button"
                          onClick={() =>
                            setEditModal({
                              ...editModal,
                              bgColor: bg.val,
                              color: bg.val === '#0f172a' ? '#ffffff' : editModal.color === '#ffffff' ? '#0f172a' : editModal.color,
                            })
                          }
                          style={{ backgroundColor: bg.val === 'transparent' ? undefined : bg.val }}
                          className={`w-6 h-6 rounded border text-[11px] font-bold flex items-center justify-center ${
                            editModal.bgColor === bg.val ? 'ring-2 ring-sky-500 border-sky-600' : 'border-slate-400'
                          }`}
                        >
                          {bg.lbl}
                        </button>
                      ))}
                      <input
                        type="color"
                        value={editModal.bgColor === 'transparent' ? '#ffffff' : editModal.bgColor}
                        onChange={(e) => setEditModal({ ...editModal, bgColor: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span>{isAr ? 'لون النص' : 'Text Color'}</span>
                    <div className="flex items-center gap-1.5">
                      {['#0f172a', '#ffffff', '#1d4ed8', '#b91c1c', '#047857'].map((tc) => (
                        <button
                          key={tc}
                          type="button"
                          onClick={() => setEditModal({ ...editModal, color: tc })}
                          style={{ backgroundColor: tc }}
                          className={`w-6 h-6 rounded border ${editModal.color === tc ? 'ring-2 ring-sky-500 border-sky-600' : 'border-slate-400'}`}
                        />
                      ))}
                      <input
                        type="color"
                        value={editModal.color}
                        onChange={(e) => setEditModal({ ...editModal, color: e.target.value })}
                        className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold rounded-lg bg-sky-700 hover:bg-sky-800 text-white"
              >
                {isAr ? 'تطبيق التعديل' : 'Apply Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AR <-> EN Physics Symbols Reference Modal */}
      {showGlossaryModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowGlossaryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <div>
                  <h3 className="font-bold text-base text-slate-950 dark:text-white">
                    {isAr ? 'دليل الرموز الفيزيائية ومقابلها الإنجليزي' : 'Physics Symbols Reference (AR ↔ EN)'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'يتبدّل المخطط تلقائياً بين الرموز العربية والإنجليزية بدقة دون خلط'
                      : 'All schematics switch cleanly between standard Arabic and English symbols'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGlossaryModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-start">{isAr ? 'الرمز العربي' : 'Arabic Symbol'}</th>
                    <th className="px-3 py-2 text-start">{isAr ? 'المقابل الإنجليزي' : 'English Symbol'}</th>
                    <th className="px-3 py-2 text-start">{isAr ? 'المعنى الفيزيائي' : 'Physical Meaning'}</th>
                    <th className="px-3 py-2 text-start">{isAr ? 'الوحدة' : 'Unit'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {PHYSICS_SYMBOL_GLOSSARY.map((item) => (
                    <tr key={`${item.arSymbol}_${item.enSymbol}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2 font-bold text-sky-700 dark:text-sky-300">{item.arSymbol}</td>
                      <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white">{item.enSymbol}</td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                        {isAr ? item.nameAr : item.nameEn}
                      </td>
                      <td className="px-3 py-2 text-slate-500 font-mono">
                        {isAr ? `${item.unitAr || '—'} / ${item.unitEn || '—'}` : `${item.unitEn || '—'} / ${item.unitAr || '—'}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
