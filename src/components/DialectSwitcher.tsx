import React from 'react';
import { Globe } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UI_DIALECT_LABELS } from '../i18n/translations';
import type { UiDialect } from '../types/exam';

const OPTIONS: { id: UiDialect; shortAr: string; shortEg: string; shortEn: string }[] = [
  { id: 'ar_fusha', shortAr: 'فصحى', shortEg: 'فصحى', shortEn: 'Fus’ha' },
  { id: 'ar_egyptian', shortAr: 'مصري', shortEg: 'مصري', shortEn: 'Egyptian' },
  { id: 'en', shortAr: 'EN', shortEg: 'EN', shortEn: 'EN' },
];

export function DialectSwitcher({ compact = false }: { compact?: boolean }) {
  const { dialect, setDialect } = useApp();

  return (
    <div
      role="group"
      aria-label={dialect === 'en' ? 'Display language & dialect' : 'لغة ولهجة الواجهة'}
      className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-900 p-0.5 shrink-0"
    >
      {!compact && (
        <span className="hidden sm:inline-flex items-center px-1.5 text-blue-700 dark:text-blue-400">
          <Globe className="w-3.5 h-3.5" />
        </span>
      )}
      {OPTIONS.map((opt) => {
        const active = dialect === opt.id;
        const label =
          dialect === 'en'
            ? opt.shortEn
            : dialect === 'ar_egyptian'
            ? opt.shortEg
            : opt.shortAr;
        return (
          <button
            key={opt.id}
            type="button"
            title={UI_DIALECT_LABELS[opt.id].full}
            onClick={() => setDialect(opt.id)}
            className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-2xs border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
