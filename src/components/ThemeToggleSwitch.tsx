import { useId } from 'react';
import { useApp } from '../context/AppContext';

export function ThemeToggleSwitch({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const { theme, toggleTheme, language } = useApp();
  const rawUid = useId().replace(/:/g, '');
  const nightGradId = `tts-night-${rawUid}`;
  const dayGradId = `tts-day-${rawUid}`;
  const glossGradId = `tts-gloss-${rawUid}`;
  const isDark = theme === 'dark';
  const isAr = language === 'ar';

  const dimensions =
    size === 'sm'
      ? { wrap: 'w-[72px] h-[34px]', orb: 'w-[28px] h-[28px]', shift: 'translate-x-[38px]' }
      : { wrap: 'w-[84px] h-[38px]', orb: 'w-[32px] h-[32px]', shift: 'translate-x-[46px]' };

  return (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      title={
        isAr
          ? isDark
            ? 'التبديل إلى الوضع النهاري (المضيء)'
            : 'التبديل إلى الوضع الليلي (الداكن)'
          : isDark
          ? 'Switch to Light Mode'
          : 'Switch to Dark Mode'
      }
      aria-label={
        isAr
          ? isDark
            ? 'تفعيل الوضع الفاتح'
            : 'تفعيل الوضع الداكن'
          : isDark
          ? 'Activate light mode'
          : 'Activate dark mode'
      }
      className={`group relative inline-flex items-center shrink-0 rounded-full p-[3px] overflow-hidden select-none transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${dimensions.wrap} ${
        isDark
          ? 'border border-indigo-400/40 shadow-[0_4px_14px_rgba(15,23,42,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)]'
          : 'border border-amber-400/65 shadow-[0_4px_14px_rgba(245,158,11,0.28),inset_0_1px_2px_rgba(255,255,255,0.75)]'
      }`}
    >
      {/* Dual-zone glossy sky & wave backdrop matching the Sun/Moon capsule design */}
      <svg
        viewBox="0 0 160 72"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={nightGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor="#0b1533" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <linearGradient id={dayGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="48%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id={glossGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {/* Deep Starry Night Background */}
        <rect x="0" y="0" width="160" height="72" fill={`url(#${nightGradId})`} />

        {/* Golden Amber Wave Flowing Smoothly Into Night */}
        <path
          d="M0,0 L74,0 C93,0 92,34 114,48 C128,57 144,61 160,62 L160,72 L0,72 Z"
          fill={`url(#${dayGradId})`}
        />
        <path
          d="M74,0 C93,0 92,34 114,48 C128,57 144,61 160,62"
          fill="none"
          stroke="#fef08a"
          strokeOpacity="0.5"
          strokeWidth="1.6"
        />

        {/* Twinkling Night Stars */}
        <path
          d="M112 16 L113.5 19.5 L117 21 L113.5 22.5 L112 26 L110.5 22.5 L107 21 L110.5 19.5 Z"
          fill="#f8fafc"
          opacity={isDark ? 0.95 : 0.72}
        />
        <circle cx="143" cy="18" r="2.2" fill="#e2e8f0" opacity={isDark ? 0.95 : 0.65} />
        <circle cx="146" cy="46" r="1.4" fill="#cbd5e1" opacity={isDark ? 0.85 : 0.5} />
        <circle cx="101" cy="36" r="1.2" fill="#bae6fd" opacity={isDark ? 0.75 : 0.4} />

        {/* Top Specular Gloss */}
        <rect x="0" y="0" width="160" height="72" fill={`url(#${glossGradId})`} />
      </svg>

      {/* Resting / Inactive Side Hints (Crisp 8-ray Sun on left when Dark, Luminous Crescent on right when Light) */}
      <span
        className={`pointer-events-none absolute start-2 flex items-center justify-center transition-opacity duration-300 ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className={`${size === 'sm' ? 'w-4 h-4' : 'w-[19px] h-[19px]'} text-white drop-shadow-[0_1px_3px_rgba(120,53,15,0.92)]`}
        >
          <circle cx="12" cy="12" r="4.3" fill="#fffbeb" stroke="#b45309" strokeOpacity="0.55" strokeWidth="0.9" />
          <g stroke="#fffbeb" strokeWidth="2.2" strokeLinecap="round">
            <line x1="12" y1="2.2" x2="12" y2="4.6" />
            <line x1="12" y1="19.4" x2="12" y2="21.8" />
            <line x1="2.2" y1="12" x2="4.6" y2="12" />
            <line x1="19.4" y1="12" x2="21.8" y2="12" />
            <line x1="5.08" y1="5.08" x2="6.78" y2="6.78" />
            <line x1="17.22" y1="17.22" x2="18.92" y2="18.92" />
            <line x1="18.92" y1="5.08" x2="17.22" y2="6.78" />
            <line x1="6.78" y1="17.22" x2="5.08" y2="18.92" />
          </g>
        </svg>
      </span>
      <span
        className={`pointer-events-none absolute end-2.5 flex items-center justify-center transition-opacity duration-300 ${
          isDark ? 'opacity-0' : 'opacity-90'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-slate-100 drop-shadow-[0_0_4px_rgba(255,255,255,0.45)]">
          <path
            d="M14.5 3.5a8.5 8.5 0 1 0 6 14.5A7.2 7.2 0 0 1 14.5 3.5Z"
            fill="currentColor"
          />
        </svg>
      </span>

      {/* Sliding Active Luminous Orb (Spinning Sun in Light Mode / Floating Crescent Moon in Dark Mode) */}
      <span
        className={`relative z-10 flex items-center justify-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          dimensions.orb
        } ${
          isDark
            ? `${dimensions.shift} bg-slate-900/90 border border-indigo-300/45 shadow-[0_0_12px_rgba(148,163,184,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)]`
            : 'translate-x-0 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 border border-white/75 shadow-[0_0_12px_rgba(251,191,36,0.75),inset_0_1px_2px_rgba(255,255,255,0.85)]'
        }`}
      >
        {isDark ? (
          <svg
            viewBox="0 0 24 24"
            className="w-[18px] h-[18px] text-slate-100 animate-moon-float drop-shadow-[0_0_6px_rgba(226,232,240,0.65)]"
            aria-hidden="true"
          >
            <path
              d="M14.8 3.4a8.6 8.6 0 1 0 5.8 14.8A7.3 7.3 0 0 1 14.8 3.4Z"
              fill="currentColor"
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-[20px] h-[20px] text-white animate-sun-spin drop-shadow-[0_1px_2px_rgba(180,83,9,0.5)]"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4.4" fill="currentColor" />
            <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
              <line x1="12" y1="2.3" x2="12" y2="4.7" />
              <line x1="12" y1="19.3" x2="12" y2="21.7" />
              <line x1="2.3" y1="12" x2="4.7" y2="12" />
              <line x1="19.3" y1="12" x2="21.7" y2="12" />
              <line x1="5.14" y1="5.14" x2="6.84" y2="6.84" />
              <line x1="17.16" y1="17.16" x2="18.86" y2="18.86" />
              <line x1="18.86" y1="5.14" x2="17.16" y2="6.84" />
              <line x1="6.84" y1="17.16" x2="5.14" y2="18.86" />
            </g>
          </svg>
        )}
      </span>
    </button>
  );
}
