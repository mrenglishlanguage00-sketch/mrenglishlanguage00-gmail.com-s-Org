import React, { useMemo, useRef, useState } from 'react';
import { snapChemCoord, splitChemSubSupRuns } from '../lib/chemistryEngine';
import type {
  ChemistryAnnotation,
  ChemistryApparatus,
  ChemistryArrow,
  ChemistryAtom,
  ChemistryBond,
  ChemistryScene,
} from '../types/exam';

function renderChemSubSupTspans(text: string): React.ReactNode {
  const runs = splitChemSubSupRuns(text);
  if (runs.length === 0) return null;
  if (runs.length === 1 && runs[0].kind === 'normal') return runs[0].text;
  let prevOffset = 0;
  return runs.map((r, idx) => {
    const targetOffset = r.kind === 'sub' ? 3.2 : r.kind === 'sup' ? -4.2 : 0;
    const dy = targetOffset - prevOffset;
    prevOffset = targetOffset;
    return (
      <tspan
        key={idx}
        dy={dy !== 0 ? Number(dy.toFixed(1)) : undefined}
        fontSize={r.kind !== 'normal' ? '72%' : undefined}
      >
        {r.text}
      </tspan>
    );
  });
}

interface ChemistrySvgRendererProps {
  scene: ChemistryScene;
  className?: string;
  interactive?: boolean;
  snapToGrid?: boolean;
  selectedAtomId?: string | null;
  selectedBondId?: string | null;
  selectedArrowId?: string | null;
  selectedApparatusId?: string | null;
  selectedAnnotationId?: string | null;
  pendingFromAtomId?: string | null;
  hoverCursor?: { x: number; y: number } | null;
  onSelectAtom?: (id: string) => void;
  onSelectBond?: (id: string) => void;
  onSelectArrow?: (id: string) => void;
  onSelectApparatus?: (id: string) => void;
  onSelectAnnotation?: (id: string) => void;
  onDoubleClickAtom?: (id: string) => void;
  onDoubleClickAnnotation?: (id: string) => void;
  onCanvasPointerMove?: (pt: { x: number; y: number }) => void;
  onCanvasClick?: (pt: { x: number; y: number }) => void;
  onMoveAtom?: (id: string, x: number, y: number) => void;
  onMoveApparatus?: (id: string, x: number, y: number) => void;
  onMoveAnnotation?: (id: string, x: number, y: number) => void;
  onMoveAtomLabel?: (id: string, dx: number, dy: number) => void;
  onMoveBondLabel?: (id: string, dx: number, dy: number) => void;
  onMoveArrowLabel?: (id: string, which: 'above' | 'below', dx: number, dy: number) => void;
  onMoveApparatusLabel?: (id: string, dx: number, dy: number) => void;
  onDeleteAtomLabel?: (id: string) => void;
  onDeleteBondLabel?: (id: string) => void;
  onDeleteArrowLabel?: (id: string, which: 'above' | 'below') => void;
  onDeleteApparatusLabel?: (id: string) => void;
  onDeleteAnnotation?: (id: string) => void;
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

function ChemDeleteLabelBadge({ x, y, onDelete }: { x: number; y: number; onDelete: () => void }) {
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

function getCoords(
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
    x: Math.max(14, Math.min(W - 14, Math.round(((clientX - rect.left) / rect.width) * W))),
    y: Math.max(14, Math.min(H - 14, Math.round(((clientY - rect.top) / rect.height) * H))),
  };
}

function detectAromaticRings(atoms: ChemistryAtom[], bonds: ChemistryBond[]) {
  const atomMap = new Map(atoms.map((a) => [a.id, a]));
  const aromaticBonds = bonds.filter((b) => b.order === 'aromatic');
  if (aromaticBonds.length === 0) return [];
  const adj = new Map<string, string[]>();
  for (const b of bonds) {
    if (!adj.has(b.fromId)) adj.set(b.fromId, []);
    if (!adj.has(b.toId)) adj.set(b.toId, []);
    adj.get(b.fromId)!.push(b.toId);
    adj.get(b.toId)!.push(b.fromId);
  }
  const visited = new Set<string>();
  const rings: Array<{ key: string; cx: number; cy: number; r: number; color: string }> = [];
  for (const ab of aromaticBonds) {
    if (visited.has(ab.id) || visited.has(ab.fromId)) continue;
    const q: string[][] = [[ab.fromId, ab.toId]];
    let cycle: string[] | null = null;
    while (q.length > 0 && !cycle) {
      const path = q.shift()!;
      const last = path[path.length - 1];
      for (const nxt of adj.get(last) || []) {
        if (path.length === 6 && nxt === ab.fromId) {
          cycle = path;
          break;
        }
        if (path.length < 6 && !path.includes(nxt)) {
          q.push([...path, nxt]);
        }
      }
    }
    if (cycle) {
      const pts = cycle.map((id) => atomMap.get(id)).filter((p): p is ChemistryAtom => Boolean(p));
      if (pts.length === 6) {
        const cx = pts.reduce((s, p) => s + p.x, 0) / 6;
        const cy = pts.reduce((s, p) => s + p.y, 0) / 6;
        const r = (pts.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / 6) * 0.62;
        rings.push({ key: cycle.join('_'), cx, cy, r, color: ab.color || '#0f172a' });
        cycle.forEach((id) => visited.add(id));
        visited.add(ab.id);
      }
    }
  }
  return rings;
}

export const ChemistrySvgRenderer: React.FC<ChemistrySvgRendererProps> = ({
  scene,
  className = '',
  interactive = false,
  snapToGrid = true,
  selectedAtomId = null,
  selectedBondId = null,
  selectedArrowId = null,
  selectedApparatusId = null,
  selectedAnnotationId = null,
  pendingFromAtomId = null,
  hoverCursor = null,
  onSelectAtom,
  onSelectBond,
  onSelectArrow,
  onSelectApparatus,
  onSelectAnnotation,
  onDoubleClickAtom,
  onDoubleClickAnnotation,
  onCanvasPointerMove,
  onCanvasClick,
  onMoveAtom,
  onMoveApparatus,
  onMoveAnnotation,
  onMoveAtomLabel,
  onMoveBondLabel,
  onMoveArrowLabel,
  onMoveApparatusLabel,
  onDeleteAtomLabel,
  onDeleteBondLabel,
  onDeleteArrowLabel,
  onDeleteApparatusLabel,
  onDeleteAnnotation,
  onDragCommit,
  svgRef,
}) => {
  const internalRef = useRef<SVGSVGElement | null>(null);
  const resolvedRef = svgRef || internalRef;
  const dragRef = useRef<{
    type: 'atom' | 'apparatus' | 'annotation' | 'atom_label' | 'bond_label' | 'arrow_above' | 'arrow_below' | 'apparatus_label';
    id: string;
    moved: boolean;
    startX: number;
    startY: number;
    origDx: number;
    origDy: number;
    scale?: number;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [hoverLabelKey, setHoverLabelKey] = useState<string | null>(null);

  const W = scene.width || 560;
  const H = scene.height || 320;
  const atomMap = useMemo(() => new Map(scene.atoms.map((a) => [a.id, a])), [scene.atoms]);
  const aromaticRings = useMemo(() => detectAromaticRings(scene.atoms, scene.bonds), [scene.atoms, scene.bonds]);

  const snapPt = (pt: { x: number; y: number }) =>
    snapToGrid ? { x: snapChemCoord(pt.x, 16), y: snapChemCoord(pt.y, 16) } : pt;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    const raw = getCoords(resolvedRef.current, e.clientX, e.clientY, W, H);
    const pt = snapPt(raw);
    onCanvasPointerMove?.(pt);
    const drag = dragRef.current;
    if (!drag) return;
    if (Math.hypot(raw.x - drag.startX, raw.y - drag.startY) >= 2) {
      drag.moved = true;
    }
    const dx = Math.round(drag.origDx + (raw.x - drag.startX) / (drag.scale || 1));
    const dy = Math.round(drag.origDy + (raw.y - drag.startY) / (drag.scale || 1));
    if (drag.type === 'atom') onMoveAtom?.(drag.id, pt.x, pt.y);
    else if (drag.type === 'apparatus') onMoveApparatus?.(drag.id, pt.x, pt.y);
    else if (drag.type === 'annotation') onMoveAnnotation?.(drag.id, raw.x, raw.y);
    else if (drag.type === 'atom_label') onMoveAtomLabel?.(drag.id, dx, dy);
    else if (drag.type === 'bond_label') onMoveBondLabel?.(drag.id, dx, dy);
    else if (drag.type === 'arrow_above') onMoveArrowLabel?.(drag.id, 'above', dx, dy);
    else if (drag.type === 'arrow_below') onMoveArrowLabel?.(drag.id, 'below', dx, dy);
    else if (drag.type === 'apparatus_label') onMoveApparatusLabel?.(drag.id, dx, dy);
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

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (!interactive || !onCanvasClick) return;
    const target = e.target as HTMLElement;
    if (target.dataset?.hitRole) return;
    const pt = snapPt(getCoords(resolvedRef.current, e.clientX, e.clientY, W, H));
    onCanvasClick(pt);
  };

  return (
    <svg
      ref={resolvedRef}
      viewBox={`0 0 ${W} ${H}`}
      className={`select-none touch-none bg-white ${className}`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleCanvasClick}
    >
      {scene.showGrid && (
        <g stroke="#e2e8f0" strokeWidth="0.8">
          {Array.from({ length: Math.floor(W / 32) }).map((_, i) => (
            <line key={`gx_${i}`} x1={(i + 1) * 32} y1={0} x2={(i + 1) * 32} y2={H} />
          ))}
          {Array.from({ length: Math.floor(H / 32) }).map((_, i) => (
            <line key={`gy_${i}`} x1={0} y1={(i + 1) * 32} x2={W} y2={(i + 1) * 32} />
          ))}
        </g>
      )}

      {/* Aromatic Delocalized Circles */}
      {aromaticRings.map((ring) => (
        <circle
          key={ring.key}
          cx={ring.cx}
          cy={ring.cy}
          r={ring.r}
          fill="none"
          stroke={ring.color}
          strokeWidth={2.2}
        />
      ))}

      {/* Bonds */}
      {scene.bonds.map((b: ChemistryBond) => {
        const a = atomMap.get(b.fromId);
        const c = atomMap.get(b.toId);
        if (!a || !c) return null;
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const ux = dx / len;
        const uy = dy / len;
        const stroke = selectedBondId === b.id ? '#0284c7' : b.color || '#0f172a';
        const sw = selectedBondId === b.id ? 3 : 2.3;
        const mx = (a.x + c.x) / 2;
        const my = (a.y + c.y) / 2;

        return (
          <g
            key={b.id}
            data-hit-role="bond"
            className={interactive ? 'cursor-pointer' : undefined}
            onClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onSelectBond?.(b.id);
            }}
          >
            <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke="transparent" strokeWidth={14} data-hit-role="bond" />
            {b.order === 'double' && (
              <>
                <line x1={a.x + nx * 3.5} y1={a.y + ny * 3.5} x2={c.x + nx * 3.5} y2={c.y + ny * 3.5} stroke={stroke} strokeWidth={sw} />
                <line x1={a.x - nx * 3.5} y1={a.y - ny * 3.5} x2={c.x - nx * 3.5} y2={c.y - ny * 3.5} stroke={stroke} strokeWidth={sw} />
              </>
            )}
            {b.order === 'triple' && (
              <>
                <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke={stroke} strokeWidth={sw} />
                <line x1={a.x + nx * 5.2} y1={a.y + ny * 5.2} x2={c.x + nx * 5.2} y2={c.y + ny * 5.2} stroke={stroke} strokeWidth={sw - 0.3} />
                <line x1={a.x - nx * 5.2} y1={a.y - ny * 5.2} x2={c.x - nx * 5.2} y2={c.y - ny * 5.2} stroke={stroke} strokeWidth={sw - 0.3} />
              </>
            )}
            {b.order === 'wedge' && (
              <polygon
                points={`${a.x},${a.y} ${(c.x + nx * 6).toFixed(1)},${(c.y + ny * 6).toFixed(1)} ${(c.x - nx * 6).toFixed(1)},${(c.y - ny * 6).toFixed(1)}`}
                fill={stroke}
              />
            )}
            {b.order === 'dashed' && (
              <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke={stroke} strokeWidth={sw} strokeDasharray="5,4" />
            )}
            {b.order === 'dative' && (
              <>
                <line x1={a.x} y1={a.y} x2={c.x} y2={c.y} stroke={stroke} strokeWidth={sw} />
                <polygon
                  points={`${(mx + ux * 6).toFixed(1)},${(my + uy * 6).toFixed(1)} ${(mx - ux * 6 + nx * 5).toFixed(1)},${(
                    my -
                    uy * 6 +
                    ny * 5
                  ).toFixed(1)} ${(mx - ux * 6 - nx * 5).toFixed(1)},${(my - uy * 6 - ny * 5).toFixed(1)}`}
                  fill={stroke}
                />
              </>
            )}
            {(b.order === 'single' || b.order === 'aromatic' || b.order === 'ionic') && (
              <line
                x1={a.x}
                y1={a.y}
                x2={c.x}
                y2={c.y}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={b.order === 'ionic' ? '3,4' : undefined}
              />
            )}
            {b.label && !b.hideLabel && (() => {
              const bx = mx + nx * 13 + (b.labelDx ?? 0);
              const by = my + ny * 13 + (b.labelDy ?? 0);
              const bLblKey = `bond_${b.id}`;
              const showBondDel = interactive && Boolean(onDeleteBondLabel) && (selectedBondId === b.id || hoverLabelKey === bLblKey);
              return (
                <g
                  data-hit-role="bond_label"
                  className={interactive && onMoveBondLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                  onPointerEnter={() => interactive && setHoverLabelKey(bLblKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === bLblKey ? null : k))}
                  onPointerDown={(ev) => {
                    if (!interactive || !onMoveBondLabel || !isPrimaryPointer(ev)) return;
                    ev.stopPropagation();
                    capturePointerSafe(resolvedRef.current, ev.pointerId);
                    const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
                    dragRef.current = {
                      type: 'bond_label',
                      id: b.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: b.labelDx ?? 0,
                      origDy: b.labelDy ?? 0,
                    };
                    onSelectBond?.(b.id);
                  }}
                >
                  {interactive && onMoveBondLabel && (
                    <rect x={bx - 24} y={by - 12} width={48} height={18} rx={4} fill="transparent" data-hit-role="bond_label" />
                  )}
                  <text
                    x={bx}
                    y={by}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight="bold"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={3.5}
                    fill={stroke}
                    data-hit-role="bond_label"
                  >
                    {renderChemSubSupTspans(b.label)}
                  </text>
                  {showBondDel && (
                    <ChemDeleteLabelBadge x={bx + 22} y={by - 10} onDelete={() => onDeleteBondLabel!(b.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Pending bond preview */}
      {interactive && pendingFromAtomId && hoverCursor && atomMap.has(pendingFromAtomId) && (
        <line
          x1={atomMap.get(pendingFromAtomId)!.x}
          y1={atomMap.get(pendingFromAtomId)!.y}
          x2={hoverCursor.x}
          y2={hoverCursor.y}
          stroke="#0284c7"
          strokeWidth={2}
          strokeDasharray="5,4"
        />
      )}

      {/* Reaction Arrows */}
      {scene.arrows.map((ar: ChemistryArrow) => {
        const dx = ar.x2 - ar.x1;
        const dy = ar.y2 - ar.y1;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        const stroke = selectedArrowId === ar.id ? '#0284c7' : ar.color || '#0f172a';
        const mx = (ar.x1 + ar.x2) / 2;
        const my = (ar.y1 + ar.y2) / 2;

        return (
          <g
            key={ar.id}
            data-hit-role="arrow"
            className={interactive ? 'cursor-pointer' : undefined}
            onClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onSelectArrow?.(ar.id);
            }}
          >
            <line x1={ar.x1} y1={ar.y1} x2={ar.x2} y2={ar.y2} stroke="transparent" strokeWidth={18} data-hit-role="arrow" />
            {ar.kind === 'equilibrium' ? (
              <>
                <line x1={ar.x1} y1={ar.y1 - 4} x2={ar.x2} y2={ar.y2 - 4} stroke={stroke} strokeWidth={2} />
                <polygon points={`${ar.x2},${ar.y2 - 4} ${ar.x2 - 9},${ar.y2 - 9} ${ar.x2 - 9},${ar.y2 - 4}`} fill={stroke} />
                <line x1={ar.x1} y1={ar.y1 + 4} x2={ar.x2} y2={ar.y2 + 4} stroke={stroke} strokeWidth={2} />
                <polygon points={`${ar.x1},${ar.y1 + 4} ${ar.x1 + 9},${ar.y1 + 9} ${ar.x1 + 9},${ar.y1 + 4}`} fill={stroke} />
              </>
            ) : (
              <>
                <line
                  x1={ar.x1}
                  y1={ar.y1}
                  x2={ar.x2}
                  y2={ar.y2}
                  stroke={stroke}
                  strokeWidth={2.2}
                  strokeDasharray={ar.kind === 'retrosynthesis' ? '6,4' : undefined}
                />
                <polygon
                  points={`${ar.x2},${ar.y2} ${(ar.x2 - ux * 10 + nx * 5).toFixed(1)},${(ar.y2 - uy * 10 + ny * 5).toFixed(1)} ${(
                    ar.x2 -
                    ux * 10 -
                    nx * 5
                  ).toFixed(1)},${(ar.y2 - uy * 10 - ny * 5).toFixed(1)}`}
                  fill={stroke}
                />
                {ar.kind === 'resonance' && (
                  <polygon
                    points={`${ar.x1},${ar.y1} ${(ar.x1 + ux * 10 + nx * 5).toFixed(1)},${(ar.y1 + uy * 10 + ny * 5).toFixed(1)} ${(
                      ar.x1 +
                      ux * 10 -
                      nx * 5
                    ).toFixed(1)},${(ar.y1 + uy * 10 - ny * 5).toFixed(1)}`}
                    fill={stroke}
                  />
                )}
                {ar.kind === 'no_reaction' && (
                  <>
                    <line x1={mx - 6} y1={my - 8} x2={mx + 6} y2={my + 8} stroke="#dc2626" strokeWidth={2.2} />
                    <line x1={mx + 6} y1={my - 8} x2={mx - 6} y2={my + 8} stroke="#dc2626" strokeWidth={2.2} />
                  </>
                )}
              </>
            )}
            {ar.aboveText && !ar.hideLabels && (() => {
              const ax = mx + (ar.aboveDx ?? 0);
              const ay = my - 14 + (ar.aboveDy ?? 0);
              const aKey = `ar_a_${ar.id}`;
              const showDel = interactive && Boolean(onDeleteArrowLabel) && (selectedArrowId === ar.id || hoverLabelKey === aKey);
              return (
                <g
                  data-hit-role="arrow_above"
                  className={interactive && onMoveArrowLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                  onPointerEnter={() => interactive && setHoverLabelKey(aKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === aKey ? null : k))}
                  onPointerDown={(ev) => {
                    if (!interactive || !onMoveArrowLabel || !isPrimaryPointer(ev)) return;
                    ev.stopPropagation();
                    capturePointerSafe(resolvedRef.current, ev.pointerId);
                    const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
                    dragRef.current = {
                      type: 'arrow_above',
                      id: ar.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: ar.aboveDx ?? 0,
                      origDy: ar.aboveDy ?? 0,
                    };
                    onSelectArrow?.(ar.id);
                  }}
                >
                  {interactive && onMoveArrowLabel && (
                    <rect x={ax - 34} y={ay - 12} width={68} height={18} rx={4} fill="transparent" data-hit-role="arrow_above" />
                  )}
                  <text x={ax} y={ay} textAnchor="middle" fontSize={11} fontWeight="bold" fill={stroke} data-hit-role="arrow_above">
                    {renderChemSubSupTspans(ar.aboveText)}
                  </text>
                  {showDel && (
                    <ChemDeleteLabelBadge x={ax + 32} y={ay - 10} onDelete={() => onDeleteArrowLabel!(ar.id, 'above')} />
                  )}
                </g>
              );
            })()}
            {ar.belowText && !ar.hideLabels && (() => {
              const bx = mx + (ar.belowDx ?? 0);
              const by = my + 22 + (ar.belowDy ?? 0);
              const bKey = `ar_b_${ar.id}`;
              const showDel = interactive && Boolean(onDeleteArrowLabel) && (selectedArrowId === ar.id || hoverLabelKey === bKey);
              return (
                <g
                  data-hit-role="arrow_below"
                  className={interactive && onMoveArrowLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                  onPointerEnter={() => interactive && setHoverLabelKey(bKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === bKey ? null : k))}
                  onPointerDown={(ev) => {
                    if (!interactive || !onMoveArrowLabel || !isPrimaryPointer(ev)) return;
                    ev.stopPropagation();
                    capturePointerSafe(resolvedRef.current, ev.pointerId);
                    const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
                    dragRef.current = {
                      type: 'arrow_below',
                      id: ar.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: ar.belowDx ?? 0,
                      origDy: ar.belowDy ?? 0,
                    };
                    onSelectArrow?.(ar.id);
                  }}
                >
                  {interactive && onMoveArrowLabel && (
                    <rect x={bx - 34} y={by - 12} width={68} height={18} rx={4} fill="transparent" data-hit-role="arrow_below" />
                  )}
                  <text x={bx} y={by} textAnchor="middle" fontSize={11} fontWeight="bold" fill={stroke} data-hit-role="arrow_below">
                    {renderChemSubSupTspans(ar.belowText)}
                  </text>
                  {showDel && (
                    <ChemDeleteLabelBadge x={bx + 32} y={by - 10} onDelete={() => onDeleteArrowLabel!(ar.id, 'below')} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Lab Apparatus & Enthalpy / Bohr */}
      {scene.apparatus.map((ap: ChemistryApparatus) => {
        const sc = ap.scale || 1;
        const stroke = selectedApparatusId === ap.id ? '#0284c7' : ap.color || '#0f172a';
        const liq = ap.liquidColor || '#bae6fd';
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

        return (
          <g
            key={ap.id}
            transform={`translate(${ap.x},${ap.y}) scale(${sc})`}
            data-hit-role="apparatus"
            className={interactive ? 'cursor-move' : undefined}
            onPointerDown={(ev) => {
              if (!interactive || !isPrimaryPointer(ev)) return;
              ev.stopPropagation();
              capturePointerSafe(resolvedRef.current, ev.pointerId);
              const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
              dragRef.current = {
                type: 'apparatus',
                id: ap.id,
                moved: false,
                startX: raw.x,
                startY: raw.y,
                origDx: 0,
                origDy: 0,
              };
              onSelectApparatus?.(ap.id);
            }}
            onClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onSelectApparatus?.(ap.id);
            }}
          >
            <circle cx={0} cy={0} r={45} fill="transparent" data-hit-role="apparatus" />
            {ap.kind === 'beaker' && (
              <>
                <rect x={-32} y={-10} width={64} height={52} rx={4} fill={liq} opacity={0.6} />
                <path d="M -36 -45 L -32 42 L 32 42 L 36 -45" fill="none" stroke={stroke} strokeWidth={2.4} />
                <line x1={-18} y1={-15} x2={-6} y2={-15} stroke={stroke} strokeWidth={1.4} />
                <line x1={-18} y1={5} x2={-6} y2={5} stroke={stroke} strokeWidth={1.4} />
                <line x1={-18} y1={25} x2={-6} y2={25} stroke={stroke} strokeWidth={1.4} />
              </>
            )}
            {ap.kind === 'erlenmeyer' && (
              <>
                <polygon points="-38,40 38,40 20,0 -20,0" fill={liq} opacity={0.65} />
                <path d="M -12 -45 L -12 -15 L -40 42 L 40 42 L 12 -15 L 12 -45" fill="none" stroke={stroke} strokeWidth={2.4} />
              </>
            )}
            {ap.kind === 'round_flask' && (
              <>
                <circle cx={0} cy={14} r={32} fill={liq} opacity={0.65} />
                <circle cx={0} cy={14} r={32} fill="none" stroke={stroke} strokeWidth={2.4} />
                <rect x={-10} y={-44} width={20} height={28} fill="#ffffff" stroke={stroke} strokeWidth={2.4} />
              </>
            )}
            {ap.kind === 'burette' && (
              <>
                <rect x={-8} y={-45} width={16} height={82} fill={liq} opacity={0.6} stroke={stroke} strokeWidth={2} />
                <line x1={-8} y1={42} x2={12} y2={42} stroke="#dc2626" strokeWidth={3} />
                <polygon points="-3,37 3,37 0,58" fill={stroke} />
              </>
            )}
            {ap.kind === 'burner' && (
              <>
                <rect x={-24} y={28} width={48} height={10} rx={3} fill="#475569" />
                <rect x={-6} y={-5} width={12} height={33} fill="#64748b" />
                <path d="M 0 -38 Q 16 -18 0 -6 Q -16 -18 0 -38 Z" fill="#f97316" />
              </>
            )}
            {ap.kind === 'galvanic_cell' && (
              <>
                <rect x={-185} y={-25} width={125} height={90} rx={5} fill={liq} opacity={0.45} stroke={stroke} strokeWidth={2} />
                <rect x={60} y={-25} width={125} height={90} rx={5} fill="#7dd3fc" opacity={0.45} stroke={stroke} strokeWidth={2} />
                <rect x={-150} y={-45} width={20} height={82} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
                <rect x={130} y={-45} width={20} height={82} fill="#d97706" stroke="#78350f" strokeWidth={1.8} />
                <path d="M -85 20 L -85 -48 L 85 -48 L 85 20" fill="none" stroke="#475569" strokeWidth={14} strokeLinecap="round" />
                <path d="M -85 20 L -85 -48 L 85 -48 L 85 20" fill="none" stroke="#f8fafc" strokeWidth={9} strokeLinecap="round" />
                <polyline points="-140,-45 -140,-92 140,-92 140,-45" fill="none" stroke="#0f172a" strokeWidth={2} />
                <circle cx={0} cy={-92} r={20} fill="#ffffff" stroke="#0284c7" strokeWidth={2.2} />
                <text x={0} y={-87} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0284c7">
                  V
                </text>
                {ap.subLabel && (
                  <text x={0} y={-62} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#0284c7">
                    {renderChemSubSupTspans(ap.subLabel)}
                  </text>
                )}
              </>
            )}
            {ap.kind === 'bohr_atom' && (
              <>
                <circle cx={0} cy={0} r={18} fill="#fef2f2" stroke="#dc2626" strokeWidth={2} />
                <text x={0} y={5} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#dc2626">
                  +{z}
                </text>
                {shells.map((cnt, sIdx) => {
                  const r = 36 + sIdx * 24;
                  return (
                    <g key={sIdx}>
                      <circle cx={0} cy={0} r={r} fill="none" stroke="#64748b" strokeWidth={1.4} strokeDasharray="4,3" />
                      {Array.from({ length: cnt }).map((_, k) => {
                        const ang = -Math.PI / 2 + (k * 2 * Math.PI) / cnt;
                        return <circle key={k} cx={r * Math.cos(ang)} cy={r * Math.sin(ang)} r={4.5} fill="#0284c7" />;
                      })}
                    </g>
                  );
                })}
              </>
            )}
            {ap.kind === 'enthalpy_curve' && (
              <>
                <line x1={-180} y1={75} x2={-180} y2={-85} stroke="#0f172a" strokeWidth={2.2} />
                <line x1={-180} y1={75} x2={195} y2={75} stroke="#0f172a" strokeWidth={2.2} />
                <path d="M -175 -15 L -95 -15 Q -15 -95 45 45 L 175 45" fill="none" stroke="#dc2626" strokeWidth={2.8} />
                <path d="M -95 -15 Q -15 -50 45 45" fill="none" stroke="#059669" strokeWidth={2} strokeDasharray="5,4" />
                <text x={-145} y={-24} fontSize={11} fontWeight="bold" fill="#0f172a">
                  المتفاعلات
                </text>
                <text x={110} y={36} fontSize={11} fontWeight="bold" fill="#0f172a">
                  النواتج
                </text>
                <text x={-15} y={-70} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#dc2626">
                  Ea
                </text>
              </>
            )}
            {ap.kind === 'electrolysis_cell' && (
              <>
                <rect x={-105} y={-18} width={210} height={84} rx={6} fill={liq} opacity={0.5} stroke={stroke} strokeWidth={2.2} />
                <rect x={-66} y={-42} width={18} height={86} fill="#64748b" stroke="#0f172a" strokeWidth={1.8} />
                <rect x={48} y={-42} width={18} height={86} fill="#64748b" stroke="#0f172a" strokeWidth={1.8} />
                <polyline points="-57,-42 -57,-88 -18,-88" fill="none" stroke="#0f172a" strokeWidth={2} />
                <polyline points="57,-42 57,-88 18,-88" fill="none" stroke="#0f172a" strokeWidth={2} />
                <rect x={-24} y={-102} width={48} height={28} rx={6} fill="#ffffff" stroke="#0284c7" strokeWidth={2} />
                <text x={-11} y={-84} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#dc2626">
                  +
                </text>
                <text x={11} y={-84} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0284c7">
                  -
                </text>
                <circle cx={-72} cy={-2} r={3} fill="#ffffff" stroke="#0284c7" strokeWidth={1.2} />
                <circle cx={-75} cy={-12} r={2.5} fill="#ffffff" stroke="#0284c7" strokeWidth={1.2} />
                <circle cx={72} cy={-5} r={3} fill="#ffffff" stroke="#059669" strokeWidth={1.2} />
                <circle cx={74} cy={-15} r={2.5} fill="#ffffff" stroke="#059669" strokeWidth={1.2} />
              </>
            )}
            {ap.kind === 'distillation_unit' && (
              <>
                <circle cx={-110} cy={14} r={32} fill={liq} opacity={0.6} stroke={stroke} strokeWidth={2.2} />
                <path d="M -118 -46 L -118 -16 M -102 -46 L -102 -16" fill="none" stroke={stroke} strokeWidth={2.2} />
                <line x1={-110} y1={-64} x2={-110} y2={-10} stroke="#dc2626" strokeWidth={2} />
                <path d="M -102 -36 L -55 -36 L 60 12" fill="none" stroke={stroke} strokeWidth={2.2} />
                <rect x={-42} y={-26} width={94} height={22} rx={4} transform="rotate(22 5 -15)" fill="#bae6fd" opacity={0.55} stroke="#0284c7" strokeWidth={1.6} />
                <path d="M 96 -2 L 96 14 L 74 52 L 136 52 L 114 14 L 114 -2" fill="none" stroke={stroke} strokeWidth={2.2} />
                <polygon points="78,50 132,50 120,28 90,28" fill={liq} opacity={0.65} />
                <path d="M -110 52 Q -100 66 -110 74 Q -120 66 -110 52 Z" fill="#f97316" />
              </>
            )}
            {ap.kind === 'test_tube_rack' && (
              <>
                <rect x={-16} y={-12} width={32} height={58} rx={14} fill={liq} opacity={0.6} stroke={stroke} strokeWidth={2.2} />
                <rect x={-19} y={-50} width={38} height={14} rx={2} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
                <path d="M 0 -50 L 0 -72 L 75 -72 L 75 -20" fill="none" stroke={stroke} strokeWidth={2.2} />
                <circle cx={-4} cy={4} r={2.8} fill="#ffffff" stroke="#475569" strokeWidth={1} />
                <circle cx={5} cy={-4} r={3} fill="#ffffff" stroke="#475569" strokeWidth={1} />
                <circle cx={0} cy={-18} r={2.5} fill="#ffffff" stroke="#475569" strokeWidth={1} />
              </>
            )}
            {ap.kind === 'ph_meter_setup' && (
              <>
                <rect x={-78} y={-8} width={76} height={62} rx={4} fill={liq} opacity={0.55} stroke={stroke} strokeWidth={2.2} />
                <rect x={-46} y={-42} width={12} height={72} rx={3} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.8} />
                <path d="M -40 -42 L -40 -68 L 46 -68 L 46 -32" fill="none" stroke="#0f172a" strokeWidth={2} />
                <rect x={16} y={-32} width={76} height={56} rx={8} fill="#f8fafc" stroke="#0284c7" strokeWidth={2.2} />
                <rect x={24} y={-22} width={60} height={22} rx={3} fill="#ecfdf5" stroke="#059669" strokeWidth={1.4} />
                <text x={54} y={-7} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#065f46">
                  {ap.subLabel || 'pH 7.00'}
                </text>
              </>
            )}
            {ap.label && !ap.hideLabel && (() => {
              const apx = ap.labelDx ?? 0;
              const apy = 92 + (ap.labelDy ?? 0);
              const apKey = `ap_${ap.id}`;
              const showApDel = interactive && Boolean(onDeleteApparatusLabel) && (selectedApparatusId === ap.id || hoverLabelKey === apKey);
              return (
                <g
                  data-hit-role="apparatus_label"
                  className={interactive && onMoveApparatusLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                  onPointerEnter={() => interactive && setHoverLabelKey(apKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === apKey ? null : k))}
                  onPointerDown={(ev) => {
                    if (!interactive || !onMoveApparatusLabel || !isPrimaryPointer(ev)) return;
                    ev.stopPropagation();
                    capturePointerSafe(resolvedRef.current, ev.pointerId);
                    const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
                    dragRef.current = {
                      type: 'apparatus_label',
                      id: ap.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: ap.labelDx ?? 0,
                      origDy: ap.labelDy ?? 0,
                      scale: sc,
                    };
                    onSelectApparatus?.(ap.id);
                  }}
                >
                  {interactive && onMoveApparatusLabel && (
                    <rect x={apx - 44} y={apy - 13} width={88} height={20} rx={4} fill="transparent" data-hit-role="apparatus_label" />
                  )}
                  <text
                    x={apx}
                    y={apy}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight="bold"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={3.5}
                    fill={stroke}
                    data-hit-role="apparatus_label"
                  >
                    {renderChemSubSupTspans(ap.label)}
                  </text>
                  {showApDel && (
                    <ChemDeleteLabelBadge x={apx + 40} y={apy - 11} onDelete={() => onDeleteApparatusLabel!(ap.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Atoms / Labels */}
      {scene.atoms.map((a: ChemistryAtom) => {
        const isSelected = selectedAtomId === a.id || pendingFromAtomId === a.id;
        const showLabel = !a.hiddenCarbon || scene.showImplicitCarbons;
        const rawAtomLabel = a.charge ? `${a.label}^${a.charge}` : a.label;
        return (
          <g
            key={a.id}
            data-hit-role="atom"
            className={interactive ? 'cursor-pointer' : undefined}
            onPointerEnter={() => interactive && setHoverId(a.id)}
            onPointerLeave={() => interactive && setHoverId(null)}
            onPointerDown={(ev) => {
              if (!interactive || !isPrimaryPointer(ev)) return;
              ev.stopPropagation();
              capturePointerSafe(resolvedRef.current, ev.pointerId);
              const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
              dragRef.current = {
                type: 'atom',
                id: a.id,
                moved: false,
                startX: raw.x,
                startY: raw.y,
                origDx: 0,
                origDy: 0,
              };
              onSelectAtom?.(a.id);
            }}
            onClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onSelectAtom?.(a.id);
            }}
            onDoubleClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onDoubleClickAtom?.(a.id);
            }}
          >
            {interactive && (
              <circle
                cx={a.x}
                cy={a.y}
                r={isSelected || hoverId === a.id ? 12 : 9}
                fill={isSelected ? 'rgba(2,132,199,0.16)' : hoverId === a.id ? 'rgba(148,163,184,0.2)' : 'transparent'}
                stroke={isSelected ? '#0284c7' : 'none'}
                strokeWidth={1.5}
                data-hit-role="atom"
              />
            )}
            {showLabel && !a.hideLabel && (() => {
              const ax = a.x + (a.labelDx ?? 0);
              const ay = a.y + 5 + (a.labelDy ?? 0);
              const aKey = `atom_${a.id}`;
              const hasOffset = (a.labelDx ?? 0) !== 0 || (a.labelDy ?? 0) !== 0;
              const showAtomDel = interactive && Boolean(onDeleteAtomLabel) && (isSelected || hoverLabelKey === aKey);
              return (
                <g
                  data-hit-role="atom_label"
                  className={interactive && onMoveAtomLabel ? 'cursor-grab active:cursor-grabbing' : undefined}
                  onPointerEnter={() => interactive && setHoverLabelKey(aKey)}
                  onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === aKey ? null : k))}
                  onPointerDown={(ev) => {
                    // Only intercept label drag separately if user drags with Shift or when an explicit atom label offset/handler is active, OR let dragging atom label directly move labelDx/dy when atom dot itself is separate; wait: dot hit radius is 12 around (a.x, a.y), so if label is offset or user clicks label hit area, drag atom_label when onMoveAtomLabel is passed on text when label is offset OR Alt/Shift, wait — even simpler: if we render a subtle label hit target around (ax, ay) only when hasOffset || isSelected, dot drags atom and selected/offset label drags label! Wait: user expects dragging ANY label directly to move the label, and dragging the atom dot/circle to move the atom. Let's put the circle dot ABOVE or handle dot hit circle separately from text! Wait: in Chemistry, the atom text IS centered on (a.x, a.y) by default! If text intercepts pointerDown on (a.x, a.y), then user couldn't drag the atom itself! So let's keep atom position draggable from the main atom group, AND drag labelDx/labelDy when either (a.labelDx||0)!==0 || (a.labelDy||0)!==0 || ev.shiftKey, OR provide a dedicated small label-handle chip when selected + always drag label when label is offset! Even better: let's add a tiny drag pill when selected AND if offset, dragging the text moves labelDx/dy.
                    if (!interactive || !onMoveAtomLabel || !isPrimaryPointer(ev)) return;
                    if (!hasOffset && !isSelected && !ev.shiftKey) return;
                    ev.stopPropagation();
                    capturePointerSafe(resolvedRef.current, ev.pointerId);
                    const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
                    dragRef.current = {
                      type: 'atom_label',
                      id: a.id,
                      moved: false,
                      startX: raw.x,
                      startY: raw.y,
                      origDx: a.labelDx ?? 0,
                      origDy: a.labelDy ?? 0,
                    };
                    onSelectAtom?.(a.id);
                  }}
                >
                  <text
                    x={ax}
                    y={ay}
                    direction="ltr"
                    unicodeBidi="isolate"
                    textAnchor="middle"
                    fontSize={14}
                    fontWeight="bold"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={6}
                    strokeLinejoin="round"
                    fill={a.color || '#0f172a'}
                    data-hit-role={hasOffset || isSelected ? 'atom_label' : 'atom'}
                  >
                    {renderChemSubSupTspans(rawAtomLabel)}
                  </text>
                  {showAtomDel && (
                    <ChemDeleteLabelBadge x={ax + 16} y={ay - 14} onDelete={() => onDeleteAtomLabel!(a.id)} />
                  )}
                </g>
              );
            })()}
          </g>
        );
      })}

      {/* Annotations */}
      {scene.annotations.map((an: ChemistryAnnotation) => {
        const isSel = selectedAnnotationId === an.id;
        const anKey = `an_${an.id}`;
        const showAnDel = interactive && Boolean(onDeleteAnnotation) && (isSel || hoverLabelKey === anKey);
        return (
          <g
            key={an.id}
            data-hit-role="annotation"
            className={interactive ? 'cursor-move' : undefined}
            onPointerEnter={() => interactive && setHoverLabelKey(anKey)}
            onPointerLeave={() => interactive && setHoverLabelKey((k) => (k === anKey ? null : k))}
            onPointerDown={(ev) => {
              if (!interactive || !isPrimaryPointer(ev)) return;
              ev.stopPropagation();
              capturePointerSafe(resolvedRef.current, ev.pointerId);
              const raw = getCoords(resolvedRef.current, ev.clientX, ev.clientY, W, H);
              dragRef.current = {
                type: 'annotation',
                id: an.id,
                moved: false,
                startX: raw.x,
                startY: raw.y,
                origDx: 0,
                origDy: 0,
              };
              onSelectAnnotation?.(an.id);
            }}
            onDoubleClick={(ev) => {
              if (!interactive) return;
              ev.stopPropagation();
              onDoubleClickAnnotation?.(an.id);
            }}
          >
            <text
              x={an.x}
              y={an.y}
              textAnchor="middle"
              fontSize={an.fontSize || 12}
              fontWeight={an.fontWeight || 'bold'}
              paintOrder="stroke"
              stroke="#ffffff"
              strokeWidth={4}
              fill={isSel ? '#0284c7' : an.color || '#0f172a'}
              data-hit-role="annotation"
            >
              {renderChemSubSupTspans(an.text)}
            </text>
            {showAnDel && (
              <ChemDeleteLabelBadge x={an.x + 28} y={an.y - 12} onDelete={() => onDeleteAnnotation!(an.id)} />
            )}
          </g>
        );
      })}
    </svg>
  );
};
