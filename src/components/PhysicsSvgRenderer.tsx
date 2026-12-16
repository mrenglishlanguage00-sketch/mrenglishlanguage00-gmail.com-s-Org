import React, { useRef, useState } from 'react';
import {
  computePhysicsTextBoxMetrics,
  formatPhysicsElementCaption,
  formatPhysicsNumber,
  snapPhysicsCoord,
  snapPhysicsPointOrtho,
  splitPhysicsSubSupRuns,
  translatePhysicsUnit,
} from '../lib/physicsEngine';
import type { PhysicsElementKind, PhysicsNode, PhysicsScene } from '../types/exam';

function renderSubSupTspans(text: string): React.ReactNode {
  const runs = splitPhysicsSubSupRuns(text);
  if (runs.length === 0) return text;
  if (runs.length === 1 && runs[0].kind === 'normal') return runs[0].text;
  let dyOffset = 0;
  return runs.map((r, i) => {
    const targetDy = r.kind === 'sub' ? 3.5 : r.kind === 'sup' ? -4.5 : 0;
    const stepDy = targetDy - dyOffset;
    dyOffset = targetDy;
    return (
      <tspan
        key={i}
        dy={stepDy !== 0 ? stepDy : undefined}
        fontSize={r.kind === 'normal' ? undefined : '76%'}
      >
        {r.text}
      </tspan>
    );
  });
}

interface PhysicsSvgRendererProps {
  scene: PhysicsScene;
  className?: string;
  interactive?: boolean;
  snapToGrid?: boolean;
  orthoSnap?: boolean;
  selectedElementId?: string | null;
  selectedNodeId?: string | null;
  selectedAnnotationId?: string | null;
  pendingFromNodeId?: string | null;
  hoverCursor?: { x: number; y: number } | null;
  activePlacementKind?: PhysicsElementKind | null;
  onSelectElement?: (elementId: string) => void;
  onSelectNode?: (nodeId: string) => void;
  onSelectAnnotation?: (annotationId: string) => void;
  onDoubleClickElement?: (elementId: string) => void;
  onDoubleClickNode?: (nodeId: string) => void;
  onDoubleClickAnnotation?: (annotationId: string) => void;
  onCanvasPointerMove?: (pt: { x: number; y: number }) => void;
  onCanvasClick?: (pt: { x: number; y: number }) => void;
  onQuickPlaceSegment?: (fromPt: { x: number; y: number }, toPt: { x: number; y: number }) => void;
  onMoveNode?: (nodeId: string, x: number, y: number) => void;
  onMoveElementLabel?: (elementId: string, dx: number, dy: number) => void;
  onMoveNodeLabel?: (nodeId: string, dx: number, dy: number) => void;
  onMoveAnnotation?: (annotationId: string, x: number, y: number) => void;
  onDeleteElementLabel?: (elementId: string) => void;
  onDeleteNodeLabel?: (nodeId: string) => void;
  onDeleteAnnotation?: (annotationId: string) => void;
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

function PhysicsDeleteLabelBadge({ x, y, onDelete }: { x: number; y: number; onDelete: () => void }) {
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
      <circle r={7.5} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} data-hit-role="delete_label" />
      <path d="M -2.8 -2.8 L 2.8 2.8 M 2.8 -2.8 L -2.8 2.8" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" data-hit-role="delete_label" />
    </g>
  );
}

function getSvgCoords(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
  width: number,
  height: number
): { x: number; y: number } {
  if (!svg) return { x: width / 2, y: height / 2 };
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: width / 2, y: height / 2 };
  const x = ((clientX - rect.left) / rect.width) * width;
  const y = ((clientY - rect.top) / rect.height) * height;
  return {
    x: Math.max(12, Math.min(width - 12, Math.round(x))),
    y: Math.max(12, Math.min(height - 12, Math.round(y))),
  };
}

export const PhysicsSvgRenderer: React.FC<PhysicsSvgRendererProps> = ({
  scene,
  className = '',
  interactive = false,
  snapToGrid = true,
  orthoSnap = false,
  selectedElementId = null,
  selectedNodeId = null,
  selectedAnnotationId = null,
  pendingFromNodeId = null,
  hoverCursor = null,
  activePlacementKind = null,
  onSelectElement,
  onSelectNode,
  onSelectAnnotation,
  onDoubleClickElement,
  onDoubleClickNode,
  onDoubleClickAnnotation,
  onCanvasPointerMove,
  onCanvasClick,
  onQuickPlaceSegment,
  onMoveNode,
  onMoveElementLabel,
  onMoveNodeLabel,
  onMoveAnnotation,
  onDeleteElementLabel,
  onDeleteNodeLabel,
  onDeleteAnnotation,
  onDragCommit,
  svgRef,
}) => {
  const internalSvgRef = useRef<SVGSVGElement | null>(null);
  const resolvedRef = svgRef || internalSvgRef;
  const dragStateRef = useRef<{
    type: 'node' | 'annotation' | 'element_label' | 'node_label';
    id: string;
    moved: boolean;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
  } | null>(null);
  const placeDragRef = useRef<{
    startPt: { x: number; y: number };
    currentPt: { x: number; y: number };
    moved: boolean;
  } | null>(null);
  const [placeDragPreview, setPlaceDragPreview] = useState<{
    from: { x: number; y: number };
    to: { x: number; y: number };
  } | null>(null);
  const [hoverLabelKey, setHoverLabelKey] = useState<string | null>(null);
  const suppressNextClickRef = useRef(false);

  const W = scene.width || 540;
  const H = scene.height || 340;
  const textDir: 'rtl' | 'ltr' = scene.numeralMode === 'arabic_indic' ? 'rtl' : 'ltr';
  const nodeMap = new Map<string, PhysicsNode>(scene.nodes.map((n) => [n.id, n]));

  const snapPt = (raw: { x: number; y: number }, origin?: { x: number; y: number }) => {
    if (orthoSnap && origin) {
      return snapPhysicsPointOrtho(origin, raw, snapToGrid ? 20 : 10);
    }
    return snapToGrid ? { x: snapPhysicsCoord(raw.x, 20), y: snapPhysicsCoord(raw.y, 20) } : raw;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !isPrimaryPointer(e)) return;
    const target = e.target as HTMLElement;
    if (target.dataset?.hitRole) return;
    if (activePlacementKind && onQuickPlaceSegment && !pendingFromNodeId) {
      capturePointerSafe(resolvedRef.current, e.pointerId);
      const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
      const pt = snapPt(raw);
      placeDragRef.current = { startPt: pt, currentPt: pt, moved: false };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
    const pendingOrigin = pendingFromNodeId ? nodeMap.get(pendingFromNodeId) : undefined;
    const pt = snapPt(raw, pendingOrigin);
    onCanvasPointerMove?.(pt);

    if (placeDragRef.current) {
      const pd = placeDragRef.current;
      const dest = snapPt(raw, pd.startPt);
      pd.currentPt = dest;
      if (Math.hypot(dest.x - pd.startPt.x, dest.y - pd.startPt.y) >= 18) {
        pd.moved = true;
        setPlaceDragPreview({ from: pd.startPt, to: dest });
      }
      return;
    }

    const drag = dragStateRef.current;
    if (!drag) return;
    if (Math.hypot(raw.x - drag.startX, raw.y - drag.startY) >= 2) {
      drag.moved = true;
    }
    if (drag.type === 'node') {
      onMoveNode?.(drag.id, pt.x, pt.y);
    } else if (drag.type === 'annotation') {
      onMoveAnnotation?.(drag.id, raw.x, raw.y);
    } else if (drag.type === 'element_label') {
      onMoveElementLabel?.(
        drag.id,
        Math.round(drag.origDx + (raw.x - drag.startX)),
        Math.round(drag.origDy + (raw.y - drag.startY))
      );
    } else if (drag.type === 'node_label') {
      onMoveNodeLabel?.(
        drag.id,
        Math.round(drag.origDx + (raw.x - drag.startX)),
        Math.round(drag.origDy + (raw.y - drag.startY))
      );
    }
  };

  const handlePointerUp = () => {
    if (placeDragRef.current) {
      const pd = placeDragRef.current;
      placeDragRef.current = null;
      setPlaceDragPreview(null);
      if (pd.moved && onQuickPlaceSegment) {
        suppressNextClickRef.current = true;
        onQuickPlaceSegment(pd.startPt, pd.currentPt);
      }
    }
    if (dragStateRef.current) {
      if (dragStateRef.current.moved) {
        suppressNextClickRef.current = true;
        onDragCommit?.();
      }
      dragStateRef.current = null;
    }
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (!interactive || !onCanvasClick) return;
    const target = e.target as HTMLElement;
    if (target.dataset?.hitRole) return;
    const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
    const pendingOrigin = pendingFromNodeId ? nodeMap.get(pendingFromNodeId) : undefined;
    const pt = snapPt(raw, pendingOrigin);
    onCanvasClick(pt);
  };

  return (
    <svg
      ref={resolvedRef}
      viewBox={`0 0 ${W} ${H}`}
      style={{ direction: 'ltr' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleSvgClick}
      className={`select-none touch-none ${interactive ? 'cursor-crosshair' : ''} ${className}`}
      role="img"
      aria-label="Physics Schematic Diagram"
    >
      <rect x={0} y={0} width={W} height={H} fill="#ffffff" />

      {/* Precision Blueprint / Lab Grid */}
      {scene.showGrid && (
        <g aria-hidden="true">
          {Array.from({ length: Math.floor(W / 20) - 1 }).map((_, idx) => {
            const x = (idx + 1) * 20;
            const major = x % 100 === 0;
            return (
              <line
                key={`gx_${x}`}
                x1={x}
                y1={0}
                x2={x}
                y2={H}
                stroke={major ? '#e2e8f0' : '#f1f5f9'}
                strokeWidth={major ? 1 : 0.75}
              />
            );
          })}
          {Array.from({ length: Math.floor(H / 20) - 1 }).map((_, idx) => {
            const y = (idx + 1) * 20;
            const major = y % 100 === 0;
            return (
              <line
                key={`gy_${y}`}
                x1={0}
                y1={y}
                x2={W}
                y2={y}
                stroke={major ? '#e2e8f0' : '#f1f5f9'}
                strokeWidth={major ? 1 : 0.75}
              />
            );
          })}
        </g>
      )}

      {/* Drag-to-Draw Ghost Preview (single press-drag-release gesture) */}
      {interactive && placeDragPreview && (
        <g aria-hidden="true" pointerEvents="none">
          <line
            x1={placeDragPreview.from.x}
            y1={placeDragPreview.from.y}
            x2={placeDragPreview.to.x}
            y2={placeDragPreview.to.y}
            stroke="#0284c7"
            strokeWidth={2.4}
            strokeDasharray="6 4"
          />
          <circle cx={placeDragPreview.from.x} cy={placeDragPreview.from.y} r={4.5} fill="#0284c7" />
          <circle cx={placeDragPreview.to.x} cy={placeDragPreview.to.y} r={4.5} fill="#0284c7" />
          {activePlacementKind && (
            <text
              x={(placeDragPreview.from.x + placeDragPreview.to.x) / 2}
              y={(placeDragPreview.from.y + placeDragPreview.to.y) / 2 - 12}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight="bold"
              fill="#0284c7"
              paintOrder="stroke"
              stroke="#ffffff"
              strokeWidth={4}
              strokeLinejoin="round"
            >
              {activePlacementKind.replace(/_/g, ' ')}
            </text>
          )}
        </g>
      )}

      {/* Rubber-band preview line while wiring/placing component */}
      {interactive && pendingFromNodeId && hoverCursor && (() => {
        const fromNode = nodeMap.get(pendingFromNodeId);
        if (!fromNode) return null;
        return (
          <g aria-hidden="true">
            <line
              x1={fromNode.x}
              y1={fromNode.y}
              x2={hoverCursor.x}
              y2={hoverCursor.y}
              stroke="#0284c7"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <circle cx={hoverCursor.x} cy={hoverCursor.y} r={4} fill="#0284c7" opacity={0.75} />
            {activePlacementKind && (
              <text
                x={(fromNode.x + hoverCursor.x) / 2}
                y={(fromNode.y + hoverCursor.y) / 2 - 10}
                textAnchor="middle"
                fontSize={10}
                fontWeight="bold"
                fill="#0284c7"
                paintOrder="stroke"
                stroke="#ffffff"
                strokeWidth={4}
                strokeLinejoin="round"
              >
                {activePlacementKind.replace(/_/g, ' ')}
              </text>
            )}
          </g>
        );
      })()}

      {/* Magnetic Node Snap Highlight during Placement */}
      {interactive && activePlacementKind && hoverCursor && (() => {
        const snapNode = scene.nodes.find((n) => Math.hypot(n.x - hoverCursor.x, n.y - hoverCursor.y) <= 14);
        if (!snapNode) return null;
        return (
          <g aria-hidden="true" pointerEvents="none">
            <circle
              cx={snapNode.x}
              cy={snapNode.y}
              r={9}
              fill="rgba(2,132,199,0.16)"
              stroke="#0284c7"
              strokeWidth={1.8}
            />
          </g>
        );
      })()}

      {/* Physics Elements */}
      {scene.elements.map((el) => {
        const a = nodeMap.get(el.fromId);
        const b = nodeMap.get(el.toId);
        if (!a || !b) return null;

        const isSelected = selectedElementId === el.id;
        const baseColor = el.color || '#0f172a';
        const stroke = isSelected ? '#0284c7' : baseColor;
        const dashArray = el.style === 'dashed' ? '6 4' : undefined;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        const caption = formatPhysicsElementCaption(el, scene.numeralMode, scene.showValues !== false);

        // Special full-geometry elements
        if (el.kind === 'magnetic_field_in' || el.kind === 'magnetic_field_out') {
          return (
            <g
              key={el.id}
              transform={`translate(${a.x}, ${a.y})`}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectElement?.(el.id);
              }}
              onDoubleClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onDoubleClickElement?.(el.id);
              }}
              className={interactive ? 'cursor-pointer' : ''}
            >
              {isSelected && <circle r={15} fill="rgba(2,132,199,0.12)" stroke="#0284c7" strokeWidth={1.5} />}
              <circle r={10} fill="#ffffff" stroke={stroke} strokeWidth={1.6} data-hit-role="element" />
              {el.kind === 'magnetic_field_in' ? (
                <>
                  <line x1={-5} y1={-5} x2={5} y2={5} stroke={stroke} strokeWidth={1.8} />
                  <line x1={5} y1={-5} x2={-5} y2={5} stroke={stroke} strokeWidth={1.8} />
                </>
              ) : (
                <circle r={3} fill={stroke} />
              )}
            </g>
          );
        }

        if (el.kind === 'inclined_plane') {
          const topX = b.x;
          const topY = b.y - Math.max(70, Math.round(len * 0.48));
          const thetaStr =
            typeof el.value === 'number'
              ? `${formatPhysicsNumber(el.value, scene.numeralMode)}${translatePhysicsUnit(el.unit || '°', scene.numeralMode)}`
              : 'θ';
          const incLblX = a.x + 54 + (el.labelDx ?? 0);
          const incLblY = a.y - 8 + (el.labelDy ?? 0);
          const incLblKey = `el_${el.id}`;
          const showIncDel = interactive && Boolean(onDeleteElementLabel) && (isSelected || hoverLabelKey === incLblKey);
          return (
            <g
              key={el.id}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectElement?.(el.id);
              }}
              onDoubleClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onDoubleClickElement?.(el.id);
              }}
              className={interactive ? 'cursor-pointer' : ''}
            >
              <polygon
                points={`${a.x},${a.y} ${b.x},${b.y} ${topX},${topY}`}
                fill="rgba(148,163,184,0.14)"
                stroke={stroke}
                strokeWidth={isSelected ? 2.8 : 2.1}
                strokeDasharray={dashArray}
                data-hit-role="element"
              />
              <path
                d={`M ${a.x + 38} ${a.y} A 38 38 0 0 0 ${a.x + 33} ${a.y - 18}`}
                fill="none"
                stroke="#0284c7"
                strokeWidth={1.5}
              />
              {!el.hideLabel && (
                <g
                  className={interactive && onMoveElementLabel ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(incLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === incLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onMoveElementLabel || !isPrimaryPointer(e)) return;
                    e.stopPropagation();
                    capturePointerSafe(resolvedRef.current, e.pointerId);
                    const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
                    dragStateRef.current = {
                      type: 'element_label',
                      id: el.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: el.labelDx ?? 0,
                      origDy: el.labelDy ?? 0,
                    };
                    onSelectElement?.(el.id);
                  }}
                >
                  {interactive && onMoveElementLabel && (
                    <rect x={incLblX - 18} y={incLblY - 14} width={44} height={22} rx={4} fill="transparent" data-hit-role="element_label" />
                  )}
                  <text
                    x={incLblX}
                    y={incLblY}
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={12}
                    fontWeight="bold"
                    fill="#0f172a"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    data-hit-role="element_label"
                  >
                    {thetaStr}
                  </text>
                  {showIncDel && (
                    <PhysicsDeleteLabelBadge x={incLblX + 22} y={incLblY - 12} onDelete={() => onDeleteElementLabel!(el.id)} />
                  )}
                </g>
              )}
            </g>
          );
        }

        if (el.kind === 'prism') {
          const h = Math.max(95, len);
          const halfW = h * 0.56;
          const prX = a.x + (el.labelDx ?? 0);
          const prY = a.y + 42 + (el.labelDy ?? 0);
          const prLblKey = `el_${el.id}`;
          const showPrDel = interactive && Boolean(onDeleteElementLabel) && (isSelected || hoverLabelKey === prLblKey);
          return (
            <g
              key={el.id}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectElement?.(el.id);
              }}
              onDoubleClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onDoubleClickElement?.(el.id);
              }}
              className={interactive ? 'cursor-pointer' : ''}
            >
              <polygon
                points={`${a.x},${a.y} ${a.x - halfW},${a.y + h} ${a.x + halfW},${a.y + h}`}
                fill="rgba(56,189,248,0.13)"
                stroke={stroke}
                strokeWidth={isSelected ? 3 : 2.2}
                strokeDasharray={dashArray}
                data-hit-role="element"
              />
              {caption && !el.hideLabel && (
                <g
                  className={interactive && onMoveElementLabel ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(prLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === prLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onMoveElementLabel || !isPrimaryPointer(e)) return;
                    e.stopPropagation();
                    capturePointerSafe(resolvedRef.current, e.pointerId);
                    const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
                    dragStateRef.current = {
                      type: 'element_label',
                      id: el.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: el.labelDx ?? 0,
                      origDy: el.labelDy ?? 0,
                    };
                    onSelectElement?.(el.id);
                  }}
                >
                  {interactive && onMoveElementLabel && (
                    <rect x={prX - 36} y={prY - 13} width={72} height={20} rx={4} fill="transparent" data-hit-role="element_label" />
                  )}
                  <text
                    x={prX}
                    y={prY}
                    textAnchor="middle"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={11}
                    fontWeight="bold"
                    fill="#0f172a"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    data-hit-role="element_label"
                  >
                    {caption}
                  </text>
                  {showPrDel && (
                    <PhysicsDeleteLabelBadge x={prX + 32} y={prY - 12} onDelete={() => onDeleteElementLabel!(el.id)} />
                  )}
                </g>
              )}
            </g>
          );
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
          const wX = mx + (el.labelDx ?? 0);
          const wY = my - amp - 14 + (el.labelDy ?? 0);
          const wLblKey = `el_${el.id}`;
          const showWDel = interactive && Boolean(onDeleteElementLabel) && (isSelected || hoverLabelKey === wLblKey);
          return (
            <g
              key={el.id}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectElement?.(el.id);
              }}
              onDoubleClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onDoubleClickElement?.(el.id);
              }}
              className={interactive ? 'cursor-pointer' : ''}
            >
              <polyline
                points={pts.join(' ')}
                fill="none"
                stroke={stroke}
                strokeWidth={isSelected ? 3.2 : 2.3}
                strokeDasharray={dashArray}
                data-hit-role="element"
              />
              {caption && !el.hideLabel && (
                <g
                  className={interactive && onMoveElementLabel ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(wLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === wLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onMoveElementLabel || !isPrimaryPointer(e)) return;
                    e.stopPropagation();
                    capturePointerSafe(resolvedRef.current, e.pointerId);
                    const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
                    dragStateRef.current = {
                      type: 'element_label',
                      id: el.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: el.labelDx ?? 0,
                      origDy: el.labelDy ?? 0,
                    };
                    onSelectElement?.(el.id);
                  }}
                >
                  {interactive && onMoveElementLabel && (
                    <rect x={wX - 36} y={wY - 13} width={72} height={20} rx={4} fill="transparent" data-hit-role="element_label" />
                  )}
                  <text
                    x={wX}
                    y={wY}
                    textAnchor="middle"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={12}
                    fontWeight="bold"
                    fill={stroke}
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    data-hit-role="element_label"
                  >
                    {caption}
                  </text>
                  {showWDel && (
                    <PhysicsDeleteLabelBadge x={wX + 34} y={wY - 12} onDelete={() => onDeleteElementLabel!(el.id)} />
                  )}
                </g>
              )}
            </g>
          );
        }

        // Standard 2-terminal schematic components
        const isLineOnly =
          el.kind === 'wire' ||
          el.kind === 'optical_axis' ||
          el.kind === 'ray_incident' ||
          el.kind === 'ray_virtual' ||
          el.kind === 'vector_force' ||
          el.kind === 'object_arrow' ||
          el.kind === 'image_arrow';

        // Exact half-spans (bodyLeft, bodyRight) so wires connect 100% flush with zero floating gaps!
        let bodyLeft = 22;
        let bodyRight = 22;
        if (el.kind === 'solenoid') {
          bodyLeft = bodyRight = Math.min(95, len * 0.42);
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
          bodyLeft = 11;
          bodyRight = 11;
        } else if (el.kind === 'logic_and') {
          bodyLeft = 24;
          bodyRight = 16;
        } else if (el.kind === 'logic_nand') {
          bodyLeft = 24;
          bodyRight = 25.5;
        } else if (el.kind === 'logic_or') {
          bodyLeft = 20;
          bodyRight = 22;
        } else if (el.kind === 'logic_nor') {
          bodyLeft = 20;
          bodyRight = 31.5;
        } else if (el.kind === 'logic_xor') {
          bodyLeft = 25.5;
          bodyRight = 22;
        } else if (el.kind === 'logic_not') {
          bodyLeft = 22;
          bodyRight = 23.5;
        } else if (
          el.kind === 'lens_convex' ||
          el.kind === 'lens_concave' ||
          el.kind === 'mirror_concave' ||
          el.kind === 'mirror_convex' ||
          el.kind === 'mirror_plane'
        ) {
          bodyLeft = bodyRight = Math.max(40, len / 2);
        } else if (el.kind === 'transformer') {
          bodyLeft = bodyRight = 24;
        } else if (el.kind === 'fuse') {
          bodyLeft = bodyRight = 22;
        } else if (el.kind === 'pendulum') {
          bodyLeft = bodyRight = 0;
        } else if (el.kind === 'mass_block') {
          bodyLeft = bodyRight = 26;
        } else if (el.kind === 'pulley') {
          bodyLeft = bodyRight = 0; // support attaches to pulley axle center
        }

        const c1x = mx - ux * bodyLeft;
        const c1y = my - uy * bodyLeft;
        const c2x = mx + ux * bodyRight;
        const c2y = my + uy * bodyRight;

        const showLeads =
          !isLineOnly &&
          el.kind !== 'lens_convex' &&
          el.kind !== 'lens_concave' &&
          el.kind !== 'mirror_concave' &&
          el.kind !== 'mirror_convex' &&
          el.kind !== 'mirror_plane' &&
          el.kind !== 'ground' &&
          el.kind !== 'pendulum' &&
          len > bodyLeft + bodyRight + 2;

        // Direction-aware label placement: accounts for SVG text baseline (above vs below) and vertical side alignment
        const symbolHalfH =
          el.kind === 'mass_block'
            ? 0
            : el.kind === 'battery' ||
              el.kind === 'capacitor' ||
              el.kind === 'ac_source' ||
              el.kind === 'bulb' ||
              el.kind === 'ammeter' ||
              el.kind === 'voltmeter' ||
              el.kind === 'galvanometer' ||
              el.kind === 'switch_open'
            ? 18
            : el.kind === 'transformer'
            ? 24
            : el.kind.startsWith('logic_')
            ? 20
            : el.kind === 'lens_convex' || el.kind === 'lens_concave'
            ? 18
            : el.kind === 'vector_force' || el.kind === 'object_arrow' || el.kind === 'image_arrow' || el.kind === 'wire' || el.kind === 'pendulum'
            ? 6
            : el.kind === 'pulley'
            ? 36
            : 12;

        const labelSign = el.kind === 'mass_block' ? 0 : el.flip ? -1 : 1;
        const effNx = nx * labelSign;
        const effNy = ny * labelSign;

        let radialClearance = symbolHalfH + 12;
        let baselineShift = 4;
        if (el.kind === 'mass_block') {
          radialClearance = 0;
          baselineShift = 4;
        } else if (Math.abs(effNx) > 0.45) {
          // Label sits to the LEFT or RIGHT of a vertical element
          radialClearance = symbolHalfH + 16;
          baselineShift = 4;
        } else if (effNy < -0.45) {
          // Label sits ABOVE horizontal element: baseline sits at bottom of glyphs
          radialClearance = symbolHalfH + 10;
          baselineShift = 0;
        } else {
          // Label sits BELOW horizontal element: ascenders reach ~11px above baseline
          radialClearance = symbolHalfH + 19;
          baselineShift = 0;
        }

        const lx = mx + effNx * radialClearance + (el.labelDx ?? 0);
        const ly = my + effNy * radialClearance + baselineShift + (el.labelDy ?? 0);

        // In Chromium/WebKit/Firefox SVG, text-anchor="start" ALWAYS aligns the left edge at lx and "end" aligns the right edge,
        // even when direction="rtl". Never flip start/end for RTL or the text extends back across the symbol!
        const captionAnchor: 'start' | 'middle' | 'end' =
          el.kind === 'mass_block'
            ? 'middle'
            : effNx > 0.45
            ? 'start'
            : effNx < -0.45
            ? 'end'
            : 'middle';

        const arrowColor =
          el.kind === 'wire' && baseColor !== '#0f172a' && baseColor !== '#000000'
            ? baseColor
            : '#0284c7';

        return (
          <g
            key={el.id}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectElement?.(el.id);
            }}
            onDoubleClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onDoubleClickElement?.(el.id);
            }}
            className={interactive ? 'cursor-pointer' : ''}
          >
            {/* Invisible wider hit target for easy selection */}
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="transparent"
              strokeWidth={18}
              data-hit-role="element"
            />

            {/* Selection Halo */}
            {isSelected && (
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="rgba(2,132,199,0.22)"
                strokeWidth={14}
                strokeLinecap="round"
              />
            )}

            {/* Wire / Ray / Axis / Vector */}
            {isLineOnly && (
              <>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={el.kind === 'optical_axis' && baseColor === '#0f172a' ? '#64748b' : stroke}
                  strokeWidth={
                    el.kind === 'optical_axis'
                      ? 1.3
                      : el.kind === 'vector_force' || el.kind === 'object_arrow' || el.kind === 'image_arrow'
                      ? 2.6
                      : 2.2
                  }
                  strokeLinecap="round"
                  strokeDasharray={
                    el.kind === 'optical_axis'
                      ? '8 4 2 4'
                      : el.kind === 'ray_virtual' || el.style === 'dashed'
                      ? '6 4'
                      : undefined
                  }
                  data-hit-role="element"
                />
                {/* Midpoint arrowhead for light rays */}
                {el.kind === 'ray_incident' && (
                  <polygon
                    points={`${mx + ux * 6},${my + uy * 6} ${mx - ux * 6 + nx * 4.5},${my - uy * 6 + ny * 4.5} ${
                      mx - ux * 6 - nx * 4.5
                    },${my - uy * 6 - ny * 4.5}`}
                    fill={stroke}
                  />
                )}
                {/* Endpoint arrowhead for force vectors & optical objects/images */}
                {(el.kind === 'vector_force' || el.kind === 'object_arrow' || el.kind === 'image_arrow') && (
                  <polygon
                    points={`${b.x},${b.y} ${b.x - ux * 12 + nx * 5.5},${b.y - uy * 12 + ny * 5.5} ${
                      b.x - ux * 12 - nx * 5.5
                    },${b.y - uy * 12 - ny * 5.5}`}
                    fill={stroke}
                  />
                )}
              </>
            )}

            {/* Connecting leads on both sides of schematic symbol (100% flush with bodyLeft / bodyRight) */}
            {showLeads && (
              <>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={c1x}
                  y2={c1y}
                  stroke={stroke}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeDasharray={dashArray}
                  data-hit-role="element"
                />
                <line
                  x1={c2x}
                  y1={c2y}
                  x2={b.x}
                  y2={b.y}
                  stroke={stroke}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeDasharray={dashArray}
                  data-hit-role="element"
                />
              </>
            )}

            {/* Schematic Symbol Body at Midpoint */}
            {!isLineOnly && (
              <g transform={`translate(${mx}, ${my}) rotate(${angleDeg})`} data-hit-role="element">
                {(el.kind === 'resistor' || el.kind === 'variable_resistor') && (
                  <>
                    {scene.notationStandard === 'ieee' ? (
                      <polyline
                        points="-22,0 -17,-8 -10,8 -3,-8 4,8 11,-8 18,8 22,0"
                        fill="none"
                        stroke={stroke}
                        strokeWidth={2.1}
                        strokeLinejoin="round"
                        strokeDasharray={dashArray}
                      />
                    ) : (
                      <rect
                        x={-22}
                        y={-8}
                        width={44}
                        height={16}
                        fill="#ffffff"
                        stroke={stroke}
                        strokeWidth={2.1}
                        strokeDasharray={dashArray}
                      />
                    )}
                    {el.kind === 'variable_resistor' && (
                      <>
                        <line x1={-15} y1={16} x2={15} y2={-16} stroke={stroke} strokeWidth={1.9} />
                        <polygon points="16,-17 8,-15 14,-9" fill={stroke} />
                      </>
                    )}
                  </>
                )}

                {el.kind === 'battery' && (
                  <>
                    {/* Clear blank dielectric gap strictly between plates (-4 to +4) so leads stay 100% connected to plates at ±5 */}
                    <rect x={-4} y={-18} width={8} height={36} fill="#ffffff" />
                    {/* Negative short thick plate at x=-5 (fromId side) */}
                    <line x1={-5} y1={-10} x2={-5} y2={10} stroke={stroke} strokeWidth={3.5} strokeLinecap="round" />
                    {/* Positive long thin plate at x=+5 (toId side) */}
                    <line x1={5} y1={-18} x2={5} y2={18} stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
                    <text
                      x={12}
                      y={-11}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight="bold"
                      fill={isSelected ? '#0284c7' : '#dc2626'}
                      transform={`rotate(${-angleDeg}, 12, -11)`}
                    >
                      +
                    </text>
                    <text
                      x={-12}
                      y={-11}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight="bold"
                      fill={stroke}
                      transform={`rotate(${-angleDeg}, -12, -11)`}
                    >
                      −
                    </text>
                  </>
                )}

                {el.kind === 'ac_source' && (
                  <>
                    <circle cx={0} cy={0} r={17} fill="#ffffff" stroke={stroke} strokeWidth={2.1} strokeDasharray={dashArray} />
                    <path
                      d="M -10 0 Q -5 -10 0 0 T 10 0"
                      fill="none"
                      stroke={stroke}
                      strokeWidth={1.9}
                      transform={`rotate(${-angleDeg})`}
                    />
                  </>
                )}

                {el.kind === 'capacitor' && (
                  <>
                    <rect x={-4} y={-17} width={8} height={34} fill="#ffffff" />
                    <line x1={-5} y1={-17} x2={-5} y2={17} stroke={stroke} strokeWidth={2.6} strokeLinecap="round" />
                    <line x1={5} y1={-17} x2={5} y2={17} stroke={stroke} strokeWidth={2.6} strokeLinecap="round" />
                  </>
                )}

                {(el.kind === 'inductor' || el.kind === 'solenoid') && (
                  <>
                    <rect x={-bodyLeft} y={-12} width={bodyLeft + bodyRight} height={24} fill="#ffffff" opacity={0.9} />
                    {(() => {
                      const turns = el.kind === 'solenoid' ? 7 : 4;
                      const segW = (bodyLeft + bodyRight) / turns;
                      let d = `M ${-bodyLeft} 0`;
                      for (let i = 0; i < turns; i++) {
                        const sx = -bodyLeft + i * segW;
                        d += ` Q ${sx + segW / 2} -20 ${sx + segW} 0`;
                      }
                      return <path d={d} fill="none" stroke={stroke} strokeWidth={2.2} strokeDasharray={dashArray} />;
                    })()}
                  </>
                )}

                {el.kind === 'bulb' && (
                  <>
                    <circle cx={0} cy={0} r={16} fill="#ffffff" stroke={stroke} strokeWidth={2.1} strokeDasharray={dashArray} />
                    <line x1={-11} y1={-11} x2={11} y2={11} stroke={stroke} strokeWidth={1.8} />
                    <line x1={11} y1={-11} x2={-11} y2={11} stroke={stroke} strokeWidth={1.8} />
                  </>
                )}

                {(el.kind === 'ammeter' || el.kind === 'voltmeter' || el.kind === 'galvanometer') && (
                  <>
                    <circle cx={0} cy={0} r={16} fill="#ffffff" stroke={stroke} strokeWidth={2.1} strokeDasharray={dashArray} />
                    <text
                      x={0}
                      y={5}
                      textAnchor="middle"
                      fontSize={14}
                      fontWeight="bold"
                      fill={stroke}
                      transform={`rotate(${-angleDeg})`}
                    >
                      {el.kind === 'ammeter' ? 'A' : el.kind === 'voltmeter' ? 'V' : 'G'}
                    </text>
                  </>
                )}

                {el.kind === 'switch_open' && (
                  <>
                    <rect x={-14} y={-6} width={28} height={12} fill="#ffffff" />
                    <circle cx={-16} cy={0} r={3.4} fill="#ffffff" stroke={stroke} strokeWidth={2} />
                    <circle cx={16} cy={0} r={3.4} fill="#ffffff" stroke={stroke} strokeWidth={2} />
                    <line x1={-13.5} y1={-1.8} x2={13} y2={-16} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
                  </>
                )}

                {el.kind === 'switch_closed' && (
                  <>
                    <circle cx={-16} cy={0} r={3.4} fill={stroke} />
                    <circle cx={16} cy={0} r={3.4} fill={stroke} />
                    <line x1={-16} y1={0} x2={16} y2={0} stroke={stroke} strokeWidth={2.6} strokeLinecap="round" />
                  </>
                )}

                {(el.kind === 'diode' || el.kind === 'led') && (
                  <>
                    <polygon points="-11,-11 11,0 -11,11" fill="#ffffff" stroke={stroke} strokeWidth={2.1} />
                    <line x1={11} y1={-12} x2={11} y2={12} stroke={stroke} strokeWidth={2.5} strokeLinecap="round" />
                    {el.kind === 'led' && (
                      <>
                        <line x1={-2} y1={-16} x2={7} y2={-25} stroke={isSelected ? '#0284c7' : baseColor === '#0f172a' ? '#0284c7' : stroke} strokeWidth={1.6} />
                        <line x1={5} y1={-13} x2={14} y2={-22} stroke={isSelected ? '#0284c7' : baseColor === '#0f172a' ? '#0284c7' : stroke} strokeWidth={1.6} />
                      </>
                    )}
                  </>
                )}

                {el.kind === 'ground' && (
                  <>
                    <line x1={0} y1={0} x2={0} y2={10} stroke={stroke} strokeWidth={2} transform={`rotate(${-angleDeg})`} />
                    <g transform={`rotate(${-angleDeg}) translate(0, 10)`}>
                      <line x1={-14} y1={0} x2={14} y2={0} stroke={stroke} strokeWidth={2.2} />
                      <line x1={-9} y1={5} x2={9} y2={5} stroke={stroke} strokeWidth={2} />
                      <line x1={-4} y1={10} x2={4} y2={10} stroke={stroke} strokeWidth={1.8} />
                    </g>
                  </>
                )}

                {el.kind === 'pulley' && (
                  <>
                    <circle cx={0} cy={0} r={34} fill="#f8fafc" stroke={stroke} strokeWidth={2.3} />
                    <circle cx={0} cy={0} r={7} fill="#ffffff" stroke={stroke} strokeWidth={2} />
                  </>
                )}

                {el.kind === 'mass_block' && (
                  <rect
                    x={-26}
                    y={-22}
                    width={52}
                    height={44}
                    rx={4}
                    fill="#f1f5f9"
                    stroke={stroke}
                    strokeWidth={2.1}
                    strokeDasharray={dashArray}
                    transform={`rotate(${-angleDeg})`}
                  />
                )}

                {el.kind === 'spring' && (
                  <polyline
                    points="-22,0 -18,-10 -12,10 -6,-10 0,10 6,-10 12,10 18,-10 22,0"
                    fill="none"
                    stroke={stroke}
                    strokeWidth={2.1}
                    strokeLinejoin="round"
                  />
                )}

                {el.kind === 'transformer' && (
                  <>
                    <rect x={-24} y={-22} width={48} height={44} fill="#ffffff" />
                    <path
                      d="M -24 -16 Q -10 -16 -10 -8 Q -10 0 -24 0 M -24 0 Q -10 0 -10 8 Q -10 16 -24 16"
                      fill="none"
                      stroke={stroke}
                      strokeWidth={2.1}
                    />
                    <line x1={-4} y1={-20} x2={-4} y2={20} stroke={stroke} strokeWidth={2.5} />
                    <line x1={4} y1={-20} x2={4} y2={20} stroke={stroke} strokeWidth={2.5} />
                    <path
                      d="M 24 -16 Q 10 -16 10 -8 Q 10 0 24 0 M 24 0 Q 10 0 10 8 Q 10 16 24 16"
                      fill="none"
                      stroke={stroke}
                      strokeWidth={2.1}
                    />
                  </>
                )}

                {el.kind === 'fuse' && (
                  <>
                    <rect
                      x={-22}
                      y={-7}
                      width={44}
                      height={14}
                      fill="#ffffff"
                      stroke={stroke}
                      strokeWidth={2.1}
                      strokeDasharray={dashArray}
                    />
                    <line x1={-22} y1={0} x2={22} y2={0} stroke={stroke} strokeWidth={1.6} />
                  </>
                )}

                {el.kind === 'pendulum' && (
                  <>
                    <line x1={-len / 2} y1={0} x2={len / 2 - 12} y2={0} stroke={stroke} strokeWidth={2} />
                    <circle
                      cx={len / 2 - 2}
                      cy={0}
                      r={13}
                      fill="#e2e8f0"
                      stroke={stroke}
                      strokeWidth={2.1}
                    />
                  </>
                )}

                {/* Lenses & Mirrors */}
                {el.kind === 'lens_convex' && (
                  <>
                    <path
                      d={`M ${-bodyLeft} 0 Q 0 -17 ${bodyRight} 0 Q 0 17 ${-bodyLeft} 0 Z`}
                      fill="rgba(56,189,248,0.16)"
                      stroke={baseColor === '#0f172a' ? '#0284c7' : stroke}
                      strokeWidth={2}
                    />
                    <line x1={-bodyLeft} y1={0} x2={bodyRight} y2={0} stroke={baseColor === '#0f172a' ? '#0284c7' : stroke} strokeWidth={1} strokeDasharray="3 3" />
                  </>
                )}

                {el.kind === 'lens_concave' && (
                  <>
                    <path
                      d={`M ${-bodyLeft} -12 Q 0 -3 ${bodyRight} -12 L ${bodyRight} 12 Q 0 3 ${-bodyLeft} 12 Z`}
                      fill="rgba(56,189,248,0.16)"
                      stroke={baseColor === '#0f172a' ? '#0284c7' : stroke}
                      strokeWidth={2}
                    />
                    <line x1={-bodyLeft} y1={0} x2={bodyRight} y2={0} stroke={baseColor === '#0f172a' ? '#0284c7' : stroke} strokeWidth={1} strokeDasharray="3 3" />
                  </>
                )}

                {(el.kind === 'mirror_concave' || el.kind === 'mirror_convex' || el.kind === 'mirror_plane') && (
                  <>
                    {el.kind === 'mirror_plane' ? (
                      <line x1={-bodyLeft} y1={0} x2={bodyRight} y2={0} stroke={stroke} strokeWidth={2.8} />
                    ) : (
                      <path
                        d={`M ${-bodyLeft} 0 Q 0 ${el.kind === 'mirror_concave' ? 16 : -16} ${bodyRight} 0`}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={2.8}
                      />
                    )}
                    {Array.from({ length: 11 }).map((_, hIdx) => {
                      const hx = -bodyLeft + 8 + ((bodyLeft + bodyRight - 16) * hIdx) / 10;
                      return (
                        <line
                          key={hIdx}
                          x1={hx}
                          y1={0}
                          x2={hx - 6}
                          y2={9}
                          stroke="#64748b"
                          strokeWidth={1.3}
                        />
                      );
                    })}
                  </>
                )}

                {/* Digital Logic Gates (IEEE / ANSI Shapes) */}
                {(el.kind === 'logic_and' || el.kind === 'logic_nand') && (
                  <>
                    <path
                      d="M -24 -18 L -2 -18 A 18 18 0 0 1 -2 18 L -24 18 Z"
                      fill="#ffffff"
                      stroke={stroke}
                      strokeWidth={2.1}
                    />
                    {el.kind === 'logic_nand' && (
                      <circle cx={21} cy={0} r={4.5} fill="#ffffff" stroke={stroke} strokeWidth={2} />
                    )}
                  </>
                )}

                {(el.kind === 'logic_or' || el.kind === 'logic_nor' || el.kind === 'logic_xor') && (
                  <>
                    {el.kind === 'logic_xor' && (
                      <path d="M -30 -18 Q -21 0 -30 18" fill="none" stroke={stroke} strokeWidth={2.1} />
                    )}
                    <path
                      d="M -24 -18 Q -15 0 -24 18 L -4 18 Q 14 14 22 0 Q 14 -14 -4 -18 Z"
                      fill="#ffffff"
                      stroke={stroke}
                      strokeWidth={2.1}
                    />
                    {el.kind === 'logic_nor' && (
                      <circle cx={27} cy={0} r={4.5} fill="#ffffff" stroke={stroke} strokeWidth={2} />
                    )}
                  </>
                )}

                {el.kind === 'logic_not' && (
                  <>
                    <polygon points="-22,-16 14,0 -22,16" fill="#ffffff" stroke={stroke} strokeWidth={2.1} />
                    <circle cx={19} cy={0} r={4.5} fill="#ffffff" stroke={stroke} strokeWidth={2} />
                  </>
                )}
              </g>
            )}

            {/* Current flow directional arrow + label */}
            {scene.showCurrentArrows !== false && el.arrowDirection && el.arrowDirection !== 'none' && (
              <g>
                {(() => {
                  const dirSign = el.arrowDirection === 'reverse' ? -1 : 1;
                  const ax = a.x + ux * Math.min(34, len * 0.25);
                  const ay = a.y + uy * Math.min(34, len * 0.25);
                  const tipX = ax + ux * 9 * dirSign;
                  const tipY = ay + uy * 9 * dirSign;
                  const tailX = ax - ux * 6 * dirSign;
                  const tailY = ay - uy * 6 * dirSign;
                  const arrLblX = ax + nx * 15;
                  const arrLblY = ay + ny * 15 + (ny > 0.3 ? 5 : 0);
                  return (
                    <>
                      <polygon
                        points={`${tipX},${tipY} ${tailX + nx * 4.5},${tailY + ny * 4.5} ${tailX - nx * 4.5},${
                          tailY - ny * 4.5
                        }`}
                        fill={arrowColor}
                      />
                      {el.arrowLabel && (
                        <text
                          x={arrLblX}
                          y={arrLblY}
                          textAnchor={nx > 0.45 ? 'start' : nx < -0.45 ? 'end' : 'middle'}
                          direction={textDir}
                          unicodeBidi="isolate"
                          fontSize={11}
                          fontWeight="bold"
                          fill={arrowColor}
                          paintOrder="stroke"
                          stroke="#ffffff"
                          strokeWidth={3.5}
                          strokeLinejoin="round"
                        >
                          {renderSubSupTspans(el.arrowLabel)}
                        </text>
                      )}
                    </>
                  );
                })()}
              </g>
            )}

            {/* Component Value / Symbol Caption (Draggable & Deletable in interactive mode!) */}
            {caption && !el.hideLabel && (() => {
              const elLblKey = `el_${el.id}`;
              const showElDel = interactive && Boolean(onDeleteElementLabel) && (isSelected || hoverLabelKey === elLblKey);
              const delX = captionAnchor === 'middle' ? lx + 34 : captionAnchor === 'start' ? lx + 44 : lx + 4;
              return (
                <g
                  className={interactive && onMoveElementLabel ? 'cursor-grab active:cursor-grabbing' : ''}
                  onPointerEnter={() => interactive && setHoverLabelKey(elLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === elLblKey ? null : k))}
                  onPointerDown={(e) => {
                    if (!interactive || !onMoveElementLabel || !isPrimaryPointer(e)) return;
                    e.stopPropagation();
                    capturePointerSafe(resolvedRef.current, e.pointerId);
                    const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
                    dragStateRef.current = {
                      type: 'element_label',
                      id: el.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: el.labelDx ?? 0,
                      origDy: el.labelDy ?? 0,
                    };
                    onSelectElement?.(el.id);
                  }}
                >
                  {interactive && onMoveElementLabel && (
                    <rect
                      x={captionAnchor === 'middle' ? lx - 40 : captionAnchor === 'start' ? lx - 4 : lx - 76}
                      y={ly - 13}
                      width={80}
                      height={20}
                      rx={4}
                      fill="transparent"
                      data-hit-role="element_label"
                    />
                  )}
                  <text
                    x={lx}
                    y={ly}
                    textAnchor={captionAnchor}
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={11.5}
                    fontWeight="bold"
                    fill={el.kind === 'mass_block' ? '#0f172a' : stroke}
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    data-hit-role="element_label"
                  >
                    {renderSubSupTspans(caption)}
                  </text>
                  {showElDel && (
                    <PhysicsDeleteLabelBadge x={delX} y={ly - 12} onDelete={() => onDeleteElementLabel!(el.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Circuit Nodes / Junction Terminals */}
      {scene.nodes.map((node) => {
        const isSel = selectedNodeId === node.id || pendingFromNodeId === node.id;
        const shouldDrawDot = interactive || scene.showNodeDots || node.showDot;
        return (
          <g
            key={node.id}
            onPointerDown={(e) => {
              if (!interactive || !isPrimaryPointer(e)) return;
              e.stopPropagation();
              capturePointerSafe(resolvedRef.current, e.pointerId);
              const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
              dragStateRef.current = {
                type: 'node',
                id: node.id,
                moved: false,
                startX: raw.x,
                startY: raw.y,
                origDx: 0,
                origDy: 0,
              };
              onSelectNode?.(node.id);
            }}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectNode?.(node.id);
            }}
            onDoubleClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onDoubleClickNode?.(node.id);
            }}
            className={interactive ? 'cursor-move' : ''}
          >
            {interactive && <circle cx={node.x} cy={node.y} r={11} fill="transparent" data-hit-role="node" />}
            {shouldDrawDot && (
              <circle
                cx={node.x}
                cy={node.y}
                r={isSel ? 5 : node.showDot ? 3.5 : interactive ? 3.2 : 0}
                fill={isSel ? '#0284c7' : node.showDot ? '#0f172a' : '#ffffff'}
                stroke={isSel ? '#0284c7' : '#334155'}
                strokeWidth={1.6}
                data-hit-role="node"
              />
            )}
            {node.label && !node.hideLabel && (() => {
              const nLblX = node.x + (node.labelDx ?? 0);
              const nLblY = node.y - 12 + (node.labelDy ?? 0);
              const nLblKey = `node_${node.id}`;
              const showNodeDel = interactive && Boolean(onDeleteNodeLabel) && (isSel || hoverLabelKey === nLblKey);
              return (
                <g
                  onPointerEnter={() => interactive && setHoverLabelKey(nLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === nLblKey ? null : k))}
                >
                  {interactive && onMoveNodeLabel && (
                    <circle
                      cx={nLblX}
                      cy={nLblY - 2}
                      r={13}
                      fill="transparent"
                      data-hit-role="node_label"
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        if (!isPrimaryPointer(e)) return;
                        e.stopPropagation();
                        capturePointerSafe(resolvedRef.current, e.pointerId);
                        const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
                        dragStateRef.current = {
                          type: 'node_label',
                          id: node.id,
                          moved: false,
                          startX: raw.x,
                          startY: raw.y,
                          origDx: node.labelDx ?? 0,
                          origDy: node.labelDy ?? 0,
                        };
                        onSelectNode?.(node.id);
                      }}
                    />
                  )}
                  <text
                    x={nLblX}
                    y={nLblY}
                    textAnchor="middle"
                    direction={textDir}
                    unicodeBidi="isolate"
                    fontSize={12}
                    fontWeight="bold"
                    fill="#0f172a"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    data-hit-role="node_label"
                    className={interactive && onMoveNodeLabel ? 'cursor-grab active:cursor-grabbing' : ''}
                    onPointerDown={(e) => {
                      if (!interactive || !onMoveNodeLabel || !isPrimaryPointer(e)) return;
                      e.stopPropagation();
                      capturePointerSafe(resolvedRef.current, e.pointerId);
                      const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
                      dragStateRef.current = {
                        type: 'node_label',
                        id: node.id,
                        moved: false,
                        startX: raw.x,
                        startY: raw.y,
                        origDx: node.labelDx ?? 0,
                        origDy: node.labelDy ?? 0,
                      };
                      onSelectNode?.(node.id);
                    }}
                  >
                    {renderSubSupTspans(node.label)}
                  </text>
                  {showNodeDel && (
                    <PhysicsDeleteLabelBadge x={nLblX + 16} y={nLblY - 12} onDelete={() => onDeleteNodeLabel!(node.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Annotations & Movable Framed/Frameless Multiline Text Boxes */}
      {scene.annotations.map((ann) => {
        const isSel = selectedAnnotationId === ann.id;
        const fSize = ann.fontSize || 12;
        const fWeight = ann.fontWeight === 'normal' ? 'normal' : 'bold';
        const boxStyle = ann.boxStyle || (ann.style === 'badge' ? 'solid' : 'none');
        const metrics = computePhysicsTextBoxMetrics(ann.text, fSize, ann.padding ?? 8);
        const hasBg = ann.bgColor && ann.bgColor !== 'transparent';
        const effectiveBg = hasBg ? ann.bgColor : ann.style === 'badge' ? '#f8fafc' : 'transparent';
        const hasVisibleBox = boxStyle !== 'none' || (effectiveBg && effectiveBg !== 'transparent');
        const startY = -((metrics.lines.length - 1) * metrics.lineHeight) / 2 + fSize * 0.35;
        const annLblKey = `ann_${ann.id}`;
        const showAnnDel = interactive && Boolean(onDeleteAnnotation) && (isSel || hoverLabelKey === annLblKey);

        return (
          <g
            key={ann.id}
            transform={`translate(${ann.x}, ${ann.y})`}
            onPointerEnter={() => interactive && setHoverLabelKey(annLblKey)}
            onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === annLblKey ? null : k))}
            onPointerDown={(e) => {
              if (!interactive || !isPrimaryPointer(e)) return;
              e.stopPropagation();
              capturePointerSafe(resolvedRef.current, e.pointerId);
              const raw = getSvgCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
              dragStateRef.current = {
                type: 'annotation',
                id: ann.id,
                moved: false,
                startX: raw.x,
                startY: raw.y,
                origDx: 0,
                origDy: 0,
              };
              onSelectAnnotation?.(ann.id);
            }}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectAnnotation?.(ann.id);
            }}
            onDoubleClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onDoubleClickAnnotation?.(ann.id);
            }}
            className={interactive ? 'cursor-grab active:cursor-grabbing' : ''}
          >
            {/* Selection Outline */}
            {isSel && (
              <rect
                x={-metrics.boxW / 2 - 4}
                y={-metrics.boxH / 2 - 4}
                width={metrics.boxW + 8}
                height={metrics.boxH + 8}
                rx={(ann.borderRadius ?? 6) + 2}
                fill="rgba(2,132,199,0.08)"
                stroke="#0284c7"
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
            )}
            {/* Optional Frame / Background Box (also serves as generous touch target) */}
            <rect
              x={-metrics.boxW / 2}
              y={-metrics.boxH / 2}
              width={metrics.boxW}
              height={metrics.boxH}
              rx={ann.borderRadius ?? 6}
              fill={effectiveBg || 'transparent'}
              stroke={boxStyle !== 'none' ? ann.borderColor || '#0f172a' : 'transparent'}
              strokeWidth={boxStyle !== 'none' ? 1.6 : 0}
              strokeDasharray={boxStyle === 'dashed' ? '5 3' : undefined}
              data-hit-role="annotation"
            />
            <text
              textAnchor="middle"
              direction={textDir}
              unicodeBidi="isolate"
              fontSize={fSize}
              fontWeight={fWeight}
              fill={ann.color || '#0f172a'}
              paintOrder={hasVisibleBox ? undefined : 'stroke'}
              stroke={hasVisibleBox ? undefined : '#ffffff'}
              strokeWidth={hasVisibleBox ? undefined : 4}
              strokeLinejoin="round"
              data-hit-role="annotation"
            >
              {metrics.lines.map((line, idx) => (
                <tspan key={idx} x={0} y={startY + idx * metrics.lineHeight} data-hit-role="annotation">
                  {line ? renderSubSupTspans(line) : ' '}
                </tspan>
              ))}
            </text>
            {showAnnDel && (
              <PhysicsDeleteLabelBadge x={metrics.boxW / 2 + 4} y={-metrics.boxH / 2 - 4} onDelete={() => onDeleteAnnotation!(ann.id)} />
            )}
          </g>
        );
      })}
    </svg>
  );
};
