import QRCode from 'qrcode';

/**
 * ISO/IEC 15417 Code 128 Bar/Space Width Patterns (0..106).
 * Each symbol 0..105 encodes 6 alternating widths (bar, space, bar, space, bar, space) summing to 11 modules.
 * Symbol 106 (STOP) encodes 7 alternating widths summing to 13 modules.
 */
const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

const START_B = 104;
const START_C = 105;
const CODE_B_LATCH = 100;
const CODE_C_LATCH = 99;
const STOP_CODE = 106;

function fnv1aHash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Sanitizes an arbitrary label to printable Code 128 Set B ASCII characters (32..126).
 */
export function sanitizeBarcodeText(raw: string): string {
  return (raw || '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, 36);
}

/**
 * Deterministically derives a unique, verifiable exam-bound Code-128 identifier.
 * Each exam (and each version/seed) receives its own cryptographic-style short code.
 */
export function buildExamBarcodeCode(
  examId: string,
  versionLabel?: string | null,
  seed?: number | null,
  customLabel?: string | null
): string {
  const custom = sanitizeBarcodeText(customLabel || '');
  if (custom) return custom;

  const cleanExamId = (examId || 'EXAM')
    .replace(/^exam_/i, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
  const idCore = (cleanExamId.slice(-8) || 'EXAM0001').padStart(4, '0');
  const formTag = seed && Number.isFinite(seed) && seed > 0
    ? Number(seed).toString(36).toUpperCase()
    : 'MST';
  const digest = fnv1aHash32(`${examId}|${versionLabel || 'MASTER'}|${seed || 0}`)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0')
    .slice(0, 4);

  return `EX-${idCore}-${formTag}-${digest}`;
}

/**
 * Encodes ASCII text into ISO/IEC 15417 Code 128 symbol values using optimal Set B/C switching
 * plus Mod-103 checksum and Stop symbol.
 */
export function encodeCode128Symbols(rawText: string): {
  text: string;
  values: number[];
  checksum: number;
  totalModules: number;
  bars: Array<{ x: number; width: number }>;
} {
  const text = sanitizeBarcodeText(rawText) || 'EX-0000-MST';
  const values: number[] = [];

  const isDigitRun = (pos: number, minLen: number) => {
    let count = 0;
    while (pos + count < text.length && text.charCodeAt(pos + count) >= 48 && text.charCodeAt(pos + count) <= 57) {
      count++;
      if (count >= minLen) return true;
    }
    return false;
  };

  let inSetC = isDigitRun(0, 4);
  values.push(inSetC ? START_C : START_B);

  let i = 0;
  while (i < text.length) {
    if (inSetC) {
      if (i + 1 < text.length && isDigitRun(i, 2)) {
        values.push(Number(text.slice(i, i + 2)));
        i += 2;
      } else {
        values.push(CODE_B_LATCH);
        inSetC = false;
      }
    } else {
      if (isDigitRun(i, 4)) {
        values.push(CODE_C_LATCH);
        inSetC = true;
      } else {
        const code = text.charCodeAt(i);
        const val = code >= 32 && code <= 126 ? code - 32 : 0;
        values.push(val);
        i += 1;
      }
    }
  }

  let weightedSum = values[0];
  for (let idx = 1; idx < values.length; idx++) {
    weightedSum += values[idx] * idx;
  }
  const checksum = weightedSum % 103;
  values.push(checksum);
  values.push(STOP_CODE);

  const quietModules = 10;
  let cursor = quietModules;
  const bars: Array<{ x: number; width: number }> = [];

  for (const sym of values) {
    const pattern = CODE128_PATTERNS[sym] || CODE128_PATTERNS[0];
    for (let p = 0; p < pattern.length; p++) {
      const w = Number(pattern[p]);
      if (p % 2 === 0) {
        bars.push({ x: cursor, width: w });
      }
      cursor += w;
    }
  }

  const totalModules = cursor + quietModules;
  return { text, values, checksum, totalModules, bars };
}

/**
 * Generates a crisp standalone Code-128 SVG string suitable for data-URI or print output.
 */
export function generateCode128Svg(
  rawText: string,
  options?: {
    barHeight?: number;
    showText?: boolean;
    inkColor?: string;
    backgroundColor?: string;
  }
): { svg: string; text: string; totalModules: number } {
  const barHeight = options?.barHeight ?? 28;
  const showText = options?.showText !== false;
  const inkColor = options?.inkColor || '#0f172a';
  const backgroundColor = options?.backgroundColor || '#ffffff';

  const { text, totalModules, bars } = encodeCode128Symbols(rawText);
  const textHeight = showText ? 11 : 2;
  const topPad = 2;
  const totalHeight = topPad + barHeight + textHeight;

  const rects = bars
    .map((b) => `<rect x="${b.x}" y="${topPad}" width="${b.width}" height="${barHeight}" fill="${inkColor}" />`)
    .join('');

  const safeLabel = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const textNode = showText
    ? `<text x="${(totalModules / 2).toFixed(2)}" y="${topPad + barHeight + 9}" text-anchor="middle" font-family="ui-monospace, 'JetBrains Mono', monospace" font-size="8.5" font-weight="700" letter-spacing="0.8" fill="${inkColor}">${safeLabel}</text>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalHeight}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${backgroundColor}"/>${rects}${textNode}</svg>`;
  return { svg, text, totalModules };
}

export function generateCode128SvgDataUrl(
  rawText: string,
  options?: {
    barHeight?: number;
    showText?: boolean;
    inkColor?: string;
    backgroundColor?: string;
  }
): string {
  const { svg } = generateCode128Svg(rawText, options);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Renders an authentic Code-128 barcode into a crisp PNG data URL for MS Word (.docx) embedding.
 */
export async function renderCode128PngDataUrl(
  rawText: string,
  options?: { modulePx?: number; barHeightPx?: number; showText?: boolean }
): Promise<string> {
  if (typeof document === 'undefined') return '';
  const modulePx = options?.modulePx ?? 2;
  const barHeightPx = options?.barHeightPx ?? 48;
  const showText = options?.showText !== false;
  const { text, totalModules, bars } = encodeCode128Symbols(rawText);

  const canvas = document.createElement('canvas');
  canvas.width = totalModules * modulePx;
  canvas.height = barHeightPx + (showText ? 20 : 6);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  for (const b of bars) {
    ctx.fillRect(b.x * modulePx, 3, b.width * modulePx, barHeightPx);
  }

  if (showText) {
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, canvas.width / 2, barHeightPx + 6);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Generates a vector SVG QR code as a data:image/svg+xml URL so QR prints
 * with infinite crispness at any zoom or 300 DPI PDF export (zero pixelation).
 */
export async function generateCrispQrSvgDataUrl(payload: string): Promise<string> {
  const svg = await QRCode.toString(payload, {
    type: 'svg',
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Generates a synchronous, razor-sharp 1:1 Square 2D Barcode SVG using QRCode.create.
 * Works identically in browser render, SSR, and 300 DPI PDF capture with zero async flicker.
 */
export function generateSquareBarcodeSvg(
  payloadOrCode: string,
  options?: {
    inkColor?: string;
    backgroundColor?: string;
    quietModules?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  }
): { svg: string; modulesSize: number } {
  const inkColor = options?.inkColor || '#0f172a';
  const backgroundColor = options?.backgroundColor || '#ffffff';
  const quiet = Math.max(1, Math.min(4, options?.quietModules ?? 2));
  const ecl = options?.errorCorrectionLevel || 'M';
  const safeInput = (payloadOrCode || 'EX-0000-MST').trim() || 'EX-0000-MST';

  const qr = QRCode.create(safeInput, { errorCorrectionLevel: ecl });
  const size = qr.modules.size;
  const total = size + quiet * 2;

  const rects: string[] = [];
  for (let row = 0; row < size; row++) {
    let runStart = -1;
    for (let col = 0; col <= size; col++) {
      const dark = col < size ? Boolean(qr.modules.get(row, col)) : false;
      if (dark && runStart === -1) {
        runStart = col;
      } else if (!dark && runStart !== -1) {
        rects.push(
          `<rect x="${quiet + runStart}" y="${quiet + row}" width="${col - runStart}" height="1" fill="${inkColor}"/>`
        );
        runStart = -1;
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${backgroundColor}"/>${rects.join('')}</svg>`;
  return { svg, modulesSize: size };
}

export function generateSquareBarcodeSvgDataUrl(
  payloadOrCode: string,
  options?: {
    inkColor?: string;
    backgroundColor?: string;
    quietModules?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  }
): string {
  const { svg } = generateSquareBarcodeSvg(payloadOrCode, options);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Renders a crisp 1:1 Square 2D Barcode PNG (with optional readable exam code caption below)
 * for MS Word (.docx) embedding.
 */
export async function renderSquareBarcodePngDataUrl(
  payloadOrCode: string,
  options?: { sizePx?: number; quietModules?: number; captionText?: string }
): Promise<string> {
  if (typeof document === 'undefined') return '';
  const sizePx = options?.sizePx ?? 132;
  const quiet = Math.max(1, Math.min(4, options?.quietModules ?? 2));
  const safeInput = (payloadOrCode || 'EX-0000-MST').trim() || 'EX-0000-MST';
  const qr = QRCode.create(safeInput, { errorCorrectionLevel: 'M' });
  const modulesSize = qr.modules.size;
  const totalModules = modulesSize + quiet * 2;
  const modulePx = Math.max(2, Math.floor(sizePx / totalModules));
  const matrixPx = totalModules * modulePx;
  const caption = options?.captionText?.trim() || '';
  const captionH = caption ? 18 : 0;

  const canvas = document.createElement('canvas');
  canvas.width = matrixPx;
  canvas.height = matrixPx + captionH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  for (let row = 0; row < modulesSize; row++) {
    for (let col = 0; col < modulesSize; col++) {
      if (qr.modules.get(row, col)) {
        ctx.fillRect((quiet + col) * modulePx, (quiet + row) * modulePx, modulePx, modulePx);
      }
    }
  }

  if (caption) {
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(caption, canvas.width / 2, matrixPx + 2);
  }

  return canvas.toDataURL('image/png');
}

