import { getOptionLabel } from './examEngine';
import type { AppLanguage, ExamVersion } from '../types/exam';

export const A4_W_MM = 210;
export const A4_H_MM = 297;
export const OMR_PX_PER_MM = 6;
export const OMR_CANONICAL_W = A4_W_MM * OMR_PX_PER_MM; // 1260
export const OMR_CANONICAL_H = A4_H_MM * OMR_PX_PER_MM; // 1782

export interface OmrPointMm {
  x: number;
  y: number;
}

export const OMR_FIDUCIALS_MM: {
  tl: OmrPointMm;
  tr: OmrPointMm;
  bl: OmrPointMm;
  br: OmrPointMm;
} = {
  tl: { x: 10, y: 10 },
  tr: { x: 200, y: 10 },
  bl: { x: 10, y: 287 },
  br: { x: 200, y: 287 },
};

export interface OmrBubbleCoord {
  optIdx: number;
  label: string;
  cxMm: number;
  cyMm: number;
  rMm: number;
}

export interface OmrLayoutRow {
  itemIndex: number;
  key: string;
  numLabel: string;
  kind: 'mcq' | 'tf' | 'essay';
  isMulti: boolean;
  marks: number;
  correctLabels: string[];
  stemPreview: string;
  pageIndex: number;
  colIndex: 0 | 1;
  colXMm: number;
  colWidthMm: number;
  yMm: number;
  rowHeightMm: number;
  bubbles: OmrBubbleCoord[];
}

export interface OmrSeatBubbleCoord {
  colIdx: number; // 0..7 left-to-right
  digit: number; // 0..9
  cxMm: number;
  cyMm: number;
  rMm: number;
}

export interface OmrPageLayout {
  pageIndex: number;
  pageNumber: number;
  totalPages: number;
  isFirstPage: boolean;
  gridTopMm: number;
  rowHeightMm: number;
  rowsPerCol: number;
  col0Rows: OmrLayoutRow[];
  col1Rows: OmrLayoutRow[];
}

export interface OmrSheetLayout {
  isRtl: boolean;
  seatGridBoxMm: { x: number; y: number; w: number; h: number };
  seatBubbles: OmrSeatBubbleCoord[][]; // [colIdx][digit]
  rows: OmrLayoutRow[];
  objectiveRows: OmrLayoutRow[];
  essayRows: OmrLayoutRow[];
  pages: OmrPageLayout[];
  objectiveMaxMarks: number;
  essayMaxMarks: number;
  totalExamMarks: number;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Computes the single canonical millimeter-exact OMR Bubble Sheet layout
 * shared by both A4BubbleSheetRenderer (print/PDF) and the Optical Scanner (omrGrader).
 */
export function computeOmrSheetLayout(
  version: ExamVersion,
  language: AppLanguage
): OmrSheetLayout {
  const isRtl = language === 'ar';

  interface RawRow {
    key: string;
    numLabel: string;
    kind: 'mcq' | 'tf' | 'essay';
    isMulti: boolean;
    optionLabels: string[];
    correctLabels: string[];
    marks: number;
    stemPreview: string;
  }

  const rawRows: RawRow[] = [];
  let objectiveMaxMarks = 0;
  let essayMaxMarks = 0;

  version.questions.forEach((q, idx) => {
    const qNum = idx + 1;
    if ((q.type === 'reading_passage' || q.type === 'case_study') && q.subQuestions && q.subQuestions.length > 0) {
      q.subQuestions.forEach((sq, sIdx) => {
        const subLetter = isRtl
          ? ['أ', 'ب', 'ج', 'د', 'هـ', 'و'][sIdx] || String(sIdx + 1)
          : String.fromCharCode(97 + sIdx);
        const numLabel = `${qNum}-${subLetter}`;
        const marks = Number(sq.marks) || 0;

        if (sq.type === 'mcq_single' || sq.type === 'mcq_multi' || sq.type === 'mcq_justify' || sq.type === 'assertion_reason') {
          const opts = sq.options || [];
          const count = Math.min(6, Math.max(2, opts.length || 4));
          const optionLabels = Array.from({ length: count }, (_, oIdx) => getOptionLabel(oIdx, language));
          const correctLabels = opts
            .slice(0, count)
            .map((o, oIdx) => (o.isCorrect ? getOptionLabel(oIdx, language) : null))
            .filter(Boolean) as string[];
          rawRows.push({
            key: `${q.id}_${sq.id}`,
            numLabel,
            kind: 'mcq',
            isMulti: sq.type === 'mcq_multi',
            optionLabels,
            correctLabels,
            marks,
            stemPreview: stripTags(sq.stemHtml).slice(0, 90),
          });
          objectiveMaxMarks += marks;
        } else if (sq.type === 'true_false' || sq.type === 'true_false_justify') {
          const tLabel = isRtl ? 'صح' : 'T';
          const fLabel = isRtl ? 'خطأ' : 'F';
          rawRows.push({
            key: `${q.id}_${sq.id}`,
            numLabel,
            kind: 'tf',
            isMulti: false,
            optionLabels: [tLabel, fLabel],
            correctLabels: [sq.correctBoolean ? tLabel : fLabel],
            marks,
            stemPreview: stripTags(sq.stemHtml).slice(0, 90),
          });
          objectiveMaxMarks += marks;
        } else {
          rawRows.push({
            key: `${q.id}_${sq.id}`,
            numLabel,
            kind: 'essay',
            isMulti: false,
            optionLabels: [],
            correctLabels: [],
            marks,
            stemPreview: stripTags(sq.stemHtml).slice(0, 90),
          });
          essayMaxMarks += marks;
        }
      });
    } else {
      const marks = Number(q.marks) || 0;
      if (q.type === 'mcq_single' || q.type === 'mcq_multi' || q.type === 'mcq_justify' || q.type === 'assertion_reason') {
        const opts = q.options || [];
        const count = Math.min(6, Math.max(2, opts.length || 4));
        const optionLabels = Array.from({ length: count }, (_, oIdx) => getOptionLabel(oIdx, language));
        const correctLabels = opts
          .slice(0, count)
          .map((o, oIdx) => (o.isCorrect ? getOptionLabel(oIdx, language) : null))
          .filter(Boolean) as string[];
        rawRows.push({
          key: q.id,
          numLabel: `${qNum}`,
          kind: 'mcq',
          isMulti: q.type === 'mcq_multi',
          optionLabels,
          correctLabels,
          marks,
          stemPreview: stripTags(q.stemHtml).slice(0, 90),
        });
        objectiveMaxMarks += marks;
      } else if (q.type === 'true_false' || q.type === 'true_false_justify') {
        const tLabel = isRtl ? 'صح' : 'T';
        const fLabel = isRtl ? 'خطأ' : 'F';
        rawRows.push({
          key: q.id,
          numLabel: `${qNum}`,
          kind: 'tf',
          isMulti: false,
          optionLabels: [tLabel, fLabel],
          correctLabels: [q.correctBoolean ? tLabel : fLabel],
          marks,
          stemPreview: stripTags(q.stemHtml).slice(0, 90),
        });
        objectiveMaxMarks += marks;
      } else {
        rawRows.push({
          key: q.id,
          numLabel: `${qNum}`,
          kind: 'essay',
          isMulti: false,
          optionLabels: [],
          correctLabels: [],
          marks,
          stemPreview: stripTags(q.stemHtml).slice(0, 90),
        });
        essayMaxMarks += marks;
      }
    }
  });

  // Fixed millimeter coordinates for 8-digit Student Seat / ID grid on Page 1
  const seatGridBoxMm = isRtl
    ? { x: 18, y: 47, w: 68, h: 55 }
    : { x: 124, y: 47, w: 68, h: 55 };

  const seatBubbles: OmrSeatBubbleCoord[][] = [];
  const colSpacingMm = 7.4;
  const seatStartX = seatGridBoxMm.x + (seatGridBoxMm.w - 7 * colSpacingMm) / 2;
  const seatStartY = seatGridBoxMm.y + 14.5;
  const digitRowSpacingMm = 3.95;

  for (let colIdx = 0; colIdx < 8; colIdx++) {
    const colDigits: OmrSeatBubbleCoord[] = [];
    const cxMm = seatStartX + colIdx * colSpacingMm;
    for (let digit = 0; digit <= 9; digit++) {
      colDigits.push({
        colIdx,
        digit,
        cxMm,
        cyMm: seatStartY + digit * digitRowSpacingMm,
        rMm: 1.55,
      });
    }
    seatBubbles.push(colDigits);
  }

  // Paginate rows cleanly onto A4 pages (Page 1 holds up to 38 rows; Page 2+ holds up to 54 rows)
  const PAGE1_ROWS_PER_COL = 19;
  const PAGE1_CAPACITY = PAGE1_ROWS_PER_COL * 2;
  const CONT_ROWS_PER_COL = 27;
  const CONT_CAPACITY = CONT_ROWS_PER_COL * 2;

  const pageSlices: Array<{ rows: RawRow[]; startIndex: number; isFirstPage: boolean }> = [];
  if (rawRows.length === 0) {
    pageSlices.push({ rows: [], startIndex: 0, isFirstPage: true });
  } else {
    let cursor = 0;
    const firstSlice = rawRows.slice(0, PAGE1_CAPACITY);
    pageSlices.push({ rows: firstSlice, startIndex: 0, isFirstPage: true });
    cursor = firstSlice.length;
    while (cursor < rawRows.length) {
      const nextSlice = rawRows.slice(cursor, cursor + CONT_CAPACITY);
      pageSlices.push({ rows: nextSlice, startIndex: cursor, isFirstPage: false });
      cursor += nextSlice.length;
    }
  }

  const totalPages = pageSlices.length;
  const rows: OmrLayoutRow[] = [];
  const pages: OmrPageLayout[] = [];
  const rowHeightMm = 8.4;
  const colWidthMm = 85;
  const bubbleRadiusMm = 2.3;

  pageSlices.forEach((slice, pageIndex) => {
    const gridTopMm = slice.isFirstPage ? 109 : 41;
    const maxRowsPerCol = slice.isFirstPage ? PAGE1_ROWS_PER_COL : CONT_ROWS_PER_COL;
    const splitAt = Math.min(maxRowsPerCol, Math.ceil(slice.rows.length / 2));

    const col0Rows: OmrLayoutRow[] = [];
    const col1Rows: OmrLayoutRow[] = [];

    slice.rows.forEach((raw, localIdx) => {
      const colIndex: 0 | 1 = localIdx < splitAt ? 0 : 1;
      const rowInCol = colIndex === 0 ? localIdx : localIdx - splitAt;
      const yMm = gridTopMm + 6.5 + rowInCol * rowHeightMm;

      // In RTL, column 0 is on the RIGHT (x=109..194) and column 1 is on the LEFT (x=16..101).
      // In LTR, column 0 is on the LEFT (x=16..101) and column 1 is on the RIGHT (x=109..194).
      const colXMm = isRtl
        ? colIndex === 0
          ? 109
          : 16
        : colIndex === 0
        ? 16
        : 109;

      const bubbles: OmrBubbleCoord[] =
        raw.kind === 'essay'
          ? []
          : raw.optionLabels.map((label, optIdx) => {
              const stepMm = raw.kind === 'tf' ? 13.5 : 8.4;
              const cxMm = isRtl
                ? colXMm + colWidthMm - 18.5 - optIdx * stepMm
                : colXMm + 18.5 + optIdx * stepMm;
              return {
                optIdx,
                label,
                cxMm,
                cyMm: yMm + rowHeightMm / 2,
                rMm: bubbleRadiusMm,
              };
            });

      const layoutRow: OmrLayoutRow = {
        itemIndex: slice.startIndex + localIdx,
        key: raw.key,
        numLabel: raw.numLabel,
        kind: raw.kind,
        isMulti: raw.isMulti,
        marks: raw.marks,
        correctLabels: raw.correctLabels,
        stemPreview: raw.stemPreview,
        pageIndex,
        colIndex,
        colXMm,
        colWidthMm,
        yMm,
        rowHeightMm,
        bubbles,
      };

      rows.push(layoutRow);
      if (colIndex === 0) col0Rows.push(layoutRow);
      else col1Rows.push(layoutRow);
    });

    pages.push({
      pageIndex,
      pageNumber: pageIndex + 1,
      totalPages,
      isFirstPage: slice.isFirstPage,
      gridTopMm,
      rowHeightMm,
      rowsPerCol: maxRowsPerCol,
      col0Rows,
      col1Rows,
    });
  });

  return {
    isRtl,
    seatGridBoxMm,
    seatBubbles,
    rows,
    objectiveRows: rows.filter((r) => r.kind !== 'essay'),
    essayRows: rows.filter((r) => r.kind === 'essay'),
    pages,
    objectiveMaxMarks,
    essayMaxMarks,
    totalExamMarks: objectiveMaxMarks + essayMaxMarks,
  };
}
