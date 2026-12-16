import type {
  GeometryAngle,
  GeometryCircle,
  GeometryNumeralMode,
  GeometryPoint,
  GeometryScene,
  GeometrySegment,
  PlaneGeometryLibrarySettings,
} from '../types/exam';

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const VERTEX_LETTER_SETS: Record<PlaneGeometryLibrarySettings['defaultVertexLabelSet'], string[]> = {
  arabic_classic: ['أ', 'ب', 'جـ', 'د', 'هـ', 'و', 'م', 'ن', 'س', 'ص', 'ع', 'ل', 'أَ', 'بَ', 'جَ'],
  arabic_math: ['س', 'ص', 'ع', 'ل', 'م', 'ن', 'هـ', 'و', 'أ', 'ب', 'جـ', 'د', 'ك', 'ط', 'ق'],
  latin_upper: ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'N', 'P', 'Q', 'R', 'S', 'X', 'Y', 'Z'],
};

export const ARABIC_GEOMETRY_LETTERS = VERTEX_LETTER_SETS.arabic_classic;

export function getNextVertexLabel(
  points: GeometryPoint[],
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): string {
  const letters = VERTEX_LETTER_SETS[letterSet] || ARABIC_GEOMETRY_LETTERS;
  const used = new Set(points.map((p) => p.label));
  return letters.find((l) => !used.has(l)) || (letterSet === 'latin_upper' ? `P${points.length + 1}` : `ن${points.length + 1}`);
}

export function toArabicIndicDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)] ?? d);
}

export function toWesternDigits(input: string | number): string {
  return String(input).replace(/[٠-٩]/g, (d) => {
    const idx = ARABIC_INDIC_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

const AR_TO_LATIN_SINGLE: Record<string, string> = {
  أ: 'A',
  ب: 'B',
  ج: 'C',
  د: 'D',
  ه: 'E',
  و: 'F',
  ز: 'Z',
  ح: 'H',
  ك: 'K',
  ل: 'L',
  م: 'M',
  ن: 'N',
  ق: 'Q',
  ر: 'R',
  س: 'x',
  ص: 'y',
  ع: 'z',
};

const LATIN_TO_AR_SINGLE: Record<string, string> = {
  A: 'أ',
  B: 'ب',
  C: 'جـ',
  D: 'د',
  E: 'هـ',
  F: 'و',
  G: 'ج',
  H: 'ح',
  K: 'ك',
  L: 'ل',
  M: 'م',
  O: 'م',
  N: 'ن',
  P: 'ن',
  Q: 'ق',
  R: 'ر',
  Z: 'ز',
  x: 'س',
  y: 'ص',
  z: 'ع',
  r: 'نق',
};

export function formatGeometryText(text: string, mode: GeometryNumeralMode): string {
  if (!text) return '';
  let out = String(text);

  if (mode === 'western') {
    out = toWesternDigits(out)
      .replace(/؟/g, '?')
      .replace(/،/g, ',')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])سم(?![\u0621-\u064A\u0671-\u06D3])/g, 'cm')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])ملم(?![\u0621-\u064A\u0671-\u06D3])/g, 'mm')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])كم(?![\u0621-\u064A\u0671-\u06D3])/g, 'km')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])نق(?![\u0621-\u064A\u0671-\u06D3])/g, 'r')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])وحدة(?![\u0621-\u064A\u0671-\u06D3])/g, 'u')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])جا(?![\u0621-\u064A\u0671-\u06D3])/g, 'sin')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])جتا(?![\u0621-\u064A\u0671-\u06D3])/g, 'cos')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])ظا(?![\u0621-\u064A\u0671-\u06D3])/g, 'tan')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])ط(?![\u0621-\u064A\u0671-\u06D3])/g, 'π')
      .replace(/أَ/g, "A'")
      .replace(/بَ/g, "B'")
      .replace(/جَ/g, "C'")
      .replace(/دَ/g, "D'")
      .replace(/جـ/g, 'C')
      .replace(/هـ/g, 'E')
      .replace(/(?<![\u0621-\u064A\u0671-\u06D3])([أبجدهوزحكلمنقرسصع])(?![\u0621-\u064A\u0671-\u06D3])/g, (m) => AR_TO_LATIN_SINGLE[m] || m);
    return out;
  }

  out = out
    .replace(/\bcm\b/g, 'سم')
    .replace(/\bmm\b/g, 'مم')
    .replace(/\bkm\b/g, 'كم')
    .replace(/(?<=\d|\s)m\b/g, 'م')
    .replace(/\bsin\b/g, 'جا')
    .replace(/\bcos\b/g, 'جتا')
    .replace(/\btan\b/g, 'ظا')
    .replace(/π/g, 'ط')
    .replace(/\?/g, '؟')
    .replace(/A'/g, 'أَ')
    .replace(/B'/g, 'بَ')
    .replace(/C'/g, 'جَ')
    .replace(/D'/g, 'دَ')
    .replace(/(?<![A-Za-z])([ABCDEFGHKLMNOPQRZxyzr])(?![A-Za-z])/g, (m) => LATIN_TO_AR_SINGLE[m] || m);
  return toArabicIndicDigits(out);
}

/**
 * Formats angle labels cleanly for both Arabic (RTL, degree mark at top-left)
 * and English (LTR, degree mark at top-right), automatically wrapping compound
 * algebraic expressions like "٢س + ١٠°" into "(٢س + ١٠)°" with strong BiDi isolation.
 */
export function formatAngleDisplayText(raw: string, mode: GeometryNumeralMode, forSvgText = true): string {
  if (!raw) return '';
  // Strip any existing directional markers so repeated calls are idempotent
  let cleaned = raw.replace(/[\u200E\u200F]/g, '').trim().replace(/\s+°/g, '°');
  if (cleaned.startsWith('°') && cleaned.length > 1) {
    cleaned = `${cleaned.slice(1).trim()}°`;
  }
  let text = formatGeometryText(cleaned, mode);
  if (text.endsWith('°')) {
    const inner = text.slice(0, -1).trim();
    if (/[+\-*/=×÷±]/.test(inner) && !(inner.startsWith('(') && inner.endsWith(')'))) {
      text = `(${inner})°`;
    }
  }
  if (forSvgText && text.includes('°')) {
    if (mode === 'arabic_indic') {
      // Anchor both sides with RLM so ° stays visually at top-left in Arabic RTL SVG <text>
      return `\u200F${text}\u200F`;
    }
    return `\u200E${text}\u200E`;
  }
  return text;
}

export function localizeGeometryScene(scene: GeometryScene, targetMode: GeometryNumeralMode): GeometryScene {
  return {
    ...scene,
    numeralMode: targetMode,
    unitLabel: formatGeometryText(scene.unitLabel || (targetMode === 'arabic_indic' ? 'سم' : 'cm'), targetMode),
    points: scene.points.map((p) => ({
      ...p,
      label: p.label ? formatGeometryText(p.label, targetMode) : p.label,
    })),
    segments: scene.segments.map((s) => ({
      ...s,
      label: s.label
        ? s.label.includes('°')
          ? formatAngleDisplayText(s.label, targetMode, false)
          : formatGeometryText(s.label, targetMode)
        : s.label,
    })),
    circles: scene.circles.map((c) => ({
      ...c,
      label: c.label
        ? c.label.includes('°')
          ? formatAngleDisplayText(c.label, targetMode, false)
          : formatGeometryText(c.label, targetMode)
        : c.label,
    })),
    angles: scene.angles.map((a) => ({
      ...a,
      label: a.label ? formatAngleDisplayText(a.label, targetMode, false) : a.label,
    })),
    labels: scene.labels.map((l) => ({
      ...l,
      text: l.text
        ? l.text.includes('°')
          ? formatAngleDisplayText(l.text, targetMode, false)
          : formatGeometryText(l.text, targetMode)
        : l.text,
    })),
  };
}

export function distancePx(p1: GeometryPoint, p2: GeometryPoint): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

export function computeScaledLength(p1: GeometryPoint, p2: GeometryPoint, scene: GeometryScene): number {
  const scale = scene.scaleUnitPerPx || 0.04; // default 25px = 1 unit
  return Math.round(distancePx(p1, p2) * scale * 10) / 10;
}

export function computeAngleDegrees(a: GeometryPoint, v: GeometryPoint, c: GeometryPoint): number {
  const vax = a.x - v.x;
  const vay = a.y - v.y;
  const vcx = c.x - v.x;
  const vcy = c.y - v.y;
  const lenA = Math.hypot(vax, vay);
  const lenC = Math.hypot(vcx, vcy);
  if (lenA < 1e-4 || lenC < 1e-4) return 0;
  const dot = Math.max(-1, Math.min(1, (vax * vcx + vay * vcy) / (lenA * lenC)));
  return Math.round((Math.acos(dot) * 180) / Math.PI);
}

export function getSegmentDisplayLabel(
  seg: GeometrySegment,
  p1: GeometryPoint,
  p2: GeometryPoint,
  scene: GeometryScene
): string {
  if (seg.hideLabel) return '';
  if (seg.label && seg.label.trim()) {
    const trimmed = seg.label.trim();
    return trimmed.includes('°')
      ? formatAngleDisplayText(trimmed, scene.numeralMode, true)
      : formatGeometryText(trimmed, scene.numeralMode);
  }
  if (seg.showAutoLength) {
    const val = computeScaledLength(p1, p2, scene);
    const unit = scene.unitLabel || (scene.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
    return formatGeometryText(`${val} ${unit}`, scene.numeralMode);
  }
  return '';
}

export function getAngleDisplayLabel(
  ang: GeometryAngle,
  a: GeometryPoint,
  v: GeometryPoint,
  c: GeometryPoint,
  scene: GeometryScene,
  forSvgText = true
): string {
  if (ang.hideLabel) return '';
  if (ang.label && ang.label.trim()) {
    return formatAngleDisplayText(ang.label.trim(), scene.numeralMode, forSvgText);
  }
  if (ang.showAutoMeasure) {
    const deg = computeAngleDegrees(a, v, c);
    return formatAngleDisplayText(`${deg}°`, scene.numeralMode, forSvgText);
  }
  return '';
}

export function buildRightAngleSquarePath(
  a: GeometryPoint,
  v: GeometryPoint,
  c: GeometryPoint,
  size = 13
): string {
  const lenA = Math.hypot(a.x - v.x, a.y - v.y) || 1;
  const lenC = Math.hypot(c.x - v.x, c.y - v.y) || 1;
  const ux = ((a.x - v.x) / lenA) * size;
  const uy = ((a.y - v.y) / lenA) * size;
  const vx = ((c.x - v.x) / lenC) * size;
  const vy = ((c.y - v.y) / lenC) * size;
  const p1x = v.x + ux;
  const p1y = v.y + uy;
  const p2x = v.x + ux + vx;
  const p2y = v.y + uy + vy;
  const p3x = v.x + vx;
  const p3y = v.y + vy;
  return `M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`;
}

export function buildAngleArcInfo(
  a: GeometryPoint,
  v: GeometryPoint,
  c: GeometryPoint,
  radius = 24
): { path: string; labelX: number; labelY: number } {
  const ang1 = Math.atan2(a.y - v.y, a.x - v.x);
  const ang2 = Math.atan2(c.y - v.y, c.x - v.x);
  let diff = ang2 - ang1;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;

  const sweep = diff >= 0 ? 1 : 0;
  const x1 = v.x + Math.cos(ang1) * radius;
  const y1 = v.y + Math.sin(ang1) * radius;
  const x2 = v.x + Math.cos(ang2) * radius;
  const y2 = v.y + Math.sin(ang2) * radius;
  const bisector = ang1 + diff / 2;
  const labelRadius = radius + 16;

  return {
    path: `M ${x1} ${y1} A ${radius} ${radius} 0 0 ${sweep} ${x2} ${y2}`,
    labelX: v.x + Math.cos(bisector) * labelRadius,
    labelY: v.y + Math.sin(bisector) * labelRadius,
  };
}

export function getSceneCentroid(scene: GeometryScene): { x: number; y: number } {
  const visible = scene.points.filter((p) => !p.hidden);
  const pts = visible.length > 0 ? visible : scene.points;
  if (pts.length === 0) return { x: scene.width / 2, y: scene.height / 2 };
  const sum = pts.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / pts.length, y: sum.y / pts.length };
}

export function getSegmentLabelPosition(
  seg: GeometrySegment,
  p1: GeometryPoint,
  p2: GeometryPoint,
  centroid: { x: number; y: number }
): { x: number; y: number; nx: number; ny: number } {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  // Push segment label outward away from polygon centroid by default
  const dot = nx * (mx - centroid.x) + ny * (my - centroid.y);
  if (dot < -0.5) {
    nx = -nx;
    ny = -ny;
  }
  if (seg.flipLabelSide) {
    nx = -nx;
    ny = -ny;
  }
  const baseDist = seg.labelOffsetPx ?? 17;
  // Extra clearance for horizontal Arabic/English labels on vertical or steep edges
  const dist = baseDist + Math.abs(nx) * 14 + Math.abs(ny) * 2;
  return {
    x: Math.round((mx + nx * dist + (seg.labelDx ?? 0)) * 10) / 10,
    y: Math.round((my + ny * dist + (seg.labelDy ?? 0)) * 10) / 10,
    nx,
    ny,
  };
}

export interface GeometryTextBoxMetrics {
  lines: string[];
  lineHeight: number;
  padX: number;
  padY: number;
  boxW: number;
  boxH: number;
}

export function computeGeometryTextBoxMetrics(
  text: string,
  fontSize = 13,
  padding = 8
): GeometryTextBoxMetrics {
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
  const boxW = Math.max(36, Math.ceil(maxCharUnits * fontSize) + padX * 2);
  const boxH = Math.max(lineHeight + padY * 2, lines.length * lineHeight + padY * 2);
  return { lines, lineHeight, padX, padY, boxW, boxH };
}

function makeGeoId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Keeps the entire geometry scene cleanly framed and centered inside the 480x300 viewport,
 * scaling uniformly only if elements exceed canvas padding, while preserving proportions.
 */
export function fitAndCenterScene(scene: GeometryScene, paddingPx = 32): GeometryScene {
  if (scene.points.length === 0) return scene;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const pMap = new Map(scene.points.map((p) => [p.id, p]));
  scene.points.forEach((p) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  });
  scene.circles.forEach((c) => {
    const center = pMap.get(c.centerId);
    if (!center) return;
    minX = Math.min(minX, center.x - c.radius);
    minY = Math.min(minY, center.y - c.radius);
    maxX = Math.max(maxX, center.x + c.radius);
    maxY = Math.max(maxY, center.y + c.radius);
  });

  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const availW = scene.width - paddingPx * 2;
  const availH = scene.height - paddingPx * 2;
  const factor = bw > availW || bh > availH ? Math.min(availW / bw, availH / bh) : 1;

  const cxOld = (minX + maxX) / 2;
  const cyOld = (minY + maxY) / 2;
  const cxNew = scene.width / 2;
  const cyNew = scene.height / 2;

  return {
    ...scene,
    scaleUnitPerPx: factor !== 1 ? Number(((scene.scaleUnitPerPx || 0.04) / factor).toFixed(5)) : scene.scaleUnitPerPx,
    points: scene.points.map((p) => ({
      ...p,
      x: Math.round(cxNew + (p.x - cxOld) * factor),
      y: Math.round(cyNew + (p.y - cyOld) * factor),
    })),
    circles: scene.circles.map((c) => ({
      ...c,
      radius: Math.max(10, Math.round(c.radius * factor)),
    })),
    labels: scene.labels.map((l) => ({
      ...l,
      x: Math.round(cxNew + (l.x - cxOld) * factor),
      y: Math.round(cyNew + (l.y - cyOld) * factor),
    })),
  };
}

/**
 * True Parametric Constraint: Resizes a segment to exact real units by physically moving
 * endpoint(s) along the segment direction vector, then ensures the scene remains inside bounds.
 */
export function resizeSegmentToExactLength(
  scene: GeometryScene,
  segmentId: string,
  targetUnits: number,
  anchorMode: 'from' | 'to' | 'center' = 'from',
  updateTextLabel = true
): GeometryScene {
  if (!Number.isFinite(targetUnits) || targetUnits <= 0) return scene;
  const seg = scene.segments.find((s) => s.id === segmentId);
  if (!seg) return scene;
  const p1 = scene.points.find((p) => p.id === seg.fromId);
  const p2 = scene.points.find((p) => p.id === seg.toId);
  if (!p1 || !p2) return scene;

  const scale = scene.scaleUnitPerPx || 0.04;
  const targetPx = Math.max(10, targetUnits / scale);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  let nextP1 = { ...p1 };
  let nextP2 = { ...p2 };

  if (anchorMode === 'from') {
    nextP2.x = Math.round(p1.x + ux * targetPx);
    nextP2.y = Math.round(p1.y + uy * targetPx);
  } else if (anchorMode === 'to') {
    nextP1.x = Math.round(p2.x - ux * targetPx);
    nextP1.y = Math.round(p2.y - uy * targetPx);
  } else {
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    nextP1.x = Math.round(mx - (ux * targetPx) / 2);
    nextP1.y = Math.round(my - (uy * targetPx) / 2);
    nextP2.x = Math.round(mx + (ux * targetPx) / 2);
    nextP2.y = Math.round(my + (uy * targetPx) / 2);
  }

  const unit = scene.unitLabel || (scene.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const nextSegments = scene.segments.map((s) =>
    s.id === segmentId
      ? {
          ...s,
          label: updateTextLabel ? `${Math.round(targetUnits * 10) / 10} ${unit}` : s.label,
        }
      : s
  );

  const nextScene: GeometryScene = {
    ...scene,
    points: scene.points.map((p) => (p.id === nextP1.id ? nextP1 : p.id === nextP2.id ? nextP2 : p)),
    segments: nextSegments,
  };
  return fitAndCenterScene(nextScene, 24);
}

/**
 * True Parametric Constraint: Sets an angle to exact degrees by rotating arm A or C
 * around the vertex V while preserving arm length.
 */
export function setAngleExactDegrees(
  scene: GeometryScene,
  angleId: string,
  targetDegrees: number,
  moveArm: 'c' | 'a' = 'c',
  updateTextLabel = true
): GeometryScene {
  if (!Number.isFinite(targetDegrees) || targetDegrees <= 1 || targetDegrees >= 179) return scene;
  const ang = scene.angles.find((x) => x.id === angleId);
  if (!ang) return scene;
  const a = scene.points.find((p) => p.id === ang.aId);
  const v = scene.points.find((p) => p.id === ang.vertexId);
  const c = scene.points.find((p) => p.id === ang.cId);
  if (!a || !v || !c) return scene;

  const angA = Math.atan2(a.y - v.y, a.x - v.x);
  const angC = Math.atan2(c.y - v.y, c.x - v.x);
  let diff = angC - angA;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  const sign = diff >= 0 ? 1 : -1;
  const rad = (targetDegrees * Math.PI) / 180;

  let nextA = { ...a };
  let nextC = { ...c };

  if (moveArm === 'c') {
    const r = Math.hypot(c.x - v.x, c.y - v.y) || 90;
    const newAng = angA + sign * rad;
    nextC.x = Math.round(v.x + Math.cos(newAng) * r);
    nextC.y = Math.round(v.y + Math.sin(newAng) * r);
  } else {
    const r = Math.hypot(a.x - v.x, a.y - v.y) || 90;
    const newAng = angC - sign * rad;
    nextA.x = Math.round(v.x + Math.cos(newAng) * r);
    nextA.y = Math.round(v.y + Math.sin(newAng) * r);
  }

  const isRightNow = Math.abs(targetDegrees - 90) < 0.5;
  const nextScene: GeometryScene = {
    ...scene,
    points: scene.points.map((p) => (p.id === nextA.id ? nextA : p.id === nextC.id ? nextC : p)),
    angles: scene.angles.map((x) =>
      x.id === angleId
        ? {
            ...x,
            isRight: isRightNow,
            label: isRightNow ? '' : updateTextLabel ? `${Math.round(targetDegrees)}°` : x.label,
          }
        : x
    ),
  };
  return fitAndCenterScene(nextScene, 24);
}

export function setCircleRadiusInUnits(
  scene: GeometryScene,
  circleId: string,
  radiusUnits: number,
  updateTextLabel = false
): GeometryScene {
  if (!Number.isFinite(radiusUnits) || radiusUnits <= 0) return scene;
  const scale = scene.scaleUnitPerPx || 0.04;
  const radiusPx = Math.max(12, Math.min(145, Math.round(radiusUnits / scale)));
  const unit = scene.unitLabel || (scene.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  return {
    ...scene,
    circles: scene.circles.map((c) =>
      c.id === circleId
        ? {
            ...c,
            radius: radiusPx,
            label: updateTextLabel
              ? `${scene.numeralMode === 'arabic_indic' ? 'نق' : 'r'} = ${Math.round(radiusUnits * 10) / 10} ${unit}`
              : c.label,
          }
        : c
    ),
  };
}

/**
 * Polar Ray Builder: From an origin point, projects a new point at exact length (units)
 * and exact standard math angle (0° right, 90° up, 180° left, 270° down) + segment.
 */
export function constructPolarRay(
  scene: GeometryScene,
  originPointId: string,
  lengthUnits: number,
  angleDeg: number,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic',
  strokeColor = '#0f172a'
): GeometryScene {
  const origin = scene.points.find((p) => p.id === originPointId);
  if (!origin || !Number.isFinite(lengthUnits) || lengthUnits <= 0) return scene;

  const scale = scene.scaleUnitPerPx || 0.04;
  const px = Math.max(12, lengthUnits / scale);
  const rad = (angleDeg * Math.PI) / 180;
  const newX = Math.round(origin.x + Math.cos(rad) * px);
  const newY = Math.round(origin.y - Math.sin(rad) * px);

  const label = getNextVertexLabel(scene.points, letterSet);
  const newPt: GeometryPoint = {
    id: makeGeoId('pt'),
    label,
    x: newX,
    y: newY,
    labelDx: Math.cos(rad) >= 0 ? 12 : -12,
    labelDy: Math.sin(rad) >= 0 ? -12 : 14,
  };
  const unit = scene.unitLabel || (scene.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const newSeg: GeometrySegment = {
    id: makeGeoId('seg'),
    fromId: origin.id,
    toId: newPt.id,
    style: 'solid',
    color: strokeColor,
    label: `${Math.round(lengthUnits * 10) / 10} ${unit}`,
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: [...scene.points, newPt],
      segments: [...scene.segments, newSeg],
    },
    24
  );
}

/**
 * Parametric Triangle by 3 sides (SSS) via Law of Cosines.
 */
export function constructTriangleSSS(
  sideA: number,
  sideB: number,
  sideC: number,
  options: {
    numeralMode: GeometryNumeralMode;
    unitLabel: string;
    scaleUnitPerPx: number;
    letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'];
    strokeColor?: string;
  }
): { scene?: GeometryScene; error?: string } {
  if (sideA <= 0 || sideB <= 0 || sideC <= 0) {
    return { error: 'يجب أن تكون جميع أطوال الأضلاع أكبر من الصفر.' };
  }
  if (sideA + sideB <= sideC || sideA + sideC <= sideB || sideB + sideC <= sideA) {
    return { error: 'متباينة المثلث غير محققة: مجموع أي ضلعين يجب أن يكون أكبر من الضلع الثالث.' };
  }

  const letters = VERTEX_LETTER_SETS[options.letterSet] || ARABIC_GEOMETRY_LETTERS;
  const scale = options.scaleUnitPerPx || 0.04;
  // Base BC = sideA, AC = sideB, AB = sideC
  const lenBC = sideA / scale;
  const lenAC = sideB / scale;
  const lenAB = sideC / scale;

  const cosB = (lenBC * lenBC + lenAB * lenAB - lenAC * lenAC) / (2 * lenBC * lenAB);
  const clampedCosB = Math.max(-0.999, Math.min(0.999, cosB));
  const sinB = Math.sqrt(Math.max(0, 1 - clampedCosB * clampedCosB));

  const bx = 100;
  const by = 240;
  const cx = bx + lenBC;
  const cy = by;
  const ax = bx + lenAB * clampedCosB;
  const ay = by - lenAB * sinB;

  const pA: GeometryPoint = { id: makeGeoId('pt'), label: letters[0], x: Math.round(ax), y: Math.round(ay), labelDx: 0, labelDy: -14 };
  const pB: GeometryPoint = { id: makeGeoId('pt'), label: letters[1], x: Math.round(bx), y: Math.round(by), labelDx: -14, labelDy: 14 };
  const pC: GeometryPoint = { id: makeGeoId('pt'), label: letters[2], x: Math.round(cx), y: Math.round(cy), labelDx: 14, labelDy: 14 };

  const unit = options.unitLabel || (options.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const color = options.strokeColor || '#0f172a';
  const isRightA = Math.abs(sideB * sideB + sideC * sideC - sideA * sideA) < 0.05;
  const isRightB = Math.abs(sideA * sideA + sideC * sideC - sideB * sideB) < 0.05;
  const isRightC = Math.abs(sideA * sideA + sideB * sideB - sideC * sideC) < 0.05;

  const angles: GeometryAngle[] = [];
  if (isRightA) angles.push({ id: makeGeoId('ang'), aId: pB.id, vertexId: pA.id, cId: pC.id, isRight: true });
  if (isRightB) angles.push({ id: makeGeoId('ang'), aId: pA.id, vertexId: pB.id, cId: pC.id, isRight: true });
  if (isRightC) angles.push({ id: makeGeoId('ang'), aId: pA.id, vertexId: pC.id, cId: pB.id, isRight: true });

  const scene = fitAndCenterScene({
    presetKey: 'custom_sss_triangle',
    width: 480,
    height: 300,
    numeralMode: options.numeralMode,
    scaleUnitPerPx: scale,
    unitLabel: unit,
    showGrid: false,
    points: [pA, pB, pC],
    segments: [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, label: `${sideC} ${unit}` },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, label: `${sideA} ${unit}` },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pC.id, color, label: `${sideB} ${unit}` },
    ],
    circles: [],
    angles,
    fills: [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }],
    labels: [],
  });

  return { scene };
}

/**
 * Parametric Triangle by Two Sides & Included Angle (SAS).
 */
export function constructTriangleSAS(
  side1: number,
  angleDeg: number,
  side2: number,
  options: {
    numeralMode: GeometryNumeralMode;
    unitLabel: string;
    scaleUnitPerPx: number;
    letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'];
    strokeColor?: string;
  }
): { scene?: GeometryScene; error?: string } {
  if (side1 <= 0 || side2 <= 0 || angleDeg <= 2 || angleDeg >= 178) {
    return { error: 'يرجى إدخال أطوال موجبة وزاوية محصورة بين ٢° و ١٧٨°.' };
  }
  const letters = VERTEX_LETTER_SETS[options.letterSet] || ARABIC_GEOMETRY_LETTERS;
  const scale = options.scaleUnitPerPx || 0.04;
  const px1 = side1 / scale;
  const px2 = side2 / scale;
  const rad = (angleDeg * Math.PI) / 180;

  const bx = 110;
  const by = 240;
  const cx = bx + px1;
  const cy = by;
  const ax = bx + px2 * Math.cos(rad);
  const ay = by - px2 * Math.sin(rad);

  const pA: GeometryPoint = { id: makeGeoId('pt'), label: letters[0], x: Math.round(ax), y: Math.round(ay), labelDx: 0, labelDy: -14 };
  const pB: GeometryPoint = { id: makeGeoId('pt'), label: letters[1], x: Math.round(bx), y: Math.round(by), labelDx: -14, labelDy: 14 };
  const pC: GeometryPoint = { id: makeGeoId('pt'), label: letters[2], x: Math.round(cx), y: Math.round(cy), labelDx: 14, labelDy: 14 };

  const unit = options.unitLabel || (options.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const color = options.strokeColor || '#0f172a';
  const isRight = Math.abs(angleDeg - 90) < 0.5;

  const scene = fitAndCenterScene({
    presetKey: 'custom_sas_triangle',
    width: 480,
    height: 300,
    numeralMode: options.numeralMode,
    scaleUnitPerPx: scale,
    unitLabel: unit,
    showGrid: false,
    points: [pA, pB, pC],
    segments: [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, label: `${side2} ${unit}` },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, label: `${side1} ${unit}` },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pC.id, color, label: '' },
    ],
    circles: [],
    angles: [
      {
        id: makeGeoId('ang'),
        aId: pA.id,
        vertexId: pB.id,
        cId: pC.id,
        isRight,
        label: isRight ? '' : `${Math.round(angleDeg)}°`,
        color: '#1d4ed8',
      },
    ],
    fills: [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }],
    labels: [],
  });
  return { scene };
}

/**
 * Parametric Exact Rectangle / Square.
 */
export function constructRectangleExact(
  widthUnits: number,
  heightUnits: number,
  options: {
    numeralMode: GeometryNumeralMode;
    unitLabel: string;
    scaleUnitPerPx: number;
    letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'];
    strokeColor?: string;
  }
): GeometryScene {
  const letters = VERTEX_LETTER_SETS[options.letterSet] || ARABIC_GEOMETRY_LETTERS;
  const scale = options.scaleUnitPerPx || 0.04;
  const wPx = Math.max(25, widthUnits / scale);
  const hPx = Math.max(25, heightUnits / scale);
  const isSquare = Math.abs(widthUnits - heightUnits) < 0.01;
  const unit = options.unitLabel || (options.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const color = options.strokeColor || '#0f172a';

  const pA: GeometryPoint = { id: makeGeoId('pt'), label: letters[0], x: 100, y: 70, labelDx: -14, labelDy: -10 };
  const pB: GeometryPoint = { id: makeGeoId('pt'), label: letters[1], x: Math.round(100 + wPx), y: 70, labelDx: 14, labelDy: -10 };
  const pC: GeometryPoint = { id: makeGeoId('pt'), label: letters[2], x: Math.round(100 + wPx), y: Math.round(70 + hPx), labelDx: 14, labelDy: 14 };
  const pD: GeometryPoint = { id: makeGeoId('pt'), label: letters[3], x: 100, y: Math.round(70 + hPx), labelDx: -14, labelDy: 14 };

  return fitAndCenterScene({
    presetKey: isSquare ? 'square_exact' : 'rectangle_exact',
    width: 480,
    height: 300,
    numeralMode: options.numeralMode,
    scaleUnitPerPx: scale,
    unitLabel: unit,
    showGrid: false,
    points: [pA, pB, pC, pD],
    segments: [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: isSquare ? 1 : 0, label: `${widthUnits} ${unit}` },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, ticks: isSquare ? 1 : 0, label: isSquare ? '' : `${heightUnits} ${unit}` },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, ticks: isSquare ? 1 : 0 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color, ticks: isSquare ? 1 : 0 },
    ],
    circles: [],
    angles: [{ id: makeGeoId('ang'), aId: pA.id, vertexId: pD.id, cId: pC.id, isRight: true }],
    fills: [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(29, 78, 216, 0.04)' }],
    labels: [],
  });
}

/**
 * Parametric Regular N-Gon (3..10 sides).
 */
export function constructRegularPolygon(
  sides: number,
  radiusUnits: number,
  options: {
    numeralMode: GeometryNumeralMode;
    unitLabel: string;
    scaleUnitPerPx: number;
    letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'];
    strokeColor?: string;
  }
): GeometryScene {
  const n = Math.max(3, Math.min(10, Math.round(sides)));
  const scale = options.scaleUnitPerPx || 0.04;
  const rPx = Math.max(30, radiusUnits / scale);
  const cx = 240;
  const cy = 150;
  const startAngle = -Math.PI / 2 - (n % 2 === 0 ? Math.PI / n : 0);
  const letters = VERTEX_LETTER_SETS[options.letterSet] || ARABIC_GEOMETRY_LETTERS;
  const unit = options.unitLabel || (options.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const color = options.strokeColor || '#0f172a';

  const pts: GeometryPoint[] = [];
  for (let i = 0; i < n; i++) {
    const a = startAngle + (i * Math.PI * 2) / n;
    pts.push({
      id: makeGeoId('pt'),
      label: letters[i] || `ن${i + 1}`,
      x: Math.round(cx + Math.cos(a) * rPx),
      y: Math.round(cy + Math.sin(a) * rPx),
      labelDx: Math.round(Math.cos(a) * 15),
      labelDy: Math.round(Math.sin(a) * 15),
    });
  }

  const sideLenUnits = Math.round(2 * radiusUnits * Math.sin(Math.PI / n) * 10) / 10;
  const segments: GeometrySegment[] = pts.map((p, idx) => ({
    id: makeGeoId('seg'),
    fromId: p.id,
    toId: pts[(idx + 1) % n].id,
    color,
    ticks: 1,
    label: idx === 0 ? `${sideLenUnits} ${unit}` : '',
  }));

  return fitAndCenterScene({
    presetKey: `regular_polygon_${n}`,
    width: 480,
    height: 300,
    numeralMode: options.numeralMode,
    scaleUnitPerPx: scale,
    unitLabel: unit,
    showGrid: false,
    points: pts,
    segments,
    circles: [],
    angles: [],
    fills: [{ id: makeGeoId('fill'), pointIds: pts.map((p) => p.id), fillColor: 'rgba(15, 23, 42, 0.04)' }],
    labels: [],
  });
}

/**
 * Parametric Circle by exact radius in chosen measurement units.
 */
export function constructCircleWithRadius(
  radiusUnits: number,
  options: {
    numeralMode: GeometryNumeralMode;
    unitLabel: string;
    scaleUnitPerPx: number;
    letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'];
    strokeColor?: string;
    showRadiusSegment?: boolean;
  }
): GeometryScene {
  const scale = options.scaleUnitPerPx || 0.04;
  const rUnits = Math.max(0.5, Number(radiusUnits) || 4);
  const rPx = Math.max(24, rUnits / scale);
  const cx = 240;
  const cy = 150;
  const letters = VERTEX_LETTER_SETS[options.letterSet] || ARABIC_GEOMETRY_LETTERS;
  const unit = options.unitLabel || (options.numeralMode === 'arabic_indic' ? 'سم' : 'cm');
  const color = options.strokeColor || '#0f172a';
  const centerLabel = options.letterSet === 'latin_upper' ? 'O' : 'م';

  const pCenter: GeometryPoint = {
    id: makeGeoId('pt'),
    label: centerLabel,
    x: cx,
    y: cy,
    labelDx: -12,
    labelDy: 14,
  };

  const points: GeometryPoint[] = [pCenter];
  const segments: GeometrySegment[] = [];

  if (options.showRadiusSegment !== false) {
    const pEdge: GeometryPoint = {
      id: makeGeoId('pt'),
      label: letters[0] === centerLabel ? letters[1] : letters[0],
      x: Math.round(cx + rPx),
      y: cy,
      labelDx: 14,
      labelDy: 0,
    };
    points.push(pEdge);
    segments.push({
      id: makeGeoId('seg'),
      fromId: pCenter.id,
      toId: pEdge.id,
      color,
      label: `${Math.round(rUnits * 10) / 10} ${unit}`,
      flipLabelSide: true,
    });
  }

  return fitAndCenterScene({
    presetKey: 'circle_exact',
    width: 480,
    height: 300,
    numeralMode: options.numeralMode,
    scaleUnitPerPx: scale,
    unitLabel: unit,
    showGrid: false,
    points,
    segments,
    circles: [
      {
        id: makeGeoId('cir'),
        centerId: pCenter.id,
        radius: Math.round(rPx),
        color,
        fillColor: 'rgba(15, 23, 42, 0.03)',
        label: options.showRadiusSegment === false ? `${options.numeralMode === 'arabic_indic' ? 'نق' : 'r'} = ${Math.round(rUnits * 10) / 10} ${unit}` : '',
      },
    ],
    angles: [],
    fills: [],
    labels: [],
  });
}

/**
 * Geometric Construction Helper: Adds exact midpoint on a segment.
 */
export function addMidpointOnSegment(
  scene: GeometryScene,
  segmentId: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const seg = scene.segments.find((s) => s.id === segmentId);
  if (!seg) return scene;
  const p1 = scene.points.find((p) => p.id === seg.fromId);
  const p2 = scene.points.find((p) => p.id === seg.toId);
  if (!p1 || !p2) return scene;

  const mx = Math.round((p1.x + p2.x) / 2);
  const my = Math.round((p1.y + p2.y) / 2);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = Math.round((-dy / len) * 14);
  const ny = Math.round((dx / len) * 14);

  const pt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: getNextVertexLabel(scene.points, letterSet),
    x: mx,
    y: my,
    labelDx: nx,
    labelDy: ny,
  };

  return {
    ...scene,
    points: [...scene.points, pt],
  };
}

/**
 * Geometric Construction Helper: Drops an exact perpendicular from a point onto the line
 * defined by a segment, placing foot H, dashed altitude segment, and automatic right-angle marker ∟.
 */
export function dropPerpendicularToSegment(
  scene: GeometryScene,
  pointId: string,
  segmentId: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const pt = scene.points.find((p) => p.id === pointId);
  const seg = scene.segments.find((s) => s.id === segmentId);
  if (!pt || !seg) return scene;
  const a = scene.points.find((p) => p.id === seg.fromId);
  const b = scene.points.find((p) => p.id === seg.toId);
  if (!a || !b) return scene;

  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq < 1e-4) return scene;

  const t = ((pt.x - a.x) * abx + (pt.y - a.y) * aby) / abLenSq;
  const hx = Math.round(a.x + t * abx);
  const hy = Math.round(a.y + t * aby);
  if (Math.hypot(hx - pt.x, hy - pt.y) < 3) return scene;

  const footPt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: getNextVertexLabel(scene.points, letterSet),
    x: hx,
    y: hy,
    labelDx: 0,
    labelDy: pt.y < hy ? 16 : -14,
  };

  const altSeg: GeometrySegment = {
    id: makeGeoId('seg'),
    fromId: pt.id,
    toId: footPt.id,
    style: 'dashed',
    color: '#1d4ed8',
  };

  const armRef = Math.hypot(hx - b.x, hy - b.y) > 8 ? b.id : a.id;
  const rightAngle: GeometryAngle = {
    id: makeGeoId('ang'),
    aId: pt.id,
    vertexId: footPt.id,
    cId: armRef,
    isRight: true,
    color: '#0f172a',
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: [...scene.points, footPt],
      segments: [...scene.segments, altSeg],
      angles: [...scene.angles, rightAngle],
    },
    22
  );
}

/**
 * Geometric Construction Helper: Constructs a segment passing through `pointId` parallel to `refSegmentId`.
 */
export function addParallelSegmentThroughPoint(
  scene: GeometryScene,
  pointId: string,
  refSegmentId: string,
  lengthUnits: number,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const pt = scene.points.find((p) => p.id === pointId);
  const refSeg = scene.segments.find((s) => s.id === refSegmentId);
  if (!pt || !refSeg) return scene;
  const a = scene.points.find((p) => p.id === refSeg.fromId);
  const b = scene.points.find((p) => p.id === refSeg.toId);
  if (!a || !b) return scene;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const scale = scene.scaleUnitPerPx || 0.04;
  const px = Math.max(20, (lengthUnits > 0 ? lengthUnits / scale : len));

  const newPt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: getNextVertexLabel(scene.points, letterSet),
    x: Math.round(pt.x + ux * px),
    y: Math.round(pt.y + uy * px),
    labelDx: 12,
    labelDy: -10,
  };
  const nextArrows = (refSeg.parallelArrows || 1) as 0 | 1 | 2;
  const newSeg: GeometrySegment = {
    id: makeGeoId('seg'),
    fromId: pt.id,
    toId: newPt.id,
    style: 'solid',
    color: '#1d4ed8',
    parallelArrows: nextArrows,
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: [...scene.points, newPt],
      segments: scene.segments
        .map((s) => (s.id === refSeg.id ? { ...s, parallelArrows: nextArrows } : s))
        .concat(newSeg),
    },
    22
  );
}

/**
 * Geometric Construction Helper: Adds an angle bisector ray from the angle vertex.
 */
export function addAngleBisector(
  scene: GeometryScene,
  angleId: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const ang = scene.angles.find((x) => x.id === angleId);
  if (!ang) return scene;
  const a = scene.points.find((p) => p.id === ang.aId);
  const v = scene.points.find((p) => p.id === ang.vertexId);
  const c = scene.points.find((p) => p.id === ang.cId);
  if (!a || !v || !c) return scene;

  const lenA = Math.hypot(a.x - v.x, a.y - v.y) || 1;
  const lenC = Math.hypot(c.x - v.x, c.y - v.y) || 1;
  const ux = (a.x - v.x) / lenA + (c.x - v.x) / lenC;
  const uy = (a.y - v.y) / lenA + (c.y - v.y) / lenC;
  const uLen = Math.hypot(ux, uy) || 1;
  const rayLen = Math.round((lenA + lenC) * 0.48);

  const endPt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: getNextVertexLabel(scene.points, letterSet),
    x: Math.round(v.x + (ux / uLen) * rayLen),
    y: Math.round(v.y + (uy / uLen) * rayLen),
    labelDx: 10,
    labelDy: -10,
  };

  const bisSeg: GeometrySegment = {
    id: makeGeoId('seg'),
    fromId: v.id,
    toId: endPt.id,
    style: 'dashed',
    color: '#1d4ed8',
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: [...scene.points, endPt],
      segments: [...scene.segments, bisSeg],
    },
    22
  );
}

export type QuickStampKind =
  | 'triangle'
  | 'right_triangle'
  | 'equilateral_triangle'
  | 'isosceles_triangle'
  | 'square'
  | 'rectangle'
  | 'rhombus'
  | 'parallelogram'
  | 'trapezoid'
  | 'kite'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'parallel_transversal'
  | 'angle_pair'
  | 'intersecting_lines'
  | 'circle'
  | 'concentric_circles'
  | 'tangent_circles'
  | 'circle_chord_center'
  | 'triangle_medians'
  | 'line_segment'
  | 'ray'
  | 'right_angle_axes'
  | 'coordinate_axes'
  | 'cyclic_quad'
  | 'tangent_chord_circle'
  | 'elevation_triangle'
  | 'sector_arc'
  | 'altitudes_triangle'
  | 'inscribed_central_angles'
  | 'parallel_chords_circle'
  | 'similar_triangles_nested'
  | 'number_line'
  | 'circle_inscribed_square';

export function stampQuickShape(
  scene: GeometryScene,
  kind: QuickStampKind,
  opts: {
    compose?: boolean;
    letterSet?: PlaneGeometryLibrarySettings['defaultVertexLabelSet'];
    strokeColor?: string;
    numeralMode: GeometryNumeralMode;
    unitLabel?: string;
    scaleUnitPerPx?: number;
  }
): GeometryScene {
  const letters = VERTEX_LETTER_SETS[opts.letterSet || 'arabic_classic'] || ARABIC_GEOMETRY_LETTERS;
  const color = opts.strokeColor || '#0f172a';
  const used = new Set(opts.compose ? scene.points.map((p) => p.label) : []);
  const nextLabel = (preferred?: string) => {
    if (preferred && !used.has(preferred)) {
      used.add(preferred);
      return preferred;
    }
    const found = letters.find((l) => !used.has(l)) || `ن${used.size + 1}`;
    used.add(found);
    return found;
  };
  const offX = opts.compose && scene.points.length > 0 ? ((scene.points.length * 18) % 60) - 20 : 0;
  const offY = opts.compose && scene.points.length > 0 ? ((scene.points.length * 12) % 40) - 15 : 0;

  let newPoints: GeometryPoint[] = [];
  let newSegments: GeometrySegment[] = [];
  let newCircles: GeometryCircle[] = [];
  let newAngles: GeometryAngle[] = [];
  let newFills: NonNullable<GeometryScene['fills']> = [];

  if (kind === 'triangle') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 70 + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 150 + offX, y: 225 + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 330 + offX, y: 225 + offY, labelDx: 14, labelDy: 14 };
    newPoints = [pA, pB, pC];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }];
  } else if (kind === 'equilateral_triangle') {
    const side = 160;
    const h = Math.round((side * Math.sqrt(3)) / 2);
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: Math.round(155 - h / 2) + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 - side / 2 + offX, y: Math.round(155 + h / 2) + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + side / 2 + offX, y: Math.round(155 + h / 2) + offY, labelDx: 14, labelDy: 14 };
    newPoints = [pA, pB, pC];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color, ticks: 1 },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }];
  } else if (kind === 'isosceles_triangle') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 65 + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 165 + offX, y: 230 + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 315 + offX, y: 230 + offY, labelDx: 14, labelDy: 14 };
    newPoints = [pA, pB, pC];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color, ticks: 1 },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }];
  } else if (kind === 'right_triangle') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 155 + offX, y: 80 + offY, labelDx: -12, labelDy: -12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 155 + offX, y: 225 + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 335 + offX, y: 225 + offY, labelDx: 14, labelDy: 14 };
    newPoints = [pA, pB, pC];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pC.id, color },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pA.id, vertexId: pB.id, cId: pC.id, isRight: true, color }];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }];
  } else if (kind === 'triangle_medians') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 65 + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 135 + offX, y: 230 + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 345 + offX, y: 230 + offY, labelDx: 14, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 230 + offY, labelDx: 0, labelDy: 15 };
    const pE: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 293 + offX, y: 148 + offY, labelDx: 14, labelDy: -4 };
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'G' : 'م'), x: 240 + offX, y: 175 + offY, labelDx: -14, labelDy: 4 };
    newPoints = [pA, pB, pC, pD, pE, pM];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pD.id, color: '#1d4ed8', style: 'dashed' },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pE.id, color: '#1d4ed8', style: 'dashed' },
    ];
  } else if (kind === 'square' || kind === 'rectangle') {
    const w = kind === 'square' ? 140 : 210;
    const h = kind === 'square' ? 140 : 120;
    const x0 = Math.round(240 - w / 2) + offX;
    const y0 = Math.round(150 - h / 2) + offY;
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: x0, y: y0, labelDx: -14, labelDy: -10 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: x0 + w, y: y0, labelDx: 14, labelDy: -10 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: x0 + w, y: y0 + h, labelDx: 14, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: x0, y: y0 + h, labelDx: -14, labelDy: 14 };
    newPoints = [pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: kind === 'square' ? 1 : 0 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, ticks: kind === 'square' ? 1 : 0 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, ticks: kind === 'square' ? 1 : 0 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color, ticks: kind === 'square' ? 1 : 0 },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pA.id, vertexId: pD.id, cId: pC.id, isRight: true, color }];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(15, 23, 42, 0.04)' }];
  } else if (kind === 'rhombus') {
    const cx = 240 + offX;
    const cy = 150 + offY;
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx, y: cy - 80, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx + 100, y: cy, labelDx: 16, labelDy: 0 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx, y: cy + 80, labelDx: 0, labelDy: 16 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx - 100, y: cy, labelDx: -16, labelDy: 0 };
    newPoints = [pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color, ticks: 1 },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(15, 23, 42, 0.04)' }];
  } else if (kind === 'kite') {
    const cx = 240 + offX;
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx, y: 58 + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx + 76, y: 125 + offY, labelDx: 14, labelDy: 0 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx, y: 242 + offY, labelDx: 0, labelDy: 15 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: cx - 76, y: 125 + offY, labelDx: -14, labelDy: 0 };
    newPoints = [pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pD.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, ticks: 2 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pC.id, color, ticks: 2 },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(15, 23, 42, 0.04)' }];
  } else if (kind === 'parallelogram') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 170 + offX, y: 95 + offY, labelDx: -12, labelDy: -12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 350 + offX, y: 95 + offY, labelDx: 14, labelDy: -12 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 310 + offX, y: 210 + offY, labelDx: 14, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 130 + offX, y: 210 + offY, labelDx: -14, labelDy: 14 };
    newPoints = [pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, parallelArrows: 2 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color, parallelArrows: 2 },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(15, 23, 42, 0.04)' }];
  } else if (kind === 'trapezoid') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 175 + offX, y: 95 + offY, labelDx: -12, labelDy: -12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 305 + offX, y: 95 + offY, labelDx: 12, labelDy: -12 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 355 + offX, y: 210 + offY, labelDx: 14, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 125 + offX, y: 210 + offY, labelDx: -14, labelDy: 14 };
    newPoints = [pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(15, 23, 42, 0.04)' }];
  } else if (kind === 'pentagon' || kind === 'hexagon' || kind === 'octagon') {
    const sides = kind === 'pentagon' ? 5 : kind === 'hexagon' ? 6 : 8;
    const cx = 240 + offX;
    const cy = 152 + offY;
    const rad = 82;
    const pts: GeometryPoint[] = [];
    for (let i = 0; i < sides; i++) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
      const vx = Math.round(cx + Math.cos(ang) * rad);
      const vy = Math.round(cy + Math.sin(ang) * rad);
      pts.push({
        id: makeGeoId('pt'),
        label: nextLabel(),
        x: vx,
        y: vy,
        labelDx: Math.round(Math.cos(ang) * 14),
        labelDy: Math.round(Math.sin(ang) * 14),
      });
    }
    newPoints = pts;
    newSegments = pts.map((p, i) => ({
      id: makeGeoId('seg'),
      fromId: p.id,
      toId: pts[(i + 1) % sides].id,
      color,
      ticks: 1 as const,
    }));
    newFills = [{ id: makeGeoId('fill'), pointIds: pts.map((p) => p.id), fillColor: 'rgba(15, 23, 42, 0.04)' }];
  } else if (kind === 'parallel_transversal') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 110 + offX, y: 100 + offY, labelDx: -12, labelDy: -12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 370 + offX, y: 100 + offY, labelDx: 12, labelDy: -12 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 110 + offX, y: 205 + offY, labelDx: -12, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 370 + offX, y: 205 + offY, labelDx: 12, labelDy: 14 };
    const pE: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 285 + offX, y: 55 + offY, labelDx: 12, labelDy: -10 };
    const pF: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 195 + offX, y: 250 + offY, labelDx: -12, labelDy: 14 };
    newPoints = [pA, pB, pC, pD, pE, pF];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, arrowStart: true, arrowEnd: true, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, arrowStart: true, arrowEnd: true, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pE.id, toId: pF.id, color: '#1d4ed8', arrowStart: true, arrowEnd: true },
    ];
  } else if (kind === 'angle_pair') {
    const pO: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 210 + offY, labelDx: 0, labelDy: 16 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 110 + offX, y: 210 + offY, labelDx: -12, labelDy: 12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 370 + offX, y: 210 + offY, labelDx: 12, labelDy: 12 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 315 + offX, y: 95 + offY, labelDx: 12, labelDy: -12 };
    newPoints = [pO, pA, pB, pC];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, arrowStart: true, arrowEnd: true },
      { id: makeGeoId('seg'), fromId: pO.id, toId: pC.id, color: '#1d4ed8', arrowEnd: true },
    ];
    newAngles = [
      { id: makeGeoId('ang'), aId: pB.id, vertexId: pO.id, cId: pC.id, showAutoMeasure: true, color: '#1d4ed8' },
      { id: makeGeoId('ang'), aId: pC.id, vertexId: pO.id, cId: pA.id, showAutoMeasure: true, color },
    ];
  } else if (kind === 'intersecting_lines') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'O' : 'م'), x: 240 + offX, y: 150 + offY, labelDx: 0, labelDy: -14 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 115 + offX, y: 95 + offY, labelDx: -12, labelDy: -10 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 365 + offX, y: 205 + offY, labelDx: 12, labelDy: 12 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 365 + offX, y: 95 + offY, labelDx: 12, labelDy: -10 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 115 + offX, y: 205 + offY, labelDx: -12, labelDy: 12 };
    newPoints = [pM, pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, arrowStart: true, arrowEnd: true },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color: '#1d4ed8', arrowStart: true, arrowEnd: true },
    ];
    newAngles = [
      { id: makeGeoId('ang'), aId: pC.id, vertexId: pM.id, cId: pB.id, showAutoMeasure: true, color: '#1d4ed8' },
      { id: makeGeoId('ang'), aId: pA.id, vertexId: pM.id, cId: pD.id, showAutoMeasure: true, color: '#1d4ed8' },
    ];
  } else if (kind === 'circle') {
    const centerLbl = opts.letterSet === 'latin_upper' ? 'M' : 'م';
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(centerLbl), x: 240 + offX, y: 150 + offY, labelDx: -12, labelDy: 14 };
    newPoints = [pM];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 75, color, fillColor: 'rgba(15, 23, 42, 0.03)' }];
  } else if (kind === 'concentric_circles') {
    const centerLbl = opts.letterSet === 'latin_upper' ? 'M' : 'م';
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(centerLbl), x: 240 + offX, y: 150 + offY, labelDx: -10, labelDy: 14 };
    newPoints = [pM];
    newCircles = [
      { id: makeGeoId('cir'), centerId: pM.id, radius: 92, color, fillColor: 'rgba(29, 78, 216, 0.04)' },
      { id: makeGeoId('cir'), centerId: pM.id, radius: 52, color: '#1d4ed8', fillColor: '#ffffff' },
    ];
  } else if (kind === 'tangent_circles') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 175 + offX, y: 150 + offY, labelDx: -12, labelDy: 14 };
    const pN: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'N' : 'ن'), x: 300 + offX, y: 150 + offY, labelDx: 12, labelDy: 14 };
    const pT: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 245 + offX, y: 150 + offY, labelDx: 0, labelDy: -14 };
    newPoints = [pM, pN, pT];
    newCircles = [
      { id: makeGeoId('cir'), centerId: pM.id, radius: 70, color },
      { id: makeGeoId('cir'), centerId: pN.id, radius: 55, color: '#1d4ed8' },
    ];
    newSegments = [{ id: makeGeoId('seg'), fromId: pM.id, toId: pN.id, color: '#475569', style: 'dashed' }];
  } else if (kind === 'circle_chord_center') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 240 + offX, y: 150 + offY, labelDx: 0, labelDy: -14 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 168 + offX, y: 194 + offY, labelDx: -14, labelDy: 10 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 312 + offX, y: 194 + offY, labelDx: 14, labelDy: 10 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 194 + offY, labelDx: 0, labelDy: 14 };
    newPoints = [pM, pA, pB, pD];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 84, color }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pM.id, toId: pD.id, color: '#1d4ed8' },
      { id: makeGeoId('seg'), fromId: pM.id, toId: pA.id, color: '#475569', style: 'dashed' },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pM.id, vertexId: pD.id, cId: pB.id, isRight: true, color: '#1d4ed8' }];
  } else if (kind === 'line_segment') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 130 + offX, y: 150 + offY, labelDx: -12, labelDy: 14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 350 + offX, y: 150 + offY, labelDx: 12, labelDy: 14 };
    newPoints = [pA, pB];
    newSegments = [{ id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, showAutoLength: true }];
  } else if (kind === 'ray') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 140 + offX, y: 200 + offY, labelDx: -12, labelDy: 14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 340 + offX, y: 110 + offY, labelDx: 12, labelDy: -12 };
    newPoints = [pA, pB];
    newSegments = [{ id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, arrowEnd: true }];
  } else if (kind === 'right_angle_axes') {
    const pO: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'O' : 'و'), x: 140 + offX, y: 225 + offY, labelDx: -14, labelDy: 14 };
    const pX: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'X' : 'س'), x: 375 + offX, y: 225 + offY, labelDx: 12, labelDy: 14 };
    const pY: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'Y' : 'ص'), x: 140 + offX, y: 65 + offY, labelDx: -14, labelDy: -6 };
    newPoints = [pO, pX, pY];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pO.id, toId: pX.id, color, arrowEnd: true },
      { id: makeGeoId('seg'), fromId: pO.id, toId: pY.id, color, arrowEnd: true },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pY.id, vertexId: pO.id, cId: pX.id, isRight: true, color: '#1d4ed8' }];
  } else if (kind === 'coordinate_axes') {
    const isLat = opts.letterSet === 'latin_upper';
    const pO: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(isLat ? 'O' : 'و'), x: 240 + offX, y: 150 + offY, labelDx: -12, labelDy: 14 };
    const pXp: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(isLat ? 'X' : 'س'), x: 420 + offX, y: 150 + offY, labelDx: 10, labelDy: 14 };
    const pXn: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(isLat ? "X'" : 'سَ'), x: 60 + offX, y: 150 + offY, labelDx: -12, labelDy: 14 };
    const pYp: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(isLat ? 'Y' : 'ص'), x: 240 + offX, y: 30 + offY, labelDx: 14, labelDy: 4 };
    const pYn: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(isLat ? "Y'" : 'صَ'), x: 240 + offX, y: 270 + offY, labelDx: 14, labelDy: -4 };
    newPoints = [pO, pXp, pXn, pYp, pYn];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pXn.id, toId: pXp.id, color: '#475569', arrowStart: true, arrowEnd: true },
      { id: makeGeoId('seg'), fromId: pYn.id, toId: pYp.id, color: '#475569', arrowStart: true, arrowEnd: true },
    ];
  } else if (kind === 'cyclic_quad') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 240 + offX, y: 150 + offY, labelDx: 0, labelDy: 14 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 185 + offX, y: 83 + offY, labelDx: -12, labelDy: -10 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 312 + offX, y: 98 + offY, labelDx: 12, labelDy: -10 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 302 + offX, y: 215 + offY, labelDx: 12, labelDy: 12 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 162 + offX, y: 190 + offY, labelDx: -14, labelDy: 10 };
    newPoints = [pM, pA, pB, pC, pD];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 87, color: '#64748b' }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(29, 78, 216, 0.05)' }];
  } else if (kind === 'tangent_chord_circle') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 240 + offX, y: 132 + offY, labelDx: -12, labelDy: 4 };
    const pT: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 214 + offY, labelDx: 0, labelDy: 15 };
    const pL: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 115 + offX, y: 214 + offY, labelDx: -12, labelDy: 14 };
    const pR: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 365 + offX, y: 214 + offY, labelDx: 12, labelDy: 14 };
    const pK: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 304 + offX, y: 80 + offY, labelDx: 12, labelDy: -10 };
    newPoints = [pM, pT, pL, pR, pK];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 82, color }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pL.id, toId: pR.id, color: '#1d4ed8', arrowStart: true, arrowEnd: true },
      { id: makeGeoId('seg'), fromId: pM.id, toId: pT.id, color: '#64748b', style: 'dashed' },
      { id: makeGeoId('seg'), fromId: pT.id, toId: pK.id, color },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pM.id, vertexId: pT.id, cId: pR.id, isRight: true, color: '#1d4ed8' }];
  } else if (kind === 'elevation_triangle') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 335 + offX, y: 78 + offY, labelDx: 12, labelDy: -10 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 335 + offX, y: 225 + offY, labelDx: 14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 135 + offX, y: 225 + offY, labelDx: -14, labelDy: 14 };
    newPoints = [pA, pB, pC];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, label: 'ع' },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color: '#1d4ed8', style: 'dashed' },
    ];
    newAngles = [
      { id: makeGeoId('ang'), aId: pA.id, vertexId: pB.id, cId: pC.id, isRight: true, color },
      { id: makeGeoId('ang'), aId: pA.id, vertexId: pC.id, cId: pB.id, showAutoMeasure: true, color: '#1d4ed8' },
    ];
  } else if (kind === 'sector_arc') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 185 + offX, y: 205 + offY, labelDx: -14, labelDy: 12 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 325 + offX, y: 205 + offY, labelDx: 12, labelDy: 12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 255 + offX, y: 84 + offY, labelDx: 10, labelDy: -12 };
    newPoints = [pM, pA, pB];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 140, color: '#94a3b8', style: 'dashed' }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pM.id, toId: pA.id, color, showAutoLength: true },
      { id: makeGeoId('seg'), fromId: pM.id, toId: pB.id, color },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pB.id, vertexId: pM.id, cId: pA.id, showAutoMeasure: true, color: '#1d4ed8' }];
  } else if (kind === 'altitudes_triangle') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 265 + offX, y: 68 + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 130 + offX, y: 226 + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 355 + offX, y: 226 + offY, labelDx: 14, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 265 + offX, y: 226 + offY, labelDx: 0, labelDy: 15 };
    newPoints = [pA, pB, pC, pD];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pD.id, color: '#1d4ed8', style: 'dashed', label: 'ع' },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pA.id, vertexId: pD.id, cId: pC.id, isRight: true, color: '#1d4ed8' }];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id], fillColor: 'rgba(29, 78, 216, 0.04)' }];
  } else if (kind === 'inscribed_central_angles') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 240 + offX, y: 150 + offY, labelDx: -14, labelDy: 6 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 174 + offX, y: 208 + offY, labelDx: -14, labelDy: 12 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 306 + offX, y: 208 + offY, labelDx: 14, labelDy: 12 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 62 + offY, labelDx: 0, labelDy: -14 };
    newPoints = [pM, pA, pB, pC];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 88, color }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pM.id, toId: pA.id, color: '#1d4ed8' },
      { id: makeGeoId('seg'), fromId: pM.id, toId: pB.id, color: '#1d4ed8' },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pB.id, color },
    ];
    newAngles = [
      { id: makeGeoId('ang'), aId: pA.id, vertexId: pM.id, cId: pB.id, showAutoMeasure: true, color: '#1d4ed8' },
      { id: makeGeoId('ang'), aId: pA.id, vertexId: pC.id, cId: pB.id, showAutoMeasure: true, color },
    ];
  } else if (kind === 'parallel_chords_circle') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 240 + offX, y: 150 + offY, labelDx: 0, labelDy: -10 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 168 + offX, y: 98 + offY, labelDx: -14, labelDy: -8 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 312 + offX, y: 98 + offY, labelDx: 14, labelDy: -8 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 162 + offX, y: 196 + offY, labelDx: -14, labelDy: 10 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 318 + offX, y: 196 + offY, labelDx: 14, labelDy: 10 };
    newPoints = [pM, pA, pB, pC, pD];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: 89, color }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pD.id, color: '#1d4ed8', style: 'dashed' },
    ];
  } else if (kind === 'similar_triangles_nested') {
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + offX, y: 60 + offY, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 130 + offX, y: 235 + offY, labelDx: -14, labelDy: 14 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 350 + offX, y: 235 + offY, labelDx: 14, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 185 + offX, y: 147 + offY, labelDx: -14, labelDy: -4 };
    const pE: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 295 + offX, y: 147 + offY, labelDx: 14, labelDy: -4 };
    newPoints = [pA, pB, pC, pD, pE];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, parallelArrows: 1 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pA.id, color },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pE.id, color: '#1d4ed8', parallelArrows: 1 },
    ];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pD.id, pE.id], fillColor: 'rgba(29, 78, 216, 0.08)' }];
  } else if (kind === 'number_line') {
    const y0 = 150 + offY;
    const pL: GeometryPoint = { id: makeGeoId('pt'), label: '', hidden: true, x: 55 + offX, y: y0 };
    const pR: GeometryPoint = { id: makeGeoId('pt'), label: '', hidden: true, x: 425 + offX, y: y0 };
    const p0: GeometryPoint = { id: makeGeoId('pt'), label: opts.numeralMode === 'arabic_indic' ? '٠' : '0', x: 240 + offX, y: y0, labelDx: 0, labelDy: 18 };
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 150 + offX, y: y0, labelDx: 0, labelDy: -14 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 330 + offX, y: y0, labelDx: 0, labelDy: -14 };
    newPoints = [pL, pR, p0, pA, pB];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pL.id, toId: pR.id, color, arrowStart: true, arrowEnd: true },
    ];
  } else if (kind === 'circle_inscribed_square') {
    const pM: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(opts.letterSet === 'latin_upper' ? 'M' : 'م'), x: 240 + offX, y: 150 + offY, labelDx: 0, labelDy: 14 };
    const d = 62;
    const pA: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 - d + offX, y: 150 - d + offY, labelDx: -12, labelDy: -10 };
    const pB: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + d + offX, y: 150 - d + offY, labelDx: 12, labelDy: -10 };
    const pC: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 + d + offX, y: 150 + d + offY, labelDx: 12, labelDy: 14 };
    const pD: GeometryPoint = { id: makeGeoId('pt'), label: nextLabel(), x: 240 - d + offX, y: 150 + d + offY, labelDx: -12, labelDy: 14 };
    newPoints = [pM, pA, pB, pC, pD];
    newCircles = [{ id: makeGeoId('cir'), centerId: pM.id, radius: Math.round(d * Math.SQRT2), color: '#64748b' }];
    newSegments = [
      { id: makeGeoId('seg'), fromId: pA.id, toId: pB.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pB.id, toId: pC.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pC.id, toId: pD.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pD.id, toId: pA.id, color, ticks: 1 },
      { id: makeGeoId('seg'), fromId: pA.id, toId: pC.id, color: '#1d4ed8', style: 'dashed' },
    ];
    newAngles = [{ id: makeGeoId('ang'), aId: pA.id, vertexId: pD.id, cId: pC.id, isRight: true, color }];
    newFills = [{ id: makeGeoId('fill'), pointIds: [pA.id, pB.id, pC.id, pD.id], fillColor: 'rgba(29, 78, 216, 0.04)' }];
  }

  const base: GeometryScene = opts.compose
    ? {
        ...scene,
        unitLabel: opts.unitLabel || scene.unitLabel,
        scaleUnitPerPx: opts.scaleUnitPerPx || scene.scaleUnitPerPx,
        points: [...scene.points, ...newPoints],
        segments: [...scene.segments, ...newSegments],
        circles: [...scene.circles, ...newCircles],
        angles: [...scene.angles, ...newAngles],
        fills: [...(scene.fills || []), ...newFills],
      }
    : {
        ...scene,
        presetKey: `stamp_${kind}`,
        numeralMode: opts.numeralMode,
        unitLabel: opts.unitLabel || scene.unitLabel,
        scaleUnitPerPx: opts.scaleUnitPerPx || scene.scaleUnitPerPx,
        points: newPoints,
        segments: newSegments,
        circles: newCircles,
        angles: newAngles,
        fills: newFills,
        labels: [],
      };

  return fitAndCenterScene(base, 26);
}

/**
 * Mirrors all geometry vertices and free labels horizontally around scene center.
 */
export function flipSceneHorizontal(scene: GeometryScene): GeometryScene {
  if (scene.points.length === 0 && scene.labels.length === 0) return scene;
  const cx = scene.width / 2;
  return fitAndCenterScene(
    {
      ...scene,
      points: scene.points.map((p) => ({
        ...p,
        x: Math.round(2 * cx - p.x),
        labelDx: p.labelDx !== undefined ? -p.labelDx : p.labelDx,
      })),
      labels: scene.labels.map((l) => ({
        ...l,
        x: Math.round(2 * cx - l.x),
      })),
    },
    24
  );
}

/**
 * Mirrors all geometry vertices and free labels vertically around scene center.
 */
export function flipSceneVertical(scene: GeometryScene): GeometryScene {
  if (scene.points.length === 0 && scene.labels.length === 0) return scene;
  const cy = scene.height / 2;
  return fitAndCenterScene(
    {
      ...scene,
      points: scene.points.map((p) => ({
        ...p,
        y: Math.round(2 * cy - p.y),
        labelDy: p.labelDy !== undefined ? -p.labelDy : p.labelDy,
      })),
      labels: scene.labels.map((l) => ({
        ...l,
        y: Math.round(2 * cy - l.y),
      })),
    },
    24
  );
}

/**
 * Rotates the entire diagram 90° clockwise around its centroid and fits cleanly inside the canvas.
 */
export function rotateScene90Deg(scene: GeometryScene): GeometryScene {
  if (scene.points.length === 0) return scene;
  const c = getSceneCentroid(scene);
  return fitAndCenterScene(
    {
      ...scene,
      points: scene.points.map((p) => {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const ldx = p.labelDx ?? 0;
        const ldy = p.labelDy ?? -12;
        return {
          ...p,
          x: Math.round(c.x - dy),
          y: Math.round(c.y + dx),
          labelDx: Math.round(-ldy),
          labelDy: Math.round(ldx),
        };
      }),
      labels: scene.labels.map((l) => {
        const dx = l.x - c.x;
        const dy = l.y - c.y;
        return {
          ...l,
          x: Math.round(c.x - dy),
          y: Math.round(c.y + dx),
        };
      }),
    },
    24
  );
}

/**
 * Adds a quick geometric construction (diameter, chord, radius, or perpendicular tangent)
 * attached directly to an existing circle on the canvas.
 */
export function addCircleConstruction(
  scene: GeometryScene,
  circleId: string,
  kind: 'diameter' | 'chord' | 'radius' | 'tangent',
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const circle = scene.circles.find((c) => c.id === circleId);
  const center = circle ? scene.points.find((p) => p.id === circle.centerId) : null;
  if (!circle || !center) return scene;

  const r = circle.radius;
  const color = circle.color || '#0f172a';
  const tempPoints = [...scene.points];
  const allocPoint = (x: number, y: number, labelDx: number, labelDy: number): GeometryPoint => {
    const label = getNextVertexLabel(tempPoints, letterSet);
    const pt: GeometryPoint = {
      id: makeGeoId('pt'),
      label,
      x: Math.round(x),
      y: Math.round(y),
      labelDx,
      labelDy,
    };
    tempPoints.push(pt);
    return pt;
  };

  if (kind === 'diameter') {
    const p1 = allocPoint(center.x - r, center.y, -14, 0);
    const p2 = allocPoint(center.x + r, center.y, 14, 0);
    const seg: GeometrySegment = { id: makeGeoId('seg'), fromId: p1.id, toId: p2.id, color };
    return fitAndCenterScene({
      ...scene,
      points: tempPoints,
      segments: [...scene.segments, seg],
    }, 22);
  }

  if (kind === 'chord') {
    const a1 = (145 * Math.PI) / 180;
    const a2 = (35 * Math.PI) / 180;
    const p1 = allocPoint(center.x + r * Math.cos(a1), center.y - r * Math.sin(a1), -14, -8);
    const p2 = allocPoint(center.x + r * Math.cos(a2), center.y - r * Math.sin(a2), 14, -8);
    const seg: GeometrySegment = { id: makeGeoId('seg'), fromId: p1.id, toId: p2.id, color };
    return fitAndCenterScene({
      ...scene,
      points: tempPoints,
      segments: [...scene.segments, seg],
    }, 22);
  }

  if (kind === 'radius') {
    const rad = (35 * Math.PI) / 180;
    const p1 = allocPoint(center.x + r * Math.cos(rad), center.y - r * Math.sin(rad), 14, -10);
    const seg: GeometrySegment = {
      id: makeGeoId('seg'),
      fromId: center.id,
      toId: p1.id,
      color,
      label: scene.numeralMode === 'arabic_indic' ? 'نق' : 'r',
    };
    return fitAndCenterScene({
      ...scene,
      points: tempPoints,
      segments: [...scene.segments, seg],
    }, 22);
  }

  // tangent at bottom point of circle + perpendicular radius + right angle mark
  const pTouch = allocPoint(center.x, center.y + r, 0, 16);
  const span = Math.max(70, Math.round(r * 1.2));
  const pLeft = allocPoint(center.x - span, center.y + r, -14, 14);
  const pRight = allocPoint(center.x + span, center.y + r, 14, 14);
  const segRad: GeometrySegment = { id: makeGeoId('seg'), fromId: center.id, toId: pTouch.id, style: 'dashed', color };
  const segTan: GeometrySegment = { id: makeGeoId('seg'), fromId: pLeft.id, toId: pRight.id, arrowStart: true, arrowEnd: true, color };
  const angRight: GeometryAngle = { id: makeGeoId('ang'), aId: center.id, vertexId: pTouch.id, cId: pRight.id, isRight: true, color };

  return fitAndCenterScene({
    ...scene,
    points: tempPoints,
    segments: [...scene.segments, segRad, segTan],
    angles: [...scene.angles, angRight],
  }, 22);
}

/**
 * Exact 2D line/segment intersection point helper.
 */
export function computeSegmentSegmentIntersection(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  p4: { x: number; y: number },
  finiteSegments = true
): { x: number; y: number } | null {
  const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  if (Math.abs(denom) < 1e-6) return null;
  const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / denom;
  const u = -((p1.x - p2.x) * (p1.y - p3.y) - (p1.y - p2.y) * (p1.x - p3.x)) / denom;
  if (finiteSegments && (t < -0.005 || t > 1.005 || u < -0.005 || u > 1.005)) {
    return null;
  }
  return {
    x: Math.round(p1.x + t * (p2.x - p1.x)),
    y: Math.round(p1.y + t * (p2.y - p1.y)),
  };
}

/**
 * Finds all segment-segment and circle-segment intersections in a scene (for magnetic snapping).
 */
export function findSceneIntersections(
  scene: GeometryScene
): Array<{ x: number; y: number; kind: 'seg_seg' | 'cir_seg' }> {
  const pMap = new Map(scene.points.map((p) => [p.id, p]));
  const hits: Array<{ x: number; y: number; kind: 'seg_seg' | 'cir_seg' }> = [];
  const segs = scene.segments.filter((s) => !s.id.startsWith('fn_'));

  for (let i = 0; i < segs.length; i++) {
    const s1 = segs[i];
    const a1 = pMap.get(s1.fromId);
    const a2 = pMap.get(s1.toId);
    if (!a1 || !a2) continue;

    for (let j = i + 1; j < segs.length; j++) {
      const s2 = segs[j];
      if (
        s1.fromId === s2.fromId ||
        s1.fromId === s2.toId ||
        s1.toId === s2.fromId ||
        s1.toId === s2.toId
      ) {
        continue;
      }
      const b1 = pMap.get(s2.fromId);
      const b2 = pMap.get(s2.toId);
      if (!b1 || !b2) continue;
      const pt = computeSegmentSegmentIntersection(a1, a2, b1, b2, true);
      if (pt) hits.push({ ...pt, kind: 'seg_seg' });
    }

    for (const c of scene.circles) {
      const cen = pMap.get(c.centerId);
      if (!cen) continue;
      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const A = dx * dx + dy * dy;
      if (A < 1e-4) continue;
      const B = 2 * (dx * (a1.x - cen.x) + dy * (a1.y - cen.y));
      const C = (a1.x - cen.x) ** 2 + (a1.y - cen.y) ** 2 - c.radius ** 2;
      const disc = B * B - 4 * A * C;
      if (disc < 0) continue;
      const sq = Math.sqrt(disc);
      for (const t of [(-B - sq) / (2 * A), (-B + sq) / (2 * A)]) {
        if (t >= -0.01 && t <= 1.01) {
          hits.push({ x: Math.round(a1.x + t * dx), y: Math.round(a1.y + t * dy), kind: 'cir_seg' });
        }
      }
    }
  }
  return hits;
}

/**
 * Adds a labeled intersection point at the crossing of two existing segments (extending lines if needed).
 */
export function addIntersectionOfSegments(
  scene: GeometryScene,
  seg1Id: string,
  seg2Id: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  if (!seg1Id || !seg2Id || seg1Id === seg2Id) return scene;
  const s1 = scene.segments.find((s) => s.id === seg1Id);
  const s2 = scene.segments.find((s) => s.id === seg2Id);
  if (!s1 || !s2) return scene;
  const p1 = scene.points.find((p) => p.id === s1.fromId);
  const p2 = scene.points.find((p) => p.id === s1.toId);
  const p3 = scene.points.find((p) => p.id === s2.fromId);
  const p4 = scene.points.find((p) => p.id === s2.toId);
  if (!p1 || !p2 || !p3 || !p4) return scene;

  const hit = computeSegmentSegmentIntersection(p1, p2, p3, p4, false);
  if (!hit) return scene;
  const pt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: getNextVertexLabel(scene.points, letterSet),
    x: hit.x,
    y: hit.y,
    labelDx: 0,
    labelDy: -14,
  };
  return fitAndCenterScene({ ...scene, points: [...scene.points, pt] }, 22);
}

/**
 * Adds a labeled intersection point(s) between a circle and a segment.
 */
export function addCircleSegmentIntersections(
  scene: GeometryScene,
  circleId: string,
  segId: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const cir = scene.circles.find((c) => c.id === circleId);
  const seg = scene.segments.find((s) => s.id === segId);
  if (!cir || !seg) return scene;
  const cen = scene.points.find((p) => p.id === cir.centerId);
  const a = scene.points.find((p) => p.id === seg.fromId);
  const b = scene.points.find((p) => p.id === seg.toId);
  if (!cen || !a || !b) return scene;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const A = dx * dx + dy * dy;
  if (A < 1e-4) return scene;
  const B = 2 * (dx * (a.x - cen.x) + dy * (a.y - cen.y));
  const C = (a.x - cen.x) ** 2 + (a.y - cen.y) ** 2 - cir.radius ** 2;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return scene;
  const sq = Math.sqrt(disc);
  const ts = disc < 1e-3 ? [-B / (2 * A)] : [(-B - sq) / (2 * A), (-B + sq) / (2 * A)];

  const tempPts = [...scene.points];
  ts.forEach((t) => {
    const px = Math.round(a.x + t * dx);
    const py = Math.round(a.y + t * dy);
    if (tempPts.some((p) => !p.hidden && Math.hypot(p.x - px, p.y - py) < 5)) return;
    tempPts.push({
      id: makeGeoId('pt'),
      label: getNextVertexLabel(tempPts, letterSet),
      x: px,
      y: py,
      labelDx: 10,
      labelDy: -12,
    });
  });

  return fitAndCenterScene({ ...scene, points: tempPts }, 22);
}

/**
 * Constructs the perpendicular bisector (محور التماثل) of a segment with midpoint, dashed axis, and ∟ marker.
 */
export function addPerpendicularBisector(
  scene: GeometryScene,
  segmentId: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const seg = scene.segments.find((s) => s.id === segmentId);
  if (!seg) return scene;
  const p1 = scene.points.find((p) => p.id === seg.fromId);
  const p2 = scene.points.find((p) => p.id === seg.toId);
  if (!p1 || !p2) return scene;

  const mx = Math.round((p1.x + p2.x) / 2);
  const my = Math.round((p1.y + p2.y) / 2);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const halfAxis = Math.max(55, Math.round(len * 0.45));

  const tempPts = [...scene.points];
  const alloc = (x: number, y: number, ldx: number, ldy: number, hidden = false): GeometryPoint => {
    const pt: GeometryPoint = {
      id: makeGeoId('pt'),
      label: hidden ? '' : getNextVertexLabel(tempPts, letterSet),
      x: Math.round(x),
      y: Math.round(y),
      labelDx: ldx,
      labelDy: ldy,
      hidden,
    };
    tempPts.push(pt);
    return pt;
  };

  const pMid = alloc(mx, my, 12, 14, false);
  const pTop = alloc(mx + nx * halfAxis, my + ny * halfAxis, 0, -12, true);
  const pBot = alloc(mx - nx * halfAxis, my - ny * halfAxis, 0, 14, true);

  const axisSeg: GeometrySegment = {
    id: makeGeoId('seg'),
    fromId: pTop.id,
    toId: pBot.id,
    style: 'dashed',
    color: '#1d4ed8',
    arrowStart: true,
    arrowEnd: true,
  };
  const rightAng: GeometryAngle = {
    id: makeGeoId('ang'),
    aId: pTop.id,
    vertexId: pMid.id,
    cId: p2.id,
    isRight: true,
    color: '#0f172a',
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: tempPts,
      segments: [...scene.segments, axisSeg],
      angles: [...scene.angles, rightAng],
    },
    22
  );
}

/**
 * Constructs the exact Circumcircle (الدائرة الخارجة المارة برؤوس المثلث) for 3 non-collinear points.
 */
export function addTriangleCircumcircle(
  scene: GeometryScene,
  p1Id: string,
  p2Id: string,
  p3Id: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const p1 = scene.points.find((p) => p.id === p1Id);
  const p2 = scene.points.find((p) => p.id === p2Id);
  const p3 = scene.points.find((p) => p.id === p3Id);
  if (!p1 || !p2 || !p3) return scene;

  const d = 2 * (p1.x * (p2.y - p3.y) + p2.x * (p3.y - p1.y) + p3.x * (p1.y - p2.y));
  if (Math.abs(d) < 1e-3) return scene;

  const s1 = p1.x * p1.x + p1.y * p1.y;
  const s2 = p2.x * p2.x + p2.y * p2.y;
  const s3 = p3.x * p3.x + p3.y * p3.y;
  const ux = (s1 * (p2.y - p3.y) + s2 * (p3.y - p1.y) + s3 * (p1.y - p2.y)) / d;
  const uy = (s1 * (p3.x - p2.x) + s2 * (p1.x - p3.x) + s3 * (p2.x - p1.x)) / d;
  const radius = Math.max(12, Math.round(Math.hypot(p1.x - ux, p1.y - uy)));

  const centerLbl = scene.points.some((p) => p.label === 'م')
    ? getNextVertexLabel(scene.points, letterSet)
    : letterSet === 'latin_upper'
    ? 'O'
    : 'م';
  const centerPt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: centerLbl,
    x: Math.round(ux),
    y: Math.round(uy),
    labelDx: 10,
    labelDy: 14,
  };
  const cir: GeometryCircle = {
    id: makeGeoId('cir'),
    centerId: centerPt.id,
    radius,
    style: 'dashed',
    color: '#1d4ed8',
    fillColor: 'none',
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: [...scene.points, centerPt],
      circles: [...scene.circles, cir],
    },
    22
  );
}

/**
 * Constructs the exact Incircle (الدائرة الداخلة المماسة لأضلاع المثلث) for 3 non-collinear points.
 */
export function addTriangleIncircle(
  scene: GeometryScene,
  p1Id: string,
  p2Id: string,
  p3Id: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const p1 = scene.points.find((p) => p.id === p1Id);
  const p2 = scene.points.find((p) => p.id === p2Id);
  const p3 = scene.points.find((p) => p.id === p3Id);
  if (!p1 || !p2 || !p3) return scene;

  const a = Math.hypot(p2.x - p3.x, p2.y - p3.y);
  const b = Math.hypot(p1.x - p3.x, p1.y - p3.y);
  const c = Math.hypot(p1.x - p2.x, p1.y - p2.y);
  const perim = a + b + c;
  if (perim < 1e-3) return scene;

  const ix = (a * p1.x + b * p2.x + c * p3.x) / perim;
  const iy = (a * p1.y + b * p2.y + c * p3.y) / perim;
  const twiceArea = Math.abs(p1.x * (p2.y - p3.y) + p2.x * (p3.y - p1.y) + p3.x * (p1.y - p2.y));
  const r = Math.max(8, Math.round(twiceArea / perim));

  const centerLbl = scene.points.some((p) => p.label === 'م')
    ? getNextVertexLabel(scene.points, letterSet)
    : letterSet === 'latin_upper'
    ? 'I'
    : 'م';
  const centerPt: GeometryPoint = {
    id: makeGeoId('pt'),
    label: centerLbl,
    x: Math.round(ix),
    y: Math.round(iy),
    labelDx: 10,
    labelDy: 14,
  };
  const cir: GeometryCircle = {
    id: makeGeoId('cir'),
    centerId: centerPt.id,
    radius: r,
    style: 'dashed',
    color: '#059669',
    fillColor: 'none',
  };

  return fitAndCenterScene(
    {
      ...scene,
      points: [...scene.points, centerPt],
      circles: [...scene.circles, cir],
    },
    22
  );
}

/**
 * Constructs the 3 medians and Centroid G (نقطة تلاقي متوسطات المثلث بنسبة ١:٢) of triangle P1-P2-P3.
 */
export function addTriangleCentroidMedians(
  scene: GeometryScene,
  p1Id: string,
  p2Id: string,
  p3Id: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const p1 = scene.points.find((p) => p.id === p1Id);
  const p2 = scene.points.find((p) => p.id === p2Id);
  const p3 = scene.points.find((p) => p.id === p3Id);
  if (!p1 || !p2 || !p3) return scene;

  const tempPts = [...scene.points];
  const alloc = (x: number, y: number, ldx: number, ldy: number, preferred?: string): GeometryPoint => {
    const used = new Set(tempPts.map((p) => p.label));
    const lbl = preferred && !used.has(preferred) ? preferred : getNextVertexLabel(tempPts, letterSet);
    const pt: GeometryPoint = {
      id: makeGeoId('pt'),
      label: lbl,
      x: Math.round(x),
      y: Math.round(y),
      labelDx: ldx,
      labelDy: ldy,
    };
    tempPts.push(pt);
    return pt;
  };

  const m23 = alloc((p2.x + p3.x) / 2, (p2.y + p3.y) / 2, 0, 14);
  const m13 = alloc((p1.x + p3.x) / 2, (p1.y + p3.y) / 2, 12, -10);
  const m12 = alloc((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, -12, -10);
  alloc(
    (p1.x + p2.x + p3.x) / 3,
    (p1.y + p2.y + p3.y) / 3,
    10,
    -10,
    letterSet === 'latin_upper' ? 'G' : 'م'
  );

  const medians: GeometrySegment[] = [
    { id: makeGeoId('seg'), fromId: p1.id, toId: m23.id, style: 'dashed', color: '#1d4ed8' },
    { id: makeGeoId('seg'), fromId: p2.id, toId: m13.id, style: 'dashed', color: '#1d4ed8' },
    { id: makeGeoId('seg'), fromId: p3.id, toId: m12.id, style: 'dashed', color: '#1d4ed8' },
  ];

  return fitAndCenterScene(
    {
      ...scene,
      points: tempPts,
      segments: [...scene.segments, ...medians],
    },
    22
  );
}

/**
 * Constructs the 3 altitudes and Orthocenter H (ملتقى ارتفاعات المثلث) of triangle P1-P2-P3 with right-angle markers.
 */
export function addTriangleAltitudesOrthocenter(
  scene: GeometryScene,
  p1Id: string,
  p2Id: string,
  p3Id: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const p1 = scene.points.find((p) => p.id === p1Id);
  const p2 = scene.points.find((p) => p.id === p2Id);
  const p3 = scene.points.find((p) => p.id === p3Id);
  if (!p1 || !p2 || !p3) return scene;

  const projectFoot = (p: GeometryPoint, a: GeometryPoint, b: GeometryPoint) => {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby || 1;
    const t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
    return { x: a.x + t * abx, y: a.y + t * aby, t };
  };

  const tempPts = [...scene.points];
  const alloc = (x: number, y: number, ldx: number, ldy: number, preferred?: string): GeometryPoint => {
    const used = new Set(tempPts.map((p) => p.label));
    const lbl = preferred && !used.has(preferred) ? preferred : getNextVertexLabel(tempPts, letterSet);
    const pt: GeometryPoint = {
      id: makeGeoId('pt'),
      label: lbl,
      x: Math.round(x),
      y: Math.round(y),
      labelDx: ldx,
      labelDy: ldy,
    };
    tempPts.push(pt);
    return pt;
  };

  const f1 = projectFoot(p1, p2, p3);
  const f2 = projectFoot(p2, p1, p3);
  const f3 = projectFoot(p3, p1, p2);

  const foot1 = alloc(f1.x, f1.y, 0, 14);
  const foot2 = alloc(f2.x, f2.y, 12, -10);
  const foot3 = alloc(f3.x, f3.y, -12, -10);

  // Orthocenter intersection of altitude (p1 -> foot1) and (p2 -> foot2)
  const a1 = f1.y - p1.y;
  const b1 = p1.x - f1.x;
  const c1 = a1 * p1.x + b1 * p1.y;
  const a2 = f2.y - p2.y;
  const b2 = p2.x - f2.x;
  const c2 = a2 * p2.x + b2 * p2.y;
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) > 1e-4) {
    const hx = (b2 * c1 - b1 * c2) / det;
    const hy = (a1 * c2 - a2 * c1) / det;
    alloc(hx, hy, 10, -10, letterSet === 'latin_upper' ? 'H' : 'هـ');
  }

  const altitudes: GeometrySegment[] = [
    { id: makeGeoId('seg'), fromId: p1.id, toId: foot1.id, style: 'dashed', color: '#0f766e' },
    { id: makeGeoId('seg'), fromId: p2.id, toId: foot2.id, style: 'dashed', color: '#0f766e' },
    { id: makeGeoId('seg'), fromId: p3.id, toId: foot3.id, style: 'dashed', color: '#0f766e' },
  ];

  // Add extension segments if triangle is obtuse (foot falls outside segment)
  if (f1.t < 0 || f1.t > 1) {
    altitudes.push({ id: makeGeoId('seg'), fromId: f1.t < 0 ? p2.id : p3.id, toId: foot1.id, style: 'dashed', color: '#64748b' });
  }
  if (f2.t < 0 || f2.t > 1) {
    altitudes.push({ id: makeGeoId('seg'), fromId: f2.t < 0 ? p1.id : p3.id, toId: foot2.id, style: 'dashed', color: '#64748b' });
  }
  if (f3.t < 0 || f3.t > 1) {
    altitudes.push({ id: makeGeoId('seg'), fromId: f3.t < 0 ? p1.id : p2.id, toId: foot3.id, style: 'dashed', color: '#64748b' });
  }

  const rightAngles: GeometryAngle[] = [
    { id: makeGeoId('ang'), aId: p1.id, vertexId: foot1.id, cId: f1.t > 0.5 ? p2.id : p3.id, isRight: true, color: '#0f766e' },
    { id: makeGeoId('ang'), aId: p2.id, vertexId: foot2.id, cId: f2.t > 0.5 ? p1.id : p3.id, isRight: true, color: '#0f766e' },
    { id: makeGeoId('ang'), aId: p3.id, vertexId: foot3.id, cId: f3.t > 0.5 ? p1.id : p2.id, isRight: true, color: '#0f766e' },
  ];

  return fitAndCenterScene(
    {
      ...scene,
      points: tempPts,
      segments: [...scene.segments, ...altitudes],
      angles: [...scene.angles, ...rightAngles],
    },
    22
  );
}

/**
 * Constructs both exact tangents from an external point P to a circle (center C, radius r),
 * adding touch points T1, T2, equal tangent segments, dashed perpendicular radii, and ∟ markers.
 */
export function addTangentsFromExternalPoint(
  scene: GeometryScene,
  pointId: string,
  circleId: string,
  letterSet: PlaneGeometryLibrarySettings['defaultVertexLabelSet'] = 'arabic_classic'
): GeometryScene {
  const ext = scene.points.find((p) => p.id === pointId);
  const cir = scene.circles.find((c) => c.id === circleId);
  if (!ext || !cir) return scene;
  const cen = scene.points.find((p) => p.id === cir.centerId);
  if (!cen) return scene;

  const dx = ext.x - cen.x;
  const dy = ext.y - cen.y;
  const d = Math.hypot(dx, dy);
  const r = cir.radius;
  if (d <= r + 4) return scene;

  const baseAng = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.max(-1, Math.min(1, r / d)));

  const tempPts = [...scene.points];
  const alloc = (ang: number): GeometryPoint => {
    const x = Math.round(cen.x + r * Math.cos(ang));
    const y = Math.round(cen.y + r * Math.sin(ang));
    const pt: GeometryPoint = {
      id: makeGeoId('pt'),
      label: getNextVertexLabel(tempPts, letterSet),
      x,
      y,
      labelDx: Math.round(Math.cos(ang) * 14),
      labelDy: Math.round(Math.sin(ang) * 14),
    };
    tempPts.push(pt);
    return pt;
  };

  const t1 = alloc(baseAng + alpha);
  const t2 = alloc(baseAng - alpha);
  const color = cir.color || '#0f172a';

  const newSegs: GeometrySegment[] = [
    { id: makeGeoId('seg'), fromId: ext.id, toId: t1.id, color, ticks: 1 },
    { id: makeGeoId('seg'), fromId: ext.id, toId: t2.id, color, ticks: 1 },
    { id: makeGeoId('seg'), fromId: cen.id, toId: t1.id, style: 'dashed', color: '#1d4ed8' },
    { id: makeGeoId('seg'), fromId: cen.id, toId: t2.id, style: 'dashed', color: '#1d4ed8' },
  ];
  const newAngles: GeometryAngle[] = [
    { id: makeGeoId('ang'), aId: cen.id, vertexId: t1.id, cId: ext.id, isRight: true, color },
    { id: makeGeoId('ang'), aId: cen.id, vertexId: t2.id, cId: ext.id, isRight: true, color },
  ];

  return fitAndCenterScene(
    {
      ...scene,
      points: tempPts,
      segments: [...scene.segments, ...newSegs],
      angles: [...scene.angles, ...newAngles],
    },
    22
  );
}

/**
 * Rotates the entire geometry diagram clockwise by any angle (in degrees) around its centroid.
 */
export function rotateSceneByAngle(scene: GeometryScene, angleDeg: number): GeometryScene {
  if (!Number.isFinite(angleDeg) || scene.points.length === 0) return scene;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const c = getSceneCentroid(scene);

  return fitAndCenterScene(
    {
      ...scene,
      points: scene.points.map((p) => {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const ldx = p.labelDx ?? 0;
        const ldy = p.labelDy ?? -12;
        return {
          ...p,
          x: Math.round(c.x + dx * cos - dy * sin),
          y: Math.round(c.y + dx * sin + dy * cos),
          labelDx: Math.round(ldx * cos - ldy * sin),
          labelDy: Math.round(ldx * sin + ldy * cos),
        };
      }),
      labels: scene.labels.map((l) => {
        const dx = l.x - c.x;
        const dy = l.y - c.y;
        return {
          ...l,
          x: Math.round(c.x + dx * cos - dy * sin),
          y: Math.round(c.y + dx * sin + dy * cos),
        };
      }),
    },
    24
  );
}

/**
 * Cleanly relabels all visible vertices sequentially using the chosen Euclidean letter set
 * without changing underlying point IDs, segment links, or angle bindings.
 */
export function relabelSceneVerticesSequential(
  scene: GeometryScene,
  letterSet: keyof typeof VERTEX_LETTER_SETS = 'arabic_classic'
): GeometryScene {
  const palette = VERTEX_LETTER_SETS[letterSet] || ARABIC_GEOMETRY_LETTERS;
  let idx = 0;
  return {
    ...scene,
    points: scene.points.map((pt) => {
      if (pt.hidden) return pt;
      const base = palette[idx % palette.length];
      const suffix = idx >= palette.length ? String(Math.floor(idx / palette.length)) : '';
      idx++;
      return { ...pt, label: `${base}${suffix}` };
    }),
  };
}

export interface GeometryPresetMeta {
  key: string;
  titleAr: string;
  titleEn: string;
  gradeBand: 'primary' | 'preparatory' | 'secondary' | 'general';
  category: string;
  descAr: string;
  build: (numeralMode?: GeometryNumeralMode) => GeometryScene;
}

const RAW_GEOMETRY_PRESETS: GeometryPresetMeta[] = [
  {
    key: 'right_triangle',
    titleAr: 'مثلث قائم الزاوية (فيثاغورس ٦-٨-١٠)',
    titleEn: 'Right Triangle (Pythagoras 6-8-10)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أبعاد حقيقية بمقياس الرسم: ٦ سم و ٨ سم والوتر المطلوب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 140, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 140, y: 225, labelDx: -14, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 340, y: 225, labelDx: 14, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم', style: 'solid' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم', style: 'solid' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '؟', style: 'solid', color: '#0f172a' },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true, color: '#0f172a' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'euclid_altitude',
    titleAr: 'مثلث قائم وعمود على الوتر (إقليدس)',
    titleEn: 'Euclid Altitude Theorem',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'مثلث أ ب جـ قائم في أ (أ د ⊥ ب جـ) بأبعاد حقيقية ٤ و ٩ و ٦',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclid_altitude',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 175, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 75, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 400, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 175, y: 225, labelDx: 0, labelDy: 18 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '؟' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٩ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', label: '٦ سم', color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_30_60_90',
    titleAr: 'المثلث الثلاثيني الستيني (٣٠° - ٦٠° - ٩٠°)',
    titleEn: '30-60-90 Special Right Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'الضلع المقابل للزاوية ٣٠° يساوي نصف طول الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_30_60_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 132, y: 112, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 132, y: 237, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 348, y: 237, labelDx: 16, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم', color: '#0f172a' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٠ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٠°', color: '#0f172a' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_triangle',
    titleAr: 'مثلث متساوي الأضلاع (٦٠°)',
    titleEn: 'Equilateral Triangle',
    gradeBand: 'primary',
    category: 'مثلثات',
    descAr: 'جميع أضلاعه متطابقة وقياس كل زاوية ٦٠° بدقة هندسية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 62, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 140, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 340, y: 235, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1, label: '' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٠°', color: '#0f172a' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_triangle',
    titleAr: 'مثلث متساوي الساقين بعلامات التطابق',
    titleEn: 'Isosceles Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'ضلعان متساويان مع علامات التطابق وزاوية القاعدة والرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 130, y: 235, labelDx: -16, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 350, y: 235, labelDx: 16, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 2, label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 2, label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: 'س°', color: '#0f172a' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٥٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'exterior_angle_triangle',
    titleAr: 'الزاوية الخارجة للمثلث',
    titleEn: 'Exterior Angle of a Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'قياس الزاوية الخارجة يساوي مجموع قياسي الداخلتين عدا المجاورة لها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'exterior_angle_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 275, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 395, y: 225, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٥°' },
        { id: 'angExt', aId: 'pA', vertexId: 'pC', cId: 'pD', label: 'س°', color: '#0f172a' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_midsegment',
    titleAr: 'القطعة الواصلة بين منتصفي ضلعين',
    titleEn: 'Triangle Midsegment Theorem',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'د منتصف أ ب، هـ منتصف أ جـ ⇐ د هـ // ب جـ وتساوي نصفه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_midsegment',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 245, labelDx: -16, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 370, y: 245, labelDx: 16, labelDy: 14 },
        { id: 'pD', label: 'د', x: 175, y: 148, labelDx: -16, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 305, y: 148, labelDx: 16, labelDy: -4 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, color: '#0f172a', label: '؟' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٤ سم' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_medians',
    titleAr: 'متوسطات المثلث ونقطة تقاطعها م',
    titleEn: 'Medians & Centroid of Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'نقطة تلاقي المتوسطات تقسم كل متوسط بنسبة ١ : ٢ من جهة القاعدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_medians',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 245, labelDx: -16, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 370, y: 245, labelDx: 16, labelDy: 14 },
        { id: 'pD', label: 'د', x: 240, y: 245, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 305, y: 148, labelDx: 16, labelDy: -4 },
        { id: 'pM', label: 'م', x: 240, y: 180, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#0f172a', label: '٩ سم' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#0f172a' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'thales_similarity',
    titleAr: 'التشابه والتوازي داخل المثلث (طاليس)',
    titleEn: 'Similarity & Parallel Line (Thales)',
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'مثلث أ ب جـ وبداخله د هـ // ب جـ بأسهم التوازي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_similarity',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 248, labelDx: -16, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 375, y: 248, labelDx: 16, labelDy: 14 },
        { id: 'pD', label: 'د', x: 186, y: 128, labelDx: -16, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 294, y: 128, labelDx: 16, labelDy: -4 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٤ سم' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', label: '٦ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', label: '٦ سم' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', label: 'س سم', color: '#0f172a' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, label: 'د هـ' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٥ سم' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'hourglass_similarity',
    titleAr: 'مثلثان متشابهان متقابلان بالرأس',
    titleEn: 'Bowtie Similarity',
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'تشابه مثلثين متقاطعين في م مع توازي القاعدتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'hourglass_similarity',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 60, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 325, y: 60, labelDx: 14, labelDy: -8 },
        { id: 'pM', label: 'م', x: 240, y: 145, labelDx: 18, labelDy: 2 },
        { id: 'pC', label: 'جـ', x: 130, y: 245, labelDx: -14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 350, y: 245, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 2, label: '٨ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 2, label: '١٢ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.07)' },
        { id: 'f2', pointIds: ['pM', 'pC', 'pD'], fillColor: 'rgba(16, 185, 129, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'rectangle_diagonals',
    titleAr: 'مستطيل بأبعاد حقيقية مع الأقطار',
    titleEn: 'Rectangle with Diagonals',
    gradeBand: 'primary',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'مستطيل أ ب جـ د (١٠ × ٥ سم) مع تقاطع القطرين في م',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rectangle_diagonals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 85, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 365, y: 85, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 365, y: 210, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 115, y: 210, labelDx: -14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 148, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٥ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', label: '' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#0f172a' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#0f172a' },
      ],
      circles: [],
      angles: [{ id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'square_diagonal',
    titleAr: 'مربع متطابق الأضلاع وقطره',
    titleEn: 'Square & Diagonal',
    gradeBand: 'primary',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'مربع أ ب جـ د طول ضلعه ٦ سم مع القطر أ جـ وزاوية ٤٥°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'square_diagonal',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 315, y: 75, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 315, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 165, y: 225, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#0f172a', label: '؟' },
      ],
      circles: [],
      angles: [{ id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'rhombus_diagonals',
    titleAr: 'المعين وأقطاره المتعامدة',
    titleEn: 'Rhombus & Perpendicular Diagonals',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'معين أ ب جـ د أقطاره متعامدة وينصّف كل منهما الآخر في م',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_diagonals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 365, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 115, y: 150, labelDx: -16, labelDy: 0 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#0f172a', label: '٦ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#0f172a', label: '٨ سم' },
      ],
      circles: [],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_height',
    titleAr: 'متوازي أضلاع بارتفاع عمودي',
    titleEn: 'Parallelogram with Altitude',
    gradeBand: 'primary',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'متوازي أضلاع أ ب جـ د مع الارتفاع أ هـ وعلامة القائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_height',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 375, y: 75, labelDx: 14, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 315, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 105, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 165, y: 225, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 2, label: '٧ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', parallelArrows: 2 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', style: 'dashed', label: '٦ سم', color: '#0f172a' },
      ],
      circles: [],
      angles: [{ id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_isosceles',
    titleAr: 'شبه منحرف بقاعدتين وارتفاع',
    titleEn: 'Isosceles Trapezoid',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'شبه منحرف متساوي الساقين لحساب المساحة والقاعدة المتوسطة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_isosceles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 78, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 315, y: 78, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 380, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 100, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pH', label: 'هـ', x: 165, y: 225, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, label: '١٤ سم' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAH', fromId: 'pA', toId: 'pH', style: 'dashed', label: '٥ سم', color: '#0f172a' },
      ],
      circles: [],
      angles: [{ id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_hexagon',
    titleAr: 'مضلع سداسي منتظم (١٢٠°)',
    titleEn: 'Regular Hexagon',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'سداسي منتظم متطابق الأضلاع لحساب المحيط والزاوية الداخلة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 190, y: 63, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 290, y: 63, labelDx: 10, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 340, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pD', label: 'د', x: 290, y: 237, labelDx: 10, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 190, y: 237, labelDx: -10, labelDy: 14 },
        { id: 'pF', label: 'و', x: 140, y: 150, labelDx: -16, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 1 },
        { id: 'sFA', fromId: 'pF', toId: 'pA', ticks: 1 },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١٢٠°', color: '#0f172a' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_central_inscribed',
    titleAr: 'دائرة: زاوية مركزية ومحيطية مشتركتان',
    titleEn: 'Circle: Central & Inscribed Angles',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'دائرة مركزها م وزاوية أ م ب المركزية مع أ جـ ب المحيطية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_central_inscribed',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 155, y: 199, labelDx: -16, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 325, y: 199, labelDx: 16, labelDy: 10 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', color: '#0f172a' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', color: '#0f172a' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, color: '#0f172a' }],
      angles: [
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '١٢٠°', color: '#0f172a' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: 'س°', color: '#0f172a' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_inscribed_semicircle',
    titleAr: 'زاوية محيطية في نصف دائرة (٩٠°)',
    titleEn: 'Inscribed Angle in Semicircle (Thales)',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'الزاوية المحيطية المرسومة في نصف دائرة قائمة قياسها ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_inscribed_semicircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 140, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 340, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 196, y: 60, labelDx: -10, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#0f172a', label: '٦ سم' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', color: '#0f172a', label: '؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a' }],
      angles: [{ id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_chord_perpendicular',
    titleAr: 'العمود من المركز على الوتر ينصّفه',
    titleEn: 'Perpendicular from Center Bisects Chord',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'دائرة مركزها م و م د ⊥ الوتر أ ب لحساب نصف القطر أو طول الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_chord_perpendicular',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 140, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 240, y: 200, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 160, y: 200, labelDx: -16, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 320, y: 200, labelDx: 16, labelDy: 10 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1, label: '٤ سم' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed', color: '#0f172a', label: '٣ سم' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', color: '#0f172a', label: 'نق = ؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a' }],
      angles: [{ id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_cyclic_quad',
    titleAr: 'الشكل الرباعي الدائري داخل دائرة',
    titleEn: 'Cyclic Quadrilateral',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'أ ب جـ د شكل رباعي دائري كل زاويتين متقابلتين فيه متكاملتان',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_cyclic_quad',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 4 },
        { id: 'pA', label: 'أ', x: 170, y: 80, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 320, y: 92, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 198, labelDx: 16, labelDy: 12 },
        { id: 'pD', label: 'د', x: 152, y: 195, labelDx: -16, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 99, color: '#0f172a' }],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١٠٥°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°', color: '#0f172a' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'concentric_circles',
    titleAr: 'دائرتان متحدتا المركز (دايرة جوه دايرة)',
    titleEn: 'Concentric Circles (Annulus)',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'دائرة داخل دائرة بنفس المركز م مع تظليل الحلقة ونصفي القطرين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'concentric_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 300, y: 150, labelDx: 6, labelDy: 16 },
        { id: 'pB', label: 'ب', x: 345, y: 150, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٢.٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١.٨ سم', color: '#0f172a' },
      ],
      circles: [
        { id: 'cOuter', centerId: 'pM', radius: 105, color: '#0f172a', fillColor: 'rgba(29, 78, 216, 0.12)' },
        { id: 'cInner', centerId: 'pM', radius: 60, color: '#0f172a', fillColor: '#ffffff' },
      ],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_tangent_circles',
    titleAr: 'دائرتان متماستان وخط المركزين',
    titleEn: 'Two Tangent Circles',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'دائرتان متماستان من الخارج مركزاهما م و ن وخط المركزين م ن',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_tangent_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 170, y: 150, labelDx: -12, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 250, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pN', label: 'ن', x: 310, y: 150, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٣.٢ سم' },
        { id: 'sAN', fromId: 'pA', toId: 'pN', label: '٢.٤ سم', color: '#0f172a' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 80, color: '#0f172a', fillColor: 'rgba(15, 23, 42, 0.03)' },
        { id: 'c2', centerId: 'pN', radius: 60, color: '#0f172a', fillColor: 'rgba(29, 78, 216, 0.04)' },
      ],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_tangent_radius',
    titleAr: 'مماس للدائرة عمودي على نصف القطر',
    titleEn: 'Circle Tangent Perpendicular to Radius',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'دائرة مركزها م والمماس أ ب عمودي على نصف القطر م أ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_tangent_radius',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 170, y: 125, labelDx: -14, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 170, y: 225, labelDx: -12, labelDy: 16 },
        { id: 'pB', label: 'ب', x: 370, y: 225, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed', label: '؟', color: '#0f172a' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a' }],
      angles: [{ id: 'angA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_two_tangents',
    titleAr: 'مماسان متساويان من نقطة خارج الدائرة',
    titleEn: 'Two Tangents from External Point',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'القطعتان المماستان أ ب و أ جـ متساويتان في الطول وزاوية التماس قائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_two_tangents',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 175, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 365, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 210, y: 80, labelDx: -10, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 210, y: 220, labelDx: -10, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٢ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1, label: '٢س + ٤', color: '#0f172a' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 78, color: '#0f172a' }],
      angles: [
        { id: 'angB', aId: 'pM', vertexId: 'pB', cId: 'pA', isRight: true },
        { id: 'angC', aId: 'pM', vertexId: 'pC', cId: 'pA', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_transversal',
    titleAr: 'مستقيمان متوازيان يقطعهما قاطع',
    titleEn: 'Parallel Lines & Transversal',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'زوايا التبادل والتناظر والتداخل على مستقيمين متوازيين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_transversal',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 90, y: 95, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 390, y: 95, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 90, y: 205, labelDx: -14, labelDy: 8 },
        { id: 'pD', label: 'د', x: 390, y: 205, labelDx: 14, labelDy: 8 },
        { id: 'pE', label: 'هـ', x: 295, y: 45, labelDx: 14, labelDy: -4 },
        { id: 'pF', label: 'و', x: 185, y: 255, labelDx: -14, labelDy: 10 },
        { id: 'pX', label: 'س', x: 268, y: 95, labelDx: -16, labelDy: -12 },
        { id: 'pY', label: 'ص', x: 212, y: 205, labelDx: 16, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1 },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pA', vertexId: 'pX', cId: 'pY', label: '٦٥°' },
        { id: 'ang2', aId: 'pX', vertexId: 'pY', cId: 'pD', label: 'س°', color: '#0f172a' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'adjacent_supplementary_angles',
    titleAr: 'زاويتان متجاورتان متكاملتان (١٨٠°)',
    titleEn: 'Adjacent Supplementary Angles',
    gradeBand: 'primary',
    category: 'المستقيمات والزوايا',
    descAr: 'مجموع الزوايا المتجمعة على خط مستقيم يساوي ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'adjacent_supplementary_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 205, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 240, y: 205, labelDx: 0, labelDy: 18 },
        { id: 'pC', label: 'جـ', x: 385, y: 205, labelDx: 14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 315, y: 80, labelDx: 14, labelDy: -10 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pD', vertexId: 'pB', cId: 'pC', label: '٦٠°' },
        { id: 'ang2', aId: 'pA', vertexId: 'pB', cId: 'pD', label: '٢س°', color: '#0f172a' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'pythagoras_converse',
    titleAr: 'عكس نظرية فيثاغورس (مثلث ٣-٤-٥)',
    titleEn: 'Converse of Pythagoras (3-4-5)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'مثلث أ ب جـ أطوال أضلاعه ٦، ٨، ١٠ سم لإثبات أن الزاوية قائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pythagoras_converse',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 155, y: 222, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 355, y: 222, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٠ سم' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_isosceles_altitude',
    titleAr: 'محور تماثل المثلث المتساوي الساقين',
    titleEn: 'Isosceles Triangle Altitude & Bisector',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'العمود الساقط من رأس المثلث المتساوي الساقين ينصّف القاعدة وزاوية الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_isosceles_altitude',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 360, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 18 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 2, label: '١٣ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 2, label: '١٣ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1, label: '٥ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1, label: '٥ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', label: '؟' },
      ],
      circles: [],
      angles: [{ id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_median',
    titleAr: 'المتوسط الخارج من رأس القائمة',
    titleEn: 'Median to Hypotenuse of Right Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'طول المتوسط الخارج من رأس القائمة يساوي نصف طول الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_median',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pB', label: 'ب', x: 145, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 145, y: 228, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 345, y: 228, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 245, y: 153, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', label: '٥ سم', flipLabelSide: true },
      ],
      circles: [],
      angles: [{ id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_sas',
    titleAr: 'تطابق مثلثين (ضلعان وزاوية محصورة SAS)',
    titleEn: 'Congruent Triangles (SAS)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'مثلثان أ ب جـ و د هـ و متطابقان مع علامات التطابق على الأضلاع والزاوية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_sas',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 60, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 210, y: 225, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 330, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pE', label: 'هـ', x: 270, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pF', label: 'و', x: 420, y: 225, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٧ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 2, label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1, label: '٧ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 2, label: 'س سم' },
        { id: 'sDF', fromId: 'pD', toId: 'pF' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٥°' },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pF', label: '٦٥°' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pD', 'pE', 'pF'], fillColor: 'rgba(15, 23, 42, 0.04)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'triangle_angle_bisector_interior',
    titleAr: 'منصف الزاوية الداخلي وتناسب الأضلاع',
    titleEn: 'Interior Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'أ د ينصف زاوية أ الداخلية فيقسم الضلع ب جـ بنسبة أ ب : أ جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_angle_bisector_interior',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 215, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 100, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 380, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 222, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: 'س سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '•' },
        { id: 'ang2', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '•' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_external_bisector',
    titleAr: 'منصّف الزاوية الخارجة للمثلث',
    titleEn: 'Exterior Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'أ د ينصّف الزاوية الخارجة عند رأس أ ويقطع امتداد ب جـ في د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_external_bisector',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pE', label: 'هـ', x: 255, y: 42, labelDx: 10, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 185, y: 98, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 100, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 235, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 410, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sBA', fromId: 'pB', toId: 'pA', label: '٨ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', style: 'dashed' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: 'س سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pE', vertexId: 'pA', cId: 'pD', label: '•' },
        { id: 'ang2', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '•' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'kite_diagonals',
    titleAr: 'الطائرة الورقية وتعامد الأقطار',
    titleEn: 'Kite Shape & Perpendicular Diagonals',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'شكل طائرة ورقية أقطاره متعامدة وأضلاعه المتجاورة متطابقة مثنى مثنى',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'kite_diagonals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 45, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 335, y: 120, labelDx: 16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 255, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 145, y: 120, labelDx: -16, labelDy: 0 },
        { id: 'pM', label: 'م', x: 240, y: 120, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 2, label: '٨ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_angles',
    titleAr: 'زوايا متوازي الأضلاع المتقابلة والمتكاملة',
    titleEn: 'Parallelogram Interior Angles',
    gradeBand: 'primary',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'كل زاويتين متقابلتين متساويتان وكل متتاليتين مجموعهما ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 78, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 375, y: 78, labelDx: 14, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 325, y: 222, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 105, y: 222, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 2 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', parallelArrows: 2 },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٧٠°' },
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: 'س°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: 'ص°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_pentagon',
    titleAr: 'مضلع خماسي منتظم (١٠٨°)',
    titleEn: 'Regular Pentagon (108°)',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'خماسي منتظم أضلاعه الخمسة متساوية وقياس كل زاوية ١٠٨°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_pentagon',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 335, y: 119, labelDx: 16, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 299, y: 231, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 181, y: 231, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 145, y: 119, labelDx: -16, labelDy: -4 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 'sEA', fromId: 'pE', toId: 'pA', ticks: 1 },
      ],
      circles: [],
      angles: [{ id: 'angA', aId: 'pE', vertexId: 'pA', cId: 'pB', label: 'س°' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_octagon',
    titleAr: 'مضلع ثماني منتظم (١٣٥°)',
    titleEn: 'Regular Octagon (135°)',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'ثماني منتظم لحساب مجموع قياسات الزوايا والمحيط',
    build: (numeralMode = 'arabic_indic') => {
      const cx = 240;
      const cy = 150;
      const r = 98;
      const labels = ['أ', 'ب', 'جـ', 'د', 'هـ', 'و', 'ز', 'ح'];
      const pts: GeometryPoint[] = labels.map((lb, idx) => {
        const a = -Math.PI / 2 - Math.PI / 8 + (idx * Math.PI * 2) / 8;
        return {
          id: `p${idx}`,
          label: lb,
          x: Math.round(cx + Math.cos(a) * r),
          y: Math.round(cy + Math.sin(a) * r),
          labelDx: Math.round(Math.cos(a) * 15),
          labelDy: Math.round(Math.sin(a) * 15),
        };
      });
      return {
        presetKey: 'regular_octagon',
        width: 480,
        height: 300,
        numeralMode,
        scaleUnitPerPx: 0.04,
        unitLabel: 'سم',
        points: pts,
        segments: pts.map((p, idx) => ({
          id: `s${idx}`,
          fromId: p.id,
          toId: pts[(idx + 1) % 8].id,
          ticks: 1 as const,
          label: idx === 0 ? '٥ سم' : '',
        })),
        circles: [],
        angles: [{ id: 'ang1', aId: pts[0].id, vertexId: pts[1].id, cId: pts[2].id, label: '١٣٥°' }],
        fills: [{ id: 'f1', pointIds: pts.map((p) => p.id), fillColor: 'rgba(15, 23, 42, 0.04)' }],
        labels: [],
      };
    },
  },
  {
    key: 'composite_l_shape',
    titleAr: 'شكل مركب (حرف L) لحساب المحيط والمساحة',
    titleEn: 'Composite L-Shape Area & Perimeter',
    gradeBand: 'primary',
    category: 'أشكال مركبة ومساحات',
    descAr: 'مضلع سداسي قائم الزوايا بأبعاد واضحة للمرحلة الابتدائية والإعدادية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'composite_l_shape',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 240, y: 65, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 240, y: 155, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 350, y: 155, labelDx: 14, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 350, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pF', label: 'و', x: 130, y: 235, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم', flipLabelSide: true },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٤ سم', flipLabelSide: true },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٥ سم', flipLabelSide: true },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: '٣ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', label: '١٠ سم' },
        { id: 'sFA', fromId: 'pF', toId: 'pA', label: '٧ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pF', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pF', isRight: true },
        { id: 'angF', aId: 'pA', vertexId: 'pF', cId: 'pE', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE', 'pF'], fillColor: 'rgba(15, 23, 42, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'composite_rect_triangle',
    titleAr: 'شكل مركب: مستطيل + مثلث قائم',
    titleEn: 'Composite Rectangle & Right Triangle',
    gradeBand: 'preparatory',
    category: 'أشكال مركبة ومساحات',
    descAr: 'مستطيل ملحق به مثلث لحساب المساحة الكلية أو المحيط الخارجي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'composite_rect_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 80, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 275, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 275, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 105, y: 220, labelDx: -12, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 375, y: 220, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', style: 'dashed' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٧ سم' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', label: '٦ سم' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', label: '؟' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', label: '٤ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pE', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pE', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_square_semicircle',
    titleAr: 'مساحة مظللة: دائرة تمس أضلاع مربع من الداخل',
    titleEn: 'Circle Inscribed in Square (Shaded Area)',
    gradeBand: 'preparatory',
    category: 'أشكال مركبة ومساحات',
    descAr: 'دائرة مرسومة داخل مربع طول ضلعه ١٤ سم لحساب مساحة الجزء المظلل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_square_semicircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 60, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 330, y: 60, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 240, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 150, y: 240, labelDx: -14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, color: '#0f172a', fillColor: '#ffffff' }],
      angles: [{ id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.14)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_square_in_circle',
    titleAr: 'مربع مرسوم داخل دائرة (تظليل الأطراف)',
    titleEn: 'Square Inscribed in Circle (Shaded Segments)',
    gradeBand: 'secondary',
    category: 'أشكال مركبة ومساحات',
    descAr: 'رؤوس المربع أ ب جـ د تقع على الدائرة م لحساب الفرق بين المساحتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_square_in_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 169, y: 79, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 311, y: 79, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 311, y: 221, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 169, y: 221, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', label: '١٠ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a', fillColor: 'rgba(15, 23, 42, 0.1)' }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: '#ffffff' }],
      labels: [],
    }),
  },
  {
    key: 'circle_intersecting_chords',
    titleAr: 'تقاطع وترين داخل الدائرة (قوة النقطة)',
    titleEn: 'Intersecting Chords Inside Circle',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'الوتران أ ب و جـ د متقاطعان في هـ داخل الدائرة: هـ أ × هـ ب = هـ جـ × هـ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_intersecting_chords',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 146, y: 120, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 332, y: 185, labelDx: 14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 270, y: 56, labelDx: 12, labelDy: -12 },
        { id: 'pD', label: 'د', x: 185, y: 232, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 227, y: 148, labelDx: -14, labelDy: -12 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE', label: '٤ سم' },
        { id: 'sEB', fromId: 'pE', toId: 'pB', label: '٦ سم' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', label: '٣ سم', flipLabelSide: true },
        { id: 'sED', fromId: 'pE', toId: 'pD', label: 'س سم', flipLabelSide: true },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, color: '#0f172a' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_secants_external',
    titleAr: 'قاطعان متقاطعان خارج الدائرة',
    titleEn: 'Two Secants from External Point',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'أ ب × أ جـ = أ د × أ هـ والزاوية أ تساوي نصف فرق القوسين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_secants_external',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 390, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 256, y: 97, labelDx: 6, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 122, y: 78, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 256, y: 203, labelDx: 6, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 122, y: 222, labelDx: -14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٥ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٣ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: 'س سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, color: '#0f172a' }],
      angles: [{ id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: 'س°' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_tangent_secant',
    titleAr: 'مماس وقاطع من نقطة خارج الدائرة',
    titleEn: 'Tangent-Secant Power Theorem',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: '(أ ب)² = أ جـ × أ د لإيجاد طول المماس أو أجزاء القاطع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_tangent_secant',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 175, y: 155, labelDx: -12, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 175, y: 70, labelDx: -10, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 385, y: 70, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 254, y: 125, labelDx: 6, labelDy: 16 },
        { id: 'pD', label: 'د', x: 96, y: 190, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: 'س سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 85, color: '#0f172a' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_tangent_chord_angle',
    titleAr: 'الزاوية المماسية والزاوية المحيطية',
    titleEn: 'Tangent-Chord Theorem (Alternate Segment)',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'الزاوية المماسية أ ب جـ تساوي الزاوية المحيطية ب د جـ المرسومة على الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_tangent_chord_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 138, hidden: true },
        { id: 'pA', label: 'أ', x: 110, y: 228, labelDx: -14, labelDy: 6 },
        { id: 'pB', label: 'ب', x: 240, y: 228, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 375, y: 228, labelDx: 14, labelDy: 6 },
        { id: 'pC', label: 'جـ', x: 315, y: 90, labelDx: 14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 162, y: 96, labelDx: -14, labelDy: -10 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, color: '#0f172a' }],
      angles: [
        { id: 'angTan', aId: 'pC', vertexId: 'pB', cId: 'pE', label: '٥٥°' },
        { id: 'angIns', aId: 'pB', vertexId: 'pD', cId: 'pC', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_sector_shaded',
    titleAr: 'القطاع الدائري (نصف القطر والزاوية المركزية)',
    titleEn: 'Circular Sector (Arc Length & Area)',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'قطاع دائري م أ ب بزاوية مركزية ونصف قطر لحساب المساحة وطول القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_sector_shaded',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 340, y: 150, labelDx: 14, labelDy: 6 },
        { id: 'pB', label: 'ب', x: 240, y: 50, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٧ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', label: '٧ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a', style: 'dashed' }],
      angles: [{ id: 'angM', aId: 'pB', vertexId: 'pM', cId: 'pA', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(15, 23, 42, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'semicircle_perimeter',
    titleAr: 'قطر الدائرة ونصف الدائرة (المحيط والمساحة)',
    titleEn: 'Circle Diameter & Perimeter Exercise',
    gradeBand: 'primary',
    category: 'الدائرة',
    descAr: 'دائرة مركزها م وقطرها أ ب = ١٤ سم لحساب المحيط أو المساحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'semicircle_perimeter',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 140, y: 150, labelDx: -16, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 340, y: 150, labelDx: 16, labelDy: 0 },
      ],
      segments: [{ id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٤ سم' }],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a', fillColor: 'rgba(15, 23, 42, 0.04)' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'vertically_opposite_angles',
    titleAr: 'زاويتان متقابلتان بالرأس',
    titleEn: 'Vertically Opposite Angles',
    gradeBand: 'primary',
    category: 'المستقيمات والزوايا',
    descAr: 'إذا تقاطع مستقيمان فإن كل زاويتين متقابلتين بالرأس متساويتان في القياس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'vertically_opposite_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 80, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 370, y: 220, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 370, y: 80, labelDx: 14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 110, y: 220, labelDx: -14, labelDy: 10 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pA', vertexId: 'pM', cId: 'pD', label: '٥٠°' },
        { id: 'ang2', aId: 'pC', vertexId: 'pM', cId: 'pB', label: '٢س + ١٠°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'angles_around_point',
    titleAr: 'الزوايا المتجمعة حول نقطة (٣٦٠°)',
    titleEn: 'Angles Around a Point (360°)',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'مجموع قياسات الزوايا المتجمعة حول نقطة واحدة يساوي ٣٦٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angles_around_point',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: -14, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 365, y: 155, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 300, y: 255, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 120, y: 205, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA' },
        { id: 'sMB', fromId: 'pM', toId: 'pB' },
        { id: 'sMC', fromId: 'pM', toId: 'pC' },
        { id: 'sMD', fromId: 'pM', toId: 'pD' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true },
        { id: 'ang2', aId: 'pB', vertexId: 'pM', cId: 'pC', label: '٥٥°' },
        { id: 'ang3', aId: 'pC', vertexId: 'pM', cId: 'pD', label: '١١٠°' },
        { id: 'ang4', aId: 'pD', vertexId: 'pM', cId: 'pA', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_three_lines_thales',
    titleAr: 'توازي ٣ مستقيمات وقاطعان (تاليس العامة)',
    titleEn: 'Three Parallel Lines & Two Transversals',
    gradeBand: 'secondary',
    category: 'المستقيمات والزوايا',
    descAr: 'ثلاثة مستقيمات متوازية يقطعها قاطعان فتنتج قطعاً متناسبة الأطوال',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_three_lines_thales',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 70, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 130, y: 150, labelDx: -16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 110, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 325, y: 70, labelDx: 14, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 345, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pF', label: 'و', x: 365, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBE', fromId: 'pB', toId: 'pE', parallelArrows: 1 },
        { id: 'sCF', fromId: 'pC', toId: 'pF', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: '٥ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', label: 'س سم' },
      ],
      circles: [],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'perpendicular_bisector',
    titleAr: 'محور تماثل قطعة مستقيمة أ ب',
    titleEn: 'Perpendicular Bisector of Segment',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'المستقيم جـ د عمودي على أ ب من منتصفها، وأي نقطة عليه على بعدين متساويين من طرفيها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'perpendicular_bisector',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 195, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 370, y: 195, labelDx: 14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 195, labelDx: 12, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 240, y: 70, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 240, y: 260, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1, label: '٥ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', style: 'dashed', ticks: 2, label: '١٣ سم' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', style: 'dashed', ticks: 2, label: '؟' },
      ],
      circles: [],
      angles: [{ id: 'angM', aId: 'pC', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_30_60_90',
    titleAr: 'المثلث الثلاثيني الستيني (٣٠°-٦٠°-٩٠°)',
    titleEn: '30-60-90 Special Right Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'الضلع المقابل للزاوية ٣٠° يساوي نصف طول الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_30_60_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 72, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 145, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 355, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '؟' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦√٣ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٢ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_45_45_90',
    titleAr: 'مثلث قائم متساوي الساقين (٤٥°-٤٥°-٩٠°)',
    titleEn: '45-45-90 Isosceles Right Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'ضلعان قائمان متساويان والوتر = ل√٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_45_45_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 165, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 320, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '٥ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٤٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'elevation_angle_tower',
    titleAr: 'زاوية الارتفاع (رصد قمة برج)',
    titleEn: 'Angle of Elevation (Tower Observation)',
    gradeBand: 'secondary',
    category: 'حساب المثلثات',
    descAr: 'مسألة زوايا الارتفاع لإيجاد ارتفاع برج أو بعد الراصد عنه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'elevation_angle_tower',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'م',
      points: [
        { id: 'pA', label: 'أ', x: 350, y: 65, labelDx: 14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 350, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 115, y: 230, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pB', toId: 'pA', label: '؟ م' },
        { id: 'sBC', fromId: 'pC', toId: 'pB', label: '٥٠ م' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', style: 'dashed', arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٨°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'depression_angle_cliff',
    titleAr: 'زاوية الانخفاض (رصد هدف من قمة برج)',
    titleEn: 'Angle of Depression (Cliff / Tower)',
    gradeBand: 'secondary',
    category: 'حساب المثلثات',
    descAr: 'خط النظر الأفقي والانخفاض لحساب المسافة الأفقية أو الارتفاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'depression_angle_cliff',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'م',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 75, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 345, y: 75, labelDx: 14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 130, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 355, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', parallelArrows: 1, arrowEnd: true },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٤٠ م' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '؟ م', parallelArrows: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angDep', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '٣٢°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'law_of_sines_triangle',
    titleAr: 'قانون الجيب وجيب التمام في المثلث',
    titleEn: 'Law of Sines & Cosines Triangle',
    gradeBand: 'secondary',
    category: 'حساب المثلثات',
    descAr: 'مثلث معطى فيه زاويتان وضلع (أو ضلعان وزاوية محصورة) لحساب المجهول',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'law_of_sines_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 365, y: 225, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٥°' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٤٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_midsegment_solve',
    titleAr: 'القطعة الواصلة بين منتصفي ضلعين في مثلث (إيجاد القاعدة)',
    titleEn: 'Triangle Midsegment Solve',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'د منتصف أ ب، هـ منتصف أ جـ ⇐ د هـ ∥ ب جـ وتساوي نصفها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_midsegment_solve',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 232, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 365, y: 232, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 178, y: 145, labelDx: -15, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 302, y: 145, labelDx: 15, labelDy: -4 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, label: '٥ سم', flipLabelSide: true },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '؟' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_centroid_medians',
    titleAr: 'نقطة تلاقي متوسطات المثلث (١ : ٢)',
    titleEn: 'Triangle Centroid & Medians (1:2 Ratio)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'نقطة م تقسم كل متوسط بنسبة ١ : ٢ من جهة القاعدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_centroid_medians',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 360, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 240, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 300, y: 144, labelDx: 14, labelDy: -6 },
        { id: 'pM', label: 'م', x: 240, y: 173, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sAM', fromId: 'pA', toId: 'pM', style: 'dashed', label: '٦ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed', label: '؟' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_exterior_angle',
    titleAr: 'الزاوية الخارجة عن المثلث',
    titleEn: 'Exterior Angle of a Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'قياس الزاوية الخارجة يساوي مجموع قياسي الداخلتين عدا المجاورة لها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_exterior_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 180, y: 72, labelDx: -8, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 270, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 385, y: 225, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowEnd: true },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٤٥°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٥°' },
        { id: 'angExt', aId: 'pA', vertexId: 'pC', cId: 'pD', label: 'س°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_incircle',
    titleAr: 'الدائرة الداخلة للمثلث (المماسة لأضلاعه)',
    titleEn: 'Incircle of a Triangle',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'مركزها نقطة تقاطع منصفات الزوايا الداخلية وتمس أضلاع المثلث الثلاثة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_incircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 365, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 180, labelDx: -12, labelDy: -8 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed', label: '٣ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 55, color: '#0f172a' }],
      angles: [{ id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'triangle_circumcircle',
    titleAr: 'الدائرة الخارجة المارة برؤوس المثلث',
    titleEn: 'Circumcircle of a Triangle',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'دائرة تمر برؤوس المثلث أ ب جـ ومركزها نقطة تقاطع محاور التماثل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_circumcircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -12, labelDy: 10 },
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 148, y: 184, labelDx: -15, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 332, y: 184, labelDx: 15, labelDy: 8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٠ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: 'نق' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, color: '#0f172a' }],
      angles: [{ id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٦٠°' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'euclid_right_altitude',
    titleAr: 'نظرية إقليدس (عمود القائمة على الوتر)',
    titleEn: 'Euclid Altitude-on-Hypotenuse Theorem',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ د عمودي على الوتر ب جـ في المثلث القائم في أ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclid_right_altitude',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 195, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 222, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 375, y: 222, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 195, y: 222, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '؟' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٩ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '١٦ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_sas_angle',
    titleAr: 'تطابق مثلثين بضلعين وزاوية محصورة (إيجاد الزاوية)',
    titleEn: 'Congruent Triangles (SAS - Find Angle)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'حالة التطابق الأولى: ضلعان والزاوية المحصورة بينهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_sas_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 55, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 205, y: 225, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 335, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pE', label: 'هـ', x: 275, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pF', label: 'و', x: 425, y: 225, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 2, label: '٧ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1, label: '٦ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 2, label: '٧ سم' },
        { id: 'sFD', fromId: 'pF', toId: 'pD' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٥°' },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pF', label: 'س°' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.04)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_asa',
    titleAr: 'تطابق مثلثين بزاويتين وضلع واصل (ASA)',
    titleEn: 'Congruent Triangles (ASA)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'حالة التطابق الثانية: زاويتان والضلع المرسوم بين رأسيهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_asa',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 55, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 210, y: 225, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 350, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pE', label: 'هـ', x: 275, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pF', label: 'و', x: 430, y: 225, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '٨ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sDE', fromId: 'pD', toId: 'pE' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 1, label: '٨ سم' },
        { id: 'sFD', fromId: 'pF', toId: 'pD' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٠°' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٥٠°' },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pF', label: '٦٠°' },
        { id: 'angF', aId: 'pD', vertexId: 'pF', cId: 'pE', label: 'س°' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.04)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'cyclic_quad_opposite',
    titleAr: 'الرباعي الدائري (الزوايا المتقابلة متكاملة)',
    titleEn: 'Cyclic Quadrilateral (Opposite Angles 180°)',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'في الشكل الرباعي الدائري كل زاويتين متقابلتين مجموع قياسهما ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_opposite',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 185, y: 66, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 325, y: 98, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 308, y: 222, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 148, y: 192, labelDx: -16, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a' }],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١٠٥°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٧٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'cyclic_quad_exterior',
    titleAr: 'الزاوية الخارجة عن الشكل الرباعي الدائري',
    titleEn: 'Exterior Angle of Cyclic Quadrilateral',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'الزاوية الخارجة عند أحد رؤوس الرباعي الدائري تساوي الداخلة المقابلة للمجاورة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_exterior',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 220, y: 145, hidden: true },
        { id: 'pA', label: 'أ', x: 162, y: 66, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 295, y: 88, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 280, y: 218, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 135, y: 196, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 388, y: 234, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', arrowEnd: true },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 96, color: '#0f172a' }],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١١٠°' },
        { id: 'angExt', aId: 'pB', vertexId: 'pC', cId: 'pE', label: 'س°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_midsegment',
    titleAr: 'القاعدة المتوسطة لشبه المنحرف',
    titleEn: 'Trapezoid Midsegment (Median)',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'القطعة المتوسطة توازي القاعدتين وتساوي نصف مجموع طوليهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_midsegment',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 170, y: 75, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 310, y: 75, labelDx: 12, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 375, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 105, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 138, y: 150, labelDx: -15, labelDy: 0 },
        { id: 'pF', label: 'و', x: 342, y: 150, labelDx: 15, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '٦ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 1 },
        { id: 'sED', fromId: 'pE', toId: 'pD', ticks: 1 },
        { id: 'sBF', fromId: 'pB', toId: 'pF', ticks: 2 },
        { id: 'sFC', fromId: 'pF', toId: 'pC', ticks: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', style: 'dashed', parallelArrows: 1, label: '؟' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_trapezoid',
    titleAr: 'شبه منحرف متساوي الساقين',
    titleEn: 'Isosceles Trapezoid',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'ساقاه متساويتان وزاويتا كل قاعدة متطابقتان',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_trapezoid',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 170, y: 78, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 310, y: 78, labelDx: 12, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 365, y: 222, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 115, y: 222, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '٥ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, label: '١٠ سم' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1, label: '٥ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٦٥°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'rhombus_diagonals_area',
    titleAr: 'المعين وقطراه المتعامدان (المساحة والضلع)',
    titleEn: 'Rhombus with Perpendicular Diagonals',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'قطرا المعين متعامدان وينصف كل منهما الآخر، والمساحة = نصف حاصل ضرب القطرين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_diagonals_area',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 355, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 125, y: 150, labelDx: -16, labelDy: 0 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '؟' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAM', fromId: 'pA', toId: 'pM', style: 'dashed', label: '٤ سم' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed' },
        { id: 'sDM', fromId: 'pD', toId: 'pM', style: 'dashed', label: '٣ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_hexagon_6cm',
    titleAr: 'مضلع سداسي منتظم (ضلع ٦ سم)',
    titleEn: 'Regular Hexagon (6 cm)',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'سداسي منتظم قياس كل زاوية داخلة ١٢٠° وأضلاعه متساوية (٦ سم)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon_6cm',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 190, y: 65, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 290, y: 65, labelDx: 12, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 340, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pD', label: 'د', x: 290, y: 235, labelDx: 12, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 190, y: 235, labelDx: -12, labelDy: 14 },
        { id: 'pF', label: 'و', x: 140, y: 150, labelDx: -16, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 1 },
        { id: 'sFA', fromId: 'pF', toId: 'pA', ticks: 1 },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١٢٠°' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE', 'pF'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'rectangle_diagonals_angle',
    titleAr: 'خواص قطري المستطيل وزاوية التقاطع',
    titleEn: 'Rectangle Diagonals & Intersection Angle',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'قطرا المستطيل متساويان في الطول وينصف كل منهما الآخر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rectangle_diagonals_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 80, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 360, y: 80, labelDx: 12, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 360, y: 220, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 120, y: 220, labelDx: -12, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angM', aId: 'pD', vertexId: 'pM', cId: 'pC', label: '١١٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'concentric_annulus',
    titleAr: 'دائرتان متحدتا المركز (الحلقة المظللة)',
    titleEn: 'Concentric Circles (Shaded Annulus)',
    gradeBand: 'preparatory',
    category: 'أشكال مركبة ومساحات',
    descAr: 'دائرتان متحدتا المركز م نصفي قطريهما نق١ و نق٢ لحساب مساحة الجزء المظلل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'concentric_annulus',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 10 },
        { id: 'pA', label: 'أ', x: 295, y: 150, labelDx: 6, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 342, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٣ سم' },
      ],
      circles: [
        { id: 'cOuter', centerId: 'pM', radius: 102, color: '#0f172a', fillColor: 'rgba(15, 23, 42, 0.14)' },
        { id: 'cInner', centerId: 'pM', radius: 55, color: '#0f172a', fillColor: '#ffffff' },
      ],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_tangents_external',
    titleAr: 'القطعتان المماستان من نقطة خارج الدائرة',
    titleEn: 'Two Tangents from External Point',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'القطعتان المماستان المرسومتان للدائرة من نقطة خارجها متساويتان في الطول',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_tangents_external',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 170, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 205, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 205, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 385, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٢س + ٣' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1, label: '١١ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 78, color: '#0f172a' }],
      angles: [
        { id: 'angB', aId: 'pM', vertexId: 'pB', cId: 'pA', isRight: true },
        { id: 'angC', aId: 'pM', vertexId: 'pC', cId: 'pA', isRight: true },
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'tangent_radius_right',
    titleAr: 'المماس عمودي على نصف القطر (٩٠°)',
    titleEn: 'Tangent Perpendicular to Radius',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'المماس لدائرة يكون عمودياً على نصف القطر المرسوم من نقطة التماس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_radius_right',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 160, labelDx: -14, labelDy: 10 },
        { id: 'pA', label: 'أ', x: 185, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 365, y: 78, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٥ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٢ سم', arrowEnd: true },
        { id: 'sMB', fromId: 'pM', toId: 'pB', label: '؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 82, color: '#0f172a' }],
      angles: [{ id: 'angA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'thales_semicircle_90',
    titleAr: 'الزاوية المحيطية في نصف دائرة (٩٠°)',
    titleEn: 'Thales Theorem (Angle in Semicircle = 90°)',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'الزاوية المحيطية المرسومة في نصف دائرة تكون قائمة قياسها ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_semicircle_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 140, y: 155, labelDx: -16, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 340, y: 155, labelDx: 16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 205, y: 61, labelDx: -8, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a' }],
      angles: [
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true },
        { id: 'angB', aId: 'pC', vertexId: 'pB', cId: 'pA', label: '٣٧°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_chords_circle',
    titleAr: 'وتران متوازيان في الدائرة (الأقواس المحصورة)',
    titleEn: 'Parallel Chords Intercept Equal Arcs',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'الوتران المتوازيان في الدائرة يحصران قوسين متساويين في القياس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_chords_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 162, y: 95, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 318, y: 95, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 332, y: 185, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 148, y: 185, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, color: '#0f172a' }],
      angles: [
        { id: 'angBAC', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٣٥°' },
        { id: 'angACD', aId: 'pA', vertexId: 'pC', cId: 'pD', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'chord_distance_from_center',
    titleAr: 'بعد الوتر عن المركز وتنصيف الوتر',
    titleEn: 'Perpendicular from Center Bisects Chord',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'المستقيم المار بالمركز عمودياً على أي وتر ينصفه، وتُحسب المسافة بفيثاغورس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'chord_distance_from_center',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 140, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 154, y: 196, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 326, y: 196, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 196, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1, label: '٤ سم' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1, label: '٤ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed', label: '٣ سم' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 102, color: '#0f172a' }],
      angles: [{ id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'central_inscribed_angle',
    titleAr: 'الزاوية المركزية والمحيطية المشتركتان في القوس',
    titleEn: 'Central vs Inscribed Angle (2:1)',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'قياس الزاوية المحيطية يساوي نصف قياس الزاوية المركزية المشتركة معها في القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'central_inscribed_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: -14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 162, y: 218, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 318, y: 218, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, color: '#0f172a' }],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: 'س°' },
        { id: 'angM', aId: 'pB', vertexId: 'pM', cId: 'pC', label: '١١٠°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_circles_externally_tangent',
    titleAr: 'دائرتان متماستان من الخارج (خط المركزين)',
    titleEn: 'Externally Tangent Circles',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'البعد بين المركزين م ن يساوي مجموع نصفي القطرين نق١ + نق٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_externally_tangent',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pM', label: 'م', x: 170, y: 150, labelDx: -14, labelDy: -10 },
        { id: 'pN', label: 'ن', x: 325, y: 150, labelDx: 14, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 260, y: 150, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٥ سم' },
        { id: 'sAN', fromId: 'pA', toId: 'pN', label: '٣ سم' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 90, color: '#0f172a' },
        { id: 'c2', centerId: 'pN', radius: 65, color: '#0f172a' },
      ],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_corresponding_angles',
    titleAr: 'التوازي والتناظر (زاويتان متناظرتان)',
    titleEn: 'Parallel Lines & Corresponding Angles (F-Pattern)',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'إذا قطع مستقيم مستقيمين متوازيين فإن كل زاويتين متناظرتين متساويتان',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_corresponding_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 110, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 365, y: 110, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 115, y: 205, labelDx: -14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 365, y: 205, labelDx: 14, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 285, y: 45, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 155, y: 260, labelDx: -14, labelDy: 8 },
        { id: 'pM', label: 'م', x: 245, y: 110, labelDx: -14, labelDy: -12 },
        { id: 'pN', label: 'ن', x: 188, y: 205, labelDx: -14, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'sEF', fromId: 'pE', toId: 'pF', arrowStart: true, arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pE', vertexId: 'pM', cId: 'pB', label: '٦٥°' },
        { id: 'ang2', aId: 'pM', vertexId: 'pN', cId: 'pD', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_cointerior_angles',
    titleAr: 'التوازي والتداخل (زاويتان متكاملتان ١٨٠°)',
    titleEn: 'Parallel Lines & Co-Interior Angles (U-Pattern)',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'كل زاويتين داخلتين في جهة واحدة من القاطع متكاملتان مجموعهما ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_cointerior_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 95, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 350, y: 95, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 375, y: 215, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 145, y: 215, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, arrowEnd: true },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 1, arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '١١٥°' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'supplementary_linear_pair',
    titleAr: 'زاويتان متجاورتان متكاملتان على مستقيم (١٨٠°)',
    titleEn: 'Supplementary Linear Pair (180°)',
    gradeBand: 'primary',
    category: 'المستقيمات والزوايا',
    descAr: 'الزاويتان المتجاورتان الحادثتان من تقاطع مستقيم وشعاع مجموعهما ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'supplementary_linear_pair',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 210, labelDx: -14, labelDy: 10 },
        { id: 'pM', label: 'م', x: 240, y: 210, labelDx: 0, labelDy: 16 },
        { id: 'pB', label: 'ب', x: 385, y: 210, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 325, y: 85, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true },
        { id: 'sMC', fromId: 'pM', toId: 'pC', arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pC', vertexId: 'pM', cId: 'pB', label: '٥٥°' },
        { id: 'ang2', aId: 'pA', vertexId: 'pM', cId: 'pC', label: '٢س + ١٥°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'complementary_right_angle',
    titleAr: 'زاويتان متتامتان (مجموعهما ٩٠°)',
    titleEn: 'Complementary Angles (90°)',
    gradeBand: 'primary',
    category: 'المستقيمات والزوايا',
    descAr: 'شعاع يقسم الزاوية القائمة إلى زاويتين متتامتين مجموع قياسهما ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'complementary_right_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: 'سم',
      points: [
        { id: 'pB', label: 'ب', x: 155, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 155, y: 65, labelDx: -14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 355, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 325, y: 115, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sBA', fromId: 'pB', toId: 'pA', arrowEnd: true },
        { id: 'sBC', fromId: 'pB', toId: 'pC', arrowEnd: true },
        { id: 'sBD', fromId: 'pB', toId: 'pD', arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pA', vertexId: 'pB', cId: 'pD', label: '٥٨°' },
        { id: 'ang2', aId: 'pD', vertexId: 'pB', cId: 'pC', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'pythagorean_squares_visual',
    titleAr: 'إثبات فيثاغورس بالمربعات على الأضلاع (٣-٤-٥)',
    titleEn: 'Pythagorean Visual Proof Squares (3-4-5)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'تمثيل هندسي للمربعات المنشأة على ضلعي القائمة والوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pythagorean_squares_visual',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 110, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 185, y: 195, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 195, labelDx: 12, labelDy: 12 },
        // Square on AB (width 85)
        { id: 'pQ1', label: '', x: 100, y: 110, hidden: true },
        { id: 'pQ2', label: '', x: 100, y: 195, hidden: true },
        // Square on BC (width 110)
        { id: 'pQ3', label: '', x: 185, y: 285, hidden: true },
        { id: 'pQ4', label: '', x: 295, y: 285, hidden: true },
        // Square on AC (tilted)
        { id: 'pQ5', label: '', x: 270, y: 10, hidden: true },
        { id: 'pQ6', label: '', x: 380, y: 95, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٣', color: '#0f172a' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٤', color: '#0f172a' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٥', color: '#1d4ed8' },
        { id: 'sQ1', fromId: 'pA', toId: 'pQ1', style: 'dashed', color: '#475569' },
        { id: 'sQ2', fromId: 'pQ1', toId: 'pQ2', style: 'dashed', color: '#475569' },
        { id: 'sQ3', fromId: 'pQ2', toId: 'pB', style: 'dashed', color: '#475569' },
        { id: 'sQ4', fromId: 'pB', toId: 'pQ3', style: 'dashed', color: '#475569' },
        { id: 'sQ5', fromId: 'pQ3', toId: 'pQ4', style: 'dashed', color: '#475569' },
        { id: 'sQ6', fromId: 'pQ4', toId: 'pC', style: 'dashed', color: '#475569' },
        { id: 'sQ7', fromId: 'pA', toId: 'pQ5', style: 'dashed', color: '#1d4ed8' },
        { id: 'sQ8', fromId: 'pQ5', toId: 'pQ6', style: 'dashed', color: '#1d4ed8' },
        { id: 'sQ9', fromId: 'pQ6', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pQ2', 'pQ1'], fillColor: 'rgba(15, 23, 42, 0.06)' },
        { id: 'f2', pointIds: ['pB', 'pC', 'pQ4', 'pQ3'], fillColor: 'rgba(15, 23, 42, 0.06)' },
        { id: 'f3', pointIds: ['pA', 'pC', 'pQ6', 'pQ5'], fillColor: 'rgba(29, 78, 216, 0.12)' },
      ],
      labels: [
        { id: 'l1', x: 142, y: 152, text: '٩' },
        { id: 'l2', x: 240, y: 240, text: '١٦' },
        { id: 'l3', x: 282, y: 105, text: '٢٥', color: '#1d4ed8' },
      ],
    }),
  },
  {
    key: 'euclid_right_altitude_theorem',
    titleAr: 'نظرية إقليدس (عمود من القائمة على الوتر)',
    titleEn: "Euclid's Altitude Theorem",
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'مثلث أ ب جـ قائم في أ مع العمود أ د على الوتر ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclid_right_altitude_theorem',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pB', label: 'ب', x: 90, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 390, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 198, y: 81, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 198, y: 225, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '؟' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٩ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '١٦ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: 'أ د' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_three_medians',
    titleAr: 'نقطة تلاقي متوسطات المثلث (نسبة ١ : ٢)',
    titleEn: 'Triangle Centroid & Three Medians',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'المتوسطات الثلاثة تتقاطع في نقطة م وتقسم كل متوسط بنسبة ٢ : ١ من الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_three_medians',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 220, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 240, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 370, y: 240, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 240, y: 240, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 295, y: 147.5, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 165, y: 147.5, labelDx: -14, labelDy: -6 },
        { id: 'pM', label: 'م', x: 233, y: 178, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#1d4ed8' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'triangle_interior_angle_bisector',
    titleAr: 'نظرية منصف الزاوية الداخلية للمثلث',
    titleEn: 'Interior Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'المنصف أ د يقسم القاعدة ب جـ بنسبة الضلعين أ ب : أ جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_interior_angle_bisector',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 210, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 218, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: 'س سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pB', vertexId: 'pA', cId: 'pD', color: '#1d4ed8' },
        { id: 'ang2', aId: 'pD', vertexId: 'pA', cId: 'pC', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'thales_proportional_segments',
    titleAr: 'نظرية تاليس (مستقيمات متوازية وقاطعان)',
    titleEn: 'Thales Intercept Theorem',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'ثلاثة مستقيمات متوازية تقطع مستقيمين وتنتج قطعاً متناسبة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_proportional_segments',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pL1', label: '', x: 75, y: 75, hidden: true },
        { id: 'pR1', label: '', x: 405, y: 75, hidden: true },
        { id: 'pL2', label: '', x: 75, y: 150, hidden: true },
        { id: 'pR2', label: '', x: 405, y: 150, hidden: true },
        { id: 'pL3', label: '', x: 75, y: 230, hidden: true },
        { id: 'pR3', label: '', x: 405, y: 230, hidden: true },
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 145, y: 150, labelDx: -14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 123, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 295, y: 75, labelDx: 12, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 325, y: 150, labelDx: 14, labelDy: -10 },
        { id: 'pF', label: 'و', x: 357, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'l1', fromId: 'pL1', toId: 'pR1', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'l2', fromId: 'pL2', toId: 'pR2', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'l3', fromId: 'pL3', toId: 'pR3', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 't1a', fromId: 'pA', toId: 'pB', label: '٣', color: '#1d4ed8' },
        { id: 't1b', fromId: 'pB', toId: 'pC', label: '٦', color: '#1d4ed8' },
        { id: 't2a', fromId: 'pD', toId: 'pE', label: '٤', color: '#1d4ed8' },
        { id: 't2b', fromId: 'pE', toId: 'pF', label: 'س', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'bowtie_similarity_triangles',
    titleAr: 'تشابه مثلثين بالتقابل والتوازي (فراشة)',
    titleEn: 'Bowtie Similar Triangles',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'أ ب // د هـ يتقاطع المستقيمان أ هـ ، ب د في م',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'bowtie_similarity_triangles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 135, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 325, y: 70, labelDx: 12, labelDy: -10 },
        { id: 'pM', label: 'م', x: 230, y: 145, labelDx: -18, labelDy: 0 },
        { id: 'pD', label: 'د', x: 110, y: 240, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 350, y: 240, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '٦ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, label: '٩ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
        { id: 'sBD', fromId: 'pB', toId: 'pD' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'f2', pointIds: ['pM', 'pD', 'pE'], fillColor: 'rgba(15, 23, 42, 0.05)' },
      ],
      labels: [
        { id: 'l1', x: 170, y: 115, text: '٤ سم' },
        { id: 'l2', x: 295, y: 192, text: 'س' },
      ],
    }),
  },
  {
    key: 'aa_similarity_nested_triangles',
    titleAr: 'تشابه مثلثين متداخلين بزاويتين (AA)',
    titleEn: 'Nested Similar Triangles (AA)',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'توازي د هـ // ب جـ ينتج تشابه المثلثين أ د هـ و أ ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'aa_similarity_nested_triangles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 175, y: 140, labelDx: -14, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 315, y: 140, labelDx: 14, labelDy: -4 },
        { id: 'pB', label: 'ب', x: 110, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 390, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, color: '#1d4ed8', label: 'س سم' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.09)' }],
      labels: [
        { id: 'l1', x: 195, y: 95, text: '٤' },
        { id: 'l2', x: 128, y: 185, text: '٢' },
      ],
    }),
  },
  {
    key: 'obtuse_triangle_exterior_altitude',
    titleAr: 'ارتفاع المثلث المنفرج على امتداد القاعدة',
    titleEn: 'Obtuse Triangle Exterior Altitude',
    gradeBand: 'primary',
    category: 'مثلثات',
    descAr: 'حساب مساحة المثلث المنفرج بالارتفاع الخارجي العمودي على الامتداد',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'obtuse_triangle_exterior_altitude',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 210, y: 220, labelDx: -6, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 375, y: 220, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 115, y: 220, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', style: 'dashed', color: '#475569' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: 'ع = ٥ سم' },
      ],
      circles: [],
      angles: [{ id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'intersecting_chords_power',
    titleAr: 'تقاطع وترين داخل الدائرة (قوة نقطة)',
    titleEn: 'Intersecting Chords Theorem',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'أ هـ × هـ ب = جـ هـ × هـ د للوترين المتقاطعين داخل الدائرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'intersecting_chords_power',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 152, y: 108, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 332, y: 185, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 278, y: 58, labelDx: 12, labelDy: -12 },
        { id: 'pD', label: 'د', x: 186, y: 232, labelDx: -12, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 237, y: 144, labelDx: -14, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [],
      fills: [],
      labels: [
        { id: 'l1', x: 192, y: 118, text: '٦' },
        { id: 'l2', x: 290, y: 156, text: '٤' },
        { id: 'l3', x: 268, y: 100, text: '٣' },
        { id: 'l4', x: 205, y: 195, text: 'س' },
      ],
    }),
  },
  {
    key: 'two_secants_external_point',
    titleAr: 'قاطعان لدائرة من نقطة خارجها',
    titleEn: 'Two Secants from External Point',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'أ ب × أ جـ = أ د × أ هـ والزاوية بين القاطعين تساوي نصف الفرق بين القوسين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_secants_external_point',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 155, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 405, y: 155, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 266, y: 116, labelDx: 6, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 116, y: 79, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 262, y: 197, labelDx: 6, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 122, y: 229, labelDx: -14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 96, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angA', aId: 'pC', vertexId: 'pA', cId: 'pE', label: '٣٠°', color: '#1d4ed8' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'secant_tangent_theorem',
    titleAr: 'المماس والقاطع من نقطة خارج الدائرة',
    titleEn: 'Tangent-Secant Theorem',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: '(أ ب)² = أ جـ × أ د للمماس أ ب والقاطع أ جـ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'secant_tangent_theorem',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 165, labelDx: -12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 400, y: 73, labelDx: 14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 185, y: 73, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 262, y: 140, labelDx: -6, labelDy: -14 },
        { id: 'pD', label: 'د', x: 118, y: 210, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 92, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angB', aId: 'pM', vertexId: 'pB', cId: 'pA', isRight: true }],
      fills: [],
      labels: [
        { id: 'l1', x: 335, y: 118, text: '٤ سم' },
        { id: 'l2', x: 192, y: 182, text: 'س سم' },
      ],
    }),
  },
  {
    key: 'circular_sector_arc_area',
    titleAr: 'القطاع الدائري وطول القوس',
    titleEn: 'Circular Sector & Arc Length',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'قطاع دائري زاويته المركزية θ ونصف قطره نق لحساب المساحة والمحيط',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circular_sector_arc_area',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 220, y: 165, labelDx: -12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 325, y: 165, labelDx: 14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 272, y: 74, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٧ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 105, style: 'dashed', fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '٦٠°', color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(29, 78, 216, 0.14)' }],
      labels: [{ id: 'l1', x: 326, y: 112, text: 'ل = ؟', color: '#1d4ed8' }],
    }),
  },
  {
    key: 'circular_segment_shaded',
    titleAr: 'القطعة الدائرية المظللة',
    titleEn: 'Shaded Circular Segment',
    gradeBand: 'secondary',
    category: 'الدائرة',
    descAr: 'حساب مساحة القطعة الدائرية الصغرى المحصورة بين وتر أ ب وقوسها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circular_segment_shaded',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 140, y: 155, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: '', x: 169, y: 84, hidden: true },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '١٠ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.22)' }],
      labels: [],
    }),
  },
  {
    key: 'common_external_tangent',
    titleAr: 'مماس مشترك خارجي لدائرتين',
    titleEn: 'Common External Tangent of Two Circles',
    gradeBand: 'preparatory',
    category: 'الدائرة',
    descAr: 'دائرتان م، ن ومتعامد نصفا القطرين على المماس المشترك أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'common_external_tangent',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 145, y: 170, labelDx: -14, labelDy: 10 },
        { id: 'pN', label: 'ن', x: 345, y: 185, labelDx: 14, labelDy: 10 },
        { id: 'pA', label: 'أ', x: 151, y: 92, labelDx: -10, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 349, y: 125, labelDx: 10, labelDy: -14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', label: 'م ن = ١٥ سم' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: '٧ سم' },
        { id: 'sNB', fromId: 'pN', toId: 'pB', style: 'dashed', label: '٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: 'أ ب = ؟' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 78 },
        { id: 'c2', centerId: 'pN', radius: 60 },
      ],
      angles: [
        { id: 'angA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'angB', aId: 'pN', vertexId: 'pB', cId: 'pA', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'special_triangle_45_45_90',
    titleAr: 'المثلث الخاص ٤٥° - ٤٥° - ٩٠°',
    titleEn: 'Special 45°-45°-90° Right Triangle',
    gradeBand: 'secondary',
    category: 'حساب مثلثات',
    descAr: 'مثلث قائم متساوي الساقين أضلاعه ل : ل : ل√٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'special_triangle_45_45_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 155, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 320, y: 235, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '٥ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '٥√٢ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٤٥°' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٤٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'elevation_depression_tower',
    titleAr: 'مسألة زاوية الارتفاع والانخفاض (برج)',
    titleEn: 'Angle of Elevation & Depression Problem',
    gradeBand: 'secondary',
    category: 'حساب مثلثات',
    descAr: 'رصد قمة مبنى/برج بزاوية ارتفاع من نقطة على الأرض',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'elevation_depression_tower',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'م' : 'm',
      points: [
        { id: 'pA', label: 'أ (القمة)', x: 120, y: 75, labelDx: 0, labelDy: -16 },
        { id: 'pB', label: 'ب (القاعدة)', x: 120, y: 230, labelDx: -10, labelDy: 16 },
        { id: 'pC', label: 'جـ (الراصد)', x: 375, y: 230, labelDx: 16, labelDy: 16 },
        { id: 'pD', label: '', x: 255, y: 75, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'ع = ؟' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٤٠ م' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#64748b' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٨°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'oblique_law_of_cosines',
    titleAr: 'مثلث عام لقانون الجيب وجيب التمام',
    titleEn: 'Oblique Triangle (Law of Sines & Cosines)',
    gradeBand: 'secondary',
    category: 'حساب مثلثات',
    descAr: 'ضلعان والزاوية المحصورة لحساب الضلع المقابل بقانون جيب التمام',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'oblique_law_of_cosines',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 95, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 385, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١١ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: 'أ جـ = ؟' },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٤°', color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'axial_reflection_mirror_line',
    titleAr: 'الانعكاس المحوري حول مستقيم معلوم (ل)',
    titleEn: 'Axial Reflection Across Mirror Line',
    gradeBand: 'preparatory',
    category: 'تحويلات هندسية',
    descAr: 'صورة المثلث أ ب جـ بالانعكاس في محور التماثل ل مع تعامد وتساوي البعدين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'axial_reflection_mirror_line',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pL1', label: 'ل', x: 240, y: 26, labelDx: 14, labelDy: 6 },
        { id: 'pL2', label: '', x: 240, y: 274, hidden: true },
        { id: 'pA', label: 'أ', x: 140, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 100, y: 210, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 195, y: 185, labelDx: 12, labelDy: 14 },
        { id: 'pA1', label: "أ'", x: 340, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pB1', label: "ب'", x: 380, y: 210, labelDx: 14, labelDy: 12 },
        { id: 'pC1', label: "جـ'", x: 285, y: 185, labelDx: -12, labelDy: 14 },
        { id: 'pH', label: 'هـ', x: 240, y: 78, labelDx: -12, labelDy: -10 },
      ],
      segments: [
        { id: 'axisL', fromId: 'pL1', toId: 'pL2', arrowStart: true, arrowEnd: true, color: '#0f172a' },
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 's4', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8' },
        { id: 's5', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8' },
        { id: 's6', fromId: 'pC1', toId: 'pA1', color: '#1d4ed8' },
        { id: 'd1', fromId: 'pA', toId: 'pH', style: 'dashed', ticks: 1, color: '#64748b' },
        { id: 'd2', fromId: 'pH', toId: 'pA1', style: 'dashed', ticks: 1, color: '#64748b' },
      ],
      circles: [],
      angles: [{ id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pL2', isRight: true }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.07)' },
        { id: 'f2', pointIds: ['pA1', 'pB1', 'pC1'], fillColor: 'rgba(29, 78, 216, 0.13)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'central_symmetry_point',
    titleAr: 'التماثل المركزي حول نقطة م (نصف دورة ١٨٠°)',
    titleEn: 'Central Symmetry Around Point M',
    gradeBand: 'preparatory',
    category: 'تحويلات هندسية',
    descAr: 'صورة المثلث أ ب جـ بالتماثل حول نقطة م بحيث تكون م منتصف أ أ′ وب ب′',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'central_symmetry_point',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 145, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 95, y: 140, labelDx: -14, labelDy: 6 },
        { id: 'pC', label: 'جـ', x: 165, y: 145, labelDx: 8, labelDy: 14 },
        { id: 'pA1', label: "أ'", x: 335, y: 230, labelDx: 12, labelDy: 12 },
        { id: 'pB1', label: "ب'", x: 385, y: 160, labelDx: 14, labelDy: -4 },
        { id: 'pC1', label: "جـ'", x: 315, y: 155, labelDx: -8, labelDy: -14 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 's4', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8' },
        { id: 's5', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8' },
        { id: 's6', fromId: 'pC1', toId: 'pA1', color: '#1d4ed8' },
        { id: 'cA1', fromId: 'pA', toId: 'pM', style: 'dashed', ticks: 1, color: '#64748b' },
        { id: 'cA2', fromId: 'pM', toId: 'pA1', style: 'dashed', ticks: 1, color: '#64748b' },
        { id: 'cB1', fromId: 'pB', toId: 'pM', style: 'dashed', ticks: 2, color: '#64748b' },
        { id: 'cB2', fromId: 'pM', toId: 'pB1', style: 'dashed', ticks: 2, color: '#64748b' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.07)' },
        { id: 'f2', pointIds: ['pA1', 'pB1', 'pC1'], fillColor: 'rgba(29, 78, 216, 0.13)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'geometric_rotation_about_point',
    titleAr: 'الدوران الهندسي حول مركز م بزاوية ٩٠°',
    titleEn: 'Euclidean Rotation 90° About Center M',
    gradeBand: 'preparatory',
    category: 'تحويلات هندسية',
    descAr: 'دوران هندسي يحافظ على المسافات والزوايا: م أ = م أ′ وقياس أ م أ′ = ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'geometric_rotation_about_point',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 205, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 315, y: 155, labelDx: 12, labelDy: 8 },
        { id: 'pB', label: 'ب', x: 385, y: 155, labelDx: 14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 335, y: 95, labelDx: 10, labelDy: -10 },
        { id: 'pA1', label: "أ'", x: 190, y: 130, labelDx: 12, labelDy: 8 },
        { id: 'pB1', label: "ب'", x: 190, y: 60, labelDx: 10, labelDy: -10 },
        { id: 'pC1', label: "جـ'", x: 130, y: 110, labelDx: -14, labelDy: 6 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 's4', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8' },
        { id: 's5', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8' },
        { id: 's6', fromId: 'pC1', toId: 'pA1', color: '#1d4ed8' },
        { id: 'r1', fromId: 'pM', toId: 'pA', style: 'dashed', ticks: 1, color: '#64748b' },
        { id: 'r2', fromId: 'pM', toId: 'pA1', style: 'dashed', ticks: 1, color: '#64748b' },
      ],
      circles: [],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pA1', isRight: true, color: '#1d4ed8' }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.07)' },
        { id: 'f2', pointIds: ['pA1', 'pB1', 'pC1'], fillColor: 'rgba(29, 78, 216, 0.13)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'geometric_translation_segment',
    titleAr: 'الانتقال الهندسي في اتجاه قطعة موجهة أ ب',
    titleEn: 'Geometric Translation Along Directed Segment',
    gradeBand: 'preparatory',
    category: 'تحويلات هندسية',
    descAr: 'إزاحة المثلث بقدر طول أ ب وفي اتجاهه بحيث تتوازى وتتساوى أزواج النقاط المناظرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'geometric_translation_segment',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 145, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 95, y: 230, labelDx: -12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 185, y: 230, labelDx: 10, labelDy: 14 },
        { id: 'pA1', label: "أ'", x: 295, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB1', label: "ب'", x: 275, y: 160, labelDx: -12, labelDy: 14 },
        { id: 'pC1', label: "جـ'", x: 365, y: 160, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 's4', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8' },
        { id: 's5', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8' },
        { id: 's6', fromId: 'pC1', toId: 'pA1', color: '#1d4ed8' },
        { id: 'v1', fromId: 'pA', toId: 'pA1', style: 'dashed', arrowEnd: true, ticks: 1, color: '#64748b' },
        { id: 'v2', fromId: 'pC', toId: 'pC1', style: 'dashed', arrowEnd: true, ticks: 1, color: '#64748b' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.07)' },
        { id: 'f2', pointIds: ['pA1', 'pB1', 'pC1'], fillColor: 'rgba(29, 78, 216, 0.13)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'two_observation_angles_elevation',
    titleAr: 'رصد قمة مئذنة/برج من نقطتين على استقامة واحدة',
    titleEn: 'Two Observation Points Angle of Elevation',
    gradeBand: 'secondary',
    category: 'حساب مثلثات',
    descAr: 'تطبيق مثلث قائم مزدوج لحساب الارتفاع عند التحرك بمسافة أفقية جـ د نحو القاعدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_observation_angles_elevation',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'م' : 'm',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 245, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 390, y: 235, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'ع = ؟' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٣٠ م' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pD', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٦٠°', color: '#1d4ed8' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pB', label: '٣٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'homothety_dilation_scale2',
    titleAr: 'التمدد / التحاكي الهندسي (معامل ك = ٢)',
    titleEn: 'Dilation / Homothety (Scale k = 2)',
    gradeBand: 'secondary',
    category: 'تحويلات هندسية',
    descAr: 'تمدد مركزه م ومعامله ٢ يضاعف أطوال الأضلاع والمسافات من المركز',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'homothety_dilation_scale2',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 85, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 205, y: 105, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 185, y: 195, labelDx: 0, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 245, y: 155, labelDx: 10, labelDy: 10 },
        { id: 'pA1', label: "أ'", x: 325, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB1', label: "ب'", x: 285, y: 240, labelDx: 0, labelDy: 14 },
        { id: 'pC1', label: "جـ'", x: 405, y: 160, labelDx: 14, labelDy: 8 },
      ],
      segments: [
        { id: 'r1', fromId: 'pM', toId: 'pA1', style: 'dashed', color: '#94a3b8' },
        { id: 'r2', fromId: 'pM', toId: 'pB1', style: 'dashed', color: '#94a3b8' },
        { id: 'r3', fromId: 'pM', toId: 'pC1', style: 'dashed', color: '#94a3b8' },
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 's4', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8' },
        { id: 's5', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8' },
        { id: 's6', fromId: 'pC1', toId: 'pA1', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_square_inscribed_circle',
    titleAr: 'مساحة مظللة: مربع بداخله دائرة ماسة لأضلاعه',
    titleEn: 'Shaded Corners: Square Minus Inscribed Circle',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'حساب مساحة الأركان المظللة بطرح مساحة الدائرة من مساحة المربع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_square_inscribed_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 330, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 240, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 150, y: 240, labelDx: -12, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pR', label: '', x: 330, y: 150, hidden: true },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', label: '١٤ سم' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pD' },
        { id: 's4', fromId: 'pD', toId: 'pA' },
        { id: 'sR', fromId: 'pM', toId: 'pR', style: 'dashed', label: 'نق = ٧' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, fillColor: '#ffffff' }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.16)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_rect_minus_semicircle',
    titleAr: 'مساحة مظللة: مستطيل مقتطع منه نصف دائرة',
    titleEn: 'Shaded Composite: Rectangle Minus Semicircle',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'حساب مساحة الشكل المركب بطرح نصف الدائرة البيضاء من المستطيل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_rect_minus_semicircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 80, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 360, y: 80, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 360, y: 230, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 120, y: 230, labelDx: -12, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 230, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', label: '٢٠ سم' },
        { id: 's2', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
        { id: 's3', fromId: 'pC', toId: 'pD' },
        { id: 's4', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 85, fillColor: '#ffffff', style: 'dashed' }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.16)' }],
      labels: [{ id: 'l1', x: 240, y: 185, text: 'نق = ٧ سم' }],
    }),
  },
  {
    key: 'shaded_square_quarter_arcs',
    titleAr: 'مساحة مظللة: تقاطع ربعَي دائرة داخل مربع',
    titleEn: 'Lens Area: Two Quarter-Circles in Square',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'حساب مساحة المنطقة المحصورة داخل مربع أ ب جـ د برسم ربعَي دائرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_square_quarter_arcs',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 325, y: 65, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 235, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 155, y: 235, labelDx: -12, labelDy: 12 },
        { id: 'pM1', label: '', x: 220, y: 115, hidden: true },
        { id: 'pM2', label: '', x: 260, y: 185, hidden: true },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 's2', fromId: 'pB', toId: 'pC', label: '١٠ سم' },
        { id: 's3', fromId: 'pC', toId: 'pD' },
        { id: 's4', fromId: 'pD', toId: 'pA' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#475569' },
      ],
      circles: [
        { id: 'c1', centerId: 'pA', radius: 170, style: 'dashed', color: '#1d4ed8' },
        { id: 'c2', centerId: 'pC', radius: 170, style: 'dashed', color: '#1d4ed8' },
      ],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pB', 'pM1', 'pD', 'pM2'], fillColor: 'rgba(29, 78, 216, 0.18)' }],
      labels: [],
    }),
  },
  // --- Advanced Euclidean Theorems & Olympiad Constructions (15) ---
  {
    key: 'circumcenter_right_hypotenuse',
    titleAr: 'الدائرة الخارجة للمثلث القائم (الوتر قطر)',
    titleEn: 'Right Triangle Circumcircle (Hypotenuse Diameter)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'في المثلث القائم يقع مركز الدائرة الخارجة في منتصف الوتر تماماً',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circumcenter_right_hypotenuse',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 165, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 150, y: 165, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 330, y: 165, labelDx: 14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 185, y: 92, labelDx: -12, labelDy: -12 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#0f172a', label: '١٠ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#0f172a', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#0f172a', label: '٨ سم' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', style: 'dashed', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, style: 'dashed', color: '#1d4ed8' }],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'orthocenter_acute_altitudes',
    titleAr: 'ملتقى ارتفاعات المثلث الحاد',
    titleEn: 'Orthocenter & Triangle Altitudes',
    gradeBand: 'secondary',
    category: 'مثلثات متقدمة',
    descAr: 'تلاقي الارتفاعات الثلاثة الساقطة من رؤوس المثلث في نقطة واحدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'orthocenter_acute_altitudes',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 225, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 365, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 225, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 292, y: 141, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 162, y: 163, labelDx: -14, labelDy: -6 },
        { id: 'pH', label: 'م', x: 225, y: 163, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 'h1', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
        { id: 'h2', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#1d4ed8' },
        { id: 'h3', fromId: 'pC', toId: 'pF', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'r1', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'r2', aId: 'pB', vertexId: 'pE', cId: 'pA', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'incircle_right_triangle_radius',
    titleAr: 'الدائرة الداخلة للمثلث القائم (نق)',
    titleEn: 'Incircle of Right Triangle (Inradius)',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'حساب نصف قطر الدائرة الداخلة للمثلث القائم ٦-٨-١٠ سم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'incircle_right_triangle_radius',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 140, y: 80, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 140, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 340, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pI', label: 'م', x: 190, y: 180, labelDx: 10, labelDy: -10 },
        { id: 'pT', label: '', x: 190, y: 230, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٠ سم' },
        { id: 'sIT', fromId: 'pI', toId: 'pT', style: 'dashed', color: '#1d4ed8', label: 'نق' },
      ],
      circles: [{ id: 'c1', centerId: 'pI', radius: 50, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' }],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angT', aId: 'pI', vertexId: 'pT', cId: 'pC', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'nine_point_euler_line',
    titleAr: 'مستقيم أويلر في المثلث',
    titleEn: 'Euler Line (O - G - H)',
    gradeBand: 'secondary',
    category: 'مثلثات متقدمة',
    descAr: 'وقوع مركز الدائرة الخارجة والمركز الهندسي وملتقى الارتفاعات على استقامة واحدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'nine_point_euler_line',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 190, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 365, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pO', label: 'م', x: 240, y: 175, labelDx: 12, labelDy: 14 },
        { id: 'pG', label: 'ن', x: 223, y: 177, labelDx: 0, labelDy: -14 },
        { id: 'pH', label: 'هـ', x: 190, y: 181, labelDx: -14, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 'eul', fromId: 'pH', toId: 'pO', color: '#dc2626', arrowStart: true, arrowEnd: true },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.03)' }],
      labels: [{ id: 'l1', x: 240, y: 270, text: 'م ن : ن هـ = ١ : ٢', color: '#dc2626' }],
    }),
  },
  {
    key: 'varignon_quad_midpoints',
    titleAr: 'نظرية منتصفات أضلاع الرباعي (متوازي أضلاع)',
    titleEn: 'Varignon Parallelogram of Midpoints',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'الشكل الناتج من توصيل منتصفات أضلاع أي شكل رباعي يكون متوازي أضلاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'varignon_quad_midpoints',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 135, y: 65, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 335, y: 78, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 370, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 105, y: 240, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'س', x: 235, y: 72, labelDx: 0, labelDy: -14 },
        { id: 'pF', label: 'ص', x: 353, y: 152, labelDx: 14, labelDy: 0 },
        { id: 'pG', label: 'ع', x: 238, y: 233, labelDx: 0, labelDy: 16 },
        { id: 'pH', label: 'ل', x: 120, y: 153, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 'q1', fromId: 'pA', toId: 'pB' },
        { id: 'q2', fromId: 'pB', toId: 'pC' },
        { id: 'q3', fromId: 'pC', toId: 'pD' },
        { id: 'q4', fromId: 'pD', toId: 'pA' },
        { id: 'v1', fromId: 'pE', toId: 'pF', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'v2', fromId: 'pF', toId: 'pG', color: '#1d4ed8', parallelArrows: 2 },
        { id: 'v3', fromId: 'pG', toId: 'pH', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'v4', fromId: 'pH', toId: 'pE', color: '#1d4ed8', parallelArrows: 2 },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pE', 'pF', 'pG', 'pH'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'ptolemy_cyclic_diagonals',
    titleAr: 'نظرية بطليموس في الرباعي الدائري',
    titleEn: 'Ptolemy Theorem on Cyclic Quadrilateral',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'حاصل ضرب القطرين يساوي مجموع حاصلي ضرب كل ضلعين متقابلين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'ptolemy_cyclic_diagonals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 185, y: 66, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 326, y: 102, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 300, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 144, y: 175, labelDx: -16, labelDy: 4 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pD' },
        { id: 's4', fromId: 'pD', toId: 'pA' },
        { id: 'd1', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
        { id: 'd2', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#dc2626' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'menelaus_transversal_triangle',
    titleAr: 'قاطع مستقيم لأضلاع مثلث (مينلاوس)',
    titleEn: 'Transversal Cutting Triangle & Extension',
    gradeBand: 'secondary',
    category: 'مثلثات متقدمة',
    descAr: 'مستقيم يقطع ضلعين وامتداد الضلع الثالث لتطبيق تناسب الأجزاء',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'menelaus_transversal_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 295, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pF', label: 'س', x: 405, y: 225, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 160, y: 143, labelDx: -14, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 263, y: 167, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 'ext', fromId: 'pC', toId: 'pF', style: 'dashed', color: '#475569' },
        { id: 'trv', fromId: 'pD', toId: 'pF', color: '#1d4ed8', arrowStart: true, arrowEnd: true },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'ceva_concurrent_cevians',
    titleAr: 'مستقيمات متلاقية في نقطة داخل المثلث (سيفا)',
    titleEn: 'Concurrent Cevians inside Triangle',
    gradeBand: 'secondary',
    category: 'مثلثات متقدمة',
    descAr: 'ثلاثة مستقيمات واصلة من الرؤوس إلى الأضلاع المقابلة متلاقية في نقطة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'ceva_concurrent_cevians',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 230, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 365, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 255, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 305, y: 155, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 170, y: 148, labelDx: -14, labelDy: -6 },
        { id: 'pP', label: 'م', x: 245, y: 172, labelDx: 10, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pA' },
        { id: 'c1', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
        { id: 'c2', fromId: 'pB', toId: 'pE', color: '#1d4ed8' },
        { id: 'c3', fromId: 'pC', toId: 'pF', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'radical_axis_intersecting_circles',
    titleAr: 'دائرتان متقاطعتان والوتر المشترك العمودي',
    titleEn: 'Intersecting Circles & Common Chord Axis',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'خط المركزين عمودي على الوتر المشترك وينصفه تماماً',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'radical_axis_intersecting_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 150, labelDx: -12, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 295, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 240, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 240, y: 222, labelDx: 0, labelDy: 16 },
        { id: 'pH', label: 'جـ', x: 240, y: 150, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', color: '#0f172a' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 90 },
        { id: 'c2', centerId: 'pN', radius: 90 },
      ],
      angles: [{ id: 'r1', aId: 'pA', vertexId: 'pH', cId: 'pN', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'common_internal_tangent',
    titleAr: 'المماس المشترك الداخلي لدائرتين متباعدتين',
    titleEn: 'Common Internal Tangent to Two Circles',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'مماس يمر بين دائرتين متباعدتين عمودياً على نصفي القطرين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'common_internal_tangent',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 135, y: 150, labelDx: -12, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 350, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pT1', label: 'أ', x: 185, y: 112, labelDx: 6, labelDy: -14 },
        { id: 'pT2', label: 'ب', x: 310, y: 181, labelDx: -6, labelDy: 16 },
        { id: 'pX', label: 'جـ', x: 256, y: 150, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', style: 'dashed', color: '#475569' },
        { id: 'sTan', fromId: 'pT1', toId: 'pT2', color: '#1d4ed8', arrowStart: true, arrowEnd: true },
        { id: 'r1', fromId: 'pM', toId: 'pT1', style: 'dashed', label: 'نق₁' },
        { id: 'r2', fromId: 'pN', toId: 'pT2', style: 'dashed', label: 'نق₂' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 63 },
        { id: 'c2', centerId: 'pN', radius: 50 },
      ],
      angles: [
        { id: 'a1', aId: 'pM', vertexId: 'pT1', cId: 'pT2', isRight: true },
        { id: 'a2', aId: 'pN', vertexId: 'pT2', cId: 'pT1', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_chord_bisect_angle',
    titleAr: 'تنصيف القوس والوتر بالقطر العمودي',
    titleEn: 'Perpendicular Diameter Bisecting Chord & Arc',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'المستقيم المار بالمركز وعمودياً على الوتر ينصف الوتر والقوس المقابل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_chord_bisect_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 152, y: 205, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 328, y: 205, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 240, y: 205, labelDx: 12, labelDy: 14 },
        { id: 'pE', label: 'جـ', x: 240, y: 254, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pE', style: 'dashed', color: '#1d4ed8' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٥ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 104 }],
      angles: [{ id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'inscribed_angles_same_arc',
    titleAr: 'الزوايا المحيطية المشتركة في نفس القوس',
    titleEn: 'Inscribed Angles Subtending Same Arc',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'جميع الزوايا المحيطية التي تحصر نفس القوس متساوية في القياس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_angles_same_arc',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 162, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 318, y: 215, labelDx: 14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 175, y: 72, labelDx: -12, labelDy: -12 },
        { id: 'pD', label: 'د', x: 305, y: 72, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'cA', fromId: 'pC', toId: 'pA', color: '#1d4ed8' },
        { id: 'cB', fromId: 'pC', toId: 'pB', color: '#1d4ed8' },
        { id: 'dA', fromId: 'pD', toId: 'pA', color: '#0f172a' },
        { id: 'dB', fromId: 'pD', toId: 'pB', color: '#0f172a' },
      ],
      circles: [{ id: 'cir', centerId: 'pM', radius: 102 }],
      angles: [
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٨°', color: '#1d4ed8' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pB', label: 'س°', color: '#dc2626' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'cyclic_square_inscribed',
    titleAr: 'مربع مرسوم داخل دائرة',
    titleEn: 'Square Inscribed in Circle',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'قطر المربع يساوي قطر الدائرة المحيطة لحساب المنطقة المظللة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_square_inscribed',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 340, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 250, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 140, y: 150, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 's2', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 's4', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'diag', fromId: 'pD', toId: 'pB', style: 'dashed', color: '#1d4ed8', label: '١٤ سم' },
      ],
      circles: [{ id: 'cir', centerId: 'pM', radius: 100, fillColor: 'rgba(29, 78, 216, 0.08)' }],
      angles: [{ id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: '#ffffff' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_incircle_circumcircle_ratio',
    titleAr: 'الدائرتان الداخلة والخارجة لمثلث متساوي الأضلاع',
    titleEn: 'Concentric Incircle & Circumcircle of Equilateral Triangle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'نسبة نصف قطر الدائرة الخارجة إلى الداخلة في المثلث المتساوي الأضلاع ٢ : ١',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_incircle_circumcircle_ratio',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 165, labelDx: 12, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 220, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 335, y: 220, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 240, y: 220, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 's2', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'alt', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [
        { id: 'cOut', centerId: 'pM', radius: 110, style: 'dashed', color: '#1d4ed8' },
        { id: 'cIn', centerId: 'pM', radius: 55, color: '#059669' },
      ],
      angles: [{ id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'shaded_annulus_sector',
    titleAr: 'مساحة جزء من حلقة دائرية (زاوية ٩٠°)',
    titleEn: 'Shaded Quadrant of Annulus',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'حساب مساحة ربع الحلقة المحصورة بين دائرتين متحدتي المركز',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_annulus_sector',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 345, y: 150, labelDx: 14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 240, y: 45, labelDx: -10, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 300, y: 150, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 240, y: 90, labelDx: -14, labelDy: 0 },
        { id: 'pQ1', label: '', x: 332, y: 98, hidden: true },
        { id: 'pQ2', label: '', x: 292, y: 58, hidden: true },
        { id: 'pQ3', label: '', x: 282, y: 108, hidden: true },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٧ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed', label: '٤ سم' },
      ],
      circles: [
        { id: 'cOut', centerId: 'pM', radius: 105 },
        { id: 'cIn', centerId: 'pM', radius: 60 },
      ],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [
        {
          id: 'f1',
          pointIds: ['pC', 'pA', 'pQ1', 'pQ2', 'pB', 'pD', 'pQ3'],
          fillColor: 'rgba(29, 78, 216, 0.20)',
        },
      ],
      labels: [],
    }),
  },
  // --- Shaded Areas & Puzzles (2 more) ---
  {
    key: 'shaded_crescent_lune',
    titleAr: 'مساحة منطقة هلالية بين دائرتين',
    titleEn: 'Shaded Crescent Area Between Two Circles',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'دائرة صغيرة مرسومة داخل دائرة كبرى مماسة لها من الداخل لحساب المساحة المظللة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_crescent_lune',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 205, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 135, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 345, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [{ id: 'sAB', fromId: 'pA', toId: 'pB', style: 'dashed', label: '١٤ سم' }],
      circles: [
        { id: 'cOut', centerId: 'pM', radius: 105, fillColor: 'rgba(29, 78, 216, 0.16)' },
        { id: 'cIn', centerId: 'pN', radius: 70, fillColor: '#ffffff' },
      ],
      angles: [],
      fills: [],
      labels: [{ id: 'l1', x: 205, y: 195, text: 'نق الصغيرة = ٤ سم', color: '#0f172a' }],
    }),
  },
  {
    key: 'shaded_triangle_in_semicircle',
    titleAr: 'مساحة المظلل خارج المثلث القائم في نصف الدائرة',
    titleEn: 'Shaded Semicircle Minus Right Triangle',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'نصف دائرة مرسوم بداخلها مثلث قائم الزاوية لإيجاد مساحة الجزء المظلل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_triangle_in_semicircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 200, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 135, y: 200, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 345, y: 200, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 198, y: 104, labelDx: -12, labelDy: -12 },
        { id: 'pArc1', label: '', x: 142, y: 162, hidden: true },
        { id: 'pArc2', label: '', x: 164, y: 128, hidden: true },
        { id: 'pArc3', label: '', x: 240, y: 95, hidden: true },
        { id: 'pArc4', label: '', x: 302, y: 115, hidden: true },
        { id: 'pArc5', label: '', x: 338, y: 160, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'a1', fromId: 'pA', toId: 'pArc1', color: '#0f172a' },
        { id: 'a2', fromId: 'pArc1', toId: 'pArc2', color: '#0f172a' },
        { id: 'a3', fromId: 'pArc2', toId: 'pC', color: '#0f172a' },
        { id: 'a4', fromId: 'pC', toId: 'pArc3', color: '#0f172a' },
        { id: 'a5', fromId: 'pArc3', toId: 'pArc4', color: '#0f172a' },
        { id: 'a6', fromId: 'pArc4', toId: 'pArc5', color: '#0f172a' },
        { id: 'a7', fromId: 'pArc5', toId: 'pB', color: '#0f172a' },
      ],
      circles: [],
      angles: [{ id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true }],
      fills: [
        { id: 'fSemi', pointIds: ['pA', 'pArc1', 'pArc2', 'pC', 'pArc3', 'pArc4', 'pArc5', 'pB'], fillColor: 'rgba(29, 78, 216, 0.16)' },
        { id: 'fTri', pointIds: ['pA', 'pC', 'pB'], fillColor: '#ffffff' },
      ],
      labels: [],
    }),
  },
  // --- Pure Euclidean Plane Geometry Extended Collection: Batch A (28) ---
  {
    key: 'parallel_m_angle_bend',
    titleAr: 'المستقيمان المتوازيان والزاوية المنكسرة (حرف M)',
    titleEn: 'Parallel Lines & M-Shape Interior Angle',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'شعاعان متوازيان يجمعهما انكسار لحساب الزاوية الوسطى بجمع الزاويتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_m_angle_bend',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? '°' : '°',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 70, labelDx: -12, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 355, y: 70, labelDx: 14, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 225, y: 150, labelDx: 18, labelDy: 4 },
        { id: 'pC', label: 'جـ', x: 95, y: 230, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 355, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pB', toId: 'pA', arrowStart: true, arrowEnd: true, ticks: 1 },
        { id: 's2', fromId: 'pD', toId: 'pC', arrowStart: true, arrowEnd: true, ticks: 1 },
        { id: 's3', fromId: 'pA', toId: 'pE', color: '#1d4ed8' },
        { id: 's4', fromId: 'pC', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pE', label: '٣٨°' },
        { id: 'angC', aId: 'pD', vertexId: 'pC', cId: 'pE', label: '٤٧°' },
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pC', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_zigzag_multi_bend',
    titleAr: 'التوازي المتعدد والزوايا المتناوبة (المسار المتكسر)',
    titleEn: 'Parallel Lines Zigzag Alternating Angles',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'مستقيمان متوازيان بينهما أكثر من انكسار لحساب مجموع الزوايا المتناظرة الاتجاه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_zigzag_multi_bend',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 90, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 390, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 245, y: 120, labelDx: 14, labelDy: -6 },
        { id: 'pD', label: 'د', x: 165, y: 175, labelDx: -16, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 270, y: 240, labelDx: 0, labelDy: 16 },
        { id: 'pF', label: 'و', x: 90, y: 240, labelDx: -12, labelDy: 14 },
        { id: 'pG', label: 'ز', x: 390, y: 240, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'top', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, ticks: 1 },
        { id: 'bot', fromId: 'pF', toId: 'pG', arrowStart: true, arrowEnd: true, ticks: 1 },
        { id: 'z1', fromId: 'pB', toId: 'pC', color: '#1d4ed8' },
        { id: 'z2', fromId: 'pC', toId: 'pD', color: '#1d4ed8' },
        { id: 'z3', fromId: 'pD', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٣٢°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '٨٥°', color: '#1d4ed8' },
        { id: 'angD', aId: 'pC', vertexId: 'pD', cId: 'pE', label: 'س°', color: '#1d4ed8' },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pG', label: '٤٠°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_cointerior_bisectors',
    titleAr: 'منصفا الزاويتين الداخلتين بين متوازيين (٩٠°)',
    titleEn: 'Perpendicular Bisectors of Co-Interior Angles',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'المنصفان لزاويتين متداخلتين في جهة واحدة من القاطع يتقاطعان بزاوية قائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_cointerior_bisectors',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 65, labelDx: -12, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 385, y: 65, labelDx: 12, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 95, y: 235, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 385, y: 235, labelDx: 12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 175, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pF', label: 'و', x: 145, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pM', label: 'م', x: 245, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, ticks: 1 },
        { id: 's2', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, ticks: 1 },
        { id: 'tr', fromId: 'pE', toId: 'pF', color: '#0f172a' },
        { id: 'b1', fromId: 'pE', toId: 'pM', color: '#1d4ed8' },
        { id: 'b2', fromId: 'pF', toId: 'pM', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angM', aId: 'pE', vertexId: 'pM', cId: 'pF', isRight: true, color: '#1d4ed8' },
        { id: 'ang1', aId: 'pB', vertexId: 'pE', cId: 'pM', label: '•' },
        { id: 'ang2', aId: 'pM', vertexId: 'pE', cId: 'pF', label: '•' },
        { id: 'ang3', aId: 'pE', vertexId: 'pF', cId: 'pM', label: '×' },
        { id: 'ang4', aId: 'pM', vertexId: 'pF', cId: 'pD', label: '×' },
      ],
      fills: [{ id: 'f1', pointIds: ['pE', 'pM', 'pF'], fillColor: 'rgba(29, 78, 216, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'adjacent_angle_algebra_ray',
    titleAr: 'شعاعان على خط مستقيم (تعيين قيمة المجهول)',
    titleEn: 'Linear Pair Multiple Rays Angle Sum',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'زاويتان أو ثلاث زوايا متجاورة على مستقيم مجموع قياساتها ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'adjacent_angle_algebra_ray',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 75, y: 220, labelDx: -12, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 240, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 405, y: 220, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 165, y: 80, labelDx: -12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 345, y: 95, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'base', fromId: 'pA', toId: 'pC', arrowStart: true, arrowEnd: true },
        { id: 'r1', fromId: 'pB', toId: 'pD', arrowEnd: true, color: '#1d4ed8' },
        { id: 'r2', fromId: 'pB', toId: 'pE', arrowEnd: true, color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pB', cId: 'pD', label: '٢س°' },
        { id: 'a2', aId: 'pD', vertexId: 'pB', cId: 'pE', label: '٧٠°', color: '#1d4ed8' },
        { id: 'a3', aId: 'pE', vertexId: 'pB', cId: 'pC', label: 'س + ٢٠°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'angles_around_point_algebra',
    titleAr: 'زوايا متجمعة حول نقطة (مجموعها ٣٦٠°)',
    titleEn: 'Angles Around a Point Equation',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'أربعة أشعة خارجة من نقطة م مع زاوية قائمة وزاوية مجهولة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angles_around_point_algebra',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 14, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 390, y: 150, labelDx: 12, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 240, y: 40, labelDx: 0, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 100, y: 95, labelDx: -14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 195, y: 265, labelDx: -12, labelDy: 14 },
      ],
      segments: [
        { id: 'rA', fromId: 'pM', toId: 'pA', arrowEnd: true },
        { id: 'rB', fromId: 'pM', toId: 'pB', arrowEnd: true },
        { id: 'rC', fromId: 'pM', toId: 'pC', arrowEnd: true, color: '#1d4ed8' },
        { id: 'rD', fromId: 'pM', toId: 'pD', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true },
        { id: 'a2', aId: 'pB', vertexId: 'pM', cId: 'pC', label: '٧٥°' },
        { id: 'a3', aId: 'pC', vertexId: 'pM', cId: 'pD', label: '١١٠°' },
        { id: 'a4', aId: 'pD', vertexId: 'pM', cId: 'pA', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_rhs',
    titleAr: 'تطابق مثلثين قائمي الزاوية (وتر وضلع - RHS)',
    titleEn: 'Right Triangle Congruence (Hypotenuse-Leg)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'مثلثان قائمان يشتركان في الضلع أ د ويتساوى وتراهما لإثبات التطابق',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_rhs',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1, label: '١٠ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٦ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pA', vertexId: 'pD', cId: 'pB', isRight: true },
        { id: 'ang2', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(29, 78, 216, 0.06)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_sss',
    titleAr: 'تطابق مثلثين بثلاثة أضلاع (ض.ض.ض - SSS)',
    titleEn: 'Triangle Congruence by Three Sides (SSS)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'طائرة ورقية من مثلثين متطابقين بثلاثة أضلاع لإثبات تنصيف الزاوية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_sss',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 385, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 215, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 215, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١١٠°' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'congruent_butterfly_vertical',
    titleAr: 'تطابق مثلثين متقابلين بالرأس (تقاطع قطعتين)',
    titleEn: 'Congruent Vertical Triangles (SAS)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'قطعتان تتقاطعان في م بحيث تنصف كل منهما الأخرى لإثبات تطابق المثلثين والتوازي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_butterfly_vertical',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 110, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 370, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 370, y: 225, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8', label: '؟' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1 },
        { id: 'sMD', fromId: 'pM', toId: 'pD', ticks: 1 },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 2 },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 2 },
      ],
      circles: [],
      angles: [{ id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pM', label: '٥٥°' }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(15, 23, 42, 0.05)' },
        { id: 'f2', pointIds: ['pM', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'medial_triangle_four_congruent',
    titleAr: 'المثلث الأوسط وتقسيم المثلث لأربعة مثلثات متطابقة',
    titleEn: 'Medial Triangle & 4 Congruent Subtriangles',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'توصيل منتصفات أضلاع المثلث يقسمه إلى ٤ مثلثات متطابقة مساحة كل منها ربع الكلي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'medial_triangle_four_congruent',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 248, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 385, y: 248, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 168, y: 148, labelDx: -16, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 312, y: 148, labelDx: 16, labelDy: -4 },
        { id: 'pF', label: 'و', x: 240, y: 248, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sBF', fromId: 'pB', toId: 'pF', ticks: 3 },
        { id: 'sFC', fromId: 'pF', toId: 'pC', ticks: 3 },
        { id: 'mDE', fromId: 'pD', toId: 'pE', color: '#1d4ed8' },
        { id: 'mEF', fromId: 'pE', toId: 'pF', color: '#1d4ed8' },
        { id: 'mFD', fromId: 'pF', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.14)' }],
      labels: [],
    }),
  },
  {
    key: 'double_isosceles_angle_chase',
    titleAr: 'مثلثان متساويا الساقين متجاوران (تتبع الزوايا)',
    titleEn: 'Adjacent Double Isosceles Angle Chase',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ د = د ب = ب جـ لإيجاد زاوية القاعدة أو الزاوية الخارجة بالتدرج',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'double_isosceles_angle_chase',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 90, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 255, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 390, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 225, y: 78, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1, color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '٣٢°' },
        { id: 'angC', aId: 'pD', vertexId: 'pC', cId: 'pB', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_bisector_parallel_base',
    titleAr: 'منصف الزاوية الخارجة عن رأس متساوي الساقين يوازي القاعدة',
    titleEn: 'Exterior Vertex Bisector Parallel to Base',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ ب = أ جـ وشعاع أ هـ ينصف الزاوية الخارجة د أ جـ فيوازي القاعدة ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_bisector_parallel_base',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 235, labelDx: 12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 200, y: 110, labelDx: -14, labelDy: -6 },
        { id: 'pD', label: 'د', x: 268, y: 20, labelDx: 14, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 375, y: 110, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sBA', fromId: 'pB', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', arrowEnd: true, style: 'dashed' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pD', vertexId: 'pA', cId: 'pE', label: '•', color: '#1d4ed8' },
        { id: 'a2', aId: 'pE', vertexId: 'pA', cId: 'pC', label: '•', color: '#1d4ed8' },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٥٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_viviani_distances',
    titleAr: 'مبرهنة فيفياني (مجموع الأعمدة داخل متساوي الأضلاع)',
    titleEn: "Viviani's Theorem in Equilateral Triangle",
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'نقطة م داخل مثلث متساوي الأضلاع مجموع أبعادها العمودية عن الأضلاع ثابت ويساوي الارتفاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_viviani_distances',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 40, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 118, y: 251, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 362, y: 251, labelDx: 14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 225, y: 178, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 225, y: 251, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 170, y: 147, labelDx: -14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 294, y: 138, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'd1', fromId: 'pM', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: '٣' },
        { id: 'd2', fromId: 'pM', toId: 'pE', style: 'dashed', color: '#1d4ed8', label: '٤' },
        { id: 'd3', fromId: 'pM', toId: 'pF', style: 'dashed', color: '#1d4ed8', label: '٥' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pA', isRight: true },
        { id: 'angF', aId: 'pM', vertexId: 'pF', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_attached_square_angle',
    titleAr: 'مثلث متساوي الأضلاع داخل أو على ضلع مربع',
    titleEn: 'Equilateral Triangle Inscribed on Square Side',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'أ ب جـ د مربع والمثلث هـ ب جـ متساوي الأضلاع لإيجاد قياس زاوية أ هـ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_attached_square_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 55, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 335, y: 55, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 335, y: 245, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 145, y: 245, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 240, y: 80, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 's2', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pB', ticks: 1 },
        { id: 's4', fromId: 'pB', toId: 'pA', ticks: 1 },
        { id: 'e1', fromId: 'pB', toId: 'pE', ticks: 1, color: '#1d4ed8' },
        { id: 'e2', fromId: 'pC', toId: 'pE', ticks: 1, color: '#1d4ed8' },
        { id: 'e3', fromId: 'pA', toId: 'pE', style: 'dashed' },
        { id: 'e4', fromId: 'pD', toId: 'pE', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pD', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pE', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'napoleon_outer_equilaterals',
    titleAr: 'مثلثان متساويا الأضلاع على ضلعي مثلث (تطابق س.ز.س)',
    titleEn: 'Equilateral Triangles Constructed on Triangle Sides',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'إنشاء مثلثين متساويي الأضلاع خارجياً على ضلعي مثلث وتساوي القطعتين الواصلتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'napoleon_outer_equilaterals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 120, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 165, y: 235, labelDx: -12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 325, y: 235, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 103, y: 112, labelDx: -14, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 382, y: 105, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 2 },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'd1', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'd2', fromId: 'pB', toId: 'pD', ticks: 1 },
        { id: 'e1', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'e2', fromId: 'pC', toId: 'pE', ticks: 2 },
        { id: 'x1', fromId: 'pD', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
        { id: 'x2', fromId: 'pE', toId: 'pB', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(15, 23, 42, 0.05)' },
        { id: 'f2', pointIds: ['pA', 'pC', 'pE'], fillColor: 'rgba(29, 78, 216, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_median_30_60',
    titleAr: 'المثلث القائم ٣٠°-٦٠° مع المتوسط الخارج من القائمة',
    titleEn: 'Right Triangle 30-60 Median to Hypotenuse',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'يتكون مثلث متساوي الأضلاع عند توصيل رأس القائمة بمنتصف الوتر في المثلث الثلاثيني الستيني',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_median_30_60',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 55, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 145, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 405, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 275, y: 145, labelDx: 14, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_incircle_tangent_segments',
    titleAr: 'المثلث والدائرة الداخلة وتساوي قطع المماس',
    titleEn: 'Triangle Incircle Equal Tangent Segments',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'دائرة تمس أضلاع المثلث في د، هـ، و لتطبيق تساوي القطع المماسة من كل رأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_incircle_tangent_segments',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 360, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 215, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pI', label: 'م', x: 222, y: 170, labelDx: 10, labelDy: -6 },
        { id: 'pD', label: 'د', x: 222, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 165, y: 150, labelDx: -14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 277, y: 136, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٠ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', label: '٨ سم' },
        { id: 'r1', fromId: 'pI', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [{ id: 'cIn', centerId: 'pI', radius: 65, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.05)' }],
      angles: [{ id: 'angD', aId: 'pI', vertexId: 'pD', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'stewart_cevian_triangle',
    titleAr: 'القطعة القاطعة في المثلث (تقسيم القاعدة م : ن)',
    titleEn: "Triangle Cevian & Stewart's Theorem",
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'قطعة أ د تقسم القاعدة ب جـ إلى جزأين معلومي الطول لإيجاد طول القطعة أو نسبة المساحتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'stewart_cevian_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 215, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 205, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 385, y: 235, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٦ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', label: 'د = ؟' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(29, 78, 216, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'simson_line_pedal_triangle',
    titleAr: 'مستقيم سيمسون (استقامة المساقط العمودية)',
    titleEn: 'Simson Line of Circumcircle Point',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'المساقط العمودية من نقطة على الدائرة الخارجة نحو أضلاع المثلث تقع على استقامة واحدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'simson_line_pedal_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 225, y: 46, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 194, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 335, y: 194, labelDx: 14, labelDy: 10 },
        { id: 'pP', label: 'ن', x: 315, y: 78, labelDx: 14, labelDy: -10 },
        { id: 'pX', label: 'س', x: 175, y: 140, labelDx: -14, labelDy: -6 },
        { id: 'pY', label: 'ص', x: 315, y: 194, labelDx: 0, labelDy: 16 },
        { id: 'pZ', label: 'ع', x: 270, y: 112, labelDx: -12, labelDy: -8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sim', fromId: 'pX', toId: 'pY', color: '#1d4ed8' },
        { id: 'p1', fromId: 'pP', toId: 'pX', style: 'dashed', color: '#64748b' },
        { id: 'p2', fromId: 'pP', toId: 'pY', style: 'dashed', color: '#64748b' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 105, color: '#475569' }],
      angles: [{ id: 'angY', aId: 'pP', vertexId: 'pY', cId: 'pB', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'concave_arrowhead_dart',
    titleAr: 'الرباعي المقعر (رأس السهم) ومجموع الزوايا الثلاث',
    titleEn: 'Concave Dart Quadrilateral Angle Sum',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'في الشكل المقعر أ ب جـ د تكون الزاوية المنعكسة أو الخارجية ب جـ تساوي مجموع الثلاث زوايا',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'concave_arrowhead_dart',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 245, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 375, y: 245, labelDx: 14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 240, y: 165, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٤٢°' },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٣٥°' },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٣٨°' },
        { id: 'aC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' }],
      labels: [],
    }),
  },
  {
    key: 'rectangle_folded_corner',
    titleAr: 'طي ركن مستطيل وتطابق المثلثين',
    titleEn: 'Folded Rectangle Corner Congruence',
    gradeBand: 'secondary',
    category: 'مضلعات ومساحات',
    descAr: 'ورقة مستطيلة طُوي ركنها بحيث ينطبق الرأس جـ على الضلع المقابل لإيجاد زاوية أو طول',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rectangle_folded_corner',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 65, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 375, y: 65, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 255, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pF', label: 'و', x: 375, y: 170, labelDx: 16, labelDy: 0 },
        { id: 'pC1', label: "جـ'", x: 285, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
        { id: 'sED', fromId: 'pE', toId: 'pD', style: 'dashed', color: '#94a3b8' },
        { id: 'sDF', fromId: 'pD', toId: 'pF', style: 'dashed', color: '#94a3b8' },
        { id: 'sFC', fromId: 'pF', toId: 'pC' },
        { id: 'sCB', fromId: 'pC', toId: 'pB' },
        { id: 'sBA', fromId: 'pB', toId: 'pA' },
        { id: 'fold', fromId: 'pE', toId: 'pF', color: '#1d4ed8' },
        { id: 'f1', fromId: 'pE', toId: 'pC1', color: '#1d4ed8' },
        { id: 'f2', fromId: 'pF', toId: 'pC1', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angC1', aId: 'pE', vertexId: 'pC1', cId: 'pF', isRight: true, color: '#1d4ed8' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'fillFold', pointIds: ['pE', 'pF', 'pC1'], fillColor: 'rgba(29, 78, 216, 0.12)' }],
      labels: [],
    }),
  },
  {
    key: 'rhombus_altitude_perimeter',
    titleAr: 'المعين وارتفاعه وحساب المساحة والمحيط',
    titleEn: 'Rhombus Side, Altitude & Area',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'معين ضلعه ١٠ سم وارتفاعه ٨ سم لحساب مساحته ومحيطه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_altitude_perimeter',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 375, y: 70, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 315, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pH', label: 'هـ', x: 165, y: 230, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 's2', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 's4', fromId: 'pB', toId: 'pA', ticks: 1 },
        { id: 'alt', fromId: 'pA', toId: 'pH', style: 'dashed', color: '#1d4ed8', label: '٨ سم' },
      ],
      circles: [],
      angles: [{ id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pC', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'right_trapezoid_pythagoras',
    titleAr: 'شبه المنحرف القائم وإنزال العمود (فيثاغورس)',
    titleEn: 'Right Trapezoid with Altitude Drop',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'إنزال عمود من الرأس د على القاعدة الكبرى لتحويله إلى مستطيل ومثلث قائم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_trapezoid_pythagoras',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 75, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 265, y: 75, labelDx: 10, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 375, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 110, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pH', label: 'هـ', x: 265, y: 230, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٦ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'alt', fromId: 'pD', toId: 'pH', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angH', aId: 'pD', vertexId: 'pH', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_diagonals_midpoints',
    titleAr: 'القطعة الواصلة بين منتصفي قطري شبه المنحرف',
    titleEn: 'Segment Joining Trapezoid Diagonal Midpoints',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'القطعة م ن توازي القاعدتين وطولها يساوي نصف الفرق بين القاعدتين المتوازيتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_diagonals_midpoints',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 160, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 320, y: 70, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 395, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 85, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 277, y: 152, labelDx: 14, labelDy: 0 },
        { id: 'pN', label: 'ن', x: 202, y: 152, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٦ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'dAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
        { id: 'dBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#64748b' },
        { id: 'mid', fromId: 'pN', toId: 'pM', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'square_diagonal_trisection',
    titleAr: 'المربع مع قطره وقطعة من منتصف الضلع (تشابه ١:٢)',
    titleEn: 'Square Diagonal & Midpoint Cevian Similarity',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'في المربع أ ب جـ د، نقطة هـ منتصف أ د يتقاطع ب هـ مع القطر أ جـ بنسبة ١ : ٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'square_diagonal_trisection',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 55, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 335, y: 55, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 335, y: 245, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 145, y: 245, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pM', label: 'م', x: 208, y: 118, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 1 },
        { id: 'sED', fromId: 'pE', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', label: '١٢ سم' },
        { id: 'sBA', fromId: 'pB', toId: 'pA' },
        { id: 'dAC', fromId: 'pA', toId: 'pC', color: '#0f172a' },
        { id: 'dBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pE', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'f2', pointIds: ['pB', 'pC', 'pM'], fillColor: 'rgba(15, 23, 42, 0.06)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'regular_pentagon_star_diagonals',
    titleAr: 'أقطار الخماسي المنتظم والزوايا الداخلية (١٠٨° و ٣٦°)',
    titleEn: 'Regular Pentagon Diagonals & 36° Angles',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'رسم قطرين في مضلع خماسي منتظم لحساب زوايا المثلثات المتساوية الساقين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_pentagon_star_diagonals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 42, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 342, y: 116, labelDx: 14, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 303, y: 237, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 177, y: 237, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 138, y: 116, labelDx: -14, labelDy: -4 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 's2', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 's4', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 's5', fromId: 'pE', toId: 'pA', ticks: 1 },
        { id: 'd1', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'd2', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١٠٨°' },
        { id: 'angTop', aId: 'pD', vertexId: 'pA', cId: 'pC', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_hexagon_short_long_diag',
    titleAr: 'القطر الأكبر والأصغر في السداسي المنتظم',
    titleEn: 'Regular Hexagon Short & Long Diagonals',
    gradeBand: 'secondary',
    category: 'مضلعات ومساحات',
    descAr: 'الربط بين طول الضلع ل والقطر الأصغر ل√٣ والقطر الأكبر ٢ل مع الزاوية القائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon_short_long_diag',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 55, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 295, y: 55, labelDx: 10, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 350, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 295, y: 245, labelDx: 10, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 185, y: 245, labelDx: -10, labelDy: 14 },
        { id: 'pF', label: 'و', x: 130, y: 150, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 's2', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 's4', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 's5', fromId: 'pE', toId: 'pF', ticks: 1 },
        { id: 's6', fromId: 'pF', toId: 'pA', ticks: 1 },
        { id: 'dLong', fromId: 'pA', toId: 'pD', color: '#0f172a', label: '١٢ سم' },
        { id: 'dShort', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: 'أ جـ = ؟' },
      ],
      circles: [],
      angles: [{ id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pD', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'star_pentagram_sum_180',
    titleAr: 'النجمة الخماسية ومجموع زوايا رؤوسها (١٨٠°)',
    titleEn: 'Pentagram Star Vertices Angle Sum (180°)',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'نجمة خماسية منتظمة أو عامة لإيجاد مجموع قياسات زوايا رؤوسها الخمسة باستخدام الزوايا الخارجة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'star_pentagram_sum_180',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 38, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 348, y: 118, labelDx: 14, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 308, y: 246, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 172, y: 246, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 132, y: 118, labelDx: -14, labelDy: -4 },
      ],
      segments: [
        { id: 'l1', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'l2', fromId: 'pC', toId: 'pE', color: '#1d4ed8' },
        { id: 'l3', fromId: 'pE', toId: 'pB', color: '#1d4ed8' },
        { id: 'l4', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
        { id: 'l5', fromId: 'pD', toId: 'pA', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pD', vertexId: 'pA', cId: 'pC', label: 'أ' },
        { id: 'aB', aId: 'pE', vertexId: 'pB', cId: 'pD', label: 'ب' },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pE', label: 'جـ' },
        { id: 'aD', aId: 'pB', vertexId: 'pD', cId: 'pA', label: 'د' },
        { id: 'aE', aId: 'pC', vertexId: 'pE', cId: 'pB', label: 'هـ' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'octagon_inscribed_in_square',
    titleAr: 'ثماني منتظم مقصوص من أركان مربع',
    titleEn: 'Regular Octagon Cut from Square Corners',
    gradeBand: 'secondary',
    category: 'مضلعات ومساحات',
    descAr: 'قص أربعة مثلثات قائمة متساوية الساقين من زوايا مربع لتكوين ثماني منتظم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'octagon_inscribed_in_square',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 's1', label: 'أ', x: 140, y: 50, labelDx: -12, labelDy: -10 },
        { id: 's2', label: 'ب', x: 340, y: 50, labelDx: 12, labelDy: -10 },
        { id: 's3', label: 'جـ', x: 340, y: 250, labelDx: 12, labelDy: 12 },
        { id: 's4', label: 'د', x: 140, y: 250, labelDx: -12, labelDy: 12 },
        { id: 'o1', label: '', x: 199, y: 50, hidden: true },
        { id: 'o2', label: '', x: 281, y: 50, hidden: true },
        { id: 'o3', label: '', x: 340, y: 109, hidden: true },
        { id: 'o4', label: '', x: 340, y: 191, hidden: true },
        { id: 'o5', label: '', x: 281, y: 250, hidden: true },
        { id: 'o6', label: '', x: 199, y: 250, hidden: true },
        { id: 'o7', label: '', x: 140, y: 191, hidden: true },
        { id: 'o8', label: '', x: 140, y: 109, hidden: true },
      ],
      segments: [
        { id: 'sq1', fromId: 's1', toId: 's2', style: 'dashed', color: '#94a3b8' },
        { id: 'sq2', fromId: 's2', toId: 's3', style: 'dashed', color: '#94a3b8' },
        { id: 'sq3', fromId: 's3', toId: 's4', style: 'dashed', color: '#94a3b8' },
        { id: 'sq4', fromId: 's4', toId: 's1', style: 'dashed', color: '#94a3b8' },
        { id: 'e1', fromId: 'o1', toId: 'o2', color: '#1d4ed8' },
        { id: 'e2', fromId: 'o2', toId: 'o3', color: '#1d4ed8' },
        { id: 'e3', fromId: 'o3', toId: 'o4', color: '#1d4ed8' },
        { id: 'e4', fromId: 'o4', toId: 'o5', color: '#1d4ed8' },
        { id: 'e5', fromId: 'o5', toId: 'o6', color: '#1d4ed8' },
        { id: 'e6', fromId: 'o6', toId: 'o7', color: '#1d4ed8' },
        { id: 'e7', fromId: 'o7', toId: 'o8', color: '#1d4ed8' },
        { id: 'e8', fromId: 'o8', toId: 'o1', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [{ id: 'ang1', aId: 'o1', vertexId: 's1', cId: 'o8', isRight: true }],
      fills: [{ id: 'fOct', pointIds: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8'], fillColor: 'rgba(29, 78, 216, 0.10)' }],
      labels: [],
    }),
  },
  // --- Pure Euclidean Plane Geometry Extended Collection: Batch B1 (18 Circle & Tangent Theorems) ---
  {
    key: 'chord_chord_interior_angle',
    titleAr: 'زاوية تقاطع وترين داخل الدائرة (نصف مجموع القوسين)',
    titleEn: 'Interior Chord-Chord Intersection Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس زاوية تقاطع وترين داخل الدائرة يساوي نصف مجموع قياسي القوسين المقابلين لها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'chord_chord_interior_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 158, y: 80, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 328, y: 212, labelDx: 12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 315, y: 74, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 148, y: 204, labelDx: -14, labelDy: 10 },
        { id: 'pE', label: 'هـ', x: 245, y: 147, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 108, fillColor: 'rgba(29, 78, 216, 0.03)' }],
      angles: [{ id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pC', label: 'س°', color: '#1d4ed8' }],
      fills: [],
      labels: [
        { id: 'l1', x: 238, y: 32, text: 'ق(أ جـ) = ٨٠°', color: '#1d4ed8' },
        { id: 'l2', x: 238, y: 274, text: 'ق(ب د) = ٦٠°', color: '#0f172a' },
      ],
    }),
  },
  {
    key: 'secant_secant_exterior_angle',
    titleAr: 'زاوية تقاطع قاطعين خارج الدائرة (نصف الفرق)',
    titleEn: 'Exterior Secant-Secant Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية الخارجة عن تقاطع شعاعي قاطعين يساوي نصف الفرق بين القوسين المحصورين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'secant_secant_exterior_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 295, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 70, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 208, y: 108, labelDx: -6, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 375, y: 74, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 208, y: 192, labelDx: -6, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 375, y: 226, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'sEA', fromId: 'pE', toId: 'pA', color: '#0f172a' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pC', label: '٣٢°', color: '#1d4ed8' }],
      fills: [],
      labels: [
        { id: 'l1', x: 422, y: 150, text: 'أ جـ = ١١٠°', color: '#0f172a' },
        { id: 'l2', x: 165, y: 150, text: 'ب د = ؟', color: '#1d4ed8' },
      ],
    }),
  },
  {
    key: 'tangent_secant_exterior_angle',
    titleAr: 'زاوية تقاطع مماس وقاطع خارج الدائرة',
    titleEn: 'Exterior Tangent-Secant Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'مماس أ ب وقاطع أ د يلتقيان خارج الدائرة في أ لإيجاد الزاوية أو قياس القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_secant_exterior_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 295, y: 165, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 80, y: 70, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 295, y: 70, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 208, y: 158, labelDx: -12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 375, y: 215, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'tAB', fromId: 'pA', toId: 'pB', arrowEnd: true, color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'rMB', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#94a3b8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, fillColor: 'rgba(29, 78, 216, 0.02)' }],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٤٠°', color: '#1d4ed8' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pM', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_tangents_angle_chord',
    titleAr: 'مماسان من نقطة خارجية ووتر التماس (متساوي الساقين)',
    titleEn: 'Two External Tangents & Chord of Contact',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب، أ جـ مماسان للدائرة في ب، جـ يشكلان مع الوتر ب جـ مثلثاً متساوي الساقين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_tangents_angle_chord',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 295, y: 150, labelDx: 12, labelDy: 4 },
        { id: 'pA', label: 'أ', x: 85, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 250, y: 66, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 250, y: 234, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, color: '#1d4ed8' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1, color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'r1', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#64748b' },
        { id: 'r2', fromId: 'pM', toId: 'pC', style: 'dashed', color: '#64748b' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°', color: '#1d4ed8' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pM', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pM', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_inscribed_rhombus',
    titleAr: 'دائرة مرسومة داخل معين تمس أضلاعه الأربعة',
    titleEn: 'Circle Inscribed in a Rhombus',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'تقاطع قطري المعين هو مركز الدائرة الداخلة التي تمس الأضلاع الأربعة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_inscribed_rhombus',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 240, y: 42, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 85, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 258, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 395, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pH', label: 'هـ', x: 292, y: 78, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'dAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
        { id: 'dBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#64748b' },
        { id: 'rMH', fromId: 'pM', toId: 'pH', color: '#1d4ed8', label: 'نق' },
      ],
      circles: [{ id: 'cIn', centerId: 'pM', radius: 88, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.05)' }],
      angles: [
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pD', isRight: true },
        { id: 'angH', aId: 'pM', vertexId: 'pH', cId: 'pD', isRight: true, color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_inscribed_isosceles_trapezoid',
    titleAr: 'شبه منحرف متساوي الساقين محيط بدائرة',
    titleEn: 'Circumscribed Isosceles Trapezoid Around Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'الربط بين ارتفاع شبه المنحرف (٢ نق) وطول الساق المائل المساوي لمتوسط القاعدتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_inscribed_isosceles_trapezoid',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 175, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 305, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 365, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 115, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pT', label: 'هـ', x: 240, y: 60, labelDx: 0, labelDy: -12 },
        { id: 'pK', label: 'و', x: 240, y: 240, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٨ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'diam', fromId: 'pT', toId: 'pK', style: 'dashed', color: '#1d4ed8', label: '٢ نق = ؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.05)' }],
      angles: [{ id: 'angK', aId: 'pT', vertexId: 'pK', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'pitot_quadrilateral_incircle',
    titleAr: 'مبرهنة بيتوت (الرباعي المماس لدائرة من الخارج)',
    titleEn: "Pitot's Theorem Circumscribed Quadrilateral",
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'في أي شكل رباعي يمس دائرة من الخارج: مجموع كل ضلعين متقابلين متساوٍ (أ ب + جـ د = ب جـ + أ د)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pitot_quadrilateral_incircle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 145, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 350, y: 80, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 365, y: 245, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٩ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١١ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', color: '#1d4ed8', label: 'س = ؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 86, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.04)' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'three_mutually_tangent_circles',
    titleAr: 'ثلاث دوائر متماسة من الخارج مثنى مثنى',
    titleEn: 'Three Mutually Externally Tangent Circles',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'دوائر مراكزها م، ن، ك متماسة من الخارج لإيجاد أنصاف الأقطار ومحيط المثلث م ن ك',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'three_mutually_tangent_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 180, labelDx: -14, labelDy: 10 },
        { id: 'pN', label: 'ن', x: 305, y: 180, labelDx: 14, labelDy: 10 },
        { id: 'pK', label: 'ك', x: 235, y: 82, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', color: '#1d4ed8', label: '١٢ سم' },
        { id: 'sNK', fromId: 'pN', toId: 'pK', color: '#1d4ed8', label: '١٠ سم' },
        { id: 'sKM', fromId: 'pK', toId: 'pM', color: '#1d4ed8', label: '١١ سم' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 66, fillColor: 'rgba(15, 23, 42, 0.03)' },
        { id: 'c2', centerId: 'pN', radius: 54, fillColor: 'rgba(29, 78, 216, 0.04)' },
        { id: 'c3', centerId: 'pK', radius: 44, fillColor: 'rgba(15, 23, 42, 0.03)' },
      ],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_circles_internally_tangent_chord',
    titleAr: 'دائرتان متماستان من الداخل وخط المركزين',
    titleEn: 'Two Internally Tangent Circles & Common Tangent',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'البعد بين المركزين يساوي نق₁ - نق₂ وخط المركزين عمودي على المماس المشترك عند التماس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_internally_tangent_chord',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 210, y: 150, labelDx: -10, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 255, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 325, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pT1', label: '', x: 325, y: 45, hidden: true },
        { id: 'pT2', label: 'ل', x: 325, y: 255, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'cen', fromId: 'pM', toId: 'pA', color: '#1d4ed8', label: 'م ن = ٤' },
        { id: 'tan', fromId: 'pT1', toId: 'pT2', arrowStart: true, arrowEnd: true, color: '#0f172a' },
      ],
      circles: [
        { id: 'cBig', centerId: 'pM', radius: 115, fillColor: 'rgba(15, 23, 42, 0.02)' },
        { id: 'cSmall', centerId: 'pN', radius: 70, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.05)' },
      ],
      angles: [{ id: 'angA', aId: 'pM', vertexId: 'pA', cId: 'pT2', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'concentric_tangent_chord_ring',
    titleAr: 'وتر الدائرة الكبرى الماس للصغرى (حساب مساحة الحلقة)',
    titleEn: 'Chord of Outer Circle Tangent to Inner Concentric Circle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب وتر في الدائرة الكبرى طوله ١٦ سم ويمس الصغرى لإيجاد مساحة الحلقة الدائرية ط(نق₁² - نق₂²)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'concentric_tangent_chord_ring',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 240, y: 215, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 152, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 328, y: 215, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '١٦ سم' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed', label: 'نق₂' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: 'نق₁' },
      ],
      circles: [
        { id: 'cOut', centerId: 'pM', radius: 110, fillColor: 'rgba(29, 78, 216, 0.09)' },
        { id: 'cIn', centerId: 'pM', radius: 65, color: '#1d4ed8', fillColor: '#ffffff' },
      ],
      angles: [{ id: 'angC', aId: 'pM', vertexId: 'pC', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'butterfly_theorem_circle',
    titleAr: 'مبرهنة الفراشة في الدائرة (الأوتار المتقاطعة في المنتصف)',
    titleEn: 'Butterfly Theorem in Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'الوتر أ ب منتصفه م يمر به وتران جـ د وهـ و فتكون م س = م ص على أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'butterfly_theorem_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pO', label: 'م', x: 240, y: 145, labelDx: 12, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 132, y: 170, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 348, y: 170, labelDx: 14, labelDy: 0 },
        { id: 'pM', label: 'ن', x: 240, y: 170, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 185, y: 52, labelDx: -10, labelDy: -12 },
        { id: 'pD', label: 'د', x: 295, y: 244, labelDx: 10, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 298, y: 54, labelDx: 12, labelDy: -12 },
        { id: 'pF', label: 'و', x: 182, y: 242, labelDx: -12, labelDy: 12 },
        { id: 'pX', label: 'س', x: 192, y: 170, labelDx: -12, labelDy: -12 },
        { id: 'pY', label: 'ص', x: 288, y: 170, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#64748b' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#64748b' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', color: '#1d4ed8' },
        { id: 'sED', fromId: 'pE', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 112, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'excircle_escribed_triangle',
    titleAr: 'الدائرة الخارجة الماسة لضلع المثلث وامتدادي الضلعين',
    titleEn: 'Triangle Escribed Circle (Excircle)',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'دائرة تمس الضلع ب جـ من الخارج وامتدادي أ ب وأ جـ مع تساوي القطعتين من الرأس أ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'excircle_escribed_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 85, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 215, y: 105, labelDx: -6, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 215, y: 195, labelDx: -6, labelDy: 16 },
        { id: 'pD', label: 'د', x: 350, y: 58, labelDx: 10, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 350, y: 242, labelDx: 10, labelDy: 12 },
        { id: 'pO', label: 'م', x: 295, y: 150, labelDx: 10, labelDy: 0 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', arrowEnd: true, color: '#1d4ed8' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', arrowEnd: true, color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#0f172a' },
      ],
      circles: [{ id: 'cEx', centerId: 'pO', radius: 78, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.05)' }],
      angles: [],
      fills: [{ id: 'fTri', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'cyclic_quad_bisector_diagonal',
    titleAr: 'الرباعي الدائري وقطراه (الزوايا المحيطية على نفس القوس)',
    titleEn: 'Cyclic Quadrilateral Inscribed Angles on Same Arc',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'شكل رباعي مرسوم داخل دائرة مع قطريه لتوضيح تساوي الزوايا المرسومة على نفس القاعدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_bisector_diagonal',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 162, y: 74, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 318, y: 74, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 342, y: 196, labelDx: 14, labelDy: 8 },
        { id: 'pB', label: 'ب', x: 138, y: 196, labelDx: -14, labelDy: 8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'dAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'dBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 110, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٣٨°', color: '#1d4ed8' },
        { id: 'angD', aId: 'pB', vertexId: 'pD', cId: 'pC', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'brahmagupta_cyclic_perpendicular_diags',
    titleAr: 'مبرهنة براهماغوبتا (رباعي دائري قطراه متعامدان)',
    titleEn: "Brahmagupta's Theorem (Orthodiagonal Cyclic Quad)",
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'في الرباعي الدائري متعامد القطرين، العمود النازل من تقاطع القطرين على ضلع ينصف الضلع المقابل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'brahmagupta_cyclic_perpendicular_diags',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pO', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 215, y: 45, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 215, y: 255, labelDx: 0, labelDy: 16 },
        { id: 'pB', label: 'ب', x: 135, y: 175, labelDx: -14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 342, y: 175, labelDx: 14, labelDy: 0 },
        { id: 'pP', label: 'هـ', x: 215, y: 175, labelDx: -12, labelDy: 12 },
        { id: 'pH', label: 'ح', x: 215, y: 215, labelDx: 12, labelDy: 0 },
        { id: 'pM', label: 'س', x: 215, y: 110, labelDx: 12, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'dAC', fromId: 'pA', toId: 'pC', color: '#0f172a' },
        { id: 'dBD', fromId: 'pB', toId: 'pD', color: '#0f172a' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 108, fillColor: 'rgba(29, 78, 216, 0.03)' }],
      angles: [{ id: 'angP', aId: 'pA', vertexId: 'pP', cId: 'pD', isRight: true, color: '#1d4ed8' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_diameter_perpendicular_chord',
    titleAr: 'القطر العمودي على الوتر وتطبيق فيثاغورس (سهم القوس)',
    titleEn: 'Perpendicular Diameter Bisecting Chord (Sagitta)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'علاقة طول الوتر بعمق القوس ونصف قطر الدائرة باستخدام المثلث القائم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_diameter_perpendicular_chord',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 240, y: 42, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 240, y: 258, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 240, y: 210, labelDx: -12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 150, y: 210, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 330, y: 210, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'diam', fromId: 'pC', toId: 'pD', color: '#0f172a' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 1, label: '٦ سم' },
        { id: 'sEB', fromId: 'pE', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'rMA', fromId: 'pM', toId: 'pA', style: 'dashed', color: '#1d4ed8', label: 'نق = ١٠' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 108, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pE', 'pA'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'inscribed_equilateral_triangle_circle',
    titleAr: 'مثلث متساوي الأضلاع مرسوم داخل دائرة (نق والضلع)',
    titleEn: 'Equilateral Triangle Inscribed in Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'علاقة طول ضلع المثلث المتساوي الأضلاع بنصف قطر الدائرة المارة برؤوسه (ل = نق√٣)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_equilateral_triangle_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: -6 },
        { id: 'pA', label: 'أ', x: 240, y: 42, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 146, y: 204, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 334, y: 204, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 240, y: 204, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'rMB', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#1d4ed8', label: 'نق = ٦' },
        { id: 'rMD', fromId: 'pM', toId: 'pD', style: 'dashed', color: '#64748b' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 108, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angB', aId: 'pM', vertexId: 'pB', cId: 'pD', label: '٣٠°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'circumscribed_square_around_circle',
    titleAr: 'مربع مرسوم خارج دائرة يمس أضلاعها (ل = ٢ نق)',
    titleEn: 'Square Circumscribed Around Circle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'دائرة تمس أضلاع مربع من الداخل لإيجاد الفرق بين مساحتيهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circumscribed_square_around_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 140, y: 50, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 340, y: 50, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 340, y: 250, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 140, y: 250, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 340, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pB', label: '١٤ سم' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
        { id: 'rME', fromId: 'pM', toId: 'pE', style: 'dashed', color: '#1d4ed8', label: 'نق = ٧' },
      ],
      circles: [{ id: 'cIn', centerId: 'pM', radius: 100, color: '#1d4ed8', fillColor: '#ffffff' }],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'fSq', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.12)' }],
      labels: [],
    }),
  },
  {
    key: 'two_chords_equal_distance_center',
    titleAr: 'الأوتار المتساوية على أبعاد متساوية من المركز',
    titleEn: 'Equal Chords Equidistant from Circle Center',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب = جـ د في دائرة م يستنتج منه تساوي البعدين العموديين م س = م ص',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_chords_equal_distance_center',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 152, y: 92, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 152, y: 208, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 328, y: 92, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 328, y: 208, labelDx: 12, labelDy: 12 },
        { id: 'pX', label: 'س', x: 152, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pY', label: 'ص', x: 328, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٨ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1, label: '٨ سم' },
        { id: 'dMX', fromId: 'pM', toId: 'pX', style: 'dashed', ticks: 2, color: '#1d4ed8', label: '٣ سم' },
        { id: 'dMY', fromId: 'pM', toId: 'pY', style: 'dashed', ticks: 2, color: '#1d4ed8', label: '؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 105, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angX', aId: 'pA', vertexId: 'pX', cId: 'pM', isRight: true },
        { id: 'angY', aId: 'pC', vertexId: 'pY', cId: 'pM', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  // --- Pure Euclidean Plane Geometry Extended Collection: Batch B2 (18 Shaded, Area Ratios & Centers) ---
  {
    key: 'shaded_hippocrates_lunes',
    titleAr: 'هلالا أبقراط على ضلعي المثلث القائم',
    titleEn: 'Lunes of Hippocrates on Right Triangle',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'أنصاف دوائر على أضلاع المثلث القائم بحيث يساوي مجموع مساحتي الهلالين المظللين مساحة المثلث',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_hippocrates_lunes',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pC', label: 'جـ', x: 205, y: 112, labelDx: -8, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 135, y: 205, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 345, y: 205, labelDx: 14, labelDy: 12 },
        { id: 'pM1', label: '', x: 170, y: 158, hidden: true },
        { id: 'pM2', label: '', x: 275, y: 158, hidden: true },
        { id: 'pM', label: 'م', x: 240, y: 205, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM1', radius: 58, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'c2', centerId: 'pM2', radius: 84, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'c3', centerId: 'pM', radius: 105, color: '#0f172a', fillColor: '#ffffff' },
      ],
      angles: [{ id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true }],
      fills: [{ id: 'fTri', pointIds: ['pA', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_four_petal_rosette_square',
    titleAr: 'وردة الأوراق الأربع داخل المربع (تقاطع ٤ أنصاف دوائر)',
    titleEn: 'Four-Petal Rosette Inside Square',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'أربعة أنصاف دوائر أقطارها أضلاع المربع تتقاطع لتكوين وردة من ٤ بتلات في المركز',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_four_petal_rosette_square',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 60, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 330, y: 60, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 240, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 150, y: 240, labelDx: -14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pT', label: '', x: 240, y: 60, hidden: true },
        { id: 'pR', label: '', x: 330, y: 150, hidden: true },
        { id: 'pBt', label: '', x: 240, y: 240, hidden: true },
        { id: 'pL', label: '', x: 150, y: 150, hidden: true },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pB', label: '١٠ سم' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
      ],
      circles: [
        { id: 'cT', centerId: 'pT', radius: 90, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cR', centerId: 'pR', radius: 90, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cB', centerId: 'pBt', radius: 90, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cL', centerId: 'pL', radius: 90, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
      ],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'shaded_square_four_corner_circles',
    titleAr: 'مربع مطروح منه أربعة أرباع دوائر من أركانه',
    titleEn: 'Square Minus Four Corner Quarter-Circles',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'مربع ضلعه ٢ نق رُسم في كل ركن ربع دائرة لإيجاد مساحة المنطقة الوسطى المظللة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_square_four_corner_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 55, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 335, y: 55, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 335, y: 245, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 145, y: 245, labelDx: -14, labelDy: 14 },
        { id: 'm1', label: 'هـ', x: 240, y: 55, labelDx: 0, labelDy: -12 },
        { id: 'm2', label: 'و', x: 335, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pB', label: '١٤ سم' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
      ],
      circles: [
        { id: 'cA', centerId: 'pA', radius: 95, color: '#1d4ed8', fillColor: '#ffffff' },
        { id: 'cD', centerId: 'pD', radius: 95, color: '#1d4ed8', fillColor: '#ffffff' },
        { id: 'cC', centerId: 'pC', radius: 95, color: '#1d4ed8', fillColor: '#ffffff' },
        { id: 'cB', centerId: 'pB', radius: 95, color: '#1d4ed8', fillColor: '#ffffff' },
      ],
      angles: [],
      fills: [{ id: 'fSq', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.16)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_rect_two_tangent_circles',
    titleAr: 'مستطيل بداخله دائرتان متماستان (المساحة المظللة)',
    titleEn: 'Rectangle Containing Two Congruent Tangent Circles',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'مستطيل طوله ٤ نق وعرضه ٢ نق يحصر دائرتين متماستين لإيجاد المساحة خارج الدائرتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_rect_two_tangent_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 90, y: 75, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 390, y: 75, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 390, y: 225, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 90, y: 225, labelDx: -14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 165, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 315, y: 150, labelDx: 0, labelDy: 14 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC', label: '١٠ سم' },
        { id: 's3', fromId: 'pC', toId: 'pB', label: '٢٠ سم' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
        { id: 'cen', fromId: 'pM', toId: 'pN', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 75, color: '#1d4ed8', fillColor: '#ffffff' },
        { id: 'c2', centerId: 'pN', radius: 75, color: '#1d4ed8', fillColor: '#ffffff' },
      ],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [{ id: 'fRect', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.16)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_equilateral_three_sectors',
    titleAr: 'مثلث متساوي الأضلاع مطروح منه ٣ قطاعات دائرية متماسة',
    titleEn: 'Equilateral Triangle Minus Three 60° Sectors',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'ثلاث دوائر متطابقة مراكزها رؤوس مثلث متساوي الأضلاع وتمس بعضها في المنتصفات',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_equilateral_three_sectors',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 45, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 125, y: 244, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 355, y: 244, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', label: '١٢ سم' },
      ],
      circles: [
        { id: 'cA', centerId: 'pA', radius: 115, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cB', centerId: 'pB', radius: 115, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cC', centerId: 'pC', radius: 115, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.06)' },
      ],
      angles: [],
      fills: [{ id: 'fTri', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_circle_minus_hexagon',
    titleAr: 'دائرة مرسوم بداخلها سداسي منتظم (الأقواس المظللة)',
    titleEn: 'Circle Minus Inscribed Regular Hexagon',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'إيجاد مساحة الجزء المحصور بين الدائرة والسداسي المنتظم بدلالة نق',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_circle_minus_hexagon',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 12 },
        { id: 'p1', label: 'أ', x: 345, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'p2', label: 'ب', x: 292, y: 59, labelDx: 12, labelDy: -10 },
        { id: 'p3', label: 'جـ', x: 188, y: 59, labelDx: -12, labelDy: -10 },
        { id: 'p4', label: 'د', x: 135, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'p5', label: 'هـ', x: 188, y: 241, labelDx: -12, labelDy: 12 },
        { id: 'p6', label: 'و', x: 292, y: 241, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'p1', toId: 'p2' },
        { id: 's2', fromId: 'p2', toId: 'p3', label: '٦ سم' },
        { id: 's3', fromId: 'p3', toId: 'p4' },
        { id: 's4', fromId: 'p4', toId: 'p5' },
        { id: 's5', fromId: 'p5', toId: 'p6' },
        { id: 's6', fromId: 'p6', toId: 'p1' },
        { id: 'r1', fromId: 'pM', toId: 'p1', style: 'dashed', color: '#1d4ed8', label: 'نق = ٦' },
      ],
      circles: [{ id: 'cOut', centerId: 'pM', radius: 105, fillColor: 'rgba(29, 78, 216, 0.16)' }],
      angles: [],
      fills: [{ id: 'fHex', pointIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], fillColor: '#ffffff' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_two_overlapping_quarter_circles',
    titleAr: 'تقاطع ربعَي دائرتين متقابلتين داخل مربع (ورقة الشجر)',
    titleEn: 'Overlapping Quarter-Circles Lens in Square',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'ربع دائرة مركزه ب وربع دائرة مركزه د داخل مربع أ ب جـ د لتكوين عدسة متماثلة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_two_overlapping_quarter_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 55, labelDx: -14, labelDy: -10 },
        { id: 'pD', label: 'د', x: 335, y: 55, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 335, y: 245, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 145, y: 245, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pB', label: '١٠ سم' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
        { id: 'diag', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
      ],
      circles: [
        { id: 'cB', centerId: 'pB', radius: 190, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'cD', centerId: 'pD', radius: 190, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
      ],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_diagonal_area_triangles',
    titleAr: 'أقطار شبه المنحرف ونسب مساحات المثلثات الأربعة',
    titleEn: 'Trapezoid Diagonals & Four Subtriangle Areas',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'القطران يقسمان شبه المنحرف إلى مثلثين جانبيين متساويي المساحة ومثلثين متشابهين على القاعدتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_diagonal_area_triangles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم²' : 'cm²',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 315, y: 65, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 390, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 90, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 122, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'dAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'dBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'fTop', pointIds: ['pA', 'pD', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'fBot', pointIds: ['pB', 'pC', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
      ],
      labels: [
        { id: 'l1', x: 240, y: 92, text: '٩ سم²', color: '#1d4ed8' },
        { id: 'l2', x: 240, y: 192, text: '٢٥ سم²', color: '#1d4ed8' },
      ],
    }),
  },
  {
    key: 'triangle_area_ratio_bases',
    titleAr: 'نسبة مساحتي مثلثين لهما نفس الرأس والارتفاع',
    titleEn: 'Area Ratio of Triangles Sharing Altitude',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'المثلثان المشتركان في الرأس وقواعدهما على استقامة واحدة نسبة مساحتيهما كنسبة القاعدتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_area_ratio_bases',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 215, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 225, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 385, y: 235, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٥ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٨ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.12)' },
        { id: 'f2', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_triangle_half_area',
    titleAr: 'مساحة المثلث تساوي نصف مساحة متوازي الأضلاع المشترك معه',
    titleEn: 'Triangle Half Area of Shared-Base Parallelogram',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'المثلث هـ ب جـ المشترك في القاعدة ب جـ ورأسه على الضلع المقابل يساوي نصف مساحة المتوازي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_triangle_half_area',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم²' : 'cm²',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 385, y: 70, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 95, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 255, y: 70, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pB' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
        { id: 't1', fromId: 'pE', toId: 'pB', color: '#1d4ed8' },
        { id: 't2', fromId: 'pE', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'fTri', pointIds: ['pE', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.12)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_internal_point_areas',
    titleAr: 'نقطة داخل متوازي الأضلاع (مجموع مساحتي مثلثين متقابلين)',
    titleEn: 'Internal Point in Parallelogram Area Theorem',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'نقطة م داخل متوازي الأضلاع أ ب جـ د: مساحة م أ د + مساحة م ب جـ = نصف مساحة المتوازي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_internal_point_areas',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم²' : 'cm²',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 385, y: 70, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 230, labelDx: 14, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 95, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 225, y: 140, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pB' },
        { id: 's4', fromId: 'pB', toId: 'pA' },
        { id: 'mA', fromId: 'pM', toId: 'pA', color: '#1d4ed8' },
        { id: 'mB', fromId: 'pM', toId: 'pB', color: '#1d4ed8' },
        { id: 'mC', fromId: 'pM', toId: 'pC', color: '#1d4ed8' },
        { id: 'mD', fromId: 'pM', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'fTop', pointIds: ['pA', 'pD', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'fBot', pointIds: ['pB', 'pC', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'similar_right_triangle_nested_circle',
    titleAr: 'مثلث قائم ومستطيل أو مربع مرسوم داخله (التشابه)',
    titleEn: 'Inscribed Square/Rectangle in Right Triangle Similarity',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'مربع د هـ و ب مرسوم داخل مثلث قائم الزاوية لإيجاد طول ضلع المربع بالتشابه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'similar_right_triangle_nested_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 135, y: 55, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 135, y: 240, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 375, y: 240, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 135, y: 136, labelDx: -14, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 239, y: 136, labelDx: 12, labelDy: -10 },
        { id: 'pF', label: 'و', x: 239, y: 240, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'q1', fromId: 'pD', toId: 'pE', ticks: 1, color: '#1d4ed8' },
        { id: 'q2', fromId: 'pE', toId: 'pF', ticks: 1, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angF', aId: 'pE', vertexId: 'pF', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'fSq', pointIds: ['pD', 'pE', 'pF', 'pB'], fillColor: 'rgba(29, 78, 216, 0.10)' }],
      labels: [],
    }),
  },
  {
    key: 'thales_trapezoid_parallel_cut',
    titleAr: 'المستقيم الموازي لقاعدتي شبه المنحرف (تناسب تاليس)',
    titleEn: 'Parallel Segment Cutting Trapezoid Proportionally',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'س ص يوازي القاعدتين أ د، ب جـ ويقسم الساقين بنسبة معينة لإيجاد طول س ص',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_trapezoid_parallel_cut',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 170, y: 55, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 310, y: 55, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 385, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 95, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pX', label: 'س', x: 140, y: 129, labelDx: -14, labelDy: 0 },
        { id: 'pY', label: 'ص', x: 340, y: 129, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '١٨ سم' },
        { id: 'sAX', fromId: 'pA', toId: 'pX', label: '٢' },
        { id: 'sXB', fromId: 'pX', toId: 'pB', label: '٣' },
        { id: 'sDY', fromId: 'pD', toId: 'pY' },
        { id: 'sYC', fromId: 'pY', toId: 'pC' },
        { id: 'sXY', fromId: 'pX', toId: 'pY', ticks: 1, color: '#1d4ed8', label: 'س ص = ؟' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_external_bisector_ratio',
    titleAr: 'منصف الزاوية الخارجة للمثلث ونسبة القطعتين',
    titleEn: 'Exterior Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'أ د ينصف الزاوية الخارجة عند أ ويقطع امتداد ب جـ في د بحيث أ ب / أ جـ = ب د / جـ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_external_bisector_ratio',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 105, labelDx: -12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 255, y: 38, labelDx: 12, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 245, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 405, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', style: 'dashed', label: 'جـ د = ؟' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', style: 'dashed', arrowEnd: true },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pE', vertexId: 'pA', cId: 'pD', label: '•', color: '#1d4ed8' },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '•', color: '#1d4ed8' },
      ],
      fills: [{ id: 'fTri', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'incenter_angle_90_plus_half_a',
    titleAr: 'نقطة تلاقي منصفات زوايا المثلث (الزاوية = ٩٠° + ½ أ)',
    titleEn: 'Incenter Angle Formula (90° + A/2)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'ب م، جـ م منصفا زاويتي القاعدة يلتقيان في م لحساب قياس ب م جـ بدلالة زاوية الرأس أ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'incenter_angle_90_plus_half_a',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 230, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 385, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 235, y: 175, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'b1', fromId: 'pB', toId: 'pM', color: '#1d4ed8' },
        { id: 'b2', fromId: 'pC', toId: 'pM', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٦٤°' },
        { id: 'angM', aId: 'pB', vertexId: 'pM', cId: 'pC', label: 'س°', color: '#1d4ed8' },
        { id: 'bB1', aId: 'pA', vertexId: 'pB', cId: 'pM', label: '•' },
        { id: 'bB2', aId: 'pM', vertexId: 'pB', cId: 'pC', label: '•' },
        { id: 'bC1', aId: 'pA', vertexId: 'pC', cId: 'pM', label: '×' },
        { id: 'bC2', aId: 'pM', vertexId: 'pC', cId: 'pB', label: '×' },
      ],
      fills: [{ id: 'f1', pointIds: ['pM', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'orthocenter_angle_180_minus_a',
    titleAr: 'ارتفاعا المثلث والزاوية بينهما (١٨٠° - زاوية الرأس)',
    titleEn: 'Orthocenter Altitude Intersection Angle (180° - A)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'ب هـ ⊥ أ جـ وجـ د ⊥ أ ب يتقاطعان في م لتكوين رباعي دائري أ د م هـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'orthocenter_angle_180_minus_a',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 220, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 385, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 158, y: 144, labelDx: -14, labelDy: -6 },
        { id: 'pE', label: 'هـ', x: 302, y: 144, labelDx: 14, labelDy: -6 },
        { id: 'pM', label: 'م', x: 226, y: 186, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'a1', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#1d4ed8' },
        { id: 'a2', fromId: 'pC', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٨°' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pB', isRight: true },
        { id: 'angM', aId: 'pB', vertexId: 'pM', cId: 'pC', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pM', 'pE'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'circumcenter_acute_triangle_center',
    titleAr: 'محاور تماثل أضلاع المثلث ومركز الدائرة الخارجة',
    titleEn: 'Perpendicular Bisectors & Circumcenter',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أعمدة التماثل للأضلاع الثلاثة تتلاقى في مركز الدائرة المارة برؤوس المثلث',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circumcenter_acute_triangle_center',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 215, y: 45, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 196, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 335, y: 196, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 240, y: 196, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 180, y: 120, labelDx: -14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 275, y: 120, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'pb1', fromId: 'pM', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
        { id: 'pb2', fromId: 'pM', toId: 'pE', style: 'dashed', color: '#1d4ed8' },
        { id: 'pb3', fromId: 'pM', toId: 'pF', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [{ id: 'cOut', centerId: 'pM', radius: 106, color: '#475569', fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pA', isRight: true },
        { id: 'angF', aId: 'pM', vertexId: 'pF', cId: 'pC', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'altitude_bisector_angle_half_diff',
    titleAr: 'الزاوية بين الارتفاع ومنصف الزاوية من نفس الرأس',
    titleEn: 'Angle Between Altitude and Angle Bisector',
    gradeBand: 'secondary',
    category: 'مثلثات',
    descAr: 'الزاوية المحصورة بين الارتفاع أ هـ ومنصف الزاوية أ د تساوي نصف الفرق بين زاويتي ب وجـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'altitude_bisector_angle_half_diff',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 175, y: 55, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 95, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pH', label: 'هـ', x: 175, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 235, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 390, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'alt', fromId: 'pA', toId: 'pH', style: 'dashed', color: '#0f172a' },
        { id: 'bis', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pC', isRight: true },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٨°' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٦°' },
        { id: 'angMid', aId: 'pH', vertexId: 'pA', cId: 'pD', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pH', 'pD'], fillColor: 'rgba(29, 78, 216, 0.14)' }],
      labels: [],
    }),
  },
  {
    key: 'transversal_bisectors_right_angle',
    titleAr: 'منصفا زاويتين متجاورتين متكاملتين (متعامدان)',
    titleEn: 'Bisectors of Supplementary Linear Pair Are Perpendicular',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'ب هـ ينصف أ ب د وب و ينصف د ب جـ ⇐ قياس (هـ ب و) = ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'transversal_bisectors_right_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pB', label: 'ب', x: 240, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 90, y: 225, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 390, y: 225, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 290, y: 78, labelDx: 10, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 168, y: 102, labelDx: -12, labelDy: -10 },
        { id: 'pF', label: 'و', x: 368, y: 152, labelDx: 12, labelDy: -8 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', arrowStart: true, arrowEnd: true },
        { id: 'sBD', fromId: 'pB', toId: 'pD', arrowEnd: true },
        { id: 'sBE', fromId: 'pB', toId: 'pE', arrowEnd: true, style: 'dashed', color: '#1d4ed8' },
        { id: 'sBF', fromId: 'pB', toId: 'pF', arrowEnd: true, style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angR', aId: 'pE', vertexId: 'pB', cId: 'pF', isRight: true, color: '#1d4ed8' },
        { id: 'ang1', aId: 'pA', vertexId: 'pB', cId: 'pE', label: '★', color: '#475569' },
        { id: 'ang2', aId: 'pE', vertexId: 'pB', cId: 'pD', label: '★', color: '#475569' },
        { id: 'ang3', aId: 'pD', vertexId: 'pB', cId: 'pF', label: '•', color: '#0f172a' },
        { id: 'ang4', aId: 'pF', vertexId: 'pB', cId: 'pC', label: '•', color: '#0f172a' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'three_parallel_segments_equal_intercept',
    titleAr: 'المستقيمات المتوازية وأجزاؤها المتساوية على القواطع',
    titleEn: 'Parallel Lines Intercept Equal Segments Theorem',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'أ ب = ب جـ = جـ د عند تساوي المسافات بين المستقيمات المتوازية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'three_parallel_segments_equal_intercept',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pL1a', label: '', x: 85, y: 65, hidden: true },
        { id: 'pL1b', label: '', x: 395, y: 65, hidden: true },
        { id: 'pL2a', label: '', x: 85, y: 120, hidden: true },
        { id: 'pL2b', label: '', x: 395, y: 120, hidden: true },
        { id: 'pL3a', label: '', x: 85, y: 175, hidden: true },
        { id: 'pL3b', label: '', x: 395, y: 175, hidden: true },
        { id: 'pL4a', label: '', x: 85, y: 230, hidden: true },
        { id: 'pL4b', label: '', x: 395, y: 230, hidden: true },
        { id: 'pA', label: 'أ', x: 145, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 170, y: 120, labelDx: -12, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 195, y: 175, labelDx: -12, labelDy: -8 },
        { id: 'pD', label: 'د', x: 220, y: 230, labelDx: -12, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 345, y: 65, labelDx: 12, labelDy: -10 },
        { id: 'pF', label: 'و', x: 325, y: 120, labelDx: 12, labelDy: -8 },
        { id: 'pG', label: 'س', x: 305, y: 175, labelDx: 12, labelDy: -8 },
        { id: 'pH', label: 'ص', x: 285, y: 230, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'p1', fromId: 'pL1a', toId: 'pL1b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'p2', fromId: 'pL2a', toId: 'pL2b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'p3', fromId: 'pL3a', toId: 'pL3b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'p4', fromId: 'pL4a', toId: 'pL4b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'q1', fromId: 'pA', toId: 'pB', ticks: 1, color: '#1d4ed8' },
        { id: 'q2', fromId: 'pB', toId: 'pC', ticks: 1, color: '#1d4ed8' },
        { id: 'q3', fromId: 'pC', toId: 'pD', ticks: 1, color: '#1d4ed8' },
        { id: 'r1', fromId: 'pE', toId: 'pF', ticks: 2, label: '٤ سم' },
        { id: 'r2', fromId: 'pF', toId: 'pG', ticks: 2 },
        { id: 'r3', fromId: 'pG', toId: 'pH', ticks: 2 },
      ],
      circles: [],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_f_corresponding_algebra',
    titleAr: 'زوايا متناظرة ومتكاملة بالتعبير الجبري',
    titleEn: 'Parallel Lines Corresponding Angles (Algebra)',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'أ ب ∥ جـ د، إيجاد قيمة س بمعلومية الزاويتين المتناظرتين (٣س)° و (٢س + ٢٥)°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_f_corresponding_algebra',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 100, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 385, y: 100, labelDx: 12, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 95, y: 205, labelDx: -12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 385, y: 205, labelDx: 12, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 305, y: 45, labelDx: 12, labelDy: -8 },
        { id: 'pM', label: 'م', x: 262, y: 100, labelDx: -12, labelDy: -10 },
        { id: 'pN', label: 'ن', x: 180, y: 205, labelDx: -14, labelDy: 12 },
        { id: 'pF', label: 'و', x: 145, y: 250, labelDx: -12, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sEF', fromId: 'pE', toId: 'pF', arrowStart: true, arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pB', vertexId: 'pM', cId: 'pE', label: '٣س°', color: '#1d4ed8' },
        { id: 'ang2', aId: 'pD', vertexId: 'pN', cId: 'pM', label: '(٢س + ٢٥)°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'vertical_opposite_bisectors_collinear',
    titleAr: 'منصفا زاويتين متقابلتين بالرأس على استقامة واحدة',
    titleEn: 'Bisectors of Vertically Opposite Angles Are Collinear',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'تقاطع مستقيمين وتنصيف زاويتين متقابلتين بالرأس لتشكيل خط مستقيم جديد',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'vertical_opposite_bisectors_collinear',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
        { id: 'pA', label: 'أ', x: 115, y: 80, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 365, y: 220, labelDx: 12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 115, y: 220, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 365, y: 80, labelDx: 12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 85, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pF', label: 'و', x: 395, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true },
        { id: 'sEF', fromId: 'pE', toId: 'pF', arrowStart: true, arrowEnd: true, style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pA', vertexId: 'pM', cId: 'pE', label: '٢٨°', color: '#1d4ed8' },
        { id: 'ang2', aId: 'pB', vertexId: 'pM', cId: 'pF', label: 'س°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'perpendicular_to_same_line_parallel',
    titleAr: 'المستقيمان العموديان على ثالث متوازيان',
    titleEn: 'Two Lines Perpendicular to the Same Line Are Parallel',
    gradeBand: 'preparatory',
    category: 'المستقيمات والزوايا',
    descAr: 'ل١ ⊥ ن ول٢ ⊥ ن ⇐ ل١ ∥ ل٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'perpendicular_to_same_line_parallel',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 55, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 165, y: 245, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 315, y: 55, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 315, y: 245, labelDx: 12, labelDy: 12 },
        { id: 'pM', label: 'م', x: 165, y: 155, labelDx: -12, labelDy: -12 },
        { id: 'pN', label: 'ن', x: 315, y: 155, labelDx: 12, labelDy: -12 },
        { id: 'pX', label: 'س', x: 85, y: 155, labelDx: -14, labelDy: 0 },
        { id: 'pY', label: 'ص', x: 395, y: 155, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sXY', fromId: 'pX', toId: 'pY', arrowStart: true, arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pY', isRight: true },
        { id: 'angN', aId: 'pC', vertexId: 'pN', cId: 'pY', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'triangle_inequality_side_range',
    titleAr: 'متباينة المثلث (تعيين مدى طول الضلع الثالث)',
    titleEn: 'Triangle Inequality Side Range',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'الضلع الثالث أكبر من الفرق بين الضلعين وأصغر من مجموعهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_inequality_side_range',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١١ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: 'س سم', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'largest_angle_opposite_longest_side',
    titleAr: 'التباين في المثلث (مقارنة الزوايا بالأضلاع)',
    titleEn: 'Triangle Angle-Side Ordering Inequality',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أكبر زاوية تقابل أطول ضلع والعكس في المثلث أ ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'largest_angle_opposite_longest_side',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 170, y: 60, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 385, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٩ سم', color: '#1d4ed8' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', label: '٧ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: 'أكبر؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_exterior_angle_algebra',
    titleAr: 'الزاوية الخارجة للمثلث بالتعبير الجبري',
    titleEn: 'Triangle Exterior Angle Algebraic Equation',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'الزاوية الخارجة (٤س)° = مجموع الداخلتين غير المجاورة (٢س + ١٠)° + ٥٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_exterior_angle_algebra',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 190, y: 68, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 100, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 285, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 405, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '(٢س + ١٠)°' },
        { id: 'angExt', aId: 'pA', vertexId: 'pC', cId: 'pD', label: '٤س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_vertex_50_base_angles',
    titleAr: 'مثلث متساوي الساقين (حساب زاويتي القاعدة أو الرأس)',
    titleEn: 'Isosceles Triangle Base Angles Calculation',
    gradeBand: 'primary',
    category: 'مثلثات',
    descAr: 'أ ب = أ جـ وزاوية الرأس ٥٠° لإيجاد زاويتي القاعدة المتساويتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_vertex_50_base_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 335, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: 'س°', color: '#1d4ed8' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_median_altitude_bisector',
    titleAr: 'متوسط المثلث المتساوي الساقين من الرأس (ينصف القاعدة والزاوية)',
    titleEn: 'Isosceles Triangle Median-Altitude-Bisector Identity',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ د متوسط المثلث المتساوي الساقين يكون عمودياً على القاعدة وينصف زاوية الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_median_altitude_bisector',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 360, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٣ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 2 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angA1', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٢٥°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_altitude_root3',
    titleAr: 'ارتفاع المثلث المتساوي الأضلاع وعلاقته بطول الضلع',
    titleEn: 'Equilateral Triangle Altitude (h = s√3 / 2)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'حساب طول الارتفاع أ د ومساحة المثلث المتساوي الأضلاع بمعلومية طول ضلعه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_altitude_root3',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 140, y: 232, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 232, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 340, y: 232, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: 'ع = ؟' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_15_75_90',
    titleAr: 'المثلث القائم ١٥° - ٧٥° - ٩٠° (الارتفاع = ربع الوتر)',
    titleEn: '15-75-90 Right Triangle (Altitude = 1/4 Hypotenuse)',
    gradeBand: 'secondary',
    category: 'مثلثات متقدمة',
    descAr: 'في المثلث القائم الذي زواياه ١٥° و٧٥° يكون العمود النازل من القائمة ربع الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_15_75_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pB', label: 'ب', x: 95, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 385, y: 215, labelDx: 14, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 115, y: 140, labelDx: -12, labelDy: -12 },
        { id: 'pH', label: 'هـ', x: 115, y: 215, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٦ سم' },
        { id: 'sAH', fromId: 'pA', toId: 'pH', style: 'dashed', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '١٥°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_median_perpendicular',
    titleAr: 'المتوسط الخارج من رأس القائمة وتساوي المثلثين',
    titleEn: 'Median to Hypotenuse Forming Two Isosceles Triangles',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ ب ⊥ ب جـ، ب د متوسط ⇐ ب د = أ د = د جـ (زاوية ب د جـ ضعف زاوية أ)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_median_perpendicular',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pB', label: 'ب', x: 135, y: 78, labelDx: -12, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 135, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 250, y: 151, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sBA', fromId: 'pB', toId: 'pA' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1, color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pA', label: '٣٢°' },
        { id: 'angADB', aId: 'pA', vertexId: 'pD', cId: 'pB', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'euclid_leg_squared_projection',
    titleAr: 'نظرية إقليدس لضلع القائمة (أ ب² = ب د × ب جـ)',
    titleEn: 'Euclid Leg Projection Theorem',
    gradeBand: 'preparatory',
    category: 'تشابه وتناسب',
    descAr: 'حساب طول ضلع القائمة بمعلومية مسقطه على الوتر وطول الوتر الكلي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclid_leg_squared_projection',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 185, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 385, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'س سم', color: '#1d4ed8' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٥ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' }],
      labels: [],
    }),
  },
  {
    key: 'similar_right_triangles_ladder',
    titleAr: 'تشابه مثلثين قائمين مشتركين في زاوية (عمودان وظل)',
    titleEn: 'Nested Right Triangles Similarity (Pole & Shadow)',
    gradeBand: 'preparatory',
    category: 'تشابه وتناسب',
    descAr: 'عمودان رأسيان على أرض أفقية ⇐ تشابه المثلثين وإيجاد الارتفاع المجهول',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'similar_right_triangles_ladder',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'م' : 'm',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 255, y: 145, labelDx: 6, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 255, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 405, y: 230, labelDx: 14, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'ع = ؟', color: '#1d4ed8' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: '٢ م', color: '#0f172a' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', label: '٦ م' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', label: '٤ م' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pD', 'pE', 'pC'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_inscribed_square',
    titleAr: 'مربع مرسوم داخل مثلث قائم برأس مشترك (تشابه)',
    titleEn: 'Square Inscribed in Right Triangle Sharing Right Angle',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'حساب طول ضلع المربع أ د هـ و المحصور داخل المثلث القائم أ ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_inscribed_square',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 130, y: 65, labelDx: -14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 375, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 130, y: 131, labelDx: -14, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 229, y: 131, labelDx: 10, labelDy: -10 },
        { id: 'pF', label: 'و', x: 229, y: 230, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1, color: '#1d4ed8', label: 'ل' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 1, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pF', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.12)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_triangle_two_similar_cuts',
    titleAr: 'المثلث الذهبي (٣٦° - ٧٢° - ٧٢°) ومنصف زاوية القاعدة',
    titleEn: 'Golden Isosceles Triangle 36-72-72 Similarity Cut',
    gradeBand: 'secondary',
    category: 'تطابق وتشابه',
    descAr: 'منصف زاوية القاعدة في المثلث ٣٦°-٧٢°-٧٢° يقسمه إلى مثلثين متساويي الساقين أحدهما يشابه الأصلي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_triangle_two_similar_cuts',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 45, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 170, y: 245, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 310, y: 245, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 284, y: 169, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٣٦°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '٧٢°' },
        { id: 'angDBC', aId: 'pD', vertexId: 'pB', cId: 'pC', label: '٣٦°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'angle_bisector_ratio_segments',
    titleAr: 'منصف زاوية المثلث والنسبة بين جزئي الضلع المقابل',
    titleEn: 'Interior Angle Bisector Proportionality Ratio',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'أ د ينصف زاوية أ ⇐ ب د / د جـ = أ ب / أ جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angle_bisector_ratio_segments',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 222, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 375, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: 'س سم', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '•', color: '#1d4ed8' },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '•', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'thales_three_parallels_algebra',
    titleAr: 'مبرهنة تاليس العامة بثلاثة مستقيمات متوازية وقاطعين',
    titleEn: 'General Thales Intercepts With Algebraic Segments',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'أ ب / ب جـ = د هـ / هـ و على قاطعين غير متوازيين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_three_parallels_algebra',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'l1a', label: '', x: 85, y: 72, hidden: true },
        { id: 'l1b', label: '', x: 395, y: 72, hidden: true },
        { id: 'l2a', label: '', x: 85, y: 145, hidden: true },
        { id: 'l2b', label: '', x: 395, y: 145, hidden: true },
        { id: 'l3a', label: '', x: 85, y: 225, hidden: true },
        { id: 'l3b', label: '', x: 395, y: 225, hidden: true },
        { id: 'pA', label: 'أ', x: 150, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 175, y: 145, labelDx: -14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 202, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 345, y: 72, labelDx: 12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 315, y: 145, labelDx: 14, labelDy: -8 },
        { id: 'pF', label: 'و', x: 282, y: 225, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'p1', fromId: 'l1a', toId: 'l1b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'p2', fromId: 'l2a', toId: 'l2b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'p3', fromId: 'l3a', toId: 'l3b', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم', color: '#0f172a' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٩ سم', color: '#0f172a' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: 'س + ٢', color: '#1d4ed8' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', label: '١٢ سم', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'triangle_centroid_ratio_2_1',
    titleAr: 'نقطة تلاقي المتوسطات (تقسم المتوسط بنسبة ٢ : ١)',
    titleEn: 'Triangle Centroid 2:1 Median Partition',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'م نقطة تلاقي المتوسطات أ د وب هـ ⇐ أ م = ٢ م د وم ب = ٢ م هـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_centroid_ratio_2_1',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 230, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 300, y: 145, labelDx: 14, labelDy: -6 },
        { id: 'pM', label: 'م', x: 237, y: 175, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', color: '#1d4ed8', label: '٨ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', color: '#1d4ed8', label: '؟' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#64748b' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_aas_overlap',
    titleAr: 'تطابق مثلثين متداخلين (زاويتان وضلع — AAS)',
    titleEn: 'Overlapping Congruent Triangles (AAS)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'المثلثان أ د جـ وأ ب هـ متطابقان بزاويتين مشتركين في زاوية أ وتساوي ب هـ و جـ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_aas_overlap',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 165, y: 155, labelDx: -14, labelDy: -4 },
        { id: 'pD', label: 'د', x: 315, y: 155, labelDx: 14, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 365, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 115, y: 235, labelDx: -14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', color: '#0f172a' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pE', label: '٨٥°', color: '#1d4ed8' },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٨٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'congruent_right_shared_hypotenuse',
    titleAr: 'تطابق مثلثين قائمين مشتركين في الوتر (حالة RHS)',
    titleEn: 'Congruent Right Triangles Sharing Hypotenuse (RHS)',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'أ ب = أ د، أ جـ وتر مشترك للمثلثين القائمين في ب ود ⇐ تطابق أ ب جـ مع أ د جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_right_shared_hypotenuse',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 375, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 205, y: 68, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 205, y: 232, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '١٣ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'angBAC', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٦٧°' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'f2', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'midpoint_quadrilateral_parallelogram',
    titleAr: 'توصيل منتصفات أضلاع أي رباعي ينشئ متوازي أضلاع',
    titleEn: 'Quadrilateral Midpoints Form a Parallelogram',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'س، ص، ع، ل منتصفات أضلاع الرباعي أ ب جـ د ⇐ محيطه يساوي مجموع قطري الرباعي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'midpoint_quadrilateral_parallelogram',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 140, y: 58, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 350, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 385, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 95, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pX', label: 'س', x: 245, y: 68, labelDx: 0, labelDy: -14 },
        { id: 'pY', label: 'ص', x: 367, y: 156, labelDx: 14, labelDy: 0 },
        { id: 'pZ', label: 'ع', x: 240, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pL', label: 'ل', x: 117, y: 141, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#94a3b8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#94a3b8' },
        { id: 'm1', fromId: 'pX', toId: 'pY', color: '#1d4ed8' },
        { id: 'm2', fromId: 'pY', toId: 'pZ', color: '#1d4ed8' },
        { id: 'm3', fromId: 'pZ', toId: 'pL', color: '#1d4ed8' },
        { id: 'm4', fromId: 'pL', toId: 'pX', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pX', 'pY', 'pZ', 'pL'], fillColor: 'rgba(29, 78, 216, 0.09)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_adjacent_bisectors_90',
    titleAr: 'منصفا زاويتين متتاليتين في متوازي الأضلاع متعامدان',
    titleEn: 'Bisectors of Adjacent Parallelogram Angles Meet at 90°',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'أ هـ وب هـ ينصفان أ وب المتتاليتين في متوازي الأضلاع ⇐ قياس (أ هـ ب) = ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_adjacent_bisectors_90',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pD', label: 'د', x: 145, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 385, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 335, y: 225, labelDx: 12, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 95, y: 225, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 220, y: 125, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 2 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 2 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pB', isRight: true, color: '#1d4ed8' },
        { id: 'a1', aId: 'pD', vertexId: 'pA', cId: 'pE', label: '•' },
        { id: 'a2', aId: 'pE', vertexId: 'pA', cId: 'pB', label: '•' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pE'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_diagonal_bisector_isosceles',
    titleAr: 'قطر متوازي الأضلاع كمنصف يثبت أنه معين',
    titleEn: 'Parallelogram Diagonal Bisecting Angle Implies Rhombus',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'أ ب جـ د متوازي أضلاع فيه أ جـ ينصف زاوية أ ⇐ أ ب = ب جـ (الشكل معين)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_diagonal_bisector_isosceles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 100, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 240, y: 72, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 380, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 240, y: 228, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٣٤°', color: '#1d4ed8' },
        { id: 'a2', aId: 'pC', vertexId: 'pA', cId: 'pD', label: '٣٤°', color: '#1d4ed8' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '؟' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'rectangle_angle_between_diagonals',
    titleAr: 'الزوايا بين قطري المستطيل ومثلثاته المتساوية الساقين',
    titleEn: 'Rectangle Diagonals Intersection Angle & Isosceles Parts',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'في المستطيل القطران متساويان وينصف كل منهما الآخر ⇐ م أ = م ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rectangle_angle_between_diagonals',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 365, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 365, y: 225, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 115, y: 225, labelDx: -12, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1, color: '#1d4ed8' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 1, color: '#1d4ed8' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 1, color: '#1d4ed8' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', ticks: 1, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', isRight: true },
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '١١٠°', color: '#1d4ed8' },
        { id: 'angDBC', aId: 'pD', vertexId: 'pB', cId: 'pC', label: '؟' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'square_with_internal_equilateral',
    titleAr: 'مربع بداخله مثلث متساوي الأضلاع على أحد أضلاعه',
    titleEn: 'Square With Internal Equilateral Triangle on Base',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'أ ب جـ د مربع و هـ ب جـ مثلث متساوي الأضلاع ⇐ قياس زاوية أ هـ د = ١٥٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'square_with_internal_equilateral',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 325, y: 65, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 235, labelDx: 12, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 155, y: 235, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 240, y: 88, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sCB', fromId: 'pC', toId: 'pB', ticks: 1 },
        { id: 'sBA', fromId: 'pB', toId: 'pA', ticks: 1 },
        { id: 'sEB', fromId: 'pE', toId: 'pB', ticks: 1, color: '#1d4ed8' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 1, color: '#1d4ed8' },
        { id: 'sEA', fromId: 'pE', toId: 'pA', style: 'dashed', color: '#0f172a' },
        { id: 'sED', fromId: 'pE', toId: 'pD', style: 'dashed', color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pD', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pE', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'rhombus_60_degree_short_diagonal',
    titleAr: 'معين إحدى زواياه ٦٠° (القطر الأصغر يساوي طول الضلع)',
    titleEn: '60-Degree Rhombus Short Diagonal Equals Side',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'أ ب جـ د معين قياس أ = ٦٠° ⇐ المثلث أ ب د متساوي الأضلاع والقطر = الضلع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_60_degree_short_diagonal',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 240, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 370, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 240, y: 225, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٦٠°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' }],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_parallel_diagonals_midsegment',
    titleAr: 'القطعة الواصلة بين منتصفي قطري شبه المنحرف',
    titleEn: 'Segment Joining Midpoints of Trapezoid Diagonals',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'س ص بين منتصفي القطرين أ جـ وب د توازي القاعدتين وتساوي نصف الفرق بينهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_parallel_diagonals_midsegment',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 315, y: 72, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 390, y: 228, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 90, y: 228, labelDx: -14, labelDy: 12 },
        { id: 'pX', label: 'س', x: 202, y: 150, labelDx: -14, labelDy: -4 },
        { id: 'pY', label: 'ص', x: 277, y: 150, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٨ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#64748b' },
        { id: 'sXY', fromId: 'pX', toId: 'pY', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_altitude_6_8_10',
    titleAr: 'إسقاط ارتفاعي شبه المنحرف المتساوي الساقين لحساب المساحة',
    titleEn: 'Isosceles Trapezoid Twin Altitudes Area Calculation',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'شبه منحرف قاعدتاه ١٠ و٢٢ سم وساقاه ١٠ سم — حساب الارتفاع بفيثاغورس ثم المساحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_altitude_6_8_10',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 315, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 390, y: 222, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 90, y: 222, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 165, y: 222, labelDx: 0, labelDy: 16 },
        { id: 'pF', label: 'و', x: 315, y: 222, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1, label: '١٠ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1, label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', style: 'dashed', color: '#1d4ed8', label: 'ع' },
        { id: 'sDF', fromId: 'pD', toId: 'pF', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pC', isRight: true },
        { id: 'angF', aId: 'pD', vertexId: 'pF', cId: 'pB', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [{ id: 'lBot', x: 240, y: 245, text: 'القاعدة الكبرى = ٢٢ سم', color: '#0f172a' }],
    }),
  },
  {
    key: 'regular_decagon_interior_exterior',
    titleAr: 'المضلع المنتظم (الزاوية الداخلية ١٤٤° والخارجية ٣٦°)',
    titleEn: 'Regular Decagon Interior & Exterior Angles',
    gradeBand: 'preparatory',
    category: 'أشكال رباعية ومضلعات',
    descAr: 'عشاري منتظم لإيجاد قياس الزاوية الداخلية وعدد الأضلاع من الزاوية الخارجية',
    build: (numeralMode = 'arabic_indic') => {
      const cx = 230;
      const cy = 152;
      const r = 92;
      const pts: GeometryPoint[] = Array.from({ length: 10 }, (_, i) => {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 10;
        const lbls = ['أ', 'ب', 'جـ', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي'];
        return {
          id: `p${i}`,
          label: lbls[i],
          x: Math.round(cx + Math.cos(ang) * r),
          y: Math.round(cy + Math.sin(ang) * r),
          labelDx: Math.round(Math.cos(ang) * 14),
          labelDy: Math.round(Math.sin(ang) * 14),
        };
      });
      pts.push({ id: 'pExt', label: 'ك', x: 372, y: 92, labelDx: 12, labelDy: -8 });
      const segs: GeometrySegment[] = Array.from({ length: 10 }, (_, i) => ({
        id: `s${i}`,
        fromId: `p${i}`,
        toId: `p${(i + 1) % 10}`,
        ticks: 1 as const,
      }));
      segs.push({ id: 'sExt', fromId: 'p2', toId: 'pExt', style: 'dashed', arrowEnd: true, color: '#1d4ed8' });
      return {
        presetKey: 'regular_decagon_interior_exterior',
        width: 480,
        height: 300,
        numeralMode,
        scaleUnitPerPx: 0.04,
        unitLabel: '°',
        points: pts,
        segments: segs,
        circles: [],
        angles: [
          { id: 'angInt', aId: 'p1', vertexId: 'p2', cId: 'p3', label: '١٤٤°' },
          { id: 'angExt', aId: 'p1', vertexId: 'p2', cId: 'pExt', label: 'س°', color: '#1d4ed8' },
        ],
        fills: [{ id: 'f1', pointIds: pts.slice(0, 10).map((p) => p.id), fillColor: 'rgba(29, 78, 216, 0.04)' }],
        labels: [],
      };
    },
  },
  {
    key: 'two_regular_polygons_tiling_angle',
    titleAr: 'التبليط الهندسي: تلاقي مضلعين منتظمين حول نقطة',
    titleEn: 'Regular Polygons Tessellation Angle Sum 360°',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'مربع ومضلع منتظم مجاور له لمعرفة عدد أضلاع المضلع الثالث المكمل للـ ٣٦٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_regular_polygons_tiling_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pO', label: 'أ', x: 240, y: 150, labelDx: 0, labelDy: -16 },
        { id: 'pB', label: 'ب', x: 135, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 135, y: 255, labelDx: -14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 240, y: 255, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 292, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pF', label: 'و', x: 345, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pG', label: 'ز', x: 315, y: 225, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'q1', fromId: 'pO', toId: 'pB', ticks: 1 },
        { id: 'q2', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'q3', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'q4', fromId: 'pD', toId: 'pO', ticks: 1 },
        { id: 't1', fromId: 'pO', toId: 'pE', ticks: 1, color: '#1d4ed8' },
        { id: 't2', fromId: 'pE', toId: 'pF', ticks: 1, color: '#1d4ed8' },
        { id: 't3', fromId: 'pF', toId: 'pO', ticks: 1, color: '#1d4ed8' },
        { id: 'p1', fromId: 'pD', toId: 'pG', color: '#0f172a' },
        { id: 'p2', fromId: 'pG', toId: 'pF', color: '#0f172a' },
      ],
      circles: [],
      angles: [
        { id: 'aSq', aId: 'pB', vertexId: 'pO', cId: 'pD', isRight: true },
        { id: 'aTri', aId: 'pE', vertexId: 'pO', cId: 'pF', label: '٦٠°', color: '#1d4ed8' },
        { id: 'aUnk', aId: 'pD', vertexId: 'pO', cId: 'pF', label: '؟' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pO', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.05)' },
        { id: 'f2', pointIds: ['pO', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.09)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'quadrilateral_four_angles_algebra',
    titleAr: 'مجموع قياسات زوايا الشكل الرباعي (٣٦٠°) بالتعبير الجبري',
    titleEn: 'Quadrilateral Angles Sum 360° Algebra',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'شكل رباعي زواياه (س)° و (٢س)° و ١٠٠° و ٨٠° لإيجاد قيمة س والزوايا',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'quadrilateral_four_angles_algebra',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 345, y: 65, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 385, y: 228, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 95, y: 228, labelDx: -14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١٠٠°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٢س°', color: '#1d4ed8' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '٨٠°' },
        { id: 'angD', aId: 'pC', vertexId: 'pD', cId: 'pA', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_altitude_area_equality',
    titleAr: 'مثلثان مشتركان في القاعدة ورأساهما على موازٍ لها (تساوي المساحتين)',
    titleEn: 'Equal-Area Triangles Between Parallel Lines',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'أ د ∥ ب جـ ⇐ مساحة المثلث أ ب جـ = مساحة المثلث د ب جـ، وطرح المشترك يثبت أ م ب = د م جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_altitude_area_equality',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم²' : 'cm²',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 335, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 105, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 138, labelDx: 0, labelDy: -15 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'f2', pointIds: ['pD', 'pC', 'pM'], fillColor: 'rgba(29, 78, 216, 0.14)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'l_shape_right_angles_perimeter',
    titleAr: 'مضلع متدرج بزوايا قائمة (حساب المحيط والمساحة الكلية)',
    titleEn: 'Orthogonal Stepped Polygon Perimeter & Area',
    gradeBand: 'primary',
    category: 'مضلعات ومساحات',
    descAr: 'حساب الأضلاع المجهولة والمحيط في شكل متعامد الأضلاع ذي زاويتين متدرجتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'l_shape_right_angles_perimeter',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 215, y: 65, labelDx: 10, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 215, y: 120, labelDx: 12, labelDy: -8 },
        { id: 'pD', label: 'د', x: 305, y: 120, labelDx: 10, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 305, y: 170, labelDx: 12, labelDy: -8 },
        { id: 'pF', label: 'و', x: 375, y: 170, labelDx: 12, labelDy: -8 },
        { id: 'pG', label: 'ز', x: 375, y: 235, labelDx: 12, labelDy: 12 },
        { id: 'pH', label: 'ح', x: 105, y: 235, labelDx: -12, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', label: '٥ سم' },
        { id: 's2', fromId: 'pB', toId: 'pC', label: '٣ سم' },
        { id: 's3', fromId: 'pC', toId: 'pD', label: '٤ سم' },
        { id: 's4', fromId: 'pD', toId: 'pE', label: '٣ سم' },
        { id: 's5', fromId: 'pE', toId: 'pF', label: '٣ سم' },
        { id: 's6', fromId: 'pF', toId: 'pG' },
        { id: 's7', fromId: 'pG', toId: 'pH', label: '؟ سم', color: '#1d4ed8' },
        { id: 's8', fromId: 'pH', toId: 'pA', label: '٩ سم' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pH', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'angG', aId: 'pF', vertexId: 'pG', cId: 'pH', isRight: true },
        { id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pG', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE', 'pF', 'pG', 'pH'], fillColor: 'rgba(15, 23, 42, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'inscribed_angle_90_diameter_chord',
    titleAr: 'مثلث قائم داخل نصف دائرة (القطر = وتر المثلث)',
    titleEn: 'Right Triangle Inscribed on Circle Diameter',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب قطر في الدائرة، أ جـ = ٦ سم وب جـ = ٨ سم لحساب نصف القطر أو مساحة المظلل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_angle_90_diameter_chord',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 140, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 340, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 204, y: 57, labelDx: -10, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'قطر = ؟', color: '#1d4ed8' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'central_reflex_inscribed_angle',
    titleAr: 'الزاوية المركزية المنعكسة والمحيطية المقابلة للقوس الأكبر',
    titleEn: 'Reflex Central Angle & Inscribed Angle on Major Arc',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'العلاقة بين الزاوية المركزية المنعكسة والمحيطية المنفرجة في الشكل الدائري',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'central_reflex_inscribed_angle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 155, y: 112, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 325, y: 112, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 240, y: 243, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', color: '#1d4ed8' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#1d4ed8' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sCB', fromId: 'pC', toId: 'pB' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 93, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '١٣٠°', color: '#1d4ed8' },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '؟' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_chord_tangent_equal_arcs',
    titleAr: 'وتر يوازي مماساً للدائرة (تساوي القوسين المحصورين)',
    titleEn: 'Chord Parallel to Tangent Intercepts Equal Arcs',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'الوتر أ ب يوازي المماس عند جـ ⇐ القوس أ جـ = القوس ب جـ والمثلث أ ب جـ متساوي الساقين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_chord_tangent_equal_arcs',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: 0, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 240, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pT1', label: 'د', x: 115, y: 65, labelDx: -12, labelDy: -8 },
        { id: 'pT2', label: 'هـ', x: 365, y: 65, labelDx: 12, labelDy: -8 },
        { id: 'pA', label: 'أ', x: 162, y: 200, labelDx: -14, labelDy: 8 },
        { id: 'pB', label: 'ب', x: 318, y: 200, labelDx: 14, labelDy: 8 },
      ],
      segments: [
        { id: 'sTan', fromId: 'pT1', toId: 'pT2', arrowStart: true, arrowEnd: true, parallelArrows: 1, color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٥٠°', color: '#1d4ed8' },
        { id: 'angB', aId: 'pC', vertexId: 'pB', cId: 'pA', label: '؟' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_parallel_chords_same_side_distance',
    titleAr: 'وتران متوازيان في جهة واحدة من المركز وإيجاد البعد بينهما',
    titleEn: 'Distance Between Two Parallel Chords on Same Side',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب = ١٦ سم وجـ د = ١٢ سم في جهة واحدة من م (نق = ١٠ سم) ⇐ البعد = فرق البعدين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_parallel_chords_same_side_distance',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 175, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 162, y: 115, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 318, y: 115, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 185, y: 88, labelDx: -14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 295, y: 88, labelDx: 14, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 240, y: 115, labelDx: -12, labelDy: 12 },
        { id: 'pF', label: 'و', x: 240, y: 88, labelDx: -12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '١٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sMF', fromId: 'pM', toId: 'pF', style: 'dashed', color: '#1d4ed8' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: '١٠ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pB', isRight: true },
        { id: 'angF', aId: 'pM', vertexId: 'pF', cId: 'pD', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_parallel_chords_opposite_sides',
    titleAr: 'وتران متوازيان على جانبي المركز (مجموع البعدين)',
    titleEn: 'Distance Between Two Parallel Chords on Opposite Sides',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'الوتران في جهتين مختلفتين من المركز ⇐ المسافة العمودية بينهما تساوي مجموع البعدين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_parallel_chords_opposite_sides',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 162, y: 92, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 318, y: 92, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 185, y: 228, labelDx: -14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 295, y: 228, labelDx: 14, labelDy: 10 },
        { id: 'pE', label: 'هـ', x: 240, y: 92, labelDx: 0, labelDy: -12 },
        { id: 'pF', label: 'و', x: 240, y: 228, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '١٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', style: 'dashed', color: '#1d4ed8' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: '١٠' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 97, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pB', isRight: true },
        { id: 'angF', aId: 'pM', vertexId: 'pF', cId: 'pD', isRight: true },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'chord_midpoint_diameter_line',
    titleAr: 'المستقيم المار بالمركز ومنتصف الوتر (عمودي على الوتر)',
    titleEn: 'Line From Center to Chord Midpoint Is Perpendicular',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'د منتصف الوتر أ ب، هـ منتصف أ جـ لإيجاد زاوية د م هـ داخل الرباعي أ د م هـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'chord_midpoint_diameter_line',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 15 },
        { id: 'pA', label: 'أ', x: 165, y: 92, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 325, y: 112, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 178, y: 222, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 245, y: 102, labelDx: 0, labelDy: -14 },
        { id: 'pE', label: 'هـ', x: 171, y: 157, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
        { id: 'sME', fromId: 'pM', toId: 'pE', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angA', aId: 'pC', vertexId: 'pA', cId: 'pB', label: '٥٥°' },
        { id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pA', isRight: true },
        { id: 'angE', aId: 'pM', vertexId: 'pE', cId: 'pA', isRight: true },
        { id: 'angM', aId: 'pD', vertexId: 'pM', cId: 'pE', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pM', 'pE'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'common_tangent_two_tangent_circles',
    titleAr: 'المماس المشترك لدائرتين متماستين من الخارج عند نقطة التماس',
    titleEn: 'Common Internal Tangent at Point of Tangency of Two Circles',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'خط المركزين م ن عمودي على المماس المشترك عند نقطة التماس ويساوي نق١ + نق٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'common_tangent_two_tangent_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 160, y: 150, labelDx: 0, labelDy: 16 },
        { id: 'pN', label: 'ن', x: 308, y: 150, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 248, y: 150, labelDx: -12, labelDy: -12 },
        { id: 'pT1', label: 'ب', x: 248, y: 52, labelDx: 12, labelDy: -8 },
        { id: 'pT2', label: 'جـ', x: 248, y: 248, labelDx: 12, labelDy: 8 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', label: 'م ن = ١٥ سم' },
        { id: 'sTan', fromId: 'pT1', toId: 'pT2', arrowStart: true, arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 88, fillColor: 'rgba(29, 78, 216, 0.04)' },
        { id: 'c2', centerId: 'pN', radius: 60, fillColor: 'rgba(15, 23, 42, 0.04)' },
      ],
      angles: [{ id: 'angA', aId: 'pT1', vertexId: 'pA', cId: 'pN', isRight: true, color: '#1d4ed8' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_tangent_quad_equal_angles',
    titleAr: 'مماس للرأس في رباعي دائري والزاوية الخارجة',
    titleEn: 'Cyclic Quadrilateral Exterior Angle & Tangent Proof',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب جـ د رباعي دائري ومماس عند أ لإثبات التوازي أو تساوي الزوايا',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_tangent_quad_equal_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, hidden: true },
        { id: 'pA', label: 'أ', x: 240, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 155, y: 130, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 205, y: 238, labelDx: -10, labelDy: 14 },
        { id: 'pD', label: 'د', x: 325, y: 185, labelDx: 14, labelDy: 6 },
        { id: 'pX', label: 'س', x: 120, y: 65, labelDx: -12, labelDy: -8 },
        { id: 'pY', label: 'ص', x: 360, y: 65, labelDx: 12, labelDy: -8 },
      ],
      segments: [
        { id: 'sTan', fromId: 'pX', toId: 'pY', arrowStart: true, arrowEnd: true, color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'aTan', aId: 'pX', vertexId: 'pA', cId: 'pB', label: '٣٨°', color: '#1d4ed8' },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '؟' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'cyclic_quad_diagonal_inscribed_angles',
    titleAr: 'رباعي دائري وقطراه وحساب قياسات الزوايا المجهولة',
    titleEn: 'Cyclic Quadrilateral Diagonals Angle Chase',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'رباعي دائري مرسوم فيه قطران لتطبيق تساوي المحيطيتين على نفس القوس ومجموع المتقابلتين ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_diagonal_inscribed_angles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 175, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 150, y: 185, labelDx: -14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 295, y: 228, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 332, y: 120, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 97, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٣٥°' },
        { id: 'a2', aId: 'pB', vertexId: 'pD', cId: 'pC', label: '؟', color: '#1d4ed8' },
        { id: 'a3', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '٤٥°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'two_intersecting_circles_common_chord',
    titleAr: 'دائرتان متقاطعتان: خط المركزين عمودي على الوتر المشترك وينصفه',
    titleEn: 'Line of Centers Bisects Common Chord at Right Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'م ن عمودي على الوتر المشترك أ ب وينصفه لإيجاد طول الوتر المشترك بفيثاغورس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_intersecting_circles_common_chord',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pN', label: 'ن', x: 305, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 256, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 256, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pH', label: 'جـ', x: 256, y: 150, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: '١٠ سم' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 100, fillColor: 'rgba(29, 78, 216, 0.03)' },
        { id: 'c2', centerId: 'pN', radius: 85, fillColor: 'rgba(15, 23, 42, 0.03)' },
      ],
      angles: [{ id: 'angH', aId: 'pA', vertexId: 'pH', cId: 'pN', isRight: true, color: '#1d4ed8' }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'triangle_inscribed_circle_perimeter_area',
    titleAr: 'الدائرة الداخلة للمثلث وعلاقتها بالمساحة والمحيط (م = ½ ح × نق)',
    titleEn: 'Triangle Area From Inradius and Semiperimeter (A = r·s)',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'حساب نصف قطر الدائرة الداخلة لمثلث معلومة أضلاعه عبر مساحة المثلث ومحيطه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_inscribed_circle_perimeter_area',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 360, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 175, labelDx: -12, labelDy: -8 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٣ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٣ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٠ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: 'نق = ؟' },
      ],
      circles: [{ id: 'cIn', centerId: 'pM', radius: 60, fillColor: 'rgba(29, 78, 216, 0.05)' }],
      angles: [{ id: 'angD', aId: 'pM', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'power_of_point_tangent_chord_lengths',
    titleAr: 'تطبيق قوة النقطة: أ ب² = أ جـ × أ د (مماس وقاطع)',
    titleEn: 'Tangent-Secant Power of a Point Length Solve',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'حساب طول الجزء أ جـ أو المماس أ ب باستخدام العلاقة أ ب² = أ جـ × أ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_of_point_tangent_chord_lengths',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 280, y: 165, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 95, y: 95, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 268, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 196, y: 146, labelDx: -10, labelDy: 14 },
        { id: 'pD', label: 'د', x: 356, y: 205, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم', color: '#1d4ed8' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: 'س سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 86, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_sector_central_angle_arc',
    titleAr: 'القطاع الدائري: طول القوس والزاوية المركزية ونصف القطر',
    titleEn: 'Circular Sector Central Angle and Arc Length',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'قطاع دائري نصف قطره ١٢ سم وطول قوسه ٤ط سم لإيجاد قياس زاويته المركزية بالدرجات والراديان',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_sector_central_angle_arc',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 165, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 162, y: 100, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 318, y: 100, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '١٢ سم', color: '#1d4ed8' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', label: '١٢ سم', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 101, style: 'dashed', color: '#94a3b8' }],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: 'هـ° = ؟', color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(29, 78, 216, 0.14)' }],
      labels: [{ id: 'lArc', x: 240, y: 50, text: 'ل = ٤ط سم', color: '#0f172a' }],
    }),
  },
  {
    key: 'shaded_circle_square_difference',
    titleAr: 'مساحة مظللة: مثلث قائم وتره قطر الدائرة (ط - ١)',
    titleEn: 'Shaded Area: Circle Minus Inscribed Square / Triangles',
    gradeBand: 'preparatory',
    category: 'مساحات مظللة',
    descAr: 'دائرة نصف قطرها نق ومربع مرسوم داخلها برؤوسه على المحيط لإيجاد المساحة بينهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_circle_square_difference',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -12, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 175, y: 85, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 305, y: 85, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 305, y: 215, labelDx: 12, labelDy: 10 },
        { id: 'pD', label: 'د', x: 175, y: 215, labelDx: -12, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8', label: 'قطر = ١٤ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 92, fillColor: 'rgba(29, 78, 216, 0.16)' }],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [{ id: 'fSq', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: '#ffffff' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_two_concentric_sector_ring',
    titleAr: 'قطاع حلقي مظلل بين دائرتين متحدتي المركز',
    titleEn: 'Shaded Annular Sector Between Concentric Circles',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'مساحة الجزء المحصور بين نصفي القطرين نق١ = ١٠ سم ونق٢ = ٦ سم بزاوية ٩٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_two_concentric_sector_ring',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 175, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 240, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 350, y: 175, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 112, labelDx: -12, labelDy: -8 },
        { id: 'pD', label: 'د', x: 303, y: 175, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA' },
        { id: 'sMB', fromId: 'pM', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '٤ سم' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [
        { id: 'cOut', centerId: 'pM', radius: 110, fillColor: 'rgba(15, 23, 42, 0.02)' },
        { id: 'cIn', centerId: 'pM', radius: 63, fillColor: '#ffffff' },
      ],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [{ id: 'fRing', pointIds: ['pA', 'pB', 'pD', 'pC'], fillColor: 'rgba(29, 78, 216, 0.15)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_triangle_three_corner_circles',
    titleAr: 'مثلث قائم برؤوسه ثلاث دوائر متماسة مثنى مثنى',
    titleEn: 'Right Triangle With Three Corner Tangent Circles',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'أطوال أضلاع المثلث القائم ٦، ٨، ١٠ سم تحدد أنصاف أقطار الدوائر الثلاث المتماسة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_triangle_three_corner_circles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 90, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 165, y: 210, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 325, y: 210, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', label: '١٠ سم' },
      ],
      circles: [
        { id: 'cA', centerId: 'pA', radius: 80, fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cB', centerId: 'pB', radius: 40, fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cC', centerId: 'pC', radius: 120, fillColor: 'rgba(29, 78, 216, 0.06)' },
      ],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'shaded_semicircle_two_inner_semicircles',
    titleAr: 'دائرتان داخل دائرة كبرى (قطراهما مجموعهما قطر الكبرى)',
    titleEn: 'Arbelos Nested Circles Inside Large Circle',
    gradeBand: 'secondary',
    category: 'مساحات مظللة',
    descAr: 'قطر الدائرة الكبرى أ ب مقسم عند جـ إلى دائرتين صغيرتين لحساب نسبة المحيطين أو المساحة المظللة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_semicircle_two_inner_semicircles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 130, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 350, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 218, y: 150, labelDx: -6, labelDy: -12 },
        { id: 'pO1', label: '', x: 174, y: 150, hidden: true },
        { id: 'pO2', label: '', x: 284, y: 150, hidden: true },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', label: '٦ سم' },
      ],
      circles: [
        { id: 'cBig', centerId: 'pM', radius: 110, fillColor: 'rgba(29, 78, 216, 0.16)' },
        { id: 'cS1', centerId: 'pO1', radius: 44, fillColor: '#ffffff' },
        { id: 'cS2', centerId: 'pO2', radius: 66, fillColor: '#ffffff' },
      ],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'parallel_three_transversal_x_y',
    titleAr: 'التوازي ومعادلات س وص في زوايا التناظر والتبادل',
    titleEn: 'Parallel Lines Two-Variable X & Y Angle System',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'أ ب ∥ جـ د، إيجاد قيمتي س وص بمعلومية زاوية بالتبادل وزاوية بالتحالف',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_three_transversal_x_y',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 95, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 385, y: 95, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 95, y: 205, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 385, y: 205, labelDx: 12, labelDy: 12 },
        { id: 'pM', label: 'م', x: 205, y: 95, labelDx: -12, labelDy: -10 },
        { id: 'pN', label: 'ن', x: 280, y: 205, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, arrowStart: true, arrowEnd: true },
        { id: 'sMN', fromId: 'pM', toId: 'pN', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'ang1', aId: 'pB', vertexId: 'pM', cId: 'pN', label: '٥٥°' },
        { id: 'ang2', aId: 'pC', vertexId: 'pN', cId: 'pM', label: '(٢س - ٥)°', color: '#1d4ed8' },
        { id: 'ang3', aId: 'pD', vertexId: 'pN', cId: 'pM', label: 'ص°' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'isosceles_exterior_angle_110',
    titleAr: 'مثلث متساوي الساقين بزاوية خارجة معلومة',
    titleEn: 'Isosceles Triangle With Exterior Angle Given',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ ب = أ جـ والزاوية الخارجة عند جـ = ١١٠° لحساب زاوية الرأس أ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_exterior_angle_110',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 395, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '؟', color: '#1d4ed8' },
        { id: 'angExt', aId: 'pA', vertexId: 'pC', cId: 'pD', label: '١١٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_area_hypotenuse_altitude',
    titleAr: 'إيجاد الارتفاع الساقط على الوتر من مساحة المثلث القائم',
    titleEn: 'Altitude to Hypotenuse via Area Formula (ab / c)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'طولا ضلعي القائمة ٩ سم و١٢ سم، إيجاد الوتر ثم الارتفاع العمودي عليه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_area_hypotenuse_altitude',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 175, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 380, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 175, y: 225, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٩ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: 'ع = ؟' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'pythagoras_double_right_chain',
    titleAr: 'تطبيق فيثاغورس المزدوج في مثلثين قائمين متلاصقين',
    titleEn: 'Chained Double Right Triangles Pythagoras Problem',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'حساب الوتر المشترك أ جـ أولاً ثم إيجاد جـ د أو أ د في المثلث القائم الثاني',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pythagoras_double_right_chain',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 95, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 120, y: 225, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 250, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 375, y: 125, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٣ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٤ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '١٢ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '؟ سم', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pD', isRight: true },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pA', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'congruent_triangles_asa_vertical',
    titleAr: 'تطابق مثلثين بزاويتين وضلع واصل مع التقابل بالرأس',
    titleEn: 'Congruent Triangles ASA With Vertical Angles',
    gradeBand: 'preparatory',
    category: 'تطابق وتشابه',
    descAr: 'جـ منتصف أ ب، زاويتا أ وب قائمتان أو متساويتان لإثبات التطابق بالزاويتين والضلع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_asa_vertical',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
        { id: 'pA', label: 'أ', x: 120, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 360, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 120, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 360, y: 235, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٥ سم', parallelArrows: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '؟', parallelArrows: 1, color: '#1d4ed8' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pC', vertexId: 'pA', cId: 'pM', isRight: true },
        { id: 'angB', aId: 'pD', vertexId: 'pB', cId: 'pM', isRight: true },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pC', 'pM'], fillColor: 'rgba(29, 78, 216, 0.07)' },
        { id: 'f2', pointIds: ['pB', 'pD', 'pM'], fillColor: 'rgba(29, 78, 216, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'similar_polygons_perimeter_area_ratio',
    titleAr: 'مضلعان متشابهان: نسبة المحيطين ونسبة المساحتين (ك و ك²)',
    titleEn: 'Similar Polygons Perimeter Ratio vs Area Ratio k²',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'نسبة ضلعين متناظرين ٢ : ٣ لإيجاد محيط أو مساحة المضلع الأكبر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'similar_polygons_perimeter_area_ratio',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 80, y: 105, labelDx: -10, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 165, y: 105, labelDx: 10, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 185, y: 195, labelDx: 12, labelDy: 10 },
        { id: 'pD', label: 'د', x: 95, y: 195, labelDx: -12, labelDy: 10 },
        { id: 'pA1', label: "أ'", x: 245, y: 72, labelDx: -10, labelDy: -10 },
        { id: 'pB1', label: "ب'", x: 372, y: 72, labelDx: 10, labelDy: -10 },
        { id: 'pC1', label: "جـ'", x: 402, y: 208, labelDx: 12, labelDy: 10 },
        { id: 'pD1', label: "د'", x: 267, y: 208, labelDx: -12, labelDy: 10 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pD', label: '٤ سم' },
        { id: 's4', fromId: 'pD', toId: 'pA' },
        { id: 's5', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8' },
        { id: 's6', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8' },
        { id: 's7', fromId: 'pC1', toId: 'pD1', color: '#1d4ed8', label: '٦ سم' },
        { id: 's8', fromId: 'pD1', toId: 'pA1', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.06)' },
        { id: 'f2', pointIds: ['pA1', 'pB1', 'pC1', 'pD1'], fillColor: 'rgba(29, 78, 216, 0.08)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_side_heights_area',
    titleAr: 'متوازي أضلاع بارتفاعين مختلفين على قاعدتيه',
    titleEn: 'Parallelogram With Two Different Altitudes',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'أ ب جـ د متوازي أضلاع فيه القاعدة × الارتفاع المناظر = القاعدة الأخرى × الارتفاع المناظر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_side_heights_area',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pD', label: 'د', x: 155, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 380, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 315, y: 222, labelDx: 12, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 90, y: 222, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 155, y: 222, labelDx: 0, labelDy: 16 },
        { id: 'pF', label: 'و', x: 342, y: 162, labelDx: 14, labelDy: 6 },
      ],
      segments: [
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', style: 'dashed', color: '#1d4ed8', label: '٤ سم' },
        { id: 'sDF', fromId: 'pD', toId: 'pF', style: 'dashed', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pB', isRight: true },
        { id: 'angF', aId: 'pD', vertexId: 'pF', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'kite_symmetry_angles_chase',
    titleAr: 'الشكل الطائرة الورقية (حساب زواياه بمعلومية زاويتين)',
    titleEn: 'Kite Symmetry Opposite Equal Angles',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'أ ب = أ د وجـ ب = جـ د ⇐ زاوية ب = زاوية د ومحور التماثل أ جـ ينصف أ وجـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'kite_symmetry_angles_chase',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 130, labelDx: -14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 335, y: 130, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 252, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sCB', fromId: 'pC', toId: 'pB', ticks: 2 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '١٠٠°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '٦٠°' },
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_hexagon_circumradius_side',
    titleAr: 'السداسي المنتظم وطول ضلعه يساوي نصف قطر الدائرة المحيطة',
    titleEn: 'Regular Hexagon Side Equals Circumradius (R = s)',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'تقسيم السداسي المنتظم إلى ٦ مثلثات متساوية الأضلاع لحساب المساحة ونصف القطر',
    build: (numeralMode = 'arabic_indic') => {
      const cx = 240;
      const cy = 150;
      const r = 95;
      const lbls = ['أ', 'ب', 'جـ', 'د', 'هـ', 'و'];
      const pts: GeometryPoint[] = Array.from({ length: 6 }, (_, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        return {
          id: `p${i}`,
          label: lbls[i],
          x: Math.round(cx + Math.cos(ang) * r),
          y: Math.round(cy + Math.sin(ang) * r),
          labelDx: Math.round(Math.cos(ang) * 14),
          labelDy: Math.round(Math.sin(ang) * 14),
        };
      });
      pts.push({ id: 'pM', label: 'م', x: cx, y: cy, labelDx: 0, labelDy: -14 });
      const segs: GeometrySegment[] = Array.from({ length: 6 }, (_, i) => ({
        id: `s${i}`,
        fromId: `p${i}`,
        toId: `p${(i + 1) % 6}`,
        ticks: 1 as const,
        label: i === 0 ? '٦ سم' : undefined,
      }));
      segs.push({ id: 'r1', fromId: 'pM', toId: 'p0', style: 'dashed', color: '#1d4ed8' });
      segs.push({ id: 'r2', fromId: 'pM', toId: 'p1', style: 'dashed', color: '#1d4ed8', label: 'نق = ؟' });
      return {
        presetKey: 'regular_hexagon_circumradius_side',
        width: 480,
        height: 300,
        numeralMode,
        scaleUnitPerPx: 0.04,
        unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
        points: pts,
        segments: segs,
        circles: [{ id: 'cOut', centerId: 'pM', radius: r, style: 'dashed', color: '#94a3b8' }],
        angles: [{ id: 'angM', aId: 'p0', vertexId: 'pM', cId: 'p1', label: '٦٠°', color: '#1d4ed8' }],
        fills: [{ id: 'f1', pointIds: ['pM', 'p0', 'p1'], fillColor: 'rgba(29, 78, 216, 0.12)' }],
        labels: [],
      };
    },
  },
  {
    key: 'circle_inscribed_square_quarter_sector',
    titleAr: 'ربع دائرة داخلها مثلث قائم أو مستطيل (إيجاد نصف القطر بقطر المستطيل)',
    titleEn: 'Rectangle Inscribed in Quarter Circle (Diagonal = Radius)',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'مستطيل م ب د هـ محصور داخل ربع دائرة مركزها م ⇐ القطر م د = ب هـ = نق',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_inscribed_square_quarter_sector',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 145, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 145, y: 75, labelDx: -14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 300, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 145, y: 128, labelDx: -14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 262, y: 128, labelDx: 12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 262, y: 230, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA' },
        { id: 'sMC', fromId: 'pM', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٨ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: '٦ سم' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#1d4ed8', label: 'نق = ؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 155, style: 'dashed', color: '#94a3b8' }],
      angles: [
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pC', isRight: true },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pM', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pM', 'pB', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'tangent_angle_between_two_tangents_180',
    titleAr: 'مماسان من نقطة خارجية والزاوية المركزية المكملة (مجموعهما ١٨٠°)',
    titleEn: 'Angle Between Two Tangents Supplements Central Angle (180°)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'الشكل أ ب م جـ رباعي دائري فيه زاويتا التماس ٩٠° ⇐ أ + م = ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_angle_between_two_tangents_180',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 295, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 95, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 255, y: 74, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 255, y: 226, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#1d4ed8' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 86, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pM', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pM', isRight: true },
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°' },
        { id: 'angM', aId: 'pB', vertexId: 'pM', cId: 'pC', label: '؟', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'inscribed_angle_arc_percentage',
    titleAr: 'الزاوية المحيطية المقابلة لقوس قياسه ربع أو ثلث الدائرة',
    titleEn: 'Inscribed Angle Subtending Fractional Circle Arc',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'حساب قياس الزاوية المحيطية بمعلومية نسبة القوس المقابل من الدائرة (٣٦٠°)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_angle_arc_percentage',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 175, y: 80, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 145, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#1d4ed8' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angM', aId: 'pB', vertexId: 'pM', cId: 'pC', isRight: true, color: '#1d4ed8' },
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '؟' },
      ],
      fills: [{ id: 'f1', pointIds: ['pM', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'similar_butterfly_parallel_chords_circle',
    titleAr: 'وتران متقاطعان ومتشابهان في الدائرة (تشابه أ هـ جـ مع د هـ ب)',
    titleEn: 'Intersecting Chords Similar Triangles Inside Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'إثبات تشابه المثلثين أ هـ جـ ود هـ ب من تساوي الزوايا المحيطية وتناسب الأضلاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'similar_butterfly_parallel_chords_circle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 165, y: 92, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 322, y: 198, labelDx: 14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 155, y: 192, labelDx: -14, labelDy: 8 },
        { id: 'pD', label: 'د', x: 318, y: 96, labelDx: 14, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 245, y: 147, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم', color: '#1d4ed8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٦ سم', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pC', 'pE'], fillColor: 'rgba(29, 78, 216, 0.09)' },
        { id: 'f2', pointIds: ['pB', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.09)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_projection_altitude_mean',
    titleAr: 'الارتفاع في المثلث القائم وسط هندسي لمسقطي الضلعين (ع² = د ب × د جـ)',
    titleEn: 'Geometric Mean Altitude Theorem (h² = p × q)',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ د² = ب د × د جـ لحساب طول الارتفاع أ د بمعلومية جزئي الوتر ٤ سم و ٩ سم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_projection_altitude_mean',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 95, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 185, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 385, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٩ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', label: 'ع = ؟' },
      ],
      circles: [],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_parallel_line_equal_ratio_cuts',
    titleAr: 'مستقيم يوازي أحد أضلاع المثلث ويقسم الضلعين الآخرين بنسبة معطاة',
    titleEn: 'Line Parallel to Triangle Side Divides Other Two Sides',
    gradeBand: 'secondary',
    category: 'تشابه وتناسب',
    descAr: 'د هـ ∥ ب جـ ⇐ أ د / د ب = أ هـ / هـ جـ وحساب الطول المجهول س',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_parallel_line_equal_ratio_cuts',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 235, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 175, y: 143, labelDx: -14, labelDy: -6 },
        { id: 'pE', label: 'هـ', x: 305, y: 143, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٤ سم' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', label: '٦ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', label: '٦ سم' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', label: 'س سم', color: '#1d4ed8' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.07)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_polygon_interior_angle_solve',
    titleAr: 'إيجاد عدد أضلاع مضلع منتظم بمعلومية زاويته الداخلية',
    titleEn: 'Find Number of Sides From Regular Polygon Interior Angle',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'الزاوية الداخلية بين كل ضلعين متتاليين ١٣٥° أو ١٥٠° لحساب عدد الأضلاع ن',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_polygon_interior_angle_solve',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 185, labelDx: -12, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 185, y: 120, labelDx: -10, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 280, y: 120, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 350, y: 185, labelDx: 12, labelDy: 10 },
        { id: 'pX', label: '', x: 365, y: 120, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sCX', fromId: 'pC', toId: 'pX', style: 'dashed', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١٣٥°' },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '١٣٥°' },
        { id: 'angExt', aId: 'pD', vertexId: 'pC', cId: 'pX', label: '؟', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [{ id: 'lN', x: 232, y: 225, text: 'عدد الأضلاع ن = ؟', color: '#1d4ed8' }],
    }),
  },
  {
    key: 'right_triangle_circumcircle_diameter',
    titleAr: 'وتر المثلث القائم هو قطر الدائرة المارة برؤوسه الثلاثة',
    titleEn: 'Hypotenuse of Right Triangle Is Circumcircle Diameter',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب جـ مثلث قائم في ب ⇐ مركز الدائرة الخارجة يقع في منتصف الوتر أ جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_circumcircle_diameter',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 145, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 335, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 205, y: 62, labelDx: -10, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1, color: '#1d4ed8' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 1, color: '#1d4ed8' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', style: 'dashed', ticks: 1, color: '#1d4ed8', label: 'نق' },
      ],
      circles: [{ id: 'cOut', centerId: 'pM', radius: 95, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'circle_inscribed_polygon_angles_sum',
    titleAr: 'خماسي أو سداسي مرسوم داخل دائرة وحساب الزوايا المحيطية',
    titleEn: 'Cyclic Pentagon Inscribed Angles Sum Problem',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'مضلع مرسوم برؤوسه على الدائرة مع أقطار متقاطعة لحساب الزوايا من الأقواس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_inscribed_polygon_angles_sum',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 150, y: 120, labelDx: -14, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 184, y: 227, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 296, y: 227, labelDx: 12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 330, y: 120, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB' },
        { id: 's2', fromId: 'pB', toId: 'pC' },
        { id: 's3', fromId: 'pC', toId: 'pD' },
        { id: 's4', fromId: 'pD', toId: 'pE' },
        { id: 's5', fromId: 'pE', toId: 'pA' },
        { id: 'd1', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
        { id: 'd2', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [{ id: 'cOut', centerId: 'pM', radius: 95, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١١٠°' },
        { id: 'angE', aId: 'pA', vertexId: 'pE', cId: 'pD', label: '١١٥°' },
        { id: 'angCAD', aId: 'pC', vertexId: 'pA', cId: 'pD', label: '؟', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'triangle_midpoints_three_perimeters',
    titleAr: 'مثلث المنتصفات داخل مثلث (محيطه يساوي نصف محيط المثلث الكبير)',
    titleEn: 'Medial Triangle Perimeter Equals Half Original Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'د، هـ، و منتصفات الأضلاع ⇐ محيط المثلث د هـ و = ½ محيط أ ب جـ ومساحته = ¼ المساحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_midpoints_three_perimeters',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 175, y: 145, labelDx: -14, labelDy: -6 },
        { id: 'pE', label: 'هـ', x: 305, y: 145, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 240, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١٢ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', label: '١٠ سم' },
        { id: 'm1', fromId: 'pD', toId: 'pE', color: '#1d4ed8' },
        { id: 'm2', fromId: 'pE', toId: 'pF', color: '#1d4ed8' },
        { id: 'm3', fromId: 'pF', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'parallel_lines_z_f_combined',
    titleAr: 'التبادل والتناظر معاً في شكل هندسي متداخل',
    titleEn: 'Combined Alternate & Corresponding Angles With Parallel Lines',
    gradeBand: 'preparatory',
    category: 'زوايا وتوازي',
    descAr: 'أ ب ∥ جـ د وب جـ ∥ د هـ لإثبات علاقة أو إيجاد قيمة زاوية هـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_lines_z_f_combined',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 95, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 255, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 185, y: 215, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 355, y: 215, labelDx: 12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 395, y: 125, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 2, color: '#1d4ed8' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 2, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٢°' },
        { id: 'angD', aId: 'pC', vertexId: 'pD', cId: 'pE', label: '؟', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_45_isosceles_solve',
    titleAr: 'مثلث قائم متساوي الساقين (٤٥° - ٤٥° - ٩٠°)',
    titleEn: 'Right Isosceles Triangle 45-45-90',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ ب = ب جـ وقياس ب = ٩٠° لحساب زاويتي أ وجـ أو طول الوتر أ جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_45_isosceles_solve',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 165, y: 225, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 315, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '٥ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_with_external_isosceles',
    titleAr: 'مثلث متساوي الأضلاع ملتصق بمثلث متساوي الساقين (تجميع الزوايا)',
    titleEn: 'Equilateral Triangle Joined With Isosceles Triangle',
    gradeBand: 'preparatory',
    category: 'مثلثات',
    descAr: 'أ ب جـ متساوي الأضلاع وأ جـ د متساوي الساقين لحساب قياس (ب جـ د)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_with_external_isosceles',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 190, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 275, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 385, y: 120, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 2, color: '#1d4ed8' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 2, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٤٠°', color: '#1d4ed8' },
        { id: 'angBCD', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '؟' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.05)' },
        { id: 'f2', pointIds: ['pA', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_side_bisector_triangle_area',
    titleAr: 'قطر متوازي الأضلاع ومتوسط أحد نصفيه (نسبة المساحة ¼)',
    titleEn: 'Parallelogram Divided Into Equal-Area Triangles by Medians',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'أ ب جـ د متوازي أضلاع فيه هـ منتصف ب جـ ⇐ مساحة أ ب هـ = ربع مساحة متوازي الأضلاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_side_bisector_triangle_area',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم²' : 'cm²',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 380, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 222, labelDx: 12, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 100, y: 222, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 212, y: 222, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 2 },
        { id: 'sBE', fromId: 'pB', toId: 'pE', ticks: 1 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pE'], fillColor: 'rgba(29, 78, 216, 0.13)' }],
      labels: [],
    }),
  },
  {
    key: 'rhombus_half_diagonals_side_solve',
    titleAr: 'المعين: حساب طول الضلع والمحيط من القطرين بفيثاغورس',
    titleEn: 'Rhombus Side & Perimeter From Two Diagonals',
    gradeBand: 'preparatory',
    category: 'رباعيات',
    descAr: 'قطرا المعين ١٢ سم و١٦ سم متعامدان وينصف كل منهما الآخر ⇐ الضلع = ١٠ سم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_half_diagonals_side_solve',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 365, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -12, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '؟', color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAM', fromId: 'pA', toId: 'pM', style: 'dashed', label: '٦ سم' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', style: 'dashed', label: '٨ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pD', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'square_area_from_diagonal',
    titleAr: 'حساب مساحة المربع بمعلومية طول قطره فقط (½ ق²)',
    titleEn: 'Square Area From Diagonal Only (d² / 2)',
    gradeBand: 'primary',
    category: 'مضلعات ومساحات',
    descAr: 'مربع طول قطره ١٠ سم لإيجاد مساحته باستخدام نصف مربع القطر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'square_area_from_diagonal',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 315, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 315, y: 225, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 165, y: 225, labelDx: -12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '١٠ سم' },
      ],
      circles: [],
      angles: [{ id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_pentagon_exterior_interior',
    titleAr: 'الخماسي المنتظم (الزاوية الداخلية ١٠٨° والخارجية ٧٢°)',
    titleEn: 'Regular Pentagon Interior 108° & Exterior 72° Angles',
    gradeBand: 'preparatory',
    category: 'مضلعات ومساحات',
    descAr: 'خماسي منتظم مع امتداد أحد أضلاعه لإيجاد الزاوية الخارجية أو الداخلية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_pentagon_exterior_interior',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 125, labelDx: -14, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 182, y: 235, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 298, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 335, y: 125, labelDx: 14, labelDy: -4 },
        { id: 'pX', label: 'س', x: 392, y: 235, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 's2', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 's3', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 's4', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 's5', fromId: 'pE', toId: 'pA', ticks: 1 },
        { id: 'sExt', fromId: 'pD', toId: 'pX', style: 'dashed', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angD', aId: 'pC', vertexId: 'pD', cId: 'pE', label: '١٠٨°' },
        { id: 'angExt', aId: 'pE', vertexId: 'pD', cId: 'pX', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_chord_angle_from_center_arc',
    titleAr: 'حساب قياس القوس والزاوية المركزية من مثلث متساوي الساقين في الدائرة',
    titleEn: 'Isosceles Triangle Made by Two Radii & Chord in Circle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'م أ = م ب = نق ⇐ المثلث م أ ب متساوي الساقين لإيجاد زاوية المركز ثم طول أو قياس القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_chord_angle_from_center_arc',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 165, y: 205, labelDx: -14, labelDy: 8 },
        { id: 'pB', label: 'ب', x: 315, y: 205, labelDx: 14, labelDy: 8 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', ticks: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 93, fillColor: 'rgba(15, 23, 42, 0.02)' }],
      angles: [
        { id: 'angA', aId: 'pM', vertexId: 'pA', cId: 'pB', label: '٣٨°' },
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_two_tangents_perimeter_triangle',
    titleAr: 'مثلث محيط بدائرة: حساب المحيط من القطع المماسة من الرؤوس',
    titleEn: 'Triangle Circumscribing Incircle Tangent Segments',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'القطعتان المماستان من كل رأس متساويتان ⇐ محيط المثلث يساوي ضعف مجموع ثلاث قطع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_two_tangents_perimeter_triangle',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 360, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 175, hidden: true },
        { id: 'pD', label: 'د', x: 185, y: 136, labelDx: -14, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 295, y: 136, labelDx: 14, labelDy: -4 },
        { id: 'pF', label: 'و', x: 240, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1, label: '٤ سم', color: '#1d4ed8' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 2, label: '٥ سم' },
        { id: 'sBF', fromId: 'pB', toId: 'pF', ticks: 2 },
        { id: 'sCE', fromId: 'pC', toId: 'pE', ticks: 3, label: '٦ سم' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', ticks: 3 },
      ],
      circles: [{ id: 'cIn', centerId: 'pM', radius: 60, fillColor: 'rgba(29, 78, 216, 0.04)' }],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
  // =========================================================================
  // 42 PURE PLANE GEOMETRY PRESETS (Theorems, Circles, Polygons & Similarity)
  // =========================================================================
  {
    key: 'varignon_midpoint_parallelogram',
    titleAr: 'نظرية فارينيون: منصفات أضلاع الرباعي تشكل متوازي أضلاع',
    titleEn: 'Varignon Midpoint Parallelogram',
    gradeBand: 'secondary',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'الشكل الناتج من تنصيف أضلاع أي شكل رباعي يكون متوازي أضلاع مساحته نصف مساحة الرباعي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'varignon_midpoint_parallelogram',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 340, y: 55, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 385, y: 235, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 95, y: 245, labelDx: -14, labelDy: 10 },
        { id: 'pE', label: 'س', x: 235, y: 62.5, labelDx: 0, labelDy: -14 },
        { id: 'pF', label: 'ص', x: 362.5, y: 145, labelDx: 16, labelDy: 0 },
        { id: 'pG', label: 'ع', x: 240, y: 240, labelDx: 0, labelDy: 16 },
        { id: 'pH', label: 'ل', x: 112.5, y: 157.5, labelDx: -16, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'sFG', fromId: 'pF', toId: 'pG', color: '#1d4ed8', parallelArrows: 2 },
        { id: 'sGH', fromId: 'pG', toId: 'pH', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'sHE', fromId: 'pH', toId: 'pE', color: '#1d4ed8', parallelArrows: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
      ],
      circles: [],
      angles: [],
      fills: [{ id: 'fVar', pointIds: ['pE', 'pF', 'pG', 'pH'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'ptolemy_cyclic_quad_diagonals',
    titleAr: 'نظرية بطليموس في الرباعي الدائري',
    titleEn: "Ptolemy's Cyclic Quadrilateral Theorem",
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'في الرباعي الدائري: أ جـ × ب د = أ ب × جـ د + ب جـ × أ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'ptolemy_cyclic_quad_diagonals',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 185, y: 65, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 325, y: 85, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 210, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 145, y: 195, labelDx: -16, labelDy: 8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٧ سم' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 105 }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'power_point_two_secants',
    titleAr: 'قاطعان متقاطعان خارج الدائرة (قوة نقطة)',
    titleEn: 'Power of a Point: Two External Secants',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'هـ أ × هـ ب = هـ جـ × هـ د عند تقاطع القاطعين خارج الدائرة في هـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_point_two_secants',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 205, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 405, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 278, y: 104, labelDx: 4, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 152, y: 66, labelDx: -10, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 278, y: 196, labelDx: 4, labelDy: 16 },
        { id: 'pD', label: 'د', x: 152, y: 234, labelDx: -10, labelDy: 14 },
      ],
      segments: [
        { id: 'sEA', fromId: 'pE', toId: 'pA', label: '٤ سم', color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', label: '٣ سم', color: '#1d4ed8' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: 'س' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 94 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'power_point_tangent_secant',
    titleAr: 'مماس وقاطع من نقطة خارج الدائرة',
    titleEn: 'Tangent-Secant Theorem',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'مربع طول القطعة المماسة يساوي حاصل ضرب الجزء الخارجي في القاطع كله',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_point_tangent_secant',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 195, y: 165, labelDx: 0, labelDy: 16 },
        { id: 'pP', label: 'هـ', x: 405, y: 80, labelDx: 14, labelDy: -8 },
        { id: 'pT', label: 'ت', x: 215, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 274, y: 133, labelDx: 10, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 120, y: 205, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sPT', fromId: 'pP', toId: 'pT', label: '٦ سم', color: '#1d4ed8' },
        { id: 'sPA', fromId: 'pP', toId: 'pA', label: '٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'س' },
        { id: 'sMT', fromId: 'pM', toId: 'pT', style: 'dashed', color: '#64748b' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 87 }],
      angles: [{ id: 'aT', aId: 'pM', vertexId: 'pT', cId: 'pP', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'power_point_two_chords',
    titleAr: 'تقاطع وترين داخل الدائرة (أ هـ × هـ ب = جـ هـ × هـ د)',
    titleEn: 'Intersecting Chords Theorem',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'إذا تقاطع وتران داخل دائرة فإن حاصل ضرب جزأي الوتر الأول يساوي حاصل ضرب جزأي الثاني',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_point_two_chords',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pE', label: 'هـ', x: 225, y: 145, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 145, y: 112, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 325, y: 186, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 270, y: 55, labelDx: 10, labelDy: -12 },
        { id: 'pD', label: 'د', x: 175, y: 226, labelDx: -12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE', label: '٤ سم', color: '#1d4ed8' },
        { id: 'sEB', fromId: 'pE', toId: 'pB', label: '٦ سم', color: '#1d4ed8' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', label: '٣ سم' },
        { id: 'sED', fromId: 'pE', toId: 'pD', label: 'س' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'apollonius_median_theorem',
    titleAr: 'نظرية أبولونيوس لطول المتوسط في المثلث',
    titleEn: "Apollonius's Median Length Theorem",
    gradeBand: 'secondary',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'أ ب² + أ جـ² = ٢ (أ د² + ب د²) حيث أ د متوسط في المثلث أ ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'apollonius_median_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 210, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1, label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1, label: '٤ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', label: '؟', style: 'dashed' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'angle_bisector_interior_ratio',
    titleAr: 'نظرية منصف الزاوية الداخلي في المثلث',
    titleEn: 'Interior Angle Bisector Ratio Theorem',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'المنصف الداخلي لزاوية رأس يقسم القاعدة إلى جزأين النسبة بينهما كنسبة الضلعين الآخرين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angle_bisector_interior_ratio',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 215, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 228, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم', color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: 'س', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#059669' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pD', color: '#059669' },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', color: '#059669' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'angle_bisector_exterior_ratio',
    titleAr: 'نظرية منصف الزاوية الخارجي في المثلث',
    titleEn: 'Exterior Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'المنصف للزاوية الخارجة يقطع امتداد الضلع المقابل بحيث ب د / جـ د = أ ب / أ جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angle_bisector_exterior_ratio',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pE', label: 'هـ', x: 155, y: 40, labelDx: -10, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 190, y: 95, labelDx: -14, labelDy: -4 },
        { id: 'pB', label: 'ب', x: 100, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 245, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 400, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', style: 'dashed' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', style: 'dashed', label: 'س' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pE', vertexId: 'pA', cId: 'pD', color: '#1d4ed8' },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'napoleon_outer_equilateral',
    titleAr: 'مثلثات نابليون المتساوية الأضلاع على أضلاع مثلث',
    titleEn: "Napoleon's Outer Equilateral Triangles",
    gradeBand: 'secondary',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'إنشاء مثلثات متساوية الأضلاع خارجياً على كل ضلع من أضلاع مثلث كيفي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'napoleon_outer_equilateral',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 115, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 170, y: 205, labelDx: -12, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 300, y: 205, labelDx: 12, labelDy: 10 },
        { id: 'pP', label: 'س', x: 108, y: 132, labelDx: -12, labelDy: -6 },
        { id: 'pQ', label: 'ص', x: 330, y: 80, labelDx: 12, labelDy: -10 },
        { id: 'pR', label: 'ع', x: 235, y: 278, labelDx: 0, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAP', fromId: 'pA', toId: 'pP', ticks: 1, color: '#1d4ed8' },
        { id: 'sBP', fromId: 'pB', toId: 'pP', ticks: 1, color: '#1d4ed8' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 2 },
        { id: 'sAQ', fromId: 'pA', toId: 'pQ', ticks: 2, color: '#059669' },
        { id: 'sCQ', fromId: 'pC', toId: 'pQ', ticks: 2, color: '#059669' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 3 },
        { id: 'sBR', fromId: 'pB', toId: 'pR', ticks: 3, color: '#7c3aed' },
        { id: 'sCR', fromId: 'pC', toId: 'pR', ticks: 3, color: '#7c3aed' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'fCore', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'orthocenter_altitude_concurrency',
    titleAr: 'المركز القائم: نقطة تلاقي ارتفاعات المثلث',
    titleEn: 'Orthocenter (Concurrency of Triangle Altitudes)',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'الارتفاعات الثلاثة للمثلث تتلاقى في نقطة واحدة (المركز القائم ح)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'orthocenter_altitude_concurrency',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 210, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 210, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 277, y: 133, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 168, y: 135, labelDx: -14, labelDy: -6 },
        { id: 'pH', label: 'ح', x: 210, y: 168, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8', style: 'dashed' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'aE', aId: 'pB', vertexId: 'pE', cId: 'pC', isRight: true },
        { id: 'aF', aId: 'pC', vertexId: 'pF', cId: 'pA', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'circumcenter_perpendicular_bisectors',
    titleAr: 'مركز الدائرة الخارجة: تلاقي محاور الأضلاع',
    titleEn: 'Circumcenter & Perpendicular Bisectors',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'محاور أضلاع المثلث تتلاقى في مركز الدائرة المارة برؤوسه (م أ = م ب = م جـ)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circumcenter_perpendicular_bisectors',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pO', label: 'م', x: 240, y: 155, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 200, y: 60, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 145, y: 195, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 340, y: 185, labelDx: 14, labelDy: 8 },
        { id: 'pD', label: 'د', x: 242.5, y: 190, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sOA', fromId: 'pO', toId: 'pA', color: '#1d4ed8', ticks: 1 },
        { id: 'sOB', fromId: 'pO', toId: 'pB', color: '#1d4ed8', ticks: 1 },
        { id: 'sOC', fromId: 'pO', toId: 'pC', color: '#1d4ed8', ticks: 1 },
        { id: 'sOD', fromId: 'pO', toId: 'pD', style: 'dashed', color: '#64748b' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 103 }],
      angles: [{ id: 'aD', aId: 'pO', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'incenter_angle_bisectors_radius',
    titleAr: 'مركز الدائرة الداخلة: تلاقي منصفات الزوايا',
    titleEn: 'Incenter & Inscribed Circle Radius',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'منصفات زوايا المثلث تتلاقى في مركز الدائرة الداخلة ويبعد بعداً متساوياً عن الأضلاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'incenter_angle_bisectors_radius',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pI', label: 'م', x: 240, y: 180, labelDx: 14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 240, y: 240, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sBI', fromId: 'pB', toId: 'pI', style: 'dashed', color: '#059669' },
        { id: 'sCI', fromId: 'pC', toId: 'pI', style: 'dashed', color: '#059669' },
        { id: 'sAI', fromId: 'pA', toId: 'pI', style: 'dashed', color: '#059669' },
        { id: 'sID', fromId: 'pI', toId: 'pD', color: '#1d4ed8', label: 'نق' },
      ],
      circles: [{ id: 'cIn', centerId: 'pI', radius: 60 }],
      angles: [{ id: 'aD', aId: 'pI', vertexId: 'pD', cId: 'pC', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'centroid_two_thirds_median',
    titleAr: 'تلاقي المتوسطات: تقسم بنسبة ٢ : ١ من جهة الرأس',
    titleEn: 'Centroid 2:1 Median Division Property',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'نقطة تلاقي متوسطات المثلث تقسم كلاً منها بنسبة ١ : ٢ من جهة القاعدة أو ٢ : ١ من الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'centroid_two_thirds_median',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 220, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 240, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 295, y: 147.5, labelDx: 14, labelDy: -6 },
        { id: 'pG', label: 'م', x: 233.3, y: 178.3, labelDx: -14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sAG', fromId: 'pA', toId: 'pG', color: '#1d4ed8', label: '٨ سم' },
        { id: 'sGD', fromId: 'pG', toId: 'pD', color: '#059669', label: '؟' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed', color: '#64748b' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'thales_semicircle_two_triangles',
    titleAr: 'مثلثان قائمان مشتركان في قطر الدائرة (طاليس)',
    titleEn: 'Two Right Triangles Sharing Diameter (Thales)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'الزاوية المحيطية المرسومة في نصف دائرة قائمة دائماً (٩٠°)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_semicircle_two_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 135, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 345, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 185, y: 61, labelDx: -10, labelDy: -14 },
        { id: 'pD', label: 'د', x: 300, y: 236, labelDx: 10, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'قطر' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#059669' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', color: '#059669' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 105 }],
      angles: [
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true, color: '#1d4ed8' },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pB', isRight: true, color: '#059669' },
        { id: 'aCAB', aId: 'pC', vertexId: 'pA', cId: 'pB', label: '٥٥°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'alternate_segment_tangent_chord',
    titleAr: 'الزاوية المماسية والمحيطية المشتركتان في القوس',
    titleEn: 'Alternate Segment Theorem (Tangent-Chord Angle)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية المماسية يساوي قياس الزاوية المحيطية المشتركة معها في نفس القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'alternate_segment_tangent_chord',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 140, hidden: true },
        { id: 'pB', label: 'ب', x: 240, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 162, y: 92, labelDx: -12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 318, y: 88, labelDx: 12, labelDy: -10 },
        { id: 'pT1', label: 'س', x: 110, y: 235, labelDx: -14, labelDy: 0 },
        { id: 'pT2', label: 'ص', x: 370, y: 235, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sT', fromId: 'pT1', toId: 'pT2', arrowStart: true, arrowEnd: true },
        { id: 'sBA', fromId: 'pB', toId: 'pA', color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95 }],
      angles: [
        { id: 'angTan', aId: 'pT1', vertexId: 'pB', cId: 'pA', label: '٥٢°', color: '#1d4ed8' },
        { id: 'angIns', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '؟', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'cyclic_quad_exterior_angle',
    titleAr: 'الزاوية الخارجة للرباعي الدائري',
    titleEn: 'Cyclic Quadrilateral Exterior Angle Theorem',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية الخارجة عند أي رأس في الرباعي الدائري يساوي قياس الداخلة المقابلة للمجاورة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_exterior_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 210, y: 145, hidden: true },
        { id: 'pA', label: 'أ', x: 165, y: 60, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 122, y: 195, labelDx: -14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 270, y: 222, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 295, y: 112, labelDx: 12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 390, y: 244, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 97 }],
      angles: [
        { id: 'angA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٨٢°', color: '#1d4ed8' },
        { id: 'angExt', aId: 'pD', vertexId: 'pC', cId: 'pE', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'parallel_strip_equal_area_triangles',
    titleAr: 'مثلثان متساويان في المساحة بين مستقيمين متوازيين',
    titleEn: 'Equal-Area Triangles Between Parallel Lines',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'المثلثان المشتركان في قاعدة واحدة ورأساهما على مستقيم يوازيها متساويان في المساحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_strip_equal_area_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pL1', label: 'س', x: 65, y: 80, labelDx: -14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 165, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 315, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pL2', label: 'ص', x: 415, y: 80, labelDx: 14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 145, y: 225, labelDx: -12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 335, y: 225, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sTop', fromId: 'pL1', toId: 'pL2', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٠ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', color: '#059669' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', color: '#059669' },
      ],
      circles: [], angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'f2', pointIds: ['pD', 'pB', 'pC'], fillColor: 'rgba(5, 150, 105, 0.08)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_diagonal_equal_triangles',
    titleAr: 'قطرا شبه المنحرف والمثلثات المتساوية المساحة',
    titleEn: 'Trapezoid Diagonals Equal-Area Side Triangles',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'قطرا شبه المنحرف يقسمانه إلى أربعة مثلثات فيها مثلثا الساقين متساويان في المساحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_diagonal_equal_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 315, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 375, y: 230, labelDx: 14, labelDy: 10 },
        { id: 'pM', label: 'م', x: 240, y: 130, labelDx: 0, labelDy: -16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [
        { id: 'fLeft', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.12)' },
        { id: 'fRight', pointIds: ['pD', 'pC', 'pM'], fillColor: 'rgba(29, 78, 216, 0.12)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_midsegment_diagonals',
    titleAr: 'القاعدة المتوسطة لشبه المنحرف والجزء بين القطرين',
    titleEn: 'Trapezoid Midsegment & Diagonal Midpoint Distance',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'القاعدة المتوسطة = نصف مجموع القاعدتين، والواصلة بين منتصفي القطرين = نصف الفرق',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_midsegment_diagonals',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 170, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 310, y: 70, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 90, y: 230, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 390, y: 230, labelDx: 14, labelDy: 10 },
        { id: 'pE', label: 'س', x: 130, y: 150, labelDx: -16, labelDy: 0 },
        { id: 'pF', label: 'ص', x: 350, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pP', label: 'ل', x: 200, y: 150, labelDx: -6, labelDy: -14 },
        { id: 'pQ', label: 'ن', x: 280, y: 150, labelDx: 6, labelDy: -14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٦ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#64748b' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'rhombus_inscribed_circle_altitude',
    titleAr: 'المعين المماس لدائرة وعلاقة ارتفاعه بنصف القطر',
    titleEn: 'Rhombus with Inscribed Circle',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'المعين يقبل دائرة داخلة مركزها تقاطع القطرين وقطرها يساوي ارتفاع المعين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_inscribed_circle_altitude',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 375, y: 150, labelDx: 16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 105, y: 150, labelDx: -16, labelDy: 0 },
        { id: 'pT', label: 'هـ', x: 288, y: 89, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#64748b' },
        { id: 'sMT', fromId: 'pM', toId: 'pT', color: '#1d4ed8', label: 'نق' },
      ],
      circles: [{ id: 'cIn', centerId: 'pM', radius: 77 }],
      angles: [
        { id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true },
        { id: 'aT', aId: 'pM', vertexId: 'pT', cId: 'pB', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'kite_perpendicular_diagonals',
    titleAr: 'شكل الطائرة الورقية (الدلتويد) وقطراه المتعامدان',
    titleEn: 'Kite (Deltoid) Perpendicular Diagonals',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'في الطائرة الورقية: كل ضلعين متجاورين متساويان والقطران متعامدان وأحدهما محور للآخر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'kite_perpendicular_diagonals',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 335, y: 125, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 262, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 145, y: 125, labelDx: -14, labelDy: 0 },
        { id: 'pM', label: 'م', x: 240, y: 125, labelDx: 10, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sCB', fromId: 'pC', toId: 'pB', ticks: 2 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 3, color: '#059669' },
        { id: 'sDM', fromId: 'pD', toId: 'pM', ticks: 3, color: '#059669' },
      ],
      circles: [],
      angles: [
        { id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١٠٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_hexagon_inscribed_radius',
    titleAr: 'السداسي المنتظم المرسوم داخل دائرة',
    titleEn: 'Regular Hexagon Inscribed in a Circle',
    gradeBand: 'preparatory',
    category: 'المضلعات المنتظمة',
    descAr: 'طول ضلع السداسي المنتظم المحاط بدائرة يساوي نصف قطر الدائرة ومجموع مثلثاته ٦ متساوية الأضلاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon_inscribed_radius',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'p1', label: 'أ', x: 340, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'p2', label: 'ب', x: 290, y: 63.4, labelDx: 10, labelDy: -12 },
        { id: 'p3', label: 'جـ', x: 190, y: 63.4, labelDx: -10, labelDy: -12 },
        { id: 'p4', label: 'د', x: 140, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'p5', label: 'هـ', x: 190, y: 236.6, labelDx: -10, labelDy: 12 },
        { id: 'p6', label: 'و', x: 290, y: 236.6, labelDx: 10, labelDy: 12 },
      ],
      segments: [
        { id: 's12', fromId: 'p1', toId: 'p2', ticks: 1 },
        { id: 's23', fromId: 'p2', toId: 'p3', ticks: 1, label: '٦ سم' },
        { id: 's34', fromId: 'p3', toId: 'p4', ticks: 1 },
        { id: 's45', fromId: 'p4', toId: 'p5', ticks: 1 },
        { id: 's56', fromId: 'p5', toId: 'p6', ticks: 1 },
        { id: 's61', fromId: 'p6', toId: 'p1', ticks: 1 },
        { id: 'sM1', fromId: 'pM', toId: 'p1', color: '#1d4ed8', ticks: 1 },
        { id: 'sM2', fromId: 'pM', toId: 'p2', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [{ id: 'aM', aId: 'p1', vertexId: 'pM', cId: 'p2', label: '٦٠°', color: '#1d4ed8' }],
      fills: [{ id: 'fTri', pointIds: ['pM', 'p1', 'p2'], fillColor: 'rgba(29, 78, 216, 0.10)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_octagon_interior_exterior',
    titleAr: 'المثمن المنتظم: قياس الزاوية الداخلة والخارجة',
    titleEn: 'Regular Octagon Interior & Exterior Angles',
    gradeBand: 'preparatory',
    category: 'المضلعات المنتظمة',
    descAr: 'مجموع قياسات الزوايا الداخلة للمثمن = ١٠٨٠° وقياس كل زاوية ١٣٥° والخارجة ٤٥°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_octagon_interior_exterior',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'p1', label: 'أ', x: 205, y: 55, labelDx: -6, labelDy: -12 },
        { id: 'p2', label: 'ب', x: 275, y: 55, labelDx: 6, labelDy: -12 },
        { id: 'p3', label: 'جـ', x: 325, y: 105, labelDx: 14, labelDy: -6 },
        { id: 'p4', label: 'د', x: 325, y: 175, labelDx: 14, labelDy: 6 },
        { id: 'p5', label: 'هـ', x: 275, y: 225, labelDx: 6, labelDy: 14 },
        { id: 'p6', label: 'و', x: 205, y: 225, labelDx: -6, labelDy: 14 },
        { id: 'p7', label: 'ز', x: 155, y: 175, labelDx: -14, labelDy: 6 },
        { id: 'p8', label: 'ح', x: 155, y: 105, labelDx: -14, labelDy: -6 },
        { id: 'pExt', label: 'س', x: 365, y: 225, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 's12', fromId: 'p1', toId: 'p2', ticks: 1 },
        { id: 's23', fromId: 'p2', toId: 'p3', ticks: 1 },
        { id: 's34', fromId: 'p3', toId: 'p4', ticks: 1 },
        { id: 's45', fromId: 'p4', toId: 'p5', ticks: 1 },
        { id: 's56', fromId: 'p5', toId: 'p6', ticks: 1 },
        { id: 's67', fromId: 'p6', toId: 'p7', ticks: 1 },
        { id: 's78', fromId: 'p7', toId: 'p8', ticks: 1 },
        { id: 's81', fromId: 'p8', toId: 'p1', ticks: 1 },
        { id: 's5Ext', fromId: 'p5', toId: 'pExt', style: 'dashed', arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angIn', aId: 'p6', vertexId: 'p5', cId: 'p4', label: '١٣٥°' },
        { id: 'angOut', aId: 'p4', vertexId: 'p5', cId: 'pExt', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'fOct', pointIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_pentagon_diagonal_angle',
    titleAr: 'الخماسي المنتظم وأقطاره وزوايا المثلث متساوي الساقين',
    titleEn: 'Regular Pentagon Diagonal Angles',
    gradeBand: 'preparatory',
    category: 'المضلعات المنتظمة',
    descAr: 'قياس كل زاوية في الخماسي المنتظم ١٠٨° وأقطاره تقسم الزوايا إلى ٣٦° و ٧٢°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_pentagon_diagonal_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 335, y: 119, labelDx: 14, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 299, y: 231, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 181, y: 231, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 145, y: 119, labelDx: -14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 'sEA', fromId: 'pE', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aTop', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '؟', color: '#1d4ed8' },
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pD', label: '١٠٨°' },
      ],
      fills: [{ id: 'fTri', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'annulus_ring_chord_tangent',
    titleAr: 'الحلقة الدائرية: وتر الدائرة الكبرى مماس للصغرى',
    titleEn: 'Concentric Circles Annulus Chord Tangent',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'دائرتان متحدتا المركز م، أ ب وتر في الكبرى يمس الصغرى في جـ ⇐ مساحة الحلقة = π × أجـ²',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'annulus_ring_chord_tangent',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 156, y: 204, labelDx: -14, labelDy: 8 },
        { id: 'pB', label: 'ب', x: 324, y: 204, labelDx: 14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 240, y: 204, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '١٢ سم' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: 'نق₁' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', style: 'dashed', label: 'نق₂' },
      ],
      circles: [
        { id: 'cOuter', centerId: 'pM', radius: 100, fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'cInner', centerId: 'pM', radius: 54, fillColor: '#ffffff' },
      ],
      angles: [{ id: 'aC', aId: 'pM', vertexId: 'pC', cId: 'pB', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'two_circles_common_external_tangent',
    titleAr: 'المماس المشترك الخارجي لدائرتين متباعدتين',
    titleEn: 'Common External Tangent to Two Circles',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'طول المماس المشترك الخارجي = √(م ن² − (نق₁ − نق₂)²)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_common_external_tangent',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 150, y: 170, labelDx: -10, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 345, y: 170, labelDx: 10, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 136, y: 96, labelDx: -6, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 336, y: 121, labelDx: 6, labelDy: -14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', label: '١٣ سم' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٨ سم' },
        { id: 'sNB', fromId: 'pN', toId: 'pB', label: '٣ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '؟' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 75 },
        { id: 'c2', centerId: 'pN', radius: 50 },
      ],
      angles: [
        { id: 'aA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'aB', aId: 'pN', vertexId: 'pB', cId: 'pA', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'two_circles_common_internal_tangent',
    titleAr: 'المماس المشترك الداخلي لدائرتين متباعدتين',
    titleEn: 'Common Internal Tangent to Two Circles',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'طول المماس المشترك الداخلي = √(م ن² − (نق₁ + نق₂)²)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_common_internal_tangent',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 135, y: 150, labelDx: -12, labelDy: 0 },
        { id: 'pN', label: 'ن', x: 345, y: 150, labelDx: 12, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 165, y: 92, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 324, y: 190, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', label: '١٥ سم' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٥ سم' },
        { id: 'sNB', fromId: 'pN', toId: 'pB', label: '٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '؟' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 65 },
        { id: 'c2', centerId: 'pN', radius: 45 },
      ],
      angles: [
        { id: 'aA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'aB', aId: 'pN', vertexId: 'pB', cId: 'pA', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'two_circles_externally_tangent_centerline',
    titleAr: 'دائرتان متماستان من الخارج وخط المركزين',
    titleEn: 'Externally Tangent Circles Center Line',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'خط المركزين لدائرتين متماستين من الخارج يمر بنقطة التماس وطوله نق₁ + نق₂',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_externally_tangent_centerline',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 165, y: 150, labelDx: -10, labelDy: -12 },
        { id: 'pN', label: 'ن', x: 315, y: 150, labelDx: 10, labelDy: -12 },
        { id: 'pT', label: 'أ', x: 255, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pU', label: 'س', x: 255, y: 70, labelDx: 0, labelDy: -12 },
        { id: 'pD', label: 'ص', x: 255, y: 230, labelDx: 0, labelDy: 14 },
      ],
      segments: [
        { id: 'sMT', fromId: 'pM', toId: 'pT', color: '#1d4ed8', label: '٩ سم' },
        { id: 'sTN', fromId: 'pT', toId: 'pN', color: '#059669', label: '٦ سم' },
        { id: 'sTan', fromId: 'pU', toId: 'pD', arrowStart: true, arrowEnd: true, style: 'dashed' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 90 },
        { id: 'c2', centerId: 'pN', radius: 60 },
      ],
      angles: [{ id: 'aT', aId: 'pM', vertexId: 'pT', cId: 'pU', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'two_circles_internally_tangent_centerline',
    titleAr: 'دائرتان متماستان من الداخل وخط المركزين',
    titleEn: 'Internally Tangent Circles Center Line',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'البعد بين مركزي دائرتين متماستين من الداخل يساوي نق₁ − نق₂',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_internally_tangent_centerline',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 215, y: 150, labelDx: -10, labelDy: -12 },
        { id: 'pN', label: 'ن', x: 260, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pT', label: 'أ', x: 320, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', color: '#1d4ed8', label: '٤ سم' },
        { id: 'sNT', fromId: 'pN', toId: 'pT', color: '#059669', label: '٦ سم' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 105 },
        { id: 'c2', centerId: 'pN', radius: 60 },
      ],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'two_circles_intersecting_radical_chord',
    titleAr: 'دائرتان متقاطعتان: خط المركزين عمودي على الوتر المشترك',
    titleEn: 'Intersecting Circles Common Chord & Center Line',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'خط المركزين لدائرتين متقاطعتين يكون عمودياً على الوتر المشترك وينصفه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_circles_intersecting_radical_chord',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 150, labelDx: -12, labelDy: -10 },
        { id: 'pN', label: 'ن', x: 305, y: 150, labelDx: 12, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 256, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 256, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pH', label: 'جـ', x: 256, y: 150, labelDx: -12, labelDy: 14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', color: '#1d4ed8', label: 'م ن' },
        { id: 'sAH', fromId: 'pA', toId: 'pH', ticks: 1, color: '#059669' },
        { id: 'sHB', fromId: 'pH', toId: 'pB', ticks: 1, color: '#059669' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', style: 'dashed', label: '١٠ سم' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 100 },
        { id: 'c2', centerId: 'pN', radius: 85 },
      ],
      angles: [{ id: 'aH', aId: 'pA', vertexId: 'pH', cId: 'pN', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'right_triangle_euclid_projection',
    titleAr: 'نظرية إقليدس في المثلث القائم (الارتفاع والمساقط)',
    titleEn: "Euclid's Right Triangle Altitude & Projections",
    gradeBand: 'preparatory',
    category: 'التشابه والتناسب',
    descAr: 'أ د² = ب د × د جـ ، أ ب² = ب د × ب جـ ، أ جـ² = جـ د × ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_euclid_projection',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pB', label: 'ب', x: 100, y: 220, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 380, y: 220, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 200, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 200, y: 86, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '؟' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٩ سم', color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '١٦ سم', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#059669', label: 'ع' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_30_60_90_ratios',
    titleAr: 'المثلث القائم الثلاثيني الستيني (٣٠° - ٦٠° - ٩٠°)',
    titleEn: '30-60-90 Special Right Triangle',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'طول الضلع المقابل للزاوية ٣٠° في المثلث القائم يساوي نصف طول الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_30_60_90_ratios',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 75, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 130, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '؟', color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '١٢ سم' },
      ],
      circles: [],
      angles: [
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٠°', color: '#1d4ed8' },
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٦٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_45_45_90_ratios',
    titleAr: 'المثلث القائم المتطابق الساقين (٤٥° - ٤٥° - ٩٠°)',
    titleEn: '45-45-90 Isosceles Right Triangle',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'مثلث قائم متساوي الساقين طول وتره يساوي طول الساق مضروباً في جذر ٢',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_45_45_90_ratios',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 70, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 155, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 320, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٤٥°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'equilateral_triangle_altitude_area',
    titleAr: 'المثلث المتساوي الأضلاع: الارتفاع والمساحة',
    titleEn: 'Equilateral Triangle Altitude & Symmetry',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'الارتفاع في المثلث المتساوي الأضلاع ينصف القاعدة وينصف زاوية الرأس إلى ٣٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_triangle_altitude_area',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 135, y: 237, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 345, y: 237, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 237, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 2 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8', label: 'ع' },
      ],
      circles: [],
      angles: [
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٦٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'similarity_aa_nested_parallel',
    titleAr: 'تشابه المثلثين بالتوازي (المستقيم الموازي للقاعدة)',
    titleEn: 'Nested Triangle Similarity via Parallel Line',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'إذا وازى مستقيم أحد أضلاع مثلث وقطع الضلعين الآخرين نتج مثلث يشابه الأصلي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'similarity_aa_nested_parallel',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 245, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 245, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 190, y: 128, labelDx: -14, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 290, y: 128, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٤ سم' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', label: '٦ سم' },
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
        { id: 'sEC', fromId: 'pE', toId: 'pC' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#1d4ed8', parallelArrows: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: 'س' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'fTop', pointIds: ['pA', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'similarity_hourglass_parallel',
    titleAr: 'تشابه المثلثين المتقابلين بالرأس (الشكل الرملي)',
    titleEn: 'Hourglass Similarity Between Parallel Segments',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'أ ب // د جـ ⇐ المثلثان أ هـ ب ، جـ هـ د متشابهان ونسب أضلاعهما المتناظرة متساوية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'similarity_hourglass_parallel',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 305, y: 70, labelDx: 12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 240, y: 138, labelDx: 16, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 355, y: 235, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 125, y: 235, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '٨ سم' },
        { id: 'sCD', fromId: 'pD', toId: 'pC', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sEC', fromId: 'pE', toId: 'pC', color: '#059669', label: 'س' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pE', cId: 'pB', color: '#1d4ed8' },
        { id: 'a2', aId: 'pD', vertexId: 'pE', cId: 'pC', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'midpoint_connector_half_base',
    titleAr: 'القطعة الواصلة بين منتصفي ضلعين توازي الثالث وتساوي نصفه',
    titleEn: 'Triangle Midsegment Theorem',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'القطعة المستقيمة المرسومة بين منتصفي ضلعين في مثلث توازي الضلع الثالث وطولها نصف طوله',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'midpoint_connector_half_base',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 175, y: 147.5, labelDx: -16, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 305, y: 147.5, labelDx: 16, labelDy: 0 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#1d4ed8', parallelArrows: 1, label: '؟' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٤ سم' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'cevian_triangle_area_ratio',
    titleAr: 'النسبة بين مساحتي مثلثين مشتركين في الرأس والارتفاع',
    titleEn: 'Area Ratio of Triangles Sharing Altitude',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'مساحة المثلث أ ب د : مساحة المثلث أ د جـ = ب د : د جـ لاشتراكهما في نفس الارتفاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cevian_triangle_area_ratio',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 225, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 100, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 380, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 212, y: 235, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم', color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٦ سم', color: '#059669' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
      ],
      circles: [], angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.09)' },
        { id: 'f2', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(5, 150, 105, 0.09)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'ceva_concurrent_ratio_theorem',
    titleAr: 'نظرية سيفا: تلاقي ثلاثة مستقيمات في نقطة واحدة داخل المثلث',
    titleEn: "Ceva's Theorem Concurrent Cevians",
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'تتلاقى القطع أ د، ب هـ، جـ و في نقطة واحدة إذا وفقط إذا كان (ب د/د جـ)×(جـ هـ/هـ أ)×(أ و/و ب) = ١',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'ceva_concurrent_ratio_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pP', label: 'ن', x: 228, y: 175, labelDx: 12, labelDy: -8 },
        { id: 'pD', label: 'د', x: 222, y: 240, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 307, y: 145, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 162, y: 160, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#059669' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', color: '#7c3aed' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'menelaus_collinear_transversal',
    titleAr: 'نظرية منيلاوس: مستقيم قاطع لأضلاع مثلث وامتداد الضلع الثالث',
    titleEn: "Menelaus's Theorem Collinear Transversal",
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'المستقيم القاطع يقطع ضلعين من المثلث وامتداد الضلع الثالث في ثلاث نقاط على استقامة واحدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'menelaus_collinear_transversal',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 190, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 100, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 265, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 390, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 233, y: 158, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 156, y: 125, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', style: 'dashed' },
        { id: 'sFD', fromId: 'pF', toId: 'pD', arrowStart: true, arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'sector_and_segment_chord_area',
    titleAr: 'القطاع الدائري والقطعة الدائرية المحصورة بين القوس والوتر',
    titleEn: 'Circular Sector and Circular Segment Area',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'مساحة القطعة الدائرية = مساحة القطاع الدائري − مساحة المثلث م أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'sector_and_segment_chord_area',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 175, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 165, y: 100, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 315, y: 100, labelDx: 14, labelDy: -8 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '١٠ سم', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', ticks: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 106, style: 'dashed' }],
      angles: [{ id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '٩٠°', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'isosceles_trapezoid_diagonal_symmetry',
    titleAr: 'شبه المنحرف المتطابق الساقين (الزوايا والأقطار)',
    titleEn: 'Isosceles Trapezoid Symmetry & Diagonals',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'زاويتا القاعدة في شبه المنحرف المتساوي الساقين متطابقتان وكذلك القطران متساويان',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_trapezoid_diagonal_symmetry',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 170, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 310, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 110, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٦ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٥٣°' },
        { id: 'aC', aId: 'pD', vertexId: 'pC', cId: 'pB', label: '؟', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'congruent_hl_right_triangles',
    titleAr: 'تطابق المثلثين القائمين بحالة (وتر وضلع قائمة)',
    titleEn: 'HL Right Triangle Congruence',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'يتطابق المثلثان القائمان إذا تساوى طول الوتر وأحد ضلعي القائمة في كل منهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_hl_right_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 230, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 2, label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pD', cId: 'pB', isRight: true },
        { id: 'a2', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'f2', pointIds: ['pA', 'pD', 'pC'], fillColor: 'rgba(5, 150, 105, 0.06)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'congruent_sas_bow_tie',
    titleAr: 'تطابق مثلثين بضلعين وزاوية محصورة (تقابل بالرأس)',
    titleEn: 'SAS Triangle Congruence via Vertical Angles',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'قطعتان مستقيمتان تنصف إحداهما الأخرى ينتج مثلثان متطابقان بضلعين وزاوية محصورة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_sas_bow_tie',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
        { id: 'pA', label: 'أ', x: 115, y: 80, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 115, y: 220, labelDx: -14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 365, y: 80, labelDx: 14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 365, y: 220, labelDx: 14, labelDy: 8 },
      ],
      segments: [
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1 },
        { id: 'sMD', fromId: 'pM', toId: 'pD', ticks: 1 },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 2 },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 2 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '٧ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8', label: '؟' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pM', cId: 'pB', color: '#059669' },
        { id: 'a2', aId: 'pC', vertexId: 'pM', cId: 'pD', color: '#059669' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'parallel_lines_cointerior_u_shape',
    titleAr: 'زاويتان داخليتان في جهة واحدة من القاطع (حرف U)',
    titleEn: 'Co-Interior Supplementary Angles (U-Pattern)',
    gradeBand: 'preparatory',
    category: 'الزوايا والتوازي',
    descAr: 'الزاويتان الداخليتان وفي جهة واحدة من القاطع متكاملتان مجموعهما ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_lines_cointerior_u_shape',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 85, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 360, y: 85, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 130, y: 215, labelDx: -14, labelDy: 6 },
        { id: 'pD', label: 'د', x: 360, y: 215, labelDx: 14, labelDy: 6 },
        { id: 'pE', label: 'هـ', x: 205, y: 85, labelDx: -12, labelDy: -12 },
        { id: 'pF', label: 'و', x: 245, y: 215, labelDx: -12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pE', cId: 'pF', label: '١١٥°', color: '#1d4ed8' },
        { id: 'a2', aId: 'pE', vertexId: 'pF', cId: 'pD', label: 'س°', color: '#059669' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'parallel_lines_corresponding_f_shape',
    titleAr: 'زاويتان متناظرتان عند التوازي (حرف F)',
    titleEn: 'Corresponding Angles on Parallel Lines (F-Pattern)',
    gradeBand: 'preparatory',
    category: 'الزوايا والتوازي',
    descAr: 'الزاويتان المتناظرتان الناتجتان عن قاطع لمستقيمين متوازيين متساويتان في القياس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_lines_corresponding_f_shape',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 100, y: 105, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 375, y: 105, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 100, y: 205, labelDx: -14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 375, y: 205, labelDx: 14, labelDy: 0 },
        { id: 'pT', label: 'س', x: 280, y: 40, labelDx: 12, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 240, y: 105, labelDx: -14, labelDy: -10 },
        { id: 'pF', label: 'و', x: 180, y: 205, labelDx: -14, labelDy: -10 },
        { id: 'pG', label: 'ص', x: 145, y: 262, labelDx: -14, labelDy: 8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sTG', fromId: 'pT', toId: 'pG', arrowStart: true, arrowEnd: true, color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pT', vertexId: 'pE', cId: 'pB', label: '٦٢°', color: '#1d4ed8' },
        { id: 'a2', aId: 'pE', vertexId: 'pF', cId: 'pD', label: '؟', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'parallel_lines_zigzag_aux',
    titleAr: 'حرف Z المكسور بين مستقيمين متوازيين',
    titleEn: 'Zigzag Angle Between Parallel Lines',
    gradeBand: 'preparatory',
    category: 'الزوايا والتوازي',
    descAr: 'الزاوية الوسطى المحصورة بين خطين مائلين داخل متوازيين تساوي مجموع زاويتي الطرفين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_lines_zigzag_aux',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 75, labelDx: -14, labelDy: 0 },
        { id: 'pB', label: 'ب', x: 375, y: 75, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 105, y: 225, labelDx: -14, labelDy: 0 },
        { id: 'pD', label: 'د', x: 375, y: 225, labelDx: 14, labelDy: 0 },
        { id: 'pE', label: 'هـ', x: 205, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pM', label: 'م', x: 305, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pF', label: 'و', x: 185, y: 225, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sEM', fromId: 'pE', toId: 'pM', color: '#1d4ed8' },
        { id: 'sMF', fromId: 'pM', toId: 'pF', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aE', aId: 'pB', vertexId: 'pE', cId: 'pM', label: '٣٧°' },
        { id: 'aF', aId: 'pM', vertexId: 'pF', cId: 'pD', label: '٤٣°' },
        { id: 'aM', aId: 'pE', vertexId: 'pM', cId: 'pF', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'inscribed_angles_equal_arc_property',
    titleAr: 'الزوايا المحيطية المرسومة على نفس القوس متساوية',
    titleEn: 'Inscribed Angles Subtended by Same Arc',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'جميع الزوايا المحيطية التي تحصر نفس القوس في دائرة واحدة متساوية في القياس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_angles_equal_arc_property',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 162, y: 215, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 318, y: 215, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 168, y: 78, labelDx: -12, labelDy: -12 },
        { id: 'pD', label: 'د', x: 285, y: 59, labelDx: 10, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', style: 'dashed', color: '#64748b' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', color: '#1d4ed8' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', color: '#1d4ed8' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', color: '#059669' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', color: '#059669' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 102 }],
      angles: [
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٤٤°', color: '#1d4ed8' },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pB', label: '؟', color: '#059669' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'central_vs_inscribed_angle_arc',
    titleAr: 'العلاقة بين الزاوية المركزية والمحيطية على نفس القوس',
    titleEn: 'Central Angle Twice the Inscribed Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية المحيطية يساوي نصف قياس الزاوية المركزية المشتركة معها في القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'central_vs_inscribed_angle_arc',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 14, labelDy: 6 },
        { id: 'pA', label: 'أ', x: 162, y: 215, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 318, y: 215, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 205, y: 54, labelDx: -10, labelDy: -14 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', color: '#059669', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', color: '#059669', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', color: '#1d4ed8' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 102 }],
      angles: [
        { id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '١١٠°', color: '#059669' },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '؟', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'cyclic_quad_opposite_angles',
    titleAr: 'الزاويتان المتقابلتان في الشكل الرباعي الدائري متكاملتان',
    titleEn: 'Opposite Angles in Cyclic Quadrilateral (180°)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'في كل شكل رباعي دائري يكون مجموع كل زاويتين متقابلتين يساوي ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_opposite_angles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 180, y: 69, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 332, y: 112, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 300, y: 230, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 145, y: 185, labelDx: -16, labelDy: 6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [
        { id: 'aA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١٠٨°', color: '#1d4ed8' },
        { id: 'aC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°', color: '#1d4ed8' },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٩٥°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'angle_between_two_chords_inside',
    titleAr: 'زاوية تقاطع وترين داخل الدائرة (نصف مجموع القوسين)',
    titleEn: 'Interior Angle of Two Intersecting Chords',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس زاوية تقاطع وترين داخل دائرة = نصف مجموع قياسي القوسين المقابلين لها وللمتقابلة معها بالرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angle_between_two_chords_inside',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 155, y: 98, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 325, y: 202, labelDx: 12, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 305, y: 74, labelDx: 10, labelDy: -12 },
        { id: 'pD', label: 'د', x: 175, y: 226, labelDx: -10, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 240, y: 150, labelDx: 0, labelDy: -18 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pD', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [
        { id: 'l1', x: 132, y: 158, text: '٨٠°', color: '#059669' },
        { id: 'l2', x: 348, y: 142, text: '٦٠°', color: '#059669' },
      ],
    }),
  },
  {
    key: 'angle_between_two_secants_outside',
    titleAr: 'زاوية تقاطع قاطعين خارج الدائرة (نصف الفرق بين القوسين)',
    titleEn: 'Exterior Angle Formed by Two Secants',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس زاوية تقاطع شعاعين قاطعين خارج دائرة = نصف الفرق الموجب بين قياسي القوسين المحصورين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angle_between_two_secants_outside',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pM', label: 'م', x: 195, y: 150, hidden: true },
        { id: 'pE', label: 'هـ', x: 405, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'pA', label: 'أ', x: 140, y: 74, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 264, y: 106, labelDx: 4, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 264, y: 194, labelDx: 4, labelDy: 16 },
        { id: 'pD', label: 'د', x: 140, y: 226, labelDx: -12, labelDy: 10 },
      ],
      segments: [
        { id: 'sEA', fromId: 'pE', toId: 'pA' },
        { id: 'sED', fromId: 'pE', toId: 'pD' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 94 }],
      angles: [
        { id: 'aE', aId: 'pB', vertexId: 'pE', cId: 'pC', label: '٣٢°', color: '#1d4ed8' },
      ],
      fills: [],
      labels: [
        { id: 'lBig', x: 88, y: 150, text: '١١٠°', color: '#059669' },
        { id: 'lSm', x: 304, y: 150, text: 'س°', color: '#1d4ed8' },
      ],
    }),
  },
  {
    key: 'circle_perpendicular_bisector_chord',
    titleAr: 'المستقيم المار بالمركز وعمودي على وتر ينصفه',
    titleEn: 'Radius Perpendicular to Chord Bisects Chord',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'المستقيم المار بمركز الدائرة وعمودياً على أي وتر فيها ينصف هذا الوتر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_perpendicular_bisector_chord',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 140, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 160, y: 200, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 320, y: 200, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 240, y: 200, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '١٣ سم', color: '#1d4ed8' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', label: '٥ سم', color: '#059669' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [{ id: 'aD', aId: 'pM', vertexId: 'pD', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pD'], fillColor: 'rgba(29, 78, 216, 0.07)' }],
      labels: [],
    }),
  },
  {
    key: 'equal_chords_equidistant_from_center',
    titleAr: 'الأوتار المتساوية على أبعاد متساوية من المركز',
    titleEn: 'Equal Chords Equidistant from Circle Center',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'الأوتار المتساوية في الطول في دائرة تكون على أبعاد متساوية من مركزها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equal_chords_equidistant_from_center',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
        { id: 'pA', label: 'أ', x: 168, y: 80, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 168, y: 220, labelDx: -14, labelDy: 6 },
        { id: 'pC', label: 'جـ', x: 312, y: 80, labelDx: 14, labelDy: -6 },
        { id: 'pD', label: 'د', x: 312, y: 220, labelDx: 14, labelDy: 6 },
        { id: 'pE', label: 'س', x: 168, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pF', label: 'ص', x: 312, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1, label: '١٠ سم' },
        { id: 'sME', fromId: 'pM', toId: 'pE', color: '#1d4ed8', ticks: 2, label: '٤ سم' },
        { id: 'sMF', fromId: 'pM', toId: 'pF', color: '#1d4ed8', ticks: 2, label: '؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pM', isRight: true },
        { id: 'aF', aId: 'pC', vertexId: 'pF', cId: 'pM', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'pythagoras_concentric_squares',
    titleAr: 'إثبات فيثاغورس بالمساحات (مربع مرسوم داخل مربع)',
    titleEn: "Pythagoras's Proof via Inscribed Tilted Square",
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'مساحة المربع الكلي = مساحة المربع المائل الداخلي + ٤ مثلثات قائمة متطابقة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pythagoras_concentric_squares',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'p1', label: 'أ', x: 150, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'p2', label: 'ب', x: 330, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'p3', label: 'جـ', x: 330, y: 240, labelDx: 12, labelDy: 10 },
        { id: 'p4', label: 'د', x: 150, y: 240, labelDx: -12, labelDy: 10 },
        { id: 'pE', label: 'س', x: 205, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pF', label: 'ص', x: 330, y: 115, labelDx: 14, labelDy: 0 },
        { id: 'pG', label: 'ع', x: 275, y: 240, labelDx: 0, labelDy: 14 },
        { id: 'pH', label: 'ل', x: 150, y: 185, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 's1E', fromId: 'p1', toId: 'pE', label: '٣ سم' },
        { id: 'sE2', fromId: 'pE', toId: 'p2', label: '٤ سم' },
        { id: 's23', fromId: 'p2', toId: 'p3' },
        { id: 's34', fromId: 'p3', toId: 'p4' },
        { id: 's41', fromId: 'p4', toId: 'p1' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#1d4ed8', ticks: 1 },
        { id: 'sFG', fromId: 'pF', toId: 'pG', color: '#1d4ed8', ticks: 1 },
        { id: 'sGH', fromId: 'pG', toId: 'pH', color: '#1d4ed8', ticks: 1 },
        { id: 'sHE', fromId: 'pH', toId: 'pE', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'p4', vertexId: 'p1', cId: 'p2', isRight: true },
        { id: 'a2', aId: 'p1', vertexId: 'p2', cId: 'p3', isRight: true },
        { id: 'a3', aId: 'p2', vertexId: 'p3', cId: 'p4', isRight: true },
        { id: 'a4', aId: 'p3', vertexId: 'p4', cId: 'p1', isRight: true },
      ],
      fills: [{ id: 'fIn', pointIds: ['pE', 'pF', 'pG', 'pH'], fillColor: 'rgba(29, 78, 216, 0.10)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_quarter_circle_minus_square',
    titleAr: 'المنطقة المظللة: ربع دائرة مطروح منها مربع أو مثلث',
    titleEn: 'Shaded Area: Quarter Circle Minus Triangle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'حساب مساحة الجزء المظلل بين قوس ربع الدائرة والوتر الواصل بين نصفي القطرين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_quarter_circle_minus_square',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 165, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 165, y: 75, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 315, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٧ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', label: '٧ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 150, style: 'dashed' }],
      angles: [{ id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(29, 78, 216, 0.12)' }],
      labels: [],
    }),
  },
  {
    key: 'shaded_semicircle_inscribed_rectangle',
    titleAr: 'مستطيل محاط بنصف دائرة (حساب الأبعاد والمساحة)',
    titleEn: 'Rectangle Inscribed in a Semicircle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'مستطيل قاعدته على قطر نصف الدائرة ورأساه العلويان يقعان على القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'shaded_semicircle_inscribed_rectangle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 210, labelDx: 0, labelDy: 16 },
        { id: 'pL', label: 'هـ', x: 125, y: 210, labelDx: -14, labelDy: 8 },
        { id: 'pR', label: 'و', x: 355, y: 210, labelDx: 14, labelDy: 8 },
        { id: 'pA', label: 'أ', x: 170, y: 118, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 310, y: 118, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 310, y: 210, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 170, y: 210, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'sLR', fromId: 'pL', toId: 'pR' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#1d4ed8', label: '٨ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed', color: '#059669', label: 'نق = ؟' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 115, style: 'dashed' }],
      angles: [
        { id: 'aC', aId: 'pB', vertexId: 'pC', cId: 'pD', isRight: true },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'fRect', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_exterior_angle_bisectors',
    titleAr: 'منصفات زوايا متوازي الأضلاع المتجاورة تتعامد وتشكل مستطيلاً',
    titleEn: 'Angle Bisectors in Parallelogram Form Rectangle',
    gradeBand: 'preparatory',
    category: 'المثلث والأشكال الرباعية',
    descAr: 'منصفا أي زاويتين متتاليتين في متوازي الأضلاع متعامدان والرباعي المحصور بين المنصفات الأربعة مستطيل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_exterior_angle_bisectors',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: '°',
      points: [
        { id: 'pA', label: 'أ', x: 155, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 375, y: 75, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 325, y: 225, labelDx: 14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 105, y: 225, labelDx: -14, labelDy: 10 },
        { id: 'pE', label: 'هـ', x: 215, y: 150, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 2 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pB', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pE'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'tangent_quadrilateral_pitot_theorem',
    titleAr: 'نظرية بيتوت: الشكل الرباعي المحيط بدائرة (مجموع الضلعين المتقابلين)',
    titleEn: "Pitot's Theorem Tangent Quadrilateral",
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'في الشكل الرباعي المماس لدائرة من الخارج: أ ب + جـ د = ب جـ + أ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_quadrilateral_pitot_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 160, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 340, y: 78, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 350, y: 230, labelDx: 14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 130, y: 230, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم', color: '#1d4ed8' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٩ سم', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: 'س' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 79 }],
      angles: [],
      fills: [], labels: [],
    }),
  },
  {
    key: 'napoleon_equilateral_triangles',
    titleAr: 'مبرهنة نابليون: المثلثات المتساوية الأضلاع الخارجية',
    titleEn: "Napoleon's Theorem Outer Equilateral Triangle",
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'المثلث الواصل بين مراكز ٣ مثلثات متساوية الأضلاع منشأة على أضلاع أي مثلث يكون متساوي الأضلاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'napoleon_equilateral_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 120, labelDx: -12, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 170, y: 195, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 195, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 120, y: 140, labelDx: -12, labelDy: -6 },
        { id: 'pE', label: 'هـ', x: 232, y: 272, labelDx: 0, labelDy: 14 },
        { id: 'pF', label: 'و', x: 308, y: 102, labelDx: 12, labelDy: -10 },
        { id: 'pM1', label: 'م١', x: 165, y: 152, labelDx: -12, labelDy: 4 },
        { id: 'pM2', label: 'م٢', x: 232, y: 221, labelDx: 0, labelDy: 14 },
        { id: 'pM3', label: 'م٣', x: 269, y: 139, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', style: 'dashed' },
        { id: 'sAF', fromId: 'pA', toId: 'pF', style: 'dashed' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', style: 'dashed' },
        { id: 's12', fromId: 'pM1', toId: 'pM2', color: '#1d4ed8', ticks: 1 },
        { id: 's23', fromId: 'pM2', toId: 'pM3', color: '#1d4ed8', ticks: 1 },
        { id: 's31', fromId: 'pM3', toId: 'pM1', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pM1', 'pM2', 'pM3'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'viviani_equilateral_distances',
    titleAr: 'مبرهنة فيفياني: مجموع الأبعاد العمودية داخل مثلث متساوي الأضلاع',
    titleEn: "Viviani's Theorem Perpendicular Distances",
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'مجموع الأبعاد العمودية من أي نقطة داخل مثلث متساوي الأضلاع على أضلاعه الثلاثة يساوي الارتفاع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'viviani_equilateral_distances',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 42, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 250, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 360, y: 250, labelDx: 14, labelDy: 12 },
        { id: 'pP', label: 'ن', x: 252, y: 185, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 252, y: 250, labelDx: 0, labelDy: 15 },
        { id: 'pE', label: 'هـ', x: 190, y: 149, labelDx: -14, labelDy: -6 },
        { id: 'pW', label: 'و', x: 298, y: 158, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'sPD', fromId: 'pP', toId: 'pD', color: '#1d4ed8', label: 'ع١' },
        { id: 'sPE', fromId: 'pP', toId: 'pE', color: '#1d4ed8', label: 'ع٢' },
        { id: 'sPW', fromId: 'pP', toId: 'pW', color: '#1d4ed8', label: 'ع٣' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pP', vertexId: 'pD', cId: 'pC', isRight: true, color: '#1d4ed8' },
        { id: 'a2', aId: 'pP', vertexId: 'pE', cId: 'pA', isRight: true, color: '#1d4ed8' },
        { id: 'a3', aId: 'pP', vertexId: 'pW', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'euler_line_triangle_centers',
    titleAr: 'خط أويلر: استقامة ملتقى الارتفاعات ومركز الثقل ومركز المحيطة',
    titleEn: 'Euler Line (H - G - O Collinearity)',
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'النقاط الثلاث: ملتقى الارتفاعات (هـ)، مركز الثقل (م)، ومركز الدائرة المحيطة (و) تقع على استقامة واحدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euler_line_triangle_centers',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 238, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 238, labelDx: 14, labelDy: 12 },
        { id: 'pH', label: 'هـ', x: 185, y: 158, labelDx: -14, labelDy: -4 },
        { id: 'pG', label: 'م', x: 218, y: 178, labelDx: 0, labelDy: -12 },
        { id: 'pO', label: 'و', x: 235, y: 188, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sEuler', fromId: 'pH', toId: 'pO', color: '#1d4ed8', arrowStart: true, arrowEnd: true, label: 'خط أويلر' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 139, style: 'dashed', color: '#64748b' }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'stewart_theorem_cevian',
    titleAr: 'مبرهنة ستيوارت: حساب طول القاطع من الرأس للقاعدة',
    titleEn: "Stewart's Theorem Triangle Cevian",
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'أ ب² × جـ د + أ جـ² × ب د = ب جـ (د أ² + ب د × جـ د)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'stewart_theorem_cevian',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 100, y: 238, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 260, y: 238, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 375, y: 238, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: 'جـ' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: 'ب' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: 'م' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: 'ن' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', label: 'س' },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'simson_line_pedal',
    titleAr: 'خط سيمسون: مساقط نقطة على الدائرة المحيطة بالمثلث',
    titleEn: 'Simson Line Collinear Projections',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'المساقط العمودية لنقطة على الدائرة المحيطة بمثلث على أضلاعه الثلاثة تقع على خط مستقيم واحد',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'simson_line_pedal',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pO', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 148, y: 190, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 332, y: 190, labelDx: 14, labelDy: 10 },
        { id: 'pP', label: 'ن', x: 315, y: 84, labelDx: 14, labelDy: -10 },
        { id: 'pX', label: 'س', x: 205, y: 105, labelDx: -12, labelDy: -8 },
        { id: 'pY', label: 'ص', x: 268, y: 138, labelDx: 10, labelDy: 12 },
        { id: 'pZ', label: 'ع', x: 315, y: 190, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sPX', fromId: 'pP', toId: 'pX', style: 'dashed' },
        { id: 'sPY', fromId: 'pP', toId: 'pY', style: 'dashed' },
        { id: 'sPZ', fromId: 'pP', toId: 'pZ', style: 'dashed' },
        { id: 'sSimson', fromId: 'pX', toId: 'pZ', color: '#1d4ed8', arrowStart: true, arrowEnd: true, label: 'خط سيمسون' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 100 }],
      angles: [{ id: 'aZ', aId: 'pP', vertexId: 'pZ', cId: 'pB', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'gergonne_point_incircle_cevian',
    titleAr: 'نقطة جيرجون: تلاقي المستقيمات من الرؤوس لنقط تماس الدائرة الداخلة',
    titleEn: 'Gergonne Point Incircle Touchpoints',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'المستقيمات الواصلة من رؤوس المثلث إلى نقط تماس الدائرة الداخلة على الأضلاع المقابلة تتلاقى في نقطة واحدة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'gergonne_point_incircle_cevian',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 238, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 360, y: 238, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 238, labelDx: 0, labelDy: 15 },
        { id: 'pE', label: 'هـ', x: 294, y: 134, labelDx: 14, labelDy: -6 },
        { id: 'pW', label: 'و', x: 186, y: 134, labelDx: -14, labelDy: -6 },
        { id: 'pG', label: 'م', x: 240, y: 174, labelDx: 12, labelDy: -4 },
        { id: 'pO', label: '', x: 240, y: 174, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8', style: 'dashed' },
        { id: 'sCW', fromId: 'pC', toId: 'pW', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 64, color: '#059669' }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'orthic_triangle_altitudes',
    titleAr: 'المثلث العمودي (مواقع مساقط الارتفاعات الثلاثة)',
    titleEn: 'Orthic Triangle & Altitude Feet',
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'المثلث الواصل بين مساقط ارتفاعات المثلث الحاد تنصف ارتفاعات الأصل زواياه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'orthic_triangle_altitudes',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 220, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 240, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 220, y: 240, labelDx: 0, labelDy: 15 },
        { id: 'pE', label: 'هـ', x: 288, y: 140, labelDx: 14, labelDy: -4 },
        { id: 'pW', label: 'و', x: 162, y: 156, labelDx: -14, labelDy: -4 },
        { id: 'pH', label: 'م', x: 220, y: 181, labelDx: -12, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', style: 'dashed' },
        { id: 'sCW', fromId: 'pC', toId: 'pW', style: 'dashed' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#1d4ed8' },
        { id: 'sEW', fromId: 'pE', toId: 'pW', color: '#1d4ed8' },
        { id: 'sWD', fromId: 'pW', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'aE', aId: 'pB', vertexId: 'pE', cId: 'pC', isRight: true },
      ],
      fills: [{ id: 'f1', pointIds: ['pD', 'pE', 'pW'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'exterior_angle_bisector_theorem',
    titleAr: 'نظرية منصف الزاوية الخارجة للمثلث',
    titleEn: 'Exterior Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'منصف الزاوية الخارجة للمثلث يقسم القاعدة من الخارج بنسبة ضلعي الزاوية: أ ب / أ جـ = د ب / د جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'exterior_angle_bisector_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 165, y: 95, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 100, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 245, y: 225, labelDx: 0, labelDy: 15 },
        { id: 'pD', label: 'د', x: 385, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 215, y: 40, labelDx: 10, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', style: 'dashed', label: 'س' },
        { id: 'sAE', fromId: 'pB', toId: 'pE', style: 'dashed', arrowEnd: true },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pE', vertexId: 'pA', cId: 'pD', color: '#1d4ed8', ticks: 1 },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', color: '#1d4ed8', ticks: 1 },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'three_parallel_lines_thales_proportion',
    titleAr: 'نظرية طاليس العامة (٣ مستقيمات متوازية وقاطعان)',
    titleEn: 'General Thales Theorem (3 Parallel Lines)',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'إذا قطع مستقيمان عدة مستقيمات متوازية فإن أطوال القطع الناتجة على أحدهما تتناسب مع نظائرها على الآخر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'three_parallel_lines_thales_proportion',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pL1', label: '', x: 80, y: 75, hidden: true },
        { id: 'pR1', label: '', x: 400, y: 75, hidden: true },
        { id: 'pL2', label: '', x: 80, y: 150, hidden: true },
        { id: 'pR2', label: '', x: 400, y: 150, hidden: true },
        { id: 'pL3', label: '', x: 80, y: 235, hidden: true },
        { id: 'pR3', label: '', x: 400, y: 235, hidden: true },
        { id: 'pA', label: 'أ', x: 175, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 152, y: 150, labelDx: -14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 125, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 300, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 325, y: 150, labelDx: 14, labelDy: -6 },
        { id: 'pW', label: 'و', x: 353, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pL1', toId: 'pR1', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 's2', fromId: 'pL2', toId: 'pR2', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 's3', fromId: 'pL3', toId: 'pR3', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sDW', fromId: 'pD', toId: 'pW', color: '#1d4ed8' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sEW', fromId: 'pE', toId: 'pW', color: '#1d4ed8', label: 'س' },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'pythagoras_three_squares_visual',
    titleAr: 'إثبات فيثاغورس البصري (مربعات على أضلاع القائم)',
    titleEn: 'Pythagoras Visual Three Squares Proof',
    gradeBand: 'preparatory',
    category: 'نظريات فيثاغورس وإقليدس',
    descAr: 'مساحة المربع المنشأ على الوتر تساوي مجموع مساحتي المربعين المنشأين على ضلعي القائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pythagoras_three_squares_visual',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 200, y: 120, labelDx: -10, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 200, y: 195, labelDx: -12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 195, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: '', x: 125, y: 120, hidden: true },
        { id: 'pE', label: '', x: 125, y: 195, hidden: true },
        { id: 'pF', label: '', x: 200, y: 290, hidden: true },
        { id: 'pG', label: '', x: 295, y: 290, hidden: true },
        { id: 'pH', label: '', x: 275, y: 25, hidden: true },
        { id: 'pK', label: '', x: 370, y: 100, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٣' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٤' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٥', color: '#1d4ed8' },
        { id: 's1', fromId: 'pA', toId: 'pD' },
        { id: 's2', fromId: 'pD', toId: 'pE' },
        { id: 's3', fromId: 'pE', toId: 'pB' },
        { id: 's4', fromId: 'pB', toId: 'pF' },
        { id: 's5', fromId: 'pF', toId: 'pG' },
        { id: 's6', fromId: 'pG', toId: 'pC' },
        { id: 's7', fromId: 'pA', toId: 'pH', color: '#1d4ed8' },
        { id: 's8', fromId: 'pH', toId: 'pK', color: '#1d4ed8' },
        { id: 's9', fromId: 'pK', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [{ id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pE', 'pD'], fillColor: 'rgba(15, 23, 42, 0.06)' },
        { id: 'f2', pointIds: ['pB', 'pC', 'pG', 'pF'], fillColor: 'rgba(15, 23, 42, 0.06)' },
        { id: 'f3', pointIds: ['pA', 'pC', 'pK', 'pH'], fillColor: 'rgba(29, 78, 216, 0.1)' },
      ],
      labels: [
        { id: 'l1', x: 162, y: 158, text: '٩' },
        { id: 'l2', x: 248, y: 242, text: '١٦' },
        { id: 'l3', x: 285, y: 110, text: '٢٥', color: '#1d4ed8' },
      ],
    }),
  },
  {
    key: 'butterfly_theorem_chords',
    titleAr: 'مبرهنة الفراشة في الدائرة (الأوتار المتقاطعة عند المنتصف)',
    titleEn: 'Butterfly Theorem in Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'إذا نُصِّف وتر في دائرة ورسم منه وتران آخران، فإن تقاطع أضلاع الفراشة مع الوتر الأول يكون متساوي البعدين عن المنتصف',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'butterfly_theorem_chords',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pO', label: '', x: 240, y: 150, hidden: true },
        { id: 'pP', label: 'ل', x: 145, y: 175, labelDx: -14, labelDy: 4 },
        { id: 'pQ', label: 'ن', x: 335, y: 175, labelDx: 14, labelDy: 4 },
        { id: 'pM', label: 'م', x: 240, y: 175, labelDx: 0, labelDy: 15 },
        { id: 'pA', label: 'أ', x: 172, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 288, y: 240, labelDx: 12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 308, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 192, y: 240, labelDx: -12, labelDy: 12 },
        { id: 'pX', label: 'س', x: 196, y: 175, labelDx: -10, labelDy: -12 },
        { id: 'pY', label: 'ص', x: 284, y: 175, labelDx: 10, labelDy: -12 },
      ],
      segments: [
        { id: 'sPQ', fromId: 'pP', toId: 'pQ' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sMX', fromId: 'pM', toId: 'pX', ticks: 1, color: '#1d4ed8' },
        { id: 'sMY', fromId: 'pM', toId: 'pY', ticks: 1, color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 102 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'ptolemy_cyclic_quadrilateral',
    titleAr: 'مبرهنة بطليموس في الشكل الرباعي الدائري',
    titleEn: "Ptolemy's Theorem Cyclic Quadrilateral",
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'في الرباعي الدائري أ ب جـ د: أ جـ × ب د = (أ ب × جـ د) + (ب جـ × أ د)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'ptolemy_cyclic_quadrilateral',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 175, y: 74, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 145, y: 185, labelDx: -14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 280, y: 242, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 336, y: 118, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٦' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٧' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', label: '٨' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'orthodiagonal_quadrilateral_squares_sum',
    titleAr: 'رباعي متعامد القطرين (أ ب² + جـ د² = ب جـ² + أ د²)',
    titleEn: 'Orthodiagonal Quadrilateral Property',
    gradeBand: 'secondary',
    category: 'المضلعات والرباعي',
    descAr: 'في أي شكل رباعي قطراه متعامدان: مجموع مربعي كل ضلعين متقابلين متساوٍ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'orthodiagonal_quadrilateral_squares_sum',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 225, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 165, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 225, y: 245, labelDx: 0, labelDy: 15 },
        { id: 'pD', label: 'د', x: 355, y: 165, labelDx: 14, labelDy: 0 },
        { id: 'pM', label: 'م', x: 225, y: 165, labelDx: -12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٧ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٩ سم' },
        { id: 'sDA', fromId: 'pD', toId: 'pA', label: 'س' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pD', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'varignon_parallelogram_midpoints',
    titleAr: 'مبرهنة فارينيون: منتصفات أضلاع أي شكل رباعي تصنع متوازي أضلاع',
    titleEn: "Varignon's Parallelogram Midpoints",
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'توصيل منتصفات أضلاع أي شكل رباعي ينتج متوازي أضلاع مساحته نصف مساحة الرباعي الأصلي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'varignon_parallelogram_midpoints',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 140, y: 65, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 100, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 350, y: 240, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 365, y: 85, labelDx: 14, labelDy: -10 },
        { id: 'pS', label: 'س', x: 120, y: 145, labelDx: -14, labelDy: 0 },
        { id: 'pP', label: 'ص', x: 225, y: 233, labelDx: 0, labelDy: 15 },
        { id: 'pE', label: 'ع', x: 358, y: 163, labelDx: 14, labelDy: 0 },
        { id: 'pL', label: 'ل', x: 253, y: 75, labelDx: 0, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sSP', fromId: 'pS', toId: 'pP', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'sPE', fromId: 'pP', toId: 'pE', color: '#1d4ed8', parallelArrows: 2 },
        { id: 'sEL', fromId: 'pE', toId: 'pL', color: '#1d4ed8', parallelArrows: 1 },
        { id: 'sLS', fromId: 'pL', toId: 'pS', color: '#1d4ed8', parallelArrows: 2 },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pS', 'pP', 'pE', 'pL'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_butterfly_equal_wings',
    titleAr: 'شبه المنحرف: تساوي مساحتي المثلثين الجانبيين (الأجنحة)',
    titleEn: 'Trapezoid Equal Area Wing Triangles',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'تقاطع قطري شبه المنحرف يصنع مثلثين جانبيين متساويين في المساحة تماماً',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_butterfly_equal_wings',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 175, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 305, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 375, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 139, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.12)' },
        { id: 'f2', pointIds: ['pD', 'pC', 'pM'], fillColor: 'rgba(29, 78, 216, 0.12)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'trapezoid_midsegment_diagonal_segment',
    titleAr: 'القطعة الواصلة بين منتصفي قطري شبه المنحرف',
    titleEn: 'Trapezoid Segment Joining Diagonal Midpoints',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'طول القطعة الواصلة بين منتصفي القطرين يساوي نصف الفرق بين القاعدتين المتوازيتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_midsegment_diagonal_segment',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 295, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 375, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 105, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pX', label: 'س', x: 280, y: 152, labelDx: 10, labelDy: -12 },
        { id: 'pY', label: 'ص', x: 200, y: 152, labelDx: -10, labelDy: -12 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٤ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sDC', fromId: 'pD', toId: 'pC' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', style: 'dashed' },
        { id: 'sXY', fromId: 'pY', toId: 'pX', color: '#1d4ed8', label: 'س ص' },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'parallelogram_four_equal_triangles',
    titleAr: 'تقسيم متوازي الأضلاع بالقطرين إلى ٤ مثلثات متساوية المساحة',
    titleEn: 'Parallelogram Four Equal Area Triangles',
    gradeBand: 'preparatory',
    category: 'المساحات والتكافؤ',
    descAr: 'قطرا متوازي الأضلاع يقسمان سطحه إلى ٤ مثلثات متساوية في المساحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_four_equal_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 380, y: 78, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 222, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 100, y: 222, labelDx: -14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', parallelArrows: 2 },
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1, color: '#1d4ed8' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 1, color: '#1d4ed8' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 2, color: '#1d4ed8' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', ticks: 2, color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pM', 'pD'], fillColor: 'rgba(29, 78, 216, 0.09)' }],
      labels: [],
    }),
  },
  {
    key: 'square_on_diagonal_double_area',
    titleAr: 'المربع المنشأ على قطر مربع آخر (ضعف المساحة)',
    titleEn: 'Square Constructed on Square Diagonal',
    gradeBand: 'preparatory',
    category: 'المساحات والتكافؤ',
    descAr: 'مساحة المربع المنشأ على قطر مربع تساوي ضعف مساحة المربع الأصلي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'square_on_diagonal_double_area',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 120, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 145, y: 220, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 245, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pD', label: 'د', x: 245, y: 120, labelDx: -10, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 345, y: 120, labelDx: 14, labelDy: 12 },
        { id: 'pW', label: 'و', x: 245, y: 20, labelDx: 0, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٥ سم', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', color: '#1d4ed8' },
        { id: 'sEW', fromId: 'pE', toId: 'pW', color: '#1d4ed8' },
        { id: 'sWA', fromId: 'pW', toId: 'pA', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [{ id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true }],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.05)' },
        { id: 'f2', pointIds: ['pA', 'pC', 'pE', 'pW'], fillColor: 'rgba(29, 78, 216, 0.09)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'rhombus_altitude_perimeter_area',
    titleAr: 'ارتفاع المعين ومساحته بدلالة الضلع والارتفاع',
    titleEn: 'Rhombus Altitude & Area Problem',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'حساب ارتفاع المعين من مساحته ومحيطه أو من طول قطريه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_altitude_perimeter_area',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 355, y: 72, labelDx: 14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 300, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 130, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pH', label: 'هـ', x: 185, y: 225, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sCB', fromId: 'pC', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sBA', fromId: 'pB', toId: 'pA', ticks: 1 },
        { id: 'sAH', fromId: 'pA', toId: 'pH', color: '#1d4ed8', style: 'dashed', label: 'ع' },
      ],
      circles: [],
      angles: [{ id: 'aH', aId: 'pA', vertexId: 'pH', cId: 'pC', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'kite_inscribed_circle',
    titleAr: 'الطائرة الورقية المحيطة بدائرة ماسة لأضلاعها',
    titleEn: 'Kite with Inscribed Tangent Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'دائرة تمس أضلاع شكل الطائرة الورقية المتماثل من الداخل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'kite_inscribed_circle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 44, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 145, y: 125, labelDx: -14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 240, y: 262, labelDx: 0, labelDy: 15 },
        { id: 'pD', label: 'د', x: 335, y: 125, labelDx: 14, labelDy: 0 },
        { id: 'pM', label: 'م', x: 240, y: 138, labelDx: 10, labelDy: -8 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 2 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#64748b' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 60, color: '#1d4ed8' }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'regular_octagon_angles_diagonals',
    titleAr: 'المضلع الثماني المنتظم وقياس زاويته الداخلية',
    titleEn: 'Regular Octagon Interior & Central Angles',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'حساب قياس الزاوية الداخلية (١٣٥°) والزاوية المركزية (٤٥°) في الثماني المنتظم',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_octagon_angles_diagonals',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -12, labelDy: 10 },
        { id: 'p1', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -12 },
        { id: 'p2', label: 'ب', x: 311, y: 79, labelDx: 12, labelDy: -10 },
        { id: 'p3', label: 'جـ', x: 340, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'p4', label: 'د', x: 311, y: 221, labelDx: 12, labelDy: 10 },
        { id: 'p5', label: 'هـ', x: 240, y: 250, labelDx: 0, labelDy: 14 },
        { id: 'p6', label: 'و', x: 169, y: 221, labelDx: -12, labelDy: 10 },
        { id: 'p7', label: 'س', x: 140, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'p8', label: 'ص', x: 169, y: 79, labelDx: -12, labelDy: -10 },
      ],
      segments: [
        { id: 's12', fromId: 'p1', toId: 'p2', ticks: 1 },
        { id: 's23', fromId: 'p2', toId: 'p3', ticks: 1 },
        { id: 's34', fromId: 'p3', toId: 'p4', ticks: 1 },
        { id: 's45', fromId: 'p4', toId: 'p5', ticks: 1 },
        { id: 's56', fromId: 'p5', toId: 'p6', ticks: 1 },
        { id: 's67', fromId: 'p6', toId: 'p7', ticks: 1 },
        { id: 's78', fromId: 'p7', toId: 'p8', ticks: 1 },
        { id: 's81', fromId: 'p8', toId: 'p1', ticks: 1 },
        { id: 'sM1', fromId: 'pM', toId: 'p1', color: '#1d4ed8', style: 'dashed' },
        { id: 'sM2', fromId: 'pM', toId: 'p2', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'aM', aId: 'p1', vertexId: 'pM', cId: 'p2', color: '#1d4ed8', label: '٤٥°' },
        { id: 'aI', aId: 'p3', vertexId: 'p4', cId: 'p5', label: 'س°' },
      ],
      fills: [{ id: 'f1', pointIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'pentagram_star_angles_180',
    titleAr: 'النجمة الخماسية ومجموع قياسات زوايا رؤوسها الخمسة (١٨٠°)',
    titleEn: 'Pentagram Star Five Vertices Sum = 180°',
    gradeBand: 'preparatory',
    category: 'الزوايا والمستقيمات',
    descAr: 'برهان أن مجموع قياسات زوايا الرؤوس الخمسة للنجمة الخماسية يساوي ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pentagram_star_angles_180',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 42, labelDx: 0, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 344, y: 118, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 305, y: 240, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 175, y: 240, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 136, y: 118, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sCE', fromId: 'pC', toId: 'pE' },
        { id: 'sEB', fromId: 'pE', toId: 'pB' },
        { id: 'sBD', fromId: 'pB', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pD', vertexId: 'pA', cId: 'pC', color: '#1d4ed8' },
        { id: 'aB', aId: 'pE', vertexId: 'pB', cId: 'pD', color: '#1d4ed8' },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pE', color: '#1d4ed8' },
        { id: 'aD', aId: 'pB', vertexId: 'pD', cId: 'pA', color: '#1d4ed8' },
        { id: 'aE', aId: 'pC', vertexId: 'pE', cId: 'pB', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'regular_hexagon_apothem_area',
    titleAr: 'السداسي المنتظم وعامده (طول العامد ومساحة السداسي)',
    titleEn: 'Regular Hexagon Apothem & Area',
    gradeBand: 'secondary',
    category: 'المساحات والتكافؤ',
    descAr: 'تقسيم السداسي المنتظم إلى ٦ مثلثات متساوية الأضلاع وحساب العامد م هـ والمساحة الكلية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon_apothem_area',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'p1', label: 'أ', x: 190, y: 63, labelDx: -12, labelDy: -10 },
        { id: 'p2', label: 'ب', x: 290, y: 63, labelDx: 12, labelDy: -10 },
        { id: 'p3', label: 'جـ', x: 340, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'p4', label: 'د', x: 290, y: 237, labelDx: 12, labelDy: 12 },
        { id: 'p5', label: 'هـ', x: 190, y: 237, labelDx: -12, labelDy: 12 },
        { id: 'p6', label: 'و', x: 140, y: 150, labelDx: -14, labelDy: 0 },
        { id: 'pH', label: 'ن', x: 240, y: 237, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 's12', fromId: 'p1', toId: 'p2', ticks: 1 },
        { id: 's23', fromId: 'p2', toId: 'p3', ticks: 1 },
        { id: 's34', fromId: 'p3', toId: 'p4', ticks: 1 },
        { id: 's45', fromId: 'p4', toId: 'p5', ticks: 1, label: '٨ سم' },
        { id: 's56', fromId: 'p5', toId: 'p6', ticks: 1 },
        { id: 's61', fromId: 'p6', toId: 'p1', ticks: 1 },
        { id: 'sM4', fromId: 'pM', toId: 'p4', style: 'dashed' },
        { id: 'sM5', fromId: 'pM', toId: 'p5', style: 'dashed' },
        { id: 'sMH', fromId: 'pM', toId: 'pH', color: '#1d4ed8', label: 'ع' },
      ],
      circles: [],
      angles: [{ id: 'aH', aId: 'pM', vertexId: 'pH', cId: 'p4', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pM', 'p4', 'p5'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'archimedes_arbelos_semicircles',
    titleAr: 'سِكين أرخميدس (الأربيلوس: ٣ أنصاف دوائر متماسة)',
    titleEn: 'Archimedes Arbelos Three Semicircles',
    gradeBand: 'secondary',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'حساب محيط ومساحة المنطقة المحصورة بين نصف الدائرة الكبيرة ونصفي الدائرتين الصغيرتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'archimedes_arbelos_semicircles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 90, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 390, y: 215, labelDx: 14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 210, y: 215, labelDx: 0, labelDy: 16 },
        { id: 'pM', label: 'م', x: 240, y: 215, hidden: true },
        { id: 'pM1', label: 'ن١', x: 150, y: 215, hidden: true },
        { id: 'pM2', label: 'ن٢', x: 300, y: 215, hidden: true },
        { id: 'pD', label: 'د', x: 210, y: 68, labelDx: 0, labelDy: -12 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', label: '٩ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [
        { id: 'cMain', centerId: 'pM', radius: 150, startAngleDeg: 180, endAngleDeg: 360, fillColor: 'rgba(29, 78, 216, 0.1)' },
        { id: 'cLeft', centerId: 'pM1', radius: 60, startAngleDeg: 180, endAngleDeg: 360, fillColor: '#ffffff' },
        { id: 'cRight', centerId: 'pM2', radius: 90, startAngleDeg: 180, endAngleDeg: 360, fillColor: '#ffffff' },
      ],
      angles: [{ id: 'aC', aId: 'pD', vertexId: 'pC', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'hippocrates_lunes_right_triangle',
    titleAr: 'هلالا أبقراط على المثلث القائم الزاوية',
    titleEn: 'Lunes of Hippocrates on Right Triangle',
    gradeBand: 'secondary',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'مجموع مساحتي الهلالين المنشأين على ضلعي القائمة يساوي مساحة المثلث القائم نفسه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'hippocrates_lunes_right_triangle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 160, y: 175, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 320, y: 175, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 240, y: 95, labelDx: 0, labelDy: -14 },
        { id: 'pM', label: '', x: 240, y: 175, hidden: true },
        { id: 'pM1', label: '', x: 200, y: 135, hidden: true },
        { id: 'pM2', label: '', x: 280, y: 135, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sCB', fromId: 'pC', toId: 'pB', ticks: 1 },
      ],
      circles: [
        { id: 'c1', centerId: 'pM1', radius: 57, startAngleDeg: 135, endAngleDeg: 315, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'c2', centerId: 'pM2', radius: 57, startAngleDeg: 225, endAngleDeg: 405, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.14)' },
        { id: 'cBig', centerId: 'pM', radius: 80, startAngleDeg: 180, endAngleDeg: 360, fillColor: '#ffffff' },
      ],
      angles: [{ id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'three_mutually_tangent_circles_triangle',
    titleAr: '٣ دوائر متماسة من الخارج مثنى مثنى ومثلث المراكز',
    titleEn: 'Three Mutually Externally Tangent Circles',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'أطوال أضلاع مثلث المراكز تساوي مجموع أنصاف الأقطار (نق١ + نق٢ ، نق٢ + نق٣ ، نق١ + نق٣)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'three_mutually_tangent_circles_triangle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 175, labelDx: -14, labelDy: 8 },
        { id: 'pN', label: 'ن', x: 305, y: 175, labelDx: 14, labelDy: 8 },
        { id: 'pK', label: 'ك', x: 237, y: 95, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', label: '١١ سم' },
        { id: 'sNK', fromId: 'pN', toId: 'pK', label: '٩ سم' },
        { id: 'sKM', fromId: 'pK', toId: 'pM', label: '١٠ سم' },
      ],
      circles: [
        { id: 'cM', centerId: 'pM', radius: 65, color: '#1d4ed8' },
        { id: 'cN', centerId: 'pN', radius: 55 },
        { id: 'cK', centerId: 'pK', radius: 41 },
      ],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'four_tangent_circles_inside_square',
    titleAr: '٤ دوائر متطابقة متماسة داخل مربع (مساحة المنطقة المظللة)',
    titleEn: 'Four Congruent Tangent Circles in Square',
    gradeBand: 'preparatory',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'حساب مساحة الجزء المظلل بين المربع و٤ دوائر متماسة متطابقة بداخله',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'four_tangent_circles_inside_square',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 330, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 240, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 150, y: 240, labelDx: -12, labelDy: 12 },
        { id: 'p1', label: '', x: 195, y: 105, hidden: true },
        { id: 'p2', label: '', x: 285, y: 105, hidden: true },
        { id: 'p3', label: '', x: 195, y: 195, hidden: true },
        { id: 'p4', label: '', x: 285, y: 195, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [
        { id: 'c1', centerId: 'p1', radius: 45, fillColor: '#ffffff' },
        { id: 'c2', centerId: 'p2', radius: 45, fillColor: '#ffffff' },
        { id: 'c3', centerId: 'p3', radius: 45, fillColor: '#ffffff' },
        { id: 'c4', centerId: 'p4', radius: 45, fillColor: '#ffffff' },
      ],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.14)' }],
      labels: [],
    }),
  },
  {
    key: 'concentric_annulus_tangent_chord',
    titleAr: 'وتر في الدائرة الكبرى يمس الصغرى (مساحة الحلقة الدائرية)',
    titleEn: 'Annulus Area from Chord Tangent to Inner Circle',
    gradeBand: 'secondary',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'حساب مساحة المنطقة المحصورة بين دائرتين متحدتي المركز بمعلومية طول الوتر المماس فقط',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'concentric_annulus_tangent_chord',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 240, y: 205, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 158, y: 205, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 322, y: 205, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٦ سم', color: '#1d4ed8' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', style: 'dashed' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', style: 'dashed' },
      ],
      circles: [
        { id: 'cOut', centerId: 'pM', radius: 99, fillColor: 'rgba(29, 78, 216, 0.12)' },
        { id: 'cIn', centerId: 'pM', radius: 55, fillColor: '#ffffff' },
      ],
      angles: [{ id: 'aD', aId: 'pM', vertexId: 'pD', cId: 'pB', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'common_external_tangent_two_circles',
    titleAr: 'المماس المشترك الخارجي لدائرتين (حساب طول القطعة المماسة)',
    titleEn: 'Common External Tangent of Two Circles',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'طول المماس المشترك الخارجي أ ب لدائرتين مركزاهما م، ن باستخدام مثلث قائم مساعد',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'common_external_tangent_two_circles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 145, y: 165, labelDx: -12, labelDy: 12 },
        { id: 'pN', label: 'ن', x: 335, y: 165, labelDx: 12, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 158, y: 92, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 344, y: 122, labelDx: 10, labelDy: -12 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', label: '١٥ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: 'س' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٨ سم' },
        { id: 'sNB', fromId: 'pN', toId: 'pB', label: '٥ سم' },
      ],
      circles: [
        { id: 'cM', centerId: 'pM', radius: 74 },
        { id: 'cN', centerId: 'pN', radius: 44 },
      ],
      angles: [
        { id: 'aA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true },
        { id: 'aB', aId: 'pN', vertexId: 'pB', cId: 'pA', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'power_of_point_secant_tangent',
    titleAr: 'قوة نقطة بالنسبة لدائرة: المماس والقاطع (أ ب² = أ جـ × أ د)',
    titleEn: 'Tangent-Secant Power of a Point',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'مربع طول المماس من نقطة خارج الدائرة يساوي حاصل ضرب القاطع في جزئه الخارجي',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_of_point_secant_tangent',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 280, y: 155, labelDx: 12, labelDy: 8 },
        { id: 'pA', label: 'أ', x: 85, y: 195, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 235, y: 80, labelDx: -6, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 195, y: 174, labelDx: -8, labelDy: -12 },
        { id: 'pD', label: 'د', x: 368, y: 141, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: 'س' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٤ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', label: '٥ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 88 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'power_of_point_two_secants',
    titleAr: 'قوة نقطة: تقاطع قاطعين خارج الدائرة',
    titleEn: 'Two Secants Intersecting Outside Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'أ ب × أ جـ = أ د × أ هـ لحساب طول الجزء المجهول من القاطع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_of_point_two_secants',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 290, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 80, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 205, y: 112, labelDx: -8, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 372, y: 63, labelDx: 14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 205, y: 188, labelDx: -8, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 372, y: 237, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '٨ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', label: '٦ سم', color: '#1d4ed8' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', label: 'س', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 92 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'four_leaf_petal_area_square',
    titleAr: 'الوريدات الأربع داخل مربع (تقاطع ٤ أنصاف دوائر)',
    titleEn: 'Four Leaf Petal Shaded Region in Square',
    gradeBand: 'secondary',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'مساحة البتلات الأربع المظللة الناتجة عن رسم ٤ أنصاف دوائر أقطارها أضلاع المربع',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'four_leaf_petal_area_square',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 330, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 240, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 150, y: 240, labelDx: -12, labelDy: 12 },
        { id: 'pT', label: '', x: 240, y: 60, hidden: true },
        { id: 'pR', label: '', x: 330, y: 150, hidden: true },
        { id: 'pBt', label: '', x: 240, y: 240, hidden: true },
        { id: 'pL', label: '', x: 150, y: 150, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [
        { id: 'cT', centerId: 'pT', radius: 90, startAngleDeg: 0, endAngleDeg: 180, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'cB', centerId: 'pBt', radius: 90, startAngleDeg: 180, endAngleDeg: 360, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'cL', centerId: 'pL', radius: 90, startAngleDeg: 270, endAngleDeg: 450, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'cR', centerId: 'pR', radius: 90, startAngleDeg: 90, endAngleDeg: 270, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
      ],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'power_of_point_two_chords_inside',
    titleAr: 'تقاطع وترين داخل الدائرة (م أ × م ب = م جـ × م د)',
    titleEn: 'Intersecting Chords Inside Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'حساب طول الجزء المجهول من وترين متقاطعين داخل الدائرة باستخدام تشابه المثلثين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_of_point_two_chords_inside',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pO', label: '', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 145, y: 112, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 332, y: 185, labelDx: 14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 268, y: 52, labelDx: 10, labelDy: -12 },
        { id: 'pD', label: 'د', x: 180, y: 230, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 222, y: 142, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE', label: '٤ سم' },
        { id: 'sEB', fromId: 'pE', toId: 'pB', label: '٦ سم' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', label: '٨ سم', color: '#1d4ed8' },
        { id: 'sED', fromId: 'pE', toId: 'pD', label: 'س', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pO', radius: 102 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'miquel_point_triangle_three_circles',
    titleAr: 'نقطة ميكيل: تلاقي ٣ دوائر مارة برؤوس ونقاط أضلاع المثلث',
    titleEn: "Miquel's Theorem Concurrent Three Circles",
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'الدوائر الثلاث المارة بكل رأس ونقطتين على الضلعين المجاورين تتلاقى جميعاً في نقطة واحدة (نقطة ميكيل)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'miquel_point_triangle_three_circles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 125, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 355, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 185, y: 141, labelDx: -12, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 295, y: 141, labelDx: 12, labelDy: -8 },
        { id: 'pW', label: 'و', x: 240, y: 235, labelDx: 0, labelDy: 15 },
        { id: 'pM', label: 'م', x: 240, y: 175, labelDx: 0, labelDy: -12 },
        { id: 'pO1', label: '', x: 240, y: 115, hidden: true },
        { id: 'pO2', label: '', x: 185, y: 202, hidden: true },
        { id: 'pO3', label: '', x: 295, y: 202, hidden: true },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
      ],
      circles: [
        { id: 'c1', centerId: 'pO1', radius: 60, color: '#1d4ed8', style: 'dashed' },
        { id: 'c2', centerId: 'pO2', radius: 63, color: '#059669', style: 'dashed' },
        { id: 'c3', centerId: 'pO3', radius: 63, color: '#7c3aed', style: 'dashed' },
      ],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'reuleaux_triangle_constant_width',
    titleAr: 'مثلث رولو المتساوي العرض (٣ أقواس متقاطعة)',
    titleEn: 'Reuleaux Triangle Constant Width Curve',
    gradeBand: 'secondary',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'حساب محيط ومساحة مثلث رولو المكوّن من ٣ أقواس دائرية مركز كل قوس عند الرأس المقابل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'reuleaux_triangle_constant_width',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 165, y: 208, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 315, y: 208, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', style: 'dashed' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', style: 'dashed', label: '٦ سم' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', style: 'dashed' },
      ],
      circles: [
        { id: 'cA', centerId: 'pA', radius: 150, startAngleDeg: 60, endAngleDeg: 120, color: '#1d4ed8' },
        { id: 'cB', centerId: 'pB', radius: 150, startAngleDeg: 300, endAngleDeg: 360, color: '#1d4ed8' },
        { id: 'cC', centerId: 'pC', radius: 150, startAngleDeg: 180, endAngleDeg: 240, color: '#1d4ed8' },
      ],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'quarter_circle_inscribed_circle',
    titleAr: 'دائرة ماسة داخلياً لربع دائرة ونصفي قطريه',
    titleEn: 'Circle Inscribed in Quarter-Circle Sector',
    gradeBand: 'secondary',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'حساب نصف قطر الدائرة الصغيرة المرسومة داخل ربع دائرة نصف قطرها نق',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'quarter_circle_inscribed_circle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 155, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 315, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 155, y: 75, labelDx: -14, labelDy: -12 },
        { id: 'pN', label: 'ن', x: 221, y: 169, labelDx: 10, labelDy: -8 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '١٠ سم' },
        { id: 'sMB', fromId: 'pM', toId: 'pB' },
        { id: 'sMN', fromId: 'pM', toId: 'pN', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [
        { id: 'cQ', centerId: 'pM', radius: 160, startAngleDeg: 270, endAngleDeg: 360 },
        { id: 'cIn', centerId: 'pN', radius: 66, color: '#1d4ed8', fillColor: 'rgba(29, 78, 216, 0.08)' },
      ],
      angles: [{ id: 'aM', aId: 'pB', vertexId: 'pM', cId: 'pA', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'four_corner_spandrels_circle_square',
    titleAr: 'دائرة تمس أضلاع مربع من الداخل (الزوايا الأربع المظللة)',
    titleEn: 'Square Minus Inscribed Circle (Four Spandrels)',
    gradeBand: 'preparatory',
    category: 'الدائرة والمحيط والمساحة',
    descAr: 'حساب مساحة المنطقة المظللة بين مربع طول ضلعه ل والدائرة الماسة لأضلاعه من الداخل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'four_corner_spandrels_circle_square',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 150, y: 60, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 330, y: 60, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 330, y: 240, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 150, y: 240, labelDx: -12, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٤ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, fillColor: '#ffffff' }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.14)' }],
      labels: [],
    }),
  },
  {
    key: 'inscribed_hexagon_side_equals_radius',
    titleAr: 'السداسي المنتظم المرسوم داخل دائرة (طول ضلعه = نق)',
    titleEn: 'Regular Hexagon Inscribed in Circle (s = r)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'الربط بين طول ضلع السداسي المنتظم المرسوم داخل دائرة ونصف قطرها ومحيطهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_hexagon_side_equals_radius',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'p1', label: 'أ', x: 192, y: 67, labelDx: -12, labelDy: -10 },
        { id: 'p2', label: 'ب', x: 288, y: 67, labelDx: 12, labelDy: -10 },
        { id: 'p3', label: 'جـ', x: 336, y: 150, labelDx: 14, labelDy: 0 },
        { id: 'p4', label: 'د', x: 288, y: 233, labelDx: 12, labelDy: 12 },
        { id: 'p5', label: 'هـ', x: 192, y: 233, labelDx: -12, labelDy: 12 },
        { id: 'p6', label: 'و', x: 144, y: 150, labelDx: -14, labelDy: 0 },
      ],
      segments: [
        { id: 's12', fromId: 'p1', toId: 'p2', ticks: 1 },
        { id: 's23', fromId: 'p2', toId: 'p3', ticks: 1 },
        { id: 's34', fromId: 'p3', toId: 'p4', ticks: 1 },
        { id: 's45', fromId: 'p4', toId: 'p5', ticks: 1 },
        { id: 's56', fromId: 'p5', toId: 'p6', ticks: 1 },
        { id: 's61', fromId: 'p6', toId: 'p1', ticks: 1 },
        { id: 'sM3', fromId: 'pM', toId: 'p3', color: '#1d4ed8', ticks: 1, label: '٨ سم' },
        { id: 'sM4', fromId: 'pM', toId: 'p4', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 96 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'inscribed_equilateral_triangle_side_radius',
    titleAr: 'المثلث المتساوي الأضلاع المرسوم داخل دائرة (ل = جذر ٣ × نق)',
    titleEn: 'Equilateral Triangle Inscribed in Circle',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'العلاقة بين نصف قطر الدائرة المحيطة بمثلث متساوي الأضلاع وطول ضلعه ومساحته',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_equilateral_triangle_side_radius',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 155, y: 199, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 325, y: 199, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1, label: 'س' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98 }],
      angles: [{ id: 'aM', aId: 'pB', vertexId: 'pM', cId: 'pC', color: '#1d4ed8', label: '١٢٠°' }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'exterior_bisector_isosceles_parallel_base',
    titleAr: 'منصف الزاوية الخارجة عند رأس المثلث المتساوي الساقين يوازي القاعدة',
    titleEn: 'Vertex Exterior Bisector Parallel to Isosceles Base',
    gradeBand: 'preparatory',
    category: 'المثلثات والإنشاءات',
    descAr: 'برهان أن الشعاع المنصف للزاوية الخارجة عند رأس المثلث المتساوي الساقين يوازي قاعدته',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'exterior_bisector_isosceles_parallel_base',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 220, y: 105, labelDx: -12, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 145, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 230, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 270, y: 38, labelDx: 12, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 375, y: 105, labelDx: 12, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sBD', fromId: 'pA', toId: 'pD', style: 'dashed', arrowEnd: true },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8', arrowEnd: true, parallelArrows: 1 },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pD', vertexId: 'pA', cId: 'pE', color: '#1d4ed8', ticks: 1 },
        { id: 'a2', aId: 'pE', vertexId: 'pA', cId: 'pC', color: '#1d4ed8', ticks: 1 },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'folded_rectangle_corner_congruence',
    titleAr: 'مسألة طي زاوية المستطيل وتطابق الزوايا الناتجة',
    titleEn: 'Folded Rectangle Corner Angle Problem',
    gradeBand: 'preparatory',
    category: 'التطابق والتحويلات الهندسية',
    descAr: 'حساب قياس الزاوية المجهولة عند طي ركن مستطيل ليتطابق مع الضلع المقابل',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'folded_rectangle_corner_congruence',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 115, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 365, y: 70, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 365, y: 225, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 115, y: 225, labelDx: -12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 255, y: 70, labelDx: 0, labelDy: -14 },
        { id: 'pF', label: 'و', x: 205, y: 225, labelDx: 0, labelDy: 16 },
        { id: 'pC2', label: 'جـ\'', x: 165, y: 125, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAE', fromId: 'pA', toId: 'pE' },
        { id: 'sEB', fromId: 'pE', toId: 'pB', style: 'dashed' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', style: 'dashed' },
        { id: 'sDF', fromId: 'pD', toId: 'pF' },
        { id: 'sFC', fromId: 'pF', toId: 'pC', style: 'dashed' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#1d4ed8' },
        { id: 'sEC2', fromId: 'pE', toId: 'pC2', color: '#1d4ed8' },
        { id: 'sFC2', fromId: 'pF', toId: 'pC2', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pE', cId: 'pC2', label: '٥٠°' },
        { id: 'a2', aId: 'pC2', vertexId: 'pE', cId: 'pF', color: '#1d4ed8', label: 'س°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pE', 'pF', 'pC2'], fillColor: 'rgba(29, 78, 216, 0.1)' }],
      labels: [],
    }),
  },
  {
    key: 'two_squares_shared_vertex_sas_congruence',
    titleAr: 'مربعان مشتركان في رأس واحد وتطابق المثلثين (ضلع-زاوية-ضلع)',
    titleEn: 'Two Squares Sharing Vertex SAS Congruence',
    gradeBand: 'preparatory',
    category: 'التطابق والتحويلات الهندسية',
    descAr: 'برهان تطابق المثلثين أ ب هـ و أ د جـ وتعامد القطعتين الواصلتين بين الرأسين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_squares_shared_vertex_sas_congruence',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 230, y: 170, labelDx: -12, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 130, y: 170, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 130, y: 70, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 230, y: 70, labelDx: 10, labelDy: -12 },
        { id: 'pE', label: 'هـ', x: 280, y: 110, labelDx: 12, labelDy: -10 },
        { id: 'pW', label: 'و', x: 340, y: 160, labelDx: 14, labelDy: -6 },
        { id: 'pZ', label: 'ز', x: 290, y: 220, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEW', fromId: 'pE', toId: 'pW', ticks: 2 },
        { id: 'sWZ', fromId: 'pW', toId: 'pZ', ticks: 2 },
        { id: 'sZA', fromId: 'pZ', toId: 'pA', ticks: 2 },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#1d4ed8' },
        { id: 'sDZ', fromId: 'pD', toId: 'pZ', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [{ id: 'aA', aId: 'pD', vertexId: 'pA', cId: 'pB', isRight: true }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'euclid_leg_projection_theorem',
    titleAr: 'نظرية إقليدس لمربع ضلع القائمة (أ ب² = ب د × ب جـ)',
    titleEn: "Euclid's Leg Projection Theorem",
    gradeBand: 'preparatory',
    category: 'نظريات فيثاغورس وإقليدس',
    descAr: 'مربع طول ضلع القائمة يساوي حاصل ضرب مسقطه على الوتر في طول الوتر كله',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclid_leg_projection_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 195, y: 75, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 195, y: 215, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 375, y: 215, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: 'س' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '٥ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'midpoint_triangle_half_perimeter',
    titleAr: 'محيط المثلث المكوّن من منتصفات الأضلاع (نصف المحيط)',
    titleEn: 'Midpoint Triangle Half-Perimeter Theorem',
    gradeBand: 'preparatory',
    category: 'المثلثات والإنشاءات',
    descAr: 'القطعة المستقيمة المرسومة بين منتصفي ضلعين في مثلث توازي الضلع الثالث وتساوي نصفه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'midpoint_triangle_half_perimeter',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 110, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 370, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 175, y: 145, labelDx: -14, labelDy: -6 },
        { id: 'pE', label: 'هـ', x: 305, y: 145, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', parallelArrows: 1, color: '#1d4ed8', label: 'س' },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'median_hypotenuse_thirty_sixty_triangle',
    titleAr: 'المثلث الثلاثيني الستيني ومتوسط الوتر (المثلث المتساوي الأضلاع)',
    titleEn: '30-60-90 Triangle with Median to Hypotenuse',
    gradeBand: 'preparatory',
    category: 'المثلثات والإنشاءات',
    descAr: 'الضلع المقابل للزاوية ٣٠° يساوي نصف الوتر والمتوسط الخارج من القائمة يساوي نصف الوتر أيضاً',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'median_hypotenuse_thirty_sixty_triangle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 130, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 130, y: 228, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 390, y: 228, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 260, y: 153, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [],
      angles: [
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', color: '#1d4ed8', label: '٣٠°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'central_inscribed_angle_same_arc',
    titleAr: 'الزاوية المحيطية والمركزية المشتركتان في نفس القوس',
    titleEn: 'Inscribed Angle Half of Central Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية المحيطية يساوي نصف قياس الزاوية المركزية المشتركة معها في القوس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'central_inscribed_angle_same_arc',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 6 },
        { id: 'pA', label: 'أ', x: 240, y: 52, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 162, y: 210, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 318, y: 210, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', color: '#1d4ed8' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 98 }],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: 'س°' },
        { id: 'aM', aId: 'pB', vertexId: 'pM', cId: 'pC', color: '#1d4ed8', label: '١١٠°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'tangent_chord_alternate_segment_theorem',
    titleAr: 'الزاوية المماسية تساوي الزاوية المحيطية المرسومة على الوتر من الجهة الأخرى',
    titleEn: 'Alternate Segment (Tangent-Chord) Theorem',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية المماسية جـ أ ب يساوي قياس الزاوية المحيطية أ د ب المقابلة لوتر التماس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_chord_alternate_segment_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 138, hidden: true },
        { id: 'pA', label: 'أ', x: 240, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pB', label: 'ب', x: 325, y: 105, labelDx: 14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 160, y: 92, labelDx: -14, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 365, y: 230, labelDx: 12, labelDy: 14 },
        { id: 'pE', label: 'هـ', x: 115, y: 230, labelDx: -12, labelDy: 14 },
      ],
      segments: [
        { id: 'sEC', fromId: 'pE', toId: 'pC', arrowStart: true, arrowEnd: true },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sDB', fromId: 'pD', toId: 'pB' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 92 }],
      angles: [
        { id: 'aTan', aId: 'pB', vertexId: 'pA', cId: 'pC', color: '#1d4ed8', label: '٦٥°' },
        { id: 'aIns', aId: 'pA', vertexId: 'pD', cId: 'pB', color: '#1d4ed8', label: 'س°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'two_tangents_from_external_point',
    titleAr: 'القطعتان المماستان المرسومتان من نقطة خارج دائرة متساويتان في الطول',
    titleEn: 'Equal Tangents from External Point',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'أ ب = أ جـ وم أ ينصف زاوية الرأس أ والزاوية المركزية م',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_tangents_from_external_point',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 295, y: 150, labelDx: 12, labelDy: 6 },
        { id: 'pA', label: 'أ', x: 95, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 255, y: 70, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 255, y: 230, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٢ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', label: '٥ سم' },
        { id: 'sMC', fromId: 'pM', toId: 'pC' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 89 }],
      angles: [
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pM', isRight: true },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pM', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'thales_diameter_right_angle',
    titleAr: 'الزاوية المحيطية المرسومة في نصف دائرة قائمة (٩٠°)',
    titleEn: "Thales' Semicircle Right Angle Theorem",
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'كل زاوية محيطية مرسومة على قطر الدائرة تساوي ٩٠° تماماً',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_diameter_right_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 140, y: 155, labelDx: -14, labelDy: 6 },
        { id: 'pB', label: 'ب', x: 340, y: 155, labelDx: 14, labelDy: 6 },
        { id: 'pC', label: 'جـ', x: 205, y: 61, labelDx: -6, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', color: '#1d4ed8', label: '٨ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 100 }],
      angles: [{ id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.06)' }],
      labels: [],
    }),
  },
  {
    key: 'cyclic_quad_supplementary_opposite_angles',
    titleAr: 'الرباعي الدائري: كل زاويتين متقابلتين متكاملتان (١٨٠°)',
    titleEn: 'Cyclic Quadrilateral Supplementary Opposite Angles',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'في الشكل الرباعي الدائري أ ب جـ د: ق(∠ أ) + ق(∠ جـ) = ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_supplementary_opposite_angles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, hidden: true },
        { id: 'pA', label: 'أ', x: 170, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 145, y: 185, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 285, y: 238, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 335, y: 120, labelDx: 14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 99 }],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pD', color: '#1d4ed8', label: '١١٠°' },
        { id: 'aC', aId: 'pD', vertexId: 'pC', cId: 'pB', color: '#1d4ed8', label: 'س°' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'vertical_opposite_angles_algebra_unknown',
    titleAr: 'تقاطع مستقيمين والزاويتان المتقابلتان بالرأس',
    titleEn: 'Vertical Opposite Angles Unknown Angle',
    gradeBand: 'preparatory',
    category: 'الزوايا والمستقيمات',
    descAr: 'الزاويتان المتقابلتان بالرأس متساويتان في القياس والزوايا المتجاورة على مستقيم متكاملة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'vertical_opposite_angles_algebra_unknown',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -16 },
        { id: 'pA', label: 'أ', x: 100, y: 95, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 380, y: 205, labelDx: 12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 85, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 105, y: 215, labelDx: -12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pM', cId: 'pD', color: '#1d4ed8', label: '٢س + ١٠°' },
        { id: 'a2', aId: 'pC', vertexId: 'pM', cId: 'pB', color: '#1d4ed8', label: '٧٠°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'parallel_lines_zigzag_m_angle',
    titleAr: 'مستقيمان متوازيان وشعاعان منكسران (زاوية حرف M)',
    titleEn: 'Parallel Lines Zigzag M-Angle Sum',
    gradeBand: 'preparatory',
    category: 'الزوايا والمستقيمات',
    descAr: 'حساب قياس الزاوية الوسطى المحصورة بين شعاعين قاطعين لمستقيمين متوازيين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallel_lines_zigzag_m_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 105, y: 78, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 375, y: 78, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 105, y: 225, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 375, y: 225, labelDx: 12, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 280, y: 152, labelDx: 14, labelDy: 0 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pE', label: '٣٥°' },
        { id: 'aC', aId: 'pE', vertexId: 'pC', cId: 'pD', label: '٤٥°' },
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pC', color: '#1d4ed8', label: 'س°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'butterfly_similarity_parallel_bases',
    titleAr: 'تشابه المثلثين بنظرية الساعة الرملية (المتوازيان المتقابلان)',
    titleEn: 'Hourglass / Butterfly Similar Triangles',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'تشابه مثلثين متقابلين بالرأس ضلعاهما المتقابلان متوازيان لحساب طول الضلع المجهول',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'butterfly_similarity_parallel_bases',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 140, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 340, y: 72, labelDx: 12, labelDy: -10 },
        { id: 'pM', label: 'م', x: 240, y: 158, labelDx: 14, labelDy: 0 },
        { id: 'pC', label: 'جـ', x: 170, y: 235, labelDx: -12, labelDy: 12 },
        { id: 'pD', label: 'د', x: 310, y: 235, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1, color: '#1d4ed8', label: 'س' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', label: '٨ سم' },
        { id: 'sMD', fromId: 'pM', toId: 'pD', label: '٤ سم' },
      ],
      circles: [], angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'f2', pointIds: ['pC', 'pD', 'pM'], fillColor: 'rgba(29, 78, 216, 0.06)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'angle_bisector_interior_triangle',
    titleAr: 'منصف الزاوية الداخلية للمثلث ونسبة الجزأين',
    titleEn: 'Interior Angle Bisector Ratio Theorem',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب',
    descAr: 'أ د ينصف زاوية الرأس أ: أ ب / أ جـ = ب د / د جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'angle_bisector_interior_triangle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 225, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 255, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 375, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٩ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٦ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', color: '#1d4ed8', label: 'س' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pD', color: '#1d4ed8', ticks: 1 },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', color: '#1d4ed8', ticks: 1 },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'cyclic_quad_exterior_angle_equals_opposite_interior',
    titleAr: 'الزاوية الخارجة عن الشكل الرباعي الدائري',
    titleEn: 'Cyclic Quadrilateral Exterior Angle Property',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية الخارجة عند أي رأس في الرباعي الدائري يساوي قياس الداخلة المقابلة للمجاورة لها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_exterior_angle_equals_opposite_interior',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 225, y: 145, hidden: true },
        { id: 'pA', label: 'أ', x: 165, y: 72, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 135, y: 180, labelDx: -14, labelDy: 8 },
        { id: 'pC', label: 'جـ', x: 270, y: 230, labelDx: 0, labelDy: 15 },
        { id: 'pD', label: 'د', x: 315, y: 115, labelDx: 14, labelDy: -8 },
        { id: 'pE', label: 'هـ', x: 385, y: 230, labelDx: 12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
        { id: 'sCE', fromId: 'pC', toId: 'pE', color: '#1d4ed8', arrowEnd: true },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 96 }],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pD', color: '#1d4ed8', label: '٨٥°' },
        { id: 'aExt', aId: 'pD', vertexId: 'pC', cId: 'pE', color: '#1d4ed8', label: 'س°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'equilateral_triangle_tessellation_four_parts',
    titleAr: 'تبليط مثلث متساوي الأضلاع بـ ٤ مثلثات متطابقة (مقياس المساحة)',
    titleEn: 'Equilateral Triangle 4-Triangle Subdivision',
    gradeBand: 'primary',
    category: 'المساحات والتكافؤ',
    descAr: 'حساب نسبة مساحة المثلث الأوسط المظلل إلى مساحة المثلث المتساوي الأضلاع الكبير',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'equilateral_triangle_tessellation_four_parts',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 48, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 130, y: 238, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 350, y: 238, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 185, y: 143, labelDx: -14, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 295, y: 143, labelDx: 14, labelDy: -4 },
        { id: 'pW', label: 'و', x: 240, y: 238, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCA', fromId: 'pC', toId: 'pA', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#1d4ed8' },
        { id: 'sEW', fromId: 'pE', toId: 'pW', color: '#1d4ed8' },
        { id: 'sWD', fromId: 'pW', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pD', 'pE', 'pW'], fillColor: 'rgba(29, 78, 216, 0.16)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_decagon_central_interior_angle',
    titleAr: 'المضلع العشاري المنتظم وزاويتاه المركزية والداخلية',
    titleEn: 'Regular Decagon Central & Interior Angles',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'الزاوية المركزية للعشاري المنتظم ٣٦° وزاويته الداخلية ١٤٤°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_decagon_central_interior_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -12, labelDy: 10 },
        { id: 'p1', label: 'أ', x: 240, y: 50, labelDx: 0, labelDy: -12 },
        { id: 'p2', label: 'ب', x: 299, y: 69, labelDx: 12, labelDy: -8 },
        { id: 'p3', label: 'جـ', x: 335, y: 119, labelDx: 14, labelDy: -4 },
        { id: 'p4', label: 'د', x: 335, y: 181, labelDx: 14, labelDy: 4 },
        { id: 'p5', label: 'هـ', x: 299, y: 231, labelDx: 12, labelDy: 10 },
        { id: 'p6', label: 'و', x: 240, y: 250, labelDx: 0, labelDy: 14 },
        { id: 'p7', label: 'س', x: 181, y: 231, labelDx: -12, labelDy: 10 },
        { id: 'p8', label: 'ص', x: 145, y: 181, labelDx: -14, labelDy: 4 },
        { id: 'p9', label: 'ع', x: 145, y: 119, labelDx: -14, labelDy: -4 },
        { id: 'p10', label: 'ل', x: 181, y: 69, labelDx: -12, labelDy: -8 },
      ],
      segments: [
        { id: 's1', fromId: 'p1', toId: 'p2', ticks: 1 },
        { id: 's2', fromId: 'p2', toId: 'p3', ticks: 1 },
        { id: 's3', fromId: 'p3', toId: 'p4', ticks: 1 },
        { id: 's4', fromId: 'p4', toId: 'p5', ticks: 1 },
        { id: 's5', fromId: 'p5', toId: 'p6', ticks: 1 },
        { id: 's6', fromId: 'p6', toId: 'p7', ticks: 1 },
        { id: 's7', fromId: 'p7', toId: 'p8', ticks: 1 },
        { id: 's8', fromId: 'p8', toId: 'p9', ticks: 1 },
        { id: 's9', fromId: 'p9', toId: 'p10', ticks: 1 },
        { id: 's10', fromId: 'p10', toId: 'p1', ticks: 1 },
        { id: 'sM1', fromId: 'pM', toId: 'p1', color: '#1d4ed8', style: 'dashed' },
        { id: 'sM2', fromId: 'pM', toId: 'p2', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'aM', aId: 'p1', vertexId: 'pM', cId: 'p2', color: '#1d4ed8', label: '٣٦°' }],
      fills: [{ id: 'f1', pointIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'hexagram_star_of_david_six_triangles',
    titleAr: 'النجمة السداسية المنتظمة (مثلثان متطابقان متقاطعان)',
    titleEn: 'Regular Hexagram Two Overlapping Triangles',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'حساب مجموع زوايا الرؤوس الستة أو نسبة مساحة الرؤوس إلى السداسي الأوسط',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'hexagram_star_of_david_six_triangles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 45, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 150, y: 202, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 330, y: 202, labelDx: 14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 240, y: 255, labelDx: 0, labelDy: 15 },
        { id: 'pE', label: 'هـ', x: 150, y: 98, labelDx: -14, labelDy: -10 },
        { id: 'pW', label: 'و', x: 330, y: 98, labelDx: 14, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#1d4ed8' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', color: '#1d4ed8' },
        { id: 'sDE', fromId: 'pD', toId: 'pE' },
        { id: 'sEW', fromId: 'pE', toId: 'pW' },
        { id: 'sWD', fromId: 'pW', toId: 'pD' },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'isosceles_trapezoid_diagonal_pythagoras',
    titleAr: 'شبه المنحرف المتساوي الساقين وإسقاط العمودين من القاعدة الصغرى',
    titleEn: 'Isosceles Trapezoid Double Altitude Split',
    gradeBand: 'preparatory',
    category: 'المضلعات والرباعي',
    descAr: 'حساب الارتفاع والساق والقطر في شبه المنحرف المتساوي الساقين بإسقاط عمودين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'isosceles_trapezoid_diagonal_pythagoras',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 180, y: 75, labelDx: -12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 300, y: 75, labelDx: 12, labelDy: -10 },
        { id: 'pC', label: 'جـ', x: 370, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 110, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 180, y: 225, labelDx: 0, labelDy: 15 },
        { id: 'pW', label: 'و', x: 300, y: 225, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٥ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#1d4ed8', style: 'dashed', label: '٤ سم' },
        { id: 'sDW', fromId: 'pD', toId: 'pW', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pW', isRight: true, color: '#1d4ed8' },
        { id: 'aW', aId: 'pD', vertexId: 'pW', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'right_triangle_altitude_median_split',
    titleAr: 'المثلث القائم: الزاوية بين الارتفاع والمتوسط الخارجين من القائمة',
    titleEn: 'Right Triangle Angle Between Altitude and Median',
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'حساب قياس الزاوية المحصورة بين الارتفاع أ د والمتوسط أ م الخارجين من رأس القائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'right_triangle_altitude_median_split',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 180, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 180, y: 225, labelDx: -8, labelDy: 15 },
        { id: 'pM', label: 'م', x: 240, y: 225, labelDx: 8, labelDy: 15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 1 },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', color: '#1d4ed8', ticks: 1 },
      ],
      circles: [],
      angles: [
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٢٥°' },
        { id: 'aMid', aId: 'pD', vertexId: 'pA', cId: 'pM', color: '#1d4ed8', label: 'س°' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'congruent_triangles_sas_butterfly_bridge',
    titleAr: 'تطابق مثلثين بضلعين وزاوية محصورة (تطبيق على القطرين)',
    titleEn: 'SAS Triangle Congruence Proof Pattern',
    gradeBand: 'preparatory',
    category: 'التطابق والتحويلات الهندسية',
    descAr: 'إثبات تطابق المثلثين أ ب م و جـ د م باستخدام ضلعين وزاوية محصورة متقابلة بالرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_sas_butterfly_bridge',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 120, y: 78, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 120, y: 222, labelDx: -14, labelDy: 12 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 360, y: 222, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 360, y: 78, labelDx: 14, labelDy: -10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٧ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', color: '#1d4ed8', label: 'س' },
        { id: 'sAM', fromId: 'pA', toId: 'pM', ticks: 1 },
        { id: 'sMC', fromId: 'pM', toId: 'pC', ticks: 1 },
        { id: 'sBM', fromId: 'pB', toId: 'pM', ticks: 2 },
        { id: 'sMD', fromId: 'pM', toId: 'pD', ticks: 2 },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pA', vertexId: 'pM', cId: 'pB', color: '#1d4ed8' },
        { id: 'a2', aId: 'pD', vertexId: 'pM', cId: 'pC', color: '#1d4ed8' },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pM'], fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'f2', pointIds: ['pC', 'pD', 'pM'], fillColor: 'rgba(29, 78, 216, 0.06)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'congruent_right_triangles_rhs_hypotenuse_leg',
    titleAr: 'تطابق مثلثين قائمي الزاوية بوتر وضلع (RHS)',
    titleEn: 'RHS Right-Hypotenuse-Side Congruence',
    gradeBand: 'preparatory',
    category: 'التطابق والتحويلات الهندسية',
    descAr: 'حالة تطابق مثلثين قائمين يشتركان في الوتر ويتساوى في كل منهما ضلع قائمة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_right_triangles_rhs_hypotenuse_leg',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pC', label: 'جـ', x: 335, y: 150, labelDx: 14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 205, y: 72, labelDx: 0, labelDy: -14 },
        { id: 'pD', label: 'د', x: 275, y: 228, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
      ],
      circles: [],
      angles: [
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'triangle_area_equal_bases_shared_vertex',
    titleAr: 'تكافؤ مساحات المثلثات ذات القواعد المتساوية والرأس المشترك',
    titleEn: 'Equal-Base Triangles Sharing Common Vertex',
    gradeBand: 'preparatory',
    category: 'المساحات والتكافؤ',
    descAr: 'المتوسط يقسم سطح المثلث إلى مثلثين متساويين في المساحة تماماً',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_area_equal_bases_shared_vertex',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 200, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 100, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 380, y: 235, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 1 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 1 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pD'], fillColor: 'rgba(29, 78, 216, 0.09)' }],
      labels: [],
    }),
  },
  {
    key: 'triangles_shared_base_between_parallels',
    titleAr: 'مثلثان مشتركان في قاعدة واحدة ورأساهما على مستقيم يوازيها',
    titleEn: 'Equal Area Triangles Between Parallel Lines',
    gradeBand: 'preparatory',
    category: 'المساحات والتكافؤ',
    descAr: 'المثلثان أ ب جـ و د ب جـ متساويان في المساحة لاشتراكهما في القاعدة ب جـ وحصرهما بين متوازيين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangles_shared_base_between_parallels',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pL', label: '', x: 80, y: 78, hidden: true },
        { id: 'pR', label: '', x: 400, y: 78, hidden: true },
        { id: 'pA', label: 'أ', x: 165, y: 78, labelDx: -8, labelDy: -14 },
        { id: 'pD', label: 'د', x: 315, y: 78, labelDx: 8, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 135, y: 225, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 345, y: 225, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sTop', fromId: 'pL', toId: 'pR', arrowStart: true, arrowEnd: true, parallelArrows: 1 },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 1, label: '١٠ سم' },
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', color: '#1d4ed8' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', color: '#1d4ed8' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'line_of_centers_common_chord_perpendicular',
    titleAr: 'خط المركزين لدائرتين متقاطعتين عمودي على الوتر المشترك وينصفه',
    titleEn: 'Line of Centers Bisects Common Chord at 90°',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'خط المركزين م ن لدائرتين متقاطعتين يكون محور تماثل للوتر المشترك أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'line_of_centers_common_chord_perpendicular',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 180, y: 150, labelDx: -12, labelDy: 14 },
        { id: 'pN', label: 'ن', x: 300, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 245, y: 92, labelDx: 10, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 245, y: 208, labelDx: 10, labelDy: 14 },
        { id: 'pD', label: 'د', x: 245, y: 150, labelDx: -10, labelDy: -10 },
      ],
      segments: [
        { id: 'sMN', fromId: 'pM', toId: 'pN', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', ticks: 1 },
        { id: 'sDB', fromId: 'pD', toId: 'pB', ticks: 1 },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 87 },
        { id: 'c2', centerId: 'pN', radius: 80 },
      ],
      angles: [{ id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pN', isRight: true, color: '#1d4ed8' }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'two_tangents_external_point',
    titleAr: 'المماسان المرسومان من نقطة خارج دائرة متساويان في الطول',
    titleEn: 'Two Equal Tangents from an External Point',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'القطعتان المماستان أ ب و أ جـ متساويتان في الطول والخط أ م ينصف زاوية الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'two_tangents_external_point',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pA', label: 'أ', x: 375, y: 150, labelDx: 14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 218, y: 77, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 218, y: 223, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٢ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', ticks: 1 },
        { id: 'sMB', fromId: 'pM', toId: 'pB', color: '#475569', style: 'dashed', label: '٥ سم' },
        { id: 'sMC', fromId: 'pM', toId: 'pC', color: '#475569', style: 'dashed' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 80 }],
      angles: [
        { id: 'aB', aId: 'pM', vertexId: 'pB', cId: 'pA', isRight: true },
        { id: 'aC', aId: 'pM', vertexId: 'pC', cId: 'pA', isRight: true },
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pC', label: '٥٠°', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'cyclic_quadrilateral_opposite_angles',
    titleAr: 'الشكل الرباعي الدائري (كل زاويتين متقابلتين متكاملتان)',
    titleEn: 'Cyclic Quadrilateral Supplementary Angles',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'في الشكل الرباعي الدائري أ ب جـ د مجموع كل زاويتين متقابلتين ١٨٠°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quadrilateral_opposite_angles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 205, y: 66, labelDx: -10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 325, y: 120, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 280, y: 231, labelDx: 12, labelDy: 14 },
        { id: 'pD', label: 'د', x: 155, y: 185, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sBC', fromId: 'pB', toId: 'pC' },
        { id: 'sCD', fromId: 'pC', toId: 'pD' },
        { id: 'sDA', fromId: 'pD', toId: 'pA' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 91 }],
      angles: [
        { id: 'aA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: 'س°', color: '#1d4ed8' },
        { id: 'aC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: '٧٥°', color: '#b91c1c' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'central_vs_inscribed_angle',
    titleAr: 'الزاوية المحيطية تساوي نصف قياس المركزية المشتركة معها في القوس',
    titleEn: 'Inscribed Angle Is Half the Central Angle',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية المحيطية أ جـ ب يساوي نصف قياس الزاوية المركزية أ م ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'central_vs_inscribed_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 205, y: 67, labelDx: -8, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 162, y: 196, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 318, y: 196, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sCA', fromId: 'pC', toId: 'pA' },
        { id: 'sCB', fromId: 'pC', toId: 'pB' },
        { id: 'sMA', fromId: 'pM', toId: 'pA', color: '#1d4ed8' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90 }],
      angles: [
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٥٥°' },
        { id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '١١٠°', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'power_of_point_secant_tangent_unknown',
    titleAr: 'قوة نقطة بالنسبة لدائرة (المماس والقاطع)',
    titleEn: 'Tangent-Secant Theorem (Power of a Point)',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب الهندسي',
    descAr: '(أ ب)² = أ جـ × أ د للعلاقة بين المماس والقاطع المرسومين من نقطة خارج دائرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'power_of_point_secant_tangent_unknown',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 190, y: 155, labelDx: 0, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 390, y: 175, labelDx: 14, labelDy: 8 },
        { id: 'pB', label: 'ب', x: 225, y: 83, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 268, y: 175, labelDx: -6, labelDy: 16 },
        { id: 'pD', label: 'د', x: 112, y: 175, labelDx: -14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#b91c1c', label: '٦ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#0f172a' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', label: '٤ سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 80 }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'euclid_right_triangle_altitude',
    titleAr: 'نظرية إقليدس في المثلث القائم الزاوية',
    titleEn: 'Euclid’s Altitude-on-Hypotenuse Theorem',
    gradeBand: 'preparatory',
    category: 'نظرية فيثاغورس وإقليدس',
    descAr: '(أ ب)² = ب د × ب جـ و (أ د)² = ب د × د جـ في المثلث القائم أ ب جـ',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclid_right_triangle_altitude',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pB', label: 'ب', x: 105, y: 220, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 375, y: 220, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 202, y: 220, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 202, y: 92, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB' },
        { id: 'sAC', fromId: 'pA', toId: 'pC' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٩ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: '١٦ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', style: 'dashed', label: '١٢ سم' },
      ],
      circles: [],
      angles: [
        { id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true },
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'thales_parallel_intercepts',
    titleAr: 'نظرية تاليس العامة (تناسب القطع المحصورة بين متوازيات)',
    titleEn: 'Thales Theorem (Parallel Lines & Transversals)',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب الهندسي',
    descAr: 'إذا قطع مستقيمان عدة مستقيمات متوازية فإن أطوال القطع الناتجة تكون متناسبة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_parallel_intercepts',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 160, y: 68, labelDx: -14, labelDy: -6 },
        { id: 'pB', label: 'ب', x: 135, y: 148, labelDx: -14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 110, y: 228, labelDx: -14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 315, y: 68, labelDx: 14, labelDy: -6 },
        { id: 'pE', label: 'هـ', x: 338, y: 148, labelDx: 14, labelDy: -6 },
        { id: 'pF', label: 'و', x: 360, y: 228, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'sAD', fromId: 'pA', toId: 'pD', parallelArrows: 1 },
        { id: 'sBE', fromId: 'pB', toId: 'pE', parallelArrows: 1 },
        { id: 'sCF', fromId: 'pC', toId: 'pF', parallelArrows: 1 },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#1d4ed8', label: '٩ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#b91c1c', label: '٤ سم' },
        { id: 'sEF', fromId: 'pE', toId: 'pF', color: '#b91c1c', label: 'س سم' },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'rhombus_perpendicular_diagonals',
    titleAr: 'المعين (القطران متعامدان وينصفان الزوايا)',
    titleEn: 'Rhombus Perpendicular Bisecting Diagonals',
    gradeBand: 'preparatory',
    category: 'المضلعات والأشكال الرباعية',
    descAr: 'أضلاع المعين متساوية في الطول وقطراه متعامدان وينصف كل منهما الآخر',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_perpendicular_diagonals',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 365, y: 150, labelDx: 16, labelDy: 4 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 15 },
        { id: 'pD', label: 'د', x: 115, y: 150, labelDx: -16, labelDy: 4 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -12, labelDy: 14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '١٠ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_hexagon_inscribed',
    titleAr: 'السداسي المنتظم المرسوم داخل دائرة',
    titleEn: 'Regular Hexagon Inscribed in a Circle',
    gradeBand: 'preparatory',
    category: 'المضلعات والأشكال الرباعية',
    descAr: 'طول ضلع السداسي المنتظم يساوي نصف قطر الدائرة المارة برؤوسه (١٢٠° لكل زاوية داخلية)',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon_inscribed',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -10, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 240, y: 58, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 320, y: 104, labelDx: 14, labelDy: -6 },
        { id: 'pC', label: 'جـ', x: 320, y: 196, labelDx: 14, labelDy: 8 },
        { id: 'pD', label: 'د', x: 240, y: 242, labelDx: 0, labelDy: 15 },
        { id: 'pE', label: 'هـ', x: 160, y: 196, labelDx: -14, labelDy: 8 },
        { id: 'pF', label: 'و', x: 160, y: 104, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 'sEF', fromId: 'pE', toId: 'pF', ticks: 1 },
        { id: 'sFA', fromId: 'pF', toId: 'pA', ticks: 1 },
        { id: 'sMA', fromId: 'pM', toId: 'pA', color: '#1d4ed8', style: 'dashed' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 92 }],
      angles: [{ id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '٦٠°', color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'internal_angle_bisector_theorem',
    titleAr: 'منصّف الزاوية الداخلية في المثلث',
    titleEn: 'Internal Angle Bisector Theorem',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب الهندسي',
    descAr: 'منصف زاوية رأس المثلث يقسم الضلع المقابل إلى جزأين النسبة بينهما كالنسبة بين الضلعين الآخرين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'internal_angle_bisector_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 215, y: 65, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 230, labelDx: -14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 225, y: 230, labelDx: 0, labelDy: 16 },
        { id: 'pC', label: 'جـ', x: 365, y: 230, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٦ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٩ سم' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', label: '٤ سم' },
        { id: 'sDC', fromId: 'pD', toId: 'pC', label: 'س سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '×', color: '#1d4ed8' },
        { id: 'a2', aId: 'pD', vertexId: 'pA', cId: 'pC', label: '×', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'parallelogram_bisecting_diagonals',
    titleAr: 'متوازي الأضلاع (الأضلاع المتقابلة والقطران المتناصفان)',
    titleEn: 'Parallelogram Properties & Bisecting Diagonals',
    gradeBand: 'preparatory',
    category: 'المضلعات والأشكال الرباعية',
    descAr: 'كل ضلعين متقابلين متوازيان ومتساويان والقطران ينصف كل منهما الآخر عند النقطة م',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'parallelogram_bisecting_diagonals',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 175, y: 85, labelDx: -12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 365, y: 85, labelDx: 14, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 305, y: 215, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 115, y: 215, labelDx: -14, labelDy: 14 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', parallelArrows: 1, label: '١٢ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', parallelArrows: 2, label: '٧ سم' },
        { id: 'sCD', fromId: 'pC', toId: 'pD', parallelArrows: 1 },
        { id: 'sDA', fromId: 'pD', toId: 'pA', parallelArrows: 2 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'sBD', fromId: 'pB', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pC', label: '٦٥°', color: '#b91c1c' },
        { id: 'aA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١١٥°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'triangle_oblique_altitude',
    titleAr: 'مثلث منفرج/عام مع ارتفاع وقاعدة جيب التمام',
    titleEn: 'Oblique Triangle with Altitude & Cosine Rule',
    gradeBand: 'secondary',
    category: 'المثلثات والإنشاءات',
    descAr: 'مثلث أ ب جـ بارتفاع خارجي أو داخلي أ د لربط حساب المثلثات وقاعدة جيب التمام',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_oblique_altitude',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 145, y: 74, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 195, y: 225, labelDx: -10, labelDy: 15 },
        { id: 'pC', label: 'جـ', x: 375, y: 225, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 145, y: 225, labelDx: -12, labelDy: 15 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '٨ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', label: '١١ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: 'س سم', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#475569', label: 'ع' },
        { id: 'sDB', fromId: 'pD', toId: 'pB', style: 'dashed', color: '#475569' },
      ],
      circles: [],
      angles: [
        { id: 'aD', aId: 'pA', vertexId: 'pD', cId: 'pB', isRight: true, color: '#475569' },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '١٢٠°', color: '#b91c1c' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_tangent_chord_alternate',
    titleAr: 'الزاوية المماسية تساوي الزاوية المحيطية المشتركة في القوس',
    titleEn: 'Alternate Segment Theorem (Tangent-Chord Angle)',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'قياس الزاوية المماسية جـ أ ب يساوي قياس الزاوية المحيطية أ د ب المرسومة على الوتر أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_tangent_chord_alternate',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 138, labelDx: -12, labelDy: -6 },
        { id: 'pA', label: 'أ', x: 240, y: 228, labelDx: 0, labelDy: 16 },
        { id: 'pT1', label: 'س', x: 100, y: 228, labelDx: -12, labelDy: 14 },
        { id: 'pT2', label: 'جـ', x: 380, y: 228, labelDx: 12, labelDy: 14 },
        { id: 'pB', label: 'ب', x: 318, y: 94, labelDx: 14, labelDy: -6 },
        { id: 'pD', label: 'د', x: 164, y: 90, labelDx: -14, labelDy: -8 },
      ],
      segments: [
        { id: 'sTan', fromId: 'pT1', toId: 'pT2', arrowStart: true, arrowEnd: true, color: '#0f172a' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD' },
        { id: 'sDB', fromId: 'pD', toId: 'pB' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90 }],
      angles: [
        { id: 'aTan', aId: 'pB', vertexId: 'pA', cId: 'pT2', label: '٦٢°', color: '#b91c1c' },
        { id: 'aIns', aId: 'pA', vertexId: 'pD', cId: 'pB', label: '٦٢°', color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'circle_thales_diameter',
    titleAr: 'الزاوية المحيطية المرسومة في نصف دائرة قائمة (طاليس)',
    titleEn: 'Thales Semicircle Right Angle Theorem',
    gradeBand: 'preparatory',
    category: 'هندسة الدائرة',
    descAr: 'القطر أ ب يقابل زاوية محيطية أ جـ ب قياسها ٩٠° في المثلث القائم المرسوم داخل الدائرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_thales_diameter',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 152, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 148, y: 152, labelDx: -14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 332, y: 152, labelDx: 14, labelDy: 4 },
        { id: 'pC', label: 'جـ', x: 204, y: 67, labelDx: -8, labelDy: -14 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', label: '١٠ سم' },
        { id: 'sAC', fromId: 'pA', toId: 'pC', label: '٦ سم' },
        { id: 'sCB', fromId: 'pC', toId: 'pB', label: '٨ سم', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 92 }],
      angles: [
        { id: 'aC', aId: 'pA', vertexId: 'pC', cId: 'pB', isRight: true, color: '#b91c1c' },
        { id: 'aB', aId: 'pC', vertexId: 'pB', cId: 'pA', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pC', 'pB'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_sector_arc_area',
    titleAr: 'القطاع الدائري والقطعة الدائرية وطول القوس',
    titleEn: 'Circular Sector, Arc Length & Segment',
    gradeBand: 'secondary',
    category: 'هندسة الدائرة',
    descAr: 'حساب طول القوس أ ب ومساحة القطاع الدائري والقطعة الدائرية المحدودة بالوتر أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_sector_arc_area',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pA', label: 'أ', x: 312, y: 90, labelDx: 14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 312, y: 210, labelDx: 14, labelDy: 12 },
      ],
      segments: [
        { id: 'sMA', fromId: 'pM', toId: 'pA', label: '٧ سم', color: '#1d4ed8' },
        { id: 'sMB', fromId: 'pM', toId: 'pB', label: '٧ سم', color: '#1d4ed8' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', style: 'dashed', color: '#b91c1c' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 94 }],
      angles: [{ id: 'aM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '٨٠°', color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pM', 'pA', 'pB'], fillColor: 'rgba(29, 78, 216, 0.08)' }],
      labels: [],
    }),
  },
  {
    key: 'circle_two_secants_exterior',
    titleAr: 'تقاطع قاطعين خارج دائرة (التشابه وقوة النقطة)',
    titleEn: 'Two Exterior Secants Intersection',
    gradeBand: 'secondary',
    category: 'التشابه والتناسب الهندسي',
    descAr: 'القاعدة: أ ب × أ جـ = أ د × أ هـ والزاوية أ تساوي نصف الفرق بين القوسين المقابلين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circle_two_secants_exterior',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pM', label: 'م', x: 185, y: 150, labelDx: 0, labelDy: -10 },
        { id: 'pA', label: 'أ', x: 390, y: 150, labelDx: 14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 257, y: 108, labelDx: 4, labelDy: -12 },
        { id: 'pC', label: 'جـ', x: 112, y: 63, labelDx: -10, labelDy: -12 },
        { id: 'pD', label: 'د', x: 257, y: 192, labelDx: 4, labelDy: 15 },
        { id: 'pE', label: 'هـ', x: 112, y: 237, labelDx: -10, labelDy: 14 },
      ],
      segments: [
        { id: 'sAC', fromId: 'pA', toId: 'pC', color: '#0f172a' },
        { id: 'sAE', fromId: 'pA', toId: 'pE', color: '#0f172a' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#1d4ed8', label: '٥ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#1d4ed8', label: '٧ سم' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#b91c1c', label: '٤ سم' },
        { id: 'sDE', fromId: 'pD', toId: 'pE', color: '#b91c1c', label: 'س سم' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 83 }],
      angles: [{ id: 'aA', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٣٤°' }],
      fills: [], labels: [],
    }),
  },
  {
    key: 'triangle_centroid_2_to_1',
    titleAr: 'نقطة تلاقي متوسطات المثلث (بنسبة ١ : ٢)',
    titleEn: 'Triangle Centroid Medians (2:1 Ratio)',
    gradeBand: 'preparatory',
    category: 'المثلثات والإنشاءات',
    descAr: 'نقطة تقاطع متوسطات المثلث م تقسم كل متوسط بنسبة ١ : ٢ من جهة القاعدة أو ٢ : ١ من جهة الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_centroid_2_to_1',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 115, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 240, y: 235, labelDx: 0, labelDy: 16 },
        { id: 'pE', label: 'هـ', x: 302, y: 148, labelDx: 14, labelDy: -4 },
        { id: 'pF', label: 'و', x: 178, y: 148, labelDx: -14, labelDy: -4 },
        { id: 'pM', label: 'م', x: 240, y: 177, labelDx: 14, labelDy: 6 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pF', ticks: 1 },
        { id: 'sFB', fromId: 'pF', toId: 'pB', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pE', ticks: 2 },
        { id: 'sEC', fromId: 'pE', toId: 'pC', ticks: 2 },
        { id: 'sBD', fromId: 'pB', toId: 'pD', ticks: 3 },
        { id: 'sDC', fromId: 'pD', toId: 'pC', ticks: 3 },
        { id: 'sAD', fromId: 'pA', toId: 'pD', color: '#1d4ed8', label: '٩ سم' },
        { id: 'sBE', fromId: 'pB', toId: 'pE', color: '#059669', style: 'dashed' },
        { id: 'sCF', fromId: 'pC', toId: 'pF', color: '#b91c1c', style: 'dashed' },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'regular_pentagon_angles',
    titleAr: 'المضلع الخماسي المنتظم والزوايا الداخلية',
    titleEn: 'Regular Pentagon Interior & Central Angles',
    gradeBand: 'preparatory',
    category: 'المضلعات والأشكال الرباعية',
    descAr: 'مجموع قياسات زوايا الخماسي الداخلة ٥٤٠° وقياس كل زاوية منتظمة ١٠٨°',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_pentagon_angles',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 332, y: 127, labelDx: 14, labelDy: -4 },
        { id: 'pC', label: 'جـ', x: 297, y: 235, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 183, y: 235, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 148, y: 127, labelDx: -14, labelDy: -4 },
      ],
      segments: [
        { id: 'sAB', fromId: 'pA', toId: 'pB', ticks: 1, label: '٦ سم' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', ticks: 1 },
        { id: 'sCD', fromId: 'pC', toId: 'pD', ticks: 1 },
        { id: 'sDE', fromId: 'pD', toId: 'pE', ticks: 1 },
        { id: 'sEA', fromId: 'pE', toId: 'pA', ticks: 1 },
        { id: 'sAC', fromId: 'pA', toId: 'pC', style: 'dashed', color: '#1d4ed8' },
        { id: 'sAD', fromId: 'pA', toId: 'pD', style: 'dashed', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'aE', aId: 'pA', vertexId: 'pE', cId: 'pD', label: '١٠٨°', color: '#b91c1c' },
        { id: 'aB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: 'س°', color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD', 'pE'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'coord_triangle_reflection',
    titleAr: 'انعكاس مثلث على الشبكة الإحداثية (س، ص)',
    titleEn: 'Coordinate Plane Triangle Reflection',
    gradeBand: 'preparatory',
    category: 'الهندسة التحليلية',
    descAr: 'تمثيل مثلث وصورته بالانعكاس في محور الصادات أو محور السينات مع إحداثيات واضحة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'coord_triangle_reflection',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'وحدة' : 'u',
      showGrid: true,
      points: [
        { id: 'pX1', label: 'سَ', x: 50, y: 150, labelDx: -12, labelDy: 14 },
        { id: 'pX2', label: 'س', x: 430, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pY1', label: 'ص', x: 240, y: 24, labelDx: 14, labelDy: 4 },
        { id: 'pY2', label: 'صَ', x: 240, y: 276, labelDx: 14, labelDy: -4 },
        { id: 'pA', label: 'أ', x: 290, y: 75, labelDx: 10, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 375, y: 120, labelDx: 12, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 290, y: 135, labelDx: 8, labelDy: 14 },
        { id: 'pA1', label: 'أَ', x: 190, y: 75, labelDx: -10, labelDy: -12 },
        { id: 'pB1', label: 'بَ', x: 105, y: 120, labelDx: -12, labelDy: 12 },
        { id: 'pC1', label: 'جـَ', x: 190, y: 135, labelDx: -8, labelDy: 14 },
      ],
      segments: [
        { id: 'sX', fromId: 'pX1', toId: 'pX2', arrowStart: true, arrowEnd: true, color: '#64748b' },
        { id: 'sY', fromId: 'pY2', toId: 'pY1', arrowStart: true, arrowEnd: true, color: '#64748b' },
        { id: 'sAB', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 'sBC', fromId: 'pB', toId: 'pC', color: '#0f172a' },
        { id: 'sCA', fromId: 'pC', toId: 'pA', color: '#0f172a' },
        { id: 'sA1B1', fromId: 'pA1', toId: 'pB1', color: '#1d4ed8', style: 'dashed' },
        { id: 'sB1C1', fromId: 'pB1', toId: 'pC1', color: '#1d4ed8', style: 'dashed' },
        { id: 'sC1A1', fromId: 'pC1', toId: 'pA1', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [], angles: [],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.06)' },
        { id: 'f2', pointIds: ['pA1', 'pB1', 'pC1'], fillColor: 'rgba(29, 78, 216, 0.08)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'thales_three_parallels',
    titleAr: 'نظرية تاليس — مستقيمات متوازية وقاطعان',
    titleEn: 'Thales Intercept Theorem (3 Parallels)',
    gradeBand: 'secondary',
    category: 'التوازي والتناسب',
    descAr: 'ثلاثة مستقيمات متوازية يقطعها قاطعان لتطبيق نسب تاليس في الهندسة المستوية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'thales_three_parallels',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pL1', label: '', hidden: true, x: 85, y: 70 },
        { id: 'pR1', label: '', hidden: true, x: 395, y: 70 },
        { id: 'pL2', label: '', hidden: true, x: 85, y: 150 },
        { id: 'pR2', label: '', hidden: true, x: 395, y: 150 },
        { id: 'pL3', label: '', hidden: true, x: 85, y: 235 },
        { id: 'pR3', label: '', hidden: true, x: 395, y: 235 },
        { id: 'pA', label: 'أ', x: 185, y: 70, labelDx: -14, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 162, y: 150, labelDx: -15, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 138, y: 235, labelDx: -16, labelDy: 12 },
        { id: 'pD', label: 'د', x: 295, y: 70, labelDx: 14, labelDy: -10 },
        { id: 'pE', label: 'هـ', x: 318, y: 150, labelDx: 15, labelDy: -8 },
        { id: 'pF', label: 'و', x: 342, y: 235, labelDx: 16, labelDy: 12 },
      ],
      segments: [
        { id: 's1', fromId: 'pL1', toId: 'pR1', parallelArrows: 1, arrowStart: true, arrowEnd: true, color: '#0f172a' },
        { id: 's2', fromId: 'pL2', toId: 'pR2', parallelArrows: 1, arrowStart: true, arrowEnd: true, color: '#0f172a' },
        { id: 's3', fromId: 'pL3', toId: 'pR3', parallelArrows: 1, arrowStart: true, arrowEnd: true, color: '#0f172a' },
        { id: 't1', fromId: 'pA', toId: 'pC', color: '#1d4ed8' },
        { id: 't2', fromId: 'pD', toId: 'pF', color: '#1d4ed8' },
        { id: 'ab', fromId: 'pA', toId: 'pB', label: '٤ سم', color: '#1d4ed8', labelDx: -18 },
        { id: 'bc', fromId: 'pB', toId: 'pC', label: '٦ سم', color: '#1d4ed8', labelDx: -18 },
        { id: 'de', fromId: 'pD', toId: 'pE', label: '٥ سم', color: '#047857', labelDx: 18 },
        { id: 'ef', fromId: 'pE', toId: 'pF', label: 'س', color: '#b91c1c', labelDx: 18 },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'inscribed_vs_central_angle',
    titleAr: 'الزاوية المحيطية والمركزية المشتركتان في القوس',
    titleEn: 'Inscribed vs Central Angle Theorem',
    gradeBand: 'preparatory',
    category: 'الدائرة والزوايا',
    descAr: 'دائرة مركزها م مع زاوية محيطية وزاوية مركزية تشتركان في نفس القوس أ ب',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'inscribed_vs_central_angle',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 240, y: 155, labelDx: 14, labelDy: 4 },
        { id: 'pC', label: 'جـ', x: 240, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'pA', label: 'أ', x: 162, y: 208, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 318, y: 208, labelDx: 14, labelDy: 10 },
      ],
      segments: [
        { id: 'ca', fromId: 'pC', toId: 'pA', color: '#0f172a' },
        { id: 'cb', fromId: 'pC', toId: 'pB', color: '#0f172a' },
        { id: 'ma', fromId: 'pM', toId: 'pA', color: '#1d4ed8' },
        { id: 'mb', fromId: 'pM', toId: 'pB', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, color: '#0f172a' }],
      angles: [
        { id: 'angC', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٤٠°', color: '#0f172a', radius: 28 },
        { id: 'angM', aId: 'pA', vertexId: 'pM', cId: 'pB', label: '٨٠°', color: '#1d4ed8', radius: 24 },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'cyclic_quad_supplementary',
    titleAr: 'الشكل الرباعي الدائري وزواياه المتقابلة',
    titleEn: 'Cyclic Quadrilateral Opposite Angles',
    gradeBand: 'preparatory',
    category: 'الدائرة والزوايا',
    descAr: 'شكل رباعي أ ب جـ د تقع رؤوسه على دائرة واحدة مع زاويتين متقابلتين متكاملتين',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'cyclic_quad_supplementary',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 10, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 185, y: 74, labelDx: -12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 325, y: 102, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 304, y: 222, labelDx: 14, labelDy: 12 },
        { id: 'pD', label: 'د', x: 154, y: 188, labelDx: -15, labelDy: 10 },
      ],
      segments: [
        { id: 's1', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 's2', fromId: 'pB', toId: 'pC', color: '#0f172a' },
        { id: 's3', fromId: 'pC', toId: 'pD', color: '#0f172a' },
        { id: 's4', fromId: 'pD', toId: 'pA', color: '#0f172a' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 94, color: '#475569' }],
      angles: [
        { id: 'angA', aId: 'pD', vertexId: 'pA', cId: 'pB', label: '١١٠°', color: '#1d4ed8', radius: 24 },
        { id: 'angC', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°', color: '#b91c1c', radius: 24 },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.05)' }],
      labels: [],
    }),
  },
  {
    key: 'tangent_secant_power_theorem',
    titleAr: 'قوة نقطة — مماس وقاطع من نقطة خارج الدائرة',
    titleEn: 'Tangent-Secant Power of a Point',
    gradeBand: 'secondary',
    category: 'الدائرة والمماسات',
    descAr: 'العلاقة (أ ب)² = أ جـ × أ د لمماس وقاطع يلتقيان في نقطة خارج الدائرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_secant_power_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 300, y: 165, labelDx: 0, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 92, y: 185, labelDx: -14, labelDy: 10 },
        { id: 'pB', label: 'ب', x: 266, y: 84, labelDx: -6, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 215, y: 175, labelDx: -10, labelDy: -12 },
        { id: 'pD', label: 'د', x: 386, y: 161, labelDx: 14, labelDy: 8 },
      ],
      segments: [
        { id: 'tan', fromId: 'pA', toId: 'pB', label: '٦ سم', color: '#1d4ed8', labelDx: -10, labelDy: -10 },
        { id: 'sec1', fromId: 'pA', toId: 'pC', label: '٤ سم', color: '#0f172a', labelDy: 14 },
        { id: 'sec2', fromId: 'pC', toId: 'pD', label: 'س', color: '#b91c1c', labelDy: 14 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 86, color: '#0f172a' }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'intersecting_chords_power_solve',
    titleAr: 'تقاطع وترين داخل الدائرة وتناسب الأجزاء',
    titleEn: 'Intersecting Chords Theorem (Solve x)',
    gradeBand: 'secondary',
    category: 'الدائرة والمماسات',
    descAr: 'وتران أ ب، جـ د متقاطعان داخل الدائرة في نقطة هـ لتطبيق أ هـ × هـ ب = جـ هـ × هـ د',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'intersecting_chords_power_solve',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 12, labelDy: 14 },
        { id: 'pA', label: 'أ', x: 155, y: 105, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 325, y: 195, labelDx: 14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 285, y: 66, labelDx: 12, labelDy: -10 },
        { id: 'pD', label: 'د', x: 185, y: 228, labelDx: -14, labelDy: 12 },
        { id: 'pE', label: 'هـ', x: 238, y: 149, labelDx: -14, labelDy: -10 },
      ],
      segments: [
        { id: 'ae', fromId: 'pA', toId: 'pE', label: '٣', color: '#0f172a', labelDy: -10 },
        { id: 'eb', fromId: 'pE', toId: 'pB', label: '٨', color: '#0f172a', labelDy: -10 },
        { id: 'ce', fromId: 'pC', toId: 'pE', label: '٤', color: '#1d4ed8', labelDx: 12 },
        { id: 'ed', fromId: 'pE', toId: 'pD', label: 'س', color: '#b91c1c', labelDx: 12 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 95, color: '#0f172a' }],
      angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'euclidean_right_altitude',
    titleAr: 'نظرية إقليدس — ارتفاع المثلث القائم والمساقط',
    titleEn: 'Euclidean Right Triangle Altitude Theorem',
    gradeBand: 'preparatory',
    category: 'المثلثات',
    descAr: 'مثلث قائم أ ب جـ فيه أ د عمودي على الوتر ب جـ لحساب طول الضلع والارتفاع من المساقط',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'euclidean_right_altitude',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 185, y: 80, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 105, y: 220, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 375, y: 220, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 185, y: 220, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 'ac', fromId: 'pA', toId: 'pC', color: '#0f172a' },
        { id: 'bd', fromId: 'pB', toId: 'pD', label: '٩ سم', color: '#0f172a', labelDy: 14 },
        { id: 'dc', fromId: 'pD', toId: 'pC', label: '١٦ سم', color: '#0f172a', labelDy: 14 },
        { id: 'ad', fromId: 'pA', toId: 'pD', label: 'ع', color: '#1d4ed8', style: 'dashed', labelDx: 12 },
      ],
      circles: [],
      angles: [
        { id: 'rA', aId: 'pB', vertexId: 'pA', cId: 'pC', isRight: true, color: '#0f172a' },
        { id: 'rD', aId: 'pA', vertexId: 'pD', cId: 'pC', isRight: true, color: '#1d4ed8' },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'pythagorean_squares_visual_proof',
    titleAr: 'المربعات المنشأة على أضلاع المثلث القائم (فيثاغورس)',
    titleEn: 'Pythagorean Visual Squares Proof',
    gradeBand: 'preparatory',
    category: 'المثلثات',
    descAr: 'تمثيل هندسي يوضح المربعات المنشأة على ضلعي القائمة والوتر لمقارنة المساحات',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'pythagorean_squares_visual_proof',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 205, y: 125, labelDx: -10, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 205, y: 195, labelDx: -10, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 295, y: 195, labelDx: 12, labelDy: 12 },
        { id: 's1a', label: '', hidden: true, x: 135, y: 125 },
        { id: 's1b', label: '', hidden: true, x: 135, y: 195 },
        { id: 's2b', label: '', hidden: true, x: 205, y: 285 },
        { id: 's2c', label: '', hidden: true, x: 295, y: 285 },
        { id: 's3a', label: '', hidden: true, x: 275, y: 35 },
        { id: 's3c', label: '', hidden: true, x: 365, y: 105 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 'bc', fromId: 'pB', toId: 'pC', color: '#0f172a' },
        { id: 'ac', fromId: 'pA', toId: 'pC', color: '#0f172a' },
        { id: 'q1a', fromId: 'pA', toId: 's1a', color: '#1d4ed8' },
        { id: 'q1b', fromId: 's1a', toId: 's1b', color: '#1d4ed8' },
        { id: 'q1c', fromId: 's1b', toId: 'pB', color: '#1d4ed8' },
        { id: 'q2a', fromId: 'pB', toId: 's2b', color: '#047857' },
        { id: 'q2b', fromId: 's2b', toId: 's2c', color: '#047857' },
        { id: 'q2c', fromId: 's2c', toId: 'pC', color: '#047857' },
        { id: 'q3a', fromId: 'pA', toId: 's3a', color: '#b45309' },
        { id: 'q3b', fromId: 's3a', toId: 's3c', color: '#b45309' },
        { id: 'q3c', fromId: 's3c', toId: 'pC', color: '#b45309' },
      ],
      circles: [],
      angles: [{ id: 'rB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true, color: '#0f172a' }],
      fills: [
        { id: 'f1', pointIds: ['pA', 's1a', 's1b', 'pB'], fillColor: 'rgba(29, 78, 216, 0.08)' },
        { id: 'f2', pointIds: ['pB', 's2b', 's2c', 'pC'], fillColor: 'rgba(4, 120, 87, 0.08)' },
        { id: 'f3', pointIds: ['pA', 's3a', 's3c', 'pC'], fillColor: 'rgba(180, 83, 9, 0.08)' },
      ],
      labels: [
        { id: 'l1', text: 'م₁', x: 170, y: 160, color: '#1d4ed8', fontSize: 13 },
        { id: 'l2', text: 'م₂', x: 250, y: 240, color: '#047857', fontSize: 13 },
        { id: 'l3', text: 'م₃ = م₁ + م₂', x: 286, y: 112, color: '#b45309', fontSize: 12 },
      ],
    }),
  },
  {
    key: 'triangle_midsegment_theorem',
    titleAr: 'القطعة الواصلة بين منتصفي ضلعين في مثلث',
    titleEn: 'Triangle Midsegment Theorem',
    gradeBand: 'preparatory',
    category: 'المثلثات',
    descAr: 'د هـ تصل منتصفي أ ب، أ جـ فتوازي القاعدة ب جـ وتساوي نصف طولها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'triangle_midsegment_theorem',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 125, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 355, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pD', label: 'د', x: 182.5, y: 145, labelDx: -14, labelDy: -4 },
        { id: 'pE', label: 'هـ', x: 297.5, y: 145, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 'ad', fromId: 'pA', toId: 'pD', ticks: 1, color: '#0f172a' },
        { id: 'db', fromId: 'pD', toId: 'pB', ticks: 1, color: '#0f172a' },
        { id: 'ae', fromId: 'pA', toId: 'pE', ticks: 2, color: '#0f172a' },
        { id: 'ec', fromId: 'pE', toId: 'pC', ticks: 2, color: '#0f172a' },
        { id: 'de', fromId: 'pD', toId: 'pE', label: '٦ سم', parallelArrows: 1, color: '#1d4ed8', labelDy: -10 },
        { id: 'bc', fromId: 'pB', toId: 'pC', label: '؟ سم', parallelArrows: 1, color: '#0f172a', labelDy: 15 },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'congruent_triangles_sas_pair',
    titleAr: 'تطابق مثلثين بضلعين وزاوية محصورة (SAS)',
    titleEn: 'Congruent Triangles (SAS Pair)',
    gradeBand: 'preparatory',
    category: 'التطابق والتشابه',
    descAr: 'مثلثان منفصلان عليهما علامات تساوي ضلعين وتساوي الزاوية المحصورة بينهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'congruent_triangles_sas_pair',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 110, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 65, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 205, y: 215, labelDx: 12, labelDy: 12 },
        { id: 'pD', label: 'س', x: 325, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pE', label: 'ص', x: 280, y: 215, labelDx: -14, labelDy: 12 },
        { id: 'pF', label: 'ع', x: 420, y: 215, labelDx: 12, labelDy: 12 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', ticks: 1, color: '#0f172a' },
        { id: 'bc', fromId: 'pB', toId: 'pC', ticks: 2, color: '#0f172a' },
        { id: 'ca', fromId: 'pC', toId: 'pA', color: '#0f172a' },
        { id: 'de', fromId: 'pD', toId: 'pE', ticks: 1, color: '#1d4ed8' },
        { id: 'ef', fromId: 'pE', toId: 'pF', ticks: 2, color: '#1d4ed8' },
        { id: 'fd', fromId: 'pF', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [],
      angles: [
        { id: 'angB', aId: 'pA', vertexId: 'pB', cId: 'pC', label: '٧٠°', color: '#0f172a', radius: 24 },
        { id: 'angE', aId: 'pD', vertexId: 'pE', cId: 'pF', label: '٧٠°', color: '#1d4ed8', radius: 24 },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(15, 23, 42, 0.04)' },
        { id: 'f2', pointIds: ['pD', 'pE', 'pF'], fillColor: 'rgba(29, 78, 216, 0.05)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'elevation_depression_cliff',
    titleAr: 'مسألة زاوية الارتفاع والانخفاض (حساب المثلثات)',
    titleEn: 'Angle of Elevation & Depression',
    gradeBand: 'secondary',
    category: 'حساب المثلثات',
    descAr: 'مسألة تطبيقية لراصد على سطح الأرض ينظر إلى قمة برج أو منارة بزاوية ارتفاع معطاة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'elevation_depression_cliff',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'م' : 'm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 350, y: 70, labelDx: 12, labelDy: -10 },
        { id: 'pB', label: 'ب', x: 350, y: 230, labelDx: 12, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 115, y: 230, labelDx: -14, labelDy: 14 },
        { id: 'pH', label: '', hidden: true, x: 255, y: 70 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', label: 'ع (مجهول)', color: '#b91c1c', labelDx: 32 },
        { id: 'bc', fromId: 'pC', toId: 'pB', label: '٥٠ م', color: '#0f172a', labelDy: 15 },
        { id: 'ac', fromId: 'pC', toId: 'pA', color: '#1d4ed8', style: 'dashed' },
        { id: 'ah', fromId: 'pA', toId: 'pH', color: '#64748b', style: 'dashed' },
      ],
      circles: [],
      angles: [
        { id: 'rB', aId: 'pA', vertexId: 'pB', cId: 'pC', isRight: true, color: '#0f172a' },
        { id: 'elev', aId: 'pA', vertexId: 'pC', cId: 'pB', label: '٣٤°', color: '#1d4ed8', radius: 34 },
        { id: 'depr', aId: 'pH', vertexId: 'pA', cId: 'pC', label: '٣٤°', color: '#64748b', radius: 32 },
      ],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'external_tangents_equal',
    titleAr: 'القطعتان المماستان المرسومتان من نقطة خارج دائرة',
    titleEn: 'Two Equal External Tangents to a Circle',
    gradeBand: 'preparatory',
    category: 'الدائرة والمماسات',
    descAr: 'أ ب، أ جـ قطعتان مماستان لدائرة م من نقطة أ تحققان أ ب = أ جـ وتصنعان قائمتين مع أنصاف الأقطار',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'external_tangents_equal',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 295, y: 150, labelDx: 12, labelDy: 4 },
        { id: 'pA', label: 'أ', x: 90, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pB', label: 'ب', x: 263, y: 78, labelDx: 0, labelDy: -14 },
        { id: 'pC', label: 'جـ', x: 263, y: 222, labelDx: 0, labelDy: 15 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', ticks: 1, color: '#0f172a' },
        { id: 'ac', fromId: 'pA', toId: 'pC', ticks: 1, color: '#0f172a' },
        { id: 'mb', fromId: 'pM', toId: 'pB', color: '#1d4ed8', style: 'dashed' },
        { id: 'mc', fromId: 'pM', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'ma', fromId: 'pM', toId: 'pA', color: '#64748b', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 79, color: '#0f172a' }],
      angles: [
        { id: 'rB', aId: 'pA', vertexId: 'pB', cId: 'pM', isRight: true, color: '#1d4ed8' },
        { id: 'rC', aId: 'pA', vertexId: 'pC', cId: 'pM', isRight: true, color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'regular_hexagon_circumscribed',
    titleAr: 'سداسي منتظم مرسوم داخل دائرة',
    titleEn: 'Regular Hexagon Inscribed in Circle',
    gradeBand: 'preparatory',
    category: 'المضلعات المنتظمة',
    descAr: 'سداسي منتظم جميع رؤوسه على محيط دائرة مركزها م وطول ضلعه يساوي نصف قطر الدائرة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'regular_hexagon_circumscribed',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 14 },
        { id: 'p1', label: 'أ', x: 240, y: 60, labelDx: 0, labelDy: -14 },
        { id: 'p2', label: 'ب', x: 318, y: 105, labelDx: 14, labelDy: -6 },
        { id: 'p3', label: 'جـ', x: 318, y: 195, labelDx: 14, labelDy: 8 },
        { id: 'p4', label: 'د', x: 240, y: 240, labelDx: 0, labelDy: 15 },
        { id: 'p5', label: 'هـ', x: 162, y: 195, labelDx: -14, labelDy: 8 },
        { id: 'p6', label: 'و', x: 162, y: 105, labelDx: -14, labelDy: -6 },
      ],
      segments: [
        { id: 's1', fromId: 'p1', toId: 'p2', ticks: 1, color: '#0f172a' },
        { id: 's2', fromId: 'p2', toId: 'p3', ticks: 1, color: '#0f172a' },
        { id: 's3', fromId: 'p3', toId: 'p4', ticks: 1, color: '#0f172a' },
        { id: 's4', fromId: 'p4', toId: 'p5', ticks: 1, color: '#0f172a' },
        { id: 's5', fromId: 'p5', toId: 'p6', ticks: 1, color: '#0f172a' },
        { id: 's6', fromId: 'p6', toId: 'p1', ticks: 1, color: '#0f172a' },
        { id: 'r1', fromId: 'pM', toId: 'p1', color: '#1d4ed8', style: 'dashed', label: 'نق' },
        { id: 'r2', fromId: 'pM', toId: 'p2', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 90, color: '#64748b' }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], fillColor: 'rgba(15, 23, 42, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'circular_sector_arc_length',
    titleAr: 'القطاع الدائري وطول القوس والزاوية المركزية',
    titleEn: 'Circular Sector, Arc Length & Central Angle',
    gradeBand: 'secondary',
    category: 'الدائرة والزوايا',
    descAr: 'حساب مساحة القطاع الدائري وطول القوس بمعلومية نصف القطر والزاوية المركزية',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'circular_sector_arc_length',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 185, y: 205, labelDx: -14, labelDy: 12 },
        { id: 'pA', label: 'أ', x: 325, y: 205, labelDx: 14, labelDy: 12 },
        { id: 'pB', label: 'ب', x: 255, y: 84, labelDx: 12, labelDy: -12 },
      ],
      segments: [
        { id: 'ma', fromId: 'pM', toId: 'pA', label: '١٠ سم', color: '#0f172a', labelDy: 15 },
        { id: 'mb', fromId: 'pM', toId: 'pB', label: '١٠ سم', color: '#0f172a', labelDx: -16 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 140, color: '#94a3b8', style: 'dashed' }],
      angles: [{ id: 'ang', aId: 'pB', vertexId: 'pM', cId: 'pA', label: '٦٠°', color: '#1d4ed8', radius: 34 }],
      fills: [],
      labels: [{ id: 'arcLbl', text: 'ل (القوس)', x: 325, y: 125, color: '#1d4ed8', fontSize: 12 }],
    }),
  },
  {
    key: 'rhombus_diagonals_right',
    titleAr: 'المعين وقطراه المتعامدان وتنصيف الزوايا',
    titleEn: 'Rhombus Perpendicular Bisecting Diagonals',
    gradeBand: 'preparatory',
    category: 'الأشكال الرباعية',
    descAr: 'معين أ ب جـ د بقطرين متعامدين ينصف كل منهما الآخر وينصف زوايا الرأس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'rhombus_diagonals_right',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 365, y: 150, labelDx: 14, labelDy: 4 },
        { id: 'pC', label: 'جـ', x: 240, y: 245, labelDx: 0, labelDy: 15 },
        { id: 'pD', label: 'د', x: 115, y: 150, labelDx: -14, labelDy: 4 },
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: -14, labelDy: 14 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', ticks: 1, color: '#0f172a' },
        { id: 'bc', fromId: 'pB', toId: 'pC', ticks: 1, color: '#0f172a' },
        { id: 'cd', fromId: 'pC', toId: 'pD', ticks: 1, color: '#0f172a' },
        { id: 'da', fromId: 'pD', toId: 'pA', ticks: 1, color: '#0f172a' },
        { id: 'ac', fromId: 'pA', toId: 'pC', color: '#1d4ed8', style: 'dashed' },
        { id: 'bd', fromId: 'pB', toId: 'pD', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [],
      angles: [{ id: 'rM', aId: 'pA', vertexId: 'pM', cId: 'pB', isRight: true, color: '#1d4ed8' }],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC', 'pD'], fillColor: 'rgba(29, 78, 216, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'intersecting_chords_butterfly',
    titleAr: 'فراشة الأوتار والزوايا المحيطية في الدائرة',
    titleEn: 'Intersecting Chords Inscribed Angles Butterfly',
    gradeBand: 'preparatory',
    category: 'الدائرة والزوايا',
    descAr: 'وتران متقاطعان في دائرة يكوّنان مثلثين متشابهين وزوايا محيطية متساوية تشترك في القوس نفسه',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'intersecting_chords_butterfly',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: -12 },
        { id: 'pA', label: 'أ', x: 162, y: 108, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 164, y: 196, labelDx: -14, labelDy: 10 },
        { id: 'pC', label: 'جـ', x: 318, y: 108, labelDx: 14, labelDy: -8 },
        { id: 'pD', label: 'د', x: 316, y: 196, labelDx: 14, labelDy: 10 },
        { id: 'pH', label: 'هـ', x: 240, y: 152, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'ad', fromId: 'pA', toId: 'pD', color: '#0f172a' },
        { id: 'bc', fromId: 'pB', toId: 'pC', color: '#0f172a' },
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#1d4ed8' },
        { id: 'cd', fromId: 'pC', toId: 'pD', color: '#1d4ed8' },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 89, color: '#475569' }],
      angles: [
        { id: 'a1', aId: 'pB', vertexId: 'pA', cId: 'pD', label: '٣٨°', color: '#1d4ed8', radius: 26 },
        { id: 'a2', aId: 'pB', vertexId: 'pC', cId: 'pD', label: 'س°', color: '#b91c1c', radius: 26 },
      ],
      fills: [
        { id: 'f1', pointIds: ['pA', 'pB', 'pH'], fillColor: 'rgba(29, 78, 216, 0.06)' },
        { id: 'f2', pointIds: ['pC', 'pD', 'pH'], fillColor: 'rgba(185, 28, 28, 0.05)' },
      ],
      labels: [],
    }),
  },
  {
    key: 'tangent_circles_common_external',
    titleAr: 'دائرتان متماستان خارجياً مع مماس مشترك',
    titleEn: 'Externally Tangent Circles Common Tangent',
    gradeBand: 'secondary',
    category: 'الدائرة والزوايا',
    descAr: 'دائرتان متماستان من الخارج ومماس مشترك خارجي أ ب لحساب طول المماس بفيثاغورس',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'tangent_circles_common_external',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 165, y: 155, labelDx: -14, labelDy: 6 },
        { id: 'pN', label: 'ن', x: 315, y: 175, labelDx: 14, labelDy: 6 },
        { id: 'pA', label: 'أ', x: 176, y: 71, labelDx: -8, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 324, y: 110, labelDx: 10, labelDy: -14 },
      ],
      segments: [
        { id: 'mn', fromId: 'pM', toId: 'pN', color: '#0f172a', label: 'خط المركزين', labelDy: 16 },
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#1d4ed8', arrowStart: true, arrowEnd: true, label: 'مماس مشترك', labelDy: -14 },
        { id: 'ma', fromId: 'pM', toId: 'pA', color: '#64748b', style: 'dashed', label: 'نق₁' },
        { id: 'nb', fromId: 'pN', toId: 'pB', color: '#64748b', style: 'dashed', label: 'نق₂' },
      ],
      circles: [
        { id: 'c1', centerId: 'pM', radius: 85, color: '#0f172a' },
        { id: 'c2', centerId: 'pN', radius: 66, color: '#1d4ed8' },
      ],
      angles: [
        { id: 'rA', aId: 'pM', vertexId: 'pA', cId: 'pB', isRight: true, color: '#1d4ed8' },
        { id: 'rB', aId: 'pN', vertexId: 'pB', cId: 'pA', isRight: true, color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'trapezoid_midsegment_parallel',
    titleAr: 'شبه منحرف والقاعدة المتوسطة الموازية',
    titleEn: 'Trapezoid Midsegment Theorem',
    gradeBand: 'preparatory',
    category: 'الأشكال الرباعية',
    descAr: 'شبه منحرف بقاعدة متوسطة س ص توازي القاعدتين وتساوي نصف مجموع طوليهما',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'trapezoid_midsegment_parallel',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 175, y: 78, labelDx: -12, labelDy: -12 },
        { id: 'pD', label: 'د', x: 305, y: 78, labelDx: 12, labelDy: -12 },
        { id: 'pB', label: 'ب', x: 115, y: 222, labelDx: -14, labelDy: 12 },
        { id: 'pC', label: 'جـ', x: 365, y: 222, labelDx: 14, labelDy: 12 },
        { id: 'pS', label: 'س', x: 145, y: 150, labelDx: -14, labelDy: -4 },
        { id: 'pY', label: 'ص', x: 335, y: 150, labelDx: 14, labelDy: -4 },
      ],
      segments: [
        { id: 'ad', fromId: 'pA', toId: 'pD', color: '#0f172a', parallelArrows: 1, label: '٨ سم', labelDy: -14 },
        { id: 'bc', fromId: 'pB', toId: 'pC', color: '#0f172a', parallelArrows: 1, label: '١٤ سم', labelDy: 16 },
        { id: 'sy', fromId: 'pS', toId: 'pY', color: '#1d4ed8', style: 'dashed', parallelArrows: 1, label: '؟ سم' },
        { id: 'as', fromId: 'pA', toId: 'pS', color: '#0f172a', ticks: 1 },
        { id: 'sb', fromId: 'pS', toId: 'pB', color: '#0f172a', ticks: 1 },
        { id: 'dy', fromId: 'pD', toId: 'pY', color: '#0f172a', ticks: 2 },
        { id: 'yc', fromId: 'pY', toId: 'pC', color: '#0f172a', ticks: 2 },
      ],
      circles: [], angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pD', 'pC', 'pB'], fillColor: 'rgba(15, 23, 42, 0.03)' }],
      labels: [],
    }),
  },
  {
    key: 'chord_midpoint_distance',
    titleAr: 'بعدا الوترين المتساويين عن مركز الدائرة',
    titleEn: 'Equidistant Congruent Chords From Center',
    gradeBand: 'preparatory',
    category: 'الدائرة والزوايا',
    descAr: 'الأوتار المتساوية في الطول في دائرة تكون على أبعاد متساوية من مركزها',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'chord_midpoint_distance',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pM', label: 'م', x: 240, y: 150, labelDx: 0, labelDy: 16 },
        { id: 'pA', label: 'أ', x: 166, y: 100, labelDx: -14, labelDy: -8 },
        { id: 'pB', label: 'ب', x: 314, y: 100, labelDx: 14, labelDy: -8 },
        { id: 'pC', label: 'جـ', x: 166, y: 200, labelDx: -14, labelDy: 10 },
        { id: 'pD', label: 'د', x: 314, y: 200, labelDx: 14, labelDy: 10 },
        { id: 'pS', label: 'س', x: 240, y: 100, labelDx: 0, labelDy: -14 },
        { id: 'pY', label: 'ص', x: 240, y: 200, labelDx: 0, labelDy: 16 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#0f172a', ticks: 1 },
        { id: 'cd', fromId: 'pC', toId: 'pD', color: '#0f172a', ticks: 1 },
        { id: 'ms', fromId: 'pM', toId: 'pS', color: '#1d4ed8', ticks: 2 },
        { id: 'my', fromId: 'pM', toId: 'pY', color: '#1d4ed8', ticks: 2 },
      ],
      circles: [{ id: 'c1', centerId: 'pM', radius: 89, color: '#0f172a' }],
      angles: [
        { id: 'r1', aId: 'pM', vertexId: 'pS', cId: 'pB', isRight: true, color: '#1d4ed8' },
        { id: 'r2', aId: 'pM', vertexId: 'pY', cId: 'pD', isRight: true, color: '#1d4ed8' },
      ],
      fills: [], labels: [],
    }),
  },
  {
    key: 'incenter_angle_bisectors',
    titleAr: 'منصفات الزوايا الداخلية ومركز الدائرة الداخلة',
    titleEn: 'Triangle Angle Bisectors & Incircle',
    gradeBand: 'secondary',
    category: 'المثلثات',
    descAr: 'تلاقي منصفات زوايا المثلث في مركز الدائرة الداخلة التي تمس أضلاعه الثلاثة',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'incenter_angle_bisectors',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: false,
      points: [
        { id: 'pA', label: 'أ', x: 240, y: 55, labelDx: 0, labelDy: -14 },
        { id: 'pB', label: 'ب', x: 120, y: 235, labelDx: -14, labelDy: 14 },
        { id: 'pC', label: 'جـ', x: 360, y: 235, labelDx: 14, labelDy: 14 },
        { id: 'pI', label: 'م', x: 240, y: 175, labelDx: 12, labelDy: 6 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#0f172a' },
        { id: 'bc', fromId: 'pB', toId: 'pC', color: '#0f172a' },
        { id: 'ca', fromId: 'pC', toId: 'pA', color: '#0f172a' },
        { id: 'ia', fromId: 'pA', toId: 'pI', color: '#1d4ed8', style: 'dashed' },
        { id: 'ib', fromId: 'pB', toId: 'pI', color: '#1d4ed8', style: 'dashed' },
        { id: 'ic', fromId: 'pC', toId: 'pI', color: '#1d4ed8', style: 'dashed' },
      ],
      circles: [{ id: 'c1', centerId: 'pI', radius: 60, color: '#047857' }],
      angles: [],
      fills: [{ id: 'f1', pointIds: ['pA', 'pB', 'pC'], fillColor: 'rgba(4, 120, 87, 0.04)' }],
      labels: [],
    }),
  },
  {
    key: 'coordinate_midpoint_distance',
    titleAr: 'المستوى الإحداثي: المسافة ومنتصف قطعة مستقيمة',
    titleEn: 'Coordinate Plane Distance & Midpoint',
    gradeBand: 'preparatory',
    category: 'الهندسة التحليلية',
    descAr: 'إيجاد إحداثيي منتصف القطعة المستقيمة أ ب وطولها في المستوى الإحداثي المتعامد',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'coordinate_midpoint_distance',
      width: 480, height: 300, numeralMode, scaleUnitPerPx: 0.04,
      unitLabel: 'وحدة',
      showGrid: true,
      showAxes: true,
      points: [
        { id: 'pA', label: 'أ (١، ٢)', x: 280, y: 110, labelDx: 20, labelDy: -10 },
        { id: 'pB', label: 'ب (-٣، -١)', x: 140, y: 200, labelDx: -24, labelDy: 16 },
        { id: 'pM', label: 'م (؟، ؟)', x: 210, y: 155, labelDx: -22, labelDy: -10 },
      ],
      segments: [
        { id: 'ab', fromId: 'pA', toId: 'pB', color: '#1d4ed8', showAutoLength: false },
      ],
      circles: [], angles: [], fills: [], labels: [],
    }),
  },
  {
    key: 'blank_canvas',
    titleAr: 'لوحة إنشاء هندسي فارغة (من الصفر)',
    titleEn: 'Blank CAD Canvas (From Scratch)',
    gradeBand: 'general',
    category: 'رسم حر',
    descAr: 'ابدأ من الصفر بإضافة النقاط والقطع المستقيمة والدوائر والزوايا والتسميات',
    build: (numeralMode = 'arabic_indic') => ({
      presetKey: 'blank_canvas',
      width: 480,
      height: 300,
      numeralMode,
      scaleUnitPerPx: 0.04,
      unitLabel: numeralMode === 'arabic_indic' ? 'سم' : 'cm',
      showGrid: true,
      points: [],
      segments: [],
      circles: [],
      angles: [],
      fills: [],
      labels: [],
    }),
  },
];

export const GEOMETRY_PRESETS: GeometryPresetMeta[] = RAW_GEOMETRY_PRESETS.map((preset) => ({
  ...preset,
  build: (numeralMode: GeometryNumeralMode = 'arabic_indic') => {
    const built = preset.build(numeralMode);
    return numeralMode === 'western' ? localizeGeometryScene(built, 'western') : built;
  },
}));

function buildTicksSvgString(p1: GeometryPoint, p2: GeometryPoint, ticks: number, color: string): string {
  if (!ticks) return '';
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const spacing = 5;
  const halfLen = 6;
  const startOffset = -((ticks - 1) * spacing) / 2;
  let out = '';
  for (let i = 0; i < ticks; i++) {
    const off = startOffset + i * spacing;
    const cx = mx + ux * off;
    const cy = my + uy * off;
    out += `<line x1="${cx - nx * halfLen}" y1="${cy - ny * halfLen}" x2="${cx + nx * halfLen}" y2="${cy + ny * halfLen}" stroke="${color}" stroke-width="1.8"/>`;
  }
  return out;
}

function buildParallelArrowsSvgString(p1: GeometryPoint, p2: GeometryPoint, count: number, color: string): string {
  if (!count) return '';
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const spacing = 7;
  const startOffset = -((count - 1) * spacing) / 2;
  let out = '';
  for (let i = 0; i < count; i++) {
    const off = startOffset + i * spacing;
    const tipX = mx + ux * (off + 4);
    const tipY = my + uy * (off + 4);
    const backX = mx + ux * (off - 4);
    const backY = my + uy * (off - 4);
    out += `<polyline points="${backX + nx * 5},${backY + ny * 5} ${tipX},${tipY} ${backX - nx * 5},${backY - ny * 5}" fill="none" stroke="${color}" stroke-width="1.8"/>`;
  }
  return out;
}

function buildArrowHeadSvgString(tip: GeometryPoint, away: GeometryPoint, color: string): string {
  const dx = tip.x - away.x;
  const dy = tip.y - away.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const size = 9;
  const halfW = 4.2;
  const bx = tip.x - ux * size;
  const by = tip.y - uy * size;
  return `<polygon points="${tip.x},${tip.y} ${bx + nx * halfW},${by + ny * halfW} ${bx - nx * halfW},${by - ny * halfW}" fill="${color}"/>`;
}

/**
 * Rasterizes a GeometryScene into a crisp PNG data URL via an offscreen SVG -> Canvas pipeline
 * so geometry figures can also be embedded inside Word (.docx) exports cleanly.
 */
export async function renderGeometrySceneToPngDataUrl(scene: GeometryScene): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const isArScene = scene.numeralMode === 'arabic_indic';
  const textDirAttr = isArScene ? 'direction="rtl" unicode-bidi="isolate"' : 'direction="ltr" unicode-bidi="isolate"';

  const pMap = new Map(scene.points.map((p) => [p.id, p]));
  const centroid = getSceneCentroid(scene);
  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}">`
  );
  parts.push(`<rect width="100%" height="100%" fill="#ffffff"/>`);

  if (scene.showGrid) {
    for (let x = 0; x <= scene.width; x += 20) {
      parts.push(`<line x1="${x}" y1="0" x2="${x}" y2="${scene.height}" stroke="#e2e8f0" stroke-width="0.8"/>`);
    }
    for (let y = 0; y <= scene.height; y += 20) {
      parts.push(`<line x1="0" y1="${y}" x2="${scene.width}" y2="${y}" stroke="#e2e8f0" stroke-width="0.8"/>`);
    }
  }

  if (scene.showAxes) {
    const cx = scene.width / 2;
    const cy = scene.height / 2;
    parts.push(`<line x1="12" y1="${cy}" x2="${scene.width - 12}" y2="${cy}" stroke="#64748b" stroke-width="1.5"/>`);
    parts.push(`<line x1="${cx}" y1="12" x2="${cx}" y2="${scene.height - 12}" stroke="#64748b" stroke-width="1.5"/>`);
  }

  (scene.fills || []).forEach((f) => {
    const pts = f.pointIds.map((id) => pMap.get(id)).filter(Boolean) as GeometryPoint[];
    if (pts.length >= 3) {
      parts.push(
        `<polygon points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="${esc(f.fillColor)}" stroke="none"/>`
      );
    }
  });

  scene.circles.forEach((c) => {
    const center = pMap.get(c.centerId);
    if (!center) return;
    parts.push(
      `<circle cx="${center.x}" cy="${center.y}" r="${c.radius}" fill="${esc(c.fillColor || 'none')}" stroke="${esc(
        c.color || '#0f172a'
      )}" stroke-width="2" ${c.style === 'dashed' ? 'stroke-dasharray="6 4"' : ''}/>`
    );
    if (c.label && !c.hideLabel) {
      const formattedCircleLbl = c.label.includes('°')
        ? formatAngleDisplayText(c.label, scene.numeralMode, true)
        : formatGeometryText(c.label, scene.numeralMode);
      const clx = center.x + (c.labelDx ?? 0);
      const cly = center.y - c.radius - 10 + (c.labelDy ?? 0);
      parts.push(
        `<text ${textDirAttr} x="${clx}" y="${cly}" text-anchor="middle" font-size="12" font-weight="bold" fill="${esc(
          c.color || '#0f172a'
        )}" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">${esc(formattedCircleLbl)}</text>`
      );
    }
  });

  scene.angles.forEach((ang) => {
    const a = pMap.get(ang.aId);
    const v = pMap.get(ang.vertexId);
    const c = pMap.get(ang.cId);
    if (!a || !v || !c) return;
    if (ang.isRight) {
      parts.push(
        `<path d="${buildRightAngleSquarePath(a, v, c)}" fill="none" stroke="${esc(
          ang.color || '#0f172a'
        )}" stroke-width="1.6"/>`
      );
    } else {
      const info = buildAngleArcInfo(a, v, c);
      parts.push(
        `<path d="${info.path}" fill="none" stroke="${esc(ang.color || '#0f172a')}" stroke-width="1.6"/>`
      );
      const lbl = getAngleDisplayLabel(ang, a, v, c, scene, true);
      if (lbl) {
        const ax = info.labelX + (ang.labelDx ?? 0);
        const ay = info.labelY + (ang.labelDy ?? 0);
        parts.push(
          `<text ${textDirAttr} x="${ax}" y="${ay}" text-anchor="middle" dominant-baseline="central" font-size="12.5" font-weight="bold" fill="${esc(
            ang.color || '#0f172a'
          )}" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">${esc(lbl)}</text>`
        );
      }
    }
  });

  scene.segments.forEach((seg) => {
    const p1 = pMap.get(seg.fromId);
    const p2 = pMap.get(seg.toId);
    if (!p1 || !p2) return;
    const color = esc(seg.color || '#0f172a');
    parts.push(
      `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${color}" stroke-width="2.1" stroke-linecap="round" ${
        seg.style === 'dashed' ? 'stroke-dasharray="6 4"' : ''
      }/>`
    );
    if (seg.arrowStart) parts.push(buildArrowHeadSvgString(p1, p2, color));
    if (seg.arrowEnd) parts.push(buildArrowHeadSvgString(p2, p1, color));
    if (seg.ticks) parts.push(buildTicksSvgString(p1, p2, seg.ticks, color));
    if (seg.parallelArrows) parts.push(buildParallelArrowsSvgString(p1, p2, seg.parallelArrows, color));
    const lbl = getSegmentDisplayLabel(seg, p1, p2, scene);
    if (lbl) {
      const pos = getSegmentLabelPosition(seg, p1, p2, centroid);
      parts.push(
        `<text ${textDirAttr} x="${pos.x}" y="${pos.y}" text-anchor="middle" dominant-baseline="central" font-size="12.5" font-weight="bold" fill="${color}" paint-order="stroke" stroke="#ffffff" stroke-width="4.5" stroke-linejoin="round">${esc(lbl)}</text>`
      );
    }
  });

  scene.points.forEach((p) => {
    if (p.hidden) return;
    if (scene.vertexStyle !== 'hidden') {
      const r = scene.vertexStyle === 'subtle' ? 2.2 : 3.2;
      parts.push(`<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="#0f172a" stroke="#ffffff" stroke-width="1"/>`);
    }
    if (p.label && !p.hideLabel) {
      parts.push(
        `<text ${textDirAttr} x="${p.x + (p.labelDx || 0)}" y="${p.y + (p.labelDy ?? -12)}" text-anchor="middle" font-size="14" font-weight="bold" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">${esc(
          formatGeometryText(p.label, scene.numeralMode)
        )}</text>`
      );
    }
  });

  scene.labels.forEach((l) => {
    const formattedFreeLbl = l.text.includes('°')
      ? formatAngleDisplayText(l.text, scene.numeralMode, true)
      : formatGeometryText(l.text, scene.numeralMode);
    const fSize = l.fontSize || 13;
    const fWeight = l.fontWeight === 'normal' ? 'normal' : 'bold';
    const boxStyle = l.boxStyle || 'none';
    const hasBg = l.bgColor && l.bgColor !== 'transparent';
    const metrics = computeGeometryTextBoxMetrics(formattedFreeLbl, fSize, l.padding ?? 8);
    if (boxStyle !== 'none' || hasBg) {
      const rx = l.x - metrics.boxW / 2;
      const ry = l.y - metrics.boxH / 2;
      const strokeAttr = boxStyle !== 'none' ? esc(l.borderColor || '#0f172a') : 'none';
      const dashAttr = boxStyle === 'dashed' ? ' stroke-dasharray="5 3"' : '';
      const fillAttr = hasBg ? esc(l.bgColor!) : 'none';
      parts.push(
        `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${metrics.boxW}" height="${metrics.boxH}" rx="${
          l.borderRadius ?? 6
        }" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${boxStyle !== 'none' ? 1.6 : 0}"${dashAttr}/>`
      );
    }
    const startY = l.y - ((metrics.lines.length - 1) * metrics.lineHeight) / 2 + fSize * 0.35;
    const halo = boxStyle === 'none' && !hasBg ? ' paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"' : '';
    const tspans = metrics.lines
      .map((line, idx) => `<tspan x="${l.x}" y="${(startY + idx * metrics.lineHeight).toFixed(1)}">${esc(line || ' ')}</tspan>`)
      .join('');
    parts.push(
      `<text ${textDirAttr} text-anchor="middle" font-size="${fSize}" font-weight="${fWeight}"${halo} fill="${esc(
        l.color || '#0f172a'
      )}">${tspans}</text>`
    );
  });

  parts.push('</svg>');
  const svgStr = parts.join('');

  try {
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    const result = await new Promise<string | null>((resolve) => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = scene.width * 2;
        canvas.height = scene.height * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
    URL.revokeObjectURL(url);
    return result;
  } catch {
    return null;
  }
}

export interface GeometryAnalysisReport {
  segmentCount: number;
  circleCount: number;
  rightAngleCount: number;
  totalSegmentsLength: number;
  polygonPerimeter?: number;
  polygonArea?: number;
  polygonSides?: number;
  circlesSummary: Array<{ id: string; radius: number; circumference: number; area: number }>;
  summaryAr: string;
  summaryEn: string;
}

/**
 * Live Euclidean Geometry Analyzer: computes exact scaled perimeter, Shoelace polygon area,
 * circle circumference/area (2πr, πr²), and right-angle detections for immediate copy to Model Answer.
 */
export function analyzeGeometryScene(scene: GeometryScene): GeometryAnalysisReport {
  const unit = scene.unitLabel || 'سم';
  const scale = scene.scaleUnitPerPx || 0.04;
  const ptMap = new Map(scene.points.map((p) => [p.id, p]));

  let totalSegmentsLength = 0;
  for (const s of scene.segments) {
    const a = ptMap.get(s.fromId);
    const b = ptMap.get(s.toId);
    if (!a || !b) continue;
    totalSegmentsLength += computeScaledLength(a, b, scene);
  }

  let rightAngleCount = 0;
  for (const ang of scene.angles) {
    if (ang.isRight) {
      rightAngleCount++;
      continue;
    }
    const a = ptMap.get(ang.aId);
    const v = ptMap.get(ang.vertexId);
    const c = ptMap.get(ang.cId);
    if (a && v && c) {
      const deg = computeAngleDegrees(a, v, c);
      if (Math.abs(deg - 90) <= 0.6) rightAngleCount++;
    }
  }

  // Detect closed polygon from fills[0] or point loop connected by segments
  let polygonPointIds: string[] = [];
  if (scene.fills && scene.fills.length > 0 && scene.fills[0].pointIds.length >= 3) {
    polygonPointIds = scene.fills[0].pointIds;
  } else {
    const visPts = scene.points.filter((p) => !p.hidden);
    if (visPts.length >= 3 && visPts.length <= 8) {
      const edgeSet = new Set<string>();
      for (const s of scene.segments) {
        edgeSet.add(`${s.fromId}__${s.toId}`);
        edgeSet.add(`${s.toId}__${s.fromId}`);
      }
      const allConnected = visPts.every((p, i) => {
        const nxt = visPts[(i + 1) % visPts.length];
        return edgeSet.has(`${p.id}__${nxt.id}`);
      });
      if (allConnected) {
        polygonPointIds = visPts.map((p) => p.id);
      }
    }
  }

  let polygonPerimeter: number | undefined;
  let polygonArea: number | undefined;
  let polygonSides: number | undefined;

  if (polygonPointIds.length >= 3) {
    const pts = polygonPointIds
      .map((id) => ptMap.get(id))
      .filter((p): p is GeometryPoint => Boolean(p));
    if (pts.length >= 3) {
      polygonSides = pts.length;
      let perim = 0;
      let area2 = 0;
      for (let i = 0; i < pts.length; i++) {
        const cur = pts[i];
        const nxt = pts[(i + 1) % pts.length];
        perim += computeScaledLength(cur, nxt, scene);
        area2 += cur.x * nxt.y - nxt.x * cur.y;
      }
      polygonPerimeter = Number(perim.toFixed(2));
      polygonArea = Number((Math.abs(area2) * 0.5 * scale * scale).toFixed(2));
    }
  }

  const circlesSummary = scene.circles.map((c) => {
    const r = Number((c.radius * scale).toFixed(2));
    return {
      id: c.id,
      radius: r,
      circumference: Number((2 * Math.PI * r).toFixed(2)),
      area: Number((Math.PI * r * r).toFixed(2)),
    };
  });

  const arParts: string[] = [];
  const enParts: string[] = [];
  if (polygonArea !== undefined && polygonPerimeter !== undefined) {
    arParts.push(`محيط المضلع = ${polygonPerimeter} ${unit}`, `المساحة = ${polygonArea} ${unit}²`);
    enParts.push(`Perimeter = ${polygonPerimeter} ${unit}`, `Area = ${polygonArea} ${unit}²`);
  } else if (scene.segments.length > 0) {
    arParts.push(`مجموع أطوال الأضلاع = ${Number(totalSegmentsLength.toFixed(2))} ${unit}`);
    enParts.push(`Total segment lengths = ${Number(totalSegmentsLength.toFixed(2))} ${unit}`);
  }
  if (circlesSummary.length > 0) {
    const c0 = circlesSummary[0];
    arParts.push(`الدائرة (نق=${c0.radius} ${unit}): المحيط=${c0.circumference} · المساحة=${c0.area}`);
    enParts.push(`Circle (r=${c0.radius} ${unit}): C=${c0.circumference} · A=${c0.area}`);
  }
  if (rightAngleCount > 0) {
    arParts.push(`زوايا قائمة: ${rightAngleCount}`);
    enParts.push(`Right angles: ${rightAngleCount}`);
  }

  return {
    segmentCount: scene.segments.length,
    circleCount: scene.circles.length,
    rightAngleCount,
    totalSegmentsLength: Number(totalSegmentsLength.toFixed(2)),
    polygonPerimeter,
    polygonArea,
    polygonSides,
    circlesSummary,
    summaryAr: arParts.length > 0 ? arParts.join(' · ') : `رسم هندسي (${scene.points.length} نقطة)`,
    summaryEn: enParts.length > 0 ? enParts.join(' · ') : `Geometry figure (${scene.points.length} vertices)`,
  };
}

