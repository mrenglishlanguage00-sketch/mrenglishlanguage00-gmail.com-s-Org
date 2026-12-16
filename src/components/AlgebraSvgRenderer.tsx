import React, { useId, useMemo, useRef, useState } from 'react';
import {
  buildAlgebraParamMap,
  buildIntegralAreaPath,
  compileMathExpression,
  estimateAlgebraTextWidth,
  findCurveRootsAndExtrema,
  formatAlgebraNumber,
  getAlgebraPlotBox,
  localizeAlgebraLabel,
  sampleFunctionPolylines,
  splitAlgebraSubSupRuns,
  svgToWorld,
  worldToSvg,
} from '../lib/algebraEngine';
import type {
  AlgebraFunctionCurve,
  AlgebraInequalityRegion,
  AlgebraScene,
  GeometryNumeralMode,
} from '../types/exam';

interface AlgebraSvgRendererProps {
  scene: AlgebraScene;
  className?: string;
  interactive?: boolean;
  selectedPointId?: string | null;
  selectedSegmentId?: string | null;
  selectedAnnotationId?: string | null;
  selectedCurveId?: string | null;
  selectedComplexId?: string | null;
  onSelectPoint?: (id: string) => void;
  onSelectSegment?: (id: string) => void;
  onSelectAnnotation?: (id: string) => void;
  onSelectCurve?: (id: string) => void;
  onSelectComplex?: (id: string) => void;
  onMovePoint?: (id: string, wx: number, wy: number) => void;
  onMoveAnnotation?: (id: string, x: number, y: number) => void;
  onMovePointLabel?: (id: string, dx: number, dy: number) => void;
  onMoveCurveLabel?: (id: string, dx: number, dy: number) => void;
  onMoveSegmentLabel?: (id: string, dx: number, dy: number) => void;
  onMoveComplexLabel?: (id: string, dx: number, dy: number) => void;
  onDeletePointLabel?: (id: string) => void;
  onDeleteCurveLabel?: (id: string) => void;
  onDeleteSegmentLabel?: (id: string) => void;
  onDeleteComplexLabel?: (id: string) => void;
  onDeleteAnnotation?: (id: string) => void;
  onDoubleClickPoint?: (id: string) => void;
  onDoubleClickSegment?: (id: string) => void;
  onDoubleClickAnnotation?: (id: string) => void;
  onDoubleClickMatrixCell?: (matrixKey: 'm1' | 'm2', row: number, col: number) => void;
  onDoubleClickTableRow?: (rowIndex: number) => void;
  onDoubleClickCurve?: (curveId: string) => void;
  onCanvasClick?: (pt: { svgX: number; svgY: number; wx: number; wy: number }) => void;
  onCanvasMove?: (pt: { svgX: number; svgY: number; wx: number; wy: number } | null) => void;
  onDragCommit?: () => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const isPrimaryPointer = (e: React.PointerEvent) => e.pointerType !== 'mouse' || e.button === 0;
function capturePointerSafe(el: Element | null | undefined, pointerId: number) {
  try {
    el?.setPointerCapture?.(pointerId);
  } catch {
    // ignore
  }
}

function AlgebraDeleteLabelBadge({ x, y, onDelete }: { x: number; y: number; onDelete: () => void }) {
  return (
    <g
      data-hit-role="delete_label"
      className="cursor-pointer"
      transform={`translate(${x}, ${y})`}
      onPointerDown={(ev) => {
        ev.stopPropagation();
      }}
      onClick={(ev) => {
        ev.stopPropagation();
        onDelete();
      }}
    >
      <circle r={7.5} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} data-hit-role="delete_label" />
      <path d="M -2.8 -2.8 L 2.8 2.8 M 2.8 -2.8 L -2.8 2.8" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" data-hit-role="delete_label" />
    </g>
  );
}

function renderAlgebraSubSupTspans(
  rawText: string,
  axisLang: 'ar' | 'en',
  mode: GeometryNumeralMode
): React.ReactNode {
  const runs = splitAlgebraSubSupRuns(rawText, axisLang, mode);
  if (runs.length === 0) return null;
  if (runs.length === 1 && runs[0].kind === 'normal') return runs[0].text;
  let curDy = 0;
  return runs.map((r, i) => {
    const targetDy = r.kind === 'sup' ? -4.5 : r.kind === 'sub' ? 3.5 : 0;
    const stepDy = targetDy - curDy;
    curDy = targetDy;
    return (
      <tspan
        key={i}
        dy={stepDy !== 0 ? stepDy : undefined}
        fontSize={r.kind === 'normal' ? undefined : '74%'}
      >
        {r.text}
      </tspan>
    );
  });
}

function getSvgCoords(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
  W: number,
  H: number
): { x: number; y: number } {
  if (!svg) return { x: W / 2, y: H / 2 };
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: W / 2, y: H / 2 };
  return {
    x: Math.max(8, Math.min(W - 8, ((clientX - rect.left) / rect.width) * W)),
    y: Math.max(8, Math.min(H - 8, ((clientY - rect.top) / rect.height) * H)),
  };
}

function buildHalfPlanePolygon(iq: AlgebraInequalityRegion, scene: AlgebraScene): string | null {
  const fn = compileMathExpression(iq.expression, buildAlgebraParamMap(scene));
  if (!fn) return null;
  const N = 40;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= N; i++) {
    const wx = scene.xMin + ((scene.xMax - scene.xMin) * i) / N;
    const wy = fn(wx);
    if (!Number.isFinite(wy)) continue;
    const clampedY = Math.max(scene.yMin, Math.min(scene.yMax, wy));
    pts.push(worldToSvg(wx, clampedY, scene));
  }
  if (pts.length < 2) return null;
  const capY = iq.relation === 'gt' || iq.relation === 'gte' ? scene.yMax : scene.yMin;
  pts.push(worldToSvg(scene.xMax, capY, scene));
  pts.push(worldToSvg(scene.xMin, capY, scene));
  return pts.map((p) => `${p.x},${p.y}`).join(' ');
}

function renderMatrixReact(
  keyPrefix: 'm1' | 'm2' | 'mres',
  x: number,
  y: number,
  w: number,
  h: number,
  brackets: 'square' | 'determinant' | 'round' | 'augmented',
  rows: string[][],
  mode: AlgebraScene['numeralMode'],
  axisLang: 'ar' | 'en',
  interactive = false,
  onDoubleClickCell?: (matrixKey: 'm1' | 'm2', row: number, col: number) => void
) {
  const rCount = Math.max(1, rows.length);
  const cCount = Math.max(1, rows[0]?.length || 1);
  const cellW = (w - 20) / cCount;
  const cellH = (h - 16) / rCount;
  const divX = x + 10 + cellW * (cCount - 1);
  const canEdit = interactive && (keyPrefix === 'm1' || keyPrefix === 'm2') && Boolean(onDoubleClickCell);
  return (
    <g key={keyPrefix}>
      {brackets === 'determinant' ? (
        <>
          <line x1={x} y1={y} x2={x} y2={y + h} stroke="#0f172a" strokeWidth="2.2" />
          <line x1={x + w} y1={y} x2={x + w} y2={y + h} stroke="#0f172a" strokeWidth="2.2" />
        </>
      ) : brackets === 'round' ? (
        <>
          <path d={`M ${x + 10} ${y} Q ${x - 2} ${y + h / 2} ${x + 10} ${y + h}`} fill="none" stroke="#0f172a" strokeWidth="2.2" />
          <path d={`M ${x + w - 10} ${y} Q ${x + w + 2} ${y + h / 2} ${x + w - 10} ${y + h}`} fill="none" stroke="#0f172a" strokeWidth="2.2" />
        </>
      ) : (
        <>
          <path d={`M ${x + 10} ${y} L ${x} ${y} L ${x} ${y + h} L ${x + 10} ${y + h}`} fill="none" stroke="#0f172a" strokeWidth="2.2" />
          <path d={`M ${x + w - 10} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x + w - 10} ${y + h}`} fill="none" stroke="#0f172a" strokeWidth="2.2" />
          {brackets === 'augmented' && cCount >= 2 && (
            <line
              x1={divX}
              y1={y + 4}
              x2={divX}
              y2={y + h - 4}
              stroke="#64748b"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          )}
        </>
      )}
      {rows.map((row, r) =>
        row.map((val, c) => {
          const cx = x + 10 + cellW * (c + 0.5);
          const cy = y + 8 + cellH * (r + 0.5);
          const lbl = localizeAlgebraLabel(val, mode, axisLang);
          return (
            <g
              key={`${keyPrefix}_${r}_${c}`}
              className={canEdit ? 'cursor-pointer' : undefined}
              onDoubleClick={(ev) => {
                if (!canEdit) return;
                ev.stopPropagation();
                onDoubleClickCell?.(keyPrefix as 'm1' | 'm2', r, c);
              }}
            >
              {canEdit && (
                <rect
                  x={cx - cellW * 0.44}
                  y={cy - cellH * 0.42}
                  width={cellW * 0.88}
                  height={cellH * 0.84}
                  rx="4"
                  fill="transparent"
                />
              )}
              <text
                x={cx}
                y={cy + 5}
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                fill="#0f172a"
              >
                {renderAlgebraSubSupTspans(lbl, axisLang, mode || 'arabic_indic')}
              </text>
            </g>
          );
        })
      )}
    </g>
  );
}

export const AlgebraSvgRenderer: React.FC<AlgebraSvgRendererProps> = ({
  scene,
  className = '',
  interactive = false,
  selectedPointId = null,
  selectedSegmentId = null,
  selectedAnnotationId = null,
  selectedCurveId = null,
  selectedComplexId = null,
  onSelectPoint,
  onSelectSegment,
  onSelectAnnotation,
  onSelectCurve,
  onSelectComplex,
  onMovePoint,
  onMoveAnnotation,
  onMovePointLabel,
  onMoveCurveLabel,
  onMoveSegmentLabel,
  onMoveComplexLabel,
  onDeletePointLabel,
  onDeleteCurveLabel,
  onDeleteSegmentLabel,
  onDeleteComplexLabel,
  onDeleteAnnotation,
  onDoubleClickPoint,
  onDoubleClickSegment,
  onDoubleClickAnnotation,
  onDoubleClickMatrixCell,
  onDoubleClickTableRow,
  onDoubleClickCurve,
  onCanvasClick,
  onCanvasMove,
  onDragCommit,
  svgRef,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '_');
  const internalRef = useRef<SVGSVGElement | null>(null);
  const activeSvgRef = svgRef || internalRef;

  const W = scene.width || 540;
  const H = scene.height || 340;
  const mode = scene.numeralMode || 'arabic_indic';
  const axisLang: 'ar' | 'en' = scene.axisLang === 'en' ? 'en' : 'ar';
  const box = useMemo(() => getAlgebraPlotBox({ width: W, height: H }), [W, H]);

  const dragRef = useRef<{
    kind: 'point' | 'annotation' | 'point_label' | 'curve_label' | 'segment_label' | 'complex_label';
    id: string;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const [hoverLabelKey, setHoverLabelKey] = useState<string | null>(null);

  const sampledCurves = useMemo(() => {
    if (scene.mode !== 'cartesian') return [];
    const paramMap = buildAlgebraParamMap(scene);
    return (scene.functions || []).map((c) => {
      const polylines = sampleFunctionPolylines(c, scene, 260);
      const areaPath = buildIntegralAreaPath(c, scene, 120);
      const autoMarkers =
        c.showRoots || c.showExtrema
          ? findCurveRootsAndExtrema(c.expression, scene.xMin, scene.xMax, paramMap)
          : { roots: [], extrema: [] };
      let tangentLine: { x1: number; y1: number; x2: number; y2: number; tx: number; ty: number } | null = null;
      if (typeof c.tangentAtX === 'number' && Number.isFinite(c.tangentAtX)) {
        const fn = compileMathExpression(c.expression, paramMap);
        if (fn) {
          const x0 = c.tangentAtX;
          const y0 = fn(x0);
          const h = 1e-4;
          const slope = (fn(x0 + h) - fn(x0 - h)) / (2 * h);
          if (Number.isFinite(y0) && Number.isFinite(slope)) {
            const pA = worldToSvg(scene.xMin, y0 + slope * (scene.xMin - x0), scene);
            const pB = worldToSvg(scene.xMax, y0 + slope * (scene.xMax - x0), scene);
            const tPt = worldToSvg(x0, y0, scene);
            tangentLine = { x1: pA.x, y1: pA.y, x2: pB.x, y2: pB.y, tx: tPt.x, ty: tPt.y };
          }
        }
      }
      return { curve: c, polylines, areaPath, autoMarkers, tangentLine };
    });
  }, [scene]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const svgPt = getSvgCoords(activeSvgRef.current, e.clientX, e.clientY, W, H);
    const wPt = svgToWorld(svgPt.x, svgPt.y, scene);
    onCanvasMove?.({ svgX: svgPt.x, svgY: svgPt.y, wx: wPt.x, wy: wPt.y });

    const drag = dragRef.current;
    if (!drag) return;
    if (Math.hypot(svgPt.x - drag.startX, svgPt.y - drag.startY) >= 2) {
      drag.moved = true;
    }
    const nextDx = Math.round(drag.origDx + (svgPt.x - drag.startX));
    const nextDy = Math.round(drag.origDy + (svgPt.y - drag.startY));
    if (drag.kind === 'point' && onMovePoint) {
      const snappedX = Math.round(wPt.x * 4) / 4;
      const snappedY = Math.round(wPt.y * 4) / 4;
      onMovePoint(drag.id, snappedX, snappedY);
    } else if (drag.kind === 'annotation' && onMoveAnnotation) {
      onMoveAnnotation(drag.id, Math.round(svgPt.x), Math.round(svgPt.y));
    } else if (drag.kind === 'point_label' && onMovePointLabel) {
      onMovePointLabel(drag.id, nextDx, nextDy);
    } else if (drag.kind === 'curve_label' && onMoveCurveLabel) {
      onMoveCurveLabel(drag.id, nextDx, nextDy);
    } else if (drag.kind === 'segment_label' && onMoveSegmentLabel) {
      onMoveSegmentLabel(drag.id, nextDx, nextDy);
    } else if (drag.kind === 'complex_label' && onMoveComplexLabel) {
      onMoveComplexLabel(drag.id, nextDx, nextDy);
    }
  };

  const handlePointerUp = () => {
    if (dragRef.current) {
      const moved = dragRef.current.moved;
      dragRef.current = null;
      if (moved) {
        suppressNextClickRef.current = true;
        onDragCommit?.();
      }
    }
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (!interactive || dragRef.current) return;
    const svgPt = getSvgCoords(activeSvgRef.current, e.clientX, e.clientY, W, H);
    const wPt = svgToWorld(svgPt.x, svgPt.y, scene);
    onCanvasClick?.({ svgX: svgPt.x, svgY: svgPt.y, wx: wPt.x, wy: wPt.y });
  };

  return (
    <svg
      ref={activeSvgRef}
      viewBox={`0 0 ${W} ${H}`}
      style={{ direction: 'ltr' }}
      className={`select-none touch-none bg-white ${interactive ? 'cursor-crosshair' : ''} ${className}`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        if (dragRef.current) handlePointerUp();
        onCanvasMove?.(null);
      }}
      onClick={handleSvgClick}
    >
      <defs>
        <marker
          id={`${uid}_arrow`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="context-stroke" />
        </marker>
        <clipPath id={`${uid}_plotclip`}>
          <rect x={box.padL} y={box.padT} width={box.plotW} height={box.plotH} />
        </clipPath>
      </defs>

      <rect x="0" y="0" width={W} height={H} fill="#ffffff" />

      {(scene.mode === 'cartesian' || scene.mode === 'argand_plane') && (() => {
        const stepX = Math.max(0.25, scene.stepX || 1);
        const stepY = Math.max(0.25, scene.stepY || 1);
        const gridX: number[] = [];
        for (let gx = Math.ceil(scene.xMin / stepX) * stepX; gx <= scene.xMax + 1e-6; gx += stepX) {
          gridX.push(Number(gx.toFixed(4)));
        }
        const gridY: number[] = [];
        for (let gy = Math.ceil(scene.yMin / stepY) * stepY; gy <= scene.yMax + 1e-6; gy += stepY) {
          gridY.push(Number(gy.toFixed(4)));
        }
        const origin = worldToSvg(0, 0, scene);
        const yAxisX = Math.max(box.padL, Math.min(box.padL + box.plotW, origin.x));
        const xAxisY = Math.max(box.padT, Math.min(box.padT + box.plotH, origin.y));
        const defaultX = scene.mode === 'argand_plane' ? (axisLang === 'en' ? 'Re' : 'ح') : axisLang === 'en' ? 'x' : 'س';
        const defaultY = scene.mode === 'argand_plane' ? (axisLang === 'en' ? 'Im' : 'ت') : axisLang === 'en' ? 'y' : 'ص';
        const xLbl = scene.xAxisLabel ? localizeAlgebraLabel(scene.xAxisLabel, mode, axisLang) : defaultX;
        const yLbl = scene.yAxisLabel ? localizeAlgebraLabel(scene.yAxisLabel, mode, axisLang) : defaultY;

        return (
          <>
            {scene.showGrid !== false && (
              <g>
                {gridX.map((gx) => {
                  const pt = worldToSvg(gx, scene.yMin, scene);
                  return (
                    <line
                      key={`gx_${gx}`}
                      x1={pt.x}
                      y1={box.padT}
                      x2={pt.x}
                      y2={box.padT + box.plotH}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                  );
                })}
                {gridY.map((gy) => {
                  const pt = worldToSvg(scene.xMin, gy, scene);
                  return (
                    <line
                      key={`gy_${gy}`}
                      x1={box.padL}
                      y1={pt.y}
                      x2={box.padL + box.plotW}
                      y2={pt.y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                  );
                })}
              </g>
            )}

            {/* Inequality Half-Planes (Cartesian) */}
            {scene.mode === 'cartesian' && (scene.inequalities || []).length > 0 && (
              <g clipPath={`url(#${uid}_plotclip)`}>
                {(scene.inequalities || []).map((iq) => {
                  const poly = buildHalfPlanePolygon(iq, scene);
                  const bCurve: AlgebraFunctionCurve = {
                    id: `${iq.id}_b`,
                    expression: iq.expression,
                    color: iq.color || '#2563eb',
                    style: iq.relation === 'lt' || iq.relation === 'gt' ? 'dashed' : 'solid',
                  };
                  const bLines = sampleFunctionPolylines(bCurve, scene, 160);
                  return (
                    <g key={iq.id}>
                      {poly && <polygon points={poly} fill={iq.color || '#2563eb'} fillOpacity="0.16" />}
                      {bLines.map((pts, i) => (
                        <polyline
                          key={i}
                          points={pts}
                          fill="none"
                          stroke={bCurve.color}
                          strokeWidth="2.1"
                          strokeDasharray={bCurve.style === 'dashed' ? '6 4' : undefined}
                        />
                      ))}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Coordinate / Argand Axes */}
            {scene.showAxes !== false && (
              <g>
                <line
                  x1={box.padL}
                  y1={xAxisY}
                  x2={box.padL + box.plotW + 8}
                  y2={xAxisY}
                  stroke="#0f172a"
                  strokeWidth="1.6"
                  markerEnd={`url(#${uid}_arrow)`}
                />
                <line
                  x1={yAxisX}
                  y1={box.padT + box.plotH}
                  x2={yAxisX}
                  y2={box.padT - 8}
                  stroke="#0f172a"
                  strokeWidth="1.6"
                  markerEnd={`url(#${uid}_arrow)`}
                />
                <text
                  x={xLbl.length > 2 ? W - 6 : Math.min(W - 10, box.padL + box.plotW + 12)}
                  y={xLbl.length > 2 ? Math.max(16, xAxisY - 8) : xAxisY + 4}
                  textAnchor={xLbl.length > 2 ? 'end' : 'start'}
                  fontSize="11.5"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {renderAlgebraSubSupTspans(xLbl, axisLang, mode)}
                </text>
                <text
                  x={Math.max(20, Math.min(W - 20, yAxisX))}
                  y={Math.max(14, box.padT - 11)}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {renderAlgebraSubSupTspans(yLbl, axisLang, mode)}
                </text>

                {scene.showAxisNumbers !== false && (
                  <>
                    {gridX.map((gx) => {
                      if (Math.abs(gx) < 1e-6) return null;
                      const pt = worldToSvg(gx, 0, scene);
                      return (
                        <g key={`tx_${gx}`}>
                          <line x1={pt.x} y1={xAxisY - 3} x2={pt.x} y2={xAxisY + 3} stroke="#0f172a" strokeWidth="1.1" />
                          <text x={pt.x} y={Math.min(H - 8, xAxisY + 14)} textAnchor="middle" fontSize="9.5" fill="#475569">
                            {formatAlgebraNumber(gx, mode, 1)}
                          </text>
                        </g>
                      );
                    })}
                    {gridY.map((gy) => {
                      if (Math.abs(gy) < 1e-6) return null;
                      const pt = worldToSvg(0, gy, scene);
                      const imagSuffix = scene.mode === 'argand_plane' ? (axisLang === 'en' ? 'i' : 'ت') : '';
                      return (
                        <g key={`ty_${gy}`}>
                          <line x1={yAxisX - 3} y1={pt.y} x2={yAxisX + 3} y2={pt.y} stroke="#0f172a" strokeWidth="1.1" />
                          <text x={Math.max(12, yAxisX - 7)} y={pt.y + 3} textAnchor="end" fontSize="9.5" fill="#475569">
                            {`${formatAlgebraNumber(gy, mode, 1)}${imagSuffix}`}
                          </text>
                        </g>
                      );
                    })}
                  </>
                )}
              </g>
            )}

            {/* Plotted Curves, Argand Vectors & Segments */}
            <g clipPath={`url(#${uid}_plotclip)`}>
              {scene.mode === 'cartesian' &&
                sampledCurves.map(({ curve, polylines, areaPath, autoMarkers, tangentLine }) => (
                  <g
                    key={curve.id}
                    className={interactive && onDoubleClickCurve ? 'cursor-pointer' : undefined}
                    onDoubleClick={(ev) => {
                      if (!interactive || !onDoubleClickCurve) return;
                      ev.stopPropagation();
                      onDoubleClickCurve(curve.id);
                    }}
                  >
                    {areaPath && <path d={areaPath} fill={curve.fillColor || curve.color} fillOpacity="0.22" />}
                    {polylines.map((pts, idx) => (
                      <polyline
                        key={idx}
                        points={pts}
                        fill="none"
                        stroke={curve.color || '#1d4ed8'}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={curve.style === 'dashed' ? '6 4' : undefined}
                      />
                    ))}
                    {tangentLine && (
                      <>
                        <line
                          x1={tangentLine.x1}
                          y1={tangentLine.y1}
                          x2={tangentLine.x2}
                          y2={tangentLine.y2}
                          stroke={curve.tangentColor || '#dc2626'}
                          strokeWidth="2"
                          strokeDasharray="5 3"
                        />
                        <circle cx={tangentLine.tx} cy={tangentLine.ty} r="4" fill={curve.tangentColor || '#dc2626'} />
                      </>
                    )}
                    {curve.showRoots &&
                      autoMarkers.roots.map((rt, rIdx) => {
                        const sp = worldToSvg(rt.x, 0, scene);
                        return (
                          <circle
                            key={`rt_${rIdx}`}
                            cx={sp.x}
                            cy={sp.y}
                            r="3.8"
                            fill="#ffffff"
                            stroke="#059669"
                            strokeWidth="2"
                          />
                        );
                      })}
                    {curve.showExtrema &&
                      autoMarkers.extrema.map((ex, eIdx) => {
                        const sp = worldToSvg(ex.x, ex.y, scene);
                        return (
                          <circle
                            key={`ex_${eIdx}`}
                            cx={sp.x}
                            cy={sp.y}
                            r="3.8"
                            fill="#ffffff"
                            stroke="#d97706"
                            strokeWidth="2"
                          />
                        );
                      })}
                  </g>
                ))}

              {scene.mode === 'argand_plane' && (() => {
                const originSvg = worldToSvg(0, 0, scene);
                const cList = scene.complexNumbers || [];
                let rx = 0;
                let ry = 0;
                if (typeof scene.argandCircleRadius === 'number' && scene.argandCircleRadius > 0) {
                  const edgeX = worldToSvg(scene.argandCircleRadius, 0, scene);
                  const edgeY = worldToSvg(0, scene.argandCircleRadius, scene);
                  rx = Math.abs(edgeX.x - originSvg.x);
                  ry = Math.abs(edgeY.y - originSvg.y);
                }
                const polyPts =
                  scene.argandPolygonConnect && cList.length >= 3
                    ? cList.map((cn) => {
                        const p = worldToSvg(cn.re, cn.im, scene);
                        return `${p.x},${p.y}`;
                      }).join(' ')
                    : null;

                return (
                  <g>
                    {rx > 0 && ry > 0 && (
                      <ellipse
                        cx={originSvg.x}
                        cy={originSvg.y}
                        rx={rx}
                        ry={ry}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth="1.4"
                        strokeDasharray="5 3"
                      />
                    )}
                    {polyPts && (
                      <polygon
                        points={polyPts}
                        fill="#6366f1"
                        fillOpacity="0.08"
                        stroke="#6366f1"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                      />
                    )}
                    {cList.map((cn) => {
                      const p = worldToSvg(cn.re, cn.im, scene);
                      const col = cn.color || '#1d4ed8';
                      const px = worldToSvg(cn.re, 0, scene);
                      const py = worldToSvg(0, cn.im, scene);
                      const ang = Math.atan2(cn.im, cn.re);
                      const arcR = 24;
                      const ax = originSvg.x + arcR * Math.cos(ang);
                      const ay = originSvg.y - arcR * Math.sin(ang);
                      const pc = worldToSvg(cn.re, -cn.im, scene);
                      const conjLbl =
                        axisLang === 'en'
                          ? `z̄ = ${cn.re} ${-cn.im >= 0 ? '+' : '-'} ${Math.abs(cn.im)}i`
                          : `ع̄ = ${formatAlgebraNumber(cn.re, mode)} ${-cn.im >= 0 ? '+' : '−'} ${formatAlgebraNumber(Math.abs(cn.im), mode)}ت`;
                      return (
                        <g key={cn.id}>
                          {cn.showProjections && (
                            <>
                              <line x1={p.x} y1={p.y} x2={px.x} y2={px.y} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
                              <line x1={p.x} y1={p.y} x2={py.x} y2={py.y} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
                            </>
                          )}
                          {cn.showPolar && (
                            <path
                              d={`M ${originSvg.x + arcR} ${originSvg.y} A ${arcR} ${arcR} 0 ${ang < 0 ? 1 : 0} 0 ${ax.toFixed(2)} ${ay.toFixed(2)}`}
                              fill="none"
                              stroke="#d97706"
                              strokeWidth="1.6"
                            />
                          )}
                          <line
                            x1={originSvg.x}
                            y1={originSvg.y}
                            x2={p.x}
                            y2={p.y}
                            stroke={col}
                            strokeWidth="2.5"
                            strokeDasharray={cn.dashed ? '5 3' : undefined}
                            markerEnd={`url(#${uid}_arrow)`}
                          />
                          <circle cx={p.x} cy={p.y} r="4.2" fill={col} />
                          {cn.showConjugate && (
                            <>
                              <line
                                x1={originSvg.x}
                                y1={originSvg.y}
                                x2={pc.x}
                                y2={pc.y}
                                stroke="#dc2626"
                                strokeWidth="2.1"
                                strokeDasharray="5 3"
                                markerEnd={`url(#${uid}_arrow)`}
                              />
                              <line x1={p.x} y1={p.y} x2={pc.x} y2={pc.y} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
                              <circle cx={pc.x} cy={pc.y} r="4" fill="#dc2626" />
                              <text x={pc.x + 8} y={pc.y + 4} fontSize="10.5" fontWeight="700" fill="#dc2626">
                                {conjLbl}
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })()}

              {(scene.segments || []).map((seg) => {
                const p1 = worldToSvg(seg.x1, seg.y1, scene);
                const p2 = worldToSvg(seg.x2, seg.y2, scene);
                const isSel = selectedSegmentId === seg.id;
                const col = isSel ? '#2563eb' : seg.color || '#0f172a';
                const marker = seg.style === 'vector' || seg.style === 'ray' || seg.arrowEnd ? `url(#${uid}_arrow)` : undefined;
                return (
                  <g
                    key={seg.id}
                    className={interactive ? 'cursor-pointer' : undefined}
                    onClick={(ev) => {
                      if (!interactive) return;
                      ev.stopPropagation();
                      onSelectSegment?.(seg.id);
                    }}
                    onDoubleClick={(ev) => {
                      if (!interactive) return;
                      ev.stopPropagation();
                      onDoubleClickSegment?.(seg.id);
                    }}
                  >
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={col}
                      strokeWidth={seg.style === 'vector' ? 2.6 : 1.9}
                      strokeDasharray={seg.style === 'dashed' || seg.style === 'asymptote' ? '6 4' : undefined}
                      markerEnd={marker}
                    />
                    {seg.label && !seg.hideLabel && (() => {
                      const lbl = localizeAlgebraLabel(seg.label, mode, axisLang);
                      const lx = Math.max(24, Math.min(W - 24, (p1.x + p2.x) / 2 + (seg.labelDx ?? 0)));
                      const ly = Math.max(14, Math.min(H - 10, (p1.y + p2.y) / 2 - 7 + (seg.labelDy ?? 0)));
                      const segKey = `seg_${seg.id}`;
                      const showSegDel = interactive && Boolean(onDeleteSegmentLabel) && (isSel || hoverLabelKey === segKey);
                      return (
                        <g
                          className={interactive && onMoveSegmentLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                          onPointerEnter={() => interactive && setHoverLabelKey(segKey)}
                          onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === segKey ? null : k))}
                          onPointerDown={(ev) => {
                            if (!interactive || !onMoveSegmentLabel || !isPrimaryPointer(ev)) return;
                            ev.stopPropagation();
                            capturePointerSafe(activeSvgRef.current, ev.pointerId);
                            const svgPt = getSvgCoords(activeSvgRef.current, ev.clientX, ev.clientY, W, H);
                            dragRef.current = {
                              kind: 'segment_label',
                              id: seg.id,
                              startX: svgPt.x,
                              startY: svgPt.y,
                              origDx: seg.labelDx ?? 0,
                              origDy: seg.labelDy ?? 0,
                              moved: false,
                            };
                            onSelectSegment?.(seg.id);
                          }}
                        >
                          {interactive && onMoveSegmentLabel && (
                            <rect x={lx - 26} y={ly - 13} width={52} height={20} rx="4" fill="transparent" />
                          )}
                          <text
                            x={lx}
                            y={ly}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight="700"
                            fill={col}
                          >
                            {renderAlgebraSubSupTspans(lbl, axisLang, mode)}
                          </text>
                          {showSegDel && (
                            <AlgebraDeleteLabelBadge x={lx + 24} y={ly - 12} onDelete={() => onDeleteSegmentLabel!(seg.id)} />
                          )}
                        </g>
                      );
                    })()}
                  </g>
                );
              })}
            </g>

            {/* Argand Point Labels (outside clip, draggable) */}
            {scene.mode === 'argand_plane' &&
              (scene.complexNumbers || []).map((cn) => {
                if (!cn.label || cn.hideLabel) return null;
                const p = worldToSvg(cn.re, cn.im, scene);
                const lbl = localizeAlgebraLabel(cn.label, mode, axisLang);
                const estW = estimateAlgebraTextWidth(lbl, 11);
                const anchor = cn.re >= 0 ? 'start' : 'end';
                const rawX = p.x + (cn.re >= 0 ? 8 : -8) + (cn.labelDx ?? 0);
                const clampedX =
                  anchor === 'start'
                    ? Math.max(10, Math.min(W - estW - 10, rawX))
                    : Math.max(estW + 10, Math.min(W - 10, rawX));
                const clampedY = Math.max(16, Math.min(H - 10, p.y + (cn.im >= 0 ? -8 : 14) + (cn.labelDy ?? 0)));
                const cnKey = `cn_${cn.id}`;
                const isCnSel = selectedComplexId === cn.id;
                const showCnDel = interactive && Boolean(onDeleteComplexLabel) && (isCnSel || hoverLabelKey === cnKey);
                const hitX = anchor === 'start' ? clampedX - 4 : clampedX - estW - 4;
                return (
                  <g
                    key={`cnl_${cn.id}`}
                    className={interactive && onMoveComplexLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                    onPointerEnter={() => interactive && setHoverLabelKey(cnKey)}
                    onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === cnKey ? null : k))}
                    onPointerDown={(ev) => {
                      if (!interactive || !onMoveComplexLabel || !isPrimaryPointer(ev)) return;
                      ev.stopPropagation();
                      capturePointerSafe(activeSvgRef.current, ev.pointerId);
                      const svgPt = getSvgCoords(activeSvgRef.current, ev.clientX, ev.clientY, W, H);
                      dragRef.current = {
                        kind: 'complex_label',
                        id: cn.id,
                        startX: svgPt.x,
                        startY: svgPt.y,
                        origDx: cn.labelDx ?? 0,
                        origDy: cn.labelDy ?? 0,
                        moved: false,
                      };
                      onSelectComplex?.(cn.id);
                    }}
                    onClick={(ev) => {
                      if (!interactive) return;
                      ev.stopPropagation();
                      onSelectComplex?.(cn.id);
                    }}
                  >
                    {interactive && onMoveComplexLabel && (
                      <rect x={hitX} y={clampedY - 12} width={Math.max(36, estW + 8)} height={18} rx="4" fill="transparent" />
                    )}
                    <text
                      x={clampedX}
                      y={clampedY}
                      textAnchor={anchor}
                      fontSize="11"
                      fontWeight="700"
                      fill={cn.color || '#0f172a'}
                    >
                      {renderAlgebraSubSupTspans(lbl, axisLang, mode)}
                    </text>
                    {showCnDel && (
                      <AlgebraDeleteLabelBadge
                        x={anchor === 'start' ? clampedX + estW + 8 : clampedX + 8}
                        y={clampedY - 10}
                        onDelete={() => onDeleteComplexLabel!(cn.id)}
                      />
                    )}
                  </g>
                );
              })}

            {/* Curve Equation Legend (Cartesian, Draggable & Deletable) */}
            {scene.mode === 'cartesian' &&
              (scene.functions || []).map((c, idx) => {
                if (!c.label || c.hideLabel) return null;
                const ly = Math.max(18, Math.min(H - 12, box.padT + 15 + idx * 21 + (c.labelDy ?? 0)));
                const txt = localizeAlgebraLabel(c.label, mode, axisLang);
                const pillW = Math.min(box.plotW - 12, Math.max(78, Math.ceil(estimateAlgebraTextWidth(txt, 10.5) + 18)));
                const pillX = Math.max(8, Math.min(W - pillW - 8, box.padL + 6 + (c.labelDx ?? 0)));
                const curKey = `cur_${c.id}`;
                const isCurSel = selectedCurveId === c.id;
                const showCurDel = interactive && Boolean(onDeleteCurveLabel) && (isCurSel || hoverLabelKey === curKey);
                return (
                  <g
                    key={`leg_${c.id}`}
                    className={interactive && onMoveCurveLabel ? 'cursor-grab active:cursor-grabbing' : interactive && onDoubleClickCurve ? 'cursor-pointer' : undefined}
                    onPointerEnter={() => interactive && setHoverLabelKey(curKey)}
                    onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === curKey ? null : k))}
                    onPointerDown={(ev) => {
                      if (!interactive || !onMoveCurveLabel || !isPrimaryPointer(ev)) return;
                      ev.stopPropagation();
                      capturePointerSafe(activeSvgRef.current, ev.pointerId);
                      const svgPt = getSvgCoords(activeSvgRef.current, ev.clientX, ev.clientY, W, H);
                      dragRef.current = {
                        kind: 'curve_label',
                        id: c.id,
                        startX: svgPt.x,
                        startY: svgPt.y,
                        origDx: c.labelDx ?? 0,
                        origDy: c.labelDy ?? 0,
                        moved: false,
                      };
                      onSelectCurve?.(c.id);
                    }}
                    onClick={(ev) => {
                      if (!interactive) return;
                      ev.stopPropagation();
                      onSelectCurve?.(c.id);
                    }}
                    onDoubleClick={(ev) => {
                      if (!interactive || !onDoubleClickCurve) return;
                      ev.stopPropagation();
                      onDoubleClickCurve(c.id);
                    }}
                  >
                    <rect
                      x={pillX}
                      y={ly - 13}
                      width={pillW}
                      height="18"
                      rx="4"
                      fill="#ffffff"
                      fillOpacity="0.92"
                      stroke={isCurSel ? '#2563eb' : c.color}
                      strokeWidth={isCurSel ? '1.6' : '1'}
                    />
                    <text
                      x={pillX + pillW / 2}
                      y={ly}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={c.color}
                      style={{ direction: axisLang === 'ar' ? 'rtl' : 'ltr' }}
                    >
                      {renderAlgebraSubSupTspans(txt, axisLang, mode)}
                    </text>
                    {showCurDel && (
                      <AlgebraDeleteLabelBadge x={pillX + pillW + 2} y={ly - 13} onDelete={() => onDeleteCurveLabel!(c.id)} />
                    )}
                  </g>
                );
              })}

            {/* Points (Dot drags world coords; Label drags dx/dy independently) */}
            {scene.mode === 'cartesian' &&
              (scene.points || []).map((pt) => {
                const sp = worldToSvg(pt.x, pt.y, scene);
                const isSel = selectedPointId === pt.id;
                const col = pt.color || '#dc2626';
                const sep = axisLang === 'en' ? ', ' : ' ، ';
                const coordStr = pt.showCoords
                  ? `(${formatAlgebraNumber(pt.x, mode, 2)}${sep}${formatAlgebraNumber(pt.y, mode, 2)})`
                  : '';
                const fullLabel = pt.hideLabel
                  ? ''
                  : [
                      pt.label ? localizeAlgebraLabel(pt.label, mode, axisLang) : '',
                      coordStr,
                    ]
                      .filter(Boolean)
                      .join(' ');
                const lblW = fullLabel ? estimateAlgebraTextWidth(fullLabel, 10.5) : 0;
                const rawLblX = sp.x + (pt.labelDx ?? 7);
                const clampedLblX = Math.max(12, Math.min(W - lblW - 10, rawLblX));
                const clampedLblY = Math.max(16, Math.min(H - 10, sp.y + (pt.labelDy ?? -8)));
                const ptLblKey = `pt_${pt.id}`;
                const showPtDel = interactive && Boolean(onDeletePointLabel) && (isSel || hoverLabelKey === ptLblKey);
                return (
                  <g
                    key={pt.id}
                    className={interactive ? 'cursor-grab active:cursor-grabbing' : undefined}
                    onPointerDown={(ev) => {
                      if (!interactive || !isPrimaryPointer(ev)) return;
                      ev.stopPropagation();
                      capturePointerSafe(activeSvgRef.current, ev.pointerId);
                      const svgPt = getSvgCoords(activeSvgRef.current, ev.clientX, ev.clientY, W, H);
                      onSelectPoint?.(pt.id);
                      dragRef.current = {
                        kind: 'point',
                        id: pt.id,
                        startX: svgPt.x,
                        startY: svgPt.y,
                        origDx: 0,
                        origDy: 0,
                        moved: false,
                      };
                    }}
                    onClick={(ev) => {
                      if (!interactive) return;
                      ev.stopPropagation();
                      onSelectPoint?.(pt.id);
                    }}
                    onDoubleClick={(ev) => {
                      if (!interactive) return;
                      ev.stopPropagation();
                      onDoubleClickPoint?.(pt.id);
                    }}
                  >
                    {isSel && <circle cx={sp.x} cy={sp.y} r="8" fill="none" stroke="#2563eb" strokeWidth="1.5" strokeDasharray="3 2" />}
                    <circle
                      cx={sp.x}
                      cy={sp.y}
                      r="4.5"
                      fill={pt.kind === 'open' ? '#ffffff' : col}
                      stroke={col}
                      strokeWidth="2"
                    />
                    {fullLabel && (
                      <g
                        className={interactive && onMovePointLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                        onPointerEnter={() => interactive && setHoverLabelKey(ptLblKey)}
                        onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === ptLblKey ? null : k))}
                        onPointerDown={(ev) => {
                          if (!interactive || !onMovePointLabel || !isPrimaryPointer(ev)) return;
                          ev.stopPropagation();
                          capturePointerSafe(activeSvgRef.current, ev.pointerId);
                          const svgPt = getSvgCoords(activeSvgRef.current, ev.clientX, ev.clientY, W, H);
                          onSelectPoint?.(pt.id);
                          dragRef.current = {
                            kind: 'point_label',
                            id: pt.id,
                            startX: svgPt.x,
                            startY: svgPt.y,
                            origDx: pt.labelDx ?? 7,
                            origDy: pt.labelDy ?? -8,
                            moved: false,
                          };
                        }}
                      >
                        {interactive && onMovePointLabel && (
                          <rect x={clampedLblX - 4} y={clampedLblY - 13} width={Math.max(26, lblW + 8)} height={18} rx="4" fill="transparent" />
                        )}
                        <text
                          x={clampedLblX}
                          y={clampedLblY}
                          textAnchor="start"
                          fontSize="10.5"
                          fontWeight="700"
                          fill="#0f172a"
                        >
                          {renderAlgebraSubSupTspans(fullLabel, axisLang, mode)}
                        </text>
                        {showPtDel && (
                          <AlgebraDeleteLabelBadge x={clampedLblX + lblW + 8} y={clampedLblY - 10} onDelete={() => onDeletePointLabel!(pt.id)} />
                        )}
                      </g>
                    )}
                  </g>
                );
              })}
          </>
        );
      })()}

      {scene.mode === 'number_line' && (() => {
        const padX = 42;
        const axisY = Math.round(H * 0.62);
        const span = Math.max(0.1, scene.xMax - scene.xMin);
        const mapX = (wx: number) => padX + ((wx - scene.xMin) / span) * (W - padX * 2);
        const step = Math.max(0.1, scene.stepX || 1);
        const ticks: number[] = [];
        for (let tx = Math.ceil(scene.xMin / step - 1e-6) * step; tx <= scene.xMax + 1e-6; tx += step) {
          ticks.push(Number(tx.toFixed(3)));
        }
        return (
          <>
            <line
              x1={padX - 16}
              y1={axisY}
              x2={W - padX + 16}
              y2={axisY}
              stroke="#0f172a"
              strokeWidth="2"
              markerStart={`url(#${uid}_arrow)`}
              markerEnd={`url(#${uid}_arrow)`}
            />
            {ticks.map((tx) => {
              const px = mapX(tx);
              return (
                <g key={`nl_${tx}`}>
                  <line x1={px} y1={axisY - 5} x2={px} y2={axisY + 5} stroke="#0f172a" strokeWidth="1.3" />
                  <text x={px} y={axisY + 20} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#334155">
                    {formatAlgebraNumber(tx, mode, 2)}
                  </text>
                </g>
              );
            })}
            {(scene.numberLineJumps || []).map((jp) => {
              const x1 = mapX(jp.from);
              const x2 = mapX(jp.to);
              const mx = (x1 + x2) / 2;
              const dist = Math.abs(x2 - x1);
              const arcH = Math.max(24, Math.min(68, dist * 0.42));
              const cy = jp.arcDirection === 'down' ? axisY + arcH : axisY - arcH;
              const col = jp.color || '#1d4ed8';
              const ly = jp.arcDirection === 'down' ? cy + 8 : (axisY + cy) / 2 - 4;
              return (
                <g key={jp.id}>
                  <path
                    d={`M ${x1} ${axisY - 4} Q ${mx} ${cy} ${x2} ${axisY - 5}`}
                    fill="none"
                    stroke={col}
                    strokeWidth="2.2"
                    markerEnd={`url(#${uid}_arrow)`}
                  />
                  {jp.label && (
                    <text x={mx} y={ly} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={col}>
                      {localizeAlgebraLabel(jp.label, mode, axisLang)}
                    </text>
                  )}
                </g>
              );
            })}
            {(scene.intervals || []).map((iv) => {
              const iy = axisY - (iv.yOffset || 0);
              const col = iv.color || '#1d4ed8';
              const x1 = iv.from === null ? padX - 12 : mapX(iv.from);
              const x2 = iv.to === null ? W - padX + 12 : mapX(iv.to);
              return (
                <g key={iv.id}>
                  <line
                    x1={x1}
                    y1={iy}
                    x2={x2}
                    y2={iy}
                    stroke={col}
                    strokeWidth="4.5"
                    markerStart={iv.from === null ? `url(#${uid}_arrow)` : undefined}
                    markerEnd={iv.to === null ? `url(#${uid}_arrow)` : undefined}
                  />
                  {iv.from !== null && (
                    <circle
                      cx={x1}
                      cy={iy}
                      r="5.5"
                      fill={iv.fromInclusive ? col : '#ffffff'}
                      stroke={col}
                      strokeWidth="2.4"
                    />
                  )}
                  {iv.to !== null && (
                    <circle
                      cx={x2}
                      cy={iy}
                      r="5.5"
                      fill={iv.toInclusive ? col : '#ffffff'}
                      stroke={col}
                      strokeWidth="2.4"
                    />
                  )}
                  {iv.label && (
                    <text x={(x1 + x2) / 2} y={iy - 11} textAnchor="middle" fontSize="11" fontWeight="700" fill={col}>
                      {localizeAlgebraLabel(iv.label, mode, axisLang)}
                    </text>
                  )}
                </g>
              );
            })}
          </>
        );
      })()}

      {scene.mode === 'balance_scale' && scene.balanceScale && (() => {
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

        const renderPan = (key: string, px: number, py: number, xCnt: number, cVal: number, lbl?: string) => {
          const panY = py + 52;
          const items: Array<{ txt: string; bg: string }> = [];
          for (let k = 0; k < Math.min(4, xCnt); k++) items.push({ txt: sym, bg: accent });
          if (xCnt > 4) items.push({ txt: `${formatAlgebraNumber(xCnt, mode)}${sym}`, bg: accent });
          if (cVal !== 0) items.push({ txt: formatAlgebraNumber(cVal, mode), bg: '#059669' });
          const bW = 28;
          const gap = 4;
          const tot = items.length * bW + Math.max(0, items.length - 1) * gap;
          return (
            <g key={key}>
              <line x1={px} y1={py} x2={px - 56} y2={panY} stroke="#475569" strokeWidth="1.6" />
              <line x1={px} y1={py} x2={px + 56} y2={panY} stroke="#475569" strokeWidth="1.6" />
              <path d={`M ${px - 68} ${panY} Q ${px} ${panY + 14} ${px + 68} ${panY} Z`} fill="#0f172a" />
              {items.map((it, idx) => {
                const bx = px - tot / 2 + idx * (bW + gap);
                const by = panY - 28;
                return (
                  <g key={`${key}_it_${idx}`}>
                    <rect x={bx} y={by} width={bW} height="24" rx="4" fill={it.bg} />
                    <text x={bx + bW / 2} y={by + 16} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">
                      {it.txt}
                    </text>
                  </g>
                );
              })}
              {lbl && (
                <text x={px} y={panY + 30} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
                  {localizeAlgebraLabel(lbl, mode, axisLang)}
                </text>
              )}
            </g>
          );
        };

        const eqSign = bs.tilt === 'balanced' ? '=' : bs.tilt === 'left_heavy' ? '>' : '<';
        return (
          <>
            {bs.leftLabel && bs.rightLabel && (
              <g>
                <rect x={cx - 110} y="18" width="220" height="30" rx="6" fill="#f8fafc" stroke={accent} strokeWidth="1.4" />
                <text x={cx} y="38" textAnchor="middle" fontSize="14" fontWeight="700" fill={accent}>
                  {`${localizeAlgebraLabel(bs.leftLabel, mode, axisLang)}  ${eqSign}  ${localizeAlgebraLabel(bs.rightLabel, mode, axisLang)}`}
                </text>
              </g>
            )}
            <rect x={cx - 95} y={fulcrumY} width="190" height="10" rx="4" fill="#334155" />
            <polygon points={`${cx - 24},${fulcrumY} ${cx + 24},${fulcrumY} ${cx},${beamY}`} fill="#64748b" />
            <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            <circle cx={cx} cy={beamY} r="6" fill={accent} />
            {renderPan('panL', lx, ly, bs.leftXCount, bs.leftConst, bs.leftLabel)}
            {renderPan('panR', rx, ry, bs.rightXCount, bs.rightConst, bs.rightLabel)}
          </>
        );
      })()}

      {scene.mode === 'function_table' && scene.functionTable && (() => {
        const ft = scene.functionTable;
        const accent = ft.accentColor || '#1d4ed8';
        const tblW = Math.min(W - 60, 440);
        const tblX = (W - tblW) / 2;
        let curY = 26;
        const titleY = ft.title ? curY : 0;
        if (ft.title) curY += 22;
        const ruleY = ft.ruleLabel ? curY : 0;
        if (ft.ruleLabel) curY += 22;
        const rowH = 34;
        const tblH = (ft.rows.length + 1) * rowH;

        return (
          <>
            {ft.title && (
              <text x={W / 2} y={titleY} textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#0f172a">
                {renderAlgebraSubSupTspans(localizeAlgebraLabel(ft.title, mode, axisLang), axisLang, mode)}
              </text>
            )}
            {ft.ruleLabel && (
              <g>
                <rect x={W / 2 - 120} y={ruleY - 14} width="240" height="24" rx="5" fill="#eff6ff" stroke={accent} strokeWidth="1.2" />
                <text x={W / 2} y={ruleY + 2} textAnchor="middle" fontSize="12" fontWeight="700" fill={accent}>
                  {renderAlgebraSubSupTspans(localizeAlgebraLabel(ft.ruleLabel, mode, axisLang), axisLang, mode)}
                </text>
              </g>
            )}
            <rect x={tblX} y={curY} width={tblW} height={tblH} rx="6" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <rect x={tblX} y={curY} width={tblW} height={rowH} fill="#f1f5f9" />
            <line x1={tblX + tblW / 2} y1={curY} x2={tblX + tblW / 2} y2={curY + tblH} stroke="#0f172a" strokeWidth="1.4" />
            <text x={tblX + tblW * 0.25} y={curY + 22} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#0f172a">
              {renderAlgebraSubSupTspans(localizeAlgebraLabel(ft.inputHeader, mode, axisLang), axisLang, mode)}
            </text>
            <text x={tblX + tblW * 0.75} y={curY + 22} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#0f172a">
              {renderAlgebraSubSupTspans(localizeAlgebraLabel(ft.outputHeader, mode, axisLang), axisLang, mode)}
            </text>
            {ft.rows.map((rw, idx) => {
              const ry = curY + (idx + 1) * rowH;
              return (
                <g
                  key={`ftr_${idx}`}
                  className={interactive && onDoubleClickTableRow ? 'cursor-pointer' : undefined}
                  onDoubleClick={(ev) => {
                    if (!interactive || !onDoubleClickTableRow) return;
                    ev.stopPropagation();
                    onDoubleClickTableRow(idx);
                  }}
                >
                  <rect x={tblX} y={ry} width={tblW} height={rowH} fill="transparent" />
                  <line x1={tblX} y1={ry} x2={tblX + tblW} y2={ry} stroke="#cbd5e1" strokeWidth="1.2" />
                  <text x={tblX + tblW * 0.25} y={ry + 22} textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
                    {renderAlgebraSubSupTspans(localizeAlgebraLabel(rw.input, mode, axisLang), axisLang, mode)}
                  </text>
                  <text x={tblX + tblW * 0.75} y={ry + 22} textAnchor="middle" fontSize="13" fontWeight="700" fill={accent}>
                    {renderAlgebraSubSupTspans(localizeAlgebraLabel(rw.output, mode, axisLang), axisLang, mode)}
                  </text>
                </g>
              );
            })}
          </>
        );
      })()}

      {scene.mode === 'venn' && scene.venn && (() => {
        const v = scene.venn;
        const accent = v.accentColor || '#1d4ed8';
        const shaded = new Set(v.shadedRegions || []);
        return (
          <>
            <rect x="24" y="20" width={W - 48} height={H - 40} rx="8" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
            <text x="40" y="42" fontSize="12.5" fontWeight="700" fill="#0f172a">
              {localizeAlgebraLabel(v.universalLabel, mode, axisLang)}
            </text>
            {v.regionTextU && (
              <text x={W - 44} y={H - 34} textAnchor="end" fontSize="13" fontWeight="700" fill="#334155">
                {localizeAlgebraLabel(v.regionTextU, mode, axisLang)}
              </text>
            )}
            {v.sets === 2 ? (() => {
              const cAx = W * 0.41;
              const cBx = W * 0.59;
              const cy = H * 0.54;
              const r = 84;
              return (
                <>
                  {shaded.has('AB') && (
                    <>
                      <clipPath id={`${uid}_vClipA`}>
                        <circle cx={cAx} cy={cy} r={r} />
                      </clipPath>
                      <circle cx={cBx} cy={cy} r={r} clipPath={`url(#${uid}_vClipA)`} fill={accent} fillOpacity="0.22" />
                    </>
                  )}
                  <circle cx={cAx} cy={cy} r={r} fill={shaded.has('A') ? accent : 'none'} fillOpacity={shaded.has('A') ? '0.16' : '1'} stroke="#1d4ed8" strokeWidth="2.2" />
                  <circle cx={cBx} cy={cy} r={r} fill={shaded.has('B') ? accent : 'none'} fillOpacity={shaded.has('B') ? '0.16' : '1'} stroke="#059669" strokeWidth="2.2" />
                  <text x={cAx - 50} y={cy - r - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1d4ed8">
                    {localizeAlgebraLabel(v.labelA, mode, axisLang)}
                  </text>
                  <text x={cBx + 50} y={cy - r - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill="#059669">
                    {localizeAlgebraLabel(v.labelB, mode, axisLang)}
                  </text>
                  {v.regionTextA && <text x={cAx - 36} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight="700">{localizeAlgebraLabel(v.regionTextA, mode, axisLang)}</text>}
                  {v.regionTextB && <text x={cBx + 36} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight="700">{localizeAlgebraLabel(v.regionTextB, mode, axisLang)}</text>}
                  {v.regionTextAB && <text x={W / 2} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight="700">{localizeAlgebraLabel(v.regionTextAB, mode, axisLang)}</text>}
                </>
              );
            })() : (() => {
              const cxA = W * 0.43;
              const cyA = H * 0.44;
              const cxB = W * 0.57;
              const cyB = H * 0.44;
              const cxC = W * 0.50;
              const cyC = H * 0.65;
              const r = 74;
              return (
                <>
                  {shaded.has('ABC') && (
                    <>
                      <clipPath id={`${uid}_vcA`}><circle cx={cxA} cy={cyA} r={r} /></clipPath>
                      <clipPath id={`${uid}_vcB`}><circle cx={cxB} cy={cyB} r={r} /></clipPath>
                      <g clipPath={`url(#${uid}_vcA)`}>
                        <circle cx={cxC} cy={cyC} r={r} clipPath={`url(#${uid}_vcB)`} fill={accent} fillOpacity="0.28" />
                      </g>
                    </>
                  )}
                  <circle cx={cxA} cy={cyA} r={r} fill="none" stroke="#1d4ed8" strokeWidth="2.1" />
                  <circle cx={cxB} cy={cyB} r={r} fill="none" stroke="#059669" strokeWidth="2.1" />
                  <circle cx={cxC} cy={cyC} r={r} fill="none" stroke="#d97706" strokeWidth="2.1" />
                  <text x={cxA - 65} y={cyA - 52} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1d4ed8">{localizeAlgebraLabel(v.labelA, mode, axisLang)}</text>
                  <text x={cxB + 65} y={cyB - 52} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#059669">{localizeAlgebraLabel(v.labelB, mode, axisLang)}</text>
                  {v.labelC && <text x={cxC} y={cyC + r + 16} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#b45309">{localizeAlgebraLabel(v.labelC, mode, axisLang)}</text>}
                  {v.regionTextA && <text x={cxA - 32} y={cyA - 12} textAnchor="middle" fontSize="13.5" fontWeight="700">{localizeAlgebraLabel(v.regionTextA, mode, axisLang)}</text>}
                  {v.regionTextB && <text x={cxB + 32} y={cyB - 12} textAnchor="middle" fontSize="13.5" fontWeight="700">{localizeAlgebraLabel(v.regionTextB, mode, axisLang)}</text>}
                  {v.regionTextC && <text x={cxC} y={cyC + 36} textAnchor="middle" fontSize="13.5" fontWeight="700">{localizeAlgebraLabel(v.regionTextC, mode, axisLang)}</text>}
                  {v.regionTextAB && <text x={W * 0.50} y={cyA - 22} textAnchor="middle" fontSize="12.5" fontWeight="700">{localizeAlgebraLabel(v.regionTextAB, mode, axisLang)}</text>}
                  {v.regionTextAC && <text x={W * 0.435} y={H * 0.58} textAnchor="middle" fontSize="12.5" fontWeight="700">{localizeAlgebraLabel(v.regionTextAC, mode, axisLang)}</text>}
                  {v.regionTextBC && <text x={W * 0.565} y={H * 0.58} textAnchor="middle" fontSize="12.5" fontWeight="700">{localizeAlgebraLabel(v.regionTextBC, mode, axisLang)}</text>}
                  {v.regionTextABC && <text x={W * 0.50} y={H * 0.53} textAnchor="middle" fontSize="13.5" fontWeight="800" fill={accent}>{localizeAlgebraLabel(v.regionTextABC, mode, axisLang)}</text>}
                </>
              );
            })()}
          </>
        );
      })()}

      {scene.mode === 'chart' && (
        scene.chartKind === 'bell_curve' && scene.bellCurve ? (() => {
          const bc = scene.bellCurve;
          const zMin = -3.5;
          const zMax = 3.5;
          const normalPdf = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
          const mapZx = (z: number) => box.padL + ((z - zMin) / (zMax - zMin)) * box.plotW;
          const mapZy = (y: number) => box.padT + box.plotH - (y / 0.46) * box.plotH;
          const baseY = mapZy(0);

          let shadePath: string | null = null;
          if (typeof bc.shadeFromZ === 'number' && typeof bc.shadeToZ === 'number') {
            const sA = Math.max(zMin, Math.min(bc.shadeFromZ, bc.shadeToZ));
            const sB = Math.min(zMax, Math.max(bc.shadeFromZ, bc.shadeToZ));
            const d: string[] = [`M ${mapZx(sA)} ${baseY}`];
            for (let i = 0; i <= 80; i++) {
              const z = sA + ((sB - sA) * i) / 80;
              d.push(`L ${mapZx(z).toFixed(2)} ${mapZy(normalPdf(z)).toFixed(2)}`);
            }
            d.push(`L ${mapZx(sB)} ${baseY} Z`);
            shadePath = d.join(' ');
          }
          const curvePts: string[] = [];
          for (let i = 0; i <= 140; i++) {
            const z = zMin + ((zMax - zMin) * i) / 140;
            curvePts.push(`${mapZx(z).toFixed(2)},${mapZy(normalPdf(z)).toFixed(2)}`);
          }
          return (
            <>
              {shadePath && <path d={shadePath} fill="#2563eb" fillOpacity="0.22" />}
              <line x1={box.padL} y1={baseY} x2={box.padL + box.plotW} y2={baseY} stroke="#0f172a" strokeWidth="1.6" />
              <polyline points={curvePts.join(' ')} fill="none" stroke="#1d4ed8" strokeWidth="2.5" />
              {bc.showStdMarkers !== false &&
                [-3, -2, -1, 0, 1, 2, 3].map((z) => {
                  const px = mapZx(z);
                  const py = mapZy(normalPdf(z));
                  return (
                    <g key={z}>
                      <line x1={px} y1={baseY} x2={px} y2={py} stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                      <text x={px} y={baseY + 16} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#334155">
                        {formatAlgebraNumber(bc.mean + z * bc.stdDev, mode, 1)}
                      </text>
                    </g>
                  );
                })}
              {bc.label && (
                <text x={W / 2} y="20" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                  {localizeAlgebraLabel(bc.label, mode, axisLang)}
                </text>
              )}
            </>
          );
        })() : (() => {
          const bars = scene.chartBars || [];
          const maxVal = Math.max(1, scene.yMax || Math.max(...bars.map((b) => b.value), 10));
          const baseY = box.padT + box.plotH;
          const slotW = bars.length > 0 ? box.plotW / bars.length : box.plotW;
          const barW = scene.chartKind === 'histogram' ? slotW - 2 : slotW * 0.62;
          return (
            <>
              {[0, 1, 2, 3, 4].map((i) => {
                const val = (maxVal * i) / 4;
                const py = baseY - (val / maxVal) * box.plotH;
                return (
                  <g key={i}>
                    <line x1={box.padL} y1={py} x2={box.padL + box.plotW} y2={py} stroke="#e2e8f0" strokeWidth="1" />
                    <text x={box.padL - 8} y={py + 3.5} textAnchor="end" fontSize="10" fill="#475569">
                      {formatAlgebraNumber(val, mode, 0)}
                    </text>
                  </g>
                );
              })}
              <line x1={box.padL} y1={baseY} x2={box.padL + box.plotW} y2={baseY} stroke="#0f172a" strokeWidth="1.6" />
              <line x1={box.padL} y1={box.padT} x2={box.padL} y2={baseY} stroke="#0f172a" strokeWidth="1.6" />
              {bars.map((b, idx) => {
                const bx = box.padL + idx * slotW + (slotW - barW) / 2;
                const bh = Math.max(2, (b.value / maxVal) * box.plotH);
                const by = baseY - bh;
                return (
                  <g key={b.id}>
                    <rect
                      x={bx}
                      y={by}
                      width={barW}
                      height={bh}
                      fill={b.color || '#2563eb'}
                      fillOpacity="0.86"
                      stroke="#0f172a"
                      strokeWidth="0.9"
                    />
                    <text x={bx + barW / 2} y={by - 5} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
                      {formatAlgebraNumber(b.value, mode, 1)}
                    </text>
                    <text x={bx + barW / 2} y={baseY + 16} textAnchor="middle" fontSize="10" fontWeight="600" fill="#334155">
                      {localizeAlgebraLabel(b.label, mode, axisLang)}
                    </text>
                  </g>
                );
              })}
            </>
          );
        })()
      )}

      {scene.mode === 'matrix_panel' && scene.matrix && (() => {
        const m = scene.matrix;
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

        const m1X = startX + leftLblW + scalarW;
        const opX = m1X + matW;
        const secondStartX = opX + opW;
        const resStartX = secondStartX + secondW;

        return (
          <>
            {m.title && (
              <text x={W / 2} y="28" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#0f172a">
                {renderAlgebraSubSupTspans(localizeAlgebraLabel(m.title, mode, axisLang), axisLang, mode)}
              </text>
            )}
            {m.leftLabel && (
              <text x={startX + leftLblW - 8} y={startY + matH / 2 + 6} textAnchor="end" fontSize="16" fontWeight="700" fill="#0f172a">
                {renderAlgebraSubSupTspans(localizeAlgebraLabel(m.leftLabel, mode, axisLang), axisLang, mode)}
              </text>
            )}
            {m.scalarLeft && (
              <text x={startX + leftLblW + scalarW / 2} y={startY + matH / 2 + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#1d4ed8">
                {renderAlgebraSubSupTspans(localizeAlgebraLabel(m.scalarLeft, mode, axisLang), axisLang, mode)}
              </text>
            )}
            {renderMatrixReact('m1', m1X, startY, matW, matH, m.brackets, m.rows, mode, axisLang, interactive, onDoubleClickMatrixCell)}
            {m.operatorRight && (
              <text x={opX + 17} y={startY + matH / 2 + 6} textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">
                {m.operatorRight}
              </text>
            )}
            {hasSecond &&
              m.secondRows &&
              renderMatrixReact('m2', secondStartX, startY, secondW, matH, m.brackets, m.secondRows, mode, axisLang, interactive, onDoubleClickMatrixCell)}
            {hasResultRows && m.resultRows ? (
              <>
                <text x={resStartX + 15} y={startY + matH / 2 + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill="#1d4ed8">
                  =
                </text>
                {renderMatrixReact(
                  'mres',
                  resStartX + 30,
                  startY,
                  resRowsW,
                  matH,
                  m.brackets === 'determinant' ? 'square' : m.brackets,
                  m.resultRows,
                  mode,
                  axisLang
                )}
              </>
            ) : m.resultLabel ? (
              <text x={resStartX + 14} y={startY + matH / 2 + 6} fontSize="17" fontWeight="700" fill="#1d4ed8">
                {renderAlgebraSubSupTspans(localizeAlgebraLabel(m.resultLabel, mode, axisLang), axisLang, mode)}
              </text>
            ) : null}
          </>
        );
      })()}

      {/* Annotations (Draggable in interactive mode) */}
      {(scene.annotations || []).map((an) => {
        const txt = localizeAlgebraLabel(an.text, mode, axisLang);
        const fs = an.fontSize || 12;
        const estW = Math.max(36, Math.ceil(estimateAlgebraTextWidth(txt, fs) + 16));
        const estH = fs + 11;
        const clampedX = Math.max(estW / 2 + 6, Math.min(W - estW / 2 - 6, an.x));
        const clampedY = Math.max(estH / 2 + 6, Math.min(H - estH / 2 - 6, an.y));
        const isSel = selectedAnnotationId === an.id;
        const anKey = `an_${an.id}`;
        const showAnDel = interactive && Boolean(onDeleteAnnotation) && (isSel || hoverLabelKey === anKey);
        return (
          <g
            key={an.id}
            className={interactive ? 'cursor-grab active:cursor-grabbing' : undefined}
            onPointerEnter={() => interactive && setHoverLabelKey(anKey)}
            onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === anKey ? null : k))}
            onPointerDown={(ev) => {
              if (!interactive || !isPrimaryPointer(ev)) return;
              ev.stopPropagation();
              capturePointerSafe(activeSvgRef.current, ev.pointerId);
              const svgPt = getSvgCoords(activeSvgRef.current, ev.clientX, ev.clientY, W, H);
              onSelectAnnotation?.(an.id);
              dragRef.current = {
                kind: 'annotation',
                id: an.id,
                startX: svgPt.x,
                startY: svgPt.y,
                origDx: 0,
                origDy: 0,
                moved: false,
              };
            }}
            onClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onSelectAnnotation?.(an.id);
            }}
            onDoubleClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onDoubleClickAnnotation?.(an.id);
            }}
          >
            {(an.boxStyle && an.boxStyle !== 'none') || isSel ? (
              <rect
                x={clampedX - estW / 2}
                y={clampedY - estH / 2}
                width={estW}
                height={estH}
                rx="5"
                fill={an.bgColor || (isSel ? '#eff6ff' : '#f8fafc')}
                stroke={isSel ? '#2563eb' : an.borderColor || an.color || '#0f172a'}
                strokeWidth={isSel ? 1.6 : 1.2}
                strokeDasharray={an.boxStyle === 'dashed' ? '4 3' : undefined}
              />
            ) : null}
            <text
              x={clampedX}
              y={clampedY + fs * 0.34}
              textAnchor="middle"
              fontSize={fs}
              fontWeight={an.fontWeight || 'bold'}
              fill={an.color || '#0f172a'}
              style={{ direction: axisLang === 'ar' ? 'rtl' : 'ltr' }}
            >
              {renderAlgebraSubSupTspans(txt, axisLang, mode)}
            </text>
            {showAnDel && (
              <AlgebraDeleteLabelBadge x={clampedX + estW / 2 + 2} y={clampedY - estH / 2 - 2} onDelete={() => onDeleteAnnotation!(an.id)} />
            )}
          </g>
        );
      })}
    </svg>
  );
};
