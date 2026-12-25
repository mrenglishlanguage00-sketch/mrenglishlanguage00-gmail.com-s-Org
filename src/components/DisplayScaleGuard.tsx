import { useEffect, useState } from 'react';
import { Monitor, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickDialect } from '../i18n/translations';

export type UiScalePreset = 'compact' | 'standard' | 'comfortable';

const UI_SCALE_STORAGE_KEY = 'examstore_ui_scale';
const DISMISS_SESSION_KEY = 'examstore_zoom_notice_dismissed';

export function getSavedUiScale(): UiScalePreset {
  if (typeof window === 'undefined') return 'standard';
  const raw = window.localStorage.getItem(UI_SCALE_STORAGE_KEY);
  if (raw === 'compact' || raw === 'comfortable') return raw;
  return 'standard';
}

export function applyUiScale(preset: UiScalePreset): void {
  if (typeof document === 'undefined') return;
  if (preset === 'standard') {
    document.documentElement.removeAttribute('data-ui-scale');
  } else {
    document.documentElement.setAttribute('data-ui-scale', preset);
  }
  try {
    window.localStorage.setItem(UI_SCALE_STORAGE_KEY, preset);
  } catch {
    // ignore storage errors
  }
}

/**
 * Applies saved per-device UI scale (defaulting to standard 100% / 16px) and
 * shows a subtle, dismissible hint when a desktop browser tab is zoomed out
 * (browsers prohibit websites from overriding Ctrl+0 zoom directly).
 */
export function DisplayScaleGuard() {
  const { dialect } = useApp();
  const [zoomPctEstimate, setZoomPctEstimate] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    // Apply saved user scale (defaults strictly to standard 16px)
    applyUiScale(getSavedUiScale());

    if (typeof window === 'undefined') return;
    // Skip iframe previews (e.g., embedded preview pane) and touch/mobile devices
    let isTopWindow = false;
    try {
      isTopWindow = window.top === window.self;
    } catch {
      isTopWindow = false;
    }
    if (!isTopWindow) return;

    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const detectZoomOut = () => {
      const outer = window.outerWidth;
      const inner = window.innerWidth;
      if (!outer || !inner || outer < 900) {
        setZoomPctEstimate(null);
        return;
      }
      const ratio = outer / inner;
      // Zoomed-out detection (e.g., 67%, 75%, 80%, 90%) — avoids DevTools docked false positives
      if (ratio < 0.91 && ratio > 0.35) {
        setZoomPctEstimate(Math.round(ratio * 100));
      } else {
        setZoomPctEstimate(null);
      }
    };

    detectZoomOut();
    window.addEventListener('resize', detectZoomOut);
    return () => window.removeEventListener('resize', detectZoomOut);
  }, []);

  if (dismissed || zoomPctEstimate === null) return null;

  const isMac =
    typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent);
  const shortcut = isMac ? 'Cmd + 0' : 'Ctrl + 0';

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 w-[min(94vw,620px)] rounded-xl bg-slate-950/95 text-white border border-blue-400/40 shadow-2xl px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-md"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-blue-600/25 border border-blue-400/40 flex items-center justify-center shrink-0 text-blue-300">
          <Monitor className="w-4 h-4" />
        </div>
        <div className="text-xs leading-relaxed min-w-0">
          <span className="font-bold text-white">
            {pickDialect(
              dialect,
              `نسبة تكبير المتصفح الحالية قريبة من ${zoomPctEstimate}%`,
              `المتصفح مصغَّر حالياً لحوالي ${zoomPctEstimate}%`,
              `Browser zoom appears to be around ${zoomPctEstimate}%`
            )}
          </span>
          <span className="text-slate-300 ms-1.5">
            {pickDialect(
              dialect,
              `— اضغط ${shortcut} لضبط العرض على الحجم القياسي (100%).`,
              `— اضغط ${shortcut} عشان ترجعه للحجم الطبيعي (100%).`,
              `— press ${shortcut} to reset to standard 100% scale.`
            )}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            window.sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
          } catch {
            // ignore
          }
        }}
        aria-label={pickDialect(dialect, 'إغلاق التنبيه', 'إخفاء التنبيه', 'Dismiss notice')}
        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
