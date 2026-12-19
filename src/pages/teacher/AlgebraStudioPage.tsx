import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FunctionSquare,
  Grid,
  LineChart,
  Lock,
  MousePointer2,
  Pause,
  Play,
  Plus,
  Redo2,
  Save,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Table,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { AlgebraSvgRenderer } from '../../components/AlgebraSvgRenderer';
import { RichTextEditor } from '../../components/RichTextEditor';
import { useApp } from '../../context/AppContext';
import {
  ALGEBRA_COLOR_SWATCHES,
  ALGEBRA_PRESETS,
  analyzeComplexNumber,
  analyzeMatrixOperation,
  buildAlgebraParamMap,
  buildAlgebraSvgString,
  cloneAlgebraScene,
  compileMathExpression,
  DEFAULT_ALGEBRA_LIBRARY_SETTINGS,
  formatAlgebraExprForInput,
  formatAlgebraFormula,
  formatAlgebraNumber,
  localizeAlgebraScene,
  renderAlgebraSceneToPngDataUrl,
  solveLinearSystem2x2,
  solveLogExpAndBinomial,
  solveQuadraticEquation,
  solveSequenceProgression,
  validateMathExpression,
} from '../../lib/algebraEngine';
import type {
  AlgebraDiagramMode,
  AlgebraDiagramRecord,
  AlgebraDomain,
  AlgebraParameter,
  AlgebraScene,
  BloomLevel,
  DifficultyLevel,
  ExamFolder,
  GeometryPlacement,
  Question,
  QuestionBank,
  QuestionOption,
  QuestionType,
} from '../../types/exam';

function stripAlgHtmlPlain(html: string): string {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function ensureAlgRichHtml(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '<p></p>';
  return /<[a-z][\s\S]*>/i.test(trimmed) ? trimmed : `<p>${trimmed}</p>`;
}

interface AlgebraStudioPageProps {
  exams: ExamFolder[];
  banks?: QuestionBank[];
  initialEditQuestion?: Question | null;
  initialShapeId?: string | null;
  defaultExamId?: string;
  defaultBankId?: string;
  onBack?: () => void;
  onQuestionInserted: (targetId: string, q: Question, isUpdate?: boolean) => void;
  onBankCreated?: (bank: QuestionBank) => void;
}

type CanvasTool =
  | { mode: 'select' }
  | { mode: 'point'; kind: 'solid' | 'open' }
  | { mode: 'segment'; style: 'solid' | 'dashed' | 'vector' | 'asymptote' }
  | { mode: 'text' };

type GradeBandFilter = 'all' | 'primary' | 'preparatory' | 'secondary' | 'university';

const DOMAIN_LABELS: Array<{ id: AlgebraDomain | 'all'; ar: string; en: string }> = [
  { id: 'all', ar: `الكل (${ALGEBRA_PRESETS.length})`, en: `All (${ALGEBRA_PRESETS.length})` },
  { id: 'foundations_arithmetic', ar: 'أساسيات الجبر والميزان', en: 'Primary & Foundations' },
  { id: 'linear_equations_systems', ar: 'المعادلات والأنظمة الخطية', en: 'Linear & Systems' },
  { id: 'inequalities_intervals', ar: 'المتباينات والفترات', en: 'Inequalities & Intervals' },
  { id: 'polynomials_functions', ar: 'كثيرات الحدود والدوال', en: 'Polynomials & Functions' },
  { id: 'complex_numbers_argand', ar: 'الأعداد المركبة وأرجاند', en: 'Complex & Argand' },
  { id: 'matrices_determinants', ar: 'المصفوفات والمحددات', en: 'Matrices & Determinants' },
  { id: 'sequences_conics', ar: 'المتتابعات والقطوع', en: 'Sequences & Conics' },
];

const GRADE_BAND_LABELS: Array<{ id: GradeBandFilter; ar: string; en: string }> = [
  { id: 'all', ar: 'كل المراحل', en: 'All Levels' },
  { id: 'primary', ar: 'الابتدائي', en: 'Primary' },
  { id: 'preparatory', ar: 'الإعدادي', en: 'Preparatory' },
  { id: 'secondary', ar: 'الثانوي', en: 'Secondary' },
  { id: 'university', ar: 'الجامعي', en: 'University' },
];

export function AlgebraStudioPage({
  exams,
  banks = [],
  initialEditQuestion = null,
  initialShapeId = null,
  defaultExamId,
  defaultBankId,
  onBack,
  onQuestionInserted,
  onBankCreated,
}: AlgebraStudioPageProps) {
  const { user, language, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const requireBank = user?.preferences?.requireBankSelection !== false;
  const autoSyncMcqAnswer = user?.preferences?.autoSyncMcqModelAnswer !== false;

  const [localBanks, setLocalBanks] = useState<QuestionBank[]>(banks);
  useEffect(() => {
    setLocalBanks(banks);
  }, [banks]);
  const [quickBankOpen, setQuickBankOpen] = useState(false);
  const [quickBankTitle, setQuickBankTitle] = useState('');
  const [creatingBank, setCreatingBank] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');

  const defaultAuthoringLang: 'ar' | 'en' =
    user?.preferences?.defaultExamLanguage || user?.preferredLanguage || language;

  const libDefaults = useMemo(() => {
    const saved = user?.preferences?.librarySettings?.algebra_studio;
    if (saved) return saved;
    return {
      ...DEFAULT_ALGEBRA_LIBRARY_SETTINGS,
      defaultNumeralMode: defaultAuthoringLang === 'en' ? ('western' as const) : ('arabic_indic' as const),
      defaultAxisLang: defaultAuthoringLang,
    };
  }, [user?.preferences?.librarySettings?.algebra_studio, defaultAuthoringLang]);

  const initialPreset =
    ALGEBRA_PRESETS.find((p) => p.key === 'quadratic_vertex_roots') || ALGEBRA_PRESETS[0];

  const [scene, setScene] = useState<AlgebraScene>(() =>
    localizeAlgebraScene(
      initialPreset.scene,
      libDefaults.defaultNumeralMode || (defaultAuthoringLang === 'ar' ? 'arabic_indic' : 'western'),
      libDefaults.defaultAxisLang || defaultAuthoringLang
    )
  );
  const [undoStack, setUndoStack] = useState<AlgebraScene[]>([]);
  const [redoStack, setRedoStack] = useState<AlgebraScene[]>([]);

  const [presetsOpen, setPresetsOpen] = useState(false);
  const [presetDomainFilter, setPresetDomainFilter] = useState<AlgebraDomain | 'all'>('all');
  const [presetGradeFilter, setPresetGradeFilter] = useState<GradeBandFilter>('all');
  const [presetSearch, setPresetSearch] = useState('');

  const [deckTab, setDeckTab] = useState<'elements' | 'solver' | 'saved'>('elements');
  const [tool, setTool] = useState<CanvasTool>({ mode: 'select' });
  const [pendingSegStart, setPendingSegStart] = useState<{ wx: number; wy: number } | null>(null);
  const [hoverWorld, setHoverWorld] = useState<{ wx: number; wy: number } | null>(null);

  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [selectedCurveId, setSelectedCurveId] = useState<string | null>(null);
  const [selectedComplexId, setSelectedComplexId] = useState<string | null>(null);
  const dragBaseSceneRef = useRef<AlgebraScene | null>(null);
  const [strokeColor, setStrokeColor] = useState<string>(libDefaults.defaultStrokeColor || '#1d4ed8');

  // Saved Shapes
  const [savedShapes, setSavedShapes] = useState<AlgebraDiagramRecord[]>([]);
  const [currentShapeId, setCurrentShapeId] = useState<string | null>(initialShapeId || null);
  const [diagramTitle, setDiagramTitle] = useState<string>(
    isAr ? initialPreset.titleAr : initialPreset.titleEn
  );
  const [savingShape, setSavingShape] = useState(false);

  // Live Pure Algebra Solver States
  const [solverMode, setSolverMode] = useState<
    'quadratic' | 'linear2x2' | 'complex' | 'matrix' | 'sequence' | 'log_binomial'
  >('quadratic');
  // Log / Exp / Binomial Solver
  const [logBase, setLogBase] = useState<number>(2);
  const [logArg, setLogArg] = useState<number>(8);
  const [binomN, setBinomN] = useState<number>(4);

  // Interactive Parameter Sliders + Formula Keypad + Live Value Table + Double-Click Quick Edit
  const [animatingParamId, setAnimatingParamId] = useState<string | null>(null);
  const [animDir, setAnimDir] = useState<1 | -1>(1);
  const [keypadCurveId, setKeypadCurveId] = useState<string | null>(null);
  const [showValueTable, setShowValueTable] = useState<boolean>(false);
  const [quickEditTarget, setQuickEditTarget] = useState<
    | { kind: 'point'; id: string }
    | { kind: 'segment'; id: string }
    | { kind: 'annotation'; id: string }
    | { kind: 'matrixCell'; matrixKey: 'm1' | 'm2'; row: number; col: number }
    | { kind: 'tableRow'; rowIndex: number }
    | { kind: 'curve'; id: string }
    | null
  >(null);

  // Quadratic ax^2 + bx + c
  const [qA, setQA] = useState<number>(1);
  const [qB, setQB] = useState<number>(-2);
  const [qC, setQC] = useState<number>(-3);
  // Linear 2x2: a1 x + b1 y = c1, a2 x + b2 y = c2
  const [sysA1, setSysA1] = useState<number>(1);
  const [sysB1, setSysB1] = useState<number>(-1);
  const [sysC1, setSysC1] = useState<number>(-1);
  const [sysA2, setSysA2] = useState<number>(1);
  const [sysB2, setSysB2] = useState<number>(1);
  const [sysC2, setSysC2] = useState<number>(5);
  // Complex z = re + im*i, power n
  const [cmpRe, setCmpRe] = useState<number>(3);
  const [cmpIm, setCmpIm] = useState<number>(4);
  const [cmpPower, setCmpPower] = useState<number>(3);
  // Matrix Solver 2x2 / 3x3
  const [matDim, setMatDim] = useState<2 | 3>(2);
  const [matOp, setMatOp] = useState<'det' | 'inverse' | 'transpose' | 'add' | 'sub' | 'mul' | 'scalar'>('det');
  const [scalarK, setScalarK] = useState<number>(3);
  const [matA, setMatA] = useState<number[][]>([
    [4, 2, 0],
    [1, 3, 0],
    [0, 1, 2],
  ]);
  const [matB, setMatB] = useState<number[][]>([
    [1, -1, 0],
    [2, 3, 0],
    [0, 0, 1],
  ]);
  // Sequence Solver
  const [seqKind, setSeqKind] = useState<'arithmetic' | 'geometric'>('arithmetic');
  const [seqA1, setSeqA1] = useState<number>(5);
  const [seqStep, setSeqStep] = useState<number>(3);
  const [seqN, setSeqN] = useState<number>(10);

  // Question Authoring State
  const unlockedExams = useMemo(() => exams.filter((e) => !e.isLocked), [exams]);
  const [targetDestination, setTargetDestination] = useState<'exam' | 'bank'>(
    defaultBankId && !defaultExamId ? 'bank' : unlockedExams.length > 0 ? 'exam' : 'bank'
  );
  const [targetExamId, setTargetExamId] = useState<string>(
    initialEditQuestion?.examId || defaultExamId || unlockedExams[0]?.id || ''
  );
  const [targetSectionId, setTargetSectionId] = useState<string>(
    initialEditQuestion?.sectionId || ''
  );
  const [targetBankId, setTargetBankId] = useState<string>(
    initialEditQuestion?.bankId || defaultBankId || banks[0]?.id || ''
  );
  useEffect(() => {
    if (!targetBankId && localBanks.length > 0) {
      setTargetBankId(localBanks[0].id);
    }
  }, [localBanks, targetBankId]);
  const [questionType, setQuestionType] = useState<QuestionType>(
    initialEditQuestion?.type || libDefaults.defaultQuestionType || 'mathematics'
  );
  const [marks, setMarks] = useState<number>(initialEditQuestion?.marks || 4);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialEditQuestion?.difficulty || 'medium'
  );
  const [bloomLevel, setBloomLevel] = useState<BloomLevel>(
    initialEditQuestion?.bloomLevel || 'apply'
  );
  const [placement, setPlacement] = useState<GeometryPlacement>(
    initialEditQuestion?.algebraPlacement || libDefaults.defaultAlgebraPlacement || 'below'
  );
  const [scalePct, setScalePct] = useState<number>(initialEditQuestion?.algebraScalePct ?? 60);
  const [stemHtml, setStemHtml] = useState<string>(
    initialEditQuestion?.stemHtml ||
      (isAr ? `<p>${initialPreset.suggestedQuestionAr}</p>` : `<p>${initialPreset.suggestedQuestionEn}</p>`)
  );
  const [modelAnswerHtml, setModelAnswerHtml] = useState<string>(
    initialEditQuestion?.modelAnswerHtml ||
      (isAr ? initialPreset.suggestedAnswerAr : initialPreset.suggestedAnswerEn)
  );
  const [rubricHtml, setRubricHtml] = useState<string>(initialEditQuestion?.rubricHtml || '');
  const [options, setOptions] = useState<QuestionOption[]>(
    initialEditQuestion?.options || [
      { id: 'opt_1', textHtml: '<p></p>', isCorrect: false },
      { id: 'opt_2', textHtml: '<p></p>', isCorrect: false },
      { id: 'opt_3', textHtml: '<p></p>', isCorrect: false },
      { id: 'opt_4', textHtml: '<p></p>', isCorrect: false },
    ]
  );
  const [lockOptionOrder, setLockOptionOrder] = useState<boolean>(
    initialEditQuestion ? Boolean(initialEditQuestion.lockOptionOrder) : true
  );
  const [langOverride, setLangOverride] = useState<'ar' | 'en' | null>(
    initialEditQuestion?.language || null
  );
  const [insertingQuestion, setInsertingQuestion] = useState(false);

  const sceneLang: 'ar' | 'en' = scene.axisLang === 'en' ? 'en' : 'ar';
  const sceneMode = scene.numeralMode || (sceneLang === 'en' ? 'western' : 'arabic_indic');
  const algTargetExam = targetDestination === 'exam' ? exams.find((e) => e.id === targetExamId) : undefined;
  const algTargetBank = targetDestination === 'bank' ? localBanks.find((b) => b.id === targetBankId) : undefined;
  const algLang: 'ar' | 'en' =
    langOverride ||
    algTargetExam?.language ||
    algTargetBank?.language ||
    user?.preferences?.defaultExamLanguage ||
    sceneLang;
  const algDir: 'rtl' | 'ltr' = algLang === 'en' ? 'ltr' : 'rtl';

  // Animate selected algebraic parameter slider
  useEffect(() => {
    if (!animatingParamId) return;
    const timer = window.setInterval(() => {
      setScene((prev) => {
        const params = prev.parameters || [];
        const target = params.find((p) => p.id === animatingParamId);
        if (!target) return prev;
        const step = Math.max(0.05, target.step || 0.1);
        let nextVal = Number((target.value + animDir * step).toFixed(2));
        if (nextVal >= target.max) {
          nextVal = target.max;
          setAnimDir(-1);
        } else if (nextVal <= target.min) {
          nextVal = target.min;
          setAnimDir(1);
        }
        return {
          ...prev,
          parameters: params.map((p) => (p.id === animatingParamId ? { ...p, value: nextVal } : p)),
        };
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [animatingParamId, animDir]);

  // Sync sections when exam changes
  useEffect(() => {
    const ex = exams.find((e) => e.id === targetExamId);
    if (ex && ex.sections.length > 0 && !ex.sections.some((s) => s.id === targetSectionId)) {
      setTargetSectionId(ex.sections[0].id);
    }
  }, [exams, targetExamId, targetSectionId]);

  // Load saved algebra shapes
  useEffect(() => {
    let active = true;
    apiFetch<{ shapes: AlgebraDiagramRecord[] }>('/api/algebra-shapes')
      .then((res) => {
        if (!active) return;
        const list = res.shapes || [];
        setSavedShapes(list);
        if (initialShapeId) {
          const found = list.find((s) => s.id === initialShapeId);
          if (found) {
            setScene(cloneAlgebraScene(found.scene));
            setDiagramTitle(found.title);
            setCurrentShapeId(found.id);
          }
        }
      })
      .catch(() => {
        if (active) setSavedShapes([]);
      });
    return () => {
      active = false;
    };
  }, [apiFetch, initialShapeId]);

  // Load initial edit question scene if editing existing question
  useEffect(() => {
    if (initialEditQuestion?.algebraScene) {
      setScene(cloneAlgebraScene(initialEditQuestion.algebraScene));
      if (initialEditQuestion.algebraShapeId) setCurrentShapeId(initialEditQuestion.algebraShapeId);
      setStemHtml(initialEditQuestion.stemHtml);
      setModelAnswerHtml(initialEditQuestion.modelAnswerHtml);
      setRubricHtml(initialEditQuestion.rubricHtml || '');
      setMarks(initialEditQuestion.marks || 4);
      setQuestionType(initialEditQuestion.type);
      setDifficulty(initialEditQuestion.difficulty);
      setBloomLevel(initialEditQuestion.bloomLevel);
      if (initialEditQuestion.algebraPlacement) setPlacement(initialEditQuestion.algebraPlacement);
      if (typeof initialEditQuestion.algebraScalePct === 'number') setScalePct(initialEditQuestion.algebraScalePct);
      if (initialEditQuestion.options) setOptions(initialEditQuestion.options);
      setLockOptionOrder(Boolean(initialEditQuestion.lockOptionOrder));
      setLangOverride(initialEditQuestion.language || null);
    }
  }, [initialEditQuestion]);

  const commitScene = (next: AlgebraScene) => {
    setUndoStack((prev) => [...prev.slice(-24), cloneAlgebraScene(scene)]);
    setRedoStack([]);
    setScene(next);
  };

  const captureDragBase = () => {
    if (!dragBaseSceneRef.current) {
      dragBaseSceneRef.current = cloneAlgebraScene(scene);
    }
  };

  const handleDragCommit = () => {
    const base = dragBaseSceneRef.current;
    dragBaseSceneRef.current = null;
    if (!base) return;
    setUndoStack((prev) => [...prev.slice(-24), base]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, cloneAlgebraScene(scene)]);
    setUndoStack((u) => u.slice(0, -1));
    setScene(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nxt = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, cloneAlgebraScene(scene)]);
    setRedoStack((r) => r.slice(0, -1));
    setScene(nxt);
  };

  const handleLoadPreset = (presetKey: string, alsoPopulatePrompt = true) => {
    const p = ALGEBRA_PRESETS.find((x) => x.key === presetKey);
    if (!p) return;
    const localized = localizeAlgebraScene(p.scene, sceneMode, sceneLang);
    commitScene(localized);
    setDiagramTitle(sceneLang === 'en' ? p.titleEn : p.titleAr);
    setCurrentShapeId(null);
    if (alsoPopulatePrompt && !initialEditQuestion) {
      setStemHtml(
        sceneLang === 'en' ? `<p>${p.suggestedQuestionEn}</p>` : `<p>${p.suggestedQuestionAr}</p>`
      );
      setModelAnswerHtml(sceneLang === 'en' ? p.suggestedAnswerEn : p.suggestedAnswerAr);
    }
    setPresetsOpen(false);
    notify(
      isAr ? `تم تحميل القالب: ${p.titleAr}` : `Loaded preset: ${p.titleEn}`,
      'info'
    );
  };

  const handleSwitchFullSceneLanguage = (targetLang: 'ar' | 'en') => {
    const targetNumeral = targetLang === 'en' ? 'western' : 'arabic_indic';
    const nextScene = localizeAlgebraScene(scene, targetNumeral, targetLang);
    commitScene(nextScene);
    const matchedPreset = scene.presetKey
      ? ALGEBRA_PRESETS.find((p) => p.key === scene.presetKey)
      : undefined;
    if (matchedPreset) {
      setDiagramTitle(targetLang === 'en' ? matchedPreset.titleEn : matchedPreset.titleAr);
      if (!initialEditQuestion) {
        setStemHtml(
          targetLang === 'en'
            ? `<p>${matchedPreset.suggestedQuestionEn}</p>`
            : `<p>${matchedPreset.suggestedQuestionAr}</p>`
        );
        setModelAnswerHtml(
          targetLang === 'en' ? matchedPreset.suggestedAnswerEn : matchedPreset.suggestedAnswerAr
        );
      }
    }
    notify(
      targetLang === 'ar'
        ? 'تم تحويل اللوحة والمعادلات والأرقام للغة العربية.'
        : 'Converted canvas, formulas & numerals to English.',
      'info'
    );
  };

  const handleCanvasClick = (pt: { svgX: number; svgY: number; wx: number; wy: number }) => {
    if (tool.mode === 'select') {
      setSelectedPointId(null);
      setSelectedSegmentId(null);
      setSelectedAnnotationId(null);
      setSelectedCurveId(null);
      setSelectedComplexId(null);
      return;
    }
    if (tool.mode === 'point' && scene.mode === 'cartesian') {
      const snappedX = Math.round(pt.wx * 4) / 4;
      const snappedY = Math.round(pt.wy * 4) / 4;
      const next = cloneAlgebraScene(scene);
      const id = `pt_${Date.now().toString(36)}`;
      next.points.push({
        id,
        x: snappedX,
        y: snappedY,
        kind: tool.kind,
        color: strokeColor,
        showCoords: true,
      });
      commitScene(next);
      setSelectedPointId(id);
      return;
    }
    if (tool.mode === 'segment' && (scene.mode === 'cartesian' || scene.mode === 'argand_plane')) {
      const snappedX = Math.round(pt.wx * 4) / 4;
      const snappedY = Math.round(pt.wy * 4) / 4;
      if (!pendingSegStart) {
        setPendingSegStart({ wx: snappedX, wy: snappedY });
      } else {
        const next = cloneAlgebraScene(scene);
        const id = `seg_${Date.now().toString(36)}`;
        next.segments.push({
          id,
          x1: pendingSegStart.wx,
          y1: pendingSegStart.wy,
          x2: snappedX,
          y2: snappedY,
          style: tool.style,
          color: strokeColor,
          arrowEnd: tool.style === 'vector',
        });
        commitScene(next);
        setPendingSegStart(null);
        setSelectedSegmentId(id);
      }
      return;
    }
    if (tool.mode === 'text') {
      const next = cloneAlgebraScene(scene);
      const id = `an_${Date.now().toString(36)}`;
      next.annotations.push({
        id,
        x: Math.round(pt.svgX),
        y: Math.round(pt.svgY),
        text: sceneLang === 'en' ? 'Algebra Note' : 'ملاحظة جبرية',
        color: strokeColor,
        fontSize: 12,
        fontWeight: 'bold',
        boxStyle: 'solid',
      });
      commitScene(next);
      setSelectedAnnotationId(id);
      setTool({ mode: 'select' });
    }
  };

  // ================= LIVE PURE ALGEBRA SOLVERS =================
  const quadResult = useMemo(
    () => solveQuadraticEquation(qA, qB, qC, sceneMode),
    [qA, qB, qC, sceneMode]
  );
  const linearResult = useMemo(
    () => solveLinearSystem2x2(sysA1, sysB1, sysC1, sysA2, sysB2, sysC2, sceneMode),
    [sysA1, sysB1, sysC1, sysA2, sysB2, sysC2, sceneMode]
  );
  const complexResult = useMemo(
    () => analyzeComplexNumber(cmpRe, cmpIm, cmpPower, sceneMode),
    [cmpRe, cmpIm, cmpPower, sceneMode]
  );
  const matrixResult = useMemo(() => {
    const subA = matA.slice(0, matDim).map((r) => r.slice(0, matDim));
    const subB = matB.slice(0, matDim).map((r) => r.slice(0, matDim));
    return analyzeMatrixOperation(subA, subB, matOp, sceneMode, scalarK);
  }, [matA, matB, matDim, matOp, sceneMode, scalarK]);
  const seqResult = useMemo(
    () => solveSequenceProgression(seqKind, seqA1, seqStep, seqN, sceneMode),
    [seqKind, seqA1, seqStep, seqN, sceneMode]
  );
  const logBinomResult = useMemo(
    () => solveLogExpAndBinomial(logBase, logArg, binomN, sceneMode),
    [logBase, logArg, binomN, sceneMode]
  );
  const sceneParamMap = useMemo(() => buildAlgebraParamMap(scene), [scene]);
  const liveTableData = useMemo(() => {
    if (!showValueTable || scene.mode !== 'cartesian' || scene.functions.length === 0) return null;
    const primary = scene.functions[0];
    const fn = compileMathExpression(primary.expression, sceneParamMap);
    if (!fn) return null;
    const step = Math.max(0.5, Math.round(((scene.xMax - scene.xMin) / 6) * 2) / 2);
    const startX = Math.max(scene.xMin, Math.ceil(scene.xMin));
    const rows: Array<{ x: number; y: number | null }> = [];
    for (let i = 0; i < 7; i++) {
      const xv = Number((startX + i * step).toFixed(2));
      if (xv > scene.xMax + 1e-6) break;
      const yv = fn(xv);
      rows.push({ x: xv, y: Number.isFinite(yv) ? Number(yv.toFixed(2)) : null });
    }
    return { curve: primary, rows };
  }, [showValueTable, scene, sceneParamMap]);

  const handlePlotSolverQuadratic = () => {
    const h = quadResult.vertex.x;
    const k = quadResult.vertex.y;
    const xPad = Math.max(4, Math.ceil(Math.max(Math.abs(h), ...quadResult.roots.map(Math.abs)) + 2));
    const ySpanTop = Math.max(5, Math.ceil(Math.abs(k) + 4));
    const expr = `${qA}*x^2 + (${qB})*x + (${qC})`;
    const rawLabel = `f(x) = ${qA}x² + ${qB}x + ${qC}`;
    const next: AlgebraScene = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'polynomials_functions',
        mode: 'cartesian',
        height: 340,
        xMin: Math.round(h - xPad),
        xMax: Math.round(h + xPad),
        yMin: Math.min(-4, Math.floor(k - 2)),
        yMax: Math.max(5, ySpanTop),
        stepX: xPad > 8 ? 2 : 1,
        stepY: ySpanTop > 10 ? 2 : 1,
        functions: [
          {
            id: 'quad_fn',
            expression: expr,
            label: formatAlgebraFormula(rawLabel, sceneLang, sceneMode),
            color: '#1d4ed8',
            style: 'solid',
            showRoots: true,
            showExtrema: true,
          },
        ],
        points: [
          { id: 'qv', x: h, y: k, label: sceneLang === 'en' ? 'Vertex' : 'رأس المنحنى', kind: 'vertex', color: '#dc2626', showCoords: true },
          ...quadResult.roots.map((rt, i) => ({
            id: `qrt_${i}`,
            x: rt,
            y: 0,
            kind: 'root' as const,
            color: '#059669',
            showCoords: true,
          })),
        ],
        segments: [
          { id: 'qsym', x1: h, y1: -30, x2: h, y2: 30, style: 'dashed', color: '#64748b' },
        ],
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(isAr ? 'تم رسم القطع المكافئ والرأس والجذور على اللوحة!' : 'Plotted parabola, vertex, and roots!', 'success');
  };

  const handlePlotSolverLinearSystem = () => {
    const f1Expr = Math.abs(sysB1) > 1e-9 ? `(${sysC1} - (${sysA1})*x) / (${sysB1})` : `${sysC1 / (sysA1 || 1)}`;
    const f2Expr = Math.abs(sysB2) > 1e-9 ? `(${sysC2} - (${sysA2})*x) / (${sysB2})` : `${sysC2 / (sysA2 || 1)}`;
    const cx = linearResult.x ?? 0;
    const cy = linearResult.y ?? 0;
    const next = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'linear_equations_systems',
        mode: 'cartesian',
        height: 340,
        xMin: Math.round(cx - 5),
        xMax: Math.round(cx + 5),
        yMin: Math.round(cy - 4),
        yMax: Math.round(cy + 4),
        functions: [
          ...(Math.abs(sysB1) > 1e-9
            ? [{ id: 'l1', expression: f1Expr, label: `${sysA1}x + ${sysB1}y = ${sysC1}`, color: '#1d4ed8', style: 'solid' as const }]
            : []),
          ...(Math.abs(sysB2) > 1e-9
            ? [{ id: 'l2', expression: f2Expr, label: `${sysA2}x + ${sysB2}y = ${sysC2}`, color: '#059669', style: 'solid' as const }]
            : []),
        ],
        points:
          linearResult.status === 'unique' && linearResult.x !== null && linearResult.y !== null
            ? [
                {
                  id: 'int_pt',
                  x: linearResult.x,
                  y: linearResult.y,
                  label: sceneLang === 'en' ? 'Intersection' : 'نقطة التقاطع',
                  kind: 'solid',
                  color: '#dc2626',
                  showCoords: true,
                },
              ]
            : [],
        segments: [],
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(isAr ? 'تم رسم المستقيمين ونقطة التقاطع على المحاور!' : 'Plotted system lines and intersection!', 'success');
  };

  const handlePlotSolverComplex = (showNthRoots: boolean) => {
    const maxCoord = Math.max(3, Math.ceil(Math.max(Math.abs(cmpRe), Math.abs(cmpIm), complexResult.modulus) + 1));
    const f = (n: number) => formatAlgebraNumber(n, sceneMode, 2);
    const zLabel =
      sceneLang === 'en'
        ? `z = ${f(cmpRe)} ${cmpIm >= 0 ? '+' : '-'} ${f(Math.abs(cmpIm))}i`
        : `ع = ${f(cmpRe)} ${cmpIm >= 0 ? '+' : '−'} ${f(Math.abs(cmpIm))}ت`;

    const cList = showNthRoots
      ? complexResult.nthRoots.map((rt, idx) => ({
          id: `rt_${idx}`,
          re: rt.re,
          im: rt.im,
          label: sceneLang === 'en' ? `z${idx + 1}` : `ع${formatAlgebraNumber(idx + 1, sceneMode)}`,
          color: ALGEBRA_COLOR_SWATCHES[idx % ALGEBRA_COLOR_SWATCHES.length],
          showProjections: false,
        }))
      : [
          {
            id: 'z_main',
            re: cmpRe,
            im: cmpIm,
            label: zLabel,
            color: '#1d4ed8',
            showPolar: true,
            showProjections: true,
            showConjugate: true,
          },
        ];

    const rad = showNthRoots
      ? Math.pow(complexResult.modulus, 1 / Math.max(2, cmpPower))
      : complexResult.modulus;

    const next = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'complex_numbers_argand',
        mode: 'argand_plane',
        height: 350,
        xMin: showNthRoots ? -Math.ceil(rad + 1) : -maxCoord,
        xMax: showNthRoots ? Math.ceil(rad + 1) : maxCoord,
        yMin: showNthRoots ? -Math.ceil(rad + 1) : -maxCoord,
        yMax: showNthRoots ? Math.ceil(rad + 1) : maxCoord,
        stepX: maxCoord > 6 ? 2 : 1,
        stepY: maxCoord > 6 ? 2 : 1,
        argandCircleRadius: Number(rad.toFixed(2)),
        argandPolygonConnect: showNthRoots,
        complexNumbers: cList,
        segments: [],
        points: [],
        functions: [],
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(
      showNthRoots
        ? isAr
          ? 'تم تمثيل الجذور النونية ومضلع ديموافر على مستوى أرجاند!'
          : 'Plotted De Moivre n-th roots on Argand plane!'
        : isAr
        ? 'تم تمثيل العدد المركب والمرافق والزاوية القطبية على أرجاند!'
        : 'Plotted complex number, polar angle & conjugate on Argand plane!',
      'success'
    );
  };

  const handlePlotSolverMatrix = () => {
    const subA = matA.slice(0, matDim).map((r) => r.slice(0, matDim).map((v) => String(v)));
    const subB = matB.slice(0, matDim).map((r) => r.slice(0, matDim).map((v) => String(v)));
    const needsB = matOp === 'add' || matOp === 'sub' || matOp === 'mul';
    const opSymbol = matOp === 'add' ? '+' : matOp === 'sub' ? '−' : matOp === 'mul' ? '×' : '=';

    const next = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'matrices_determinants',
        mode: 'matrix_panel',
        height: matDim === 3 ? 270 : 240,
        matrix: {
          id: 'm_solver',
          title:
            matOp === 'det'
              ? sceneLang === 'en' ? `${matDim}×${matDim} Determinant` : `محدد الرتبة ${matDim === 3 ? 'الثالثة' : 'الثانية'}`
              : matOp === 'inverse'
              ? sceneLang === 'en' ? 'Matrix Inverse A⁻¹' : 'المعكوس الضربي أ⁻¹'
              : matOp === 'transpose'
              ? sceneLang === 'en' ? 'Matrix Transpose Aᵀ' : 'مدور المصفوفة أᵀ'
              : matOp === 'scalar'
              ? sceneLang === 'en' ? `Scalar Multiplication ${scalarK}A` : `الضرب القياسي ${scalarK} أ`
              : sceneLang === 'en' ? 'Matrix Operation' : 'العمليات على المصفوفات',
          leftLabel:
            matOp === 'det'
              ? sceneLang === 'en' ? 'det(A) =' : '|أ| ='
              : matOp === 'scalar'
              ? sceneLang === 'en' ? `${scalarK}A =` : `${scalarK}أ =`
              : sceneLang === 'en' ? 'A =' : 'أ =',
          scalarLeft: matOp === 'scalar' ? String(scalarK) : undefined,
          brackets: matOp === 'det' ? 'determinant' : 'square',
          rows: subA,
          operatorRight: needsB ? opSymbol : matOp === 'det' ? '=' : '⇒',
          secondRows: needsB ? subB : undefined,
          resultRows:
            needsB ||
            matOp === 'transpose' ||
            matOp === 'scalar' ||
            (matOp === 'inverse' && matrixResult.inverseA)
              ? matrixResult.resultRows
              : undefined,
          resultLabel:
            matOp === 'det'
              ? formatAlgebraNumber(matrixResult.detA, sceneMode, 2)
              : matOp === 'inverse' && !matrixResult.inverseA
              ? sceneLang === 'en' ? 'No Inverse (|A|=0)' : 'منفردة (|أ|=٠)'
              : undefined,
        },
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(isAr ? 'تم عرض المصفوفة والنتيجة على اللوحة!' : 'Matrix operation rendered on canvas!', 'success');
  };

  const handlePlotSolverSequence = () => {
    const rows = seqResult.terms.slice(0, 5).map((val, idx) => ({
      input: String(idx + 1),
      output: String(val),
    }));
    const next = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'sequences_conics',
        mode: 'function_table',
        height: 310,
        functionTable: {
          title:
            seqKind === 'arithmetic'
              ? sceneLang === 'en' ? 'Arithmetic Sequence' : 'المتتابعة الحسابية'
              : sceneLang === 'en' ? 'Geometric Sequence' : 'المتتابعة الهندسية',
          ruleLabel:
            seqKind === 'arithmetic'
              ? sceneLang === 'en'
                ? `aₙ = ${seqA1} + (n - 1)(${seqStep})`
                : `حₙ = ${seqA1} + (ن − ١)(${seqStep})`
              : sceneLang === 'en'
              ? `aₙ = ${seqA1} × (${seqStep})^(n - 1)`
              : `حₙ = ${seqA1} × (${seqStep})^(ن − ١)`,
          inputHeader: sceneLang === 'en' ? 'Term Index (n)' : 'رتبة الحد (ن)',
          outputHeader: sceneLang === 'en' ? 'Term Value (aₙ)' : 'قيمة الحد (حₙ)',
          rows,
          accentColor: '#059669',
        },
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(isAr ? 'تم إنشاء جدول المتتابعة على اللوحة!' : 'Sequence table plotted!', 'success');
  };

  const handlePlotLogExp = () => {
    const next = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'polynomials_functions',
        mode: 'cartesian',
        height: 340,
        xMin: -3,
        xMax: 9,
        yMin: -3,
        yMax: 8,
        stepX: 1,
        stepY: 1,
        functions: [
          {
            id: 'exp_fn',
            expression: `${logBase}^x`,
            label: `f(x) = ${logBase}^x`,
            color: '#1d4ed8',
            style: 'solid',
          },
          {
            id: 'log_fn',
            expression: `log(${logBase}, x)`,
            label: `g(x) = log_${logBase}(x)`,
            color: '#059669',
            style: 'solid',
          },
          {
            id: 'sym_id',
            expression: 'x',
            label: 'y = x',
            color: '#94a3b8',
            style: 'dashed',
          },
        ],
        points: [
          {
            id: 'log_pt',
            x: logArg,
            y: logBinomResult.logResult,
            kind: 'solid',
            color: '#dc2626',
            showCoords: true,
          },
        ],
        segments: [],
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(isAr ? 'تم رسم الدالة الأسية واللوغاريتمية المعكوسة!' : 'Plotted exponential & inverse log curves!', 'success');
  };

  const handlePlotNaturalLogExp = () => {
    const next = localizeAlgebraScene(
      {
        ...cloneAlgebraScene(scene),
        domain: 'polynomials_functions',
        mode: 'cartesian',
        height: 340,
        xMin: -3,
        xMax: 7,
        yMin: -3,
        yMax: 7,
        stepX: 1,
        stepY: 1,
        functions: [
          {
            id: 'nat_exp',
            expression: 'e^x',
            label: sceneLang === 'en' ? 'f(x) = e^x' : 'د(س) = هـ^س',
            color: '#1d4ed8',
            style: 'solid',
          },
          {
            id: 'nat_ln',
            expression: 'ln(x)',
            label: sceneLang === 'en' ? 'g(x) = ln(x)' : 'ر(س) = لط(س)',
            color: '#059669',
            style: 'solid',
          },
          {
            id: 'nat_sym',
            expression: 'x',
            label: sceneLang === 'en' ? 'y = x' : 'ص = س',
            color: '#94a3b8',
            style: 'dashed',
          },
        ],
        points: [
          { id: 'ln_e_pt', x: 2.718, y: 1, label: sceneLang === 'en' ? '(e, 1)' : '(هـ ، ١)', kind: 'solid', color: '#059669', showCoords: false },
          { id: 'exp_e_pt', x: 1, y: 2.718, label: sceneLang === 'en' ? '(1, e)' : '(١ ، هـ)', kind: 'solid', color: '#1d4ed8', showCoords: false },
        ],
        segments: [],
      },
      sceneMode,
      sceneLang
    );
    commitScene(next);
    notify(isAr ? 'تم رسم الدالة الأسية الطبيعية هـ^س واللين لط(س)!' : 'Plotted natural e^x and ln(x)!', 'success');
  };

  const handleSaveToLibrary = async (): Promise<AlgebraDiagramRecord | null> => {
    if (!diagramTitle.trim()) {
      notify(isAr ? 'أدخل عنواناً للرسم الجبري قبل الحفظ.' : 'Enter a title first.', 'error');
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
        const res = await apiFetch<{ shape: AlgebraDiagramRecord }>(`/api/algebra-shapes/${currentShapeId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSavedShapes((prev) => prev.map((s) => (s.id === res.shape.id ? res.shape : s)));
        notify(isAr ? 'تم تحديث الرسم الجبري في مكتبتك.' : 'Diagram updated in library.', 'success');
        return res.shape;
      } else {
        const res = await apiFetch<{ shape: AlgebraDiagramRecord }>('/api/algebra-shapes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSavedShapes((prev) => [res.shape, ...prev]);
        setCurrentShapeId(res.shape.id);
        notify(isAr ? 'تم حفظ الرسم في مكتبة الجبر الخاصة بك.' : 'Saved to your Algebra library.', 'success');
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
    const dataUrl = await renderAlgebraSceneToPngDataUrl(scene);
    if (!dataUrl) {
      notify(isAr ? 'تعذر تصدير الصورة.' : 'PNG export failed.', 'error');
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${(diagramTitle || 'algebra_graph').replace(/[^\w\u0600-\u06FF-]+/g, '_')}.png`;
    a.click();
    notify(isAr ? 'تم تنزيل صورة PNG عالية الدقة.' : 'High-res PNG downloaded.', 'success');
  };

  const handleDownloadSvg = () => {
    const svgStr = buildAlgebraSvgString(scene);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(diagramTitle || 'algebra_graph').replace(/[^\w\u0600-\u06FF-]+/g, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    notify(isAr ? 'تم تنزيل ملف SVG المتجهي.' : 'Vector SVG downloaded.', 'success');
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
        body: JSON.stringify({ title, subject: sceneLang === 'en' ? 'Algebra' : 'الجبر' }),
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

  const syncMcqModelAnswer = (nextOpts: QuestionOption[], qTypeVal: QuestionType) => {
    if (!autoSyncMcqAnswer) return;
    if (!['mcq_single', 'mcq_multi', 'mcq_justify'].includes(qTypeVal)) return;
    const letters = algLang === 'en' ? ['A', 'B', 'C', 'D', 'E', 'F'] : ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
    const picked = nextOpts
      .map((o, idx) => ({ o, idx }))
      .filter((x) => x.o.isCorrect)
      .map((x) => {
        const plain = stripAlgHtmlPlain(x.o.textHtml);
        return `(${letters[x.idx] || x.idx + 1})${plain ? ` ${plain}` : ''}`;
      });
    if (picked.length > 0) {
      setModelAnswerHtml(
        algLang === 'en'
          ? `<p>Correct answer: ${picked.join(', ')}</p>`
          : `<p>الإجابة الصحيحة: ${picked.join(' ، ')}</p>`
      );
    }
  };

  const handleInsertQuestion = async () => {
    if (!stripAlgHtmlPlain(stemHtml) || !stripAlgHtmlPlain(modelAnswerHtml)) {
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
        stemHtml: ensureAlgRichHtml(stemHtml),
        modelAnswerHtml: ensureAlgRichHtml(modelAnswerHtml),
        rubricHtml: showRubric && stripAlgHtmlPlain(rubricHtml) ? ensureAlgRichHtml(rubricHtml) : undefined,
        marks: Math.max(0.5, Number(marks) || 1),
        difficulty,
        bloomLevel,
        language: algLang,
        algebraShapeId: boundShapeId || undefined,
        algebraPlacement: placement,
        algebraScalePct: scalePct,
        algebraScene: scene,
        options: isMcq ? options.map((o) => ({ ...o, textHtml: ensureAlgRichHtml(o.textHtml) })) : undefined,
        lockOptionOrder: isMcq ? lockOptionOrder : undefined,
      };
      if (initialEditQuestion) {
        const res = await apiFetch<{ question: Question }>(`/api/questions/${initialEditQuestion.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify(isAr ? 'تم تحديث سؤال الجبر بنجاح.' : 'Algebra question updated.', 'success');
        onQuestionInserted(res.question.examId || res.question.bankId || '', res.question, true);
      } else {
        const res = await apiFetch<{ question: Question }>('/api/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify(isAr ? 'تم إدراج السؤال الجبري بنجاح!' : 'Algebra question inserted!', 'success');
        onQuestionInserted(res.question.examId || res.question.bankId || '', res.question, false);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Insert failed', 'error');
    } finally {
      setInsertingQuestion(false);
    }
  };

  const switchDiagramMode = (nextMode: AlgebraDiagramMode) => {
    const next = cloneAlgebraScene(scene);
    next.mode = nextMode;
    if (nextMode === 'number_line') {
      next.height = 220;
      if (next.intervals.length === 0 && (!next.numberLineJumps || next.numberLineJumps.length === 0)) {
        next.intervals = [
          {
            id: 'iv1',
            from: -2,
            to: 4,
            fromInclusive: true,
            toInclusive: false,
            yOffset: 0,
            color: '#1d4ed8',
            label: sceneLang === 'en' ? '[-2, 4)' : '[−٢ ، ٤)',
          },
        ];
      }
    } else if (nextMode === 'argand_plane') {
      next.domain = 'complex_numbers_argand';
      next.height = 350;
      next.xAxisLabel = sceneLang === 'en' ? 'Re' : 'ح (الحقيقي)';
      next.yAxisLabel = sceneLang === 'en' ? 'Im' : 'ت (التخيلي)';
      if (!next.complexNumbers || next.complexNumbers.length === 0) {
        next.complexNumbers = [
          {
            id: 'z1',
            re: 3,
            im: 4,
            label: sceneLang === 'en' ? 'z = 3 + 4i' : 'ع = ٣ + ٤ت',
            color: '#1d4ed8',
            showPolar: true,
            showProjections: true,
          },
        ];
      }
    } else if (nextMode === 'balance_scale') {
      next.domain = 'foundations_arithmetic';
      next.height = 310;
      if (!next.balanceScale) {
        next.balanceScale = {
          unknownSymbol: sceneLang === 'en' ? 'x' : 'س',
          leftXCount: 2,
          leftConst: 3,
          rightXCount: 0,
          rightConst: 11,
          leftLabel: sceneLang === 'en' ? '2x + 3' : '٢س + ٣',
          rightLabel: sceneLang === 'en' ? '11' : '١١',
          tilt: 'balanced',
          accentColor: '#1d4ed8',
        };
      }
    } else if (nextMode === 'function_table') {
      next.height = 300;
      if (!next.functionTable) {
        next.functionTable = {
          title: sceneLang === 'en' ? 'Linear Function Table' : 'جدول الدالة الخطية',
          ruleLabel: sceneLang === 'en' ? 'Rule: y = 2x + 1' : 'القاعدة: ص = ٢س + ١',
          inputHeader: sceneLang === 'en' ? 'Input (x)' : 'المدخل (س)',
          outputHeader: sceneLang === 'en' ? 'Output (y)' : 'المخرج (ص)',
          rows: [
            { input: '1', output: '3' },
            { input: '2', output: '5' },
            { input: '3', output: '7' },
            { input: '4', output: '?' },
          ],
          accentColor: '#1d4ed8',
        };
      }
    } else if (nextMode === 'matrix_panel') {
      next.domain = 'matrices_determinants';
      next.height = 245;
      if (!next.matrix) {
        next.matrix = {
          id: 'm1',
          title: sceneLang === 'en' ? '2×2 Determinant' : 'محدد الرتبة الثانية',
          leftLabel: sceneLang === 'en' ? 'det(A) =' : '|أ| =',
          brackets: 'determinant',
          rows: [
            ['4', '2'],
            ['1', '3'],
          ],
          operatorRight: '=',
          resultLabel: sceneLang === 'en' ? '10' : '١٠',
        };
      }
    } else {
      next.height = 340;
      next.xAxisLabel = sceneLang === 'en' ? 'x' : 'س';
      next.yAxisLabel = sceneLang === 'en' ? 'y' : 'ص';
    }
    commitScene(localizeAlgebraScene(next, sceneMode, sceneLang));
  };

  const filteredPresets = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    return ALGEBRA_PRESETS.filter((p) => {
      if (presetDomainFilter !== 'all' && p.domain !== presetDomainFilter) return false;
      if (presetGradeFilter !== 'all' && p.gradeBand !== presetGradeFilter) return false;
      if (!q) return true;
      return (
        p.titleAr.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.categoryAr.toLowerCase().includes(q) ||
        p.categoryEn.toLowerCase().includes(q)
      );
    });
  }, [presetDomainFilter, presetGradeFilter, presetSearch]);

  const activeExamObj = exams.find((e) => e.id === targetExamId);
  const selectedPoint = scene.points.find((p) => p.id === selectedPointId) || null;
  const selectedSegment = scene.segments.find((s) => s.id === selectedSegmentId) || null;
  const selectedAnnotation = scene.annotations.find((a) => a.id === selectedAnnotationId) || null;

  return (
    <div className="space-y-4 pb-16">
      {/* Top Frosted Toolbar */}
      <div className="native-toolbar rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <BackIcon className="w-4 h-4" />
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-700 dark:text-indigo-400 shrink-0">
              <LineChart className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-950 dark:text-white leading-tight">
                {isAr ? 'استوديو الجبر الشامل (من الابتدائي للجامعي)' : 'Pure Algebra Studio (Primary to University)'}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? `معادلات ودوال · أرجاند للأعداد المركبة · مصفوفات ومحددات · ${ALGEBRA_PRESETS.length} قالباً ثنائي اللغة`
                  : `Equations & Balance · Argand Complex · Matrices & Conics · ${ALGEBRA_PRESETS.length} Bilingual Presets`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPresetsOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap transition-colors ${
              presetsOpen
                ? 'bg-indigo-700 border-indigo-700 text-white'
                : 'border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? `إدراج سريع: ${ALGEBRA_PRESETS.length} قالباً` : `Quick Presets (${ALGEBRA_PRESETS.length})`}</span>
            {presetsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => handleSwitchFullSceneLanguage(sceneLang === 'ar' ? 'en' : 'ar')}
            className="px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 text-xs font-bold whitespace-nowrap hover:bg-indigo-100"
            title={isAr ? 'تحويل لغة المسألة والرموز والأرقام بالكامل' : 'Switch full math notation & numeral language'}
          >
            {sceneLang === 'ar' ? 'عربي (س، ت، ٠١٢) ⇄ EN' : 'English (x, i, 012) ⇄ AR'}
          </button>

          <button
            type="button"
            onClick={() =>
              commitScene(
                localizeAlgebraScene(
                  scene,
                  sceneMode === 'arabic_indic' ? 'western' : 'arabic_indic',
                  sceneLang
                )
              )
            }
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold tabular-nums hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isAr ? 'تبديل نظام الأرقام فقط' : 'Toggle numeral script only'}
          >
            {sceneMode === 'arabic_indic' ? '٠١٢٣' : '0123'}
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isAr ? 'تراجع' : 'Undo'}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isAr ? 'إعادة' : 'Redo'}
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={savingShape}
            onClick={() => void handleSaveToLibrary()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingShape ? '...' : currentShapeId ? (isAr ? 'تحديث الشكل' : 'Update Shape') : isAr ? 'حفظ بالمكتبة' : 'Save Shape'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG</span>
          </button>
        </div>
      </div>

      {/* Collapsible Quick-Insert Presets Drawer */}
      {presetsOpen && (
        <div className="surface-card rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {DOMAIN_LABELS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setPresetDomainFilter(d.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    presetDomainFilter === d.id
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isAr ? d.ar : d.en}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute top-2.5 start-3 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={presetSearch}
                onChange={(e) => setPresetSearch(e.target.value)}
                placeholder={isAr ? 'ابحث في القوالب الجاهزة...' : 'Search presets...'}
                className="w-full ps-9 pe-8 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              {presetSearch && (
                <button
                  type="button"
                  onClick={() => setPresetSearch('')}
                  className="absolute top-2 end-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5">
            <span className="text-[11px] font-bold text-slate-500 me-1">
              {isAr ? 'المرحلة الدراسية:' : 'Grade Band:'}
            </span>
            {GRADE_BAND_LABELS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setPresetGradeFilter(g.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                  presetGradeFilter === g.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {isAr ? g.ar : g.en}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto p-0.5">
            {filteredPresets.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => handleLoadPreset(p.key, true)}
                className="text-start p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-indigo-500 transition-all flex flex-col gap-2"
              >
                <div className="w-full h-32 rounded-lg border border-slate-100 dark:border-slate-800 bg-white overflow-hidden">
                  <AlgebraSvgRenderer
                    scene={localizeAlgebraScene(p.scene, sceneMode, sceneLang)}
                    className="w-full h-full"
                  />
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                  {sceneLang === 'en' ? p.titleEn : p.titleAr}
                </div>
                <div className="text-[10px] text-slate-500">
                  {sceneLang === 'en' ? p.categoryEn : p.categoryAr}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Two-Zone Interactive Sandbox */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Main Interactive Stage */}
        <div className="xl:col-span-7 surface-card rounded-2xl p-4 space-y-3">
          {/* Diagram Mode Switcher + Axis Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'cartesian', ar: 'شبكة ودوال', en: 'Cartesian' },
                  { id: 'number_line', ar: 'خط الأعداد والفترات', en: 'Number Line' },
                  { id: 'argand_plane', ar: 'مستوى أرجاند (مركبة)', en: 'Argand Plane' },
                  { id: 'balance_scale', ar: 'ميزان المعادلات', en: 'Balance Scale' },
                  { id: 'function_table', ar: 'جدول دالة / متتابعة', en: 'Table' },
                  { id: 'matrix_panel', ar: 'المصفوفات والمحددات', en: 'Matrices' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchDiagramMode(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                    scene.mode === m.id
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isAr ? m.ar : m.en}
                </button>
              ))}
            </div>

            {(scene.mode === 'cartesian' || scene.mode === 'argand_plane') && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => commitScene({ ...cloneAlgebraScene(scene), showGrid: scene.showGrid === false })}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border ${
                    scene.showGrid !== false
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>{isAr ? 'شبكة' : 'Grid'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => commitScene({ ...cloneAlgebraScene(scene), showAxisNumbers: scene.showAxisNumbers === false })}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border ${
                    scene.showAxisNumbers !== false
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {scene.showAxisNumbers !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{isAr ? 'أرقام' : 'Ticks'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Drawing Tools Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTool({ mode: 'select' });
                  setPendingSegStart(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                  tool.mode === 'select'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تحديد / سحب' : 'Select / Drag'}</span>
              </button>

              {scene.mode === 'cartesian' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setTool({ mode: 'point', kind: 'solid' });
                      setPendingSegStart(null);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      tool.mode === 'point' && tool.kind === 'solid'
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? 'نقطة مغلقة •' : 'Solid Dot •'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool({ mode: 'point', kind: 'open' });
                      setPendingSegStart(null);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      tool.mode === 'point' && tool.kind === 'open'
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? 'فجوة مفتوحة ○' : 'Open Hole ○'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool({ mode: 'segment', style: 'vector' });
                      setPendingSegStart(null);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      tool.mode === 'segment' && tool.style === 'vector'
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? 'متجه ↗' : 'Vector ↗'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTool({ mode: 'segment', style: 'asymptote' });
                      setPendingSegStart(null);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      tool.mode === 'segment' && tool.style === 'asymptote'
                        ? 'bg-indigo-700 text-white border-indigo-700'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? 'خط تقارب ┆' : 'Asymptote ┆'}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setTool({ mode: 'text' });
                  setPendingSegStart(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  tool.mode === 'text'
                    ? 'bg-indigo-700 text-white border-indigo-700'
                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>{isAr ? 'ملصق نصي' : 'Label'}</span>
              </button>

              {(selectedPoint || selectedSegment || selectedAnnotation) && (
                <button
                  type="button"
                  onClick={() => {
                    const next = cloneAlgebraScene(scene);
                    if (selectedPointId) next.points = next.points.filter((p) => p.id !== selectedPointId);
                    if (selectedSegmentId) next.segments = next.segments.filter((s) => s.id !== selectedSegmentId);
                    if (selectedAnnotationId) next.annotations = next.annotations.filter((a) => a.id !== selectedAnnotationId);
                    setSelectedPointId(null);
                    setSelectedSegmentId(null);
                    setSelectedAnnotationId(null);
                    commitScene(next);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-red-300 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حذف المحدد' : 'Delete Selected'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {ALGEBRA_COLOR_SWATCHES.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setStrokeColor(col)}
                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                    strokeColor === col ? 'border-indigo-600 scale-115' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: col }}
                  aria-label={col}
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  commitScene({
                    ...cloneAlgebraScene(scene),
                    functions: [],
                    points: [],
                    segments: [],
                    intervals: [],
                    numberLineJumps: [],
                    inequalities: [],
                    complexNumbers: [],
                    annotations: [],
                  })
                }
                className="ms-1 p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-red-600"
                title={isAr ? 'مسح العناصر' : 'Clear Elements'}
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {pendingSegStart && (
            <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-lg">
              {isAr
                ? `انقر لنقطة النهاية (البداية: (${formatAlgebraNumber(pendingSegStart.wx, sceneMode)} ، ${formatAlgebraNumber(pendingSegStart.wy, sceneMode)}))`
                : `Click endpoint (start: (${pendingSegStart.wx}, ${pendingSegStart.wy}))`}
            </div>
          )}

          {/* SVG Coordinate / Diagram Stage */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shadow-xs">
            <AlgebraSvgRenderer
              svgRef={svgRef}
              scene={scene}
              interactive
              selectedPointId={selectedPointId}
              selectedSegmentId={selectedSegmentId}
              selectedAnnotationId={selectedAnnotationId}
              selectedCurveId={selectedCurveId}
              selectedComplexId={selectedComplexId}
              onSelectPoint={(id) => {
                setSelectedPointId(id);
                setSelectedSegmentId(null);
                setSelectedAnnotationId(null);
                setSelectedCurveId(null);
                setSelectedComplexId(null);
              }}
              onSelectSegment={(id) => {
                setSelectedSegmentId(id);
                setSelectedPointId(null);
                setSelectedAnnotationId(null);
                setSelectedCurveId(null);
                setSelectedComplexId(null);
              }}
              onSelectAnnotation={(id) => {
                setSelectedAnnotationId(id);
                setSelectedPointId(null);
                setSelectedSegmentId(null);
                setSelectedCurveId(null);
                setSelectedComplexId(null);
              }}
              onSelectCurve={(id) => {
                setSelectedCurveId(id);
                setSelectedPointId(null);
                setSelectedSegmentId(null);
                setSelectedAnnotationId(null);
                setSelectedComplexId(null);
              }}
              onSelectComplex={(id) => {
                setSelectedComplexId(id);
                setSelectedPointId(null);
                setSelectedSegmentId(null);
                setSelectedAnnotationId(null);
                setSelectedCurveId(null);
              }}
              onMovePoint={(id, wx, wy) => {
                captureDragBase();
                setScene((prev) => ({
                  ...prev,
                  points: prev.points.map((p) => (p.id === id ? { ...p, x: wx, y: wy } : p)),
                }));
              }}
              onMoveAnnotation={(id, x, y) => {
                captureDragBase();
                setScene((prev) => ({
                  ...prev,
                  annotations: prev.annotations.map((a) => (a.id === id ? { ...a, x, y } : a)),
                }));
              }}
              onMovePointLabel={(id, dx, dy) => {
                captureDragBase();
                const cx = Math.max(-220, Math.min(220, Math.round(dx)));
                const cy = Math.max(-220, Math.min(220, Math.round(dy)));
                setScene((prev) => ({
                  ...prev,
                  points: prev.points.map((p) => (p.id === id ? { ...p, labelDx: cx, labelDy: cy } : p)),
                }));
              }}
              onMoveCurveLabel={(id, dx, dy) => {
                captureDragBase();
                const cx = Math.max(-260, Math.min(260, Math.round(dx)));
                const cy = Math.max(-260, Math.min(260, Math.round(dy)));
                setScene((prev) => ({
                  ...prev,
                  functions: prev.functions.map((f) => (f.id === id ? { ...f, labelDx: cx, labelDy: cy } : f)),
                }));
              }}
              onMoveSegmentLabel={(id, dx, dy) => {
                captureDragBase();
                const cx = Math.max(-220, Math.min(220, Math.round(dx)));
                const cy = Math.max(-220, Math.min(220, Math.round(dy)));
                setScene((prev) => ({
                  ...prev,
                  segments: prev.segments.map((s) => (s.id === id ? { ...s, labelDx: cx, labelDy: cy } : s)),
                }));
              }}
              onMoveComplexLabel={(id, dx, dy) => {
                captureDragBase();
                const cx = Math.max(-220, Math.min(220, Math.round(dx)));
                const cy = Math.max(-220, Math.min(220, Math.round(dy)));
                setScene((prev) => ({
                  ...prev,
                  complexNumbers: (prev.complexNumbers || []).map((cn) =>
                    cn.id === id ? { ...cn, labelDx: cx, labelDy: cy } : cn
                  ),
                }));
              }}
              onDeletePointLabel={(id) => {
                const next = cloneAlgebraScene(scene);
                next.points = next.points.map((p) => (p.id === id ? { ...p, hideLabel: true } : p));
                commitScene(next);
              }}
              onDeleteCurveLabel={(id) => {
                const next = cloneAlgebraScene(scene);
                next.functions = next.functions.map((f) => (f.id === id ? { ...f, hideLabel: true } : f));
                commitScene(next);
              }}
              onDeleteSegmentLabel={(id) => {
                const next = cloneAlgebraScene(scene);
                next.segments = next.segments.map((s) => (s.id === id ? { ...s, hideLabel: true } : s));
                commitScene(next);
              }}
              onDeleteComplexLabel={(id) => {
                const next = cloneAlgebraScene(scene);
                next.complexNumbers = (next.complexNumbers || []).map((cn) =>
                  cn.id === id ? { ...cn, hideLabel: true } : cn
                );
                commitScene(next);
              }}
              onDeleteAnnotation={(id) => {
                const next = cloneAlgebraScene(scene);
                next.annotations = next.annotations.filter((a) => a.id !== id);
                if (selectedAnnotationId === id) setSelectedAnnotationId(null);
                commitScene(next);
              }}
              onDragCommit={handleDragCommit}
              onDoubleClickPoint={(id) => setQuickEditTarget({ kind: 'point', id })}
              onDoubleClickSegment={(id) => setQuickEditTarget({ kind: 'segment', id })}
              onDoubleClickAnnotation={(id) => setQuickEditTarget({ kind: 'annotation', id })}
              onDoubleClickMatrixCell={(matrixKey, row, col) =>
                setQuickEditTarget({ kind: 'matrixCell', matrixKey, row, col })
              }
              onDoubleClickTableRow={(rowIndex) => setQuickEditTarget({ kind: 'tableRow', rowIndex })}
              onDoubleClickCurve={(id) => setQuickEditTarget({ kind: 'curve', id })}
              onCanvasClick={handleCanvasClick}
              onCanvasMove={(pt) => setHoverWorld(pt ? { wx: pt.wx, wy: pt.wy } : null)}
              className="w-full h-auto"
            />
          </div>

          {/* Stage Footer: Live Coordinates & Quick Window Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="font-mono tabular-nums">
              {(scene.mode === 'cartesian' || scene.mode === 'argand_plane') && hoverWorld ? (
                <span>
                  ({formatAlgebraNumber(hoverWorld.wx, sceneMode, 2)}
                  {sceneLang === 'en' ? ', ' : ' ، '}
                  {formatAlgebraNumber(hoverWorld.wy, sceneMode, 2)}
                  {scene.mode === 'argand_plane' ? (sceneLang === 'en' ? 'i' : 'ت') : ''})
                </span>
              ) : (
                <span>
                  {scene.width} × {scene.height} · {isAr ? 'انقر مرتين على أي عنصر أو خلية للتعديل الفوري' : 'Double-click any element or cell to quick-edit'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {scene.mode === 'cartesian' && scene.functions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowValueTable((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold transition-colors ${
                    showValueTable
                      ? 'bg-indigo-700 border-indigo-700 text-white'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Table className="w-3 h-3" />
                  <span>{isAr ? 'جدول القيم (س | د(س))' : 'Value Table'}</span>
                </button>
              )}
              {(scene.mode === 'cartesian' || scene.mode === 'argand_plane') &&
                [
                  { label: '[-5, 5]', xMin: -5, xMax: 5, yMin: -4, yMax: 4, sx: 1, sy: 1 },
                  { label: '[-10, 10]', xMin: -10, xMax: 10, yMin: -8, yMax: 8, sx: 2, sy: 2 },
                  { label: '[0, 8]', xMin: -1, xMax: 8, yMin: -1, yMax: 6, sx: 1, sy: 1 },
                  { label: '[-2, 2]', xMin: -2, xMax: 2, yMin: -2, yMax: 2, sx: 0.5, sy: 0.5 },
                ].map((win) => (
                  <button
                    key={win.label}
                    type="button"
                    onClick={() =>
                      commitScene({
                        ...cloneAlgebraScene(scene),
                        xMin: win.xMin,
                        xMax: win.xMax,
                        yMin: win.yMin,
                        yMax: win.yMax,
                        stepX: win.sx,
                        stepY: win.sy,
                      })
                    }
                    className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {win.label}
                  </button>
                ))}
            </div>
          </div>

          {/* Live Table-of-Values Inspector */}
          {liveTableData && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2.5 overflow-x-auto">
              <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {sceneLang === 'en' ? 'Table of Values:' : 'جدول القيم الفوري:'}{' '}
                <span className="font-mono text-indigo-700 dark:text-indigo-300">{liveTableData.curve.label || liveTableData.curve.expression}</span>
              </div>
              <table className="w-full text-center text-xs border-collapse tabular-nums">
                <tbody>
                  <tr className="bg-slate-100 dark:bg-slate-900 font-bold">
                    <th className="border border-slate-300 dark:border-slate-700 px-2 py-1">{sceneLang === 'en' ? 'x' : 'س'}</th>
                    {liveTableData.rows.map((rw, idx) => (
                      <td key={idx} className="border border-slate-300 dark:border-slate-700 px-2 py-1">
                        {formatAlgebraNumber(rw.x, sceneMode, 2)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 px-2 py-1 bg-slate-100 dark:bg-slate-900 font-bold">
                      {sceneLang === 'en' ? 'f(x)' : 'د(س)'}
                    </th>
                    {liveTableData.rows.map((rw, idx) => (
                      <td key={idx} className="border border-slate-300 dark:border-slate-700 px-2 py-1 font-semibold text-indigo-700 dark:text-indigo-300">
                        {rw.y === null ? '∅' : formatAlgebraNumber(rw.y, sceneMode, 2)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Control & Live Pure Algebra Solver Deck */}
        <div className="xl:col-span-5 surface-card rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'elements', ar: 'العناصر والرسم', en: 'Elements', icon: <FunctionSquare className="w-3.5 h-3.5" /> },
                { id: 'solver', ar: 'محلّل الجبر الفوري', en: 'Algebra Solver', icon: <Calculator className="w-3.5 h-3.5" /> },
                { id: 'saved', ar: `المحفوظة (${savedShapes.length})`, en: `Saved (${savedShapes.length})`, icon: <Save className="w-3.5 h-3.5" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDeckTab(t.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  deckTab === t.id
                    ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.icon}
                <span className="truncate">{isAr ? t.ar : t.en}</span>
              </button>
            ))}
          </div>

          {/* DECK TAB 1: ELEMENTS */}
          {deckTab === 'elements' && (
            <div className="space-y-4 max-h-[540px] overflow-y-auto pe-1">
              {scene.mode === 'cartesian' && (
                <>
                  {/* Axis Bounds */}
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    {(
                      [
                        ['xMin', sceneLang === 'en' ? 'x min' : 'س من'],
                        ['xMax', sceneLang === 'en' ? 'x max' : 'س إلى'],
                        ['yMin', sceneLang === 'en' ? 'y min' : 'ص من'],
                        ['yMax', sceneLang === 'en' ? 'y max' : 'ص إلى'],
                      ] as const
                    ).map(([field, lbl]) => (
                      <label key={field} className="space-y-1">
                        <span className="text-[11px] font-semibold text-slate-500">{lbl}</span>
                        <input
                          type="number"
                          step="0.5"
                          value={scene[field]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val)) {
                              setScene((prev) => ({ ...prev, [field]: val }));
                            }
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Interactive Parameter Sliders (a, b, c, k) */}
                  <div className="p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-indigo-900 dark:text-indigo-200">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>{isAr ? 'منزلقات المعاملات التفاعلية' : 'Interactive Parameter Sliders'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const existing = scene.parameters || [];
                          const pool: Array<{ symbolAr: string; symbolEn: string }> = [
                            { symbolAr: 'أ', symbolEn: 'a' },
                            { symbolAr: 'ب', symbolEn: 'b' },
                            { symbolAr: 'جـ', symbolEn: 'c' },
                            { symbolAr: 'ك', symbolEn: 'k' },
                            { symbolAr: 'م', symbolEn: 'm' },
                          ];
                          const pick = pool.find(
                            (p) => !existing.some((e) => e.symbolAr === p.symbolAr || e.symbolEn === p.symbolEn)
                          );
                          if (!pick) {
                            notify(isAr ? 'الحد الأقصى 5 معاملات نشطة.' : 'Max 5 parameters reached.', 'info');
                            return;
                          }
                          const newParam: AlgebraParameter = {
                            id: `prm_${Date.now().toString(36)}`,
                            symbolAr: pick.symbolAr,
                            symbolEn: pick.symbolEn,
                            value: 1,
                            min: -5,
                            max: 5,
                            step: 0.25,
                          };
                          commitScene({
                            ...cloneAlgebraScene(scene),
                            parameters: [...existing, newParam],
                          });
                        }}
                        className="px-2 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold"
                      >
                        {sceneLang === 'en' ? '+ Param (a, b, c)' : '+ معامل (أ، ب، جـ)'}
                      </button>
                    </div>
                    {(scene.parameters || []).length === 0 ? (
                      <div className="text-[11px] text-slate-500">
                        {isAr
                          ? 'أضف معاملاً مثل (أ) أو (ب) واستخدمه في قاعدة الدالة مثل: أ*س^٢ + ب'
                          : 'Add a parameter (a, b, k) and reference it in curves e.g. a*x^2 + b'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(scene.parameters || []).map((pm) => {
                          const sym = sceneLang === 'en' ? pm.symbolEn : pm.symbolAr;
                          const isAnim = animatingParamId === pm.id;
                          return (
                            <div key={pm.id} className="flex items-center gap-2 bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => setAnimatingParamId(isAnim ? null : pm.id)}
                                className={`p-1 rounded ${isAnim ? 'bg-indigo-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'}`}
                                title={isAr ? 'تشغيل/إيقاف التحريك' : 'Play/Pause'}
                              >
                                {isAnim ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                              </button>
                              <span className="font-bold min-w-[44px] tabular-nums">
                                {sym} = {formatAlgebraNumber(pm.value, sceneMode, 2)}
                              </span>
                              <input
                                type="range"
                                min={pm.min}
                                max={pm.max}
                                step={pm.step}
                                value={pm.value}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setScene((prev) => ({
                                    ...prev,
                                    parameters: (prev.parameters || []).map((x) =>
                                      x.id === pm.id ? { ...x, value: v } : x
                                    ),
                                  }));
                                }}
                                className="flex-1 accent-indigo-700"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (isAnim) setAnimatingParamId(null);
                                  commitScene({
                                    ...cloneAlgebraScene(scene),
                                    parameters: (scene.parameters || []).filter((x) => x.id !== pm.id),
                                  });
                                }}
                                className="text-red-500 font-bold px-1"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Functions List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {isAr ? 'الدوال والمعادلات الجبرية المرسومة' : 'Plotted Algebraic Curves'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = cloneAlgebraScene(scene);
                          next.functions.push({
                            id: `fn_${Date.now().toString(36)}`,
                            expression: sceneLang === 'en' ? 'x' : 'س',
                            label: sceneLang === 'en' ? 'g(x) = x' : 'هـ(س) = س',
                            color: ALGEBRA_COLOR_SWATCHES[next.functions.length % ALGEBRA_COLOR_SWATCHES.length],
                            style: 'solid',
                          });
                          commitScene(next);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إضافة دالة' : 'Add Curve'}</span>
                      </button>
                    </div>

                    {scene.functions.map((c, idx) => {
                      const valid = validateMathExpression(c.expression, sceneParamMap).valid;
                      const keypadOpen = keypadCurveId === c.id;
                      const keypadTokens =
                        sceneLang === 'en'
                          ? [
                              { lbl: 'x²', val: 'x^2' },
                              { lbl: 'x³', val: 'x^3' },
                              { lbl: '√()', val: 'sqrt(x)' },
                              { lbl: '|x|', val: 'abs(x)' },
                              { lbl: 'sin()', val: 'sin(x)' },
                              { lbl: 'cos()', val: 'cos(x)' },
                              { lbl: 'tan()', val: 'tan(x)' },
                              { lbl: 'ln()', val: 'ln(x)' },
                              { lbl: 'log₂', val: 'log2(x)' },
                              { lbl: 'a', val: 'a' },
                              { lbl: 'b', val: 'b' },
                              { lbl: 'k', val: 'k' },
                            ]
                          : [
                              { lbl: 'س^٢', val: 'س^٢' },
                              { lbl: 'س^٣', val: 'س^٣' },
                              { lbl: '√()', val: '√(س)' },
                              { lbl: '|س|', val: '|س|' },
                              { lbl: 'جا()', val: 'جا(س)' },
                              { lbl: 'جتا()', val: 'جتا(س)' },
                              { lbl: 'ظا()', val: 'ظا(س)' },
                              { lbl: 'لط()', val: 'لط(س)' },
                              { lbl: 'لو₂', val: 'لو2(س)' },
                              { lbl: 'أ', val: 'أ' },
                              { lbl: 'ب', val: 'ب' },
                              { lbl: 'ك', val: 'ك' },
                            ];
                      return (
                        <div
                          key={c.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 space-y-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                              #{idx + 1} · {valid ? (sceneLang === 'en' ? 'Valid expression' : 'صيغة صالحة') : isAr ? 'تحقق من الصيغة' : 'Syntax error'}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setKeypadCurveId(keypadOpen ? null : c.id)}
                                className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
                                  keypadOpen
                                    ? 'bg-indigo-700 border-indigo-700 text-white'
                                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800'
                                }`}
                              >
                                {isAr ? 'لوحة الرموز ∑' : 'Math Pad ∑'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = cloneAlgebraScene(scene);
                                  next.functions = next.functions.filter((x) => x.id !== c.id);
                                  commitScene(next);
                                }}
                                className="text-red-600 hover:underline font-semibold"
                              >
                                {isAr ? 'حذف' : 'Remove'}
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="space-y-1">
                              <span className="text-[11px] font-semibold text-slate-500">
                                {sceneLang === 'en'
                                  ? 'Expression (e.g. x^2 - 2*x - 3)'
                                  : 'قاعدة الدالة (مثال: س^٢ − ٢س − ٣)'}
                              </span>
                              <input
                                type="text"
                                dir={sceneLang === 'en' ? 'ltr' : 'rtl'}
                                value={c.expression}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setScene((prev) => ({
                                    ...prev,
                                    functions: prev.functions.map((x) =>
                                      x.id === c.id ? { ...x, expression: val } : x
                                    ),
                                  }));
                                }}
                                className={`w-full px-2.5 py-1.5 rounded border font-mono text-xs bg-white dark:bg-slate-900 ${
                                  valid ? 'border-slate-300 dark:border-slate-700' : 'border-red-500'
                                }`}
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-[11px] font-semibold text-slate-500">
                                {isAr ? 'تسمية الدالة على الرسم' : 'Legend Label'}
                              </span>
                              <input
                                type="text"
                                dir={sceneLang === 'en' ? 'ltr' : 'rtl'}
                                value={c.label || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setScene((prev) => ({
                                    ...prev,
                                    functions: prev.functions.map((x) =>
                                      x.id === c.id ? { ...x, label: val, hideLabel: false } : x
                                    ),
                                  }));
                                }}
                                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </label>
                          </div>

                          {keypadOpen && (
                            <div className="flex flex-wrap gap-1 p-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800">
                              {keypadTokens.map((tk) => (
                                <button
                                  key={tk.lbl}
                                  type="button"
                                  onClick={() =>
                                    setScene((prev) => ({
                                      ...prev,
                                      functions: prev.functions.map((x) =>
                                        x.id === c.id
                                          ? { ...x, expression: `${x.expression ? x.expression + ' ' : ''}${tk.val}` }
                                          : x
                                      ),
                                    }))
                                  }
                                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 font-bold text-[11px]"
                                >
                                  {tk.lbl}
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={c.color}
                              onChange={(e) =>
                                setScene((prev) => ({
                                  ...prev,
                                  functions: prev.functions.map((x) =>
                                    x.id === c.id ? { ...x, color: e.target.value } : x
                                  ),
                                }))
                              }
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              {ALGEBRA_COLOR_SWATCHES.map((col) => (
                                <option key={col} value={col}>
                                  {col}
                                </option>
                              ))}
                            </select>
                            <select
                              value={c.style}
                              onChange={(e) =>
                                setScene((prev) => ({
                                  ...prev,
                                  functions: prev.functions.map((x) =>
                                    x.id === c.id ? { ...x, style: e.target.value === 'dashed' ? 'dashed' : 'solid' } : x
                                  ),
                                }))
                              }
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option value="solid">{isAr ? 'خط متصل' : 'Solid'}</option>
                              <option value="dashed">{isAr ? 'خط متقطع' : 'Dashed'}</option>
                            </select>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(c.showRoots)}
                                onChange={(e) =>
                                  setScene((prev) => ({
                                    ...prev,
                                    functions: prev.functions.map((x) =>
                                      x.id === c.id ? { ...x, showRoots: e.target.checked } : x
                                    ),
                                  }))
                                }
                              />
                              <span>{isAr ? 'أصفار الدالة' : 'Roots'}</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(c.showExtrema)}
                                onChange={(e) =>
                                  setScene((prev) => ({
                                    ...prev,
                                    functions: prev.functions.map((x) =>
                                      x.id === c.id ? { ...x, showExtrema: e.target.checked } : x
                                    ),
                                  }))
                                }
                              />
                              <span>{isAr ? 'القيم العظمى/الصغرى' : 'Extrema'}</span>
                            </label>
                            {c.label && (
                              <button
                                type="button"
                                onClick={() =>
                                  setScene((prev) => ({
                                    ...prev,
                                    functions: prev.functions.map((x) =>
                                      x.id === c.id ? { ...x, hideLabel: !x.hideLabel } : x
                                    ),
                                  }))
                                }
                                className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                              >
                                {c.hideLabel ? (isAr ? 'إظهار التسمية' : 'Show Label') : isAr ? 'إخفاء التسمية' : 'Hide Label'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {scene.mode === 'number_line' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'من' : 'Min'}</span>
                      <input
                        type="number"
                        value={scene.xMin}
                        onChange={(e) => setScene((p) => ({ ...p, xMin: Number(e.target.value) || 0 }))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'إلى' : 'Max'}</span>
                      <input
                        type="number"
                        value={scene.xMax}
                        onChange={(e) => setScene((p) => ({ ...p, xMax: Number(e.target.value) || 10 }))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'الخطوة' : 'Step'}</span>
                      <input
                        type="number"
                        step="0.25"
                        value={scene.stepX}
                        onChange={(e) => setScene((p) => ({ ...p, stepX: Math.max(0.1, Number(e.target.value) || 1) }))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                  </div>

                  {/* Number Line Jumps (Primary arithmetic) */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold">{isAr ? 'قفزات العمليات الحسابية' : 'Arithmetic Hops'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = cloneAlgebraScene(scene);
                        next.numberLineJumps = [
                          ...(next.numberLineJumps || []),
                          { id: `jp_${Date.now().toString(36)}`, from: 0, to: 3, label: '+ 3', color: strokeColor, arcDirection: 'up' },
                        ];
                        commitScene(next);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold"
                    >
                      {isAr ? '+ قفزة' : '+ Jump'}
                    </button>
                  </div>
                  {(scene.numberLineJumps || []).map((jp, idx) => (
                    <div key={jp.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">#{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            commitScene({
                              ...cloneAlgebraScene(scene),
                              numberLineJumps: (scene.numberLineJumps || []).filter((x) => x.id !== jp.id),
                            })
                          }
                          className="text-red-600 font-semibold"
                        >
                          {isAr ? 'حذف' : 'Remove'}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          value={jp.from}
                          onChange={(e) =>
                            setScene((p) => ({
                              ...p,
                              numberLineJumps: (p.numberLineJumps || []).map((x) =>
                                x.id === jp.id ? { ...x, from: Number(e.target.value) || 0 } : x
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          placeholder="From"
                        />
                        <input
                          type="number"
                          value={jp.to}
                          onChange={(e) =>
                            setScene((p) => ({
                              ...p,
                              numberLineJumps: (p.numberLineJumps || []).map((x) =>
                                x.id === jp.id ? { ...x, to: Number(e.target.value) || 0 } : x
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          placeholder="To"
                        />
                        <input
                          type="text"
                          value={jp.label || ''}
                          onChange={(e) =>
                            setScene((p) => ({
                              ...p,
                              numberLineJumps: (p.numberLineJumps || []).map((x) =>
                                x.id === jp.id ? { ...x, label: e.target.value } : x
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          placeholder="+ 3"
                        />
                      </div>
                    </div>
                  ))}

                  {/* Intervals */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-bold">{isAr ? 'الفترات على خط الأعداد' : 'Intervals'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = cloneAlgebraScene(scene);
                        next.intervals.push({
                          id: `iv_${Date.now().toString(36)}`,
                          from: -1,
                          to: 3,
                          fromInclusive: true,
                          toInclusive: false,
                          yOffset: next.intervals.length * 22,
                          color: strokeColor,
                          label: '[-1, 3)',
                        });
                        commitScene(next);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-700 text-white font-bold"
                    >
                      {isAr ? '+ فترة' : '+ Interval'}
                    </button>
                  </div>
                  {scene.intervals.map((iv, idx) => (
                    <div key={iv.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">#{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            commitScene({
                              ...cloneAlgebraScene(scene),
                              intervals: scene.intervals.filter((x) => x.id !== iv.id),
                            })
                          }
                          className="text-red-600 font-semibold"
                        >
                          {isAr ? 'حذف' : 'Remove'}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder={isAr ? 'البداية (فارغ = -∞)' : 'From (empty = -∞)'}
                          value={iv.from === null ? '' : String(iv.from)}
                          onChange={(e) => {
                            const val = e.target.value.trim();
                            setScene((p) => ({
                              ...p,
                              intervals: p.intervals.map((x) =>
                                x.id === iv.id ? { ...x, from: val === '' ? null : Number(val) } : x
                              ),
                            }));
                          }}
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          type="text"
                          placeholder={isAr ? 'النهاية (فارغ = +∞)' : 'To (empty = +∞)'}
                          value={iv.to === null ? '' : String(iv.to)}
                          onChange={(e) => {
                            const val = e.target.value.trim();
                            setScene((p) => ({
                              ...p,
                              intervals: p.intervals.map((x) =>
                                x.id === iv.id ? { ...x, to: val === '' ? null : Number(val) } : x
                              ),
                            }));
                          }}
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={iv.fromInclusive}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                intervals: p.intervals.map((x) =>
                                  x.id === iv.id ? { ...x, fromInclusive: e.target.checked } : x
                                ),
                              }))
                            }
                          />
                          <span>{isAr ? 'بداية مغلقة' : 'Closed Start'}</span>
                        </label>
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={iv.toInclusive}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                intervals: p.intervals.map((x) =>
                                  x.id === iv.id ? { ...x, toInclusive: e.target.checked } : x
                                ),
                              }))
                            }
                          />
                          <span>{isAr ? 'نهاية مغلقة' : 'Closed End'}</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {scene.mode === 'argand_plane' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'نصف قطر الدائرة (اختياري)' : 'Circle Radius r (optional)'}</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scene.argandCircleRadius ?? ''}
                        placeholder="—"
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            argandCircleRadius: e.target.value === '' ? undefined : Math.max(0.2, Number(e.target.value)),
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="flex items-center gap-2 pt-5 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(scene.argandPolygonConnect)}
                        onChange={(e) => setScene((p) => ({ ...p, argandPolygonConnect: e.target.checked }))}
                      />
                      <span>{isAr ? 'توصيل مضلع الجذور' : 'Connect Roots Polygon'}</span>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-bold">{isAr ? 'الأعداد المركبة على مستوى أرجاند' : 'Complex Numbers'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = cloneAlgebraScene(scene);
                        next.complexNumbers = [
                          ...(next.complexNumbers || []),
                          {
                            id: `z_${Date.now().toString(36)}`,
                            re: 2,
                            im: 2,
                            label: sceneLang === 'en' ? 'z = 2 + 2i' : 'ع = ٢ + ٢ت',
                            color: ALGEBRA_COLOR_SWATCHES[(next.complexNumbers?.length || 0) % ALGEBRA_COLOR_SWATCHES.length],
                            showPolar: true,
                            showProjections: true,
                          },
                        ];
                        commitScene(next);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-700 text-white font-bold"
                    >
                      {isAr ? '+ عدد مركب' : '+ Complex z'}
                    </button>
                  </div>

                  {(scene.complexNumbers || []).map((cn, idx) => (
                    <div key={cn.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">#{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            commitScene({
                              ...cloneAlgebraScene(scene),
                              complexNumbers: (scene.complexNumbers || []).filter((x) => x.id !== cn.id),
                            })
                          }
                          className="text-red-600 font-semibold"
                        >
                          {isAr ? 'حذف' : 'Remove'}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-500">{isAr ? 'الحقيقي' : 'Re'}</span>
                          <input
                            type="number"
                            step="0.5"
                            value={cn.re}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                complexNumbers: (p.complexNumbers || []).map((x) =>
                                  x.id === cn.id ? { ...x, re: Number(e.target.value) || 0 } : x
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-500">{isAr ? 'التخيلي' : 'Im'}</span>
                          <input
                            type="number"
                            step="0.5"
                            value={cn.im}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                complexNumbers: (p.complexNumbers || []).map((x) =>
                                  x.id === cn.id ? { ...x, im: Number(e.target.value) || 0 } : x
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-500">{isAr ? 'التسمية' : 'Label'}</span>
                          <input
                            type="text"
                            value={cn.label || ''}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                complexNumbers: (p.complexNumbers || []).map((x) =>
                                  x.id === cn.id ? { ...x, label: e.target.value, hideLabel: false } : x
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cn.showPolar)}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                complexNumbers: (p.complexNumbers || []).map((x) =>
                                  x.id === cn.id ? { ...x, showPolar: e.target.checked } : x
                                ),
                              }))
                            }
                          />
                          <span>{isAr ? 'زاوية θ' : 'Polar θ'}</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cn.showProjections)}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                complexNumbers: (p.complexNumbers || []).map((x) =>
                                  x.id === cn.id ? { ...x, showProjections: e.target.checked } : x
                                ),
                              }))
                            }
                          />
                          <span>{isAr ? 'الإسقاطات' : 'Projections'}</span>
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cn.showConjugate)}
                            onChange={(e) =>
                              setScene((p) => ({
                                ...p,
                                complexNumbers: (p.complexNumbers || []).map((x) =>
                                  x.id === cn.id ? { ...x, showConjugate: e.target.checked } : x
                                ),
                              }))
                            }
                          />
                          <span>{isAr ? 'المرافق' : 'Conjugate'}</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {scene.mode === 'balance_scale' && scene.balanceScale && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'عدد مكعبات (س) يسار' : 'Left x count'}</span>
                      <input
                        type="number"
                        min={0}
                        max={8}
                        value={scene.balanceScale.leftXCount}
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, leftXCount: Math.max(0, Number(e.target.value) || 0) } : undefined,
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'الثابت يسار' : 'Left constant'}</span>
                      <input
                        type="number"
                        value={scene.balanceScale.leftConst}
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, leftConst: Number(e.target.value) || 0 } : undefined,
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'عدد مكعبات (س) يمين' : 'Right x count'}</span>
                      <input
                        type="number"
                        min={0}
                        max={8}
                        value={scene.balanceScale.rightXCount}
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, rightXCount: Math.max(0, Number(e.target.value) || 0) } : undefined,
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'الثابت يمين' : 'Right constant'}</span>
                      <input
                        type="number"
                        value={scene.balanceScale.rightConst}
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, rightConst: Number(e.target.value) || 0 } : undefined,
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'عبارة الكفة اليسرى' : 'Left label'}</span>
                      <input
                        type="text"
                        value={scene.balanceScale.leftLabel || ''}
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, leftLabel: e.target.value } : undefined,
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'عبارة الكفة اليمنى' : 'Right label'}</span>
                      <input
                        type="text"
                        value={scene.balanceScale.rightLabel || ''}
                        onChange={(e) =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, rightLabel: e.target.value } : undefined,
                          }))
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'balanced', ar: 'متوازن (=)', en: 'Balanced (=)' },
                        { id: 'left_heavy', ar: 'أرجح يساراً (>)', en: 'Left Heavy (>)' },
                        { id: 'right_heavy', ar: 'أرجح يميناً (<)', en: 'Right Heavy (<)' },
                      ] as const
                    ).map((tl) => (
                      <button
                        key={tl.id}
                        type="button"
                        onClick={() =>
                          setScene((p) => ({
                            ...p,
                            balanceScale: p.balanceScale ? { ...p.balanceScale, tilt: tl.id } : undefined,
                          }))
                        }
                        className={`py-1.5 rounded-lg font-bold border ${
                          scene.balanceScale?.tilt === tl.id ? 'bg-indigo-700 text-white border-indigo-700' : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {isAr ? tl.ar : tl.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {scene.mode === 'function_table' && scene.functionTable && (
                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={scene.functionTable.title || ''}
                      placeholder={isAr ? 'عنوان الجدول' : 'Table Title'}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable ? { ...p.functionTable, title: e.target.value } : undefined,
                        }))
                      }
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={scene.functionTable.ruleLabel || ''}
                      placeholder={isAr ? 'القاعدة: ص = ٢س + ١' : 'Rule: y = 2x + 1'}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable ? { ...p.functionTable, ruleLabel: e.target.value } : undefined,
                        }))
                      }
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={scene.functionTable.inputHeader}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable ? { ...p.functionTable, inputHeader: e.target.value } : undefined,
                        }))
                      }
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    />
                    <input
                      type="text"
                      value={scene.functionTable.outputHeader}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable ? { ...p.functionTable, outputHeader: e.target.value } : undefined,
                        }))
                      }
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    {scene.functionTable.rows.map((rw, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-5 gap-1.5 items-center">
                        <input
                          type="text"
                          value={rw.input}
                          onChange={(e) =>
                            setScene((p) => ({
                              ...p,
                              functionTable: p.functionTable
                                ? {
                                    ...p.functionTable,
                                    rows: p.functionTable.rows.map((r, ri) => (ri === rIdx ? { ...r, input: e.target.value } : r)),
                                  }
                                : undefined,
                            }))
                          }
                          className="col-span-2 px-2 py-1 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          type="text"
                          value={rw.output}
                          onChange={(e) =>
                            setScene((p) => ({
                              ...p,
                              functionTable: p.functionTable
                                ? {
                                    ...p.functionTable,
                                    rows: p.functionTable.rows.map((r, ri) => (ri === rIdx ? { ...r, output: e.target.value } : r)),
                                  }
                                : undefined,
                            }))
                          }
                          className="col-span-2 px-2 py-1 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setScene((p) => ({
                              ...p,
                              functionTable: p.functionTable
                                ? {
                                    ...p.functionTable,
                                    rows: p.functionTable.rows.filter((_, ri) => ri !== rIdx),
                                  }
                                : undefined,
                            }))
                          }
                          className="text-red-600 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable
                            ? {
                                ...p.functionTable,
                                rows: [...p.functionTable.rows, { input: String(p.functionTable.rows.length + 1), output: '?' }],
                              }
                            : undefined,
                        }))
                      }
                      className="px-3 py-1 rounded-lg bg-indigo-700 text-white font-bold"
                    >
                      {isAr ? '+ صف جديد' : '+ Add Row'}
                    </button>
                  </div>
                </div>
              )}

              {scene.mode === 'matrix_panel' && scene.matrix && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'square', ar: '[ ]', en: '[ ]' },
                        { id: 'determinant', ar: '| | محدد', en: '| | Det' },
                        { id: 'round', ar: '( )', en: '( )' },
                        { id: 'augmented', ar: '[ | ] موسعة', en: '[ | ] Aug' },
                      ] as const
                    ).map((bk) => (
                      <button
                        key={bk.id}
                        type="button"
                        onClick={() => setScene((p) => ({ ...p, matrix: p.matrix ? { ...p.matrix, brackets: bk.id } : undefined }))}
                        className={`py-1.5 rounded-lg font-bold border ${
                          scene.matrix?.brackets === bk.id ? 'bg-indigo-700 text-white border-indigo-700' : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {isAr ? bk.ar : bk.en}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setScene((p) => ({
                          ...p,
                          matrix: p.matrix ? { ...p.matrix, rows: [['1', '0'], ['0', '1']] } : undefined,
                        }))
                      }
                      className="py-1 rounded border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100"
                    >
                      2 × 2
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setScene((p) => ({
                          ...p,
                          matrix: p.matrix
                            ? { ...p.matrix, rows: [['1', '2', '0'], ['0', '1', '4'], ['1', '0', '2']] }
                            : undefined,
                        }))
                      }
                      className="py-1 rounded border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100"
                    >
                      3 × 3
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setScene((p) => ({
                          ...p,
                          matrix: p.matrix
                            ? { ...p.matrix, brackets: 'augmented', rows: [['1', '1', '1', '6'], ['0', '2', '1', '7'], ['0', '0', '3', '9']] }
                            : undefined,
                        }))
                      }
                      className="py-1 rounded border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100"
                    >
                      3 × 4 [A|b]
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={scene.matrix.leftLabel || ''}
                      placeholder={isAr ? 'بادئة (مثل |أ| =)' : 'Prefix (e.g. det(A) =)'}
                      onChange={(e) => setScene((p) => ({ ...p, matrix: p.matrix ? { ...p.matrix, leftLabel: e.target.value } : undefined }))}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={scene.matrix.resultLabel || ''}
                      placeholder={isAr ? 'النتيجة (مثل ١٠)' : 'Result (e.g. 10)'}
                      onChange={(e) => setScene((p) => ({ ...p, matrix: p.matrix ? { ...p.matrix, resultLabel: e.target.value } : undefined }))}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1.5">
                    {scene.matrix.rows.map((row, rIdx) => (
                      <div key={rIdx} className="flex items-center gap-1.5">
                        {row.map((cell, cIdx) => (
                          <input
                            key={cIdx}
                            type="text"
                            value={cell}
                            onChange={(e) => {
                              const val = e.target.value;
                              setScene((p) => {
                                if (!p.matrix) return p;
                                const nextRows = p.matrix.rows.map((r, ri) =>
                                  ri === rIdx ? r.map((c, ci) => (ci === cIdx ? val : c)) : r
                                );
                                return { ...p, matrix: { ...p.matrix, rows: nextRows } };
                              });
                            }}
                            className="w-full px-2 py-1.5 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Point / Annotation Inspector */}
              {selectedPoint && (
                <div className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-bold">{isAr ? 'تعديل النقطة المحددة' : 'Selected Point'}</div>
                    <button
                      type="button"
                      onClick={() =>
                        setScene((p) => ({
                          ...p,
                          points: p.points.map((x) => (x.id === selectedPoint.id ? { ...x, hideLabel: !x.hideLabel } : x)),
                        }))
                      }
                      className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    >
                      {selectedPoint.hideLabel ? (isAr ? 'إظهار التسمية' : 'Show Label') : isAr ? 'إخفاء التسمية' : 'Hide Label'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={selectedPoint.label || ''}
                      placeholder={isAr ? 'الاسم' : 'Label'}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          points: p.points.map((x) => (x.id === selectedPoint.id ? { ...x, label: e.target.value, hideLabel: false } : x)),
                        }))
                      }
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="number"
                      step="0.25"
                      value={selectedPoint.x}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          points: p.points.map((x) => (x.id === selectedPoint.id ? { ...x, x: Number(e.target.value) || 0 } : x)),
                        }))
                      }
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="number"
                      step="0.25"
                      value={selectedPoint.y}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          points: p.points.map((x) => (x.id === selectedPoint.id ? { ...x, y: Number(e.target.value) || 0 } : x)),
                        }))
                      }
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              )}

              {selectedAnnotation && (
                <div className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-2 text-xs">
                  <div className="font-bold">{isAr ? 'تعديل الملصق النصي' : 'Selected Annotation'}</div>
                  <input
                    type="text"
                    value={selectedAnnotation.text}
                    onChange={(e) =>
                      setScene((p) => ({
                        ...p,
                        annotations: p.annotations.map((a) =>
                          a.id === selectedAnnotation.id ? { ...a, text: e.target.value } : a
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              )}
            </div>
          )}

          {/* DECK TAB 2: LIVE PURE ALGEBRA SOLVERS (6 SOLVERS) */}
          {deckTab === 'solver' && (
            <div className="space-y-4 max-h-[540px] overflow-y-auto pe-1 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'quadratic', ar: 'تربيعية ومركبة', en: 'Quadratic' },
                    { id: 'linear2x2', ar: 'نظام خطي (كرامر)', en: '2×2 System' },
                    { id: 'complex', ar: 'الأعداد المركبة', en: 'Complex / Polar' },
                    { id: 'matrix', ar: 'مصفوفات ومحددات', en: 'Matrices 2×2/3×3' },
                    { id: 'sequence', ar: 'المتتابعات', en: 'Sequences' },
                    { id: 'log_binomial', ar: 'اللوغاريتم وذات الحدين', en: 'Log & Binomial' },
                  ] as const
                ).map((sm) => (
                  <button
                    key={sm.id}
                    type="button"
                    onClick={() => setSolverMode(sm.id)}
                    className={`py-1.5 px-2 rounded-lg font-bold border ${
                      solverMode === sm.id ? 'bg-indigo-700 text-white border-indigo-700' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {isAr ? sm.ar : sm.en}
                  </button>
                ))}
              </div>

              {solverMode === 'quadratic' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-500">a ({sceneLang === 'en' ? 'x²' : 'س²'})</span>
                      <input type="number" step="0.5" value={qA} onChange={(e) => setQA(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">b ({sceneLang === 'en' ? 'x' : 'س'})</span>
                      <input type="number" step="0.5" value={qB} onChange={(e) => setQB(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">c</span>
                      <input type="number" step="0.5" value={qC} onChange={(e) => setQC(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 tabular-nums">
                    <div><strong>Δ:</strong> {formatAlgebraNumber(quadResult.discriminant, sceneMode, 2)} · {sceneLang === 'en' ? quadResult.natureEn : quadResult.natureAr}</div>
                    <div><strong>{isAr ? 'الرأس:' : 'Vertex:'}</strong> ({formatAlgebraNumber(quadResult.vertex.x, sceneMode, 2)}{sceneLang === 'en' ? ', ' : ' ، '}{formatAlgebraNumber(quadResult.vertex.y, sceneMode, 2)})</div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={handlePlotSolverQuadratic} className="py-2 px-3 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold">
                      {isAr ? 'رسم القطع والرأس والجذور' : 'Plot Parabola & Roots'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModelAnswerHtml(sceneLang === 'en' ? quadResult.modelAnswerHtmlEn : quadResult.modelAnswerHtmlAr);
                        notify(isAr ? 'تم إدراج التحليل في نموذج الإجابة.' : 'Inserted analysis into Model Answer.', 'success');
                      }}
                      className="py-2 px-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {isAr ? 'إدراج الحل لنموذج الإجابة' : 'Insert to Model Answer'}
                    </button>
                  </div>
                </div>
              )}

              {solverMode === 'linear2x2' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" value={sysA1} onChange={(e) => setSysA1(Number(e.target.value))} className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" placeholder="a₁" />
                    <input type="number" value={sysB1} onChange={(e) => setSysB1(Number(e.target.value))} className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" placeholder="b₁" />
                    <input type="number" value={sysC1} onChange={(e) => setSysC1(Number(e.target.value))} className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" placeholder="c₁" />
                    <input type="number" value={sysA2} onChange={(e) => setSysA2(Number(e.target.value))} className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" placeholder="a₂" />
                    <input type="number" value={sysB2} onChange={(e) => setSysB2(Number(e.target.value))} className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" placeholder="b₂" />
                    <input type="number" value={sysC2} onChange={(e) => setSysC2(Number(e.target.value))} className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" placeholder="c₂" />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 tabular-nums">
                    {linearResult.status === 'unique' && linearResult.x !== null && linearResult.y !== null ? (
                      <div>
                        <strong>{isAr ? 'نقطة الحل:' : 'Intersection:'}</strong> ({formatAlgebraNumber(linearResult.x, sceneMode, 2)}{sceneLang === 'en' ? ', ' : ' ، '}{formatAlgebraNumber(linearResult.y, sceneMode, 2)}) · Δ = {formatAlgebraNumber(linearResult.det, sceneMode, 2)}
                      </div>
                    ) : (
                      <div>{linearResult.status === 'coincident' ? (isAr ? 'مستقيمان متطابقان' : 'Coincident lines') : isAr ? 'مستقيمان متوازيان (∅)' : 'Parallel lines (∅)'}</div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={handlePlotSolverLinearSystem} className="py-2 px-3 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold">
                      {isAr ? 'رسم المستقيمين والتقاطع' : 'Plot System & Intersection'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModelAnswerHtml(sceneLang === 'en' ? linearResult.modelAnswerHtmlEn : linearResult.modelAnswerHtmlAr);
                        notify(isAr ? 'تم إدراج الحل بقاعدة كرامر.' : 'Inserted Cramer solution.', 'success');
                      }}
                      className="py-2 px-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {isAr ? 'إدراج الحل لنموذج الإجابة' : 'Insert to Model Answer'}
                    </button>
                  </div>
                </div>
              )}

              {solverMode === 'complex' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'الحقيقي (ح)' : 'Real (Re)'}</span>
                      <input type="number" step="0.5" value={cmpRe} onChange={(e) => setCmpRe(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'التخيلي (ت)' : 'Imag (Im)'}</span>
                      <input type="number" step="0.5" value={cmpIm} onChange={(e) => setCmpIm(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'الأس / الجذور (ن)' : 'Power / Roots (n)'}</span>
                      <input type="number" min={2} max={8} value={cmpPower} onChange={(e) => setCmpPower(Math.max(2, Math.min(8, Number(e.target.value) || 3)))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 tabular-nums">
                    <div><strong>{isAr ? 'المقياس |ع|:' : '|z|:'}</strong> {formatAlgebraNumber(complexResult.modulus, sceneMode, 3)} · <strong>θ:</strong> {formatAlgebraNumber(complexResult.angleDeg, sceneMode, 1)}°</div>
                    <div><strong>{isAr ? 'القطبية:' : 'Polar:'}</strong> {sceneLang === 'en' ? complexResult.polarStrEn : complexResult.polarStrAr}</div>
                    <div><strong>{isAr ? 'الأسية (أويلر):' : 'Euler:'}</strong> {sceneLang === 'en' ? complexResult.eulerStrEn : complexResult.eulerStrAr} · <strong>{sceneLang === 'en' ? 'z·z̄ =' : 'ع·ع̄ ='}</strong> {formatAlgebraNumber(complexResult.modulusSquared, sceneMode, 2)}</div>
                    <div><strong>{isAr ? `ديموافر ع^${formatAlgebraNumber(cmpPower, sceneMode)}:` : `z^${cmpPower}:`}</strong> {formatAlgebraNumber(complexResult.powerN.re, sceneMode, 2)} {complexResult.powerN.im >= 0 ? '+' : '−'} {formatAlgebraNumber(Math.abs(complexResult.powerN.im), sceneMode, 2)}{sceneLang === 'en' ? 'i' : 'ت'}</div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button type="button" onClick={() => handlePlotSolverComplex(false)} className="py-2 px-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold">
                      {isAr ? 'تمثيل على أرجاند' : 'Plot Argand'}
                    </button>
                    <button type="button" onClick={() => handlePlotSolverComplex(true)} className="py-2 px-2.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold">
                      {isAr ? 'مضلع الجذور' : 'n-th Roots'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModelAnswerHtml(sceneLang === 'en' ? complexResult.modelAnswerHtmlEn : complexResult.modelAnswerHtmlAr);
                        notify(isAr ? 'تم إدراج تحليل العدد المركب.' : 'Inserted complex analysis.', 'success');
                      }}
                      className="py-2 px-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {isAr ? 'إدراج الحل' : 'Insert Answer'}
                    </button>
                  </div>
                </div>
              )}

              {solverMode === 'matrix' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setMatDim(2)} className={`flex-1 py-1 rounded-lg font-bold border ${matDim === 2 ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-300 dark:border-slate-700'}`}>2 × 2</button>
                    <button type="button" onClick={() => setMatDim(3)} className={`flex-1 py-1 rounded-lg font-bold border ${matDim === 3 ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-300 dark:border-slate-700'}`}>3 × 3</button>
                    <select
                      value={matOp}
                      onChange={(e) => setMatOp(e.target.value as typeof matOp)}
                      className="flex-1 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    >
                      <option value="det">{isAr ? 'المحدد |أ|' : 'Determinant |A|'}</option>
                      <option value="inverse">{isAr ? 'المعكوس أ⁻¹' : 'Inverse A⁻¹'}</option>
                      <option value="transpose">{isAr ? 'المدور أᵀ' : 'Transpose Aᵀ'}</option>
                      <option value="scalar">{isAr ? 'ضرب في عدد ك × أ' : 'Scalar k × A'}</option>
                      <option value="add">{isAr ? 'جمع أ + ب' : 'Add A + B'}</option>
                      <option value="sub">{isAr ? 'طرح أ − ب' : 'Sub A - B'}</option>
                      <option value="mul">{isAr ? 'ضرب أ × ب' : 'Mul A × B'}</option>
                    </select>
                  </div>
                  {matOp === 'scalar' && (
                    <label className="flex items-center gap-2 bg-indigo-50/60 dark:bg-indigo-950/30 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800">
                      <span className="font-bold text-indigo-800 dark:text-indigo-200">{isAr ? 'قيمة الثابت (ك):' : 'Scalar k:'}</span>
                      <input
                        type="number"
                        step="0.5"
                        value={scalarK}
                        onChange={(e) => setScalarK(Number(e.target.value) || 0)}
                        className="w-24 px-2 py-1 text-center rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-950 font-bold tabular-nums"
                      />
                    </label>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-500">{isAr ? 'المصفوفة أ' : 'Matrix A'}</div>
                      {Array.from({ length: matDim }, (_, r) => (
                        <div key={r} className="flex gap-1">
                          {Array.from({ length: matDim }, (__, c) => (
                            <input
                              key={c}
                              type="number"
                              value={matA[r][c]}
                              onChange={(e) => {
                                const v = Number(e.target.value) || 0;
                                setMatA((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? v : cell)) : row)));
                              }}
                              className="w-full px-1.5 py-1 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                    {(matOp === 'add' || matOp === 'sub' || matOp === 'mul') && (
                      <div className="space-y-1">
                        <div className="font-bold text-slate-500">{isAr ? 'المصفوفة ب' : 'Matrix B'}</div>
                        {Array.from({ length: matDim }, (_, r) => (
                          <div key={r} className="flex gap-1">
                            {Array.from({ length: matDim }, (__, c) => (
                              <input
                                key={c}
                                type="number"
                                value={matB[r][c]}
                                onChange={(e) => {
                                  const v = Number(e.target.value) || 0;
                                  setMatB((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? v : cell)) : row)));
                                }}
                                className="w-full px-1.5 py-1 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 tabular-nums">
                    <strong>{isAr ? 'المحدد |أ|:' : 'det(A):'}</strong> {formatAlgebraNumber(matrixResult.detA, sceneMode, 2)} · <strong>{isAr ? 'الأثر:' : 'tr(A):'}</strong> {formatAlgebraNumber(matrixResult.traceA, sceneMode, 2)}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={handlePlotSolverMatrix} className="py-2 px-3 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold">
                      {isAr ? 'عرض المصفوفة والنتيجة' : 'Render Matrix & Result'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModelAnswerHtml(sceneLang === 'en' ? matrixResult.modelAnswerHtmlEn : matrixResult.modelAnswerHtmlAr);
                        notify(isAr ? 'تم إدراج تحليل المصفوفة.' : 'Inserted matrix analysis.', 'success');
                      }}
                      className="py-2 px-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {isAr ? 'إدراج الحل لنموذج الإجابة' : 'Insert to Model Answer'}
                    </button>
                  </div>
                </div>
              )}

              {solverMode === 'sequence' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSeqKind('arithmetic')}
                      className={`py-1.5 rounded-lg font-bold border ${seqKind === 'arithmetic' ? 'bg-indigo-700 text-white border-indigo-700' : 'border-slate-300 dark:border-slate-700'}`}
                    >
                      {isAr ? 'حسابية (د)' : 'Arithmetic (d)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeqKind('geometric')}
                      className={`py-1.5 rounded-lg font-bold border ${seqKind === 'geometric' ? 'bg-indigo-700 text-white border-indigo-700' : 'border-slate-300 dark:border-slate-700'}`}
                    >
                      {isAr ? 'هندسية (ر)' : 'Geometric (r)'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'الحد الأول (أ)' : 'First term a₁'}</span>
                      <input type="number" step="0.5" value={seqA1} onChange={(e) => setSeqA1(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{seqKind === 'arithmetic' ? (isAr ? 'الأساس (د)' : 'Diff (d)') : isAr ? 'الأساس (ر)' : 'Ratio (r)'}</span>
                      <input type="number" step="0.25" value={seqStep} onChange={(e) => setSeqStep(Number(e.target.value) || 0)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'الرتبة (ن)' : 'Term n'}</span>
                      <input type="number" min={1} max={30} value={seqN} onChange={(e) => setSeqN(Math.max(1, Number(e.target.value) || 1))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 tabular-nums">
                    <div><strong>{isAr ? `ح_${formatAlgebraNumber(seqN, sceneMode)}:` : `a_${seqN}:`}</strong> {formatAlgebraNumber(seqResult.nthTerm, sceneMode, 3)}</div>
                    <div><strong>{isAr ? `المجموع جـ_${formatAlgebraNumber(seqN, sceneMode)}:` : `Sum S_${seqN}:`}</strong> {formatAlgebraNumber(seqResult.sumN, sceneMode, 3)}</div>
                    {seqKind === 'geometric' && (
                      <div>
                        <strong>{isAr ? 'المجموع اللانهائي جـ_∞:' : 'Infinite Sum S_∞:'}</strong>{' '}
                        {seqResult.infiniteSum !== null
                          ? `${formatAlgebraNumber(seqResult.infiniteSum, sceneMode, 3)} (${isAr ? 'متقاربة |ر| < ١' : 'Convergent |r| < 1'})`
                          : isAr ? 'متباعدة (|ر| ≥ ١)' : 'Divergent (|r| ≥ 1)'}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={handlePlotSolverSequence} className="py-2 px-3 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold">
                      {isAr ? 'عرض جدول المتتابعة' : 'Render Sequence Table'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModelAnswerHtml(sceneLang === 'en' ? seqResult.modelAnswerHtmlEn : seqResult.modelAnswerHtmlAr);
                        notify(isAr ? 'تم إدراج حل المتتابعة.' : 'Inserted sequence solution.', 'success');
                      }}
                      className="py-2 px-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {isAr ? 'إدراج الحل لنموذج الإجابة' : 'Insert to Model Answer'}
                    </button>
                  </div>
                </div>
              )}

              {solverMode === 'log_binomial' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'الأساس (ب / b)' : 'Base (b)'}</span>
                      <input type="number" step="0.5" min={1.5} max={20} value={logBase} onChange={(e) => setLogBase(Math.max(1.5, Number(e.target.value) || 2))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'العدد (س / x)' : 'Value (x)'}</span>
                      <input type="number" step="0.5" min={0.25} value={logArg} onChange={(e) => setLogArg(Math.max(0.25, Number(e.target.value) || 8))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{isAr ? 'أس ذات الحدين (ن)' : 'Binomial n'}</span>
                      <input type="number" min={1} max={8} value={binomN} onChange={(e) => setBinomN(Math.max(1, Math.min(8, Number(e.target.value) || 4)))} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                    </label>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 tabular-nums">
                    <div>
                      <strong>{isAr ? 'اللوغاريتم للأساس ب:' : 'Base-b Log:'}</strong>{' '}
                      {isAr
                        ? `لو_${formatAlgebraNumber(logBase, sceneMode)}(${formatAlgebraNumber(logArg, sceneMode)}) = ${formatAlgebraNumber(logBinomResult.logResult, sceneMode, 3)}`
                        : `log_${logBase}(${logArg}) = ${logBinomResult.logResult}`}
                    </div>
                    <div>
                      <strong>{isAr ? 'اللوغاريتم الطبيعي (اللين):' : 'Natural ln & e^x:'}</strong>{' '}
                      {isAr
                        ? `لط(${formatAlgebraNumber(logArg, sceneMode)}) = ${formatAlgebraNumber(logBinomResult.naturalLogVal, sceneMode, 3)} · هـ^(${formatAlgebraNumber(Math.min(8, logArg), sceneMode)}) = ${formatAlgebraNumber(logBinomResult.naturalExpVal, sceneMode, 2)}`
                        : `ln(${logArg}) = ${logBinomResult.naturalLogVal} · e^${Math.min(8, logArg)} = ${logBinomResult.naturalExpVal}`}
                    </div>
                    <div>
                      <strong>{isAr ? 'صف باسكال:' : 'Pascal Row:'}</strong>{' '}
                      [{logBinomResult.binomialCoeffs.map((c) => formatAlgebraNumber(c, sceneMode)).join(sceneLang === 'en' ? ', ' : ' ، ')}]
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button type="button" onClick={handlePlotLogExp} className="py-2 px-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold">
                      {isAr ? 'رسم الأساس ب' : 'Plot Base b'}
                    </button>
                    <button type="button" onClick={handlePlotNaturalLogExp} className="py-2 px-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold">
                      {isAr ? 'رسم هـ^س و لط(س)' : 'Plot e^x & ln(x)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModelAnswerHtml(sceneLang === 'en' ? logBinomResult.modelAnswerHtmlEn : logBinomResult.modelAnswerHtmlAr);
                        notify(isAr ? 'تم إدراج حل اللوغاريتم وذات الحدين.' : 'Inserted log & binomial answer.', 'success');
                      }}
                      className="py-2 px-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold"
                    >
                      {isAr ? 'إدراج الحل' : 'Insert Answer'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* DECK TAB 3: SAVED SHAPES */}
          {deckTab === 'saved' && (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pe-1">
              {savedShapes.length > 0 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute top-2.5 start-2.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={savedSearch}
                    onChange={(e) => setSavedSearch(e.target.value)}
                    placeholder={isAr ? 'بحث في الرسومات المحفوظة...' : 'Search saved diagrams...'}
                    className="w-full ps-8 pe-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  {savedSearch && (
                    <button
                      type="button"
                      onClick={() => setSavedSearch('')}
                      className="absolute top-2 end-2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
              {savedShapes.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                  {isAr ? 'لا توجد رسومات جبرية محفوظة بعد. احفظ رسمك الحالي لتسهيل إعادة استخدامه.' : 'No saved algebra diagrams yet.'}
                </div>
              ) : (
                savedShapes
                  .filter((sh) => {
                    const q = savedSearch.trim().toLowerCase();
                    if (!q) return true;
                    return sh.title.toLowerCase().includes(q) || String(sh.domain || '').toLowerCase().includes(q);
                  })
                  .map((sh) => (
                  <div
                    key={sh.id}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-950"
                  >
                    <div className="w-24 h-16 rounded border border-slate-200 bg-white overflow-hidden shrink-0">
                      <AlgebraSvgRenderer scene={sh.scene} className="w-full h-full" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">{sh.title}</div>
                      <div className="text-[10px] text-slate-500">{sh.domain}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          commitScene(cloneAlgebraScene(sh.scene));
                          setDiagramTitle(sh.title);
                          setCurrentShapeId(sh.id);
                          notify(isAr ? 'تم فتح الرسم في الاستوديو.' : 'Loaded diagram.', 'info');
                        }}
                        className="px-2.5 py-1 rounded bg-indigo-700 text-white text-[11px] font-bold"
                      >
                        {isAr ? 'فتح' : 'Load'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/algebra-shapes/${sh.id}`, { method: 'DELETE' });
                          setSavedShapes((prev) => prev.filter((x) => x.id !== sh.id));
                          if (currentShapeId === sh.id) setCurrentShapeId(null);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        title={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full Question Authoring Composer */}
      <div className="surface-card rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {isAr ? 'تحرير وإدراج السؤال المرتبط بالرسم الجبري في الامتحان' : 'Author & Insert Algebra Question'}
            </h2>
            <p className="text-xs text-slate-500">
              {isAr ? 'سيتم تضمين الرسم بدقة A4 وبجودة عالية عند الطباعة والتصدير لـ PDF و Word.' : 'Renders in crisp vector A4 for PDF and high-res PNG for Word exports.'}
            </p>
          </div>
          <button
            type="button"
            disabled={insertingQuestion}
            onClick={() => void handleInsertQuestion()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {insertingQuestion
                ? '...'
                : initialEditQuestion
                ? isAr
                  ? 'حفظ التعديلات في السؤال'
                  : 'Save Question Updates'
                : isAr
                ? 'حفظ الرسم وإدراج السؤال الآن'
                : 'Save & Insert Question'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'عنوان الرسم في مكتبتك' : 'Diagram Title'}</span>
            <input
              type="text"
              value={diagramTitle}
              onChange={(e) => setDiagramTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'وجهة الإدراج' : 'Destination'}</span>
            <select
              value={targetDestination}
              onChange={(e) => setTargetDestination(e.target.value === 'bank' ? 'bank' : 'exam')}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {unlockedExams.length > 0 && <option value="exam">{isAr ? 'مجلد امتحان' : 'Exam Folder'}</option>}
              <option value="bank">{isAr ? 'بنك الأسئلة' : 'Question Bank'}</option>
            </select>
          </label>
          {targetDestination === 'exam' ? (
            <label className="space-y-1">
              <span className="font-semibold">{isAr ? 'الامتحان الهدف' : 'Target Exam'}</span>
              <select
                value={targetExamId}
                onChange={(e) => setTargetExamId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {unlockedExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {isAr ? 'بنك الأسئلة الهدف' : 'Target Bank'}
                  {requireBank ? ' *' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setQuickBankOpen((v) => !v)}
                  className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                >
                  {isAr ? '+ بنك جديد' : '+ New Bank'}
                </button>
              </div>
              <select
                value={targetBankId}
                onChange={(e) => setTargetBankId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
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
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {creatingBank ? '...' : isAr ? 'إنشاء' : 'Create'}
                  </button>
                </div>
              )}
            </div>
          )}
          {targetDestination === 'exam' && activeExamObj && activeExamObj.sections.length > 0 ? (
            <label className="space-y-1">
              <span className="font-semibold">{isAr ? 'القسم' : 'Section'}</span>
              <select
                value={targetSectionId}
                onChange={(e) => setTargetSectionId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {activeExamObj.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="space-y-1">
              <span className="font-semibold">{isAr ? 'الدرجة' : 'Marks'}</span>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
              />
            </label>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'نوع السؤال' : 'Question Type'}</span>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as QuestionType)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="mathematics">{isAr ? 'مسألة رياضية / جبر' : 'Mathematics Problem'}</option>
              <option value="mcq_single">{isAr ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
              <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ with Justification'}</option>
              <option value="mcq_multi">{isAr ? 'اختيار من متعدد (أكثر من إجابة)' : 'Multiple Choice (Multi)'}</option>
              <option value="true_false">{isAr ? 'صح وخطأ' : 'True / False'}</option>
              <option value="fill_blank">{isAr ? 'أكمل الفراغ' : 'Fill in Blank'}</option>
              <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Answer'}</option>
              <option value="diagram_label">{isAr ? 'قراءة من الرسم' : 'Graph Analysis'}</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'الدرجة' : 'Marks'}</span>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'الصعوبة' : 'Difficulty'}</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
              <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
              <option value="hard">{isAr ? 'صعب' : 'Hard'}</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? 'موضع الرسم بالورقة' : 'Paper Placement'}</span>
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value as GeometryPlacement)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="below">{isAr ? 'أسفل السؤال' : 'Below Stem'}</option>
              <option value="center">{isAr ? 'توسيط' : 'Centered'}</option>
              <option value="right">{isAr ? 'يمين النص' : 'Right of Stem'}</option>
              <option value="left">{isAr ? 'يسار النص' : 'Left of Stem'}</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">{isAr ? `حجم الرسم (${scalePct}%)` : `Scale (${scalePct}%)`}</span>
            <input
              type="range"
              min={25}
              max={100}
              step={5}
              value={scalePct}
              onChange={(e) => setScalePct(Number(e.target.value))}
              className="w-full mt-2 accent-indigo-700"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isAr ? 'رأس السؤال' : 'Question Stem'}
              </label>
              <div
                className="inline-flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[10px] font-bold"
                title={isAr ? 'اتجاه كتابة هذا السؤال (يمكن تغييره لهذا السؤال فقط)' : 'Per-question writing direction override'}
              >
                <button
                  type="button"
                  onClick={() => setLangOverride('ar')}
                  className={`px-2 py-0.5 rounded whitespace-nowrap ${
                    algLang === 'ar'
                      ? 'bg-slate-900 dark:bg-indigo-700 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'عربي RTL' : 'AR RTL'}
                </button>
                <button
                  type="button"
                  onClick={() => setLangOverride('en')}
                  className={`px-2 py-0.5 rounded whitespace-nowrap ${
                    algLang === 'en'
                      ? 'bg-indigo-700 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  EN LTR
                </button>
              </div>
            </div>
            <RichTextEditor value={stemHtml} onChange={setStemHtml} dir={algDir} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isAr ? 'نموذج الإجابة الإلزامي (يظهر في كتيب الإجابة)' : 'Mandatory Model Answer'}
            </label>
            <RichTextEditor value={modelAnswerHtml} onChange={setModelAnswerHtml} dir={algDir} />
          </div>
        </div>

        {!['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(questionType) && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
              {questionType === 'mcq_justify'
                ? isAr
                  ? 'توزيع الدرجات (الاختيار + التعليل) — اختياري'
                  : 'Score Split (Choice + Justification) — Optional'
                : isAr
                ? 'معيار توزيع الدرجات (اختياري — Rubric)'
                : 'Scoring Rubric (Optional)'}
            </label>
            <RichTextEditor
              compact
              dir={algDir}
              value={rubricHtml}
              onChange={setRubricHtml}
              placeholder={
                questionType === 'mcq_justify'
                  ? algLang === 'ar'
                    ? 'مثال: درجة للاختيار الصحيح + درجتان للتفسير الرياضي...'
                    : 'e.g., 1pt correct choice + 2pt justification...'
                  : algLang === 'ar'
                  ? 'مثال: درجة للقانون + درجة للتعويض + درجة للناتج...'
                  : 'Score breakdown...'
              }
              minHeightClass="min-h-[54px]"
            />
          </div>
        )}

        {(questionType === 'mcq_single' || questionType === 'mcq_multi' || questionType === 'mcq_justify') && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-bold">
              {questionType === 'mcq_justify'
                ? isAr
                  ? 'الاختيارات (حدّد الإجابة الصحيحة — ويُطبع سطر تعليل للطالب)'
                  : 'Multiple Choice Options (with Justification Line)'
                : isAr
                ? 'الاختيارات (حدّد الإجابة الصحيحة يدوياً)'
                : 'Multiple Choice Options (select correct choice)'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {options.map((opt, oIdx) => (
                <div key={opt.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  <input
                    type={questionType === 'mcq_multi' ? 'checkbox' : 'radio'}
                    name="alg_mcq_correct"
                    checked={opt.isCorrect}
                    onChange={(e) => {
                      const nextOpts = options.map((x, i) =>
                        questionType === 'mcq_multi'
                          ? i === oIdx
                            ? { ...x, isCorrect: e.target.checked }
                            : x
                          : { ...x, isCorrect: i === oIdx }
                      );
                      setOptions(nextOpts);
                      syncMcqModelAnswer(nextOpts, questionType);
                    }}
                  />
                  <input
                    type="text"
                    dir={algDir}
                    value={stripAlgHtmlPlain(opt.textHtml)}
                    onChange={(e) => {
                      const val = e.target.value;
                      const nextOpts = options.map((x, i) =>
                        i === oIdx ? { ...x, textHtml: `<p>${val}</p>` } : x
                      );
                      setOptions(nextOpts);
                      if (opt.isCorrect) syncMcqModelAnswer(nextOpts, questionType);
                    }}
                    placeholder={algLang === 'ar' ? `الاختيار ${oIdx + 1}` : `Option ${oIdx + 1}`}
                    className="flex-1 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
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
                    !lockOptionOrder ? 'bg-indigo-700 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Shuffle className="w-3 h-3" />
                  <span>{isAr ? 'نعم — عشوائي' : 'Yes — Shuffle'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Double-Click On-Canvas Quick-Edit Modal */}
      {quickEditTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setQuickEditTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                {quickEditTarget.kind === 'point'
                  ? isAr ? 'تعديل النقطة مباشرة' : 'Quick-Edit Point'
                  : quickEditTarget.kind === 'segment'
                  ? isAr ? 'تعديل القطعة / المتجه' : 'Quick-Edit Segment'
                  : quickEditTarget.kind === 'annotation'
                  ? isAr ? 'تعديل الملصق النصي' : 'Quick-Edit Annotation'
                  : quickEditTarget.kind === 'matrixCell'
                  ? isAr ? 'تعديل عنصر المصفوفة' : 'Quick-Edit Matrix Cell'
                  : quickEditTarget.kind === 'tableRow'
                  ? isAr ? 'تعديل صف الجدول' : 'Quick-Edit Table Row'
                  : isAr ? 'تعديل الدالة المرسومة' : 'Quick-Edit Curve'}
              </h3>
              <button
                type="button"
                onClick={() => setQuickEditTarget(null)}
                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 font-bold"
              >
                ×
              </button>
            </div>

            {quickEditTarget.kind === 'point' && (() => {
              const pt = scene.points.find((p) => p.id === quickEditTarget.id);
              if (!pt) return null;
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'الاسم' : 'Label'}</span>
                      <input
                        type="text"
                        value={pt.label || ''}
                        onChange={(e) => setScene((p) => ({ ...p, points: p.points.map((x) => (x.id === pt.id ? { ...x, label: e.target.value } : x)) }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{sceneLang === 'en' ? 'x' : 'س'}</span>
                      <input
                        type="number"
                        step="0.25"
                        value={pt.x}
                        onChange={(e) => setScene((p) => ({ ...p, points: p.points.map((x) => (x.id === pt.id ? { ...x, x: Number(e.target.value) || 0 } : x)) }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{sceneLang === 'en' ? 'y' : 'ص'}</span>
                      <input
                        type="number"
                        step="0.25"
                        value={pt.y}
                        onChange={(e) => setScene((p) => ({ ...p, points: p.points.map((x) => (x.id === pt.id ? { ...x, y: Number(e.target.value) || 0 } : x)) }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(pt.showCoords)}
                        onChange={(e) => setScene((p) => ({ ...p, points: p.points.map((x) => (x.id === pt.id ? { ...x, showCoords: e.target.checked } : x)) }))}
                      />
                      <span>{isAr ? 'إظهار الإحداثيات' : 'Show Coordinates'}</span>
                    </label>
                    <select
                      value={pt.kind || 'solid'}
                      onChange={(e) => setScene((p) => ({ ...p, points: p.points.map((x) => (x.id === pt.id ? { ...x, kind: e.target.value as 'solid' | 'open' | 'vertex' | 'root' } : x)) }))}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="solid">{isAr ? 'مغلقة' : 'Solid'}</option>
                      <option value="open">{isAr ? 'فجوة مفتوحة' : 'Open Hole'}</option>
                      <option value="vertex">{isAr ? 'رأس منحنى' : 'Vertex'}</option>
                      <option value="root">{isAr ? 'جذر / صفر' : 'Root'}</option>
                    </select>
                  </div>
                </div>
              );
            })()}

            {quickEditTarget.kind === 'segment' && (() => {
              const seg = scene.segments.find((s) => s.id === quickEditTarget.id);
              if (!seg) return null;
              return (
                <div className="space-y-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-500">{isAr ? 'التسمية' : 'Label'}</span>
                    <input
                      type="text"
                      value={seg.label || ''}
                      onChange={(e) => setScene((p) => ({ ...p, segments: p.segments.map((x) => (x.id === seg.id ? { ...x, label: e.target.value } : x)) }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                  <select
                    value={seg.style}
                    onChange={(e) => setScene((p) => ({ ...p, segments: p.segments.map((x) => (x.id === seg.id ? { ...x, style: e.target.value as typeof seg.style } : x)) }))}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="solid">{isAr ? 'خط متصل' : 'Solid'}</option>
                    <option value="dashed">{isAr ? 'متقطع' : 'Dashed'}</option>
                    <option value="vector">{isAr ? 'متجه بسهم' : 'Vector'}</option>
                    <option value="asymptote">{isAr ? 'خط تقارب' : 'Asymptote'}</option>
                  </select>
                </div>
              );
            })()}

            {quickEditTarget.kind === 'annotation' && (() => {
              const an = scene.annotations.find((a) => a.id === quickEditTarget.id);
              if (!an) return null;
              return (
                <div className="space-y-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-500">{isAr ? 'النص' : 'Text'}</span>
                    <input
                      type="text"
                      value={an.text}
                      onChange={(e) => setScene((p) => ({ ...p, annotations: p.annotations.map((x) => (x.id === an.id ? { ...x, text: e.target.value } : x)) }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'الحجم' : 'Font Size'}</span>
                      <input
                        type="number"
                        min={9}
                        max={22}
                        value={an.fontSize || 12}
                        onChange={(e) => setScene((p) => ({ ...p, annotations: p.annotations.map((x) => (x.id === an.id ? { ...x, fontSize: Number(e.target.value) || 12 } : x)) }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-500">{isAr ? 'الإطار' : 'Box'}</span>
                      <select
                        value={an.boxStyle || 'solid'}
                        onChange={(e) => setScene((p) => ({ ...p, annotations: p.annotations.map((x) => (x.id === an.id ? { ...x, boxStyle: e.target.value as 'none' | 'solid' | 'dashed' } : x)) }))}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="solid">{isAr ? 'إطار متصل' : 'Solid Box'}</option>
                        <option value="dashed">{isAr ? 'إطار متقطع' : 'Dashed Box'}</option>
                        <option value="none">{isAr ? 'بدون إطار' : 'No Box'}</option>
                      </select>
                    </label>
                  </div>
                </div>
              );
            })()}

            {quickEditTarget.kind === 'matrixCell' && scene.matrix && (() => {
              const targetRows = quickEditTarget.matrixKey === 'm2' ? scene.matrix.secondRows : scene.matrix.rows;
              const curVal = targetRows?.[quickEditTarget.row]?.[quickEditTarget.col] ?? '';
              return (
                <label className="space-y-1 block">
                  <span className="font-semibold text-slate-500">
                    {isAr
                      ? `الصف ${quickEditTarget.row + 1} · العمود ${quickEditTarget.col + 1}`
                      : `Row ${quickEditTarget.row + 1} · Col ${quickEditTarget.col + 1}`}
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={curVal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScene((p) => {
                        if (!p.matrix) return p;
                        if (quickEditTarget.matrixKey === 'm2' && p.matrix.secondRows) {
                          return {
                            ...p,
                            matrix: {
                              ...p.matrix,
                              secondRows: p.matrix.secondRows.map((r, ri) =>
                                ri === quickEditTarget.row ? r.map((c, ci) => (ci === quickEditTarget.col ? val : c)) : r
                              ),
                            },
                          };
                        }
                        return {
                          ...p,
                          matrix: {
                            ...p.matrix,
                            rows: p.matrix.rows.map((r, ri) =>
                              ri === quickEditTarget.row ? r.map((c, ci) => (ci === quickEditTarget.col ? val : c)) : r
                            ),
                          },
                        };
                      });
                    }}
                    className="w-full px-3 py-2 text-center font-bold text-sm rounded border border-indigo-400 bg-white dark:bg-slate-950"
                  />
                </label>
              );
            })()}

            {quickEditTarget.kind === 'tableRow' && scene.functionTable && (() => {
              const rw = scene.functionTable.rows[quickEditTarget.rowIndex];
              if (!rw) return null;
              return (
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-500">{scene.functionTable.inputHeader}</span>
                    <input
                      type="text"
                      value={rw.input}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable
                            ? {
                                ...p.functionTable,
                                rows: p.functionTable.rows.map((r, ri) =>
                                  ri === quickEditTarget.rowIndex ? { ...r, input: e.target.value } : r
                                ),
                              }
                            : undefined,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-500">{scene.functionTable.outputHeader}</span>
                    <input
                      type="text"
                      value={rw.output}
                      onChange={(e) =>
                        setScene((p) => ({
                          ...p,
                          functionTable: p.functionTable
                            ? {
                                ...p.functionTable,
                                rows: p.functionTable.rows.map((r, ri) =>
                                  ri === quickEditTarget.rowIndex ? { ...r, output: e.target.value } : r
                                ),
                              }
                            : undefined,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                </div>
              );
            })()}

            {quickEditTarget.kind === 'curve' && (() => {
              const cv = scene.functions.find((f) => f.id === quickEditTarget.id);
              if (!cv) return null;
              return (
                <div className="space-y-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-500">{isAr ? 'قاعدة الدالة' : 'Expression'}</span>
                    <input
                      type="text"
                      dir={sceneLang === 'en' ? 'ltr' : 'rtl'}
                      value={cv.expression}
                      onChange={(e) => setScene((p) => ({ ...p, functions: p.functions.map((f) => (f.id === cv.id ? { ...f, expression: e.target.value } : f)) }))}
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-500">{isAr ? 'التسمية على الرسم' : 'Legend Label'}</span>
                    <input
                      type="text"
                      dir={sceneLang === 'en' ? 'ltr' : 'rtl'}
                      value={cv.label || ''}
                      onChange={(e) => setScene((p) => ({ ...p, functions: p.functions.map((f) => (f.id === cv.id ? { ...f, label: e.target.value } : f)) }))}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                </div>
              );
            })()}

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setQuickEditTarget(null)}
                className="px-4 py-1.5 rounded-lg bg-indigo-700 text-white font-bold"
              >
                {isAr ? 'تم' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
