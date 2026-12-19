import React from 'react';

interface PlatformFooterProps {
  variant?: 'full' | 'compact';
  className?: string;
  links?: React.ReactNode;
}

export function PlatformFooter({ variant = 'compact', className = '', links }: PlatformFooterProps) {
  const year = new Date().getFullYear();

  if (variant === 'full') {
    return (
      <footer
        dir="ltr"
        className={`no-print border-t border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-[#070B14] text-slate-600 dark:text-slate-400 transition-colors ${className}`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-200/70 dark:border-slate-800/70">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1 shadow-2xs flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/image_23b4a220.png"
                  alt="Exam Store"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-display text-base font-bold tracking-tight text-slate-950 dark:text-white">
                  Exam Store
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Institutional A4 Assessment Engineering &amp; Evaluation Platform
                </div>
              </div>
            </div>

            {links && <div className="flex flex-wrap items-center gap-6 text-xs font-semibold">{links}</div>}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Creative Architectural Engineering Colophon */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                aria-hidden="true"
                className="w-9 h-9 rounded-lg border-2 border-double border-blue-700/60 dark:border-blue-500/60 bg-blue-50/70 dark:bg-blue-950/40 flex items-center justify-center font-mono text-[11px] font-bold tracking-tighter text-blue-800 dark:text-blue-300 shrink-0"
              >
                ES·N
              </div>
              <div className="space-y-0.5">
                <div className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                  Designed &amp; Engineered by{' '}
                  <span className="font-display font-bold text-blue-700 dark:text-blue-400">Exam Store</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Programmed &amp; Crafted by{' '}
                  <span className="font-display font-bold text-slate-950 dark:text-white underline decoration-blue-600/40 dark:decoration-blue-400/50 underline-offset-4">
                    Noor Mohamed El-Saeed
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>A4 PRECISION ENGINE</span>
              <span aria-hidden="true">·</span>
              <span>© {year} EXAM STORE</span>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      dir="ltr"
      className={`no-print border-t border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#070B14]/85 backdrop-blur-md text-slate-600 dark:text-slate-400 ${className}`}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-md border border-blue-700/40 dark:border-blue-500/40 bg-blue-50/70 dark:bg-blue-950/40 flex items-center justify-center font-mono text-[9px] font-bold text-blue-800 dark:text-blue-300 shrink-0"
          >
            ES
          </span>
          <span>
            Designed &amp; Engineered by{' '}
            <strong className="font-display font-bold text-slate-900 dark:text-white">Exam Store</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span>Programmed by</span>
          <span className="font-display font-bold text-blue-700 dark:text-blue-400 underline decoration-blue-600/35 underline-offset-4">
            Noor Mohamed El-Saeed
          </span>
        </div>
      </div>
    </footer>
  );
}
