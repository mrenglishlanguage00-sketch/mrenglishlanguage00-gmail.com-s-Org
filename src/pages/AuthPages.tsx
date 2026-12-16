import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { useApp } from '../context/AppContext';
import type { UserProfile } from '../types/exam';
import type { AppRoute } from './LandingPage';

function AuthShell({
  title,
  subtitle,
  onNavigate,
  children,
}: {
  title: string;
  subtitle: string;
  onNavigate: (r: AppRoute) => void;
  children: React.ReactNode;
}) {
  const { language } = useApp();
  const isAr = language === 'ar';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-300">
      <header className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/92 dark:bg-[#070B14]/92 backdrop-blur-xl px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-3 font-bold text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/image_23b4a220.png"
              alt="Exam Store"
              className="w-8 h-8 object-contain bg-white p-0.5 rounded-lg border border-slate-200 dark:border-slate-700"
            />
            <div className="text-start leading-tight">
              <span className="font-display text-base sm:text-lg block">Exam Store</span>
              <span className="text-[10px] font-mono text-blue-700 dark:text-blue-400">
                {isAr ? 'بوابة التحقق والأمان المؤسسي' : 'INSTITUTIONAL EXAM GATEWAY'}
              </span>
            </div>
          </button>
          <div className="flex items-center gap-3 shrink-0">
            <DialectSwitcher />
            <ThemeToggleSwitch size="sm" />
          </div>
        </div>
      </header>

      <main className="flex-1 bg-blueprint-grid py-8 sm:py-12 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Refined Institutional Security & Quality Column */}
          <aside className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-blue-800 via-blue-900 to-slate-900 text-white border border-blue-700/60 p-7 space-y-6 shadow-lg">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono text-blue-200">
              <ShieldCheck className="w-4 h-4 text-teal-300" />
              <span>ZERO-TRUST · ACTIVE DEVICE SHIELD</span>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                {isAr
                  ? 'بيئة معزولة ومؤمّنة بالكامل لصناعة الامتحانات الرسمية'
                  : 'Isolated & Hardened Workspace for Official Examination Design'}
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/85 leading-relaxed">
                {isAr
                  ? 'كل حساب معلم معزول كلياً بصلاحيات محمية، وبصمة جلسة مرتبطة بالجهاز مع رصد وحظر تلقائي لمحاولات الاختراق.'
                  : 'Every educator workspace is strictly isolated, session-bound to verified devices, and guarded by automated intrusion banning.'}
              </p>
            </div>

            {/* Miniature Certified A4 Security Summary */}
            <div className="rounded-xl bg-slate-950/35 border border-white/15 p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-blue-200 border-b border-white/15 pb-2">
                <span>HMAC-SHA256 PAPER SEAL</span>
                <span className="text-teal-300 font-bold">VERIFIED</span>
              </div>
              <div className="space-y-2.5 text-xs text-blue-50/90">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                  <span>{isAr ? 'عزل تام لبنوك الأسئلة والنماذج وصور الهوية' : 'Complete tenant isolation for banks & ID photos'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                  <span>{isAr ? 'مكتبات الهندسة المستوية والفيزياء CAD + OMR' : 'Interactive Geometry & Physics CAD + OMR'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                  <span>{isAr ? 'حماية ضد انتحال الجلسات ومحاولات السحب الآلي' : 'Active anti-hijack & intrusion device banning'}</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Crisp Elevated Form Surface */}
          <div className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-9 space-y-6">
            <div className="space-y-1.5 border-b border-slate-100 dark:border-slate-800 pb-5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">{title}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export function LoginPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, apiFetch, setAuthToken, setUser, adminNeedsSetup, notify } = useApp();
  const isAr = language === 'ar';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      notify(isAr ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully', 'success');
      onNavigate(res.user.role === 'admin' ? 'admin' : 'dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={isAr ? 'تسجيل الدخول إلى منصة Exam Store' : 'Sign In to Exam Store'}
      subtitle={
        isAr
          ? 'ادخل ببريدك الإلكتروني وكلمة المرور للوصول إلى مجلدات الامتحانات أو لوحة الإدارة.'
          : 'Sign in with your educator or administrator credentials.'
      }
      onNavigate={onNavigate}
    >
      {adminNeedsSetup && (
        <div className="p-4 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-blue-900 dark:text-blue-200">
            <div className="font-bold">
              {isAr ? 'تهيئة حساب مدير المنصة لأول مرة' : 'First-Run Admin Setup Available'}
            </div>
            <div>
              {isAr
                ? 'لم يتم تعيين حساب الإدارة الأساسي بعد. يمكنك إعداد كلمة مرور الإدارة الآن.'
                : 'No administrator credential is configured yet. Claim the primary admin account now.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin-setup')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            {isAr ? 'إعداد حساب الإدارة' : 'Claim Admin Account'}
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">{isAr ? 'البريد الإلكتروني' : 'Email Address'}</label>
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@university.edu"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">{isAr ? 'كلمة المرور' : 'Password'}</label>
          <input
            type="password"
            required
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            onClick={() => onNavigate('reset')}
            className="text-blue-700 dark:text-blue-400 hover:underline"
          >
            {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
          >
            {isAr ? 'إنشاء حساب معلم جديد' : 'Create new teacher account'}
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
        >
          {submitting
            ? isAr ? 'جاري التحقق...' : 'Signing in...'
            : isAr ? 'تسجيل الدخول' : 'Sign In'}
        </button>
      </form>
    </AuthShell>
  );
}

export function RegisterTeacherPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, apiFetch, uploadImage, setAuthToken, setUser, notify } = useApp();
  const isAr = language === 'ar';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'ar' | 'en'>('ar');
  const [idImageUrl, setIdImageUrl] = useState('');
  const [uploadingId, setUploadingId] = useState(false);

  const [challengeQuestion, setChallengeQuestion] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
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
    try {
      const res = await fetch('/api/auth/challenge');
      if (res.ok) {
        const data = (await res.json()) as { question: string; token: string };
        setChallengeQuestion(data.question);
        setChallengeToken(data.token);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadChallenge();
  }, []);

  // Client-side feedback for 4-part Arabic name
  const arabicWords = fullName
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter((w) => /^[\u0621-\u064A\u0671-\u06D3]{2,}$/.test(w));
  const isNameValid = arabicWords.length >= 4;

  const handleIdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(true);
    setError('');
    try {
      const url = await uploadImage(file, 'id');
      setIdImageUrl(url);
      notify(isAr ? 'تم رفع صورة الهوية بنجاح' : 'ID photo uploaded', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingId(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isNameValid) {
      setError(
        isAr
          ? 'يجب كتابة الاسم رباعياً باللغة العربية (أربعة أسماء عربية صحيحة على الأقل).'
          : 'Please enter a valid 4-part full name in Arabic script.'
      );
      return;
    }
    if (!idImageUrl) {
      setError(isAr ? 'رفع صورة الهوية / الغلاف الشخصي مطلوب للتحقق.' : 'ID verification image upload is required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          phone,
          email,
          password,
          confirmPassword,
          institution,
          specialization,
          preferredLanguage,
          idImageUrl,
          challengeToken,
          challengeAnswer,
          turnstileToken: turnstileToken || undefined,
        }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      notify(isAr ? 'تم إرسال طلب التسجيل للمراجعة' : 'Registration submitted', 'success');
      onNavigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
      loadChallenge();
      setChallengeAnswer('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={isAr ? 'إنشاء حساب معلم / عضو هيئة تدريس' : 'Teacher Academic Registration'}
      subtitle={
        isAr
          ? 'تُراجع بيانات الهوية والاسم الرباعي من قبل إدارة المنصة قبل تفعيل لوحة التحكم لضمان الموثوقية الأكاديمية.'
          : 'Full 4-part Arabic name and verification photo are reviewed by administration before activation.'
      }
      onNavigate={onNavigate}
    >
      {error && (
        <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="text-xs font-bold text-blue-700 dark:text-blue-400 border-b border-slate-100 dark:border-slate-800 pb-2">
          {isAr ? '1. البيانات الشخصية والأكاديمية' : '1. Personal & Academic Details'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="block text-sm font-medium">
              {isAr ? 'الاسم رباعي باللغة العربية (إلزامي)' : 'Full 4-Part Arabic Name (Required)'}
            </label>
            <input
              type="text"
              required
              dir="rtl"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: أحمد محمد محمود إبراهيم"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className={`text-xs flex items-center gap-1.5 ${isNameValid ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}>
              {isNameValid ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
              <span>
                {isAr
                  ? `عدد الأسماء العربية الصحيحة المدخلة: ${arabicWords.length} / 4`
                  : `Valid Arabic name parts detected: ${arabicWords.length} / 4`}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'رقم الهاتف' : 'Phone Number'}</label>
            <input
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+20 100 000 0000"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'البريد الإلكتروني' : 'Email Address'}</label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="faculty@university.edu"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'المؤسسة التعليمية (الجامعة / المدرسة)' : 'Institution / School'}</label>
            <input
              type="text"
              required
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder={isAr ? 'جامعة القاهرة / مدرسة النور الثانوية' : 'Cairo University'}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'التخصص / المادة العلمية' : 'Specialization / Subject'}</label>
            <input
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder={isAr ? 'الفيزياء / الرياضيات / اللغة العربية' : 'Physics / Mathematics'}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'كلمة المرور (8 أحرف على الأقل)' : 'Password (min 8 chars)'}</label>
            <input
              type="password"
              required
              minLength={8}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}</label>
            <input
              type="password"
              required
              minLength={8}
              dir="ltr"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'اللغة المفضلة للواجهة' : 'Preferred Language'}</label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value === 'en' ? 'en' : 'ar')}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">
              {isAr ? `التحقق البشري: ما ناتج (${challengeQuestion})؟` : `Human Verification: What is (${challengeQuestion})?`}
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={challengeAnswer}
              onChange={(e) => setChallengeAnswer(e.target.value)}
              placeholder={isAr ? 'اكتب الناتج الرقمي' : 'Enter numeric answer'}
              className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          {turnstileSiteKey && (
            <div className="sm:col-span-2 pt-1">
              <div
                className="cf-turnstile"
                data-sitekey={turnstileSiteKey}
                data-callback="__examstoreTurnstileCb"
              />
            </div>
          )}
        </div>

        {/* Mandatory ID / Verification Photo Upload */}
        <div className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">
                {isAr ? 'صورة شخصية أو بطاقة إثبات الهوية (إلزامي للتحقق)' : 'Verification Photo / ID Card (Mandatory)'}
              </div>
              <div className="text-xs text-slate-500">
                {isAr ? 'صيغ PNG أو JPEG أو WEBP بحد أقصى 5 ميجابايت.' : 'PNG, JPEG, or WEBP up to 5 MB.'}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">
              <Upload className="w-4 h-4" />
              <span>{uploadingId ? '...' : isAr ? 'اختيار صورة' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleIdUpload}
              />
            </label>
          </div>
          {idImageUrl && (
            <div className="flex items-center gap-3 pt-2">
              <img
                src={idImageUrl}
                alt="Uploaded verification"
                className="w-20 h-20 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {isAr ? 'تم رفع الصورة والتحقق من سلامتها.' : 'Photo uploaded and verified.'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="text-blue-700 dark:text-blue-400 hover:underline"
          >
            {isAr ? 'لديك حساب بالفعل؟ سجّل الدخول' : 'Already registered? Sign in'}
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingId}
          className="w-full py-3 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
        >
          {submitting
            ? isAr ? 'جاري إنشاء الحساب...' : 'Submitting application...'
            : isAr ? 'إرسال طلب إنشاء الحساب' : 'Submit Teacher Application'}
        </button>
      </form>
    </AuthShell>
  );
}

export function AdminBootstrapPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, apiFetch, setAuthToken, setUser, refreshBootstrap, notify } = useApp();
  const isAr = language === 'ar';
  const [fullName, setFullName] = useState('مدير منصة Exam Store');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; token: string }>('/api/auth/admin-setup', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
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
      title={isAr ? 'إعداد حساب الإدارة الأولي' : 'First-Run Administrator Setup'}
      subtitle={
        isAr
          ? 'عيّن البريد الإلكتروني وكلمة المرور لحساب مدير النظام الأساسي. يُقفل هذا المسار تلقائياً فور التفعيل.'
          : 'Configure the primary administrator email and password. This route locks permanently once claimed.'
      }
      onNavigate={onNavigate}
    >
      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">{error}</div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">{isAr ? 'اسم المدير' : 'Admin Name'}</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">{isAr ? 'بريد الإدارة' : 'Admin Email'}</label>
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@yourdomain.com"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium">{isAr ? 'كلمة مرور قوية (8 أحرف فأكثر)' : 'Strong Password (min 8 chars)'}</label>
          <input
            type="password"
            required
            minLength={8}
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
        >
          {submitting ? '...' : isAr ? 'حفظ وتفعيل حساب الإدارة' : 'Claim Administrator Account'}
        </button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { language, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [emailConfigured, setEmailConfigured] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string; emailDeliveryConfigured?: boolean }>('/api/auth/request-reset', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setInfoMsg(res.message);
      setEmailConfigured(res.emailDeliveryConfigured !== false);
      setStep('confirm');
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
      setError(isAr ? 'كلمة المرور وتأكيدها غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/confirm-reset', {
        method: 'POST',
        body: JSON.stringify({ email, code: otpCode, newPassword }),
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

  return (
    <AuthShell
      title={isAr ? 'استعادة كلمة المرور' : 'Reset Password'}
      subtitle={
        isAr
          ? 'أدخل بريدك المسجل لاستلام رمز تحقق مشفّر (6 أرقام) وتعيين كلمة مرور جديدة.'
          : 'Enter your registered email to receive a 6-digit verification code and set a new password.'
      }
      onNavigate={onNavigate}
    >
      {error && (
        <div className="p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'done' && (
        <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-800 dark:text-emerald-200 space-y-3">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
          >
            {isAr ? 'الانتقال لتسجيل الدخول' : 'Proceed to Sign In'}
          </button>
        </div>
      )}

      {step === 'request' && (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'البريد الإلكتروني المسجل' : 'Registered Email'}</label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="text-xs text-slate-600 dark:text-slate-400 hover:underline"
            >
              {isAr ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>{busy ? '...' : isAr ? 'إرسال رمز التحقق' : 'Send Reset Code'}</span>
            </button>
          </div>
        </form>
      )}

      {step === 'confirm' && (
        <form onSubmit={handleConfirmOtp} className="space-y-4">
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>{infoMsg}</span>
            </div>
            {!emailConfigured && (
              <div className="text-amber-700 dark:text-amber-400">
                {isAr
                  ? 'ملاحظة: خدمة البريد الإلكتروني غير مفعّلة في هذا الخادم بعد؛ يمكنك التواصل مع الإدارة أو إكمال إدخال الرمز إن تم تزويدك به.'
                  : 'Note: Automated email delivery is not configured on this instance yet; contact administration if no code arrives.'}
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
              className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'كلمة المرور الجديدة (8 أحرف فأكثر)' : 'New Password (min 8 chars)'}</label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              dir="ltr"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium">{isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}</label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              dir="ltr"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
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
              {isAr ? 'تغيير البريد أو إعادة الإرسال' : 'Change Email / Resend'}
            </button>
            <button
              type="submit"
              disabled={busy || otpCode.length !== 6}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60 whitespace-nowrap"
            >
              {busy ? '...' : isAr ? 'تأكيد وتحديث كلمة المرور' : 'Verify & Update Password'}
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}

export function AccountStatusGatePage({ onNavigate }: { onNavigate: (r: AppRoute) => void }) {
  const { user, language, logout, refreshUser, apiFetch, notify } = useApp();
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
          ? isAr ? 'حسابك قيد المراجعة الإدارية' : 'Application Under Review'
          : user.status === 'rejected'
          ? isAr ? 'تم رفض طلب التسجيل' : 'Application Rejected'
          : isAr ? 'تم إيقاف / حظر الحساب' : 'Account Suspended'
      }
      subtitle={
        isPending
          ? isAr
            ? 'شكراً لتسجيلك في منصة Exam Store. تقوم الإدارة بمراجعة بياناتك وصورة الهوية لتفعيل لوحة التحكم.'
            : 'Thank you for registering. Administration is reviewing your verification photo and academic profile.'
          : isAr
          ? 'لا يمكنك الدخول إلى لوحة التحكم حالياً. راجع الملاحظة الإدارية أدناه.'
          : 'Workspace access is currently disabled for this account.'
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
          <div className="space-y-1 text-sm">
            <div className="font-bold">{user.fullName}</div>
            <div className="text-xs opacity-90">
              {user.email} · {user.institution} ·{' '}
              {user.emailVerified
                ? isAr ? 'البريد الإلكتروني مؤكّد' : 'Email verified'
                : isAr ? 'بانتظار تأكيد البريد' : 'Email unverified'}
            </div>
            {user.statusReason && (
              <div className="pt-2 text-xs font-semibold">
                {isAr ? 'السبب / الملاحظة الإدارية:' : 'Admin Note:'} {user.statusReason}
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
                {sendBusy ? '...' : isAr ? 'إرسال / إعادة إرسال الرمز' : 'Send / Resend Code'}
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
                className="w-36 px-3 py-2 text-sm font-mono text-center tracking-widest rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
              <button
                type="submit"
                disabled={verifyBusy || verifyCode.length !== 6}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-blue-700 text-white disabled:opacity-50 whitespace-nowrap"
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
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isAr ? 'تحديث حالة الطلب' : 'Refresh Approval Status'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('landing');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {isAr ? 'تسجيل الخروج' : 'Sign Out'}
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
