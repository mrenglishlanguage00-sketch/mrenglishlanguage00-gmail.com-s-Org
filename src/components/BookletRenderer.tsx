import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import QRCode from 'qrcode';
import {
  computeBookletVerificationHash,
  formatBookletNumber,
  formatBookletPageLabel,
  type BookletVirtualPage,
} from '../lib/bookletEngine';
import {
  BOOKLET_BLOCK_META,
  BOOKLET_COVER_TEMPLATES,
  BOOKLET_FONT_OPTIONS,
  BOOKLET_FORMAT_SPECS,
} from '../lib/bookletPresets';
import type {
  BookletBlock,
  BookletBoxStyleId,
  BookletCoverPattern,
  BookletCoverTemplate,
  BookletDesignConfig,
  BookletPageFrameId,
  BookletPageNumberBadgeId,
  BookletRecord,
} from '../types/booklet';
import type { AlgebraScene, ChemistryScene, GeometryScene, PhysicsScene } from '../types/exam';
import { AlgebraSvgRenderer } from './AlgebraSvgRenderer';
import { ChemistrySvgRenderer } from './ChemistrySvgRenderer';
import { GeometrySvgRenderer } from './GeometrySvgRenderer';
import { PhysicsSvgRenderer } from './PhysicsSvgRenderer';
import { SafeRichContent } from './SafeRichContent';

function isSafeImgUrl(url?: string): boolean {
  if (!url) return false;
  const t = url.trim();
  if (t.startsWith('/api/uploads/') || t.startsWith('/assets/')) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(t)) return true;
  try {
    return new URL(t).protocol === 'https:';
  } catch {
    return false;
  }
}

function getFontCss(family: BookletDesignConfig['fontFamily']): string {
  return BOOKLET_FONT_OPTIONS.find((f) => f.id === family)?.cssFamily || BOOKLET_FONT_OPTIONS[0].cssFamily;
}

function BookletKatex({ latex }: { latex: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    try {
      katex.render(latex.slice(0, 1500), ref.current, {
        displayMode: true,
        throwOnError: false,
        trust: false,
        strict: false,
      });
    } catch {
      ref.current.textContent = latex;
    }
  }, [latex]);
  return <div ref={ref} dir="ltr" className="my-1.5 text-center overflow-x-auto" />;
}

function BookletQrBadge({ value, size = 56 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string>('');
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt="Verification QR"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className="rounded border border-slate-200 bg-white p-0.5 shrink-0"
    />
  );
}

// ── Decorative SVG Cover Patterns (pure vector, ultra-crisp in 300 DPI PDF) ──
function CoverVectorPattern({
  pattern,
  color,
  opacity = 0.14,
}: {
  pattern: BookletCoverPattern;
  color: string;
  opacity?: number;
}) {
  const pid = `pat_${pattern}_${color.replace('#', '')}`;
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 400 560"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        {pattern === 'dot_matrix' && (
          <pattern id={pid} width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.8" fill={color} fillOpacity={opacity * 1.4} />
          </pattern>
        )}
        {pattern === 'diagonal_hatch' && (
          <pattern id={pid} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="18" stroke={color} strokeWidth="1.2" strokeOpacity={opacity * 1.2} />
          </pattern>
        )}
        {pattern === 'editorial_grid' && (
          <pattern id={pid} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke={color} strokeWidth="0.7" strokeOpacity={opacity} />
          </pattern>
        )}
        {pattern === 'molecular_hex' && (
          <pattern id={pid} width="56" height="48" patternUnits="userSpaceOnUse">
            <polygon
              points="14,2 28,10 28,26 14,34 0,26 0,10"
              fill="none"
              stroke={color}
              strokeWidth="1"
              strokeOpacity={opacity * 1.2}
            />
            <polygon
              points="42,26 56,34 56,50 42,58 28,50 28,34"
              fill="none"
              stroke={color}
              strokeWidth="1"
              strokeOpacity={opacity}
            />
          </pattern>
        )}
      </defs>

      {(pattern === 'dot_matrix' || pattern === 'diagonal_hatch' || pattern === 'editorial_grid' || pattern === 'molecular_hex') && (
        <rect width="400" height="560" fill={`url(#${pid})`} />
      )}

      {pattern === 'geometric_lines' && (
        <g stroke={color} strokeOpacity={opacity * 1.2} fill="none" strokeWidth="1.2">
          <line x1="0" y1="110" x2="400" y2="20" />
          <line x1="0" y1="145" x2="400" y2="55" />
          <line x1="0" y1="450" x2="400" y2="360" />
          <polygon points="310,40 385,85 385,175 310,220 235,175 235,85" strokeOpacity={opacity} />
          <polygon points="60,360 120,395 120,465 60,500 0,465 0,395" strokeOpacity={opacity * 0.9} />
        </g>
      )}

      {pattern === 'radial_rings' && (
        <g stroke={color} fill="none">
          {[55, 100, 145, 195, 250].map((r) => (
            <circle key={r} cx="200" cy="240" r={r} strokeWidth="1.1" strokeOpacity={opacity} />
          ))}
        </g>
      )}

      {pattern === 'circuit_grid' && (
        <g stroke={color} fill="none" strokeOpacity={opacity * 1.3} strokeWidth="1.2">
          <path d="M0 90 H90 L120 120 H220" />
          <circle cx="220" cy="120" r="4" fill={color} fillOpacity={opacity * 1.5} />
          <path d="M400 170 H300 L270 200 H190" />
          <circle cx="190" cy="200" r="4" fill={color} fillOpacity={opacity * 1.5} />
          <path d="M0 430 H120 L155 395 H280 L310 425 H400" />
          <circle cx="155" cy="395" r="4" />
          <rect x="30" y="30" width="44" height="44" strokeDasharray="4 4" />
          <rect x="326" y="476" width="44" height="44" strokeDasharray="4 4" />
        </g>
      )}

      {pattern === 'wave_contours' && (
        <g stroke={color} fill="none" strokeOpacity={opacity * 1.3} strokeWidth="1.2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M-20 ${360 + i * 28} Q 100 ${320 + i * 22}, 200 ${365 + i * 25} T 420 ${350 + i * 26}`}
            />
          ))}
        </g>
      )}

      {pattern === 'layered_waves' && (
        <g fill={color}>
          <path d="M0 420 Q120 380 240 430 T400 400 L400 560 L0 560 Z" fillOpacity={opacity * 0.75} />
          <path d="M0 465 Q140 435 270 480 T400 455 L400 560 L0 560 Z" fillOpacity={opacity * 1.15} />
        </g>
      )}

      {pattern === 'arch_islamic' && (
        <g stroke={color} fill="none" strokeOpacity={opacity * 1.4} strokeWidth="1.4">
          <path d="M60 510 L60 210 Q60 95 200 60 Q340 95 340 210 L340 510" />
          <path d="M74 500 L74 218 Q74 115 200 80 Q326 115 326 218 L326 500" strokeOpacity={opacity * 0.9} />
          <polygon points="200,32 214,46 200,60 186,46" fill={color} fillOpacity={opacity} />
        </g>
      )}

      {pattern === 'corner_ornaments' && (
        <g stroke={color} fill="none" strokeOpacity={opacity * 1.6} strokeWidth="1.6">
          <path d="M26 68 V26 H68" />
          <path d="M332 26 H374 V68" />
          <path d="M26 492 V534 H68" />
          <path d="M332 534 H374 V492" />
          <rect x="20" y="20" width="12" height="12" transform="rotate(45 26 26)" fill={color} fillOpacity={opacity * 0.9} />
          <rect x="368" y="528" width="12" height="12" transform="rotate(45 374 534)" fill={color} fillOpacity={opacity * 0.9} />
        </g>
      )}
    </svg>
  );
}

// ── Reusable Cover Visual (full page OR gallery thumbnail) ──
export function BookletCoverVisual({
  template,
  cover,
  primaryOverride,
  accentOverride,
  secondaryOverride,
  fontFamily = 'ibm_plex',
  dir = 'rtl',
  thumbnail = false,
  serialCode,
}: {
  template: BookletCoverTemplate;
  cover: BookletDesignConfig['cover'];
  primaryOverride?: string;
  accentOverride?: string;
  secondaryOverride?: string;
  fontFamily?: BookletDesignConfig['fontFamily'];
  dir?: 'rtl' | 'ltr';
  thumbnail?: boolean;
  serialCode?: string;
}) {
  const p = primaryOverride || template.primaryColor;
  const s = secondaryOverride || template.secondaryColor;
  const a = accentOverride || template.accentColor;
  const isDark = Boolean(template.isDarkCover);
  const bg = template.surfaceColor;
  const fg = template.textColor;
  const patColor = isDark ? a : p;

  if (!thumbnail && isSafeImgUrl(cover.customCoverImageUrl)) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-slate-900" dir={dir}>
        <img
          src={cover.customCoverImageUrl}
          alt={cover.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15" />
        <div className="relative z-10 h-full flex flex-col justify-between p-12 text-white">
          <div className="flex items-center justify-between gap-4">
            {cover.institutionName && <span className="text-sm font-bold tracking-wide">{cover.institutionName}</span>}
            {isSafeImgUrl(cover.logoUrl) && (
              <img src={cover.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="h-14 w-auto object-contain bg-white/95 rounded-lg p-1.5" />
            )}
          </div>
          <div className="space-y-4">
            {cover.seriesLabel && <div className="text-sm font-semibold text-amber-300">{cover.seriesLabel}</div>}
            <h1 className="text-4xl font-extrabold leading-tight">{cover.title}</h1>
            {cover.subtitle && <p className="text-base text-slate-200 leading-relaxed max-w-xl">{cover.subtitle}</p>}
            <div className="pt-4 border-t border-white/25 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-bold">{cover.authorName || ''}</span>
              <span className="text-slate-200">{[cover.subjectLabel, cover.gradeLabel, cover.yearLabel].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir={dir}
      className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between"
      style={{ backgroundColor: bg, color: fg, fontFamily: getFontCss(fontFamily) }}
    >
      <CoverVectorPattern pattern={template.pattern} color={patColor} opacity={isDark ? 0.22 : 0.14} />

      {/* Layout Variations */}
      {template.layout === 'split_vertical' && (
        <div
          className="absolute inset-y-0 start-0"
          style={{ width: thumbnail ? '22%' : '18%', background: `linear-gradient(180deg, ${p}, ${s})` }}
        >
          <div
            className="absolute inset-y-0 end-0"
            style={{ width: thumbnail ? 3 : 6, backgroundColor: a }}
          />
        </div>
      )}

      {template.layout === 'top_banner' && (
        <div
          className="absolute inset-x-0 top-0"
          style={{ height: thumbnail ? '30%' : '26%', background: `linear-gradient(135deg, ${p}, ${s})` }}
        >
          <div className="absolute inset-x-0 bottom-0" style={{ height: thumbnail ? 3 : 6, backgroundColor: a }} />
        </div>
      )}

      {template.layout === 'bottom_editorial' && (
        <div
          className="absolute inset-x-0 bottom-0"
          style={{ height: thumbnail ? '34%' : '30%', background: `linear-gradient(135deg, ${p}, ${s})` }}
        >
          <div className="absolute inset-x-0 top-0" style={{ height: thumbnail ? 3 : 6, backgroundColor: a }} />
        </div>
      )}

      {template.layout === 'diagonal_slice' && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 560" preserveAspectRatio="none">
          <polygon points="0,0 400,0 400,210 0,295" fill={p} />
          <polygon points="0,295 400,210 400,224 0,309" fill={a} />
          <polygon points="0,515 400,480 400,560 0,560" fill={s} />
        </svg>
      )}

      {template.layout === 'centered_frame' && (
        <div
          className="absolute pointer-events-none"
          style={{
            inset: thumbnail ? 7 : 26,
            border: `${thumbnail ? 1.5 : 3}px double ${isDark ? a : p}`,
          }}
        />
      )}

      {template.layout === 'minimal_border' && (
        <div
          className="absolute pointer-events-none"
          style={{
            inset: thumbnail ? 8 : 30,
            border: `1px solid ${isDark ? a : p}`,
            borderTopWidth: thumbnail ? 3 : 8,
          }}
        />
      )}

      {template.layout === 'badge_emblem' && (
        <div
          className="absolute inset-x-0 top-0"
          style={{ height: thumbnail ? 6 : 16, backgroundColor: p }}
        />
      )}

      {/* Content Zone */}
      {thumbnail ? (
        <div
          className={`relative z-10 h-full flex flex-col justify-between p-2.5 ${
            template.layout === 'split_vertical' ? 'ps-[28%]' : ''
          }`}
        >
          <div
            className="text-[7px] font-bold truncate"
            style={{
              color:
                template.layout === 'top_banner' || template.layout === 'diagonal_slice' || isDark
                  ? '#ffffff'
                  : p,
            }}
          >
            {cover.subjectLabel || template.nameAr}
          </div>
          <div className="space-y-1">
            <div
              className="h-1.5 w-3/4 rounded-full"
              style={{
                backgroundColor:
                  template.layout === 'bottom_editorial' || isDark ? '#ffffff' : p,
              }}
            />
            <div
              className="h-1 w-1/2 rounded-full"
              style={{ backgroundColor: a }}
            />
          </div>
        </div>
      ) : (
        <div
          className={`relative z-10 h-full flex flex-col justify-between ${
            template.layout === 'split_vertical'
              ? 'ps-[24%] pe-12 py-12'
              : template.layout === 'centered_frame' || template.layout === 'arch_classic'
              ? 'p-16 text-center items-center'
              : 'p-12'
          }`}
        >
          {/* Top Header Zone */}
          <div
            className={`w-full flex items-start justify-between gap-4 ${
              template.layout === 'centered_frame' || template.layout === 'arch_classic' ? 'flex-col items-center' : ''
            }`}
            style={{
              color:
                template.layout === 'top_banner' || template.layout === 'diagonal_slice' || isDark
                  ? '#ffffff'
                  : fg,
            }}
          >
            <div className="space-y-1.5">
              {cover.institutionName && (
                <div className="text-sm font-bold tracking-wide opacity-95">{cover.institutionName}</div>
              )}
              {cover.seriesLabel && (
                <div
                  className="text-xs font-bold tracking-wide"
                  style={{
                    color:
                      template.layout === 'top_banner' || template.layout === 'diagonal_slice' || isDark
                        ? '#fde68a'
                        : a,
                  }}
                >
                  {cover.seriesLabel}
                </div>
              )}
            </div>
            {isSafeImgUrl(cover.logoUrl) && (
              <img
                src={cover.logoUrl}
                alt="Logo"
                referrerPolicy="no-referrer"
                className="h-16 w-auto object-contain bg-white rounded-lg p-1.5 shadow-sm"
              />
            )}
          </div>

          {/* Main Title Hero Zone */}
          <div
            className={`space-y-5 my-auto py-8 max-w-2xl ${
              template.layout === 'centered_frame' || template.layout === 'arch_classic' ? 'text-center mx-auto' : ''
            }`}
            style={{
              color:
                template.layout === 'diagonal_slice'
                  ? '#ffffff'
                  : isDark
                  ? fg
                  : template.layout === 'bottom_editorial'
                  ? fg
                  : fg,
            }}
          >
            {template.layout === 'badge_emblem' && (
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shadow-md mb-4"
                style={{ background: `linear-gradient(135deg, ${p}, ${s})`, borderBottom: `4px solid ${a}` }}
              >
                {(cover.subjectLabel || cover.title || 'E').slice(0, 2)}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold justify-inherit"
              style={{
                justifyContent:
                  template.layout === 'centered_frame' || template.layout === 'arch_classic'
                    ? 'center'
                    : 'flex-start',
                color:
                  template.layout === 'diagonal_slice' || isDark
                    ? a
                    : p,
              }}
            >
              <span>{cover.subjectLabel}</span>
              {cover.gradeLabel && <span>· {cover.gradeLabel}</span>}
              {cover.termLabel && <span>· {cover.termLabel}</span>}
            </div>

            <h1
              className="font-extrabold leading-[1.22] text-balance"
              style={{
                fontSize: '2.65rem',
                color: template.layout === 'diagonal_slice' ? '#ffffff' : isDark ? '#ffffff' : p,
                textShadow: template.layout === 'diagonal_slice' ? '0 2px 12px rgba(0,0,0,0.22)' : 'none',
              }}
            >
              {cover.title}
            </h1>

            <div
              className="h-1.5 w-28 rounded-full"
              style={{
                backgroundColor: a,
                marginInline: template.layout === 'centered_frame' || template.layout === 'arch_classic' ? 'auto' : undefined,
              }}
            />

            {cover.subtitle && (
              <p
                className="text-base leading-relaxed"
                style={{
                  color:
                    template.layout === 'diagonal_slice'
                      ? '#e2e8f0'
                      : isDark
                      ? '#cbd5e1'
                      : '#334155',
                }}
              >
                {cover.subtitle}
              </p>
            )}
          </div>

          {/* Footer / Author Metadata Zone */}
          <div
            className={`w-full pt-5 border-t flex flex-wrap items-end justify-between gap-4 ${
              template.layout === 'centered_frame' || template.layout === 'arch_classic' ? 'flex-col items-center text-center' : ''
            }`}
            style={{
              borderColor:
                template.layout === 'bottom_editorial' || isDark
                  ? 'rgba(255,255,255,0.25)'
                  : `${p}30`,
              color:
                template.layout === 'bottom_editorial' || template.layout === 'diagonal_slice' || isDark
                  ? '#ffffff'
                  : fg,
            }}
          >
            <div className="space-y-1">
              {cover.authorTitle && (
                <div className="text-xs opacity-80">{cover.authorTitle}</div>
              )}
              {cover.authorName && (
                <div className="text-lg font-extrabold">{cover.authorName}</div>
              )}
              {cover.contactLine && (
                <div className="text-xs opacity-85" dir="ltr">
                  {cover.contactLine}
                </div>
              )}
            </div>
            <div className="text-xs space-y-1 opacity-90 text-end">
              {cover.editionLabel && <div className="font-bold">{cover.editionLabel}</div>}
              <div className="font-mono tabular-nums">
                {[cover.yearLabel, serialCode].filter(Boolean).join(' · ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 14 Crisp Vector Page Frames ──
function BookletFrameOverlay({
  frameId,
  primary,
  accent,
  marginMm,
}: {
  frameId: BookletPageFrameId;
  primary: string;
  accent: string;
  marginMm: number;
}) {
  if (frameId === 'none') return null;
  const insetPx = Math.max(12, Math.round(marginMm * 2.2) - 10);

  if (frameId === 'thin_hairline') {
    return (
      <div
        className="absolute pointer-events-none"
        style={{ inset: insetPx, border: `1px solid ${primary}55` }}
      />
    );
  }
  if (frameId === 'classic_double') {
    return (
      <div
        className="absolute pointer-events-none"
        style={{ inset: insetPx, border: `3px double ${primary}` }}
      />
    );
  }
  if (frameId === 'academic_triple') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 3, border: `1.5px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 2, border: `1px solid ${accent}` }} />
      </>
    );
  }
  if (frameId === 'royal_ornate' || frameId === 'islamic_arch') {
    return (
      <>
        <div
          className="absolute pointer-events-none"
          style={{
            inset: insetPx,
            border: `2px solid ${primary}`,
            borderRadius: frameId === 'islamic_arch' ? '18px 18px 2px 2px' : 0,
          }}
        />
        <div
          className="absolute pointer-events-none"
          style={{
            inset: insetPx + 4,
            border: `1px solid ${accent}`,
            borderRadius: frameId === 'islamic_arch' ? '14px 14px 1px 1px' : 0,
          }}
        />
        {['top-3 start-3', 'top-3 end-3', 'bottom-3 start-3', 'bottom-3 end-3'].map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} w-2.5 h-2.5 rotate-45 pointer-events-none`}
            style={{ backgroundColor: accent }}
          />
        ))}
      </>
    );
  }
  if (frameId === 'modern_corners' || frameId === 'technical_grid') {
    const cornerStyle = (vert: 'top' | 'bottom', horiz: 'left' | 'right'): React.CSSProperties => ({
      position: 'absolute',
      [vert]: insetPx,
      [horiz]: insetPx,
      width: 24,
      height: 24,
      borderColor: frameId === 'technical_grid' ? accent : primary,
      borderTopWidth: vert === 'top' ? 2.5 : 0,
      borderBottomWidth: vert === 'bottom' ? 2.5 : 0,
      borderLeftWidth: horiz === 'left' ? 2.5 : 0,
      borderRightWidth: horiz === 'right' ? 2.5 : 0,
      pointerEvents: 'none',
    });
    return (
      <>
        {frameId === 'technical_grid' && (
          <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: `1px dashed ${primary}35` }} />
        )}
        <div style={cornerStyle('top', 'left')} />
        <div style={cornerStyle('top', 'right')} />
        <div style={cornerStyle('bottom', 'left')} />
        <div style={cornerStyle('bottom', 'right')} />
      </>
    );
  }
  if (frameId === 'blueprint_ticks') {
    return (
      <div
        className="absolute pointer-events-none"
        style={{ inset: insetPx, border: `1.5px solid ${primary}85` }}
      >
        <div className="absolute -top-1.5 start-1/2 -translate-x-1/2 w-10 h-1" style={{ backgroundColor: accent }} />
        <div className="absolute -bottom-1.5 start-1/2 -translate-x-1/2 w-10 h-1" style={{ backgroundColor: accent }} />
      </div>
    );
  }
  if (frameId === 'editorial_top_bottom') {
    return (
      <div
        className="absolute pointer-events-none"
        style={{
          inset: insetPx,
          borderTop: `2.5px solid ${primary}`,
          borderBottom: `1.5px solid ${accent}`,
        }}
      />
    );
  }
  if (frameId === 'side_spine_bar') {
    return (
      <div
        className="absolute inset-y-0 start-0 w-2 pointer-events-none"
        style={{ background: `linear-gradient(180deg, ${primary}, ${accent})` }}
      />
    );
  }
  if (frameId === 'dotted_frame') {
    return (
      <div
        className="absolute pointer-events-none rounded-lg"
        style={{ inset: insetPx, border: `2px dashed ${accent}` }}
      />
    );
  }
  if (frameId === 'rounded_soft') {
    return (
      <div
        className="absolute pointer-events-none rounded-2xl"
        style={{ inset: insetPx, border: `2px solid ${primary}66` }}
      />
    );
  }
  if (frameId === 'islamic_geometric') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `2px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 5, border: `1px solid ${accent}` }} />
        {[
          'top-2 left-2',
          'top-2 right-2',
          'bottom-2 left-2',
          'bottom-2 right-2',
        ].map((pos) => (
          <svg key={pos} className={`absolute ${pos} w-9 h-9 pointer-events-none`} viewBox="0 0 36 36">
            <rect x="8" y="8" width="20" height="20" fill="#ffffff" stroke={primary} strokeWidth="1.4" />
            <rect x="8" y="8" width="20" height="20" fill="none" stroke={accent} strokeWidth="1.4" transform="rotate(45 18 18)" />
            <circle cx="18" cy="18" r="3.5" fill={accent} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'corner_medallions') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 3, border: `0.75px solid ${accent}99` }} />
        {['top-2 left-2', 'top-2 right-2', 'bottom-2 left-2', 'bottom-2 right-2'].map((pos) => (
          <svg key={pos} className={`absolute ${pos} w-8 h-8 pointer-events-none`} viewBox="0 0 32 32">
            <circle cx="16" cy="16" r="11" fill="#ffffff" stroke={primary} strokeWidth="1.6" />
            <circle cx="16" cy="16" r="7.5" fill="none" stroke={accent} strokeWidth="1" />
            <polygon points="16,11 21,16 16,21 11,16" fill={primary} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'spiral_margin') {
    return (
      <div className="absolute inset-y-0 start-0 w-7 pointer-events-none flex flex-col justify-evenly items-center py-8 bg-slate-50/70 border-e border-dashed border-slate-300">
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="relative w-5 h-3.5 flex items-center justify-center">
            <div className="w-3.5 h-3.5 rounded-full border-2 bg-white" style={{ borderColor: primary }} />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-0.5 rounded-full" style={{ backgroundColor: accent }} />
          </div>
        ))}
      </div>
    );
  }
  if (frameId === 'vintage_bookplate') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `2.5px solid ${primary}`, outline: `1px solid ${primary}66`, outlineOffset: 3 }} />
        <div className="absolute pointer-events-none start-1/2 -translate-x-1/2 flex items-center gap-1 bg-white px-2" style={{ top: insetPx - 7 }}>
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
          <span className="w-2.5 h-2.5 rotate-45 border" style={{ borderColor: primary, backgroundColor: '#ffffff' }} />
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
        </div>
        <div className="absolute pointer-events-none start-1/2 -translate-x-1/2 flex items-center gap-1 bg-white px-2" style={{ bottom: insetPx - 7 }}>
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
          <span className="w-2.5 h-2.5 rotate-45 border" style={{ borderColor: primary, backgroundColor: '#ffffff' }} />
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
        </div>
      </>
    );
  }
  if (frameId === 'blueprint_coordinates') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: `0.75px dashed ${accent}80` }} />
        <div className="absolute top-1.5 inset-x-12 flex justify-between text-[8px] font-mono pointer-events-none opacity-55" style={{ color: primary }}>
          {['01', '02', '03', '04', '05', '06'].map((lbl) => (
            <span key={lbl}>|{lbl}|</span>
          ))}
        </div>
        <div className="absolute inset-y-14 start-1.5 flex flex-col justify-between text-[8px] font-mono pointer-events-none opacity-55" style={{ color: primary }}>
          {['A', 'B', 'C', 'D', 'E', 'F'].map((lbl) => (
            <span key={lbl}>{lbl}</span>
          ))}
        </div>
      </>
    );
  }
  if (frameId === 'botanical_corners') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 2, border: `1px solid ${primary}55`, borderRadius: 12 }} />
        {[
          { cls: 'top-2 left-2', rot: 0 },
          { cls: 'top-2 right-2', rot: 90 },
          { cls: 'bottom-2 right-2', rot: 180 },
          { cls: 'bottom-2 left-2', rot: 270 },
        ].map((c) => (
          <svg
            key={c.cls}
            className={`absolute ${c.cls} w-11 h-11 pointer-events-none`}
            style={{ transform: `rotate(${c.rot}deg)` }}
            viewBox="0 0 44 44"
          >
            <path d="M6 34 Q6 6 34 6" fill="none" stroke={primary} strokeWidth="1.6" />
            <path d="M12 20 Q20 12 28 14 Q20 22 12 20 Z" fill={accent} fillOpacity="0.65" />
            <circle cx="8" cy="8" r="2.2" fill={primary} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'ribbon_spine') {
    return (
      <>
        <div className="absolute inset-y-0 start-0 w-3 pointer-events-none" style={{ background: `linear-gradient(180deg, ${primary}, ${accent})` }} />
        <svg className="absolute top-0 end-12 w-7 h-12 pointer-events-none" viewBox="0 0 28 48">
          <polygon points="0,0 28,0 28,46 14,36 0,46" fill={accent} fillOpacity="0.88" />
        </svg>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, borderBottom: `1.5px solid ${primary}50` }} />
      </>
    );
  }
  if (frameId === 'diploma_engraved') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 3, border: `3px double ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 3, border: `2px dotted ${accent}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 7, border: `0.75px solid ${primary}75` }} />
        {['top-1.5 left-1.5', 'top-1.5 right-1.5', 'bottom-1.5 left-1.5', 'bottom-1.5 right-1.5'].map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} w-4 h-4 rounded-sm border-2 pointer-events-none bg-white flex items-center justify-center`}
            style={{ borderColor: primary }}
          >
            <div className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
          </div>
        ))}
      </>
    );
  }
  // minimal_offset
  return (
    <>
      <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1px solid ${primary}65` }} />
      <div className="absolute pointer-events-none" style={{ inset: insetPx - 4, left: insetPx + 4, top: insetPx + 4, border: `1px solid ${accent}45` }} />
    </>
  );
}

// ── 12 Artistic Decorative Page Number Badges (Pure Crisp SVG/CSS) ──
function BookletPageNumberBadge({
  badgeId = 'classic_plain',
  displayNumber,
  totalContentPages,
  pageLabel,
  primary,
  accent,
  numeralMode,
}: {
  badgeId?: BookletPageNumberBadgeId;
  displayNumber: number;
  totalContentPages: number;
  pageLabel: string;
  primary: string;
  accent: string;
  numeralMode: BookletDesignConfig['numeralMode'];
}) {
  const numOnly = formatBookletNumber(displayNumber, numeralMode);
  const totOnly = formatBookletNumber(totalContentPages, numeralMode);

  if (badgeId === 'ribbon_banner') {
    return (
      <div className="relative inline-flex items-center justify-center px-4 py-1 text-white font-extrabold text-[11px] tabular-nums shrink-0" style={{ backgroundColor: primary, clipPath: 'polygon(0 0, 100% 0, 92% 50%, 100% 100%, 0 100%, 8% 50%)' }}>
        <span className="px-1">{pageLabel}</span>
      </div>
    );
  }
  if (badgeId === 'shield_crest') {
    return (
      <div className="relative inline-flex items-center justify-center w-9 h-9 shrink-0">
        <svg viewBox="0 0 36 38" className="absolute inset-0 w-full h-full">
          <path d="M18 2 L32 7 V19 C32 28 25 33 18 36 C11 33 4 28 4 19 V7 Z" fill={primary} stroke={accent} strokeWidth="2" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-xs tabular-nums -mt-0.5">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'folded_corner') {
    return (
      <div className="relative inline-flex items-center gap-1 px-3 py-1 border font-extrabold text-xs tabular-nums bg-white shrink-0" style={{ borderColor: primary, color: primary }}>
        <span className="absolute top-0 end-0 w-0 h-0 border-t-[8px] border-s-[8px] border-s-transparent" style={{ borderTopColor: accent }} />
        <span>{pageLabel}</span>
      </div>
    );
  }
  if (badgeId === 'double_circle') {
    return (
      <div className="inline-flex items-center justify-center w-8 h-8 rounded-full font-extrabold text-xs tabular-nums shrink-0" style={{ border: `2px solid ${primary}`, outline: `1.5px solid ${accent}`, outlineOffset: 1.5, color: primary, backgroundColor: '#ffffff' }}>
        {numOnly}
      </div>
    );
  }
  if (badgeId === 'hex_tech') {
    return (
      <div className="relative inline-flex items-center justify-center w-9 h-8 shrink-0">
        <svg viewBox="0 0 40 36" className="absolute inset-0 w-full h-full">
          <polygon points="10,2 30,2 38,18 30,34 10,34 2,18" fill={primary} stroke={accent} strokeWidth="2" />
        </svg>
        <span className="relative z-10 text-white font-mono font-extrabold text-xs tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'ticket_notch') {
    return (
      <div className="relative inline-flex items-center justify-center px-3.5 py-0.5 border border-dashed font-extrabold text-[11px] tabular-nums bg-slate-50 shrink-0" style={{ borderColor: primary, color: primary }}>
        <span className="absolute -start-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border" style={{ borderColor: primary }} />
        <span className="absolute -end-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border" style={{ borderColor: primary }} />
        <span>{pageLabel}</span>
      </div>
    );
  }
  if (badgeId === 'arch_medallion') {
    return (
      <div className="inline-flex items-center justify-center w-8 h-9 rounded-t-full border-2 font-extrabold text-xs tabular-nums shrink-0 bg-white" style={{ borderColor: accent, borderBottomColor: primary, borderBottomWidth: 3, color: primary }}>
        {numOnly}
      </div>
    );
  }
  if (badgeId === 'stacked_fraction') {
    return (
      <div className="inline-flex flex-col items-center leading-none font-extrabold tabular-nums px-2 shrink-0" style={{ color: primary }}>
        <span className="text-xs pb-0.5">{numOnly}</span>
        <span className="w-5 h-[1.5px]" style={{ backgroundColor: accent }} />
        <span className="text-[9px] pt-0.5 opacity-70">{totOnly}</span>
      </div>
    );
  }
  if (badgeId === 'ornate_star') {
    return (
      <div className="relative inline-flex items-center justify-center w-9 h-9 shrink-0">
        <svg viewBox="0 0 36 36" className="absolute inset-0 w-full h-full">
          <rect x="7" y="7" width="22" height="22" fill={primary} stroke={accent} strokeWidth="1.5" />
          <rect x="7" y="7" width="22" height="22" fill={primary} stroke={accent} strokeWidth="1.5" transform="rotate(45 18 18)" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-xs tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'blueprint_tag') {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 border font-mono font-bold text-[10px] tabular-nums shrink-0 bg-white" style={{ borderColor: primary, borderInlineStartWidth: 4, borderInlineStartColor: accent, color: primary }}>
        <span>P.{numOnly}</span>
        <span className="opacity-50">/ {totOnly}</span>
      </div>
    );
  }
  if (badgeId === 'side_tab') {
    return (
      <div className="inline-flex items-center justify-center px-3 py-1 rounded-t-md text-white font-extrabold text-xs tabular-nums shrink-0" style={{ background: `linear-gradient(135deg, ${primary}, ${accent})` }}>
        {numOnly}
      </div>
    );
  }
  return (
    <span className="font-bold tabular-nums shrink-0" style={{ color: primary }}>
      {pageLabel}
    </span>
  );
}

// ── 12 Explanation & Callout Box Skins ──
function getBoxSkinClasses(styleId: BookletBoxStyleId, primary: string, accent: string, tintBg: string): React.CSSProperties {
  switch (styleId) {
    case 'classic_double':
      return { border: `3px double ${primary}`, backgroundColor: '#ffffff', borderRadius: 4 };
    case 'modern_tinted':
      return { border: `1px solid ${accent}33`, backgroundColor: tintBg, borderRadius: 10 };
    case 'blueprint_grid':
      return {
        border: `1.5px solid ${primary}`,
        backgroundColor: '#f8fafc',
        backgroundImage: `linear-gradient(${primary}0d 1px, transparent 1px), linear-gradient(90deg, ${primary}0d 1px, transparent 1px)`,
        backgroundSize: '14px 14px',
        borderRadius: 6,
      };
    case 'bracket_frame':
      return { borderTop: `2px solid ${primary}`, borderBottom: `2px solid ${primary}`, backgroundColor: '#ffffff', borderRadius: 0 };
    case 'ribbon_header':
      return { border: `1px solid ${primary}45`, backgroundColor: '#ffffff', borderRadius: 8, overflow: 'hidden' };
    case 'floating_tab':
      return { border: `1.5px solid ${accent}85`, backgroundColor: '#ffffff', borderRadius: 10 };
    case 'minimal_underline':
      return { borderBottom: `2px solid ${accent}`, backgroundColor: 'transparent', paddingInline: 4 };
    case 'academic_rule':
      return { borderTop: `2.5px solid ${primary}`, borderBottom: `1px solid ${primary}55`, backgroundColor: tintBg, borderRadius: 0 };
    case 'shadow_paper':
      return { border: `1px solid #e2e8f0`, backgroundColor: '#ffffff', borderRadius: 10, boxShadow: '0 4px 14px rgba(15,23,42,0.06)' };
    case 'ornate_corner':
      return { border: `1.5px solid ${primary}`, outline: `1px solid ${accent}88`, outlineOffset: 3, backgroundColor: '#fffdf9', borderRadius: 2 };
    case 'solid_banner':
      return { border: `1.5px solid ${primary}`, backgroundColor: '#ffffff', borderRadius: 8, overflow: 'hidden' };
    default: // editorial_hairline
      return { border: `1px solid ${primary}35`, backgroundColor: '#ffffff', borderRadius: 8 };
  }
}

function renderDiagram(block: BookletBlock) {
  const diag = block.diagram;
  if (!diag?.scene) return null;
  const pct = Math.max(30, Math.min(100, diag.scalePct || 75));
  return (
    <div className="my-2 flex justify-center">
      <div style={{ width: `${pct}%` }} className="max-w-full border border-slate-200 rounded-lg bg-white p-2">
        {diag.kind === 'geometry' && <GeometrySvgRenderer scene={diag.scene as GeometryScene} />}
        {diag.kind === 'physics' && <PhysicsSvgRenderer scene={diag.scene as PhysicsScene} />}
        {diag.kind === 'chemistry' && <ChemistrySvgRenderer scene={diag.scene as ChemistryScene} />}
        {diag.kind === 'algebra' && <AlgebraSvgRenderer scene={diag.scene as AlgebraScene} />}
      </div>
    </div>
  );
}

function renderWritingLines(count = 0, drawingBoxHeightMm = 0) {
  return (
    <>
      {count > 0 && (
        <div className="mt-2.5 space-y-4">
          {Array.from({ length: Math.min(count, 20) }).map((_, idx) => (
            <div key={idx} className="border-b border-dashed border-slate-300 h-2.5" />
          ))}
        </div>
      )}
      {drawingBoxHeightMm > 0 && (
        <div
          className="mt-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/60"
          style={{
            height: `${Math.min(140, drawingBoxHeightMm)}mm`,
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        />
      )}
    </>
  );
}

export function BookletBlockView({
  block,
  config,
  questionCounter,
}: {
  block: BookletBlock;
  config: BookletDesignConfig;
  questionCounter?: number;
}) {
  const isAr = config.language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const meta = BOOKLET_BLOCK_META[block.type];
  const color = block.accentColor || (block.type === 'warning' ? '#b91c1c' : block.type === 'tip_note' ? '#0f766e' : block.type === 'summary' ? '#b45309' : config.primaryColor);
  const accent = block.accentColor || config.accentColor;
  const skin = block.boxStyleOverride || config.boxStyleId;
  const qSkin = block.questionBoxOverride || config.questionBoxStyleId;
  const badge = block.badgeText || (isAr ? meta.defaultBadgeAr : meta.defaultBadgeEn);

  if (block.type === 'page_break') return null;

  if (block.type === 'heading') {
    return (
      <div className="pt-2 pb-1 mb-2 border-b-2" style={{ borderColor: accent }} dir={dir}>
        <h3 className="font-extrabold leading-snug" style={{ color, fontSize: `${Math.round(config.fontSizePt * 1.25)}pt` }}>
          {block.title}
        </h3>
      </div>
    );
  }

  if (block.type === 'text') {
    const layout = block.imageTextLayout || 'top';
    const hasVisual = isSafeImgUrl(block.imageUrl) || Boolean(block.diagram);
    if (hasVisual) {
      const imgPct = Math.max(22, Math.min(60, block.imageScalePct || 38));
      const visualEl = (
        <figure
          className={
            layout === 'wrap_right'
              ? 'float-right ml-4 mb-2 rounded-lg overflow-hidden border border-slate-200 bg-white p-1.5 shadow-xs'
              : layout === 'wrap_left'
              ? 'float-left mr-4 mb-2 rounded-lg overflow-hidden border border-slate-200 bg-white p-1.5 shadow-xs'
              : 'rounded-lg overflow-hidden border border-slate-200 bg-white p-1.5'
          }
          style={
            layout === 'wrap_right' || layout === 'wrap_left'
              ? { width: `${imgPct}%` }
              : layout === 'top' || layout === 'bottom'
              ? { width: `${Math.min(100, block.imageScalePct || 75)}%`, marginInline: 'auto' }
              : undefined
          }
        >
          {block.diagram ? (
            renderDiagram(block)
          ) : (
            <img
              src={block.imageUrl}
              alt={block.imageCaption || block.title || 'Figure'}
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain rounded max-h-80"
            />
          )}
          {block.imageCaption && (
            <figcaption className="text-[10px] text-slate-500 text-center mt-1 px-1">
              {block.imageCaption}
            </figcaption>
          )}
        </figure>
      );
      return (
        <div
          className={`mb-3.5 overflow-hidden ${layout === 'magazine_card' ? 'p-3.5 rounded-xl border border-slate-200 bg-slate-50/60' : ''}`}
          dir={dir}
          style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}
        >
          {block.title && (
            <div className="font-extrabold mb-1.5" style={{ color, fontSize: `${Math.round(config.fontSizePt * 1.08)}pt` }}>
              {block.title}
            </div>
          )}
          {layout === 'split_50_50' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>{visualEl}</div>
              <div className={block.dropCap ? 'first-letter:text-3xl first-letter:font-extrabold first-letter:float-start first-letter:me-1.5 first-letter:leading-none' : ''}>
                <SafeRichContent html={block.bodyHtml} dir={dir} />
              </div>
            </div>
          ) : layout === 'bottom' ? (
            <div className="space-y-2.5">
              <SafeRichContent html={block.bodyHtml} dir={dir} />
              {visualEl}
            </div>
          ) : (
            <div className="clearfix">
              {visualEl}
              <div className={block.dropCap ? 'first-letter:text-3xl first-letter:font-extrabold first-letter:leading-none' : ''}>
                <SafeRichContent html={block.bodyHtml} dir={dir} />
              </div>
            </div>
          )}
        </div>
      );
    }
    return (
      <div className="mb-3" dir={dir} style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
        {block.title && (
          <div className="font-bold mb-1" style={{ color }}>
            {block.title}
          </div>
        )}
        <div className={block.dropCap ? 'first-letter:text-3xl first-letter:font-extrabold first-letter:leading-none' : ''}>
          <SafeRichContent html={block.bodyHtml} dir={dir} />
        </div>
      </div>
    );
  }

  if (block.type === 'full_page_image') {
    const fit = block.fullPageFit === 'cover' ? 'object-cover' : 'object-contain';
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-3 relative" dir={dir}>
        {block.title && !block.hideHeaderFooterOnPage && (
          <div className="w-full text-center font-extrabold text-lg pb-2 border-b" style={{ color, borderColor: accent }}>
            {block.title}
          </div>
        )}
        {isSafeImgUrl(block.imageUrl) ? (
          <img
            src={block.imageUrl}
            alt={block.imageCaption || block.title || 'Full-page sheet'}
            referrerPolicy="no-referrer"
            className={`w-full flex-1 min-h-0 ${fit} rounded-md`}
          />
        ) : block.diagram ? (
          <div className="w-full flex-1 flex items-center justify-center p-4">{renderDiagram(block)}</div>
        ) : (
          <div className="w-full flex-1 flex items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 text-sm p-10 text-center">
            {isAr ? 'ارفع صورة كاملة الصفحة (مخطط / غلاف داخلي / خريطة ذهنية)' : 'Upload a full-page image sheet or diagram'}
          </div>
        )}
        {block.imageCaption && (
          <div className="text-xs text-slate-600 text-center px-4 py-1.5 rounded-md bg-white/90 border border-slate-200">
            {block.imageCaption}
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'magazine_article') {
    const layout = block.imageTextLayout || (isAr ? 'wrap_left' : 'wrap_right');
    const imgPct = Math.max(24, Math.min(55, block.imageScalePct || 40));
    const hasVisual = isSafeImgUrl(block.imageUrl) || Boolean(block.diagram);
    const visualEl = hasVisual ? (
      <figure
        className={
          layout === 'wrap_right'
            ? 'float-right ml-4 mb-2 rounded-lg overflow-hidden border border-slate-200 bg-white p-1.5 shadow-sm'
            : layout === 'wrap_left'
            ? 'float-left mr-4 mb-2 rounded-lg overflow-hidden border border-slate-200 bg-white p-1.5 shadow-sm'
            : 'rounded-lg overflow-hidden border border-slate-200 bg-white p-1.5 shadow-sm'
        }
        style={
          layout === 'wrap_right' || layout === 'wrap_left'
            ? { width: `${imgPct}%` }
            : layout === 'top' || layout === 'bottom'
            ? { width: `${Math.min(100, block.imageScalePct || 85)}%`, marginInline: 'auto' }
            : undefined
        }
      >
        {block.diagram ? (
          renderDiagram(block)
        ) : (
          <img
            src={block.imageUrl}
            alt={block.imageCaption || block.title || 'Editorial illustration'}
            referrerPolicy="no-referrer"
            className="w-full h-auto object-cover rounded max-h-96"
          />
        )}
        {block.imageCaption && (
          <figcaption className="text-[10px] text-slate-500 text-center mt-1.5 px-1 italic">
            {block.imageCaption}
          </figcaption>
        )}
      </figure>
    ) : null;

    return (
      <article
        className={`mb-4 rounded-xl border p-4 break-inside-avoid ${
          layout === 'magazine_card' ? 'bg-slate-50/80 shadow-xs' : 'bg-white'
        }`}
        dir={dir}
        style={{
          borderColor: `${color}35`,
          borderTopWidth: 3.5,
          borderTopColor: accent,
          fontSize: `${config.fontSizePt}pt`,
          lineHeight: config.lineHeight,
        }}
      >
        {(badge || block.title) && (
          <header className="mb-2.5 pb-1.5 border-b border-slate-200">
            {badge && (
              <div className="text-[10px] font-extrabold tracking-wide uppercase mb-0.5" style={{ color: accent }}>
                {badge}
              </div>
            )}
            {block.title && (
              <h3 className="font-extrabold leading-snug" style={{ color, fontSize: `${Math.round(config.fontSizePt * 1.18)}pt` }}>
                {block.title}
              </h3>
            )}
          </header>
        )}
        {layout === 'split_50_50' && visualEl ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>{visualEl}</div>
            <div>
              <SafeRichContent html={block.bodyHtml} dir={dir} />
            </div>
          </div>
        ) : layout === 'bottom' ? (
          <div className="space-y-3">
            <SafeRichContent html={block.bodyHtml} dir={dir} />
            {visualEl}
          </div>
        ) : (
          <div className="clearfix">
            {visualEl}
            <div className={block.dropCap ? 'first-letter:text-3xl first-letter:font-extrabold first-letter:leading-none' : ''}>
              <SafeRichContent html={block.bodyHtml} dir={dir} />
            </div>
          </div>
        )}
      </article>
    );
  }

  if (block.type === 'solved_qa_pair') {
    return (
      <div
        className="mb-3.5 rounded-xl border overflow-hidden break-inside-avoid bg-white shadow-xs"
        dir={dir}
        style={{ borderColor: `${color}40`, fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}
      >
        <div className="flex items-start gap-2.5 p-3 border-b border-slate-200" style={{ backgroundColor: `${color}0C` }}>
          <span
            className="inline-flex items-center justify-center w-7 h-7 rounded-md font-extrabold text-xs text-white shrink-0 mt-0.5"
            style={{ backgroundColor: color }}
          >
            {isAr ? 'س' : 'Q'}
          </span>
          <div className="flex-1 min-w-0">
            {block.title && (
              <div className="text-xs font-extrabold mb-0.5 flex items-center justify-between gap-2" style={{ color }}>
                <span>{block.title}</span>
                {typeof block.questionMarks === 'number' && block.questionMarks > 0 && (
                  <span className="font-mono tabular-nums opacity-80">
                    [{formatBookletNumber(block.questionMarks, config.numeralMode)} {isAr ? 'د' : 'pt'}]
                  </span>
                )}
              </div>
            )}
            <SafeRichContent html={block.qaQuestionHtml || block.bodyHtml} dir={dir} />
          </div>
        </div>
        <div className="flex items-start gap-2.5 p-3 bg-emerald-50/45">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-md font-extrabold text-xs text-white shrink-0 mt-0.5 bg-emerald-700">
            {isAr ? 'ج' : 'A'}
          </span>
          <div className="flex-1 min-w-0 text-slate-900">
            <SafeRichContent html={block.qaAnswerHtml || block.solutionHtml || ''} dir={dir} />
          </div>
        </div>
      </div>
    );
  }

  if (block.type === 'unit_cover_card') {
    return (
      <div
        className="mb-4 rounded-xl overflow-hidden break-inside-avoid border shadow-xs"
        dir={dir}
        style={{ borderColor: `${color}55` }}
      >
        <div
          className="px-5 py-4 text-white relative overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${color}, ${accent})` }}
        >
          {badge && (
            <div className="text-[11px] font-extrabold tracking-wide opacity-90 mb-1">
              {badge}
            </div>
          )}
          <h3 className="text-xl font-extrabold leading-tight">{block.title}</h3>
        </div>
        <div className="p-4 bg-white space-y-2.5" style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
          {block.bodyHtml && <SafeRichContent html={block.bodyHtml} dir={dir} />}
          {block.checklistItems && block.checklistItems.length > 0 && (
            <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {block.checklistItems.map((goal, gi) => (
                <div key={gi} className="flex items-center gap-2 font-semibold text-slate-700">
                  <span className="w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: accent }} />
                  <span>{goal}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (block.type === 'question_item') {
    const qNumTxt = `${isAr ? 'س' : 'Q'}${questionCounter ? formatBookletNumber(questionCounter, config.numeralMode) : ''}`;
    const numOnlyTxt = questionCounter ? formatBookletNumber(questionCounter, config.numeralMode) : '•';

    const renderQuestionNumberBadge = () => {
      if (qSkin === 'q_hex_badge') {
        return (
          <span className="relative inline-flex items-center justify-center w-9 h-8 shrink-0">
            <svg viewBox="0 0 40 36" className="absolute inset-0 w-full h-full">
              <polygon points="10,2 30,2 38,18 30,34 10,34 2,18" fill={color} stroke={accent} strokeWidth="2" />
            </svg>
            <span className="relative z-10 text-white font-extrabold text-xs tabular-nums">{numOnlyTxt}</span>
          </span>
        );
      }
      if (qSkin === 'q_dual_ring_medallion') {
        return (
          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full font-extrabold text-xs tabular-nums shrink-0 bg-white"
            style={{ border: `2px solid ${color}`, outline: `1.5px solid ${accent}`, outlineOffset: 2, color }}
          >
            {numOnlyTxt}
          </span>
        );
      }
      return (
        <span>
          {qNumTxt}
          {block.title ? ` · ${block.title}` : ''}
        </span>
      );
    };

    const qStyle: React.CSSProperties =
      qSkin === 'q_minimal_clean'
        ? { borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }
        : qSkin === 'q_dotted_worksheet'
        ? { border: '1.5px dashed #94a3b8', borderRadius: 8, padding: 12, backgroundColor: '#ffffff' }
        : qSkin === 'q_exam_badge'
        ? { border: `1.5px solid ${config.primaryColor}`, borderRadius: 6, overflow: 'hidden', backgroundColor: '#ffffff' }
        : qSkin === 'q_flash_drill'
        ? { border: `1.5px solid ${accent}66`, borderRadius: 10, padding: 12, backgroundColor: config.tintBg }
        : qSkin === 'q_stapled_card'
        ? { border: `1.5px solid #cbd5e1`, borderRadius: 6, padding: '16px 14px 12px', backgroundColor: '#ffffff', boxShadow: '0 2px 6px rgba(15,23,42,0.06)' }
        : qSkin === 'q_floating_ribbon_num'
        ? { border: `1.5px solid ${color}45`, borderRadius: 10, padding: '18px 14px 12px', backgroundColor: '#ffffff', marginTop: 10 }
        : qSkin === 'q_hex_badge'
        ? { border: `1.5px solid ${color}35`, borderRadius: 10, padding: 12, backgroundColor: '#ffffff', borderTop: `3px solid ${accent}` }
        : qSkin === 'q_ticket_stub'
        ? { border: `1.5px solid ${color}75`, borderRadius: 8, backgroundColor: '#ffffff', overflow: 'hidden' }
        : qSkin === 'q_vertical_spine_num'
        ? { border: `1px solid ${color}40`, borderRadius: 8, backgroundColor: '#ffffff', overflow: 'hidden' }
        : qSkin === 'q_folded_corner_tag'
        ? { border: `1.5px solid ${color}55`, borderRadius: 4, padding: '14px 14px 12px', backgroundColor: '#fffdf9' }
        : qSkin === 'q_spiral_margin'
        ? { border: `1.5px solid ${color}45`, borderRadius: 8, backgroundColor: '#ffffff', paddingTop: 12, paddingBottom: 12, paddingInlineStart: 28, paddingInlineEnd: 12 }
        : qSkin === 'q_stamp_framed'
        ? { border: `2px dashed ${color}`, outline: `1px solid ${accent}`, outlineOffset: 3, borderRadius: 4, padding: 12, backgroundColor: '#ffffff' }
        : qSkin === 'q_dual_ring_medallion'
        ? { border: `1px solid ${color}35`, borderRadius: 12, padding: 12, backgroundColor: config.tintBg }
        : qSkin === 'q_textbook_callout'
        ? { border: `1px solid #e2e8f0`, borderInlineStart: `5px solid ${color}`, borderRadius: 6, padding: 12, backgroundColor: '#ffffff', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }
        : { border: `1px solid ${config.primaryColor}35`, borderRadius: 8, padding: 12, backgroundColor: '#ffffff' };

    const innerBody = (
      <>
        <SafeRichContent html={block.bodyHtml} dir={dir} />
        {block.diagram && renderDiagram(block)}
        {block.questionOptions && block.questionOptions.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
            {block.questionOptions.map((opt, idx) => (
              <div key={opt.id || idx} className="flex items-baseline gap-1.5 leading-snug">
                <span className="font-bold shrink-0 leading-snug" style={{ color }}>
                  ({isAr ? ['أ', 'ب', 'ج', 'د', 'هـ'][idx] || idx + 1 : ['A', 'B', 'C', 'D', 'E'][idx] || idx + 1})
                </span>
                <SafeRichContent html={opt.textHtml} dir={dir} className="uniform-option-text leading-snug min-w-0" />
              </div>
            ))}
          </div>
        )}
        {renderWritingLines(
          qSkin === 'q_dotted_worksheet' ? Math.max(3, block.writingLines || 3) : block.writingLines || 0,
          block.drawingBoxHeightMm || 0
        )}
        {qSkin === 'q_split_answer' && !block.writingLines && (
          <div className="mt-2 pt-2 border-t border-dashed border-slate-300 text-xs text-slate-400">
            {isAr ? 'مساحة الحل والإجابة:' : 'Solution space:'}
            {renderWritingLines(3, 0)}
          </div>
        )}
      </>
    );

    // Special Ticket Stub Split Layout
    if (qSkin === 'q_ticket_stub') {
      return (
        <div className="mb-3.5 relative flex items-stretch break-inside-avoid" style={qStyle} dir={dir}>
          <div
            className="w-16 shrink-0 flex flex-col items-center justify-center gap-1 p-2 text-white border-e-2 border-dashed border-white/80"
            style={{ backgroundColor: color }}
          >
            <span className="text-[10px] font-bold opacity-85">{isAr ? 'سؤال' : 'ITEM'}</span>
            <span className="text-xl font-extrabold tabular-nums leading-none">{numOnlyTxt}</span>
            {typeof block.questionMarks === 'number' && block.questionMarks > 0 && (
              <span className="text-[9px] font-mono opacity-90">{formatBookletNumber(block.questionMarks, config.numeralMode)} {isAr ? 'د' : 'pt'}</span>
            )}
          </div>
          <div className="flex-1 p-3 relative" style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
            {block.title && <div className="font-bold text-xs mb-1" style={{ color }}>{block.title}</div>}
            {innerBody}
          </div>
        </div>
      );
    }

    // Special Vertical Spine Index Layout
    if (qSkin === 'q_vertical_spine_num') {
      return (
        <div className="mb-3.5 relative flex items-stretch break-inside-avoid" style={qStyle} dir={dir}>
          <div
            className="w-10 shrink-0 flex flex-col items-center justify-center text-white font-extrabold text-sm tabular-nums"
            style={{ background: `linear-gradient(180deg, ${color}, ${accent})` }}
          >
            <span className="text-[9px] opacity-80">{isAr ? 'س' : 'Q'}</span>
            <span>{numOnlyTxt}</span>
          </div>
          <div className="flex-1 p-3" style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
            <div className="flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-slate-200 text-xs font-bold" style={{ color }}>
              <span>{block.title || (isAr ? 'سؤال تدريبي' : 'Practice Question')}</span>
              {typeof block.questionMarks === 'number' && block.questionMarks > 0 && (
                <span className="font-mono tabular-nums opacity-85">[{formatBookletNumber(block.questionMarks, config.numeralMode)} {isAr ? 'درجة' : 'pts'}]</span>
              )}
            </div>
            {innerBody}
          </div>
        </div>
      );
    }

    return (
      <div className="mb-3.5 relative break-inside-avoid" style={qStyle} dir={dir}>
        {/* Realistic Metallic Staple SVG for q_stapled_card */}
        {qSkin === 'q_stapled_card' && (
          <svg className="absolute -top-2.5 start-5 w-10 h-5 pointer-events-none" viewBox="0 0 40 20">
            <rect x="4" y="6" width="32" height="5" rx="2.5" fill="#64748b" />
            <rect x="6" y="7" width="28" height="2" rx="1" fill="#cbd5e1" />
            <circle cx="8" cy="13" r="1.8" fill="#334155" />
            <circle cx="32" cy="13" r="1.8" fill="#334155" />
          </svg>
        )}

        {/* Hanging Bookmark Ribbon for q_floating_ribbon_num */}
        {qSkin === 'q_floating_ribbon_num' && (
          <div
            className="absolute -top-3 start-4 px-3 py-1 text-white font-extrabold text-xs tabular-nums shadow-sm"
            style={{ backgroundColor: color, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)', paddingBottom: 8 }}
          >
            {qNumTxt}
          </div>
        )}

        {/* Folded Corner Triangle for q_folded_corner_tag */}
        {qSkin === 'q_folded_corner_tag' && (
          <div
            className="absolute top-0 end-0 w-0 h-0 border-t-[20px] border-s-[20px] border-s-transparent pointer-events-none"
            style={{ borderTopColor: accent }}
          />
        )}

        {/* Spiral Notebook Rings for q_spiral_margin */}
        {qSkin === 'q_spiral_margin' && (
          <div className="absolute inset-y-2 start-1.5 flex flex-col justify-evenly items-center pointer-events-none">
            {[0, 1, 2, 3].map((ri) => (
              <div key={ri} className="w-3.5 h-3.5 rounded-full border-2 bg-white" style={{ borderColor: accent }} />
            ))}
          </div>
        )}

        <div
          className={`flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-slate-200 ${
            qSkin === 'q_exam_badge' ? 'px-3 py-1.5 text-white border-b-0 mb-0' : ''
          }`}
          style={qSkin === 'q_exam_badge' ? { backgroundColor: config.primaryColor } : undefined}
        >
          <div className="flex items-center gap-2 font-bold" style={{ fontSize: `${config.fontSizePt}pt`, color: qSkin === 'q_exam_badge' ? '#ffffff' : color }}>
            {qSkin === 'q_floating_ribbon_num' ? (
              <span className="ps-12">{block.title || (isAr ? 'سؤال تطبيقي' : 'Question')}</span>
            ) : (
              renderQuestionNumberBadge()
            )}
            {(qSkin === 'q_hex_badge' || qSkin === 'q_dual_ring_medallion') && block.title && (
              <span>{block.title}</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold tabular-nums opacity-90">
            {block.questionTypeLabel && <span>{block.questionTypeLabel}</span>}
            {typeof block.questionMarks === 'number' && block.questionMarks > 0 && (
              <span>
                [{formatBookletNumber(block.questionMarks, config.numeralMode)} {isAr ? 'درجة' : 'pts'}]
              </span>
            )}
          </div>
        </div>
        <div className={qSkin === 'q_exam_badge' ? 'p-3' : ''} style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
          {innerBody}
        </div>
      </div>
    );
  }

  // Standard Study / Content / Media Boxes
  const hasRibbon = skin === 'ribbon_header' || skin === 'solid_banner';
  const boxStyle = getBoxSkinClasses(skin, color, accent, config.tintBg);

  return (
    <div
      className="mb-3.5 relative break-inside-avoid"
      dir={dir}
      style={{
        ...boxStyle,
        padding: hasRibbon ? 0 : '10px 14px',
        fontSize: `${config.fontSizePt}pt`,
        lineHeight: config.lineHeight,
      }}
    >
      {/* Box Header */}
      {(badge || block.title) && (
        <div
          className={`flex items-center justify-between gap-2 ${
            hasRibbon
              ? 'px-3.5 py-1.5 font-bold text-white'
              : skin === 'floating_tab'
              ? 'mb-1.5 -mt-4 bg-white inline-flex px-2 font-bold'
              : 'mb-1.5 pb-1 border-b border-slate-200/80 font-bold'
          }`}
          style={
            skin === 'solid_banner'
              ? { backgroundColor: color }
              : skin === 'ribbon_header'
              ? { backgroundColor: color }
              : { color }
          }
        >
          <span>
            {badge && <span className={hasRibbon ? 'opacity-90' : ''}>{badge}</span>}
            {badge && block.title && <span className="mx-1.5 opacity-60">·</span>}
            {block.title && <span>{block.title}</span>}
          </span>
        </div>
      )}

      {/* Body Content */}
      <div className={hasRibbon ? 'p-3' : ''}>
        {block.formulaLatex && (
          <div className="my-1.5 py-2 px-3 rounded-md bg-white/90 border border-slate-200">
            <BookletKatex latex={block.formulaLatex} />
          </div>
        )}

        {block.bodyHtml && <SafeRichContent html={block.bodyHtml} dir={dir} />}

        {block.type === 'quote_verse' && block.attribution && (
          <div className="mt-1.5 text-xs font-semibold opacity-75 text-end">— {block.attribution}</div>
        )}

        {block.type === 'worked_example' && block.solutionHtml && (
          <div className="mt-2 pt-2 border-t border-dashed border-slate-300">
            <SafeRichContent html={block.solutionHtml} dir={dir} />
          </div>
        )}

        {block.type === 'comparison_table' && block.tableHeaders && block.tableRows && (
          <table className="w-full border-collapse mt-1.5 text-xs">
            <thead>
              <tr style={{ backgroundColor: color, color: '#ffffff' }}>
                {block.tableHeaders.map((h, i) => (
                  <th key={i} className="border border-slate-300 px-2.5 py-1.5 text-start font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.tableRows.map((row, ri) => (
                <tr key={ri} className={ri % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  {row.cells.map((cell, ci) => (
                    <td key={ci} className="border border-slate-300 px-2.5 py-1.5">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {block.type === 'vocabulary_table' && block.vocabRows && (
          <table className="w-full border-collapse mt-1.5 text-xs">
            <thead>
              <tr style={{ backgroundColor: color, color: '#ffffff' }}>
                <th className="border border-slate-300 px-2 py-1.5 text-start">{isAr ? 'المصطلح' : 'Term'}</th>
                <th className="border border-slate-300 px-2 py-1.5 text-start">{isAr ? 'النطق' : 'IPA'}</th>
                <th className="border border-slate-300 px-2 py-1.5 text-start">{isAr ? 'المعنى' : 'Meaning'}</th>
                <th className="border border-slate-300 px-2 py-1.5 text-start">{isAr ? 'مثال' : 'Example'}</th>
              </tr>
            </thead>
            <tbody>
              {block.vocabRows.map((v, i) => (
                <tr key={i} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="border border-slate-300 px-2 py-1.5 font-bold" dir="ltr">{v.term}</td>
                  <td className="border border-slate-300 px-2 py-1.5 font-mono text-slate-500" dir="ltr">{v.pronunciation || '—'}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{v.meaning}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-600" dir="ltr">{v.example || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {block.type === 'mind_steps' && block.steps && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1.5">
            {block.steps.map((st, idx) => (
              <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-white">
                <div className="text-xs font-extrabold mb-0.5" style={{ color }}>
                  {st.title}
                </div>
                <div className="text-xs text-slate-600">{st.detail}</div>
              </div>
            ))}
          </div>
        )}

        {block.type === 'code_lab' && (
          <div className="mt-1.5 space-y-2">
            <pre
              dir="ltr"
              className="rounded-lg bg-slate-950 text-slate-100 p-3 text-xs font-mono leading-relaxed overflow-x-auto"
            >
              <code>{block.codeSnippet}</code>
            </pre>
            {block.codeOutput && (
              <div dir="ltr" className="rounded-md bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-mono text-emerald-800">
                Output: {block.codeOutput}
              </div>
            )}
          </div>
        )}

        {block.type === 'flashcard_grid' && block.flashcards && block.flashcards.length > 0 && (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {block.flashcards.map((fc, i) => (
              <div
                key={i}
                className="booklet-card rounded-lg border-2 border-dashed p-3 bg-white flex flex-col justify-between gap-1.5"
                style={{ borderColor: `${color}80` }}
              >
                <div className="text-xs font-extrabold pb-1 border-b border-slate-200" style={{ color }}>
                  {fc.front}
                </div>
                <div className="text-xs text-slate-700 leading-relaxed">{fc.back}</div>
              </div>
            ))}
          </div>
        )}

        {block.type === 'grammar_rule' && block.grammarPattern && (
          <div
            dir="ltr"
            className="booklet-card mt-2 px-4 py-2.5 rounded-lg border-2 text-center font-mono font-bold text-sm tracking-tight"
            style={{ borderColor: color, backgroundColor: `${color}10`, color }}
          >
            {block.grammarPattern}
          </div>
        )}

        {block.type === 'checklist_goals' && block.checklistItems && block.checklistItems.length > 0 && (
          <ul className="mt-2 space-y-1.5 text-xs text-slate-800">
            {block.checklistItems.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-snug">
                <span
                  className="w-4 h-4 rounded-xs border-2 shrink-0 mt-0.5 inline-block bg-white"
                  style={{ borderColor: color }}
                />
                <span className="flex-1">{item}</span>
              </li>
            ))}
          </ul>
        )}

        {block.type === 'chapter_divider' && (
          <div
            className="booklet-card my-2 py-3 px-4 rounded-lg text-center border-y-2"
            style={{ borderColor: color, backgroundColor: `${color}0D` }}
          >
            <div className="text-xs uppercase tracking-[0.2em] font-bold opacity-70" style={{ color }}>
              {isAr ? '◆ فاصل قسم ◆' : '◆ SECTION DIVIDER ◆'}
            </div>
          </div>
        )}

        {block.type === 'bilingual_glossary' && block.vocabRows && block.vocabRows.length > 0 && (
          <table className="w-full border-collapse mt-1.5 text-xs">
            <thead>
              <tr style={{ backgroundColor: color, color: '#ffffff' }}>
                <th className="border border-slate-300 px-2.5 py-1.5 text-left" dir="ltr">Term (EN)</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-right" dir="rtl">المعنى (عربي)</th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-start">{isAr ? 'ملاحظة / مثال' : 'Note / Example'}</th>
              </tr>
            </thead>
            <tbody>
              {block.vocabRows.map((v, i) => (
                <tr key={i} className={i % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-slate-900" dir="ltr">{v.term}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800" dir="rtl">{v.meaning}</td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600" dir="ltr">{v.example || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {block.type === 'formula_sheet' && block.formulaItems && block.formulaItems.length > 0 && (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {block.formulaItems.map((fi, i) => (
              <div
                key={i}
                className="booklet-card rounded-lg border border-slate-300 bg-white p-2.5 flex flex-col justify-between gap-1"
                style={{ borderTop: `3px solid ${color}` }}
              >
                <div className="text-xs font-bold text-slate-700">{fi.label}</div>
                <div dir="ltr" className="text-sm font-mono font-bold text-center py-1 text-slate-950 bg-slate-50 rounded">
                  <SafeRichContent html={`<span data-latex="${fi.latex.replace(/"/g, '&quot;')}">${fi.latex}</span>`} dir="ltr" />
                </div>
                {fi.note && <div className="text-[11px] text-slate-500 text-center">{fi.note}</div>}
              </div>
            ))}
          </div>
        )}

        {block.type === 'diagram_scene' && renderDiagram(block)}

        {block.type === 'image_figure' && isSafeImgUrl(block.imageUrl) && (
          <figure className="my-1.5 flex flex-col items-center gap-1.5">
            <img
              src={block.imageUrl}
              alt={block.imageCaption || block.title || 'Booklet figure'}
              referrerPolicy="no-referrer"
              style={{ width: `${Math.max(25, Math.min(100, block.imageScalePct || 80))}%` }}
              className="rounded border border-slate-200 object-contain max-h-96"
            />
            {block.imageCaption && (
              <figcaption className="text-xs text-slate-500 text-center">{block.imageCaption}</figcaption>
            )}
          </figure>
        )}

        {(block.type === 'quick_exercise' || block.type === 'student_notes') &&
          renderWritingLines(block.writingLines || 0, block.drawingBoxHeightMm || 0)}
      </div>
    </div>
  );
}

// ── Single Full-Resolution Booklet Page (A4 / B5 / A5 / 16:9 Slide) ──
export function BookletPageView({
  booklet,
  page,
  isDeckUnit = false,
}: {
  booklet: BookletRecord;
  page: BookletVirtualPage;
  isDeckUnit?: boolean;
}) {
  const { config } = booklet;
  const isAr = config.language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const spec = BOOKLET_FORMAT_SPECS[isDeckUnit ? 'slides_16_9' : config.format];
  const coverTemplate =
    BOOKLET_COVER_TEMPLATES.find((c) => c.id === config.cover.templateId) || BOOKLET_COVER_TEMPLATES[0];
  const verHash = computeBookletVerificationHash(booklet);
  const qrPayload = `EXAMSTORE|BOOKLET|${config.protection.serialCode}|${verHash}|${config.protection.batchRecipientLabel || booklet.title}`;

  // Alternating binding gutter margin (even/odd spread physics)
  const gutterPx = config.alternatingMargins ? Math.round(config.gutterExtraMm * 3.1) : 0;
  const basePadPx = Math.round(config.marginMm * 3.2);
  const padLeft = page.isEvenSide ? basePadPx : basePadPx + (dir === 'ltr' ? gutterPx : 0);
  const padRight = page.isEvenSide ? basePadPx : basePadPx + (dir === 'rtl' ? gutterPx : 0);

  const pageShellStyle: React.CSSProperties = {
    width: `${spec.previewW}px`,
    height: `${spec.previewH}px`,
    fontFamily: getFontCss(config.fontFamily),
    backgroundColor: '#ffffff',
    color: '#0f172a',
  };

  // Watermark Layer
  const renderWatermark = () => {
    if (!config.protection.watermarkEnabled || !config.protection.watermarkText) return null;
    const text = config.protection.batchStampEnabled && config.protection.batchRecipientLabel
      ? `${config.protection.watermarkText} · ${config.protection.batchRecipientLabel}`
      : config.protection.watermarkText;
    if (config.protection.watermarkStyle === 'footer_stamp') return null;

    if (config.protection.watermarkStyle === 'tiled') {
      return (
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden flex flex-wrap items-center justify-around content-around gap-10 p-6"
          style={{ opacity: config.protection.watermarkOpacity }}
          aria-hidden="true"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="text-lg font-extrabold -rotate-24 whitespace-nowrap select-none"
              style={{ color: config.primaryColor }}
            >
              {text}
            </span>
          ))}
        </div>
      );
    }

    return (
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="text-4xl font-extrabold -rotate-30 whitespace-nowrap select-none"
          style={{ color: config.primaryColor, opacity: config.protection.watermarkOpacity }}
        >
          {text}
        </span>
      </div>
    );
  };

  // Cover Page
  if (page.kind === 'cover') {
    return (
      <div
        data-booklet-page={!isDeckUnit ? 'true' : undefined}
        className="relative overflow-hidden shadow-lg border border-slate-200 mx-auto shrink-0"
        style={pageShellStyle}
      >
        <BookletCoverVisual
          template={coverTemplate}
          cover={config.cover}
          primaryOverride={config.primaryColor}
          accentOverride={config.accentColor}
          secondaryOverride={config.secondaryColor}
          fontFamily={config.fontFamily}
          dir={dir}
          serialCode={config.protection.serialCode}
        />
      </div>
    );
  }

  // Back Cover Page (supports custom uploaded full-bleed back cover image!)
  if (page.kind === 'back_cover') {
    const hasCustomBack = isSafeImgUrl(config.cover.customBackCoverImageUrl);
    return (
      <div
        data-booklet-page={!isDeckUnit ? 'true' : undefined}
        dir={dir}
        className="relative overflow-hidden shadow-lg border border-slate-200 mx-auto shrink-0 flex flex-col justify-between p-12"
        style={{
          ...pageShellStyle,
          backgroundColor: coverTemplate.isDarkCover ? coverTemplate.primaryColor : '#f8fafc',
          color: hasCustomBack || coverTemplate.isDarkCover ? '#ffffff' : '#0f172a',
        }}
      >
        {hasCustomBack ? (
          <>
            <img
              src={config.cover.customBackCoverImageUrl}
              alt={config.cover.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15" />
          </>
        ) : (
          <CoverVectorPattern pattern={coverTemplate.pattern} color={config.accentColor} opacity={0.12} />
        )}
        <div className="relative z-10 text-center space-y-2 pt-8">
          <div className="text-sm font-bold" style={{ color: hasCustomBack ? '#fde68a' : config.accentColor }}>
            {config.cover.seriesLabel}
          </div>
          <h2 className="text-2xl font-extrabold">{config.cover.title}</h2>
        </div>

        <div className="relative z-10 max-w-lg mx-auto text-center space-y-5">
          {config.cover.backCoverNote && (
            <p className="text-sm leading-relaxed opacity-90">{config.cover.backCoverNote}</p>
          )}
          <div className="text-sm font-bold">{config.cover.authorName}</div>
          {config.cover.contactLine && (
            <div className="text-xs opacity-85" dir="ltr">
              {config.cover.contactLine}
            </div>
          )}
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/25 pt-5">
          <div className="text-xs space-y-0.5 opacity-90">
            <div>{config.protection.copyrightFooter}</div>
            <div className="font-mono tabular-nums">
              {config.protection.serialCode} · {verHash}
            </div>
          </div>
          {config.cover.showBarcodeOrQrOnBack && config.protection.qrVerificationEnabled && (
            <BookletQrBadge value={qrPayload} size={64} />
          )}
        </div>
      </div>
    );
  }

  // Optional Subtle Page Background Texture Layer
  const renderPageTexture = () => {
    if (!isSafeImgUrl(config.pageTextureUrl)) return null;
    return (
      <img
        src={config.pageTextureUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        style={{ opacity: Math.max(0.02, Math.min(0.35, config.pageTextureOpacity ?? 0.08)) }}
      />
    );
  };

  // Running Header & Footer helper (rich subject badge, teacher info, phone/social, artistic page number badge)
  const renderHeader = () => {
    if (!config.showRunningHeader) return null;
    const isTinted = config.runningStyleId === 'modern_bar';
    const isCentered = config.runningStyleId === 'classic_centered';
    const isOrnate = config.runningStyleId === 'ornate_divider';
    const isTech = config.runningStyleId === 'technical_spec';
    const teacherMeta = [config.headerTeacherName || config.cover.authorName, config.headerTeacherPhone, config.headerSocialHandle]
      .filter(Boolean)
      .join('  ·  ');
    return (
      <div
        className={`relative z-10 flex items-center ${isCentered ? 'justify-center gap-4' : 'justify-between gap-3'} pb-2 mb-3 text-xs border-b ${
          isTinted ? 'px-3 py-1.5 rounded-md border-b-0' : ''
        } ${isTech ? 'font-mono border-b-2' : ''}`}
        style={{
          borderColor: config.runningStyleId === 'framed_pill_free' || isTech ? config.primaryColor : `${config.primaryColor}35`,
          backgroundColor: isTinted ? config.tintBg : undefined,
          color: config.primaryColor,
        }}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {config.showHeaderSubjectBadge !== false && (booklet.subject || config.cover.subjectLabel) && (
            <span
              className="px-2 py-0.5 rounded-sm text-[10px] font-extrabold text-white shrink-0"
              style={{ backgroundColor: config.accentColor }}
            >
              {config.cover.subjectLabel || booklet.subject}
            </span>
          )}
          <span className="font-bold truncate">{page.chapter?.title || config.headerTextRight || booklet.title}</span>
        </div>
        {isOrnate && <span style={{ color: config.accentColor }}>◆</span>}
        <div className="flex items-center gap-2 truncate opacity-85 text-[11px] shrink-0 max-w-[45%]">
          <span className="truncate">{teacherMeta || config.headerTextLeft || booklet.title}</span>
        </div>
      </div>
    );
  };

  const renderFooter = () => {
    if (!config.showRunningFooter && !config.showPageNumbers) return null;
    const pageLabel = formatBookletPageLabel(
      page.displayNumber,
      page.totalContentPages,
      config.pageNumberFormat,
      config.numeralMode,
      config.language
    );
    const footerContact = [config.footerTextCenter || config.protection.copyrightFooter, config.headerSocialHandle]
      .filter(Boolean)
      .join(' · ');
    return (
      <div
        className="relative z-10 mt-auto pt-2 border-t flex items-center justify-between gap-3 text-xs"
        style={{ borderColor: `${config.primaryColor}30`, color: '#475569' }}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {config.protection.qrVerificationEnabled && (
            <span className="font-mono tabular-nums text-slate-500 text-[10px]">{verHash}</span>
          )}
          <span className="truncate text-[11px]">{footerContact}</span>
        </div>
        {config.protection.batchStampEnabled && config.protection.batchRecipientLabel && (
          <span className="font-semibold text-slate-600 truncate max-w-[160px] text-[10px]">
            {config.protection.batchRecipientLabel}
          </span>
        )}
        {config.showPageNumbers && (
          <BookletPageNumberBadge
            badgeId={config.pageNumberBadgeId}
            displayNumber={page.displayNumber}
            totalContentPages={page.totalContentPages}
            pageLabel={pageLabel}
            primary={config.primaryColor}
            accent={config.accentColor}
            numeralMode={config.numeralMode}
          />
        )}
      </div>
    );
  };

  // Table of Contents Page
  if (page.kind === 'toc') {
    const entries = page.tocEntries || [];
    const tocStyle = config.tocStyleId;
    return (
      <div
        data-booklet-page={!isDeckUnit ? 'true' : undefined}
        dir={dir}
        className="relative overflow-hidden shadow-lg border border-slate-200 mx-auto shrink-0 flex flex-col"
        style={{ ...pageShellStyle, paddingTop: basePadPx, paddingBottom: basePadPx - 8, paddingLeft: padLeft, paddingRight: padRight }}
      >
        <BookletFrameOverlay frameId={config.frameId} primary={config.primaryColor} accent={config.accentColor} marginMm={config.marginMm} />
        {renderWatermark()}
        {renderHeader()}

        <div className="relative z-10 flex-1 space-y-6">
          <div className="pb-3 border-b-2 flex items-end justify-between" style={{ borderColor: config.primaryColor }}>
            <div>
              <div className="text-xs font-bold mb-1" style={{ color: config.accentColor }}>
                {booklet.subject} · {booklet.gradeLevel}
              </div>
              <h2 className="text-2xl font-extrabold" style={{ color: config.primaryColor }}>
                {isAr ? 'فهرس المحتويات' : 'Table of Contents'}
              </h2>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500">
              {entries.length} {isAr ? 'وحدات / فصول' : 'Chapters'}
            </div>
          </div>

          <div
            className={
              tocStyle === 'two_column_clean' || tocStyle === 'chapter_cards'
                ? 'grid grid-cols-2 gap-3.5'
                : 'space-y-3'
            }
          >
            {entries.map((entry, idx) => (
              <div
                key={entry.chapterId}
                className={
                  tocStyle === 'chapter_cards'
                    ? 'p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-2'
                    : tocStyle === 'ruled_ledger'
                    ? 'py-2.5 border-b border-slate-300 flex items-center justify-between gap-3'
                    : 'flex items-baseline gap-2.5'
                }
              >
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <span
                    className="font-extrabold tabular-nums shrink-0"
                    style={{
                      color: entry.accentColor || config.accentColor,
                      fontSize: tocStyle === 'editorial_numbered' || tocStyle === 'bold_magazine' ? '1.25rem' : '0.9rem',
                    }}
                  >
                    {formatBookletNumber(idx + 1, config.numeralMode)}.
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold truncate" style={{ color: config.primaryColor }}>
                      {entry.numberLabel ? `${entry.numberLabel}: ` : ''}
                      {entry.title}
                    </div>
                    {entry.subtitle && <div className="text-xs text-slate-500 truncate">{entry.subtitle}</div>}
                  </div>
                </div>
                {tocStyle === 'dotted_classic' && (
                  <div className="flex-1 border-b border-dotted border-slate-400 mx-2 translate-y-[-3px]" />
                )}
                <span className="font-extrabold tabular-nums shrink-0" style={{ color: config.primaryColor }}>
                  {formatBookletNumber(entry.pageNumber, config.numeralMode)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {renderFooter()}
      </div>
    );
  }

  // Chapter Divider Page
  if (page.kind === 'chapter_divider' && page.chapter) {
    const ch = page.chapter;
    const cColor = ch.accentColor || config.primaryColor;
    const divStyle = config.dividerStyleId;
    const isHero = divStyle === 'full_accent_hero';
    return (
      <div
        data-booklet-page={!isDeckUnit ? 'true' : undefined}
        dir={dir}
        className="relative overflow-hidden shadow-lg border border-slate-200 mx-auto shrink-0 flex flex-col justify-center"
        style={{
          ...pageShellStyle,
          backgroundColor: isHero ? cColor : divStyle === 'clean_half_tint' ? config.tintBg : '#ffffff',
          color: isHero ? '#ffffff' : '#0f172a',
          padding: basePadPx + 14,
        }}
      >
        {!isHero && (
          <BookletFrameOverlay frameId={config.frameId} primary={cColor} accent={config.accentColor} marginMm={config.marginMm} />
        )}
        {divStyle === 'split_geometry' && (
          <div className="absolute inset-y-0 start-0 w-1/3" style={{ backgroundColor: cColor }} />
        )}
        <div
          className={`relative z-10 space-y-5 max-w-xl ${
            divStyle === 'split_geometry' ? 'ms-[38%]' : 'mx-auto text-center'
          }`}
        >
          {ch.numberLabel && (
            <div
              className="text-sm font-extrabold tracking-wide"
              style={{ color: isHero ? '#fde68a' : config.accentColor }}
            >
              {ch.numberLabel}
            </div>
          )}
          <h2 className="text-4xl font-extrabold leading-tight" style={{ color: isHero ? '#ffffff' : cColor }}>
            {ch.title}
          </h2>
          {ch.subtitle && <p className={`text-base ${isHero ? 'text-white/85' : 'text-slate-600'}`}>{ch.subtitle}</p>}
          {ch.objectivesHtml && (
            <div
              className={`mt-4 text-start p-4 rounded-xl border ${
                isHero ? 'bg-white/10 border-white/25 text-white' : 'bg-white border-slate-200 text-slate-800'
              }`}
              style={{ fontSize: `${config.fontSizePt}pt` }}
            >
              <div className="font-bold text-xs mb-1.5" style={{ color: isHero ? '#fde68a' : cColor }}>
                {isAr ? 'أهداف التعلم في هذه الوحدة:' : 'Learning Objectives:'}
              </div>
              <SafeRichContent html={ch.objectivesHtml} dir={dir} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Answer Key Appendix Page
  if (page.kind === 'answer_appendix') {
    const entries = page.answerEntries || [];
    return (
      <div
        data-booklet-page={!isDeckUnit ? 'true' : undefined}
        dir={dir}
        className="relative overflow-hidden shadow-lg border border-slate-200 mx-auto shrink-0 flex flex-col"
        style={{ ...pageShellStyle, paddingTop: basePadPx, paddingBottom: basePadPx - 8, paddingLeft: padLeft, paddingRight: padRight }}
      >
        <BookletFrameOverlay frameId={config.frameId} primary={config.primaryColor} accent={config.accentColor} marginMm={config.marginMm} />
        {renderWatermark()}
        {renderHeader()}

        <div className="relative z-10 flex-1 space-y-4">
          <div className="pb-2 border-b-2" style={{ borderColor: config.accentColor }}>
            <h2 className="text-xl font-extrabold" style={{ color: config.primaryColor }}>
              {isAr ? 'ملحق الإجابات النموذجية' : 'Model Answer Appendix'}
            </h2>
          </div>
          <div className="space-y-3">
            {entries.map((e) => (
              <div key={e.index} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70" style={{ fontSize: `${config.fontSizePt}pt` }}>
                <div className="flex items-center justify-between gap-2 font-bold mb-1" style={{ color: config.primaryColor }}>
                  <span>
                    {formatBookletNumber(e.index, config.numeralMode)}. {e.label}
                  </span>
                  <span className="text-xs text-slate-500">{e.chapterTitle}</span>
                </div>
                <SafeRichContent html={e.solutionHtml} dir={dir} />
              </div>
            ))}
          </div>
        </div>
        {renderFooter()}
      </div>
    );
  }

  // Regular Content Page or Slide
  const singleFullPageImg =
    page.blocks.length === 1 && page.blocks[0].type === 'full_page_image' ? page.blocks[0] : null;
  const hideChrome = Boolean(singleFullPageImg?.hideHeaderFooterOnPage);
  let qCounter = 0;
  return (
    <div
      data-booklet-page={!isDeckUnit ? 'true' : undefined}
      dir={dir}
      className="relative overflow-hidden shadow-lg border border-slate-200 mx-auto shrink-0 flex flex-col"
      style={{
        ...pageShellStyle,
        paddingTop: hideChrome ? 0 : basePadPx,
        paddingBottom: hideChrome ? 0 : basePadPx - 8,
        paddingLeft: hideChrome ? 0 : padLeft,
        paddingRight: hideChrome ? 0 : padRight,
      }}
    >
      {!hideChrome && renderPageTexture()}
      {!hideChrome && (
        <BookletFrameOverlay frameId={config.frameId} primary={config.primaryColor} accent={config.accentColor} marginMm={config.marginMm} />
      )}
      {!hideChrome && renderWatermark()}
      {!hideChrome && renderHeader()}

      <div
        className={`relative z-10 flex-1 ${singleFullPageImg ? 'min-h-0 flex flex-col' : ''} ${
          !isDeckUnit && !singleFullPageImg && config.contentColumns === 2 ? 'columns-2 gap-5' : ''
        }`}
      >
        {page.blocks.map((blk) => {
          if (blk.type === 'question_item') qCounter += 1;
          return (
            <BookletBlockView
              key={blk.id}
              block={blk}
              config={config}
              questionCounter={blk.type === 'question_item' ? qCounter : undefined}
            />
          );
        })}
      </div>

      {!hideChrome && renderFooter()}
    </div>
  );
}

// ── Full Multi-Page / Multi-Format Renderer (supports 2-up & 4-up Handout Grouping!) ──
export function BookletDocumentRenderer({
  booklet,
  pages,
}: {
  booklet: BookletRecord;
  pages: BookletVirtualPage[];
}) {
  const { config } = booklet;
  const isAr = config.language === 'ar';

  if (config.format === 'handout_2up' || config.format === 'handout_4up') {
    const perSheet = config.format === 'handout_2up' ? 2 : 4;
    const sheets: BookletVirtualPage[][] = [];
    for (let i = 0; i < pages.length; i += perSheet) {
      sheets.push(pages.slice(i, i + perSheet));
    }
    return (
      <div className="space-y-6">
        {sheets.map((group, sIdx) => (
          <div
            key={`sheet_${sIdx}`}
            data-booklet-page="true"
            dir={isAr ? 'rtl' : 'ltr'}
            className="relative bg-white text-slate-900 shadow-lg border border-slate-200 mx-auto p-7 flex flex-col gap-5 shrink-0"
            style={{ width: '794px', height: '1123px', fontFamily: getFontCss(config.fontFamily) }}
          >
            <div className="flex items-center justify-between text-xs border-b pb-2" style={{ borderColor: config.primaryColor }}>
              <span className="font-bold" style={{ color: config.primaryColor }}>{booklet.title}</span>
              <span className="text-slate-500 tabular-nums">
                {isAr ? `ورقة توزيع ${sIdx + 1} من ${sheets.length}` : `Handout ${sIdx + 1} / ${sheets.length}`}
              </span>
            </div>

            {perSheet === 2 ? (
              <div className="flex-1 flex flex-col gap-6">
                {group.map((pg) => (
                  <div key={pg.id} className="flex-1 flex items-stretch gap-4">
                    <div className="w-[460px] h-[258px] overflow-hidden rounded border border-slate-300 relative shrink-0 bg-white">
                      <div style={{ transform: 'scale(0.41)', transformOrigin: isAr ? 'top right' : 'top left', width: '1123px', height: '631px' }}>
                        <BookletPageView booklet={booklet} page={pg} isDeckUnit />
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-between py-2">
                      <div className="text-xs font-bold text-slate-500">
                        {isAr ? 'ملاحظات الطالب:' : 'Notes:'}
                      </div>
                      {Array.from({ length: 7 }).map((_, li) => (
                        <div key={li} className="border-b border-dashed border-slate-300" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-5">
                {group.map((pg) => (
                  <div key={pg.id} className="flex flex-col gap-2">
                    <div className="w-[356px] h-[200px] overflow-hidden rounded border border-slate-300 relative bg-white">
                      <div style={{ transform: 'scale(0.317)', transformOrigin: isAr ? 'top right' : 'top left', width: '1123px', height: '631px' }}>
                        <BookletPageView booklet={booklet} page={pg} isDeckUnit />
                      </div>
                    </div>
                    <div className="space-y-3 pt-1">
                      {Array.from({ length: 4 }).map((_, li) => (
                        <div key={li} className="border-b border-dashed border-slate-300" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {pages.map((pg) => (
        <BookletPageView key={pg.id} booklet={booklet} page={pg} />
      ))}
    </div>
  );
}
