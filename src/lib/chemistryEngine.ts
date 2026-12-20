import type {
  ChemistryAnnotation,
  ChemistryApparatus,
  ChemistryApparatusKind,
  ChemistryArrow,
  ChemistryArrowKind,
  ChemistryAtom,
  ChemistryBond,
  ChemistryBondOrder,
  ChemistryDomain,
  ChemistryLibrarySettings,
  ChemistryScene,
  GeometryNumeralMode,
} from '../types/exam';

export const DEFAULT_CHEMISTRY_LIBRARY_SETTINGS: ChemistryLibrarySettings = {
  defaultNumeralMode: 'arabic_indic',
  defaultDomain: 'organic_structures',
  defaultSnapToGrid: true,
  defaultShowGrid: false,
  defaultShowImplicitCarbons: false,
  defaultStrokeColor: '#0f172a',
  defaultQuestionType: 'equations',
  defaultPrintWidth: 'medium',
  defaultChemistryPlacement: 'below',
};

export const CHEMISTRY_COLOR_SWATCHES = [
  '#0f172a',
  '#0284c7',
  '#059669',
  '#dc2626',
  '#7c3aed',
  '#d97706',
];

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const SUBSCRIPT_DIGITS: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

const REVERSE_SUBSCRIPT_DIGITS: Record<string, string> = {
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
};

const SUPERSCRIPT_CHAR_MAP: Record<string, string> = {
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
  '⁻': '-',
};

export interface ChemSubSupRun {
  text: string;
  kind: 'normal' | 'sub' | 'sup';
}

export function normalizeFormulaAscii(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[₀-₉]/g, (c) => REVERSE_SUBSCRIPT_DIGITS[c] || c)
    .replace(/[٠-٩]/g, (c) => String(ARABIC_DIGITS.indexOf(c)))
    .replace(/[•·]/g, '.');
}

export function formatChemFormulaUnicode(raw: string): string {
  const ascii = normalizeFormulaAscii(raw);
  return ascii.replace(/([A-Za-z\)\]])(\d+)/g, (_m, prefix, nums) => {
    const sub = String(nums)
      .split('')
      .map((d) => SUBSCRIPT_DIGITS[d] || d)
      .join('');
    return `${prefix}${sub}`;
  });
}

/**
 * Splits chemical formulas, ions, isotopes, and condition labels into
 * crisp normal / subscript / superscript runs while preserving leading
 * stoichiometric coefficients (e.g. `3H2(g)` keeps `3` normal and `2` sub).
 */
export function splitChemSubSupRuns(raw: string): ChemSubSupRun[] {
  const input = String(raw || '');
  if (!input) return [];
  const runs: ChemSubSupRun[] = [];
  const pushRun = (text: string, kind: 'normal' | 'sub' | 'sup') => {
    if (!text) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.kind === kind) {
      prev.text += text;
    } else {
      runs.push({ text, kind });
    }
  };

  let i = 0;
  let lastMeaningfulChar = '';
  while (i < input.length) {
    const ch = input[i];

    // Explicit LaTeX-style subscript _{...} or _x
    if (ch === '_') {
      if (input[i + 1] === '{') {
        const end = input.indexOf('}', i + 2);
        if (end !== -1) {
          pushRun(input.slice(i + 2, end), 'sub');
          i = end + 1;
          lastMeaningfulChar = '}';
          continue;
        }
      }
      const m = input.slice(i + 1).match(/^([A-Za-z0-9٠-٩+-]+)/);
      if (m) {
        pushRun(m[1], 'sub');
        i += 1 + m[1].length;
        lastMeaningfulChar = m[1].slice(-1);
        continue;
      }
    }

    // Explicit LaTeX-style superscript ^{...} or ^x
    if (ch === '^') {
      if (input[i + 1] === '{') {
        const end = input.indexOf('}', i + 2);
        if (end !== -1) {
          pushRun(input.slice(i + 2, end), 'sup');
          i = end + 1;
          lastMeaningfulChar = '}';
          continue;
        }
      }
      const m = input.slice(i + 1).match(/^(\d*[+-]|[+-]|[A-Za-z0-9٠-٩+-]+)/);
      if (m) {
        pushRun(m[1], 'sup');
        i += 1 + m[1].length;
        lastMeaningfulChar = m[1].slice(-1);
        continue;
      }
    }

    // Unicode subscripts (₀-₉)
    if (REVERSE_SUBSCRIPT_DIGITS[ch]) {
      pushRun(REVERSE_SUBSCRIPT_DIGITS[ch], 'sub');
      lastMeaningfulChar = ch;
      i++;
      continue;
    }

    // Unicode superscripts (⁰-⁹, ⁺, ⁻)
    if (SUPERSCRIPT_CHAR_MAP[ch]) {
      pushRun(SUPERSCRIPT_CHAR_MAP[ch], 'sup');
      lastMeaningfulChar = ch;
      i++;
      continue;
    }

    // Implicit subscript digits ONLY immediately after an element letter or closing bracket
    if (/[0-9]/.test(ch) && /[A-Za-z\)\]]/.test(lastMeaningfulChar)) {
      let numEnd = i + 1;
      while (numEnd < input.length && /[0-9]/.test(input[numEnd])) numEnd++;
      pushRun(input.slice(i, numEnd), 'sub');
      lastMeaningfulChar = input[numEnd - 1];
      i = numEnd;
      continue;
    }

    pushRun(ch, 'normal');
    lastMeaningfulChar = ch;
    i++;
  }

  return runs;
}

export function renderChemSvgSubSupTspans(text: string): string {
  const runs = splitChemSubSupRuns(text);
  if (runs.length === 0) return '';
  if (runs.length === 1 && runs[0].kind === 'normal') return escapeXml(runs[0].text);
  let prevOffset = 0;
  return runs
    .map((r) => {
      const targetOffset = r.kind === 'sub' ? 3.2 : r.kind === 'sup' ? -4.2 : 0;
      const dy = targetOffset - prevOffset;
      prevOffset = targetOffset;
      const dyAttr = dy !== 0 ? ` dy="${dy.toFixed(1)}"` : '';
      const sizeAttr = r.kind !== 'normal' ? ' font-size="72%"' : '';
      return `<tspan${dyAttr}${sizeAttr}>${escapeXml(r.text)}</tspan>`;
    })
    .join('');
}

export function formatChemNumber(val: number | string, mode: GeometryNumeralMode): string {
  const str =
    typeof val === 'number'
      ? Number.isInteger(val)
        ? String(val)
        : Number(val.toFixed(2)).toString()
      : String(val);
  return mode === 'arabic_indic'
    ? str.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] || d)
    : str.replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGITS.indexOf(ch)));
}

export const ATOMIC_MASSES: Record<string, { mass: number; nameAr: string; nameEn: string }> = {
  H: { mass: 1.008, nameAr: 'هيدروجين', nameEn: 'Hydrogen' },
  He: { mass: 4.003, nameAr: 'هيليوم', nameEn: 'Helium' },
  Li: { mass: 6.941, nameAr: 'ليثيوم', nameEn: 'Lithium' },
  Be: { mass: 9.012, nameAr: 'بيريليوم', nameEn: 'Beryllium' },
  B: { mass: 10.81, nameAr: 'بورون', nameEn: 'Boron' },
  C: { mass: 12.011, nameAr: 'كربون', nameEn: 'Carbon' },
  N: { mass: 14.007, nameAr: 'نيتروجين', nameEn: 'Nitrogen' },
  O: { mass: 15.999, nameAr: 'أكسجين', nameEn: 'Oxygen' },
  F: { mass: 18.998, nameAr: 'فلور', nameEn: 'Fluorine' },
  Ne: { mass: 20.18, nameAr: 'نيون', nameEn: 'Neon' },
  Na: { mass: 22.99, nameAr: 'صوديوم', nameEn: 'Sodium' },
  Mg: { mass: 24.305, nameAr: 'ماغنيسيوم', nameEn: 'Magnesium' },
  Al: { mass: 26.982, nameAr: 'ألومنيوم', nameEn: 'Aluminium' },
  Si: { mass: 28.086, nameAr: 'سيليكون', nameEn: 'Silicon' },
  P: { mass: 30.974, nameAr: 'فسفور', nameEn: 'Phosphorus' },
  S: { mass: 32.065, nameAr: 'كبريت', nameEn: 'Sulfur' },
  Cl: { mass: 35.453, nameAr: 'كلور', nameEn: 'Chlorine' },
  Ar: { mass: 39.948, nameAr: 'أرجون', nameEn: 'Argon' },
  K: { mass: 39.098, nameAr: 'بوتاسيوم', nameEn: 'Potassium' },
  Ca: { mass: 40.078, nameAr: 'كالسيوم', nameEn: 'Calcium' },
  Cr: { mass: 51.996, nameAr: 'كروم', nameEn: 'Chromium' },
  Mn: { mass: 54.938, nameAr: 'منجنيز', nameEn: 'Manganese' },
  Fe: { mass: 55.845, nameAr: 'حديد', nameEn: 'Iron' },
  Co: { mass: 58.933, nameAr: 'كوبالت', nameEn: 'Cobalt' },
  Ni: { mass: 58.693, nameAr: 'نيكل', nameEn: 'Nickel' },
  Cu: { mass: 63.546, nameAr: 'نحاس', nameEn: 'Copper' },
  Zn: { mass: 65.38, nameAr: 'خارصين', nameEn: 'Zinc' },
  Br: { mass: 79.904, nameAr: 'بروم', nameEn: 'Bromine' },
  Ag: { mass: 107.868, nameAr: 'فضة', nameEn: 'Silver' },
  I: { mass: 126.904, nameAr: 'يود', nameEn: 'Iodine' },
  Ba: { mass: 137.327, nameAr: 'باريوم', nameEn: 'Barium' },
  Au: { mass: 196.967, nameAr: 'ذهب', nameEn: 'Gold' },
  Hg: { mass: 200.59, nameAr: 'زئبق', nameEn: 'Mercury' },
  Pb: { mass: 207.2, nameAr: 'رصاص', nameEn: 'Lead' },
};

export function parseFormulaElements(rawFormula: string): {
  ok: boolean;
  elements: Record<string, number>;
  normalized: string;
  error?: string;
} {
  let cleaned = normalizeFormulaAscii(rawFormula)
    .replace(/\^[+-]?\d*[+-]?/g, '')
    .replace(/[+-]+$/g, '')
    .trim();

  if (!cleaned) {
    return { ok: false, elements: {}, normalized: '', error: 'يرجى كتابة صيغة كيميائية مثل H2SO4 أو C6H12O6.' };
  }

  // Split hydrate segments on '.'
  const hydrateParts = cleaned.split('.').filter(Boolean);
  const total: Record<string, number> = {};

  for (const part of hydrateParts) {
    let seg = part.trim();
    let segMult = 1;
    const leadMatch = seg.match(/^(\d+)(.+)$/);
    if (leadMatch) {
      segMult = Math.max(1, parseInt(leadMatch[1], 10));
      seg = leadMatch[2].trim();
    }

    const stack: Array<Record<string, number>> = [{}];
    let i = 0;
    while (i < seg.length) {
      const ch = seg[i];
      if (ch === '(' || ch === '[') {
        stack.push({});
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length <= 1) {
          return { ok: false, elements: {}, normalized: cleaned, error: 'أقواس غير متوازنة في الصيغة.' };
        }
        i++;
        let numStr = '';
        while (i < seg.length && /\d/.test(seg[i])) {
          numStr += seg[i];
          i++;
        }
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const popped = stack.pop()!;
        const top = stack[stack.length - 1];
        for (const [el, cnt] of Object.entries(popped)) {
          top[el] = (top[el] || 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < seg.length && /[a-z]/.test(seg[i])) {
          sym += seg[i];
          i++;
        }
        if (!ATOMIC_MASSES[sym]) {
          return { ok: false, elements: {}, normalized: cleaned, error: `العنصر غير معروف: ${sym}` };
        }
        let numStr = '';
        while (i < seg.length && /\d/.test(seg[i])) {
          numStr += seg[i];
          i++;
        }
        const count = numStr ? parseInt(numStr, 10) : 1;
        const top = stack[stack.length - 1];
        top[sym] = (top[sym] || 0) + count;
      } else if (/\s/.test(ch)) {
        i++;
      } else {
        return { ok: false, elements: {}, normalized: cleaned, error: `رمز غير صالح في الصيغة: ${ch}` };
      }
    }
    if (stack.length !== 1) {
      return { ok: false, elements: {}, normalized: cleaned, error: 'أقواس غير مغلقة في الصيغة.' };
    }
    for (const [el, cnt] of Object.entries(stack[0])) {
      total[el] = (total[el] || 0) + cnt * segMult;
    }
  }

  return { ok: true, elements: total, normalized: formatChemFormulaUnicode(rawFormula) };
}

export interface MolarMassResult {
  ok: boolean;
  normalizedFormula: string;
  molarMass: number;
  breakdown: Array<{ element: string; nameAr: string; count: number; atomicMass: number; subtotal: number }>;
  error?: string;
}

export function calculateMolarMass(rawFormula: string): MolarMassResult {
  const parsed = parseFormulaElements(rawFormula);
  if (!parsed.ok) {
    return {
      ok: false,
      normalizedFormula: rawFormula,
      molarMass: 0,
      breakdown: [],
      error: parsed.error,
    };
  }
  const breakdown = Object.entries(parsed.elements).map(([element, count]) => {
    const info = ATOMIC_MASSES[element];
    const subtotal = Number((info.mass * count).toFixed(3));
    return {
      element,
      nameAr: info.nameAr,
      count,
      atomicMass: info.mass,
      subtotal,
    };
  });
  const total = Number(breakdown.reduce((acc, item) => acc + item.subtotal, 0).toFixed(2));
  return {
    ok: true,
    normalizedFormula: parsed.normalized,
    molarMass: total,
    breakdown,
  };
}

// Rational arithmetic helper for exact chemical equation balancing
interface Frac {
  n: number;
  d: number;
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcmNum(a: number, b: number): number {
  return Math.abs((a * b) / gcdNum(a, b));
}

function makeFrac(n: number, d = 1): Frac {
  if (n === 0) return { n: 0, d: 1 };
  const sign = d < 0 ? -1 : 1;
  const g = gcdNum(Math.abs(n), Math.abs(d));
  return { n: (n * sign) / g, d: Math.abs(d) / g };
}

function subFrac(a: Frac, b: Frac): Frac {
  return makeFrac(a.n * b.d - b.n * a.d, a.d * b.d);
}

function mulFrac(a: Frac, b: Frac): Frac {
  return makeFrac(a.n * b.n, a.d * b.d);
}

function divFrac(a: Frac, b: Frac): Frac {
  return makeFrac(a.n * b.d, a.d * b.n);
}

export interface BalancedEquationResult {
  ok: boolean;
  balancedEquation: string;
  balancedHtml: string;
  lhsTerms: Array<{ coeff: number; formula: string }>;
  rhsTerms: Array<{ coeff: number; formula: string }>;
  error?: string;
}

export function balanceChemicalEquation(rawEquation: string): BalancedEquationResult {
  const cleaned = normalizeFormulaAscii(rawEquation)
    .replace(/<->|<=>|⇌|⟶|→|=>/g, '->')
    .replace(/=/g, '->');
  const arrowParts = cleaned.split('->');
  if (arrowParts.length !== 2) {
    return {
      ok: false,
      balancedEquation: '',
      balancedHtml: '',
      lhsTerms: [],
      rhsTerms: [],
      error: 'استخدم رمز التفاعل -> أو = للفصل بين المتفاعلات والنواتج (مثال: Fe + O2 -> Fe2O3).',
    };
  }

  const splitTerms = (side: string) =>
    side
      .split('+')
      .map((t) => t.trim().replace(/^\d+\s*/, ''))
      .filter(Boolean);

  const lhsRaw = splitTerms(arrowParts[0]);
  const rhsRaw = splitTerms(arrowParts[1]);
  if (lhsRaw.length === 0 || rhsRaw.length === 0) {
    return {
      ok: false,
      balancedEquation: '',
      balancedHtml: '',
      lhsTerms: [],
      rhsTerms: [],
      error: 'تأكد من كتابة مادة متفاعلة ومادة ناتجة على الأقل.',
    };
  }

  const allSpecies = [...lhsRaw, ...rhsRaw];
  const parsedList = allSpecies.map((sp) => parseFormulaElements(sp));
  const badIdx = parsedList.findIndex((p) => !p.ok);
  if (badIdx !== -1) {
    return {
      ok: false,
      balancedEquation: '',
      balancedHtml: '',
      lhsTerms: [],
      rhsTerms: [],
      error: parsedList[badIdx].error || `صيغة غير صالحة: ${allSpecies[badIdx]}`,
    };
  }

  const elementSet = new Set<string>();
  parsedList.forEach((p) => Object.keys(p.elements).forEach((el) => elementSet.add(el)));
  const elements = Array.from(elementSet);
  const rows = elements.length;
  const cols = allSpecies.length;

  // Build matrix M (rows x cols): reactants positive, products negative
  const mat: Frac[][] = elements.map((el) =>
    parsedList.map((p, j) => {
      const cnt = p.elements[el] || 0;
      return makeFrac(j < lhsRaw.length ? cnt : -cnt, 1);
    })
  );

  // RREF over Q
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows; c++) {
    let piv = r;
    while (piv < rows && mat[piv][c].n === 0) piv++;
    if (piv === rows) continue;
    [mat[r], mat[piv]] = [mat[piv], mat[r]];
    const scale = mat[r][c];
    for (let j = c; j < cols; j++) {
      mat[r][j] = divFrac(mat[r][j], scale);
    }
    for (let i = 0; i < rows; i++) {
      if (i === r || mat[i][c].n === 0) continue;
      const factor = mat[i][c];
      for (let j = c; j < cols; j++) {
        mat[i][j] = subFrac(mat[i][j], mulFrac(factor, mat[r][j]));
      }
    }
    pivots.push(c);
    r++;
  }

  const freeCols: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (!pivots.includes(c)) freeCols.push(c);
  }
  if (freeCols.length === 0) {
    return {
      ok: false,
      balancedEquation: '',
      balancedHtml: '',
      lhsTerms: [],
      rhsTerms: [],
      error: 'هذه المعادلة لا تقبل موازنة كيميائية متسقة بذات العناصر.',
    };
  }

  // Solve setting first free variable = 1 (and other free vars = 1 if multiple)
  const vec: Frac[] = Array.from({ length: cols }, () => makeFrac(0, 1));
  freeCols.forEach((fc) => {
    vec[fc] = makeFrac(1, 1);
  });
  for (let i = 0; i < pivots.length; i++) {
    const pc = pivots[i];
    let sum = makeFrac(0, 1);
    for (const fc of freeCols) {
      sum = subFrac(sum, mulFrac(mat[i][fc], vec[fc]));
    }
    vec[pc] = sum;
  }

  // Scale to positive smallest integers
  let commonDen = 1;
  for (const f of vec) commonDen = lcmNum(commonDen, f.d);
  let ints = vec.map((f) => Math.round((f.n * commonDen) / f.d));
  if (ints.every((x) => x < 0)) ints = ints.map((x) => -x);
  if (ints.some((x) => x <= 0)) {
    return {
      ok: false,
      balancedEquation: '',
      balancedHtml: '',
      lhsTerms: [],
      rhsTerms: [],
      error: 'تعذر إيجاد معاملات موجبة لهذه المعادلة — تحقق من صحة المتفاعلات والنواتج.',
    };
  }
  const overallGcd = ints.reduce((acc, x) => gcdNum(acc, x), ints[0]);
  ints = ints.map((x) => Math.round(x / overallGcd));

  const lhsTerms = lhsRaw.map((f, i) => ({ coeff: ints[i], formula: formatChemFormulaUnicode(f) }));
  const rhsTerms = rhsRaw.map((f, i) => ({
    coeff: ints[lhsRaw.length + i],
    formula: formatChemFormulaUnicode(f),
  }));

  const formatSide = (terms: Array<{ coeff: number; formula: string }>) =>
    terms.map((t) => `${t.coeff > 1 ? t.coeff : ''}${t.formula}`).join(' + ');

  const balancedEquation = `${formatSide(lhsTerms)} → ${formatSide(rhsTerms)}`;
  const formatHtmlSide = (terms: Array<{ coeff: number; formula: string }>) =>
    terms
      .map((t) => `${t.coeff > 1 ? `<strong>${t.coeff}</strong>` : ''}${t.formula}`)
      .join(' + ');
  const balancedHtml = `<p dir="ltr">${formatHtmlSide(lhsTerms)} → ${formatHtmlSide(rhsTerms)}</p>`;

  return {
    ok: true,
    balancedEquation,
    balancedHtml,
    lhsTerms,
    rhsTerms,
  };
}

export interface ChemistryAnalysisReport {
  molecularFormula: string;
  atomCount: number;
  bondCount: number;
  arrowCount: number;
  apparatusCount: number;
  ihd: number | null;
  summaryAr: string;
  summaryEn: string;
}

export function analyzeChemistryScene(scene: ChemistryScene): ChemistryAnalysisReport {
  const atoms = scene.atoms || [];
  const bonds = scene.bonds || [];
  const arrows = scene.arrows || [];
  const apparatus = scene.apparatus || [];

  const counts: Record<string, number> = {};
  const bondOrderSum = new Map<string, number>();
  for (const b of bonds) {
    const add = b.order === 'triple' ? 3 : b.order === 'double' ? 2 : b.order === 'aromatic' ? 1.5 : 1;
    bondOrderSum.set(b.fromId, (bondOrderSum.get(b.fromId) || 0) + add);
    bondOrderSum.set(b.toId, (bondOrderSum.get(b.toId) || 0) + add);
  }

  for (const a of atoms) {
    const clean = normalizeFormulaAscii(a.label).trim();
    if (!clean || clean === 'R' || clean === 'X') continue;
    if (clean === 'OH') {
      counts.O = (counts.O || 0) + 1;
      counts.H = (counts.H || 0) + 1;
    } else if (clean === 'COOH') {
      counts.C = (counts.C || 0) + 1;
      counts.O = (counts.O || 0) + 2;
      counts.H = (counts.H || 0) + 1;
    } else if (clean === 'NH2') {
      counts.N = (counts.N || 0) + 1;
      counts.H = (counts.H || 0) + 2;
    } else if (clean === 'CH3') {
      counts.C = (counts.C || 0) + 1;
      counts.H = (counts.H || 0) + 3;
    } else if (clean === 'CH2') {
      counts.C = (counts.C || 0) + 1;
      counts.H = (counts.H || 0) + 2;
    } else if (clean === 'NO2') {
      counts.N = (counts.N || 0) + 1;
      counts.O = (counts.O || 0) + 2;
    } else if (clean === 'CHO') {
      counts.C = (counts.C || 0) + 1;
      counts.H = (counts.H || 0) + 1;
      counts.O = (counts.O || 0) + 1;
    } else {
      const p = parseFormulaElements(clean);
      if (p.ok) {
        for (const [el, cnt] of Object.entries(p.elements)) {
          counts[el] = (counts[el] || 0) + cnt;
        }
        // Add implicit hydrogens for skeletal Carbon nodes
        if (clean === 'C' && a.hiddenCarbon) {
          const used = Math.round(bondOrderSum.get(a.id) || 0);
          const implicitH = Math.max(0, 4 - used);
          if (implicitH > 0) counts.H = (counts.H || 0) + implicitH;
        }
      }
    }
  }

  // Hill system ordering: C, then H, then alphabetical
  const parts: string[] = [];
  if (counts.C) parts.push(`C${counts.C > 1 ? counts.C : ''}`);
  if (counts.H) parts.push(`H${counts.H > 1 ? counts.H : ''}`);
  Object.keys(counts)
    .filter((k) => k !== 'C' && k !== 'H')
    .sort()
    .forEach((k) => {
      parts.push(`${k}${counts[k] > 1 ? counts[k] : ''}`);
    });

  const molecularFormula = parts.length > 0 ? formatChemFormulaUnicode(parts.join('')) : '—';
  const cCount = counts.C || 0;
  const hCount = counts.H || 0;
  const xCount = (counts.Cl || 0) + (counts.Br || 0) + (counts.F || 0) + (counts.I || 0);
  const nCount = counts.N || 0;
  const ihd =
    cCount > 0 && arrows.length === 0
      ? Number(((2 * cCount + 2 + nCount - hCount - xCount) / 2).toFixed(1))
      : null;

  const isAr = scene.numeralMode === 'arabic_indic';
  const summaryAr = `الذرات/المجموعات: ${formatChemNumber(atoms.length, 'arabic_indic')} · الروابط: ${formatChemNumber(
    bonds.length,
    'arabic_indic'
  )}${molecularFormula !== '—' && arrows.length === 0 ? ` · الصيغة الجزيئية التقديرية: ${molecularFormula}` : ''}${
    ihd !== null ? ` · درجة عدم التشبع (IHD): ${formatChemNumber(ihd, 'arabic_indic')}` : ''
  }`;
  const summaryEn = `Atoms/Groups: ${atoms.length} · Bonds: ${bonds.length}${
    molecularFormula !== '—' && arrows.length === 0 ? ` · Formula: ${molecularFormula}` : ''
  }${ihd !== null ? ` · IHD: ${ihd}` : ''}${isAr ? '' : ''}`;

  return {
    molecularFormula,
    atomCount: atoms.length,
    bondCount: bonds.length,
    arrowCount: arrows.length,
    apparatusCount: apparatus.length,
    ihd,
    summaryAr,
    summaryEn,
  };
}

export function cloneChemistryScene(scene: ChemistryScene): ChemistryScene {
  return {
    ...scene,
    atoms: (scene.atoms || []).map((a) => ({ ...a })),
    bonds: (scene.bonds || []).map((b) => ({ ...b })),
    arrows: (scene.arrows || []).map((ar) => ({ ...ar })),
    apparatus: (scene.apparatus || []).map((ap) => ({ ...ap })),
    annotations: (scene.annotations || []).map((an) => ({ ...an })),
  };
}

export function localizeChemistryScene(scene: ChemistryScene, mode: GeometryNumeralMode): ChemistryScene {
  const next = cloneChemistryScene(scene);
  next.numeralMode = mode;
  return next;
}

export function snapChemCoord(val: number, step = 16): number {
  return Math.round(val / step) * step;
}

export type ChemStampKind =
  | 'benzene'
  | 'cyclohexane'
  | 'cyclopentane'
  | 'cyclobutane'
  | 'cyclopropane'
  | 'naphthalene'
  | 'propane_chain'
  | 'butane_chain'
  | 'hexane_chain'
  | 'carboxyl_group'
  | 'hydroxyl_group'
  | 'aldehyde_group'
  | 'amino_group'
  | 'nitro_group'
  | 'ester_group';

export const CHEMISTRY_CONDITION_CHIPS: Array<{
  id: string;
  aboveText: string;
  belowText: string;
  labelAr: string;
  labelEn: string;
  kind?: ChemistryArrowKind;
}> = [
  { id: 'heat', aboveText: 'Δ', belowText: '', labelAr: 'تسخين (Δ)', labelEn: 'Heat (Δ)' },
  { id: 'uv', aboveText: 'hv / UV', belowText: '', labelAr: 'أشعة فوق بنفسجية', labelEn: 'UV Light (hv)' },
  { id: 'dehyd', aboveText: 'H2SO4 مركز', belowText: '180°C', labelAr: 'نزع ماء ١٨٠°م', labelEn: 'H2SO4 / 180°C' },
  { id: 'ni_cat', aboveText: 'Ni / Pt', belowText: '150–300°C', labelAr: 'هدرجة (Ni/Δ)', labelEn: 'Hydrogenation Ni' },
  { id: 'kmno4', aboveText: 'KMnO4 / H^+', belowText: 'Δ', labelAr: 'أكسدة قوية', labelEn: 'KMnO4 / H+' },
  { id: 'naoh', aboveText: 'NaOH(aq)', belowText: 'Δ', labelAr: 'تحلل قلوي', labelEn: 'NaOH(aq)' },
  { id: 'fecl3', aboveText: 'FeCl3', belowText: 'لامائي', labelAr: 'هلجنة أروماتية', labelEn: 'FeCl3 Cat.' },
  { id: 'eq_cat', aboveText: 'عامل حفاز', belowText: 'ضغط / Δ', labelAr: 'تفاعل متزن ⇌', labelEn: 'Equilibrium ⇌', kind: 'equilibrium' },
];

export function buildRingPolygon(
  cx: number,
  cy: number,
  sides: 3 | 4 | 5 | 6,
  radius: number,
  aromatic: boolean,
  idPrefix: string,
  color = '#0f172a'
): { atoms: ChemistryAtom[]; bonds: ChemistryBond[] } {
  const atoms: ChemistryAtom[] = [];
  const bonds: ChemistryBond[] = [];
  const startAngle = sides === 4 ? -Math.PI / 4 : -Math.PI / 2;
  for (let i = 0; i < sides; i++) {
    const angle = startAngle + (i * 2 * Math.PI) / sides;
    atoms.push({
      id: `${idPrefix}_a${i}`,
      label: 'C',
      x: Math.round(cx + radius * Math.cos(angle)),
      y: Math.round(cy + radius * Math.sin(angle)),
      hiddenCarbon: true,
      color,
    });
  }
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    bonds.push({
      id: `${idPrefix}_b${i}`,
      fromId: atoms[i].id,
      toId: atoms[next].id,
      order: aromatic && sides === 6 ? (i === 0 ? 'aromatic' : 'single') : 'single',
      color,
    });
  }
  return { atoms, bonds };
}

export function insertChemStamp(
  scene: ChemistryScene,
  stamp: ChemStampKind,
  cx: number,
  cy: number,
  color = '#0f172a'
): ChemistryScene {
  const next = cloneChemistryScene(scene);
  const uid = `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

  if (
    stamp === 'benzene' ||
    stamp === 'cyclohexane' ||
    stamp === 'cyclopentane' ||
    stamp === 'cyclobutane' ||
    stamp === 'cyclopropane'
  ) {
    const sides =
      stamp === 'cyclopropane' ? 3 : stamp === 'cyclobutane' ? 4 : stamp === 'cyclopentane' ? 5 : 6;
    const rad = stamp === 'cyclopropane' ? 46 : stamp === 'cyclobutane' ? 48 : 54;
    const { atoms, bonds } = buildRingPolygon(cx, cy, sides, rad, stamp === 'benzene', uid, color);
    next.atoms.push(...atoms);
    next.bonds.push(...bonds);
  } else if (stamp === 'naphthalene') {
    const r = 46;
    const dx = Math.round(r * Math.cos(Math.PI / 6)); // half horizontal span of hex vertex
    const left = buildRingPolygon(cx - dx, cy, 6, r, true, `${uid}_L`, color);
    const right = buildRingPolygon(cx + dx, cy, 6, r, true, `${uid}_R`, color);
    next.atoms.push(...left.atoms, ...right.atoms);
    next.bonds.push(...left.bonds, ...right.bonds);
  } else if (stamp === 'propane_chain' || stamp === 'butane_chain' || stamp === 'hexane_chain') {
    const count = stamp === 'propane_chain' ? 3 : stamp === 'butane_chain' ? 4 : 6;
    const stepX = 44;
    const startX = -((count - 1) * stepX) / 2;
    for (let i = 0; i < count; i++) {
      const isEdge = i === 0 || i === count - 1;
      next.atoms.push({
        id: `${uid}_c${i}`,
        label: isEdge ? 'CH3' : 'C',
        x: Math.round(cx + startX + i * stepX),
        y: Math.round(cy + (i % 2 === 0 ? 15 : -15)),
        hiddenCarbon: !isEdge,
        color,
      });
    }
    for (let i = 0; i < count - 1; i++) {
      next.bonds.push({
        id: `${uid}_cb${i}`,
        fromId: `${uid}_c${i}`,
        toId: `${uid}_c${i + 1}`,
        order: 'single',
        color,
      });
    }
  } else if (stamp === 'carboxyl_group') {
    next.atoms.push(
      { id: `${uid}_c`, label: 'C', x: cx - 28, y: cy, hiddenCarbon: false, color },
      { id: `${uid}_o1`, label: 'O', x: cx - 28, y: cy - 52, color: '#dc2626' },
      { id: `${uid}_oh`, label: 'OH', x: cx + 24, y: cy + 28, color: '#dc2626' }
    );
    next.bonds.push(
      { id: `${uid}_b1`, fromId: `${uid}_c`, toId: `${uid}_o1`, order: 'double', color },
      { id: `${uid}_b2`, fromId: `${uid}_c`, toId: `${uid}_oh`, order: 'single', color }
    );
  } else if (stamp === 'hydroxyl_group') {
    next.atoms.push(
      { id: `${uid}_c`, label: 'C', x: cx - 28, y: cy, hiddenCarbon: true, color },
      { id: `${uid}_oh`, label: 'OH', x: cx + 28, y: cy, color: '#dc2626' }
    );
    next.bonds.push({ id: `${uid}_b1`, fromId: `${uid}_c`, toId: `${uid}_oh`, order: 'single', color });
  } else if (stamp === 'aldehyde_group') {
    next.atoms.push(
      { id: `${uid}_c`, label: 'C', x: cx - 22, y: cy, hiddenCarbon: false, color },
      { id: `${uid}_o`, label: 'O', x: cx - 22, y: cy - 50, color: '#dc2626' },
      { id: `${uid}_h`, label: 'H', x: cx + 26, y: cy + 26, color: '#0284c7' }
    );
    next.bonds.push(
      { id: `${uid}_b1`, fromId: `${uid}_c`, toId: `${uid}_o`, order: 'double', color },
      { id: `${uid}_b2`, fromId: `${uid}_c`, toId: `${uid}_h`, order: 'single', color }
    );
  } else if (stamp === 'amino_group') {
    next.atoms.push(
      { id: `${uid}_c`, label: 'C', x: cx - 28, y: cy, hiddenCarbon: true, color },
      { id: `${uid}_nh2`, label: 'NH2', x: cx + 28, y: cy, color: '#0284c7' }
    );
    next.bonds.push({ id: `${uid}_b1`, fromId: `${uid}_c`, toId: `${uid}_nh2`, order: 'single', color });
  } else if (stamp === 'nitro_group') {
    next.atoms.push(
      { id: `${uid}_c`, label: 'C', x: cx - 30, y: cy, hiddenCarbon: true, color },
      { id: `${uid}_no2`, label: 'NO2', x: cx + 28, y: cy, color: '#7c3aed' }
    );
    next.bonds.push({ id: `${uid}_b1`, fromId: `${uid}_c`, toId: `${uid}_no2`, order: 'single', color });
  } else if (stamp === 'ester_group') {
    next.atoms.push(
      { id: `${uid}_r1`, label: 'CH3', x: cx - 72, y: cy + 22, color },
      { id: `${uid}_c`, label: 'C', x: cx - 20, y: cy, hiddenCarbon: false, color },
      { id: `${uid}_o1`, label: 'O', x: cx - 20, y: cy - 52, color: '#dc2626' },
      { id: `${uid}_o2`, label: 'O', x: cx + 32, y: cy + 24, color: '#dc2626' },
      { id: `${uid}_r2`, label: 'CH3', x: cx + 82, y: cy, color }
    );
    next.bonds.push(
      { id: `${uid}_b1`, fromId: `${uid}_r1`, toId: `${uid}_c`, order: 'single', color },
      { id: `${uid}_b2`, fromId: `${uid}_c`, toId: `${uid}_o1`, order: 'double', color },
      { id: `${uid}_b3`, fromId: `${uid}_c`, toId: `${uid}_o2`, order: 'single', color },
      { id: `${uid}_b4`, fromId: `${uid}_o2`, toId: `${uid}_r2`, order: 'single', color }
    );
  }
  return next;
}

export function fitChemistrySceneToCanvas(scene: ChemistryScene, padding = 36): ChemistryScene {
  const next = cloneChemistryScene(scene);
  const xs: number[] = [];
  const ys: number[] = [];
  next.atoms.forEach((a) => {
    xs.push(a.x);
    ys.push(a.y);
  });
  next.arrows.forEach((ar) => {
    xs.push(ar.x1, ar.x2);
    ys.push(ar.y1, ar.y2);
  });
  next.apparatus.forEach((ap) => {
    xs.push(ap.x - 45, ap.x + 45);
    ys.push(ap.y - 50, ap.y + 50);
  });
  next.annotations.forEach((an) => {
    xs.push(an.x);
    ys.push(an.y);
  });
  if (xs.length === 0) return next;

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanW = Math.max(40, maxX - minX);
  const spanH = Math.max(40, maxY - minY);
  const availW = next.width - padding * 2;
  const availH = next.height - padding * 2;
  const scale = Math.min(1.45, Math.min(availW / spanW, availH / spanH));

  const cxOld = (minX + maxX) / 2;
  const cyOld = (minY + maxY) / 2;
  const cxNew = next.width / 2;
  const cyNew = next.height / 2;

  next.atoms.forEach((a) => {
    a.x = Math.round(cxNew + (a.x - cxOld) * scale);
    a.y = Math.round(cyNew + (a.y - cyOld) * scale);
  });
  next.arrows.forEach((ar) => {
    ar.x1 = Math.round(cxNew + (ar.x1 - cxOld) * scale);
    ar.y1 = Math.round(cyNew + (ar.y1 - cyOld) * scale);
    ar.x2 = Math.round(cxNew + (ar.x2 - cxOld) * scale);
    ar.y2 = Math.round(cyNew + (ar.y2 - cyOld) * scale);
  });
  next.apparatus.forEach((ap) => {
    ap.x = Math.round(cxNew + (ap.x - cxOld) * scale);
    ap.y = Math.round(cyNew + (ap.y - cyOld) * scale);
  });
  next.annotations.forEach((an) => {
    an.x = Math.round(cxNew + (an.x - cxOld) * scale);
    an.y = Math.round(cyNew + (an.y - cyOld) * scale);
  });
  return next;
}

export interface ChemistryPresetDefinition {
  key: string;
  domain: ChemistryDomain;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  gradeBand: 'preparatory' | 'secondary' | 'university' | 'general';
  suggestedStemAr: string;
  suggestedStemEn: string;
  suggestedModelAnswerAr: string;
  suggestedModelAnswerEn: string;
  scene: ChemistryScene;
}

function makeChemScene(
  presetKey: string,
  domain: ChemistryDomain,
  partial: Partial<ChemistryScene>
): ChemistryScene {
  return {
    presetKey,
    domain,
    width: 560,
    height: 320,
    numeralMode: 'arabic_indic',
    showGrid: false,
    showImplicitCarbons: false,
    showBondAngles: false,
    atoms: [],
    bonds: [],
    arrows: [],
    apparatus: [],
    annotations: [],
    ...partial,
  };
}

const BENZENE_RING = buildRingPolygon(280, 165, 6, 68, true, 'benz');
const PHENOL_RING = buildRingPolygon(245, 170, 6, 64, true, 'phen');
const TOLUENE_RING = buildRingPolygon(245, 170, 6, 64, true, 'tol');
const BENZOIC_RING = buildRingPolygon(225, 170, 6, 60, true, 'benzac');
const CYCLOHEXANE_RING = buildRingPolygon(280, 165, 6, 68, false, 'chex');
const CYCLOPENTANE_RING = buildRingPolygon(280, 170, 5, 68, false, 'cpen');

export const CHEMISTRY_PRESETS: ChemistryPresetDefinition[] = [
  // 1. ORGANIC STRUCTURES
  {
    key: 'org_benzene_aromatic',
    domain: 'organic_structures',
    titleAr: 'حلقة البنزين العطرية (C₆H₆)',
    titleEn: 'Benzene Aromatic Ring (C6H6)',
    subtitleAr: 'حلقة سداسية بالرنين الإلكتروني الداخلي المتبادل',
    subtitleEn: 'Hexagonal aromatic ring with delocalized π ring',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب الصيغة الجزيئية للمركب الموضح بالشكل وحدد نوع التهجين في ذرات الكربون ونوع التفاعلات المميزة له.</p>',
    suggestedStemEn: '<p>Write the molecular formula of the shown structure and state the carbon hybridization and main reaction type.</p>',
    suggestedModelAnswerAr: '<p>الصيغة الجزيئية: C₆H₆ (البنزين العطري) — التهجين sp² — يميل إلى تفاعلات الاستبدال الأروماتي.</p>',
    suggestedModelAnswerEn: '<p>Molecular formula: C6H6 (Benzene) — sp2 hybridization — undergoes electrophilic aromatic substitution.</p>',
    scene: makeChemScene('org_benzene_aromatic', 'organic_structures', {
      atoms: BENZENE_RING.atoms,
      bonds: BENZENE_RING.bonds,
      annotations: [{ id: 'a1', x: 280, y: 268, text: 'البنزين العطري (C₆H₆)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_phenol_hydroxyl',
    domain: 'organic_structures',
    titleAr: 'الفينول (C₆H₅OH)',
    titleEn: 'Phenol (Hydroxybenzene)',
    subtitleAr: 'حلقة بنزين متصلة بمجموعة هيدروكسيل نشطة',
    subtitleEn: 'Aromatic ring substituted with a hydroxyl functional group',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما اسم المركب العضوي الموضح بالشكل؟ ولماذا يتميز بصفة حمضية مقارنة بالكحولات الأليفاتية؟</p>',
    suggestedStemEn: '<p>Name the shown compound and explain why it is more acidic than aliphatic alcohols.</p>',
    suggestedModelAnswerAr: '<p>الفينول (C₆H₅OH)؛ لثبات أيون الفينوكسيد بالرنين الإلكتروني مع حلقة البنزين وسحبها للإلكترونات.</p>',
    suggestedModelAnswerEn: '<p>Phenol (C6H5OH); due to resonance stabilization of the phenoxide ion with the aromatic ring.</p>',
    scene: makeChemScene('org_phenol_hydroxyl', 'organic_structures', {
      atoms: [...PHENOL_RING.atoms, { id: 'ph_oh', label: 'OH', x: 245, y: 58, color: '#dc2626' }],
      bonds: [...PHENOL_RING.bonds, { id: 'ph_boh', fromId: PHENOL_RING.atoms[0].id, toId: 'ph_oh', order: 'single' }],
      annotations: [{ id: 'a1', x: 390, y: 170, text: 'C₆H₅OH — الفينول', fontSize: 13, fontWeight: 'bold', boxStyle: 'dashed', bgColor: '#f8fafc' }],
    }),
  },
  {
    key: 'org_toluene_methyl',
    domain: 'organic_structures',
    titleAr: 'الطولوين (ميثيل بنزين)',
    titleEn: 'Toluene (Methylbenzene)',
    subtitleAr: 'حلقة بنزين مرتبطة بمجموعة ميثيل CH₃',
    subtitleEn: 'Aromatic ring bonded to a methyl substituent',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>سمِّ المركب الموضح طبقاً لنظام الأيوباك، واذكر ناتج نيترته باستخدام خليط النيترة.</p>',
    suggestedStemEn: '<p>Provide the IUPAC name of the compound and its product upon exhaustive nitration.</p>',
    suggestedModelAnswerAr: '<p>ميثيل بنزين (الطولوين) — ينتج ثلاثي نيترو طولوين (TNT).</p>',
    suggestedModelAnswerEn: '<p>Methylbenzene (Toluene) — nitration yields 2,4,6-trinitrotoluene (TNT).</p>',
    scene: makeChemScene('org_toluene_methyl', 'organic_structures', {
      atoms: [...TOLUENE_RING.atoms, { id: 'tol_me', label: 'CH3', x: 245, y: 56, color: '#0284c7' }],
      bonds: [...TOLUENE_RING.bonds, { id: 'tol_bme', fromId: TOLUENE_RING.atoms[0].id, toId: 'tol_me', order: 'single' }],
      annotations: [{ id: 'a1', x: 395, y: 170, text: 'ميثيل بنزين (الطولوين)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_benzoic_acid',
    domain: 'organic_structures',
    titleAr: 'حمض البنزويك (C₆H₅COOH)',
    titleEn: 'Benzoic Acid',
    subtitleAr: 'حلقة بنزين مع مجموعة كربوكسيل –COOH',
    subtitleEn: 'Aromatic carboxylic acid structure',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدد المجموعة الوظيفية في المركب الموضح واكتب معادلة تفاعله مع الإيثانول في وجود H₂SO₄ المركز.</p>',
    suggestedStemEn: '<p>Identify the functional group and write its esterification reaction with ethanol.</p>',
    suggestedModelAnswerAr: '<p>مجموعة الكربوكسيل (-COOH) في حمض البنزويك؛ يتفاعل مع الإيثانول مكوناً بنزوات الإيثيل وماء.</p>',
    suggestedModelAnswerEn: '<p>Carboxylic acid (-COOH) in benzoic acid; reacts with ethanol to produce ethyl benzoate and water.</p>',
    scene: makeChemScene('org_benzoic_acid', 'organic_structures', {
      atoms: [
        ...BENZOIC_RING.atoms,
        { id: 'ba_c', label: 'C', x: 325, y: 140, color: '#0f172a' },
        { id: 'ba_o1', label: 'O', x: 325, y: 82, color: '#dc2626' },
        { id: 'ba_oh', label: 'OH', x: 380, y: 172, color: '#dc2626' },
      ],
      bonds: [
        ...BENZOIC_RING.bonds,
        { id: 'ba_link', fromId: BENZOIC_RING.atoms[1].id, toId: 'ba_c', order: 'single' },
        { id: 'ba_db', fromId: 'ba_c', toId: 'ba_o1', order: 'double' },
        { id: 'ba_sb', fromId: 'ba_c', toId: 'ba_oh', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 285, y: 268, text: 'حمض البنزويك (C₆H₅COOH)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_ethanol_alcohol',
    domain: 'organic_structures',
    titleAr: 'الإيثانول (كحول أولي)',
    titleEn: 'Ethanol (Primary Alcohol)',
    subtitleAr: 'صيغة بنائية مفصلة للإيثانول مع المجموعة الوظيفية',
    subtitleEn: 'Expanded structural formula of ethanol C2H5OH',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>صنّف الكحول الموضح بالشكل ثم اذكر ناتج أكسدته التامة بمحلول ثاني كرومات البوتاسيوم المحمض.</p>',
    suggestedStemEn: '<p>Classify the shown alcohol and state the final product of its complete oxidation.</p>',
    suggestedModelAnswerAr: '<p>الإيثانول كحول أولي؛ يتأكسد إلى أسيتالدهيد ثم إلى حمض الأسيتيك (الإيثانويك).</p>',
    suggestedModelAnswerEn: '<p>Ethanol is a primary alcohol; oxidizes to ethanal then ethanoic (acetic) acid.</p>',
    scene: makeChemScene('org_ethanol_alcohol', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'CH3', x: 165, y: 170 },
        { id: 'c2', label: 'CH2', x: 265, y: 130 },
        { id: 'oh', label: 'OH', x: 365, y: 170, color: '#dc2626' },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'single' },
        { id: 'b2', fromId: 'c2', toId: 'oh', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 265, y: 235, text: 'الإيثانول — CH₃–CH₂–OH', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_ethene_double',
    domain: 'organic_structures',
    titleAr: 'الإيثين — رابطة مزدوجة (C₂H₄)',
    titleEn: 'Ethene Double Bond (Alkene)',
    subtitleAr: 'ألكين غير مشبع يحتوي رابطة سيجما ورابطة باي',
    subtitleEn: 'Unsaturated alkene with sp2 planar 120° geometry',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما قيمة الزاوية بين الروابط في جزيء الإيثين الموضح، وكم عدد روابط سيجما وباي فيه؟</p>',
    suggestedStemEn: '<p>What is the bond angle in ethene, and how many sigma and pi bonds are present?</p>',
    suggestedModelAnswerAr: '<p>الزاوية ١٢٠° تقريباً — يحتوي ٥ روابط سيجما (σ) ورابطة واحدة باي (π).</p>',
    suggestedModelAnswerEn: '<p>Approximately 120° — contains 5 sigma (σ) bonds and 1 pi (π) bond.</p>',
    scene: makeChemScene('org_ethene_double', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'C', x: 230, y: 160 },
        { id: 'c2', label: 'C', x: 330, y: 160 },
        { id: 'h1', label: 'H', x: 170, y: 105, color: '#0284c7' },
        { id: 'h2', label: 'H', x: 170, y: 215, color: '#0284c7' },
        { id: 'h3', label: 'H', x: 390, y: 105, color: '#0284c7' },
        { id: 'h4', label: 'H', x: 390, y: 215, color: '#0284c7' },
      ],
      bonds: [
        { id: 'bdb', fromId: 'c1', toId: 'c2', order: 'double', color: '#dc2626' },
        { id: 'bh1', fromId: 'c1', toId: 'h1', order: 'single' },
        { id: 'bh2', fromId: 'c1', toId: 'h2', order: 'single' },
        { id: 'bh3', fromId: 'c2', toId: 'h3', order: 'single' },
        { id: 'bh4', fromId: 'c2', toId: 'h4', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 262, text: 'الإيثين (C₂H₄) — زاوية ١٢٠°', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_ethyne_triple',
    domain: 'organic_structures',
    titleAr: 'الإيثاين — رابطة ثلاثية (C₂H₂)',
    titleEn: 'Ethyne Triple Bond (Alkyne)',
    subtitleAr: 'ألكاين خطي بزاوية ١٨٠° وتهجين sp',
    subtitleEn: 'Linear 180° alkyne structure with sp hybridization',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب عدد الروابط π والروابط σ في جزيء الأسيتيلين (الإيثاين) الموضح بالشكل.</p>',
    suggestedStemEn: '<p>Count the pi and sigma bonds in the shown ethyne (acetylene) molecule.</p>',
    suggestedModelAnswerAr: '<p>يحتوي ٣ روابط سيجما (σ) ورابطتين باي (π) والشكل الفراغي خطي بزاوية ١٨٠°.</p>',
    suggestedModelAnswerEn: '<p>3 sigma (σ) bonds and 2 pi (π) bonds with linear 180° geometry.</p>',
    scene: makeChemScene('org_ethyne_triple', 'organic_structures', {
      atoms: [
        { id: 'h1', label: 'H', x: 130, y: 160, color: '#0284c7' },
        { id: 'c1', label: 'C', x: 230, y: 160 },
        { id: 'c2', label: 'C', x: 330, y: 160 },
        { id: 'h2', label: 'H', x: 430, y: 160, color: '#0284c7' },
      ],
      bonds: [
        { id: 'b1', fromId: 'h1', toId: 'c1', order: 'single' },
        { id: 'b2', fromId: 'c1', toId: 'c2', order: 'triple', color: '#7c3aed' },
        { id: 'b3', fromId: 'c2', toId: 'h2', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 228, text: 'الإيثاين (C₂H₂) — خطي ١٨٠°', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_cyclohexane_cyclopentane',
    domain: 'organic_structures',
    titleAr: 'الهكسان الحلقي المشبع (C₆H₁₂)',
    titleEn: 'Cyclohexane Saturated Ring (C6H12)',
    subtitleAr: 'ألكان حلقي مشبع مستقر (زاوية ١٠٩.٥°)',
    subtitleEn: 'Saturated cycloalkane hexagonal structure',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>قارن بين الهكسان الحلقي والبنزين العطري من حيث درجة التشبع والنشاط الكيميائي وتفاعل ماء البروم.</p>',
    suggestedStemEn: '<p>Compare cyclohexane and benzene in saturation, reactivity, and bromine water test.</p>',
    suggestedModelAnswerAr: '<p>الهكسان الحلقي ألكان حلقي مشبع لا يزيل لون ماء البروم، بينما البنزين أروماتي يتفاعل بالاستبدال ولا يزيل لون ماء البروم إلا مع عامل حفاز.</p>',
    suggestedModelAnswerEn: '<p>Cyclohexane is a saturated cycloalkane (no decolorization); benzene is aromatic undergoing substitution.</p>',
    scene: makeChemScene('org_cyclohexane_cyclopentane', 'organic_structures', {
      atoms: CYCLOHEXANE_RING.atoms,
      bonds: CYCLOHEXANE_RING.bonds,
      annotations: [{ id: 'a1', x: 280, y: 268, text: 'الهكسان الحلقي (C₆H₁₂)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_cyclopentane_strain',
    domain: 'organic_structures',
    titleAr: 'البنتان الحلقي (C₅H₁₀)',
    titleEn: 'Cyclopentane Ring (C5H10)',
    subtitleAr: 'حلقة خماسية مستقرة في الهيدروكربونات الحلقية',
    subtitleEn: 'Five-membered saturated cycloalkane ring',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>لماذا يعتبر البنتان الحلقي أكثر استقراراً ونشاطاً أقل من البروبان الحلقي؟</p>',
    suggestedStemEn: '<p>Why is cyclopentane far more stable and less reactive than cyclopropane?</p>',
    suggestedModelAnswerAr: '<p>لأن الزوايا في البنتان الحلقي (~١٠٨°) قريبة جداً من الزاوية المثالية ١٠٩.٥° مما يقلل التوتر الحلقي.</p>',
    suggestedModelAnswerEn: '<p>Internal angles (~108°) closely approach tetrahedral 109.5°, minimizing angle strain.</p>',
    scene: makeChemScene('org_cyclopentane_strain', 'organic_structures', {
      atoms: CYCLOPENTANE_RING.atoms,
      bonds: CYCLOPENTANE_RING.bonds,
      annotations: [{ id: 'a1', x: 280, y: 270, text: 'البنتان الحلقي (C₅H₁₀)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_chiral_tetrahedral',
    domain: 'organic_structures',
    titleAr: 'كربون كيرالي رباعي الأوجه (روابط إسفينية)',
    titleEn: 'Tetrahedral Chiral Carbon (Wedge & Dash)',
    subtitleAr: 'تمثيل ثلاثي الأبعاد لروابط الكربون الكيرالي',
    subtitleEn: '3D stereochemical representation using wedge and dashed bonds',
    gradeBand: 'university',
    suggestedStemAr: '<p>اشرح دلالة الرابطة الإسفينية الداكنة والرابطة المتقطعة حول ذرة الكربون المركزية في الشكل.</p>',
    suggestedStemEn: '<p>Explain the spatial meaning of the solid wedge and dashed bonds around the central chiral carbon.</p>',
    suggestedModelAnswerAr: '<p>الرابطة الإسفينية الداكنة تشير لبروز الذرة أمام مستوى الورقة، والمتقطعة لابتعادها خلف مستوى الورقة.</p>',
    suggestedModelAnswerEn: '<p>Solid wedge projects toward the viewer out of the plane; dashed wedge projects away behind the plane.</p>',
    scene: makeChemScene('org_chiral_tetrahedral', 'organic_structures', {
      atoms: [
        { id: 'c', label: 'C', x: 280, y: 165 },
        { id: 'top', label: 'COOH', x: 280, y: 78, color: '#dc2626' },
        { id: 'left', label: 'H2N', x: 185, y: 195, color: '#0284c7' },
        { id: 'front', label: 'CH3', x: 350, y: 235, color: '#059669' },
        { id: 'back', label: 'H', x: 372, y: 135, color: '#64748b' },
      ],
      bonds: [
        { id: 'b1', fromId: 'c', toId: 'top', order: 'single' },
        { id: 'b2', fromId: 'c', toId: 'left', order: 'single' },
        { id: 'b3', fromId: 'c', toId: 'front', order: 'wedge' },
        { id: 'b4', fromId: 'c', toId: 'back', order: 'dashed' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 282, text: 'ألانين — ذرة كربون غير متماثلة (كيرالية)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },

  // 2. REACTIONS & STOICHIOMETRY
  {
    key: 'rxn_esterification_eq',
    domain: 'reactions_stoichiometry',
    titleAr: 'تفاعل الأسترة المتزن (حمض + كحول)',
    titleEn: 'Fischer Esterification Equilibrium',
    subtitleAr: 'تفاعل حمض الأسيتيك والإيثانول في وجود عامل نازع للماء',
    subtitleEn: 'Reversible condensation of carboxylic acid and alcohol',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما دور حمض الكبريتيك المركز في تفاعل الأسترة الموضح بالشكل؟ وكيف نزيد من كمية الإستر الناتج؟</p>',
    suggestedStemEn: '<p>What is the role of conc. H2SO4 in the esterification equilibrium, and how can ester yield be maximized?</p>',
    suggestedModelAnswerAr: '<p>يعمل كعامل حفاز ونازع للماء لمنع التفاعل العكسي ودفع الاتزان نحو تكوين الإستر.</p>',
    suggestedModelAnswerEn: '<p>Acts as catalyst and dehydrating agent to remove water and shift equilibrium toward ester formation.</p>',
    scene: makeChemScene('rxn_esterification_eq', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'CH3COOH', x: 105, y: 155, color: '#dc2626' },
        { id: 'p1', label: '+', x: 168, y: 155 },
        { id: 'r2', label: 'C2H5OH', x: 225, y: 155, color: '#0284c7' },
        { id: 'pr1', label: 'CH3COOC2H5', x: 405, y: 155, color: '#059669' },
        { id: 'p2', label: '+', x: 472, y: 155 },
        { id: 'pr2', label: 'H2O', x: 510, y: 155, color: '#0284c7' },
      ],
      arrows: [
        {
          id: 'arr1',
          x1: 270,
          y1: 155,
          x2: 345,
          y2: 155,
          kind: 'equilibrium',
          aboveText: 'H₂SO₄ مركز',
          belowText: 'Δ',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'تفاعل الأسترة الانعكاسي', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_haber_ammonia',
    domain: 'reactions_stoichiometry',
    titleAr: 'تحضير النشادر بطريقة هابر-بوش',
    titleEn: 'Haber-Bosch Ammonia Synthesis',
    subtitleAr: 'اتزان كيميائي طارد للحرارة بضغط ٢٠٠ جو ودرجة ٥٠٠°م',
    subtitleEn: 'Exothermic N2 + 3H2 ⇌ 2NH3 equilibrium under Fe catalyst',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>طبق قاعدة لو شاتيليه لبيان أثر زيادة الضغط وخفض درجة الحرارة على إنتاج غاز النشادر في التفاعل الموضح.</p>',
    suggestedStemEn: '<p>Apply Le Chatelier’s principle to explain how higher pressure and lower temperature affect NH3 yield.</p>',
    suggestedModelAnswerAr: '<p>زيادة الضغط تزاح الاتزان نحو عدد المولات الأقل (النواتج NH₃)، وخفض الحرارة يزيحه نحو التفاعل الطارد للحرارة.</p>',
    suggestedModelAnswerEn: '<p>Higher pressure shifts toward fewer moles (NH3); lower temperature favors the exothermic forward reaction.</p>',
    scene: makeChemScene('rxn_haber_ammonia', 'reactions_stoichiometry', {
      atoms: [
        { id: 'n2', label: 'N2(g)', x: 95, y: 155, color: '#0284c7' },
        { id: 'plus', label: '+', x: 145, y: 155 },
        { id: 'h2', label: '3H2(g)', x: 200, y: 155, color: '#0f172a' },
        { id: 'nh3', label: '2NH3(g)', x: 385, y: 155, color: '#059669' },
        { id: 'dh', label: 'ΔH = -92 kJ', x: 475, y: 155, color: '#dc2626' },
      ],
      arrows: [
        {
          id: 'arr1',
          x1: 245,
          y1: 155,
          x2: 335,
          y2: 155,
          kind: 'equilibrium',
          aboveText: 'Fe / Mo',
          belowText: '500°C , 200 atm',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'تحضير النشادر — معادلة موزونة ومتزنة', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_benzene_resonance',
    domain: 'reactions_stoichiometry',
    titleAr: 'رنين كيكولي للبنزين',
    titleEn: 'Benzene Kekule Resonance',
    subtitleAr: 'صيغتا الرنين بين الروابط الأحادية والمزدوجة المتبادلة',
    subtitleEn: 'Two resonance contributors connected by double-headed resonance arrow',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>علل: تساوي أطوال جميع الروابط بين ذرات الكربون في حلقة البنزين وتوسطها بين طول الرابطة الأحادية والمزدوجة.</p>',
    suggestedStemEn: '<p>Explain why all carbon–carbon bond lengths in benzene are identical and intermediate in length.</p>',
    suggestedModelAnswerAr: '<p>بسبب عدم تمركز إلكترونات باي الستة (الرنين) وحركتها المستمرة حول ذرات الكربون الست في الحلقة.</p>',
    suggestedModelAnswerEn: '<p>Due to delocalization (resonance) of the six π electrons equally across all six ring carbons.</p>',
    scene: makeChemScene('rxn_benzene_resonance', 'reactions_stoichiometry', {
      atoms: [
        ...buildRingPolygon(165, 160, 6, 52, false, 'res1').atoms,
        ...buildRingPolygon(395, 160, 6, 52, false, 'res2').atoms,
      ],
      bonds: [
        ...buildRingPolygon(165, 160, 6, 52, false, 'res1').bonds.map((b, i) => ({
          ...b,
          order: (i % 2 === 0 ? 'double' : 'single') as ChemistryBondOrder,
        })),
        ...buildRingPolygon(395, 160, 6, 52, false, 'res2').bonds.map((b, i) => ({
          ...b,
          order: (i % 2 === 1 ? 'double' : 'single') as ChemistryBondOrder,
        })),
      ],
      arrows: [
        { id: 'res_arr', x1: 245, y1: 160, x2: 315, y2: 160, kind: 'resonance', color: '#7c3aed' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 255, text: 'عدم تمركز الإلكترونات (الرنين)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },

  // 3. ELECTROCHEMISTRY & LAB APPARATUS
  {
    key: 'lab_galvanic_daniell',
    domain: 'electrochemistry_labs',
    titleAr: 'خلية دانيال الجلفانية (Zn / Cu)',
    titleEn: 'Daniell Galvanic Cell (Zn / Cu)',
    subtitleAr: 'نصفا خلية الأنود والكاثود والقنطرة الملحية والفولتميتر',
    subtitleEn: 'Complete Zn/Cu electrochemical cell with salt bridge and voltmeter',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ادرس الخلية الجلفانية الموضحة ثم اكتب الرمز الاصطلاحي لها وحدد اتجاه سريان الإلكترونات والأنود والكاثود.</p>',
    suggestedStemEn: '<p>Study the galvanic cell diagram, write the cell notation, and identify anode, cathode, and electron flow.</p>',
    suggestedModelAnswerAr: '<p>الأنود: الخارصين Zn، الكاثود: النحاس Cu، الإلكترونات تسري من Zn إلى Cu؛ الرمز الاصطلاحي: Zn | Zn²⁺ || Cu²⁺ | Cu.</p>',
    suggestedModelAnswerEn: '<p>Anode: Zn, Cathode: Cu; electrons flow Zn → Cu; notation: Zn | Zn2+ || Cu2+ | Cu.</p>',
    scene: makeChemScene('lab_galvanic_daniell', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'galv1',
          kind: 'galvanic_cell',
          x: 280,
          y: 170,
          scale: 1.05,
          label: 'Zn (أنود)  →  Cu (كاثود)',
          subLabel: '1.10 V',
          liquidColor: '#bae6fd',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 286, text: 'القنطرة الملحية (Na₂SO₄)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'lab_titration_burette',
    domain: 'electrochemistry_labs',
    titleAr: 'جهاز المعايرة (السحاحة والدورق المخروطي)',
    titleEn: 'Acid-Base Titration Setup',
    subtitleAr: 'سحاحة مدرجة فوق دورق مخروطي للمعايرة الحجمية',
    subtitleEn: 'Graduated burette positioned over an Erlenmeyer flask',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما الغرض من استخدام الدليل المناسب داخل الدورق المخروطي أثناء عملية المعايرة الموضحة بالشكل؟</p>',
    suggestedStemEn: '<p>State the purpose of adding a chemical indicator inside the conical flask during titration.</p>',
    suggestedModelAnswerAr: '<p>تحديد نقطة نهاية التفاعل (نقطة التعادل) من خلال تغير لون المحلول عند انتهاء المعايرة.</p>',
    suggestedModelAnswerEn: '<p>To detect the end point via a sharp color change when neutralization completes.</p>',
    scene: makeChemScene('lab_titration_burette', 'electrochemistry_labs', {
      apparatus: [
        { id: 'bur', kind: 'burette', x: 260, y: 112, scale: 0.95, label: 'محلول قياسي NaOH', liquidColor: '#bae6fd' },
        { id: 'erl', kind: 'erlenmeyer', x: 260, y: 235, scale: 0.9, label: 'حمض HCl + دليل', liquidColor: '#fbcfe8' },
      ],
      annotations: [{ id: 'a1', x: 405, y: 185, text: 'عملية المعايرة الحجمية', fontSize: 12, fontWeight: 'bold', boxStyle: 'dashed', bgColor: '#f8fafc' }],
    }),
  },
  {
    key: 'lab_heating_beaker',
    domain: 'electrochemistry_labs',
    titleAr: 'تسخين محلول في كأس زجاجي',
    titleEn: 'Heated Beaker Assembly',
    subtitleAr: 'كأس زجاجي مدرج مع لهب بنزن لتوضيح تفاعلات التسخين',
    subtitleEn: 'Graduated laboratory beaker with Bunsen burner heat source',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>اذكر أسباب استخدام زجاج البايركس في صناعة الكؤوس والدوارق المخبرية الموضحة بالشكل.</p>',
    suggestedStemEn: '<p>Why are laboratory beakers and flasks manufactured from borosilicate (Pyrex) glass?</p>',
    suggestedModelAnswerAr: '<p>لأنه يتحمل درجات الحرارة العالية ولا يتمدد أو ينكسر بالحرارة ولا يتفاعل مع معظم المواد الكيميائية.</p>',
    suggestedModelAnswerEn: '<p>High thermal shock resistance, low thermal expansion, and strong chemical inertness.</p>',
    scene: makeChemScene('lab_heating_beaker', 'electrochemistry_labs', {
      apparatus: [
        { id: 'bk', kind: 'beaker', x: 215, y: 145, scale: 1.05, label: 'محلول CuSO₄', liquidColor: '#38bdf8' },
        { id: 'br', kind: 'burner', x: 215, y: 245, scale: 0.9, label: 'لهب تسخين' },
        { id: 'rf', kind: 'round_flask', x: 380, y: 175, scale: 1.0, label: 'دورق مستدير', liquidColor: '#a7f3d0' },
      ],
    }),
  },

  // 4. ATOMIC STRUCTURE & BONDING
  {
    key: 'atom_bohr_carbon',
    domain: 'atomic_bonding',
    titleAr: 'التوزيع الإلكتروني لذرة الكربون (₆C)',
    titleEn: 'Bohr Atom Model — Carbon (6C)',
    subtitleAr: 'نواة موجبة ومستويان للطاقة (K=2, L=4)',
    subtitleEn: 'Nucleus + two principal shells (2, 4)',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>ادرس نموذج ذرة بور الموضح، ثم حدد العدد الذري وموقع العنصر في الجدول الدوري وتكافؤه.</p>',
    suggestedStemEn: '<p>From the shown Bohr model, find the atomic number, group/period position, and valency.</p>',
    suggestedModelAnswerAr: '<p>العدد الذري ٦ (الكربون) — الدورة الثانية، المجموعة ١٤ (4A) — رباعي التكافؤ.</p>',
    suggestedModelAnswerEn: '<p>Atomic number 6 (Carbon) — Period 2, Group 14 (IVA) — tetravalent (4).</p>',
    scene: makeChemScene('atom_bohr_carbon', 'atomic_bonding', {
      apparatus: [{ id: 'bohr_c', kind: 'bohr_atom', x: 280, y: 155, scale: 1.1, atomicNumber: 6, label: 'الكربون ₆C (2, 4)' }],
    }),
  },
  {
    key: 'atom_bohr_sodium',
    domain: 'atomic_bonding',
    titleAr: 'التوزيع الإلكتروني لذرة الصوديوم (₁₁Na)',
    titleEn: 'Bohr Atom Model — Sodium (11Na)',
    subtitleAr: 'ثلاثة مستويات رئيسية للطاقة (2, 8, 1)',
    subtitleEn: 'Alkali metal three-shell electron distribution (2, 8, 1)',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>استنتج نوع الأيون الذي تكوّنه الذرة الموضحة عند الدخول في تفاعل كيميائي، ولماذا؟</p>',
    suggestedStemEn: '<p>Deduce the ion charge formed by this atom during chemical bonding and explain why.</p>',
    suggestedModelAnswerAr: '<p>تكون أيوناً موجباً أحادياً (Na⁺) لأنها تميل لفقد إلكترون مستوى التكافؤ الأخير لتصل للتركيب الثماني المستقر.</p>',
    suggestedModelAnswerEn: '<p>Forms a +1 cation (Na+) by losing its single outer valence electron to attain a stable octet.</p>',
    scene: makeChemScene('atom_bohr_sodium', 'atomic_bonding', {
      apparatus: [{ id: 'bohr_na', kind: 'bohr_atom', x: 280, y: 155, scale: 1.05, atomicNumber: 11, label: 'الصوديوم ₁₁Na (2, 8, 1)' }],
    }),
  },
  {
    key: 'atom_dative_ammonium',
    domain: 'atomic_bonding',
    titleAr: 'الرابطة التناسقية في أيون الأمونيوم (NH₄⁺)',
    titleEn: 'Coordinate (Dative) Bond in NH4+',
    subtitleAr: 'زوج حر من إلكترونات النيتروجين يُمنح لأيون الهيدروجين H⁺',
    subtitleEn: 'Nitrogen lone pair donated to a proton via coordinate arrow',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اذكر أنواع الروابط الموجودة في كلوريد الأمونيوم (NH₄Cl) موضحاً الذرة المانحة والمستقبلة في أيون الأمونيوم.</p>',
    suggestedStemEn: '<p>Identify all bond types in NH4Cl and name the donor and acceptor in the dative bond.</p>',
    suggestedModelAnswerAr: '<p>روابط تساهمية قطبية ورابطة تناسقية (N مانحة وH⁺ مستقبلة) ورابطة أيونية بين NH₄⁺ و Cl⁻.</p>',
    suggestedModelAnswerEn: '<p>Polar covalent bonds, one dative bond (N donor → H+ acceptor), and an ionic bond with Cl-.</p>',
    scene: makeChemScene('atom_dative_ammonium', 'atomic_bonding', {
      atoms: [
        { id: 'n', label: 'N', x: 280, y: 165, color: '#0284c7' },
        { id: 'h1', label: 'H', x: 280, y: 78 },
        { id: 'h2', label: 'H', x: 185, y: 165 },
        { id: 'h3', label: 'H', x: 280, y: 252 },
        { id: 'hp', label: 'H⁺', x: 375, y: 165, color: '#dc2626' },
      ],
      bonds: [
        { id: 'b1', fromId: 'n', toId: 'h1', order: 'single' },
        { id: 'b2', fromId: 'n', toId: 'h2', order: 'single' },
        { id: 'b3', fromId: 'n', toId: 'h3', order: 'single' },
        { id: 'bd', fromId: 'n', toId: 'hp', order: 'dative', color: '#dc2626', label: 'تناسقية' },
      ],
      annotations: [{ id: 'a1', x: 445, y: 165, text: '[NH₄]⁺', fontSize: 15, fontWeight: 'bold', boxStyle: 'solid', bgColor: '#eff6ff' }],
    }),
  },

  // 5. THERMODYNAMICS & KINETICS
  {
    key: 'thermo_exothermic_enthalpy',
    domain: 'thermodynamics_kinetics',
    titleAr: 'منحنى الطاقة لتفاعل طارد للحرارة (مع طاقة التنشيط)',
    titleEn: 'Exothermic Reaction Energy Profile',
    subtitleAr: 'بيان طاقة المتفاعلات والنواتج وطاقة التنشيط والعامل الحفاز',
    subtitleEn: 'Enthalpy diagram showing ΔH < 0 and catalyzed Ea',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>من الرسم البياني المقابل، حدد نوع التفاعل (طارد أم ماص) واذكر أثر إضافة العامل الحفاز على قيمة Ea و ΔH.</p>',
    suggestedStemEn: '<p>From the energy diagram, state if it is exothermic or endothermic and describe the effect of a catalyst on Ea and ΔH.</p>',
    suggestedModelAnswerAr: '<p>التفاعل طارد للحرارة لأن طاقة النواتج أقل من المتفاعلات (ΔH سالبة). العامل الحفاز يقلل طاقة التنشيط Ea ولا يغير ΔH.</p>',
    suggestedModelAnswerEn: '<p>Exothermic (products lower than reactants, ΔH < 0). A catalyst lowers Ea without changing ΔH.</p>',
    scene: makeChemScene('thermo_exothermic_enthalpy', 'thermodynamics_kinetics', {
      apparatus: [
        {
          id: 'ent1',
          kind: 'enthalpy_curve',
          x: 280,
          y: 165,
          scale: 1.05,
          label: 'تفاعل طارد للحرارة (ΔH < 0)',
          subLabel: 'Ea بدون حفاز / مع حفاز',
        },
      ],
    }),
  },

  // === EXPANDED CURRICULUM PRESETS (27 NEW UNIQUE PRESETS -> 43 TOTAL) ===
  // 1B. ORGANIC STRUCTURES (EXPANSION)
  {
    key: 'org_methane_3d_tetrahedral',
    domain: 'organic_structures',
    titleAr: 'الميثان ثلاثي الأبعاد (CH₄)',
    titleEn: 'Methane 3D Tetrahedral (CH4)',
    subtitleAr: 'تهجين sp³ وزاوية ١٠٩.٥° بالروابط الإسفينية',
    subtitleEn: 'sp3 tetrahedral 109.5° wedge-dash representation',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدد نوع التهجين وقيمة الزاوية بين الروابط في جزيء الميثان الموضح بالشكل.</p>',
    suggestedStemEn: '<p>State the hybridization and bond angle in the shown methane molecule.</p>',
    suggestedModelAnswerAr: '<p>تهجين sp³ — شكل رباعي الأوجه منتظم بزاوية ١٠٩.٥°.</p>',
    suggestedModelAnswerEn: '<p>sp3 hybridization — regular tetrahedral geometry with 109.5° bond angles.</p>',
    scene: makeChemScene('org_methane_3d_tetrahedral', 'organic_structures', {
      atoms: [
        { id: 'c', label: 'C', x: 280, y: 165 },
        { id: 'h1', label: 'H', x: 280, y: 80, color: '#0284c7' },
        { id: 'h2', label: 'H', x: 185, y: 195, color: '#0284c7' },
        { id: 'h3', label: 'H', x: 350, y: 235, color: '#0284c7' },
        { id: 'h4', label: 'H', x: 368, y: 132, color: '#0284c7' },
      ],
      bonds: [
        { id: 'b1', fromId: 'c', toId: 'h1', order: 'single' },
        { id: 'b2', fromId: 'c', toId: 'h2', order: 'single' },
        { id: 'b3', fromId: 'c', toId: 'h3', order: 'wedge' },
        { id: 'b4', fromId: 'c', toId: 'h4', order: 'dashed' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 282, text: 'CH4 — 109.5° (sp³)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_cis_2_butene',
    domain: 'organic_structures',
    titleAr: 'متشابه سيس-٢-بيوتين (التشكل الهندسي)',
    titleEn: 'cis-2-Butene (Geometric Isomer)',
    subtitleAr: 'مجموعتا الميثيل على نفس الجانب من الرابطة المزدوجة',
    subtitleEn: 'Two methyl groups on the same side of the C=C bond',
    gradeBand: 'university',
    suggestedStemAr: '<p>اكتب اسم الأيزومر الهندسي الموضح بالشكل، وقارن بين درجة غليانه ودرجة غليان الأيزومر ترانس-٢-بيوتين.</p>',
    suggestedStemEn: '<p>Name the shown geometric isomer and compare its boiling point with trans-2-butene.</p>',
    suggestedModelAnswerAr: '<p>سيس-٢-بيوتين؛ له عزم ثنائي قطب غير صفري لذلك درجة غليانه أعلى من ترانس-٢-بيوتين.</p>',
    suggestedModelAnswerEn: '<p>cis-2-Butene; possesses net dipole moment so it has a higher boiling point than trans-2-butene.</p>',
    scene: makeChemScene('org_cis_2_butene', 'organic_structures', {
      atoms: [
        { id: 'c2', label: 'C', x: 235, y: 165 },
        { id: 'c3', label: 'C', x: 325, y: 165 },
        { id: 'me1', label: 'CH3', x: 175, y: 100, color: '#0284c7' },
        { id: 'me2', label: 'CH3', x: 385, y: 100, color: '#0284c7' },
        { id: 'h1', label: 'H', x: 175, y: 225 },
        { id: 'h2', label: 'H', x: 385, y: 225 },
      ],
      bonds: [
        { id: 'db', fromId: 'c2', toId: 'c3', order: 'double', color: '#dc2626' },
        { id: 'b1', fromId: 'c2', toId: 'me1', order: 'single' },
        { id: 'b2', fromId: 'c3', toId: 'me2', order: 'single' },
        { id: 'b3', fromId: 'c2', toId: 'h1', order: 'single' },
        { id: 'b4', fromId: 'c3', toId: 'h2', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 274, text: 'cis-2-Butene', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_trans_2_butene',
    domain: 'organic_structures',
    titleAr: 'متشابه ترانس-٢-بيوتين (التشكل الهندسي)',
    titleEn: 'trans-2-Butene (Geometric Isomer)',
    subtitleAr: 'مجموعتا الميثيل على جانبين متقابلين حول الرابطة C=C',
    subtitleEn: 'Methyl substituents on opposite sides of the C=C double bond',
    gradeBand: 'university',
    suggestedStemAr: '<p>لماذا ينعدم العزم القطبي الكلي في جزيء ترانس-٢-بيوتين الموضح بالشكل؟</p>',
    suggestedStemEn: '<p>Explain why the net dipole moment cancels out in the shown trans-2-butene isomer.</p>',
    suggestedModelAnswerAr: '<p>لتماثل الجزيء وتعاكس اتجاهي استقطاب مجموعتي الميثيل على جانبي الرابطة المزدوجة.</p>',
    suggestedModelAnswerEn: '<p>Due to symmetry, bond dipoles of the opposite methyl groups cancel completely.</p>',
    scene: makeChemScene('org_trans_2_butene', 'organic_structures', {
      atoms: [
        { id: 'c2', label: 'C', x: 235, y: 165 },
        { id: 'c3', label: 'C', x: 325, y: 165 },
        { id: 'me1', label: 'CH3', x: 175, y: 100, color: '#0284c7' },
        { id: 'h2', label: 'H', x: 385, y: 100 },
        { id: 'h1', label: 'H', x: 175, y: 225 },
        { id: 'me2', label: 'CH3', x: 385, y: 225, color: '#0284c7' },
      ],
      bonds: [
        { id: 'db', fromId: 'c2', toId: 'c3', order: 'double', color: '#dc2626' },
        { id: 'b1', fromId: 'c2', toId: 'me1', order: 'single' },
        { id: 'b2', fromId: 'c3', toId: 'h2', order: 'single' },
        { id: 'b3', fromId: 'c2', toId: 'h1', order: 'single' },
        { id: 'b4', fromId: 'c3', toId: 'me2', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 274, text: 'trans-2-Butene', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_1_3_butadiene',
    domain: 'organic_structures',
    titleAr: '١، ٣-بيوتاديين (روابط مزدوجة متبادلة)',
    titleEn: '1,3-Butadiene (Conjugated Diene)',
    subtitleAr: 'سلسلة تحتوي رابطتين مزدوجتين متعاقبتين',
    subtitleEn: 'Conjugated diene system with alternating double bonds',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب عدد مولات الهيدروجين اللازمة لتشبع ١ مول من المركب الموضح، واكتب اسم الناتج النهائي.</p>',
    suggestedStemEn: '<p>How many moles of H2 are required to fully saturate 1 mole of the shown compound, and what is the product?</p>',
    suggestedModelAnswerAr: '<p>يلزم ٢ مول من H₂ لوجود رابطتين باي، وينتج البيوتان العادي (C₄H₁₀).</p>',
    suggestedModelAnswerEn: '<p>2 moles of H2 (two pi bonds) yielding n-butane (C4H10).</p>',
    scene: makeChemScene('org_1_3_butadiene', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'H2C', x: 130, y: 185 },
        { id: 'c2', label: 'CH', x: 225, y: 125 },
        { id: 'c3', label: 'CH', x: 335, y: 185 },
        { id: 'c4', label: 'CH2', x: 430, y: 125 },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'double', color: '#dc2626' },
        { id: 'b2', fromId: 'c2', toId: 'c3', order: 'single' },
        { id: 'b3', fromId: 'c3', toId: 'c4', order: 'double', color: '#dc2626' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 255, text: 'CH2=CH-CH=CH2', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_acetone_ketone',
    domain: 'organic_structures',
    titleAr: 'الأسيتون / بروبانون (كيتون)',
    titleEn: 'Acetone / Propanone (Ketone)',
    subtitleAr: 'مجموعة كربونيل وسطية C=O بين مجموعتي ميثيل',
    subtitleEn: 'Simplest ketone with internal carbonyl functional group',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>سمِّ المركب الموضح بنظام الأيوباك واذكر اسم الكحول الثانوي الناتج عن اختزاله بالهيدروجين.</p>',
    suggestedStemEn: '<p>Give the IUPAC name of the compound and the secondary alcohol formed upon reduction.</p>',
    suggestedModelAnswerAr: '<p>بروبانون (الأسيتون)؛ يُختزل إلى ٢-بروبانول (كحول أيزوبروبيلي).</p>',
    suggestedModelAnswerEn: '<p>Propanone (acetone); reduces to 2-propanol (isopropyl alcohol).</p>',
    scene: makeChemScene('org_acetone_ketone', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'CH3', x: 170, y: 200 },
        { id: 'c2', label: 'C', x: 280, y: 155 },
        { id: 'o', label: 'O', x: 280, y: 78, color: '#dc2626' },
        { id: 'c3', label: 'CH3', x: 390, y: 200 },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'single' },
        { id: 'b2', fromId: 'c2', toId: 'o', order: 'double', color: '#dc2626' },
        { id: 'b3', fromId: 'c2', toId: 'c3', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 268, text: 'CH3COCH3 — بروبانون', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_acetaldehyde_aldehyde',
    domain: 'organic_structures',
    titleAr: 'الأسيتالدهيد / إيثانال (ألدهيد)',
    titleEn: 'Acetaldehyde / Ethanal (Aldehyde)',
    subtitleAr: 'مجموعة فورميل طرفية –CHO قابلة للأكسدة',
    subtitleEn: 'Terminal aldehyde group ready for oxidation to carboxylic acid',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كيف تميز عملياً بين المركب الموضح (إيثانال) والأسيتون باستخدام محلول فهلنج؟</p>',
    suggestedStemEn: '<p>How can you distinguish the shown ethanal from acetone experimentally using Fehling’s solution?</p>',
    suggestedModelAnswerAr: '<p>الإيثانال يختزل محلول فهلنج الأزرق ويكون راسباً أحمر طوبياً من Cu₂O، بينما الأسيتون لا يتفاعل.</p>',
    suggestedModelAnswerEn: '<p>Ethanal reduces blue Fehling’s reagent forming a brick-red Cu2O precipitate; acetone does not react.</p>',
    scene: makeChemScene('org_acetaldehyde_aldehyde', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'CH3', x: 170, y: 185 },
        { id: 'c2', label: 'C', x: 280, y: 150 },
        { id: 'o', label: 'O', x: 280, y: 74, color: '#dc2626' },
        { id: 'h', label: 'H', x: 380, y: 195, color: '#0284c7' },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'single' },
        { id: 'b2', fromId: 'c2', toId: 'o', order: 'double', color: '#dc2626' },
        { id: 'b3', fromId: 'c2', toId: 'h', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 262, text: 'CH3CHO — إيثانال', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_ethyl_acetate_ester',
    domain: 'organic_structures',
    titleAr: 'إستر أسيتات الإيثيل (CH₃COOC₂H₅)',
    titleEn: 'Ethyl Acetate Ester',
    subtitleAr: 'المجموعة الإسترية –COO– بين الإيثانول وحمض الأسيتيك',
    subtitleEn: 'Ester linkage formed from acetic acid and ethanol',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب اسم الحمض والكحول المستخدمين في تحضير الإستر الموضح، ثم اكتب ناتج تحلله النشادري.</p>',
    suggestedStemEn: '<p>Identify the parent acid and alcohol for this ester, and write its ammonolysis products.</p>',
    suggestedModelAnswerAr: '<p>حمض الأسيتيك والإيثانول؛ التحلل النشادري يعطي أسيتاميد (CH₃CONH₂) وإيثانول.</p>',
    suggestedModelAnswerEn: '<p>Acetic acid and ethanol; ammonolysis gives acetamide (CH3CONH2) and ethanol.</p>',
    scene: makeChemScene('org_ethyl_acetate_ester', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'CH3', x: 115, y: 175 },
        { id: 'c2', label: 'C', x: 215, y: 155 },
        { id: 'o1', label: 'O', x: 215, y: 78, color: '#dc2626' },
        { id: 'o2', label: 'O', x: 305, y: 190, color: '#dc2626' },
        { id: 'c3', label: 'CH2', x: 385, y: 150 },
        { id: 'c4', label: 'CH3', x: 465, y: 190 },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'single' },
        { id: 'b2', fromId: 'c2', toId: 'o1', order: 'double', color: '#dc2626' },
        { id: 'b3', fromId: 'c2', toId: 'o2', order: 'single' },
        { id: 'b4', fromId: 'o2', toId: 'c3', order: 'single' },
        { id: 'b5', fromId: 'c3', toId: 'c4', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 266, text: 'CH3COOC2H5 — أسيتات الإيثيل', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_naphthalene_fused',
    domain: 'organic_structures',
    titleAr: 'النفثالين (C₁₀H₈ — حلقتان مندمجتان)',
    titleEn: 'Naphthalene (Fused Aromatic Rings C10H8)',
    subtitleAr: 'هيدروكربون أروماتي ثنائي الحلقة العطرية',
    subtitleEn: 'Bicyclic aromatic hydrocarbon with 10 π electrons',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب الصيغة الجزيئية للمركب الأروماتي الموضح بالشكل واحسب عدد مولات الهيدروجين اللازمة لتشبعه التام.</p>',
    suggestedStemEn: '<p>Give the molecular formula of naphthalene and moles of H2 required for complete hydrogenation.</p>',
    suggestedModelAnswerAr: '<p>الصيغة الجزيئية C₁₀H₈، ويحتاج ٥ مول من H₂ ليتحول إلى الديكالين (C₁₀H₁₈).</p>',
    suggestedModelAnswerEn: '<p>Molecular formula C10H8; consumes 5 moles of H2 to yield decalin (C10H18).</p>',
    scene: makeChemScene('org_naphthalene_fused', 'organic_structures', {
      atoms: [
        ...buildRingPolygon(232, 160, 6, 56, true, 'naphL').atoms,
        ...buildRingPolygon(329, 160, 6, 56, true, 'naphR').atoms,
      ],
      bonds: [
        ...buildRingPolygon(232, 160, 6, 56, true, 'naphL').bonds,
        ...buildRingPolygon(329, 160, 6, 56, true, 'naphR').bonds,
      ],
      annotations: [{ id: 'a1', x: 280, y: 264, text: 'C10H8 — النفثالين', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_aniline_amine',
    domain: 'organic_structures',
    titleAr: 'الأنيلين (أمين أروماتي C₆H₅NH₂)',
    titleEn: 'Aniline (Aminobenzene)',
    subtitleAr: 'حلقة بنزين متصلة بمجموعة أمينو قاعدية',
    subtitleEn: 'Primary aromatic amine ring structure',
    gradeBand: 'university',
    suggestedStemAr: '<p>رتب المركبات التالية تصاعدياً حسب القاعدية: الأمونيا، الأنيلين، ميثيل أمين، مع التعليل.</p>',
    suggestedStemEn: '<p>Rank ammonia, aniline, and methylamine in increasing basicity and explain.</p>',
    suggestedModelAnswerAr: '<p>الأنيلين < الأمونيا < ميثيل أمين؛ لأن زوج إلكترونات النيتروجين في الأنيلين يدخل في رنين مع الحلقة فيقل توفره للبروتون.</p>',
    suggestedModelAnswerEn: '<p>Aniline < Ammonia < Methylamine; nitrogen lone pair delocalizes into benzene ring reducing availability.</p>',
    scene: makeChemScene('org_aniline_amine', 'organic_structures', {
      atoms: [
        ...buildRingPolygon(250, 172, 6, 62, true, 'anil').atoms,
        { id: 'nh2', label: 'NH2', x: 250, y: 62, color: '#0284c7' },
      ],
      bonds: [
        ...buildRingPolygon(250, 172, 6, 62, true, 'anil').bonds,
        { id: 'bn', fromId: 'anil_a0', toId: 'nh2', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 395, y: 172, text: 'C6H5NH2 — الأنيلين', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_aspirin_acetylsalicylic',
    domain: 'organic_structures',
    titleAr: 'الأسبرين (حمض أسيتيل الساليسيليك)',
    titleEn: 'Aspirin (Acetylsalicylic Acid)',
    subtitleAr: 'حلقة بنزين تحمل مجموعتي كربوكسيل وإستر',
    subtitleEn: 'Aromatic pharmaceutical combining carboxyl and ester functional groups',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدد المجموعتين الوظيفيتين في جزيء الأسبرين الموضح، واذكر المادة التي تضاف لتقليل أثره الحمضي على المعدة.</p>',
    suggestedStemEn: '<p>Identify the two oxygen-containing functional groups in aspirin and explain how stomach irritation is buffered.</p>',
    suggestedModelAnswerAr: '<p>مجموعة الكربوكسيل (-COOH) ومجموعة الإستر (-OCOCH₃)؛ تضاف مادة قاعدية لطيفة مثل هيدروكسيد الألومنيوم.</p>',
    suggestedModelAnswerEn: '<p>Carboxylic acid (-COOH) and ester (-OCOCH3); buffered with antacids such as Al(OH)3.</p>',
    scene: makeChemScene('org_aspirin_acetylsalicylic', 'organic_structures', {
      atoms: [
        ...buildRingPolygon(215, 165, 6, 56, true, 'asp').atoms,
        { id: 'cooh', label: 'COOH', x: 215, y: 62, color: '#dc2626' },
        { id: 'o_est', label: 'O', x: 315, y: 135, color: '#dc2626' },
        { id: 'c_est', label: 'C', x: 380, y: 172 },
        { id: 'o_db', label: 'O', x: 380, y: 235, color: '#dc2626' },
        { id: 'ch3', label: 'CH3', x: 455, y: 135 },
      ],
      bonds: [
        ...buildRingPolygon(215, 165, 6, 56, true, 'asp').bonds,
        { id: 'b1', fromId: 'asp_a0', toId: 'cooh', order: 'single' },
        { id: 'b2', fromId: 'asp_a1', toId: 'o_est', order: 'single' },
        { id: 'b3', fromId: 'o_est', toId: 'c_est', order: 'single' },
        { id: 'b4', fromId: 'c_est', toId: 'o_db', order: 'double', color: '#dc2626' },
        { id: 'b5', fromId: 'c_est', toId: 'ch3', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 285, text: 'الأسبرين — أسيتيل حمض الساليسيليك', fontSize: 12, fontWeight: 'bold' }],
    }),
  },

  // 2B. REACTIONS & STOICHIOMETRY (EXPANSION)
  {
    key: 'rxn_ethanol_dehydration',
    domain: 'reactions_stoichiometry',
    titleAr: 'نزع الماء من الإيثانول لتكوين الإيثين',
    titleEn: 'Dehydration of Ethanol to Ethene',
    subtitleAr: 'تفاعل حذف بالماء عند ١٨٠°م مع H₂SO₄ المركز',
    subtitleEn: 'Acid-catalyzed elimination of H2O at 180°C',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>تتبع خطوات نزع الماء من الإيثانول عند ١٨٠°م موضحاً المركب الوسطي المتكون عند ٨٠°م.</p>',
    suggestedStemEn: '<p>Trace ethanol dehydration at 180°C and identify the intermediate formed at 80°C.</p>',
    suggestedModelAnswerAr: '<p>يتكون كبريتات إيثيل هيدروجينية عند ٨٠°م ثم تنحل حرارياً عند ١٨٠°م معطية إيثين (C₂H₄) وحمض كبريتيك.</p>',
    suggestedModelAnswerEn: '<p>Ethyl hydrogen sulfate forms at 80°C, then decomposes at 180°C to yield ethene and H2SO4.</p>',
    scene: makeChemScene('rxn_ethanol_dehydration', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'C2H5OH', x: 135, y: 155, color: '#0284c7' },
        { id: 'p1', label: 'CH2=CH2', x: 375, y: 155, color: '#059669' },
        { id: 'plus', label: '+', x: 445, y: 155 },
        { id: 'p2', label: 'H2O', x: 495, y: 155, color: '#0284c7' },
      ],
      arrows: [
        { id: 'ar1', x1: 205, y1: 155, x2: 300, y2: 155, kind: 'forward', aboveText: 'H2SO4 مركز', belowText: '180°C' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'تحضير الإيثين بنزع الماء من الإيثانول', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_methane_chlorination',
    domain: 'reactions_stoichiometry',
    titleAr: 'هلجنة الميثان في ضوء الشمس غير المباشر',
    titleEn: 'Free Radical Chlorination of Methane',
    subtitleAr: 'استبدال هيدروجين الميثان بالكلور في وجود UV',
    subtitleEn: 'Photochemical substitution initiated by ultraviolet light',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما نوع التفاعل الموضح؟ واكتب ناتج استبدال جميع ذرات الهيدروجين في الميثان بالكلور.</p>',
    suggestedStemEn: '<p>Identify the reaction mechanism and the fully chlorinated product of methane.</p>',
    suggestedModelAnswerAr: '<p>تفاعل استبدال (إحلال)؛ الاستبدال التام يعطي رابع كلوريد الكربون (CCl₄).</p>',
    suggestedModelAnswerEn: '<p>Free-radical substitution; exhaustive chlorination yields carbon tetrachloride (CCl4).</p>',
    scene: makeChemScene('rxn_methane_chlorination', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'CH4', x: 105, y: 155 },
        { id: 'pl1', label: '+', x: 150, y: 155 },
        { id: 'r2', label: 'Cl2', x: 195, y: 155, color: '#059669' },
        { id: 'p1', label: 'CH3Cl', x: 375, y: 155, color: '#0284c7' },
        { id: 'pl2', label: '+', x: 432, y: 155 },
        { id: 'p2', label: 'HCl', x: 480, y: 155, color: '#dc2626' },
      ],
      arrows: [
        { id: 'ar1', x1: 235, y1: 155, x2: 325, y2: 155, kind: 'forward', aboveText: 'UV / hv', belowText: 'استبدال' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'هلجنة الألكانات بالأشعة فوق البنفسجية', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_alkaline_hydrolysis_saponification',
    domain: 'reactions_stoichiometry',
    titleAr: 'التحلل المائي القلوي للإستر (التصبن)',
    titleEn: 'Alkaline Ester Hydrolysis (Saponification)',
    subtitleAr: 'تفكك الإستر مع هيدروكسيد الصوديوم لتكوين ملح الحمض والكحول',
    subtitleEn: 'Irreversible base hydrolysis yielding carboxylate salt and alcohol',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>لماذا يُعد التحلل المائي القلوي للإستر تفاعلاً تاماً عكس تفاعل الأسترة؟</p>',
    suggestedStemEn: '<p>Why is alkaline hydrolysis (saponification) irreversible compared to acidic hydrolysis?</p>',
    suggestedModelAnswerAr: '<p>لتكون ملح الصوديوم للحمض العضوي (أيون الكربوكسيلات) الذي لا يتحد ثانية مع الكحول.</p>',
    suggestedModelAnswerEn: '<p>Because the carboxylate salt formed cannot undergo reverse condensation with the alcohol.</p>',
    scene: makeChemScene('rxn_alkaline_hydrolysis_saponification', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'CH3COOC2H5', x: 95, y: 155, color: '#0284c7' },
        { id: 'pl1', label: '+', x: 162, y: 155 },
        { id: 'r2', label: 'NaOH', x: 205, y: 155, color: '#dc2626' },
        { id: 'p1', label: 'CH3COONa', x: 385, y: 155, color: '#059669' },
        { id: 'pl2', label: '+', x: 452, y: 155 },
        { id: 'p2', label: 'C2H5OH', x: 505, y: 155, color: '#0284c7' },
      ],
      arrows: [
        { id: 'ar1', x1: 245, y1: 155, x2: 322, y2: 155, kind: 'forward', aboveText: 'Δ', belowText: 'تصبن' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'التحلل القلوي للإستر (التصبن)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_acid_base_neutralization',
    domain: 'reactions_stoichiometry',
    titleAr: 'تفاعل التعادل (حمض قوي + قاعدة قوية)',
    titleEn: 'Strong Acid-Base Neutralization',
    subtitleAr: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)',
    subtitleEn: 'Balanced ionic neutralization stoichiometry',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>احسب حجم محلول هيدروكسيد الصوديوم 0.1 M اللازم لمعادلة 25 mL من حمض الهيدروكلوريك 0.2 M.</p>',
    suggestedStemEn: '<p>Calculate the volume of 0.1 M NaOH required to neutralize 25 mL of 0.2 M HCl.</p>',
    suggestedModelAnswerAr: '<p>M₁V₁/n₁ = M₂V₂/n₂ ⇒ (0.2×25)/1 = (0.1×V₂)/1 ⇒ V₂ = 50 mL.</p>',
    suggestedModelAnswerEn: '<p>0.2 × 25 = 0.1 × V2 ⇒ V2 = 50 mL.</p>',
    scene: makeChemScene('rxn_acid_base_neutralization', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'HCl(aq)', x: 105, y: 155, color: '#dc2626' },
        { id: 'pl1', label: '+', x: 162, y: 155 },
        { id: 'r2', label: 'NaOH(aq)', x: 222, y: 155, color: '#0284c7' },
        { id: 'p1', label: 'NaCl(aq)', x: 390, y: 155, color: '#059669' },
        { id: 'pl2', label: '+', x: 452, y: 155 },
        { id: 'p2', label: 'H2O(l)', x: 500, y: 155, color: '#0284c7' },
      ],
      arrows: [
        { id: 'ar1', x1: 278, y1: 155, x2: 336, y2: 155, kind: 'forward', aboveText: 'تعادل' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'معادلة التعادل الأيونية: H^+ + OH^- → H2O', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_propane_combustion',
    domain: 'reactions_stoichiometry',
    titleAr: 'الاحتراق التام للبروبان (معادلة موزونة)',
    titleEn: 'Complete Combustion of Propane',
    subtitleAr: 'C₃H₈ + 5O₂ → 3CO₂ + 4H₂O',
    subtitleEn: 'Balanced hydrocarbon combustion stoichiometry',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب حجم غاز الأكسجين (STP) اللازم للاحتراق التام لـ 11.2 L من غاز البروبان وفق المعادلة الموضحة.</p>',
    suggestedStemEn: '<p>Calculate the STP volume of O2 needed for complete combustion of 11.2 L of propane.</p>',
    suggestedModelAnswerAr: '<p>نسبة المولات 1 : 5 ⇐ حجم الأكسجين = 5 × 11.2 = 56 L.</p>',
    suggestedModelAnswerEn: '<p>Mole ratio 1 : 5 ⇒ Volume of O2 = 5 × 11.2 = 56 L.</p>',
    scene: makeChemScene('rxn_propane_combustion', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'C3H8', x: 92, y: 155 },
        { id: 'pl1', label: '+', x: 140, y: 155 },
        { id: 'r2', label: '5O2', x: 185, y: 155, color: '#dc2626' },
        { id: 'p1', label: '3CO2', x: 365, y: 155, color: '#475569' },
        { id: 'pl2', label: '+', x: 422, y: 155 },
        { id: 'p2', label: '4H2O', x: 472, y: 155, color: '#0284c7' },
      ],
      arrows: [
        { id: 'ar1', x1: 225, y1: 155, x2: 315, y2: 155, kind: 'forward', aboveText: 'Δ / اشتعال' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'الاحتراق التام للألكانات يولّد CO2 + H2O + طاقة', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_benzene_friedel_crafts',
    domain: 'reactions_stoichiometry',
    titleAr: 'ألكلة البنزين (تفاعل فريدل-كرافتس)',
    titleEn: 'Friedel-Crafts Alkylation of Benzene',
    subtitleAr: 'إدخال مجموعة ميثيل على حلقة البنزين في وجود AlCl₃ اللامائي',
    subtitleEn: 'Electrophilic aromatic alkylation with anhydrous AlCl3',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما دور كلوريد الألومنيوم اللامائي (AlCl₃) في تفاعل فريدل-كرافتس الموضح بالشكل؟</p>',
    suggestedStemEn: '<p>Explain the function of anhydrous AlCl3 in the Friedel-Crafts alkylation shown.</p>',
    suggestedModelAnswerAr: '<p>يعمل كحمض لويس لتوليد الإلكتروفيل الموجب (CH₃⁺) الذي يهاجم حلقة البنزين.</p>',
    suggestedModelAnswerEn: '<p>Acts as a Lewis acid catalyst to generate the methyl carbocation electrophile CH3+.</p>',
    scene: makeChemScene('rxn_benzene_friedel_crafts', 'reactions_stoichiometry', {
      atoms: [
        ...buildRingPolygon(100, 160, 6, 44, true, 'fc1').atoms,
        { id: 'pl1', label: '+', x: 162, y: 160 },
        { id: 'mecl', label: 'CH3Cl', x: 210, y: 160, color: '#0284c7' },
        ...buildRingPolygon(410, 175, 6, 44, true, 'fc2').atoms,
        { id: 'me_p', label: 'CH3', x: 410, y: 98, color: '#059669' },
        { id: 'pl2', label: '+', x: 468, y: 160 },
        { id: 'hcl', label: 'HCl', x: 510, y: 160, color: '#dc2626' },
      ],
      bonds: [
        ...buildRingPolygon(100, 160, 6, 44, true, 'fc1').bonds,
        ...buildRingPolygon(410, 175, 6, 44, true, 'fc2').bonds,
        { id: 'bmep', fromId: 'fc2_a0', toId: 'me_p', order: 'single' },
      ],
      arrows: [
        { id: 'ar1', x1: 252, y1: 160, x2: 345, y2: 160, kind: 'forward', aboveText: 'AlCl3', belowText: 'لامائي' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 264, text: 'ألكلة فريدل-كرافتس لتحضير الطولوين', fontSize: 12, fontWeight: 'bold' }],
    }),
  },

  // 3B. ELECTROCHEMISTRY & LAB APPARATUS (EXPANSION)
  {
    key: 'lab_electrolysis_cuso4',
    domain: 'electrochemistry_labs',
    titleAr: 'خلية التحليل الكهربائي لمحلول CuSO₄',
    titleEn: 'Electrolysis Cell (CuSO4 Solution)',
    subtitleAr: 'مصدر تيار مستمر وأقطاب موجبة وسالبة مع تصاعد الغاز',
    subtitleEn: 'DC electrolytic tank showing anode (+), cathode (-), and gas evolution',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ادرس خلية التحليل الكهربائي الموضحة (أقطاب بلاتين ومحلول CuSO₄)، ثم اكتب التفاعلات عند الأنود والكاثود.</p>',
    suggestedStemEn: '<p>Examine the electrolytic cell (inert electrodes, CuSO4(aq)) and write the half-reactions at cathode and anode.</p>',
    suggestedModelAnswerAr: '<p>عند الكاثود (-): يترسب النحاس Cu²⁺ + 2e⁻ → Cu؛ وعند الأنود (+): يتصاعد الأكسجين من أكسدة الماء.</p>',
    suggestedModelAnswerEn: '<p>Cathode (-): Cu2+ + 2e- → Cu (deposition); Anode (+): 2H2O → O2 + 4H+ + 4e-.</p>',
    scene: makeChemScene('lab_electrolysis_cuso4', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'el1',
          kind: 'electrolysis_cell',
          x: 280,
          y: 165,
          scale: 1.05,
          label: 'التحليل الكهربائي لمحلول CuSO4',
          subLabel: 'DC 6V',
          liquidColor: '#38bdf8',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 288, text: 'خلية تحليل كهربائي — تحويل الطاقة الكهربية لكيميائية', fontSize: 11, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'lab_electrolysis_brine',
    domain: 'electrochemistry_labs',
    titleAr: 'تحليل محلول كلوريد الصوديوم المركز (Brine)',
    titleEn: 'Electrolysis of Concentrated NaCl (Brine)',
    subtitleAr: 'تحضير غاز الكلور والهيدروجين وهيدروكسيد الصوديوم كهربياً',
    subtitleEn: 'Industrial chlor-alkali electrolytic cell producing Cl2, H2, and NaOH',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما الغاز المتصاعد عند كل من الأنود والكاثود عند التحليل الكهربائي لمحلول مركز من كلوريد الصوديوم؟</p>',
    suggestedStemEn: '<p>Identify the gases evolved at the anode and cathode during electrolysis of brine.</p>',
    suggestedModelAnswerAr: '<p>يتصاعد غاز الكلور Cl₂ عند الأنود (+) ويتصاعد غاز الهيدروجين H₂ عند الكاثود (-) ويصبح الوسط قلوياً (NaOH).</p>',
    suggestedModelAnswerEn: '<p>Cl2 evolves at the anode (+) and H2 evolves at the cathode (-), leaving alkaline NaOH(aq).</p>',
    scene: makeChemScene('lab_electrolysis_brine', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'el2',
          kind: 'electrolysis_cell',
          x: 280,
          y: 165,
          scale: 1.05,
          label: 'NaCl(aq) مركز — Cl2 عند (+) و H2 عند (-)',
          subLabel: 'DC 9V',
          liquidColor: '#a7f3d0',
        },
      ],
    }),
  },
  {
    key: 'lab_simple_distillation',
    domain: 'electrochemistry_labs',
    titleAr: 'جهاز التقطير البسيط (فصل السوائل)',
    titleEn: 'Simple Distillation Apparatus',
    subtitleAr: 'دورق تسخين + ترمومتر + مكثف ليبيج + دورق استقبال',
    subtitleEn: 'Heated boiling flask connected to water-cooled condenser and receiver',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>ما الفكرة العلمية التي يعتمد عليها جهاز التقطير الموضح؟ واذكر وظيفة المكثف الزجاجي.</p>',
    suggestedStemEn: '<p>State the physical principle behind distillation and the role of the Liebig condenser.</p>',
    suggestedModelAnswerAr: '<p>يعتمد على اختلاف درجات غليان مكونات الخليط؛ يقوم المكثف بتبريد البخار وتحويله لسائل نقي.</p>',
    suggestedModelAnswerEn: '<p>Relies on boiling point differences; the condenser cools vapors back into pure liquid distillate.</p>',
    scene: makeChemScene('lab_simple_distillation', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'dist1',
          kind: 'distillation_unit',
          x: 280,
          y: 160,
          scale: 1.02,
          label: 'جهاز التقطير وفصل المخاليط السائلة',
          liquidColor: '#bae6fd',
        },
      ],
    }),
  },
  {
    key: 'lab_gas_evolution_tube',
    domain: 'electrochemistry_labs',
    titleAr: 'أنبوبة اختبار بتوصيل غازي (تحضير الغازات)',
    titleEn: 'Test Tube Gas Generation Setup',
    subtitleAr: 'أنبوبة تفاعل بسدادة وأنبوبة توصيل لجمع الغازات المتصاعدة',
    subtitleEn: 'Stoppered reaction test tube with delivery arm and gas bubbles',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>صف تجربة للكشف عن غاز ثاني أكسيد الكربون الناتج عن تفاعل كربونات الكالسيوم مع حمض الهيدروكلوريك في الجهاز الموضح.</p>',
    suggestedStemEn: '<p>Describe how to test for CO2 gas generated in the shown test-tube delivery setup.</p>',
    suggestedModelAnswerAr: '<p>يُمرر الغاز في ماء الجير الرائق Ca(OH)₂ لفترة قصيرة فيتعكر لتكون كربونات الكالسيوم غير الذائبة.</p>',
    suggestedModelAnswerEn: '<p>Bubble the gas through clear limewater Ca(OH)2; it turns milky due to insoluble CaCO3 formation.</p>',
    scene: makeChemScene('lab_gas_evolution_tube', 'electrochemistry_labs', {
      apparatus: [
        { id: 'tt1', kind: 'test_tube_rack', x: 205, y: 175, scale: 1.0, label: 'CaCO3 + HCl', liquidColor: '#fed7aa' },
        { id: 'bk1', kind: 'beaker', x: 390, y: 190, scale: 0.95, label: 'ماء جير رائق', liquidColor: '#e2e8f0' },
      ],
    }),
  },
  {
    key: 'lab_ph_meter_measurement',
    domain: 'electrochemistry_labs',
    titleAr: 'قياس الأس الهيدروجيني الرقمي (pH Meter)',
    titleEn: 'Digital pH Meter & Electrode Probe',
    subtitleAr: 'قطب زجاجي مغمور في المحلول موصل بجهاز قياس pH',
    subtitleEn: 'Calibrated glass pH electrode reading solution acidity/alkalinity',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا سجل جهاز الـ pH الموضح القراءة 2.0 لمحلول حمض HCl، فكم يصبح تركيز أيونات H3O^+ في المحلول؟</p>',
    suggestedStemEn: '<p>If the shown pH meter reads 2.0 for HCl(aq), calculate [H3O+] in mol/L.</p>',
    suggestedModelAnswerAr: '<p>[H₃O⁺] = 10⁻ᵖᴴ = 10⁻² = 0.01 mol/L.</p>',
    suggestedModelAnswerEn: '<p>[H3O+] = 10^-pH = 10^-2 = 0.01 M.</p>',
    scene: makeChemScene('lab_ph_meter_measurement', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'ph1',
          kind: 'ph_meter_setup',
          x: 280,
          y: 165,
          scale: 1.05,
          label: 'قياس درجة الحموضة الرقمي',
          subLabel: 'pH = 2.00',
          liquidColor: '#fecdd3',
        },
      ],
    }),
  },

  // 4B. ATOMIC STRUCTURE & BONDING (EXPANSION)
  {
    key: 'atom_h2o_bent_104',
    domain: 'atomic_bonding',
    titleAr: 'الشكل الفراغي لجزيء الماء (زاوي ١٠٤.٥°)',
    titleEn: 'Water Molecule Bent Geometry (104.5°)',
    subtitleAr: 'ذرة أكسجين مركزية مع زوجين حرين ورابطتين قطبيتين',
    subtitleEn: 'sp3 oxygen with two lone pairs compressing H-O-H to 104.5°',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>فسّر سبب صغر زاوية الرابطة في جزيء الماء (١٠٤.٥°) مقارنة بزاوية جزيء الميثان (١٠٩.٥°).</p>',
    suggestedStemEn: '<p>Explain why the H-O-H bond angle in water (104.5°) is smaller than in methane (109.5°).</p>',
    suggestedModelAnswerAr: '<p>لأن تنافر أزواج الإلكترونات الحرة على ذرة الأكسجين أكبر من تنافر أزواج الارتباط، مما يضغط الزاوية.</p>',
    suggestedModelAnswerEn: '<p>Greater lone-pair–lone-pair and lone-pair–bond-pair repulsion compresses the H-O-H angle.</p>',
    scene: makeChemScene('atom_h2o_bent_104', 'atomic_bonding', {
      atoms: [
        { id: 'o', label: 'O', x: 280, y: 120, color: '#dc2626' },
        { id: 'h1', label: 'H', x: 195, y: 215, color: '#0284c7' },
        { id: 'h2', label: 'H', x: 365, y: 215, color: '#0284c7' },
      ],
      bonds: [
        { id: 'b1', fromId: 'o', toId: 'h1', order: 'single' },
        { id: 'b2', fromId: 'o', toId: 'h2', order: 'single' },
      ],
      annotations: [
        { id: 'a1', x: 280, y: 82, text: ': : (زوجان حران)', fontSize: 11, fontWeight: 'bold', color: '#7c3aed' },
        { id: 'a2', x: 280, y: 175, text: '104.5°', fontSize: 12, fontWeight: 'bold', color: '#059669' },
        { id: 'a3', x: 280, y: 266, text: 'H2O — جزيء قطبي زاوي', fontSize: 12, fontWeight: 'bold' },
      ],
    }),
  },
  {
    key: 'atom_nh3_pyramidal_107',
    domain: 'atomic_bonding',
    titleAr: 'جزيء الأمونيا (هرمي ثلاثي القاعدة ١٠٧°)',
    titleEn: 'Ammonia Trigonal Pyramidal (107°)',
    subtitleAr: 'ذرة نيتروجين مع زوج حر وثلاث روابط N–H',
    subtitleEn: 'Trigonal pyramidal NH3 with one lone pair',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدّد الاختصار المعبر عن ترتيب أزواج الإلكترونات في جزيء النشادر NH₃ وتكوينه الفراغي.</p>',
    suggestedStemEn: '<p>Give the VSEPR notation and molecular shape of the shown ammonia molecule.</p>',
    suggestedModelAnswerAr: '<p>الاختصار AX₃E — ترتيب أزواج الإلكترونات رباعي الأوجه والشكل الفراغي هرم ثلاثي القاعدة بزاوية ١٠٧°.</p>',
    suggestedModelAnswerEn: '<p>AX3E — tetrahedral electron arrangement, trigonal pyramidal molecular shape (107°).</p>',
    scene: makeChemScene('atom_nh3_pyramidal_107', 'atomic_bonding', {
      atoms: [
        { id: 'n', label: 'N', x: 280, y: 125, color: '#0284c7' },
        { id: 'h1', label: 'H', x: 185, y: 215 },
        { id: 'h2', label: 'H', x: 280, y: 235 },
        { id: 'h3', label: 'H', x: 375, y: 215 },
      ],
      bonds: [
        { id: 'b1', fromId: 'n', toId: 'h1', order: 'single' },
        { id: 'b2', fromId: 'n', toId: 'h2', order: 'wedge' },
        { id: 'b3', fromId: 'n', toId: 'h3', order: 'dashed' },
      ],
      annotations: [
        { id: 'a1', x: 280, y: 86, text: ': (زوج حر)', fontSize: 11, fontWeight: 'bold', color: '#7c3aed' },
        { id: 'a2', x: 280, y: 278, text: 'NH3 — هرم ثلاثي القاعدة (107°)', fontSize: 12, fontWeight: 'bold' },
      ],
    }),
  },
  {
    key: 'atom_co2_linear_180',
    domain: 'atomic_bonding',
    titleAr: 'ثاني أكسيد الكربون (خطي ١٨٠° غير قطبي)',
    titleEn: 'Carbon Dioxide Linear Geometry (180°)',
    subtitleAr: 'جزيء خطي O=C=O تهجينه sp غير قطبي',
    subtitleEn: 'Linear sp CO2 where opposing C=O dipoles cancel',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>رغم قطبية الرابطة C=O إلا أن جزيء CO₂ الموضح غير قطبي؛ علل ذلك.</p>',
    suggestedStemEn: '<p>Although C=O bonds are polar, explain why CO2 is nonpolar overall.</p>',
    suggestedModelAnswerAr: '<p>لأن الشكل الفراغي خطي بزاوية ١٨٠° فتتساوى محصلة عزمي القطبين وتتعاكسان فيلاشى كل منهما الآخر.</p>',
    suggestedModelAnswerEn: '<p>Linear 180° geometry causes the two equal and opposite C=O bond dipoles to cancel out.</p>',
    scene: makeChemScene('atom_co2_linear_180', 'atomic_bonding', {
      atoms: [
        { id: 'o1', label: 'O', x: 155, y: 160, color: '#dc2626' },
        { id: 'c', label: 'C', x: 280, y: 160 },
        { id: 'o2', label: 'O', x: 405, y: 160, color: '#dc2626' },
      ],
      bonds: [
        { id: 'b1', fromId: 'o1', toId: 'c', order: 'double' },
        { id: 'b2', fromId: 'c', toId: 'o2', order: 'double' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'O=C=O — خطي 180° (sp)', fontSize: 13, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'atom_bohr_chlorine_17',
    domain: 'atomic_bonding',
    titleAr: 'التوزيع الإلكتروني لذرة الكلور (₁₇Cl)',
    titleEn: 'Bohr Model — Chlorine (17Cl)',
    subtitleAr: 'ثلاثة مستويات طاقة (2, 8, 7) تميل لاكتساب إلكترون',
    subtitleEn: 'Halogen shell arrangement (2, 8, 7)',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>حدد موقع العنصر الموضح في الجدول الدوري الحديث واذكر اسم المجموعة التي ينتمي إليها.</p>',
    suggestedStemEn: '<p>Determine the period, group, and chemical family of the shown atom (Z=17).</p>',
    suggestedModelAnswerAr: '<p>الدورة الثالثة، المجموعة 17 (7A) — الهالوجينات؛ يميل لاكتساب إلكترون مكوناً Cl⁻.</p>',
    suggestedModelAnswerEn: '<p>Period 3, Group 17 (VIIA) — Halogens; gains 1 electron to form Cl-.</p>',
    scene: makeChemScene('atom_bohr_chlorine_17', 'atomic_bonding', {
      apparatus: [{ id: 'bohr_cl', kind: 'bohr_atom', x: 280, y: 155, scale: 1.02, atomicNumber: 17, label: 'الكلور 17Cl (2, 8, 7)' }],
    }),
  },
  {
    key: 'atom_bohr_calcium_20',
    domain: 'atomic_bonding',
    titleAr: 'التوزيع الإلكتروني لذرة الكالسيوم (₂₀Ca)',
    titleEn: 'Bohr Model — Calcium (20Ca)',
    subtitleAr: 'أربعة مستويات طاقة (2, 8, 8, 2) فلز قلوي أرضي',
    subtitleEn: 'Alkaline earth metal 4-shell structure (2, 8, 8, 2)',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب التوزيع الإلكتروني تبعاً لمبدأ البناء التصاعدي للعنصر الموضح وحدد شحنة أيونه المستقر.</p>',
    suggestedStemEn: '<p>Write the s-p-d electron configuration for Z=20 and give its stable ion charge.</p>',
    suggestedModelAnswerAr: '<p>1s² 2s² 2p⁶ 3s² 3p⁶ 4s² — يفقد إلكترونَي 4s² ليكون أيون Ca²⁺.</p>',
    suggestedModelAnswerEn: '<p>1s2 2s2 2p6 3s2 3p6 4s2 — loses two 4s electrons to form Ca2+.</p>',
    scene: makeChemScene('atom_bohr_calcium_20', 'atomic_bonding', {
      apparatus: [{ id: 'bohr_ca', kind: 'bohr_atom', x: 280, y: 155, scale: 0.92, atomicNumber: 20, label: 'الكالسيوم 20Ca (2, 8, 8, 2)' }],
    }),
  },
  {
    key: 'atom_ionic_nacl_pair',
    domain: 'atomic_bonding',
    titleAr: 'الرابطة الأيونية في كلوريد الصوديوم (Na⁺Cl⁻)',
    titleEn: 'Ionic Bonding Pair (Na+ Cl-)',
    subtitleAr: 'تجاذب إلكتروستاتيكي بين كاتيون الصوديوم وأنيون الكلوريد',
    subtitleEn: 'Electrostatic attraction between Na+ cation and Cl- anion',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>فسّر سبب ارتفاع درجة انصهار المركب الأيوني الموضح وتوصيله للكهرباء في الحالة المصهورة فقط.</p>',
    suggestedStemEn: '<p>Explain why NaCl has a high melting point and conducts electricity only when molten or aqueous.</p>',
    suggestedModelAnswerAr: '<p>لقوة التجاذب الإلكتروستاتيكي في الشبكة البلورية؛ وفي المصهور تتحرر الأيونات فتنقل التيار الكهربي.</p>',
    suggestedModelAnswerEn: '<p>Strong crystal lattice electrostatic forces; ions become mobile only when molten or dissolved.</p>',
    scene: makeChemScene('atom_ionic_nacl_pair', 'atomic_bonding', {
      atoms: [
        { id: 'na', label: 'Na^+', x: 185, y: 160, color: '#0284c7' },
        { id: 'cl', label: 'Cl^-', x: 375, y: 160, color: '#059669' },
      ],
      bonds: [
        { id: 'bi', fromId: 'na', toId: 'cl', order: 'ionic', label: 'تجاذب أيوني' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 235, text: 'رابطة أيونية (فرق السالبية > 1.7)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },

  // 5B. THERMODYNAMICS, KINETICS & NUCLEAR (EXPANSION)
  {
    key: 'thermo_endothermic_profile',
    domain: 'thermodynamics_kinetics',
    titleAr: 'مخطط تفاعل ماص للحرارة (ΔH > 0)',
    titleEn: 'Endothermic Energy Diagram (ΔH > 0)',
    subtitleAr: 'المحتوى الحراري للنواتج أكبر من المتفاعلات',
    subtitleEn: 'Products sit higher in enthalpy than reactants with positive ΔH',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ادرس المخطط الحراري الموضح، وحدد إشارة ΔH وطاقة التنشيط للتفاعل الطردي والعكسي.</p>',
    suggestedStemEn: '<p>From the diagram, determine the sign of ΔH and compare forward vs reverse activation energies.</p>',
    suggestedModelAnswerAr: '<p>ΔH موجبة (ماص للحرارة) لأن H(نواتج) > H(متفاعلات)، وطاقة التنشيط الطردي أكبر من العكسي.</p>',
    suggestedModelAnswerEn: '<p>ΔH > 0 (endothermic) as products have higher enthalpy; forward Ea exceeds reverse Ea.</p>',
    scene: makeChemScene('thermo_endothermic_profile', 'thermodynamics_kinetics', {
      atoms: [
        { id: 'r', label: 'المتفاعلات', x: 125, y: 225, color: '#0284c7' },
        { id: 'ts', label: 'الحالة الانتقالية', x: 270, y: 68, color: '#dc2626' },
        { id: 'p', label: 'النواتج', x: 430, y: 145, color: '#059669' },
      ],
      bonds: [
        { id: 'b1', fromId: 'r', toId: 'ts', order: 'single', color: '#dc2626', label: 'Ea (طردي)' },
        { id: 'b2', fromId: 'ts', toId: 'p', order: 'single', color: '#059669', label: 'ΔH > 0' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 278, text: 'تفاعل ماص للحرارة (ΔH = +ve)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'thermo_equilibrium_rates',
    domain: 'thermodynamics_kinetics',
    titleAr: 'وصول التفاعل للاتزان الكيميائي (r₁ = r₂)',
    titleEn: 'Dynamic Chemical Equilibrium (Rates)',
    subtitleAr: 'تساوي معدل التفاعل الطردي مع العكسي وثبات التركيزات',
    subtitleEn: 'Forward and reverse rates converge cleanly at equilibrium t_eq',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما المقصود بحالة الاتزان الكيميائي الموضحة عند الزمن t_eq، وما شرط ثباتها؟</p>',
    suggestedStemEn: '<p>Define the dynamic equilibrium reached at t_eq and state the conditions required to maintain it.</p>',
    suggestedModelAnswerAr: '<p>نظام ديناميكي يتساوى فيه معدل التفاعل الطردي مع العكسي وتثبت فيه التركيزات طالما الظروف ثابتة في نظام مغلق.</p>',
    suggestedModelAnswerEn: '<p>A closed system where forward and reverse reaction rates are equal and macroscopic concentrations stay constant.</p>',
    scene: makeChemScene('thermo_equilibrium_rates', 'thermodynamics_kinetics', {
      atoms: [
        { id: 'r1s', label: 'r1 (طردي)', x: 115, y: 78, color: '#0284c7' },
        { id: 'r2s', label: 'r2 (عكسي)', x: 115, y: 235, color: '#dc2626' },
        { id: 'eq', label: 'r1 = r2', x: 325, y: 155, color: '#059669' },
        { id: 'end', label: 'اتزان ديناميكي', x: 470, y: 155, color: '#059669' },
      ],
      bonds: [
        { id: 'b1', fromId: 'r1s', toId: 'eq', order: 'single', color: '#0284c7' },
        { id: 'b2', fromId: 'r2s', toId: 'eq', order: 'single', color: '#dc2626' },
        { id: 'b3', fromId: 'eq', toId: 'end', order: 'single', color: '#059669' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 278, text: 'عند الاتزان: تتساوى السرعتان ولا تتوقف التفاعلات', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'thermo_nuclear_fission_u235',
    domain: 'thermodynamics_kinetics',
    titleAr: 'الانشطار النووي لليورانيوم-٢٣٥',
    titleEn: 'Nuclear Fission of Uranium-235',
    subtitleAr: 'قذف نواة ²³⁵U بنيوترون بطيء لإطلاق طاقة هائلة و ٣ نيوترونات',
    subtitleEn: 'Thermal neutron fission chain reaction equation',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>وازن المعادلة النووية الموضحة للانشطار النووي بتحديد عدد النيوترونات الناتجة.</p>',
    suggestedStemEn: '<p>Verify conservation of mass number and atomic number in the shown nuclear fission equation.</p>',
    suggestedModelAnswerAr: '<p>ينتج ٣ نيوترونات (3 ^{1}_{0}n)؛ مجموع العدد الكتلي = 236 ومجموع العدد الذري = 92 في الطرفين.</p>',
    suggestedModelAnswerEn: '<p>Produces 3 neutrons (3 ^{1}_{0}n); mass numbers sum to 236 and atomic numbers sum to 92 on both sides.</p>',
    scene: makeChemScene('thermo_nuclear_fission_u235', 'thermodynamics_kinetics', {
      atoms: [
        { id: 'n', label: '^{1}_{0}n', x: 80, y: 155, color: '#475569' },
        { id: 'pl1', label: '+', x: 118, y: 155 },
        { id: 'u', label: '^{235}_{92}U', x: 170, y: 155, color: '#7c3aed' },
        { id: 'ba', label: '^{141}_{56}Ba', x: 345, y: 155, color: '#0284c7' },
        { id: 'pl2', label: '+', x: 400, y: 155 },
        { id: 'kr', label: '^{92}_{36}Kr', x: 450, y: 155, color: '#059669' },
        { id: 'n3', label: '+ 3^{1}_{0}n', x: 515, y: 155, color: '#dc2626' },
      ],
      arrows: [
        { id: 'ar1', x1: 215, y1: 155, x2: 295, y2: 155, kind: 'forward', aboveText: 'انشطار نووي', belowText: '+ طاقة' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 238, text: 'حفظ العدد الذري (92) والكتلي (236)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'thermo_haber_energy_catalyst',
    domain: 'thermodynamics_kinetics',
    titleAr: 'أثر الحفاز الحديدي على طاقة التنشيط',
    titleEn: 'Catalyzed vs Uncatalyzed Activation Energy',
    subtitleAr: 'مسار بديل بطاقة تنشيط منخفضة دون تغيير ΔH',
    subtitleEn: 'Catalyst lowers activation barrier via alternative pathway',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب طاقة التنشيط في وجود الحفاز إذا كانت طاقة التنشيط بدون حفاز 240 kJ ووفر الحفاز 90 kJ.</p>',
    suggestedStemEn: '<p>If uncatalyzed Ea = 240 kJ and the catalyst lowers it by 90 kJ, find catalyzed Ea.</p>',
    suggestedModelAnswerAr: '<p>طاقة التنشيط المحفزة = 240 − 90 = 150 kJ/mol، وتبقى ΔH ثابتة.</p>',
    suggestedModelAnswerEn: '<p>Catalyzed Ea = 240 − 90 = 150 kJ/mol; ΔH remains unchanged.</p>',
    scene: makeChemScene('thermo_haber_energy_catalyst', 'thermodynamics_kinetics', {
      apparatus: [
        {
          id: 'ent_cat',
          kind: 'enthalpy_curve',
          x: 280,
          y: 165,
          scale: 1.05,
          label: 'تخفيض طاقة التنشيط بالعامل الحفاز (Fe)',
          subLabel: 'ΔH ثابتة',
        },
      ],
    }),
  },
  {
    key: 'org_glucose_ring_haworth',
    domain: 'organic_structures',
    titleAr: 'حلقة الجلوكوز السداسية (α-D-Glucose)',
    titleEn: 'α-D-Glucose Pyranose Ring',
    subtitleAr: 'سكر أحادي سداسي الحلقة (C₆H₁₂O₆) بمجموعات الهيدروكسيل الوظيفية',
    subtitleEn: 'Hexose monosaccharide six-membered ring with hydroxyl groups',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب عدد مجموعات الهيدروكسيل (−OH) المرتبطة بحلقة الجلوكوز السداسية وصنّف نوع السكر.</p>',
    suggestedStemEn: '<p>Count the hydroxyl (−OH) groups on the α-D-glucose ring and classify this carbohydrate.</p>',
    suggestedModelAnswerAr: '<p>يحتوي على ٥ مجموعات هيدروكسيل (−OH)، وهو سكر أحادي سداسي الكربون (ألدوهكسوز).</p>',
    suggestedModelAnswerEn: '<p>Contains 5 hydroxyl (−OH) groups; it is a hexose monosaccharide (aldohexose).</p>',
    scene: makeChemScene('org_glucose_ring_haworth', 'organic_structures', {
      atoms: [
        { id: 'o1', label: 'O', x: 315, y: 112, color: '#dc2626' },
        { id: 'c1', label: 'C1', x: 365, y: 155 },
        { id: 'c2', label: 'C2', x: 332, y: 214 },
        { id: 'c3', label: 'C3', x: 248, y: 214 },
        { id: 'c4', label: 'C4', x: 215, y: 155 },
        { id: 'c5', label: 'C5', x: 252, y: 112 },
        { id: 'ch2', label: 'CH2OH', x: 205, y: 66, color: '#059669' },
        { id: 'oh1', label: 'OH', x: 416, y: 162, color: '#dc2626' },
        { id: 'oh2', label: 'OH', x: 362, y: 264, color: '#dc2626' },
        { id: 'oh3', label: 'OH', x: 222, y: 264, color: '#dc2626' },
        { id: 'oh4', label: 'OH', x: 160, y: 162, color: '#dc2626' },
      ],
      bonds: [
        { id: 'b1', fromId: 'o1', toId: 'c1', order: 'single' },
        { id: 'b2', fromId: 'c1', toId: 'c2', order: 'single' },
        { id: 'b3', fromId: 'c2', toId: 'c3', order: 'single' },
        { id: 'b4', fromId: 'c3', toId: 'c4', order: 'single' },
        { id: 'b5', fromId: 'c4', toId: 'c5', order: 'single' },
        { id: 'b6', fromId: 'c5', toId: 'o1', order: 'single' },
        { id: 'b7', fromId: 'c5', toId: 'ch2', order: 'wedge' },
        { id: 'b8', fromId: 'c1', toId: 'oh1', order: 'dashed' },
        { id: 'b9', fromId: 'c2', toId: 'oh2', order: 'single' },
        { id: 'b10', fromId: 'c3', toId: 'oh3', order: 'wedge' },
        { id: 'b11', fromId: 'c4', toId: 'oh4', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 290, y: 295, text: 'C6H12O6 — سكر أحادي حلقي', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_glycine_amino_acid',
    domain: 'organic_structures',
    titleAr: 'الحمض الأميني الجلايسين (Glycine)',
    titleEn: 'Glycine Amino Acid (H₂N–CH₂–COOH)',
    subtitleAr: 'أبسط حمض أميني يجمع بين مجموعة الأمين القاعدية والكربوكسيل الحمضية',
    subtitleEn: 'Simplest amino acid containing amine and carboxylic acid functional groups',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدّد المجموعتين الوظيفيتين في الجلايسين وفسّر سلوكه المتردد (الأمفوتيري) في المحاليل المائية.</p>',
    suggestedStemEn: '<p>Identify both functional groups in glycine and explain its amphoteric behavior in water.</p>',
    suggestedModelAnswerAr: '<p>مجموعة الأمين (−NH₂) قاعدية، ومجموعة الكربوكسيل (−COOH) حمضية، فيتفاعل مع الأحماض والقواعد مكوناً أيوناً مزدوج الشحنة (Zwitterion).</p>',
    suggestedModelAnswerEn: '<p>Contains basic amine (−NH₂) and acidic carboxyl (−COOH) groups, forming a zwitterion and reacting with both acids and bases.</p>',
    scene: makeChemScene('org_glycine_amino_acid', 'organic_structures', {
      atoms: [
        { id: 'nh2', label: 'H2N', x: 145, y: 170, color: '#0284c7' },
        { id: 'ch2', label: 'CH2', x: 255, y: 170 },
        { id: 'co', label: 'C', x: 355, y: 170 },
        { id: 'o_d', label: 'O', x: 355, y: 92, color: '#dc2626' },
        { id: 'oh', label: 'OH', x: 445, y: 205, color: '#dc2626' },
      ],
      bonds: [
        { id: 'b1', fromId: 'nh2', toId: 'ch2', order: 'single' },
        { id: 'b2', fromId: 'ch2', toId: 'co', order: 'single' },
        { id: 'b3', fromId: 'co', toId: 'o_d', order: 'double' },
        { id: 'b4', fromId: 'co', toId: 'oh', order: 'single' },
      ],
      annotations: [
        { id: 'a1', x: 145, y: 225, text: 'مجموعة أمين (قاعدية)', fontSize: 11, color: '#0284c7' },
        { id: 'a2', x: 405, y: 255, text: 'مجموعة كربوكسيل (حمضية)', fontSize: 11, color: '#dc2626' },
      ],
    }),
  },
  {
    key: 'org_urea_synthesis',
    domain: 'organic_structures',
    titleAr: 'مركب اليوريا (CO(NH₂)₂)',
    titleEn: 'Urea Molecule — Wöhler Synthesis',
    subtitleAr: 'أول مركب عضوي حُضّر معملياً من مركب غير عضوي على يد فوهلر',
    subtitleEn: 'First organic compound synthesized from an inorganic precursor',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب عدد روابط سيجما (σ) وباي (π) في جزيء اليوريا الموضح بالرسم.</p>',
    suggestedStemEn: '<p>Count the total sigma (σ) and pi (π) bonds in the urea molecule shown.</p>',
    suggestedModelAnswerAr: '<p>يحتوي على ٧ روابط سيجما (σ) ورابطة باي (π) واحدة في مجموعة الكربونيل C=O.</p>',
    suggestedModelAnswerEn: '<p>7 sigma (σ) bonds and 1 pi (π) bond (inside the C=O carbonyl group).</p>',
    scene: makeChemScene('org_urea_synthesis', 'organic_structures', {
      atoms: [
        { id: 'c', label: 'C', x: 280, y: 185 },
        { id: 'o', label: 'O', x: 280, y: 95, color: '#dc2626' },
        { id: 'n1', label: 'NH2', x: 175, y: 235, color: '#0284c7' },
        { id: 'n2', label: 'NH2', x: 385, y: 235, color: '#0284c7' },
      ],
      bonds: [
        { id: 'b1', fromId: 'c', toId: 'o', order: 'double' },
        { id: 'b2', fromId: 'c', toId: 'n1', order: 'single' },
        { id: 'b3', fromId: 'c', toId: 'n2', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 285, text: 'اليوريا — تجربة فوهلر (1828)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_salicylic_acid',
    domain: 'organic_structures',
    titleAr: 'حمض الساليسيليك (موضع أرثو)',
    titleEn: 'Salicylic Acid (2-Hydroxybenzoic Acid)',
    subtitleAr: 'حلقة بنزين عليها مجموعتا −COOH و −OH متجاورتان (موضع 1,2)',
    subtitleEn: 'Precursor to aspirin featuring ortho carboxyl and hydroxyl groups',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب الاسم النظامي (IUPAC) لحمض الساليسيليك وسمِّ المركب الناتج عن أستلته.</p>',
    suggestedStemEn: '<p>Write the IUPAC name of salicylic acid and name the product of its acetylation.</p>',
    suggestedModelAnswerAr: '<p>حمض 2-هيدروكسي بنزويك؛ وينتج عن أستلته حمض أستيل ساليسيليك (الأسبرين).</p>',
    suggestedModelAnswerEn: '<p>2-Hydroxybenzoic acid; acetylation yields acetylsalicylic acid (aspirin).</p>',
    scene: makeChemScene('org_salicylic_acid', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'C', x: 280, y: 105, hiddenCarbon: true },
        { id: 'c2', label: 'C', x: 342, y: 140, hiddenCarbon: true },
        { id: 'c3', label: 'C', x: 342, y: 210, hiddenCarbon: true },
        { id: 'c4', label: 'C', x: 280, y: 245, hiddenCarbon: true },
        { id: 'c5', label: 'C', x: 218, y: 210, hiddenCarbon: true },
        { id: 'c6', label: 'C', x: 218, y: 140, hiddenCarbon: true },
        { id: 'cooh', label: 'COOH', x: 280, y: 48, color: '#0284c7' },
        { id: 'oh', label: 'OH', x: 408, y: 112, color: '#dc2626' },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'aromatic' },
        { id: 'b2', fromId: 'c2', toId: 'c3', order: 'aromatic' },
        { id: 'b3', fromId: 'c3', toId: 'c4', order: 'aromatic' },
        { id: 'b4', fromId: 'c4', toId: 'c5', order: 'aromatic' },
        { id: 'b5', fromId: 'c5', toId: 'c6', order: 'aromatic' },
        { id: 'b6', fromId: 'c6', toId: 'c1', order: 'aromatic' },
        { id: 'b7', fromId: 'c1', toId: 'cooh', order: 'single' },
        { id: 'b8', fromId: 'c2', toId: 'oh', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 290, text: 'حمض الساليسيليك (1,2 ثنائي الاستبدال)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'org_pyridine_heterocycle',
    domain: 'organic_structures',
    titleAr: 'حلقة البيريدين الأروماتية غير المتجانسة',
    titleEn: 'Pyridine Heteroaromatic Ring (C₅H₅N)',
    subtitleAr: 'حلقة سداسية عطرية تحل فيها ذرة نيتروجين محل مجموعة CH',
    subtitleEn: 'Basic 6-membered heteroaromatic ring containing one nitrogen atom',
    gradeBand: 'university',
    suggestedStemAr: '<p>وضّح لماذا يسلك البيريدين سلوكاً قاعدياً أشد من البيرول مع أن كليهما يحتوي على ذرة نيتروجين أروماتية.</p>',
    suggestedStemEn: '<p>Explain why pyridine acts as a stronger base than pyrrole despite both being aromatic.</p>',
    suggestedModelAnswerAr: '<p>زوج الإلكترونات الحر على نيتروجين البيريدين يقع في مدار مهجّن sp² عمودي على الحلقة ولا يشارك في الرنين الأروماتي.</p>',
    suggestedModelAnswerEn: '<p>The lone pair on pyridine’s nitrogen occupies an sp² orbital outside the aromatic π-sextet and is available for protonation.</p>',
    scene: makeChemScene('org_pyridine_heterocycle', 'organic_structures', {
      atoms: [
        { id: 'c1', label: 'C', x: 280, y: 80, hiddenCarbon: true },
        { id: 'c2', label: 'C', x: 348, y: 122, hiddenCarbon: true },
        { id: 'c3', label: 'C', x: 348, y: 198, hiddenCarbon: true },
        { id: 'n4', label: 'N:', x: 280, y: 238, color: '#0284c7' },
        { id: 'c5', label: 'C', x: 212, y: 198, hiddenCarbon: true },
        { id: 'c6', label: 'C', x: 212, y: 122, hiddenCarbon: true },
      ],
      bonds: [
        { id: 'b1', fromId: 'c1', toId: 'c2', order: 'double' },
        { id: 'b2', fromId: 'c2', toId: 'c3', order: 'single' },
        { id: 'b3', fromId: 'c3', toId: 'n4', order: 'double' },
        { id: 'b4', fromId: 'n4', toId: 'c5', order: 'single' },
        { id: 'b5', fromId: 'c5', toId: 'c6', order: 'double' },
        { id: 'b6', fromId: 'c6', toId: 'c1', order: 'single' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 282, text: 'C5H5N — زوج حر غير مشارك بالرنين', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_sn2_bromomethane',
    domain: 'reactions_stoichiometry',
    titleAr: 'آلية الاستبدال النيوكليوفيلي (SN2)',
    titleEn: 'SN2 Backside Attack Reaction Mechanism',
    subtitleAr: 'مهاجمة أيون الهيدروكسيد برومو ميثان من الخلف في خطوة واحدة مع انقلاب التوزيع',
    subtitleEn: 'Concerted single-step substitution with Walden inversion of configuration',
    gradeBand: 'university',
    suggestedStemAr: '<p>اكتب معادلة قانون سرعة التفاعل لتفاعل SN2 الموضح وحدد رتبة التفاعل الكلية.</p>',
    suggestedStemEn: '<p>Write the rate law for the SN2 reaction shown and state its overall kinetic order.</p>',
    suggestedModelAnswerAr: '<p>السرعة = k[CH₃Br][OH⁻]، وهو تفاعل من الرتبة الثانية يتم في خطوة واحدة عبر حالة انتقالية خماسية التناسق.</p>',
    suggestedModelAnswerEn: '<p>Rate = k[CH₃Br][OH⁻]; second-order overall, concerted single step with a trigonal bipyramidal transition state.</p>',
    scene: makeChemScene('rxn_sn2_bromomethane', 'reactions_stoichiometry', {
      atoms: [
        { id: 'oh', label: 'HO⁻', x: 75, y: 155, color: '#0284c7' },
        { id: 'r1', label: 'CH3–Br', x: 165, y: 155, color: '#dc2626' },
        { id: 'p1', label: 'HO–CH3', x: 380, y: 155, color: '#059669' },
        { id: 'br', label: '+ Br⁻', x: 470, y: 155, color: '#7c3aed' },
      ],
      arrows: [
        { id: 'ar1', x1: 215, y1: 155, x2: 325, y2: 155, kind: 'forward', aboveText: 'SN2 خطوة واحدة', belowText: 'انقلاب والدن' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 245, text: 'Rate = k[CH3Br][OH⁻]  (الرتبة الثانية)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_thermal_caco3_decomposition',
    domain: 'reactions_stoichiometry',
    titleAr: 'التحلل الحراري لكربونات الكالسيوم',
    titleEn: 'Thermal Decomposition of Limestone (CaCO₃)',
    subtitleAr: 'انحلال الحجر الجيري بالتسخين إلى الجير الحي وغاز ثاني أكسيد الكربون',
    subtitleEn: 'Endothermic calcination producing quicklime and carbon dioxide',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>احسب كتلة أكسيد الكالسيوم (CaO) الناتجة عن تسخين 100 جم من CaCO₃ تسخيناً تاماً (Ca=40, C=12, O=16).</p>',
    suggestedStemEn: '<p>Calculate the mass of CaO obtained by heating 100 g of CaCO₃ completely (Ca=40, C=12, O=16).</p>',
    suggestedModelAnswerAr: '<p>الكتلة المولية لـ CaCO₃ = 100 g/mol، وCaO = 56 g/mol؛ إذن الكتلة الناتجة = 56 جم.</p>',
    suggestedModelAnswerEn: '<p>M(CaCO₃) = 100 g/mol, M(CaO) = 56 g/mol → yields 56 g CaO and 44 g CO₂.</p>',
    scene: makeChemScene('rxn_thermal_caco3_decomposition', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'CaCO3(s)', x: 115, y: 155, color: '#0f172a' },
        { id: 'p1', label: 'CaO(s)', x: 350, y: 155, color: '#059669' },
        { id: 'p2', label: '+ CO2(g)↑', x: 450, y: 155, color: '#dc2626' },
      ],
      arrows: [
        { id: 'ar1', x1: 185, y1: 155, x2: 295, y2: 155, kind: 'forward', aboveText: 'Δ (900 °C)', belowText: 'انحلال حراري' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 240, text: 'حفظ الكتلة: 100 g = 56 g + 44 g', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'rxn_iron_oxide_blast_furnace',
    domain: 'reactions_stoichiometry',
    titleAr: 'اختزال خام الهيماتيت في الفرن العالي',
    titleEn: 'Blast Furnace Reduction of Iron(III) Oxide',
    subtitleAr: 'اختزال Fe₂O₃ بأول أكسيد الكربون لإنتاج الحديد المنصهر وCO₂',
    subtitleEn: 'Industrial redox extraction of molten iron using CO reducing agent',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدّد العامل المؤكسد والعامل المختزل في معادلة الفرن العالي الموزونة الموضحة أمامك.</p>',
    suggestedStemEn: '<p>Identify the oxidizing agent and reducing agent in the balanced blast furnace equation.</p>',
    suggestedModelAnswerAr: '<p>العامل المؤكسد: Fe₂O₃ (اختُزل من +3 إلى 0). العامل المختزل: CO (تأكسد من +2 إلى +4).</p>',
    suggestedModelAnswerEn: '<p>Oxidizing agent: Fe₂O₃ (Fe³⁺ → Fe⁰). Reducing agent: CO (C²⁺ → C⁴⁺).</p>',
    scene: makeChemScene('rxn_iron_oxide_blast_furnace', 'reactions_stoichiometry', {
      atoms: [
        { id: 'r1', label: 'Fe2O3(s)', x: 85, y: 155, color: '#b45309' },
        { id: 'r2', label: '+ 3CO(g)', x: 175, y: 155, color: '#0284c7' },
        { id: 'p1', label: '2Fe(l)', x: 380, y: 155, color: '#334155' },
        { id: 'p2', label: '+ 3CO2(g)', x: 470, y: 155, color: '#059669' },
      ],
      arrows: [
        { id: 'ar1', x1: 230, y1: 155, x2: 330, y2: 155, kind: 'forward', aboveText: '> 700 °C', belowText: 'أكسدة واختزال' },
      ],
      annotations: [{ id: 'a1', x: 280, y: 245, text: 'استخلاص الحديد في الفرن العالي', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'lab_hydrogen_peroxide_catalyst',
    domain: 'electrochemistry_labs',
    titleAr: 'تفكك فوق أكسيد الهيدروجين (H₂O₂) بوجود حفاز',
    titleEn: 'Catalytic Decomposition of H₂O₂ with MnO₂',
    subtitleAr: 'تصاعد سريع لغاز الأكسجين في الدورق المخروطي عند إضافة ثاني أكسيد المنجنيز',
    subtitleEn: 'Rapid oxygen gas evolution catalyzed by manganese dioxide',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>فسّر سبب ازدياد سرعة تصاعد فقاعات غاز الأكسجين عند إضافة كمية ضئيلة من MnO₂ دون أن ينقص وزنه.</p>',
    suggestedStemEn: '<p>Explain why adding a small amount of MnO₂ accelerates oxygen evolution without being consumed.</p>',
    suggestedModelAnswerAr: '<p>يعمل MnO₂ كعامل حفاز يقلل طاقة التنشيط ويسرّع التفاعل دون أن يُستهلك كيميائياً.</p>',
    suggestedModelAnswerEn: '<p>MnO₂ acts as a catalyst that lowers activation energy and speeds decomposition without being consumed.</p>',
    scene: makeChemScene('lab_hydrogen_peroxide_catalyst', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'er1',
          kind: 'erlenmeyer',
          x: 280,
          y: 175,
          scale: 1.1,
          label: 'H2O2 + MnO2 (حفاز)',
          subLabel: '2H2O2 → 2H2O + O2↑',
          liquidColor: '#bae6fd',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 285, text: 'MnO2 يسرّع التفكك ولا يُستهلك', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'lab_hydrogen_fuel_cell',
    domain: 'electrochemistry_labs',
    titleAr: 'خلية الوقود الهيدروجيني (H₂ / O₂ Fuel Cell)',
    titleEn: 'Hydrogen-Oxygen Alkaline Fuel Cell',
    subtitleAr: 'توليد تيار كهربائي مستمر من اتحاد الهيدروجين والأكسجين بخرج مائي نقي',
    subtitleEn: 'Clean electrochemical energy conversion producing water and electricity',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اكتب نصف تفاعل الأنود ونصف تفاعل الكاثود لخلية الوقود في وسط قلوي مبيناً الجهد القياسي للخلية.</p>',
    suggestedStemEn: '<p>Write the anode and cathode half-reactions for the alkaline H₂/O₂ fuel cell and its emf.</p>',
    suggestedModelAnswerAr: '<p>التفاعل الكلي: 2H₂ + O₂ → 2H₂O، والجهد القياسي للخلية E°cell ≈ 1.23 V.</p>',
    suggestedModelAnswerEn: '<p>Overall: 2H₂ + O₂ → 2H₂O; standard cell voltage E°cell ≈ 1.23 V.</p>',
    scene: makeChemScene('lab_hydrogen_fuel_cell', 'electrochemistry_labs', {
      apparatus: [
        {
          id: 'fc1',
          kind: 'galvanic_cell',
          x: 280,
          y: 175,
          scale: 1.05,
          label: 'خلية وقود H2 / O2',
          subLabel: 'E° = 1.23 V',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 292, text: '2H2(g) + O2(g) → 2H2O(l) + طاقة كهربائية', fontSize: 11, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'atom_bohr_oxygen_8',
    domain: 'atomic_bonding',
    titleAr: 'نموذج بور لذرة الأكسجين (O₈)',
    titleEn: 'Bohr Atomic Model of Oxygen (Z = 8)',
    subtitleAr: 'توزيع إلكترونات الأكسجين (2, 6) وميلها لاكتساب إلكترونين للثبات',
    subtitleEn: 'Oxygen electron shells (K=2, L=6) explaining −2 oxidation state',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>استنتج تكافؤ ذرة الأكسجين ونوع الرابطة في جزيء الأكسجين O₂ بناءً على التوزيع الإلكتروني الموضح.</p>',
    suggestedStemEn: '<p>Deduce oxygen’s valency and the bond order in O₂ from the Bohr model shown.</p>',
    suggestedModelAnswerAr: '<p>تحتاج إلكترونين لإكمال مستوى الطاقة الخارجي، فتكافؤها ثنائي وتكوّن رابطة تساهمية ثنائية في O₂.</p>',
    suggestedModelAnswerEn: '<p>Needs 2 electrons to complete its octet; valency is 2, forming a double covalent bond in O₂.</p>',
    scene: makeChemScene('atom_bohr_oxygen_8', 'atomic_bonding', {
      apparatus: [
        {
          id: 'bohr_o',
          kind: 'bohr_atom',
          x: 280,
          y: 162,
          scale: 1.08,
          atomicNumber: 8,
          label: 'الأكسجين (O) — Z = 8',
          subLabel: 'K=2, L=6',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 290, text: 'تكافؤ ثنائي (يكتسب أو يشارك بإلكترونين)', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
  {
    key: 'thermo_buffer_titration_curve',
    domain: 'thermodynamics_kinetics',
    titleAr: 'قياس الأس الهيدروجيني (pH) عند نقطة التكافؤ',
    titleEn: 'Equivalence Point pH Measurement Setup',
    subtitleAr: 'مقارنة قيمة pH لمحلول حمضي متعادل وقاعدي عند نهاية المعايرة',
    subtitleEn: 'Digital pH monitoring at neutrality (pH 7) for strong acid-base titration',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>لماذا تكون قيمة pH عند نقطة التكافؤ مساوية 7 في معايرة حمض قوي مع قاعدة قوية، وأكبر من 7 مع حمض ضعيف؟</p>',
    suggestedStemEn: '<p>Why is pH = 7 at equivalence for a strong acid–strong base titration, but > 7 for a weak acid?</p>',
    suggestedModelAnswerAr: '<p>في القوي يتكون ملح متعادل لا يتميّأ، بينما في الحمض الضعيف يتميّأ الأنيون القاعدي محرراً أيونات OH⁻.</p>',
    suggestedModelAnswerEn: '<p>Strong–strong forms a neutral salt; weak acid yields a conjugate base anion that hydrolyzes to release OH⁻.</p>',
    scene: makeChemScene('thermo_buffer_titration_curve', 'thermodynamics_kinetics', {
      apparatus: [
        {
          id: 'ph_eq',
          kind: 'ph_meter_setup',
          x: 280,
          y: 172,
          scale: 1.06,
          label: 'جهاز قياس pH عند التكافؤ',
          subLabel: 'pH = 7.00',
        },
      ],
      annotations: [{ id: 'a1', x: 280, y: 290, text: 'التعادل التام: [H+] = [OH−] = 10⁻⁷ M', fontSize: 12, fontWeight: 'bold' }],
    }),
  },
];

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildChemistrySvgStringForExport(scene: ChemistryScene): string {
  const W = scene.width || 560;
  const H = scene.height || 320;
  const parts: string[] = [];
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`);

  const atomMap = new Map<string, ChemistryAtom>(scene.atoms.map((a) => [a.id, a]));

  // Detect aromatic rings (any 6-ring where at least one bond has order 'aromatic')
  const aromaticCenters: Array<{ cx: number; cy: number; r: number; color: string }> = [];
  const aromaticBonds = scene.bonds.filter((b) => b.order === 'aromatic');
  if (aromaticBonds.length > 0) {
    // Cluster connected atoms of aromatic bonds + adjacent ring atoms
    const visited = new Set<string>();
    for (const ab of aromaticBonds) {
      if (visited.has(ab.id)) continue;
      // Check simple hexagon neighbor search around ab.fromId
      const adj = new Map<string, string[]>();
      scene.bonds.forEach((b) => {
        if (!adj.has(b.fromId)) adj.set(b.fromId, []);
        if (!adj.has(b.toId)) adj.set(b.toId, []);
        adj.get(b.fromId)!.push(b.toId);
        adj.get(b.toId)!.push(b.fromId);
      });
      // BFS length 6 cycle
      const bfsQueue: string[][] = [[ab.fromId, ab.toId]];
      let cycle: string[] | null = null;
      while (bfsQueue.length > 0 && !cycle) {
        const path = bfsQueue.shift()!;
        const last = path[path.length - 1];
        for (const nxt of adj.get(last) || []) {
          if (path.length === 6 && nxt === ab.fromId) {
            cycle = path;
            break;
          }
          if (path.length < 6 && !path.includes(nxt)) {
            bfsQueue.push([...path, nxt]);
          }
        }
      }
      if (cycle) {
        const pts = cycle.map((id) => atomMap.get(id)).filter((x): x is ChemistryAtom => Boolean(x));
        if (pts.length === 6) {
          const cx = pts.reduce((s, p) => s + p.x, 0) / 6;
          const cy = pts.reduce((s, p) => s + p.y, 0) / 6;
          const avgR = pts.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / 6;
          aromaticCenters.push({ cx, cy, r: avgR * 0.62, color: ab.color || '#0f172a' });
          cycle.forEach((id) => visited.add(id));
          visited.add(ab.id);
        }
      }
    }
  }

  for (const ring of aromaticCenters) {
    parts.push(
      `<circle cx="${ring.cx.toFixed(1)}" cy="${ring.cy.toFixed(1)}" r="${ring.r.toFixed(1)}" fill="none" stroke="${escapeXml(
        ring.color
      )}" stroke-width="2.2"/>`
    );
  }

  for (const b of scene.bonds) {
    const a = atomMap.get(b.fromId);
    const c = atomMap.get(b.toId);
    if (!a || !c) continue;
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const stroke = b.color || '#0f172a';
    const x1 = a.x;
    const y1 = a.y;
    const x2 = c.x;
    const y2 = c.y;

    if (b.order === 'double') {
      parts.push(
        `<line x1="${(x1 + nx * 3.5).toFixed(1)}" y1="${(y1 + ny * 3.5).toFixed(1)}" x2="${(x2 + nx * 3.5).toFixed(
          1
        )}" y2="${(y2 + ny * 3.5).toFixed(1)}" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<line x1="${(x1 - nx * 3.5).toFixed(1)}" y1="${(y1 - ny * 3.5).toFixed(1)}" x2="${(x2 - nx * 3.5).toFixed(
          1
        )}" y2="${(y2 - ny * 3.5).toFixed(1)}" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`
      );
    } else if (b.order === 'triple') {
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<line x1="${(x1 + nx * 5.2).toFixed(1)}" y1="${(y1 + ny * 5.2).toFixed(1)}" x2="${(x2 + nx * 5.2).toFixed(
          1
        )}" y2="${(y2 + ny * 5.2).toFixed(1)}" stroke="${escapeXml(stroke)}" stroke-width="1.9"/>`,
        `<line x1="${(x1 - nx * 5.2).toFixed(1)}" y1="${(y1 - ny * 5.2).toFixed(1)}" x2="${(x2 - nx * 5.2).toFixed(
          1
        )}" y2="${(y2 - ny * 5.2).toFixed(1)}" stroke="${escapeXml(stroke)}" stroke-width="1.9"/>`
      );
    } else if (b.order === 'wedge') {
      const p2x = (x2 + nx * 6).toFixed(1);
      const p2y = (y2 + ny * 6).toFixed(1);
      const p3x = (x2 - nx * 6).toFixed(1);
      const p3y = (y2 - ny * 6).toFixed(1);
      parts.push(`<polygon points="${x1},${y1} ${p2x},${p2y} ${p3x},${p3y}" fill="${escapeXml(stroke)}"/>`);
    } else if (b.order === 'dashed') {
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeXml(
          stroke
        )}" stroke-width="2.4" stroke-dasharray="5,4"/>`
      );
    } else if (b.order === 'dative') {
      const mx = (x1 + x2) / 2 + (dx / len) * 6;
      const my = (y1 + y2) / 2 + (dy / len) * 6;
      const ux = dx / len;
      const uy = dy / len;
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<polygon points="${mx.toFixed(1)},${my.toFixed(1)} ${(mx - ux * 10 + nx * 5).toFixed(1)},${(
          my -
          uy * 10 +
          ny * 5
        ).toFixed(1)} ${(mx - ux * 10 - nx * 5).toFixed(1)},${(my - uy * 10 - ny * 5).toFixed(
          1
        )}" fill="${escapeXml(stroke)}"/>`
      );
    } else {
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeXml(stroke)}" stroke-width="2.3"${
          b.order === 'ionic' ? ' stroke-dasharray="3,4"' : ''
        }/>`
      );
    }
    if (b.label && !b.hideLabel) {
      parts.push(
        `<text x="${((x1 + x2) / 2 + nx * 13 + (b.labelDx ?? 0)).toFixed(1)}" y="${((y1 + y2) / 2 + ny * 13 + (b.labelDy ?? 0)).toFixed(
          1
        )}" text-anchor="middle" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" fill="${escapeXml(
          stroke
        )}">${renderChemSvgSubSupTspans(b.label)}</text>`
      );
    }
  }

  for (const ar of scene.arrows) {
    const dx = ar.x2 - ar.x1;
    const dy = ar.y2 - ar.y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const stroke = ar.color || '#0f172a';
    const mx = (ar.x1 + ar.x2) / 2;
    const my = (ar.y1 + ar.y2) / 2;

    if (ar.kind === 'equilibrium') {
      parts.push(
        `<line x1="${ar.x1}" y1="${(ar.y1 - 4).toFixed(1)}" x2="${ar.x2}" y2="${(ar.y2 - 4).toFixed(
          1
        )}" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
        `<polygon points="${ar.x2},${(ar.y2 - 4).toFixed(1)} ${(ar.x2 - 9).toFixed(1)},${(ar.y2 - 9).toFixed(
          1
        )} ${(ar.x2 - 9).toFixed(1)},${(ar.y2 - 4).toFixed(1)}" fill="${escapeXml(stroke)}"/>`,
        `<line x1="${ar.x1}" y1="${(ar.y1 + 4).toFixed(1)}" x2="${ar.x2}" y2="${(ar.y2 + 4).toFixed(
          1
        )}" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
        `<polygon points="${ar.x1},${(ar.y1 + 4).toFixed(1)} ${(ar.x1 + 9).toFixed(1)},${(ar.y1 + 9).toFixed(
          1
        )} ${(ar.x1 + 9).toFixed(1)},${(ar.y1 + 4).toFixed(1)}" fill="${escapeXml(stroke)}"/>`
      );
    } else {
      parts.push(`<line x1="${ar.x1}" y1="${ar.y1}" x2="${ar.x2}" y2="${ar.y2}" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`);
      parts.push(
        `<polygon points="${ar.x2},${ar.y2} ${(ar.x2 - ux * 10 + nx * 5).toFixed(1)},${(
          ar.y2 -
          uy * 10 +
          ny * 5
        ).toFixed(1)} ${(ar.x2 - ux * 10 - nx * 5).toFixed(1)},${(ar.y2 - uy * 10 - ny * 5).toFixed(
          1
        )}" fill="${escapeXml(stroke)}"/>`
      );
      if (ar.kind === 'resonance') {
        parts.push(
          `<polygon points="${ar.x1},${ar.y1} ${(ar.x1 + ux * 10 + nx * 5).toFixed(1)},${(
            ar.y1 +
            uy * 10 +
            ny * 5
          ).toFixed(1)} ${(ar.x1 + ux * 10 - nx * 5).toFixed(1)},${(ar.y1 + uy * 10 - ny * 5).toFixed(
            1
          )}" fill="${escapeXml(stroke)}"/>`
        );
      }
    }
    if (ar.aboveText && !ar.hideLabels) {
      parts.push(
        `<text x="${(mx + (ar.aboveDx ?? 0)).toFixed(1)}" y="${(my - 14 + (ar.aboveDy ?? 0)).toFixed(
          1
        )}" text-anchor="middle" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" fill="${escapeXml(stroke)}">${renderChemSvgSubSupTspans(
          ar.aboveText
        )}</text>`
      );
    }
    if (ar.belowText && !ar.hideLabels) {
      parts.push(
        `<text x="${(mx + (ar.belowDx ?? 0)).toFixed(1)}" y="${(my + 22 + (ar.belowDy ?? 0)).toFixed(
          1
        )}" text-anchor="middle" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" fill="${escapeXml(stroke)}">${renderChemSvgSubSupTspans(
          ar.belowText
        )}</text>`
      );
    }
  }

  for (const ap of scene.apparatus) {
    const sc = ap.scale || 1;
    const stroke = ap.color || '#0f172a';
    const liq = ap.liquidColor || '#bae6fd';
    parts.push(`<g transform="translate(${ap.x},${ap.y}) scale(${sc})">`);
    if (ap.kind === 'beaker') {
      parts.push(
        `<rect x="-32" y="-10" width="64" height="52" rx="4" fill="${escapeXml(liq)}" opacity="0.6"/>`,
        `<path d="M -36 -45 L -32 42 L 32 42 L 36 -45" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`,
        `<line x1="-18" y1="-15" x2="-6" y2="-15" stroke="${escapeXml(stroke)}" stroke-width="1.4"/>`,
        `<line x1="-18" y1="5" x2="-6" y2="5" stroke="${escapeXml(stroke)}" stroke-width="1.4"/>`,
        `<line x1="-18" y1="25" x2="-6" y2="25" stroke="${escapeXml(stroke)}" stroke-width="1.4"/>`
      );
    } else if (ap.kind === 'erlenmeyer') {
      parts.push(
        `<polygon points="-38,40 38,40 20,0 -20,0" fill="${escapeXml(liq)}" opacity="0.65"/>`,
        `<path d="M -12 -45 L -12 -15 L -40 42 L 40 42 L 12 -15 L 12 -45" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`
      );
    } else if (ap.kind === 'round_flask') {
      parts.push(
        `<circle cx="0" cy="14" r="32" fill="${escapeXml(liq)}" opacity="0.65"/>`,
        `<circle cx="0" cy="14" r="32" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`,
        `<rect x="-10" y="-44" width="20" height="28" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`
      );
    } else if (ap.kind === 'burette') {
      parts.push(
        `<rect x="-8" y="-45" width="16" height="82" fill="${escapeXml(liq)}" opacity="0.6" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
        `<line x1="-8" y1="42" x2="12" y2="42" stroke="#dc2626" stroke-width="3"/>`,
        `<polygon points="-3,37 3,37 0,58" fill="${escapeXml(stroke)}"/>`
      );
    } else if (ap.kind === 'burner') {
      parts.push(
        `<rect x="-24" y="28" width="48" height="10" rx="3" fill="#475569"/>`,
        `<rect x="-6" y="-5" width="12" height="33" fill="#64748b"/>`,
        `<path d="M 0 -38 Q 16 -18 0 -6 Q -16 -18 0 -38 Z" fill="#f97316"/>`
      );
    } else if (ap.kind === 'galvanic_cell') {
      parts.push(
        `<rect x="-185" y="-25" width="125" height="90" rx="5" fill="${escapeXml(liq)}" opacity="0.45" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
        `<rect x="60" y="-25" width="125" height="90" rx="5" fill="#7dd3fc" opacity="0.45" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
        `<rect x="-150" y="-45" width="20" height="82" fill="#94a3b8" stroke="#0f172a" stroke-width="1.8"/>`,
        `<rect x="130" y="-45" width="20" height="82" fill="#d97706" stroke="#78350f" stroke-width="1.8"/>`,
        `<path d="M -85 20 L -85 -48 L 85 -48 L 85 20" fill="none" stroke="#475569" stroke-width="14" stroke-linecap="round"/>`,
        `<path d="M -85 20 L -85 -48 L 85 -48 L 85 20" fill="none" stroke="#f8fafc" stroke-width="9" stroke-linecap="round"/>`,
        `<polyline points="-140,-45 -140,-92 140,-92 140,-45" fill="none" stroke="#0f172a" stroke-width="2"/>`,
        `<circle cx="0" cy="-92" r="20" fill="#ffffff" stroke="#0284c7" stroke-width="2.2"/>`,
        `<text x="0" y="-87" text-anchor="middle" font-size="14" font-weight="bold" fill="#0284c7">V</text>`
      );
    } else if (ap.kind === 'bohr_atom') {
      const z = ap.atomicNumber || 6;
      const shells: number[] = [];
      let rem = z;
      [2, 8, 18, 8].forEach((cap) => {
        if (rem > 0) {
          const take = Math.min(cap, rem);
          shells.push(take);
          rem -= take;
        }
      });
      parts.push(`<circle cx="0" cy="0" r="18" fill="#fef2f2" stroke="#dc2626" stroke-width="2"/>`);
      parts.push(`<text x="0" y="5" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">+${z}</text>`);
      shells.forEach((cnt, sIdx) => {
        const r = 36 + sIdx * 24;
        parts.push(`<circle cx="0" cy="0" r="${r}" fill="none" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4,3"/>`);
        for (let k = 0; k < cnt; k++) {
          const ang = -Math.PI / 2 + (k * 2 * Math.PI) / cnt;
          parts.push(`<circle cx="${(r * Math.cos(ang)).toFixed(1)}" cy="${(r * Math.sin(ang)).toFixed(1)}" r="4.5" fill="#0284c7"/>`);
        }
      });
    } else if (ap.kind === 'enthalpy_curve') {
      parts.push(
        `<line x1="-180" y1="75" x2="-180" y2="-85" stroke="#0f172a" stroke-width="2.2"/>`,
        `<line x1="-180" y1="75" x2="195" y2="75" stroke="#0f172a" stroke-width="2.2"/>`,
        `<path d="M -175 -15 L -95 -15 Q -15 -95 45 45 L 175 45" fill="none" stroke="#dc2626" stroke-width="2.8"/>`,
        `<path d="M -95 -15 Q -15 -50 45 45" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="5,4"/>`
      );
    } else if (ap.kind === 'electrolysis_cell') {
      parts.push(
        `<rect x="-105" y="-18" width="210" height="84" rx="6" fill="${escapeXml(liq)}" opacity="0.5" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<rect x="-66" y="-42" width="18" height="86" fill="#64748b" stroke="#0f172a" stroke-width="1.8"/>`,
        `<rect x="48" y="-42" width="18" height="86" fill="#64748b" stroke="#0f172a" stroke-width="1.8"/>`,
        `<polyline points="-57,-42 -57,-88 -18,-88" fill="none" stroke="#0f172a" stroke-width="2"/>`,
        `<polyline points="57,-42 57,-88 18,-88" fill="none" stroke="#0f172a" stroke-width="2"/>`,
        `<rect x="-24" y="-102" width="48" height="28" rx="6" fill="#ffffff" stroke="#0284c7" stroke-width="2"/>`,
        `<text x="-11" y="-84" text-anchor="middle" font-size="13" font-weight="bold" fill="#dc2626">+</text>`,
        `<text x="11" y="-84" text-anchor="middle" font-size="14" font-weight="bold" fill="#0284c7">-</text>`,
        `<circle cx="-72" cy="-2" r="3" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>`,
        `<circle cx="-75" cy="-12" r="2.5" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>`,
        `<circle cx="72" cy="-5" r="3" fill="#ffffff" stroke="#059669" stroke-width="1.2"/>`,
        `<circle cx="74" cy="-15" r="2.5" fill="#ffffff" stroke="#059669" stroke-width="1.2"/>`
      );
    } else if (ap.kind === 'distillation_unit') {
      parts.push(
        `<circle cx="-110" cy="14" r="32" fill="${escapeXml(liq)}" opacity="0.6" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<path d="M -118 -46 L -118 -16 M -102 -46 L -102 -16" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<line x1="-110" y1="-64" x2="-110" y2="-10" stroke="#dc2626" stroke-width="2"/>`,
        `<path d="M -102 -36 L -55 -36 L 60 12" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<rect x="-42" y="-26" width="94" height="22" rx="4" transform="rotate(22 5 -15)" fill="#bae6fd" opacity="0.55" stroke="#0284c7" stroke-width="1.6"/>`,
        `<path d="M 96 -2 L 96 14 L 74 52 L 136 52 L 114 14 L 114 -2" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<polygon points="78,50 132,50 120,28 90,28" fill="${escapeXml(liq)}" opacity="0.65"/>`,
        `<path d="M -110 52 Q -100 66 -110 74 Q -120 66 -110 52 Z" fill="#f97316"/>`
      );
    } else if (ap.kind === 'test_tube_rack') {
      parts.push(
        `<rect x="-16" y="-12" width="32" height="58" rx="14" fill="${escapeXml(liq)}" opacity="0.6" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<rect x="-19" y="-50" width="38" height="14" rx="2" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>`,
        `<path d="M 0 -50 L 0 -72 L 75 -72 L 75 -20" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<circle cx="-4" cy="4" r="2.8" fill="#ffffff" stroke="#475569" stroke-width="1"/>`,
        `<circle cx="5" cy="-4" r="3" fill="#ffffff" stroke="#475569" stroke-width="1"/>`,
        `<circle cx="0" cy="-18" r="2.5" fill="#ffffff" stroke="#475569" stroke-width="1"/>`
      );
    } else if (ap.kind === 'ph_meter_setup') {
      parts.push(
        `<rect x="-78" y="-8" width="76" height="62" rx="4" fill="${escapeXml(liq)}" opacity="0.55" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
        `<rect x="-46" y="-42" width="12" height="72" rx="3" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.8"/>`,
        `<path d="M -40 -42 L -40 -68 L 46 -68 L 46 -32" fill="none" stroke="#0f172a" stroke-width="2"/>`,
        `<rect x="16" y="-32" width="76" height="56" rx="8" fill="#f8fafc" stroke="#0284c7" stroke-width="2.2"/>`,
        `<rect x="24" y="-22" width="60" height="22" rx="3" fill="#ecfdf5" stroke="#059669" stroke-width="1.4"/>`,
        `<text x="54" y="-7" text-anchor="middle" font-size="11" font-weight="bold" fill="#065f46">${escapeXml(
          ap.subLabel || 'pH 7.00'
        )}</text>`
      );
    }
    if (ap.label && !ap.hideLabel) {
      parts.push(
        `<text x="${(ap.labelDx ?? 0).toFixed(1)}" y="${(92 + (ap.labelDy ?? 0)).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" fill="${escapeXml(
          stroke
        )}">${renderChemSvgSubSupTspans(ap.label)}</text>`
      );
    }
    parts.push(`</g>`);
  }

  for (const a of scene.atoms) {
    if ((a.hiddenCarbon && !scene.showImplicitCarbons) || a.hideLabel) continue;
    const rawLabel = a.charge ? `${a.label}^${a.charge}` : a.label;
    const fill = a.color || '#0f172a';
    const x = a.x + (a.labelDx ?? 0);
    const y = a.y + 5 + (a.labelDy ?? 0);
    parts.push(
      `<text x="${x}" y="${y}" direction="ltr" unicode-bidi="isolate" text-anchor="middle" font-size="14" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="6" stroke-linejoin="round" fill="${escapeXml(
        fill
      )}">${renderChemSvgSubSupTspans(rawLabel)}</text>`
    );
  }

  for (const an of scene.annotations) {
    const fSize = an.fontSize || 12;
    const fWeight = an.fontWeight === 'normal' ? 'normal' : 'bold';
    parts.push(
      `<text x="${an.x}" y="${an.y}" text-anchor="middle" font-size="${fSize}" font-weight="${fWeight}" paint-order="stroke" stroke="#ffffff" stroke-width="4" fill="${escapeXml(
        an.color || '#0f172a'
      )}">${renderChemSvgSubSupTspans(an.text)}</text>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

export async function renderChemistrySceneToPngDataUrl(scene: ChemistryScene): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    const svgXml = buildChemistrySvgStringForExport(scene);
    const blob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('SVG rasterize failed'));
        el.src = url;
      });
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = (scene.width || 560) * scale;
      canvas.height = (scene.height || 320) * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}
