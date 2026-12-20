import type {
  AlgebraAnnotation,
  AlgebraBarItem,
  AlgebraComplexNumber,
  AlgebraDomain,
  AlgebraFunctionCurve,
  AlgebraInequalityRegion,
  AlgebraLibrarySettings,
  AlgebraNumberLineInterval,
  AlgebraNumberLineJump,
  AlgebraParameter,
  AlgebraPoint,
  AlgebraScene,
  AlgebraSegment,
  GeometryNumeralMode,
} from '../types/exam';

export const DEFAULT_ALGEBRA_LIBRARY_SETTINGS: AlgebraLibrarySettings = {
  defaultNumeralMode: 'arabic_indic',
  defaultDomain: 'polynomials_functions',
  defaultAxisLang: 'ar',
  defaultShowGrid: true,
  defaultShowAxisNumbers: true,
  defaultStrokeColor: '#1d4ed8',
  defaultQuestionType: 'mathematics',
  defaultPrintWidth: 'medium',
  defaultAlgebraPlacement: 'below',
};

export function buildDefaultAlgebraLibrarySettings(lang: 'ar' | 'en'): AlgebraLibrarySettings {
  return {
    ...DEFAULT_ALGEBRA_LIBRARY_SETTINGS,
    defaultNumeralMode: lang === 'en' ? 'western' : 'arabic_indic',
    defaultAxisLang: lang === 'en' ? 'en' : 'ar',
  };
}

export const ALGEBRA_COLOR_SWATCHES = [
  '#1d4ed8',
  '#dc2626',
  '#059669',
  '#7c3aed',
  '#d97706',
  '#0f172a',
];

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicIndicDigits(str: string): string {
  return String(str)
    .replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)] ?? d)
    .replace(/(?<=[٠-٩])\.(?=[٠-٩])/g, '٫');
}

export function toWesternDigits(str: string): string {
  return String(str)
    .replace(/[٠-٩]/g, (c) => String(ARABIC_DIGITS.indexOf(c)))
    .replace(/٫/g, '.');
}

export function formatAlgebraNumber(
  num: number,
  mode: GeometryNumeralMode = 'western',
  maxDecimals = 2
): string {
  if (!Number.isFinite(num)) return '—';
  const clean = Math.abs(num) < 1e-9 ? 0 : num;
  const rounded = Number(clean.toFixed(maxDecimals));
  const raw = String(rounded);
  if (mode === 'arabic_indic') {
    return toArabicIndicDigits(raw.replace('-', '−'));
  }
  return raw;
}

/**
 * Translates mathematical formulas, function notation, complex units, and matrices
 * bidirectionally between Arabic (س، ص، د(س)، جا، جتا، لو، ت، ع، أ، ٠١٢٣) and
 * English (x, y, f(x), sin, cos, log, i, z, A, 0123).
 */
export function formatAlgebraFormula(
  text: string,
  axisLang: 'ar' | 'en' = 'ar',
  mode?: GeometryNumeralMode
): string {
  const effectiveMode: GeometryNumeralMode =
    mode || (axisLang === 'en' ? 'western' : 'arabic_indic');
  let out = String(text || '');
  if (!out) return '';

  if (axisLang === 'ar') {
    out = out
      .replace(/\bf\s*\(\s*x\s*\)/gi, 'د(س)')
      .replace(/\bg\s*\(\s*x\s*\)/gi, 'هـ(س)')
      .replace(/\bh\s*\(\s*x\s*\)/gi, 'ق(س)')
      .replace(/\bdet\s*\(\s*A\s*\)/gi, '|أ|')
      .replace(/\bdet\s*\(\s*B\s*\)/gi, '|ب|')
      .replace(/\bA⁻¹/g, 'أ⁻¹')
      .replace(/\bB⁻¹/g, 'ب⁻¹')
      .replace(/\bAᵀ/g, 'أᵀ')
      .replace(/\bA\s*=/g, 'أ =')
      .replace(/\bB\s*=/g, 'ب =')
      .replace(/\bC\s*=/g, 'جـ =')
      .replace(/\bI([₀₁₂₃0-9]*)\b/g, 'و$1')
      .replace(/\bcsc\s*\(/gi, 'قتا(')
      .replace(/\bsec\s*\(/gi, 'قا(')
      .replace(/\bcot\s*\(/gi, 'ظتا(')
      .replace(/\bsin\s*\(/gi, 'جا(')
      .replace(/\bcos\s*\(/gi, 'جتا(')
      .replace(/\btan\s*\(/gi, 'ظا(')
      .replace(/\bln\s*\(/gi, 'لط(')
      .replace(/\blog_([0-9٠-٩a-zA-Z]+)\s*\(/gi, 'لو_$1(')
      .replace(/\blog₂\s*\(/gi, 'لو₂(')
      .replace(/\blog\s*\(/gi, 'لو(')
      .replace(/\bsqrt\s*\(/gi, '√(')
      .replace(/\be\^/g, 'هـ^')
      .replace(/\bS_∞/g, 'جـ_∞')
      .replace(/\bSₙ/g, 'جـₙ')
      .replace(/\baₙ/g, 'حₙ')
      .replace(/\bRe\b/g, 'ح')
      .replace(/\bIm\b/g, 'ت')
      .replace(/\bpi\b/gi, 'ط')
      .replace(/π/g, 'ط')
      .replace(/\bz([₀₁₂₃₄₅0-9]*)\b/g, 'ع$1')
      .replace(/(\d|\)|\s)\s*i\b/g, '$1ت')
      .replace(/\bi\b/g, 'ت')
      .replace(/(?<![a-zA-Z\u0621-\u064A])x(?![a-zA-Z\u0621-\u064A])/g, 'س')
      .replace(/(?<![a-zA-Z\u0621-\u064A])y(?![a-zA-Z\u0621-\u064A])/g, 'ص')
      .replace(/(?<![a-zA-Z\u0621-\u064A])n(?![a-zA-Z\u0621-\u064A])/g, 'ن')
      .replace(/(?<![a-zA-Z\u0621-\u064A])r(?![a-zA-Z\u0621-\u064A])/g, 'ر')
      .replace(/\*/g, ' × ')
      .replace(/(^|\s)-(\s|\d|س|ص|[٠-٩])/g, '$1−$2');
  } else {
    out = out
      .replace(/د\s*\(\s*س\s*\)/g, 'f(x)')
      .replace(/هـ\s*\(\s*س\s*\)/g, 'g(x)')
      .replace(/ق\s*\(\s*س\s*\)/g, 'h(x)')
      .replace(/\|أ\|/g, 'det(A)')
      .replace(/\|ب\|/g, 'det(B)')
      .replace(/أ⁻¹/g, 'A⁻¹')
      .replace(/ب⁻¹/g, 'B⁻¹')
      .replace(/أᵀ/g, 'Aᵀ')
      .replace(/أ\s*=/g, 'A =')
      .replace(/ب\s*=/g, 'B =')
      .replace(/جـ\s*=/g, 'C =')
      .replace(/و([₀₁₂₃0-9]*)/g, 'I$1')
      .replace(/قتا\s*\(/g, 'csc(')
      .replace(/قا\s*\(/g, 'sec(')
      .replace(/ظتا\s*\(/g, 'cot(')
      .replace(/جا\s*\(/g, 'sin(')
      .replace(/جتا\s*\(/g, 'cos(')
      .replace(/ظا\s*\(/g, 'tan(')
      .replace(/لط\s*\(/g, 'ln(')
      .replace(/لو_([0-9٠-٩a-zA-Z\u0621-\u064A]+)\s*\(/g, 'log_$1(')
      .replace(/لو₂\s*\(/g, 'log₂(')
      .replace(/لو\s*\(/g, 'log(')
      .replace(/هـ\^/g, 'e^')
      .replace(/جـ_∞/g, 'S_∞')
      .replace(/جذر\s*\(/g, '√(')
      .replace(/مقياس\s*\(/g, 'abs(')
      .replace(/ع([₀₁₂₃₄₅0-9]*)/g, 'z$1')
      .replace(/حₙ/g, 'aₙ')
      .replace(/جـₙ/g, 'Sₙ')
      .replace(/س/g, 'x')
      .replace(/ص/g, 'y')
      .replace(/ن/g, 'n')
      .replace(/ط/g, 'π')
      .replace(/ت/g, 'i')
      .replace(/،/g, ',')
      .replace(/−/g, '-');
  }

  return effectiveMode === 'arabic_indic'
    ? toArabicIndicDigits(out)
    : toWesternDigits(out);
}

/**
 * Formats an editable math expression string for display in the curve expression input
 * (pure Arabic notation `س^٢ − ٢س − ٣` in 'ar', pure English `x^2 - 2*x - 3` in 'en').
 */
export function formatAlgebraExprForInput(
  expr: string,
  axisLang: 'ar' | 'en' = 'ar',
  mode?: GeometryNumeralMode
): string {
  const effectiveMode: GeometryNumeralMode =
    mode || (axisLang === 'en' ? 'western' : 'arabic_indic');
  let out = String(expr || '').trim();
  if (!out) return '';

  if (axisLang === 'ar') {
    out = out
      .replace(/[²]/g, '^2')
      .replace(/[³]/g, '^3')
      .replace(/[⁴]/g, '^4')
      .replace(/[⁵]/g, '^5')
      .replace(/\bcsc\s*\(/gi, 'قتا(')
      .replace(/\bsec\s*\(/gi, 'قا(')
      .replace(/\bcot\s*\(/gi, 'ظتا(')
      .replace(/\bsin\s*\(/gi, 'جا(')
      .replace(/\bcos\s*\(/gi, 'جتا(')
      .replace(/\btan\s*\(/gi, 'ظا(')
      .replace(/\bln\s*\(/gi, 'لط(')
      .replace(/\blog2\s*\(/gi, 'لو2(')
      .replace(/\blog10\s*\(/gi, 'لو(')
      .replace(/\blog\s*\(/gi, 'لو(')
      .replace(/\bsqrt\s*\(/gi, '√(')
      .replace(/\babs\s*\(/gi, 'مقياس(')
      .replace(/\bpi\b/gi, 'ط')
      .replace(/π/g, 'ط')
      .replace(/\be(?=\^)/g, 'هـ')
      .replace(/(?<![a-zA-Z\u0621-\u064A])x(?![a-zA-Z\u0621-\u064A])/g, 'س')
      .replace(/(?<![a-zA-Z\u0621-\u064A])a(?![a-zA-Z\u0621-\u064A])/g, 'أ')
      .replace(/(?<![a-zA-Z\u0621-\u064A])b(?![a-zA-Z\u0621-\u064A])/g, 'ب')
      .replace(/(?<![a-zA-Z\u0621-\u064A])c(?![a-zA-Z\u0621-\u064A])/g, 'جـ')
      .replace(/(?<![a-zA-Z\u0621-\u064A])k(?![a-zA-Z\u0621-\u064A])/g, 'ك')
      .replace(/(?<![a-zA-Z\u0621-\u064A])m(?![a-zA-Z\u0621-\u064A])/g, 'م')
      .replace(/(\d|\)|س|أ|ب|جـ|ك|م|هـ)\s*\*\s*(?=س|أ|ب|جـ|ك|م|هـ|\(|√|جا|جتا|ظا|لو|لط)/g, '$1')
      .replace(/\*/g, '×');
    return effectiveMode === 'arabic_indic' ? toArabicIndicDigits(out) : toWesternDigits(out);
  }

  out = toWesternDigits(out)
    .replace(/[²]/g, '^2')
    .replace(/[³]/g, '^3')
    .replace(/[⁴]/g, '^4')
    .replace(/[⁵]/g, '^5')
    .replace(/جذر\s*\(/g, 'sqrt(')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/مقياس\s*\(/g, 'abs(')
    .replace(/قتا\s*\(/g, 'csc(')
    .replace(/ظتا\s*\(/g, 'cot(')
    .replace(/قا\s*\(/g, 'sec(')
    .replace(/جا\s*\(/g, 'sin(')
    .replace(/جتا\s*\(/g, 'cos(')
    .replace(/ظا\s*\(/g, 'tan(')
    .replace(/لط\s*\(/g, 'ln(')
    .replace(/لو₂\s*\(/g, 'log2(')
    .replace(/لو2\s*\(/g, 'log2(')
    .replace(/لو\s*\(/g, 'log(')
    .replace(/هـ(?=\^)/g, 'e')
    .replace(/باي/g, 'pi')
    .replace(/ط/g, 'pi')
    .replace(/جـ/g, 'c')
    .replace(/أ/g, 'a')
    .replace(/ب/g, 'b')
    .replace(/ك/g, 'k')
    .replace(/م/g, 'm')
    .replace(/س/g, 'x')
    .replace(/×/g, '*')
    .replace(/−/g, '-');
  return out;
}

export interface AlgebraSubSupRun {
  kind: 'normal' | 'sup' | 'sub';
  text: string;
}

const SUP_CHAR_TO_BASE: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '−',
  'ⁿ': 'n',
  'ᵀ': 'T',
};

const SUB_CHAR_TO_BASE: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '−',
  'ₙ': 'n',
};

function formatScriptFragment(
  raw: string,
  axisLang: 'ar' | 'en',
  mode: GeometryNumeralMode
): string {
  let out = raw;
  if (axisLang === 'ar') {
    out = out.replace(/\bn\b/g, 'ن');
  } else {
    out = out.replace(/ن/g, 'n');
  }
  return mode === 'arabic_indic' ? toArabicIndicDigits(out) : toWesternDigits(out);
}

export function splitAlgebraSubSupRuns(
  rawText: string,
  axisLang: 'ar' | 'en' = 'ar',
  mode: GeometryNumeralMode = 'arabic_indic'
): AlgebraSubSupRun[] {
  const s = String(rawText || '');
  if (!s) return [];
  const runs: AlgebraSubSupRun[] = [];
  const push = (kind: AlgebraSubSupRun['kind'], text: string) => {
    if (!text) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.kind === kind) {
      prev.text += text;
    } else {
      runs.push({ kind, text });
    }
  };

  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (SUP_CHAR_TO_BASE[ch]) {
      let buf = '';
      while (i < s.length && SUP_CHAR_TO_BASE[s[i]]) {
        buf += SUP_CHAR_TO_BASE[s[i]];
        i++;
      }
      push('sup', formatScriptFragment(buf, axisLang, mode));
      continue;
    }
    if (SUB_CHAR_TO_BASE[ch]) {
      let buf = '';
      while (i < s.length && SUB_CHAR_TO_BASE[s[i]]) {
        buf += SUB_CHAR_TO_BASE[s[i]];
        i++;
      }
      push('sub', formatScriptFragment(buf, axisLang, mode));
      continue;
    }
    if ((ch === '^' || ch === '_') && i + 1 < s.length) {
      const kind: 'sup' | 'sub' = ch === '^' ? 'sup' : 'sub';
      const next = s[i + 1];
      if (next === '(') {
        const closeIdx = s.indexOf(')', i + 2);
        if (closeIdx !== -1 && closeIdx - (i + 2) <= 24) {
          const inner = s.slice(i + 2, closeIdx);
          push(kind, formatScriptFragment(inner, axisLang, mode));
          i = closeIdx + 1;
          continue;
        }
      }
      const m = s.slice(i + 1).match(/^([-−+]?[\da-zA-Z\u0660-\u0669\u0621-\u064A]+)/);
      if (m) {
        push(kind, formatScriptFragment(m[1], axisLang, mode));
        i += 1 + m[1].length;
        continue;
      }
    }
    push('normal', ch);
    i++;
  }
  return runs;
}

export function estimateAlgebraTextWidth(rawText: string, fontSize = 10): number {
  const runs = splitAlgebraSubSupRuns(rawText, 'ar', 'arabic_indic');
  let units = 0;
  for (const r of runs) {
    const scale = r.kind === 'normal' ? 1 : 0.74;
    for (const ch of r.text) {
      if (/[\u0600-\u06FF]/.test(ch)) {
        units += 0.78 * scale;
      } else if (ch === ' ') {
        units += 0.36 * scale;
      } else {
        units += 0.6 * scale;
      }
    }
  }
  return units * fontSize;
}

export function localizeAlgebraLabel(
  text: string,
  mode: GeometryNumeralMode,
  axisLang?: 'ar' | 'en'
): string {
  if (axisLang) {
    return translateTextWithPhrases(text, axisLang, mode);
  }
  return mode === 'arabic_indic' ? toArabicIndicDigits(text) : toWesternDigits(text);
}

const AR_EN_PHRASE_MAP: Array<[RegExp, string, string]> = [
  [/رأس المنحنى/g, 'رأس المنحنى', 'Vertex'],
  [/نقطة التماثل/g, 'نقطة التماثل', 'Vertex'],
  [/نقطة التقاطع/g, 'نقطة التقاطع', 'Intersection'],
  [/نقطة الحل/g, 'نقطة الحل', 'Solution'],
  [/نقطة الأصل/g, 'نقطة الأصل', 'Origin'],
  [/بداية المجال/g, 'بداية المجال', 'Domain Start'],
  [/قيمة عظمى/g, 'قيمة عظمى', 'Local Max'],
  [/قيمة صغرى/g, 'قيمة صغرى', 'Local Min'],
  [/منطقة الحل/g, 'منطقة الحل', 'Feasible Region'],
  [/مجموعة الحل/g, 'مجموعة الحل', 'Solution Set'],
  [/خط التقارب/g, 'خط التقارب', 'Asymptote'],
  [/محور التماثل/g, 'محور التماثل', 'Axis of Symmetry'],
  [/المرافق/g, 'المرافق', 'Conjugate'],
  [/مقياس/g, 'مقياس', 'Modulus'],
  [/المتتابعة الحسابية/g, 'المتتابعة الحسابية', 'Arithmetic Sequence'],
  [/المتتابعة الهندسية/g, 'المتتابعة الهندسية', 'Geometric Sequence'],
  [/ميزان المعادلة/g, 'ميزان المعادلة', 'Equation Balance'],
  [/جدول الدالة الخطية \(المدخلات والمخرجات\)/g, 'جدول الدالة الخطية (المدخلات والمخرجات)', 'Linear Function Table (Input / Output)'],
  [/جدول الدالة/g, 'جدول الدالة', 'Function Table'],
  [/المدخلات والمخرجات/g, 'المدخلات والمخرجات', 'Input / Output'],
  [/المدخل/g, 'المدخل', 'Input'],
  [/المخرج/g, 'المخرج', 'Output'],
  [/القاعدة:/g, 'القاعدة:', 'Rule:'],
  [/الحد العام:/g, 'الحد العام:', 'General Term:'],
  [/رتبة الحد/g, 'رتبة الحد', 'Term Index'],
  [/قيمة الحد/g, 'قيمة الحد', 'Term Value'],
  [/محدد الرتبة الثالثة/g, 'محدد الرتبة الثالثة', '3×3 Determinant'],
  [/محدد الرتبة الثانية/g, 'محدد الرتبة الثانية', '2×2 Determinant'],
  [/المحدد من الرتبة الثانية/g, 'المحدد من الرتبة الثانية', '2×2 Determinant'],
  [/المصفوفة الموسعة للنظام الخطي/g, 'المصفوفة الموسعة للنظام الخطي', 'Augmented Matrix of Linear System'],
  [/المصفوفة الموسعة/g, 'المصفوفة الموسعة', 'Augmented Matrix'],
  [/إيجاد المعكوس الضربي/g, 'إيجاد المعكوس الضربي', 'Finding Matrix Inverse'],
  [/المعكوس الضربي/g, 'المعكوس الضربي', 'Matrix Inverse'],
  [/جمع مصفوفتين/g, 'جمع مصفوفتين', 'Matrix Addition'],
  [/ضرب المصفوفات \(صف × عمود\)/g, 'ضرب المصفوفات (صف × عمود)', 'Matrix Multiplication'],
  [/مصفوفة الوحدة ٣ × ٣/g, 'مصفوفة الوحدة ٣ × ٣', '3×3 Identity Matrix'],
  [/ضرب مصفوفة في عدد/g, 'ضرب مصفوفة في عدد', 'Scalar Matrix Multiplication'],
  [/قاعدة كرامر \(نظام ٢ × ٢\)/g, 'قاعدة كرامر (نظام ٢ × ٢)', 'Cramer’s Rule (2×2 System)'],
  [/المتسلسلة الهندسية اللانهائية/g, 'المتسلسلة الهندسية اللانهائية', 'Infinite Geometric Series'],
  [/متسلسلة المجموع سيجما/g, 'متسلسلة المجموع سيجما', 'Sigma Summation Series'],
  [/الأوساط الحسابية/g, 'الأوساط الحسابية', 'Arithmetic Means'],
  [/مفكوك ذات الحدين/g, 'مفكوك ذات الحدين', 'Binomial Expansion'],
  [/تحقق المتباينة/g, 'تحقق المتباينة', 'satisfies inequality'],
  [/إلى/g, 'إلى', 'to'],
];

const EN_AR_PHRASE_MAP: Array<[RegExp, string]> = [
  [/\bLinear Function Table \(Input \/ Output\)/gi, 'جدول الدالة الخطية (المدخلات والمخرجات)'],
  [/\bFunction Table\b/gi, 'جدول الدالة'],
  [/\bInput \/ Output\b/gi, 'المدخلات والمخرجات'],
  [/\bInput\b/gi, 'المدخل'],
  [/\bOutput\b/gi, 'المخرج'],
  [/\bRule:/gi, 'القاعدة:'],
  [/\bGeneral Term:/gi, 'الحد العام:'],
  [/\bTerm Index\b/gi, 'رتبة الحد'],
  [/\bTerm Value\b/gi, 'قيمة الحد'],
  [/\bVertex\b/gi, 'رأس المنحنى'],
  [/\bIntersection\b/gi, 'نقطة التقاطع'],
  [/\bSolution Set\b/gi, 'مجموعة الحل'],
  [/\bSolution\b/gi, 'نقطة الحل'],
  [/\bDomain Start\b/gi, 'بداية المجال'],
  [/\bLocal Max\b/gi, 'قيمة عظمى'],
  [/\bLocal Min\b/gi, 'قيمة صغرى'],
  [/\bFeasible Region\b/gi, 'منطقة الحل'],
  [/\bAsymptote\b/gi, 'خط التقارب'],
  [/\bAxis of Symmetry\b/gi, 'محور التماثل'],
  [/\bConjugate\b/gi, 'المرافق'],
  [/\bModulus\b/gi, 'مقياس'],
  [/\bInfinite Geometric Series\b/gi, 'المتسلسلة الهندسية اللانهائية'],
  [/\bSigma Summation Series\b/gi, 'متسلسلة المجموع سيجما'],
  [/\bArithmetic Means\b/gi, 'الأوساط الحسابية'],
  [/\bArithmetic Sequence\b/gi, 'المتتابعة الحسابية'],
  [/\bGeometric Sequence\b/gi, 'المتتابعة الهندسية'],
  [/\bEquation Balance\b/gi, 'ميزان المعادلة'],
  [/\bAugmented Matrix of Linear System\b/gi, 'المصفوفة الموسعة للنظام الخطي'],
  [/\bAugmented Matrix\b/gi, 'المصفوفة الموسعة'],
  [/\bScalar Matrix Multiplication\b/gi, 'ضرب مصفوفة في عدد'],
  [/\bCramer’s Rule \(2×2 System\)/gi, 'قاعدة كرامر (نظام ٢ × ٢)'],
  [/\b3×3 Identity Matrix\b/gi, 'مصفوفة الوحدة ٣ × ٣'],
  [/\bFinding Matrix Inverse\b/gi, 'إيجاد المعكوس الضربي'],
  [/\bMatrix Inverse\b/gi, 'المعكوس الضربي'],
  [/\bMatrix Addition\b/gi, 'جمع مصفوفتين'],
  [/\bMatrix Multiplication\b/gi, 'ضرب المصفوفات (صف × عمود)'],
  [/\b3×3 Determinant\b/gi, 'محدد الرتبة الثالثة'],
  [/\b2×2 Determinant\b/gi, 'المحدد من الرتبة الثانية'],
];

function translateTextWithPhrases(
  text: string,
  axisLang: 'ar' | 'en',
  numeralMode: GeometryNumeralMode
): string {
  let out = String(text || '');
  if (axisLang === 'en') {
    for (const [rx, , enText] of AR_EN_PHRASE_MAP) {
      out = out.replace(rx, enText);
    }
    return formatAlgebraFormula(out, 'en', numeralMode);
  }
  for (const [rx, arText] of EN_AR_PHRASE_MAP) {
    out = out.replace(rx, arText);
  }
  return formatAlgebraFormula(out, 'ar', numeralMode);
}

export function localizeAlgebraScene(
  scene: AlgebraScene,
  numeralMode: GeometryNumeralMode,
  axisLang: 'ar' | 'en'
): AlgebraScene {
  const next = cloneAlgebraScene(scene);
  next.numeralMode = numeralMode;
  next.axisLang = axisLang;

  if (next.mode === 'cartesian') {
    if (axisLang === 'ar') {
      if (!next.xAxisLabel || next.xAxisLabel === 'x') next.xAxisLabel = 'س';
      if (!next.yAxisLabel || next.yAxisLabel === 'y') next.yAxisLabel = 'ص';
    } else {
      if (!next.xAxisLabel || next.xAxisLabel === 'س') next.xAxisLabel = 'x';
      if (!next.yAxisLabel || next.yAxisLabel === 'ص') next.yAxisLabel = 'y';
    }
  } else if (next.mode === 'argand_plane') {
    next.xAxisLabel = axisLang === 'ar' ? 'ح (الحقيقي)' : 'Re';
    next.yAxisLabel = axisLang === 'ar' ? 'ت (التخيلي)' : 'Im';
  }

  next.functions = next.functions.map((f) => ({
    ...f,
    expression: formatAlgebraExprForInput(f.expression, axisLang, numeralMode),
    label: f.label
      ? translateTextWithPhrases(f.label, axisLang, numeralMode)
      : undefined,
  }));
  if (next.inequalities) {
    next.inequalities = next.inequalities.map((iq) => ({
      ...iq,
      expression: formatAlgebraExprForInput(iq.expression, axisLang, numeralMode),
      label: iq.label ? translateTextWithPhrases(iq.label, axisLang, numeralMode) : undefined,
    }));
  }
  next.points = next.points.map((p) => ({
    ...p,
    label: p.label ? translateTextWithPhrases(p.label, axisLang, numeralMode) : undefined,
  }));
  next.segments = next.segments.map((s) => ({
    ...s,
    label: s.label ? translateTextWithPhrases(s.label, axisLang, numeralMode) : undefined,
  }));
  next.intervals = next.intervals.map((iv) => ({
    ...iv,
    label: iv.label ? translateTextWithPhrases(iv.label, axisLang, numeralMode) : undefined,
  }));
  if (next.numberLineJumps) {
    next.numberLineJumps = next.numberLineJumps.map((jp) => ({
      ...jp,
      label: jp.label ? formatAlgebraFormula(jp.label, axisLang, numeralMode) : undefined,
    }));
  }
  if (next.complexNumbers) {
    next.complexNumbers = next.complexNumbers.map((cn) => ({
      ...cn,
      label: cn.label ? translateTextWithPhrases(cn.label, axisLang, numeralMode) : undefined,
    }));
  }
  if (next.balanceScale) {
    next.balanceScale = {
      ...next.balanceScale,
      unknownSymbol: axisLang === 'en' ? 'x' : 'س',
      leftLabel: next.balanceScale.leftLabel
        ? formatAlgebraFormula(next.balanceScale.leftLabel, axisLang, numeralMode)
        : undefined,
      rightLabel: next.balanceScale.rightLabel
        ? formatAlgebraFormula(next.balanceScale.rightLabel, axisLang, numeralMode)
        : undefined,
    };
  }
  if (next.functionTable) {
    next.functionTable = {
      ...next.functionTable,
      title: next.functionTable.title
        ? translateTextWithPhrases(next.functionTable.title, axisLang, numeralMode)
        : undefined,
      ruleLabel: next.functionTable.ruleLabel
        ? formatAlgebraFormula(next.functionTable.ruleLabel, axisLang, numeralMode)
        : undefined,
      inputHeader: formatAlgebraFormula(next.functionTable.inputHeader, axisLang, numeralMode),
      outputHeader: formatAlgebraFormula(next.functionTable.outputHeader, axisLang, numeralMode),
      rows: next.functionTable.rows.map((rw) => ({
        input: formatAlgebraFormula(rw.input, axisLang, numeralMode),
        output: formatAlgebraFormula(rw.output, axisLang, numeralMode),
      })),
    };
  }
  if (next.matrix) {
    next.matrix = {
      ...next.matrix,
      title: next.matrix.title
        ? translateTextWithPhrases(next.matrix.title, axisLang, numeralMode)
        : undefined,
      leftLabel: next.matrix.leftLabel
        ? formatAlgebraFormula(next.matrix.leftLabel, axisLang, numeralMode)
        : undefined,
      scalarLeft: next.matrix.scalarLeft
        ? formatAlgebraFormula(next.matrix.scalarLeft, axisLang, numeralMode)
        : undefined,
      resultLabel: next.matrix.resultLabel
        ? formatAlgebraFormula(next.matrix.resultLabel, axisLang, numeralMode)
        : undefined,
      rows: next.matrix.rows.map((r) => r.map((c) => formatAlgebraFormula(c, axisLang, numeralMode))),
      secondRows: next.matrix.secondRows
        ? next.matrix.secondRows.map((r) =>
            r.map((c) => formatAlgebraFormula(c, axisLang, numeralMode))
          )
        : undefined,
      resultRows: next.matrix.resultRows
        ? next.matrix.resultRows.map((r) =>
            r.map((c) => formatAlgebraFormula(c, axisLang, numeralMode))
          )
        : undefined,
    };
  }
  next.annotations = next.annotations.map((an) => ({
    ...an,
    text: translateTextWithPhrases(an.text, axisLang, numeralMode),
  }));
  return next;
}

export function cloneAlgebraScene(scene: AlgebraScene): AlgebraScene {
  return {
    ...scene,
    parameters: scene.parameters ? scene.parameters.map((pr) => ({ ...pr })) : undefined,
    functions: (scene.functions || []).map((f) => ({ ...f })),
    points: (scene.points || []).map((p) => ({ ...p })),
    segments: (scene.segments || []).map((s) => ({ ...s })),
    intervals: (scene.intervals || []).map((iv) => ({ ...iv })),
    numberLineJumps: scene.numberLineJumps
      ? scene.numberLineJumps.map((jp) => ({ ...jp }))
      : undefined,
    inequalities: (scene.inequalities || []).map((iq) => ({ ...iq })),
    complexNumbers: scene.complexNumbers
      ? scene.complexNumbers.map((cn) => ({ ...cn }))
      : undefined,
    balanceScale: scene.balanceScale ? { ...scene.balanceScale } : undefined,
    functionTable: scene.functionTable
      ? {
          ...scene.functionTable,
          rows: scene.functionTable.rows.map((rw) => ({ ...rw })),
        }
      : undefined,
    venn: scene.venn
      ? {
          ...scene.venn,
          shadedRegions: scene.venn.shadedRegions ? [...scene.venn.shadedRegions] : undefined,
        }
      : undefined,
    chartBars: (scene.chartBars || []).map((b) => ({ ...b })),
    bellCurve: scene.bellCurve ? { ...scene.bellCurve } : undefined,
    matrix: scene.matrix
      ? {
          ...scene.matrix,
          rows: scene.matrix.rows.map((r) => [...r]),
          secondRows: scene.matrix.secondRows
            ? scene.matrix.secondRows.map((r) => [...r])
            : undefined,
          resultRows: scene.matrix.resultRows
            ? scene.matrix.resultRows.map((r) => [...r])
            : undefined,
        }
      : undefined,
    annotations: (scene.annotations || []).map((a) => ({ ...a })),
  };
}

// ======================== SAFE RECURSIVE-DESCENT MATH EVALUATOR (NO eval/Function) ========================

type MathToken =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'pipe' }
  | { type: 'comma' };

const SUPERSCRIPT_POWER_MAP: Record<string, string> = {
  '²': '^2',
  '³': '^3',
  '⁴': '^4',
  '⁵': '^5',
};

function preprocessMathExpression(raw: string): string {
  let expr = toWesternDigits(String(raw || '').trim());
  if (!expr) return '';
  // Strip optional LHS like "f(x) =", "y =", "د(س) =", "ق(س) =", "ص ="
  expr = expr.replace(/^(?:[a-zA-Z\u0621-\u064A]+ـ?\s*\([^)]*\)|[yYص])\s*=\s*/u, '');
  expr = expr
    .replace(/[²³⁴⁵]/g, (ch) => SUPERSCRIPT_POWER_MAP[ch] || '')
    .replace(/[−–—]/g, '-')
    .replace(/[×·•]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√([0-9a-zA-Zس.]+)/g, 'sqrt($1)')
    // Normalize Arabic math functions BEFORE single-letter variables/parameters
    .replace(/جذر\s*\(/g, 'sqrt(')
    .replace(/مقياس\s*\(/g, 'abs(')
    .replace(/قتا\s*\(/g, 'csc(')
    .replace(/ظتا\s*\(/g, 'cot(')
    .replace(/قا\s*\(/g, 'sec(')
    .replace(/جا\s*\(/g, 'sin(')
    .replace(/جتا\s*\(/g, 'cos(')
    .replace(/ظا\s*\(/g, 'tan(')
    .replace(/لط\s*\(/g, 'ln(')
    .replace(/لو₂\s*\(/g, 'log2(')
    .replace(/لو\s*\(/g, 'log(')
    .replace(/باي/g, 'pi')
    .replace(/ط(?![\u0621-\u064A])/g, 'pi')
    .replace(/هـ(?=\^)/g, 'e')
    .replace(/جـ/g, ' c ')
    .replace(/أ/g, ' a ')
    .replace(/ب/g, ' b ')
    .replace(/ج/g, ' c ')
    .replace(/ك/g, ' k ')
    .replace(/م/g, ' m ')
    .replace(/س/g, ' x ');
  return expr;
}

const KNOWN_MATH_FUNCS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
  'sqrt', 'cbrt', 'abs', 'ln', 'log', 'log10', 'log2',
  'exp', 'floor', 'ceil', 'round', 'sign', 'min', 'max',
]);

function tokenizeMathExpression(rawExpr: string): MathToken[] {
  const s = preprocessMathExpression(rawExpr);
  const rawTokens: MathToken[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < s.length && s[i + 1] >= '0' && s[i + 1] <= '9')) {
      let j = i;
      let dotCount = 0;
      while (j < s.length && ((s[j] >= '0' && s[j] <= '9') || (s[j] === '.' && dotCount === 0))) {
        if (s[j] === '.') dotCount++;
        j++;
      }
      const numVal = Number(s.slice(i, j));
      if (!Number.isFinite(numVal)) return [];
      rawTokens.push({ type: 'num', value: numVal });
      i = j;
      continue;
    }
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      let j = i;
      while (
        j < s.length &&
        ((s[j] >= 'a' && s[j] <= 'z') || (s[j] >= 'A' && s[j] <= 'Z') || (s[j] >= '0' && s[j] <= '9') || s[j] === '_')
      ) {
        j++;
      }
      const word = s.slice(i, j).toLowerCase();
      if (word.length > 1 && !KNOWN_MATH_FUNCS.has(word) && word !== 'pi' && word !== 'tau' && /^[xtabckm]+$/.test(word)) {
        for (const chId of word) {
          rawTokens.push({ type: 'ident', value: chId });
        }
      } else {
        rawTokens.push({ type: 'ident', value: word });
      }
      i = j;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === '[') {
      rawTokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      rawTokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === '|') {
      rawTokens.push({ type: 'pipe' });
      i++;
      continue;
    }
    if (ch === ',') {
      rawTokens.push({ type: 'comma' });
      i++;
      continue;
    }
    return [];
  }

  const absConverted: MathToken[] = [];
  let pipeDepth = 0;
  for (let k = 0; k < rawTokens.length; k++) {
    const tk = rawTokens[k];
    if (tk.type === 'pipe') {
      const prev = absConverted[absConverted.length - 1];
      const opensAbs =
        pipeDepth === 0 ||
        !prev ||
        prev.type === 'op' ||
        prev.type === 'lparen' ||
        prev.type === 'comma';
      if (opensAbs) {
        absConverted.push({ type: 'ident', value: 'abs' });
        absConverted.push({ type: 'lparen' });
        pipeDepth++;
      } else {
        absConverted.push({ type: 'rparen' });
        pipeDepth = Math.max(0, pipeDepth - 1);
      }
    } else {
      absConverted.push(tk);
    }
  }
  if (pipeDepth !== 0) return [];

  const out: MathToken[] = [];
  for (let k = 0; k < absConverted.length; k++) {
    const cur = absConverted[k];
    const prev = out[out.length - 1];
    if (prev) {
      const prevIsValueEnd =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !KNOWN_MATH_FUNCS.has(prev.value));
      const curIsValueStart =
        cur.type === 'num' || cur.type === 'lparen' || cur.type === 'ident';
      if (prevIsValueEnd && curIsValueStart) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

type ExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: 'x' }
  | { kind: 'param'; name: string }
  | { kind: 'unary'; op: '-'; arg: ExprNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { kind: 'call'; fn: string; args: ExprNode[] };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

function parseMathAst(tokens: MathToken[], paramNames?: Set<string>): ExprNode | null {
  if (tokens.length === 0 || tokens.length > 200) return null;
  let pos = 0;
  let depth = 0;
  const MAX_DEPTH = 48;

  const peek = (): MathToken | undefined => tokens[pos];
  const consume = (): MathToken | undefined => tokens[pos++];

  function parseExpression(): ExprNode | null {
    if (++depth > MAX_DEPTH) return null;
    try {
      let left = parseTerm();
      if (!left) return null;
      while (true) {
        const tk = peek();
        if (tk && tk.type === 'op' && (tk.value === '+' || tk.value === '-')) {
          consume();
          const right = parseTerm();
          if (!right) return null;
          left = { kind: 'binary', op: tk.value, left, right };
        } else {
          break;
        }
      }
      return left;
    } finally {
      depth--;
    }
  }

  function parseTerm(): ExprNode | null {
    let left = parseUnary();
    if (!left) return null;
    while (true) {
      const tk = peek();
      if (tk && tk.type === 'op' && (tk.value === '*' || tk.value === '/')) {
        consume();
        const right = parseUnary();
        if (!right) return null;
        left = { kind: 'binary', op: tk.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): ExprNode | null {
    const tk = peek();
    if (tk && tk.type === 'op' && tk.value === '-') {
      consume();
      const arg = parseUnary();
      if (!arg) return null;
      return { kind: 'unary', op: '-', arg };
    }
    if (tk && tk.type === 'op' && tk.value === '+') {
      consume();
      return parseUnary();
    }
    return parsePower();
  }

  function parsePower(): ExprNode | null {
    const base = parsePrimary();
    if (!base) return null;
    const tk = peek();
    if (tk && tk.type === 'op' && tk.value === '^') {
      consume();
      const exponent = parseUnary();
      if (!exponent) return null;
      return { kind: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  function parsePrimary(): ExprNode | null {
    const tk = peek();
    if (!tk) return null;
    if (tk.type === 'num') {
      consume();
      return { kind: 'num', value: tk.value };
    }
    if (tk.type === 'lparen') {
      consume();
      const inner = parseExpression();
      const close = consume();
      if (!inner || !close || close.type !== 'rparen') return null;
      return inner;
    }
    if (tk.type === 'ident') {
      consume();
      const name = tk.value;
      const next = peek();
      if (next && next.type === 'lparen') {
        consume();
        const args: ExprNode[] = [];
        if (peek()?.type !== 'rparen') {
          while (true) {
            const arg = parseExpression();
            if (!arg) return null;
            args.push(arg);
            if (peek()?.type === 'comma') {
              consume();
            } else {
              break;
            }
          }
        }
        const close = consume();
        if (!close || close.type !== 'rparen') return null;
        return { kind: 'call', fn: name, args };
      }
      if (name === 'x' || name === 't') {
        return { kind: 'var', name: 'x' };
      }
      if (paramNames && paramNames.has(name)) {
        return { kind: 'param', name };
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
        return { kind: 'num', value: CONSTANTS[name] };
      }
      return null;
    }
    return null;
  }

  const root = parseExpression();
  if (!root || pos !== tokens.length) return null;
  return root;
}

function evalAst(node: ExprNode, x: number, params?: Record<string, number>): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var':
      return x;
    case 'param':
      return params && Number.isFinite(params[node.name]) ? params[node.name] : Number.NaN;
    case 'unary':
      return -evalAst(node.arg, x, params);
    case 'binary': {
      const l = evalAst(node.left, x, params);
      const r = evalAst(node.right, x, params);
      if (!Number.isFinite(l) || !Number.isFinite(r)) return Number.NaN;
      switch (node.op) {
        case '+': return l + r;
        case '-': return l - r;
        case '*': return l * r;
        case '/': return Math.abs(r) < 1e-12 ? Number.NaN : l / r;
        case '^': {
          if (l < 0 && !Number.isInteger(r)) {
            const inv = 1 / r;
            if (Math.abs(inv - Math.round(inv)) < 1e-6 && Math.round(inv) % 2 !== 0) {
              return -Math.pow(-l, r);
            }
            return Number.NaN;
          }
          const p = Math.pow(l, r);
          return Number.isFinite(p) ? p : Number.NaN;
        }
      }
    }
    case 'call': {
      const a0 = node.args[0] ? evalAst(node.args[0], x, params) : Number.NaN;
      if (!Number.isFinite(a0)) return Number.NaN;
      switch (node.fn) {
        case 'sin': return Math.sin(a0);
        case 'cos': return Math.cos(a0);
        case 'tan': {
          const c = Math.cos(a0);
          return Math.abs(c) < 1e-7 ? Number.NaN : Math.tan(a0);
        }
        case 'cot': {
          const s = Math.sin(a0);
          return Math.abs(s) < 1e-7 ? Number.NaN : Math.cos(a0) / s;
        }
        case 'sec': {
          const c = Math.cos(a0);
          return Math.abs(c) < 1e-7 ? Number.NaN : 1 / c;
        }
        case 'csc': {
          const s = Math.sin(a0);
          return Math.abs(s) < 1e-7 ? Number.NaN : 1 / s;
        }
        case 'asin': return a0 >= -1 && a0 <= 1 ? Math.asin(a0) : Number.NaN;
        case 'acos': return a0 >= -1 && a0 <= 1 ? Math.acos(a0) : Number.NaN;
        case 'atan': return Math.atan(a0);
        case 'sinh': return Math.sinh(a0);
        case 'cosh': return Math.cosh(a0);
        case 'tanh': return Math.tanh(a0);
        case 'sqrt': return a0 >= 0 ? Math.sqrt(a0) : Number.NaN;
        case 'cbrt': return Math.cbrt(a0);
        case 'abs': return Math.abs(a0);
        case 'ln': return a0 > 0 ? Math.log(a0) : Number.NaN;
        case 'log':
        case 'log10': {
          if (node.args.length >= 2) {
            const a1 = evalAst(node.args[1], x, params);
            return a0 > 0 && Math.abs(a0 - 1) > 1e-9 && a1 > 0
              ? Math.log(a1) / Math.log(a0)
              : Number.NaN;
          }
          return a0 > 0 ? Math.log10(a0) : Number.NaN;
        }
        case 'log2': return a0 > 0 ? Math.log2(a0) : Number.NaN;
        case 'exp': return Math.exp(a0);
        case 'floor': return Math.floor(a0);
        case 'ceil': return Math.ceil(a0);
        case 'round': return Math.round(a0);
        case 'sign': return Math.sign(a0);
        case 'min': {
          const a1 = node.args[1] ? evalAst(node.args[1], x, params) : Number.NaN;
          return Number.isFinite(a1) ? Math.min(a0, a1) : Number.NaN;
        }
        case 'max': {
          const a1 = node.args[1] ? evalAst(node.args[1], x, params) : Number.NaN;
          return Number.isFinite(a1) ? Math.max(a0, a1) : Number.NaN;
        }
        default: return Number.NaN;
      }
    }
  }
}

export function buildAlgebraParamMap(scene?: Pick<AlgebraScene, 'parameters'> | null): Record<string, number> {
  const map: Record<string, number> = {};
  if (!scene?.parameters) return map;
  for (const p of scene.parameters) {
    if (p.symbolEn && Number.isFinite(p.value)) {
      map[p.symbolEn.toLowerCase()] = p.value;
    }
  }
  return map;
}

export function compileMathExpression(
  expression: string,
  params?: Record<string, number>
): ((x: number) => number) | null {
  const tokens = tokenizeMathExpression(expression);
  if (tokens.length === 0) return null;
  const paramNames = params ? new Set(Object.keys(params).map((k) => k.toLowerCase())) : undefined;
  const ast = parseMathAst(tokens, paramNames);
  if (!ast) return null;
  return (x: number) => {
    const val = evalAst(ast, x, params);
    return Number.isFinite(val) && Math.abs(val) < 1e9 ? val : Number.NaN;
  };
}

export function evaluateMathExpression(
  expression: string,
  x: number,
  params?: Record<string, number>
): number {
  const fn = compileMathExpression(expression, params);
  if (!fn) return Number.NaN;
  return fn(x);
}

export function validateMathExpression(
  expression: string,
  params?: Record<string, number>
): {
  valid: boolean;
  previewAtZero?: number;
  previewAtOne?: number;
} {
  const fn = compileMathExpression(expression, params);
  if (!fn) return { valid: false };
  return {
    valid: true,
    previewAtZero: fn(0),
    previewAtOne: fn(1),
  };
}

// ======================== CARTESIAN GEOMETRY & CURVE SAMPLING ========================

export interface AlgebraPlotBox {
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
}

export function getAlgebraPlotBox(scene: Pick<AlgebraScene, 'width' | 'height'>): AlgebraPlotBox {
  const W = scene.width || 540;
  const H = scene.height || 340;
  const padL = 44;
  const padR = 26;
  const padT = 24;
  const padB = 34;
  return {
    padL,
    padR,
    padT,
    padB,
    plotW: Math.max(40, W - padL - padR),
    plotH: Math.max(40, H - padT - padB),
  };
}

export function worldToSvg(
  wx: number,
  wy: number,
  scene: Pick<AlgebraScene, 'width' | 'height' | 'xMin' | 'xMax' | 'yMin' | 'yMax'>
): { x: number; y: number } {
  const box = getAlgebraPlotBox(scene);
  const dx = Math.max(0.001, scene.xMax - scene.xMin);
  const dy = Math.max(0.001, scene.yMax - scene.yMin);
  const px = box.padL + ((wx - scene.xMin) / dx) * box.plotW;
  const py = box.padT + ((scene.yMax - wy) / dy) * box.plotH;
  return { x: Number(px.toFixed(2)), y: Number(py.toFixed(2)) };
}

export function svgToWorld(
  px: number,
  py: number,
  scene: Pick<AlgebraScene, 'width' | 'height' | 'xMin' | 'xMax' | 'yMin' | 'yMax'>
): { x: number; y: number } {
  const box = getAlgebraPlotBox(scene);
  const dx = Math.max(0.001, scene.xMax - scene.xMin);
  const dy = Math.max(0.001, scene.yMax - scene.yMin);
  const wx = scene.xMin + ((px - box.padL) / box.plotW) * dx;
  const wy = scene.yMax - ((py - box.padT) / box.plotH) * dy;
  return { x: Number(wx.toFixed(2)), y: Number(wy.toFixed(2)) };
}

export function sampleFunctionPolylines(
  curve: AlgebraFunctionCurve,
  scene: AlgebraScene,
  steps = 260
): string[] {
  const params = buildAlgebraParamMap(scene);
  const fn = compileMathExpression(curve.expression, params);
  if (!fn) return [];
  const xStart =
    typeof curve.domainMin === 'number' && Number.isFinite(curve.domainMin)
      ? Math.max(scene.xMin, curve.domainMin)
      : scene.xMin;
  const xEnd =
    typeof curve.domainMax === 'number' && Number.isFinite(curve.domainMax)
      ? Math.min(scene.xMax, curve.domainMax)
      : scene.xMax;
  if (xEnd <= xStart) return [];

  const ySpan = Math.max(1, scene.yMax - scene.yMin);
  const yClipMin = scene.yMin - ySpan * 0.35;
  const yClipMax = scene.yMax + ySpan * 0.35;
  const segments: string[] = [];
  let currentPts: Array<{ x: number; y: number }> = [];
  let prevWy: number | null = null;

  for (let i = 0; i <= steps; i++) {
    const wx = xStart + ((xEnd - xStart) * i) / steps;
    const wy = fn(wx);
    const valid = Number.isFinite(wy) && wy >= yClipMin && wy <= yClipMax;
    const jumpTooLarge = prevWy !== null && Math.abs(wy - prevWy) > ySpan * 1.1;

    if (!valid || jumpTooLarge) {
      if (currentPts.length >= 2) {
        segments.push(currentPts.map((pt) => `${pt.x},${pt.y}`).join(' '));
      }
      currentPts = [];
      if (valid) {
        currentPts.push(worldToSvg(wx, wy, scene));
        prevWy = wy;
      } else {
        prevWy = null;
      }
    } else {
      currentPts.push(worldToSvg(wx, wy, scene));
      prevWy = wy;
    }
  }
  if (currentPts.length >= 2) {
    segments.push(currentPts.map((pt) => `${pt.x},${pt.y}`).join(' '));
  }
  return segments;
}

export function buildIntegralAreaPath(
  curve: AlgebraFunctionCurve,
  scene: AlgebraScene,
  steps = 120
): string | null {
  if (!curve.fillToAxis || curve.fillToAxis === 'none') return null;
  const params = buildAlgebraParamMap(scene);
  const fn = compileMathExpression(curve.expression, params);
  if (!fn) return null;
  const a =
    typeof curve.fillFromX === 'number' && Number.isFinite(curve.fillFromX)
      ? Math.max(scene.xMin, curve.fillFromX)
      : scene.xMin;
  const b =
    typeof curve.fillToX === 'number' && Number.isFinite(curve.fillToX)
      ? Math.min(scene.xMax, curve.fillToX)
      : scene.xMax;
  if (b <= a) return null;

  const baseYWorld = Math.max(scene.yMin, Math.min(scene.yMax, 0));
  const baseSvgY = worldToSvg(a, baseYWorld, scene).y;
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const wx = a + ((b - a) * i) / steps;
    const wy = fn(wx);
    if (!Number.isFinite(wy)) continue;
    const clampedY = Math.max(scene.yMin, Math.min(scene.yMax, wy));
    pts.push(worldToSvg(wx, clampedY, scene));
  }
  if (pts.length < 2) return null;
  const startSvg = worldToSvg(a, baseYWorld, scene);
  const endSvg = worldToSvg(b, baseYWorld, scene);
  const dParts = [`M ${startSvg.x} ${baseSvgY}`];
  for (const p of pts) {
    dParts.push(`L ${p.x} ${p.y}`);
  }
  dParts.push(`L ${endSvg.x} ${baseSvgY} Z`);
  return dParts.join(' ');
}

export function findCurveRootsAndExtrema(
  expression: string,
  xMin: number,
  xMax: number,
  params?: Record<string, number>
): {
  roots: Array<{ x: number; y: number }>;
  extrema: Array<{ x: number; y: number; kind: 'max' | 'min' }>;
} {
  const fn = compileMathExpression(expression, params);
  if (!fn) return { roots: [], extrema: [] };
  const roots: Array<{ x: number; y: number }> = [];
  const extrema: Array<{ x: number; y: number; kind: 'max' | 'min' }> = [];
  const N = 240;
  const h = (xMax - xMin) / N;

  const bisectRoot = (l: number, r: number): number => {
    let a = l;
    let b = r;
    let fa = fn(a);
    for (let k = 0; k < 18; k++) {
      const m = (a + b) / 2;
      const fm = fn(m);
      if (!Number.isFinite(fm)) break;
      if (Math.abs(fm) < 1e-7) return m;
      if (fa * fm <= 0) {
        b = m;
      } else {
        a = m;
        fa = fm;
      }
    }
    return (a + b) / 2;
  };

  let prevX = xMin;
  let prevY = fn(prevX);
  let prevSlope: number | null = null;

  for (let i = 1; i <= N; i++) {
    const x = xMin + i * h;
    const y = fn(x);
    if (Number.isFinite(y) && Number.isFinite(prevY) && Math.abs(y - prevY) < 50) {
      if (Math.abs(y) < 1e-4) {
        if (!roots.some((rt) => Math.abs(rt.x - x) < h * 1.5)) {
          roots.push({ x: Number(x.toFixed(3)), y: 0 });
        }
      } else if (prevY * y < 0) {
        const r = bisectRoot(prevX, x);
        if (Math.abs(fn(r)) < 0.05 && !roots.some((rt) => Math.abs(rt.x - r) < h * 1.5)) {
          roots.push({ x: Number(r.toFixed(3)), y: 0 });
        }
      }
      const slope = (y - prevY) / h;
      if (prevSlope !== null) {
        if (prevSlope > 0 && slope <= 0) {
          const mx = x - h;
          const my = fn(mx);
          if (Number.isFinite(my) && !extrema.some((ex) => Math.abs(ex.x - mx) < h * 2)) {
            extrema.push({ x: Number(mx.toFixed(2)), y: Number(my.toFixed(2)), kind: 'max' });
          }
        } else if (prevSlope < 0 && slope >= 0) {
          const mx = x - h;
          const my = fn(mx);
          if (Number.isFinite(my) && !extrema.some((ex) => Math.abs(ex.x - mx) < h * 2)) {
            extrema.push({ x: Number(mx.toFixed(2)), y: Number(my.toFixed(2)), kind: 'min' });
          }
        }
      }
      prevSlope = slope;
    } else {
      prevSlope = null;
    }
    prevX = x;
    prevY = y;
  }

  return { roots: roots.slice(0, 8), extrema: extrema.slice(0, 8) };
}

// ======================== PURE ALGEBRA REAL-TIME SOLVERS ========================

export interface QuadraticAnalysisResult {
  valid: boolean;
  discriminant: number;
  vertex: { x: number; y: number };
  axisOfSymmetry: number;
  yIntercept: number;
  roots: number[];
  complexRoots?: { re: number; imAbs: number };
  natureAr: string;
  natureEn: string;
  modelAnswerHtmlAr: string;
  modelAnswerHtmlEn: string;
}

export function solveQuadraticEquation(
  a: number,
  b: number,
  c: number,
  numeralMode: GeometryNumeralMode = 'arabic_indic'
): QuadraticAnalysisResult {
  if (!Number.isFinite(a) || Math.abs(a) < 1e-9) {
    const root = Math.abs(b) > 1e-9 ? [-c / b] : [];
    const f = (n: number) => formatAlgebraNumber(n, numeralMode, 3);
    return {
      valid: false,
      discriminant: 0,
      vertex: { x: 0, y: c || 0 },
      axisOfSymmetry: 0,
      yIntercept: c || 0,
      roots: root,
      natureAr: 'المعامل أ = ٠ (معادلة خطية)',
      natureEn: 'Coefficient a = 0 (Linear equation)',
      modelAnswerHtmlAr: `<p>المعادلة خطية: ${f(b)}س + (${f(c)}) = ٠${root.length ? ` ⇐ س = ${f(root[0])}` : ''}.</p>`,
      modelAnswerHtmlEn: `<p>Linear equation: ${b}x + (${c}) = 0${root.length ? ` → x = ${root[0].toFixed(3)}` : ''}.</p>`,
    };
  }
  const delta = b * b - 4 * a * c;
  const h = -b / (2 * a);
  const k = a * h * h + b * h + c;
  const f = (n: number) => formatAlgebraNumber(n, numeralMode, 3);
  const fEn = (n: number) => formatAlgebraNumber(n, 'western', 3);

  let roots: number[] = [];
  let complexRoots: { re: number; imAbs: number } | undefined;
  let natureAr = '';
  let natureEn = '';
  if (delta > 1e-9) {
    const sq = Math.sqrt(delta);
    const r1 = (-b - sq) / (2 * a);
    const r2 = (-b + sq) / (2 * a);
    roots = [r1, r2].sort((u, v) => u - v);
    natureAr = `جذران حقيقيان مختلفان: ${f(roots[0])} ، ${f(roots[1])}`;
    natureEn = `Two distinct real roots: ${fEn(roots[0])}, ${fEn(roots[1])}`;
  } else if (Math.abs(delta) <= 1e-9) {
    roots = [h];
    natureAr = `جذر حقيقي مكرر عند س = ${f(h)}`;
    natureEn = `Repeated real root at x = ${fEn(h)}`;
  } else {
    const imAbs = Math.sqrt(-delta) / Math.abs(2 * a);
    complexRoots = { re: Number(h.toFixed(3)), imAbs: Number(imAbs.toFixed(3)) };
    natureAr = `جذران مركبان مترافقان: ${f(h)} ± ${f(imAbs)}ت`;
    natureEn = `Two complex conjugate roots: ${fEn(h)} ± ${fEn(imAbs)}i`;
  }

  const extKindAr = a > 0 ? 'قيمة صغرى' : 'قيمة عظمى';
  const extKindEn = a > 0 ? 'Minimum' : 'Maximum';
  const sumRoots = -b / a;
  const prodRoots = c / a;

  const modelAnswerHtmlAr = `<p><strong>تحليل المعادلة والدالة التربيعية:</strong> د(س) = ${f(a)}س<sup>${f(2)}</sup> + (${f(b)})س + (${f(c)})</p><ul><li><strong>المميز (Δ = ب<sup>${f(2)}</sup> − ٤أجـ):</strong> ${f(delta)} ← ${natureAr}</li><li><strong>نقطة الرأس (${extKindAr}):</strong> (${f(h)} ، ${f(k)})، محور التماثل: س = ${f(h)}</li><li><strong>مجموع الجذرين:</strong> ${f(sumRoots)} ، <strong>حاصل ضربهما:</strong> ${f(prodRoots)}</li></ul>`;
  const modelAnswerHtmlEn = `<p><strong>Quadratic Analysis:</strong> f(x) = ${fEn(a)}x<sup>2</sup> + (${fEn(b)})x + (${fEn(c)})</p><ul><li><strong>Discriminant (Δ = b<sup>2</sup> - 4ac):</strong> ${fEn(delta)} → ${natureEn}</li><li><strong>Vertex (${extKindEn}):</strong> (${fEn(h)}, ${fEn(k)}), Axis: x = ${fEn(h)}</li><li><strong>Sum of roots:</strong> ${fEn(sumRoots)}, <strong>Product:</strong> ${fEn(prodRoots)}</li></ul>`;

  return {
    valid: true,
    discriminant: Number(delta.toFixed(4)),
    vertex: { x: Number(h.toFixed(3)), y: Number(k.toFixed(3)) },
    axisOfSymmetry: Number(h.toFixed(3)),
    yIntercept: c,
    roots: roots.map((r) => Number(r.toFixed(3))),
    complexRoots,
    natureAr,
    natureEn,
    modelAnswerHtmlAr,
    modelAnswerHtmlEn,
  };
}

export interface LinearSystemResult {
  status: 'unique' | 'parallel' | 'coincident';
  det: number;
  detX: number;
  detY: number;
  x: number | null;
  y: number | null;
  modelAnswerHtmlAr: string;
  modelAnswerHtmlEn: string;
}

export function solveLinearSystem2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  numeralMode: GeometryNumeralMode = 'arabic_indic'
): LinearSystemResult {
  const det = a1 * b2 - a2 * b1;
  const detX = c1 * b2 - c2 * b1;
  const detY = a1 * c2 - a2 * c1;
  const f = (v: number) => formatAlgebraNumber(v, numeralMode, 3);
  const fEn = (v: number) => formatAlgebraNumber(v, 'western', 3);

  if (Math.abs(det) > 1e-9) {
    const x = detX / det;
    const y = detY / det;
    return {
      status: 'unique',
      det: Number(det.toFixed(4)),
      detX: Number(detX.toFixed(4)),
      detY: Number(detY.toFixed(4)),
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      modelAnswerHtmlAr: `<p><strong>حل نظام المعادلتين بقاعدة كرامر:</strong></p><ul><li>Δ = ${f(det)}، Δس = ${f(detX)}، Δص = ${f(detY)}</li><li>س = Δس ÷ Δ = ${f(x)} ، ص = Δص ÷ Δ = ${f(y)}</li><li><strong>مجموعة الحل (نقطة التقاطع):</strong> { (${f(x)} ، ${f(y)}) }</li></ul>`,
      modelAnswerHtmlEn: `<p><strong>2×2 Linear System Solution (Cramer's Rule):</strong></p><ul><li>D = ${fEn(det)}, Dx = ${fEn(detX)}, Dy = ${fEn(detY)}</li><li>x = ${fEn(x)}, y = ${fEn(y)}</li><li><strong>Intersection Point:</strong> (${fEn(x)}, ${fEn(y)})</li></ul>`,
    };
  }
  const coincident = Math.abs(detX) < 1e-9 && Math.abs(detY) < 1e-9;
  return {
    status: coincident ? 'coincident' : 'parallel',
    det: 0,
    detX,
    detY,
    x: null,
    y: null,
    modelAnswerHtmlAr: coincident
      ? '<p>Δ = ٠ و Δس = Δص = ٠ ← المستقيمان متطابقان (عدد لا نهائي من الحلول).</p>'
      : '<p>Δ = ٠ ← المستقيمان متوازيان ولا توجد نقطة تقاطع (مجموعة الحل = ∅).</p>',
    modelAnswerHtmlEn: coincident
      ? '<p>D = 0 and Dx = Dy = 0 → Coincident lines (infinitely many solutions).</p>'
      : '<p>D = 0 → Parallel lines (no solution, empty set ∅).</p>',
  };
}

export interface ComplexAnalysisResult {
  re: number;
  im: number;
  modulus: number;
  angleDeg: number;
  angleRad: number;
  conjugate: { re: number; im: number };
  modulusSquared: number;
  inverse: { re: number; im: number } | null;
  powerN: { re: number; im: number; n: number };
  nthRoots: Array<{ re: number; im: number }>;
  polarStrAr: string;
  polarStrEn: string;
  eulerStrAr: string;
  eulerStrEn: string;
  modelAnswerHtmlAr: string;
  modelAnswerHtmlEn: string;
}

export function analyzeComplexNumber(
  re: number,
  im: number,
  nPower = 3,
  numeralMode: GeometryNumeralMode = 'arabic_indic'
): ComplexAnalysisResult {
  const n = Math.max(2, Math.min(8, Math.round(nPower || 3)));
  const r = Math.hypot(re, im);
  const rad = Math.atan2(im, re);
  const deg = (rad * 180) / Math.PI;
  const rSq = re * re + im * im;
  const inverse = rSq > 1e-9 ? { re: Number((re / rSq).toFixed(3)), im: Number((-im / rSq).toFixed(3)) } : null;

  const pR = Math.pow(r, n);
  const pAng = rad * n;
  const powerN = {
    re: Number((pR * Math.cos(pAng)).toFixed(3)),
    im: Number((pR * Math.sin(pAng)).toFixed(3)),
    n,
  };

  const rootR = Math.pow(r, 1 / n);
  const nthRoots = Array.from({ length: n }, (_, k) => {
    const theta = (rad + 2 * Math.PI * k) / n;
    return {
      re: Number((rootR * Math.cos(theta)).toFixed(3)),
      im: Number((rootR * Math.sin(theta)).toFixed(3)),
    };
  });

  const f = (v: number) => formatAlgebraNumber(v, numeralMode, 2);
  const fEn = (v: number) => formatAlgebraNumber(v, 'western', 2);
  const signAr = im >= 0 ? '+' : '−';
  const signEn = im >= 0 ? '+' : '-';

  const polarStrAr = `${f(r)} (جتا ${f(deg)}° + ت جا ${f(deg)}°)`;
  const polarStrEn = `${fEn(r)} (cos ${fEn(deg)}° + i sin ${fEn(deg)}°)`;
  const eulerStrAr = `${f(r)} هـ^(${f(rad)}ت)`;
  const eulerStrEn = `${fEn(r)} e^(${fEn(rad)}i)`;

  const modelAnswerHtmlAr = `<p><strong>تحليل العدد المركب:</strong> ع = ${f(re)} ${signAr} ${f(Math.abs(im))}ت</p><ul><li><strong>المقياس (ر = |ع|):</strong> ${f(r)}، <strong>السعة الأساسية (θ):</strong> ${f(deg)}° (${f(rad)} دائري)</li><li><strong>الصورة المثلثية:</strong> ${polarStrAr}</li><li><strong>الصورة الأسية (أويلر):</strong> ${eulerStrAr}</li><li><strong>المرافق (ع̄):</strong> ${f(re)} ${im >= 0 ? '−' : '+'} ${f(Math.abs(im))}ت، و <strong>ع × ع̄ =</strong> ${f(rSq)}</li><li><strong>ديموافر ع<sup>${f(n)}</sup>:</strong> ${f(powerN.re)} ${powerN.im >= 0 ? '+' : '−'} ${f(Math.abs(powerN.im))}ت</li></ul>`;
  const modelAnswerHtmlEn = `<p><strong>Complex Number Analysis:</strong> z = ${fEn(re)} ${signEn} ${fEn(Math.abs(im))}i</p><ul><li><strong>Modulus |z|:</strong> ${fEn(r)}, <strong>Argument θ:</strong> ${fEn(deg)}° (${fEn(rad)} rad)</li><li><strong>Polar Form:</strong> ${polarStrEn}</li><li><strong>Euler Form:</strong> ${eulerStrEn}</li><li><strong>Conjugate z̄:</strong> ${fEn(re)} ${im >= 0 ? '-' : '+'} ${fEn(Math.abs(im))}i, and <strong>z · z̄ =</strong> ${fEn(rSq)}</li><li><strong>De Moivre z<sup>${n}</sup>:</strong> ${fEn(powerN.re)} ${powerN.im >= 0 ? '+' : '-'} ${fEn(Math.abs(powerN.im))}i</li></ul>`;

  return {
    re,
    im,
    modulus: Number(r.toFixed(3)),
    angleDeg: Number(deg.toFixed(2)),
    angleRad: Number(rad.toFixed(4)),
    conjugate: { re, im: -im },
    modulusSquared: Number(rSq.toFixed(3)),
    inverse,
    powerN,
    nthRoots,
    polarStrAr,
    polarStrEn,
    eulerStrAr,
    eulerStrEn,
    modelAnswerHtmlAr,
    modelAnswerHtmlEn,
  };
}

export interface MatrixAnalysisResult {
  valid: boolean;
  detA: number;
  traceA: number;
  transposeA: string[][];
  inverseA: string[][] | null;
  resultRows: string[][];
  modelAnswerHtmlAr: string;
  modelAnswerHtmlEn: string;
}

export function analyzeMatrixOperation(
  rowsA: number[][],
  rowsB: number[][],
  op: 'det' | 'inverse' | 'transpose' | 'add' | 'sub' | 'mul' | 'scalar',
  numeralMode: GeometryNumeralMode = 'arabic_indic',
  scalarK = 2
): MatrixAnalysisResult {
  const n = rowsA.length === 3 ? 3 : 2;
  const get = (m: number[][], r: number, c: number) => (Number.isFinite(m[r]?.[c]) ? m[r][c] : 0);
  const f = (v: number) => formatAlgebraNumber(v, numeralMode, 2);
  const fEn = (v: number) => formatAlgebraNumber(v, 'western', 2);

  let detA = 0;
  if (n === 2) {
    detA = get(rowsA, 0, 0) * get(rowsA, 1, 1) - get(rowsA, 0, 1) * get(rowsA, 1, 0);
  } else {
    const a = get(rowsA, 0, 0), b = get(rowsA, 0, 1), c = get(rowsA, 0, 2);
    const d = get(rowsA, 1, 0), e = get(rowsA, 1, 1), g = get(rowsA, 1, 2);
    const h = get(rowsA, 2, 0), i = get(rowsA, 2, 1), j = get(rowsA, 2, 2);
    detA = a * (e * j - g * i) - b * (d * j - g * h) + c * (d * i - e * h);
  }

  let traceA = 0;
  for (let k = 0; k < n; k++) traceA += get(rowsA, k, k);

  const transposeNum: number[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => get(rowsA, c, r))
  );

  let inverseNum: number[][] | null = null;
  if (Math.abs(detA) > 1e-9) {
    if (n === 2) {
      inverseNum = [
        [get(rowsA, 1, 1) / detA, -get(rowsA, 0, 1) / detA],
        [-get(rowsA, 1, 0) / detA, get(rowsA, 0, 0) / detA],
      ];
    } else {
      const cofactor = (r: number, c: number) => {
        const sub: number[] = [];
        for (let rr = 0; rr < 3; rr++) {
          if (rr === r) continue;
          for (let cc = 0; cc < 3; cc++) {
            if (cc === c) continue;
            sub.push(get(rowsA, rr, cc));
          }
        }
        const minor = sub[0] * sub[3] - sub[1] * sub[2];
        return ((r + c) % 2 === 0 ? 1 : -1) * minor;
      };
      inverseNum = Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 3 }, (_, c) => cofactor(c, r) / detA)
      );
    }
  }

  let resNum: number[][] = rowsA;
  if (op === 'transpose') resNum = transposeNum;
  else if (op === 'inverse' && inverseNum) resNum = inverseNum;
  else if (op === 'scalar') {
    const k = Number.isFinite(scalarK) ? scalarK : 2;
    resNum = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => get(rowsA, r, c) * k)
    );
  } else if (op === 'add') {
    resNum = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => get(rowsA, r, c) + get(rowsB, r, c))
    );
  } else if (op === 'sub') {
    resNum = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => get(rowsA, r, c) - get(rowsB, r, c))
    );
  } else if (op === 'mul') {
    resNum = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => {
        let sum = 0;
        for (let k = 0; k < n; k++) sum += get(rowsA, r, k) * get(rowsB, k, c);
        return sum;
      })
    );
  }

  const fmtGrid = (grid: number[][], m: GeometryNumeralMode) =>
    grid.map((row) => row.map((v) => formatAlgebraNumber(v, m, 2)));

  const transposeA = fmtGrid(transposeNum, numeralMode);
  const inverseA = inverseNum ? fmtGrid(inverseNum, numeralMode) : null;
  const resultRows = fmtGrid(resNum, numeralMode);

  const resPreviewAr = resultRows.map((rw) => `[ ${rw.join(' ، ')} ]`).join(' ، ');
  const resPreviewEn = fmtGrid(resNum, 'western').map((rw) => `[${rw.join(', ')}]`).join(', ');

  const modelAnswerHtmlAr = `<p><strong>تحليل المصفوفة (${f(n)}×${f(n)}):</strong></p><ul><li><strong>المحدد |أ|:</strong> ${f(detA)}${Math.abs(detA) < 1e-9 ? ' (مصفوفة منفردة ليس لها معكوس)' : ' (لها معكوس ضربي أ⁻¹)'}</li><li><strong>أثر المصفوفة (مجموع القطر الرئيسي):</strong> ${f(traceA)}</li><li><strong>ناتج العملية:</strong> [ ${resPreviewAr} ]</li></ul>`;
  const modelAnswerHtmlEn = `<p><strong>Matrix Analysis (${n}×${n}):</strong></p><ul><li><strong>Determinant det(A):</strong> ${fEn(detA)}${Math.abs(detA) < 1e-9 ? ' (Singular — no inverse)' : ' (Invertible — A⁻¹ exists)'}</li><li><strong>Trace tr(A):</strong> ${fEn(traceA)}</li><li><strong>Operation Result:</strong> [${resPreviewEn}]</li></ul>`;

  return {
    valid: true,
    detA: Number(detA.toFixed(4)),
    traceA: Number(traceA.toFixed(4)),
    transposeA,
    inverseA,
    resultRows,
    modelAnswerHtmlAr,
    modelAnswerHtmlEn,
  };
}

export interface SequenceAnalysisResult {
  kind: 'arithmetic' | 'geometric';
  nthTerm: number;
  sumN: number;
  infiniteSum: number | null;
  terms: number[];
  modelAnswerHtmlAr: string;
  modelAnswerHtmlEn: string;
}

export function solveSequenceProgression(
  kind: 'arithmetic' | 'geometric',
  a1: number,
  stepVal: number,
  nTerm: number,
  numeralMode: GeometryNumeralMode = 'arabic_indic'
): SequenceAnalysisResult {
  const n = Math.max(1, Math.min(30, Math.round(nTerm || 5)));
  const terms: number[] = [];
  const count = Math.min(n, 7);
  for (let i = 0; i < count; i++) {
    terms.push(kind === 'arithmetic' ? a1 + i * stepVal : a1 * Math.pow(stepVal, i));
  }
  const nthTerm =
    kind === 'arithmetic' ? a1 + (n - 1) * stepVal : a1 * Math.pow(stepVal, n - 1);
  const sumN =
    kind === 'arithmetic'
      ? (n / 2) * (2 * a1 + (n - 1) * stepVal)
      : Math.abs(stepVal - 1) < 1e-9
      ? a1 * n
      : (a1 * (Math.pow(stepVal, n) - 1)) / (stepVal - 1);

  const infiniteSum =
    kind === 'geometric' && Math.abs(stepVal) < 1 - 1e-6
      ? Number((a1 / (1 - stepVal)).toFixed(4))
      : null;

  const f = (v: number) => formatAlgebraNumber(v, numeralMode, 3);
  const fEn = (v: number) => formatAlgebraNumber(v, 'western', 3);

  const infItemAr =
    kind === 'geometric'
      ? infiniteSum !== null
        ? `<li><strong>المجموع اللانهائي (|ر| &lt; ١، متقاربة):</strong> جـ<sub>∞</sub> = أ ÷ (١ − ر) = ${f(infiniteSum)}</li>`
        : `<li><strong>التقارب اللانهائي:</strong> متباعدة لأن |ر| ≥ ١</li>`
      : '';
  const infItemEn =
    kind === 'geometric'
      ? infiniteSum !== null
        ? `<li><strong>Infinite Sum (|r| &lt; 1, Convergent):</strong> S<sub>∞</sub> = a<sub>1</sub> / (1 - r) = ${fEn(infiniteSum)}</li>`
        : `<li><strong>Infinite Series:</strong> Divergent since |r| ≥ 1</li>`
      : '';

  const modelAnswerHtmlAr =
    kind === 'arithmetic'
      ? `<p><strong>المتتابعة والمتسلسلة الحسابية:</strong> أ = ${f(a1)} ، الأساس د = ${f(stepVal)}</p><ul><li><strong>الحد العام:</strong> ح<sub>ن</sub> = أ + (ن − ١)د ⇐ ح<sub>${f(n)}</sub> = ${f(nthTerm)}</li><li><strong>مجموع أول ${f(n)} حدود:</strong> جـ<sub>${f(n)}</sub> = ∑ ح<sub>ك</sub> = ${f(sumN)}</li><li><strong>الحدود الأولى:</strong> ( ${terms.map((t) => f(t)).join(' ، ')} ، ... )</li></ul>`
      : `<p><strong>المتتابعة والمتسلسلة الهندسية:</strong> أ = ${f(a1)} ، الأساس ر = ${f(stepVal)}</p><ul><li><strong>الحد العام:</strong> ح<sub>ن</sub> = أ × ر<sup>ن − ١</sup> ⇐ ح<sub>${f(n)}</sub> = ${f(nthTerm)}</li><li><strong>مجموع أول ${f(n)} حدود:</strong> جـ<sub>${f(n)}</sub> = ${f(sumN)}</li>${infItemAr}<li><strong>الحدود الأولى:</strong> ( ${terms.map((t) => f(t)).join(' ، ')} ، ... )</li></ul>`;

  const modelAnswerHtmlEn =
    kind === 'arithmetic'
      ? `<p><strong>Arithmetic Sequence &amp; Series:</strong> a<sub>1</sub> = ${fEn(a1)}, common difference d = ${fEn(stepVal)}</p><ul><li><strong>n-th Term:</strong> a<sub>${n}</sub> = ${fEn(nthTerm)}</li><li><strong>Partial Sum S<sub>${n}</sub>:</strong> ${fEn(sumN)}</li><li><strong>First terms:</strong> (${terms.map((t) => fEn(t)).join(', ')}, ...)</li></ul>`
      : `<p><strong>Geometric Sequence &amp; Series:</strong> a<sub>1</sub> = ${fEn(a1)}, common ratio r = ${fEn(stepVal)}</p><ul><li><strong>n-th Term:</strong> a<sub>${n}</sub> = ${fEn(nthTerm)}</li><li><strong>Partial Sum S<sub>${n}</sub>:</strong> ${fEn(sumN)}</li>${infItemEn}<li><strong>First terms:</strong> (${terms.map((t) => fEn(t)).join(', ')}, ...)</li></ul>`;

  return {
    kind,
    nthTerm: Number(nthTerm.toFixed(4)),
    sumN: Number(sumN.toFixed(4)),
    infiniteSum,
    terms: terms.map((t) => Number(t.toFixed(3))),
    modelAnswerHtmlAr,
    modelAnswerHtmlEn,
  };
}

export interface LogExpBinomialResult {
  nPower: number;
  base: number;
  expValue: number;
  logResult: number;
  naturalLogVal: number;
  naturalExpVal: number;
  binomialCoeffs: number[];
  expansionAr: string;
  expansionEn: string;
  modelAnswerHtmlAr: string;
  modelAnswerHtmlEn: string;
}

export function solveLogExpAndBinomial(
  base: number,
  exponentOrArg: number,
  nPower: number,
  numeralMode: GeometryNumeralMode = 'arabic_indic'
): LogExpBinomialResult {
  const safeBase = Math.max(1.1, Math.min(50, Number.isFinite(base) ? base : 2));
  const safeVal = Math.max(0.01, Math.min(10000, Number.isFinite(exponentOrArg) ? exponentOrArg : 8));
  const n = Math.max(1, Math.min(8, Math.round(nPower || 4)));
  const expValue = Number(Math.pow(safeBase, Math.min(12, safeVal)).toFixed(4));
  const logResult = Number((Math.log(safeVal) / Math.log(safeBase)).toFixed(4));
  const naturalLogVal = Number(Math.log(safeVal).toFixed(4));
  const naturalExpVal = Number(Math.exp(Math.min(8, safeVal)).toFixed(4));

  const nCr = (nn: number, rr: number): number => {
    let num = 1;
    let den = 1;
    for (let i = 1; i <= rr; i++) {
      num *= nn - i + 1;
      den *= i;
    }
    return Math.round(num / den);
  };
  const binomialCoeffs = Array.from({ length: n + 1 }, (_, k) => nCr(n, k));
  const f = (v: number) => formatAlgebraNumber(v, numeralMode, 3);
  const fEn = (v: number) => formatAlgebraNumber(v, 'western', 3);

  const termsAr = binomialCoeffs.map((coef, k) => {
    const pA = n - k;
    const pB = k;
    const cStr = coef > 1 || (pA === 0 && pB === 0) ? f(coef) : '';
    const aStr = pA === 0 ? '' : pA === 1 ? 'س' : `س<sup>${f(pA)}</sup>`;
    const bStr = pB === 0 ? '' : pB === 1 ? 'أ' : `أ<sup>${f(pB)}</sup>`;
    return `${cStr}${aStr}${bStr}`;
  });
  const termsEn = binomialCoeffs.map((coef, k) => {
    const pA = n - k;
    const pB = k;
    const cStr = coef > 1 || (pA === 0 && pB === 0) ? fEn(coef) : '';
    const aStr = pA === 0 ? '' : pA === 1 ? 'x' : `x<sup>${pA}</sup>`;
    const bStr = pB === 0 ? '' : pB === 1 ? 'a' : `a<sup>${pB}</sup>`;
    return `${cStr}${aStr}${bStr}`;
  });

  const expansionAr = `(س + أ)<sup>${f(n)}</sup> = ${termsAr.join(' + ')}`;
  const expansionEn = `(x + a)<sup>${n}</sup> = ${termsEn.join(' + ')}`;

  const modelAnswerHtmlAr = `<p><strong>اللوغاريتمات (الطبيعي والأساسي) وذات الحدين:</strong></p><ul><li><strong>اللوغاريتم للأساس ${f(safeBase)}:</strong> لو<sub>${f(safeBase)}</sub>(${f(safeVal)}) = ${f(logResult)} لأن ${f(safeBase)}<sup>${f(logResult)}</sup> ≈ ${f(safeVal)}</li><li><strong>اللوغاريتم الطبيعي (اللين):</strong> لط(${f(safeVal)}) = ${f(naturalLogVal)}، والدالة الأسية الطبيعية هـ<sup>${f(Math.min(8, safeVal))}</sup> ≈ ${f(naturalExpVal)}</li><li><strong>مفكوك ذات الحدين:</strong> ${expansionAr}</li><li><strong>معاملات باسكال (ن = ${f(n)}):</strong> [ ${binomialCoeffs.map((c) => f(c)).join(' ، ')} ]</li></ul>`;
  const modelAnswerHtmlEn = `<p><strong>Logarithms (Natural ln &amp; Base-b) &amp; Binomial Theorem:</strong></p><ul><li><strong>Base-${fEn(safeBase)} Logarithm:</strong> log<sub>${fEn(safeBase)}</sub>(${fEn(safeVal)}) = ${fEn(logResult)} since ${fEn(safeBase)}<sup>${fEn(logResult)}</sup> ≈ ${fEn(safeVal)}</li><li><strong>Natural Log &amp; Exponential:</strong> ln(${fEn(safeVal)}) = ${fEn(naturalLogVal)}, e<sup>${fEn(Math.min(8, safeVal))}</sup> ≈ ${fEn(naturalExpVal)}</li><li><strong>Binomial Expansion:</strong> ${expansionEn}</li><li><strong>Pascal Row (n = ${n}):</strong> [${binomialCoeffs.join(', ')}]</li></ul>`;

  return {
    nPower: n,
    base: safeBase,
    expValue,
    logResult,
    naturalLogVal,
    naturalExpVal,
    binomialCoeffs,
    expansionAr,
    expansionEn,
    modelAnswerHtmlAr,
    modelAnswerHtmlEn,
  };
}

// ======================== 48 PURE ALGEBRA CURRICULUM PRESETS (PRIMARY TO UNIVERSITY) ========================

export interface AlgebraPreset {
  key: string;
  domain: AlgebraDomain;
  gradeBand: 'primary' | 'preparatory' | 'secondary' | 'university';
  titleAr: string;
  titleEn: string;
  categoryAr: string;
  categoryEn: string;
  suggestedQuestionAr: string;
  suggestedQuestionEn: string;
  suggestedAnswerAr: string;
  suggestedAnswerEn: string;
  scene: AlgebraScene;
}

function baseCartesian(
  partial: Partial<AlgebraScene> & { domain: AlgebraDomain }
): AlgebraScene {
  return {
    width: 540,
    height: 340,
    mode: 'cartesian',
    numeralMode: 'arabic_indic',
    axisLang: 'ar',
    xMin: -6,
    xMax: 6,
    yMin: -4,
    yMax: 4,
    stepX: 1,
    stepY: 1,
    showGrid: true,
    showAxes: true,
    showAxisNumbers: true,
    xAxisLabel: 'س',
    yAxisLabel: 'ص',
    functions: [],
    points: [],
    segments: [],
    intervals: [],
    inequalities: [],
    annotations: [],
    ...partial,
  };
}

function baseNumberLine(
  partial: Partial<AlgebraScene> & { domain: AlgebraDomain }
): AlgebraScene {
  return {
    width: 540,
    height: 220,
    mode: 'number_line',
    numeralMode: 'arabic_indic',
    axisLang: 'ar',
    xMin: -6,
    xMax: 6,
    yMin: -2,
    yMax: 2,
    stepX: 1,
    stepY: 1,
    showGrid: false,
    showAxes: true,
    showAxisNumbers: true,
    functions: [],
    points: [],
    segments: [],
    intervals: [],
    numberLineJumps: [],
    annotations: [],
    ...partial,
  };
}

function baseArgand(
  partial: Partial<AlgebraScene> & { complexNumbers: AlgebraComplexNumber[] }
): AlgebraScene {
  return {
    width: 540,
    height: 350,
    domain: 'complex_numbers_argand',
    mode: 'argand_plane',
    numeralMode: 'arabic_indic',
    axisLang: 'ar',
    xMin: -5,
    xMax: 5,
    yMin: -4,
    yMax: 4,
    stepX: 1,
    stepY: 1,
    showGrid: true,
    showAxes: true,
    showAxisNumbers: true,
    xAxisLabel: 'ح (الحقيقي)',
    yAxisLabel: 'ت (التخيلي)',
    functions: [],
    points: [],
    segments: [],
    intervals: [],
    annotations: [],
    ...partial,
  };
}

export const ALGEBRA_PRESETS: AlgebraPreset[] = [
  // ================= 1. PRIMARY & FOUNDATIONS (7 presets) =================
  {
    key: 'primary_number_line_addition',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'الجمع بالقفز على خط الأعداد (٣ + ٤ = ٧)',
    titleEn: 'Addition Jumps on Number Line (3 + 4 = 7)',
    categoryAr: 'أساسيات الجبر (الابتدائي)',
    categoryEn: 'Primary Foundations',
    suggestedQuestionAr: 'اكتب جملة الجمع الممثّلة بالقفزات على خط الأعداد المقابل وأوجد الناتج.',
    suggestedQuestionEn: 'Write the addition sentence represented by the jumps on the number line.',
    suggestedAnswerAr: '<p>البدء من ٣ والقفز ٤ خطوات لليمين: ٣ + ٤ = ٧.</p>',
    suggestedAnswerEn: '<p>Starting at 3 and jumping 4 steps right: 3 + 4 = 7.</p>',
    scene: baseNumberLine({
      presetKey: 'primary_number_line_addition',
      domain: 'foundations_arithmetic',
      xMin: 0,
      xMax: 10,
      stepX: 1,
      intervals: [{ id: 'p_pt', from: 3, to: 7, fromInclusive: true, toInclusive: true, color: '#1d4ed8' }],
      numberLineJumps: [
        { id: 'j1', from: 0, to: 3, label: '+ ٣', color: '#059669', arcDirection: 'up' },
        { id: 'j2', from: 3, to: 7, label: '+ ٤', color: '#1d4ed8', arcDirection: 'up' },
      ],
    }),
  },
  {
    key: 'primary_number_line_subtraction',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'الطرح بالارتداد على خط الأعداد (٨ − ٥ = ٣)',
    titleEn: 'Subtraction Backward Hop (8 - 5 = 3)',
    categoryAr: 'أساسيات الجبر (الابتدائي)',
    categoryEn: 'Primary Foundations',
    suggestedQuestionAr: 'من خط الأعداد المقابل، استنتج عملية الطرح واكتب الناتج الصحيح.',
    suggestedQuestionEn: 'From the backward hop shown on the number line, write the subtraction equation.',
    suggestedAnswerAr: '<p>البدء من ٨ والرجوع ٥ وحدات لليسار: ٨ − ٥ = ٣.</p>',
    suggestedAnswerEn: '<p>Starting at 8 and moving 5 units left: 8 - 5 = 3.</p>',
    scene: baseNumberLine({
      presetKey: 'primary_number_line_subtraction',
      domain: 'foundations_arithmetic',
      xMin: 0,
      xMax: 10,
      stepX: 1,
      intervals: [{ id: 's_pt', from: 3, to: 8, fromInclusive: true, toInclusive: false, color: '#dc2626' }],
      numberLineJumps: [
        { id: 'j1', from: 8, to: 3, label: '− ٥', color: '#dc2626', arcDirection: 'up' },
      ],
    }),
  },
  {
    key: 'primary_repeated_addition_mult',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'الضرب بالقفز المتكرر (٣ × ٢ = ٦)',
    titleEn: 'Multiplication via Repeated Hops (3 × 2 = 6)',
    categoryAr: 'أساسيات الجبر (الابتدائي)',
    categoryEn: 'Primary Foundations',
    suggestedQuestionAr: 'عبّر عن القفزات المتساوية على خط الأعداد بجملة ضرب، ثم أوجد الناتج.',
    suggestedQuestionEn: 'Express the equal jumps on the number line as a multiplication sentence.',
    suggestedAnswerAr: '<p>٣ قفزات متساوية طول كل منها ٢ ⇐ ٣ × ٢ = ٦.</p>',
    suggestedAnswerEn: '<p>3 equal jumps of length 2 → 3 × 2 = 6.</p>',
    scene: baseNumberLine({
      presetKey: 'primary_repeated_addition_mult',
      domain: 'foundations_arithmetic',
      xMin: 0,
      xMax: 8,
      stepX: 1,
      numberLineJumps: [
        { id: 'm1', from: 0, to: 2, label: '+ ٢', color: '#7c3aed', arcDirection: 'up' },
        { id: 'm2', from: 2, to: 4, label: '+ ٢', color: '#7c3aed', arcDirection: 'up' },
        { id: 'm3', from: 4, to: 6, label: '+ ٢', color: '#7c3aed', arcDirection: 'up' },
      ],
    }),
  },
  {
    key: 'primary_fractions_number_line',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'تمثيل الكسور والأعداد العشرية على خط الأعداد',
    titleEn: 'Fractions & Decimals on Number Line',
    categoryAr: 'أساسيات الجبر (الابتدائي)',
    categoryEn: 'Primary Foundations',
    suggestedQuestionAr: 'حدد الكسر العشري والاعتيادي الممثّل عند النقطتين على خط الأعداد من ٠ إلى ١.',
    suggestedQuestionEn: 'Identify the fractions and decimals marked between 0 and 1 on the number line.',
    suggestedAnswerAr: '<p>النقطة الأولى تمثل ٠٫٢٥ (١/٤) والنقطة الثانية تمثل ٠٫٧٥ (٣/٤).</p>',
    suggestedAnswerEn: '<p>Marked points represent 0.25 (1/4) and 0.75 (3/4).</p>',
    scene: baseNumberLine({
      presetKey: 'primary_fractions_number_line',
      domain: 'foundations_arithmetic',
      xMin: 0,
      xMax: 1,
      stepX: 0.25,
      intervals: [
        { id: 'f_iv', from: 0.25, to: 0.75, fromInclusive: true, toInclusive: true, color: '#059669', label: '٠٫٢٥ إلى ٠٫٧٥' },
      ],
    }),
  },
  {
    key: 'primary_balance_one_step',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'ميزان المعادلة البسيطة (س + ٣ = ٧)',
    titleEn: 'One-Step Equation Balance (x + 3 = 7)',
    categoryAr: 'أساسيات الجبر (الابتدائي)',
    categoryEn: 'Primary Foundations',
    suggestedQuestionAr: 'استخدم نموذج الميزان الجبري المتوازن المقابل لإيجاد قيمة المجهول س.',
    suggestedQuestionEn: 'Use the balanced algebraic scale shown to find the value of unknown x.',
    suggestedAnswerAr: '<p>بحذف ٣ وحدات من الكفتين: س = ٧ − ٣ = ٤.</p>',
    suggestedAnswerEn: '<p>Subtracting 3 unit weights from both pans: x = 7 - 3 = 4.</p>',
    scene: {
      presetKey: 'primary_balance_one_step',
      domain: 'foundations_arithmetic',
      mode: 'balance_scale',
      width: 540,
      height: 310,
      numeralMode: 'arabic_indic',
      axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      balanceScale: {
        unknownSymbol: 'س',
        leftXCount: 1,
        leftConst: 3,
        rightXCount: 0,
        rightConst: 7,
        leftLabel: 'س + ٣',
        rightLabel: '٧',
        tilt: 'balanced',
        accentColor: '#1d4ed8',
      },
    },
  },
  {
    key: 'prep_balance_two_step',
    domain: 'foundations_arithmetic',
    gradeBand: 'preparatory',
    titleAr: 'ميزان المعادلة ذات الخطوتين (٢س + ٣ = ١١)',
    titleEn: 'Two-Step Equation Balance (2x + 3 = 11)',
    categoryAr: 'أساسيات الجبر (الإعدادي)',
    categoryEn: 'Foundations & Balance',
    suggestedQuestionAr: 'من ميزان المعادلات المقابل، اكتب المعادلة الجبرية وحلها لإيجاد قيمة س.',
    suggestedQuestionEn: 'Write the equation modeled by the balance scale and solve for x.',
    suggestedAnswerAr: '<p>٢س + ٣ = ١١ ⇐ ٢س = ٨ ⇐ س = ٤.</p>',
    suggestedAnswerEn: '<p>2x + 3 = 11 → 2x = 8 → x = 4.</p>',
    scene: {
      presetKey: 'prep_balance_two_step',
      domain: 'foundations_arithmetic',
      mode: 'balance_scale',
      width: 540,
      height: 310,
      numeralMode: 'arabic_indic',
      axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      balanceScale: {
        unknownSymbol: 'س',
        leftXCount: 2,
        leftConst: 3,
        rightXCount: 0,
        rightConst: 11,
        leftLabel: '٢س + ٣',
        rightLabel: '١١',
        tilt: 'balanced',
        accentColor: '#059669',
      },
    },
  },
  {
    key: 'primary_function_machine_table',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'آلة الدالة وجدول المدخلات والمخرجات',
    titleEn: 'Function Machine & Input-Output Table',
    categoryAr: 'أساسيات الجبر (الابتدائي)',
    categoryEn: 'Primary Foundations',
    suggestedQuestionAr: 'ادرس جدول الدالة المقابل لقاعدة ص = ٢س + ١، وأكمل المخرجات الناقصة.',
    suggestedQuestionEn: 'Study the function table for rule y = 2x + 1 and determine the output pattern.',
    suggestedAnswerAr: '<p>عند س = ٤ تكون ص = ٢(٤) + ١ = ٩، وعند س = ٥ تكون ص = ١١.</p>',
    suggestedAnswerEn: '<p>At x = 4, y = 9; at x = 5, y = 11.</p>',
    scene: {
      presetKey: 'primary_function_machine_table',
      domain: 'foundations_arithmetic',
      mode: 'function_table',
      width: 540,
      height: 300,
      numeralMode: 'arabic_indic',
      axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      functionTable: {
        title: 'جدول الدالة الخطية (المدخلات والمخرجات)',
        ruleLabel: 'القاعدة: ص = ٢س + ١',
        inputHeader: 'المدخل (س)',
        outputHeader: 'المخرج (ص)',
        rows: [
          { input: '١', output: '٣' },
          { input: '٢', output: '٥' },
          { input: '٣', output: '٧' },
          { input: '٤', output: '؟' },
        ],
        accentColor: '#1d4ed8',
      },
    },
  },

  // ================= 2. LINEAR EQUATIONS & SYSTEMS (7 presets) =================
  {
    key: 'linear_slope_intercept',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'الدالة الخطية والميل والجزآن المقطوعان',
    titleEn: 'Linear Function: Slope & Intercepts',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'من الرسم البياني المقابل، أوجد ميل المستقيم ونقطتي تقاطعه مع المحورين واكتب معادلته.',
    suggestedQuestionEn: 'From the linear graph shown, find the slope, axis intercepts, and equation.',
    suggestedAnswerAr: '<p>الميل م = −١، الجزء المقطوع من الصادات = ٢، المعادلة ص = −س + ٢.</p>',
    suggestedAnswerEn: '<p>Slope m = -1, y-intercept = 2, equation y = -x + 2.</p>',
    scene: baseCartesian({
      presetKey: 'linear_slope_intercept',
      domain: 'linear_equations_systems',
      xMin: -4, xMax: 6, yMin: -4, yMax: 5,
      functions: [{ id: 'f1', expression: '-x + 2', label: 'ص = −س + ٢', color: '#1d4ed8', style: 'solid' }],
      points: [
        { id: 'p1', x: 0, y: 2, label: 'ب', kind: 'solid', color: '#dc2626', showCoords: true },
        { id: 'p2', x: 2, y: 0, label: 'أ', kind: 'root', color: '#059669', showCoords: true },
      ],
    }),
  },
  {
    key: 'linear_system_intersection',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'حل نظام معادلتين خطيتين بيانياً (التقاطع)',
    titleEn: 'Graphical Solution of 2×2 Linear System',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'أوجد مجموعة حل النظام الممثّل بيانياً: ص = س + ١ ، ص = −س + ٥.',
    suggestedQuestionEn: 'Find the solution set of the graphed linear system y = x + 1 and y = -x + 5.',
    suggestedAnswerAr: '<p>يتقاطع المستقيمان عند النقطة (٢ ، ٣)، إذن مجموعة الحل = { (٢ ، ٣) }.</p>',
    suggestedAnswerEn: '<p>The two lines intersect at (2, 3), so the solution is {(2, 3)}.</p>',
    scene: baseCartesian({
      presetKey: 'linear_system_intersection',
      domain: 'linear_equations_systems',
      xMin: -2, xMax: 6, yMin: -2, yMax: 6,
      functions: [
        { id: 'l1', expression: 'x + 1', label: 'ص = س + ١', color: '#1d4ed8', style: 'solid' },
        { id: 'l2', expression: '-x + 5', label: 'ص = −س + ٥', color: '#dc2626', style: 'solid' },
      ],
      points: [{ id: 'inter', x: 2, y: 3, label: 'نقطة التقاطع', kind: 'solid', color: '#059669', showCoords: true }],
    }),
  },
  {
    key: 'linear_parallel_lines',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'المستقيمان المتوازيان (نظام بدون حل ∅)',
    titleEn: 'Parallel Lines (Inconsistent System ∅)',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'بين بالرسم سبب كون مجموعة حل النظام ص = ٢س + ٢ و ص = ٢س − ٢ هي المجموعة الخالية ∅.',
    suggestedQuestionEn: 'Explain from the graph why the system y = 2x + 2 and y = 2x - 2 has no solution.',
    suggestedAnswerAr: '<p>للمستقيمين نفس الميل م = ٢ ويختلفان في المقطع الصادي، لذا هما متوازيان ولا يتقاطعان (م.ح = ∅).</p>',
    suggestedAnswerEn: '<p>Both lines share slope m = 2 with different y-intercepts, so they are parallel (no solution).</p>',
    scene: baseCartesian({
      presetKey: 'linear_parallel_lines',
      domain: 'linear_equations_systems',
      xMin: -4, xMax: 4, yMin: -5, yMax: 5,
      functions: [
        { id: 'p1', expression: '2*x + 2', label: 'ص = ٢س + ٢', color: '#1d4ed8', style: 'solid' },
        { id: 'p2', expression: '2*x - 2', label: 'ص = ٢س − ٢', color: '#059669', style: 'dashed' },
      ],
    }),
  },
  {
    key: 'linear_perpendicular_lines',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'المستقيمان المتعامدان (م₁ × م₂ = −١)',
    titleEn: 'Perpendicular Lines (m₁ · m₂ = -1)',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'أثبت أن المستقيمين ص = ٢س و ص = −٠٫٥س متعامدان وحدد نقطة تقاطعهما.',
    suggestedQuestionEn: 'Verify that lines y = 2x and y = -0.5x are perpendicular and find their intersection.',
    suggestedAnswerAr: '<p>م₁ = ٢، م₂ = −١/٢ ⇐ م₁ × م₂ = −١ (متعامدان) ويتقاطعان في نقطة الأصل (٠ ، ٠).</p>',
    suggestedAnswerEn: '<p>m₁ · m₂ = 2 × (-0.5) = -1, perpendicular at origin (0, 0).</p>',
    scene: baseCartesian({
      presetKey: 'linear_perpendicular_lines',
      domain: 'linear_equations_systems',
      xMin: -4, xMax: 4, yMin: -4, yMax: 4,
      functions: [
        { id: 'l1', expression: '2*x', label: 'ص = ٢س', color: '#1d4ed8', style: 'solid' },
        { id: 'l2', expression: '-0.5*x', label: 'ص = −٠٫٥س', color: '#7c3aed', style: 'solid' },
      ],
      points: [{ id: 'o', x: 0, y: 0, label: 'و', kind: 'origin', color: '#0f172a', showCoords: true }],
    }),
  },
  {
    key: 'linear_direct_proportion',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'التناسب الطردي (ص = م س)',
    titleEn: 'Direct Variation (y = kx)',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'من الرسم البياني للتغير الطردي، أوجد ثابت التناسب م وقيمة ص عندما س = ٣.',
    suggestedQuestionEn: 'From the direct variation graph, find the constant k and y when x = 3.',
    suggestedAnswerAr: '<p>المستقيم يمر بنقطة الأصل و(٢ ، ٣)، إذن م = ١٫٥، وعند س = ٣ فإن ص = ٤٫٥.</p>',
    suggestedAnswerEn: '<p>Passes through (0, 0) and (2, 3), so k = 1.5 and at x = 3, y = 4.5.</p>',
    scene: baseCartesian({
      presetKey: 'linear_direct_proportion',
      domain: 'linear_equations_systems',
      xMin: -2, xMax: 5, yMin: -2, yMax: 6,
      functions: [{ id: 'f1', expression: '1.5*x', label: 'ص = ١٫٥س', color: '#059669', style: 'solid' }],
      points: [{ id: 'p', x: 2, y: 3, label: 'أ', kind: 'solid', color: '#dc2626', showCoords: true }],
    }),
  },
  {
    key: 'linear_horizontal_vertical',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'المستقيم الأفقي والرأسي (ص = ٣ ، س = −٢)',
    titleEn: 'Horizontal & Vertical Lines (y = 3, x = -2)',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'اكتب معادلة كل من المستقيم الأفقي والرأسي المرسومين وحدد نقطة تقاطعهما.',
    suggestedQuestionEn: 'Write the equations of the horizontal and vertical lines and their intersection.',
    suggestedAnswerAr: '<p>الأفقي ص = ٣ (ميله ٠)، الرأسي س = −٢ (ميله غير معرّف)، ويتقاطعان عند (−٢ ، ٣).</p>',
    suggestedAnswerEn: '<p>Horizontal y = 3 (slope 0), vertical x = -2 (undefined slope), intersection (-2, 3).</p>',
    scene: baseCartesian({
      presetKey: 'linear_horizontal_vertical',
      domain: 'linear_equations_systems',
      xMin: -5, xMax: 4, yMin: -2, yMax: 5,
      functions: [{ id: 'h1', expression: '3', label: 'ص = ٣', color: '#1d4ed8', style: 'solid' }],
      segments: [{ id: 'v1', x1: -2, y1: -2, x2: -2, y2: 5, style: 'solid', color: '#dc2626', label: 'س = −٢' }],
      points: [{ id: 'p', x: -2, y: 3, label: 'م', kind: 'solid', color: '#059669', showCoords: true }],
    }),
  },
  {
    key: 'linear_piecewise_step',
    domain: 'linear_equations_systems',
    gradeBand: 'secondary',
    titleAr: 'الدالة متعددة التعريف الخطية',
    titleEn: 'Piecewise Linear Function',
    categoryAr: 'المعادلات والأنظمة الخطية',
    categoryEn: 'Linear Equations & Systems',
    suggestedQuestionAr: 'أوجد د(٠) ود(٢) والمدى للدالة متعددة التعريف الموضحة بالرسم.',
    suggestedQuestionEn: 'Evaluate f(0), f(2), and find the range of the piecewise linear function.',
    suggestedAnswerAr: '<p>د(٠) = ٢ ، د(٢) = ١ ، والمدى من الرسم هو [١ ، ∞).</p>',
    suggestedAnswerEn: '<p>f(0) = 2, f(2) = 1, and Range is [1, ∞).</p>',
    scene: baseCartesian({
      presetKey: 'linear_piecewise_step',
      domain: 'linear_equations_systems',
      xMin: -4, xMax: 5, yMin: -2, yMax: 6,
      functions: [
        { id: 'pw1', expression: '-x + 2', label: 'د₁: −س + ٢ (س ≤ ١)', color: '#1d4ed8', style: 'solid', domainMax: 1 },
        { id: 'pw2', expression: '0.5*x + 0.5', label: 'د₂: ٠٫٥س + ٠٫٥ (س > ١)', color: '#dc2626', style: 'solid', domainMin: 1 },
      ],
      points: [{ id: 'j', x: 1, y: 1, label: 'نقطة الوصل', kind: 'solid', color: '#0f172a', showCoords: true }],
    }),
  },

  // ================= 3. INEQUALITIES & INTERVALS (7 presets) =================
  {
    key: 'interval_closed',
    domain: 'inequalities_intervals',
    gradeBand: 'preparatory',
    titleAr: 'الفترة المغلقة [−٢ ، ٤] على خط الأعداد',
    titleEn: 'Closed Interval [-2, 4] on Number Line',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'اكتب الفترة الممثّلة على خط الأعداد المقابل بالصفة المميّزة والمتباينة.',
    suggestedQuestionEn: 'Write the graphed closed interval using inequality and set-builder notation.',
    suggestedAnswerAr: '<p>الفترة [−٢ ، ٤] = { س ∈ ح : −٢ ≤ س ≤ ٤ }.</p>',
    suggestedAnswerEn: '<p>Interval [-2, 4] = { x ∈ ℝ : -2 ≤ x ≤ 4 }.</p>',
    scene: baseNumberLine({
      presetKey: 'interval_closed',
      domain: 'inequalities_intervals',
      intervals: [{ id: 'iv1', from: -2, to: 4, fromInclusive: true, toInclusive: true, color: '#1d4ed8', label: '[−٢ ، ٤]' }],
    }),
  },
  {
    key: 'interval_half_open',
    domain: 'inequalities_intervals',
    gradeBand: 'preparatory',
    titleAr: 'الفترة نصف المفتوحة (−١ ، ٥]',
    titleEn: 'Half-Open Interval (-1, 5]',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'عيّن ما إذا كان العددان −١ و ٥ ينتميان للفترة المظللة واكتبها كفترة.',
    suggestedQuestionEn: 'State whether -1 and 5 belong to the interval and write it in interval notation.',
    suggestedAnswerAr: '<p>−١ لا ينتمي (دائرة مفتوحة)، ٥ ينتمي (دائرة مغلقة)، والفترة (−١ ، ٥].</p>',
    suggestedAnswerEn: '<p>-1 is excluded (open), 5 is included (closed); interval (-1, 5].</p>',
    scene: baseNumberLine({
      presetKey: 'interval_half_open',
      domain: 'inequalities_intervals',
      xMin: -4, xMax: 7,
      intervals: [{ id: 'iv1', from: -1, to: 5, fromInclusive: false, toInclusive: true, color: '#059669', label: '(−١ ، ٥]' }],
    }),
  },
  {
    key: 'interval_ray_infinite',
    domain: 'inequalities_intervals',
    gradeBand: 'preparatory',
    titleAr: 'فترة غير محدودة (س ≥ ٢)',
    titleEn: 'Infinite Ray Interval (x ≥ 2)',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'اكتب المتباينة الممثّلة على خط الأعداد ثم عبّر عنها على صورة فترة.',
    suggestedQuestionEn: 'Write the inequality shown on the number line and express it in interval notation.',
    suggestedAnswerAr: '<p>س ≥ ٢، وبصورة فترة [٢ ، ∞).</p>',
    suggestedAnswerEn: '<p>x ≥ 2, or in interval notation [2, ∞).</p>',
    scene: baseNumberLine({
      presetKey: 'interval_ray_infinite',
      domain: 'inequalities_intervals',
      xMin: -3, xMax: 7,
      intervals: [{ id: 'iv1', from: 2, to: null, fromInclusive: true, toInclusive: false, color: '#dc2626', label: '[٢ ، ∞)' }],
    }),
  },
  {
    key: 'interval_union_intersection',
    domain: 'inequalities_intervals',
    gradeBand: 'preparatory',
    titleAr: 'تقاطع واتحاد فترتين على خط الأعداد',
    titleEn: 'Intersection & Union of Two Intervals',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'لتكن س = [−٣ ، ٢] و ص = (٠ ، ٥]. أوجد من الرسم كلاً من س ∩ ص و س ∪ ص.',
    suggestedQuestionEn: 'Given A = [-3, 2] and B = (0, 5], use the number line to find A ∩ B and A ∪ B.',
    suggestedAnswerAr: '<p>التقاطع س ∩ ص = (٠ ، ٢]، والاتحاد س ∪ ص = [−٣ ، ٥].</p>',
    suggestedAnswerEn: '<p>A ∩ B = (0, 2], and A ∪ B = [-3, 5].</p>',
    scene: baseNumberLine({
      presetKey: 'interval_union_intersection',
      domain: 'inequalities_intervals',
      height: 245,
      xMin: -5, xMax: 7,
      intervals: [
        { id: 'a', from: -3, to: 2, fromInclusive: true, toInclusive: true, yOffset: 24, color: '#1d4ed8', label: 'س = [−٣ ، ٢]' },
        { id: 'b', from: 0, to: 5, fromInclusive: false, toInclusive: true, yOffset: -18, color: '#059669', label: 'ص = (٠ ، ٥]' },
      ],
    }),
  },
  {
    key: 'inequality_abs_number_line',
    domain: 'inequalities_intervals',
    gradeBand: 'secondary',
    titleAr: 'متباينة القيمة المطلقة (|س − ١| < ٣)',
    titleEn: 'Absolute Value Inequality (|x - 1| < 3)',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'حل متباينة القيمة المطلقة |س − ١| < ٣ واكتب مجموعة الحل الموضحة على خط الأعداد.',
    suggestedQuestionEn: 'Solve |x - 1| < 3 and verify with the open interval graphed.',
    suggestedAnswerAr: '<p>−٣ < س − ١ < ٣ ⇐ −٢ < س < ٤ ⇐ مجموعة الحل (−٢ ، ٤).</p>',
    suggestedAnswerEn: '<p>-3 < x - 1 < 3 → -2 < x < 4 → Solution (-2, 4).</p>',
    scene: baseNumberLine({
      presetKey: 'inequality_abs_number_line',
      domain: 'inequalities_intervals',
      xMin: -4, xMax: 6,
      intervals: [{ id: 'abs1', from: -2, to: 4, fromInclusive: false, toInclusive: false, color: '#7c3aed', label: '(−٢ ، ٤)' }],
    }),
  },
  {
    key: 'inequality_half_plane',
    domain: 'inequalities_intervals',
    gradeBand: 'secondary',
    titleAr: 'منطقة حل متباينة خطية في متغيرين',
    titleEn: '2-Variable Linear Inequality Half-Plane',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'اكتب المتباينة الخطية التي تمثل المنطقة المظللة في المستوى الإحداثي.',
    suggestedQuestionEn: 'Write the linear inequality represented by the shaded half-plane.',
    suggestedAnswerAr: '<p>الحد المستقيم المتصل هو ص = س − ١ والتظليل أعلاه، إذن المتباينة ص ≥ س − ١.</p>',
    suggestedAnswerEn: '<p>Solid boundary y = x - 1 shaded above, so inequality is y ≥ x - 1.</p>',
    scene: baseCartesian({
      presetKey: 'inequality_half_plane',
      domain: 'inequalities_intervals',
      xMin: -4, xMax: 5, yMin: -4, yMax: 5,
      inequalities: [{ id: 'iq1', expression: 'x - 1', relation: 'gte', color: '#2563eb', label: 'ص ≥ س − ١' }],
      points: [{ id: 'pt', x: 0, y: 2, label: '(٠ ، ٢) تحقق المتباينة', kind: 'solid', color: '#059669' }],
    }),
  },
  {
    key: 'linear_programming_system',
    domain: 'inequalities_intervals',
    gradeBand: 'secondary',
    titleAr: 'نظام المتباينات والبرمجة الخطية',
    titleEn: 'System of Inequalities (Linear Programming)',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'من نظام المتباينات ص ≤ −س + ٤ و ص ≥ ١ في الربع الأول، أوجد رؤوس منطقة الحل والقيمة العظمى لـ د = ٣س + ٢ص.',
    suggestedQuestionEn: 'Find the vertices of the feasible region for y ≤ -x + 4, y ≥ 1 (x ≥ 0) and maximize P = 3x + 2y.',
    suggestedAnswerAr: '<p>الرؤوس هي (٠ ، ١) ، (٠ ، ٤) ، (٣ ، ١)، وأكبر قيمة لـ د عند (٣ ، ١) = ١١.</p>',
    suggestedAnswerEn: '<p>Vertices are (0, 1), (0, 4), (3, 1); maximum P = 11 at (3, 1).</p>',
    scene: baseCartesian({
      presetKey: 'linear_programming_system',
      domain: 'inequalities_intervals',
      xMin: -1, xMax: 6, yMin: -1, yMax: 6,
      inequalities: [
        { id: 'iq1', expression: '-x + 4', relation: 'lte', color: '#1d4ed8' },
        { id: 'iq2', expression: '1', relation: 'gte', color: '#059669' },
      ],
      points: [
        { id: 'v1', x: 0, y: 1, kind: 'vertex', color: '#dc2626', showCoords: true },
        { id: 'v2', x: 0, y: 4, kind: 'vertex', color: '#dc2626', showCoords: true },
        { id: 'v3', x: 3, y: 1, kind: 'vertex', color: '#dc2626', showCoords: true },
      ],
    }),
  },

  // ================= 4. POLYNOMIALS & ALGEBRAIC FUNCTIONS (9 presets) =================
  {
    key: 'quadratic_vertex_roots',
    domain: 'polynomials_functions',
    gradeBand: 'preparatory',
    titleAr: 'القطع المكافئ: الرأس ومحور التماثل والجذور',
    titleEn: 'Quadratic Parabola: Vertex & Real Roots',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'يمثل الشكل منحنى الدالة د(س) = س² − ٢س − ٣. أوجد نقطة الرأس ومحور التماثل ومجموعة الحل.',
    suggestedQuestionEn: 'The graph shows f(x) = x² - 2x - 3. Find the vertex, axis of symmetry, and roots.',
    suggestedAnswerAr: '<p>الرأس (١ ، −٤)، محور التماثل س = ١، ومجموعة الحل {−١ ، ٣}.</p>',
    suggestedAnswerEn: '<p>Vertex (1, -4), axis x = 1, roots {-1, 3}.</p>',
    scene: baseCartesian({
      presetKey: 'quadratic_vertex_roots',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 6, yMin: -5, yMax: 5,
      functions: [{ id: 'f1', expression: 'x^2 - 2*x - 3', label: 'د(س) = س² − ٢س − ٣', color: '#1d4ed8', style: 'solid', showRoots: true, showExtrema: true }],
      points: [{ id: 'v', x: 1, y: -4, label: 'رأس المنحنى', kind: 'vertex', color: '#dc2626', showCoords: true }],
      segments: [{ id: 'sym', x1: 1, y1: -5, x2: 1, y2: 5, style: 'dashed', color: '#64748b', label: 'س = ١' }],
    }),
  },
  {
    key: 'quadratic_complex_roots_no_intersect',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'دالة تربيعية ذات جذور مركبة (Δ < ٠)',
    titleEn: 'Quadratic with Complex Roots (Δ < 0)',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'لماذا لا يقطع منحنى د(س) = س² − ٢س + ٢ محور السينات؟ وأوجد جذري المعادلة في ك (ℂ).',
    suggestedQuestionEn: 'Explain why f(x) = x² - 2x + 2 does not cross the x-axis and find its complex roots.',
    suggestedAnswerAr: '<p>المميز Δ = ٤ − ٨ = −٤ < ٠، إذن الجذران مركبان مترافقان: ١ + ت ، ١ − ت.</p>',
    suggestedAnswerEn: '<p>Δ = 4 - 8 = -4 < 0, so the complex roots are 1 + i and 1 - i.</p>',
    scene: baseCartesian({
      presetKey: 'quadratic_complex_roots_no_intersect',
      domain: 'polynomials_functions',
      xMin: -3, xMax: 5, yMin: -1, yMax: 6,
      functions: [{ id: 'f1', expression: 'x^2 - 2*x + 2', label: 'د(س) = س² − ٢س + ٢', color: '#7c3aed', style: 'solid' }],
      points: [{ id: 'v', x: 1, y: 1, label: 'رأس المنحنى', kind: 'vertex', color: '#dc2626', showCoords: true }],
    }),
  },
  {
    key: 'cubic_polynomial_roots',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'كثيرة الحدود التكعيبية وأصفارها (س³ − ٤س)',
    titleEn: 'Cubic Polynomial & Zeros (x³ - 4x)',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'من الرسم البياني للدالة التكعيبية د(س) = س³ − ٤س، أوجد أصفار الدالة وحدد نوع تماثلها.',
    suggestedQuestionEn: 'From the graph of f(x) = x³ - 4x, find all zeros and determine its symmetry.',
    suggestedAnswerAr: '<p>أصفار الدالة {−٢ ، ٠ ، ٢}، والدالة فردية متماثلة حول نقطة الأصل.</p>',
    suggestedAnswerEn: '<p>Zeros are {-2, 0, 2}; odd function symmetric about the origin.</p>',
    scene: baseCartesian({
      presetKey: 'cubic_polynomial_roots',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 4, yMin: -5, yMax: 5,
      functions: [{ id: 'f1', expression: 'x^3 - 4*x', label: 'د(س) = س³ − ٤س', color: '#7c3aed', style: 'solid', showRoots: true }],
      points: [
        { id: 'r1', x: -2, y: 0, kind: 'root', color: '#059669', showCoords: true },
        { id: 'r2', x: 0, y: 0, kind: 'root', color: '#059669', showCoords: true },
        { id: 'r3', x: 2, y: 0, kind: 'root', color: '#059669', showCoords: true },
      ],
    }),
  },
  {
    key: 'absolute_value_v',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'دالة القيمة المطلقة والإزاحة (|س − ٢| − ١)',
    titleEn: 'Absolute Value Function & Shifts',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'أوجد نقطة التماثل والمدى ومجموعة حل |س − ٢| − ١ = ٠ من الرسم.',
    suggestedQuestionEn: 'Find the vertex, range, and roots of f(x) = |x - 2| - 1 from the graph.',
    suggestedAnswerAr: '<p>نقطة التماثل (٢ ، −١)، المدى [−١ ، ∞)، ومجموعة الحل {١ ، ٣}.</p>',
    suggestedAnswerEn: '<p>Vertex (2, -1), Range [-1, ∞), roots {1, 3}.</p>',
    scene: baseCartesian({
      presetKey: 'absolute_value_v',
      domain: 'polynomials_functions',
      xMin: -2, xMax: 6, yMin: -3, yMax: 5,
      functions: [{ id: 'f1', expression: '|x - 2| - 1', label: 'د(س) = |س − ٢| − ١', color: '#059669', style: 'solid', showRoots: true }],
      points: [{ id: 'v', x: 2, y: -1, label: 'نقطة التماثل', kind: 'vertex', color: '#dc2626', showCoords: true }],
    }),
  },
  {
    key: 'rational_hyperbola_asymptotes',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'الدالة الكسرية وخطوط التقارب',
    titleEn: 'Rational Function with Asymptotes',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'حدد معادلتي خطي التقارب الرأسي والأفقي والمجال والمدى للدالة د(س) = ١/(س − ١) + ١.',
    suggestedQuestionEn: 'State the vertical & horizontal asymptotes, domain, and range of f(x) = 1/(x - 1) + 1.',
    suggestedAnswerAr: '<p>خط التقارب الرأسي س = ١، الأفقي ص = ١، المجال = ح − {١}، المدى = ح − {١}.</p>',
    suggestedAnswerEn: '<p>Vertical asymptote x = 1, horizontal y = 1; Domain ℝ\\{1}, Range ℝ\\{1}.</p>',
    scene: baseCartesian({
      presetKey: 'rational_hyperbola_asymptotes',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 6, yMin: -4, yMax: 6,
      functions: [{ id: 'f1', expression: '1/(x - 1) + 1', label: 'د(س) = ١/(س − ١) + ١', color: '#1d4ed8', style: 'solid' }],
      segments: [
        { id: 'va', x1: 1, y1: -4, x2: 1, y2: 6, style: 'asymptote', color: '#dc2626', label: 'س = ١' },
        { id: 'ha', x1: -4, y1: 1, x2: 6, y2: 1, style: 'asymptote', color: '#059669', label: 'ص = ١' },
      ],
    }),
  },
  {
    key: 'radical_sqrt_domain',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'الدالة الجذرية والمجال (√(س + ٢))',
    titleEn: 'Square Root Function & Domain',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'من الرسم البياني لدالة الجذر التربيعي د(س) = √(س + ٢)، حدد مجالها ومداها.',
    suggestedQuestionEn: 'From the graph of f(x) = √(x + 2), state its domain and range.',
    suggestedAnswerAr: '<p>المجال = [−٢ ، ∞)، والمدى = [٠ ، ∞).</p>',
    suggestedAnswerEn: '<p>Domain = [-2, ∞), Range = [0, ∞).</p>',
    scene: baseCartesian({
      presetKey: 'radical_sqrt_domain',
      domain: 'polynomials_functions',
      xMin: -3, xMax: 7, yMin: -1, yMax: 5,
      functions: [{ id: 'f1', expression: 'sqrt(x + 2)', label: 'د(س) = √(س + ٢)', color: '#059669', style: 'solid' }],
      points: [{ id: 'st', x: -2, y: 0, label: 'بداية المجال', kind: 'solid', color: '#dc2626', showCoords: true }],
    }),
  },
  {
    key: 'exponential_growth_algebra',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'الدالة الأسية (٢^س) وخط التقارب الأفقي',
    titleEn: 'Exponential Function (2^x)',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'من منحنى الدالة الأسية د(س) = ٢^س، أوجد المقطع الصادي والمدى وخط التقارب الأفقي.',
    suggestedQuestionEn: 'For f(x) = 2^x shown, identify the y-intercept, range, and horizontal asymptote.',
    suggestedAnswerAr: '<p>يمر بالنقطة (٠ ، ١)، المدى (٠ ، ∞)، وخط التقارب الأفقي محور السينات ص = ٠.</p>',
    suggestedAnswerEn: '<p>Passes through (0, 1), Range (0, ∞), horizontal asymptote y = 0.</p>',
    scene: baseCartesian({
      presetKey: 'exponential_growth_algebra',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 4, yMin: -1, yMax: 7,
      functions: [{ id: 'f1', expression: '2^x', label: 'د(س) = ٢^س', color: '#dc2626', style: 'solid' }],
      points: [{ id: 'p0', x: 0, y: 1, kind: 'solid', color: '#1d4ed8', showCoords: true }],
    }),
  },
  {
    key: 'logarithmic_function_algebra',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'الدالة اللوغاريتمية (لو₂(س))',
    titleEn: 'Logarithmic Function (log₂(x))',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'حدد المجال والمدى ونقطة التقاطع مع محور السينات للدالة د(س) = لو₂(س).',
    suggestedQuestionEn: 'Find the domain, range, and x-intercept of f(x) = log₂(x).',
    suggestedAnswerAr: '<p>المجال ح⁺ = (٠ ، ∞)، المدى ح، ونقطة التقاطع (١ ، ٠).</p>',
    suggestedAnswerEn: '<p>Domain (0, ∞), Range ℝ, x-intercept (1, 0).</p>',
    scene: baseCartesian({
      presetKey: 'logarithmic_function_algebra',
      domain: 'polynomials_functions',
      xMin: -1, xMax: 7, yMin: -3, yMax: 4,
      functions: [{ id: 'f1', expression: 'log2(x)', label: 'د(س) = لو₂(س)', color: '#7c3aed', style: 'solid' }],
      points: [
        { id: 'p1', x: 1, y: 0, kind: 'root', color: '#059669', showCoords: true },
        { id: 'p2', x: 4, y: 2, kind: 'solid', color: '#1d4ed8', showCoords: true },
      ],
    }),
  },
  {
    key: 'inverse_function_symmetry',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'الدالة العكسية والتماثل حول ص = س',
    titleEn: 'Inverse Functions & Reflection across y = x',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'يوضح الشكل الدالة د(س) = ٢^س ودالتها العكسية د⁻¹(س) = لو₂(س). ما معادلة محور التماثل بينهما؟',
    suggestedQuestionEn: 'Given f(x) = 2^x and its inverse f⁻¹(x) = log₂(x), state the line of reflection.',
    suggestedAnswerAr: '<p>المنحنيان متماثلان حول المستقيم ص = س.</p>',
    suggestedAnswerEn: '<p>Symmetric about the line y = x.</p>',
    scene: baseCartesian({
      presetKey: 'inverse_function_symmetry',
      domain: 'polynomials_functions',
      xMin: -3, xMax: 6, yMin: -3, yMax: 6,
      functions: [
        { id: 'f1', expression: '2^x', label: 'د(س) = ٢^س', color: '#1d4ed8', style: 'solid' },
        { id: 'f2', expression: 'log2(x)', label: 'د⁻¹(س) = لو₂(س)', color: '#059669', style: 'solid' },
        { id: 'id', expression: 'x', label: 'ص = س', color: '#64748b', style: 'dashed' },
      ],
    }),
  },

  // ================= 5. COMPLEX NUMBERS & ARGAND PLANE (6 presets) =================
  {
    key: 'complex_argand_single',
    domain: 'complex_numbers_argand',
    gradeBand: 'secondary',
    titleAr: 'تمثيل العدد المركب على مستوى أرجاند (ع = ٣ + ٤ت)',
    titleEn: 'Complex Number on Argand Plane (z = 3 + 4i)',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'من تمثيل العدد المركب ع = ٣ + ٤ت على مستوى أرجاند، أوجد مقياسه |ع| وسعته الأساسية θ.',
    suggestedQuestionEn: 'From the Argand diagram of z = 3 + 4i, calculate its modulus |z| and argument θ.',
    suggestedAnswerAr: '<p>المقياس ر = √(٣² + ٤²) = ٥، السعة θ = ظا⁻¹(٤/٣) ≈ ٥٣٫١٣°.</p>',
    suggestedAnswerEn: '<p>|z| = √(3² + 4²) = 5, θ = arctan(4/3) ≈ 53.13°.</p>',
    scene: baseArgand({
      presetKey: 'complex_argand_single',
      xMin: -2, xMax: 5, yMin: -2, yMax: 5,
      complexNumbers: [
        { id: 'z1', re: 3, im: 4, label: 'ع = ٣ + ٤ت', color: '#1d4ed8', showPolar: true, showProjections: true },
      ],
    }),
  },
  {
    key: 'complex_conjugate_pair',
    domain: 'complex_numbers_argand',
    gradeBand: 'secondary',
    titleAr: 'العدد المركب ومرافقه (ع و ع̄)',
    titleEn: 'Complex Number & Its Conjugate',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'إذا كان ع = ٣ + ٢ت، فمثل مرافقه ع̄ على مستوى أرجاند وأوجد حاصل ضربهما ع × ع̄.',
    suggestedQuestionEn: 'Plot z = 3 + 2i and its conjugate z̄ on the Argand plane, then compute z · z̄.',
    suggestedAnswerAr: '<p>المرافق ع̄ = ٣ − ٢ت (انعكاس حول المحور الحقيقي)، و ع × ع̄ = ٣² + ٢² = ١٣.</p>',
    suggestedAnswerEn: '<p>Conjugate z̄ = 3 - 2i (reflection across Re axis), and z · z̄ = 13.</p>',
    scene: baseArgand({
      presetKey: 'complex_conjugate_pair',
      xMin: -2, xMax: 5, yMin: -4, yMax: 4,
      complexNumbers: [
        { id: 'z1', re: 3, im: 2, label: 'ع = ٣ + ٢ت', color: '#1d4ed8', showPolar: true, showProjections: true, showConjugate: true },
      ],
    }),
  },
  {
    key: 'complex_addition_parallelogram',
    domain: 'complex_numbers_argand',
    gradeBand: 'secondary',
    titleAr: 'جمع عددين مركبين هندسياً على أرجاند',
    titleEn: 'Complex Addition on Argand Plane',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'إذا كان ع₁ = ٢ + ت ، ع₂ = ١ + ٢ت، أوجد ع₁ + ع₂ ومثّله هندسياً.',
    suggestedQuestionEn: 'Given z₁ = 2 + i and z₂ = 1 + 2i, compute z₁ + z₂ and interpret geometrically.',
    suggestedAnswerAr: '<p>ع₁ + ع₂ = ٣ + ٣ت (قطر متوازي الأضلاع المنشأ على ع₁ و ع₂).</p>',
    suggestedAnswerEn: '<p>z₁ + z₂ = 3 + 3i (diagonal of the parallelogram formed by z₁ and z₂).</p>',
    scene: baseArgand({
      presetKey: 'complex_addition_parallelogram',
      xMin: -1, xMax: 5, yMin: -1, yMax: 5,
      complexNumbers: [
        { id: 'z1', re: 2, im: 1, label: 'ع₁ = ٢ + ت', color: '#1d4ed8', showProjections: false },
        { id: 'z2', re: 1, im: 2, label: 'ع₂ = ١ + ٢ت', color: '#059669', showProjections: false },
        { id: 'z3', re: 3, im: 3, label: 'ع₁+ع₂ = ٣ + ٣ت', color: '#dc2626', showPolar: true, showProjections: false },
      ],
      segments: [
        { id: 'p1', x1: 2, y1: 1, x2: 3, y2: 3, style: 'dashed', color: '#94a3b8' },
        { id: 'p2', x1: 1, y1: 2, x2: 3, y2: 3, style: 'dashed', color: '#94a3b8' },
      ],
    }),
  },
  {
    key: 'complex_polar_60deg',
    domain: 'complex_numbers_argand',
    gradeBand: 'secondary',
    titleAr: 'الصورة القطبية (المثلثية) للعدد المركب',
    titleEn: 'Polar Form (r = 4, θ = 60°)',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'حول العدد المركب المرسوم (ر = ٤ ، θ = ٦٠°) من الصورة القطبية إلى الصورة الجبرية.',
    suggestedQuestionEn: 'Convert the complex number with r = 4 and θ = 60° to rectangular a + bi form.',
    suggestedAnswerAr: '<p>ع = ٤(جتا ٦٠° + ت جا ٦٠°) = ٢ + ٢√٣ ت.</p>',
    suggestedAnswerEn: '<p>z = 4(cos 60° + i sin 60°) = 2 + 2√3 i.</p>',
    scene: baseArgand({
      presetKey: 'complex_polar_60deg',
      xMin: -5, xMax: 5, yMin: -5, yMax: 5,
      argandCircleRadius: 4,
      complexNumbers: [
        { id: 'z1', re: 2, im: 3.46, label: 'ع (ر=٤، θ=٦٠°)', color: '#7c3aed', showPolar: true, showProjections: true },
      ],
    }),
  },
  {
    key: 'complex_cube_roots_unity',
    domain: 'complex_numbers_argand',
    gradeBand: 'university',
    titleAr: 'الجذور التكعيبية للواحد الصحيح (١ ، ω ، ω²)',
    titleEn: 'Cube Roots of Unity (De Moivre Triangle)',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'تمثّل النقاط على دائرة الوحدة الجذور التكعيبية للواحد الصحيح (ع³ = ١). اكتب قيمها وأثبت أن مجموعها = ٠.',
    suggestedQuestionEn: 'The points on the unit circle show the cube roots of unity (z³ = 1). Write all 3 roots and verify their sum is 0.',
    suggestedAnswerAr: '<p>الجذور: ١ ، −١/٢ + (√٣/٢)ت ، −١/٢ − (√٣/٢)ت، ومجموعها = ٠ وتشكّل مثلثاً متساوي الأضلاع.</p>',
    suggestedAnswerEn: '<p>Roots: 1, -1/2 + (√3/2)i, -1/2 - (√3/2)i; their sum is 0 and they form an equilateral triangle.</p>',
    scene: baseArgand({
      presetKey: 'complex_cube_roots_unity',
      xMin: -2, xMax: 2, yMin: -2, yMax: 2,
      stepX: 0.5, stepY: 0.5,
      argandCircleRadius: 1,
      argandPolygonConnect: true,
      complexNumbers: [
        { id: 'w0', re: 1, im: 0, label: '١', color: '#1d4ed8', showProjections: false },
        { id: 'w1', re: -0.5, im: 0.866, label: 'ω', color: '#dc2626', showProjections: false },
        { id: 'w2', re: -0.5, im: -0.866, label: 'ω²', color: '#059669', showProjections: false },
      ],
    }),
  },
  {
    key: 'complex_fourth_roots_unity',
    domain: 'complex_numbers_argand',
    gradeBand: 'university',
    titleAr: 'الجذور الرباعية للواحد الصحيح (±١ ، ±ت)',
    titleEn: 'Fourth Roots of Unity (±1, ±i)',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'أوجد جذور المعادلة ع⁴ = ١ في مجموعة الأعداد المركبة ومثّلها على دائرة الوحدة.',
    suggestedQuestionEn: 'Find all 4 solutions of z⁴ = 1 in ℂ and describe the polygon formed.',
    suggestedAnswerAr: '<p>الجذور الأربعة هي {١ ، ت ، −١ ، −ت} وتشكل مربعاً رؤوسه على دائرة الوحدة.</p>',
    suggestedAnswerEn: '<p>The 4 roots are {1, i, -1, -i}, forming a square inscribed in the unit circle.</p>',
    scene: baseArgand({
      presetKey: 'complex_fourth_roots_unity',
      xMin: -2, xMax: 2, yMin: -2, yMax: 2,
      stepX: 0.5, stepY: 0.5,
      argandCircleRadius: 1,
      argandPolygonConnect: true,
      complexNumbers: [
        { id: 'r0', re: 1, im: 0, label: '١', color: '#1d4ed8', showProjections: false },
        { id: 'r1', re: 0, im: 1, label: 'ت', color: '#dc2626', showProjections: false },
        { id: 'r2', re: -1, im: 0, label: '−١', color: '#059669', showProjections: false },
        { id: 'r3', re: 0, im: -1, label: '−ت', color: '#7c3aed', showProjections: false },
      ],
    }),
  },

  // ================= 6. MATRICES, DETERMINANTS & LINEAR ALGEBRA (7 presets) =================
  {
    key: 'matrix_addition_2x2',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'جمع مصفوفتين من الرتبة ٢ × ٢',
    titleEn: 'Matrix Addition (2 × 2)',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'احسب ناتج جمع المصفوفتين الموضحتين.',
    suggestedQuestionEn: 'Compute the sum of the two 2×2 matrices shown.',
    suggestedAnswerAr: '<p>ناتج الجمع = [ [٥ ، ٢] ، [٤ ، ١] ].</p>',
    suggestedAnswerEn: '<p>Sum = [[5, 2], [4, 1]].</p>',
    scene: {
      presetKey: 'matrix_addition_2x2',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 240,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm1',
        title: 'جمع مصفوفتين ٢ × ٢',
        brackets: 'square',
        rows: [['2', '3'], ['4', '-1']],
        operatorRight: '+',
        secondRows: [['3', '-1'], ['0', '2']],
        resultLabel: '= ؟',
      },
    },
  },
  {
    key: 'matrix_multiplication_2x2',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'ضرب مصفوفتين ٢ × ٢',
    titleEn: 'Matrix Multiplication (2 × 2)',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'أوجد حاصل ضرب المصفوفتين أ × ب الموضحتين.',
    suggestedQuestionEn: 'Find the matrix product A × B shown.',
    suggestedAnswerAr: '<p>ناتج الضرب = [ [٢ ، ٥] ، [٤ ، ١٠] ].</p>',
    suggestedAnswerEn: '<p>Product = [[2, 5], [4, 10]].</p>',
    scene: {
      presetKey: 'matrix_multiplication_2x2',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 240,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm1',
        title: 'ضرب المصفوفات (صف × عمود)',
        brackets: 'square',
        rows: [['1', '2'], ['2', '4']],
        operatorRight: '×',
        secondRows: [['2', '1'], ['0', '2']],
        resultLabel: '= ؟',
      },
    },
  },
  {
    key: 'matrix_2x2_determinant',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'المحدد الثنائي |أ| (٢ × ٢)',
    titleEn: '2×2 Determinant Evaluation',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'احسب قيمة المحدد الثنائي المقابل، ثم أوجد قيمة س إذا كان المحدد = ١٠.',
    suggestedQuestionEn: 'Evaluate the 2×2 determinant shown.',
    suggestedAnswerAr: '<p>قيمة المحدد = (٤ × ٣) − (٢ × ١) = ١٢ − ٢ = ١٠.</p>',
    suggestedAnswerEn: '<p>det = (4 × 3) - (2 × 1) = 12 - 2 = 10.</p>',
    scene: {
      presetKey: 'matrix_2x2_determinant',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 240,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm1',
        title: 'المحدد من الرتبة الثانية',
        leftLabel: '|أ| =',
        brackets: 'determinant',
        rows: [['4', '2'], ['1', '3']],
        operatorRight: '=',
        resultLabel: '١٠',
      },
    },
  },
  {
    key: 'matrix_3x3_determinant',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'المحدد الثلاثي |أ| (٣ × ٣)',
    titleEn: '3×3 Determinant Expansion',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'احسب قيمة المحدد الثلاثي بفك الصف الأول وتأكد من وجود معكوس ضربي للمصفوفة.',
    suggestedQuestionEn: 'Evaluate the 3×3 determinant by cofactor expansion along row 1.',
    suggestedAnswerAr: '<p>قيمة المحدد = ١(٢ − ٠) − ٢(٠ − ٤) + ٠ = ٢ + ٨ = ١٠ ≠ ٠ ⇐ لها معكوس.</p>',
    suggestedAnswerEn: '<p>det = 1(2-0) - 2(0-4) + 0 = 10 ≠ 0 (invertible).</p>',
    scene: {
      presetKey: 'matrix_3x3_determinant',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 260,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm1',
        title: 'محدد الرتبة الثالثة (٣ × ٣)',
        leftLabel: '|أ| =',
        brackets: 'determinant',
        rows: [['1', '2', '0'], ['0', '1', '4'], ['1', '0', '2']],
        operatorRight: '=',
        resultLabel: '؟',
      },
    },
  },
  {
    key: 'matrix_augmented_gauss',
    domain: 'matrices_determinants',
    gradeBand: 'university',
    titleAr: 'المصفوفة الموسعة لحل نظام خطي (جاوس)',
    titleEn: 'Augmented Matrix for Linear System (Gaussian)',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'حوّل المصفوفة الموسعة [أ | ب] إلى الصيغة الدرجية الصفية (RREF) وأوجد قيم س، ص، ع.',
    suggestedQuestionEn: 'Row-reduce the augmented matrix [A | b] to solve for x, y, and z.',
    suggestedAnswerAr: '<p>بالاختزال الصفي: ع = ٣ ، ص = ٢ ، س = ١.</p>',
    suggestedAnswerEn: '<p>By row reduction: z = 3, y = 2, x = 1.</p>',
    scene: {
      presetKey: 'matrix_augmented_gauss',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 260,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm_aug',
        title: 'المصفوفة الموسعة للنظام الخطي',
        leftLabel: '[أ | ب] =',
        brackets: 'augmented',
        rows: [['1', '1', '1', '6'], ['0', '2', '1', '7'], ['0', '0', '3', '9']],
      },
    },
  },
  {
    key: 'matrix_inverse_2x2',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'المعكوس الضربي للمصفوفة أ⁻¹',
    titleEn: 'Inverse of a 2×2 Matrix (A⁻¹)',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'أوجد المعكوس الضربي أ⁻¹ للمصفوفة أ الموضحة، وتحقق أن أ × أ⁻¹ = و.',
    suggestedQuestionEn: 'Find the inverse matrix A⁻¹ for A shown and verify that A · A⁻¹ = I.',
    suggestedAnswerAr: '<p>|أ| = ٢(٣) − ١(٤) = ٢، إذن أ⁻¹ = (١/٢) [ [٣ ، −١] ، [−٤ ، ٢] ].</p>',
    suggestedAnswerEn: '<p>det(A) = 2, so A⁻¹ = (1/2) [[3, -1], [-4, 2]].</p>',
    scene: {
      presetKey: 'matrix_inverse_2x2',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 240,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm_inv',
        title: 'إيجاد المعكوس الضربي أ⁻¹',
        leftLabel: 'أ =',
        brackets: 'square',
        rows: [['2', '1'], ['4', '3']],
        operatorRight: '⇒',
        resultLabel: 'أ⁻¹ = ؟',
      },
    },
  },
  {
    key: 'linear_transformation_basis_vectors',
    domain: 'matrices_determinants',
    gradeBand: 'university',
    titleAr: 'التحويل الخطي لمتجهات الأساس في المستوى',
    titleEn: 'Linear Transformation of Basis Vectors',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'يمثل المتجهان ت(هـ₁) = (٣ ، ١) و ت(هـ₂) = (−١ ، ٢) صورتي متجهي الأساس. اكتب مصفوفة التحويل الخطي.',
    suggestedQuestionEn: 'The vectors show T(e₁) = (3, 1) and T(e₂) = (-1, 2). Write the standard transformation matrix.',
    suggestedAnswerAr: '<p>مصفوفة التحويل الخطي = [ [٣ ، −١] ، [١ ، ٢] ]، ومحددها = ٧ (معامل تكبير المساحة).</p>',
    suggestedAnswerEn: '<p>Transformation matrix is [[3, -1], [1, 2]], determinant = 7 (area scale factor).</p>',
    scene: baseCartesian({
      presetKey: 'linear_transformation_basis_vectors',
      domain: 'matrices_determinants',
      xMin: -3, xMax: 5, yMin: -2, yMax: 4,
      segments: [
        { id: 'v1', x1: 0, y1: 0, x2: 3, y2: 1, style: 'vector', color: '#1d4ed8', label: 'ت(هـ₁)', arrowEnd: true },
        { id: 'v2', x1: 0, y1: 0, x2: -1, y2: 2, style: 'vector', color: '#dc2626', label: 'ت(هـ₂)', arrowEnd: true },
      ],
      points: [
        { id: 'p1', x: 3, y: 1, kind: 'solid', color: '#1d4ed8', showCoords: true },
        { id: 'p2', x: -1, y: 2, kind: 'solid', color: '#dc2626', showCoords: true },
      ],
    }),
  },

  // ================= 7. SEQUENCES & ALGEBRAIC CONICS (5 presets) =================
  {
    key: 'arithmetic_sequence_table',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'المتتابعة الحسابية وحدها العام (حₙ = ٣ن + ٢)',
    titleEn: 'Arithmetic Sequence Table (aₙ = 3n + 2)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'من جدول المتتابعة الحسابية المقابل، أوجد الأساس د، الحد العاشر ح₁₀، ومجموع أول ١٠ حدود.',
    suggestedQuestionEn: 'From the arithmetic sequence table, find common difference d, a₁₀, and S₁₀.',
    suggestedAnswerAr: '<p>الأساس د = ٣، ح₁₀ = ٥ + ٩(٣) = ٣٢، جـ₁₀ = ٥(٥ + ٣٢) = ١٨٥.</p>',
    suggestedAnswerEn: '<p>d = 3, a₁₀ = 32, S₁₀ = 185.</p>',
    scene: {
      presetKey: 'arithmetic_sequence_table',
      domain: 'sequences_conics',
      mode: 'function_table',
      width: 540, height: 300,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      functionTable: {
        title: 'المتتابعة الحسابية (الرتبة والحد)',
        ruleLabel: 'الحد العام: حₙ = ٣ن + ٢',
        inputHeader: 'رتبة الحد (ن)',
        outputHeader: 'قيمة الحد (حₙ)',
        rows: [
          { input: '١', output: '٥' },
          { input: '٢', output: '٨' },
          { input: '٣', output: '١١' },
          { input: '٤', output: '١٤' },
        ],
        accentColor: '#059669',
      },
    },
  },
  {
    key: 'geometric_sequence_points',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'تمثيل المتتابعة الهندسية (٢ ، ٤ ، ٨ ، ١٦)',
    titleEn: 'Geometric Sequence Scatter (2ⁿ)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'تمثل النقاط حدود متتابعة هندسية. أوجد أساسها ر وحدها السادس ح₆.',
    suggestedQuestionEn: 'The plotted points represent a geometric sequence. Find ratio r and term a₆.',
    suggestedAnswerAr: '<p>ح₁ = ٢ ، ر = ٤ ÷ ٢ = ٢ ، ح₆ = ٢ × ٢⁵ = ٦٤.</p>',
    suggestedAnswerEn: '<p>a₁ = 2, r = 2, a₆ = 2 × 2⁵ = 64.</p>',
    scene: baseCartesian({
      presetKey: 'geometric_sequence_points',
      domain: 'sequences_conics',
      xMin: 0, xMax: 5, yMin: 0, yMax: 18, stepX: 1, stepY: 2,
      functions: [{ id: 'g', expression: '2^x', label: 'حₙ = ٢^ن', color: '#7c3aed', style: 'dashed', domainMin: 1, domainMax: 4 }],
      points: [
        { id: 't1', x: 1, y: 2, kind: 'solid', color: '#dc2626', showCoords: true },
        { id: 't2', x: 2, y: 4, kind: 'solid', color: '#dc2626', showCoords: true },
        { id: 't3', x: 3, y: 8, kind: 'solid', color: '#dc2626', showCoords: true },
        { id: 't4', x: 4, y: 16, kind: 'solid', color: '#dc2626', showCoords: true },
      ],
    }),
  },
  {
    key: 'conic_circle_standard',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'معادلة الدائرة في المستوى (س² + ص² = ٩)',
    titleEn: 'Circle Equation in Standard Form (x² + y² = 9)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'اكتب معادلة الدائرة التي مركزها نقطة الأصل ونصف قطرها ٣، وحدد نقاط تقاطعها مع المحورين.',
    suggestedQuestionEn: 'Write the equation of the circle centered at (0, 0) with radius 3 and list its intercepts.',
    suggestedAnswerAr: '<p>س² + ص² = ٩، وتقطع المحاور عند (±٣ ، ٠) و (٠ ، ±٣).</p>',
    suggestedAnswerEn: '<p>x² + y² = 9; intercepts at (±3, 0) and (0, ±3).</p>',
    scene: baseCartesian({
      presetKey: 'conic_circle_standard',
      domain: 'sequences_conics',
      xMin: -4.5, xMax: 4.5, yMin: -4, yMax: 4,
      functions: [
        { id: 'c_top', expression: 'sqrt(9 - x^2)', label: 'س² + ص² = ٩', color: '#1d4ed8', style: 'solid', domainMin: -3, domainMax: 3 },
        { id: 'c_bot', expression: '-sqrt(9 - x^2)', color: '#1d4ed8', style: 'solid', domainMin: -3, domainMax: 3 },
      ],
      points: [
        { id: 'o', x: 0, y: 0, label: 'م', kind: 'origin', color: '#0f172a', showCoords: true },
        { id: 'r', x: 3, y: 0, kind: 'solid', color: '#dc2626', showCoords: true },
      ],
    }),
  },
  {
    key: 'conic_ellipse_standard',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'القطع الناقص (س²/١٦ + ص²/٩ = ١)',
    titleEn: 'Standard Ellipse (x²/16 + y²/9 = 1)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'من الرسم والمعادلة س²/١٦ + ص²/٩ = ١، أوجد طول المحور الأكبر وبؤرتي القطع الناقص.',
    suggestedQuestionEn: 'For the ellipse x²/16 + y²/9 = 1, find the major axis length and foci.',
    suggestedAnswerAr: '<p>أ = ٤ ، ب = ٣ ⇐ طول المحور الأكبر ٢أ = ٨، جـ = √(١٦ − ٩) = √٧، البؤرتان (±√٧ ، ٠).</p>',
    suggestedAnswerEn: '<p>a = 4, b = 3 → major axis = 8; c = √7 → foci (±√7, 0).</p>',
    scene: baseCartesian({
      presetKey: 'conic_ellipse_standard',
      domain: 'sequences_conics',
      xMin: -5.5, xMax: 5.5, yMin: -4, yMax: 4,
      functions: [
        { id: 'e_top', expression: '3*sqrt(1 - (x^2)/16)', label: 'س²/١٦ + ص²/٩ = ١', color: '#059669', style: 'solid', domainMin: -4, domainMax: 4 },
        { id: 'e_bot', expression: '-3*sqrt(1 - (x^2)/16)', color: '#059669', style: 'solid', domainMin: -4, domainMax: 4 },
      ],
      points: [
        { id: 'f1', x: -2.65, y: 0, label: 'ب₁', kind: 'solid', color: '#dc2626' },
        { id: 'f2', x: 2.65, y: 0, label: 'ب₂', kind: 'solid', color: '#dc2626' },
      ],
    }),
  },
  {
    key: 'conic_hyperbola_standard',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'القطع الزائد وخطا التقارب (س²/٤ − ص²/٤ = ١)',
    titleEn: 'Hyperbola & Asymptotes (x²/4 - y²/4 = 1)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'أوجد رأسي القطع الزائد س²/٤ − ص²/٤ = ١ ومعادلتي خطي تقاربه والاختلاف المركزي.',
    suggestedQuestionEn: 'Find the vertices, asymptotes, and eccentricity of hyperbola x²/4 - y²/4 = 1.',
    suggestedAnswerAr: '<p>الرأسان (±٢ ، ٠)، خطا التقارب ص = ±س، والاختلاف المركزي هـ = √٢.</p>',
    suggestedAnswerEn: '<p>Vertices (±2, 0), asymptotes y = ±x, eccentricity e = √2.</p>',
    scene: baseCartesian({
      presetKey: 'conic_hyperbola_standard',
      domain: 'sequences_conics',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4,
      functions: [
        { id: 'h1', expression: 'sqrt(x^2 - 4)', label: 'س²/٤ − ص²/٤ = ١', color: '#7c3aed', style: 'solid' },
        { id: 'h2', expression: '-sqrt(x^2 - 4)', color: '#7c3aed', style: 'solid' },
        { id: 'a1', expression: 'x', label: 'ص = ±س', color: '#94a3b8', style: 'dashed' },
        { id: 'a2', expression: '-x', color: '#94a3b8', style: 'dashed' },
      ],
      points: [
        { id: 'v1', x: -2, y: 0, kind: 'vertex', color: '#dc2626', showCoords: true },
        { id: 'v2', x: 2, y: 0, kind: 'vertex', color: '#dc2626', showCoords: true },
      ],
    }),
  },
  {
    key: 'quadratic_parametric_vertex_form',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'القطع المكافئ بالمعاملات المتحركة أ(س − ب)² + جـ',
    titleEn: 'Parametric Parabola in Vertex Form a(x - b)² + c',
    categoryAr: 'كثيرات الحدود والدوال الجبرية',
    categoryEn: 'Polynomials & Functions',
    suggestedQuestionAr: 'يوضح الشكل منحنى الدالة د(س) = أ(س − ب)² + جـ. حدد إشارة المعامل أ وإحداثيي رأس المنحنى عند القيم الموضحة.',
    suggestedQuestionEn: 'The graph shows f(x) = a(x - b)² + c. Determine the sign of a and vertex coordinates.',
    suggestedAnswerAr: '<p>أ = ١ > ٠ (مقعر لأعلى)، ورأس المنحنى هو (ب ، جـ) = (٢ ، −٣).</p>',
    suggestedAnswerEn: '<p>a = 1 > 0 (opens upward), and vertex is (b, c) = (2, -3).</p>',
    scene: baseCartesian({
      presetKey: 'quadratic_parametric_vertex_form',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 8, yMin: -5, yMax: 6,
      parameters: [
        { id: 'pa', symbolAr: 'أ', symbolEn: 'a', value: 1, min: -3, max: 3, step: 0.25 },
        { id: 'pb', symbolAr: 'ب', symbolEn: 'b', value: 2, min: -4, max: 5, step: 0.5 },
        { id: 'pc', symbolAr: 'جـ', symbolEn: 'c', value: -3, min: -4, max: 4, step: 0.5 },
      ],
      functions: [
        {
          id: 'p_par',
          expression: 'a*(x - b)^2 + c',
          label: 'د(س) = أ(س − ب)² + جـ',
          color: '#1d4ed8',
          style: 'solid',
          showRoots: true,
          showExtrema: true,
        },
      ],
    }),
  },
  {
    key: 'binomial_pascal_table',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'جدول معاملات نظرية ذات الحدين (ن = ٤)',
    titleEn: 'Binomial Theorem Coefficients Table (n = 4)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'من جدول توافيق ذات الحدين لـ (س + ص)⁴، اكتب المفكوك الجبري كاملاً وأوجد الحد الأوسط.',
    suggestedQuestionEn: 'From the binomial coefficients table for (x + y)⁴, write the full expansion and middle term.',
    suggestedAnswerAr: '<p>(س + ص)⁴ = س⁴ + ٤س³ص + ٦س²ص² + ٤س ص³ + ص⁴، والحد الأوسط = ٦س²ص².</p>',
    suggestedAnswerEn: '<p>(x + y)⁴ = x⁴ + 4x³y + 6x²y² + 4xy³ + y⁴; middle term is 6x²y².</p>',
    scene: {
      presetKey: 'binomial_pascal_table',
      domain: 'sequences_conics',
      mode: 'function_table',
      width: 540, height: 320,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      functionTable: {
        title: 'جدول معاملات ذات الحدين (ن = ٤)',
        ruleLabel: 'القاعدة: ⁴ق_ر × س^(٤−ر) × ص^ر',
        inputHeader: 'رتبة الحد (ر + ١)',
        outputHeader: 'المعامل (⁴ق_ر)',
        rows: [
          { input: 'الحد ١ (ر = ٠)', output: '١' },
          { input: 'الحد ٢ (ر = ١)', output: '٤' },
          { input: 'الحد ٣ (ر = ٢)', output: '٦' },
          { input: 'الحد ٤ (ر = ٣)', output: '٤' },
          { input: 'الحد ٥ (ر = ٤)', output: '١' },
        ],
        accentColor: '#7c3aed',
      },
    },
  },
  {
    key: 'matrix_cramer_3x3_system',
    domain: 'matrices_determinants',
    gradeBand: 'university',
    titleAr: 'مصفوفة المعاملات لنظام خطي ٣ × ٣ (كرامر)',
    titleEn: '3×3 Coefficient Matrix for Cramer System',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'احسب محدد مصفوفة المعاملات |أ| الموضح، ثم بين مدى قابلية النظام للحل الوحيد بقاعدة كرامر.',
    suggestedQuestionEn: 'Evaluate det(A) for the 3×3 coefficient matrix and state whether a unique solution exists.',
    suggestedAnswerAr: '<p>|أ| = ٢(٤ − ٠) − ١(٠ − ٣) + ١(٠ − ٣) = ٨ + ٣ − ٣ = ٨ ≠ ٠ ⇐ يوجد حل وحيد.</p>',
    suggestedAnswerEn: '<p>det(A) = 8 ≠ 0, so a unique solution exists by Cramer’s rule.</p>',
    scene: {
      presetKey: 'matrix_cramer_3x3_system',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 260,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm_cr3',
        title: 'محدد مصفوفة المعاملات ٣ × ٣',
        leftLabel: '|أ| =',
        brackets: 'determinant',
        rows: [['2', '1', '1'], ['0', '2', '3'], ['1', '0', '2']],
        operatorRight: '=',
        resultLabel: '؟',
      },
    },
  },

  // ================= 8. ADVANCED PURE ALGEBRA EXPANSION (13 presets: Matrices, Complex Euler/De Moivre, Series, ln/e^x) =================
  {
    key: 'matrix_scalar_multiplication',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'ضرب مصفوفة في عدد ثابت (٣أ)',
    titleEn: 'Scalar Matrix Multiplication (3A)',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'احسب ناتج ضرب العدد ٣ في المصفوفة الموضحة، ثم أوجد مدور المصفوفة الناتجة.',
    suggestedQuestionEn: 'Compute the scalar product 3A for the given matrix, then find its transpose.',
    suggestedAnswerAr: '<p>٣أ = [ [٦ ، −٣] ، [١٢ ، ٩] ]، ومدورها = [ [٦ ، ١٢] ، [−٣ ، ٩] ].</p>',
    suggestedAnswerEn: '<p>3A = [[6, -3], [12, 9]], transpose = [[6, 12], [-3, 9]].</p>',
    scene: {
      presetKey: 'matrix_scalar_multiplication',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 240,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm_sc',
        title: 'ضرب مصفوفة في عدد',
        leftLabel: '٣أ =',
        scalarLeft: '٣',
        brackets: 'square',
        rows: [['2', '-1'], ['4', '3']],
        operatorRight: '=',
        resultLabel: '؟',
      },
    },
  },
  {
    key: 'matrix_identity_3x3',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'مصفوفة الوحدة ٣ × ٣ (المحايد الضربي و₃)',
    titleEn: '3×3 Identity Matrix I₃',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'تحقق من أن مصفوفة الوحدة و₃ الموضحة تحقق أ × و₃ = و₃ × أ = أ لأي مصفوفة أ من نفس الرتبة.',
    suggestedQuestionEn: 'Verify that the 3×3 identity matrix I₃ satisfies A · I₃ = I₃ · A = A and state det(I₃).',
    suggestedAnswerAr: '<p>عناصر القطر الرئيسي ١ وبقية العناصر ٠، ومحددها |و₃| = ١، وأثرها = ٣.</p>',
    suggestedAnswerEn: '<p>Main diagonal entries equal 1 and off-diagonal entries 0; det(I₃) = 1, tr(I₃) = 3.</p>',
    scene: {
      presetKey: 'matrix_identity_3x3',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 255,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm_id3',
        title: 'مصفوفة الوحدة ٣ × ٣',
        leftLabel: 'و₃ =',
        brackets: 'square',
        rows: [['1', '0', '0'], ['0', '1', '0'], ['0', '0', '1']],
        operatorRight: '،',
        resultLabel: '|و₃| = ١',
      },
    },
  },
  {
    key: 'matrix_cramer_2x2_panel',
    domain: 'matrices_determinants',
    gradeBand: 'secondary',
    titleAr: 'قاعدة كرامر لحل نظام خطي ٢ × ٢',
    titleEn: 'Cramer’s Rule Matrix Equation (2×2)',
    categoryAr: 'المصفوفات والمحددات',
    categoryEn: 'Matrices & Determinants',
    suggestedQuestionAr: 'حل المعادلة المصفوفية الموضحة باستخدام قاعدة كرامر أو المعكوس الضربي لإيجاد قيمتي س و ص.',
    suggestedQuestionEn: 'Solve the matrix equation A · [x, y]ᵀ = b using Cramer’s rule or the inverse matrix.',
    suggestedAnswerAr: '<p>Δ = ٢(٤) − ١(١) = ٧، Δس = ٧(٤) − ١(١٤) = ١٤ ⇐ س = ٢، Δص = ٢(١٤) − ٧(١) = ٢١ ⇐ ص = ٣.</p>',
    suggestedAnswerEn: '<p>det = 7, Dx = 14 → x = 2, Dy = 21 → y = 3.</p>',
    scene: {
      presetKey: 'matrix_cramer_2x2_panel',
      domain: 'matrices_determinants',
      mode: 'matrix_panel',
      width: 540, height: 245,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      matrix: {
        id: 'm_cr2',
        title: 'قاعدة كرامر (نظام ٢ × ٢)',
        brackets: 'square',
        rows: [['2', '1'], ['1', '4']],
        operatorRight: '×',
        secondRows: [['س'], ['ص']],
        resultRows: [['7'], ['14']],
      },
    },
  },
  {
    key: 'complex_euler_polar_identity',
    domain: 'complex_numbers_argand',
    gradeBand: 'secondary',
    titleAr: 'الصورة الأسية لأويلر على أرجاند (ع = ر هـ^(ت θ))',
    titleEn: 'Euler Exponential Form on Argand (z = r e^(iθ))',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'اكتب العدد المركب الممثل على مستوى أرجاند (ر = ٢ ، θ = ٤٥°) في الصورة الأسية (أويلر) ثم احسب ع⁴.',
    suggestedQuestionEn: 'Write the graphed complex number (r = 2, θ = 45°) in Euler exponential form r e^(iθ) and evaluate z⁴.',
    suggestedAnswerAr: '<p>ع = ٢ هـ^(ت ط/٤)، وبنظرية ديموافر ع⁴ = ٢⁴ هـ^(ت ط) = −١٦.</p>',
    suggestedAnswerEn: '<p>z = 2 e^(iπ/4), and z⁴ = 16 e^(iπ) = -16.</p>',
    scene: baseArgand({
      presetKey: 'complex_euler_polar_identity',
      xMin: -3, xMax: 3, yMin: -3, yMax: 3,
      stepX: 1, stepY: 1,
      argandCircleRadius: 2,
      complexNumbers: [
        { id: 'ze', re: 1.41, im: 1.41, label: 'ع = ٢ هـ^(ت ط/٤)', color: '#7c3aed', showPolar: true, showProjections: true },
      ],
    }),
  },
  {
    key: 'complex_pentagon_5th_roots',
    domain: 'complex_numbers_argand',
    gradeBand: 'university',
    titleAr: 'الجذور الخماسية للواحد الصحيح (مضلع ديموافر)',
    titleEn: 'Fifth Roots of Unity (De Moivre Pentagon)',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'تمثّل الرؤوس الخمسة على دائرة الوحدة حلول المعادلة ع⁵ = ١. ما الزاوية المركزية بين كل جذرين متتاليين؟',
    suggestedQuestionEn: 'The 5 vertices on the unit circle solve z⁵ = 1. Find the central angle between consecutive roots and their sum.',
    suggestedAnswerAr: '<p>الزاوية = ٣٦٠° ÷ ٥ = ٧٢° (٢ط/٥)، وتشكل مضلعاً خماسياً منتظماً مجموع جذوره = ٠.</p>',
    suggestedAnswerEn: '<p>Central angle = 360° / 5 = 72° (2π/5); regular pentagon with root sum = 0.</p>',
    scene: baseArgand({
      presetKey: 'complex_pentagon_5th_roots',
      xMin: -1.6, xMax: 1.6, yMin: -1.6, yMax: 1.6,
      stepX: 0.5, stepY: 0.5,
      argandCircleRadius: 1,
      argandPolygonConnect: true,
      complexNumbers: [0, 1, 2, 3, 4].map((k) => {
        const ang = (2 * Math.PI * k) / 5;
        return {
          id: `p5_${k}`,
          re: Number(Math.cos(ang).toFixed(3)),
          im: Number(Math.sin(ang).toFixed(3)),
          label: k === 0 ? '١' : `ع_${k}`,
          color: ALGEBRA_COLOR_SWATCHES[k % ALGEBRA_COLOR_SWATCHES.length],
          showProjections: false,
        };
      }),
    }),
  },
  {
    key: 'complex_multiplication_rotation',
    domain: 'complex_numbers_argand',
    gradeBand: 'secondary',
    titleAr: 'الضرب الهندسي في مستوى أرجاند (الدوران بـ ٩٠°)',
    titleEn: 'Complex Multiplication by i (90° Rotation)',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'إذا كان ع₁ = ٣ + ت، أوجد ع₂ = ت × ع₁ ومثّله هندسياً مبيناً مقدار الدوران.',
    suggestedQuestionEn: 'Given z₁ = 3 + i, compute z₂ = i · z₁ and describe the geometric rotation on the Argand plane.',
    suggestedAnswerAr: '<p>ع₂ = ت(٣ + ت) = −١ + ٣ت، أي دوران حول نقطة الأصل بزاوية +٩٠° عكس عقارب الساعة.</p>',
    suggestedAnswerEn: '<p>z₂ = i(3 + i) = -1 + 3i, a +90° counterclockwise rotation about the origin.</p>',
    scene: baseArgand({
      presetKey: 'complex_multiplication_rotation',
      xMin: -3, xMax: 4, yMin: -2, yMax: 4,
      complexNumbers: [
        { id: 'z1', re: 3, im: 1, label: 'ع₁ = ٣ + ت', color: '#1d4ed8', showPolar: true, showProjections: true },
        { id: 'z2', re: -1, im: 3, label: 'ت × ع₁ = −١ + ٣ت', color: '#dc2626', showPolar: true, showProjections: true },
      ],
    }),
  },
  {
    key: 'sequence_infinite_geometric_decay',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'المتسلسلة الهندسية اللانهائية المتقاربة (|ر| < ١)',
    titleEn: 'Convergent Infinite Geometric Series (|r| < 1)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'تمثل النقاط حدود متتابعة هندسية متناقصة (٤ ، ٢ ، ١ ، ٠٫٥ ...). أثبت تقارب متسلسلتها اللانهائية وأوجد جـ_∞.',
    suggestedQuestionEn: 'The points plot a geometric sequence (4, 2, 1, 0.5, ...). Prove convergence and find S_∞.',
    suggestedAnswerAr: '<p>أ = ٤ ، ر = ١/٢ (|ر| < ١ متقاربة)، جـ_∞ = ٤ ÷ (١ − ١/٢) = ٨.</p>',
    suggestedAnswerEn: '<p>a₁ = 4, r = 1/2 (|r| < 1 converges), S_∞ = 4 / (1 - 1/2) = 8.</p>',
    scene: baseCartesian({
      presetKey: 'sequence_infinite_geometric_decay',
      domain: 'sequences_conics',
      xMin: 0, xMax: 6, yMin: -0.5, yMax: 5, stepX: 1, stepY: 1,
      functions: [{ id: 'inf_g', expression: '4*(0.5)^(x - 1)', label: 'حₙ = ٤ × (٠٫٥)^(ن − ١)', color: '#059669', style: 'dashed', domainMin: 1, domainMax: 5.5 }],
      points: [
        { id: 'g1', x: 1, y: 4, kind: 'solid', color: '#1d4ed8', showCoords: true },
        { id: 'g2', x: 2, y: 2, kind: 'solid', color: '#1d4ed8', showCoords: true },
        { id: 'g3', x: 3, y: 1, kind: 'solid', color: '#1d4ed8', showCoords: true },
        { id: 'g4', x: 4, y: 0.5, kind: 'solid', color: '#1d4ed8', showCoords: true },
      ],
    }),
  },
  {
    key: 'sequence_sigma_summation_table',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'متسلسلة المجموع سيجما ∑(٢ك + ١)',
    titleEn: 'Sigma Summation Series ∑(2k + 1)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'احسب قيمة المجموع ∑ من ك = ١ إلى ٥ للعبارة (٢ك + ١) باستخدام الجدول المقابل.',
    suggestedQuestionEn: 'Evaluate the finite series ∑(2k + 1) from k = 1 to 5 using the partial terms table.',
    suggestedAnswerAr: '<p>الحدود ٣ + ٥ + ٧ + ٩ + ١١ = ٣٥، أو باستخدام جـ_٥ = (٥/٢)(٣ + ١١) = ٣٥.</p>',
    suggestedAnswerEn: '<p>Terms 3 + 5 + 7 + 9 + 11 = 35, or S₅ = (5/2)(3 + 11) = 35.</p>',
    scene: {
      presetKey: 'sequence_sigma_summation_table',
      domain: 'sequences_conics',
      mode: 'function_table',
      width: 540, height: 320,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      functionTable: {
        title: 'متسلسلة المجموع سيجما',
        ruleLabel: '∑ (٢ك + ١) ، ك = ١..٥',
        inputHeader: 'الرتبة (ك)',
        outputHeader: 'الحد (٢ك + ١)',
        rows: [
          { input: '١', output: '٣' },
          { input: '٢', output: '٥' },
          { input: '٣', output: '٧' },
          { input: '٤', output: '٩' },
          { input: '٥', output: '١١' },
        ],
        accentColor: '#1d4ed8',
      },
    },
  },
  {
    key: 'sequence_arithmetic_means_table',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'الأوساط الحسابية بين عددين (٤ ، ... ، ١٩)',
    titleEn: 'Arithmetic Means Insertion Table (4 to 19)',
    categoryAr: 'المتتابعات والقطوع الجبرية',
    categoryEn: 'Sequences & Conics',
    suggestedQuestionAr: 'أُدخل ٤ أوساط حسابية بين العددين ٤ و ١٩ كما بالجدول. أوجد الأساس د وقيمتي الوسطين الأوسطين.',
    suggestedQuestionEn: '4 arithmetic means are inserted between 4 and 19. Find common difference d and the missing terms.',
    suggestedAnswerAr: '<p>عدد الحدود ن = ٦ ⇐ ٤ + ٥د = ١٩ ⇐ د = ٣، والأوساط هي ٧ ، ١٠ ، ١٣ ، ١٦.</p>',
    suggestedAnswerEn: '<p>6 total terms → 4 + 5d = 19 → d = 3; inserted means are 7, 10, 13, 16.</p>',
    scene: {
      presetKey: 'sequence_arithmetic_means_table',
      domain: 'sequences_conics',
      mode: 'function_table',
      width: 540, height: 320,
      numeralMode: 'arabic_indic', axisLang: 'ar',
      xMin: -5, xMax: 5, yMin: -4, yMax: 4, stepX: 1, stepY: 1,
      functions: [], points: [], segments: [], intervals: [], annotations: [],
      functionTable: {
        title: 'الأوساط الحسابية',
        ruleLabel: 'الحد العام: حₙ = ٤ + (ن − ١)د',
        inputHeader: 'رتبة الحد (ن)',
        outputHeader: 'القيمة (حₙ)',
        rows: [
          { input: '١ (الأول)', output: '٤' },
          { input: '٢', output: '؟' },
          { input: '٣', output: '؟' },
          { input: '٦ (الأخير)', output: '١٩' },
        ],
        accentColor: '#d97706',
      },
    },
  },
  {
    key: 'natural_log_ln_curve',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'دالة اللوغاريتم الطبيعي (لط س / ln x)',
    titleEn: 'Natural Logarithm Curve ln(x)',
    categoryAr: 'اللوغاريتمات والأسس الطبيعية',
    categoryEn: 'Natural Log & Exponentials',
    suggestedQuestionAr: 'من منحنى دالة اللوغاريتم الطبيعي د(س) = لط(س)، حدد المجال والمدى ومعادلة خط التقارب ونقطة تقاطعه مع السينات.',
    suggestedQuestionEn: 'From the graph of f(x) = ln(x), state its domain, range, vertical asymptote, and x-intercept.',
    suggestedAnswerAr: '<p>المجال (٠ ، ∞)، المدى ح، خط التقارب الرأسي س = ٠، ويقطع محور السينات عند (١ ، ٠)، و لط(هـ) = ١.</p>',
    suggestedAnswerEn: '<p>Domain (0, ∞), Range ℝ, vertical asymptote x = 0, x-intercept (1, 0), and ln(e) = 1.</p>',
    scene: baseCartesian({
      presetKey: 'natural_log_ln_curve',
      domain: 'polynomials_functions',
      xMin: -1, xMax: 7, yMin: -3, yMax: 3,
      functions: [{ id: 'ln_fn', expression: 'ln(x)', label: 'د(س) = لط(س)', color: '#059669', style: 'solid', showRoots: true }],
      points: [
        { id: 'ln_1', x: 1, y: 0, label: '(١ ، ٠)', kind: 'root', color: '#dc2626', showCoords: false },
        { id: 'ln_e', x: 2.72, y: 1, label: '(هـ ، ١)', kind: 'solid', color: '#1d4ed8', showCoords: false },
      ],
      segments: [{ id: 'va_0', x1: 0, y1: -3, x2: 0, y2: 3, style: 'asymptote', color: '#dc2626', label: 'س = ٠' }],
    }),
  },
  {
    key: 'natural_exp_and_ln_inverse',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'الدالة الأسية الطبيعية هـ^س ومعكوسها لط(س)',
    titleEn: 'Natural Exponential e^x & Inverse ln(x)',
    categoryAr: 'اللوغاريتمات والأسس الطبيعية',
    categoryEn: 'Natural Log & Exponentials',
    suggestedQuestionAr: 'يوضح الشكل الدالة الأسية الطبيعية هـ^س ومعكوسها اللوغاريتم الطبيعي لط(س). اكتب محور التماثل وأوجد قيمة لط(هـ²).',
    suggestedQuestionEn: 'The graph shows f(x) = e^x and f⁻¹(x) = ln(x). State the line of symmetry and evaluate ln(e²).',
    suggestedAnswerAr: '<p>محور التماثل هو المستقيم ص = س، وقيمة لط(هـ²) = ٢.</p>',
    suggestedAnswerEn: '<p>Symmetry line is y = x, and ln(e²) = 2.</p>',
    scene: baseCartesian({
      presetKey: 'natural_exp_and_ln_inverse',
      domain: 'polynomials_functions',
      xMin: -3, xMax: 6, yMin: -3, yMax: 6,
      functions: [
        { id: 'ex_f', expression: 'e^x', label: 'د(س) = هـ^س', color: '#dc2626', style: 'solid' },
        { id: 'ln_f', expression: 'ln(x)', label: 'د⁻¹(س) = لط(س)', color: '#059669', style: 'solid' },
        { id: 'id_f', expression: 'x', label: 'ص = س', color: '#64748b', style: 'dashed' },
      ],
      points: [
        { id: 'p01', x: 0, y: 1, kind: 'solid', color: '#dc2626', showCoords: true },
        { id: 'p10', x: 1, y: 0, kind: 'solid', color: '#059669', showCoords: true },
      ],
    }),
  },
  {
    key: 'logarithm_shifted_domain',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'دالة لوغاريتمية مزاحة: لو₂(س − ٢) + ١',
    titleEn: 'Shifted Logarithm log₂(x - 2) + 1',
    categoryAr: 'اللوغاريتمات والأسس الطبيعية',
    categoryEn: 'Natural Log & Exponentials',
    suggestedQuestionAr: 'أوجد مجال الدالة د(س) = لو₂(س − ٢) + ١ ومعادلة خط تقاربها الرأسي من الرسم المقابل.',
    suggestedQuestionEn: 'Determine the domain and vertical asymptote of f(x) = log₂(x - 2) + 1 from the graph.',
    suggestedAnswerAr: '<p>يشترط س − ٢ > ٠ ⇐ المجال (٢ ، ∞)، وخط التقارب الرأسي س = ٢.</p>',
    suggestedAnswerEn: '<p>Requires x - 2 > 0 → Domain (2, ∞), vertical asymptote x = 2.</p>',
    scene: baseCartesian({
      presetKey: 'logarithm_shifted_domain',
      domain: 'polynomials_functions',
      xMin: -1, xMax: 8, yMin: -3, yMax: 5,
      functions: [{ id: 'lg_sh', expression: 'log(2, x - 2) + 1', label: 'د(س) = لو₂(س − ٢) + ١', color: '#7c3aed', style: 'solid' }],
      segments: [{ id: 'va_2', x1: 2, y1: -3, x2: 2, y2: 5, style: 'asymptote', color: '#dc2626', label: 'س = ٢' }],
      points: [{ id: 'pt3', x: 3, y: 1, kind: 'solid', color: '#059669', showCoords: true }],
    }),
  },
  {
    key: 'primary_signed_integer_hops',
    domain: 'foundations_arithmetic',
    gradeBand: 'primary',
    titleAr: 'القفزات على خط الأعداد للأعداد الصحيحة السالبة والموجبة',
    titleEn: 'Signed Integer Addition & Subtraction Hops',
    categoryAr: 'خط الأعداد والعمليات الأساسية',
    categoryEn: 'Number Line Operations',
    suggestedQuestionAr: 'احسب ناتج العملية (−٣) + ٧ باستخدام قفزات خط الأعداد الموضحة.',
    suggestedQuestionEn: 'Find the value of (−3) + 7 using the number line jumps shown.',
    suggestedAnswerAr: '<p>نبدأ من −٣ ونقفز ٧ وحدات جهة اليمين لنصل إلى الناتج = +٤.</p>',
    suggestedAnswerEn: '<p>Start at −3 and jump 7 units right to land at +4.</p>',
    scene: baseNumberLine({
      presetKey: 'primary_signed_integer_hops',
      domain: 'foundations_arithmetic',
      xMin: -5, xMax: 6,
      points: [
        { id: 'st', x: -3, y: 0, label: 'البداية (−٣)', kind: 'solid', color: '#dc2626', showCoords: false },
        { id: 'en', x: 4, y: 0, label: 'الناتج (٤)', kind: 'solid', color: '#059669', showCoords: false },
      ],
      numberLineJumps: [
        { id: 'j1', from: -3, to: 0, label: '+٣', color: '#1d4ed8' },
        { id: 'j2', from: 0, to: 4, label: '+٤', color: '#059669' },
      ],
    }),
  },
  {
    key: 'inequality_compound_and',
    domain: 'inequalities_intervals',
    gradeBand: 'preparatory',
    titleAr: 'متباينة مركبة تقاطعية: −٢ < س ≤ ٤',
    titleEn: 'Compound Intersection Inequality: −2 < x ≤ 4',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'عبّر عن المتباينة الموضحة على خط الأعداد بصورة فترة نصف مفتوحة واذكر الأعداد الصحيحة التي تنتمي إليها.',
    suggestedQuestionEn: 'Express the graphed compound inequality in interval notation and list its integer solutions.',
    suggestedAnswerAr: '<p>الفترة (−٢ ، ٤]، والأعداد الصحيحة هي: {−١ ، ٠ ، ١ ، ٢ ، ٣ ، ٤}.</p>',
    suggestedAnswerEn: '<p>Interval (−2, 4]; integer solutions: {−1, 0, 1, 2, 3, 4}.</p>',
    scene: baseNumberLine({
      presetKey: 'inequality_compound_and',
      domain: 'inequalities_intervals',
      xMin: -5, xMax: 6,
      intervals: [
        { id: 'iv1', from: -2, to: 4, fromInclusive: false, toInclusive: true, color: '#1d4ed8', label: '(−٢ ، ٤]' },
      ],
    }),
  },
  {
    key: 'inequality_abs_greater_or',
    domain: 'inequalities_intervals',
    gradeBand: 'secondary',
    titleAr: 'متباينة القيمة المطلقة الاتحادية: |س| ≥ ٣',
    titleEn: 'Absolute Value Union Inequality: |x| ≥ 3',
    categoryAr: 'المتباينات والفترات',
    categoryEn: 'Inequalities & Intervals',
    suggestedQuestionAr: 'أوجد مجموعة حل المتباينة |س| ≥ ٣ على خط الأعداد وبصورة اتحاد فترتين.',
    suggestedQuestionEn: 'Find the solution set of |x| ≥ 3 on the number line using union interval notation.',
    suggestedAnswerAr: '<p>س ∈ (−∞ ، −٣] ∪ [٣ ، ∞)، أو ح − (−٣ ، ٣).</p>',
    suggestedAnswerEn: '<p>x ∈ (−∞, −3] ∪ [3, ∞), equivalently ℝ \\ (−3, 3).</p>',
    scene: baseNumberLine({
      presetKey: 'inequality_abs_greater_or',
      domain: 'inequalities_intervals',
      xMin: -6, xMax: 6,
      intervals: [
        { id: 'ivL', from: null, to: -3, fromInclusive: false, toInclusive: true, color: '#dc2626' },
        { id: 'ivR', from: 3, to: null, fromInclusive: true, toInclusive: false, color: '#dc2626' },
      ],
    }),
  },
  {
    key: 'quadratic_two_parabolas_intersection',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'تقاطع منحنيين تربيعيين: س² − ٢ و ٤ − س²',
    titleEn: 'Intersection of Two Parabolas',
    categoryAr: 'الدوال التربيعية وكثيرات الحدود',
    categoryEn: 'Quadratic & Polynomial Systems',
    suggestedQuestionAr: 'أوجد إحداثيات نقطتي تقاطع المنحنيين د(س) = س² − ٢ و هـ(س) = ٤ − س² جبرياً ومن الرسم.',
    suggestedQuestionEn: 'Find the intersection points of f(x) = x² − 2 and g(x) = 4 − x².',
    suggestedAnswerAr: '<p>بالمساواة: ٢س² = ٦ ⇐ س = ±√٣ ، ص = ١ ⇐ النقطتان (±√٣ ، ١).</p>',
    suggestedAnswerEn: '<p>Set equal: 2x² = 6 → x = ±√3, y = 1 → (±√3, 1).</p>',
    scene: baseCartesian({
      presetKey: 'quadratic_two_parabolas_intersection',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 4, yMin: -4, yMax: 5,
      functions: [
        { id: 'f1', expression: 'x^2 - 2', label: 'س² − ٢', color: '#1d4ed8', style: 'solid' },
        { id: 'f2', expression: '4 - x^2', label: '٤ − س²', color: '#dc2626', style: 'solid' },
      ],
      points: [
        { id: 'ip1', x: -1.73, y: 1, kind: 'solid', color: '#059669', showCoords: true },
        { id: 'ip2', x: 1.73, y: 1, kind: 'solid', color: '#059669', showCoords: true },
      ],
    }),
  },
  {
    key: 'cubic_local_extrema_symmetry',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'دالة تكعيبية متماثلة حول الأصل: س³ − ٣س',
    titleEn: 'Odd Cubic Function with Local Extrema',
    categoryAr: 'الدوال التربيعية وكثيرات الحدود',
    categoryEn: 'Polynomials & Symmetry',
    suggestedQuestionAr: 'حدد من الرسم ما إذا كانت الدالة د(س) = س³ − ٣س فردية أم زوجية، واكتب نقطتي القيمة العظمى والصغرى المحليتين.',
    suggestedQuestionEn: 'Determine whether f(x) = x³ − 3x is odd or even and identify its local maximum and minimum points.',
    suggestedAnswerAr: '<p>الدالة فردية متماثلة حول نقطة الأصل؛ العظمى المحلية (−١ ، ٢) والصغرى المحلية (١ ، −٢).</p>',
    suggestedAnswerEn: '<p>Odd function symmetric about the origin; local max (−1, 2) and local min (1, −2).</p>',
    scene: baseCartesian({
      presetKey: 'cubic_local_extrema_symmetry',
      domain: 'polynomials_functions',
      xMin: -3, xMax: 3, yMin: -4, yMax: 4,
      functions: [{ id: 'cub', expression: 'x^3 - 3*x', label: 'د(س) = س³ − ٣س', color: '#7c3aed', style: 'solid', showRoots: true }],
      points: [
        { id: 'lmx', x: -1, y: 2, label: 'عظمى', kind: 'vertex', color: '#059669', showCoords: true },
        { id: 'lmn', x: 1, y: -2, label: 'صغرى', kind: 'vertex', color: '#dc2626', showCoords: true },
      ],
    }),
  },
  {
    key: 'rational_oblique_asymptote',
    domain: 'polynomials_functions',
    gradeBand: 'university',
    titleAr: 'دالة كسرية بخط تقارب مائل: س + ١/س',
    titleEn: 'Rational Function with Oblique Asymptote y = x',
    categoryAr: 'الدوال الكسرية وخطوط التقارب',
    categoryEn: 'Rational Asymptotes',
    suggestedQuestionAr: 'اكتب معادلتي خطي التقارب الرأسي والمائل للدالة د(س) = س + ١/س من الرسم.',
    suggestedQuestionEn: 'State the vertical and oblique asymptote equations of f(x) = x + 1/x.',
    suggestedAnswerAr: '<p>خط التقارب الرأسي: س = ٠، وخط التقارب المائل: ص = س.</p>',
    suggestedAnswerEn: '<p>Vertical asymptote x = 0; oblique asymptote y = x.</p>',
    scene: baseCartesian({
      presetKey: 'rational_oblique_asymptote',
      domain: 'polynomials_functions',
      xMin: -5, xMax: 5, yMin: -5, yMax: 5,
      functions: [
        { id: 'rat', expression: 'x + 1/x', label: 'د(س) = س + ١/س', color: '#1d4ed8', style: 'solid' },
        { id: 'ob', expression: 'x', label: 'ص = س', color: '#dc2626', style: 'dashed' },
      ],
      segments: [{ id: 'va', x1: 0, y1: -5, x2: 0, y2: 5, style: 'asymptote', color: '#dc2626' }],
    }),
  },
  {
    key: 'abs_value_shifted_vertex',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'إزاحة دالة القيمة المطلقة: |س − ٢| − ٣',
    titleEn: 'Shifted Absolute Value: |x − 2| − 3',
    categoryAr: 'التحويلات الهندسية للدوال',
    categoryEn: 'Function Transformations',
    suggestedQuestionAr: 'حدد نقطة رأس الدالة ومداها وأصفارها من التمثيل البياني للدالة د(س) = |س − ٢| − ٣.',
    suggestedQuestionEn: 'Find the vertex, range, and x-intercepts of f(x) = |x − 2| − 3.',
    suggestedAnswerAr: '<p>الرأس (٢ ، −٣)، المدى [−٣ ، ∞)، وأصفار الدالة س = −١ و س = ٥.</p>',
    suggestedAnswerEn: '<p>Vertex (2, −3), range [−3, ∞), roots x = −1 and x = 5.</p>',
    scene: baseCartesian({
      presetKey: 'abs_value_shifted_vertex',
      domain: 'polynomials_functions',
      xMin: -3, xMax: 7, yMin: -4, yMax: 5,
      functions: [{ id: 'abs', expression: 'abs(x - 2) - 3', label: '|س − ٢| − ٣', color: '#059669', style: 'solid', showRoots: true }],
      points: [{ id: 'vx', x: 2, y: -3, label: 'رأس', kind: 'vertex', color: '#dc2626', showCoords: true }],
    }),
  },
  {
    key: 'radical_transformed_curve',
    domain: 'polynomials_functions',
    gradeBand: 'secondary',
    titleAr: 'دالة الجذر التربيعي المزاحة: √(س + ٣) − ١',
    titleEn: 'Shifted Square Root Function: √(x + 3) − 1',
    categoryAr: 'الدوال الجذرية والمجال',
    categoryEn: 'Radical Functions',
    suggestedQuestionAr: 'أوجد مجال ومدى الدالة د(س) = √(س + ٣) − ١ ونقطة تقاطعها مع محور السينات.',
    suggestedQuestionEn: 'Find the domain, range, and x-intercept of f(x) = √(x + 3) − 1.',
    suggestedAnswerAr: '<p>المجال [−٣ ، ∞)، المدى [−١ ، ∞)، وتقطع السينات عند (−٢ ، ٠).</p>',
    suggestedAnswerEn: '<p>Domain [−3, ∞), range [−1, ∞), x-intercept at (−2, 0).</p>',
    scene: baseCartesian({
      presetKey: 'radical_transformed_curve',
      domain: 'polynomials_functions',
      xMin: -4, xMax: 6, yMin: -2, yMax: 4,
      functions: [{ id: 'rad', expression: 'sqrt(x + 3) - 1', label: '√(س + ٣) − ١', color: '#d97706', style: 'solid' }],
      points: [
        { id: 'sp', x: -3, y: -1, kind: 'solid', color: '#dc2626', showCoords: true },
        { id: 'rt', x: -2, y: 0, kind: 'root', color: '#059669', showCoords: true },
      ],
    }),
  },
  {
    key: 'complex_modulus_circle_locus',
    domain: 'complex_numbers_argand',
    gradeBand: 'university',
    titleAr: 'المحل الهندسي دائرة في مستوى أرجاند: |ع| = ٣',
    titleEn: 'Complex Locus Circle |z| = 3 on Argand Plane',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'صف المحل الهندسي لمجموعة النقاط التي تحقق |ع| = ٣، واكتب مثالين لعددين مركبين يقعان عليها.',
    suggestedQuestionEn: 'Describe the locus |z| = 3 in the Argand plane and give two complex numbers on it.',
    suggestedAnswerAr: '<p>دائرة مركزها الأصل ونصف قطرها ٣، ومن نقاطها: ٣ ، −٣ ، ٣ت ، −٣ت.</p>',
    suggestedAnswerEn: '<p>A circle centered at the origin with radius 3 (e.g., 3, 3i, −3, −3i).</p>',
    scene: baseArgand({
      presetKey: 'complex_modulus_circle_locus',
      xMin: -4, xMax: 4, yMin: -4, yMax: 4,
      complexNumbers: [
        { id: 'z1', re: 3, im: 0, label: 'ع₁ = ٣', color: '#1d4ed8', showPolar: true },
        { id: 'z2', re: 0, im: 3, label: 'ع₂ = ٣ت', color: '#059669', showPolar: true },
        { id: 'z3', re: -2.12, im: 2.12, label: 'ع₃', color: '#dc2626', showPolar: true },
      ],
    }),
  },
  {
    key: 'complex_perpendicular_bisector',
    domain: 'complex_numbers_argand',
    gradeBand: 'university',
    titleAr: 'منتصف القطعة ومحور التماثل بين عددين مركبين',
    titleEn: 'Midpoint & Equidistant Bisector in Argand Plane',
    categoryAr: 'الأعداد المركبة ومستوى أرجاند',
    categoryEn: 'Complex Numbers & Argand',
    suggestedQuestionAr: 'أوجد العدد المركب الممثل لنقطة المنتصف بين ع₁ = −٢ + ٢ت وع₂ = ٤ + ٢ت.',
    suggestedQuestionEn: 'Find the complex number representing the midpoint between z₁ = −2 + 2i and z₂ = 4 + 2i.',
    suggestedAnswerAr: '<p>ع_م = (ع₁ + ع₂) / ٢ = (٢ + ٤ت) / ٢ = ١ + ٢ت.</p>',
    suggestedAnswerEn: '<p>z_mid = (z₁ + z₂) / 2 = 1 + 2i.</p>',
    scene: baseArgand({
      presetKey: 'complex_perpendicular_bisector',
      xMin: -4, xMax: 5, yMin: -2, yMax: 4,
      complexNumbers: [
        { id: 'z1', re: -2, im: 2, label: 'ع₁', color: '#dc2626', showProjections: true },
        { id: 'z2', re: 4, im: 2, label: 'ع₂', color: '#1d4ed8', showProjections: true },
        { id: 'zm', re: 1, im: 2, label: 'المنتصف', color: '#059669', showProjections: false },
      ],
      segments: [{ id: 'bis', x1: 1, y1: -2, x2: 1, y2: 4, style: 'dashed', color: '#059669', label: 'ح = ١' }],
    }),
  },
  {
    key: 'linear_three_lines_triangle',
    domain: 'linear_equations_systems',
    gradeBand: 'preparatory',
    titleAr: 'المثلث المحصور بين ٣ مستقيمات',
    titleEn: 'Triangle Enclosed by Three Linear Equations',
    categoryAr: 'الأنظمة الخطية والمستقيمات',
    categoryEn: 'Linear Systems',
    suggestedQuestionAr: 'احسب مساحة المثلث المحصور بين المستقيم ص = ٢س + ٤ ومحوري الإحداثيات.',
    suggestedQuestionEn: 'Calculate the area of the triangle bounded by y = 2x + 4 and the coordinate axes.',
    suggestedAnswerAr: '<p>يقطع السينات عند (−٢ ، ٠) والصادات عند (٠ ، ٤)؛ المساحة = ½ × ٢ × ٤ = ٤ وحدات مربعة.</p>',
    suggestedAnswerEn: '<p>Intercepts at (−2, 0) and (0, 4); Area = ½ × 2 × 4 = 4 sq units.</p>',
    scene: baseCartesian({
      presetKey: 'linear_three_lines_triangle',
      domain: 'linear_equations_systems',
      xMin: -4, xMax: 3, yMin: -1, yMax: 5,
      functions: [{ id: 'ln1', expression: '2*x + 4', label: 'ص = ٢س + ٤', color: '#1d4ed8', style: 'solid', showRoots: true }],
      points: [
        { id: 'pa', x: -2, y: 0, kind: 'root', color: '#dc2626', showCoords: true },
        { id: 'pb', x: 0, y: 4, kind: 'solid', color: '#059669', showCoords: true },
      ],
    }),
  },
  {
    key: 'conic_parabola_focus_directrix',
    domain: 'sequences_conics',
    gradeBand: 'secondary',
    titleAr: 'القطع المكافئ القياسي مع البؤرة والدليل',
    titleEn: 'Standard Parabola x² = 4y with Focus & Directrix',
    categoryAr: 'القطوع المخروطية',
    categoryEn: 'Conic Sections',
    suggestedQuestionAr: 'للقطع المكافئ س² = ٤ص، اكتب إحداثيات البؤرة ومعادلة خط الدليل.',
    suggestedQuestionEn: 'For the parabola x² = 4y, write the coordinates of the focus and the directrix equation.',
    suggestedAnswerAr: '<p>٤أ = ٤ ⇐ أ = ١؛ البؤرة (٠ ، ١) ومعادلة الدليل ص = −١.</p>',
    suggestedAnswerEn: '<p>4p = 4 → p = 1; focus (0, 1) and directrix y = −1.</p>',
    scene: baseCartesian({
      presetKey: 'conic_parabola_focus_directrix',
      domain: 'sequences_conics',
      xMin: -5, xMax: 5, yMin: -3, yMax: 6,
      functions: [{ id: 'par', expression: '0.25*x^2', label: 'س² = ٤ص', color: '#7c3aed', style: 'solid' }],
      points: [{ id: 'foc', x: 0, y: 1, label: 'البؤرة', kind: 'solid', color: '#dc2626', showCoords: true }],
      segments: [{ id: 'dir', x1: -5, y1: -1, x2: 5, y2: -1, style: 'asymptote', color: '#059669', label: 'الدليل ص = −١' }],
    }),
  },
];

// ======================== PURE SVG STRING BUILDER & PNG RASTERIZER ========================

function escXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHalfPlanePolygonPoints(
  iq: AlgebraInequalityRegion,
  scene: AlgebraScene
): string | null {
  const fn = compileMathExpression(iq.expression);
  if (!fn) return null;
  const xMin = scene.xMin;
  const xMax = scene.xMax;
  const yMin = scene.yMin;
  const yMax = scene.yMax;
  const N = 40;
  const poly: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= N; i++) {
    const wx = xMin + ((xMax - xMin) * i) / N;
    const wy = fn(wx);
    if (!Number.isFinite(wy)) continue;
    const clampedY = Math.max(yMin, Math.min(yMax, wy));
    poly.push(worldToSvg(wx, clampedY, scene));
  }
  if (poly.length < 2) return null;
  const capY = iq.relation === 'gt' || iq.relation === 'gte' ? yMax : yMin;
  poly.push(worldToSvg(xMax, capY, scene));
  poly.push(worldToSvg(xMin, capY, scene));
  return poly.map((p) => `${p.x},${p.y}`).join(' ');
}

function renderMatrixBracketSvg(
  x: number,
  y: number,
  w: number,
  h: number,
  brackets: 'square' | 'determinant' | 'round' | 'augmented',
  rows: string[][],
  mode: GeometryNumeralMode,
  axisLang: 'ar' | 'en'
): string {
  const rCount = Math.max(1, rows.length);
  const cCount = Math.max(1, rows[0]?.length || 1);
  const cellW = (w - 20) / cCount;
  const cellH = (h - 16) / rCount;
  let out = '';
  if (brackets === 'determinant') {
    out += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}" stroke="#0f172a" stroke-width="2.2" />`;
    out += `<line x1="${x + w}" y1="${y}" x2="${x + w}" y2="${y + h}" stroke="#0f172a" stroke-width="2.2" />`;
  } else if (brackets === 'round') {
    out += `<path d="M ${x + 10} ${y} Q ${x - 2} ${y + h / 2} ${x + 10} ${y + h}" fill="none" stroke="#0f172a" stroke-width="2.2" />`;
    out += `<path d="M ${x + w - 10} ${y} Q ${x + w + 2} ${y + h / 2} ${x + w - 10} ${y + h}" fill="none" stroke="#0f172a" stroke-width="2.2" />`;
  } else {
    out += `<path d="M ${x + 10} ${y} L ${x} ${y} L ${x} ${y + h} L ${x + 10} ${y + h}" fill="none" stroke="#0f172a" stroke-width="2.2" />`;
    out += `<path d="M ${x + w - 10} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x + w - 10} ${y + h}" fill="none" stroke="#0f172a" stroke-width="2.2" />`;
    if (brackets === 'augmented' && cCount >= 2) {
      const divX = x + 10 + cellW * (cCount - 1);
      out += `<line x1="${divX}" y1="${y + 4}" x2="${divX}" y2="${y + h - 4}" stroke="#64748b" stroke-width="1.6" stroke-dasharray="4 3" />`;
    }
  }
  for (let r = 0; r < rCount; r++) {
    for (let c = 0; c < cCount; c++) {
      const cx = x + 10 + cellW * (c + 0.5);
      const cy = y + 8 + cellH * (r + 0.5) + 5;
      const cellTxt = localizeAlgebraLabel(rows[r]?.[c] ?? '0', mode, axisLang);
      out += `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="16" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(cellTxt)}</text>`;
    }
  }
  return out;
}

function renderAlgebraSvgText(
  x: number,
  y: number,
  rawText: string,
  axisLang: 'ar' | 'en',
  mode: GeometryNumeralMode,
  opts: {
    textAnchor?: 'start' | 'middle' | 'end';
    fontSize?: number;
    fontWeight?: string | number;
    fill?: string;
    direction?: 'ltr' | 'rtl';
  } = {}
): string {
  const fs = opts.fontSize ?? 11;
  const fw = opts.fontWeight ?? 700;
  const fill = opts.fill ?? '#0f172a';
  const anchorAttr = opts.textAnchor ? ` text-anchor="${opts.textAnchor}"` : '';
  const dirAttr = opts.direction ? ` direction="${opts.direction}"` : '';
  const runs = splitAlgebraSubSupRuns(rawText, axisLang, mode);
  if (runs.length === 0) return '';
  if (runs.length === 1 && runs[0].kind === 'normal') {
    return `<text x="${x}" y="${y}"${anchorAttr}${dirAttr} font-size="${fs}" font-weight="${fw}" fill="${escXml(fill)}" font-family="Cairo, system-ui, sans-serif">${escXml(runs[0].text)}</text>`;
  }
  let dyOffset = 0;
  const tspans = runs
    .map((r) => {
      const targetDy = r.kind === 'sub' ? 3.5 : r.kind === 'sup' ? -4.5 : 0;
      const stepDy = targetDy - dyOffset;
      dyOffset = targetDy;
      const dyAttr = stepDy !== 0 ? ` dy="${stepDy}"` : '';
      const fAttr = r.kind === 'normal' ? '' : ` font-size="74%"`;
      return `<tspan${dyAttr}${fAttr}>${escXml(r.text)}</tspan>`;
    })
    .join('');
  return `<text x="${x}" y="${y}"${anchorAttr}${dirAttr} font-size="${fs}" font-weight="${fw}" fill="${escXml(fill)}" font-family="Cairo, system-ui, sans-serif">${tspans}</text>`;
}

export function buildAlgebraSvgString(scene: AlgebraScene): string {
  const W = scene.width || 540;
  const H = scene.height || 340;
  const mode = scene.numeralMode || 'arabic_indic';
  const axisLang: 'ar' | 'en' = scene.axisLang === 'en' ? 'en' : 'ar';
  const uid = `alg_${Math.abs(W * 31 + H * 17)}`;
  const parts: string[] = [];

  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" direction="ltr" style="direction:ltr">`);
  parts.push(
    `<defs>
      <marker id="${uid}_arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="context-stroke" />
      </marker>
      <clipPath id="${uid}_plotclip">
        <rect x="${getAlgebraPlotBox(scene).padL}" y="${getAlgebraPlotBox(scene).padT}" width="${getAlgebraPlotBox(scene).plotW}" height="${getAlgebraPlotBox(scene).plotH}" />
      </clipPath>
    </defs>`
  );
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff" />`);

  if (scene.mode === 'cartesian' || scene.mode === 'argand_plane') {
    const box = getAlgebraPlotBox(scene);
    const stepX = Math.max(0.25, scene.stepX || 1);
    const stepY = Math.max(0.25, scene.stepY || 1);

    if (scene.showGrid !== false) {
      const startX = Math.ceil(scene.xMin / stepX) * stepX;
      for (let gx = startX; gx <= scene.xMax + 1e-6; gx += stepX) {
        const pt = worldToSvg(gx, scene.yMin, scene);
        parts.push(`<line x1="${pt.x}" y1="${box.padT}" x2="${pt.x}" y2="${box.padT + box.plotH}" stroke="#e2e8f0" stroke-width="1" />`);
      }
      const startY = Math.ceil(scene.yMin / stepY) * stepY;
      for (let gy = startY; gy <= scene.yMax + 1e-6; gy += stepY) {
        const pt = worldToSvg(scene.xMin, gy, scene);
        parts.push(`<line x1="${box.padL}" y1="${pt.y}" x2="${box.padL + box.plotW}" y2="${pt.y}" stroke="#e2e8f0" stroke-width="1" />`);
      }
    }

    if (scene.mode === 'cartesian' && scene.inequalities && scene.inequalities.length > 0) {
      parts.push(`<g clip-path="url(#${uid}_plotclip)">`);
      for (const iq of scene.inequalities) {
        const poly = buildHalfPlanePolygonPoints(iq, scene);
        if (poly) {
          parts.push(`<polygon points="${poly}" fill="${escXml(iq.color || '#2563eb')}" fill-opacity="0.16" />`);
        }
        const boundaryCurve: AlgebraFunctionCurve = {
          id: `${iq.id}_b`,
          expression: iq.expression,
          color: iq.color || '#2563eb',
          style: iq.relation === 'lt' || iq.relation === 'gt' ? 'dashed' : 'solid',
        };
        for (const pts of sampleFunctionPolylines(boundaryCurve, scene)) {
          parts.push(
            `<polyline points="${pts}" fill="none" stroke="${escXml(boundaryCurve.color)}" stroke-width="2.1" ${
              boundaryCurve.style === 'dashed' ? 'stroke-dasharray="6 4"' : ''
            } />`
          );
        }
      }
      parts.push(`</g>`);
    }

    if (scene.showAxes !== false) {
      const origin = worldToSvg(0, 0, scene);
      const yAxisX = Math.max(box.padL, Math.min(box.padL + box.plotW, origin.x));
      const xAxisY = Math.max(box.padT, Math.min(box.padT + box.plotH, origin.y));
      parts.push(`<line x1="${box.padL}" y1="${xAxisY}" x2="${box.padL + box.plotW + 8}" y2="${xAxisY}" stroke="#0f172a" stroke-width="1.6" marker-end="url(#${uid}_arrow)" />`);
      parts.push(`<line x1="${yAxisX}" y1="${box.padT + box.plotH}" x2="${yAxisX}" y2="${box.padT - 8}" stroke="#0f172a" stroke-width="1.6" marker-end="url(#${uid}_arrow)" />`);

      const defaultX = scene.mode === 'argand_plane' ? (axisLang === 'en' ? 'Re' : 'ح') : axisLang === 'en' ? 'x' : 'س';
      const defaultY = scene.mode === 'argand_plane' ? (axisLang === 'en' ? 'Im' : 'ت') : axisLang === 'en' ? 'y' : 'ص';
      const xLbl = scene.xAxisLabel ? localizeAlgebraLabel(scene.xAxisLabel, mode, axisLang) : defaultX;
      const yLbl = scene.yAxisLabel ? localizeAlgebraLabel(scene.yAxisLabel, mode, axisLang) : defaultY;
      const longXLbl = estimateAlgebraTextWidth(xLbl, 11.5) > 20;
      parts.push(
        renderAlgebraSvgText(
          longXLbl ? W - 6 : box.padL + box.plotW + 10,
          longXLbl ? Math.max(box.padT + 12, xAxisY - 8) : xAxisY + 4,
          xLbl,
          axisLang,
          mode,
          { textAnchor: longXLbl ? 'end' : 'start', fontSize: 11.5, fontWeight: 700, fill: '#0f172a' }
        )
      );
      parts.push(
        renderAlgebraSvgText(
          Math.max(36, Math.min(W - 36, yAxisX)),
          box.padT - 10,
          yLbl,
          axisLang,
          mode,
          { textAnchor: 'middle', fontSize: 11.5, fontWeight: 700, fill: '#0f172a' }
        )
      );

      if (scene.showAxisNumbers !== false) {
        const startX = Math.ceil(scene.xMin / stepX) * stepX;
        for (let gx = startX; gx <= scene.xMax + 1e-6; gx += stepX) {
          if (Math.abs(gx) < 1e-6) continue;
          const pt = worldToSvg(gx, 0, scene);
          parts.push(`<line x1="${pt.x}" y1="${xAxisY - 3}" x2="${pt.x}" y2="${xAxisY + 3}" stroke="#0f172a" stroke-width="1.1" />`);
          parts.push(`<text x="${pt.x}" y="${Math.min(H - 8, xAxisY + 14)}" text-anchor="middle" font-size="9.5" fill="#475569" font-family="Cairo, system-ui, sans-serif">${escXml(formatAlgebraNumber(gx, mode, 1))}</text>`);
        }
        const startY = Math.ceil(scene.yMin / stepY) * stepY;
        for (let gy = startY; gy <= scene.yMax + 1e-6; gy += stepY) {
          if (Math.abs(gy) < 1e-6) continue;
          const pt = worldToSvg(0, gy, scene);
          const imagSuffix = scene.mode === 'argand_plane' ? (axisLang === 'en' ? 'i' : 'ت') : '';
          parts.push(`<line x1="${yAxisX - 3}" y1="${pt.y}" x2="${yAxisX + 3}" y2="${pt.y}" stroke="#0f172a" stroke-width="1.1" />`);
          parts.push(`<text x="${Math.max(12, yAxisX - 7)}" y="${pt.y + 3}" text-anchor="end" font-size="9.5" fill="#475569" font-family="Cairo, system-ui, sans-serif">${escXml(formatAlgebraNumber(gy, mode, 1) + imagSuffix)}</text>`);
        }
      }
    }

    parts.push(`<g clip-path="url(#${uid}_plotclip)">`);
    if (scene.mode === 'cartesian') {
      for (const c of scene.functions || []) {
        const areaD = buildIntegralAreaPath(c, scene);
        if (areaD) {
          parts.push(`<path d="${areaD}" fill="${escXml(c.fillColor || c.color)}" fill-opacity="0.22" />`);
        }
        for (const pts of sampleFunctionPolylines(c, scene)) {
          parts.push(
            `<polyline points="${pts}" fill="none" stroke="${escXml(c.color || '#1d4ed8')}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${
              c.style === 'dashed' ? 'stroke-dasharray="6 4"' : ''
            } />`
          );
        }
      }
    }

    if (scene.mode === 'argand_plane') {
      const originSvg = worldToSvg(0, 0, scene);
      if (typeof scene.argandCircleRadius === 'number' && scene.argandCircleRadius > 0) {
        const edgeX = worldToSvg(scene.argandCircleRadius, 0, scene);
        const edgeY = worldToSvg(0, scene.argandCircleRadius, scene);
        const rx = Math.abs(edgeX.x - originSvg.x);
        const ry = Math.abs(edgeY.y - originSvg.y);
        parts.push(`<ellipse cx="${originSvg.x}" cy="${originSvg.y}" rx="${rx}" ry="${ry}" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 3" />`);
      }
      const cList = scene.complexNumbers || [];
      if (scene.argandPolygonConnect && cList.length >= 3) {
        const polyPts = cList.map((cn) => {
          const p = worldToSvg(cn.re, cn.im, scene);
          return `${p.x},${p.y}`;
        });
        parts.push(`<polygon points="${polyPts.join(' ')}" fill="#6366f1" fill-opacity="0.08" stroke="#6366f1" stroke-width="1.5" stroke-dasharray="4 3" />`);
      }
      for (const cn of cList) {
        const p = worldToSvg(cn.re, cn.im, scene);
        const col = cn.color || '#1d4ed8';
        if (cn.showProjections) {
          const px = worldToSvg(cn.re, 0, scene);
          const py = worldToSvg(0, cn.im, scene);
          parts.push(`<line x1="${p.x}" y1="${p.y}" x2="${px.x}" y2="${px.y}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 3" />`);
          parts.push(`<line x1="${p.x}" y1="${p.y}" x2="${py.x}" y2="${py.y}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 3" />`);
        }
        if (cn.showPolar) {
          const ang = Math.atan2(cn.im, cn.re);
          const arcR = 24;
          const ax = originSvg.x + arcR * Math.cos(ang);
          const ay = originSvg.y - arcR * Math.sin(ang);
          parts.push(`<path d="M ${originSvg.x + arcR} ${originSvg.y} A ${arcR} ${arcR} 0 ${ang < 0 ? 1 : 0} 0 ${ax.toFixed(2)} ${ay.toFixed(2)}" fill="none" stroke="#d97706" stroke-width="1.6" />`);
        }
        parts.push(
          `<line x1="${originSvg.x}" y1="${originSvg.y}" x2="${p.x}" y2="${p.y}" stroke="${escXml(col)}" stroke-width="2.5" ${
            cn.dashed ? 'stroke-dasharray="5 3"' : ''
          } marker-end="url(#${uid}_arrow)" />`
        );
        parts.push(`<circle cx="${p.x}" cy="${p.y}" r="4.2" fill="${escXml(col)}" />`);
        if (cn.showConjugate) {
          const pc = worldToSvg(cn.re, -cn.im, scene);
          const conjLbl = axisLang === 'en' ? `z̄ = ${cn.re} ${-cn.im >= 0 ? '+' : '-'} ${Math.abs(cn.im)}i` : `ع̄ = ${formatAlgebraNumber(cn.re, mode)} ${-cn.im >= 0 ? '+' : '−'} ${formatAlgebraNumber(Math.abs(cn.im), mode)}ت`;
          parts.push(`<line x1="${originSvg.x}" y1="${originSvg.y}" x2="${pc.x}" y2="${pc.y}" stroke="#dc2626" stroke-width="2.1" stroke-dasharray="5 3" marker-end="url(#${uid}_arrow)" />`);
          parts.push(`<line x1="${p.x}" y1="${p.y}" x2="${pc.x}" y2="${pc.y}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3 3" />`);
          parts.push(`<circle cx="${pc.x}" cy="${pc.y}" r="4" fill="#dc2626" />`);
          parts.push(`<text x="${pc.x + 8}" y="${pc.y + 4}" font-size="10.5" font-weight="700" fill="#dc2626" font-family="Cairo, system-ui, sans-serif">${escXml(conjLbl)}</text>`);
        }
      }
    }

    for (const seg of scene.segments || []) {
      const p1 = worldToSvg(seg.x1, seg.y1, scene);
      const p2 = worldToSvg(seg.x2, seg.y2, scene);
      const col = seg.color || '#0f172a';
      const dash = seg.style === 'dashed' || seg.style === 'asymptote' ? 'stroke-dasharray="6 4"' : '';
      const marker = seg.style === 'vector' || seg.style === 'ray' || seg.arrowEnd ? `marker-end="url(#${uid}_arrow)"` : '';
      parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${escXml(col)}" stroke-width="${seg.style === 'vector' ? 2.6 : 1.9}" ${dash} ${marker} />`);
      if (seg.label && !seg.hideLabel) {
        parts.push(`<text x="${((p1.x + p2.x) / 2 + (seg.labelDx ?? 0)).toFixed(1)}" y="${((p1.y + p2.y) / 2 - 7 + (seg.labelDy ?? 0)).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${escXml(col)}" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(seg.label, mode, axisLang))}</text>`);
      }
    }
    parts.push(`</g>`);

    if (scene.mode === 'argand_plane') {
      for (const cn of scene.complexNumbers || []) {
        if (!cn.label || cn.hideLabel) continue;
        const p = worldToSvg(cn.re, cn.im, scene);
        const lbl = localizeAlgebraLabel(cn.label, mode, axisLang);
        const rawX = p.x + (cn.re >= 0 ? 8 : -8) + (cn.labelDx ?? 0);
        const anchor = rawX > W - 80 ? 'end' : rawX < 80 ? 'start' : cn.re >= 0 ? 'start' : 'end';
        const clampedX = Math.max(14, Math.min(W - 14, rawX));
        const clampedY = Math.max(16, Math.min(H - 10, p.y + (cn.im >= 0 ? -8 : 14) + (cn.labelDy ?? 0)));
        parts.push(
          renderAlgebraSvgText(clampedX, clampedY, lbl, axisLang, mode, {
            textAnchor: anchor,
            fontSize: 11,
            fontWeight: 700,
            fill: cn.color || '#0f172a',
          })
        );
      }
    }

    if (scene.mode === 'cartesian') {
      (scene.functions || []).forEach((c, idx) => {
        if (!c.label || c.hideLabel) return;
        const lbl = localizeAlgebraLabel(c.label, mode, axisLang);
        const ly = Math.max(16, Math.min(H - 8, box.padT + 14 + idx * 20 + (c.labelDy ?? 0)));
        const pillW = Math.min(box.plotW - 8, Math.max(92, Math.ceil(estimateAlgebraTextWidth(lbl, 10.5) + 26)));
        const pillX = Math.max(8, Math.min(W - pillW - 8, box.padL + 8 + (c.labelDx ?? 0)));
        parts.push(`<rect x="${pillX}" y="${ly - 12}" width="${pillW}" height="17" rx="4" fill="#ffffff" fill-opacity="0.92" stroke="${escXml(c.color)}" stroke-width="1" />`);
        parts.push(
          renderAlgebraSvgText(pillX + pillW / 2, ly, lbl, axisLang, mode, {
            textAnchor: 'middle',
            fontSize: 10.5,
            fontWeight: 700,
            fill: c.color,
          })
        );
      });

      for (const pt of scene.points || []) {
        const sp = worldToSvg(pt.x, pt.y, scene);
        const col = pt.color || '#dc2626';
        const fill = pt.kind === 'open' ? '#ffffff' : col;
        parts.push(`<circle cx="${sp.x}" cy="${sp.y}" r="4.5" fill="${escXml(fill)}" stroke="${escXml(col)}" stroke-width="2" />`);
        const sep = axisLang === 'en' ? ', ' : ' ، ';
        const coordStr = pt.showCoords ? `(${formatAlgebraNumber(pt.x, mode, 2)}${sep}${formatAlgebraNumber(pt.y, mode, 2)})` : '';
        const fullLabel = [pt.label ? translateTextWithPhrases(pt.label, axisLang, mode) : '', coordStr].filter(Boolean).join(' ');
        if (fullLabel && !pt.hideLabel) {
          const rawLx = sp.x + (pt.labelDx ?? 7);
          const nearRight = rawLx > W - 85;
          const anchor = nearRight ? 'end' : 'start';
          const lx = Math.max(14, Math.min(W - 14, nearRight ? sp.x - 7 : rawLx));
          const ly = Math.max(16, Math.min(H - 10, sp.y + (pt.labelDy ?? -8)));
          parts.push(
            renderAlgebraSvgText(lx, ly, fullLabel, axisLang, mode, {
              textAnchor: anchor,
              fontSize: 10.5,
              fontWeight: 700,
              fill: '#0f172a',
            })
          );
        }
      }
    }
  } else if (scene.mode === 'number_line') {
    const padX = 42;
    const axisY = Math.round(H * 0.62);
    const span = Math.max(0.1, scene.xMax - scene.xMin);
    const mapX = (wx: number) => padX + ((wx - scene.xMin) / span) * (W - padX * 2);

    parts.push(`<line x1="${padX - 16}" y1="${axisY}" x2="${W - padX + 16}" y2="${axisY}" stroke="#0f172a" stroke-width="2" marker-start="url(#${uid}_arrow)" marker-end="url(#${uid}_arrow)" />`);
    const step = Math.max(0.1, scene.stepX || 1);
    const firstTick = Math.ceil(scene.xMin / step - 1e-6) * step;
    for (let tx = firstTick; tx <= scene.xMax + 1e-6; tx += step) {
      const px = mapX(tx);
      parts.push(`<line x1="${px}" y1="${axisY - 5}" x2="${px}" y2="${axisY + 5}" stroke="#0f172a" stroke-width="1.3" />`);
      parts.push(`<text x="${px}" y="${axisY + 20}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155" font-family="Cairo, system-ui, sans-serif">${escXml(formatAlgebraNumber(tx, mode, 2))}</text>`);
    }

    for (const jp of scene.numberLineJumps || []) {
      const x1 = mapX(jp.from);
      const x2 = mapX(jp.to);
      const mx = (x1 + x2) / 2;
      const dist = Math.abs(x2 - x1);
      const arcH = Math.max(24, Math.min(68, dist * 0.42));
      const cy = jp.arcDirection === 'down' ? axisY + arcH : axisY - arcH;
      const col = jp.color || '#1d4ed8';
      parts.push(`<path d="M ${x1} ${axisY - 4} Q ${mx} ${cy} ${x2} ${axisY - 5}" fill="none" stroke="${escXml(col)}" stroke-width="2.2" marker-end="url(#${uid}_arrow)" />`);
      if (jp.label) {
        const ly = jp.arcDirection === 'down' ? cy + 8 : (axisY + cy) / 2 - 4;
        parts.push(`<text x="${mx}" y="${ly}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${escXml(col)}" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(jp.label, mode, axisLang))}</text>`);
      }
    }

    for (const iv of scene.intervals || []) {
      const iy = axisY - (iv.yOffset || 0);
      const col = iv.color || '#1d4ed8';
      const x1 = iv.from === null ? padX - 12 : mapX(iv.from);
      const x2 = iv.to === null ? W - padX + 12 : mapX(iv.to);
      parts.push(
        `<line x1="${x1}" y1="${iy}" x2="${x2}" y2="${iy}" stroke="${escXml(col)}" stroke-width="4.5" ${
          iv.from === null ? `marker-start="url(#${uid}_arrow)"` : ''
        } ${iv.to === null ? `marker-end="url(#${uid}_arrow)"` : ''} />`
      );
      if (iv.from !== null) {
        parts.push(`<circle cx="${x1}" cy="${iy}" r="5.5" fill="${iv.fromInclusive ? escXml(col) : '#ffffff'}" stroke="${escXml(col)}" stroke-width="2.4" />`);
      }
      if (iv.to !== null) {
        parts.push(`<circle cx="${x2}" cy="${iy}" r="5.5" fill="${iv.toInclusive ? escXml(col) : '#ffffff'}" stroke="${escXml(col)}" stroke-width="2.4" />`);
      }
      if (iv.label) {
        parts.push(`<text x="${(x1 + x2) / 2}" y="${iy - 11}" text-anchor="middle" font-size="11" font-weight="700" fill="${escXml(col)}" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(iv.label, mode, axisLang))}</text>`);
      }
    }
  } else if (scene.mode === 'balance_scale' && scene.balanceScale) {
    const bs = scene.balanceScale;
    const accent = bs.accentColor || '#1d4ed8';
    const cx = W / 2;
    const fulcrumY = H - 56;
    const beamY = fulcrumY - 62;
    const tiltDeg = bs.tilt === 'left_heavy' ? -7 : bs.tilt === 'right_heavy' ? 7 : 0;
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const arm = 148;
    const lx = cx - arm * Math.cos(tiltRad);
    const ly = beamY - arm * Math.sin(tiltRad);
    const rx = cx + arm * Math.cos(tiltRad);
    const ry = beamY + arm * Math.sin(tiltRad);
    const sym = axisLang === 'en' ? 'x' : bs.unknownSymbol || 'س';

    // Fulcrum triangle & base
    parts.push(`<rect x="${cx - 95}" y="${fulcrumY}" width="190" height="10" rx="4" fill="#334155" />`);
    parts.push(`<polygon points="${cx - 24},${fulcrumY} ${cx + 24},${fulcrumY} ${cx},${beamY}" fill="#64748b" />`);
    parts.push(`<line x1="${lx}" y1="${ly}" x2="${rx}" y2="${ry}" stroke="#0f172a" stroke-width="5" stroke-linecap="round" />`);
    parts.push(`<circle cx="${cx}" cy="${beamY}" r="6" fill="${escXml(accent)}" />`);

    const drawPan = (px: number, py: number, xCnt: number, cVal: number, lbl?: string) => {
      const panY = py + 52;
      parts.push(`<line x1="${px}" y1="${py}" x2="${px - 56}" y2="${panY}" stroke="#475569" stroke-width="1.6" />`);
      parts.push(`<line x1="${px}" y1="${py}" x2="${px + 56}" y2="${panY}" stroke="#475569" stroke-width="1.6" />`);
      parts.push(`<path d="M ${px - 68} ${panY} Q ${px} ${panY + 14} ${px + 68} ${panY} Z" fill="#0f172a" />`);
      const items: Array<{ txt: string; bg: string }> = [];
      for (let k = 0; k < Math.min(4, xCnt); k++) items.push({ txt: sym, bg: accent });
      if (xCnt > 4) items.push({ txt: `${formatAlgebraNumber(xCnt, mode)}${sym}`, bg: accent });
      if (cVal !== 0) items.push({ txt: formatAlgebraNumber(cVal, mode), bg: '#059669' });
      const bW = 28;
      const gap = 4;
      const tot = items.length * bW + Math.max(0, items.length - 1) * gap;
      items.forEach((it, idx) => {
        const bx = px - tot / 2 + idx * (bW + gap);
        const by = panY - 28;
        parts.push(`<rect x="${bx}" y="${by}" width="${bW}" height="24" rx="4" fill="${escXml(it.bg)}" />`);
        parts.push(`<text x="${bx + bW / 2}" y="${by + 16}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff" font-family="Cairo, system-ui, sans-serif">${escXml(it.txt)}</text>`);
      });
      if (lbl) {
        parts.push(`<text x="${px}" y="${panY + 30}" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(lbl, mode, axisLang))}</text>`);
      }
    };

    drawPan(lx, ly, bs.leftXCount, bs.leftConst, bs.leftLabel);
    drawPan(rx, ry, bs.rightXCount, bs.rightConst, bs.rightLabel);
    if (bs.leftLabel && bs.rightLabel) {
      const eqSign = bs.tilt === 'balanced' ? '=' : bs.tilt === 'left_heavy' ? '>' : '<';
      const eqText = `${localizeAlgebraLabel(bs.leftLabel, mode, axisLang)}  ${eqSign}  ${localizeAlgebraLabel(bs.rightLabel, mode, axisLang)}`;
      parts.push(`<rect x="${cx - 110}" y="18" width="220" height="30" rx="6" fill="#f8fafc" stroke="${escXml(accent)}" stroke-width="1.4" />`);
      parts.push(`<text x="${cx}" y="38" text-anchor="middle" font-size="14" font-weight="700" fill="${escXml(accent)}" font-family="Cairo, system-ui, sans-serif">${escXml(eqText)}</text>`);
    }
  } else if (scene.mode === 'function_table' && scene.functionTable) {
    const ft = scene.functionTable;
    const accent = ft.accentColor || '#1d4ed8';
    const tblW = Math.min(W - 60, 440);
    const tblX = (W - tblW) / 2;
    let curY = 26;
    if (ft.title) {
      parts.push(`<text x="${W / 2}" y="${curY}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(translateTextWithPhrases(ft.title, axisLang, mode))}</text>`);
      curY += 22;
    }
    if (ft.ruleLabel) {
      parts.push(`<rect x="${W / 2 - 120}" y="${curY - 14}" width="240" height="24" rx="5" fill="#eff6ff" stroke="${escXml(accent)}" stroke-width="1.2" />`);
      parts.push(`<text x="${W / 2}" y="${curY + 2}" text-anchor="middle" font-size="12" font-weight="700" fill="${escXml(accent)}" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(ft.ruleLabel, mode, axisLang))}</text>`);
      curY += 22;
    }
    const rowH = 34;
    const totalRows = ft.rows.length + 1;
    const tblH = totalRows * rowH;
    parts.push(`<rect x="${tblX}" y="${curY}" width="${tblW}" height="${tblH}" rx="6" fill="#ffffff" stroke="#0f172a" stroke-width="1.6" />`);
    parts.push(`<rect x="${tblX}" y="${curY}" width="${tblW}" height="${rowH}" fill="#f1f5f9" />`);
    parts.push(`<line x1="${tblX + tblW / 2}" y1="${curY}" x2="${tblX + tblW / 2}" y2="${curY + tblH}" stroke="#0f172a" stroke-width="1.4" />`);
    parts.push(`<text x="${tblX + tblW * 0.25}" y="${curY + 22}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(ft.inputHeader, mode, axisLang))}</text>`);
    parts.push(`<text x="${tblX + tblW * 0.75}" y="${curY + 22}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(ft.outputHeader, mode, axisLang))}</text>`);
    ft.rows.forEach((rw, idx) => {
      const ry = curY + (idx + 1) * rowH;
      parts.push(`<line x1="${tblX}" y1="${ry}" x2="${tblX + tblW}" y2="${ry}" stroke="#cbd5e1" stroke-width="1.2" />`);
      parts.push(`<text x="${tblX + tblW * 0.25}" y="${ry + 22}" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(rw.input, mode, axisLang))}</text>`);
      parts.push(`<text x="${tblX + tblW * 0.75}" y="${ry + 22}" text-anchor="middle" font-size="13" font-weight="700" fill="${escXml(accent)}" font-family="Cairo, system-ui, sans-serif">${escXml(localizeAlgebraLabel(rw.output, mode, axisLang))}</text>`);
    });
  } else if (scene.mode === 'matrix_panel' && scene.matrix) {
    const m = scene.matrix;
    if (m.title) {
      parts.push(`<text x="${W / 2}" y="28" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0f172a" font-family="Cairo, system-ui, sans-serif">${escXml(translateTextWithPhrases(m.title, axisLang, mode))}</text>`);
    }
    const rCount = Math.max(1, m.rows.length);
    const cCount = Math.max(1, m.rows[0]?.length || 1);
    const matW = Math.max(88, cCount * 46);
    const matH = Math.max(78, rCount * 38);
    const leftLblW = m.leftLabel ? Math.max(36, m.leftLabel.length * 10 + 10) : 0;
    const scalarW = m.scalarLeft ? Math.max(26, m.scalarLeft.length * 10 + 8) : 0;
    const hasSecond = Boolean(m.secondRows && m.secondRows.length > 0);
    const secondW = hasSecond ? Math.max(88, (m.secondRows![0]?.length || 1) * 46) : 0;
    const opW = m.operatorRight ? 34 : 0;
    const hasResultRows = Boolean(m.resultRows && m.resultRows.length > 0);
    const resRowsW = hasResultRows ? Math.max(88, (m.resultRows![0]?.length || 1) * 46) : 0;
    const resW = !hasResultRows && m.resultLabel ? Math.max(38, m.resultLabel.length * 10 + 14) : 0;
    const totalW = leftLblW + scalarW + matW + opW + secondW + (hasResultRows ? 30 + resRowsW : resW);
    const startX = (W - totalW) / 2;
    const startY = (H - matH) / 2 + 8;

    let cursorX = startX;
    if (m.leftLabel) {
      parts.push(
        renderAlgebraSvgText(cursorX + leftLblW - 8, startY + matH / 2 + 6, localizeAlgebraLabel(m.leftLabel, mode, axisLang), axisLang, mode, {
          textAnchor: 'end',
          fontSize: 16,
          fontWeight: 700,
          fill: '#0f172a',
          direction: axisLang === 'ar' ? 'rtl' : 'ltr',
        })
      );
      cursorX += leftLblW;
    }
    if (m.scalarLeft) {
      parts.push(
        renderAlgebraSvgText(cursorX + scalarW / 2, startY + matH / 2 + 6, localizeAlgebraLabel(m.scalarLeft, mode, axisLang), axisLang, mode, {
          textAnchor: 'middle',
          fontSize: 16,
          fontWeight: 700,
          fill: '#1d4ed8',
          direction: axisLang === 'ar' ? 'rtl' : 'ltr',
        })
      );
      cursorX += scalarW;
    }
    parts.push(renderMatrixBracketSvg(cursorX, startY, matW, matH, m.brackets, m.rows, mode, axisLang));
    cursorX += matW;
    if (m.operatorRight) {
      parts.push(`<text x="${cursorX + 17}" y="${startY + matH / 2 + 6}" text-anchor="middle" font-size="20" font-weight="700" fill="#0f172a">${escXml(m.operatorRight)}</text>`);
      cursorX += opW;
    }
    if (hasSecond && m.secondRows) {
      parts.push(renderMatrixBracketSvg(cursorX, startY, secondW, matH, m.brackets, m.secondRows, mode, axisLang));
      cursorX += secondW;
    }
    if (hasResultRows && m.resultRows) {
      parts.push(`<text x="${cursorX + 15}" y="${startY + matH / 2 + 6}" text-anchor="middle" font-size="18" font-weight="700" fill="#1d4ed8">=</text>`);
      cursorX += 30;
      parts.push(renderMatrixBracketSvg(cursorX, startY, resRowsW, matH, m.brackets === 'determinant' ? 'square' : m.brackets, m.resultRows, mode, axisLang));
    } else if (m.resultLabel) {
      parts.push(
        renderAlgebraSvgText(cursorX + 14, startY + matH / 2 + 6, localizeAlgebraLabel(m.resultLabel, mode, axisLang), axisLang, mode, {
          textAnchor: 'start',
          fontSize: 17,
          fontWeight: 700,
          fill: '#1d4ed8',
          direction: axisLang === 'ar' ? 'rtl' : 'ltr',
        })
      );
    }
  } else if (scene.mode === 'venn' && scene.venn) {
    // Legacy compatibility if an old question contains a Venn diagram
    const v = scene.venn;
    const accent = v.accentColor || '#1d4ed8';
    parts.push(`<rect x="24" y="20" width="${W - 48}" height="${H - 40}" rx="8" fill="#f8fafc" stroke="#0f172a" stroke-width="1.8" />`);
    parts.push(`<text x="40" y="42" font-size="12.5" font-weight="700" fill="#0f172a">${escXml(localizeAlgebraLabel(v.universalLabel, mode, axisLang))}</text>`);
    parts.push(`<circle cx="${W * 0.41}" cy="${H * 0.54}" r="84" fill="none" stroke="${escXml(accent)}" stroke-width="2.2" />`);
    parts.push(`<circle cx="${W * 0.59}" cy="${H * 0.54}" r="84" fill="none" stroke="#059669" stroke-width="2.2" />`);
  } else if (scene.mode === 'chart') {
    const bars: AlgebraBarItem[] = scene.chartBars || [];
    const box = getAlgebraPlotBox(scene);
    const maxVal = Math.max(1, scene.yMax || Math.max(...bars.map((b) => b.value), 10));
    const baseY = box.padT + box.plotH;
    parts.push(`<line x1="${box.padL}" y1="${baseY}" x2="${box.padL + box.plotW}" y2="${baseY}" stroke="#0f172a" stroke-width="1.6" />`);
    if (bars.length > 0) {
      const slotW = box.plotW / bars.length;
      const barW = slotW * 0.6;
      bars.forEach((b, idx) => {
        const bx = box.padL + idx * slotW + (slotW - barW) / 2;
        const bh = Math.max(2, (b.value / maxVal) * box.plotH);
        parts.push(`<rect x="${bx}" y="${baseY - bh}" width="${barW}" height="${bh}" fill="${escXml(b.color || '#2563eb')}" />`);
      });
    }
  }

  for (const an of scene.annotations || []) {
    const txt = translateTextWithPhrases(an.text, axisLang, mode);
    const fs = an.fontSize || 12;
    const estW = Math.max(36, estimateAlgebraTextWidth(txt, fs) + 16);
    const estH = fs + 10;
    if (an.boxStyle && an.boxStyle !== 'none') {
      parts.push(
        `<rect x="${an.x - estW / 2}" y="${an.y - estH / 2}" width="${estW}" height="${estH}" rx="5" fill="${escXml(an.bgColor || '#f8fafc')}" stroke="${escXml(an.borderColor || an.color || '#0f172a')}" stroke-width="1.2" ${
          an.boxStyle === 'dashed' ? 'stroke-dasharray="4 3"' : ''
        } />`
      );
    }
    parts.push(
      renderAlgebraSvgText(an.x, an.y + fs * 0.34, txt, axisLang, mode, {
        textAnchor: 'middle',
        fontSize: fs,
        fontWeight: an.fontWeight || 'bold',
        fill: an.color || '#0f172a',
        direction: axisLang === 'ar' ? 'rtl' : 'ltr',
      })
    );
  }

  parts.push(`</svg>`);
  return parts.join('');
}

export async function renderAlgebraSceneToPngDataUrl(scene: AlgebraScene): Promise<string | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  const svgStr = buildAlgebraSvgString(scene);
  const scale = 2;
  const W = (scene.width || 540) * scale;
  const H = (scene.height || 340) * scale;
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
