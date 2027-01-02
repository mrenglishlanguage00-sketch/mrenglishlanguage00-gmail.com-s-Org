import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Compass,
  FileText,
  Lightbulb,
  List,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PlatformScreenMockup } from './PlatformScreenMockup';
import {
  buildPlatformManual,
  type ManualChapterDef,
  type ManualPage,
} from '../../lib/platformManualData';
import type { AppRoute } from '../../pages/LandingPage';

const CHAPTER_COLORS_10 = [
  '#DC2626',
  '#059669',
  '#0B4CE6',
  '#D97706',
  '#7C3AED',
  '#0D9488',
  '#E11D48',
  '#4F46E5',
  '#EA580C',
  '#0F172A',
];

export interface InteractiveManualBookProps {
  /** 'showcase' = tactile compact e-book (for Landing Page hero slot), 'full' = full reading workstation */
  variant?: 'showcase' | 'full';
  isAr: boolean;
  /** Initial page (1..108) */
  initialPage?: number;
  /** Allow clicking Maximize / Expand into fullscreen reader overlay */
  allowFullscreen?: boolean;
  /** Optional navigation handler for CTA buttons inside Cover/Back Cover */
  onNavigate?: (r: AppRoute) => void;
  /** Controlled callback when closing a fullscreen modal (internal use) */
  onCloseFullscreen?: () => void;
  /** Extra label if rendered inside fullscreen modal */
  isFullscreenModal?: boolean;
  /** Optional external page sync when opening/closing fullscreen */
  onPageChange?: (page: number) => void;
  /** Show compact print button in full mode */
  showPrint?: boolean;
}

function ManualSheetView({
  page,
  chapters,
  totalPages,
  isAr,
  compact = false,
  onJumpToPage,
  onNavigate,
  onZoomScreen,
}: {
  page: ManualPage;
  chapters: ManualChapterDef[];
  totalPages: number;
  isAr: boolean;
  compact?: boolean;
  onJumpToPage: (p: number) => void;
  onNavigate?: (r: AppRoute) => void;
  onZoomScreen?: (page: ManualPage) => void;
}) {
  const dir = isAr ? 'rtl' : 'ltr';
  const minHClass = compact ? 'min-h-[455px] sm:min-h-[510px]' : 'min-h-[680px]';
  const padClass = compact ? 'p-4 sm:p-5' : 'p-6 sm:p-8';

  if (page.kind === 'cover') {
    return (
      <div
        dir={dir}
        className={`relative flex h-full ${minHClass} flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#06183A] via-[#0A2558] to-[#0B4CE6] ${padClass} text-white shadow-[0_28px_60px_-24px_rgba(10,37,88,0.65)]`}
      >
        <div
          className="pointer-events-none absolute -top-24 -end-24 h-64 w-64 rounded-full border-[28px] border-white/[0.06]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 -start-20 h-56 w-56 rounded-full border border-sky-300/20 bg-sky-400/5"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 start-0 flex w-2.5 flex-col"
          aria-hidden="true"
        >
          {CHAPTER_COLORS_10.map((c, idx) => (
            <div key={idx} className="flex-1" style={{ backgroundColor: c }} />
          ))}
        </div>

        <div className={`relative flex flex-wrap items-center justify-between gap-2 border-b border-white/15 ${compact ? 'pb-3 ps-2.5' : 'pb-5 ps-3'}`}>
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/image_23b4a220.png"
              alt="Exam Store"
              referrerPolicy="no-referrer"
              className={`${compact ? 'h-8 w-8' : 'h-10 w-10'} rounded-xl bg-white p-1 object-contain shadow-md`}
            />
            <div>
              <div className={`${compact ? 'text-xs' : 'text-sm'} font-black tracking-wide`}>
                Exam Store
              </div>
              <div className="text-[10.5px] font-semibold text-sky-200">
                {isAr ? 'الدليل الموسوعي الرسمي للمنصة' : 'Official Platform Encyclopedia'}
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-amber-300/40 bg-amber-300/15 px-2.5 py-1 text-[10.5px] font-extrabold text-amber-200 tabular-nums">
            {totalPages} {isAr ? 'صفحة · 10 فصول' : 'pp. · 10 Ch.'}
          </div>
        </div>

        <div className={`relative my-auto ${compact ? 'py-4 ps-2.5 space-y-3' : 'py-8 ps-3 space-y-5'}`}>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {isAr
              ? 'مشروح خطوة بخطوة باللقطات التوضيحية والفواصل الملونة'
              : 'Illustrated step-by-step manual with color index tabs'}
          </div>
          <h2
            className="font-display font-black leading-[1.2] tracking-tight"
            style={{
              fontSize: compact ? 'clamp(1.25rem, 2.2vw, 1.75rem)' : 'clamp(1.85rem, 3.2vw, 3rem)',
            }}
          >
            {isAr ? page.titleAr : page.titleEn}
          </h2>
          <p className={`${compact ? 'text-xs line-clamp-3' : 'text-sm sm:text-base max-w-2xl'} leading-relaxed text-sky-100/90`}>
            {isAr ? page.subtitleAr : page.subtitleEn}
          </p>

          <div className={`grid ${compact ? 'grid-cols-2 gap-1.5' : 'grid-cols-2 sm:grid-cols-5 gap-2 pt-2'}`}>
            {chapters.slice(0, compact ? 6 : 10).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToPage(ch.startPage);
                }}
                className="group flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-2 py-1.5 text-start backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
              >
                <span
                  className="h-5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: ch.color }}
                />
                <div className="min-w-0">
                  <div className="text-[9.5px] font-black text-sky-200 tabular-nums">
                    {ch.code} · {ch.startPage}–{ch.endPage}
                  </div>
                  <div className="truncate text-[10.5px] font-bold text-white">
                    {isAr ? ch.tabLabelAr : ch.tabLabelEn}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className={`flex flex-wrap items-center gap-2 ${compact ? 'pt-1' : 'pt-3'}`}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpToPage(2);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl bg-white ${compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'} font-black text-[#0A2558] shadow-lg transition hover:bg-sky-50 cursor-pointer`}
            >
              <List className="h-3.5 w-3.5 text-[#0B4CE6]" />
              {isAr ? 'افتح الفهرس الملوّن' : 'Open Color TOC'}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpToPage(3);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 ${compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-sm'} font-bold text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              {isAr ? 'ابدأ الفصل الأول' : 'Start Ch. 01'}
            </button>
          </div>
        </div>

        <div className={`relative flex items-center justify-between gap-2 border-t border-white/15 ${compact ? 'pt-2.5 ps-2.5 text-[10px]' : 'pt-4 ps-3 text-[11px]'} font-semibold text-sky-200/90`}>
          <span className="truncate">
            {isAr
              ? 'اضغط لتقليب الصفحات إلكترونياً أو اختر أي شريط ملوّن'
              : 'Flip electronically or jump via colored side tabs'}
          </span>
          <span className="tabular-nums font-black text-white shrink-0">
            {isAr ? `ص 1 / ${totalPages}` : `p.1 / ${totalPages}`}
          </span>
        </div>
      </div>
    );
  }

  if (page.kind === 'toc') {
    return (
      <div
        dir={dir}
        className={`flex h-full ${minHClass} flex-col justify-between rounded-2xl border border-blue-100 bg-white ${padClass} text-[#0A2558] shadow-[0_18px_45px_-22px_rgba(10,37,88,0.22)]`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#0B4CE6] pb-2.5">
            <div className="flex items-center gap-2">
              <div className={`${compact ? 'h-7 w-7' : 'h-9 w-9'} flex items-center justify-center rounded-xl bg-[#0B4CE6] text-white shadow-sm shrink-0`}>
                <List className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
              </div>
              <div className="min-w-0">
                <h2 className={`${compact ? 'text-sm' : 'text-lg sm:text-xl'} font-black text-[#0A2558] truncate`}>
                  {isAr ? page.titleAr : page.titleEn}
                </h2>
                {!compact && (
                  <p className="text-xs text-slate-500">
                    {isAr ? page.subtitleAr : page.subtitleEn}
                  </p>
                )}
              </div>
            </div>
            <span className="text-[11px] font-extrabold text-[#0B4CE6] tabular-nums shrink-0">
              {totalPages} {isAr ? 'صفحة' : 'pp.'}
            </span>
          </div>

          <div className={`mt-3 grid ${compact ? 'grid-cols-2 gap-2' : 'grid-cols-1 sm:grid-cols-2 gap-3'}`}>
            {chapters.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToPage(ch.startPage);
                }}
                className={`group flex items-start gap-2 rounded-xl border border-slate-200/90 bg-[#F9FBFF] ${compact ? 'p-2' : 'p-3'} text-start transition hover:border-[#0B4CE6]/40 hover:bg-white hover:shadow-md cursor-pointer`}
              >
                <div
                  className={`flex ${compact ? 'h-7 w-7 text-[10px]' : 'h-10 w-10 text-xs'} shrink-0 items-center justify-center rounded-lg text-white font-black shadow-sm tabular-nums`}
                  style={{ backgroundColor: ch.color }}
                >
                  {ch.code}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className={`truncate ${compact ? 'text-[10.5px]' : 'text-xs sm:text-sm'} font-black text-[#0A2558] group-hover:text-[#0B4CE6]`}>
                      {isAr ? ch.tabLabelAr : ch.tabLabelEn}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-black text-white tabular-nums shrink-0"
                      style={{ backgroundColor: ch.color }}
                    >
                      {ch.startPage}–{ch.endPage}
                    </span>
                  </div>
                  {!compact && (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {isAr ? ch.summaryAr : ch.summaryEn}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5 text-[10px] font-bold text-slate-500">
          <span className="truncate">
            {isAr
              ? 'اضغط على أي فصل للانتقال الفوري إلى صفحته'
              : 'Click any chapter to jump immediately'}
          </span>
          <span className="rounded-md bg-[#0A2558] px-2 py-0.5 text-[10px] font-black text-white tabular-nums shrink-0">
            {isAr ? `ص ${page.pageNumber} / ${totalPages}` : `${page.pageNumber} / ${totalPages}`}
          </span>
        </div>
      </div>
    );
  }

  if (page.kind === 'divider') {
    const ch = chapters.find((c) => c.id === page.chapterId);
    return (
      <div
        dir={dir}
        className={`relative flex h-full ${minHClass} flex-col justify-between overflow-hidden rounded-2xl ${padClass} text-white shadow-[0_24px_50px_-22px_rgba(10,37,88,0.45)]`}
        style={{
          background: `linear-gradient(135deg, ${page.chapterColor} 0%, #0A1E46 125%)`,
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 -end-20 h-60 w-60 rounded-full border-[24px] border-white/10"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between border-b border-white/20 pb-3">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
            {isAr ? `فاصل الفصل ${page.chapterCode}` : `CHAPTER ${page.chapterCode}`}
          </span>
          {ch && (
            <span className="rounded-lg bg-white/20 px-2.5 py-0.5 text-[11px] font-black tabular-nums backdrop-blur-sm">
              {isAr ? `ص ${ch.startPage} – ${ch.endPage}` : `pp. ${ch.startPage}–${ch.endPage}`}
            </span>
          )}
        </div>

        <div className={`relative my-auto ${compact ? 'space-y-3 py-3' : 'space-y-5 py-6'}`}>
          <div className={`${compact ? 'text-5xl -mb-3' : 'text-7xl sm:text-8xl -mb-6'} font-display font-black leading-none text-white/20 tabular-nums select-none`}>
            {page.chapterCode}
          </div>
          <h2
            className="font-display font-black leading-tight text-white"
            style={{
              fontSize: compact ? '1.35rem' : 'clamp(1.6rem, 2.7vw, 2.4rem)',
            }}
          >
            {isAr ? page.titleAr : page.titleEn}
          </h2>
          <p className={`${compact ? 'text-xs' : 'text-sm sm:text-base'} max-w-xl leading-relaxed text-white/90`}>
            {isAr ? page.subtitleAr : page.subtitleEn}
          </p>

          {page.bodyAr.length > 0 && (
            <div className={`space-y-1.5 ${compact ? 'max-h-[155px] overflow-hidden' : 'pt-2 max-w-xl'}`}>
              {(isAr ? page.bodyAr : page.bodyEn).slice(0, compact ? 3 : 6).map((line, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 rounded-xl border border-white/20 bg-white/10 ${compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2.5 text-xs sm:text-sm'} font-medium text-white backdrop-blur-sm`}
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-[9.5px] font-black text-[#0A2558] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{line}</span>
                </div>
              ))}
            </div>
          )}

          {ch && (
            <div className="pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToPage(ch.startPage + 1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl bg-white ${compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-2.5 text-xs sm:text-sm'} font-black shadow-lg transition hover:bg-white/95 cursor-pointer`}
                style={{ color: page.chapterColor }}
              >
                <BookOpenCheck className="h-4 w-4" />
                {isAr ? 'ابدأ أول درس في هذا الفصل' : 'Open First Lesson'}
              </button>
            </div>
          )}
        </div>

        <div className="relative flex items-center justify-between border-t border-white/20 pt-2.5 text-[10.5px] font-bold text-white/85">
          <span>{ch ? (isAr ? ch.tabLabelAr : ch.tabLabelEn) : 'Exam Store'}</span>
          <span className="rounded-md bg-white/20 px-2 py-0.5 font-black text-white tabular-nums">
            {isAr ? `ص ${page.pageNumber} / ${totalPages}` : `${page.pageNumber} / ${totalPages}`}
          </span>
        </div>
      </div>
    );
  }

  if (page.kind === 'back_cover') {
    return (
      <div
        dir={dir}
        className={`relative flex h-full ${minHClass} flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B4CE6] via-[#0A2558] to-[#061533] ${padClass} text-white shadow-[0_28px_60px_-24px_rgba(10,37,88,0.65)]`}
      >
        <div
          className="pointer-events-none absolute inset-y-0 end-0 flex w-2.5 flex-col"
          aria-hidden="true"
        >
          {CHAPTER_COLORS_10.map((c, idx) => (
            <div key={idx} className="flex-1" style={{ backgroundColor: c }} />
          ))}
        </div>

        <div className="flex items-center justify-between border-b border-white/15 pb-3 pe-3">
          <span className="text-xs font-extrabold text-sky-200">
            {isAr ? 'خاتمة الموسوعة الإرشادية' : 'Back Cover'}
          </span>
          <span className="text-xs font-black tabular-nums text-white">
            {totalPages} / {totalPages}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4 py-4 pe-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 border border-white/25 shadow-lg">
            <BookOpenCheck className="h-6 w-6 text-amber-300" />
          </div>
          <h2 className={`${compact ? 'text-xl' : 'text-2xl sm:text-4xl'} font-display font-black leading-tight`}>
            {isAr ? page.titleAr : page.titleEn}
          </h2>
          <p className={`${compact ? 'text-xs' : 'text-sm sm:text-base'} leading-relaxed text-sky-100/90`}>
            {isAr ? page.subtitleAr : page.subtitleEn}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpToPage(2);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-black text-[#0A2558] shadow-lg transition hover:bg-sky-50 cursor-pointer"
            >
              <List className="h-4 w-4 text-[#0B4CE6]" />
              {isAr ? 'العودة إلى الفهرس' : 'Back to TOC'}
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate('register');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-300/20 px-4 py-2 text-xs sm:text-sm font-black text-amber-100 transition hover:bg-amber-300/30 cursor-pointer"
              >
                <Compass className="h-4 w-4" />
                {isAr ? 'أنشئ حساب معلم' : 'Register Account'}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-3 pe-3 text-[10.5px] font-semibold text-sky-200">
          <span>Exam Store · Official Manual</span>
          <span className="tabular-nums font-black text-white">
            {isAr ? `ص ${page.pageNumber} / ${totalPages}` : `${page.pageNumber} / ${totalPages}`}
          </span>
        </div>
      </div>
    );
  }

  // Standard Lesson or Reference Sheet
  const paragraphs = isAr ? page.bodyAr : page.bodyEn;
  const tip = isAr ? page.tipAr : page.tipEn;
  const ch = chapters.find((c) => c.id === page.chapterId);

  return (
    <div
      dir={dir}
      className={`relative flex h-full ${minHClass} flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-[#0A2558] shadow-[0_18px_45px_-24px_rgba(10,37,88,0.22)]`}
    >
      <div className="h-1.5 w-full" style={{ backgroundColor: page.chapterColor }} />

      <div className={`flex flex-1 flex-col ${compact ? 'p-3.5 sm:p-4' : 'p-5 sm:p-7'}`}>
        {/* Running Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex h-5 min-w-[24px] items-center justify-center rounded-md px-1 text-[10px] font-black text-white tabular-nums shrink-0"
              style={{ backgroundColor: page.chapterColor }}
            >
              {page.chapterCode}
            </span>
            <span className="truncate text-[11px] font-extrabold text-slate-600">
              {ch ? (isAr ? ch.tabLabelAr : ch.tabLabelEn) : ''}
            </span>
          </div>
          <span
            className="text-[10px] font-extrabold uppercase tracking-wide"
            style={{ color: page.chapterColor }}
          >
            {page.kind === 'reference'
              ? isAr
                ? 'مرجع تطبيقي'
                : 'Reference'
              : isAr
                ? 'شرح مصوّر'
                : 'Walkthrough'}
          </span>
        </div>

        {/* Title */}
        <div className={compact ? 'mt-2.5' : 'mt-4'}>
          <h3 className={`font-display ${compact ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'} font-black leading-snug text-[#0A2558]`}>
            {isAr ? page.titleAr : page.titleEn}
          </h3>
          <p className={`mt-0.5 ${compact ? 'text-[11px] line-clamp-2' : 'text-xs sm:text-[13px]'} leading-relaxed text-slate-500`}>
            {isAr ? page.subtitleAr : page.subtitleEn}
          </p>
        </div>

        {/* Visual Screenshot / Mockup (Click to enlarge full-size!) */}
        {page.screen && (
          <div
            className={`${compact ? 'mt-2.5' : 'mt-4'} group relative`}
            onClick={(e) => {
              if (!onZoomScreen) return;
              e.stopPropagation();
              onZoomScreen(page);
            }}
          >
            <div className={onZoomScreen ? 'cursor-zoom-in' : ''}>
              <PlatformScreenMockup
                screen={page.screen}
                color={page.chapterColor}
                isAr={isAr}
              />
            </div>
            {onZoomScreen && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onZoomScreen(page);
                }}
                className="absolute bottom-2.5 end-2.5 inline-flex items-center gap-1 rounded-lg bg-[#0A2558]/88 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-lg opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition hover:bg-[#0B4CE6] cursor-pointer"
                title={isAr ? 'تكبير الصورة بالكامل' : 'Enlarge image'}
              >
                <ZoomIn className="h-3 w-3" />
                {isAr ? 'تكبير الصورة' : 'Zoom Image'}
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className={`${compact ? 'mt-2.5 space-y-1' : 'mt-4 space-y-2'}`}>
          {(compact ? paragraphs.slice(0, 1) : paragraphs).map((para, idx) => (
            <p
              key={idx}
              className={`${compact ? 'text-[11px] line-clamp-2 leading-relaxed' : 'text-xs sm:text-[13px] leading-[1.75]'} text-slate-700`}
            >
              {para}
            </p>
          ))}
        </div>

        {/* Callouts */}
        {page.callouts.length > 0 && !compact && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {page.callouts.map((c) => (
              <div
                key={c.num}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200/90 bg-[#F8FAFF] p-2.5"
              >
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white shadow-sm tabular-nums"
                  style={{ backgroundColor: page.chapterColor }}
                >
                  {c.num}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-[#0A2558]">
                    {isAr ? c.titleAr : c.titleEn}
                  </div>
                  <div className="mt-0.5 text-[10.5px] leading-relaxed text-slate-600">
                    {isAr ? c.descAr : c.descEn}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {page.callouts.length > 0 && compact && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {page.callouts.slice(0, 4).map((c) => (
              <div
                key={c.num}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-[#F8FAFF] px-2 py-1"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-black text-white tabular-nums"
                  style={{ backgroundColor: page.chapterColor }}
                >
                  {c.num}
                </span>
                <span className="truncate text-[10px] font-bold text-[#0A2558]">
                  {isAr ? c.titleAr : c.titleEn}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Pro Tip */}
        {tip && !compact && (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-xl border p-3"
            style={{
              borderColor: `${page.chapterColor}33`,
              backgroundColor: `${page.chapterColor}0D`,
            }}
          >
            <Lightbulb
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: page.chapterColor }}
            />
            <p className="text-[11.5px] leading-relaxed text-slate-700">
              <strong className="font-black text-[#0A2558]">
                {isAr ? 'نصيحة احترافية: ' : 'Pro Tip: '}
              </strong>
              {tip}
            </p>
          </div>
        )}

        {/* Page Footer */}
        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[10px] font-bold text-slate-500">
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" style={{ color: page.chapterColor }} />
              {isAr ? 'موسوعة Exam Store' : 'Exam Store Manual'}
            </span>
            <span
              className="rounded-md px-2 py-0.5 text-[10.5px] font-black text-white tabular-nums"
              style={{ backgroundColor: page.chapterColor }}
            >
              {isAr
                ? `صفحة ${page.pageNumber} من ${totalPages}`
                : `Page ${page.pageNumber} of ${totalPages}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export const InteractiveManualBook: React.FC<InteractiveManualBookProps> = ({
  variant = 'full',
  isAr,
  initialPage = 1,
  allowFullscreen = true,
  onNavigate,
  onCloseFullscreen,
  isFullscreenModal = false,
  onPageChange,
  showPrint = true,
}) => {
  const { chapters, pages } = useMemo(() => buildPlatformManual(), []);
  const totalPages = pages.length;
  const isCompact = variant === 'showcase' && !isFullscreenModal;

  const [currentPage, setCurrentPage] = useState<number>(() =>
    Math.max(1, Math.min(totalPages, initialPage)),
  );
  const [spreadMode, setSpreadMode] = useState<boolean>(false);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [jumpInput, setJumpInput] = useState(String(initialPage));
  const [flipDir, setFlipDir] = useState<'none' | 'next' | 'prev'>('none');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [zoomedPage, setZoomedPage] = useState<ManualPage | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const stageTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setJumpInput(String(currentPage));
    onPageChange?.(currentPage);
  }, [currentPage, onPageChange]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  const triggerFlip = useCallback((dir: 'next' | 'prev') => {
    setFlipDir(dir);
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => setFlipDir('none'), 380);
  }, []);

  const jumpToPage = useCallback(
    (target: number) => {
      const clamped = Math.max(1, Math.min(totalPages, Math.round(target)));
      const nextPage =
        spreadMode && clamped > 1 && clamped < totalPages && clamped % 2 === 1
          ? clamped - 1
          : clamped;
      if (nextPage > currentPage) triggerFlip('next');
      else if (nextPage < currentPage) triggerFlip('prev');
      setCurrentPage(nextPage);
      setSearchFocused(false);
      if (!isCompact) {
        stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    },
    [currentPage, isCompact, spreadMode, totalPages, triggerFlip],
  );

  const goPrev = useCallback(() => {
    if (currentPage <= 1) return;
    triggerFlip('prev');
    if (spreadMode) {
      if (currentPage === 2) setCurrentPage(1);
      else if (currentPage === totalPages) setCurrentPage(Math.max(1, totalPages - 2));
      else setCurrentPage(Math.max(1, currentPage - 2));
    } else {
      setCurrentPage((p) => Math.max(1, p - 1));
    }
  }, [currentPage, spreadMode, totalPages, triggerFlip]);

  const goNext = useCallback(() => {
    if (currentPage >= totalPages) return;
    triggerFlip('next');
    if (spreadMode) {
      if (currentPage === 1) setCurrentPage(2);
      else setCurrentPage(Math.min(totalPages, currentPage + 2));
    } else {
      setCurrentPage((p) => Math.min(totalPages, p + 1));
    }
  }, [currentPage, spreadMode, totalPages, triggerFlip]);

  // Keyboard navigation for full/fullscreen mode
  useEffect(() => {
    if (isCompact) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomedPage) {
          setZoomedPage(null);
          return;
        }
        if (isFullscreenModal && onCloseFullscreen) {
          onCloseFullscreen();
          return;
        }
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        if (isAr) goPrev();
        else goNext();
      } else if (e.key === 'ArrowLeft') {
        if (isAr) goNext();
        else goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, isAr, isCompact, isFullscreenModal, onCloseFullscreen, zoomedPage]);

  // Lock body scroll when fullscreen overlay or image lightbox is open
  useEffect(() => {
    if (!fullscreenOpen && !zoomedPage) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [fullscreenOpen, zoomedPage]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return pages
      .filter((p) => {
        const hay = [
          p.titleAr,
          p.titleEn,
          p.subtitleAr,
          p.subtitleEn,
          String(p.pageNumber),
          ...p.bodyAr,
          ...p.bodyEn,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 14);
  }, [pages, searchQuery]);

  const primaryPage = pages[currentPage - 1] || pages[0];
  const showPair =
    !isCompact &&
    spreadMode &&
    currentPage >= 2 &&
    currentPage < totalPages &&
    Boolean(pages[currentPage]);
  const secondaryPage = showPair ? pages[currentPage] : null;
  const activeChapterId = primaryPage.chapterId;

  const flipTransformStyle: React.CSSProperties =
    flipDir === 'next'
      ? {
          transform: isAr
            ? 'perspective(1800px) rotateY(10deg) scale(0.985)'
            : 'perspective(1800px) rotateY(-10deg) scale(0.985)',
          opacity: 0.88,
        }
      : flipDir === 'prev'
        ? {
            transform: isAr
              ? 'perspective(1800px) rotateY(-10deg) scale(0.985)'
              : 'perspective(1800px) rotateY(10deg) scale(0.985)',
            opacity: 0.88,
          }
        : {
            transform: 'perspective(1800px) rotateY(0deg) scale(1)',
            opacity: 1,
          };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpInput, 10);
    if (!Number.isNaN(parsed)) jumpToPage(parsed);
  };

  const adjustZoom = (delta: number) => {
    setZoomPct((z) => Math.max(85, Math.min(145, z + delta)));
  };

  // --- COMPACT INTERACTIVE E-BOOK SHOWCASE (Landing Page slot!) ---
  if (isCompact) {
    return (
      <>
        <div className="w-full max-w-[680px] flex flex-col items-center gap-4">
          {/* Open Physical-Feeling E-Book with Peeking 10 Color Edge Tabs */}
          <div className="relative w-full">
            {/* Soft pedestal glow */}
            <div
              className="pointer-events-none absolute -bottom-3 inset-x-8 h-12 rounded-full bg-[#0B4CE6]/20 blur-2xl dark:bg-sky-500/20"
              aria-hidden="true"
            />

            <div className="relative flex items-stretch">
              {/* Vertical 10-Chapter Mini Color Tabs on Edge */}
              <div
                aria-label={isAr ? 'فواصل الفصول الملونة' : 'Colored chapter tabs'}
                className="hidden sm:flex w-[34px] shrink-0 flex-col justify-between gap-[3px] py-3 z-20"
              >
                {chapters.map((ch) => {
                  const isActive = activeChapterId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => jumpToPage(ch.startPage)}
                      title={`${ch.code} · ${isAr ? ch.tabLabelAr : ch.tabLabelEn} (ص ${ch.startPage}–${ch.endPage})`}
                      style={{ backgroundColor: ch.tabBg }}
                      className={`group flex-1 flex items-center justify-center text-[9.5px] font-black text-white shadow-sm transition-all cursor-pointer tabular-nums ${
                        isAr ? 'rounded-s-lg' : 'rounded-e-lg'
                      } ${
                        isActive
                          ? 'scale-[1.12] -me-1 ring-2 ring-white z-30 shadow-md'
                          : 'opacity-85 hover:opacity-100 hover:scale-[1.06]'
                      }`}
                    >
                      {ch.code}
                    </button>
                  );
                })}
              </div>

              {/* Main Flipping Book Sheet Frame */}
              <div
                className="relative flex-1 min-w-0 rounded-2xl bg-gradient-to-br from-[#CBD5E1] via-white to-[#CBD5E1] p-[3px] shadow-[0_28px_60px_-24px_rgba(10,37,88,0.42)] dark:from-blue-900/60 dark:via-slate-800 dark:to-blue-950/60"
                style={{ perspective: '1800px' }}
              >
                {/* Stacked paper thickness effect */}
                <div
                  className="pointer-events-none absolute -bottom-1.5 inset-x-3 h-2.5 rounded-b-xl bg-[repeating-linear-gradient(180deg,#f8fafc_0px,#e2e8f0_1.5px,#cbd5e1_3px)] shadow-md"
                  aria-hidden="true"
                />

                {/* Animated Page Flipping Wrapper */}
                <div
                  onClick={() => {
                    if (currentPage < totalPages) goNext();
                    else jumpToPage(1);
                  }}
                  title={isAr ? 'اضغط على الصفحة لتقليبها أو استخدم الأزرار بالأسفل' : 'Click to turn page'}
                  className="relative cursor-pointer transition-all duration-350 ease-out"
                  style={flipTransformStyle}
                >
                  <ManualSheetView
                    page={primaryPage}
                    chapters={chapters}
                    totalPages={totalPages}
                    isAr={isAr}
                    compact
                    onJumpToPage={jumpToPage}
                    onNavigate={onNavigate}
                    onZoomScreen={(p) => setZoomedPage(p)}
                  />
                </div>

                {/* Top-End Expand / Fullscreen Button right on the book corner */}
                {allowFullscreen && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFullscreenOpen(true);
                    }}
                    className="absolute top-3 end-3 z-30 inline-flex items-center gap-1.5 rounded-xl bg-[#0A2558]/90 px-2.5 py-1.5 text-[10.5px] font-black text-white shadow-lg backdrop-blur-sm transition hover:bg-[#0B4CE6] cursor-pointer"
                    title={isAr ? 'تكبير الكتاب وملء الشاشة' : 'Expand book fullscreen'}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'تكبير الكتاب' : 'Expand'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Horizontal Chapter Color Dots */}
          <div className="sm:hidden flex w-full gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {chapters.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToPage(ch.startPage)}
                style={{ backgroundColor: ch.tabBg }}
                className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-black text-white cursor-pointer ${
                  activeChapterId === ch.id ? 'ring-2 ring-[#0A2558]' : 'opacity-80'
                }`}
              >
                {ch.code}
              </button>
            ))}
          </div>

          {/* Tactile Single-Row E-Book Navigation Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-blue-100/90 bg-white/95 px-3 py-2 shadow-[0_12px_30px_-14px_rgba(11,76,230,0.28)] backdrop-blur-md dark:border-blue-900/50 dark:bg-[#0B1528]/95">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentPage <= 1}
              aria-label={isAr ? 'الصفحة السابقة' : 'Previous page'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-100 bg-[#F5F9FF] text-[#0A2558] hover:bg-[#0B4CE6] hover:text-white disabled:opacity-35 transition-colors dark:border-blue-800 dark:bg-[#10203C] dark:text-sky-100 cursor-pointer"
            >
              {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => jumpToPage(2)}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-blue-100 bg-[#F5F9FF] px-2.5 text-[11px] font-bold text-[#0A2558] hover:bg-blue-100/70 transition-colors dark:border-blue-800 dark:bg-[#10203C] dark:text-sky-100 cursor-pointer"
            >
              <List className="h-3.5 w-3.5 text-[#0B4CE6]" />
              {isAr ? 'الفهرس' : 'TOC'}
            </button>

            <div className="flex items-center gap-1.5 px-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: primaryPage.chapterColor }}
              />
              <span className="max-w-[140px] truncate text-[11px] font-black text-[#0A2558] dark:text-white">
                {isAr ? primaryPage.titleAr : primaryPage.titleEn}
              </span>
              <span className="text-[11px] font-extrabold text-[#0B4CE6] dark:text-sky-300 tabular-nums shrink-0">
                {currentPage}/{totalPages}
              </span>
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={currentPage >= totalPages}
              aria-label={isAr ? 'الصفحة التالية' : 'Next page'}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-100 bg-[#F5F9FF] text-[#0A2558] hover:bg-[#0B4CE6] hover:text-white disabled:opacity-35 transition-colors dark:border-blue-800 dark:bg-[#10203C] dark:text-sky-100 cursor-pointer"
            >
              {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>

            {allowFullscreen && (
              <button
                type="button"
                onClick={() => setFullscreenOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#0B4CE6] px-3 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#083AB3] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                {isAr ? 'ملء الشاشة' : 'Fullscreen'}
              </button>
            )}
          </div>
        </div>

        {/* Fullscreen Enlarged Interactive Book Overlay */}
        {fullscreenOpen && (
          <div
            className="fixed inset-0 z-[90] overflow-y-auto bg-[#060E1F]/92 backdrop-blur-md p-3 sm:p-5"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div className="mx-auto max-w-[1440px] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-white">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-5 w-5 text-sky-300" />
                  <span className="text-sm font-black">
                    {isAr
                      ? `موسوعة دليل منصة Exam Store (${totalPages} صفحة · 10 فصول ملونة)`
                      : `Exam Store Platform Encyclopedia (${totalPages} pp.)`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-black text-[#0A2558] hover:bg-sky-50 cursor-pointer"
                >
                  <Minimize2 className="h-4 w-4" />
                  {isAr ? 'تصغير وإغلاق' : 'Exit Fullscreen'}
                </button>
              </div>
              <InteractiveManualBook
                variant="full"
                isAr={isAr}
                initialPage={currentPage}
                allowFullscreen={false}
                isFullscreenModal
                onCloseFullscreen={() => setFullscreenOpen(false)}
                onPageChange={(p) => setCurrentPage(p)}
                onNavigate={onNavigate}
              />
            </div>
          </div>
        )}

        {/* Enlarged Screenshot Lightbox */}
        {zoomedPage && zoomedPage.screen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#060E1F]/92 backdrop-blur-md p-4"
            onClick={() => setZoomedPage(null)}
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div
              className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/20 bg-white dark:bg-[#0B1528] p-4 sm:p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[11px] font-black text-white tabular-nums"
                      style={{ backgroundColor: zoomedPage.chapterColor }}
                    >
                      {isAr ? `صفحة ${zoomedPage.pageNumber}` : `Page ${zoomedPage.pageNumber}`}
                    </span>
                    <h4 className="truncate text-sm sm:text-base font-black text-[#0A2558] dark:text-white">
                      {isAr ? zoomedPage.titleAr : zoomedPage.titleEn}
                    </h4>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomedPage(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-rose-500 hover:text-white transition cursor-pointer shrink-0"
                  aria-label="Close zoom"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="w-full">
                <PlatformScreenMockup
                  screen={zoomedPage.screen}
                  color={zoomedPage.chapterColor}
                  isAr={isAr}
                />
              </div>
              {zoomedPage.callouts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {zoomedPage.callouts.map((c) => (
                    <div
                      key={c.num}
                      className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-900/70 p-2.5"
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white tabular-nums"
                        style={{ backgroundColor: zoomedPage.chapterColor }}
                      >
                        {c.num}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-[#0A2558] dark:text-white">
                          {isAr ? c.titleAr : c.titleEn}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {isAr ? c.descAr : c.descEn}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  // --- FULL 108-PAGE COLOR-TABBED INTERACTIVE WORKSTATION ---
  return (
    <div ref={stageTopRef} className="space-y-4" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Control Toolbar: Search, TOC, Spread Toggle, Zoom, Jump, Print, Fullscreen */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-blue-100/90 dark:border-blue-900/50 bg-white/95 dark:bg-[#0B1528]/95 p-3 shadow-[0_12px_28px_-18px_rgba(11,76,230,0.25)] backdrop-blur-md">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr
                ? `ابحث داخل الـ ${totalPages} صفحة...`
                : `Search across ${totalPages} pages...`
            }
            className="h-9 w-full rounded-xl border border-blue-100 dark:border-blue-800/70 bg-[#F5F9FF] dark:bg-[#0F1E3A] ps-9 pe-8 text-xs font-semibold text-[#0A2558] dark:text-slate-100 outline-none focus:border-[#0B4CE6] focus:ring-2 focus:ring-[#0B4CE6]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute start-0 end-0 top-11 z-50 max-h-80 overflow-y-auto rounded-2xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-[#0B1528] p-2 shadow-2xl">
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs font-bold text-slate-500">
                  {isAr ? 'لا توجد نتائج مطابقة.' : 'No matching pages found.'}
                </div>
              ) : (
                <div className="space-y-1">
                  {searchResults.map((res) => (
                    <button
                      key={res.pageNumber}
                      type="button"
                      onMouseDown={() => jumpToPage(res.pageNumber)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start transition hover:bg-[#F4F9FF] dark:hover:bg-[#132547] cursor-pointer"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: res.chapterColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-black text-[#0A2558] dark:text-white">
                          {isAr ? res.titleAr : res.titleEn}
                        </div>
                        <div className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                          {isAr ? res.subtitleAr : res.subtitleEn}
                        </div>
                      </div>
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-black text-white tabular-nums shrink-0"
                        style={{ backgroundColor: res.chapterColor }}
                      >
                        {isAr ? `ص ${res.pageNumber}` : `p.${res.pageNumber}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => jumpToPage(1)}
            className="hidden sm:inline-flex h-9 items-center gap-1 rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] px-2.5 text-xs font-bold text-[#0A2558] dark:text-sky-100 hover:bg-blue-100/70 transition-colors cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#0B4CE6]" />
            {isAr ? 'الغلاف' : 'Cover'}
          </button>
          <button
            type="button"
            onClick={() => jumpToPage(2)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] px-2.5 text-xs font-bold text-[#0A2558] dark:text-sky-100 hover:bg-blue-100/70 transition-colors cursor-pointer"
          >
            <List className="h-3.5 w-3.5 text-[#0B4CE6]" />
            {isAr ? 'الفهرس' : 'TOC'}
          </button>

          {/* Zoom Controls */}
          <div className="hidden sm:flex items-center rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] p-0.5">
            <button
              type="button"
              onClick={() => adjustZoom(-15)}
              disabled={zoomPct <= 85}
              aria-label={isAr ? 'تصغير' : 'Zoom out'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#0A2558] dark:text-sky-100 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPct(100)}
              title={isAr ? 'إعادة الضبط 100%' : 'Reset zoom'}
              className="flex h-8 items-center gap-1 px-1.5 text-[11px] font-black text-[#0B4CE6] dark:text-sky-300 tabular-nums cursor-pointer"
            >
              {zoomPct}%
              {zoomPct !== 100 && <RotateCcw className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(15)}
              disabled={zoomPct >= 145}
              aria-label={isAr ? 'تكبير' : 'Zoom in'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#0A2558] dark:text-sky-100 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Spread Toggle */}
          <div className="hidden xl:flex items-center rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] p-0.5">
            <button
              type="button"
              onClick={() => setSpreadMode(false)}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-extrabold transition cursor-pointer ${
                !spreadMode
                  ? 'bg-[#0B4CE6] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              {isAr ? 'صفحة' : 'Single'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSpreadMode(true);
                if (currentPage > 1 && currentPage < totalPages && currentPage % 2 === 1) {
                  setCurrentPage(currentPage - 1);
                }
              }}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-extrabold transition cursor-pointer ${
                spreadMode
                  ? 'bg-[#0B4CE6] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              {isAr ? 'صفحتين' : 'Spread'}
            </button>
          </div>

          {/* Page Jumper */}
          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentPage <= 1}
              aria-label={isAr ? 'الصفحة السابقة' : 'Previous page'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] text-[#0A2558] dark:text-white disabled:opacity-40 hover:bg-[#0B4CE6] hover:text-white transition-colors cursor-pointer"
            >
              {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              onBlur={() => {
                const parsed = Number.parseInt(jumpInput, 10);
                if (!Number.isNaN(parsed) && parsed !== currentPage) jumpToPage(parsed);
              }}
              className="h-9 w-14 rounded-xl border border-blue-200 dark:border-blue-700 bg-white dark:bg-[#0F1E3A] text-center text-xs font-black text-[#0A2558] dark:text-white tabular-nums outline-none focus:border-[#0B4CE6]"
              aria-label={isAr ? 'رقم الصفحة' : 'Page number'}
            />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              / {totalPages}
            </span>
            <button
              type="button"
              onClick={goNext}
              disabled={currentPage >= totalPages || (showPair && currentPage + 1 >= totalPages)}
              aria-label={isAr ? 'الصفحة التالية' : 'Next page'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] text-[#0A2558] dark:text-white disabled:opacity-40 hover:bg-[#0B4CE6] hover:text-white transition-colors cursor-pointer"
            >
              {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </form>

          {showPrint && (
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden md:inline-flex h-9 items-center gap-1 rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] px-2.5 text-xs font-bold text-[#0A2558] dark:text-sky-100 hover:bg-blue-100/70 transition-colors cursor-pointer print:hidden"
            >
              <Printer className="h-3.5 w-3.5 text-[#0B4CE6]" />
              {isAr ? 'طباعة' : 'Print'}
            </button>
          )}

          {allowFullscreen && !isFullscreenModal && (
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B4CE6] px-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#083AB3] transition-colors cursor-pointer print:hidden"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {isAr ? 'تكبير وملء الشاشة' : 'Fullscreen'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Horizontal Colored Chapter Tabs */}
      <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 no-scrollbar print:hidden">
        {chapters.map((ch) => {
          const active = activeChapterId === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => jumpToPage(ch.startPage)}
              className={`shrink-0 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-white shadow-sm transition cursor-pointer ${
                active ? 'ring-2 ring-offset-2 ring-[#0A2558] dark:ring-white scale-[1.02]' : 'opacity-85'
              }`}
              style={{ backgroundColor: ch.tabBg }}
            >
              <span className="tabular-nums opacity-90">{ch.code}</span>
              <span>{isAr ? ch.tabLabelAr : ch.tabLabelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Main Open-Book Stage with 10 Vertical Colored Edge Tabs */}
      <div className="relative flex items-start gap-0">
        <aside
          aria-label={isAr ? 'شرايط الفصول الملونة' : 'Colored chapter index tabs'}
          className="hidden lg:flex w-[188px] xl:w-[205px] shrink-0 flex-col gap-1.5 pt-4 sticky top-20 print:hidden z-10"
        >
          <div className="px-2 pb-1 text-[10.5px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {isAr ? 'فواصل الفصول الملونة (10)' : 'Color Index Tabs (10)'}
          </div>
          {chapters.map((ch) => {
            const isActive = activeChapterId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToPage(ch.startPage)}
                style={{ backgroundColor: ch.tabBg }}
                className={`group relative flex items-center justify-between gap-2 px-3 py-2.5 text-start text-white transition-all cursor-pointer ${
                  isAr ? 'rounded-s-2xl rounded-e-md' : 'rounded-e-2xl rounded-s-md'
                } ${
                  isActive
                    ? 'shadow-[0_12px_24px_-8px_rgba(10,37,88,0.45)] scale-[1.03] -me-1.5 z-20 ring-2 ring-white/80'
                    : 'opacity-88 hover:opacity-100 hover:scale-[1.015]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-black text-white/90 tabular-nums">
                    <span>{ch.code}</span>
                    <span className="opacity-75">·</span>
                    <span>
                      {ch.startPage}–{ch.endPage}
                    </span>
                  </div>
                  <div className="truncate text-[11.5px] font-black leading-tight text-white mt-0.5">
                    {isAr ? ch.tabLabelAr : ch.tabLabelEn}
                  </div>
                </div>
                <span className="text-[10px] font-black opacity-80 shrink-0">
                  {isActive ? '●' : ''}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Page Flip Area */}
        <div className="flex-1 min-w-0 overflow-x-auto">
          <div className="mb-2.5 flex items-center gap-3 px-1">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round(((secondaryPage ? secondaryPage.pageNumber : currentPage) / totalPages) * 100)}%`,
                  backgroundColor:
                    primaryPage.chapterColor === '#0A2558'
                      ? '#0B4CE6'
                      : primaryPage.chapterColor,
                }}
              />
            </div>
            <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {secondaryPage
                ? isAr
                  ? `صفحة ${primaryPage.pageNumber}–${secondaryPage.pageNumber} من ${totalPages}`
                  : `pp. ${primaryPage.pageNumber}–${secondaryPage.pageNumber} of ${totalPages}`
                : isAr
                  ? `صفحة ${primaryPage.pageNumber} من ${totalPages}`
                  : `Page ${primaryPage.pageNumber} of ${totalPages}`}
            </span>
          </div>

          <div
            className="transition-all duration-350 ease-out origin-top mx-auto"
            style={{
              ...flipTransformStyle,
              width: zoomPct === 100 ? '100%' : `${zoomPct}%`,
            }}
          >
            <div
              className={`grid gap-4 ${
                showPair ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1 max-w-4xl mx-auto'
              }`}
            >
              <ManualSheetView
                page={primaryPage}
                chapters={chapters}
                totalPages={totalPages}
                isAr={isAr}
                onJumpToPage={jumpToPage}
                onNavigate={onNavigate}
                onZoomScreen={(p) => setZoomedPage(p)}
              />
              {secondaryPage && (
                <ManualSheetView
                  page={secondaryPage}
                  chapters={chapters}
                  totalPages={totalPages}
                  isAr={isAr}
                  onJumpToPage={jumpToPage}
                  onNavigate={onNavigate}
                  onZoomScreen={(p) => setZoomedPage(p)}
                />
              )}
            </div>
          </div>

          {/* Bottom Page Turn Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 dark:border-blue-900/50 bg-white/90 dark:bg-[#0B1528]/90 px-4 py-3 shadow-sm print:hidden">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentPage <= 1}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-100 dark:border-blue-800 bg-[#F5F9FF] dark:bg-[#0F1E3A] px-4 py-2 text-xs font-black text-[#0A2558] dark:text-white disabled:opacity-40 hover:bg-[#0B4CE6] hover:text-white transition-colors cursor-pointer"
            >
              {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              {isAr ? 'الصفحة السابقة' : 'Previous'}
            </button>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: primaryPage.chapterColor }}
              />
              <span className="truncate max-w-[260px]">
                {isAr ? primaryPage.titleAr : primaryPage.titleEn}
              </span>
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={currentPage >= totalPages || (showPair && currentPage + 1 >= totalPages)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4CE6] px-4 py-2 text-xs font-black text-white disabled:opacity-40 hover:bg-[#083AB3] transition-colors cursor-pointer shadow-sm"
            >
              {isAr ? 'الصفحة التالية' : 'Next'}
              {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Overlay (when launched from Settings / Guide page) */}
      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-[90] overflow-y-auto bg-[#060E1F]/92 backdrop-blur-md p-3 sm:p-5"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="mx-auto max-w-[1440px] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-white">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-sky-300" />
                <span className="text-sm font-black">
                  {isAr
                    ? `موسوعة دليل منصة Exam Store (${totalPages} صفحة)`
                    : `Exam Store Platform Encyclopedia (${totalPages} pp.)`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-black text-[#0A2558] hover:bg-sky-50 cursor-pointer"
              >
                <Minimize2 className="h-4 w-4" />
                {isAr ? 'تصغير وإغلاق' : 'Exit Fullscreen'}
              </button>
            </div>
            <InteractiveManualBook
              variant="full"
              isAr={isAr}
              initialPage={currentPage}
              allowFullscreen={false}
              isFullscreenModal
              onCloseFullscreen={() => setFullscreenOpen(false)}
              onPageChange={(p) => setCurrentPage(p)}
              onNavigate={onNavigate}
            />
          </div>
        </div>
      )}

      {/* Enlarged Screenshot Lightbox */}
      {zoomedPage && zoomedPage.screen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#060E1F]/92 backdrop-blur-md p-4"
          onClick={() => setZoomedPage(null)}
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div
            className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/20 bg-white dark:bg-[#0B1528] p-4 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="rounded-md px-2 py-0.5 text-[11px] font-black text-white tabular-nums shrink-0"
                  style={{ backgroundColor: zoomedPage.chapterColor }}
                >
                  {isAr ? `صفحة ${zoomedPage.pageNumber}` : `Page ${zoomedPage.pageNumber}`}
                </span>
                <h4 className="truncate text-sm sm:text-base font-black text-[#0A2558] dark:text-white">
                  {isAr ? zoomedPage.titleAr : zoomedPage.titleEn}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setZoomedPage(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-rose-500 hover:text-white transition cursor-pointer shrink-0"
                aria-label="Close zoom"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PlatformScreenMockup
              screen={zoomedPage.screen}
              color={zoomedPage.chapterColor}
              isAr={isAr}
            />
            {zoomedPage.callouts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {zoomedPage.callouts.map((c) => (
                  <div
                    key={c.num}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-900/70 p-2.5"
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white tabular-nums"
                      style={{ backgroundColor: zoomedPage.chapterColor }}
                    >
                      {c.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#0A2558] dark:text-white">
                        {isAr ? c.titleAr : c.titleEn}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        {isAr ? c.descAr : c.descEn}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
