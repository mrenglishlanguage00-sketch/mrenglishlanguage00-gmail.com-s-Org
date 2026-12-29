import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import { Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { DisplayScaleGuard } from './components/DisplayScaleGuard';
import { PlatformFooter } from './components/PlatformFooter';
import { AppProvider, useApp } from './context/AppContext';
import { pickDialect } from './i18n/translations';
import { AdminDashboard } from './pages/AdminDashboard';
import {
  AccountStatusGatePage,
  AdminBootstrapPage,
  LoginPage,
  RegisterTeacherPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import { LandingPage, type AppRoute } from './pages/LandingPage';
import { PlatformGuidePage } from './pages/PlatformGuidePage';
import { TeacherDashboard } from './pages/TeacherDashboard';

function SecurityBlockedScreen() {
  const { deviceBlocked, language, dialect, refreshBootstrap, clearDeviceBlocked } = useApp();
  const isAr = language === 'ar';
  if (!deviceBlocked) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/70 shadow-xl p-8 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-red-600 dark:text-red-400">
                {isAr ? 'حماية الامتحانات والحسابات' : 'Exam & Account Security Shield'}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white leading-tight">
                {isAr ? 'تم إيقاف الوصول مؤقتاً لحماية المنصة' : 'Access Temporarily Restricted for Security'}
              </h1>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-bold">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'سبب الإيقاف:' : 'Restriction Reason:'}</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{deviceBlocked.reason}</p>
            {deviceBlocked.deviceId && (
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>{isAr ? 'معرّف الجلسة/الجهاز:' : 'Reference ID:'}</span>
                <span className="text-red-600 dark:text-red-300 truncate">{deviceBlocked.deviceId}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>{isAr ? 'مدة الإيقاف:' : 'Duration:'}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {deviceBlocked.expiresAt
                  ? new Date(deviceBlocked.expiresAt).toLocaleString()
                  : isAr
                  ? 'قيد مراجعة الإدارة'
                  : 'Pending admin review'}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {isAr
              ? 'تحديث المتصفح أو تغيير الجهاز لا يؤدي لحظر حسابك؛ يقتصر الحظر على محاولات سحب بيانات الامتحانات أو اختراق الحسابات أو الوصول غير المصرح به لحماية بنوك الأسئلة والأوراق الرسمية.'
              : 'Normal browser updates or device switches never ban your account. Restrictions are reserved strictly for unauthorized access, automated scraping, or intrusion attempts to protect all exams.'}
          </p>

          <button
            type="button"
            onClick={async () => {
              clearDeviceBlocked();
              await refreshBootstrap();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-xs font-semibold text-white transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{pickDialect(dialect, 'إعادة فحص حالة الوصول', 'إعادة فحص الحالة', 'Re-check Access Status')}</span>
          </button>
        </div>
      </div>
      <PlatformFooter variant="compact" />
    </div>
  );
}

function AppRouter() {
  const { user, authLoading, adminNeedsSetup, deviceBlocked } = useApp();
  const ROUTE_STORAGE_KEY = 'examstore_last_route_v1';
  const VALID_PERSIST_ROUTES = new Set<AppRoute>(['landing', 'login', 'register', 'guide', 'dashboard', 'admin']);

  const [route, setRouteState] = useState<AppRoute>(() => {
    if (typeof window === 'undefined') return 'landing';
    const hash = window.location.hash || '';
    if (hash.includes('type=recovery') && hash.includes('access_token=')) {
      return 'reset';
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('portal') === 'admin-init' || hash === '#admin-setup') {
      return 'admin-setup';
    }
    const cleanHash = hash.replace(/^#/, '').split('?')[0] as AppRoute;
    if (VALID_PERSIST_ROUTES.has(cleanHash)) return cleanHash;
    try {
      const saved = window.localStorage.getItem(ROUTE_STORAGE_KEY) as AppRoute | null;
      if (saved && VALID_PERSIST_ROUTES.has(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'landing';
  });

  const setRoute = (next: AppRoute) => {
    setRouteState(next);
    if (typeof window === 'undefined') return;
    if (VALID_PERSIST_ROUTES.has(next)) {
      try {
        window.localStorage.setItem(ROUTE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      const nextHash = next === 'landing' ? '' : `#${next}`;
      const targetUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
      if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== targetUrl) {
        window.history.replaceState({}, document.title, targetUrl);
      }
    }
  };

  const [recoveryAccessToken, setRecoveryAccessToken] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const hash = window.location.hash || '';
    if (!hash.includes('type=recovery')) return '';
    const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
    return hashParams.get('access_token') || '';
  });

  // Clean recovery hash once captured into component state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (recoveryAccessToken && window.location.hash.includes('access_token=')) {
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    }
  }, [recoveryAccessToken]);

  // Guard authenticated & role-restricted routes cleanly via SPA state
  useEffect(() => {
    if (authLoading) return;
    if ((route === 'dashboard' || route === 'admin') && !user) {
      setRoute('login');
    } else if (route === 'admin' && user && user.role !== 'admin') {
      setRoute('dashboard');
    } else if (route === 'admin-setup' && !adminNeedsSetup) {
      if (typeof window !== 'undefined' && (window.location.search.includes('portal=admin-init') || window.location.hash === '#admin-setup')) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setRoute('login');
    }
  }, [authLoading, route, user, adminNeedsSetup]);

  if (deviceBlocked) {
    return <SecurityBlockedScreen />;
  }

  if (authLoading && (route === 'dashboard' || route === 'admin')) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (route === 'landing') return <LandingPage onNavigate={setRoute} />;
  if (route === 'login') return <LoginPage onNavigate={setRoute} />;
  if (route === 'register') return <RegisterTeacherPage onNavigate={setRoute} />;
  if (route === 'reset') {
    return (
      <ResetPasswordPage
        onNavigate={(next) => {
          setRecoveryAccessToken('');
          setRoute(next);
        }}
        initialRecoveryToken={recoveryAccessToken}
      />
    );
  }
  if (route === 'admin-setup') return <AdminBootstrapPage onNavigate={setRoute} />;
  if (route === 'guide') return <PlatformGuidePage onNavigate={setRoute} />;

  if (route === 'dashboard') {
    if (!user) return <LoginPage onNavigate={setRoute} />;
    if (user.role === 'teacher' && user.status !== 'approved') {
      return <AccountStatusGatePage onNavigate={setRoute} />;
    }
    if (user.role === 'admin') {
      return <AdminDashboard onNavigate={setRoute} />;
    }
    return <TeacherDashboard onNavigate={setRoute} />;
  }

  if (route === 'admin') {
    if (!user || user.role !== 'admin') return <LoginPage onNavigate={setRoute} />;
    return <AdminDashboard onNavigate={setRoute} />;
  }

  return <LandingPage onNavigate={setRoute} />;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ExamStore ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 space-y-4 text-center">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="font-display text-lg font-bold">
                حدث عارض غير متوقع في عرض الواجهة
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                تم حماية جلسة العمل وبياناتك بالكامل. يمكنك إعادة تنشيط العرض بأمان الآن.
              </p>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  if (typeof window !== 'undefined') window.location.reload();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>إعادة تنشيط الصفحة</span>
              </button>
            </div>
          </div>
          <PlatformFooter variant="compact" />
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <AppRouter />
        <DisplayScaleGuard />
      </AppProvider>
    </AppErrorBoundary>
  );
}
