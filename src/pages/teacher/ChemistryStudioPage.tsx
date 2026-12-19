import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FlaskConical,
  FolderPlus,
  Grid,
  Hexagon,
  Layers,
  Lock,
  Maximize2,
  MousePointer2,
  Plus,
  Redo2,
  Save,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { ChemistrySvgRenderer } from '../../components/ChemistrySvgRenderer';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SafeRichContent } from '../../components/SafeRichContent';
import { useApp } from '../../context/AppContext';
import {
  analyzeChemistryScene,
  balanceChemicalEquation,
  calculateMolarMass,
  CHEMISTRY_COLOR_SWATCHES,
  CHEMISTRY_CONDITION_CHIPS,
  CHEMISTRY_PRESETS,
  type ChemStampKind,
  cloneChemistryScene,
  DEFAULT_CHEMISTRY_LIBRARY_SETTINGS,
  fitChemistrySceneToCanvas,
  insertChemStamp,
  localizeChemistryScene,
  renderChemistrySceneToPngDataUrl,
} from '../../lib/chemistryEngine';
import type {
  BloomLevel,
  ChemistryApparatusKind,
  ChemistryArrowKind,
  ChemistryBondOrder,
  ChemistryDiagramRecord,
  ChemistryDomain,
  ChemistryScene,
  DifficultyLevel,
  ExamFolder,
  GeometryPlacement,
  Question,
  QuestionBank,
  QuestionOption,
  QuestionType,
} from '../../types/exam';

function stripChemHtmlPlain(html: string): string {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ensureChemRichHtml(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '<p></p>';
  return /<[a-z][\s\S]*>/i.test(trimmed) ? trimmed : `<p>${trimmed}</p>`;
}

interface ChemistryStudioPageProps {
  exams: ExamFolder[];
  banks?: QuestionBank[];
  initialEditQuestion?: Question | null;
  initialShapeId?: string | null;
  defaultExamId?: string;
  defaultBankId?: string;
  onBankCreated?: (bank: QuestionBank) => void;
  onBack?: () => void;
  onQuestionInserted: (examId: string, q: Question, isUpdate?: boolean) => void;
}

type ChemTool =
  | { mode: 'select' }
  | { mode: 'atom'; label: string; hiddenCarbon?: boolean }
  | { mode: 'bond'; order: ChemistryBondOrder }
  | { mode: 'arrow'; kind: ChemistryArrowKind }
  | { mode: 'apparatus'; kind: ChemistryApparatusKind }
  | { mode: 'text' };

const ATOM_PALETTE = [
  { label: 'C', hidden: true, titleAr: 'كربون هيكلي', titleEn: 'Skeletal C' },
  { label: 'C', hidden: false, titleAr: 'ذرة كربون C', titleEn: 'Explicit C' },
  { label: 'CH3', hidden: false, titleAr: 'ميثيل CH₃', titleEn: 'Methyl CH3' },
  { label: 'CH2', hidden: false, titleAr: 'ميثيلين CH₂', titleEn: 'Methylene CH2' },
  { label: 'C2H5', hidden: false, titleAr: 'إيثيل C₂H₅', titleEn: 'Ethyl C2H5' },
  { label: 'OH', hidden: false, titleAr: 'هيدروكسيل OH', titleEn: 'Hydroxyl OH' },
  { label: 'COOH', hidden: false, titleAr: 'كربوكسيل COOH', titleEn: 'Carboxyl COOH' },
  { label: 'CHO', hidden: false, titleAr: 'ألدهيد CHO', titleEn: 'Aldehyde CHO' },
  { label: 'NH2', hidden: false, titleAr: 'أمينو NH₂', titleEn: 'Amino NH2' },
  { label: 'NO2', hidden: false, titleAr: 'نيترو NO₂', titleEn: 'Nitro NO2' },
  { label: 'OCH3', hidden: false, titleAr: 'ميثوكسي OCH₃', titleEn: 'Methoxy OCH3' },
  { label: 'CN', hidden: false, titleAr: 'سيانو CN', titleEn: 'Cyano CN' },
  { label: 'H', hidden: false, titleAr: 'هيدروجين H', titleEn: 'Hydrogen H' },
  { label: 'O', hidden: false, titleAr: 'أكسجين O', titleEn: 'Oxygen O' },
  { label: 'N', hidden: false, titleAr: 'نيتروجين N', titleEn: 'Nitrogen N' },
  { label: 'Cl', hidden: false, titleAr: 'كلور Cl', titleEn: 'Chlorine Cl' },
  { label: 'Br', hidden: false, titleAr: 'بروم Br', titleEn: 'Bromine Br' },
  { label: 'Na', hidden: false, titleAr: 'صوديوم Na', titleEn: 'Sodium Na' },
  { label: 'SO4^2-', hidden: false, titleAr: 'كبريتات SO₄²⁻', titleEn: 'Sulfate SO4^2-' },
  { label: 'Fe^3+', hidden: false, titleAr: 'حديد ثلاثي Fe³⁺', titleEn: 'Iron(III) Fe^3+' },
  { label: 'H3O^+', hidden: false, titleAr: 'هيدرونيوم H₃O⁺', titleEn: 'Hydronium H3O^+' },
  { label: 'NH4^+', hidden: false, titleAr: 'أمونيوم NH₄⁺', titleEn: 'Ammonium NH4^+' },
  { label: 'OH^-', hidden: false, titleAr: 'هيدروكسيد OH⁻', titleEn: 'Hydroxide OH^-' },
  { label: 'MnO4^-', hidden: false, titleAr: 'برمنجنات MnO₄⁻', titleEn: 'Permanganate MnO4^-' },
  { label: '^{235}_{92}U', hidden: false, titleAr: 'نظير يورانيوم-٢٣٥', titleEn: 'Uranium-235 Isotope' },
  { label: '+', hidden: false, titleAr: 'علامة +', titleEn: 'Plus +' },
];

const CHEM_STAMPS_LIST: Array<{ id: ChemStampKind; ar: string; en: string }> = [
  { id: 'benzene', ar: 'حلقة بنزين', en: 'Benzene Ring' },
  { id: 'naphthalene', ar: 'نفثالين (حلقتان)', en: 'Naphthalene' },
  { id: 'cyclohexane', ar: 'هكسان حلقي', en: 'Cyclohexane' },
  { id: 'cyclopentane', ar: 'بنتان حلقي', en: 'Cyclopentane' },
  { id: 'cyclobutane', ar: 'بيوتان حلقي', en: 'Cyclobutane' },
  { id: 'cyclopropane', ar: 'بروبان حلقي', en: 'Cyclopropane' },
  { id: 'propane_chain', ar: 'سلسلة بروبان', en: 'Propane Chain' },
  { id: 'butane_chain', ar: 'سلسلة بيوتان', en: 'Butane Chain' },
  { id: 'hexane_chain', ar: 'سلسلة هكسان', en: 'Hexane Chain' },
  { id: 'carboxyl_group', ar: 'مجموعة -COOH', en: 'Carboxyl -COOH' },
  { id: 'hydroxyl_group', ar: 'مجموعة -OH', en: 'Hydroxyl -OH' },
  { id: 'aldehyde_group', ar: 'مجموعة -CHO', en: 'Aldehyde -CHO' },
  { id: 'amino_group', ar: 'مجموعة -NH₂', en: 'Amino -NH2' },
  { id: 'nitro_group', ar: 'مجموعة -NO₂', en: 'Nitro -NO2' },
  { id: 'ester_group', ar: 'رابطة إستر -COO-', en: 'Ester -COO-' },
];

const BOND_PALETTE: Array<{ order: ChemistryBondOrder; ar: string; en: string }> = [
  { order: 'single', ar: 'أحادية —', en: 'Single —' },
  { order: 'double', ar: 'مزدوجة =', en: 'Double =' },
  { order: 'triple', ar: 'ثلاثية ≡', en: 'Triple ≡' },
  { order: 'wedge', ar: 'إسفينية ▸', en: 'Wedge ▸' },
  { order: 'dashed', ar: 'متقطعة ┈', en: 'Dashed ┈' },
  { order: 'dative', ar: 'تناسقية →', en: 'Dative →' },
  { order: 'aromatic', ar: 'أروماتية ◯', en: 'Aromatic ◯' },
  { order: 'ionic', ar: 'أيونية ⋯', en: 'Ionic ⋯' },
];

const APPARATUS_PALETTE: Array<{ kind: ChemistryApparatusKind; ar: string; en: string }> = [
  { kind: 'beaker', ar: 'كأس زجاجي', en: 'Beaker' },
  { kind: 'erlenmeyer', ar: 'دورق مخروطي', en: 'Erlenmeyer' },
  { kind: 'burette', ar: 'سحاحة معايرة', en: 'Burette' },
  { kind: 'round_flask', ar: 'دورق مستدير', en: 'Round Flask' },
  { kind: 'burner', ar: 'لهب بنزن', en: 'Bunsen Burner' },
  { kind: 'galvanic_cell', ar: 'خلية جلفانية', en: 'Galvanic Cell' },
  { kind: 'electrolysis_cell', ar: 'تحليل كهربائي', en: 'Electrolysis Cell' },
  { kind: 'distillation_unit', ar: 'جهاز تقطير', en: 'Distillation Unit' },
  { kind: 'test_tube_rack', ar: 'أنبوبة توصيل غاز', en: 'Gas Test Tube' },
  { kind: 'ph_meter_setup', ar: 'مقياس pH رقمي', en: 'Digital pH Meter' },
  { kind: 'bohr_atom', ar: 'نموذج بور الذري', en: 'Bohr Atom' },
  { kind: 'enthalpy_curve', ar: 'منحنى طاقة التفاعل', en: 'Enthalpy Curve' },
];

export const ChemistryStudioPage: React.FC<ChemistryStudioPageProps> = ({
  exams,
  banks = [],
  initialEditQuestion,
  initialShapeId,
  defaultExamId,
  defaultBankId,
  onBankCreated,
  onBack,
  onQuestionInserted,
}) => {
  const { language, user, apiFetch, notify } = useApp();
  const isAr = language === 'ar';

  const defaultAuthoringLang: 'ar' | 'en' =
    user?.preferences?.defaultExamLanguage || user?.preferredLanguage || language;

  const libCfg = useMemo(() => {
    const saved = user?.preferences?.librarySettings?.chemistry_organic;
    if (saved) return saved;
    return {
      ...DEFAULT_CHEMISTRY_LIBRARY_SETTINGS,
      defaultNumeralMode: defaultAuthoringLang === 'en' ? ('western' as const) : ('arabic_indic' as const),
    };
  }, [user?.preferences?.librarySettings?.chemistry_organic, defaultAuthoringLang]);
  const requireBank = user?.preferences?.requireBankSelection !== false;
  const autoSyncMcqAnswer = user?.preferences?.autoSyncMcqModelAnswer !== false;

  const initialPreset = useMemo(
    () => CHEMISTRY_PRESETS.find((p) => p.domain === libCfg.defaultDomain) || CHEMISTRY_PRESETS[0],
    [libCfg.defaultDomain]
  );

  const [scene, setScene] = useState<ChemistryScene>(() => {
    const base = cloneChemistryScene(initialPreset.scene);
    base.showGrid = libCfg.defaultShowGrid ?? false;
    base.showImplicitCarbons = libCfg.defaultShowImplicitCarbons ?? false;
    return localizeChemistryScene(base, libCfg.defaultNumeralMode);
  });

  const [history, setHistory] = useState<ChemistryScene[]>([]);
  const [redoStack, setRedoStack] = useState<ChemistryScene[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragSnapshotRef = useRef<ChemistryScene | null>(null);

  const [leftTab, setLeftTab] = useState<'tools' | 'calculator' | 'saved'>('tools');
  const [showPresetsDrawer, setShowPresetsDrawer] = useState(false);
  const [showQuickInsertBar, setShowQuickInsertBar] = useState(false);
  const [domainFilter, setDomainFilter] = useState<ChemistryDomain | 'all'>('all');
  const [presetSearch, setPresetSearch] = useState('');
  const [paletteSearch, setPaletteSearch] = useState('');
  const [savedSearch, setSavedSearch] = useState('');

  const [tool, setTool] = useState<ChemTool>({ mode: 'select' });
  const [snapToGrid, setSnapToGrid] = useState<boolean>(libCfg.defaultSnapToGrid ?? true);
  const [activeColor, setActiveColor] = useState<string>(libCfg.defaultStrokeColor || '#0f172a');
  const [pendingFromAtomId, setPendingFromAtomId] = useState<string | null>(null);
  const [hoverCursor, setHoverCursor] = useState<{ x: number; y: number } | null>(null);

  const [selectedAtomId, setSelectedAtomId] = useState<string | null>(null);
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [selectedArrowId, setSelectedArrowId] = useState<string | null>(null);
  const [selectedApparatusId, setSelectedApparatusId] = useState<string | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);

  // Saved personal library
  const [savedShapes, setSavedShapes] = useState<ChemistryDiagramRecord[]>([]);
  const [currentShapeId, setCurrentShapeId] = useState<string | null>(null);
  const [diagramTitle, setDiagramTitle] = useState<string>(
    isAr ? initialPreset.titleAr : initialPreset.titleEn
  );
  const [savingShape, setSavingShape] = useState(false);

  // Smart Equation Balancer & Molar Mass Tool
  const [eqInput, setEqInput] = useState('Fe + O2 -> Fe2O3');
  const [formulaInput, setFormulaInput] = useState('H2SO4');

  // Exam Question Insertion Composer
  const [localBanks, setLocalBanks] = useState<QuestionBank[]>(banks);
  useEffect(() => {
    setLocalBanks(banks);
  }, [banks]);
  const [quickBankOpen, setQuickBankOpen] = useState(false);
  const [quickBankTitle, setQuickBankTitle] = useState('');
  const [creatingBank, setCreatingBank] = useState(false);

  const [targetDestination, setTargetDestination] = useState<'exam' | 'bank'>(
    defaultBankId && !defaultExamId ? 'bank' : 'exam'
  );
  const [targetExamId, setTargetExamId] = useState<string>(defaultExamId || exams[0]?.id || '');
  const [targetBankId, setTargetBankId] = useState<string>(defaultBankId || banks[0]?.id || '');
  useEffect(() => {
    if (!targetBankId && localBanks.length > 0) {
      setTargetBankId(localBanks[0].id);
    }
  }, [localBanks, targetBankId]);
  const [targetSectionId, setTargetSectionId] = useState<string>(exams[0]?.sections?.[0]?.id || '');
  const [questionType, setQuestionType] = useState<QuestionType>(libCfg.defaultQuestionType || 'equations');
  const [placement, setPlacement] = useState<GeometryPlacement>(libCfg.defaultChemistryPlacement || 'below');
  const [marks, setMarks] = useState<number>(3);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [bloomLevel, setBloomLevel] = useState<BloomLevel>('apply');
  const [stemHtml, setStemHtml] = useState<string>(
    isAr ? initialPreset.suggestedStemAr : initialPreset.suggestedStemEn
  );
  const [modelAnswerHtml, setModelAnswerHtml] = useState<string>(
    isAr ? initialPreset.suggestedModelAnswerAr : initialPreset.suggestedModelAnswerEn
  );
  const [rubricHtml, setRubricHtml] = useState<string>('');
  const [options, setOptions] = useState<QuestionOption[]>([
    { id: 'copt_1', textHtml: '<p></p>', isCorrect: false },
    { id: 'copt_2', textHtml: '<p></p>', isCorrect: false },
    { id: 'copt_3', textHtml: '<p></p>', isCorrect: false },
    { id: 'copt_4', textHtml: '<p></p>', isCorrect: false },
  ]);
  const [lockOptionOrder, setLockOptionOrder] = useState<boolean>(
    initialEditQuestion ? Boolean(initialEditQuestion.lockOptionOrder) : true
  );
  const [langOverride, setLangOverride] = useState<'ar' | 'en' | null>(
    initialEditQuestion?.language || null
  );
  const [insertingQuestion, setInsertingQuestion] = useState(false);

  const chemTargetExam = targetDestination === 'exam' ? exams.find((e) => e.id === targetExamId) : undefined;
  const chemTargetBank = targetDestination === 'bank' ? localBanks.find((b) => b.id === targetBankId) : undefined;
  const chemLang: 'ar' | 'en' =
    langOverride ||
    chemTargetExam?.language ||
    chemTargetBank?.language ||
    user?.preferences?.defaultExamLanguage ||
    (scene.numeralMode === 'western' ? 'en' : 'ar');
  const chemDir: 'rtl' | 'ltr' = chemLang === 'en' ? 'ltr' : 'rtl';

  useEffect(() => {
    const selectedExam = exams.find((e) => e.id === targetExamId);
    if (selectedExam && !selectedExam.sections.some((s) => s.id === targetSectionId)) {
      setTargetSectionId(selectedExam.sections[0]?.id || '');
    }
  }, [targetExamId, exams, targetSectionId]);

  useEffect(() => {
    let active = true;
    apiFetch<{ shapes: ChemistryDiagramRecord[] }>('/api/chemistry-shapes')
      .then((res) => {
        if (active) setSavedShapes(res.shapes || []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [apiFetch]);

  useEffect(() => {
    if (initialEditQuestion) {
      if (initialEditQuestion.chemistryScene) {
        setScene(cloneChemistryScene(initialEditQuestion.chemistryScene));
      }
      if (initialEditQuestion.chemistryShapeId) {
        setCurrentShapeId(initialEditQuestion.chemistryShapeId);
      }
      if (initialEditQuestion.chemistryPlacement) {
        setPlacement(initialEditQuestion.chemistryPlacement);
      }
      if (initialEditQuestion.examId) {
        setTargetDestination('exam');
        setTargetExamId(initialEditQuestion.examId);
      } else if (initialEditQuestion.bankId) {
        setTargetDestination('bank');
        setTargetBankId(initialEditQuestion.bankId);
      }
      if (initialEditQuestion.sectionId) setTargetSectionId(initialEditQuestion.sectionId);
      setQuestionType(initialEditQuestion.type);
      setMarks(initialEditQuestion.marks);
      setDifficulty(initialEditQuestion.difficulty);
      setBloomLevel(initialEditQuestion.bloomLevel);
      setStemHtml(initialEditQuestion.stemHtml);
      setModelAnswerHtml(initialEditQuestion.modelAnswerHtml);
      setRubricHtml(initialEditQuestion.rubricHtml || '');
      if (initialEditQuestion.options && initialEditQuestion.options.length > 0) {
        setOptions(initialEditQuestion.options);
      }
      setLockOptionOrder(Boolean(initialEditQuestion.lockOptionOrder));
      setLangOverride(initialEditQuestion.language || null);
    }
  }, [initialEditQuestion]);

  useEffect(() => {
    if (initialShapeId && savedShapes.length > 0) {
      const found = savedShapes.find((s) => s.id === initialShapeId);
      if (found) {
        setScene(cloneChemistryScene(found.scene));
        setCurrentShapeId(found.id);
        setDiagramTitle(found.title);
      }
    }
  }, [initialShapeId, savedShapes]);

  const commitScene = (next: ChemistryScene) => {
    setHistory((prev) => [...prev.slice(-24), scene]);
    setRedoStack([]);
    setScene(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [scene, ...r]);
    setHistory((h) => h.slice(0, -1));
    setScene(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nxt = redoStack[0];
    setHistory((h) => [...h, scene]);
    setRedoStack((r) => r.slice(1));
    setScene(nxt);
  };

  const clearSelections = () => {
    setSelectedAtomId(null);
    setSelectedBondId(null);
    setSelectedArrowId(null);
    setSelectedApparatusId(null);
    setSelectedAnnotationId(null);
  };

  const analysis = useMemo(() => analyzeChemistryScene(scene), [scene]);
  const eqBalanced = useMemo(() => balanceChemicalEquation(eqInput), [eqInput]);
  const molarCalc = useMemo(() => calculateMolarMass(formulaInput), [formulaInput]);

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    return CHEMISTRY_PRESETS.filter((p) => {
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

  const handleStartBlankCanvas = () => {
    clearSelections();
    setPendingFromAtomId(null);
    setCurrentShapeId(null);
    commitScene({
      ...cloneChemistryScene(scene),
      presetKey: undefined,
      atoms: [],
      bonds: [],
      arrows: [],
      apparatus: [],
      annotations: [],
    });
    setDiagramTitle(isAr ? 'رسم كيميائي حر من الصفر' : 'Scratch Chemistry Diagram');
    notify(isAr ? 'تم فتح لوحة فارغة للرسم الحر من الصفر' : 'Opened clean canvas for scratch drawing', 'info');
  };

  const handleInsertConditionArrow = (aboveText: string, belowText: string, kind: ChemistryArrowKind = 'forward') => {
    const next = cloneChemistryScene(scene);
    next.arrows.push({
      id: `arr_${Date.now().toString(36)}`,
      x1: Math.round(scene.width / 2 - 52),
      y1: Math.round(scene.height / 2),
      x2: Math.round(scene.width / 2 + 52),
      y2: Math.round(scene.height / 2),
      kind,
      aboveText,
      belowText,
      color: activeColor,
    });
    commitScene(next);
  };

  const handleApplyPreset = (presetKey: string) => {
    const p = CHEMISTRY_PRESETS.find((x) => x.key === presetKey);
    if (!p) return;
    clearSelections();
    setPendingFromAtomId(null);
    setCurrentShapeId(null);
    commitScene(localizeChemistryScene(p.scene, scene.numeralMode));
    setDiagramTitle(isAr ? p.titleAr : p.titleEn);
    if (!initialEditQuestion) {
      setStemHtml(isAr ? p.suggestedStemAr : p.suggestedStemEn);
      setModelAnswerHtml(isAr ? p.suggestedModelAnswerAr : p.suggestedModelAnswerEn);
    }
  };

  const handleCanvasClick = (pt: { x: number; y: number }) => {
    if (tool.mode === 'atom') {
      const next = cloneChemistryScene(scene);
      next.atoms.push({
        id: `at_${Date.now().toString(36)}`,
        label: tool.label,
        x: pt.x,
        y: pt.y,
        hiddenCarbon: Boolean(tool.hiddenCarbon),
        color: activeColor,
      });
      commitScene(next);
    } else if (tool.mode === 'arrow') {
      const next = cloneChemistryScene(scene);
      next.arrows.push({
        id: `arr_${Date.now().toString(36)}`,
        x1: Math.max(24, pt.x - 45),
        y1: pt.y,
        x2: Math.min(scene.width - 24, pt.x + 45),
        y2: pt.y,
        kind: tool.kind,
        aboveText: tool.kind === 'equilibrium' ? 'Δ' : '',
        color: activeColor,
      });
      commitScene(next);
    } else if (tool.mode === 'apparatus') {
      const next = cloneChemistryScene(scene);
      next.apparatus.push({
        id: `app_${Date.now().toString(36)}`,
        kind: tool.kind,
        x: pt.x,
        y: pt.y,
        scale: 0.95,
        color: activeColor,
        liquidColor: '#bae6fd',
        atomicNumber: tool.kind === 'bohr_atom' ? 6 : undefined,
        label: isAr ? APPARATUS_PALETTE.find((a) => a.kind === tool.kind)?.ar : APPARATUS_PALETTE.find((a) => a.kind === tool.kind)?.en,
      });
      commitScene(next);
    } else if (tool.mode === 'text') {
      const next = cloneChemistryScene(scene);
      const id = `an_${Date.now().toString(36)}`;
      next.annotations.push({
        id,
        x: pt.x,
        y: pt.y,
        text: isAr ? 'صيغة / ملاحظة' : 'Label',
        color: activeColor,
        fontSize: 13,
        fontWeight: 'bold',
      });
      commitScene(next);
      clearSelections();
      setSelectedAnnotationId(id);
      setTool({ mode: 'select' });
    } else {
      clearSelections();
      setPendingFromAtomId(null);
    }
  };

  const handleSelectAtom = (atomId: string) => {
    if (tool.mode === 'bond') {
      if (!pendingFromAtomId) {
        setPendingFromAtomId(atomId);
        return;
      }
      if (pendingFromAtomId === atomId) {
        setPendingFromAtomId(null);
        return;
      }
      const next = cloneChemistryScene(scene);
      next.bonds.push({
        id: `bd_${Date.now().toString(36)}`,
        fromId: pendingFromAtomId,
        toId: atomId,
        order: tool.order,
        color: activeColor,
      });
      commitScene(next);
      setPendingFromAtomId(null);
      return;
    }
    clearSelections();
    setSelectedAtomId(atomId);
  };

  const handleMoveAtom = (id: string, x: number, y: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    setScene((prev) => ({
      ...prev,
      atoms: prev.atoms.map((a) => (a.id === id ? { ...a, x, y } : a)),
    }));
  };

  const handleMoveApparatus = (id: string, x: number, y: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    setScene((prev) => ({
      ...prev,
      apparatus: prev.apparatus.map((ap) => (ap.id === id ? { ...ap, x, y } : ap)),
    }));
  };

  const handleMoveAnnotation = (id: string, x: number, y: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    setScene((prev) => ({
      ...prev,
      annotations: prev.annotations.map((an) => (an.id === id ? { ...an, x, y } : an)),
    }));
  };

  const handleMoveAtomLabel = (id: string, dx: number, dy: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    const cx = Math.max(-200, Math.min(200, Math.round(dx)));
    const cy = Math.max(-200, Math.min(200, Math.round(dy)));
    setScene((prev) => ({
      ...prev,
      atoms: prev.atoms.map((a) => (a.id === id ? { ...a, labelDx: cx, labelDy: cy } : a)),
    }));
  };

  const handleMoveBondLabel = (id: string, dx: number, dy: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    const cx = Math.max(-200, Math.min(200, Math.round(dx)));
    const cy = Math.max(-200, Math.min(200, Math.round(dy)));
    setScene((prev) => ({
      ...prev,
      bonds: prev.bonds.map((b) => (b.id === id ? { ...b, labelDx: cx, labelDy: cy } : b)),
    }));
  };

  const handleMoveArrowLabel = (id: string, which: 'above' | 'below', dx: number, dy: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    const cx = Math.max(-200, Math.min(200, Math.round(dx)));
    const cy = Math.max(-200, Math.min(200, Math.round(dy)));
    setScene((prev) => ({
      ...prev,
      arrows: prev.arrows.map((ar) =>
        ar.id === id ? (which === 'above' ? { ...ar, aboveDx: cx, aboveDy: cy } : { ...ar, belowDx: cx, belowDy: cy }) : ar
      ),
    }));
  };

  const handleMoveApparatusLabel = (id: string, dx: number, dy: number) => {
    if (!dragSnapshotRef.current) dragSnapshotRef.current = cloneChemistryScene(scene);
    const cx = Math.max(-200, Math.min(200, Math.round(dx)));
    const cy = Math.max(-200, Math.min(200, Math.round(dy)));
    setScene((prev) => ({
      ...prev,
      apparatus: prev.apparatus.map((ap) => (ap.id === id ? { ...ap, labelDx: cx, labelDy: cy } : ap)),
    }));
  };

  const handleDeleteAtomLabel = (id: string) => {
    const next = cloneChemistryScene(scene);
    next.atoms = next.atoms.map((a) => (a.id === id ? { ...a, hideLabel: true } : a));
    commitScene(next);
  };

  const handleDeleteBondLabel = (id: string) => {
    const next = cloneChemistryScene(scene);
    next.bonds = next.bonds.map((b) => (b.id === id ? { ...b, hideLabel: true } : b));
    commitScene(next);
  };

  const handleDeleteArrowLabel = (id: string, which: 'above' | 'below') => {
    const next = cloneChemistryScene(scene);
    next.arrows = next.arrows.map((ar) =>
      ar.id === id
        ? which === 'above'
          ? { ...ar, aboveText: undefined }
          : { ...ar, belowText: undefined }
        : ar
    );
    commitScene(next);
  };

  const handleDeleteApparatusLabel = (id: string) => {
    const next = cloneChemistryScene(scene);
    next.apparatus = next.apparatus.map((ap) => (ap.id === id ? { ...ap, hideLabel: true } : ap));
    commitScene(next);
  };

  const handleDeleteAnnotation = (id: string) => {
    const next = cloneChemistryScene(scene);
    next.annotations = next.annotations.filter((an) => an.id !== id);
    if (selectedAnnotationId === id) setSelectedAnnotationId(null);
    commitScene(next);
  };

  const handleDragCommit = () => {
    if (dragSnapshotRef.current) {
      setHistory((prev) => [...prev.slice(-24), dragSnapshotRef.current!]);
      setRedoStack([]);
      dragSnapshotRef.current = null;
    }
  };

  const handleDeleteSelected = () => {
    const next = cloneChemistryScene(scene);
    if (selectedAtomId) {
      next.atoms = next.atoms.filter((a) => a.id !== selectedAtomId);
      next.bonds = next.bonds.filter((b) => b.fromId !== selectedAtomId && b.toId !== selectedAtomId);
      setSelectedAtomId(null);
    } else if (selectedBondId) {
      next.bonds = next.bonds.filter((b) => b.id !== selectedBondId);
      setSelectedBondId(null);
    } else if (selectedArrowId) {
      next.arrows = next.arrows.filter((ar) => ar.id !== selectedArrowId);
      setSelectedArrowId(null);
    } else if (selectedApparatusId) {
      next.apparatus = next.apparatus.filter((ap) => ap.id !== selectedApparatusId);
      setSelectedApparatusId(null);
    } else if (selectedAnnotationId) {
      next.annotations = next.annotations.filter((an) => an.id !== selectedAnnotationId);
      setSelectedAnnotationId(null);
    } else {
      return;
    }
    commitScene(next);
  };

  const handleSaveToLibrary = async (): Promise<ChemistryDiagramRecord | null> => {
    if (!diagramTitle.trim()) {
      notify(isAr ? 'أدخل عنواناً للشكل الكيميائي قبل الحفظ.' : 'Enter a diagram title first.', 'error');
      return null;
    }
    setSavingShape(true);
    try {
      const payload = {
        title: diagramTitle.trim(),
        domain: scene.domain,
        gradeBand: 'secondary' as const,
        presetKey: scene.presetKey,
        scene,
      };
      if (currentShapeId) {
        const res = await apiFetch<{ shape: ChemistryDiagramRecord }>(`/api/chemistry-shapes/${currentShapeId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSavedShapes((prev) => prev.map((s) => (s.id === res.shape.id ? res.shape : s)));
        notify(isAr ? 'تم تحديث الشكل الكيميائي في مكتبتك.' : 'Chemistry diagram updated.', 'success');
        return res.shape;
      } else {
        const res = await apiFetch<{ shape: ChemistryDiagramRecord }>('/api/chemistry-shapes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSavedShapes((prev) => [res.shape, ...prev]);
        setCurrentShapeId(res.shape.id);
        notify(isAr ? 'تم حفظ الشكل في مكتبة الكيمياء الخاصة بك.' : 'Saved to your chemistry library.', 'success');
        return res.shape;
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
      return null;
    } finally {
      setSavingShape(false);
    }
  };

  const handleDownloadPng = async () => {
    const dataUrl = await renderChemistrySceneToPngDataUrl(scene);
    if (!dataUrl) {
      notify(isAr ? 'تعذر تصدير الصورة.' : 'PNG export failed.', 'error');
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${(diagramTitle || 'chemistry_diagram').replace(/[^\w\u0600-\u06FF-]+/g, '_')}.png`;
    a.click();
    notify(isAr ? 'تم تنزيل صورة PNG عالية الدقة.' : 'High-res PNG downloaded.', 'success');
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
        body: JSON.stringify({ title, subject: scene.numeralMode === 'western' ? 'Chemistry' : 'الكيمياء' }),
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

  const syncChemMcqModelAnswer = (nextOpts: QuestionOption[], qTypeVal: QuestionType) => {
    if (!autoSyncMcqAnswer) return;
    if (!['mcq_single', 'mcq_multi', 'mcq_justify'].includes(qTypeVal)) return;
    const isEnScene = chemLang === 'en';
    const letters = isEnScene ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
    const picked = nextOpts
      .map((o, idx) => ({ o, idx }))
      .filter((x) => x.o.isCorrect)
      .map((x) => {
        const plain = stripChemHtmlPlain(x.o.textHtml);
        return `(${letters[x.idx] || x.idx + 1})${plain ? ` ${plain}` : ''}`;
      });
    if (picked.length > 0) {
      setModelAnswerHtml(
        isEnScene
          ? `<p>Correct answer: ${picked.join(', ')}</p>`
          : `<p>الإجابة الصحيحة: ${picked.join(' ، ')}</p>`
      );
    }
  };

  const handleInsertQuestion = async () => {
    if (!stripChemHtmlPlain(stemHtml) || !stripChemHtmlPlain(modelAnswerHtml)) {
      notify(isAr ? 'نص السؤال ونموذج الإجابة مطلوبة.' : 'Question stem and model answer are required.', 'error');
      return;
    }
    if (targetDestination === 'exam' && !targetExamId) {
      notify(isAr ? 'اختر مجلد الامتحان الهدف أولاً.' : 'Select a target exam folder.', 'error');
      return;
    }
    if (targetDestination === 'bank' && requireBank && !targetBankId) {
      notify(isAr ? 'اختر بنك الأسئلة الهدف أو أنشئ بنكاً جديداً أولاً.' : 'Select or create a target question bank first.', 'error');
      return;
    }
    const isMcq = questionType === 'mcq_single' || questionType === 'mcq_multi' || questionType === 'mcq_justify';
    if (isMcq && !options.some((o) => o.isCorrect)) {
      notify(isAr ? 'حدّد الاختيار الصحيح في سؤال الاختيار من متعدد.' : 'Mark at least one correct option.', 'error');
      return;
    }
    setInsertingQuestion(true);
    try {
      let boundShapeId = currentShapeId;
      if (!boundShapeId) {
        const saved = await handleSaveToLibrary();
        if (saved) boundShapeId = saved.id;
      }
      const showRubric = !['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(questionType);
      const payload: Partial<Question> = {
        examId: targetDestination === 'exam' ? targetExamId : undefined,
        bankId: targetDestination === 'bank' ? targetBankId || undefined : undefined,
        sectionId: targetDestination === 'exam' ? targetSectionId : undefined,
        type: questionType,
        stemHtml: ensureChemRichHtml(stemHtml),
        modelAnswerHtml: ensureChemRichHtml(modelAnswerHtml),
        rubricHtml: showRubric && stripChemHtmlPlain(rubricHtml) ? ensureChemRichHtml(rubricHtml) : undefined,
        marks: Math.max(0.5, Number(marks) || 1),
        difficulty,
        bloomLevel,
        language: chemLang,
        chemistryShapeId: boundShapeId || undefined,
        chemistryPlacement: placement,
        chemistryScene: scene,
        options: isMcq ? options.map((o) => ({ ...o, textHtml: ensureChemRichHtml(o.textHtml) })) : undefined,
        lockOptionOrder: isMcq ? lockOptionOrder : undefined,
      };
      if (initialEditQuestion) {
        const res = await apiFetch<{ question: Question }>(`/api/questions/${initialEditQuestion.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify(isAr ? 'تم تحديث سؤال الكيمياء في الامتحان.' : 'Chemistry question updated.', 'success');
        onQuestionInserted(res.question.examId || res.question.bankId || '', res.question, true);
      } else {
        const res = await apiFetch<{ question: Question }>('/api/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify(isAr ? 'تم إدراج السؤال الكيميائي مع الشكل المرتبط بنجاح!' : 'Chemistry question inserted!', 'success');
        onQuestionInserted(res.question.examId || res.question.bankId || '', res.question, false);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Insert failed', 'error');
    } finally {
      setInsertingQuestion(false);
    }
  };

  const selectedAtom = scene.atoms.find((a) => a.id === selectedAtomId) || null;
  const selectedBond = scene.bonds.find((b) => b.id === selectedBondId) || null;
  const selectedArrow = scene.arrows.find((ar) => ar.id === selectedArrowId) || null;
  const selectedApparatus = scene.apparatus.find((ap) => ap.id === selectedApparatusId) || null;
  const selectedAnnotation = scene.annotations.find((an) => an.id === selectedAnnotationId) || null;

  return (
    <div className="space-y-4">
      {/* Top Frosted Native Toolbar */}
      <div className="native-toolbar rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={isAr ? 'العودة' : 'Back'}
            >
              {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            </button>
          )}
          <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {isAr ? 'استوديو الكيمياء والمركبات العضوية' : 'Organic Chemistry & Reactions Studio'}
            </h1>
            <p className="text-xs text-slate-500">
              {isAr
                ? 'حلقات بنزين · موازن معادلات وكتلة مولية · خلايا جلفانية · ربط مباشر بالورقة A4'
                : 'Benzene rings · Equation balancer & molar mass · Galvanic cells · Direct A4 binding'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="native-segmented">
            <button
              type="button"
              onClick={() => setScene((s) => localizeChemistryScene(s, 'arabic_indic'))}
              className={scene.numeralMode === 'arabic_indic' ? 'native-seg-active' : 'native-seg-idle'}
            >
              ١٢٣ عربي
            </button>
            <button
              type="button"
              onClick={() => setScene((s) => localizeChemistryScene(s, 'western'))}
              className={scene.numeralMode === 'western' ? 'native-seg-active' : 'native-seg-idle'}
            >
              123 EN
            </button>
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            PNG
          </button>
          <button
            type="button"
            onClick={handleSaveToLibrary}
            disabled={savingShape}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {savingShape ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ في مكتبتي' : 'Save Shape'}
          </button>
        </div>
      </div>

      {/* Collapsible Curriculum Presets & Quick-Insert Control Header */}
      <div className="surface-card rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {isAr
                ? `مكتبة القوالب والمعادلات الكيميائية الجاهزة (${CHEMISTRY_PRESETS.length})`
                : `Chemistry Presets Library (${CHEMISTRY_PRESETS.length})`}
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold truncate max-w-[220px]">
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
              className="px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 whitespace-nowrap"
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
                  : `إدراج سريع (${CHEM_STAMPS_LIST.length + CHEMISTRY_CONDITION_CHIPS.length})`
                : showQuickInsertBar
                ? 'Hide Quick Insert'
                : `Quick Insert (${CHEM_STAMPS_LIST.length + CHEMISTRY_CONDITION_CHIPS.length})`}
            </button>
            <button
              type="button"
              onClick={() => setShowPresetsDrawer((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                showPresetsDrawer
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-emerald-500'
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
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث: بنزين، فينول، دانيال، تحليل كهربي، تقطير...' : 'Search: benzene, phenol, electrolysis, distillation...'}
                  className="ps-8 pe-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 w-72"
                />
                {presetSearch && (
                  <button
                    type="button"
                    onClick={() => setPresetSearch('')}
                    className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'الكل', 'All'],
                    ['organic_structures', 'عضوية وحلقات', 'Organic'],
                    ['reactions_stoichiometry', 'تفاعلات ورنين', 'Reactions'],
                    ['electrochemistry_labs', 'كهربية ومعامل', 'Labs'],
                    ['atomic_bonding', 'ذرية وروابط', 'Atomic'],
                    ['thermodynamics_kinetics', 'طاقة ونووية', 'Thermo & Nuclear'],
                  ] as const
                ).map(([k, ar, en]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDomainFilter(k)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      domainFilter === k
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? ar : en}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {filteredPresets.map((p) => {
                const active = scene.presetKey === p.key;
                const previewScene = localizeChemistryScene(p.scene, scene.numeralMode);
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => handleApplyPreset(p.key)}
                    className={`shrink-0 w-[200px] text-start p-2 rounded-xl border transition-colors flex flex-col gap-1.5 ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-emerald-400'
                    }`}
                  >
                    <div className="w-full h-[76px] rounded-lg border border-slate-200 bg-white overflow-hidden pointer-events-none">
                      <ChemistrySvgRenderer scene={previewScene} className="w-full h-full object-contain" />
                    </div>
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {isAr ? p.titleAr : p.titleEn}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {isAr ? p.subtitleAr : p.subtitleEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Panel: Scratch CAD Tools / Equation Balancer & Molar Mass / Saved */}
        <div className="xl:col-span-4 surface-card p-3.5 space-y-3">
          <div className="native-segmented w-full grid grid-cols-3 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLeftTab('tools')}
              className={leftTab === 'tools' ? 'native-seg-active' : 'native-seg-idle'}
            >
              {isAr ? 'أدوات الرسم الحر' : 'Scratch CAD'}
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('calculator')}
              className={leftTab === 'calculator' ? 'native-seg-active' : 'native-seg-idle'}
            >
              {isAr ? 'الموازن والكتلة' : 'Balancer'}
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('saved')}
              className={leftTab === 'saved' ? 'native-seg-active' : 'native-seg-idle'}
            >
              {isAr ? `المحفوظ (${savedShapes.length})` : `Saved (${savedShapes.length})`}
            </button>
          </div>

          {leftTab === 'tools' && (
            <div className="space-y-3.5 max-h-[610px] overflow-y-auto pe-1">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTool({ mode: 'select' });
                    setPendingFromAtomId(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                    tool.mode === 'select'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                  {isAr ? 'تحديد وتحريك' : 'Select / Move'}
                </button>
                <button
                  type="button"
                  onClick={() => setTool({ mode: 'text' })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                    tool.mode === 'text'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  {isAr ? 'نص توضيحي' : 'Text Label'}
                </button>
                <button
                  type="button"
                  onClick={handleStartBlankCanvas}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 flex items-center gap-1"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  {isAr ? 'لوحة فارغة' : 'Clear'}
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={paletteSearch}
                  onChange={(e) => setPaletteSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث في الأدوات (بنزين، رابطة، ذرة، سحاحة...)...' : 'Search stamps, bonds, atoms, apparatus...'}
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

              {/* Quick Ring & Chain Stamps */}
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1">
                    <Hexagon className="w-3.5 h-3.5" />
                    {isAr ? 'ختم الحلقات والمجموعات فوراً' : 'Instant Ring & Group Stamps'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {CHEM_STAMPS_LIST.filter((st) => {
                    const q = paletteSearch.trim().toLowerCase();
                    if (!q) return true;
                    return st.ar.toLowerCase().includes(q) || st.en.toLowerCase().includes(q);
                  })
                    .slice(0, paletteSearch.trim() ? CHEM_STAMPS_LIST.length : 8)
                    .map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          commitScene(
                            insertChemStamp(scene, st.id, scene.width / 2, scene.height / 2, activeColor)
                          )
                        }
                        className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 text-start truncate"
                      >
                        + {isAr ? st.ar : st.en}
                      </button>
                    ))}
                </div>
              </div>

              {/* Bond Tools */}
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5">
                  {isAr ? 'رسم الروابط الكيميائية (انقر ذرتين للربط)' : 'Draw Chemical Bonds (Click 2 atoms)'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BOND_PALETTE.filter((bp) => {
                    const q = paletteSearch.trim().toLowerCase();
                    if (!q) return true;
                    return bp.ar.toLowerCase().includes(q) || bp.en.toLowerCase().includes(q);
                  }).map((bp) => (
                    <button
                      key={bp.order}
                      type="button"
                      onClick={() => {
                        setTool({ mode: 'bond', order: bp.order });
                        setPendingFromAtomId(null);
                      }}
                      className={`px-2 py-1.5 rounded-lg text-xs font-bold border ${
                        tool.mode === 'bond' && tool.order === bp.order
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? bp.ar : bp.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Atoms & Functional Groups */}
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                  <Atom className="w-3.5 h-3.5" />
                  {isAr ? 'إدراج ذرات ومجموعات وظيفية (انقر باللوحة)' : 'Place Atoms & Groups (Click canvas)'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ATOM_PALETTE.filter((at) => {
                    const q = paletteSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      at.label.toLowerCase().includes(q) ||
                      at.titleAr.toLowerCase().includes(q) ||
                      at.titleEn.toLowerCase().includes(q)
                    );
                  }).map((at, idx) => (
                    <button
                      key={`${at.label}_${idx}`}
                      type="button"
                      onClick={() => setTool({ mode: 'atom', label: at.label, hiddenCarbon: at.hidden })}
                      title={isAr ? at.titleAr : at.titleEn}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${
                        tool.mode === 'atom' &&
                        tool.label === at.label &&
                        Boolean(tool.hiddenCarbon) === Boolean(at.hidden)
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {at.hidden ? (isAr ? 'كربون هيكلي' : 'Skeletal C') : at.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reaction Arrows */}
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5">
                  {isAr ? 'أسهم التفاعلات الكيميائية' : 'Reaction Arrows'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['forward', 'سهم أمامي →', 'Forward →'],
                      ['equilibrium', 'سهم اتزان ⇌', 'Equilibrium ⇌'],
                      ['resonance', 'رنين ↔', 'Resonance ↔'],
                      ['no_reaction', 'لا يحدث تفاعل ↛', 'No Reaction'],
                    ] as const
                  ).map(([kind, ar, en]) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setTool({ mode: 'arrow', kind })}
                      className={`px-2 py-1.5 rounded-lg text-xs font-bold border ${
                        tool.mode === 'arrow' && tool.kind === kind
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? ar : en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Apparatus */}
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5">
                  {isAr ? 'الزجاجيات والأدوات المخبرية' : 'Lab Apparatus & Diagrams'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {APPARATUS_PALETTE.filter((ap) => {
                    const q = paletteSearch.trim().toLowerCase();
                    if (!q) return true;
                    return ap.ar.toLowerCase().includes(q) || ap.en.toLowerCase().includes(q);
                  }).map((ap) => (
                    <button
                      key={ap.kind}
                      type="button"
                      onClick={() => setTool({ mode: 'apparatus', kind: ap.kind })}
                      className={`px-2 py-1.5 rounded-lg text-xs font-bold border ${
                        tool.mode === 'apparatus' && tool.kind === ap.kind
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isAr ? ap.ar : ap.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Color */}
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5">{isAr ? 'اللون النشط' : 'Active Color'}</div>
                <div className="flex items-center gap-2">
                  {CHEMISTRY_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setActiveColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full border-2 transition ${
                        activeColor === hex ? 'border-emerald-500 scale-110' : 'border-white shadow'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {leftTab === 'calculator' && (
            <div className="space-y-4">
              {/* Stoichiometric Equation Balancer */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="w-4 h-4" />
                  {isAr ? 'موازن المعادلات الكيميائية التلقائي' : 'Auto Stoichiometric Equation Balancer'}
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={eqInput}
                  onChange={(e) => setEqInput(e.target.value)}
                  placeholder="Fe + O2 -> Fe2O3"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                />
                <div className="flex flex-wrap gap-1">
                  {[
                    'Fe + O2 -> Fe2O3',
                    'C3H8 + O2 -> CO2 + H2O',
                    'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2',
                    'Al + H2SO4 -> Al2(SO4)3 + H2',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setEqInput(sample)}
                      className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono hover:border-emerald-500"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
                {eqBalanced.ok ? (
                  <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div dir="ltr" className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200 text-center">
                      {eqBalanced.balancedEquation}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setModelAnswerHtml((prev) => `${prev}${eqBalanced.balancedHtml}`);
                          notify(isAr ? 'تمت إضافة المعادلة الموزونة لنموذج الإجابة.' : 'Added to model answer.', 'success');
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        {isAr ? 'إدراج في نموذج الإجابة' : 'Copy to Answer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStemHtml((prev) => `${prev}${eqBalanced.balancedHtml}`);
                          notify(isAr ? 'تمت إضافة المعادلة لنص السؤال.' : 'Added to question stem.', 'success');
                        }}
                        className="flex-1 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold"
                      >
                        {isAr ? 'إدراج في السؤال' : 'Copy to Stem'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-600 font-semibold">{eqBalanced.error}</p>
                )}
              </div>

              {/* Molar Mass Calculator */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-700 dark:text-sky-300">
                  <Calculator className="w-4 h-4" />
                  {isAr ? 'حاسبة الكتلة المولية الدقيقة (g/mol)' : 'Exact Molar Mass Calculator'}
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={formulaInput}
                  onChange={(e) => setFormulaInput(e.target.value)}
                  placeholder="Ca(OH)2 or CuSO4.5H2O"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                />
                {molarCalc.ok ? (
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span dir="ltr" className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {molarCalc.normalizedFormula}
                      </span>
                      <span dir="ltr" className="text-sm font-extrabold text-sky-700 dark:text-sky-300">
                        {molarCalc.molarMass} g/mol
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 space-y-0.5">
                      {molarCalc.breakdown.map((b) => (
                        <div key={b.element} className="flex justify-between">
                          <span>
                            {b.element} ({b.nameAr}) × {b.count}
                          </span>
                          <span dir="ltr">{b.subtotal} g</span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                        onClick={() => {
                        setModelAnswerHtml(
                          (prev) =>
                            `${prev}<p>${isAr ? 'الكتلة المولية للمركب' : 'Molar mass of'} ${molarCalc.normalizedFormula} = <strong>${molarCalc.molarMass} g/mol</strong></p>`
                        );
                        notify(isAr ? 'تم نسخ الكتلة المولية لنموذج الإجابة.' : 'Molar mass copied.', 'success');
                      }}
                      className="w-full mt-1 py-1.5 rounded-lg bg-sky-600 text-white text-[11px] font-bold"
                    >
                      {isAr ? 'نسخ الناتج لنموذج الإجابة' : 'Copy Result to Answer'}
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-600 font-semibold">{molarCalc.error}</p>
                )}
              </div>
            </div>
          )}

          {leftTab === 'saved' && (
            <div className="space-y-2 max-h-[480px] overflow-y-auto pe-1">
              {savedShapes.length > 0 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={savedSearch}
                    onChange={(e) => setSavedSearch(e.target.value)}
                    placeholder={isAr ? 'بحث في المحفوظات الكيميائية...' : 'Search saved diagrams...'}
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
                const visibleSaved = sq ? savedShapes.filter((s) => s.title.toLowerCase().includes(sq)) : savedShapes;
                if (savedShapes.length === 0) {
                  return (
                    <div className="text-center py-8 text-xs text-slate-500">
                      {isAr ? 'لا توجد أشكال كيميائية محفوظة بعد.' : 'No saved chemistry diagrams yet.'}
                    </div>
                  );
                }
                if (visibleSaved.length === 0) {
                  return (
                    <div className="text-center py-6 text-xs text-slate-500">
                      {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No matching saved diagrams.'}
                    </div>
                  );
                }
                return visibleSaved.map((sh) => (
                  <div
                    key={sh.id}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                      currentShapeId === sh.id
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        commitScene(cloneChemistryScene(sh.scene));
                        setCurrentShapeId(sh.id);
                        setDiagramTitle(sh.title);
                      }}
                      className="flex-1 flex items-center gap-2.5 text-start min-w-0"
                    >
                      <div className="w-16 h-12 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0">
                        <ChemistrySvgRenderer scene={sh.scene} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{sh.title}</div>
                        <div className="text-[10px] text-slate-500">
                          {new Date(sh.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/chemistry-shapes/${sh.id}`, { method: 'DELETE' });
                          setSavedShapes((prev) => prev.filter((x) => x.id !== sh.id));
                          if (currentShapeId === sh.id) setCurrentShapeId(null);
                          notify(isAr ? 'تم حذف الشكل.' : 'Deleted.', 'success');
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Delete failed', 'error');
                        }
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>

        {/* Center + Right: Interactive Canvas + Quick Inspector + Question Binding */}
        <div className="xl:col-span-8 space-y-4">
          {/* Canvas Card */}
          <div className="surface-card p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={diagramTitle}
                onChange={(e) => setDiagramTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الشكل الكيميائي...' : 'Chemistry diagram title...'}
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-slate-50 dark:bg-slate-800/70"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setScene((s) => ({ ...s, showGrid: !s.showGrid }))}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                    scene.showGrid ? 'bg-sky-50 border-sky-300 text-sky-700' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  {isAr ? 'الشبكة' : 'Grid'}
                </button>
                <button
                  type="button"
                  onClick={() => setSnapToGrid((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                    snapToGrid ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isAr ? 'محاذاة الشبكة' : 'Snap'}
                </button>
                <button
                  type="button"
                  onClick={() => setScene((s) => ({ ...s, showImplicitCarbons: !s.showImplicitCarbons }))}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                    scene.showImplicitCarbons
                      ? 'bg-violet-50 border-violet-300 text-violet-700'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {isAr ? 'إظهار ذرات C' : 'Show C'}
                </button>
                <button
                  type="button"
                  onClick={() => commitScene(fitChemistrySceneToCanvas(scene))}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  {isAr ? 'ملاءمة' : 'Fit'}
                </button>
              </div>
            </div>

            {/* Live Chemical Formula & Unsaturation Readout Ribbon */}
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                {isAr ? analysis.summaryAr : analysis.summaryEn}
              </span>
              {tool.mode === 'bond' && (
                <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  {pendingFromAtomId
                    ? isAr
                      ? 'اختر الذرة الثانية لإكمال الرابطة...'
                      : 'Click destination atom...'
                    : isAr
                    ? 'انقر الذرة الأولى لبدء الرابطة'
                    : 'Click first atom to bond'}
                </span>
              )}
            </div>

            {/* Collapsible Quick-Insert Bar (Stamps & Reaction Conditions) */}
            {showQuickInsertBar && (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'إدراج سريع للحلقات والمجموعات الوظيفية وشروط التفاعل:' : 'Quick Insert — Rings, Functional Groups & Conditions:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQuickInsertBar(false)}
                    className="text-[11px] font-bold text-slate-500 hover:text-rose-600 inline-flex items-center gap-1"
                  >
                    <EyeOff className="w-3 h-3" />
                    {isAr ? 'إخفاء' : 'Hide'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CHEM_STAMPS_LIST.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        commitScene(insertChemStamp(scene, st.id, scene.width / 2, scene.height / 2, activeColor))
                      }
                      className="px-2 py-1 text-[11px] font-bold rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 hover:text-emerald-700 whitespace-nowrap"
                    >
                      + {isAr ? st.ar : st.en}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500">
                    {isAr ? 'أسهم بشروط جاهزة:' : 'Condition Arrows:'}
                  </span>
                  {CHEMISTRY_CONDITION_CHIPS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleInsertConditionArrow(ch.aboveText, ch.belowText, ch.kind || 'forward')}
                      className="px-2 py-0.5 text-[10px] font-bold rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 whitespace-nowrap"
                    >
                      → {isAr ? ch.labelAr : ch.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive SVG Canvas */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white shadow-inner">
              <ChemistrySvgRenderer
                svgRef={svgRef}
                scene={scene}
                interactive
                snapToGrid={snapToGrid}
                selectedAtomId={selectedAtomId}
                selectedBondId={selectedBondId}
                selectedArrowId={selectedArrowId}
                selectedApparatusId={selectedApparatusId}
                selectedAnnotationId={selectedAnnotationId}
                pendingFromAtomId={pendingFromAtomId}
                hoverCursor={hoverCursor}
                onSelectAtom={handleSelectAtom}
                onSelectBond={(id) => {
                  clearSelections();
                  setSelectedBondId(id);
                }}
                onSelectArrow={(id) => {
                  clearSelections();
                  setSelectedArrowId(id);
                }}
                onSelectApparatus={(id) => {
                  clearSelections();
                  setSelectedApparatusId(id);
                }}
                onSelectAnnotation={(id) => {
                  clearSelections();
                  setSelectedAnnotationId(id);
                }}
                onCanvasPointerMove={setHoverCursor}
                onCanvasClick={handleCanvasClick}
                onMoveAtom={handleMoveAtom}
                onMoveApparatus={handleMoveApparatus}
                onMoveAnnotation={handleMoveAnnotation}
                onMoveAtomLabel={handleMoveAtomLabel}
                onMoveBondLabel={handleMoveBondLabel}
                onMoveArrowLabel={handleMoveArrowLabel}
                onMoveApparatusLabel={handleMoveApparatusLabel}
                onDeleteAtomLabel={handleDeleteAtomLabel}
                onDeleteBondLabel={handleDeleteBondLabel}
                onDeleteArrowLabel={handleDeleteArrowLabel}
                onDeleteApparatusLabel={handleDeleteApparatusLabel}
                onDeleteAnnotation={handleDeleteAnnotation}
                onDragCommit={handleDragCommit}
                className="w-full max-h-[340px]"
              />
            </div>

            {/* Quick Inspector for Selected Item */}
            {(selectedAtom || selectedBond || selectedArrow || selectedApparatus || selectedAnnotation) && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-3 text-xs">
                {selectedAtom && (
                  <>
                    <label className="font-bold flex items-center gap-1.5">
                      {isAr ? 'الذرة / المجموعة:' : 'Atom:'}
                      <input
                        type="text"
                        dir="ltr"
                        value={selectedAtom.label}
                        onChange={(e) => {
                          const next = cloneChemistryScene(scene);
                          const a = next.atoms.find((x) => x.id === selectedAtom.id);
                          if (a) {
                            a.label = e.target.value;
                            a.hiddenCarbon = false;
                            a.hideLabel = false;
                          }
                          commitScene(next);
                        }}
                        className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedAtom.hiddenCarbon)}
                        onChange={(e) => {
                          const next = cloneChemistryScene(scene);
                          const a = next.atoms.find((x) => x.id === selectedAtom.id);
                          if (a) a.hiddenCarbon = e.target.checked;
                          commitScene(next);
                        }}
                      />
                      {isAr ? 'كربون هيكلي مخفي' : 'Hidden skeletal C'}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = cloneChemistryScene(scene);
                        const a = next.atoms.find((x) => x.id === selectedAtom.id);
                        if (a) a.hideLabel = !a.hideLabel;
                        commitScene(next);
                      }}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-semibold"
                    >
                      {selectedAtom.hideLabel ? (isAr ? 'إظهار الرمز' : 'Show Label') : isAr ? 'إخفاء الرمز' : 'Hide Label'}
                    </button>
                  </>
                )}

                {selectedBond && (
                  <label className="font-bold flex items-center gap-1.5">
                    {isAr ? 'رتبة الرابطة:' : 'Bond Order:'}
                    <select
                      value={selectedBond.order}
                      onChange={(e) => {
                        const next = cloneChemistryScene(scene);
                        const b = next.bonds.find((x) => x.id === selectedBond.id);
                        if (b) b.order = e.target.value as ChemistryBondOrder;
                        commitScene(next);
                      }}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    >
                      {BOND_PALETTE.map((bp) => (
                        <option key={bp.order} value={bp.order}>
                          {isAr ? bp.ar : bp.en}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {selectedArrow && (
                  <>
                    <input
                      type="text"
                      value={selectedArrow.aboveText || ''}
                      placeholder={isAr ? 'فوق السهم (حفاز)' : 'Above arrow'}
                      onChange={(e) => {
                        const next = cloneChemistryScene(scene);
                        const ar = next.arrows.find((x) => x.id === selectedArrow.id);
                        if (ar) ar.aboveText = e.target.value;
                        commitScene(next);
                      }}
                      className="w-36 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={selectedArrow.belowText || ''}
                      placeholder={isAr ? 'أسفل السهم (حرارة)' : 'Below arrow'}
                      onChange={(e) => {
                        const next = cloneChemistryScene(scene);
                        const ar = next.arrows.find((x) => x.id === selectedArrow.id);
                        if (ar) ar.belowText = e.target.value;
                        commitScene(next);
                      }}
                      className="w-36 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  </>
                )}

                {selectedApparatus && (
                  <>
                    <input
                      type="text"
                      value={selectedApparatus.label || ''}
                      placeholder={isAr ? 'تسمية الأداة' : 'Label'}
                      onChange={(e) => {
                        const next = cloneChemistryScene(scene);
                        const ap = next.apparatus.find((x) => x.id === selectedApparatus.id);
                        if (ap) {
                          ap.label = e.target.value;
                          ap.hideLabel = false;
                        }
                        commitScene(next);
                      }}
                      className="w-40 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                    {selectedApparatus.label && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = cloneChemistryScene(scene);
                          const ap = next.apparatus.find((x) => x.id === selectedApparatus.id);
                          if (ap) ap.hideLabel = !ap.hideLabel;
                          commitScene(next);
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-semibold"
                      >
                        {selectedApparatus.hideLabel ? (isAr ? 'إظهار التسمية' : 'Show Label') : isAr ? 'إخفاء التسمية' : 'Hide Label'}
                      </button>
                    )}
                    {selectedApparatus.kind === 'bohr_atom' && (
                      <label className="flex items-center gap-1.5 font-bold">
                        Z:
                        <input
                          type="number"
                          min={1}
                          max={36}
                          value={selectedApparatus.atomicNumber || 6}
                          onChange={(e) => {
                            const next = cloneChemistryScene(scene);
                            const ap = next.apparatus.find((x) => x.id === selectedApparatus.id);
                            if (ap) ap.atomicNumber = Math.max(1, Math.min(36, Number(e.target.value) || 6));
                            commitScene(next);
                          }}
                          className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </label>
                    )}
                  </>
                )}

                {selectedAnnotation && (
                  <input
                    type="text"
                    value={selectedAnnotation.text}
                    onChange={(e) => {
                      const next = cloneChemistryScene(scene);
                      const an = next.annotations.find((x) => x.id === selectedAnnotation.id);
                      if (an) an.text = e.target.value;
                      commitScene(next);
                    }}
                    className="flex-1 min-w-[180px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                  />
                )}

                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="ms-auto px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isAr ? 'حذف العنصر' : 'Delete'}
                </button>
              </div>
            )}
          </div>

          {/* Atomic Exam Question Insertion Card */}
          <div className="surface-card p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {initialEditQuestion
                    ? isAr
                      ? 'تحديث سؤال الكيمياء المرتبط'
                      : 'Update Bound Chemistry Question'
                    : isAr
                    ? 'تأليف وإدراج سؤال كيمياء مرتبط بالرسم في الامتحان'
                    : 'Author & Bind Chemistry Question Directly to Exam'}
                </h2>
              </div>
              <div className="native-segmented">
                <button
                  type="button"
                  onClick={() => setTargetDestination('exam')}
                  className={targetDestination === 'exam' ? 'native-seg-active' : 'native-seg-idle'}
                >
                  {isAr ? 'مجلد امتحان' : 'Exam Folder'}
                </button>
                <button
                  type="button"
                  onClick={() => setTargetDestination('bank')}
                  className={targetDestination === 'bank' ? 'native-seg-active' : 'native-seg-idle'}
                >
                  {isAr ? 'بنك أسئلة' : 'Question Bank'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {targetDestination === 'exam' ? (
                <>
                  <div>
                    <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'مجلد الامتحان' : 'Target Exam'}
                    </label>
                    <select
                      value={targetExamId}
                      onChange={(e) => setTargetExamId(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'القسم' : 'Section'}
                    </label>
                    <select
                      value={targetSectionId}
                      onChange={(e) => setTargetSectionId(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    >
                      {(exams.find((e) => e.id === targetExamId)?.sections || []).map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? 'بنك الأسئلة الهدف' : 'Target Question Bank'}
                      {requireBank ? ' *' : ''}
                    </label>
                    <button
                      type="button"
                      onClick={() => setQuickBankOpen((v) => !v)}
                      className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      {isAr ? '+ بنك جديد' : '+ New Bank'}
                    </button>
                  </div>
                  <select
                    value={targetBankId}
                    onChange={(e) => setTargetBankId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    <option value="">{isAr ? '-- اختر بنك الأسئلة --' : '-- Select Question Bank --'}</option>
                    {localBanks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                  {quickBankOpen && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        value={quickBankTitle}
                        onChange={(e) => setQuickBankTitle(e.target.value)}
                        placeholder={isAr ? 'اسم البنك الجديد...' : 'New bank name...'}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <button
                        type="button"
                        disabled={creatingBank}
                        onClick={() => void handleQuickCreateBank()}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        {creatingBank ? '...' : isAr ? 'إنشاء' : 'Create'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {isAr ? 'نوع السؤال' : 'Question Type'}
                </label>
                <select
                  value={questionType}
                  onChange={(e) => {
                    const nextType = e.target.value as QuestionType;
                    setQuestionType(nextType);
                    if (nextType === 'mcq_single' || nextType === 'mcq_multi' || nextType === 'mcq_justify') {
                      syncChemMcqModelAnswer(options, nextType);
                    }
                  }}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  <option value="equations">{isAr ? 'معادلات وتفاعلات' : 'Chemical Equations'}</option>
                  <option value="mcq_single">{isAr ? 'اختيار من متعدد (إجابة واحدة)' : 'MCQ (Single)'}</option>
                  <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ + Justify'}</option>
                  <option value="mcq_multi">{isAr ? 'اختيار من متعدد (أكثر من إجابة)' : 'MCQ (Multi)'}</option>
                  <option value="true_false">{isAr ? 'صح أم خطأ' : 'True / False'}</option>
                  <option value="diagram_label">{isAr ? 'بيانات رسم / شكل' : 'Diagram Labeling'}</option>
                  <option value="short_essay">{isAr ? 'مقالي قصير / علل / قارن' : 'Short Essay / Explain'}</option>
                  <option value="long_essay">{isAr ? 'مقالي مطوّل / مسألة' : 'Long Essay / Problem'}</option>
                  <option value="comparison">{isAr ? 'مقارنة' : 'Comparison'}</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {isAr ? 'موضع الشكل والدرجة' : 'Placement & Marks'}
                </label>
                <div className="flex gap-1.5">
                  <select
                    value={placement}
                    onChange={(e) => setPlacement(e.target.value as GeometryPlacement)}
                    className="flex-1 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    <option value="below">{isAr ? 'أسفل السؤال' : 'Below'}</option>
                    <option value="side_end">{isAr ? 'بجانب النص (يسار)' : 'Side End'}</option>
                    <option value="side_start">{isAr ? 'بجانب النص (يمين)' : 'Side Start'}</option>
                  </select>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={marks}
                    onChange={(e) => setMarks(Number(e.target.value) || 1)}
                    className="w-16 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-center"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'نص السؤال (مع دعم الصيغ والأسس والمنخفض)' : 'Question Stem (Sub/Sup & Word Formatting)'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="inline-flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[10px] font-bold"
                      title={isAr ? 'اتجاه كتابة هذا السؤال (يمكن تغييره لهذا السؤال فقط)' : 'Per-question writing direction override'}
                    >
                      <button
                        type="button"
                        onClick={() => setLangOverride('ar')}
                        className={`px-2 py-0.5 rounded whitespace-nowrap ${
                          chemLang === 'ar'
                            ? 'bg-slate-900 dark:bg-emerald-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isAr ? 'عربي RTL' : 'AR RTL'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLangOverride('en')}
                        className={`px-2 py-0.5 rounded whitespace-nowrap ${
                          chemLang === 'en'
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        EN LTR
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQuickInsertBar((v) => !v)}
                      className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline flex items-center gap-1"
                    >
                      {showQuickInsertBar ? <EyeOff className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      {isAr
                        ? showQuickInsertBar
                          ? 'إخفاء الإدراج السريع'
                          : 'إدراج سريع في اللوحة'
                        : showQuickInsertBar
                        ? 'Hide Quick Insert'
                        : 'Quick Insert Canvas'}
                    </button>
                  </div>
                </div>
                <RichTextEditor value={stemHtml} onChange={setStemHtml} dir={chemDir} minHeightClass="min-h-[96px]" />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-emerald-700 dark:text-emerald-300 mb-1">
                    {isAr ? 'نموذج الإجابة الإلزامي' : 'Model Answer (Required)'}
                  </label>
                  <RichTextEditor value={modelAnswerHtml} onChange={setModelAnswerHtml} dir={chemDir} minHeightClass="min-h-[96px]" />
                </div>
                {!['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(questionType) && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {isAr ? 'معيار توزيع الدرجات (اختياري)' : 'Grading Rubric (Optional)'}
                    </label>
                    <RichTextEditor compact dir={chemDir} value={rubricHtml} onChange={setRubricHtml} minHeightClass="min-h-[60px]" />
                  </div>
                )}
              </div>
            </div>

            {(questionType === 'mcq_single' || questionType === 'mcq_multi' || questionType === 'mcq_justify') && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {questionType === 'mcq_justify'
                      ? isAr
                        ? 'اختيارات الإجابة (مع سطر تعليل أسفل الاختيارات في الورقة)'
                        : 'Answer Choices (+ Student Justification Line on Paper)'
                      : isAr
                      ? 'اختيارات الإجابة (بتنسيق كامل وصيغ كيميائية)'
                      : 'Answer Choices (Rich Formatting & Formulas)'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) => [
                        ...prev,
                        { id: `copt_${Date.now().toString(36)}`, textHtml: '<p></p>', isCorrect: false },
                      ])
                    }
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isAr ? 'إضافة اختيار' : 'Add Choice'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {options.map((opt, idx) => (
                    <div
                      key={opt.id}
                      className={`p-2 rounded-xl border space-y-1.5 ${
                        opt.isCorrect
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type={questionType === 'mcq_multi' ? 'checkbox' : 'radio'}
                            name="chem_mcq_correct"
                            checked={opt.isCorrect}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const nextOpts = options.map((o, i) =>
                                questionType === 'mcq_multi'
                                  ? i === idx
                                    ? { ...o, isCorrect: checked }
                                    : o
                                  : { ...o, isCorrect: i === idx }
                              );
                              setOptions(nextOpts);
                              syncChemMcqModelAnswer(nextOpts, questionType);
                            }}
                          />
                          <span className={opt.isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}>
                            {isAr ? `الاختيار ${idx + 1}` : `Choice ${idx + 1}`}
                          </span>
                        </label>
                        {options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpts = options.filter((_, i) => i !== idx);
                              setOptions(nextOpts);
                              syncChemMcqModelAnswer(nextOpts, questionType);
                            }}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                            title={isAr ? 'حذف الاختيار' : 'Delete option'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <RichTextEditor
                        compact
                        dir={chemDir}
                        value={opt.textHtml}
                        onChange={(html) => {
                          const nextOpts = options.map((o, i) => (i === idx ? { ...o, textHtml: html } : o));
                          setOptions(nextOpts);
                          if (opt.isCorrect) syncChemMcqModelAnswer(nextOpts, questionType);
                        }}
                        minHeightClass="min-h-[54px]"
                      />
                    </div>
                  ))}
                </div>

                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {isAr
                      ? 'هل تريد ترتيب اختيارات هذا السؤال عشوائياً في النماذج المختلفة؟'
                      : 'Shuffle this question’s options randomly across generated forms?'}
                  </span>
                  <div className="inline-flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px]">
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
                        !lockOptionOrder ? 'bg-emerald-700 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Shuffle className="w-3 h-3" />
                      <span>{isAr ? 'نعم — عشوائي' : 'Yes — Shuffle'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Live A4 Mini Print Preview */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>{isAr ? 'معاينة فورية على ورقة الامتحان A4' : 'Live A4 Paper Preview'}</span>
                <span className="tabular-nums">
                  {marks} {isAr ? 'درجة' : 'pts'} · {placement === 'below' ? (isAr ? 'أسفل النص' : 'Below') : placement === 'side_end' ? (isAr ? 'بجانب النص (يسار)' : 'Side End') : isAr ? 'بجانب النص (يمين)' : 'Side Start'}
                </span>
              </div>
              <div dir={chemDir} className="p-3.5 rounded-lg bg-white text-slate-900 border border-slate-200 shadow-xs text-sm">
                <div
                  className={
                    placement === 'below'
                      ? 'space-y-3'
                      : `flex flex-col sm:flex-row items-start gap-4 ${placement === 'side_start' ? 'sm:flex-row-reverse' : ''}`
                  }
                >
                  <div className="flex-1 min-w-0 space-y-2">
                    <SafeRichContent html={ensureChemRichHtml(stemHtml)} dir={chemDir} className="leading-relaxed" />
                    {(questionType === 'mcq_single' || questionType === 'mcq_multi' || questionType === 'mcq_justify') && (
                      <div className="space-y-2 pt-1 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {options.map((o, i) => (
                            <div key={o.id} className="flex items-start gap-1.5">
                              <span className="font-bold text-slate-600 shrink-0">
                                ({(chemLang === 'en' ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['أ', 'ب', 'ج', 'د', 'هـ', 'و'])[i] || i + 1})
                              </span>
                              <SafeRichContent html={ensureChemRichHtml(o.textHtml)} dir={chemDir} />
                            </div>
                          ))}
                        </div>
                        {questionType === 'mcq_justify' && (
                          <div className="text-slate-600 flex items-center gap-2 pt-1">
                            <span className="font-bold whitespace-nowrap">{chemLang === 'ar' ? 'التعليل / التفسير:' : 'Justification:'}</span>
                            <span className="flex-1 border-b border-dotted border-slate-400 h-4" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className={placement === 'below' ? 'w-full max-w-[440px] mx-auto' : 'w-full sm:w-[230px] shrink-0'}>
                    <ChemistrySvgRenderer scene={scene} className="w-full h-auto border border-slate-100 rounded-lg" />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
                  <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                  <option value="hard">{isAr ? 'صعب' : 'Hard'}</option>
                </select>
                <select
                  value={bloomLevel}
                  onChange={(e) => setBloomLevel(e.target.value as BloomLevel)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  <option value="remember">{isAr ? 'تذكر' : 'Remember'}</option>
                  <option value="understand">{isAr ? 'فهم' : 'Understand'}</option>
                  <option value="apply">{isAr ? 'تطبيق' : 'Apply'}</option>
                  <option value="analyze">{isAr ? 'تحليل' : 'Analyze'}</option>
                </select>
                <span className="text-[11px] text-slate-500 hidden sm:inline flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 inline" />
                  {isAr ? 'يبقى الشكل مرتبطاً بالسؤال عند خلط النماذج' : 'Figure stays bound on version shuffle'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleInsertQuestion}
                disabled={insertingQuestion}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 disabled:opacity-60 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {insertingQuestion
                  ? isAr
                    ? 'جاري الإدراج...'
                    : 'Inserting...'
                  : initialEditQuestion
                  ? isAr
                    ? 'حفظ التعديلات في الامتحان'
                    : 'Update Question'
                  : isAr
                  ? 'إدراج السؤال والشكل في الامتحان'
                  : 'Insert Bound Question'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
