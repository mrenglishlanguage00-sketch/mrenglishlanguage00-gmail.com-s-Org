import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  PackageOpen,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Store,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { A4ExamRenderer } from '../../components/A4PaperRenderer';
import { DialectSwitcher } from '../../components/DialectSwitcher';
import {
  applyUiScale,
  getSavedUiScale,
  type UiScalePreset,
} from '../../components/DisplayScaleGuard';
import { LibraryIconBadge } from '../../components/LibraryIcon';
import { PresetThumbnail } from '../../components/PresetThumbnail';
import { InteractiveManualBook } from '../../components/guide/InteractiveManualBook';
import { useApp } from '../../context/AppContext';
import { IMAGE_SIZE_SPECS } from '../../lib/examEngine';
import {
  BLOOM_LABELS,
  DIFFICULTY_LABELS,
  getBloomLabel,
  getDifficultyLabel,
  getQuestionTypeLabel,
  pickDialect,
  QUESTION_TYPES,
} from '../../i18n/translations';
import {
  ACADEMIC_PRESETS,
  buildDefaultAlgebraLibrarySettings,
  buildDefaultChemistryLibrarySettings,
  buildDefaultPhysicsLibrarySettings,
  buildDefaultPlaneGeometrySettings,
  buildDefaultPreferencesForTeacher,
  buildTemplateFromPreset,
} from '../../lib/templatePresets';
import type {
  AcademicPresetKey,
  AddonLibrary,
  AlgebraDiagramRecord,
  AlgebraDomain,
  AlgebraLibrarySettings,
  AnswerLinesMode,
  AuditLog,
  BloomLevel,
  BorderFrameStyle,
  ChemistryDiagramRecord,
  ChemistryDomain,
  ChemistryLibrarySettings,
  DifficultyLevel,
  ExamFolder,
  ExamTemplateConfig,
  HeaderAccentTone,
  HeaderLayoutStyle,
  PageNumberStyle,
  PaperGradingMode,
  PhysicsDiagramRecord,
  PhysicsDomain,
  PhysicsLibrarySettings,
  PlaneGeometryLibrarySettings,
  PlaneGeometryShapeRecord,
  Question,
  QuestionImageSize,
  QuestionNumberStyle,
  QuestionType,
  SectionDividerStyle,
  TeacherCustomTemplate,
  TeacherPreferences,
} from '../../types/exam';

type SettingsTab = 'presets' | 'paper_defaults' | 'libraries' | 'account' | 'guide';

export function TeacherSettingsPage() {
  const { user, setUser, setAuthToken, language, dialect, apiFetch, uploadImage, notify } = useApp();
  const isAr = language === 'ar';
  const installedSlugs = user?.installedLibraries || [];
  const hasPlaneGeometry = installedSlugs.includes('plane_geometry');
  const hasPhysicsStudio = installedSlugs.includes('physics_circuits');
  const hasChemStudio = installedSlugs.includes('chemistry_organic');
  const hasAlgebraStudio = installedSlugs.includes('algebra_studio');

  const initialPrefs: TeacherPreferences =
    user?.preferences ||
    buildDefaultPreferencesForTeacher(
      user?.preferredLanguage || 'ar',
      user?.institution || '',
      user?.fullName || ''
    );

  const [activeTab, setActiveTab] = useState<SettingsTab>('presets');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [specialization, setSpecialization] = useState(user?.specialization || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefs, setPrefs] = useState<TeacherPreferences>(initialPrefs);
  const [saving, setSaving] = useState(false);
  const [uiScale, setUiScale] = useState<UiScalePreset>(() => getSavedUiScale());

  const [activityLogs, setActivityLogs] = useState<AuditLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [presetLangFilter, setPresetLangFilter] = useState<'all' | 'ar' | 'en'>('all');
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<
    'all' | 'essentials' | 'classic_official' | 'modern_minimal' | 'booklets_structured'
  >('all');
  const [bookletFilter, setBookletFilter] = useState<'all' | 'in_paper' | 'external_sheet'>('all');
  const [presetSearch, setPresetSearch] = useState('');
  const [qTypeSearch, setQTypeSearch] = useState('');
  const [previewPresetKey, setPreviewPresetKey] = useState<AcademicPresetKey | null>(null);
  const [customTemplates, setCustomTemplates] = useState<TeacherCustomTemplate[]>([]);

  const [librariesCatalog, setLibrariesCatalog] = useState<AddonLibrary[]>([]);
  const [savedShapesCount, setSavedShapesCount] = useState<number>(0);
  const [savedPhysicsCount, setSavedPhysicsCount] = useState<number>(0);
  const [savedChemistryCount, setSavedChemistryCount] = useState<number>(0);
  const [savedAlgebraCount, setSavedAlgebraCount] = useState<number>(0);
  const [uninstallConfirmLib, setUninstallConfirmLib] = useState<AddonLibrary | null>(null);
  const [uninstalling, setUninstalling] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const hasSavedPlaneGeo = Boolean(prefs.librarySettings?.plane_geometry);
  const hasSavedPhysics = Boolean(prefs.librarySettings?.physics_circuits);
  const hasSavedChem = Boolean(prefs.librarySettings?.chemistry_organic);
  const hasSavedAlgebra = Boolean(prefs.librarySettings?.algebra_studio);
  const defaultAuthLang: 'ar' | 'en' = prefs.defaultExamLanguage || user?.preferredLanguage || 'ar';

  useEffect(() => {
    if (hasPlaneGeometry && !hasSavedPlaneGeo) {
      setPrefs((p) => ({
        ...p,
        librarySettings: {
          ...(p.librarySettings || {}),
          plane_geometry: buildDefaultPlaneGeometrySettings(p.defaultExamLanguage || language),
        },
      }));
    } else if (!hasPlaneGeometry && hasSavedPlaneGeo) {
      setPrefs((p) => {
        const nextLib = { ...(p.librarySettings || {}) };
        delete nextLib.plane_geometry;
        return { ...p, librarySettings: nextLib };
      });
    }
  }, [hasPlaneGeometry, hasSavedPlaneGeo, language]);

  useEffect(() => {
    if (hasPhysicsStudio && !hasSavedPhysics) {
      setPrefs((p) => ({
        ...p,
        librarySettings: {
          ...(p.librarySettings || {}),
          physics_circuits: buildDefaultPhysicsLibrarySettings(p.defaultExamLanguage || language),
        },
      }));
    } else if (!hasPhysicsStudio && hasSavedPhysics) {
      setPrefs((p) => {
        const nextLib = { ...(p.librarySettings || {}) };
        delete nextLib.physics_circuits;
        return { ...p, librarySettings: nextLib };
      });
    }
  }, [hasPhysicsStudio, hasSavedPhysics, language]);

  useEffect(() => {
    if (hasChemStudio && !hasSavedChem) {
      setPrefs((p) => ({
        ...p,
        librarySettings: {
          ...(p.librarySettings || {}),
          chemistry_organic: buildDefaultChemistryLibrarySettings(p.defaultExamLanguage || language),
        },
      }));
    } else if (!hasChemStudio && hasSavedChem) {
      setPrefs((p) => {
        const nextLib = { ...(p.librarySettings || {}) };
        delete nextLib.chemistry_organic;
        return { ...p, librarySettings: nextLib };
      });
    }
  }, [hasChemStudio, hasSavedChem, language]);

  useEffect(() => {
    if (hasAlgebraStudio && !hasSavedAlgebra) {
      setPrefs((p) => ({
        ...p,
        librarySettings: {
          ...(p.librarySettings || {}),
          algebra_studio: buildDefaultAlgebraLibrarySettings(p.defaultExamLanguage || language),
        },
      }));
    } else if (!hasAlgebraStudio && hasSavedAlgebra) {
      setPrefs((p) => {
        const nextLib = { ...(p.librarySettings || {}) };
        delete nextLib.algebra_studio;
        return { ...p, librarySettings: nextLib };
      });
    }
  }, [hasAlgebraStudio, hasSavedAlgebra, language]);

  useEffect(() => {
    let active = true;
    apiFetch<{ logs: AuditLog[] }>('/api/security/my-activity')
      .then((res) => {
        if (active) setActivityLogs(res.logs || []);
      })
      .catch(() => {
        if (active) setActivityLogs([]);
      })
      .finally(() => {
        if (active) setLoadingLogs(false);
      });
    apiFetch<{ templates: TeacherCustomTemplate[] }>('/api/custom-templates')
      .then((res) => {
        if (active) setCustomTemplates(res.templates || []);
      })
      .catch(() => {
        if (active) setCustomTemplates([]);
      });
    apiFetch<{ libraries: AddonLibrary[] }>('/api/libraries')
      .then((res) => {
        if (active) setLibrariesCatalog(res.libraries || []);
      })
      .catch(() => {
        if (active) setLibrariesCatalog([]);
      });
    apiFetch<{ shapes: PlaneGeometryShapeRecord[] }>('/api/geometry-shapes')
      .then((res) => {
        if (active) setSavedShapesCount((res.shapes || []).length);
      })
      .catch(() => {
        if (active) setSavedShapesCount(0);
      });
    apiFetch<{ shapes: PhysicsDiagramRecord[] }>('/api/physics-shapes')
      .then((res) => {
        if (active) setSavedPhysicsCount((res.shapes || []).length);
      })
      .catch(() => {
        if (active) setSavedPhysicsCount(0);
      });
    apiFetch<{ shapes: ChemistryDiagramRecord[] }>('/api/chemistry-shapes')
      .then((res) => {
        if (active) setSavedChemistryCount((res.shapes || []).length);
      })
      .catch(() => {
        if (active) setSavedChemistryCount(0);
      });
    apiFetch<{ shapes: AlgebraDiagramRecord[] }>('/api/algebra-shapes')
      .then((res) => {
        if (active) setSavedAlgebraCount((res.shapes || []).length);
      })
      .catch(() => {
        if (active) setSavedAlgebraCount(0);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleSelectPreset = (presetKey: AcademicPresetKey) => {
    const built = buildTemplateFromPreset(presetKey, {
      teacherName: user?.fullName || '',
      institution: institution || prefs.defaultInstitutionName,
      logoUrl: prefs.defaultLogoUrl,
    });
    setPrefs({
      ...prefs,
      presetKey,
      customTemplateId: '',
      defaultExamLanguage: built.language,
      defaultInstitutionName: built.template.institutionName,
      defaultConfidentialityLabel: built.template.confidentialityLabel,
      defaultBorderStyle: built.template.borderStyle,
      defaultHeaderLayout: built.template.headerLayout || 'three_column',
      defaultHeaderAccentTone: built.template.headerAccentTone || 'classic_ink',
      defaultSectionDividerStyle: built.template.sectionDividerStyle || 'underline',
      defaultQuestionNumberStyle: built.template.questionNumberStyle || 's_colon',
      defaultPageNumberStyle: built.template.pageNumberStyle,
      defaultFontFamily: built.template.fontFamily,
      defaultFontSizePt: built.template.fontSizePt || 14,
      defaultLayoutColumns: built.template.layoutColumns || 1,
      defaultAnswerLinesMode: built.template.answerLinesMode || 'default',
      defaultPaperGradingMode: built.template.paperGradingMode || 'in_paper',
      defaultHideQuestionMarks: Boolean(built.template.hideQuestionMarks),
      defaultMarksGridPlacement: built.template.marksGridPlacement || 'top',
      defaultStudentBoxCount: built.template.studentBoxCount ?? 6,
      defaultStudentBoxSize: built.template.studentBoxSize || 'large',
      defaultShowExaminerMarksGrid: Boolean(built.template.showExaminerMarksGrid),
      defaultShowQuestionMarkBox: Boolean(built.template.showQuestionMarkBox),
      defaultShowStudentBlock: built.template.showStudentBlock,
      defaultShowQrCode: built.template.showQrCode,
      defaultShowWatermark: built.template.showWatermark,
      defaultFooterRight: built.template.footerRight,
      defaultFooterCenter: built.template.footerCenter,
      defaultFooterLeft: built.template.footerLeft,
      defaultShowFooterLastPageOnly: true,
      defaultHeaderBoxes: built.template.headerBoxes,
      defaultStudentFields: built.template.studentFields,
    });
    notify(
      isAr
        ? 'تم تحميل إعدادات القالب المختار — اضغط حفظ لتطبيقها على جميع امتحاناتك الجديدة'
        : 'Preset loaded — click Save to apply to all new exams',
      'info'
    );
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, 'logo');
      setPrefs((p) => ({ ...p, defaultLogoUrl: url }));
      notify(isAr ? 'تم رفع الشعار الافتراضي بنجاح' : 'Default logo uploaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ user: typeof user }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          institution,
          specialization,
          phone,
          preferredLanguage: language,
          preferences: prefs,
        }),
      });
      if (res.user) setUser(res.user);
      notify(
        isAr
          ? 'تم حفظ تفضيلاتك وإعداداتك بنجاح.'
          : 'Default settings and profile saved successfully.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmUninstallLibrary = async () => {
    if (!uninstallConfirmLib) return;
    setUninstalling(true);
    try {
      const res = await apiFetch<{
        user: typeof user;
        installedSlugs: string[];
        deletedDrawingsCount?: number;
      }>(`/api/libraries/${uninstallConfirmLib.id}/uninstall`, {
        method: 'POST',
        body: JSON.stringify({ deleteDrawings: true }),
      });
      if (res.user) setUser(res.user);
      if (uninstallConfirmLib.slug === 'plane_geometry') {
        setSavedShapesCount(0);
      } else if (uninstallConfirmLib.slug === 'physics_circuits') {
        setSavedPhysicsCount(0);
      } else if (uninstallConfirmLib.slug === 'chemistry_organic') {
        setSavedChemistryCount(0);
      } else if (uninstallConfirmLib.slug === 'algebra_studio') {
        setSavedAlgebraCount(0);
      }
      const deletedCnt = res.deletedDrawingsCount ?? 0;
      notify(
        isAr
          ? `تم حذف المكتبة «${uninstallConfirmLib.nameAr}» نهائياً${
              deletedCnt > 0 ? ` مع إزالة ${deletedCnt} رسم/شكل محفوظ بداخلها` : ''
            }.`
          : `Uninstalled "${uninstallConfirmLib.nameEn}"${
              deletedCnt > 0 ? ` and deleted ${deletedCnt} saved drawings` : ''
            }.`,
        'info'
      );
      setUninstallConfirmLib(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Uninstall failed', 'error');
    } finally {
      setUninstalling(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 8) {
      notify(isAr ? 'أدخل كلمة المرور الحالية والجديدة (8 أحرف على الأقل).' : 'Enter current and new password (8+ chars).', 'error');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await apiFetch<{ ok: boolean; token?: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.token) {
        setAuthToken(res.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      notify(isAr ? 'تم تحديث كلمة المرور وتأمين الجلسة بنجاح.' : 'Password updated and session rotated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to change password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    try {
      await apiFetch('/api/auth/logout-all', { method: 'POST' });
      setAuthToken(null);
      setUser(null);
      notify(isAr ? 'تم إنهاء جميع الجلسات النشطة بنجاح.' : 'All active sessions terminated.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to terminate sessions', 'error');
    }
  };

  const installedLibrariesList = librariesCatalog.filter((lib) => installedSlugs.includes(lib.slug));

  const tabs: Array<{ id: SettingsTab; labelFusha: string; labelEg: string; labelEn: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'presets',
      labelFusha: 'قوالب الامتحانات الرسمية',
      labelEg: 'فورمات الامتحانات الرسمية',
      labelEn: 'Exam Presets',
      icon: <FileText className="w-4 h-4" />,
      badge: ACADEMIC_PRESETS.length,
    },
    {
      id: 'paper_defaults',
      labelFusha: 'إعدادات الورقة والترويسة',
      labelEg: 'إعدادات الورقة والترويسة',
      labelEn: 'A4 Paper & Header',
      icon: <Sliders className="w-4 h-4" />,
    },
    {
      id: 'libraries',
      labelFusha: 'المكتبات المثبتة',
      labelEg: 'المكتبات المتسطبة',
      labelEn: 'Installed Libraries',
      icon: <Store className="w-4 h-4" />,
      badge: installedLibrariesList.length,
    },
    {
      id: 'account',
      labelFusha: 'الملف الشخصي والأمان',
      labelEg: 'حسابي والأمان',
      labelEn: 'Profile & Security',
      icon: <UserCog className="w-4 h-4" />,
    },
    {
      id: 'guide',
      labelFusha: 'دليل المنصة المصوّر',
      labelEg: 'كتاب شرح المنصة',
      labelEn: 'Platform Manual',
      icon: <BookOpen className="w-4 h-4" />,
      badge: 108,
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Open Light-Mode-First Architectural Header & Hairline Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400">
              {pickDialect(dialect, 'الإعدادات الذكية والمكتبات', 'إعداداتك الذكية والمكتبات', 'SMART PREFERENCES & MODULAR SETTINGS')}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(dialect, 'الإعدادات والتفضيلات الذكية', 'الإعدادات والتفضيلات الذكية', 'Smart Settings & Defaults')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {pickDialect(
                dialect,
                'ضبط القوالب الرسمية الافتراضية، مواصفات الورقة A4، إعدادات المكتبات العلمية المثبتة، وأمان الحساب.',
                'ظبط فورم الامتحان الافتراضي، شكل الورقة A4، إعدادات المكتبات المتسطبة، وأمان حسابك.',
                'Configure default A4 presets, paper rules, installed subject labs, and account security.'
              )}
            </p>
          </div>
          {activeTab !== 'guide' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? '...' : pickDialect(dialect, 'حفظ الإعدادات', 'احفظ الإعدادات', 'Save Settings')}</span>
            </button>
          )}
        </div>

        {/* Hairline Architectural Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto -mb-px">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{pickDialect(dialect, tab.labelFusha, tab.labelEg, tab.labelEn)}</span>
                {tab.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: EXAM PRESETS */}
      {activeTab === 'presets' && (
        <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-base text-blue-700 dark:text-blue-400">
              <Sparkles className="w-5 h-5" />
              <h2>
                {isAr
                  ? `قوالب الامتحانات الرسمية الجاهزة (${ACADEMIC_PRESETS.length} فورماً)`
                  : `Official Exam Paper Presets (${ACADEMIC_PRESETS.length} Forms)`}
              </h2>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
              {(['all', 'ar', 'en'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPresetLangFilter(f)}
                  className={`px-3 py-1 rounded font-bold whitespace-nowrap shrink-0 ${
                    presetLangFilter === f
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {f === 'all' ? (isAr ? 'الكل' : 'All') : f === 'ar' ? 'RTL عربي' : 'LTR English'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-500 me-1">
              {isAr ? 'نوع الكراسة:' : 'Booklet:'}
            </span>
            {(
              [
                { id: 'all', ar: 'جميع الأنظمة', en: 'All Modes' },
                { id: 'in_paper', ar: 'إجابة داخل الورقة', en: 'In-Paper Sheet' },
                { id: 'external_sheet', ar: 'كراسة إجابة منفصلة (أسئلة فقط)', en: 'Separate Answer Booklet' },
              ] as const
            ).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => setBookletFilter(bm.id)}
                className={`px-3 py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  bookletFilter === bm.id
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500'
                }`}
              >
                {isAr ? bm.ar : bm.en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'all', ar: 'جميع الفئات', en: 'All Categories' },
                { id: 'essentials', ar: 'الأساسيات والأكثر استخداماً', en: 'Essentials & Most Used' },
                { id: 'classic_official', ar: 'النماذج الرسمية والكلاسيكية', en: 'Classic & Official Forms' },
                { id: 'modern_minimal', ar: 'العصرية والمبسّطة والعمودان', en: 'Modern, Minimal & 2-Column' },
                { id: 'booklets_structured', ar: 'الكراسات والشبكات والتظليل', en: 'Booklets, Grids & OMR' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPresetCategoryFilter(cat.id)}
                className={`px-3 py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  presetCategoryFilter === cat.id
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                {isAr ? cat.ar : cat.en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'اختر الشكل الرسمي المعتمد لديك ليُطبّق تلقائياً عند إنشاء أي مجلد امتحان جديد، أو اضغط «معاينة» لفحص الورقة بحجم A4.'
                : 'Select your preferred official layout preset to apply automatically to new exams, or click View for a full A4 preview.'}
            </p>
            <div className="relative w-full sm:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={presetSearch}
                onChange={(e) => setPresetSearch(e.target.value)}
                placeholder={isAr ? 'بحث في الفورمات والأشكال...' : 'Search formats...'}
                className="w-full ps-8 pe-7 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              {presetSearch && (
                <button
                  type="button"
                  onClick={() => setPresetSearch('')}
                  className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pe-1">
            {ACADEMIC_PRESETS.filter((p) => {
              if (presetLangFilter !== 'all' && p.language !== presetLangFilter) return false;
              if (presetCategoryFilter !== 'all' && p.category !== presetCategoryFilter) return false;
              const isExt =
                p.key.startsWith('external_sheet') ||
                p.key === 'crest_framed_external_ltr' ||
                p.descAr.includes('كراسة خارجية') ||
                p.descEn.toLowerCase().includes('external');
              if (bookletFilter === 'external_sheet' && !isExt) return false;
              if (bookletFilter === 'in_paper' && isExt) return false;
              const q = presetSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                p.titleAr.toLowerCase().includes(q) ||
                p.titleEn.toLowerCase().includes(q) ||
                p.descAr.toLowerCase().includes(q) ||
                p.descEn.toLowerCase().includes(q)
              );
            }).map((preset) => {
              const isSelected = prefs.presetKey === preset.key && !prefs.customTemplateId;
              return (
                <div
                  key={preset.key}
                  className={`p-3 rounded-xl border transition-colors flex items-start gap-3 ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectPreset(preset.key)}
                    className="flex-1 min-w-0 flex items-start gap-3 text-start"
                  >
                    <PresetThumbnail presetKey={preset.key} />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-950 dark:text-white leading-snug">
                          {isAr ? preset.titleAr : preset.titleEn}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug line-clamp-2">
                        {isAr ? preset.descAr : preset.descEn}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewPresetKey(preset.key)}
                    title={isAr ? 'معاينة A4 كاملة' : 'Full A4 Preview'}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0 whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? 'معاينة' : 'View'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {customTemplates.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <BookmarkCheck className="w-4 h-4 text-blue-600" />
                <span>
                  {isAr
                    ? 'أو اعتمد أحد قوالبك المخصصة المحفوظة كافتراضي:'
                    : 'Or bind one of your saved custom templates as default:'}
                </span>
              </label>
              <select
                value={prefs.customTemplateId || ''}
                onChange={(e) => setPrefs((p) => ({ ...p, customTemplateId: e.target.value || undefined }))}
                className="w-full sm:max-w-md px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">{isAr ? 'استخدام القالب الأكاديمي المختار أعلاه' : 'Use academic preset above'}</option>
                {customTemplates.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.name} ({ct.language === 'en' ? 'LTR' : 'RTL'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: A4 PAPER & HEADER DEFAULTS */}
      {activeTab === 'paper_defaults' && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex items-center gap-2 font-bold text-base text-slate-950 dark:text-white">
            <Sliders className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <h2>{isAr ? 'الثوابت الافتراضية لورقة الامتحان A4 والترويسة' : 'Fixed A4 Paper & Header Defaults'}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-semibold">
                {isAr
                  ? 'لغة واتجاه الكتابة الافتراضي (الامتحانات، البنوك، المكتبات، والأسئلة)'
                  : 'Default Authoring Language & Direction (Exams, Banks & Labs)'}
              </span>
              <select
                value={prefs.defaultExamLanguage}
                onChange={(e) => {
                  const nextLang: 'ar' | 'en' = e.target.value === 'en' ? 'en' : 'ar';
                  const nextNumeralMode = nextLang === 'en' ? 'western' : 'arabic_indic';
                  setPrefs((p) => {
                    const nextLib = { ...(p.librarySettings || {}) };
                    if (nextLib.plane_geometry) {
                      nextLib.plane_geometry = {
                        ...nextLib.plane_geometry,
                        defaultNumeralMode: nextNumeralMode,
                        defaultVertexLabelSet: nextLang === 'en' ? 'latin_upper' : 'arabic_classic',
                        defaultUnitLabel: nextLang === 'en' ? 'cm' : 'سم',
                      };
                    }
                    if (nextLib.physics_circuits) {
                      nextLib.physics_circuits = {
                        ...nextLib.physics_circuits,
                        defaultNumeralMode: nextNumeralMode,
                      };
                    }
                    if (nextLib.chemistry_organic) {
                      nextLib.chemistry_organic = {
                        ...nextLib.chemistry_organic,
                        defaultNumeralMode: nextNumeralMode,
                      };
                    }
                    if (nextLib.algebra_studio) {
                      nextLib.algebra_studio = {
                        ...nextLib.algebra_studio,
                        defaultNumeralMode: nextNumeralMode,
                        defaultAxisLang: nextLang,
                      };
                    }
                    return {
                      ...p,
                      defaultExamLanguage: nextLang,
                      defaultNumeralStyle: nextNumeralMode,
                      librarySettings: nextLib,
                    };
                  });
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="ar">{isAr ? 'العربية (من اليمين لليسار RTL)' : 'Arabic (RTL)'}</option>
                <option value="en">{isAr ? 'الإنجليزية / اللاتينية (من اليسار لليمين LTR)' : 'English / Latin (LTR)'}</option>
              </select>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'يُطبَّق تلقائياً عند إنشاء أي امتحان أو بنك أو سؤال جديد أو استخدام المكتبات التخصصية حتى لو بقيت واجهة المنصة بالعربية، مع إمكانية تغييره لأي سؤال منفرد.'
                  : 'Applied automatically to all new exams, banks, questions, bulk imports, and Labs, with per-question override.'}
              </span>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'اسم المؤسسة التعليمية في الترويسة' : 'Default Header Institution'}</span>
              <input
                type="text"
                value={prefs.defaultInstitutionName}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultInstitutionName: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'وسم السرية الافتراضي' : 'Default Confidentiality Label'}</span>
              <input
                type="text"
                value={prefs.defaultConfidentialityLabel}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultConfidentialityLabel: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'إطار الورقة الافتراضي' : 'Default Page Border Frame'}</span>
              <select
                value={prefs.defaultBorderStyle}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultBorderStyle: e.target.value as BorderFrameStyle }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="classic_double">{isAr ? 'إطار مزدوج كلاسيكي' : 'Classic Double'}</option>
                <option value="royal_double_box">{isAr ? 'إطار ملكي مزدوج للامتحانات المركزية' : 'Royal Double Box'}</option>
                <option value="academic_single">{isAr ? 'إطار أكاديمي مفرد' : 'Academic Single'}</option>
                <option value="engraved_double">{isAr ? 'إطار محفور بحد مزدوج فاخر' : 'Engraved Heavy Double'}</option>
                <option value="inner_hairline_box">{isAr ? 'إطار داخلي بخط شعري متوازن' : 'Inner Hairline Inset Box'}</option>
                <option value="harvard_classic_inset">{isAr ? 'إطار جامعي مزدوج الحواف' : 'Harvard Classic Inset'}</option>
                <option value="editorial_rule_sides">{isAr ? 'تسطير علوي وسفلي سميك مع جانبي رفيع' : 'Editorial Rule Sides'}</option>
                <option value="side_accent_bar">{isAr ? 'شريط جانبي داكن مميز' : 'Side Accent Bar'}</option>
                <option value="minimal_footer_rule">{isAr ? 'تسطير علوي وتذييل خطي أنيق' : 'Minimal Header & Footer Rule'}</option>
                <option value="ornate_official">{isAr ? 'إطار رسمي مزخرف' : 'Ornate Official'}</option>
                <option value="ribbon_frame">{isAr ? 'إطار شريطي مزدوج الحلقة' : 'Ribbon Double Frame'}</option>
                <option value="corner_brackets">{isAr ? 'أقواس زوايا تقنية' : 'Technical Corner Brackets'}</option>
                <option value="header_rule_double">{isAr ? 'خط علوي مزدوج مفتوح' : 'Double Top Rule'}</option>
                <option value="dotted_worksheet">{isAr ? 'إطار منقّط لأوراق العمل' : 'Dotted Worksheet Frame'}</option>
                <option value="shadow_official">{isAr ? 'إطار رسمي بظل طباعي' : 'Shadow Official Frame'}</option>
                <option value="modern_corner">{isAr ? 'إطار حديث' : 'Modern Border'}</option>
                <option value="top_bottom_accent">{isAr ? 'شريطان علوي وسفلي أنيقان' : 'Top & Bottom Accent'}</option>
                <option value="minimal_none">{isAr ? 'بدون إطار' : 'Minimal Clean'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'شكل ترقيم الصفحات' : 'Default Page Numbering'}</span>
              <select
                value={prefs.defaultPageNumberStyle}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultPageNumberStyle: e.target.value as PageNumberStyle }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="arabic_of">{isAr ? 'صفحة 1 من 3' : 'Arabic: صفحة 1 من 3'}</option>
                <option value="english_of">Page 1 of 3</option>
                <option value="dashes">- 1 -</option>
                <option value="parentheses">(1)</option>
                <option value="simple">1 / 3</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'الخط الطباعي وحجمه الافتراضي' : 'Default Paper Font & Size'}</span>
              <div className="flex gap-2">
                <select
                  value={prefs.defaultFontFamily}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      defaultFontFamily: e.target.value as ExamTemplateConfig['fontFamily'],
                    }))
                  }
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="ibm_plex">IBM Plex Arabic</option>
                  <option value="amiri">Amiri (نسخ أكاديمي)</option>
                  <option value="plus_jakarta">Plus Jakarta Sans</option>
                </select>
                <select
                  value={String(prefs.defaultFontSizePt || 14)}
                  onChange={(e) => setPrefs((p) => ({ ...p, defaultFontSizePt: Number(e.target.value) }))}
                  className="w-24 px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                >
                  {[9, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 18, 20].map((pt) => (
                    <option key={pt} value={String(pt)}>
                      {pt}pt
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'نظام أعمدة الأسئلة الافتراضي' : 'Default Layout Columns'}</span>
              <select
                value={String(prefs.defaultLayoutColumns || 1)}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultLayoutColumns: e.target.value === '2' ? 2 : 1 }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="1">{isAr ? 'عمود واحد (القياسي)' : '1 Column (Standard)'}</option>
                <option value="2">{isAr ? 'عمودان (موفر للورق)' : '2 Columns (Compact)'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'مساحة إجابة الطالب بالورقة' : 'Default Answer Workspace'}</span>
              <select
                value={prefs.defaultAnswerLinesMode || 'default'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultAnswerLinesMode: e.target.value as AnswerLinesMode }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="default">{isAr ? 'تلقائي حسب كل سؤال' : 'Per Question'}</option>
                <option value="generous_lined">{isAr ? 'أسطر مسطّرة (كراسة إجابة)' : 'Ruled Writing Lines'}</option>
                <option value="grid_graph">{isAr ? 'شبكة رسم بياني' : 'Graph Grid'}</option>
                <option value="rubric_table">{isAr ? 'جدول تقييم شفوي/عملي' : 'Rubric Table'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'نمط الترويسة الرسمية' : 'Default Header Layout'}</span>
              <select
                value={prefs.defaultHeaderLayout || 'three_column'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultHeaderLayout: e.target.value as HeaderLayoutStyle }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="three_column">{isAr ? 'ثلاثية الأعمدة الكلاسيكية' : 'Classic 3-Column'}</option>
                <option value="boxed_table">{isAr ? 'جدول رسمي مؤطر' : 'Boxed Formal Grid'}</option>
                <option value="banner_top">{isAr ? 'شريط رسمي داكن' : 'Official Top Banner'}</option>
                <option value="split_emblem">{isAr ? 'الشعار المتقابل والعنوان المركزي' : 'Split Side Emblem'}</option>
                <option value="sidebar_stripe">{isAr ? 'العمود الجانبي الداكن' : 'Dark Sidebar Stripe'}</option>
                <option value="oxford_ledger">{isAr ? 'السجل الأكاديمي المقسّم' : 'Divided Academic Ledger'}</option>
                <option value="crest_centered_framed">{isAr ? 'شعار متوسط مؤطّر بالكامل' : 'Centered Framed Crest'}</option>
                <option value="dual_corner_cards">{isAr ? 'بطاقتان جانبيتان بتوازن ثنائي' : 'Dual Corner Cards'}</option>
                <option value="certificate_ribbon_bar">{isAr ? 'شريط شهادات رسمي متدرج' : 'Certificate Ribbon Header'}</option>
                <option value="schedule_grid_header">{isAr ? 'شبكة جدول بيانات الامتحان' : 'Schedule Metadata Grid'}</option>
                <option value="sovereign_crest_bar">{isAr ? 'الترويسة السيادية المبتكرة (A4)' : 'Sovereign Official Dossier (A4)'}</option>
                <option value="ministry_crest_ledger">{isAr ? 'ترويسة الشعار وجدول المواصفات' : 'Crest & Specification Ledger'}</option>
                <option value="university_senate">{isAr ? 'السجل الجامعي بالخطوط المزدوجة' : 'University Senate Double-Rule'}</option>
                <option value="bilingual_split_bar">{isAr ? 'الشريط التنفيذي المتناظر' : 'Executive Split Bar'}</option>
                <option value="clean_rubric_grid">{isAr ? 'بطاقة التقييم والدرجة المستقلة' : 'Scorecard & Rubric Header'}</option>
                <option value="compact_two_up_bar">{isAr ? 'شريط مدمج للاختبارات السريعة' : 'Compact Single Bar'}</option>
                <option value="minimal_academic">{isAr ? 'رأس أكاديمي مدمج' : 'Minimal Compact Header'}</option>
                <option value="cambridge_editorial">{isAr ? 'التصميم التحريري الأكاديمي (كامبريدج LTR)' : 'Cambridge Editorial (LTR)'}</option>
                <option value="arabic_ministry_royal">{isAr ? 'الترويسة الملكية العربية المذهّبة (RTL)' : 'Arabic Royal Ministry (RTL)'}</option>
                <option value="stem_lab_blueprint">{isAr ? 'مخطط المختبر العلمي والهندسي (STEM)' : 'STEM Lab Blueprint'}</option>
                <option value="bilingual_dual_crest">{isAr ? 'الشعار المزدوج ثنائي اللغة (AR / EN)' : 'Bilingual Dual Crest (AR/EN)'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'اتجاه الأسئلة الافتراضي (RTL / LTR)' : 'Default Question Text Direction'}</span>
              <select
                value={prefs.defaultContentDir || 'auto'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultContentDir: e.target.value as 'auto' | 'rtl' | 'ltr' }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="auto">{isAr ? 'تلقائي حسب لغة الامتحان' : 'Auto (Follows Exam Language)'}</option>
                <option value="ltr">{isAr ? 'من اليسار لليمين (LTR — إنجليزي)' : 'Force LTR (English)'}</option>
                <option value="rtl">{isAr ? 'من اليمين لليسار (RTL — عربي)' : 'Force RTL (Arabic)'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'اتجاه سؤال الترجمة الافتراضي' : 'Default Translation Direction'}</span>
              <select
                value={prefs.defaultTranslationDirection || 'auto'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultTranslationDirection: e.target.value as 'auto' | 'en_to_ar' | 'ar_to_en',
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="auto">{isAr ? 'تلقائي' : 'Auto'}</option>
                <option value="en_to_ar">{isAr ? 'إنجليزي ← عربي (EN → AR)' : 'English → Arabic (EN → AR)'}</option>
                <option value="ar_to_en">{isAr ? 'عربي ← إنجليزي (AR → EN)' : 'Arabic → English (AR → EN)'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'نظام التصحيح بالورقة الافتراضي' : 'Default Grading Mode'}</span>
              <select
                value={prefs.defaultPaperGradingMode || 'in_paper'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultPaperGradingMode: (e.target.value === 'external_sheet' ? 'external_sheet' : 'in_paper') as PaperGradingMode,
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="in_paper">{isAr ? 'التصحيح في نفس الورقة (مع أسطر الإجابة والدرجات)' : 'In-Paper Grading'}</option>
                <option value="external_sheet">{isAr ? 'كراسة إجابة خارجية (ورقة أسئلة فقط)' : 'External Answer Sheet'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'اللون الأكاديمي للترويسة والجدول' : 'Header Accent Tone'}</span>
              <select
                value={prefs.defaultHeaderAccentTone || 'classic_ink'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultHeaderAccentTone: e.target.value as HeaderAccentTone }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="classic_ink">{isAr ? 'حبر أسود رسمي كلاسيكي' : 'Classic Academic Ink'}</option>
                <option value="navy_academic">{isAr ? 'كحلي جامعي داكن' : 'Navy University Tone'}</option>
                <option value="emerald_heritage">{isAr ? 'أخضر تراثي رصين' : 'Emerald Heritage Tone'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'نمط فواصل الأقسام' : 'Section Divider Style'}</span>
              <select
                value={prefs.defaultSectionDividerStyle || 'underline'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultSectionDividerStyle: e.target.value as SectionDividerStyle }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="underline">{isAr ? 'خط أكاديمي سفلي' : 'Classic Underline'}</option>
                <option value="band">{isAr ? 'شريط مظلّل كامل العرض' : 'Shaded Band'}</option>
                <option value="boxed">{isAr ? 'إطار مستطيل مستقل' : 'Boxed Header'}</option>
                <option value="minimal">{isAr ? 'فاصل مبسّط هادئ' : 'Minimal Clean'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'أسلوب ترقيم الأسئلة' : 'Default Question Numbering'}</span>
              <select
                value={prefs.defaultQuestionNumberStyle || 's_colon'}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, defaultQuestionNumberStyle: e.target.value as QuestionNumberStyle }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="s_colon">{isAr ? 'س1: / Q1.' : 'Q1. / س1:'}</option>
                <option value="q_dot">{isAr ? 'س (1): / Q1.' : 'Q1. / س (1):'}</option>
                <option value="paren">(1) (2) (3)</option>
                <option value="dot">1. 2. 3.</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'هوامش الورقة A4' : 'Default A4 Paper Margins'}</span>
              <select
                value={prefs.defaultPageMarginMm || 'normal'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultPageMarginMm: e.target.value as 'narrow' | 'normal' | 'wide',
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="narrow">{isAr ? 'ضيقة (7 مم - استيعاب أكبر)' : 'Narrow (7 mm)'}</option>
                <option value="normal">{isAr ? 'قياسية (10 مم - متوازنة)' : 'Standard (10 mm)'}</option>
                <option value="wide">{isAr ? 'واسعة (14 مم - رسمي فسيح)' : 'Wide (14 mm)'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'حجم الأشكال الهندسية بالورقة' : 'Geometry Figure Print Size'}</span>
              <select
                value={prefs.defaultGeometryPrintSize || 'medium'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultGeometryPrintSize: e.target.value as 'compact' | 'medium' | 'wide',
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="compact">{isAr ? 'مدمج (230 بكسل)' : 'Compact (230px)'}</option>
                <option value="medium">{isAr ? 'قياسي متوسط (300 بكسل)' : 'Medium (300px)'}</option>
                <option value="wide">{isAr ? 'عريض واضح (390 بكسل)' : 'Wide (390px)'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'حجم وعدد مربعات رقم الجلوس' : 'Seat Box Size & Count'}</span>
              <div className="flex gap-2">
                <select
                  value={prefs.defaultStudentBoxSize || 'large'}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      defaultStudentBoxSize: e.target.value === 'standard' ? 'standard' : 'large',
                    }))
                  }
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="large">{isAr ? 'كبير مريح (32px)' : 'Large (32px)'}</option>
                  <option value="standard">{isAr ? 'متوسط (28px)' : 'Standard (28px)'}</option>
                </select>
                <select
                  value={String(prefs.defaultStudentBoxCount ?? 6)}
                  onChange={(e) => setPrefs((p) => ({ ...p, defaultStudentBoxCount: Number(e.target.value) }))}
                  className="w-24 px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                >
                  {[4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={String(n)}>
                      {n} {isAr ? 'مربعات' : 'boxes'}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="space-y-1.5">
              <span className="font-semibold">{isAr ? 'موضع جدول تجميع الدرجات' : 'Examiner Marks Grid Placement'}</span>
              <select
                value={prefs.defaultMarksGridPlacement || 'top'}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    defaultMarksGridPlacement: e.target.value === 'bottom' ? 'bottom' : 'top',
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="top">{isAr ? 'أعلى الصفحة الأولى' : 'Top of Page 1'}</option>
                <option value="bottom">{isAr ? 'أسفل الورقة الأخيرة' : 'Bottom of Final Page'}</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowStudentBlock}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowStudentBlock: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار خانة بيانات الطالب تلقائياً' : 'Show Student Info Block by default'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowQrCode}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowQrCode: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار رمز QR لكل نموذج' : 'Include Version QR Code'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowWatermark}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowWatermark: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'تفعيل العلامة المائية' : 'Enable Watermark'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(prefs.defaultShowExaminerMarksGrid)}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowExaminerMarksGrid: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'جدول تجميع الدرجات' : 'Examiner Marks Grid'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(prefs.defaultShowQuestionMarkBox)}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowQuestionMarkBox: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'صندوق الدرجة [ / ] بجانب الأسئلة' : 'Question Score Box'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(prefs.defaultHideQuestionMarks)}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultHideQuestionMarks: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إخفاء درجات الأسئلة داخل الورقة' : 'Hide Question Marks'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-emerald-700 dark:text-emerald-300 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(prefs.defaultAntiCopyProtection)}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultAntiCopyProtection: e.target.checked }))}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>{isAr ? 'تفعيل حماية المحتوى من النسخ واللصق تلقائياً' : 'Enable Anti-Copy Protection'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-blue-700 dark:text-blue-300 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(prefs.defaultSealedExamMode)}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultSealedExamMode: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'الوضع السري المغلق للامتحانات + ختم بصمة المعلم' : 'Sealed Exam Mode + Trace Stamp'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowInstitutionName !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowInstitutionName: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار اسم المؤسسة في الترويسة' : 'Show Institution Name'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowExamTitle !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowExamTitle: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار عنوان الامتحان الرسمي' : 'Show Exam Title'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowConfidentialityLabel !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowConfidentialityLabel: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار سطر السرية / العنوان الفرعي' : 'Show Confidentiality Label'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowVersionBadge !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowVersionBadge: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار شارة النموذج (أ / ب)' : 'Show Form Badge'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.defaultShowBarcode !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowBarcode: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'تضمين باركود Code-128 للامتحان' : 'Include Exam Code-128 Barcode'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(prefs.defaultShowBloomLevel)}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowBloomLevel: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>{isAr ? 'إظهار مستوى القياس بجانب كل سؤال' : 'Show Cognitive Level Tag'}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={prefs.defaultShowFooterLastPageOnly !== false}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultShowFooterLastPageOnly: e.target.checked }))}
                className="w-4 h-4 accent-blue-700"
              />
              <span>
                {isAr
                  ? 'عرض التمنيات بالتوفيق والتوقيعات في الورقة الأخيرة فقط (ذكي)'
                  : 'Show Best Wishes & Signatures on Final Page Only (Smart)'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="space-y-1">
              <span>{isAr ? 'تذييل يمين' : 'Footer Right'}</span>
              <input
                type="text"
                value={prefs.defaultFooterRight}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultFooterRight: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="space-y-1">
              <span>{isAr ? 'تذييل وسط' : 'Footer Center'}</span>
              <input
                type="text"
                value={prefs.defaultFooterCenter}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultFooterCenter: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="space-y-1">
              <span>{isAr ? 'تذييل يسار' : 'Footer Left'}</span>
              <input
                type="text"
                value={prefs.defaultFooterLeft}
                onChange={(e) => setPrefs((p) => ({ ...p, defaultFooterLeft: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              {prefs.defaultLogoUrl && (
                <img
                  src={prefs.defaultLogoUrl}
                  alt="Default Logo"
                  className="h-11 w-11 object-contain rounded border border-slate-200 bg-white p-0.5"
                />
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                <ImagePlus className="w-4 h-4" />
                <span>{isAr ? 'رفع شعار المؤسسة الافتراضي' : 'Upload Default Logo'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoUpload} />
              </label>
            </div>
            {prefs.defaultLogoUrl && (
              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, defaultLogoUrl: '' }))}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                {isAr ? 'إزالة الشعار' : 'Remove Logo'}
              </button>
            )}
          </div>

          {/* Authoring & Uploaded Image Size Defaults (Synchronized with Question Editor & A4 Printing) */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                {isAr
                  ? 'إعدادات تأليف الأسئلة وأحجام الصور الافتراضية'
                  : 'Question Authoring & Uploaded Image Size Defaults'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'تنعكس هذه الإعدادات تلقائياً عند إضافة سؤال جديد ورفع الصور من جهازك داخل الأسئلة والاختيارات وطباعة الورقة A4 و Word.'
                  : 'Automatically applied when creating new questions, uploading device images, and printing A4 / Word papers.'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Default Stem Image Size */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'الحجم الافتراضي لصورة رأس السؤال:' : 'Default Question Stem Image Size:'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['large', 'medium', 'compact', 'tiny'] as QuestionImageSize[]).map((sz) => {
                    const spec = IMAGE_SIZE_SPECS[sz];
                    const selected = (prefs.defaultQuestionImageSize || 'medium') === sz;
                    const barW = sz === 'large' ? 'w-14' : sz === 'medium' ? 'w-10' : sz === 'compact' ? 'w-6' : 'w-3.5';
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, defaultQuestionImageSize: sz }))}
                        className={`p-2.5 rounded-xl border text-start transition-all space-y-1.5 ${
                          selected
                            ? 'border-blue-700 bg-blue-50/90 dark:bg-blue-950/40 ring-1 ring-blue-600/30'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {isAr ? spec.labelAr : spec.labelEn}
                          </span>
                          <span className={`h-2 rounded-sm ${barW} ${selected ? 'bg-blue-700' : 'bg-slate-400 dark:bg-slate-600'}`} />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                          {isAr ? spec.descAr : spec.descEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default MCQ Option Image Size */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {isAr ? 'الحجم الافتراضي لصورة كل اختيار (MCQ):' : 'Default MCQ Option Image Size:'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['large', 'medium', 'compact', 'tiny'] as QuestionImageSize[]).map((sz) => {
                    const spec = IMAGE_SIZE_SPECS[sz];
                    const selected = (prefs.defaultOptionImageSize || 'medium') === sz;
                    const barW = sz === 'large' ? 'w-12' : sz === 'medium' ? 'w-8' : sz === 'compact' ? 'w-5' : 'w-3';
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, defaultOptionImageSize: sz }))}
                        className={`p-2.5 rounded-xl border text-start transition-all space-y-1.5 ${
                          selected
                            ? 'border-blue-700 bg-blue-50/90 dark:bg-blue-950/40 ring-1 ring-blue-600/30'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {isAr ? spec.labelAr : spec.labelEn}
                          </span>
                          <span className={`h-2 rounded-sm ${barW} ${selected ? 'bg-blue-700' : 'bg-slate-400 dark:bg-slate-600'}`} />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                          {isAr ? spec.descAr : spec.descEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{isAr ? 'نوع السؤال الافتراضي عند الإضافة' : 'Default Question Type'}</span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={qTypeSearch}
                    onChange={(e) => setQTypeSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث في 45 نوعاً (مثال: تعليل، جدول)...' : 'Filter 45 question types...'}
                    className="w-full ps-8 pe-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                  {qTypeSearch && (
                    <button
                      type="button"
                      onClick={() => setQTypeSearch('')}
                      className="absolute top-1/2 -translate-y-1/2 end-2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <select
                  value={prefs.defaultQuestionType || 'mcq_single'}
                  onChange={(e) => setPrefs((p) => ({ ...p, defaultQuestionType: e.target.value as QuestionType }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {QUESTION_TYPES.filter((qt) => {
                    if (qt.value === (prefs.defaultQuestionType || 'mcq_single')) return true;
                    const q = qTypeSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      qt.labelAr.toLowerCase().includes(q) ||
                      qt.labelEn.toLowerCase().includes(q) ||
                      qt.value.toLowerCase().includes(q)
                    );
                  }).map((qt) => (
                    <option key={qt.value} value={qt.value}>
                      {getQuestionTypeLabel(qt.value, dialect)}
                    </option>
                  ))}
                </select>
              </div>

              <label className="space-y-1.5">
                <span className="font-semibold">{isAr ? 'مستوى الصعوبة الافتراضي' : 'Default Difficulty'}</span>
                <select
                  value={prefs.defaultDifficulty || 'medium'}
                  onChange={(e) => setPrefs((p) => ({ ...p, defaultDifficulty: e.target.value as DifficultyLevel }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((d) => (
                    <option key={d} value={d}>
                      {getDifficultyLabel(d, dialect)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold">{isAr ? 'المستوى المهاري الافتراضي' : 'Default Skill Level'}</span>
                <select
                  value={prefs.defaultBloomLevel || 'understand'}
                  onChange={(e) => setPrefs((p) => ({ ...p, defaultBloomLevel: e.target.value as BloomLevel }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {(Object.keys(BLOOM_LABELS) as BloomLevel[]).map((b) => (
                    <option key={b} value={b}>
                      {getBloomLabel(b, dialect)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Extended Authoring Automation & Rules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs pt-2">
              <label className="space-y-1.5">
                <span className="font-semibold">{isAr ? 'عدد اختيارات اختر الافتراضي' : 'Default MCQ Choice Count'}</span>
                <select
                  value={String(prefs.defaultMcqOptionCount || 4)}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, defaultMcqOptionCount: (Number(e.target.value) || 4) as 3 | 4 | 5 }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                >
                  <option value="3">{isAr ? '٣ اختيارات (أ، ب، ج)' : '3 Options (A, B, C)'}</option>
                  <option value="4">{isAr ? '٤ اختيارات (أ، ب، ج، د)' : '4 Options (A, B, C, D)'}</option>
                  <option value="5">{isAr ? '٥ اختيارات (أ، ب، ج، د، هـ)' : '5 Options (A–E)'}</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold">{isAr ? 'الدرجة الافتراضية لكل سؤال' : 'Default Marks per Question'}</span>
                <input
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={prefs.defaultMarksPerQuestion ?? 2}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      defaultMarksPerQuestion: Math.max(0.5, Number(e.target.value) || 2),
                    }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold">{isAr ? 'أسطر الإجابة الافتراضية للمقالي' : 'Default Essay Answer Lines'}</span>
                <select
                  value={String(prefs.defaultAnswerSpaceLines ?? 0)}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, defaultAnswerSpaceLines: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                >
                  <option value="0">{isAr ? 'بدون أسطر إضافية (تلقائي)' : 'None (Auto)'}</option>
                  <option value="2">{isAr ? 'سطران (٢)' : '2 Lines'}</option>
                  <option value="3">{isAr ? '٣ أسطر' : '3 Lines'}</option>
                  <option value="4">{isAr ? '٤ أسطر' : '4 Lines'}</option>
                  <option value="6">{isAr ? '٦ أسطر (موسّع)' : '6 Lines (Extended)'}</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-semibold">{isAr ? 'نظام الأرقام في نصوص الأسئلة' : 'Default Question Numerals'}</span>
                <select
                  value={prefs.defaultNumeralStyle || 'auto'}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      defaultNumeralStyle: e.target.value as 'arabic_indic' | 'western' | 'auto',
                    }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="auto">{isAr ? 'تلقائي حسب لغة الامتحان' : 'Auto by Exam Language'}</option>
                  <option value="arabic_indic">{isAr ? 'عربي (٠ ١ ٢ ٣ ...)' : 'Arabic-Indic (٠١٢٣)'}</option>
                  <option value="western">{isAr ? 'لاتيني (0 1 2 3 ...)' : 'Western (0123)'}</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-blue-700 dark:text-blue-300">
                <input
                  type="checkbox"
                  checked={prefs.autoSyncMcqModelAnswer !== false}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, autoSyncMcqModelAnswer: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-700"
                />
                <span>
                  {isAr
                    ? 'مزامنة نموذج الإجابة تلقائياً عند تحديد الإجابة الصحيحة في (اختر / صح وخطأ)'
                    : 'Auto-sync Model Answer when marking MCQ / True-False choice'}
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-emerald-700 dark:text-emerald-300">
                <input
                  type="checkbox"
                  checked={prefs.requireBankSelection !== false}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, requireBankSelection: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>
                  {isAr
                    ? 'إلزام ربط الأسئلة الجديدة خارج الامتحانات ببنك أسئلة محدد (موصى به للتنظيم)'
                    : 'Require selecting a Question Bank when authoring outside exams'}
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INSTALLED LIBRARIES MANAGEMENT & REMOVAL */}
      {activeTab === 'libraries' && (
        <div className="space-y-5">
          {installedLibrariesList.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center gap-3">
              <PackageOpen className="w-10 h-10 text-slate-400" />
              <div className="font-bold text-base text-slate-900 dark:text-white">
                {isAr ? 'لا توجد مكتبات تخصصية مثبتة حالياً' : 'No Add-on Libraries Installed'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                {isAr
                  ? 'يمكنك تثبيت المكتبات التخصصية مثل مكتبة الهندسة المستوية من صفحة «متجر الإضافات والمكتبات»، وعند تثبيتها ستظهر إعداداتها وإدارة حذفها هنا تلقائياً.'
                  : 'Install add-on libraries from the Add-on Marketplace to configure defaults or uninstall them cleanly from here.'}
              </p>
            </div>
          ) : (
            installedLibrariesList.map((lib) => {
              const isPlaneGeo = lib.slug === 'plane_geometry';
              const isPhysicsStudio = lib.slug === 'physics_circuits';
              const isChemStudio = lib.slug === 'chemistry_organic';
              const isAlgebraStudio = lib.slug === 'algebra_studio';
              const geoCfg: PlaneGeometryLibrarySettings =
                prefs.librarySettings?.plane_geometry || buildDefaultPlaneGeometrySettings(defaultAuthLang);
              const physCfg: PhysicsLibrarySettings =
                prefs.librarySettings?.physics_circuits || buildDefaultPhysicsLibrarySettings(defaultAuthLang);
              const chemCfg: ChemistryLibrarySettings =
                prefs.librarySettings?.chemistry_organic || buildDefaultChemistryLibrarySettings(defaultAuthLang);
              const algCfg: AlgebraLibrarySettings =
                prefs.librarySettings?.algebra_studio || buildDefaultAlgebraLibrarySettings(defaultAuthLang);
              const updateGeoCfg = (patch: Partial<PlaneGeometryLibrarySettings>) => {
                setPrefs((p) => ({
                  ...p,
                  librarySettings: {
                    ...(p.librarySettings || {}),
                    plane_geometry: {
                      ...(p.librarySettings?.plane_geometry || buildDefaultPlaneGeometrySettings(defaultAuthLang)),
                      ...patch,
                    },
                  },
                }));
              };
              const updatePhysCfg = (patch: Partial<PhysicsLibrarySettings>) => {
                setPrefs((p) => ({
                  ...p,
                  librarySettings: {
                    ...(p.librarySettings || {}),
                    physics_circuits: {
                      ...(p.librarySettings?.physics_circuits || buildDefaultPhysicsLibrarySettings(defaultAuthLang)),
                      ...patch,
                    },
                  },
                }));
              };
              const updateChemCfg = (patch: Partial<ChemistryLibrarySettings>) => {
                setPrefs((p) => ({
                  ...p,
                  librarySettings: {
                    ...(p.librarySettings || {}),
                    chemistry_organic: {
                      ...(p.librarySettings?.chemistry_organic || buildDefaultChemistryLibrarySettings(defaultAuthLang)),
                      ...patch,
                    },
                  },
                }));
              };
              const updateAlgCfg = (patch: Partial<AlgebraLibrarySettings>) => {
                setPrefs((p) => ({
                  ...p,
                  librarySettings: {
                    ...(p.librarySettings || {}),
                    algebra_studio: {
                      ...(p.librarySettings?.algebra_studio || buildDefaultAlgebraLibrarySettings(defaultAuthLang)),
                      ...patch,
                    },
                  },
                }));
              };

              return (
                <div
                  key={lib.id}
                  className="p-6 rounded-2xl surface-card space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-start gap-3">
                      <LibraryIconBadge lib={lib} size="md" />
                      <div>
                        <h2 className="text-base font-bold text-slate-950 dark:text-white">
                          {isAr ? lib.nameAr : lib.nameEn}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {isAr ? lib.targetAudienceAr : lib.targetAudienceEn} · v{lib.version}
                          {isPlaneGeo && (
                            <span className="ms-2 font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                              ({savedShapesCount} {isAr ? 'رسومات محفوظة' : 'saved drawings'})
                            </span>
                          )}
                          {isPhysicsStudio && (
                            <span className="ms-2 font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                              ({savedPhysicsCount} {isAr ? 'مخطط فيزيائي محفوظ' : 'saved schematics'})
                            </span>
                          )}
                          {isChemStudio && (
                            <span className="ms-2 font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              ({savedChemistryCount} {isAr ? 'بنية كيميائية محفوظة' : 'saved structures'})
                            </span>
                          )}
                          {isAlgebraStudio && (
                            <span className="ms-2 font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
                              ({savedAlgebraCount} {isAr ? 'رسم بياني محفوظ' : 'saved graphs'})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setUninstallConfirmLib(lib)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{isAr ? 'حذف وإزالة المكتبة نهائياً' : 'Delete & Uninstall Library'}</span>
                    </button>
                  </div>

                  {isPlaneGeo && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نظام الأرقام الافتراضي' : 'Default Numerals'}</span>
                          <select
                            value={geoCfg.defaultNumeralMode}
                            onChange={(e) =>
                              updateGeoCfg({
                                defaultNumeralMode: e.target.value === 'western' ? 'western' : 'arabic_indic',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="arabic_indic">{isAr ? 'أرقام عربية (٠ ١ ٢ ٣ ...)' : 'Arabic-Indic (٠ ١ ٢)'}</option>
                            <option value="western">{isAr ? 'أرقام لاتينية (0 1 2 3 ...)' : 'Western (0 1 2 3)'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'وحدة القياس الافتراضية' : 'Default Measurement Unit'}</span>
                          <select
                            value={geoCfg.defaultUnitLabel}
                            onChange={(e) => updateGeoCfg({ defaultUnitLabel: e.target.value })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="سم">{isAr ? 'سنتيمتر (سم)' : 'Centimeter (سم)'}</option>
                            <option value="م">{isAr ? 'متر (م)' : 'Meter (م)'}</option>
                            <option value="مم">{isAr ? 'مليمتر (مم)' : 'Millimeter (مم)'}</option>
                            <option value="cm">cm</option>
                            <option value="m">m</option>
                            <option value="unit">{isAr ? 'وحدة طول (unit)' : 'Unit'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'مقياس الرسم (بكسل / وحدة)' : 'Metric Scale (px / unit)'}</span>
                          <select
                            value={String(geoCfg.defaultScalePxPerUnit)}
                            onChange={(e) => updateGeoCfg({ defaultScalePxPerUnit: Number(e.target.value) })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          >
                            <option value="15">15 px / unit</option>
                            <option value="20">20 px / unit</option>
                            <option value="25">25 px / unit ({isAr ? 'قياسي' : 'Standard'})</option>
                            <option value="30">30 px / unit</option>
                            <option value="40">40 px / unit ({isAr ? 'مكبّر' : 'Large'})</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'طقم حروف الرؤوس الافتراضي' : 'Vertex Naming Set'}</span>
                          <select
                            value={geoCfg.defaultVertexLabelSet}
                            onChange={(e) =>
                              updateGeoCfg({
                                defaultVertexLabelSet: e.target.value as PlaneGeometryLibrarySettings['defaultVertexLabelSet'],
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="arabic_classic">{isAr ? 'أ، ب، جـ، د، هـ، و...' : 'Arabic Classic (أ ب جـ د)'}</option>
                            <option value="arabic_math">{isAr ? 'س، ص، ع، ل، م، ن...' : 'Arabic Math (س ص ع ل)'}</option>
                            <option value="latin_upper">A, B, C, D, E, F...</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نوع السؤال الهندسي الافتراضي' : 'Default Question Type'}</span>
                          <select
                            value={geoCfg.defaultQuestionType}
                            onChange={(e) => updateGeoCfg({ defaultQuestionType: e.target.value as QuestionType })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="proof_geometry">{isAr ? 'برهان هندسي رسمي' : 'Formal Geometry Proof'}</option>
                            <option value="mathematics">{isAr ? 'مسألة رياضية / هندسية' : 'Geometry Problem'}</option>
                            <option value="mcq_single">{isAr ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
                            <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ + Justification'}</option>
                            <option value="true_false">{isAr ? 'صح وخطأ' : 'True / False'}</option>
                            <option value="fill_blank">{isAr ? 'أكمل الفراغ' : 'Fill in the Blank'}</option>
                            <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Answer'}</option>
                            <option value="diagram_label">{isAr ? 'تحديد بيانات على الشكل' : 'Diagram Labeling'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'عرض الشكل عند الطباعة' : 'Diagram Print Width'}</span>
                          <select
                            value={geoCfg.defaultPrintWidth}
                            onChange={(e) =>
                              updateGeoCfg({ defaultPrintWidth: e.target.value as 'compact' | 'medium' | 'wide' })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="compact">{isAr ? 'مدمج' : 'Compact'}</option>
                            <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                            <option value="wide">{isAr ? 'عريض' : 'Wide'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'شكل نقاط الرؤوس على الرسم' : 'Vertex Dot Style'}</span>
                          <select
                            value={geoCfg.defaultVertexStyle || 'normal'}
                            onChange={(e) =>
                              updateGeoCfg({
                                defaultVertexStyle: e.target.value as 'normal' | 'subtle' | 'hidden',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="normal">{isAr ? 'قياسي واضح (نقطة دقيقة)' : 'Standard Crisp Dot'}</option>
                            <option value="subtle">{isAr ? 'نقطة صغيرة خفيفة' : 'Subtle Micro Dot'}</option>
                            <option value="hidden">{isAr ? 'إخفاء النقاط (الحروف فقط)' : 'Hidden Dots (Letters Only)'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'موضع الشكل الهندسي مع السؤال' : 'Default Diagram Placement'}</span>
                          <select
                            value={geoCfg.defaultGeometryPlacement || 'below'}
                            onChange={(e) =>
                              updateGeoCfg({
                                defaultGeometryPlacement: e.target.value as 'below' | 'side_end' | 'side_start',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="below">{isAr ? 'أسفل نص السؤال (افتراضي)' : 'Below Question Stem'}</option>
                            <option value="side_end">{isAr ? 'بجانب السؤال — نهاية السطر' : 'Side of Question — End Edge'}</option>
                            <option value="side_start">{isAr ? 'بجانب السؤال — بداية السطر' : 'Side of Question — Start Edge'}</option>
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{isAr ? 'لون الخط الافتراضي:' : 'Default Stroke:'}</span>
                          {['#0f172a', '#1d4ed8', '#047857', '#b91c1c', '#7c3aed'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateGeoCfg({ defaultStrokeColor: col })}
                              className={`w-6 h-6 rounded-full border-2 ${
                                geoCfg.defaultStrokeColor === col ? 'border-blue-600 scale-110' : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: col }}
                              aria-label={col}
                            />
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={geoCfg.defaultSnapToGrid}
                              onChange={(e) => updateGeoCfg({ defaultSnapToGrid: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'التقاط للشبكة تلقائياً' : 'Snap to Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={geoCfg.defaultShowGrid}
                              onChange={(e) => updateGeoCfg({ defaultShowGrid: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'إظهار الشبكة المليمترية' : 'Show Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={geoCfg.defaultShowAutoLengths}
                              onChange={(e) => updateGeoCfg({ defaultShowAutoLengths: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'قياسات الأطوال التلقائية' : 'Auto Segment Lengths'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={geoCfg.defaultShowAutoAngles}
                              onChange={(e) => updateGeoCfg({ defaultShowAutoAngles: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'قياسات الزوايا التلقائية' : 'Auto Angle Measures'}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {isPhysicsStudio && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نظام الأرقام الافتراضي' : 'Default Numerals'}</span>
                          <select
                            value={physCfg.defaultNumeralMode}
                            onChange={(e) =>
                              updatePhysCfg({
                                defaultNumeralMode: e.target.value === 'western' ? 'western' : 'arabic_indic',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="arabic_indic">{isAr ? 'أرقام عربية (٠ ١ ٢ ٣ ...)' : 'Arabic-Indic (٠ ١ ٢)'}</option>
                            <option value="western">{isAr ? 'أرقام لاتينية (0 1 2 3 ...)' : 'Western (0 1 2 3)'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'المعيار الكهربائي للرموز' : 'Schematic Symbol Standard'}</span>
                          <select
                            value={physCfg.defaultNotationStandard}
                            onChange={(e) =>
                              updatePhysCfg({ defaultNotationStandard: e.target.value === 'ieee' ? 'ieee' : 'iec' })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="iec">{isAr ? 'IEC الدولي (مقاومة مستطيلة)' : 'IEC Rectangular Standard'}</option>
                            <option value="ieee">{isAr ? 'IEEE الأمريكي (مقاومة متعرجة)' : 'IEEE Zigzag Standard'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'المجال الفيزيائي الافتراضي' : 'Default Physics Domain'}</span>
                          <select
                            value={physCfg.defaultDomain}
                            onChange={(e) => updatePhysCfg({ defaultDomain: e.target.value as PhysicsDomain })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="dc_circuits">{isAr ? 'دوائر التيار المستمر وقانون أوم' : 'DC Circuits & Ohm’s Law'}</option>
                            <option value="ac_kirchhoff_bridges">{isAr ? 'كيرشوف وويتستون والتيار المتردد' : 'Kirchhoff, Bridges & AC'}</option>
                            <option value="logic_gates">{isAr ? 'البوابات المنطقية الرقمية' : 'Digital Logic Gates'}</option>
                            <option value="optics_rays">{isAr ? 'البصريات والعدسات والمرايا' : 'Optics, Lenses & Mirrors'}</option>
                            <option value="mechanics_forces">{isAr ? 'الميكانيكا والقوى والمستوى المائل' : 'Mechanics & Free-Body Forces'}</option>
                            <option value="em_waves">{isAr ? 'المغناطيسية والموجات والكم' : 'EM & Waves'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نوع السؤال الفيزيائي الافتراضي' : 'Default Question Type'}</span>
                          <select
                            value={physCfg.defaultQuestionType}
                            onChange={(e) => updatePhysCfg({ defaultQuestionType: e.target.value as QuestionType })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="word_problem">{isAr ? 'مسألة فيزيائية متكاملة' : 'Physics Calculation Problem'}</option>
                            <option value="mathematics">{isAr ? 'مسألة حسابية / تطبيقية' : 'Applied Calculation'}</option>
                            <option value="equations">{isAr ? 'معادلات وقوانين فيزيائية' : 'Physics Equations'}</option>
                            <option value="mcq_single">{isAr ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
                            <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ + Justification'}</option>
                            <option value="true_false">{isAr ? 'صح وخطأ' : 'True / False'}</option>
                            <option value="fill_blank">{isAr ? 'أكمل الفراغ' : 'Fill in the Blank'}</option>
                            <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Answer'}</option>
                            <option value="diagram_label">{isAr ? 'تحديد بيانات على المخطط' : 'Diagram Labeling'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'عرض المخطط عند الطباعة A4' : 'A4 Print Width'}</span>
                          <select
                            value={physCfg.defaultPrintWidth}
                            onChange={(e) =>
                              updatePhysCfg({ defaultPrintWidth: e.target.value as 'compact' | 'medium' | 'wide' })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="compact">{isAr ? 'مدمج' : 'Compact'}</option>
                            <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                            <option value="wide">{isAr ? 'عريض' : 'Wide'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'موضع المخطط مع السؤال' : 'Default Placement'}</span>
                          <select
                            value={physCfg.defaultPhysicsPlacement}
                            onChange={(e) =>
                              updatePhysCfg({
                                defaultPhysicsPlacement: e.target.value as 'below' | 'side_end' | 'side_start',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="below">{isAr ? 'أسفل نص السؤال (افتراضي)' : 'Below Question Stem'}</option>
                            <option value="side_end">{isAr ? 'بجانب السؤال — نهاية السطر' : 'Side of Question — End Edge'}</option>
                            <option value="side_start">{isAr ? 'بجانب السؤال — بداية السطر' : 'Side of Question — Start Edge'}</option>
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{isAr ? 'لون الرسم الافتراضي:' : 'Default Stroke:'}</span>
                          {['#0f172a', '#1d4ed8', '#047857', '#b91c1c', '#7c3aed'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updatePhysCfg({ defaultStrokeColor: col })}
                              className={`w-6 h-6 rounded-full border-2 ${
                                physCfg.defaultStrokeColor === col ? 'border-blue-600 scale-110' : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: col }}
                              aria-label={col}
                            />
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={physCfg.defaultSnapToGrid}
                              onChange={(e) => updatePhysCfg({ defaultSnapToGrid: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'التقاط للشبكة تلقائياً' : 'Snap to Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={physCfg.defaultShowGrid}
                              onChange={(e) => updatePhysCfg({ defaultShowGrid: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'إظهار الشبكة الهندسية' : 'Show Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={physCfg.defaultShowValues}
                              onChange={(e) => updatePhysCfg({ defaultShowValues: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'إظهار القيم والوحدات' : 'Show Values & Units'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={physCfg.defaultShowCurrentArrows}
                              onChange={(e) => updatePhysCfg({ defaultShowCurrentArrows: e.target.checked })}
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{isAr ? 'أسهم التيار والقوى' : 'Current & Vector Arrows'}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {isChemStudio && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نظام الأرقام الافتراضي' : 'Default Numerals'}</span>
                          <select
                            value={chemCfg.defaultNumeralMode}
                            onChange={(e) =>
                              updateChemCfg({
                                defaultNumeralMode: e.target.value === 'western' ? 'western' : 'arabic_indic',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="western">{isAr ? 'أرقام كيميائية لاتينية (C₆H₆ - موصى به)' : 'Western Chemistry Subscripts (H2O / C6H6)'}</option>
                            <option value="arabic_indic">{isAr ? 'أرقام عربية (٠ ١ ٢ ٣ ...)' : 'Arabic-Indic Numerals'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'التخصص الكيميائي الافتراضي' : 'Default Chemistry Domain'}</span>
                          <select
                            value={chemCfg.defaultDomain}
                            onChange={(e) => updateChemCfg({ defaultDomain: e.target.value as ChemistryDomain })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="organic_structures">{isAr ? 'الكيمياء العضوية والهياكل الحلقية' : 'Organic Chemistry & Rings'}</option>
                            <option value="reaction_mechanisms">{isAr ? 'التفاعلات والمعادلات الموزونة' : 'Reactions & Mechanisms'}</option>
                            <option value="lab_apparatus">{isAr ? 'الأدوات المخبرية والمعايرة' : 'Lab Apparatus & Titration'}</option>
                            <option value="general_inorganic">{isAr ? 'الكيمياء العامة وغير العضوية' : 'General & Inorganic'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نوع السؤال الكيميائي الافتراضي' : 'Default Question Type'}</span>
                          <select
                            value={chemCfg.defaultQuestionType}
                            onChange={(e) => updateChemCfg({ defaultQuestionType: e.target.value as QuestionType })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="equations">{isAr ? 'معادلات وتفاعلات كيميائية' : 'Chemical Equations'}</option>
                            <option value="mcq_single">{isAr ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
                            <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ + Justification'}</option>
                            <option value="diagram_label">{isAr ? 'تحديد المجموعات والتسمية' : 'Structure Labeling'}</option>
                            <option value="word_problem">{isAr ? 'مسألة كيميائية وحساب مولي' : 'Stoichiometry Problem'}</option>
                            <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Answer'}</option>
                            <option value="fill_blank">{isAr ? 'أكمل المعادلة' : 'Complete Reaction'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'عرض البنية عند الطباعة A4' : 'A4 Print Width'}</span>
                          <select
                            value={chemCfg.defaultPrintWidth}
                            onChange={(e) =>
                              updateChemCfg({ defaultPrintWidth: e.target.value as 'compact' | 'medium' | 'wide' })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="compact">{isAr ? 'مدمج' : 'Compact'}</option>
                            <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                            <option value="wide">{isAr ? 'عريض' : 'Wide'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'موضع البنية مع السؤال' : 'Default Placement'}</span>
                          <select
                            value={chemCfg.defaultChemistryPlacement}
                            onChange={(e) =>
                              updateChemCfg({
                                defaultChemistryPlacement: e.target.value as 'below' | 'side_end' | 'side_start',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="below">{isAr ? 'أسفل نص السؤال (افتراضي)' : 'Below Question Stem'}</option>
                            <option value="side_end">{isAr ? 'بجانب السؤال — نهاية السطر' : 'Side of Question — End Edge'}</option>
                            <option value="side_start">{isAr ? 'بجانب السؤال — بداية السطر' : 'Side of Question — Start Edge'}</option>
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{isAr ? 'لون الروابط الافتراضي:' : 'Default Bond Color:'}</span>
                          {['#0f172a', '#047857', '#1d4ed8', '#b91c1c', '#7c3aed'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateChemCfg({ defaultStrokeColor: col })}
                              className={`w-6 h-6 rounded-full border-2 ${
                                chemCfg.defaultStrokeColor === col ? 'border-blue-600 scale-110' : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: col }}
                              aria-label={col}
                            />
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={chemCfg.defaultSnapToGrid}
                              onChange={(e) => updateChemCfg({ defaultSnapToGrid: e.target.checked })}
                              className="w-4 h-4 accent-emerald-700"
                            />
                            <span>{isAr ? 'التقاط للشبكة تلقائياً' : 'Snap to Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={chemCfg.defaultShowGrid}
                              onChange={(e) => updateChemCfg({ defaultShowGrid: e.target.checked })}
                              className="w-4 h-4 accent-emerald-700"
                            />
                            <span>{isAr ? 'إظهار الشبكة' : 'Show Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={chemCfg.defaultShowImplicitCarbons}
                              onChange={(e) => updateChemCfg({ defaultShowImplicitCarbons: e.target.checked })}
                              className="w-4 h-4 accent-emerald-700"
                            />
                            <span>{isAr ? 'إظهار ذرات الكربون C تلقائياً' : 'Show Carbon Symbols (C)'}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {isAlgebraStudio && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نظام الأرقام الافتراضي' : 'Default Numerals'}</span>
                          <select
                            value={algCfg.defaultNumeralMode}
                            onChange={(e) =>
                              updateAlgCfg({
                                defaultNumeralMode: e.target.value === 'western' ? 'western' : 'arabic_indic',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="arabic_indic">{isAr ? 'أرقام عربية (٠ ١ ٢ ٣ ...)' : 'Arabic-Indic (٠ ١ ٢)'}</option>
                            <option value="western">{isAr ? 'أرقام لاتينية (0 1 2 3 ...)' : 'Western (0 1 2 3)'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'رموز المحاور الافتراضية' : 'Axis Variable Labels'}</span>
                          <select
                            value={algCfg.defaultAxisLang}
                            onChange={(e) =>
                              updateAlgCfg({
                                defaultAxisLang: e.target.value === 'en' ? 'en' : 'ar',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="ar">{isAr ? 'محاور عربية (س ، ص)' : 'Arabic Axes (س , ص)'}</option>
                            <option value="en">{isAr ? 'محاور لاتينية (x , y)' : 'Latin Axes (x , y)'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'التخصص الجبري الافتراضي' : 'Default Algebra Domain'}</span>
                          <select
                            value={algCfg.defaultDomain}
                            onChange={(e) => updateAlgCfg({ defaultDomain: e.target.value as AlgebraDomain })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="foundations_arithmetic">{isAr ? 'أساسيات الجبر والميزان والخطوط (الابتدائي)' : 'Primary Foundations & Balance'}</option>
                            <option value="linear_equations_systems">{isAr ? 'المعادلات الخطية والميل والأنظمة' : 'Linear Equations & Systems'}</option>
                            <option value="inequalities_intervals">{isAr ? 'المتباينات والفترات والبرمجة الخطية' : 'Inequalities & Intervals'}</option>
                            <option value="polynomials_functions">{isAr ? 'كثيرات الحدود والدوال الجبرية' : 'Polynomials & Algebraic Functions'}</option>
                            <option value="complex_numbers_argand">{isAr ? 'الأعداد المركبة ومستوى أرجاند' : 'Complex Numbers & Argand Plane'}</option>
                            <option value="matrices_determinants">{isAr ? 'المصفوفات والمحددات والمعكوس' : 'Matrices & Determinants'}</option>
                            <option value="sequences_conics">{isAr ? 'المتتابعات والقطوع المخروطية' : 'Sequences & Conics'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'نوع السؤال الرياضي الافتراضي' : 'Default Question Type'}</span>
                          <select
                            value={algCfg.defaultQuestionType}
                            onChange={(e) => updateAlgCfg({ defaultQuestionType: e.target.value as QuestionType })}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="mathematics">{isAr ? 'مسألة رياضية / دالة / تفاضل' : 'Mathematics & Calculus'}</option>
                            <option value="mcq_single">{isAr ? 'اختيار من متعدد' : 'Multiple Choice'}</option>
                            <option value="mcq_justify">{isAr ? 'اختيار من متعدد مع التعليل' : 'MCQ + Justification'}</option>
                            <option value="equations">{isAr ? 'معادلات وأنظمة جبرية' : 'Equations & Systems'}</option>
                            <option value="graph_plot">{isAr ? 'رسم واستقراء منحنى' : 'Graph Reading / Plotting'}</option>
                            <option value="short_essay">{isAr ? 'مقالي قصير' : 'Short Answer'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'عرض الرسم في ورقة A4' : 'A4 Print Width'}</span>
                          <select
                            value={algCfg.defaultPrintWidth}
                            onChange={(e) =>
                              updateAlgCfg({ defaultPrintWidth: e.target.value as 'compact' | 'medium' | 'wide' })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="compact">{isAr ? 'مدمج' : 'Compact'}</option>
                            <option value="medium">{isAr ? 'متوسط' : 'Medium'}</option>
                            <option value="wide">{isAr ? 'عريض' : 'Wide'}</option>
                          </select>
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-semibold">{isAr ? 'موضع الرسم مع السؤال' : 'Default Placement'}</span>
                          <select
                            value={algCfg.defaultAlgebraPlacement}
                            onChange={(e) =>
                              updateAlgCfg({
                                defaultAlgebraPlacement: e.target.value as 'below' | 'side_end' | 'side_start',
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="below">{isAr ? 'أسفل نص السؤال (افتراضي)' : 'Below Question Stem'}</option>
                            <option value="side_end">{isAr ? 'بجانب السؤال — نهاية السطر' : 'Side of Question — End Edge'}</option>
                            <option value="side_start">{isAr ? 'بجانب السؤال — بداية السطر' : 'Side of Question — Start Edge'}</option>
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{isAr ? 'لون المنحنى الافتراضي:' : 'Default Curve Color:'}</span>
                          {['#1d4ed8', '#0f172a', '#b91c1c', '#047857', '#7c3aed'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateAlgCfg({ defaultStrokeColor: col })}
                              className={`w-6 h-6 rounded-full border-2 ${
                                algCfg.defaultStrokeColor === col ? 'border-blue-600 scale-110' : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: col }}
                              aria-label={col}
                            />
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={algCfg.defaultShowGrid}
                              onChange={(e) => updateAlgCfg({ defaultShowGrid: e.target.checked })}
                              className="w-4 h-4 accent-indigo-700"
                            />
                            <span>{isAr ? 'إظهار الشبكة البيانية' : 'Show Coordinate Grid'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={algCfg.defaultShowAxisNumbers}
                              onChange={(e) => updateAlgCfg({ defaultShowAxisNumbers: e.target.checked })}
                              className="w-4 h-4 accent-indigo-700"
                            />
                            <span>{isAr ? 'إظهار تدريج الأرقام' : 'Show Axis Numbers'}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: ACCOUNT PROFILE, PASSWORD & SECURITY ACTIVITY (Unified Hairline Architectural Ledger) */}
      {activeTab === 'account' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x rtl:lg:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
          <div className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {pickDialect(dialect, 'البيانات الشخصية والأكاديمية', 'بياناتك الشخصية والأكاديمية', 'Educator Profile')}
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {pickDialect(dialect, 'لغة ولهجة واجهة المنصة:', 'لغة ولهجة واجهة المنصة:', 'Interface Dialect:')}
              </span>
              <DialectSwitcher />
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {pickDialect(dialect, 'مقياس عرض الواجهة (لهذا الجهاز):', 'حجم عرض الواجهة (على الجهاز ده):', 'Display Scale (this device):')}
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                  {(
                    [
                      { key: 'compact', ar: 'مدمج 94%', eg: 'مدمج 94%', en: 'Compact 94%' },
                      { key: 'standard', ar: 'قياسي 100%', eg: 'قياسي 100%', en: 'Standard 100%' },
                      { key: 'comfortable', ar: 'مريح 106%', eg: 'مريح 106%', en: 'Comfort 106%' },
                    ] as const
                  ).map((opt) => {
                    const active = uiScale === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          applyUiScale(opt.key);
                          setUiScale(opt.key);
                        }}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                          active
                            ? 'bg-blue-700 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {pickDialect(dialect, opt.ar, opt.eg, opt.en)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {pickDialect(
                  dialect,
                  'لإعادة نسبة تكبير المتصفح نفسه إلى الحجم الطبيعي اضغط Ctrl + 0 (أو Cmd + 0 على ماك). تنبّهك المنصة تلقائياً إذا كان المتصفح مصغَّراً.',
                  'لو المتصفح نفسه مصغّر أو مكبّر اضغط Ctrl + 0 (أو Cmd + 0 على ماك) عشان يرجع 100% طبيعي. والمنصة هتنبهك لوحدها لو لقيته مصغّر.',
                  'Press Ctrl + 0 (or Cmd + 0 on Mac) anytime to reset browser zoom to 100%. The platform also alerts desktop users automatically if zoomed out.'
                )}
              </p>
            </div>
            <div className="text-xs text-slate-500">
              {pickDialect(dialect, 'الاسم الرباعي المعتمد:', 'الاسم الرباعي المعتمد:', 'Verified Name:')}{' '}
              <strong className="text-slate-900 dark:text-white">{user?.fullName}</strong>
            </div>
            <label className="block space-y-1 text-xs">
              <span>{pickDialect(dialect, 'المؤسسة / الجهة التعليمية', 'المدرسة / الجامعة / الجهة', 'Institution')}</span>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span>{pickDialect(dialect, 'التخصص / المادة', 'التخصص / المادة', 'Specialization')}</span>
              <input
                type="text"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span>{pickDialect(dialect, 'رقم الهاتف', 'رقم الموبايل', 'Phone')}</span>
              <input
                type="text"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? '...' : pickDialect(dialect, 'حفظ البيانات الأكاديمية', 'احفظ البيانات الأكاديمية', 'Save Academic Profile')}</span>
            </button>
          </div>

          <div className="lg:col-span-3 p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <h2>{pickDialect(dialect, 'أمان الحساب وتدوير الجلسات', 'أمان الحساب والجلسات', 'Account Security & Sessions')}</h2>
            </div>
            <label className="block space-y-1 text-xs">
              <span>{pickDialect(dialect, 'كلمة المرور الحالية', 'كلمة المرور الحالية', 'Current Password')}</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span>{pickDialect(dialect, 'كلمة المرور الجديدة (8+ أحرف)', 'كلمة المرور الجديدة (8+ حروف)', 'New Password (8+ chars)')}</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={changingPassword}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white disabled:opacity-60"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{changingPassword ? '...' : pickDialect(dialect, 'تحديث كلمة المرور', 'حدّث كلمة المرور', 'Update Password')}</span>
              </button>
              <button
                type="button"
                onClick={handleLogoutAllDevices}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'إنهاء الجلسات على جميع الأجهزة', 'اقفل الجلسات من كل الأجهزة', 'Sign Out All Devices')}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h2>{pickDialect(dialect, 'سجل الأمان وسرية الامتحانات', 'سجل الأمان والسرية', 'Security Activity Log')}</h2>
            </div>
            <p className="text-xs text-slate-500">
              {pickDialect(
                dialect,
                'جميع أسئلتك وملفات الهوية معزولة ومحمية لحسابك فقط. يظهر هنا أحدث عملياتك.',
                'كل أسئلتك وملفاتك معزولة ومحمية لحسابك بس. هنا بتظهر آخر العمليات.',
                'Your exams, questions, and ID files are strictly isolated to your account.'
              )}
            </p>

            {loadingLogs ? (
              <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-lg" />
            ) : activityLogs.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                {isAr ? 'لا توجد أنشطة مسجلة حتى الآن.' : 'No security events recorded yet.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pe-1">
                {activityLogs.slice(0, 15).map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <span className="inline-flex items-center gap-1">
                        <Lock className="w-3 h-3 text-blue-600" />
                        <span>{log.action}</span>
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {new Date(log.createdAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                      </span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-400 truncate">{log.details}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'guide' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-100 dark:border-blue-900/50 bg-gradient-to-l from-[#0A2558] via-[#0B4CE6] to-[#1268FB] p-5 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200 tabular-nums">
                <BookOpen className="w-4 h-4" />
                {pickDialect(
                  dialect,
                  'نسخة مدمجة داخل الإعدادات · 108 صفحة · 10 فصول ملونة',
                  'نسخة جوه إعداداتك · 108 صفحة · 10 فصول ملونة',
                  'Built-in Preferences Copy · 108 pages · 10 Color Chapters'
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black">
                {pickDialect(
                  dialect,
                  'الموسوعة المصوّرة لشرح المنصة من الصفر',
                  'كتاب شرح المنصة خطوة بخطوة بالصور',
                  'Complete Illustrated Platform Manual'
                )}
              </h2>
              <p className="text-xs text-sky-100/90 max-w-2xl">
                {pickDialect(
                  dialect,
                  'قلّب الصفحات إلكترونياً، استخدم الفواصل الملونة الجانبية، اضغط على أي صورة لتكبيرها بالكامل، أو افتح وضع ملء الشاشة دون مغادرة لوحة التحكم.',
                  'قلّب الصفحات براحتك، نط لأي فصل من الشرايط الملونة، اضغط على أي صورة عشان تكبّرها بالكامل، أو افتح ملء الشاشة من غير ما تخرج برّه لوحتك.',
                  'Flip pages electronically, jump via colored tabs, click any screenshot to zoom full-size, or expand fullscreen right inside your dashboard.'
                )}
              </p>
            </div>
          </div>
          <InteractiveManualBook
            variant="full"
            isAr={language !== 'en'}
            allowFullscreen
          />
        </div>
      )}

      {/* Uninstall Library Confirmation Modal */}
      {uninstallConfirmLib && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !uninstalling && setUninstallConfirmLib(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  {isAr ? 'تأكيد حذف وإزالة المكتبة' : 'Confirm Library Deletion'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed tabular-nums">
                  {(() => {
                    const count =
                      uninstallConfirmLib.slug === 'physics_circuits'
                        ? savedPhysicsCount
                        : uninstallConfirmLib.slug === 'chemistry_organic'
                        ? savedChemistryCount
                        : uninstallConfirmLib.slug === 'algebra_studio'
                        ? savedAlgebraCount
                        : savedShapesCount;
                    return isAr
                      ? `أنت على وشك حذف المكتبة «${uninstallConfirmLib.nameAr}». سيتم حذف المكتبة نهائياً بجميع الرسومات والمخططات المحفوظة بداخلها (${count} عنصر محفوظ) وإلغاء إعداداتها من حسابك.`
                      : `You are about to uninstall "${uninstallConfirmLib.nameEn}". This will permanently delete all diagrams saved inside it (${count} items) and clear its settings.`;
                  })()}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={uninstalling}
                onClick={() => setUninstallConfirmLib(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isAr ? 'إلغاء والتراجع' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={uninstalling}
                onClick={handleConfirmUninstallLibrary}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {uninstalling
                    ? '...'
                    : isAr
                    ? 'نعم، احذف المكتبة وكل رسوماتها'
                    : 'Delete Library & All Drawings'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full A4 Preset Preview Modal */}
      {previewPresetKey && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setPreviewPresetKey(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div>
                <div className="text-sm font-bold text-slate-950 dark:text-white">
                  {(() => {
                    const meta = ACADEMIC_PRESETS.find((x) => x.key === previewPresetKey);
                    return meta ? (isAr ? meta.titleAr : meta.titleEn) : previewPresetKey;
                  })()}
                </div>
                <div className="text-xs text-slate-500">
                  {isAr ? 'معاينة حية بمقاس A4 قبل الاعتماد' : 'Live A4 Paper Layout Preview'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSelectPreset(previewPresetKey);
                    setPreviewPresetKey(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'اعتماد هذا الفورم كافتراضي' : 'Apply as Default'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPresetKey(null)}
                  className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200/70 dark:bg-slate-950 w-full min-w-0">
              {(() => {
                const built = buildTemplateFromPreset(previewPresetKey, {
                  teacherName: user?.fullName || (isAr ? 'أ. أحمد محمد' : 'Prof. Alex Carter'),
                  institution: institution || prefs.defaultInstitutionName,
                  logoUrl: prefs.defaultLogoUrl,
                  subject: builtSampleSubject(previewPresetKey),
                  gradeLevel: builtSampleGrade(previewPresetKey),
                  durationMinutes: 90,
                  totalMarks: 40,
                });
                const isSampleEn = built.language === 'en';
                const sampleExam: ExamFolder = {
                  id: 'preview_exam',
                  teacherId: user?.id || 'preview',
                  title: built.template.examTitle,
                  subject: builtSampleSubject(previewPresetKey),
                  gradeLevel: builtSampleGrade(previewPresetKey),
                  durationMinutes: 90,
                  totalMarks: 40,
                  language: built.language,
                  description: '',
                  folderColor: '#1d4ed8',
                  sections: [
                    {
                      id: 'sec1',
                      title: isSampleEn ? 'Section I: Objective & Short Response' : 'أولاً: أسئلة الاختيار من متعدد والاستنتاج',
                      orderIndex: 0,
                    },
                  ],
                  template: built.template,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };
                const sampleQuestions: Question[] = isSampleEn
                  ? [
                      {
                        id: 'pq1',
                        teacherId: 'preview',
                        examId: 'preview_exam',
                        sectionId: 'sec1',
                        type: 'mcq_single',
                        marks: 5,
                        difficulty: 'medium',
                        bloomLevel: 'understand',
                        subject: 'Sample',
                        gradeLevel: 'Sample',
                        language: 'en',
                        tags: [],
                        stemHtml: '<p>Which fundamental theorem relates the square of the hypotenuse to the legs of a right-angled triangle?</p>',
                        options: [
                          { id: 'o1', textHtml: 'Pythagorean Theorem', isCorrect: true },
                          { id: 'o2', textHtml: 'Thales Intercept Theorem', isCorrect: false },
                          { id: 'o3', textHtml: 'Cavalieri Principle', isCorrect: false },
                          { id: 'o4', textHtml: 'Euler Polyhedral Formula', isCorrect: false },
                        ],
                        modelAnswerHtml: '<p>Pythagorean Theorem</p>',
                        orderIndex: 0,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      },
                      {
                        id: 'pq2',
                        teacherId: 'preview',
                        examId: 'preview_exam',
                        sectionId: 'sec1',
                        type: 'short_essay',
                        marks: 10,
                        difficulty: 'hard',
                        bloomLevel: 'apply',
                        subject: 'Sample',
                        gradeLevel: 'Sample',
                        language: 'en',
                        tags: [],
                        stemHtml: '<p>Explain briefly how geometric similarity helps verify congruence ratios in composite figures.</p>',
                        answerSpaceLines: 4,
                        modelAnswerHtml: '<p>Corresponding angles are congruent and sides are proportional.</p>',
                        orderIndex: 1,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      },
                    ]
                  : [
                      {
                        id: 'pq1',
                        teacherId: 'preview',
                        examId: 'preview_exam',
                        sectionId: 'sec1',
                        type: 'mcq_single',
                        marks: 5,
                        difficulty: 'medium',
                        bloomLevel: 'understand',
                        subject: 'عينة',
                        gradeLevel: 'عينة',
                        language: 'ar',
                        tags: [],
                        stemHtml: '<p>في المثلث القائم الزاوية، إذا كان طولا ضلعي القائمة ٦ سم، ٨ سم فإن طول الوتر يساوي ........ سم.</p>',
                        options: [
                          { id: 'o1', textHtml: '١٠', isCorrect: true },
                          { id: 'o2', textHtml: '١٢', isCorrect: false },
                          { id: 'o3', textHtml: '١٤', isCorrect: false },
                          { id: 'o4', textHtml: '٤٨', isCorrect: false },
                        ],
                        modelAnswerHtml: '<p>١٠ سم</p>',
                        orderIndex: 0,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      },
                      {
                        id: 'pq2',
                        teacherId: 'preview',
                        examId: 'preview_exam',
                        sectionId: 'sec1',
                        type: 'short_essay',
                        marks: 10,
                        difficulty: 'hard',
                        bloomLevel: 'apply',
                        subject: 'عينة',
                        gradeLevel: 'عينة',
                        language: 'ar',
                        tags: [],
                        stemHtml: '<p>أثبت بالبرهان الرياضي أن قياس الزاوية المحيطية يساوي نصف قياس الزاوية المركزية المشتركة معها في القوس.</p>',
                        answerSpaceLines: 4,
                        modelAnswerHtml: '<p>باستخدام المثلثات المتساوية الساقين والزاوية الخارجة.</p>',
                        orderIndex: 1,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      },
                    ];
                return <A4ExamRenderer exam={sampleExam} questions={sampleQuestions} scale={0.76} />;
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function builtSampleSubject(key: AcademicPresetKey): string {
  const meta = ACADEMIC_PRESETS.find((p) => p.key === key);
  return meta?.language === 'en' ? 'Sample Subject' : 'المادة الدراسية';
}

function builtSampleGrade(key: AcademicPresetKey): string {
  const meta = ACADEMIC_PRESETS.find((p) => p.key === key);
  return meta?.language === 'en' ? 'Grade / Level' : 'المرحلة / الصف';
}
