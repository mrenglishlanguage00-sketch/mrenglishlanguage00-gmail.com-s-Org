import {
  BarChart3,
  BookOpen,
  Box,
  Calculator,
  Compass,
  Cpu,
  FileSpreadsheet,
  FlaskConical,
  Globe2,
  Languages,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AddonLibrary } from '../types/exam';

export type LibraryIconVisual = {
  Icon: typeof Compass;
  iconColorClass: string;
  badgeClass: string;
  labelAr: string;
  labelEn: string;
};

export const LIBRARY_ICON_OPTIONS: Array<{
  value: string;
  labelAr: string;
  labelEn: string;
}> = [
  { value: 'Compass', labelAr: 'بوصلة — الهندسة المستوية', labelEn: 'Compass — Plane Geometry' },
  { value: 'Cpu', labelAr: 'معالج ودوائر — الفيزياء', labelEn: 'Circuit CPU — Physics Lab' },
  { value: 'Box', labelAr: 'مجسم ثلاثي الأبعاد', labelEn: '3D Solid Geometry Cube' },
  { value: 'FlaskConical', labelAr: 'دورق — الكيمياء والعلوم', labelEn: 'Flask — Chemistry & Labs' },
  { value: 'Calculator', labelAr: 'الجبر والمعادلات والمصفوفات', labelEn: 'Calculator — Algebra Lab' },
  { value: 'TrendingUp', labelAr: 'منحنيات التفاضل والتكامل', labelEn: 'TrendingUp — Calculus & Analysis' },
  { value: 'BarChart3', labelAr: 'الإحصاء والاحتمالات والبيانات', labelEn: 'BarChart3 — Statistics & Probability' },
  { value: 'Languages', labelAr: 'أحرف — اللغات والترجمة', labelEn: 'Languages & Literature' },
  { value: 'Globe2', labelAr: 'خريطة وكرة — الجغرافيا', labelEn: 'Globe — Geography & Maps' },
  { value: 'FileSpreadsheet', labelAr: 'جداول وبيانات — النشر والتصحيح', labelEn: 'Spreadsheet — Publishing & OMR' },
  { value: 'BookOpen', labelAr: 'كتاب — الدراسات والنصوص', labelEn: 'Book — Studies & Humanities' },
  { value: 'Sparkles', labelAr: 'إضافة تخصصية مرنة', labelEn: 'Custom Add-on Module' },
];

export function resolveLibraryVisual(
  lib?: Pick<AddonLibrary, 'slug' | 'iconName' | 'category'> | { slug?: string; iconName?: string; category?: string } | null
): LibraryIconVisual {
  const icon = lib?.iconName || '';
  const slug = lib?.slug || '';
  const cat = lib?.category || '';

  if (icon === 'Compass' || slug === 'plane_geometry') {
    return {
      Icon: Compass,
      iconColorClass: 'text-blue-700 dark:text-blue-400',
      badgeClass: 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800/80 text-blue-700 dark:text-blue-400',
      labelAr: 'هندسة مستوية',
      labelEn: 'Plane Geometry',
    };
  }
  if (icon === 'Cpu' || slug === 'physics_circuits') {
    return {
      Icon: Cpu,
      iconColorClass: 'text-amber-600 dark:text-amber-400',
      badgeClass: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-400',
      labelAr: 'فيزياء ودوائر',
      labelEn: 'Physics & Circuits',
    };
  }
  if (icon === 'Box' || slug === 'solid_geometry_3d') {
    return {
      Icon: Box,
      iconColorClass: 'text-indigo-700 dark:text-indigo-400',
      badgeClass: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-400',
      labelAr: 'هندسة فراغية',
      labelEn: '3D Geometry',
    };
  }
  if (icon === 'FlaskConical' || slug === 'chemistry_organic') {
    return {
      Icon: FlaskConical,
      iconColorClass: 'text-emerald-700 dark:text-emerald-400',
      badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-400',
      labelAr: 'كيمياء وعلوم',
      labelEn: 'Chemistry & Labs',
    };
  }
  if (slug === 'algebra_studio' || slug === 'algebra_calculus') {
    return {
      Icon: Calculator,
      iconColorClass: 'text-indigo-700 dark:text-indigo-400',
      badgeClass: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-400',
      labelAr: 'الجبر الشامل',
      labelEn: 'Algebra Lab',
    };
  }
  if (icon === 'TrendingUp' || slug === 'calculus_analysis') {
    return {
      Icon: TrendingUp,
      iconColorClass: 'text-violet-700 dark:text-violet-400',
      badgeClass: 'bg-violet-50 dark:bg-violet-950/60 border-violet-200 dark:border-violet-800/80 text-violet-700 dark:text-violet-400',
      labelAr: 'التفاضل والتكامل',
      labelEn: 'Calculus & Analysis',
    };
  }
  if (icon === 'BarChart3' || slug === 'statistics_probability') {
    return {
      Icon: BarChart3,
      iconColorClass: 'text-teal-700 dark:text-teal-400',
      badgeClass: 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/80 text-teal-700 dark:text-teal-400',
      labelAr: 'الإحصاء والاحتمالات',
      labelEn: 'Statistics & Probability',
    };
  }
  if (icon === 'Calculator' || cat === 'math') {
    return {
      Icon: Calculator,
      iconColorClass: 'text-cyan-700 dark:text-cyan-400',
      badgeClass: 'bg-cyan-50 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800/80 text-cyan-700 dark:text-cyan-400',
      labelAr: 'رياضيات وجبر',
      labelEn: 'Mathematics',
    };
  }
  if (icon === 'Languages' || cat === 'languages') {
    return {
      Icon: Languages,
      iconColorClass: 'text-violet-700 dark:text-violet-400',
      badgeClass: 'bg-violet-50 dark:bg-violet-950/60 border-violet-200 dark:border-violet-800/80 text-violet-700 dark:text-violet-400',
      labelAr: 'لغات وترجمة',
      labelEn: 'Languages',
    };
  }
  if (icon === 'Globe2') {
    return {
      Icon: Globe2,
      iconColorClass: 'text-teal-700 dark:text-teal-400',
      badgeClass: 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/80 text-teal-700 dark:text-teal-400',
      labelAr: 'جغرافيا وخرائط',
      labelEn: 'Geography & Maps',
    };
  }
  if (icon === 'FileSpreadsheet' || cat === 'publishing') {
    return {
      Icon: FileSpreadsheet,
      iconColorClass: 'text-sky-700 dark:text-sky-400',
      badgeClass: 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800/80 text-sky-700 dark:text-sky-400',
      labelAr: 'نشر وجداول',
      labelEn: 'Publishing & Data',
    };
  }
  if (slug === 'booklets_studio') {
    return {
      Icon: BookOpen,
      iconColorClass: 'text-rose-700 dark:text-rose-400',
      badgeClass: 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400',
      labelAr: 'المذكرات والملازم',
      labelEn: 'Booklets Studio',
    };
  }
  if (icon === 'BookOpen') {
    return {
      Icon: BookOpen,
      iconColorClass: 'text-rose-700 dark:text-rose-400',
      badgeClass: 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400',
      labelAr: 'نصوص ودراسات',
      labelEn: 'Humanities',
    };
  }
  return {
    Icon: Sparkles,
    iconColorClass: 'text-blue-700 dark:text-blue-400',
    badgeClass: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-400',
    labelAr: 'مكتبة تخصصية',
    labelEn: 'Specialized Add-on',
  };
}

export function LibraryIcon({
  lib,
  className = 'w-5 h-5',
}: {
  lib?: Pick<AddonLibrary, 'slug' | 'iconName' | 'category'> | { slug?: string; iconName?: string; category?: string } | null;
  className?: string;
}) {
  const { Icon, iconColorClass } = resolveLibraryVisual(lib);
  return <Icon className={`${className} ${iconColorClass}`} />;
}

export function LibraryIconBadge({
  lib,
  size = 'md',
}: {
  lib?: Pick<AddonLibrary, 'slug' | 'iconName' | 'category'> | { slug?: string; iconName?: string; category?: string } | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const { Icon, badgeClass } = resolveLibraryVisual(lib);
  const boxDims =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-12 h-12 rounded-xl'
      : 'w-10 h-10 rounded-xl';
  const iconDims = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  return (
    <div className={`${boxDims} border flex items-center justify-center shrink-0 ${badgeClass}`}>
      <Icon className={iconDims} />
    </div>
  );
}
