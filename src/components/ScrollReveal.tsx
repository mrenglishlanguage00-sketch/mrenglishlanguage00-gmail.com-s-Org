import React, { useEffect, useRef, useState } from 'react';

type RevealDirection = 'up' | 'start' | 'end' | 'scale' | 'fade';

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: RevealDirection;
  delayMs?: number;
  durationMs?: number;
  className?: string;
  once?: boolean;
}

export function ScrollReveal({
  children,
  direction = 'up',
  delayMs = 0,
  durationMs = 620,
  className = '',
  once = true,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -48px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, visible]);

  return (
    <div
      ref={ref}
      data-reveal={direction}
      data-reveal-visible={visible ? 'true' : 'false'}
      style={{
        transitionDelay: `${delayMs}ms`,
        transitionDuration: `${durationMs}ms`,
      }}
      className={`scroll-reveal-slide ${className}`}
    >
      {children}
    </div>
  );
}

interface GlassIconTileProps {
  children: React.ReactNode;
  tone?: 'blue' | 'teal' | 'indigo' | 'amber' | 'emerald' | 'slate' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const TONE_MAP: Record<NonNullable<GlassIconTileProps['tone']>, string> = {
  blue: 'from-blue-500/20 via-blue-400/10 to-sky-300/5 text-blue-700 dark:text-blue-300 border-blue-400/35 dark:border-blue-400/30 shadow-[0_8px_24px_-8px_rgba(29,78,216,0.32)]',
  teal: 'from-teal-500/20 via-cyan-400/10 to-emerald-300/5 text-teal-700 dark:text-teal-300 border-teal-400/35 dark:border-teal-400/30 shadow-[0_8px_24px_-8px_rgba(13,148,136,0.3)]',
  indigo: 'from-indigo-500/20 via-blue-400/10 to-indigo-200/5 text-indigo-700 dark:text-indigo-300 border-indigo-400/35 dark:border-indigo-400/30 shadow-[0_8px_24px_-8px_rgba(79,70,229,0.28)]',
  amber: 'from-amber-400/22 via-amber-300/10 to-orange-200/5 text-amber-700 dark:text-amber-300 border-amber-400/40 dark:border-amber-400/30 shadow-[0_8px_24px_-8px_rgba(217,119,6,0.28)]',
  emerald: 'from-emerald-500/20 via-teal-400/10 to-emerald-200/5 text-emerald-700 dark:text-emerald-300 border-emerald-400/35 dark:border-emerald-400/30 shadow-[0_8px_24px_-8px_rgba(5,150,105,0.28)]',
  slate: 'from-slate-400/20 via-slate-300/10 to-white/5 text-slate-700 dark:text-slate-200 border-slate-300/60 dark:border-slate-600/50 shadow-[0_8px_22px_-10px_rgba(15,23,42,0.22)]',
  dark: 'from-white/18 via-blue-300/10 to-white/5 text-blue-200 border-white/25 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]',
};

const SIZE_MAP: Record<NonNullable<GlassIconTileProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-xl',
  md: 'w-11 h-11 rounded-2xl',
  lg: 'w-14 h-14 rounded-2xl',
};

export function GlassIconTile({
  children,
  tone = 'blue',
  size = 'md',
  className = '',
}: GlassIconTileProps) {
  return (
    <span
      className={`glass-icon-tile relative inline-flex items-center justify-center shrink-0 border bg-gradient-to-br backdrop-blur-xl overflow-hidden ${SIZE_MAP[size]} ${TONE_MAP[tone]} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/60 to-transparent dark:from-white/20"
      />
      <span className="relative z-10 inline-flex items-center justify-center">
        {children}
      </span>
    </span>
  );
}
