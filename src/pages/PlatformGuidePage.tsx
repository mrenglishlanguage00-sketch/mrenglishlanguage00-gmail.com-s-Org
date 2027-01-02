import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DialectSwitcher } from '../components/DialectSwitcher';
import { PlatformFooter } from '../components/PlatformFooter';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch';
import { InteractiveManualBook } from '../components/guide/InteractiveManualBook';
import { useApp } from '../context/AppContext';
import type { AppRoute } from './LandingPage';

export function PlatformGuidePage({
  onNavigate,
  embedded = false,
}: {
  onNavigate?: (r: AppRoute) => void;
  embedded?: boolean;
}) {
  const { language } = useApp();
  const isAr = language !== 'en';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={
        embedded
          ? 'min-h-full space-y-5'
          : 'min-h-screen bg-[#F4F9FF] dark:bg-[#060E1F] text-[#0A2558] dark:text-slate-100 flex flex-col'
      }
    >
      {!embedded && (
        <header className="sticky top-0 z-40 border-b border-blue-100/90 dark:border-blue-900/50 bg-white/90 dark:bg-[#081226]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3">
            <div className="flex items-center gap-3">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('landing')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] px-3 text-xs font-extrabold text-[#0A2558] dark:text-sky-100 hover:bg-[#0B4CE6] hover:text-white transition-colors cursor-pointer"
                >
                  <BackIcon className="h-4 w-4" />
                  <span>{isAr ? 'الرئيسية' : 'Home'}</span>
                </button>
              )}
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/image_23b4a220.png"
                  alt="Exam Store"
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-lg bg-white p-0.5 object-contain border border-blue-100"
                />
                <div>
                  <div className="text-sm font-black leading-tight text-[#0A2558] dark:text-white">
                    {isAr ? 'الموسوعة المصوّرة لدليل المنصة' : 'Illustrated Platform Encyclopedia'}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {isAr
                      ? '108 صفحة · 10 فصول بالفواصل الملونة'
                      : '108 pages · 10 color-tabbed chapters'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <DialectSwitcher />
              <ThemeToggleSwitch />
            </div>
          </div>
        </header>
      )}

      <main
        className={
          embedded
            ? 'space-y-4'
            : 'mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-5 sm:py-7 space-y-5'
        }
      >
        {embedded && (
          <div className="rounded-2xl border border-blue-100 dark:border-blue-900/50 bg-gradient-to-l from-[#0A2558] to-[#0B4CE6] p-5 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-sky-200 tabular-nums">
                {isAr
                  ? 'الدليل الموسوعي الشامل · 108 صفحة · 10 فصول ملونة'
                  : 'Complete Platform Encyclopedia · 108 pages · 10 color-coded chapters'}
              </div>
              <h2 className="mt-1 text-xl font-black">
                {isAr
                  ? 'شرح المنصة بالكامل بالصور والخطوات المرقّمة'
                  : 'Complete Visual Guide with Numbered Walkthroughs'}
              </h2>
            </div>
          </div>
        )}

        <InteractiveManualBook
          variant="full"
          isAr={isAr}
          allowFullscreen
          onNavigate={onNavigate}
        />
      </main>

      {!embedded && <PlatformFooter variant="compact" />}
    </div>
  );
}
