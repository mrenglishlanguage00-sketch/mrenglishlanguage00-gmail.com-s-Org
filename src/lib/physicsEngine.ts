import type {
  GeometryNumeralMode,
  PhysicsAnnotation,
  PhysicsDomain,
  PhysicsElement,
  PhysicsElementKind,
  PhysicsLibrarySettings,
  PhysicsNode,
  PhysicsScene,
} from '../types/exam';

export const DEFAULT_PHYSICS_LIBRARY_SETTINGS: PhysicsLibrarySettings = {
  defaultNumeralMode: 'arabic_indic',
  defaultNotationStandard: 'iec',
  defaultDomain: 'dc_circuits',
  defaultSnapToGrid: true,
  defaultShowGrid: true,
  defaultShowValues: true,
  defaultShowCurrentArrows: true,
  defaultStrokeColor: '#0f172a',
  defaultQuestionType: 'mathematics',
  defaultPrintWidth: 'medium',
  defaultPhysicsPlacement: 'below',
};

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicIndic(input: string | number): string {
  return String(input).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] || d);
}

export function toWesternDigits(input: string | number): string {
  return String(input)
    .replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGITS.indexOf(ch)))
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

export function formatPhysicsNumber(val: number | string, mode: GeometryNumeralMode): string {
  const str = typeof val === 'number' ? (Number.isInteger(val) ? String(val) : Number(val.toFixed(2)).toString()) : String(val);
  return mode === 'arabic_indic' ? toArabicIndic(str) : toWesternDigits(str);
}

const UNIT_AR_TO_EN: Record<string, string> = {
  'أوم': 'Ω',
  'ك.أوم': 'kΩ',
  'فولت': 'V',
  'أمبير': 'A',
  'م.أمبير': 'mA',
  'ميكروفاراد': 'μF',
  'فاراد': 'F',
  'هنري': 'H',
  'م.هنري': 'mH',
  'نيوتن': 'N',
  'كجم': 'kg',
  'سم': 'cm',
  'م': 'm',
  'درجة': '°',
  'هرتز': 'Hz',
  'وات': 'W',
  'تسلا': 'T',
};

const UNIT_EN_TO_AR: Record<string, string> = {
  'Ω': 'أوم',
  ohm: 'أوم',
  'kΩ': 'ك.أوم',
  V: 'فولت',
  A: 'أمبير',
  mA: 'م.أمبير',
  'μF': 'ميكروفاراد',
  uF: 'ميكروفاراد',
  F: 'فاراد',
  H: 'هنري',
  mH: 'م.هنري',
  N: 'نيوتن',
  kg: 'كجم',
  cm: 'سم',
  m: 'م',
  '°': '°',
  Hz: 'هرتز',
  W: 'وات',
  T: 'تسلا',
};

export function translatePhysicsUnit(unit: string | undefined, mode: GeometryNumeralMode): string {
  if (!unit) return '';
  const trimmed = unit.trim();
  if (mode === 'arabic_indic') {
    return UNIT_EN_TO_AR[trimmed] || trimmed;
  }
  return UNIT_AR_TO_EN[trimmed] || trimmed;
}

export function getDefaultUnitForKind(kind: PhysicsElementKind, mode: GeometryNumeralMode): string {
  const isAr = mode === 'arabic_indic';
  switch (kind) {
    case 'resistor':
    case 'variable_resistor':
    case 'bulb':
      return isAr ? 'أوم' : 'Ω';
    case 'battery':
    case 'ac_source':
      return isAr ? 'فولت' : 'V';
    case 'capacitor':
      return isAr ? 'ميكروفاراد' : 'μF';
    case 'inductor':
    case 'solenoid':
      return isAr ? 'هنري' : 'H';
    case 'vector_force':
      return isAr ? 'نيوتن' : 'N';
    case 'mass_block':
      return isAr ? 'كجم' : 'kg';
    case 'spring':
      return isAr ? 'نيوتن/م' : 'N/m';
    case 'lens_convex':
    case 'lens_concave':
    case 'mirror_concave':
    case 'mirror_convex':
    case 'pendulum':
      return isAr ? 'سم' : 'cm';
    case 'fuse':
      return isAr ? 'أمبير' : 'A';
    case 'transformer':
      return '';
    default:
      return '';
  }
}

export interface PhysicsSubSupRun {
  text: string;
  kind: 'normal' | 'sub' | 'sup';
}

const UNICODE_SUB_TO_NORMAL: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '₊': '+', '₋': '-', '₌': '=', '₍': '(', '₎': ')',
  'ₐ': 'a', 'ₑ': 'e', 'ₒ': 'o', 'ₓ': 'x', 'ᵢ': 'i', 'ᵣ': 'r', 'ᵤ': 'u', 'ᵥ': 'v', 'ₙ': 'n',
};

const UNICODE_SUP_TO_NORMAL: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '-', '⁼': '=', '⁽': '(', '⁾': ')',
  'ⁿ': 'n', 'ⁱ': 'i',
};

export function splitPhysicsSubSupRuns(input: string): PhysicsSubSupRun[] {
  const str = String(input || '');
  if (!str) return [];
  const runs: PhysicsSubSupRun[] = [];
  const push = (text: string, kind: 'normal' | 'sub' | 'sup') => {
    if (!text) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.kind === kind) prev.text += text;
    else runs.push({ text, kind });
  };

  let i = 0;
  while (i < str.length) {
    const ch = str[i];
    if (UNICODE_SUB_TO_NORMAL[ch]) {
      push(UNICODE_SUB_TO_NORMAL[ch], 'sub');
      i += 1;
      continue;
    }
    if (UNICODE_SUP_TO_NORMAL[ch]) {
      push(UNICODE_SUP_TO_NORMAL[ch], 'sup');
      i += 1;
      continue;
    }
    if ((ch === '_' || ch === '^') && i + 1 < str.length) {
      const kind = ch === '_' ? 'sub' : 'sup';
      const nextCh = str[i + 1];
      if (nextCh === '{') {
        const closeIdx = str.indexOf('}', i + 2);
        if (closeIdx > i + 2) {
          push(str.slice(i + 2, closeIdx), kind);
          i = closeIdx + 1;
          continue;
        }
      }
      // Single token like R_1, R_eq, m_د, 10^-6, v_0
      const rest = str.slice(i + 1);
      const tokenMatch = rest.match(/^([+-]?[A-Za-z0-9\u0660-\u0669\u0621-\u064A]{1,4})/);
      if (tokenMatch) {
        push(tokenMatch[1], kind);
        i += 1 + tokenMatch[1].length;
        continue;
      }
    }
    push(ch, 'normal');
    i += 1;
  }
  return runs;
}

export function formatPhysicsElementCaption(
  el: PhysicsElement,
  mode: GeometryNumeralMode,
  showValues = true
): string {
  const rawLabel = el.label ? (mode === 'arabic_indic' ? toArabicIndic(el.label) : toWesternDigits(el.label)) : '';
  const unit = translatePhysicsUnit(el.unit, mode);
  if (showValues && typeof el.value === 'number' && Number.isFinite(el.value)) {
    const numStr = formatPhysicsNumber(el.value, mode);
    const valStr = unit ? `${numStr} ${unit}` : numStr;
    if (rawLabel) return `${rawLabel} = ${valStr}`;
    return valStr;
  }
  return rawLabel;
}

export function clonePhysicsScene(scene: PhysicsScene): PhysicsScene {
  return {
    ...scene,
    nodes: scene.nodes.map((n) => ({ ...n })),
    elements: scene.elements.map((e) => ({ ...e })),
    annotations: scene.annotations.map((a) => ({ ...a })),
  };
}

export interface PhysicsSymbolGlossaryItem {
  category: 'circuits' | 'meters' | 'mechanics' | 'optics' | 'em';
  arSymbol: string;
  enSymbol: string;
  nameAr: string;
  nameEn: string;
  unitAr?: string;
  unitEn?: string;
}

export const PHYSICS_SYMBOL_GLOSSARY: PhysicsSymbolGlossaryItem[] = [
  { category: 'circuits', arSymbol: 'ق.د.ك', enSymbol: 'EMF', nameAr: 'القوة الدافعة الكهربائية للبطارية', nameEn: 'Battery Electromotive Force', unitAr: 'فولت', unitEn: 'V' },
  { category: 'circuits', arSymbol: 'ت', enSymbol: 'I', nameAr: 'شدة التيار الكهربائي', nameEn: 'Electric Current', unitAr: 'أمبير', unitEn: 'A' },
  { category: 'circuits', arSymbol: 'ج', enSymbol: 'V', nameAr: 'فرق الجهد الكهربائي', nameEn: 'Potential Difference / Voltage', unitAr: 'فولت', unitEn: 'V' },
  { category: 'circuits', arSymbol: 'م', enSymbol: 'R', nameAr: 'المقاومة الكهربائية', nameEn: 'Electrical Resistance', unitAr: 'أوم', unitEn: 'Ω' },
  { category: 'circuits', arSymbol: 'م_د', enSymbol: 'r', nameAr: 'المقاومة الداخلية للبطارية', nameEn: 'Internal Resistance', unitAr: 'أوم', unitEn: 'Ω' },
  { category: 'circuits', arSymbol: 'م_م', enSymbol: 'Rv', nameAr: 'مقاومة متغيرة (ريوستات)', nameEn: 'Variable Resistor (Rheostat)', unitAr: 'أوم', unitEn: 'Ω' },
  { category: 'circuits', arSymbol: 'مفتاح', enSymbol: 'K', nameAr: 'مفتاح كهربائي (مفتوح / مغلق)', nameEn: 'Circuit Switch Key', unitAr: '—', unitEn: '—' },
  { category: 'circuits', arSymbol: 'مكثف', enSymbol: 'C', nameAr: 'مكثف كهربائي (السعة)', nameEn: 'Capacitor (Capacitance)', unitAr: 'ميكروفاراد', unitEn: 'μF' },
  { category: 'circuits', arSymbol: 'ملف', enSymbol: 'L', nameAr: 'ملف حث ذاتي', nameEn: 'Inductor Coil', unitAr: 'هنري', unitEn: 'H' },
  { category: 'circuits', arSymbol: 'مصباح', enSymbol: 'Lamp', nameAr: 'مصباح كهربائي', nameEn: 'Electric Lamp / Bulb', unitAr: 'أوم', unitEn: 'Ω' },
  { category: 'meters', arSymbol: 'أميتر', enSymbol: 'A', nameAr: 'جهاز قياس شدة التيار (توالي)', nameEn: 'Ammeter (Series)', unitAr: 'أمبير', unitEn: 'A' },
  { category: 'meters', arSymbol: 'فولتميتر', enSymbol: 'V', nameAr: 'جهاز قياس فرق الجهد (توازي)', nameEn: 'Voltmeter (Parallel)', unitAr: 'فولت', unitEn: 'V' },
  { category: 'meters', arSymbol: 'جلفانو', enSymbol: 'G', nameAr: 'جلفانومتر حساس للتيارات الضعيفة', nameEn: 'Sensitive Galvanometer', unitAr: 'م.أمبير', unitEn: 'mA' },
  { category: 'meters', arSymbol: 'متردد', enSymbol: 'AC', nameAr: 'مصدر تيار متردد', nameEn: 'AC Power Source', unitAr: 'فولت', unitEn: 'V' },
  { category: 'mechanics', arSymbol: 'ق', enSymbol: 'F', nameAr: 'القوة المؤثرة', nameEn: 'Applied Force', unitAr: 'نيوتن', unitEn: 'N' },
  { category: 'mechanics', arSymbol: 'و', enSymbol: 'W', nameAr: 'الوزن (الكتلة × عجلة الجاذبية)', nameEn: 'Weight (m·g)', unitAr: 'نيوتن', unitEn: 'N' },
  { category: 'mechanics', arSymbol: 'ك', enSymbol: 'm', nameAr: 'الكتلة', nameEn: 'Mass', unitAr: 'كجم', unitEn: 'kg' },
  { category: 'mechanics', arSymbol: 'ش', enSymbol: 'T', nameAr: 'قوة الشد في الحبل', nameEn: 'Rope Tension', unitAr: 'نيوتن', unitEn: 'N' },
  { category: 'mechanics', arSymbol: 'رد الفعل', enSymbol: 'N', nameAr: 'قوة رد الفعل العمودي', nameEn: 'Normal Force', unitAr: 'نيوتن', unitEn: 'N' },
  { category: 'mechanics', arSymbol: 'ثابت ك', enSymbol: 'k', nameAr: 'ثابت مرونة الزنبرك (هوك)', nameEn: 'Spring Constant', unitAr: 'نيوتن/م', unitEn: 'N/m' },
  { category: 'mechanics', arSymbol: 'ع', enSymbol: 'v', nameAr: 'السرعة (ع₀ / ع_س / ع_ص)', nameEn: 'Velocity (v0 / vx / vy)', unitAr: 'م/ث', unitEn: 'm/s' },
  { category: 'optics', arSymbol: 'ب / ٢ب', enSymbol: 'F / 2F', nameAr: 'البؤرة ومركز التكور البصري', nameEn: 'Focal Point & Center 2F', unitAr: 'سم', unitEn: 'cm' },
  { category: 'optics', arSymbol: 'جسم / صورة', enSymbol: 'Object / Image', nameAr: 'الجسم والصورة المتكونة', nameEn: 'Optical Object & Image', unitAr: 'سم', unitEn: 'cm' },
  { category: 'optics', arSymbol: 'ن', enSymbol: 'n', nameAr: 'معامل الانكسار الضوئي', nameEn: 'Refractive Index', unitAr: '—', unitEn: '—' },
  { category: 'em', arSymbol: '× / •', enSymbol: 'B (in/out)', nameAr: 'كثافة الفيض المغناطيسي (للداخل/للخارج)', nameEn: 'Magnetic Flux Density B', unitAr: 'تسلا', unitEn: 'T' },
];

const SYMBOL_AR_TO_EN: Array<[RegExp, string]> = [
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ق\.د\.ك(?![\u0621-\u064A\u0671-\u06D3_])/g, 'EMF'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ثابت\s+ك(?![\u0621-\u064A\u0671-\u06D3_])/g, 'k'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ثابت(?![\u0621-\u064A\u0671-\u06D3_])/g, 'k'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])رد\s+الفعل(?![\u0621-\u064A\u0671-\u06D3_])/g, 'N'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ق_سحب(?![\u0621-\u064A\u0671-\u06D3_])/g, 'F_pull'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])م_حمل(?![\u0621-\u064A\u0671-\u06D3_])/g, 'RL'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])م_م(?![\u0621-\u064A\u0671-\u06D3_])/g, 'Rv'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])م_د(?![\u0621-\u064A\u0671-\u06D3_])/g, 'r'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])مصباح(?![\u0621-\u064A\u0671-\u06D3_])/g, 'Lamp'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])أميتر(?![\u0621-\u064A\u0671-\u06D3_])/g, 'A'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])فولتميتر(?![\u0621-\u064A\u0671-\u06D3_])/g, 'V'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])جلفانو(?![\u0621-\u064A\u0671-\u06D3_])/g, 'G'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])مفتاح(?![\u0621-\u064A\u0671-\u06D3_])/g, 'K'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])مكثف(?![\u0621-\u064A\u0671-\u06D3_])/g, 'C'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ملف(?![\u0621-\u064A\u0671-\u06D3_])/g, 'L'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])متردد(?![\u0621-\u064A\u0671-\u06D3_])/g, 'AC'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])جسم(?![\u0621-\u064A\u0671-\u06D3_])/g, 'Object'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])صورة\s+تقديرية(?![\u0621-\u064A\u0671-\u06D3_])/g, 'Virtual Image'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])صورة(?![\u0621-\u064A\u0671-\u06D3_])/g, 'Image'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])٢ب(?![\u0621-\u064A\u0671-\u06D3_])/g, '2F'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ع_س(?![\u0621-\u064A\u0671-\u06D3_])/g, 'vx'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ع_ص(?![\u0621-\u064A\u0671-\u06D3_])/g, 'vy'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])بط(?=[٠-٩0-9]|\s|$|=)/g, 'EMF'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])مك(?=[٠-٩0-9]|\s|$|=)/g, 'C'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])م(?=[٠-٩0-9]|\s|$|=)/g, 'R'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ث(?=[٠-٩0-9]|\s|$|=)/g, 'L'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ح(?=[٠-٩0-9]|\s|$|=)/g, 'K'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ت(?=[٠-٩0-9]|\s|$|=)/g, 'I'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ق(?=[٠-٩0-9]|\s|$|=)/g, 'F'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ك(?=[٠-٩0-9]|\s|$|=)/g, 'm'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])و(?=[٠-٩0-9]|\s|$|=)/g, 'W'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ش(?=[٠-٩0-9]|\s|$|=)/g, 'T'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ب(?=[٠-٩0-9]|\s|$|=)/g, 'F'],
  [/(?<![\u0621-\u064A\u0671-\u06D3_])ن(?=[٠-٩0-9]|\s|$|=)/g, 'n'],
];

const SYMBOL_EN_TO_AR: Array<[RegExp, string]> = [
  [/\bEMF\b/g, 'ق.د.ك'],
  [/\bVirtual Image\b/gi, 'صورة تقديرية'],
  [/\bObject\b/gi, 'جسم'],
  [/\bImage\b/gi, 'صورة'],
  [/\bLamp\b/gi, 'مصباح'],
  [/\bF_pull\b/gi, 'ق_سحب'],
  [/\bRL\b/g, 'م_حمل'],
  [/\bRv\b/g, 'م_م'],
  [/\bAC\b/g, 'متردد'],
  [/\b2F\b/g, '٢ب'],
  [/\bvx\b/gi, 'ع_س'],
  [/\bvy\b/gi, 'ع_ص'],
  [/(?<![A-Za-z0-9_])r(?![A-Za-z0-9_])/g, 'م_د'],
  [/(?<![A-Za-z0-9_])k(?![A-Za-z0-9_])/g, 'ثابت ك'],
  [/(?<![A-Za-z0-9_])R(?=[0-9٠-٩]|\s|$|=)/g, 'م'],
  [/(?<![A-Za-z0-9_])V(?=[0-9٠-٩]|\s|$|=)/g, 'ج'],
  [/(?<![A-Za-z0-9_])C(?=[0-9٠-٩]|\s|$|=)/g, 'مكثف'],
  [/(?<![A-Za-z0-9_])L(?=[0-9٠-٩]|\s|$|=)/g, 'ملف'],
  [/(?<![A-Za-z0-9_])(?:S|K)(?=[0-9٠-٩]|\s|$|=)/g, 'مفتاح'],
  [/(?<![A-Za-z0-9_])I(?=[0-9٠-٩]|\s|$|=)/g, 'ت'],
  [/(?<![A-Za-z0-9_])F(?=[0-9٠-٩]|\s|$|=)/g, 'ق'],
  [/(?<![A-Za-z0-9_])m(?=[0-9٠-٩]|\s|$|=)/g, 'ك'],
  [/(?<![A-Za-z0-9_])W(?=[0-9٠-٩]|\s|$|=)/g, 'و'],
  [/(?<![A-Za-z0-9_])T(?=[0-9٠-٩]|\s|$|=)/g, 'ش'],
  [/(?<![A-Za-z0-9_])n(?=[0-9٠-٩]|\s|$|=)/g, 'ن'],
];

function localizeTextSymbol(text: string | undefined, targetMode: GeometryNumeralMode): string | undefined {
  if (!text) return text;
  let out = text;
  if (targetMode === 'arabic_indic') {
    for (const [rx, rep] of SYMBOL_EN_TO_AR) out = out.replace(rx, rep);
    out = toArabicIndic(out);
  } else {
    for (const [rx, rep] of SYMBOL_AR_TO_EN) out = out.replace(rx, rep);
    out = toWesternDigits(out);
  }
  return out;
}

export function localizeElementLabel(
  label: string | undefined,
  kind: PhysicsElementKind,
  targetMode: GeometryNumeralMode
): string | undefined {
  if (!label) return label;
  const trimmed = label.trim();
  const isAr = targetMode === 'arabic_indic';
  const formatDigits = (s: string) => (isAr ? toArabicIndic(s) : toWesternDigits(s));

  if (kind === 'voltmeter') {
    const m = trimmed.match(/^(?:V|فولتميتر|بط|ج|ف)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'فولتميتر' : 'V'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'ammeter') {
    const m = trimmed.match(/^(?:A|أميتر)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'أميتر' : 'A'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'galvanometer') {
    const m = trimmed.match(/^(?:G|جلفانو|جلفانومتر)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'جلفانو' : 'G'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'switch_open' || kind === 'switch_closed') {
    const m = trimmed.match(/^(?:S|K|ح|مفتاح)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'مفتاح' : 'K'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'battery') {
    const m = trimmed.match(/^(?:بط|ق\.د\.ك|EMF|VB|V_B|V)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'ق.د.ك' : 'EMF'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'capacitor') {
    const m = trimmed.match(/^(?:مك|مكثف|C)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'مكثف' : 'C'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'inductor') {
    const m = trimmed.match(/^(?:ث|ملف|L)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'ملف' : 'L'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }
  if (kind === 'ac_source') {
    const m = trimmed.match(/^(?:متردد|مصدر|AC|V_ac)\s*([0-9٠-٩]*)$/i);
    if (m) return `${isAr ? 'متردد' : 'AC'}${m[1] ? (isAr ? ' ' : '') + formatDigits(m[1]) : ''}`;
  }

  return localizeTextSymbol(label, targetMode);
}

export function localizePhysicsScene(scene: PhysicsScene, targetMode: GeometryNumeralMode): PhysicsScene {
  return {
    ...clonePhysicsScene(scene),
    numeralMode: targetMode,
    nodes: scene.nodes.map((n) => ({
      ...n,
      label: n.label ? localizeTextSymbol(n.label, targetMode) : undefined,
    })),
    elements: scene.elements.map((e) => ({
      ...e,
      label: e.label ? localizeElementLabel(e.label, e.kind, targetMode) : undefined,
      arrowLabel: e.arrowLabel ? localizeTextSymbol(e.arrowLabel, targetMode) : undefined,
      unit: e.unit ? translatePhysicsUnit(e.unit, targetMode) : undefined,
    })),
    annotations: scene.annotations.map((a) => ({
      ...a,
      text: localizeTextSymbol(a.text, targetMode) || a.text,
    })),
  };
}

export function snapPhysicsCoord(val: number, step = 20): number {
  return Math.round(val / step) * step;
}

export function snapPhysicsPointOrtho(
  origin: { x: number; y: number },
  target: { x: number; y: number },
  gridStep = 20
): { x: number; y: number } {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return { x: origin.x, y: origin.y };
  const angleRad = Math.atan2(dy, dx);
  const octant = Math.round(angleRad / (Math.PI / 4)) * (Math.PI / 4);
  const rawX = origin.x + Math.cos(octant) * dist;
  const rawY = origin.y + Math.sin(octant) * dist;
  return {
    x: snapPhysicsCoord(rawX, gridStep),
    y: snapPhysicsCoord(rawY, gridStep),
  };
}

export interface PhysicsTextBoxMetrics {
  lines: string[];
  lineHeight: number;
  padX: number;
  padY: number;
  boxW: number;
  boxH: number;
}

export function computePhysicsTextBoxMetrics(
  text: string,
  fontSize = 12,
  padding = 8
): PhysicsTextBoxMetrics {
  const rawLines = String(text || '')
    .replace(/\r/g, '')
    .split('\n');
  const lines = rawLines.length > 0 ? rawLines : [''];
  const lineHeight = Math.round(fontSize * 1.42);
  let maxCharUnits = 1;
  for (const line of lines) {
    let units = 0;
    for (const ch of line) {
      units += /[\u0600-\u06FF\u0750-\u077F]/.test(ch) ? 0.68 : /[A-ZMW@]/.test(ch) ? 0.72 : 0.56;
    }
    if (units > maxCharUnits) maxCharUnits = units;
  }
  const padX = Math.max(4, padding + 2);
  const padY = Math.max(3, Math.round(padding * 0.7));
  const boxW = Math.max(38, Math.ceil(maxCharUnits * fontSize) + padX * 2);
  const boxH = Math.max(lineHeight + padY * 2, lines.length * lineHeight + padY * 2);
  return { lines, lineHeight, padX, padY, boxW, boxH };
}

export interface PhysicsStampBlock {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  domain: PhysicsDomain;
}

export const PHYSICS_STAMP_BLOCKS: PhysicsStampBlock[] = [
  {
    id: 'battery_switch_leg',
    titleAr: 'بطارية + مفتاح',
    titleEn: 'Battery + Switch Leg',
    descAr: 'فرع تغذية بجهد ١٢ فولت ومفتاح مغلق',
    descEn: '12V source leg with closed switch',
    domain: 'dc_circuits',
  },
  {
    id: 'parallel_resistor_pair',
    titleAr: 'مقاومتان توازي',
    titleEn: 'Parallel Resistor Pair',
    descAr: 'عقدتا توصيل مع مقاومتين متوازيتين',
    descEn: 'Two parallel resistors between split nodes',
    domain: 'dc_circuits',
  },
  {
    id: 'series_divider',
    titleAr: 'مجزئ جهد (مقاومتان)',
    titleEn: 'Voltage Divider',
    descAr: 'مقاومتان متتاليتان بنقطة منتصف قياس',
    descEn: 'Series pair with middle tap node',
    domain: 'dc_circuits',
  },
  {
    id: 'opposing_forces_mass',
    titleAr: 'كتلة وقوتان متعاكستان',
    titleEn: 'Mass + Opposing Forces',
    descAr: 'صندوق كتلة مع قوتي دفع واحتكاك',
    descEn: 'Mass block with drive & friction vectors',
    domain: 'mechanics_forces',
  },
  {
    id: 'convex_lens_axis',
    titleAr: 'عدسة محدبة + محور',
    titleEn: 'Convex Lens + Axis',
    descAr: 'عدسة لامة جاهزة على محور بصري أفقي',
    descEn: 'Convex lens mounted on optical axis',
    domain: 'optics_rays',
  },
  {
    id: 'half_adder_pair',
    titleAr: 'زوج بوابتي XOR + AND',
    titleEn: 'XOR + AND Pair',
    descAr: 'وحدة جمع نصفي رقمية مع سلك ربط',
    descEn: 'Digital logic building block',
    domain: 'logic_gates',
  },
  {
    id: 'wheatstone_diamond',
    titleAr: 'قنطرة وتستون جاهزة',
    titleEn: 'Wheatstone Bridge Diamond',
    descAr: '٤ مقاومات وجلفانومتر مركزي لقياس الاتزان',
    descEn: '4-resistor bridge with central galvanometer',
    domain: 'dc_circuits',
  },
  {
    id: 'parallel_plates',
    titleAr: 'لوحا مكثف متوازيان',
    titleEn: 'Parallel Plates + E-Field',
    descAr: 'لوحان مشحونان متوازيان مع خطوط مجال منتظم',
    descEn: 'Charged parallel plates with uniform field arrows',
    domain: 'dc_circuits',
  },
  {
    id: 'inclined_pulley_pair',
    titleAr: 'بكرة وكتلتان (آتوود)',
    titleEn: 'Pulley & Hanging Masses',
    descAr: 'بكرة ثابتة تتدلى منها كتلتان بحبل',
    descEn: 'Fixed pulley with two hanging mass blocks',
    domain: 'mechanics_forces',
  },
  {
    id: 'closed_loop_frame',
    titleAr: 'إطار دائرة مغلقة جاهز',
    titleEn: 'Complete Closed DC Loop',
    descAr: 'حلقة كاملة ببطارية ومفتاح ومقاومة وأميتر جاهزة للتعديل',
    descEn: 'Ready 4-corner loop with battery, switch, resistor & ammeter',
    domain: 'dc_circuits',
  },
  {
    id: 'three_branch_parallel',
    titleAr: 'تفرّع ٣ مقاومات توازي',
    titleEn: '3-Branch Parallel Network',
    descAr: 'ثلاث مقاومات متوازية بين عقدتي تفرع واضحتين',
    descEn: 'Three parallel resistors between split junctions',
    domain: 'dc_circuits',
  },
  {
    id: 'kirchhoff_two_loop_frame',
    titleAr: 'إطار كيرشوف بحلقتين',
    titleEn: 'Kirchhoff 2-Loop Frame',
    descAr: 'شبكة من حلقتين متجاورتين وفرع أوسط مشترك',
    descEn: 'Two adjacent circuit loops sharing a center branch',
    domain: 'ac_kirchhoff_bridges',
  },
  {
    id: 'force_axes_2d',
    titleAr: 'محاور تحليل قوى (س/ص)',
    titleEn: '2D Force Axes (X/Y)',
    descAr: 'محوران متعامدان س/ص لتحليل القوى والسرعات',
    descEn: 'Orthogonal X/Y axes for vector decomposition',
    domain: 'mechanics_forces',
  },
  {
    id: 'ray_mirror_axis',
    titleAr: 'مرآة مقعرة + محور بصري',
    titleEn: 'Concave Mirror + Axis',
    descAr: 'مرآة مقعرة مثبتة على محور بصري أفقي جاهز',
    descEn: 'Concave mirror mounted on optical axis',
    domain: 'optics_rays',
  },
  {
    id: 'logic_three_gate',
    titleAr: 'بوابات AND + OR + NOT',
    titleEn: 'AND + OR → NOT Pipeline',
    descAr: 'شبكة ٣ بوابات منطقية متصلة جاهزة للتحرير',
    descEn: 'Three connected digital logic gates',
    domain: 'logic_gates',
  },
  {
    id: 'rc_series_branch',
    titleAr: 'فرع مقاومة + مكثف (RC)',
    titleEn: 'RC Series Branch',
    descAr: 'مقاومة ومكثف متصلان على التوالي لدوائر الشحن والتفريغ',
    descEn: 'Resistor and capacitor connected in series',
    domain: 'ac_kirchhoff_bridges',
  },
  {
    id: 'rlc_ac_loop',
    titleAr: 'دائرة رنين متردد RLC كاملة',
    titleEn: 'Complete AC RLC Series Loop',
    descAr: 'مصدر متردد + مقاومة + ملف حث + مكثف جاهزة لحساب المعوقة والتردد',
    descEn: 'AC source, resistor, inductor & capacitor loop',
    domain: 'ac_kirchhoff_bridges',
  },
  {
    id: 'step_down_transformer_pair',
    titleAr: 'محول كهربائي بقلب حديدي',
    titleEn: 'Iron-Core Step-Down Transformer',
    descAr: 'ملف ابتدائي وثانوي متصلان بجهد متردد وحمل مقاومة',
    descEn: 'Primary & secondary windings coupled by laminated iron core',
    domain: 'ac_kirchhoff_bridges',
  },
  {
    id: 'potentiometer_divider',
    titleAr: 'مجزئ جهد + فولتميتر قياس',
    titleEn: 'Potentiometer & Voltmeter Tap',
    descAr: 'ريوستات متغير مع مقاومة توالي وفولتميتر موازٍ جاهز',
    descEn: 'Rheostat voltage divider with parallel voltmeter branch',
    domain: 'dc_circuits',
  },
  {
    id: 'pendulum_energy',
    titleAr: 'بندول بسيط (سقف + خيط + كرة)',
    titleEn: 'Simple Pendulum Setup',
    descAr: 'نقطة تعليق وبندول مائل بزاوية لتحليل الطاقة الكامنة والحركية',
    descEn: 'Fixed suspension pivot and oscillating pendulum bob',
    domain: 'mechanics_forces',
  },
  {
    id: 'fuse_protected_branch',
    titleAr: 'فرع حماية بمنصهر + مفتاح',
    titleEn: 'Fuse + Switch Protection Leg',
    descAr: 'مصدر متصل بمنصهر أمان ومفتاح تحكم ومصباح حمل',
    descEn: 'Safety fuse in series with control switch and load lamp',
    domain: 'dc_circuits',
  },
];

export function applyPhysicsStampBlock(
  scene: PhysicsScene,
  blockId: string
): PhysicsScene {
  const next = clonePhysicsScene(scene);
  const stampIndex = next.elements.length + 1;
  const uid = (tag: string) => `st_${Date.now().toString(36)}_${stampIndex}_${tag}`;
  const isAr = next.numeralMode === 'arabic_indic';
  const offsetStep = ((next.nodes.length / 3) % 3) * 20;
  const cx = snapPhysicsCoord(270 + (offsetStep ? offsetStep - 20 : 0));
  const cy = snapPhysicsCoord(170 + (offsetStep ? offsetStep - 20 : 0));

  if (blockId === 'battery_switch_leg') {
    const n1: PhysicsNode = { id: uid('n1'), x: cx - 100, y: cy + 60, showDot: true };
    const n2: PhysicsNode = { id: uid('n2'), x: cx, y: cy + 60 };
    const n3: PhysicsNode = { id: uid('n3'), x: cx + 100, y: cy + 60, showDot: true };
    next.nodes.push(n1, n2, n3);
    next.elements.push(
      { id: uid('bat'), kind: 'battery', fromId: n1.id, toId: n2.id, label: isAr ? 'ق.د.ك' : 'EMF', value: 12, unit: isAr ? 'فولت' : 'V' },
      { id: uid('sw'), kind: 'switch_closed', fromId: n2.id, toId: n3.id, label: isAr ? 'مفتاح' : 'K' }
    );
  } else if (blockId === 'parallel_resistor_pair') {
    const nL: PhysicsNode = { id: uid('nL'), x: cx - 80, y: cy, showDot: true };
    const nR: PhysicsNode = { id: uid('nR'), x: cx + 80, y: cy, showDot: true };
    const nTL: PhysicsNode = { id: uid('nTL'), x: cx - 80, y: cy - 40 };
    const nTR: PhysicsNode = { id: uid('nTR'), x: cx + 80, y: cy - 40 };
    const nBL: PhysicsNode = { id: uid('nBL'), x: cx - 80, y: cy + 40 };
    const nBR: PhysicsNode = { id: uid('nBR'), x: cx + 80, y: cy + 40 };
    next.nodes.push(nL, nR, nTL, nTR, nBL, nBR);
    next.elements.push(
      { id: uid('w1'), kind: 'wire', fromId: nL.id, toId: nTL.id },
      { id: uid('r1'), kind: 'resistor', fromId: nTL.id, toId: nTR.id, label: isAr ? 'م١' : 'R1', value: 6, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w2'), kind: 'wire', fromId: nTR.id, toId: nR.id },
      { id: uid('w3'), kind: 'wire', fromId: nL.id, toId: nBL.id },
      { id: uid('r2'), kind: 'resistor', fromId: nBL.id, toId: nBR.id, label: isAr ? 'م٢' : 'R2', value: 12, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w4'), kind: 'wire', fromId: nBR.id, toId: nR.id }
    );
  } else if (blockId === 'series_divider') {
    const n1: PhysicsNode = { id: uid('n1'), x: cx - 100, y: cy, showDot: true };
    const n2: PhysicsNode = { id: uid('n2'), x: cx, y: cy, showDot: true, label: isAr ? 'أ' : 'A' };
    const n3: PhysicsNode = { id: uid('n3'), x: cx + 100, y: cy, showDot: true };
    next.nodes.push(n1, n2, n3);
    next.elements.push(
      { id: uid('r1'), kind: 'resistor', fromId: n1.id, toId: n2.id, label: isAr ? 'م١' : 'R1', value: 4, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('r2'), kind: 'resistor', fromId: n2.id, toId: n3.id, label: isAr ? 'م٢' : 'R2', value: 8, unit: isAr ? 'أوم' : 'Ω' }
    );
  } else if (blockId === 'opposing_forces_mass') {
    const mA: PhysicsNode = { id: uid('mA'), x: cx - 20, y: cy };
    const mB: PhysicsNode = { id: uid('mB'), x: cx + 20, y: cy };
    const fR: PhysicsNode = { id: uid('fR'), x: cx + 120, y: cy };
    const fL: PhysicsNode = { id: uid('fL'), x: cx - 100, y: cy };
    next.nodes.push(mA, mB, fR, fL);
    next.elements.push(
      { id: uid('blk'), kind: 'mass_block', fromId: mA.id, toId: mB.id, label: isAr ? 'ك' : 'm', value: 5, unit: isAr ? 'كجم' : 'kg' },
      { id: uid('v1'), kind: 'vector_force', fromId: mB.id, toId: fR.id, label: isAr ? 'ق١' : 'F1', value: 40, unit: isAr ? 'نيوتن' : 'N', color: '#1d4ed8' },
      { id: uid('v2'), kind: 'vector_force', fromId: mA.id, toId: fL.id, label: isAr ? 'ق٢' : 'F2', value: 15, unit: isAr ? 'نيوتن' : 'N', color: '#b91c1c' }
    );
  } else if (blockId === 'convex_lens_axis') {
    const axL: PhysicsNode = { id: uid('axL'), x: 60, y: cy };
    const axR: PhysicsNode = { id: uid('axR'), x: 480, y: cy };
    const lT: PhysicsNode = { id: uid('lT'), x: cx, y: cy - 80 };
    const lB: PhysicsNode = { id: uid('lB'), x: cx, y: cy + 80 };
    next.nodes.push(axL, axR, lT, lB);
    next.elements.push(
      { id: uid('ax'), kind: 'optical_axis', fromId: axL.id, toId: axR.id },
      { id: uid('ln'), kind: 'lens_convex', fromId: lT.id, toId: lB.id, label: isAr ? 'ب' : 'f', value: 12, unit: isAr ? 'سم' : 'cm', color: '#0284c7' }
    );
  } else if (blockId === 'half_adder_pair') {
    const a1: PhysicsNode = { id: uid('a1'), x: cx - 120, y: cy - 40, label: 'A' };
    const a2: PhysicsNode = { id: uid('a2'), x: cx - 20, y: cy - 40 };
    const o1: PhysicsNode = { id: uid('o1'), x: cx + 80, y: cy - 40, label: 'Sum' };
    const b1: PhysicsNode = { id: uid('b1'), x: cx - 120, y: cy + 40, label: 'B' };
    const b2: PhysicsNode = { id: uid('b2'), x: cx - 20, y: cy + 40 };
    const o2: PhysicsNode = { id: uid('o2'), x: cx + 80, y: cy + 40, label: 'Carry' };
    next.nodes.push(a1, a2, o1, b1, b2, o2);
    next.elements.push(
      { id: uid('xor'), kind: 'logic_xor', fromId: a1.id, toId: a2.id, label: 'XOR' },
      { id: uid('w1'), kind: 'wire', fromId: a2.id, toId: o1.id },
      { id: uid('and'), kind: 'logic_and', fromId: b1.id, toId: b2.id, label: 'AND' },
      { id: uid('w2'), kind: 'wire', fromId: b2.id, toId: o2.id }
    );
  } else if (blockId === 'wheatstone_diamond') {
    const nT: PhysicsNode = { id: uid('nT'), x: cx, y: cy - 80, showDot: true, label: isAr ? 'أ' : 'A' };
    const nR: PhysicsNode = { id: uid('nR'), x: cx + 100, y: cy, showDot: true, label: isAr ? 'ب' : 'B' };
    const nB: PhysicsNode = { id: uid('nB'), x: cx, y: cy + 80, showDot: true, label: isAr ? 'جـ' : 'C' };
    const nL: PhysicsNode = { id: uid('nL'), x: cx - 100, y: cy, showDot: true, label: isAr ? 'د' : 'D' };
    next.nodes.push(nT, nR, nB, nL);
    next.elements.push(
      { id: uid('r1'), kind: 'resistor', fromId: nL.id, toId: nT.id, label: isAr ? 'م١' : 'R1', value: 4, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('r2'), kind: 'resistor', fromId: nT.id, toId: nR.id, label: isAr ? 'م٢' : 'R2', value: 6, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('r3'), kind: 'resistor', fromId: nL.id, toId: nB.id, label: isAr ? 'م٣' : 'R3', value: 8, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('r4'), kind: 'resistor', fromId: nB.id, toId: nR.id, label: isAr ? 'م_س' : 'Rx', value: 12, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('g1'), kind: 'galvanometer', fromId: nT.id, toId: nB.id, label: 'G', color: '#047857' }
    );
  } else if (blockId === 'parallel_plates') {
    const tL: PhysicsNode = { id: uid('tL'), x: cx - 90, y: cy - 60 };
    const tR: PhysicsNode = { id: uid('tR'), x: cx + 90, y: cy - 60 };
    const bL: PhysicsNode = { id: uid('bL'), x: cx - 90, y: cy + 60 };
    const bR: PhysicsNode = { id: uid('bR'), x: cx + 90, y: cy + 60 };
    const e1T: PhysicsNode = { id: uid('e1T'), x: cx - 40, y: cy - 45 };
    const e1B: PhysicsNode = { id: uid('e1B'), x: cx - 40, y: cy + 45 };
    const e2T: PhysicsNode = { id: uid('e2T'), x: cx + 40, y: cy - 45 };
    const e2B: PhysicsNode = { id: uid('e2B'), x: cx + 40, y: cy + 45 };
    next.nodes.push(tL, tR, bL, bR, e1T, e1B, e2T, e2B);
    next.elements.push(
      { id: uid('pTop'), kind: 'wire', fromId: tL.id, toId: tR.id, label: '+', color: '#b91c1c' },
      { id: uid('pBot'), kind: 'wire', fromId: bL.id, toId: bR.id, label: '-', color: '#1d4ed8' },
      { id: uid('ef1'), kind: 'vector_force', fromId: e1T.id, toId: e1B.id, label: isAr ? 'مجـ' : 'E', color: '#0284c7' },
      { id: uid('ef2'), kind: 'vector_force', fromId: e2T.id, toId: e2B.id, color: '#0284c7' }
    );
  } else if (blockId === 'inclined_pulley_pair') {
    const pA: PhysicsNode = { id: uid('pA'), x: cx - 20, y: cy - 70 };
    const pB: PhysicsNode = { id: uid('pB'), x: cx + 20, y: cy - 70 };
    const lTop: PhysicsNode = { id: uid('lT'), x: cx - 20, y: cy + 20 };
    const lBot: PhysicsNode = { id: uid('lB'), x: cx - 20, y: cy + 60 };
    const rTop: PhysicsNode = { id: uid('rT'), x: cx + 20, y: cy + 40 };
    const rBot: PhysicsNode = { id: uid('rB'), x: cx + 20, y: cy + 80 };
    next.nodes.push(pA, pB, lTop, lBot, rTop, rBot);
    next.elements.push(
      { id: uid('pul'), kind: 'pulley', fromId: pA.id, toId: pB.id, label: isAr ? 'بكرة' : 'Pulley' },
      { id: uid('wL'), kind: 'wire', fromId: pA.id, toId: lTop.id },
      { id: uid('wR'), kind: 'wire', fromId: pB.id, toId: rTop.id },
      { id: uid('m1'), kind: 'mass_block', fromId: lTop.id, toId: lBot.id, label: isAr ? 'ك١' : 'm1', value: 4, unit: isAr ? 'كجم' : 'kg' },
      { id: uid('m2'), kind: 'mass_block', fromId: rTop.id, toId: rBot.id, label: isAr ? 'ك٢' : 'm2', value: 6, unit: isAr ? 'كجم' : 'kg' }
    );
  } else if (blockId === 'closed_loop_frame') {
    const n1: PhysicsNode = { id: uid('c1'), x: 130, y: 245 };
    const n2: PhysicsNode = { id: uid('c2'), x: 410, y: 245 };
    const n3: PhysicsNode = { id: uid('c3'), x: 410, y: 95 };
    const n4: PhysicsNode = { id: uid('c4'), x: 130, y: 95 };
    next.nodes.push(n1, n2, n3, n4);
    next.elements.push(
      { id: uid('bat'), kind: 'battery', fromId: n1.id, toId: n2.id, label: isAr ? 'ق.د.ك' : 'EMF', value: 12, unit: isAr ? 'فولت' : 'V' },
      { id: uid('sw'), kind: 'switch_closed', fromId: n2.id, toId: n3.id, label: isAr ? 'ح' : 'K' },
      { id: uid('res'), kind: 'resistor', fromId: n3.id, toId: n4.id, label: isAr ? 'م' : 'R', value: 6, unit: isAr ? 'أوم' : 'Ω', arrowDirection: 'forward', arrowLabel: isAr ? 'ت' : 'I' },
      { id: uid('amm'), kind: 'ammeter', fromId: n4.id, toId: n1.id, label: 'A' }
    );
  } else if (blockId === 'three_branch_parallel') {
    const nL: PhysicsNode = { id: uid('pL'), x: cx - 95, y: cy, showDot: true };
    const nR: PhysicsNode = { id: uid('pR'), x: cx + 95, y: cy, showDot: true };
    const nTL: PhysicsNode = { id: uid('pTL'), x: cx - 95, y: cy - 60 };
    const nTR: PhysicsNode = { id: uid('pTR'), x: cx + 95, y: cy - 60 };
    const nBL: PhysicsNode = { id: uid('pBL'), x: cx - 95, y: cy + 60 };
    const nBR: PhysicsNode = { id: uid('pBR'), x: cx + 95, y: cy + 60 };
    next.nodes.push(nL, nR, nTL, nTR, nBL, nBR);
    next.elements.push(
      { id: uid('w1'), kind: 'wire', fromId: nL.id, toId: nTL.id },
      { id: uid('r1'), kind: 'resistor', fromId: nTL.id, toId: nTR.id, label: isAr ? 'م١' : 'R1', value: 6, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w2'), kind: 'wire', fromId: nTR.id, toId: nR.id },
      { id: uid('r2'), kind: 'resistor', fromId: nL.id, toId: nR.id, label: isAr ? 'م٢' : 'R2', value: 4, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w3'), kind: 'wire', fromId: nL.id, toId: nBL.id },
      { id: uid('r3'), kind: 'resistor', fromId: nBL.id, toId: nBR.id, label: isAr ? 'م٣' : 'R3', value: 12, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w4'), kind: 'wire', fromId: nBR.id, toId: nR.id }
    );
  } else if (blockId === 'kirchhoff_two_loop_frame') {
    const n1: PhysicsNode = { id: uid('k1'), x: 95, y: 245 };
    const n2: PhysicsNode = { id: uid('k2'), x: 270, y: 245, showDot: true };
    const n3: PhysicsNode = { id: uid('k3'), x: 445, y: 245 };
    const n4: PhysicsNode = { id: uid('k4'), x: 445, y: 85 };
    const n5: PhysicsNode = { id: uid('k5'), x: 270, y: 85, showDot: true };
    const n6: PhysicsNode = { id: uid('k6'), x: 95, y: 85 };
    next.nodes.push(n1, n2, n3, n4, n5, n6);
    next.elements.push(
      { id: uid('b1'), kind: 'battery', fromId: n6.id, toId: n1.id, label: isAr ? 'بط١' : 'E1', value: 12, unit: isAr ? 'فولت' : 'V' },
      { id: uid('r1'), kind: 'resistor', fromId: n6.id, toId: n5.id, label: isAr ? 'م١' : 'R1', value: 4, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w1'), kind: 'wire', fromId: n1.id, toId: n2.id },
      { id: uid('r2'), kind: 'resistor', fromId: n5.id, toId: n2.id, label: isAr ? 'م٢' : 'R2', value: 6, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('r3'), kind: 'resistor', fromId: n5.id, toId: n4.id, label: isAr ? 'م٣' : 'R3', value: 3, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('b2'), kind: 'battery', fromId: n4.id, toId: n3.id, label: isAr ? 'بط٢' : 'E2', value: 9, unit: isAr ? 'فولت' : 'V' },
      { id: uid('w2'), kind: 'wire', fromId: n2.id, toId: n3.id }
    );
  } else if (blockId === 'force_axes_2d') {
    const o: PhysicsNode = { id: uid('o'), x: cx, y: cy, showDot: true };
    const px: PhysicsNode = { id: uid('px'), x: cx + 110, y: cy };
    const nx: PhysicsNode = { id: uid('nx'), x: cx - 110, y: cy };
    const py: PhysicsNode = { id: uid('py'), x: cx, y: cy - 95 };
    const ny: PhysicsNode = { id: uid('ny'), x: cx, y: cy + 95 };
    next.nodes.push(o, px, nx, py, ny);
    next.elements.push(
      { id: uid('vx'), kind: 'vector_force', fromId: o.id, toId: px.id, label: isAr ? 'ق_س' : 'Fx', color: '#1d4ed8' },
      { id: uid('vy'), kind: 'vector_force', fromId: o.id, toId: py.id, label: isAr ? 'ق_ص' : 'Fy', color: '#047857' },
      { id: uid('wx'), kind: 'wire', fromId: nx.id, toId: o.id, style: 'dashed', color: '#64748b' },
      { id: uid('wy'), kind: 'wire', fromId: o.id, toId: ny.id, style: 'dashed', color: '#64748b' }
    );
  } else if (blockId === 'ray_mirror_axis') {
    const axL: PhysicsNode = { id: uid('mL'), x: 65, y: cy };
    const axR: PhysicsNode = { id: uid('mR'), x: 475, y: cy };
    const mT: PhysicsNode = { id: uid('mT'), x: cx + 75, y: cy - 75 };
    const mB: PhysicsNode = { id: uid('mB'), x: cx + 75, y: cy + 75 };
    next.nodes.push(axL, axR, mT, mB);
    next.elements.push(
      { id: uid('ax'), kind: 'optical_axis', fromId: axL.id, toId: axR.id },
      { id: uid('mir'), kind: 'mirror_concave', fromId: mT.id, toId: mB.id, label: isAr ? 'مرآة مقعرة' : 'Concave Mirror', value: 10, unit: isAr ? 'سم' : 'cm' }
    );
  } else if (blockId === 'logic_three_gate') {
    const a1: PhysicsNode = { id: uid('a1'), x: 100, y: 115, label: 'A' };
    const a2: PhysicsNode = { id: uid('a2'), x: 205, y: 115 };
    const b1: PhysicsNode = { id: uid('b1'), x: 100, y: 215, label: 'B' };
    const b2: PhysicsNode = { id: uid('b2'), x: 205, y: 215 };
    const mid: PhysicsNode = { id: uid('mid'), x: 270, y: 165, showDot: true };
    const notEnd: PhysicsNode = { id: uid('ne'), x: 385, y: 165 };
    const out: PhysicsNode = { id: uid('out'), x: 455, y: 165, label: 'Y' };
    next.nodes.push(a1, a2, b1, b2, mid, notEnd, out);
    next.elements.push(
      { id: uid('g1'), kind: 'logic_and', fromId: a1.id, toId: a2.id, label: 'AND' },
      { id: uid('g2'), kind: 'logic_or', fromId: b1.id, toId: b2.id, label: 'OR' },
      { id: uid('w1'), kind: 'wire', fromId: a2.id, toId: mid.id },
      { id: uid('w2'), kind: 'wire', fromId: b2.id, toId: mid.id },
      { id: uid('g3'), kind: 'logic_not', fromId: mid.id, toId: notEnd.id, label: 'NOT' },
      { id: uid('w3'), kind: 'wire', fromId: notEnd.id, toId: out.id }
    );
  } else if (blockId === 'rc_series_branch') {
    const n1: PhysicsNode = { id: uid('rc1'), x: cx - 105, y: cy, showDot: true };
    const n2: PhysicsNode = { id: uid('rc2'), x: cx, y: cy };
    const n3: PhysicsNode = { id: uid('rc3'), x: cx + 105, y: cy, showDot: true };
    next.nodes.push(n1, n2, n3);
    next.elements.push(
      { id: uid('r'), kind: 'resistor', fromId: n1.id, toId: n2.id, label: isAr ? 'م' : 'R', value: 100, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('c'), kind: 'capacitor', fromId: n2.id, toId: n3.id, label: isAr ? 'مك' : 'C', value: 20, unit: isAr ? 'ميكروفاراد' : 'μF' }
    );
  } else if (blockId === 'rlc_ac_loop') {
    const n1: PhysicsNode = { id: uid('rl1'), x: 115, y: 245 };
    const n2: PhysicsNode = { id: uid('rl2'), x: 425, y: 245 };
    const n3: PhysicsNode = { id: uid('rl3'), x: 425, y: 95 };
    const n4: PhysicsNode = { id: uid('rl4'), x: 315, y: 95 };
    const n5: PhysicsNode = { id: uid('rl5'), x: 215, y: 95 };
    const n6: PhysicsNode = { id: uid('rl6'), x: 115, y: 95 };
    next.nodes.push(n1, n2, n3, n4, n5, n6);
    next.elements.push(
      { id: uid('ac'), kind: 'ac_source', fromId: n1.id, toId: n2.id, label: isAr ? 'متردد' : 'AC', value: 220, unit: isAr ? 'فولت' : 'V' },
      { id: uid('am'), kind: 'ammeter', fromId: n2.id, toId: n3.id, label: 'A' },
      { id: uid('r'), kind: 'resistor', fromId: n3.id, toId: n4.id, label: isAr ? 'م' : 'R', value: 30, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('l'), kind: 'inductor', fromId: n4.id, toId: n5.id, label: isAr ? 'ملف' : 'XL', value: 80, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('c'), kind: 'capacitor', fromId: n5.id, toId: n6.id, label: isAr ? 'مكثف' : 'XC', value: 40, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w'), kind: 'wire', fromId: n6.id, toId: n1.id }
    );
  } else if (blockId === 'step_down_transformer_pair') {
    const p1: PhysicsNode = { id: uid('p1'), x: 110, y: 100 };
    const p2: PhysicsNode = { id: uid('p2'), x: 110, y: 240 };
    const tL: PhysicsNode = { id: uid('tL'), x: 220, y: 170 };
    const tR: PhysicsNode = { id: uid('tR'), x: 320, y: 170 };
    const s1: PhysicsNode = { id: uid('s1'), x: 430, y: 100 };
    const s2: PhysicsNode = { id: uid('s2'), x: 430, y: 240 };
    next.nodes.push(p1, p2, tL, tR, s1, s2);
    next.elements.push(
      { id: uid('ac'), kind: 'ac_source', fromId: p1.id, toId: p2.id, label: isAr ? 'ج_١' : 'V_p', value: 220, unit: isAr ? 'فولت' : 'V' },
      { id: uid('w1'), kind: 'wire', fromId: p1.id, toId: tL.id },
      { id: uid('w2'), kind: 'wire', fromId: p2.id, toId: tL.id },
      { id: uid('tr'), kind: 'transformer', fromId: tL.id, toId: tR.id, label: isAr ? 'N₁:N₂ = ١٠:١' : 'N_1:N_2 = 10:1' },
      { id: uid('w3'), kind: 'wire', fromId: tR.id, toId: s1.id },
      { id: uid('w4'), kind: 'wire', fromId: tR.id, toId: s2.id },
      { id: uid('rl'), kind: 'resistor', fromId: s1.id, toId: s2.id, label: isAr ? 'م_حمل' : 'R_L', value: 11, unit: isAr ? 'أوم' : 'Ω' }
    );
  } else if (blockId === 'potentiometer_divider') {
    const n1: PhysicsNode = { id: uid('pt1'), x: cx - 110, y: cy + 30, showDot: true };
    const n2: PhysicsNode = { id: uid('pt2'), x: cx, y: cy + 30, showDot: true };
    const n3: PhysicsNode = { id: uid('pt3'), x: cx + 110, y: cy + 30, showDot: true };
    const v1: PhysicsNode = { id: uid('pv1'), x: cx, y: cy - 55 };
    const v2: PhysicsNode = { id: uid('pv2'), x: cx + 110, y: cy - 55 };
    next.nodes.push(n1, n2, n3, v1, v2);
    next.elements.push(
      { id: uid('rv'), kind: 'variable_resistor', fromId: n1.id, toId: n2.id, label: isAr ? 'م_م' : 'R_v', value: 10, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('r2'), kind: 'resistor', fromId: n2.id, toId: n3.id, label: isAr ? 'م_٢' : 'R_2', value: 20, unit: isAr ? 'أوم' : 'Ω' },
      { id: uid('w1'), kind: 'wire', fromId: n2.id, toId: v1.id },
      { id: uid('vm'), kind: 'voltmeter', fromId: v1.id, toId: v2.id, label: isAr ? 'فولتميتر' : 'V', color: '#1d4ed8' },
      { id: uid('w2'), kind: 'wire', fromId: v2.id, toId: n3.id }
    );
  } else if (blockId === 'pendulum_energy') {
    const supL: PhysicsNode = { id: uid('sL'), x: cx - 50, y: 65 };
    const piv: PhysicsNode = { id: uid('pv'), x: cx, y: 65, showDot: true };
    const supR: PhysicsNode = { id: uid('sR'), x: cx + 50, y: 65 };
    const bob: PhysicsNode = { id: uid('bb'), x: cx + 75, y: 215 };
    next.nodes.push(supL, piv, supR, bob);
    next.elements.push(
      { id: uid('ceil'), kind: 'wire', fromId: supL.id, toId: supR.id },
      { id: uid('pnd'), kind: 'pendulum', fromId: piv.id, toId: bob.id, label: isAr ? 'ل' : 'L', value: 90, unit: isAr ? 'سم' : 'cm' }
    );
  } else if (blockId === 'fuse_protected_branch') {
    const n1: PhysicsNode = { id: uid('f1'), x: cx - 120, y: cy, showDot: true };
    const n2: PhysicsNode = { id: uid('f2'), x: cx - 40, y: cy };
    const n3: PhysicsNode = { id: uid('f3'), x: cx + 40, y: cy };
    const n4: PhysicsNode = { id: uid('f4'), x: cx + 120, y: cy, showDot: true };
    next.nodes.push(n1, n2, n3, n4);
    next.elements.push(
      { id: uid('fs'), kind: 'fuse', fromId: n1.id, toId: n2.id, label: isAr ? 'منصهر' : 'Fuse', value: 5, unit: isAr ? 'أمبير' : 'A', color: '#dc2626' },
      { id: uid('sw'), kind: 'switch_closed', fromId: n2.id, toId: n3.id, label: isAr ? 'مفتاح' : 'K' },
      { id: uid('lp'), kind: 'bulb', fromId: n3.id, toId: n4.id, label: isAr ? 'مصباح' : 'Lamp', value: 60, unit: isAr ? 'وات' : 'W' }
    );
  }

  return next;
}

export function fitPhysicsSceneToCanvas(scene: PhysicsScene, pad = 44): PhysicsScene {
  if (scene.nodes.length === 0) return clonePhysicsScene(scene);
  const xs = scene.nodes.map((n) => n.x);
  const ys = scene.nodes.map((n) => n.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(40, maxX - minX);
  const spanY = Math.max(40, maxY - minY);
  const availW = scene.width - pad * 2;
  const availH = scene.height - pad * 2;
  const scale = Math.min(availW / spanX, availH / spanY, 1.35);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const targetCx = scene.width / 2;
  const targetCy = scene.height / 2;

  return {
    ...clonePhysicsScene(scene),
    nodes: scene.nodes.map((n) => ({
      ...n,
      x: Math.round(targetCx + (n.x - cx) * scale),
      y: Math.round(targetCy + (n.y - cy) * scale),
    })),
    annotations: scene.annotations.map((a) => ({
      ...a,
      x: Math.round(targetCx + (a.x - cx) * scale),
      y: Math.round(targetCy + (a.y - cy) * scale),
    })),
  };
}

// ============================================================================
// REAL-TIME PHYSICS SOLVER & TELEMETRY ENGINE (MNA DC SOLVER + OPTICS + FORCES)
// ============================================================================

export interface PhysicsSolveSummary {
  mode: 'dc_circuit' | 'ac_circuit' | 'optics' | 'mechanics' | 'logic' | 'schematic';
  validClosedCircuit?: boolean;
  equivalentResistanceOhm?: number;
  totalCurrentA?: number;
  totalVoltageV?: number;
  totalPowerW?: number;
  elementCurrents: Record<string, number>;
  elementVoltages: Record<string, number>;
  elementBreakdown?: Array<{
    id: string;
    label: string;
    kind: string;
    resistanceOhm?: number;
    currentA: number;
    voltageV: number;
    powerW: number;
  }>;
  acImpedanceOhm?: number;
  acReactanceLOhm?: number;
  acReactanceCOhm?: number;
  acPhaseDeg?: number;
  acResonanceHz?: number;
  opticsImageDistanceCm?: number;
  opticsMagnification?: number;
  opticsImageNatureAr?: string;
  opticsImageNatureEn?: string;
  netForceN?: number;
  netForceAngleDeg?: number;
  sumFxN?: number;
  sumFyN?: number;
  summaryAr: string;
  summaryEn: string;
}

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
    }
    if (Math.abs(M[pivot][col]) < 1e-11) return null;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const div = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      if (Math.abs(factor) < 1e-14) continue;
      for (let j = col; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }
  return M.map((row) => row[n]);
}

export function analyzePhysicsScene(scene: PhysicsScene): PhysicsSolveSummary {
  const elementCurrents: Record<string, number> = {};
  const elementVoltages: Record<string, number> = {};

  // 1. Force vector analyzer
  const forceVectors = scene.elements.filter((el) => el.kind === 'vector_force');
  if (scene.domain === 'mechanics_forces' && forceVectors.length > 0) {
    const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
    let sumFx = 0;
    let sumFy = 0;
    for (const fv of forceVectors) {
      const a = nodeMap.get(fv.fromId);
      const b = nodeMap.get(fv.toId);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = -(b.y - a.y); // Cartesian up is positive
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const mag = typeof fv.value === 'number' && Number.isFinite(fv.value) ? fv.value : 10;
      sumFx += mag * (dx / len);
      sumFy += mag * (dy / len);
    }
    const net = Math.hypot(sumFx, sumFy);
    const angle = ((Math.atan2(sumFy, sumFx) * 180) / Math.PI + 360) % 360;
    return {
      mode: 'mechanics',
      elementCurrents,
      elementVoltages,
      netForceN: Number(net.toFixed(2)),
      netForceAngleDeg: Number(angle.toFixed(1)),
      sumFxN: Number(sumFx.toFixed(2)),
      sumFyN: Number(sumFy.toFixed(2)),
      summaryAr: `محصلة القوى: ${toArabicIndic(net.toFixed(2))} نيوتن بزاوية ${toArabicIndic(angle.toFixed(1))}° (ΣFx=${toArabicIndic(sumFx.toFixed(1))}, ΣFy=${toArabicIndic(sumFy.toFixed(1))})`,
      summaryEn: `Net Force: ${net.toFixed(2)} N at ${angle.toFixed(1)}° (ΣFx=${sumFx.toFixed(1)} N, ΣFy=${sumFy.toFixed(1)} N)`,
    };
  }

  // 2. Geometrical optics thin-lens / mirror solver
  const lensEl = scene.elements.find(
    (e) =>
      e.kind === 'lens_convex' ||
      e.kind === 'lens_concave' ||
      e.kind === 'mirror_concave' ||
      e.kind === 'mirror_convex'
  );
  if (scene.domain === 'optics_rays' && lensEl) {
    const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
    const la = nodeMap.get(lensEl.fromId);
    const lb = nodeMap.get(lensEl.toId);
    const lensX = la && lb ? (la.x + lb.x) / 2 : 280;
    const rawF = typeof lensEl.value === 'number' && lensEl.value > 0 ? lensEl.value : 10;
    const f = lensEl.kind === 'lens_concave' || lensEl.kind === 'mirror_convex' ? -rawF : rawF;
    const objArrow = scene.elements.find((e) => e.kind === 'object_arrow');
    let dObj = typeof objArrow?.value === 'number' && objArrow.value > 0 ? objArrow.value : 0;
    if (dObj <= 0 && objArrow) {
      const oa = nodeMap.get(objArrow.fromId);
      if (oa) {
        dObj = Math.max(2, Math.round(Math.abs(lensX - oa.x) / 10));
      }
    }
    if (dObj > 0) {
      const denom = 1 / f - 1 / dObj;
      if (Math.abs(denom) < 1e-6) {
        return {
          mode: 'optics',
          elementCurrents,
          elementVoltages,
          opticsImageNatureAr: 'تتكون الصورة في ما لا نهاية (أشعة متوازية)',
          opticsImageNatureEn: 'Image forms at infinity (parallel rays)',
          summaryAr: `البعد البؤري f = ${toArabicIndic(f)} سم، الجسم عند البؤرة ← لا تتكون صورة (في اللانهاية).`,
          summaryEn: `Focal length f = ${f} cm, object at F → image forms at infinity.`,
        };
      }
      const di = 1 / denom;
      const mag = -di / dObj;
      const isReal = di > 0;
      const isUpright = mag > 0;
      const natureAr = `${isReal ? 'حقيقية' : 'تقديرية'}، ${isUpright ? 'معتدلة' : 'مقلوبة'}، ${
        Math.abs(mag) > 1.04 ? 'مكبرة' : Math.abs(mag) < 0.96 ? 'مصغرة' : 'مساوية للجسم'
      }`;
      const natureEn = `${isReal ? 'Real' : 'Virtual'}, ${isUpright ? 'Upright' : 'Inverted'}, ${
        Math.abs(mag) > 1.04 ? 'Magnified' : Math.abs(mag) < 0.96 ? 'Diminished' : 'Same Size'
      }`;
      return {
        mode: 'optics',
        elementCurrents,
        elementVoltages,
        opticsImageDistanceCm: Number(di.toFixed(2)),
        opticsMagnification: Number(mag.toFixed(2)),
        opticsImageNatureAr: natureAr,
        opticsImageNatureEn: natureEn,
        summaryAr: `f = ${toArabicIndic(f)} سم · بُعد الجسم ${toArabicIndic(dObj)} سم · بُعد الصورة ${toArabicIndic(di.toFixed(1))} سم · التكبير ${toArabicIndic(mag.toFixed(2))}× (${natureAr})`,
        summaryEn: `f = ${f} cm · do = ${dObj} cm · di = ${di.toFixed(1)} cm · M = ${mag.toFixed(2)}× (${natureEn})`,
      };
    }
  }

  // 3. Modified Nodal Analysis (MNA) DC Circuit Solver
  const batteries = scene.elements.filter((e) => e.kind === 'battery');
  const activePassive = scene.elements.filter((e) =>
    ['resistor', 'variable_resistor', 'bulb', 'wire', 'switch_closed', 'ammeter', 'galvanometer'].includes(e.kind)
  );
  if (batteries.length > 0 && activePassive.length > 0 && scene.nodes.length >= 2) {
    // Union-Find or direct MNA with tiny wire resistance
    const nodeIds = scene.nodes.map((n) => n.id);
    const groundNodeId =
      scene.elements.find((e) => e.kind === 'ground')?.fromId || batteries[0].fromId;
    const nonGroundNodes = nodeIds.filter((id) => id !== groundNodeId);
    const nodeIdxMap = new Map(nonGroundNodes.map((id, i) => [id, i]));
    const N = nonGroundNodes.length;
    const M = batteries.length;
    const size = N + M;

    if (size > 0 && size <= 64) {
      const A: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
      const b: number[] = Array(size).fill(0);

      // Tiny leakage conductance to ground on all nodes to avoid singular floating islands
      for (let i = 0; i < N; i++) {
        A[i][i] += 1e-9;
      }

      for (const el of activePassive) {
        const iFrom = nodeIdxMap.get(el.fromId);
        const iTo = nodeIdxMap.get(el.toId);
        if (iFrom === undefined && el.fromId !== groundNodeId) continue;
        if (iTo === undefined && el.toId !== groundNodeId) continue;

        let R = 1e-3;
        if (el.kind === 'resistor' || el.kind === 'variable_resistor' || el.kind === 'bulb') {
          R = typeof el.value === 'number' && el.value > 0 ? el.value : el.kind === 'bulb' ? 12 : 6;
        } else if (el.kind === 'galvanometer') {
          R = typeof el.value === 'number' && el.value > 0 ? el.value : 20;
        } else {
          R = 1e-4; // wire, switch_closed, ammeter
        }
        const g = 1 / Math.max(1e-5, R);
        if (iFrom !== undefined) A[iFrom][iFrom] += g;
        if (iTo !== undefined) A[iTo][iTo] += g;
        if (iFrom !== undefined && iTo !== undefined) {
          A[iFrom][iTo] -= g;
          A[iTo][iFrom] -= g;
        }
      }

      batteries.forEach((bat, k) => {
        const row = N + k;
        const iNeg = nodeIdxMap.get(bat.fromId);
        const iPos = nodeIdxMap.get(bat.toId);
        const V = typeof bat.value === 'number' && Number.isFinite(bat.value) ? bat.value : 12;
        if (iPos !== undefined) {
          A[iPos][row] += 1;
          A[row][iPos] += 1;
        }
        if (iNeg !== undefined) {
          A[iNeg][row] -= 1;
          A[row][iNeg] -= 1;
        }
        b[row] = V;
      });

      const sol = solveLinearSystem(A, b);
      if (sol) {
        const getV = (id: string) => {
          if (id === groundNodeId) return 0;
          const idx = nodeIdxMap.get(id);
          return idx === undefined ? 0 : sol[idx] || 0;
        };

        let totalPower = 0;
        for (const el of scene.elements) {
          const va = getV(el.fromId);
          const vb = getV(el.toId);
          const dv = va - vb;
          elementVoltages[el.id] = Number(Math.abs(dv).toFixed(3));
          if (['resistor', 'variable_resistor', 'bulb', 'galvanometer'].includes(el.kind)) {
            const R = typeof el.value === 'number' && el.value > 0 ? el.value : el.kind === 'bulb' ? 12 : 6;
            const iEl = dv / R;
            elementCurrents[el.id] = Number(Math.abs(iEl).toFixed(3));
            totalPower += iEl * dv;
          } else if (el.kind === 'wire' || el.kind === 'switch_closed' || el.kind === 'ammeter') {
            const iEl = dv / 1e-4;
            elementCurrents[el.id] = Number(Math.abs(iEl).toFixed(3));
          }
        }

        const primaryBat = batteries[0];
        const vTotal = typeof primaryBat.value === 'number' && primaryBat.value > 0 ? primaryBat.value : 12;
        const batCurrent = Math.abs(sol[N] || 0);
        const isClosed = batCurrent > 1e-4;
        const rEq = isClosed && batteries.length === 1 ? vTotal / batCurrent : undefined;
        const elementBreakdown = scene.elements
          .filter((el) => ['resistor', 'variable_resistor', 'bulb', 'galvanometer'].includes(el.kind))
          .map((el) => {
            const R = typeof el.value === 'number' && el.value > 0 ? el.value : el.kind === 'bulb' ? 12 : 6;
            const iEl = elementCurrents[el.id] || 0;
            const vEl = elementVoltages[el.id] || 0;
            return {
              id: el.id,
              label: el.label || el.kind,
              kind: el.kind,
              resistanceOhm: R,
              currentA: iEl,
              voltageV: vEl,
              powerW: Number((iEl * vEl).toFixed(3)),
            };
          });

        if (isClosed) {
          return {
            mode: 'dc_circuit',
            validClosedCircuit: true,
            equivalentResistanceOhm: rEq ? Number(rEq.toFixed(2)) : undefined,
            totalCurrentA: Number(batCurrent.toFixed(3)),
            totalVoltageV: Number(vTotal.toFixed(2)),
            totalPowerW: Number(Math.abs(totalPower).toFixed(2)),
            elementCurrents,
            elementVoltages,
            elementBreakdown,
            summaryAr: rEq
              ? `الدائرة مغلقة · المقاومة المكافئة ${toArabicIndic(rEq.toFixed(2))} أوم · التيار الكلي ${toArabicIndic(batCurrent.toFixed(2))} أمبير · القدرة ${toArabicIndic(totalPower.toFixed(2))} وات`
              : `شبكة دوائر مغلقة · تيار المصدر الأول ${toArabicIndic(batCurrent.toFixed(2))} أمبير · القدرة الكلية ${toArabicIndic(totalPower.toFixed(2))} وات`,
            summaryEn: rEq
              ? `Closed Circuit · Req = ${rEq.toFixed(2)} Ω · I_total = ${batCurrent.toFixed(2)} A · Power = ${totalPower.toFixed(2)} W`
              : `Closed Multi-Source Network · I₁ = ${batCurrent.toFixed(2)} A · Power = ${totalPower.toFixed(2)} W`,
          };
        }
        return {
          mode: 'dc_circuit',
          validClosedCircuit: false,
          totalVoltageV: Number(vTotal.toFixed(2)),
          totalCurrentA: 0,
          elementCurrents,
          elementVoltages,
          elementBreakdown,
          summaryAr: 'الدائرة مفتوحة حالياً (المفتاح مفتوح أو المسار غير مكتمل) — شدة التيار = ٠ أمبير.',
          summaryEn: 'Open Circuit (open switch or incomplete loop) — Current = 0 A.',
        };
      }
    }
  }

  // 4. AC Series RLC Impedance & Resonance Analyzer
  const acSources = scene.elements.filter((e) => e.kind === 'ac_source');
  if (acSources.length > 0) {
    const hasOpenSwitch = scene.elements.some((e) => e.kind === 'switch_open');
    const acV = typeof acSources[0].value === 'number' && acSources[0].value > 0 ? acSources[0].value : 220;
    const freqHz = 50;
    const sumR = scene.elements
      .filter((e) => e.kind === 'resistor' || e.kind === 'variable_resistor' || e.kind === 'bulb')
      .reduce((acc, el) => acc + (typeof el.value === 'number' && el.value > 0 ? el.value : 10), 0);
    let xlTotal = 0;
    let xcTotal = 0;
    let lHenry = 0;
    let cFarad = 0;
    scene.elements
      .filter((e) => e.kind === 'inductor' || e.kind === 'solenoid')
      .forEach((el) => {
        const val = typeof el.value === 'number' && el.value > 0 ? el.value : 40;
        const unit = (el.unit || '').toLowerCase();
        if (unit.includes('h') || unit.includes('هنري')) {
          const h = unit.includes('m') ? val * 1e-3 : val;
          lHenry += h;
          xlTotal += 2 * Math.PI * freqHz * h;
        } else {
          xlTotal += val;
          lHenry += val / (2 * Math.PI * freqHz);
        }
      });
    scene.elements
      .filter((e) => e.kind === 'capacitor')
      .forEach((el) => {
        const val = typeof el.value === 'number' && el.value > 0 ? el.value : 30;
        const unit = (el.unit || '').toLowerCase();
        if (unit.includes('f') || unit.includes('فاراد')) {
          const f = unit.includes('μ') || unit.includes('u') || unit.includes('ميكرو') ? val * 1e-6 : val;
          cFarad += f;
          xcTotal += 1 / (2 * Math.PI * freqHz * Math.max(1e-9, f));
        } else {
          xcTotal += val;
          cFarad += 1 / (2 * Math.PI * freqHz * Math.max(1e-3, val));
        }
      });

    const netX = xlTotal - xcTotal;
    const Z = Math.max(0.01, Math.hypot(sumR, netX));
    const iRms = hasOpenSwitch ? 0 : acV / Z;
    const phaseDeg = (Math.atan2(netX, Math.max(1e-6, sumR)) * 180) / Math.PI;
    const f0 =
      lHenry > 0 && cFarad > 0 ? 1 / (2 * Math.PI * Math.sqrt(lHenry * cFarad)) : undefined;

    return {
      mode: 'ac_circuit',
      validClosedCircuit: !hasOpenSwitch,
      totalVoltageV: Number(acV.toFixed(1)),
      totalCurrentA: Number(iRms.toFixed(3)),
      acImpedanceOhm: Number(Z.toFixed(2)),
      acReactanceLOhm: Number(xlTotal.toFixed(2)),
      acReactanceCOhm: Number(xcTotal.toFixed(2)),
      acPhaseDeg: Number(phaseDeg.toFixed(1)),
      acResonanceHz: f0 && Number.isFinite(f0) ? Number(f0.toFixed(1)) : undefined,
      elementCurrents,
      elementVoltages,
      summaryAr: hasOpenSwitch
        ? 'دائرة التيار المتردد مفتوحة حالياً (I = ٠ أمبير).'
        : `تيار متردد RLC · المعوقة الكلية Z = ${toArabicIndic(Z.toFixed(2))} أوم · التيار الفعال ${toArabicIndic(iRms.toFixed(2))} أمبير · زاوية الطور ${toArabicIndic(phaseDeg.toFixed(1))}°${
            f0 ? ` · تردد الرنين ${toArabicIndic(f0.toFixed(1))} هرتز` : ''
          }`,
      summaryEn: hasOpenSwitch
        ? 'AC circuit open (I = 0 A).'
        : `AC RLC · Z = ${Z.toFixed(2)} Ω · I_rms = ${iRms.toFixed(2)} A · φ = ${phaseDeg.toFixed(1)}°${
            f0 ? ` · f₀ = ${f0.toFixed(1)} Hz` : ''
          }`,
    };
  }

  return {
    mode: scene.domain === 'logic_gates' ? 'logic' : 'schematic',
    elementCurrents,
    elementVoltages,
    summaryAr: `مخطط فيزيائي يحتوي ${toArabicIndic(scene.elements.length)} عنصراً و${toArabicIndic(scene.nodes.length)} عقدة توصيل.`,
    summaryEn: `Physics schematic with ${scene.elements.length} components and ${scene.nodes.length} nodes.`,
  };
}

// ============================================================================
// CURRICULUM & ENGINEERING PRESETS (42+ EDITABLE SCHEMATICS ACROSS 6 DOMAINS)
// ============================================================================

export interface PhysicsPresetDefinition {
  key: string;
  domain: PhysicsDomain;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  gradeBand: 'preparatory' | 'secondary' | 'university' | 'general';
  suggestedStemAr: string;
  suggestedStemEn: string;
  suggestedModelAnswerAr: string;
  suggestedModelAnswerEn: string;
  scene: PhysicsScene;
}

function makeScene(
  presetKey: string,
  domain: PhysicsDomain,
  nodes: PhysicsNode[],
  elements: PhysicsElement[],
  annotations: PhysicsAnnotation[] = [],
  opts: Partial<PhysicsScene> = {}
): PhysicsScene {
  return {
    presetKey,
    domain,
    notationStandard: opts.notationStandard || 'iec',
    width: 540,
    height: 340,
    numeralMode: 'arabic_indic',
    showGrid: true,
    showNodeDots: opts.showNodeDots ?? false,
    showValues: opts.showValues ?? true,
    showCurrentArrows: opts.showCurrentArrows ?? true,
    nodes,
    elements,
    annotations,
  };
}

export const PHYSICS_PRESETS: PhysicsPresetDefinition[] = [
  // ---------------- 1. DC CIRCUITS & OHM'S LAW ----------------
  {
    key: 'dc_ohms_law_lab',
    domain: 'dc_circuits',
    titleAr: 'دائرة قانون أوم القياسية',
    titleEn: 'Standard Ohm’s Law Lab Circuit',
    subtitleAr: 'بطارية + مفتاح + أميتر + مقاومة + فولتميتر على التوازي',
    subtitleEn: 'Battery, switch, ammeter, resistor & parallel voltmeter',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في الدائرة الكهربائية الموضحة بالشكل المقابل، احسب قراءة كل من الأميتر والفولتميتر عند غلق المفتاح.</p>',
    suggestedStemEn: '<p>In the circuit shown below, calculate the readings of the ammeter and voltmeter when the switch is closed.</p>',
    suggestedModelAnswerAr: '<p>التيار الكلي I = V / R = 12 / 6 = 2 أمبير، وقراءة الفولتميتر تساوي 12 فولت.</p>',
    suggestedModelAnswerEn: '<p>Total current I = V / R = 12 / 6 = 2 A, and Voltmeter reading = 12 V.</p>',
    scene: makeScene(
      'dc_ohms_law_lab',
      'dc_circuits',
      [
        { id: 'n1', x: 120, y: 240 },
        { id: 'n2', x: 420, y: 240 },
        { id: 'n3', x: 420, y: 100 },
        { id: 'n4', x: 120, y: 100 },
        { id: 'n5', x: 200, y: 100, showDot: true },
        { id: 'n6', x: 340, y: 100, showDot: true },
        { id: 'n7', x: 200, y: 48 },
        { id: 'n8', x: 340, y: 48 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'switch_closed', fromId: 'n2', toId: 'n3', label: 'مفتاح' },
        { id: 'e3', kind: 'wire', fromId: 'n3', toId: 'n6', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'e4', kind: 'resistor', fromId: 'n6', toId: 'n5', label: 'م', value: 6, unit: 'أوم' },
        { id: 'e5', kind: 'ammeter', fromId: 'n5', toId: 'n4', label: 'أميتر' },
        { id: 'e6', kind: 'wire', fromId: 'n4', toId: 'n1' },
        { id: 'e7', kind: 'wire', fromId: 'n5', toId: 'n7' },
        { id: 'e8', kind: 'voltmeter', fromId: 'n7', toId: 'n8', label: 'فولتميتر', flip: true },
        { id: 'e9', kind: 'wire', fromId: 'n8', toId: 'n6' },
      ]
    ),
  },
  {
    key: 'dc_series_two_resistors',
    domain: 'dc_circuits',
    titleAr: 'توصيل مقاومتين على التوالي',
    titleEn: 'Two Resistors in Series',
    subtitleAr: 'حساب المقاومة المكافئة وتجزئة الجهد الكهربائي',
    subtitleEn: 'Equivalent resistance and voltage division',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>احسب المقاومة المكافئة للدائرة وشدة التيار المار في كل مقاومة، ثم أوجد فرق الجهد عبر المقاومة م١.</p>',
    suggestedStemEn: '<p>Find the equivalent resistance, total current, and voltage drop across R1.</p>',
    suggestedModelAnswerAr: '<p>م_مكافئة = 4 + 8 = 12 أوم، شدة التيار = 24 / 12 = 2 أمبير، فرق الجهد عبر م١ = 2 × 4 = 8 فولت.</p>',
    suggestedModelAnswerEn: '<p>Req = 4 + 8 = 12 Ω, I = 24 / 12 = 2 A, V1 = 2 × 4 = 8 V.</p>',
    scene: makeScene(
      'dc_series_two_resistors',
      'dc_circuits',
      [
        { id: 'n1', x: 120, y: 240 },
        { id: 'n2', x: 420, y: 240 },
        { id: 'n3', x: 420, y: 100 },
        { id: 'n4', x: 270, y: 100 },
        { id: 'n5', x: 120, y: 100 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 24, unit: 'فولت' },
        { id: 'e2', kind: 'ammeter', fromId: 'n2', toId: 'n3', label: 'أميتر', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'e3', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م٢', value: 8, unit: 'أوم' },
        { id: 'e4', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م١', value: 4, unit: 'أوم' },
        { id: 'e5', kind: 'wire', fromId: 'n5', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'dc_parallel_two_branches',
    domain: 'dc_circuits',
    titleAr: 'توصيل مقاومتين على التوازي',
    titleEn: 'Parallel Two-Branch Circuit',
    subtitleAr: 'تجزئة التيار في الأفرع المتوازية مع أميتر رئيسي',
    subtitleEn: 'Current division across two parallel branches',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في الدائرة المقابلة، احسب المقاومة المكافئة الكلية وشدة التيار المار في كل فرع.</p>',
    suggestedStemEn: '<p>Calculate the total equivalent resistance and the current flowing through each branch.</p>',
    suggestedModelAnswerAr: '<p>1/م = 1/6 + 1/3 = 1/2 ← م = 2 أوم، ت_كلي = 12 / 2 = 6 أمبير (ت١=2A، ت٢=4A).</p>',
    suggestedModelAnswerEn: '<p>Req = (6×3)/(6+3) = 2 Ω, I_total = 6 A (I1 = 2 A, I2 = 4 A).</p>',
    scene: makeScene(
      'dc_parallel_two_branches',
      'dc_circuits',
      [
        { id: 'n1', x: 120, y: 260 },
        { id: 'n2', x: 420, y: 260 },
        { id: 'n3', x: 420, y: 120, showDot: true },
        { id: 'n4', x: 120, y: 120, showDot: true },
        { id: 'n5', x: 420, y: 185, showDot: true },
        { id: 'n6', x: 120, y: 185, showDot: true },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'ammeter', fromId: 'n2', toId: 'n5', label: 'أميتر', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'e3', kind: 'wire', fromId: 'n5', toId: 'n3' },
        { id: 'e4', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م١', value: 6, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت١' },
        { id: 'e5', kind: 'resistor', fromId: 'n5', toId: 'n6', label: 'م٢', value: 3, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت٢' },
        { id: 'e6', kind: 'wire', fromId: 'n4', toId: 'n6' },
        { id: 'e7', kind: 'wire', fromId: 'n6', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'dc_mixed_series_parallel',
    domain: 'dc_circuits',
    titleAr: 'دائرة مركبة (توالي + توازي)',
    titleEn: 'Mixed Series-Parallel Network',
    subtitleAr: 'مقاومة توالي مدمجة مع فرعين على التوازي',
    subtitleEn: 'Series resistor combined with parallel pair',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أوجد المقاومة المكافئة للدائرة الكهربائية المقابلة ثم احسب القدرة المستهلكة الكلية.</p>',
    suggestedStemEn: '<p>Determine the total equivalent resistance and total power dissipated in the circuit.</p>',
    suggestedModelAnswerAr: '<p>توازي (12 // 6) = 4 أوم + 2 أوم توالي = 6 أوم؛ التيار = 18 / 6 = 3 أمبير؛ القدرة = 54 وات.</p>',
    suggestedModelAnswerEn: '<p>Parallel (12 // 6) = 4 Ω + 2 Ω = 6 Ω; I = 18/6 = 3 A; P = 54 W.</p>',
    scene: makeScene(
      'dc_mixed_series_parallel',
      'dc_circuits',
      [
        { id: 'n1', x: 100, y: 260 },
        { id: 'n2', x: 440, y: 260 },
        { id: 'n3', x: 440, y: 120 },
        { id: 'n4', x: 340, y: 120, showDot: true },
        { id: 'n5', x: 180, y: 120, showDot: true },
        { id: 'n6', x: 100, y: 120 },
        { id: 'n7', x: 340, y: 65 },
        { id: 'n8', x: 180, y: 65 },
        { id: 'n9', x: 340, y: 175 },
        { id: 'n10', x: 180, y: 175 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 18, unit: 'فولت' },
        { id: 'e2', kind: 'wire', fromId: 'n2', toId: 'n3', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'e3', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م١', value: 2, unit: 'أوم' },
        { id: 'e4', kind: 'wire', fromId: 'n4', toId: 'n7' },
        { id: 'e5', kind: 'resistor', fromId: 'n7', toId: 'n8', label: 'م٢', value: 12, unit: 'أوم' },
        { id: 'e6', kind: 'wire', fromId: 'n8', toId: 'n5' },
        { id: 'e7', kind: 'wire', fromId: 'n4', toId: 'n9' },
        { id: 'e8', kind: 'resistor', fromId: 'n9', toId: 'n10', label: 'م٣', value: 6, unit: 'أوم' },
        { id: 'e9', kind: 'wire', fromId: 'n10', toId: 'n5' },
        { id: 'e10', kind: 'wire', fromId: 'n5', toId: 'n6' },
        { id: 'e11', kind: 'wire', fromId: 'n6', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'dc_rheostat_divider',
    domain: 'dc_circuits',
    titleAr: 'دائرة المقاومة المتغيرة (الريوستات)',
    titleEn: 'Rheostat / Variable Resistor Control',
    subtitleAr: 'تحكم شدة الإضاءة والتيار بتغيير موضع الزالق',
    subtitleEn: 'Controlling bulb brightness with variable resistance',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ماذا يحدث لإضاءة المصباح عند تحريك زالق المقاومة المتغيرة لزيادة الجزء المأخوذ منها؟ فسر إجابتك.</p>',
    suggestedStemEn: '<p>What happens to the bulb brightness when the rheostat resistance increases? Explain.</p>',
    suggestedModelAnswerAr: '<p>تقل إضاءة المصباح لأن المقاومة الكلية للدائرة تزداد فيقل شدة التيار الكهربائي المار به.</p>',
    suggestedModelAnswerEn: '<p>Brightness decreases because total resistance increases and circuit current decreases.</p>',
    scene: makeScene(
      'dc_rheostat_divider',
      'dc_circuits',
      [
        { id: 'n1', x: 120, y: 240 },
        { id: 'n2', x: 420, y: 240 },
        { id: 'n3', x: 420, y: 100 },
        { id: 'n4', x: 270, y: 100 },
        { id: 'n5', x: 120, y: 100 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'switch_closed', fromId: 'n2', toId: 'n3', label: 'مفتاح' },
        { id: 'e3', kind: 'variable_resistor', fromId: 'n3', toId: 'n4', label: 'م_م', value: 10, unit: 'أوم' },
        { id: 'e4', kind: 'bulb', fromId: 'n4', toId: 'n5', label: 'مصباح', value: 6, unit: 'أوم' },
        { id: 'e5', kind: 'ammeter', fromId: 'n5', toId: 'n1', label: 'أميتر' },
      ]
    ),
  },
  {
    key: 'dc_internal_resistance',
    domain: 'dc_circuits',
    titleAr: 'القوة الدافعة والمقاومة الداخلية',
    titleEn: 'EMF & Internal Resistance Circuit',
    subtitleAr: 'بطارية بمقاومة داخلية r متصلة بمفتاح وفولتميتر',
    subtitleEn: 'Cell internal resistance measurement via terminal voltmeter',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>بطارية قوتها الدافعة الكهربائية 12 فولت ومقاومتها الداخلية 1 أوم، احسب قراءة الفولتميتر عند غلق المفتاح.</p>',
    suggestedStemEn: '<p>Given EMF = 12 V and internal resistance r = 1 Ω, find the voltmeter reading when closed.</p>',
    suggestedModelAnswerAr: '<p>I = 12 / (5 + 1) = 2 أمبير، V = VB - I·r = 12 - 2(1) = 10 فولت.</p>',
    suggestedModelAnswerEn: '<p>I = 12 / (5 + 1) = 2 A, terminal V = 12 - 2(1) = 10 V.</p>',
    scene: makeScene(
      'dc_internal_resistance',
      'dc_circuits',
      [
        { id: 'n1', x: 140, y: 240, showDot: true },
        { id: 'n2', x: 260, y: 240 },
        { id: 'n3', x: 390, y: 240, showDot: true },
        { id: 'n4', x: 390, y: 100 },
        { id: 'n5', x: 140, y: 100 },
        { id: 'n6', x: 140, y: 295 },
        { id: 'n7', x: 390, y: 295 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'resistor', fromId: 'n2', toId: 'n3', label: 'م_د', value: 1, unit: 'أوم' },
        { id: 'e3', kind: 'switch_closed', fromId: 'n3', toId: 'n4', label: 'مفتاح' },
        { id: 'e4', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م', value: 5, unit: 'أوم' },
        { id: 'e5', kind: 'ammeter', fromId: 'n5', toId: 'n1', label: 'أميتر' },
        { id: 'e6', kind: 'wire', fromId: 'n1', toId: 'n6' },
        { id: 'e7', kind: 'voltmeter', fromId: 'n6', toId: 'n7', label: 'فولتميتر' },
        { id: 'e8', kind: 'wire', fromId: 'n7', toId: 'n3' },
      ]
    ),
  },
  {
    key: 'dc_lamp_switch_puzzle',
    domain: 'dc_circuits',
    titleAr: 'لغز المصابيح والمفاتيح المتعددة',
    titleEn: 'Multi-Lamp & Switch Logic Puzzle',
    subtitleAr: '٣ مصابيح ومفتاح فرعي لتحليل تغيّر الإضاءة',
    subtitleEn: 'Three bulbs with branch switch brightness puzzle',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أياً من المصابيح يضيء عند فتح المفتاح، وما التغير في إضاءة المصباح ١ عند غلقه؟</p>',
    suggestedStemEn: '<p>Which bulbs stay lit when the switch is open, and what happens to Bulb 1 when it closes?</p>',
    suggestedModelAnswerAr: '<p>عند الفتح يضيء المصباحان ١ و ٢؛ وعند الغلق تقل المقاومة المكافئة فيزداد التيار الكلي وتزداد إضاءة المصباح ١.</p>',
    suggestedModelAnswerEn: '<p>When open, Bulbs 1 & 2 glow; closing K drops Req, increasing total current and Bulb 1 brightness.</p>',
    scene: makeScene(
      'dc_lamp_switch_puzzle',
      'dc_circuits',
      [
        { id: 'n1', x: 100, y: 250 },
        { id: 'n2', x: 440, y: 250 },
        { id: 'n3', x: 440, y: 120, showDot: true },
        { id: 'n4', x: 250, y: 120, showDot: true },
        { id: 'n5', x: 100, y: 120 },
        { id: 'n6', x: 440, y: 185 },
        { id: 'n7', x: 345, y: 185 },
        { id: 'n8', x: 250, y: 185 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'wire', fromId: 'n2', toId: 'n6' },
        { id: 'e3', kind: 'wire', fromId: 'n6', toId: 'n3' },
        { id: 'e4', kind: 'bulb', fromId: 'n3', toId: 'n4', label: 'مصباح ٢', value: 6, unit: 'أوم' },
        { id: 'e5', kind: 'bulb', fromId: 'n4', toId: 'n5', label: 'مصباح ١', value: 6, unit: 'أوم' },
        { id: 'e6', kind: 'wire', fromId: 'n5', toId: 'n1' },
        { id: 'e7', kind: 'switch_open', fromId: 'n6', toId: 'n7', label: 'مفتاح', color: '#dc2626' },
        { id: 'e8', kind: 'bulb', fromId: 'n7', toId: 'n8', label: 'مصباح ٣', value: 6, unit: 'أوم' },
        { id: 'e9', kind: 'wire', fromId: 'n8', toId: 'n4' },
      ]
    ),
  },

  // ---------------- 2. KIRCHHOFF, BRIDGES & AC/RLC ----------------
  {
    key: 'kirchhoff_two_loop',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'شبكة كيرشوف ذات حلقتين',
    titleEn: 'Two-Loop Kirchhoff Network',
    subtitleAr: 'بطاريتان و ٣ مقاومات بحساب تيارات الأفرع',
    subtitleEn: 'Two voltage sources and three resistors for KCL/KVL',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>بتطبيق قانوني كيرشوف على الدائرة الموضحة، احسب شدة التيارات الثلاثة ت١، ت٢، ت٣.</p>',
    suggestedStemEn: '<p>Using Kirchhoff’s Current and Voltage Laws, solve for branch currents I1, I2, and I3.</p>',
    suggestedModelAnswerAr: '<p>بتطبيق ت١ + ت٢ = ت٣ ومعادلتي المسارين المغلقين يتم إيجاد قيم التيارات الثلاثة بالصورة الجبرية.</p>',
    suggestedModelAnswerEn: '<p>Apply KCL (I1 + I2 = I3) and KVL around the left and right loops to solve simultaneously.</p>',
    scene: makeScene(
      'kirchhoff_two_loop',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 90, y: 260 },
        { id: 'n2', x: 270, y: 260, showDot: true },
        { id: 'n3', x: 450, y: 260 },
        { id: 'n4', x: 90, y: 90 },
        { id: 'n5', x: 270, y: 90, showDot: true },
        { id: 'n6', x: 450, y: 90 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n4', label: 'ق.د.ك ١', value: 14, unit: 'فولت', color: '#1d4ed8' },
        { id: 'e2', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م١', value: 4, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت١', color: '#1d4ed8' },
        { id: 'e3', kind: 'resistor', fromId: 'n5', toId: 'n2', label: 'م٣', value: 6, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت٣', color: '#047857' },
        { id: 'e4', kind: 'wire', fromId: 'n2', toId: 'n1' },
        { id: 'e5', kind: 'resistor', fromId: 'n6', toId: 'n5', label: 'م٢', value: 2, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت٢', color: '#dc2626' },
        { id: 'e6', kind: 'battery', fromId: 'n3', toId: 'n6', label: 'ق.د.ك ٢', value: 10, unit: 'فولت', color: '#dc2626' },
        { id: 'e7', kind: 'wire', fromId: 'n3', toId: 'n2' },
      ],
      [
        { id: 'a1', x: 180, y: 175, text: 'المسار (١) ↻', style: 'badge' },
        { id: 'a2', x: 360, y: 175, text: 'المسار (٢) ↺', style: 'badge' },
      ]
    ),
  },
  {
    key: 'wheatstone_bridge',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'قنطرة ويتستون المتزنة',
    titleEn: 'Wheatstone Bridge Network',
    subtitleAr: '٤ مقاومات مع جلفانوميتر مركزي ومصدر جهد',
    subtitleEn: '4-resistor bridge with central galvanometer',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا انعدم انحراف مؤشر الجلفانوميتر في قنطرة ويتستون المقابلة، فاحسب قيمة المقاومة المجهولة م٤.</p>',
    suggestedStemEn: '<p>If the galvanometer reads zero current (balanced bridge), determine unknown resistor R4.</p>',
    suggestedModelAnswerAr: '<p>عند الاتزان: م١ / م٢ = م٣ / م٤ ← 4 / 8 = 6 / م٤ ← م٤ = 12 أوم.</p>',
    suggestedModelAnswerEn: '<p>At balance: R1/R2 = R3/R4 → 4/8 = 6/R4 → R4 = 12 Ω.</p>',
    scene: makeScene(
      'wheatstone_bridge',
      'ac_kirchhoff_bridges',
      [
        { id: 'nL', x: 130, y: 170, showDot: true },
        { id: 'nT', x: 270, y: 70, showDot: true },
        { id: 'nR', x: 410, y: 170, showDot: true },
        { id: 'nB', x: 270, y: 270, showDot: true },
        { id: 'nBL', x: 130, y: 310 },
        { id: 'nBR', x: 410, y: 310 },
      ],
      [
        { id: 'e1', kind: 'resistor', fromId: 'nL', toId: 'nT', label: 'م١', value: 4, unit: 'أوم' },
        { id: 'e2', kind: 'resistor', fromId: 'nT', toId: 'nR', label: 'م٢', value: 8, unit: 'أوم' },
        { id: 'e3', kind: 'resistor', fromId: 'nL', toId: 'nB', label: 'م٣', value: 6, unit: 'أوم' },
        { id: 'e4', kind: 'resistor', fromId: 'nB', toId: 'nR', label: 'م٤', value: 12, unit: 'أوم' },
        { id: 'e5', kind: 'galvanometer', fromId: 'nT', toId: 'nB', label: 'جلفانو', color: '#047857' },
        { id: 'e6', kind: 'wire', fromId: 'nL', toId: 'nBL' },
        { id: 'e7', kind: 'battery', fromId: 'nBL', toId: 'nBR', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e8', kind: 'wire', fromId: 'nBR', toId: 'nR' },
      ]
    ),
  },
  {
    key: 'rc_charging_circuit',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة شحن المكثف (RC)',
    titleEn: 'RC Charging Loop',
    subtitleAr: 'مقاومة ومكثف على التوالي لحساب الثابت الزمني τ',
    subtitleEn: 'Resistor-Capacitor time constant circuit',
    gradeBand: 'university',
    suggestedStemAr: '<p>احسب الثابت الزمني (τ = R·C) لدائرة الشحن الموضحة، وأقصى شحنة يكتسبها المكثف.</p>',
    suggestedStemEn: '<p>Calculate the time constant τ = R·C and the maximum charge stored on the capacitor.</p>',
    suggestedModelAnswerAr: '<p>الشحنة العظمى Q_max = C · V = 20 μF × 12 V = 240 μC.</p>',
    suggestedModelAnswerEn: '<p>Max charge Q = C·V = 20 μF × 12 V = 240 μC.</p>',
    scene: makeScene(
      'rc_charging_circuit',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 130, y: 240 },
        { id: 'n2', x: 410, y: 240 },
        { id: 'n3', x: 410, y: 100 },
        { id: 'n4', x: 270, y: 100 },
        { id: 'n5', x: 130, y: 100 },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'switch_closed', fromId: 'n2', toId: 'n3', label: 'مفتاح' },
        { id: 'e3', kind: 'capacitor', fromId: 'n3', toId: 'n4', label: 'مكثف', value: 20, unit: 'ميكروفاراد' },
        { id: 'e4', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م', value: 500, unit: 'أوم' },
        { id: 'e5', kind: 'wire', fromId: 'n5', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'ac_rlc_series',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة رنين متردد (RLC)',
    titleEn: 'Series RLC AC Resonance Circuit',
    subtitleAr: 'مصدر متردد + مقاومة + ملف حث + مكثف + أميتر حراري',
    subtitleEn: 'AC source with R, L, and C in series',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في دائرة RLC المتصلة بمصدر تيار متردد موضحة بالشكل، احسب المعاوقة الكلية Z عند حالة الرنين.</p>',
    suggestedStemEn: '<p>In the series RLC AC circuit shown, find total impedance Z at resonance.</p>',
    suggestedModelAnswerAr: '<p>عند الرنين تتساوى المفاعلة الحثية مع السعوية (XL = XC) فتكون المعاوقة الكلية Z = R = 30 أوم.</p>',
    suggestedModelAnswerEn: '<p>At resonance XL = XC, so total impedance Z = R = 30 Ω.</p>',
    scene: makeScene(
      'ac_rlc_series',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 110, y: 240 },
        { id: 'n2', x: 430, y: 240 },
        { id: 'n3', x: 430, y: 100 },
        { id: 'n4', x: 325, y: 100 },
        { id: 'n5', x: 215, y: 100 },
        { id: 'n6', x: 110, y: 100 },
      ],
      [
        { id: 'e1', kind: 'ac_source', fromId: 'n1', toId: 'n2', label: 'متردد', value: 220, unit: 'فولت' },
        { id: 'e2', kind: 'ammeter', fromId: 'n2', toId: 'n3', label: 'أميتر' },
        { id: 'e3', kind: 'capacitor', fromId: 'n3', toId: 'n4', label: 'مكثف', value: 40, unit: 'ميكروفاراد' },
        { id: 'e4', kind: 'inductor', fromId: 'n4', toId: 'n5', label: 'ملف', value: 0.2, unit: 'هنري' },
        { id: 'e5', kind: 'resistor', fromId: 'n5', toId: 'n6', label: 'م', value: 30, unit: 'أوم' },
        { id: 'e6', kind: 'wire', fromId: 'n6', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'diode_half_wave',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة تقويم نصف موجي بالوصلة الثنائية',
    titleEn: 'Half-Wave Diode Rectifier Circuit',
    subtitleAr: 'توصيل أمامي/عكسي للدايود مع مقاومة الحمل',
    subtitleEn: 'AC supply, PN junction diode & load resistor',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اشرح كيف تعمل الوصلة الثنائية في الدائرة المقابلة على تقويم التيار المتردد تقويماً نصف موجي.</p>',
    suggestedStemEn: '<p>Explain how the PN-junction diode produces half-wave rectification across resistor R.</p>',
    suggestedModelAnswerAr: '<p>تمرر الوصلة الثنائية نصف الدورة الموجب فقط (توصيل أمامي) وتمنع نصف الدورة السالب (توصيل عكسي).</p>',
    suggestedModelAnswerEn: '<p>The diode conducts during the positive half-cycle (forward bias) and blocks the negative half-cycle.</p>',
    scene: makeScene(
      'diode_half_wave',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 120, y: 240 },
        { id: 'n2', x: 420, y: 240 },
        { id: 'n3', x: 420, y: 100 },
        { id: 'n4', x: 120, y: 100 },
      ],
      [
        { id: 'e1', kind: 'ac_source', fromId: 'n1', toId: 'n4', label: 'متردد', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'diode', fromId: 'n4', toId: 'n3', label: 'D' },
        { id: 'e3', kind: 'resistor', fromId: 'n3', toId: 'n2', label: 'م_حمل', value: 100, unit: 'أوم' },
        { id: 'e4', kind: 'wire', fromId: 'n2', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'capacitor_parallel_bank',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'توصيل المكثفات على التوازي',
    titleEn: 'Parallel Capacitors Bank',
    subtitleAr: 'حساب السعة المكافئة والشحنة على كل مكثف',
    subtitleEn: 'Equivalent capacitance and stored charge calculation',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب السعة المكافئة للمكثفين المتصلين على التوازي ثم أوجد الشحنة الكلية المخزنة.</p>',
    suggestedStemEn: '<p>Calculate total capacitance C_eq and total electric charge stored on the bank.</p>',
    suggestedModelAnswerAr: '<p>السعة الكلية = 4 + 6 = 10 ميكروفاراد، الشحنة الكلية Q = 10 × 12 = 120 ميكروكولوم.</p>',
    suggestedModelAnswerEn: '<p>C_eq = 4 + 6 = 10 μF, total Q = 10 × 12 = 120 μC.</p>',
    scene: makeScene(
      'capacitor_parallel_bank',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 120, y: 250 },
        { id: 'n2', x: 420, y: 250 },
        { id: 'n3', x: 420, y: 100, showDot: true },
        { id: 'n4', x: 120, y: 100, showDot: true },
        { id: 'n5', x: 420, y: 175, showDot: true },
        { id: 'n6', x: 120, y: 175, showDot: true },
      ],
      [
        { id: 'e1', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'e2', kind: 'wire', fromId: 'n2', toId: 'n5' },
        { id: 'e3', kind: 'wire', fromId: 'n5', toId: 'n3' },
        { id: 'e4', kind: 'capacitor', fromId: 'n3', toId: 'n4', label: 'مكثف ١', value: 4, unit: 'ميكروفاراد' },
        { id: 'e5', kind: 'capacitor', fromId: 'n5', toId: 'n6', label: 'مكثف ٢', value: 6, unit: 'ميكروفاراد' },
        { id: 'e6', kind: 'wire', fromId: 'n4', toId: 'n6' },
        { id: 'e7', kind: 'wire', fromId: 'n6', toId: 'n1' },
      ]
    ),
  },

  // ---------------- 3. DIGITAL LOGIC GATES ----------------
  {
    key: 'logic_and_or_not_combo',
    domain: 'logic_gates',
    titleAr: 'دائرة بوابات منطقية مركبة (AND + NOT + OR)',
    titleEn: 'Combinational Logic (AND + NOT + OR)',
    subtitleAr: 'تحليل الخرج المنطقي وبناء جدول التحقق',
    subtitleEn: 'Evaluate output Y and construct the truth table',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أوجد قيمة الخرج النهائي (Y) في الدائرة المنطقية المقابلة عندما تكون المدخلات A=1, B=1, C=0.</p>',
    suggestedStemEn: '<p>Find the final boolean output Y for inputs A=1, B=1, C=0.</p>',
    suggestedModelAnswerAr: '<p>خرج بوابة AND هو 1، وخرج NOT(C) هو 1، إذن خرج بوابة OR النهائي Y = 1.</p>',
    suggestedModelAnswerEn: '<p>AND output = 1, NOT(C) = 1, therefore OR output Y = 1.</p>',
    scene: makeScene(
      'logic_and_or_not_combo',
      'logic_gates',
      [
        { id: 'inA', x: 70, y: 100, label: 'A' },
        { id: 'inB', x: 70, y: 140, label: 'B' },
        { id: 'g1L', x: 150, y: 120 },
        { id: 'g1R', x: 240, y: 120 },
        { id: 'inC', x: 70, y: 230, label: 'C' },
        { id: 'g2L', x: 150, y: 230 },
        { id: 'g2R', x: 240, y: 230 },
        { id: 'g3L', x: 320, y: 175 },
        { id: 'g3R', x: 410, y: 175 },
        { id: 'outY', x: 470, y: 175, label: 'Y' },
      ],
      [
        { id: 'w1', kind: 'wire', fromId: 'inA', toId: 'g1L' },
        { id: 'w2', kind: 'wire', fromId: 'inB', toId: 'g1L' },
        { id: 'g1', kind: 'logic_and', fromId: 'g1L', toId: 'g1R', label: 'AND' },
        { id: 'w3', kind: 'wire', fromId: 'inC', toId: 'g2L' },
        { id: 'g2', kind: 'logic_not', fromId: 'g2L', toId: 'g2R', label: 'NOT' },
        { id: 'w4', kind: 'wire', fromId: 'g1R', toId: 'g3L' },
        { id: 'w5', kind: 'wire', fromId: 'g2R', toId: 'g3L' },
        { id: 'g3', kind: 'logic_or', fromId: 'g3L', toId: 'g3R', label: 'OR' },
        { id: 'w6', kind: 'wire', fromId: 'g3R', toId: 'outY' },
      ],
      [{ id: 'a1', x: 270, y: 46, text: 'Y = (A · B) + C̅', style: 'formula' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'logic_half_adder',
    domain: 'logic_gates',
    titleAr: 'دائرة الجامع النصفي (Half Adder)',
    titleEn: 'Half Adder (XOR + AND)',
    subtitleAr: 'حساب خانتي الجمع (Sum) والحمل (Carry)',
    subtitleEn: 'Sum and Carry binary addition gates',
    gradeBand: 'university',
    suggestedStemAr: '<p>أكمل جدول التحقق لدائرة الجامع النصفي الموضحة لحساب قيمتي المجموع (S) والمحمول (C).</p>',
    suggestedStemEn: '<p>Complete the truth table for Sum (S) and Carry (C) in the Half Adder circuit.</p>',
    suggestedModelAnswerAr: '<p>S = A ⊕ B ، و C = A · B.</p>',
    suggestedModelAnswerEn: '<p>S = A ⊕ B, and C = A · B.</p>',
    scene: makeScene(
      'logic_half_adder',
      'logic_gates',
      [
        { id: 'inA', x: 80, y: 110, label: 'A' },
        { id: 'inB', x: 80, y: 220, label: 'B' },
        { id: 'jx1', x: 160, y: 110, showDot: true },
        { id: 'jx2', x: 160, y: 220, showDot: true },
        { id: 'gXorL', x: 220, y: 120 },
        { id: 'gXorR', x: 330, y: 120 },
        { id: 'gAndL', x: 220, y: 220 },
        { id: 'gAndR', x: 330, y: 220 },
        { id: 'outS', x: 450, y: 120, label: 'Sum' },
        { id: 'outC', x: 450, y: 220, label: 'Carry' },
      ],
      [
        { id: 'w1', kind: 'wire', fromId: 'inA', toId: 'jx1' },
        { id: 'w2', kind: 'wire', fromId: 'inB', toId: 'jx2' },
        { id: 'w3', kind: 'wire', fromId: 'jx1', toId: 'gXorL' },
        { id: 'w4', kind: 'wire', fromId: 'jx2', toId: 'gXorL' },
        { id: 'w5', kind: 'wire', fromId: 'jx1', toId: 'gAndL' },
        { id: 'w6', kind: 'wire', fromId: 'jx2', toId: 'gAndL' },
        { id: 'gx', kind: 'logic_xor', fromId: 'gXorL', toId: 'gXorR', label: 'XOR' },
        { id: 'ga', kind: 'logic_and', fromId: 'gAndL', toId: 'gAndR', label: 'AND' },
        { id: 'w7', kind: 'wire', fromId: 'gXorR', toId: 'outS' },
        { id: 'w8', kind: 'wire', fromId: 'gAndR', toId: 'outC' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'logic_nand_nor_pair',
    domain: 'logic_gates',
    titleAr: 'البوابات العالمية (NAND و NOR)',
    titleEn: 'Universal Gates (NAND & NOR)',
    subtitleAr: 'مقارنة بوابتي نفي الضرب ونفي الجمع المنطقي',
    subtitleEn: 'NAND fed into NOR boolean output analysis',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدد قيمة الخرج Y للدائرة المكونة من بوابتين NAND و NOR عند المدخلات A=0, B=1, C=0.</p>',
    suggestedStemEn: '<p>Evaluate output Y of the NAND + NOR network when A=0, B=1, C=0.</p>',
    suggestedModelAnswerAr: '<p>NAND(0,1) = 1؛ ثم NOR(1,0) = 0.</p>',
    suggestedModelAnswerEn: '<p>NAND(0,1) = 1; then NOR(1,0) = 0.</p>',
    scene: makeScene(
      'logic_nand_nor_pair',
      'logic_gates',
      [
        { id: 'inA', x: 80, y: 110, label: 'A' },
        { id: 'inB', x: 80, y: 165, label: 'B' },
        { id: 'g1L', x: 165, y: 138 },
        { id: 'g1R', x: 265, y: 138 },
        { id: 'inC', x: 80, y: 245, label: 'C' },
        { id: 'g2L', x: 315, y: 195 },
        { id: 'g2R', x: 415, y: 195 },
        { id: 'outY', x: 475, y: 195, label: 'Y' },
      ],
      [
        { id: 'w1', kind: 'wire', fromId: 'inA', toId: 'g1L' },
        { id: 'w2', kind: 'wire', fromId: 'inB', toId: 'g1L' },
        { id: 'g1', kind: 'logic_nand', fromId: 'g1L', toId: 'g1R', label: 'NAND' },
        { id: 'w3', kind: 'wire', fromId: 'g1R', toId: 'g2L' },
        { id: 'w4', kind: 'wire', fromId: 'inC', toId: 'g2L' },
        { id: 'g2', kind: 'logic_nor', fromId: 'g2L', toId: 'g2R', label: 'NOR' },
        { id: 'w5', kind: 'wire', fromId: 'g2R', toId: 'outY' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },

  // ---------------- 4. GEOMETRICAL OPTICS & RAYS ----------------
  {
    key: 'optics_convex_lens_beyond_2f',
    domain: 'optics_rays',
    titleAr: 'عدسة محدبة — جسم أبعد من ضعف البعد البؤري',
    titleEn: 'Convex Lens (Object Beyond 2F)',
    subtitleAr: 'تكوّن صورة حقيقية مقلوبة مصغرة بين ب و ٢ب',
    subtitleEn: 'Real, inverted, diminished image between F and 2F',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>أكمل تتبع الأشعة في الشكل المقابل واذكر صفات الصورة المتكونة بالعدسة المحدبة.</p>',
    suggestedStemEn: '<p>Describe the position and properties of the image formed by the converging lens.</p>',
    suggestedModelAnswerAr: '<p>تتكون الصورة بين (ب) و (٢ب) وتكون حقيقية، مقلوبة، مصغرة.</p>',
    suggestedModelAnswerEn: '<p>Image forms between F and 2F: real, inverted, and diminished.</p>',
    scene: makeScene(
      'optics_convex_lens_beyond_2f',
      'optics_rays',
      [
        { id: 'axL', x: 35, y: 175 },
        { id: 'axR', x: 505, y: 175 },
        { id: 'lenT', x: 270, y: 60 },
        { id: 'lenB', x: 270, y: 290 },
        { id: 'objB', x: 100, y: 175 },
        { id: 'objT', x: 100, y: 105 },
        { id: 'lenM', x: 270, y: 105 },
        { id: 'lenC', x: 270, y: 175 },
        { id: 'imgB', x: 382, y: 175 },
        { id: 'imgT', x: 382, y: 220 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'lens', kind: 'lens_convex', fromId: 'lenT', toId: 'lenB', value: 10, unit: 'سم' },
        { id: 'obj', kind: 'object_arrow', fromId: 'objB', toId: 'objT', label: 'جسم', value: 17, unit: 'سم' },
        { id: 'r1a', kind: 'ray_incident', fromId: 'objT', toId: 'lenM' },
        { id: 'r1b', kind: 'ray_incident', fromId: 'lenM', toId: 'imgT' },
        { id: 'r2', kind: 'ray_incident', fromId: 'objT', toId: 'imgT' },
        { id: 'img', kind: 'image_arrow', fromId: 'imgB', toId: 'imgT', label: 'صورة' },
      ],
      [
        { id: 'f1', x: 200, y: 194, text: 'ب' },
        { id: 'f2', x: 130, y: 194, text: '٢ب' },
        { id: 'f3', x: 340, y: 194, text: 'ب' },
        { id: 'f4', x: 410, y: 194, text: '٢ب' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_convex_lens_virtual',
    domain: 'optics_rays',
    titleAr: 'عدسة محدبة — جسم على مسافة أقل من البعد البؤري',
    titleEn: 'Convex Lens Magnifier (d_o < F)',
    subtitleAr: 'عدسة مكبرة تُكوّن صورة تقديرية معتدلة مكبرة',
    subtitleEn: 'Virtual, upright, magnified image on same side',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>علل: تُستخدم العدسة المحدبة كعدسة مكبرة عندما يوضع الجسم على بُعد أقل من بعدها البؤري.</p>',
    suggestedStemEn: '<p>Explain why a convex lens acts as a magnifier when the object is inside focal point F.</p>',
    suggestedModelAnswerAr: '<p>لأن الأشعة تنفذ متفرقة فتتلاقى امتداداتها خلف الجسم لتكوّن صورة تقديرية معتدلة مكبرة.</p>',
    suggestedModelAnswerEn: '<p>Refracted rays diverge and their virtual extensions meet behind the object to form an enlarged upright image.</p>',
    scene: makeScene(
      'optics_convex_lens_virtual',
      'optics_rays',
      [
        { id: 'axL', x: 35, y: 195 },
        { id: 'axR', x: 505, y: 195 },
        { id: 'lenT', x: 310, y: 75 },
        { id: 'lenB', x: 310, y: 310 },
        { id: 'objB', x: 245, y: 195 },
        { id: 'objT', x: 245, y: 145 },
        { id: 'lenM', x: 310, y: 145 },
        { id: 'farF', x: 455, y: 245 },
        { id: 'farC', x: 430, y: 287 },
        { id: 'imgB', x: 145, y: 195 },
        { id: 'imgT', x: 145, y: 70 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'lens', kind: 'lens_convex', fromId: 'lenT', toId: 'lenB', value: 12, unit: 'سم' },
        { id: 'obj', kind: 'object_arrow', fromId: 'objB', toId: 'objT', label: 'جسم', value: 6.5, unit: 'سم' },
        { id: 'img', kind: 'image_arrow', fromId: 'imgB', toId: 'imgT', label: 'صورة تقديرية', style: 'dashed' },
        { id: 'r1a', kind: 'ray_incident', fromId: 'objT', toId: 'lenM' },
        { id: 'r1b', kind: 'ray_incident', fromId: 'lenM', toId: 'farF' },
        { id: 'r2', kind: 'ray_incident', fromId: 'objT', toId: 'farC' },
        { id: 'v1', kind: 'ray_virtual', fromId: 'lenM', toId: 'imgT' },
        { id: 'v2', kind: 'ray_virtual', fromId: 'objT', toId: 'imgT' },
      ],
      [
        { id: 'f1', x: 190, y: 214, text: 'ب' },
        { id: 'f2', x: 430, y: 214, text: 'ب' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_concave_lens_diverging',
    domain: 'optics_rays',
    titleAr: 'عدسة مقعرة مفرقة للأشعة',
    titleEn: 'Concave Diverging Lens Diagram',
    subtitleAr: 'تكوين صورة تقديرية معتدلة مصغرة دائماً',
    subtitleEn: 'Always virtual, upright, diminished image',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>اذكر صفات الصورة المتكونة بواسطة العدسة المقعرة في الشكل المقابل وأين تقع.</p>',
    suggestedStemEn: '<p>State the characteristics and location of the image formed by the concave lens.</p>',
    suggestedModelAnswerAr: '<p>صورة تقديرية، معتدلة، مصغرة، تقع أمام العدسة في نفس جهة الجسم.</p>',
    suggestedModelAnswerEn: '<p>Virtual, upright, diminished image located on the same side as the object.</p>',
    scene: makeScene(
      'optics_concave_lens_diverging',
      'optics_rays',
      [
        { id: 'axL', x: 40, y: 185 },
        { id: 'axR', x: 500, y: 185 },
        { id: 'lenT', x: 290, y: 70 },
        { id: 'lenB', x: 290, y: 300 },
        { id: 'objB', x: 140, y: 185 },
        { id: 'objT', x: 140, y: 105 },
        { id: 'lenM', x: 290, y: 105 },
        { id: 'fL', x: 190, y: 185 },
        { id: 'outR1', x: 440, y: 65 },
        { id: 'outR2', x: 440, y: 265 },
        { id: 'imgB', x: 215, y: 185 },
        { id: 'imgT', x: 215, y: 145 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'lens', kind: 'lens_concave', fromId: 'lenT', toId: 'lenB', value: 10, unit: 'سم' },
        { id: 'obj', kind: 'object_arrow', fromId: 'objB', toId: 'objT', label: 'جسم', value: 15, unit: 'سم' },
        { id: 'img', kind: 'image_arrow', fromId: 'imgB', toId: 'imgT', label: 'صورة', style: 'dashed' },
        { id: 'r1', kind: 'ray_incident', fromId: 'objT', toId: 'lenM' },
        { id: 'r1d', kind: 'ray_incident', fromId: 'lenM', toId: 'outR1' },
        { id: 'v1', kind: 'ray_virtual', fromId: 'lenM', toId: 'fL' },
        { id: 'r2', kind: 'ray_incident', fromId: 'objT', toId: 'outR2' },
      ],
      [{ id: 'fl1', x: 190, y: 204, text: 'ب' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_concave_mirror_real',
    domain: 'optics_rays',
    titleAr: 'مرآة مقعرة — جسم بين البؤرة ومركز التكور',
    titleEn: 'Concave Mirror (Object Between F and C)',
    subtitleAr: 'انكسار وانعكاس الأشعة لتكوين صورة حقيقية مكبرة',
    subtitleEn: 'Real inverted magnified image beyond center C',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>وضح بالرسم وبيانات المحور الأصلي صفات الصورة المتكونة لجسم موضوع بين ب و م أمام مرآة مقعرة.</p>',
    suggestedStemEn: '<p>Describe the real image formed when an object is placed between F and C of a concave mirror.</p>',
    suggestedModelAnswerAr: '<p>تتكون الصورة أبعد من مركز التكور (م) وتكون حقيقية، مقلوبة، مكبرة.</p>',
    suggestedModelAnswerEn: '<p>Image forms beyond C: real, inverted, and magnified.</p>',
    scene: makeScene(
      'optics_concave_mirror_real',
      'optics_rays',
      [
        { id: 'axL', x: 40, y: 170 },
        { id: 'axR', x: 460, y: 170 },
        { id: 'mirT', x: 430, y: 65 },
        { id: 'mirB', x: 430, y: 275 },
        { id: 'objB', x: 280, y: 170 },
        { id: 'objT', x: 280, y: 120 },
        { id: 'mirHit', x: 430, y: 120 },
        { id: 'imgB', x: 135, y: 170 },
        { id: 'imgT', x: 135, y: 265 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'mir', kind: 'mirror_concave', fromId: 'mirT', toId: 'mirB', value: 9, unit: 'سم' },
        { id: 'obj', kind: 'object_arrow', fromId: 'objB', toId: 'objT', label: 'جسم', value: 15, unit: 'سم' },
        { id: 'img', kind: 'image_arrow', fromId: 'imgB', toId: 'imgT', label: 'صورة' },
        { id: 'r1a', kind: 'ray_incident', fromId: 'objT', toId: 'mirHit' },
        { id: 'r1b', kind: 'ray_incident', fromId: 'mirHit', toId: 'imgT' },
      ],
      [
        { id: 'f1', x: 340, y: 188, text: 'ب' },
        { id: 'c1', x: 230, y: 188, text: 'م' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_glass_prism_refraction',
    domain: 'optics_rays',
    titleAr: 'انكسار الضوء في المنشور الثلاثي',
    titleEn: 'Triangular Glass Prism Refraction',
    subtitleAr: 'تحليل مسار الشعاع الساقط والمنكسر والخارج وزاوية الانحراف',
    subtitleEn: 'Incident, refracted & emergent rays through prism',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب زاوية الانحراف الكلية للشعاع الضوئي الساقط على المنشور الثلاثي الموضح بالشكل.</p>',
    suggestedStemEn: '<p>Determine the total angle of deviation for the light ray passing through the prism.</p>',
    suggestedModelAnswerAr: '<p>زاوية الانحراف α = (φ₁ + θ₂) - A.</p>',
    suggestedModelAnswerEn: '<p>Angle of deviation D = (i1 + e) - A.</p>',
    scene: makeScene(
      'optics_glass_prism_refraction',
      'optics_rays',
      [
        { id: 'pT', x: 270, y: 70 },
        { id: 'pB', x: 270, y: 270 },
        { id: 'rayIn', x: 80, y: 205 },
        { id: 'hit1', x: 208, y: 175 },
        { id: 'hit2', x: 330, y: 170 },
        { id: 'rayOut', x: 460, y: 235 },
      ],
      [
        { id: 'pr', kind: 'prism', fromId: 'pT', toId: 'pB', label: 'A=60°' },
        { id: 'r1', kind: 'ray_incident', fromId: 'rayIn', toId: 'hit1' },
        { id: 'r2', kind: 'ray_incident', fromId: 'hit1', toId: 'hit2' },
        { id: 'r3', kind: 'ray_incident', fromId: 'hit2', toId: 'rayOut' },
      ],
      [
        { id: 't1', x: 135, y: 175, text: 'شعاع ساقط' },
        { id: 't2', x: 405, y: 185, text: 'شعاع خارج' },
      ],
      { showCurrentArrows: false }
    ),
  },

  // ---------------- 5. MECHANICS & FORCES ----------------
  {
    key: 'mech_inclined_plane_fbd',
    domain: 'mechanics_forces',
    titleAr: 'مخطط الجسم الحر على مستوى مائل',
    titleEn: 'Inclined Plane Free-Body Diagram',
    subtitleAr: 'تحليل الوزن وقوة رد الفعل العمودي والاحتكاك',
    subtitleEn: 'Weight, normal force, friction & applied force on ramp',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>جسم كتلته 5 كجم موضوع على مستوى مائل أملس يميل بزاوية 30° على الأفقي، احسب عجلته على المستوى.</p>',
    suggestedStemEn: '<p>A 5 kg block rests on a smooth 30° incline. Calculate its acceleration down the slope.</p>',
    suggestedModelAnswerAr: '<p>a = g · sin(30°) = 10 × 0.5 = 5 م/ث².</p>',
    suggestedModelAnswerEn: '<p>a = g · sin(30°) = 10 × 0.5 = 5 m/s².</p>',
    scene: makeScene(
      'mech_inclined_plane_fbd',
      'mechanics_forces',
      [
        { id: 'rL', x: 100, y: 270 },
        { id: 'rR', x: 440, y: 270 },
        { id: 'mA', x: 265, y: 188 },
        { id: 'mB', x: 315, y: 162 },
        { id: 'c', x: 290, y: 175 },
        { id: 'wEnd', x: 290, y: 280 },
        { id: 'nEnd', x: 245, y: 95 },
        { id: 'fEnd', x: 380, y: 128 },
      ],
      [
        { id: 'ramp', kind: 'inclined_plane', fromId: 'rL', toId: 'rR', value: 30, unit: '°' },
        { id: 'mass', kind: 'mass_block', fromId: 'mA', toId: 'mB', label: 'ك', value: 5, unit: 'كجم' },
        { id: 'fW', kind: 'vector_force', fromId: 'c', toId: 'wEnd', label: 'و = ك·جـ', value: 50, unit: 'نيوتن', color: '#b91c1c' },
        { id: 'fN', kind: 'vector_force', fromId: 'c', toId: 'nEnd', label: 'رد الفعل', value: 43.3, unit: 'نيوتن', color: '#1d4ed8' },
        { id: 'fF', kind: 'vector_force', fromId: 'c', toId: 'fEnd', label: 'ق_سحب', value: 30, unit: 'نيوتن', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_atwood_pulley',
    domain: 'mechanics_forces',
    titleAr: 'آلة أتوود (بكرة ملساء وكتلتان)',
    titleEn: 'Atwood Machine (Pulley & Two Masses)',
    subtitleAr: 'حساب عجلة المجموعة وقوة الشد في الحبل',
    subtitleEn: 'Compute system acceleration and rope tension',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كتلتان 6 كجم و 4 كجم تتدليان من طرفي حبل يمر على بكرة ملساء مهملة الكتلة، احسب عجلة المجموعة والشد.</p>',
    suggestedStemEn: '<p>Two masses (6 kg and 4 kg) hang over a frictionless pulley. Find acceleration and tension.</p>',
    suggestedModelAnswerAr: '<p>a = (6 - 4)/(6 + 4) × 10 = 2 م/ث²، والشد T = 48 نيوتن.</p>',
    suggestedModelAnswerEn: '<p>a = (6 - 4)/(6 + 4) × 10 = 2 m/s², Tension T = 48 N.</p>',
    scene: makeScene(
      'mech_atwood_pulley',
      'mechanics_forces',
      [
        { id: 'top', x: 270, y: 40 },
        { id: 'pul', x: 270, y: 95 },
        { id: 'lTop', x: 235, y: 95 },
        { id: 'rTop', x: 305, y: 95 },
        { id: 'm1T', x: 235, y: 195 },
        { id: 'm1B', x: 235, y: 245 },
        { id: 'm2T', x: 305, y: 235 },
        { id: 'm2B', x: 305, y: 285 },
      ],
      [
        { id: 'ceil', kind: 'wire', fromId: 'top', toId: 'pul' },
        { id: 'p', kind: 'pulley', fromId: 'top', toId: 'pul', label: 'بكرة ملساء' },
        { id: 'rope1', kind: 'wire', fromId: 'lTop', toId: 'm1T' },
        { id: 'rope2', kind: 'wire', fromId: 'rTop', toId: 'm2T' },
        { id: 'mass1', kind: 'mass_block', fromId: 'm1T', toId: 'm1B', label: 'ك١', value: 4, unit: 'كجم' },
        { id: 'mass2', kind: 'mass_block', fromId: 'm2T', toId: 'm2B', label: 'ك٢', value: 6, unit: 'كجم' },
      ],
      [
        { id: 'tL', x: 190, y: 145, text: 'ش' },
        { id: 'tR', x: 350, y: 145, text: 'ش' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_hookes_spring',
    domain: 'mechanics_forces',
    titleAr: 'قانون هوك (زنبرك وكتلة معلقة)',
    titleEn: 'Hooke’s Law Vertical Spring',
    subtitleAr: 'حساب الاستطالة وثابت الزنبرك وطاقة الوضع المرونية',
    subtitleEn: 'Spring constant k, extension x & elastic potential energy',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>عُلّقت كتلة 2 كجم في زنبرك ثابت مرونته 200 نيوتن/م، احسب مقدار الاستطالة عند الاتزان.</p>',
    suggestedStemEn: '<p>A 2 kg mass stretches a vertical spring with k = 200 N/m. Find the equilibrium extension.</p>',
    suggestedModelAnswerAr: '<p>F = k · Δx ← 20 = 200 · Δx ← Δx = 0.1 م = 10 سم.</p>',
    suggestedModelAnswerEn: '<p>F = k · Δx → 20 = 200 · Δx → Δx = 0.1 m = 10 cm.</p>',
    scene: makeScene(
      'mech_hookes_spring',
      'mechanics_forces',
      [
        { id: 'cL', x: 190, y: 60 },
        { id: 'cR', x: 350, y: 60 },
        { id: 'sTop', x: 270, y: 60 },
        { id: 'sBot', x: 270, y: 190 },
        { id: 'mB', x: 270, y: 245 },
        { id: 'fDn', x: 270, y: 310 },
      ],
      [
        { id: 'ceil', kind: 'wire', fromId: 'cL', toId: 'cR' },
        { id: 'spr', kind: 'spring', fromId: 'sTop', toId: 'sBot', label: 'ثابت ك', value: 200, unit: 'نيوتن/م', labelDx: 0, labelDy: 0 },
        { id: 'blk', kind: 'mass_block', fromId: 'sBot', toId: 'mB', label: 'ك', value: 2, unit: 'كجم' },
        { id: 'vec', kind: 'vector_force', fromId: 'mB', toId: 'fDn', label: 'و', value: 20, unit: 'نيوتن', color: '#b91c1c', labelDx: 0, labelDy: 0 },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_resultant_vectors',
    domain: 'mechanics_forces',
    titleAr: 'محصلة قوى متلاقية في نقطة',
    titleEn: 'Concurrent Force Vectors Resultant',
    subtitleAr: 'تحليل القوى إلى مركبتين أفقية ورأسية وحساب المحصلة',
    subtitleEn: 'Vector resolution and net resultant magnitude/angle',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ثلاث قوى متلاقية تؤثر في جسم عند نقطة الأصل كما بالشكل، احسب مقدار واتجاه القوة المحصلة.</p>',
    suggestedStemEn: '<p>Three concurrent forces act on a body as shown. Calculate the magnitude and angle of the resultant.</p>',
    suggestedModelAnswerAr: '<p>نحلل كل قوة إلى مركبتي س و ص ثم نحسب √(ΣFx² + ΣFy²).</p>',
    suggestedModelAnswerEn: '<p>Resolve into x and y components, then compute |F_net| = √(ΣFx² + ΣFy²).</p>',
    scene: makeScene(
      'mech_resultant_vectors',
      'mechanics_forces',
      [
        { id: 'o', x: 240, y: 200, showDot: true },
        { id: 'f1', x: 400, y: 200 },
        { id: 'f2', x: 350, y: 90 },
        { id: 'f3', x: 140, y: 120 },
      ],
      [
        { id: 'v1', kind: 'vector_force', fromId: 'o', toId: 'f1', label: 'ق١', value: 40, unit: 'نيوتن', color: '#1d4ed8' },
        { id: 'v2', kind: 'vector_force', fromId: 'o', toId: 'f2', label: 'ق٢', value: 30, unit: 'نيوتن', color: '#047857' },
        { id: 'v3', kind: 'vector_force', fromId: 'o', toId: 'f3', label: 'ق٣', value: 25, unit: 'نيوتن', color: '#b91c1c' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },

  // ---------------- 6. ELECTROMAGNETISM & WAVES ----------------
  {
    key: 'em_solenoid_circuit',
    domain: 'em_waves',
    titleAr: 'الملف اللولبي وتحديد القطبين المغناطيسيين',
    titleEn: 'Solenoid Electromagnet & Magnetic Poles',
    subtitleAr: 'تطبيق قاعدة اليد اليمنى لتحديد القطب الشمالي والجنوبي',
    subtitleEn: 'Right-hand rule polarity & field strength',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدد نوع القطب المغناطيسي المتكون عند الطرفين (أ) و (ب) للملف اللولبي عند غلق الدائرة.</p>',
    suggestedStemEn: '<p>Determine the magnetic polarity formed at ends A and B of the solenoid when closed.</p>',
    suggestedModelAnswerAr: '<p>بتطبيق قاعدة اليد اليمنى لأمبير يتحدد اتجاه المجال داخل الملف ومنه القطب الشمالي (N) والجنوبي (S).</p>',
    suggestedModelAnswerEn: '<p>Using the right-hand grip rule, curl fingers with current direction to locate the North pole.</p>',
    scene: makeScene(
      'em_solenoid_circuit',
      'em_waves',
      [
        { id: 'sL', x: 140, y: 110, label: 'أ' },
        { id: 'sR', x: 400, y: 110, label: 'ب' },
        { id: 'bR', x: 400, y: 250 },
        { id: 'bL', x: 140, y: 250 },
      ],
      [
        { id: 'sol', kind: 'solenoid', fromId: 'sL', toId: 'sR', label: 'N = 200 لفة' },
        { id: 'w1', kind: 'wire', fromId: 'sR', toId: 'bR' },
        { id: 'bat', kind: 'battery', fromId: 'bL', toId: 'bR', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'w2', kind: 'wire', fromId: 'bL', toId: 'sL', arrowDirection: 'forward', arrowLabel: 'ت' },
      ]
    ),
  },
  {
    key: 'em_charged_particle_bfield',
    domain: 'em_waves',
    titleAr: 'مجال مغناطيسي منتظم عمودي على الصفحة',
    titleEn: 'Uniform Magnetic Field (Into Page)',
    subtitleAr: 'حساب القوة المغناطيسية F = q·v·B أو السلك الحامل للتيار',
    subtitleEn: 'Lorentz magnetic force inside uniform B field',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>سلك طوله 0.5 م يمر به تيار 4 أمبير موضوع عمودياً داخل مجال مغناطيسي كثافته 0.8 تسلا، احسب القوة المؤثرة عليه.</p>',
    suggestedStemEn: '<p>A 0.5 m conductor carrying 4 A lies perpendicular to a 0.8 T field. Calculate magnetic force.</p>',
    suggestedModelAnswerAr: '<p>F = B · I · L = 0.8 × 4 × 0.5 = 1.6 نيوتن.</p>',
    suggestedModelAnswerEn: '<p>F = B · I · L = 0.8 × 4 × 0.5 = 1.6 N.</p>',
    scene: makeScene(
      'em_charged_particle_bfield',
      'em_waves',
      [
        { id: 'f1', x: 130, y: 95 },
        { id: 'f2', x: 205, y: 95 },
        { id: 'f3', x: 280, y: 95 },
        { id: 'f4', x: 355, y: 95 },
        { id: 'f5', x: 430, y: 95 },
        { id: 'f6', x: 130, y: 170 },
        { id: 'f7', x: 205, y: 170 },
        { id: 'f8', x: 280, y: 170 },
        { id: 'f9', x: 355, y: 170 },
        { id: 'f10', x: 430, y: 170 },
        { id: 'f11', x: 130, y: 245 },
        { id: 'f12', x: 205, y: 245 },
        { id: 'f13', x: 280, y: 245 },
        { id: 'f14', x: 355, y: 245 },
        { id: 'f15', x: 430, y: 245 },
        { id: 'wL', x: 100, y: 170 },
        { id: 'wR', x: 455, y: 170 },
        { id: 'fc', x: 270, y: 170 },
        { id: 'ft', x: 270, y: 70 },
      ],
      [
        { id: 'b1', kind: 'magnetic_field_in', fromId: 'f1', toId: 'f1' },
        { id: 'b2', kind: 'magnetic_field_in', fromId: 'f2', toId: 'f2' },
        { id: 'b3', kind: 'magnetic_field_in', fromId: 'f3', toId: 'f3' },
        { id: 'b4', kind: 'magnetic_field_in', fromId: 'f4', toId: 'f4' },
        { id: 'b5', kind: 'magnetic_field_in', fromId: 'f5', toId: 'f5' },
        { id: 'b6', kind: 'magnetic_field_in', fromId: 'f6', toId: 'f6' },
        { id: 'b7', kind: 'magnetic_field_in', fromId: 'f7', toId: 'f7' },
        { id: 'b8', kind: 'magnetic_field_in', fromId: 'f8', toId: 'f8' },
        { id: 'b9', kind: 'magnetic_field_in', fromId: 'f9', toId: 'f9' },
        { id: 'b10', kind: 'magnetic_field_in', fromId: 'f10', toId: 'f10' },
        { id: 'b11', kind: 'magnetic_field_in', fromId: 'f11', toId: 'f11' },
        { id: 'b12', kind: 'magnetic_field_in', fromId: 'f12', toId: 'f12' },
        { id: 'b13', kind: 'magnetic_field_in', fromId: 'f13', toId: 'f13' },
        { id: 'b14', kind: 'magnetic_field_in', fromId: 'f14', toId: 'f14' },
        { id: 'b15', kind: 'magnetic_field_in', fromId: 'f15', toId: 'f15' },
        { id: 'wire', kind: 'wire', fromId: 'wL', toId: 'wR', arrowDirection: 'forward', arrowLabel: 'ت = 4 أمبير', color: '#0f172a' },
        { id: 'vecF', kind: 'vector_force', fromId: 'fc', toId: 'ft', label: 'ق', value: 1.6, unit: 'نيوتن', color: '#b91c1c' },
      ],
      [{ id: 'tB', x: 465, y: 75, text: 'B = 0.8 T (× للداخل)' }],
      { showCurrentArrows: true }
    ),
  },
  {
    key: 'waves_sine_oscilloscope',
    domain: 'em_waves',
    titleAr: 'موجة جيبية للتيار المتردد / الصوت',
    titleEn: 'Sinusoidal Waveform (Oscilloscope)',
    subtitleAr: 'تحديد السعة، الزمن الدوري T، والتردد f',
    subtitleEn: 'Read peak amplitude, period T, and frequency f',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>من الرسم البياني للموجة الجيبية المقابلة، أوجد السعة العظمى والتردد إذا كان الزمن الدوري 0.02 ثانية.</p>',
    suggestedStemEn: '<p>From the waveform shown, determine peak voltage and frequency if period T = 0.02 s.</p>',
    suggestedModelAnswerAr: '<p>التردد f = 1 / T = 1 / 0.02 = 50 هرتز.</p>',
    suggestedModelAnswerEn: '<p>Frequency f = 1 / T = 1 / 0.02 = 50 Hz.</p>',
    scene: makeScene(
      'waves_sine_oscilloscope',
      'em_waves',
      [
        { id: 'wL', x: 70, y: 170 },
        { id: 'wR', x: 470, y: 170 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'wL', toId: 'wR' },
        { id: 'wv', kind: 'wave_sine', fromId: 'wL', toId: 'wR', label: 'λ / T', value: 50, unit: 'هرتز', color: '#1d4ed8' },
      ],
      [
        { id: 'a1', x: 170, y: 75, text: 'قمة الموجة (+Vm)' },
        { id: 'a2', x: 270, y: 268, text: 'قاع الموجة (-Vm)' },
      ],
      { showCurrentArrows: false }
    ),
  },

  // ---------------- 7. ADDITIONAL CURRICULUM PRESETS (CLEAN & COLORFUL) ----------------
  {
    key: 'wheatstone_unbalanced',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'قنطرة ويتستون غير المتزنة',
    titleEn: 'Unbalanced Wheatstone Bridge',
    subtitleAr: 'حساب التيار المار في الجلفانومتر أو قيمة المقاومة المجهولة',
    subtitleEn: 'Bridge imbalance and galvanometer current check',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في قنطرة ويتستون المقابلة، تحقق من شرط الاتزان وما إذا كان الجلفانومتر يسجل انحرافاً.</p>',
    suggestedStemEn: '<p>Check the balance condition in the Wheatstone bridge shown and find if galvanometer current flows.</p>',
    suggestedModelAnswerAr: '<p>بما أن م١ × م٤ ≠ م٢ × م٣ فإن القنطرة غير متزنة ويمر تيار عبر الجلفانومتر.</p>',
    suggestedModelAnswerEn: '<p>Since R1·R4 ≠ R2·R3, the bridge is unbalanced and current passes through G.</p>',
    scene: makeScene(
      'wheatstone_unbalanced',
      'ac_kirchhoff_bridges',
      [
        { id: 'L', x: 120, y: 160, showDot: true, label: 'أ' },
        { id: 'T', x: 270, y: 60, showDot: true, label: 'ب' },
        { id: 'B', x: 270, y: 260, showDot: true, label: 'د' },
        { id: 'R', x: 420, y: 160, showDot: true, label: 'ج' },
        { id: 'bL', x: 120, y: 310 },
        { id: 'bR', x: 420, y: 310 },
      ],
      [
        { id: 'r1', kind: 'resistor', fromId: 'L', toId: 'T', label: 'م١', value: 4, unit: 'أوم' },
        { id: 'r2', kind: 'resistor', fromId: 'T', toId: 'R', label: 'م٢', value: 8, unit: 'أوم' },
        { id: 'r3', kind: 'resistor', fromId: 'L', toId: 'B', label: 'م٣', value: 6, unit: 'أوم' },
        { id: 'r4', kind: 'resistor', fromId: 'B', toId: 'R', label: 'م٤', value: 18, unit: 'أوم' },
        { id: 'g', kind: 'galvanometer', fromId: 'T', toId: 'B', label: 'جلفانو', color: '#dc2626' },
        { id: 'w1', kind: 'wire', fromId: 'L', toId: 'bL' },
        { id: 'w2', kind: 'wire', fromId: 'R', toId: 'bR' },
        { id: 'bat', kind: 'battery', fromId: 'bL', toId: 'bR', label: 'ق.د.ك', value: 12, unit: 'فولت' },
      ]
    ),
  },
  {
    key: 'series_parallel_bulbs',
    domain: 'dc_circuits',
    titleAr: 'مقارنة قدرة ٣ مصابيح (توالي وتوازي)',
    titleEn: 'Three Bulbs Power Comparison',
    subtitleAr: 'تحليل السطوع النسبي للمصابيح عند ثبات المقاومة',
    subtitleEn: 'Relative bulb brightness in mixed series-parallel circuit',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>رتّب المصابيح الثلاثة المتماثلة (مصباح ١، ٢، ٣) تصاعدياً حسب شدة إضاءتها.</p>',
    suggestedStemEn: '<p>Rank the three identical bulbs in ascending order of brightness.</p>',
    suggestedModelAnswerAr: '<p>مصباح ١ يمر به التيار الكلي فيكون الأكثر إضاءة، بينما ينقسم التيار بالتساوي بين مصباح ٢ ومصباح ٣.</p>',
    suggestedModelAnswerEn: '<p>Bulb 1 carries full circuit current (brightest), while Bulbs 2 & 3 split it equally.</p>',
    scene: makeScene(
      'series_parallel_bulbs',
      'dc_circuits',
      [
        { id: 'n1', x: 110, y: 250 },
        { id: 'n2', x: 430, y: 250 },
        { id: 'n3', x: 430, y: 110 },
        { id: 'n4', x: 300, y: 110, showDot: true },
        { id: 'n5', x: 150, y: 110, showDot: true },
        { id: 'n6', x: 110, y: 110 },
        { id: 'p1', x: 300, y: 170 },
        { id: 'p2', x: 150, y: 170 },
      ],
      [
        { id: 'bat', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'w1', kind: 'wire', fromId: 'n2', toId: 'n3', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'b1', kind: 'bulb', fromId: 'n3', toId: 'n4', label: 'مصباح ١', value: 4, unit: 'أوم', color: '#d97706' },
        { id: 'b2', kind: 'bulb', fromId: 'n4', toId: 'n5', label: 'مصباح ٢', value: 4, unit: 'أوم' },
        { id: 'w2', kind: 'wire', fromId: 'n4', toId: 'p1' },
        { id: 'b3', kind: 'bulb', fromId: 'p1', toId: 'p2', label: 'مصباح ٣', value: 4, unit: 'أوم' },
        { id: 'w3', kind: 'wire', fromId: 'p2', toId: 'n5' },
        { id: 'w4', kind: 'wire', fromId: 'n5', toId: 'n6' },
        { id: 'w5', kind: 'wire', fromId: 'n6', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'diode_bridge_rectifier',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'قنطرة توحيد الموجة الكاملة (4 ثنائيات)',
    titleEn: 'Full-Wave Bridge Rectifier',
    subtitleAr: 'تحويل التيار المتردد إلى تيار موحد الاتجاه عبر مقاومة الحمل',
    subtitleEn: 'Four-diode bridge converting AC to pulsating DC across load R',
    gradeBand: 'university',
    suggestedStemAr: '<p>تتبع مسار التيار خلال نصف الدورة الموجب للمصدر المتردد في قنطرة التوحيد المقابلة.</p>',
    suggestedStemEn: '<p>Trace the current conduction path during the positive half-cycle in the bridge rectifier.</p>',
    suggestedModelAnswerAr: '<p>في نصف الدورة الموجب يوصل الثنائيان D1 و D3 في اتجاه أمامي بينما ينحاز D2 و D4 عكسياً.</p>',
    suggestedModelAnswerEn: '<p>During positive half-cycle, D1 and D3 are forward-biased while D2 and D4 are reverse-biased.</p>',
    scene: makeScene(
      'diode_bridge_rectifier',
      'ac_kirchhoff_bridges',
      [
        { id: 'acL', x: 90, y: 120 },
        { id: 'acR', x: 90, y: 240 },
        { id: 'T', x: 250, y: 70, showDot: true },
        { id: 'L', x: 170, y: 160, showDot: true },
        { id: 'R', x: 330, y: 160, showDot: true },
        { id: 'B', x: 250, y: 250, showDot: true },
        { id: 'lT', x: 450, y: 70 },
        { id: 'lB', x: 450, y: 250 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'acL', toId: 'acR', label: 'متردد', value: 12, unit: 'فولت' },
        { id: 'w1', kind: 'wire', fromId: 'acL', toId: 'L' },
        { id: 'w2', kind: 'wire', fromId: 'acR', toId: 'R' },
        { id: 'd1', kind: 'diode', fromId: 'L', toId: 'T', label: 'D1', color: '#1d4ed8' },
        { id: 'd2', kind: 'diode', fromId: 'R', toId: 'T', label: 'D2', color: '#dc2626' },
        { id: 'd3', kind: 'diode', fromId: 'B', toId: 'L', label: 'D3', color: '#dc2626' },
        { id: 'd4', kind: 'diode', fromId: 'B', toId: 'R', label: 'D4', color: '#1d4ed8' },
        { id: 'w3', kind: 'wire', fromId: 'T', toId: 'lT' },
        { id: 'rl', kind: 'resistor', fromId: 'lT', toId: 'lB', label: 'م_حمل', value: 100, unit: 'أوم' },
        { id: 'w4', kind: 'wire', fromId: 'lB', toId: 'B' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'potentiometer_divider',
    domain: 'dc_circuits',
    titleAr: 'مجزئ الجهد باستخدام المقاومة المتغيرة',
    titleEn: 'Potentiometer Voltage Divider',
    subtitleAr: 'تغيير فرق الجهد المقاس عبر قسم من المقاومة',
    subtitleEn: 'Measuring output voltage across a variable divider tap',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب قراءة الفولتميتر عندما يقع الزالق في منتصف المقاومة الكلية تماماً.</p>',
    suggestedStemEn: '<p>Calculate the voltmeter reading when the slider is placed at the exact midpoint.</p>',
    suggestedModelAnswerAr: '<p>ينقسم الجهد بالتساوي على نصفي المقاومة، فتكون قراءة الفولتميتر = 6 فولت.</p>',
    suggestedModelAnswerEn: '<p>Voltage divides equally across both halves, yielding V = 6 V.</p>',
    scene: makeScene(
      'potentiometer_divider',
      'dc_circuits',
      [
        { id: 'n1', x: 110, y: 240 },
        { id: 'n2', x: 430, y: 240 },
        { id: 'n3', x: 430, y: 108 },
        { id: 'n4', x: 270, y: 108, showDot: true },
        { id: 'n5', x: 110, y: 108, showDot: true },
        { id: 'v1', x: 110, y: 48 },
        { id: 'v2', x: 270, y: 48 },
      ],
      [
        { id: 'bat', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'w1', kind: 'wire', fromId: 'n2', toId: 'n3' },
        { id: 'r1', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م٢', value: 10, unit: 'أوم' },
        { id: 'r2', kind: 'variable_resistor', fromId: 'n4', toId: 'n5', label: 'م_م', value: 10, unit: 'أوم' },
        { id: 'w2', kind: 'wire', fromId: 'n5', toId: 'n1' },
        { id: 'w3', kind: 'wire', fromId: 'n5', toId: 'v1' },
        { id: 'vm', kind: 'voltmeter', fromId: 'v1', toId: 'v2', label: 'فولتميتر', flip: true },
        { id: 'w4', kind: 'wire', fromId: 'v2', toId: 'n4' },
      ]
    ),
  },
  {
    key: 'concave_mirror_real',
    domain: 'optics_rays',
    titleAr: 'مرآة مقعرة وتكوين صورة حقيقية',
    titleEn: 'Concave Mirror Real Image',
    subtitleAr: 'مسار الأشعة المنعكسة لجسم موضوع بعد مركز التكور',
    subtitleEn: 'Ray tracing for an object placed beyond 2F on a concave mirror',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>في الرسم المقابل للمرآة المقعرة، حدد صفات الصورة المتكونة وموضعها النسبي.</p>',
    suggestedStemEn: '<p>From the concave mirror diagram, state the characteristics and position of the image.</p>',
    suggestedModelAnswerAr: '<p>الصورة حقيقية مقلوبة مصغرة تقع بين البؤرة (ب) ومركز التكور (٢ب).</p>',
    suggestedModelAnswerEn: '<p>The image is real, inverted, diminished, located between F and 2F.</p>',
    scene: makeScene(
      'concave_mirror_real',
      'optics_rays',
      [
        { id: 'axL', x: 50, y: 185 },
        { id: 'axR', x: 470, y: 185 },
        { id: 'mT', x: 430, y: 80 },
        { id: 'mB', x: 430, y: 290 },
        { id: 'mC', x: 430, y: 185 },
        { id: 'F', x: 325, y: 185, showDot: true, label: 'ب' },
        { id: 'C', x: 220, y: 185, showDot: true, label: '٢ب' },
        { id: 'oB', x: 130, y: 185 },
        { id: 'oT', x: 130, y: 110 },
        { id: 'mHit', x: 430, y: 110 },
        { id: 'iB', x: 270, y: 185 },
        { id: 'iT', x: 270, y: 230 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'mir', kind: 'mirror_concave', fromId: 'mT', toId: 'mB', label: 'مرآة مقعرة', color: '#0284c7' },
        { id: 'obj', kind: 'object_arrow', fromId: 'oB', toId: 'oT', label: 'جسم', color: '#0f172a' },
        { id: 'ry1', kind: 'ray_incident', fromId: 'oT', toId: 'mHit', color: '#dc2626' },
        { id: 'ry2', kind: 'ray_incident', fromId: 'mHit', toId: 'iT', color: '#dc2626' },
        { id: 'ry3', kind: 'ray_incident', fromId: 'oT', toId: 'mC', color: '#2563eb' },
        { id: 'ry4', kind: 'ray_incident', fromId: 'mC', toId: 'iT', color: '#2563eb' },
        { id: 'img', kind: 'image_arrow', fromId: 'iB', toId: 'iT', label: 'صورة', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'convex_lens_magnifier',
    domain: 'optics_rays',
    titleAr: 'عدسة محدبة كعدسة مكبرة (صورة تقديرية)',
    titleEn: 'Convex Lens Magnifying Glass (Virtual Image)',
    subtitleAr: 'جسم قبل البؤرة وتكوين صورة تقديرية معتدلة مكبرة',
    subtitleEn: 'Object inside F producing upright virtual magnified image',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>وُضع جسم على بُعد 6 سم من عدسة محدبة بعدها البؤري 10 سم، حدد موضع وصفات الصورة.</p>',
    suggestedStemEn: '<p>An object sits 6 cm from a 10 cm focal length convex lens. Find image position and nature.</p>',
    suggestedModelAnswerAr: '<p>1/f = 1/u + 1/v → 1/10 - 1/6 = -1/15 → v = -15 سم (صورة تقديرية معتدلة مكبرة 2.5 مرة).</p>',
    suggestedModelAnswerEn: '<p>1/v = 1/10 - 1/6 = -1/15 → v = -15 cm (virtual, upright, M = +2.5).</p>',
    scene: makeScene(
      'convex_lens_magnifier',
      'optics_rays',
      [
        { id: 'axL', x: 40, y: 190 },
        { id: 'axR', x: 500, y: 190 },
        { id: 'lT', x: 300, y: 80 },
        { id: 'lB', x: 300, y: 300 },
        { id: 'lC', x: 300, y: 190 },
        { id: 'fL', x: 200, y: 190, showDot: true, label: 'ب' },
        { id: 'fR', x: 400, y: 190, showDot: true, label: 'ب\'' },
        { id: 'oB', x: 240, y: 190 },
        { id: 'oT', x: 240, y: 145 },
        { id: 'lHit', x: 300, y: 145 },
        { id: 'iB', x: 150, y: 190 },
        { id: 'iT', x: 150, y: 78 },
        { id: 'rEnd', x: 465, y: 222 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'lens', kind: 'lens_convex', fromId: 'lT', toId: 'lB', label: 'ب = ١٠ سم', value: 10, unit: 'سم', color: '#0284c7' },
        { id: 'obj', kind: 'object_arrow', fromId: 'oB', toId: 'oT', label: 'جسم', color: '#0f172a' },
        { id: 'ry1', kind: 'ray_incident', fromId: 'oT', toId: 'lHit', color: '#dc2626' },
        { id: 'ry2', kind: 'ray_incident', fromId: 'lHit', toId: 'rEnd', color: '#dc2626' },
        { id: 'vr1', kind: 'ray_virtual', fromId: 'lHit', toId: 'iT', color: '#dc2626' },
        { id: 'vr2', kind: 'ray_virtual', fromId: 'oT', toId: 'iT', color: '#2563eb' },
        { id: 'img', kind: 'image_arrow', fromId: 'iB', toId: 'iT', label: 'صورة تقديرية', style: 'dashed', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'prism_dispersion',
    domain: 'optics_rays',
    titleAr: 'انكسار وانحراف الضوء في المنشور الثلاثي',
    titleEn: 'Triangular Prism Deviation & Dispersion',
    subtitleAr: 'شعاع ساقط ومنكسر وخارج عبر وجهي منشور ثلاثي',
    subtitleEn: 'Incident, refracted, and emergent light rays through a prism',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>من مسار الشعاع الضوئي في المنشور الثلاثي المقابل، احسب زاوية الانحراف α إذا علمت أن زاوية الرأس 60°.</p>',
    suggestedStemEn: '<p>From the ray path through the 60° prism, determine the angle of deviation.</p>',
    suggestedModelAnswerAr: '<p>زاوية الانحراف α = φ₁ + θ₂ - A، وتصل للنهاية الصغرى عندما φ₁ = θ₂.</p>',
    suggestedModelAnswerEn: '<p>Deviation α = i1 + e2 - A, reaching minimum when i1 = e2.</p>',
    scene: makeScene(
      'prism_dispersion',
      'optics_rays',
      [
        { id: 'pTop', x: 270, y: 75, label: 'أ' },
        { id: 'pBot', x: 270, y: 245 },
        { id: 'sIn', x: 105, y: 205 },
        { id: 'h1', x: 222, y: 175 },
        { id: 'h2', x: 320, y: 185 },
        { id: 'sOut', x: 445, y: 245 },
      ],
      [
        { id: 'pr', kind: 'prism', fromId: 'pTop', toId: 'pBot', label: 'منشور ٦٠°', color: '#0284c7' },
        { id: 'r1', kind: 'ray_incident', fromId: 'sIn', toId: 'h1', color: '#dc2626' },
        { id: 'r2', kind: 'ray_incident', fromId: 'h1', toId: 'h2', color: '#ea580c' },
        { id: 'r3', kind: 'ray_incident', fromId: 'h2', toId: 'sOut', color: '#b91c1c' },
      ],
      [{ id: 'a1', x: 270, y: 275, text: 'ن = ١.٥' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'pendulum_forces',
    domain: 'mechanics_forces',
    titleAr: 'البندول البسيط وتحليل القوى',
    titleEn: 'Simple Pendulum Force Analysis',
    subtitleAr: 'قوة الشد والوزن والمركبة المماسية المرجعة',
    subtitleEn: 'Tension, gravity, and restoring force analysis at angle θ',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كرة بندول كتلتها 0.5 كجم معلقة بخيط يميل بزاوية 30° عن الرأسي، احسب قوة الإرجاع المماسية.</p>',
    suggestedStemEn: '<p>A 0.5 kg pendulum bob swings to 30° from vertical. Find the restoring tangential force.</p>',
    suggestedModelAnswerAr: '<p>قوة الإرجاع = m · g · sin(30°) = 0.5 × 10 × 0.5 = 2.5 نيوتن.</p>',
    suggestedModelAnswerEn: '<p>Restoring force = m·g·sin(30°) = 0.5 × 10 × 0.5 = 2.5 N.</p>',
    scene: makeScene(
      'pendulum_forces',
      'mechanics_forces',
      [
        { id: 'cL', x: 200, y: 50 },
        { id: 'cR', x: 340, y: 50 },
        { id: 'piv', x: 270, y: 50, showDot: true },
        { id: 'bob', x: 350, y: 210 },
        { id: 'wEnd', x: 350, y: 300 },
        { id: 'tEnd', x: 315, y: 140 },
        { id: 'vBot', x: 270, y: 260 },
      ],
      [
        { id: 'ceil', kind: 'wire', fromId: 'cL', toId: 'cR' },
        { id: 'ref', kind: 'optical_axis', fromId: 'piv', toId: 'vBot' },
        { id: 'str', kind: 'wire', fromId: 'piv', toId: 'bob', label: 'ل' },
        { id: 'mass', kind: 'mass_block', fromId: 'bob', toId: 'bob', label: 'ك', value: 0.5, unit: 'كجم' },
        { id: 'vecW', kind: 'vector_force', fromId: 'bob', toId: 'wEnd', label: 'و', value: 5, unit: 'نيوتن', color: '#b91c1c' },
        { id: 'vecT', kind: 'vector_force', fromId: 'bob', toId: 'tEnd', label: 'ش', value: 4.33, unit: 'نيوتن', color: '#1d4ed8' },
      ],
      [{ id: 'ang', x: 295, y: 120, text: 'θ = ٣٠°' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'pulley_incline_coupled',
    domain: 'mechanics_forces',
    titleAr: 'كتلة على مستوى مائل متصلة ببكرة وكتلة معلقة',
    titleEn: 'Coupled Incline Block & Hanging Mass',
    subtitleAr: 'دراسة اتزان أو تسارع نظام من كتلتين عبر بكرة ملساء',
    subtitleEn: 'Two-mass system over a pulley at top of inclined plane',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كتلة 4 كجم على مستوى مائل أملس زاويته 30° متصلة بكتلة معلقة 3 كجم، احسب تسارع المجموعة.</p>',
    suggestedStemEn: '<p>A 4 kg block on a smooth 30° incline connects to a hanging 3 kg mass. Find acceleration.</p>',
    suggestedModelAnswerAr: '<p>a = (m2·g - m1·g·sin30°) / (m1 + m2) = (30 - 20) / 7 = 1.43 م/ث².</p>',
    suggestedModelAnswerEn: '<p>a = (30 - 20) / (4 + 3) = 1.43 m/s².</p>',
    scene: makeScene(
      'pulley_incline_coupled',
      'mechanics_forces',
      [
        { id: 'rL', x: 110, y: 260 },
        { id: 'rR', x: 350, y: 260 },
        { id: 'pTop', x: 350, y: 145 },
        { id: 'm1A', x: 205, y: 205 },
        { id: 'm1B', x: 245, y: 185 },
        { id: 'hangT', x: 375, y: 145 },
        { id: 'hangB', x: 375, y: 225 },
        { id: 'm2B', x: 375, y: 270 },
      ],
      [
        { id: 'ramp', kind: 'inclined_plane', fromId: 'rL', toId: 'rR', value: 30, unit: '°' },
        { id: 'pul', kind: 'pulley', fromId: 'rR', toId: 'pTop' },
        { id: 'm1', kind: 'mass_block', fromId: 'm1A', toId: 'm1B', label: 'ك١', value: 4, unit: 'كجم' },
        { id: 'ropeA', kind: 'wire', fromId: 'm1B', toId: 'pTop' },
        { id: 'ropeB', kind: 'wire', fromId: 'hangT', toId: 'hangB' },
        { id: 'm2', kind: 'mass_block', fromId: 'hangB', toId: 'm2B', label: 'ك٢', value: 3, unit: 'كجم' },
      ],
      [{ id: 'ang', x: 160, y: 248, text: '٣٠°' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'projectile_vectors',
    domain: 'mechanics_forces',
    titleAr: 'تحليل سرعة المقذوف بزاوية',
    titleEn: 'Projectile Launch Velocity Components',
    subtitleAr: 'تحليل السرعة الابتدائية v₀ إلى مركبتين أفقية ورأسية',
    subtitleEn: 'Initial launch velocity decomposed into Vx and Vy',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أُطلق مقذوف بسرعة ابتدائية 40 م/ث وبزاوية 37° مع الأفق، احسب المدى الأفقي وأقصى ارتفاع.</p>',
    suggestedStemEn: '<p>A projectile launches at 40 m/s at 37°. Find horizontal range and maximum height.</p>',
    suggestedModelAnswerAr: '<p>Vx = 32 م/ث، Vy = 24 م/ث، زمن التحليق = 4.8 ث، المدى الأفقي ≈ 153.6 م.</p>',
    suggestedModelAnswerEn: '<p>Vx = 32 m/s, Vy = 24 m/s, time = 4.8 s, Range ≈ 153.6 m.</p>',
    scene: makeScene(
      'projectile_vectors',
      'mechanics_forces',
      [
        { id: 'gL', x: 80, y: 260 },
        { id: 'gR', x: 460, y: 260 },
        { id: 'o', x: 140, y: 260, showDot: true },
        { id: 'v0', x: 310, y: 120 },
        { id: 'vx', x: 310, y: 260 },
        { id: 'vy', x: 140, y: 120 },
      ],
      [
        { id: 'gnd', kind: 'wire', fromId: 'gL', toId: 'gR', color: '#475569' },
        { id: 'f0', kind: 'vector_force', fromId: 'o', toId: 'v0', label: 'ع₀', value: 40, unit: 'م/ث', color: '#1d4ed8' },
        { id: 'fx', kind: 'vector_force', fromId: 'o', toId: 'vx', label: 'ع_س', style: 'dashed', value: 32, unit: 'م/ث', color: '#047857' },
        { id: 'fy', kind: 'vector_force', fromId: 'o', toId: 'vy', label: 'ع_ص', style: 'dashed', value: 24, unit: 'م/ث', color: '#b91c1c' },
      ],
      [{ id: 'deg', x: 205, y: 240, text: 'θ = ٣٧°' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'transformer_iron_core',
    domain: 'em_waves',
    titleAr: 'المحول الكهربائي المثالي (الابتدائي والثانوي)',
    titleEn: 'Ideal Step-Up / Step-Down Transformer',
    subtitleAr: 'نسبة عدد اللفات والجهد والتيار بين الملفين',
    subtitleEn: 'Primary/Secondary turns ratio Vp/Vs = Np/Ns',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>محول مثالي عدد لفات ملفه الابتدائي 400 لفة والثانوي 100 لفة، متصل بمصدر 220 فولت، احسب جهد الملف الثانوي.</p>',
    suggestedStemEn: '<p>An ideal transformer has Np = 400 turns and Ns = 100 turns on 220 V AC. Find secondary voltage Vs.</p>',
    suggestedModelAnswerAr: '<p>Vs = Vp × (Ns / Np) = 220 × (100 / 400) = 55 فولت.</p>',
    suggestedModelAnswerEn: '<p>Vs = 220 × (100 / 400) = 55 V.</p>',
    scene: makeScene(
      'transformer_iron_core',
      'em_waves',
      [
        { id: 'pT', x: 180, y: 90 },
        { id: 'pB', x: 180, y: 250 },
        { id: 'acT', x: 100, y: 90 },
        { id: 'acB', x: 100, y: 250 },
        { id: 'c1T', x: 255, y: 85 },
        { id: 'c1B', x: 255, y: 255 },
        { id: 'c2T', x: 285, y: 85 },
        { id: 'c2B', x: 285, y: 255 },
        { id: 'sT', x: 360, y: 90 },
        { id: 'sB', x: 360, y: 250 },
        { id: 'rT', x: 440, y: 90 },
        { id: 'rB', x: 440, y: 250 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'acT', toId: 'acB', label: 'Vp', value: 220, unit: 'فولت' },
        { id: 'wp1', kind: 'wire', fromId: 'acT', toId: 'pT' },
        { id: 'wp2', kind: 'wire', fromId: 'acB', toId: 'pB' },
        { id: 'pri', kind: 'solenoid', fromId: 'pT', toId: 'pB', label: 'Np = 400' },
        { id: 'core1', kind: 'wire', fromId: 'c1T', toId: 'c1B', color: '#475569' },
        { id: 'core2', kind: 'wire', fromId: 'c2T', toId: 'c2B', color: '#475569' },
        { id: 'sec', kind: 'solenoid', fromId: 'sT', toId: 'sB', label: 'Ns = 100' },
        { id: 'ws1', kind: 'wire', fromId: 'sT', toId: 'rT' },
        { id: 'ws2', kind: 'wire', fromId: 'sB', toId: 'rB' },
        { id: 'load', kind: 'resistor', fromId: 'rT', toId: 'rB', label: 'م_حمل', value: 50, unit: 'أوم' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'dc_three_branch_colored',
    domain: 'dc_circuits',
    titleAr: 'دائرة ٣ أفرع متوازية بألوان مميزة',
    titleEn: 'Colored Three-Branch Parallel Circuit',
    subtitleAr: 'تمييز تيارات الأفرع الثلاثة بألوان واضحة مع مفتاح رئيسي',
    subtitleEn: 'Color-coded 3-branch parallel network with main ammeter & switch',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب المقاومة المكافئة للدائرة الموضحة وشدة التيار الكلي وتيار كل فرع بالألوان الثلاثة.</p>',
    suggestedStemEn: '<p>Compute equivalent resistance and branch currents across the three parallel resistors.</p>',
    suggestedModelAnswerAr: '<p>1/م = 1/6 + 1/12 + 1/4 = 1/2 ← م = 2 أوم، التيار الكلي = 12 / 2 = 6 أمبير.</p>',
    suggestedModelAnswerEn: '<p>1/R = 1/6 + 1/12 + 1/4 = 1/2 → Req = 2 Ω, I_total = 6 A.</p>',
    scene: makeScene(
      'dc_three_branch_colored',
      'dc_circuits',
      [
        { id: 'n1', x: 110, y: 280 },
        { id: 'n2', x: 430, y: 280 },
        { id: 'n3', x: 430, y: 215, showDot: true },
        { id: 'n4', x: 110, y: 215, showDot: true },
        { id: 'n5', x: 430, y: 140, showDot: true },
        { id: 'n6', x: 110, y: 140, showDot: true },
        { id: 'n7', x: 430, y: 65 },
        { id: 'n8', x: 110, y: 65 },
      ],
      [
        { id: 'bat', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت', color: '#0f172a' },
        { id: 'sw', kind: 'switch_closed', fromId: 'n2', toId: 'n3', label: 'مفتاح', color: '#dc2626' },
        { id: 'w1', kind: 'wire', fromId: 'n3', toId: 'n5', color: '#1d4ed8' },
        { id: 'w2', kind: 'wire', fromId: 'n5', toId: 'n7', color: '#047857' },
        { id: 'r1', kind: 'resistor', fromId: 'n7', toId: 'n8', label: 'م١', value: 6, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت١', color: '#047857' },
        { id: 'r2', kind: 'resistor', fromId: 'n5', toId: 'n6', label: 'م٢', value: 12, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت٢', color: '#1d4ed8' },
        { id: 'r3', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م٣', value: 4, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت٣', color: '#b91c1c' },
        { id: 'w3', kind: 'wire', fromId: 'n8', toId: 'n6', color: '#047857' },
        { id: 'w4', kind: 'wire', fromId: 'n6', toId: 'n4', color: '#1d4ed8' },
        { id: 'am', kind: 'ammeter', fromId: 'n4', toId: 'n1', label: 'أميتر', color: '#0f172a' },
      ]
    ),
  },
  {
    key: 'dc_ammeter_shunt',
    domain: 'dc_circuits',
    titleAr: 'تحويل الجلفانومتر إلى أميتر (مجزئ التيار)',
    titleEn: 'Galvanometer Shunt Ammeter Conversion',
    subtitleAr: 'توصيل مقاومة مجزئ تيار صغيرة على التوازي مع الجلفانومتر',
    subtitleEn: 'Low shunt resistor Rs connected in parallel with galvanometer G',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>جلفانومتر مقاومته 18 أوم ينحرف لنهاية التدريج عند تيار 0.1 أمبير، احسب قيمة مجزئ التيار اللازم لقياس 1 أمبير.</p>',
    suggestedStemEn: '<p>A galvanometer (Rg = 18 Ω, Ig = 0.1 A) is converted to measure 1 A. Find shunt Rs.</p>',
    suggestedModelAnswerAr: '<p>Rs = (Ig · Rg) / (I - Ig) = (0.1 × 18) / (1 - 0.1) = 2 أوم.</p>',
    suggestedModelAnswerEn: '<p>Rs = (0.1 × 18) / (1 - 0.1) = 2 Ω.</p>',
    scene: makeScene(
      'dc_ammeter_shunt',
      'dc_circuits',
      [
        { id: 'nL', x: 85, y: 170 },
        { id: 'jL', x: 165, y: 170, showDot: true },
        { id: 'jR', x: 375, y: 170, showDot: true },
        { id: 'nR', x: 455, y: 170 },
        { id: 'gL', x: 165, y: 100 },
        { id: 'gR', x: 375, y: 100 },
        { id: 'sL', x: 165, y: 240 },
        { id: 'sR', x: 375, y: 240 },
      ],
      [
        { id: 'wIn', kind: 'wire', fromId: 'nL', toId: 'jL', arrowDirection: 'forward', arrowLabel: 'ت = 1A', color: '#0f172a' },
        { id: 'wOut', kind: 'wire', fromId: 'jR', toId: 'nR', color: '#0f172a' },
        { id: 'w1', kind: 'wire', fromId: 'jL', toId: 'gL', color: '#1d4ed8' },
        { id: 'galv', kind: 'galvanometer', fromId: 'gL', toId: 'gR', label: 'جلفانو', flip: true, color: '#1d4ed8' },
        { id: 'w2', kind: 'wire', fromId: 'gR', toId: 'jR', color: '#1d4ed8' },
        { id: 'w3', kind: 'wire', fromId: 'jL', toId: 'sL', color: '#047857' },
        { id: 'rs', kind: 'resistor', fromId: 'sL', toId: 'sR', label: 'م_مجزئ', value: 2, unit: 'أوم', color: '#047857' },
        { id: 'w4', kind: 'wire', fromId: 'sR', toId: 'jR', color: '#047857' },
      ],
      [{ id: 'rgNote', x: 270, y: 145, text: 'Rg = 18 Ω , Ig = 0.1 A', color: '#1d4ed8' }]
    ),
  },
  {
    key: 'dc_voltmeter_multiplier',
    domain: 'dc_circuits',
    titleAr: 'تحويل الجلفانومتر إلى فولتميتر (مضاعف الجهد)',
    titleEn: 'Galvanometer Multiplier Voltmeter Conversion',
    subtitleAr: 'توصيل مقاومة مضاعف جهد كبيرة على التوالي مع الجلفانومتر',
    subtitleEn: 'High multiplier resistor Rm in series with galvanometer G',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب قيمة مضاعف الجهد Rm المتصل على التوالي مع الجلفانومتر لزيادة مداه إلى 10 فولت.</p>',
    suggestedStemEn: '<p>Calculate the series multiplier resistor Rm needed to extend the meter range to 10 V.</p>',
    suggestedModelAnswerAr: '<p>Rm = (V - Ig · Rg) / Ig = (10 - 1.8) / 0.1 = 82 أوم.</p>',
    suggestedModelAnswerEn: '<p>Rm = (10 - 1.8) / 0.1 = 82 Ω.</p>',
    scene: makeScene(
      'dc_voltmeter_multiplier',
      'dc_circuits',
      [
        { id: 'nL', x: 75, y: 170, showDot: true, label: 'أ' },
        { id: 'nM', x: 245, y: 170, showDot: true },
        { id: 'nR', x: 455, y: 170, showDot: true, label: 'ب' },
      ],
      [
        { id: 'galv', kind: 'galvanometer', fromId: 'nL', toId: 'nM', label: 'جلفانو', flip: true, color: '#1d4ed8' },
        { id: 'rm', kind: 'resistor', fromId: 'nM', toId: 'nR', label: 'م_مضاعف', value: 82, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت_ج', color: '#b91c1c' },
      ],
      [{ id: 'vTot', x: 265, y: 235, text: 'V_total = 10 V', style: 'badge', color: '#0f172a' }]
    ),
  },
  {
    key: 'ac_lr_filter',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة ملف حث ومقاومة على التوالي (RL)',
    titleEn: 'Series RL Impedance Circuit',
    subtitleAr: 'حساب المفاعلة الحثية وزاوية الطور بين الجهد والتيار',
    subtitleEn: 'Inductive reactance XL, total impedance Z, and phase angle',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ملف حثه الذاتي 0.1 هنري ومقاومة 30 أوم متصلان بمصدر متردد 50 هرتز، احسب المفاعلة الحثية والمعاوقة.</p>',
    suggestedStemEn: '<p>An inductor (0.1 H) and 30 Ω resistor connect to a 50 Hz AC source. Find XL and Z.</p>',
    suggestedModelAnswerAr: '<p>XL = 2πfL ≈ 31.4 أوم، والمعاوقة الكلية Z = √(R² + XL²) ≈ 43.4 أوم.</p>',
    suggestedModelAnswerEn: '<p>XL = 2πfL ≈ 31.4 Ω, total impedance Z = √(30² + 31.4²) ≈ 43.4 Ω.</p>',
    scene: makeScene(
      'ac_lr_filter',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 120, y: 245 },
        { id: 'n2', x: 420, y: 245 },
        { id: 'n3', x: 420, y: 105 },
        { id: 'n4', x: 270, y: 105 },
        { id: 'n5', x: 120, y: 105 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'n1', toId: 'n2', label: 'متردد', value: 110, unit: 'فولت', color: '#7c3aed' },
        { id: 'am', kind: 'ammeter', fromId: 'n2', toId: 'n3', label: 'أميتر' },
        { id: 'ind', kind: 'inductor', fromId: 'n3', toId: 'n4', label: 'ملف', value: 0.1, unit: 'هنري', color: '#1d4ed8' },
        { id: 'res', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م', value: 30, unit: 'أوم', color: '#047857' },
        { id: 'w', kind: 'wire', fromId: 'n5', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'logic_sr_latch_nor',
    domain: 'logic_gates',
    titleAr: 'قلاب الذاكرة الرقمي (SR Latch)',
    titleEn: 'NOR-Based SR Memory Latch',
    subtitleAr: 'بوابتي NOR متعاكستين لتخزين بت واحدة (Q و Q̅)',
    subtitleEn: 'Cross-coupled NOR gates storing 1-bit state Q and Q-bar',
    gradeBand: 'university',
    suggestedStemAr: '<p>ماذا يحدث لقيمة الخرجين Q و Q̅ في القلاب الموضح عند تطبيق النبضة S = 1, R = 0؟</p>',
    suggestedStemEn: '<p>Determine outputs Q and Q̅ of the NOR SR-Latch when inputs are set to S = 1, R = 0.</p>',
    suggestedModelAnswerAr: '<p>يتحول الخرج Q إلى 1 ويصبح المتمم Q̅ مساوياً للصفر (حالة التعيين Set).</p>',
    suggestedModelAnswerEn: '<p>Output Q becomes 1 and Q̅ becomes 0 (Set state).</p>',
    scene: makeScene(
      'logic_sr_latch_nor',
      'logic_gates',
      [
        { id: 'inR', x: 75, y: 105, label: 'R', showDot: true },
        { id: 'inS', x: 75, y: 235, label: 'S', showDot: true },
        { id: 'g1L', x: 185, y: 115 },
        { id: 'g1R', x: 295, y: 115 },
        { id: 'g2L', x: 185, y: 225 },
        { id: 'g2R', x: 295, y: 225 },
        { id: 'outQ', x: 455, y: 115, label: 'Q', showDot: true },
        { id: 'outQb', x: 455, y: 225, label: 'Q̅', showDot: true },
      ],
      [
        { id: 'wR', kind: 'wire', fromId: 'inR', toId: 'g1L', color: '#dc2626' },
        { id: 'wS', kind: 'wire', fromId: 'inS', toId: 'g2L', color: '#047857' },
        { id: 'g1', kind: 'logic_nor', fromId: 'g1L', toId: 'g1R', label: 'NOR 1', color: '#1d4ed8' },
        { id: 'g2', kind: 'logic_nor', fromId: 'g2L', toId: 'g2R', label: 'NOR 2', color: '#1d4ed8' },
        { id: 'fb1', kind: 'wire', fromId: 'g1R', toId: 'g2L', style: 'dashed', color: '#7c3aed' },
        { id: 'fb2', kind: 'wire', fromId: 'g2R', toId: 'g1L', style: 'dashed', color: '#7c3aed' },
        { id: 'wQ', kind: 'wire', fromId: 'g1R', toId: 'outQ' },
        { id: 'wQb', kind: 'wire', fromId: 'g2R', toId: 'outQb' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_total_internal_reflection',
    domain: 'optics_rays',
    titleAr: 'الانعكاس الكلي والزاوية الحرجة',
    titleEn: 'Total Internal Reflection & Critical Angle',
    subtitleAr: 'انتقال شعاع من وسط أكبر كثافة ضوئية إلى الهواء',
    subtitleEn: 'Light ray at critical and supercritical angle at glass-air boundary',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب الزاوية الحرجة للزجاج إذا كان معامل انكساره 1.5، ووضح شرط حدوث الانعكاس الكلي.</p>',
    suggestedStemEn: '<p>Calculate the critical angle of glass (n = 1.5) and state the condition for total internal reflection.</p>',
    suggestedModelAnswerAr: '<p>sin(φc) = 1 / 1.5 = 0.667 ← φc ≈ 41.8°، ويحدث الانعكاس الكلي عندما تكون زاوية السقوط أكبر من الزاوية الحرجة.</p>',
    suggestedModelAnswerEn: '<p>sin(θc) = 1 / 1.5 → θc ≈ 41.8°; TIR occurs when incident angle exceeds θc.</p>',
    scene: makeScene(
      'optics_total_internal_reflection',
      'optics_rays',
      [
        { id: 'sL', x: 50, y: 170 },
        { id: 'sR', x: 490, y: 170 },
        { id: 'nT', x: 270, y: 65 },
        { id: 'nB', x: 270, y: 295 },
        { id: 'hit', x: 270, y: 170, showDot: true },
        { id: 'inS', x: 110, y: 290 },
        { id: 'refS', x: 430, y: 290 },
        { id: 'critEnd', x: 465, y: 170 },
      ],
      [
        { id: 'surf', kind: 'wire', fromId: 'sL', toId: 'sR', color: '#0284c7' },
        { id: 'norm', kind: 'optical_axis', fromId: 'nT', toId: 'nB' },
        { id: 'rIn', kind: 'ray_incident', fromId: 'inS', toId: 'hit', color: '#dc2626' },
        { id: 'rRef', kind: 'ray_incident', fromId: 'hit', toId: 'refS', color: '#dc2626' },
        { id: 'rCrit', kind: 'ray_virtual', fromId: 'hit', toId: 'critEnd', color: '#d97706' },
      ],
      [
        { id: 'm1', x: 120, y: 140, text: 'هواء (ن١ = ١)', color: '#475569' },
        { id: 'm2', x: 120, y: 205, text: 'زجاج (ن٢ = ١.٥)', color: '#0284c7' },
        { id: 'ang', x: 235, y: 235, text: 'φ > φc', color: '#dc2626' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_snell_refraction',
    domain: 'optics_rays',
    titleAr: 'انكسار الضوء وقانون سنيل',
    titleEn: 'Snell’s Law Refraction at Interface',
    subtitleAr: 'تغيّر مسار الشعاع الضوئي بين وسطين مختلفين في الكثافة الضوئية',
    subtitleEn: 'Incident and refracted ray angles across air-water boundary',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>سقط شعاع ضوئي من الهواء بزاوية 45° على سطح ماء معامل انكساره 1.33، احسب زاوية الانكسار.</p>',
    suggestedStemEn: '<p>A ray strikes water (n = 1.33) from air at 45°. Calculate the angle of refraction.</p>',
    suggestedModelAnswerAr: '<p>sin(θ₂) = sin(45°) / 1.33 = 0.532 ← θ₂ ≈ 32.1°.</p>',
    suggestedModelAnswerEn: '<p>sin(θ2) = sin(45°) / 1.33 → θ2 ≈ 32.1°.</p>',
    scene: makeScene(
      'optics_snell_refraction',
      'optics_rays',
      [
        { id: 'sL', x: 50, y: 170 },
        { id: 'sR', x: 490, y: 170 },
        { id: 'nT', x: 270, y: 55 },
        { id: 'nB', x: 270, y: 295 },
        { id: 'hit', x: 270, y: 170, showDot: true },
        { id: 'inS', x: 120, y: 65 },
        { id: 'outE', x: 380, y: 285 },
      ],
      [
        { id: 'surf', kind: 'wire', fromId: 'sL', toId: 'sR', color: '#0284c7' },
        { id: 'norm', kind: 'optical_axis', fromId: 'nT', toId: 'nB' },
        { id: 'r1', kind: 'ray_incident', fromId: 'inS', toId: 'hit', color: '#dc2626' },
        { id: 'r2', kind: 'ray_incident', fromId: 'hit', toId: 'outE', color: '#047857' },
      ],
      [
        { id: 'a1', x: 225, y: 120, text: 'θ₁ = ٤٥°', color: '#dc2626' },
        { id: 'a2', x: 315, y: 225, text: 'θ₂', color: '#047857' },
        { id: 'nTxt', x: 115, y: 205, text: 'ن = ١.٣٣', color: '#0284c7' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_lever_torque',
    domain: 'mechanics_forces',
    titleAr: 'اتزان العزوم على رافعة أفقية',
    titleEn: 'Balanced Lever & Torque Equilibrium',
    subtitleAr: 'قوتان على جانبي نقطة ارتكاز لحساب شرط اتزان العزم',
    subtitleEn: 'Clockwise and counter-clockwise torques about a pivot fulcrum',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>تتزن ساق أفقية مهملة الكتلة على نقطة ارتكاز عندما تؤثر كتلة 4 كجم على بعد 2 م، احسب الكتلة اللازمة على بعد 4 م.</p>',
    suggestedStemEn: '<p>A weightless rod balances with 4 kg at 2 m left. Find the mass needed at 4 m right.</p>',
    suggestedModelAnswerAr: '<p>مجموع العزوم = صفر ← 40 × 2 = (ك₂ × 10) × 4 ← ك₂ = 2 كجم.</p>',
    suggestedModelAnswerEn: '<p>Στ = 0 → 40 × 2 = W2 × 4 → W2 = 20 N (m2 = 2 kg).</p>',
    scene: makeScene(
      'mech_lever_torque',
      'mechanics_forces',
      [
        { id: 'bL', x: 80, y: 150, showDot: true },
        { id: 'piv', x: 270, y: 150, showDot: true, label: 'نقطة الارتكاز' },
        { id: 'bR', x: 460, y: 150, showDot: true },
        { id: 'f1End', x: 80, y: 270 },
        { id: 'f2End', x: 460, y: 235 },
      ],
      [
        { id: 'bar', kind: 'wire', fromId: 'bL', toId: 'bR', color: '#0f172a' },
        { id: 'f1', kind: 'vector_force', fromId: 'bL', toId: 'f1End', label: 'و١', value: 40, unit: 'نيوتن', color: '#b91c1c' },
        { id: 'f2', kind: 'vector_force', fromId: 'bR', toId: 'f2End', label: 'و٢', value: 20, unit: 'نيوتن', color: '#1d4ed8' },
      ],
      [
        { id: 'd1', x: 175, y: 130, text: 'ل₁ = ٢ م' },
        { id: 'd2', x: 365, y: 130, text: 'ل₂ = ٤ م' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'em_faraday_induction',
    domain: 'em_waves',
    titleAr: 'تجربة فاراداي للحث الكهرومغناطيسي',
    titleEn: 'Faraday’s Electromagnetic Induction',
    subtitleAr: 'ملف حلزوني متصل بجلفانومتر حساس لتوليد تيار مستحث',
    subtitleEn: 'Solenoid connected to sensitive galvanometer detecting induced EMF',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ملف عدد لفاته 300 لفة يتغير الفيض المغناطيسي خلاله بمعدل 0.04 ويبر/ث، احسب ق.د.ك المستحثة.</p>',
    suggestedStemEn: '<p>A 300-turn solenoid experiences a flux change of 0.04 Wb/s. Compute induced EMF.</p>',
    suggestedModelAnswerAr: '<p>EMF = -N · (ΔΦ / Δt) = 300 × 0.04 = 12 فولت.</p>',
    suggestedModelAnswerEn: '<p>|EMF| = N · (ΔΦ / Δt) = 300 × 0.04 = 12 V.</p>',
    scene: makeScene(
      'em_faraday_induction',
      'em_waves',
      [
        { id: 'sL', x: 140, y: 115 },
        { id: 'sR', x: 390, y: 115 },
        { id: 'bR', x: 390, y: 245 },
        { id: 'bL', x: 140, y: 245 },
      ],
      [
        { id: 'sol', kind: 'solenoid', fromId: 'sL', toId: 'sR', label: 'N = 300 لفة', color: '#1d4ed8' },
        { id: 'w1', kind: 'wire', fromId: 'sR', toId: 'bR' },
        { id: 'galv', kind: 'galvanometer', fromId: 'bR', toId: 'bL', label: 'جلفانو', color: '#047857' },
        { id: 'w2', kind: 'wire', fromId: 'bL', toId: 'sL', arrowDirection: 'forward', arrowLabel: 'ت_مستحث', color: '#dc2626' },
      ],
      [{ id: 'mag', x: 75, y: 115, text: 'N [مغناطيس] S →', style: 'badge', borderColor: '#b91c1c', bgColor: '#fef2f2', color: '#b91c1c' }],
      { showCurrentArrows: true }
    ),
  },
  {
    key: 'waves_standing_harmonics',
    domain: 'em_waves',
    titleAr: 'الموجات الموقوفة في وتر مهتز',
    titleEn: 'Standing Waves on Vibrating String',
    subtitleAr: 'تمثيل العقد والبطون والطول الموجي للتوافقية الثانية',
    subtitleEn: 'Nodes, antinodes, and wavelength on a vibrating string',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>وتر طوله 1.2 م يهتز مكوناً قطاعين (توافقية ثانية) بتردد 100 هرتز، احسب سرعة انتشار الموجة.</p>',
    suggestedStemEn: '<p>A 1.2 m string vibrates in its second harmonic at 100 Hz. Find wave speed v.</p>',
    suggestedModelAnswerAr: '<p>الطول الموجي λ = 1.2 م، سرعة الموجة v = λ · f = 1.2 × 100 = 120 م/ث.</p>',
    suggestedModelAnswerEn: '<p>Wavelength λ = 1.2 m, wave speed v = λ · f = 1.2 × 100 = 120 m/s.</p>',
    scene: makeScene(
      'waves_standing_harmonics',
      'em_waves',
      [
        { id: 'wL', x: 75, y: 170, showDot: true, label: 'عقدة' },
        { id: 'wM', x: 270, y: 170, showDot: true, label: 'عقدة' },
        { id: 'wR', x: 465, y: 170, showDot: true, label: 'عقدة' },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'wL', toId: 'wR' },
        { id: 'wv1', kind: 'wave_sine', fromId: 'wL', toId: 'wR', color: '#1d4ed8' },
        { id: 'wv2', kind: 'wave_sine', fromId: 'wR', toId: 'wL', color: '#dc2626' },
      ],
      [{ id: 'info', x: 270, y: 55, text: 'λ = ١.٢ م   |   f = ١٠٠ هرتز', style: 'badge' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'dc_capacitor_e_field',
    domain: 'dc_circuits',
    titleAr: 'المكثف الكهربائي والمجال المنتظم بين لوحين',
    titleEn: 'Parallel-Plate Capacitor & Uniform Electric Field',
    subtitleAr: 'حساب السعة الكهربائية والشحنة وشدة المجال E = V / d',
    subtitleEn: 'Plate capacitance, stored charge, and uniform electric field E = V/d',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>مكثف سعته 4 ميكروفاراد وصل بمصدر جهد 12 فولت والمسافة بين لوحيه 2 مم، احسب الشحنة المخزونة وشدة المجال الكهربائي بين لوحيه.</p>',
    suggestedStemEn: '<p>A 4 μF parallel-plate capacitor with 2 mm plate separation is connected to 12 V. Calculate stored charge and E-field.</p>',
    suggestedModelAnswerAr: '<p>Q = C·V = 4 × 12 = 48 μC، وشدة المجال E = V/d = 12 / 0.002 = 6000 فولت/م.</p>',
    suggestedModelAnswerEn: '<p>Q = C·V = 48 μC; E = V/d = 12 / 0.002 = 6000 V/m.</p>',
    scene: makeScene(
      'dc_capacitor_e_field',
      'dc_circuits',
      [
        { id: 'nL', x: 110, y: 80, showDot: true },
        { id: 'nR', x: 430, y: 80, showDot: true },
        { id: 'bL', x: 110, y: 260 },
        { id: 'bR', x: 430, y: 260 },
      ],
      [
        { id: 'cap', kind: 'capacitor', fromId: 'nL', toId: 'nR', label: 'مكثف', value: 4, unit: 'μF', color: '#1d4ed8' },
        { id: 'wR', kind: 'wire', fromId: 'nR', toId: 'bR' },
        { id: 'bat', kind: 'battery', fromId: 'bR', toId: 'bL', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'wL', kind: 'wire', fromId: 'bL', toId: 'nL', arrowDirection: 'forward', arrowLabel: 'ت' },
      ],
      [
        { id: 'gap', x: 270, y: 145, text: 'المسافة ف = ٢ مم  |  E = V / d', style: 'badge' },
      ],
      { showCurrentArrows: true }
    ),
  },
  {
    key: 'em_lorentz_particle',
    domain: 'em_waves',
    titleAr: 'القوة المغناطيسية المؤثرة على شحنة متحركة (لورنتز)',
    titleEn: 'Lorentz Force on Moving Charge in Magnetic Field',
    subtitleAr: 'تمثيل مجال مغناطيسي عمودي للداخل ومسار شحنة موجبة وسرعتها ع',
    subtitleEn: 'Positive charge velocity v entering uniform inward magnetic field B',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>دخل بروتون شحنته 1.6×10⁻¹⁹ كولوم بسرعة 2×10⁶ م/ث عمودياً على مجال مغناطيسي منتظم 0.5 تسلا، احسب القوة المغناطيسية المؤثرة عليه وحدد اتجاهها.</p>',
    suggestedStemEn: '<p>A proton enters a 0.5 T inward magnetic field perpendicularly at 2×10^6 m/s. Find magnetic force magnitude and direction.</p>',
    suggestedModelAnswerAr: '<p>F = q·v·B·sin(90°) = 1.6×10⁻¹⁹ × 2×10⁶ × 0.5 = 1.6×10⁻¹³ نيوتن، ولأعلى حسب قاعدة اليد اليمنى.</p>',
    suggestedModelAnswerEn: '<p>F = q·v·B = 1.6×10^-13 N upward by right-hand rule.</p>',
    scene: makeScene(
      'em_lorentz_particle',
      'em_waves',
      [
        { id: 'b1', x: 240, y: 105 },
        { id: 'b2', x: 350, y: 105 },
        { id: 'b3', x: 240, y: 215 },
        { id: 'b4', x: 350, y: 215 },
        { id: 'q0', x: 95, y: 165, showDot: true, label: '+q' },
        { id: 'vEnd', x: 210, y: 165 },
        { id: 'fEnd', x: 210, y: 80 },
      ],
      [
        { id: 'm1', kind: 'magnetic_field_in', fromId: 'b1', toId: 'b1', color: '#0284c7' },
        { id: 'm2', kind: 'magnetic_field_in', fromId: 'b2', toId: 'b2', color: '#0284c7' },
        { id: 'm3', kind: 'magnetic_field_in', fromId: 'b3', toId: 'b3', color: '#0284c7' },
        { id: 'm4', kind: 'magnetic_field_in', fromId: 'b4', toId: 'b4', color: '#0284c7' },
        { id: 'vel', kind: 'vector_force', fromId: 'q0', toId: 'vEnd', label: 'ع', value: 2e6, unit: 'م/ث', color: '#1d4ed8' },
        { id: 'lorentz', kind: 'vector_force', fromId: 'vEnd', toId: 'fEnd', label: 'ق_مغ', color: '#dc2626' },
      ],
      [{ id: 'bTxt', x: 420, y: 160, text: 'B = ٠.٥ تسلا (للداخل)', color: '#0284c7' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'ac_ideal_transformer',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'المحول الكهربائي المثالي (الابتدائي والثانوي)',
    titleEn: 'Ideal Step-Up / Step-Down Transformer',
    subtitleAr: 'ملفان على قلب حديدي مع مصدر متردد وحمل مقاومة للربط بين عدد اللفات والجهد',
    subtitleEn: 'Primary AC coil coupled magnetically to secondary load resistor',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>محول كهربائي مثالي عدد لفات ملفه الابتدائي 400 لفة ويعمل على جهد 220 فولت، فإذا كان عدد لفات الثانوي 100 لفة ومقاومة الحمل 11 أوم، احسب جهد وتيار الملف الثانوي.</p>',
    suggestedStemEn: '<p>An ideal transformer has Np = 400 turns at 220 V and Ns = 100 turns across an 11 Ω load. Find secondary voltage and current.</p>',
    suggestedModelAnswerAr: '<p>Vs = Vp × (Ns/Np) = 220 × (100/400) = 55 فولت، وتيار الثانوي Is = 55 / 11 = 5 أمبير.</p>',
    suggestedModelAnswerEn: '<p>Vs = 220 × (100/400) = 55 V; Is = 55 / 11 = 5 A.</p>',
    scene: makeScene(
      'ac_ideal_transformer',
      'ac_kirchhoff_bridges',
      [
        { id: 'pTL', x: 80, y: 80 },
        { id: 'pTR', x: 205, y: 80, showDot: true },
        { id: 'pBR', x: 205, y: 260, showDot: true },
        { id: 'pBL', x: 80, y: 260 },
        { id: 'sTL', x: 335, y: 80, showDot: true },
        { id: 'sTR', x: 460, y: 80 },
        { id: 'sBR', x: 460, y: 260 },
        { id: 'sBL', x: 335, y: 260, showDot: true },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'pBL', toId: 'pTL', label: 'V_p', value: 220, unit: 'فولت', color: '#dc2626' },
        { id: 'w1', kind: 'wire', fromId: 'pTL', toId: 'pTR' },
        { id: 'pri', kind: 'inductor', fromId: 'pTR', toId: 'pBR', label: 'N_p = ٤٠٠', color: '#1d4ed8' },
        { id: 'w2', kind: 'wire', fromId: 'pBR', toId: 'pBL' },
        { id: 'sec', kind: 'inductor', fromId: 'sTL', toId: 'sBL', label: 'N_s = ١٠٠', color: '#047857' },
        { id: 'w3', kind: 'wire', fromId: 'sTL', toId: 'sTR' },
        { id: 'load', kind: 'resistor', fromId: 'sTR', toId: 'sBR', label: 'م_حمل', value: 11, unit: 'أوم' },
        { id: 'w4', kind: 'wire', fromId: 'sBR', toId: 'sBL' },
      ],
      [{ id: 'core', x: 270, y: 170, text: '|| قلب حديدي ||', style: 'badge' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_projectile_motion',
    domain: 'mechanics_forces',
    titleAr: 'حركة المقذوفات بزاوية وتحليل السرعة',
    titleEn: 'Projectile Motion Velocity Components',
    subtitleAr: 'إطلاق جسم بزاوية θ بسرعة ابتدائية ع₀ وتحللها إلى مركبتين أفقية ورأسية',
    subtitleEn: 'Launch angle θ with initial velocity v0 and horizontal/vertical axes',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أُطلق مقذوف بسرعة ابتدائية 40 م/ث بزاوية 30° مع الأفق (g = 10 م/ث²). احسب أقصى ارتفاع والمدى الأفقي للمقذوف.</p>',
    suggestedStemEn: '<p>A projectile is launched at 40 m/s at 30° above horizontal (g = 10 m/s^2). Find maximum height and horizontal range.</p>',
    suggestedModelAnswerAr: '<p>ع_ص = 40 sin 30° = 20 م/ث ← أقصى ارتفاع = 20² / 20 = 20 م، وزمن التحليق 4 ث، والمدى = 34.64 × 4 ≈ 138.6 م.</p>',
    suggestedModelAnswerEn: '<p>vy0 = 20 m/s → H = 20 m; T = 4 s; Range R = 40·cos30°·4 ≈ 138.6 m.</p>',
    scene: makeScene(
      'mech_projectile_motion',
      'mechanics_forces',
      [
        { id: 'o', x: 75, y: 265, showDot: true },
        { id: 'gx', x: 475, y: 265 },
        { id: 'gy', x: 75, y: 65 },
        { id: 'v0End', x: 175, y: 165 },
        { id: 'vxEnd', x: 175, y: 265 },
        { id: 'vyEnd', x: 75, y: 165 },
      ],
      [
        { id: 'gnd', kind: 'wire', fromId: 'o', toId: 'gx', color: '#0f172a' },
        { id: 'axY', kind: 'optical_axis', fromId: 'o', toId: 'gy' },
        { id: 'v0', kind: 'vector_force', fromId: 'o', toId: 'v0End', label: 'ع₀', value: 40, unit: 'م/ث', color: '#dc2626' },
        { id: 'vx', kind: 'vector_force', fromId: 'o', toId: 'vxEnd', label: 'ع_س', color: '#1d4ed8' },
        { id: 'vy', kind: 'vector_force', fromId: 'o', toId: 'vyEnd', label: 'ع_ص', color: '#047857' },
      ],
      [
        { id: 'ang', x: 140, y: 245, text: 'θ = ٣٠°', color: '#dc2626' },
        { id: 'rng', x: 350, y: 240, text: 'المدى الأفقي R', style: 'badge' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_inclined_pulley_friction',
    domain: 'mechanics_forces',
    titleAr: 'جسم على مستوى مائل متصل ببكرة مع احتكاك',
    titleEn: 'Inclined Plane + Pulley + Friction Force',
    subtitleAr: 'تحليل قوى الشد والاحتكاك ومركبة الوزن عبر بكرة ملساء عند قمة المستوى',
    subtitleEn: 'Block on incline linked over pulley to hanging counterweight with friction μN',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كتلة 5 كجم موضوعة على مستوى خشن يميل بزاوية 30° ومتصلة بحبل عبر بكرة ملساء بكتلة معلقة 4 كجم. احسب عجلة المجموعة إذا كان μ = 0.2.</p>',
    suggestedStemEn: '<p>A 5 kg block on a rough 30° incline (μ = 0.2) is connected via pulley to a hanging 4 kg mass. Find system acceleration.</p>',
    suggestedModelAnswerAr: '<p>و₂ - (و₁ sin30° + μ·و₁ cos30°) = 40 - (25 + 8.66) = 6.34 نيوتن ← العجلة = 6.34 / 9 ≈ 0.7 م/ث².</p>',
    suggestedModelAnswerEn: '<p>Net force = 40 - (25 + 8.66) = 6.34 N → a = 6.34 / 9 ≈ 0.70 m/s^2.</p>',
    scene: makeScene(
      'mech_inclined_pulley_friction',
      'mechanics_forces',
      [
        { id: 'bL', x: 80, y: 270 },
        { id: 'bR', x: 345, y: 270 },
        { id: 'top', x: 345, y: 115 },
        { id: 'pulA', x: 345, y: 95 },
        { id: 'pulB', x: 380, y: 95 },
        { id: 'm1A', x: 185, y: 195 },
        { id: 'm1B', x: 225, y: 170 },
        { id: 'm2A', x: 380, y: 180 },
        { id: 'm2B', x: 380, y: 220 },
      ],
      [
        { id: 'ramp', kind: 'inclined_plane', fromId: 'bL', toId: 'bR' },
        { id: 'hyp', kind: 'wire', fromId: 'bL', toId: 'top', color: '#0f172a' },
        { id: 'vert', kind: 'wire', fromId: 'top', toId: 'bR', color: '#64748b' },
        { id: 'pul', kind: 'pulley', fromId: 'pulA', toId: 'pulB', label: 'بكرة' },
        { id: 'm1', kind: 'mass_block', fromId: 'm1A', toId: 'm1B', label: 'ك١', value: 5, unit: 'كجم' },
        { id: 'rope1', kind: 'vector_force', fromId: 'm1B', toId: 'pulA', label: 'ش', color: '#1d4ed8' },
        { id: 'rope2', kind: 'wire', fromId: 'pulB', toId: 'm2A' },
        { id: 'm2', kind: 'mass_block', fromId: 'm2A', toId: 'm2B', label: 'ك٢', value: 4, unit: 'كجم' },
      ],
      [{ id: 'ang', x: 135, y: 255, text: '٣٠°  |  μ = ٠.٢', color: '#b91c1c' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'ac_rlc_series_resonance',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة رنين متوالية RLC في التيار المتردد',
    titleEn: 'Series RLC AC Resonance Circuit',
    subtitleAr: 'مقاومة وملف حث ومكثف على التوالي مع مصدر تيار متردد لدراسة المعاوقة والرنين',
    subtitleEn: 'Series R, L, and C components driven by an AC generator',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>دائرة RLC متوالية بها R = 30 Ω و XL = 80 Ω و XC = 40 Ω ومتصلة بمصدر متردد 100 فولت. احسب المعاوقة الكلية Z وشدة التيار الفعال.</p>',
    suggestedStemEn: '<p>A series RLC circuit has R = 30 Ω, XL = 80 Ω, XC = 40 Ω across 100 V AC. Find impedance Z and RMS current.</p>',
    suggestedModelAnswerAr: '<p>Z = √(30² + (80 - 40)²) = 50 أوم، والتيار I = 100 / 50 = 2 أمبير.</p>',
    suggestedModelAnswerEn: '<p>Z = √(30^2 + 40^2) = 50 Ω; I_rms = 100 / 50 = 2 A.</p>',
    scene: makeScene(
      'ac_rlc_series_resonance',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 90, y: 95, showDot: true },
        { id: 'n2', x: 215, y: 95, showDot: true },
        { id: 'n3', x: 340, y: 95, showDot: true },
        { id: 'n4', x: 460, y: 95, showDot: true },
        { id: 'b4', x: 460, y: 250 },
        { id: 'b1', x: 90, y: 250 },
      ],
      [
        { id: 'res', kind: 'resistor', fromId: 'n1', toId: 'n2', label: 'م', value: 30, unit: 'أوم' },
        { id: 'ind', kind: 'inductor', fromId: 'n2', toId: 'n3', label: 'X_L', value: 80, unit: 'أوم', color: '#1d4ed8' },
        { id: 'cap', kind: 'capacitor', fromId: 'n3', toId: 'n4', label: 'X_C', value: 40, unit: 'أوم', color: '#047857' },
        { id: 'wR', kind: 'wire', fromId: 'n4', toId: 'b4' },
        { id: 'ac', kind: 'ac_source', fromId: 'b4', toId: 'b1', label: 'مصدر متردد', value: 100, unit: 'فولت', color: '#dc2626' },
        { id: 'wL', kind: 'wire', fromId: 'b1', toId: 'n1' },
      ],
      [{ id: 'note', x: 275, y: 175, text: 'Z = √(R² + (X_L - X_C)²)', style: 'badge' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_double_slit',
    domain: 'optics_rays',
    titleAr: 'تجربة الشق المزدوج ليونج (تداخل الضوء)',
    titleEn: 'Young’s Double-Slit Interference',
    subtitleAr: 'مصدران مترابطان على الحاجز يسقطان موجتين على حائل الاستقبال لإنتاج الهدب المضيئة',
    subtitleEn: 'Two coherent slit rays converging onto an observation screen at distance D',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في تجربة الشق المزدوج كان البعد بين الشقين d = 0.4 مم وبعد الحائل D = 1.2 م، وطول الموجة 500 نانومتر. احسب المسافة بين هدبتين مضيئتين متتاليتين Δy.</p>',
    suggestedStemEn: '<p>In a double-slit setup with d = 0.4 mm, D = 1.2 m, and λ = 500 nm, find fringe spacing Δy.</p>',
    suggestedModelAnswerAr: '<p>Δy = λ·D / d = (500×10⁻⁹ × 1.2) / (0.4×10⁻³) = 1.5 مم.</p>',
    suggestedModelAnswerEn: '<p>Δy = λ·D / d = 1.5 mm.</p>',
    scene: makeScene(
      'optics_double_slit',
      'optics_rays',
      [
        { id: 's1', x: 110, y: 120, showDot: true, label: 'S₁' },
        { id: 's2', x: 110, y: 220, showDot: true, label: 'S₂' },
        { id: 'scrT', x: 435, y: 55 },
        { id: 'scrB', x: 435, y: 285 },
        { id: 'pHit', x: 435, y: 110, showDot: true, label: 'هدبة مضيئة' },
        { id: 'cHit', x: 435, y: 170, showDot: true, label: 'الهدبة المركزية' },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 's1', toId: 'cHit' },
        { id: 'scr', kind: 'wire', fromId: 'scrT', toId: 'scrB', color: '#0f172a' },
        { id: 'ray1', kind: 'ray_incident', fromId: 's1', toId: 'pHit', color: '#dc2626' },
        { id: 'ray2', kind: 'ray_incident', fromId: 's2', toId: 'pHit', color: '#1d4ed8' },
      ],
      [
        { id: 'dTxt', x: 80, y: 170, text: 'd = ٠.٤ مم' },
        { id: 'DTxt', x: 270, y: 265, text: 'D = ١.٢ م', style: 'badge' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'em_bohr_transitions',
    domain: 'em_waves',
    titleAr: 'مستويات الطاقة في ذرة الهيدروجين (نموذج بور)',
    titleEn: 'Bohr Hydrogen Atom Energy Levels',
    subtitleAr: 'تخطيط مستويات الطاقة الأساسية والمثارة مع سهم انتقال إلكتروني لانبعاث فوتون',
    subtitleEn: 'Discrete energy levels n=1..4 with downward photon emission transition',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب طاقة الفوتون المنبعث عند انتقال إلكترون ذرة الهيدروجين من المستوى الثالث (E₃ = -1.51 eV) إلى المستوى الثاني (E₂ = -3.40 eV).</p>',
    suggestedStemEn: '<p>Compute the emitted photon energy when a hydrogen electron drops from n=3 (-1.51 eV) to n=2 (-3.40 eV).</p>',
    suggestedModelAnswerAr: '<p>ΔE = E₃ - E₂ = -1.51 - (-3.40) = 1.89 إلكترون فولت (متسلسلة بالمر المرئية).</p>',
    suggestedModelAnswerEn: '<p>ΔE = -1.51 - (-3.40) = 1.89 eV (visible Balmer photon).</p>',
    scene: makeScene(
      'em_bohr_transitions',
      'em_waves',
      [
        { id: 'n3L', x: 110, y: 80 },
        { id: 'n3R', x: 390, y: 80 },
        { id: 'n2L', x: 110, y: 165 },
        { id: 'n2R', x: 390, y: 165 },
        { id: 'n1L', x: 110, y: 265 },
        { id: 'n1R', x: 390, y: 265 },
        { id: 'trTop', x: 250, y: 80 },
        { id: 'trBot', x: 250, y: 165 },
      ],
      [
        { id: 'lvl3', kind: 'wire', fromId: 'n3L', toId: 'n3R', color: '#475569' },
        { id: 'lvl2', kind: 'wire', fromId: 'n2L', toId: 'n2R', color: '#1d4ed8' },
        { id: 'lvl1', kind: 'wire', fromId: 'n1L', toId: 'n1R', color: '#0f172a' },
        { id: 'drop', kind: 'vector_force', fromId: 'trTop', toId: 'trBot', label: 'فوتون hν', color: '#dc2626' },
      ],
      [
        { id: 't3', x: 445, y: 80, text: 'n=3 (-1.51 eV)' },
        { id: 't2', x: 445, y: 165, text: 'n=2 (-3.40 eV)' },
        { id: 't1', x: 445, y: 265, text: 'n=1 (-13.6 eV)' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_buoyancy_forces',
    domain: 'mechanics_forces',
    titleAr: 'قاعدة أرخميدس وقوة الطفو والوزن الظاهري',
    titleEn: 'Archimedes Buoyancy & Weight Equilibrium',
    subtitleAr: 'تمثيل جسم معلق داخل سائل مع قوى الوزن للأسفل والطفو والشد للأعلى',
    subtitleEn: 'Submerged mass showing downward weight mg vs upward buoyancy Fb',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كتلة معدنية حجمها 0.002 م³ وكثافتها 2500 كجم/م³ غُمرت كلياً في ماء كثافته 1000 كجم/م³. احسب قوة الطفو وقراءة الميزان الزنبركي.</p>',
    suggestedStemEn: '<p>A 0.002 m^3 block (ρ = 2500 kg/m^3) is submerged in water (1000 kg/m^3). Find buoyancy force and apparent weight.</p>',
    suggestedModelAnswerAr: '<p>الوزن الحقيقي = 50 نيوتن، وقوة الطفو F_b = ρ·V·g = 20 نيوتن ← الوزن الظاهري = 30 نيوتن.</p>',
    suggestedModelAnswerEn: '<p>True weight = 50 N; Buoyancy Fb = 20 N → Apparent weight = 30 N.</p>',
    scene: makeScene(
      'mech_buoyancy_forces',
      'mechanics_forces',
      [
        { id: 'mA', x: 250, y: 165 },
        { id: 'mB', x: 290, y: 165 },
        { id: 'wTop', x: 270, y: 185 },
        { id: 'wBot', x: 270, y: 280 },
        { id: 'bBot', x: 270, y: 145 },
        { id: 'bTop', x: 270, y: 65 },
      ],
      [
        { id: 'blk', kind: 'mass_block', fromId: 'mA', toId: 'mB', label: 'ك', value: 5, unit: 'كجم' },
        { id: 'wt', kind: 'vector_force', fromId: 'wTop', toId: 'wBot', label: 'و', value: 50, unit: 'نيوتن', color: '#dc2626' },
        { id: 'buoy', kind: 'vector_force', fromId: 'bBot', toId: 'bTop', label: 'ق_طفو', value: 20, unit: 'نيوتن', color: '#0284c7' },
      ],
      [{ id: 'liq', x: 115, y: 165, text: 'ماء (ρ = ١٠٠٠ كجم/م³)', style: 'badge', color: '#0284c7' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'kirchhoff_two_loop_batteries',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة كيرشوف — حلقتان وبطاريتان متعاكستان',
    titleEn: 'Kirchhoff 2-Loop Dual-Battery Network',
    subtitleAr: 'حساب شدة التيارات ت١، ت٢، ت٣ في شبكة مغلقة باستخدام قانوني كيرشوف',
    subtitleEn: 'Solve branch currents I1, I2, I3 using Kirchhoff junction & loop rules',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>بتطبيق قانوني كيرشوف على الدائرة الموضحة بالشكل، احسب شدة التيار في كل فرع.</p>',
    suggestedStemEn: '<p>Apply Kirchhoff’s junction and loop laws to find the current in each branch.</p>',
    suggestedModelAnswerAr: '<p>ت١ = ت٢ + ت٣، وبحل معادلات المسارين المغلقين نحصل على ت١ = ٢ أمبير، ت٢ = ١ أمبير، ت٣ = ١ أمبير.</p>',
    suggestedModelAnswerEn: '<p>Using I1 = I2 + I3 and two KVL equations gives branch currents cleanly.</p>',
    scene: makeScene(
      'kirchhoff_two_loop_batteries',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 95, y: 245 },
        { id: 'n2', x: 270, y: 245, showDot: true, label: 'ب' },
        { id: 'n3', x: 445, y: 245 },
        { id: 'n4', x: 445, y: 85 },
        { id: 'n5', x: 270, y: 85, showDot: true, label: 'أ' },
        { id: 'n6', x: 95, y: 85 },
      ],
      [
        { id: 'b1', kind: 'battery', fromId: 'n6', toId: 'n1', label: 'بط١', value: 12, unit: 'فولت' },
        { id: 'r1', kind: 'resistor', fromId: 'n6', toId: 'n5', label: 'م١', value: 4, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت١' },
        { id: 'w1', kind: 'wire', fromId: 'n1', toId: 'n2' },
        { id: 'r2', kind: 'resistor', fromId: 'n5', toId: 'n2', label: 'م٢', value: 6, unit: 'أوم', arrowDirection: 'forward', arrowLabel: 'ت٢' },
        { id: 'r3', kind: 'resistor', fromId: 'n5', toId: 'n4', label: 'م٣', value: 3, unit: 'أوم', arrowDirection: 'reverse', arrowLabel: 'ت٣' },
        { id: 'b2', kind: 'battery', fromId: 'n4', toId: 'n3', label: 'بط٢', value: 9, unit: 'فولت' },
        { id: 'w2', kind: 'wire', fromId: 'n2', toId: 'n3' },
      ]
    ),
  },
  {
    key: 'wheatstone_bridge_balanced',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'قنطرة وتستون المتزنة (إيجاد م_س)',
    titleEn: 'Balanced Wheatstone Bridge Circuit',
    subtitleAr: 'أربع مقاومات على شكل معين يتوسطها جلفانومتر صفرى لقياس المقاومة المجهولة',
    subtitleEn: 'Four-resistor bridge diamond with zero-deflection central galvanometer',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا كانت قراءة الجلفانومتر G تساوي صفراً، فاحسب قيمة المقاومة المجهولة م_س ثم احسب المقاومة المكافئة.</p>',
    suggestedStemEn: '<p>If the galvanometer G reads zero, calculate the unknown resistance Rx and total Req.</p>',
    suggestedModelAnswerAr: '<p>عند الاتزان: م١/م٢ = م٣/م_س ← ٤/٦ = ٨/م_س ← م_س = ١٢ أوم.</p>',
    suggestedModelAnswerEn: '<p>At balance: R1/R2 = R3/Rx → Rx = 12 Ω.</p>',
    scene: makeScene(
      'wheatstone_bridge_balanced',
      'ac_kirchhoff_bridges',
      [
        { id: 'nL', x: 140, y: 165, showDot: true, label: 'أ' },
        { id: 'nT', x: 270, y: 75, showDot: true, label: 'ب' },
        { id: 'nR', x: 400, y: 165, showDot: true, label: 'جـ' },
        { id: 'nB', x: 270, y: 255, showDot: true, label: 'د' },
        { id: 'pL', x: 75, y: 165 },
        { id: 'pR', x: 465, y: 165 },
      ],
      [
        { id: 'inL', kind: 'wire', fromId: 'pL', toId: 'nL', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'inR', kind: 'wire', fromId: 'nR', toId: 'pR', arrowDirection: 'forward', arrowLabel: 'ت' },
        { id: 'r1', kind: 'resistor', fromId: 'nL', toId: 'nT', label: 'م١', value: 4, unit: 'أوم' },
        { id: 'r2', kind: 'resistor', fromId: 'nT', toId: 'nR', label: 'م٢', value: 6, unit: 'أوم' },
        { id: 'r3', kind: 'resistor', fromId: 'nL', toId: 'nB', label: 'م٣', value: 8, unit: 'أوم' },
        { id: 'r4', kind: 'resistor', fromId: 'nB', toId: 'nR', label: 'م_س', color: '#b91c1c' },
        { id: 'g', kind: 'galvanometer', fromId: 'nT', toId: 'nB', label: 'G = 0', color: '#047857' },
      ]
    ),
  },
  {
    key: 'rc_charging_circuit_switch',
    domain: 'dc_circuits',
    titleAr: 'دائرة شحن مكثف (R-C) مع مفتاح',
    titleEn: 'RC Capacitor Charging Loop',
    subtitleAr: 'بطارية ومفتاح ومقاومة ومكثف متصلان على التوالي لحساب ثابت الزمن والشحنة العظمى',
    subtitleEn: 'Series DC source, switch, resistor & capacitor for time constant τ = RC',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب ثابت الزمن للدائرة (τ = م × س) وأقصى شحنة يكتسبها المكثف بعد غلق المفتاح تماماً.</p>',
    suggestedStemEn: '<p>Find the RC time constant τ and maximum charge stored on the capacitor.</p>',
    suggestedModelAnswerAr: '<p>τ = 1000 × 20×10⁻⁶ = 0.02 ثانية، والشحنة العظمى Q = C·V = 240 ميكروكولوم.</p>',
    suggestedModelAnswerEn: '<p>τ = RC = 0.02 s; Q_max = C·V = 240 μC.</p>',
    scene: makeScene(
      'rc_charging_circuit_switch',
      'dc_circuits',
      [
        { id: 'n1', x: 120, y: 245 },
        { id: 'n2', x: 420, y: 245 },
        { id: 'n3', x: 420, y: 95 },
        { id: 'n4', x: 270, y: 95 },
        { id: 'n5', x: 120, y: 95 },
      ],
      [
        { id: 'bat', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'sw', kind: 'switch_open', fromId: 'n2', toId: 'n3', label: 'مفتاح' },
        { id: 'cap', kind: 'capacitor', fromId: 'n3', toId: 'n4', label: 'س', value: 20, unit: 'ميكروفاراد' },
        { id: 'res', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م', value: 1000, unit: 'أوم' },
        { id: 'w', kind: 'wire', fromId: 'n5', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'ac_rl_impedance_series',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة تيار متردد (مقاومة + ملف حث R-L)',
    titleEn: 'AC Series R-L Impedance Circuit',
    subtitleAr: 'مصدر تيار متردد متصل بمقاومة أومية وملف حث ذي مفاعلة حسية مع أميتر حراري',
    subtitleEn: 'AC source driving series resistor and inductor with RMS ammeter',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا كانت المفاعلة الحثية للملف ٤٠ أوم والمقاومة الأومية ٣٠ أوم، احسب المعاوقة الكلية Z وقراءة الأميتر الحراري.</p>',
    suggestedStemEn: '<p>Given XL = 40 Ω and R = 30 Ω with 100 V AC source, find total impedance Z and current I.</p>',
    suggestedModelAnswerAr: '<p>Z = √(30² + 40²) = 50 أوم ← ت = 100 / 50 = 2 أمبير.</p>',
    suggestedModelAnswerEn: '<p>Z = 50 Ω → I = 100 / 50 = 2 A.</p>',
    scene: makeScene(
      'ac_rl_impedance_series',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 125, y: 245 },
        { id: 'n2', x: 415, y: 245 },
        { id: 'n3', x: 415, y: 95 },
        { id: 'n4', x: 270, y: 95 },
        { id: 'n5', x: 125, y: 95 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'n1', toId: 'n2', label: 'جـ_فعال', value: 100, unit: 'فولت' },
        { id: 'am', kind: 'ammeter', fromId: 'n2', toId: 'n3', label: 'أميتر حراري' },
        { id: 'ind', kind: 'inductor', fromId: 'n3', toId: 'n4', label: 'مفاعلة حثية ٤٠ أوم' },
        { id: 'res', kind: 'resistor', fromId: 'n4', toId: 'n5', label: 'م', value: 30, unit: 'أوم' },
        { id: 'w', kind: 'wire', fromId: 'n5', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'lenz_solenoid_magnet',
    domain: 'em_waves',
    titleAr: 'الحث الكهرومغناطيسي وقانون لنز (ملف لولبي وجلفانومتر)',
    titleEn: 'Lenz’s Law — Solenoid & Galvanometer',
    subtitleAr: 'ملف لولبي متصل بجلفانومتر حساس لدراسة اتجاه التيار المستحث عند تقريب مغناطيس',
    subtitleEn: 'Solenoid connected to zero-center galvanometer under magnetic flux change',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>حدّد اتجاه التيار المستحث في الملف ونوع القطب المتكون عند الطرف القريب لحظة تقريب القطب الشمالي للمغناطيس.</p>',
    suggestedStemEn: '<p>Determine the induced current direction and pole formed when the N-pole approaches the solenoid.</p>',
    suggestedModelAnswerAr: '<p>يتكون قطب شمالي مشابه عند الوجه القريب لمقاومة الاقتراب (قانون لنز)، وينحرف مؤشر الجلفانومتر لحظياً.</p>',
    suggestedModelAnswerEn: '<p>A North pole forms at the near end to oppose the approaching magnet (Lenz’s law).</p>',
    scene: makeScene(
      'lenz_solenoid_magnet',
      'em_waves',
      [
        { id: 'sL', x: 120, y: 125 },
        { id: 'sR', x: 310, y: 125 },
        { id: 'bR', x: 310, y: 245 },
        { id: 'bL', x: 120, y: 245 },
        { id: 'm1', x: 465, y: 125 },
        { id: 'm2', x: 365, y: 125 },
      ],
      [
        { id: 'sol', kind: 'solenoid', fromId: 'sL', toId: 'sR', label: 'ملف لولبي (N لفة)' },
        { id: 'w1', kind: 'wire', fromId: 'sR', toId: 'bR' },
        { id: 'gal', kind: 'galvanometer', fromId: 'bR', toId: 'bL', label: 'G' },
        { id: 'w2', kind: 'wire', fromId: 'bL', toId: 'sL' },
        { id: 'vel', kind: 'vector_force', fromId: 'm1', toId: 'm2', label: 'حركة المغناطيس (N)', color: '#b91c1c' },
      ],
      [{ id: 'mag', x: 425, y: 85, text: '[ S  |  N ]', style: 'badge', boxStyle: 'solid', color: '#0f172a' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_concave_lens_virtual',
    domain: 'optics_rays',
    titleAr: 'العدسة المقعرة (المفرقة) وتكون الصورة التقديرية المصغرة',
    titleEn: 'Concave Diverging Lens — Virtual Image',
    subtitleAr: 'مسار شعاع موازٍ وشعاع مار بالمركز البصري لتكوين صورة تقديرية معتدلة مصغرة',
    subtitleEn: 'Principal rays through a diverging concave lens forming a virtual upright image',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>ارسم مسار الأشعة وحدّد صفات الصورة المتكونة لجسم موضوع أمام عدسة مقعرة.</p>',
    suggestedStemEn: '<p>Trace the rays through the concave lens and state the image properties.</p>',
    suggestedModelAnswerAr: '<p>الصورة دائماً تقديرية، معتدلة، ومصغرة، وتقع بين الجسم والعدسة في نفس جهة الجسم.</p>',
    suggestedModelAnswerEn: '<p>Always virtual, upright, and diminished on the object side.</p>',
    scene: makeScene(
      'optics_concave_lens_virtual',
      'optics_rays',
      [
        { id: 'axL', x: 55, y: 185 },
        { id: 'axR', x: 485, y: 185 },
        { id: 'lT', x: 285, y: 75 },
        { id: 'lB', x: 285, y: 295 },
        { id: 'oB', x: 135, y: 185, label: 'الجسم' },
        { id: 'oT', x: 135, y: 110 },
        { id: 'lHit', x: 285, y: 110 },
        { id: 'cHit', x: 285, y: 185, showDot: true, label: 'ص' },
        { id: 'fL', x: 205, y: 185, showDot: true, label: 'ب' },
        { id: 'divEnd', x: 435, y: 65 },
        { id: 'iB', x: 222, y: 185, label: 'الصورة' },
        { id: 'iT', x: 222, y: 144 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'ln', kind: 'lens_concave', fromId: 'lT', toId: 'lB', label: 'عدسة مقعرة' },
        { id: 'obj', kind: 'object_arrow', fromId: 'oB', toId: 'oT', color: '#0f172a' },
        { id: 'r1', kind: 'ray_incident', fromId: 'oT', toId: 'lHit', color: '#dc2626' },
        { id: 'r2', kind: 'ray_incident', fromId: 'lHit', toId: 'divEnd', color: '#dc2626' },
        { id: 'rv', kind: 'ray_virtual', fromId: 'fL', toId: 'lHit', color: '#0284c7' },
        { id: 'r3', kind: 'ray_incident', fromId: 'oT', toId: 'cHit', color: '#1d4ed8' },
        { id: 'img', kind: 'image_arrow', fromId: 'iB', toId: 'iT', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_concave_mirror_beyond_c',
    domain: 'optics_rays',
    titleAr: 'المرآة المقعرة وتكون صورة حقيقية مقلوبة',
    titleEn: 'Concave Mirror — Real Inverted Image',
    subtitleAr: 'جسم بعد مركز التكور وتكون صورة حقيقية مقلوبة مصغرة بين البؤرة والمركز',
    subtitleEn: 'Object beyond C producing a real, inverted, diminished image between F and C',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>وضع جسم على بعد أكبر من ضعف البعد البؤري أمام مرآة مقعرة. حدد موضع وخواص الصورة المتكونة.</p>',
    suggestedStemEn: '<p>An object sits beyond 2f in front of a concave mirror. Locate and describe the image.</p>',
    suggestedModelAnswerAr: '<p>تتكون الصورة حقيقية، مقلوبة، ومصغرة بين البؤرة (ب) ومركز التكور (م).</p>',
    suggestedModelAnswerEn: '<p>Real, inverted, and diminished between focal point F and center C.</p>',
    scene: makeScene(
      'optics_concave_mirror_beyond_c',
      'optics_rays',
      [
        { id: 'axL', x: 55, y: 175 },
        { id: 'axR', x: 455, y: 175 },
        { id: 'mT', x: 420, y: 80 },
        { id: 'mB', x: 420, y: 270 },
        { id: 'F', x: 335, y: 175, showDot: true, label: 'ب' },
        { id: 'C', x: 250, y: 175, showDot: true, label: 'م' },
        { id: 'oB', x: 135, y: 175, label: 'الجسم' },
        { id: 'oT', x: 135, y: 105 },
        { id: 'mHit1', x: 420, y: 105 },
        { id: 'iB', x: 292, y: 175 },
        { id: 'iT', x: 292, y: 215, label: 'الصورة' },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'mir', kind: 'mirror_concave', fromId: 'mT', toId: 'mB', label: 'مرآة مقعرة' },
        { id: 'obj', kind: 'object_arrow', fromId: 'oB', toId: 'oT', color: '#0f172a' },
        { id: 'r1', kind: 'ray_incident', fromId: 'oT', toId: 'mHit1', color: '#dc2626' },
        { id: 'r2', kind: 'ray_incident', fromId: 'mHit1', toId: 'iT', color: '#dc2626' },
        { id: 'img', kind: 'image_arrow', fromId: 'iB', toId: 'iT', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_convex_mirror_security',
    domain: 'optics_rays',
    titleAr: 'المرآة المحدبة (المفرقة) وصورتها المصغرة',
    titleEn: 'Convex Diverging Mirror Ray Diagram',
    subtitleAr: 'مرآة محدبة تعطي مجال رؤية واسعاً وصورة تقديرية معتدلة مصغرة خلف المرآة',
    subtitleEn: 'Convex mirror producing an upright diminished virtual image behind the mirror',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>لماذا تُستخدم المرآة المحدبة على يمين ويسار السائق؟ وضح من الرسم صفات الصورة المتكونة.</p>',
    suggestedStemEn: '<p>Why are convex mirrors used as side-view mirrors? State the image properties shown.</p>',
    suggestedModelAnswerAr: '<p>لأنها تكوّن دائماً صورة تقديرية، معتدلة، ومصغرة فتكشف مسافة واسعة خلف السيارة.</p>',
    suggestedModelAnswerEn: '<p>Because they always form upright, diminished virtual images giving a wide field of view.</p>',
    scene: makeScene(
      'optics_convex_mirror_security',
      'optics_rays',
      [
        { id: 'axL', x: 60, y: 175 },
        { id: 'axR', x: 465, y: 175 },
        { id: 'mT', x: 315, y: 80 },
        { id: 'mB', x: 315, y: 270 },
        { id: 'F', x: 390, y: 175, showDot: true, label: 'ب' },
        { id: 'oB', x: 145, y: 175, label: 'الجسم' },
        { id: 'oT', x: 145, y: 105 },
        { id: 'hit', x: 315, y: 105 },
        { id: 'refEnd', x: 175, y: 55 },
        { id: 'iB', x: 358, y: 175 },
        { id: 'iT', x: 358, y: 146, label: 'صورة تقديرية' },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'mir', kind: 'mirror_convex', fromId: 'mT', toId: 'mB', label: 'مرآة محدبة' },
        { id: 'obj', kind: 'object_arrow', fromId: 'oB', toId: 'oT', color: '#0f172a' },
        { id: 'r1', kind: 'ray_incident', fromId: 'oT', toId: 'hit', color: '#dc2626' },
        { id: 'r2', kind: 'ray_incident', fromId: 'hit', toId: 'refEnd', color: '#dc2626' },
        { id: 'rv', kind: 'ray_virtual', fromId: 'hit', toId: 'F', color: '#0284c7' },
        { id: 'img', kind: 'image_arrow', fromId: 'iB', toId: 'iT', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_hooke_spring_vertical',
    domain: 'mechanics_forces',
    titleAr: 'قانون هوك — اتزان نابض رأسي وكتلة معلقة',
    titleEn: 'Hooke’s Law — Vertical Spring Equilibrium',
    subtitleAr: 'نابض ثابت مرونته k معلق رأسياً من سقف ثابت ويحمل كتلة متزنة تحت تأثير وزنها',
    subtitleEn: 'Vertical spring (stiffness k) supporting suspended mass m in static equilibrium',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>عُلّقت كتلة 2 كجم بنهاية نابض ثابت مرونته 200 نيوتن/م. احسب مقدار الاستطالة Δx عند الاتزان (ع = 10 م/ث²).</p>',
    suggestedStemEn: '<p>A 2 kg mass hangs from a spring with k = 200 N/m. Find extension Δx at equilibrium (g = 10 m/s²).</p>',
    suggestedModelAnswerAr: '<p>قوة الشد = الوزن = 2 × 10 = 20 نيوتن ← Δx = 20 / 200 = 0.1 م (10 سم).</p>',
    suggestedModelAnswerEn: '<p>kx = mg → Δx = 20 / 200 = 0.1 m (10 cm).</p>',
    scene: makeScene(
      'mech_hooke_spring_vertical',
      'mechanics_forces',
      [
        { id: 'ceilL', x: 185, y: 45 },
        { id: 'ceilM', x: 270, y: 45, showDot: true },
        { id: 'ceilR', x: 355, y: 45 },
        { id: 'spBot', x: 270, y: 175 },
        { id: 'mL', x: 245, y: 195 },
        { id: 'mR', x: 295, y: 195 },
        { id: 'wTop', x: 270, y: 215 },
        { id: 'wBot', x: 270, y: 295 },
      ],
      [
        { id: 'c1', kind: 'wire', fromId: 'ceilL', toId: 'ceilR', color: '#0f172a' },
        { id: 'spr', kind: 'spring', fromId: 'ceilM', toId: 'spBot', label: 'ثابت النابض', value: 200, unit: 'نيوتن/م', labelDx: 68, labelDy: 0 },
        { id: 'wLk', kind: 'wire', fromId: 'spBot', toId: 'mL', color: '#0f172a' },
        { id: 'blk', kind: 'mass_block', fromId: 'mL', toId: 'mR', label: 'ك', value: 2, unit: 'كجم' },
        { id: 'wt', kind: 'vector_force', fromId: 'wTop', toId: 'wBot', label: 'و', value: 20, unit: 'نيوتن', color: '#b91c1c', labelDx: 44, labelDy: 0 },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_torque_seesaw_three',
    domain: 'mechanics_forces',
    titleAr: 'اتزان العزوم على عارضة أفقية (الرافعة)',
    titleEn: 'Rotational Torque Balance Beam',
    subtitleAr: 'عارضة متزنة على نقطة ارتكاز تحت تأثير أوزان مختلفة على مسافات محددة',
    subtitleEn: 'Balanced horizontal lever about a pivot with asymmetric downward forces',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا اتزنت العارضة أفقياً حول نقطة الارتكاز، احسب قيمة القوة المجهولة ق₂ على البعد المبين.</p>',
    suggestedStemEn: '<p>If the beam is in rotational equilibrium, calculate the unknown force F2.</p>',
    suggestedModelAnswerAr: '<p>مجموع العزوم مع عقارب الساعة = ضدها ← 30 × 2 = ق₂ × 1.5 ← ق₂ = 40 نيوتن.</p>',
    suggestedModelAnswerEn: '<p>Clockwise torque = Counter-clockwise torque → 30 × 2 = F2 × 1.5 → F2 = 40 N.</p>',
    scene: makeScene(
      'mech_torque_seesaw_three',
      'mechanics_forces',
      [
        { id: 'bL', x: 95, y: 155, showDot: true },
        { id: 'piv', x: 295, y: 155, showDot: true, label: 'محور الارتكاز' },
        { id: 'bR', x: 445, y: 155, showDot: true },
        { id: 'f1End', x: 95, y: 245 },
        { id: 'f2End', x: 445, y: 255 },
        { id: 'pivBase', x: 295, y: 110 },
      ],
      [
        { id: 'beam', kind: 'wire', fromId: 'bL', toId: 'bR', color: '#0f172a' },
        { id: 'f1', kind: 'vector_force', fromId: 'bL', toId: 'f1End', label: 'ق₁', value: 30, unit: 'نيوتن', color: '#1d4ed8', labelDx: 42 },
        { id: 'f2', kind: 'vector_force', fromId: 'bR', toId: 'f2End', label: 'ق₂ = ؟', color: '#b91c1c', labelDx: -42 },
        { id: 'sup', kind: 'vector_force', fromId: 'piv', toId: 'pivBase', label: 'ر', color: '#047857', labelDx: 18 },
      ],
      [
        { id: 'd1', x: 195, y: 138, text: '٢ م', style: 'badge' },
        { id: 'd2', x: 370, y: 138, text: '١.٥ م', style: 'badge' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'em_standing_wave_harmonic',
    domain: 'em_waves',
    titleAr: 'الموجة الموقوفة — العقد والبطون والطول الموجي',
    titleEn: 'Standing Wave Harmonics & Wavelength',
    subtitleAr: 'تمثيل موجة جيبية متكاملة لتحديد عدد القطاعات والطول الموجي λ والتردد',
    subtitleEn: 'Sinusoidal wave profile illustrating wavelength λ, crests, and nodes',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا كانت المسافة الكلية الموضحة 60 سم، فاحسب الطول الموجي λ للموجة، ثم أوجد سرعتها إذا كان التردد 50 هرتز.</p>',
    suggestedStemEn: '<p>If the total span shown is 60 cm, find the wavelength λ and wave speed at f = 50 Hz.</p>',
    suggestedModelAnswerAr: '<p>عدد الموجات الكاملة = 1.5 موجة ← λ = 60 / 1.5 = 40 سم = 0.4 م ← ع = 0.4 × 50 = 20 م/ث.</p>',
    suggestedModelAnswerEn: '<p>1.5 wavelengths span 60 cm → λ = 0.4 m; v = λf = 20 m/s.</p>',
    scene: makeScene(
      'em_standing_wave_harmonic',
      'em_waves',
      [
        { id: 'axL', x: 65, y: 170, showDot: true },
        { id: 'axR', x: 475, y: 170, showDot: true },
        { id: 'wL', x: 90, y: 170 },
        { id: 'wR', x: 450, y: 170 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'wv', kind: 'wave_sine', fromId: 'wL', toId: 'wR', label: 'موجة جيبية (٦٠ سم)', color: '#1d4ed8' },
      ],
      [{ id: 'note', x: 270, y: 265, text: 'عقدة  ·  بطن  ·  عقدة', style: 'badge', color: '#0f172a' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'logic_comparator_three_gate',
    domain: 'logic_gates',
    titleAr: 'دائرة بوابات منطقية ثلاثية (AND + OR ← NOT)',
    titleEn: '3-Gate Combinational Logic (AND + OR → NOT)',
    subtitleAr: 'تحليل المخرج النهائي Y بدلالة المداخل A و B وتعبير الجبر البوليني',
    subtitleEn: 'Evaluate final output Y = NOT( (A·B) + (A+B) ) using truth table',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أكمل جدول الحقيقة للدائرة المنطقية المقابلة، وأوجد قيمة المخرج Y عندما A = 1 و B = 0.</p>',
    suggestedStemEn: '<p>Complete the truth table and find output Y when A = 1 and B = 0.</p>',
    suggestedModelAnswerAr: '<p>عند A=1, B=0: خرج AND = 0، خرج OR = 1، ومن ثم دخل NOT = 1 ← المخرج النهائي Y = 0.</p>',
    suggestedModelAnswerEn: '<p>When A=1, B=0 → AND=0, OR=1 → final NOT output Y = 0.</p>',
    scene: makeScene(
      'logic_comparator_three_gate',
      'logic_gates',
      [
        { id: 'a1', x: 95, y: 115, label: 'A' },
        { id: 'a2', x: 205, y: 115 },
        { id: 'b1', x: 95, y: 225, label: 'B' },
        { id: 'b2', x: 205, y: 225 },
        { id: 'mid', x: 275, y: 170, showDot: true },
        { id: 'ne', x: 390, y: 170 },
        { id: 'out', x: 465, y: 170, label: 'Y' },
      ],
      [
        { id: 'g1', kind: 'logic_and', fromId: 'a1', toId: 'a2', label: 'AND' },
        { id: 'g2', kind: 'logic_or', fromId: 'b1', toId: 'b2', label: 'OR' },
        { id: 'w1', kind: 'wire', fromId: 'a2', toId: 'mid' },
        { id: 'w2', kind: 'wire', fromId: 'b2', toId: 'mid' },
        { id: 'g3', kind: 'logic_not', fromId: 'mid', toId: 'ne', label: 'NOT' },
        { id: 'w3', kind: 'wire', fromId: 'ne', toId: 'out' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'dc_wheatstone_balanced',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'قنطرة ويتستون المتزنة — انعدام تيار الجلفانومتر',
    titleEn: 'Balanced Wheatstone Bridge Circuit',
    subtitleAr: 'حساب المقاومة المجهولة عند تساوي نسبة أضلاع القنطرة وانعدام انحراف الجلفانومتر',
    subtitleEn: 'Solve unknown Rx using Wheatstone ratio R1/R2 = R3/Rx at null deflection',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في القنطرة المبينة بالشكل، إذا كانت قراءة الجلفانومتر G تساوي صفراً، فاحسب قيمة المقاومة المجهولة م_س.</p>',
    suggestedStemEn: '<p>In the Wheatstone bridge shown, if the galvanometer reads zero, calculate Rx.</p>',
    suggestedModelAnswerAr: '<p>عند الاتزان: م١ / م٢ = م٣ / م_س ← ٤ / ٦ = ٨ / م_س ← م_س = ١٢ أوم.</p>',
    suggestedModelAnswerEn: '<p>At null balance: 4 / 6 = 8 / Rx → Rx = 12 Ω.</p>',
    scene: makeScene(
      'dc_wheatstone_balanced',
      'ac_kirchhoff_bridges',
      [
        { id: 'srcL', x: 75, y: 175 },
        { id: 'srcB1', x: 75, y: 295 },
        { id: 'srcB2', x: 465, y: 295 },
        { id: 'nL', x: 165, y: 175, showDot: true, label: 'د' },
        { id: 'nT', x: 270, y: 80, showDot: true, label: 'أ' },
        { id: 'nB', x: 270, y: 250, showDot: true, label: 'جـ' },
        { id: 'nR', x: 375, y: 175, showDot: true, label: 'ب' },
        { id: 'srcR', x: 465, y: 175 },
      ],
      [
        { id: 'bat', kind: 'battery', fromId: 'srcB1', toId: 'srcB2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'wL1', kind: 'wire', fromId: 'srcB1', toId: 'srcL' },
        { id: 'wL2', kind: 'wire', fromId: 'srcL', toId: 'nL' },
        { id: 'wR1', kind: 'wire', fromId: 'nR', toId: 'srcR' },
        { id: 'wR2', kind: 'wire', fromId: 'srcR', toId: 'srcB2' },
        { id: 'r1', kind: 'resistor', fromId: 'nL', toId: 'nT', label: 'م١', value: 4, unit: 'أوم' },
        { id: 'r2', kind: 'resistor', fromId: 'nT', toId: 'nR', label: 'م٢', value: 6, unit: 'أوم' },
        { id: 'r3', kind: 'resistor', fromId: 'nL', toId: 'nB', label: 'م٣', value: 8, unit: 'أوم' },
        { id: 'rx', kind: 'resistor', fromId: 'nB', toId: 'nR', label: 'م_س', value: 12, unit: 'أوم' },
        { id: 'g', kind: 'galvanometer', fromId: 'nT', toId: 'nB', label: 'G', value: 20, unit: 'أوم', color: '#047857' },
      ]
    ),
  },
  {
    key: 'ac_rlc_series_impedance_phase',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة تيار متردد RLC — المعاوقة وزاوية الطور',
    titleEn: 'AC Series RLC Impedance & Phase Angle',
    subtitleAr: 'مصدر متردد ٢٢٠ فولت مع مقاومة وملف حث ومكثف لحساب المعاوقة الكلية Z وشدة التيار الفعال',
    subtitleEn: '220V AC source with R, XL, XC in series to evaluate total impedance Z and Irms',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب المعاوقة الكلية (Z) للدائرة المقابلة، وشدة التيار الفعال، ثم حدد خواص الدائرة (حثية أم سعوية) وزاوية الطور.</p>',
    suggestedStemEn: '<p>Find total impedance Z, RMS current, and phase angle φ for the AC RLC circuit shown.</p>',
    suggestedModelAnswerAr: '<p>Z = √(R² + (XL − XC)²) = √(30² + (80 − 40)²) = 50 أوم · I = 220 / 50 = 4.4 أمبير · الدائرة حثية بزاوية طور 53.1°.</p>',
    suggestedModelAnswerEn: '<p>Z = √(30² + (80 − 40)²) = 50 Ω · I_rms = 220 / 50 = 4.4 A · Inductive (φ = 53.1°).</p>',
    scene: makeScene(
      'ac_rlc_series_impedance_phase',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 115, y: 245 },
        { id: 'n2', x: 425, y: 245 },
        { id: 'n3', x: 425, y: 95 },
        { id: 'n4', x: 315, y: 95 },
        { id: 'n5', x: 215, y: 95 },
        { id: 'n6', x: 115, y: 95 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'n1', toId: 'n2', label: 'متردد', value: 220, unit: 'فولت' },
        { id: 'am', kind: 'ammeter', fromId: 'n2', toId: 'n3', label: 'أميتر' },
        { id: 'r', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م', value: 30, unit: 'أوم' },
        { id: 'l', kind: 'inductor', fromId: 'n4', toId: 'n5', label: 'م_ح', value: 80, unit: 'أوم' },
        { id: 'c', kind: 'capacitor', fromId: 'n5', toId: 'n6', label: 'م_س', value: 40, unit: 'أوم' },
        { id: 'w', kind: 'wire', fromId: 'n6', toId: 'n1', arrowDirection: 'forward', arrowLabel: 'ت' },
      ]
    ),
  },
  {
    key: 'mech_atwood_pulley_system',
    domain: 'mechanics_forces',
    titleAr: 'آلة آتوود — بكرة ملساء وكتلتان معلقتان',
    titleEn: 'Atwood Machine — Pulley & Hanging Masses',
    subtitleAr: 'حساب عجلة المجموعة وقوة الشد في الخيط المار على بكرة ملساء خفيفة',
    subtitleEn: 'Calculate system acceleration a and rope tension T for connected masses over a frictionless pulley',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>تتدلى كتلتان 4 كجم و 6 كجم من طرفي خيط يمر على بكرة ملساء. احسب عجلة الحركة وقوة الشد في الخيط (د = 10 م/ث²).</p>',
    suggestedStemEn: '<p>Masses of 4 kg and 6 kg hang over a smooth pulley. Find acceleration a and tension T (g = 10 m/s²).</p>',
    suggestedModelAnswerAr: '<p>العجلة جـ = (60 − 40) / (6 + 4) = 2 م/ث² · قوة الشد ش = 4 × (10 + 2) = 48 نيوتن.</p>',
    suggestedModelAnswerEn: '<p>a = (60 − 40) / (6 + 4) = 2 m/s² · T = 4 × (10 + 2) = 48 N.</p>',
    scene: makeScene(
      'mech_atwood_pulley_system',
      'mechanics_forces',
      [
        { id: 'ceilL', x: 225, y: 40 },
        { id: 'ceilM', x: 270, y: 40, showDot: true },
        { id: 'ceilR', x: 315, y: 40 },
        { id: 'pL', x: 245, y: 95 },
        { id: 'pR', x: 295, y: 95 },
        { id: 'm1T', x: 245, y: 185 },
        { id: 'm1B', x: 245, y: 225 },
        { id: 'm2T', x: 295, y: 215 },
        { id: 'm2B', x: 295, y: 255 },
        { id: 'w1End', x: 245, y: 290 },
        { id: 'w2End', x: 295, y: 320 },
      ],
      [
        { id: 'sup', kind: 'wire', fromId: 'ceilL', toId: 'ceilR', color: '#0f172a' },
        { id: 'stem', kind: 'wire', fromId: 'ceilM', toId: 'pL', color: '#0f172a' },
        { id: 'pul', kind: 'pulley', fromId: 'pL', toId: 'pR', label: 'بكرة' },
        { id: 'rop1', kind: 'wire', fromId: 'pL', toId: 'm1T', color: '#0f172a' },
        { id: 'rop2', kind: 'wire', fromId: 'pR', toId: 'm2T', color: '#0f172a' },
        { id: 'blk1', kind: 'mass_block', fromId: 'm1T', toId: 'm1B', label: 'ك₁', value: 4, unit: 'كجم' },
        { id: 'blk2', kind: 'mass_block', fromId: 'm2T', toId: 'm2B', label: 'ك₂', value: 6, unit: 'كجم' },
        { id: 'f1', kind: 'vector_force', fromId: 'm1B', toId: 'w1End', label: 'و₁', value: 40, unit: 'نيوتن', color: '#1d4ed8', labelDx: -36 },
        { id: 'f2', kind: 'vector_force', fromId: 'm2B', toId: 'w2End', label: 'و₂', value: 60, unit: 'نيوتن', color: '#b91c1c', labelDx: 36 },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'ac_ideal_step_down_transformer',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'محول كهربائي خافض للجهد (مثالي)',
    titleEn: 'Ideal Step-Down Transformer Circuit',
    subtitleAr: 'حساب الجهد الثانوي والتيار الابتدائي والثانوي بنسبة عدد اللفات N₁ : N₂',
    subtitleEn: 'Calculate secondary voltage Vs, load current Is, and primary current Ip',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>محول كهربائي مثالي يتصل ملفه الابتدائي بمصدر متردد ج<sub>١</sub> = 220 فولت، وعدد لفات ملفه الابتدائي 1000 لفة والثانوي 100 لفة، وموصل بمقاومة حمل 11 أوم. احسب جهد الملف الثانوي وتياره.</p>',
    suggestedStemEn: '<p>An ideal transformer with N₁ = 1000 turns and N₂ = 100 turns connects a 220 V AC primary to an 11 Ω load. Find Vs and Is.</p>',
    suggestedModelAnswerAr: '<p>ج₂ / ج₁ = N₂ / N₁ ← ج₂ = 220 × (100/1000) = 22 فولت · ت₂ = 22 / 11 = 2 أمبير · ت₁ = 0.2 أمبير.</p>',
    suggestedModelAnswerEn: '<p>Vs = 220 × (100/1000) = 22 V · Is = 22 / 11 = 2 A · Ip = 0.2 A.</p>',
    scene: makeScene(
      'ac_ideal_step_down_transformer',
      'ac_kirchhoff_bridges',
      [
        { id: 'p1', x: 100, y: 105 },
        { id: 'p2', x: 100, y: 235 },
        { id: 'tL', x: 225, y: 170 },
        { id: 'tR', x: 315, y: 170 },
        { id: 's1', x: 440, y: 105 },
        { id: 's2', x: 440, y: 235 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'p1', toId: 'p2', label: 'ج_١', value: 220, unit: 'فولت', labelDx: -16 },
        { id: 'w1', kind: 'wire', fromId: 'p1', toId: 'tL' },
        { id: 'w2', kind: 'wire', fromId: 'p2', toId: 'tL' },
        { id: 'tr', kind: 'transformer', fromId: 'tL', toId: 'tR', label: 'N_1:N_2 = ١٠:١' },
        { id: 'w3', kind: 'wire', fromId: 'tR', toId: 's1' },
        { id: 'w4', kind: 'wire', fromId: 'tR', toId: 's2' },
        { id: 'rl', kind: 'resistor', fromId: 's1', toId: 's2', label: 'م_حمل', value: 11, unit: 'أوم', flip: true },
      ],
      [
        { id: 'np', x: 165, y: 80, text: 'N_1 = ١٠٠٠ لفة', style: 'badge' },
        { id: 'ns', x: 375, y: 80, text: 'N_2 = ١٠٠ لفة', style: 'badge' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'dc_fuse_protected_appliance',
    domain: 'dc_circuits',
    titleAr: 'دائرة حماية الأجهزة بالمنصهر وقانون القدرة',
    titleEn: 'Safety Fuse & Appliance Power Rating',
    subtitleAr: 'اختيار سعة المنصهر المناسب لحماية جهاز يعمل بقدرة محددة عند تلف الدائرة',
    subtitleEn: 'Evaluate current I = P/V and verify safe fuse current rating',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>تغذي دائرة بجهد ٢٢٠ فولت مصباحين متوازيين قدرة كل منهما ٦٦٠ وات مع منصهر أمان سعته ٥ أمبير. احسب شدة التيار الكلي وهل ينصهر سلك الأمان أم لا؟</p>',
    suggestedStemEn: '<p>A 220 V supply feeds two parallel 660 W lamps through a 5 A fuse. Find total current and determine if the fuse blows.</p>',
    suggestedModelAnswerAr: '<p>القدرة الكلية = ١٣٢٠ وات ← ت = ١٣٢٠ / ٢٢٠ = ٦ أمبير > ٥ أمبير ← ينصهر المنصهر لحماية الدائرة.</p>',
    suggestedModelAnswerEn: '<p>P_total = 1320 W → I = 1320 / 220 = 6 A > 5 A → Fuse melts to break the circuit.</p>',
    scene: makeScene(
      'dc_fuse_protected_appliance',
      'dc_circuits',
      [
        { id: 'n1', x: 95, y: 245 },
        { id: 'n2', x: 95, y: 95 },
        { id: 'n3', x: 215, y: 95 },
        { id: 'n4', x: 325, y: 95, showDot: true },
        { id: 'n5', x: 445, y: 95 },
        { id: 'n6', x: 445, y: 245 },
        { id: 'n7', x: 325, y: 245, showDot: true },
      ],
      [
        { id: 'bat', kind: 'ac_source', fromId: 'n1', toId: 'n2', label: 'متردد', value: 220, unit: 'فولت' },
        { id: 'fs', kind: 'fuse', fromId: 'n2', toId: 'n3', label: 'منصهر', value: 5, unit: 'أمبير', color: '#dc2626' },
        { id: 'sw', kind: 'switch_closed', fromId: 'n3', toId: 'n4', label: 'مفتاح' },
        { id: 'w1', kind: 'wire', fromId: 'n4', toId: 'n5' },
        { id: 'b1', kind: 'bulb', fromId: 'n4', toId: 'n7', label: 'مصباح_١', value: 660, unit: 'W', labelDx: -14 },
        { id: 'b2', kind: 'bulb', fromId: 'n5', toId: 'n6', label: 'مصباح_٢', value: 660, unit: 'W', flip: true },
        { id: 'w2', kind: 'wire', fromId: 'n6', toId: 'n7' },
        { id: 'w3', kind: 'wire', fromId: 'n7', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'mech_simple_pendulum_energy',
    domain: 'mechanics_forces',
    titleAr: 'البندول البسيط — حفظ الطاقة الميكانيكية',
    titleEn: 'Simple Pendulum — Conservation of Mechanical Energy',
    subtitleAr: 'حساب السرعة عند أدنى نقطة والزمن الدوري للبندول بطول خيط L',
    subtitleEn: 'Find maximum bob speed at lowest point and period T = 2π√(L/g)',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>يتأرجح بندول بسيط طول خيطه ١ م من ارتفاع رأسي ٠.٢ م فوق موضع الاتزان. احسب أقصى سرعة للكرة والزمن الدوري (عجلة الجاذبية ١٠ م/ث²).</p>',
    suggestedStemEn: '<p>A pendulum of length 1 m is released from height 0.2 m above equilibrium. Find maximum speed v and period T (g = 10 m/s²).</p>',
    suggestedModelAnswerAr: '<p>½ ك ع² = ك د ف ← ع = √(٢ × ١٠ × ٠.٢) = ٢ م/ث · الزمن الدوري ز = ٢π√(١/١٠) ≈ ١.٩٩ ث.</p>',
    suggestedModelAnswerEn: '<p>v = √(2gh) = √(2 × 10 × 0.2) = 2 m/s · T = 2π√(1/10) ≈ 1.99 s.</p>',
    scene: makeScene(
      'mech_simple_pendulum_energy',
      'mechanics_forces',
      [
        { id: 'sL', x: 185, y: 50 },
        { id: 'pv', x: 270, y: 50, showDot: true },
        { id: 'sR', x: 355, y: 50 },
        { id: 'eq', x: 270, y: 245, showDot: true },
        { id: 'bob', x: 380, y: 215 },
      ],
      [
        { id: 'ceil', kind: 'wire', fromId: 'sL', toId: 'sR' },
        { id: 'ref', kind: 'wire', fromId: 'pv', toId: 'eq', style: 'dashed', color: '#64748b' },
        { id: 'pnd', kind: 'pendulum', fromId: 'pv', toId: 'bob', label: 'ل', value: 1, unit: 'م', color: '#1d4ed8' },
      ],
      [
        { id: 'h', x: 430, y: 225, text: 'ف = ٠.٢ م', style: 'badge' },
        { id: 'v', x: 270, y: 278, text: 'ع_عظمى عند موضع الاتزان', style: 'plain' },
      ],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'dc_potentiometer_divider',
    domain: 'dc_circuits',
    titleAr: 'مجزئ الجهد بالريوستات المنزلق والفولتميتر',
    titleEn: 'Rheostat Voltage Divider & Voltmeter Readout',
    subtitleAr: 'دراسة تغير قراءة الفولتميتر عند تحريك الزالق في اتجاه زيادة المقاومة المدمجة',
    subtitleEn: 'Analyze how voltmeter and ammeter readings change when rheostat slider moves',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>في الدائرة المقابلة، عند زيادة مقاومة الريوستات م_م من ١٠ أوم إلى ٣٠ أوم، احسب قراءة الفولتميتر قبل التغيير وبعده (بإهمال المقاومة الداخلية).</p>',
    suggestedStemEn: '<p>When rheostat Rv increases from 10 Ω to 30 Ω, calculate the voltmeter reading before and after (negligible r).</p>',
    suggestedModelAnswerAr: '<p>قبل التغيير: ت = ١٢ / ٣٠ = ٠.٤ أمبير ← ج = ٠.٤ × ٢٠ = ٨ فولت · بعد التغيير: ت = ١٢ / ٥٠ = ٠.٢٤ أمبير ← ج = ٤.٨ فولت.</p>',
    suggestedModelAnswerEn: '<p>Before: I = 12/30 = 0.4 A → V = 8 V · After: I = 12/50 = 0.24 A → V = 4.8 V.</p>',
    scene: makeScene(
      'dc_potentiometer_divider',
      'dc_circuits',
      [
        { id: 'n1', x: 105, y: 245 },
        { id: 'n2', x: 435, y: 245 },
        { id: 'n3', x: 435, y: 115, showDot: true },
        { id: 'n4', x: 270, y: 115, showDot: true },
        { id: 'n5', x: 105, y: 115 },
        { id: 'v1', x: 270, y: 45 },
        { id: 'v2', x: 435, y: 45 },
      ],
      [
        { id: 'bat', kind: 'battery', fromId: 'n1', toId: 'n2', label: 'ق.د.ك', value: 12, unit: 'فولت' },
        { id: 'w1', kind: 'wire', fromId: 'n2', toId: 'n3' },
        { id: 'r2', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م_٢', value: 20, unit: 'أوم' },
        { id: 'rv', kind: 'variable_resistor', fromId: 'n4', toId: 'n5', label: 'م_م', value: 10, unit: 'أوم' },
        { id: 'am', kind: 'ammeter', fromId: 'n5', toId: 'n1', label: 'أميتر' },
        { id: 'w2', kind: 'wire', fromId: 'n4', toId: 'v1' },
        { id: 'vm', kind: 'voltmeter', fromId: 'v1', toId: 'v2', label: 'فولتميتر', color: '#1d4ed8' },
        { id: 'w3', kind: 'wire', fromId: 'v2', toId: 'n3' },
      ]
    ),
  },
  {
    key: 'em_lorentz_charge_in_bfield',
    domain: 'em_waves',
    titleAr: 'انحراف شحنة موجبة داخل مجال مغناطيسي (قوة لورنتز)',
    titleEn: 'Charged Particle Deflection in Magnetic Field (Lorentz Force)',
    subtitleAr: 'تطبيق قاعدة اليد اليمنى لحساب اتجاه القوة المغناطيسية ونصف قطر المسار الدائري',
    subtitleEn: 'Determine magnetic force F = qvB direction and circular path radius r = mv/qB',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>تدخل شحنة موجبة مقدارها ش في مجال مغناطيسي منتظم عمودي للداخل (×) كثافته ٢ تسلا بسرعة ٥ × ١٠^٦ م/ث. حدّد اتجاه القوة المغناطيسية عند لحظة الدخول.</p>',
    suggestedStemEn: '<p>A positive charge enters a uniform inward magnetic field B = 2 T with speed v = 5 × 10⁶ m/s. Find the initial Lorentz force direction.</p>',
    suggestedModelAnswerAr: '<p>بتطبيق قاعدة اليد اليمنى (السرعة يميناً والمجال للداخل): تنحرف الشحنة الموجبة للأعلى وتدور في مسار دائري.</p>',
    suggestedModelAnswerEn: '<p>By right-hand rule (v right, B into page): positive charge experiences upward force and curves into a circular path.</p>',
    scene: makeScene(
      'em_lorentz_charge_in_bfield',
      'em_waves',
      [
        { id: 'b1', x: 240, y: 95 },
        { id: 'b2', x: 320, y: 95 },
        { id: 'b3', x: 400, y: 95 },
        { id: 'b4', x: 240, y: 175 },
        { id: 'b5', x: 320, y: 175 },
        { id: 'b6', x: 400, y: 175 },
        { id: 'b7', x: 240, y: 255 },
        { id: 'b8', x: 320, y: 255 },
        { id: 'b9', x: 400, y: 255 },
        { id: 'v0', x: 75, y: 175, label: '+q', showDot: true },
        { id: 'v1', x: 185, y: 175 },
        { id: 'fUp', x: 240, y: 105 },
      ],
      [
        { id: 'm1', kind: 'magnetic_field_in', fromId: 'b1', toId: 'b1', color: '#1d4ed8' },
        { id: 'm2', kind: 'magnetic_field_in', fromId: 'b2', toId: 'b2', color: '#1d4ed8' },
        { id: 'm3', kind: 'magnetic_field_in', fromId: 'b3', toId: 'b3', color: '#1d4ed8' },
        { id: 'm4', kind: 'magnetic_field_in', fromId: 'b4', toId: 'b4', color: '#1d4ed8' },
        { id: 'm5', kind: 'magnetic_field_in', fromId: 'b5', toId: 'b5', color: '#1d4ed8' },
        { id: 'm6', kind: 'magnetic_field_in', fromId: 'b6', toId: 'b6', color: '#1d4ed8' },
        { id: 'm7', kind: 'magnetic_field_in', fromId: 'b7', toId: 'b7', color: '#1d4ed8' },
        { id: 'm8', kind: 'magnetic_field_in', fromId: 'b8', toId: 'b8', color: '#1d4ed8' },
        { id: 'm9', kind: 'magnetic_field_in', fromId: 'b9', toId: 'b9', color: '#1d4ed8' },
        { id: 'vel', kind: 'vector_force', fromId: 'v0', toId: 'v1', label: 'ع', color: '#dc2626' },
        { id: 'fl', kind: 'vector_force', fromId: 'v1', toId: 'fUp', label: 'ق_م = ؟', color: '#047857' },
      ],
      [{ id: 'btag', x: 320, y: 45, text: 'مجال B = ٢ تسلا (للداخل)', style: 'badge', color: '#1d4ed8' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'em_wire_force_bil',
    domain: 'em_waves',
    titleAr: 'القوة المغناطيسية المؤثرة على سلك (F = BIL)',
    titleEn: 'Magnetic Force on Current-Carrying Conductor (F = BIL)',
    subtitleAr: 'سلك أفقي يحمل تياراً عمودياً على مجال مغناطيسي خارج من الورقة لحساب مقدار واتجاه القوة',
    subtitleEn: 'Evaluate F = BIL sin θ and apply Fleming left-hand rule on a wire in B-field',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>سلك طوله ٠.٥ م يمر به تيار ٤ أمبير عمودياً على مجال مغناطيسي للخارج (•) كثافته ١.٥ تسلا. احسب مقدار القوة المغناطيسية وحدّد اتجاهها.</p>',
    suggestedStemEn: '<p>A 0.5 m wire carries 4 A perpendicular to an outward 1.5 T magnetic field. Calculate the magnetic force and direction.</p>',
    suggestedModelAnswerAr: '<p>ق = كثافة الفيض × ت × ل = ١.٥ × ٤ × ٠.٥ = ٣ نيوتن · وبقاعدة فليمنج لليد اليسرى يكون اتجاه القوة للأسفل.</p>',
    suggestedModelAnswerEn: '<p>F = B I L = 1.5 × 4 × 0.5 = 3 N directed downward by Fleming left-hand rule.</p>',
    scene: makeScene(
      'em_wire_force_bil',
      'em_waves',
      [
        { id: 'wL', x: 110, y: 170, showDot: true },
        { id: 'wM', x: 270, y: 170, showDot: true },
        { id: 'wR', x: 430, y: 170, showDot: true },
        { id: 'fEnd', x: 270, y: 275 },
        { id: 'o1', x: 165, y: 100 },
        { id: 'o2', x: 270, y: 100 },
        { id: 'o3', x: 375, y: 100 },
        { id: 'o4', x: 165, y: 235 },
        { id: 'o5', x: 375, y: 235 },
      ],
      [
        { id: 'wire1', kind: 'wire', fromId: 'wL', toId: 'wR', label: 'ل = ٠.٥ م', arrowDirection: 'forward', arrowLabel: 'ت = ٤ A', color: '#0f172a' },
        { id: 'force', kind: 'vector_force', fromId: 'wM', toId: 'fEnd', label: 'ق = ؟', color: '#b91c1c', labelDx: 38 },
        { id: 'bo1', kind: 'magnetic_field_out', fromId: 'o1', toId: 'o1', color: '#047857' },
        { id: 'bo2', kind: 'magnetic_field_out', fromId: 'o2', toId: 'o2', color: '#047857' },
        { id: 'bo3', kind: 'magnetic_field_out', fromId: 'o3', toId: 'o3', color: '#047857' },
        { id: 'bo4', kind: 'magnetic_field_out', fromId: 'o4', toId: 'o4', color: '#047857' },
        { id: 'bo5', kind: 'magnetic_field_out', fromId: 'o5', toId: 'o5', color: '#047857' },
      ],
      [{ id: 'binfo', x: 270, y: 55, text: 'B = ١.٥ تسلا (للخارج •)', style: 'badge', color: '#047857' }]
    ),
  },
  {
    key: 'dc_half_wave_rectifier_diode',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة مقوم نصف موجي باستخدام الوصلة الثنائية',
    titleEn: 'Half-Wave Diode Rectifier Circuit',
    subtitleAr: 'تمرير أنصاف الذبذبات الموجبة عند التوصيل الأمامي ومنع السالبة في التوصيل العكسي',
    subtitleEn: 'Rectification of AC input across load resistor RL using an ideal semiconductor diode',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>اشرح شكل موجة الجهد الخارج عبر مقاومة الحمل م_حمل في الدائرة المقابلة عند تغذيتها بمصدر متردد، وما دور الوصلة الثنائية D؟</p>',
    suggestedStemEn: '<p>Sketch the output voltage waveform across RL when driven by an AC source and explain the diode’s role.</p>',
    suggestedModelAnswerAr: '<p>تعمل الوصلة الثنائية على تمرير أنصاف الموجة الموجبة (انحياز أمامي) ومنع أنصاف الموجة السالبة (انحياز عكسي)، فنحصل على تيار مقوّم نصف موجياً.</p>',
    suggestedModelAnswerEn: '<p>The diode conducts during positive half-cycles (forward bias) and blocks negative half-cycles (reverse bias), yielding half-wave DC output.</p>',
    scene: makeScene(
      'dc_half_wave_rectifier_diode',
      'ac_kirchhoff_bridges',
      [
        { id: 'n1', x: 115, y: 245 },
        { id: 'n2', x: 115, y: 95 },
        { id: 'n3', x: 425, y: 95 },
        { id: 'n4', x: 425, y: 245 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'n1', toId: 'n2', label: 'متردد', value: 12, unit: 'فولت' },
        { id: 'd1', kind: 'diode', fromId: 'n2', toId: 'n3', label: 'D (سيليكون)', arrowDirection: 'forward', arrowLabel: 'ت', color: '#1d4ed8' },
        { id: 'rl', kind: 'resistor', fromId: 'n3', toId: 'n4', label: 'م_حمل', value: 100, unit: 'أوم', flip: true },
        { id: 'w1', kind: 'wire', fromId: 'n4', toId: 'n1' },
      ]
    ),
  },
  {
    key: 'optics_glass_prism_dispersion',
    domain: 'optics_rays',
    titleAr: 'انكسار وانحراف الضوء في منشور ثلاثي',
    titleEn: 'Triangular Glass Prism — Ray Deviation & Refraction',
    subtitleAr: 'تتبع مسار الشعاع الساقط والمنكسر والخارج وحساب زاوية الانحراف α وقرينة الانكسار n',
    subtitleEn: 'Trace incident, refracted, and emergent light rays through a 60° glass prism',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>يسقط شعاع ضوئي بزاوية سقوط ٤٥° على أحد أوجه منشور ثلاثي زاوية رأسه A = 60° ومعامل انكساره ١.٥. احسب زاوية الانحراف α.</p>',
    suggestedStemEn: '<p>A light ray hits a 60° glass prism (n = 1.5) at angle of incidence 45°. Calculate the total angle of deviation.</p>',
    suggestedModelAnswerAr: '<p>من قانون سنل: جا ٤٥° = ١.٥ جا ر₁ ← ر₁ ≈ ٢٨.١° · ر₂ = ٦٠ − ٢٨.١ = ٣١.٩° · جا θ₂ = ١.٥ جا ٣١.٩° ← θ₂ ≈ ٥٢.٤° · α = ٤٥ + ٥٢.٤ − ٦٠ = ٣٧.٤°.</p>',
    suggestedModelAnswerEn: '<p>r₁ ≈ 28.1° → r₂ = 31.9° → θ₂ ≈ 52.4° → Deviation δ = 45 + 52.4 − 60 = 37.4°.</p>',
    scene: makeScene(
      'optics_glass_prism_dispersion',
      'optics_rays',
      [
        { id: 'top', x: 270, y: 75 },
        { id: 'base', x: 270, y: 245 },
        { id: 'rIn1', x: 95, y: 215 },
        { id: 'rIn2', x: 222, y: 162, showDot: true },
        { id: 'rOut1', x: 318, y: 162, showDot: true },
        { id: 'rOut2', x: 445, y: 225 },
      ],
      [
        { id: 'pr', kind: 'prism', fromId: 'top', toId: 'base', label: 'A = ٦٠°', color: '#0284c7' },
        { id: 'inc', kind: 'ray_incident', fromId: 'rIn1', toId: 'rIn2', label: 'شعاع ساقط', color: '#dc2626' },
        { id: 'inside', kind: 'ray_incident', fromId: 'rIn2', toId: 'rOut1', color: '#d97706' },
        { id: 'emg', kind: 'ray_incident', fromId: 'rOut1', toId: 'rOut2', label: 'شعاع خارج', color: '#dc2626' },
      ],
      [{ id: 'idx', x: 270, y: 215, text: 'ن = ١.٥', style: 'badge', color: '#0284c7' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'optics_concave_mirror_between_f_2f',
    domain: 'optics_rays',
    titleAr: 'المرآة المقعرة — جسم بين البؤرة ومركز التكور',
    titleEn: 'Concave Mirror — Object Between F and 2F',
    subtitleAr: 'تحديد صفات الصورة الحقيقية المقلوبة المكبرة المتكونة بعد مركز التكور 2F',
    subtitleEn: 'Ray tracing for object between F and C forming a real inverted magnified image beyond 2F',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>وُضع جسم طوله ٤ سم على بُعد ١٥ سم من مرآة مقعرة بعدها البؤري ١٠ سم. أوجد بُعد الصورة المتكونة وصفاتها باستخدام الرسم ومعادلة المرايا.</p>',
    suggestedStemEn: '<p>A 4 cm object stands 15 cm in front of a concave mirror (f = 10 cm). Find image distance and characteristics.</p>',
    suggestedModelAnswerAr: '<p>١/ص = ١/١٠ − ١/١٥ = ١/٣٠ ← ص = ٣٠ سم (حقيقية، مقلوبة، مكبرة مرتين، طولها ٨ سم).</p>',
    suggestedModelAnswerEn: '<p>1/di = 1/10 − 1/15 → di = 30 cm (Real, inverted, magnified 2×, height = 8 cm).</p>',
    scene: makeScene(
      'optics_concave_mirror_between_f_2f',
      'optics_rays',
      [
        { id: 'axL', x: 45, y: 190 },
        { id: 'axR', x: 485, y: 190 },
        { id: 'mT', x: 430, y: 80 },
        { id: 'mB', x: 430, y: 300 },
        { id: 'fNode', x: 330, y: 190, showDot: true, label: 'ب' },
        { id: 'cNode', x: 230, y: 190, showDot: true, label: '٢ب' },
        { id: 'oBase', x: 275, y: 190 },
        { id: 'oTop', x: 275, y: 130 },
        { id: 'mHit1', x: 425, y: 130 },
        { id: 'iBase', x: 130, y: 190 },
        { id: 'iTip', x: 130, y: 275 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'mir', kind: 'mirror_concave', fromId: 'mT', toId: 'mB', label: 'ب = ١٠ سم', color: '#0284c7', labelDx: 26 },
        { id: 'obj', kind: 'object_arrow', fromId: 'oBase', toId: 'oTop', label: 'جسم', color: '#1d4ed8' },
        { id: 'r1', kind: 'ray_incident', fromId: 'oTop', toId: 'mHit1', color: '#dc2626' },
        { id: 'r2', kind: 'ray_incident', fromId: 'mHit1', toId: 'iTip', color: '#dc2626' },
        { id: 'img', kind: 'image_arrow', fromId: 'iBase', toId: 'iTip', label: 'صورة حقيقية مكبرة', color: '#047857' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_inclined_plane_friction',
    domain: 'mechanics_forces',
    titleAr: 'حركة جسم على مستوى مائل خشن بزاوية ٣٠°',
    titleEn: 'Block on Rough Inclined Plane (θ = 30°)',
    subtitleAr: 'تحليل مركبتي الوزن وقوة رد الفعل والاحتكاك لحساب العجلة على سطح مائل',
    subtitleEn: 'Resolve weight components mg sin θ & mg cos θ with friction along a 30° incline',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ينزلق جسم كتلته ٤ كجم على مستوى مائل خشن يميل بزاوية ٣٠° ومعامل احتكاكه الحركي ٠.٢. احسب عجلة الانزلاق (د = ١٠ م/ث²).</p>',
    suggestedStemEn: '<p>A 4 kg block slides down a rough 30° incline (μk = 0.2). Find its acceleration (g = 10 m/s²).</p>',
    suggestedModelAnswerAr: '<p>رد الفعل = ٤ × ١٠ × جتا ٣٠° ≈ ٣٤.٦ نيوتن · الاحتكاك = ٠.٢ × ٣٤.٦ ≈ ٦.٩ نيوتن · ق_محصلة = ٢٠ − ٦.٩ = ١٣.١ نيوتن ← العجلة ≈ ٣.٢٧ م/ث².</p>',
    suggestedModelAnswerEn: '<p>N = 34.6 N, fk = 6.9 N → F_net = 20 − 6.9 = 13.1 N → a ≈ 3.27 m/s².</p>',
    scene: makeScene(
      'mech_inclined_plane_friction',
      'mechanics_forces',
      [
        { id: 'pL', x: 95, y: 270 },
        { id: 'pR', x: 435, y: 270 },
        { id: 'bA', x: 255, y: 175 },
        { id: 'bB', x: 295, y: 150 },
        { id: 'nEnd', x: 245, y: 95 },
        { id: 'fEnd', x: 350, y: 120 },
        { id: 'wEnd', x: 275, y: 245 },
      ],
      [
        { id: 'inc', kind: 'inclined_plane', fromId: 'pL', toId: 'pR', value: 30, unit: '°' },
        { id: 'blk', kind: 'mass_block', fromId: 'bA', toId: 'bB', label: 'ك = ٤ كجم' },
        { id: 'fn', kind: 'vector_force', fromId: 'bA', toId: 'nEnd', label: 'رد الفعل', color: '#047857' },
        { id: 'fk', kind: 'vector_force', fromId: 'bB', toId: 'fEnd', label: 'ق_احتكاك', color: '#dc2626' },
        { id: 'wt', kind: 'vector_force', fromId: 'bA', toId: 'wEnd', label: 'و = ٤٠ نيوتن', color: '#1d4ed8' },
      ],
      [{ id: 'mu', x: 175, y: 110, text: 'μ_k = ٠.٢', style: 'badge' }],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'mech_hooke_spring_oscillation',
    domain: 'mechanics_forces',
    titleAr: 'قانون هوك والزنبرك الأفقي (F = −kx)',
    titleEn: 'Hooke’s Law & Spring-Mass Oscillator',
    subtitleAr: 'حساب استطالة الزنبرك والطاقة الكامنة المرونية ½kx² وثابت المرونة k',
    subtitleEn: 'Calculate spring elongation, elastic potential energy ½kx², and restoring force',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>يتصل زنبرك ثابت مرونته k = 200 نيوتن/م بجسم كتلته ٢ كجم على سطح أملس. إذا سُحب بقوة ٤٠ نيوتن، احسب مقدار الاستطالة والطاقة المختزنة.</p>',
    suggestedStemEn: '<p>A spring (k = 200 N/m) pulls a 2 kg block on a smooth table under 40 N. Find extension x and elastic potential energy.</p>',
    suggestedModelAnswerAr: '<p>ف = ق / ك = ٤٠ / ٢٠٠ = ٠.٢ م · طاقة الوضع المرونية = ½ × ٢٠٠ × (٠.٢)² = ٤ جول.</p>',
    suggestedModelAnswerEn: '<p>x = 40 / 200 = 0.2 m · U_e = ½ (200)(0.2)² = 4 J.</p>',
    scene: makeScene(
      'mech_hooke_spring_oscillation',
      'mechanics_forces',
      [
        { id: 'wallT', x: 80, y: 110 },
        { id: 'wallB', x: 80, y: 230 },
        { id: 'spA', x: 80, y: 170, showDot: true },
        { id: 'spB', x: 255, y: 170 },
        { id: 'mA', x: 270, y: 170 },
        { id: 'mB', x: 310, y: 170 },
        { id: 'fEnd', x: 430, y: 170 },
      ],
      [
        { id: 'wall', kind: 'wire', fromId: 'wallT', toId: 'wallB', color: '#0f172a' },
        { id: 'spr', kind: 'spring', fromId: 'spA', toId: 'spB', label: 'ثابت ك = ٢٠٠', color: '#0284c7' },
        { id: 'blk', kind: 'mass_block', fromId: 'mA', toId: 'mB', label: 'ك = ٢ كجم' },
        { id: 'pull', kind: 'vector_force', fromId: 'mB', toId: 'fEnd', label: 'ق = ٤٠ نيوتن', color: '#dc2626' },
      ],
      [],
      { showCurrentArrows: false }
    ),
  },
  {
    key: 'logic_four_gate_security_alarm',
    domain: 'logic_gates',
    titleAr: 'دائرة إنذار رقمية متكاملة (٤ بوابات منطقية)',
    titleEn: '4-Gate Digital Security Alarm Logic Network',
    subtitleAr: 'تحليل مداخل حساسات الإنذار (A, B, C) عبر بوابات XOR و NAND و OR وصولاً للخرج Z',
    subtitleEn: 'Evaluate 3-input alarm network combining XOR, NAND, NOT & OR gates',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>إذا كانت مداخل دائرة الإنذار A = 1, B = 1, C = 0، أوجد حالة المخرج النهائي Z (يعمل = 1 أم متوقف = 0) مع توضيح خرج كل بوابة.</p>',
    suggestedStemEn: '<p>Given sensor inputs A = 1, B = 1, C = 0, determine the alarm output Z and intermediate gate states.</p>',
    suggestedModelAnswerAr: '<p>خرج XOR(1,1) = 0 · خرج NOT(0) = 1 · خرج NAND(0,1) = 1 · الخرج النهائي Z = OR(0,1) = 1 (يعمل الإنذار).</p>',
    suggestedModelAnswerEn: '<p>XOR(1,1)=0; NOT(0)=1; NAND(0,1)=1 → Z = OR(0,1) = 1.</p>',
    scene: makeScene(
      'logic_four_gate_security_alarm',
      'logic_gates',
      [
        { id: 'a1', x: 75, y: 95, label: 'A' },
        { id: 'a2', x: 185, y: 95 },
        { id: 'b1', x: 75, y: 170, label: 'B' },
        { id: 'c1', x: 75, y: 245, label: 'C' },
        { id: 'c2', x: 185, y: 245 },
        { id: 'nOut', x: 265, y: 210 },
        { id: 'm1', x: 265, y: 95, showDot: true },
        { id: 'm2', x: 350, y: 165 },
        { id: 'out', x: 465, y: 165, label: 'Z' },
      ],
      [
        { id: 'g1', kind: 'logic_xor', fromId: 'a1', toId: 'a2', label: 'XOR' },
        { id: 'wB', kind: 'wire', fromId: 'b1', toId: 'a2' },
        { id: 'g2', kind: 'logic_not', fromId: 'c1', toId: 'c2', label: 'NOT' },
        { id: 'g3', kind: 'logic_nand', fromId: 'a2', toId: 'nOut', label: 'NAND' },
        { id: 'wC', kind: 'wire', fromId: 'c2', toId: 'nOut' },
        { id: 'wTop', kind: 'wire', fromId: 'a2', toId: 'm1' },
        { id: 'wMid1', kind: 'wire', fromId: 'm1', toId: 'm2' },
        { id: 'wMid2', kind: 'wire', fromId: 'nOut', toId: 'm2' },
        { id: 'g4', kind: 'logic_or', fromId: 'm2', toId: 'out', label: 'OR' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'dc_two_batteries_opposing',
    domain: 'dc_circuits',
    titleAr: 'بطاريتان متعاكستان وحساب شدة التيار واتجاهه',
    titleEn: 'Opposing DC Batteries Loop Analysis',
    subtitleAr: 'مقارنة قوتين دافعتين كهربائيتين في حلقة واحدة وتحديد البطارية التي تُشحن',
    subtitleEn: 'Determine net current direction and charging battery in a single loop',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب شدة التيار المار في الدائرة وحدد أي البطارية يتم شحنها إذا كانت E₁ = 18V و E₂ = 6V والمقاومة الكلية R = 4Ω.</p>',
    suggestedStemEn: '<p>Compute the loop current and identify which battery is charging for E₁ = 18 V, E₂ = 6 V, R = 4 Ω.</p>',
    suggestedModelAnswerAr: '<p>I = (18 − 6) / 4 = 3 A باتجاه البطارية 18V؛ وتُشحن البطارية الأضعف 6V.</p>',
    suggestedModelAnswerEn: '<p>I = (18 − 6)/4 = 3 A driven by the 18 V source; the 6 V battery is being charged.</p>',
    scene: makeScene(
      'dc_two_batteries_opposing',
      'dc_circuits',
      [
        { id: 'tl', x: 110, y: 95 },
        { id: 'tr', x: 450, y: 95 },
        { id: 'br', x: 450, y: 235 },
        { id: 'bl', x: 110, y: 235 },
      ],
      [
        { id: 'r1', kind: 'resistor', fromId: 'tl', toId: 'tr', value: 4, unit: 'Ω', label: 'R = 4Ω' },
        { id: 'b2', kind: 'battery', fromId: 'tr', toId: 'br', value: 6, unit: 'V', label: '6V' },
        { id: 'w1', kind: 'wire', fromId: 'br', toId: 'bl' },
        { id: 'b1', kind: 'battery', fromId: 'bl', toId: 'tl', value: 18, unit: 'V', label: '18V' },
      ],
      [],
      { showCurrentArrows: true, numeralMode: 'western' }
    ),
  },
  {
    key: 'dc_lamp_parallel_fuse',
    domain: 'dc_circuits',
    titleAr: 'مصباحان على التوازي محميان بمنصهر (Fuse)',
    titleEn: 'Two Parallel Lamps with Protective Fuse',
    subtitleAr: 'فهم عمل المنصهر الكهربائي في التوصيل المنزلي المتوازي',
    subtitleEn: 'Household parallel lighting branch protected by a series fuse',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>ماذا يحدث لإضاءة المصباح الأول إذا احترقت فتيلة المصباح الثاني في التوصيل المتوازي الموضح؟</p>',
    suggestedStemEn: '<p>What happens to lamp L1 if lamp L2 blows in the parallel circuit shown?</p>',
    suggestedModelAnswerAr: '<p>يظل المصباح الأول مضاءً بنفس شدة الإضاءة لأن كل مصباح متصل مباشرة بجهد المصدر على التوازي.</p>',
    suggestedModelAnswerEn: '<p>Lamp L1 remains lit at the same brightness because each branch independently receives the full supply voltage.</p>',
    scene: makeScene(
      'dc_lamp_parallel_fuse',
      'dc_circuits',
      [
        { id: 'tl', x: 110, y: 95 },
        { id: 'm1', x: 255, y: 95, showDot: true },
        { id: 'tr', x: 430, y: 95 },
        { id: 'br', x: 430, y: 235 },
        { id: 'm2', x: 255, y: 235, showDot: true },
        { id: 'bl', x: 110, y: 235 },
      ],
      [
        { id: 'fs', kind: 'fuse', fromId: 'tl', toId: 'm1', label: 'Fuse 5A' },
        { id: 'wT', kind: 'wire', fromId: 'm1', toId: 'tr' },
        { id: 'l1', kind: 'bulb', fromId: 'm1', toId: 'm2', label: 'L1' },
        { id: 'l2', kind: 'bulb', fromId: 'tr', toId: 'br', label: 'L2' },
        { id: 'wB', kind: 'wire', fromId: 'br', toId: 'bl' },
        { id: 'bat', kind: 'battery', fromId: 'bl', toId: 'tl', value: 12, unit: 'V', label: '12V' },
      ],
      [],
      { showCurrentArrows: true, numeralMode: 'western' }
    ),
  },
  {
    key: 'dc_voltmeter_rheostat_control',
    domain: 'dc_circuits',
    titleAr: 'مقياس فولت عبر مقاومة متغيرة (ريوستات)',
    titleEn: 'Voltmeter Monitoring Variable Rheostat',
    subtitleAr: 'دراسة أثر تغيير قيمة المقاومة المتغيرة على فرق الجهد والتيار',
    subtitleEn: 'Effect of adjusting a variable resistor on terminal voltage and current',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>كيف تتغير قراءة كل من الأميتر والفولتميتر عند زيادة قيمة المقاومة المتغيرة (الريوستات)؟</p>',
    suggestedStemEn: '<p>How do the ammeter and voltmeter readings change when the rheostat resistance is increased?</p>',
    suggestedModelAnswerAr: '<p>تقل قراءة الأميتر لزيادة المقاومة الكلية، بينما تزداد قراءة الفولتميتر عبر الريوستات.</p>',
    suggestedModelAnswerEn: '<p>Ammeter reading decreases as total resistance increases; voltmeter reading across the rheostat increases.</p>',
    scene: makeScene(
      'dc_voltmeter_rheostat_control',
      'dc_circuits',
      [
        { id: 'tl', x: 105, y: 115 },
        { id: 'a1', x: 245, y: 115, showDot: true },
        { id: 'tr', x: 445, y: 115, showDot: true },
        { id: 'br', x: 445, y: 245 },
        { id: 'bl', x: 105, y: 245 },
        { id: 'va', x: 245, y: 55 },
        { id: 'vb', x: 445, y: 55 },
      ],
      [
        { id: 'am', kind: 'ammeter', fromId: 'tl', toId: 'a1', label: 'A' },
        { id: 'rh', kind: 'variable_resistor', fromId: 'a1', toId: 'tr', label: 'Rv' },
        { id: 'w1', kind: 'wire', fromId: 'a1', toId: 'va' },
        { id: 'vm', kind: 'voltmeter', fromId: 'va', toId: 'vb', label: 'V' },
        { id: 'w2', kind: 'wire', fromId: 'vb', toId: 'tr' },
        { id: 'r1', kind: 'resistor', fromId: 'tr', toId: 'br', value: 5, unit: 'Ω', label: '5Ω' },
        { id: 'w3', kind: 'wire', fromId: 'br', toId: 'bl' },
        { id: 'bt', kind: 'battery', fromId: 'bl', toId: 'tl', value: 12, unit: 'V', label: '12V' },
      ],
      [],
      { showCurrentArrows: true, numeralMode: 'western' }
    ),
  },
  {
    key: 'ac_capacitor_reactance_circuit',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة تيار متردد بمكثف (المفاعلة السعوية Xc)',
    titleEn: 'AC Capacitive Reactance Circuit',
    subtitleAr: 'حساب المفاعلة السعوية Xc وتقدم التيار على الجهد بزاوية 90°',
    subtitleEn: 'Pure capacitive AC circuit showing frequency-dependent reactance',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>احسب المفاعلة السعوية Xc للمكثف إذا كان تردد المصدر f = 50 Hz وسعة المكثف C = 100 μF.</p>',
    suggestedStemEn: '<p>Find the capacitive reactance Xc for f = 50 Hz and C = 100 μF.</p>',
    suggestedModelAnswerAr: '<p>Xc = 1 / (2πfC) = 1 / (2π × 50 × 10⁻⁴) ≈ 31.8 Ω.</p>',
    suggestedModelAnswerEn: '<p>Xc = 1 / (2πfC) ≈ 31.8 Ω; current leads voltage by 90°.</p>',
    scene: makeScene(
      'ac_capacitor_reactance_circuit',
      'ac_kirchhoff_bridges',
      [
        { id: 'tl', x: 130, y: 100 },
        { id: 'tr', x: 430, y: 100 },
        { id: 'br', x: 430, y: 230 },
        { id: 'bl', x: 130, y: 230 },
      ],
      [
        { id: 'cap', kind: 'capacitor', fromId: 'tl', toId: 'tr', value: 100, unit: 'μF', label: 'C = 100μF' },
        { id: 'am', kind: 'ammeter', fromId: 'tr', toId: 'br', label: 'A' },
        { id: 'wb', kind: 'wire', fromId: 'br', toId: 'bl' },
        { id: 'ac', kind: 'ac_source', fromId: 'bl', toId: 'tl', value: 50, unit: 'Hz', label: '50 Hz' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'ac_full_wave_bridge_diode',
    domain: 'ac_kirchhoff_bridges',
    titleAr: 'دائرة تقويم كاملة (مقاومة حمل مع ثنائي باعث LED)',
    titleEn: 'AC Rectifier & LED Indicator Circuit',
    subtitleAr: 'تحويل التيار المتردد إلى تيار موحّد الاتجاه لإضاءة الثنائي الباعث للضوء',
    subtitleEn: 'Unidirectional diode rectification feeding an indicator LED and load resistor',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>ما وظيفة الوصلة الثنائية (Diode) في الدائرة الموضحة ولماذا لا يمر تيار في نصف الدورة السالب؟</p>',
    suggestedStemEn: '<p>Explain the function of the diode during the negative half-cycle of the AC source.</p>',
    suggestedModelAnswerAr: '<p>تقوم بتقويم التيار؛ حيث تكون في انحياز عكسي في نصف الدورة السالب فتمنع مرور التيار.</p>',
    suggestedModelAnswerEn: '<p>It rectifies AC; during the negative half-cycle it is reverse-biased and blocks current flow.</p>',
    scene: makeScene(
      'ac_full_wave_bridge_diode',
      'ac_kirchhoff_bridges',
      [
        { id: 'tl', x: 110, y: 100 },
        { id: 'm1', x: 280, y: 100 },
        { id: 'tr', x: 450, y: 100 },
        { id: 'br', x: 450, y: 230 },
        { id: 'bl', x: 110, y: 230 },
      ],
      [
        { id: 'd1', kind: 'diode', fromId: 'tl', toId: 'm1', label: 'D1' },
        { id: 'led', kind: 'led', fromId: 'm1', toId: 'tr', label: 'LED' },
        { id: 'rl', kind: 'resistor', fromId: 'tr', toId: 'br', value: 330, unit: 'Ω', label: 'RL = 330Ω' },
        { id: 'wb', kind: 'wire', fromId: 'br', toId: 'bl' },
        { id: 'ac', kind: 'ac_source', fromId: 'bl', toId: 'tl', label: 'AC' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'logic_three_input_majority_vote',
    domain: 'logic_gates',
    titleAr: 'دائرة تصويت الأغلبية (A·B + B·C)',
    titleEn: 'Logic Decision Gate Network (AB + BC)',
    subtitleAr: 'تحقيق خرج عالٍ (1) عند تحقق مدخلين على الأقل من المداخل الثلاثة',
    subtitleEn: 'Evaluate combinational AND-OR decision output for inputs A, B, C',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>أنشئ جدول الحقيقة للدائرة الموضحة وحدد قيمة المخرج Y عندما A=1, B=1, C=0.</p>',
    suggestedStemEn: '<p>Evaluate the output Y for inputs A=1, B=1, C=0 and write the simplified Boolean expression.</p>',
    suggestedModelAnswerAr: '<p>Y = (A·B) + (B·C) = B·(A + C)؛ وعند (1,1,0) يكون Y = 1.</p>',
    suggestedModelAnswerEn: '<p>Y = AB + BC = B(A + C); for (1,1,0), Y = 1.</p>',
    scene: makeScene(
      'logic_three_input_majority_vote',
      'logic_gates',
      [
        { id: 'a1', x: 85, y: 100, label: 'A' },
        { id: 'b1', x: 85, y: 170, label: 'B' },
        { id: 'c1', x: 85, y: 240, label: 'C' },
        { id: 'g1o', x: 245, y: 120 },
        { id: 'g2o', x: 245, y: 215 },
        { id: 'orI', x: 325, y: 168 },
        { id: 'out', x: 465, y: 168, label: 'Y' },
      ],
      [
        { id: 'g1', kind: 'logic_and', fromId: 'a1', toId: 'g1o', label: 'AND' },
        { id: 'wb1', kind: 'wire', fromId: 'b1', toId: 'g1o' },
        { id: 'g2', kind: 'logic_and', fromId: 'c1', toId: 'g2o', label: 'AND' },
        { id: 'wb2', kind: 'wire', fromId: 'b1', toId: 'g2o' },
        { id: 'w1', kind: 'wire', fromId: 'g1o', toId: 'orI' },
        { id: 'w2', kind: 'wire', fromId: 'g2o', toId: 'orI' },
        { id: 'go', kind: 'logic_or', fromId: 'orI', toId: 'out', label: 'OR' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'logic_xnor_equivalence_check',
    domain: 'logic_gates',
    titleAr: 'دائرة فحص التطابق (XNOR = XOR متبوعة بـ NOT)',
    titleEn: 'Bit Equivalence Checker (XNOR)',
    subtitleAr: 'إخراج القيمة 1 فقط عندما يتطابق المدخلان A و B',
    subtitleEn: 'Outputs HIGH (1) strictly when both binary inputs are identical',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>املأ جدول الحقيقة لمخرج الدائرة الموضحة وحدد ماذا تمثله منطقياً.</p>',
    suggestedStemEn: '<p>Complete the truth table for the shown circuit and identify the equivalent single logic gate.</p>',
    suggestedModelAnswerAr: '<p>تكافئ بوابة XNOR: تعطي 1 عندما (0,0) أو (1,1)، وتعطي 0 عندما (0,1) أو (1,0).</p>',
    suggestedModelAnswerEn: '<p>Equivalent to XNOR: outputs 1 for (0,0) and (1,1); outputs 0 for (0,1) and (1,0).</p>',
    scene: makeScene(
      'logic_xnor_equivalence_check',
      'logic_gates',
      [
        { id: 'a', x: 95, y: 145, label: 'A' },
        { id: 'b', x: 95, y: 205, label: 'B' },
        { id: 'xm', x: 260, y: 175 },
        { id: 'out', x: 430, y: 175, label: 'Q' },
      ],
      [
        { id: 'g1', kind: 'logic_xor', fromId: 'a', toId: 'xm', label: 'XOR' },
        { id: 'wb', kind: 'wire', fromId: 'b', toId: 'xm' },
        { id: 'g2', kind: 'logic_not', fromId: 'xm', toId: 'out', label: 'NOT' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'optics_convex_lens_at_2f',
    domain: 'optics_rays',
    titleAr: 'عدسة محدبة: الجسم عند ضعف البعد البؤري (2F)',
    titleEn: 'Convex Lens: Object Placed at 2F',
    subtitleAr: 'تكوّن صورة حقيقية مقلوبة مساوية للجسم عند 2F على الجهة الأخرى',
    subtitleEn: 'Real, inverted, same-size image formed at 2F on the opposite side',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>اذكر خواص الصورة المتكونة عندما يوضع جسم على بُعد 20 سم من عدسة محدبة بعدها البؤري 10 سم.</p>',
    suggestedStemEn: '<p>State the properties of the image formed when an object sits 20 cm from a convex lens of f = 10 cm.</p>',
    suggestedModelAnswerAr: '<p>حقيقية، مقلوبة، ومساوية للجسم عند 2F (على بعد 20 سم من العدسة).</p>',
    suggestedModelAnswerEn: '<p>Real, inverted, and same size as the object at 2F (v = 20 cm).</p>',
    scene: makeScene(
      'optics_convex_lens_at_2f',
      'optics_rays',
      [
        { id: 'axL', x: 45, y: 175 },
        { id: 'axR', x: 515, y: 175 },
        { id: 'lt', x: 280, y: 65 },
        { id: 'lb', x: 280, y: 285 },
        { id: 'obB', x: 140, y: 175, label: '2F' },
        { id: 'obT', x: 140, y: 110 },
        { id: 'imB', x: 420, y: 175, label: '2F' },
        { id: 'imT', x: 420, y: 240 },
        { id: 'ml', x: 280, y: 110 },
      ],
      [
        { id: 'ax', kind: 'optical_axis', fromId: 'axL', toId: 'axR' },
        { id: 'ln', kind: 'lens_convex', fromId: 'lt', toId: 'lb', label: 'f = 10 cm' },
        { id: 'ob', kind: 'object_arrow', fromId: 'obB', toId: 'obT', label: 'الجسم' },
        { id: 'im', kind: 'image_arrow', fromId: 'imB', toId: 'imT', label: 'الصورة' },
        { id: 'r1', kind: 'ray_incident', fromId: 'obT', toId: 'ml' },
        { id: 'r2', kind: 'ray_incident', fromId: 'ml', toId: 'imT' },
        { id: 'r3', kind: 'ray_incident', fromId: 'obT', toId: 'imT' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'optics_plane_mirror_reflection',
    domain: 'optics_rays',
    titleAr: 'انعكاس الضوء على مرآة مستوية (قانون الانعكاس)',
    titleEn: 'Specular Reflection at a Plane Mirror',
    subtitleAr: 'تساوي زاوية السقوط مع زاوية الانعكاس بالنسبة للعمود المقام',
    subtitleEn: 'Angle of incidence equals angle of reflection relative to the normal',
    gradeBand: 'preparatory',
    suggestedStemAr: '<p>إذا كانت الزاوية بين الشعاع الساقط وسطح المرآة المستوية 35°، احسب زاوية الانعكاس والزاوية بين الشعاعين.</p>',
    suggestedStemEn: '<p>If the incident ray makes 35° with the plane mirror surface, find the angle of reflection.</p>',
    suggestedModelAnswerAr: '<p>زاوية السقوط = 90° − 35° = 55° = زاوية الانعكاس، والزاوية بين الشعاعين = 110°.</p>',
    suggestedModelAnswerEn: '<p>θ_i = 90° − 35° = 55° = θ_r; angle between incident and reflected rays is 110°.</p>',
    scene: makeScene(
      'optics_plane_mirror_reflection',
      'optics_rays',
      [
        { id: 'ml', x: 100, y: 230 },
        { id: 'mr', x: 460, y: 230 },
        { id: 'pt', x: 280, y: 230, showDot: true },
        { id: 'nt', x: 280, y: 85 },
        { id: 'inc', x: 140, y: 110 },
        { id: 'ref', x: 420, y: 110 },
      ],
      [
        { id: 'mir', kind: 'mirror_plane', fromId: 'ml', toId: 'mr', label: 'مرآة مستوية' },
        { id: 'nrm', kind: 'optical_axis', fromId: 'nt', toId: 'pt', label: 'العمود المقام' },
        { id: 'r1', kind: 'ray_incident', fromId: 'inc', toId: 'pt', label: '55°' },
        { id: 'r2', kind: 'ray_incident', fromId: 'pt', toId: 'ref', label: '55°' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'mech_two_blocks_contact_push',
    domain: 'mechanics_forces',
    titleAr: 'كتلتان متلامستان تدفعهما قوة أفقية',
    titleEn: 'Two Contact Blocks Pushed by Force F',
    subtitleAr: 'حساب العجلة المشتركة وقوة التلامس المتبادلة بين الكتلتين',
    subtitleEn: 'Compute common acceleration and internal contact force between blocks',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>تُدفع كتلتان متلامستان (3 كجم و 2 كجم) بقوة أفقية F = 20 N على سطح أملس. احسب العجلة وقوة الدفع على الكتلة الثانية.</p>',
    suggestedStemEn: '<p>Two blocks (3 kg and 2 kg) on a frictionless surface are pushed by F = 20 N. Find acceleration and contact force.</p>',
    suggestedModelAnswerAr: '<p>a = 20 / (3 + 2) = 4 m/s² · قوة التلامس = 2 × 4 = 8 N.</p>',
    suggestedModelAnswerEn: '<p>a = 20 / 5 = 4 m/s² · Contact force on 2 kg block = 2 × 4 = 8 N.</p>',
    scene: makeScene(
      'mech_two_blocks_contact_push',
      'mechanics_forces',
      [
        { id: 'f0', x: 75, y: 175 },
        { id: 'm1a', x: 180, y: 175 },
        { id: 'm1b', x: 265, y: 175 },
        { id: 'm2a', x: 270, y: 175 },
        { id: 'm2b', x: 345, y: 175 },
        { id: 'fl', x: 65, y: 205 },
        { id: 'fr', x: 470, y: 205 },
      ],
      [
        { id: 'flr', kind: 'wire', fromId: 'fl', toId: 'fr', color: '#475569' },
        { id: 'f', kind: 'vector_force', fromId: 'f0', toId: 'm1a', label: 'F = 20 N', color: '#dc2626' },
        { id: 'b1', kind: 'mass_block', fromId: 'm1a', toId: 'm1b', label: '3 kg' },
        { id: 'b2', kind: 'mass_block', fromId: 'm2a', toId: 'm2b', label: '2 kg' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'mech_spring_mass_vertical_eq',
    domain: 'mechanics_forces',
    titleAr: 'اتزان كتلة معلقة بزنبرك رأسي',
    titleEn: 'Vertical Spring-Mass Static Equilibrium',
    subtitleAr: 'تساوي قوة الشد المرونية مع الوزن (kx = mg) عند السكون',
    subtitleEn: 'Balance elastic restoring force against weight to find equilibrium stretch',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>عُلقت كتلة m = 0.5 kg في زنبرك رأسي ثابت مرونته k = 100 N/m (g = 10 m/s²). احسب مقدار الاستطالة عند الاتزان.</p>',
    suggestedStemEn: '<p>A 0.5 kg mass hangs from a vertical spring (k = 100 N/m, g = 10 m/s²). Find the equilibrium extension x.</p>',
    suggestedModelAnswerAr: '<p>x = mg / k = (0.5 × 10) / 100 = 0.05 m = 5 cm.</p>',
    suggestedModelAnswerEn: '<p>x = mg / k = 5 / 100 = 0.05 m (5 cm).</p>',
    scene: makeScene(
      'mech_spring_mass_vertical_eq',
      'mechanics_forces',
      [
        { id: 'cL', x: 205, y: 65 },
        { id: 'cR', x: 355, y: 65 },
        { id: 'spT', x: 280, y: 65, showDot: true },
        { id: 'spB', x: 280, y: 180 },
        { id: 'mB', x: 280, y: 220 },
        { id: 'wE', x: 280, y: 295 },
      ],
      [
        { id: 'ceil', kind: 'wire', fromId: 'cL', toId: 'cR', color: '#0f172a' },
        { id: 'spr', kind: 'spring', fromId: 'spT', toId: 'spB', label: 'k = 100 N/m', color: '#0284c7' },
        { id: 'mb', kind: 'mass_block', fromId: 'spB', toId: 'mB', label: '0.5 kg' },
        { id: 'wt', kind: 'vector_force', fromId: 'mB', toId: 'wE', label: 'mg = 5 N', color: '#dc2626' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
  {
    key: 'em_transformer_step_up_power',
    domain: 'em_waves',
    titleAr: 'محول كهربائي رافع للجهد وحساب التيار الثانوي',
    titleEn: 'Step-Up Ideal Power Transformer',
    subtitleAr: 'علاقة نسبة عدد اللفات بالجهد والتيار في المحول المثالي',
    subtitleEn: 'Relate primary/secondary turns ratio to output voltage and current',
    gradeBand: 'secondary',
    suggestedStemAr: '<p>محول مثالي عدد لفات ملفه الابتدائي 100 لفة والثانوي 500 لفة، متصل بمصدر 24 V. احسب جهد الملف الثانوي.</p>',
    suggestedStemEn: '<p>An ideal transformer has Np = 100, Ns = 500, and Vp = 24 V. Calculate the secondary voltage Vs.</p>',
    suggestedModelAnswerAr: '<p>Vs = Vp × (Ns / Np) = 24 × (500 / 100) = 120 V.</p>',
    suggestedModelAnswerEn: '<p>Vs = 24 × (500 / 100) = 120 V (step-up ratio 1:5).</p>',
    scene: makeScene(
      'em_transformer_step_up_power',
      'em_waves',
      [
        { id: 'tl', x: 110, y: 120 },
        { id: 'bl', x: 110, y: 225 },
        { id: 't1', x: 205, y: 120 },
        { id: 't2', x: 355, y: 120 },
        { id: 'tr', x: 455, y: 120 },
        { id: 'br', x: 455, y: 225 },
      ],
      [
        { id: 'ac', kind: 'ac_source', fromId: 'bl', toId: 'tl', label: '24 V' },
        { id: 'w1', kind: 'wire', fromId: 'tl', toId: 't1' },
        { id: 'trf', kind: 'transformer', fromId: 't1', toId: 't2', label: '100 : 500' },
        { id: 'w2', kind: 'wire', fromId: 't2', toId: 'tr' },
        { id: 'rl', kind: 'resistor', fromId: 'tr', toId: 'br', label: 'Load' },
        { id: 'wb', kind: 'wire', fromId: 'br', toId: 'bl' },
      ],
      [],
      { showCurrentArrows: false, numeralMode: 'western' }
    ),
  },
];

// ============================================================================
// SAFE VECTOR-TO-PNG RASTERIZER (FOR DOCX EXPORT & PREVIEWS)
// ============================================================================

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderSvgSubSupTspans(text: string): string {
  const runs = splitPhysicsSubSupRuns(text);
  if (runs.length <= 1 && runs[0]?.kind === 'normal') {
    return escapeXml(text);
  }
  let dyOffset = 0;
  return runs
    .map((r) => {
      const targetDy = r.kind === 'sub' ? 3.5 : r.kind === 'sup' ? -4.5 : 0;
      const stepDy = targetDy - dyOffset;
      dyOffset = targetDy;
      const fs = r.kind === 'normal' ? '' : ' font-size="76%"';
      const dyAttr = stepDy !== 0 ? ` dy="${stepDy}"` : '';
      return `<tspan${dyAttr}${fs}>${escapeXml(r.text)}</tspan>`;
    })
    .join('');
}

function buildPhysicsSvgStringForExport(scene: PhysicsScene): string {
  const W = scene.width || 540;
  const H = scene.height || 340;
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
  const textDir = scene.numeralMode === 'arabic_indic' ? 'rtl' : 'ltr';
  const parts: string[] = [];

  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>`);

  if (scene.showGrid) {
    for (let x = 20; x < W; x += 20) {
      parts.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#f1f5f9" stroke-width="1"/>`);
    }
    for (let y = 20; y < H; y += 20) {
      parts.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`);
    }
  }

  for (const el of scene.elements) {
    const a = nodeMap.get(el.fromId);
    const b = nodeMap.get(el.toId);
    if (!a || !b) continue;
    const stroke = el.color || '#0f172a';
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const caption = formatPhysicsElementCaption(el, scene.numeralMode, scene.showValues !== false);
    const isZeroLen = Math.hypot(dx, dy) < 2;

    if (el.kind === 'magnetic_field_in' || el.kind === 'magnetic_field_out') {
      parts.push(
        `<g transform="translate(${a.x},${a.y})"><circle r="10" fill="none" stroke="${escapeXml(stroke)}" stroke-width="1.6"/>` +
          (el.kind === 'magnetic_field_in'
            ? `<line x1="-5" y1="-5" x2="5" y2="5" stroke="${escapeXml(stroke)}" stroke-width="1.8"/><line x1="5" y1="-5" x2="-5" y2="5" stroke="${escapeXml(stroke)}" stroke-width="1.8"/>`
            : `<circle r="3" fill="${escapeXml(stroke)}"/>`) +
          `</g>`
      );
      continue;
    }

    if (el.kind === 'inclined_plane') {
      const topX = b.x;
      const topY = b.y - Math.max(70, Math.round(len * 0.48));
      const thetaStr =
        typeof el.value === 'number'
          ? `${formatPhysicsNumber(el.value, scene.numeralMode)}${translatePhysicsUnit(el.unit || '°', scene.numeralMode)}`
          : 'θ';
      parts.push(
        `<polygon points="${a.x},${a.y} ${b.x},${b.y} ${topX},${topY}" fill="rgba(148,163,184,0.14)" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
        `<path d="M ${a.x + 38} ${a.y} A 38 38 0 0 0 ${a.x + 33} ${a.y - 18}" fill="none" stroke="#0284c7" stroke-width="1.5"/>`
      );
      if (!el.hideLabel) {
        parts.push(
          `<text x="${(a.x + 54 + (el.labelDx ?? 0)).toFixed(1)}" y="${(a.y - 8 + (el.labelDy ?? 0)).toFixed(1)}" direction="${textDir}" unicode-bidi="isolate" font-size="12" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" fill="#0f172a">${renderSvgSubSupTspans(thetaStr)}</text>`
        );
      }
      continue;
    }

    if (el.kind === 'prism') {
      const h = Math.max(95, len);
      const halfW = h * 0.56;
      parts.push(
        `<polygon points="${a.x},${a.y} ${a.x - halfW},${a.y + h} ${a.x + halfW},${a.y + h}" fill="rgba(56,189,248,0.13)" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`
      );
      if (caption && !el.hideLabel) {
        parts.push(
          `<text x="${(a.x + (el.labelDx ?? 0)).toFixed(1)}" y="${(a.y + 42 + (el.labelDy ?? 0)).toFixed(1)}" text-anchor="middle" direction="${textDir}" unicode-bidi="isolate" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" fill="#0f172a">${renderSvgSubSupTspans(caption)}</text>`
        );
      }
      continue;
    }

    if (el.kind === 'wave_sine') {
      const pts: string[] = [];
      const steps = 72;
      const amp = 56 * (el.scale || 1);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = a.x + dx * t;
        const py = a.y + dy * t - Math.sin(t * Math.PI * 4) * amp;
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`);
      if (caption && !el.hideLabel) {
        parts.push(
          `<text x="${(mx + (el.labelDx ?? 0)).toFixed(1)}" y="${(my - amp - 14 + (el.labelDy ?? 0)).toFixed(1)}" text-anchor="middle" direction="${textDir}" unicode-bidi="isolate" font-size="12" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" fill="${escapeXml(stroke)}">${renderSvgSubSupTspans(caption)}</text>`
        );
      }
      continue;
    }

    const dashAttr = el.style === 'dashed' ? ' stroke-dasharray="5,4"' : '';

    if (el.kind === 'wire' || el.kind === 'optical_axis' || el.kind === 'ray_incident' || el.kind === 'ray_virtual') {
      const dash = el.kind === 'optical_axis' ? '8,4,2,4' : el.kind === 'ray_virtual' || el.style === 'dashed' ? '5,4' : '';
      const sw = el.kind === 'optical_axis' ? 1.3 : 2;
      parts.push(
        `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${escapeXml(el.kind === 'optical_axis' ? '#64748b' : stroke)}" stroke-width="${sw}" ${
          dash ? `stroke-dasharray="${dash}"` : ''
        }/>`
      );
      if ((el.kind === 'ray_incident' || el.kind === 'ray_virtual') && len > 20) {
        const ux = dx / len;
        const uy = dy / len;
        const rx1 = mx - ux * 8 + uy * 4;
        const rx2 = mx - ux * 8 - uy * 4;
        const ry1 = my - uy * 8 - ux * 4;
        const ry2 = my - uy * 8 + ux * 4;
        parts.push(`<polygon points="${mx},${my} ${rx1.toFixed(1)},${ry1.toFixed(1)} ${rx2.toFixed(1)},${ry2.toFixed(1)}" fill="${escapeXml(stroke)}"/>`);
      }
    } else if (el.kind === 'vector_force' || el.kind === 'object_arrow' || el.kind === 'image_arrow') {
      parts.push(
        `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${escapeXml(stroke)}" stroke-width="2.5"${dashAttr}/>`
      );
      const ux = dx / len;
      const uy = dy / len;
      const p1x = b.x - ux * 11 + uy * 5;
      const p1y = b.y - uy * 11 - ux * 5;
      const p2x = b.x - ux * 11 - uy * 5;
      const p2y = b.y - uy * 11 + ux * 5;
      parts.push(`<polygon points="${b.x},${b.y} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="${escapeXml(stroke)}"/>`);
    } else {
      let bodyLeft = 22;
      let bodyRight = 22;
      if (el.kind === 'solenoid') {
        bodyLeft = bodyRight = Math.min(80, len * 0.4);
      } else if (el.kind === 'spring') {
        bodyLeft = bodyRight = Math.min(34, len * 0.42);
      } else if (el.kind === 'battery' || el.kind === 'capacitor') {
        bodyLeft = bodyRight = 5;
      } else if (
        el.kind === 'bulb' ||
        el.kind === 'ammeter' ||
        el.kind === 'voltmeter' ||
        el.kind === 'galvanometer' ||
        el.kind === 'switch_open' ||
        el.kind === 'switch_closed'
      ) {
        bodyLeft = bodyRight = 16;
      } else if (el.kind === 'ac_source') {
        bodyLeft = bodyRight = 17;
      } else if (el.kind === 'diode' || el.kind === 'led') {
        bodyLeft = bodyRight = 11;
      } else if (el.kind === 'pulley') {
        bodyLeft = bodyRight = 0;
      } else if (el.kind === 'logic_not') {
        bodyLeft = 18;
        bodyRight = 24;
      } else if (el.kind === 'logic_nand' || el.kind === 'logic_nor') {
        bodyLeft = 20;
        bodyRight = 26;
      } else if (el.kind.startsWith('logic_')) {
        bodyLeft = 20;
        bodyRight = 20;
      } else if (el.kind === 'transformer') {
        bodyLeft = 24;
        bodyRight = 24;
      } else if (el.kind === 'fuse') {
        bodyLeft = 22;
        bodyRight = 22;
      } else if (el.kind === 'pendulum') {
        bodyLeft = 0;
        bodyRight = 0;
      }

      const ux = isZeroLen ? 1 : dx / len;
      const uy = isZeroLen ? 0 : dy / len;
      if (!isZeroLen) {
        const c1x = mx - ux * bodyLeft;
        const c1y = my - uy * bodyLeft;
        const c2x = mx + ux * bodyRight;
        const c2y = my + uy * bodyRight;
        parts.push(
          `<line x1="${a.x}" y1="${a.y}" x2="${c1x.toFixed(1)}" y2="${c1y.toFixed(1)}" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`,
          `<line x1="${c2x.toFixed(1)}" y1="${c2y.toFixed(1)}" x2="${b.x}" y2="${b.y}" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`
        );
      }

      parts.push(`<g transform="translate(${mx},${my}) rotate(${isZeroLen ? 0 : angleDeg.toFixed(1)})">`);
      if (el.kind === 'resistor' || el.kind === 'variable_resistor') {
        if (scene.notationStandard === 'ieee') {
          parts.push(`<polyline points="-22,0 -17,-8 -9,8 -1,-8 7,8 15,-8 22,0" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`);
        } else {
          parts.push(`<rect x="-22" y="-8" width="44" height="16" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`);
        }
        if (el.kind === 'variable_resistor') {
          parts.push(`<line x1="-14" y1="15" x2="14" y2="-15" stroke="${escapeXml(stroke)}" stroke-width="1.8"/>`);
        }
      } else if (el.kind === 'battery') {
        parts.push(
          `<rect x="-4" y="-12" width="8" height="24" fill="#ffffff"/>`,
          `<line x1="-5" y1="-10" x2="-5" y2="10" stroke="${escapeXml(stroke)}" stroke-width="3.2"/>`,
          `<line x1="5" y1="-17" x2="5" y2="17" stroke="${escapeXml(stroke)}" stroke-width="2.2"/>`,
          `<text x="12" y="-12" text-anchor="middle" font-size="11" font-weight="bold" fill="#dc2626">+</text>`,
          `<text x="-12" y="-12" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">−</text>`
        );
      } else if (el.kind === 'capacitor') {
        parts.push(
          `<rect x="-4" y="-15" width="8" height="30" fill="#ffffff"/>`,
          `<line x1="-5" y1="-16" x2="-5" y2="16" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`,
          `<line x1="5" y1="-16" x2="5" y2="16" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`
        );
      } else if (el.kind === 'inductor' || el.kind === 'solenoid') {
        const half = bodyLeft;
        const count = el.kind === 'solenoid' ? 6 : 4;
        const w = half * 2;
        const seg = w / count;
        let pathD = `M ${-half} 0`;
        for (let i = 0; i < count; i++) {
          const sx = -half + i * seg;
          pathD += ` Q ${sx + seg / 2} -18 ${sx + seg} 0`;
        }
        parts.push(`<path d="${pathD}" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2.2"${dashAttr}/>`);
      } else if (
        el.kind === 'bulb' ||
        el.kind === 'ammeter' ||
        el.kind === 'voltmeter' ||
        el.kind === 'galvanometer' ||
        el.kind === 'ac_source' ||
        el.kind === 'pulley'
      ) {
        const r = el.kind === 'ac_source' ? 17 : 16;
        parts.push(`<circle cx="0" cy="0" r="${r}" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`);
        if (el.kind === 'bulb') {
          parts.push(`<line x1="-11" y1="-11" x2="11" y2="11" stroke="${escapeXml(stroke)}" stroke-width="1.8"/><line x1="11" y1="-11" x2="-11" y2="11" stroke="${escapeXml(stroke)}" stroke-width="1.8"/>`);
        } else if (el.kind === 'ac_source') {
          parts.push(`<path d="M -9 0 Q -4.5 -9 0 0 T 9 0" fill="none" stroke="${escapeXml(stroke)}" stroke-width="1.8"/>`);
        } else if (el.kind === 'pulley') {
          parts.push(`<circle cx="0" cy="0" r="3" fill="${escapeXml(stroke)}"/>`);
        } else {
          const sym = el.kind === 'ammeter' ? 'A' : el.kind === 'voltmeter' ? 'V' : 'G';
          parts.push(`<text x="0" y="5" text-anchor="middle" font-size="14" font-weight="bold" fill="${escapeXml(stroke)}">${sym}</text>`);
        }
      } else if (el.kind === 'switch_open') {
        parts.push(
          `<rect x="-14" y="-3" width="28" height="6" fill="#ffffff"/>`,
          `<circle cx="-16" cy="0" r="3" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
          `<circle cx="16" cy="0" r="3" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
          `<line x1="-14" y1="-2" x2="14" y2="-16" stroke="${escapeXml(stroke)}" stroke-width="2.2"${dashAttr}/>`
        );
      } else if (el.kind === 'switch_closed') {
        parts.push(
          `<circle cx="-16" cy="0" r="3" fill="${escapeXml(stroke)}"/><circle cx="16" cy="0" r="3" fill="${escapeXml(stroke)}"/>`,
          `<line x1="-16" y1="0" x2="16" y2="0" stroke="${escapeXml(stroke)}" stroke-width="2.4"${dashAttr}/>`
        );
      } else if (el.kind === 'diode' || el.kind === 'led') {
        parts.push(
          `<polygon points="-11,-11 10,0 -11,11" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`,
          `<line x1="11" y1="-11" x2="11" y2="11" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`
        );
      } else if (el.kind === 'mass_block') {
        parts.push(`<rect x="-24" y="-18" width="48" height="36" rx="4" fill="#f1f5f9" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`);
      } else if (el.kind === 'spring') {
        const half = bodyLeft;
        parts.push(
          `<polyline points="${-half},0 ${-half * 0.78},-9 ${-half * 0.45},9 ${-half * 0.15},-9 ${half * 0.15},9 ${half * 0.45},-9 ${half * 0.78},9 ${half},0" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`
        );
      } else if (el.kind === 'transformer') {
        parts.push(
          `<rect x="-24" y="-22" width="48" height="44" fill="#ffffff" stroke="none"/>`,
          `<path d="M -24 -16 Q -10 -16 -10 -8 Q -10 0 -24 0 M -24 0 Q -10 0 -10 8 Q -10 16 -24 16" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2"/>`,
          `<line x1="-4" y1="-20" x2="-4" y2="20" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`,
          `<line x1="4" y1="-20" x2="4" y2="20" stroke="${escapeXml(stroke)}" stroke-width="2.4"/>`,
          `<path d="M 24 -16 Q 10 -16 10 -8 Q 10 0 24 0 M 24 0 Q 10 0 10 8 Q 10 16 24 16" fill="none" stroke="${escapeXml(stroke)}" stroke-width="2"/>`
        );
      } else if (el.kind === 'fuse') {
        parts.push(
          `<rect x="-22" y="-7" width="44" height="14" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`,
          `<line x1="-22" y1="0" x2="22" y2="0" stroke="${escapeXml(stroke)}" stroke-width="1.6"/>`
        );
      } else if (el.kind === 'pendulum') {
        parts.push(
          `<line x1="${-len / 2}" y1="0" x2="${len / 2 - 12}" y2="0" stroke="${escapeXml(stroke)}" stroke-width="1.8"/>`,
          `<circle cx="${len / 2 - 2}" cy="0" r="12" fill="#e2e8f0" stroke="${escapeXml(stroke)}" stroke-width="2"/>`
        );
      } else if (el.kind === 'lens_convex') {
        parts.push(`<path d="M -${Math.max(40, len / 2)} 0 Q 0 -16 ${Math.max(40, len / 2)} 0 Q 0 16 -${Math.max(40, len / 2)} 0 Z" fill="rgba(56,189,248,0.16)" stroke="${escapeXml(el.color || '#0284c7')}" stroke-width="2"${dashAttr}/>`);
      } else if (el.kind === 'lens_concave') {
        const hh = Math.max(45, len / 2);
        parts.push(`<path d="M -${hh} -12 Q 0 -3 ${hh} -12 L ${hh} 12 Q 0 3 -${hh} 12 Z" fill="rgba(56,189,248,0.16)" stroke="${escapeXml(el.color || '#0284c7')}" stroke-width="2"${dashAttr}/>`);
      } else if (el.kind === 'mirror_concave') {
        const hh = Math.max(48, len / 2);
        parts.push(`<path d="M -${hh} -10 Q 0 10 ${hh} -10" fill="none" stroke="${escapeXml(el.color || '#0284c7')}" stroke-width="2.8"${dashAttr}/>`);
      } else if (el.kind === 'mirror_convex') {
        const hh = Math.max(48, len / 2);
        parts.push(`<path d="M -${hh} 10 Q 0 -10 ${hh} 10" fill="none" stroke="${escapeXml(el.color || '#0284c7')}" stroke-width="2.8"${dashAttr}/>`);
      } else if (el.kind.startsWith('logic_')) {
        parts.push(`<rect x="-20" y="-15" width="40" height="30" rx="8" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`);
        if (el.kind === 'logic_nand' || el.kind === 'logic_nor' || el.kind === 'logic_not') {
          parts.push(`<circle cx="23" cy="0" r="3" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="1.8"/>`);
        }
        const gtxt = el.kind.replace('logic_', '').toUpperCase();
        parts.push(`<text x="0" y="4" text-anchor="middle" font-size="9" font-weight="bold" fill="${escapeXml(stroke)}">${escapeXml(gtxt)}</text>`);
      } else {
        parts.push(`<rect x="-18" y="-12" width="36" height="24" fill="#ffffff" stroke="${escapeXml(stroke)}" stroke-width="2"${dashAttr}/>`);
      }
      parts.push(`</g>`);
    }

    if (scene.showCurrentArrows && el.arrowDirection && el.arrowDirection !== 'none' && !isZeroLen) {
      const sign = el.arrowDirection === 'reverse' ? -1 : 1;
      const ux = (dx / len) * sign;
      const uy = (dy / len) * sign;
      const nx = -dy / len;
      const ny = dx / len;
      const posRatio = el.kind === 'wire' ? 0.5 : 0.16;
      const px = a.x + dx * posRatio;
      const py = a.y + dy * posRatio;
      const arrColor = el.color && el.color !== '#0f172a' ? el.color : '#0284c7';
      const pTipX = px + ux * 8;
      const pTipY = py + uy * 8;
      const p1X = px - ux * 6 + nx * 4.5;
      const p1Y = py - uy * 6 + ny * 4.5;
      const p2X = px - ux * 6 - nx * 4.5;
      const p2Y = py - uy * 6 - ny * 4.5;
      parts.push(`<polygon points="${pTipX.toFixed(1)},${pTipY.toFixed(1)} ${p1X.toFixed(1)},${p1Y.toFixed(1)} ${p2X.toFixed(1)},${p2Y.toFixed(1)}" fill="${escapeXml(arrColor)}"/>`);
      if (el.arrowLabel) {
        parts.push(
          `<text x="${(px + nx * 16).toFixed(1)}" y="${(py + ny * 16 + 3).toFixed(1)}" text-anchor="middle" direction="${textDir}" unicode-bidi="isolate" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round" fill="${escapeXml(arrColor)}">${renderSvgSubSupTspans(
            el.arrowLabel
          )}</text>`
        );
      }
    }

    if (caption && !el.hideLabel) {
      const nx = isZeroLen ? 0 : -dy / len;
      const ny = isZeroLen ? -1 : dx / len;
      const flipSign = el.flip ? -1 : 1;
      const effNx = nx * flipSign;
      const effNy = ny * flipSign;
      const isCircularMeter =
        el.kind === 'bulb' ||
        el.kind === 'ammeter' ||
        el.kind === 'voltmeter' ||
        el.kind === 'galvanometer' ||
        el.kind === 'ac_source' ||
        el.kind === 'pulley';
      const symbolHalfH =
        el.kind === 'battery'
          ? 18
          : el.kind === 'capacitor'
          ? 17
          : isCircularMeter
          ? 17
          : el.kind === 'inductor' || el.kind === 'solenoid'
          ? 15
          : el.kind === 'spring'
          ? 12
          : el.kind === 'transformer'
          ? 24
          : el.kind.startsWith('logic_')
          ? 16
          : el.kind === 'vector_force' || el.kind === 'object_arrow' || el.kind === 'image_arrow' || el.kind === 'pendulum'
          ? 6
          : el.kind === 'wire' || el.kind === 'ray_incident' || el.kind === 'ray_virtual' || el.kind === 'optical_axis'
          ? 4
          : 12;
      const clearance =
        el.kind === 'mass_block'
          ? 0
          : Math.abs(effNx) > 0.45
          ? symbolHalfH + 14
          : effNy > 0.45
          ? symbolHalfH + 18
          : symbolHalfH + 12;
      const labelSign = el.kind === 'mass_block' ? 0 : 1;
      const tx = mx + effNx * clearance * labelSign + (el.labelDx ?? 0);
      const ty = my + effNy * clearance * labelSign + (el.kind === 'mass_block' ? 4 : 0) + (el.labelDy ?? 0);
      const anchor =
        el.kind === 'mass_block'
          ? 'middle'
          : effNx > 0.45
          ? 'start'
          : effNx < -0.45
          ? 'end'
          : 'middle';
      parts.push(
        `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" direction="${textDir}" unicode-bidi="isolate" font-size="12" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" fill="${escapeXml(
          el.kind === 'mass_block' ? '#0f172a' : stroke
        )}">${renderSvgSubSupTspans(caption)}</text>`
      );
    }
  }

  for (const n of scene.nodes) {
    if (!n.label || n.hideLabel) continue;
    const lx = n.x + (n.labelDx ?? 0);
    const ly = n.y - 12 + (n.labelDy ?? 0);
    parts.push(
      `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" direction="${textDir}" unicode-bidi="isolate" font-size="11" font-weight="bold" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" fill="#1e293b">${renderSvgSubSupTspans(
        n.label
      )}</text>`
    );
  }

  for (const ann of scene.annotations) {
    const fSize = ann.fontSize || 12;
    const fWeight = ann.fontWeight === 'normal' ? 'normal' : 'bold';
    const boxStyle = ann.boxStyle || 'none';
    const metrics = computePhysicsTextBoxMetrics(ann.text, fSize, ann.padding ?? 8);
    const hasBg = ann.bgColor && ann.bgColor !== 'transparent';
    if (boxStyle !== 'none' || hasBg) {
      const rx = ann.x - metrics.boxW / 2;
      const ry = ann.y - metrics.boxH / 2;
      const strokeAttr = boxStyle !== 'none' ? escapeXml(ann.borderColor || '#0f172a') : 'none';
      const dashAttr = boxStyle === 'dashed' ? ' stroke-dasharray="5,3"' : '';
      const fillAttr = hasBg ? escapeXml(ann.bgColor!) : 'none';
      parts.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${metrics.boxW}" height="${metrics.boxH}" rx="${
          ann.borderRadius ?? 6
        }" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${boxStyle !== 'none' ? 1.6 : 0}"${dashAttr}/>`
      );
    }
    const startY = ann.y - ((metrics.lines.length - 1) * metrics.lineHeight) / 2 + fSize * 0.35;
    const halo = boxStyle === 'none' && !hasBg ? ' paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"' : '';
    const tspans = metrics.lines
      .map((line, idx) => `<tspan x="${ann.x}" y="${(startY + idx * metrics.lineHeight).toFixed(1)}">${line ? renderSvgSubSupTspans(line) : ' '}</tspan>`)
      .join('');
    parts.push(
      `<text text-anchor="middle" direction="${textDir}" unicode-bidi="isolate" font-size="${fSize}" font-weight="${fWeight}"${halo} fill="${escapeXml(
        ann.color || '#0f172a'
      )}">${tspans}</text>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

export async function renderPhysicsSceneToPngDataUrl(scene: PhysicsScene): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    const svgXml = buildPhysicsSvgStringForExport(scene);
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
      canvas.width = (scene.width || 540) * scale;
      canvas.height = (scene.height || 340) * scale;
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
