import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Cpu,
  CreditCard,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  FolderOpen,
  FolderPlus,
  Globe,
  GripVertical,
  History,
  Home,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  Store,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { A4AnswerKeyRenderer, A4ExamRenderer } from '../components/A4PaperRenderer';
import { AlgebraSvgRenderer } from '../components/AlgebraSvgRenderer';
import { ChemistrySvgRenderer } from '../components/ChemistrySvgRenderer';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { GeometrySvgRenderer } from '../components/GeometrySvgRenderer';
import { LibraryIcon } from '../components/LibraryIcon';
import { PhysicsSvgRenderer } from '../components/PhysicsSvgRenderer';
import { PlatformFooter } from '../components/PlatformFooter';
import { PresetThumbnail } from '../components/PresetThumbnail';
import { SafeRichContent } from '../components/SafeRichContent';
import { GlassIconTile } from '../components/ScrollReveal';
import { TeacherQuestionStatsPanel } from '../components/TeacherQuestionStatsPanel';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import {
  BLOOM_LABELS,
  DIFFICULTY_LABELS,
  getBloomLabel,
  getDifficultyLabel,
  getQuestionTypeLabel,
  pickDialect,
  QUESTION_TYPES,
} from '../i18n/translations';
import {
  analyzeExamComposition,
  getOptionLabel,
  IMAGE_SIZE_SPECS,
  isSideMediaPlacement,
  paginateExamToA4,
  resolveMediaScalePct,
  resolveQuestionImageSize,
} from '../lib/examEngine';
import { renderAlgebraSceneToPngDataUrl } from '../lib/algebraEngine';
import { renderChemistrySceneToPngDataUrl } from '../lib/chemistryEngine';
import { exportExamVersionToDocx } from '../lib/docxExport';
import { renderGeometrySceneToPngDataUrl } from '../lib/geometryEngine';
import { renderPhysicsSceneToPngDataUrl } from '../lib/physicsEngine';
import { exportA4ContainerToPdf } from '../lib/pdfExport';
import { ACADEMIC_PRESETS } from '../lib/templatePresets';
import type {
  AcademicPresetKey,
  AlgebraDiagramRecord,
  BloomLevel,
  ChemistryDiagramRecord,
  DifficultyLevel,
  ExamExportRecord,
  ExamFolder,
  ExamVersion,
  PaperGradingMode,
  PhysicsDiagramRecord,
  PlaneGeometryShapeRecord,
  Purchase,
  Question,
  QuestionBank,
  QuestionType,
  TeacherCustomTemplate,
} from '../types/exam';
import type { AppRoute } from './LandingPage';
import { PlatformGuidePage } from './PlatformGuidePage';
import { AlgebraStudioPage } from './teacher/AlgebraStudioPage';
import { BookletStudioPage } from './teacher/BookletStudioPage';
import { BulkImportPage } from './teacher/BulkImportPage';
import { ChemistryStudioPage } from './teacher/ChemistryStudioPage';
import { LibrariesStorePage } from './teacher/LibrariesStorePage';
import { ObjectiveGraderPage } from './teacher/ObjectiveGraderPage';
import { PhysicsStudioPage } from './teacher/PhysicsStudioPage';
import { PlaneGeometryStudioPage } from './teacher/PlaneGeometryStudioPage';
import { QuestionEditorPage } from './teacher/QuestionEditorPage';
import { TeacherSettingsPage } from './teacher/TeacherSettingsPage';
import { TemplateDesignerPage } from './teacher/TemplateDesignerPage';
import { VersionGeneratorPage } from './teacher/VersionGeneratorPage';

type TeacherView =
  | 'overview'
  | 'folders'
  | 'create_folder'
  | 'folder_detail'
  | 'question_editor'
  | 'template_designer'
  | 'version_generator'
  | 'objective_grader'
  | 'master_preview'
  | 'bank'
  | 'import_from_bank'
  | 'bulk_import'
  | 'libraries_store'
  | 'geometry_studio'
  | 'physics_studio'
  | 'chemistry_studio'
  | 'algebra_studio'
  | 'booklets_studio'
  | 'settings'
  | 'billing'
  | 'guide';

export function TeacherDashboard({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const {
    user,
    setUser,
    authToken,
    language,
    dialect,
    plans,
    apiFetch,
    logout,
    notify,
  } = useApp();
  const isAr = language === 'ar';

  const navStorageKey = `examstore_teacher_nav_v1:${user?.id || 'anon'}`;
  const readSavedNav = (): { view?: TeacherView; activeExamId?: string | null; activeBankId?: string | null } => {
    try {
      const raw = localStorage.getItem(navStorageKey);
      return raw ? (JSON.parse(raw) as { view?: TeacherView; activeExamId?: string | null; activeBankId?: string | null }) : {};
    } catch {
      return {};
    }
  };
  const initialNav = useMemo(() => readSavedNav(), []);
  const [view, setView] = useState<TeacherView>(() => {
    const saved = initialNav.view;
    if (!saved || saved === 'question_editor') return initialNav.activeExamId ? 'folder_detail' : 'overview';
    return saved;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('examstore_teacher_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('examstore_teacher_sidebar_collapsed', desktopSidebarCollapsed ? '1' : '0');
    } catch {
      // ignore storage quota errors
    }
  }, [desktopSidebarCollapsed]);

  const [exams, setExams] = useState<ExamFolder[]>([]);
  const [questionBanks, setQuestionBanks] = useState<QuestionBank[]>([]);
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [activeExamId, setActiveExamId] = useState<string | null>(() => initialNav.activeExamId || null);
  const [activeBankId, setActiveBankId] = useState<string | null>(() => initialNav.activeBankId || null);

  useEffect(() => {
    try {
      localStorage.setItem(
        navStorageKey,
        JSON.stringify({
          view: view === 'question_editor' ? 'folder_detail' : view,
          activeExamId,
          activeBankId,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [navStorageKey, view, activeExamId, activeBankId]);
  const [bankDirectoryTab, setBankDirectoryTab] = useState<'banks' | 'all_questions'>('banks');
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [initialQuestionType, setInitialQuestionType] = useState<QuestionType | undefined>(undefined);
  const [examVersions, setExamVersions] = useState<ExamVersion[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [customTemplates, setCustomTemplates] = useState<TeacherCustomTemplate[]>([]);
  const [newCustomTemplateId, setNewCustomTemplateId] = useState<string>(user?.preferences?.customTemplateId || '');
  const [newPresetKey, setNewPresetKey] = useState<AcademicPresetKey | ''>('');
  const [loading, setLoading] = useState(true);

  // Question Bank Create / Edit / Convert / Delete Modals
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<QuestionBank | null>(null);
  const [bankFormTitle, setBankFormTitle] = useState('');
  const [bankFormSubject, setBankFormSubject] = useState(user?.specialization || '');
  const [bankFormGrade, setBankFormGrade] = useState('');
  const [bankFormInstitution, setBankFormInstitution] = useState('');
  const [bankFormChapter, setBankFormChapter] = useState('');
  const [bankFormDesc, setBankFormDesc] = useState('');
  const [bankFormLang, setBankFormLang] = useState<'ar' | 'en'>(user?.preferences?.defaultExamLanguage || user?.preferredLanguage || 'ar');
  const [bankFormColor, setBankFormColor] = useState('#1d4ed8');
  const [savingBank, setSavingBank] = useState(false);

  const [convertBankTarget, setConvertBankTarget] = useState<QuestionBank | null>(null);
  const [convertQuestionIds, setConvertQuestionIds] = useState<string[] | null>(null);
  const [convertExamTitle, setConvertExamTitle] = useState('');
  const [convertExamSubject, setConvertExamSubject] = useState('');
  const [convertExamGrade, setConvertExamGrade] = useState('');
  const [convertExamDuration, setConvertExamDuration] = useState(60);
  const [convertExamTotalMarks, setConvertExamTotalMarks] = useState(50);
  const [convertExamLang, setConvertExamLang] = useState<'ar' | 'en'>('ar');
  const [convertExamColor, setConvertExamColor] = useState('#1d4ed8');
  const [convertBusy, setConvertBusy] = useState(false);

  const [deleteBankTarget, setDeleteBankTarget] = useState<QuestionBank | null>(null);
  const [deleteBankMode, setDeleteBankMode] = useState<'detach' | 'delete_questions'>('detach');
  const [deleteBankBusy, setDeleteBankBusy] = useState(false);

  // Create Folder full-page form state
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(user?.specialization || '');
  const [newGrade, setNewGrade] = useState('');
  const [newDuration, setNewDuration] = useState(90);
  const [newTotalMarks, setNewTotalMarks] = useState(50);
  const defaultExamLang = user?.preferences?.defaultExamLanguage || user?.preferredLanguage || 'ar';
  const [newLang, setNewLang] = useState<'ar' | 'en'>(defaultExamLang);
  const [newGradingMode, setNewGradingMode] = useState<PaperGradingMode>(
    user?.preferences?.defaultPaperGradingMode || 'in_paper'
  );
  const [newDescription, setNewDescription] = useState('');
  const [newColor, setNewColor] = useState('#1d4ed8');
  const [newSectionTitles, setNewSectionTitles] = useState<string[]>(
    defaultExamLang === 'en'
      ? ['Section I: Objective Questions', 'Section II: Analytical & Essay Questions']
      : ['القسم الأول: الأسئلة الموضوعية', 'القسم الثاني: الأسئلة المقالية والتحليلية']
  );

  // Search & Filter in Question Bank & Exam Folders
  const [foldersSearch, setFoldersSearch] = useState('');
  const [foldersStatusFilter, setFoldersStatusFilter] = useState<'all' | 'ready' | 'in_progress' | 'locked'>('all');
  const [bankCardsSearch, setBankCardsSearch] = useState('');
  const [bankSearch, setBankSearch] = useState('');
  const [importBankFilterId, setImportBankFilterId] = useState<string>('all');
  const [bankTypeFilter, setBankTypeFilter] = useState<QuestionType | 'all'>('all');
  const [bankDiffFilter, setBankDiffFilter] = useState<DifficultyLevel | 'all'>('all');
  const [bankBloomFilter, setBankBloomFilter] = useState<BloomLevel | 'all'>('all');
  const [bankVisualFilter, setBankVisualFilter] = useState<
    'all' | 'geometry' | 'physics' | 'chemistry' | 'algebra' | 'image' | 'text'
  >('all');
  const [expandedBankQIds, setExpandedBankQIds] = useState<Record<string, boolean>>({});
  const [draggedQuestionIndex, setDraggedQuestionIndex] = useState<number | null>(null);
  const [smartFillOpen, setSmartFillOpen] = useState(false);
  const [smartFillBusy, setSmartFillBusy] = useState(false);
  const [folderSectionFilter, setFolderSectionFilter] = useState<string>('all');
  const [quickComposerOpen, setQuickComposerOpen] = useState(false);
  const [quickType, setQuickType] = useState<'mcq_single' | 'true_false' | 'short_essay'>('mcq_single');
  const [quickSectionId, setQuickSectionId] = useState<string>('');
  const [quickMarks, setQuickMarks] = useState<number>(2);
  const [quickStem, setQuickStem] = useState('');
  const [quickOpts, setQuickOpts] = useState<string[]>(['', '', '', '']);
  const [quickCorrectOptIdx, setQuickCorrectOptIdx] = useState<number>(0);
  const [quickTfCorrect, setQuickTfCorrect] = useState<boolean>(true);
  const [quickEssayAns, setQuickEssayAns] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([]);
  const [bankBatchTargetExamId, setBankBatchTargetExamId] = useState<string>('');
  const [bankBatchBusy, setBankBatchBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [exportingMasterPdf, setExportingMasterPdf] = useState(false);
  const [exportingMasterDocx, setExportingMasterDocx] = useState(false);
  const [examExports, setExamExports] = useState<ExamExportRecord[]>([]);
  const [previewArchivedExport, setPreviewArchivedExport] = useState<ExamExportRecord | null>(null);
  const [previewArchiveShowKey, setPreviewArchiveShowKey] = useState(false);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [exportingArchivePdf, setExportingArchivePdf] = useState(false);
  const [folderViewTab, setFolderViewTab] = useState<'questions' | 'exports_archive'>('questions');
  const teacherBackupInputRef = React.useRef<HTMLInputElement | null>(null);
  const masterPreviewRef = React.useRef<HTMLDivElement | null>(null);
  const archivedPreviewRef = React.useRef<HTMLDivElement | null>(null);

  // Folder Metadata & Sections Inline Editor + Audit + Multi-Select Bulk Actions
  const [folderEditOpen, setFolderEditOpen] = useState(false);
  const [editFolderTitle, setEditFolderTitle] = useState('');
  const [editFolderSubject, setEditFolderSubject] = useState('');
  const [editFolderGrade, setEditFolderGrade] = useState('');
  const [editFolderDuration, setEditFolderDuration] = useState(90);
  const [editFolderTotalMarks, setEditFolderTotalMarks] = useState(50);
  const [editFolderLang, setEditFolderLang] = useState<'ar' | 'en'>('ar');
  const [editFolderColor, setEditFolderColor] = useState('#1d4ed8');
  const [editFolderDesc, setEditFolderDesc] = useState('');
  const [editFolderSections, setEditFolderSections] = useState<Array<{ id: string; title: string; instructions?: string }>>([]);
  const [savingFolderMeta, setSavingFolderMeta] = useState(false);
  const [auditBusy, setAuditBusy] = useState(false);
  const [selectedFolderQIds, setSelectedFolderQIds] = useState<string[]>([]);
  const [bulkTargetSectionId, setBulkTargetSectionId] = useState<string>('');
  const [bulkFixedMarks, setBulkFixedMarks] = useState<number>(2);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [folderBulkBusy, setFolderBulkBusy] = useState(false);

  // Installed Add-on Libraries Question Puller + Studio Shape Linking
  const [initialStudioShapeId, setInitialStudioShapeId] = useState<string | null>(null);
  const [initialPhysicsShapeId, setInitialPhysicsShapeId] = useState<string | null>(null);
  const [initialChemShapeId, setInitialChemShapeId] = useState<string | null>(null);
  const [initialAlgebraShapeId, setInitialAlgebraShapeId] = useState<string | null>(null);
  const [importSource, setImportSource] = useState<string>('bank');
  const [bankImportTargetId, setBankImportTargetId] = useState<string>('bank');
  const [libraryShapes, setLibraryShapes] = useState<PlaneGeometryShapeRecord[]>([]);
  const [libraryPhysicsShapes, setLibraryPhysicsShapes] = useState<PhysicsDiagramRecord[]>([]);
  const [libraryChemistryShapes, setLibraryChemistryShapes] = useState<ChemistryDiagramRecord[]>([]);
  const [libraryAlgebraShapes, setLibraryAlgebraShapes] = useState<AlgebraDiagramRecord[]>([]);
  const [libraryShapesLoading, setLibraryShapesLoading] = useState(false);
  const [libraryPullSearch, setLibraryPullSearch] = useState('');
  const [importingShapeId, setImportingShapeId] = useState<string | null>(null);

  // Profile update state
  const [profileInstitution, setProfileInstitution] = useState(user?.institution || '');
  const [profileSpec, setProfileSpec] = useState(user?.specialization || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [examsRes, banksRes, questionsRes, purchasesRes, customTplRes] = await Promise.all([
        apiFetch<{ exams: ExamFolder[] }>('/api/exams'),
        apiFetch<{ banks: QuestionBank[] }>('/api/question-banks').catch(() => ({ banks: [] })),
        apiFetch<{ questions: Question[] }>('/api/questions'),
        apiFetch<{ purchases: Purchase[] }>('/api/billing/my-purchases'),
        apiFetch<{ templates: TeacherCustomTemplate[] }>('/api/custom-templates').catch(() => ({ templates: [] })),
      ]);
      setExams(examsRes.exams || []);
      setQuestionBanks(banksRes.banks || []);
      setAllQuestions(questionsRes.questions || []);
      setPurchases(purchasesRes.purchases || []);
      setCustomTemplates(customTplRes.templates || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load workspace', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  const refreshBanks = useCallback(async () => {
    try {
      const res = await apiFetch<{ banks: QuestionBank[] }>('/api/question-banks');
      setQuestionBanks(res.banks || []);
    } catch {
      // Ignore silent count refresh error
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const activeBankObj = questionBanks.find((b) => b.id === activeBankId) || null;

  const openCreateBankModal = () => {
    setEditingBank(null);
    setBankFormTitle('');
    setBankFormSubject(user?.specialization || '');
    setBankFormGrade('');
    setBankFormInstitution('');
    setBankFormChapter('');
    setBankFormDesc('');
    setBankFormLang(user?.preferences?.defaultExamLanguage || user?.preferredLanguage || 'ar');
    setBankFormColor('#1d4ed8');
    setBankModalOpen(true);
  };

  const openEditBankModal = (bank: QuestionBank) => {
    setEditingBank(bank);
    setBankFormTitle(bank.title);
    setBankFormSubject(bank.subject || '');
    setBankFormGrade(bank.gradeLevel || '');
    setBankFormInstitution(bank.institution || '');
    setBankFormChapter(bank.chapter || '');
    setBankFormDesc(bank.description || '');
    setBankFormLang(bank.language || 'ar');
    setBankFormColor(bank.bankColor || '#1d4ed8');
    setBankModalOpen(true);
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankFormTitle.trim()) {
      notify(isAr ? 'يرجى كتابة اسم بنك الأسئلة.' : 'Question bank title is required.', 'error');
      return;
    }
    setSavingBank(true);
    try {
      const payload = {
        title: bankFormTitle.trim(),
        subject: bankFormSubject.trim(),
        gradeLevel: bankFormGrade.trim(),
        institution: bankFormInstitution.trim() || undefined,
        chapter: bankFormChapter.trim() || undefined,
        description: bankFormDesc.trim() || undefined,
        language: bankFormLang,
        bankColor: bankFormColor,
      };
      if (editingBank) {
        const res = await apiFetch<{ bank: QuestionBank }>(`/api/question-banks/${editingBank.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setQuestionBanks((prev) => prev.map((b) => (b.id === editingBank.id ? { ...b, ...res.bank } : b)));
        notify(isAr ? 'تم تحديث بيانات بنك الأسئلة بنجاح' : 'Question bank updated', 'success');
      } else {
        const res = await apiFetch<{ bank: QuestionBank }>('/api/question-banks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setQuestionBanks((prev) => [res.bank, ...prev]);
        setActiveBankId(res.bank.id);
        notify(isAr ? 'تم إنشاء بنك الأسئلة الجديد بنجاح' : 'Question bank created', 'success');
      }
      setBankModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSavingBank(false);
    }
  };

  const openConvertBankModal = (bank: QuestionBank, selectedIds?: string[] | null) => {
    const bankQs = allQuestions.filter((q) => q.bankId === bank.id);
    const chosen = selectedIds && selectedIds.length > 0 ? bankQs.filter((q) => selectedIds.includes(q.id)) : bankQs;
    const sumMarks = chosen.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
    setConvertBankTarget(bank);
    setConvertQuestionIds(selectedIds && selectedIds.length > 0 ? selectedIds : null);
    setConvertExamTitle(
      selectedIds && selectedIds.length > 0
        ? `${bank.title} (${selectedIds.length} ${isAr ? 'أسئلة' : 'Qs'})`
        : `${bank.title} — ${isAr ? 'امتحان' : 'Exam'}`
    );
    setConvertExamSubject(bank.subject || user?.specialization || '');
    setConvertExamGrade(bank.gradeLevel || '');
    setConvertExamDuration(60);
    setConvertExamTotalMarks(sumMarks > 0 ? Math.round(sumMarks) : 50);
    setConvertExamLang(bank.language || 'ar');
    setConvertExamColor(bank.bankColor || '#1d4ed8');
  };

  const handleConvertBankToExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertBankTarget) return;
    if (!convertExamTitle.trim()) {
      notify(isAr ? 'يرجى كتابة عنوان الامتحان.' : 'Exam title is required.', 'error');
      return;
    }
    setConvertBusy(true);
    try {
      const res = await apiFetch<{ exam: ExamFolder; clonedCount: number }>(
        `/api/question-banks/${convertBankTarget.id}/convert-to-exam`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: convertExamTitle.trim(),
            subject: convertExamSubject.trim(),
            gradeLevel: convertExamGrade.trim(),
            durationMinutes: Math.max(5, Number(convertExamDuration) || 60),
            totalMarks: Math.max(1, Number(convertExamTotalMarks) || 50),
            language: convertExamLang,
            folderColor: convertExamColor,
            questionIds: convertQuestionIds || undefined,
          }),
        }
      );
      setExams((prev) => [res.exam, ...prev]);
      const qRes = await apiFetch<{ questions: Question[] }>('/api/questions');
      setAllQuestions(qRes.questions || []);
      setConvertBankTarget(null);
      setConvertQuestionIds(null);
      setSelectedBankIds([]);
      notify(
        isAr
          ? `تم تحويل البنك إلى مجلد امتحان جاهز للطباعة (${res.clonedCount} سؤالاً) مع إبقاء البنك محفوظاً`
          : `Converted to ready Exam Folder (${res.clonedCount} questions cloned, Bank preserved)`,
        'success'
      );
      await openExamFolder(res.exam.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Conversion failed', 'error');
    } finally {
      setConvertBusy(false);
    }
  };

  const handleConfirmDeleteBank = async () => {
    if (!deleteBankTarget) return;
    setDeleteBankBusy(true);
    try {
      await apiFetch(`/api/question-banks/${deleteBankTarget.id}?mode=${deleteBankMode}`, {
        method: 'DELETE',
      });
      setQuestionBanks((prev) => prev.filter((b) => b.id !== deleteBankTarget.id));
      if (activeBankId === deleteBankTarget.id) setActiveBankId(null);
      const qRes = await apiFetch<{ questions: Question[] }>('/api/questions');
      setAllQuestions(qRes.questions || []);
      setDeleteBankTarget(null);
      notify(
        deleteBankMode === 'detach'
          ? isAr
            ? 'تم حذف بنك الأسئلة مع الإبقاء على أسئلته في الأرشيف العام'
            : 'Bank deleted; questions preserved in general archive'
          : isAr
          ? 'تم حذف البنك وأسئلته المستقلة بنجاح'
          : 'Bank and bank-only questions deleted',
        'info'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    } finally {
      setDeleteBankBusy(false);
    }
  };

  const handleAssignQuestionToBank = async (qId: string, nextBankId: string) => {
    try {
      const res = await apiFetch<{ question: Question }>(`/api/questions/${qId}`, {
        method: 'PUT',
        body: JSON.stringify({ bankId: nextBankId || '' }),
      });
      setAllQuestions((prev) => prev.map((item) => (item.id === qId ? res.question : item)));
      refreshBanks();
      notify(
        nextBankId
          ? isAr ? 'تم نقل السؤال إلى بنك الأسئلة المحدد' : 'Question assigned to selected bank'
          : isAr ? 'تم فك ارتباط السؤال بالبنك' : 'Question detached from bank',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Assign failed', 'error');
    }
  };

  const activeExam = exams.find((e) => e.id === activeExamId) || null;
  const activeExamQuestions = activeExam
    ? allQuestions.filter((q) => q.examId === activeExam.id).sort((a, b) => a.orderIndex - b.orderIndex)
    : [];

  const openExamFolder = async (examId: string) => {
    setActiveExamId(examId);
    setFolderSectionFilter('all');
    setFolderViewTab('questions');
    setPreviewArchivedExport(null);
    setQuickComposerOpen(false);
    setFolderEditOpen(false);
    setSelectedFolderQIds([]);
    setBulkDeleteConfirm(false);
    setView('folder_detail');
    const [verRes, expRes] = await Promise.all([
      apiFetch<{ versions: ExamVersion[] }>(`/api/versions?examId=${encodeURIComponent(examId)}`).catch(() => ({
        versions: [],
      })),
      apiFetch<{ exports: ExamExportRecord[] }>(`/api/exam-exports?examId=${encodeURIComponent(examId)}`).catch(() => ({
        exports: [],
      })),
    ]);
    setExamVersions(verRes.versions || []);
    setExamExports(expRes.exports || []);
  };

  const archiveExamExportSnapshot = async (
    examObj: ExamFolder,
    exportFormat: 'pdf' | 'docx' | 'print' | 'snapshot',
    questionsList: Question[],
    options?: {
      versionLabel?: string;
      seed?: number;
      answerKey?: ExamVersion['answerKey'];
      silent?: boolean;
    }
  ) => {
    const silent = options?.silent !== false;
    if (!silent) setArchiveBusy(true);
    try {
      const res = await apiFetch<{ exportRecord: ExamExportRecord }>('/api/exam-exports', {
        method: 'POST',
        body: JSON.stringify({
          examId: examObj.id,
          title: examObj.template.examTitle || examObj.title,
          versionLabel: options?.versionLabel || (examObj.language === 'en' ? 'Master' : 'الأساسية'),
          exportFormat,
          templateName: examObj.template.headerLayout || 'three_column',
          templateSnapshot: examObj.template,
          examLanguage: examObj.language,
          durationMinutes: examObj.durationMinutes,
          totalMarks: questionsList.reduce((acc, q) => acc + (Number(q.marks) || 0), 0) || examObj.totalMarks,
          sections: examObj.sections,
          questions: questionsList,
          answerKey: options?.answerKey,
          seed: options?.seed,
        }),
      });
      if (res.exportRecord) {
        setExamExports((prev) => [res.exportRecord, ...prev.filter((x) => x.id !== res.exportRecord.id)]);
      }
      if (!silent) {
        notify(
          isAr
            ? 'تم حفظ نسخة منسقة على هذا القالب في أرشيف المجلد بنجاح'
            : 'Saved formatted paper snapshot to folder template archive',
          'success'
        );
      }
    } catch (err) {
      if (!silent) {
        notify(err instanceof Error ? err.message : 'Archive save failed', 'error');
      }
    } finally {
      if (!silent) setArchiveBusy(false);
    }
  };

  const handleDeleteExamExport = async (exportId: string) => {
    try {
      await apiFetch(`/api/exam-exports/${exportId}`, { method: 'DELETE' });
      setExamExports((prev) => prev.filter((x) => x.id !== exportId));
      if (previewArchivedExport?.id === exportId) {
        setPreviewArchivedExport(null);
      }
      notify(isAr ? 'تم حذف النسخة المؤرشفة' : 'Archived export removed', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleCreateExamFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      notify(isAr ? 'يرجى إدخال اسم الامتحان' : 'Exam title is required', 'error');
      return;
    }
    try {
      const sections = newSectionTitles
        .map((t, idx) => ({
          id: `sec_${Date.now()}_${idx}`,
          title: t.trim() || (isAr ? `القسم ${idx + 1}` : `Section ${idx + 1}`),
          orderIndex: idx,
        }))
        .filter((s) => s.title);

      const res = await apiFetch<{ exam: ExamFolder }>('/api/exams', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          subject: newSubject,
          gradeLevel: newGrade,
          durationMinutes: newDuration,
          totalMarks: newTotalMarks,
          language: newLang,
          paperGradingMode: newGradingMode,
          description: newDescription,
          folderColor: newColor,
          sections,
          customTemplateId: newCustomTemplateId || undefined,
          presetKey: !newCustomTemplateId && newPresetKey ? newPresetKey : undefined,
        }),
      });
      setExams((prev) => [res.exam, ...prev]);
      setNewTitle('');
      setNewDescription('');
      setNewPresetKey('');
      notify(isAr ? 'تم إنشاء مجلد الامتحان بنجاح' : 'Exam folder created', 'success');
      await openExamFolder(res.exam.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Creation failed', 'error');
    }
  };

  const handleDeleteExam = async (examId: string) => {
    try {
      await apiFetch(`/api/exams/${examId}`, { method: 'DELETE' });
      setExams((prev) => prev.filter((e) => e.id !== examId));
      setAllQuestions((prev) => prev.filter((q) => q.examId !== examId));
      if (activeExamId === examId) {
        setActiveExamId(null);
        setView('folders');
      }
      notify(isAr ? 'تم حذف مجلد الامتحان' : 'Exam folder deleted', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleToggleLockExam = async (exam: ExamFolder) => {
    try {
      const nextLocked = !exam.isLocked;
      const res = await apiFetch<{ exam: ExamFolder }>(`/api/exams/${exam.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isLocked: nextLocked }),
      });
      setExams((prev) => prev.map((e) => (e.id === exam.id ? res.exam : e)));
      notify(
        nextLocked
          ? isAr
            ? 'تم قفل الامتحان وحمايته من أي تعديل أو حذف عرضي'
            : 'Exam locked against accidental edits or deletion'
          : isAr
          ? 'تم فتح قفل الامتحان للتعديل'
          : 'Exam unlocked for editing',
        'info'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Lock update failed', 'error');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    try {
      await apiFetch(`/api/questions/${qId}`, { method: 'DELETE' });
      setAllQuestions((prev) => prev.filter((q) => q.id !== qId));
      notify(isAr ? 'تم حذف السؤال' : 'Question deleted', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleDuplicateExam = async (examId: string) => {
    try {
      const res = await apiFetch<{ exam: ExamFolder; questions: Question[] }>(`/api/exams/${examId}/duplicate`, {
        method: 'POST',
      });
      setExams((prev) => [res.exam, ...prev]);
      if (Array.isArray(res.questions) && res.questions.length > 0) {
        setAllQuestions((prev) => [...prev, ...res.questions]);
      }
      notify(isAr ? 'تم استنساخ مجلد الامتحان بجميع أسئلته' : 'Exam folder duplicated with all questions', 'success');
      await openExamFolder(res.exam.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Duplicate failed', 'error');
    }
  };

  const handleReorderQuestions = async (orderedIds: string[]) => {
    if (!activeExam || activeExam.isLocked) return;
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    setAllQuestions((prev) =>
      prev.map((q) => (orderMap.has(q.id) ? { ...q, orderIndex: orderMap.get(q.id)! } : q))
    );
    try {
      await apiFetch('/api/questions/reorder', {
        method: 'PUT',
        body: JSON.stringify({ examId: activeExam.id, questionIds: orderedIds }),
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Reorder failed', 'error');
      loadWorkspace();
    }
  };

  const handleMoveQuestion = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= activeExamQuestions.length) return;
    const copy = [...activeExamQuestions];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    handleReorderQuestions(copy.map((q) => q.id));
  };

  const handleImportQuestionToExam = async (sourceQ: Question) => {
    if (!activeExam) return;
    try {
      const { id: _oldId, createdAt: _c, updatedAt: _u, ...rest } = sourceQ;
      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          ...rest,
          examId: activeExam.id,
          sectionId: activeExam.sections[0]?.id,
          orderIndex: activeExamQuestions.length,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(isAr ? 'تم استيراد السؤال إلى المجلد' : 'Question imported to folder', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    }
  };

  const handleSmartAutoCompleteFromBank = async (candidates: Question[], remainingMarks: number) => {
    if (!activeExam || activeExam.isLocked || remainingMarks <= 0 || candidates.length === 0) return;
    setSmartFillBusy(true);
    try {
      let left = remainingMarks;
      const selected: Question[] = [];
      for (const q of candidates) {
        if (q.marks > 0 && q.marks <= left) {
          selected.push(q);
          left -= q.marks;
        }
        if (left <= 0) break;
      }
      if (selected.length === 0) {
        notify(
          isAr ? 'لا توجد أسئلة في البنك تناسب الدرجة المتبقية بدقة.' : 'No bank questions fit the remaining marks.',
          'info'
        );
        return;
      }
      const createdList: Question[] = [];
      for (let i = 0; i < selected.length; i++) {
        const { id: _oldId, createdAt: _c, updatedAt: _u, ...rest } = selected[i];
        const res = await apiFetch<{ question: Question }>('/api/questions', {
          method: 'POST',
          body: JSON.stringify({
            ...rest,
            examId: activeExam.id,
            sectionId: activeExam.sections[0]?.id,
            orderIndex: activeExamQuestions.length + i,
          }),
        });
        createdList.push(res.question);
      }
      setAllQuestions((prev) => [...prev, ...createdList]);
      setSmartFillOpen(false);
      notify(
        isAr
          ? `تم استكمال ${createdList.length} أسئلة من البنك تلقائياً`
          : `Auto-imported ${createdList.length} questions from bank`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Auto-fill failed', 'error');
    } finally {
      setSmartFillBusy(false);
    }
  };

  const handleAdjustExamTotalMarks = async (newTotal: number) => {
    if (!activeExam || activeExam.isLocked) return;
    try {
      const res = await apiFetch<{ exam: ExamFolder }>(`/api/exams/${activeExam.id}`, {
        method: 'PUT',
        body: JSON.stringify({ totalMarks: newTotal }),
      });
      setExams((prev) => prev.map((e) => (e.id === activeExam.id ? res.exam : e)));
      notify(isAr ? `تم ضبط الدرجة الكلية للامتحان إلى ${newTotal}` : `Total marks updated to ${newTotal}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleQuickCopyBankQuestion = async (sourceQ: Question, targetExamId: string) => {
    if (!targetExamId) return;
    const targetExam = exams.find((e) => e.id === targetExamId);
    if (!targetExam) return;
    if (targetExam.isLocked) {
      notify(isAr ? 'هذا المجلد مقفول حالياً' : 'Target exam is locked', 'error');
      return;
    }
    try {
      const { id: _oldId, createdAt: _c, updatedAt: _u, ...rest } = sourceQ;
      const targetOrder = allQuestions.filter((q) => q.examId === targetExamId).length;
      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          ...rest,
          examId: targetExamId,
          sectionId: targetExam.sections[0]?.id,
          orderIndex: targetOrder,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(
        isAr ? `تم نسخ السؤال إلى: ${targetExam.title}` : `Copied question to: ${targetExam.title}`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Copy failed', 'error');
    }
  };

  const handleQuickAdjustMarks = async (q: Question, delta: number) => {
    if (!activeExam || activeExam.isLocked) return;
    const nextMarks = Math.max(0.5, Math.round((Number(q.marks) + delta) * 2) / 2);
    if (nextMarks === Number(q.marks)) return;
    setAllQuestions((prev) => prev.map((item) => (item.id === q.id ? { ...item, marks: nextMarks } : item)));
    try {
      const res = await apiFetch<{ question: Question }>(`/api/questions/${q.id}`, {
        method: 'PUT',
        body: JSON.stringify({ marks: nextMarks }),
      });
      setAllQuestions((prev) => prev.map((item) => (item.id === q.id ? res.question : item)));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Marks update failed', 'error');
      loadWorkspace();
    }
  };

  const handleToggleQuestionOptionOrder = async (q: Question) => {
    if (!activeExam || activeExam.isLocked) return;
    const nextLocked = !Boolean(q.lockOptionOrder);
    setAllQuestions((prev) => prev.map((item) => (item.id === q.id ? { ...item, lockOptionOrder: nextLocked } : item)));
    try {
      const res = await apiFetch<{ question: Question }>(`/api/questions/${q.id}`, {
        method: 'PUT',
        body: JSON.stringify({ lockOptionOrder: nextLocked }),
      });
      setAllQuestions((prev) => prev.map((item) => (item.id === q.id ? res.question : item)));
      notify(
        nextLocked
          ? isAr
            ? 'تم تثبيت ترتيب اختيارات هذا السؤال'
            : 'Option order locked for this question'
          : isAr
          ? 'تم السماح بترتيب اختيارات هذا السؤال عشوائياً'
          : 'Option shuffling enabled for this question',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
      loadWorkspace();
    }
  };

  const handleDuplicateQuestion = async (q: Question) => {
    if (!activeExam || activeExam.isLocked) return;
    try {
      const { id: _oldId, createdAt: _c, updatedAt: _u, ...rest } = q;
      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          ...rest,
          examId: activeExam.id,
          sectionId: q.sectionId || activeExam.sections[0]?.id,
          orderIndex: activeExamQuestions.length,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(isAr ? 'تم تكرار السؤال داخل المجلد بنقرة واحدة' : 'Question duplicated inside folder', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Duplicate failed', 'error');
    }
  };

  const handleMoveQuestionSection = async (q: Question, nextSectionId: string) => {
    if (!activeExam || activeExam.isLocked || q.sectionId === nextSectionId) return;
    setAllQuestions((prev) => prev.map((item) => (item.id === q.id ? { ...item, sectionId: nextSectionId } : item)));
    try {
      const res = await apiFetch<{ question: Question }>(`/api/questions/${q.id}`, {
        method: 'PUT',
        body: JSON.stringify({ sectionId: nextSectionId }),
      });
      setAllQuestions((prev) => prev.map((item) => (item.id === q.id ? res.question : item)));
      notify(isAr ? 'تم نقل السؤال إلى القسم المحدد' : 'Question moved to section', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Move failed', 'error');
      loadWorkspace();
    }
  };

  const openFolderEditDrawer = (exam: ExamFolder) => {
    if (exam.isLocked) return;
    setEditFolderTitle(exam.title);
    setEditFolderSubject(exam.subject);
    setEditFolderGrade(exam.gradeLevel);
    setEditFolderDuration(exam.durationMinutes);
    setEditFolderTotalMarks(exam.totalMarks);
    setEditFolderLang(exam.language);
    setEditFolderColor(exam.folderColor || '#1d4ed8');
    setEditFolderDesc(exam.description || '');
    setEditFolderSections(
      exam.sections.length > 0
        ? [...exam.sections]
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map((s) => ({ id: s.id, title: s.title, instructions: s.instructions }))
        : [{ id: `sec_${Date.now()}`, title: exam.language === 'en' ? 'Section I' : 'القسم الأول' }]
    );
    setFolderEditOpen(true);
  };

  const handleSaveFolderMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam || activeExam.isLocked) return;
    if (!editFolderTitle.trim()) {
      notify(isAr ? 'يرجى كتابة عنوان الامتحان.' : 'Exam title is required.', 'error');
      return;
    }
    const preparedSections = editFolderSections.map((sec, idx) => ({
      id: sec.id || `sec_${Date.now()}_${idx}`,
      title: sec.title.trim() || (editFolderLang === 'en' ? `Section ${idx + 1}` : `القسم ${idx + 1}`),
      instructions: sec.instructions?.trim() || undefined,
      orderIndex: idx,
    }));
    if (preparedSections.length === 0) {
      notify(isAr ? 'يجب وجود قسم واحد على الأقل.' : 'At least one section is required.', 'error');
      return;
    }

    setSavingFolderMeta(true);
    try {
      const res = await apiFetch<{ exam: ExamFolder }>(`/api/exams/${activeExam.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editFolderTitle.trim(),
          subject: editFolderSubject.trim(),
          gradeLevel: editFolderGrade.trim(),
          durationMinutes: Math.max(5, Number(editFolderDuration) || 60),
          totalMarks: Math.max(1, Number(editFolderTotalMarks) || 50),
          language: editFolderLang,
          folderColor: editFolderColor,
          description: editFolderDesc.trim(),
          sections: preparedSections,
        }),
      });
      const validSecIds = new Set(preparedSections.map((s) => s.id));
      const fallbackSecId = preparedSections[0].id;
      const orphanedQs = activeExamQuestions.filter((q) => q.sectionId && !validSecIds.has(q.sectionId));
      for (const oq of orphanedQs) {
        const qRes = await apiFetch<{ question: Question }>(`/api/questions/${oq.id}`, {
          method: 'PUT',
          body: JSON.stringify({ sectionId: fallbackSecId }),
        });
        setAllQuestions((prev) => prev.map((item) => (item.id === oq.id ? qRes.question : item)));
      }
      setExams((prev) => prev.map((item) => (item.id === activeExam.id ? res.exam : item)));
      setFolderSectionFilter('all');
      setFolderEditOpen(false);
      notify(isAr ? 'تم حفظ تعديلات المجلد والأقسام بنجاح' : 'Folder details & sections updated', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Folder update failed', 'error');
    } finally {
      setSavingFolderMeta(false);
    }
  };

  const handleDistributeMarksEqually = async () => {
    if (!activeExam || activeExam.isLocked || activeExamQuestions.length === 0) return;
    const total = Number(activeExam.totalMarks) || 0;
    const n = activeExamQuestions.length;
    if (total <= 0) return;

    const totalHalfUnits = Math.round(total * 2);
    const baseHalf = Math.max(1, Math.floor(totalHalfUnits / n));
    const remHalf = totalHalfUnits - baseHalf * n;

    setAuditBusy(true);
    try {
      const updatedMap = new Map<string, Question>();
      for (let i = 0; i < n; i++) {
        const q = activeExamQuestions[i];
        const halfUnits = baseHalf + (i < remHalf ? 1 : 0);
        const targetMark = Math.max(0.5, halfUnits / 2);
        if (Number(q.marks) !== targetMark) {
          const res = await apiFetch<{ question: Question }>(`/api/questions/${q.id}`, {
            method: 'PUT',
            body: JSON.stringify({ marks: targetMark }),
          });
          updatedMap.set(q.id, res.question);
        }
      }
      if (updatedMap.size > 0) {
        setAllQuestions((prev) => prev.map((item) => updatedMap.get(item.id) || item));
      }
      notify(
        isAr
          ? `تم توزيع ${total} درجة بالتساوي على ${n} أسئلة`
          : `Distributed ${total} marks evenly across ${n} questions`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Mark distribution failed', 'error');
      loadWorkspace();
    } finally {
      setAuditBusy(false);
    }
  };

  const handleToggleFolderQSelection = (qId: string) => {
    setBulkDeleteConfirm(false);
    setSelectedFolderQIds((prev) => (prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]));
  };

  const handleBulkMoveFolderQuestions = async () => {
    if (!activeExam || activeExam.isLocked || selectedFolderQIds.length === 0) return;
    const targetSecId = bulkTargetSectionId || activeExam.sections[0]?.id;
    if (!targetSecId) return;

    setFolderBulkBusy(true);
    try {
      const updatedMap = new Map<string, Question>();
      for (const qId of selectedFolderQIds) {
        const res = await apiFetch<{ question: Question }>(`/api/questions/${qId}`, {
          method: 'PUT',
          body: JSON.stringify({ sectionId: targetSecId }),
        });
        updatedMap.set(qId, res.question);
      }
      setAllQuestions((prev) => prev.map((item) => updatedMap.get(item.id) || item));
      setSelectedFolderQIds([]);
      notify(isAr ? 'تم نقل الأسئلة المحددة إلى القسم المختار' : 'Selected questions moved to section', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk move failed', 'error');
      loadWorkspace();
    } finally {
      setFolderBulkBusy(false);
    }
  };

  const handleBulkSetFolderMarks = async () => {
    if (!activeExam || activeExam.isLocked || selectedFolderQIds.length === 0) return;
    const nextMarks = Math.max(0.5, Math.round((Number(bulkFixedMarks) || 1) * 2) / 2);

    setFolderBulkBusy(true);
    try {
      const updatedMap = new Map<string, Question>();
      for (const qId of selectedFolderQIds) {
        const res = await apiFetch<{ question: Question }>(`/api/questions/${qId}`, {
          method: 'PUT',
          body: JSON.stringify({ marks: nextMarks }),
        });
        updatedMap.set(qId, res.question);
      }
      setAllQuestions((prev) => prev.map((item) => updatedMap.get(item.id) || item));
      setSelectedFolderQIds([]);
      notify(
        isAr ? `تم توحيد درجة الأسئلة المحددة إلى ${nextMarks}` : `Updated selected question marks to ${nextMarks}`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk marks update failed', 'error');
      loadWorkspace();
    } finally {
      setFolderBulkBusy(false);
    }
  };

  const handleBulkDeleteFolderQuestions = async () => {
    if (!activeExam || activeExam.isLocked || selectedFolderQIds.length === 0) return;
    setFolderBulkBusy(true);
    try {
      const toDelete = new Set(selectedFolderQIds);
      for (const qId of selectedFolderQIds) {
        await apiFetch(`/api/questions/${qId}`, { method: 'DELETE' });
      }
      setAllQuestions((prev) => prev.filter((item) => !toDelete.has(item.id)));
      setSelectedFolderQIds([]);
      setBulkDeleteConfirm(false);
      notify(isAr ? `تم حذف ${toDelete.size} أسئلة من المجلد` : `Deleted ${toDelete.size} questions`, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk delete failed', 'error');
      loadWorkspace();
    } finally {
      setFolderBulkBusy(false);
    }
  };

  const handleQuickInlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam || activeExam.isLocked) return;
    const stemTrimmed = quickStem.trim();
    if (!stemTrimmed) {
      notify(isAr ? 'اكتب نص السؤال أولاً.' : 'Please enter question text.', 'error');
      return;
    }
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const targetSecId =
      quickSectionId && activeExam.sections.some((s) => s.id === quickSectionId)
        ? quickSectionId
        : folderSectionFilter !== 'all'
        ? folderSectionFilter
        : activeExam.sections[0]?.id || 'default';

    let payload: Partial<Question> = {
      examId: activeExam.id,
      sectionId: targetSecId,
      orderIndex: activeExamQuestions.length,
      type: quickType,
      stemHtml: `<p>${esc(stemTrimmed)}</p>`,
      marks: Math.max(0.5, Number(quickMarks) || 2),
      difficulty: 'medium',
      bloomLevel: 'understand',
      subject: activeExam.subject,
      gradeLevel: activeExam.gradeLevel,
      language: activeExam.language,
      tags: [],
    };

    if (quickType === 'mcq_single') {
      const cleaned = quickOpts.map((o) => o.trim()).filter(Boolean);
      if (cleaned.length < 2) {
        notify(isAr ? 'أدخل اختيارين على الأقل للسؤال.' : 'Enter at least 2 options.', 'error');
        return;
      }
      const corrIdx = Math.min(quickCorrectOptIdx, cleaned.length - 1);
      const opts = cleaned.map((text, idx) => ({
        id: `qopt_${Date.now()}_${idx}`,
        textHtml: `<p>${esc(text)}</p>`,
        isCorrect: idx === corrIdx,
      }));
      payload = {
        ...payload,
        options: opts,
        modelAnswerHtml: `<p>${esc(cleaned[corrIdx])}</p>`,
      };
    } else if (quickType === 'true_false') {
      payload = {
        ...payload,
        correctBoolean: quickTfCorrect,
        modelAnswerHtml: `<p>${quickTfCorrect ? (activeExam.language === 'en' ? 'True' : 'صح') : activeExam.language === 'en' ? 'False' : 'خطأ'}</p>`,
      };
    } else {
      const ans = quickEssayAns.trim();
      if (!ans) {
        notify(isAr ? 'أدخل الإجابة النموذجية للسؤال المقالي.' : 'Model answer is required.', 'error');
        return;
      }
      payload = {
        ...payload,
        answerSpaceLines: 3,
        modelAnswerHtml: `<p>${esc(ans)}</p>`,
      };
    }

    setQuickSaving(true);
    try {
      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      setQuickStem('');
      setQuickOpts(['', '', '', '']);
      setQuickEssayAns('');
      notify(isAr ? 'تمت إضافة السؤال فورياً إلى المجلد' : 'Quick question added to exam folder', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Quick add failed', 'error');
    } finally {
      setQuickSaving(false);
    }
  };

  const handleToggleBankSelection = (qId: string) => {
    setSelectedBankIds((prev) => (prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]));
  };

  const handleBatchImportSelectedToExam = async () => {
    const targetId = view === 'import_from_bank' && activeExam ? activeExam.id : bankBatchTargetExamId;
    if (!targetId) {
      notify(isAr ? 'اختر مجلد الامتحان المستهدف أولاً.' : 'Select a target exam folder first.', 'error');
      return;
    }
    const targetExam = exams.find((e) => e.id === targetId);
    if (!targetExam || targetExam.isLocked) {
      notify(isAr ? 'المجلد المستهدف غير متاح أو مقفول حالياً.' : 'Target folder unavailable or locked.', 'error');
      return;
    }
    const chosen = allQuestions.filter((q) => selectedBankIds.includes(q.id));
    if (chosen.length === 0) return;

    setBankBatchBusy(true);
    try {
      const baseOrder = allQuestions.filter((q) => q.examId === targetExam.id).length;
      const items = chosen.map((q, idx) => {
        const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = q;
        return {
          ...rest,
          examId: targetExam.id,
          sectionId: targetExam.sections[0]?.id,
          orderIndex: baseOrder + idx,
        };
      });
      const res = await apiFetch<{ questions: Question[] }>('/api/questions/bulk', {
        method: 'POST',
        body: JSON.stringify({ examId: targetExam.id, items }),
      });
      setAllQuestions((prev) => [...prev, ...(res.questions || [])]);
      setSelectedBankIds([]);
      notify(
        isAr
          ? `تم استيراد ${res.questions?.length || chosen.length} أسئلة دفعة واحدة إلى «${targetExam.title}»`
          : `Batch imported ${res.questions?.length || chosen.length} questions to "${targetExam.title}"`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Batch import failed', 'error');
    } finally {
      setBankBatchBusy(false);
    }
  };

  const handleExportTeacherBackup = async () => {
    setBackupBusy(true);
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/teacher/export-backup', {
        headers,
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to export teacher backup.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `examstore_my_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify(isAr ? 'تم تنزيل النسخة الاحتياطية الخاصة بحسابك بنجاح' : 'Personal backup downloaded successfully', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup export failed', 'error');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportTeacherBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupBusy(true);
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const res = await apiFetch<{
        importedExams: number;
        importedQuestions: number;
        importedShapes: number;
        importedPhysicsShapes?: number;
      }>('/api/teacher/import-backup', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      await loadWorkspace();
      notify(
        isAr
          ? `تم استيراد ${res.importedExams} مجلد و${res.importedQuestions} سؤالاً و${res.importedShapes} شكلاً هندسياً${
              res.importedPhysicsShapes ? ` و${res.importedPhysicsShapes} مخططاً فيزيائياً` : ''
            }`
          : `Imported ${res.importedExams} folders, ${res.importedQuestions} questions, ${res.importedShapes} geometry & ${
              res.importedPhysicsShapes || 0
            } physics diagrams`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup import failed', 'error');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: typeof user }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          institution: profileInstitution,
          specialization: profileSpec,
          phone: profilePhone,
          preferredLanguage: language,
        }),
      });
      if (res.user) setUser(res.user);
      notify(isAr ? 'تم تحديث بيانات الملف الشخصي' : 'Profile updated', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleMockCheckout = async (planId: string) => {
    try {
      const res = await apiFetch<{ purchase: Purchase; user: typeof user }>('/api/billing/mock-checkout', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      });
      if (res.user) setUser(res.user);
      setPurchases((prev) => [res.purchase, ...prev]);
      notify(isAr ? 'تم تفعيل الباقة بنجاح (دفع تجريبي)' : 'Plan activated (Mock Checkout)', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Checkout failed', 'error');
    }
  };

  const filteredBank = allQuestions.filter((q) => {
    if (view === 'bank' && activeBankId) {
      if (q.bankId !== activeBankId) return false;
    } else if (importBankFilterId === 'unassigned') {
      if (q.bankId) return false;
    } else if (importBankFilterId !== 'all') {
      if (q.bankId !== importBankFilterId) return false;
    }
    if (bankTypeFilter !== 'all' && q.type !== bankTypeFilter) return false;
    if (bankDiffFilter !== 'all' && q.difficulty !== bankDiffFilter) return false;
    if (bankBloomFilter !== 'all' && q.bloomLevel !== bankBloomFilter) return false;
    if (bankVisualFilter === 'geometry' && !q.geometryScene && !q.geometryShapeId) return false;
    if (bankVisualFilter === 'physics' && !q.physicsScene && !q.physicsShapeId) return false;
    if (bankVisualFilter === 'chemistry' && !q.chemistryScene && !q.chemistryShapeId) return false;
    if (bankVisualFilter === 'algebra' && !q.algebraScene && !q.algebraShapeId) return false;
    if (bankVisualFilter === 'image' && (!q.imageUrl || q.geometryScene || q.physicsScene || q.chemistryScene || q.algebraScene)) return false;
    if (bankVisualFilter === 'text' && (q.geometryScene || q.physicsScene || q.chemistryScene || q.algebraScene || q.imageUrl)) return false;
    if (bankSearch.trim()) {
      const term = bankSearch.trim().toLowerCase();
      const hay = `${q.stemHtml} ${q.modelAnswerHtml || ''} ${q.subject} ${q.tags.join(' ')} ${q.gradeLevel}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const currentPlan = plans.find((p) => p.id === user?.planId);
  const installedSlugs = user?.installedLibraries || [];
  const hasPlaneGeometry = installedSlugs.includes('plane_geometry');
  const hasPhysicsStudio = installedSlugs.includes('physics_circuits');
  const hasChemStudio = installedSlugs.includes('chemistry_organic');
  const hasAlgebraStudio = installedSlugs.includes('algebra_studio');
  const hasBookletsStudio = installedSlugs.includes('booklets_studio');

  const installedPullSources = [
    {
      slug: 'plane_geometry',
      nameAr: 'مختبر الهندسة المستوية',
      nameEn: 'Plane Geometry Lab',
      studioView: 'geometry_studio' as TeacherView,
    },
    {
      slug: 'physics_circuits',
      nameAr: 'مختبر الفيزياء والدوائر',
      nameEn: 'Physics & Circuits Lab',
      studioView: 'physics_studio' as TeacherView,
    },
    {
      slug: 'chemistry_organic',
      nameAr: 'مختبر الكيمياء والتفاعلات',
      nameEn: 'Organic Chemistry & Reactions',
      studioView: 'chemistry_studio' as TeacherView,
    },
    {
      slug: 'algebra_studio',
      nameAr: 'مختبر الجبر الشامل',
      nameEn: 'Complete Algebra Lab',
      studioView: 'algebra_studio' as TeacherView,
    },
  ].filter((src) => installedSlugs.includes(src.slug));

  const loadLibraryPullItems = useCallback(
    async (slug: string) => {
      if (slug !== 'plane_geometry' && slug !== 'physics_circuits' && slug !== 'chemistry_organic' && slug !== 'algebra_studio') return;
      setLibraryShapesLoading(true);
      try {
        if (slug === 'plane_geometry') {
          const res = await apiFetch<{ shapes: PlaneGeometryShapeRecord[] }>('/api/geometry-shapes');
          setLibraryShapes(res.shapes || []);
        } else if (slug === 'physics_circuits') {
          const res = await apiFetch<{ shapes: PhysicsDiagramRecord[] }>('/api/physics-shapes');
          setLibraryPhysicsShapes(res.shapes || []);
        } else if (slug === 'chemistry_organic') {
          const res = await apiFetch<{ shapes: ChemistryDiagramRecord[] }>('/api/chemistry-shapes');
          setLibraryChemistryShapes(res.shapes || []);
        } else {
          const res = await apiFetch<{ shapes: AlgebraDiagramRecord[] }>('/api/algebra-shapes');
          setLibraryAlgebraShapes(res.shapes || []);
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to load library items', 'error');
      } finally {
        setLibraryShapesLoading(false);
      }
    },
    [apiFetch, notify]
  );

  useEffect(() => {
    if (
      (view === 'import_from_bank' || view === 'bank') &&
      (importSource === 'plane_geometry' || importSource === 'physics_circuits' || importSource === 'chemistry_organic' || importSource === 'algebra_studio')
    ) {
      loadLibraryPullItems(importSource);
    }
  }, [view, importSource, loadLibraryPullItems]);

  const resolvePullDestination = (explicitTargetId?: string | null) => {
    if (view === 'import_from_bank') {
      return { resolvedExam: activeExam, resolvedBankId: undefined as string | undefined };
    }
    if (explicitTargetId && explicitTargetId.startsWith('bank:')) {
      return { resolvedExam: null, resolvedBankId: explicitTargetId.slice(5) };
    }
    if (explicitTargetId && explicitTargetId !== 'bank') {
      return {
        resolvedExam: exams.find((e) => e.id === explicitTargetId) || null,
        resolvedBankId: undefined as string | undefined,
      };
    }
    return {
      resolvedExam: null,
      resolvedBankId: activeBankId || questionBanks[0]?.id || undefined,
    };
  };

  const handleImportGeometryShapeToExam = async (
    shape: PlaneGeometryShapeRecord,
    explicitTargetId?: string | null
  ) => {
    const { resolvedExam, resolvedBankId } = resolvePullDestination(explicitTargetId);

    if (resolvedExam?.isLocked) {
      notify(isAr ? 'مجلد الامتحان مقفول حالياً.' : 'Target exam folder is locked.', 'error');
      return;
    }
    if (view === 'import_from_bank' && !resolvedExam) return;
    if (!resolvedExam && !resolvedBankId && user?.preferences?.requireBankSelection !== false) {
      notify(
        isAr
          ? 'يرجى إنشاء بنك أسئلة أو اختيار بنك محدد أولاً لحفظ السؤال بداخله.'
          : 'Please create or select a specific Question Bank first.',
        'error'
      );
      return;
    }

    setImportingShapeId(shape.id);
    try {
      let previewPng = shape.previewPngUrl || shape.previewImageUrl || '';
      if (!previewPng) {
        try {
          previewPng = (await renderGeometrySceneToPngDataUrl(shape.scene)) || '';
        } catch {
          previewPng = '';
        }
      }
      const safeShapeTitle = shape.title
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      const resolvedBankObj = resolvedBankId ? questionBanks.find((b) => b.id === resolvedBankId) : undefined;
      const targetLang =
        resolvedExam?.language ||
        resolvedBankObj?.language ||
        user?.preferences?.defaultExamLanguage ||
        user?.preferredLanguage ||
        'ar';
      const isExamEn = targetLang === 'en';
      const defaultQType = user?.preferences?.librarySettings?.plane_geometry?.defaultQuestionType || 'mathematics';
      const stemHtml = isExamEn
        ? `<p>In the given geometric figure (<strong>${safeShapeTitle}</strong>), determine the required measure with steps.</p>`
        : `<p>في الشكل الهندسي المقابل (<strong>${safeShapeTitle}</strong>): أوجد المطلوب مع توضيح خطوات الحل والبرهان.</p>`;
      const modelAnswerHtml = isExamEn
        ? `<p>Apply the geometric properties corresponding to <strong>${safeShapeTitle}</strong>.</p>`
        : `<p>يُحل وفق النظريات والخصائص الهندسية للشكل (${safeShapeTitle}).</p>`;

      const orderIdx = resolvedExam
        ? allQuestions.filter((q) => q.examId === resolvedExam.id).length
        : allQuestions.length;

      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          examId: resolvedExam?.id,
          bankId: resolvedExam ? undefined : resolvedBankId,
          sectionId: resolvedExam?.sections[0]?.id,
          orderIndex: orderIdx,
          type: defaultQType,
          marks: user?.preferences?.defaultMarksPerQuestion || 5,
          difficulty: 'medium',
          bloomLevel: 'apply',
          subject: resolvedExam?.subject || shape.category || (isExamEn ? 'Mathematics' : 'الرياضيات والهندسة'),
          gradeLevel: resolvedExam?.gradeLevel || '',
          language: targetLang,
          tags: [shape.category || (isExamEn ? 'Plane Geometry' : 'هندسة مستوية'), shape.title].filter(Boolean),
          stemHtml,
          modelAnswerHtml,
          geometryShapeId: shape.id,
          geometryScene: shape.scene,
          imageUrl: previewPng || undefined,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(
        resolvedExam
          ? isAr
            ? `تم إدراج الشكل «${shape.title}» كسؤال داخل «${resolvedExam.title}»`
            : `Inserted "${shape.title}" into "${resolvedExam.title}"`
          : isAr
          ? `تمت إضافة الشكل «${shape.title}» كسؤال إلى بنك الأسئلة`
          : `Added "${shape.title}" as a question in your Bank`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImportingShapeId(null);
    }
  };

  const handleImportPhysicsShapeToExam = async (
    shape: PhysicsDiagramRecord,
    explicitTargetId?: string | null
  ) => {
    const { resolvedExam, resolvedBankId } = resolvePullDestination(explicitTargetId);

    if (resolvedExam?.isLocked) {
      notify(isAr ? 'مجلد الامتحان مقفول حالياً.' : 'Target exam folder is locked.', 'error');
      return;
    }
    if (view === 'import_from_bank' && !resolvedExam) return;
    if (!resolvedExam && !resolvedBankId && user?.preferences?.requireBankSelection !== false) {
      notify(
        isAr
          ? 'يرجى إنشاء بنك أسئلة أو اختيار بنك محدد أولاً لحفظ السؤال بداخله.'
          : 'Please create or select a specific Question Bank first.',
        'error'
      );
      return;
    }

    setImportingShapeId(shape.id);
    try {
      let previewPng = shape.previewPngUrl || '';
      if (!previewPng) {
        try {
          previewPng = (await renderPhysicsSceneToPngDataUrl(shape.scene)) || '';
        } catch {
          previewPng = '';
        }
      }
      const safeShapeTitle = shape.title
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      const resolvedBankObj = resolvedBankId ? questionBanks.find((b) => b.id === resolvedBankId) : undefined;
      const targetLang =
        resolvedExam?.language ||
        resolvedBankObj?.language ||
        user?.preferences?.defaultExamLanguage ||
        user?.preferredLanguage ||
        'ar';
      const isExamEn = targetLang === 'en';
      const defaultQType = user?.preferences?.librarySettings?.physics_circuits?.defaultQuestionType || 'word_problem';
      const stemHtml = isExamEn
        ? `<p>In the schematic shown (<strong>${safeShapeTitle}</strong>), analyze the system and calculate the required physical quantities.</p>`
        : `<p>في المخطط الفيزيائي المقابل (<strong>${safeShapeTitle}</strong>): احسب القيم المطلوبة موضحاً خطوات الحل والقوانين الفيزيائية.</p>`;
      const modelAnswerHtml = isExamEn
        ? `<p>Solved using the physical laws governing <strong>${safeShapeTitle}</strong>.</p>`
        : `<p>يُحل وفق القوانين الفيزيائية الخاصة بمخطط (${safeShapeTitle}).</p>`;

      const orderIdx = resolvedExam
        ? allQuestions.filter((q) => q.examId === resolvedExam.id).length
        : allQuestions.length;

      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          examId: resolvedExam?.id,
          bankId: resolvedExam ? undefined : resolvedBankId,
          sectionId: resolvedExam?.sections[0]?.id,
          orderIndex: orderIdx,
          type: defaultQType,
          marks: user?.preferences?.defaultMarksPerQuestion || 5,
          difficulty: 'medium',
          bloomLevel: 'apply',
          subject: resolvedExam?.subject || shape.category || (isExamEn ? 'Physics' : 'الفيزياء'),
          gradeLevel: resolvedExam?.gradeLevel || '',
          language: targetLang,
          tags: [shape.category || (isExamEn ? 'Physics' : 'فيزياء'), shape.title].filter(Boolean),
          stemHtml,
          modelAnswerHtml,
          physicsShapeId: shape.id,
          physicsScene: shape.scene,
          imageUrl: previewPng || undefined,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(
        resolvedExam
          ? isAr
            ? `تم إدراج المخطط «${shape.title}» كسؤال داخل «${resolvedExam.title}»`
            : `Inserted "${shape.title}" into "${resolvedExam.title}"`
          : isAr
          ? `تمت إضافة المخطط «${shape.title}» كسؤال إلى بنك الأسئلة`
          : `Added "${shape.title}" as a question in your Bank`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImportingShapeId(null);
    }
  };

  const handleImportChemistryShapeToExam = async (
    shape: ChemistryDiagramRecord,
    explicitTargetId?: string | null
  ) => {
    const { resolvedExam, resolvedBankId } = resolvePullDestination(explicitTargetId);

    if (resolvedExam?.isLocked) {
      notify(isAr ? 'مجلد الامتحان مقفول حالياً.' : 'Target exam folder is locked.', 'error');
      return;
    }
    if (view === 'import_from_bank' && !resolvedExam) return;
    if (!resolvedExam && !resolvedBankId && user?.preferences?.requireBankSelection !== false) {
      notify(
        isAr
          ? 'يرجى إنشاء بنك أسئلة أو اختيار بنك محدد أولاً لحفظ السؤال بداخله.'
          : 'Please create or select a specific Question Bank first.',
        'error'
      );
      return;
    }

    setImportingShapeId(shape.id);
    try {
      let previewPng = shape.previewPngUrl || '';
      if (!previewPng) {
        try {
          previewPng = (await renderChemistrySceneToPngDataUrl(shape.scene)) || '';
        } catch {
          previewPng = '';
        }
      }
      const safeShapeTitle = shape.title
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      const resolvedBankObj = resolvedBankId ? questionBanks.find((b) => b.id === resolvedBankId) : undefined;
      const targetLang =
        resolvedExam?.language ||
        resolvedBankObj?.language ||
        user?.preferences?.defaultExamLanguage ||
        user?.preferredLanguage ||
        'ar';
      const isExamEn = targetLang === 'en';
      const defaultQType = user?.preferences?.librarySettings?.chemistry_organic?.defaultQuestionType || 'equations';
      const stemHtml = isExamEn
        ? `<p>Examine the chemical structure / reaction shown (<strong>${safeShapeTitle}</strong>), then write its systematic IUPAC name or complete the reaction.</p>`
        : `<p>ادرس الصيغة البنائية أو التفاعل الكيميائي المقابل (<strong>${safeShapeTitle}</strong>)، ثم اكتب الاسم العلمي أو أكمل ناتج التفاعل.</p>`;
      const modelAnswerHtml = isExamEn
        ? `<p>Analyzed according to structural nomenclature and reaction rules for <strong>${safeShapeTitle}</strong>.</p>`
        : `<p>يُجاب وفق قواعد التسمية العضوية وموازنة التفاعلات الخاصة بـ (${safeShapeTitle}).</p>`;

      const orderIdx = resolvedExam
        ? allQuestions.filter((q) => q.examId === resolvedExam.id).length
        : allQuestions.length;

      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          examId: resolvedExam?.id,
          bankId: resolvedExam ? undefined : resolvedBankId,
          sectionId: resolvedExam?.sections[0]?.id,
          orderIndex: orderIdx,
          type: defaultQType,
          marks: user?.preferences?.defaultMarksPerQuestion || 5,
          difficulty: 'medium',
          bloomLevel: 'apply',
          subject: resolvedExam?.subject || shape.category || (isExamEn ? 'Chemistry' : 'الكيمياء'),
          gradeLevel: resolvedExam?.gradeLevel || '',
          language: targetLang,
          tags: [shape.category || (isExamEn ? 'Chemistry' : 'كيمياء'), shape.title].filter(Boolean),
          stemHtml,
          modelAnswerHtml,
          chemistryShapeId: shape.id,
          chemistryScene: shape.scene,
          imageUrl: previewPng || undefined,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(
        resolvedExam
          ? isAr
            ? `تم إدراج البنية «${shape.title}» كسؤال داخل «${resolvedExam.title}»`
            : `Inserted "${shape.title}" into "${resolvedExam.title}"`
          : isAr
          ? `تمت إضافة البنية «${shape.title}» كسؤال إلى بنك الأسئلة`
          : `Added "${shape.title}" as a question in your Bank`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImportingShapeId(null);
    }
  };

  const handleImportAlgebraShapeToExam = async (
    shape: AlgebraDiagramRecord,
    explicitTargetId?: string | null
  ) => {
    const { resolvedExam, resolvedBankId } = resolvePullDestination(explicitTargetId);

    if (resolvedExam?.isLocked) {
      notify(isAr ? 'مجلد الامتحان مقفول ولا يمكن الإضافة إليه.' : 'Exam folder is locked.', 'error');
      return;
    }
    if (!resolvedExam && !resolvedBankId && user?.preferences?.requireBankSelection !== false) {
      notify(
        isAr
          ? 'يرجى إنشاء بنك أسئلة أو اختيار بنك محدد أولاً لحفظ السؤال بداخله.'
          : 'Please create or select a specific Question Bank first.',
        'error'
      );
      return;
    }
    setImportingShapeId(shape.id);
    try {
      let previewPng = shape.previewPngUrl || '';
      if (!previewPng) {
        try {
          previewPng = (await renderAlgebraSceneToPngDataUrl(shape.scene)) || '';
        } catch {
          previewPng = '';
        }
      }
      const safeShapeTitle = shape.title
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      const resolvedBankObj = resolvedBankId ? questionBanks.find((b) => b.id === resolvedBankId) : undefined;
      const targetLang =
        resolvedExam?.language ||
        resolvedBankObj?.language ||
        user?.preferences?.defaultExamLanguage ||
        user?.preferredLanguage ||
        'ar';
      const isExamEn = targetLang === 'en';
      const defaultQType = user?.preferences?.librarySettings?.algebra_studio?.defaultQuestionType || 'mathematics';
      const stemHtml = isExamEn
        ? `<p>Study the algebraic diagram shown (<strong>${safeShapeTitle}</strong>), then determine the required solution set, intercepts, roots, or algebraic values.</p>`
        : `<p>ادرس الشكل الجبري المقابل (<strong>${safeShapeTitle}</strong>)، ثم أوجد مجموعة الحل أو الجذور أو القيم الجبرية المطلوبة.</p>`;
      const modelAnswerHtml = isExamEn
        ? `<p>Solved using the algebraic properties, equations, and coordinates shown for <strong>${safeShapeTitle}</strong>.</p>`
        : `<p>يُجاب وفق المعادلة والخواص الجبرية والإحداثيات الموضحة لـ (${safeShapeTitle}).</p>`;

      const orderIdx = resolvedExam
        ? allQuestions.filter((q) => q.examId === resolvedExam.id).length
        : allQuestions.length;

      const res = await apiFetch<{ question: Question }>('/api/questions', {
        method: 'POST',
        body: JSON.stringify({
          examId: resolvedExam?.id,
          bankId: resolvedExam ? undefined : resolvedBankId,
          sectionId: resolvedExam?.sections[0]?.id,
          orderIndex: orderIdx,
          type: defaultQType,
          marks: user?.preferences?.defaultMarksPerQuestion || 5,
          difficulty: 'medium',
          bloomLevel: 'apply',
          subject: resolvedExam?.subject || shape.category || (isExamEn ? 'Mathematics' : 'الرياضيات'),
          gradeLevel: resolvedExam?.gradeLevel || '',
          language: targetLang,
          tags: [shape.category || (isExamEn ? 'Mathematics' : 'رياضيات'), shape.title].filter(Boolean),
          stemHtml,
          modelAnswerHtml,
          algebraShapeId: shape.id,
          algebraScene: shape.scene,
          imageUrl: previewPng || undefined,
        }),
      });
      setAllQuestions((prev) => [...prev, res.question]);
      notify(
        resolvedExam
          ? isAr
            ? `تم إدراج الرسم البياني «${shape.title}» كسؤال داخل «${resolvedExam.title}»`
            : `Inserted "${shape.title}" into "${resolvedExam.title}"`
          : isAr
          ? `تمت إضافة الرسم «${shape.title}» كسؤال إلى بنك الأسئلة`
          : `Added "${shape.title}" as a question in your Bank`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImportingShapeId(null);
    }
  };

  const navItems: Array<{ id: TeacherView; labelAr: string; labelEg: string; labelEn: string; icon: React.ReactNode }> = [
    { id: 'overview', labelAr: 'الصفحة الرئيسية', labelEg: 'الرئيسية', labelEn: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'folders', labelAr: 'مجلدات الامتحانات', labelEg: 'فولدرات الامتحانات', labelEn: 'Exam Folders', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'bank', labelAr: 'بنوك الأسئلة', labelEg: 'بنوك الأسئلة', labelEn: 'Question Banks', icon: <Database className="w-4 h-4" /> },
    { id: 'libraries_store', labelAr: 'متجر المكتبات والإضافات', labelEg: 'متجر المكتبات والإضافات', labelEn: 'Add-on Libraries Store', icon: <Store className="w-4 h-4" /> },
    ...(hasPlaneGeometry
      ? [
          {
            id: 'geometry_studio' as TeacherView,
            labelAr: 'مختبر الهندسة المستوية',
            labelEg: 'معمل الهندسة المستوية',
            labelEn: 'Plane Geometry Lab',
            icon: <LibraryIcon lib={{ slug: 'plane_geometry', iconName: 'Compass' }} className="w-4 h-4" />,
          },
        ]
      : []),
    ...(hasPhysicsStudio
      ? [
          {
            id: 'physics_studio' as TeacherView,
            labelAr: 'مختبر الفيزياء والدوائر',
            labelEg: 'معمل الفيزياء والدوائر',
            labelEn: 'Physics & Circuits Lab',
            icon: <LibraryIcon lib={{ slug: 'physics_circuits', iconName: 'Cpu' }} className="w-4 h-4" />,
          },
        ]
      : []),
    ...(hasChemStudio
      ? [
          {
            id: 'chemistry_studio' as TeacherView,
            labelAr: 'مختبر الكيمياء والتفاعلات',
            labelEg: 'معمل الكيمياء والتفاعلات',
            labelEn: 'Organic Chemistry Lab',
            icon: <LibraryIcon lib={{ slug: 'chemistry_organic', iconName: 'FlaskConical' }} className="w-4 h-4" />,
          },
        ]
      : []),
    ...(hasAlgebraStudio
      ? [
          {
            id: 'algebra_studio' as TeacherView,
            labelAr: 'مختبر الجبر الشامل',
            labelEg: 'معمل الجبر الشامل',
            labelEn: 'Complete Algebra Lab',
            icon: <LibraryIcon lib={{ slug: 'algebra_studio', iconName: 'Calculator' }} className="w-4 h-4" />,
          },
        ]
      : []),
    ...(hasBookletsStudio
      ? [
          {
            id: 'booklets_studio' as TeacherView,
            labelAr: 'مكتبة المذكرات والملازم',
            labelEg: 'مكتبة المذكرات والملازم',
            labelEn: 'Booklets & Slides Library',
            icon: <LibraryIcon lib={{ slug: 'booklets_studio', iconName: 'BookOpen' }} className="w-4 h-4" />,
          },
        ]
      : []),
    { id: 'settings', labelAr: 'الإعدادات والتفضيلات', labelEg: 'الإعدادات والقوالب', labelEn: 'Presets & Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'billing', labelAr: 'الملف والاشتراك', labelEg: 'حسابك وباقتك', labelEn: 'Profile & Plan', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'guide', labelAr: 'دليل الاستخدام', labelEg: 'دليل الاستخدام', labelEn: 'User Guide', icon: <BookOpen className="w-4 h-4" /> },
  ];

  const CollapseRailIcon = isAr ? PanelRightClose : PanelLeftClose;
  const ExpandRailIcon = isAr ? PanelRightOpen : PanelLeftOpen;

  return (
    <div className="min-h-screen bg-[#F5F9FF] dark:bg-[#060C18] text-slate-900 dark:text-slate-100 flex">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#0A2558]/40 backdrop-blur-2xs lg:hidden"
        />
      )}

      {/* Floating Reopen Handle when Desktop Sidebar is Collapsed */}
      {desktopSidebarCollapsed && (
        <button
          type="button"
          onClick={() => setDesktopSidebarCollapsed(false)}
          title={isAr ? 'فرد القائمة الجانبية' : 'Expand Sidebar'}
          className="no-print hidden lg:flex fixed top-20 start-0 z-30 items-center gap-1.5 px-2.5 py-2.5 rounded-e-xl bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-xl text-[#0A2558] dark:text-white border border-s-0 border-blue-100/90 dark:border-blue-900/50 shadow-[0_10px_28px_-10px_rgba(11,76,230,0.3)] hover:border-[#0B4CE6] hover:text-[#0B4CE6] dark:hover:text-sky-300 transition-colors"
        >
          <ExpandRailIcon className="w-4 h-4 text-[#0B4CE6] dark:text-sky-400" />
          <span className="text-xs font-bold">{isAr ? 'القائمة' : 'Menu'}</span>
        </button>
      )}

      {/* Unified Sky-Blue / Cobalt Glassmorphic Navigation Rail */}
      <aside
        className={`no-print fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 start-0 z-40 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-xl text-[#0A2558] dark:text-slate-100 border-e border-blue-100/90 dark:border-blue-900/40 shadow-[8px_0_32px_-20px_rgba(11,76,230,0.12)] flex flex-col justify-between transition-all duration-200 shrink-0 ${
          sidebarOpen ? 'translate-x-0 w-72' : 'max-lg:-translate-x-full rtl:max-lg:translate-x-full w-72'
        } ${
          desktopSidebarCollapsed
            ? 'lg:w-0 lg:min-w-0 lg:overflow-hidden lg:border-0 lg:opacity-0 lg:pointer-events-none'
            : 'lg:w-72 lg:opacity-100'
        }`}
      >
        <div className="min-w-72 flex-1 overflow-y-auto">
          <div className="px-4 py-4 border-b border-blue-100/80 dark:border-blue-900/40 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2.5 font-bold text-[#0A2558] dark:text-white min-w-0"
            >
              <img
                src="/assets/aistudio/image_23b4a220.png"
                alt="Exam Store"
                className="w-9 h-9 object-contain bg-white p-1 rounded-xl border border-blue-100 dark:border-blue-800/60 shadow-sm shrink-0"
              />
              <div className="text-start leading-tight min-w-0">
                <span className="font-display block text-base font-extrabold truncate">Exam Store</span>
                <span className="text-xs font-semibold text-[#0B4CE6] dark:text-sky-400 block truncate">
                  {pickDialect(dialect, 'مساحة المعلم', 'حساب المعلم', 'Educator Workspace')}
                </span>
              </div>
            </button>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setDesktopSidebarCollapsed(true)}
                title={isAr ? 'طي القائمة الجانبية لتوسيع مساحة العمل' : 'Collapse Sidebar'}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-100 dark:border-blue-800/60 bg-[#F5F9FF] dark:bg-[#0F1C36] hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:border-[#0B4CE6]/50 text-[#0A2558] dark:text-sky-200 text-xs font-semibold transition-colors"
              >
                <CollapseRailIcon className="w-3.5 h-3.5 text-[#0B4CE6] dark:text-sky-400" />
                <span>{isAr ? 'طي' : 'Hide'}</span>
              </button>
              <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-[#0A2558] dark:text-slate-400 dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-950/60">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const isActive =
                view === item.id ||
                (item.id === 'folders' &&
                  [
                    'create_folder',
                    'folder_detail',
                    'template_designer',
                    'version_generator',
                    'objective_grader',
                    'master_preview',
                    'import_from_bank',
                    'bulk_import',
                  ].includes(view));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'bank') {
                      setActiveBankId(null);
                      setImportSource('bank');
                    }
                    setView(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#0B4CE6] hover:bg-[#083AB3] text-white font-semibold shadow-[0_8px_20px_-8px_rgba(11,76,230,0.45)]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F9FF] dark:hover:bg-[#0F1C36] hover:text-[#0A2558] dark:hover:text-white'
                  }`}
                >
                  <span className={isActive ? 'text-white' : 'text-blue-400 dark:text-blue-500'}>{item.icon}</span>
                  <span className="truncate">{pickDialect(dialect, item.labelAr, item.labelEg, item.labelEn)}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="min-w-72 p-4 border-t border-blue-100/80 dark:border-blue-900/40 space-y-3 text-sm">
          {/* Embedded Quota & Identity Card */}
          <div className="p-3.5 rounded-2xl bg-[#F8FBFF] dark:bg-[#0F1C36] border border-blue-100/90 dark:border-blue-900/50 space-y-2.5">
            <div className="space-y-0.5">
              <div className="font-bold text-[#0A2558] dark:text-white truncate">{user?.fullName}</div>
              <div className="text-slate-500 dark:text-slate-400 truncate text-xs">{user?.institution}</div>
              <div className="text-[#0B4CE6] dark:text-sky-400 font-semibold text-xs pt-0.5">
                {currentPlan ? (isAr ? currentPlan.nameAr : currentPlan.nameEn) : ''}
              </div>
            </div>
            {currentPlan && (
              <div className="space-y-1.5 pt-2 border-t border-blue-100 dark:border-blue-900/50 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <div className="flex items-center justify-between">
                  <span>{isAr ? 'المجلدات' : 'Folders'}</span>
                  <span className="font-mono font-semibold text-[#0A2558] dark:text-slate-200">{exams.length}/{currentPlan.maxExams}</span>
                </div>
                <div className="h-1.5 rounded-full bg-blue-100 dark:bg-blue-950 overflow-hidden">
                  <div
                    className="h-full bg-[#0B4CE6] rounded-full"
                    style={{ width: `${Math.min(100, Math.round((exams.length / Math.max(1, currentPlan.maxExams)) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span>{isAr ? 'الأسئلة' : 'Questions'}</span>
                  <span className="font-mono font-semibold text-[#0A2558] dark:text-slate-200">{allQuestions.length}/{currentPlan.maxQuestions}</span>
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('landing');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-blue-100 dark:border-blue-900/50 bg-white dark:bg-[#0F1C36] hover:bg-red-50 dark:hover:bg-red-950/60 hover:border-red-300 dark:hover:border-red-800 text-[#0A2558] dark:text-slate-200 hover:text-red-700 dark:hover:text-red-300 font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(ellipse_at_top,rgba(11,76,230,0.06),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.07),transparent_55%)]">
        {/* Unified Sky-Blue / Cobalt Glass Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/90 dark:bg-[#060C18]/90 backdrop-blur-xl border-b border-blue-100/90 dark:border-blue-900/40 px-5 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg border border-blue-100 dark:border-blue-800 text-[#0A2558] dark:text-white">
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarCollapsed((v) => !v)}
              title={
                desktopSidebarCollapsed
                  ? isAr ? 'إظهار القائمة الجانبية' : 'Show Sidebar'
                  : isAr ? 'إخفاء القائمة الجانبية' : 'Hide Sidebar'
              }
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-100 dark:border-blue-800/60 bg-[#F8FBFF] dark:bg-[#0F1C36] hover:bg-blue-50 dark:hover:bg-blue-950/60 text-xs font-semibold text-[#0A2558] dark:text-sky-100 transition-colors shrink-0"
            >
              {desktopSidebarCollapsed ? (
                <>
                  <ExpandRailIcon className="w-4 h-4 text-[#0B4CE6] dark:text-sky-400" />
                  <span>{isAr ? 'إظهار القائمة' : 'Show Menu'}</span>
                </>
              ) : (
                <>
                  <CollapseRailIcon className="w-4 h-4 text-blue-500" />
                  <span>{isAr ? 'إخفاء القائمة' : 'Hide Menu'}</span>
                </>
              )}
            </button>
            <div className="text-xs sm:text-sm text-slate-500 flex items-center gap-2 truncate">
              <span className="font-display font-extrabold text-[#0A2558] dark:text-white">
                {pickDialect(dialect, 'لوحة المعلم', 'مساحة شغلك', 'Educator Workspace')}
              </span>
              {activeExam && view !== 'folders' && view !== 'overview' && view !== 'bank' && view !== 'billing' && view !== 'guide' && (
                <>
                  <span>/</span>
                  <span className="truncate font-semibold text-[#0B4CE6] dark:text-sky-400">{activeExam.title}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setView('create_folder')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-full bg-[#0B4CE6] hover:bg-[#083AB3] text-white transition-all whitespace-nowrap shadow-[0_8px_20px_-8px_rgba(11,76,230,0.45)]"
            >
              <Plus className="w-4 h-4" />
              <span>{pickDialect(dialect, 'امتحان جديد', 'اعمل امتحان جديد', 'New Exam')}</span>
            </button>
            <DialectSwitcher />
            <ThemeToggleSwitch size="sm" />
          </div>
        </header>

        <main className="flex-1 w-full px-[clamp(1rem,2.6vw,3rem)] py-6 lg:py-8">
          {loading ? (
            <div className="space-y-4">
              <div className="h-12 w-72 rounded-xl surface-card flex items-center px-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {isAr ? 'جاري تحميل مجلدات الامتحانات وبنك الأسئلة...' : 'Loading exam folders & question bank...'}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60"
                  />
                ))}
              </div>
            </div>
          ) : (
            <div key={view} className="view-enter-slide">
              {/* HOME COMMAND CENTER */}
              {view === 'overview' && (
                <div className="space-y-8">
                  {/* Open Architectural Educator Command Header (Zero Heavy Gradient Boxes) */}
                  <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {pickDialect(
                            dialect,
                            'الصفحة الرئيسية · مركز القيادة وتصميم الامتحانات الرسمية',
                            'الرئيسية · مساحة تصميم الامتحانات وبنك الأسئلة',
                            'HOME · EDUCATOR COMMAND WORKSPACE'
                          )}
                        </span>
                      </div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
                        {pickDialect(
                          dialect,
                          `مرحباً، ${user?.fullName}`,
                          `أهلاً بك يا ${user?.fullName}`,
                          `Welcome, ${user?.fullName}`
                        )}
                      </h1>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {user?.institution} · {user?.specialization} ·{' '}
                        <span className="font-semibold text-slate-950 dark:text-white">
                          {currentPlan ? (dialect === 'en' ? currentPlan.nameEn : currentPlan.nameAr) : 'Starter'}
                        </span>
                        {' · '}
                        <span className="font-mono text-blue-700 dark:text-blue-400 tabular-nums">
                          {exams.length} {pickDialect(dialect, 'مجلد امتحان', 'امتحان', 'exams')} · {questionBanks.length}{' '}
                          {pickDialect(dialect, 'بنك أسئلة', 'بنك أسئلة', 'banks')}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setView('create_folder')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                      >
                        <FolderPlus className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'إنشاء مجلد امتحان', 'اعمل امتحان جديد', 'New Exam Folder')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          openCreateBankModal();
                          setView('bank');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1526] hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-900 dark:text-white transition-colors whitespace-nowrap"
                      >
                        <Database className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                        <span>{pickDialect(dialect, 'بنك أسئلة جديد', 'افتح بنك أسئلة جديد', 'New Question Bank')}</span>
                      </button>
                      {hasPlaneGeometry && (
                        <button
                          type="button"
                          onClick={() => setView('geometry_studio')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1526] hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-900 dark:text-white transition-colors whitespace-nowrap"
                        >
                          <Compass className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                          <span>{pickDialect(dialect, 'مختبر الهندسة', 'معمل الهندسة', 'Geometry Lab')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Balanced 4-Column KPI Summary Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => setView('folders')}
                      className="group text-start p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-blue-500/50 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                        <span>{pickDialect(dialect, 'مجلدات الامتحانات', 'فولدرات الامتحانات', 'Exam Folders')}</span>
                        <GlassIconTile tone="blue" size="sm">
                          <FolderOpen className="w-4 h-4" />
                        </GlassIconTile>
                      </div>
                      <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-slate-950 dark:text-white">{exams.length}</div>
                      <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                        {exams.filter((e) => e.isLocked).length}{' '}
                        {pickDialect(dialect, 'مقفول ومختوم', 'مقفول ومختوم', 'locked & sealed')}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveBankId(null);
                        setView('bank');
                      }}
                      className="group text-start p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-sky-500/50 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                        <span>{pickDialect(dialect, 'بنوك الأسئلة المتخصصة', 'بنوك الأسئلة المتخصصة', 'Dedicated Banks')}</span>
                        <GlassIconTile tone="indigo" size="sm">
                          <Layers className="w-4 h-4" />
                        </GlassIconTile>
                      </div>
                      <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-slate-950 dark:text-white">{questionBanks.length}</div>
                      <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                        {pickDialect(dialect, 'جاهزة للتحويل لامتحانات A4', 'جاهزة تتحول لامتحان A4', 'Ready for A4 exam conversion')}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveBankId(null);
                        setBankDirectoryTab('all_questions');
                        setView('bank');
                      }}
                      className="group text-start p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-teal-500/50 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                        <span>{pickDialect(dialect, 'إجمالي الأسئلة المحفوظة', 'كل الأسئلة اللي حفظتها', 'Saved Questions')}</span>
                        <GlassIconTile tone="teal" size="sm">
                          <Database className="w-4 h-4" />
                        </GlassIconTile>
                      </div>
                      <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-slate-950 dark:text-white">{allQuestions.length}</div>
                      <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                        {allQuestions.filter((q) => Boolean(q.imageUrl || q.geometryScene || q.physicsScene || q.chemistryScene || q.algebraScene)).length}{' '}
                        {pickDialect(dialect, 'مزود بصور أو رسوم علمية', 'فيها صور أو رسوم هندسية', 'with media / diagrams')}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setView('libraries_store')}
                      className="group text-start p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-emerald-500/50 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                        <span>{pickDialect(dialect, 'المكتبات المثبتة', 'المكتبات المفعّلة', 'Active Labs')}</span>
                        <GlassIconTile tone="emerald" size="sm">
                          <Store className="w-4 h-4" />
                        </GlassIconTile>
                      </div>
                      <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-slate-950 dark:text-white">{installedSlugs.length}</div>
                      <div className="text-xs sm:text-sm text-blue-700 dark:text-blue-400 font-semibold">
                        {pickDialect(dialect, 'فتح متجر الإضافات', 'افتح متجر المكتبات', 'Browse Add-on Store')}
                      </div>
                    </button>
                  </div>

                  {/* Visual Question Distribution Analytics (Difficulty · Bloom's · Types) */}
                  <TeacherQuestionStatsPanel
                    questions={allQuestions}
                    exams={exams}
                    banks={questionBanks}
                    dialect={dialect}
                    onInspectFilter={(flt) => {
                      setActiveBankId(null);
                      setBankDirectoryTab('all_questions');
                      setBankDiffFilter(flt.difficulty ?? 'all');
                      setBankBloomFilter(flt.bloom ?? 'all');
                      setBankTypeFilter(flt.type ?? 'all');
                      setView('bank');
                    }}
                    onCreateFirst={() => {
                      if (exams[0]) {
                        openExamFolder(exams[0].id);
                      } else {
                        setView('create_folder');
                      }
                    }}
                  />

                  {/* Live Split Showcase: Exam Folders & Question Banks */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                    {/* Exam Folders Ledger (7 cols) */}
                    <div className="xl:col-span-7 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                            {pickDialect(dialect, 'مجلدات الامتحانات النشطة', 'امتحاناتك النشطة دلوقتي', 'Active Exam Folders')}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {pickDialect(
                              dialect,
                              'انتقل فوراً لتعديل الأسئلة أو تصميم A4 أو توليد النماذج',
                              'ادخل على طول عدّل الأسئلة أو صمّم ورقة A4 أو طلّع النماذج',
                              'Jump straight into questions, A4 design, or version generation'
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setView('folders')}
                          className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                        >
                          {pickDialect(dialect, `عرض الكل (${exams.length})`, `عرض الكل (${exams.length})`, `View All (${exams.length})`)}
                        </button>
                      </div>

                      {exams.length === 0 ? (
                        <div className="p-8 rounded-xl bg-white dark:bg-[#0D1526] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
                          <FolderOpen className="w-8 h-8 mx-auto text-slate-400" />
                          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {pickDialect(
                              dialect,
                              'لم تنشئ أي مجلد امتحان بعد — ابدأ بأول امتحان الآن',
                              'لسه معملتش أي امتحان — ابدأ بأول امتحان دلوقتي',
                              'No exam folders yet — create your first exam folder'
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setView('create_folder')}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
                          >
                            <FolderPlus className="w-4 h-4" />
                            <span>{pickDialect(dialect, 'إنشاء أول مجلد', 'اعمل أول مجلد', 'Create First Folder')}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D1526] divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                          {exams.slice(0, 4).map((ex) => {
                            const exQs = allQuestions.filter((q) => q.examId === ex.id);
                            const currentMarks = exQs.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
                            const pct = Math.min(100, Math.round((currentMarks / Math.max(1, ex.totalMarks || 1)) * 100));
                            return (
                              <div key={ex.id} className="p-4 sm:p-5 space-y-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-3 min-w-0">
                                    <span
                                      className="w-1.5 h-10 rounded-full shrink-0 mt-0.5"
                                      style={{ backgroundColor: ex.folderColor || '#1d4ed8' }}
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-sm sm:text-base text-slate-950 dark:text-white truncate">{ex.title}</span>
                                        {ex.isLocked && <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                                      </div>
                                      <div className="text-xs text-slate-500 truncate mt-0.5">
                                        {ex.subject} · {ex.gradeLevel || pickDialect(dialect, 'عام', 'عام', 'General')} ·{' '}
                                        <span className="tabular-nums">
                                          {exQs.length} {pickDialect(dialect, 'سؤالاً', 'سؤال', 'questions')} · {currentMarks}/{ex.totalMarks}{' '}
                                          {pickDialect(dialect, 'درجة', 'درجة', 'pts')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                                    {pct}%
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => openExamFolder(ex.id)}
                                    className="px-3.5 py-2 text-xs font-bold rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
                                  >
                                    {pickDialect(dialect, 'فتح المجلد', 'افتح المجلد', 'Open Folder')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveExamId(ex.id);
                                      setView('template_designer');
                                    }}
                                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                                  >
                                    {pickDialect(dialect, 'مصمم A4', 'تصميم A4', 'A4 Layout')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveExamId(ex.id);
                                      setView('version_generator');
                                    }}
                                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                                  >
                                    {pickDialect(dialect, 'توليد النماذج', 'توليد النماذج', 'Forms & Export')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveExamId(ex.id);
                                      setView('objective_grader');
                                    }}
                                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                                  >
                                    {pickDialect(dialect, 'التصحيح الآلي', 'تصحيح البابل شيت', 'Auto Grade')}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Dedicated Question Banks Ledger (5 cols) */}
                    <div className="xl:col-span-5 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                            {pickDialect(dialect, 'بنوك الأسئلة المتخصصة', 'بنوك الأسئلة بتاعتك', 'Question Banks')}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {pickDialect(dialect, 'نظم أسئلتك حسب المادة وحوّلها لامتحان فوراً', 'رتّب أسئلتك وحوّلها لامتحان بضغطة', 'Organize by subject and convert directly into an exam')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBankId(null);
                            setView('bank');
                          }}
                          className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap"
                        >
                          {pickDialect(dialect, `عرض الكل (${questionBanks.length})`, `عرض الكل (${questionBanks.length})`, `View All (${questionBanks.length})`)}
                        </button>
                      </div>

                      {questionBanks.length === 0 ? (
                        <div className="p-7 rounded-xl bg-white dark:bg-[#0D1526] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
                          <Database className="w-8 h-8 mx-auto text-indigo-500" />
                          <div className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {pickDialect(dialect, 'أنشئ بنك أسئلة خاصاً بكل مادة أو صف دراسي', 'اعمل بنك أسئلة لكل مادة أو صف', 'Create dedicated Question Banks per subject or grade')}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              openCreateBankModal();
                              setView('bank');
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{pickDialect(dialect, 'إنشاء أول بنك أسئلة', 'اعمل أول بنك أسئلة', 'Create Question Bank')}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D1526] divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                          {questionBanks.slice(0, 4).map((bank) => {
                            const bQs = allQuestions.filter((q) => q.bankId === bank.id);
                            return (
                              <div key={bank.id} className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors space-y-2.5">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <span
                                      className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
                                      style={{ backgroundColor: bank.bankColor || '#4f46e5' }}
                                    />
                                    <div className="min-w-0">
                                      <div className="font-bold text-sm text-slate-950 dark:text-white truncate">{bank.title}</div>
                                      <div className="text-xs text-slate-500 truncate">
                                        {bank.subject || pickDialect(dialect, 'عام', 'عام', 'General')}
                                        {bank.gradeLevel ? ` · ${bank.gradeLevel}` : ''}
                                        {bank.chapter ? ` · ${bank.chapter}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="font-mono text-xs sm:text-sm font-bold text-indigo-700 dark:text-indigo-400 tabular-nums shrink-0">
                                    {bQs.length} {pickDialect(dialect, 'س', 'س', 'Q')}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveBankId(bank.id);
                                      setView('bank');
                                    }}
                                    className="flex-1 px-3.5 py-2 text-xs font-bold rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-indigo-700 text-white transition-colors"
                                  >
                                    {pickDialect(dialect, 'فتح وإضافة أسئلة', 'افتح وضيف أسئلة', 'Open & Author')}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={bQs.length === 0}
                                    onClick={() => {
                                      setView('bank');
                                      openConvertBankModal(bank);
                                    }}
                                    className="px-3.5 py-2 text-xs font-bold rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 disabled:opacity-45 transition-colors whitespace-nowrap"
                                  >
                                    {pickDialect(dialect, 'تحويل لامتحان', 'حوّل لامتحان', 'Convert to Exam')}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Balanced Specialized Labs Row + Platform Navigation Strip */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                      <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                        {pickDialect(
                          dialect,
                          'المختبرات التخصصية وأدوات المنصة',
                          'معامل الرسم العلمي وأدواتك',
                          'Specialized Labs & Workspace Utilities'
                        )}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setView('libraries_store')}
                        className="text-xs sm:text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        {pickDialect(dialect, 'إدارة متجر المكتبات', 'افتح متجر المكتبات', 'Manage Add-on Store')}
                      </button>
                    </div>

                    {(() => {
                      const installedStudios = [
                        hasPlaneGeometry && {
                          id: 'geometry_studio' as TeacherView,
                          slug: 'plane_geometry',
                          icon: 'Compass',
                          accent: 'text-blue-700 dark:text-blue-400',
                          title: pickDialect(dialect, 'مختبر الهندسة المستوية CAD', 'معمل الهندسة المستوية', 'Plane Geometry CAD Lab'),
                          desc: pickDialect(dialect, 'مفعّل — قوالب هندسية جاهزة ورسم حر من الصفر وتحريك النصوص.', 'شغّال — قوالب هندسية مع رسم حر وتحريك التسميات.', 'Active — curriculum presets + scratch drawing & draggable labels.'),
                        },
                        hasPhysicsStudio && {
                          id: 'physics_studio' as TeacherView,
                          slug: 'physics_circuits',
                          icon: 'Cpu',
                          accent: 'text-amber-600 dark:text-amber-400',
                          title: pickDialect(dialect, 'مختبر الفيزياء والدوائر', 'معمل الفيزياء والدوائر', 'Physics & Circuits Lab'),
                          desc: pickDialect(dialect, 'مفعّل — دوائر كهربائية IEC/IEEE، محلل لحظي، ميكانيكا وبصريات.', 'شغّال — دوائر كهربائية وقوى وبصريات ومحلل فوري.', 'Active — IEC/IEEE circuits, live solver, forces & optics.'),
                        },
                        hasChemStudio && {
                          id: 'chemistry_studio' as TeacherView,
                          slug: 'chemistry_organic',
                          icon: 'FlaskConical',
                          accent: 'text-emerald-600 dark:text-emerald-400',
                          title: pickDialect(dialect, 'مختبر الكيمياء والتفاعلات', 'معمل الكيمياء والتفاعلات', 'Organic Chemistry Lab'),
                          desc: pickDialect(dialect, 'مفعّل — حلقات عضوية، موازن معادلات، وحاسبة كتلة مولية.', 'شغّال — مركبات عضوية وموازن معادلات وأدوات معمل.', 'Active — molecular rings, equation balancer & molar mass tool.'),
                        },
                        hasAlgebraStudio && {
                          id: 'algebra_studio' as TeacherView,
                          slug: 'algebra_studio',
                          icon: 'Calculator',
                          accent: 'text-indigo-600 dark:text-indigo-400',
                          title: pickDialect(dialect, 'مختبر الجبر الشامل', 'معمل الجبر الشامل', 'Complete Algebra Lab'),
                          desc: pickDialect(dialect, 'مفعّل — خط الأعداد، الدوال، المتباينات، الأعداد المركبة، والمصفوفات.', 'شغّال — خط الأعداد والدوال والمتباينات والأعداد المركبة والمصفوفات.', 'Active — number lines, functions, inequalities, Argand plane & matrices.'),
                        },
                        hasBookletsStudio && {
                          id: 'booklets_studio' as TeacherView,
                          slug: 'booklets_studio',
                          icon: 'BookOpen',
                          accent: 'text-rose-600 dark:text-rose-400',
                          title: pickDialect(dialect, 'مكتبة المذكرات والملازم والعروض', 'المذكرات والملازم والعروض', 'Booklets & Slides Studio'),
                          desc: pickDialect(dialect, 'مفعّل — 64 غلافاً، 36 هوية تحريرية، ترقيم وفهرس آلي، وحماية PDF/Word.', 'شغّال — 64 غلاف و36 ثيم وترقيم آلي وحماية كاملة للطباعة والتصدير.', 'Active — 64 covers, 36 themes, auto-TOC & protected PDF/Word export.'),
                        },
                      ].filter(Boolean) as Array<{
                        id: TeacherView;
                        slug: string;
                        icon: string;
                        accent: string;
                        title: string;
                        desc: string;
                      }>;

                      if (installedStudios.length === 0) {
                        return (
                          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] flex flex-wrap items-center justify-between gap-4">
                            <div className="space-y-1">
                              <div className="font-bold text-base text-slate-950 dark:text-white">
                                {pickDialect(dialect, 'لم تقم بتثبيت أي مكتبة تخصصية بعد', 'لسه ما ثبّتش مكتبات تخصصية', 'No specialized labs installed yet')}
                              </div>
                              <p className="text-sm text-slate-600 dark:text-slate-400">
                                {pickDialect(
                                  dialect,
                                  'تبقى مساحة عملك نظيفة وخالية من الأدوات غير المرتبطة بمادتك. يمكنك تصفح المتجر إذا احتجت مكتبة رسم هندسي أو علمي.',
                                  'مساحة شغلك مركزة على مادتك فقط. افتح المتجر لو احتجت مكتبة رسم هندسي أو علمي.',
                                  'Your workspace stays focused on your subject. Visit the Store anytime if you need a specialized diagram lab.'
                                )}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setView('libraries_store')}
                              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                            >
                              <Store className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                              <span>{pickDialect(dialect, 'تصفح متجر المكتبات', 'افتح متجر المكتبات', 'Browse Add-on Store')}</span>
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div className={`grid grid-cols-1 gap-4 ${installedStudios.length >= 3 ? 'md:grid-cols-2 xl:grid-cols-4' : installedStudios.length === 2 ? 'md:grid-cols-2' : ''}`}>
                          {installedStudios.map((st) => (
                            <button
                              key={st.slug}
                              type="button"
                              onClick={() => setView(st.id)}
                              className="text-start p-6 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-blue-500/50 hover:shadow-md transition-all flex flex-col justify-between gap-4"
                            >
                              <div className="space-y-2">
                                <div className="flex items-center gap-2.5">
                                  <LibraryIcon lib={{ slug: st.slug, iconName: st.icon }} className={`w-5 h-5 ${st.accent} shrink-0`} />
                                  <span className="font-bold text-base text-slate-950 dark:text-white">{st.title}</span>
                                </div>
                                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{st.desc}</p>
                              </div>
                              <div className={`text-xs font-semibold ${st.accent}`}>
                                {pickDialect(dialect, 'افتح المختبر ←', 'افتح المعمل ←', 'Launch Lab →')}
                              </div>
                            </button>
                          ))}
                        </div>
                      );
                    })()}

                    {/* Unified Hairline Quick Links Strip */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D1526] divide-y sm:divide-y-0 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
                      {[
                        {
                          id: 'libraries_store' as TeacherView,
                          ar: 'متجر المكتبات والإضافات',
                          eg: 'متجر المكتبات',
                          en: 'Add-on Libraries Store',
                          icon: <Store className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
                        },
                        {
                          id: 'settings' as TeacherView,
                          ar: 'الإعدادات والقوالب',
                          eg: 'الإعدادات والفورمات',
                          en: 'Settings & Presets',
                          icon: <Settings className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
                        },
                        {
                          id: 'billing' as TeacherView,
                          ar: 'الملف الأكاديمي والاشتراك',
                          eg: 'حسابك وباقتك',
                          en: 'Profile & Plan',
                          icon: <CreditCard className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
                        },
                        {
                          id: 'guide' as TeacherView,
                          ar: 'دليل الاستخدام التفاعلي',
                          eg: 'دليل الاستخدام',
                          en: 'Interactive User Guide',
                          icon: <BookOpen className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
                        },
                      ].map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setView(tool.id)}
                          className="px-4 py-3.5 hover:bg-[#F4F7FB] dark:hover:bg-slate-900/60 flex items-center gap-2.5 text-start transition-colors"
                        >
                          {tool.icon}
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {pickDialect(dialect, tool.ar, tool.eg, tool.en)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* EXAM FOLDERS FULL PAGE */}
              {view === 'folders' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h1 className="font-display text-2xl font-bold">
                        {pickDialect(dialect, 'مجلدات الامتحانات', 'فولدرات الامتحانات', 'Exam Folders')}
                      </h1>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {pickDialect(
                          dialect,
                          'لكل امتحان مجلد مستقل يحتوي على أسئلته، تصميمه الرسمي، ونماذجه المتكافئة.',
                          'كل امتحان له مجلد لوحده بأسئلته وتصميمه الرسمي ونماذجه المتكافئة.',
                          'Each exam lives in its own dedicated folder with questions, official A4 template, and generated forms.'
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('create_folder')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-xs transition-colors"
                    >
                      <FolderPlus className="w-4 h-4" />
                      <span>{pickDialect(dialect, 'إضافة امتحان جديد', 'اعمل امتحان جديد', 'Create New Exam')}</span>
                    </button>
                  </div>

                  {exams.length === 0 ? (
                    <div className="py-14 px-6 border-y border-dashed border-slate-300 dark:border-slate-700 text-center space-y-4">
                      <FolderOpen className="w-10 h-10 mx-auto text-slate-400" />
                      <div className="space-y-1">
                        <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                          {pickDialect(dialect, 'لا توجد مجلدات امتحانات بعد', 'لسه مفيش مجلدات امتحانات', 'No Exam Folders Yet')}
                        </h2>
                        <p className="text-sm text-slate-500">
                          {pickDialect(
                            dialect,
                            'أنشئ أول مجلد امتحان الآن لتبدأ كتابة الأسئلة وتصميم الورقة الرسمية.',
                            'اعمل أول مجلد امتحان دلوقتي عشان تبدأ تكتب الأسئلة وتصمم الورقة الرسمية.',
                            'Create your first exam folder to start authoring questions and designing your A4 sheet.'
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setView('create_folder')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white"
                      >
                        <FolderPlus className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'إنشاء أول امتحان', 'اعمل أول امتحان', 'Create First Exam')}</span>
                      </button>
                    </div>
                  ) : (() => {
                    const qSearch = foldersSearch.trim().toLowerCase();
                    const filteredExams = exams.filter((ex) => {
                      const exQs = allQuestions.filter((q) => q.examId === ex.id);
                      const addedMarks = exQs.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
                      const isReady = ex.totalMarks > 0 && addedMarks >= ex.totalMarks && exQs.length > 0;
                      if (foldersStatusFilter === 'ready' && !isReady) return false;
                      if (foldersStatusFilter === 'in_progress' && (isReady || ex.isLocked)) return false;
                      if (foldersStatusFilter === 'locked' && !ex.isLocked) return false;
                      if (qSearch) {
                        const hay = `${ex.title} ${ex.subject || ''} ${ex.gradeLevel || ''} ${ex.description || ''}`.toLowerCase();
                        if (!hay.includes(qSearch)) return false;
                      }
                      return true;
                    });
                    return (
                    <div className="space-y-4">
                      {/* Search & Readiness Filter Toolbar */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                          <input
                            type="text"
                            value={foldersSearch}
                            onChange={(e) => setFoldersSearch(e.target.value)}
                            placeholder={pickDialect(
                              dialect,
                              'ابحث باسم الامتحان أو المادة أو الصف...',
                              'دوّر باسم الامتحان أو المادة أو الصف...',
                              'Search exams by title, subject, or grade...'
                            )}
                            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-1 native-segmented w-fit">
                          {([
                            { id: 'all', ar: `الكل (${exams.length})`, eg: `الكل (${exams.length})`, en: `All (${exams.length})` },
                            { id: 'ready', ar: 'مكتمل الدرجة', eg: 'جاهز ومكتمل', en: 'Ready' },
                            { id: 'in_progress', ar: 'قيد الإعداد', eg: 'تحت التجهيز', en: 'In Progress' },
                            { id: 'locked', ar: 'مقفل', eg: 'مقفول', en: 'Locked' },
                          ] as const).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setFoldersStatusFilter(tab.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                                foldersStatusFilter === tab.id
                                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-2xs'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {pickDialect(dialect, tab.ar, tab.eg, tab.en)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {filteredExams.length === 0 ? (
                        <div className="p-10 rounded-xl surface-card text-center space-y-2">
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                            {pickDialect(dialect, 'لا توجد مجلدات مطابقة للتصفية الحالية', 'مفيش مجلدات مطابقة لبحثك', 'No matching exam folders')}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setFoldersSearch('');
                              setFoldersStatusFilter('all');
                            }}
                            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            {pickDialect(dialect, 'إظهار جميع المجلدات', 'عرض كل المجلدات', 'Show all folders')}
                          </button>
                        </div>
                      ) : (
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredExams.map((ex) => {
                        const exQs = allQuestions.filter((q) => q.examId === ex.id);
                        const qCount = exQs.length;
                        const addedMarks = exQs.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
                        const targetMarks = Math.max(Number(ex.totalMarks) || 0, 1);
                        const pct = Math.min(100, Math.round((addedMarks / targetMarks) * 100));
                        const markDelta = Number((addedMarks - ex.totalMarks).toFixed(2));
                        return (
                          <div
                            key={ex.id}
                            className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <div className="flex items-start gap-4 min-w-0 flex-1">
                              <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0 mt-0.5">
                                <FolderOpen className="w-5 h-5" style={{ color: ex.folderColor || '#1d4ed8' }} />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <h3 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug">
                                    {ex.title}
                                  </h3>
                                  {ex.isLocked && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                      <Lock className="w-3.5 h-3.5" />
                                      <span>{pickDialect(dialect, 'مقفل', 'مقفول', 'Locked')}</span>
                                    </span>
                                  )}
                                  {qCount > 0 && markDelta === 0 && (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>{pickDialect(dialect, 'جاهز ومكتمل الدرجة', 'مكتمل الدرجة', 'Marks Complete')}</span>
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">{ex.subject}</span>
                                  <span>·</span>
                                  <span>{ex.gradeLevel}</span>
                                  <span>·</span>
                                  <span>{qCount} {pickDialect(dialect, 'سؤال', 'سؤال', 'questions')}</span>
                                  <span>·</span>
                                  <span>{ex.durationMinutes} {pickDialect(dialect, 'دقيقة', 'دقيقة', 'min')}</span>
                                  <span>·</span>
                                  <span>
                                    {ex.template?.paperGradingMode === 'external_sheet'
                                      ? pickDialect(dialect, 'كراسة خارجية', 'كراسة خارجية', 'External Sheet')
                                      : pickDialect(dialect, 'تصحيح بالورقة', 'تصحيح في نفس الورقة', 'In-Paper')}
                                  </span>
                                </div>
                                {/* Marks Readiness Progress Bar */}
                                <div className="pt-1 flex items-center gap-3 max-w-md">
                                  <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        markDelta === 0
                                          ? 'bg-emerald-600'
                                          : markDelta > 0
                                          ? 'bg-amber-500'
                                          : 'bg-blue-600'
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {addedMarks} / {ex.totalMarks} {pickDialect(dialect, 'درجة', 'درجة', 'marks')}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => openExamFolder(ex.id)}
                                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
                              >
                                {pickDialect(dialect, 'فتح مجلد الامتحان', 'افتح مجلد الامتحان', 'Open Exam Folder')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveExamId(ex.id);
                                  setView('template_designer');
                                }}
                                title={pickDialect(dialect, 'مصمم الورقة A4', 'مصمم الورقة A4', 'A4 Template Designer')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">{pickDialect(dialect, 'التصميم', 'التصميم', 'Design')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveExamId(ex.id);
                                  setView('version_generator');
                                }}
                                title={pickDialect(dialect, 'توليد النماذج', 'توليد النماذج', 'Version Generator')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Shuffle className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">{pickDialect(dialect, 'النماذج', 'النماذج', 'Forms')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateExam(ex.id)}
                                className="p-2 text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                                title={pickDialect(dialect, 'نسخ المجلد بالكامل', 'انسخ المجلد كله', 'Duplicate Exam Folder')}
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                              {!ex.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExam(ex.id)}
                                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg border border-transparent hover:border-red-200 dark:hover:border-red-900/50"
                                  title={pickDialect(dialect, 'حذف المجلد', 'امسح المجلد', 'Delete Folder')}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                      )}
                    </div>
                    );
                  })()}
                </div>
              )}

              {/* CREATE NEW EXAM FOLDER FULL PAGE */}
              {view === 'create_folder' && (
                <form onSubmit={handleCreateExamFolder} className="max-w-3xl mx-auto space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h1 className="text-2xl font-bold">{isAr ? 'إنشاء مجلد امتحان جديد' : 'Create New Exam Folder'}</h1>
                      <p className="text-sm text-slate-500">
                        {isAr ? 'حدد البيانات الأساسية والأقسام لمجلد الامتحان.' : 'Configure metadata and sections for your new exam folder.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('folders')}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>

                  <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium">{isAr ? 'اسم الامتحان (عنوان المجلد)' : 'Exam Folder Title'}</label>
                      <input
                        type="text"
                        dir={newLang === 'en' ? 'ltr' : 'rtl'}
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={newLang === 'en' ? 'e.g. Fall 2026 Final Exam — Calculus I' : 'مثال: امتحان نهاية الفصل الدراسي الأول — الرياضيات'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium">{isAr ? 'المادة العلمية' : 'Subject'}</label>
                        <input
                          type="text"
                          dir={newLang === 'en' ? 'ltr' : 'rtl'}
                          required
                          value={newSubject}
                          onChange={(e) => setNewSubject(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium">{isAr ? 'الصف / الفرقة الدراسية' : 'Grade / Year Level'}</label>
                        <input
                          type="text"
                          dir={newLang === 'en' ? 'ltr' : 'rtl'}
                          required
                          value={newGrade}
                          onChange={(e) => setNewGrade(e.target.value)}
                          placeholder={newLang === 'en' ? 'Grade 12 / Year 2' : 'الصف الثالث الثانوي / الفرقة الثانية'}
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium">{isAr ? 'الزمن (بالدقائق)' : 'Duration (min)'}</label>
                        <input
                          type="number"
                          min={10}
                          value={newDuration}
                          onChange={(e) => setNewDuration(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium">{isAr ? 'الدرجة الكلية' : 'Total Marks'}</label>
                        <input
                          type="number"
                          min={1}
                          value={newTotalMarks}
                          onChange={(e) => setNewTotalMarks(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium">{isAr ? 'لغة الامتحان' : 'Exam Language'}</label>
                        <select
                          value={newLang}
                          onChange={(e) => {
                            const nextL = e.target.value === 'en' ? 'en' : 'ar';
                            setNewLang(nextL);
                            setNewSectionTitles((prev) => {
                              const arDef = ['القسم الأول: الأسئلة الموضوعية', 'القسم الثاني: الأسئلة المقالية والتحليلية'];
                              const enDef = ['Section I: Objective Questions', 'Section II: Analytical & Essay Questions'];
                              if (prev.length === 2 && prev[0] === (nextL === 'en' ? arDef[0] : enDef[0]) && prev[1] === (nextL === 'en' ? arDef[1] : enDef[1])) {
                                return nextL === 'en' ? enDef : arDef;
                              }
                              return prev;
                            });
                          }}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="ar">العربية (RTL)</option>
                          <option value="en">English (LTR)</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium">{isAr ? 'لون المجلد' : 'Folder Color'}</label>
                        <input
                          type="color"
                          value={newColor}
                          onChange={(e) => setNewColor(e.target.value)}
                          className="w-full h-9 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium">
                        {isAr ? 'نظام التصحيح وورقة الإجابة' : 'Exam Paper & Answer Mode'}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => setNewGradingMode('in_paper')}
                          className={`p-3 rounded-xl border text-start transition-colors space-y-1 ${
                            newGradingMode === 'in_paper'
                              ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 text-slate-950 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="font-bold">{isAr ? 'التصحيح في نفس الورقة' : 'In-Paper Grading'}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {isAr ? 'تتضمن أسطر إجابة الطالب وجدول الدرجات.' : 'Includes writing lines and marks grid.'}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewGradingMode('external_sheet')}
                          className={`p-3 rounded-xl border text-start transition-colors space-y-1 ${
                            newGradingMode === 'external_sheet'
                              ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 text-slate-950 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="font-bold">{isAr ? 'كراسة إجابة خارجية / أسئلة فقط' : 'External Answer Booklet'}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {isAr ? 'ورقة أسئلة مكثفة بدون أسطر إجابة فارغة.' : 'Compact question sheet without blank lines.'}
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">{isAr ? 'أقسام الامتحان' : 'Exam Sections'}</label>
                        <button
                          type="button"
                          onClick={() => setNewSectionTitles((p) => [...p, newLang === 'en' ? `Section ${p.length + 1}` : `القسم ${p.length + 1}`])}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400"
                        >
                          + {isAr ? 'إضافة قسم' : 'Add Section'}
                        </button>
                      </div>
                      {newSectionTitles.map((st, idx) => (
                        <input
                          key={idx}
                          type="text"
                          dir={newLang === 'en' ? 'ltr' : 'rtl'}
                          value={st}
                          onChange={(e) =>
                            setNewSectionTitles((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      <label className="block text-sm font-medium">
                        {isAr ? 'الفورمة الرسمية للورقة A4 عند الإنشاء' : 'Initial Official A4 Paper Form'}
                      </label>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                        <PresetThumbnail
                          presetKey={
                            newPresetKey ||
                            user?.preferences?.presetKey ||
                            (newLang === 'en' ? 'english_international' : 'arabic_school')
                          }
                        />
                        <div className="flex-1 w-full space-y-2">
                          <select
                            value={newPresetKey}
                            onChange={(e) => {
                              setNewPresetKey((e.target.value || '') as AcademicPresetKey | '');
                              if (e.target.value) setNewCustomTemplateId('');
                            }}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="">
                              {isAr
                                ? 'استخدام الفورمة الافتراضية للمعلم من الإعدادات'
                                : 'Use Educator Default Format from Settings'}
                            </option>
                            {ACADEMIC_PRESETS.filter((p) => p.language === newLang || p.category === 'essentials').map((preset) => (
                              <option key={preset.key} value={preset.key}>
                                {isAr ? preset.titleAr : preset.titleEn} ({preset.language === 'en' ? 'LTR' : 'RTL'})
                              </option>
                            ))}
                          </select>
                          <div className="flex flex-wrap gap-1.5 text-xs">
                            {(
                              [
                                { key: 'arabic_school', ar: 'الكلاسيكي', en: 'Classic' },
                                { key: 'ministerial_seal_barcode_rtl', ar: 'وزاري مختوم QR', en: 'Sealed QR' },
                                { key: 'stem_formula_booklet_rtl', ar: 'كراسة STEM وثوابت', en: 'STEM Booklet' },
                                { key: 'committee_compact_audit_rtl', ar: 'كنترول مدمج ٤/ورقة', en: 'Compact Audit' },
                                { key: 'english_international', ar: 'دولي LTR', en: 'International LTR' },
                              ] as const
                            ).map((quick) => (
                              <button
                                key={quick.key}
                                type="button"
                                onClick={() => {
                                  setNewPresetKey(quick.key);
                                  setNewCustomTemplateId('');
                                  if (quick.key === 'english_international') setNewLang('en');
                                }}
                                className={`px-2 py-1 rounded-md border font-semibold whitespace-nowrap shrink-0 transition-colors ${
                                  newPresetKey === quick.key
                                    ? 'border-blue-700 bg-blue-700 text-white'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-500'
                                }`}
                              >
                                {isAr ? quick.ar : quick.en}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {customTemplates.length > 0 && (
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium">
                          {isAr ? 'أو اختر من قوالبك المخصصة المحفوظة' : 'Or Pick a Saved Custom Template'}
                        </label>
                        <select
                          value={newCustomTemplateId}
                          onChange={(e) => {
                            setNewCustomTemplateId(e.target.value);
                            if (e.target.value) setNewPresetKey('');
                          }}
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="">{isAr ? '— بدون قالب مخصص —' : '— No Custom Template —'}</option>
                          {customTemplates.map((ct) => (
                            <option key={ct.id} value={ct.id}>
                              {ct.name} ({ct.language === 'en' ? 'LTR' : 'RTL'})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="block text-sm font-medium">{isAr ? 'ملاحظات أو وصف (اختياري)' : 'Description (Optional)'}</label>
                      <textarea
                        rows={2}
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                    >
                      {isAr ? 'حفظ وفتح مجلد الامتحان' : 'Save & Open Exam Folder'}
                    </button>
                  </div>
                </form>
              )}

              {/* INSIDE EXAM FOLDER DETAIL PAGE */}
              {view === 'folder_detail' && activeExam && (() => {
                const currentMarksSum = activeExamQuestions.reduce((s, q) => s + Number(q.marks), 0);
                const marksRemaining = activeExam.totalMarks - currentMarksSum;
                const composition = analyzeExamComposition(activeExamQuestions);
                const estimatedPages = paginateExamToA4(activeExam, activeExamQuestions).length;
                const filteredFolderQuestions =
                  folderSectionFilter === 'all'
                    ? activeExamQuestions
                    : activeExamQuestions.filter((q) => (q.sectionId || activeExam.sections[0]?.id) === folderSectionFilter);
                const smartBankCandidates = allQuestions
                  .filter((q) => q.examId !== activeExam.id && Number(q.marks) > 0 && Number(q.marks) <= Math.max(0, marksRemaining))
                  .sort((a, b) => {
                    const aMatch = a.subject.toLowerCase() === activeExam.subject.toLowerCase() ? 1 : 0;
                    const bMatch = b.subject.toLowerCase() === activeExam.subject.toLowerCase() ? 1 : 0;
                    if (aMatch !== bMatch) return bMatch - aMatch;
                    return Number(b.marks) - Number(a.marks);
                  });
                const missingModelAnswerQs = activeExamQuestions.filter(
                  (q) => !q.modelAnswerHtml?.replace(/<[^>]+>/g, '').trim()
                );
                const missingCorrectMcqQs = activeExamQuestions.filter(
                  (q) =>
                    (q.type === 'mcq_single' || q.type === 'mcq_multi' || q.type === 'mcq_justify') &&
                    !(q.options || []).some((o) => o.isCorrect)
                );
                const auditIssuesCount = missingModelAnswerQs.length + missingCorrectMcqQs.length + (marksRemaining !== 0 && activeExamQuestions.length > 0 ? 1 : 0);

                return (
                <div className="space-y-6 pb-24">
                  {/* Open Folder Command Header */}
                  <div className="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        {activeExam.subject} · {activeExam.gradeLevel} · {activeExam.durationMinutes}{' '}
                        {pickDialect(dialect, 'دقيقة', 'دقيقة', 'min')} ·{' '}
                        {activeExam.template?.paperGradingMode === 'external_sheet'
                          ? pickDialect(dialect, 'كراسة إجابة خارجية', 'كراسة إجابة خارجية', 'External Sheet')
                          : pickDialect(dialect, 'التصحيح بالورقة', 'التصحيح في نفس الورقة', 'In-Paper Grading')}
                      </div>
                      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight">
                        {activeExam.title}
                      </h1>
                      <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        {pickDialect(dialect, 'مجموع درجات الأسئلة الحالية:', 'مجموع درجات الأسئلة الحالية:', 'Current Question Marks Sum:')}{' '}
                        <strong className="text-slate-900 dark:text-white">{currentMarksSum}</strong>{' '}
                        / {activeExam.totalMarks} · {activeExamQuestions.length}{' '}
                        {pickDialect(dialect, 'سؤال', 'سؤال', 'questions')} · {estimatedPages}{' '}
                        {pickDialect(dialect, 'صفحة A4 تقديرية', 'ورقة A4 تقريباً', 'est. A4 pages')} · {examVersions.length}{' '}
                        {pickDialect(dialect, 'نماذج محفوظة', 'نماذج محفوظة', 'saved forms')} · {examExports.length}{' '}
                        {pickDialect(dialect, 'نسخ مصدّرة على القوالب', 'نسخ متصدّرة على القوالب', 'archived template exports')}
                        {activeExamQuestions.length > 0 && (
                          <>
                            {' · '}
                            {pickDialect(
                              dialect,
                              `موضوعي: ${composition.objectiveCount} · مقالي: ${composition.essayCount}`,
                              `موضوعي: ${composition.objectiveCount} · مقالي: ${composition.essayCount}`,
                              `Objective: ${composition.objectiveCount} · Essay: ${composition.essayCount}`
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!activeExam.isLocked && (
                        <button
                          type="button"
                          onClick={() =>
                            folderEditOpen ? setFolderEditOpen(false) : openFolderEditDrawer(activeExam)
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                            folderEditOpen
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Edit3 className="w-4 h-4" />
                          <span>{pickDialect(dialect, 'تعديل المجلد والأقسام', 'تعديل المجلد والأقسام', 'Edit Folder & Sections')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleLockExam(activeExam)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                          activeExam.isLocked
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {activeExam.isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        <span>
                          {activeExam.isLocked
                            ? pickDialect(dialect, 'فك قفل الامتحان', 'افتح قفل الامتحان', 'Unlock Exam')
                            : pickDialect(dialect, 'قفل السرية', 'قفل السرية', 'Lock Exam')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateExam(activeExam.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'نسخ المجلد', 'انسخ المجلد', 'Duplicate')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('template_designer')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Sliders className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'مصمم القالب والترويسة A4', 'مصمم الورقة والترويسة A4', 'A4 Template Designer')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('master_preview')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Printer className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'معاينة وطباعة A4', 'معاينة وطباعة A4', 'Preview & Print A4')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('objective_grader')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <CheckSquare className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'التصحيح الآلي للاختياري', 'التصحيح الآلي OMR', 'Objective Auto-Grader')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('version_generator')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Shuffle className="w-4 h-4" />
                        <span>{pickDialect(dialect, 'توليد النماذج المختلفة', 'ولّد النماذج المختلفة', 'Generate Forms')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Inline Folder Metadata & Sections Editor Drawer */}
                  {!activeExam.isLocked && folderEditOpen && (
                    <form
                      onSubmit={handleSaveFolderMeta}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 space-y-5"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                        <div>
                          <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                            {isAr ? 'تعديل بيانات مجلد الامتحان وإدارة الأقسام' : 'Edit Exam Metadata & Manage Sections'}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {isAr
                              ? 'تحديث العنوان والدرجة الكلية وترتيب أو إعادة تسمية أقسام الورقة دون فقدان الأسئلة.'
                              : 'Update title, total marks, and rename or reorder exam sections safely.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFolderEditOpen(false)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <label className="space-y-1 md:col-span-2">
                          <span className="font-semibold">{isAr ? 'اسم الامتحان' : 'Exam Title'}</span>
                          <input
                            type="text"
                            dir={editFolderLang === 'en' ? 'ltr' : 'rtl'}
                            required
                            value={editFolderTitle}
                            onChange={(e) => setEditFolderTitle(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">{isAr ? 'لون المجلد' : 'Folder Color'}</span>
                          <input
                            type="color"
                            value={editFolderColor}
                            onChange={(e) => setEditFolderColor(e.target.value)}
                            className="w-full h-9 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 cursor-pointer"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">{isAr ? 'المادة' : 'Subject'}</span>
                          <input
                            type="text"
                            dir={editFolderLang === 'en' ? 'ltr' : 'rtl'}
                            value={editFolderSubject}
                            onChange={(e) => setEditFolderSubject(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">{isAr ? 'الصف / الفرقة' : 'Grade / Level'}</span>
                          <input
                            type="text"
                            dir={editFolderLang === 'en' ? 'ltr' : 'rtl'}
                            value={editFolderGrade}
                            onChange={(e) => setEditFolderGrade(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          <label className="space-y-1">
                            <span className="font-semibold">{isAr ? 'الزمن (د)' : 'Min'}</span>
                            <input
                              type="number"
                              min={5}
                              max={600}
                              value={editFolderDuration}
                              onChange={(e) => setEditFolderDuration(Number(e.target.value))}
                              className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-semibold">{isAr ? 'الدرجة' : 'Marks'}</span>
                            <input
                              type="number"
                              min={1}
                              max={5000}
                              value={editFolderTotalMarks}
                              onChange={(e) => setEditFolderTotalMarks(Number(e.target.value))}
                              className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-semibold">{isAr ? 'اللغة' : 'Lang'}</span>
                            <select
                              value={editFolderLang}
                              onChange={(e) => setEditFolderLang(e.target.value === 'en' ? 'en' : 'ar')}
                              className="w-full px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option value="ar">RTL</option>
                              <option value="en">LTR</option>
                            </select>
                          </label>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {isAr ? 'أقسام الامتحان وترتيبها' : 'Exam Sections & Order'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditFolderSections((prev) => [
                                ...prev,
                                {
                                  id: `sec_${Date.now()}_${prev.length}`,
                                  title:
                                    editFolderLang === 'en'
                                      ? `Section ${prev.length + 1}`
                                      : `القسم ${prev.length + 1}`,
                                },
                              ])
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{isAr ? 'إضافة قسم جديد' : 'Add Section'}</span>
                          </button>
                        </div>

                        <div className="space-y-2">
                          {editFolderSections.map((sec, sIdx) => {
                            const secCount = activeExamQuestions.filter((q) => q.sectionId === sec.id).length;
                            return (
                              <div
                                key={sec.id}
                                className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60"
                              >
                                <span className="text-xs font-bold text-slate-500 w-6 text-center tabular-nums">
                                  {sIdx + 1}
                                </span>
                                <input
                                  type="text"
                                  dir={editFolderLang === 'en' ? 'ltr' : 'rtl'}
                                  value={sec.title}
                                  onChange={(e) =>
                                    setEditFolderSections((prev) =>
                                      prev.map((item, i) => (i === sIdx ? { ...item, title: e.target.value } : item))
                                    )
                                  }
                                  placeholder={isAr ? 'عنوان القسم' : 'Section title'}
                                  className="flex-1 min-w-[160px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                                <input
                                  type="text"
                                  dir={editFolderLang === 'en' ? 'ltr' : 'rtl'}
                                  value={sec.instructions || ''}
                                  onChange={(e) =>
                                    setEditFolderSections((prev) =>
                                      prev.map((item, i) =>
                                        i === sIdx ? { ...item, instructions: e.target.value } : item
                                      )
                                    )
                                  }
                                  placeholder={isAr ? 'تعليمات مختصرة للقسم (اختياري)' : 'Section instructions (optional)'}
                                  className="flex-1 min-w-[160px] px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                                <span className="text-xs text-slate-500 tabular-nums shrink-0 px-1.5">
                                  {secCount} {isAr ? 'س' : 'Q'}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={sIdx === 0}
                                    onClick={() =>
                                      setEditFolderSections((prev) => {
                                        const next = [...prev];
                                        [next[sIdx - 1], next[sIdx]] = [next[sIdx], next[sIdx - 1]];
                                        return next;
                                      })
                                    }
                                    className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={sIdx === editFolderSections.length - 1}
                                    onClick={() =>
                                      setEditFolderSections((prev) => {
                                        const next = [...prev];
                                        [next[sIdx + 1], next[sIdx]] = [next[sIdx], next[sIdx + 1]];
                                        return next;
                                      })
                                    }
                                    className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  {editFolderSections.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditFolderSections((prev) => prev.filter((_, i) => i !== sIdx))
                                      }
                                      title={
                                        secCount > 0
                                          ? isAr
                                            ? 'حذف القسم (تُرحّل أسئلته للقسم الأول عند الحفظ)'
                                            : 'Delete section (questions move to first section on save)'
                                          : isAr
                                          ? 'حذف القسم'
                                          : 'Delete section'
                                      }
                                      className="p-1 rounded border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setFolderEditOpen(false)}
                          className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          disabled={savingFolderMeta}
                          className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50"
                        >
                          {savingFolderMeta
                            ? '...'
                            : isAr
                            ? 'حفظ تعديلات المجلد والأقسام'
                            : 'Save Folder & Sections'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Exam Readiness & Marks Audit Strip */}
                  {activeExamQuestions.length > 0 && (
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                          {auditIssuesCount === 0 ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          )}
                          <span>
                            {auditIssuesCount === 0
                              ? isAr
                                ? 'جاهزية الامتحان مكتملة: الدرجات ومفاتيح الإجابة مضبوطة'
                                : 'Exam Ready: Marks balance & answer keys verified'
                              : isAr
                              ? 'فحص جاهزية الورقة والدرجات:'
                              : 'Exam Readiness Audit:'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300 tabular-nums">
                          <span>
                            {isAr ? 'مجموع الدرجات:' : 'Marks:'}{' '}
                            <strong
                              className={
                                marksRemaining === 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }
                            >
                              {currentMarksSum} / {activeExam.totalMarks}
                            </strong>
                          </span>
                          {missingModelAnswerQs.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuestion(missingModelAnswerQs[0]);
                                setView('question_editor');
                              }}
                              className="text-red-600 dark:text-red-400 font-semibold hover:underline"
                            >
                              {isAr
                                ? `${missingModelAnswerQs.length} بدون نموذج إجابة (إصلاح)`
                                : `${missingModelAnswerQs.length} missing model answer (Fix)`}
                            </button>
                          )}
                          {missingCorrectMcqQs.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuestion(missingCorrectMcqQs[0]);
                                setView('question_editor');
                              }}
                              className="text-red-600 dark:text-red-400 font-semibold hover:underline"
                            >
                              {isAr
                                ? `${missingCorrectMcqQs.length} اختياري بلا إجابة محددة (إصلاح)`
                                : `${missingCorrectMcqQs.length} MCQ without correct choice (Fix)`}
                            </button>
                          )}
                        </div>
                      </div>

                      {!activeExam.isLocked && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={auditBusy}
                            onClick={handleDistributeMarksEqually}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            {auditBusy
                              ? '...'
                              : isAr
                              ? `توزيع ${activeExam.totalMarks} درجة بالتساوي`
                              : `Distribute ${activeExam.totalMarks} Marks Evenly`}
                          </button>
                          {marksRemaining !== 0 && currentMarksSum > 0 && (
                            <button
                              type="button"
                              onClick={() => handleAdjustExamTotalMarks(currentMarksSum)}
                              className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-semibold whitespace-nowrap shrink-0 tabular-nums"
                            >
                              {isAr
                                ? `مطابقة الدرجة الكلية (${currentMarksSum})`
                                : `Sync Total to ${currentMarksSum}`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Smart Marks Completion Assistant */}
                  {!activeExam.isLocked && marksRemaining > 0 && (
                    <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                          <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                          <span>
                            {isAr
                              ? `متبقي ${marksRemaining} درجة للوصول إلى الدرجة الكلية للامتحان (${activeExam.totalMarks}).`
                              : `${marksRemaining} marks remaining to reach the exam total (${activeExam.totalMarks}).`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSmartFillOpen((o) => !o)}
                            className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 font-semibold hover:bg-blue-50"
                          >
                            {isAr
                              ? `اقتراح استكمال ذكي من البنك (${smartBankCandidates.length})`
                              : `Smart Bank Suggestions (${smartBankCandidates.length})`}
                          </button>
                          {smartBankCandidates.length > 0 && (
                            <button
                              type="button"
                              disabled={smartFillBusy}
                              onClick={() => handleSmartAutoCompleteFromBank(smartBankCandidates, marksRemaining)}
                              className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold disabled:opacity-50"
                            >
                              {smartFillBusy
                                ? '...'
                                : isAr
                                ? 'إكمال الدرجة تلقائياً'
                                : 'Auto-Complete Marks'}
                            </button>
                          )}
                        </div>
                      </div>

                      {smartFillOpen && (
                        <div className="pt-3 border-t border-blue-200/70 dark:border-blue-800 space-y-2">
                          {smartBankCandidates.length === 0 ? (
                            <div className="text-slate-500">
                              {isAr
                                ? 'لا توجد أسئلة متاحة حالياً في البنك تلائم الدرجة المتبقية.'
                                : 'No available bank questions match the remaining marks.'}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {smartBankCandidates.slice(0, 6).map((cand) => (
                                <div
                                  key={cand.id}
                                  className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="text-xs text-slate-500 tabular-nums">
                                      {cand.subject} · {getQuestionTypeLabel(cand.type, language)} ·{' '}
                                      <strong className="text-blue-700 dark:text-blue-400">
                                        {cand.marks} {isAr ? 'درجة' : 'pts'}
                                      </strong>
                                    </div>
                                    <div className="truncate font-medium text-slate-800 dark:text-slate-200">
                                      {cand.stemHtml.replace(/<[^>]+>/g, ' ').trim()}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleImportQuestionToExam(cand)}
                                    className="px-2.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white font-semibold shrink-0 tabular-nums"
                                  >
                                    + {cand.marks}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {!activeExam.isLocked && marksRemaining < 0 && (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 tabular-nums">
                      <div className="flex items-center gap-2 font-medium">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? `مجموع درجات الأسئلة (${currentMarksSum}) يتجاوز الدرجة الكلية المحددة للمجلد (${activeExam.totalMarks}).`
                            : `Question marks sum (${currentMarksSum}) exceeds folder total marks (${activeExam.totalMarks}).`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAdjustExamTotalMarks(currentMarksSum)}
                        className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold"
                      >
                        {isAr ? `ضبط الدرجة الكلية إلى ${currentMarksSum}` : `Update Total to ${currentMarksSum}`}
                      </button>
                    </div>
                  )}

                  {!activeExam.isLocked && marksRemaining === 0 && activeExamQuestions.length > 0 && (
                    <div className="px-4 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 tabular-nums">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {isAr
                          ? `توزيع الدرجات مكتمل ومتطابق تماماً (${currentMarksSum} / ${activeExam.totalMarks}).`
                          : `Exam marks balance is exact (${currentMarksSum} / ${activeExam.totalMarks}).`}
                      </span>
                    </div>
                  )}

                  {activeExam.isLocked && (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
                      <div className="flex items-center gap-2 font-medium">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>
                          {isAr
                            ? 'هذا الامتحان مقفول حالياً لحمايته من التعديل أو الحذف العرضي. لا يمكن إضافة أو حذف أسئلة حتى يتم فك القفل.'
                            : 'This exam is currently locked to prevent accidental edits or deletion. Unlock it to modify questions.'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleLockExam(activeExam)}
                        className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold"
                      >
                        {isAr ? 'فك القفل الآن' : 'Unlock Now'}
                      </button>
                    </div>
                  )}

                  {/* Folder Workspace Mode Switcher: Live Editable Questions vs Read-Only Exported Template Archive */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setFolderViewTab('questions')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                          folderViewTab === 'questions'
                            ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-950'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{isAr ? `الأسئلة داخل المجلد (${activeExamQuestions.length})` : `Folder Questions (${activeExamQuestions.length})`}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFolderViewTab('exports_archive')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                          folderViewTab === 'exports_archive'
                            ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-950'
                        }`}
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>
                          {isAr
                            ? `أرشيف النسخ المصدّرة على القوالب (${examExports.length})`
                            : `Exported Template Archive (${examExports.length})`}
                        </span>
                      </button>
                    </div>

                    {folderViewTab === 'exports_archive' && activeExamQuestions.length > 0 && (
                      <button
                        type="button"
                        disabled={archiveBusy}
                        onClick={() =>
                          archiveExamExportSnapshot(activeExam, 'snapshot', activeExamQuestions, { silent: false })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        <BookmarkCheck className="w-3.5 h-3.5" />
                        <span>
                          {archiveBusy
                            ? '...'
                            : isAr
                            ? 'حفظ نسخة جديدة على القالب الحالي'
                            : 'Save Snapshot on Current Template'}
                        </span>
                      </button>
                    )}
                  </div>

                  {folderViewTab === 'exports_archive' ? (
                    <div className="space-y-4">
                      {examExports.length === 0 ? (
                        <div className="p-12 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
                          <History className="w-10 h-10 mx-auto text-slate-400" />
                          <div className="font-bold text-sm text-slate-900 dark:text-white">
                            {isAr ? 'لا توجد نسخ مصدّرة مؤرشفة على القوالب بعد' : 'No Archived Template Exports Yet'}
                          </div>
                          <p className="text-xs text-slate-500 max-w-lg mx-auto">
                            {isAr
                              ? 'كلما قمت بتنزيل ملف PDF أو Word (.docx) أو طباعة الورقة أو النماذج، تُحفظ نسخة قراءة مستقلة هنا بهيئة القالب المستخدم آنذاك دون التأثير على أسئلة المجلد الأصلية.'
                              : 'Whenever you download PDF, Word (.docx), or print any paper/form, a read-only formatted snapshot is automatically preserved here without touching your editable folder questions.'}
                          </p>
                          {activeExamQuestions.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setView('master_preview')}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>{isAr ? 'الانتقال للمعاينة والطباعة A4' : 'Open A4 Preview & Print'}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {examExports.map((exp) => {
                            const fmtLabel =
                              exp.exportFormat === 'pdf'
                                ? 'PDF A4'
                                : exp.exportFormat === 'docx'
                                ? 'Word (.docx)'
                                : exp.exportFormat === 'print'
                                ? isAr
                                  ? 'طباعة رسمية'
                                  : 'Printed Copy'
                                : isAr
                                ? 'لقطة قالب محفوظة'
                                : 'Template Snapshot';
                            const archivedExamObj: ExamFolder = {
                              ...activeExam,
                              title: exp.title,
                              language: exp.examLanguage,
                              durationMinutes: exp.durationMinutes,
                              totalMarks: exp.totalMarks,
                              sections: exp.sections,
                              template: exp.templateSnapshot,
                            };
                            const archivedVerObj: ExamVersion | null = exp.seed
                              ? {
                                  id: exp.id,
                                  examId: exp.examId,
                                  teacherId: exp.teacherId,
                                  strategy: 'shuffle_questions',
                                  versionLabel: exp.versionLabel,
                                  seed: exp.seed,
                                  questions: exp.questions,
                                  answerKey: exp.answerKey || [],
                                  totalMarks: exp.totalMarks,
                                  difficultyBreakdown: { easy: 0, medium: 0, hard: 0 },
                                  createdAt: exp.createdAt,
                                }
                              : null;
                            return (
                              <div
                                key={exp.id}
                                className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-xs text-slate-500 tabular-nums">
                                        {fmtLabel} · {exp.versionLabel} · {new Date(exp.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                                      </div>
                                      <h3 className="font-bold text-sm text-slate-950 dark:text-white truncate mt-0.5">
                                        {exp.title}
                                      </h3>
                                    </div>
                                    <span className="text-xs font-mono text-slate-500 shrink-0 tabular-nums">
                                      {exp.questions.length} {isAr ? 'س' : 'Q'} · {exp.totalMarks} {isAr ? 'د' : 'pts'}
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 dark:text-slate-400">
                                    {isAr ? 'تخطيط الترويسة:' : 'Header Layout:'}{' '}
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">{exp.templateName}</span>
                                    {exp.integrityDigest && (
                                      <span className="ms-2 font-mono text-xs text-slate-400">#{exp.integrityDigest.slice(0, 8)}</span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewArchiveShowKey(false);
                                      setPreviewArchivedExport(exp);
                                    }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>{isAr ? 'معاينة A4 وطباعة' : 'View A4 & Print'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      exportExamVersionToDocx(
                                        archivedExamObj,
                                        archivedVerObj,
                                        exp.questions,
                                        Boolean(archivedVerObj && exp.answerKey && exp.answerKey.length > 0)
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Word</span>
                                  </button>
                                  {!activeExam.isLocked && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteExamExport(exp.id)}
                                      className="p-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                                      aria-label={isAr ? 'حذف السجل' : 'Delete export record'}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                  {/* Section Filter Bar & Quick Inline Composer Trigger */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {activeExam.sections.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setFolderSectionFilter('all')}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                            folderSectionFilter === 'all'
                              ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-950'
                          }`}
                        >
                          {isAr ? `الكل (${activeExamQuestions.length})` : `All (${activeExamQuestions.length})`}
                        </button>
                        {activeExam.sections.map((sec, sIdx) => {
                          const secQs = activeExamQuestions.filter(
                            (q) => (q.sectionId || activeExam.sections[0]?.id) === sec.id
                          );
                          const secSum = secQs.reduce((acc, item) => acc + Number(item.marks), 0);
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => setFolderSectionFilter(sec.id)}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                                folderSectionFilter === sec.id
                                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950'
                              }`}
                            >
                              {sec.title || (isAr ? `القسم ${sIdx + 1}` : `Section ${sIdx + 1}`)} ({secQs.length} · {secSum})
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {!activeExam.isLocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickComposerOpen((o) => !o);
                          if (!quickSectionId && activeExam.sections[0]?.id) {
                            setQuickSectionId(activeExam.sections[0].id);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                          quickComposerOpen
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        <span>{isAr ? 'تأليف سريع داخل المجلد' : 'Quick Inline Composer'}</span>
                      </button>
                    )}
                  </div>

                  {/* Quick Inline Question Composer Panel */}
                  {!activeExam.isLocked && quickComposerOpen && (
                    <form
                      onSubmit={handleQuickInlineSubmit}
                      className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                          {isAr ? 'تأليف سؤال سريع دون مغادرة المجلد' : 'Rapid Inline Question Authoring'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setQuickComposerOpen(false)}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <select
                          value={quickType}
                          onChange={(e) => setQuickType(e.target.value as 'mcq_single' | 'true_false' | 'short_essay')}
                          className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="mcq_single">{isAr ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
                          <option value="true_false">{isAr ? 'صح أم خطأ' : 'True / False'}</option>
                          <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Essay'}</option>
                        </select>
                        {activeExam.sections.length > 0 && (
                          <select
                            value={quickSectionId || activeExam.sections[0].id}
                            onChange={(e) => setQuickSectionId(e.target.value)}
                            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            {activeExam.sections.map((sec) => (
                              <option key={sec.id} value={sec.id}>
                                {sec.title}
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          type="number"
                          min={0.5}
                          step={0.5}
                          value={quickMarks}
                          onChange={(e) => setQuickMarks(Number(e.target.value))}
                          className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          placeholder={isAr ? 'الدرجة' : 'Marks'}
                        />
                      </div>

                      <input
                        type="text"
                        value={quickStem}
                        onChange={(e) => setQuickStem(e.target.value)}
                        placeholder={isAr ? 'اكتب رأس السؤال هنا...' : 'Enter question prompt...'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />

                      {quickType === 'mcq_single' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {quickOpts.map((optVal, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="quickCorrectOpt"
                                checked={quickCorrectOptIdx === oIdx}
                                onChange={() => setQuickCorrectOptIdx(oIdx)}
                                className="w-4 h-4 accent-blue-700"
                              />
                              <input
                                type="text"
                                value={optVal}
                                onChange={(e) =>
                                  setQuickOpts((prev) => prev.map((x, i) => (i === oIdx ? e.target.value : x)))
                                }
                                placeholder={`${isAr ? 'الاختيار' : 'Option'} ${oIdx + 1}`}
                                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {quickType === 'true_false' && (
                        <div className="flex items-center gap-6 text-xs font-medium">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              checked={quickTfCorrect === true}
                              onChange={() => setQuickTfCorrect(true)}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'الإجابة: صح' : 'Correct: True'}</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              checked={quickTfCorrect === false}
                              onChange={() => setQuickTfCorrect(false)}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'الإجابة: خطأ' : 'Correct: False'}</span>
                          </label>
                        </div>
                      )}

                      {quickType === 'short_essay' && (
                        <input
                          type="text"
                          value={quickEssayAns}
                          onChange={(e) => setQuickEssayAns(e.target.value)}
                          placeholder={isAr ? 'الإجابة النموذجية المختصرة...' : 'Concise model answer...'}
                          className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={quickSaving}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{quickSaving ? '...' : isAr ? 'إضافة فورية للمجلد' : 'Add Immediately'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Questions List */}
                  {activeExamQuestions.length === 0 ? (
                    <div className="p-12 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-4">
                      <FileText className="w-10 h-10 mx-auto text-slate-400" />
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {isAr ? 'هذا المجلد لا يحتوي على أسئلة بعد.' : 'No questions in this folder yet.'}
                      </p>
                      <div className="flex flex-wrap justify-center gap-3">
                        <button
                          type="button"
                          disabled={Boolean(activeExam.isLocked)}
                          onClick={() => {
                            setEditingQuestion(null);
                            setView('question_editor');
                          }}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white disabled:opacity-50"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{isAr ? 'إضافة سؤال جديد' : 'Add New Question'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(activeExam.isLocked)}
                          onClick={() => {
                            setImportSource('bank');
                            setView('import_from_bank');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-50"
                        >
                          <Database className="w-4 h-4" />
                          <span>{isAr ? 'استيراد من بنك الأسئلة' : 'Import from Bank'}</span>
                        </button>
                        {installedPullSources.length > 0 && (
                          <button
                            type="button"
                            disabled={Boolean(activeExam.isLocked)}
                            onClick={() => {
                              setImportSource(installedPullSources[0].slug);
                              setView('import_from_bank');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 disabled:opacity-50"
                          >
                            <Store className="w-4 h-4" />
                            <span>{isAr ? 'سحب من المكتبات المثبتة' : 'Pull from Libraries'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={Boolean(activeExam.isLocked)}
                          onClick={() => setView('bulk_import')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-50"
                        >
                          <Upload className="w-4 h-4" />
                          <span>{isAr ? 'استيراد جماعي (CSV)' : 'Bulk Import (CSV)'}</span>
                        </button>
                        {hasPlaneGeometry && (
                          <button
                            type="button"
                            disabled={Boolean(activeExam.isLocked)}
                            onClick={() => {
                              setEditingQuestion(null);
                              setInitialStudioShapeId(null);
                              setView('geometry_studio');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 disabled:opacity-50"
                          >
                            <Compass className="w-4 h-4" />
                            <span>{isAr ? 'استيراد من الهندسة المستوية' : 'Import from Geometry'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Multi-Select Bulk Question Bar */}
                      {!activeExam.isLocked && filteredFolderQuestions.length > 0 && (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-3 tabular-nums">
                            <button
                              type="button"
                              onClick={() => {
                                setBulkDeleteConfirm(false);
                                const visibleIds = filteredFolderQuestions.map((fq) => fq.id);
                                const allSelected = visibleIds.every((id) => selectedFolderQIds.includes(id));
                                setSelectedFolderQIds(allSelected ? [] : visibleIds);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap shrink-0"
                            >
                              {filteredFolderQuestions.every((fq) => selectedFolderQIds.includes(fq.id))
                                ? isAr
                                  ? 'إلغاء تحديد الكل'
                                  : 'Clear Selection'
                                : isAr
                                ? `تحديد المعروض (${filteredFolderQuestions.length})`
                                : `Select All (${filteredFolderQuestions.length})`}
                            </button>
                            <span className="text-slate-500">
                              {isAr ? `المحدد: ${selectedFolderQIds.length}` : `Selected: ${selectedFolderQIds.length}`}
                            </span>
                          </div>

                          {selectedFolderQIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                              {activeExam.sections.length > 1 && (
                                <div className="flex items-center gap-1">
                                  <select
                                    value={bulkTargetSectionId || activeExam.sections[0]?.id}
                                    onChange={(e) => setBulkTargetSectionId(e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 max-w-[160px]"
                                  >
                                    {activeExam.sections.map((sec) => (
                                      <option key={sec.id} value={sec.id}>
                                        {sec.title}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    disabled={folderBulkBusy}
                                    onClick={handleBulkMoveFolderQuestions}
                                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                                  >
                                    {isAr ? 'نقل للقسم' : 'Move Section'}
                                  </button>
                                </div>
                              )}

                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={0.5}
                                  step={0.5}
                                  value={bulkFixedMarks}
                                  onChange={(e) => setBulkFixedMarks(Number(e.target.value))}
                                  className="w-16 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                                  aria-label={isAr ? 'تعيين الدرجة' : 'Set marks'}
                                />
                                <button
                                  type="button"
                                  disabled={folderBulkBusy}
                                  onClick={handleBulkSetFolderMarks}
                                  className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                                >
                                  {isAr ? 'تعيين الدرجة' : 'Set Marks'}
                                </button>
                              </div>

                              {!bulkDeleteConfirm ? (
                                <button
                                  type="button"
                                  disabled={folderBulkBusy}
                                  onClick={() => setBulkDeleteConfirm(true)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 font-semibold whitespace-nowrap shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'حذف المحدد' : 'Delete Selected'}</span>
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={folderBulkBusy}
                                    onClick={handleBulkDeleteFolderQuestions}
                                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                                  >
                                    {folderBulkBusy
                                      ? '...'
                                      : isAr
                                      ? `تأكيد حذف (${selectedFolderQIds.length})`
                                      : `Confirm Delete (${selectedFolderQIds.length})`}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setBulkDeleteConfirm(false)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                                  >
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {filteredFolderQuestions.map((q) => {
                        const idx = activeExamQuestions.findIndex((item) => item.id === q.id);
                        const isQSelected = selectedFolderQIds.includes(q.id);
                        return (
                        <div
                          key={q.id}
                          draggable={!activeExam.isLocked && folderSectionFilter === 'all'}
                          onDragStart={() => setDraggedQuestionIndex(idx)}
                          onDragOver={(e) => {
                            if (!activeExam.isLocked && folderSectionFilter === 'all') e.preventDefault();
                          }}
                          onDrop={() => {
                            if (
                              activeExam.isLocked ||
                              folderSectionFilter !== 'all' ||
                              draggedQuestionIndex === null ||
                              draggedQuestionIndex === idx
                            ) {
                              setDraggedQuestionIndex(null);
                              return;
                            }
                            const copy = [...activeExamQuestions];
                            const [moved] = copy.splice(draggedQuestionIndex, 1);
                            copy.splice(idx, 0, moved);
                            setDraggedQuestionIndex(null);
                            handleReorderQuestions(copy.map((item) => item.id));
                          }}
                          onDragEnd={() => setDraggedQuestionIndex(null)}
                          className={`p-5 rounded-xl bg-white dark:bg-slate-900 border transition-colors space-y-3 ${
                            draggedQuestionIndex === idx
                              ? 'border-blue-600 opacity-70'
                              : isQSelected
                              ? 'border-blue-600'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                            <div className="flex flex-wrap items-center gap-2 tabular-nums">
                              {!activeExam.isLocked && (
                                <input
                                  type="checkbox"
                                  checked={isQSelected}
                                  onChange={() => handleToggleFolderQSelection(q.id)}
                                  className="w-4 h-4 accent-blue-700 shrink-0 cursor-pointer"
                                  aria-label={isAr ? 'تحديد السؤال' : 'Select question'}
                                />
                              )}
                              {!activeExam.isLocked && folderSectionFilter === 'all' && (
                                <GripVertical
                                  className="w-4 h-4 text-slate-400 cursor-grab shrink-0"
                                  aria-label={isAr ? 'اسحب لإعادة الترتيب' : 'Drag to reorder'}
                                />
                              )}
                              <span className="font-bold text-slate-900 dark:text-white">
                                {isAr ? `السؤال ${idx + 1}` : `Question ${idx + 1}`}
                              </span>
                              <span>·</span>
                              <span>{getQuestionTypeLabel(q.type, language)}</span>
                              <span>·</span>
                              <span>{isAr ? DIFFICULTY_LABELS[q.difficulty].ar : DIFFICULTY_LABELS[q.difficulty].en}</span>
                              <span>·</span>
                              <div className="inline-flex items-center gap-1">
                                {!activeExam.isLocked && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjustMarks(q, -0.5)}
                                    className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                                    title={isAr ? 'إنقاص نصف درجة' : '-0.5 mark'}
                                  >
                                    -
                                  </button>
                                )}
                                <span className="font-semibold text-blue-700 dark:text-blue-400 px-1">
                                  {q.marks} {isAr ? 'درجة' : 'pts'}
                                </span>
                                {!activeExam.isLocked && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjustMarks(q, 0.5)}
                                    className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                                    title={isAr ? 'زيادة نصف درجة' : '+0.5 mark'}
                                  >
                                    +
                                  </button>
                                )}
                              </div>
                              {['mcq_single', 'mcq_multi', 'mcq_justify', 'assertion_reason'].includes(q.type) && (
                                <button
                                  type="button"
                                  disabled={Boolean(activeExam.isLocked)}
                                  onClick={() => handleToggleQuestionOptionOrder(q)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-bold transition-colors disabled:opacity-60 ${
                                    q.lockOptionOrder
                                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                                      : 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50'
                                  }`}
                                  title={
                                    isAr
                                      ? 'اضغط للتبديل بين تثبيت الاختيارات أو ترتيبها عشوائياً في النماذج'
                                      : 'Click to toggle fixed vs shuffled option order across versions'
                                  }
                                >
                                  {q.lockOptionOrder ? (
                                    <Lock className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <Shuffle className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>
                                    {q.lockOptionOrder
                                      ? isAr
                                        ? 'تثبيت الاختيارات'
                                        : 'Fixed Options'
                                      : isAr
                                      ? 'اختيارات عشوائية'
                                      : 'Shuffle Options'}
                                  </span>
                                </button>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {!activeExam.isLocked && activeExam.sections.length > 1 && (
                                <select
                                  value={q.sectionId || activeExam.sections[0]?.id}
                                  onChange={(e) => handleMoveQuestionSection(q, e.target.value)}
                                  className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 max-w-[140px]"
                                  aria-label={isAr ? 'القسم' : 'Section'}
                                >
                                  {activeExam.sections.map((sec) => (
                                    <option key={sec.id} value={sec.id}>
                                      {sec.title}
                                    </option>
                                  ))}
                                </select>
                              )}
                              {!activeExam.isLocked && folderSectionFilter === 'all' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveQuestion(idx, -1)}
                                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                                    title={isAr ? 'تحريك لأعلى' : 'Move Up'}
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === activeExamQuestions.length - 1}
                                    onClick={() => handleMoveQuestion(idx, 1)}
                                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                                    title={isAr ? 'تحريك لأسفل' : 'Move Down'}
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {q.geometryScene && !activeExam.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (hasPlaneGeometry) {
                                      setEditingQuestion(q);
                                      setInitialStudioShapeId(null);
                                      setView('geometry_studio');
                                    } else {
                                      setView('libraries_store');
                                      notify(
                                        isAr
                                          ? 'فعّل مكتبة الهندسة المستوية من المتجر لتعديل الرسم.'
                                          : 'Enable Plane Geometry Lab from the store to edit.',
                                        'info'
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-semibold"
                                >
                                  <Compass className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'تعديل الشكل الهندسي' : 'Edit Figure'}</span>
                                </button>
                              )}
                              {q.physicsScene && !activeExam.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (hasPhysicsStudio) {
                                      setEditingQuestion(q);
                                      setInitialPhysicsShapeId(null);
                                      setView('physics_studio');
                                    } else {
                                      setView('libraries_store');
                                      notify(
                                        isAr
                                          ? 'فعّل مختبر الفيزياء والدوائر من المتجر لتعديل المخطط.'
                                          : 'Enable Physics & Circuits Lab from the store to edit.',
                                        'info'
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-semibold"
                                >
                                  <Cpu className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'تعديل المخطط الفيزيائي' : 'Edit Schematic'}</span>
                                </button>
                              )}
                              {q.chemistryScene && !activeExam.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (hasChemStudio) {
                                      setEditingQuestion(q);
                                      setInitialChemShapeId(null);
                                      setView('chemistry_studio');
                                    } else {
                                      setView('libraries_store');
                                      notify(
                                        isAr
                                          ? 'فعّل مختبر الكيمياء والتفاعلات من المتجر لتعديل البنية.'
                                          : 'Enable Organic Chemistry Lab from the store to edit.',
                                        'info'
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold"
                                >
                                  <FlaskConical className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'تعديل البنية الكيميائية' : 'Edit Structure'}</span>
                                </button>
                              )}
                              {q.algebraScene && !activeExam.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (hasAlgebraStudio) {
                                      setEditingQuestion(q);
                                      setInitialAlgebraShapeId(null);
                                      setView('algebra_studio');
                                    } else {
                                      setView('libraries_store');
                                      notify(
                                        isAr
                                          ? 'فعّل مختبر الجبر والتفاضل والبيانيات من المتجر لتعديل الرسم.'
                                          : 'Enable Algebra & Calculus Lab from the store to edit.',
                                        'info'
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 font-semibold"
                                >
                                  <Calculator className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'تعديل الرسم الرياضي' : 'Edit Math Graph'}</span>
                                </button>
                              )}
                              {!activeExam.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateQuestion(q)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                                  title={isAr ? 'تكرار السؤال' : 'Duplicate Question'}
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'تكرار' : 'Duplicate'}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={Boolean(activeExam.isLocked)}
                                onClick={() => {
                                  setEditingQuestion(q);
                                  setView('question_editor');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-50"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{isAr ? 'تعديل' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(activeExam.isLocked)}
                                onClick={() => handleDeleteQuestion(q.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{isAr ? 'حذف' : 'Delete'}</span>
                              </button>
                            </div>
                          </div>

                          {(() => {
                            const hasGeo = Boolean(q.geometryScene);
                            const hasPhy = !hasGeo && Boolean(q.physicsScene);
                            const hasChem = !hasGeo && !hasPhy && Boolean(q.chemistryScene);
                            const hasAlg = !hasGeo && !hasPhy && !hasChem && Boolean(q.algebraScene);
                            const hasImg = !hasGeo && !hasPhy && !hasChem && !hasAlg && Boolean(q.imageUrl);
                            const activePlacement = hasGeo
                              ? q.geometryPlacement
                              : hasPhy
                              ? q.physicsPlacement
                              : hasChem
                              ? q.chemistryPlacement
                              : hasAlg
                              ? q.algebraPlacement
                              : q.imagePlacement;
                            const activeScale = hasGeo
                              ? q.geometryScalePct
                              : hasPhy
                              ? q.physicsScalePct
                              : hasChem
                              ? q.chemistryScalePct
                              : hasAlg
                              ? q.algebraScalePct
                              : q.imageScalePct;
                            const qRtl = (q.language || activeExam.language) !== 'en';
                            const qDir: 'rtl' | 'ltr' = qRtl ? 'rtl' : 'ltr';
                            const isSide = isSideMediaPlacement(activePlacement);
                            const sideRowCls =
                              activePlacement === 'right'
                                ? qRtl
                                  ? 'flex-row-reverse'
                                  : 'flex-row'
                                : activePlacement === 'left'
                                ? qRtl
                                  ? 'flex-row'
                                  : 'flex-row-reverse'
                                : activePlacement === 'side_start'
                                ? 'flex-row-reverse'
                                : 'flex-row';

                            if (isSide && (hasGeo || hasPhy || hasChem || hasAlg || hasImg)) {
                              const sideW =
                                typeof activeScale === 'number'
                                  ? `${Math.max(18, Math.min(50, Math.round(activeScale * 0.5)))}%`
                                  : undefined;
                              return (
                                <div dir={qDir} className={`flex items-start justify-between gap-4 ${sideRowCls}`}>
                                  <div className="text-sm flex-1 min-w-0">
                                    <SafeRichContent html={q.stemHtml} dir={qDir} />
                                  </div>
                                  <div className={sideW ? 'shrink-0' : 'w-44 shrink-0'} style={sideW ? { width: sideW } : undefined}>
                                    {hasGeo && q.geometryScene ? (
                                      <GeometrySvgRenderer
                                        scene={q.geometryScene}
                                        className="max-h-40 w-full rounded border border-slate-200 bg-white"
                                      />
                                    ) : hasPhy && q.physicsScene ? (
                                      <PhysicsSvgRenderer
                                        scene={q.physicsScene}
                                        className="max-h-40 w-full rounded border border-slate-200 bg-white"
                                      />
                                    ) : hasChem && q.chemistryScene ? (
                                      <ChemistrySvgRenderer
                                        scene={q.chemistryScene}
                                        className="max-h-40 w-full rounded border border-slate-200 bg-white"
                                      />
                                    ) : hasAlg && q.algebraScene ? (
                                      <AlgebraSvgRenderer
                                        scene={q.algebraScene}
                                        className="max-h-40 w-full rounded border border-slate-200 bg-white"
                                      />
                                    ) : hasImg && q.imageUrl ? (
                                      <img
                                        src={q.imageUrl}
                                        alt="Question visual"
                                        referrerPolicy="no-referrer"
                                        className="max-h-40 w-full rounded border border-slate-200 object-contain bg-white"
                                      />
                                    ) : null}
                                  </div>
                                </div>
                              );
                            }

                            const customPct =
                              typeof activeScale === 'number'
                                ? `${Math.max(15, Math.min(100, activeScale))}%`
                                : undefined;
                            const belowAlign = activePlacement === 'center' ? 'pt-1 flex justify-center' : 'pt-1';

                            return (
                              <div dir={qDir}>
                                <div className="text-sm">
                                  <SafeRichContent html={q.stemHtml} dir={qDir} />
                                </div>
                                {hasGeo && q.geometryScene ? (
                                  <div className={belowAlign}>
                                    <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                      <GeometrySvgRenderer
                                        scene={q.geometryScene}
                                        className="max-h-44 w-full rounded border border-slate-200 bg-white"
                                      />
                                    </div>
                                  </div>
                                ) : hasPhy && q.physicsScene ? (
                                  <div className={belowAlign}>
                                    <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                      <PhysicsSvgRenderer
                                        scene={q.physicsScene}
                                        className="max-h-44 w-full rounded border border-slate-200 bg-white"
                                      />
                                    </div>
                                  </div>
                                ) : hasChem && q.chemistryScene ? (
                                  <div className={belowAlign}>
                                    <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                      <ChemistrySvgRenderer
                                        scene={q.chemistryScene}
                                        className="max-h-44 w-full rounded border border-slate-200 bg-white"
                                      />
                                    </div>
                                  </div>
                                ) : hasAlg && q.algebraScene ? (
                                  <div className={belowAlign}>
                                    <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                      <AlgebraSvgRenderer
                                        scene={q.algebraScene}
                                        className="max-h-44 w-full rounded border border-slate-200 bg-white"
                                      />
                                    </div>
                                  </div>
                                ) : hasImg && q.imageUrl ? (
                                  <div className={belowAlign}>
                                    <img
                                      src={q.imageUrl}
                                      alt="Question visual"
                                      referrerPolicy="no-referrer"
                                      style={customPct ? { width: customPct, maxWidth: '100%', height: 'auto' } : undefined}
                                      className="max-h-44 rounded border border-slate-200 object-contain"
                                    />
                                  </div>
                                ) : null}
                              </div>
                            );
                          })()}
                        </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Dynamic Floating/Sticky Add Question Bar while scrolling */}
                  {!activeExam.isLocked && (
                    <div className="no-print sticky bottom-5 z-20 flex justify-center pointer-events-none">
                      <div className="pointer-events-auto flex flex-wrap items-center gap-2 p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-300 dark:border-slate-700 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(null);
                            setView('question_editor');
                          }}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{isAr ? 'إضافة سؤال جديد' : 'Add Question'}</span>
                        </button>
                        {hasPlaneGeometry && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuestion(null);
                              setInitialStudioShapeId(null);
                              setView('geometry_studio');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0"
                          >
                            <Compass className="w-4 h-4" />
                            <span>{isAr ? 'استيراد من الهندسة' : 'From Geometry'}</span>
                          </button>
                        )}
                        {hasPhysicsStudio && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuestion(null);
                              setInitialPhysicsShapeId(null);
                              setView('physics_studio');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 whitespace-nowrap shrink-0"
                          >
                            <Cpu className="w-4 h-4" />
                            <span>{isAr ? 'استيراد من الفيزياء' : 'From Physics'}</span>
                          </button>
                        )}
                        {hasChemStudio && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuestion(null);
                              setInitialChemShapeId(null);
                              setView('chemistry_studio');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                          >
                            <FlaskConical className="w-4 h-4" />
                            <span>{isAr ? 'استيراد من الكيمياء' : 'From Chemistry'}</span>
                          </button>
                        )}
                        {hasAlgebraStudio && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuestion(null);
                              setInitialAlgebraShapeId(null);
                              setView('algebra_studio');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-indigo-300 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 whitespace-nowrap shrink-0"
                          >
                            <Calculator className="w-4 h-4" />
                            <span>{isAr ? 'استيراد من الجبر' : 'From Algebra'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setImportSource('bank');
                            setView('import_from_bank');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          <Database className="w-4 h-4" />
                          <span>{isAr ? 'استيراد من البنك' : 'Import from Bank'}</span>
                        </button>
                        {installedPullSources.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setImportSource(installedPullSources[0].slug);
                              setView('import_from_bank');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                          >
                            <Store className="w-4 h-4" />
                            <span>{isAr ? 'سحب من مكتباتي المثبتة' : 'From Installed Libraries'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setView('bulk_import')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          <Upload className="w-4 h-4" />
                          <span>{isAr ? 'استيراد CSV' : 'Bulk CSV'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                    </>
                  )}
                </div>
                );
              })()}

              {/* FULL-PAGE QUESTION EDITOR */}
              {view === 'question_editor' && (
                <QuestionEditorPage
                  exam={activeExam}
                  banks={questionBanks}
                  initialBankId={activeExam ? null : activeBankId}
                  initialQuestion={editingQuestion}
                  initialType={initialQuestionType}
                  onBankCreated={(newBank) =>
                    setQuestionBanks((prev) => [newBank, ...prev.filter((b) => b.id !== newBank.id)])
                  }
                  onCancel={() => {
                    setInitialQuestionType(undefined);
                    setView(activeExam ? 'folder_detail' : 'bank');
                  }}
                  onSaved={(savedQ) => {
                    setAllQuestions((prev) => {
                      const exists = prev.some((x) => x.id === savedQ.id);
                      return exists ? prev.map((x) => (x.id === savedQ.id ? savedQ : x)) : [...prev, savedQ];
                    });
                    refreshBanks();
                    setEditingQuestion(null);
                    setInitialQuestionType(undefined);
                    setView(activeExam ? 'folder_detail' : 'bank');
                  }}
                  onSavedAndAddAnother={(savedQ) => {
                    setAllQuestions((prev) => {
                      const exists = prev.some((x) => x.id === savedQ.id);
                      return exists ? prev.map((x) => (x.id === savedQ.id ? savedQ : x)) : [...prev, savedQ];
                    });
                    refreshBanks();
                    setEditingQuestion(null);
                  }}
                />
              )}

              {/* FULL-PAGE TEMPLATE DESIGNER */}
              {view === 'template_designer' && activeExam && (
                <TemplateDesignerPage
                  exam={activeExam}
                  questions={activeExamQuestions}
                  onBack={() => setView('folder_detail')}
                  onUpdated={(updated) => {
                    setExams((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
                  }}
                />
              )}

              {/* FULL-PAGE VERSION GENERATOR */}
              {view === 'version_generator' && activeExam && (
                <VersionGeneratorPage
                  exam={activeExam}
                  examQuestions={activeExamQuestions}
                  bankQuestions={allQuestions}
                  savedVersions={examVersions}
                  onVersionsSaved={(vers) => setExamVersions(vers)}
                  onExportArchived={(rec) =>
                    setExamExports((prev) => [rec, ...prev.filter((x) => x.id !== rec.id)])
                  }
                  onToggleLockExam={handleToggleLockExam}
                  onBack={() => setView('folder_detail')}
                />
              )}

              {/* OBJECTIVE-ONLY FAST AUTO-GRADER */}
              {view === 'objective_grader' && activeExam && (
                <ObjectiveGraderPage
                  exam={activeExam}
                  savedVersions={examVersions}
                  onBack={() => setView('folder_detail')}
                  onGoToGenerator={() => setView('version_generator')}
                />
              )}

              {/* MASTER COPY A4 PREVIEW & PRINT */}
              {view === 'master_preview' && activeExam && (
                <div className="space-y-5">
                  <div className="no-print native-toolbar rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setView('folder_detail')}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
                    >
                      {isAr ? 'العودة للمجلد' : 'Back to Folder'}
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextHide = !activeExam.template.hideMasterCopyBadge;
                          const nextTemplate = { ...activeExam.template, hideMasterCopyBadge: nextHide };
                          setExams((prev) =>
                            prev.map((item) => (item.id === activeExam.id ? { ...item, template: nextTemplate } : item))
                          );
                          try {
                            await apiFetch(`/api/exams/${activeExam.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ template: nextTemplate, language: activeExam.language }),
                            });
                            notify(
                              nextHide
                                ? isAr
                                  ? 'تم إخفاء عبارة «النسخة الأساسية» عن الورقة الرئيسية'
                                  : 'Master Copy badge hidden'
                                : isAr
                                ? 'تم إظهار شارة «النسخة الأساسية»'
                                : 'Master Copy badge shown',
                              'success'
                            );
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Save failed', 'error');
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                          activeExam.template.hideMasterCopyBadge
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                            : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <EyeOff className="w-4 h-4" />
                        <span>
                          {activeExam.template.hideMasterCopyBadge
                            ? isAr
                              ? 'النسخة الأساسية: مخفية'
                              : 'Master Badge: Hidden'
                            : isAr
                            ? 'إخفاء «النسخة الأساسية»'
                            : 'Hide "Master Copy"'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={archiveBusy || activeExamQuestions.length === 0}
                        onClick={() =>
                          archiveExamExportSnapshot(activeExam, 'snapshot', activeExamQuestions, { silent: false })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                        title={isAr ? 'حفظ هذه الورقة على القالب الحالي في أرشيف المجلد' : 'Save formatted snapshot to folder template archive'}
                      >
                        <BookmarkCheck className="w-4 h-4" />
                        <span>{archiveBusy ? '...' : isAr ? 'حفظ في أرشيف القوالب' : 'Save to Archive'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={exportingMasterDocx}
                        onClick={async () => {
                          setExportingMasterDocx(true);
                          try {
                            await exportExamVersionToDocx(activeExam, null, activeExamQuestions, false);
                            archiveExamExportSnapshot(activeExam, 'docx', activeExamQuestions, { silent: true });
                            apiFetch('/api/security/log-event', {
                              method: 'POST',
                              body: JSON.stringify({
                                action: 'EXAM_EXPORTED_DOCX',
                                examId: activeExam.id,
                                details: `Downloaded Master DOCX for exam ${activeExam.title}`,
                              }),
                            }).catch(() => {});
                            notify(isAr ? 'تم تنزيل ملف Word (.docx) وحفظ نسخة في أرشيف القوالب' : 'Word (.docx) downloaded & archived', 'success');
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'DOCX export failed', 'error');
                          } finally {
                            setExportingMasterDocx(false);
                          }
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-indigo-300 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-4 h-4" />
                        <span>{exportingMasterDocx ? (isAr ? 'جاري التصدير...' : 'Exporting...') : isAr ? 'تنزيل Word (.docx)' : 'Download Word (.docx)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={exportingMasterPdf}
                        onClick={async () => {
                          setExportingMasterPdf(true);
                          try {
                            await exportA4ContainerToPdf(masterPreviewRef.current, `${activeExam.title}_master`, {
                              dpi: 300,
                            });
                            archiveExamExportSnapshot(activeExam, 'pdf', activeExamQuestions, { silent: true });
                            apiFetch('/api/security/log-event', {
                              method: 'POST',
                              body: JSON.stringify({
                                action: 'EXAM_EXPORTED_PDF',
                                examId: activeExam.id,
                                details: `Downloaded 300 DPI Master A4 PDF for exam ${activeExam.title}`,
                              }),
                            }).catch(() => {});
                            notify(isAr ? 'تم تنزيل ملف PDF A4 بدقة 300 DPI وحفظ نسخة في أرشيف القوالب' : 'A4 PDF (300 DPI) downloaded & archived', 'success');
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'PDF export failed', 'error');
                          } finally {
                            setExportingMasterPdf(false);
                          }
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>{exportingMasterPdf ? (isAr ? 'جاري التصدير...' : 'Exporting...') : isAr ? 'تنزيل PDF (300 DPI)' : 'Download PDF (300 DPI)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          archiveExamExportSnapshot(activeExam, 'print', activeExamQuestions, { silent: true });
                          apiFetch('/api/security/log-event', {
                            method: 'POST',
                            body: JSON.stringify({
                              action: 'EXAM_PRINTED',
                              examId: activeExam.id,
                              details: `Printed Master A4 Copy for exam ${activeExam.title}`,
                            }),
                          }).catch(() => {});
                          window.print();
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white whitespace-nowrap shrink-0"
                      >
                        <Printer className="w-4 h-4" />
                        <span>{isAr ? 'طباعة / حفظ كملف PDF A4' : 'Print / Save A4 PDF'}</span>
                      </button>
                    </div>
                  </div>
                  <div ref={masterPreviewRef} className="bg-slate-200/70 dark:bg-slate-900 p-6 rounded-xl overflow-x-auto">
                    <A4ExamRenderer exam={activeExam} questions={activeExamQuestions} />
                  </div>
                </div>
              )}

              {/* QUESTION BANKS & MULTI-BANK EXTRACTOR */}
              {(view === 'bank' || view === 'import_from_bank') && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      {view === 'bank' && activeBankObj && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBankId(null);
                            setSelectedBankIds([]);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline mb-1.5"
                        >
                          {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                          <span>{isAr ? 'العودة لجميع بنوك الأسئلة' : 'Back to Question Banks Directory'}</span>
                        </button>
                      )}
                      <h1 className="font-display text-2xl font-bold">
                        {view === 'import_from_bank'
                          ? pickDialect(
                              dialect,
                              `سحب أسئلة من البنوك إلى: ${activeExam?.title}`,
                              `استيراد أسئلة من البنوك إلى: ${activeExam?.title}`,
                              `Extract Questions from Banks to: ${activeExam?.title}`
                            )
                          : activeBankObj
                          ? activeBankObj.title
                          : pickDialect(dialect, 'بنوك الأسئلة المتخصصة', 'بنوك الأسئلة المتخصصة', 'Specialized Question Banks')}
                      </h1>
                      <p className="text-sm text-slate-500">
                        {view === 'import_from_bank'
                          ? pickDialect(
                              dialect,
                              'تصفح أي بنك أسئلة وحدد الأسئلة من بنك واحد أو عدة بنوك لاستيرادها دفعة واحدة لمجلد الامتحان.',
                              'اختار الأسئلة من بنك واحد أو كذا بنك واضفهم مرة واحدة لمجلد الامتحان.',
                              'Filter across any Question Bank, pick questions from one or more banks, and import them together.'
                            )
                          : activeBankObj
                          ? [
                              activeBankObj.subject,
                              activeBankObj.gradeLevel,
                              activeBankObj.chapter,
                              activeBankObj.institution,
                            ]
                              .filter(Boolean)
                              .join(' · ') ||
                            pickDialect(
                              dialect,
                              'بنك أسئلة مستقل قابل للتحويل الفوري إلى امتحان A4',
                              'بنك أسئلة مستقل جاهز يتحول لامتحان A4',
                              'Dedicated bank convertible to A4 exam'
                            )
                          : pickDialect(
                              dialect,
                              'أنشئ بنوكاً مستقلة لكل مادة أو فرقة دراسية، واحفظ بها الأسئلة بالصور أو حوّل أي بنك لامتحان ورقي A4.',
                              'اعمل بنك مستقل لكل مادة أو صف، واحفظ فيه الأسئلة بالصور وحوّله لامتحان A4 في ثانية.',
                              'Organize dedicated banks per subject or unit, attach sized images, and convert any bank into an A4 exam.'
                            )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {view === 'import_from_bank' && (
                        <button
                          type="button"
                          onClick={() => setView('folder_detail')}
                          className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 whitespace-nowrap"
                        >
                          {isAr ? 'العودة للمجلد' : 'Back to Folder'}
                        </button>
                      )}
                      {view === 'bank' && !activeBankObj && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveExamId(null);
                              setView('bulk_import');
                            }}
                            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <Upload className="w-4 h-4" />
                            <span>{isAr ? 'استيراد جماعي CSV' : 'Bulk CSV Import'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={backupBusy}
                            onClick={handleExportTeacherBackup}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            <Download className="w-4 h-4" />
                            <span>{isAr ? 'نسخة احتياطية JSON' : 'Export Backup'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={backupBusy}
                            onClick={() => teacherBackupInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            <Upload className="w-4 h-4" />
                            <span>{isAr ? 'استعادة نسخة' : 'Import Backup'}</span>
                          </button>
                          <input
                            ref={teacherBackupInputRef}
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={handleImportTeacherBackupFile}
                          />
                          <button
                            type="button"
                            onClick={openCreateBankModal}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
                          >
                            <FolderPlus className="w-4 h-4" />
                            <span>{isAr ? 'إنشاء بنك أسئلة جديد' : 'Create Question Bank'}</span>
                          </button>
                        </>
                      )}
                      {view === 'bank' && activeBankObj && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditBankModal(activeBankObj)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تعديل بيانات البنك' : 'Edit Bank'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveExamId(null);
                              setView('bulk_import');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isAr ? 'استيراد CSV للبنك' : 'CSV Import'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openConvertBankModal(activeBankObj)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white whitespace-nowrap shrink-0"
                          >
                            <FileText className="w-4 h-4" />
                            <span>{isAr ? 'تحويل البنك إلى امتحان A4' : 'Convert Bank to A4 Exam'}</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExamId(null);
                          setEditingQuestion(null);
                          setInitialQuestionType('table_completion');
                          setView('question_editor');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'سؤال جدول' : 'Table Q'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExamId(null);
                          setEditingQuestion(null);
                          setInitialQuestionType('long_essay');
                          setView('question_editor');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'سؤال مقالي' : 'Essay Q'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExamId(null);
                          setEditingQuestion(null);
                          setInitialQuestionType(undefined);
                          setView('question_editor');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{activeBankObj ? (isAr ? 'إضافة سؤال في هذا البنك' : 'Add Question to Bank') : isAr ? 'إضافة سؤال جديد' : 'Add Question'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Question Bank Hairline Analytics Ledger */}
                  {view === 'bank' && !activeBankObj && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0D1526] divide-y lg:divide-y-0 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
                      <div className="p-4">
                        <div className="text-xs text-slate-500">{pickDialect(dialect, 'بنوك الأسئلة المنشأة', 'بنوك الأسئلة', 'Question Banks')}</div>
                        <div className="text-2xl font-bold tabular-nums mt-1 text-blue-700 dark:text-blue-400">{questionBanks.length}</div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500">{pickDialect(dialect, 'إجمالي الأسئلة المحفوظة', 'كل الأسئلة المحفوظة', 'Total Questions')}</div>
                        <div className="text-2xl font-bold tabular-nums mt-1">{allQuestions.length}</div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500">{pickDialect(dialect, 'أسئلة برسوم ومخططات أو صور', 'أسئلة فيها رسوم أو صور', 'Visual & Diagram Items')}</div>
                        <div className="text-2xl font-bold tabular-nums mt-1 text-indigo-700 dark:text-indigo-400">
                          {allQuestions.filter((q) => Boolean(q.geometryScene || q.physicsScene || q.chemistryScene || q.algebraScene || q.imageUrl)).length}
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="text-xs text-slate-500">{pickDialect(dialect, 'أسئلة اختيارية (تصحيح آلي)', 'أسئلة اختياري (تصحيح آلي)', 'Objective (Auto-Gradable)')}</div>
                        <div className="text-2xl font-bold tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
                          {
                            allQuestions.filter((q) =>
                              ['mcq_single', 'mcq_multi', 'mcq_justify', 'true_false', 'true_false_justify', 'assertion_reason'].includes(q.type)
                            ).length
                          }
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Selected Bank Summary Banner */}
                  {view === 'bank' && activeBankObj && (
                    <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="h-1.5 w-24 rounded-full" style={{ backgroundColor: activeBankObj.bankColor || '#1d4ed8' }} />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                            <span>{activeBankObj.subject || (isAr ? 'مادة عامة' : 'General')}</span>
                            {activeBankObj.gradeLevel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{activeBankObj.gradeLevel}</span>
                              </>
                            )}
                            {activeBankObj.chapter && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{activeBankObj.chapter}</span>
                              </>
                            )}
                            {activeBankObj.institution && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{activeBankObj.institution}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-blue-700 dark:text-blue-400">
                              {allQuestions.filter((q) => q.bankId === activeBankObj.id).length} {isAr ? 'سؤالاً' : 'questions'}
                            </span>
                          </div>
                          {activeBankObj.description && (
                            <p className="text-xs text-slate-600 dark:text-slate-400">{activeBankObj.description}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Directory / Archive / Installed Add-on Libraries Switcher */}
                  {(!activeBankObj || installedPullSources.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      {view === 'bank' && !activeBankObj && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setImportSource('bank');
                              setBankDirectoryTab('banks');
                            }}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                              importSource === 'bank' && bankDirectoryTab === 'banks'
                                ? 'bg-blue-700 text-white shadow-sm'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            <Layers className="w-4 h-4" />
                            <span>{isAr ? `بنوك الأسئلة (${questionBanks.length})` : `Question Banks (${questionBanks.length})`}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setImportSource('bank');
                              setBankDirectoryTab('all_questions');
                            }}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                              importSource === 'bank' && bankDirectoryTab === 'all_questions'
                                ? 'bg-blue-700 text-white shadow-sm'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                            }`}
                          >
                            <Database className="w-4 h-4" />
                            <span>{isAr ? `كل الأسئلة (${allQuestions.length})` : `All Questions (${allQuestions.length})`}</span>
                          </button>
                        </>
                      )}
                      {(view === 'import_from_bank' || Boolean(activeBankObj)) && installedPullSources.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setImportSource('bank')}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            importSource === 'bank'
                              ? 'bg-blue-700 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          <Database className="w-4 h-4" />
                          <span>
                            {activeBankObj
                              ? isAr ? 'أسئلة هذا البنك' : 'Bank Questions'
                              : isAr ? 'بنوك الأسئلة والأرشيف' : 'Question Banks & Archive'}
                          </span>
                        </button>
                      )}
                      {installedPullSources.map((src) => (
                        <button
                          key={src.slug}
                          type="button"
                          onClick={() => setImportSource(src.slug)}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            importSource === src.slug
                              ? 'bg-blue-700 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          {src.slug === 'physics_circuits' ? (
                            <Cpu className="w-4 h-4" />
                          ) : src.slug === 'chemistry_organic' ? (
                            <FlaskConical className="w-4 h-4" />
                          ) : src.slug === 'algebra_studio' ? (
                            <Calculator className="w-4 h-4" />
                          ) : (
                            <Compass className="w-4 h-4" />
                          )}
                          <span>{isAr ? `سحب من ${src.nameAr}` : `Pull from ${src.nameEn}`}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {importSource === 'plane_geometry' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[240px]">
                          <Search className="w-4 h-4 absolute top-3 start-3 text-slate-400" />
                          <input
                            type="text"
                            value={libraryPullSearch}
                            onChange={(e) => setLibraryPullSearch(e.target.value)}
                            placeholder={isAr ? 'ابحث في أشكال مكتبة الهندسة المحفوظة...' : 'Search saved geometry shapes...'}
                            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        {view === 'bank' && (
                          <select
                            value={bankImportTargetId}
                            onChange={(e) => setBankImportTargetId(e.target.value)}
                            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            aria-label={isAr ? 'وجهة الإدراج' : 'Insert destination'}
                          >
                            {questionBanks.length === 0 ? (
                              <option value="bank">{isAr ? 'إنشاء بنك أسئلة أولاً' : 'Create Question Bank First'}</option>
                            ) : (
                              questionBanks.map((b) => (
                                <option key={b.id} value={`bank:${b.id}`}>
                                  {isAr ? `إدراج في بنك: ${b.title}` : `Target Bank: ${b.title}`}
                                </option>
                              ))
                            )}
                            {exams
                              .filter((ex) => !ex.isLocked)
                              .map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                  {isAr ? `إدراج في امتحان: ${ex.title}` : `Target Exam: ${ex.title}`}
                                </option>
                              ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(null);
                            setInitialStudioShapeId(null);
                            setView('geometry_studio');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
                        >
                          <Compass className="w-4 h-4" />
                          <span>{isAr ? 'فتح المختبر لرسم شكل جديد' : 'Open Lab for New Figure'}</span>
                        </button>
                      </div>

                      {libraryShapesLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {[1, 2, 3].map((k) => (
                            <div key={k} className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800" />
                          ))}
                        </div>
                      ) : (
                        (() => {
                          const qTerm = libraryPullSearch.trim().toLowerCase();
                          const filteredShapes = libraryShapes.filter((s) => {
                            if (!qTerm) return true;
                            return (
                              s.title.toLowerCase().includes(qTerm) ||
                              (s.category || '').toLowerCase().includes(qTerm) ||
                              (s.tags || []).some((t) => t.toLowerCase().includes(qTerm))
                            );
                          });
                          if (filteredShapes.length === 0) {
                            return (
                              <div className="p-10 text-center space-y-3 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700">
                                <Compass className="w-9 h-9 mx-auto text-slate-400" />
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                  {isAr
                                    ? 'لا توجد أشكال هندسية محفوظة في مكتبتك حتى الآن. افتح المختبر لحفظ أي شكل أو قالب واستيراده هنا.'
                                    : 'No saved geometry shapes yet. Open the lab to save figures or presets for quick reuse.'}
                                </p>
                              </div>
                            );
                          }
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              {filteredShapes.map((shape) => (
                                <div
                                  key={shape.id}
                                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col gap-3"
                                >
                                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1.5 overflow-hidden">
                                    <GeometrySvgRenderer scene={shape.scene} className="w-full h-36" />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{shape.title}</div>
                                    <div className="text-xs text-slate-500">
                                      {shape.category || (isAr ? 'هندسة مستوية' : 'Plane Geometry')} · {shape.gradeBand}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 mt-auto pt-1">
                                    <button
                                      type="button"
                                      disabled={
                                        importingShapeId === shape.id ||
                                        (view === 'import_from_bank' && Boolean(activeExam?.isLocked))
                                      }
                                      onClick={() =>
                                        handleImportGeometryShapeToExam(
                                          shape,
                                          view === 'bank' ? bankImportTargetId : activeExam?.id
                                        )
                                      }
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>
                                        {importingShapeId === shape.id
                                          ? '...'
                                          : view === 'bank' && bankImportTargetId === 'bank'
                                          ? isAr
                                            ? 'إدراج في بنك الأسئلة'
                                            : 'Add to Question Bank'
                                          : isAr
                                          ? 'إدراج كسؤال للمجلد'
                                          : 'Insert into Folder'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingQuestion(null);
                                        setInitialStudioShapeId(shape.id);
                                        setView('geometry_studio');
                                      }}
                                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                                      title={isAr ? 'تعديل في المختبر قبل الإدراج' : 'Edit in Lab'}
                                    >
                                      {isAr ? 'تعديل أولاً' : 'Edit'}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()
                      )}
                    </div>
                  ) : importSource === 'physics_circuits' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[240px]">
                          <Search className="w-4 h-4 absolute top-3 start-3 text-slate-400" />
                          <input
                            type="text"
                            value={libraryPullSearch}
                            onChange={(e) => setLibraryPullSearch(e.target.value)}
                            placeholder={isAr ? 'ابحث في مخططات الفيزياء والدوائر المحفوظة...' : 'Search saved physics & circuit diagrams...'}
                            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        {view === 'bank' && (
                          <select
                            value={bankImportTargetId}
                            onChange={(e) => setBankImportTargetId(e.target.value)}
                            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            aria-label={isAr ? 'وجهة الإدراج' : 'Insert destination'}
                          >
                            {questionBanks.length === 0 ? (
                              <option value="bank">{isAr ? 'إنشاء بنك أسئلة أولاً' : 'Create Question Bank First'}</option>
                            ) : (
                              questionBanks.map((b) => (
                                <option key={b.id} value={`bank:${b.id}`}>
                                  {isAr ? `إدراج في بنك: ${b.title}` : `Target Bank: ${b.title}`}
                                </option>
                              ))
                            )}
                            {exams
                              .filter((ex) => !ex.isLocked)
                              .map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                  {isAr ? `إدراج في امتحان: ${ex.title}` : `Target Exam: ${ex.title}`}
                                </option>
                              ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(null);
                            setInitialPhysicsShapeId(null);
                            setView('physics_studio');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0"
                        >
                          <Cpu className="w-4 h-4" />
                          <span>{isAr ? 'فتح مختبر الفيزياء لرسم مخطط جديد' : 'Open Physics Lab'}</span>
                        </button>
                      </div>

                      {libraryShapesLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {[1, 2, 3].map((k) => (
                            <div key={k} className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800" />
                          ))}
                        </div>
                      ) : (
                        (() => {
                          const qTerm = libraryPullSearch.trim().toLowerCase();
                          const filteredPhys = libraryPhysicsShapes.filter((s) => {
                            if (!qTerm) return true;
                            return (
                              s.title.toLowerCase().includes(qTerm) ||
                              (s.category || '').toLowerCase().includes(qTerm) ||
                              (s.domain || '').toLowerCase().includes(qTerm) ||
                              (s.tags || []).some((t) => t.toLowerCase().includes(qTerm))
                            );
                          });
                          if (filteredPhys.length === 0) {
                            return (
                              <div className="p-10 text-center space-y-3 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700">
                                <Cpu className="w-9 h-9 mx-auto text-slate-400" />
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                  {isAr
                                    ? 'لا توجد مخططات فيزيائية محفوظة في مكتبتك حتى الآن. افتح مختبر الفيزياء لحفظ أي دائرة أو مخطط واستيراده هنا.'
                                    : 'No saved physics schematics yet. Open the Physics Lab to save schematics for reuse.'}
                                </p>
                              </div>
                            );
                          }
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              {filteredPhys.map((shape) => (
                                <div
                                  key={shape.id}
                                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col gap-3"
                                >
                                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1.5 overflow-hidden">
                                    <PhysicsSvgRenderer scene={shape.scene} className="w-full h-36" />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{shape.title}</div>
                                    <div className="text-xs text-slate-500">
                                      {shape.category || (isAr ? 'الفيزياء والدوائر' : 'Physics & Circuits')} · {shape.gradeBand}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 mt-auto pt-1">
                                    <button
                                      type="button"
                                      disabled={
                                        importingShapeId === shape.id ||
                                        (view === 'import_from_bank' && Boolean(activeExam?.isLocked))
                                      }
                                      onClick={() =>
                                        handleImportPhysicsShapeToExam(
                                          shape,
                                          view === 'bank' ? bankImportTargetId : activeExam?.id
                                        )
                                      }
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>
                                        {importingShapeId === shape.id
                                          ? '...'
                                          : view === 'bank' && bankImportTargetId === 'bank'
                                          ? isAr
                                            ? 'إدراج في بنك الأسئلة'
                                            : 'Add to Question Bank'
                                          : isAr
                                          ? 'إدراج كسؤال للمجلد'
                                          : 'Insert into Folder'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingQuestion(null);
                                        setInitialPhysicsShapeId(shape.id);
                                        setView('physics_studio');
                                      }}
                                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                                      title={isAr ? 'تعديل في المختبر قبل الإدراج' : 'Edit in Lab'}
                                    >
                                      {isAr ? 'تعديل أولاً' : 'Edit'}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()
                      )}
                    </div>
                  ) : importSource === 'chemistry_organic' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[240px]">
                          <Search className="w-4 h-4 absolute top-3 start-3 text-slate-400" />
                          <input
                            type="text"
                            value={libraryPullSearch}
                            onChange={(e) => setLibraryPullSearch(e.target.value)}
                            placeholder={isAr ? 'ابحث في التراكيب الكيميائية والمعادلات المحفوظة...' : 'Search saved chemistry structures...'}
                            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        {view === 'bank' && (
                          <select
                            value={bankImportTargetId}
                            onChange={(e) => setBankImportTargetId(e.target.value)}
                            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            aria-label={isAr ? 'وجهة الإدراج' : 'Insert destination'}
                          >
                            {questionBanks.length === 0 ? (
                              <option value="bank">{isAr ? 'إنشاء بنك أسئلة أولاً' : 'Create Question Bank First'}</option>
                            ) : (
                              questionBanks.map((b) => (
                                <option key={b.id} value={`bank:${b.id}`}>
                                  {isAr ? `إدراج في بنك: ${b.title}` : `Target Bank: ${b.title}`}
                                </option>
                              ))
                            )}
                            {exams
                              .filter((ex) => !ex.isLocked)
                              .map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                  {isAr ? `إدراج في امتحان: ${ex.title}` : `Target Exam: ${ex.title}`}
                                </option>
                              ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(null);
                            setInitialChemShapeId(null);
                            setView('chemistry_studio');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0"
                        >
                          <FlaskConical className="w-4 h-4" />
                          <span>{isAr ? 'فتح مختبر الكيمياء لرسم بنية جديدة' : 'Open Chemistry Lab'}</span>
                        </button>
                      </div>

                      {libraryShapesLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {[1, 2, 3].map((k) => (
                            <div key={k} className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800" />
                          ))}
                        </div>
                      ) : (
                        (() => {
                          const qTerm = libraryPullSearch.trim().toLowerCase();
                          const filteredChem = libraryChemistryShapes.filter((s) => {
                            if (!qTerm) return true;
                            return (
                              s.title.toLowerCase().includes(qTerm) ||
                              (s.category || '').toLowerCase().includes(qTerm) ||
                              (s.domain || '').toLowerCase().includes(qTerm) ||
                              (s.tags || []).some((t) => t.toLowerCase().includes(qTerm))
                            );
                          });
                          if (filteredChem.length === 0) {
                            return (
                              <div className="p-10 text-center space-y-3 rounded-xl surface-card border-dashed">
                                <FlaskConical className="w-9 h-9 mx-auto text-slate-400" />
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                  {isAr
                                    ? 'لا توجد تراكيب كيميائية محفوظة في مكتبتك حتى الآن. افتح مختبر الكيمياء لحفظ أي مركب أو تفاعل واستيراده هنا.'
                                    : 'No saved chemistry structures yet. Open the Chemistry Lab to save structures for reuse.'}
                                </p>
                              </div>
                            );
                          }
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              {filteredChem.map((shape) => (
                                <div
                                  key={shape.id}
                                  className="p-4 rounded-xl surface-card flex flex-col gap-3"
                                >
                                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1.5 overflow-hidden">
                                    <ChemistrySvgRenderer scene={shape.scene} className="w-full h-36" />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{shape.title}</div>
                                    <div className="text-xs text-slate-500">
                                      {shape.category || (isAr ? 'الكيمياء والتفاعلات' : 'Chemistry & Reactions')} · {shape.gradeBand}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 mt-auto pt-1">
                                    <button
                                      type="button"
                                      disabled={
                                        importingShapeId === shape.id ||
                                        (view === 'import_from_bank' && Boolean(activeExam?.isLocked))
                                      }
                                      onClick={() =>
                                        handleImportChemistryShapeToExam(
                                          shape,
                                          view === 'bank' ? bankImportTargetId : activeExam?.id
                                        )
                                      }
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>
                                        {importingShapeId === shape.id
                                          ? '...'
                                          : view === 'bank' && bankImportTargetId === 'bank'
                                          ? isAr
                                            ? 'إدراج في بنك الأسئلة'
                                            : 'Add to Question Bank'
                                          : isAr
                                          ? 'إدراج كسؤال للمجلد'
                                          : 'Insert into Folder'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingQuestion(null);
                                        setInitialChemShapeId(shape.id);
                                        setView('chemistry_studio');
                                      }}
                                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                                      title={isAr ? 'تعديل في المختبر قبل الإدراج' : 'Edit in Lab'}
                                    >
                                      {isAr ? 'تعديل أولاً' : 'Edit'}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()
                      )}
                    </div>
                  ) : importSource === 'algebra_studio' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[240px]">
                          <Search className="w-4 h-4 absolute top-3 start-3 text-slate-400" />
                          <input
                            type="text"
                            value={libraryPullSearch}
                            onChange={(e) => setLibraryPullSearch(e.target.value)}
                            placeholder={isAr ? 'ابحث في الرسوم البيانية ومعادلات الجبر المحفوظة...' : 'Search saved math graphs...'}
                            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        {view === 'bank' && (
                          <select
                            value={bankImportTargetId}
                            onChange={(e) => setBankImportTargetId(e.target.value)}
                            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                            aria-label={isAr ? 'وجهة الإدراج' : 'Insert destination'}
                          >
                            {questionBanks.length === 0 ? (
                              <option value="bank">{isAr ? 'إنشاء بنك أسئلة أولاً' : 'Create Question Bank First'}</option>
                            ) : (
                              questionBanks.map((b) => (
                                <option key={b.id} value={`bank:${b.id}`}>
                                  {isAr ? `إدراج في بنك: ${b.title}` : `Target Bank: ${b.title}`}
                                </option>
                              ))
                            )}
                            {exams
                              .filter((ex) => !ex.isLocked)
                              .map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                  {isAr ? `إدراج في امتحان: ${ex.title}` : `Target Exam: ${ex.title}`}
                                </option>
                              ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(null);
                            setInitialAlgebraShapeId(null);
                            setView('algebra_studio');
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 whitespace-nowrap shrink-0"
                        >
                          <Calculator className="w-4 h-4" />
                          <span>{isAr ? 'فتح مختبر الجبر والتفاضل لرسم منحنى جديد' : 'Open Algebra Lab'}</span>
                        </button>
                      </div>

                      {libraryShapesLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {[1, 2, 3].map((k) => (
                            <div key={k} className="h-56 rounded-xl bg-slate-100 dark:bg-slate-800" />
                          ))}
                        </div>
                      ) : (
                        (() => {
                          const qTerm = libraryPullSearch.trim().toLowerCase();
                          const filteredAlg = libraryAlgebraShapes.filter((s) => {
                            if (!qTerm) return true;
                            return (
                              s.title.toLowerCase().includes(qTerm) ||
                              (s.category || '').toLowerCase().includes(qTerm) ||
                              (s.domain || '').toLowerCase().includes(qTerm) ||
                              (s.tags || []).some((t) => t.toLowerCase().includes(qTerm))
                            );
                          });
                          if (filteredAlg.length === 0) {
                            return (
                              <div className="p-10 text-center space-y-3 rounded-xl surface-card border-dashed">
                                <Calculator className="w-9 h-9 mx-auto text-slate-400" />
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                  {isAr
                                    ? 'لا توجد رسوم رياضية محفوظة في مكتبتك حتى الآن. افتح مختبر الجبر والتفاضل لحفظ أي منحنى أو مخطط واستيراده هنا.'
                                    : 'No saved math graphs yet. Open the Algebra Lab to save curves or charts for reuse.'}
                                </p>
                              </div>
                            );
                          }
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              {filteredAlg.map((shape) => (
                                <div
                                  key={shape.id}
                                  className="p-4 rounded-xl surface-card flex flex-col gap-3"
                                >
                                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1.5 overflow-hidden">
                                    <AlgebraSvgRenderer scene={shape.scene} className="w-full h-36" />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">{shape.title}</div>
                                    <div className="text-xs text-slate-500">
                                      {shape.category || (isAr ? 'الجبر والتفاضل' : 'Algebra & Calculus')} · {shape.gradeBand}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 mt-auto pt-1">
                                    <button
                                      type="button"
                                      disabled={
                                        importingShapeId === shape.id ||
                                        (view === 'import_from_bank' && Boolean(activeExam?.isLocked))
                                      }
                                      onClick={() =>
                                        handleImportAlgebraShapeToExam(
                                          shape,
                                          view === 'bank' ? bankImportTargetId : activeExam?.id
                                        )
                                      }
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-50 whitespace-nowrap"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>
                                        {importingShapeId === shape.id
                                          ? '...'
                                          : view === 'bank' && bankImportTargetId === 'bank'
                                          ? isAr
                                            ? 'إدراج في بنك الأسئلة'
                                            : 'Add to Question Bank'
                                          : isAr
                                          ? 'إدراج كسؤال للمجلد'
                                          : 'Insert into Folder'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingQuestion(null);
                                        setInitialAlgebraShapeId(shape.id);
                                        setView('algebra_studio');
                                      }}
                                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                                      title={isAr ? 'تعديل في المختبر قبل الإدراج' : 'Edit in Lab'}
                                    >
                                      {isAr ? 'تعديل أولاً' : 'Edit'}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()
                      )}
                    </div>
                  ) : view === 'bank' && !activeBankObj && bankDirectoryTab === 'banks' ? (
                    <div className="space-y-4">
                      {questionBanks.length === 0 ? (
                        <div className="p-12 text-center space-y-3 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-dashed border-slate-300 dark:border-slate-700">
                          <Layers className="w-10 h-10 mx-auto text-blue-600 dark:text-blue-400" />
                          <div className="font-bold text-base text-slate-900 dark:text-white">
                            {isAr ? 'ابدأ بإنشاء أول بنك أسئلة مخصص' : 'Create Your First Dedicated Question Bank'}
                          </div>
                          <p className="text-xs text-slate-500 max-w-md mx-auto">
                            {isAr
                              ? 'اجمع أسئلة كل مادة أو فصل دراسي داخل بنك مستقل، ثم حوّل أي بنك إلى امتحان A4 بنقرة واحدة أو اسحب منه لعدة امتحانات.'
                              : 'Organize questions by subject or unit inside dedicated banks, then convert any bank into a printable A4 exam.'}
                          </p>
                          <button
                            type="button"
                            onClick={openCreateBankModal}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-blue-700 hover:bg-blue-800 text-white"
                          >
                            <FolderPlus className="w-4 h-4" />
                            <span>{isAr ? 'إنشاء بنك أسئلة جديد' : 'Create Question Bank'}</span>
                          </button>
                        </div>
                      ) : (() => {
                        const bq = bankCardsSearch.trim().toLowerCase();
                        const visibleBanks = questionBanks.filter((bank) => {
                          if (!bq) return true;
                          const hay = `${bank.title} ${bank.subject || ''} ${bank.gradeLevel || ''} ${bank.chapter || ''} ${bank.institution || ''} ${bank.description || ''}`.toLowerCase();
                          return hay.includes(bq);
                        });
                        return (
                        <div className="space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="relative flex-1 max-w-md">
                              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                              <input
                                type="text"
                                value={bankCardsSearch}
                                onChange={(e) => setBankCardsSearch(e.target.value)}
                                placeholder={pickDialect(
                                  dialect,
                                  'ابحث في بنوك الأسئلة بالمادة أو الصف أو الوحدة...',
                                  'دوّر في البنوك بالمادة أو الصف...',
                                  'Search question banks by title, subject, or unit...'
                                )}
                                className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1526] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                              />
                            </div>
                            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                              {pickDialect(
                                dialect,
                                `عرض ${visibleBanks.length} من ${questionBanks.length} بنك`,
                                `ظاهر ${visibleBanks.length} من ${questionBanks.length} بنك`,
                                `Showing ${visibleBanks.length} of ${questionBanks.length} banks`
                              )}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
                          {visibleBanks.map((bank) => {
                            const bankQuestions = allQuestions.filter((q) => q.bankId === bank.id);
                            const mediaCount = bankQuestions.filter((q) =>
                              Boolean(
                                q.imageUrl ||
                                  q.geometryScene ||
                                  q.physicsScene ||
                                  q.chemistryScene ||
                                  q.algebraScene ||
                                  q.options?.some((o) => o.imageUrl)
                              )
                            ).length;
                            const totalBankMarks = bankQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
                            const easyCount = bankQuestions.filter((q) => q.difficulty === 'easy').length;
                            const medCount = bankQuestions.filter((q) => q.difficulty === 'medium').length;
                            const hardCount = bankQuestions.filter((q) => q.difficulty === 'hard').length;
                            const lockedMcqCount = bankQuestions.filter((q) => q.lockOptionOrder).length;
                            return (
                              <div
                                key={bank.id}
                                className="p-6 rounded-2xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 shadow-2xs transition-all flex flex-col justify-between gap-4"
                              >
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="h-1.5 w-14 rounded-full" style={{ backgroundColor: bank.bankColor || '#1d4ed8' }} />
                                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                                      {bank.language === 'en' ? 'English · LTR' : 'العربية · RTL'}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveBankId(bank.id);
                                      setSelectedBankIds([]);
                                    }}
                                    className="text-start font-bold text-lg text-slate-950 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 transition-colors block w-full truncate"
                                  >
                                    {bank.title}
                                  </button>
                                  <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
                                    <span>{bank.subject || (isAr ? 'مادة عامة' : 'General')}</span>
                                    {bank.gradeLevel && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>{bank.gradeLevel}</span>
                                      </>
                                    )}
                                    {bank.chapter && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>{bank.chapter}</span>
                                      </>
                                    )}
                                    {bank.institution && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>{bank.institution}</span>
                                      </>
                                    )}
                                  </div>
                                  {bank.description && (
                                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{bank.description}</p>
                                  )}
                                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                                    <span>
                                      {bankQuestions.length} {isAr ? 'سؤالاً' : 'questions'}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                                    <span>
                                      {totalBankMarks} {pickDialect(dialect, 'درجة', 'درجة', 'marks')}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                                    <span className="text-blue-700 dark:text-blue-400">
                                      {mediaCount} {isAr ? 'بالصور والرسوم' : 'with visuals'}
                                    </span>
                                  </div>
                                  {bankQuestions.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums text-slate-500 dark:text-slate-400 pt-1">
                                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                        {pickDialect(dialect, `سهل: ${easyCount}`, `سهل: ${easyCount}`, `Easy: ${easyCount}`)}
                                      </span>
                                      <span>·</span>
                                      <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                        {pickDialect(dialect, `متوسط: ${medCount}`, `متوسط: ${medCount}`, `Med: ${medCount}`)}
                                      </span>
                                      <span>·</span>
                                      <span className="text-rose-700 dark:text-rose-400 font-semibold">
                                        {pickDialect(dialect, `صعب: ${hardCount}`, `صعب: ${hardCount}`, `Hard: ${hardCount}`)}
                                      </span>
                                      {lockedMcqCount > 0 && (
                                        <>
                                          <span>·</span>
                                          <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-semibold">
                                            <Lock className="w-3 h-3" />
                                            {pickDialect(dialect, `${lockedMcqCount} مثبّت البدائل`, `${lockedMcqCount} بدائل ثابتة`, `${lockedMcqCount} locked`)}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveBankId(bank.id);
                                      setSelectedBankIds([]);
                                    }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                                  >
                                    <FolderOpen className="w-3.5 h-3.5" />
                                    <span>{isAr ? 'فتح البنك' : 'Open Bank'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={bankQuestions.length === 0}
                                    onClick={() => openConvertBankModal(bank)}
                                    title={isAr ? 'تحويل البنك إلى مجلد امتحان A4 جاهز' : 'Convert bank into printable A4 exam'}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-45 whitespace-nowrap"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>{isAr ? 'تحويل لامتحان' : 'To Exam'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditBankModal(bank)}
                                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                                    aria-label={isAr ? 'تعديل البنك' : 'Edit bank'}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteBankTarget(bank);
                                      setDeleteBankMode('detach');
                                    }}
                                    className="p-2 rounded-xl border border-red-200 dark:border-red-900/70 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600"
                                    aria-label={isAr ? 'حذف البنك' : 'Delete bank'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          </div>
                        </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <>
                  {/* Multi-Bank Switcher Bar (inside Import-from-Bank OR All Questions archive) */}
                  {(view === 'import_from_bank' || (!activeBankObj && bankDirectoryTab === 'all_questions')) &&
                    questionBanks.length > 0 && (
                      <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                          {isAr
                            ? 'التصفية السريعة حسب بنك الأسئلة (تبقى اختياراتك محفوظة عند التنقل بين البنوك):'
                            : 'Filter by Question Bank (your selections stay checked across banks):'}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setImportBankFilterId('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                              importBankFilterId === 'all'
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isAr ? `كل البنوك (${allQuestions.length})` : `All Banks (${allQuestions.length})`}
                          </button>
                          {questionBanks.map((b) => {
                            const cnt = allQuestions.filter((q) => q.bankId === b.id).length;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setImportBankFilterId(b.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                                  importBankFilterId === b.id
                                    ? 'bg-blue-700 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                              >
                                {b.title} ({cnt})
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => setImportBankFilterId('unassigned')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                              importBankFilterId === 'unassigned'
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isAr
                              ? `أسئلة عامة بدون بنك (${allQuestions.filter((q) => !q.bankId).length})`
                              : `Unassigned (${allQuestions.filter((q) => !q.bankId).length})`}
                          </button>
                        </div>
                      </div>
                    )}

                  {/* Filter Bar */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-4 relative">
                      <Search className="w-4 h-4 absolute top-3 start-3 text-slate-400" />
                      <input
                        type="text"
                        value={bankSearch}
                        onChange={(e) => setBankSearch(e.target.value)}
                        placeholder={isAr ? 'ابحث في نص السؤال أو الإجابة أو المادة أو الوسوم...' : 'Search stems, keys, subjects, or tags...'}
                        className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <select
                      value={bankTypeFilter}
                      onChange={(e) => setBankTypeFilter(e.target.value as QuestionType | 'all')}
                      className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="all">{isAr ? 'كل الأنواع' : 'All Types'}</option>
                      {QUESTION_TYPES.map((qt) => (
                        <option key={qt.value} value={qt.value}>
                          {getQuestionTypeLabel(qt.value, dialect)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={bankDiffFilter}
                      onChange={(e) => setBankDiffFilter(e.target.value as DifficultyLevel | 'all')}
                      className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="all">{isAr ? 'كل الصعوبات' : 'All Difficulties'}</option>
                      <option value="easy">{getDifficultyLabel('easy', dialect)}</option>
                      <option value="medium">{getDifficultyLabel('medium', dialect)}</option>
                      <option value="hard">{getDifficultyLabel('hard', dialect)}</option>
                    </select>
                    <select
                      value={bankBloomFilter}
                      onChange={(e) => setBankBloomFilter(e.target.value as BloomLevel | 'all')}
                      className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="all">{pickDialect(dialect, 'كل مستويات الفهم', 'كل مستويات القياس', 'All Skill Levels')}</option>
                      {(Object.keys(BLOOM_LABELS) as BloomLevel[]).map((bKey) => (
                        <option key={bKey} value={bKey}>
                          {getBloomLabel(bKey, dialect)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={bankVisualFilter}
                      onChange={(e) =>
                        setBankVisualFilter(
                          e.target.value as 'all' | 'geometry' | 'physics' | 'chemistry' | 'algebra' | 'image' | 'text'
                        )
                      }
                      className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="all">{isAr ? 'كل الوسائط' : 'All Formats'}</option>
                      <option value="geometry">{isAr ? 'رسوم هندسية' : 'Geometry Figures'}</option>
                      <option value="physics">{isAr ? 'مخططات فيزياء' : 'Physics & Circuits'}</option>
                      <option value="chemistry">{isAr ? 'تراكيب كيميائية' : 'Chemistry Structures'}</option>
                      <option value="algebra">{isAr ? 'جبر ودوال وبيانيات' : 'Algebra & Calculus'}</option>
                      <option value="image">{isAr ? 'صور مرفقة' : 'Attached Images'}</option>
                      <option value="text">{isAr ? 'نص ومعادلات فقط' : 'Text & Math Only'}</option>
                    </select>
                  </div>

                  {(bankSearch || bankTypeFilter !== 'all' || bankDiffFilter !== 'all' || bankBloomFilter !== 'all' || bankVisualFilter !== 'all') && (
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="tabular-nums">
                        {isAr ? `النتائج المطابقة: ${filteredBank.length} سؤال` : `Matching questions: ${filteredBank.length}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setBankSearch('');
                          setBankTypeFilter('all');
                          setBankDiffFilter('all');
                          setBankBloomFilter('all');
                          setBankVisualFilter('all');
                        }}
                        className="text-blue-700 dark:text-blue-400 font-semibold hover:underline"
                      >
                        {isAr ? 'إعادة ضبط الفلاتر' : 'Clear Filters'}
                      </button>
                    </div>
                  )}

                  {/* Batch Selection Toolbar */}
                  {filteredBank.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 tabular-nums">
                        <button
                          type="button"
                          onClick={() => {
                            const visibleIds = filteredBank.map((q) => q.id);
                            const allVisibleSelected = visibleIds.every((id) => selectedBankIds.includes(id));
                            if (allVisibleSelected) {
                              setSelectedBankIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
                            } else {
                              setSelectedBankIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                        >
                          {filteredBank.every((q) => selectedBankIds.includes(q.id))
                            ? isAr ? 'إلغاء تحديد المعروض' : 'Deselect Visible'
                            : isAr ? `تحديد المعروض (${filteredBank.length})` : `Select Visible (${filteredBank.length})`}
                        </button>
                        <span className="text-slate-500">
                          {isAr ? `إجمالي المحدد: ${selectedBankIds.length}` : `Total Selected: ${selectedBankIds.length}`}
                        </span>
                      </div>

                      {selectedBankIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {view === 'bank' && activeBankObj && (
                            <button
                              type="button"
                              onClick={() =>
                                openConvertBankModal(
                                  activeBankObj,
                                  selectedBankIds.filter((id) =>
                                    allQuestions.some((q) => q.id === id && q.bankId === activeBankObj.id)
                                  )
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>
                                {isAr
                                  ? `تحويل المحدد (${selectedBankIds.length}) لامتحان جديد`
                                  : `Convert Selected (${selectedBankIds.length}) to Exam`}
                              </span>
                            </button>
                          )}
                          {exams.some((e) => !e.isLocked) && (
                            <>
                              {view !== 'import_from_bank' && (
                                <select
                                  value={bankBatchTargetExamId}
                                  onChange={(e) => setBankBatchTargetExamId(e.target.value)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 max-w-[200px]"
                                >
                                  <option value="">{isAr ? 'اختر المجلد المستهدف...' : 'Select target folder...'}</option>
                                  {exams
                                    .filter((ex) => !ex.isLocked)
                                    .map((ex) => (
                                      <option key={ex.id} value={ex.id}>
                                        {ex.title}
                                      </option>
                                    ))}
                                </select>
                              )}
                              <button
                                type="button"
                                disabled={bankBatchBusy}
                                onClick={handleBatchImportSelectedToExam}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold disabled:opacity-50"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>
                                  {bankBatchBusy
                                    ? '...'
                                    : isAr
                                    ? `استيراد المحدد (${selectedBankIds.length}) دفعة واحدة`
                                    : `Batch Import (${selectedBankIds.length})`}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Questions Results */}
                  <div className="space-y-3">
                    {filteredBank.length === 0 ? (
                      <div className="p-10 text-center text-sm text-slate-500 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        {isAr ? 'لا توجد أسئلة مطابقة لخيارات البحث.' : 'No matching questions found.'}
                      </div>
                    ) : (
                      filteredBank.map((q) => {
                        const isExpanded = Boolean(expandedBankQIds[q.id]);
                        const qBank = q.bankId ? questionBanks.find((b) => b.id === q.bankId) : undefined;
                        const stemSize = resolveQuestionImageSize(
                          q.imageSize,
                          activeExam?.template?.defaultQuestionImageSize || user?.preferences?.defaultQuestionImageSize
                        );
                        return (
                        <div
                          key={q.id}
                          style={
                            q.accentColor
                              ? { borderInlineStart: `4px solid ${q.accentColor}` }
                              : undefined
                          }
                          className={`p-4 rounded-xl bg-white dark:bg-slate-900 border space-y-3 ${
                            selectedBankIds.includes(q.id)
                              ? 'border-blue-600'
                              : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <input
                                type="checkbox"
                                checked={selectedBankIds.includes(q.id)}
                                onChange={() => handleToggleBankSelection(q.id)}
                                className="mt-1 w-4 h-4 accent-blue-700 shrink-0"
                                aria-label={isAr ? 'تحديد السؤال' : 'Select question'}
                              />
                              <div className="space-y-1.5 flex-1 min-w-0">
                                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 tabular-nums">
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">{getQuestionTypeLabel(q.type, language)}</span>
                                  <span>·</span>
                                  <span>{q.subject || (isAr ? 'عام' : 'General')}</span>
                                  <span>·</span>
                                  <span>{isAr ? DIFFICULTY_LABELS[q.difficulty]?.ar : DIFFICULTY_LABELS[q.difficulty]?.en}</span>
                                  <span>·</span>
                                  <span>{q.marks} {isAr ? 'درجة' : 'pts'}</span>
                                  {qBank && (
                                    <>
                                      <span>·</span>
                                      <span className="text-indigo-700 dark:text-indigo-400 font-medium">
                                        {isAr ? `بنك: ${qBank.title}` : `Bank: ${qBank.title}`}
                                      </span>
                                    </>
                                  )}
                                  {q.geometryScene && (
                                    <>
                                      <span>·</span>
                                      <span className="text-blue-700 dark:text-blue-400 font-medium">{isAr ? 'رسم هندسي' : 'Geometry'}</span>
                                    </>
                                  )}
                                  {q.physicsScene && (
                                    <>
                                      <span>·</span>
                                      <span className="text-amber-700 dark:text-amber-400 font-medium">{isAr ? 'مخطط فيزيائي' : 'Physics'}</span>
                                    </>
                                  )}
                                  {q.chemistryScene && (
                                    <>
                                      <span>·</span>
                                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">{isAr ? 'بنية كيميائية' : 'Chemistry'}</span>
                                    </>
                                  )}
                                  {q.algebraScene && (
                                    <>
                                      <span>·</span>
                                      <span className="text-indigo-700 dark:text-indigo-400 font-medium">{isAr ? 'رسم رياضي/بياني' : 'Algebra & Calculus'}</span>
                                    </>
                                  )}
                                  {q.tags.length > 0 && (
                                    <>
                                      <span>·</span>
                                      <span>{q.tags.join(' / ')}</span>
                                    </>
                                  )}
                                </div>
                                {(() => {
                                  const hasGeo = Boolean(q.geometryScene);
                                  const hasPhy = !hasGeo && Boolean(q.physicsScene);
                                  const hasChem = !hasGeo && !hasPhy && Boolean(q.chemistryScene);
                                  const hasAlg = !hasGeo && !hasPhy && !hasChem && Boolean(q.algebraScene);
                                  const hasImg = !hasGeo && !hasPhy && !hasChem && !hasAlg && Boolean(q.imageUrl);
                                  const activePlacement = hasGeo
                                    ? q.geometryPlacement
                                    : hasPhy
                                    ? q.physicsPlacement
                                    : hasChem
                                    ? q.chemistryPlacement
                                    : hasAlg
                                    ? q.algebraPlacement
                                    : q.imagePlacement;
                                  const qRtl = (q.language || qBank?.language) !== 'en';
                                  const qDir: 'rtl' | 'ltr' = qRtl ? 'rtl' : 'ltr';
                                  const isSide = isSideMediaPlacement(activePlacement);
                                  const sideRowCls =
                                    activePlacement === 'right'
                                      ? qRtl
                                        ? 'flex-row-reverse'
                                        : 'flex-row'
                                      : activePlacement === 'left'
                                      ? qRtl
                                        ? 'flex-row'
                                        : 'flex-row-reverse'
                                      : activePlacement === 'side_start'
                                      ? 'flex-row-reverse'
                                      : 'flex-row';
                                  if (isSide && (hasGeo || hasPhy || hasChem || hasAlg || hasImg)) {
                                    return (
                                      <div dir={qDir} className={`flex items-start justify-between gap-4 ${sideRowCls}`}>
                                        <div className="text-sm flex-1 min-w-0">
                                          <SafeRichContent html={q.stemHtml} dir={qDir} />
                                        </div>
                                        {hasGeo && q.geometryScene ? (
                                          <GeometrySvgRenderer
                                            scene={q.geometryScene}
                                            className="max-h-32 w-36 shrink-0 rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                          />
                                        ) : hasPhy && q.physicsScene ? (
                                          <PhysicsSvgRenderer
                                            scene={q.physicsScene}
                                            className="max-h-32 w-40 shrink-0 rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                          />
                                        ) : hasChem && q.chemistryScene ? (
                                          <ChemistrySvgRenderer
                                            scene={q.chemistryScene}
                                            className="max-h-32 w-40 shrink-0 rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                          />
                                        ) : hasAlg && q.algebraScene ? (
                                          <AlgebraSvgRenderer
                                            scene={q.algebraScene}
                                            className="max-h-32 w-40 shrink-0 rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                          />
                                        ) : hasImg && q.imageUrl ? (
                                          <img
                                            src={q.imageUrl}
                                            alt="Question figure"
                                            referrerPolicy="no-referrer"
                                            className="max-h-32 w-36 shrink-0 rounded border border-slate-200 dark:border-slate-700 object-contain bg-white"
                                          />
                                        ) : null}
                                      </div>
                                    );
                                  }
                                  return (
                                    <div dir={qDir} className="text-sm">
                                      <SafeRichContent html={q.stemHtml} dir={qDir} />
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBankQIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isAr ? (isExpanded ? 'إخفاء الحل' : 'معاينة الحل') : isExpanded ? 'Hide Key' : 'Preview Key'}</span>
                                {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                              {view === 'import_from_bank' && activeExam ? (
                                <button
                                  type="button"
                                  onClick={() => handleImportQuestionToExam(q)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white whitespace-nowrap"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'نسخ للمجلد' : 'Import'}</span>
                                </button>
                              ) : (
                                <>
                                  {questionBanks.length > 0 && (
                                    <select
                                      value={q.bankId || ''}
                                      onChange={(e) => handleAssignQuestionToBank(q.id, e.target.value)}
                                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 max-w-[155px]"
                                      aria-label={isAr ? 'تعيين إلى بنك' : 'Assign to bank'}
                                    >
                                      <option value="">{isAr ? 'بدون بنك محدد' : 'No Bank'}</option>
                                      {questionBanks.map((b) => (
                                        <option key={b.id} value={b.id}>
                                          {b.title}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  {exams.some((e) => !e.isLocked) && (
                                    <select
                                      value=""
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          handleQuickCopyBankQuestion(q, e.target.value);
                                        }
                                      }}
                                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 max-w-[155px]"
                                      aria-label={isAr ? 'نسخ إلى مجلد' : 'Copy to folder'}
                                    >
                                      <option value="">{isAr ? 'نسخ لامتحان...' : 'Copy to exam...'}</option>
                                      {exams
                                        .filter((e) => !e.isLocked)
                                        .map((ex) => (
                                          <option key={ex.id} value={ex.id}>
                                            {ex.title}
                                          </option>
                                        ))}
                                    </select>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingQuestion(q);
                                      setView('question_editor');
                                    }}
                                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 whitespace-nowrap"
                                  >
                                    {isAr ? 'تعديل' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    className="px-3 py-1.5 text-xs font-semibold rounded-lg text-red-600 border border-red-200 dark:border-red-900 whitespace-nowrap"
                                  >
                                    {isAr ? 'حذف' : 'Delete'}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Compact Geometry, Physics, or Image Visual Preview (below/center mode) */}
                          {(() => {
                            const hasGeo = Boolean(q.geometryScene);
                            const hasPhy = !hasGeo && Boolean(q.physicsScene);
                            const hasChem = !hasGeo && !hasPhy && Boolean(q.chemistryScene);
                            const hasAlg = !hasGeo && !hasPhy && !hasChem && Boolean(q.algebraScene);
                            const hasImg = !hasGeo && !hasPhy && !hasChem && !hasAlg && Boolean(q.imageUrl);
                            const activePlacement = hasGeo
                              ? q.geometryPlacement
                              : hasPhy
                              ? q.physicsPlacement
                              : hasChem
                              ? q.chemistryPlacement
                              : hasAlg
                              ? q.algebraPlacement
                              : q.imagePlacement;
                            if (isSideMediaPlacement(activePlacement)) return null;
                            const activeScale = hasGeo
                              ? q.geometryScalePct
                              : hasPhy
                              ? q.physicsScalePct
                              : hasChem
                              ? q.chemistryScalePct
                              : hasAlg
                              ? q.algebraScalePct
                              : q.imageScalePct;
                            const customPct =
                              typeof activeScale === 'number'
                                ? `${Math.max(15, Math.min(100, activeScale))}%`
                                : undefined;
                            const wrapperCls = activePlacement === 'center' ? 'ps-7 flex justify-center' : 'ps-7';
                            if (hasGeo && q.geometryScene) {
                              return (
                                <div className={wrapperCls}>
                                  <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                    <GeometrySvgRenderer
                                      scene={q.geometryScene}
                                      className="max-h-36 w-full rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                    />
                                  </div>
                                </div>
                              );
                            }
                            if (hasPhy && q.physicsScene) {
                              return (
                                <div className={wrapperCls}>
                                  <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                    <PhysicsSvgRenderer
                                      scene={q.physicsScene}
                                      className="max-h-36 w-full rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                    />
                                  </div>
                                </div>
                              );
                            }
                            if (hasChem && q.chemistryScene) {
                              return (
                                <div className={wrapperCls}>
                                  <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                    <ChemistrySvgRenderer
                                      scene={q.chemistryScene}
                                      className="max-h-36 w-full rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                    />
                                  </div>
                                </div>
                              );
                            }
                            if (hasAlg && q.algebraScene) {
                              return (
                                <div className={wrapperCls}>
                                  <div style={customPct ? { width: customPct, maxWidth: '100%' } : undefined}>
                                    <AlgebraSvgRenderer
                                      scene={q.algebraScene}
                                      className="max-h-36 w-full rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                    />
                                  </div>
                                </div>
                              );
                            }
                            if (hasImg && q.imageUrl) {
                              return (
                                <div className={wrapperCls}>
                                  <img
                                    src={q.imageUrl}
                                    alt="Question figure"
                                    referrerPolicy="no-referrer"
                                    style={customPct ? { width: customPct, maxWidth: '100%', height: 'auto' } : undefined}
                                    className={`${
                                      customPct ? 'max-h-44' : IMAGE_SIZE_SPECS[stemSize].stemClass
                                    } rounded border border-slate-200 dark:border-slate-700 object-contain bg-white`}
                                  />
                                </div>
                              );
                            }
                            return null;
                          })()}

                          {/* Expanded Options & Model Answer Drawer */}
                          {isExpanded && (() => {
                            const qContentDir: 'rtl' | 'ltr' = (q.language || qBank?.language) === 'en' ? 'ltr' : 'rtl';
                            return (
                            <div dir={qContentDir} className="ps-7 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                              {q.options && q.options.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((opt, idx) => {
                                    const optSize = resolveQuestionImageSize(
                                      opt.imageSize,
                                      activeExam?.template?.defaultOptionImageSize || user?.preferences?.defaultOptionImageSize
                                    );
                                    const optPct = resolveMediaScalePct(opt.imageScalePct, opt.imageSize, optSize);
                                    const hasOptPct = typeof opt.imageScalePct === 'number';
                                    return (
                                    <div
                                      key={opt.id}
                                      className={`p-2 rounded border ${
                                        opt.isCorrect
                                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 font-semibold'
                                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50'
                                      }`}
                                    >
                                      <div className="flex items-baseline gap-1.5 leading-snug">
                                        <span className="tabular-nums shrink-0 font-bold leading-snug">({getOptionLabel(idx, q.language || qBank?.language)})</span>
                                        <div className="min-w-0 flex-1 space-y-1.5 leading-snug">
                                          <SafeRichContent html={opt.textHtml} dir={qContentDir} className="uniform-option-text leading-snug" />
                                          {opt.imageUrl && (
                                            <img
                                              src={opt.imageUrl}
                                              alt={`Option ${idx + 1}`}
                                              referrerPolicy="no-referrer"
                                              style={
                                                hasOptPct
                                                  ? { width: `${optPct}%`, maxWidth: '100%', height: 'auto' }
                                                  : undefined
                                              }
                                              className={`${
                                                hasOptPct ? 'max-h-32' : IMAGE_SIZE_SPECS[optSize].optionClass
                                              } rounded border border-slate-200 dark:border-slate-700 object-contain bg-white`}
                                            />
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    );
                                  })}
                                </div>
                              )}
                              {q.subQuestions && q.subQuestions.length > 0 && (
                                <div className="space-y-1.5 text-slate-700 dark:text-slate-300">
                                  <div className="font-semibold">{isAr ? 'الأسئلة الفرعية التابعة للقطعة:' : 'Passage Sub-Questions:'}</div>
                                  {q.subQuestions.map((sq, sIdx) => (
                                    <div key={sq.id} className="ps-3 border-s border-slate-300 dark:border-slate-700 space-y-0.5">
                                      <div>
                                        <span className="font-semibold tabular-nums">{sIdx + 1}. </span>
                                        <SafeRichContent html={sq.stemHtml} dir={qContentDir} className="inline" />
                                        <span className="text-xs text-slate-500 ms-1.5 tabular-nums">[{sq.marks}]</span>
                                      </div>
                                      {sq.options && sq.options.length > 0 && (
                                        <div className="text-xs text-slate-500 flex flex-wrap gap-2">
                                          {sq.options.map((o, oi) => (
                                            <span key={o.id} className={`inline-flex items-baseline gap-1 ${o.isCorrect ? 'font-bold text-emerald-700 dark:text-emerald-400' : ''}`}>
                                              <span>({getOptionLabel(oi, q.language || qBank?.language)})</span>
                                              <SafeRichContent html={o.textHtml} dir={qContentDir} className="inline" />
                                            </span>
                                          ))}
                                          {sq.lockOptionOrder && (
                                            <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                              [{isAr ? 'ترتيب الاختيارات مُثبّت' : 'Options Locked'}]
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                                <div className="font-bold text-slate-700 dark:text-slate-300 mb-1">
                                  {isAr ? 'الإجابة النموذجية:' : 'Model Answer:'}
                                </div>
                                <SafeRichContent html={q.modelAnswerHtml} dir={qContentDir} />
                              </div>
                            </div>
                            );
                          })()}
                        </div>
                        );
                      })
                    )}
                  </div>
                    </>
                  )}
                </div>
              )}

              {/* PROFILE & BILLING */}
              {view === 'billing' && (
                <div className="space-y-8">
                  <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                    <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                      {pickDialect(dialect, 'الملف الأكاديمي والاشتراكات', 'ملفك الأكاديمي والباقات', 'Academic Profile & Subscription')}
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={handleSaveProfile}
                      className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 space-y-4"
                    >
                      <h2 className="text-base font-bold">{pickDialect(dialect, 'البيانات الشخصية والأكاديمية', 'بياناتك الأكاديمية', 'Educator Profile')}</h2>
                      <div className="text-xs text-slate-500">
                        {pickDialect(dialect, 'الاسم الرباعي المسجل:', 'الاسم المسجل:', 'Verified Name:')}{' '}
                        <strong className="text-slate-900 dark:text-white">{user?.fullName}</strong>
                      </div>
                      <label className="block space-y-1 text-xs">
                        <span>{pickDialect(dialect, 'المؤسسة التعليمية', 'المدرسة / الجامعة', 'Institution')}</span>
                        <input
                          type="text"
                          value={profileInstitution}
                          onChange={(e) => setProfileInstitution(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <label className="block space-y-1 text-xs">
                        <span>{pickDialect(dialect, 'التخصص', 'المادة / التخصص', 'Specialization')}</span>
                        <input
                          type="text"
                          value={profileSpec}
                          onChange={(e) => setProfileSpec(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <label className="block space-y-1 text-xs">
                        <span>{pickDialect(dialect, 'رقم الهاتف', 'رقم الموبايل', 'Phone')}</span>
                        <input
                          type="text"
                          dir="ltr"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white">
                        {pickDialect(dialect, 'حفظ التعديلات', 'حفظ البيانات', 'Save Changes')}
                      </button>
                    </form>

                    <div className="lg:col-span-7 space-y-5">
                      <div className="rounded-xl bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 overflow-hidden">
                        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <h2 className="text-base font-bold">
                            {pickDialect(dialect, 'الخطط والباقات المتاحة', 'الباقات المتاحة في المنصة', 'Available Licensing Tiers')}
                          </h2>
                          <span className="text-xs text-slate-500">
                            {pickDialect(dialect, 'نظام ترخيص مؤسسي وفردي', 'باقات مرنة', 'Flexible Licensing')}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800">
                          {plans.map((p) => {
                            const isCurrent = p.id === user?.planId;
                            return (
                              <div key={p.id} className="p-5 flex flex-col justify-between gap-4">
                                <div className="space-y-2">
                                  <div className="font-bold text-sm">{dialect === 'en' ? p.nameEn : p.nameAr}</div>
                                  <div className="text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                                    {p.priceMonthly === 0
                                      ? pickDialect(dialect, '$0 / الأساسية', '$0 / الأساسية', '$0 / Starter')
                                      : `$${p.priceMonthly}/mo`}
                                  </div>
                                  <div className="text-xs text-slate-500 tabular-nums">
                                    {p.maxExams} {pickDialect(dialect, 'امتحان', 'امتحان', 'exams')} · {p.maxVersionsPerExam}{' '}
                                    {pickDialect(dialect, 'نماذج', 'نماذج', 'forms')}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={isCurrent}
                                  onClick={() => handleMockCheckout(p.id)}
                                  className="w-full py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
                                >
                                  {isCurrent
                                    ? pickDialect(dialect, 'الباقة الحالية', 'باقتك الحالية', 'Current Plan')
                                    : pickDialect(dialect, 'ترقية الباقة', 'اختيار الباقة', 'Select Tier')}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                        <h2 className="text-base font-bold">{isAr ? 'سجل الفواتير والمشتريات' : 'Billing & Purchase History'}</h2>
                        {purchases.length === 0 ? (
                          <div className="text-xs text-slate-500">
                            {isAr ? 'لا توجد عمليات شراء مسجلة بعد.' : 'No recorded transactions yet.'}
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                                  <th className="py-2 text-start">{isAr ? 'رقم الفاتورة' : 'Invoice'}</th>
                                  <th className="py-2 text-start">{isAr ? 'الباقة' : 'Plan'}</th>
                                  <th className="py-2 text-start">{isAr ? 'المبلغ' : 'Amount'}</th>
                                  <th className="py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                                {purchases.map((pur) => (
                                  <tr key={pur.id}>
                                    <td className="py-2 font-mono">{pur.invoiceNumber}</td>
                                    <td className="py-2">{pur.planName}</td>
                                    <td className="py-2">${pur.amount}</td>
                                    <td className="py-2">{pur.status}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* BULK CSV IMPORT */}
              {view === 'bulk_import' && (
                <BulkImportPage
                  exam={activeExam}
                  banks={questionBanks}
                  defaultBankId={activeBankId}
                  onBankCreated={(newBank) =>
                    setQuestionBanks((prev) => [newBank, ...prev.filter((b) => b.id !== newBank.id)])
                  }
                  onBack={() => setView(activeExam ? 'folder_detail' : 'bank')}
                  onImported={(imported) => {
                    setAllQuestions((prev) => [...prev, ...imported]);
                    refreshBanks();
                    setView(activeExam ? 'folder_detail' : 'bank');
                  }}
                />
              )}

              {/* ADD-ON LIBRARIES STORE */}
              {view === 'libraries_store' && (
                <LibrariesStorePage
                  onOpenLibrary={(slug) => {
                    if (slug === 'plane_geometry') {
                      setEditingQuestion(null);
                      setInitialStudioShapeId(null);
                      setView('geometry_studio');
                    } else if (slug === 'physics_circuits') {
                      setEditingQuestion(null);
                      setInitialPhysicsShapeId(null);
                      setView('physics_studio');
                    } else if (slug === 'chemistry_organic') {
                      setEditingQuestion(null);
                      setInitialChemShapeId(null);
                      setView('chemistry_studio');
                    } else if (slug === 'algebra_studio') {
                      setEditingQuestion(null);
                      setInitialAlgebraShapeId(null);
                      setView('algebra_studio');
                    } else if (slug === 'booklets_studio') {
                      setEditingQuestion(null);
                      setView('booklets_studio');
                    }
                  }}
                  onOpenSettings={() => setView('settings')}
                />
              )}

              {/* PLANE GEOMETRY STUDIO */}
              {view === 'geometry_studio' && (
                <PlaneGeometryStudioPage
                  exams={exams}
                  banks={questionBanks}
                  initialEditQuestion={editingQuestion}
                  initialShapeId={initialStudioShapeId}
                  defaultExamId={activeExamId || undefined}
                  defaultBankId={activeBankId || undefined}
                  onBankCreated={(newBank) => {
                    setQuestionBanks((prev) => [newBank, ...prev.filter((b) => b.id !== newBank.id)]);
                    setActiveBankId(newBank.id);
                  }}
                  onBack={() => {
                    setInitialStudioShapeId(null);
                    setView(activeExam ? 'folder_detail' : 'folders');
                  }}
                  onQuestionInserted={(savedQ) => {
                    setInitialStudioShapeId(null);
                    setAllQuestions((prev) => {
                      const exists = prev.some((x) => x.id === savedQ.id);
                      return exists ? prev.map((x) => (x.id === savedQ.id ? savedQ : x)) : [...prev, savedQ];
                    });
                    if (savedQ.examId) {
                      openExamFolder(savedQ.examId);
                    } else {
                      if (savedQ.bankId) setActiveBankId(savedQ.bankId);
                      setView('bank');
                    }
                  }}
                />
              )}

              {/* PHYSICS & CIRCUITS STUDIO */}
              {view === 'physics_studio' && (
                <PhysicsStudioPage
                  exams={exams}
                  banks={questionBanks}
                  initialEditQuestion={editingQuestion}
                  initialShapeId={initialPhysicsShapeId}
                  defaultExamId={activeExamId || undefined}
                  defaultBankId={activeBankId || undefined}
                  onBankCreated={(newBank) => {
                    setQuestionBanks((prev) => [newBank, ...prev.filter((b) => b.id !== newBank.id)]);
                    setActiveBankId(newBank.id);
                  }}
                  onBack={() => {
                    setInitialPhysicsShapeId(null);
                    setView(activeExam ? 'folder_detail' : 'folders');
                  }}
                  onQuestionInserted={(savedQ) => {
                    setInitialPhysicsShapeId(null);
                    setAllQuestions((prev) => {
                      const exists = prev.some((x) => x.id === savedQ.id);
                      return exists ? prev.map((x) => (x.id === savedQ.id ? savedQ : x)) : [...prev, savedQ];
                    });
                    if (savedQ.examId) {
                      openExamFolder(savedQ.examId);
                    } else {
                      if (savedQ.bankId) setActiveBankId(savedQ.bankId);
                      setView('bank');
                    }
                  }}
                />
              )}

              {/* ORGANIC CHEMISTRY & REACTIONS STUDIO */}
              {view === 'chemistry_studio' && (
                <ChemistryStudioPage
                  exams={exams}
                  banks={questionBanks}
                  initialEditQuestion={editingQuestion}
                  initialShapeId={initialChemShapeId}
                  defaultExamId={activeExamId || undefined}
                  defaultBankId={activeBankId || undefined}
                  onBankCreated={(newBank) => {
                    setQuestionBanks((prev) => [newBank, ...prev.filter((b) => b.id !== newBank.id)]);
                    setActiveBankId(newBank.id);
                  }}
                  onBack={() => {
                    setInitialChemShapeId(null);
                    setView(activeExam ? 'folder_detail' : 'folders');
                  }}
                  onQuestionInserted={(_targetId, savedQ) => {
                    setInitialChemShapeId(null);
                    setAllQuestions((prev) => {
                      const exists = prev.some((x) => x.id === savedQ.id);
                      return exists ? prev.map((x) => (x.id === savedQ.id ? savedQ : x)) : [...prev, savedQ];
                    });
                    if (savedQ.examId) {
                      openExamFolder(savedQ.examId);
                    } else {
                      if (savedQ.bankId) setActiveBankId(savedQ.bankId);
                      setView('bank');
                    }
                  }}
                />
              )}

              {/* ALGEBRA, CALCULUS & STATISTICS STUDIO */}
              {view === 'algebra_studio' && (
                <AlgebraStudioPage
                  exams={exams}
                  banks={questionBanks}
                  initialEditQuestion={editingQuestion}
                  initialShapeId={initialAlgebraShapeId}
                  defaultExamId={activeExamId || undefined}
                  defaultBankId={activeBankId || undefined}
                  onBankCreated={(newBank) => {
                    setQuestionBanks((prev) => [newBank, ...prev.filter((b) => b.id !== newBank.id)]);
                    setActiveBankId(newBank.id);
                  }}
                  onBack={() => {
                    setInitialAlgebraShapeId(null);
                    setView(activeExam ? 'folder_detail' : 'folders');
                  }}
                  onQuestionInserted={(_targetId, savedQ) => {
                    setInitialAlgebraShapeId(null);
                    setAllQuestions((prev) => {
                      const exists = prev.some((x) => x.id === savedQ.id);
                      return exists ? prev.map((x) => (x.id === savedQ.id ? savedQ : x)) : [...prev, savedQ];
                    });
                    if (savedQ.examId) {
                      openExamFolder(savedQ.examId);
                    } else {
                      if (savedQ.bankId) setActiveBankId(savedQ.bankId);
                      setView('bank');
                    }
                  }}
                />
              )}

              {/* BOOKLETS, STUDY GUIDES & SLIDES STUDIO */}
              {view === 'booklets_studio' && (
                <BookletStudioPage
                  questions={allQuestions}
                  exams={exams}
                  banks={questionBanks}
                  onBack={() => setView('overview')}
                />
              )}

              {/* TEACHER SMART PRESETS & SETTINGS */}
              {view === 'settings' && <TeacherSettingsPage />}

              {/* USER GUIDE */}
              {view === 'guide' && <PlatformGuidePage embedded />}
            </div>
          )}
        </main>
        <PlatformFooter variant="compact" />
      </div>

      {/* CREATE / EDIT QUESTION BANK MODAL */}
      {bankModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBank}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold">
                {editingBank
                  ? isAr ? 'تعديل بيانات بنك الأسئلة' : 'Edit Question Bank'
                  : isAr ? 'إنشاء بنك أسئلة جديد' : 'Create New Question Bank'}
              </h2>
              <button
                type="button"
                onClick={() => setBankModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="sm:col-span-2 block space-y-1">
                <span className="font-semibold">{isAr ? 'اسم بنك الأسئلة *' : 'Bank Title *'}</span>
                <input
                  type="text"
                  dir={bankFormLang === 'en' ? 'ltr' : 'rtl'}
                  required
                  value={bankFormTitle}
                  onChange={(e) => setBankFormTitle(e.target.value)}
                  placeholder={bankFormLang === 'en' ? 'e.g. Algebra & Geometry Bank — Term 1' : 'مثال: بنك الجبر والهندسة — الفصل الأول'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'المادة / التخصص' : 'Subject'}</span>
                <input
                  type="text"
                  dir={bankFormLang === 'en' ? 'ltr' : 'rtl'}
                  value={bankFormSubject}
                  onChange={(e) => setBankFormSubject(e.target.value)}
                  placeholder={bankFormLang === 'en' ? 'e.g. Mathematics' : 'مثال: الرياضيات'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'الصف / الفرقة الدراسية' : 'Grade / Stage'}</span>
                <input
                  type="text"
                  dir={bankFormLang === 'en' ? 'ltr' : 'rtl'}
                  value={bankFormGrade}
                  onChange={(e) => setBankFormGrade(e.target.value)}
                  placeholder={bankFormLang === 'en' ? 'e.g. Grade 12' : 'مثال: الثالث الثانوي'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'الوحدة / الفصل' : 'Chapter / Unit'}</span>
                <input
                  type="text"
                  dir={bankFormLang === 'en' ? 'ltr' : 'rtl'}
                  value={bankFormChapter}
                  onChange={(e) => setBankFormChapter(e.target.value)}
                  placeholder={bankFormLang === 'en' ? 'e.g. Unit 1' : 'مثال: الوحدة الأولى'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'اللغة' : 'Language'}</span>
                <select
                  value={bankFormLang}
                  onChange={(e) => setBankFormLang(e.target.value as 'ar' | 'en')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="ar">العربية (RTL)</option>
                  <option value="en">English (LTR)</option>
                </select>
              </label>

              <label className="sm:col-span-2 block space-y-1">
                <span className="font-semibold">
                  {isAr ? 'المدرسة / الكلية / الجهة التعليمية (اختياري)' : 'School / College / Institution (Optional)'}
                </span>
                <input
                  type="text"
                  dir={bankFormLang === 'en' ? 'ltr' : 'rtl'}
                  value={bankFormInstitution}
                  onChange={(e) => setBankFormInstitution(e.target.value)}
                  placeholder={user?.institution || (bankFormLang === 'en' ? 'Leave blank or enter institution' : 'اتركه فارغاً أو اكتب اسم الجهة')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <span className="text-xs text-slate-500 block">
                  {isAr
                    ? 'حقل اختياري يساعدك على فرز بنوك الأسئلة وتنظيمها إذا كنت تدرّس في أكثر من مدرسة أو قسم.'
                    : 'Optional helper field to organize banks if you teach across multiple schools or departments.'}
                </span>
              </label>

              <label className="sm:col-span-2 block space-y-1">
                <span className="font-semibold">{isAr ? 'وصف مختصر' : 'Description'}</span>
                <textarea
                  rows={2}
                  dir={bankFormLang === 'en' ? 'ltr' : 'rtl'}
                  value={bankFormDesc}
                  onChange={(e) => setBankFormDesc(e.target.value)}
                  placeholder={bankFormLang === 'en' ? 'Notes on the scope of this bank...' : 'ملاحظات حول محتوى الأسئلة داخل هذا البنك...'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                <span className="font-semibold">{isAr ? 'لون البنك:' : 'Color:'}</span>
                {['#1d4ed8', '#047857', '#b45309', '#4338ca', '#be123c', '#0f766e'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setBankFormColor(col)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      bankFormColor === col ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: col }}
                    aria-label={col}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setBankModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingBank}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50"
              >
                {savingBank ? '...' : editingBank ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : (isAr ? 'إنشاء البنك' : 'Create Bank')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONVERT BANK TO EXAM FOLDER MODAL */}
      {convertBankTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConvertBankToExam}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold">
                {isAr ? 'تحويل بنك الأسئلة إلى امتحان جاهز A4' : 'Convert Bank to Ready A4 Exam'}
              </h2>
              <button
                type="button"
                onClick={() => setConvertBankTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              {convertQuestionIds && convertQuestionIds.length > 0
                ? isAr
                  ? `سيتم إنشاء مجلد امتحان جديد منسوخاً إليه ${convertQuestionIds.length} أسئلة محددة من «${convertBankTarget.title}» مع إبقاء البنك محفوظاً دون تغيير.`
                  : `Creates a new Exam Folder containing the ${convertQuestionIds.length} selected questions while keeping "${convertBankTarget.title}" untouched.`
                : isAr
                ? `سيتم إنشاء مجلد امتحان جديد يحتوي على نسخ مستقلة من كل أسئلة «${convertBankTarget.title}» لتوليد النماذج والطباعة A4 مع إبقاء البنك سليماً.`
                : `Creates a new Exam Folder with independent copies of all questions in "${convertBankTarget.title}" ready for multi-version generation & A4 printing.`}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="sm:col-span-2 block space-y-1">
                <span className="font-semibold">{isAr ? 'اسم مجلد الامتحان الجديد *' : 'New Exam Folder Title *'}</span>
                <input
                  type="text"
                  dir={convertExamLang === 'en' ? 'ltr' : 'rtl'}
                  required
                  value={convertExamTitle}
                  onChange={(e) => setConvertExamTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'المادة' : 'Subject'}</span>
                <input
                  type="text"
                  dir={convertExamLang === 'en' ? 'ltr' : 'rtl'}
                  value={convertExamSubject}
                  onChange={(e) => setConvertExamSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'الصف / الفرقة' : 'Grade'}</span>
                <input
                  type="text"
                  dir={convertExamLang === 'en' ? 'ltr' : 'rtl'}
                  value={convertExamGrade}
                  onChange={(e) => setConvertExamGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'زمن الامتحان (دقيقة)' : 'Duration (mins)'}</span>
                <input
                  type="number"
                  min={5}
                  value={convertExamDuration}
                  onChange={(e) => setConvertExamDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">{isAr ? 'الدرجة الكلية' : 'Total Marks'}</span>
                <input
                  type="number"
                  min={1}
                  value={convertExamTotalMarks}
                  onChange={(e) => setConvertExamTotalMarks(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConvertBankTarget(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={convertBusy}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{convertBusy ? '...' : isAr ? 'إنشاء وفتح مجلد الامتحان' : 'Create & Open Exam'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE QUESTION BANK CONFIRM MODAL */}
      {deleteBankTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-red-600">
              {isAr ? `حذف بنك الأسئلة: ${deleteBankTarget.title}` : `Delete Bank: ${deleteBankTarget.title}`}
            </h2>
            <div className="space-y-2.5 text-xs">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="delete_bank_mode"
                  checked={deleteBankMode === 'detach'}
                  onChange={() => setDeleteBankMode('detach')}
                  className="mt-0.5 accent-blue-700"
                />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isAr ? 'حذف مجلد البنك فقط والإبقاء على الأسئلة (موصى به)' : 'Delete bank folder only & keep questions (Recommended)'}
                  </div>
                  <div className="text-slate-500">
                    {isAr ? 'تبقى جميع الأسئلة محفوظة في الأرشيف العام ويمكن نقلها لأي بنك آخر.' : 'All questions remain safe in the general archive.'}
                  </div>
                </div>
              </label>
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-red-200 dark:border-red-900/60 cursor-pointer">
                <input
                  type="radio"
                  name="delete_bank_mode"
                  checked={deleteBankMode === 'delete_questions'}
                  onChange={() => setDeleteBankMode('delete_questions')}
                  className="mt-0.5 accent-red-600"
                />
                <div>
                  <div className="font-bold text-red-700 dark:text-red-400">
                    {isAr ? 'حذف البنك مع أسئلته غير المرتبطة بامتحانات' : 'Delete bank and its standalone questions'}
                  </div>
                  <div className="text-slate-500">
                    {isAr ? 'الأسئلة الموجودة داخل مجلدات امتحانات قائمة لن تتأثر.' : 'Questions inside existing exams remain protected.'}
                  </div>
                </div>
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteBankTarget(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleteBankBusy}
                onClick={handleConfirmDeleteBank}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
              >
                {deleteBankBusy ? '...' : isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* READ-ONLY ARCHIVED EXPORT A4 PREVIEW MODAL */}
      {previewArchivedExport && activeExam && (() => {
        const archivedExamObj: ExamFolder = {
          ...activeExam,
          title: previewArchivedExport.title,
          language: previewArchivedExport.examLanguage,
          durationMinutes: previewArchivedExport.durationMinutes,
          totalMarks: previewArchivedExport.totalMarks,
          sections: previewArchivedExport.sections,
          template: previewArchivedExport.templateSnapshot,
        };
        const archivedVerObj: ExamVersion | null = previewArchivedExport.seed
          ? {
              id: previewArchivedExport.id,
              examId: previewArchivedExport.examId,
              teacherId: previewArchivedExport.teacherId,
              strategy: 'shuffle_questions',
              versionLabel: previewArchivedExport.versionLabel,
              seed: previewArchivedExport.seed,
              questions: previewArchivedExport.questions,
              answerKey: previewArchivedExport.answerKey || [],
              totalMarks: previewArchivedExport.totalMarks,
              difficultyBreakdown: { easy: 0, medium: 0, hard: 0 },
              createdAt: previewArchivedExport.createdAt,
            }
          : null;
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
            <div className="w-full max-w-6xl h-[92vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
              <div className="no-print px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {isAr ? 'نسخة قراءة مؤرشفة على القالب' : 'Read-Only Template Archive'} · {previewArchivedExport.versionLabel} ·{' '}
                    {new Date(previewArchivedExport.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                  </div>
                  <h2 className="font-bold text-sm text-slate-950 dark:text-white">{previewArchivedExport.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {archivedVerObj && previewArchivedExport.answerKey && previewArchivedExport.answerKey.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPreviewArchiveShowKey((k) => !k)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                        previewArchiveShowKey
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {previewArchiveShowKey
                        ? isAr
                          ? 'عرض ورقة الأسئلة A4'
                          : 'View Exam Paper A4'
                        : isAr
                        ? 'عرض مفتاح الإجابة A4'
                        : 'View Answer Key A4'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={exportingArchivePdf}
                    onClick={async () => {
                      setExportingArchivePdf(true);
                      try {
                        await exportA4ContainerToPdf(
                          archivedPreviewRef.current,
                          `${previewArchivedExport.title}_${previewArchivedExport.versionLabel}_archive`,
                          { dpi: 300 }
                        );
                        notify(isAr ? 'تم تنزيل ملف PDF من الأرشيف' : 'Archived A4 PDF downloaded', 'success');
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'PDF failed', 'error');
                      } finally {
                        setExportingArchivePdf(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 whitespace-nowrap disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{exportingArchivePdf ? '...' : 'PDF (300 DPI)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportExamVersionToDocx(
                        archivedExamObj,
                        archivedVerObj,
                        previewArchivedExport.questions,
                        Boolean(archivedVerObj && previewArchivedExport.answerKey && previewArchivedExport.answerKey.length > 0)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Word (.docx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isAr ? 'طباعة' : 'Print'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewArchivedExport(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div ref={archivedPreviewRef} className="flex-1 overflow-y-auto bg-slate-200/70 dark:bg-slate-950 p-4 sm:p-6">
                {previewArchiveShowKey && archivedVerObj ? (
                  <A4AnswerKeyRenderer exam={archivedExamObj} version={archivedVerObj} />
                ) : (
                  <A4ExamRenderer
                    exam={archivedExamObj}
                    questions={previewArchivedExport.questions}
                    version={archivedVerObj || undefined}
                  />
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
