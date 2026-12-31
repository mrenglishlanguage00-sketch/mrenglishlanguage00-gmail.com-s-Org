import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  Boxes,
  CheckCircle2,
  Cloud,
  Copy,
  CreditCard,
  Database,
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  HardDrive,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wallet,
  Wrench,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { PlatformFooter } from '../components/PlatformFooter';
import { GlassIconTile } from '../components/ScrollReveal';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import { pickDialect } from '../i18n/translations';
import { ALGEBRA_PRESETS } from '../lib/algebraEngine';
import { CHEMISTRY_PRESETS } from '../lib/chemistryEngine';
import { GEOMETRY_PRESETS } from '../lib/geometryEngine';
import { PHYSICS_PRESETS } from '../lib/physicsEngine';
import { ACADEMIC_PRESETS } from '../lib/templatePresets';
import type {
  AcademicPresetKey,
  AccountStatus,
  AddonLibrary,
  AuditLog,
  BannedDeviceRecord,
  PaperGradingMode,
  Plan,
  PlatformSettings,
  Purchase,
  ThreatEventRecord,
  UserProfile,
} from '../types/exam';
import type { AppRoute } from './LandingPage';

type AdminView =
  | 'overview'
  | 'applications'
  | 'teachers'
  | 'libraries'
  | 'plans'
  | 'purchases'
  | 'database'
  | 'audit'
  | 'settings';

interface DatabaseHealthReport {
  dbFileBytes: number;
  uploadsCount: number;
  uploadsBytes: number;
  backups: Array<{ filename: string; sizeBytes: number; createdAt: string }>;
  supabaseConfigured: boolean;
  collections: {
    users: number;
    exams: number;
    questionBanks?: number;
    questions: number;
    versions: number;
    submissions: number;
    geometryShapes: number;
    physicsShapes?: number;
    chemistryShapes?: number;
    algebraShapes?: number;
    customTemplates: number;
    libraries: number;
    plans: number;
    purchases: number;
    auditLogs: number;
    bannedDevices?: number;
    threatEvents?: number;
  };
  integrity: {
    orphanedExamQuestions: number;
    orphanedBankQuestions?: number;
    orphanedVersions: number;
    orphanedSubmissions: number;
    usersMissingSessionVersion: number;
    untrackedUploadAssets: number;
  };
  omrSummary?: {
    pendingManualEssay: number;
    flaggedSubmissions: number;
  };
  cloudReadiness?: {
    sessionSecretSource: 'env' | 'local_file' | 'ephemeral';
    sessionSecretProdReady: boolean;
    mailerConfigured: boolean;
    mailerProvider: 'resend' | 'brevo' | 'none';
    supabaseConfigured: boolean;
    supabaseKeyFormat?: 'modern_secret' | 'legacy_service_role' | 'none';
    supabaseJwksUrl?: string;
    supabaseBucketsReady: boolean;
    turnstileConfigured: boolean;
    lastCloudSyncAt: string | null;
    lastCloudSyncError: string | null;
  };
}

interface SupabaseCloudVerification {
  ok: boolean;
  checkedAt: string;
  configured: boolean;
  keyFormat: 'modern_secret' | 'legacy_service_role' | 'none';
  jwksReachable: boolean;
  jwksAlgorithms: string[];
  buckets: Array<{ id: string; isPrivate: boolean; exists: boolean }>;
  tables: Array<{ table: string; accessible: boolean; count: number | null; error?: string }>;
  snapshotPresent: boolean;
  snapshotUpdatedAt: string | null;
  error?: string;
}

interface AdminStats {
  totalTeachers: number;
  pendingTeachers: number;
  approvedTeachers: number;
  bannedOrRejected: number;
  paidTeachers?: number;
  totalExams: number;
  totalLockedExams?: number;
  totalQuestions: number;
  totalVersions: number;
  totalSubmissions?: number;
  pendingEssaySubmissions?: number;
  flaggedOmrSubmissions?: number;
  totalGeometryShapes?: number;
  totalPhysicsShapes?: number;
  totalChemistryShapes?: number;
  totalAlgebraShapes?: number;
  totalRevenue: number;
}

export function AdminDashboard({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { user, setUser, authToken, setAuthToken, language, dialect, apiFetch, logout, notify } = useApp();
  const isAr = language === 'ar';

  const [view, setView] = useState<AdminView>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('examstore_admin_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('examstore_admin_sidebar_collapsed', desktopSidebarCollapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [desktopSidebarCollapsed]);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [teacherUsage, setTeacherUsage] = useState<
    Record<string, { examsCount: number; questionsCount: number; versionsCount: number }>
  >({});
  const [plans, setPlans] = useState<Plan[]>([]);
  const [libraries, setLibraries] = useState<AddonLibrary[]>([]);
  const [libraryInstallCounts, setLibraryInstallCounts] = useState<Record<string, number>>({});
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | 'all'>('all');
  const [paidOnlyFilter, setPaidOnlyFilter] = useState(false);
  const [actionNotes, setActionNotes] = useState<Record<string, string>>({});
  const [resetPasswords, setResetPasswords] = useState<Record<string, string>>({});
  const [teacherNotesDraft, setTeacherNotesDraft] = useState<Record<string, string>>({});
  const [grantOpenFor, setGrantOpenFor] = useState<string | null>(null);
  const [grantCredits, setGrantCredits] = useState<number>(5);
  const [grantAmount, setGrantAmount] = useState<number>(10);
  const [grantMethod, setGrantMethod] = useState<string>('تحويل محلي / إنستاباي');
  const [grantPlanId, setGrantPlanId] = useState<string>('');
  const [grantNote, setGrantNote] = useState<string>('');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategory, setAuditCategory] = useState<'all' | 'AUTH' | 'ADMIN' | 'TEACHER' | 'EXAM' | 'DB'>('all');
  const [purchaseSearch, setPurchaseSearch] = useState('');
  const [sealQrInput, setSealQrInput] = useState('');
  const [sealSeedInput, setSealSeedInput] = useState('');
  const [sealBusy, setSealBusy] = useState(false);
  const [sealResult, setSealResult] = useState<{
    valid: boolean;
    status: string;
    examId?: string;
    examTitle?: string;
    isLocked?: boolean;
    versionLabel?: string;
    seed?: number;
    questionCount?: number;
    totalMarks?: number;
    integrityDigest?: string;
    messageAr: string;
    messageEn: string;
  } | null>(null);

  // ID Verification Lightbox
  const [idPreviewUser, setIdPreviewUser] = useState<UserProfile | null>(null);
  const [idZoom, setIdZoom] = useState<1 | 1.5 | 2>(1);
  const [idRotation, setIdRotation] = useState<0 | 90 | 180 | 270>(0);

  // Database Console
  const [dbHealth, setDbHealth] = useState<DatabaseHealthReport | null>(null);
  const [cloudVerifyReport, setCloudVerifyReport] = useState<SupabaseCloudVerification | null>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbBusy, setDbBusy] = useState<string | null>(null);
  const [confirmRestoreTarget, setConfirmRestoreTarget] = useState<
    | { type: 'backup'; filename: string }
    | { type: 'upload'; snapshot: Record<string, unknown>; fileName: string }
    | { type: 'cloud_pull' }
    | null
  >(null);
  const restoreFileInputRef = useRef<HTMLInputElement>(null);
  const encryptedFileInputRef = useRef<HTMLInputElement>(null);

  // Bulk Teachers Selection & Security Governance
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [bulkActionBusy, setBulkActionBusy] = useState(false);
  const [bulkBanModalOpen, setBulkBanModalOpen] = useState(false);
  const [bulkBanReason, setBulkBanReason] = useState('');
  const [securitySummary, setSecuritySummary] = useState<{
    activeLocks: Array<{ email: string; ip: string; count: number; lockedUntil: string; remainingSec: number }>;
    failed24hCount: number;
    recentFailedLogins: AuditLog[];
    bannedDevices?: BannedDeviceRecord[];
    threatEvents?: ThreatEventRecord[];
    activeBanCount?: number;
    totalBlockedAttempts?: number;
  } | null>(null);
  const [banTargetInput, setBanTargetInput] = useState('');
  const [banReasonInput, setBanReasonInput] = useState('');
  const [banDurationHours, setBanDurationHours] = useState<number>(0);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [revokeAllModalOpen, setRevokeAllModalOpen] = useState(false);
  const [encryptedExportModalOpen, setEncryptedExportModalOpen] = useState(false);
  const [encryptedExportPassphrase, setEncryptedExportPassphrase] = useState('');
  const [encryptedRestoreTarget, setEncryptedRestoreTarget] = useState<{
    envelope: Record<string, unknown>;
    fileName: string;
  } | null>(null);
  const [encryptedRestorePassphrase, setEncryptedRestorePassphrase] = useState('');

  // Temporary Sandbox Teacher Accounts & Admin Self-Service Credentials
  const [sandboxCustomEmail, setSandboxCustomEmail] = useState('');
  const [sandboxCustomName, setSandboxCustomName] = useState('');
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxDeleteConfirmId, setSandboxDeleteConfirmId] = useState<string | null>(null);
  const [latestSandboxCreds, setLatestSandboxCreds] = useState<{ email: string; password: string } | null>(null);

  const [adminCredEmail, setAdminCredEmail] = useState(user?.email || '');
  const [adminCredName, setAdminCredName] = useState(user?.fullName || '');
  const [adminCurrentPwd, setAdminCurrentPwd] = useState('');
  const [adminNewPwd, setAdminNewPwd] = useState('');
  const [adminShowPwds, setAdminShowPwds] = useState(false);
  const [adminCredBusy, setAdminCredBusy] = useState(false);

  useEffect(() => {
    if (user?.email) setAdminCredEmail(user.email);
    if (user?.fullName) setAdminCredName(user.fullName);
  }, [user?.email, user?.fullName]);

  // New Plan & New Library forms
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [newPlanDraft, setNewPlanDraft] = useState({
    nameAr: '',
    nameEn: '',
    descriptionAr: '',
    descriptionEn: '',
    priceMonthly: 15,
    currency: 'USD',
    maxExams: 30,
    maxQuestionBanks: 25,
    maxQuestions: 1000,
    maxVersionsPerExam: 8,
    allowDocxExport: true,
    allowCustomWatermark: true,
    isActive: true,
  });

  const [newLibOpen, setNewLibOpen] = useState(false);
  const [newLibDraft, setNewLibDraft] = useState<{
    slug: string;
    nameAr: string;
    nameEn: string;
    taglineAr: string;
    taglineEn: string;
    usageGuideAr: string;
    usageGuideEn: string;
    category: 'math' | 'science' | 'languages' | 'publishing';
    targetAudienceAr: string;
    targetAudienceEn: string;
    iconName: string;
    isAvailable: boolean;
    isFree: boolean;
    priceMonthly: number;
    version: string;
  }>({
    slug: '',
    nameAr: '',
    nameEn: '',
    taglineAr: '',
    taglineEn: '',
    usageGuideAr: '',
    usageGuideEn: '',
    category: 'math',
    targetAudienceAr: 'معلمو المرحلة الإعدادية والثانوية',
    targetAudienceEn: 'Prep & Secondary Educators',
    iconName: 'Compass',
    isAvailable: false,
    isFree: true,
    priceMonthly: 0,
    version: '1.0.0',
  });

  const loadSecuritySummary = useCallback(async () => {
    try {
      const secRes = await apiFetch<{
        activeLocks: Array<{ email: string; ip: string; count: number; lockedUntil: string; remainingSec: number }>;
        failed24hCount: number;
        recentFailedLogins: AuditLog[];
        bannedDevices?: BannedDeviceRecord[];
        threatEvents?: ThreatEventRecord[];
        activeBanCount?: number;
        totalBlockedAttempts?: number;
      }>('/api/admin/security/summary');
      setSecuritySummary(secRes);
    } catch {
      // Ignore background refresh error
    }
  }, [apiFetch]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [res, secRes] = await Promise.all([
        apiFetch<{
          stats: AdminStats;
          teachers: UserProfile[];
          teacherUsage?: Record<string, { examsCount: number; questionsCount: number; versionsCount: number }>;
          libraries?: AddonLibrary[];
          libraryInstallCounts?: Record<string, number>;
          plans: Plan[];
          purchases: Purchase[];
          auditLogs: AuditLog[];
          settings: PlatformSettings;
        }>('/api/admin/overview'),
        apiFetch<{
          activeLocks: Array<{ email: string; ip: string; count: number; lockedUntil: string; remainingSec: number }>;
          failed24hCount: number;
          recentFailedLogins: AuditLog[];
          bannedDevices?: BannedDeviceRecord[];
          threatEvents?: ThreatEventRecord[];
          activeBanCount?: number;
          totalBlockedAttempts?: number;
        }>('/api/admin/security/summary').catch(() => null),
      ]);
      setStats(res.stats);
      setTeachers(res.teachers);
      setTeacherUsage(res.teacherUsage || {});
      setLibraries(res.libraries || []);
      setLibraryInstallCounts(res.libraryInstallCounts || {});
      const noteMap: Record<string, string> = {};
      res.teachers.forEach((t) => {
        noteMap[t.id] = t.adminNotes || '';
      });
      setTeacherNotesDraft(noteMap);
      setPlans(res.plans);
      setPurchases(res.purchases);
      setAuditLogs(res.auditLogs);
      setSettings(res.settings);
      if (secRes) setSecuritySummary(secRes);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin console', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleTeacherStatus = async (teacherId: string, status: AccountStatus) => {
    try {
      const reason = actionNotes[teacherId] || '';
      await apiFetch(`/api/admin/teachers/${teacherId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status, reason }),
      });
      notify(isAr ? 'تم تحديث حالة المعلم' : 'Teacher status updated', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleGrantPlan = async (teacherId: string, planId: string) => {
    try {
      await apiFetch(`/api/admin/teachers/${teacherId}/grant-plan`, {
        method: 'POST',
        body: JSON.stringify({ planId }),
      });
      notify(isAr ? 'تم تحديث باقة المعلم' : 'Plan granted', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Grant failed', 'error');
    }
  };

  const handleResetTeacherPassword = async (teacherId: string) => {
    const newPassword = resetPasswords[teacherId] || '';
    if (newPassword.length < 8) {
      notify(isAr ? 'كلمة المرور يجب أن لا تقل عن 8 أحرف' : 'Password min 8 chars', 'error');
      return;
    }
    try {
      await apiFetch(`/api/admin/teachers/${teacherId}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      setResetPasswords((p) => ({ ...p, [teacherId]: '' }));
      notify(isAr ? 'تم تعيين كلمة المرور الجديدة' : 'Password reset complete', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Reset failed', 'error');
    }
  };

  const handleUpdatePlan = async (plan: Plan) => {
    try {
      await apiFetch(`/api/admin/plans/${plan.id}`, {
        method: 'PUT',
        body: JSON.stringify(plan),
      });
      notify(isAr ? 'تم حفظ تعديلات الباقة' : 'Plan saved', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!settings) return;
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      notify(isAr ? 'تم حفظ إعدادات المنصة' : 'Platform settings saved', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleGrantCreditsSubmit = async (teacherId: string) => {
    try {
      await apiFetch(`/api/admin/teachers/${teacherId}/grant-credits`, {
        method: 'POST',
        body: JSON.stringify({
          credits: grantCredits,
          amount: grantAmount,
          paymentMethod: grantMethod,
          planId: grantPlanId || undefined,
          note: grantNote || undefined,
        }),
      });
      setGrantOpenFor(null);
      setGrantNote('');
      notify(isAr ? 'تم التفعيل وإصدار الفاتورة بنجاح' : 'Activation & invoice issued successfully', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Activation failed', 'error');
    }
  };

  const handleSaveTeacherNote = async (teacherId: string) => {
    try {
      await apiFetch(`/api/admin/teachers/${teacherId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ adminNotes: teacherNotesDraft[teacherId] || '' }),
      });
      notify(isAr ? 'تم حفظ الملاحظة الإدارية' : 'Admin note saved', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save note failed', 'error');
    }
  };

  const exportCsv = (filename: string, headers: string[], rows: Array<Array<string | number>>) => {
    const esc = (v: string | number) => {
      const s = String(v ?? '');
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const pendingTeachers = teachers.filter((t) => t.status === 'pending');
  const filteredTeachers = teachers.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (paidOnlyFilter && (t.planId === 'plan_free' || !t.planId) && (t.examCredits || 0) <= 0) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${t.fullName} ${t.email} ${t.phone} ${t.institution} ${t.specialization}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const loadDatabaseHealth = useCallback(async () => {
    setDbLoading(true);
    try {
      const [healthRes, secRes] = await Promise.all([
        apiFetch<{ health: DatabaseHealthReport }>('/api/admin/database/health'),
        apiFetch<{
          activeLocks: Array<{ email: string; ip: string; count: number; lockedUntil: string; remainingSec: number }>;
          failed24hCount: number;
          recentFailedLogins: AuditLog[];
          bannedDevices?: BannedDeviceRecord[];
          threatEvents?: ThreatEventRecord[];
          activeBanCount?: number;
          totalBlockedAttempts?: number;
        }>('/api/admin/security/summary').catch(() => null),
      ]);
      setDbHealth(healthRes.health);
      if (secRes) setSecuritySummary(secRes);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to inspect database health', 'error');
    } finally {
      setDbLoading(false);
    }
  }, [apiFetch, notify]);

  const handleManualBanDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTargetInput.trim()) return;
    setSecurityBusy(true);
    try {
      await apiFetch('/api/admin/security/ban-device', {
        method: 'POST',
        body: JSON.stringify({
          target: banTargetInput.trim(),
          reason: banReasonInput.trim() || undefined,
          durationHours: banDurationHours,
        }),
      });
      setBanTargetInput('');
      setBanReasonInput('');
      setBanDurationHours(0);
      notify(isAr ? 'تم تنفيذ الحظر على الجهاز بنجاح وإنهاء أي جلسات مرتبطة' : 'Device banned and linked sessions terminated', 'success');
      await Promise.all([loadSecuritySummary(), loadAdminData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ban device failed', 'error');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleUnbanDevice = async (banId: string) => {
    setSecurityBusy(true);
    try {
      await apiFetch(`/api/admin/security/unban-device/${encodeURIComponent(banId)}`, {
        method: 'POST',
      });
      notify(isAr ? 'تم رفع الحظر عن الجهاز' : 'Device unbanned', 'success');
      await Promise.all([loadSecuritySummary(), loadAdminData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unban failed', 'error');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleClearThreats = async () => {
    setSecurityBusy(true);
    try {
      await apiFetch('/api/admin/security/clear-threats', { method: 'POST' });
      notify(isAr ? 'تم تصفير سجل أحداث التهديد التاريخية' : 'Threat telemetry feed cleared', 'success');
      await Promise.all([loadSecuritySummary(), loadAdminData()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Clear threats failed', 'error');
    } finally {
      setSecurityBusy(false);
    }
  };

  useEffect(() => {
    if (view === 'database') {
      loadDatabaseHealth();
    } else if (view === 'audit') {
      loadSecuritySummary();
    }
  }, [view, loadDatabaseHealth, loadSecuritySummary]);

  const handleCreateBackup = async () => {
    setDbBusy('backup');
    try {
      const res = await apiFetch<{ backup: { filename: string; sizeBytes: number }; health: DatabaseHealthReport }>(
        '/api/admin/database/backup',
        { method: 'POST' }
      );
      setDbHealth(res.health);
      notify(
        isAr ? `تم إنشاء نسخة احتياطية: ${res.backup.filename}` : `Backup created: ${res.backup.filename}`,
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleRunIntegrityRepair = async () => {
    setDbBusy('repair');
    try {
      const res = await apiFetch<{
        report: {
          detachedQuestions: number;
          removedVersions: number;
          removedSubmissions: number;
          normalizedUsers: number;
          repairedOrderCount: number;
        };
        health: DatabaseHealthReport;
      }>('/api/admin/database/repair', { method: 'POST' });
      setDbHealth(res.health);
      const r = res.report;
      notify(
        isAr
          ? `تم فحص وإصلاح التكامل: ${r.detachedQuestions} أسئلة · ${r.removedVersions} نماذج · ${r.repairedOrderCount} ترتيب`
          : `Integrity repaired: ${r.detachedQuestions} questions · ${r.removedVersions} versions · ${r.repairedOrderCount} reordered`,
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Integrity repair failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleSyncSupabase = async () => {
    setDbBusy('sync');
    try {
      const res = await apiFetch<{
        syncResult: { ok: boolean; syncedAt: string; bucketsEnsured: boolean; warning?: string; error?: string };
        health: DatabaseHealthReport;
      }>('/api/admin/database/sync-supabase', { method: 'POST' });
      setDbHealth(res.health);
      notify(
        res.syncResult.ok
          ? res.syncResult.warning
            ? isAr
              ? `تمت مزامنة اللقطة الأساسية مع تنبيه: ${res.syncResult.warning}`
              : `Snapshot synced with warning: ${res.syncResult.warning}`
            : isAr
            ? 'تمت مزامنة الجداول والحاويات وسجلات الأمان مع Supabase بنجاح'
            : 'Synced database, security shield & private storage buckets to Supabase'
          : res.syncResult.error || (isAr ? 'تعذرت مزامنة السحابة' : 'Cloud sync failed'),
        res.syncResult.ok ? 'success' : 'error'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Supabase sync failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleVerifySupabase = async () => {
    setDbBusy('verify_cloud');
    try {
      const res = await apiFetch<{
        report: SupabaseCloudVerification;
        health: DatabaseHealthReport;
      }>('/api/admin/database/verify-supabase', { method: 'POST' });
      setCloudVerifyReport(res.report);
      setDbHealth(res.health);
      notify(
        res.report.ok
          ? isAr
            ? `الاتصال الحي سليم: ${res.report.tables.filter((t) => t.accessible).length} جدولاً + JWKS (${res.report.jwksAlgorithms.join(', ') || 'OK'})`
            : `Live cloud check passed (${res.report.tables.filter((t) => t.accessible).length} tables verified)`
          : res.report.error || (isAr ? 'توجد ملاحظات في فحص السحابة' : 'Cloud verification found issues'),
        res.report.ok ? 'success' : 'info'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cloud verification failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleDownloadDbFile = async (endpointPath: string, fallbackFilename: string) => {
    setDbBusy('export');
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      const res = await fetch(endpointPath, { headers, credentials: 'include' });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify(isAr ? 'تم تنزيل ملف قاعدة البيانات' : 'Database file downloaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Download failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleUploadSnapshotFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.users) && !Array.isArray(parsed.exams))) {
        notify(isAr ? 'صيغة ملف النسخة الاحتياطية غير صالحة' : 'Invalid snapshot JSON structure', 'error');
        return;
      }
      setConfirmRestoreTarget({ type: 'upload', snapshot: parsed, fileName: file.name });
    } catch {
      notify(isAr ? 'تعذر قراءة ملف JSON المرفق' : 'Failed to parse JSON file', 'error');
    }
  };

  const handleConfirmRestore = async () => {
    if (!confirmRestoreTarget) return;
    setDbBusy('restore');
    try {
      const endpoint =
        confirmRestoreTarget.type === 'cloud_pull'
          ? '/api/admin/database/pull-supabase'
          : confirmRestoreTarget.type === 'backup'
          ? `/api/admin/database/backups/${encodeURIComponent(confirmRestoreTarget.filename)}/restore`
          : '/api/admin/database/restore';
      const body =
        confirmRestoreTarget.type === 'upload'
          ? JSON.stringify({ snapshot: confirmRestoreTarget.snapshot })
          : undefined;
      const res = await apiFetch<{
        result: {
          restoredUsers: number;
          restoredExams: number;
          restoredQuestions: number;
          safetyBackupFilename: string;
        };
        health: DatabaseHealthReport;
      }>(endpoint, { method: 'POST', body });
      setDbHealth(res.health);
      setConfirmRestoreTarget(null);
      notify(
        isAr
          ? `تمت الاستعادة (${res.result.restoredExams} مجلد، ${res.result.restoredQuestions} سؤال) وحفظ نسخة أمان ${res.result.safetyBackupFilename}`
          : `Restored ${res.result.restoredExams} exams & ${res.result.restoredQuestions} questions (safety: ${res.result.safetyBackupFilename})`,
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Restore failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleRevokeSessions = async (teacherId: string) => {
    try {
      await apiFetch(`/api/admin/teachers/${teacherId}/revoke-sessions`, { method: 'POST' });
      notify(isAr ? 'تم إنهاء كافة جلسات المعلم وإجباره على إعادة الدخول' : 'All teacher sessions revoked', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Session revocation failed', 'error');
    }
  };

  const handleBulkTeacherStatus = async (status: 'approved' | 'banned', reason?: string) => {
    if (selectedTeacherIds.length === 0) return;
    setBulkActionBusy(true);
    try {
      const res = await apiFetch<{ updatedCount: number }>('/api/admin/teachers/bulk-status', {
        method: 'POST',
        body: JSON.stringify({ teacherIds: selectedTeacherIds, status, reason }),
      });
      setSelectedTeacherIds([]);
      setBulkBanModalOpen(false);
      setBulkBanReason('');
      notify(
        isAr
          ? `تم تحديث حالة ${res.updatedCount} حساب معلم بنجاح`
          : `Updated ${res.updatedCount} teacher account(s)`,
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk action failed', 'error');
    } finally {
      setBulkActionBusy(false);
    }
  };

  const handleRevokeAllNonAdminSessions = async () => {
    setDbBusy('revoke_all');
    try {
      const res = await apiFetch<{ revokedCount: number }>('/api/admin/security/revoke-all-sessions', {
        method: 'POST',
      });
      setRevokeAllModalOpen(false);
      notify(
        isAr
          ? `تم إنهاء جلسات ${res.revokedCount} حساب بنجاح (مع إبقاء جلستك الإدارية نشطة)`
          : `Revoked active sessions for ${res.revokedCount} account(s)`,
        'success'
      );
      loadDatabaseHealth();
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Emergency logout failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleExportEncryptedBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (encryptedExportPassphrase.length < 8) {
      notify(isAr ? 'كلمة مرور التشفير يجب أن تكون 8 أحرف على الأقل' : 'Passphrase min 8 chars', 'error');
      return;
    }
    setDbBusy('export_enc');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      const res = await fetch('/api/admin/database/export-encrypted', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ passphrase: encryptedExportPassphrase }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Encrypted export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `examstore_encrypted_${new Date().toISOString().slice(0, 10)}.enc.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setEncryptedExportModalOpen(false);
      setEncryptedExportPassphrase('');
      notify(isAr ? 'تم تنزيل النسخة المشفّرة AES-256 بنجاح' : 'Encrypted backup downloaded', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Encrypted export failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleUploadEncryptedFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (parsed?.format !== 'examstore_encrypted_backup_v1' || !parsed?.ciphertext) {
        notify(isAr ? 'الملف المرفوع ليس نسخة مشفرة صالحة (.enc.json)' : 'Invalid encrypted backup format', 'error');
        return;
      }
      setEncryptedRestorePassphrase('');
      setEncryptedRestoreTarget({ envelope: parsed, fileName: file.name });
    } catch {
      notify(isAr ? 'تعذر قراءة الملف المشفّر' : 'Failed to parse encrypted file', 'error');
    }
  };

  const handleConfirmRestoreEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!encryptedRestoreTarget) return;
    if (encryptedRestorePassphrase.length < 8) {
      notify(isAr ? 'أدخل كلمة مرور فك التشفير (8 أحرف على الأقل)' : 'Passphrase min 8 chars', 'error');
      return;
    }
    setDbBusy('restore_enc');
    try {
      const res = await apiFetch<{
        result: {
          restoredUsers: number;
          restoredExams: number;
          restoredQuestions: number;
          safetyBackupFilename: string;
        };
        health: DatabaseHealthReport;
      }>('/api/admin/database/restore-encrypted', {
        method: 'POST',
        body: JSON.stringify({
          envelope: encryptedRestoreTarget.envelope,
          passphrase: encryptedRestorePassphrase,
        }),
      });
      setDbHealth(res.health);
      setEncryptedRestoreTarget(null);
      setEncryptedRestorePassphrase('');
      notify(
        isAr
          ? `تم فك التشفير واستعادة ${res.result.restoredExams} مجلد و${res.result.restoredQuestions} سؤال`
          : `Decrypted & restored ${res.result.restoredExams} exams & ${res.result.restoredQuestions} questions`,
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Encrypted restore failed', 'error');
    } finally {
      setDbBusy(null);
    }
  };

  const handleToggleTeacherLibrary = async (teacherId: string, slug: string, action: 'grant' | 'revoke') => {
    try {
      await apiFetch(`/api/admin/teachers/${teacherId}/libraries`, {
        method: 'POST',
        body: JSON.stringify({ slug, action }),
      });
      notify(
        action === 'grant'
          ? isAr
            ? 'تم منح صلاحية المكتبة للمعلم'
            : 'Library access granted'
          : isAr
            ? 'تم سحب صلاحية المكتبة'
            : 'Library access revoked',
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Library toggle failed', 'error');
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanDraft.nameAr.trim() || !newPlanDraft.nameEn.trim()) {
      notify(isAr ? 'اسم الباقة بالعربية والإنجليزية مطلوب' : 'Arabic and English plan names required', 'error');
      return;
    }
    try {
      await apiFetch('/api/admin/plans', {
        method: 'POST',
        body: JSON.stringify(newPlanDraft),
      });
      setNewPlanOpen(false);
      setNewPlanDraft({
        nameAr: '',
        nameEn: '',
        descriptionAr: '',
        descriptionEn: '',
        priceMonthly: 15,
        currency: 'USD',
        maxExams: 30,
        maxQuestionBanks: 25,
        maxQuestions: 1000,
        maxVersionsPerExam: 8,
        allowDocxExport: true,
        allowCustomWatermark: true,
        isActive: true,
      });
      notify(isAr ? 'تم إنشاء الباقة الجديدة بنجاح' : 'Plan created', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Create plan failed', 'error');
    }
  };

  const handleUpdatePurchaseStatus = async (purchaseId: string, status: 'paid' | 'pending' | 'refunded') => {
    try {
      await apiFetch(`/api/admin/purchases/${purchaseId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      notify(isAr ? 'تم تحديث حالة الفاتورة' : 'Invoice status updated', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update invoice failed', 'error');
    }
  };

  const handleCreateLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLibDraft.slug.trim() || !newLibDraft.nameAr.trim() || !newLibDraft.nameEn.trim()) {
      notify(isAr ? 'المعرّف والاسم العربي والإنجليزي مطلوبون' : 'Slug, Arabic name, and English name required', 'error');
      return;
    }
    try {
      await apiFetch('/api/admin/libraries', {
        method: 'POST',
        body: JSON.stringify(newLibDraft),
      });
      setNewLibOpen(false);
      setNewLibDraft({
        slug: '',
        nameAr: '',
        nameEn: '',
        taglineAr: '',
        taglineEn: '',
        usageGuideAr: '',
        usageGuideEn: '',
        category: 'math',
        targetAudienceAr: 'معلمو المرحلة الإعدادية والثانوية',
        targetAudienceEn: 'Prep & Secondary Educators',
        iconName: 'Compass',
        isAvailable: false,
        isFree: true,
        priceMonthly: 0,
        version: '1.0.0',
      });
      notify(isAr ? 'تمت إضافة المكتبة إلى المتجر' : 'Library added to catalog', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Create library failed', 'error');
    }
  };

  const handleUpdateLibrary = async (lib: AddonLibrary) => {
    try {
      await apiFetch(`/api/admin/libraries/${lib.id}`, {
        method: 'PUT',
        body: JSON.stringify(lib),
      });
      notify(isAr ? 'تم تحديث إعدادات المكتبة بنجاح' : 'Library settings updated', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const sandboxTeachers = teachers.filter((t) => Boolean(t.preferences?.isSandbox));

  const handleCreateSandbox = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedEmail = sandboxCustomEmail.trim().toLowerCase();
    if (trimmedEmail && trimmedEmail.endsWith('.com')) {
      notify(
        isAr
          ? 'حساب التجربة المؤقت لا يُسمح أن ينتهي بـ .com — استخدم .academy أو .org أو .net'
          : 'Sandbox email cannot end with .com',
        'error'
      );
      return;
    }
    setSandboxBusy(true);
    try {
      const res = await apiFetch<{ teacher: UserProfile; credentials: { email: string; password: string } }>(
        '/api/admin/sandbox/create',
        {
          method: 'POST',
          body: JSON.stringify({
            email: trimmedEmail || undefined,
            fullName: sandboxCustomName.trim() || undefined,
          }),
        }
      );
      setLatestSandboxCreds(res.credentials);
      setSandboxCustomEmail('');
      setSandboxCustomName('');
      notify(isAr ? 'تم إنشاء حساب التجربة المؤقت بنجاح' : 'Temporary sandbox account created', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create sandbox account', 'error');
    } finally {
      setSandboxBusy(false);
    }
  };

  const handleToggleSandbox = async (sandboxId: string, action: 'close' | 'open') => {
    setSandboxBusy(true);
    try {
      await apiFetch(`/api/admin/sandbox/${encodeURIComponent(sandboxId)}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      notify(
        action === 'close'
          ? isAr ? 'تم إغلاق الحساب المؤقت وإنهاء جلساته فوراً' : 'Sandbox account closed & sessions revoked'
          : isAr ? 'تمت إعادة فتح الحساب المؤقت' : 'Sandbox account reopened',
        'success'
      );
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sandbox toggle failed', 'error');
    } finally {
      setSandboxBusy(false);
    }
  };

  const handleDeleteSandbox = async (sandboxId: string) => {
    setSandboxBusy(true);
    try {
      await apiFetch(`/api/admin/sandbox/${encodeURIComponent(sandboxId)}`, {
        method: 'DELETE',
      });
      setSandboxDeleteConfirmId(null);
      notify(isAr ? 'تم حذف حساب التجربة المؤقت نهائياً' : 'Sandbox account permanently deleted', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete sandbox failed', 'error');
    } finally {
      setSandboxBusy(false);
    }
  };

  const handleGenerateStrongAdminPassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%^&*-_=+?';
    const all = upper + lower + digits + symbols;
    const pick = (pool: string) => {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return pool[buf[0] % pool.length];
    };
    const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
    while (chars.length < 20) chars.push(pick(all));
    for (let i = chars.length - 1; i > 0; i--) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      const j = buf[0] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    setAdminNewPwd(chars.join(''));
    setAdminShowPwds(true);
    notify(isAr ? 'تم توليد كلمة مرور إدارية فائقة القوة (20 خانة)' : 'Generated 20-char admin password', 'info');
  };

  const handleAdminCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = adminCredEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.endsWith('.com')) {
      notify(
        isAr
          ? 'بريد الإدارة يجب أن يكون صالحاً ولا ينتهي بـ .com (مثل .academy أو .org أو .net)'
          : 'Admin email must be valid and cannot end in .com',
        'error'
      );
      return;
    }
    if (!adminCurrentPwd) {
      notify(isAr ? 'يرجى إدخال كلمة المرور الحالية للتحقق' : 'Current password is required', 'error');
      return;
    }
    if (
      adminNewPwd &&
      (adminNewPwd.length < 12 ||
        !/[A-Z]/.test(adminNewPwd) ||
        !/[a-z]/.test(adminNewPwd) ||
        !/[0-9]/.test(adminNewPwd) ||
        !/[^A-Za-z0-9]/.test(adminNewPwd))
    ) {
      notify(
        isAr
          ? 'كلمة المرور الجديدة يجب أن تكون 12 حرفاً على الأقل وتجمع أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة'
          : 'New password must be 12+ chars with upper, lower, digit, and symbol',
        'error'
      );
      return;
    }
    setAdminCredBusy(true);
    try {
      const res = await apiFetch<{ ok: boolean; user?: UserProfile; token?: string }>('/api/admin/account/update', {
        method: 'POST',
        body: JSON.stringify({
          email: cleanEmail,
          fullName: adminCredName.trim(),
          currentPassword: adminCurrentPwd,
          newPassword: adminNewPwd || undefined,
        }),
      });
      if (res.token) setAuthToken(res.token);
      if (res.user) setUser(res.user);
      setAdminCurrentPwd('');
      setAdminNewPwd('');
      notify(isAr ? 'تم تحديث بيانات حساب الإدارة وكلمة المرور بنجاح' : 'Administrator credentials updated', 'success');
      loadAdminData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update admin account', 'error');
    } finally {
      setAdminCredBusy(false);
    }
  };

  const navItems: Array<{ id: AdminView; labelAr: string; labelEg: string; labelEn: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', labelAr: 'الإحصاءات العامة', labelEg: 'ملخص المنصة', labelEn: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'applications', labelAr: 'طلبات التسجيل', labelEg: 'طلبات المعلمين', labelEn: 'Applications', icon: <UserCheck className="w-4 h-4" />, badge: pendingTeachers.length },
    { id: 'teachers', labelAr: 'إدارة المعلمين', labelEg: 'حسابات المعلمين', labelEn: 'Educators', icon: <Users className="w-4 h-4" /> },
    { id: 'libraries', labelAr: 'متجر المكتبات والإضافات', labelEg: 'متجر المكتبات', labelEn: 'Add-on Libraries', icon: <Boxes className="w-4 h-4" /> },
    { id: 'plans', labelAr: 'الخطط والأسعار', labelEg: 'الباقات والأسعار', labelEn: 'Plans', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'purchases', labelAr: 'المشتريات والفواتير', labelEg: 'المدفوعات والفواتير', labelEn: 'Purchases', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'database', labelAr: 'قواعد البيانات والنسخ', labelEg: 'قاعدة البيانات والنسخ', labelEn: 'Database & Backups', icon: <Database className="w-4 h-4" /> },
    {
      id: 'audit',
      labelAr: 'درع الحماية والتدقيق',
      labelEg: 'الأمان وسجل التدقيق',
      labelEn: 'Security Shield & Audit',
      icon: <ShieldAlert className="w-4 h-4" />,
      badge: securitySummary?.activeBanCount || 0,
    },
    { id: 'settings', labelAr: 'إعدادات المنصة', labelEg: 'إعدادات المنصة', labelEn: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const CollapseRailIcon = isAr ? PanelRightClose : PanelLeftClose;
  const ExpandRailIcon = isAr ? PanelRightOpen : PanelLeftOpen;

  return (
    <div className="min-h-screen bg-[#F5F9FF] dark:bg-[#060C18] text-slate-900 dark:text-slate-100 flex">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#0A2558]/40 backdrop-blur-2xs lg:hidden"
        />
      )}

      {desktopSidebarCollapsed && (
        <button
          type="button"
          onClick={() => setDesktopSidebarCollapsed(false)}
          title={isAr ? 'فرد قائمة الإدارة' : 'Expand Admin Sidebar'}
          className="hidden lg:flex fixed top-20 start-0 z-30 items-center gap-1.5 px-2.5 py-2.5 rounded-e-xl bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-xl text-[#0A2558] dark:text-white border border-s-0 border-blue-100/90 dark:border-blue-900/50 shadow-[0_10px_28px_-10px_rgba(11,76,230,0.3)] hover:border-[#0B4CE6] hover:text-[#0B4CE6] dark:hover:text-sky-300 transition-colors"
        >
          <ExpandRailIcon className="w-4 h-4 text-[#0B4CE6] dark:text-sky-400" />
          <span className="text-xs font-bold">{isAr ? 'القائمة' : 'Menu'}</span>
        </button>
      )}

      {/* Unified Sky-Blue / Cobalt Glassmorphic Admin Navigation Rail */}
      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 start-0 z-40 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-xl text-[#0A2558] dark:text-slate-100 border-e border-blue-100/90 dark:border-blue-900/40 shadow-[8px_0_32px_-20px_rgba(11,76,230,0.12)] flex flex-col justify-between transition-all duration-200 shrink-0 ${
          sidebarOpen ? 'translate-x-0 w-72' : 'max-lg:-translate-x-full rtl:max-lg:translate-x-full w-72'
        } ${
          desktopSidebarCollapsed
            ? 'lg:w-0 lg:min-w-0 lg:overflow-hidden lg:border-0 lg:opacity-0 lg:pointer-events-none'
            : 'lg:w-72 lg:opacity-100'
        }`}
      >
        <div className="min-w-72 flex-1 overflow-y-auto">
          <div className="px-4 py-4 border-b border-blue-100/80 dark:border-blue-900/40 flex items-center justify-between gap-2">
            <button type="button" onClick={() => onNavigate('landing')} className="flex items-center gap-2.5 font-bold text-start min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white p-1 border border-blue-100 dark:border-blue-800/60 shadow-sm shrink-0 flex items-center justify-center">
                <img src="/assets/aistudio/image_23b4a220.png" alt="Exam Store" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-base font-extrabold tracking-tight text-[#0A2558] dark:text-white truncate">Exam Store</div>
                <div className="text-xs font-semibold text-[#0B4CE6] dark:text-sky-400 truncate">
                  {isAr ? 'القيادة الإدارية' : 'Admin Control'}
                </div>
              </div>
            </button>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setDesktopSidebarCollapsed(true)}
                title={isAr ? 'طي قائمة الإدارة' : 'Hide Sidebar'}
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
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-[#0B4CE6] hover:bg-[#083AB3] text-white font-semibold shadow-[0_8px_20px_-8px_rgba(11,76,230,0.45)]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0A2558] dark:hover:text-white hover:bg-[#F5F9FF] dark:hover:bg-[#0F1C36]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={active ? 'text-white' : 'text-blue-400 dark:text-blue-500'}>{item.icon}</span>
                    <span className="truncate">{pickDialect(dialect, item.labelAr, item.labelEg, item.labelEn)}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold tabular-nums shrink-0 ${
                        item.id === 'audit'
                          ? active
                            ? 'bg-white/20 text-white'
                            : 'bg-red-50 dark:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/40'
                          : active
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="min-w-72 p-4 border-t border-blue-100/80 dark:border-blue-900/40 space-y-3 text-sm">
          <div className="p-3.5 rounded-2xl bg-[#F8FBFF] dark:bg-[#0F1C36] border border-blue-100/90 dark:border-blue-900/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isAr ? 'درع الحماية نشط' : 'Active Shield'}</span>
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {securitySummary?.activeBanCount || 0} {isAr ? 'محظور' : 'banned'}
              </span>
            </div>
            <div className="pt-1.5 border-t border-blue-100 dark:border-blue-900/50 space-y-1.5">
              <div className="font-bold text-[#0A2558] dark:text-white truncate">{user?.fullName}</div>
              <div className="text-slate-500 dark:text-slate-400 truncate text-xs font-mono">{user?.email}</div>
              <button
                type="button"
                onClick={() => {
                  setView('settings');
                  setSidebarOpen(false);
                }}
                className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-bold text-[#0B4CE6] dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعديل حساب الإدارة وكلمة المرور' : 'Edit Admin Credentials'}</span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('landing');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#0F1C36] hover:bg-red-50 dark:hover:bg-red-950/50 border border-blue-100 dark:border-blue-900/50 hover:border-red-300 dark:hover:border-red-800/60 text-[#0A2558] dark:text-slate-300 hover:text-red-700 dark:hover:text-red-300 font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Console */}
      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(ellipse_at_top,rgba(11,76,230,0.06),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.07),transparent_55%)]">
        <header className="sticky top-0 z-20 bg-white/90 dark:bg-[#060C18]/90 backdrop-blur-xl border-b border-blue-100/90 dark:border-blue-900/40 px-5 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg border border-blue-100 dark:border-blue-800 text-[#0A2558] dark:text-white">
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarCollapsed((v) => !v)}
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
            <span className="font-display text-sm sm:text-base font-extrabold text-[#0A2558] dark:text-white truncate">
              {pickDialect(dialect, 'مركز القيادة والرقابة الأمنية', 'لوحة تحكم الإدارة والأمان', 'Platform Governance & Security Console')}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setView('audit')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap ${
                (securitySummary?.activeBanCount || 0) > 0
                  ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                  : 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                {pickDialect(
                  dialect,
                  `درع الحماية (${securitySummary?.activeBanCount || 0} محظور)`,
                  `درع الأمان (${securitySummary?.activeBanCount || 0} محظور)`,
                  `Shield (${securitySummary?.activeBanCount || 0} banned)`
                )}
              </span>
            </button>
            <DialectSwitcher compact />
            <ThemeToggleSwitch size="sm" />
          </div>
        </header>

        <main className="flex-1 w-full px-[clamp(1rem,2.6vw,3rem)] py-6 lg:py-8 space-y-7">
          {loading ? (
            <div className="p-12 rounded-2xl surface-card text-center text-sm text-slate-500">
              {pickDialect(dialect, 'جاري تحميل بيانات الإدارة...', 'بنحمّل بيانات الإدارة...', 'Loading administration metrics...')}
            </div>
          ) : (
            <div key={view} className="view-enter-slide space-y-7">
              {/* OVERVIEW */}
              {view === 'overview' && stats && (
                <div className="space-y-8">
                  {/* Clean Start-Aligned Governance Header */}
                  <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
                    <div className="space-y-2 max-w-3xl">
                      <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {pickDialect(
                            dialect,
                            'الرقابة الإدارية والتحكم المركزي',
                            'إدارة المنصة والتحكم الكامل',
                            'PLATFORM GOVERNANCE & ACTIVE DEFENSE'
                          )}
                        </span>
                      </div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
                        {pickDialect(
                          dialect,
                          'ملخص المنصة والأمان والإيرادات',
                          'ملخص المنصة والحماية والإيرادات',
                          'Platform Overview, Security & Analytics'
                        )}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {pickDialect(
                          dialect,
                          'متابعة فورية لطلبات المعلمين، المكتبات الهندسية والفيزيائية، صحة قواعد البيانات، ورادار صد محاولات السرقة وحظر الأجهزة.',
                          'متابعة مباشرة لطلبات المعلمين والمكتبات وحالة قاعدة البيانات ورادار الحماية وحظر الأجهزة المخالفة.',
                          'Real-time oversight across educator onboarding, specialized STEM engines, database health, and automated device-banning intrusion defense.'
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {settings?.freeLaunchMode && (
                        <span className="px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300">
                          {pickDialect(dialect, 'الإتاحة المفتوحة: مفعّلة', 'الإتاحة المفتوحة: شغّالة', 'Open Access Policy: Active')}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setView('teachers')}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1526] hover:bg-slate-50 dark:hover:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 transition-colors"
                      >
                        <FlaskConical className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>{pickDialect(dialect, `حسابات التجربة (${sandboxTeachers.length})`, `حسابات التجربة (${sandboxTeachers.length})`, `Sandbox (${sandboxTeachers.length})`)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('settings')}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1526] hover:bg-slate-50 dark:hover:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 transition-colors"
                      >
                        <KeyRound className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                        <span>{pickDialect(dialect, 'تعديل حساب الإدارة', 'حساب الإدارة', 'Admin Account')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('audit')}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 dark:bg-blue-700 hover:bg-blue-800 text-xs font-bold text-white transition-colors"
                      >
                        <ShieldAlert className="w-4 h-4 text-amber-300" />
                        <span className="tabular-nums">
                          {pickDialect(
                            dialect,
                            `رادار الأمان (${securitySummary?.activeBanCount || 0} محظور)`,
                            `رادار الأمان (${securitySummary?.activeBanCount || 0} محظور)`,
                            `Threat Radar (${securitySummary?.activeBanCount || 0} banned)`
                          )}
                        </span>
                      </button>
                    </div>
                  </div>

                  {stats.pendingTeachers > 0 && (
                    <div className="px-4 py-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-amber-900 dark:text-amber-200 tabular-nums">
                        {pickDialect(
                          dialect,
                          `يوجد ${stats.pendingTeachers} طلبات انضمام لمعلمين جدد بانتظار فحص الهوية والموافقة.`,
                          `فيه ${stats.pendingTeachers} طلبات انضمام جديدة مستنية مراجعة الهوية والموافقة.`,
                          `${stats.pendingTeachers} educator applications are awaiting identity verification.`
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setView('applications')}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold"
                      >
                        {pickDialect(dialect, 'مراجعة الطلبات الآن', 'مراجعة الطلبات دلوقتي', 'Review Applications')}
                      </button>
                    </div>
                  )}

                  {/* Balanced Stacked KPI Cards — Row 1 (Primary Metrics) */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      <div className="group p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-blue-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                          <span>{pickDialect(dialect, 'إجمالي المعلمين', 'عدد المعلمين', 'Total Teachers')}</span>
                          <GlassIconTile tone="blue" size="sm">
                            <Users className="w-4 h-4" />
                          </GlassIconTile>
                        </div>
                        <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-slate-950 dark:text-white">{stats.totalTeachers}</div>
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                          {pickDialect(
                            dialect,
                            `مفعّل: ${stats.approvedTeachers} · مقيّد: ${stats.bannedOrRejected}`,
                            `مفعّل: ${stats.approvedTeachers} · مقيّد: ${stats.bannedOrRejected}`,
                            `Approved: ${stats.approvedTeachers} · Restricted: ${stats.bannedOrRejected}`
                          )}
                        </div>
                      </div>
                      <div className="group p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-amber-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                          <span>{pickDialect(dialect, 'طلبات بانتظار الموافقة', 'طلبات تحت المراجعة', 'Pending Approval')}</span>
                          <GlassIconTile tone="amber" size="sm">
                            <UserCheck className="w-4 h-4" />
                          </GlassIconTile>
                        </div>
                        <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-amber-600 dark:text-amber-400">{stats.pendingTeachers}</div>
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                          {pickDialect(dialect, `حسابات مدفوعة/برصيد: ${stats.paidTeachers || 0}`, `حسابات برصيد: ${stats.paidTeachers || 0}`, `Paid/Credit: ${stats.paidTeachers || 0}`)}
                        </div>
                      </div>
                      <div className="group p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-indigo-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                          <span>{pickDialect(dialect, 'المجلدات والأسئلة', 'الامتحانات والأسئلة', 'Exams & Questions')}</span>
                          <GlassIconTile tone="indigo" size="sm">
                            <Database className="w-4 h-4" />
                          </GlassIconTile>
                        </div>
                        <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-slate-950 dark:text-white">
                          {stats.totalExams} / {stats.totalQuestions}
                        </div>
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                          {pickDialect(dialect, `مختومة ومقفولة: ${stats.totalLockedExams || 0}`, `مقفولة ومختومة: ${stats.totalLockedExams || 0}`, `Locked: ${stats.totalLockedExams || 0}`)}
                        </div>
                      </div>
                      <div className="group p-5 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-teal-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
                          <span>{pickDialect(dialect, 'إجمالي الإيرادات المسجلة', 'إجمالي الإيرادات', 'Total Recorded Revenue')}</span>
                          <GlassIconTile tone="teal" size="sm">
                            <Wallet className="w-4 h-4" />
                          </GlassIconTile>
                        </div>
                        <div className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-teal-700 dark:text-teal-400">${stats.totalRevenue}</div>
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                          {pickDialect(dialect, 'تشمل الاشتراكات وأرصدة الامتحانات', 'تشمل الباقات والأرصدة', 'Includes plans & credit grants')}
                        </div>
                      </div>
                    </div>

                    {/* Row 2 — Consistent Stacked Secondary Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-5 rounded-2xl bg-[#F5F7FB] dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                        <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          {pickDialect(dialect, 'النماذج والتصحيح الآلي', 'النماذج وأوراق التصحيح', 'Versions & Graded Sheets')}
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                          {stats.totalVersions} / {stats.totalSubmissions || 0}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {pickDialect(
                            dialect,
                            `هندسة: ${stats.totalGeometryShapes || 0} · فيزياء: ${stats.totalPhysicsShapes || 0} · كيمياء: ${stats.totalChemistryShapes || 0} · جبر: ${stats.totalAlgebraShapes || 0}`,
                            `هندسة: ${stats.totalGeometryShapes || 0} · فيزياء: ${stats.totalPhysicsShapes || 0} · كيمياء: ${stats.totalChemistryShapes || 0} · جبر: ${stats.totalAlgebraShapes || 0}`,
                            `Geo: ${stats.totalGeometryShapes || 0} · Phys: ${stats.totalPhysicsShapes || 0} · Chem: ${stats.totalChemistryShapes || 0} · Alg: ${stats.totalAlgebraShapes || 0}`
                          )}
                        </div>
                      </div>
                      <div className="p-5 rounded-2xl bg-[#F5F7FB] dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                        <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          {pickDialect(dialect, 'الفورمات الرسمية الجاهزة', 'فورمات الورق الرسمية', 'Official A4 Presets')}
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
                          {ACADEMIC_PRESETS.length}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {pickDialect(dialect, 'نماذج عربية، جامعية، ودولية متعددة', 'نماذج عربي وجامعي ودولي متنوعة', 'Arabic, University & International presets')}
                        </div>
                      </div>
                      <div className="p-5 rounded-2xl bg-[#F5F7FB] dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                        <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          {pickDialect(dialect, 'قوالب المختبرات الأربعة', 'قوالب المعامل الأربعة', 'All 4 Lab Presets')}
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                          {GEOMETRY_PRESETS.length + PHYSICS_PRESETS.length + CHEMISTRY_PRESETS.length + ALGEBRA_PRESETS.length}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {pickDialect(
                            dialect,
                            `هندسة ${GEOMETRY_PRESETS.length} · فيزياء ${PHYSICS_PRESETS.length} · كيمياء ${CHEMISTRY_PRESETS.length} · جبر ${ALGEBRA_PRESETS.length}`,
                            `هندسة ${GEOMETRY_PRESETS.length} · فيزياء ${PHYSICS_PRESETS.length} · كيمياء ${CHEMISTRY_PRESETS.length} · جبر ${ALGEBRA_PRESETS.length}`,
                            `Geo ${GEOMETRY_PRESETS.length} · Phys ${PHYSICS_PRESETS.length} · Chem ${CHEMISTRY_PRESETS.length} · Alg ${ALGEBRA_PRESETS.length}`
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Balanced 3x2 Governance Quick Modules */}
                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                      {pickDialect(dialect, 'وحدات التحكم والإدارة السريعة', 'أقسام الإدارة والتحكم السريع', 'Governance Controls')}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {[
                        {
                          id: 'applications' as AdminView,
                          titleAr: `مراجعة طلبات المعلمين (${pendingTeachers.length})`,
                          titleEg: `طلبات المعلمين (${pendingTeachers.length})`,
                          titleEn: `Review Teacher Applications (${pendingTeachers.length})`,
                          descAr: 'فحص صور الهوية والأسماء الرباعية والقبول أو الرفض مع التوثيق.',
                          descEg: 'راجع صور الهوية والأسماء الرباعية واقبل أو ارفض مع كتابة السبب.',
                          descEn: 'Inspect ID verification images, 4-part names, and approve or reject.',
                          icon: <UserCheck className="w-5 h-5" />,
                        },
                        {
                          id: 'teachers' as AdminView,
                          titleAr: 'دليل المعلمين والصلاحيات',
                          titleEg: 'حسابات المعلمين والصلاحيات',
                          titleEn: 'Educators Directory & Access',
                          descAr: 'منح الباقات والأرصدة، حظر/تفعيل الحسابات، وإعادة تعيين كلمات المرور.',
                          descEg: 'ادّي باقات أو رصيد، أو احظر وفعّل الحسابات وغير كلمات المرور.',
                          descEn: 'Grant plans/credits, suspend/activate accounts, and reset passwords.',
                          icon: <Users className="w-5 h-5" />,
                        },
                        {
                          id: 'libraries' as AdminView,
                          titleAr: 'متجر المكتبات التخصصية',
                          titleEg: 'متجر المكتبات التخصصية',
                          titleEn: 'Add-on Libraries Catalog',
                          descAr: 'تفعيل أو إخفاء المكتبات التخصصية وضبط تسعيرها ودليلها.',
                          descEg: 'تحكّم في إظهار وإخفاء وتسعير مكتبات الهندسة والفيزياء والكيمياء والجبر.',
                          descEn: 'Enable, price, or configure specialized add-on labs.',
                          icon: <Boxes className="w-5 h-5" />,
                        },
                        {
                          id: 'plans' as AdminView,
                          titleAr: 'إدارة الباقات والأسعار',
                          titleEg: 'الباقات والأسعار',
                          titleEn: 'Plans & Pricing Controls',
                          descAr: 'تعديل حدود الامتحانات والنماذج والأسعار الشهرية للخطط.',
                          descEg: 'عدّل حدود الامتحانات والنماذج والأسعار الشهرية لكل باقة.',
                          descEn: 'Edit monthly pricing, exam quotas, and form generation limits.',
                          icon: <CreditCard className="w-5 h-5" />,
                        },
                        {
                          id: 'database' as AdminView,
                          titleAr: 'قواعد البيانات والنسخ الاحتياطي',
                          titleEg: 'قاعدة البيانات والنسخ',
                          titleEn: 'Database Health & Backups',
                          descAr: 'فحص سلامة الجداول، حجم المرفوعات، وإنشاء واستعادة النسخ الاحتياطية.',
                          descEg: 'اتأكد من سلامة البيانات واعمل نسخ احتياطية واستعدها في أي وقت.',
                          descEn: 'Verify collection integrity, create snapshots, and restore backups.',
                          icon: <Database className="w-5 h-5" />,
                        },
                        {
                          id: 'audit' as AdminView,
                          titleAr: 'سجل التدقيق وفحص ختم QR',
                          titleEg: 'سجل التدقيق وفحص QR',
                          titleEn: 'Audit Logs & HMAC Seal Verifier',
                          descAr: 'مراقبة الأحداث الأمنية والتحقق من أصالة أي ورقة امتحان عبر QR.',
                          descEg: 'راقب سجل الأمان واتأكد من صحة وأصالة أي ورقة امتحان بالـ QR.',
                          descEn: 'Monitor security audit events and verify official HMAC paper seals.',
                          icon: <ShieldCheck className="w-5 h-5" />,
                        },
                      ].map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => setView(card.id)}
                          className="group text-start p-6 rounded-2xl bg-white dark:bg-[#0D1526] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/50 dark:hover:border-blue-500/50 hover:shadow-md transition-all flex items-start gap-4 h-full"
                        >
                          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 shrink-0">
                            {card.icon}
                          </div>
                          <div className="space-y-1.5 min-w-0">
                            <div className="text-base font-bold text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                              {pickDialect(dialect, card.titleAr, card.titleEg, card.titleEn)}
                            </div>
                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                              {pickDialect(dialect, card.descAr, card.descEg, card.descEn)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* APPLICATIONS QUEUE */}
              {view === 'applications' && (
                <div className="space-y-5">
                  <h1 className="text-2xl font-bold">{isAr ? 'طلبات تسجيل المعلمين الجديدة' : 'Pending Teacher Applications'}</h1>
                  {pendingTeachers.length === 0 ? (
                    <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                      {isAr ? 'لا توجد طلبات بانتظار المراجعة حالياً.' : 'No pending applications right now.'}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingTeachers.map((t) => {
                        const nameParts = t.fullName.trim().split(/\s+/).filter(Boolean);
                        const hasArabicScript = /[\u0600-\u06FF]/.test(t.fullName);
                        const isQuadArabicValid = nameParts.length >= 4 && hasArabicScript;
                        return (
                          <div key={t.id} className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row gap-5 justify-between">
                            <div className="flex flex-col sm:flex-row gap-4">
                              {t.idImageUrl ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIdPreviewUser(t);
                                    setIdZoom(1);
                                    setIdRotation(0);
                                  }}
                                  className="relative group w-28 h-28 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 text-start"
                                  title={isAr ? 'تكبير وفحص صورة الهوية' : 'Inspect ID photo'}
                                >
                                  <img
                                    src={t.idImageUrl}
                                    alt={t.fullName}
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>{isAr ? 'فحص' : 'Inspect'}</span>
                                  </span>
                                </button>
                              ) : null}
                              <div className="space-y-1 text-sm">
                                <div className="font-bold text-base">{t.fullName}</div>
                                <div className="text-xs font-semibold">
                                  {isQuadArabicValid ? (
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                      {isAr
                                        ? `الاسم الرباعي العربي مكتمل (${nameParts.length} مقاطع)`
                                        : `Arabic 4-part name verified (${nameParts.length} words)`}
                                    </span>
                                  ) : (
                                    <span className="text-amber-700 dark:text-amber-400">
                                      {isAr
                                        ? `تنبيه: عدد مقاطع الاسم (${nameParts.length}) — يرجى التحقق من الهوية`
                                        : `Notice: ${nameParts.length} name parts — verify against ID`}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {t.email} · {t.phone} ·{' '}
                                  <span className={t.emailVerified ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400'}>
                                    {t.emailVerified
                                      ? isAr ? 'بريد مؤكّد' : 'Email Verified'
                                      : isAr ? 'بريد غير مؤكّد' : 'Email Unverified'}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-300">
                                  {t.institution} — {t.specialization}
                                </div>
                                <div className="text-xs text-slate-400 tabular-nums">
                                  {new Date(t.createdAt).toLocaleString()}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col justify-between gap-2.5 min-w-[260px]">
                              <div className="flex flex-wrap gap-1.5">
                                {(isAr
                                  ? ['صورة الهوية غير واضحة', 'الاسم الرباعي غير مكتمل', 'بيانات المؤسسة غير مطابقة']
                                  : ['ID photo unclear', '4-part name incomplete', 'Institution mismatch']
                                ).map((presetReason) => (
                                  <button
                                    key={presetReason}
                                    type="button"
                                    onClick={() => setActionNotes((p) => ({ ...p, [t.id]: presetReason }))}
                                    className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 whitespace-nowrap"
                                  >
                                    {presetReason}
                                  </button>
                                ))}
                              </div>
                              <input
                                type="text"
                                value={actionNotes[t.id] || ''}
                                onChange={(e) => setActionNotes((p) => ({ ...p, [t.id]: e.target.value }))}
                                placeholder={isAr ? 'ملاحظة أو سبب الرفض (مطلوب عند الرفض)' : 'Optional note / rejection reason'}
                                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleTeacherStatus(t.id, 'approved')}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>{isAr ? 'موافقة وتفعيل' : 'Approve'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!(actionNotes[t.id] || '').trim()) {
                                      notify(
                                        isAr ? 'يرجى كتابة سبب الرفض ليظهر للمتقدم' : 'Please enter a rejection reason',
                                        'error'
                                      );
                                      return;
                                    }
                                    handleTeacherStatus(t.id, 'rejected');
                                  }}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white whitespace-nowrap shrink-0"
                                >
                                  <XCircle className="w-4 h-4" />
                                  <span>{isAr ? 'رفض' : 'Reject'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TEACHERS DIRECTORY */}
              {view === 'teachers' && (
                <div className="space-y-5">
                  {/* TEMPORARY SANDBOX TEACHER ACCOUNT PANEL */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50/80 via-white to-teal-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/30 border border-blue-200 dark:border-blue-800/80 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-300">
                          <FlaskConical className="w-4 h-4" />
                          <span>{isAr ? 'حسابات التجربة المؤقتة للمنصة (Sandbox)' : 'Temporary Sandbox Test Accounts'}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
                          {isAr
                            ? 'أنشئ حساب معلم مؤقتاً بنطاق غير .com (مثل .academy) وكلمة مرور عشوائية صعبة لاختبار المنصة بالكامل، مع إمكانية إغلاقه فوراً أو حذفه نهائياً في أي لحظة.'
                            : 'Create a temporary non-.com test educator account (.academy) with a high-entropy password, and close or permanently delete it at any time.'}
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleCreateSandbox} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <input
                        type="text"
                        value={sandboxCustomName}
                        onChange={(e) => setSandboxCustomName(e.target.value)}
                        placeholder={isAr ? 'اسم الحساب التجريبي (اختياري)...' : 'Sandbox display name (optional)...'}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="email"
                        dir="ltr"
                        value={sandboxCustomEmail}
                        onChange={(e) => setSandboxCustomEmail(e.target.value)}
                        placeholder={isAr ? 'بريد اختياري بدون .com (أو يُولّد تلقائياً)' : 'Optional non-.com email (auto-generated if blank)'}
                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                      <button
                        type="submit"
                        disabled={sandboxBusy}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-60"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>{sandboxBusy ? '...' : isAr ? 'إنشاء حساب تجربة مؤقت الآن' : 'Create Sandbox Account'}</span>
                      </button>
                    </form>

                    {latestSandboxCreds && (
                      <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-emerald-900 dark:text-emerald-200">
                            {isAr
                              ? 'بيانات الدخول للحساب التجريبي الجديد (تُعرض مرة واحدة — انسخها الآن):'
                              : 'New Sandbox Login Credentials (shown once — copy now):'}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  `Email: ${latestSandboxCreds.email}\nPassword: ${latestSandboxCreds.password}`
                                );
                                notify(isAr ? 'تم نسخ بيانات الحساب التجريبي' : 'Sandbox credentials copied', 'success');
                              } catch {
                                notify(isAr ? 'انسخ الحقول يدوياً' : 'Copy manually', 'error');
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isAr ? 'نسخ الكل' : 'Copy All'}</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono" dir="ltr">
                          <div className="px-3 py-2 rounded bg-white dark:bg-slate-950 border border-emerald-200 dark:border-emerald-900 select-all">
                            Email: {latestSandboxCreds.email}
                          </div>
                          <div className="px-3 py-2 rounded bg-white dark:bg-slate-950 border border-emerald-200 dark:border-emerald-900 select-all">
                            Pass: {latestSandboxCreds.password}
                          </div>
                        </div>
                      </div>
                    )}

                    {sandboxTeachers.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {sandboxTeachers.map((sb) => (
                          <div
                            key={sb.id}
                            className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-950 dark:text-white">{sb.fullName}</span>
                                <span
                                  className={`px-2 py-0.5 rounded font-semibold text-xs ${
                                    sb.status === 'approved'
                                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                                  }`}
                                >
                                  {sb.status === 'approved'
                                    ? isAr ? 'مفتوح للتجربة' : 'Active Sandbox'
                                    : isAr ? 'مغلق / موقوف' : 'Closed / Banned'}
                                </span>
                              </div>
                              <div className="font-mono text-xs text-slate-500 mt-0.5" dir="ltr">
                                {sb.email}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {sb.status === 'approved' ? (
                                <button
                                  type="button"
                                  disabled={sandboxBusy}
                                  onClick={() => handleToggleSandbox(sb.id, 'close')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'إغلاق الحساب فوراً' : 'Close Now'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={sandboxBusy}
                                  onClick={() => handleToggleSandbox(sb.id, 'open')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'إعادة فتح' : 'Reopen'}</span>
                                </button>
                              )}

                              {sandboxDeleteConfirmId === sb.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={sandboxBusy}
                                    onClick={() => handleDeleteSandbox(sb.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold"
                                  >
                                    {isAr ? 'تأكيد الحذف النهائي' : 'Confirm Delete'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSandboxDeleteConfirmId(null)}
                                    className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700"
                                  >
                                    {isAr ? 'إلغاء' : 'Cancel'}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={sandboxBusy}
                                  onClick={() => setSandboxDeleteConfirmId(sb.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 font-semibold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{isAr ? 'حذف نهائي' : 'Delete'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold">{isAr ? 'سجل المعلمين والصلاحيات' : 'Teachers Directory'}</h1>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {isAr
                          ? `النتائج: ${filteredTeachers.length} من ${teachers.length} · مفعّل: ${teachers.filter((t) => t.status === 'approved').length} · بانتظار المراجعة: ${pendingTeachers.length}`
                          : `Showing ${filteredTeachers.length} of ${teachers.length} · Approved: ${teachers.filter((t) => t.status === 'approved').length} · Pending: ${pendingTeachers.length}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute top-2.5 start-3 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={isAr ? 'بحث بالاسم أو البريد...' : 'Search name or email...'}
                          className="ps-9 pe-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as AccountStatus | 'all')}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="all">{isAr ? 'جميع الحالات' : 'All Statuses'}</option>
                        <option value="approved">{isAr ? 'مفعّل' : 'Approved'}</option>
                        <option value="pending">{isAr ? 'قيد المراجعة' : 'Pending'}</option>
                        <option value="rejected">{isAr ? 'مرفوض' : 'Rejected'}</option>
                        <option value="banned">{isAr ? 'محظور' : 'Banned'}</option>
                      </select>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer whitespace-nowrap shrink-0">
                        <input
                          type="checkbox"
                          checked={paidOnlyFilter}
                          onChange={(e) => setPaidOnlyFilter(e.target.checked)}
                          className="w-3.5 h-3.5 accent-blue-700"
                        />
                        <span>{isAr ? 'مدفوع / برصيد' : 'Paid / Credits'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          exportCsv(
                            'exam-store-teachers.csv',
                            ['Name', 'Email', 'Phone', 'Institution', 'Specialization', 'Status', 'Plan', 'Credits', 'Exams', 'Questions'],
                            filteredTeachers.map((t) => {
                              const u = teacherUsage[t.id] || { examsCount: 0, questionsCount: 0, versionsCount: 0 };
                              return [
                                t.fullName,
                                t.email,
                                t.phone,
                                t.institution,
                                t.specialization,
                                t.status,
                                t.planId,
                                t.examCredits || 0,
                                u.examsCount,
                                u.questionsCount,
                              ];
                            })
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Bulk Selection & Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const visibleIds = filteredTeachers.map((ft) => ft.id);
                          const allSelected =
                            visibleIds.length > 0 && visibleIds.every((id) => selectedTeacherIds.includes(id));
                          setSelectedTeacherIds(allSelected ? [] : visibleIds);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        {filteredTeachers.length > 0 &&
                        filteredTeachers.every((ft) => selectedTeacherIds.includes(ft.id))
                          ? isAr
                            ? 'إلغاء تحديد الظاهرين'
                            : 'Deselect Visible'
                          : isAr
                            ? 'تحديد كل المعروض'
                            : 'Select Visible'}
                      </button>
                      {selectedTeacherIds.length > 0 && (
                        <span className="font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                          {isAr ? `محدد: ${selectedTeacherIds.length}` : `Selected: ${selectedTeacherIds.length}`}
                        </span>
                      )}
                    </div>
                    {selectedTeacherIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={bulkActionBusy}
                          onClick={() => handleBulkTeacherStatus('approved')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'موافقة وتفعيل المحدد' : 'Approve Selected'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={bulkActionBusy}
                          onClick={() => setBulkBanModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حظر المحدد' : 'Ban Selected'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    {filteredTeachers.map((t) => {
                      const usage = teacherUsage[t.id] || { examsCount: 0, questionsCount: 0, versionsCount: 0 };
                      const activePlan = plans.find((pl) => pl.id === t.planId);
                      const teacherLibs = t.installedLibraries || [];
                      const isSelected = selectedTeacherIds.includes(t.id);
                      return (
                      <div
                        key={t.id}
                        className={`p-5 rounded-xl bg-white dark:bg-slate-900 border space-y-4 ${
                          isSelected
                            ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedTeacherIds((prev) => Array.from(new Set([...prev, t.id])));
                                } else {
                                  setSelectedTeacherIds((prev) => prev.filter((id) => id !== t.id));
                                }
                              }}
                              className="w-4 h-4 accent-blue-700 shrink-0 cursor-pointer"
                              aria-label={t.fullName}
                            />
                            {t.idImageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIdPreviewUser(t);
                                  setIdZoom(1);
                                  setIdRotation(0);
                                }}
                                className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0"
                                title={isAr ? 'معاينة صورة الهوية' : 'Inspect ID'}
                              >
                                <img src={t.idImageUrl} alt={t.fullName} className="w-full h-full object-cover" />
                              </button>
                            )}
                            <div>
                              <div className="font-bold text-sm">{t.fullName}</div>
                              <div className="text-xs text-slate-500">
                                {t.email} · {t.phone} · {t.institution} ·{' '}
                                <span className={t.emailVerified ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                                  {t.emailVerified
                                    ? isAr ? 'بريد مؤكّد' : 'Verified'
                                    : isAr ? 'غير مؤكّد' : 'Unverified'}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                                {isAr
                                  ? `${usage.examsCount}${activePlan ? `/${activePlan.maxExams}` : ''} مجلد · ${usage.questionsCount}${activePlan ? `/${activePlan.maxQuestions}` : ''} سؤال · ${usage.versionsCount} نموذج · رصيد الامتحانات: ${t.examCredits || 0}`
                                  : `${usage.examsCount}${activePlan ? `/${activePlan.maxExams}` : ''} folders · ${usage.questionsCount}${activePlan ? `/${activePlan.maxQuestions}` : ''} questions · ${usage.versionsCount} versions · Credits: ${t.examCredits || 0}`}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                            {t.status === 'approved' && <span className="text-emerald-700 dark:text-emerald-400">{isAr ? 'نشط ومفعّل' : 'Approved'}</span>}
                            {t.status === 'pending' && <span className="text-amber-600">{isAr ? 'قيد المراجعة' : 'Pending'}</span>}
                            {t.status === 'rejected' && <span className="text-red-600">{isAr ? 'مرفوض' : 'Rejected'}</span>}
                            {t.status === 'banned' && <span className="text-red-700">{isAr ? 'محظور' : 'Banned'}</span>}
                            <button
                              type="button"
                              onClick={() => handleRevokeSessions(t.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>{isAr ? 'إلغاء الجلسات' : 'Revoke Sessions'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (grantOpenFor === t.id) {
                                  setGrantOpenFor(null);
                                } else {
                                  setGrantOpenFor(t.id);
                                  setGrantPlanId(t.planId);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 whitespace-nowrap shrink-0"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              <span>{isAr ? 'تفعيل مدفوع / منح رصيد' : 'Grant Credits / Activate'}</span>
                            </button>
                          </div>
                        </div>

                        {grantOpenFor === t.id && (
                          <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-3 text-xs">
                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <PlusCircle className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                              <span>{isAr ? 'تفعيل يدوي / تسجيل دفعة محلية أو منحة رصيد' : 'Manual Activation / Local Payment & Credits'}</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                              <label className="space-y-1">
                                <span>{isAr ? 'الباقة (اختياري)' : 'Plan'}</span>
                                <select
                                  value={grantPlanId}
                                  onChange={(e) => setGrantPlanId(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                >
                                  {plans.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {isAr ? p.nameAr : p.nameEn}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="space-y-1">
                                <span>{isAr ? 'إضافة رصيد امتحانات' : 'Add Exam Credits'}</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={grantCredits}
                                  onChange={(e) => setGrantCredits(Number(e.target.value))}
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                                />
                              </label>
                              <label className="space-y-1">
                                <span>{isAr ? 'المبلغ المدفوع (USD)' : 'Amount (USD)'}</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={grantAmount}
                                  onChange={(e) => setGrantAmount(Number(e.target.value))}
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                                />
                              </label>
                              <label className="space-y-1">
                                <span>{isAr ? 'وسيلة الدفع / المنحة' : 'Payment Method'}</span>
                                <input
                                  type="text"
                                  value={grantMethod}
                                  onChange={(e) => setGrantMethod(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </label>
                              <label className="space-y-1">
                                <span>{isAr ? 'ملاحظة داخلية' : 'Internal Note'}</span>
                                <input
                                  type="text"
                                  value={grantNote}
                                  onChange={(e) => setGrantNote(e.target.value)}
                                  placeholder={isAr ? 'رقم التحويل أو المرجع...' : 'Receipt ref...'}
                                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                              </label>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setGrantOpenFor(null)}
                                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700"
                              >
                                {isAr ? 'إلغاء' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleGrantCreditsSubmit(t.id)}
                                className="px-4 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white font-semibold"
                              >
                                {isAr ? 'اعتماد وإصدار الفاتورة' : 'Confirm & Issue Invoice'}
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <div className="flex items-center gap-2">
                            <select
                              value={t.planId}
                              onChange={(e) => handleGrantPlan(t.id, e.target.value)}
                              className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              {plans.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {isAr ? p.nameAr : p.nameEn}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="password"
                              dir="ltr"
                              value={resetPasswords[t.id] || ''}
                              onChange={(e) => setResetPasswords((p) => ({ ...p, [t.id]: e.target.value }))}
                              placeholder={isAr ? 'كلمة مرور جديدة (8+)' : 'New password (8+)'}
                              className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <button
                              type="button"
                              onClick={() => handleResetTeacherPassword(t.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-semibold"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>{isAr ? 'تعيين' : 'Reset'}</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            {t.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleTeacherStatus(t.id, 'approved')}
                                className="px-3 py-1.5 rounded bg-emerald-600 text-white font-semibold"
                              >
                                {isAr ? 'إعادة تفعيل' : 'Activate'}
                              </button>
                            )}
                            {t.status !== 'banned' && (
                              <button
                                type="button"
                                onClick={() => handleTeacherStatus(t.id, 'banned')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-red-600 text-white font-semibold"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>{isAr ? 'حظر' : 'Ban'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {libraries.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                            <span className="text-slate-500 font-semibold">{isAr ? 'المكتبات الممنوحة:' : 'Libraries:'}</span>
                            {libraries.map((lib) => {
                              const hasLib = teacherLibs.includes(lib.slug);
                              return (
                                <button
                                  key={lib.slug}
                                  type="button"
                                  onClick={() => handleToggleTeacherLibrary(t.id, lib.slug, hasLib ? 'revoke' : 'grant')}
                                  className={`px-2.5 py-1 rounded border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                    hasLib
                                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {hasLib ? '✓ ' : '+ '}
                                  {isAr ? lib.nameAr : lib.nameEn}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <StickyNote className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <input
                            type="text"
                            value={teacherNotesDraft[t.id] ?? ''}
                            onChange={(e) => setTeacherNotesDraft((prev) => ({ ...prev, [t.id]: e.target.value }))}
                            placeholder={isAr ? 'ملاحظات الإدارة الخاصة بهذا المعلم (لا تظهر للمعلم)...' : 'Private admin notes on this educator...'}
                            className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveTeacherNote(t.id)}
                            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            {isAr ? 'حفظ الملاحظة' : 'Save Note'}
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PLANS MANAGEMENT & PAY-PER-EXAM */}
              {view === 'plans' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold">{isAr ? 'إدارة خطط الأسعار ونموذج الربحية' : 'Plans & Monetization Controls'}</h1>
                    <button
                      type="button"
                      onClick={() => setNewPlanOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>{isAr ? 'إنشاء باقة جديدة' : 'New Plan'}</span>
                    </button>
                  </div>

                  {newPlanOpen && (
                    <form onSubmit={handleCreatePlan} className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-800 space-y-4 text-xs">
                      <div className="font-bold text-sm">{isAr ? 'إضافة باقة اشتراك جديدة' : 'Create New Subscription Plan'}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <label className="space-y-1">
                          <span>{isAr ? 'الاسم بالعربية *' : 'Arabic Name *'}</span>
                          <input
                            type="text"
                            required
                            value={newPlanDraft.nameAr}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, nameAr: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'الاسم بالإنجليزية *' : 'English Name *'}</span>
                          <input
                            type="text"
                            dir="ltr"
                            required
                            value={newPlanDraft.nameEn}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, nameEn: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'السعر الشهري (USD)' : 'Monthly Price (USD)'}</span>
                          <input
                            type="number"
                            min={0}
                            value={newPlanDraft.priceMonthly}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, priceMonthly: Number(e.target.value) }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'العملة' : 'Currency'}</span>
                          <input
                            type="text"
                            dir="ltr"
                            value={newPlanDraft.currency}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, currency: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'أقصى عدد امتحانات' : 'Max Exams'}</span>
                          <input
                            type="number"
                            min={1}
                            value={newPlanDraft.maxExams}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, maxExams: Number(e.target.value) }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'أقصى عدد أسئلة' : 'Max Questions'}</span>
                          <input
                            type="number"
                            min={1}
                            value={newPlanDraft.maxQuestions}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, maxQuestions: Number(e.target.value) }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'أقصى بنوك أسئلة' : 'Max Question Banks'}</span>
                          <input
                            type="number"
                            min={1}
                            value={newPlanDraft.maxQuestionBanks}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, maxQuestionBanks: Number(e.target.value) }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'أقصى نماذج/امتحان' : 'Max Versions / Exam'}</span>
                          <input
                            type="number"
                            min={1}
                            max={24}
                            value={newPlanDraft.maxVersionsPerExam}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, maxVersionsPerExam: Number(e.target.value) }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'وصف مختصر' : 'Description (AR)'}</span>
                          <input
                            type="text"
                            value={newPlanDraft.descriptionAr}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, descriptionAr: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newPlanDraft.allowDocxExport}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, allowDocxExport: e.target.checked }))}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{isAr ? 'تصدير Word (.docx)' : 'DOCX Export'}</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newPlanDraft.allowCustomWatermark}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, allowCustomWatermark: e.target.checked }))}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{isAr ? 'تخصيص العلامة المائية' : 'Custom Watermark'}</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newPlanDraft.isActive}
                            onChange={(e) => setNewPlanDraft((d) => ({ ...d, isActive: e.target.checked }))}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{isAr ? 'نشطة للاشتراك' : 'Active'}</span>
                        </label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setNewPlanOpen(false)}
                          className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button type="submit" className="px-4 py-1.5 rounded bg-blue-700 text-white font-semibold">
                          {isAr ? 'حفظ وإنشاء الباقة' : 'Create Plan'}
                        </button>
                      </div>
                    </form>
                  )}

                  {settings && (
                    <div className="p-5 rounded-xl bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="font-bold text-sm">
                        {pickDialect(
                          dialect,
                          'سياسة التشغيل والربحية (الإتاحة المفتوحة / الدفع لكل امتحان)',
                          'سياسة التشغيل والتسعير في المنصة',
                          'Monetization & Pay-Per-Exam Policy'
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end text-xs">
                        <label className="flex items-center gap-2 cursor-pointer py-2">
                          <input
                            type="checkbox"
                            checked={Boolean(settings.freeLaunchMode)}
                            onChange={(e) => setSettings({ ...settings, freeLaunchMode: e.target.checked })}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>
                            {pickDialect(
                              dialect,
                              'وضع الإتاحة المفتوحة لجميع الأدوات',
                              'فتح الأدوات لكل المعلمين',
                              'Open Access Mode (All Labs Enabled)'
                            )}
                          </span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer py-2">
                          <input
                            type="checkbox"
                            checked={settings.monetizationEnabled}
                            onChange={(e) => setSettings({ ...settings, monetizationEnabled: e.target.checked })}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{isAr ? 'تفعيل الترقية والمحفظة المدفوعة' : 'Enable Paid Plans & Credits'}</span>
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'سعر تصدير الامتحان الواحد (Pay-Per-Exam USD)' : 'Pay-Per-Exam Price (USD)'}</span>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={settings.payPerExamPrice ?? 2}
                            onChange={(e) => setSettings({ ...settings, payPerExamPrice: Number(e.target.value) })}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveSettings()}
                        className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white"
                      >
                        {isAr ? 'حفظ سياسة التسعير' : 'Save Pricing Policy'}
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {plans.map((p) => (
                      <div key={p.id} className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={p.nameAr}
                            onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, nameAr: e.target.value } : x)))}
                            className="w-full px-2.5 py-1.5 font-bold text-sm rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={p.nameEn}
                            onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, nameEn: e.target.value } : x)))}
                            className="w-full px-2.5 py-1.5 font-semibold text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </div>
                        <input
                          type="text"
                          value={p.descriptionAr}
                          onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, descriptionAr: e.target.value } : x)))}
                          placeholder={isAr ? 'وصف الباقة...' : 'Plan description...'}
                          className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <label className="block space-y-1">
                          <span>{isAr ? 'السعر الشهري (USD)' : 'Monthly Price (USD)'}</span>
                          <input
                            type="number"
                            value={p.priceMonthly}
                            onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, priceMonthly: Number(e.target.value) } : x)))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <label className="block space-y-1">
                            <span>{isAr ? 'امتحانات' : 'Exams'}</span>
                            <input
                              type="number"
                              value={p.maxExams}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, maxExams: Number(e.target.value) } : x)))}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span>{isAr ? 'بنوك أسئلة' : 'Banks'}</span>
                            <input
                              type="number"
                              min={1}
                              value={p.maxQuestionBanks ?? 10}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, maxQuestionBanks: Number(e.target.value) } : x)))}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span>{isAr ? 'أسئلة' : 'Questions'}</span>
                            <input
                              type="number"
                              value={p.maxQuestions}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, maxQuestions: Number(e.target.value) } : x)))}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span>{isAr ? 'نماذج' : 'Versions'}</span>
                            <input
                              type="number"
                              value={p.maxVersionsPerExam}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, maxVersionsPerExam: Number(e.target.value) } : x)))}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                          </label>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={p.allowDocxExport}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, allowDocxExport: e.target.checked } : x)))}
                              className="w-3.5 h-3.5 accent-blue-700"
                            />
                            <span>DOCX</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={p.allowCustomWatermark}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, allowCustomWatermark: e.target.checked } : x)))}
                              className="w-3.5 h-3.5 accent-blue-700"
                            />
                            <span>{isAr ? 'علامة مائية' : 'Watermark'}</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={p.isActive}
                              onChange={(e) => setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, isActive: e.target.checked } : x)))}
                              className="w-3.5 h-3.5 accent-blue-700"
                            />
                            <span>{isAr ? 'نشطة' : 'Active'}</span>
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUpdatePlan(p)}
                          className="w-full py-2 font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                        >
                          {isAr ? 'حفظ الباقة' : 'Save Plan'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PURCHASES */}
              {view === 'purchases' && (() => {
                const filteredPurchases = purchaseSearch.trim()
                  ? purchases.filter((pur) =>
                      `${pur.invoiceNumber} ${pur.teacherName} ${pur.teacherEmail} ${pur.planName} ${pur.paymentMethod}`
                        .toLowerCase()
                        .includes(purchaseSearch.trim().toLowerCase())
                    )
                  : purchases;
                return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold">{isAr ? 'سجل المشتريات والاشتراكات' : 'Purchases & Invoices'}</h1>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={purchaseSearch}
                        onChange={(e) => setPurchaseSearch(e.target.value)}
                        placeholder={isAr ? 'بحث برقم الفاتورة أو المعلم...' : 'Search invoice or educator...'}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          exportCsv(
                            'exam-store-invoices.csv',
                            ['Invoice', 'Educator', 'Email', 'Plan/Credits', 'Amount', 'Method', 'Status', 'Date'],
                            filteredPurchases.map((pur) => [
                              pur.invoiceNumber,
                              pur.teacherName,
                              pur.teacherEmail,
                              pur.planName,
                              pur.amount,
                              pur.paymentMethod,
                              pur.status,
                              pur.createdAt,
                            ])
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70">
                        <tr>
                          <th className="p-3 text-start">{isAr ? 'الفاتورة' : 'Invoice'}</th>
                          <th className="p-3 text-start">{isAr ? 'المعلم' : 'Educator'}</th>
                          <th className="p-3 text-start">{isAr ? 'الباقة / الرصيد' : 'Plan / Credits'}</th>
                          <th className="p-3 text-start">{isAr ? 'المبلغ' : 'Amount'}</th>
                          <th className="p-3 text-start">{isAr ? 'الوسيلة' : 'Method'}</th>
                          <th className="p-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                          <th className="p-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                        {filteredPurchases.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-6 text-center text-slate-500">
                              {isAr ? 'لا توجد مشتريات مسجلة مطابقة.' : 'No matching purchases recorded.'}
                            </td>
                          </tr>
                        ) : (
                          filteredPurchases.map((pur) => (
                            <tr key={pur.id}>
                              <td className="p-3 font-mono">{pur.invoiceNumber}</td>
                              <td className="p-3">{pur.teacherName}</td>
                              <td className="p-3">{pur.planName}</td>
                              <td className="p-3 font-semibold">${pur.amount}</td>
                              <td className="p-3">{pur.paymentMethod}</td>
                              <td className="p-3">
                                <select
                                  value={pur.status}
                                  onChange={(e) =>
                                    handleUpdatePurchaseStatus(pur.id, e.target.value as 'paid' | 'pending' | 'refunded')
                                  }
                                  className={`px-2 py-1 rounded border text-xs font-semibold bg-white dark:bg-slate-950 ${
                                    pur.status === 'paid'
                                      ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                                      : pur.status === 'pending'
                                        ? 'border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-400'
                                        : 'border-red-300 dark:border-red-800 text-red-700 dark:text-red-400'
                                  }`}
                                >
                                  <option value="paid">{isAr ? 'مدفوعة' : 'Paid'}</option>
                                  <option value="pending">{isAr ? 'قيد التحقق' : 'Pending'}</option>
                                  <option value="refunded">{isAr ? 'مستردة' : 'Refunded'}</option>
                                </select>
                              </td>
                              <td className="p-3 text-slate-500 whitespace-nowrap">{new Date(pur.createdAt).toLocaleDateString()}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
                );
              })()}

              {/* DATABASE HEALTH, INTEGRITY & BACKUP CONSOLE */}
              {view === 'database' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-bold">{isAr ? 'قواعد البيانات والنسخ الاحتياطي' : 'Database Health & Backups'}</h1>
                      <p className="text-xs text-slate-500 mt-1">
                        {isAr
                          ? 'مراقبة سلامة الجداول، إصلاح الروابط اليتيمة، تنزيل اللقطات المشفّرة، والاستعادة الآمنة.'
                          : 'Monitor collection counts, repair orphaned links, download sanitized JSON snapshots, and restore safely.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={loadDatabaseHealth}
                        disabled={dbLoading || dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
                        <span>{isAr ? 'تحديث الفحص' : 'Refresh'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRunIntegrityRepair}
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 whitespace-nowrap shrink-0"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>{isAr ? 'فحص وإصلاح التكامل' : 'Repair Integrity'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateBackup}
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
                      >
                        <HardDrive className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إنشاء نسخة احتياطية الآن' : 'Create Snapshot'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadDbFile(
                            '/api/admin/database/export',
                            `examstore_snapshot_${new Date().toISOString().slice(0, 10)}.json`
                          )
                        }
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تصدير JSON' : 'Export JSON'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEncryptedExportPassphrase('');
                          setEncryptedExportModalOpen(true);
                        }}
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/30 whitespace-nowrap shrink-0"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تصدير مشفّر AES-256' : 'Export Encrypted'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => encryptedFileInputRef.current?.click()}
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{isAr ? 'استعادة ملف مشفّر' : 'Restore Encrypted'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => restoreFileInputRef.current?.click()}
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 whitespace-nowrap shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isAr ? 'استعادة من ملف' : 'Restore File'}</span>
                      </button>
                      <input
                        ref={restoreFileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleUploadSnapshotFile}
                        className="hidden"
                      />
                      <input
                        ref={encryptedFileInputRef}
                        type="file"
                        accept=".json,.enc.json,application/json"
                        onChange={handleUploadEncryptedFile}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Security Governance & Brute-Force Protection Card */}
                  <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <ShieldAlert className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                        <div>
                          <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                            {isAr ? 'حوكمة الأمان وحماية الجلسات' : 'Security Governance & Session Control'}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {isAr
                              ? 'رصد محاولات الدخول الخاطئة، الحظر التلقائي لمحاولات الاختراق، وإنهاء الجلسات النشطة عند الطوارئ.'
                              : 'Monitor failed sign-ins, active brute-force lockouts, and emergency session revocation.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRevokeAllModalOpen(true)}
                        disabled={dbBusy !== null}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إنهاء كافة جلسات المعلمين فوراً' : 'Force Logout All Users'}</span>
                      </button>
                    </div>

                    {securitySummary && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                          <div className="text-slate-500">{isAr ? 'محاولات دخول فاشلة (24 ساعة)' : 'Failed Logins (24h)'}</div>
                          <div className="text-xl font-bold tabular-nums mt-1 text-slate-900 dark:text-white">
                            {securitySummary.failed24hCount}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                          <div className="text-slate-500">{isAr ? 'حسابات مقفلة مؤقتاً الآن' : 'Active Brute-Force Locks'}</div>
                          <div className={`text-xl font-bold tabular-nums mt-1 ${securitySummary.activeLocks.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            {securitySummary.activeLocks.length}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                          <div className="text-slate-500">{isAr ? 'آخر محاولة دخول فاشلة' : 'Latest Failed Attempt'}</div>
                          <div className="text-xs font-semibold mt-1.5 text-slate-800 dark:text-slate-200 truncate">
                            {securitySummary.recentFailedLogins[0]
                              ? `${securitySummary.recentFailedLogins[0].actorEmail} · ${new Date(
                                  securitySummary.recentFailedLogins[0].createdAt
                                ).toLocaleTimeString()}`
                              : isAr
                              ? 'لا توجد محاولات مشبوهة'
                              : 'None recorded'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {dbLoading && !dbHealth ? (
                    <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                      {isAr ? 'جاري فحص حالة قاعدة البيانات...' : 'Inspecting database health...'}
                    </div>
                  ) : dbHealth ? (
                    <>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">{isAr ? 'حجم قاعدة البيانات' : 'Database File Size'}</div>
                          <div className="text-2xl font-bold tabular-nums mt-1">
                            {(dbHealth.dbFileBytes / 1024).toFixed(1)} KB
                          </div>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">{isAr ? 'الملفات والصور المرفوعة' : 'Uploaded Assets'}</div>
                          <div className="text-2xl font-bold tabular-nums mt-1">
                            {dbHealth.uploadsCount} ({(dbHealth.uploadsBytes / 1024).toFixed(1)} KB)
                          </div>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">{isAr ? 'النسخ الاحتياطية على الخادم' : 'Server Snapshots'}</div>
                          <div className="text-2xl font-bold tabular-nums mt-1">{dbHealth.backups.length}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-xs text-slate-500">{isAr ? 'وضع التخزين المتزامن' : 'Persistence Mode'}</div>
                          <div className={`text-sm font-bold mt-2 ${dbHealth.supabaseConfigured ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-700 dark:text-blue-400'}`}>
                            {dbHealth.supabaseConfigured
                              ? isAr
                                ? 'Supabase متصل + حفظ محلي فوري'
                                : 'Supabase Connected + Local Atomic'
                              : isAr
                                ? 'تخزين محلي محصّن (.data)'
                                : 'Local Atomic Persistence'}
                          </div>
                        </div>
                      </div>

                      {/* Cloud Infrastructure & Production Readiness */}
                      {dbHealth.cloudReadiness && (
                        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <Cloud className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                              <div>
                                <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                                  {isAr ? 'جاهزية البنية السحابية والمزامنة الإنتاجية' : 'Cloud Infrastructure & Production Readiness'}
                                </h2>
                                <p className="text-xs text-slate-500">
                                  {isAr
                                    ? 'ربط Supabase Storage & PostgreSQL، التحقق عبر JWKS ES256، ومفاتيح Secret/Publishable الحديثة.'
                                    : 'Supabase storage & PostgreSQL verification, ES256 JWKS auth checks, and cloud snapshot sync.'}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={handleVerifySupabase}
                                disabled={dbBusy !== null || !dbHealth.cloudReadiness.supabaseConfigured}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                                <span>{dbBusy === 'verify_cloud' ? '...' : isAr ? 'فحص الجداول والحاويات الحية' : 'Verify Live Cloud'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreTarget({ type: 'cloud_pull' })}
                                disabled={dbBusy !== null || !dbHealth.cloudReadiness.supabaseConfigured}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{isAr ? 'سحب واستعادة من السحابة' : 'Pull Cloud Snapshot'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleSyncSupabase}
                                disabled={dbBusy !== null || !dbHealth.cloudReadiness.supabaseConfigured}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-800 text-white disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${dbBusy === 'sync' ? 'animate-spin' : ''}`} />
                                <span>{isAr ? 'مزامنة السحابة الآن (Supabase Sync)' : 'Sync Cloud Now'}</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                              <div className="text-slate-500">{isAr ? 'Supabase قاعدة وتخزين' : 'Supabase DB & Storage'}</div>
                              <div className={`font-bold ${dbHealth.cloudReadiness.supabaseConfigured ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                {dbHealth.cloudReadiness.supabaseConfigured
                                  ? dbHealth.cloudReadiness.supabaseBucketsReady
                                    ? isAr ? 'مربوط · الحاويات الخاصة جاهزة' : 'Connected · Private Buckets Ready'
                                    : isAr ? 'مربوط · جاهز للمزامنة الأولى' : 'Connected · Ready for Initial Sync'
                                  : isAr ? 'غير مهيأ (تخزين محلي فقط)' : 'Not Configured (Local Mode)'}
                              </div>
                              {dbHealth.cloudReadiness.supabaseKeyFormat && dbHealth.cloudReadiness.supabaseKeyFormat !== 'none' && (
                                <div className="text-xs font-mono text-slate-500">
                                  {dbHealth.cloudReadiness.supabaseKeyFormat === 'modern_secret'
                                    ? 'Key: sb_secret_* + JWKS'
                                    : 'Key: service_role'}
                                </div>
                              )}
                            </div>

                            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                              <div className="text-slate-500">{isAr ? 'مفتاح توقيع الجلسات' : 'SESSION_SECRET'}</div>
                              <div className={`font-bold ${dbHealth.cloudReadiness.sessionSecretProdReady ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                {dbHealth.cloudReadiness.sessionSecretSource === 'env'
                                  ? dbHealth.cloudReadiness.sessionSecretProdReady
                                    ? isAr ? 'متغير بيئة قوي (إنتاجي)' : 'Strong Env Secret (Production)'
                                    : isAr ? 'أقل من 32 محرفاً — يوصى بتطويله' : 'Env Secret < 32 chars'
                                  : isAr ? 'ملف محلي — أضف SESSION_SECRET للنشر' : 'Local Fallback — Set Env Secret'}
                              </div>
                            </div>

                            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                              <div className="text-slate-500">{isAr ? 'خدمة البريد التلقائي (OTP)' : 'Transactional Email'}</div>
                              <div className={`font-bold ${dbHealth.cloudReadiness.mailerConfigured ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                {dbHealth.cloudReadiness.mailerConfigured
                                  ? `${isAr ? 'مفعّل عبر' : 'Active via'} ${dbHealth.cloudReadiness.mailerProvider.toUpperCase()}`
                                  : isAr ? 'غير مربوط (أضف RESEND / BREVO)' : 'Not Configured'}
                              </div>
                            </div>

                            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                              <div className="text-slate-500">{isAr ? 'آخر مزامنة سحابية' : 'Last Cloud Sync'}</div>
                              <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                {dbHealth.cloudReadiness.lastCloudSyncAt
                                  ? new Date(dbHealth.cloudReadiness.lastCloudSyncAt).toLocaleString()
                                  : isAr ? 'لم تُنفذ مزامنة بعد' : 'No sync yet'}
                              </div>
                              {dbHealth.cloudReadiness.lastCloudSyncError && (
                                <div className="text-xs text-red-600 dark:text-red-400 truncate" title={dbHealth.cloudReadiness.lastCloudSyncError}>
                                  {dbHealth.cloudReadiness.lastCloudSyncError}
                                </div>
                              )}
                            </div>
                          </div>

                          {cloudVerifyReport && (
                            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {isAr ? 'نتيجة الفحص المباشر لبنية Supabase' : 'Live Supabase Diagnostic Report'}
                                </div>
                                <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                                  <span className={cloudVerifyReport.jwksReachable ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                                    JWKS: {cloudVerifyReport.jwksReachable ? cloudVerifyReport.jwksAlgorithms.join('/') || 'OK' : 'FAIL'}
                                  </span>
                                  {cloudVerifyReport.buckets.map((b) => (
                                    <span
                                      key={b.id}
                                      className={b.exists && b.isPrivate ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}
                                    >
                                      {b.id}: {b.exists ? (b.isPrivate ? 'private' : 'PUBLIC!') : 'missing'}
                                    </span>
                                  ))}
                                  <span className="text-slate-500">
                                    {cloudVerifyReport.snapshotPresent && cloudVerifyReport.snapshotUpdatedAt
                                      ? `${isAr ? 'لقطة سحابية:' : 'Cloud Snapshot:'} ${new Date(cloudVerifyReport.snapshotUpdatedAt).toLocaleTimeString()}`
                                      : isAr ? 'لا توجد لقطة سحابية بعد' : 'No cloud snapshot yet'}
                                  </span>
                                </div>
                              </div>
                              {cloudVerifyReport.tables.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 tabular-nums">
                                  {cloudVerifyReport.tables.map((t) => (
                                    <div
                                      key={t.table}
                                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1.5"
                                    >
                                      <span className="font-mono text-xs truncate text-slate-700 dark:text-slate-300">{t.table}</span>
                                      <span className={`font-bold text-xs ${t.accessible ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {t.accessible ? (t.count ?? 'OK') : 'ERR'}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                          <h2 className="text-sm font-bold">{isAr ? 'توزيع السجلات والجداول' : 'Collection Counts'}</h2>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                            {(
                              [
                                ['users', isAr ? 'المستخدمون' : 'Users'],
                                ['exams', isAr ? 'مجلدات الامتحانات' : 'Exams'],
                                ['questionBanks', isAr ? 'بنوك الأسئلة' : 'Question Banks'],
                                ['questions', isAr ? 'الأسئلة' : 'Questions'],
                                ['versions', isAr ? 'النماذج المولّدة' : 'Versions'],
                                ['submissions', isAr ? 'أوراق التصحيح' : 'Submissions'],
                                ['geometryShapes', isAr ? 'أشكال الهندسة' : 'Geometry Shapes'],
                                ['physicsShapes', isAr ? 'مخططات الفيزياء' : 'Physics Diagrams'],
                                ['chemistryShapes', isAr ? 'تراكيب الكيمياء' : 'Chemistry Structures'],
                                ['algebraShapes', isAr ? 'رسوم الجبر والتفاضل' : 'Algebra & Calculus Graphs'],
                                ['customTemplates', isAr ? 'القوالب المخصصة' : 'Custom Templates'],
                                ['libraries', isAr ? 'المكتبات' : 'Libraries'],
                                ['plans', isAr ? 'الباقات' : 'Plans'],
                                ['purchases', isAr ? 'الفواتير' : 'Purchases'],
                                ['auditLogs', isAr ? 'سجلات التدقيق' : 'Audit Logs'],
                                ['bannedDevices', isAr ? 'الأجهزة المحظورة' : 'Banned Devices'],
                                ['threatEvents', isAr ? 'حوادث الأمن' : 'Security Events'],
                              ] as Array<[keyof DatabaseHealthReport['collections'], string]>
                            ).map(([key, label]) => (
                              <div key={key} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                <span className="text-slate-500">{label}</span>
                                <span className="font-bold tabular-nums">{dbHealth.collections[key] ?? 0}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                          <div className="space-y-2">
                            <h2 className="text-sm font-bold">{isAr ? 'مؤشرات سلامة الروابط والتكامل' : 'Referential Integrity Checks'}</h2>
                            <div className="space-y-2 text-xs">
                              {(
                                [
                                  ['orphanedExamQuestions', isAr ? 'أسئلة مرتبطة بمجلد محذوف' : 'Orphaned Exam Questions'],
                                  ['orphanedBankQuestions', isAr ? 'أسئلة مرتبطة ببنك محذوف' : 'Orphaned Bank Questions'],
                                  ['orphanedVersions', isAr ? 'نماذج مرتبطة بامتحان محذوف' : 'Orphaned Versions'],
                                  ['orphanedSubmissions', isAr ? 'إجابات OMR بدون امتحان' : 'Orphaned OMR Submissions'],
                                  ['usersMissingSessionVersion', isAr ? 'حسابات تفتقر لختم الجلسة' : 'Accounts Missing Session Stamp'],
                                  ['untrackedUploadAssets', isAr ? 'ملفات مرفوعة غير مرتبطة بسجل' : 'Untracked Upload Assets'],
                                ] as Array<[keyof DatabaseHealthReport['integrity'], string]>
                              ).map(([key, label]) => {
                                const count = dbHealth.integrity[key] ?? 0;
                                return (
                                  <div key={key} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                    <span className="text-slate-600 dark:text-slate-300">{label}</span>
                                    <span className={`font-bold tabular-nums ${count === 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                                      {count === 0 ? (isAr ? 'سليم (0)' : 'Clean (0)') : count}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {isAr ? 'جاهزية مخطط Supabase السحابي (29 جدولاً + RLS)' : 'Supabase Cloud Schema Readiness (29 Tables + RLS)'}
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                <span className="text-slate-500">{isAr ? 'جداول معزولة بـ RLS:' : 'RLS-Isolated Tables:'}</span>{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">29 / 29</strong>
                              </div>
                              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                <span className="text-slate-500">{isAr ? 'حاويات Storage الخاصة:' : 'Private Buckets:'}</span>{' '}
                                <strong className="font-mono">teacher-ids · exam-assets</strong>
                              </div>
                              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                <span className="text-slate-500">{isAr ? 'أوراق بانتظار المقالي:' : 'Pending Essay Papers:'}</span>{' '}
                                <strong className="text-amber-700 dark:text-amber-400">{dbHealth.omrSummary?.pendingManualEssay ?? 0}</strong>
                              </div>
                              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                                <span className="text-slate-500">{isAr ? 'أوراق OMR روجع فيها X:' : 'X-Flagged Papers:'}</span>{' '}
                                <strong>{dbHealth.omrSummary?.flaggedSubmissions ?? 0}</strong>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                          {isAr ? 'أرشيف النسخ الاحتياطية على الخادم' : 'Server Backup Snapshots'}
                        </div>
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-800/70">
                            <tr>
                              <th className="p-3 text-start">{isAr ? 'اسم الملف' : 'Snapshot File'}</th>
                              <th className="p-3 text-start">{isAr ? 'الحجم' : 'Size'}</th>
                              <th className="p-3 text-start">{isAr ? 'التاريخ' : 'Created'}</th>
                              <th className="p-3 text-end">{isAr ? 'الإجراءات' : 'Actions'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                            {dbHealth.backups.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="p-6 text-center text-slate-500">
                                  {isAr ? 'لا توجد نسخ احتياطية محفوظة بعد.' : 'No server backups created yet.'}
                                </td>
                              </tr>
                            ) : (
                              dbHealth.backups.map((b) => (
                                <tr key={b.filename}>
                                  <td className="p-3 font-mono">{b.filename}</td>
                                  <td className="p-3">{(b.sizeBytes / 1024).toFixed(1)} KB</td>
                                  <td className="p-3 text-slate-500 whitespace-nowrap">{new Date(b.createdAt).toLocaleString()}</td>
                                  <td className="p-3 text-end">
                                    <div className="inline-flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDownloadDbFile(
                                            `/api/admin/database/backups/${encodeURIComponent(b.filename)}`,
                                            b.filename
                                          )
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>{isAr ? 'تنزيل' : 'Download'}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmRestoreTarget({ type: 'backup', filename: b.filename })}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 whitespace-nowrap shrink-0"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>{isAr ? 'استعادة' : 'Restore'}</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : null}
                </div>
              )}

              {/* AUDIT LOGS & ACTIVE SECURITY SHIELD */}
              {view === 'audit' && (() => {
                const bannedDevices = securitySummary?.bannedDevices || [];
                const threatEvents = securitySummary?.threatEvents || [];
                const filteredLogs = auditLogs.filter((l) => {
                  if (auditCategory !== 'all') {
                    if (auditCategory === 'DB') {
                      if (!l.action.includes('_DB_')) return false;
                    } else if (!l.action.startsWith(auditCategory)) {
                      return false;
                    }
                  }
                  if (auditSearch.trim()) {
                    return `${l.actorEmail} ${l.action} ${l.details}`
                      .toLowerCase()
                      .includes(auditSearch.trim().toLowerCase());
                  }
                  return true;
                });
                return (
                <div className="space-y-6">
                  {/* Flagship Active Security Shield & Intrusion Radar */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-950 text-white p-6 shadow-xl space-y-5 relative overflow-hidden">
                    <div className="absolute inset-0 bg-blueprint-grid opacity-15 pointer-events-none" />
                    <div className="relative flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-red-500/20 border border-red-500/40 text-xs font-bold text-red-200">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>{isAr ? 'نظام الرصد المتقدم ومنع السرقة' : 'Multi-Layer Intrusion Defense & Device Banning'}</span>
                        </div>
                        <h1 className="font-display text-2xl font-extrabold text-white">
                          {isAr ? 'درع الحماية النشط، حظر الأجهزة، وسجل التدقيق' : 'Active Security Shield, Device Banning & Audit Console'}
                        </h1>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => loadSecuritySummary()}
                          disabled={securityBusy}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${securityBusy ? 'animate-spin' : ''}`} />
                          <span>{isAr ? 'تحديث الرادار' : 'Refresh Radar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRevokeAllModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600/90 hover:bg-red-600 text-xs font-bold text-white transition-colors whitespace-nowrap"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>{isAr ? 'إنهاء كافة جلسات المعلمين' : 'Revoke All Sessions'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-slate-400">{isAr ? 'الأجهزة المحظورة حالياً' : 'Active Device Bans'}</div>
                        <div className="text-2xl font-extrabold tabular-nums text-red-400 mt-1">
                          {securitySummary?.activeBanCount ?? bannedDevices.length}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-slate-400">{isAr ? 'محاولات اختراق تم صدها' : 'Blocked Intrusion Requests'}</div>
                        <div className="text-2xl font-extrabold tabular-nums text-amber-300 mt-1">
                          {securitySummary?.totalBlockedAttempts ?? 0}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-slate-400">{isAr ? 'أحداث تهديد مرصودة' : 'Threat Telemetry Events'}</div>
                        <div className="text-2xl font-extrabold tabular-nums text-indigo-300 mt-1">
                          {threatEvents.length}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                        <div className="text-slate-400">{isAr ? 'دخول فاشل (24 ساعة)' : 'Failed Logins (24h)'}</div>
                        <div className="text-2xl font-extrabold tabular-nums text-emerald-300 mt-1">
                          {securitySummary?.failed24hCount ?? 0}
                        </div>
                      </div>
                    </div>

                    {/* Manual Device / IP Ban Form */}
                    <form onSubmit={handleManualBanDevice} className="relative p-4 rounded-xl bg-slate-900/90 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                      <div className="md:col-span-4 space-y-1">
                        <label className="text-xs font-semibold text-slate-300 block">
                          {isAr ? 'معرّف الجهاز (Device ID) أو عنوان IP *' : 'Device ID or IP Address *'}
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          required
                          value={banTargetInput}
                          onChange={(e) => setBanTargetInput(e.target.value)}
                          placeholder={isAr ? 'مثال: dev_a1b2c3... أو 192.168.1.50' : 'e.g. dev_a1b2c3... or 203.0.113.5'}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono placeholder:text-slate-500"
                        />
                      </div>
                      <div className="md:col-span-4 space-y-1">
                        <label className="text-xs font-semibold text-slate-300 block">
                          {isAr ? 'سبب الحظر (يظهر للجهاز المحظور)' : 'Ban Reason (Displayed to Blocked Device)'}
                        </label>
                        <input
                          type="text"
                          value={banReasonInput}
                          onChange={(e) => setBanReasonInput(e.target.value)}
                          placeholder={isAr ? 'محاولة سرقة محتوى أو سحب بيانات غير مصرح' : 'Unauthorized scraping / theft attempt'}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-xs font-semibold text-slate-300 block">
                          {isAr ? 'مدة الحظر' : 'Duration'}
                        </label>
                        <select
                          value={banDurationHours}
                          onChange={(e) => setBanDurationHours(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value={0}>{isAr ? 'حظر دائم' : 'Permanent'}</option>
                          <option value={24}>{isAr ? '24 ساعة' : '24 Hours'}</option>
                          <option value={168}>{isAr ? '7 أيام' : '7 Days'}</option>
                        </select>
                      </div>
                      <div className="md:col-span-2 flex items-end">
                        <button
                          type="submit"
                          disabled={securityBusy}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold disabled:opacity-60 whitespace-nowrap"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حظر الجهاز' : 'Ban Device'}</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Banned Devices Registry + Live Threat Telemetry */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
                          <Ban className="w-4 h-4 text-red-600" />
                          <span>{isAr ? `سجل الأجهزة المحظورة (${bannedDevices.length})` : `Banned Devices Registry (${bannedDevices.length})`}</span>
                        </div>
                      </div>
                      <div className="overflow-x-auto max-h-80">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-800/70 sticky top-0">
                            <tr>
                              <th className="p-3 text-start">{isAr ? 'الجهاز / IP' : 'Device / IP'}</th>
                              <th className="p-3 text-start">{isAr ? 'السبب والتصنيف' : 'Trigger & Reason'}</th>
                              <th className="p-3 text-start">{isAr ? 'الصدّ / الصلاحية' : 'Blocked / Expiry'}</th>
                              <th className="p-3 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                            {bannedDevices.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="p-6 text-center text-slate-500">
                                  {isAr ? 'لا توجد أجهزة محظورة حالياً — المنصة مؤمّنة بالكامل.' : 'No banned devices currently.'}
                                </td>
                              </tr>
                            ) : (
                              bannedDevices.map((b) => (
                                <tr key={b.id}>
                                  <td className="p-3 font-mono">
                                    <div className="font-bold text-slate-900 dark:text-white">{b.deviceId}</div>
                                    <div className="text-xs text-slate-500">{b.ipAddress}</div>
                                  </td>
                                  <td className="p-3">
                                    <span className="inline-block px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-mono text-xs font-bold">
                                      {b.triggerCategory}
                                    </span>
                                    <div className="text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{b.reason}</div>
                                  </td>
                                  <td className="p-3 whitespace-nowrap">
                                    <div className="font-bold text-red-600 dark:text-red-400">
                                      {b.blockedAttemptsCount} {isAr ? 'محاولة مرفوضة' : 'blocked'}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {b.expiresAt ? new Date(b.expiresAt).toLocaleString() : isAr ? 'حظر دائم' : 'Permanent'}
                                    </div>
                                  </td>
                                  <td className="p-3 text-end">
                                    <button
                                      type="button"
                                      disabled={securityBusy}
                                      onClick={() => handleUnbanDevice(b.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-semibold whitespace-nowrap"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>{isAr ? 'رفع الحظر' : 'Unban'}</span>
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
                          <Activity className="w-4 h-4 text-amber-600" />
                          <span>{isAr ? `رادار التهديدات الحية (${threatEvents.length})` : `Live Threat Feed (${threatEvents.length})`}</span>
                        </div>
                        {threatEvents.length > 0 && (
                          <button
                            type="button"
                            disabled={securityBusy}
                            onClick={handleClearThreats}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {isAr ? 'مسح السجل' : 'Clear Feed'}
                          </button>
                        )}
                      </div>
                      <div className="overflow-x-auto max-h-80">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-800/70 sticky top-0">
                            <tr>
                              <th className="p-3 text-start">{isAr ? 'الخطورة والتصنيف' : 'Severity & Type'}</th>
                              <th className="p-3 text-start">{isAr ? 'المصدر والمسار' : 'Source & Path'}</th>
                              <th className="p-3 text-end">{isAr ? 'الاستجابة' : 'Response'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                            {threatEvents.length === 0 ? (
                              <tr>
                                <td colSpan={3} className="p-6 text-center text-slate-500">
                                  {isAr ? 'لم يتم رصد محاولات اختراق أو سرقة حديثة.' : 'No threat events logged.'}
                                </td>
                              </tr>
                            ) : (
                              threatEvents.map((ev) => (
                                <tr key={ev.id}>
                                  <td className="p-3">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-xs font-bold uppercase ${
                                          ev.severity === 'critical'
                                            ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                                            : ev.severity === 'high'
                                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                            : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                        }`}
                                      >
                                        {ev.severity} (+{ev.pointsAdded})
                                      </span>
                                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{ev.category}</span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">{ev.details}</div>
                                  </td>
                                  <td className="p-3 font-mono text-xs">
                                    <div className="text-slate-900 dark:text-white">{ev.deviceId}</div>
                                    <div className="text-slate-500">
                                      {ev.ipAddress} · {ev.method} {ev.path}
                                    </div>
                                    {ev.actorEmail && <div className="text-indigo-600 dark:text-indigo-400">{ev.actorEmail}</div>}
                                  </td>
                                  <td className="p-3 text-end whitespace-nowrap space-y-1">
                                    <div>
                                      <span
                                        className={`inline-block px-2 py-0.5 rounded font-mono text-xs font-bold ${
                                          ev.actionTaken === 'device_banned'
                                            ? 'bg-red-600 text-white'
                                            : ev.actionTaken === 'terminated_session'
                                            ? 'bg-amber-600 text-white'
                                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                        }`}
                                      >
                                        {ev.actionTaken}
                                      </span>
                                    </div>
                                    {ev.actionTaken !== 'device_banned' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setBanTargetInput(ev.deviceId);
                                          setBanReasonInput(ev.details);
                                        }}
                                        className="text-xs text-red-600 dark:text-red-400 hover:underline font-semibold"
                                      >
                                        {isAr ? 'تحديد للحظر' : 'Target for Ban'}
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <h2 className="text-lg font-bold">{isAr ? 'سجل التدقيق الإداري الكامل' : 'Full Administrative Audit Logs'}</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={auditCategory}
                        onChange={(e) => setAuditCategory(e.target.value as typeof auditCategory)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="all">{isAr ? 'كل الفئات' : 'All Categories'}</option>
                        <option value="AUTH">{isAr ? 'المصادقة والدخول' : 'Authentication'}</option>
                        <option value="ADMIN">{isAr ? 'إجراءات الإدارة' : 'Admin Actions'}</option>
                        <option value="TEACHER">{isAr ? 'عمليات المعلمين' : 'Teacher Actions'}</option>
                        <option value="EXAM">{isAr ? 'الامتحانات والنماذج' : 'Exams & Versions'}</option>
                        <option value="DB">{isAr ? 'قواعد البيانات والنسخ' : 'Database & Backups'}</option>
                      </select>
                      <input
                        type="text"
                        value={auditSearch}
                        onChange={(e) => setAuditSearch(e.target.value)}
                        placeholder={isAr ? 'تصفية السجل...' : 'Filter logs...'}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          exportCsv(
                            'exam-store-audit-logs.csv',
                            ['Timestamp', 'Actor', 'Action', 'Details'],
                            filteredLogs.map((l) => [l.createdAt, l.actorEmail, l.action, l.details])
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>CSV</span>
                      </button>
                    </div>
                  </div>
                  {/* Global Paper Seal & QR Verification Console */}
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                        <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                        <span>{isAr ? 'مركز التحقق الإداري من أختام الأوراق ورموز QR' : 'Platform-Wide Paper Seal & QR Verification'}</span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {isAr ? 'تحقق من أصالة أي نسخة امتحان أو بذرة عبر جميع حسابات المعلمين' : 'Verify authenticity of any saved form or seed across all teacher accounts'}
                      </span>
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!sealQrInput.trim() && !sealSeedInput.trim()) return;
                        setSealBusy(true);
                        try {
                          const res = await apiFetch<NonNullable<typeof sealResult>>('/api/security/verify-paper', {
                            method: 'POST',
                            body: JSON.stringify({
                              qrPayload: sealQrInput.trim() || undefined,
                              seed: sealSeedInput.trim() ? Number(sealSeedInput.trim()) : undefined,
                            }),
                          });
                          setSealResult(res);
                          loadAdminData();
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Verification failed', 'error');
                        } finally {
                          setSealBusy(false);
                        }
                      }}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs"
                    >
                      <input
                        type="text"
                        dir="ltr"
                        value={sealQrInput}
                        onChange={(e) => setSealQrInput(e.target.value)}
                        placeholder={isAr ? 'الصق حمولة QR JSON الكاملة {"examId":...,"seed":...,"fp":...}' : 'Paste full QR JSON payload {"examId":...,"seed":...,"fp":...}'}
                        className="md:col-span-7 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={sealSeedInput}
                        onChange={(e) => setSealSeedInput(e.target.value)}
                        placeholder={isAr ? 'أو رقم البذرة (Seed)' : 'Or numeric Seed'}
                        className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums"
                      />
                      <button
                        type="submit"
                        disabled={sealBusy}
                        className="md:col-span-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        {sealBusy ? '...' : isAr ? 'فحص الختم' : 'Verify Seal'}
                      </button>
                    </form>
                    {sealResult && (
                      <div
                        className={`p-3 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          sealResult.valid
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                            : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold">{isAr ? sealResult.messageAr : sealResult.messageEn}</div>
                          {sealResult.examTitle && (
                            <div className="text-xs opacity-90 tabular-nums">
                              {sealResult.examTitle} · {isAr ? 'نموذج' : 'Form'} ({sealResult.versionLabel}) · #{sealResult.seed} ·{' '}
                              {sealResult.isLocked ? (isAr ? 'مقفل ومختوم' : 'Sealed & Locked') : (isAr ? 'مفتوح' : 'Unlocked')}
                            </div>
                          )}
                        </div>
                        {sealResult.integrityDigest && (
                          <span className="font-mono text-xs px-2 py-1 rounded bg-white/80 dark:bg-slate-900/80 border border-current/20">
                            {sealResult.integrityDigest}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70">
                        <tr>
                          <th className="p-3 text-start">{isAr ? 'الوقت' : 'Timestamp'}</th>
                          <th className="p-3 text-start">{isAr ? 'المنفّذ' : 'Actor'}</th>
                          <th className="p-3 text-start">{isAr ? 'الإجراء' : 'Action'}</th>
                          <th className="p-3 text-start">{isAr ? 'التفاصيل' : 'Details'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                        {filteredLogs.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-6 text-center text-slate-500">
                              {isAr ? 'لا توجد سجلات مطابقة للتصفية.' : 'No matching audit entries.'}
                            </td>
                          </tr>
                        ) : (
                          filteredLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="p-3 font-mono text-slate-500 whitespace-nowrap">
                                {new Date(log.createdAt).toLocaleString()}
                              </td>
                              <td className="p-3">{log.actorEmail}</td>
                              <td className="p-3 font-mono font-semibold">{log.action}</td>
                              <td className="p-3">{log.details}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
                );
              })()}

              {/* ADD-ON LIBRARIES MANAGEMENT */}
              {view === 'libraries' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-bold">
                        {isAr ? 'إدارة متجر المكتبات والإضافات التخصصية' : 'Add-on Libraries Marketplace Control'}
                      </h1>
                      <p className="text-sm text-slate-500 mt-1">
                        {pickDialect(
                          dialect,
                          'فعّل أو عطّل أي مكتبة تخصصية، وحدد شمولها في الباقات أو تسعيرها المستقل، وعدّل دليل الاستخدام الظاهر للمعلمين.',
                          'شغّل أو اخفي أي مكتبة وحدد سعرها أو شمولها في الباقة وعدّل شرحها للمعلمين.',
                          'Enable or disable specialized libraries, configure plan inclusion or pricing, and review educator installs.'
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNewLibOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>{isAr ? 'إضافة مكتبة جديدة' : 'Add Library'}</span>
                    </button>
                  </div>

                  {newLibOpen && (
                    <form onSubmit={handleCreateLibrary} className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-800 space-y-4 text-xs">
                      <div className="font-bold text-sm">{isAr ? 'إضافة مكتبة تخصصية جديدة للمتجر' : 'Add New Catalog Library'}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <label className="space-y-1">
                          <span>{isAr ? 'المعرّف التقني (Slug) *' : 'Slug *'}</span>
                          <input
                            type="text"
                            dir="ltr"
                            required
                            placeholder="algebra_matrices"
                            value={newLibDraft.slug}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, slug: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'الاسم بالعربية *' : 'Arabic Name *'}</span>
                          <input
                            type="text"
                            required
                            value={newLibDraft.nameAr}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, nameAr: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'الاسم بالإنجليزية *' : 'English Name *'}</span>
                          <input
                            type="text"
                            dir="ltr"
                            required
                            value={newLibDraft.nameEn}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, nameEn: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'التصنيف' : 'Category'}</span>
                          <select
                            value={newLibDraft.category}
                            onChange={(e) =>
                              setNewLibDraft((d) => ({
                                ...d,
                                category: e.target.value as 'math' | 'science' | 'languages' | 'publishing',
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="math">{isAr ? 'الرياضيات والهندسة' : 'Mathematics'}</option>
                            <option value="science">{isAr ? 'العلوم' : 'Sciences'}</option>
                            <option value="languages">{isAr ? 'اللغات' : 'Languages'}</option>
                            <option value="publishing">{isAr ? 'النشر والطباعة' : 'Publishing'}</option>
                          </select>
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span>{isAr ? 'وصف تعريفي قصير (عربي)' : 'Tagline (Arabic)'}</span>
                          <input
                            type="text"
                            value={newLibDraft.taglineAr}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, taglineAr: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'السعر الشهري ($)' : 'Monthly Price ($)'}</span>
                          <input
                            type="number"
                            min={0}
                            value={newLibDraft.priceMonthly}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, priceMonthly: Number(e.target.value) }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span>{isAr ? 'الإصدار' : 'Version'}</span>
                          <input
                            type="text"
                            dir="ltr"
                            value={newLibDraft.version}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, version: e.target.value }))}
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newLibDraft.isAvailable}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, isAvailable: e.target.checked }))}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{isAr ? 'نشر وإتاحة فورية' : 'Publish Immediately'}</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newLibDraft.isFree}
                            onChange={(e) => setNewLibDraft((d) => ({ ...d, isFree: e.target.checked }))}
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>{pickDialect(dialect, 'مشمولة بدون رسوم إضافية', 'مشمولة في الباقة', 'Included in Plan')}</span>
                        </label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setNewLibOpen(false)}
                          className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button type="submit" className="px-4 py-1.5 rounded bg-blue-700 text-white font-semibold">
                          {isAr ? 'إضافة المكتبة' : 'Create Library'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {libraries.map((lib) => {
                      const installCount = libraryInstallCounts[lib.slug] || 0;
                      return (
                        <div
                          key={lib.id}
                          className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h2 className="text-base font-bold text-slate-950 dark:text-white">
                                {isAr ? lib.nameAr : lib.nameEn}
                              </h2>
                              <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                {lib.slug} · v{lib.version} ·{' '}
                                <strong className="text-blue-700 dark:text-blue-400">
                                  {installCount} {isAr ? 'معلم مثبّت' : 'installs'}
                                </strong>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-0.5 text-xs font-bold whitespace-nowrap shrink-0 tabular-nums">
                              <span
                                className={
                                  lib.isAvailable
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                {lib.isAvailable ? (isAr ? 'متاحة في المتجر' : 'Published') : isAr ? 'مخفية / قيد التجهيز' : 'Disabled'}
                              </span>
                              <span className={lib.isFree ? 'text-slate-500' : 'text-amber-700 dark:text-amber-400'}>
                                {lib.isFree ? pickDialect(dialect, 'مشمولة', 'مشمولة', 'Included') : `$${lib.priceMonthly}/mo`}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <label className="flex items-center gap-2 font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={lib.isAvailable}
                                onChange={(e) =>
                                  setLibraries((prev) =>
                                    prev.map((item) =>
                                      item.id === lib.id ? { ...item, isAvailable: e.target.checked } : item
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-blue-700"
                              />
                              <span>{pickDialect(dialect, 'متاحة للتثبيت الآن', 'ظاهرة للمعلمين', 'Available to Teachers')}</span>
                            </label>
                            <label className="flex items-center gap-2 font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={lib.isFree}
                                onChange={(e) =>
                                  setLibraries((prev) =>
                                    prev.map((item) =>
                                      item.id === lib.id ? { ...item, isFree: e.target.checked } : item
                                    )
                                  )
                                }
                                className="w-4 h-4 accent-blue-700"
                              />
                              <span>{pickDialect(dialect, 'مشمولة في الحسابات', 'مشمولة بالباقة', 'Included Add-on')}</span>
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <label className="space-y-1">
                              <span>{isAr ? 'السعر الشهري ($)' : 'Monthly Price ($)'}</span>
                              <input
                                type="number"
                                min={0}
                                value={lib.priceMonthly}
                                onChange={(e) =>
                                  setLibraries((prev) =>
                                    prev.map((item) =>
                                      item.id === lib.id ? { ...item, priceMonthly: Number(e.target.value) } : item
                                    )
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                              />
                            </label>
                            <label className="space-y-1">
                              <span>{isAr ? 'الفئة المستهدفة' : 'Target Audience'}</span>
                              <input
                                type="text"
                                value={lib.targetAudienceAr}
                                onChange={(e) =>
                                  setLibraries((prev) =>
                                    prev.map((item) =>
                                      item.id === lib.id ? { ...item, targetAudienceAr: e.target.value } : item
                                    )
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            </label>
                          </div>

                          <label className="block space-y-1 text-xs">
                            <span>{isAr ? 'تنبيه ودليل الاستخدام قبل التثبيت' : 'Pre-Install Usage Notice'}</span>
                            <textarea
                              rows={2}
                              value={lib.usageGuideAr}
                              onChange={(e) =>
                                setLibraries((prev) =>
                                  prev.map((item) =>
                                    item.id === lib.id ? { ...item, usageGuideAr: e.target.value } : item
                                  )
                                )
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => handleUpdateLibrary(lib)}
                            className="w-full py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                          >
                            {isAr ? 'حفظ تعديلات المكتبة' : 'Save Library Changes'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SETTINGS */}
              {view === 'settings' && settings && (
                <div className="space-y-6 max-w-3xl">
                  {/* ADMIN PERSONAL ACCOUNT & PASSWORD SECURITY */}
                  <form
                    onSubmit={handleAdminCredentialsSubmit}
                    className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/70 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <KeyRound className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                        <div>
                          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                            {isAr ? 'حساب الإدارة وتغيير كلمة المرور الشخصية' : 'Administrator Account & Password Security'}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {isAr
                              ? 'تعديل البريد الإداري (غير .com) أو الاسم أو كلمة المرور في أي وقت مع إنهاء الجلسات القديمة تلقائياً.'
                              : 'Update your non-.com admin email, name, or password anytime with automatic session rotation.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleGenerateStrongAdminPassword}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-bold text-blue-800 dark:text-blue-300 hover:bg-blue-100"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isAr ? 'توليد كلمة مرور صعبة' : 'Generate Strong Password'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="font-semibold">{isAr ? 'اسم حساب الإدارة' : 'Admin Display Name'}</span>
                        <input
                          type="text"
                          required
                          value={adminCredName}
                          onChange={(e) => setAdminCredName(e.target.value)}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">
                          {isAr ? 'بريد الإدارة (بدون .com)' : 'Admin Email (non-.com)'}
                        </span>
                        <input
                          type="email"
                          required
                          dir="ltr"
                          value={adminCredEmail}
                          onChange={(e) => setAdminCredEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="font-semibold">
                          {isAr ? 'كلمة المرور الحالية * (مطلوبة للتأكيد)' : 'Current Password * (Required)'}
                        </span>
                        <div className="relative">
                          <input
                            type={adminShowPwds ? 'text' : 'password'}
                            required
                            dir="ltr"
                            value={adminCurrentPwd}
                            onChange={(e) => setAdminCurrentPwd(e.target.value)}
                            className="w-full ps-3 pe-9 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() => setAdminShowPwds((s) => !s)}
                            className="absolute inset-y-0 end-0 px-2.5 flex items-center text-slate-500"
                            aria-label="Toggle password visibility"
                          >
                            {adminShowPwds ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">
                          {isAr ? 'كلمة المرور الجديدة (12+ خانة مختلطة — اختياري)' : 'New Password (12+ mixed chars — optional)'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type={adminShowPwds ? 'text' : 'password'}
                            dir="ltr"
                            value={adminNewPwd}
                            onChange={(e) => setAdminNewPwd(e.target.value)}
                            placeholder={isAr ? 'اتركها فارغة لو لن تغيّر كلمة المرور' : 'Leave blank to keep current'}
                            className="flex-1 px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          {adminNewPwd && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(adminNewPwd);
                                  notify(isAr ? 'تم نسخ كلمة المرور الجديدة' : 'New password copied', 'success');
                                } catch {
                                  notify(isAr ? 'انسخها يدوياً' : 'Copy manually', 'error');
                                }
                              }}
                              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title={isAr ? 'نسخ' : 'Copy'}
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-slate-500">
                        {isAr
                          ? 'تلميح أمني: بعد التحديث تبقى جلستك الحالية مفتوحة وتُغلق أي جلسات قديمة تلقائياً.'
                          : 'Your current session stays active while all older tokens are invalidated.'}
                      </span>
                      <button
                        type="submit"
                        disabled={adminCredBusy}
                        className="px-5 py-2.5 text-xs font-bold rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-800 text-white disabled:opacity-60"
                      >
                        {adminCredBusy ? '...' : isAr ? 'حفظ وتحديث بيانات الإدارة' : 'Update Admin Credentials'}
                      </button>
                    </div>
                  </form>

                <form onSubmit={handleSaveSettings} className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <h1 className="text-xl font-bold">{isAr ? 'إعدادات المنصة العامة' : 'Platform Settings'}</h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold">{isAr ? 'اسم المنصة الرسمي' : 'Platform Name'}</span>
                      <input
                        type="text"
                        value={settings.platformName}
                        onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold">{isAr ? 'الباقة الافتراضية للحسابات الجديدة' : 'Default New Teacher Plan'}</span>
                      <select
                        value={settings.defaultPlanId}
                        onChange={(e) => setSettings({ ...settings, defaultPlanId: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {plans.map((p) => (
                          <option key={p.id} value={p.id}>
                            {isAr ? p.nameAr : p.nameEn}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.registrationOpen}
                      onChange={(e) => setSettings({ ...settings, registrationOpen: e.target.checked })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'فتح التسجيل للمعلمين الجدد' : 'Allow New Teacher Registrations'}</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.requireAdminApproval}
                      onChange={(e) => setSettings({ ...settings, requireAdminApproval: e.target.checked })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'إلزام موافقة الإدارة قبل دخول لوحة المعلم' : 'Require Admin Approval Before Dashboard Access'}</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.freeLaunchMode)}
                      onChange={(e) => setSettings({ ...settings, freeLaunchMode: e.target.checked })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>
                      {pickDialect(
                        dialect,
                        'وضع الإتاحة المفتوحة (إتاحة جميع الأدوات للحسابات المعتمدة)',
                        'وضع الإتاحة المفتوحة لكل الأدوات',
                        'Open Access Mode (Unlock All Labs)'
                      )}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.monetizationEnabled}
                      onChange={(e) => setSettings({ ...settings, monetizationEnabled: e.target.checked })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'تفعيل باقات الترقية المدفوعة' : 'Enable Paid Tier Upgrades'}</span>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold">
                      {isAr
                        ? `الفورمة الرسمية الافتراضية للمنصة (${ACADEMIC_PRESETS.length} شكلاً)`
                        : `Default Official Exam Form Preset (${ACADEMIC_PRESETS.length} Styles)`}
                    </span>
                    <select
                      value={settings.defaultPresetKey || 'arabic_school'}
                      onChange={(e) => setSettings({ ...settings, defaultPresetKey: e.target.value as AcademicPresetKey })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {ACADEMIC_PRESETS.map((preset) => (
                        <option key={preset.key} value={preset.key}>
                          {isAr ? preset.titleAr : preset.titleEn}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold">
                        {isAr ? 'نظام التصحيح الافتراضي للمنصة' : 'Default Paper Grading Mode'}
                      </span>
                      <select
                        value={settings.defaultPaperGradingMode || 'in_paper'}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            defaultPaperGradingMode: e.target.value as PaperGradingMode,
                          })
                        }
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="in_paper">
                          {isAr ? 'التصحيح في نفس الورقة (صناديق درجات وأسطر إجابة)' : 'In-Paper Grading (Answer Lines & Marks Grid)'}
                        </option>
                        <option value="external_sheet">
                          {isAr ? 'كراسة إجابة خارجية / ورقة أسئلة فقط' : 'External Answer Sheet / Questions Only'}
                        </option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold">{isAr ? 'سعر التصدير للامتحان الواحد ($)' : 'Pay-Per-Exam Price (USD)'}</span>
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={settings.payPerExamPrice ?? 2}
                        onChange={(e) => setSettings({ ...settings, payPerExamPrice: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold">{isAr ? 'شريط تنبيه عام (عربي - اختياري)' : 'Maintenance Banner (Arabic)'}</span>
                      <input
                        type="text"
                        value={settings.maintenanceBannerAr || ''}
                        onChange={(e) => setSettings({ ...settings, maintenanceBannerAr: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold">{isAr ? 'شريط تنبيه عام (إنجليزي - اختياري)' : 'Maintenance Banner (English)'}</span>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.maintenanceBannerEn || ''}
                        onChange={(e) => setSettings({ ...settings, maintenanceBannerEn: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                  </div>

                  <button type="submit" className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white">
                    {isAr ? 'حفظ الإعدادات' : 'Save Settings'}
                  </button>
                </form>
                </div>
              )}
            </div>
          )}
        </main>
        <PlatformFooter variant="compact" />
      </div>

      {/* ID PHOTO VERIFICATION LIGHTBOX */}
      {idPreviewUser && idPreviewUser.idImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIdPreviewUser(null)}
        >
          <div
            className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">{idPreviewUser.fullName}</div>
                <div className="text-xs text-slate-500">
                  {idPreviewUser.institution} · {idPreviewUser.phone} · {idPreviewUser.email}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIdZoom((z) => (z === 2 ? 1.5 : z === 1.5 ? 1 : 1))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={isAr ? 'تصغير' : 'Zoom out'}
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIdZoom((z) => (z === 1 ? 1.5 : 2))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={isAr ? 'تكبير' : 'Zoom in'}
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIdRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={isAr ? 'تدوير 90°' : 'Rotate 90°'}
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIdPreviewUser(null)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6 bg-slate-100 dark:bg-slate-950 flex items-center justify-center min-h-[340px]">
              <img
                src={idPreviewUser.idImageUrl}
                alt={idPreviewUser.fullName}
                style={{
                  transform: `scale(${idZoom}) rotate(${idRotation}deg)`,
                  transition: 'transform 150ms ease',
                }}
                className="max-h-[65vh] max-w-full object-contain rounded shadow"
              />
            </div>
          </div>
        </div>
      )}

      {/* INLINE CONFIRMATION MODAL FOR DATABASE RESTORE */}
      {confirmRestoreTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !dbBusy && setConfirmRestoreTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-bold text-base">
                  {isAr ? 'تأكيد استعادة قاعدة البيانات' : 'Confirm Database Restore'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? 'سيتم حفظ نسخة أمان فورية للبيانات الحالية تلقائياً قبل الاستبدال، مع الحفاظ على جلستك وكلمات المرور الحالية للحسابات القائمة.'
                    : 'A safety snapshot of the current database will be saved automatically before restoring, while preserving existing passwords and your admin access.'}
                </p>
                <div className="text-xs font-mono pt-1 text-slate-700 dark:text-slate-200">
                  {confirmRestoreTarget.type === 'cloud_pull'
                    ? isAr
                      ? 'Supabase: app_cloud_snapshots (primary)'
                      : 'Supabase: app_cloud_snapshots (primary)'
                    : confirmRestoreTarget.type === 'backup'
                    ? confirmRestoreTarget.filename
                    : confirmRestoreTarget.fileName}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={dbBusy === 'restore'}
                onClick={() => setConfirmRestoreTarget(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={dbBusy === 'restore'}
                onClick={handleConfirmRestore}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-700 hover:bg-amber-800 text-white"
              >
                {dbBusy === 'restore'
                  ? isAr
                    ? 'جاري الاستعادة...'
                    : 'Restoring...'
                  : isAr
                    ? 'تأكيد الاستعادة الآمنة'
                    : 'Confirm Safe Restore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK BAN REASON MODAL */}
      {bulkBanModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !bulkActionBusy && setBulkBanModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <Ban className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <h3 className="font-bold text-base">
                  {isAr ? `حظر ${selectedTeacherIds.length} حساب معلم` : `Ban ${selectedTeacherIds.length} Educator(s)`}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {isAr
                    ? 'سيتم حظر الحسابات المحددة وإنهاء جلساتها النشطة فوراً، مع حفظ بياناتها دون حذف.'
                    : 'Selected accounts will be banned and logged out immediately while preserving their data.'}
                </p>
              </div>
            </div>
            <input
              type="text"
              value={bulkBanReason}
              onChange={(e) => setBulkBanReason(e.target.value)}
              placeholder={isAr ? 'سبب الحظر ليظهر للمعلمين (اختياري)...' : 'Optional ban reason...'}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={bulkActionBusy}
                onClick={() => setBulkBanModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={bulkActionBusy}
                onClick={() => handleBulkTeacherStatus('banned', bulkBanReason)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white"
              >
                {bulkActionBusy ? '...' : isAr ? 'تأكيد الحظر الجماعي' : 'Confirm Bulk Ban'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FORCE LOGOUT ALL USERS CONFIRMATION MODAL */}
      {revokeAllModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !dbBusy && setRevokeAllModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-bold text-base">
                  {isAr ? 'تأكيد إنهاء كافة الجلسات النشطة' : 'Confirm Force Logout All Sessions'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? 'سيتم إبطال جميع رموز الدخول الحالية لحسابات المعلمين على كل الأجهزة وإلزامهم بتسجيل الدخول مجدداً، مع إبقاء جلستك الحالية آمنة.'
                    : 'All teacher session tokens across all devices will be invalidated immediately while your admin session remains active.'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={dbBusy === 'revoke_all'}
                onClick={() => setRevokeAllModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={dbBusy === 'revoke_all'}
                onClick={handleRevokeAllNonAdminSessions}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white"
              >
                {dbBusy === 'revoke_all' ? '...' : isAr ? 'إنهاء جميع الجلسات الآن' : 'Revoke All Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXPORT ENCRYPTED SNAPSHOT PASSPHRASE MODAL */}
      {encryptedExportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !dbBusy && setEncryptedExportModalOpen(false)}
        >
          <form
            onSubmit={handleExportEncryptedBackup}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <Lock className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-bold text-base">
                  {isAr ? 'تصدير نسخة احتياطية مشفّرة (AES-256-GCM)' : 'Export Encrypted Snapshot (AES-256-GCM)'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr
                    ? 'أدخل عبارة مرور قوية (8 أحرف على الأقل) لتشفير الملف. احتفظ بهذه العبارة فلن يمكن استعادة الملف بدونها.'
                    : 'Enter a strong passphrase (min 8 chars) to encrypt the snapshot. Keep it safe for future restoration.'}
                </p>
              </div>
            </div>
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={encryptedExportPassphrase}
              onChange={(e) => setEncryptedExportPassphrase(e.target.value)}
              placeholder={isAr ? 'عبارة مرور التشفير (8+ أحرف)...' : 'Encryption passphrase (8+ chars)...'}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={dbBusy === 'export_enc'}
                onClick={() => setEncryptedExportModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={dbBusy === 'export_enc'}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                {dbBusy === 'export_enc' ? '...' : isAr ? 'تشفير وتنزيل' : 'Encrypt & Download'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESTORE ENCRYPTED SNAPSHOT PASSPHRASE MODAL */}
      {encryptedRestoreTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !dbBusy && setEncryptedRestoreTarget(null)}
        >
          <form
            onSubmit={handleConfirmRestoreEncrypted}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <KeyRound className="w-6 h-6 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-bold text-base">
                  {isAr ? 'فك تشفير واستعادة النسخة المحمية' : 'Decrypt & Restore Encrypted Backup'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {encryptedRestoreTarget.fileName}
                </p>
              </div>
            </div>
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={encryptedRestorePassphrase}
              onChange={(e) => setEncryptedRestorePassphrase(e.target.value)}
              placeholder={isAr ? 'أدخل عبارة مرور فك التشفير...' : 'Enter decryption passphrase...'}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={dbBusy === 'restore_enc'}
                onClick={() => setEncryptedRestoreTarget(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={dbBusy === 'restore_enc'}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                {dbBusy === 'restore_enc' ? '...' : isAr ? 'فك التشفير والاستعادة' : 'Decrypt & Restore'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
