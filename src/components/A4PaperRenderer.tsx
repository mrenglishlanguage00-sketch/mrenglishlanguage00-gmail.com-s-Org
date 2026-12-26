import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BLOOM_LABELS } from '../i18n/translations';
import {
  buildExamBarcodeCode,
  generateCode128SvgDataUrl,
  generateCrispQrSvgDataUrl,
  generateSquareBarcodeSvgDataUrl,
} from '../lib/barcode';
import {
  IMAGE_SIZE_SPECS,
  buildSyncedMcqModelAnswerHtml,
  formatPageNumber,
  formatQuestionNumber,
  getOptionLabel,
  isSideMediaPlacement,
  paginateExamToA4,
  resolveMediaScalePct,
  resolveQuestionImageSize,
} from '../lib/examEngine';
import { computeOmrSheetLayout, OMR_FIDUCIALS_MM } from '../lib/omrLayout';
import type {
  BorderFrameStyle,
  EssayPaperStyle,
  ExamFolder,
  ExamVersion,
  HeaderBox,
  Question,
} from '../types/exam';
import { SafeRichContent } from './SafeRichContent';
import { AlgebraSvgRenderer } from './AlgebraSvgRenderer';
import { ChemistrySvgRenderer } from './ChemistrySvgRenderer';
import { GeometrySvgRenderer } from './GeometrySvgRenderer';
import { PhysicsSvgRenderer } from './PhysicsSvgRenderer';

function getBorderWrapperClasses(style: BorderFrameStyle): string {
  switch (style) {
    case 'classic_double':
      return 'border-[3px] border-double border-slate-900 p-4';
    case 'academic_single':
      return 'border border-slate-900 p-4';
    case 'modern_corner':
      return 'border-2 border-slate-800 rounded-sm p-4';
    case 'ornate_official':
      return 'border-[4px] border-double border-slate-800 outline outline-1 outline-slate-600 outline-offset-2 p-4';
    case 'top_bottom_accent':
      return 'border-y-[4px] border-slate-900 px-3 py-4';
    case 'shadow_official':
      return 'border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,0.9)] p-4';
    case 'royal_double_box':
      return 'border-[3px] border-slate-900 outline outline-2 outline-slate-900 outline-offset-4 p-4';
    case 'corner_brackets':
      return 'relative border border-slate-300 p-4';
    case 'header_rule_double':
      return 'border-t-[4px] border-double border-slate-900 border-b border-slate-400 px-3 py-4';
    case 'ribbon_frame':
      return 'border-[2px] border-slate-900 ring-1 ring-slate-400 ring-offset-2 p-4';
    case 'dotted_worksheet':
      return 'border-2 border-dashed border-slate-700 rounded-md p-4';
    case 'engraved_double':
      return 'border-[3px] border-slate-900 shadow-[inset_0_0_0_2px_#ffffff,inset_0_0_0_3.5px_#0f172a] p-5';
    case 'inner_hairline_box':
      return 'border border-slate-900 outline outline-1 outline-slate-500 outline-offset-[-5px] p-5';
    case 'editorial_rule_sides':
      return 'border-t-[3px] border-b-[3px] border-x border-slate-800 px-4 py-4';
    case 'side_accent_bar':
      return 'border border-slate-300 border-s-[6px] border-s-slate-900 p-4';
    case 'harvard_classic_inset':
      return 'border-2 border-slate-800 shadow-[inset_0_0_0_3px_#ffffff,inset_0_0_0_4px_#334155] p-5';
    case 'minimal_footer_rule':
      return 'border-t-[3px] border-slate-900 border-b-2 border-slate-700 px-2 py-4';
    case 'minimal_none':
    default:
      return 'p-3';
  }
}

function CornerBracketDecorations({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-[3px] border-l-[3px] border-slate-900" />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-[3px] border-r-[3px] border-slate-900" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-[3px] border-l-[3px] border-slate-900" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-[3px] border-r-[3px] border-slate-900" />
    </>
  );
}

function useAutoFitA4Scale(
  stageRef: React.RefObject<HTMLDivElement | null>,
  explicitScale?: number
): number {
  const [fitScale, setFitScale] = useState<number>(1);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const avail = el.clientWidth;
      if (!avail || avail <= 0) return;
      // 210mm A4 ≈ 794px at 96dpi; reserve 12px breathing room so borders never clip
      const next = Math.min(1, Math.max(0.32, (avail - 12) / 794));
      setFitScale((prev) => (Math.abs(prev - next) > 0.01 ? Number(next.toFixed(3)) : prev));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stageRef]);

  if (explicitScale !== undefined && explicitScale !== 1) {
    return Number(Math.min(explicitScale, fitScale).toFixed(3));
  }
  return fitScale;
}

function getFlexRowOrderForPlacement(placement: string | undefined, isRtl: boolean): 'flex-row' | 'flex-row-reverse' {
  if (placement === 'right') {
    // Physical right side: in RTL first DOM child is right -> reverse puts figure first (right); in LTR second DOM child is right -> flex-row
    return isRtl ? 'flex-row-reverse' : 'flex-row';
  }
  if (placement === 'left') {
    // Physical left side: in RTL second DOM child is left -> flex-row; in LTR first DOM child is left -> reverse
    return isRtl ? 'flex-row' : 'flex-row-reverse';
  }
  if (placement === 'side_start') {
    return 'flex-row-reverse';
  }
  return 'flex-row';
}

function PaperVerificationCode({
  showBarcode,
  showQrCode,
  barcodeStyle,
  barcodeCode,
  squareBarcodeUrl,
  linearBarcodeUrl,
  qrUrl,
  size = 'md',
  showCaption = true,
}: {
  showBarcode: boolean;
  showQrCode: boolean;
  barcodeStyle?: 'square' | 'linear';
  barcodeCode: string;
  squareBarcodeUrl: string;
  linearBarcodeUrl: string;
  qrUrl: string;
  size?: 'xs' | 'sm' | 'md';
  showCaption?: boolean;
}) {
  if (!showBarcode && !showQrCode) return null;

  const boxSizeCls =
    size === 'xs' ? 'w-7 h-7' : size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';

  if (barcodeStyle === 'linear') {
    return (
      <div className="flex items-center gap-2 shrink-0">
        {showBarcode && linearBarcodeUrl && (
          <img
            src={linearBarcodeUrl}
            alt={barcodeCode}
            className="h-8 w-auto max-w-[130px] object-contain bg-white border border-slate-300 px-1 py-0.5"
          />
        )}
        {showQrCode && (qrUrl || squareBarcodeUrl) && (
          <img
            src={qrUrl || squareBarcodeUrl}
            alt="Verification QR"
            className={`${boxSizeCls} border border-slate-300 bg-white shrink-0`}
          />
        )}
      </div>
    );
  }

  // Default: Crisp 1:1 Square 2D Barcode (unifies barcode + QR cleanly without duplication)
  const squareImg = squareBarcodeUrl || qrUrl;
  if (!squareImg) return null;

  return (
    <div className="inline-flex flex-col items-center shrink-0 bg-white border border-slate-300 p-0.5 rounded-[2px]">
      <img
        src={squareImg}
        alt={barcodeCode}
        className={`${boxSizeCls} block aspect-square object-contain`}
      />
      {showBarcode && showCaption && size !== 'xs' && (
        <span
          dir="ltr"
          className="font-mono text-[6.5px] leading-tight tracking-tight text-slate-800 mt-0.5 tabular-nums whitespace-nowrap"
        >
          {barcodeCode}
        </span>
      )}
    </div>
  );
}

function renderBalancedMetadataTable(
  boxes: HeaderBox[],
  borderColorClass = 'border-slate-800',
  softBgClass = ''
) {
  if (boxes.length === 0) return null;
  const cols = boxes.length === 1 ? 1 : boxes.length === 2 || boxes.length === 4 ? 2 : 3;
  const rows: HeaderBox[][] = [];
  for (let i = 0; i < boxes.length; i += cols) {
    rows.push(boxes.slice(i, i + cols));
  }

  return (
    <table className={`w-full border-collapse text-[0.88em] ${softBgClass}`}>
      <tbody>
        {rows.map((row, rIdx) => (
          <tr key={rIdx} className={`border-t ${borderColorClass}`}>
            {row.map((box, cIdx) => {
              const isLastCellInShortRow = cIdx === row.length - 1 && row.length < cols;
              const colSpan = isLastCellInShortRow ? cols - row.length + 1 : 1;
              return (
                <td
                  key={box.id}
                  colSpan={colSpan}
                  className={`px-2.5 py-1.5 align-middle border-e last:border-e-0 ${borderColorClass}`}
                >
                  <div className="flex items-baseline justify-start gap-1.5 min-w-0">
                    <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">
                      {box.label}:
                    </span>
                    <span className="text-slate-800 min-w-0 break-words">
                      {box.value || '________'}
                    </span>
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderStructuredStudentGrid(
  fields: ExamFolder['template']['studentFields'],
  boxCount: number,
  boxSize: 'standard' | 'large',
  toneBorderClass: string,
  toneSoftBgClass: string
) {
  if (!fields || fields.length === 0) return null;

  type PlacedField = {
    field: ExamFolder['template']['studentFields'][number];
    span: number;
    isBoxes: boolean;
  };
  const rows: PlacedField[][] = [];
  let currentRow: PlacedField[] = [];
  let usedCols = 0;

  fields.forEach((field) => {
    const isBoxes = field.valueMode === 'blank_boxes';
    const rawSpan =
      field.width === 'full'
        ? 12
        : field.width === 'third' && !(isBoxes && boxCount >= 6)
        ? 4
        : 6;

    if (usedCols + rawSpan > 12 && currentRow.length > 0) {
      // Expand last item in row so row cleanly fills all 12 columns without orphan whitespace
      if (usedCols < 12) {
        currentRow[currentRow.length - 1].span += 12 - usedCols;
      }
      rows.push(currentRow);
      currentRow = [];
      usedCols = 0;
    }
    currentRow.push({ field, span: rawSpan, isBoxes });
    usedCols += rawSpan;
  });

  if (currentRow.length > 0) {
    if (usedCols < 12) {
      currentRow[currentRow.length - 1].span += 12 - usedCols;
    }
    rows.push(currentRow);
  }

  return (
    <div className={`mt-2 border-[1.5px] ${toneBorderClass} bg-white overflow-hidden`}>
      {rows.map((row, rIdx) => (
        <div
          key={rIdx}
          className={`grid grid-cols-12 ${rIdx > 0 ? 'border-t border-slate-300' : ''}`}
        >
          {row.map(({ field, span, isBoxes }, cIdx) => {
            const spanCls =
              span >= 12
                ? 'col-span-12'
                : span === 8
                ? 'col-span-8'
                : span === 6
                ? 'col-span-6'
                : 'col-span-4';
            const segCls =
              boxCount >= 7 || field.width === 'third'
                ? 'w-[19px] h-[22px]'
                : boxSize === 'large'
                ? 'w-6 h-6'
                : 'w-5 h-5';

            return (
              <div
                key={field.id}
                className={`${spanCls} ${
                  cIdx < row.length - 1 ? 'border-e border-slate-300' : ''
                } ${rIdx === 0 && cIdx === 0 ? '' : ''} px-3 py-1.5 flex items-center gap-2 min-w-0 min-h-[30px] ${
                  isBoxes ? toneSoftBgClass : 'bg-white'
                }`}
              >
                <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap text-[0.92em]">
                  {field.label}:
                </span>
                {field.valueMode === 'prefilled' ? (
                  <span className="text-slate-800 font-medium truncate text-[0.92em]">
                    {field.prefilledValue}
                  </span>
                ) : isBoxes ? (
                  <div
                    dir="ltr"
                    className="inline-flex flex-nowrap shrink-0 border-[1.5px] border-slate-900 divide-x divide-slate-800 bg-white"
                  >
                    {Array.from({ length: boxCount }).map((_, idx) => (
                      <span key={idx} className={`inline-block ${segCls}`} />
                    ))}
                  </div>
                ) : (
                  <span className="flex-1 min-w-[40px] border-b border-dotted border-slate-500 h-4" />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function A4ExamRenderer({
  exam,
  questions,
  version,
  scale = 1,
}: {
  exam: ExamFolder;
  questions: Question[];
  version?: ExamVersion | null;
  scale?: number;
}) {
  const tpl = exam.template;
  const activeQuestions = version ? version.questions : questions;
  const pages = paginateExamToA4(exam, activeQuestions);
  const totalPages = pages.length;
  const isRtl = exam.language === 'ar';
  const [qrUrl, setQrUrl] = useState<string>('');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const effectiveScale = useAutoFitA4Scale(stageRef, scale);

  const showInstitution = tpl.showInstitutionName !== false && Boolean(tpl.institutionName);
  const showExamTitle = tpl.showExamTitle !== false;
  const showConfidentiality = tpl.showConfidentialityLabel !== false && Boolean(tpl.confidentialityLabel);
  const showVersionBadge = tpl.showVersionBadge !== false && (Boolean(version) || !tpl.hideMasterCopyBadge);
  const showBarcode = tpl.showBarcode !== false;
  const barcodeStyle = tpl.barcodeStyle || 'square';
  const showBloom = Boolean(tpl.showBloomLevel);

  const headerBoxes = Array.isArray(tpl.headerBoxes) ? tpl.headerBoxes : [];
  const studentFields = Array.isArray(tpl.studentFields) ? tpl.studentFields : [];
  const sections = Array.isArray(exam.sections) ? exam.sections : [];
  const instructionsHtml = tpl.instructionsHtml || '';

  const versionText = version
    ? isRtl
      ? `نموذج (${version.versionLabel})`
      : `Form (${version.versionLabel})`
    : tpl.customMasterBadgeText?.trim() ||
      (isRtl ? 'النسخة الأساسية' : 'Master Copy');

  const forensicFingerprint = `#${(version?.seed || 104729).toString(36).toUpperCase()}-${exam.id.slice(-4).toUpperCase()}`;
  const barcodeCode = buildExamBarcodeCode(
    exam.id,
    version?.versionLabel,
    version?.seed,
    tpl.barcodeCustomLabel
  );
  const linearBarcodeUrl =
    showBarcode && barcodeStyle === 'linear'
      ? generateCode128SvgDataUrl(barcodeCode, { barHeight: 22, showText: true })
      : '';
  const squarePayload = useMemo(
    () =>
      JSON.stringify({
        examId: exam.id,
        form: version?.versionLabel || 'MASTER',
        seed: version?.seed || 0,
        fp: forensicFingerprint,
        bc: barcodeCode,
        sealed: Boolean(tpl.sealedExamMode),
      }),
    [exam.id, version?.versionLabel, version?.seed, forensicFingerprint, barcodeCode, tpl.sealedExamMode]
  );
  const squareBarcodeUrl = useMemo(
    () =>
      showBarcode || tpl.showQrCode
        ? generateSquareBarcodeSvgDataUrl(showBarcode ? squarePayload : squarePayload, {
            quietModules: 2,
          })
        : '',
    [showBarcode, tpl.showQrCode, squarePayload]
  );
  const isProtected = Boolean(tpl.antiCopyProtection || tpl.sealedExamMode);
  const pageMarginClass =
    tpl.pageMarginMm === 'narrow' ? 'p-[7mm]' : tpl.pageMarginMm === 'wide' ? 'p-[14mm]' : 'p-[10mm]';
  const geoWidthClass =
    tpl.geometryPrintSize === 'compact'
      ? 'max-w-[230px]'
      : tpl.geometryPrintSize === 'wide'
      ? 'max-w-[390px]'
      : 'max-w-[300px]';

  useEffect(() => {
    if (!tpl.showQrCode || barcodeStyle !== 'linear') {
      setQrUrl('');
      return;
    }
    generateCrispQrSvgDataUrl(squarePayload)
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [tpl.showQrCode, barcodeStyle, squarePayload]);

  const fontClass =
    tpl.fontFamily === 'amiri'
      ? 'font-exam-serif'
      : tpl.fontFamily === 'plus_jakarta'
      ? 'font-sans'
      : '';

  const rightBoxes = headerBoxes.filter((b) => b.side === 'right');
  const centerBoxes = headerBoxes.filter((b) => b.side === 'center');
  const leftBoxes = headerBoxes.filter((b) => b.side === 'left');
  const headerLayout = tpl.headerLayout || 'three_column';
  const wmStyle = tpl.watermarkStyle || 'diagonal';
  const wmOpacity = typeof tpl.watermarkOpacity === 'number' ? tpl.watermarkOpacity : 0.06;
  const wmLabel = tpl.watermarkText?.trim() || (showVersionBadge ? versionText : tpl.examTitle || exam.title);

  const isExternalSheet = tpl.paperGradingMode === 'external_sheet';
  const marksPlacement = tpl.marksGridPlacement || 'top';
  const boxCount = Math.min(8, Math.max(4, tpl.studentBoxCount ?? 6));
  const accentTone = tpl.headerAccentTone || 'classic_ink';
  const toneBarClass =
    accentTone === 'navy_academic'
      ? 'bg-blue-950 text-white'
      : accentTone === 'emerald_heritage'
      ? 'bg-emerald-950 text-white'
      : 'bg-slate-900 text-white';
  const toneBorderClass =
    accentTone === 'navy_academic'
      ? 'border-blue-950'
      : accentTone === 'emerald_heritage'
      ? 'border-emerald-950'
      : 'border-slate-900';
  const toneSoftBgClass =
    accentTone === 'navy_academic'
      ? 'bg-blue-50/70'
      : accentTone === 'emerald_heritage'
      ? 'bg-emerald-50/60'
      : 'bg-slate-50';

  const sectionDividerStyle = tpl.sectionDividerStyle || 'band';
  const sectionMap = new Map(sections.map((s) => [s.id, s]));
  const hasMultipleSections = sections.length > 1;

  const examinerMarksGridNode =
    !isExternalSheet && tpl.showExaminerMarksGrid && activeQuestions.length > 0 ? (
      <div className="mt-2 overflow-x-auto">
        <table className={`w-full border-collapse text-[0.82em] text-center border ${toneBorderClass}`}>
          <thead>
            <tr className={`${toneSoftBgClass} text-slate-900 font-bold`}>
              <th className="border border-slate-700 px-1.5 py-1 text-start">
                {isRtl ? 'رقم السؤال' : 'Question'}
              </th>
              {activeQuestions.slice(0, 10).map((q, qIdx) => (
                <th key={q.id} className="border border-slate-700 px-1.5 py-1 tabular-nums">
                  {isRtl ? `س${qIdx + 1}` : `Q${qIdx + 1}`}
                </th>
              ))}
              <th className="border border-slate-700 px-2 py-1 bg-slate-200/80">
                {isRtl ? 'المجموع' : 'Total'}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-700 px-1.5 py-1 font-bold text-start">
                {isRtl ? 'الدرجة المستحقة / العظمى' : 'Score / Max'}
              </td>
              {activeQuestions.slice(0, 10).map((q) => (
                <td key={q.id} className="border border-slate-700 px-1.5 py-1 tabular-nums text-slate-700">
                  ___ / {q.marks}
                </td>
              ))}
              <td className="border border-slate-700 px-2 py-1 font-bold tabular-nums">
                ___ / {activeQuestions.reduce((s, q) => s + Number(q.marks), 0)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    ) : null;

  const isCompactTwoUp = Boolean(tpl.halfPageTwoUp && totalPages === 1);

  return (
    <div ref={stageRef} className="a4-stage w-full min-w-0 flex flex-col items-center">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`print-container flex flex-col items-center gap-6 ${isProtected ? 'select-none' : ''}`}
        style={effectiveScale < 0.995 ? { zoom: effectiveScale } : undefined}
        onCopy={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onCut={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onDragStart={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onContextMenu={(e) => {
          if (isProtected) e.preventDefault();
        }}
      >
        {pages.map((page) => (
          <div
            key={page.pageNumber}
            data-a4-page="true"
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`a4-paper shadow-lg border border-slate-200 flex flex-col justify-between ${pageMarginClass} ${fontClass}`}
            style={{ fontSize: `${tpl.fontSizePt || 14}pt` }}
          >
          {/* Watermark Studio Layer */}
          {tpl.showWatermark && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden select-none"
              style={{ opacity: wmOpacity }}
            >
              {wmStyle === 'tiled_grid' ? (
                <div className="w-full h-full grid grid-cols-3 grid-rows-4 place-items-center -rotate-12 scale-110">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div key={idx} className="text-center">
                      {tpl.watermarkImageUrl ? (
                        <img src={tpl.watermarkImageUrl} alt="" className="w-16 h-16 object-contain mx-auto" />
                      ) : (
                        <span className="text-xl font-bold tracking-wider text-slate-900">{wmLabel}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : wmStyle === 'corner_stamp' ? (
                <div className="absolute bottom-14 end-10 border-4 border-slate-900 rounded-full w-32 h-32 flex items-center justify-center p-2 -rotate-12 text-center">
                  {tpl.watermarkImageUrl ? (
                    <img src={tpl.watermarkImageUrl} alt="" className="w-20 h-20 object-contain" />
                  ) : (
                    <span className="text-sm font-bold text-slate-900 leading-tight">{wmLabel}</span>
                  )}
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center">
                  {tpl.watermarkImageUrl ? (
                    <img
                      src={tpl.watermarkImageUrl}
                      alt=""
                      className={`w-64 h-64 object-contain ${wmStyle === 'diagonal' ? '-rotate-24' : ''}`}
                    />
                  ) : (
                    <span
                      className={`text-6xl font-bold tracking-wider text-slate-900 ${
                        wmStyle === 'diagonal' ? '-rotate-24' : ''
                      }`}
                    >
                      {wmLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Inner Official Frame */}
          <div className={`relative z-10 flex-1 flex flex-col justify-between ${getBorderWrapperClasses(tpl.borderStyle)}`}>
            <CornerBracketDecorations active={tpl.borderStyle === 'corner_brackets'} />
            <div>
              {/* First Page Official Header */}
              {page.isFirstPage ? (
                <header className="mb-2.5">
                  {headerLayout === 'boxed_table' ? (
                    <div className={`border-2 ${toneBorderClass} bg-white`}>
                      <div className={`flex items-center justify-between gap-4 px-3 py-2 ${toneSoftBgClass}`}>
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt={tpl.institutionName || 'Logo'} referrerPolicy="no-referrer" className="h-11 w-11 object-contain shrink-0 bg-white border border-slate-200 p-0.5" />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            {showInstitution && <div className="text-[0.94em] font-bold text-slate-800 leading-snug">{tpl.institutionName}</div>}
                            {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>}
                            {showConfidentiality && (
                              <div className="text-[0.82em] font-semibold text-slate-600 leading-tight">{tpl.confidentialityLabel}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {showVersionBadge && (
                            <div className={`border-2 ${toneBorderClass} px-3 py-1 text-[0.92em] font-bold text-slate-950 bg-white whitespace-nowrap`}>
                              {versionText}
                            </div>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="md"
                          />
                        </div>
                      </div>
                      {renderBalancedMetadataTable(headerBoxes, 'border-slate-800', 'bg-white')}
                    </div>
                  ) : headerLayout === 'banner_top' ? (
                    <div className="space-y-1.5">
                      <div className={`${toneBarClass} px-3.5 py-2 flex items-center justify-between gap-3`}>
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-10 w-10 object-contain bg-white rounded-xs p-0.5 shrink-0" />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            {showInstitution && <div className="text-[0.88em] text-white/85 font-semibold leading-snug">{tpl.institutionName}</div>}
                            {showExamTitle && <h1 className="text-[1.18em] font-bold text-white leading-snug">{tpl.examTitle || exam.title}</h1>}
                            {showConfidentiality && <div className="text-[0.82em] text-white/75 leading-tight">{tpl.confidentialityLabel}</div>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {showVersionBadge && (
                            <div className="border border-white/70 px-2.5 py-1 text-[0.92em] font-bold whitespace-nowrap">{versionText}</div>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {headerBoxes.length > 0 && (
                        <div
                          className={`grid ${
                            headerBoxes.length === 1
                              ? 'grid-cols-1'
                              : headerBoxes.length === 2 || headerBoxes.length === 4
                              ? 'grid-cols-2'
                              : 'grid-cols-3'
                          } gap-x-4 gap-y-1 px-2 py-1 border-b-2 ${toneBorderClass} text-[0.88em]`}
                        >
                          {headerBoxes.map((box) => (
                            <div key={box.id} className="flex items-baseline gap-1.5 min-w-0">
                              <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{box.label}:</span>
                              <span className="text-slate-800 min-w-0 break-words">{box.value || '________'}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : headerLayout === 'minimal_academic' ? (
                    <div className={`pb-2 border-b-2 ${toneBorderClass} flex items-center justify-between gap-4`}>
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {tpl.logoUrl && <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-9 w-9 object-contain shrink-0" />}
                        <div className="min-w-0 space-y-0.5">
                          {showInstitution && <div className="text-[0.86em] font-semibold text-slate-600">{tpl.institutionName}</div>}
                          {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950">{tpl.examTitle || exam.title}</h1>}
                          {headerBoxes.length > 0 && (
                            <div className="text-[0.88em] text-slate-700 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                              {headerBoxes.map((b, idx) => (
                                <span key={b.id} className="inline-flex items-baseline gap-1">
                                  {idx > 0 && <span className="text-slate-300 me-1.5">·</span>}
                                  <strong className="text-slate-900">{b.label}:</strong>
                                  <span>{b.value}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {showVersionBadge && (
                          <span className={`border ${toneBorderClass} px-2.5 py-0.5 text-[0.92em] font-bold whitespace-nowrap`}>{versionText}</span>
                        )}
                        <PaperVerificationCode
                          showBarcode={showBarcode}
                          showQrCode={tpl.showQrCode}
                          barcodeStyle={barcodeStyle}
                          barcodeCode={barcodeCode}
                          squareBarcodeUrl={squareBarcodeUrl}
                          linearBarcodeUrl={linearBarcodeUrl}
                          qrUrl={qrUrl}
                          size="sm"
                        />
                      </div>
                    </div>
                  ) : headerLayout === 'split_emblem' ? (
                    <div className={`border-b-2 ${toneBorderClass} pb-2 space-y-2`}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-11 w-11 object-contain border border-slate-300 p-0.5 bg-white shrink-0" />
                          )}
                          <div className="text-start min-w-0">
                            {showInstitution && (
                              <div className="text-[0.94em] font-bold text-slate-900 leading-snug">{tpl.institutionName}</div>
                            )}
                            {showConfidentiality && (
                              <div className="text-[0.82em] font-semibold text-slate-600 leading-tight">{tpl.confidentialityLabel}</div>
                            )}
                          </div>
                        </div>
                        <div className="text-center flex-1 px-2 min-w-0">
                          {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>}
                        </div>
                        <div className="flex items-center justify-end gap-2 shrink-0 flex-1">
                          {showVersionBadge && (
                            <div className={`border-2 ${toneBorderClass} px-2.5 py-1 text-[0.92em] font-bold text-slate-950 whitespace-nowrap`}>
                              {versionText}
                            </div>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {headerBoxes.length > 0 && (
                        <div
                          className={`grid ${
                            headerBoxes.length === 1
                              ? 'grid-cols-1'
                              : headerBoxes.length === 2
                              ? 'grid-cols-2'
                              : headerBoxes.length === 4
                              ? 'grid-cols-4'
                              : 'grid-cols-3'
                          } gap-x-3 gap-y-1 pt-1.5 border-t border-slate-300 text-[0.88em]`}
                        >
                          {headerBoxes.map((b) => (
                            <div key={b.id} className="min-w-0 flex items-baseline gap-1">
                              <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                              <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : headerLayout === 'sidebar_stripe' ? (
                    <div className={`grid grid-cols-12 border ${toneBorderClass}`}>
                      <div className={`col-span-3 ${toneBarClass} p-2.5 flex flex-col items-center justify-center text-center gap-1.5 min-w-0`}>
                        {tpl.logoUrl && (
                          <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-10 w-10 object-contain bg-white rounded-xs p-0.5" />
                        )}
                        {showVersionBadge && <div className="text-[0.88em] font-bold leading-tight">{versionText}</div>}
                        {showConfidentiality && (
                          <div className="text-[0.76em] text-white/80 leading-tight">{tpl.confidentialityLabel}</div>
                        )}
                      </div>
                      <div className="col-span-9 p-2.5 flex flex-col justify-between gap-2 bg-white min-w-0">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-1.5">
                          <div className="min-w-0 space-y-0.5">
                            {showInstitution && <div className="text-[0.88em] font-semibold text-slate-600">{tpl.institutionName}</div>}
                            {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>}
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                        {headerBoxes.length > 0 && (
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[0.88em]">
                            {headerBoxes.map((b, idx) => (
                              <div
                                key={b.id}
                                className={`flex items-baseline justify-start gap-1.5 min-w-0 ${
                                  idx === headerBoxes.length - 1 && headerBoxes.length % 2 === 1 ? 'col-span-2' : ''
                                }`}
                              >
                                <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                                <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : headerLayout === 'oxford_ledger' ? (
                    <div className="space-y-1.5 pb-2 border-b-2 border-slate-900">
                      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5 text-[0.88em]">
                        <div className="flex items-center gap-2 min-w-0">
                          {tpl.logoUrl && <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-8 w-8 object-contain shrink-0" />}
                          {showInstitution && <span className="font-bold text-slate-900">{tpl.institutionName}</span>}
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {showConfidentiality && <span className="font-semibold text-slate-700">{tpl.confidentialityLabel}</span>}
                          {showVersionBadge && <span className="border border-slate-900 px-2.5 py-0.5 font-bold text-slate-950 whitespace-nowrap">{versionText}</span>}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {showExamTitle && (
                        <h1 className="text-center text-[1.28em] font-bold text-slate-950 tracking-tight py-0.5">{tpl.examTitle || exam.title}</h1>
                      )}
                      {headerBoxes.length > 0 && (
                        <div
                          className={`grid ${
                            headerBoxes.length <= 2
                              ? 'grid-cols-2'
                              : headerBoxes.length === 4
                              ? 'grid-cols-2'
                              : 'grid-cols-3'
                          } gap-x-4 gap-y-1 text-[0.92em] border-t border-slate-300 pt-1.5`}
                        >
                          {headerBoxes.map((b, idx) => (
                            <div
                              key={b.id}
                              className={`flex items-baseline justify-start gap-1.5 border-b border-dotted border-slate-300 pb-0.5 min-w-0 ${
                                headerBoxes.length === 5 && idx === 4 ? 'col-span-2' : ''
                              }`}
                            >
                              <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                              <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : headerLayout === 'compact_two_up_bar' ? (
                    <div className={`border-y-2 ${toneBorderClass} py-1.5 px-2 flex items-center justify-between gap-3 text-[0.88em]`}>
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {tpl.logoUrl && <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-7 w-7 object-contain shrink-0" />}
                        <div className="min-w-0">
                          {showExamTitle && <h1 className="font-bold text-slate-950 truncate text-[1.06em]">{tpl.examTitle || exam.title}</h1>}
                          {headerBoxes.length > 0 && (
                            <div className="flex flex-wrap items-center gap-x-2 text-slate-700 text-[0.94em]">
                              {headerBoxes.slice(0, 4).map((b, i) => (
                                <span key={b.id}>
                                  {i > 0 && <span className="text-slate-400 me-1.5">·</span>}
                                  <strong>{b.label}:</strong> {b.value}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {showVersionBadge && (
                          <span className={`border ${toneBorderClass} px-2 py-0.5 font-bold text-[0.9em] whitespace-nowrap`}>{versionText}</span>
                        )}
                        <PaperVerificationCode
                          showBarcode={showBarcode}
                          showQrCode={tpl.showQrCode}
                          barcodeStyle={barcodeStyle}
                          barcodeCode={barcodeCode}
                          squareBarcodeUrl={squareBarcodeUrl}
                          linearBarcodeUrl={linearBarcodeUrl}
                          qrUrl={qrUrl}
                          size="xs"
                          showCaption={false}
                        />
                      </div>
                    </div>
                  ) : headerLayout === 'crest_centered_framed' ? (
                    <div className={`border-2 ${toneBorderClass} ${toneSoftBgClass} p-2.5`}>
                      <div className="grid grid-cols-12 gap-3 items-center">
                        <div className="col-span-4 space-y-1 text-[0.88em] border-e border-slate-300 pe-2.5 min-w-0">
                          {(rightBoxes.length > 0 ? rightBoxes : headerBoxes.slice(0, Math.ceil(headerBoxes.length / 2))).map((b) => (
                            <div key={b.id} className="flex items-baseline justify-start gap-1.5 min-w-0">
                              <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                              <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                            </div>
                          ))}
                        </div>
                        <div className="col-span-4 text-center flex flex-col items-center justify-center min-w-0 px-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-11 w-11 object-contain mb-1 bg-white p-0.5 rounded-xs border border-slate-300" />
                          )}
                          {showInstitution && <div className="text-[0.88em] font-bold text-slate-800 leading-snug">{tpl.institutionName}</div>}
                          {showExamTitle && (
                            <h1 className="text-[1.18em] font-bold text-slate-950 leading-tight mt-0.5">{tpl.examTitle || exam.title}</h1>
                          )}
                          {showVersionBadge && (
                            <div className={`mt-1 px-2.5 py-0.5 text-[0.88em] font-bold whitespace-nowrap ${toneBarClass}`}>
                              {versionText}
                            </div>
                          )}
                        </div>
                        <div className="col-span-4 flex items-center justify-between gap-2 border-s border-slate-300 ps-2.5 text-[0.88em] min-w-0">
                          <div className="space-y-1 flex-1 min-w-0">
                            {showConfidentiality && (
                              <div className="font-bold text-[0.9em] text-slate-800 underline underline-offset-2">{tpl.confidentialityLabel}</div>
                            )}
                            {(leftBoxes.length > 0 || centerBoxes.length > 0
                              ? leftBoxes.concat(centerBoxes)
                              : headerBoxes.slice(Math.ceil(headerBoxes.length / 2))
                            ).map((b) => (
                              <div key={b.id} className="flex items-baseline justify-start gap-1.5 min-w-0">
                                <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                                <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                              </div>
                            ))}
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                    </div>
                  ) : headerLayout === 'dual_corner_cards' ? (
                    <div className={`pb-2 border-b-2 ${toneBorderClass} grid grid-cols-12 gap-2.5 items-stretch`}>
                      <div className={`col-span-4 border ${toneBorderClass} bg-white p-2 flex flex-col justify-center space-y-1 text-[0.88em] min-w-0`}>
                        {(rightBoxes.length > 0 || centerBoxes.length > 0
                          ? rightBoxes.concat(centerBoxes.slice(0, 1))
                          : headerBoxes.slice(0, Math.ceil(headerBoxes.length / 2))
                        ).map((b) => (
                          <div key={b.id} className="flex items-baseline justify-start gap-1.5 border-b border-dotted border-slate-200 pb-0.5 last:border-b-0 min-w-0">
                            <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                            <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                          </div>
                        ))}
                      </div>
                      <div className="col-span-4 flex flex-col items-center justify-center text-center px-1 min-w-0">
                        {tpl.logoUrl && <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-9 w-9 object-contain mb-1" />}
                        {showInstitution && <div className="text-[0.88em] font-bold text-slate-700 leading-snug">{tpl.institutionName}</div>}
                        {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>}
                        {showVersionBadge && (
                          <span className={`mt-1 border ${toneBorderClass} px-2.5 py-0.5 text-[0.88em] font-bold text-slate-950 whitespace-nowrap`}>{versionText}</span>
                        )}
                      </div>
                      <div className={`col-span-4 border ${toneBorderClass} bg-white p-2 flex items-center justify-between gap-2 text-[0.88em] min-w-0`}>
                        <div className="space-y-1 flex-1 min-w-0">
                          {showConfidentiality && (
                            <div className="font-bold text-[0.9em] text-slate-700">{tpl.confidentialityLabel}</div>
                          )}
                          {(leftBoxes.length > 0
                            ? leftBoxes
                            : headerBoxes.slice(Math.ceil(headerBoxes.length / 2))
                          ).map((b) => (
                            <div key={b.id} className="flex items-baseline justify-start gap-1.5 border-b border-dotted border-slate-200 pb-0.5 last:border-b-0 min-w-0">
                              <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                              <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                            </div>
                          ))}
                        </div>
                        <PaperVerificationCode
                          showBarcode={showBarcode}
                          showQrCode={tpl.showQrCode}
                          barcodeStyle={barcodeStyle}
                          barcodeCode={barcodeCode}
                          squareBarcodeUrl={squareBarcodeUrl}
                          linearBarcodeUrl={linearBarcodeUrl}
                          qrUrl={qrUrl}
                          size="sm"
                        />
                      </div>
                    </div>
                  ) : headerLayout === 'certificate_ribbon_bar' ? (
                    <div className="space-y-2">
                      <div className={`${toneBarClass} px-3 py-1 flex items-center justify-between text-[0.88em] font-bold`}>
                        <span>{showInstitution ? tpl.institutionName : (isRtl ? 'ورقة امتحان رسمية' : 'Official Examination Paper')}</span>
                        <span>{showConfidentiality ? tpl.confidentialityLabel : (showVersionBadge ? versionText : '')}</span>
                      </div>
                      <div className={`flex items-center justify-between gap-3 px-1 pb-2 border-b-2 ${toneBorderClass}`}>
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {tpl.logoUrl && <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-10 w-10 object-contain shrink-0" />}
                          <div className="min-w-0 flex-1 space-y-1">
                            {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950">{tpl.examTitle || exam.title}</h1>}
                            {headerBoxes.length > 0 && (
                              <div
                                className={`grid ${
                                  headerBoxes.length <= 2
                                    ? 'grid-cols-2'
                                    : headerBoxes.length === 4
                                    ? 'grid-cols-2'
                                    : 'grid-cols-3'
                                } gap-x-3 gap-y-0.5 text-[0.88em] text-slate-700`}
                              >
                                {headerBoxes.map((b) => (
                                  <div key={b.id} className="flex items-baseline gap-1 min-w-0">
                                    <strong className="text-slate-900 shrink-0">{b.label}:</strong>
                                    <span className="min-w-0 break-words">{b.value || '____'}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {showVersionBadge && (
                            <span className={`border-2 ${toneBorderClass} px-2.5 py-1 text-[0.92em] font-bold text-slate-950 whitespace-nowrap`}>{versionText}</span>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                    </div>
                  ) : headerLayout === 'schedule_grid_header' ? (
                    <div className={`border-2 ${toneBorderClass} bg-white`}>
                      <div className={`${toneBarClass} px-3 py-1.5 flex items-center justify-between gap-3`}>
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {tpl.logoUrl && <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-7 w-7 object-contain bg-white rounded-xs p-0.5 shrink-0" />}
                          {showInstitution && <span className="text-[0.94em] font-bold truncate">{tpl.institutionName}</span>}
                          {showInstitution && showExamTitle && <span className="text-white/50">·</span>}
                          {showExamTitle && <span className="text-[1.06em] font-bold truncate">{tpl.examTitle || exam.title}</span>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {showVersionBadge && (
                            <span className="border border-white/70 px-2 py-0.5 text-[0.88em] font-bold whitespace-nowrap">{versionText}</span>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="xs"
                            showCaption={false}
                          />
                        </div>
                      </div>
                      {renderBalancedMetadataTable(headerBoxes, 'border-slate-400', toneSoftBgClass)}
                    </div>
                  ) : headerLayout === 'ministry_crest_ledger' ? (
                    <div className={`border-2 ${toneBorderClass} bg-white`}>
                      <div className={`grid grid-cols-12 gap-3 items-center px-3 py-2 ${toneSoftBgClass}`}>
                        <div className="col-span-4 space-y-0.5 min-w-0 text-start">
                          {showInstitution && (
                            <div className="text-[0.94em] font-bold text-slate-900 leading-snug">{tpl.institutionName}</div>
                          )}
                          {showConfidentiality && (
                            <div className="text-[0.82em] font-semibold text-slate-600 leading-tight">{tpl.confidentialityLabel}</div>
                          )}
                        </div>
                        <div className="col-span-4 flex flex-col items-center justify-center text-center min-w-0">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-10 w-10 object-contain mb-0.5 bg-white border border-slate-300 p-0.5" />
                          )}
                          {showExamTitle && (
                            <h1 className="text-[1.18em] font-bold text-slate-950 leading-tight">{tpl.examTitle || exam.title}</h1>
                          )}
                        </div>
                        <div className="col-span-4 flex items-center justify-end gap-2 min-w-0">
                          {showVersionBadge && (
                            <div className={`border-2 ${toneBorderClass} bg-white px-2.5 py-1 text-[0.92em] font-bold text-slate-950 whitespace-nowrap`}>
                              {versionText}
                            </div>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {renderBalancedMetadataTable(headerBoxes, 'border-slate-700', 'bg-white')}
                    </div>
                  ) : headerLayout === 'university_senate' ? (
                    <div className={`border-t-[3px] border-b-2 border-double ${toneBorderClass} py-2 bg-white space-y-1.5`}>
                      <div className="flex items-center justify-between gap-3 border-b border-slate-300 pb-1.5 text-[0.88em]">
                        <div className="flex items-center gap-2 min-w-0">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-9 w-9 object-contain shrink-0" />
                          )}
                          <div className="min-w-0">
                            {showInstitution && (
                              <div className="font-bold text-slate-900 leading-tight">{tpl.institutionName}</div>
                            )}
                            {showConfidentiality && (
                              <div className="text-[0.9em] font-semibold text-slate-600">{tpl.confidentialityLabel}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {showVersionBadge && (
                            <span className={`border-2 ${toneBorderClass} px-2.5 py-0.5 font-bold text-slate-950 whitespace-nowrap`}>
                              {versionText}
                            </span>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {showExamTitle && (
                        <h1 className="text-center text-[1.28em] font-bold text-slate-950 tracking-tight py-0.5">
                          {tpl.examTitle || exam.title}
                        </h1>
                      )}
                      {renderBalancedMetadataTable(headerBoxes, 'border-slate-300', toneSoftBgClass)}
                    </div>
                  ) : headerLayout === 'bilingual_split_bar' ? (
                    <div className={`border ${toneBorderClass} bg-white`}>
                      <div className={`${toneBarClass} px-3 py-1 flex items-center justify-between gap-3 text-[0.88em] font-bold`}>
                        <span className="truncate">{showInstitution ? tpl.institutionName : (isRtl ? 'المؤسسة التعليمية' : 'Academic Institution')}</span>
                        <span className="truncate text-white/90">{showConfidentiality ? tpl.confidentialityLabel : (isRtl ? 'ورقة امتحان رسمية' : 'Official Examination Paper')}</span>
                      </div>
                      <div className="px-3 py-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-9 w-9 object-contain shrink-0 border border-slate-200 p-0.5" />
                          )}
                          <div className="min-w-0">
                            {showExamTitle && (
                              <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {showVersionBadge && (
                            <span className={`border ${toneBorderClass} px-2.5 py-0.5 text-[0.92em] font-bold text-slate-950 whitespace-nowrap`}>
                              {versionText}
                            </span>
                          )}
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {renderBalancedMetadataTable(headerBoxes, 'border-slate-300', toneSoftBgClass)}
                    </div>
                  ) : headerLayout === 'clean_rubric_grid' ? (
                    <div className={`border-[1.5px] ${toneBorderClass} bg-white grid grid-cols-12 items-stretch`}>
                      <div className="col-span-8 p-2.5 flex flex-col justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-10 w-10 object-contain shrink-0 border border-slate-200 p-0.5" />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            {showInstitution && <div className="text-[0.88em] font-bold text-slate-700 leading-snug">{tpl.institutionName}</div>}
                            {showExamTitle && <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>}
                            {showConfidentiality && <div className="text-[0.82em] text-slate-500">{tpl.confidentialityLabel}</div>}
                          </div>
                        </div>
                        {headerBoxes.length > 0 && (
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-slate-200 pt-1.5 text-[0.88em]">
                            {headerBoxes.map((b, idx) => (
                              <div
                                key={b.id}
                                className={`flex items-baseline gap-1.5 min-w-0 ${
                                  idx === headerBoxes.length - 1 && headerBoxes.length % 2 === 1 ? 'col-span-2' : ''
                                }`}
                              >
                                <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{b.label}:</span>
                                <span className="text-slate-800 min-w-0 break-words">{b.value || '____'}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className={`col-span-4 ${toneSoftBgClass} border-s ${toneBorderClass} p-2 flex flex-col items-center justify-center gap-1.5 text-center`}>
                        {showVersionBadge && (
                          <div className={`px-2.5 py-0.5 text-[0.88em] font-bold whitespace-nowrap ${toneBarClass}`}>
                            {versionText}
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-1 w-full border border-slate-300 bg-white px-1.5 py-1 text-[0.82em] tabular-nums">
                          <div className="border-e border-slate-200 pe-1">
                            <div className="text-slate-500">{isRtl ? 'الدرجة' : 'Marks'}</div>
                            <div className="font-bold text-slate-950">{version ? version.totalMarks : exam.totalMarks}</div>
                          </div>
                          <div className="ps-1">
                            <div className="text-slate-500">{isRtl ? 'الزمن' : 'Time'}</div>
                            <div className="font-bold text-slate-950">{exam.durationMinutes}{isRtl ? 'د' : 'm'}</div>
                          </div>
                        </div>
                        <PaperVerificationCode
                          showBarcode={showBarcode}
                          showQrCode={tpl.showQrCode}
                          barcodeStyle={barcodeStyle}
                          barcodeCode={barcodeCode}
                          squareBarcodeUrl={squareBarcodeUrl}
                          linearBarcodeUrl={linearBarcodeUrl}
                          qrUrl={qrUrl}
                          size="sm"
                        />
                      </div>
                    </div>
                  ) : headerLayout === 'sovereign_crest_bar' ? (
                    <div className={`border-[1.5px] ${toneBorderClass} bg-white`}>
                      {/* Sovereign Top Control Band */}
                      <div className={`${toneBarClass} px-3 py-1 flex items-center justify-between gap-3 text-[0.85em] font-bold tracking-wide`}>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-block w-1.5 h-3.5 bg-white/80 shrink-0" />
                          <span className="truncate">
                            {showInstitution
                              ? tpl.institutionName
                              : isRtl
                              ? 'الامتحان الرسمي المعتمد'
                              : 'OFFICIAL EXAMINATION AUTHORITY'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {showConfidentiality && (
                            <span className="text-white/90 font-semibold truncate max-w-[200px]">
                              {tpl.confidentialityLabel}
                            </span>
                          )}
                          {showConfidentiality && showVersionBadge && (
                            <span className="text-white/40">|</span>
                          )}
                          {showVersionBadge && (
                            <span className="border border-white/75 px-2 py-0.5 text-[0.92em] font-bold bg-white/10 whitespace-nowrap">
                              {versionText}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Architectural 12-Col Centerpiece + Tabular Control Dossier */}
                      <div className={`grid grid-cols-12 items-stretch ${headerBoxes.length > 0 ? 'border-b border-slate-300' : ''}`}>
                        <div className="col-span-7 px-3 py-2 flex items-center gap-3 min-w-0">
                          {tpl.logoUrl && (
                            <img
                              src={tpl.logoUrl}
                              alt={tpl.institutionName || 'Logo'}
                              referrerPolicy="no-referrer"
                              className="h-12 w-12 object-contain shrink-0 bg-white border border-slate-300 p-0.5"
                            />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            {showExamTitle && (
                              <h1 className="text-[1.22em] font-extrabold text-slate-950 leading-snug">
                                {tpl.examTitle || exam.title}
                              </h1>
                            )}
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.85em] text-slate-600 font-medium">
                              {exam.subject && <span>{exam.subject}</span>}
                              {exam.subject && exam.gradeLevel && <span className="text-slate-300">·</span>}
                              {exam.gradeLevel && <span>{exam.gradeLevel}</span>}
                            </div>
                          </div>
                        </div>

                        <div className={`col-span-5 border-s ${toneBorderClass} ${toneSoftBgClass} px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0`}>
                          <div className="grid grid-cols-2 border border-slate-400 bg-white divide-x divide-slate-300 flex-1 min-w-0 text-center tabular-nums">
                            <div className="px-1.5 py-1">
                              <div className="text-[0.75em] font-semibold text-slate-500">
                                {isRtl ? 'الدرجة الكلية' : 'TOTAL MARKS'}
                              </div>
                              <div className="text-[0.94em] font-extrabold text-slate-950">
                                {version ? version.totalMarks : exam.totalMarks}
                              </div>
                            </div>
                            <div className="px-1.5 py-1">
                              <div className="text-[0.75em] font-semibold text-slate-500">
                                {isRtl ? 'الزمن المقرر' : 'DURATION'}
                              </div>
                              <div className="text-[0.94em] font-extrabold text-slate-950">
                                {exam.durationMinutes} {isRtl ? 'د' : 'min'}
                              </div>
                            </div>
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>

                      {/* Balanced Hairline Specification Ledger */}
                      {renderBalancedMetadataTable(headerBoxes, 'border-slate-300', 'bg-white')}
                    </div>
                  ) : headerLayout === 'cambridge_editorial' ? (
                    <div className="bg-white pb-2.5 border-b-[3px] border-double border-slate-900">
                      <div className="flex items-start justify-between gap-4 border-b border-slate-300 pb-2 mb-2">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Crest" referrerPolicy="no-referrer" className="h-12 w-12 object-contain shrink-0" />
                          )}
                          <div className="min-w-0">
                            {showInstitution && (
                              <div className="text-[0.82em] uppercase tracking-[0.14em] font-bold text-slate-600">
                                {tpl.institutionName}
                              </div>
                            )}
                            {showExamTitle && (
                              <h1 className="font-exam-serif text-[1.42em] font-bold text-slate-950 leading-tight mt-0.5">
                                {tpl.examTitle || exam.title}
                              </h1>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-end border-s border-slate-300 ps-3 space-y-0.5 text-[0.82em]">
                            {showVersionBadge && (
                              <div className="font-bold text-slate-950 text-[1.06em]">{versionText}</div>
                            )}
                            <div className="font-mono text-slate-600 tabular-nums">
                              {exam.durationMinutes} {isRtl ? 'دقيقة' : 'mins'} · {version ? version.totalMarks : exam.totalMarks} {isRtl ? 'درجة' : 'marks'}
                            </div>
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                      {headerBoxes.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-[0.86em] text-slate-700">
                          {headerBoxes.map((b) => (
                            <span key={b.id} className="inline-flex items-baseline gap-1.5">
                              <span className="font-semibold text-slate-500 uppercase tracking-wide text-[0.88em]">{b.label}:</span>
                              <strong className="text-slate-950 font-bold">{b.value || '________'}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : headerLayout === 'arabic_ministry_royal' ? (
                    <div className={`border-2 ${toneBorderClass} bg-white p-2 space-y-1.5`}>
                      <div className="text-center font-exam-serif text-[1.05em] font-bold text-slate-800 border-b border-dotted border-slate-300 pb-1">
                        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                      </div>
                      <div className="grid grid-cols-12 gap-2 items-center py-0.5">
                        <div className="col-span-4 space-y-0.5 text-[0.86em] text-start min-w-0">
                          {showInstitution && <div className="font-bold text-slate-950">{tpl.institutionName}</div>}
                          {(rightBoxes.length > 0 ? rightBoxes : headerBoxes.slice(0, 2)).map((b) => (
                            <div key={b.id} className="flex items-baseline gap-1 min-w-0">
                              <span className="font-bold text-slate-700 shrink-0">{b.label}:</span>
                              <span className="text-slate-900 truncate">{b.value || '____'}</span>
                            </div>
                          ))}
                        </div>
                        <div className="col-span-4 flex flex-col items-center text-center min-w-0">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-11 w-11 object-contain mb-0.5" />
                          )}
                          {showExamTitle && (
                            <h1 className="font-exam-serif text-[1.24em] font-bold text-slate-950 leading-snug">
                              {tpl.examTitle || exam.title}
                            </h1>
                          )}
                          {showVersionBadge && (
                            <span className={`mt-1 px-3 py-0.5 text-[0.82em] font-bold border ${toneBorderClass} ${toneSoftBgClass}`}>
                              {versionText}
                            </span>
                          )}
                        </div>
                        <div className="col-span-4 flex items-center justify-end gap-2 min-w-0">
                          <div className="text-[0.86em] space-y-0.5 text-end flex-1 min-w-0">
                            {showConfidentiality && (
                              <div className="font-bold text-slate-700 underline underline-offset-2">{tpl.confidentialityLabel}</div>
                            )}
                            <div className="font-semibold text-slate-900 tabular-nums">
                              {isRtl ? `الزمن: ${exam.durationMinutes} د · الدرجة: ${version ? version.totalMarks : exam.totalMarks}` : `Time: ${exam.durationMinutes}m · Marks: ${version ? version.totalMarks : exam.totalMarks}`}
                            </div>
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                    </div>
                  ) : headerLayout === 'stem_lab_blueprint' ? (
                    <div className={`border-2 ${toneBorderClass} bg-white relative`}>
                      <div className={`${toneBarClass} px-3 py-1 flex items-center justify-between text-[0.8em] font-mono tracking-wider uppercase`}>
                        <span>{showInstitution ? tpl.institutionName : 'STEM ASSESSMENT PROTOCOL'}</span>
                        <span>{barcodeCode} · {versionText}</span>
                      </div>
                      <div className="px-3 py-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-10 w-10 object-contain border border-slate-300 p-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            {showExamTitle && (
                              <h1 className="text-[1.22em] font-extrabold text-slate-950 leading-snug">{tpl.examTitle || exam.title}</h1>
                            )}
                            {headerBoxes.length > 0 && (
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[0.84em] font-mono text-slate-700 mt-0.5">
                                {headerBoxes.map((b) => (
                                  <span key={b.id}><strong className="text-slate-950">{b.label}:</strong> {b.value || '____'}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="border-2 border-slate-900 px-2.5 py-1 text-center font-mono text-[0.82em] tabular-nums bg-slate-50">
                            <div className="font-bold text-slate-950">{version ? version.totalMarks : exam.totalMarks} PTS</div>
                            <div className="text-slate-600">{exam.durationMinutes} MIN</div>
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={tpl.showQrCode}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareBarcodeUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="sm"
                          />
                        </div>
                      </div>
                    </div>
                  ) : headerLayout === 'bilingual_dual_crest' ? (
                    <div className={`border-y-2 ${toneBorderClass} py-2 bg-white space-y-1.5`}>
                      <div className="grid grid-cols-12 items-center gap-2">
                        <div className="col-span-4 text-right text-[0.86em] min-w-0" dir="rtl">
                          <div className="font-bold text-slate-950 truncate">{tpl.institutionName}</div>
                          <div className="text-slate-600 tabular-nums">الدرجة: {version ? version.totalMarks : exam.totalMarks} · الزمن: {exam.durationMinutes} د</div>
                        </div>
                        <div className="col-span-4 flex flex-col items-center text-center min-w-0">
                          <div className="flex items-center gap-2">
                            {tpl.logoUrl && (
                              <img src={tpl.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-9 w-9 object-contain shrink-0" />
                            )}
                            <PaperVerificationCode
                              showBarcode={showBarcode}
                              showQrCode={tpl.showQrCode}
                              barcodeStyle={barcodeStyle}
                              barcodeCode={barcodeCode}
                              squareBarcodeUrl={squareBarcodeUrl}
                              linearBarcodeUrl={linearBarcodeUrl}
                              qrUrl={qrUrl}
                              size="xs"
                              showCaption={false}
                            />
                          </div>
                          {showExamTitle && (
                            <h1 className="text-[1.16em] font-extrabold text-slate-950 leading-tight mt-0.5">{tpl.examTitle || exam.title}</h1>
                          )}
                        </div>
                        <div className="col-span-4 text-left text-[0.86em] min-w-0" dir="ltr">
                          <div className="font-bold text-slate-950 truncate">{versionText}</div>
                          <div className="font-mono text-slate-600 text-[0.88em] truncate">{barcodeCode}</div>
                        </div>
                      </div>
                      {headerBoxes.length > 0 && renderBalancedMetadataTable(headerBoxes, 'border-slate-300', toneSoftBgClass)}
                    </div>
                  ) : (
                    /* Classic 3-Column Layout (Balanced Grid with Structural Vertical Dividers) */
                    (() => {
                      const effectiveRight =
                        rightBoxes.length > 0
                          ? rightBoxes
                          : leftBoxes.length === 0 && centerBoxes.length > 0
                          ? centerBoxes.slice(0, Math.ceil(centerBoxes.length / 2))
                          : [];
                      const effectiveLeft =
                        leftBoxes.length > 0
                          ? leftBoxes
                          : rightBoxes.length === 0 && centerBoxes.length > 1
                          ? centerBoxes.slice(Math.ceil(centerBoxes.length / 2))
                          : [];
                      const remainingCenter =
                        rightBoxes.length === 0 && leftBoxes.length === 0 ? [] : centerBoxes;

                      return (
                        <div className={`grid grid-cols-12 gap-0 items-stretch pb-2.5 border-b-2 ${toneBorderClass}`}>
                          <div className="col-span-4 flex flex-col justify-center gap-1 py-1 pe-2.5 border-e border-slate-300 text-[0.9em] min-w-0">
                            {effectiveRight.length > 0 ? (
                              effectiveRight.map((box) => (
                                <div key={box.id} className="flex items-baseline justify-start gap-1.5 border-b border-dotted border-slate-200 pb-0.5 last:border-b-0 min-w-0">
                                  <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{box.label}:</span>
                                  <span className="text-slate-800 min-w-0 break-words">{box.value || '________'}</span>
                                </div>
                              ))
                            ) : (
                              showConfidentiality && (
                                <div className="text-[0.92em] font-semibold text-slate-700">{tpl.confidentialityLabel}</div>
                              )
                            )}
                          </div>
                          <div className="col-span-4 px-2.5 py-0.5 text-center flex flex-col items-center justify-center min-w-0">
                            {tpl.logoUrl && (
                              <img
                                src={tpl.logoUrl}
                                alt={tpl.institutionName || 'Logo'}
                                referrerPolicy="no-referrer"
                                className="h-10 w-10 object-contain mb-1"
                              />
                            )}
                            {showInstitution && (
                              <div className="text-[0.92em] font-bold text-slate-800 leading-snug">{tpl.institutionName}</div>
                            )}
                            {showExamTitle && (
                              <h1 className="text-[1.18em] font-bold text-slate-950 leading-snug mt-0.5">
                                {tpl.examTitle || exam.title}
                              </h1>
                            )}
                            {remainingCenter.map((box) => (
                              <div key={box.id} className="text-[0.88em] text-slate-700 mt-0.5">
                                <span className="font-semibold">{box.label}:</span> {box.value}
                              </div>
                            ))}
                            {showVersionBadge && (
                              <div className={`mt-1 inline-block border ${toneBorderClass} bg-white px-2.5 py-0.5 text-[0.88em] font-bold text-slate-950 whitespace-nowrap`}>
                                {versionText}
                              </div>
                            )}
                          </div>
                          <div className="col-span-4 flex items-center justify-between gap-2 ps-2.5 border-s border-slate-300 text-[0.9em] min-w-0">
                            <div className="space-y-1 flex-1 min-w-0">
                              {showConfidentiality && (
                                <div className="font-bold text-[0.86em] text-slate-900 underline underline-offset-2">
                                  {tpl.confidentialityLabel}
                                </div>
                              )}
                              {effectiveLeft.map((box) => (
                                <div key={box.id} className="flex items-baseline justify-start gap-1.5 border-b border-dotted border-slate-200 pb-0.5 last:border-b-0 min-w-0">
                                  <span className="font-bold text-slate-900 shrink-0 whitespace-nowrap">{box.label}:</span>
                                  <span className="text-slate-800 min-w-0 break-words">{box.value || '________'}</span>
                                </div>
                              ))}
                            </div>
                            <PaperVerificationCode
                              showBarcode={showBarcode}
                              showQrCode={tpl.showQrCode}
                              barcodeStyle={barcodeStyle}
                              barcodeCode={barcodeCode}
                              squareBarcodeUrl={squareBarcodeUrl}
                              linearBarcodeUrl={linearBarcodeUrl}
                              qrUrl={qrUrl}
                              size="md"
                            />
                          </div>
                        </div>
                      );
                    })()
                  )}

                  {/* Structured Bordered Student Identity Grid */}
                  {tpl.showStudentBlock &&
                    renderStructuredStudentGrid(
                      studentFields,
                      boxCount,
                      tpl.studentBoxSize || 'large',
                      toneBorderClass,
                      toneSoftBgClass
                    )}

                  {/* Optional Instructions */}
                  {tpl.showInstructions && instructionsHtml.replace(/<[^>]+>/g, '').trim() && (
                    <div className="mt-2 border border-slate-400 px-3 py-1.5 text-[0.9em] text-slate-800">
                      <span className="font-bold text-slate-950 block mb-0.5">
                        {isRtl ? 'تعليمات هامة للطالب:' : 'Examination Instructions:'}
                      </span>
                      <SafeRichContent html={instructionsHtml} dir={isRtl ? 'rtl' : 'ltr'} />
                    </div>
                  )}

                  {/* Optional Page-1 Constants & Equations Reference Strip */}
                  {tpl.showConstantsStrip && tpl.constantsStripText?.trim() && (
                    <div className={`mt-2 border ${toneBorderClass} ${toneSoftBgClass} px-3 py-1.5 text-[0.88em] text-slate-900`}>
                      <div className="font-bold text-slate-950 mb-0.5">
                        {tpl.constantsStripTitle?.trim() ||
                          (isRtl ? 'ثوابت ومعادلات مساعدة:' : 'Reference Constants & Equations:')}
                      </div>
                      <div className="whitespace-pre-line font-mono tabular-nums leading-relaxed text-slate-800">
                        {tpl.constantsStripText}
                      </div>
                    </div>
                  )}

                  {/* Official Examiner Marks Distribution Grid on Page 1 (when in_paper & placement=top) */}
                  {marksPlacement === 'top' && examinerMarksGridNode}
                </header>
              ) : (
                /* Compact Running Header on Pages 2+ */
                <header className="mb-2.5 pb-1.5 border-b border-slate-400 flex items-center justify-between text-[0.9em] text-slate-700 gap-2">
                  <span className="font-bold text-slate-900 truncate">
                    {showExamTitle ? tpl.examTitle || exam.title : ''}
                  </span>
                  {showVersionBadge && (
                    <span className="font-bold border border-slate-700 px-2 py-0.5 text-slate-900 shrink-0">
                      {versionText}
                    </span>
                  )}
                  <span className="truncate">{showInstitution ? tpl.institutionName : ''}</span>
                </header>
              )}

              {/* Questions List on Current Sheet (1 or 2 Columns) */}
              {page.questions.length === 0 ? (
                <div className="py-16 text-center text-[1.05em] text-slate-500">
                  {isRtl
                    ? 'لم تتم إضافة أسئلة في هذا الامتحان بعد.'
                    : 'No questions added to this exam folder yet.'}
                </div>
              ) : (
                <div
                  className={
                    tpl.layoutColumns === 2
                      ? 'grid grid-cols-2 gap-x-5 gap-y-2.5 items-start'
                      : 'space-y-2.5'
                  }
                >
                  {page.questions.map(({ question: q, displayNumber }, pIdx) => {
                    const prevQ = pIdx > 0 ? page.questions[pIdx - 1].question : null;
                    const sec = q.sectionId ? sectionMap.get(q.sectionId) : undefined;
                    const showSectionBanner =
                      hasMultipleSections &&
                      sec &&
                      q.sectionId !== prevQ?.sectionId &&
                      (page.isFirstPage || pIdx > 0 || !pages[page.pageNumber - 2]?.questions.some((pq) => pq.question.sectionId === q.sectionId));

                    const sectionHeadingNode = showSectionBanner ? (
                      <div
                        className={`${tpl.layoutColumns === 2 ? 'col-span-2' : ''} mb-1 ${
                          sectionDividerStyle === 'band'
                            ? `${toneBarClass} px-3 py-1 text-[0.96em] font-bold`
                            : sectionDividerStyle === 'boxed'
                            ? `border ${toneBorderClass} ${toneSoftBgClass} px-3 py-1 text-[0.96em] font-bold text-slate-950`
                            : sectionDividerStyle === 'underline'
                            ? `border-b-2 ${toneBorderClass} pb-1 text-[0.96em] font-bold text-slate-950`
                            : 'text-[0.96em] font-bold text-slate-900 pt-1'
                        }`}
                      >
                        {sec.title}
                        {sec.instructions ? ` — ${sec.instructions}` : ''}
                      </div>
                    ) : null;

                    const hasSubQuestions = Boolean(q.subQuestions && q.subQuestions.length > 0);
                    const hasLongMcqOptions = Boolean(
                      q.options &&
                        q.options.some(
                          (o) =>
                            Boolean(o.imageUrl) ||
                            (o.textHtml || '').replace(/<[^>]+>/g, '').trim().length > 26
                        )
                    );

                    const qIsRtl =
                      q.contentDir === 'rtl'
                        ? true
                        : q.contentDir === 'ltr'
                        ? false
                        : isRtl;
                    const qDir: 'rtl' | 'ltr' = qIsRtl ? 'rtl' : 'ltr';

                    return (
                      <React.Fragment key={`${q.id}-${displayNumber}`}>
                        {sectionHeadingNode}
                        <article
                          dir={qDir}
                          style={{
                            ...(q.accentColor
                              ? { borderInlineStart: `3px solid ${q.accentColor}`, paddingInlineStart: '8px' }
                              : {}),
                            ...(q.stemBgColor
                              ? { backgroundColor: q.stemBgColor, padding: '6px 8px', borderRadius: '4px' }
                              : {}),
                            ...(q.stemTextColor ? { color: q.stemTextColor } : {}),
                          }}
                          className={`pb-1.5 border-b border-slate-200 ${
                            tpl.layoutColumns === 2 ? '' : 'last:border-b-0'
                          }`}
                        >
                        {(() => {
                          const hasGeo = Boolean(q.geometryScene);
                          const hasPhy = !hasGeo && Boolean(q.physicsScene);
                          const hasChem = !hasGeo && !hasPhy && Boolean(q.chemistryScene);
                          const hasAlg = !hasGeo && !hasPhy && !hasChem && Boolean(q.algebraScene);
                          const hasScene = hasGeo || hasPhy || hasChem || hasAlg;
                          const hasImg = !hasScene && Boolean(q.imageUrl);

                          const activePlacement = hasGeo
                            ? q.geometryPlacement
                            : hasPhy
                            ? q.physicsPlacement
                            : hasChem
                            ? q.chemistryPlacement
                            : hasAlg
                            ? q.algebraPlacement
                            : q.imagePlacement;

                          const activeScalePct = hasGeo
                            ? q.geometryScalePct
                            : hasPhy
                            ? q.physicsScalePct
                            : hasChem
                            ? q.chemistryScalePct
                            : hasAlg
                            ? q.algebraScalePct
                            : q.imageScalePct;

                          const resolvedSide = isSideMediaPlacement(activePlacement);
                          const resolvedCenter = activePlacement === 'center';
                          const sidePct =
                            typeof activeScalePct === 'number'
                              ? Math.max(18, Math.min(54, Math.round(activeScalePct * 0.55)))
                              : undefined;
                          const sideWidthCls =
                            tpl.layoutColumns === 2
                              ? 'w-[125px] shrink-0'
                              : tpl.geometryPrintSize === 'compact'
                              ? 'w-[150px] shrink-0'
                              : tpl.geometryPrintSize === 'wide'
                              ? 'w-[220px] shrink-0'
                              : 'w-[180px] shrink-0';

                          const bloomInfo = BLOOM_LABELS[q.bloomLevel];
                          const bloomLabelText = bloomInfo ? (isRtl ? bloomInfo.ar : bloomInfo.en) : '';

                          const stemHeaderNode = (
                            <div dir={qDir} className="flex items-start justify-between gap-2 flex-1 min-w-0">
                              <div className="flex items-baseline gap-2 flex-1 min-w-0 leading-snug">
                                <span className="font-bold text-slate-950 tabular-nums shrink-0 leading-snug">
                                  {formatQuestionNumber(displayNumber, tpl.questionNumberStyle, qIsRtl)}
                                </span>
                                <div
                                  className="flex-1 min-w-0 text-slate-900"
                                  style={q.stemTextColor ? { color: q.stemTextColor } : undefined}
                                >
                                  <SafeRichContent html={q.stemHtml} dir={qDir} className="leading-snug" />
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {showBloom && bloomLabelText && (
                                  <span className="text-[0.76em] font-semibold text-slate-600 border border-slate-300 px-1.5 py-0.5 rounded-xs whitespace-nowrap bg-slate-50">
                                    {bloomLabelText}
                                  </span>
                                )}
                                {!tpl.hideQuestionMarks &&
                                  (!isExternalSheet && tpl.showQuestionMarkBox ? (
                                    <span className="text-[0.88em] font-bold text-slate-900 border border-slate-700 px-2 py-0.5 rounded-xs tabular-nums whitespace-nowrap bg-slate-50">
                                      {isRtl ? `[ \u00A0\u00A0 / ${q.marks} ]` : `[Total: ${q.marks}]`}
                                    </span>
                                  ) : (
                                    <span className="text-[0.88em] font-semibold text-slate-700 border border-slate-300 px-1.5 py-0.5 rounded-xs tabular-nums whitespace-nowrap">
                                      {q.marks} {isRtl ? 'درجة' : 'pts'}
                                    </span>
                                  ))}
                              </div>
                            </div>
                          );

                          if (resolvedSide && (hasScene || hasImg)) {
                            const rowDirClass = getFlexRowOrderForPlacement(activePlacement, isRtl);
                            return (
                              <div className={`flex items-start justify-between gap-3 ${rowDirClass}`}>
                                {stemHeaderNode}
                                <div
                                  className={sidePct ? 'shrink-0' : sideWidthCls}
                                  style={sidePct ? { width: `${sidePct}%` } : undefined}
                                >
                                  {hasGeo && q.geometryScene ? (
                                    <GeometrySvgRenderer
                                      scene={q.geometryScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  ) : hasPhy && q.physicsScene ? (
                                    <PhysicsSvgRenderer
                                      scene={q.physicsScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  ) : hasChem && q.chemistryScene ? (
                                    <ChemistrySvgRenderer
                                      scene={q.chemistryScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  ) : hasAlg && q.algebraScene ? (
                                    <AlgebraSvgRenderer
                                      scene={q.algebraScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  ) : q.imageUrl ? (
                                    <img
                                      src={q.imageUrl}
                                      alt={`Question ${displayNumber} visual`}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-auto max-h-56 rounded border border-slate-300 object-contain bg-white"
                                    />
                                  ) : null}
                                </div>
                              </div>
                            );
                          }

                          const customPctWidth =
                            typeof activeScalePct === 'number'
                              ? `${Math.max(15, Math.min(100, activeScalePct))}%`
                              : undefined;
                          const alignWrapperCls = resolvedCenter
                            ? 'mt-1.5 flex justify-center'
                            : 'mt-1.5 ms-6';

                          return (
                            <>
                              {stemHeaderNode}
                              {q.geometryScene ? (
                                <div className={alignWrapperCls}>
                                  <div style={customPctWidth ? { width: customPctWidth, maxWidth: '100%' } : undefined} className={!customPctWidth ? `w-full ${geoWidthClass}` : ''}>
                                    <GeometrySvgRenderer
                                      scene={q.geometryScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  </div>
                                </div>
                              ) : q.physicsScene ? (
                                <div className={alignWrapperCls}>
                                  <div style={customPctWidth ? { width: customPctWidth, maxWidth: '100%' } : undefined} className={!customPctWidth ? `w-full ${geoWidthClass}` : ''}>
                                    <PhysicsSvgRenderer
                                      scene={q.physicsScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  </div>
                                </div>
                              ) : q.chemistryScene ? (
                                <div className={alignWrapperCls}>
                                  <div style={customPctWidth ? { width: customPctWidth, maxWidth: '100%' } : undefined} className={!customPctWidth ? `w-full ${geoWidthClass}` : ''}>
                                    <ChemistrySvgRenderer
                                      scene={q.chemistryScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  </div>
                                </div>
                              ) : q.algebraScene ? (
                                <div className={alignWrapperCls}>
                                  <div style={customPctWidth ? { width: customPctWidth, maxWidth: '100%' } : undefined} className={!customPctWidth ? `w-full ${geoWidthClass}` : ''}>
                                    <AlgebraSvgRenderer
                                      scene={q.algebraScene}
                                      className="w-full border border-slate-300 rounded-xs bg-white"
                                    />
                                  </div>
                                </div>
                              ) : q.imageUrl ? (
                                <div className={alignWrapperCls}>
                                  <img
                                    src={q.imageUrl}
                                    alt={`Question ${displayNumber} visual`}
                                    referrerPolicy="no-referrer"
                                    style={
                                      customPctWidth
                                        ? { width: customPctWidth, maxWidth: '100%', height: 'auto' }
                                        : undefined
                                    }
                                    className={`${
                                      customPctWidth
                                        ? 'max-h-[140mm]'
                                        : IMAGE_SIZE_SPECS[resolveQuestionImageSize(q.imageSize, tpl.defaultQuestionImageSize)].stemClass
                                    } rounded border border-slate-300 object-contain`}
                                  />
                                </div>
                              ) : null}
                            </>
                          );
                        })()}

                      {/* MCQ Options (with optional per-option image placement & percentage sizing) */}
                      {(q.type === 'mcq_single' || q.type === 'mcq_multi' || q.type === 'mcq_justify') && q.options && (
                        <>
                          <div
                            className={`mt-1.5 ms-6 grid gap-x-3 gap-y-1.5 ${
                              hasLongMcqOptions ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
                            }`}
                          >
                            {q.options.map((opt, oIdx) => {
                              const hasPct = typeof opt.imageScalePct === 'number';
                              const optImgClass =
                                IMAGE_SIZE_SPECS[resolveQuestionImageSize(opt.imageSize, tpl.defaultOptionImageSize)]
                                  .optionClass;
                              const optPlacement = opt.imagePlacement || 'below';
                              const optSide = optPlacement === 'right' || optPlacement === 'left';
                              const optSideDir = getFlexRowOrderForPlacement(optPlacement, isRtl);

                              return (
                                <div
                                  key={opt.id}
                                  className={`flex ${opt.imageUrl && optSide ? 'items-center' : 'items-baseline'} gap-1.5 text-[0.95em] leading-snug min-w-0`}
                                >
                                  <span className="font-bold text-slate-900 shrink-0 leading-snug">
                                    ({getOptionLabel(oIdx, exam.language)})
                                  </span>
                                  <div
                                    className={`flex-1 min-w-0 leading-snug ${
                                      opt.imageUrl && optSide
                                        ? `flex items-center justify-between gap-2 ${optSideDir}`
                                        : ''
                                    }`}
                                  >
                                    <div className="min-w-0 leading-snug">
                                      <SafeRichContent
                                        html={opt.textHtml}
                                        dir={qDir}
                                        className="uniform-option-text leading-snug"
                                      />
                                    </div>
                                    {opt.imageUrl && (
                                      <div
                                        className={
                                          optSide
                                            ? 'shrink-0'
                                            : optPlacement === 'center'
                                            ? 'mt-1 flex justify-center'
                                            : 'mt-1'
                                        }
                                        style={
                                          optSide && hasPct
                                            ? { width: `${Math.max(20, Math.min(60, Math.round(opt.imageScalePct! * 0.6)))}%` }
                                            : undefined
                                        }
                                      >
                                        <img
                                          src={opt.imageUrl}
                                          alt={`Option ${oIdx + 1}`}
                                          referrerPolicy="no-referrer"
                                          style={
                                            !optSide && hasPct
                                              ? { width: `${resolveMediaScalePct(opt.imageScalePct, opt.imageSize, tpl.defaultOptionImageSize)}%`, maxWidth: '100%', height: 'auto' }
                                              : undefined
                                          }
                                          className={`${
                                            hasPct
                                              ? optSide
                                                ? 'w-full h-auto max-h-28'
                                                : 'max-h-48'
                                              : optImgClass
                                          } rounded border border-slate-300 object-contain`}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {q.type === 'mcq_justify' && !isExternalSheet && (
                            <div className="mt-1.5 ms-6 text-[0.88em] text-slate-700 border-b border-dotted border-slate-400 pb-0.5">
                              {isRtl ? 'التعليل / التفسير:' : 'Justification / Reason:'}
                            </div>
                          )}
                        </>
                      )}

                      {/* Word Bank Box (for Word Bank / Cloze Passage) */}
                      {(q.type === 'word_bank_fill' || q.type === 'cloze_passage') &&
                        q.wordBankWords &&
                        q.wordBankWords.length > 0 && (
                          <div className="mt-1.5 ms-6 border border-slate-700 rounded-xs px-3 py-1 bg-slate-50 text-center text-[0.9em] font-bold text-slate-900">
                            ( {q.wordBankWords.join('   |   ')} )
                          </div>
                        )}

                      {/* True / False (+ optional Justification line) */}
                      {(q.type === 'true_false' || q.type === 'true_false_justify') && (
                        <div className="mt-1 ms-6 space-y-1 text-[0.95em]">
                          <div className="flex items-center gap-6">
                            <span>( &nbsp; ) {isRtl ? 'صح' : 'True'}</span>
                            <span>( &nbsp; ) {isRtl ? 'خطأ' : 'False'}</span>
                          </div>
                          {q.type === 'true_false_justify' && !isExternalSheet && (
                            <div className="text-[0.88em] text-slate-700 border-b border-dotted border-slate-400 pb-0.5">
                              {isRtl ? 'التعليل / التصويب:' : 'Justification / Correction:'}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Scientific Term Box */}
                      {q.type === 'scientific_term' && !isExternalSheet && (
                        <div className="mt-1.5 ms-6 text-[0.9em] font-semibold text-slate-800">
                          [ ................................................................................ ]
                        </div>
                      )}

                      {/* Error Correction / Find Mistake Line */}
                      {(q.type === 'error_correction' || q.type === 'find_mistake') && !isExternalSheet && (
                        <div className="mt-1.5 ms-6 text-[0.9em] font-semibold text-slate-800">
                          {isRtl
                            ? 'التصويب الصحيح: ................................................................'
                            : 'Correction: ................................................................'}
                        </div>
                      )}

                      {/* Cause & Effect / Rewrite Prompt Line */}
                      {(q.type === 'cause_effect' || q.type === 'rewrite_transform' || q.type === 'sentence_combining' || q.type === 'punctuation_fix') &&
                        !isExternalSheet &&
                        !(q.answerSpaceLines && q.answerSpaceLines > 0) &&
                        tpl.answerLinesMode !== 'generous_lined' && (
                          <div className="mt-1.5 ms-6 space-y-1.5">
                            <div className="border-b border-dotted border-slate-400 h-4" />
                            <div className="border-b border-dotted border-slate-400 h-4" />
                          </div>
                        )}

                      {/* Situation Response Card */}
                      {q.type === 'situation_response' && !isExternalSheet && (
                        <div className="mt-1.5 ms-6 p-2 border border-slate-300 bg-slate-50/60 space-y-1.5 text-[0.9em]">
                          <div className="font-bold text-slate-700">
                            {isRtl ? 'الرد المناسب في هذا الموقف:' : 'Your appropriate response:'}
                          </div>
                          <div className="border-b border-dotted border-slate-500 h-4" />
                          <div className="border-b border-dotted border-slate-500 h-4" />
                        </div>
                      )}

                      {/* Bidirectional Translation Answer Scaffold (supports Arabic <-> English flip cleanly) */}
                      {q.type === 'translation' && !isExternalSheet && (() => {
                        const tDir = q.translationDirection || 'auto';
                        const isEnToAr = tDir === 'en_to_ar' || (tDir === 'auto' && !isRtl);
                        const ansDir: 'rtl' | 'ltr' = isEnToAr ? 'rtl' : 'ltr';
                        const ansLabel = isEnToAr
                          ? 'الترجمة إلى العربية:'
                          : 'Translation into English:';
                        return (
                          <div
                            dir={ansDir}
                            className="translation-item mt-1.5 ms-6 border border-slate-300 bg-slate-50/40 px-2.5 py-2 space-y-1.5 text-[0.88em]"
                          >
                            <div className="font-bold text-slate-700 flex items-center justify-between">
                              <span>{ansLabel}</span>
                              <span dir="ltr" className="text-[0.82em] font-mono text-slate-400 uppercase">
                                {isEnToAr ? 'EN → AR' : 'AR → EN'}
                              </span>
                            </div>
                            <div className="border-b border-dotted border-slate-500 h-4" />
                            <div className="border-b border-dotted border-slate-500 h-4" />
                          </div>
                        );
                      })()}

                      {/* Venn Contrast Diagram (2-circle SVG) */}
                      {q.type === 'venn_diagram' && !isExternalSheet && (
                        <div className="mt-2 ms-6 flex justify-center">
                          <svg viewBox="0 0 420 150" className="w-full max-w-[380px] h-auto border border-slate-200 bg-white">
                            <circle cx="155" cy="78" r="58" fill="rgba(59,130,246,0.06)" stroke="#0f172a" strokeWidth="1.5" />
                            <circle cx="265" cy="78" r="58" fill="rgba(16,185,129,0.06)" stroke="#0f172a" strokeWidth="1.5" />
                            <text x="122" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                              {q.vennLabels?.left || (isRtl ? 'المفهوم الأول' : 'Concept A')}
                            </text>
                            <text x="210" y="20" textAnchor="middle" fontSize="10" fontWeight="700" fill="#334155">
                              {q.vennLabels?.middle || (isRtl ? 'أوجه التشابه' : 'Both')}
                            </text>
                            <text x="298" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                              {q.vennLabels?.right || (isRtl ? 'المفهوم الثاني' : 'Concept B')}
                            </text>
                          </svg>
                        </div>
                      )}

                      {/* Historical / Process Timeline SVG */}
                      {q.type === 'timeline_order' && !isExternalSheet && (() => {
                        const steps = Math.max(3, Math.min(6, q.timelineCount || 4));
                        const gap = 360 / steps;
                        return (
                          <div className="mt-2 ms-6 flex justify-center">
                            <svg viewBox="0 0 420 82" className="w-full max-w-[420px] h-auto border border-slate-200 bg-white">
                              <line x1="22" y1="42" x2="394" y2="42" stroke="#0f172a" strokeWidth="2" />
                              <polygon points="394,37 406,42 394,47" fill="#0f172a" />
                              {Array.from({ length: steps }).map((_, idx) => {
                                const cx = 48 + idx * gap;
                                return (
                                  <g key={idx}>
                                    <circle cx={cx} cy="42" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
                                    <rect x={cx - 26} y="10" width="52" height="20" rx="2" fill="#f8fafc" stroke="#64748b" strokeDasharray="2 2" />
                                    <rect x={cx - 26} y="54" width="52" height="20" rx="2" fill="#f8fafc" stroke="#64748b" strokeDasharray="2 2" />
                                    <text x={cx} y="24" textAnchor="middle" fontSize="9" fill="#475569">{idx + 1}</text>
                                  </g>
                                );
                              })}
                            </svg>
                          </div>
                        );
                      })()}

                      {/* Formal Geometry Proof Scaffold (Given / To Prove / Proof) */}
                      {q.type === 'proof_geometry' &&
                        !isExternalSheet &&
                        !(q.answerSpaceLines && q.answerSpaceLines > 0) && (
                          <div className="mt-1.5 ms-6 space-y-1.5 text-[0.9em] text-slate-800">
                            <div className="border-b border-dotted border-slate-400 pb-0.5">
                              <span className="font-bold">{isRtl ? 'المعطيات:' : 'Given:'}</span>
                            </div>
                            <div className="border-b border-dotted border-slate-400 pb-0.5">
                              <span className="font-bold">{isRtl ? 'المطلوب إثباته:' : 'To Prove:'}</span>
                            </div>
                            <div className="border-b border-dotted border-slate-400 pb-0.5">
                              <span className="font-bold">{isRtl ? 'البرهان:' : 'Proof:'}</span>
                            </div>
                            <div className="border-b border-dotted border-slate-400 h-4" />
                            <div className="border-b border-dotted border-slate-400 h-4" />
                          </div>
                        )}

                      {/* Numbered Map / Diagram Callouts */}
                      {(q.type === 'map_chart_label' || q.type === 'diagram_label') &&
                        q.calloutCount &&
                        q.calloutCount > 0 &&
                        !isExternalSheet && (
                          <div className="mt-1.5 ms-6 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[0.9em] text-slate-900">
                            {Array.from({ length: q.calloutCount }).map((_, cIdx) => (
                              <div key={cIdx} className="flex items-end gap-1.5">
                                <span className="font-bold tabular-nums">({cIdx + 1})</span>
                                <span className="flex-1 border-b border-dotted border-slate-500 h-3" />
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Matching Pairs */}
                      {q.type === 'matching' && q.matchingPairs && q.matchingPairs.length > 0 && (
                        <div className="mt-1.5 ms-6 grid grid-cols-2 gap-4 text-[0.92em] border border-slate-300 p-2">
                          <div className="space-y-1">
                            <div className="font-bold border-b border-slate-300 pb-0.5">
                              {isRtl ? 'العمود (أ)' : 'Column A'}
                            </div>
                            {q.matchingPairs.map((p, idx) => (
                              <div key={p.id} className="flex items-baseline gap-1.5 leading-snug">
                                <span className="font-bold tabular-nums shrink-0 leading-snug">{idx + 1}.</span>
                                <SafeRichContent html={p.promptHtml} dir={isRtl ? 'rtl' : 'ltr'} className="uniform-option-text leading-snug min-w-0" />
                              </div>
                            ))}
                          </div>
                          <div className="space-y-1">
                            <div className="font-bold border-b border-slate-300 pb-0.5">
                              {isRtl ? 'العمود (ب)' : 'Column B'}
                            </div>
                            {q.matchingPairs.map((p, idx) => (
                              <div key={p.id} className="flex items-baseline gap-1.5 leading-snug">
                                <span className="font-bold shrink-0 leading-snug">({getOptionLabel(idx, exam.language)})</span>
                                <SafeRichContent html={p.matchHtml} dir={isRtl ? 'rtl' : 'ltr'} className="uniform-option-text leading-snug min-w-0" />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Ordering */}
                      {q.type === 'ordering' && q.orderingItems && q.orderingItems.length > 0 && (
                        <div className="mt-1.5 ms-6 flex flex-wrap gap-2 text-[0.9em]">
                          {q.orderingItems.map((item, idx) => (
                            <span key={idx} className="border border-slate-400 px-2 py-0.5 rounded-xs">
                              {item}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Classification */}
                      {q.type === 'classification' && q.classificationItems && q.classificationItems.length > 0 && (
                        <div className="mt-1.5 ms-6 text-[0.9em]">
                          <div className="flex flex-wrap gap-2 mb-1.5">
                            {q.classificationItems.map((ci) => (
                              <span key={ci.id} className="border border-slate-400 px-2 py-0.5">
                                <SafeRichContent html={ci.itemHtml} dir={isRtl ? 'rtl' : 'ltr'} />
                              </span>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {Array.from(new Set(q.classificationItems.map((c) => c.category))).map((cat) => (
                              <div key={cat} className="border border-slate-500 p-1.5 min-h-[36px]">
                                <div className="font-bold border-b border-slate-300 pb-0.5">{cat}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Reading Passage / Case Study Sub-questions */}
                      {hasSubQuestions && q.subQuestions && (
                        <div className="mt-2 ms-6 space-y-2.5 border-s-2 border-slate-300 ps-3">
                          {q.subQuestions.map((sq, sIdx) => (
                            <div key={sq.id} className="text-[0.95em] space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-baseline gap-1.5 flex-1 leading-snug min-w-0">
                                  <span className="font-bold tabular-nums shrink-0 leading-snug">{displayNumber}.{sIdx + 1})</span>
                                  <SafeRichContent html={sq.stemHtml} dir={qDir} className="leading-snug min-w-0" />
                                </div>
                                {!tpl.hideQuestionMarks && (
                                  <span className="text-[0.88em] text-slate-600 tabular-nums shrink-0">
                                    [{sq.marks}]
                                  </span>
                                )}
                              </div>

                              {(sq.type === 'word_bank_fill' || sq.type === 'cloze_passage') &&
                                sq.wordBankWords &&
                                sq.wordBankWords.length > 0 && (
                                  <div className="ms-4 border border-slate-700 rounded-xs px-2.5 py-1 bg-slate-50 text-center text-[0.9em] font-bold text-slate-900">
                                    ( {sq.wordBankWords.join('   |   ')} )
                                  </div>
                                )}

                              {sq.options && sq.options.length > 0 && (
                                <div className="mt-1 ms-4 grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5 text-[0.94em] leading-snug">
                                  {sq.options.map((opt, oIdx) => (
                                    <div key={opt.id} className="flex items-baseline gap-1.5 leading-snug min-w-0">
                                      <span className="font-bold text-slate-900 shrink-0 leading-snug">({getOptionLabel(oIdx, exam.language)})</span>
                                      <SafeRichContent html={opt.textHtml} dir={qDir} className="uniform-option-text leading-snug min-w-0" />
                                    </div>
                                  ))}
                                </div>
                              )}

                              {sq.type === 'mcq_justify' && !isExternalSheet && (
                                <div className="mt-1 ms-4 text-[0.84em] text-slate-700 border-b border-dotted border-slate-400 pb-0.5">
                                  {isRtl ? 'التعليل / التفسير:' : 'Justification / Reason:'}
                                </div>
                              )}

                              {(sq.type === 'true_false' || sq.type === 'true_false_justify') && (
                                <div className="ms-4 space-y-1 text-[0.94em]">
                                  <div className="flex items-center gap-6">
                                    <span>( &nbsp; ) {isRtl ? 'صح' : 'True'}</span>
                                    <span>( &nbsp; ) {isRtl ? 'خطأ' : 'False'}</span>
                                  </div>
                                  {sq.type === 'true_false_justify' && !isExternalSheet && (
                                    <div className="text-[0.84em] text-slate-700 border-b border-dotted border-slate-400 pb-0.5">
                                      {isRtl ? 'التعليل / التصويب:' : 'Justification / Correction:'}
                                    </div>
                                  )}
                                </div>
                              )}

                              {sq.type === 'matching' && sq.matchingPairs && sq.matchingPairs.length > 0 && (
                                <div className="ms-4 grid grid-cols-2 gap-3 text-[0.92em] border border-slate-300 p-2 bg-white">
                                  <div className="space-y-0.5">
                                    <div className="font-bold border-b border-slate-300 pb-0.5">
                                      {isRtl ? 'العمود (أ)' : 'Column A'}
                                    </div>
                                    {sq.matchingPairs.map((mp, mIdx) => (
                                      <div key={mp.id} className="flex items-baseline gap-1.5 leading-snug">
                                        <span className="font-bold tabular-nums shrink-0 leading-snug">{mIdx + 1}.</span>
                                        <SafeRichContent html={mp.promptHtml} dir={isRtl ? 'rtl' : 'ltr'} className="uniform-option-text leading-snug min-w-0" />
                                      </div>
                                    ))}
                                  </div>
                                  <div className="space-y-0.5">
                                    <div className="font-bold border-b border-slate-300 pb-0.5">
                                      {isRtl ? 'العمود (ب)' : 'Column B'}
                                    </div>
                                    {sq.matchingPairs.map((mp, mIdx) => (
                                      <div key={mp.id} className="flex items-baseline gap-1.5 leading-snug">
                                        <span className="font-bold shrink-0 leading-snug">({getOptionLabel(mIdx, exam.language)})</span>
                                        <SafeRichContent html={mp.matchHtml} dir={isRtl ? 'rtl' : 'ltr'} className="uniform-option-text leading-snug min-w-0" />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {sq.type === 'ordering' && sq.orderingItems && sq.orderingItems.length > 0 && (
                                <div className="ms-4 flex flex-wrap gap-1.5 text-[0.9em]">
                                  {sq.orderingItems.map((it, oIdx) => (
                                    <span key={oIdx} className="border border-slate-400 px-2 py-0.5 rounded-xs">
                                      {it}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {sq.type === 'classification' && sq.classificationItems && sq.classificationItems.length > 0 && (
                                <div className="ms-4 space-y-1.5 text-[0.9em]">
                                  <div className="flex flex-wrap gap-1.5">
                                    {sq.classificationItems.map((ci) => (
                                      <span key={ci.id} className="border border-slate-400 px-2 py-0.5">
                                        <SafeRichContent html={ci.itemHtml} dir={isRtl ? 'rtl' : 'ltr'} />
                                      </span>
                                    ))}
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    {Array.from(new Set(sq.classificationItems.map((c) => c.category))).map((cat) => (
                                      <div key={cat} className="border border-slate-500 p-1 min-h-[28px]">
                                        <div className="font-bold border-b border-slate-300 pb-0.5">{cat}</div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {!isExternalSheet && sq.answerSpaceLines && sq.answerSpaceLines > 0 && (
                                <div className="ms-4 space-y-1.5 pt-0.5">
                                  {Array.from({ length: sq.answerSpaceLines }).map((_, lineIdx) => (
                                    <div key={lineIdx} className="border-b border-dotted border-slate-400 h-3.5" />
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Essay Writing Lines (in_paper mode only) */}
                      {!isExternalSheet &&
                        (q.answerSpaceLines && q.answerSpaceLines > 0 ? (
                          <div className="mt-1.5 ms-6 space-y-1.5">
                            {Array.from({ length: q.answerSpaceLines }).map((_, lineIdx) => (
                              <div key={lineIdx} className="border-b border-dotted border-slate-400 h-4" />
                            ))}
                          </div>
                        ) : tpl.answerLinesMode === 'generous_lined' &&
                          !hasSubQuestions &&
                          ![
                            'mcq_single',
                            'mcq_multi',
                            'mcq_justify',
                            'true_false',
                            'true_false_justify',
                            'assertion_reason',
                            'scientific_term',
                            'error_correction',
                            'find_mistake',
                            'table_completion',
                            'regular_table',
                            'graph_plot',
                          ].includes(q.type) ? (
                          <div className="mt-1.5 ms-6 space-y-1.5">
                            {Array.from({ length: 3 }).map((_, lineIdx) => (
                              <div key={lineIdx} className="border-b border-solid border-slate-300 h-4" />
                            ))}
                          </div>
                        ) : null)}

                      {/* Drawing / Diagram / Graph Grid Workspace (in_paper mode only) */}
                      {!isExternalSheet &&
                        (q.drawingBoxHeightMm && q.drawingBoxHeightMm > 0 ? (
                          <div
                            className="mt-1.5 ms-6 border border-dashed border-slate-500 flex items-center justify-center text-[0.86em] text-slate-400"
                            style={{ height: `${q.drawingBoxHeightMm}mm` }}
                          >
                            {isRtl ? 'مساحة مخصصة للرسم / الحل البياني' : 'Drawing / Diagram Workspace'}
                          </div>
                        ) : (tpl.answerLinesMode === 'grid_graph' || q.type === 'graph_plot') &&
                          !hasSubQuestions &&
                          ![
                            'mcq_single',
                            'mcq_multi',
                            'mcq_justify',
                            'true_false',
                            'true_false_justify',
                            'assertion_reason',
                            'scientific_term',
                            'error_correction',
                            'find_mistake',
                          ].includes(q.type) ? (
                          <div
                            className="mt-2 ms-6 border border-slate-600 h-24 relative"
                            style={{
                              backgroundImage:
                                'linear-gradient(to right, rgba(148,163,184,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.28) 1px, transparent 1px)',
                              backgroundSize: '5mm 5mm',
                            }}
                          >
                            <span className="absolute top-1 end-2 text-[0.74em] text-slate-500 bg-white/80 px-1">
                              {isRtl ? 'شبكة الحل العملي / الرسم البياني' : 'Lab / Graph Grid'}
                            </span>
                          </div>
                        ) : null)}

                      {/* Oral & Performance Rubric Table (in_paper mode only) */}
                      {!isExternalSheet && tpl.answerLinesMode === 'rubric_table' && (
                        <div className="mt-2 ms-6">
                          <table className="w-full border-collapse text-[0.82em]">
                            <thead>
                              <tr className="bg-slate-100 text-slate-800">
                                <th className="border border-slate-400 px-2 py-0.5 text-start">
                                  {isRtl ? 'معيار التقييم' : 'Criterion'}
                                </th>
                                <th className="border border-slate-400 px-2 py-0.5 text-center w-24">
                                  {isRtl ? 'المستوى / الملاحظة' : 'Rating'}
                                </th>
                                <th className="border border-slate-400 px-2 py-0.5 text-center w-16">
                                  {isRtl ? 'الدرجة' : 'Score'}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="border border-slate-300 px-2 py-1">
                                  {isRtl ? 'دقة الإجابة والاستيعاب' : 'Accuracy & Comprehension'}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 text-center text-slate-400">
                                  {isRtl ? 'ممتاز / جيد / ضعيف' : 'E / G / N'}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 text-center">____</td>
                              </tr>
                              <tr>
                                <td className="border border-slate-300 px-2 py-1">
                                  {isRtl ? 'سلامة النطق والتعبير' : 'Fluency & Delivery'}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 text-center text-slate-400">
                                  {isRtl ? 'ممتاز / جيد / ضعيف' : 'E / G / N'}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 text-center">____</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}
                        </article>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
              {/* Closing End-of-Questions Banner on Final Page Only */}
              {page.pageNumber === totalPages &&
                activeQuestions.length > 0 &&
                tpl.showClosingWishesOnLastPage !== false && (
                  <div className="mt-4 pt-2 border-t border-dashed border-slate-300 text-center text-[0.9em] font-bold text-slate-800 tracking-wide">
                    ❖{' '}
                    {tpl.closingWishesText?.trim() ||
                      (/(تمني|توفيق|نجاح|wish|success|luck)/i.test(tpl.footerCenter || '')
                        ? isRtl
                          ? 'انتهت الأسئلة'
                          : 'End of Examination Questions'
                        : isRtl
                        ? 'انتهت الأسئلة — مع أطيب التمنيات بالنجاح والتوفيق'
                        : 'End of Questions — Best Wishes for Success')}{' '}
                    ❖
                  </div>
                )}
            </div>

            {/* Bottom Examiner Marks Grid when configured at bottom of last page */}
            {marksPlacement === 'bottom' && page.pageNumber === totalPages && examinerMarksGridNode}

            {/* Compact Two-Up Cut Line Indicator */}
            {isCompactTwoUp && (
              <div className="my-2 border-t-2 border-dashed border-slate-500 pt-1 text-center text-[0.82em] font-bold text-slate-500">
                {isRtl
                  ? '✂ ─────────── خط القص (نسخة اختبار سريعة موفرة للورق) ─────────── ✂'
                  : '✂ ─────────── Cut Line (Paper-Saving Compact Quiz Edition) ─────────── ✂'}
              </div>
            )}

            {/* Smart Official Footer: Structured 3-Zone Grid with Clear Dividers */}
            {(() => {
              const isLastPage = page.pageNumber === totalPages;
              const lastPageOnly = tpl.showFooterSignaturesOnLastPageOnly !== false;
              const showFullFooter = lastPageOnly ? isLastPage : true;
              return (
                <footer className={`mt-3 pt-2 border-t-[1.5px] ${toneBorderClass} grid grid-cols-3 items-center gap-2 text-[0.82em] text-slate-700`}>
                  {showFullFooter ? (
                    <>
                      <div className="text-start font-medium text-slate-800 truncate">
                        {tpl.footerRight}
                      </div>
                      <div className="text-center border-x border-slate-300 px-2 font-bold text-slate-950 tabular-nums">
                        {tpl.footerCenter ? `${tpl.footerCenter} · ` : ''}
                        {formatPageNumber(page.pageNumber, totalPages, tpl.pageNumberStyle, exam.language)}
                      </div>
                      <div className="text-end flex items-center justify-end gap-1.5 min-w-0">
                        <span className="truncate font-medium text-slate-800">{tpl.footerLeft}</span>
                        {tpl.sealedExamMode && (
                          <span className="text-[0.75em] font-bold uppercase tracking-wide border border-slate-800 px-1.5 py-0.5 text-slate-900 shrink-0 whitespace-nowrap">
                            {isRtl ? 'نسخة سرية مغلقة' : 'SEALED EXAM'}
                          </span>
                        )}
                        {isProtected && (
                          <span className="font-mono text-[0.75em] text-slate-600 border border-slate-300 px-1 rounded tabular-nums shrink-0">
                            {forensicFingerprint}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-start text-slate-600 font-medium truncate">
                        {tpl.examTitle || exam.title}
                        {showVersionBadge ? ` · ${versionText}` : ''}
                      </div>
                      <div className="text-center border-x border-slate-300 px-2 font-bold text-slate-950 tabular-nums">
                        {formatPageNumber(page.pageNumber, totalPages, tpl.pageNumberStyle, exam.language)}
                      </div>
                      <div className="text-end flex items-center justify-end gap-1.5 min-w-0">
                        <span className="font-semibold text-slate-700 whitespace-nowrap">
                          {isRtl ? 'يتبع في الصفحة التالية ◄' : 'Continued on next page ►'}
                        </span>
                        {isProtected && (
                          <span className="font-mono text-[0.75em] text-slate-600 border border-slate-300 px-1 rounded tabular-nums shrink-0">
                            {forensicFingerprint}
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </footer>
              );
            })()}
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}

/**
 * Separate Printable Official Answer Key Booklet per Version (Multi-Page Safe).
 */
export function A4AnswerKeyRenderer({
  exam,
  version,
}: {
  exam: ExamFolder;
  version: ExamVersion;
}) {
  const isRtl = exam.language === 'ar';
  const tpl = exam.template;
  const fontClass =
    tpl.fontFamily === 'amiri'
      ? 'font-exam-serif'
      : tpl.fontFamily === 'plus_jakarta'
      ? 'font-sans'
      : '';
  const isProtected = Boolean(tpl.antiCopyProtection || tpl.sealedExamMode);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const effectiveScale = useAutoFitA4Scale(stageRef);
  const showBarcode = tpl.showBarcode !== false;
  const barcodeStyle = tpl.barcodeStyle || 'square';
  const barcodeCode = buildExamBarcodeCode(exam.id, version.versionLabel, version.seed, tpl.barcodeCustomLabel);
  const barcodeUrl =
    showBarcode && barcodeStyle === 'linear'
      ? generateCode128SvgDataUrl(barcodeCode, { barHeight: 20, showText: true })
      : showBarcode
      ? generateSquareBarcodeSvgDataUrl(
          JSON.stringify({ type: 'KEY', examId: exam.id, form: version.versionLabel, seed: version.seed, bc: barcodeCode })
        )
      : '';
  const rawAnswerKeyList = Array.isArray(version.answerKey) ? version.answerKey : [];
  const versionQuestions = Array.isArray(version.questions) ? version.questions : [];
  const answerKeyList = rawAnswerKeyList.map((entry) => {
    const matchedQ =
      versionQuestions.find((q) => q.id === entry.questionId) ||
      versionQuestions[entry.questionNumber - 1];
    let correctLabel = entry.correctLabel;
    let modelAnswerHtml = entry.modelAnswerHtml;

    if (
      matchedQ &&
      (matchedQ.type === 'mcq_single' || matchedQ.type === 'mcq_multi' || matchedQ.type === 'mcq_justify') &&
      matchedQ.options &&
      matchedQ.options.length > 0
    ) {
      const synced = buildSyncedMcqModelAnswerHtml(matchedQ.options, exam.language, {
        type: matchedQ.type,
        existingModelAnswerHtml: entry.modelAnswerHtml,
      });
      if (synced) {
        correctLabel = synced.correctLabel;
        modelAnswerHtml = synced.modelAnswerHtml;
      }
    }

    const subAnswers = entry.subAnswers?.map((sa, sIdx) => {
      const matchedSq = matchedQ?.subQuestions?.[sIdx];
      if (
        matchedSq &&
        (matchedSq.type === 'mcq_single' || matchedSq.type === 'mcq_multi' || matchedSq.type === 'mcq_justify') &&
        matchedSq.options &&
        matchedSq.options.length > 0
      ) {
        const subSynced = buildSyncedMcqModelAnswerHtml(matchedSq.options, exam.language, {
          type: matchedSq.type,
          existingModelAnswerHtml: sa.modelAnswerHtml,
          asPlainInline: true,
        });
        if (subSynced) {
          return {
            ...sa,
            correctLabel: subSynced.correctLabel,
            modelAnswerHtml: subSynced.modelAnswerHtml,
          };
        }
      }
      return sa;
    });

    return {
      ...entry,
      correctLabel,
      modelAnswerHtml,
      subAnswers,
    };
  });

  // Paginate answer key entries by accurate millimetre height estimation so zero rows clip or shift
  const akFontPt = tpl.fontSizePt || 14;
  const akFontScale = Math.max(0.8, Math.min(1.55, akFontPt / 11));
  const pages: Array<{ entries: typeof answerKeyList; pageNumber: number }> = [];
  let currentEntries: typeof answerKeyList = [];
  let currentHeightMm = 0;
  const maxBodyMmFirstPage = 198;
  const maxBodyMmNextPage = 222;

  answerKeyList.forEach((entry) => {
    const cleanAns = (entry.modelAnswerHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const cleanRub = (entry.rubricHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const charsPerLine = Math.max(32, Math.round(74 / akFontScale));
    const ansLines = Math.max(1, Math.ceil(cleanAns.length / charsPerLine));
    const rubLines = cleanRub ? Math.max(1, Math.ceil(cleanRub.length / charsPerLine)) : 0;
    const subCount = entry.subAnswers?.length || 0;
    const estMm =
      5.2 +
      ansLines * (5.1 * akFontScale) +
      (rubLines > 0 ? 2.5 + rubLines * (4.6 * akFontScale) : 0) +
      subCount * (5.4 * akFontScale);
    const cap = pages.length === 0 ? maxBodyMmFirstPage : maxBodyMmNextPage;
    if (currentEntries.length > 0 && currentHeightMm + estMm > cap) {
      pages.push({ entries: currentEntries, pageNumber: pages.length + 1 });
      currentEntries = [entry];
      currentHeightMm = estMm;
    } else {
      currentEntries.push(entry);
      currentHeightMm += estMm;
    }
  });
  if (currentEntries.length > 0 || pages.length === 0) {
    pages.push({ entries: currentEntries, pageNumber: pages.length + 1 });
  }
  const totalPages = pages.length;
  const akMarksSum = answerKeyList.reduce((acc, e) => acc + (Number(e.marks) || 0), 0);
  const hasMarksMismatch = Math.abs(akMarksSum - (Number(exam.totalMarks) || 0)) > 0.01;

  return (
    <div ref={stageRef} className="a4-stage w-full min-w-0 flex flex-col items-center">
      {hasMarksMismatch && (
        <div className="no-print mb-3 px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold max-w-[210mm] w-full">
          {isRtl
            ? `تنبيه مزامنة الدرجات: مجموع درجات الأسئلة (${akMarksSum}) يختلف عن الدرجة الكلية للامتحان (${exam.totalMarks}).`
            : `Marks mismatch warning: Sum of questions (${akMarksSum}) differs from exam total marks (${exam.totalMarks}).`}
        </div>
      )}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`print-container flex flex-col items-center gap-6 ${isProtected ? 'select-none' : ''}`}
        style={effectiveScale < 0.995 ? { zoom: effectiveScale } : undefined}
        onCopy={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onCut={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onDragStart={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onContextMenu={(e) => {
          if (isProtected) e.preventDefault();
        }}
      >
        {pages.map((pg) => (
          <div
            key={pg.pageNumber}
            data-a4-page="true"
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`a4-paper shadow-lg border border-slate-200 flex flex-col justify-between p-[11mm] ${fontClass}`}
            style={{ fontSize: `${akFontPt}pt` }}
          >
            <div className={`flex-1 flex flex-col justify-between ${getBorderWrapperClasses(tpl.borderStyle)}`}>
              <div>
                {pg.pageNumber === 1 ? (
                  <header className="pb-2 mb-2.5 border-b-2 border-slate-900 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      {tpl.showInstitutionName !== false && tpl.institutionName && (
                        <div className="text-[0.84em] font-bold text-slate-600">{tpl.institutionName}</div>
                      )}
                      <h2 className="text-[1.2em] font-bold text-slate-950">
                        {isRtl ? 'نموذج الإجابة الرسمي ومعايير التصحيح' : 'Official Answer Key & Grading Rubric'}
                      </h2>
                      <div className="text-[0.86em] text-slate-700 mt-0.5">{tpl.examTitle || exam.title}</div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-end">
                        <div className="inline-block border-2 border-slate-900 px-3 py-0.5 font-bold text-[0.95em] text-slate-950">
                          {isRtl ? `نموذج (${version.versionLabel})` : `Form (${version.versionLabel})`}
                        </div>
                        <div className="text-[0.76em] font-mono text-slate-600 mt-1 tabular-nums">
                          {barcodeCode} · Seed #{version.seed}
                        </div>
                        <div className="text-[0.78em] font-semibold text-slate-700 tabular-nums">
                          {isRtl ? `إجمالي الدرجات: ${akMarksSum} · ${answerKeyList.length} سؤال` : `Total: ${akMarksSum} marks · ${answerKeyList.length} Qs`}
                        </div>
                      </div>
                      {showBarcode && barcodeUrl && (
                        barcodeStyle === 'linear' ? (
                          <img src={barcodeUrl} alt={barcodeCode} className="h-8 w-auto max-w-[140px] object-contain bg-white border border-slate-300 px-1 py-0.5" />
                        ) : (
                          <div className="inline-flex flex-col items-center bg-white border border-slate-300 p-0.5 rounded-[2px]">
                            <img src={barcodeUrl} alt={barcodeCode} className="w-11 h-11 block aspect-square object-contain" />
                            <span dir="ltr" className="font-mono text-[6.5px] leading-tight text-slate-800 mt-0.5 tabular-nums">{barcodeCode}</span>
                          </div>
                        )
                      )}
                    </div>
                  </header>
                ) : (
                  <header className="pb-1.5 mb-2.5 border-b border-slate-400 flex items-center justify-between text-[0.82em] text-slate-700">
                    <span className="font-bold">
                      {isRtl ? `تابع نموذج الإجابة — نموذج (${version.versionLabel})` : `Answer Key Cont. — Form (${version.versionLabel})`}
                    </span>
                    <span dir="ltr" className="font-mono text-[0.88em] text-slate-500">{barcodeCode} · Seed #{version.seed}</span>
                    <span className="tabular-nums">{tpl.examTitle || exam.title}</span>
                  </header>
                )}

                <table className="w-full border-collapse text-[0.9em]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      <th className="border border-slate-400 px-2 py-1.5 text-start w-14">
                        {isRtl ? 'السؤال' : 'Q#'}
                      </th>
                      <th className="border border-slate-400 px-2 py-1.5 text-start w-20">
                        {isRtl ? 'الرمز' : 'Key'}
                      </th>
                      <th className="border border-slate-400 px-2 py-1.5 text-start">
                        {isRtl ? 'الإجابة النموذجية ومعيار التصحيح' : 'Model Answer & Rubric'}
                      </th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-16">
                        {isRtl ? 'الدرجة' : 'Marks'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pg.entries.map((entry) => (
                      <tr key={entry.questionId} className="ak-row align-top">
                        <td className="border border-slate-300 px-2 py-1.5 font-bold tabular-nums text-slate-950 whitespace-nowrap">
                          {isRtl ? `س${entry.questionNumber}` : `Q${entry.questionNumber}`}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 font-bold text-blue-800 whitespace-nowrap">
                          {entry.correctLabel || '—'}
                        </td>
                        <td className="border border-slate-300 p-2 space-y-1 text-slate-900">
                          <SafeRichContent html={entry.modelAnswerHtml} dir={isRtl ? 'rtl' : 'ltr'} />
                          {entry.rubricHtml && (
                            <div className="text-[0.88em] text-slate-600 pt-1 border-t border-slate-200">
                              <span className="font-semibold">{isRtl ? 'معيار التصحيح: ' : 'Rubric: '}</span>
                              <SafeRichContent html={entry.rubricHtml} dir={isRtl ? 'rtl' : 'ltr'} />
                            </div>
                          )}
                          {entry.subAnswers && entry.subAnswers.length > 0 && (
                            <div className="mt-1 space-y-1 pt-1 border-t border-slate-200">
                              {entry.subAnswers.map((sa) => (
                                <div key={sa.subNumber} className="text-[0.9em]">
                                  <span className="font-bold">{sa.subNumber}: </span>
                                  {sa.correctLabel && <span className="font-bold text-blue-800">[{sa.correctLabel}] </span>}
                                  <SafeRichContent html={sa.modelAnswerHtml} dir={isRtl ? 'rtl' : 'ltr'} className="inline" />
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 p-2 text-center font-bold tabular-nums text-slate-950">
                          {entry.marks}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <footer className="mt-4 pt-2 border-t border-slate-400 flex items-center justify-between text-[0.84em] text-slate-600">
                <span>{isRtl ? 'وثيقة سرية خاصة بالمصحح' : 'Confidential — Examiner Use Only'}</span>
                <span className="tabular-nums">
                  {isRtl ? `صفحة ${pg.pageNumber} من ${totalPages}` : `Page ${pg.pageNumber} of ${totalPages}`}
                </span>
                <span>{tpl.institutionName}</span>
              </footer>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Millimeter-Exact Printable A4 Bubble Sheet / OMR Answer Sheet matched per generated Exam Version.
 * Every fiducial target, Seat ID digit bubble, and question bubble sits at fixed millimeter coordinates
 * computed by `computeOmrSheetLayout`, guaranteeing zero drift during Optical Scanning.
 * Essay questions render as empty placeholder rows preserving sequential question numbering.
 */
export function A4BubbleSheetRenderer({
  exam,
  version,
}: {
  exam: ExamFolder;
  version: ExamVersion;
}) {
  const isRtl = exam.language === 'ar';
  const tpl = exam.template;
  const layout = computeOmrSheetLayout(version, exam.language);
  const [pageQrMap, setPageQrMap] = useState<Record<number, string>>({});
  const stageRef = useRef<HTMLDivElement | null>(null);
  const effectiveScale = useAutoFitA4Scale(stageRef);
  const showBarcode = tpl.showBarcode !== false;
  const barcodeStyle = tpl.barcodeStyle || 'square';
  const barcodeCode = buildExamBarcodeCode(exam.id, version.versionLabel, version.seed, tpl.barcodeCustomLabel);
  const linearBarcodeUrl =
    showBarcode && barcodeStyle === 'linear'
      ? generateCode128SvgDataUrl(barcodeCode, { barHeight: 18, showText: true })
      : '';

  useEffect(() => {
    let active = true;
    const buildQrs = async () => {
      const next: Record<number, string> = {};
      for (const pg of layout.pages) {
        const payload = JSON.stringify({
          type: 'OMR',
          examId: exam.id,
          form: version.versionLabel,
          seed: version.seed,
          bc: barcodeCode,
          page: pg.pageNumber,
          totalPages: pg.totalPages,
        });
        try {
          next[pg.pageIndex] = await generateCrispQrSvgDataUrl(payload);
        } catch {
          next[pg.pageIndex] = '';
        }
      }
      if (active) setPageQrMap(next);
    };
    buildQrs();
    return () => {
      active = false;
    };
  }, [exam.id, version.versionLabel, version.seed, barcodeCode, layout.pages.length]);

  const isProtectedOmr = Boolean(tpl.antiCopyProtection || tpl.sealedExamMode);

  // Concentric Fiducial Target SVG at exact center (cxMm, cyMm)
  const renderFiducialTarget = (pt: { x: number; y: number }, key: string) => (
    <div
      key={key}
      aria-hidden="true"
      className="absolute pointer-events-none"
      style={{
        left: `${pt.x - 3.5}mm`,
        top: `${pt.y - 3.5}mm`,
        width: '7mm',
        height: '7mm',
      }}
    >
      <svg viewBox="0 0 28 28" className="w-full h-full">
        <rect x="0" y="0" width="28" height="28" fill="#020617" />
        <rect x="4" y="4" width="20" height="20" fill="#ffffff" />
        <rect x="8" y="8" width="12" height="12" fill="#020617" />
      </svg>
    </div>
  );

  const renderColumnBlock = (colRows: typeof layout.rows, colXMm: number, gridTopMm: number, rowsCount: number) => {
    const boxHeightMm = Math.max(22, 7.5 + rowsCount * 8.4);
    return (
      <div
        className="absolute border-[1.2px] border-slate-900 bg-white"
        style={{
          left: `${colXMm}mm`,
          top: `${gridTopMm}mm`,
          width: '85mm',
          height: `${boxHeightMm}mm`,
        }}
      >
        {/* Column Header Bar */}
        <div
          className="absolute inset-x-0 top-0 bg-slate-100 border-b border-slate-900 flex items-center justify-between px-2 text-[9px] font-bold text-slate-950"
          style={{ height: '6.5mm' }}
        >
          <span>{isRtl ? 'السؤال' : 'Q#'}</span>
          <span>{isRtl ? 'ظلّل الدائرة بالكامل (تجنّب علامة X)' : 'Shade Bubble Completely (No X Marks)'}</span>
          <span>{isRtl ? 'د' : 'Pts'}</span>
        </div>

        {/* Alternating subtle row stripes & dividers */}
        {colRows.map((row, idx) => {
          const localTopMm = 6.5 + idx * row.rowHeightMm;
          return (
            <div
              key={row.key}
              className={`absolute inset-x-0 border-b border-slate-200 ${
                row.kind === 'essay'
                  ? 'bg-slate-100/80'
                  : idx % 2 === 1
                  ? 'bg-slate-50/40'
                  : 'bg-white'
              }`}
              style={{
                top: `${localTopMm}mm`,
                height: `${row.rowHeightMm}mm`,
              }}
            >
              {/* Timing track notch on outer border */}
              <span
                aria-hidden="true"
                className="absolute bg-slate-950"
                style={{
                  top: '3.2mm',
                  [isRtl ? 'right' : 'left']: '-2.4mm',
                  width: '1.6mm',
                  height: '1.8mm',
                }}
              />

              {/* Question Number */}
              <span
                className="absolute font-bold text-[10px] text-slate-950 tabular-nums flex items-center"
                style={{
                  top: 0,
                  bottom: 0,
                  [isRtl ? 'right' : 'left']: '2mm',
                  width: '11mm',
                }}
              >
                {row.numLabel}
              </span>

              {/* Essay Placeholder Row — No Bubbles, Preserves Question Sequence */}
              {row.kind === 'essay' && (
                <div
                  className="absolute flex items-center justify-center text-[8.5px] font-semibold text-slate-600 border border-dashed border-slate-400 rounded-sm bg-white/70"
                  style={{
                    top: '1.2mm',
                    bottom: '1.2mm',
                    left: isRtl ? '10mm' : '14mm',
                    right: isRtl ? '14mm' : '10mm',
                  }}
                >
                  {isRtl ? 'سؤال مقالي — يُترك فارغاً (الإجابة بورقة المقالي)' : 'Essay Question — Leave Blank (Use Essay Booklet)'}
                </div>
              )}

              {/* Marks Badge */}
              <span
                className="absolute font-mono text-[8.5px] text-slate-600 tabular-nums flex items-center justify-end"
                style={{
                  top: 0,
                  bottom: 0,
                  [isRtl ? 'left' : 'right']: '1.8mm',
                  width: '8mm',
                }}
              >
                {row.marks}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={stageRef} className="a4-stage w-full min-w-0 flex flex-col items-center">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`print-container flex flex-col items-center gap-6 ${isProtectedOmr ? 'select-none' : ''}`}
        style={effectiveScale < 0.995 ? { zoom: effectiveScale } : undefined}
        onCopy={(e) => {
          if (isProtectedOmr) e.preventDefault();
        }}
        onCut={(e) => {
          if (isProtectedOmr) e.preventDefault();
        }}
        onDragStart={(e) => {
          if (isProtectedOmr) e.preventDefault();
        }}
        onContextMenu={(e) => {
          if (isProtectedOmr) e.preventDefault();
        }}
      >
        {layout.pages.map((pg) => {
          const pageQr =
            pageQrMap[pg.pageIndex] ||
            generateSquareBarcodeSvgDataUrl(
              JSON.stringify({
                type: 'OMR',
                examId: exam.id,
                form: version.versionLabel,
                seed: version.seed,
                bc: barcodeCode,
                page: pg.pageNumber,
                totalPages: pg.totalPages,
              })
            );
          const col0X = isRtl ? 109 : 16;
          const col1X = isRtl ? 16 : 109;

          return (
            <div
              key={pg.pageIndex}
              data-a4-page="true"
              className="a4-paper shadow-lg border border-slate-200 relative bg-white text-slate-950"
            >
              {/* 4 Corner Concentric Optical Fiducials */}
              {renderFiducialTarget(OMR_FIDUCIALS_MM.tl, 'fid-tl')}
              {renderFiducialTarget(OMR_FIDUCIALS_MM.tr, 'fid-tr')}
              {renderFiducialTarget(OMR_FIDUCIALS_MM.bl, 'fid-bl')}
              {renderFiducialTarget(OMR_FIDUCIALS_MM.br, 'fid-br')}

              {/* Outer Safe Inner Border Frame (14mm .. 196mm) */}
              <div
                aria-hidden="true"
                className="absolute border border-slate-400 pointer-events-none"
                style={{ left: '14mm', top: '14mm', width: '182mm', height: '269mm' }}
              />

              {/* Header Block */}
              {pg.isFirstPage ? (
                <header
                  className="absolute border-b-2 border-slate-900 flex items-center justify-between gap-2 px-2 bg-white"
                  style={{ left: '16mm', top: '16mm', width: '178mm', height: '28mm' }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {tpl.logoUrl && (
                      <img src={tpl.logoUrl} alt="Logo" className="h-11 w-11 object-contain shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-slate-600 truncate">{tpl.institutionName}</div>
                      <h2 className="text-sm font-bold text-slate-950 truncate">
                        {isRtl ? 'ورقة الإجابة المظلّلة (Bubble Sheet / OMR)' : 'Optical Answer Sheet (Bubble Sheet / OMR)'}
                      </h2>
                      <div className="text-[11px] text-slate-700 truncate">{tpl.examTitle || exam.title}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {showBarcode && barcodeStyle === 'linear' && linearBarcodeUrl && (
                      <img
                        src={linearBarcodeUrl}
                        alt={barcodeCode}
                        className="h-8 w-auto max-w-[115px] object-contain bg-white border border-slate-300 px-0.5"
                      />
                    )}
                    <div className="text-end">
                      <div className="inline-block border-2 border-slate-950 px-2.5 py-0.5 font-bold text-xs text-slate-950">
                        {isRtl ? `نموذج (${version.versionLabel})` : `Form (${version.versionLabel})`}
                      </div>
                      <div className="text-[9.5px] font-mono text-slate-600 mt-1 tabular-nums">
                        {isRtl ? 'الموضوعي:' : 'Obj:'} {layout.objectiveMaxMarks} / {version.totalMarks} · {barcodeCode}
                      </div>
                    </div>
                    {pageQr && (
                      <img
                        src={pageQr}
                        alt="OMR QR"
                        className="border border-slate-400 bg-white p-0.5"
                        style={{ width: '18mm', height: '18mm' }}
                      />
                    )}
                  </div>
                </header>
              ) : (
              <header
                className="absolute border-b-2 border-slate-900 flex items-center justify-between gap-3 px-2 bg-white"
                style={{ left: '16mm', top: '16mm', width: '178mm', height: '21mm' }}
              >
                <div className="text-xs font-bold text-slate-900">
                  {isRtl
                    ? `تابع ورقة الإجابة المظلّلة — ${tpl.examTitle || exam.title}`
                    : `Optical Answer Sheet (Continued) — ${tpl.examTitle || exam.title}`}
                </div>
                <div className="flex items-center gap-2">
                  <span className="border border-slate-900 px-2 py-0.5 font-bold text-xs">
                    {isRtl ? `نموذج (${version.versionLabel})` : `Form (${version.versionLabel})`}
                  </span>
                  {pageQr && (
                    <img
                      src={pageQr}
                      alt="OMR QR"
                      className="border border-slate-400 bg-white p-0.5"
                      style={{ width: '15mm', height: '15mm' }}
                    />
                  )}
                </div>
              </header>
            )}

            {/* Page 1: Student Info & Exact Millimeter 8-Digit Seat ID Bubble Grid */}
            {pg.isFirstPage && (
              <>
                <div
                  className="absolute border border-slate-800 bg-slate-50/50 p-2.5 flex flex-col justify-between text-[10.5px]"
                  style={{
                    left: `${isRtl ? 89 : 16}mm`,
                    top: '47mm',
                    width: '105mm',
                    height: '55mm',
                  }}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-end gap-1.5">
                      <span className="font-bold shrink-0">{isRtl ? 'اسم الطالب:' : 'Student Name:'}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700" />
                    </div>
                    <div className="flex items-end gap-1.5">
                      <span className="font-bold shrink-0">{isRtl ? 'رقم الجلوس كتابةً:' : 'Seat No (Written):'}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700" />
                    </div>
                    <div className="flex items-end gap-1.5">
                      <span className="font-bold shrink-0">{isRtl ? 'الشعبة / القاعة:' : 'Section / Room:'}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700" />
                    </div>
                    <div className="flex items-end gap-1.5">
                      <span className="font-bold shrink-0">{isRtl ? 'توقيع الطالب:' : 'Signature:'}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700" />
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-slate-300 text-[9px] text-slate-700 leading-snug space-y-0.5">
                    <div>
                      <strong>{isRtl ? 'تعليمات التظليل الدقيق:' : 'Precision Shading Rules:'}</strong>{' '}
                      {isRtl
                        ? 'ظلّل الدائرة بالكامل بقلم داكن. وضع علامة (✗) أو شطب الدائرة يمنع القراءة الآلية ويحوّل السؤال للمراجعة اليدوية.'
                        : 'Shade one circle solidly. Drawing X marks, cross-outs, or double marks flags the question for manual review.'}
                    </div>
                    {layout.essayRows.length > 0 && (
                      <div className="font-semibold text-slate-900">
                        {isRtl
                          ? 'ملاحظة: تدبّس هذه الورقة مع كراسة الإجابة المقالية المنفصلة عند التسليم.'
                          : 'Note: Staple this sheet together with your Essay Answer Booklet upon submission.'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Seat ID Box Frame */}
                <div
                  className="absolute border border-slate-800 bg-white"
                  style={{
                    left: `${layout.seatGridBoxMm.x}mm`,
                    top: `${layout.seatGridBoxMm.y}mm`,
                    width: `${layout.seatGridBoxMm.w}mm`,
                    height: `${layout.seatGridBoxMm.h}mm`,
                  }}
                >
                  <div className="text-[8.5px] font-bold text-center text-slate-900 pt-1">
                    {isRtl ? 'رقم الجلوس / ID (8 خانات)' : 'Seat / Student ID (8 Digits)'}
                  </div>
                  {/* Handwritten digit boxes */}
                  <div
                    dir="ltr"
                    className="grid grid-cols-8 gap-0.5 px-2.5 pt-1"
                  >
                    {Array.from({ length: 8 }).map((_, colIdx) => (
                      <div key={`seat-box-${colIdx}`} className="h-[4.2mm] border border-slate-800 bg-white" />
                    ))}
                  </div>
                </div>

                {/* Seat ID Exact Millimeter Digit Bubbles */}
                {layout.seatBubbles.map((col) =>
                  col.map((sb) => (
                    <span
                      key={`sb-${sb.colIdx}-${sb.digit}`}
                      className="absolute rounded-full border border-slate-800 flex items-center justify-center text-[6.5px] font-bold text-slate-700 bg-white leading-none"
                      style={{
                        left: `${sb.cxMm - sb.rMm}mm`,
                        top: `${sb.cyMm - sb.rMm}mm`,
                        width: `${sb.rMm * 2}mm`,
                        height: `${sb.rMm * 2}mm`,
                      }}
                    >
                      {sb.digit}
                    </span>
                  ))
                )}
              </>
            )}

            {/* Question Row Containers */}
            {pg.col0Rows.length > 0 && renderColumnBlock(pg.col0Rows, col0X, pg.gridTopMm, pg.col0Rows.length)}
            {pg.col1Rows.length > 0 && renderColumnBlock(pg.col1Rows, col1X, pg.gridTopMm, pg.col1Rows.length)}

            {/* Exact Millimeter Question Bubbles Overlaid at Exact Coordinates */}
            {[...pg.col0Rows, ...pg.col1Rows].map((row) =>
              row.bubbles.map((b) => (
                <span
                  key={`${row.key}-${b.optIdx}`}
                  className="absolute rounded-full border-[1.4px] border-slate-900 bg-white flex items-center justify-center text-[7.5px] font-bold text-slate-800 leading-none"
                  style={{
                    left: `${b.cxMm - b.rMm}mm`,
                    top: `${b.cyMm - b.rMm}mm`,
                    width: `${b.rMm * 2}mm`,
                    height: `${b.rMm * 2}mm`,
                  }}
                >
                  {b.label}
                </span>
              ))
            )}

            {/* Footer */}
            <footer
              className="absolute border-t border-slate-400 flex items-center justify-between text-[9.5px] text-slate-600 px-1"
              style={{ left: '16mm', top: '274mm', width: '178mm', height: '7mm' }}
            >
              <span>{isRtl ? 'بطاقة التصحيح البصري الدقيق — Exam Store OMR' : 'Precision Optical Sheet — Exam Store OMR'}</span>
              <span className="tabular-nums">
                {isRtl
                  ? `نموذج (${version.versionLabel}) · صفحة ${pg.pageNumber} من ${pg.totalPages}`
                  : `Form (${version.versionLabel}) · Page ${pg.pageNumber} of ${pg.totalPages}`}
              </span>
              </footer>
          </div>
        );
      })}
      </div>
    </div>
  );
}

/**
 * Separate Printable Essay Answer Booklet (كراسة الإجابة المقالية المنفصلة).
 * Only Page 1 includes the student's Name/Seat/Class identification block and stapling guide;
 * Pages 2..N render clean ruled/grid continuation sheets ready to staple behind Page 1.
 */
export function A4EssayBookletRenderer({
  exam,
  version,
  pagesCount = 2,
  paperStyle = 'lined',
  essayQuestionLabels = [],
}: {
  exam: ExamFolder;
  version?: ExamVersion | null;
  pagesCount?: number;
  paperStyle?: EssayPaperStyle;
  essayQuestionLabels?: string[];
}) {
  const isRtl = exam.language === 'ar';
  const tpl = exam.template;
  const fontClass =
    tpl.fontFamily === 'amiri'
      ? 'font-exam-serif'
      : tpl.fontFamily === 'plus_jakarta'
      ? 'font-sans'
      : '';
  const totalPages = Math.max(1, Math.min(20, Math.round(pagesCount || 1)));
  const isProtected = Boolean(tpl.antiCopyProtection || tpl.sealedExamMode);
  const [qrUrl, setQrUrl] = useState<string>('');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const effectiveScale = useAutoFitA4Scale(stageRef);
  const showBarcode = tpl.showBarcode !== false;
  const barcodeStyle = tpl.barcodeStyle || 'square';
  const barcodeCode = buildExamBarcodeCode(
    exam.id,
    version?.versionLabel,
    version?.seed,
    tpl.barcodeCustomLabel
  );
  const linearBarcodeUrl =
    showBarcode && barcodeStyle === 'linear'
      ? generateCode128SvgDataUrl(barcodeCode, { barHeight: 20, showText: true })
      : '';
  const essayPayload = useMemo(
    () =>
      JSON.stringify({
        type: 'ESSAY_BOOKLET',
        examId: exam.id,
        form: version?.versionLabel || 'MASTER',
        seed: version?.seed || 0,
        bc: barcodeCode,
        pages: totalPages,
      }),
    [exam.id, version?.versionLabel, version?.seed, barcodeCode, totalPages]
  );
  const squareEssayUrl = useMemo(
    () => generateSquareBarcodeSvgDataUrl(essayPayload, { quietModules: 2 }),
    [essayPayload]
  );

  useEffect(() => {
    if (barcodeStyle !== 'linear') {
      setQrUrl('');
      return;
    }
    generateCrispQrSvgDataUrl(essayPayload)
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [barcodeStyle, essayPayload]);

  const showFormBadge = tpl.showVersionBadge !== false && (Boolean(version) || !tpl.hideMasterCopyBadge);
  const formBadge = version
    ? isRtl
      ? `نموذج (${version.versionLabel})`
      : `Form (${version.versionLabel})`
    : tpl.customMasterBadgeText?.trim() ||
      (isRtl ? 'النسخة الأساسية' : 'Master Copy');

  const renderWritingLines = (lineCount: number, isWide: boolean) => {
    if (paperStyle === 'blank_framed') {
      return (
        <div className="flex-1 border border-slate-400 rounded-xs bg-white relative">
          <span className="absolute top-2 start-3 text-[10px] text-slate-400">
            {isRtl ? 'مساحة مخصصة للإجابة والرسم والحل بالتفصيل' : 'Dedicated Answer & Work Space'}
          </span>
        </div>
      );
    }
    if (paperStyle === 'grid_math') {
      return (
        <div
          className="flex-1 border border-slate-500 bg-white"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(100, 116, 139, 0.24) 1px, transparent 1px), linear-gradient(to bottom, rgba(100, 116, 139, 0.24) 1px, transparent 1px)',
            backgroundSize: '5mm 5mm',
          }}
        />
      );
    }
    return (
      <div className="flex-1 flex flex-col justify-between pt-2 pb-1">
        {Array.from({ length: lineCount }).map((_, idx) => (
          <div
            key={idx}
            className={`w-full border-b border-slate-300 ${isWide ? 'h-9' : 'h-7'} flex items-end`}
          >
            <span className="text-[8px] text-slate-300 select-none w-5 text-center tabular-nums" />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div ref={stageRef} className="a4-stage w-full min-w-0 flex flex-col items-center">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`print-container flex flex-col items-center gap-6 ${isProtected ? 'select-none' : ''}`}
        style={effectiveScale < 0.995 ? { zoom: effectiveScale } : undefined}
        onCopy={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onCut={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onDragStart={(e) => {
          if (isProtected) e.preventDefault();
        }}
        onContextMenu={(e) => {
          if (isProtected) e.preventDefault();
        }}
      >
        {Array.from({ length: totalPages }).map((_, idx) => {
          const pageNum = idx + 1;
          const isFirst = pageNum === 1;
          const lineCount =
            paperStyle === 'wide_lined'
              ? isFirst
                ? 16
                : 23
              : isFirst
              ? 21
              : 30;

          return (
            <div
              key={pageNum}
              data-a4-page="true"
              dir={isRtl ? 'rtl' : 'ltr'}
              className={`a4-paper shadow-lg border border-slate-200 flex flex-col justify-between p-[10mm] bg-white text-slate-950 relative ${fontClass}`}
              style={{ fontSize: `${tpl.fontSizePt || 11}pt` }}
            >
              {/* Staple Corner Indicator on Top Corner */}
              <div
                aria-hidden="true"
                className={`absolute top-[6mm] ${isRtl ? 'right-[6mm]' : 'left-[6mm]'} border border-dashed border-slate-500 px-1.5 py-0.5 text-[0.72em] font-bold text-slate-600`}
              >
                {isRtl ? '⌖ مكان التدبيس' : '⌖ STAPLE HERE'}
              </div>

              <div className={`flex-1 flex flex-col justify-between ${getBorderWrapperClasses(tpl.borderStyle)}`}>
                {isFirst ? (
                  <>
                    {/* Page 1 Header + Student Data Box (Only on Page 1!) */}
                    <div className="space-y-3">
                      <header className="pb-2.5 border-b-2 border-slate-900 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {tpl.logoUrl && (
                            <img src={tpl.logoUrl} alt="Logo" className="h-11 w-11 object-contain shrink-0" />
                          )}
                          <div className="min-w-0">
                            {tpl.showInstitutionName !== false && tpl.institutionName && (
                              <div className="text-[0.86em] font-bold text-slate-600">{tpl.institutionName}</div>
                            )}
                            <h2 className="text-[1.18em] font-bold text-slate-950">
                              {isRtl ? 'كراسة الإجابة المقالية المنفصلة' : 'Separate Essay Answer Booklet'}
                            </h2>
                            <div className="text-[0.9em] text-slate-700">{tpl.examTitle || exam.title}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-end">
                            {showFormBadge && (
                              <div className="inline-block border-2 border-slate-900 px-2.5 py-0.5 font-bold text-[0.9em]">
                                {formBadge}
                              </div>
                            )}
                            <div className="text-[0.82em] font-mono text-slate-600 mt-1 tabular-nums">
                              {isRtl ? `عدد الأوراق: ${totalPages}` : `Pages: ${totalPages}`}
                            </div>
                          </div>
                          <PaperVerificationCode
                            showBarcode={showBarcode}
                            showQrCode={true}
                            barcodeStyle={barcodeStyle}
                            barcodeCode={barcodeCode}
                            squareBarcodeUrl={squareEssayUrl}
                            linearBarcodeUrl={linearBarcodeUrl}
                            qrUrl={qrUrl}
                            size="md"
                          />
                        </div>
                      </header>

                      {/* Student Name & Manual Examiner Score Box — ONLY ON PAGE 1 */}
                      <div className="grid grid-cols-12 gap-3 border border-slate-800 bg-slate-50/60 p-3 text-[0.9em]">
                        <div className="col-span-9 space-y-2.5">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-end gap-1.5">
                              <span className="font-bold shrink-0">{isRtl ? 'اسم الطالب:' : 'Student Name:'}</span>
                              <span className="flex-1 border-b border-dotted border-slate-700" />
                            </div>
                            <div className="flex items-end gap-1.5">
                              <span className="font-bold shrink-0">{isRtl ? 'رقم الجلوس:' : 'Seat / ID:'}</span>
                              <span className="flex-1 border-b border-dotted border-slate-700" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-end gap-1.5">
                              <span className="font-bold shrink-0">{isRtl ? 'الصف / الشعبة:' : 'Class / Section:'}</span>
                              <span className="flex-1 border-b border-dotted border-slate-700" />
                            </div>
                            <div className="flex items-end gap-1.5">
                              <span className="font-bold shrink-0">{isRtl ? 'توقيع المراقب:' : 'Invigilator:'}</span>
                              <span className="flex-1 border-b border-dotted border-slate-700" />
                            </div>
                          </div>
                        </div>

                        <div className="col-span-3 border-s border-slate-400 ps-2.5 flex flex-col items-center justify-center text-center">
                          <span className="text-[0.82em] font-bold text-slate-700">
                            {isRtl ? 'درجة المقالي (للمصحح)' : 'Essay Score'}
                          </span>
                          <div className="w-full h-9 border border-slate-800 bg-white mt-1" />
                        </div>
                      </div>

                      {/* Guide Strip Listing Essay Questions + Stapling Note */}
                      <div className="px-3 py-1.5 border border-slate-300 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-[0.84em] text-slate-800">
                        <span>
                          <strong>{isRtl ? 'تنبيه للطالب:' : 'Instructions:'}</strong>{' '}
                          {essayQuestionLabels.length > 0
                            ? isRtl
                              ? `اكتب رقم كل سؤال مقالي بوضوح قبل الحل (${essayQuestionLabels.join('، ')})`
                              : `Clearly label each essay question number before writing (${essayQuestionLabels.join(', ')})`
                            : isRtl
                            ? 'اكتب رقم كل سؤال بوضوح قبل الإجابة وتُدبّس جميع الأوراق مع ورقة البابل شيت.'
                            : 'Write each question number clearly and staple all pages together with your Bubble Sheet.'}
                        </span>
                        <span className="font-semibold text-slate-700">
                          {isRtl ? 'تدبّس الأوراق معاً للتصحيح' : 'Staple all pages together'}
                        </span>
                      </div>
                    </div>

                    {/* Ruled / Grid / Framed Writing Area */}
                    <div className="flex-1 flex flex-col mt-2">
                      {renderWritingLines(lineCount, paperStyle === 'wide_lined')}
                    </div>
                  </>
                ) : (
                  <>
                    {/* Continuation Pages 2..N — Slim Header WITHOUT Repeating Student Name Block */}
                    <header className="pb-2 mb-2 border-b border-slate-400 flex items-center justify-between text-[0.86em] text-slate-700">
                      <span className="font-bold text-slate-900">
                        {isRtl
                          ? `تابع كراسة الإجابة المقالية — ${tpl.examTitle || exam.title}`
                          : `Essay Answer Booklet (Continuation) — ${tpl.examTitle || exam.title}`}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {showFormBadge ? `${formBadge} · ` : ''}
                        {isRtl
                          ? `ورقة ${pageNum} من ${totalPages} (تُدبّس خلف الصفحة الأولى)`
                          : `Sheet ${pageNum} of ${totalPages} (Staple behind Page 1)`}
                      </span>
                    </header>

                    <div className="flex-1 flex flex-col">
                      {renderWritingLines(lineCount, paperStyle === 'wide_lined')}
                    </div>
                  </>
                )}

                <footer className="mt-2 pt-2 border-t border-slate-400 flex items-center justify-between text-[0.82em] text-slate-600">
                  <span>
                    {isRtl
                      ? 'إجابات الأسئلة المقالية للتصحيح اليدوي'
                      : 'Subjective / Essay Responses — Human Examiner Grading'}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatPageNumber(pageNum, totalPages, tpl.pageNumberStyle, exam.language)}
                  </span>
                </footer>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


