import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Copy,
  Cpu,
  Crop,
  Database,
  Download,
  Eye,
  EyeOff,
  FileEdit,
  FileJson,
  FileText,
  History,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Leaf,
  Lock,
  Palette,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BookletBlockView,
  BookletCoverVisual,
  BookletDocumentRenderer,
  BookletFrameOverlay,
  BookletHeadingVisual,
  BookletPageNumberBadge,
  BookletPageView,
} from '../../components/BookletRenderer';
import { RichTextEditor } from '../../components/RichTextEditor';
import { useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import {
  computeBookletVerificationHash,
  exportBookletToDocx,
  exportBookletToPdf,
  paginateBooklet,
} from '../../lib/bookletEngine';
import {
  BOOKLET_ANSWER_SPACE_STYLES,
  BOOKLET_BINDING_OPTIONS,
  BOOKLET_BLOCK_META,
  BOOKLET_BOX_STYLES,
  BOOKLET_CATEGORIES,
  BOOKLET_CONTENT_LANGUAGE_PRESETS,
  BOOKLET_COVER_TEMPLATES,
  BOOKLET_DIVIDER_STYLES,
  BOOKLET_FONT_OPTIONS,
  BOOKLET_FORMAT_SPECS,
  BOOKLET_HEADING_STYLES,
  BOOKLET_IMAGE_TEXT_LAYOUTS,
  BOOKLET_PAGE_FRAMES,
  BOOKLET_PAGE_NUMBER_BADGES,
  BOOKLET_PAGE_SURFACES,
  BOOKLET_QUESTION_BOX_STYLES,
  BOOKLET_RUNNING_STYLES,
  BOOKLET_STAGES,
  BOOKLET_STARTER_BLUEPRINTS,
  BOOKLET_THEMES,
  BOOKLET_TOC_STYLES,
  BOOKLET_UNIT_NUMBER_STYLES,
  BOOKLET_UNIT_TERM_PRESETS,
  buildConfigFromTheme,
  createEmptyBlock,
  createNewBookletFromBlueprint,
  formatChapterNumberLabel,
  generateBookletSerial,
} from '../../lib/bookletPresets';
import {
  BookletBatchExportModal,
  BookletBrandAndSnapshotsModal,
  BookletPreflightModal,
  BookletSmartImportModal,
  BookletStyleSwitcherModal,
  BookletWizardModal,
} from '../../components/BookletStudioModals';
import {
  auditBookletQuality,
  buildGuidedBookletDraft,
  computeSpineWidthMm,
  loadBookletSnapshots,
  loadCustomBlockTemplates,
  loadTeacherBrandKit,
  saveBookletSnapshot,
  saveCustomBlockTemplates,
  saveTeacherBrandKit,
  type BookletQualityIssue,
} from '../../lib/bookletSmartTools';
import { LivePageCanvas } from '../../components/booklet/LivePageCanvas';
import { PublishingAlgorithmsPanel } from '../../components/booklet/PublishingAlgorithmsPanel';
import {
  WHOLE_PAGE_TEMPLATES,
  analyzeBookletMetrics,
  clearLocalRecoveryMirror,
  getLastOpenedBooklet,
  loadLocalRecoveryMirror,
  makeConclusionBlock,
  makeIntroBlock,
  pushBookletHistory,
  rememberLastOpenedBooklet,
  saveLocalRecoveryMirror,
  type BookletHistoryState,
  type SmartPreflightIssue,
} from '../../lib/bookletEngineAlgorithms';
import type {
  BookletAnswerSpaceStyle,
  BookletBlock,
  BookletBlockType,
  BookletBoxStyleId,
  BookletBrandKit,
  BookletChapter,
  BookletCustomBlockTemplate,
  BookletDesignConfig,
  BookletExportRecord,
  BookletFormat,
  BookletHeadingStyleId,
  BookletImageTextLayout,
  BookletPageFrameId,
  BookletPageNumberBadgeId,
  BookletPageSurface,
  BookletQuestionBoxStyleId,
  BookletRecord,
  BookletSnapshot,
  BookletStageBand,
  BookletSubjectCategory,
} from '../../types/booklet';
import type {
  AlgebraDiagramRecord,
  ChemistryDiagramRecord,
  ExamFolder,
  PlaneGeometryShapeRecord,
  PhysicsDiagramRecord,
  Question,
  QuestionBank,
} from '../../types/exam';

type WorkspaceTab = 'content' | 'design' | 'settings' | 'protection' | 'preview';

export function BookletStudioPage({
  questions = [],
  exams = [],
  banks = [],
  onBack,
}: {
  questions?: Question[];
  exams?: ExamFolder[];
  banks?: QuestionBank[];
  onBack: () => void;
}) {
  const { user, dialect, language, apiFetch, uploadImage, notify } = useApp();
  const isAr = language === 'ar';

  const [booklets, setBooklets] = useState<BookletRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBooklet, setActiveBooklet] = useState<BookletRecord | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Library Hub Filters
  const [hubSearch, setHubSearch] = useState('');
  const [hubCatFilter, setHubCatFilter] = useState<BookletSubjectCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Full-Page New Booklet Creation Screen
  const [newBookletOpen, setNewBookletOpen] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newDraftForm, setNewDraftForm] = useState<{
    title: string;
    subject: string;
    category: BookletSubjectCategory;
    stage: BookletStageBand;
    gradeLevel: string;
    language: 'ar' | 'en';
    format: BookletFormat;
    themeId: string;
    editionMode: 'student' | 'teacher';
    authorName: string;
    institution: string;
    description: string;
    initialChapters: number;
    includeDivider: boolean;
  }>({
    title: '',
    subject: user?.specialization || '',
    category: 'math',
    stage: 'secondary',
    gradeLevel: '',
    language: isAr ? 'ar' : 'en',
    format: 'a4_portrait',
    themeId: BOOKLET_THEMES[0].id,
    editionMode: 'student',
    authorName: user?.fullName || '',
    institution: user?.institution || '',
    description: '',
    initialChapters: 1,
    includeDivider: true,
  });

  // Full-Page Workspace Navigation & Editor State (persisted across F5 refresh!)
  const navStorageKey = `examstore_booklet_nav_v1:${user?.id || 'anon'}`;
  const initialBookletNav = useMemo(() => {
    try {
      const raw = window.localStorage.getItem(navStorageKey);
      if (!raw) return null;
      return JSON.parse(raw) as {
        activeBookletId?: string | null;
        workspaceTab?: WorkspaceTab;
        contentEditorMode?: 'live_page' | 'list';
        designSubTab?: 'themes' | 'covers' | 'boxes' | 'cover_info';
      };
    } catch {
      return null;
    }
  }, [navStorageKey]);
  const didAutoRestoreRef = useRef(false);

  const [hubSection, setHubSection] = useState<'mine' | 'templates'>('mine');
  const [contentEditorMode, setContentEditorMode] = useState<'live_page' | 'list'>(
    initialBookletNav?.contentEditorMode === 'list' ? 'list' : 'live_page'
  );
  const [algorithmsOpen, setAlgorithmsOpen] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'pending' | 'saving' | 'saved'>('idle');
  const [history, setHistory] = useState<BookletHistoryState>({ past: [], future: [] });
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(
    initialBookletNav?.workspaceTab &&
      ['content', 'design', 'settings', 'protection', 'preview'].includes(initialBookletNav.workspaceTab)
      ? initialBookletNav.workspaceTab
      : 'content'
  );
  const [quickInsertGroup, setQuickInsertGroup] = useState<'content' | 'study' | 'practice' | 'media'>('content');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [selectedBlockId, setSelectedBlockId] = useState<string>('');
  const [previewScope, setPreviewScope] = useState<'chapter' | 'full'>('full');
  const [previewZoom, setPreviewZoom] = useState<number>(0.68);
  const [designSubTab, setDesignSubTab] = useState<'themes' | 'covers' | 'boxes' | 'cover_info'>(
    initialBookletNav?.designSubTab &&
      ['themes', 'covers', 'boxes', 'cover_info'].includes(initialBookletNav.designSubTab)
      ? initialBookletNav.designSubTab
      : 'themes'
  );
  const [coverCatFilter, setCoverCatFilter] = useState<BookletSubjectCategory>('all');
  const [themeCatFilter, setThemeCatFilter] = useState<BookletSubjectCategory>('all');

  // Import from Question Bank / Exam Folders modal
  const [bankPickerOpen, setBankPickerOpen] = useState(false);
  const [bankPickerSource, setBankPickerSource] = useState<'all' | 'banks' | 'exams'>('all');
  const [bankPickerScopeId, setBankPickerScopeId] = useState<string>('');
  const [bankPickerSearch, setBankPickerSearch] = useState('');
  const [bankDiffFilter, setBankDiffFilter] = useState<string>('all');
  const [bankTypeFilter, setBankTypeFilter] = useState<string>('all');
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([]);

  // CAD Diagram picker modal
  const [diagramPickerOpen, setDiagramPickerOpen] = useState(false);
  const [diagramKind, setDiagramKind] = useState<'geometry' | 'physics' | 'chemistry' | 'algebra'>('geometry');
  const [geoBank, setGeoBank] = useState<PlaneGeometryShapeRecord[]>([]);
  const [phyBank, setPhyBank] = useState<PhysicsDiagramRecord[]>([]);
  const [chemBank, setChemBank] = useState<ChemistryDiagramRecord[]>([]);
  const [algBank, setAlgBank] = useState<AlgebraDiagramRecord[]>([]);

  // Export & History State
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ done: number; total: number } | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [exportLogs, setExportLogs] = useState<BookletExportRecord[]>([]);
  const fullExportRef = useRef<HTMLDivElement | null>(null);
  const coverUploadRef = useRef<HTMLInputElement | null>(null);
  const backCoverUploadRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);
  const pageTextureUploadRef = useRef<HTMLInputElement | null>(null);
  const blockImgUploadRef = useRef<HTMLInputElement | null>(null);

  // Stages 1–6 Studio Modals, Thumbnail Strip & Private Local Libraries
  const [wizardOpen, setWizardOpen] = useState(false);
  const [smartImportOpen, setSmartImportOpen] = useState(false);
  const [styleSwitcherOpen, setStyleSwitcherOpen] = useState(false);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [batchExportOpen, setBatchExportOpen] = useState(false);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [focusedPageIdx, setFocusedPageIdx] = useState(0);
  const [windowedMode, setWindowedMode] = useState(false);
  const [brandKit, setBrandKit] = useState<BookletBrandKit | null>(null);
  const [customBlocks, setCustomBlocks] = useState<BookletCustomBlockTemplate[]>([]);
  const [snapshots, setSnapshots] = useState<BookletSnapshot[]>([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchProgressText, setBatchProgressText] = useState('');
  const [batchOverrideBooklet, setBatchOverrideBooklet] = useState<BookletRecord | null>(null);
  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    setBrandKit(loadTeacherBrandKit(user.id));
    setCustomBlocks(loadCustomBlockTemplates(user.id));
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !activeBooklet?.id) {
      setSnapshots([]);
      return;
    }
    setSnapshots(loadBookletSnapshots(user.id, activeBooklet.id));
  }, [user?.id, activeBooklet?.id]);

  const persistBookletNav = (next: {
    activeBookletId?: string | null;
    workspaceTab?: WorkspaceTab;
    contentEditorMode?: 'live_page' | 'list';
    designSubTab?: 'themes' | 'covers' | 'boxes' | 'cover_info';
  }) => {
    try {
      window.localStorage.setItem(navStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!didAutoRestoreRef.current) return;
    persistBookletNav({
      activeBookletId: activeBooklet?.id || null,
      workspaceTab,
      contentEditorMode,
      designSubTab,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBooklet?.id, workspaceTab, contentEditorMode, designSubTab, navStorageKey]);

  const loadBooklets = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ booklets: BookletRecord[] }>('/api/booklets');
      const list = res.booklets || [];
      setBooklets(list);
      if (!didAutoRestoreRef.current) {
        didAutoRestoreRef.current = true;
        const savedId = initialBookletNav?.activeBookletId;
        if (savedId) {
          const found = list.find((item) => item.id === savedId);
          if (found) {
            openBooklet(found, {
              preserveTab: true,
              workspaceTab: initialBookletNav?.workspaceTab || 'content',
              contentEditorMode: initialBookletNav?.contentEditorMode || 'live_page',
              designSubTab: initialBookletNav?.designSubTab || 'themes',
            });
          }
        }
      }
    } catch (err) {
      didAutoRestoreRef.current = true;
      notify(err instanceof Error ? err.message : pickDialect(dialect, 'تعذر تحميل المذكرات', 'مشكلة في تحميل الملازم', 'Failed to load booklets'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBooklets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load CAD diagram banks lazily when diagram picker opens
  useEffect(() => {
    if (!diagramPickerOpen) return;
    const slugs = user?.installedLibraries || [];
    if (slugs.includes('plane_geometry') && geoBank.length === 0) {
      apiFetch<{ shapes: PlaneGeometryShapeRecord[] }>('/api/geometry-shapes').then((r) => setGeoBank(r.shapes || [])).catch(() => {});
    }
    if (slugs.includes('physics_circuits') && phyBank.length === 0) {
      apiFetch<{ shapes: PhysicsDiagramRecord[] }>('/api/physics-shapes').then((r) => setPhyBank(r.shapes || [])).catch(() => {});
    }
    if (slugs.includes('chemistry_organic') && chemBank.length === 0) {
      apiFetch<{ shapes: ChemistryDiagramRecord[] }>('/api/chemistry-shapes').then((r) => setChemBank(r.shapes || [])).catch(() => {});
    }
    if (slugs.includes('algebra_studio') && algBank.length === 0) {
      apiFetch<{ shapes: AlgebraDiagramRecord[] }>('/api/algebra-shapes').then((r) => setAlgBank(r.shapes || [])).catch(() => {});
    }
  }, [diagramPickerOpen, user?.installedLibraries, apiFetch, geoBank.length, phyBank.length, chemBank.length, algBank.length]);

  const openBooklet = (
    b: BookletRecord,
    opts?: {
      preserveTab?: boolean;
      workspaceTab?: WorkspaceTab;
      contentEditorMode?: 'live_page' | 'list';
      designSubTab?: 'themes' | 'covers' | 'boxes' | 'cover_info';
    }
  ) => {
    let resolved = b;
    let recovered = false;
    if (user?.id) {
      rememberLastOpenedBooklet(user.id, b.id);
      const mirror = loadLocalRecoveryMirror(user.id, b.id);
      const serverTs = Date.parse(b.updatedAt || '') || 0;
      if (mirror && mirror.savedAt > serverTs + 1500) {
        resolved = mirror.booklet;
        recovered = true;
      }
    }
    setActiveBooklet(resolved);
    setNewBookletOpen(false);
    setHistory({ past: [], future: [] });
    setDirty(recovered);
    setAutoSaveState(recovered ? 'pending' : 'saved');
    const firstCh = resolved.chapters[0];
    setSelectedChapterId(firstCh?.id || '');
    setSelectedBlockId(firstCh?.blocks[0]?.id || '');
    if (opts?.preserveTab) {
      if (opts.workspaceTab) setWorkspaceTab(opts.workspaceTab);
      if (opts.contentEditorMode) setContentEditorMode(opts.contentEditorMode);
      if (opts.designSubTab) setDesignSubTab(opts.designSubTab);
    } else {
      setWorkspaceTab('content');
      setContentEditorMode('live_page');
    }
    persistBookletNav({
      activeBookletId: resolved.id,
      workspaceTab: opts?.preserveTab ? opts.workspaceTab || workspaceTab : 'content',
      contentEditorMode: opts?.preserveTab ? opts.contentEditorMode || contentEditorMode : 'live_page',
      designSubTab: opts?.preserveTab ? opts.designSubTab || designSubTab : designSubTab,
    });
    setPreviewZoom(resolved.config.format === 'slides_16_9' ? 0.62 : resolved.config.format === 'a5_pocket' ? 0.86 : 0.72);
    if (recovered) {
      notify(isAr ? 'تم استرجاع آخر تعديلاتك غير المحفوظة تلقائياً' : 'Recovered your latest unsaved edits automatically', 'info');
    }
    apiFetch<{ exports: BookletExportRecord[] }>(`/api/booklets/${b.id}/exports`)
      .then((r) => setExportLogs(r.exports || []))
      .catch(() => setExportLogs([]));
  };

  const handleCreateFromBlueprint = async (bpId: string) => {
    const bp = BOOKLET_STARTER_BLUEPRINTS.find((x) => x.id === bpId) || BOOKLET_STARTER_BLUEPRINTS[0];
    const draft = createNewBookletFromBlueprint(bp, user?.fullName || '', user?.institution || '', isAr ? 'ar' : 'en');
    try {
      const res = await apiFetch<{ booklet: BookletRecord }>('/api/booklets', {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      setBooklets((prev) => [res.booklet, ...prev]);
      openBooklet(res.booklet);
      notify(pickDialect(dialect, 'تم إنشاء المذكرة بنجاح', 'تم إنشاء الملزمة بنجاح', 'Booklet created'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create booklet', 'error');
    }
  };

  const openNewBookletPage = () => {
    setNewDraftForm({
      title: '',
      subject: user?.specialization || '',
      category: 'math',
      stage: 'secondary',
      gradeLevel: '',
      language: isAr ? 'ar' : 'en',
      format: 'a4_portrait',
      themeId: BOOKLET_THEMES[0].id,
      editionMode: 'student',
      authorName: user?.fullName || '',
      institution: user?.institution || '',
      description: '',
      initialChapters: 1,
      includeDivider: true,
    });
    setNewBookletOpen(true);
  };

  const handleCreateFromNewPage = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newDraftForm.title.trim();
    if (!title) {
      notify(pickDialect(dialect, 'يرجى كتابة عنوان المذكرة أولاً', 'اكتب اسم الملزمة الأول', 'Please enter a booklet title'), 'error');
      return;
    }
    setCreatingNew(true);
    try {
      const lang = newDraftForm.language;
      const theme = BOOKLET_THEMES.find((t) => t.id === newDraftForm.themeId) || BOOKLET_THEMES[0];
      const config = buildConfigFromTheme(
        theme,
        {
          format: newDraftForm.format,
          editionMode: newDraftForm.editionMode,
          headerTextLeft: title,
          headerTeacherName: newDraftForm.authorName.trim(),
        },
        {
          teacherName: newDraftForm.authorName.trim(),
          institution: newDraftForm.institution.trim(),
          lang,
          title,
        }
      );
      const count = Math.max(1, Math.min(12, newDraftForm.initialChapters || 1));
      const chapters: BookletChapter[] = Array.from({ length: count }, (_, idx) => ({
        id: `ch_${Date.now().toString(36)}_${idx}`,
        orderIndex: idx,
        numberLabel: lang === 'ar' ? `الفصل ${idx + 1}` : `Chapter ${idx + 1}`,
        title: lang === 'ar' ? (idx === 0 ? 'مقدمة ومفاهيم الدرس الأول' : `الدرس ${idx + 1}`) : idx === 0 ? 'Lesson 1' : `Lesson ${idx + 1}`,
        showDividerPage: newDraftForm.includeDivider,
        blocks: idx === 0 ? [createEmptyBlock('heading', lang), createEmptyBlock('text', lang)] : [createEmptyBlock('text', lang)],
      }));
      const draft = {
        title,
        subject: newDraftForm.subject.trim() || (lang === 'ar' ? 'عام' : 'General'),
        category: newDraftForm.category,
        stage: newDraftForm.stage,
        gradeLevel: newDraftForm.gradeLevel.trim() || (lang === 'ar' ? 'الصف الدراسي' : 'Grade Level'),
        language: lang,
        description: newDraftForm.description.trim(),
        pageCountEstimate: count * 2 + 2,
        config,
        chapters,
      };
      const res = await apiFetch<{ booklet: BookletRecord }>('/api/booklets', {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      setBooklets((prev) => [res.booklet, ...prev]);
      openBooklet(res.booklet);
      notify(pickDialect(dialect, 'تم إنشاء المذكرة — ابدأ الكتابة الآن في الصفحة الكاملة', 'تم إنشاء الملزمة بنجاح', 'Booklet created'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create booklet', 'error');
    } finally {
      setCreatingNew(false);
    }
  };

  const handleCreateFromWizard = async (draft: ReturnType<typeof buildGuidedBookletDraft>) => {
    try {
      const res = await apiFetch<{ booklet: BookletRecord }>('/api/booklets', {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      setBooklets((prev) => [res.booklet, ...prev]);
      openBooklet(res.booklet);
      notify(pickDialect(dialect, 'تم إنشاء المذكرة الكاملة من المعالج الذكي', 'الملزمة اتعملت بالكامل وجاهزة', 'Booklet generated from wizard'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create booklet', 'error');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const res = await apiFetch<{ booklet: BookletRecord }>(`/api/booklets/${id}/duplicate`, { method: 'POST' });
      setBooklets((prev) => [res.booklet, ...prev]);
      notify(pickDialect(dialect, 'تم نسخ المذكرة بنجاح', 'اتعملت نسخة من الملزمة', 'Booklet duplicated'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Duplicate failed', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/booklets/${id}`, { method: 'DELETE' });
      setBooklets((prev) => prev.filter((b) => b.id !== id));
      if (activeBooklet?.id === id) {
        setActiveBooklet(null);
        persistBookletNav({ activeBookletId: null, workspaceTab, contentEditorMode, designSubTab });
      }
      setConfirmDeleteId(null);
      notify(pickDialect(dialect, 'تم حذف المذكرة', 'اتمسحت الملزمة', 'Booklet deleted'), 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const updateBooklet = (updater: (prev: BookletRecord) => BookletRecord) => {
    setActiveBooklet((prev) => {
      if (!prev) return prev;
      setHistory((h) => pushBookletHistory(h, prev));
      const next = updater(prev);
      if (user?.id) saveLocalRecoveryMirror(user.id, next);
      setDirty(true);
      setAutoSaveState('pending');
      return next;
    });
  };

  const handleUndo = () => {
    if (!activeBooklet || history.past.length === 0) return;
    const prevSnap = history.past[history.past.length - 1];
    const currentSnap = {
      chapters: JSON.parse(JSON.stringify(activeBooklet.chapters)) as BookletChapter[],
      config: JSON.parse(JSON.stringify(activeBooklet.config)) as BookletDesignConfig,
    };
    setHistory((h) => ({
      past: h.past.slice(0, -1),
      future: [currentSnap, ...h.future.slice(0, 34)],
    }));
    const restored = { ...activeBooklet, chapters: prevSnap.chapters, config: prevSnap.config };
    setActiveBooklet(restored);
    if (user?.id) saveLocalRecoveryMirror(user.id, restored);
    setDirty(true);
    setAutoSaveState('pending');
  };

  const handleRedo = () => {
    if (!activeBooklet || history.future.length === 0) return;
    const nextSnap = history.future[0];
    const currentSnap = {
      chapters: JSON.parse(JSON.stringify(activeBooklet.chapters)) as BookletChapter[],
      config: JSON.parse(JSON.stringify(activeBooklet.config)) as BookletDesignConfig,
    };
    setHistory((h) => ({
      past: [...h.past.slice(-34), currentSnap],
      future: h.future.slice(1),
    }));
    const restored = { ...activeBooklet, chapters: nextSnap.chapters, config: nextSnap.config };
    setActiveBooklet(restored);
    if (user?.id) saveLocalRecoveryMirror(user.id, restored);
    setDirty(true);
    setAutoSaveState('pending');
  };

  const updateConfig = (patch: Partial<BookletDesignConfig>) => {
    updateBooklet((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
  };

  const persistBookletNow = async (target: BookletRecord, silent = false) => {
    setSaving(true);
    setAutoSaveState('saving');
    try {
      const estPages = paginateBooklet(target).pages.length;
      const res = await apiFetch<{ booklet: BookletRecord }>(`/api/booklets/${target.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: target.title,
          subject: target.subject,
          category: target.category,
          stage: target.stage,
          gradeLevel: target.gradeLevel,
          language: target.language,
          description: target.description,
          config: target.config,
          chapters: target.chapters,
          pageCountEstimate: estPages,
        }),
      });
      if (user?.id) clearLocalRecoveryMirror(user.id, target.id);
      setBooklets((prev) => {
        const exists = prev.some((b) => b.id === res.booklet.id);
        return exists ? prev.map((b) => (b.id === res.booklet.id ? res.booklet : b)) : [res.booklet, ...prev];
      });
      setDirty(false);
      setAutoSaveState('saved');
      if (!silent) {
        setActiveBooklet(res.booklet);
        notify(pickDialect(dialect, 'تم حفظ المذكرة والتعديلات بأمان', 'تم حفظ كل التعديلات', 'Booklet saved'), 'success');
      }
    } catch (err) {
      setAutoSaveState('pending');
      if (!silent) notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!activeBooklet) return;
    await persistBookletNow(activeBooklet, false);
  };

  // Automatic debounced save so zero edits are ever lost
  useEffect(() => {
    if (!activeBooklet || !dirty) return;
    const timer = window.setTimeout(() => {
      void persistBookletNow(activeBooklet, true);
    }, 1600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBooklet, dirty]);

  const selectedChapter: BookletChapter | undefined = useMemo(
    () => activeBooklet?.chapters.find((c) => c.id === selectedChapterId) || activeBooklet?.chapters[0],
    [activeBooklet, selectedChapterId]
  );

  const selectedBlock: BookletBlock | undefined = useMemo(
    () => selectedChapter?.blocks.find((b) => b.id === selectedBlockId),
    [selectedChapter, selectedBlockId]
  );

  const paginatedFull = useMemo(() => {
    if (!activeBooklet) return { pages: [], tocEntries: [], answerEntries: [] };
    return paginateBooklet(activeBooklet);
  }, [activeBooklet]);

  const preflightIssues = useMemo(() => {
    if (!activeBooklet) return [];
    return auditBookletQuality(activeBooklet, paginatedFull.pages);
  }, [activeBooklet, paginatedFull.pages]);

  const currentSpineMm = useMemo(() => {
    if (!activeBooklet) return 0;
    return computeSpineWidthMm(
      paginatedFull.pages.length,
      activeBooklet.config.cover.paperWeightGsm || 80,
      activeBooklet.config.bindingMode
    );
  }, [activeBooklet, paginatedFull.pages.length]);

  const previewPages = useMemo(() => {
    if (previewScope === 'full' || !selectedChapter) return paginatedFull.pages;
    const filtered = paginatedFull.pages.filter((p) => p.chapter?.id === selectedChapter.id);
    return filtered.length > 0 ? filtered : paginatedFull.pages.slice(0, 2);
  }, [paginatedFull.pages, previewScope, selectedChapter]);

  const windowedPages = useMemo(() => {
    if (previewScope !== 'full') return previewPages;
    if (!windowedMode || paginatedFull.pages.length <= 35) return paginatedFull.pages;
    const start = Math.max(0, focusedPageIdx - 5);
    const end = Math.min(paginatedFull.pages.length, focusedPageIdx + 6);
    return paginatedFull.pages.slice(start, end);
  }, [previewScope, previewPages, windowedMode, paginatedFull.pages, focusedPageIdx]);

  // Chapter CRUD
  const addChapter = () => {
    if (!activeBooklet) return;
    const idx = activeBooklet.chapters.length + 1;
    const docDir = activeBooklet.config.contentDir || (activeBooklet.language === 'ar' ? 'rtl' : 'ltr');
    const lbl = formatChapterNumberLabel(idx, activeBooklet.config);
    const newCh: BookletChapter = {
      id: `ch_${Date.now().toString(36)}`,
      orderIndex: activeBooklet.chapters.length,
      numberLabel: lbl,
      title: docDir === 'ltr' ? `${lbl} Title` : `عنوان ${lbl}`,
      dir: docDir,
      showDividerPage: true,
      blocks: [
        {
          ...createEmptyBlock('text', docDir === 'ltr' ? 'en' : 'ar'),
          frameless: true,
          hideDefaultBadge: true,
          title: '',
          badgeText: '',
          bodyHtml: '',
        },
      ],
    };
    updateBooklet((prev) => ({ ...prev, chapters: [...prev.chapters, newCh] }));
    setSelectedChapterId(newCh.id);
    setSelectedBlockId(newCh.blocks[0].id);
  };

  const insertSpecialChapter = (position: 'start' | 'end', surface: BookletPageSurface) => {
    if (!activeBooklet) return;
    const isStart = position === 'start';
    const blk: BookletBlock = {
      ...createEmptyBlock('blank_page', activeBooklet.language),
      title: isStart
        ? (isAr ? 'مقدمة / صفحات تمهيدية' : 'Intro / Front Sheet')
        : (isAr ? 'مسودة وملاحظات الطالب' : 'Notes & Draft Sheet'),
      pageSurface: surface,
      repeatCount: isStart ? 1 : 2,
      lineSpacingMm: 8,
    };
    const newCh: BookletChapter = {
      id: `ch_${Date.now().toString(36)}_${position}`,
      orderIndex: isStart ? 0 : activeBooklet.chapters.length,
      numberLabel: isStart ? (isAr ? 'تمهيد' : 'Front') : (isAr ? 'ملحق' : 'Notes'),
      title: isStart
        ? (isAr ? 'صفحات تمهيدية (البداية)' : 'Front Matter Pages')
        : (isAr ? 'مسودات وملاحق (النهاية)' : 'End Notes & Drafts'),
      showDividerPage: false,
      blocks: [blk],
    };
    updateBooklet((prev) => {
      const next = isStart ? [newCh, ...prev.chapters] : [...prev.chapters, newCh];
      return { ...prev, chapters: next.map((c, i) => ({ ...c, orderIndex: i })) };
    });
    setSelectedChapterId(newCh.id);
    setSelectedBlockId(blk.id);
  };

  const insertBlankPageInChapter = (surface: BookletPageSurface) => {
    if (!activeBooklet || !selectedChapter) return;
    const blk: BookletBlock = {
      ...createEmptyBlock('blank_page', activeBooklet.language),
      pageSurface: surface,
      repeatCount: 1,
      lineSpacingMm: 8,
    };
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, blk] });
    setSelectedBlockId(blk.id);
  };

  const updateChapter = (chId: string, patch: Partial<BookletChapter>) => {
    updateBooklet((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) => (c.id === chId ? { ...c, ...patch } : c)),
    }));
  };

  const moveChapter = (idx: number, delta: -1 | 1) => {
    updateBooklet((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.chapters.length) return prev;
      const arr = [...prev.chapters];
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, chapters: arr.map((c, i) => ({ ...c, orderIndex: i })) };
    });
  };

  const deleteChapter = (chId: string) => {
    if (!activeBooklet || activeBooklet.chapters.length <= 1) return;
    const remaining = activeBooklet.chapters.filter((c) => c.id !== chId);
    updateBooklet((prev) => ({ ...prev, chapters: remaining.map((c, i) => ({ ...c, orderIndex: i })) }));
    setSelectedChapterId(remaining[0].id);
    setSelectedBlockId(remaining[0].blocks[0]?.id || '');
  };

  // Block CRUD
  const addBlockToChapter = (type: BookletBlockType) => {
    if (!activeBooklet || !selectedChapter) return;
    const blk = createEmptyBlock(type, activeBooklet.language);
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, blk] });
    setSelectedBlockId(blk.id);
  };

  const updateBlock = (blockId: string, patch: Partial<BookletBlock>) => {
    if (!selectedChapter) return;
    updateChapter(selectedChapter.id, {
      blocks: selectedChapter.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    });
  };

  const moveBlock = (idx: number, delta: -1 | 1) => {
    if (!selectedChapter) return;
    const target = idx + delta;
    if (target < 0 || target >= selectedChapter.blocks.length) return;
    const arr = [...selectedChapter.blocks];
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    updateChapter(selectedChapter.id, { blocks: arr });
  };

  const deleteBlock = (blockId: string) => {
    if (!selectedChapter) return;
    const next = selectedChapter.blocks.filter((b) => b.id !== blockId);
    updateChapter(selectedChapter.id, { blocks: next });
    setSelectedBlockId(next[0]?.id || '');
  };

  const duplicateBlock = (blk: BookletBlock) => {
    if (!selectedChapter) return;
    const copy: BookletBlock = {
      ...JSON.parse(JSON.stringify(blk)),
      id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, copy] });
    setSelectedBlockId(copy.id);
  };

  const buildQuestionBlockFromBank = (q: Question, idx = 0): BookletBlock => ({
    id: `blk_q_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    type: 'question_item',
    title: q.subject || (isAr ? 'سؤال من البنك' : 'Bank Question'),
    badgeText: isAr ? 'من بنك الأسئلة' : 'Question Bank',
    bodyHtml: q.stemHtml,
    solutionHtml: q.modelAnswerHtml,
    sourceQuestionId: q.id,
    questionMarks: q.marks,
    questionOptions: q.options,
    questionTypeLabel: q.type,
    writingLines: q.answerSpaceLines || (q.options?.length ? 0 : 3),
    drawingBoxHeightMm: q.drawingBoxHeightMm || 0,
    diagram: q.geometryScene
      ? { kind: 'geometry', scene: q.geometryScene, scalePct: q.geometryScalePct || 70 }
      : q.physicsScene
      ? { kind: 'physics', scene: q.physicsScene, scalePct: q.physicsScalePct || 70 }
      : q.chemistryScene
      ? { kind: 'chemistry', scene: q.chemistryScene, scalePct: q.chemistryScalePct || 70 }
      : q.algebraScene
      ? { kind: 'algebra', scene: q.algebraScene, scalePct: q.algebraScalePct || 70 }
      : undefined,
  });

  const insertQuestionFromBank = (q: Question) => {
    if (!selectedChapter) return;
    const newBlk = buildQuestionBlockFromBank(q, 0);
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, newBlk] });
    setSelectedBlockId(newBlk.id);
    setBankPickerOpen(false);
    setSelectedBankIds([]);
    notify(pickDialect(dialect, 'تم إدراج السؤال داخل الملزمة بنجاح', 'السؤال اتضاف جوه الملزمة', 'Question embedded'), 'success');
  };

  const insertQuestionsList = (chosen: Question[], sourceLabel?: string) => {
    if (!selectedChapter || chosen.length === 0) return;
    const newBlks = chosen.map((q, i) => buildQuestionBlockFromBank(q, i));
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, ...newBlks] });
    setSelectedBlockId(newBlks[0].id);
    setBankPickerOpen(false);
    setSelectedBankIds([]);
    notify(
      pickDialect(
        dialect,
        `تم استيراد ${newBlks.length} سؤالاً${sourceLabel ? ` من «${sourceLabel}»` : ''} داخل المذكرة بنجاح`,
        `تم إضافة ${newBlks.length} سؤال${sourceLabel ? ` من «${sourceLabel}»` : ''} جوه الملزمة`,
        `Imported ${newBlks.length} questions${sourceLabel ? ` from ${sourceLabel}` : ''}`
      ),
      'success'
    );
  };

  const insertSelectedQuestionsBulk = () => {
    if (!selectedChapter || selectedBankIds.length === 0) return;
    const chosen = questions.filter((q) => selectedBankIds.includes(q.id));
    insertQuestionsList(chosen);
  };

  const insertDiagramFromLibrary = (
    kind: 'geometry' | 'physics' | 'chemistry' | 'algebra',
    title: string,
    shapeId: string,
    scene: unknown
  ) => {
    if (!selectedChapter) return;
    const newBlk: BookletBlock = {
      id: `blk_diag_${Date.now().toString(36)}`,
      type: 'diagram_scene',
      title,
      badgeText: isAr ? 'رسم علمي' : 'CAD Figure',
      bodyHtml: '',
      imageCaption: title,
      diagram: {
        kind,
        shapeId,
        title,
        scene: scene as NonNullable<BookletBlock['diagram']>['scene'],
        scalePct: 78,
      },
    };
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, newBlk] });
    setSelectedBlockId(newBlk.id);
    setDiagramPickerOpen(false);
    notify(pickDialect(dialect, 'تم إدراج المخطط العلمي في الملزمة', 'الرسم اتضاف في الملزمة', 'Diagram added'), 'success');
  };

  const handleExportPdf = async () => {
    if (!activeBooklet) return;
    setExportingPdf(true);
    setExportProgress({ done: 0, total: paginatedFull.pages.length });
    try {
      const total = await exportBookletToPdf(
        fullExportRef.current,
        `${activeBooklet.title}_${activeBooklet.config.format}`,
        activeBooklet.config.format,
        {
          dpi: paginatedFull.pages.length > 40 ? 150 : 200,
          onProgress: (done, t) => setExportProgress({ done, total: t }),
        }
      );
      const hash = computeBookletVerificationHash(activeBooklet);
      apiFetch<{ exportRecord: BookletExportRecord }>(`/api/booklets/${activeBooklet.id}/exports`, {
        method: 'POST',
        body: JSON.stringify({
          format: activeBooklet.config.format,
          fileType: 'pdf',
          pageCount: total,
          recipientStamp: activeBooklet.config.protection.batchRecipientLabel || '',
          verificationHash: hash,
        }),
      })
        .then((r) => setExportLogs((prev) => [r.exportRecord, ...prev]))
        .catch(() => {});
      notify(pickDialect(dialect, `تم تصدير ${total} صفحة بصيغة PDF بنجاح`, `تم تحميل ${total} صفحة PDF`, `Exported ${total} PDF pages`), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'PDF export failed', 'error');
    } finally {
      setExportingPdf(false);
      setExportProgress(null);
    }
  };

  const handleExportDocx = async () => {
    if (!activeBooklet) return;
    setExportingDocx(true);
    try {
      await exportBookletToDocx(activeBooklet);
      apiFetch(`/api/booklets/${activeBooklet.id}/exports`, {
        method: 'POST',
        body: JSON.stringify({
          format: activeBooklet.config.format,
          fileType: 'docx',
          pageCount: paginatedFull.pages.length,
          recipientStamp: activeBooklet.config.protection.batchRecipientLabel || '',
          verificationHash: computeBookletVerificationHash(activeBooklet),
        }),
      }).catch(() => {});
      notify(pickDialect(dialect, 'تم تصدير ملف Word (.docx) بنجاح', 'تم تحميل ملف Word', 'Word (.docx) exported'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'DOCX export failed', 'error');
    } finally {
      setExportingDocx(false);
    }
  };

  const handleExportJsonBackup = () => {
    if (!activeBooklet) return;
    const blob = new Blob([JSON.stringify(activeBooklet, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBooklet.title.replace(/[^\w\u0600-\u06FF.-]+/g, '_')}_backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<BookletRecord>;
      if (!parsed.title || !Array.isArray(parsed.chapters) || !parsed.config) {
        throw new Error(isAr ? 'ملف النسخة الاحتياطية غير صالح.' : 'Invalid booklet backup JSON.');
      }
      const res = await apiFetch<{ booklet: BookletRecord }>('/api/booklets', {
        method: 'POST',
        body: JSON.stringify({
          title: parsed.title,
          subject: parsed.subject || '',
          category: parsed.category || 'all',
          stage: parsed.stage || 'general',
          gradeLevel: parsed.gradeLevel || '',
          language: parsed.language || 'ar',
          description: parsed.description || '',
          config: parsed.config,
          chapters: parsed.chapters,
        }),
      });
      setBooklets((prev) => [res.booklet, ...prev]);
      openBooklet(res.booklet);
      notify(pickDialect(dialect, 'تم استيراد المذكرة بنجاح', 'الملزمة اترجعت من النسخة الاحتياطية', 'Booklet imported'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  const handleCoverOrLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'cover' | 'back_cover' | 'logo' | 'page_texture'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeBooklet) return;
    try {
      const url = await uploadImage(file, target === 'logo' ? 'logo' : 'question');
      if (target === 'page_texture') {
        updateConfig({
          pageTextureUrl: url,
          pageTextureOpacity: activeBooklet.config.pageTextureOpacity ?? 0.08,
        });
      } else {
        updateConfig({
          cover: {
            ...activeBooklet.config.cover,
            ...(target === 'cover'
              ? { customCoverImageUrl: url }
              : target === 'back_cover'
              ? { customBackCoverImageUrl: url, showBackCover: true }
              : { logoUrl: url }),
          },
        });
      }
      notify(pickDialect(dialect, 'تم رفع الصورة بنجاح', 'الصورة اترفعت بنجاح', 'Image uploaded'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleBlockImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, blockId: string) => {
    const file = e.target.files?.[0];
    if (!file || !activeBooklet) return;
    try {
      const url = await uploadImage(file, 'question');
      updateBlock(blockId, { imageUrl: url });
      notify(pickDialect(dialect, 'تم إرفاق الصورة بالفقرة بنجاح', 'الصورة اترفعت على العنصر بنجاح', 'Image attached to block'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Stages 2–6 Helper Handlers (strictly private per teacher)
  const handleSaveCustomBlock = (blk: BookletBlock) => {
    if (!user?.id) return;
    const { id: _ignoredId, ...blockData } = JSON.parse(JSON.stringify(blk)) as BookletBlock;
    void _ignoredId;
    const tpl: BookletCustomBlockTemplate = {
      id: `tpl_${Date.now().toString(36)}`,
      name: (blk.title || BOOKLET_BLOCK_META[blk.type]?.labelAr || blk.type).slice(0, 60),
      blockType: blk.type,
      savedAt: new Date().toISOString(),
      block: blockData,
    };
    const next = [tpl, ...customBlocks].slice(0, 40);
    setCustomBlocks(next);
    saveCustomBlockTemplates(user.id, next);
    notify(pickDialect(dialect, 'تم حفظ العنصر في مكتبتك الخاصة', 'العنصر اتحفظ في قوالبك الخاصة', 'Saved to My Blocks'), 'success');
  };

  const handleInsertCustomBlock = (tpl: BookletCustomBlockTemplate) => {
    if (!selectedChapter) return;
    const clone: BookletBlock = {
      ...JSON.parse(JSON.stringify(tpl.block)),
      id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    };
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, clone] });
    setSelectedBlockId(clone.id);
  };

  const handleDeleteCustomBlock = (id: string) => {
    if (!user?.id) return;
    const next = customBlocks.filter((t) => t.id !== id);
    setCustomBlocks(next);
    saveCustomBlockTemplates(user.id, next);
  };

  const handleSaveBrandKit = (kit: BookletBrandKit) => {
    if (!user?.id) return;
    setBrandKit(kit);
    saveTeacherBrandKit(user.id, kit);
    notify(pickDialect(dialect, 'تم حفظ هويتك الموحدة محلياً بنجاح', 'الهوية الموحدة اتحفظت', 'Brand kit saved'), 'success');
  };

  const handleApplyBrandKit = (kit: BookletBrandKit) => {
    if (!activeBooklet) return;
    updateConfig({
      primaryColor: kit.primaryColor,
      secondaryColor: kit.secondaryColor,
      accentColor: kit.accentColor,
      fontFamily: kit.fontFamily,
      headerTeacherPhone: kit.headerTeacherPhone,
      headerSocialHandle: kit.headerSocialHandle,
      cover: {
        ...activeBooklet.config.cover,
        seriesLabel: kit.brandName,
        institutionName: kit.institutionName,
        authorName: kit.authorName,
        authorTitle: kit.authorTitle,
        contactLine: kit.contactLine,
        logoUrl: kit.logoUrl || activeBooklet.config.cover.logoUrl,
      },
      protection: {
        ...activeBooklet.config.protection,
        watermarkText: kit.watermarkText || activeBooklet.config.protection.watermarkText,
        copyrightFooter: kit.copyrightFooter || activeBooklet.config.protection.copyrightFooter,
      },
    });
  };

  const handleCreateSnapshot = (label: string) => {
    if (!user?.id || !activeBooklet) return;
    const next = saveBookletSnapshot(user.id, activeBooklet, paginatedFull.pages.length, label);
    setSnapshots(next);
    notify(pickDialect(dialect, 'تم حفظ نقطة استرجاع للمذكرة', 'اتعملت نقطة حفظ للملزمة', 'Snapshot saved'), 'success');
  };

  const handleRestoreSnapshot = (snap: BookletSnapshot) => {
    updateBooklet((prev) => ({
      ...prev,
      config: JSON.parse(JSON.stringify(snap.config)),
      chapters: JSON.parse(JSON.stringify(snap.chapters)),
    }));
    notify(pickDialect(dialect, 'تم استرجاع النسخة — اضغط حفظ لتثبيتها', 'اترجعت النسخة — اضغط حفظ', 'Snapshot restored'), 'info');
  };

  const handleApplyPreflightFix = (fix: NonNullable<BookletQualityIssue['fixAction']>) => {
    if (!activeBooklet) return;
    if (fix === 'enable_orphan_guard') updateConfig({ preventOrphanHeadings: true });
    if (fix === 'enable_toc') updateConfig({ showToc: true });
    if (fix === 'enable_alternating') updateConfig({ alternatingMargins: true });
    if (fix === 'add_author_info') {
      updateConfig({
        cover: { ...activeBooklet.config.cover, authorName: user?.fullName || activeBooklet.config.cover.authorName || '' },
      });
    }
    if (fix === 'remove_empty_chapters') {
      const kept = activeBooklet.chapters.filter((c) => c.blocks.length > 0);
      if (kept.length > 0) {
        updateBooklet((prev) => ({ ...prev, chapters: kept.map((c, i) => ({ ...c, orderIndex: i })) }));
        setSelectedChapterId(kept[0].id);
      }
    }
    notify(pickDialect(dialect, 'تم تطبيق الإصلاح التلقائي', 'تم التصليح', 'Issue fixed'), 'success');
  };

  const handleInsertSmartBlocks = (blocks: BookletBlock[]) => {
    if (!selectedChapter || blocks.length === 0) return;
    updateChapter(selectedChapter.id, { blocks: [...selectedChapter.blocks, ...blocks] });
    setSelectedBlockId(blocks[0].id);
    notify(pickDialect(dialect, `تم إدراج ${blocks.length} عنصراً منسّقاً`, `اتضاف ${blocks.length} عنصر`, `Inserted ${blocks.length} blocks`), 'success');
  };

  const handleInsertSmartChapter = (ch: BookletChapter) => {
    if (!activeBooklet) return;
    const nextCh: BookletChapter = { ...ch, orderIndex: activeBooklet.chapters.length };
    updateBooklet((prev) => ({ ...prev, chapters: [...prev.chapters, nextCh] }));
    setSelectedChapterId(nextCh.id);
    setSelectedBlockId(nextCh.blocks[0]?.id || '');
    notify(pickDialect(dialect, 'تم إنشاء الفصل الجديد وإدراجه بالملزمة', 'اتعمل الفصل الجديد واتضاف', 'Chapter added'), 'success');
  };

  const handleJumpToPage = (idx: number) => {
    setFocusedPageIdx(idx);
    const pg = paginatedFull.pages[idx];
    if (pg?.chapter?.id) setSelectedChapterId(pg.chapter.id);
    setTimeout(() => {
      const el = previewScrollRef.current?.querySelector(`[data-booklet-page-idx="${idx}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const handleRunBatchExport = async (recipients: string[], dpi: 150 | 200 | 300) => {
    if (!activeBooklet || recipients.length === 0) return;
    setBatchBusy(true);
    setExportingPdf(true);
    try {
      for (let i = 0; i < recipients.length; i += 1) {
        const rec = recipients[i];
        setBatchProgressText(`${i + 1}/${recipients.length}`);
        const stamped: BookletRecord = {
          ...activeBooklet,
          config: {
            ...activeBooklet.config,
            protection: {
              ...activeBooklet.config.protection,
              watermarkEnabled: true,
              batchStampEnabled: true,
              batchRecipientLabel: rec,
            },
          },
        };
        setBatchOverrideBooklet(stamped);
        await new Promise((r) => setTimeout(r, 90));
        const total = await exportBookletToPdf(
          fullExportRef.current,
          `${activeBooklet.title}_${rec.slice(0, 24)}`,
          activeBooklet.config.format,
          { dpi }
        );
        apiFetch(`/api/booklets/${activeBooklet.id}/exports`, {
          method: 'POST',
          body: JSON.stringify({
            format: activeBooklet.config.format,
            fileType: 'pdf',
            pageCount: total,
            recipientStamp: rec,
            verificationHash: computeBookletVerificationHash(stamped),
          }),
        }).catch(() => {});
      }
      notify(pickDialect(dialect, `تم تصدير ${recipients.length} نسخة مدموغة بنجاح`, `تم تصدير ${recipients.length} نسخة`, `Exported ${recipients.length} stamped PDFs`), 'success');
      setBatchExportOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Batch export failed', 'error');
    } finally {
      setBatchOverrideBooklet(null);
      setBatchBusy(false);
      setBatchProgressText('');
      setExportingPdf(false);
    }
  };

  // ── FULL-PAGE NEW BOOKLET CREATION SCREEN ──
  if (!activeBooklet && newBookletOpen) {
    const selectedNewTheme = BOOKLET_THEMES.find((t) => t.id === newDraftForm.themeId) || BOOKLET_THEMES[0];
    const selectedNewCover = BOOKLET_COVER_TEMPLATES.find((c) => c.id === selectedNewTheme.defaultCoverId) || BOOKLET_COVER_TEMPLATES[0];
    return (
      <form onSubmit={handleCreateFromNewPage} className="max-w-5xl mx-auto space-y-6 pb-12">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setNewBookletOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400"
            >
              <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              <span>{isAr ? 'العودة لمكتبة المذكرات' : 'Back to Library'}</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
              {isAr ? 'إنشاء مذكرة / ملزمة جديدة' : 'Create a New Booklet'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? 'أدخل بيانات المذكرة الأساسية واختر المقاس والهوية، ثم انتقل مباشرة إلى صفحة الكتابة الكاملة.'
                : 'Fill in the booklet details, pick a format and theme, then enter the full-page editor.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewBookletOpen(false);
              setWizardOpen(true);
            }}
            className="px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
          >
            <Wand2 className="w-4 h-4" />
            <span>{isAr ? 'أو استخدم المعالج السريع' : 'Or use Guided Wizard'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                {isAr ? '1. البيانات الأساسية للمذكرة' : '1. Basic Booklet Details'}
              </h2>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {isAr ? 'عنوان المذكرة / الكتاب *' : 'Booklet Title *'}
                </span>
                <input
                  type="text"
                  required
                  value={newDraftForm.title}
                  onChange={(e) => setNewDraftForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder={isAr ? 'مثال: مذكرة الفيزياء الشاملة — الفصل الأول' : 'e.g., Physics Complete Study Guide'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'اسم المادة' : 'Subject'}</span>
                  <input
                    type="text"
                    value={newDraftForm.subject}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder={isAr ? 'مثال: الرياضيات / اللغة الإنجليزية' : 'Subject name'}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'الصف / الفرقة الدراسية' : 'Grade / Level'}</span>
                  <input
                    type="text"
                    value={newDraftForm.gradeLevel}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, gradeLevel: e.target.value }))}
                    placeholder={isAr ? 'مثال: الصف الثالث الثانوي' : 'e.g., Grade 12'}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'التصنيف / التخصص' : 'Category'}</span>
                  <select
                    value={newDraftForm.category}
                    onChange={(e) => {
                      const category = e.target.value as BookletSubjectCategory;
                      const match = BOOKLET_THEMES.find((t) => t.category === category);
                      setNewDraftForm((p) => ({ ...p, category, themeId: match?.id || p.themeId }));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {BOOKLET_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>{isAr ? c.labelAr : c.labelEn}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'المرحلة التعليمية' : 'Stage'}</span>
                  <select
                    value={newDraftForm.stage}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, stage: e.target.value as BookletStageBand }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {BOOKLET_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>{isAr ? st.labelAr : st.labelEn}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'اسم المؤلف / المعلم' : 'Author / Teacher'}</span>
                  <input
                    type="text"
                    value={newDraftForm.authorName}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, authorName: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'الجهة / الأكاديمية / المدرسة' : 'Institution'}</span>
                  <input
                    type="text"
                    value={newDraftForm.institution}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, institution: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'وصف مختصر (اختياري)' : 'Description (optional)'}</span>
                <textarea
                  rows={2}
                  value={newDraftForm.description}
                  onChange={(e) => setNewDraftForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </label>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                {isAr ? '2. المقاس، اللغة، والهيكل الأولي' : '2. Format, Language & Structure'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'مقاس الصفحات' : 'Paper Format'}</span>
                  <select
                    value={newDraftForm.format}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, format: e.target.value as BookletFormat }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold"
                  >
                    {Object.values(BOOKLET_FORMAT_SPECS).map((sp) => (
                      <option key={sp.id} value={sp.id}>{isAr ? sp.labelAr : sp.labelEn}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'اتجاه اللغة' : 'Language'}</span>
                  <select
                    value={newDraftForm.language}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, language: e.target.value as 'ar' | 'en' }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold"
                  >
                    <option value="ar">{isAr ? 'عربي (من اليمين لليسار RTL)' : 'Arabic (RTL)'}</option>
                    <option value="en">{isAr ? 'إنجليزي (من اليسار لليمين LTR)' : 'English (LTR)'}</option>
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{isAr ? 'عدد الفصول المبدئية' : 'Initial Chapters'}</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={newDraftForm.initialChapters}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, initialChapters: Math.max(1, Math.min(12, Number(e.target.value) || 1)) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums font-bold"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="inline-flex rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setNewDraftForm((p) => ({ ...p, editionMode: 'student' }))}
                    className={`px-4 py-2 ${newDraftForm.editionMode === 'student' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    {isAr ? 'نسخة الطالب' : 'Student Edition'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDraftForm((p) => ({ ...p, editionMode: 'teacher' }))}
                    className={`px-4 py-2 ${newDraftForm.editionMode === 'teacher' ? 'bg-emerald-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                  >
                    {isAr ? 'نسخة المعلم (محلولة)' : 'Teacher Edition'}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDraftForm.includeDivider}
                    onChange={(e) => setNewDraftForm((p) => ({ ...p, includeDivider: e.target.checked }))}
                    className="w-4 h-4 accent-blue-700"
                  />
                  <span>{isAr ? 'إدراج صفحة فاصل مزخرفة لكل فصل' : 'Include chapter divider pages'}</span>
                </label>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                {isAr ? '3. اختر الهوية البصرية المبدئية (قابلة للتغيير لاحقاً)' : '3. Choose Initial Theme'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pe-1">
                {BOOKLET_THEMES.slice(0, 18).map((th) => {
                  const active = newDraftForm.themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setNewDraftForm((p) => ({ ...p, themeId: th.id }))}
                      className={`p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors ${
                        active ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/40' : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <span className="text-xs font-bold truncate text-slate-900 dark:text-white">
                        {isAr ? th.nameAr : th.nameEn}
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        <span className="w-3.5 h-3.5 rounded-full border border-white/70" style={{ backgroundColor: th.primaryColor }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-white/70" style={{ backgroundColor: th.accentColor }} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 text-center">
                {isAr ? 'معاينة فورية للغلاف المبدئي' : 'Live Initial Cover Preview'}
              </div>
              <div className="h-80 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <BookletCoverVisual
                  template={selectedNewCover}
                  cover={{
                    templateId: selectedNewCover.id,
                    title: newDraftForm.title || (isAr ? 'عنوان المذكرة' : 'Booklet Title'),
                    subjectLabel: newDraftForm.subject || (isAr ? 'المادة' : 'Subject'),
                    gradeLabel: newDraftForm.gradeLevel || undefined,
                    authorName: newDraftForm.authorName || undefined,
                    institutionName: newDraftForm.institution || undefined,
                    showBackCover: false,
                  }}
                  primaryOverride={selectedNewTheme.primaryColor}
                  secondaryOverride={selectedNewTheme.secondaryColor}
                  accentOverride={selectedNewTheme.accentColor}
                  dir={newDraftForm.language === 'ar' ? 'rtl' : 'ltr'}
                  thumbnail
                />
              </div>
              <button
                type="submit"
                disabled={creatingNew}
                className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {creatingNew
                    ? (isAr ? 'جاري الإنشاء...' : 'Creating...')
                    : (isAr ? 'إنشاء المذكرة وبدء الكتابة' : 'Create & Start Writing')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setNewBookletOpen(false)}
                className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      </form>
    );
  }

  // ── HUB VIEW (Library Gallery + Starter Blueprints) ──
  if (!activeBooklet) {
    const filteredBooklets = booklets.filter((b) => {
      if (hubCatFilter !== 'all' && b.category !== hubCatFilter) return false;
      if (hubSearch.trim()) {
        const hay = `${b.title} ${b.subject} ${b.gradeLevel}`.toLowerCase();
        if (!hay.includes(hubSearch.trim().toLowerCase())) return false;
      }
      return true;
    });

    return (
      <div className="space-y-8">
        {/* Header Band */}
        <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400"
            >
              <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              <span>{pickDialect(dialect, 'العودة للوحة المعلم', 'رجوع للوحة التحكم', 'Back to Dashboard')}</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(dialect, 'مختبر تصميم المذكرات والملازم والعروض', 'معمل المذكرات والملازم والشرائح', 'Booklets, Study Guides & Slides Lab')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed tabular-nums">
              {pickDialect(
                dialect,
                `${BOOKLET_COVER_TEMPLATES.length} غلافاً احترافياً · ${BOOKLET_THEMES.length} هوية كاملة لجميع المواد والمراحل · ${BOOKLET_PAGE_FRAMES.length} إطاراً · ${BOOKLET_QUESTION_BOX_STYLES.length} صندوق أسئلة · ${BOOKLET_PAGE_NUMBER_BADGES.length} شارة ترقيم · 6 صيغ إخراج.`,
                `${BOOKLET_COVER_TEMPLATES.length} غلاف احترافي · ${BOOKLET_THEMES.length} ثيم لكل المواد · ${BOOKLET_PAGE_FRAMES.length} إطار · ${BOOKLET_QUESTION_BOX_STYLES.length} شكل سؤال · ${BOOKLET_PAGE_NUMBER_BADGES.length} شارة رقم صفحة · A4 وA5 وB5 وشرائح.`,
                `${BOOKLET_COVER_TEMPLATES.length} covers · ${BOOKLET_THEMES.length} editorial themes · ${BOOKLET_PAGE_FRAMES.length} frames · ${BOOKLET_QUESTION_BOX_STYLES.length} question boxes · ${BOOKLET_PAGE_NUMBER_BADGES.length} folio badges.`
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input ref={backupInputRef} type="file" accept=".json" className="hidden" onChange={handleImportJsonBackup} />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{pickDialect(dialect, 'استيراد نسخة احتياطية', 'استرجاع ملزمة', 'Import JSON')}</span>
            </button>
            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <Wand2 className="w-4 h-4" />
              <span>{pickDialect(dialect, 'معالج الإنشاء الذكي', 'ابدأ بالمعالج السريع', 'Guided Wizard')}</span>
            </button>
            <button
              type="button"
              onClick={openNewBookletPage}
              className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{pickDialect(dialect, 'إنشاء مذكرة جديدة', 'اعمل ملزمة جديدة', 'New Booklet')}</span>
            </button>
          </div>
        </div>

        {/* Hub Navigation: MY SAVED BOOKLETS FIRST (Samples tucked cleanly in their own tab!) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setHubSection('mine')}
              className={`px-4 py-2 rounded-lg transition-colors tabular-nums ${
                hubSection === 'mine'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {pickDialect(dialect, `مذكراتي المحفوظة (${booklets.length})`, `ملازمي المحفوظة (${booklets.length})`, `My Booklets (${booklets.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setHubSection('templates')}
              className={`px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
                hubSection === 'templates'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{pickDialect(dialect, 'معرض القوالب الجاهزة', 'عينات وقوالب جاهزة', 'Starter Templates')}</span>
            </button>
          </div>

          {hubSection === 'mine' && (
            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end max-w-lg">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={hubSearch}
                  onChange={(e) => setHubSearch(e.target.value)}
                  placeholder={pickDialect(dialect, 'ابحث في مذكراتك وملازمك...', 'دوّر في ملازمك...', 'Search your booklets...')}
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <select
                value={hubCatFilter}
                onChange={(e) => setHubCatFilter(e.target.value as BookletSubjectCategory)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
              >
                {BOOKLET_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.labelAr : c.labelEn}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Quick-Resume Card for Last Edited Booklet */}
        {hubSection === 'mine' && !loading && booklets.length > 0 && (() => {
          const lastId = user?.id ? getLastOpenedBooklet(user.id) : null;
          const recent = (lastId ? booklets.find((x) => x.id === lastId) : null) || booklets[0];
          if (!recent) return null;
          return (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-l from-blue-50 to-white dark:from-blue-950/40 dark:to-slate-900 border border-blue-200 dark:border-blue-800/70 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-extrabold text-blue-700 dark:text-blue-400">
                  {pickDialect(dialect, 'متابعة آخر مذكرة عملت عليها', 'كمّل شغلك على آخر ملزمة', 'Continue your last booklet')}
                </div>
                <div className="text-base font-extrabold text-slate-950 dark:text-white truncate">
                  {recent.title}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {recent.subject} · {recent.chapters.length} {isAr ? 'فصل' : 'ch'} · ~{recent.pageCountEstimate} {isAr ? 'صفحة' : 'pages'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => openBooklet(recent)}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shrink-0"
              >
                {pickDialect(dialect, 'فتح واستكمال الكتابة', 'افتح وكمّل كتابة', 'Open & Keep Writing')}
              </button>
            </div>
          );
        })()}

        {hubSection === 'mine' ? (
          loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
              ))}
            </div>
          ) : filteredBooklets.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-4 bg-white dark:bg-slate-900/50">
              <BookOpen className="w-10 h-10 mx-auto text-slate-400" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {pickDialect(dialect, 'لا توجد مذكرات محفوظة لديك بعد — أنشئ مذكرتك الأولى لتظهر هنا دائماً.', 'لسه مفيش ملازم محفوظة عندك — اعمل أول ملزمة وهتظهر هنا علطول.', 'You have no saved booklets yet — create your first booklet and it will appear right here.')}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={openNewBookletPage}
                  className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{pickDialect(dialect, 'إنشاء مذكرة جديدة الآن', 'اعمل ملزمة جديدة الآن', 'Create New Booklet')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHubSection('templates')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {pickDialect(dialect, 'تصفح القوالب الجاهزة', 'شوف القوالب الجاهزة', 'Browse Starter Templates')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredBooklets.map((b) => {
                const cov = BOOKLET_COVER_TEMPLATES.find((c) => c.id === b.config.cover.templateId) || BOOKLET_COVER_TEMPLATES[0];
                const spec = BOOKLET_FORMAT_SPECS[b.config.format];
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between shadow-xs hover:border-blue-500 transition-colors"
                  >
                    <button type="button" onClick={() => openBooklet(b)} className="text-start w-full group">
                      <div className="h-44 w-full border-b border-slate-200 dark:border-slate-800 overflow-hidden">
                        <BookletCoverVisual
                          template={cov}
                          cover={b.config.cover}
                          primaryOverride={b.config.primaryColor}
                          accentOverride={b.config.accentColor}
                          secondaryOverride={b.config.secondaryColor}
                          dir={b.language === 'ar' ? 'rtl' : 'ltr'}
                          thumbnail
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h3 className="font-bold text-sm text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 line-clamp-1">
                          {b.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {b.subject} · {b.chapters.length} {isAr ? 'فصل' : 'ch'} · ~{b.pageCountEstimate} {isAr ? 'ص' : 'pg'}
                        </p>
                        <p className="text-xs text-slate-400 font-mono tabular-nums">
                          {isAr ? spec.labelAr : spec.labelEn} · {b.config.protection.serialCode}
                        </p>
                      </div>
                    </button>
                    <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openBooklet(b)}
                        className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        {pickDialect(dialect, 'فتح وتعديل مباشر', 'افتح وكمّل كتابة', 'Open Studio')}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicate(b.id)}
                          title={isAr ? 'نسخ' : 'Duplicate'}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(b.id)}
                          title={isAr ? 'حذف' : 'Delete'}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <section className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {pickDialect(dialect, 'هذه قوالب عينة اختيارية — عند اختيار أي قالب تُنسخ نسخة خاصة بك وتُحفظ داخل «مذكراتي المحفوظة».', 'دي عينات اختيارية — لما تختار أي واحد بيتحفظ كنسخة خاصة بيك جوه ملازمك.', 'Optional starter templates — selecting one copies it into your own saved booklets.')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {BOOKLET_STARTER_BLUEPRINTS.map((bp) => {
                const theme = BOOKLET_THEMES.find((t) => t.id === bp.themeId) || BOOKLET_THEMES[0];
                const cov = BOOKLET_COVER_TEMPLATES.find((c) => c.id === theme.defaultCoverId) || BOOKLET_COVER_TEMPLATES[0];
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => handleCreateFromBlueprint(bp.id)}
                    className="text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 dark:hover:border-blue-500 overflow-hidden transition-colors flex flex-col"
                  >
                    <div className="h-32 w-full border-b border-slate-200 dark:border-slate-800">
                      <BookletCoverVisual
                        template={cov}
                        cover={{
                          templateId: cov.id,
                          title: isAr ? bp.titleAr : bp.titleEn,
                          subjectLabel: isAr ? bp.subjectAr : bp.subjectEn,
                          showBackCover: false,
                        }}
                        dir={isAr ? 'rtl' : 'ltr'}
                        thumbnail
                      />
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="text-xs font-bold text-slate-950 dark:text-white line-clamp-1">
                        {isAr ? bp.titleAr : bp.titleEn}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {isAr ? bp.subjectAr : bp.subjectEn} · {isAr ? bp.gradeAr : bp.gradeEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4" onClick={() => setConfirmDeleteId(null)}>
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-bold text-base text-slate-950 dark:text-white">
                {pickDialect(dialect, 'تأكيد حذف المذكرة', 'متأكد تمسح الملزمة؟', 'Delete Booklet?')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {pickDialect(dialect, 'سيتم حذف المذكرة وفصولها نهائياً من حسابك.', 'هتتمسح الملزمة بكل فصولها نهائياً.', 'This booklet and its chapters will be permanently deleted.')}
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold">
                  {pickDialect(dialect, 'إلغاء', 'إلغاء', 'Cancel')}
                </button>
                <button type="button" onClick={() => handleDelete(confirmDeleteId)} className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold">
                  {pickDialect(dialect, 'حذف نهائي', 'احذف', 'Delete')}
                </button>
              </div>
            </div>
          </div>
        )}

        {wizardOpen && (
          <BookletWizardModal
            isAr={isAr}
            defaultTeacherName={user?.fullName || ''}
            defaultInstitution={user?.institution || ''}
            defaultSubject={user?.specialization || ''}
            onClose={() => setWizardOpen(false)}
            onCreate={handleCreateFromWizard}
          />
        )}
      </div>
    );
  }

  // ── FULL-PAGE INTERACTIVE BOOKLET DESIGNER WORKSPACE ──
  const filteredCovers = BOOKLET_COVER_TEMPLATES.filter((c) => coverCatFilter === 'all' || c.category === coverCatFilter);
  const filteredThemes = BOOKLET_THEMES.filter((t) => themeCatFilter === 'all' || t.category === themeCatFilter);
  const filteredBankQs = questions.filter((q) => {
    if (bankPickerSource === 'banks' && bankPickerScopeId && q.bankId !== bankPickerScopeId) return false;
    if (bankPickerSource === 'exams' && bankPickerScopeId && q.examId !== bankPickerScopeId) return false;
    if (bankDiffFilter !== 'all' && q.difficulty !== bankDiffFilter) return false;
    if (bankTypeFilter !== 'all' && q.type !== bankTypeFilter) return false;
    if (!bankPickerSearch.trim()) return true;
    const hay = `${q.stemHtml} ${q.subject} ${q.gradeLevel} ${(q.tags || []).join(' ')}`.toLowerCase();
    return hay.includes(bankPickerSearch.trim().toLowerCase());
  });
  const currentSpec = BOOKLET_FORMAT_SPECS[activeBooklet.config.format];
  const verHash = computeBookletVerificationHash(activeBooklet);

  return (
    <div className="space-y-4">
      {/* Sticky Compact Action Bar */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              setActiveBooklet(null);
              persistBookletNav({ activeBookletId: null, workspaceTab, contentEditorMode, designSubTab });
              void loadBooklets();
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 inline-flex items-center gap-1"
          >
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
            <span>{isAr ? 'المذكرات' : 'Library'}</span>
          </button>
          <input
            type="text"
            value={activeBooklet.title}
            onChange={(e) => {
              const title = e.target.value;
              updateBooklet((prev) => ({
                ...prev,
                title,
                config: { ...prev.config, headerTextLeft: title, cover: { ...prev.config.cover, title } },
              }));
            }}
            className="font-bold text-sm bg-transparent border-b border-transparent focus:border-blue-600 focus:outline-none min-w-[160px] flex-1 max-w-md text-slate-950 dark:text-white"
          />
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap hidden sm:inline">
            {paginatedFull.pages.length} {isAr ? 'صفحة' : 'pages'} · {isAr ? currentSpec.labelAr : currentSpec.labelEn}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={activeBooklet.config.format}
            onChange={(e) => {
              const format = e.target.value as BookletFormat;
              updateConfig({ format });
              setPreviewZoom(format === 'slides_16_9' ? 0.46 : format === 'a5_pocket' ? 0.7 : 0.54);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold"
          >
            {Object.values(BOOKLET_FORMAT_SPECS).map((sp) => (
              <option key={sp.id} value={sp.id}>
                {isAr ? sp.labelAr : sp.labelEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              dirty ? 'bg-blue-700 hover:bg-blue-800 text-white' : 'border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving || autoSaveState === 'saving'
                ? isAr ? 'جاري الحفظ...' : 'Saving...'
                : dirty
                ? isAr ? 'حفظ تلقائي قريباً...' : 'Saving soon...'
                : isAr ? 'محفوظ تلقائياً' : 'Auto-saved'}
            </span>
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdf}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              {exportingPdf && exportProgress
                ? `PDF ${exportProgress.done}/${exportProgress.total}`
                : 'PDF'}
            </span>
          </button>

          <button
            type="button"
            disabled={exportingDocx}
            onClick={handleExportDocx}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Word</span>
          </button>

          <button
            type="button"
            onClick={handleExportJsonBackup}
            title={isAr ? 'تحميل نسخة احتياطية JSON' : 'Download JSON Backup'}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileJson className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Stages 1–6 Power Studio Bar */}
        <div className="w-full pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Student / Teacher Edition Toggle */}
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden font-bold">
              <button
                type="button"
                onClick={() => updateConfig({ editionMode: 'student' })}
                className={`px-2.5 py-1 ${(activeBooklet.config.editionMode || 'student') === 'student' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {isAr ? 'نسخة الطالب' : 'Student'}
              </button>
              <button
                type="button"
                onClick={() => updateConfig({ editionMode: 'teacher' })}
                className={`px-2.5 py-1 ${activeBooklet.config.editionMode === 'teacher' ? 'bg-emerald-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {isAr ? 'نسخة المعلم' : 'Teacher'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => updateConfig({ inkSaverMode: !activeBooklet.config.inkSaverMode })}
              className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 ${
                activeBooklet.config.inkSaverMode
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
              title={isAr ? 'طباعة اقتصادية بالأبيض والأسود لتوفير الحبر' : 'Monochrome Eco-Print'}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>{isAr ? 'توفير الحبر' : 'Eco'}</span>
            </button>

            <button
              type="button"
              onClick={() => updateConfig({ showCropMarks: !activeBooklet.config.showCropMarks })}
              className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 ${
                activeBooklet.config.showCropMarks
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
              title={isAr ? 'علامات القص للمطبعة' : 'Print Crop Marks'}
            >
              <Crop className="w-3.5 h-3.5" />
              <span>{isAr ? 'علامات القص' : 'Crop'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAlgorithmsOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold inline-flex items-center gap-1"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{isAr ? 'خوارزميات النشر' : 'Algorithms'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStyleSwitcherOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Palette className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>{isAr ? 'تبديل الهوية' : 'Restyle'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSmartImportOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{isAr ? 'استيراد ذكي' : 'Smart Import'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPreflightOpen(true)}
              className={`px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 tabular-nums ${
                preflightIssues.length === 0
                  ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                  : 'border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? `فحص الجودة (${preflightIssues.length})` : `Preflight (${preflightIssues.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setBrandModalOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <History className="w-3.5 h-3.5" />
              <span>{isAr ? 'هويتي / قوالبي / النسخ' : 'Brand & History'}</span>
            </button>
            <button
              type="button"
              onClick={() => setBatchExportOpen(true)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>{isAr ? 'نسخ مدموغة' : 'Batch Stamp'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Prominent 5-Tab Full-Page Workspace Navigation */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5 text-xs font-extrabold">
        {(
          [
            {
              id: 'content',
              label: pickDialect(dialect, 'كتابة المحتوى', 'الكتابة على الورقة', 'Content Editor'),
              desc: pickDialect(dialect, 'اكتب مباشرة داخل الصفحة', 'اكتب وشوف الصفحة قدامك', 'Direct live page editor'),
              Icon: FileEdit,
            },
            {
              id: 'design',
              label: pickDialect(dialect, 'الأغلفة والمظهر', 'الأغلفة والتصاميم', 'Covers & Themes'),
              desc: `${BOOKLET_COVER_TEMPLATES.length} ${pickDialect(dialect, 'غلافاً', 'غلاف', 'covers')} · ${BOOKLET_THEMES.length} ${pickDialect(dialect, 'هوية', 'ثيم', 'themes')}`,
              Icon: Palette,
            },
            {
              id: 'settings',
              label: pickDialect(dialect, 'الضبط والإعدادات', 'إعدادات الورق والطباعة', 'Page Setup'),
              desc: pickDialect(dialect, 'المقاس والهوامش والفهارس', 'مقاس الورق والهوامش', 'Format, margins & TOC'),
              Icon: Settings2,
            },
            {
              id: 'protection',
              label: pickDialect(dialect, 'الحماية والتصدير', 'الحماية والتصدير', 'Protect & Export'),
              desc: pickDialect(dialect, 'العلامة المائية وPDF وWord', 'علامة مائية وPDF وWord', 'Watermark, PDF & DOCX'),
              Icon: ShieldCheck,
            },
            {
              id: 'preview',
              label: pickDialect(dialect, 'المعاينة والطباعة', 'معاينة وطباعة', 'Live Preview'),
              desc: `${paginatedFull.pages.length} ${pickDialect(dialect, 'صفحة كاملة', 'صفحة جاهزة', 'pages ready')}`,
              Icon: Eye,
            },
          ] as const
        ).map((tab) => {
          const active = workspaceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWorkspaceTab(tab.id)}
              className={`px-3 py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                active
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <tab.Icon className="w-4 h-4 shrink-0" />
              <div className="text-start leading-tight">
                <div>{tab.label}</div>
                <div className={`text-[10px] font-medium hidden xl:block ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                  {tab.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* FULL-PAGE TAB 1: LIVE ON-PAGE BOOKLET EDITOR + OPTIONAL LIST MODE     */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {workspaceTab === 'content' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold gap-1">
              <button
                type="button"
                onClick={() => setContentEditorMode('live_page')}
                className={`px-3.5 py-1.5 rounded-lg ${
                  contentEditorMode === 'live_page'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isAr ? 'الكتابة المباشرة داخل الصفحة' : 'Live Page Editor'}
              </button>
              <button
                type="button"
                onClick={() => setContentEditorMode('list')}
                className={`px-3.5 py-1.5 rounded-lg ${
                  contentEditorMode === 'list'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {isAr ? 'وضع القائمة التفصيلية للفصل' : 'Detailed Chapter List'}
              </button>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {isAr
                ? 'كل تعديل يُحفظ تلقائياً في حسابك مع نسخة احتياطية فورية.'
                : 'Every edit auto-saves safely to your account.'}
            </span>
          </div>

          {contentEditorMode === 'live_page' ? (
            <LivePageCanvas
              booklet={activeBooklet}
              pages={paginatedFull.pages}
              analytics={analyzeBookletMetrics(activeBooklet, paginatedFull.pages)}
              isAr={isAr}
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
              undoCount={history.past.length}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onOpenDesignTab={() => {
                setWorkspaceTab('design');
                setDesignSubTab('boxes');
              }}
              onUpdateConfig={updateConfig}
              onOpenQuestionBank={(chId) => {
                if (chId) setSelectedChapterId(chId);
                setBankPickerOpen(true);
              }}
              onOpenDiagramPicker={(chId) => {
                if (chId) setSelectedChapterId(chId);
                setDiagramPickerOpen(true);
              }}
              onOpenAlgorithms={() => setAlgorithmsOpen(true)}
              onInsertBlock={(chId, afterBlockId, blk) => {
                updateBooklet((prev) => ({
                  ...prev,
                  chapters: prev.chapters.map((ch) => {
                    if (ch.id !== chId) return ch;
                    const arr = [...ch.blocks];
                    if (afterBlockId === null) {
                      arr.unshift(blk);
                    } else {
                      const pos = arr.findIndex((b) => b.id === afterBlockId);
                      if (pos >= 0) arr.splice(pos + 1, 0, blk);
                      else arr.push(blk);
                    }
                    return { ...ch, blocks: arr };
                  }),
                }));
                setSelectedChapterId(chId);
                setSelectedBlockId(blk.id);
              }}
              onUpdateBlock={(chId, blkId, patch) => {
                updateBooklet((prev) => ({
                  ...prev,
                  chapters: prev.chapters.map((ch) =>
                    ch.id !== chId
                      ? ch
                      : { ...ch, blocks: ch.blocks.map((b) => (b.id === blkId ? { ...b, ...patch } : b)) }
                  ),
                }));
              }}
              onDeleteBlock={(chId, blkId) => {
                updateBooklet((prev) => ({
                  ...prev,
                  chapters: prev.chapters.map((ch) =>
                    ch.id !== chId ? ch : { ...ch, blocks: ch.blocks.filter((b) => b.id !== blkId) }
                  ),
                }));
                if (selectedBlockId === blkId) setSelectedBlockId('');
              }}
              onDuplicateBlock={(chId, blkId) => {
                updateBooklet((prev) => ({
                  ...prev,
                  chapters: prev.chapters.map((ch) => {
                    if (ch.id !== chId) return ch;
                    const idx = ch.blocks.findIndex((b) => b.id === blkId);
                    if (idx < 0) return ch;
                    const copy: BookletBlock = {
                      ...JSON.parse(JSON.stringify(ch.blocks[idx])),
                      id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                    };
                    const arr = [...ch.blocks];
                    arr.splice(idx + 1, 0, copy);
                    setSelectedBlockId(copy.id);
                    return { ...ch, blocks: arr };
                  }),
                }));
              }}
              onMoveBlock={(chId, blkId, delta) => {
                updateBooklet((prev) => ({
                  ...prev,
                  chapters: prev.chapters.map((ch) => {
                    if (ch.id !== chId) return ch;
                    const idx = ch.blocks.findIndex((b) => b.id === blkId);
                    const target = idx + delta;
                    if (idx < 0 || target < 0 || target >= ch.blocks.length) return ch;
                    const arr = [...ch.blocks];
                    [arr[idx], arr[target]] = [arr[target], arr[idx]];
                    return { ...ch, blocks: arr };
                  }),
                }));
              }}
              onMoveBlockToChapter={(fromChId, blkId, toChId, beforeBlkId) => {
                updateBooklet((prev) => {
                  const srcCh = prev.chapters.find((c) => c.id === fromChId);
                  if (!srcCh) return prev;
                  const moving = srcCh.blocks.find((b) => b.id === blkId);
                  if (!moving) return prev;
                  if (fromChId === toChId) {
                    const arr = srcCh.blocks.filter((b) => b.id !== blkId);
                    const targetIdx = beforeBlkId ? arr.findIndex((b) => b.id === beforeBlkId) : arr.length;
                    if (targetIdx >= 0) arr.splice(targetIdx, 0, moving);
                    else arr.push(moving);
                    return {
                      ...prev,
                      chapters: prev.chapters.map((c) => (c.id === fromChId ? { ...c, blocks: arr } : c)),
                    };
                  }
                  return {
                    ...prev,
                    chapters: prev.chapters.map((c) => {
                      if (c.id === fromChId) return { ...c, blocks: c.blocks.filter((b) => b.id !== blkId) };
                      if (c.id === toChId) {
                        const arr = [...c.blocks];
                        const targetIdx = beforeBlkId ? arr.findIndex((b) => b.id === beforeBlkId) : arr.length;
                        if (targetIdx >= 0) arr.splice(targetIdx, 0, moving);
                        else arr.push(moving);
                        return { ...c, blocks: arr };
                      }
                      return c;
                    }),
                  };
                });
                setSelectedChapterId(toChId);
                setSelectedBlockId(blkId);
              }}
              onInsertWholePageTemplate={(tplId, afterChapterId) => {
                const tpl = WHOLE_PAGE_TEMPLATES.find((t) => t.id === tplId);
                if (!tpl) return;
                const blocks = tpl.makeChapterBlocks(activeBooklet.language);
                if (tpl.newChapter || activeBooklet.chapters.length === 0) {
                  const newCh: BookletChapter = {
                    id: `ch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                    orderIndex: activeBooklet.chapters.length,
                    numberLabel: tpl.chapterNumberAr || (activeBooklet.language === 'ar' ? `صفحة ${activeBooklet.chapters.length + 1}` : `Section ${activeBooklet.chapters.length + 1}`),
                    title: activeBooklet.language === 'ar' ? (tpl.chapterTitleAr || tpl.labelAr) : (tpl.chapterTitleEn || tpl.labelEn),
                    showDividerPage: false,
                    blocks,
                  };
                  updateBooklet((prev) => {
                    const arr = [...prev.chapters];
                    const idx = afterChapterId ? arr.findIndex((c) => c.id === afterChapterId) : -1;
                    if (tpl.id === 'intro_page') arr.unshift(newCh);
                    else if (tpl.id === 'conclusion_page' || idx < 0) arr.push(newCh);
                    else arr.splice(idx + 1, 0, newCh);
                    return { ...prev, chapters: arr.map((c, i) => ({ ...c, orderIndex: i })) };
                  });
                  setSelectedChapterId(newCh.id);
                  setSelectedBlockId(blocks[0]?.id || '');
                } else {
                  const targetCh = afterChapterId || activeBooklet.chapters[activeBooklet.chapters.length - 1].id;
                  const breakBlk: BookletBlock = { id: `brk_${Date.now().toString(36)}`, type: 'page_break', bodyHtml: '' };
                  updateBooklet((prev) => ({
                    ...prev,
                    chapters: prev.chapters.map((ch) =>
                      ch.id === targetCh ? { ...ch, blocks: [...ch.blocks, breakBlk, ...blocks] } : ch
                    ),
                  }));
                  setSelectedChapterId(targetCh);
                  setSelectedBlockId(blocks[0]?.id || '');
                }
                notify(isAr ? `تم إضافة: ${tpl.labelAr}` : `Added: ${tpl.labelEn}`, 'success');
              }}
              onAddChapter={addChapter}
              onUpdateChapter={updateChapter}
              onUploadImage={(f) => uploadImage(f, 'question')}
              selectedBlockId={selectedBlockId}
              onSelectBlockId={(chId, blkId) => {
                setSelectedChapterId(chId);
                setSelectedBlockId(blkId);
              }}
              notify={notify}
            />
          ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Clean Chapter Outline Rail (Chapters ONLY — zero cramming!) */}
          <aside className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 lg:sticky lg:top-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                {isAr ? `الفصول والوحدات (${activeBooklet.chapters.length})` : `Chapters (${activeBooklet.chapters.length})`}
              </span>
              <button
                type="button"
                onClick={addChapter}
                className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'فصل جديد' : 'Add'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => insertSpecialChapter('start', 'lined')}
                className="px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 truncate"
              >
                {isAr ? '+ تمهيدية' : '+ Front'}
              </button>
              <button
                type="button"
                onClick={() => insertBlankPageInChapter('draft_workspace')}
                className="px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 truncate"
              >
                {isAr ? '+ مسودة' : '+ Draft'}
              </button>
              <button
                type="button"
                onClick={() => insertSpecialChapter('end', 'cornell_notes')}
                className="px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-blue-500 truncate"
              >
                {isAr ? '+ ختامية' : '+ Back'}
              </button>
            </div>

            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pe-0.5">
                  {activeBooklet.chapters.map((ch, idx) => {
                    const isSel = ch.id === selectedChapter?.id;
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 ${
                          isSel
                            ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChapterId(ch.id);
                            setSelectedBlockId(ch.blocks[0]?.id || '');
                          }}
                          className="text-start flex-1 min-w-0"
                        >
                          <div className="text-xs font-bold truncate text-slate-900 dark:text-white">
                            {idx + 1}. {ch.title}
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {ch.blocks.length} {isAr ? 'عنصر' : 'blocks'}
                          </div>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button type="button" onClick={() => moveChapter(idx, -1)} className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => moveChapter(idx, 1)} className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateChapter(ch.id, { hidden: !ch.hidden })}
                            className="p-1 text-slate-500 hover:text-blue-700"
                            title={ch.hidden ? 'Show' : 'Hide'}
                          >
                            {ch.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          {activeBooklet.chapters.length > 1 && (
                            <button type="button" onClick={() => deleteChapter(ch.id)} className="p-1 text-red-500 hover:text-red-700">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

          </aside>

          {/* WIDE WORD-LIKE DOCUMENT CANVAS (lg:col-span-9) */}
          <section className="lg:col-span-9 space-y-5 min-w-0">
            {selectedChapter ? (
              <>
                {/* Chapter Header Card */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <input
                      type="text"
                      value={selectedChapter.numberLabel || ''}
                      onChange={(e) => updateChapter(selectedChapter.id, { numberLabel: e.target.value })}
                      placeholder={isAr ? 'الفصل الأول' : 'Ch. 1'}
                      className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-blue-700 dark:text-blue-400"
                    />
                    <input
                      type="text"
                      value={selectedChapter.title}
                      onChange={(e) => updateChapter(selectedChapter.id, { title: e.target.value })}
                      placeholder={isAr ? 'عنوان الفصل أو الدرس الرئيسي' : 'Chapter or Lesson Title'}
                      className="sm:col-span-9 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base font-extrabold text-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <input
                      type="text"
                      value={selectedChapter.subtitle || ''}
                      onChange={(e) => updateChapter(selectedChapter.id, { subtitle: e.target.value })}
                      placeholder={isAr ? 'وصف مختصر يظهر في صفحة الفاصل والفهرس' : 'Subtitle for divider & TOC'}
                      className="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <input
                      type="text"
                      value={selectedChapter.partTitle || ''}
                      onChange={(e) => updateChapter(selectedChapter.id, { partTitle: e.target.value })}
                      placeholder={isAr ? 'الباب / الجزء (اختياري)' : 'Part / Volume (optional)'}
                      className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <select
                      value={selectedChapter.layoutMode || 'full'}
                      onChange={(e) => updateChapter(selectedChapter.id, { layoutMode: e.target.value as 'full' | 'cornell_split' })}
                      className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold"
                    >
                      <option value="full">{isAr ? 'تخطيط صفحة كامل (Word)' : 'Full Width Page'}</option>
                      <option value="cornell_split">{isAr ? 'تقسيم 70/30 + هامش' : 'Cornell 70/30 Split'}</option>
                    </select>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {pickDialect(
                        dialect,
                        'مقدمة الفصل وأهداف التعلم (تظهر أسفل عنوان الفصل)',
                        'مقدمة الفصل وأهدافه (بتظهر تحت اسم الفصل مباشرة)',
                        'Chapter Introduction & Learning Objectives'
                      )}
                    </span>
                    <textarea
                      rows={2}
                      value={(selectedChapter.objectivesHtml || '').replace(/<\/?p>/g, '').replace(/<br\s*\/?>/g, '\n')}
                      onChange={(e) => {
                        const escaped = e.target.value
                          .split('\n')
                          .map((ln) => ln.trim())
                          .filter(Boolean)
                          .map((ln) => `<p>${ln.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
                          .join('');
                        updateChapter(selectedChapter.id, { objectivesHtml: escaped || undefined });
                      }}
                      placeholder={pickDialect(
                        dialect,
                        'اكتب هنا تمهيداً موجزاً للفصل أو ما سيتعلمه الطالب...',
                        'اكتب مقدمة بسيطة للفصل أو النقاط اللي الطالب هيتعلمها...',
                        'Write a brief chapter intro or learning objectives...'
                      )}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs leading-relaxed"
                    />
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedChapter.showDividerPage)}
                        onChange={(e) => updateChapter(selectedChapter.id, { showDividerPage: e.target.checked })}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>
                        {pickDialect(
                          dialect,
                          'إدراج صفحة فاصل وحدة مزخرفة قبل هذا الفصل',
                          'إضافة صفحة فاصل مزخرفة باسم الفصل ومقدمته',
                          'Show Chapter Divider Page'
                        )}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('preview')}
                      className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{pickDialect(dialect, 'معاينة شكل الصفحة الآن', 'شوف شكل الصفحة دلوقتي', 'Preview Full Page')}</span>
                    </button>
                  </div>
                </div>

                {/* Categorized Quick-Insert Template Ribbon (All 37 Block Types + Bank + Smart Import + CAD) */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                      {(
                        [
                          { id: 'content', labelAr: 'النصوص والشرح', labelEn: 'Text & Layout' },
                          { id: 'study', labelAr: 'القوانين والملخصات', labelEn: 'Study & Formulas' },
                          { id: 'practice', labelAr: 'الأسئلة والتدريب', labelEn: 'Questions & Practice' },
                          { id: 'media', labelAr: 'الوسائط والرسوم', labelEn: 'Media & Diagrams' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setQuickInsertGroup(g.id)}
                          className={`px-3 py-1.5 rounded-lg transition-colors ${
                            quickInsertGroup === g.id
                              ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-blue-400 shadow-sm'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isAr ? g.labelAr : g.labelEn}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setBankPickerOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Database className="w-3.5 h-3.5" />
                        <span>{isAr ? 'استيراد من بنك الأسئلة' : 'Question Bank'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSmartImportOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isAr ? 'استيراد ذكي' : 'Smart Import'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiagramPickerOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'رسم CAD' : 'CAD Diagram'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {(Object.keys(BOOKLET_BLOCK_META) as BookletBlockType[])
                      .filter((bt) => BOOKLET_BLOCK_META[bt].group === quickInsertGroup)
                      .map((bt) => (
                        <button
                          key={bt}
                          type="button"
                          onClick={() => addBlockToChapter(bt)}
                          className="text-start px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-600 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                          <span className="truncate">{isAr ? BOOKLET_BLOCK_META[bt].labelAr : BOOKLET_BLOCK_META[bt].labelEn}</span>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Chapter Document Elements Stream (Readable Word-Like Cards) */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white tabular-nums">
                      {isAr
                        ? `محتوى الفصل (${selectedChapter.blocks.length} عنصر)`
                        : `Chapter Content (${selectedChapter.blocks.length} blocks)`}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {isAr ? 'اضغط على أي عنصر لفتحه والكتابة داخله بكامل عرض الصفحة' : 'Click any block to edit it at full width below'}
                    </span>
                  </div>

                  {selectedChapter.blocks.length === 0 ? (
                    <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
                      {isAr
                        ? 'هذا الفصل فارغ — اختر أحد القوالب السريعة بالأعلى لبدء الكتابة فوراً.'
                        : 'This chapter is empty — pick any quick template above to start writing.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {selectedChapter.blocks.map((blk, bIdx) => {
                        const snippet = (blk.bodyHtml || blk.qaQuestionHtml || '')
                          .replace(/<[^>]+>/g, ' ')
                          .replace(/\s+/g, ' ')
                          .trim()
                          .slice(0, 72);
                        const isActive = blk.id === selectedBlock?.id;
                        return (
                          <div
                            key={blk.id}
                            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                              isActive
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-1 ring-blue-500/30'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedBlockId(blk.id)}
                              className="text-start flex-1 min-w-0 space-y-0.5"
                            >
                              <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate tabular-nums">
                                <span className="text-blue-700 dark:text-blue-400 me-1.5">#{bIdx + 1}</span>
                                {blk.title || (isAr ? BOOKLET_BLOCK_META[blk.type].labelAr : BOOKLET_BLOCK_META[blk.type].labelEn)}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {isAr ? BOOKLET_BLOCK_META[blk.type].labelAr : BOOKLET_BLOCK_META[blk.type].labelEn}
                                {snippet ? ` — ${snippet}` : ''}
                              </div>
                            </button>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button type="button" onClick={() => moveBlock(bIdx, -1)} className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white">
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => moveBlock(bIdx, 1)} className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white">
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => duplicateBlock(blk)} className="p-1 text-slate-500 hover:text-blue-700">
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => deleteBlock(blk.id)} className="p-1 text-red-500 hover:text-red-700">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Selected Block FULL-WIDTH Spacious Editor */}
                  {selectedBlock && (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                            {isAr ? `تحرير: ${BOOKLET_BLOCK_META[selectedBlock.type].labelAr}` : `Edit: ${BOOKLET_BLOCK_META[selectedBlock.type].labelEn}`}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSaveCustomBlock(selectedBlock)}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Bookmark className="w-3 h-3" />
                            <span>{isAr ? 'حفظ كقالب خاص' : 'Save Block'}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={selectedBlock.title || ''}
                            onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })}
                            placeholder={isAr ? 'العنوان' : 'Title'}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                          <input
                            type="text"
                            value={selectedBlock.badgeText || ''}
                            onChange={(e) => updateBlock(selectedBlock.id, { badgeText: e.target.value })}
                            placeholder={isAr ? 'الوسم العلوي' : 'Label'}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                        </div>

                        {selectedChapter.layoutMode === 'cornell_split' && (
                          <input
                            type="text"
                            value={selectedBlock.sidebarNote || ''}
                            onChange={(e) => updateBlock(selectedBlock.id, { sidebarNote: e.target.value })}
                            placeholder={isAr ? 'ملاحظة الهامش الجانبي (عمود 30%)' : 'Cornell margin cue (30% column)'}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 text-xs"
                          />
                        )}

                        {selectedBlock.type === 'law_formula' && (
                          <input
                            type="text"
                            dir="ltr"
                            value={selectedBlock.formulaLatex || ''}
                            onChange={(e) => updateBlock(selectedBlock.id, { formulaLatex: e.target.value })}
                            placeholder="KaTeX e.g. E = mc^2"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                          />
                        )}

                        {selectedBlock.type === 'code_lab' && (
                          <div className="space-y-2">
                            <textarea
                              dir="ltr"
                              rows={4}
                              value={selectedBlock.codeSnippet || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { codeSnippet: e.target.value })}
                              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 text-xs font-mono"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={selectedBlock.codeOutput || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { codeOutput: e.target.value })}
                              placeholder="Expected Output"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                            />
                          </div>
                        )}

                        {selectedBlock.type === 'quote_verse' && (
                          <input
                            type="text"
                            value={selectedBlock.attribution || ''}
                            onChange={(e) => updateBlock(selectedBlock.id, { attribution: e.target.value })}
                            placeholder={isAr ? 'المصدر / القائل' : 'Attribution'}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                        )}

                        {selectedBlock.type === 'comparison_table' && selectedBlock.tableHeaders && selectedBlock.tableRows && (
                          <div className="space-y-2">
                            <div className="flex gap-1">
                              {selectedBlock.tableHeaders.map((h, hi) => (
                                <input
                                  key={hi}
                                  value={h}
                                  onChange={(e) => {
                                    const next = [...selectedBlock.tableHeaders!];
                                    next[hi] = e.target.value;
                                    updateBlock(selectedBlock.id, { tableHeaders: next });
                                  }}
                                  className="w-full px-1.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-bold"
                                />
                              ))}
                            </div>
                            {selectedBlock.tableRows.map((row, ri) => (
                              <div key={ri} className="flex gap-1">
                                {row.cells.map((c, ci) => (
                                  <input
                                    key={ci}
                                    value={c}
                                    onChange={(e) => {
                                      const nextRows = selectedBlock.tableRows!.map((rw, rIdx) =>
                                        rIdx === ri ? { cells: rw.cells.map((cv, cIdx) => (cIdx === ci ? e.target.value : cv)) } : rw
                                      );
                                      updateBlock(selectedBlock.id, { tableRows: nextRows });
                                    }}
                                    className="w-full px-1.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                ))}
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(selectedBlock.id, {
                                  tableRows: [
                                    ...selectedBlock.tableRows!,
                                    { cells: selectedBlock.tableHeaders!.map(() => '—') },
                                  ],
                                })
                              }
                              className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              + {isAr ? 'إضافة صف' : 'Add Row'}
                            </button>
                          </div>
                        )}

                        {selectedBlock.type === 'vocabulary_table' && selectedBlock.vocabRows && (
                          <div className="space-y-2">
                            {selectedBlock.vocabRows.map((vr, vi) => (
                              <div key={vi} className="grid grid-cols-2 gap-1 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                                <input
                                  dir="ltr"
                                  value={vr.term}
                                  placeholder="Term"
                                  onChange={(e) => {
                                    const next = selectedBlock.vocabRows!.map((x, i) => (i === vi ? { ...x, term: e.target.value } : x));
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  value={vr.meaning}
                                  placeholder={isAr ? 'المعنى' : 'Meaning'}
                                  onChange={(e) => {
                                    const next = selectedBlock.vocabRows!.map((x, i) => (i === vi ? { ...x, meaning: e.target.value } : x));
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  dir="ltr"
                                  value={vr.pronunciation || ''}
                                  placeholder="IPA"
                                  onChange={(e) => {
                                    const next = selectedBlock.vocabRows!.map((x, i) => (i === vi ? { ...x, pronunciation: e.target.value } : x));
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                                />
                                <input
                                  dir="ltr"
                                  value={vr.example || ''}
                                  placeholder="Example"
                                  onChange={(e) => {
                                    const next = selectedBlock.vocabRows!.map((x, i) => (i === vi ? { ...x, example: e.target.value } : x));
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(selectedBlock.id, {
                                  vocabRows: [...selectedBlock.vocabRows!, { term: '', pronunciation: '', meaning: '', example: '' }],
                                })
                              }
                              className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              + {isAr ? 'إضافة مفردة' : 'Add Term'}
                            </button>
                          </div>
                        )}

                        {selectedBlock.type === 'mind_steps' && selectedBlock.steps && (
                          <div className="space-y-1.5">
                            {selectedBlock.steps.map((st, si) => (
                              <div key={si} className="grid grid-cols-2 gap-1">
                                <input
                                  value={st.title}
                                  onChange={(e) => {
                                    const next = selectedBlock.steps!.map((x, i) => (i === si ? { ...x, title: e.target.value } : x));
                                    updateBlock(selectedBlock.id, { steps: next });
                                  }}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                                />
                                <input
                                  value={st.detail}
                                  onChange={(e) => {
                                    const next = selectedBlock.steps!.map((x, i) => (i === si ? { ...x, detail: e.target.value } : x));
                                    updateBlock(selectedBlock.id, { steps: next });
                                  }}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'grammar_rule' && (
                          <div className="space-y-1">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                              {isAr ? 'الصيغة / القالب النحوي (LTR):' : 'Pattern Formula (LTR):'}
                            </span>
                            <input
                              dir="ltr"
                              value={selectedBlock.grammarPattern || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { grammarPattern: e.target.value })}
                              placeholder="Subject + had + Past Participle (V3)"
                              className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                        )}

                        {selectedBlock.type === 'flashcard_grid' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{isAr ? 'بطاقات الاستذكار السريعة:' : 'Flashcards:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    flashcards: [
                                      ...(selectedBlock.flashcards || []),
                                      { front: isAr ? 'مصطلح جديد' : 'New Term', back: isAr ? 'التعريف' : 'Definition' },
                                    ],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'بطاقة' : 'Card'}
                              </button>
                            </div>
                            {(selectedBlock.flashcards || []).map((fc, fIdx) => (
                              <div key={fIdx} className="grid grid-cols-2 gap-1.5 items-center">
                                <input
                                  value={fc.front}
                                  onChange={(e) => {
                                    const next = (selectedBlock.flashcards || []).map((x, i) =>
                                      i === fIdx ? { ...x, front: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { flashcards: next });
                                  }}
                                  placeholder={isAr ? 'الوجه الأمامي' : 'Front'}
                                  className="px-2 py-1 text-xs font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  value={fc.back}
                                  onChange={(e) => {
                                    const next = (selectedBlock.flashcards || []).map((x, i) =>
                                      i === fIdx ? { ...x, back: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { flashcards: next });
                                  }}
                                  placeholder={isAr ? 'الوجه الخلفي' : 'Back'}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'checklist_goals' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{isAr ? 'بنود المراجعة الذاتية:' : 'Checklist Goals:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    checklistItems: [...(selectedBlock.checklistItems || []), isAr ? 'هدف جديد' : 'New Goal'],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'بند' : 'Goal'}
                              </button>
                            </div>
                            {(selectedBlock.checklistItems || []).map((item, cIdx) => (
                              <input
                                key={cIdx}
                                value={item}
                                onChange={(e) => {
                                  const next = (selectedBlock.checklistItems || []).map((x, i) =>
                                    i === cIdx ? e.target.value : x
                                  );
                                  updateBlock(selectedBlock.id, { checklistItems: next });
                                }}
                                className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'bilingual_glossary' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{isAr ? 'صفوف القاموس الثنائي (EN ⇄ AR):' : 'Bilingual Glossary Rows:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    vocabRows: [
                                      ...(selectedBlock.vocabRows || []),
                                      { term: 'Term', meaning: isAr ? 'المعنى' : 'Meaning', example: '' },
                                    ],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'مصطلح' : 'Term'}
                              </button>
                            </div>
                            {(selectedBlock.vocabRows || []).map((vr, vIdx) => (
                              <div key={vIdx} className="grid grid-cols-3 gap-1">
                                <input
                                  dir="ltr"
                                  value={vr.term}
                                  onChange={(e) => {
                                    const next = (selectedBlock.vocabRows || []).map((x, i) =>
                                      i === vIdx ? { ...x, term: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  placeholder="EN Term"
                                  className="px-2 py-1 text-xs font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  dir="rtl"
                                  value={vr.meaning}
                                  onChange={(e) => {
                                    const next = (selectedBlock.vocabRows || []).map((x, i) =>
                                      i === vIdx ? { ...x, meaning: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  placeholder="المعنى بالعربية"
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  dir="ltr"
                                  value={vr.example || ''}
                                  onChange={(e) => {
                                    const next = (selectedBlock.vocabRows || []).map((x, i) =>
                                      i === vIdx ? { ...x, example: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { vocabRows: next });
                                  }}
                                  placeholder="Example"
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'formula_sheet' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{isAr ? 'القوانين (KaTeX):' : 'Formulas (KaTeX):'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    formulaItems: [
                                      ...(selectedBlock.formulaItems || []),
                                      { label: isAr ? 'قانون جديد' : 'New Formula', latex: 'E = mc^2', note: '' },
                                    ],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'قانون' : 'Formula'}
                              </button>
                            </div>
                            {(selectedBlock.formulaItems || []).map((fi, fIdx) => (
                              <div key={fIdx} className="grid grid-cols-3 gap-1">
                                <input
                                  value={fi.label}
                                  onChange={(e) => {
                                    const next = (selectedBlock.formulaItems || []).map((x, i) =>
                                      i === fIdx ? { ...x, label: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { formulaItems: next });
                                  }}
                                  placeholder={isAr ? 'اسم القانون' : 'Label'}
                                  className="px-2 py-1 text-xs font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  dir="ltr"
                                  value={fi.latex}
                                  onChange={(e) => {
                                    const next = (selectedBlock.formulaItems || []).map((x, i) =>
                                      i === fIdx ? { ...x, latex: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { formulaItems: next });
                                  }}
                                  placeholder="LaTeX"
                                  className="px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  value={fi.note || ''}
                                  onChange={(e) => {
                                    const next = (selectedBlock.formulaItems || []).map((x, i) =>
                                      i === fIdx ? { ...x, note: e.target.value } : x
                                    );
                                    updateBlock(selectedBlock.id, { formulaItems: next });
                                  }}
                                  placeholder={isAr ? 'وحدة / ملاحظة' : 'Unit / Note'}
                                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'blank_page' && (
                          <div className="p-2.5 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-2.5 text-xs">
                            <input
                              ref={blockImgUploadRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => handleBlockImageUpload(e, selectedBlock.id)}
                            />
                            <div className="font-bold text-slate-800 dark:text-slate-100">
                              {isAr ? 'إعدادات الصفحة الحرة (تظهر كاملة في موضعها)' : 'Flexible Standalone Sheet Settings'}
                            </div>
                            <label className="block space-y-1">
                              <span className="text-slate-600 dark:text-slate-300 font-semibold">
                                {isAr ? 'نوع سطح الورقة' : 'Page Surface'}
                              </span>
                              <select
                                value={selectedBlock.pageSurface || 'lined'}
                                onChange={(e) =>
                                  updateBlock(selectedBlock.id, {
                                    pageSurface: e.target.value as BookletPageSurface,
                                  })
                                }
                                className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              >
                                {BOOKLET_PAGE_SURFACES.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {isAr ? s.labelAr : s.labelEn}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <label className="space-y-1">
                                <span className="text-slate-600 dark:text-slate-300">
                                  {isAr ? 'عدد الصفحات المكررة (1–10)' : 'Repeat Pages (1–10)'}
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={10}
                                  value={selectedBlock.repeatCount || 1}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, {
                                      repeatCount: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-slate-600 dark:text-slate-300">
                                  {isAr ? 'تباعد الأسطر/الشبكة (مم)' : 'Line Spacing (mm)'}
                                </span>
                                <input
                                  type="number"
                                  min={5}
                                  max={16}
                                  value={selectedBlock.lineSpacingMm || 8}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, {
                                      lineSpacingMm: Math.max(5, Math.min(16, Number(e.target.value) || 8)),
                                    })
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                                />
                              </label>
                            </div>
                            {selectedBlock.pageSurface === 'custom_image' && (
                              <div className="space-y-2 pt-1 border-t border-blue-200/70 dark:border-blue-900/50">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                                    {isAr ? 'صورة الصفحة المخصصة' : 'Custom Page Image'}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => blockImgUploadRef.current?.click()}
                                      className="px-2.5 py-1 rounded bg-blue-700 text-white font-bold inline-flex items-center gap-1 hover:bg-blue-800"
                                    >
                                      <ImagePlus className="w-3.5 h-3.5" />
                                      <span>{isAr ? 'رفع صورة' : 'Upload'}</span>
                                    </button>
                                    {selectedBlock.imageUrl && (
                                      <button
                                        type="button"
                                        onClick={() => updateBlock(selectedBlock.id, { imageUrl: undefined })}
                                        className="px-2 py-1 rounded border border-red-300 text-red-600 font-bold"
                                      >
                                        {isAr ? 'حذف' : 'Clear'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <select
                                  value={selectedBlock.fullPageFit || 'contain'}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, { fullPageFit: e.target.value as 'cover' | 'contain' })
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                >
                                  <option value="contain">{isAr ? 'إظهار كامل الصورة دون قص' : 'Contain (No Crop)'}</option>
                                  <option value="cover">{isAr ? 'ملء الصفحة بالكامل' : 'Cover (Full Bleed)'}</option>
                                </select>
                              </div>
                            )}
                            <label className="flex items-center gap-2 cursor-pointer pt-0.5">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedBlock.hideHeaderFooterOnPage)}
                                onChange={(e) =>
                                  updateBlock(selectedBlock.id, { hideHeaderFooterOnPage: e.target.checked })
                                }
                                className="w-4 h-4 accent-blue-700"
                              />
                              <span>{isAr ? 'إخفاء الإطار والترويسة في هذه الصفحة' : 'Hide Frame & Header/Footer'}</span>
                            </label>
                          </div>
                        )}

                        {(selectedBlock.type === 'text' ||
                          selectedBlock.type === 'magazine_article' ||
                          selectedBlock.type === 'image_figure' ||
                          selectedBlock.type === 'full_page_image') && (
                          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 space-y-2 text-xs">
                            <input
                              ref={blockImgUploadRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => handleBlockImageUpload(e, selectedBlock.id)}
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                {isAr ? 'الصورة وتخطيط الالتفاف حول النص' : 'Image & Text-Wrap Layout'}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => blockImgUploadRef.current?.click()}
                                  className="px-2.5 py-1 rounded bg-blue-700 text-white font-bold inline-flex items-center gap-1 hover:bg-blue-800"
                                >
                                  <ImagePlus className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'رفع صورة' : 'Upload'}</span>
                                </button>
                                {selectedBlock.imageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => updateBlock(selectedBlock.id, { imageUrl: undefined })}
                                    className="px-2 py-1 rounded border border-red-300 text-red-600 font-bold"
                                  >
                                    {isAr ? 'حذف' : 'Clear'}
                                  </button>
                                )}
                              </div>
                            </div>

                            {selectedBlock.type === 'full_page_image' ? (
                              <div className="grid grid-cols-2 gap-2">
                                <label className="space-y-1">
                                  <span className="text-slate-500">{isAr ? 'ملائمة الصفحة' : 'Page Fit'}</span>
                                  <select
                                    value={selectedBlock.fullPageFit || 'contain'}
                                    onChange={(e) => updateBlock(selectedBlock.id, { fullPageFit: e.target.value as 'cover' | 'contain' })}
                                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  >
                                    <option value="contain">{isAr ? 'إظهار كامل الصورة' : 'Contain (No Crop)'}</option>
                                    <option value="cover">{isAr ? 'ملء الصفحة بالكامل' : 'Cover (Full Bleed)'}</option>
                                  </select>
                                </label>
                                <label className="flex items-center gap-2 pt-4 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(selectedBlock.hideHeaderFooterOnPage)}
                                    onChange={(e) => updateBlock(selectedBlock.id, { hideHeaderFooterOnPage: e.target.checked })}
                                    className="w-4 h-4 accent-blue-700"
                                  />
                                  <span>{isAr ? 'إخفاء الإطار والترويسة' : 'Hide Frame/Header'}</span>
                                </label>
                              </div>
                            ) : (
                              selectedBlock.type !== 'image_figure' && (
                                <div className="grid grid-cols-2 gap-2">
                                  <label className="space-y-1">
                                    <span className="text-slate-500">{isAr ? 'تموضع الصورة' : 'Layout'}</span>
                                    <select
                                      value={selectedBlock.imageTextLayout || 'top'}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, {
                                          imageTextLayout: e.target.value as BookletImageTextLayout,
                                        })
                                      }
                                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                    >
                                      {BOOKLET_IMAGE_TEXT_LAYOUTS.map((l) => (
                                        <option key={l.id} value={l.id}>
                                          {isAr ? l.labelAr : l.labelEn}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="space-y-1">
                                    <span className="text-slate-500">
                                      {isAr ? `حجم الصورة (${selectedBlock.imageScalePct || 40}%)` : `Scale (${selectedBlock.imageScalePct || 40}%)`}
                                    </span>
                                    <input
                                      type="range"
                                      min={25}
                                      max={95}
                                      step={5}
                                      value={selectedBlock.imageScalePct || 40}
                                      onChange={(e) => updateBlock(selectedBlock.id, { imageScalePct: Number(e.target.value) })}
                                      className="w-full accent-blue-700"
                                    />
                                  </label>
                                </div>
                              )
                            )}

                            <input
                              type="text"
                              value={selectedBlock.imageCaption || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { imageCaption: e.target.value })}
                              placeholder={isAr ? 'تعليق توضيحي أسفل الصورة (اختياري)' : 'Optional figure caption'}
                              className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            {(selectedBlock.type === 'text' || selectedBlock.type === 'magazine_article') && (
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(selectedBlock.dropCap)}
                                  onChange={(e) => updateBlock(selectedBlock.id, { dropCap: e.target.checked })}
                                  className="w-4 h-4 accent-blue-700"
                                />
                                <span>{isAr ? 'حرف افتتاحي بارز (أسلوب المجلات)' : 'Drop-Cap Opening Letter'}</span>
                              </label>
                            )}
                          </div>
                        )}

                        {selectedBlock.type === 'unit_cover_card' && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{isAr ? 'أهداف الوحدة السريعة:' : 'Unit Objectives:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    checklistItems: [...(selectedBlock.checklistItems || []), isAr ? 'هدف جديد' : 'New Goal'],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'هدف' : 'Goal'}
                              </button>
                            </div>
                            {(selectedBlock.checklistItems || []).map((item, cIdx) => (
                              <input
                                key={cIdx}
                                value={item}
                                onChange={(e) => {
                                  const next = (selectedBlock.checklistItems || []).map((x, i) =>
                                    i === cIdx ? e.target.value : x
                                  );
                                  updateBlock(selectedBlock.id, { checklistItems: next });
                                }}
                                className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'solved_qa_pair' && (
                          <div className="space-y-2 text-xs">
                            <div>
                              <span className="font-bold text-slate-700 dark:text-slate-200 block mb-1">
                                {isAr ? 'نص السؤال (س):' : 'Question (Q):'}
                              </span>
                              <RichTextEditor
                                value={selectedBlock.qaQuestionHtml || ''}
                                onChange={(html) => updateBlock(selectedBlock.id, { qaQuestionHtml: html })}
                                dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                                minHeightClass="min-h-[120px]"
                              />
                            </div>
                            <div>
                              <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                                {isAr ? 'الإجابة النموذجية (ج):' : 'Model Answer (A):'}
                              </span>
                              <RichTextEditor
                                value={selectedBlock.qaAnswerHtml || ''}
                                onChange={(html) => updateBlock(selectedBlock.id, { qaAnswerHtml: html })}
                                dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                                minHeightClass="min-h-[130px]"
                              />
                            </div>
                          </div>
                        )}

                        {selectedBlock.type === 'question_item' && (
                          <label className="block space-y-1 text-xs">
                            <span className="font-bold text-slate-600 dark:text-slate-300">
                              {isAr ? 'تخصيص شكل هذا السؤال فقط:' : 'Override This Question Style:'}
                            </span>
                            <select
                              value={selectedBlock.questionBoxOverride || ''}
                              onChange={(e) =>
                                updateBlock(selectedBlock.id, {
                                  questionBoxOverride: (e.target.value || undefined) as BookletBlock['questionBoxOverride'],
                                })
                              }
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option value="">{isAr ? '— استخدام تصميم المذكرة العام —' : '— Use Booklet Default —'}</option>
                              {BOOKLET_QUESTION_BOX_STYLES.map((qs) => (
                                <option key={qs.id} value={qs.id}>
                                  {isAr ? qs.labelAr : qs.labelEn}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}

                        {/* Stage 3: 7 Creative Subject-Specific Block Editors */}
                        {selectedBlock.type === 'poetry_verses' && (
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold">
                              <span>{isAr ? 'أبيات القصيدة (صدر / عجز):' : 'Verses:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    poetryLines: [...(selectedBlock.poetryLines || []), { right: '', left: '', note: '' }],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'بيت' : 'Verse'}
                              </button>
                            </div>
                            {(selectedBlock.poetryLines || []).map((ln, idx) => (
                              <div key={idx} className="p-2 rounded border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="grid grid-cols-2 gap-1">
                                  <input
                                    value={ln.right}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, {
                                        poetryLines: (selectedBlock.poetryLines || []).map((x, i) => (i === idx ? { ...x, right: e.target.value } : x)),
                                      })
                                    }
                                    placeholder={isAr ? 'الشطر الأول' : 'First hemistich'}
                                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                  <input
                                    value={ln.left}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, {
                                        poetryLines: (selectedBlock.poetryLines || []).map((x, i) => (i === idx ? { ...x, left: e.target.value } : x)),
                                      })
                                    }
                                    placeholder={isAr ? 'الشطر الثاني' : 'Second hemistich'}
                                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                </div>
                                <div className="flex gap-1">
                                  <input
                                    value={ln.note || ''}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, {
                                        poetryLines: (selectedBlock.poetryLines || []).map((x, i) => (i === idx ? { ...x, note: e.target.value } : x)),
                                      })
                                    }
                                    placeholder={isAr ? 'شرح أو مواطن الجمال (اختياري)' : 'Commentary note'}
                                    className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => updateBlock(selectedBlock.id, { poetryLines: (selectedBlock.poetryLines || []).filter((_, i) => i !== idx) })}
                                    className="p-1 text-red-500"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                            <input
                              value={selectedBlock.attribution || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { attribution: e.target.value })}
                              placeholder={isAr ? 'الشاعر / البحر الشعري' : 'Poet / Source'}
                              className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                        )}

                        {selectedBlock.type === 'dialogue_bubbles' && (
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold">
                              <span>{isAr ? 'فقاعات الحوار:' : 'Dialogue Turns:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    dialogueLines: [
                                      ...(selectedBlock.dialogueLines || []),
                                      { speaker: '', text: '', translation: '', side: (selectedBlock.dialogueLines?.length || 0) % 2 === 0 ? 'start' : 'end' },
                                    ],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'سطر' : 'Turn'}
                              </button>
                            </div>
                            {(selectedBlock.dialogueLines || []).map((ln, idx) => (
                              <div key={idx} className="p-2 rounded border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="flex gap-1">
                                  <input
                                    value={ln.speaker}
                                    onChange={(e) => updateBlock(selectedBlock.id, { dialogueLines: (selectedBlock.dialogueLines || []).map((x, i) => (i === idx ? { ...x, speaker: e.target.value } : x)) })}
                                    placeholder={isAr ? 'المتحدث' : 'Speaker'}
                                    className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                                  />
                                  <select
                                    value={ln.side || 'start'}
                                    onChange={(e) => updateBlock(selectedBlock.id, { dialogueLines: (selectedBlock.dialogueLines || []).map((x, i) => (i === idx ? { ...x, side: e.target.value as 'start' | 'end' } : x)) })}
                                    className="px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                  >
                                    <option value="start">{isAr ? 'يمين/بداية' : 'Start'}</option>
                                    <option value="end">{isAr ? 'يسار/مقابل' : 'End'}</option>
                                  </select>
                                  <button type="button" onClick={() => updateBlock(selectedBlock.id, { dialogueLines: (selectedBlock.dialogueLines || []).filter((_, i) => i !== idx) })} className="p-1 text-red-500 ms-auto">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <input
                                  value={ln.text}
                                  onChange={(e) => updateBlock(selectedBlock.id, { dialogueLines: (selectedBlock.dialogueLines || []).map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) })}
                                  placeholder={isAr ? 'نص الحوار' : 'Dialogue text'}
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <input
                                  value={ln.translation || ''}
                                  onChange={(e) => updateBlock(selectedBlock.id, { dialogueLines: (selectedBlock.dialogueLines || []).map((x, i) => (i === idx ? { ...x, translation: e.target.value } : x)) })}
                                  placeholder={isAr ? 'الترجمة أو المعنى (اختياري)' : 'Translation'}
                                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'timeline_flow' && (
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold">
                              <span>{isAr ? 'أحداث الخط الزمني:' : 'Timeline Events:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    timelineEvents: [...(selectedBlock.timelineEvents || []), { date: '', title: '', detail: '' }],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'حدث' : 'Event'}
                              </button>
                            </div>
                            {(selectedBlock.timelineEvents || []).map((ev, idx) => (
                              <div key={idx} className="p-2 rounded border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="flex gap-1">
                                  <input value={ev.date} onChange={(e) => updateBlock(selectedBlock.id, { timelineEvents: (selectedBlock.timelineEvents || []).map((x, i) => (i === idx ? { ...x, date: e.target.value } : x)) })} placeholder={isAr ? 'السنة / التاريخ' : 'Date'} className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold" />
                                  <input value={ev.title} onChange={(e) => updateBlock(selectedBlock.id, { timelineEvents: (selectedBlock.timelineEvents || []).map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) })} placeholder={isAr ? 'عنوان الحدث' : 'Title'} className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                                  <button type="button" onClick={() => updateBlock(selectedBlock.id, { timelineEvents: (selectedBlock.timelineEvents || []).filter((_, i) => i !== idx) })} className="p-1 text-red-500">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <input value={ev.detail || ''} onChange={(e) => updateBlock(selectedBlock.id, { timelineEvents: (selectedBlock.timelineEvents || []).map((x, i) => (i === idx ? { ...x, detail: e.target.value } : x)) })} placeholder={isAr ? 'الشرح المختصر' : 'Detail'} className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'math_steps' && (
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold">
                              <span>{isAr ? 'خطوات الحل (معادلة | تعليل):' : 'Math Steps (Expr | Reason):'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    mathStepRows: [...(selectedBlock.mathStepRows || []), { expr: '', reason: '' }],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'خطوة' : 'Step'}
                              </button>
                            </div>
                            {(selectedBlock.mathStepRows || []).map((st, idx) => (
                              <div key={idx} className="flex gap-1 items-center">
                                <input dir="ltr" value={st.expr} onChange={(e) => updateBlock(selectedBlock.id, { mathStepRows: (selectedBlock.mathStepRows || []).map((x, i) => (i === idx ? { ...x, expr: e.target.value } : x)) })} placeholder="KaTeX e.g. 2x = 6" className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                                <input value={st.reason} onChange={(e) => updateBlock(selectedBlock.id, { mathStepRows: (selectedBlock.mathStepRows || []).map((x, i) => (i === idx ? { ...x, reason: e.target.value } : x)) })} placeholder={isAr ? 'التعليل' : 'Reason'} className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                                <button type="button" onClick={() => updateBlock(selectedBlock.id, { mathStepRows: (selectedBlock.mathStepRows || []).filter((_, i) => i !== idx) })} className="p-1 text-red-500">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'handwriting_trace' && (
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold">
                              <span>{isAr ? 'سطور التدريب وتتبع الخط:' : 'Tracing Items:'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(selectedBlock.id, {
                                    traceItems: [...(selectedBlock.traceItems || []), { text: '', phonetic: '', repeats: 4 }],
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-blue-700 text-white"
                              >
                                + {isAr ? 'كلمة' : 'Item'}
                              </button>
                            </div>
                            {(selectedBlock.traceItems || []).map((tr, idx) => (
                              <div key={idx} className="flex gap-1 items-center">
                                <input value={tr.text} onChange={(e) => updateBlock(selectedBlock.id, { traceItems: (selectedBlock.traceItems || []).map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) })} placeholder={isAr ? 'الحرف / الكلمة' : 'Text'} className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold" />
                                <input value={tr.phonetic || ''} onChange={(e) => updateBlock(selectedBlock.id, { traceItems: (selectedBlock.traceItems || []).map((x, i) => (i === idx ? { ...x, phonetic: e.target.value } : x)) })} placeholder={isAr ? 'نطق / معنى' : 'Hint'} className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                                <input type="number" min={1} max={10} value={tr.repeats || 4} onChange={(e) => updateBlock(selectedBlock.id, { traceItems: (selectedBlock.traceItems || []).map((x, i) => (i === idx ? { ...x, repeats: Number(e.target.value) || 4 } : x)) })} className="w-12 px-1 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
                                <button type="button" onClick={() => updateBlock(selectedBlock.id, { traceItems: (selectedBlock.traceItems || []).filter((_, i) => i !== idx) })} className="p-1 text-red-500">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type === 'qr_media_card' && (
                          <div className="space-y-2 text-xs">
                            <select
                              value={selectedBlock.qrKind || 'video'}
                              onChange={(e) => updateBlock(selectedBlock.id, { qrKind: e.target.value as 'video' | 'audio' | 'worksheet' | 'link' })}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option value="video">{isAr ? 'شرح فيديو' : 'Video Lesson'}</option>
                              <option value="audio">{isAr ? 'مقطع صوتي / استماع' : 'Audio Track'}</option>
                              <option value="worksheet">{isAr ? 'ورقة عمل / نموذج حل' : 'Worksheet / Solution'}</option>
                              <option value="link">{isAr ? 'رابط أو ملف إضافي' : 'External Link'}</option>
                            </select>
                            <input
                              dir="ltr"
                              value={selectedBlock.qrUrl || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { qrUrl: e.target.value })}
                              placeholder="https://..."
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                            <input
                              value={selectedBlock.qrLabel || ''}
                              onChange={(e) => updateBlock(selectedBlock.id, { qrLabel: e.target.value })}
                              placeholder={isAr ? 'وصف للطلاب أسفل الرمز' : 'Student label under QR'}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                        )}

                        {selectedBlock.type === 'labeled_diagram' && (
                          <div className="space-y-2 text-xs">
                            <input
                              ref={blockImgUploadRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => handleBlockImageUpload(e, selectedBlock.id)}
                            />
                            <div className="flex items-center justify-between">
                              <span className="font-bold">{isAr ? 'صورة الرسم التوضيحي ومواضع الأرقام:' : 'Diagram & Callout Pins:'}</span>
                              <button type="button" onClick={() => blockImgUploadRef.current?.click()} className="px-2 py-1 rounded bg-blue-700 text-white font-bold inline-flex items-center gap-1">
                                <ImagePlus className="w-3.5 h-3.5" />
                                <span>{isAr ? 'رفع صورة' : 'Upload'}</span>
                              </button>
                            </div>
                            {selectedBlock.imageUrl && (
                              <div className="space-y-1">
                                <div className="text-[11px] text-slate-500">{isAr ? 'انقر فوق أي موضع بالصورة لإضافة رقم إرشادي تلقائياً:' : 'Click anywhere on the image to place a numbered pin:'}</div>
                                <div
                                  className="relative rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 cursor-crosshair select-none"
                                  onClick={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                                    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                                    const nextPins = [
                                      ...(selectedBlock.pins || []),
                                      { num: (selectedBlock.pins?.length || 0) + 1, xPct, yPct, label: '', detail: '' },
                                    ];
                                    updateBlock(selectedBlock.id, { pins: nextPins });
                                  }}
                                >
                                  <img src={selectedBlock.imageUrl} alt="" className="w-full h-auto block" />
                                  {(selectedBlock.pins || []).map((pin, pIdx) => (
                                    <span
                                      key={pIdx}
                                      style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                                      className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-blue-700 text-white text-[10px] font-extrabold flex items-center justify-center border border-white shadow"
                                    >
                                      {pin.num}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                            {(selectedBlock.pins || []).map((pin, pIdx) => (
                              <div key={pIdx} className="flex items-center gap-1">
                                <span className="w-5 h-5 rounded-full bg-blue-700 text-white text-[10px] font-bold flex items-center justify-center shrink-0">{pin.num}</span>
                                <input value={pin.label} onChange={(e) => updateBlock(selectedBlock.id, { pins: (selectedBlock.pins || []).map((x, i) => (i === pIdx ? { ...x, label: e.target.value } : x)) })} placeholder={isAr ? 'اسم الجزء' : 'Label'} className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                                <input value={pin.detail || ''} onChange={(e) => updateBlock(selectedBlock.id, { pins: (selectedBlock.pins || []).map((x, i) => (i === pIdx ? { ...x, detail: e.target.value } : x)) })} placeholder={isAr ? 'وظيفة مختصرة' : 'Note'} className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, {
                                      pins: (selectedBlock.pins || [])
                                        .filter((_, i) => i !== pIdx)
                                        .map((x, i) => ({ ...x, num: i + 1 })),
                                    })
                                  }
                                  className="p-1 text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedBlock.type !== 'heading' &&
                          selectedBlock.type !== 'comparison_table' &&
                          selectedBlock.type !== 'vocabulary_table' &&
                          selectedBlock.type !== 'bilingual_glossary' &&
                          selectedBlock.type !== 'flashcard_grid' &&
                          selectedBlock.type !== 'checklist_goals' &&
                          selectedBlock.type !== 'formula_sheet' &&
                          selectedBlock.type !== 'mind_steps' &&
                          selectedBlock.type !== 'student_notes' &&
                          selectedBlock.type !== 'full_page_image' &&
                          selectedBlock.type !== 'solved_qa_pair' &&
                          selectedBlock.type !== 'poetry_verses' &&
                          selectedBlock.type !== 'dialogue_bubbles' &&
                          selectedBlock.type !== 'timeline_flow' &&
                          selectedBlock.type !== 'math_steps' &&
                          selectedBlock.type !== 'handwriting_trace' &&
                          selectedBlock.type !== 'qr_media_card' &&
                          selectedBlock.type !== 'labeled_diagram' &&
                          selectedBlock.type !== 'page_break' && (
                            <RichTextEditor
                              value={selectedBlock.bodyHtml || ''}
                              onChange={(html) => updateBlock(selectedBlock.id, { bodyHtml: html })}
                              dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                              minHeightClass="min-h-[200px]"
                            />
                          )}

                        {(selectedBlock.type === 'worked_example' || selectedBlock.type === 'question_item' || selectedBlock.type === 'quick_exercise') && (
                          <div className="space-y-1">
                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              {isAr ? 'الإجابة النموذجية / الحل:' : 'Model Answer / Solution:'}
                            </span>
                            <RichTextEditor
                              value={selectedBlock.solutionHtml || ''}
                              onChange={(html) => updateBlock(selectedBlock.id, { solutionHtml: html })}
                              dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                              minHeightClass="min-h-[120px]"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <label className="space-y-1">
                            <span className="text-slate-500">{isAr ? 'أسطر / مساحة الحل' : 'Writing Lines'}</span>
                            <input
                              type="number"
                              min={0}
                              max={24}
                              value={selectedBlock.writingLines || 0}
                              onChange={(e) =>
                                updateBlock(selectedBlock.id, {
                                  writingLines: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                                })
                              }
                              className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-slate-500">{isAr ? 'لون الصندوق' : 'Box Accent'}</span>
                            <input
                              type="color"
                              value={selectedBlock.accentColor || activeBooklet.config.primaryColor}
                              onChange={(e) => updateBlock(selectedBlock.id, { accentColor: e.target.value })}
                              className="w-full h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                            />
                          </label>
                        </div>

                        {(selectedBlock.type === 'question_item' ||
                          selectedBlock.type === 'quick_exercise' ||
                          selectedBlock.type === 'worked_example' ||
                          selectedBlock.type === 'student_notes') && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <label className="space-y-1">
                              <span className="text-slate-500">{isAr ? 'نمط مساحة الإجابة' : 'Answer Space Style'}</span>
                              <select
                                value={selectedBlock.answerSpaceStyle || 'lined'}
                                onChange={(e) =>
                                  updateBlock(selectedBlock.id, {
                                    answerSpaceStyle: e.target.value as BookletAnswerSpaceStyle,
                                  })
                                }
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              >
                                {BOOKLET_ANSWER_SPACE_STYLES.map((st) => (
                                  <option key={st.id} value={st.id}>
                                    {isAr ? st.labelAr : st.labelEn}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="space-y-1">
                              <span className="text-slate-500">{isAr ? 'ارتفاع صندوق الرسم (مم)' : 'Drawing Box (mm)'}</span>
                              <input
                                type="number"
                                min={0}
                                max={120}
                                step={5}
                                value={selectedBlock.drawingBoxHeightMm || 0}
                                onChange={(e) =>
                                  updateBlock(selectedBlock.id, {
                                    drawingBoxHeightMm: Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                                  })
                                }
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                              />
                            </label>
                          </div>
                        )}

                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedBlock.startNewPageBefore)}
                            onChange={(e) => updateBlock(selectedBlock.id, { startNewPageBefore: e.target.checked })}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{isAr ? 'بدء صفحة جديدة قبل هذا العنصر' : 'Force page break before block'}</span>
                        </label>
                      </div>
                    )}
                </div>
              </>
            ) : null}
          </section>
        </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* FULL-PAGE TAB 2: COVERS, THEMES, FRAMES & BOXES STUDIO               */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {workspaceTab === 'design' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          {/* Persistent Live Sample Preview Strip — See Cover, Frame, Heading, Box, Question & Folio Live Without Leaving Design! */}
          <div className="rounded-2xl bg-gradient-to-l from-blue-50/80 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border border-blue-200/70 dark:border-blue-900/50 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-3 flex items-center gap-3">
              <div className="h-36 w-28 shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-white">
                <BookletCoverVisual
                  template={BOOKLET_COVER_TEMPLATES.find((c) => c.id === activeBooklet.config.cover.templateId) || BOOKLET_COVER_TEMPLATES[0]}
                  cover={activeBooklet.config.cover}
                  primaryOverride={activeBooklet.config.primaryColor}
                  secondaryOverride={activeBooklet.config.secondaryColor}
                  accentOverride={activeBooklet.config.accentColor}
                  dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                  thumbnail
                />
              </div>
              <div className="min-w-0 space-y-1 text-xs">
                <div className="font-extrabold text-blue-700 dark:text-blue-400">
                  {pickDialect(dialect, 'معاينة حية فورية', 'عينة حية قدامك', 'Live Sample Preview')}
                </div>
                <div className="font-bold text-slate-900 dark:text-white truncate">{activeBooklet.title}</div>
                <div className="text-[11px] text-slate-500">
                  {pickDialect(
                    dialect,
                    'أي اختيار تضغطه بالأسفل يتحدّث أمامك هنا مباشرة.',
                    'أي شكل تختاره تحت بيتغير قدامك فوراً هنا.',
                    'Updates instantly as you pick any style below.'
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('content')}
                  className="mt-1 px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold"
                >
                  {pickDialect(dialect, 'العودة للكتابة', 'ارجع اكتب', 'Back to Writing')}
                </button>
              </div>
            </div>

            <div className="md:col-span-9 rounded-xl bg-white border border-slate-200 shadow-xs p-3 relative overflow-hidden">
              <div className="pointer-events-none opacity-85">
                <BookletFrameOverlay
                  frameId={activeBooklet.config.frameId}
                  primary={activeBooklet.config.primaryColor}
                  accent={activeBooklet.config.accentColor}
                  marginMm={6}
                />
              </div>
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center px-2 py-1">
                <div className="lg:col-span-5 space-y-2 pointer-events-none">
                  <BookletHeadingVisual
                    styleId={activeBooklet.config.headingStyleId || 'editorial_ribbon'}
                    title={activeBooklet.language === 'ar' ? 'الدرس الأول: عنوان توضيحي' : 'Lesson 1: Sample Heading'}
                    primary={activeBooklet.config.primaryColor}
                    accent={activeBooklet.config.accentColor}
                    fontSizePt={8.5}
                    dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                    indexLabel={activeBooklet.language === 'ar' ? '٠١' : '01'}
                  />
                  <div className="max-h-20 overflow-hidden">
                    <BookletBlockView
                      block={{
                        id: 'live_design_box_preview',
                        type: 'definition',
                        title: activeBooklet.language === 'ar' ? 'عنوان فقرة الشرح' : 'Paragraph Title',
                        badgeText: activeBooklet.language === 'ar' ? 'شرح' : 'Note',
                        bodyHtml: activeBooklet.language === 'ar' ? '<p>نموذج معاينة فورية لشكل صندوق الشرح داخل الملزمة.</p>' : '<p>Instant preview of your selected explanation box style.</p>',
                      }}
                      config={{ ...activeBooklet.config, fontSizePt: 7.5 }}
                    />
                  </div>
                </div>
                <div className="lg:col-span-5 max-h-28 overflow-hidden pointer-events-none">
                  <BookletBlockView
                    block={{
                      id: 'live_design_q_preview',
                      type: 'question_item',
                      title: activeBooklet.language === 'ar' ? 'سؤال تطبيقي' : 'Practice Question',
                      questionTypeLabel: activeBooklet.language === 'ar' ? 'اختر' : 'MCQ',
                      questionMarks: 2,
                      bodyHtml: activeBooklet.language === 'ar' ? '<p>عينة شكل السؤال والترقيم على الورقة:</p>' : '<p>Sample question card & numbering style:</p>',
                    }}
                    config={{ ...activeBooklet.config, fontSizePt: 7.5 }}
                    questionCounter={1}
                  />
                </div>
                <div className="lg:col-span-2 flex flex-col items-center justify-center gap-1 pointer-events-none">
                  <span className="text-[10px] font-bold text-slate-400">
                    {pickDialect(dialect, 'رقم الصفحة', 'رقم الصفحة', 'Folio')}
                  </span>
                  <BookletPageNumberBadge
                    badgeId={activeBooklet.config.pageNumberBadgeId || 'classic_plain'}
                    displayNumber={3}
                    totalContentPages={24}
                    pageLabel="3 / 24"
                    primary={activeBooklet.config.primaryColor}
                    accent={activeBooklet.config.accentColor}
                    numeralMode={activeBooklet.config.numeralMode}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setDesignSubTab('themes')}
              className={`py-2.5 rounded-lg ${designSubTab === 'themes' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {pickDialect(dialect, `الهويات الكاملة (${BOOKLET_THEMES.length})`, `الثيمات الكاملة (${BOOKLET_THEMES.length})`, `Themes (${BOOKLET_THEMES.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setDesignSubTab('covers')}
              className={`py-2.5 rounded-lg ${designSubTab === 'covers' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {pickDialect(dialect, `معرض الأغلفة (${BOOKLET_COVER_TEMPLATES.length})`, `الأغلفة (${BOOKLET_COVER_TEMPLATES.length})`, `Covers (${BOOKLET_COVER_TEMPLATES.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setDesignSubTab('boxes')}
              className={`py-2.5 rounded-lg ${designSubTab === 'boxes' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {pickDialect(dialect, 'الإطارات والصناديق والألوان', 'الإطارات والمربعات والألوان', 'Frames, Boxes & Colors')}
            </button>
            <button
              type="button"
              onClick={() => setDesignSubTab('cover_info')}
              className={`py-2.5 rounded-lg ${designSubTab === 'cover_info' ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {pickDialect(dialect, 'بيانات الغلاف الأمامي والخلفي', 'بيانات الغلاف وصورته', 'Cover Info & Uploads')}
            </button>
          </div>

          {designSubTab === 'themes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <select
                  value={themeCatFilter}
                  onChange={(e) => setThemeCatFilter(e.target.value as BookletSubjectCategory)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold"
                >
                  {BOOKLET_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.labelAr : c.labelEn}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-500 tabular-nums">
                  {isAr ? `عرض ${filteredThemes.length} هوية جاهزة` : `Showing ${filteredThemes.length} themes`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {filteredThemes.map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() =>
                            updateConfig({
                              themeId: th.id,
                              primaryColor: th.primaryColor,
                              secondaryColor: th.secondaryColor,
                              accentColor: th.accentColor,
                              tintBg: th.tintBg,
                              fontFamily: th.fontFamily,
                              frameId: th.frameId,
                              boxStyleId: th.boxStyleId,
                              questionBoxStyleId: th.questionBoxStyleId,
                              runningStyleId: th.runningStyleId,
                              tocStyleId: th.tocStyleId,
                              dividerStyleId: th.dividerStyleId,
                              cover: { ...activeBooklet.config.cover, templateId: th.defaultCoverId },
                            })
                          }
                          className={`p-2.5 rounded-xl border text-start flex items-center justify-between gap-2 ${
                            activeBooklet.config.themeId === th.id
                              ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                              : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{isAr ? th.nameAr : th.nameEn}</div>
                            <div className="text-xs text-slate-500">{isAr ? BOOKLET_STAGES.find((s) => s.id === th.stage)?.labelAr : th.stage}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="w-4 h-4 rounded-full border border-white/60" style={{ backgroundColor: th.primaryColor }} />
                            <span className="w-4 h-4 rounded-full border border-white/60" style={{ backgroundColor: th.accentColor }} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {designSubTab === 'covers' && (
                  <div className="space-y-3">
                    <select
                      value={coverCatFilter}
                      onChange={(e) => setCoverCatFilter(e.target.value as BookletSubjectCategory)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                    >
                      {BOOKLET_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isAr ? c.labelAr : c.labelEn}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                      {filteredCovers.map((cov) => (
                        <button
                          key={cov.id}
                          type="button"
                          onClick={() =>
                            updateConfig({
                              primaryColor: cov.primaryColor,
                              secondaryColor: cov.secondaryColor,
                              accentColor: cov.accentColor,
                              cover: { ...activeBooklet.config.cover, templateId: cov.id, customCoverImageUrl: undefined },
                            })
                          }
                          className={`rounded-lg border overflow-hidden text-start ${
                            activeBooklet.config.cover.templateId === cov.id
                              ? 'border-blue-600 ring-2 ring-blue-500/30'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="h-28 w-full">
                            <BookletCoverVisual
                              template={cov}
                              cover={{ templateId: cov.id, title: activeBooklet.title, subjectLabel: activeBooklet.subject, showBackCover: false }}
                              dir={isAr ? 'rtl' : 'ltr'}
                              thumbnail
                            />
                          </div>
                          <div className="p-1.5 text-xs font-semibold truncate">{isAr ? cov.nameAr : cov.nameEn}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {designSubTab === 'boxes' && (
                  <div className="space-y-6 text-xs">
                    {/* Colors, Font & Layout Basics */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <div className="grid grid-cols-3 gap-2">
                        <label className="space-y-1">
                          <span className="font-bold">{isAr ? 'الرئيسي' : 'Primary'}</span>
                          <input type="color" value={activeBooklet.config.primaryColor} onChange={(e) => updateConfig({ primaryColor: e.target.value })} className="w-full h-9 rounded-lg cursor-pointer border border-slate-300" />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold">{isAr ? 'الثانوي' : 'Secondary'}</span>
                          <input type="color" value={activeBooklet.config.secondaryColor} onChange={(e) => updateConfig({ secondaryColor: e.target.value })} className="w-full h-9 rounded-lg cursor-pointer border border-slate-300" />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold">{isAr ? 'المميّز' : 'Accent'}</span>
                          <input type="color" value={activeBooklet.config.accentColor} onChange={(e) => updateConfig({ accentColor: e.target.value })} className="w-full h-9 rounded-lg cursor-pointer border border-slate-300" />
                        </label>
                      </div>

                      <label className="block space-y-1">
                        <span className="font-bold">{isAr ? 'خط المذكرة' : 'Typography'}</span>
                        <select
                          value={activeBooklet.config.fontFamily}
                          onChange={(e) => updateConfig({ fontFamily: e.target.value as BookletDesignConfig['fontFamily'] })}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {BOOKLET_FONT_OPTIONS.map((f) => (
                            <option key={f.id} value={f.id}>{isAr ? f.labelAr : f.labelEn}</option>
                          ))}
                        </select>
                      </label>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="font-bold">{isAr ? 'حجم الخط (pt)' : 'Font (pt)'}</span>
                          <input type="number" min={8.5} max={15} step={0.5} value={activeBooklet.config.fontSizePt} onChange={(e) => updateConfig({ fontSizePt: Number(e.target.value) || 11 })} className="w-full px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold">{isAr ? 'أعمدة الشرح' : 'Columns'}</span>
                          <select value={activeBooklet.config.contentColumns} onChange={(e) => updateConfig({ contentColumns: Number(e.target.value) as 1 | 2 })} className="w-full px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                            <option value={1}>{isAr ? 'عمود واحد' : '1 Column'}</option>
                            <option value={2}>{isAr ? 'عمودان' : '2 Columns'}</option>
                          </select>
                        </label>
                      </div>
                    </div>

                    {/* ── VISUAL GALLERY 1: 32 Ornate Page Frames ── */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {isAr ? `معرض إطارات الصفحات المصوّر (${BOOKLET_PAGE_FRAMES.length} إطاراً هندسياً وزخرفياً)` : `Page Frames Visual Gallery (${BOOKLET_PAGE_FRAMES.length})`}
                        </h4>
                        <span className="text-[11px] text-slate-500">
                          {isAr ? 'اضغط على أي إطار لتطبيقه فوراً على كامل صفحات المذكرة' : 'Click any frame to apply live'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
                        {BOOKLET_PAGE_FRAMES.map((fr) => {
                          const active = activeBooklet.config.frameId === fr.id;
                          return (
                            <button
                              key={fr.id}
                              type="button"
                              onClick={() => updateConfig({ frameId: fr.id as BookletPageFrameId })}
                              className={`group rounded-xl border p-2 text-center transition-all flex flex-col items-center gap-1.5 ${
                                active
                                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 ring-2 ring-blue-500/40 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                              }`}
                            >
                              <div className="relative w-14 h-20 rounded bg-white shadow-inner border border-slate-200 overflow-hidden">
                                <div className="absolute inset-0 origin-top-left" style={{ width: '400%', height: '400%', transform: 'scale(0.25)' }}>
                                  <BookletFrameOverlay
                                    frameId={fr.id as BookletPageFrameId}
                                    primary={activeBooklet.config.primaryColor}
                                    accent={activeBooklet.config.accentColor}
                                    marginMm={10}
                                  />
                                  <div className="absolute inset-x-10 top-14 space-y-2.5 opacity-20">
                                    <div className="h-3 rounded bg-slate-700 w-3/4 mx-auto" />
                                    <div className="h-2 rounded bg-slate-500 w-full" />
                                    <div className="h-2 rounded bg-slate-500 w-5/6" />
                                    <div className="h-2 rounded bg-slate-500 w-full" />
                                  </div>
                                </div>
                              </div>
                              <span className={`text-[10px] font-bold leading-tight line-clamp-2 ${active ? 'text-blue-800 dark:text-blue-300' : 'text-slate-700 dark:text-slate-300'}`}>
                                {isAr ? fr.labelAr : fr.labelEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── VISUAL GALLERY 2: 10 Designer Heading Styles ── */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {isAr ? `معرض أنماط عناوين الفقرات والدروس (${BOOKLET_HEADING_STYLES.length} أشكال فاخرة)` : `Designer Heading Styles (${BOOKLET_HEADING_STYLES.length})`}
                        </h4>
                        <span className="text-[11px] text-slate-500">
                          {isAr ? 'يتطبّق تلقائياً على جميع عناوين الدروس والفقرات داخل الصفحات' : 'Applies to every section heading'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {BOOKLET_HEADING_STYLES.map((hs) => {
                          const active = (activeBooklet.config.headingStyleId || 'editorial_ribbon') === hs.id;
                          return (
                            <button
                              key={hs.id}
                              type="button"
                              onClick={() => updateConfig({ headingStyleId: hs.id as BookletHeadingStyleId })}
                              className={`p-3 rounded-xl border text-start transition-all space-y-1.5 ${
                                active
                                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/35 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                              }`}
                            >
                              <div className="bg-white rounded-lg p-2 border border-slate-100 overflow-hidden pointer-events-none">
                                <BookletHeadingVisual
                                  styleId={hs.id as BookletHeadingStyleId}
                                  title={isAr ? 'المفهوم الأساسي للدرس' : 'Key Lesson Concept'}
                                  primary={activeBooklet.config.primaryColor}
                                  accent={activeBooklet.config.accentColor}
                                  fontSizePt={9.5}
                                  dir={isAr ? 'rtl' : 'ltr'}
                                  indexLabel={isAr ? '٠١' : '01'}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className={active ? 'text-blue-800 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'}>
                                  {isAr ? hs.labelAr : hs.labelEn}
                                </span>
                                {active && <span className="text-[10px] text-blue-700 dark:text-blue-400">{isAr ? 'مُفعّل' : 'Active'}</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── VISUAL GALLERY 3: 20 Artistic Page Number Emblems ── */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {isAr ? `معرض شارات أرقام الصفحات الإبداعية (${BOOKLET_PAGE_NUMBER_BADGES.length} شارة زخرفية)` : `Artistic Page Number Badges (${BOOKLET_PAGE_NUMBER_BADGES.length})`}
                        </h4>
                        <span className="text-[11px] text-slate-500">
                          {isAr ? 'بدلاً من الدائرة التقليدية — تيجان وأوراق غار ومفتوح كتاب وورود أرابيسك' : 'Ornate non-generic folio emblems'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-5 gap-2.5">
                        {BOOKLET_PAGE_NUMBER_BADGES.map((bd) => {
                          const active = (activeBooklet.config.pageNumberBadgeId || 'classic_plain') === bd.id;
                          return (
                            <button
                              key={bd.id}
                              type="button"
                              onClick={() => updateConfig({ pageNumberBadgeId: bd.id as BookletPageNumberBadgeId })}
                              className={`p-2.5 rounded-xl border flex flex-col items-center justify-between gap-2 min-h-[96px] transition-all ${
                                active
                                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 ring-2 ring-blue-500/40 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                              }`}
                            >
                              <div className="flex-1 w-full rounded-lg bg-white border border-slate-100 flex items-center justify-center p-2 pointer-events-none">
                                <BookletPageNumberBadge
                                  badgeId={bd.id as BookletPageNumberBadgeId}
                                  displayNumber={7}
                                  totalContentPages={24}
                                  pageLabel={isAr ? '٧ / ٢٤' : '7 / 24'}
                                  primary={activeBooklet.config.primaryColor}
                                  accent={activeBooklet.config.accentColor}
                                  numeralMode={activeBooklet.config.numeralMode}
                                />
                              </div>
                              <span className={`text-[10px] font-bold text-center leading-tight ${active ? 'text-blue-800 dark:text-blue-300' : 'text-slate-700 dark:text-slate-300'}`}>
                                {isAr ? bd.labelAr : bd.labelEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── VISUAL GALLERY 4: 12 Explanation Box Styles (Live BookletBlockView!) ── */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {isAr ? `معرض صناديق الشرح والمفاهيم (${BOOKLET_BOX_STYLES.length} نمطاً)` : `Explanation Box Gallery (${BOOKLET_BOX_STYLES.length})`}
                        </h4>
                        <span className="text-[11px] text-slate-500">
                          {isAr ? 'معاينة حقيقية مطابقة لما يظهر داخل الصفحة والطباعة' : 'Live print-accurate box previews'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {BOOKLET_BOX_STYLES.map((bs) => {
                          const active = activeBooklet.config.boxStyleId === bs.id;
                          return (
                            <button
                              key={bs.id}
                              type="button"
                              onClick={() => updateConfig({ boxStyleId: bs.id as BookletBoxStyleId })}
                              className={`p-2.5 rounded-xl border text-start transition-all space-y-2 ${
                                active
                                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/35 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                              }`}
                            >
                              <div className="rounded-lg bg-white p-2 border border-slate-100 overflow-hidden pointer-events-none max-h-[118px]">
                                <BookletBlockView
                                  block={{
                                    id: `preview_box_${bs.id}`,
                                    type: 'definition',
                                    title: isAr ? 'قاعدة مهمة' : 'Key Principle',
                                    badgeText: isAr ? 'شرح' : 'Note',
                                    bodyHtml: isAr
                                      ? '<p>نص توضيحي مختصر يبيّن شكل المربع وألوانه.</p>'
                                      : '<p>Short sample preview showing box framing.</p>',
                                    boxStyleOverride: bs.id as BookletBoxStyleId,
                                  }}
                                  config={{ ...activeBooklet.config, fontSizePt: 8.5, boxStyleId: bs.id as BookletBoxStyleId }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className={active ? 'text-blue-800 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'}>
                                  {isAr ? bs.labelAr : bs.labelEn}
                                </span>
                                {active && <span className="text-[10px] text-blue-700 dark:text-blue-400">{isAr ? 'مُفعّل' : 'Active'}</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ── VISUAL GALLERY 5: 24 Question Box Styles (Live BookletBlockView!) ── */}
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {isAr ? `معرض مربعات الأسئلة وأرقامها المبتكرة (${BOOKLET_QUESTION_BOX_STYLES.length} شكلاً)` : `Question Box Styles Gallery (${BOOKLET_QUESTION_BOX_STYLES.length})`}
                        </h4>
                        <span className="text-[11px] text-slate-500">
                          {isAr ? 'أشكال جذابة ومميزة لترقيم الأسئلة بدلاً من الشكل التقليدي' : 'Distinctive question cards & badges'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {BOOKLET_QUESTION_BOX_STYLES.map((qs) => {
                          const active = activeBooklet.config.questionBoxStyleId === qs.id;
                          return (
                            <button
                              key={qs.id}
                              type="button"
                              onClick={() => updateConfig({ questionBoxStyleId: qs.id as BookletQuestionBoxStyleId })}
                              className={`p-2.5 rounded-xl border text-start transition-all space-y-2 ${
                                active
                                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/35 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                              }`}
                            >
                              <div className="rounded-lg bg-white p-2 border border-slate-100 overflow-hidden pointer-events-none max-h-[126px]">
                                <BookletBlockView
                                  block={{
                                    id: `preview_q_${qs.id}`,
                                    type: 'question_item',
                                    title: isAr ? 'تدريب سريع' : 'Quick Drill',
                                    questionMarks: 2,
                                    questionTypeLabel: isAr ? 'اختر' : 'MCQ',
                                    bodyHtml: isAr ? '<p>ما قيمة شدة التيار المار في الدائرة؟</p>' : '<p>Find the current flowing in the circuit.</p>',
                                    questionOptions: [
                                      { id: 'po1', textHtml: '2 A', isCorrect: true },
                                      { id: 'po2', textHtml: '4 A', isCorrect: false },
                                    ],
                                    questionBoxOverride: qs.id as BookletQuestionBoxStyleId,
                                  }}
                                  questionCounter={3}
                                  config={{ ...activeBooklet.config, fontSizePt: 8.5, questionBoxStyleId: qs.id as BookletQuestionBoxStyleId }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className={active ? 'text-blue-800 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'}>
                                  {isAr ? qs.labelAr : qs.labelEn}
                                </span>
                                {active && <span className="text-[10px] text-blue-700 dark:text-blue-400">{isAr ? 'مُفعّل' : 'Active'}</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Running Styles, TOC, Dividers & Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">

                    <label className="block space-y-1">
                      <span className="font-bold">
                        {isAr ? `شكل الترويسة والتذييل (${BOOKLET_RUNNING_STYLES.length})` : `Header/Footer (${BOOKLET_RUNNING_STYLES.length})`}
                      </span>
                      <select value={activeBooklet.config.runningStyleId} onChange={(e) => updateConfig({ runningStyleId: e.target.value as BookletDesignConfig['runningStyleId'] })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {BOOKLET_RUNNING_STYLES.map((x) => <option key={x.id} value={x.id}>{isAr ? x.labelAr : x.labelEn}</option>)}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="font-bold">
                        {isAr ? `تصميم الفهرس التلقائي (${BOOKLET_TOC_STYLES.length})` : `Table of Contents (${BOOKLET_TOC_STYLES.length})`}
                      </span>
                      <select value={activeBooklet.config.tocStyleId} onChange={(e) => updateConfig({ tocStyleId: e.target.value as BookletDesignConfig['tocStyleId'] })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {BOOKLET_TOC_STYLES.map((x) => <option key={x.id} value={x.id}>{isAr ? x.labelAr : x.labelEn}</option>)}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="font-bold">
                        {isAr ? `فاصل الوحدات والفصول (${BOOKLET_DIVIDER_STYLES.length})` : `Chapter Divider (${BOOKLET_DIVIDER_STYLES.length})`}
                      </span>
                      <select value={activeBooklet.config.dividerStyleId} onChange={(e) => updateConfig({ dividerStyleId: e.target.value as BookletDesignConfig['dividerStyleId'] })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                        {BOOKLET_DIVIDER_STYLES.map((x) => <option key={x.id} value={x.id}>{isAr ? x.labelAr : x.labelEn}</option>)}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="font-bold">{isAr ? 'نوع التجليد وهامش السلك' : 'Binding & Gutter Margin'}</span>
                      <select
                        value={activeBooklet.config.bindingMode}
                        onChange={(e) => {
                          const opt = BOOKLET_BINDING_OPTIONS.find((o) => o.id === e.target.value)!;
                          updateConfig({ bindingMode: opt.id, gutterExtraMm: opt.gutterMm, alternatingMargins: opt.alternating });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {BOOKLET_BINDING_OPTIONS.map((o) => <option key={o.id} value={o.id}>{isAr ? o.labelAr : o.labelEn}</option>)}
                      </select>
                    </label>

                    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="font-bold text-slate-700 dark:text-slate-200">
                        {isAr ? 'خلفية ورق الصفحات (صورة شفافة)' : 'Page Texture / Watermark Image'}
                      </div>
                      <input
                        ref={pageTextureUploadRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleCoverOrLogoUpload(e, 'page_texture')}
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => pageTextureUploadRef.current?.click()}
                          className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isAr ? 'رفع خلفية للورق' : 'Upload Texture'}</span>
                        </button>
                        {activeBooklet.config.pageTextureUrl && (
                          <button
                            type="button"
                            onClick={() => updateConfig({ pageTextureUrl: undefined })}
                            className="px-2 py-1.5 rounded border border-red-300 text-red-600 font-bold"
                          >
                            {isAr ? 'إزالة' : 'Clear'}
                          </button>
                        )}
                      </div>
                      {activeBooklet.config.pageTextureUrl && (
                        <label className="block space-y-1">
                          <span className="text-slate-500">
                            {isAr ? `الشفافية: ${Math.round((activeBooklet.config.pageTextureOpacity ?? 0.08) * 100)}%` : `Opacity: ${Math.round((activeBooklet.config.pageTextureOpacity ?? 0.08) * 100)}%`}
                          </span>
                          <input
                            type="range"
                            min={0.02}
                            max={0.35}
                            step={0.01}
                            value={activeBooklet.config.pageTextureOpacity ?? 0.08}
                            onChange={(e) => updateConfig({ pageTextureOpacity: Number(e.target.value) })}
                            className="w-full accent-blue-700"
                          />
                        </label>
                      )}
                    </div>

                    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="font-bold text-slate-700 dark:text-slate-200">
                        {isAr ? 'بيانات الترويسة والتذييل (المعلم والتواصل)' : 'Running Header & Footer Info'}
                      </div>
                      <input
                        type="text"
                        value={activeBooklet.config.headerTeacherName || ''}
                        onChange={(e) => updateConfig({ headerTeacherName: e.target.value })}
                        placeholder={isAr ? 'اسم الأستاذ / الدكتورة في الترويسة' : 'Teacher Name in Header'}
                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={activeBooklet.config.headerTeacherPhone || ''}
                        onChange={(e) => updateConfig({ headerTeacherPhone: e.target.value })}
                        placeholder={isAr ? 'رقم الهاتف أو الواتساب' : 'Phone / WhatsApp'}
                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={activeBooklet.config.headerSocialHandle || ''}
                        onChange={(e) => updateConfig({ headerSocialHandle: e.target.value })}
                        placeholder={isAr ? 'معرّف المنصة أو القناة (@channel)' : 'Channel / Social Handle'}
                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeBooklet.config.showHeaderSubjectBadge !== false}
                          onChange={(e) => updateConfig({ showHeaderSubjectBadge: e.target.checked })}
                          className="w-4 h-4 accent-blue-700"
                        />
                        <span>{isAr ? 'إظهار شارة المادة الملونة بالترويسة' : 'Show Subject Badge in Header'}</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeBooklet.config.preventOrphanHeadings !== false}
                          onChange={(e) => updateConfig({ preventOrphanHeadings: e.target.checked })}
                          className="w-4 h-4 accent-blue-700"
                        />
                        <span>{isAr ? 'منع انفصال العنوان عن الفقرة التالية (ذكي)' : 'Prevent Orphan Headings'}</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span>{isAr ? 'تنسيق الرقم' : 'Page Label'}</span>
                        <select value={activeBooklet.config.pageNumberFormat} onChange={(e) => updateConfig({ pageNumberFormat: e.target.value as BookletDesignConfig['pageNumberFormat'] })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                          <option value="of_total">{isAr ? 'صفحة 1 من 10' : 'Page 1 of 10'}</option>
                          <option value="dash">— 1 —</option>
                          <option value="parens">(1)</option>
                          <option value="plain">1</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span>{isAr ? 'الأرقام' : 'Numerals'}</span>
                        <select value={activeBooklet.config.numeralMode} onChange={(e) => updateConfig({ numeralMode: e.target.value as BookletDesignConfig['numeralMode'] })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                          <option value="arabic_indic">٠١٢٣٤٥٦٧٨٩</option>
                          <option value="western">0123456789</option>
                        </select>
                      </label>
                    </div>
                    </div>
                  </div>
                )}

          {/* Sub-tab 4: Full-Page Cover Metadata + Live Cover Preview */}
          {designSubTab === 'cover_info' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-xs">
              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input ref={coverUploadRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleCoverOrLogoUpload(e, 'cover')} />
                  <input ref={backCoverUploadRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleCoverOrLogoUpload(e, 'back_cover')} />
                  <input ref={logoUploadRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleCoverOrLogoUpload(e, 'logo')} />
                  <button type="button" onClick={() => coverUploadRef.current?.click()} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رفع الغلاف الأمامي' : 'Front Cover'}</span>
                  </button>
                  <button type="button" onClick={() => backCoverUploadRef.current?.click()} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رفع الغلاف الخلفي' : 'Back Cover'}</span>
                  </button>
                  <button type="button" onClick={() => logoUploadRef.current?.click()} className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رفع شعار المعلم أو المؤسسة' : 'Upload Logo'}</span>
                  </button>
                  {(activeBooklet.config.cover.customCoverImageUrl || activeBooklet.config.cover.customBackCoverImageUrl) && (
                    <div className="col-span-2 flex gap-2">
                      {activeBooklet.config.cover.customCoverImageUrl && (
                        <button
                          type="button"
                          onClick={() => updateConfig({ cover: { ...activeBooklet.config.cover, customCoverImageUrl: undefined } })}
                          className="flex-1 py-1 rounded border border-red-300 text-red-600 font-bold"
                        >
                          {isAr ? 'مسح الغلاف الأمامي المخصص' : 'Clear Front'}
                        </button>
                      )}
                      {activeBooklet.config.cover.customBackCoverImageUrl && (
                        <button
                          type="button"
                          onClick={() => updateConfig({ cover: { ...activeBooklet.config.cover, customBackCoverImageUrl: undefined } })}
                          className="flex-1 py-1 rounded border border-red-300 text-red-600 font-bold"
                        >
                          {isAr ? 'مسح الغلاف الخلفي المخصص' : 'Clear Back'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {(
                  [
                    ['seriesLabel', isAr ? 'اسم السلسلة' : 'Series'],
                    ['institutionName', isAr ? 'المؤسسة / المركز / المدرسة' : 'Institution'],
                    ['title', isAr ? 'عنوان الغلاف الرئيسي' : 'Cover Title'],
                    ['subtitle', isAr ? 'العنوان الفرعي' : 'Subtitle'],
                    ['subjectLabel', isAr ? 'المادة' : 'Subject'],
                    ['gradeLabel', isAr ? 'الصف / الفرقة' : 'Grade'],
                    ['termLabel', isAr ? 'الفصل الدراسي' : 'Term'],
                    ['authorName', isAr ? 'اسم المعلم / المؤلف' : 'Author'],
                    ['contactLine', isAr ? 'بيانات التواصل / الهاتف' : 'Contact Line'],
                    ['editionLabel', isAr ? 'رقم الطبعة' : 'Edition'],
                    ['yearLabel', isAr ? 'العام الدراسي' : 'Year'],
                    ['seriesIndex', isAr ? 'رقم الجزء بالسلسلة' : 'Series Volume #'],
                    ['isbnOrCode', isAr ? 'رقم الطبعة / ISBN / الكود' : 'ISBN / Catalog Code'],
                    ['backPhone', isAr ? 'هاتف الغلاف الخلفي' : 'Back Cover Phone'],
                    ['backWebsite', isAr ? 'رابط الموقع / القناة' : 'Website / Channel'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block space-y-1">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">{label}</span>
                    <input
                      type="text"
                      value={String(activeBooklet.config.cover[key] || '')}
                      onChange={(e) =>
                        updateConfig({ cover: { ...activeBooklet.config.cover, [key]: e.target.value } })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                ))}

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">
                    {isAr ? 'نبذة عن المؤلف / السلسلة (تظهر على ظهر الغلاف)' : 'Author / Series Bio (Back Cover)'}
                  </span>
                  <textarea
                    rows={2}
                    value={activeBooklet.config.cover.authorBio || ''}
                    onChange={(e) => updateConfig({ cover: { ...activeBooklet.config.cover, authorBio: e.target.value } })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-5">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(activeBooklet.config.showCover)}
                      onChange={(e) => updateConfig({ showCover: e.target.checked })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'إظهار الغلاف الأمامي' : 'Show Front Cover'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(activeBooklet.config.cover.showBackCover)}
                      onChange={(e) => updateConfig({ cover: { ...activeBooklet.config.cover, showBackCover: e.target.checked } })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'إظهار الغلاف الخلفي ببيانات التحقق' : 'Show Back Cover with QR'}</span>
                  </label>
                </div>
                <div className="text-[11px] text-slate-500">
                  {isAr ? 'إعدادات وزن الورق والكعب والفهارس وعلامات القص متاحة الآن في تبويب «الضبط والإعدادات».' : 'Paper weight, spine width, auto indexes, and print crop marks are now in the Settings tab.'}
                </div>
              </div>

              <div className="lg:col-span-4 lg:sticky lg:top-4 space-y-2">
                <div className="text-xs font-bold text-slate-500 text-center">
                  {isAr ? 'معاينة حية للغلاف الأمامي' : 'Live Front Cover Preview'}
                </div>
                <div className="h-[440px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm">
                  <BookletCoverVisual
                    template={BOOKLET_COVER_TEMPLATES.find((c) => c.id === activeBooklet.config.cover.templateId) || BOOKLET_COVER_TEMPLATES[0]}
                    cover={activeBooklet.config.cover}
                    primaryOverride={activeBooklet.config.primaryColor}
                    secondaryOverride={activeBooklet.config.secondaryColor}
                    accentOverride={activeBooklet.config.accentColor}
                    dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                    thumbnail
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* FULL-PAGE TAB 3: PUBLISHING & PAGE SETTINGS                          */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {workspaceTab === 'settings' && (
        <div className="space-y-5 text-xs">
          {/* Live Cover & Page Spec Sample Strip inside Settings */}
          <div className="rounded-2xl bg-gradient-to-l from-blue-50/75 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border border-blue-200/70 dark:border-blue-900/50 p-4 flex flex-col md:flex-row items-center gap-4">
            <div className="h-32 w-24 shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-white">
              <BookletCoverVisual
                template={BOOKLET_COVER_TEMPLATES.find((c) => c.id === activeBooklet.config.cover.templateId) || BOOKLET_COVER_TEMPLATES[0]}
                cover={activeBooklet.config.cover}
                primaryOverride={activeBooklet.config.primaryColor}
                secondaryOverride={activeBooklet.config.secondaryColor}
                accentOverride={activeBooklet.config.accentColor}
                dir={activeBooklet.language === 'ar' ? 'rtl' : 'ltr'}
                thumbnail
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5 text-center md:text-start">
              <div className="font-extrabold text-sm text-slate-950 dark:text-white">
                {pickDialect(dialect, 'عينة سريعة لإعداداتك الحالية', 'شكل ملزمتك الحالي بإعداداتك', 'Live Sample of Current Setup')}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {activeBooklet.config.format.toUpperCase()} ·{' '}
                {pickDialect(dialect, `هامش ${activeBooklet.config.marginMm} مم`, `هامش ${activeBooklet.config.marginMm} مم`, `Margin ${activeBooklet.config.marginMm}mm`)} ·{' '}
                {pickDialect(dialect, `كعب ${currentSpineMm} مم`, `سمك الكعب ${currentSpineMm} مم`, `Spine ${currentSpineMm}mm`)} ·{' '}
                {paginatedFull.pages.length} {pickDialect(dialect, 'صفحة', 'صفحة', 'pages')}
              </div>
              <div className="text-[11px] text-slate-500">
                {pickDialect(
                  dialect,
                  'يمكنك معاينة وتغيير كل الأغلفة والإطارات والعناوين مباشرة من تبويب «الأغلفة والمظهر».',
                  'تقدر تشوف وتغير كل الأغلفة والإطارات والعناوين من تبويب «الأغلفة والتصاميم».',
                  'Preview and switch covers, frames, and boxes live in Covers & Themes.'
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDesignSubTab('covers');
                  setWorkspaceTab('design');
                }}
                className="px-3.5 py-2 rounded-xl border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 font-bold"
              >
                {pickDialect(dialect, 'تصفح الأغلفة', 'عرض الأغلفة', 'Browse Covers')}
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceTab('preview')}
                className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold"
              >
                {pickDialect(dialect, 'معاينة كاملة', 'شوف الكتاب كامل', 'Full Preview')}
              </button>
            </div>
          </div>

          {/* Book Language, Direction (RTL / LTR) & Structural Unit Terminology */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A2558] dark:text-white">
                  {isAr ? 'لغة الكتاب واتجاهه ومسميات الوحدات' : 'Book Language, Direction & Unit Terminology'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isAr
                    ? 'اكتب بالعربية أو الإنجليزية أو الإيطالية أو الفرنسية أو أي لغة أخرى، وحدد مسمى الفصول أو الوحدات بحرية كاملة.'
                    : 'Author in any language and direction (RTL / LTR) with completely custom unit/chapter labels.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateBooklet((prev) => ({
                    ...prev,
                    chapters: prev.chapters.map((ch, idx) => ({
                      ...ch,
                      numberLabel: formatChapterNumberLabel(idx + 1, prev.config, ch.unitTermOverride),
                    })),
                  }));
                  notify(isAr ? 'تم تطبيق التسمية والترقيم على كل الوحدات' : 'Applied labels to all units', 'success');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#0B4CE6] hover:bg-[#083AB3] text-white font-bold"
              >
                {isAr ? 'تطبيق التسمية على جميع الوحدات' : 'Apply Labels to All Units'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'لغة محتوى المذكرة' : 'Content Language'}
                </span>
                <select
                  value={
                    BOOKLET_CONTENT_LANGUAGE_PRESETS.find(
                      (p) => p.nativeLabel === activeBooklet.config.contentLanguageLabel
                    )?.id || ''
                  }
                  onChange={(e) => {
                    const preset = BOOKLET_CONTENT_LANGUAGE_PRESETS.find((p) => p.id === e.target.value);
                    if (!preset) return;
                    updateConfig({
                      contentLanguageLabel: preset.nativeLabel,
                      contentDir: preset.dir,
                      unitTermLabel: preset.defaultUnitTerm,
                      unitNumberStyle: preset.defaultNumberStyle,
                      numeralMode: preset.numeralMode,
                      fontFamily: preset.recommendedFont,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  <option value="">{activeBooklet.config.contentLanguageLabel || (isAr ? 'اختر لغة جاهزة...' : 'Choose preset...')}</option>
                  {BOOKLET_CONTENT_LANGUAGE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'اتجاه الكتابة الأساسي' : 'Primary Writing Direction'}
                </span>
                <select
                  value={activeBooklet.config.contentDir || (activeBooklet.language === 'ar' ? 'rtl' : 'ltr')}
                  onChange={(e) => updateConfig({ contentDir: e.target.value as 'rtl' | 'ltr' })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  <option value="rtl">{isAr ? 'من اليمين لليسار (RTL)' : 'Right-to-Left (RTL)'}</option>
                  <option value="ltr">{isAr ? 'من اليسار لليمين (LTR)' : 'Left-to-Right (LTR)'}</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'مسمى الأقسام (اكتب أي مسمى)' : 'Unit / Section Term'}
                </span>
                <input
                  type="text"
                  list="settings-unit-term-list"
                  value={activeBooklet.config.unitTermLabel ?? (activeBooklet.config.contentDir === 'ltr' ? 'Unit' : 'الفصل')}
                  onChange={(e) => updateConfig({ unitTermLabel: e.target.value })}
                  placeholder={isAr ? 'الفصل / Unit / الباب / Unità...' : 'Unit / Chapter / Lesson...'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                />
                <datalist id="settings-unit-term-list">
                  {BOOKLET_UNIT_TERM_PRESETS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </datalist>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'نمط ترقيم الوحدات' : 'Unit Numbering Style'}
                </span>
                <select
                  value={activeBooklet.config.unitNumberStyle || 'western'}
                  onChange={(e) =>
                    updateConfig({
                      unitNumberStyle: e.target.value as BookletDesignConfig['unitNumberStyle'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  {BOOKLET_UNIT_NUMBER_STYLES.map((ns) => (
                    <option key={ns.id} value={ns.id}>{isAr ? ns.labelAr : ns.labelEn}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* Card 1: Format, Binding, Paper GSM & Live Spine Width */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
              {pickDialect(dialect, 'مقاس الورق والتجليد والكعب', 'مقاس الورق والتجليد والكعب', 'Paper Format, Binding & Spine')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'صيغة وحجم المذكرة' : 'Format'}</span>
                <select
                  value={activeBooklet.config.format}
                  onChange={(e) => {
                    const format = e.target.value as BookletFormat;
                    updateConfig({ format });
                    setPreviewZoom(format === 'slides_16_9' ? 0.62 : format === 'a5_pocket' ? 0.86 : 0.72);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                >
                  {Object.values(BOOKLET_FORMAT_SPECS).map((sp) => (
                    <option key={sp.id} value={sp.id}>{isAr ? sp.labelAr : sp.labelEn}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'نوع التجليد وهامش السلك' : 'Binding Mode'}</span>
                <select
                  value={activeBooklet.config.bindingMode}
                  onChange={(e) => {
                    const opt = BOOKLET_BINDING_OPTIONS.find((o) => o.id === e.target.value)!;
                    updateConfig({ bindingMode: opt.id, gutterExtraMm: opt.gutterMm, alternatingMargins: opt.alternating });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                >
                  {BOOKLET_BINDING_OPTIONS.map((o) => <option key={o.id} value={o.id}>{isAr ? o.labelAr : o.labelEn}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'وزن الورق (GSM)' : 'Paper GSM'}</span>
                <select
                  value={activeBooklet.config.cover.paperWeightGsm || 80}
                  onChange={(e) => updateConfig({ cover: { ...activeBooklet.config.cover, paperWeightGsm: Number(e.target.value) as 70 | 80 | 100 | 120 } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                >
                  <option value={70}>70g</option>
                  <option value={80}>80g</option>
                  <option value={100}>100g</option>
                  <option value={120}>120g</option>
                </select>
              </label>
              <div className="flex items-end">
                <div className="w-full px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/30 font-mono font-bold text-blue-800 dark:text-blue-300 tabular-nums text-center">
                  {isAr ? `سمك الكعب: ${currentSpineMm} مم` : `Spine Width: ${currentSpineMm} mm`}
                </div>
              </div>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'الهامش الأساسي (مم)' : 'Base Margin (mm)'}</span>
                <input
                  type="number"
                  min={8}
                  max={28}
                  value={activeBooklet.config.marginMm}
                  onChange={(e) => updateConfig({ marginMm: Math.max(8, Math.min(28, Number(e.target.value) || 14)) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'هامش التجليد الإضافي (مم)' : 'Extra Gutter (mm)'}</span>
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={activeBooklet.config.gutterExtraMm}
                  onChange={(e) => updateConfig({ gutterExtraMm: Math.max(0, Math.min(18, Number(e.target.value) || 0)) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={Boolean(activeBooklet.config.alternatingMargins)}
                onChange={(e) => updateConfig({ alternatingMargins: e.target.checked })}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'تبديل الهوامش تلقائياً للطباعة على الوجهين (Duplex)' : 'Alternating margins for double-sided print'}</span>
            </label>
          </div>

          {/* Card 2: Typography, Running Headers, Footers & Page Numbers */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
              {isAr ? 'الخطوط والترويسة والتذييل وترقيم الصفحات' : 'Typography, Headers & Numbering'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'الخط الرئيسي' : 'Font'}</span>
                <select value={activeBooklet.config.fontFamily} onChange={(e) => updateConfig({ fontFamily: e.target.value as BookletDesignConfig['fontFamily'] })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {BOOKLET_FONT_OPTIONS.map((f) => <option key={f.id} value={f.id}>{isAr ? f.labelAr : f.labelEn}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'أعمدة الشرح' : 'Columns'}</span>
                <select value={activeBooklet.config.contentColumns} onChange={(e) => updateConfig({ contentColumns: Number(e.target.value) as 1 | 2 })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value={1}>{isAr ? 'عمود واحد' : '1 Column'}</option>
                  <option value={2}>{isAr ? 'عمودان' : '2 Columns'}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'حجم الخط (pt)' : 'Font Size (pt)'}</span>
                <input type="number" min={8.5} max={15} step={0.5} value={activeBooklet.config.fontSizePt} onChange={(e) => updateConfig({ fontSizePt: Number(e.target.value) || 11 })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'تباعد الأسطر' : 'Line Height'}</span>
                <input type="number" min={1.25} max={2.0} step={0.05} value={activeBooklet.config.lineHeight} onChange={(e) => updateConfig({ lineHeight: Number(e.target.value) || 1.6 })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'تنسيق رقم الصفحة' : 'Number Format'}</span>
                <select value={activeBooklet.config.pageNumberFormat} onChange={(e) => updateConfig({ pageNumberFormat: e.target.value as BookletDesignConfig['pageNumberFormat'] })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="of_total">{isAr ? 'صفحة 1 من 10' : 'Page 1 of 10'}</option>
                  <option value="dash">— 1 —</option>
                  <option value="parens">(1)</option>
                  <option value="plain">1</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-600 dark:text-slate-300">{isAr ? 'نمط الأرقام' : 'Numerals'}</span>
                <select value={activeBooklet.config.numeralMode} onChange={(e) => updateConfig({ numeralMode: e.target.value as BookletDesignConfig['numeralMode'] })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="arabic_indic">٠١٢٣٤٥٦٧٨٩</option>
                  <option value="western">0123456789</option>
                </select>
              </label>
            </div>
          </div>

          {/* Card 3: Auto-Generated Indexes & Sections */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
              {isAr ? 'الفهارس التلقائية وعناصر الكتاب' : 'Auto Indexes & Book Sections'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  ['showCover', isAr ? 'إظهار الغلاف الأمامي' : 'Show Front Cover'],
                  ['showToc', isAr ? 'فهرس المحتويات التلقائي' : 'Auto Table of Contents'],
                  ['showListOfFigures', isAr ? 'فهرس الأشكال والرسوم' : 'List of Figures'],
                  ['showFormulaIndex', isAr ? 'فهرس القوانين والمعادلات' : 'Formula Index'],
                  ['showGlossaryIndex', isAr ? 'فهرس المصطلحات والمفردات' : 'Glossary Index'],
                  ['showAnswerAppendix', isAr ? 'ملحق الإجابات النموذجية' : 'Answer Appendix'],
                  ['showRunningHeader', isAr ? 'الترويسة المتكررة' : 'Running Header'],
                  ['showPageNumbers', isAr ? 'ترقيم الصفحات تلقائياً' : 'Auto Page Numbers'],
                  ['showSpineBadge', isAr ? 'قياس كعب الكتاب على الظهر' : 'Spine Badge on Back'],
                  ['preventOrphanHeadings', isAr ? 'حارس منع العناوين اليتيمة' : 'Orphan Heading Guard'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={key === 'preventOrphanHeadings' ? activeBooklet.config.preventOrphanHeadings !== false : Boolean(activeBooklet.config[key])}
                    onChange={(e) => updateConfig({ [key]: e.target.checked })}
                    className="w-4 h-4 accent-blue-700"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Card 4: Edition Mode & Pre-Press Print Controls */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
              {isAr ? 'وضع الطباعة وتجهيزات المطبعة' : 'Edition & Pre-Press Options'}
            </h2>
            <div className="inline-flex rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden font-bold w-full">
              <button
                type="button"
                onClick={() => updateConfig({ editionMode: 'student' })}
                className={`flex-1 py-2.5 ${(activeBooklet.config.editionMode || 'student') === 'student' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {isAr ? 'نسخة الطالب (أسطر حل)' : 'Student Edition'}
              </button>
              <button
                type="button"
                onClick={() => updateConfig({ editionMode: 'teacher' })}
                className={`flex-1 py-2.5 ${activeBooklet.config.editionMode === 'teacher' ? 'bg-emerald-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {isAr ? 'نسخة المعلم (الحلول ظاهرة)' : 'Teacher Edition'}
              </button>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={Boolean(activeBooklet.config.inkSaverMode)}
                onChange={(e) => updateConfig({ inkSaverMode: e.target.checked })}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>{isAr ? 'وضع توفير الحبر الاقتصادي (أبيض وأسود)' : 'Ink-Saver Monochrome Eco-Print'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={Boolean(activeBooklet.config.showCropMarks)}
                onChange={(e) => updateConfig({ showCropMarks: e.target.checked })}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار علامات القص للمطبعة (Crop Marks)' : 'Print Crop Marks'}</span>
            </label>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => setPreflightOpen(true)} className="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAr ? `فحص الجودة قبل الطباعة (${preflightIssues.length})` : `Preflight (${preflightIssues.length})`}</span>
              </button>
              <button type="button" onClick={() => setBrandModalOpen(true)} className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1.5">
                <History className="w-4 h-4" />
                <span>{isAr ? 'الهوية الموحدة ونقاط الحفظ' : 'Brand Kit & Snapshots'}</span>
              </button>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* FULL-PAGE TAB 4: ANTI-PIRACY PROTECTION & EXPORT CENTER              */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {workspaceTab === 'protection' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-xs">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
              {isAr ? 'إعدادات الحماية ومنع التسريب' : 'Anti-Piracy & Watermark Protection'}
            </h2>
            <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/30 space-y-1">
              <div className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                <Lock className="w-4 h-4" />
                <span>{isAr ? 'بصمة التحقق الرقمي' : 'Verification Fingerprint'}</span>
              </div>
              <div className="font-mono text-sm tabular-nums text-slate-800 dark:text-slate-100">
                {activeBooklet.config.protection.serialCode} · {verHash}
              </div>
            </div>

                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={activeBooklet.config.protection.watermarkEnabled}
                    onChange={(e) =>
                      updateConfig({ protection: { ...activeBooklet.config.protection, watermarkEnabled: e.target.checked } })
                    }
                    className="w-4 h-4 accent-blue-700"
                  />
                  <span>{isAr ? 'تفعيل العلامة المائية لمنع التسريب والتصوير' : 'Enable Anti-Piracy Watermark'}</span>
                </label>

                <label className="block space-y-1">
                  <span>{isAr ? 'نص العلامة المائية' : 'Watermark Text'}</span>
                  <input
                    type="text"
                    value={activeBooklet.config.protection.watermarkText}
                    onChange={(e) =>
                      updateConfig({ protection: { ...activeBooklet.config.protection, watermarkText: e.target.value } })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span>{isAr ? 'نمط التوزيع' : 'Pattern'}</span>
                    <select
                      value={activeBooklet.config.protection.watermarkStyle}
                      onChange={(e) =>
                        updateConfig({
                          protection: {
                            ...activeBooklet.config.protection,
                            watermarkStyle: e.target.value as BookletDesignConfig['protection']['watermarkStyle'],
                          },
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="diagonal">{isAr ? 'مائل وسط الصفحة' : 'Diagonal Center'}</option>
                      <option value="tiled">{isAr ? 'متكرر على كامل الورقة' : 'Tiled Full Page'}</option>
                      <option value="footer_stamp">{isAr ? 'ختم التذييل فقط' : 'Footer Stamp'}</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span>{isAr ? `الشفافية ${Math.round(activeBooklet.config.protection.watermarkOpacity * 100)}%` : `Opacity ${Math.round(activeBooklet.config.protection.watermarkOpacity * 100)}%`}</span>
                    <input
                      type="range"
                      min={0.04}
                      max={0.28}
                      step={0.02}
                      value={activeBooklet.config.protection.watermarkOpacity}
                      onChange={(e) =>
                        updateConfig({
                          protection: { ...activeBooklet.config.protection, watermarkOpacity: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-blue-700"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 cursor-pointer font-semibold pt-2 border-t border-slate-200 dark:border-slate-800">
                  <input
                    type="checkbox"
                    checked={activeBooklet.config.protection.batchStampEnabled}
                    onChange={(e) =>
                      updateConfig({ protection: { ...activeBooklet.config.protection, batchStampEnabled: e.target.checked } })
                    }
                    className="w-4 h-4 accent-blue-700"
                  />
                  <span>{isAr ? 'ختم نسخة باسم طالب / مركز محدد' : 'Stamp Version for Specific Student/Center'}</span>
                </label>
                {activeBooklet.config.protection.batchStampEnabled && (
                  <input
                    type="text"
                    value={activeBooklet.config.protection.batchRecipientLabel || ''}
                    onChange={(e) =>
                      updateConfig({ protection: { ...activeBooklet.config.protection, batchRecipientLabel: e.target.value } })
                    }
                    placeholder={isAr ? 'مثال: نسخة الطالب أحمد محمد — 010xxxxxxxx' : 'e.g., Licensed to John Doe'}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                )}

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeBooklet.config.protection.qrVerificationEnabled}
                    onChange={(e) =>
                      updateConfig({ protection: { ...activeBooklet.config.protection, qrVerificationEnabled: e.target.checked } })
                    }
                    className="w-4 h-4 accent-blue-700"
                  />
                  <span>{isAr ? 'تضمين رمز QR وبصمة التحقق في التذييل والظهر' : 'Embed QR Verification Code'}</span>
                </label>

                <label className="block space-y-1">
                  <span>{isAr ? 'حقوق الملكية أسفل كل صفحة' : 'Copyright Footer'}</span>
                  <input
                    type="text"
                    value={activeBooklet.config.protection.copyrightFooter}
                    onChange={(e) =>
                      updateConfig({ protection: { ...activeBooklet.config.protection, copyrightFooter: e.target.value } })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      protection: { ...activeBooklet.config.protection, serialCode: generateBookletSerial() },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'توليد رقم تسلسلي وبصمة جديدة' : 'Regenerate Serial & Hash'}</span>
                </button>

                {exportLogs.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="font-bold">{isAr ? 'سجل النسخ المصدّرة' : 'Export History'}</div>
                    {exportLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="p-2 rounded border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between">
                        <span className="font-mono">{log.verificationHash} · {log.fileType.toUpperCase()}</span>
                        <span className="text-slate-500 tabular-nums">{log.pageCount} {isAr ? 'ص' : 'pg'}</span>
                      </div>
                    ))}
                  </div>
                )}
          </div>

          {/* Right Column: Export Center Actions */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                {isAr ? 'مركز التصدير والطباعة الاحترافية' : 'Professional Export Center'}
              </h2>
              <button
                type="button"
                disabled={exportingPdf}
                onClick={handleExportPdf}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Printer className="w-4 h-4" />
                <span>
                  {exportingPdf && exportProgress
                    ? `PDF ${exportProgress.done}/${exportProgress.total}`
                    : (isAr ? `تصدير المذكرة كاملة PDF (${paginatedFull.pages.length} صفحة)` : `Export Full PDF (${paginatedFull.pages.length} pg)`)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBatchExportOpen(true)}
                className="w-full py-2.5 rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 font-bold inline-flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isAr ? 'تصدير دفعة مدموغة (حتى 20 مستلماً)' : 'Batch Watermarked Copies'}</span>
              </button>
              <button
                type="button"
                disabled={exportingDocx}
                onClick={handleExportDocx}
                className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <FileText className="w-4 h-4" />
                <span>{isAr ? 'تصدير ملف Word قابل للتعديل (.docx)' : 'Export Editable Word (.docx)'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <FileJson className="w-4 h-4" />
                <span>{isAr ? 'تحميل نسخة احتياطية JSON' : 'Download JSON Backup'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* FULL-PAGE TAB 5: FULL-WIDTH PRINT PREVIEW STAGE                      */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {workspaceTab === 'preview' && (
        <div className="rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewScope('full')}
                className={`px-2.5 py-1 rounded-md font-bold ${previewScope === 'full' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                {isAr ? `الكتاب الكامل (${paginatedFull.pages.length})` : `Full (${paginatedFull.pages.length})`}
              </button>
              <button
                type="button"
                onClick={() => setPreviewScope('chapter')}
                className={`px-2.5 py-1 rounded-md font-bold ${previewScope === 'chapter' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                {isAr ? 'الفصل الحالي (سريع)' : 'Current Chapter'}
              </button>
            </div>
            <div className="flex items-center gap-2 tabular-nums">
              <button type="button" onClick={() => setPreviewZoom((z) => Math.max(0.32, Number((z - 0.06).toFixed(2))))} className="p-1 rounded border border-slate-200 dark:border-slate-700">
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono font-bold w-11 text-center">{Math.round(previewZoom * 100)}%</span>
              <button type="button" onClick={() => setPreviewZoom((z) => Math.min(1.05, Number((z + 0.06).toFixed(2))))} className="p-1 rounded border border-slate-200 dark:border-slate-700">
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div ref={previewScrollRef} className="p-5 overflow-auto max-h-[76vh] flex justify-center">
            <div
              data-booklet-scale="true"
              style={{
                zoom: previewZoom,
              }}
            >
              <div className="space-y-6">
                {windowedPages.map((pg, idx) => (
                  <div key={pg.id} data-booklet-page-idx={paginatedFull.pages.indexOf(pg) >= 0 ? paginatedFull.pages.indexOf(pg) : idx}>
                    <BookletPageView booklet={activeBooklet} page={pg} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Stage 2 & 6: Horizontal Page Thumbnail Navigator + Windowed Large-Book Toggle */}
          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 space-y-1.5">
            {paginatedFull.pages.length > 35 && (
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                <span className="tabular-nums">
                  {isAr ? `مذكرة ضخمة (${paginatedFull.pages.length} صفحة)` : `Large booklet (${paginatedFull.pages.length} pages)`}
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                  <input type="checkbox" checked={windowedMode} onChange={(e) => setWindowedMode(e.target.checked)} className="accent-blue-700" />
                  <span>{isAr ? 'وضع العرض السريع (نافذة حول الصفحة المختارة)' : 'Fast Windowed Preview'}</span>
                </label>
              </div>
            )}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {paginatedFull.pages.map((pg, idx) => {
                const isSelected = idx === focusedPageIdx;
                const badge =
                  pg.kind === 'cover' ? (isAr ? 'غلاف' : 'Cov')
                  : pg.kind === 'back_cover' ? (isAr ? 'ظهر' : 'Back')
                  : pg.kind === 'toc' ? (isAr ? 'فهرس' : 'TOC')
                  : pg.kind === 'list_of_figures' ? (isAr ? 'أشكال' : 'Fig')
                  : pg.kind === 'formula_index' ? (isAr ? 'قوانين' : 'Eq')
                  : pg.kind === 'glossary_index' ? (isAr ? 'مصطلح' : 'Glo')
                  : pg.kind === 'answer_appendix' ? (isAr ? 'إجابة' : 'Key')
                  : pg.kind === 'chapter_divider' ? (isAr ? 'فاصل' : 'Div')
                  : String(pg.displayNumber || idx + 1);
                return (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => handleJumpToPage(idx)}
                    className={`shrink-0 w-12 h-14 rounded-lg border text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 tabular-nums transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                    }`}
                  >
                    <span className="font-mono">{badge}</span>
                    {pg.chapter?.numberLabel && (
                      <span className="text-[8px] truncate max-w-[40px] opacity-75">{pg.chapter.numberLabel}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Off-screen Full-Resolution Export Stage (guarantees full multi-page PDF export regardless of preview scope!) */}
      <div
        ref={fullExportRef}
        aria-hidden="true"
        className="fixed -left-[99999px] top-0 pointer-events-none"
      >
        {exportingPdf && (
          <BookletDocumentRenderer
            booklet={batchOverrideBooklet || activeBooklet}
            pages={batchOverrideBooklet ? paginateBooklet(batchOverrideBooklet).pages : paginatedFull.pages}
          />
        )}
      </div>

      {/* Import Question from Exam Folders & Question Banks Modal (One-Click Folder/Bank Export + Multi-Select!) */}
      {bankPickerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setBankPickerOpen(false)}>
          <div className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-slate-950 dark:text-white">
                  {isAr ? 'استيراد سريع من بنوك الأسئلة ومجلدات الامتحانات' : 'Fast Import from Question Banks & Exam Folders'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isAr ? 'استورد سؤالاً واحداً أو كامل المجلد/البنك بضغطة واحدة داخل الفصل الحالي.' : 'Import one question or an entire bank/folder in one click.'}
                </p>
              </div>
              <button type="button" onClick={() => setBankPickerOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-4 h-4" /></button>
            </div>

            {/* Source Switcher Tabs */}
            <div className="px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-xs font-bold">
                {(
                  [
                    ['all', isAr ? `كل الأسئلة (${questions.length})` : `All (${questions.length})`],
                    ['banks', isAr ? `بنوك الأسئلة (${banks.length})` : `Banks (${banks.length})`],
                    ['exams', isAr ? `مجلدات الامتحانات (${exams.length})` : `Exams (${exams.length})`],
                  ] as const
                ).map(([src, lbl]) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => {
                      setBankPickerSource(src);
                      setBankPickerScopeId('');
                    }}
                    className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                      bankPickerSource === src
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {bankPickerScopeId && (
                <button
                  type="button"
                  onClick={() => setBankPickerScopeId('')}
                  className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  {isAr ? 'العودة لكل المجلدات' : 'Back to folders'}
                </button>
              )}
            </div>

            {/* Bank / Exam Folder Quick Directory */}
            {bankPickerSource === 'banks' && !bankPickerScopeId ? (
              <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
                {banks.length === 0 ? (
                  <p className="col-span-full text-xs text-slate-500 text-center py-10">
                    {isAr ? 'لا توجد بنوك أسئلة مخصصة بعد — يمكنك استيراد أسئلتك من تبويب «كل الأسئلة».' : 'No custom question banks yet.'}
                  </p>
                ) : (
                  banks.map((bk) => {
                    const bQs = questions.filter((q) => q.bankId === bk.id);
                    return (
                      <div key={bk.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-slate-950 dark:text-white line-clamp-1">{bk.title}</div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {bk.subject || (isAr ? 'عام' : 'General')} · {bQs.length} {isAr ? 'سؤال' : 'questions'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={bQs.length === 0}
                            onClick={() => setBankPickerScopeId(bk.id)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                          >
                            {isAr ? 'استعراض' : 'Browse'}
                          </button>
                          <button
                            type="button"
                            disabled={bQs.length === 0}
                            onClick={() => insertQuestionsList(bQs, bk.title)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold disabled:opacity-40"
                          >
                            {isAr ? 'استيراد الكل' : 'Import All'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : bankPickerSource === 'exams' && !bankPickerScopeId ? (
              <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-1">
                {exams.length === 0 ? (
                  <p className="col-span-full text-xs text-slate-500 text-center py-10">
                    {isAr ? 'لا توجد مجلدات امتحانات بعد.' : 'No exam folders yet.'}
                  </p>
                ) : (
                  exams.map((ex) => {
                    const eQs = questions.filter((q) => q.examId === ex.id);
                    return (
                      <div key={ex.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-slate-950 dark:text-white line-clamp-1">{ex.title}</div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {ex.subject || (isAr ? 'عام' : 'General')} · {eQs.length} {isAr ? 'سؤال' : 'questions'} · {ex.totalMarks} {isAr ? 'درجة' : 'pts'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={eQs.length === 0}
                            onClick={() => setBankPickerScopeId(ex.id)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                          >
                            {isAr ? 'استعراض' : 'Browse'}
                          </button>
                          <button
                            type="button"
                            disabled={eQs.length === 0}
                            onClick={() => insertQuestionsList(eQs, ex.title)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-40"
                          >
                            {isAr ? 'استيراد الكل' : 'Import All'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={bankPickerSearch}
                    onChange={(e) => setBankPickerSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث في نص السؤال أو الوسوم...' : 'Search text, subject, tags...'}
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <select
                    value={bankDiffFilter}
                    onChange={(e) => setBankDiffFilter(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="all">{isAr ? 'كل المستويات' : 'All Difficulty'}</option>
                    <option value="easy">{isAr ? 'سهل' : 'Easy'}</option>
                    <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                    <option value="hard">{isAr ? 'صعب' : 'Hard'}</option>
                  </select>
                  <select
                    value={bankTypeFilter}
                    onChange={(e) => setBankTypeFilter(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="all">{isAr ? 'كل الأنواع' : 'All Types'}</option>
                    {Array.from(new Set(questions.map((q) => q.type))).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="p-4 overflow-y-auto space-y-2 flex-1">
                  {filteredBankQs.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">{isAr ? 'لا توجد أسئلة مطابقة.' : 'No matching questions.'}</p>
                  ) : (
                    filteredBankQs.slice(0, 80).map((q) => {
                      const checked = selectedBankIds.includes(q.id);
                      return (
                        <div
                          key={q.id}
                          className={`p-3 rounded-xl border flex items-start gap-3 transition ${
                            checked ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedBankIds((prev) =>
                                prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id]
                              )
                            }
                            className="mt-1 w-4 h-4 accent-blue-700 shrink-0 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                              {q.stemHtml.replace(/<[^>]+>/g, ' ')}
                            </div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              {q.subject} · {q.marks} {isAr ? 'درجة' : 'pts'} · {q.type} · {q.difficulty}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => insertQuestionFromBank(q)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-700 hover:text-white text-xs font-bold shrink-0"
                          >
                            {isAr ? 'إدراج' : 'Insert'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      {isAr ? `المحدد: ${selectedBankIds.length} سؤال` : `Selected: ${selectedBankIds.length}`}
                    </span>
                    {filteredBankQs.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedBankIds(filteredBankQs.slice(0, 80).map((q) => q.id))
                        }
                        className="font-bold text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        {isAr ? `تحديد الكل (${Math.min(80, filteredBankQs.length)})` : `Select All (${Math.min(80, filteredBankQs.length)})`}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedBankIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedBankIds([])}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold"
                      >
                        {isAr ? 'مسح التحديد' : 'Clear'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={selectedBankIds.length === 0}
                      onClick={insertSelectedQuestionsBulk}
                      className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-bold disabled:opacity-40"
                    >
                      {isAr ? `إدراج المحدد (${selectedBankIds.length})` : `Embed Selected (${selectedBankIds.length})`}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Insert CAD Vector Diagram Modal */}
      {diagramPickerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4" onClick={() => setDiagramPickerOpen(false)}>
          <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm">{isAr ? 'إدراج مخطط علمي CAD من مكتباتك' : 'Insert CAD Diagram'}</h3>
              <button type="button" onClick={() => setDiagramPickerOpen(false)} className="p-1"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex gap-2 text-xs font-bold">
              {(['geometry', 'physics', 'chemistry', 'algebra'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDiagramKind(k)}
                  className={`px-3 py-1.5 rounded-lg ${diagramKind === k ? 'bg-blue-700 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                >
                  {k === 'geometry' ? (isAr ? 'هندسة' : 'Geometry') : k === 'physics' ? (isAr ? 'فيزياء' : 'Physics') : k === 'chemistry' ? (isAr ? 'كيمياء' : 'Chemistry') : (isAr ? 'جبر' : 'Algebra')}
                </button>
              ))}
            </div>
            <div className="p-4 overflow-y-auto space-y-2 flex-1">
              {(() => {
                const list =
                  diagramKind === 'geometry' ? geoBank : diagramKind === 'physics' ? phyBank : diagramKind === 'chemistry' ? chemBank : algBank;
                if (list.length === 0) {
                  return (
                    <p className="text-xs text-slate-500 text-center py-8">
                      {isAr ? 'لا توجد أشكال محفوظة في هذه المكتبة بعد — احفظ أي شكل من مختبر الرسم ليظهر هنا فوراً.' : 'No saved diagrams in this library yet.'}
                    </p>
                  );
                }
                return list.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => insertDiagramFromLibrary(diagramKind, item.title, item.id, item.scene)}
                    className="w-full text-start p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 flex items-center justify-between"
                  >
                    <span className="text-xs font-bold">{item.title}</span>
                    <Download className="w-4 h-4 text-blue-600" />
                  </button>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Stages 1–6 Studio Modals */}
      {smartImportOpen && (
        <BookletSmartImportModal
          isAr={isAr}
          exams={exams}
          banks={banks}
          questions={questions}
          onClose={() => setSmartImportOpen(false)}
          onInsertBlocks={handleInsertSmartBlocks}
          onInsertChapter={handleInsertSmartChapter}
        />
      )}

      {styleSwitcherOpen && (
        <BookletStyleSwitcherModal
          isAr={isAr}
          currentThemeId={activeBooklet.config.themeId}
          category={activeBooklet.category}
          onClose={() => setStyleSwitcherOpen(false)}
          onApplyTheme={(theme) => {
            const nextCfg = buildConfigFromTheme(theme, activeBooklet.config, {
              teacherName: activeBooklet.config.cover.authorName || user?.fullName || '',
              institution: activeBooklet.config.cover.institutionName || user?.institution || '',
              lang: activeBooklet.language,
              title: activeBooklet.title,
            });
            updateConfig({
              ...nextCfg,
              cover: {
                ...nextCfg.cover,
                ...activeBooklet.config.cover,
                templateId: theme.defaultCoverId,
              },
              protection: activeBooklet.config.protection,
            });
            notify(pickDialect(dialect, 'تم تطبيق الهوية الجديدة مع الحفاظ على محتواك', 'تم تغيير التصميم بالكامل', 'Theme applied'), 'success');
          }}
        />
      )}

      {preflightOpen && (
        <BookletPreflightModal
          isAr={isAr}
          booklet={activeBooklet}
          pages={paginatedFull.pages}
          onClose={() => setPreflightOpen(false)}
          onApplyFix={handleApplyPreflightFix}
        />
      )}

      {batchExportOpen && (
        <BookletBatchExportModal
          isAr={isAr}
          busy={batchBusy}
          progressText={batchProgressText}
          onClose={() => setBatchExportOpen(false)}
          onRunBatch={handleRunBatchExport}
        />
      )}

      {brandModalOpen && (
        <BookletBrandAndSnapshotsModal
          isAr={isAr}
          booklet={activeBooklet}
          pageCount={paginatedFull.pages.length}
          brandKit={brandKit}
          customBlocks={customBlocks}
          snapshots={snapshots}
          onClose={() => setBrandModalOpen(false)}
          onSaveBrandKit={handleSaveBrandKit}
          onApplyBrandKit={handleApplyBrandKit}
          onInsertCustomBlock={handleInsertCustomBlock}
          onDeleteCustomBlock={handleDeleteCustomBlock}
          onCreateSnapshot={handleCreateSnapshot}
          onRestoreSnapshot={handleRestoreSnapshot}
        />
      )}
      {algorithmsOpen && (
        <PublishingAlgorithmsPanel
          booklet={activeBooklet}
          pages={paginatedFull.pages}
          isAr={isAr}
          onClose={() => setAlgorithmsOpen(false)}
          onApplyOptimizedConfig={(nextConfig, summary) => {
            updateBooklet((prev) => ({ ...prev, config: nextConfig }));
            notify(summary, 'success');
          }}
          onRunAutoFix={(fixKind: NonNullable<SmartPreflightIssue['fixKind']>) => {
            if (fixKind === 'add_intro') {
              const introBlk = makeIntroBlock(activeBooklet.language, false);
              updateBooklet((prev) => ({
                ...prev,
                chapters: prev.chapters.map((ch, i) =>
                  i === 0 ? { ...ch, blocks: [introBlk, ...ch.blocks] } : ch
                ),
              }));
              notify(isAr ? 'تمت إضافة مقدمة احترافية في بداية الملزمة' : 'Introduction added', 'success');
            } else if (fixKind === 'add_conclusion') {
              const conclBlk = makeConclusionBlock(activeBooklet.language, false);
              updateBooklet((prev) => ({
                ...prev,
                chapters: prev.chapters.map((ch, i) =>
                  i === prev.chapters.length - 1 ? { ...ch, blocks: [...ch.blocks, conclBlk] } : ch
                ),
              }));
              notify(isAr ? 'تمت إضافة خاتمة احترافية في نهاية الملزمة' : 'Conclusion added', 'success');
            } else if (fixKind === 'remove_empty_blocks') {
              updateBooklet((prev) => ({
                ...prev,
                chapters: prev.chapters.map((ch) => ({
                  ...ch,
                  blocks: ch.blocks.filter((b) => {
                    if (b.type === 'text' || b.type === 'definition' || b.type === 'tip_note' || b.type === 'warning') {
                      const plain = (b.bodyHtml || '').replace(/<[^>]+>/g, '').trim();
                      return Boolean(plain || b.title?.trim() || b.imageUrl || b.diagram);
                    }
                    return true;
                  }),
                })),
              }));
              notify(isAr ? 'تم حذف العناصر الفارغة بنجاح' : 'Removed empty blocks', 'success');
            } else if (fixKind === 'fix_contrast') {
              updateConfig({ primaryColor: '#0f172a' });
              notify(isAr ? 'تم تعديل اللون الأساسي لضمان وضوح ممتاز في الطباعة' : 'Primary color darkened for print contrast', 'success');
            } else if (fixKind === 'pack_4') {
              updateConfig({ lineHeight: Math.max(1.32, Number((activeBooklet.config.lineHeight - 0.08).toFixed(2))), marginMm: Math.max(11, activeBooklet.config.marginMm - 2) });
              notify(isAr ? 'تم تحسين الهوامش وتباعد الأسطر' : 'Spacing tightened', 'success');
            }
          }}
          onJumpToPage={(idx) => {
            setWorkspaceTab('preview');
            handleJumpToPage(idx);
          }}
        />
      )}
    </div>
  );
}
