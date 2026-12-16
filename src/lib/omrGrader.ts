import jsQR from 'jsqr';
import {
  OMR_CANONICAL_H,
  OMR_CANONICAL_W,
  OMR_FIDUCIALS_MM,
  OMR_PX_PER_MM,
  computeOmrSheetLayout,
  type OmrLayoutRow,
  type OmrSheetLayout,
} from './omrLayout';
import type {
  AppLanguage,
  ExamVersion,
  GradedItemResult,
  OmrItemAuditStatus,
} from '../types/exam';

export interface ObjectiveGradableItem {
  key: string;
  numLabel: string;
  kind: 'mcq_single' | 'mcq_multi' | 'true_false';
  optionLabels: string[];
  correctLabels: string[];
  correctDisplay: string;
  marks: number;
  stemPreview: string;
}

export interface ExtractedGradingStructure {
  layout: OmrSheetLayout;
  objectiveItems: ObjectiveGradableItem[];
  objectiveMaxMarks: number;
  essayItemsCount: number;
  essayMaxMarks: number;
  totalExamMarks: number;
}

/**
 * Extracts ONLY objective auto-gradable items (MCQ & True/False) using the exact same
 * canonical OMR layout used by A4BubbleSheetRenderer so indices and coordinates never drift.
 * Subjective / Essay questions are excluded from automated grading and reserved for human scoring.
 */
export function extractObjectiveGradingStructure(
  version: ExamVersion,
  language: AppLanguage
): ExtractedGradingStructure {
  const layout = computeOmrSheetLayout(version, language);
  const objectiveItems: ObjectiveGradableItem[] = layout.objectiveRows.map((row) => ({
    key: row.key,
    numLabel: row.numLabel,
    kind: row.kind === 'tf' ? 'true_false' : row.isMulti ? 'mcq_multi' : 'mcq_single',
    optionLabels: row.bubbles.map((b) => b.label),
    correctLabels: row.correctLabels,
    correctDisplay: row.correctLabels.join('، ') || '—',
    marks: row.marks,
    stemPreview: row.stemPreview,
  }));

  return {
    layout,
    objectiveItems,
    objectiveMaxMarks: layout.objectiveMaxMarks,
    essayItemsCount: layout.essayRows.length,
    essayMaxMarks: layout.essayMaxMarks,
    totalExamMarks: layout.totalExamMarks,
  };
}

export interface ItemAuditOverride {
  status?: OmrItemAuditStatus;
  flagReason?: string;
  confidence?: number;
}

/**
 * Evaluates student answers on objective items only and combines with optional manual essay score.
 */
export function gradeObjectiveSubmission(
  structure: ExtractedGradingStructure,
  selectedAnswers: Record<string, string>,
  manualEssayScore: number,
  itemAuditMap?: Record<string, ItemAuditOverride>
): {
  objectiveScore: number;
  totalScore: number;
  totalMax: number;
  percentage: number;
  itemResults: GradedItemResult[];
} {
  let objectiveScore = 0;

  const itemResults: GradedItemResult[] = structure.objectiveItems.map((item) => {
    const rawSelected = (selectedAnswers[item.key] || '').trim();
    const selectedTokens = rawSelected
      ? rawSelected.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const audit = itemAuditMap?.[item.key];
    const isFlaggedUnresolved =
      audit?.status === 'flagged_x' ||
      audit?.status === 'flagged_multi' ||
      audit?.status === 'flagged_ambiguous';

    let isCorrect = false;
    if (!isFlaggedUnresolved && selectedTokens.length > 0 && item.correctLabels.length > 0) {
      if (item.kind === 'mcq_multi') {
        const sortedSel = [...selectedTokens].sort().join('|');
        const sortedCor = [...item.correctLabels].sort().join('|');
        isCorrect = sortedSel === sortedCor;
      } else {
        isCorrect = item.correctLabels.includes(selectedTokens[0]);
      }
    }

    const marksEarned = isCorrect ? item.marks : 0;
    objectiveScore += marksEarned;

    const status: OmrItemAuditStatus =
      audit?.status ||
      (selectedTokens.length === 0 ? 'blank' : isCorrect ? 'correct' : 'wrong');

    return {
      key: item.key,
      numLabel: item.numLabel,
      selectedLabel: isFlaggedUnresolved ? '!' : selectedTokens.join('، ') || '—',
      correctLabel: item.correctDisplay,
      isCorrect,
      marksEarned,
      marksMax: item.marks,
      status,
      flagReason: audit?.flagReason,
      confidence: audit?.confidence,
    };
  });

  const clampedEssay = Math.max(0, Math.min(structure.essayMaxMarks, Number(manualEssayScore) || 0));
  const totalScore = objectiveScore + clampedEssay;
  const totalMax = Math.max(1, structure.totalExamMarks);
  const percentage = Math.round((totalScore / totalMax) * 1000) / 10;

  return {
    objectiveScore,
    totalScore,
    totalMax,
    percentage,
    itemResults,
  };
}

// ============================================================================
// High-Precision Computer Vision OMR Pipeline
// ============================================================================

export interface NormalizedCornerPoints {
  tl: { x: number; y: number };
  tr: { x: number; y: number };
  bl: { x: number; y: number };
  br: { x: number; y: number };
}

export interface DecodedOmrQrPayload {
  raw: string;
  type?: string;
  examId?: string;
  version?: string;
  seed?: number;
  page?: number;
}

export interface OmrBubbleMetric {
  label: string;
  cxPx: number;
  cyPx: number;
  rPx: number;
  innerFillRatio: number;
  meanDarkness: number;
  minQuad: number;
  quadSpread: number;
  outerRaySpike: number;
  diagRatio: number;
  classification: 'filled_clean' | 'x_or_cross' | 'blank';
}

export interface OmrRowScanAudit {
  key: string;
  numLabel: string;
  status: 'confident' | 'blank' | 'flagged_x' | 'flagged_multi' | 'flagged_ambiguous';
  detectedAnswer: string;
  confidence: number;
  flagReasonAr?: string;
  flagReasonEn?: string;
  bubbleMetrics: OmrBubbleMetric[];
  rowCropDataUrl: string;
  resolvedManually?: boolean;
}

export interface OmrFullScanReport {
  qrPayload: DecodedOmrQrPayload | null;
  fiducials: NormalizedCornerPoints;
  alignmentConfidence: number;
  detectedSeatNo: string;
  seatUncertainDigits: number;
  detectedAnswers: Record<string, string>;
  rowAudits: Record<string, OmrRowScanAudit>;
  flaggedRows: OmrRowScanAudit[];
  overlayPreviewDataUrl: string;
  rectifiedWidth: number;
  rectifiedHeight: number;
}

/**
 * Decodes QR metadata printed on the OMR Bubble Sheet across full image & top-corner crops.
 */
export function decodeOmrQrFromCanvas(canvas: HTMLCanvasElement): DecodedOmrQrPayload | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const tryDecodeRegion = (sx: number, sy: number, sw: number, sh: number): DecodedOmrQrPayload | null => {
    if (sw < 40 || sh < 40) return null;
    const imgData = ctx.getImageData(sx, sy, sw, sh);
    const code = jsQR(imgData.data, sw, sh, { inversionAttempts: 'attemptBoth' });
    if (!code?.data) return null;
    try {
      const parsed = JSON.parse(code.data) as Partial<DecodedOmrQrPayload>;
      return {
        raw: code.data,
        type: parsed.type,
        examId: parsed.examId,
        version: parsed.version,
        seed: parsed.seed,
        page: parsed.page,
      };
    } catch {
      return { raw: code.data };
    }
  };

  const w = canvas.width;
  const h = canvas.height;
  return (
    tryDecodeRegion(0, 0, w, h) ||
    tryDecodeRegion(0, 0, Math.round(w * 0.45), Math.round(h * 0.35)) ||
    tryDecodeRegion(Math.round(w * 0.55), 0, Math.round(w * 0.45), Math.round(h * 0.35))
  );
}

/**
 * Detects the 4 concentric square corner fiducial targets printed at (10,10), (200,10), (10,287), (200,287) mm.
 */
export function detectCornerFiducials(canvas: HTMLCanvasElement): {
  fiducials: NormalizedCornerPoints;
  confidence: number;
} {
  const maxWorkW = 900;
  const scale = Math.min(1, maxWorkW / Math.max(1, canvas.width));
  const w = Math.max(60, Math.round(canvas.width * scale));
  const h = Math.max(60, Math.round(canvas.height * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d');
  if (!ctx) {
    return {
      fiducials: {
        tl: { x: 10 / 210, y: 10 / 297 },
        tr: { x: 200 / 210, y: 10 / 297 },
        bl: { x: 10 / 210, y: 287 / 297 },
        br: { x: 200 / 210, y: 287 / 297 },
      },
      confidence: 0,
    };
  }

  ctx.drawImage(canvas, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;

  // Build integral image of grayscale luminance (0..255) for O(1) box averages
  const stride = w + 1;
  const integral = new Float64Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const rowOff = (y + 1) * stride;
    const prevOff = y * stride;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
      rowSum += lum;
      integral[rowOff + x + 1] = integral[prevOff + x + 1] + rowSum;
    }
  }

  const boxAvg = (x1: number, y1: number, x2: number, y2: number): number => {
    const cx1 = Math.max(0, Math.min(w - 1, Math.round(x1)));
    const cy1 = Math.max(0, Math.min(h - 1, Math.round(y1)));
    const cx2 = Math.max(cx1 + 1, Math.min(w, Math.round(x2)));
    const cy2 = Math.max(cy1 + 1, Math.min(h, Math.round(y2)));
    const sum =
      integral[cy2 * stride + cx2] -
      integral[cy1 * stride + cx2] -
      integral[cy2 * stride + cx1] +
      integral[cy1 * stride + cx1];
    return sum / ((cx2 - cx1) * (cy2 - cy1));
  };

  // Expected fiducial radius in work px (outer box is 7mm -> half-width 3.5mm on 210mm page = ~1.67% of width)
  const expectedHalf = Math.max(4, Math.round(w * (3.5 / 210)));
  const radiiToTry = [
    Math.max(3, Math.round(expectedHalf * 0.75)),
    expectedHalf,
    Math.round(expectedHalf * 1.3),
  ];

  const searchQuadrant = (
    qx0: number,
    qy0: number,
    qx1: number,
    qy1: number,
    fallback: { x: number; y: number }
  ): { pt: { x: number; y: number }; score: number } => {
    const xStart = Math.max(6, Math.round(qx0 * w));
    const yStart = Math.max(6, Math.round(qy0 * h));
    const xEnd = Math.min(w - 6, Math.round(qx1 * w));
    const yEnd = Math.min(h - 6, Math.round(qy1 * h));

    let bestScore = -1e9;
    let bestX = fallback.x * w;
    let bestY = fallback.y * h;
    let bestR = expectedHalf;

    // Coarse step 2px, then refine 1px around peak
    for (const r of radiiToTry) {
      const innerR = Math.max(1.5, r * 0.42);
      const midR = Math.max(2.5, r * 0.72);
      const outerMargin = r * 1.85;

      for (let y = yStart; y <= yEnd; y += 2) {
        for (let x = xStart; x <= xEnd; x += 2) {
          const coreLum = boxAvg(x - innerR, y - innerR, x + innerR, y + innerR);
          if (coreLum > 145) continue;
          const midBoxLum = boxAvg(x - midR, y - midR, x + midR, y + midR);
          const fullBoxLum = boxAvg(x - r, y - r, x + r, y + r);
          const surroundLum = boxAvg(x - outerMargin, y - outerMargin, x + outerMargin, y + outerMargin);

          // Concentric signature: dark core, bright mid-ring, dark outer square, bright outside paper
          const ringArea = midR * midR - innerR * innerR;
          const ringLum =
            ringArea > 0
              ? (midBoxLum * midR * midR - coreLum * innerR * innerR) / ringArea
              : midBoxLum;
          const outerSquareArea = r * r - midR * midR;
          const outerSquareLum =
            outerSquareArea > 0
              ? (fullBoxLum * r * r - midBoxLum * midR * midR) / outerSquareArea
              : fullBoxLum;
          const paperArea = outerMargin * outerMargin - r * r;
          const paperLum =
            paperArea > 0
              ? (surroundLum * outerMargin * outerMargin - fullBoxLum * r * r) / paperArea
              : surroundLum;

          const score =
            (paperLum - outerSquareLum) * 1.2 +
            (paperLum - coreLum) * 1.1 +
            (ringLum - coreLum) * 0.75 +
            (ringLum - outerSquareLum) * 0.45;

          if (score > bestScore) {
            bestScore = score;
            bestX = x;
            bestY = y;
            bestR = r;
          }
        }
      }
    }

    // 1-px local refinement
    const refInner = Math.max(1.5, bestR * 0.42);
    const refMid = Math.max(2.5, bestR * 0.72);
    const refMargin = bestR * 1.85;
    let fineBestX = bestX;
    let fineBestY = bestY;
    let fineScore = bestScore;

    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const x = bestX + dx;
        const y = bestY + dy;
        const coreLum = boxAvg(x - refInner, y - refInner, x + refInner, y + refInner);
        const midBoxLum = boxAvg(x - refMid, y - refMid, x + refMid, y + refMid);
        const fullBoxLum = boxAvg(x - bestR, y - bestR, x + bestR, y + bestR);
        const surroundLum = boxAvg(x - refMargin, y - refMargin, x + refMargin, y + refMargin);

        const ringArea = refMid * refMid - refInner * refInner;
        const ringLum =
          ringArea > 0
            ? (midBoxLum * refMid * refMid - coreLum * refInner * refInner) / ringArea
            : midBoxLum;
        const outerSquareArea = bestR * bestR - refMid * refMid;
        const outerSquareLum =
          outerSquareArea > 0
            ? (fullBoxLum * bestR * bestR - midBoxLum * refMid * refMid) / outerSquareArea
            : fullBoxLum;
        const paperArea = refMargin * refMargin - bestR * bestR;
        const paperLum =
          paperArea > 0
            ? (surroundLum * refMargin * refMargin - fullBoxLum * bestR * bestR) / paperArea
            : surroundLum;

        const score =
          (paperLum - outerSquareLum) * 1.2 +
          (paperLum - coreLum) * 1.1 +
          (ringLum - coreLum) * 0.75 +
          (ringLum - outerSquareLum) * 0.45;

        if (score > fineScore) {
          fineScore = score;
          fineBestX = x;
          fineBestY = y;
        }
      }
    }

    const accepted = fineScore >= 75;
    return {
      pt: accepted
        ? { x: fineBestX / w, y: fineBestY / h }
        : fallback,
      score: fineScore,
    };
  };

  const tlRes = searchQuadrant(0.0, 0.0, 0.24, 0.22, { x: 10 / 210, y: 10 / 297 });
  const trRes = searchQuadrant(0.76, 0.0, 1.0, 0.22, { x: 200 / 210, y: 10 / 297 });
  const blRes = searchQuadrant(0.0, 0.78, 0.24, 1.0, { x: 10 / 210, y: 287 / 297 });
  const brRes = searchQuadrant(0.76, 0.78, 1.0, 1.0, { x: 200 / 210, y: 287 / 297 });

  const avgScore = (tlRes.score + trRes.score + blRes.score + brRes.score) / 4;
  const hits = [tlRes, trRes, blRes, brRes].filter((r) => r.score >= 75).length;
  const confidence = hits === 4 ? Math.min(1, Math.max(0.65, avgScore / 260)) : hits * 0.18;

  return {
    fiducials: {
      tl: tlRes.pt,
      tr: trRes.pt,
      bl: blRes.pt,
      br: brRes.pt,
    },
    confidence: Math.round(confidence * 100) / 100,
  };
}

/**
 * Solves 3x3 planar homography mapping destination canonical points -> source image points.
 */
function solveHomography(
  dstPts: Array<{ x: number; y: number }>,
  srcPts: Array<{ x: number; y: number }>
): number[] {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const X = dstPts[i].x;
    const Y = dstPts[i].y;
    const x = srcPts[i].x;
    const y = srcPts[i].y;
    A.push([X, Y, 1, 0, 0, 0, -x * X, -x * Y]);
    b.push(x);
    A.push([0, 0, 0, X, Y, 1, -y * X, -y * Y]);
    b.push(y);
  }

  // Gaussian elimination with partial pivoting
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) {
        pivot = row;
      }
    }
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];

    const div = Math.abs(A[col][col]) < 1e-12 ? 1e-12 : A[col][col];
    for (let j = col; j < n; j++) A[col][j] /= div;
    b[col] /= div;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      for (let j = col; j < n; j++) A[row][j] -= factor * A[col][j];
      b[row] -= factor * b[col];
    }
  }

  return [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], 1];
}

/**
 * Perspective-warps uploaded camera/scanner sheet onto a canonical 1260x1782 (6 px/mm) A4 frame.
 */
export function warpPerspectiveToCanonicalA4(
  srcCanvas: HTMLCanvasElement,
  fiducials: NormalizedCornerPoints
): HTMLCanvasElement {
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = OMR_CANONICAL_W;
  dstCanvas.height = OMR_CANONICAL_H;

  const srcCtx = srcCanvas.getContext('2d');
  const dstCtx = dstCanvas.getContext('2d');
  if (!srcCtx || !dstCtx) return dstCanvas;

  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const srcImg = srcCtx.getImageData(0, 0, sw, sh);
  const sData = srcImg.data;

  const dstImg = dstCtx.createImageData(OMR_CANONICAL_W, OMR_CANONICAL_H);
  const dData = dstImg.data;

  const dstPts = [
    { x: OMR_FIDUCIALS_MM.tl.x * OMR_PX_PER_MM, y: OMR_FIDUCIALS_MM.tl.y * OMR_PX_PER_MM },
    { x: OMR_FIDUCIALS_MM.tr.x * OMR_PX_PER_MM, y: OMR_FIDUCIALS_MM.tr.y * OMR_PX_PER_MM },
    { x: OMR_FIDUCIALS_MM.bl.x * OMR_PX_PER_MM, y: OMR_FIDUCIALS_MM.bl.y * OMR_PX_PER_MM },
    { x: OMR_FIDUCIALS_MM.br.x * OMR_PX_PER_MM, y: OMR_FIDUCIALS_MM.br.y * OMR_PX_PER_MM },
  ];
  const srcPts = [
    { x: fiducials.tl.x * sw, y: fiducials.tl.y * sh },
    { x: fiducials.tr.x * sw, y: fiducials.tr.y * sh },
    { x: fiducials.bl.x * sw, y: fiducials.bl.y * sh },
    { x: fiducials.br.x * sw, y: fiducials.br.y * sh },
  ];

  const H = solveHomography(dstPts, srcPts);
  const h0 = H[0], h1 = H[1], h2 = H[2];
  const h3 = H[3], h4 = H[4], h5 = H[5];
  const h6 = H[6], h7 = H[7], h8 = H[8];

  for (let dy = 0; dy < OMR_CANONICAL_H; dy++) {
    const rowOut = dy * OMR_CANONICAL_W * 4;
    for (let dx = 0; dx < OMR_CANONICAL_W; dx++) {
      const denom = h6 * dx + h7 * dy + h8;
      const sx = (h0 * dx + h1 * dy + h2) / denom;
      const sy = (h3 * dx + h4 * dy + h5) / denom;
      const outIdx = rowOut + dx * 4;

      if (sx < 0 || sy < 0 || sx >= sw - 1 || sy >= sh - 1) {
        dData[outIdx] = 255;
        dData[outIdx + 1] = 255;
        dData[outIdx + 2] = 255;
        dData[outIdx + 3] = 255;
        continue;
      }

      const x0 = sx | 0;
      const y0 = sy | 0;
      const fx = sx - x0;
      const fy = sy - y0;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const i00 = (y0 * sw + x0) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + sw * 4;
      const i11 = i01 + 4;

      dData[outIdx] = Math.round(sData[i00] * w00 + sData[i10] * w10 + sData[i01] * w01 + sData[i11] * w11);
      dData[outIdx + 1] = Math.round(sData[i00 + 1] * w00 + sData[i10 + 1] * w10 + sData[i01 + 1] * w01 + sData[i11 + 1] * w11);
      dData[outIdx + 2] = Math.round(sData[i00 + 2] * w00 + sData[i10 + 2] * w10 + sData[i01 + 2] * w01 + sData[i11 + 2] * w11);
      dData[outIdx + 3] = 255;
    }
  }

  dstCtx.putImageData(dstImg, 0, 0);
  return dstCanvas;
}

/**
 * Analyzes a rectified 1260x1782 canonical A4 OMR canvas with:
 * - Adaptive paper-white vs fiducial-black calibration
 * - Quadrant uniformity + diagonal cross-stroke detection (rejects X-marks, slashes, & half-marks)
 * - Multi-bubble & low-separation-margin detection
 * - Automatic 8-digit Student Seat ID bubble decoding
 * - Zoomed row crop generation & visual audit overlay
 */
export function analyzeCanonicalOmrSheet(
  canonicalCanvas: HTMLCanvasElement,
  layout: OmrSheetLayout,
  pageIndex: number,
  qrPayload: DecodedOmrQrPayload | null,
  fiducials: NormalizedCornerPoints,
  alignmentConfidence: number
): OmrFullScanReport {
  const w = canonicalCanvas.width;
  const h = canonicalCanvas.height;
  const ctx = canonicalCanvas.getContext('2d');
  if (!ctx) {
    return {
      qrPayload,
      fiducials,
      alignmentConfidence,
      detectedSeatNo: '',
      seatUncertainDigits: 0,
      detectedAnswers: {},
      rowAudits: {},
      flaggedRows: [],
      overlayPreviewDataUrl: '',
      rectifiedWidth: w,
      rectifiedHeight: h,
    };
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const getLum = (x: number, y: number): number => {
    const px = Math.max(0, Math.min(w - 1, Math.round(x)));
    const py = Math.max(0, Math.min(h - 1, Math.round(y)));
    const idx = (py * w + px) * 4;
    return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  };

  // 1. Calibrate paper white and ink black from fiducials & margins
  const fidSamples: number[] = [];
  const marginSamples: number[] = [];
  const fPts = [OMR_FIDUCIALS_MM.tl, OMR_FIDUCIALS_MM.tr, OMR_FIDUCIALS_MM.bl, OMR_FIDUCIALS_MM.br];
  fPts.forEach((fp) => {
    const fx = fp.x * OMR_PX_PER_MM;
    const fy = fp.y * OMR_PX_PER_MM;
    for (let dy = -6; dy <= 6; dy += 2) {
      for (let dx = -6; dx <= 6; dx += 2) {
        fidSamples.push(getLum(fx + dx, fy + dy));
      }
    }
  });
  for (let x = 140; x < w - 140; x += 40) {
    marginSamples.push(getLum(x, 22));
    marginSamples.push(getLum(x, h - 22));
  }
  fidSamples.sort((a, b) => a - b);
  marginSamples.sort((a, b) => a - b);
  const inkBlack = fidSamples.length > 0 ? fidSamples[Math.floor(fidSamples.length * 0.15)] : 25;
  const paperWhite = marginSamples.length > 0 ? marginSamples[Math.floor(marginSamples.length * 0.85)] : 245;
  const inkRange = Math.max(45, paperWhite - inkBlack);
  const darkThreshLum = paperWhite - 0.30 * inkRange;

  // 2. Decode 8-digit Student Seat ID on Page 1
  let detectedSeatNo = '';
  let seatUncertainDigits = 0;
  if (pageIndex === 0) {
    const digits: string[] = [];
    layout.seatBubbles.forEach((colDigits) => {
      let bestDigit = -1;
      let bestFill = 0;
      let secondFill = 0;
      colDigits.forEach((b) => {
        const cx = b.cxMm * OMR_PX_PER_MM;
        const cy = b.cyMm * OMR_PX_PER_MM;
        const r = b.rMm * OMR_PX_PER_MM * 0.72;
        let darkCount = 0;
        let totalCount = 0;
        for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
          for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
            if (dx * dx + dy * dy <= r * r) {
              if (getLum(cx + dx, cy + dy) < darkThreshLum) darkCount++;
              totalCount++;
            }
          }
        }
        const fill = totalCount > 0 ? darkCount / totalCount : 0;
        if (fill > bestFill) {
          secondFill = bestFill;
          bestFill = fill;
          bestDigit = b.digit;
        } else if (fill > secondFill) {
          secondFill = fill;
        }
      });

      if (bestFill >= 0.5 && bestFill - secondFill >= 0.16 && bestDigit >= 0) {
        digits.push(String(bestDigit));
      } else if (bestFill >= 0.25) {
        digits.push('?');
        seatUncertainDigits++;
      } else {
        digits.push('');
      }
    });
    const joined = digits.join('').trim();
    if (joined.replace(/\?/g, '').length > 0) {
      detectedSeatNo = digits.map((d) => d || '_').join('').replace(/_+$/, '');
    }
  }

  // 3. Measure every objective bubble row on this page
  const pageLayout = layout.pages[pageIndex];
  const targetRows: OmrLayoutRow[] = pageLayout
    ? [...pageLayout.col0Rows, ...pageLayout.col1Rows].filter((r) => r.kind !== 'essay')
    : [];

  const detectedAnswers: Record<string, string> = {};
  const rowAudits: Record<string, OmrRowScanAudit> = {};
  const flaggedRows: OmrRowScanAudit[] = [];

  const cropRowImage = (row: OmrLayoutRow): string => {
    const cropCanvas = document.createElement('canvas');
    const cw = Math.round(row.colWidthMm * OMR_PX_PER_MM);
    const ch = Math.round((row.rowHeightMm + 3.2) * OMR_PX_PER_MM);
    cropCanvas.width = cw;
    cropCanvas.height = ch;
    const cctx = cropCanvas.getContext('2d');
    if (!cctx) return '';
    const sx = Math.max(0, Math.round(row.colXMm * OMR_PX_PER_MM));
    const sy = Math.max(0, Math.round((row.yMm - 1.6) * OMR_PX_PER_MM));
    cctx.drawImage(canonicalCanvas, sx, sy, cw, ch, 0, 0, cw, ch);
    return cropCanvas.toDataURL('image/png');
  };

  targetRows.forEach((row) => {
    // Pass 1: measure raw pixel darkness & geometric stroke features per bubble
    const rawMetrics = row.bubbles.map((b) => {
      const cx = b.cxMm * OMR_PX_PER_MM;
      const cy = b.cyMm * OMR_PX_PER_MM;
      const r = b.rMm * OMR_PX_PER_MM;
      const innerR = r * 0.67;

      let darkPx = 0;
      let totalPx = 0;
      let lumSum = 0;
      const quadDark = [0, 0, 0, 0];
      const quadTotal = [0, 0, 0, 0];
      let diagDark = 0;
      let diagTotal = 0;
      let cardDark = 0;
      let cardTotal = 0;

      const bound = Math.ceil(innerR);
      for (let dy = -bound; dy <= bound; dy++) {
        for (let dx = -bound; dx <= bound; dx++) {
          const dist2 = dx * dx + dy * dy;
          if (dist2 > innerR * innerR) continue;
          const lum = getLum(cx + dx, cy + dy);
          const isDark = lum < darkThreshLum ? 1 : 0;
          darkPx += isDark;
          totalPx++;
          lumSum += lum;

          const qIdx = (dy >= 0 ? 2 : 0) + (dx >= 0 ? 1 : 0);
          quadDark[qIdx] += isDark;
          quadTotal[qIdx]++;

          // Diagonal cross zone vs cardinal outer zone
          const adx = Math.abs(dx);
          const ady = Math.abs(dy);
          if (Math.abs(adx - ady) <= innerR * 0.28) {
            diagDark += isDark;
            diagTotal++;
          } else if (dist2 >= innerR * innerR * 0.25) {
            cardDark += isDark;
            cardTotal++;
          }
        }
      }

      // Outer cross-out / X-tail ray spike in [1.18r .. 1.65r] along 4 diagonal arms
      let outerDiagDark = 0;
      let outerDiagTotal = 0;
      const r1 = r * 1.18;
      const r2 = r * 1.65;
      const ob = Math.ceil(r2);
      for (let dy = -ob; dy <= ob; dy++) {
        for (let dx = -ob; dx <= ob; dx++) {
          const d = Math.hypot(dx, dy);
          if (d < r1 || d > r2) continue;
          const adx = Math.abs(dx);
          const ady = Math.abs(dy);
          if (Math.abs(adx - ady) <= 2.6) {
            if (getLum(cx + dx, cy + dy) < darkThreshLum) outerDiagDark++;
            outerDiagTotal++;
          }
        }
      }

      const innerFillRatio = totalPx > 0 ? darkPx / totalPx : 0;
      const meanLum = totalPx > 0 ? lumSum / totalPx : paperWhite;
      const meanDarkness = Math.max(0, Math.min(1, (paperWhite - meanLum) / inkRange));
      const qFills = quadDark.map((d, qi) => (quadTotal[qi] > 0 ? d / quadTotal[qi] : 0));
      const minQuad = Math.min(...qFills);
      const maxQuad = Math.max(...qFills);
      const quadSpread = maxQuad - minQuad;
      const diagFill = diagTotal > 0 ? diagDark / diagTotal : 0;
      const cardFill = cardTotal > 0 ? cardDark / cardTotal : 0;
      const diagRatio = cardFill > 0.04 ? diagFill / cardFill : diagFill > 0.18 ? 1.8 : 1;
      const outerRaySpike = outerDiagTotal > 0 ? outerDiagDark / outerDiagTotal : 0;

      return {
        label: b.label,
        cxPx: cx,
        cyPx: cy,
        rPx: r,
        innerFillRatio,
        meanDarkness,
        minQuad,
        quadSpread,
        outerRaySpike,
        diagRatio,
      };
    });

    const minRowDark = Math.min(...rawMetrics.map((m) => m.meanDarkness));

    // Pass 2: Classify every bubble in this row conservatively (never guess on X or partial marks!)
    const bubbleMetrics: OmrBubbleMetric[] = rawMetrics.map((m) => {
      const hasOuterCross = m.outerRaySpike >= 0.28 && m.innerFillRatio >= 0.17;
      const isSolidFill =
        m.innerFillRatio >= 0.54 &&
        m.minQuad >= 0.34 &&
        !hasOuterCross &&
        (m.meanDarkness - minRowDark >= 0.20 || m.minQuad >= 0.52);

      const isCrossOrPartial =
        !isSolidFill &&
        (hasOuterCross ||
          (m.innerFillRatio >= 0.21 && (m.quadSpread >= 0.22 || m.diagRatio >= 1.28)) ||
          m.innerFillRatio >= 0.24);

      const classification: OmrBubbleMetric['classification'] = isSolidFill
        ? 'filled_clean'
        : isCrossOrPartial
        ? 'x_or_cross'
        : 'blank';

      return {
        ...m,
        classification,
      };
    });

    const solidBubbles = bubbleMetrics.filter((b) => b.classification === 'filled_clean');
    const xBubbles = bubbleMetrics.filter((b) => b.classification === 'x_or_cross');

    // Sort by fill ratio descending for margin separation check
    const sortedByFill = [...bubbleMetrics].sort((a, b) => b.meanDarkness - a.meanDarkness);
    const topDark = sortedByFill[0]?.meanDarkness || 0;
    const secondDark = sortedByFill[1]?.meanDarkness || 0;
    const separation = topDark - secondDark;

    let status: OmrRowScanAudit['status'] = 'blank';
    let detectedAnswer = '';
    let confidence = 0.99;
    let flagReasonAr: string | undefined;
    let flagReasonEn: string | undefined;

    if (xBubbles.length > 0) {
      status = 'flagged_x';
      confidence = 0.2;
      flagReasonAr =
        solidBubbles.length > 0
          ? 'تحتوي الورقة على علامة (X) أو شطب بجانب تظليل — تُترك للمعلم يدوياً'
          : 'تم رصد علامة (X) أو شطب أو تظليل غير مكتمل داخل الدائرة — تُترك للمعلم يدوياً';
      flagReasonEn =
        'Detected X-mark, cross-out, or incomplete mark — held strictly for teacher manual verification';
    } else if (!row.isMulti && solidBubbles.length > 1) {
      status = 'flagged_multi';
      confidence = 0.15;
      flagReasonAr = `ظلّل الطالب أكثر من دائرة (${solidBubbles.map((b) => b.label).join('، ')}) — يتطلب قرار المعلم`;
      flagReasonEn = `Multiple bubbles shaded (${solidBubbles.map((b) => b.label).join(', ')}) — teacher review required`;
    } else if (!row.isMulti && solidBubbles.length === 1 && separation < 0.13) {
      status = 'flagged_ambiguous';
      confidence = 0.35;
      flagReasonAr = 'تباين ضعيف أو أثر مسح غير نظيف بين اختيارين — يُرجى مراجعة المعلم';
      flagReasonEn = 'Low separation or incomplete erasure detected — teacher review required';
    } else if (solidBubbles.length >= 1) {
      status = 'confident';
      detectedAnswer = row.isMulti
        ? solidBubbles.map((b) => b.label).join(',')
        : solidBubbles[0].label;
      detectedAnswers[row.key] = detectedAnswer;
      confidence = Math.min(0.99, Math.max(0.78, 0.72 + separation));
    } else {
      status = 'blank';
      confidence = 0.95;
    }

    const audit: OmrRowScanAudit = {
      key: row.key,
      numLabel: row.numLabel,
      status,
      detectedAnswer,
      confidence: Math.round(confidence * 100) / 100,
      flagReasonAr,
      flagReasonEn,
      bubbleMetrics,
      rowCropDataUrl: cropRowImage(row),
    };

    rowAudits[row.key] = audit;
    if (status === 'flagged_x' || status === 'flagged_multi' || status === 'flagged_ambiguous') {
      flaggedRows.push(audit);
    }
  });

  // 4. Draw color-coded audit overlay preview onto a copy of canonicalCanvas
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = w;
  overlayCanvas.height = h;
  const octx = overlayCanvas.getContext('2d');
  if (octx) {
    octx.drawImage(canonicalCanvas, 0, 0);

    // Draw corner alignment markers confirmation
    octx.strokeStyle = '#0ea5e9';
    octx.lineWidth = 4;
    fPts.forEach((fp) => {
      octx.strokeRect(fp.x * OMR_PX_PER_MM - 28, fp.y * OMR_PX_PER_MM - 28, 56, 56);
    });

    // Draw question row audit boxes and bubble rings
    targetRows.forEach((row) => {
      const audit = rowAudits[row.key];
      if (!audit) return;

      if (audit.status === 'flagged_x' || audit.status === 'flagged_multi' || audit.status === 'flagged_ambiguous') {
        octx.strokeStyle = '#d97706';
        octx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        octx.lineWidth = 3;
        const rx = row.colXMm * OMR_PX_PER_MM;
        const ry = row.yMm * OMR_PX_PER_MM;
        const rw = row.colWidthMm * OMR_PX_PER_MM;
        const rh = row.rowHeightMm * OMR_PX_PER_MM;
        octx.fillRect(rx, ry, rw, rh);
        octx.strokeRect(rx, ry, rw, rh);
      }

      audit.bubbleMetrics.forEach((bm) => {
        if (bm.classification === 'filled_clean') {
          const isKeyMatch = row.correctLabels.includes(bm.label);
          octx.strokeStyle = isKeyMatch ? '#059669' : '#dc2626';
          octx.lineWidth = 3.5;
          octx.beginPath();
          octx.arc(bm.cxPx, bm.cyPx, bm.rPx + 4, 0, Math.PI * 2);
          octx.stroke();
        } else if (bm.classification === 'x_or_cross') {
          octx.strokeStyle = '#b45309';
          octx.lineWidth = 3;
          octx.beginPath();
          octx.moveTo(bm.cxPx - bm.rPx, bm.cyPx - bm.rPx);
          octx.lineTo(bm.cxPx + bm.rPx, bm.cyPx + bm.rPx);
          octx.moveTo(bm.cxPx + bm.rPx, bm.cyPx - bm.rPx);
          octx.lineTo(bm.cxPx - bm.rPx, bm.cyPx + bm.rPx);
          octx.stroke();
        }
      });
    });

    // Gray marker over Essay rows on overlay so teacher sees why they are skipped
    const essayRows = pageLayout ? [...pageLayout.col0Rows, ...pageLayout.col1Rows].filter((r) => r.kind === 'essay') : [];
    essayRows.forEach((er) => {
      octx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      octx.lineWidth = 1.5;
      octx.strokeRect(
        er.colXMm * OMR_PX_PER_MM,
        er.yMm * OMR_PX_PER_MM,
        er.colWidthMm * OMR_PX_PER_MM,
        er.rowHeightMm * OMR_PX_PER_MM
      );
    });
  }

  return {
    qrPayload,
    fiducials,
    alignmentConfidence,
    detectedSeatNo,
    seatUncertainDigits,
    detectedAnswers,
    rowAudits,
    flaggedRows,
    overlayPreviewDataUrl: overlayCanvas.toDataURL('image/jpeg', 0.86),
    rectifiedWidth: w,
    rectifiedHeight: h,
  };
}
