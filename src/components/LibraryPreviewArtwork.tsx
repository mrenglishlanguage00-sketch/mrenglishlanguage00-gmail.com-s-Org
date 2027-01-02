import React from 'react';

interface LibraryPreviewArtworkProps {
  slug: string;
}

/**
 * Crisp miniature vector preview header rendered inside each Add-on Library card
 * so teachers instantly see what kind of visual tools live inside each module.
 */
export const LibraryPreviewArtwork: React.FC<LibraryPreviewArtworkProps> = ({ slug }) => {
  switch (slug) {
    case 'plane_geometry':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#F0F6FF] via-white to-sky-100/70 dark:from-[#0C1D3A] dark:via-[#0B162C] dark:to-[#0F264A] border border-blue-100 dark:border-blue-900/50 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <pattern id="pg-grid" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M16 0H0v16" stroke="currentColor" className="text-blue-200/50 dark:text-blue-500/15" strokeWidth="0.6" />
            </pattern>
            <rect width="260" height="110" fill="url(#pg-grid)" />
            <circle cx="152" cy="56" r="36" stroke="#0B4CE6" strokeWidth="1.8" strokeDasharray="4 3" opacity="0.55" />
            <polygon points="48,88 188,88 118,22" fill="#0B4CE6" fillOpacity="0.1" stroke="#0A2558" strokeWidth="2.2" className="dark:stroke-sky-300" />
            <line x1="118" y1="22" x2="118" y2="88" stroke="#0B4CE6" strokeWidth="1.6" strokeDasharray="3 3" />
            <rect x="118" y="79" width="9" height="9" stroke="#0B4CE6" strokeWidth="1.5" fill="#DBEAFE" fillOpacity="0.7" />
            <path d="M72 88 A24 24 0 0 0 65 72" stroke="#D97706" strokeWidth="2" />
            <circle cx="48" cy="88" r="3.5" fill="#0B4CE6" />
            <circle cx="188" cy="88" r="3.5" fill="#0B4CE6" />
            <circle cx="118" cy="22" r="3.5" fill="#0B4CE6" />
            <text x="114" y="16" fill="#0A2558" className="dark:fill-sky-100" fontSize="11" fontWeight="800">أ</text>
            <text x="36" y="92" fill="#0A2558" className="dark:fill-sky-100" fontSize="11" fontWeight="800">ب</text>
            <text x="195" y="92" fill="#0A2558" className="dark:fill-sky-100" fontSize="11" fontWeight="800">ج</text>
            <text x="155" y="45" fill="#0B4CE6" className="dark:fill-sky-300" fontSize="10" fontWeight="700">90°</text>
          </svg>
        </div>
      );

    case 'physics_circuits':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-amber-50/80 via-white to-sky-50 dark:from-[#1B180B] dark:via-[#0D1526] dark:to-[#0C1D3A] border border-amber-200/70 dark:border-amber-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <rect x="42" y="24" width="176" height="62" rx="4" stroke="#0A2558" strokeWidth="2" className="dark:stroke-sky-200" />
            <rect x="96" y="16" width="46" height="16" rx="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <text x="119" y="27" textAnchor="middle" fill="#92400E" fontSize="9" fontWeight="800">R₁ = 6Ω</text>
            <line x1="34" y1="50" x2="50" y2="50" stroke="#0B4CE6" strokeWidth="3" />
            <line x1="38" y1="60" x2="46" y2="60" stroke="#0B4CE6" strokeWidth="2" />
            <text x="18" y="58" fill="#0B4CE6" className="dark:fill-sky-300" fontSize="9" fontWeight="800">12V</text>
            <circle cx="218" cy="55" r="13" fill="#FFFFFF" stroke="#059669" strokeWidth="2" />
            <text x="218" y="58.5" textAnchor="middle" fill="#059669" fontSize="10" fontWeight="900">A</text>
            <rect x="108" y="78" width="44" height="16" rx="3" fill="#DBEAFE" stroke="#0B4CE6" strokeWidth="2" />
            <text x="130" y="89" textAnchor="middle" fill="#0A2558" fontSize="9" fontWeight="800">R₂ = 4Ω</text>
          </svg>
        </div>
      );

    case 'chemistry_organic':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 dark:from-[#07211A] dark:via-[#0D1526] dark:to-[#0A2624] border border-emerald-200/70 dark:border-emerald-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <polygon points="88,26 116,42 116,74 88,90 60,74 60,42" stroke="#059669" strokeWidth="2.4" fill="#10B981" fillOpacity="0.1" />
            <circle cx="88" cy="58" r="15" stroke="#047857" strokeWidth="1.8" strokeDasharray="4 2" />
            <line x1="116" y1="42" x2="146" y2="30" stroke="#0F766E" strokeWidth="2.2" />
            <text x="150" y="34" fill="#065F46" className="dark:fill-emerald-300" fontSize="11" fontWeight="900">OH</text>
            <line x1="138" y1="64" x2="178" y2="64" stroke="#0A2558" strokeWidth="2" className="dark:stroke-sky-200" />
            <polygon points="178,60 186,64 178,68" fill="#0A2558" className="dark:fill-sky-200" />
            <text x="194" y="68" fill="#047857" className="dark:fill-emerald-300" fontSize="11" fontWeight="800">H₂O + CO₂</text>
          </svg>
        </div>
      );

    case 'algebra_studio':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/80 dark:from-[#12143A] dark:via-[#0D1526] dark:to-[#1C1438] border border-indigo-200/70 dark:border-indigo-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <line x1="25" y1="74" x2="235" y2="74" stroke="#64748B" strokeWidth="1.4" />
            <line x1="128" y1="12" x2="128" y2="98" stroke="#64748B" strokeWidth="1.4" />
            <path d="M58,18 Q128,128 198,18" stroke="#4F46E5" strokeWidth="2.8" fill="none" />
            <circle cx="88" cy="74" r="4" fill="#E11D48" />
            <circle cx="168" cy="74" r="4" fill="#E11D48" />
            <circle cx="128" cy="73" r="3" fill="#4F46E5" opacity="0.5" />
            <text x="180" y="34" fill="#4338CA" className="dark:fill-indigo-300" fontSize="11" fontWeight="800">f(x) = x² − 4</text>
          </svg>
        </div>
      );

    case 'booklets_studio':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#0A2558] via-[#0B4CE6] to-[#0D9488] border border-blue-200/60 dark:border-blue-800/60 flex items-center justify-center gap-3 px-4">
          <div className="h-24 w-18 rounded-lg bg-white/95 shadow-xl p-2 flex flex-col justify-between -rotate-3">
            <div className="h-2 w-full rounded bg-[#0B4CE6]" />
            <div className="space-y-1">
              <div className="h-1.5 w-4/5 rounded bg-slate-300" />
              <div className="h-1.5 w-full rounded bg-slate-200" />
              <div className="h-3.5 w-full rounded border border-blue-200 bg-blue-50" />
            </div>
            <div className="h-1 w-1/2 rounded bg-amber-400 self-center" />
          </div>
          <div className="h-24 w-18 rounded-lg bg-white shadow-2xl p-2 flex flex-col justify-between rotate-2">
            <div className="h-6 w-full rounded bg-gradient-to-br from-[#0D9488] to-[#0A2558]" />
            <div className="space-y-1">
              <div className="h-1.5 w-5/6 rounded bg-[#0A2558]/80" />
              <div className="h-1 w-3/4 rounded bg-slate-300" />
            </div>
            <div className="flex justify-between items-center">
              <div className="h-1.5 w-6 rounded bg-emerald-400" />
              <span className="text-[8px] font-black text-[#0B4CE6]">164+</span>
            </div>
          </div>
          <div className="h-24 w-18 rounded-lg bg-white/95 shadow-xl p-2 flex flex-col justify-between rotate-6 hidden sm:flex">
            <div className="h-2 w-2/3 rounded bg-rose-500" />
            <div className="grid grid-cols-2 gap-1">
              <div className="h-4 rounded bg-sky-100 border border-sky-200" />
              <div className="h-4 rounded bg-amber-100 border border-amber-200" />
            </div>
            <div className="h-1.5 w-full rounded bg-slate-200" />
          </div>
        </div>
      );

    case 'solid_geometry_3d':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-50 via-white to-slate-100 dark:from-[#121633] dark:to-[#0D1526] border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <polygon points="88,36 144,36 144,90 88,90" stroke="#4F46E5" strokeWidth="2" fill="#6366F1" fillOpacity="0.08" />
            <polygon points="116,18 172,18 172,72 116,72" stroke="#0A2558" strokeWidth="1.8" strokeDasharray="4 3" className="dark:stroke-sky-200" />
            <line x1="88" y1="36" x2="116" y2="18" stroke="#4F46E5" strokeWidth="1.8" />
            <line x1="144" y1="36" x2="172" y2="18" stroke="#4F46E5" strokeWidth="1.8" />
            <line x1="144" y1="90" x2="172" y2="72" stroke="#4F46E5" strokeWidth="1.8" />
            <line x1="88" y1="90" x2="116" y2="72" stroke="#4F46E5" strokeWidth="1.5" strokeDasharray="3 3" />
          </svg>
        </div>
      );

    case 'calculus_analysis':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-violet-50 via-white to-purple-50 dark:from-[#1A1233] dark:to-[#0D1526] border border-violet-100 dark:border-violet-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <path d="M68,86 L68,54 C96,20 138,18 164,60 L164,86 Z" fill="#7C3AED" fillOpacity="0.18" />
            <path d="M36,78 C80,16 142,10 182,76 C198,92 216,52 228,36" stroke="#7C3AED" strokeWidth="2.6" />
            <line x1="26" y1="86" x2="236" y2="86" stroke="#64748B" strokeWidth="1.4" />
            <text x="108" y="72" fill="#5B21B6" className="dark:fill-violet-300" fontSize="13" fontWeight="900">∫f(x)dx</text>
          </svg>
        </div>
      );

    case 'statistics_probability':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-teal-50 via-white to-cyan-50 dark:from-[#0A2524] dark:to-[#0D1526] border border-teal-100 dark:border-teal-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            {[28, 46, 72, 54, 34].map((h, i) => (
              <rect key={i} x={56 + i * 30} y={88 - h} width="24" height={h} rx="3" fill="#0D9488" fillOpacity={0.2 + i * 0.08} />
            ))}
            <path d="M36,88 C80,88 94,20 130,20 C166,20 180,88 224,88" stroke="#0F766E" strokeWidth="2.6" />
          </svg>
        </div>
      );

    case 'languages_translation_lab':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-violet-50 via-white to-sky-50 dark:from-[#1B1233] dark:to-[#0D1526] border border-violet-200/70 dark:border-violet-900/40 flex items-center justify-center gap-2.5 px-4">
          {['EN', 'IT', 'FR', 'DE', 'ع'].map((code, i) => (
            <div
              key={code}
              className="h-12 w-11 rounded-xl border border-violet-200 dark:border-violet-700/60 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-center font-black text-sm text-violet-700 dark:text-violet-300"
              style={{ transform: `translateY(${(i % 2 === 0 ? -4 : 4)}px)` }}
            >
              {code}
            </div>
          ))}
        </div>
      );

    case 'arabic_grammar_rhetoric':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-rose-50 via-amber-50/50 to-white dark:from-[#29101A] dark:to-[#0D1526] border border-rose-200/70 dark:border-rose-900/40 flex flex-col items-center justify-center gap-1.5">
          <div className="text-xl font-black text-rose-800 dark:text-rose-200 tracking-wide">
            النَّحوُ وَالبَلاغَةُ
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-amber-800 dark:text-amber-300">
            <span className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-900 border border-amber-200">مبتدأ مرفوع</span>
            <span className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-900 border border-rose-200">خبر</span>
          </div>
        </div>
      );

    case 'history_geography_atlas':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-sky-50 via-emerald-50/50 to-amber-50/60 dark:from-[#0B2330] dark:to-[#0D1526] border border-teal-200/70 dark:border-teal-900/40 flex items-center justify-center">
          <svg viewBox="0 0 260 110" className="h-full w-full" fill="none">
            <ellipse cx="130" cy="55" rx="66" ry="38" stroke="#0D9488" strokeWidth="1.8" fill="#14B8A6" fillOpacity="0.1" />
            <ellipse cx="130" cy="55" rx="30" ry="38" stroke="#0D9488" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="64" y1="55" x2="196" y2="55" stroke="#0D9488" strokeWidth="1.2" />
            <circle cx="116" cy="44" r="5" fill="#E11D48" />
            <circle cx="152" cy="64" r="5" fill="#0B4CE6" />
          </svg>
        </div>
      );

    case 'omr_bubble_grader':
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-sky-50 via-white to-indigo-50 dark:from-[#0C1D3A] dark:to-[#0D1526] border border-blue-200/70 dark:border-blue-900/40 flex items-center justify-center gap-3 px-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 shadow-sm grid grid-cols-4 gap-1.5">
            {Array.from({ length: 16 }).map((_, i) => (
              <span
                key={i}
                className={`h-3.5 w-3.5 rounded-full border ${
                  i === 1 || i === 6 || i === 8 || i === 15
                    ? 'bg-[#0B4CE6] border-[#0B4CE6]'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              />
            ))}
          </div>
          <div className="text-xs font-black text-[#0A2558] dark:text-sky-200 leading-tight">
            OMR<br />
            <span className="text-emerald-600 text-[11px]">QR Synced</span>
          </div>
        </div>
      );

    default:
      return (
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-gradient-to-br from-slate-100 via-white to-blue-50 dark:from-[#0E1A30] dark:to-[#0D1526] border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2">
          <div className="px-3 py-1.5 rounded-lg border-2 border-[#0B4CE6] bg-white dark:bg-slate-900 text-[10px] font-black text-[#0B4CE6]">Start</div>
          <span className="text-slate-400">→</span>
          <div className="px-2.5 py-1.5 rotate-45 rounded border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-[8px] font-black text-amber-800 dark:text-amber-200">
            <span className="-rotate-45 block">If?</span>
          </div>
          <span className="text-slate-400">→</span>
          <div className="px-3 py-1.5 rounded-lg border-2 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-[10px] font-black text-emerald-700 dark:text-emerald-300">End</div>
        </div>
      );
  }
};
