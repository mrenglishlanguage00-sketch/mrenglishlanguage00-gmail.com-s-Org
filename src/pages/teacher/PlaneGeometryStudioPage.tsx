import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  Grid,
  HelpCircle,
  Layers,
  Lock,
  Maximize2,
  MousePointer2,
  PaintBucket,
  Palette,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  Shuffle,
  Slash,
  Sparkles,
  Spline,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Search,
  X,
} from 'lucide-react';
import { GeometrySvgRenderer } from '../../components/GeometrySvgRenderer';
import { RichTextEditor } from '../../components/RichTextEditor';
import { useApp } from '../../context/AppContext';
import {
  GEOMETRY_PRESETS,
  VERTEX_LETTER_SETS,
  addAngleBisector,
  addCircleConstruction,
  addCircleSegmentIntersections,
  addIntersectionOfSegments,
  addMidpointOnSegment,
  addParallelSegmentThroughPoint,
  addPerpendicularBisector,
  analyzeGeometryScene,
  addTangentsFromExternalPoint,
  addTriangleAltitudesOrthocenter,
  addTriangleCentroidMedians,
  addTriangleCircumcircle,
  addTriangleIncircle,
  computeAngleDegrees,
  computeScaledLength,
  constructCircleWithRadius,
  constructPolarRay,
  constructRectangleExact,
  constructRegularPolygon,
  constructTriangleSAS,
  constructTriangleSSS,
  dropPerpendicularToSegment,
  findSceneIntersections,
  fitAndCenterScene,
  flipSceneHorizontal,
  flipSceneVertical,
  formatAngleDisplayText,
  formatGeometryText,
  getNextVertexLabel,
  localizeGeometryScene,
  relabelSceneVerticesSequential,
  renderGeometrySceneToPngDataUrl,
  resizeSegmentToExactLength,
  rotateScene90Deg,
  rotateSceneByAngle,
  setAngleExactDegrees,
  setCircleRadiusInUnits,
  stampQuickShape,
  type QuickStampKind,
} from '../../lib/geometryEngine';
import { buildDefaultPlaneGeometrySettings } from '../../lib/templatePresets';
import type {
  DifficultyLevel,
  ExamFolder,
  GeometryAngle,
  GeometryCircle,
  GeometryNumeralMode,
  GeometryPlacement,
  GeometryPoint,
  GeometryScene,
  GeometrySegment,
  GeometryTextLabel,
  PlaneGeometryLibrarySettings,
  PlaneGeometryShapeRecord,
  Question,
  QuestionBank,
  QuestionOption,
  QuestionType,
  SubQuestion,
} from '../../types/exam';

type StudioTab = 'studio' | 'bank' | 'guide';
type CadTool =
  | 'select'
  | 'add_point'
  | 'add_segment'
  | 'add_polyline'
  | 'add_circle'
  | 'add_angle'
  | 'add_fill'
  | 'add_label';

function cloneScene(scene: GeometryScene): GeometryScene {
  return JSON.parse(JSON.stringify(scene)) as GeometryScene;
}

function makeUid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function stripSimpleHtml(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function plainToHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return `<p>${trimmed.replace(/\n/g, '<br/>')}</p>`;
}

function ensureRichHtml(val: string): string {
  const s = (val || '').trim();
  if (!s) return '';
  if (/<[a-z][\s\S]*>/i.test(s)) return s;
  return plainToHtml(s);
}

export function PlaneGeometryStudioPage({
  exams,
  banks = [],
  initialEditQuestion,
  initialShapeId,
  defaultExamId,
  defaultBankId,
  onQuestionInserted,
  onBankCreated,
  onBack,
}: {
  exams: ExamFolder[];
  banks?: QuestionBank[];
  initialEditQuestion?: Question | null;
  initialShapeId?: string | null;
  defaultExamId?: string;
  defaultBankId?: string;
  onQuestionInserted: (question: Question, targetExamId?: string) => void;
  onBankCreated?: (bank: QuestionBank) => void;
  onBack: () => void;
}) {
  const { user, language, apiFetch, notify } = useApp();
  const isRtl = language === 'ar';
  const requireBank = user?.preferences?.requireBankSelection !== false;
  const autoSyncMcqAnswer = user?.preferences?.autoSyncMcqModelAnswer !== false;

  const defaultAuthoringLang: 'ar' | 'en' =
    user?.preferences?.defaultExamLanguage || user?.preferredLanguage || language;

  const libDefaults: PlaneGeometryLibrarySettings = useMemo(() => {
    const saved = user?.preferences?.librarySettings?.plane_geometry;
    return saved || buildDefaultPlaneGeometrySettings(defaultAuthoringLang);
  }, [user?.preferences?.librarySettings?.plane_geometry, defaultAuthoringLang]);

  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [gradeFilter, setGradeFilter] = useState<'all' | 'primary' | 'preparatory' | 'secondary'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [presetSearch, setPresetSearch] = useState<string>('');
  const [stampSearch, setStampSearch] = useState<string>('');
  const [numeralMode, setNumeralMode] = useState<GeometryNumeralMode>(libDefaults.defaultNumeralMode);
  const [letterSet, setLetterSet] = useState<PlaneGeometryLibrarySettings['defaultVertexLabelSet']>(
    libDefaults.defaultVertexLabelSet
  );
  const [snapToGrid, setSnapToGrid] = useState<boolean>(libDefaults.defaultSnapToGrid);
  const [cadTool, setCadTool] = useState<CadTool>('select');

  const [scene, setScene] = useState<GeometryScene>(() => {
    const initial = cloneScene(GEOMETRY_PRESETS[0].build(libDefaults.defaultNumeralMode));
    initial.unitLabel = libDefaults.defaultUnitLabel;
    initial.scaleUnitPerPx = 1 / Math.max(10, libDefaults.defaultScalePxPerUnit || 25);
    initial.vertexStyle = libDefaults.defaultVertexStyle || 'normal';
    if (libDefaults.defaultShowGrid) initial.showGrid = true;
    return initial;
  });

  // Undo / Redo History Stacks & Selection state
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [selectedAngleId, setSelectedAngleId] = useState<string | null>(null);
  const [selectedLabelId, setSelectedLabelId] = useState<string | null>(null);
  const [showAllGivensEditor, setShowAllGivensEditor] = useState<boolean>(true);
  const [showPresetsDrawer, setShowPresetsDrawer] = useState<boolean>(false);
  const [showQuickInsertBar, setShowQuickInsertBar] = useState<boolean>(false);
  const [quickEditTarget, setQuickEditTarget] = useState<{
    kind: 'point' | 'segment' | 'angle' | 'circle' | 'label';
    id: string;
    text: string;
    numericVal?: string;
  } | null>(null);
  const [quickPointX, setQuickPointX] = useState<string>('240');
  const [quickPointY, setQuickPointY] = useState<string>('150');
  const [pastScenes, setPastScenes] = useState<GeometryScene[]>([]);
  const [futureScenes, setFutureScenes] = useState<GeometryScene[]>([]);
  const dragSnapshotRef = useRef<GeometryScene | null>(null);

  const commitSceneChange = useCallback((updater: (prev: GeometryScene) => GeometryScene) => {
    setScene((prev) => {
      const next = updater(prev);
      setPastScenes((p) => [...p.slice(-29), cloneScene(prev)]);
      setFutureScenes([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPastScenes((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setScene((current) => {
        setFutureScenes((f) => [cloneScene(current), ...f.slice(0, 29)]);
        return cloneScene(previous);
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFutureScenes((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setScene((current) => {
        setPastScenes((p) => [...p.slice(-29), cloneScene(current)]);
        return cloneScene(next);
      });
      return future.slice(1);
    });
  }, []);

  const handleDeleteSelected = useCallback(() => {
    if (selectedLabelId) {
      commitSceneChange((prev) => ({
        ...prev,
        labels: prev.labels.filter((l) => l.id !== selectedLabelId),
      }));
      setSelectedLabelId(null);
    } else if (selectedAngleId) {
      commitSceneChange((prev) => ({
        ...prev,
        angles: prev.angles.filter((a) => a.id !== selectedAngleId),
      }));
      setSelectedAngleId(null);
    } else if (selectedCircleId) {
      commitSceneChange((prev) => ({
        ...prev,
        circles: prev.circles.filter((c) => c.id !== selectedCircleId),
      }));
      setSelectedCircleId(null);
    } else if (selectedSegmentId) {
      commitSceneChange((prev) => ({
        ...prev,
        segments: prev.segments.filter((s) => s.id !== selectedSegmentId),
      }));
      setSelectedSegmentId(null);
    } else if (selectedPointId) {
      commitSceneChange((prev) => ({
        ...prev,
        points: prev.points.filter((p) => p.id !== selectedPointId),
        segments: prev.segments.filter((s) => s.fromId !== selectedPointId && s.toId !== selectedPointId),
        circles: prev.circles.filter((c) => c.centerId !== selectedPointId),
        angles: prev.angles.filter(
          (a) => a.aId !== selectedPointId && a.vertexId !== selectedPointId && a.cId !== selectedPointId
        ),
        fills: (prev.fills || []).filter((f) => !f.pointIds.includes(selectedPointId)),
      }));
      setSelectedPointId(null);
    }
  }, [selectedLabelId, selectedAngleId, selectedCircleId, selectedSegmentId, selectedPointId, commitSceneChange]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedLabelId) {
      const lbl = scene.labels.find((l) => l.id === selectedLabelId);
      if (!lbl) return;
      const newId = makeUid('lbl');
      commitSceneChange((prev) => ({
        ...prev,
        labels: [
          ...prev.labels,
          {
            ...lbl,
            id: newId,
            x: Math.min(prev.width - 20, lbl.x + 18),
            y: Math.min(prev.height - 16, lbl.y + 18),
          },
        ],
      }));
      setSelectedLabelId(newId);
    } else if (selectedPointId) {
      const pt = scene.points.find((p) => p.id === selectedPointId);
      if (!pt) return;
      const newId = makeUid('pt');
      const nextLbl = getNextVertexLabel(scene.points, letterSet);
      commitSceneChange((prev) => ({
        ...prev,
        points: [
          ...prev.points,
          {
            ...pt,
            id: newId,
            label: nextLbl,
            x: Math.min(prev.width - 18, pt.x + 24),
            y: Math.min(prev.height - 18, pt.y + 18),
          },
        ],
      }));
      setSelectedPointId(newId);
    }
  }, [selectedLabelId, selectedPointId, scene.labels, scene.points, letterSet, commitSceneChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setPendingPointIds([]);
        setQuickEditTarget(null);
        setCadTool('select');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (selectedLabelId || selectedPointId) {
          e.preventDefault();
          handleDuplicateSelected();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedLabelId || selectedAngleId || selectedCircleId || selectedSegmentId || selectedPointId) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (
        (selectedPointId || selectedLabelId) &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown')
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 2;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (selectedPointId) {
          commitSceneChange((prev) => ({
            ...prev,
            points: prev.points.map((p) =>
              p.id === selectedPointId
                ? {
                    ...p,
                    x: Math.max(16, Math.min(prev.width - 16, p.x + dx)),
                    y: Math.max(16, Math.min(prev.height - 16, p.y + dy)),
                  }
                : p
            ),
          }));
        } else if (selectedLabelId) {
          commitSceneChange((prev) => ({
            ...prev,
            labels: prev.labels.map((l) =>
              l.id === selectedLabelId
                ? {
                    ...l,
                    x: Math.max(18, Math.min(prev.width - 18, l.x + dx)),
                    y: Math.max(16, Math.min(prev.height - 16, l.y + dy)),
                  }
                : l
            ),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteSelected,
    handleDuplicateSelected,
    commitSceneChange,
    selectedLabelId,
    selectedAngleId,
    selectedCircleId,
    selectedSegmentId,
    selectedPointId,
  ]);

  const [shapeTitle, setShapeTitle] = useState<string>(GEOMETRY_PRESETS[0].titleAr);
  const [shapeGradeBand, setShapeGradeBand] = useState<'primary' | 'preparatory' | 'secondary' | 'general'>('preparatory');
  const [editingShapeId, setEditingShapeId] = useState<string | null>(null);

  // CAD interaction state — start with null selection so diagrams open clean with uniform ink
  const svgRef = useRef<SVGSVGElement | null>(null);
  const shiftHeldRef = useRef<boolean>(false);
  const [draggingPointId, setDraggingPointId] = useState<string | null>(null);
  const [draggingCircleId, setDraggingCircleId] = useState<string | null>(null);
  const [draggingLabelId, setDraggingLabelId] = useState<string | null>(null);
  const [draggingTextOffset, setDraggingTextOffset] = useState<{
    kind: 'pointLabel' | 'segmentLabel' | 'angleLabel' | 'circleLabel';
    id: string;
    startSvgX: number;
    startSvgY: number;
    origDx: number;
    origDy: number;
  } | null>(null);
  const dragDrawRef = useRef<{
    tool: 'add_segment' | 'add_circle';
    startPtId: string;
    startX: number;
    startY: number;
  } | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const [snap15Deg, setSnap15Deg] = useState<boolean>(false);
  const [snapStep, setSnapStep] = useState<10 | 20 | 25>(10);
  const [activeDrawColor, setActiveDrawColor] = useState<string>(libDefaults.defaultStrokeColor || '#0f172a');
  const [activeDrawStyle, setActiveDrawStyle] = useState<'solid' | 'dashed'>('solid');
  const [stampCompose, setStampCompose] = useState<boolean>(false);
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    x?: number;
    y?: number;
    midpointHighlight?: { x: number; y: number };
    intersectionSnap?: { x: number; y: number };
  } | null>(null);
  const [pendingPointIds, setPendingPointIds] = useState<string[]>([]);
  const [customLabelInput, setCustomLabelInput] = useState<string>('محيط = ٢ ط نق');
  const [labelModal, setLabelModal] = useState<{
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
  } | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'points' | 'segments' | 'circles' | 'angles' | 'labels'>('segments');

  // Parametric CAD Builder Drawer State
  const [showBuilderDrawer, setShowBuilderDrawer] = useState<boolean>(false);
  const [builderMode, setBuilderMode] = useState<'sss' | 'sas' | 'rect' | 'poly' | 'cir' | 'polar'>('sss');
  const [composeOnCanvas, setComposeOnCanvas] = useState<boolean>(false);
  const [sssA, setSssA] = useState<number>(8);
  const [sssB, setSssB] = useState<number>(6);
  const [sssC, setSssC] = useState<number>(10);
  const [sasSide1, setSasSide1] = useState<number>(8);
  const [sasDeg, setSasDeg] = useState<number>(60);
  const [sasSide2, setSasSide2] = useState<number>(6);
  const [rectW, setRectW] = useState<number>(10);
  const [rectH, setRectH] = useState<number>(5);
  const [polySides, setPolySides] = useState<number>(6);
  const [polyRadius, setPolyRadius] = useState<number>(4);
  const [cirRadius, setCirRadius] = useState<number>(4);
  const [polarLen, setPolarLen] = useState<number>(5);
  const [polarDeg, setPolarDeg] = useState<number>(45);
  const [customRotateDeg, setCustomRotateDeg] = useState<number>(30);

  // Exact metric numeric controls for selected elements
  const [segLengthInput, setSegLengthInput] = useState<string>('6');
  const [segAnchor, setSegAnchor] = useState<'from' | 'to' | 'center'>('from');
  const [angleDegInput, setAngleDegInput] = useState<string>('90');
  const [angleMoveArm, setAngleMoveArm] = useState<'c' | 'a'>('c');
  const [circleRadiusUnitsInput, setCircleRadiusUnitsInput] = useState<string>('4');
  const [perpTargetSegId, setPerpTargetSegId] = useState<string>('');
  const [parallelRefSegId, setParallelRefSegId] = useState<string>('');
  const [parallelLenInput, setParallelLenInput] = useState<number>(6);
  const [intersectTargetSegId, setIntersectTargetSegId] = useState<string>('');
  const [tangentExternalPtId, setTangentExternalPtId] = useState<string>('');

  // Saved personal shapes bank
  const [savedShapes, setSavedShapes] = useState<PlaneGeometryShapeRecord[]>([]);
  const [shapesLoading, setShapesLoading] = useState<boolean>(false);
  const [bankSearch, setBankSearch] = useState<string>('');

  // Question Authoring State (Atomic Binding)
  const [localBanks, setLocalBanks] = useState<QuestionBank[]>(banks);
  useEffect(() => {
    setLocalBanks(banks);
  }, [banks]);
  const [quickBankOpen, setQuickBankOpen] = useState(false);
  const [quickBankTitle, setQuickBankTitle] = useState('');
  const [creatingBank, setCreatingBank] = useState(false);

  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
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
  const [targetSectionId, setTargetSectionId] = useState<string>('');
  const [qType, setQType] = useState<QuestionType>(libDefaults.defaultQuestionType || 'mathematics');
  const [qMarks, setQMarks] = useState<number>(4);
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('medium');
  const [stemHtml, setStemHtml] = useState<string>(
    language === 'en'
      ? '<p>In the opposite figure: Find the unknown value showing full geometric proof steps.</p>'
      : '<p>في الشكل المقابل: أوجد قيمة المجهول موضحاً خطوات الحل الهندسي كاملة.</p>'
  );
  const [modelAnswerHtml, setModelAnswerHtml] = useState<string>(
    language === 'en'
      ? '<p>By applying the appropriate geometric theorem using the given diagram measurements.</p>'
      : '<p>بتطبيق القاعدة الهندسية المناسبة على المعطيات المبينة بالرسم.</p>'
  );
  const [rubricHtml, setRubricHtml] = useState<string>('');
  const [answerLines, setAnswerLines] = useState<number>(4);
  const [drawingBoxMm, setDrawingBoxMm] = useState<number>(0);
  const [geometryPlacement, setGeometryPlacement] = useState<GeometryPlacement>(
    libDefaults.defaultGeometryPlacement || 'below'
  );
  const [forceNewPageBefore, setForceNewPageBefore] = useState<boolean>(false);
  const [isolateOnOwnPage, setIsolateOnOwnPage] = useState<boolean>(false);
  const [mcqOptions, setMcqOptions] = useState<QuestionOption[]>(
    defaultAuthoringLang === 'en'
      ? [
          { id: 'opt_1', textHtml: '10 cm', isCorrect: false },
          { id: 'opt_2', textHtml: '12 cm', isCorrect: false },
          { id: 'opt_3', textHtml: '14 cm', isCorrect: false },
          { id: 'opt_4', textHtml: '8 cm', isCorrect: false },
        ]
      : [
          { id: 'opt_1', textHtml: '١٠ سم', isCorrect: false },
          { id: 'opt_2', textHtml: '١٢ سم', isCorrect: false },
          { id: 'opt_3', textHtml: '١٤ سم', isCorrect: false },
          { id: 'opt_4', textHtml: '٨ سم', isCorrect: false },
        ]
  );
  const [lockOptionOrder, setLockOptionOrder] = useState<boolean>(
    initialEditQuestion ? Boolean(initialEditQuestion.lockOptionOrder) : true
  );
  const [langOverride, setLangOverride] = useState<'ar' | 'en' | null>(
    initialEditQuestion?.language || null
  );
  const [trueFalseAnswer, setTrueFalseAnswer] = useState<boolean>(true);
  const [subQuestions, setSubQuestions] = useState<SubQuestion[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === targetExamId) || null,
    [exams, targetExamId]
  );
  const selectedBank = useMemo(
    () => localBanks.find((b) => b.id === targetBankId) || null,
    [localBanks, targetBankId]
  );
  const geoLang: 'ar' | 'en' =
    langOverride ||
    (targetDestination === 'exam' ? selectedExam?.language : selectedBank?.language) ||
    defaultAuthoringLang;
  const geoDir: 'rtl' | 'ltr' = geoLang === 'en' ? 'ltr' : 'rtl';

  useEffect(() => {
    if (selectedExam) {
      if (!selectedExam.sections.some((s) => s.id === targetSectionId)) {
        setTargetSectionId(selectedExam.sections[0]?.id || '');
      }
    } else {
      setTargetSectionId('');
    }
  }, [selectedExam, targetSectionId]);

  const loadShapesBank = async () => {
    setShapesLoading(true);
    try {
      const res = await apiFetch<{ shapes: PlaneGeometryShapeRecord[] }>('/api/geometry-shapes');
      setSavedShapes(res.shapes || []);
    } catch {
      // ignore
    } finally {
      setShapesLoading(false);
    }
  };

  useEffect(() => {
    loadShapesBank();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSavedShapeIntoCanvas = (rec: PlaneGeometryShapeRecord) => {
    const cloned = cloneScene(rec.scene);
    commitSceneChange(() => cloned);
    setNumeralMode(cloned.numeralMode);
    setShapeTitle(rec.title);
    setShapeGradeBand(rec.gradeBand);
    setEditingShapeId(rec.id);
    setSelectedPointId(null);
    setSelectedSegmentId(null);
    setSelectedCircleId(null);
    setSelectedAngleId(null);
    setActiveTab('studio');
    notify(isRtl ? `تم تحميل «${rec.title}» إلى لوحة الرسم.` : `Loaded "${rec.title}" into studio.`, 'info');
  };

  const consumedInitialTargetRef = React.useRef<string>('');

  useEffect(() => {
    if (initialEditQuestion) {
      const targetKey = `q:${initialEditQuestion.id}`;
      if (consumedInitialTargetRef.current === targetKey) return;
      consumedInitialTargetRef.current = targetKey;
      setEditingQuestionId(initialEditQuestion.id);
      if (initialEditQuestion.examId) {
        setTargetDestination('exam');
        setTargetExamId(initialEditQuestion.examId);
      } else if (initialEditQuestion.bankId) {
        setTargetDestination('bank');
        setTargetBankId(initialEditQuestion.bankId);
      }
      if (initialEditQuestion.sectionId) setTargetSectionId(initialEditQuestion.sectionId);
      setQType(initialEditQuestion.type);
      setQMarks(initialEditQuestion.marks);
      setQDifficulty(initialEditQuestion.difficulty);
      setStemHtml(ensureRichHtml(initialEditQuestion.stemHtml));
      setModelAnswerHtml(ensureRichHtml(initialEditQuestion.modelAnswerHtml));
      setRubricHtml(initialEditQuestion.rubricHtml ? ensureRichHtml(initialEditQuestion.rubricHtml) : '');
      setAnswerLines(initialEditQuestion.answerSpaceLines || 4);
      setDrawingBoxMm(initialEditQuestion.drawingBoxHeightMm || 0);
      setGeometryPlacement(
        initialEditQuestion.geometryPlacement || libDefaults.defaultGeometryPlacement || 'below'
      );
      setForceNewPageBefore(Boolean(initialEditQuestion.forceNewPageBefore));
      setIsolateOnOwnPage(Boolean(initialEditQuestion.isolateOnOwnPage));
      if (initialEditQuestion.options && initialEditQuestion.options.length > 0) {
        setMcqOptions(initialEditQuestion.options);
      }
      setLockOptionOrder(Boolean(initialEditQuestion.lockOptionOrder));
      setLangOverride(initialEditQuestion.language || null);
      if (typeof initialEditQuestion.correctBoolean === 'boolean') {
        setTrueFalseAnswer(initialEditQuestion.correctBoolean);
      }
      setSubQuestions(initialEditQuestion.subQuestions || []);
      if (initialEditQuestion.geometryShapeId) {
        setEditingShapeId(initialEditQuestion.geometryShapeId);
      }
      if (initialEditQuestion.geometryScene) {
        const cloned = cloneScene(initialEditQuestion.geometryScene);
        setScene(cloned);
        setNumeralMode(cloned.numeralMode);
      }
      setActiveTab('studio');
    } else if (initialShapeId && savedShapes.length > 0) {
      const targetKey = `s:${initialShapeId}`;
      if (consumedInitialTargetRef.current === targetKey) return;
      const found = savedShapes.find((s) => s.id === initialShapeId);
      if (found) {
        consumedInitialTargetRef.current = targetKey;
        loadSavedShapeIntoCanvas(found);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEditQuestion, initialShapeId, savedShapes]);

  const selectedPoint = scene.points.find((p) => p.id === selectedPointId) || null;
  const selectedSegment = scene.segments.find((s) => s.id === selectedSegmentId) || null;
  const selectedCircle = scene.circles.find((c) => c.id === selectedCircleId) || null;
  const selectedAngle = scene.angles.find((a) => a.id === selectedAngleId) || null;
  const selectedLabel = scene.labels.find((l) => l.id === selectedLabelId) || null;

  // Keep numeric metric inputs synced when selection or scene changes
  useEffect(() => {
    if (selectedSegment) {
      const p1 = scene.points.find((p) => p.id === selectedSegment.fromId);
      const p2 = scene.points.find((p) => p.id === selectedSegment.toId);
      if (p1 && p2) {
        setSegLengthInput(String(computeScaledLength(p1, p2, scene)));
      }
    }
  }, [selectedSegment, scene]);

  useEffect(() => {
    if (selectedAngle) {
      const a = scene.points.find((p) => p.id === selectedAngle.aId);
      const v = scene.points.find((p) => p.id === selectedAngle.vertexId);
      const c = scene.points.find((p) => p.id === selectedAngle.cId);
      if (a && v && c) {
        setAngleDegInput(String(computeAngleDegrees(a, v, c)));
      }
    }
  }, [selectedAngle, scene]);

  useEffect(() => {
    if (selectedCircle) {
      const scale = scene.scaleUnitPerPx || 0.04;
      setCircleRadiusUnitsInput(String(Math.round(selectedCircle.radius * scale * 10) / 10));
    }
  }, [selectedCircle, scene.scaleUnitPerPx]);

  useEffect(() => {
    if (scene.segments.length > 0) {
      if (!scene.segments.some((s) => s.id === perpTargetSegId)) {
        setPerpTargetSegId(scene.segments[0].id);
      }
      if (!scene.segments.some((s) => s.id === parallelRefSegId)) {
        setParallelRefSegId(scene.segments[0].id);
      }
    }
  }, [scene.segments, perpTargetSegId, parallelRefSegId]);

  const handleLoadPreset = (presetKey: string) => {
    const preset = GEOMETRY_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    const built = cloneScene(preset.build(numeralMode));
    built.unitLabel = libDefaults.defaultUnitLabel || built.unitLabel;
    built.vertexStyle = libDefaults.defaultVertexStyle || 'normal';
    if (presetKey === 'blank_canvas') {
      built.scaleUnitPerPx = 1 / Math.max(10, libDefaults.defaultScalePxPerUnit || 25);
    }
    commitSceneChange(() => built);
    setShapeTitle(preset.titleAr);
    setShapeGradeBand(preset.gradeBand);
    setSelectedPointId(null);
    setSelectedSegmentId(null);
    setSelectedCircleId(null);
    setSelectedAngleId(null);
    setSelectedLabelId(null);
    setQuickEditTarget(null);
    setPendingPointIds([]);
  };

  const handleToggleNumeralMode = (mode: GeometryNumeralMode) => {
    setNumeralMode(mode);
    setLetterSet(mode === 'western' ? 'latin_upper' : 'arabic_classic');
    commitSceneChange((prev) => localizeGeometryScene(prev, mode));
  };

  const handleQuickStamp = (kind: QuickStampKind) => {
    const built = stampQuickShape(scene, kind, {
      compose: stampCompose,
      numeralMode,
      letterSet,
      unitLabel: scene.unitLabel || (numeralMode === 'arabic_indic' ? 'سم' : 'cm'),
      scaleUnitPerPx: scene.scaleUnitPerPx || 0.04,
      strokeColor: activeDrawColor || libDefaults.defaultStrokeColor || '#0f172a',
    });
    built.vertexStyle = libDefaults.defaultVertexStyle || scene.vertexStyle || 'normal';
    commitSceneChange(() => built);
    setCadTool('select');
    setPendingPointIds([]);
  };

  const sceneIntersections = useMemo(() => findSceneIntersections(scene), [scene]);

  // Snap to vertex (11px), intersection (9px), segment midpoint (9px), circle circumference (7px), H/V alignment guides (6px), or 15-deg ray / grid
  const resolveSnappedCoords = (rawX: number, rawY: number, excludePointId?: string, useAngleSnap = false) => {
    for (const pt of scene.points) {
      if (pt.id === excludePointId || pt.hidden) continue;
      if (Math.hypot(pt.x - rawX, pt.y - rawY) <= 11) {
        return {
          x: pt.x,
          y: pt.y,
          snappedPointId: pt.id,
          guideX: undefined,
          guideY: undefined,
          midpointHighlight: undefined,
          intersectionSnap: undefined,
        };
      }
    }

    // Segment-segment & circle-segment intersection snap
    for (const hit of sceneIntersections) {
      if (Math.hypot(hit.x - rawX, hit.y - rawY) <= 9) {
        return {
          x: hit.x,
          y: hit.y,
          snappedPointId: null,
          guideX: hit.x,
          guideY: hit.y,
          midpointHighlight: undefined,
          intersectionSnap: { x: hit.x, y: hit.y },
        };
      }
    }

    // Midpoint snap on segments
    for (const seg of scene.segments) {
      if (seg.fromId === excludePointId || seg.toId === excludePointId || seg.id.startsWith('fn')) continue;
      const p1 = scene.points.find((p) => p.id === seg.fromId);
      const p2 = scene.points.find((p) => p.id === seg.toId);
      if (!p1 || !p2) continue;
      const mx = Math.round((p1.x + p2.x) / 2);
      const my = Math.round((p1.y + p2.y) / 2);
      if (Math.hypot(mx - rawX, my - rawY) <= 9) {
        return {
          x: mx,
          y: my,
          snappedPointId: null,
          guideX: mx,
          guideY: my,
          midpointHighlight: { x: mx, y: my },
          intersectionSnap: undefined,
        };
      }
    }

    // Circle circumference snap when placing points/segments/angles
    if (cadTool !== 'select' && cadTool !== 'add_circle') {
      for (const cir of scene.circles) {
        const cen = scene.points.find((p) => p.id === cir.centerId);
        if (!cen) continue;
        const d = Math.hypot(rawX - cen.x, rawY - cen.y);
        if (Math.abs(d - cir.radius) <= 7 && d > 2) {
          const cx = Math.round(cen.x + ((rawX - cen.x) / d) * cir.radius);
          const cy = Math.round(cen.y + ((rawY - cen.y) / d) * cir.radius);
          return {
            x: cx,
            y: cy,
            snappedPointId: null,
            guideX: undefined,
            guideY: undefined,
            midpointHighlight: undefined,
            intersectionSnap: { x: cx, y: cy },
          };
        }
      }
    }

    let tx = rawX;
    let ty = rawY;
    if (useAngleSnap && (cadTool === 'add_segment' || cadTool === 'add_polyline') && pendingPointIds.length > 0) {
      const origin = scene.points.find((p) => p.id === pendingPointIds[pendingPointIds.length - 1]);
      if (origin) {
        const dx = rawX - origin.x;
        const dy = rawY - origin.y;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          const snapRad = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
          tx = Math.round(origin.x + Math.cos(snapRad) * len);
          ty = Math.round(origin.y + Math.sin(snapRad) * len);
        }
      }
    }

    let guideX: number | undefined;
    let guideY: number | undefined;
    if (!useAngleSnap) {
      for (const pt of scene.points) {
        if (pt.id === excludePointId || pt.hidden) continue;
        if (guideX === undefined && Math.abs(pt.x - tx) <= 6) {
          tx = pt.x;
          guideX = pt.x;
        }
        if (guideY === undefined && Math.abs(pt.y - ty) <= 6) {
          ty = pt.y;
          guideY = pt.y;
        }
        if (guideX !== undefined && guideY !== undefined) break;
      }
    }

    const x = snapToGrid && !useAngleSnap && guideX === undefined ? Math.round(tx / snapStep) * snapStep : tx;
    const y = snapToGrid && !useAngleSnap && guideY === undefined ? Math.round(ty / snapStep) * snapStep : ty;
    return {
      x: Math.max(16, Math.min(scene.width - 16, x)),
      y: Math.max(16, Math.min(scene.height - 16, y)),
      snappedPointId: null,
      guideX,
      guideY,
      midpointHighlight: undefined,
      intersectionSnap: undefined,
    };
  };

  const getSvgCoords = (clientX: number, clientY: number, excludePointId?: string, useAngleSnap = false) => {
    const svg = svgRef.current;
    if (!svg) return { x: 240, y: 150, snappedPointId: null, guideX: undefined, guideY: undefined, midpointHighlight: undefined, intersectionSnap: undefined };
    const rect = svg.getBoundingClientRect();
    const scaleX = scene.width / (rect.width || 1);
    const scaleY = scene.height / (rect.height || 1);
    const rawX = Math.round((clientX - rect.left) * scaleX);
    const rawY = Math.round((clientY - rect.top) * scaleY);
    return resolveSnappedCoords(rawX, rawY, excludePointId, useAngleSnap);
  };

  const getRawSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 240, y: 150 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) * scene.width) / (rect.width || 1),
      y: ((clientY - rect.top) * scene.height) / (rect.height || 1),
    };
  };

  const openLabelEditorModal = (lbl: GeometryTextLabel) => {
    setLabelModal({
      id: lbl.id,
      text: lbl.text,
      color: lbl.color || '#0f172a',
      fontSize: lbl.fontSize || 13,
      fontWeight: lbl.fontWeight === 'normal' ? 'normal' : 'bold',
      boxStyle: lbl.boxStyle || 'none',
      borderColor: lbl.borderColor || '#0f172a',
      bgColor: lbl.bgColor || 'transparent',
      borderRadius: lbl.borderRadius ?? 6,
      padding: lbl.padding ?? 8,
    });
  };

  const handleInsertQuickTextBox = (framed: boolean) => {
    const offset = (scene.labels.length % 4) * 20;
    const newLbl: GeometryTextLabel = {
      id: makeUid('lbl'),
      x: 240,
      y: 44 + offset,
      text: customLabelInput.trim() || (isRtl ? 'ملاحظة أو معطى هندسي' : 'Geometry Note'),
      color: '#0f172a',
      fontSize: 13,
      fontWeight: 'bold',
      boxStyle: framed ? 'solid' : 'none',
      borderColor: '#0f172a',
      bgColor: framed ? '#ffffff' : 'transparent',
      borderRadius: 6,
      padding: 8,
    };
    commitSceneChange((prev) => ({
      ...prev,
      labels: [...prev.labels, newLbl],
    }));
    setSelectedLabelId(newLbl.id);
    setSelectedPointId(null);
    setInspectorTab('labels');
    openLabelEditorModal(newLbl);
  };

  const handleUpdateLabelInline = (lblId: string, patch: Partial<GeometryTextLabel>) => {
    commitSceneChange((prev) => ({
      ...prev,
      labels: prev.labels.map((l) => (l.id === lblId ? { ...l, ...patch } : l)),
    }));
  };

  const handleResetSelectedLabelPosition = () => {
    if (selectedPointId) {
      updatePoint(selectedPointId, { labelDx: 0, labelDy: -14 });
    } else if (selectedSegmentId) {
      commitSceneChange((prev) => ({
        ...prev,
        segments: prev.segments.map((s) => (s.id === selectedSegmentId ? { ...s, labelDx: 0, labelDy: 0 } : s)),
      }));
    } else if (selectedAngleId) {
      commitSceneChange((prev) => ({
        ...prev,
        angles: prev.angles.map((a) => (a.id === selectedAngleId ? { ...a, labelDx: 0, labelDy: 0 } : a)),
      }));
    } else if (selectedCircleId) {
      commitSceneChange((prev) => ({
        ...prev,
        circles: prev.circles.map((c) => (c.id === selectedCircleId ? { ...c, labelDx: 0, labelDy: 0 } : c)),
      }));
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    shiftHeldRef.current = e.shiftKey;
    if (draggingTextOffset) {
      const cur = getRawSvgCoords(e.clientX, e.clientY);
      const nextDx = Math.max(-240, Math.min(240, Math.round(draggingTextOffset.origDx + (cur.x - draggingTextOffset.startSvgX))));
      const nextDy = Math.max(-240, Math.min(240, Math.round(draggingTextOffset.origDy + (cur.y - draggingTextOffset.startSvgY))));
      if (draggingTextOffset.kind === 'pointLabel') {
        setScene((prev) => ({
          ...prev,
          points: prev.points.map((p) =>
            p.id === draggingTextOffset.id ? { ...p, labelDx: nextDx, labelDy: nextDy } : p
          ),
        }));
      } else if (draggingTextOffset.kind === 'segmentLabel') {
        setScene((prev) => ({
          ...prev,
          segments: prev.segments.map((s) =>
            s.id === draggingTextOffset.id ? { ...s, labelDx: nextDx, labelDy: nextDy } : s
          ),
        }));
      } else if (draggingTextOffset.kind === 'angleLabel') {
        setScene((prev) => ({
          ...prev,
          angles: prev.angles.map((a) =>
            a.id === draggingTextOffset.id ? { ...a, labelDx: nextDx, labelDy: nextDy } : a
          ),
        }));
      } else if (draggingTextOffset.kind === 'circleLabel') {
        setScene((prev) => ({
          ...prev,
          circles: prev.circles.map((c) =>
            c.id === draggingTextOffset.id ? { ...c, labelDx: nextDx, labelDy: nextDy } : c
          ),
        }));
      }
    } else if (draggingPointId) {
      const res = getSvgCoords(e.clientX, e.clientY, draggingPointId, false);
      setSnapGuides(
        res.guideX !== undefined || res.guideY !== undefined || res.midpointHighlight || res.intersectionSnap
          ? { x: res.guideX, y: res.guideY, midpointHighlight: res.midpointHighlight, intersectionSnap: res.intersectionSnap }
          : null
      );
      setScene((prev) => ({
        ...prev,
        points: prev.points.map((p) => (p.id === draggingPointId ? { ...p, x: res.x, y: res.y } : p)),
      }));
    } else if (draggingCircleId) {
      const svg = svgRef.current;
      if (!svg) return;
      const cir = scene.circles.find((c) => c.id === draggingCircleId);
      const center = cir ? scene.points.find((p) => p.id === cir.centerId) : null;
      if (!cir || !center) return;
      const rect = svg.getBoundingClientRect();
      const rx = ((e.clientX - rect.left) * scene.width) / (rect.width || 1);
      const ry = ((e.clientY - rect.top) * scene.height) / (rect.height || 1);
      const nextR = Math.max(16, Math.min(145, Math.round(Math.hypot(rx - center.x, ry - center.y))));
      setScene((prev) => ({
        ...prev,
        circles: prev.circles.map((c) => (c.id === draggingCircleId ? { ...c, radius: nextR } : c)),
      }));
    } else if (draggingLabelId) {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const rawX = Math.round(((e.clientX - rect.left) * scene.width) / (rect.width || 1));
      const rawY = Math.round(((e.clientY - rect.top) * scene.height) / (rect.height || 1));
      const x = Math.max(20, Math.min(scene.width - 20, rawX));
      const y = Math.max(16, Math.min(scene.height - 16, rawY));
      setScene((prev) => ({
        ...prev,
        labels: prev.labels.map((l) => (l.id === draggingLabelId ? { ...l, x, y } : l)),
      }));
    }
  };

  const handleCanvasPointerUp = () => {
    setSnapGuides(null);
    if (draggingPointId || draggingCircleId || draggingLabelId || draggingTextOffset) {
      if (dragSnapshotRef.current) {
        const before = dragSnapshotRef.current;
        setPastScenes((p) => [...p.slice(-29), before]);
        setFutureScenes([]);
        dragSnapshotRef.current = null;
      }
      setDraggingPointId(null);
      setDraggingCircleId(null);
      setDraggingLabelId(null);
      setDraggingTextOffset(null);
    }
  };

  const draftPreview = useMemo(() => {
    if (!hoverCoords || pendingPointIds.length === 0) return null;
    if (cadTool === 'add_circle') {
      const centerPt = scene.points.find((p) => p.id === pendingPointIds[0]);
      if (!centerPt) return null;
      const distPx = Math.max(12, Math.min(145, Math.round(Math.hypot(hoverCoords.x - centerPt.x, hoverCoords.y - centerPt.y))));
      const scale = scene.scaleUnitPerPx || 0.04;
      const units = Math.round(distPx * scale * 10) / 10;
      const unitStr = scene.unitLabel || (numeralMode === 'arabic_indic' ? 'سم' : 'cm');
      const labelText = formatGeometryText(
        `${numeralMode === 'arabic_indic' ? 'نق' : 'r'} = ${units} ${unitStr}`,
        numeralMode
      );
      return {
        kind: 'circle' as const,
        from: { x: centerPt.x, y: centerPt.y },
        to: hoverCoords,
        radiusPx: distPx,
        labelText,
      };
    }
    if (cadTool !== 'add_segment' && cadTool !== 'add_polyline') return null;
    const lastId = pendingPointIds[pendingPointIds.length - 1];
    const fromPt = scene.points.find((p) => p.id === lastId);
    if (!fromPt) return null;
    const distPx = Math.hypot(hoverCoords.x - fromPt.x, hoverCoords.y - fromPt.y);
    if (distPx < 5) return null;
    const scale = scene.scaleUnitPerPx || 0.04;
    const units = Math.round(distPx * scale * 10) / 10;
    const deg = Math.round(((Math.atan2(fromPt.y - hoverCoords.y, hoverCoords.x - fromPt.x) * 180) / Math.PI + 360) % 360);
    const labelText = formatGeometryText(
      `${units} ${scene.unitLabel || (numeralMode === 'arabic_indic' ? 'سم' : 'cm')} · ${deg}°`,
      numeralMode
    );
    return {
      kind: 'line' as const,
      from: { x: fromPt.x, y: fromPt.y },
      to: hoverCoords,
      labelText,
    };
  }, [cadTool, pendingPointIds, hoverCoords, scene.points, scene.scaleUnitPerPx, scene.unitLabel, numeralMode]);

  const handleSvgCanvasClick = (rawX: number, rawY: number) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    const { x, y, snappedPointId } = resolveSnappedCoords(
      rawX,
      rawY,
      undefined,
      snap15Deg || shiftHeldRef.current
    );

    if (cadTool === 'add_point') {
      if (snappedPointId) {
        setSelectedPointId(snappedPointId);
        return;
      }
      const newPt: GeometryPoint = {
        id: makeUid('pt'),
        label: getNextVertexLabel(scene.points, letterSet),
        x,
        y,
        labelDx: 0,
        labelDy: -14,
      };
      commitSceneChange((prev) => ({ ...prev, points: [...prev.points, newPt] }));
      setSelectedPointId(newPt.id);
      setInspectorTab('points');
    } else if (cadTool === 'add_segment') {
      if (snappedPointId) {
        handlePointClick(snappedPointId);
        return;
      }
      const newPt: GeometryPoint = {
        id: makeUid('pt'),
        label: getNextVertexLabel(scene.points, letterSet),
        x,
        y,
        labelDx: 0,
        labelDy: -14,
      };
      if (pendingPointIds.length === 0) {
        commitSceneChange((prev) => ({ ...prev, points: [...prev.points, newPt] }));
        setPendingPointIds([newPt.id]);
        setSelectedPointId(newPt.id);
      } else {
        const fromId = pendingPointIds[0];
        const newSeg: GeometrySegment = {
          id: makeUid('seg'),
          fromId,
          toId: newPt.id,
          showAutoLength: libDefaults.defaultShowAutoLengths,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
        };
        commitSceneChange((prev) => ({
          ...prev,
          points: [...prev.points, newPt],
          segments: [...prev.segments, newSeg],
        }));
        setSelectedPointId(newPt.id);
        setSelectedSegmentId(newSeg.id);
        setInspectorTab('segments');
        setPendingPointIds([]);
      }
    } else if (cadTool === 'add_polyline') {
      if (snappedPointId) {
        handlePointClick(snappedPointId);
        return;
      }
      const newPt: GeometryPoint = {
        id: makeUid('pt'),
        label: getNextVertexLabel(scene.points, letterSet),
        x,
        y,
        labelDx: 0,
        labelDy: -14,
      };
      if (pendingPointIds.length === 0) {
        commitSceneChange((prev) => ({ ...prev, points: [...prev.points, newPt] }));
        setPendingPointIds([newPt.id]);
        setSelectedPointId(newPt.id);
      } else {
        const fromId = pendingPointIds[pendingPointIds.length - 1];
        const newSeg: GeometrySegment = {
          id: makeUid('seg'),
          fromId,
          toId: newPt.id,
          showAutoLength: libDefaults.defaultShowAutoLengths,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
        };
        commitSceneChange((prev) => ({
          ...prev,
          points: [...prev.points, newPt],
          segments: [...prev.segments, newSeg],
        }));
        setSelectedPointId(newPt.id);
        setSelectedSegmentId(newSeg.id);
        setPendingPointIds((prev) => [...prev, newPt.id]);
      }
    } else if (cadTool === 'add_circle') {
      if (pendingPointIds.length === 0) {
        if (snappedPointId) {
          setPendingPointIds([snappedPointId]);
          setSelectedPointId(snappedPointId);
          return;
        }
        const centerPt: GeometryPoint = {
          id: makeUid('pt'),
          label: scene.points.some((p) => p.label === 'م') ? getNextVertexLabel(scene.points, letterSet) : 'م',
          x,
          y,
          labelDx: 0,
          labelDy: 16,
        };
        commitSceneChange((prev) => ({
          ...prev,
          points: [...prev.points, centerPt],
        }));
        setSelectedPointId(centerPt.id);
        setPendingPointIds([centerPt.id]);
      } else {
        const centerPt = scene.points.find((p) => p.id === pendingPointIds[0]);
        if (!centerPt) {
          setPendingPointIds([]);
          return;
        }
        const distPx = Math.round(Math.hypot(x - centerPt.x, y - centerPt.y));
        const finalR = distPx < 10 ? 65 : Math.max(14, Math.min(145, distPx));
        const newCircle: GeometryCircle = {
          id: makeUid('cir'),
          centerId: centerPt.id,
          radius: finalR,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
          fillColor: 'none',
        };
        commitSceneChange((prev) => ({
          ...prev,
          circles: [...prev.circles, newCircle],
        }));
        setSelectedCircleId(newCircle.id);
        setInspectorTab('circles');
        setPendingPointIds([]);
        setCadTool('select');
      }
    } else if (cadTool === 'add_label') {
      const text = customLabelInput.trim() || '٥ سم';
      const newLbl: GeometryTextLabel = {
        id: makeUid('lbl'),
        x,
        y,
        text,
        color: '#0f172a',
        fontSize: 13,
        fontWeight: 'bold',
        boxStyle: 'none',
        borderColor: '#0f172a',
        bgColor: 'transparent',
        borderRadius: 6,
        padding: 8,
      };
      commitSceneChange((prev) => ({
        ...prev,
        labels: [...prev.labels, newLbl],
      }));
      setSelectedLabelId(newLbl.id);
      setInspectorTab('labels');
    }
  };

  const handlePointClick = (ptId: string) => {
    setSelectedPointId(ptId);
    if (cadTool === 'select') {
      setInspectorTab('points');
      return;
    }

    if (cadTool === 'add_segment') {
      if (pendingPointIds.length === 0) {
        setPendingPointIds([ptId]);
      } else if (pendingPointIds[0] !== ptId) {
        const fromId = pendingPointIds[0];
        const newSeg: GeometrySegment = {
          id: makeUid('seg'),
          fromId,
          toId: ptId,
          showAutoLength: libDefaults.defaultShowAutoLengths,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
        };
        commitSceneChange((prev) => ({ ...prev, segments: [...prev.segments, newSeg] }));
        setSelectedSegmentId(newSeg.id);
        setInspectorTab('segments');
        setPendingPointIds([]);
      }
    } else if (cadTool === 'add_polyline') {
      if (pendingPointIds.length === 0) {
        setPendingPointIds([ptId]);
      } else if (pendingPointIds[0] === ptId && pendingPointIds.length >= 3) {
        const fromId = pendingPointIds[pendingPointIds.length - 1];
        const newSeg: GeometrySegment = {
          id: makeUid('seg'),
          fromId,
          toId: ptId,
          showAutoLength: libDefaults.defaultShowAutoLengths,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
        };
        const polyPtIds = [...pendingPointIds];
        commitSceneChange((prev) => ({
          ...prev,
          segments: [...prev.segments, newSeg],
          fills: [
            ...(prev.fills || []),
            { id: makeUid('fill'), pointIds: polyPtIds, fillColor: 'rgba(29, 78, 216, 0.05)' },
          ],
        }));
        setPendingPointIds([]);
        setCadTool('select');
        notify(isRtl ? 'تم إغلاق المضلع وإتمام المسار.' : 'Polygon closed.', 'success');
      } else if (pendingPointIds[pendingPointIds.length - 1] !== ptId) {
        const fromId = pendingPointIds[pendingPointIds.length - 1];
        const newSeg: GeometrySegment = {
          id: makeUid('seg'),
          fromId,
          toId: ptId,
          showAutoLength: libDefaults.defaultShowAutoLengths,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
        };
        commitSceneChange((prev) => ({ ...prev, segments: [...prev.segments, newSeg] }));
        setSelectedSegmentId(newSeg.id);
        setPendingPointIds((prev) => [...prev, ptId]);
      }
    } else if (cadTool === 'add_circle') {
      if (pendingPointIds.length === 0) {
        setPendingPointIds([ptId]);
      } else {
        const centerPt = scene.points.find((p) => p.id === pendingPointIds[0]);
        const targetPt = scene.points.find((p) => p.id === ptId);
        const dist = centerPt && targetPt && ptId !== pendingPointIds[0]
          ? Math.max(14, Math.min(145, Math.round(Math.hypot(targetPt.x - centerPt.x, targetPt.y - centerPt.y))))
          : 70;
        const newCircle: GeometryCircle = {
          id: makeUid('cir'),
          centerId: pendingPointIds[0],
          radius: dist,
          style: activeDrawStyle,
          color: activeDrawColor || '#0f172a',
          fillColor: 'none',
        };
        commitSceneChange((prev) => ({ ...prev, circles: [...prev.circles, newCircle] }));
        setSelectedCircleId(newCircle.id);
        setInspectorTab('circles');
        setPendingPointIds([]);
        setCadTool('select');
      }
    } else if (cadTool === 'add_angle') {
      const next = [...pendingPointIds, ptId];
      if (next.length < 3) {
        setPendingPointIds(next);
      } else {
        const [aId, vertexId, cId] = next;
        if (aId !== vertexId && vertexId !== cId) {
          const newAng: GeometryAngle = {
            id: makeUid('ang'),
            aId,
            vertexId,
            cId,
            showAutoMeasure: libDefaults.defaultShowAutoAngles,
            isRight: false,
            color: '#0f172a',
          };
          commitSceneChange((prev) => ({ ...prev, angles: [...prev.angles, newAng] }));
          setSelectedAngleId(newAng.id);
          setInspectorTab('angles');
        }
        setPendingPointIds([]);
      }
    } else if (cadTool === 'add_fill') {
      if (pendingPointIds.includes(ptId) && pendingPointIds.length >= 3) {
        commitSceneChange((prev) => ({
          ...prev,
          fills: [
            ...(prev.fills || []),
            { id: makeUid('fill'), pointIds: pendingPointIds, fillColor: 'rgba(29, 78, 216, 0.14)' },
          ],
        }));
        setPendingPointIds([]);
      } else if (!pendingPointIds.includes(ptId)) {
        setPendingPointIds([...pendingPointIds, ptId]);
      }
    }
  };

  const commitPolygonFill = () => {
    if (pendingPointIds.length < 3) return;
    commitSceneChange((prev) => ({
      ...prev,
      fills: [
        ...(prev.fills || []),
        { id: makeUid('fill'), pointIds: pendingPointIds, fillColor: 'rgba(29, 78, 216, 0.14)' },
      ],
    }));
    setPendingPointIds([]);
    setCadTool('select');
  };

  const updatePoint = (id: string, patch: Partial<GeometryPoint>) => {
    commitSceneChange((prev) => ({
      ...prev,
      points: prev.points.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deletePoint = (id: string) => {
    commitSceneChange((prev) => ({
      ...prev,
      points: prev.points.filter((p) => p.id !== id),
      segments: prev.segments.filter((s) => s.fromId !== id && s.toId !== id),
      circles: prev.circles.filter((c) => c.centerId !== id),
      angles: prev.angles.filter((a) => a.aId !== id && a.vertexId !== id && a.cId !== id),
      fills: (prev.fills || []).filter((f) => !f.pointIds.includes(id)),
    }));
    if (selectedPointId === id) setSelectedPointId(null);
  };

  // Merge helper for Shape-on-Shape composition
  const applyBuiltScene = (built: GeometryScene, titleHint: string) => {
    built.vertexStyle = libDefaults.defaultVertexStyle || 'normal';
    if (composeOnCanvas && scene.points.length > 0) {
      // Shift slightly to avoid full overlap and remap vertex labels cleanly
      const used = new Set(scene.points.map((p) => p.label));
      const pool = VERTEX_LETTER_SETS[letterSet] || VERTEX_LETTER_SETS.arabic_classic;
      const remapPoints = built.points.map((p, idx) => {
        let lbl = p.label;
        if (used.has(lbl)) {
          lbl = pool.find((l) => !used.has(l)) || `ن${scene.points.length + idx + 1}`;
        }
        used.add(lbl);
        return { ...p, label: lbl };
      });
      commitSceneChange((prev) =>
        fitAndCenterScene(
          {
            ...prev,
            points: [...prev.points, ...remapPoints],
            segments: [...prev.segments, ...built.segments],
            circles: [...prev.circles, ...built.circles],
            angles: [...prev.angles, ...built.angles],
            fills: [...(prev.fills || []), ...(built.fills || [])],
            labels: [...prev.labels, ...built.labels],
          },
          24
        )
      );
      notify(isRtl ? 'تم دمج الشكل الجديد فوق اللوحة الحالية.' : 'Merged new shape onto canvas.', 'success');
    } else {
      commitSceneChange(() => built);
      setShapeTitle(titleHint);
      setSelectedPointId(null);
      setSelectedSegmentId(null);
      setSelectedCircleId(null);
      setSelectedAngleId(null);
      notify(isRtl ? `تم إنشاء «${titleHint}» بأبعاده الحقيقية.` : `Constructed "${titleHint}".`, 'success');
    }
  };

  const handleBuildParametricShape = () => {
    const opts = {
      numeralMode,
      unitLabel: scene.unitLabel || libDefaults.defaultUnitLabel || (numeralMode === 'arabic_indic' ? 'سم' : 'cm'),
      scaleUnitPerPx: scene.scaleUnitPerPx || 0.04,
      letterSet,
      strokeColor: libDefaults.defaultStrokeColor || '#0f172a',
    };

    if (builderMode === 'sss') {
      const res = constructTriangleSSS(sssA, sssB, sssC, opts);
      if (res.error || !res.scene) {
        notify(res.error || 'تعذر إنشاء المثلث', 'error');
        return;
      }
      applyBuiltScene(res.scene, `مثلث بأضلاع (${sssA}، ${sssB}، ${sssC})`);
    } else if (builderMode === 'sas') {
      const res = constructTriangleSAS(sasSide1, sasDeg, sasSide2, opts);
      if (res.error || !res.scene) {
        notify(res.error || 'تعذر إنشاء المثلث', 'error');
        return;
      }
      applyBuiltScene(res.scene, `مثلث (${sasSide1}، ${sasDeg}°، ${sasSide2})`);
    } else if (builderMode === 'rect') {
      const built = constructRectangleExact(rectW, rectH, opts);
      applyBuiltScene(built, rectW === rectH ? `مربع طول ضلعه ${rectW}` : `مستطيل ${rectW} × ${rectH}`);
    } else if (builderMode === 'poly') {
      const built = constructRegularPolygon(polySides, polyRadius, opts);
      applyBuiltScene(built, `مضلع منتظم (${polySides} أضلاع)`);
    } else if (builderMode === 'cir') {
      const built = constructCircleWithRadius(cirRadius, { ...opts, showRadiusSegment: true });
      applyBuiltScene(built, `دائرة نصف قطرها ${cirRadius} ${opts.unitLabel}`);
    } else if (builderMode === 'polar') {
      const originPt = selectedPoint || scene.points[0];
      if (!originPt) {
        notify(isRtl ? 'حدّد نقطة انطلاق أولاً (أو أضف نقطة على اللوحة).' : 'Select an origin vertex first.', 'error');
        return;
      }
      commitSceneChange((prev) =>
        constructPolarRay(prev, originPt.id, polarLen, polarDeg, letterSet, opts.strokeColor)
      );
      notify(isRtl ? `تم رسم الضلع بطول ${polarLen} وبزاوية ${polarDeg}°` : 'Polar ray added', 'success');
    }
  };

  const handleNormalizeInkBlack = () => {
    commitSceneChange((prev) => ({
      ...prev,
      segments: prev.segments.map((s) => ({ ...s, color: '#0f172a' })),
      circles: prev.circles.map((c) => ({ ...c, color: '#0f172a' })),
      angles: prev.angles.map((a) => ({ ...a, color: '#0f172a' })),
    }));
    notify(isRtl ? 'تم توحيد لون الحبر الأسود الرسمي (#0f172a) لكل عناصر الرسم.' : 'Normalized ink to #0f172a.', 'success');
  };

  const handleCycleVertexStyle = () => {
    const order: Array<'normal' | 'subtle' | 'hidden'> = ['normal', 'subtle', 'hidden'];
    const cur = scene.vertexStyle || 'normal';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    commitSceneChange((prev) => ({ ...prev, vertexStyle: next }));
  };

  const handleCopySvg = async () => {
    const html = svgRef.current?.outerHTML;
    if (!html) return;
    try {
      await navigator.clipboard.writeText(html);
      notify(isRtl ? 'تم نسخ كود SVG عالي الدقة للحافظة.' : 'Copied SVG to clipboard.', 'success');
    } catch {
      notify(isRtl ? 'تعذر النسخ التلقائي للحافظة.' : 'Clipboard copy failed.', 'error');
    }
  };

  const handleDownloadPng = async () => {
    try {
      const dataUrl = await renderGeometrySceneToPngDataUrl(scene);
      if (!dataUrl) return;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${(shapeTitle || 'geometry_shape').replace(/\s+/g, '_')}.png`;
      a.click();
    } catch {
      notify(isRtl ? 'تعذر تنزيل الصورة.' : 'PNG export failed.', 'error');
    }
  };

  // Save Shape ONLY to Personal Geometry Bank
  const saveShapeRecord = async (): Promise<{ shapeId: string; pngUrl?: string } | null> => {
    const titleToUse = shapeTitle.trim() || 'شكل هندسي مخصص';
    let pngUrl: string | undefined;
    try {
      const dataUrl = await renderGeometrySceneToPngDataUrl(scene);
      if (dataUrl) {
        const uploadRes = await apiFetch<{ url: string }>('/api/uploads', {
          method: 'POST',
          body: JSON.stringify({ dataUrl, purpose: 'question' }),
        });
        pngUrl = uploadRes.url;
      }
    } catch {
      // SVG scene still saves accurately
    }

    if (editingShapeId) {
      const res = await apiFetch<{ shape: PlaneGeometryShapeRecord }>(
        `/api/geometry-shapes/${editingShapeId}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            title: titleToUse,
            gradeBand: shapeGradeBand,
            presetKey: scene.presetKey,
            scene,
            previewPngUrl: pngUrl,
          }),
        }
      );
      await loadShapesBank();
      return { shapeId: res.shape.id, pngUrl: res.shape.previewPngUrl || pngUrl };
    } else {
      const res = await apiFetch<{ shape: PlaneGeometryShapeRecord }>('/api/geometry-shapes', {
        method: 'POST',
        body: JSON.stringify({
          title: titleToUse,
          gradeBand: shapeGradeBand,
          presetKey: scene.presetKey,
          scene,
          previewPngUrl: pngUrl,
        }),
      });
      setEditingShapeId(res.shape.id);
      await loadShapesBank();
      return { shapeId: res.shape.id, pngUrl: res.shape.previewPngUrl || pngUrl };
    }
  };

  const handleSaveShapeOnly = async () => {
    setSubmitting(true);
    try {
      await saveShapeRecord();
      notify(
        isRtl ? 'تم حفظ الشكل الهندسي في مكتبتك الخاصة بنجاح.' : 'Shape saved to your geometry bank.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر حفظ الشكل', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickCreateBank = async () => {
    const title = quickBankTitle.trim();
    if (!title) {
      notify(isRtl ? 'يرجى إدخال اسم بنك الأسئلة الجديد.' : 'Enter a question bank title.', 'error');
      return;
    }
    setCreatingBank(true);
    try {
      const res = await apiFetch<{ bank: QuestionBank }>('/api/question-banks', {
        method: 'POST',
        body: JSON.stringify({ title, subject: isRtl ? 'الهندسة' : 'Plane Geometry' }),
      });
      setLocalBanks((prev) => [res.bank, ...prev]);
      setTargetBankId(res.bank.id);
      setQuickBankTitle('');
      setQuickBankOpen(false);
      onBankCreated?.(res.bank);
      notify(isRtl ? 'تم إنشاء بنك الأسئلة واختياره.' : 'Bank created and selected.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر إنشاء البنك', 'error');
    } finally {
      setCreatingBank(false);
    }
  };

  const syncGeoMcqModelAnswer = (nextOpts: QuestionOption[], typeVal: QuestionType) => {
    if (!autoSyncMcqAnswer) return;
    if (!['mcq_single', 'mcq_multi', 'mcq_justify', 'assertion_reason'].includes(typeVal)) return;
    const isArAnswer = geoLang === 'ar';
    const letters = isArAnswer ? ['أ', 'ب', 'ج', 'د', 'هـ', 'و'] : ['A', 'B', 'C', 'D', 'E', 'F'];
    const picked = nextOpts
      .map((o, idx) => ({ o, idx }))
      .filter((x) => x.o.isCorrect)
      .map((x) => {
        const plain = stripSimpleHtml(x.o.textHtml);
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

  const handleSaveAndInsertQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripSimpleHtml(stemHtml)) {
      notify(isRtl ? 'يرجى كتابة نص السؤال أولاً.' : 'Please enter the question text.', 'error');
      return;
    }
    if (!stripSimpleHtml(modelAnswerHtml)) {
      notify(isRtl ? 'الإجابة النموذجية مطلوبة لحفظ السؤال.' : 'Model answer is required.', 'error');
      return;
    }
    if (targetDestination === 'exam' && !targetExamId) {
      notify(isRtl ? 'يرجى اختيار مجلد الامتحان المستهدف.' : 'Select a target exam folder.', 'error');
      return;
    }
    if (targetDestination === 'bank' && requireBank && !targetBankId) {
      notify(isRtl ? 'يرجى اختيار بنك الأسئلة المستهدف أو إنشاء بنك جديد.' : 'Select or create a target question bank.', 'error');
      return;
    }
    const hasChoices = ['mcq_single', 'mcq_multi', 'mcq_justify', 'assertion_reason'].includes(qType);
    if (hasChoices && !mcqOptions.some((o) => o.isCorrect)) {
      notify(isRtl ? 'حدّد الاختيار الصحيح في سؤال الاختيار من متعدد.' : 'Mark at least one correct choice.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const savedShape = await saveShapeRecord();
      const isObjective = ['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(qType);
      const showRubric = !isObjective;
      const payload: Partial<Question> = {
        examId: targetDestination === 'exam' ? targetExamId : undefined,
        bankId: targetDestination === 'bank' ? targetBankId || undefined : undefined,
        sectionId: targetDestination === 'exam' && targetExamId ? targetSectionId || undefined : undefined,
        type: qType,
        stemHtml: ensureRichHtml(stemHtml),
        imageUrl: savedShape?.pngUrl,
        geometryShapeId: savedShape?.shapeId,
        geometryScene: cloneScene(scene),
        geometryPlacement,
        marks: Number(qMarks) || 1,
        difficulty: qDifficulty,
        bloomLevel: 'apply',
        subject:
          (targetDestination === 'exam' ? selectedExam?.subject : selectedBank?.subject) ||
          (geoLang === 'en' ? 'Plane Geometry' : 'الرياضيات والهندسة'),
        gradeLevel: (targetDestination === 'exam' ? selectedExam?.gradeLevel : selectedBank?.gradeLevel) || '',
        language: geoLang,
        tags: [geoLang === 'en' ? 'Plane Geometry' : 'هندسة مستوية', shapeTitle.trim()].filter(Boolean),
        options: hasChoices ? mcqOptions : undefined,
        lockOptionOrder: hasChoices ? lockOptionOrder : undefined,
        correctBoolean: qType === 'true_false' ? trueFalseAnswer : undefined,
        subQuestions: subQuestions.length > 0 ? subQuestions : undefined,
        modelAnswerHtml: ensureRichHtml(modelAnswerHtml),
        rubricHtml: showRubric && stripSimpleHtml(rubricHtml) ? ensureRichHtml(rubricHtml) : undefined,
        answerSpaceLines: isObjective ? undefined : answerLines,
        drawingBoxHeightMm: drawingBoxMm > 0 ? drawingBoxMm : undefined,
        forceNewPageBefore,
        isolateOnOwnPage,
      };

      const res = editingQuestionId
        ? await apiFetch<{ question: Question }>(`/api/questions/${editingQuestionId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ question: Question }>('/api/questions', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      notify(
        editingQuestionId
          ? isRtl
            ? 'تم تحديث الشكل الهندسي والسؤال المرتبط به بنجاح.'
            : 'Updated geometry diagram and question.'
          : isRtl
          ? 'تم حفظ الشكل وإدراج السؤال ملتصقاً به بنجاح.'
          : 'Saved geometry diagram & inserted bound question!',
        'success'
      );
      onQuestionInserted(res.question, targetDestination === 'exam' ? targetExamId || undefined : undefined);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر حفظ السؤال الهندسي', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSavedShape = async (id: string) => {
    try {
      await apiFetch(`/api/geometry-shapes/${id}`, { method: 'DELETE' });
      setSavedShapes((prev) => prev.filter((s) => s.id !== id));
      if (editingShapeId === id) setEditingShapeId(null);
      notify(isRtl ? 'تم حذف الشكل من مكتبتك.' : 'Shape deleted.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر حذف الشكل', 'error');
    }
  };

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(GEOMETRY_PRESETS.map((p) => p.category)))],
    []
  );

  const filteredPresets = GEOMETRY_PRESETS.filter((p) => {
    const matchGrade = gradeFilter === 'all' || p.gradeBand === gradeFilter || p.gradeBand === 'general';
    const matchCat = categoryFilter === 'all' || p.category === categoryFilter;
    const q = presetSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.titleAr.toLowerCase().includes(q) ||
      p.titleEn.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.descAr.toLowerCase().includes(q);
    return matchGrade && matchCat && matchSearch;
  });

  const filteredBank = savedShapes.filter((s) =>
    !bankSearch.trim() ? true : s.title.toLowerCase().includes(bankSearch.toLowerCase())
  );

  const addSubQuestion = () => {
    setSubQuestions((prev) => [
      ...prev,
      {
        id: makeUid('sq'),
        type: 'short_essay',
        stemHtml: '',
        marks: 2,
        modelAnswerHtml: '',
      },
    ]);
  };

  const geoAnalysis = useMemo(() => analyzeGeometryScene(scene), [scene]);

  const activeLettersPalette = VERTEX_LETTER_SETS[letterSet] || VERTEX_LETTER_SETS.arabic_classic;

  return (
    <div className="space-y-5">
      {/* Studio Native Frosted Header Bar */}
      <div className="native-toolbar rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            title={isRtl ? 'عودة' : 'Back'}
          >
            <ArrowRight className={`w-4 h-4 ${isRtl ? '' : 'rotate-180'}`} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {isRtl ? 'مكتبة الهندسة المستوية — استوديو الأشكال والأسئلة الدقيق' : 'Plane Geometry Studio'}
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isRtl
                ? 'أطوال وزوايا حقيقية بمقياس الرسم، رسم من الصفر، دمج الأشكال، والالتصاق المباشر بأسئلة الامتحان.'
                : 'Metric-accurate CAD construction, shape composition, and atomic exam question authoring.'}
            </p>
          </div>
        </div>

        <div className="native-segmented flex flex-wrap items-center">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={activeTab === 'studio' ? 'native-seg-active flex items-center gap-1.5' : 'native-seg-idle flex items-center gap-1.5'}
          >
            <Triangle className="w-3.5 h-3.5" />
            {isRtl ? 'الاستوديو والرسم + السؤال' : 'Studio & Question'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className={activeTab === 'bank' ? 'native-seg-active flex items-center gap-1.5' : 'native-seg-idle flex items-center gap-1.5'}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            {isRtl ? `مكتبتي المحفوظة (${savedShapes.length})` : `My Shapes (${savedShapes.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={activeTab === 'guide' ? 'native-seg-active flex items-center gap-1.5' : 'native-seg-idle flex items-center gap-1.5'}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {isRtl ? 'دليل المعلم' : 'Teacher Guide'}
          </button>
        </div>
      </div>

      {/* TAB 1: CAD STUDIO + ATOMIC QUESTION BUILDER */}
      {activeTab === 'studio' && (
        <div className="space-y-5">
          {/* Compact Collapsible Curriculum Presets Bar */}
          <div className="surface-card rounded-2xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  {isRtl
                    ? `مكتبة القوالب الهندسية (${GEOMETRY_PRESETS.length})`
                    : `Geometry Presets (${GEOMETRY_PRESETS.length})`}
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold truncate max-w-[220px]">
                  {shapeTitle}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleLoadPreset('blank_canvas');
                    setCadTool('add_polyline');
                    setShowPresetsDrawer(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isRtl ? 'رسم حر من الصفر' : 'Draw From Scratch'}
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
                  {isRtl ? (showQuickInsertBar ? 'إخفاء الإدراج السريع' : 'إدراج سريع للأشكال (35)') : (showQuickInsertBar ? 'Hide Quick Stamps' : 'Quick Stamps (35)')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPresetsDrawer((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    showPresetsDrawer
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-blue-500'
                  }`}
                >
                  {showPresetsDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  {isRtl ? (showPresetsDrawer ? 'إغلاق معرض القوالب' : 'تصفح القوالب الجاهزة') : (showPresetsDrawer ? 'Close Presets' : 'Browse Presets')}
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
                      placeholder={isRtl ? 'ابحث في القوالب (مماس، تشابه، أويلر، فيفياني...)' : 'Search presets...'}
                      className="ps-8 pe-7 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-64"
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
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'primary', 'preparatory', 'secondary'] as const).map((band) => (
                      <button
                        key={band}
                        type="button"
                        onClick={() => setGradeFilter(band)}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold border whitespace-nowrap ${
                          gradeFilter === band
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {band === 'all'
                          ? `الكل (${GEOMETRY_PRESETS.length})`
                          : band === 'primary'
                          ? 'ابتدائي'
                          : band === 'preparatory'
                          ? 'إعدادي'
                          : 'ثانوي'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category filter strip */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border whitespace-nowrap ${
                        categoryFilter === cat
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {cat === 'all' ? 'كل التصنيفات' : cat}
                    </button>
                  ))}
                </div>

                {/* Horizontal Preset Cards with SVG Mini Preview */}
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {filteredPresets.map((p) => {
                    const isSelected = scene.presetKey === p.key;
                    const previewScene = p.build(numeralMode);
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => handleLoadPreset(p.key)}
                        className={`shrink-0 p-2 rounded-xl border text-start transition-all w-[176px] flex flex-col gap-1.5 ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-600 text-blue-900 dark:text-blue-100'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-blue-300 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="w-full h-[72px] rounded-lg border border-slate-200 bg-white overflow-hidden pointer-events-none">
                          <GeometrySvgRenderer scene={previewScene} className="w-full h-full object-contain" />
                        </div>
                        <div className="text-[11px] font-bold truncate">{isRtl ? p.titleAr : p.titleEn}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{p.category}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Split Workspace: Left 7 Cols = CAD Workbench + Parametric Builder + Inspector, Right 5 Cols = Question Form */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7 space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
                {/* CAD Primary Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'select', label: 'تحريك وتحديد', icon: MousePointer2 },
                        { id: 'add_point', label: 'نقطة', icon: Plus },
                        { id: 'add_segment', label: 'ضلع', icon: Slash },
                        { id: 'add_polyline', label: 'مسار مضلع', icon: Spline },
                        { id: 'add_circle', label: 'دائرة', icon: Circle },
                        { id: 'add_angle', label: 'زاوية', icon: Triangle },
                        { id: 'add_fill', label: 'تظليل', icon: PaintBucket },
                        { id: 'add_label', label: 'نص', icon: Type },
                      ] as const
                    ).map((tool) => {
                      const Icon = tool.icon;
                      const active = cadTool === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            setCadTool(tool.id);
                            setPendingPointIds([]);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {tool.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowBuilderDrawer((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        showBuilderDrawer
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                      }`}
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      منشئ قياسي دقيق
                    </button>
                  </div>

                  {/* Undo / Redo / Fit / Vertex Style / Uniform Black / Numeral / Grid Controls */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={pastScenes.length === 0}
                      onClick={handleUndo}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35"
                      title="تراجع (Ctrl+Z)"
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={futureScenes.length === 0}
                      onClick={handleRedo}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35"
                      title="إعادة (Ctrl+Y)"
                    >
                      <Redo2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => commitSceneChange((prev) => fitAndCenterScene(prev, 28))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      title="توسيط وملاءمة الشكل داخل الإطار"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleLoadPreset('blank_canvas');
                        setCadTool('add_polyline');
                      }}
                      className="px-2 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-[11px] font-bold text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
                      title={isRtl ? 'تفريغ اللوحة والبدء برسم حر من الصفر' : 'Clear canvas and draw from scratch'}
                    >
                      {isRtl ? 'رسم من الصفر' : 'From Scratch'}
                    </button>
                    <button
                      type="button"
                      onClick={() => commitSceneChange((prev) => flipSceneHorizontal(prev))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      title={isRtl ? 'عكس الشكل أفقياً' : 'Flip Horizontal'}
                    >
                      <FlipHorizontal2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => commitSceneChange((prev) => flipSceneVertical(prev))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      title={isRtl ? 'عكس الشكل رأسياً' : 'Flip Vertical'}
                    >
                      <FlipVertical2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => commitSceneChange((prev) => rotateScene90Deg(prev))}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      title={isRtl ? 'تدوير الشكل ٩٠°' : 'Rotate 90°'}
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>
                    <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800">
                      <input
                        type="number"
                        value={customRotateDeg}
                        onChange={(e) => setCustomRotateDeg(Number(e.target.value))}
                        className="w-11 px-1 py-1 text-[11px] font-bold bg-transparent text-center tabular-nums"
                        title={isRtl ? 'زاوية التدوير الحر بالدرجات' : 'Custom rotation angle'}
                      />
                      <button
                        type="button"
                        onClick={() => commitSceneChange((prev) => rotateSceneByAngle(prev, customRotateDeg))}
                        className="px-1.5 py-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 border-s border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                        title={isRtl ? 'تطبيق التدوير بالزاوية المحددة' : 'Rotate by angle'}
                      >
                        °↻
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleCycleVertexStyle}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
                      title="تبديل نمط نقاط الرؤوس (واضحة / دقيقة / مخفية)"
                    >
                      {(scene.vertexStyle || 'normal') === 'normal'
                        ? 'رؤوس: عادية'
                        : scene.vertexStyle === 'subtle'
                        ? 'رؤوس: دقيقة'
                        : 'رؤوس: حروف فقط'}
                    </button>
                    <button
                      type="button"
                      onClick={handleNormalizeInkBlack}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                      title="توحيد لون جميع الأضلاع والدوائر والزوايا بالأسود الرسمي للامتحانات"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      توحيد الأسود
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const anyAuto = scene.segments.some((s) => s.showAutoLength);
                        commitSceneChange((prev) => ({
                          ...prev,
                          segments: prev.segments.map((s) => ({
                            ...s,
                            showAutoLength: !anyAuto,
                          })),
                        }));
                        notify(
                          !anyAuto
                            ? isRtl
                              ? 'تم إظهار الأطوال المحسوبة تلقائياً للأضلاع.'
                              : 'Auto side lengths enabled.'
                            : isRtl
                            ? 'تم إخفاء الأطوال التلقائية للأضلاع.'
                            : 'Auto side lengths hidden.',
                          'info'
                        );
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        scene.segments.some((s) => s.showAutoLength)
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 text-blue-700 dark:text-blue-300'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                      title={isRtl ? 'إظهار أو إخفاء أطوال جميع الأضلاع تلقائياً' : 'Toggle auto lengths on all segments'}
                    >
                      أطوال تلقائية
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleNumeralMode(numeralMode === 'arabic_indic' ? 'western' : 'arabic_indic')
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
                    >
                      {numeralMode === 'arabic_indic' ? '٠١٢٣' : '0123'}
                    </button>
                    <button
                      type="button"
                      onClick={() => commitSceneChange((prev) => ({ ...prev, showGrid: !prev.showGrid }))}
                      className={`p-1.5 rounded-lg border text-xs ${
                        scene.showGrid
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                      title="إظهار / إخفاء الشبكة"
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSnapToGrid((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        snapToGrid
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      محاذاة
                    </button>
                    <button
                      type="button"
                      onClick={() => setSnapStep((s) => (s === 10 ? 20 : s === 20 ? 25 : 10))}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 tabular-nums"
                      title={isRtl ? 'تغيير خطوة التقريب على الشبكة (10 / 20 / 25)' : 'Grid snap interval'}
                    >
                      {snapStep}px
                    </button>
                    <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shrink-0">
                      {[
                        { c: '#0f172a', title: 'أسود رسمي' },
                        { c: '#1d4ed8', title: 'أزرق هندسي' },
                        { c: '#059669', title: 'أخضر' },
                        { c: '#b91c1c', title: 'أحمر' },
                      ].map((sw) => (
                        <button
                          key={sw.c}
                          type="button"
                          onClick={() => setActiveDrawColor(sw.c)}
                          title={sw.title}
                          style={{ backgroundColor: sw.c }}
                          className={`w-3.5 h-3.5 rounded-full transition-transform ${
                            activeDrawColor === sw.c ? 'ring-2 ring-offset-1 ring-blue-500 scale-110' : 'opacity-75 hover:opacity-100'
                          }`}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setActiveDrawStyle((st) => (st === 'solid' ? 'dashed' : 'solid'))}
                        className="ms-1 px-1.5 py-0.5 rounded text-[10px] font-bold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
                        title={isRtl ? 'نوع خط الرسم الجديد (متصل / متقطع)' : 'Toggle solid / dashed draw stroke'}
                      >
                        {activeDrawStyle === 'solid' ? '— متصل' : '┈ متقطع'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSnap15Deg((v) => !v)}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        snap15Deg
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-400 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                      title={isRtl ? 'قفل زوايا الرسم بمضاعفات ١٥° (أو اضغط Shift)' : 'Snap segment angles to 15° steps'}
                    >
                      ١٥°
                    </button>
                    {(selectedPointId || selectedSegmentId || selectedCircleId || selectedAngleId || selectedLabelId) && (
                      <div className="flex items-center gap-1">
                        {(selectedPointId || selectedLabelId) && (
                          <button
                            type="button"
                            onClick={handleDuplicateSelected}
                            className="px-2 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-[11px] font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1 whitespace-nowrap shrink-0"
                            title={isRtl ? 'نسخ العنصر المحدد' : 'Duplicate selected'}
                          >
                            <Copy className="w-3.5 h-3.5" />
                            نسخ
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDeleteSelected}
                          className="px-2 py-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-[11px] font-bold text-red-700 dark:text-red-300 flex items-center gap-1 whitespace-nowrap shrink-0"
                          title={isRtl ? 'حذف العنصر المحدد (Delete)' : 'Delete selected element'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف المحدد
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Toggleable 1-Click Quick Shape Stamps Drawer (Collapsed by default so screen stays clean) */}
                {showQuickInsertBar && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-bold text-slate-700 dark:text-slate-200 me-1 whitespace-nowrap shrink-0">
                        {isRtl ? 'إدراج سريع:' : 'Quick Stamps:'}
                      </span>
                      <div className="relative me-1">
                        <Search className="w-3 h-3 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2 pointer-events-none" />
                        <input
                          type="text"
                          value={stampSearch}
                          onChange={(e) => setStampSearch(e.target.value)}
                          placeholder={isRtl ? 'فلتر الأشكال...' : 'Filter stamps...'}
                          className="ps-6 pe-5 py-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] w-32"
                        />
                        {stampSearch && (
                          <button
                            type="button"
                            onClick={() => setStampSearch('')}
                            className="absolute top-1/2 -translate-y-1/2 end-1.5 text-slate-400 hover:text-slate-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      {(
                        [
                          { kind: 'triangle', ar: '+ مثلث', en: '+ Triangle' },
                          { kind: 'right_triangle', ar: '+ قائم', en: '+ Right △' },
                          { kind: 'equilateral_triangle', ar: '+ متساوي الأضلاع', en: '+ Equilat △' },
                          { kind: 'isosceles_triangle', ar: '+ متساوي الساقين', en: '+ Isosc △' },
                          { kind: 'altitudes_triangle', ar: '+ مثلث وارتفاعه', en: '+ Altitude △' },
                          { kind: 'triangle_medians', ar: '+ مثلث بمتوسطاته', en: '+ Medians △' },
                          { kind: 'similar_triangles_nested', ar: '+ مثلثان متشابهان', en: '+ Similar △' },
                          { kind: 'square', ar: '+ مربع', en: '+ Square' },
                          { kind: 'rectangle', ar: '+ مستطيل', en: '+ Rect' },
                          { kind: 'rhombus', ar: '+ معين', en: '+ Rhombus' },
                          { kind: 'parallelogram', ar: '+ متوازي', en: '+ Parallel' },
                          { kind: 'trapezoid', ar: '+ شبه منحرف', en: '+ Trapezoid' },
                          { kind: 'kite', ar: '+ طائرة ورقية', en: '+ Kite' },
                          { kind: 'pentagon', ar: '+ خماسي', en: '+ Pentagon' },
                          { kind: 'hexagon', ar: '+ سداسي', en: '+ Hexagon' },
                          { kind: 'octagon', ar: '+ ثماني', en: '+ Octagon' },
                          { kind: 'circle', ar: '+ دائرة', en: '+ Circle' },
                          { kind: 'concentric_circles', ar: '+ متحدتا المركز', en: '+ Concentric' },
                          { kind: 'tangent_circles', ar: '+ دائرتان متماستان', en: '+ Tangent ◯◯' },
                          { kind: 'circle_chord_center', ar: '+ دائرة ووتر وعمود', en: '+ Chord⊥' },
                          { kind: 'parallel_chords_circle', ar: '+ وتران متوازيان', en: '+ ∥ Chords' },
                          { kind: 'inscribed_central_angles', ar: '+ محيطية ومركزية', en: '+ Central/Inscribed' },
                          { kind: 'circle_inscribed_square', ar: '+ مربع داخل دائرة', en: '+ Square in ◯' },
                          { kind: 'parallel_transversal', ar: '+ توازي وقاطع', en: '+ Parallel Cut' },
                          { kind: 'intersecting_lines', ar: '+ متقاطعان', en: '+ Intersect X' },
                          { kind: 'angle_pair', ar: '+ زاوية', en: '+ Angle' },
                          { kind: 'line_segment', ar: '+ قطعة مستقيمة', en: '+ Segment' },
                          { kind: 'ray', ar: '+ شعاع ↗', en: '+ Ray ↗' },
                          { kind: 'number_line', ar: '+ خط أعداد', en: '+ Number Line' },
                          { kind: 'right_angle_axes', ar: '+ محوران متعامدان', en: '+ ⊥ Axes' },
                          { kind: 'coordinate_axes', ar: '+ شبكة إحداثيات س ص', en: '+ XY Plane' },
                          { kind: 'cyclic_quad', ar: '+ رباعي دائري', en: '+ Cyclic Quad' },
                          { kind: 'tangent_chord_circle', ar: '+ مماس ووتر', en: '+ Tangent & Chord' },
                          { kind: 'elevation_triangle', ar: '+ زاوية ارتفاع', en: '+ Elevation △' },
                          { kind: 'sector_arc', ar: '+ قطاع دائري', en: '+ Sector Arc' },
                        ] as const
                      )
                        .filter((st) => {
                          const q = stampSearch.trim().toLowerCase();
                          if (!q) return true;
                          return st.ar.toLowerCase().includes(q) || st.en.toLowerCase().includes(q);
                        })
                        .map((st) => (
                        <button
                          key={st.kind}
                          type="button"
                          onClick={() => handleQuickStamp(st.kind)}
                          className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-300 font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
                        >
                          {isRtl ? st.ar : st.en}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleInsertQuickTextBox(true)}
                        className="px-2 py-1 rounded-md border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 font-bold text-blue-800 dark:text-blue-200 whitespace-nowrap shrink-0 hover:bg-blue-100"
                      >
                        {isRtl ? '+ مربع نص بإطار' : '+ Framed Text Box'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertQuickTextBox(false)}
                        className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 hover:border-blue-400"
                      >
                        {isRtl ? '+ نص حر بدون إطار' : '+ Frameless Text'}
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0">
                        <input
                          type="checkbox"
                          checked={stampCompose}
                          onChange={(e) => setStampCompose(e.target.checked)}
                          className="accent-blue-700"
                        />
                        {isRtl ? 'دمج فوق الحالي' : 'Compose on Canvas'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowQuickInsertBar(false)}
                        className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        {isRtl ? 'إخفاء' : 'Hide'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Smart Triangle & Euclidean Auto-Constructions Strip */}
                {scene.points.filter((p) => !p.hidden).length >= 3 && (
                  <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900 text-[11px]">
                    <span className="font-bold text-blue-800 dark:text-blue-300 me-1 whitespace-nowrap">
                      {isRtl ? 'إنشاءات إقليدية ذكية (أول ٣ رؤوس):' : 'Smart Euclidean:'}
                    </span>
                    {(() => {
                      const vis = scene.points.filter((p) => !p.hidden);
                      const [p1, p2, p3] = vis;
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              commitSceneChange((prev) =>
                                addTriangleCircumcircle(prev, p1.id, p2.id, p3.id, letterSet)
                              )
                            }
                            className="px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 whitespace-nowrap"
                          >
                            + دائرة محيطة (خارجية)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              commitSceneChange((prev) =>
                                addTriangleIncircle(prev, p1.id, p2.id, p3.id, letterSet)
                              )
                            }
                            className="px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 whitespace-nowrap"
                          >
                            + دائرة داخلة
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              commitSceneChange((prev) =>
                                addTriangleCentroidMedians(prev, p1.id, p2.id, p3.id, letterSet)
                              )
                            }
                            className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-700 dark:text-slate-200 hover:border-blue-500 whitespace-nowrap"
                          >
                            + متوسطات ونقطة التلاقي
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              commitSceneChange((prev) =>
                                addTriangleAltitudesOrthocenter(prev, p1.id, p2.id, p3.id, letterSet)
                              )
                            }
                            className="px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 whitespace-nowrap"
                          >
                            + ارتفاعات وملتقى
                          </button>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Parametric Shape & Polar Ray Drawer */}
                {showBuilderDrawer && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'sss', label: 'مثلث (٣ أضلاع)' },
                            { id: 'sas', label: 'مثلث (ضلعان وزاوية)' },
                            { id: 'rect', label: 'مستطيل / مربع' },
                            { id: 'poly', label: 'مضلع منتظم' },
                            { id: 'cir', label: 'دائرة بنصف قطر' },
                            { id: 'polar', label: 'شعاع بطول وزاوية من نقطة' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setBuilderMode(m.id)}
                            className={`px-2.5 py-1 rounded-md font-bold border whitespace-nowrap shrink-0 flex items-center gap-1 ${
                              builderMode === m.id
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                      {builderMode !== 'polar' && (
                        <label className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={composeOnCanvas}
                            onChange={(e) => setComposeOnCanvas(e.target.checked)}
                            className="accent-emerald-700"
                          />
                          دمج فوق الرسم الحالي
                        </label>
                      )}
                    </div>

                    <div className="flex flex-wrap items-end gap-2.5">
                      {builderMode === 'sss' && (
                        <>
                          <label className="space-y-1">
                            <span className="font-bold block">الضلع الأول ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={sssA}
                              onChange={(e) => setSssA(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">الضلع الثاني ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={sssB}
                              onChange={(e) => setSssB(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">الضلع الثالث ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={sssC}
                              onChange={(e) => setSssC(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                        </>
                      )}

                      {builderMode === 'sas' && (
                        <>
                          <label className="space-y-1">
                            <span className="font-bold block">القاعدة ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={sasSide1}
                              onChange={(e) => setSasSide1(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">الزاوية (°)</span>
                            <input
                              type="number"
                              min={5}
                              max={175}
                              value={sasDeg}
                              onChange={(e) => setSasDeg(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">الضلع الثاني ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={sasSide2}
                              onChange={(e) => setSasSide2(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                        </>
                      )}

                      {builderMode === 'rect' && (
                        <>
                          <label className="space-y-1">
                            <span className="font-bold block">العرض ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={1}
                              step={0.5}
                              value={rectW}
                              onChange={(e) => setRectW(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">الارتفاع ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={1}
                              step={0.5}
                              value={rectH}
                              onChange={(e) => setRectH(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                        </>
                      )}

                      {builderMode === 'poly' && (
                        <>
                          <label className="space-y-1">
                            <span className="font-bold block">عدد الأضلاع</span>
                            <input
                              type="number"
                              min={3}
                              max={10}
                              value={polySides}
                              onChange={(e) => setPolySides(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">نصف قطر الدائرة المحيطة</span>
                            <input
                              type="number"
                              min={1}
                              step={0.5}
                              value={polyRadius}
                              onChange={(e) => setPolyRadius(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                        </>
                      )}

                      {builderMode === 'cir' && (
                        <label className="space-y-1">
                          <span className="font-bold block">نصف القطر الدقيق ({scene.unitLabel || 'سم'})</span>
                          <input
                            type="number"
                            min={0.5}
                            max={8}
                            step={0.5}
                            value={cirRadius}
                            onChange={(e) => setCirRadius(Number(e.target.value))}
                            className="w-28 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </label>
                      )}

                      {builderMode === 'polar' && (
                        <>
                          <div className="space-y-1">
                            <span className="font-bold block">نقطة الانطلاق</span>
                            <div className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold">
                              {(selectedPoint || scene.points[0]) ? (selectedPoint || scene.points[0]).label : 'اختر نقطة'}
                            </div>
                          </div>
                          <label className="space-y-1">
                            <span className="font-bold block">الطول ({scene.unitLabel || 'سم'})</span>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              value={polarLen}
                              onChange={(e) => setPolarLen(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-bold block">الزاوية (°)</span>
                            <input
                              type="number"
                              min={0}
                              max={359}
                              value={polarDeg}
                              onChange={(e) => setPolarDeg(Number(e.target.value))}
                              className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </label>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleBuildParametricShape}
                        className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                      >
                        تنفيذ الرسم بدقة
                      </button>
                    </div>
                  </div>
                )}

                {/* Contextual Hint for Active CAD Tool */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-slate-800/70 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-700 dark:text-slate-200 font-medium">
                    {cadTool === 'select' &&
                      'انقر على أي ضلع أو دائرة أو زاوية لتعديلها، أو اسحب أي رأس أو تسمية حرة مباشرة فوق اللوحة.'}
                    {cadTool === 'add_point' && 'انقر في أي مكان باللوحة لإضافة نقطة هندسية جديدة.'}
                    {cadTool === 'add_segment' &&
                      (pendingPointIds.length === 0
                        ? 'اختر نقطة البداية أو انقر مباشرة على اللوحة لإنشاء نقطة ووصلها.'
                        : 'الآن اختر النقطة الثانية (أو انقر على اللوحة) لإتمام الضلع.')}
                    {cadTool === 'add_polyline' &&
                      (pendingPointIds.length === 0
                        ? 'انقر متتابعاً لرسم مضلع أو مسار حر من الصفر مع معاينة الطول والزاوية لحظياً.'
                        : `نقاط المسار الحالية: ${pendingPointIds.length}. انقر على نقطة البداية لإغلاق المضلع، أو اضغط «إنهاء المسار».`)}
                    {cadTool === 'add_circle' &&
                      (pendingPointIds.length === 0
                        ? 'انقر لوضع مركز الدائرة، ثم حرّك المؤشر وانقر لتحديد نصف القطر مباشرة على اللوحة.'
                        : 'حرّك المؤشر لتحديد نصف القطر المطلوب ثم انقر لإتمام رسم الدائرة.')}
                    {cadTool === 'add_angle' &&
                      `اختر 3 نقاط بالترتيب (طرف أول ← رأس الزاوية ← طرف ثانٍ). المختار حالياً: ${pendingPointIds.length} / 3`}
                    {cadTool === 'add_fill' &&
                      `انقر على رؤوس المضلع بالترتيب لتظليله (${pendingPointIds.length} نقاط محددة).`}
                    {cadTool === 'add_label' && 'اكتب النص بالأسفل ثم انقر في المكان المطلوب على اللوحة لوضعه.'}
                  </span>
                  {cadTool === 'add_polyline' && pendingPointIds.length >= 2 && (
                    <div className="flex items-center gap-1.5">
                      {pendingPointIds.length >= 3 && (
                        <button
                          type="button"
                          onClick={() => handlePointClick(pendingPointIds[0])}
                          className="px-2.5 py-1 rounded-md bg-emerald-700 text-white font-bold whitespace-nowrap"
                        >
                          إغلاق كمضلع ({pendingPointIds.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPointIds([]);
                          setCadTool('select');
                        }}
                        className="px-2.5 py-1 rounded-md bg-blue-700 text-white font-bold whitespace-nowrap"
                      >
                        إنهاء المسار
                      </button>
                    </div>
                  )}
                  {cadTool === 'add_fill' && pendingPointIds.length >= 3 && (
                    <button
                      type="button"
                      onClick={commitPolygonFill}
                      className="px-2.5 py-1 rounded-md bg-blue-700 text-white font-bold"
                    >
                      تطبيق التظليل ({pendingPointIds.length})
                    </button>
                  )}
                  {cadTool === 'add_label' && (
                    <input
                      type="text"
                      value={customLabelInput}
                      onChange={(e) => setCustomLabelInput(e.target.value)}
                      placeholder="نص التسمية..."
                      className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs w-40"
                    />
                  )}
                </div>

                {/* Inline On-Canvas Quick-Edit Bar (Triggered by Double-Click on any Symbol, Length, Angle, or Label) */}
                {quickEditTarget && (
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                      <span className="font-bold text-blue-900 dark:text-blue-200 whitespace-nowrap">
                        {quickEditTarget.kind === 'point'
                          ? 'تعديل رمز الرأس:'
                          : quickEditTarget.kind === 'segment'
                          ? 'تعديل نص وطول الضلع:'
                          : quickEditTarget.kind === 'angle'
                          ? 'تعديل نص وقياس الزاوية:'
                          : quickEditTarget.kind === 'circle'
                          ? 'تعديل نص ونصف قطر الدائرة:'
                          : 'تعديل النص الحر:'}
                      </span>
                      <input
                        type="text"
                        autoFocus
                        value={quickEditTarget.text}
                        onChange={(e) =>
                          setQuickEditTarget((prev) => (prev ? { ...prev, text: e.target.value } : null))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setQuickEditTarget(null);
                          } else if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = quickEditTarget.text;
                            if (quickEditTarget.kind === 'point') {
                              updatePoint(quickEditTarget.id, { label: val });
                            } else if (quickEditTarget.kind === 'segment') {
                              commitSceneChange((prev) => ({
                                ...prev,
                                segments: prev.segments.map((s) =>
                                  s.id === quickEditTarget.id
                                    ? { ...s, label: val, showAutoLength: false }
                                    : s
                                ),
                              }));
                            } else if (quickEditTarget.kind === 'angle') {
                              commitSceneChange((prev) => ({
                                ...prev,
                                angles: prev.angles.map((a) =>
                                  a.id === quickEditTarget.id
                                    ? { ...a, label: val, showAutoMeasure: false, isRight: false }
                                    : a
                                ),
                              }));
                            } else if (quickEditTarget.kind === 'circle') {
                              commitSceneChange((prev) => ({
                                ...prev,
                                circles: prev.circles.map((c) =>
                                  c.id === quickEditTarget.id ? { ...c, label: val } : c
                                ),
                              }));
                            } else if (quickEditTarget.kind === 'label') {
                              commitSceneChange((prev) => ({
                                ...prev,
                                labels: prev.labels.map((l) =>
                                  l.id === quickEditTarget.id ? { ...l, text: val } : l
                                ),
                              }));
                            }
                            setQuickEditTarget(null);
                          }
                        }}
                        placeholder="أدخل الرقم أو الرمز..."
                        className="px-2.5 py-1 rounded-lg border border-blue-400 bg-white dark:bg-slate-900 font-bold w-36"
                      />
                      {(quickEditTarget.kind === 'segment' ||
                        quickEditTarget.kind === 'angle' ||
                        quickEditTarget.kind === 'circle') && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step={0.5}
                            value={quickEditTarget.numericVal ?? ''}
                            onChange={(e) =>
                              setQuickEditTarget((prev) =>
                                prev ? { ...prev, numericVal: e.target.value } : null
                              )
                            }
                            className="w-20 px-2 py-1 rounded-lg border border-emerald-400 bg-white dark:bg-slate-900 font-bold tabular-nums"
                            title="تغيير البعد الحقيقي على الرسم"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const num = Number(quickEditTarget.numericVal);
                              if (!Number.isFinite(num) || num <= 0) return;
                              if (quickEditTarget.kind === 'segment') {
                                commitSceneChange((prev) =>
                                  resizeSegmentToExactLength(prev, quickEditTarget.id, num, 'from', true)
                                );
                              } else if (quickEditTarget.kind === 'angle' && num < 179) {
                                commitSceneChange((prev) =>
                                  setAngleExactDegrees(prev, quickEditTarget.id, num, 'c', true)
                                );
                              } else if (quickEditTarget.kind === 'circle') {
                                commitSceneChange((prev) =>
                                  setCircleRadiusInUnits(prev, quickEditTarget.id, num, true)
                                );
                              }
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                          >
                            {quickEditTarget.kind === 'angle' ? 'تدوير°' : 'ضبط القياس'}
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const val = quickEditTarget.text;
                          if (quickEditTarget.kind === 'point') {
                            updatePoint(quickEditTarget.id, { label: val });
                          } else if (quickEditTarget.kind === 'segment') {
                            commitSceneChange((prev) => ({
                              ...prev,
                              segments: prev.segments.map((s) =>
                                s.id === quickEditTarget.id
                                  ? { ...s, label: val, showAutoLength: false }
                                  : s
                              ),
                            }));
                          } else if (quickEditTarget.kind === 'angle') {
                            commitSceneChange((prev) => ({
                              ...prev,
                              angles: prev.angles.map((a) =>
                                a.id === quickEditTarget.id
                                  ? { ...a, label: val, showAutoMeasure: false, isRight: false }
                                  : a
                              ),
                            }));
                          } else if (quickEditTarget.kind === 'circle') {
                            commitSceneChange((prev) => ({
                              ...prev,
                              circles: prev.circles.map((c) =>
                                c.id === quickEditTarget.id ? { ...c, label: val } : c
                              ),
                            }));
                          } else if (quickEditTarget.kind === 'label') {
                            commitSceneChange((prev) => ({
                              ...prev,
                              labels: prev.labels.map((l) =>
                                l.id === quickEditTarget.id ? { ...l, text: val } : l
                              ),
                            }));
                          }
                          setQuickEditTarget(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
                      >
                        تطبيق النص
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuickEditTarget(null)}
                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold"
                    >
                      إغلاق
                    </button>
                  </div>
                )}

                {/* Selected Label / Text Box Live Styling Strip */}
                {(selectedLabel || selectedSegment || selectedAngle || selectedCircle || selectedPoint) && (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {selectedLabel ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {isRtl ? 'مربع النص المحدد:' : 'Selected Text Box:'}
                          </span>
                          <select
                            value={selectedLabel.boxStyle || 'none'}
                            onChange={(e) =>
                              handleUpdateLabelInline(selectedLabel.id, {
                                boxStyle: e.target.value as 'none' | 'solid' | 'dashed',
                              })
                            }
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-bold"
                          >
                            <option value="none">{isRtl ? 'بدون إطار' : 'No Frame'}</option>
                            <option value="solid">{isRtl ? 'إطار متصل' : 'Solid Frame'}</option>
                            <option value="dashed">{isRtl ? 'إطار متقطع' : 'Dashed Frame'}</option>
                          </select>
                          <div className="flex items-center gap-1" title={isRtl ? 'لون الإطار' : 'Border color'}>
                            <span className="text-[10px] text-slate-500">{isRtl ? 'إطار:' : 'Border:'}</span>
                            {['#ffffff', '#0f172a', '#94a3b8', '#1d4ed8', '#b91c1c', '#047857'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() =>
                                  handleUpdateLabelInline(selectedLabel.id, {
                                    borderColor: c,
                                    boxStyle:
                                      selectedLabel.boxStyle === 'none' || !selectedLabel.boxStyle
                                        ? 'solid'
                                        : selectedLabel.boxStyle,
                                  })
                                }
                                style={{ backgroundColor: c }}
                                className={`w-4 h-4 rounded-sm border ${
                                  (selectedLabel.borderColor || '#0f172a') === c
                                    ? 'ring-2 ring-blue-500 border-blue-600'
                                    : 'border-slate-400'
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-1" title={isRtl ? 'خلفية المربع' : 'Fill color'}>
                            <span className="text-[10px] text-slate-500">{isRtl ? 'خلفية:' : 'Fill:'}</span>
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
                                  handleUpdateLabelInline(selectedLabel.id, {
                                    bgColor: bg.val,
                                    color:
                                      bg.val === '#0f172a'
                                        ? '#ffffff'
                                        : selectedLabel.color === '#ffffff'
                                        ? '#0f172a'
                                        : selectedLabel.color || '#0f172a',
                                  })
                                }
                                style={{ backgroundColor: bg.val === 'transparent' ? undefined : bg.val }}
                                className={`w-4 h-4 rounded-sm border text-[9px] font-bold flex items-center justify-center ${
                                  (selectedLabel.bgColor || 'transparent') === bg.val
                                    ? 'ring-2 ring-blue-500 border-blue-600'
                                    : 'border-slate-400'
                                }`}
                              >
                                {bg.lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openLabelEditorModal(selectedLabel)}
                          className="px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-bold text-[11px] whitespace-nowrap"
                        >
                          {isRtl ? 'تحرير النص والألوان' : 'Edit Text Box'}
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                        <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                          {isRtl
                            ? 'اسحب أي رقم طول أو زاوية أو حرف رأس بحرية بالماوس أو اللمس لتحريكه بعيداً عن الشكل.'
                            : 'Drag any length, angle, circle caption, or vertex letter freely with mouse or touch.'}
                        </span>
                        <button
                          type="button"
                          onClick={handleResetSelectedLabelPosition}
                          className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-[11px] text-slate-700 dark:text-slate-200 whitespace-nowrap"
                        >
                          {isRtl ? 'إعادة موضع النص المحدد' : 'Reset Label Position'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Empty Canvas Fast From-Scratch Launchpad */}
                {scene.points.length === 0 && scene.circles.length === 0 && scene.labels.length === 0 && (
                  <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-blue-900 dark:text-blue-200">
                        {isRtl
                          ? 'لوحة فارغة جاهزة للرسم من الصفر — اختر أسلوب البدء السريع:'
                          : 'Blank Canvas Ready — Pick a Fast From-Scratch Starter:'}
                      </span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-400">
                        {isRtl ? 'انقر متتابعاً على اللوحة لإتمام أي مسار أو ضلع' : 'Click sequentially on canvas to place vertices'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPointIds([]);
                          setCadTool('add_polyline');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
                      >
                        {isRtl ? 'رسم مضلع حر (نقر متتابع)' : 'Free Polygon / Polyline'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPointIds([]);
                          setCadTool('add_segment');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-blue-500 whitespace-nowrap"
                      >
                        {isRtl ? 'رسم ضلع بسحب أو نقطتين' : 'Draw Segment'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingPointIds([]);
                          setCadTool('add_circle');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-blue-500 whitespace-nowrap"
                      >
                        {isRtl ? 'رسم دائرة (مركز + نصف قطر)' : 'Draw Circle'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStamp('coordinate_axes')}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-blue-500 whitespace-nowrap"
                      >
                        {isRtl ? '+ محاور س ص' : '+ XY Axes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickStamp('right_triangle')}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold hover:border-blue-500 whitespace-nowrap"
                      >
                        {isRtl ? '+ مثلث قائم' : '+ Right Triangle'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBuilderDrawer(true)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                      >
                        {isRtl ? 'إنشاء بأطوال وزوايا دقيقة' : 'Exact Length/Angle Builder'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Live Euclidean Measurements Ribbon */}
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 font-bold text-blue-950 dark:text-blue-100 tabular-nums">
                    <Ruler className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>{isRtl ? geoAnalysis.summaryAr : geoAnalysis.summaryEn}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const readout = isRtl ? geoAnalysis.summaryAr : geoAnalysis.summaryEn;
                      setModelAnswerHtml((prev) => (prev ? `${prev}<p>${readout}</p>` : `<p>${readout}</p>`));
                      notify(isRtl ? 'تم نسخ القياسات والمحيط والمساحة لنموذج الإجابة' : 'Copied geometry measurements to Model Answer', 'success');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3 h-3" />
                    {isRtl ? 'نسخ القياسات لنموذج الإجابة' : 'Copy Measurements'}
                  </button>
                </div>

                {/* Live Interactive SVG Canvas */}
                <div
                  className="border-2 border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white touch-none"
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  onPointerLeave={() => {
                    handleCanvasPointerUp();
                    dragDrawRef.current = null;
                    setHoverCoords(null);
                    setSnapGuides(null);
                  }}
                >
                  <GeometrySvgRenderer
                    scene={scene}
                    svgRef={svgRef}
                    interactive={true}
                    selectedPointId={selectedPointId}
                    selectedSegmentId={inspectorTab === 'segments' ? selectedSegment?.id : null}
                    selectedCircleId={inspectorTab === 'circles' ? selectedCircle?.id : null}
                    selectedAngleId={inspectorTab === 'angles' ? selectedAngle?.id : null}
                    selectedLabelId={selectedLabelId}
                    onPointPointerDown={(ptId) => {
                      setSelectedPointId(ptId);
                      setSelectedLabelId(null);
                      if (cadTool === 'select') {
                        dragSnapshotRef.current = cloneScene(scene);
                        setDraggingPointId(ptId);
                      } else if ((cadTool === 'add_segment' || cadTool === 'add_circle') && pendingPointIds.length === 0) {
                        const pt = scene.points.find((p) => p.id === ptId);
                        if (pt) {
                          dragSnapshotRef.current = cloneScene(scene);
                          setPendingPointIds([ptId]);
                          dragDrawRef.current = {
                            tool: cadTool,
                            startPtId: ptId,
                            startX: pt.x,
                            startY: pt.y,
                          };
                          setHoverCoords({ x: pt.x, y: pt.y });
                        }
                      }
                    }}
                    onPointLabelPointerDown={(ptId, e) => {
                      if (cadTool !== 'select') return;
                      const pt = scene.points.find((p) => p.id === ptId);
                      if (!pt) return;
                      const cur = getRawSvgCoords(e.clientX, e.clientY);
                      dragSnapshotRef.current = cloneScene(scene);
                      setSelectedPointId(ptId);
                      setSelectedLabelId(null);
                      setInspectorTab('points');
                      setDraggingTextOffset({
                        kind: 'pointLabel',
                        id: ptId,
                        startSvgX: cur.x,
                        startSvgY: cur.y,
                        origDx: pt.labelDx ?? 0,
                        origDy: pt.labelDy ?? -12,
                      });
                    }}
                    onPointClick={(ptId) => {
                      if (suppressNextClickRef.current) {
                        suppressNextClickRef.current = false;
                        return;
                      }
                      handlePointClick(ptId);
                    }}
                    onPointDoubleClick={(ptId) => {
                      const pt = scene.points.find((p) => p.id === ptId);
                      if (!pt) return;
                      setSelectedPointId(ptId);
                      setInspectorTab('points');
                      setQuickEditTarget({ kind: 'point', id: ptId, text: pt.label });
                    }}
                    onSegmentClick={(segId) => {
                      if (cadTool === 'select') {
                        setSelectedSegmentId(segId);
                        setSelectedLabelId(null);
                        setInspectorTab('segments');
                      }
                    }}
                    onSegmentDoubleClick={(segId) => {
                      const seg = scene.segments.find((s) => s.id === segId);
                      if (!seg) return;
                      const p1 = scene.points.find((p) => p.id === seg.fromId);
                      const p2 = scene.points.find((p) => p.id === seg.toId);
                      const autoLen = p1 && p2 ? String(computeScaledLength(p1, p2, scene)) : '';
                      setSelectedSegmentId(segId);
                      setInspectorTab('segments');
                      setQuickEditTarget({ kind: 'segment', id: segId, text: seg.label ?? '', numericVal: autoLen });
                    }}
                    onSegmentLabelPointerDown={(segId, e) => {
                      if (cadTool !== 'select') return;
                      const seg = scene.segments.find((s) => s.id === segId);
                      if (!seg) return;
                      const cur = getRawSvgCoords(e.clientX, e.clientY);
                      dragSnapshotRef.current = cloneScene(scene);
                      setSelectedSegmentId(segId);
                      setSelectedLabelId(null);
                      setInspectorTab('segments');
                      setDraggingTextOffset({
                        kind: 'segmentLabel',
                        id: segId,
                        startSvgX: cur.x,
                        startSvgY: cur.y,
                        origDx: seg.labelDx ?? 0,
                        origDy: seg.labelDy ?? 0,
                      });
                    }}
                    onCircleClick={(cirId) => {
                      if (cadTool === 'select') {
                        setSelectedCircleId(cirId);
                        setSelectedLabelId(null);
                        setInspectorTab('circles');
                      }
                    }}
                    onCircleDoubleClick={(cirId) => {
                      const cir = scene.circles.find((c) => c.id === cirId);
                      if (!cir) return;
                      const rU = String(Math.round(cir.radius * (scene.scaleUnitPerPx || 0.04) * 10) / 10);
                      setSelectedCircleId(cirId);
                      setInspectorTab('circles');
                      setQuickEditTarget({ kind: 'circle', id: cirId, text: cir.label ?? '', numericVal: rU });
                    }}
                    onCircleLabelPointerDown={(cirId, e) => {
                      if (cadTool !== 'select') return;
                      const cir = scene.circles.find((c) => c.id === cirId);
                      if (!cir) return;
                      const cur = getRawSvgCoords(e.clientX, e.clientY);
                      dragSnapshotRef.current = cloneScene(scene);
                      setSelectedCircleId(cirId);
                      setSelectedLabelId(null);
                      setInspectorTab('circles');
                      setDraggingTextOffset({
                        kind: 'circleLabel',
                        id: cirId,
                        startSvgX: cur.x,
                        startSvgY: cur.y,
                        origDx: cir.labelDx ?? 0,
                        origDy: cir.labelDy ?? 0,
                      });
                    }}
                    onCircleRadiusPointerDown={(cirId) => {
                      dragSnapshotRef.current = cloneScene(scene);
                      setDraggingCircleId(cirId);
                      setSelectedCircleId(cirId);
                      setInspectorTab('circles');
                    }}
                    onAngleClick={(angId) => {
                      if (cadTool === 'select') {
                        setSelectedAngleId(angId);
                        setSelectedLabelId(null);
                        setInspectorTab('angles');
                      }
                    }}
                    onAngleDoubleClick={(angId) => {
                      const ang = scene.angles.find((a) => a.id === angId);
                      if (!ang) return;
                      const a = scene.points.find((p) => p.id === ang.aId);
                      const v = scene.points.find((p) => p.id === ang.vertexId);
                      const c = scene.points.find((p) => p.id === ang.cId);
                      const deg = a && v && c ? String(computeAngleDegrees(a, v, c)) : '60';
                      setSelectedAngleId(angId);
                      setInspectorTab('angles');
                      setQuickEditTarget({ kind: 'angle', id: angId, text: ang.label ?? '', numericVal: deg });
                    }}
                    onAngleLabelPointerDown={(angId, e) => {
                      if (cadTool !== 'select') return;
                      const ang = scene.angles.find((a) => a.id === angId);
                      if (!ang) return;
                      const cur = getRawSvgCoords(e.clientX, e.clientY);
                      dragSnapshotRef.current = cloneScene(scene);
                      setSelectedAngleId(angId);
                      setSelectedLabelId(null);
                      setInspectorTab('angles');
                      setDraggingTextOffset({
                        kind: 'angleLabel',
                        id: angId,
                        startSvgX: cur.x,
                        startSvgY: cur.y,
                        origDx: ang.labelDx ?? 0,
                        origDy: ang.labelDy ?? 0,
                      });
                    }}
                    onLabelPointerDown={(lblId) => {
                      if (cadTool === 'select') {
                        dragSnapshotRef.current = cloneScene(scene);
                        setDraggingLabelId(lblId);
                        setSelectedLabelId(lblId);
                        setSelectedPointId(null);
                        setInspectorTab('labels');
                      }
                    }}
                    onLabelClick={(lblId) => {
                      if (cadTool === 'select') {
                        setSelectedLabelId(lblId);
                        setSelectedPointId(null);
                        setInspectorTab('labels');
                      }
                    }}
                    onLabelDoubleClick={(lblId) => {
                      const lbl = scene.labels.find((l) => l.id === lblId);
                      if (!lbl) return;
                      setSelectedLabelId(lblId);
                      setInspectorTab('labels');
                      openLabelEditorModal(lbl);
                    }}
                    onDeletePointLabel={(ptId) =>
                      commitSceneChange((prev) => ({
                        ...prev,
                        points: prev.points.map((p) => (p.id === ptId ? { ...p, hideLabel: true } : p)),
                      }))
                    }
                    onDeleteSegmentLabel={(segId) =>
                      commitSceneChange((prev) => ({
                        ...prev,
                        segments: prev.segments.map((s) => (s.id === segId ? { ...s, hideLabel: true } : s)),
                      }))
                    }
                    onDeleteCircleLabel={(cirId) =>
                      commitSceneChange((prev) => ({
                        ...prev,
                        circles: prev.circles.map((c) => (c.id === cirId ? { ...c, hideLabel: true } : c)),
                      }))
                    }
                    onDeleteAngleLabel={(angId) =>
                      commitSceneChange((prev) => ({
                        ...prev,
                        angles: prev.angles.map((a) => (a.id === angId ? { ...a, hideLabel: true } : a)),
                      }))
                    }
                    onDeleteFreeLabel={(lblId) => {
                      commitSceneChange((prev) => ({
                        ...prev,
                        labels: prev.labels.filter((l) => l.id !== lblId),
                      }));
                      if (selectedLabelId === lblId) setSelectedLabelId(null);
                    }}
                    onCanvasClick={handleSvgCanvasClick}
                    onCanvasPointerDown={(rawX, rawY) => {
                      if ((cadTool === 'add_segment' || cadTool === 'add_circle') && pendingPointIds.length === 0) {
                        const { x, y, snappedPointId } = resolveSnappedCoords(
                          rawX,
                          rawY,
                          undefined,
                          snap15Deg || shiftHeldRef.current
                        );
                        dragSnapshotRef.current = cloneScene(scene);
                        if (snappedPointId) {
                          const pt = scene.points.find((p) => p.id === snappedPointId);
                          setPendingPointIds([snappedPointId]);
                          setSelectedPointId(snappedPointId);
                          dragDrawRef.current = {
                            tool: cadTool,
                            startPtId: snappedPointId,
                            startX: pt?.x ?? x,
                            startY: pt?.y ?? y,
                          };
                          setHoverCoords({ x: pt?.x ?? x, y: pt?.y ?? y });
                        } else {
                          const newPt: GeometryPoint = {
                            id: makeUid('pt'),
                            label:
                              cadTool === 'add_circle'
                                ? scene.points.some((p) => p.label === 'م')
                                  ? getNextVertexLabel(scene.points, letterSet)
                                  : 'م'
                                : getNextVertexLabel(scene.points, letterSet),
                            x,
                            y,
                            labelDx: 0,
                            labelDy: cadTool === 'add_circle' ? 16 : -14,
                          };
                          setScene((prev) => ({ ...prev, points: [...prev.points, newPt] }));
                          setPendingPointIds([newPt.id]);
                          setSelectedPointId(newPt.id);
                          dragDrawRef.current = {
                            tool: cadTool,
                            startPtId: newPt.id,
                            startX: x,
                            startY: y,
                          };
                          setHoverCoords({ x, y });
                        }
                      }
                    }}
                    onCanvasPointerMove={(x, y) => {
                      const snapped = resolveSnappedCoords(
                        x,
                        y,
                        undefined,
                        snap15Deg || shiftHeldRef.current
                      );
                      setHoverCoords({ x: snapped.x, y: snapped.y });
                      setSnapGuides(
                        snapped.guideX !== undefined ||
                          snapped.guideY !== undefined ||
                          snapped.midpointHighlight ||
                          snapped.intersectionSnap
                          ? {
                              x: snapped.guideX,
                              y: snapped.guideY,
                              midpointHighlight: snapped.midpointHighlight,
                              intersectionSnap: snapped.intersectionSnap,
                            }
                          : null
                      );
                    }}
                    onCanvasPointerUp={(rawX, rawY) => {
                      const drag = dragDrawRef.current;
                      if (!drag) return;
                      dragDrawRef.current = null;
                      const { x, y, snappedPointId } = resolveSnappedCoords(
                        rawX,
                        rawY,
                        drag.startPtId,
                        snap15Deg || shiftHeldRef.current
                      );
                      const distPx = Math.hypot(x - drag.startX, y - drag.startY);
                      if (distPx < 16) {
                        // Treat short tap as first click of 2-click placement
                        if (dragSnapshotRef.current) {
                          const before = dragSnapshotRef.current;
                          setPastScenes((p) => [...p.slice(-29), before]);
                          setFutureScenes([]);
                          dragSnapshotRef.current = null;
                        }
                        suppressNextClickRef.current = true;
                        return;
                      }
                      suppressNextClickRef.current = true;
                      if (drag.tool === 'add_segment') {
                        const targetPtId = snappedPointId || makeUid('pt');
                        const targetPt: GeometryPoint | null = snappedPointId
                          ? null
                          : {
                              id: targetPtId,
                              label: getNextVertexLabel(scene.points, letterSet),
                              x,
                              y,
                              labelDx: 0,
                              labelDy: -14,
                            };
                        const newSeg: GeometrySegment = {
                          id: makeUid('seg'),
                          fromId: drag.startPtId,
                          toId: targetPtId,
                          showAutoLength: libDefaults.defaultShowAutoLengths,
                          style: activeDrawStyle,
                          color: activeDrawColor || '#0f172a',
                        };
                        setScene((prev) => ({
                          ...prev,
                          points: targetPt ? [...prev.points, targetPt] : prev.points,
                          segments: [...prev.segments, newSeg],
                        }));
                        setSelectedSegmentId(newSeg.id);
                        setSelectedPointId(targetPtId);
                        setInspectorTab('segments');
                        setPendingPointIds([]);
                      } else if (drag.tool === 'add_circle') {
                        const finalR = Math.max(16, Math.min(145, Math.round(distPx)));
                        const newCir: GeometryCircle = {
                          id: makeUid('cir'),
                          centerId: drag.startPtId,
                          radius: finalR,
                          style: activeDrawStyle,
                          color: activeDrawColor || '#0f172a',
                          fillColor: 'none',
                        };
                        setScene((prev) => ({
                          ...prev,
                          circles: [...prev.circles, newCir],
                        }));
                        setSelectedCircleId(newCir.id);
                        setInspectorTab('circles');
                        setPendingPointIds([]);
                        setCadTool('select');
                      }
                      if (dragSnapshotRef.current) {
                        const before = dragSnapshotRef.current;
                        setPastScenes((p) => [...p.slice(-29), before]);
                        setFutureScenes([]);
                        dragSnapshotRef.current = null;
                      }
                    }}
                    draftPreview={draftPreview}
                    snapGuides={snapGuides}
                    className="w-full h-auto max-h-[380px]"
                  />
                </div>

                {/* Immediate Selected Object Quick Inspector Strip (Zero-Scroll Inline Editing) */}
                {(selectedSegment || selectedAngle || selectedCircle || selectedPoint) && !selectedLabel && (
                  <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {selectedSegment ? (
                      <div className="flex flex-wrap items-center gap-2 w-full">
                        <span className="font-bold text-blue-900 dark:text-blue-200 whitespace-nowrap">
                          {isRtl ? 'الضلع المحدد:' : 'Segment:'}
                        </span>
                        <input
                          type="text"
                          value={selectedSegment.label ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            commitSceneChange((prev) => ({
                              ...prev,
                              segments: prev.segments.map((s) =>
                                s.id === selectedSegment.id ? { ...s, label: val, showAutoLength: false, hideLabel: false } : s
                              ),
                            }));
                          }}
                          placeholder={isRtl ? 'التسمية (مثلاً ٦ سم)' : 'Label (e.g. 6 cm)'}
                          className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              segments: prev.segments.map((s) =>
                                s.id === selectedSegment.id ? { ...s, hideLabel: !s.hideLabel } : s
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {selectedSegment.hideLabel ? (isRtl ? 'إظهار التسمية' : 'Show Label') : isRtl ? 'إخفاء التسمية' : 'Hide Label'}
                        </button>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step={0.5}
                            min={0.5}
                            value={segLengthInput}
                            onChange={(e) => setSegLengthInput(e.target.value)}
                            className="w-16 px-2 py-1 rounded border border-emerald-400 bg-white dark:bg-slate-900 font-bold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const num = Number(segLengthInput);
                              if (Number.isFinite(num) && num > 0) {
                                commitSceneChange((prev) =>
                                  resizeSegmentToExactLength(prev, selectedSegment.id, num, segAnchor, true)
                                );
                              }
                            }}
                            className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                          >
                            {isRtl ? 'ضبط الطول' : 'Set Len'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              segments: prev.segments.map((s) =>
                                s.id === selectedSegment.id
                                  ? { ...s, style: s.style === 'dashed' ? 'solid' : 'dashed' }
                                  : s
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {selectedSegment.style === 'dashed' ? '┈ متقطع' : '— متصل'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              segments: prev.segments.map((s) =>
                                s.id === selectedSegment.id
                                  ? { ...s, ticks: (((s.ticks || 0) + 1) % 4) as 0 | 1 | 2 | 3 }
                                  : s
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {isRtl ? `شرطات (${selectedSegment.ticks || 0})` : `Ticks (${selectedSegment.ticks || 0})`}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              segments: prev.segments.map((s) =>
                                s.id === selectedSegment.id
                                  ? { ...s, parallelArrows: (((s.parallelArrows || 0) + 1) % 3) as 0 | 1 | 2 }
                                  : s
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {isRtl ? `توازي (${selectedSegment.parallelArrows || 0})` : `Parallel (${selectedSegment.parallelArrows || 0})`}
                        </button>
                      </div>
                    ) : selectedAngle ? (
                      <div className="flex flex-wrap items-center gap-2 w-full">
                        <span className="font-bold text-blue-900 dark:text-blue-200 whitespace-nowrap">
                          {isRtl ? 'الزاوية المحددة:' : 'Angle:'}
                        </span>
                        <input
                          type="text"
                          value={selectedAngle.label ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            commitSceneChange((prev) => ({
                              ...prev,
                              angles: prev.angles.map((a) =>
                                a.id === selectedAngle.id
                                  ? { ...a, label: val, showAutoMeasure: false, isRight: false, hideLabel: false }
                                  : a
                              ),
                            }));
                          }}
                          placeholder="٦٠° / س°"
                          className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              angles: prev.angles.map((a) =>
                                a.id === selectedAngle.id ? { ...a, hideLabel: !a.hideLabel } : a
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {selectedAngle.hideLabel ? (isRtl ? 'إظهار القياس' : 'Show Label') : isRtl ? 'إخفاء القياس' : 'Hide Label'}
                        </button>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={5}
                            max={175}
                            value={angleDegInput}
                            onChange={(e) => setAngleDegInput(e.target.value)}
                            className="w-16 px-2 py-1 rounded border border-emerald-400 bg-white dark:bg-slate-900 font-bold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const deg = Number(angleDegInput);
                              if (Number.isFinite(deg) && deg > 2 && deg < 179) {
                                commitSceneChange((prev) =>
                                  setAngleExactDegrees(prev, selectedAngle.id, deg, angleMoveArm, true)
                                );
                              }
                            }}
                            className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                          >
                            {isRtl ? 'تدوير°' : 'Rotate°'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              angles: prev.angles.map((a) =>
                                a.id === selectedAngle.id ? { ...a, isRight: !a.isRight } : a
                              ),
                            }))
                          }
                          className={`px-2 py-1 rounded border font-bold whitespace-nowrap ${
                            selectedAngle.isRight
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isRtl ? 'زاوية قائمة ٩٠°' : '90° Right'}
                        </button>
                      </div>
                    ) : selectedCircle ? (
                      <div className="flex flex-wrap items-center gap-2 w-full">
                        <span className="font-bold text-blue-900 dark:text-blue-200 whitespace-nowrap">
                          {isRtl ? 'الدائرة المحددة:' : 'Circle:'}
                        </span>
                        <input
                          type="text"
                          value={selectedCircle.label ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            commitSceneChange((prev) => ({
                              ...prev,
                              circles: prev.circles.map((c) =>
                                c.id === selectedCircle.id ? { ...c, label: val, hideLabel: false } : c
                              ),
                            }));
                          }}
                          placeholder="نق = ٥ سم"
                          className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              circles: prev.circles.map((c) =>
                                c.id === selectedCircle.id ? { ...c, hideLabel: !c.hideLabel } : c
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {selectedCircle.hideLabel ? (isRtl ? 'إظهار التسمية' : 'Show Label') : isRtl ? 'إخفاء التسمية' : 'Hide Label'}
                        </button>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step={0.5}
                            min={0.5}
                            value={circleRadiusUnitsInput}
                            onChange={(e) => setCircleRadiusUnitsInput(e.target.value)}
                            className="w-16 px-2 py-1 rounded border border-emerald-400 bg-white dark:bg-slate-900 font-bold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const num = Number(circleRadiusUnitsInput);
                              if (Number.isFinite(num) && num > 0) {
                                commitSceneChange((prev) => setCircleRadiusInUnits(prev, selectedCircle.id, num, true));
                              }
                            }}
                            className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold whitespace-nowrap"
                          >
                            {isRtl ? 'ضبط نق' : 'Set r'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            commitSceneChange((prev) => ({
                              ...prev,
                              circles: prev.circles.map((c) =>
                                c.id === selectedCircle.id
                                  ? { ...c, style: c.style === 'dashed' ? 'solid' : 'dashed' }
                                  : c
                              ),
                            }))
                          }
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {selectedCircle.style === 'dashed' ? '┈ متقطعة' : '○ متصلة'}
                        </button>
                      </div>
                    ) : selectedPoint ? (
                      <div className="flex flex-wrap items-center gap-2 w-full">
                        <span className="font-bold text-blue-900 dark:text-blue-200 whitespace-nowrap">
                          {isRtl ? 'النقطة المحددة:' : 'Vertex:'}
                        </span>
                        <input
                          type="text"
                          value={selectedPoint.label}
                          onChange={(e) => updatePoint(selectedPoint.id, { label: e.target.value, hideLabel: false })}
                          className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-center"
                        />
                        <button
                          type="button"
                          onClick={() => updatePoint(selectedPoint.id, { hideLabel: !selectedPoint.hideLabel })}
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                        >
                          {selectedPoint.hideLabel ? (isRtl ? 'إظهار الحرف' : 'Show Label') : isRtl ? 'إخفاء الحرف' : 'Hide Label'}
                        </button>
                        {scene.points.length >= 2 && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const others = scene.points.filter((p) => p.id !== selectedPoint.id && !p.hidden);
                                if (others.length === 0) return;
                                const refPt = others[others.length - 1];
                                commitSceneChange((prev) => ({
                                  ...prev,
                                  points: prev.points.map((p) =>
                                    p.id === selectedPoint.id ? { ...p, y: refPt.y } : p
                                  ),
                                }));
                              }}
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                              title={isRtl ? 'محاذاة أفقية مع النقطة السابقة' : 'Align horizontally with previous point'}
                            >
                              {isRtl ? 'محاذاة أفقي ↔' : 'Align H ↔'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const others = scene.points.filter((p) => p.id !== selectedPoint.id && !p.hidden);
                                if (others.length === 0) return;
                                const refPt = others[others.length - 1];
                                commitSceneChange((prev) => ({
                                  ...prev,
                                  points: prev.points.map((p) =>
                                    p.id === selectedPoint.id ? { ...p, x: refPt.x } : p
                                  ),
                                }));
                              }}
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                              title={isRtl ? 'محاذاة رأسية مع النقطة السابقة' : 'Align vertically with previous point'}
                            >
                              {isRtl ? 'محاذاة رأسي ↕' : 'Align V ↕'}
                            </button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Quick Letters Palette + Exact Coords + Export SVG/PNG + Save Shape */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      value={letterSet}
                      onChange={(e) =>
                        setLetterSet(e.target.value as PlaneGeometryLibrarySettings['defaultVertexLabelSet'])
                      }
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold"
                    >
                      <option value="arabic_classic">أ ب جـ د</option>
                      <option value="arabic_math">س ص ع ل</option>
                      <option value="latin_upper">A B C D</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        commitSceneChange((prev) => relabelSceneVerticesSequential(prev, letterSet));
                        notify(
                          isRtl ? 'تمت إعادة تسمية جميع الرؤوس الظاهرة متسلسلاً.' : 'Vertices relabeled sequentially.',
                          'success'
                        );
                      }}
                      className="px-2 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-bold whitespace-nowrap shrink-0 hover:bg-blue-100 dark:hover:bg-blue-950"
                      title={isRtl ? 'إعادة ترقيم الرؤوس الظاهرة بالترتيب المختار' : 'Auto-relabel visible vertices'}
                    >
                      ترتيب الحروف
                    </button>
                    {activeLettersPalette.slice(0, 10).map((ltr) => (
                      <button
                        key={ltr}
                        type="button"
                        disabled={!selectedPoint}
                        onClick={() => selectedPoint && updatePoint(selectedPoint.id, { label: ltr })}
                        className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950 text-xs font-bold text-slate-800 dark:text-slate-100 disabled:opacity-40"
                      >
                        {ltr}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 text-[11px]">
                      <span className="font-bold text-slate-500">(س,ص):</span>
                      <input
                        type="number"
                        value={quickPointX}
                        onChange={(e) => setQuickPointX(e.target.value)}
                        className="w-12 px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center tabular-nums"
                        title="X"
                      />
                      <input
                        type="number"
                        value={quickPointY}
                        onChange={(e) => setQuickPointY(e.target.value)}
                        className="w-12 px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center tabular-nums"
                        title="Y"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nx = Math.max(16, Math.min(scene.width - 16, Number(quickPointX) || 240));
                          const ny = Math.max(16, Math.min(scene.height - 16, Number(quickPointY) || 150));
                          if (selectedPointId) {
                            updatePoint(selectedPointId, { x: nx, y: ny });
                          } else {
                            const newPt: GeometryPoint = {
                              id: makeUid('pt'),
                              label: getNextVertexLabel(scene.points, letterSet),
                              x: nx,
                              y: ny,
                              labelDx: 0,
                              labelDy: -14,
                            };
                            commitSceneChange((prev) => ({ ...prev, points: [...prev.points, newPt] }));
                            setSelectedPointId(newPt.id);
                          }
                        }}
                        className="px-1.5 py-0.5 rounded bg-blue-700 text-white font-bold whitespace-nowrap"
                        title={selectedPointId ? 'نقل الرأس المحدد للإحداثيات' : 'إضافة نقطة بالإحداثيات'}
                      >
                        {selectedPointId ? 'نقل' : '+ نقطة'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadPreset('blank_canvas')}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      لوحة فارغة
                    </button>
                    <button
                      type="button"
                      onClick={handleCopySvg}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                      title="نسخ الشكل بصيغة SVG"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      نسخ SVG
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                      title="تنزيل كصورة PNG بدقة عالية"
                    >
                      <Download className="w-3.5 h-3.5" />
                      تنزيل PNG
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSaveShapeOnly}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      حفظ الشكل
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  تلميح سريع: انقر مرتين على أي رقم طول أو قياس زاوية أو حرف رأس فوق الرسم لتعديله فوراً · واستخدم الأسهم (أو Shift+الأسهم) لتحريك المحدد بدقة.
                </div>
              </div>

              {/* Unified All-Givens & Symbols Live Editor (Instant Edit of Every Preset Number, Angle & Symbol) */}
              <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/70 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Ruler className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      محرر سريع لجميع الأرقام والزوايا والرموز في الشكل
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      عدّل أي حرف رأس أو طول ضلع أو قياس زاوية أو نصف قطر أو نص حر فوراً من شاشة واحدة دون التنقل بين القوائم.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllGivensEditor((v) => !v)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    {showAllGivensEditor ? 'طي المحرر الشامل' : 'فتح المحرر الشامل'}
                  </button>
                </div>

                {showAllGivensEditor && (
                  <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    {/* Visible Vertices Symbols */}
                    {scene.points.filter((p) => !p.hidden).length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          حروف الرؤوس الظاهرة:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {scene.points
                            .filter((p) => !p.hidden)
                            .map((pt) => (
                              <div
                                key={pt.id}
                                className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border ${
                                  selectedPointId === pt.id
                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                                }`}
                              >
                                <span className="text-[10px] text-slate-400 tabular-nums">#{pt.x},{pt.y}</span>
                                <input
                                  type="text"
                                  value={pt.label}
                                  onFocus={() => setSelectedPointId(pt.id)}
                                  onChange={(e) => updatePoint(pt.id, { label: e.target.value })}
                                  className="w-12 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-center text-xs"
                                />
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Segments Lengths & Expressions */}
                    {scene.segments.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          أطوال الأضلاع والرموز المكتوبة عليها:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {scene.segments.map((seg) => {
                            const p1 = scene.points.find((p) => p.id === seg.fromId);
                            const p2 = scene.points.find((p) => p.id === seg.toId);
                            const autoLen = p1 && p2 ? computeScaledLength(p1, p2, scene) : 0;
                            return (
                              <div
                                key={seg.id}
                                onClick={() => setSelectedSegmentId(seg.id)}
                                className={`p-2 rounded-xl border flex flex-wrap items-center gap-1.5 ${
                                  selectedSegmentId === seg.id
                                    ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30'
                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                                }`}
                              >
                                <span className="font-bold text-slate-800 dark:text-slate-100 w-12 truncate">
                                  {p1?.label || '?'}{p2?.label || '?'}
                                </span>
                                <input
                                  type="text"
                                  value={seg.label ?? ''}
                                  onFocus={() => setSelectedSegmentId(seg.id)}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      segments: prev.segments.map((s) =>
                                        s.id === seg.id ? { ...s, label: e.target.value, showAutoLength: false } : s
                                      ),
                                    }))
                                  }
                                  placeholder={`نص/طول (${autoLen})`}
                                  className="flex-1 min-w-[90px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-xs"
                                />
                                <input
                                  type="number"
                                  step={0.5}
                                  min={0.5}
                                  defaultValue={autoLen}
                                  key={`seglen-${seg.id}-${autoLen}`}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const v = Number((e.target as HTMLInputElement).value);
                                      if (Number.isFinite(v) && v > 0) {
                                        commitSceneChange((prev) =>
                                          resizeSegmentToExactLength(prev, seg.id, v, 'from', true)
                                        );
                                      }
                                    }
                                  }}
                                  onBlur={(e) => {
                                    const v = Number(e.target.value);
                                    if (Number.isFinite(v) && v > 0 && Math.abs(v - autoLen) >= 0.1) {
                                      commitSceneChange((prev) =>
                                        resizeSegmentToExactLength(prev, seg.id, v, 'from', true)
                                      );
                                    }
                                  }}
                                  className="w-16 px-1.5 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 font-bold text-center tabular-nums text-xs"
                                  title="عدّل الطول الفعلي ثم اضغط Enter أو اخرج من الخانة"
                                />
                                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(seg.showAutoLength)}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        segments: prev.segments.map((s) =>
                                          s.id === seg.id
                                            ? { ...s, showAutoLength: e.target.checked, label: e.target.checked ? '' : s.label }
                                            : s
                                        ),
                                      }))
                                    }
                                  />
                                  تلقائي
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Angles Degrees & Labels */}
                    {scene.angles.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          الزوايا والدرجات:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {scene.angles.map((ang) => {
                            const a = scene.points.find((p) => p.id === ang.aId);
                            const v = scene.points.find((p) => p.id === ang.vertexId);
                            const c = scene.points.find((p) => p.id === ang.cId);
                            const deg = a && v && c ? computeAngleDegrees(a, v, c) : 0;
                            return (
                              <div
                                key={ang.id}
                                onClick={() => setSelectedAngleId(ang.id)}
                                className={`p-2 rounded-xl border flex flex-wrap items-center gap-1.5 ${
                                  selectedAngleId === ang.id
                                    ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30'
                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                                }`}
                              >
                                <span className="font-bold text-slate-800 dark:text-slate-100 w-14 truncate">
                                  ∠{a?.label}{v?.label}{c?.label}
                                </span>
                                <input
                                  type="text"
                                  value={ang.label ?? ''}
                                  onFocus={() => setSelectedAngleId(ang.id)}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      angles: prev.angles.map((item) =>
                                        item.id === ang.id
                                          ? { ...item, label: e.target.value, showAutoMeasure: false, isRight: false }
                                          : item
                                      ),
                                    }))
                                  }
                                  placeholder={`مثال: ${deg}° أو س°`}
                                  className="flex-1 min-w-[85px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-xs"
                                />
                                <input
                                  type="number"
                                  min={5}
                                  max={175}
                                  defaultValue={deg}
                                  key={`angdeg-${ang.id}-${deg}`}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const d = Number((e.target as HTMLInputElement).value);
                                      if (Number.isFinite(d) && d > 1 && d < 179) {
                                        commitSceneChange((prev) =>
                                          setAngleExactDegrees(prev, ang.id, d, 'c', true)
                                        );
                                      }
                                    }
                                  }}
                                  onBlur={(e) => {
                                    const d = Number(e.target.value);
                                    if (Number.isFinite(d) && d > 1 && d < 179 && Math.abs(d - deg) >= 1) {
                                      commitSceneChange((prev) =>
                                        setAngleExactDegrees(prev, ang.id, d, 'c', true)
                                      );
                                    }
                                  }}
                                  className="w-16 px-1.5 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 font-bold text-center tabular-nums text-xs"
                                  title="عدّل القياس بالدرجات ثم اضغط Enter أو اخرج من الخانة"
                                />
                                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(ang.isRight)}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        angles: prev.angles.map((item) =>
                                          item.id === ang.id ? { ...item, isRight: e.target.checked } : item
                                        ),
                                      }))
                                    }
                                  />
                                  ∟
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Circles Radius & Labels */}
                    {scene.circles.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          الدوائر ونصف القطر:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {scene.circles.map((cir, idx) => {
                            const rU = Math.round(cir.radius * (scene.scaleUnitPerPx || 0.04) * 10) / 10;
                            return (
                              <div
                                key={cir.id}
                                onClick={() => setSelectedCircleId(cir.id)}
                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center gap-1.5"
                              >
                                <span className="font-bold text-slate-800 dark:text-slate-100">دائرة {idx + 1}</span>
                                <input
                                  type="text"
                                  value={cir.label ?? ''}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      circles: prev.circles.map((c) =>
                                        c.id === cir.id ? { ...c, label: e.target.value } : c
                                      ),
                                    }))
                                  }
                                  placeholder="نص على الدائرة..."
                                  className="flex-1 min-w-[85px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-xs"
                                />
                                <input
                                  type="number"
                                  step={0.2}
                                  min={0.5}
                                  max={6}
                                  defaultValue={rU}
                                  key={`cirr-${cir.id}-${rU}`}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const r = Number((e.target as HTMLInputElement).value);
                                      if (Number.isFinite(r) && r > 0) {
                                        commitSceneChange((prev) => setCircleRadiusInUnits(prev, cir.id, r, true));
                                      }
                                    }
                                  }}
                                  onBlur={(e) => {
                                    const r = Number(e.target.value);
                                    if (Number.isFinite(r) && r > 0 && Math.abs(r - rU) >= 0.1) {
                                      commitSceneChange((prev) => setCircleRadiusInUnits(prev, cir.id, r, true));
                                    }
                                  }}
                                  className="w-16 px-1.5 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 font-bold text-center tabular-nums text-xs"
                                  title="نصف القطر الحقيقي"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Free Labels */}
                    {scene.labels.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          النصوص والرموز الحرة على اللوحة:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {scene.labels.map((lbl) => (
                            <div
                              key={lbl.id}
                              onClick={() => setSelectedLabelId(lbl.id)}
                              className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                value={lbl.text}
                                onChange={(e) =>
                                  commitSceneChange((prev) => ({
                                    ...prev,
                                    labels: prev.labels.map((l) =>
                                      l.id === lbl.id ? { ...l, text: e.target.value } : l
                                    ),
                                  }))
                                }
                                className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) => ({
                                    ...prev,
                                    labels: prev.labels.filter((l) => l.id !== lbl.id),
                                  }))
                                }
                                className="p-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                                title="حذف النص"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Shape Elements & True Metric CAD Inspector */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'points', label: `النقاط (${scene.points.length})` },
                        { id: 'segments', label: `الأضلاع (${scene.segments.length})` },
                        { id: 'circles', label: `الدوائر (${scene.circles.length})` },
                        { id: 'angles', label: `الزوايا (${scene.angles.length})` },
                        { id: 'labels', label: `التسميات والتظليل (${scene.labels.length + (scene.fills?.length || 0)})` },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setInspectorTab(t.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          inspectorTab === t.id
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span>الوحدة:</span>
                    <input
                      type="text"
                      value={scene.unitLabel || 'سم'}
                      onChange={(e) => commitSceneChange((prev) => ({ ...prev, unitLabel: e.target.value }))}
                      className="w-14 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-center"
                    />
                  </div>
                </div>

                {/* Points Inspector + Geometric Construction Helpers */}
                {inspectorTab === 'points' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {scene.points.map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setSelectedPointId(pt.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold border tabular-nums ${
                            selectedPoint?.id === pt.id
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {pt.label || '•'} ({pt.x}, {pt.y})
                        </button>
                      ))}
                    </div>
                    {!selectedPoint && scene.points.length > 0 && (
                      <p className="text-[11px] text-slate-500">
                        انقر على أي رأس في الرسم أو اختر نقطة من القائمة أعلاه لتعديل اسمها أو إسقاط عمود/موازٍ.
                      </p>
                    )}
                    {selectedPoint && (
                      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className="text-[11px] font-bold text-slate-500 block mb-1">اسم النقطة</label>
                            <input
                              type="text"
                              value={selectedPoint.label}
                              onChange={(e) => updatePoint(selectedPoint.id, { label: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-slate-500 block mb-1">إزاحة أفقية للحرف</label>
                            <input
                              type="number"
                              value={selectedPoint.labelDx ?? 0}
                              onChange={(e) => updatePoint(selectedPoint.id, { labelDx: Number(e.target.value) })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-slate-500 block mb-1">إزاحة رأسية للحرف</label>
                            <input
                              type="number"
                              value={selectedPoint.labelDy ?? -12}
                              onChange={(e) => updatePoint(selectedPoint.id, { labelDy: Number(e.target.value) })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
                            />
                          </div>
                          <div className="flex items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => updatePoint(selectedPoint.id, { hidden: !selectedPoint.hidden })}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold"
                            >
                              {selectedPoint.hidden ? 'إظهار' : 'إخفاء'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePoint(selectedPoint.id)}
                              className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                              title="حذف النقطة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Construction Helpers from Point */}
                        {scene.segments.length > 0 && (
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            <div className="flex items-end gap-1.5">
                              <label className="flex-1 space-y-1">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                                  إسقاط عمود من ({selectedPoint.label}) على:
                                </span>
                                <select
                                  value={perpTargetSegId}
                                  onChange={(e) => setPerpTargetSegId(e.target.value)}
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                                >
                                  {scene.segments.map((seg) => {
                                    const p1 = scene.points.find((p) => p.id === seg.fromId);
                                    const p2 = scene.points.find((p) => p.id === seg.toId);
                                    return (
                                      <option key={seg.id} value={seg.id}>
                                        {p1?.label}{p2?.label}
                                      </option>
                                    );
                                  })}
                                </select>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) =>
                                    dropPerpendicularToSegment(prev, selectedPoint.id, perpTargetSegId, letterSet)
                                  )
                                }
                                className="px-2.5 py-1 rounded bg-blue-700 text-white font-bold whitespace-nowrap"
                              >
                                إسقاط عمود ⊥
                              </button>
                            </div>

                            <div className="flex items-end gap-1.5">
                              <label className="flex-1 space-y-1">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                                  رسم موازٍ من ({selectedPoint.label}) للضلع:
                                </span>
                                <div className="flex gap-1">
                                  <select
                                    value={parallelRefSegId}
                                    onChange={(e) => setParallelRefSegId(e.target.value)}
                                    className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                                  >
                                    {scene.segments.map((seg) => {
                                      const p1 = scene.points.find((p) => p.id === seg.fromId);
                                      const p2 = scene.points.find((p) => p.id === seg.toId);
                                      return (
                                        <option key={seg.id} value={seg.id}>
                                          {p1?.label}{p2?.label}
                                        </option>
                                      );
                                    })}
                                  </select>
                                  <input
                                    type="number"
                                    min={1}
                                    step={0.5}
                                    value={parallelLenInput}
                                    onChange={(e) => setParallelLenInput(Number(e.target.value))}
                                    className="w-14 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs tabular-nums"
                                    title="الطول"
                                  />
                                </div>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) =>
                                    addParallelSegmentThroughPoint(
                                      prev,
                                      selectedPoint.id,
                                      parallelRefSegId,
                                      parallelLenInput,
                                      letterSet
                                    )
                                  )
                                }
                                className="px-2.5 py-1 rounded bg-slate-800 text-white font-bold whitespace-nowrap"
                              >
                                موازٍ ∥
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Segments Inspector with True Parametric Length Resizing */}
                {inspectorTab === 'segments' && (
                  <div className="space-y-3">
                    {scene.segments.length === 0 ? (
                      <p className="text-xs text-slate-500">لا توجد أضلاع مرسومة بعد. استخدم أداة «ضلع» أو «منشئ قياسي دقيق».</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {scene.segments.map((seg) => {
                            const p1 = scene.points.find((p) => p.id === seg.fromId);
                            const p2 = scene.points.find((p) => p.id === seg.toId);
                            const autoLen = p1 && p2 ? computeScaledLength(p1, p2, scene) : 0;
                            return (
                              <button
                                key={seg.id}
                                type="button"
                                onClick={() => setSelectedSegmentId(seg.id)}
                                className={`px-2.5 py-1 rounded-md text-xs font-bold border tabular-nums ${
                                  selectedSegment?.id === seg.id
                                    ? 'bg-blue-700 text-white border-blue-700'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {p1?.label || '?'}{p2?.label || '?'}{' '}
                                {seg.label
                                  ? `(${formatGeometryText(seg.label, numeralMode)})`
                                  : `(${formatGeometryText(String(autoLen), numeralMode)})`}
                              </button>
                            );
                          })}
                        </div>
                        {!selectedSegment && (
                          <p className="text-[11px] text-slate-500">
                            انقر مباشرة على أي ضلع في الرسم أو اختره من القائمة أعلاه لتعديل طوله وتسميته.
                          </p>
                        )}
                        {selectedSegment && (
                          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Parametric Length Solver Bar */}
                            <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex flex-wrap items-end gap-2 text-xs">
                              <label className="space-y-1">
                                <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 block">
                                  تغيير الطول الحقيقي على الرسم ({scene.unitLabel || 'سم'}):
                                </span>
                                <input
                                  type="number"
                                  min={0.5}
                                  step={0.5}
                                  value={segLengthInput}
                                  onChange={(e) => setSegLengthInput(e.target.value)}
                                  className="w-24 px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-bold tabular-nums"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">تثبيت نقطة</span>
                                <select
                                  value={segAnchor}
                                  onChange={(e) => setSegAnchor(e.target.value as 'from' | 'to' | 'center')}
                                  className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                                >
                                  <option value="from">تثبيت البداية</option>
                                  <option value="to">تثبيت النهاية</option>
                                  <option value="center">توسيط الضلع</option>
                                </select>
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const val = Number(segLengthInput);
                                  if (Number.isFinite(val) && val > 0) {
                                    commitSceneChange((prev) =>
                                      resizeSegmentToExactLength(prev, selectedSegment.id, val, segAnchor, true)
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
                              >
                                تطبيق الطول على الرسم
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) =>
                                    addMidpointOnSegment(prev, selectedSegment.id, letterSet)
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                              >
                                + نقطة منتصف
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) =>
                                    addPerpendicularBisector(prev, selectedSegment.id, letterSet)
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 font-bold whitespace-nowrap"
                              >
                                + محور التماثل (عمود منصف)
                              </button>
                              {scene.segments.length >= 2 && (
                                <div className="flex items-center gap-1">
                                  <select
                                    value={intersectTargetSegId}
                                    onChange={(e) => setIntersectTargetSegId(e.target.value)}
                                    className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                                  >
                                    <option value="">اختر ضلعاً للتقاطع...</option>
                                    {scene.segments
                                      .filter((s) => s.id !== selectedSegment.id && !s.id.startsWith('fn'))
                                      .map((s) => {
                                        const a = scene.points.find((p) => p.id === s.fromId);
                                        const b = scene.points.find((p) => p.id === s.toId);
                                        return (
                                          <option key={s.id} value={s.id}>
                                            {a?.label}{b?.label}
                                          </option>
                                        );
                                      })}
                                  </select>
                                  <button
                                    type="button"
                                    disabled={!intersectTargetSegId}
                                    onClick={() =>
                                      commitSceneChange((prev) =>
                                        addIntersectionOfSegments(prev, selectedSegment.id, intersectTargetSegId, letterSet)
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold whitespace-nowrap disabled:opacity-40"
                                  >
                                    + نقطة تقاطع
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                              <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                                  نص مخصص / تعبير جبري (مثل: ٢س + ١ أو ؟)
                                </label>
                                <input
                                  type="text"
                                  value={selectedSegment.label || ''}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      segments: prev.segments.map((s) =>
                                        s.id === selectedSegment.id ? { ...s, label: e.target.value } : s
                                      ),
                                    }))
                                  }
                                  placeholder="اتركه فارغاً لإظهار الطول التلقائي"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                />
                              </div>
                              <div>
                                <label className="text-[11px] font-bold text-slate-500 block mb-1">نمط الخط</label>
                                <select
                                  value={selectedSegment.style || 'solid'}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      segments: prev.segments.map((s) =>
                                        s.id === selectedSegment.id
                                          ? { ...s, style: e.target.value as 'solid' | 'dashed' }
                                          : s
                                      ),
                                    }))
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                >
                                  <option value="solid">متصل</option>
                                  <option value="dashed">متقطع (عمل هندسي)</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-[11px] font-bold text-slate-500 block mb-1">التطابق / التوازي</label>
                                <div className="flex gap-1">
                                  <select
                                    value={selectedSegment.ticks || 0}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        segments: prev.segments.map((s) =>
                                          s.id === selectedSegment.id
                                            ? { ...s, ticks: Number(e.target.value) as 0 | 1 | 2 | 3 }
                                            : s
                                        ),
                                      }))
                                    }
                                    className="w-1/2 px-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                  >
                                    <option value={0}>تطابق: ٠</option>
                                    <option value={1}>|</option>
                                    <option value={2}>||</option>
                                    <option value={3}>|||</option>
                                  </select>
                                  <select
                                    value={selectedSegment.parallelArrows || 0}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        segments: prev.segments.map((s) =>
                                          s.id === selectedSegment.id
                                            ? { ...s, parallelArrows: Number(e.target.value) as 0 | 1 | 2 }
                                            : s
                                        ),
                                      }))
                                    }
                                    className="w-1/2 px-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                  >
                                    <option value={0}>توازي: ٠</option>
                                    <option value={1}>&gt;</option>
                                    <option value={2}>&gt;&gt;</option>
                                  </select>
                                </div>
                              </div>
                              <div className="flex items-end justify-between gap-1.5">
                                <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(selectedSegment.showAutoLength)}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        segments: prev.segments.map((s) =>
                                          s.id === selectedSegment.id
                                            ? { ...s, showAutoLength: e.target.checked, label: e.target.checked ? '' : s.label }
                                            : s
                                        ),
                                      }))
                                    }
                                  />
                                  طول تلقائي
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      segments: prev.segments.filter((s) => s.id !== selectedSegment.id),
                                    }))
                                  }
                                  className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Segment Label Flip Side, Arrowheads & Quick Algebraic Length Chips */}
                            <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) => ({
                                    ...prev,
                                    segments: prev.segments.map((s) =>
                                      s.id === selectedSegment.id ? { ...s, arrowStart: !s.arrowStart } : s
                                    ),
                                  }))
                                }
                                className={`px-2 py-1 rounded-lg border font-bold whitespace-nowrap ${
                                  selectedSegment.arrowStart
                                    ? 'bg-blue-700 text-white border-blue-700'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                ↙ سهم البداية
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) => ({
                                    ...prev,
                                    segments: prev.segments.map((s) =>
                                      s.id === selectedSegment.id ? { ...s, arrowEnd: !s.arrowEnd } : s
                                    ),
                                  }))
                                }
                                className={`px-2 py-1 rounded-lg border font-bold whitespace-nowrap ${
                                  selectedSegment.arrowEnd
                                    ? 'bg-blue-700 text-white border-blue-700'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                سهم النهاية ↗
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) => ({
                                    ...prev,
                                    segments: prev.segments.map((s) =>
                                      s.id === selectedSegment.id ? { ...s, flipLabelSide: !s.flipLabelSide } : s
                                    ),
                                  }))
                                }
                                className={`px-2.5 py-1 rounded-lg border font-bold flex items-center gap-1.5 whitespace-nowrap ${
                                  selectedSegment.flipLabelSide
                                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 text-blue-700 dark:text-blue-300'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                <RefreshCw className="w-3 h-3" />
                                عكس جهة التسمية
                              </button>
                              <label className="flex items-center gap-2 font-bold text-slate-600 dark:text-slate-300">
                                <span>بُعد التسمية:</span>
                                <input
                                  type="range"
                                  min={12}
                                  max={38}
                                  value={selectedSegment.labelOffsetPx ?? 18}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      segments: prev.segments.map((s) =>
                                        s.id === selectedSegment.id ? { ...s, labelOffsetPx: Number(e.target.value) } : s
                                      ),
                                    }))
                                  }
                                  className="w-24 accent-blue-700"
                                />
                                <span className="tabular-nums w-8">{selectedSegment.labelOffsetPx ?? 18}px</span>
                              </label>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="font-bold text-slate-500">رموز سريعة:</span>
                              {(numeralMode === 'arabic_indic'
                                ? ['س سم', '٢س + ١', '٣س', 'نق', '؟']
                                : ['x cm', '2x + 1', '3x', 'r', '?']
                              ).map((chip) => (
                                <button
                                  key={chip}
                                  type="button"
                                  onClick={() =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      segments: prev.segments.map((s) =>
                                        s.id === selectedSegment.id
                                          ? { ...s, label: chip, showAutoLength: false }
                                          : s
                                      ),
                                    }))
                                  }
                                  className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-500 font-bold text-slate-700 dark:text-slate-200"
                                >
                                  {chip}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Circles Inspector with Exact Real Radius Input */}
                {inspectorTab === 'circles' && (
                  <div className="space-y-3">
                    {scene.circles.length === 0 ? (
                      <p className="text-xs text-slate-500">لا توجد دوائر في اللوحة الحالية. استخدم أداة «دائرة» لإضافة دائرة.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {scene.circles.map((cir, idx) => {
                            const rUnits = Math.round(cir.radius * (scene.scaleUnitPerPx || 0.04) * 10) / 10;
                            return (
                              <button
                                key={cir.id}
                                type="button"
                                onClick={() => setSelectedCircleId(cir.id)}
                                className={`px-2.5 py-1 rounded-md text-xs font-bold border tabular-nums ${
                                  selectedCircle?.id === cir.id
                                    ? 'bg-blue-700 text-white border-blue-700'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                دائرة {idx + 1} (نق = {formatGeometryText(String(rUnits), numeralMode)} {scene.unitLabel || 'سم'})
                              </button>
                            );
                          })}
                        </div>
                        {selectedCircle && (
                          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex flex-wrap items-end gap-3 text-xs">
                              <label className="space-y-1">
                                <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 block">
                                  نصف القطر الحقيقي ({scene.unitLabel || 'سم'}):
                                </span>
                                <input
                                  type="number"
                                  min={0.5}
                                  max={6}
                                  step={0.2}
                                  value={circleRadiusUnitsInput}
                                  onChange={(e) => setCircleRadiusUnitsInput(e.target.value)}
                                  className="w-24 px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-bold tabular-nums"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const val = Number(circleRadiusUnitsInput);
                                  if (Number.isFinite(val) && val > 0) {
                                    commitSceneChange((prev) =>
                                      setCircleRadiusInUnits(prev, selectedCircle.id, val, true)
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
                              >
                                تطبيق نصف القطر
                              </button>
                              <label className="flex-1 min-w-[140px] space-y-1">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block tabular-nums">
                                  تدرّج مرن: {selectedCircle.radius} px
                                </span>
                                <input
                                  type="range"
                                  min={20}
                                  max={140}
                                  value={selectedCircle.radius}
                                  onChange={(e) =>
                                    setScene((prev) => ({
                                      ...prev,
                                      circles: prev.circles.map((c) =>
                                        c.id === selectedCircle.id ? { ...c, radius: Number(e.target.value) } : c
                                      ),
                                    }))
                                  }
                                  className="w-full accent-blue-700"
                                />
                              </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <div>
                                <label className="text-[11px] font-bold text-slate-500 block mb-1">اسم / معادلة الدائرة</label>
                                <input
                                  type="text"
                                  value={selectedCircle.label || ''}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      circles: prev.circles.map((c) =>
                                        c.id === selectedCircle.id ? { ...c, label: e.target.value } : c
                                      ),
                                    }))
                                  }
                                  placeholder="مثال: م١ أو نق = ٧ سم"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                />
                              </div>
                              <div>
                                <label className="text-[11px] font-bold text-slate-500 block mb-1">تظليل الدائرة</label>
                                <select
                                  value={selectedCircle.fillColor || 'none'}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      circles: prev.circles.map((c) =>
                                        c.id === selectedCircle.id ? { ...c, fillColor: e.target.value } : c
                                      ),
                                    }))
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                >
                                  <option value="none">شفاف (بدون تظليل)</option>
                                  <option value="rgba(29, 78, 216, 0.14)">تظليل أزرق خفيف</option>
                                  <option value="rgba(148, 163, 184, 0.25)">تظليل رمادي</option>
                                  <option value="#ffffff">أبيض مصمت (لتفريغ الدائرة الداخلية)</option>
                                </select>
                              </div>
                              <div className="flex items-end justify-between gap-2">
                                <select
                                  value={selectedCircle.style || 'solid'}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      circles: prev.circles.map((c) =>
                                        c.id === selectedCircle.id
                                          ? { ...c, style: e.target.value as 'solid' | 'dashed' }
                                          : c
                                      ),
                                    }))
                                  }
                                  className="flex-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                >
                                  <option value="solid">متصلة</option>
                                  <option value="dashed">متقطعة</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      circles: prev.circles.filter((c) => c.id !== selectedCircle.id),
                                    }))
                                  }
                                  className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Quick Circle Constructions */}
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-[11px]">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-slate-600 dark:text-slate-300 me-1 whitespace-nowrap">
                                  {isRtl ? 'إنشاءات فورية على الدائرة:' : 'Quick Constructions:'}
                                </span>
                                {(
                                  [
                                    { kind: 'diameter', ar: '+ قطر كامل', en: '+ Diameter' },
                                    { kind: 'chord', ar: '+ وتر', en: '+ Chord' },
                                    { kind: 'radius', ar: '+ نصف قطر', en: '+ Radius' },
                                    { kind: 'tangent', ar: '+ مماس ⊥', en: '+ Tangent ⊥' },
                                  ] as const
                                ).map((btn) => (
                                  <button
                                    key={btn.kind}
                                    type="button"
                                    onClick={() =>
                                      commitSceneChange((prev) =>
                                        addCircleConstruction(prev, selectedCircle.id, btn.kind, letterSet)
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-blue-600 hover:text-blue-700 font-bold whitespace-nowrap shrink-0"
                                  >
                                    {isRtl ? btn.ar : btn.en}
                                  </button>
                                ))}
                              </div>
                              {scene.points.filter((p) => !p.hidden && p.id !== selectedCircle.centerId).length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
                                  <span className="font-bold text-slate-600 dark:text-slate-300">
                                    مماسان من نقطة خارجية:
                                  </span>
                                  <select
                                    value={tangentExternalPtId}
                                    onChange={(e) => setTangentExternalPtId(e.target.value)}
                                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                                  >
                                    <option value="">اختر نقطة خارج الدائرة...</option>
                                    {scene.points
                                      .filter((p) => !p.hidden && p.id !== selectedCircle.centerId)
                                      .map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.label}
                                        </option>
                                      ))}
                                  </select>
                                  <button
                                    type="button"
                                    disabled={!tangentExternalPtId}
                                    onClick={() =>
                                      commitSceneChange((prev) =>
                                        addTangentsFromExternalPoint(prev, tangentExternalPtId, selectedCircle.id, letterSet)
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-md bg-blue-700 text-white font-bold disabled:opacity-40 whitespace-nowrap"
                                  >
                                    + رسم المماسين
                                  </button>
                                  {scene.segments.filter((s) => !s.id.startsWith('fn')).length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        commitSceneChange((prev) =>
                                          addCircleSegmentIntersections(
                                            prev,
                                            selectedCircle.id,
                                            selectedSegment?.id || scene.segments[0].id,
                                            letterSet
                                          )
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold whitespace-nowrap"
                                    >
                                      + تقاطع الدائرة مع الضلع
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Angles Inspector with True Rotation Solver */}
                {inspectorTab === 'angles' && (
                  <div className="space-y-3">
                    {scene.angles.length === 0 ? (
                      <p className="text-xs text-slate-500">لا توجد زوايا محددة بعد. اختر أداة «زاوية» وحدد 3 نقاط.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {scene.angles.map((ang) => {
                            const a = scene.points.find((p) => p.id === ang.aId);
                            const v = scene.points.find((p) => p.id === ang.vertexId);
                            const c = scene.points.find((p) => p.id === ang.cId);
                            const deg = a && v && c ? computeAngleDegrees(a, v, c) : 0;
                            return (
                              <button
                                key={ang.id}
                                type="button"
                                onClick={() => setSelectedAngleId(ang.id)}
                                className={`px-2.5 py-1 rounded-md text-xs font-bold border tabular-nums ${
                                  selectedAngle?.id === ang.id
                                    ? 'bg-blue-700 text-white border-blue-700'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                ∠{a?.label}{v?.label}{c?.label} (
                                {ang.isRight
                                  ? formatAngleDisplayText('90°', numeralMode, false)
                                  : ang.label
                                  ? formatAngleDisplayText(ang.label, numeralMode, false)
                                  : formatAngleDisplayText(`${deg}°`, numeralMode, false)}
                                )
                              </button>
                            );
                          })}
                        </div>
                        {!selectedAngle && (
                          <p className="text-[11px] text-slate-500">
                            انقر مباشرة على أي قوس زاوية في الرسم أو اخترها من القائمة أعلاه لتعديل قياسها.
                          </p>
                        )}
                        {selectedAngle && (
                          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {/* Parametric Angle Rotation Bar */}
                            <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex flex-wrap items-end gap-2 text-xs">
                              <label className="space-y-1">
                                <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 block">
                                  تغيير القياس الحقيقي على الرسم (°):
                                </span>
                                <input
                                  type="number"
                                  min={5}
                                  max={175}
                                  value={angleDegInput}
                                  onChange={(e) => setAngleDegInput(e.target.value)}
                                  className="w-24 px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-bold tabular-nums"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">الضلع المتحرك</span>
                                <select
                                  value={angleMoveArm}
                                  onChange={(e) => setAngleMoveArm(e.target.value as 'c' | 'a')}
                                  className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                                >
                                  <option value="c">تدوير الطرف الثاني</option>
                                  <option value="a">تدوير الطرف الأول</option>
                                </select>
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const deg = Number(angleDegInput);
                                  if (Number.isFinite(deg) && deg > 1 && deg < 179) {
                                    commitSceneChange((prev) =>
                                      setAngleExactDegrees(prev, selectedAngle.id, deg, angleMoveArm, true)
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
                              >
                                تدوير وتطبيق الدرجة
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  commitSceneChange((prev) => addAngleBisector(prev, selectedAngle.id, letterSet))
                                }
                                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold whitespace-nowrap"
                              >
                                + منصّف الزاوية
                              </button>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div>
                                <label className="text-[11px] font-bold text-slate-500 block mb-1">نص / رمز الزاوية (مثل: س°)</label>
                                <input
                                  type="text"
                                  value={selectedAngle.label || ''}
                                  onChange={(e) =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      angles: prev.angles.map((a) =>
                                        a.id === selectedAngle.id ? { ...a, label: e.target.value } : a
                                      ),
                                    }))
                                  }
                                  placeholder="مثال: ٦٠° أو ٢س°"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                />
                              </div>
                              <div className="flex items-end">
                                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 pb-1.5">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(selectedAngle.isRight)}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        angles: prev.angles.map((a) =>
                                          a.id === selectedAngle.id ? { ...a, isRight: e.target.checked } : a
                                        ),
                                      }))
                                    }
                                  />
                                  علامة زاوية قائمة ∟
                                </label>
                              </div>
                              <div className="flex items-end">
                                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 pb-1.5">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(selectedAngle.showAutoMeasure)}
                                    onChange={(e) =>
                                      commitSceneChange((prev) => ({
                                        ...prev,
                                        angles: prev.angles.map((a) =>
                                          a.id === selectedAngle.id
                                            ? { ...a, showAutoMeasure: e.target.checked, label: e.target.checked ? '' : a.label }
                                            : a
                                        ),
                                      }))
                                    }
                                  />
                                  قياس تلقائي
                                </label>
                              </div>
                              <div className="flex items-end justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      angles: prev.angles.filter((a) => a.id !== selectedAngle.id),
                                    }))
                                  }
                                  className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1">
                              <span className="font-bold text-slate-500">تعبير زاوية سريع:</span>
                              {(numeralMode === 'arabic_indic'
                                ? ['٥٠°', '٦٠°', '٩٠°', 'س°', '٢س°', '(٢س + ١٠)°', '(٣س - ٥)°', '؟°']
                                : ['50°', '60°', '90°', 'x°', '2x°', '(2x + 10)°', '(3x - 5)°', '?°']
                              ).map((chip) => (
                                <button
                                  key={chip}
                                  type="button"
                                  onClick={() =>
                                    commitSceneChange((prev) => ({
                                      ...prev,
                                      angles: prev.angles.map((a) =>
                                        a.id === selectedAngle.id
                                          ? {
                                              ...a,
                                              label: formatAngleDisplayText(chip, numeralMode, false),
                                              showAutoMeasure: false,
                                              isRight: false,
                                            }
                                          : a
                                      ),
                                    }))
                                  }
                                  className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-500 font-bold text-slate-700 dark:text-slate-200"
                                >
                                  {formatAngleDisplayText(chip, numeralMode, false)}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Labels & Polygon Fills Inspector */}
                {inspectorTab === 'labels' && (
                  <div className="space-y-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2 pb-1">
                      <button
                        type="button"
                        onClick={() => handleInsertQuickTextBox(true)}
                        className="px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-bold"
                      >
                        {isRtl ? '+ إضافة مربع نص بإطار' : '+ Add Framed Text Box'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsertQuickTextBox(false)}
                        className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 font-bold"
                      >
                        {isRtl ? '+ إضافة نص حر بدون إطار' : '+ Add Frameless Text'}
                      </button>
                    </div>
                    {scene.labels.length === 0 && (!scene.fills || scene.fills.length === 0) ? (
                      <p className="text-slate-500">لا توجد تسميات حرة أو مربعات نص أو مساحات مظللة بعد.</p>
                    ) : (
                      <div className="space-y-2">
                        {scene.labels.map((lbl) => (
                          <div key={lbl.id} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={lbl.text}
                              onChange={(e) =>
                                commitSceneChange((prev) => ({
                                  ...prev,
                                  labels: prev.labels.map((l) =>
                                    l.id === lbl.id ? { ...l, text: e.target.value } : l
                                  ),
                                }))
                              }
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() => openLabelEditorModal(lbl)}
                              className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold whitespace-nowrap"
                            >
                              {isRtl ? 'الإطار والألوان' : 'Box Style'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                commitSceneChange((prev) => ({
                                  ...prev,
                                  labels: prev.labels.filter((l) => l.id !== lbl.id),
                                }))
                              }
                              className="p-1.5 rounded-lg border border-red-200 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        {(scene.fills || []).map((f, idx) => (
                          <div
                            key={f.id}
                            className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                          >
                            <span>منطقة مظللة رقم {idx + 1} ({f.pointIds.length} رؤوس)</span>
                            <button
                              type="button"
                              onClick={() =>
                                commitSceneChange((prev) => ({
                                  ...prev,
                                  fills: (prev.fills || []).filter((item) => item.id !== f.id),
                                }))
                              }
                              className="text-red-600 font-bold"
                            >
                              حذف التظليل
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT 5 COLS: DIRECT ATOMIC QUESTION AUTHORING */}
            <form
              onSubmit={handleSaveAndInsertQuestion}
              className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    {editingQuestionId
                      ? 'تعديل السؤال الهندسي المرتبط بالشكل'
                      : 'تأليف السؤال وإدراجه ملتصقاً بالشكل'}
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    يبقى الشكل مرتبطاً بالسؤال كوحدة واحدة عند خلط النماذج والطباعة A4 وWord.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    اسم الشكل في مكتبتي
                  </label>
                  <input
                    type="text"
                    value={shapeTitle}
                    onChange={(e) => setShapeTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    المرحلة الدراسية
                  </label>
                  <select
                    value={shapeGradeBand}
                    onChange={(e) =>
                      setShapeGradeBand(e.target.value as 'primary' | 'preparatory' | 'secondary' | 'general')
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="primary">المرحلة الابتدائية</option>
                    <option value="preparatory">المرحلة الإعدادية</option>
                    <option value="secondary">المرحلة الثانوية</option>
                    <option value="general">عام / جامعي</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    {isRtl ? 'وجهة حفظ السؤال' : 'Save Destination'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 mb-2">
                    <button
                      type="button"
                      onClick={() => setTargetDestination('exam')}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                        targetDestination === 'exam'
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                      }`}
                    >
                      {isRtl ? 'مجلد امتحان' : 'Exam Folder'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetDestination('bank')}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                        targetDestination === 'bank'
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                      }`}
                    >
                      {isRtl ? 'بنك الأسئلة' : 'Question Bank'}
                    </button>
                  </div>
                  {targetDestination === 'exam' ? (
                    <select
                      value={targetExamId}
                      onChange={(e) => setTargetExamId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                    >
                      <option value="">{isRtl ? '-- اختر مجلد الامتحان --' : '-- Select Exam --'}</option>
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.title} ({ex.subject})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          {isRtl ? 'بنك الأسئلة المستهدف' : 'Target Bank'}{requireBank ? ' *' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickBankOpen((v) => !v)}
                          className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          {isRtl ? '+ بنك جديد' : '+ New Bank'}
                        </button>
                      </div>
                      <select
                        value={targetBankId}
                        onChange={(e) => setTargetBankId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                      >
                        <option value="">{isRtl ? '-- اختر بنك الأسئلة --' : '-- Select Bank --'}</option>
                        {localBanks.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title}
                          </option>
                        ))}
                      </select>
                      {quickBankOpen && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={quickBankTitle}
                            onChange={(e) => setQuickBankTitle(e.target.value)}
                            placeholder={isRtl ? 'اسم البنك الجديد...' : 'New bank name...'}
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <button
                            type="button"
                            disabled={creatingBank}
                            onClick={() => void handleQuickCreateBank()}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            {creatingBank ? '...' : isRtl ? 'إنشاء' : 'Create'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {targetDestination === 'exam' && selectedExam && (
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                      {isRtl ? 'القسم داخل الامتحان' : 'Exam Section'}
                    </label>
                    <select
                      value={targetSectionId}
                      onChange={(e) => setTargetSectionId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    >
                      {selectedExam.sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Expanded Question Types, Marks, Difficulty */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    {isRtl ? 'نوع السؤال' : 'Question Type'}
                  </label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as QuestionType)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="mathematics">{isRtl ? 'مسألة / برهان هندسي' : 'Geometry Problem / Proof'}</option>
                    <option value="mcq_single">{isRtl ? 'اختر من متعدد (مفرد)' : 'Multiple Choice (Single)'}</option>
                    <option value="mcq_justify">{isRtl ? 'اختر من متعدد مع التعليل / التفسير' : 'MCQ with Justification'}</option>
                    <option value="mcq_multi">{isRtl ? 'اختر من متعدد (متعدد)' : 'Multiple Choice (Multi)'}</option>
                    <option value="true_false">{isRtl ? 'صح أو خطأ' : 'True / False'}</option>
                    <option value="fill_blank">{isRtl ? 'أكمل الفراغ' : 'Fill in Blank'}</option>
                    <option value="short_essay">{isRtl ? 'مقالي قصير' : 'Short Answer'}</option>
                    <option value="long_essay">{isRtl ? 'برهان مطوّل' : 'Long Proof'}</option>
                    <option value="diagram_label">{isRtl ? 'تحديد بيانات على الرسم' : 'Diagram Labeling'}</option>
                    <option value="comparison">{isRtl ? 'قارن بين قياسين' : 'Comparison'}</option>
                    <option value="assertion_reason">{isRtl ? 'السبب والنتيجة (التعليل)' : 'Assertion & Reason'}</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    {isRtl ? 'الدرجة' : 'Marks'}
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={qMarks}
                    onChange={(e) => setQMarks(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    {isRtl ? 'الصعوبة' : 'Difficulty'}
                  </label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="easy">{isRtl ? 'سهل' : 'Easy'}</option>
                    <option value="medium">{isRtl ? 'متوسط' : 'Medium'}</option>
                    <option value="hard">{isRtl ? 'صعب / تفكير عليا' : 'Hard / Higher-Order'}</option>
                  </select>
                </div>
              </div>

              {/* Question Stem + MS Word-grade Rich Formatting + Quick Diagram Toggle */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {isRtl ? 'نص السؤال (يدعم الخطوط، الألوان، التسطير، الأس والمنخفض)' : 'Question Stem (Rich Text & Formulas)'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="inline-flex items-center p-0.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[10px] font-bold"
                      title={isRtl ? 'اتجاه كتابة هذا السؤال (يمكن تغييره لهذا السؤال فقط)' : 'Per-question writing direction override'}
                    >
                      <button
                        type="button"
                        onClick={() => setLangOverride('ar')}
                        className={`px-2 py-0.5 rounded whitespace-nowrap ${
                          geoLang === 'ar'
                            ? 'bg-slate-900 dark:bg-blue-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isRtl ? 'عربي RTL' : 'AR RTL'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLangOverride('en')}
                        className={`px-2 py-0.5 rounded whitespace-nowrap ${
                          geoLang === 'en'
                            ? 'bg-blue-700 text-white'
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
                        ? isRtl ? 'إخفاء الإدراج السريع للشكل' : 'Hide Quick Shape Stamps'
                        : isRtl ? '+ إدراج سريع لشكل في اللوحة' : '+ Quick Insert Shape'}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(geoLang === 'en'
                    ? [
                        { label: 'Find length...', html: '<p>In the opposite figure: Find the length of the unknown side showing full steps.</p>' },
                        { label: 'Find angle...', html: '<p>In the opposite figure: Find m(&ang;...) stating your geometric reason.</p>' },
                        { label: 'Shaded area...', html: '<p>Calculate the area of the shaded region in the opposite figure (in terms of &pi; or &approx; 3.14).</p>' },
                        { label: 'Congruence / Similarity proof...', html: '<p>In the opposite figure: Prove that &triangle;ABC &cong; &triangle;..., then find the required measure.</p>' },
                      ]
                    : [
                        { label: 'أوجد طول...', html: '<p>في الشكل المقابل: أوجد طول الضلع المجهول موضحاً خطوات الحل.</p>' },
                        { label: 'أوجد قياس زاوية...', html: '<p>في الشكل المقابل: أوجد ق (&ang;...) مع ذكر السبب الهندسي.</p>' },
                        { label: 'مساحة المظلل...', html: '<p>احسب مساحة المنطقة المظللة في الشكل المقابل (بدلالة ط أو &approx; ٣,١٤).</p>' },
                        { label: 'برهان تطابق/تشابه...', html: '<p>في الشكل المقابل: أثبت أن &triangle; أ ب جـ &cong; &triangle; ... ثم أوجد المطلوب.</p>' },
                      ]
                  ).map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      onClick={() => setStemHtml(starter.html)}
                      className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-700 whitespace-nowrap"
                    >
                      + {starter.label}
                    </button>
                  ))}
                </div>
                <RichTextEditor
                  value={stemHtml}
                  onChange={setStemHtml}
                  dir={geoDir}
                  placeholder={geoLang === 'en' ? 'Write the givens and what is required to prove or calculate...' : 'اكتب معطيات المسألة والمطلوب إثباته أو حسابه...'}
                  minHeightClass="min-h-[96px]"
                />
              </div>

              {/* MCQ Options */}
              {['mcq_single', 'mcq_multi', 'mcq_justify', 'assertion_reason'].includes(qType) && (
                <div className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-slate-50/70 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {qType === 'mcq_justify'
                        ? isRtl
                          ? 'الاختيارات (حدّد الإجابة الصحيحة — ويظهر للطالب سطر للتعليل):'
                          : 'Answer Choices (mark correct — prints a justification line):'
                        : isRtl
                        ? 'الاختيارات (حدّد الإجابة الصحيحة يدوياً):'
                        : 'Answer Choices (mark correct choice):'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMcqOptions((prev) => [...prev, { id: makeUid('opt'), textHtml: '', isCorrect: false }])
                      }
                      className="text-[11px] font-bold text-blue-700 dark:text-blue-400"
                    >
                      {isRtl ? '+ إضافة اختيار' : '+ Add Choice'}
                    </button>
                  </div>
                  {mcqOptions.map((opt, idx) => (
                    <div key={opt.id} className="flex items-start gap-2">
                      <input
                        type={qType === 'mcq_multi' ? 'checkbox' : 'radio'}
                        name="geo_mcq_correct"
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
                          syncGeoMcqModelAnswer(nextOpts, qType);
                        }}
                        className="mt-2.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <RichTextEditor
                          compact
                          dir={geoDir}
                          value={opt.textHtml}
                          onChange={(html) => {
                            const nextOpts = mcqOptions.map((o, i) => (i === idx ? { ...o, textHtml: html } : o));
                            setMcqOptions(nextOpts);
                            if (opt.isCorrect) syncGeoMcqModelAnswer(nextOpts, qType);
                          }}
                          placeholder={geoLang === 'en' ? `Option ${idx + 1}...` : `الاختيار ${idx + 1}...`}
                          minHeightClass="min-h-[42px]"
                        />
                      </div>
                      {mcqOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setMcqOptions((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-600 p-1 mt-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {isRtl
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
                        <span>{isRtl ? 'لا — يظل كما هو (افتراضي)' : 'No — Keep Fixed'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLockOptionOrder(false)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold whitespace-nowrap ${
                          !lockOptionOrder ? 'bg-sky-700 text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>{isRtl ? 'نعم — عشوائي' : 'Yes — Shuffle'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* True/False Selector */}
              {qType === 'true_false' && (
                <div className="flex items-center gap-4 text-xs font-bold">
                  <label className="flex items-center gap-1.5">
                    <input type="radio" checked={trueFalseAnswer} onChange={() => setTrueFalseAnswer(true)} />
                    {isRtl ? 'العبارة صحيحة' : 'True'}
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input type="radio" checked={!trueFalseAnswer} onChange={() => setTrueFalseAnswer(false)} />
                    {isRtl ? 'العبارة خاطئة' : 'False'}
                  </label>
                </div>
              )}

              {/* Multi-Part Sub-Questions */}
              {!['mcq_single', 'mcq_multi', 'mcq_justify', 'true_false', 'assertion_reason'].includes(qType) && (
                <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-slate-50/60 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isRtl ? 'مطالب فرعية على نفس الشكل (أولاً، ثانياً...)' : 'Sub-Questions on Same Figure (a, b...)'}
                    </span>
                    <button
                      type="button"
                      onClick={addSubQuestion}
                      className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {isRtl ? 'إضافة مطلوب' : 'Add Sub-Question'}
                    </button>
                  </div>
                  {subQuestions.map((sq, idx) => (
                    <div key={sq.id} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500">
                          {isRtl ? `المطلوب (${idx + 1})` : `Part (${idx + 1})`}
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0.5}
                            step={0.5}
                            value={sq.marks}
                            onChange={(e) =>
                              setSubQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, marks: Number(e.target.value) } : item
                                )
                              )
                            }
                            className="w-16 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => setSubQuestions((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-600 text-[11px] font-bold"
                          >
                            {isRtl ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      </div>
                      <RichTextEditor
                        compact
                        dir={geoDir}
                        value={sq.stemHtml}
                        onChange={(html) =>
                          setSubQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, stemHtml: html } : item))
                          )
                        }
                        placeholder={geoLang === 'en' ? 'e.g., Prove that triangle ABC is congruent to...' : 'مثال: أثبت أن المثلث أ ب جـ يطابق المثلث...'}
                        minHeightClass="min-h-[44px]"
                      />
                      <RichTextEditor
                        compact
                        dir={geoDir}
                        value={sq.modelAnswerHtml}
                        onChange={(html) =>
                          setSubQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, modelAnswerHtml: html } : item
                            )
                          )
                        }
                        placeholder={geoLang === 'en' ? 'Model answer for this part...' : 'الإجابة النموذجية لهذا المطلوب...'}
                        minHeightClass="min-h-[44px]"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Model Answer, Answer Lines, Drawing Box & Page Control */}
              <div className="space-y-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {isRtl ? 'نموذج الإجابة الإلزامي (يُحفظ في مفتاح التصحيح)' : 'Mandatory Model Answer (Saved to Answer Key)'}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setModelAnswerHtml((prev) =>
                          `${prev ? `${prev}` : ''}<p><strong>${geoLang === 'en' ? 'Geometric Analysis:' : 'التحليل الهندسي:'}</strong> ${geoLang === 'en' ? geoAnalysis.summaryEn : geoAnalysis.summaryAr}</p>`
                        )
                      }
                      className="px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-[10px] font-bold text-blue-700 dark:text-blue-300"
                    >
                      {isRtl ? '+ إدراج القياسات التلقائية للرسم' : '+ Insert Auto Figure Measurements'}
                    </button>
                  </div>
                  <RichTextEditor
                    value={modelAnswerHtml}
                    onChange={setModelAnswerHtml}
                    dir={geoDir}
                    placeholder={geoLang === 'en' ? 'Write complete model answer and solution steps...' : 'اكتب نموذج الإجابة وخطوات الحل كاملة...'}
                    minHeightClass="min-h-[82px]"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {!['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(qType) && (
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
                        {qType === 'mcq_justify'
                          ? isRtl ? 'توزيع الدرجات (الاختيار + التعليل)' : 'Score Split (Choice + Reason)'
                          : isRtl ? 'توزيع الدرجات (اختياري)' : 'Rubric (Optional)'}
                      </label>
                      <input
                        type="text"
                        dir={geoDir}
                        value={stripSimpleHtml(rubricHtml)}
                        onChange={(e) => setRubricHtml(e.target.value)}
                        placeholder={
                          qType === 'mcq_justify'
                            ? geoLang === 'en' ? '1pt choice + 2pt reason' : 'درجة للاختيار + درجتان للتعليل'
                            : geoLang === 'en' ? '1pt construction + 2pt proof' : 'درجة للعمل + درجتان للبرهان'
                        }
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      />
                    </div>
                  )}
                  {!['mcq_single', 'mcq_multi', 'true_false', 'assertion_reason'].includes(qType) && (
                    <>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
                          {isRtl ? 'أسطر حل الطالب' : 'Answer Lines'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          value={answerLines}
                          onChange={(e) => setAnswerLines(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
                          {isRtl ? 'صندوق رسم (مم)' : 'Drawing Box (mm)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          step={5}
                          value={drawingBoxMm}
                          onChange={(e) => setDrawingBoxMm(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block mb-1">
                    {isRtl ? 'موضع الشكل بالنسبة للسؤال في الورقة A4 وWord' : 'Figure Placement on A4 & Word'}
                  </label>
                  <select
                    value={geometryPlacement}
                    onChange={(e) => setGeometryPlacement(e.target.value as GeometryPlacement)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="below">{isRtl ? 'أسفل نص السؤال (قياسي)' : 'Below Stem (Standard)'}</option>
                    <option value="side_end">{isRtl ? 'بجانب السؤال — نهاية السطر (النص يميناً والشكل يساراً)' : 'Beside Stem — Line End'}</option>
                    <option value="side_start">{isRtl ? 'بجانب السؤال — بداية السطر' : 'Beside Stem — Line Start'}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px] pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={forceNewPageBefore}
                      onChange={(e) => setForceNewPageBefore(e.target.checked)}
                    />
                    {isRtl ? 'بدء صفحة جديدة قبل هذا السؤال' : 'Start new page before this question'}
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={isolateOnOwnPage}
                      onChange={(e) => setIsolateOnOwnPage(e.target.checked)}
                    />
                    {isRtl ? 'وضع السؤال بمفرده في صفحة' : 'Isolate question on own page'}
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? isRtl ? 'جاري الحفظ والربط...' : 'Saving & linking...'
                  : editingQuestionId
                  ? isRtl ? 'تحديث الشكل والسؤال في الامتحان' : 'Update Figure & Question'
                  : targetDestination === 'exam' && targetExamId
                  ? isRtl ? 'حفظ الشكل وإدراج السؤال في الامتحان' : 'Save Figure & Insert to Exam'
                  : isRtl ? 'حفظ الشكل والسؤال في بنك الأسئلة' : 'Save Figure & Question to Bank'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONAL SAVED GEOMETRY BANK */}
      {activeTab === 'bank' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">مكتبتي الهندسية المحفوظة</h2>
              <p className="text-xs text-slate-500">
                أرشيفك الخاص من الرسومات الهندسية الجاهزة لإعادة الاستخدام أو التعديل في أي امتحان.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                placeholder="بحث باسم الشكل..."
                className="ps-8 pe-7 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-full"
              />
              {bankSearch && (
                <button
                  type="button"
                  onClick={() => setBankSearch('')}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {shapesLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">جاري تحميل أشكال المكتبة...</div>
          ) : filteredBank.length === 0 ? (
            <div className="py-14 text-center space-y-3 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              <Compass className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                لا توجد أشكال محفوظة في مكتبتك بعد
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold"
              >
                افتح لوحة الرسم لإنشاء أول شكل
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBank.map((rec) => (
                <div
                  key={rec.id}
                  className="border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 flex flex-col justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40"
                >
                  <div className="space-y-2">
                    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                      <GeometrySvgRenderer scene={rec.scene} className="w-full h-40 object-contain" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{rec.title}</h3>
                      <span className="text-[10px] font-bold text-blue-700 dark:text-blue-300 shrink-0">
                        {rec.gradeBand === 'primary'
                          ? 'ابتدائي'
                          : rec.gradeBand === 'preparatory'
                          ? 'إعدادي'
                          : rec.gradeBand === 'secondary'
                          ? 'ثانوي'
                          : 'عام'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => loadSavedShapeIntoCanvas(rec)}
                      className="flex-1 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                    >
                      فتح في الاستوديو والتعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedShape(rec.id)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      title="حذف الشكل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EDUCATOR USAGE GUIDE */}
      {activeTab === 'guide' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5 text-lg font-bold text-slate-900 dark:text-white">
            <BookOpen className="w-5 h-5 text-blue-600" />
            دليل معلم الرياضيات لاستخدام مكتبة الهندسة المستوية
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">1. تعديل الأطوال والزوايا على الرسم فعلياً</h3>
              <p className="text-xs">
                من تبويب «الأضلاع» أو «الزوايا»، اكتب الطول أو الدرجة الحقيقية ثم اضغط «تطبيق» ليتحرك الشكل فعلياً في اللوحة وفق مقياس رسم دقيق ومتناسب.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">2. منشئ الأشكال القياسي ودمج الأشكال</h3>
              <p className="text-xs">
                استخدم «منشئ قياسي دقيق» لرسم مثلث بثلاثة أضلاع أو بضلعين وزاوية أو مضلع منتظم أو شعاع بزاوية محددة، مع إمكانية دمج أكثر من شكل فوق نفس اللوحة.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">3. الإنشاءات الهندسية المساعدة</h3>
              <p className="text-xs">
                أضف نقطة منتصف، أو أسقط عموداً بزاوية قائمة تلقائية ∟، أو ارسم خطاً موازياً، أو أنشئ منصّف زاوية بضغطة زر واحدة مع إمكانية التراجع الفوري Ctrl+Z.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">4. الالتصاق الكامل بالامتحان وتعديل الإعدادات</h3>
              <p className="text-xs">
                عند حفظ السؤال، يبقى الشكل ملتصقاً به في الورقة الرسمية A4 وWord وتوليد النماذج، ويمكنك ضبط تفضيلاتك الثابتة لهذه المكتبة من صفحة «الإعدادات العامة».
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Text Box Multiline & Border/Fill Styling Modal */}
      {labelModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLabelModal(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitSceneChange((prev) => ({
                ...prev,
                labels: prev.labels.map((l) =>
                  l.id === labelModal.id
                    ? {
                        ...l,
                        text: labelModal.text.trim() ? labelModal.text : l.text,
                        color: labelModal.color,
                        fontSize: labelModal.fontSize,
                        fontWeight: labelModal.fontWeight,
                        boxStyle: labelModal.boxStyle,
                        borderColor: labelModal.borderColor,
                        bgColor: labelModal.bgColor,
                        borderRadius: labelModal.borderRadius,
                        padding: labelModal.padding,
                      }
                    : l
                ),
              }));
              setLabelModal(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-base">
              {isRtl ? 'تحرير مربع النص الهندسي والإطار' : 'Edit Geometry Text Box'}
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold">{isRtl ? 'النص أو المعطى (يدعم عدة أسطر)' : 'Multiline Text'}</span>
                <textarea
                  rows={3}
                  value={labelModal.text}
                  onChange={(e) => setLabelModal({ ...labelModal, text: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span>{isRtl ? 'نمط الإطار' : 'Frame Style'}</span>
                  <select
                    value={labelModal.boxStyle}
                    onChange={(e) =>
                      setLabelModal({ ...labelModal, boxStyle: e.target.value as 'none' | 'solid' | 'dashed' })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="none">{isRtl ? 'بدون إطار' : 'No Frame'}</option>
                    <option value="solid">{isRtl ? 'إطار متصل' : 'Solid Frame'}</option>
                    <option value="dashed">{isRtl ? 'إطار متقطع' : 'Dashed Frame'}</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span>{isRtl ? 'حجم الخط' : 'Font Size'}</span>
                  <input
                    type="number"
                    min={9}
                    max={24}
                    value={labelModal.fontSize}
                    onChange={(e) =>
                      setLabelModal({
                        ...labelModal,
                        fontSize: Math.max(9, Math.min(24, Number(e.target.value) || 13)),
                      })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span>{isRtl ? 'سُمك الخط' : 'Weight'}</span>
                  <select
                    value={labelModal.fontWeight}
                    onChange={(e) =>
                      setLabelModal({ ...labelModal, fontWeight: e.target.value as 'bold' | 'normal' })
                    }
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="bold">{isRtl ? 'عريض' : 'Bold'}</option>
                    <option value="normal">{isRtl ? 'عادي' : 'Normal'}</option>
                  </select>
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span>{isRtl ? 'لون الإطار (أبيض / أسود / ألوان)' : 'Border Color'}</span>
                  <div className="flex items-center gap-1.5">
                    {['#ffffff', '#0f172a', '#94a3b8', '#1d4ed8', '#b91c1c', '#047857'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setLabelModal({
                            ...labelModal,
                            borderColor: c,
                            boxStyle: labelModal.boxStyle === 'none' ? 'solid' : labelModal.boxStyle,
                          })
                        }
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded border ${
                          labelModal.borderColor === c ? 'ring-2 ring-blue-500 border-blue-600' : 'border-slate-400'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={labelModal.borderColor}
                      onChange={(e) => setLabelModal({ ...labelModal, borderColor: e.target.value })}
                      className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span>{isRtl ? 'خلفية المربع' : 'Box Background'}</span>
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
                          setLabelModal({
                            ...labelModal,
                            bgColor: bg.val,
                            color:
                              bg.val === '#0f172a'
                                ? '#ffffff'
                                : labelModal.color === '#ffffff'
                                ? '#0f172a'
                                : labelModal.color,
                          })
                        }
                        style={{ backgroundColor: bg.val === 'transparent' ? undefined : bg.val }}
                        className={`w-6 h-6 rounded border text-[11px] font-bold flex items-center justify-center ${
                          labelModal.bgColor === bg.val ? 'ring-2 ring-blue-500 border-blue-600' : 'border-slate-400'
                        }`}
                      >
                        {bg.lbl}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={labelModal.bgColor === 'transparent' ? '#ffffff' : labelModal.bgColor}
                      onChange={(e) => setLabelModal({ ...labelModal, bgColor: e.target.value })}
                      className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span>{isRtl ? 'لون النص' : 'Text Color'}</span>
                  <div className="flex items-center gap-1.5">
                    {['#0f172a', '#ffffff', '#1d4ed8', '#b91c1c', '#047857'].map((tc) => (
                      <button
                        key={tc}
                        type="button"
                        onClick={() => setLabelModal({ ...labelModal, color: tc })}
                        style={{ backgroundColor: tc }}
                        className={`w-6 h-6 rounded border ${
                          labelModal.color === tc ? 'ring-2 ring-blue-500 border-blue-600' : 'border-slate-400'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={labelModal.color}
                      onChange={(e) => setLabelModal({ ...labelModal, color: e.target.value })}
                      className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLabelModal(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                {isRtl ? 'تطبيق التعديل' : 'Apply Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
