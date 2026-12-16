import React, { useState } from 'react';
import {
  buildAngleArcInfo,
  buildRightAngleSquarePath,
  computeGeometryTextBoxMetrics,
  formatAngleDisplayText,
  formatGeometryText,
  getAngleDisplayLabel,
  getSceneCentroid,
  getSegmentDisplayLabel,
  getSegmentLabelPosition,
} from '../lib/geometryEngine';
import type { GeometryPoint, GeometryScene } from '../types/exam';

function capturePointerSafe(el: Element | null | undefined, pointerId: number) {
  try {
    el?.setPointerCapture?.(pointerId);
  } catch {
    // ignore if synthetic/detached
  }
}

function DeleteLabelBadge({ x, y, onDelete }: { x: number; y: number; onDelete: () => void }) {
  return (
    <g
      data-hit-role="delete_label"
      className="cursor-pointer"
      transform={`translate(${x}, ${y})`}
      onPointerDown={(e) => {
        e.stopPropagation();
      }}
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
    >
      <circle r={8} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} data-hit-role="delete_label" />
      <path d="M -3 -3 L 3 3 M 3 -3 L -3 3" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" data-hit-role="delete_label" />
    </g>
  );
}

function renderCongruenceTicks(p1: GeometryPoint, p2: GeometryPoint, ticks: number, color: string) {
  if (!ticks) return null;
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const lines: React.ReactNode[] = [];
  const spacing = 5;
  const halfLen = 6;
  const startOffset = -((ticks - 1) * spacing) / 2;

  for (let i = 0; i < ticks; i++) {
    const off = startOffset + i * spacing;
    const cx = mx + ux * off;
    const cy = my + uy * off;
    lines.push(
      <line
        key={i}
        x1={cx - nx * halfLen}
        y1={cy - ny * halfLen}
        x2={cx + nx * halfLen}
        y2={cy + ny * halfLen}
        stroke={color}
        strokeWidth={1.8}
      />
    );
  }
  return <g>{lines}</g>;
}

function renderParallelArrows(p1: GeometryPoint, p2: GeometryPoint, count: number, color: string) {
  if (!count) return null;
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const arrows: React.ReactNode[] = [];
  const spacing = 7;
  const startOffset = -((count - 1) * spacing) / 2;

  for (let i = 0; i < count; i++) {
    const off = startOffset + i * spacing;
    const tipX = mx + ux * (off + 4);
    const tipY = my + uy * (off + 4);
    const backX = mx + ux * (off - 4);
    const backY = my + uy * (off - 4);
    arrows.push(
      <polyline
        key={i}
        points={`${backX + nx * 5},${backY + ny * 5} ${tipX},${tipY} ${backX - nx * 5},${backY - ny * 5}`}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
      />
    );
  }
  return <g>{arrows}</g>;
}

function renderSegmentArrowHead(tip: GeometryPoint, away: GeometryPoint, color: string) {
  const dx = tip.x - away.x;
  const dy = tip.y - away.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return null;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const backX = tip.x - ux * 10;
  const backY = tip.y - uy * 10;
  return (
    <polygon
      points={`${tip.x},${tip.y} ${backX + nx * 4.5},${backY + ny * 4.5} ${backX - nx * 4.5},${backY - ny * 4.5}`}
      fill={color}
    />
  );
}

export function GeometrySvgRenderer({
  scene,
  className = '',
  interactive = false,
  selectedPointId,
  selectedSegmentId,
  selectedCircleId,
  selectedAngleId,
  selectedLabelId,
  onPointPointerDown,
  onPointLabelPointerDown,
  onPointClick,
  onPointDoubleClick,
  onSegmentClick,
  onSegmentDoubleClick,
  onSegmentLabelPointerDown,
  onCircleClick,
  onCircleDoubleClick,
  onCircleLabelPointerDown,
  onCircleRadiusPointerDown,
  onAngleClick,
  onAngleDoubleClick,
  onAngleLabelPointerDown,
  onLabelPointerDown,
  onLabelClick,
  onLabelDoubleClick,
  onDeletePointLabel,
  onDeleteSegmentLabel,
  onDeleteCircleLabel,
  onDeleteAngleLabel,
  onDeleteFreeLabel,
  onCanvasClick,
  onCanvasPointerDown,
  onCanvasPointerMove,
  onCanvasPointerUp,
  draftPreview,
  snapGuides,
  svgRef,
}: {
  scene: GeometryScene;
  className?: string;
  interactive?: boolean;
  selectedPointId?: string | null;
  selectedSegmentId?: string | null;
  selectedCircleId?: string | null;
  selectedAngleId?: string | null;
  selectedLabelId?: string | null;
  onPointPointerDown?: (pointId: string, e: React.PointerEvent<SVGGElement>) => void;
  onPointLabelPointerDown?: (pointId: string, e: React.PointerEvent<SVGTextElement>) => void;
  onPointClick?: (pointId: string, e: React.MouseEvent<SVGGElement>) => void;
  onPointDoubleClick?: (pointId: string, e: React.MouseEvent<SVGGElement>) => void;
  onSegmentClick?: (segmentId: string, e: React.MouseEvent<SVGGElement>) => void;
  onSegmentDoubleClick?: (segmentId: string, e: React.MouseEvent<SVGGElement>) => void;
  onSegmentLabelPointerDown?: (segmentId: string, e: React.PointerEvent<SVGElement>) => void;
  onCircleClick?: (circleId: string, e: React.MouseEvent<SVGGElement>) => void;
  onCircleDoubleClick?: (circleId: string, e: React.MouseEvent<SVGGElement>) => void;
  onCircleLabelPointerDown?: (circleId: string, e: React.PointerEvent<SVGElement>) => void;
  onCircleRadiusPointerDown?: (circleId: string, e: React.PointerEvent<SVGCircleElement>) => void;
  onAngleClick?: (angleId: string, e: React.MouseEvent<SVGGElement>) => void;
  onAngleDoubleClick?: (angleId: string, e: React.MouseEvent<SVGGElement>) => void;
  onAngleLabelPointerDown?: (angleId: string, e: React.PointerEvent<SVGElement>) => void;
  onLabelPointerDown?: (labelId: string, e: React.PointerEvent<SVGElement>) => void;
  onLabelClick?: (labelId: string, e: React.MouseEvent<SVGElement>) => void;
  onLabelDoubleClick?: (labelId: string, e: React.MouseEvent<SVGElement>) => void;
  onDeletePointLabel?: (pointId: string) => void;
  onDeleteSegmentLabel?: (segmentId: string) => void;
  onDeleteCircleLabel?: (circleId: string) => void;
  onDeleteAngleLabel?: (angleId: string) => void;
  onDeleteFreeLabel?: (labelId: string) => void;
  onCanvasClick?: (x: number, y: number) => void;
  onCanvasPointerDown?: (x: number, y: number, e: React.PointerEvent<SVGSVGElement>) => void;
  onCanvasPointerMove?: (x: number, y: number) => void;
  onCanvasPointerUp?: (x: number, y: number) => void;
  draftPreview?: {
    kind?: 'line' | 'circle';
    from: { x: number; y: number };
    to: { x: number; y: number };
    radiusPx?: number;
    labelText?: string;
  } | null;
  snapGuides?: {
    x?: number;
    y?: number;
    midpointHighlight?: { x: number; y: number };
    intersectionSnap?: { x: number; y: number };
  } | null;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}) {
  const [hoverLabelKey, setHoverLabelKey] = useState<string | null>(null);
  const pointMap = new Map(scene.points.map((p) => [p.id, p]));
  const centroid = getSceneCentroid(scene);
  const textDir: 'rtl' | 'ltr' = scene.numeralMode === 'arabic_indic' ? 'rtl' : 'ltr';

  const getSvgCoords = (e: React.MouseEvent<SVGSVGElement> | React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = scene.width / (rect.width || 1);
    const scaleY = scene.height / (rect.height || 1);
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onCanvasClick) return;
    const { x, y } = getSvgCoords(e);
    onCanvasClick(x, y);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !onCanvasPointerDown) return;
    const { x, y } = getSvgCoords(e);
    onCanvasPointerDown(x, y, e);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !onCanvasPointerMove) return;
    const { x, y } = getSvgCoords(e);
    onCanvasPointerMove(x, y);
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !onCanvasPointerUp) return;
    const { x, y } = getSvgCoords(e);
    onCanvasPointerUp(x, y);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      className={`select-none bg-white [direction:ltr] touch-none ${className}`}
      onClick={handleSvgClick}
      onPointerDown={handleSvgPointerDown}
      onPointerMove={handleSvgPointerMove}
      onPointerUp={handleSvgPointerUp}
      onPointerCancel={handleSvgPointerUp}
    >
      {/* Optional Coordinate Grid */}
      {scene.showGrid && (
        <g stroke="#e2e8f0" strokeWidth={0.8}>
          {Array.from({ length: Math.floor(scene.width / 20) + 1 }).map((_, idx) => (
            <line key={`vg-${idx}`} x1={idx * 20} y1={0} x2={idx * 20} y2={scene.height} />
          ))}
          {Array.from({ length: Math.floor(scene.height / 20) + 1 }).map((_, idx) => (
            <line key={`hg-${idx}`} x1={0} y1={idx * 20} x2={scene.width} y2={idx * 20} />
          ))}
        </g>
      )}

      {/* Optional Cartesian Axes */}
      {scene.showAxes && (
        <g stroke="#64748b" strokeWidth={1.5}>
          <line x1={12} y1={scene.height / 2} x2={scene.width - 12} y2={scene.height / 2} />
          <line x1={scene.width / 2} y1={12} x2={scene.width / 2} y2={scene.height - 12} />
          <text x={scene.width - 18} y={scene.height / 2 - 8} direction={textDir} unicodeBidi="isolate" fontSize={11} fontWeight="bold" fill="#475569" stroke="none">
            {scene.numeralMode === 'arabic_indic' ? 'س' : 'x'}
          </text>
          <text x={scene.width / 2 + 10} y={20} direction={textDir} unicodeBidi="isolate" fontSize={11} fontWeight="bold" fill="#475569" stroke="none">
            {scene.numeralMode === 'arabic_indic' ? 'ص' : 'y'}
          </text>
        </g>
      )}

      {/* Filled / Shaded Polygon Regions */}
      {(scene.fills || []).map((f) => {
        const pts = f.pointIds.map((id) => pointMap.get(id)).filter(Boolean) as GeometryPoint[];
        if (pts.length < 3) return null;
        return (
          <polygon
            key={f.id}
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill={f.fillColor}
            stroke="none"
          />
        );
      })}

      {/* Circles */}
      {scene.circles.map((c) => {
        const center = pointMap.get(c.centerId);
        if (!center) return null;
        const isSel = interactive && selectedCircleId === c.id;
        return (
          <g
            key={c.id}
            className={interactive && onCircleClick ? 'cursor-pointer' : ''}
            onClick={(e) => {
              if (!interactive || !onCircleClick) return;
              e.stopPropagation();
              onCircleClick(c.id, e);
            }}
            onDoubleClick={(e) => {
              if (!interactive || !onCircleDoubleClick) return;
              e.stopPropagation();
              onCircleDoubleClick(c.id, e);
            }}
          >
            {interactive && (
              <circle
                cx={center.x}
                cy={center.y}
                r={c.radius}
                fill="none"
                stroke="transparent"
                strokeWidth={10}
              />
            )}
            <circle
              cx={center.x}
              cy={center.y}
              r={c.radius}
              fill={c.fillColor || 'none'}
              stroke={isSel ? '#2563eb' : c.color || '#0f172a'}
              strokeWidth={isSel ? 2.6 : 2}
              strokeDasharray={c.style === 'dashed' ? '6 4' : undefined}
            />
            {c.label && !c.hideLabel && (() => {
              const cLblX = center.x + (c.labelDx ?? 0);
              const cLblY = center.y - c.radius - 10 + (c.labelDy ?? 0);
              const cLblKey = `cir_${c.id}`;
              const showCirDel = interactive && Boolean(onDeleteCircleLabel) && (isSel || hoverLabelKey === cLblKey);
              return (
                <g
                  className={interactive && onCircleLabelPointerDown ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(cLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === cLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onCircleLabelPointerDown) return;
                    e.stopPropagation();
                    capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                    onCircleLabelPointerDown(c.id, e);
                  }}
                >
                  {interactive && onCircleLabelPointerDown && (
                    <rect
                      x={cLblX - 38}
                      y={cLblY - 12}
                      width={76}
                      height={22}
                      rx={4}
                      fill="transparent"
                    />
                  )}
                  <text
                    x={cLblX}
                    y={cLblY}
                    textAnchor="middle"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={12}
                    fontWeight="bold"
                    fill={isSel ? '#2563eb' : c.color || '#0f172a'}
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                  >
                    {c.label.includes('°')
                      ? formatAngleDisplayText(c.label, scene.numeralMode, true)
                      : formatGeometryText(c.label, scene.numeralMode)}
                  </text>
                  {showCirDel && (
                    <DeleteLabelBadge x={cLblX + 34} y={cLblY - 12} onDelete={() => onDeleteCircleLabel!(c.id)} />
                  )}
                </g>
              );
            })()}
            {interactive && isSel && onCircleRadiusPointerDown && (
              <>
                <circle
                  cx={center.x + c.radius}
                  cy={center.y}
                  r={5.5}
                  fill="#ffffff"
                  stroke="#2563eb"
                  strokeWidth={2}
                  className="cursor-ew-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                    onCircleRadiusPointerDown(c.id, e);
                  }}
                />
                <circle
                  cx={center.x}
                  cy={center.y - c.radius}
                  r={5.5}
                  fill="#ffffff"
                  stroke="#2563eb"
                  strokeWidth={2}
                  className="cursor-ns-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                    onCircleRadiusPointerDown(c.id, e);
                  }}
                />
              </>
            )}
          </g>
        );
      })}

      {/* Angles */}
      {scene.angles.map((ang) => {
        const a = pointMap.get(ang.aId);
        const v = pointMap.get(ang.vertexId);
        const c = pointMap.get(ang.cId);
        if (!a || !v || !c) return null;
        const isSel = interactive && selectedAngleId === ang.id;
        const color = isSel ? '#2563eb' : ang.color || '#0f172a';
        if (ang.isRight) {
          return (
            <g
              key={ang.id}
              className={interactive && onAngleClick ? 'cursor-pointer' : ''}
              onClick={(e) => {
                if (!interactive || !onAngleClick) return;
                e.stopPropagation();
                onAngleClick(ang.id, e);
              }}
              onDoubleClick={(e) => {
                if (!interactive || !onAngleDoubleClick) return;
                e.stopPropagation();
                onAngleDoubleClick(ang.id, e);
              }}
            >
              <path
                d={buildRightAngleSquarePath(a, v, c)}
                fill="none"
                stroke={color}
                strokeWidth={isSel ? 2.2 : 1.6}
              />
            </g>
          );
        }
        const info = buildAngleArcInfo(a, v, c);
        const lbl = getAngleDisplayLabel(ang, a, v, c, scene, true);
        return (
          <g
            key={ang.id}
            className={interactive && onAngleClick ? 'cursor-pointer' : ''}
            onClick={(e) => {
              if (!interactive || !onAngleClick) return;
              e.stopPropagation();
              onAngleClick(ang.id, e);
            }}
            onDoubleClick={(e) => {
              if (!interactive || !onAngleDoubleClick) return;
              e.stopPropagation();
              onAngleDoubleClick(ang.id, e);
            }}
          >
            {interactive && <path d={info.path} fill="none" stroke="transparent" strokeWidth={10} />}
            <path d={info.path} fill="none" stroke={color} strokeWidth={isSel ? 2.3 : 1.65} />
            {lbl && (() => {
              const angX = info.labelX + (ang.labelDx ?? 0);
              const angY = info.labelY + (ang.labelDy ?? 0);
              const angLblKey = `ang_${ang.id}`;
              const showAngDel = interactive && Boolean(onDeleteAngleLabel) && (isSel || hoverLabelKey === angLblKey);
              return (
                <g
                  className={interactive && onAngleLabelPointerDown ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(angLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === angLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onAngleLabelPointerDown) return;
                    e.stopPropagation();
                    capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                    onAngleLabelPointerDown(ang.id, e);
                  }}
                >
                  {interactive && onAngleLabelPointerDown && (
                    <circle cx={angX} cy={angY} r={16} fill="transparent" />
                  )}
                  <text
                    x={angX}
                    y={angY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={12.5}
                    fontWeight="bold"
                    fill={color}
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                  >
                    {lbl}
                  </text>
                  {showAngDel && (
                    <DeleteLabelBadge x={angX + 20} y={angY - 12} onDelete={() => onDeleteAngleLabel!(ang.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Segments */}
      {scene.segments.map((seg) => {
        const p1 = pointMap.get(seg.fromId);
        const p2 = pointMap.get(seg.toId);
        if (!p1 || !p2) return null;
        const isSel = interactive && selectedSegmentId === seg.id;
        const color = isSel ? '#2563eb' : seg.color || '#0f172a';
        const lbl = getSegmentDisplayLabel(seg, p1, p2, scene);
        const pos = lbl ? getSegmentLabelPosition(seg, p1, p2, centroid) : null;

        return (
          <g
            key={seg.id}
            className={interactive && onSegmentClick ? 'cursor-pointer' : ''}
            onClick={(e) => {
              if (!interactive || !onSegmentClick) return;
              e.stopPropagation();
              onSegmentClick(seg.id, e);
            }}
            onDoubleClick={(e) => {
              if (!interactive || !onSegmentDoubleClick) return;
              e.stopPropagation();
              onSegmentDoubleClick(seg.id, e);
            }}
          >
            {interactive && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="transparent"
                strokeWidth={12}
                strokeLinecap="round"
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color}
              strokeWidth={isSel ? 2.8 : 2.1}
              strokeLinecap="round"
              strokeDasharray={seg.style === 'dashed' ? '6 4' : undefined}
            />
            {seg.arrowStart && renderSegmentArrowHead(p1, p2, color)}
            {seg.arrowEnd && renderSegmentArrowHead(p2, p1, color)}
            {renderCongruenceTicks(p1, p2, seg.ticks || 0, color)}
            {renderParallelArrows(p1, p2, seg.parallelArrows || 0, color)}
            {lbl && pos && (() => {
              const segLblKey = `seg_${seg.id}`;
              const showSegDel = interactive && Boolean(onDeleteSegmentLabel) && (isSel || hoverLabelKey === segLblKey);
              return (
                <g
                  className={interactive && onSegmentLabelPointerDown ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(segLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === segLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onSegmentLabelPointerDown) return;
                    e.stopPropagation();
                    capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                    onSegmentLabelPointerDown(seg.id, e);
                  }}
                >
                  {interactive && onSegmentLabelPointerDown && (
                    <rect x={pos.x - 32} y={pos.y - 13} width={64} height={26} rx={4} fill="transparent" />
                  )}
                  <text
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={12.5}
                    fontWeight="bold"
                    fill={color}
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4.5}
                    strokeLinejoin="round"
                  >
                    {lbl}
                  </text>
                  {showSegDel && (
                    <DeleteLabelBadge x={pos.x + 26} y={pos.y - 12} onDelete={() => onDeleteSegmentLabel!(seg.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Live Rubber-Band Preview while drawing segments / polylines / circles */}
      {interactive && draftPreview && (
        <g pointerEvents="none">
          {draftPreview.kind === 'circle' ? (
            <>
              <circle
                cx={draftPreview.from.x}
                cy={draftPreview.from.y}
                r={draftPreview.radiusPx ?? Math.max(12, Math.round(Math.hypot(draftPreview.to.x - draftPreview.from.x, draftPreview.to.y - draftPreview.from.y)))}
                fill="rgba(37, 99, 235, 0.04)"
                stroke="#2563eb"
                strokeWidth={1.8}
                strokeDasharray="5 4"
              />
              <circle cx={draftPreview.from.x} cy={draftPreview.from.y} r={3} fill="#2563eb" />
              <line
                x1={draftPreview.from.x}
                y1={draftPreview.from.y}
                x2={draftPreview.to.x}
                y2={draftPreview.to.y}
                stroke="#2563eb"
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
              {draftPreview.labelText && (
                <text
                  x={draftPreview.from.x}
                  y={draftPreview.from.y - (draftPreview.radiusPx ?? 40) - 10}
                  textAnchor="middle"
                  direction={textDir}
                  unicodeBidi="isolate"
                  fontSize={11.5}
                  fontWeight="bold"
                  fill="#1d4ed8"
                  paintOrder="stroke"
                  stroke="#ffffff"
                  strokeWidth={4}
                  strokeLinejoin="round"
                >
                  {draftPreview.labelText}
                </text>
              )}
            </>
          ) : (
            <>
              <line
                x1={draftPreview.from.x}
                y1={draftPreview.from.y}
                x2={draftPreview.to.x}
                y2={draftPreview.to.y}
                stroke="#2563eb"
                strokeWidth={1.8}
                strokeDasharray="5 4"
              />
              <circle cx={draftPreview.to.x} cy={draftPreview.to.y} r={3.5} fill="#2563eb" />
              {draftPreview.labelText && (
                <text
                  x={(draftPreview.from.x + draftPreview.to.x) / 2}
                  y={(draftPreview.from.y + draftPreview.to.y) / 2 - 12}
                  textAnchor="middle"
                  direction={textDir}
                  unicodeBidi="isolate"
                  fontSize={11.5}
                  fontWeight="bold"
                  fill="#1d4ed8"
                  paintOrder="stroke"
                  stroke="#ffffff"
                  strokeWidth={4}
                  strokeLinejoin="round"
                >
                  {draftPreview.labelText}
                </text>
              )}
            </>
          )}
        </g>
      )}

      {/* Custom Free Labels & Multiline Framed/Frameless Text Boxes */}
      {scene.labels.map((lbl) => {
        const isLblSel = interactive && selectedLabelId === lbl.id;
        const displayText = lbl.text.includes('°')
          ? formatAngleDisplayText(lbl.text, scene.numeralMode, true)
          : formatGeometryText(lbl.text, scene.numeralMode);
        const fSize = lbl.fontSize || 13;
        const fWeight = lbl.fontWeight === 'normal' ? 'normal' : 'bold';
        const boxStyle = lbl.boxStyle || 'none';
        const hasBg = Boolean(lbl.bgColor && lbl.bgColor !== 'transparent');
        const hasVisibleBox = boxStyle !== 'none' || hasBg;
        const metrics = computeGeometryTextBoxMetrics(displayText, fSize, lbl.padding ?? 8);
        const startY = -((metrics.lines.length - 1) * metrics.lineHeight) / 2 + fSize * 0.35;

        const freeLblKey = `lbl_${lbl.id}`;
        const showFreeDel = interactive && Boolean(onDeleteFreeLabel) && (isLblSel || hoverLabelKey === freeLblKey);
        return (
          <g
            key={lbl.id}
            transform={`translate(${lbl.x}, ${lbl.y})`}
            className={interactive && onLabelPointerDown ? 'cursor-grab active:cursor-grabbing' : ''}
            onPointerEnter={() => interactive && setHoverLabelKey(freeLblKey)}
            onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === freeLblKey ? null : k))}
            onPointerDown={(e) => {
              if (!interactive || !onLabelPointerDown) return;
              e.stopPropagation();
              capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
              onLabelPointerDown(lbl.id, e);
            }}
            onClick={(e) => {
              if (!interactive || !onLabelClick) return;
              e.stopPropagation();
              onLabelClick(lbl.id, e);
            }}
            onDoubleClick={(e) => {
              if (!interactive || !onLabelDoubleClick) return;
              e.stopPropagation();
              onLabelDoubleClick(lbl.id, e);
            }}
          >
            {isLblSel && (
              <rect
                x={-metrics.boxW / 2 - 4}
                y={-metrics.boxH / 2 - 4}
                width={metrics.boxW + 8}
                height={metrics.boxH + 8}
                rx={(lbl.borderRadius ?? 6) + 2}
                fill="rgba(37, 99, 235, 0.08)"
                stroke="#2563eb"
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
            )}
            <rect
              x={-metrics.boxW / 2}
              y={-metrics.boxH / 2}
              width={metrics.boxW}
              height={metrics.boxH}
              rx={lbl.borderRadius ?? 6}
              fill={hasBg ? lbl.bgColor : 'transparent'}
              stroke={boxStyle !== 'none' ? lbl.borderColor || '#0f172a' : 'transparent'}
              strokeWidth={boxStyle !== 'none' ? 1.6 : 0}
              strokeDasharray={boxStyle === 'dashed' ? '5 3' : undefined}
            />
            <text
              textAnchor="middle"
              direction={textDir}
              unicodeBidi="isolate"
              fontSize={isLblSel && !hasVisibleBox ? fSize + 0.6 : fSize}
              fontWeight={fWeight}
              fill={isLblSel && !hasVisibleBox ? '#2563eb' : lbl.color || '#0f172a'}
              paintOrder={hasVisibleBox ? undefined : 'stroke'}
              stroke={hasVisibleBox ? undefined : '#ffffff'}
              strokeWidth={hasVisibleBox ? undefined : 4}
              strokeLinejoin="round"
            >
              {metrics.lines.map((line, idx) => (
                <tspan key={idx} x={0} y={startY + idx * metrics.lineHeight}>
                  {line || ' '}
                </tspan>
              ))}
            </text>
            {showFreeDel && (
              <DeleteLabelBadge x={metrics.boxW / 2 + 4} y={-metrics.boxH / 2 - 4} onDelete={() => onDeleteFreeLabel!(lbl.id)} />
            )}
          </g>
        );
      })}

      {/* Live Alignment & Midpoint Snap Guides during interactive CAD dragging/drawing */}
      {interactive && snapGuides && (
        <g pointerEvents="none">
          {typeof snapGuides.x === 'number' && (
            <line
              x1={snapGuides.x}
              y1={0}
              x2={snapGuides.x}
              y2={scene.height}
              stroke="#2563eb"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.75}
            />
          )}
          {typeof snapGuides.y === 'number' && (
            <line
              x1={0}
              y1={snapGuides.y}
              x2={scene.width}
              y2={snapGuides.y}
              stroke="#2563eb"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.75}
            />
          )}
          {snapGuides.midpointHighlight && (
            <g>
              <circle
                cx={snapGuides.midpointHighlight.x}
                cy={snapGuides.midpointHighlight.y}
                r={5.5}
                fill="rgba(16, 185, 129, 0.18)"
                stroke="#059669"
                strokeWidth={1.6}
              />
              <circle
                cx={snapGuides.midpointHighlight.x}
                cy={snapGuides.midpointHighlight.y}
                r={2}
                fill="#059669"
              />
            </g>
          )}
          {snapGuides.intersectionSnap && (
            <g>
              <circle
                cx={snapGuides.intersectionSnap.x}
                cy={snapGuides.intersectionSnap.y}
                r={6.5}
                fill="rgba(245, 158, 11, 0.18)"
                stroke="#d97706"
                strokeWidth={1.7}
              />
              <line
                x1={snapGuides.intersectionSnap.x - 4}
                y1={snapGuides.intersectionSnap.y - 4}
                x2={snapGuides.intersectionSnap.x + 4}
                y2={snapGuides.intersectionSnap.y + 4}
                stroke="#d97706"
                strokeWidth={1.5}
              />
              <line
                x1={snapGuides.intersectionSnap.x + 4}
                y1={snapGuides.intersectionSnap.y - 4}
                x2={snapGuides.intersectionSnap.x - 4}
                y2={snapGuides.intersectionSnap.y + 4}
                stroke="#d97706"
                strokeWidth={1.5}
              />
            </g>
          )}
        </g>
      )}

      {/* Points / Vertices */}
      {scene.points.map((pt) => {
        if (pt.hidden) return null;
        const isSelected = interactive && selectedPointId === pt.id;
        const vertexStyle = scene.vertexStyle || 'normal';
        const dotR = isSelected ? 4.2 : vertexStyle === 'subtle' ? 2.2 : 3.2;

        return (
          <g
            key={pt.id}
            className={interactive ? 'cursor-grab active:cursor-grabbing' : ''}
            onPointerDown={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
              onPointPointerDown?.(pt.id, e);
            }}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onPointClick?.(pt.id, e);
            }}
            onDoubleClick={(e) => {
              if (!interactive || !onPointDoubleClick) return;
              e.stopPropagation();
              onPointDoubleClick(pt.id, e);
            }}
          >
            {interactive && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={11}
                fill={isSelected ? 'rgba(37, 99, 235, 0.10)' : 'transparent'}
                stroke={isSelected ? '#2563eb' : 'none'}
                strokeWidth={isSelected ? 1.3 : 0}
              />
            )}
            {(vertexStyle !== 'hidden' || isSelected) && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={dotR}
                fill={isSelected ? '#1d4ed8' : '#0f172a'}
                stroke="#ffffff"
                strokeWidth={1.1}
              />
            )}
            {pt.label && !pt.hideLabel && (() => {
              const pLblX = pt.x + (pt.labelDx ?? 0);
              const pLblY = pt.y + (pt.labelDy ?? -12);
              const pLblKey = `pt_${pt.id}`;
              const showPtDel = interactive && Boolean(onDeletePointLabel) && (isSelected || hoverLabelKey === pLblKey);
              return (
                <g
                  onPointerEnter={() => interactive && setHoverLabelKey(pLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === pLblKey ? null : k))}
                >
                  {interactive && onPointLabelPointerDown && (
                    <circle
                      cx={pLblX}
                      cy={pLblY}
                      r={14}
                      fill="transparent"
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                        onPointLabelPointerDown(pt.id, e as unknown as React.PointerEvent<SVGTextElement>);
                      }}
                    />
                  )}
                  <text
                    x={pLblX}
                    y={pLblY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={14.5}
                    fontWeight="bold"
                    fill={isSelected ? '#1d4ed8' : '#0f172a'}
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    className={interactive && onPointLabelPointerDown ? 'cursor-grab active:cursor-grabbing' : ''}
                    onPointerDown={(e) => {
                      if (!interactive || !onPointLabelPointerDown) return;
                      e.stopPropagation();
                      capturePointerSafe(svgRef?.current ?? e.currentTarget.ownerSVGElement, e.pointerId);
                      onPointLabelPointerDown(pt.id, e);
                    }}
                  >
                    {formatGeometryText(pt.label, scene.numeralMode)}
                  </text>
                  {showPtDel && (
                    <DeleteLabelBadge x={pLblX + 16} y={pLblY - 12} onDelete={() => onDeletePointLabel!(pt.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}
    </svg>
  );
}
