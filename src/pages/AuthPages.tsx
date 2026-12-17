import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  Layers,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import { pickDialect } from '../i18n/translations';
import type { UserProfile } from '../types/exam';
import type { AppRoute } from './LandingPage';

function AuthPortalSwitcher({
  active,
  onNavigate,
}: {
  active: 'login' | 'register';
  onNavigate: (r: AppRoute) => void;
}) {
  const { dialect } = useApp();

  return (
    <div
      role="tablist"
      aria-label={pickDialect(dialect, 'وضع البوابة', 'اختيار الدخول أو التسجيل', 'Portal Mode')}
      className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
    >
      <button
        type="button"
        role="tab"
        aria-selected={active === 'login'}
        onClick={() => onNavigate('login')}
        className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
          active === 'login'
            ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        {pickDialect(dialect, 'تسجيل الدخول', 'دخول المعلمين', 'Sign In')}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={active === 'register'}
        onClick={() => onNavigate('register')}
        className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
          active === 'register'
            ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        {pickDialect(dialect, 'إنشاء حساب معلم جديد', 'تسجيل معلم جديد', 'Create Teacher Account')}
      </button>
    </div>
  );
}

function AuthShell({
  title,
  subtitle,
  onNavigate,
  topSlot,
  onHiddenPortalTrigger,
  children,
}: {
  title: string;
  subtitle: string;
  onNavigate: (r: AppRoute) => void;
  topSlot?: React.ReactNode;
  onHiddenPortalTrigger?: () => void;
  children: React.ReactNode;
}) {
  const { language, dialect } = useApp();
  const isAr = language === 'ar';
  const tapCountRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const handleBrandInteraction = (e: React.MouseEvent) => {
    if (onHiddenPortalTrigger) {
      const now = Date.now();
      if (now - tapCountRef.current.lastAt < 1800) {
        tapCountRef.current.count += 1;
      } else {
        tapCountRef.current.count = 1;
      }
      tapCountRef.current.lastAt = now;
      if (tapCountRef.current.count >= 5) {
        e.preventDefault();
        tapCountRef.current.count = 0;
        onHiddenPortalTrigger();
        return;
      }
    }
    onNavigate('landing');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-300">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#070B14]/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={handleBrandInteraction}
            className="flex items-center gap-2.5 text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/image_23b4a220.png"
              alt="Exam Store"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain bg-white p-0.5 rounded-lg border border-slate-200 dark:border-slate-700"
            />
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
              Exam Store
            </span>
          </button>

          {/* Zone 2: Clean single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'الصفحة الرئيسية', 'الرئيسية', 'Home')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              {pickDialect(dialect, 'دليل المعلم والمنصة', 'دليل الاستخدام', 'Platform Guide')}
            </button>
          </nav>

          {/* Zone 3: Language & Theme controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <DialectSwitcher />
            <ThemeToggleSwitch size="sm" />
          </div>
        </div>
      </header>

      <main className="flex-1 bg-blueprint-grid py-7 sm:py-11 px-4 sm:px-6 flex items-center">
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Educator Workspace Showcase Column */}
          <aside className="lg:col-span-5 rounded-2xl bg-slate-900 dark:bg-[#0B1221] text-white border border-slate-800 p-7 sm:p-8 flex flex-col justify-between gap-7 shadow-lg relative overflow-hidden">
            <div className="space-y-4 relative z-10">
              <div className="text-xs font-medium text-blue-300">
                {pickDialect(
                  dialect,
                  'مساحة العمل الأكاديمية للمعلمين وأعضاء هيئة التدريس',
                  'منصة المعلمين وأعضاء هيئة التدريس',
                  'Educator & Faculty Examination Workspace'
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                {pickDialect(
                  dialect,
                  'صمّم أوراق امتحاناتك الرسمية بتنسيق A4 وتعدد نماذج متوازن',
                  'صمّم امتحاناتك الرسمية على ورق A4 بأكثر من نموذج بضغطة واحدة',
                  'Author Official A4 Examinations & Balanced Multi-Version Sets'
                )}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {pickDialect(
                  dialect,
                  'بنك أسئلة معزول لكل معلم، محرر معادلات ورسومات هندسية وفيزيائية، وترقيم تلقائي للصفحات دون أي تنسيق يدوي.',
                  'بنك أسئلة خاص بيك، معادلات ورسومات هندسية جاهزة، وترقيم صفحات A4 تلقائي من غير تعب الوورد.',
                  'Private educator question banks, KaTeX math & CAD diagrams, and automatic A4 pagination without manual layout work.'
                )}
              </p>
            </div>

            {/* Clean Architectural Miniature A4 Specimen (Pure typographic wireframe, zero clutter) */}
            <div className="relative z-10 rounded-xl bg-white text-slate-900 p-4 border border-slate-200 shadow-sm space-y-3" dir={isAr ? 'rtl' : 'ltr'}>
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 text-[11px] font-semibold">
                <span>{isAr ? 'امتحان نهاية الفصل الدراسي' : 'Final Term Examination'}</span>
                <span className="font-mono tabular-nums text-blue-800">
                  {isAr ? 'نموذج (أ) · A4' : 'Form A · A4'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600 border-b border-slate-200 pb-2 tabular-nums">
                <span>{isAr ? 'المادة: الفيزياء' : 'Subject: Physics'}</span>
                <span className="text-center">{isAr ? 'الزمن: ساعتان' : 'Time: 2 hrs'}</span>
                <span className="text-end">{isAr ? 'الدرجة: 40' : 'Score: 40'}</span>
              </div>
              <div className="space-y-1.5 text-[11px] text-slate-800">
                <div className="font-semibold">
                  {isAr
                    ? 'س1: احسب المقاومة المكافئة للدائرة الموضحة بالرسم:'
                    : 'Q1: Calculate the equivalent resistance of the circuit:'}
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-600 pt-0.5">
                  <span>(أ) 4 Ω</span>
                  <span>(ب) 6 Ω</span>
                  <span>(ج) 8 Ω</span>
                  <span>(د) 12 Ω</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                <span>{isAr ? 'مفتاح إجابة منفصل + ورقة OMR' : 'Answer Key + OMR Bubble Sheet'}</span>
                <span>{isAr ? 'صفحة 1 من 3' : 'Page 1 of 3'}</span>
              </div>
            </div>

            {/* Clean unboxed highlights separated by hairline dividers */}
            <div className="relative z-10 divide-y divide-slate-800 border-t border-slate-800 text-xs text-slate-300">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span>
                  {pickDialect(
                    dialect,
                    'أكثر من 26 نمط سؤال وقطع فهم متكاملة',
                    'أكتر من 26 نوع سؤال وقطع قراءة متكاملة',
                    '26+ question archetypes & reading passages'
                  )}
                </span>
                <Layers className="w-4 h-4 text-blue-400 shrink-0" />
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span>
                  {pickDialect(
                    dialect,
                    'عزل كامل لأسئلة ومجلدات كل معلم',
                    'بنك أسئلتك وملفاتك محفوظة ومعزولة ليك لوحدك',
                    'Private & isolated bank for every educator'
                  )}
                </span>
                <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
              </div>
              <div className="pt-2.5 flex items-center justify-between gap-3">
                <span>
                  {pickDialect(
                    dialect,
                    'تصدير مباشر بصيغة PDF A4 و Word (.docx)',
                    'طباعة وحفظ PDF A4 وملفات Word (.docx) فوراً',
                    'Direct A4 PDF print & editable Word (.docx) export'
                  )}
                </span>
                <FileCheck2 className="w-4 h-4 text-blue-400 shrink-0" />
              </div>
            </div>
          </aside>

          {/* Elevated Form Surface */}
          <div className="lg:col-span-7 bg-white dark:bg-[#0E1525] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 lg:p-9 shadow-sm flex flex-col justify-between gap-6">
            <div className="space-y-5">
              {topSlot}
              <div className="space-y-1.5 border-b border-slate-100 dark:border-slate-800 pb-5">
                <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold text-slate-950 dark:text-white">
                  {title}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{subtitle}</p>
              </div>
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function LoginPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, dialect, apiFetch, setAuthToken, setUser, adminNeedsSetup, notify } = useApp();
  const isAr = language === 'ar';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailTrimmed = email.trim();
  const emailLooksValid = emailTrimmed.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed);

  const handleKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setError(
        pickDialect(
          dialect,
          'يرجى إدخال بريد إلكتروني صحيح.',
          'اكتب البريد الإلكتروني بشكل صحيح.',
          'Please enter a valid email address.'
        )
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: emailTrimmed, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      notify(
        pickDialect(dialect, 'تم تسجيل الدخول بنجاح', 'تم تسجيل الدخول بنجاح', 'Signed in successfully'),
        'success'
      );
      onNavigate(res.user.role === 'admin' ? 'admin' : 'dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? 'تعذر تسجيل الدخول' : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <AuthShell
      title={pickDialect(dialect, 'تسجيل الدخول إلى منصة Exam Store', 'تسجيل الدخول لحسابك', 'Sign In to Exam Store')}
      subtitle={pickDialect(
        dialect,
        'أدخل بريدك الإلكتروني وكلمة المرور للوصول إلى مجلدات الامتحانات وبنك الأسئلة.',
        'اكتب بريدك الإلكتروني وكلمة المرور عشان تفتح مجلدات امتحاناتك وبنك الأسئلة.',
        'Enter your email and password to access your exam folders and question bank.'
      )}
      onNavigate={onNavigate}
      onHiddenPortalTrigger={adminNeedsSetup ? () => onNavigate('admin-setup') : undefined}
      topSlot={<AuthPortalSwitcher active="login" onNavigate={onNavigate} />}
    >
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-red-200 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            {pickDialect(dialect, 'البريد الإلكتروني', 'البريد الإلكتروني', 'Email Address')}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="name@university.edu"
              className={`w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 ${
                emailLooksValid
                  ? 'border-slate-300 dark:border-slate-700 focus:border-blue-600'
                  : 'border-amber-400 dark:border-amber-600'
              }`}
            />
          </div>
          {!emailLooksValid && (
            <p className="text-[11px] text-amber-700 dark:text-amber-400">
              {pickDialect(dialect, 'تحقق من صيغة البريد الإلكتروني.', 'اتأكد من كتابة الإيميل صح.', 'Check the email address format.')}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              {pickDialect(dialect, 'كلمة المرور', 'كلمة المرور', 'Password')}
            </label>
            <button
              type="button"
              onClick={() => onNavigate('reset')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              {pickDialect(dialect, 'نسيت كلمة المرور؟', 'نسيت كلمة المرور؟', 'Forgot password?')}
            </button>
          </div>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              dir="ltr"
              value={password}
              onKeyUp={handleKeyEvent}
              onKeyDown={handleKeyEvent}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="••••••••"
              className="w-full ps-10 pe-11 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 end-0 px-3.5 flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {capsLockOn && (
            <p className="text-[11px] text-amber-700 dark:text-amber-400">
              {pickDialect(
                dialect,
                'تنبيه: زر الأحرف الكبيرة (Caps Lock) مفعّل.',
                'خلي بالك: زرار الحروف الكبيرة Caps Lock شغال.',
                'Caps Lock is currently active.'
              )}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 px-5 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          <span>
            {submitting
              ? pickDialect(dialect, 'جاري التحقق والدخول...', 'جاري الدخول...', 'Signing in...')
              : pickDialect(dialect, 'تسجيل الدخول إلى مساحة العمل', 'دخول لمساحة العمل', 'Sign In to Workspace')}
          </span>
          {!submitting && <ArrowIcon className="w-4 h-4" />}
        </button>
      </form>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          {pickDialect(
            dialect,
            'معلم جديد في المنصة؟ أنشئ حسابك الأكاديمي لبدء بناء امتحاناتك.',
            'لسه جديد في المنصة؟ اعمل حساب معلم جديد وابدأ تجهز امتحاناتك.',
            'New educator? Create an academic account to start authoring exams.'
          )}
        </div>
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          <span>{pickDialect(dialect, 'إنشاء حساب معلم', 'تسجيل معلم جديد', 'Register as Teacher')}</span>
          <ArrowIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </AuthShell>
  );
}

export function RegisterTeacherPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, dialect, apiFetch, uploadImage, setAuthToken, setUser, notify } = useApp();
  const isAr = language === 'ar';

  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'ar' | 'en'>(isAr ? 'ar' : 'en');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [idImageUrl, setIdImageUrl] = useState('');
  const [idFileName, setIdFileName] = useState('');
  const [idFileSizeKb, setIdFileSizeKb] = useState(0);
  const [uploadingId, setUploadingId] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [challengeQuestion, setChallengeQuestion] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!turnstileSiteKey || typeof window === 'undefined') return;
    const cbName = '__examstoreTurnstileCb';
    (window as unknown as Record<string, unknown>)[cbName] = (tok: string) => setTurnstileToken(tok);
    if (!document.querySelector('script[data-turnstile="1"]')) {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      s.async = true;
      s.defer = true;
      s.dataset.turnstile = '1';
      document.head.appendChild(s);
    }
    return () => {
      delete (window as unknown as Record<string, unknown>)[cbName];
    };
  }, [turnstileSiteKey]);

  const loadChallenge = async () => {
    setLoadingChallenge(true);
    try {
      const res = await fetch('/api/auth/challenge');
      if (res.ok) {
        const data = (await res.json()) as { question: string; token: string };
        setChallengeQuestion(data.question);
        setChallengeToken(data.token);
      }
    } catch {
      // ignore transient network failure
    } finally {
      setLoadingChallenge(false);
    }
  };

  useEffect(() => {
    loadChallenge();
  }, []);

  // Client-side checks
  const arabicWords = fullName
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter((w) => /^[\u0621-\u064A\u0671-\u06D3]{2,}$/.test(w));
  const isNameValid = arabicWords.length >= 4;
  const isPhoneValid = /^[0-9+\-\s]{8,20}$/.test(phone.trim());
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const pwdHasMin = password.length >= 8;
  const pwdHasCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const pwdHasNum = /[0-9]/.test(password);
  const pwdHasSym = /[^A-Za-z0-9]/.test(password);
  const pwdScore = [pwdHasMin, pwdHasCase, pwdHasNum, pwdHasSym].filter(Boolean).length;
  const passwordsMatch = Boolean(password && confirmPassword && password === confirmPassword);

  const processIdFile = async (file: File) => {
    setUploadingId(true);
    setError('');
    try {
      const url = await uploadImage(file, 'id');
      setIdImageUrl(url);
      setIdFileName(file.name);
      setIdFileSizeKb(Math.max(1, Math.round(file.size / 1024)));
      notify(
        pickDialect(dialect, 'تم رفع صورة الهوية بنجاح', 'تم رفع صورة إثبات الهوية', 'Verification photo uploaded'),
        'success'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? 'فشل رفع الصورة' : 'Upload failed');
    } finally {
      setUploadingId(false);
    }
  };

  const handleIdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processIdFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processIdFile(file);
    }
  };

  const validateStep1 = (): string | null => {
    if (!isNameValid) {
      return pickDialect(
        dialect,
        'يجب كتابة الاسم رباعياً باللغة العربية (أربعة أسماء عربية صحيحة على الأقل).',
        'لازم تكتب اسمك رباعي بالعربي (4 أسماء عربية كاملة).',
        'Please enter a valid 4-part full name in Arabic script.'
      );
    }
    if (!isPhoneValid) {
      return pickDialect(
        dialect,
        'يرجى إدخال رقم هاتف صحيح (8 إلى 20 رقماً).',
        'اكتب رقم موبايل أو تليفون صحيح.',
        'Please enter a valid phone number (8–20 digits).'
      );
    }
    if (!isEmailValid) {
      return pickDialect(
        dialect,
        'يرجى إدخال بريد إلكتروني صحيح.',
        'اكتب بريد إلكتروني صحيح.',
        'Please enter a valid email address.'
      );
    }
    if (institution.trim().length < 2) {
      return pickDialect(
        dialect,
        'يرجى إدخال اسم المؤسسة التعليمية أو المدرسة.',
        'اكتب اسم المدرسة أو الجامعة أو الأكاديمية.',
        'Please enter your school, college, or institution.'
      );
    }
    if (specialization.trim().length < 2) {
      return pickDialect(
        dialect,
        'يرجى إدخال التخصص أو المادة العلمية.',
        'اكتب تخصصك أو المادة اللي بتدرّسها.',
        'Please enter your subject or academic specialization.'
      );
    }
    return null;
  };

  const validateStep2 = (): string | null => {
    if (!pwdHasMin || password.length > 128) {
      return pickDialect(
        dialect,
        'كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.',
        'كلمة المرور لازم تكون 8 حروف أو أرقام على الأقل.',
        'Password must be at least 8 characters long.'
      );
    }
    if (!passwordsMatch) {
      return pickDialect(
        dialect,
        'كلمة المرور وتأكيدها غير متطابقتين.',
        'كلمتا المرور مش متطابقتين — اتأكد منهم.',
        'Password and confirmation do not match.'
      );
    }
    return null;
  };

  const goToStep = (target: 1 | 2 | 3) => {
    setError('');
    if (target <= step) {
      setStep(target);
      return;
    }
    if (target >= 2) {
      const err1 = validateStep1();
      if (err1) {
        setStep(1);
        setError(err1);
        return;
      }
    }
    if (target === 3) {
      const err2 = validateStep2();
      if (err2) {
        setStep(2);
        setError(err2);
        return;
      }
    }
    setStep(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const err1 = validateStep1();
    if (err1) {
      setStep(1);
      setError(err1);
      return;
    }
    const err2 = validateStep2();
    if (err2) {
      setStep(2);
      setError(err2);
      return;
    }
    if (!challengeAnswer.trim()) {
      setError(
        pickDialect(
          dialect,
          'يرجى حل مسألة التحقق البشري أولاً.',
          'حل مسألة التحقق الأول عشان نكمل.',
          'Please solve the human verification challenge.'
        )
      );
      return;
    }
    if (!idImageUrl) {
      setError(
        pickDialect(
          dialect,
          'رفع صورة الهوية أو الكارنيه الأكاديمي إلزامي لإتمام التسجيل.',
          'لازم ترفع صورة البطاقة أو الكارنيه عشان الطلب يتراجع.',
          'ID or faculty verification photo upload is required.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim().replace(/\s+/g, ' '),
          phone: phone.trim(),
          email: email.trim(),
          password,
          confirmPassword,
          institution: institution.trim(),
          specialization: specialization.trim(),
          preferredLanguage,
          idImageUrl,
          challengeToken,
          challengeAnswer: challengeAnswer.trim(),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      notify(
        pickDialect(
          dialect,
          'تم إرسال طلب التسجيل للمراجعة بنجاح',
          'تم تسجيل طلبك وهيتراجع لتفعيل الحساب',
          'Registration application submitted'
        ),
        'success'
      );
      onNavigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? 'فشل إرسال الطلب' : 'Registration failed');
      loadChallenge();
      setChallengeAnswer('');
    } finally {
      setSubmitting(false);
    }
  };

  const NextArrow = isAr ? ArrowLeft : ArrowRight;
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const stepsMeta = [
    {
      num: 1 as const,
      title: pickDialect(dialect, 'البيانات الأكاديمية', 'بياناتك الأساسية', 'Academic Profile'),
    },
    {
      num: 2 as const,
      title: pickDialect(dialect, 'تأمين الحساب', 'كلمة المرور', 'Account Security'),
    },
    {
      num: 3 as const,
      title: pickDialect(dialect, 'التحقق والهوية', 'التحقق والهوية', 'Verification & ID'),
    },
  ];

  return (
    <AuthShell
      title={pickDialect(dialect, 'إنشاء حساب معلم / عضو هيئة تدريس', 'تسجيل حساب معلم جديد', 'Teacher Academic Registration')}
      subtitle={pickDialect(
        dialect,
        'تُراجع بيانات الاسم الرباعي والهوية الأكاديمية من قِبل فريق الاعتماد قبل تفعيل مساحة العمل.',
        'بياناتك الرباعية وصورة الهوية بتتراجع من فريق الاعتماد قبل تفعيل الحساب لضمان الموثوقية.',
        'Your 4-part Arabic name and verification document are reviewed by the accreditation team prior to activation.'
      )}
      onNavigate={onNavigate}
      topSlot={<AuthPortalSwitcher active="register" onNavigate={onNavigate} />}
    >
      {/* Clean 3-Step Interactive Progress Bar */}
      <nav aria-label="Registration steps" className="grid grid-cols-3 gap-2">
        {stepsMeta.map((s) => {
          const isCurrent = step === s.num;
          const isDone =
            (s.num === 1 && !validateStep1() && step > 1) ||
            (s.num === 2 && !validateStep2() && step > 2);
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => goToStep(s.num)}
              className={`text-start p-2.5 rounded-xl border transition-all ${
                isCurrent
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500 text-slate-950 dark:text-white'
                  : isDone
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                <span>0{s.num}</span>
                {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              </div>
              <div className="text-xs font-semibold truncate mt-0.5">{s.title}</div>
            </button>
          );
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-fullname" className="block text-sm font-medium">
                {pickDialect(
                  dialect,
                  'الاسم رباعي باللغة العربية (إلزامي)',
                  'الاسم رباعي بالعربي (مطلوب)',
                  'Full 4-Part Arabic Name (Required)'
                )}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  dir="rtl"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="مثال: أحمد محمد محمود إبراهيم"
                  className="w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              {/* Clean 4-part word completion bar */}
              <div className="space-y-1 pt-0.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-full transition-colors ${
                        arabicWords.length > idx
                          ? isNameValid
                            ? 'bg-emerald-600'
                            : 'bg-blue-600'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <div
                  className={`text-xs flex items-center justify-between gap-2 tabular-nums ${
                    isNameValid ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span>
                    {isAr
                      ? `الأسماء العربية الصحيحة: ${Math.min(arabicWords.length, 4)} من 4`
                      : `Arabic name segments: ${Math.min(arabicWords.length, 4)} of 4`}
                  </span>
                  {isNameValid && (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'مكتمل' : 'Complete'}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-phone" className="block text-sm font-medium">
                  {pickDialect(dialect, 'رقم الهاتف', 'رقم الموبايل', 'Phone Number')}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+20 100 000 0000"
                    className="w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-sm font-medium">
                  {pickDialect(dialect, 'البريد الإلكتروني', 'البريد الإلكتروني', 'Email Address')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="faculty@university.edu"
                    className="w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-institution" className="block text-sm font-medium">
                  {pickDialect(dialect, 'المؤسسة التعليمية (الجامعة / المدرسة)', 'المدرسة / الجامعة', 'Institution / School')}
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="reg-institution"
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder={isAr ? 'جامعة القاهرة / مدرسة النور الثانوية' : 'Cairo University'}
                    className="w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-spec" className="block text-sm font-medium">
                  {pickDialect(dialect, 'التخصص / المادة العلمية', 'المادة أو التخصص', 'Specialization / Subject')}
                </label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="reg-spec"
                    type="text"
                    required
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder={isAr ? 'الفيزياء / الرياضيات / اللغة العربية' : 'Physics / Mathematics'}
                    className="w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-lang" className="block text-sm font-medium">
                {pickDialect(dialect, 'اللغة المفضلة للواجهة', 'لغة الواجهة المفضلة', 'Preferred Interface Language')}
              </label>
              <select
                id="reg-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value === 'en' ? 'en' : 'ar')}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="ar">العربية (RTL)</option>
                <option value="en">English (LTR)</option>
              </select>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white transition-colors"
              >
                <span>{pickDialect(dialect, 'التالي: تأمين الحساب', 'التالي: كلمة المرور', 'Next: Account Security')}</span>
                <NextArrow className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-xs text-slate-600 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-900 dark:text-slate-200">{fullName.trim()}</span>
              <span aria-hidden="true">·</span>
              <span>{institution.trim()}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr">{email.trim()}</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="block text-sm font-medium">
                {pickDialect(dialect, 'كلمة المرور (8 أحرف على الأقل)', 'كلمة المرور (8 خانات فأكثر)', 'Password (min 8 chars)')}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-10 pe-11 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 end-0 px-3.5 flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Meter */}
              <div className="space-y-1.5 pt-1">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 rounded-full transition-colors ${
                        pwdScore >= level
                          ? pwdScore >= 4
                            ? 'bg-emerald-600'
                            : pwdScore >= 3
                            ? 'bg-blue-600'
                            : 'bg-amber-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className={pwdHasMin ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                    {pwdHasMin ? '✓ ' : ''}
                    {isAr ? '8+ أحرف' : '8+ chars'}
                  </span>
                  <span className={pwdHasCase ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                    {pwdHasCase ? '✓ ' : ''}
                    {isAr ? 'أحرف كبيرة وصغيرة' : 'Upper & lower'}
                  </span>
                  <span className={pwdHasNum ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                    {pwdHasNum ? '✓ ' : ''}
                    {isAr ? 'أرقام' : 'Number'}
                  </span>
                  <span className={pwdHasSym ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                    {pwdHasSym ? '✓ ' : ''}
                    {isAr ? 'رمز خاص' : 'Symbol'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-confirm-password" className="block text-sm font-medium">
                {pickDialect(dialect, 'تأكيد كلمة المرور', 'تأكيد كلمة المرور', 'Confirm Password')}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-10 pe-11 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 end-0 px-3.5 flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    passwordsMatch ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {passwordsMatch ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                  <span>
                    {passwordsMatch
                      ? pickDialect(dialect, 'كلمتا المرور متطابقتان', 'كلمتا المرور زي بعض تمام', 'Passwords match')
                      : pickDialect(dialect, 'كلمتا المرور غير متطابقتين', 'كلمتا المرور مش متطابقتين', 'Passwords do not match')}
                  </span>
                </p>
              )}
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <BackArrow className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'السابق', 'رجوع', 'Back')}</span>
              </button>
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white transition-colors"
              >
                <span>{pickDialect(dialect, 'التالي: التحقق والهوية', 'التالي: التحقق وصورة الهوية', 'Next: Verification & ID')}</span>
                <NextArrow className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            {/* Refreshable Human Verification Challenge */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="reg-challenge" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {pickDialect(dialect, 'التحقق البشري السريع', 'سؤال التحقق البشري', 'Human Verification')}
                </label>
                <button
                  type="button"
                  onClick={loadChallenge}
                  disabled={loadingChallenge}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingChallenge ? 'animate-spin' : ''}`} />
                  <span>{isAr ? 'تبديل السؤال' : 'New Challenge'}</span>
                </button>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div
                  dir="ltr"
                  className="px-4 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums shrink-0 text-center"
                >
                  {challengeQuestion ? `${challengeQuestion} = ?` : '...'}
                </div>
                <input
                  id="reg-challenge"
                  type="text"
                  inputMode="numeric"
                  required
                  dir="ltr"
                  value={challengeAnswer}
                  onChange={(e) => setChallengeAnswer(e.target.value)}
                  placeholder={isAr ? 'اكتب ناتج الجمع هنا' : 'Enter numeric answer'}
                  className="flex-1 px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </div>
              {turnstileSiteKey && (
                <div className="pt-1">
                  <div
                    className="cf-turnstile"
                    data-sitekey={turnstileSiteKey}
                    data-callback="__examstoreTurnstileCb"
                  />
                </div>
              )}
            </div>

            {/* Mandatory ID / Faculty Card Drag-and-Drop Uploader */}
            <div className="space-y-2">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {pickDialect(
                  dialect,
                  'صورة شخصية أو بطاقة إثبات الهوية الأكاديمية (إلزامي)',
                  'صورة البطاقة أو كارنيه التدريس (مطلوب)',
                  'Verification Photo / Academic ID (Mandatory)'
                )}
              </div>

              {!idImageUrl ? (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center gap-2.5 p-6 rounded-xl border-2 border-dashed cursor-pointer text-center transition-colors ${
                    dragOver
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 hover:border-blue-500'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-700 dark:text-blue-400">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {uploadingId
                        ? isAr ? 'جاري رفع الصورة والتحقق منها...' : 'Uploading and verifying image...'
                        : pickDialect(
                            dialect,
                            'اسحب الصورة إلى هنا أو اضغط للاختيار من جهازك',
                            'اسحب الصورة هنا أو اضغط لاختيارها من جهازك',
                            'Drag and drop image here or click to select'
                          )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isAr ? 'PNG أو JPEG أو WEBP · بحد أقصى 5 ميجابايت' : 'PNG, JPEG, or WEBP · Max 5 MB'}
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingId}
                    onChange={handleIdUpload}
                  />
                </label>
              ) : (
                <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={idImageUrl}
                      alt="Uploaded verification"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{isAr ? 'تم رفع الصورة وفحصها بنجاح' : 'Photo uploaded and verified'}</span>
                      </div>
                      {(idFileName || idFileSizeKb > 0) && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate tabular-nums">
                          {idFileName}
                          {idFileSizeKb > 0 ? ` · ${idFileSizeKb} KB` : ''}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                      <span>{isAr ? 'تغيير' : 'Replace'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        disabled={uploadingId}
                        onChange={handleIdUpload}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIdImageUrl('');
                        setIdFileName('');
                        setIdFileSizeKb(0);
                      }}
                      className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                      aria-label={isAr ? 'إزالة الصورة' : 'Remove photo'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {pickDialect(
                  dialect,
                  'تُحفظ صورة الهوية داخل حاوية سحابية خاصة ومشفّرة وتُستخدم لأغراض اعتماد الهوية الأكاديمية فقط.',
                  'صورة الهوية محفوظة في مكان خاص ومشفر لمراجعة طلب الانضمام فقط.',
                  'Your verification photo is stored in a private encrypted bucket strictly for academic verification.'
                )}
              </p>
            </div>

            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <BackArrow className="w-3.5 h-3.5" />
                <span>{pickDialect(dialect, 'السابق', 'رجوع', 'Back')}</span>
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingId}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? pickDialect(dialect, 'جاري إرسال الطلب...', 'جاري إرسال الطلب...', 'Submitting application...')
                    : pickDialect(dialect, 'إرسال طلب إنشاء الحساب', 'إرسال الطلب للمراجعة', 'Submit Teacher Application')}
                </span>
                {!submitting && <NextArrow className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
}

function generateHighEntropySecret(length = 20): string {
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
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function generateRandomTag(bytesLen = 4): string {
  const buf = new Uint8Array(bytesLen);
  window.crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function AdminBootstrapPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, apiFetch, setAuthToken, setUser, refreshBootstrap, notify } = useApp();
  const isAr = language === 'ar';
  const [fullName, setFullName] = useState('مدير منصة Exam Store');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();
  const isNonCom = Boolean(normalizedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) && !normalizedEmail.endsWith('.com'));
  const hasMinLen = password.length >= 12;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const isStrongPwd = hasMinLen && hasUpper && hasLower && hasDigit && hasSymbol;

  const handleGenerateHardened = () => {
    const generatedEmail = `gov.ctrl.${generateRandomTag(4)}@examstore.academy`;
    const generatedPwd = generateHighEntropySecret(20);
    setEmail(generatedEmail);
    setPassword(generatedPwd);
    setShowPassword(true);
    setError('');
    notify(
      isAr
        ? 'تم توليد بريد إدارة (غير .com) وكلمة مرور فائقة القوة — انسخهما واحفظهما في مكان آمن!'
        : 'Generated hardened non-.com email & 20-char password — save them securely!',
      'info'
    );
  };

  const handleCopyCredentials = async () => {
    if (!email || !password) return;
    try {
      await navigator.clipboard.writeText(`Admin Email: ${email}\nAdmin Password: ${password}`);
      notify(isAr ? 'تم نسخ بيانات الإدارة إلى الحافظة' : 'Admin credentials copied', 'success');
    } catch {
      notify(isAr ? 'تعذر النسخ التلقائي — انسخ الحقول يدوياً' : 'Copy manually from the fields', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isNonCom) {
      setError(
        isAr
          ? 'لأسباب أمنية، لا يُسمح بنهاية .com لحساب الإدارة. استخدم نطاقاً مثل .academy أو .org أو .net.'
          : 'Admin email cannot end in .com. Please use .academy, .org, .net, etc.'
      );
      return;
    }
    if (!isStrongPwd) {
      setError(
        isAr
          ? 'كلمة مرور الإدارة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.'
          : 'Admin password must be at least 12 chars with uppercase, lowercase, number, and symbol.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; token: string }>('/api/auth/admin-setup', {
        method: 'POST',
        body: JSON.stringify({ fullName, email: normalizedEmail, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      await refreshBootstrap();
      notify(isAr ? 'تم تفعيل حساب الإدارة بنجاح' : 'Administrator account configured', 'success');
      onNavigate('admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={isAr ? 'إعداد حساب الإدارة الأولي المحصّن' : 'Hardened First-Run Administrator Setup'}
      subtitle={
        isAr
          ? 'عيّن بريداً إدارياً بغير نهاية (.com) وكلمة مرور فائقة القوة. يُقفل هذا المسار تلقائياً فور التفعيل.'
          : 'Configure a non-.com administrator email and high-entropy password. This route locks permanently once claimed.'
      }
      onNavigate={onNavigate}
    >
      <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-blue-900 dark:text-blue-200">
          <div className="font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>{isAr ? 'توليد فوري لبيانات إدارة صعبة الاختراق' : 'Instant High-Entropy Credential Generator'}</span>
          </div>
          <div className="mt-0.5 text-[11px] opacity-85">
            {isAr
              ? 'ينشئ بريداً بنطاق .academy (غير .com) وكلمة مرور عشوائية من 20 خانة مشفّرة.'
              : 'Generates a .academy email (non-.com) and a random 20-character mixed password.'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateHardened}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'توليد حساب صعب' : 'Generate Strong'}</span>
          </button>
          {email && password && (
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/40"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{isAr ? 'نسخ' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">{isAr ? 'اسم المدير' : 'Admin Name'}</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">
            {isAr ? 'بريد الإدارة (بدون .com)' : 'Admin Email (non-.com required)'}
          </label>
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="gov.ctrl@examstore.academy"
            className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          {email && (
            <div className={`text-[11px] font-semibold ${isNonCom ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {isNonCom
                ? isAr ? '✓ بريد إداري متوافق (لا ينتهي بـ .com)' : '✓ Valid non-.com admin domain'
                : isAr ? '✗ ممنوع استخدام .com — استبدله بنطاق مثل .academy أو .org أو .net' : '✗ .com is blocked — use .academy, .org, or .net'}
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">
            {isAr ? 'كلمة مرور فائقة القوة (12+ خانة مختلطة)' : 'High-Entropy Password (12+ mixed chars)'}
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={12}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full ps-3.5 pe-10 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute inset-y-0 end-0 px-3 flex items-center text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1 text-[11px]">
            {[
              [hasMinLen, isAr ? '12+ خانة' : '12+ chars'],
              [hasUpper, isAr ? 'حرف كبير' : 'Uppercase'],
              [hasLower, isAr ? 'حرف صغير' : 'Lowercase'],
              [hasDigit, isAr ? 'أرقام' : 'Digit'],
              [hasSymbol, isAr ? 'رمز خاص' : 'Symbol'],
            ].map(([ok, label], i) => (
              <div
                key={i}
                className={`px-2 py-1 rounded border text-center font-semibold ${
                  ok
                    ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                {ok ? '✓ ' : ''}
                {label}
              </div>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
        >
          {submitting ? '...' : isAr ? 'حفظ وتفعيل حساب الإدارة المحصّن' : 'Claim Hardened Administrator Account'}
        </button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage({
  onNavigate,
  initialRecoveryToken = '',
}: {
  onNavigate: (r: AppRoute) => void;
  initialRecoveryToken?: string;
}) {
  const { language, dialect, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const [step, setStep] = useState<'request' | 'email_link_sent' | 'confirm' | 'token_reset' | 'done'>(() =>
    initialRecoveryToken ? 'token_reset' : 'request'
  );
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [emailConfigured, setEmailConfigured] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialRecoveryToken) {
      setStep('token_reset');
    }
  }, [initialRecoveryToken]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiFetch<{
        message: string;
        emailDeliveryConfigured?: boolean;
        recoveryMode?: 'otp' | 'email_link';
      }>('/api/auth/request-reset', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setInfoMsg(res.message);
      setEmailConfigured(res.emailDeliveryConfigured !== false);
      setStep(res.recoveryMode === 'email_link' ? 'email_link_sent' : 'confirm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmNewPassword) {
      setError(
        pickDialect(dialect, 'كلمة المرور وتأكيدها غير متطابقتين.', 'كلمتا المرور مش متطابقتين.', 'Passwords do not match.')
      );
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/confirm-reset', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), code: otpCode, newPassword }),
      });
      setInfoMsg(res.message);
      setStep('done');
      notify(isAr ? 'تم تعيين كلمة المرور الجديدة بنجاح' : 'Password updated successfully', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  const handleTokenReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError(isAr ? 'كلمة المرور الجديدة يجب أن تكون 8 أحرف فأكثر.' : 'Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError(isAr ? 'كلمة المرور وتأكيدها غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/recover-link', {
        method: 'POST',
        body: JSON.stringify({ accessToken: initialRecoveryToken, newPassword }),
      });
      setInfoMsg(res.message);
      setStep('done');
      notify(isAr ? 'تم تعيين كلمة المرور الجديدة بنجاح' : 'Password updated successfully', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={pickDialect(dialect, 'استعادة كلمة المرور', 'استعادة كلمة المرور', 'Reset Password')}
      subtitle={pickDialect(
        dialect,
        'أدخل بريدك الإلكتروني المسجّل لاستلام تعليمات تعيين كلمة مرور جديدة لحسابك.',
        'اكتب إيميلك المسجل عشان نساعدك ترجّع كلمة المرور.',
        'Enter your registered email to receive password recovery instructions.'
      )}
      onNavigate={onNavigate}
    >
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'done' && (
        <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-900 dark:text-emerald-200 space-y-4">
          <div className="flex items-center gap-2.5 font-semibold">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{infoMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
          >
            {pickDialect(dialect, 'الانتقال لتسجيل الدخول', 'رجوع لتسجيل الدخول', 'Proceed to Sign In')}
          </button>
        </div>
      )}

      {step === 'email_link_sent' && (
        <div className="space-y-4">
          <div className="p-5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5 text-sm text-blue-950 dark:text-blue-100">
            <div className="flex items-center gap-2 font-bold">
              <Mail className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>{isAr ? 'تحقق من صندوق بريدك الإلكتروني' : 'Check Your Email Inbox'}</span>
            </div>
            <p className="text-xs leading-relaxed opacity-90">{infoMsg}</p>
            <p className="text-[11px] opacity-75">
              {isAr
                ? 'افتح الرسالة واضغط على رابط تعيين كلمة المرور، وسيتم توجيهك لإدخال كلمة مرور جديدة مباشرة.'
                : 'Open the recovery email and follow the secure link to set a new password.'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setStep('request');
                setError('');
              }}
              className="text-xs text-slate-600 dark:text-slate-400 hover:underline"
            >
              {isAr ? 'تجربة بريد إلكتروني آخر' : 'Try another email'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white"
            >
              {isAr ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
            </button>
          </div>
        </div>
      )}

      {step === 'request' && (
        <form onSubmit={handleRequestReset} className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-sm font-medium">
              {pickDialect(dialect, 'البريد الإلكتروني المسجل', 'الإيميل المسجل', 'Registered Email')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                id="reset-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu"
                className="w-full ps-10 pe-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:underline"
            >
              {pickDialect(dialect, 'العودة لتسجيل الدخول', 'رجوع لتسجيل الدخول', 'Back to Sign In')}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>{busy ? '...' : isAr ? 'إرسال رابط / رمز الاستعادة' : 'Send Recovery'}</span>
            </button>
          </div>
        </form>
      )}

      {(step === 'confirm' || step === 'token_reset') && (
        <form onSubmit={step === 'token_reset' ? handleTokenReset : handleConfirmOtp} className="space-y-4">
          {step === 'confirm' && (
            <>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  <span>{infoMsg}</span>
                </div>
                {!emailConfigured && (
                  <div className="text-amber-700 dark:text-amber-400">
                    {isAr
                      ? 'ملاحظة: خدمة إرسال البريد غير مفعّلة في هذا الخادم حالياً؛ تواصل مع الدعم الفني عند الحاجة.'
                      : 'Note: Automated email delivery is not configured on this instance yet.'}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium">{isAr ? 'رمز التحقق (6 أرقام)' : '6-Digit Verification Code'}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  dir="ltr"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest text-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'كلمة المرور الجديدة (8 أحرف فأكثر)' : 'New Password (min 8 chars)'}</label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full ps-3.5 pe-11 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                className="absolute inset-y-0 end-0 px-3.5 flex items-center text-slate-500"
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                dir="ltr"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full ps-3.5 pe-11 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                className="absolute inset-y-0 end-0 px-3.5 flex items-center text-slate-500"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('request');
                setOtpCode('');
                setError('');
              }}
              className="text-xs text-slate-600 dark:text-slate-400 hover:underline"
            >
              {isAr ? 'تغيير البريد أو طلب رابط جديد' : 'Change Email / Request Again'}
            </button>
            <button
              type="submit"
              disabled={busy || (step === 'confirm' && otpCode.length !== 6)}
              className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap"
            >
              {busy ? '...' : isAr ? 'تحديث كلمة المرور' : 'Update Password'}
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}

export function AccountStatusGatePage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { user, language, dialect, logout, refreshUser, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [sendBusy, setSendBusy] = useState(false);
  const [verifyHint, setVerifyHint] = useState('');

  if (!user) return null;

  const isPending = user.status === 'pending';

  const handleSendVerifyOtp = async () => {
    setSendBusy(true);
    setVerifyHint('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/send-verification', { method: 'POST' });
      setVerifyHint(res.message);
      notify(res.message, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to send code', 'error');
    } finally {
      setSendBusy(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyCode.length !== 6) return;
    setVerifyBusy(true);
    try {
      await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode }),
      });
      setVerifyCode('');
      await refreshUser();
      notify(isAr ? 'تم تأكيد البريد الإلكتروني بنجاح' : 'Email verified successfully', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Verification failed', 'error');
    } finally {
      setVerifyBusy(false);
    }
  };

  return (
    <AuthShell
      title={
        isPending
          ? pickDialect(dialect, 'حسابك قيد المراجعة الأكاديمية', 'طلبك بيتراجع حالياً', 'Application Under Review')
          : user.status === 'rejected'
          ? pickDialect(dialect, 'تم رفض طلب الانضمام', 'الطلب اترفض', 'Application Rejected')
          : pickDialect(dialect, 'تم إيقاف الحساب مؤقتاً', 'تم إيقاف الحساب', 'Account Suspended')
      }
      subtitle={
        isPending
          ? pickDialect(
              dialect,
              'شكراً لتسجيلك في منصة Exam Store. يقوم فريق الاعتماد بمراجعة بياناتك وصورة الهوية قبل تفعيل لوحة التحكم.',
              'شكراً لتسجيلك. فريق الاعتماد بيراجع بياناتك وصورة الهوية وهيتفعل حسابك قريب.',
              'Thank you for registering. The accreditation team is reviewing your verification document and academic profile.'
            )
          : pickDialect(
              dialect,
              'الوصول إلى مساحة العمل معطّل حالياً لهذا الحساب. راجع الملاحظة المرفقة أدناه.',
              'الحساب مقفول حالياً ومش متاح تفتح لوحة الامتحانات.',
              'Workspace access is currently disabled for this account.'
            )
      }
      onNavigate={onNavigate}
    >
      <div className="space-y-5">
        <div
          className={`p-5 rounded-xl border flex items-start gap-4 ${
            isPending
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
          }`}
        >
          {isPending ? <Clock className="w-6 h-6 shrink-0 mt-0.5" /> : <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />}
          <div className="space-y-1.5 text-sm">
            <div className="font-bold">{user.fullName}</div>
            <div className="text-xs opacity-90 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span dir="ltr">{user.email}</span>
              <span aria-hidden="true">·</span>
              <span>{user.institution}</span>
              <span aria-hidden="true">·</span>
              <span>
                {user.emailVerified
                  ? isAr ? 'البريد الإلكتروني مؤكّد' : 'Email verified'
                  : isAr ? 'بانتظار تأكيد البريد' : 'Email unverified'}
              </span>
            </div>
            {user.statusReason && (
              <div className="pt-2 text-xs font-semibold">
                {isAr ? 'السبب / الملاحظة:' : 'Review Note:'} {user.statusReason}
              </div>
            )}
          </div>
        </div>

        {isPending && !user.emailVerified && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>{isAr ? 'تأكيد ملكية البريد الإلكتروني' : 'Verify Email Ownership'}</span>
              </div>
              <button
                type="button"
                disabled={sendBusy}
                onClick={handleSendVerifyOtp}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-60"
              >
                {sendBusy ? '...' : isAr ? 'إرسال / إعادة إرسال التأكيد' : 'Send / Resend Verification'}
              </button>
            </div>
            {verifyHint && <p className="text-xs text-slate-600 dark:text-slate-400">{verifyHint}</p>}
            <form onSubmit={handleVerifyEmail} className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                dir="ltr"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-36 px-3 py-2 text-sm font-mono text-center tracking-widest rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
              <button
                type="submit"
                disabled={verifyBusy || verifyCode.length !== 6}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-blue-700 text-white disabled:opacity-50 whitespace-nowrap"
              >
                {verifyBusy ? '...' : isAr ? 'تأكيد البريد' : 'Verify Email'}
              </button>
            </form>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => refreshUser()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{isAr ? 'تحديث حالة الطلب' : 'Refresh Approval Status'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('landing');
            }}
            className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {isAr ? 'تسجيل الخروج' : 'Sign Out'}
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
