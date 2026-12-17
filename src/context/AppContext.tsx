import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AppLanguage, AppTheme, Plan, PlatformSettings, UiDialect, UserProfile } from '../types/exam';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface DeviceBlockedState {
  deviceId?: string;
  reason: string;
  bannedAt?: string;
  expiresAt?: string | null;
}

export function getOrCreateDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'srv_runtime_fp00';
  const KEY = 'examstore_device_fp';
  try {
    const existing = window.localStorage.getItem(KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,80}$/.test(existing)) {
      return existing;
    }
    const buf = new Uint8Array(12);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(buf);
    } else {
      for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
    const created = `fp_${hex}`;
    window.localStorage.setItem(KEY, created);
    return created;
  } catch {
    return 'fp_fallback_device_token_01';
  }
}

interface AppContextValue {
  language: AppLanguage;
  dialect: UiDialect;
  setDialect: (d: UiDialect) => void;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  authToken: string | null;
  setAuthToken: (token: string | null) => void;
  authLoading: boolean;
  deviceBlocked: DeviceBlockedState | null;
  clearDeviceBlocked: () => void;
  plans: Plan[];
  settings: PlatformSettings | null;
  adminNeedsSetup: boolean;
  refreshBootstrap: () => Promise<void>;
  refreshUser: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  uploadImage: (file: File, purpose: 'id' | 'logo' | 'question') => Promise<string>;
  logout: () => Promise<void>;
  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [dialect, setDialectState] = useState<UiDialect>(() => {
    if (typeof window === 'undefined') return 'ar_fusha';
    const savedDialect = window.localStorage.getItem('examstore_dialect');
    if (savedDialect === 'ar_fusha' || savedDialect === 'ar_egyptian' || savedDialect === 'en') {
      return savedDialect;
    }
    const savedLang = window.localStorage.getItem('examstore_lang');
    return savedLang === 'en' ? 'en' : 'ar_fusha';
  });

  const language: AppLanguage = dialect === 'en' ? 'en' : 'ar';

  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('examstore_theme') : null;
    return saved === 'dark' ? 'dark' : 'light'; // Light mode default
  });

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authToken, setAuthTokenState] = useState<string | null>(null);
  const authTokenRef = useRef<string | null>(null);
  const setAuthToken = useCallback((token: string | null) => {
    authTokenRef.current = token;
    setAuthTokenState(token);
  }, []);
  const [authLoading, setAuthLoading] = useState(true);
  const [deviceBlocked, setDeviceBlocked] = useState<DeviceBlockedState | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  // Sync HTML dir & lang + dialect persistence
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    window.localStorage.setItem('examstore_lang', language);
    window.localStorage.setItem('examstore_dialect', dialect);
  }, [language, dialect]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    window.localStorage.setItem('examstore_theme', theme);
  }, [theme]);

  const setDialect = (d: UiDialect) => setDialectState(d);
  const setLanguage = (lang: AppLanguage) =>
    setDialectState((prev) => (lang === 'en' ? 'en' : prev === 'ar_egyptian' ? 'ar_egyptian' : 'ar_fusha'));
  const toggleLanguage = () =>
    setDialectState((prev) => (prev === 'en' ? 'ar_fusha' : 'en'));
  const setTheme = (t: AppTheme) => setThemeState(t);
  const toggleTheme = () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));

  const handleBanResponse = useCallback((data: Record<string, unknown>) => {
    if (data && data.code === 'DEVICE_BANNED') {
      setAuthToken(null);
      setUser(null);
      setDeviceBlocked({
        deviceId: typeof data.deviceId === 'string' ? data.deviceId : undefined,
        reason:
          typeof data.banReason === 'string'
            ? data.banReason
            : typeof data.error === 'string'
            ? data.error
            : 'Device blocked by Active Security Shield.',
        bannedAt: typeof data.bannedAt === 'string' ? data.bannedAt : undefined,
        expiresAt:
          typeof data.expiresAt === 'string' || data.expiresAt === null
            ? (data.expiresAt as string | null)
            : undefined,
      });
      return true;
    }
    return false;
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      headers.set('X-Requested-With', 'XMLHttpRequest');
      headers.set('X-Device-Fingerprint', getOrCreateDeviceFingerprint());
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const currentToken = authTokenRef.current;
      if (currentToken) {
        headers.set('Authorization', `Bearer ${currentToken}`);
      }
      const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
      const refreshedHeaderToken = res.headers.get('X-Refreshed-Token');
      if (refreshedHeaderToken && authTokenRef.current !== refreshedHeaderToken) {
        setAuthToken(refreshedHeaderToken);
      }
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.status === 403 && handleBanResponse(data)) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Device access blocked.');
      }
      if (res.status === 401 && !url.startsWith('/api/auth/')) {
        try {
          const sessRes = await fetch('/api/auth/session', {
            headers: {
              'X-Requested-With': 'XMLHttpRequest',
              'X-Device-Fingerprint': getOrCreateDeviceFingerprint(),
            },
            credentials: 'include',
          });
          const sessData = (await sessRes.json().catch(() => ({}))) as {
            authenticated?: boolean;
            user?: UserProfile;
            token?: string;
          };
          if (sessRes.ok && sessData.authenticated && sessData.user) {
            setUser(sessData.user);
            if (sessData.token) {
              setAuthToken(sessData.token);
              headers.set('Authorization', `Bearer ${sessData.token}`);
            } else {
              headers.delete('Authorization');
            }
            const retryRes = await fetch(url, { ...options, headers, credentials: 'include' });
            const retryRefreshedToken = retryRes.headers.get('X-Refreshed-Token');
            if (retryRefreshedToken && authTokenRef.current !== retryRefreshedToken) {
              setAuthToken(retryRefreshedToken);
            }
            const retryData = (await retryRes.json().catch(() => ({}))) as Record<string, unknown>;
            if (retryRes.ok) {
              return retryData as T;
            }
            throw new Error((retryData as { error?: string }).error || `Request failed (${retryRes.status})`);
          }
          setAuthToken(null);
          setUser(null);
        } catch (retryErr) {
          if (retryErr instanceof Error && !retryErr.message.startsWith('Request failed')) {
            throw retryErr;
          }
          setAuthToken(null);
          setUser(null);
        }
      }
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [handleBanResponse, setAuthToken]
  );

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap', {
        headers: {
          'X-Device-Fingerprint': getOrCreateDeviceFingerprint(),
        },
        credentials: 'include',
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.status === 403 && handleBanResponse(data)) {
        return;
      }
      if (res.ok) {
        setDeviceBlocked(null);
        setPlans((data.plans as Plan[]) || []);
        setSettings((data.settings as PlatformSettings) || null);
        setAdminNeedsSetup(Boolean(data.adminNeedsSetup));
      }
    } catch {
      // ignore transient error
    }
  }, [handleBanResponse]);

  const refreshUser = useCallback(async () => {
    setAuthLoading(true);
    try {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
        'X-Device-Fingerprint': getOrCreateDeviceFingerprint(),
      };
      const currentToken = authTokenRef.current;
      if (currentToken) {
        headers.Authorization = `Bearer ${currentToken}`;
      }
      const res = await fetch('/api/auth/session', {
        headers,
        credentials: 'include',
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.status === 403 && handleBanResponse(data)) {
        return;
      }
      if (res.ok && data.authenticated && data.user) {
        setUser((data as { user: UserProfile }).user);
        if (typeof data.token === 'string' && data.token && authTokenRef.current !== data.token) {
          setAuthToken(data.token);
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [handleBanResponse, setAuthToken]);

  useEffect(() => {
    refreshBootstrap();
    refreshUser();
  }, [refreshBootstrap, refreshUser]);

  const uploadImage = useCallback(
    async (file: File, purpose: 'id' | 'logo' | 'question'): Promise<string> => {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        throw new Error(
          language === 'ar'
            ? 'نوع الملف غير مدعوم. يُسمح فقط بـ PNG و JPEG و WEBP.'
            : 'Unsupported image type. Allowed: PNG, JPEG, WEBP.'
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error(
          language === 'ar' ? 'حجم الصورة يتجاوز الحد الأقصى (5 ميجابايت).' : 'Image exceeds 5 MB limit.'
        );
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const result = await apiFetch<{ url: string }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, purpose }),
      });
      return result.url;
    },
    [apiFetch, language]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
  }, [apiFetch]);

  return (
    <AppContext.Provider
      value={{
        language,
        dialect,
        setDialect,
        setLanguage,
        toggleLanguage,
        theme,
        setTheme,
        toggleTheme,
        user,
        setUser,
        authToken,
        setAuthToken,
        authLoading,
        deviceBlocked,
        clearDeviceBlocked: () => setDeviceBlocked(null),
        plans,
        settings,
        adminNeedsSetup,
        refreshBootstrap,
        refreshUser,
        apiFetch,
        uploadImage,
        logout,
        toasts,
        notify,
      }}
    >
      {children}
      {/* Clean toast stack */}
      {toasts.length > 0 && (
        <div className="no-print fixed bottom-5 end-5 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={`px-4 py-3 rounded-lg border text-sm font-medium shadow-md transition-all ${
                t.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                  : t.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
