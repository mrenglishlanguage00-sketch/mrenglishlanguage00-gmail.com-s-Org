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
import { computeSpineWidthMm } from '../lib/bookletSmartTools';
import type {
  BookletBlock,
  BookletBoxStyleId,
  BookletCoverPattern,
  BookletCoverTemplate,
  BookletDesignConfig,
  BookletHeadingStyleId,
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

      {/* 10 Bespoke Subject-Native Editorial Artwork Systems */}
      {pattern === 'math_golden_spiral' && (
        <g stroke={color} fill="none">
          <g strokeOpacity={opacity * 0.5} strokeWidth="0.6">
            {[60, 120, 180, 240, 300, 360].map((x) => <line key={`gx${x}`} x1={x} y1="0" x2={x} y2="560" />)}
            {[70, 140, 210, 280, 350, 420, 490].map((y) => <line key={`gy${y}`} x1="0" y1={y} x2="400" y2={y} />)}
          </g>
          <path d="M240 280 Q240 210 310 210 Q380 210 380 310 Q380 420 260 420 Q110 420 110 260 Q110 80 310 80" strokeWidth="1.8" strokeOpacity={opacity * 1.45} />
          <path d="M40 470 Q200 120 360 470" strokeWidth="1.5" strokeDasharray="5 4" strokeOpacity={opacity * 1.15} />
          <circle cx="290" cy="290" r="95" strokeWidth="1.2" strokeOpacity={opacity * 0.95} />
          <polygon points="35,440 165,440 165,335" strokeWidth="1.4" strokeOpacity={opacity * 1.2} />
          <path d="M145 440 V420 H165" strokeWidth="1.1" strokeOpacity={opacity * 1.2} />
          <text x="315" y="130" fill={color} fillOpacity={opacity * 1.5} fontSize="42" fontFamily="Georgia, serif" fontStyle="italic">∫π</text>
          <text x="48" y="115" fill={color} fillOpacity={opacity * 1.2} fontSize="30" fontFamily="Georgia, serif">∑Δ</text>
        </g>
      )}

      {pattern === 'physics_orbital_wave' && (
        <g stroke={color} fill="none">
          <g transform="translate(275 185)" strokeOpacity={opacity * 1.45} strokeWidth="1.5">
            <ellipse cx="0" cy="0" rx="88" ry="30" />
            <ellipse cx="0" cy="0" rx="88" ry="30" transform="rotate(60)" />
            <ellipse cx="0" cy="0" rx="88" ry="30" transform="rotate(120)" />
            <circle cx="0" cy="0" r="8" fill={color} fillOpacity={opacity * 1.5} />
            <circle cx="88" cy="0" r="4" fill={color} fillOpacity={opacity * 1.6} />
            <circle cx="-44" cy="76" r="4" fill={color} fillOpacity={opacity * 1.6} />
          </g>
          <polygon points="60,410 120,305 180,410" strokeWidth="1.8" strokeOpacity={opacity * 1.4} />
          <line x1="0" y1="365" x2="88" y2="360" strokeWidth="1.6" strokeOpacity={opacity * 1.4} />
          <line x1="150" y1="358" x2="400" y2="320" strokeWidth="1.2" strokeOpacity={opacity * 1.2} />
          <line x1="154" y1="366" x2="400" y2="375" strokeWidth="1.2" strokeOpacity={opacity * 1.2} />
          <line x1="158" y1="374" x2="400" y2="430" strokeWidth="1.2" strokeOpacity={opacity * 1.2} />
          <path d="M0 495 Q25 460 50 495 T100 495 T150 495 T200 495 T250 495 T300 495 T350 495 T400 495" strokeWidth="1.6" strokeOpacity={opacity * 1.35} />
        </g>
      )}

      {pattern === 'chemistry_flask_lattice' && (
        <g stroke={color} fill="none">
          <g strokeOpacity={opacity * 1.25} strokeWidth="1.4" transform="translate(215 70)">
            <polygon points="40,0 75,20 75,60 40,80 5,60 5,20" />
            <polygon points="110,40 145,60 145,100 110,120 75,100 75,60" />
            <polygon points="40,80 75,100 75,140 40,160 5,140 5,100" />
            <circle cx="40" cy="40" r="21" strokeDasharray="4 3" />
            <circle cx="110" cy="80" r="21" strokeDasharray="4 3" />
          </g>
          <g strokeOpacity={opacity * 1.5} strokeWidth="1.8" transform="translate(36 300)">
            <path d="M52 20 V68 L14 148 Q8 164 26 164 H104 Q122 164 116 148 L78 68 V20" />
            <line x1="42" y1="20" x2="88" y2="20" strokeWidth="2.4" />
            <path d="M30 124 Q65 110 100 124 L112 150 Q116 158 104 158 H26 Q14 158 18 150 Z" fill={color} fillOpacity={opacity * 0.65} />
            <circle cx="52" cy="140" r="5" fill="#fff" fillOpacity="0.4" />
            <circle cx="78" cy="134" r="3.5" fill="#fff" fillOpacity="0.4" />
            <circle cx="62" cy="52" r="4" strokeOpacity={opacity * 1.3} />
            <circle cx="72" cy="34" r="3" strokeOpacity={opacity * 1.1} />
          </g>
        </g>
      )}

      {pattern === 'biology_dna_helix' && (
        <g stroke={color} fill="none">
          <g transform="translate(270 15)" strokeOpacity={opacity * 1.45} strokeWidth="1.8">
            <path d="M15 0 C95 70 -15 140 65 210 C135 280 -10 350 70 420 C125 470 25 510 55 545" />
            <path d="M75 0 C-5 70 105 140 25 210 C-45 280 100 350 20 420 C-35 470 65 510 35 545" />
            {[35, 70, 105, 140, 175, 210, 245, 280, 315, 350, 385, 420, 455, 490].map((y, idx) => (
              <line key={y} x1={idx % 2 === 0 ? 18 : 28} y1={y} x2={idx % 2 === 0 ? 74 : 62} y2={y} strokeWidth="1.2" strokeOpacity={opacity * 1.15} />
            ))}
          </g>
          <g strokeOpacity={opacity * 1.15} strokeWidth="1.3" transform="translate(30 340)">
            <path d="M10 150 Q15 45 120 20 Q110 125 10 150 Z" fill={color} fillOpacity={opacity * 0.25} />
            <path d="M10 150 L118 22" />
            <path d="M40 122 L38 78 M68 94 L66 56 M92 66 L90 36" strokeWidth="0.9" />
          </g>
        </g>
      )}

      {pattern === 'arabic_arabesque_star' && (
        <g stroke={color} fill="none">
          <g transform="translate(200 220)" strokeOpacity={opacity * 1.35} strokeWidth="1.4">
            {[0, 22.5, 45, 67.5].map((deg) => (
              <rect key={deg} x="-92" y="-92" width="184" height="184" transform={`rotate(${deg})`} strokeOpacity={deg % 45 === 0 ? opacity * 1.45 : opacity * 0.7} />
            ))}
            <circle cx="0" cy="0" r="142" strokeWidth="1.8" strokeOpacity={opacity * 1.15} />
            <circle cx="0" cy="0" r="154" strokeWidth="0.9" strokeDasharray="4 4" strokeOpacity={opacity * 1.1} />
            <circle cx="0" cy="0" r="46" strokeWidth="1.4" strokeOpacity={opacity * 1.4} />
          </g>
          <path d="M40 535 V170 Q40 60 200 24 Q360 60 360 170 V535" strokeWidth="1.6" strokeOpacity={opacity * 1.25} />
          <path d="M52 525 V176 Q52 76 200 42 Q348 76 348 176 V525" strokeWidth="0.9" strokeOpacity={opacity * 0.85} />
        </g>
      )}

      {pattern === 'literature_book_quill' && (
        <g stroke={color} fill="none">
          <g transform="translate(55 340)" strokeOpacity={opacity * 1.45} strokeWidth="1.6">
            <path d="M145 45 Q90 22 20 42 V145 Q90 124 145 148 Q200 124 270 145 V42 Q200 22 145 45 Z" fill={color} fillOpacity={opacity * 0.14} />
            <line x1="145" y1="45" x2="145" y2="148" strokeWidth="1.8" />
            <path d="M40 68 Q90 54 125 68 M40 88 Q90 74 125 88 M40 108 Q90 94 125 108" strokeWidth="1" strokeOpacity={opacity} />
            <path d="M165 68 Q205 54 250 68 M165 88 Q205 74 250 88 M165 108 Q205 94 250 108" strokeWidth="1" strokeOpacity={opacity} />
          </g>
          <g transform="translate(275 55) rotate(22)" strokeOpacity={opacity * 1.5} strokeWidth="1.6">
            <path d="M25 0 Q58 55 28 145 L25 162 L22 145 Q-8 55 25 0 Z" fill={color} fillOpacity={opacity * 0.25} />
            <line x1="25" y1="0" x2="25" y2="162" />
            <circle cx="25" cy="110" r="3" fill={color} fillOpacity={opacity * 1.5} />
          </g>
        </g>
      )}

      {pattern === 'geography_compass_contours' && (
        <g stroke={color} fill="none">
          {[55, 90, 128, 170, 215].map((r, i) => (
            <ellipse key={r} cx="310" cy="400" rx={r} ry={r * 0.72} transform={`rotate(${-18 + i * 4} 310 400)`} strokeWidth="1.1" strokeOpacity={opacity * 1.05} />
          ))}
          <g transform="translate(305 140)" strokeOpacity={opacity * 1.5} strokeWidth="1.5">
            <circle cx="0" cy="0" r="64" />
            <circle cx="0" cy="0" r="52" strokeDasharray="3 4" strokeWidth="1" />
            <polygon points="0,-58 10,-10 0,0 -10,-10" fill={color} fillOpacity={opacity * 1.2} />
            <polygon points="0,58 10,10 0,0 -10,10" />
            <polygon points="58,0 10,10 0,0 10,-10" />
            <polygon points="-58,0 -10,10 0,0 -10,-10" fill={color} fillOpacity={opacity * 0.8} />
            <circle cx="0" cy="0" r="6" fill={color} fillOpacity={opacity * 1.4} />
          </g>
          <path d="M0 120 Q120 80 220 140 T400 100" strokeWidth="0.9" strokeDasharray="6 4" strokeOpacity={opacity * 0.85} />
        </g>
      )}

      {pattern === 'engineering_gears_cad' && (
        <g stroke={color} fill="none">
          <g transform="translate(300 155)" strokeOpacity={opacity * 1.45} strokeWidth="1.8">
            <circle cx="0" cy="0" r="58" strokeWidth="2.2" />
            <circle cx="0" cy="0" r="40" strokeDasharray="6 4" />
            <circle cx="0" cy="0" r="18" fill={color} fillOpacity={opacity * 0.25} />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <rect key={a} x="-8" y="-74" width="16" height="18" rx="2" transform={`rotate(${a})`} fill={color} fillOpacity={opacity * 0.5} />
            ))}
          </g>
          <g transform="translate(215 268)" strokeOpacity={opacity * 1.2} strokeWidth="1.4">
            <circle cx="0" cy="0" r="38" />
            <circle cx="0" cy="0" r="14" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x="-6" y="-50" width="12" height="14" rx="2" transform={`rotate(${a})`} />
            ))}
          </g>
          <g strokeOpacity={opacity * 0.9} strokeWidth="0.9" strokeDasharray="4 4">
            <line x1="0" y1="455" x2="400" y2="455" />
            <line x1="38" y1="380" x2="38" y2="520" />
            <rect x="28" y="445" width="20" height="20" />
          </g>
        </g>
      )}

      {pattern === 'medical_ecg_cross' && (
        <g stroke={color} fill="none">
          <path d="M0 395 H95 L118 355 L138 430 L162 290 L186 445 L208 380 L232 395 H400" strokeWidth="2.4" strokeOpacity={opacity * 1.65} />
          <g transform="translate(295 145)" strokeOpacity={opacity * 1.35} strokeWidth="1.6">
            <circle cx="0" cy="0" r="62" strokeDasharray="5 4" />
            <path d="M-16 -40 H16 V-16 H40 V16 H16 V40 H-16 V16 H-40 V-16 H-16 Z" fill={color} fillOpacity={opacity * 0.25} />
          </g>
          <g strokeOpacity={opacity * 0.5} strokeWidth="0.6">
            {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((x) => <line key={x} x1={x} y1="310" x2={x} y2="470" />)}
            {[330, 360, 390, 420, 450].map((y) => <line key={y} x1="0" y1={y} x2="400" y2={y} />)}
          </g>
        </g>
      )}

      {pattern === 'arts_cultural_mosaic' && (
        <g stroke={color} fill="none">
          <g transform="translate(285 155)" strokeOpacity={opacity * 1.35}>
            <circle cx="0" cy="0" r="82" strokeWidth="1.6" />
            <polygon points="0,-82 71,41 -71,41" fill={color} fillOpacity={opacity * 0.16} strokeWidth="1.2" />
            <polygon points="0,82 71,-41 -71,-41" fill={color} fillOpacity={opacity * 0.22} strokeWidth="1.2" />
            <circle cx="0" cy="0" r="24" strokeWidth="1.8" />
          </g>
          <g strokeOpacity={opacity * 1.15} strokeWidth="1.2" transform="translate(0 385)">
            {[0, 14, 28, 42, 56].map((y) => (
              <path key={y} d={`M0 ${y} Q120 ${y - 26} 240 ${y + 12} T400 ${y - 8}`} />
            ))}
            <circle cx="115" cy="22" r="7" fill={color} fillOpacity={opacity * 1.4} />
            <line x1="122" y1="22" x2="122" y2="-18" strokeWidth="2" />
            <circle cx="265" cy="36" r="7" fill={color} fillOpacity={opacity * 1.4} />
            <line x1="272" y1="36" x2="272" y2="-4" strokeWidth="2" />
          </g>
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

      {/* 6 Brand-New Luxury Master-Teacher Cover Layouts */}
      {template.layout === 'magazine_masthead' && (
        <>
          <div
            className="absolute inset-x-0 top-0 flex items-center justify-between px-6"
            style={{
              height: thumbnail ? '22%' : '14%',
              background: `linear-gradient(90deg, ${p}, ${s})`,
              borderBottom: `${thumbnail ? 2 : 5}px solid ${a}`,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0"
            style={{
              height: thumbnail ? '14%' : '10%',
              backgroundColor: p,
              borderTop: `${thumbnail ? 2 : 4}px solid ${a}`,
            }}
          />
        </>
      )}

      {template.layout === 'luxury_spine_foil' && (
        <>
          <div
            className="absolute inset-y-0 start-0"
            style={{
              width: thumbnail ? '14%' : '11%',
              background: `linear-gradient(180deg, ${p}, ${s}, ${p})`,
              borderInlineEnd: `${thumbnail ? 2 : 4}px solid ${a}`,
            }}
          />
          <div
            className="absolute pointer-events-none"
            style={{
              top: thumbnail ? 6 : 22,
              bottom: thumbnail ? 6 : 22,
              insetInlineStart: thumbnail ? '18%' : '14.5%',
              insetInlineEnd: thumbnail ? 6 : 24,
              border: `${thumbnail ? 1 : 2}px solid ${a}`,
              outline: `1px solid ${p}55`,
              outlineOffset: thumbnail ? 2 : 5,
            }}
          />
        </>
      )}

      {template.layout === 'split_diagonal_photo' && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 560" preserveAspectRatio="none">
          <polygon points="0,0 400,0 400,320 0,435" fill={p} />
          <polygon points="0,435 400,320 400,338 0,453" fill={a} />
          <polygon points="0,453 400,338 400,348 0,463" fill={s} fillOpacity="0.65" />
        </svg>
      )}

      {template.layout === 'arch_gallery_frame' && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 560" preserveAspectRatio="none">
          <rect x="0" y="0" width="400" height="560" fill={p} fillOpacity={isDark ? 0.25 : 0.08} />
          <path d="M36 524 V205 Q36 52 200 32 Q364 52 364 205 V524 Z" fill={bg} stroke={a} strokeWidth="3.5" />
          <path d="M48 512 V210 Q48 68 200 50 Q352 68 352 210 V512 Z" fill="none" stroke={p} strokeWidth="1.4" strokeOpacity="0.55" />
        </svg>
      )}

      {template.layout === 'band_editorial_stack' && (
        <>
          <div className="absolute inset-x-0 top-0" style={{ height: thumbnail ? '18%' : '16%', backgroundColor: p }} />
          <div
            className="absolute inset-x-0"
            style={{
              top: thumbnail ? '34%' : '32%',
              height: thumbnail ? '32%' : '34%',
              background: `linear-gradient(135deg, ${s}, ${p})`,
              borderTop: `${thumbnail ? 2 : 5}px solid ${a}`,
              borderBottom: `${thumbnail ? 2 : 5}px solid ${a}`,
            }}
          />
          <div className="absolute inset-x-0 bottom-0" style={{ height: thumbnail ? '10%' : '8%', backgroundColor: a }} />
        </>
      )}

      {template.layout === 'royal_medallion_seal' && (
        <>
          <div
            className="absolute pointer-events-none"
            style={{
              inset: thumbnail ? 5 : 20,
              border: `${thumbnail ? 1.5 : 3}px double ${a}`,
            }}
          />
          <div
            className="absolute pointer-events-none"
            style={{
              inset: thumbnail ? 9 : 30,
              border: `1px solid ${isDark ? `${a}80` : `${p}55`}`,
            }}
          />
          {!thumbnail && (
            <svg className="absolute start-1/2 -translate-x-1/2 top-16 w-28 h-28 pointer-events-none" viewBox="0 0 112 112">
              <circle cx="56" cy="56" r="46" fill={isDark ? `${a}20` : `${p}12`} stroke={a} strokeWidth="2.2" />
              <circle cx="56" cy="56" r="38" fill="none" stroke={isDark ? '#fde68a' : p} strokeWidth="1" strokeDasharray="3 3" />
              <polygon points="56,22 65,42 87,44 70,58 76,79 56,67 36,79 42,58 25,44 47,42" fill="none" stroke={a} strokeWidth="1.6" />
              <circle cx="56" cy="56" r="9" fill={a} />
            </svg>
          )}
        </>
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
              template.layout === 'centered_frame' || template.layout === 'arch_classic' || template.layout === 'arch_gallery_frame' || template.layout === 'royal_medallion_seal'
                ? 'flex-col items-center'
                : ''
            }`}
            style={{
              color:
                template.layout === 'top_banner' ||
                template.layout === 'diagonal_slice' ||
                template.layout === 'magazine_masthead' ||
                template.layout === 'band_editorial_stack' ||
                template.layout === 'split_diagonal_photo' ||
                isDark
                  ? '#ffffff'
                  : fg,
              paddingTop: template.layout === 'royal_medallion_seal' ? 120 : undefined,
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
                      template.layout === 'top_banner' ||
                      template.layout === 'diagonal_slice' ||
                      template.layout === 'magazine_masthead' ||
                      template.layout === 'band_editorial_stack' ||
                      template.layout === 'split_diagonal_photo' ||
                      isDark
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
              template.layout === 'centered_frame' || template.layout === 'arch_classic' || template.layout === 'arch_gallery_frame' || template.layout === 'royal_medallion_seal'
                ? 'text-center mx-auto'
                : ''
            } ${template.layout === 'luxury_spine_foil' ? 'ps-[14%]' : ''}`}
            style={{
              color:
                template.layout === 'diagonal_slice' ||
                template.layout === 'band_editorial_stack' ||
                template.layout === 'split_diagonal_photo'
                  ? '#ffffff'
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
                  template.layout === 'centered_frame' || template.layout === 'arch_classic' || template.layout === 'arch_gallery_frame' || template.layout === 'royal_medallion_seal'
                    ? 'center'
                    : 'flex-start',
                color:
                  template.layout === 'diagonal_slice' ||
                  template.layout === 'band_editorial_stack' ||
                  template.layout === 'split_diagonal_photo' ||
                  isDark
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
                color:
                  template.layout === 'diagonal_slice' ||
                  template.layout === 'band_editorial_stack' ||
                  template.layout === 'split_diagonal_photo' ||
                  isDark
                    ? '#ffffff'
                    : p,
                textShadow:
                  template.layout === 'diagonal_slice' ||
                  template.layout === 'band_editorial_stack' ||
                  template.layout === 'split_diagonal_photo'
                    ? '0 2px 12px rgba(0,0,0,0.22)'
                    : 'none',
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

// ── 32 Crisp Vector Page Frames (Exported for Live Visual Gallery) ──
export function BookletFrameOverlay({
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
  // 6 Master-Teacher Museum-Grade Frames (28 Total)
  if (frameId === 'grand_calligraphy_border') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 4, border: `3px solid ${primary}`, borderRadius: 4 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 1, border: `1.5px solid ${accent}`, borderRadius: 2 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 6, border: `0.75px solid ${primary}75`, borderRadius: 2 }} />
        {['top-1 left-1', 'top-1 right-1', 'bottom-1 left-1', 'bottom-1 right-1'].map((pos) => (
          <svg key={pos} className={`absolute ${pos} w-10 h-10 pointer-events-none`} viewBox="0 0 40 40">
            <rect x="6" y="6" width="28" height="28" fill="#ffffff" stroke={primary} strokeWidth="1.5" />
            <rect x="10" y="10" width="20" height="20" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.4" transform="rotate(45 20 20)" />
            <circle cx="20" cy="20" r="4" fill={primary} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'oxford_folio_frame') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, borderTop: `4px double ${primary}`, borderBottom: `4px double ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 5, borderInlineStart: `1px solid ${accent}80`, borderInlineEnd: `1px solid ${accent}80` }} />
        <div className="absolute start-1/2 -translate-x-1/2 bg-white px-2.5 flex items-center gap-1.5 pointer-events-none" style={{ top: insetPx - 5 }}>
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primary }} />
          <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
        </div>
      </>
    );
  }
  if (frameId === 'scientific_double_rule') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: `0.8px solid ${accent}` }} />
        <div className="absolute top-0 start-0 w-10 h-10 pointer-events-none" style={{ borderTop: `5px solid ${accent}`, borderLeft: `5px solid ${accent}` }} />
        <div className="absolute bottom-0 right-0 w-10 h-10 pointer-events-none" style={{ borderBottom: `5px solid ${primary}`, borderRight: `5px solid ${primary}` }} />
      </>
    );
  }
  if (frameId === 'editorial_magazine_edge') {
    return (
      <>
        <div className="absolute inset-x-0 top-0 h-2 pointer-events-none" style={{ background: `linear-gradient(90deg, ${primary}, ${accent})` }} />
        <div className="absolute inset-x-0 bottom-0 h-1.5 pointer-events-none" style={{ backgroundColor: primary }} />
        <div className="absolute inset-y-6 end-0 w-1 pointer-events-none" style={{ backgroundColor: `${accent}85` }} />
      </>
    );
  }
  if (frameId === 'art_deco_corners') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 2, border: `1.2px solid ${primary}75` }} />
        {[
          { cls: 'top-2 left-2', rot: 0 },
          { cls: 'top-2 right-2', rot: 90 },
          { cls: 'bottom-2 right-2', rot: 180 },
          { cls: 'bottom-2 left-2', rot: 270 },
        ].map((c) => (
          <svg key={c.cls} className={`absolute ${c.cls} w-12 h-12 pointer-events-none`} style={{ transform: `rotate(${c.rot}deg)` }} viewBox="0 0 48 48">
            <path d="M4 40 V4 H40" fill="none" stroke={primary} strokeWidth="2.5" />
            <path d="M10 34 V10 H34" fill="none" stroke={accent} strokeWidth="1.6" />
            <path d="M16 26 V16 H26" fill="none" stroke={primary} strokeWidth="1" />
            <polygon points="4,4 12,4 4,12" fill={accent} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'master_revision_rail') {
    return (
      <>
        <div className="absolute inset-y-0 start-0 w-3.5 pointer-events-none" style={{ background: `linear-gradient(180deg, ${primary}, ${accent}, ${primary})` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx, insetInlineStart: insetPx + 8, border: `1.5px solid ${primary}55`, borderRadius: 6 }} />
        <div className="absolute top-0 inset-x-10 h-1 pointer-events-none" style={{ backgroundColor: accent }} />
      </>
    );
  }

  if (frameId === 'imperial_arabesque') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 3, border: `2.5px solid ${primary}`, borderRadius: 6 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 2, border: `1.2px solid ${accent}`, borderRadius: 3 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 6, border: `0.6px dashed ${primary}55` }} />
        {[
          { cls: 'top-1 left-1', rot: 0 },
          { cls: 'top-1 right-1', rot: 90 },
          { cls: 'bottom-1 right-1', rot: 180 },
          { cls: 'bottom-1 left-1', rot: 270 },
        ].map((c) => (
          <svg key={c.cls} className={`absolute ${c.cls} w-12 h-12 pointer-events-none`} style={{ transform: `rotate(${c.rot}deg)` }} viewBox="0 0 48 48">
            <path d="M4 4 H36 Q20 12 12 20 Q12 36 4 36 Z" fill={accent} fillOpacity="0.18" stroke={primary} strokeWidth="1.4" />
            <path d="M4 4 Q22 6 24 24 Q6 22 4 4 Z" fill={primary} fillOpacity="0.22" />
            <circle cx="11" cy="11" r="3" fill={accent} stroke={primary} strokeWidth="1" />
            <path d="M30 8 Q34 12 38 8 M8 30 Q12 34 8 38" fill="none" stroke={accent} strokeWidth="1.4" />
          </svg>
        ))}
        <div className="absolute start-1/2 -translate-x-1/2 bg-white px-2.5 pointer-events-none flex items-center gap-1" style={{ top: insetPx - 8 }}>
          <svg className="w-12 h-4" viewBox="0 0 48 16">
            <path d="M2 8 Q12 1 24 8 Q36 15 46 8" fill="none" stroke={accent} strokeWidth="1.4" />
            <polygon points="24,2 29,8 24,14 19,8" fill={primary} stroke={accent} strokeWidth="1" />
          </svg>
        </div>
        <div className="absolute start-1/2 -translate-x-1/2 bg-white px-2.5 pointer-events-none flex items-center gap-1" style={{ bottom: insetPx - 8 }}>
          <svg className="w-12 h-4" viewBox="0 0 48 16">
            <path d="M2 8 Q12 15 24 8 Q36 1 46 8" fill="none" stroke={accent} strokeWidth="1.4" />
            <polygon points="24,2 29,8 24,14 19,8" fill={primary} stroke={accent} strokeWidth="1" />
          </svg>
        </div>
      </>
    );
  }
  if (frameId === 'laurel_academic_frame') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 2, border: `2px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: `1px solid ${accent}99` }} />
        {[
          { cls: 'top-1.5 left-1.5', rot: 0 },
          { cls: 'top-1.5 right-1.5', rot: 90 },
          { cls: 'bottom-1.5 right-1.5', rot: 180 },
          { cls: 'bottom-1.5 left-1.5', rot: 270 },
        ].map((c) => (
          <svg key={c.cls} className={`absolute ${c.cls} w-11 h-11 pointer-events-none`} style={{ transform: `rotate(${c.rot}deg)` }} viewBox="0 0 44 44">
            <path d="M6 34 C6 18 18 6 34 6" fill="none" stroke={primary} strokeWidth="1.6" />
            <ellipse cx="11" cy="24" rx="4" ry="2" fill={accent} fillOpacity="0.7" transform="rotate(-55 11 24)" />
            <ellipse cx="16" cy="16" rx="4" ry="2" fill={accent} fillOpacity="0.7" transform="rotate(-40 16 16)" />
            <ellipse cx="24" cy="11" rx="4" ry="2" fill={accent} fillOpacity="0.7" transform="rotate(-20 24 11)" />
            <circle cx="8" cy="8" r="2.6" fill={primary} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'mosaic_border_band') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}` }} />
        <div
          className="absolute inset-x-4 top-2 h-2 pointer-events-none opacity-85"
          style={{
            backgroundImage: `repeating-linear-gradient(45deg, ${primary} 0 6px, ${accent} 6px 12px, #ffffff 12px 15px)`,
          }}
        />
        <div
          className="absolute inset-x-4 bottom-2 h-2 pointer-events-none opacity-85"
          style={{
            backgroundImage: `repeating-linear-gradient(-45deg, ${primary} 0 6px, ${accent} 6px 12px, #ffffff 12px 15px)`,
          }}
        />
      </>
    );
  }
  if (frameId === 'textbook_studio_frame') {
    return (
      <>
        <div
          className="absolute inset-x-0 top-0 h-3 pointer-events-none"
          style={{ background: `linear-gradient(90deg, ${primary} 0%, ${primary} 62%, ${accent} 62%, ${accent} 100%)` }}
        />
        <div className="absolute pointer-events-none" style={{ inset: insetPx, top: insetPx + 4, border: `1.2px solid ${primary}40`, borderRadius: 12 }} />
        <div className="absolute inset-x-0 bottom-0 h-1.5 pointer-events-none" style={{ background: `linear-gradient(90deg, ${accent} 0%, ${primary} 100%)` }} />
      </>
    );
  }
  if (frameId === 'celestial_compass_frame') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}`, borderRadius: 4 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 5, border: `0.75px dashed ${accent}99`, borderRadius: 2 }} />
        {[
          { top: insetPx - 7, left: insetPx - 7 },
          { top: insetPx - 7, right: insetPx - 7 },
          { bottom: insetPx - 7, left: insetPx - 7 },
          { bottom: insetPx - 7, right: insetPx - 7 },
        ].map((pos, idx) => (
          <svg key={idx} viewBox="0 0 24 24" className="absolute w-4 h-4 pointer-events-none" style={pos}>
            <polygon points="12,1 14.5,9.5 23,12 14.5,14.5 12,23 9.5,14.5 1,12 9.5,9.5" fill={accent} stroke={primary} strokeWidth="0.9" />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'manuscript_filigree') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 2, border: `2px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 3, border: `1.2px solid ${accent}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 7, border: `0.6px dotted ${primary}80` }} />
        <div className="absolute pointer-events-none flex justify-center inset-x-0" style={{ top: insetPx - 4 }}>
          <span className="px-2 bg-white text-[10px] leading-none" style={{ color: accent }}>✦ ❖ ✦</span>
        </div>
        <div className="absolute pointer-events-none flex justify-center inset-x-0" style={{ bottom: insetPx - 4 }}>
          <span className="px-2 bg-white text-[10px] leading-none" style={{ color: accent }}>✦ ❖ ✦</span>
        </div>
      </>
    );
  }
  if (frameId === 'swiss_editorial_grid') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, borderTop: `3px solid ${primary}`, borderBottom: `1.5px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ top: insetPx + 6, bottom: insetPx + 6, left: insetPx, width: 1, backgroundColor: `${accent}55` }} />
        <div className="absolute pointer-events-none" style={{ top: insetPx + 6, bottom: insetPx + 6, right: insetPx, width: 1, backgroundColor: `${accent}55` }} />
        <div className="absolute pointer-events-none" style={{ top: insetPx - 1, right: insetPx, width: 38, height: 5, backgroundColor: accent }} />
      </>
    );
  }
  if (frameId === 'emerald_botanical_vine') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.4px solid ${primary}90`, borderRadius: 14 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: `0.8px solid ${accent}80`, borderRadius: 11 }} />
        {[
          { top: insetPx - 5, left: insetPx + 14 },
          { bottom: insetPx - 5, right: insetPx + 14 },
        ].map((pos, idx) => (
          <svg key={idx} viewBox="0 0 34 12" className="absolute w-9 h-3 pointer-events-none bg-white" style={pos}>
            <path d="M2 6 C9 1 17 11 24 6 C27 4 30 5 32 6" fill="none" stroke={accent} strokeWidth="1.5" />
            <circle cx="17" cy="6" r="2" fill={primary} />
          </svg>
        ))}
      </>
    );
  }
  if (frameId === 'gilded_arch_corners') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}`, borderRadius: 20 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 5, border: `1px solid ${accent}bb`, borderRadius: 16 }} />
        <div className="absolute pointer-events-none h-2 w-24 rounded-full" style={{ top: insetPx - 4, left: '50%', transform: 'translateX(-50%)', backgroundColor: accent }} />
        <div className="absolute pointer-events-none h-2 w-24 rounded-full" style={{ bottom: insetPx - 4, left: '50%', transform: 'translateX(-50%)', backgroundColor: accent }} />
      </>
    );
  }
  if (frameId === 'quantum_wave_border') {
    return (
      <>
        <div className="absolute pointer-events-none inset-x-0 top-0 h-2.5" style={{ background: `linear-gradient(90deg, ${primary}, ${accent}, ${primary})` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx, top: insetPx + 4, borderInlineStart: `2px solid ${primary}65`, borderInlineEnd: `2px solid ${accent}65`, borderBottom: `1px solid ${primary}35` }} />
        <div className="absolute pointer-events-none inset-x-0 bottom-0 h-2" style={{ background: `repeating-linear-gradient(90deg, ${primary} 0px, ${primary} 12px, ${accent} 12px, ${accent} 24px)`, opacity: 0.75 }} />
      </>
    );
  }
  if (frameId === 'library_classic_folio') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx - 3, border: `2.5px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 2, border: `0.9px solid ${accent}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 5, border: `0.9px solid ${primary}60` }} />
      </>
    );
  }
  if (frameId === 'prism_diagonal_frame') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}45`, borderRadius: 10 }} />
        <div className="absolute pointer-events-none top-0 start-0 w-24 h-2.5" style={{ background: `linear-gradient(90deg, ${primary}, ${accent})`, borderEndEndRadius: 10 }} />
        <div className="absolute pointer-events-none bottom-0 end-0 w-24 h-2.5" style={{ background: `linear-gradient(90deg, ${accent}, ${primary})`, borderStartStartRadius: 10 }} />
      </>
    );
  }
  if (frameId === 'cobalt_double_ribbon') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `2px solid ${primary}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: `1px solid ${accent}` }} />
        <div className="absolute pointer-events-none inset-x-0 top-0 h-2" style={{ background: `linear-gradient(90deg, ${primary}, #0B4CE6, ${accent})` }} />
      </>
    );
  }
  if (frameId === 'gold_filigree_royal') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.8px solid ${accent}` }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 3, border: `0.8px dashed ${primary}75` }} />
        <div className="absolute pointer-events-none w-3.5 h-3.5 rotate-45 border" style={{ top: insetPx - 5, left: insetPx - 5, backgroundColor: '#fffdf7', borderColor: accent }} />
        <div className="absolute pointer-events-none w-3.5 h-3.5 rotate-45 border" style={{ top: insetPx - 5, right: insetPx - 5, backgroundColor: '#fffdf7', borderColor: accent }} />
        <div className="absolute pointer-events-none w-3.5 h-3.5 rotate-45 border" style={{ bottom: insetPx - 5, left: insetPx - 5, backgroundColor: '#fffdf7', borderColor: accent }} />
        <div className="absolute pointer-events-none w-3.5 h-3.5 rotate-45 border" style={{ bottom: insetPx - 5, right: insetPx - 5, backgroundColor: '#fffdf7', borderColor: accent }} />
      </>
    );
  }
  if (frameId === 'emerald_crest_border') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: '2px solid #047857', borderRadius: 6 }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: '0.8px solid #d4a017', borderRadius: 4 }} />
      </>
    );
  }
  if (frameId === 'crimson_scholar_frame') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, borderTop: '3px solid #9f1239', borderBottom: '3px solid #9f1239', borderInlineStart: '1px solid #9f123945', borderInlineEnd: '1px solid #9f123945' }} />
      </>
    );
  }
  if (frameId === 'nordic_hairline_grid') {
    return (
      <div className="absolute pointer-events-none" style={{ inset: insetPx + 2, border: `0.75px solid ${primary}38`, borderRadius: 12 }} />
    );
  }
  if (frameId === 'editorial_notch_frame') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}80`, clipPath: 'polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px)' }} />
      </>
    );
  }
  if (frameId === 'twin_spine_accent') {
    return (
      <>
        <div className="absolute pointer-events-none inset-y-0 start-0 w-1.5" style={{ backgroundColor: primary }} />
        <div className="absolute pointer-events-none inset-y-0 start-2.5 w-0.5" style={{ backgroundColor: accent }} />
        <div className="absolute pointer-events-none inset-x-0 bottom-0 h-0.5" style={{ backgroundColor: `${primary}35` }} />
      </>
    );
  }
  if (frameId === 'academic_bracket_page') {
    return (
      <>
        <div className="absolute pointer-events-none inset-x-6 top-3 h-3 border-t-2 border-x-2 rounded-t" style={{ borderColor: primary }} />
        <div className="absolute pointer-events-none inset-x-6 bottom-3 h-3 border-b-2 border-x-2 rounded-b" style={{ borderColor: accent }} />
      </>
    );
  }
  if (frameId === 'parchment_vintage_edge') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: '1.5px solid #b4530960', backgroundColor: 'rgba(254,243,199,0.12)' }} />
        <div className="absolute pointer-events-none" style={{ inset: insetPx + 4, border: '0.75px solid #78350f40' }} />
      </>
    );
  }
  if (frameId === 'diagonal_corner_tape') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1px solid ${primary}35` }} />
        <div className="absolute pointer-events-none w-10 h-2.5 rotate-[-45deg]" style={{ top: insetPx + 4, left: insetPx - 8, backgroundColor: `${accent}85` }} />
        <div className="absolute pointer-events-none w-10 h-2.5 rotate-[-45deg]" style={{ bottom: insetPx + 4, right: insetPx - 8, backgroundColor: `${primary}85` }} />
      </>
    );
  }
  if (frameId === 'subtle_dot_border') {
    return (
      <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `2px dotted ${primary}55`, borderRadius: 14 }} />
    );
  }
  if (frameId === 'navy_top_footer_band') {
    return (
      <>
        <div className="absolute pointer-events-none inset-x-0 top-0 h-2.5" style={{ backgroundColor: '#0A2558' }} />
        <div className="absolute pointer-events-none inset-x-0 bottom-0 h-2" style={{ background: `linear-gradient(90deg, #0A2558, ${accent})` }} />
      </>
    );
  }
  if (frameId === 'arch_corner_medallion') {
    return (
      <>
        <div className="absolute pointer-events-none" style={{ inset: insetPx, border: `1.5px solid ${primary}65`, borderRadius: 16 }} />
        <div className="absolute pointer-events-none w-4 h-4 rounded-full border-2" style={{ top: insetPx - 4, left: insetPx - 4, backgroundColor: '#fff', borderColor: accent }} />
        <div className="absolute pointer-events-none w-4 h-4 rounded-full border-2" style={{ top: insetPx - 4, right: insetPx - 4, backgroundColor: '#fff', borderColor: accent }} />
        <div className="absolute pointer-events-none w-4 h-4 rounded-full border-2" style={{ bottom: insetPx - 4, left: insetPx - 4, backgroundColor: '#fff', borderColor: accent }} />
        <div className="absolute pointer-events-none w-4 h-4 rounded-full border-2" style={{ bottom: insetPx - 4, right: insetPx - 4, backgroundColor: '#fff', borderColor: accent }} />
      </>
    );
  }
  if (frameId === 'swiss_column_rail') {
    return (
      <>
        <div className="absolute pointer-events-none inset-y-4 start-3 w-[1.5px]" style={{ backgroundColor: primary }} />
        <div className="absolute pointer-events-none inset-x-3 top-4 h-[1.5px]" style={{ backgroundColor: `${primary}35` }} />
        <div className="absolute pointer-events-none inset-x-3 bottom-4 h-[1.5px]" style={{ backgroundColor: `${accent}60` }} />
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

// ── 20 Artistic Decorative Page Number Badges (Pure Crisp SVG/CSS) ──
export function BookletPageNumberBadge({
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
  if (badgeId === 'laurel_crest') {
    return (
      <div className="relative inline-flex items-center justify-center w-12 h-9 shrink-0">
        <svg viewBox="0 0 48 36" className="absolute inset-0 w-full h-full">
          <path d="M10 30 C4 22 4 12 14 6" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M38 30 C44 22 44 12 34 6" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="7" cy="20" rx="3" ry="1.5" fill={accent} transform="rotate(-65 7 20)" />
          <ellipse cx="41" cy="20" rx="3" ry="1.5" fill={accent} transform="rotate(65 41 20)" />
          <circle cx="24" cy="18" r="11" fill={primary} stroke={accent} strokeWidth="1.5" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-[11px] tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'royal_diamond_seal') {
    return (
      <div className="relative inline-flex items-center justify-center w-10 h-10 shrink-0">
        <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full">
          <polygon points="20,2 38,20 20,38 2,20" fill={primary} stroke={accent} strokeWidth="2" />
          <polygon points="20,6 34,20 20,34 6,20" fill="none" stroke="#ffffff" strokeWidth="0.9" strokeOpacity="0.7" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-[11px] tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'arabesque_rosette') {
    return (
      <div className="relative inline-flex items-center justify-center w-10 h-10 shrink-0">
        <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full">
          <circle cx="20" cy="20" r="14" fill="none" stroke={accent} strokeWidth="1.6" strokeDasharray="3 2" />
          <rect x="9" y="9" width="22" height="22" rx="4" fill={primary} stroke={accent} strokeWidth="1.3" />
          <rect x="9" y="9" width="22" height="22" rx="4" fill={primary} stroke={accent} strokeWidth="1.3" transform="rotate(45 20 20)" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-[11px] tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'open_book_folio') {
    return (
      <div className="relative inline-flex items-center justify-center w-12 h-9 shrink-0">
        <svg viewBox="0 0 48 34" className="absolute inset-0 w-full h-full">
          <path d="M24 8 C18 4 8 4 4 8 V29 C10 25 18 25 24 29 C30 25 38 25 44 29 V8 C40 4 30 4 24 8 Z" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <line x1="24" y1="8" x2="24" y2="29" stroke={accent} strokeWidth="1.8" />
        </svg>
        <span className="relative z-10 font-extrabold text-[10px] tabular-nums -mt-1 px-1 bg-white/90 rounded" style={{ color: primary }}>
          {numOnly}
        </span>
      </div>
    );
  }
  if (badgeId === 'bookmark_dangle') {
    return (
      <div className="relative inline-flex items-center justify-center w-8 h-10 shrink-0">
        <svg viewBox="0 0 32 42" className="absolute inset-0 w-full h-full">
          <path d="M4 2 H28 V39 L16 31 L4 39 Z" fill={primary} stroke={accent} strokeWidth="1.8" />
          <line x1="8" y1="6" x2="24" y2="6" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.2" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-[11px] tabular-nums -mt-2">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'compass_star') {
    return (
      <div className="relative inline-flex items-center justify-center w-10 h-10 shrink-0">
        <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full">
          <polygon points="20,1 24,14 39,20 24,26 20,39 16,26 1,20 16,14" fill={accent} />
          <circle cx="20" cy="20" r="10.5" fill={primary} stroke="#ffffff" strokeWidth="1.2" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-[11px] tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'vintage_scroll') {
    return (
      <div className="relative inline-flex items-center justify-center px-4 py-1 shrink-0">
        <svg viewBox="0 0 68 26" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
          <path d="M6 4 H62 V22 H6 Z" fill="#fffdf7" stroke={primary} strokeWidth="1.6" />
          <rect x="1" y="2" width="6" height="22" rx="3" fill={accent} stroke={primary} strokeWidth="1.2" />
          <rect x="61" y="2" width="6" height="22" rx="3" fill={accent} stroke={primary} strokeWidth="1.2" />
        </svg>
        <span className="relative z-10 font-extrabold text-[11px] tabular-nums" style={{ color: primary }}>{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'swiss_vertical_bar') {
    return (
      <div className="inline-flex items-stretch overflow-hidden rounded border shrink-0 tabular-nums" style={{ borderColor: primary }}>
        <span className="px-2 py-0.5 text-white font-extrabold text-xs flex items-center" style={{ backgroundColor: primary }}>
          {numOnly}
        </span>
        <span className="px-1.5 py-0.5 text-[10px] font-bold flex items-center bg-white" style={{ color: accent }}>
          {totOnly}
        </span>
      </div>
    );
  }
  if (badgeId === 'emerald_leaf_seal') {
    return (
      <div className="relative inline-flex items-center justify-center w-10 h-9 shrink-0">
        <svg viewBox="0 0 40 36" className="absolute inset-0 w-full h-full">
          <path d="M20 3 C31 3 37 11 37 18 C37 26 29 33 20 33 C11 33 3 26 3 18 C3 11 9 3 20 3 Z" fill={primary} stroke={accent} strokeWidth="1.8" />
          <path d="M12 24 C15 16 25 16 28 24" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" />
        </svg>
        <span className="relative z-10 text-white font-extrabold text-[11px] tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'crescent_arch_folio') {
    return (
      <div className="inline-flex items-center justify-center px-3 py-1 rounded-t-2xl border-2 border-b-4 font-extrabold text-[11px] tabular-nums bg-white shrink-0" style={{ borderColor: accent, borderBottomColor: primary, color: primary }}>
        {numOnly} / {totOnly}
      </div>
    );
  }
  if (badgeId === 'ribbon_swallowtail') {
    return (
      <div className="inline-flex items-center justify-center px-4 py-1 text-white font-extrabold text-[11px] tabular-nums shrink-0" style={{ background: `linear-gradient(135deg, ${primary}, ${accent})`, clipPath: 'polygon(0 0, 100% 0, 90% 50%, 100% 100%, 0 100%, 10% 50%)' }}>
        {numOnly}
      </div>
    );
  }
  if (badgeId === 'double_hex_stamp') {
    return (
      <div className="relative inline-flex items-center justify-center w-10 h-9 shrink-0">
        <svg viewBox="0 0 40 36" className="absolute inset-0 w-full h-full">
          <polygon points="10,2 30,2 38,18 30,34 10,34 2,18" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <polygon points="12,5 28,5 34,18 28,31 12,31 6,18" fill={primary} stroke={accent} strokeWidth="1.2" />
        </svg>
        <span className="relative z-10 text-white font-mono font-extrabold text-[10px] tabular-nums">{numOnly}</span>
      </div>
    );
  }
  if (badgeId === 'classic_book_spine_num') {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 border-y-2 font-extrabold text-[11px] tabular-nums shrink-0" style={{ borderColor: primary, color: primary }}>
        <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
        <span>{pageLabel}</span>
        <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
      </div>
    );
  }
  if (badgeId === 'minimal_dot_rule') {
    return (
      <div className="inline-flex items-center gap-2 font-bold text-[11px] tabular-nums shrink-0" style={{ color: primary }}>
        <span className="h-[1px] w-4" style={{ backgroundColor: accent }} />
        <span>{numOnly}</span>
        <span className="h-[1px] w-4" style={{ backgroundColor: accent }} />
      </div>
    );
  }
  if (badgeId === 'cobalt_pill_num') {
    return (
      <span className="inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-black text-white tabular-nums shrink-0 shadow-sm" style={{ background: `linear-gradient(90deg, #0A2558, ${primary})` }}>
        {pageLabel}
      </span>
    );
  }
  if (badgeId === 'gold_diamond_num') {
    return (
      <div className="inline-flex items-center gap-1.5 shrink-0">
        <span className="w-6 h-6 rotate-45 flex items-center justify-center rounded-[3px] border text-[10px] font-black" style={{ borderColor: accent, backgroundColor: '#fffdf5', color: primary }}>
          <span className="-rotate-45 tabular-nums">{numOnly}</span>
        </span>
      </div>
    );
  }
  if (badgeId === 'framed_square_folio') {
    return (
      <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 border-2 font-black text-[11px] tabular-nums shrink-0" style={{ borderColor: primary, outline: `1px solid ${accent}`, outlineOffset: 1, color: primary }}>
        {numOnly}
      </span>
    );
  }
  if (badgeId === 'ribbon_fold_num') {
    return (
      <span className="inline-flex items-center px-3 py-0.5 text-[11px] font-extrabold text-white tabular-nums shrink-0 rounded-s-md" style={{ backgroundColor: primary, borderInlineEnd: `4px solid ${accent}` }}>
        {pageLabel}
      </span>
    );
  }
  if (badgeId === 'circle_accent_ring') {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border-2 font-black text-[10.5px] tabular-nums shrink-0" style={{ borderColor: accent, backgroundColor: '#ffffff', color: primary }}>
        {numOnly}
      </span>
    );
  }
  if (badgeId === 'brackets_modern_num') {
    return (
      <span className="inline-flex items-center gap-1 font-extrabold text-[11px] tabular-nums shrink-0" style={{ color: primary }}>
        <span style={{ color: accent }}>[</span>
        <span>{pageLabel}</span>
        <span style={{ color: accent }}>]</span>
      </span>
    );
  }
  if (badgeId === 'chevron_badge_num') {
    return (
      <span className="inline-flex items-center px-3 py-0.5 text-[11px] font-black text-white tabular-nums shrink-0" style={{ backgroundColor: primary, clipPath: 'polygon(10% 0, 90% 0, 100% 50%, 90% 100%, 10% 100%, 0 50%)' }}>
        {numOnly}
      </span>
    );
  }
  if (badgeId === 'double_rule_center_num') {
    return (
      <div className="inline-flex items-center gap-2 shrink-0">
        <span className="w-6 h-[2px] border-y" style={{ borderColor: accent }} />
        <span className="text-[11px] font-black tabular-nums" style={{ color: primary }}>{pageLabel}</span>
        <span className="w-6 h-[2px] border-y" style={{ borderColor: accent }} />
      </div>
    );
  }
  if (badgeId === 'notch_corner_num') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-black text-white tabular-nums shrink-0" style={{ backgroundColor: primary, clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)' }}>
        {numOnly}
      </span>
    );
  }
  if (badgeId === 'split_slash_folio') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-extrabold tabular-nums shrink-0" style={{ color: primary }}>
        <span style={{ color: accent }}>/</span>
        <span>{numOnly}</span>
        <span style={{ color: accent }}>/</span>
      </span>
    );
  }
  if (badgeId === 'emerald_pill_folio') {
    return (
      <span className="inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-black text-white tabular-nums shrink-0" style={{ backgroundColor: '#047857' }}>
        {pageLabel}
      </span>
    );
  }
  if (badgeId === 'royal_shield_num') {
    return (
      <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-t-md rounded-b-xl border text-[10.5px] font-black text-white tabular-nums shrink-0" style={{ backgroundColor: '#0A2558', borderColor: accent }}>
        {numOnly}
      </span>
    );
  }
  if (badgeId === 'underline_bar_num') {
    return (
      <span className="inline-flex flex-col items-center font-black text-[11px] tabular-nums shrink-0" style={{ color: primary }}>
        <span>{numOnly}</span>
        <span className="w-5 h-1 rounded-full mt-0.5" style={{ backgroundColor: accent }} />
      </span>
    );
  }
  if (badgeId === 'dotted_circle_num') {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border-2 border-dotted font-black text-[10.5px] tabular-nums shrink-0" style={{ borderColor: primary, color: primary }}>
        {numOnly}
      </span>
    );
  }
  return (
    <span className="font-bold tabular-nums shrink-0" style={{ color: primary }}>
      {pageLabel}
    </span>
  );
}

// ── 10 Designer Paragraph & Section Heading Styles (Exported for Visual Gallery) ──
export function BookletHeadingVisual({
  styleId = 'editorial_ribbon',
  title,
  primary,
  accent,
  fontSizePt = 11,
  dir = 'rtl',
  indexLabel,
}: {
  styleId?: BookletHeadingStyleId;
  title: string;
  primary: string;
  accent: string;
  fontSizePt?: number;
  dir?: 'rtl' | 'ltr';
  indexLabel?: string;
}) {
  const fs = `${Math.round(fontSizePt * 1.24)}pt`;
  if (styleId === 'gradient_banner') {
    return (
      <div
        dir={dir}
        className="mb-2.5 px-4 py-2 rounded-lg text-white font-extrabold flex items-center gap-2.5 shadow-xs"
        style={{ background: `linear-gradient(135deg, ${primary} 0%, ${accent} 140%)`, fontSize: fs }}
      >
        <span className="w-2 h-2 rotate-45 bg-white/85 shrink-0" />
        <span className="leading-snug">{title}</span>
      </div>
    );
  }
  if (styleId === 'royal_double_rule') {
    return (
      <div dir={dir} className="mb-3 pt-1 pb-2 text-center relative">
        <div className="flex items-center justify-center gap-2.5 mb-1">
          <span className="h-[1.5px] flex-1" style={{ background: `linear-gradient(to left, ${accent}, transparent)` }} />
          <span className="w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: accent }} />
          <span className="font-extrabold leading-snug px-1" style={{ color: primary, fontSize: fs }}>
            {title}
          </span>
          <span className="w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: accent }} />
          <span className="h-[1.5px] flex-1" style={{ background: `linear-gradient(to right, ${accent}, transparent)` }} />
        </div>
        <div className="h-[3px] border-b border-t mx-auto w-2/3" style={{ borderColor: `${primary}55` }} />
      </div>
    );
  }
  if (styleId === 'numbered_medallion') {
    return (
      <div dir={dir} className="mb-2.5 flex items-center gap-2.5 pb-1.5 border-b" style={{ borderColor: `${primary}30` }}>
        <div className="relative w-7 h-7 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 28 28" className="absolute inset-0 w-full h-full">
            <polygon points="14,1 27,14 14,27 1,14" fill={primary} stroke={accent} strokeWidth="1.5" />
          </svg>
          <span className="relative z-10 text-white font-extrabold text-[10px] tabular-nums">{indexLabel || '◆'}</span>
        </div>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>
          {title}
        </h3>
      </div>
    );
  }
  if (styleId === 'arch_crest') {
    return (
      <div dir={dir} className="mb-2.5 pt-2">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="w-8 h-[2px] rounded-full" style={{ backgroundColor: accent }} />
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primary }} />
        </div>
        <h3
          className="font-extrabold leading-snug pb-1 border-b-2 inline-block pe-4"
          style={{ color: primary, borderColor: accent, fontSize: fs }}
        >
          {title}
        </h3>
      </div>
    );
  }
  if (styleId === 'magazine_kicker') {
    return (
      <div dir={dir} className="mb-2.5 pt-1 border-t-[3px] flex items-center justify-between gap-2" style={{ borderColor: primary }}>
        <h3 className="font-black leading-snug pt-1" style={{ color: primary, fontSize: `${Math.round(fontSizePt * 1.32)}pt` }}>
          {title}
        </h3>
        <span className="w-6 h-1.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: accent }} />
      </div>
    );
  }
  if (styleId === 'bookmark_flag') {
    return (
      <div dir={dir} className="mb-2.5 flex items-center border-b-2" style={{ borderColor: `${primary}35` }}>
        <span
          className="px-3.5 py-1 text-white font-extrabold leading-snug inline-block"
          style={{
            backgroundColor: primary,
            fontSize: fs,
            clipPath: dir === 'rtl' ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 10px 50%)' : 'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)',
          }}
        >
          <span className="pe-1">{title}</span>
        </span>
      </div>
    );
  }
  if (styleId === 'blueprint_spec') {
    return (
      <div
        dir={dir}
        className="mb-2.5 px-3 py-1.5 border flex items-center justify-between gap-2"
        style={{
          borderColor: primary,
          borderInlineStartWidth: 4,
          borderInlineStartColor: accent,
          backgroundColor: `${primary}08`,
          fontSize: fs,
        }}
      >
        <h3 className="font-extrabold leading-snug" style={{ color: primary }}>
          {title}
        </h3>
        <span className="w-2 h-2 border rotate-45 shrink-0" style={{ borderColor: accent }} />
      </div>
    );
  }
  if (styleId === 'shaded_bar') {
    return (
      <div
        dir={dir}
        className="mb-2.5 px-3.5 py-1.5 rounded-md font-extrabold leading-snug"
        style={{
          backgroundColor: `${accent}18`,
          borderInlineStart: `4px solid ${primary}`,
          color: primary,
          fontSize: fs,
        }}
      >
        {title}
      </div>
    );
  }
  if (styleId === 'underline_accent') {
    return (
      <div className="pt-2 pb-1 mb-2 border-b-2" style={{ borderColor: accent }} dir={dir}>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>
          {title}
        </h3>
      </div>
    );
  }
  if (styleId === 'laurel_title_band') {
    return (
      <div dir={dir} className="mb-3 py-1.5 px-4 border-y flex items-center justify-center gap-3 text-center" style={{ borderColor: `${accent}90`, backgroundColor: `${primary}08` }}>
        <span className="text-xs font-bold" style={{ color: accent }}>✦</span>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <span className="text-xs font-bold" style={{ color: accent }}>✦</span>
      </div>
    );
  }
  if (styleId === 'split_number_slab') {
    return (
      <div dir={dir} className="mb-2.5 flex items-stretch overflow-hidden rounded-lg border" style={{ borderColor: `${primary}45` }}>
        <span className="px-3 py-1.5 text-white font-black text-xs flex items-center tabular-nums shrink-0" style={{ backgroundColor: primary }}>
          {indexLabel || '◆'}
        </span>
        <h3 className="flex-1 px-3 py-1.5 font-extrabold leading-snug" style={{ color: primary, backgroundColor: `${accent}12`, fontSize: fs }}>
          {title}
        </h3>
      </div>
    );
  }
  if (styleId === 'corner_tab_heading') {
    return (
      <div dir={dir} className="mb-2.5 flex items-end gap-2 border-b-2 pb-1" style={{ borderColor: primary }}>
        <span className="px-3 py-0.5 rounded-t-md text-white font-extrabold text-xs shrink-0" style={{ backgroundColor: accent }}>
          {indexLabel || '●'}
        </span>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'double_diamond_center') {
    return (
      <div dir={dir} className="mb-3 flex items-center gap-2.5">
        <span className="h-[1.5px] flex-1" style={{ backgroundColor: `${primary}40` }} />
        <span className="w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: primary }} />
        <h3 className="font-extrabold leading-snug px-2 text-center" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <span className="w-2 h-2 rotate-45 shrink-0" style={{ backgroundColor: accent }} />
        <span className="h-[1.5px] flex-1" style={{ backgroundColor: `${primary}40` }} />
      </div>
    );
  }
  if (styleId === 'pill_kicker_modern') {
    return (
      <div dir={dir} className="mb-2.5 space-y-1">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-8 rounded-full" style={{ background: `linear-gradient(90deg, ${primary}, ${accent})` }} />
          <span className="h-1.5 w-2 rounded-full" style={{ backgroundColor: accent }} />
        </div>
        <h3 className="font-black leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'vintage_book_banner') {
    return (
      <div dir={dir} className="mb-3 py-1.5 px-4 border-2 text-center bg-[#fffdf7]" style={{ borderColor: primary, outline: `1px solid ${accent}`, outlineOffset: 2 }}>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'cobalt_side_block') {
    return (
      <div dir={dir} className="mb-3 flex items-stretch overflow-hidden rounded-xl border border-blue-200 bg-[#F4F9FF]">
        <div className="w-3 shrink-0" style={{ background: `linear-gradient(180deg, #0A2558, ${primary})` }} />
        <h3 className="px-3.5 py-2 font-black leading-snug" style={{ color: '#0A2558', fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'gold_underline_title') {
    return (
      <div dir={dir} className="mb-3 pb-1.5 border-b-2" style={{ borderColor: accent }}>
        <h3 className="font-black leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <div className="mt-0.5 h-[1px] w-24" style={{ backgroundColor: primary }} />
      </div>
    );
  }
  if (styleId === 'editorial_number_bar') {
    return (
      <div dir={dir} className="mb-3 flex items-center gap-2.5">
        <span className="inline-block w-2 h-6 rounded-sm" style={{ backgroundColor: accent }} />
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <span className="flex-1 h-[2px] rounded-full" style={{ background: `linear-gradient(90deg, ${primary}60, transparent)` }} />
      </div>
    );
  }
  if (styleId === 'rounded_soft_banner') {
    return (
      <div dir={dir} className="mb-3 rounded-full px-4 py-1.5 border" style={{ backgroundColor: `${primary}10`, borderColor: `${primary}35` }}>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'split_accent_title') {
    return (
      <div dir={dir} className="mb-3 flex items-center justify-between gap-3 border-b-2 pb-1.5" style={{ borderColor: primary }}>
        <h3 className="font-black leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <span className="w-8 h-2 rounded-full shrink-0" style={{ backgroundColor: accent }} />
      </div>
    );
  }
  if (styleId === 'minimal_dot_prefix') {
    return (
      <div dir={dir} className="mb-2.5 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: accent }} />
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'double_frame_plaque') {
    return (
      <div dir={dir} className="mb-3 px-4 py-2 border-2 rounded-lg" style={{ borderColor: primary, outline: `1px solid ${accent}`, outlineOffset: 2, backgroundColor: '#ffffff' }}>
        <h3 className="font-black leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'emerald_ribbon_head') {
    return (
      <div dir={dir} className="mb-3 px-3.5 py-1.5 rounded-lg text-white" style={{ background: 'linear-gradient(90deg, #065f46, #0d9488)' }}>
        <h3 className="font-extrabold leading-snug" style={{ fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  if (styleId === 'tech_bracket_head') {
    return (
      <div dir={dir} className="mb-3 flex items-center gap-2">
        <span className="font-mono font-black text-lg" style={{ color: accent }}>[</span>
        <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <span className="font-mono font-black text-lg" style={{ color: accent }}>]</span>
      </div>
    );
  }
  if (styleId === 'gradient_underline_head') {
    return (
      <div dir={dir} className="mb-3">
        <h3 className="font-black leading-snug pb-1" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <div className="h-1 w-full rounded-full" style={{ background: `linear-gradient(90deg, ${primary}, ${accent}, transparent)` }} />
      </div>
    );
  }
  if (styleId === 'classic_centered_ornate') {
    return (
      <div dir={dir} className="mb-3 flex items-center gap-3 text-center">
        <span className="h-[1px] flex-1" style={{ backgroundColor: `${primary}45` }} />
        <span className="w-2 h-2 rotate-45" style={{ backgroundColor: accent }} />
        <h3 className="font-black leading-snug" style={{ color: primary, fontSize: fs }}>{title}</h3>
        <span className="w-2 h-2 rotate-45" style={{ backgroundColor: accent }} />
        <span className="h-[1px] flex-1" style={{ backgroundColor: `${primary}45` }} />
      </div>
    );
  }
  if (styleId === 'magazine_left_stripe') {
    return (
      <div dir={dir} className="mb-3 border-inline-start ps-3 py-1" style={{ borderInlineStart: `6px solid ${primary}` }}>
        <h3 className="font-black leading-snug" style={{ color: '#0A2558', fontSize: fs }}>{title}</h3>
      </div>
    );
  }
  // editorial_ribbon (default)
  return (
    <div dir={dir} className="mb-2.5 flex items-center gap-2 pb-1.5 border-b" style={{ borderColor: `${primary}28` }}>
      <span className="w-1.5 h-6 rounded-full shrink-0" style={{ background: `linear-gradient(180deg, ${primary}, ${accent})` }} />
      <h3 className="font-extrabold leading-snug" style={{ color: primary, fontSize: fs }}>
        {title}
      </h3>
      <span className="h-[1px] flex-1 opacity-30" style={{ backgroundColor: accent }} />
    </div>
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
    case 'gradient_pill_tab':
      return { border: `1.5px solid ${primary}40`, backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden' };
    case 'notecard_pinned':
      return { border: `1px solid ${accent}66`, borderTop: `3px dashed ${accent}`, backgroundColor: '#fffef8', borderRadius: 8, boxShadow: '0 3px 10px rgba(15,23,42,0.05)' };
    case 'double_side_accent':
      return { borderInlineStart: `4px solid ${primary}`, borderInlineEnd: `2px solid ${accent}`, backgroundColor: tintBg, borderRadius: 4 };
    case 'arched_header_box':
      return { border: `1.5px solid ${primary}60`, borderRadius: '18px 18px 8px 8px', backgroundColor: '#ffffff', overflow: 'hidden' };
    case 'corner_ribbon_box':
      return { border: `1.5px solid ${accent}80`, backgroundColor: '#ffffff', borderRadius: 10, boxShadow: '0 2px 8px rgba(15,23,42,0.04)' };
    case 'dotted_notebook_box':
      return { border: `1px solid ${primary}35`, backgroundColor: '#fcfdff', backgroundImage: `radial-gradient(${primary}26 1px, transparent 1px)`, backgroundSize: '12px 12px', borderRadius: 10 };
    case 'frosted_tint_card':
      return { border: `1px solid ${primary}28`, background: `linear-gradient(135deg, ${tintBg}, #ffffff)`, borderRadius: 12 };
    case 'editorial_quote_frame':
      return { borderTop: `1px solid ${primary}30`, borderBottom: `1px solid ${primary}30`, borderInlineStart: `3px double ${accent}`, backgroundColor: '#fffdf9', borderRadius: 4 };
    case 'side_num_badge':
      return { border: `1px solid ${primary}28`, borderInlineStart: `6px solid ${primary}`, backgroundColor: '#ffffff', borderRadius: '4px 10px 10px 4px', boxShadow: '0 2px 10px rgba(15,23,42,0.04)' };
    case 'soft_gradient_top':
      return { border: `1px solid ${primary}30`, backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden', boxShadow: '0 4px 14px rgba(11,76,230,0.06)' };
    case 'folded_tape_note':
      return { border: `1px solid ${accent}70`, backgroundColor: '#fffdf5', borderRadius: 6, boxShadow: '0 3px 10px rgba(180,83,9,0.08)' };
    case 'editorial_callout_bar':
      return { borderInlineStart: `3px solid ${accent}`, backgroundColor: `${tintBg}`, borderRadius: 6 };
    case 'clean_serif_plaque':
      return { border: `1.5px solid ${primary}`, outline: `1px solid ${primary}35`, outlineOffset: 3, backgroundColor: '#fffefc', borderRadius: 2 };
    case 'dual_corner_marks':
      return { borderTop: `2.5px solid ${primary}`, borderBottom: `2.5px solid ${accent}`, backgroundColor: '#fbfdff', borderRadius: 0 };
    case 'magazine_highlight_box':
      return { border: `1px solid ${primary}20`, background: `linear-gradient(180deg, ${tintBg} 0%, #ffffff 60%)`, borderRadius: 14, boxShadow: '0 6px 18px rgba(10,37,88,0.06)' };
    case 'lined_study_card':
      return { border: `1px solid ${primary}40`, backgroundColor: '#ffffff', backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent 22px, ${primary}14 22px, ${primary}14 23px)`, borderRadius: 8 };
    case 'header_notch_card':
      return { border: `1.5px solid ${primary}55`, backgroundColor: '#ffffff', borderRadius: 10, overflow: 'hidden' };
    case 'minimal_left_dot':
      return { borderBottom: `1px solid ${primary}25`, borderInlineStart: `3px solid ${primary}50`, backgroundColor: 'transparent', borderRadius: 0 };
    case 'cobalt_glass_card':
      return { border: '1px solid #bfdbfe', background: 'linear-gradient(135deg, #f4f9ff 0%, #ffffff 100%)', borderRadius: 14, boxShadow: '0 8px 20px -12px rgba(11,76,230,0.22)' };
    case 'gold_crest_callout':
      return { border: '1.5px solid #d9770680', borderTop: '4px solid #d97706', backgroundColor: '#fffdf5', borderRadius: 8 };
    case 'editorial_stripe_box':
      return { border: `1px solid ${primary}30`, borderInlineStart: `8px solid ${primary}`, background: `linear-gradient(90deg, ${tintBg}, #ffffff 45%)`, borderRadius: 8 };
    case 'dashed_activity_box':
      return { border: `1.8px dashed ${accent}`, backgroundColor: '#fafcff', borderRadius: 12 };
    case 'twin_accent_corners':
      return { borderTop: `2.5px solid ${primary}`, borderBottom: `2.5px solid ${primary}`, borderInlineStart: `2.5px solid ${accent}`, borderInlineEnd: `2.5px solid ${accent}`, backgroundColor: '#ffffff', borderRadius: 10 };
    case 'deep_navy_header_box':
      return { border: '1.5px solid #0A2558', backgroundColor: '#ffffff', borderRadius: 10, overflow: 'hidden', boxShadow: '0 4px 12px rgba(10,37,88,0.08)' };
    case 'emerald_soft_ribbon':
      return { border: '1px solid #a7f3d0', borderInlineStart: '5px solid #059669', backgroundColor: '#f0fdf4', borderRadius: 10 };
    case 'parchment_heritage_box':
      return { border: '1.5px solid #b4530965', backgroundColor: '#fffbf0', borderRadius: 4, outline: '1px solid #b4530925', outlineOffset: 2 };
    case 'tech_bracket_card':
      return { borderInlineStart: `3px solid ${primary}`, borderInlineEnd: `3px solid ${accent}`, backgroundColor: '#f8fafc', borderRadius: 6 };
    case 'split_label_callout':
      return { border: `1px solid ${primary}35`, borderTop: `2px solid ${accent}`, backgroundColor: '#ffffff', borderRadius: 6 };
    case 'soft_shadow_sheet':
      return { border: '1px solid #e2e8f0', backgroundColor: '#ffffff', borderRadius: 16, boxShadow: '0 10px 28px -12px rgba(15,23,42,0.14)' };
    case 'prism_edge_box':
      return { border: `1px solid ${primary}28`, borderTop: `4px solid ${primary}`, background: `linear-gradient(180deg, ${primary}09 0%, #ffffff 30%)`, borderRadius: 12 };
    case 'underline_badge_box':
      return { borderBottom: `2.5px solid ${primary}`, backgroundColor: `${tintBg}`, borderRadius: '8px 8px 0 0' };
    case 'double_border_tint':
      return { border: `3px double ${primary}80`, backgroundColor: `${tintBg}`, borderRadius: 8 };
    case 'minimal_bracket_rule':
      return { borderInlineStart: `2px solid ${accent}`, backgroundColor: 'transparent', borderRadius: 0 };
    case 'notebook_margin_card':
      return { border: '1px solid #cbd5e1', borderInlineStart: '4px double #e11d4880', backgroundColor: '#fffefe', borderRadius: 6 };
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

function renderWritingLines(
  count = 0,
  drawingBoxHeightMm = 0,
  style: BookletBlock['answerSpaceStyle'] = 'lined'
) {
  const heightPx = Math.max(0, Math.min(26, count) * 24);
  return (
    <>
      {count > 0 && style === 'lined' && (
        <div className="mt-2.5 space-y-4">
          {Array.from({ length: Math.min(count, 24) }).map((_, idx) => (
            <div key={idx} className="border-b border-dashed border-slate-300 h-2.5" />
          ))}
        </div>
      )}
      {count > 0 && style === 'grid' && (
        <div
          className="mt-2.5 rounded-md border border-slate-300"
          style={{
            height: `${Math.min(340, heightPx)}px`,
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
      )}
      {count > 0 && style === 'dotted' && (
        <div
          className="mt-2.5 rounded-md border border-slate-300 bg-white"
          style={{
            height: `${Math.min(340, heightPx)}px`,
            backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
      )}
      {count > 0 && style === 'blank_box' && (
        <div
          className="mt-2.5 rounded-md border border-dashed border-slate-300 bg-slate-50/40"
          style={{ height: `${Math.min(340, heightPx)}px` }}
        />
      )}
      {drawingBoxHeightMm > 0 && (
        <div
          className="mt-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/60"
          style={{
            height: `${Math.min(160, drawingBoxHeightMm)}mm`,
            backgroundImage:
              style === 'grid'
                ? 'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)'
                : style === 'blank_box'
                ? 'none'
                : 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: style === 'grid' ? '18px 18px' : '12px 12px',
          }}
        />
      )}
    </>
  );
}

export interface BookletPageInteractiveProps {
  selectedBlockId?: string;
  editingBlockId?: string;
  onSelectBlock?: (chapterId: string, blockId: string) => void;
  onStartEditBlock?: (chapterId: string, blockId: string) => void;
  renderBlockToolbar?: (block: BookletBlock, chapterId: string, idx: number, total: number) => React.ReactNode;
  renderInlineEditor?: (block: BookletBlock, chapterId: string) => React.ReactNode;
  renderInsertSlot?: (chapterId: string, afterBlockId: string | null) => React.ReactNode;
  renderEmptyPage?: (chapterId: string) => React.ReactNode;
  renderPageFooterAction?: (chapterId: string) => React.ReactNode;
  onEditChapterHeader?: (chapterId: string) => void;
  draggingBlockId?: string;
  dragOverBlockId?: string;
  onDragStartBlock?: (chapterId: string, blockId: string) => void;
  onDragOverBlock?: (chapterId: string, blockId: string) => void;
  onDragEndBlock?: () => void;
  onDropOnBlock?: (targetChapterId: string, targetBlockId: string) => void;
  onDropImageFile?: (chapterId: string, file: File) => void;
}

export function BookletBlockView({
  block,
  config,
  questionCounter,
  forceShowTeacherOnly = false,
  chapterDir,
}: {
  block: BookletBlock;
  config: BookletDesignConfig;
  questionCounter?: number;
  forceShowTeacherOnly?: boolean;
  chapterDir?: 'rtl' | 'ltr';
}) {
  const docDir: 'rtl' | 'ltr' = config.contentDir || (config.language === 'ar' ? 'rtl' : 'ltr');
  const dir: 'rtl' | 'ltr' =
    block.dir && block.dir !== 'auto'
      ? block.dir
      : chapterDir || docDir;
  const isAr = dir === 'rtl';
  const meta = BOOKLET_BLOCK_META[block.type];
  const color = block.accentColor || (block.type === 'warning' ? '#b91c1c' : block.type === 'tip_note' ? '#0f766e' : block.type === 'summary' ? '#b45309' : config.primaryColor);
  const accent = block.accentColor || config.accentColor;
  const skin = block.boxStyleOverride || config.boxStyleId;
  const qSkin = block.questionBoxOverride || config.questionBoxStyleId;
  // Never force a default badge ("تعريف" / "شرح") when user explicitly hides it or clears it!
  const badge = block.hideDefaultBadge
    ? (block.badgeText || '').trim()
    : (block.badgeText !== undefined ? block.badgeText.trim() : isAr ? meta.defaultBadgeAr : meta.defaultBadgeEn);
  const effFontPt = block.customFontSizePt || config.fontSizePt;
  const effLineHeight = block.customLineHeight || config.lineHeight;
  const effTextAlign = block.customTextAlign;

  if (block.type === 'page_break') return null;
  if (block.teacherOnly && config.editionMode !== 'teacher' && !forceShowTeacherOnly) return null;

  // Custom wrapper styling applied whenever per-block overrides are customized
  const hasCustomShell =
    block.customBgColor !== undefined ||
    block.customBorderColor !== undefined ||
    block.customBorderStyle !== undefined ||
    block.customBorderWidthPx !== undefined ||
    block.customRadiusPx !== undefined ||
    block.customPaddingPx !== undefined ||
    block.customMarginTopMm !== undefined ||
    block.customMarginBottomMm !== undefined ||
    block.customTextColor !== undefined ||
    block.customShadow !== undefined ||
    block.customTextAlign !== undefined ||
    block.customFontSizePt !== undefined ||
    block.customLineHeight !== undefined ||
    (block.widthPct !== undefined && block.widthPct !== 100) ||
    block.alignSelf !== undefined;

  const wrapCustom = (node: React.ReactNode): React.ReactNode => {
    if (!hasCustomShell) return node;
    const shadowVal =
      block.customShadow === 'soft'
        ? '0 4px 14px rgba(15,23,42,0.08)'
        : block.customShadow === 'crisp'
        ? '3px 3px 0px rgba(15,23,42,0.14)'
        : 'none';
    const bStyle = block.customBorderStyle || (block.customBorderWidthPx ? 'solid' : undefined);
    const widthStyle = block.widthPct && block.widthPct < 100 ? `${block.widthPct}%` : undefined;
    const marginInlineStart =
      block.widthPct && block.widthPct < 100
        ? block.alignSelf === 'center' || block.alignSelf === 'end'
          ? 'auto'
          : undefined
        : undefined;
    const marginInlineEnd =
      block.widthPct && block.widthPct < 100
        ? block.alignSelf === 'center' || block.alignSelf === 'start'
          ? 'auto'
          : undefined
        : undefined;
    return (
      <div
        dir={dir}
        style={{
          width: widthStyle,
          marginInlineStart,
          marginInlineEnd,
          marginTop: block.customMarginTopMm !== undefined ? `${block.customMarginTopMm}mm` : undefined,
          marginBottom: block.customMarginBottomMm !== undefined ? `${block.customMarginBottomMm}mm` : undefined,
          padding: block.customPaddingPx !== undefined ? `${block.customPaddingPx}px` : undefined,
          backgroundColor: block.customBgColor || undefined,
          borderStyle: bStyle,
          borderWidth: bStyle && bStyle !== 'none' ? `${block.customBorderWidthPx ?? 1}px` : bStyle === 'none' ? 0 : undefined,
          borderColor: block.customBorderColor || undefined,
          borderRadius: block.customRadiusPx !== undefined ? `${block.customRadiusPx}px` : undefined,
          color: block.customTextColor || undefined,
          boxShadow: block.customShadow !== undefined ? shadowVal : undefined,
          textAlign: effTextAlign,
          fontSize: block.customFontSizePt !== undefined ? `${block.customFontSizePt}pt` : undefined,
          lineHeight: block.customLineHeight !== undefined ? block.customLineHeight : undefined,
        }}
      >
        {node}
      </div>
    );
  };

  // Frameless "write directly on page" rendering mode for ANY explanation/intro/conclusion/question!
  const framelessEligible =
    block.frameless &&
    (block.type === 'text' ||
      block.type === 'definition' ||
      block.type === 'tip_note' ||
      block.type === 'warning' ||
      block.type === 'summary' ||
      block.type === 'quote_verse' ||
      block.type === 'worked_example' ||
      block.type === 'quick_exercise' ||
      block.type === 'grammar_rule' ||
      block.type === 'solved_qa_pair' ||
      block.type === 'question_item');

  if (framelessEligible) {
    const letters = isAr ? ['أ', 'ب', 'ج', 'د', 'هـ', 'و'] : ['A', 'B', 'C', 'D', 'E', 'F'];
    return wrapCustom(
      <div
        className="mb-3"
        dir={dir}
        style={{
          fontSize: `${effFontPt}pt`,
          lineHeight: effLineHeight,
          textAlign: effTextAlign,
          color: block.customTextColor || undefined,
        }}
      >
        {(block.title || block.type === 'question_item') && (
          <div className="font-extrabold mb-1 flex items-center justify-between gap-2" style={{ color }}>
            <span>
              {block.type === 'question_item' && questionCounter ? `${isAr ? 'س' : 'Q'}${questionCounter}. ` : ''}
              {block.title || (block.roleTag === 'intro' ? (isAr ? 'مقدمة' : 'Introduction') : block.roleTag === 'conclusion' ? (isAr ? 'خاتمة' : 'Conclusion') : '')}
            </span>
            {block.type === 'question_item' && block.questionMarks ? (
              <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                ({block.questionMarks} {isAr ? 'درجة' : 'marks'})
              </span>
            ) : null}
          </div>
        )}
        <SafeRichContent html={block.qaQuestionHtml || block.bodyHtml} dir={dir} />
        {block.type === 'question_item' && block.questionOptions && block.questionOptions.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
            {block.questionOptions.map((opt, idx) => (
              <div key={opt.id || idx} className="flex items-start gap-2 text-[0.95em]">
                <span className="font-bold shrink-0" style={{ color: accent }}>
                  ({letters[idx] || idx + 1})
                </span>
                <span className="flex-1 min-w-0">
                  <SafeRichContent html={opt.textHtml} dir={dir} />
                </span>
                {config.editionMode === 'teacher' && opt.isCorrect && (
                  <span className="text-[10px] font-extrabold text-emerald-700 shrink-0">✓</span>
                )}
              </div>
            ))}
          </div>
        )}
        {block.writingLines && block.writingLines > 0
          ? renderWritingLines(block.writingLines, block.drawingBoxHeightMm || 0, block.answerSpaceStyle || 'lined')
          : null}
        {(block.qaAnswerHtml || block.solutionHtml) &&
          (config.editionMode === 'teacher' || block.type === 'worked_example' || block.type === 'solved_qa_pair') && (
            <div className="mt-2 pt-1.5 border-t border-dashed border-slate-300 text-[0.92em]">
              <span className="font-bold me-1.5" style={{ color: '#0f766e' }}>
                {isAr ? 'الإجابة:' : 'Answer:'}
              </span>
              <SafeRichContent html={block.qaAnswerHtml || block.solutionHtml || ''} dir={dir} />
            </div>
          )}
      </div>
    );
  }

  if (block.type === 'heading') {
    return wrapCustom(
      <BookletHeadingVisual
        styleId={config.headingStyleId || 'editorial_ribbon'}
        title={block.title || ''}
        primary={color}
        accent={accent}
        fontSizePt={effFontPt}
        dir={dir}
        indexLabel={block.badgeText}
      />
    );
  }

  if (block.type === 'text') {
    const layout = block.imageTextLayout || 'top';
    const hasVisual = isSafeImgUrl(block.imageUrl) || Boolean(block.diagram);
    if (hasVisual) {
      const imgPct = Math.max(15, Math.min(100, block.imageScalePct || 40));
      const offX = block.imageOffsetX || 0;
      const offY = block.imageOffsetY || 0;
      const bStyle = block.imageBorderStyle || 'hairline';
      const imgRadius = block.imageRadiusPx ?? 8;
      const borderClass =
        bStyle === 'none'
          ? ''
          : bStyle === 'framed'
          ? 'border-2 border-slate-400 bg-white p-1.5'
          : bStyle === 'shadow'
          ? 'border border-slate-200 bg-white p-1.5 shadow-lg'
          : bStyle === 'rounded_card'
          ? 'border border-blue-200 bg-[#F5F9FF] p-2 shadow-sm'
          : 'border border-slate-200 bg-white p-1 shadow-xs';
      const alignStyle: React.CSSProperties =
        block.imageAlign === 'start'
          ? { marginInlineEnd: 'auto', marginInlineStart: 0 }
          : block.imageAlign === 'end'
          ? { marginInlineStart: 'auto', marginInlineEnd: 0 }
          : { marginInline: 'auto' };
      const isFloatRight = layout === 'wrap_right';
      const isFloatLeft = layout === 'wrap_left';
      const isInlineSide = layout === 'inline_start' || layout === 'inline_end';
      const visualEl = (
        <figure
          className={
            isFloatRight
              ? `float-right ml-4 mb-2 overflow-hidden ${borderClass}`
              : isFloatLeft
              ? `float-left mr-4 mb-2 overflow-hidden ${borderClass}`
              : `overflow-hidden ${borderClass}`
          }
          style={{
            borderRadius: imgRadius,
            width: isFloatRight || isFloatLeft ? `${Math.min(65, imgPct)}%` : isInlineSide ? '100%' : `${imgPct}%`,
            transform: offX || offY ? `translate(${offX}px, ${offY}px)` : undefined,
            ...(!isFloatRight && !isFloatLeft && !isInlineSide ? alignStyle : {}),
          }}
        >
          {block.diagram ? (
            renderDiagram(block)
          ) : (
            <img
              src={block.imageUrl}
              alt={block.imageCaption || block.title || 'Figure'}
              referrerPolicy="no-referrer"
              style={{ borderRadius: Math.max(0, imgRadius - 3) }}
              className="w-full h-auto object-contain max-h-96"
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
          className={`mb-3.5 ${layout === 'magazine_card' ? 'p-3.5 rounded-xl border border-slate-200 bg-slate-50/60' : ''}`}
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
          ) : isInlineSide ? (
            <div className="flex flex-col sm:flex-row gap-3.5 items-start">
              {layout === 'inline_start' && (
                <div className="shrink-0" style={{ width: `${Math.max(18, Math.min(62, imgPct))}%` }}>
                  {visualEl}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <SafeRichContent html={block.bodyHtml} dir={dir} />
              </div>
              {layout === 'inline_end' && (
                <div className="shrink-0" style={{ width: `${Math.max(18, Math.min(62, imgPct))}%` }}>
                  {visualEl}
                </div>
              )}
            </div>
          ) : layout === 'bottom' ? (
            <div className="space-y-2.5">
              <SafeRichContent html={block.bodyHtml} dir={dir} />
              {visualEl}
            </div>
          ) : (
            <div className="clearfix space-y-2">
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
    const isTeacher = config.editionMode === 'teacher';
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
        {isTeacher ? (
          <div className="flex items-start gap-2.5 p-3 bg-emerald-50/60">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md font-extrabold text-xs text-white shrink-0 mt-0.5 bg-emerald-700">
              {isAr ? 'ج' : 'A'}
            </span>
            <div className="flex-1 min-w-0 text-slate-900">
              <SafeRichContent html={block.qaAnswerHtml || block.solutionHtml || ''} dir={dir} />
            </div>
          </div>
        ) : (
          <div className="p-3 bg-white">
            <div className="text-[10px] font-bold text-slate-400 mb-1">
              {isAr ? 'مساحة إجابة الطالب:' : 'Student Answer Space:'}
            </div>
            {renderWritingLines(Math.max(2, block.writingLines || 2), block.drawingBoxHeightMm || 0, block.answerSpaceStyle || 'lined')}
          </div>
        )}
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

  // Flexible Arbitrary Blank / Draft / Lined / Grid / Cornell / Custom Uploaded Image Sheet
  if (block.type === 'blank_page') {
    const surface = block.pageSurface || 'lined';
    const gapPx = Math.max(18, Math.round((block.lineSpacingMm || 8) * 3.1));
    const surfaceStyle: React.CSSProperties =
      surface === 'lined'
        ? {
            backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent ${gapPx - 1}px, rgba(148,163,184,0.55) ${gapPx - 1}px, rgba(148,163,184,0.55) ${gapPx}px)`,
          }
        : surface === 'grid_graph'
        ? {
            backgroundImage:
              `linear-gradient(to right, rgba(100,116,139,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.28) 1px, transparent 1px)`,
            backgroundSize: `${Math.max(14, Math.round(gapPx * 0.85))}px ${Math.max(14, Math.round(gapPx * 0.85))}px`,
          }
        : surface === 'dot_grid'
        ? {
            backgroundImage: `radial-gradient(rgba(100,116,139,0.5) 1.2px, transparent 1.2px)`,
            backgroundSize: `${Math.max(14, Math.round(gapPx * 0.85))}px ${Math.max(14, Math.round(gapPx * 0.85))}px`,
          }
        : {};

    if (surface === 'custom_image' && isSafeImgUrl(block.imageUrl)) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center overflow-hidden">
          <img
            src={block.imageUrl}
            alt={block.imageCaption || block.title || 'Custom sheet'}
            referrerPolicy="no-referrer"
            className={`w-full flex-1 min-h-0 ${block.fullPageFit === 'cover' ? 'object-cover' : 'object-contain'}`}
          />
          {block.imageCaption && !block.hideHeaderFooterOnPage && (
            <div className="pt-2 text-center text-xs text-slate-500">{block.imageCaption}</div>
          )}
        </div>
      );
    }

    return (
      <div className="w-full h-full flex-1 min-h-0 flex flex-col gap-3" dir={dir}>
        {(block.title || surface === 'draft_workspace' || surface === 'cornell_notes') && (
          <div
            className="pb-2 border-b flex items-center justify-between gap-3 shrink-0"
            style={{ borderColor: `${color}55` }}
          >
            <div className="font-extrabold text-sm" style={{ color }}>
              {block.title || (isAr ? 'صفحة مسودة وملاحظات' : 'Draft & Notes Sheet')}
            </div>
            {surface === 'draft_workspace' && (
              <div className="text-[11px] text-slate-400 font-mono">
                {isAr ? 'التاريخ: ____ / ____ / ______' : 'Date: ____ / ____ / ______'}
              </div>
            )}
          </div>
        )}
        {block.bodyHtml && (
          <div className="shrink-0 text-slate-700" style={{ fontSize: `${config.fontSizePt}pt` }}>
            <SafeRichContent html={block.bodyHtml} dir={dir} />
          </div>
        )}

        {surface === 'cornell_notes' ? (
          <div className="flex-1 min-h-0 flex flex-col gap-2">
            <div className="flex-1 min-h-0 grid grid-cols-12 border rounded-lg overflow-hidden" style={{ borderColor: `${color}50` }}>
              <div
                className="col-span-4 p-2 border-e text-[11px] font-bold"
                style={{ borderColor: `${color}40`, backgroundColor: `${color}08`, color }}
              >
                {isAr ? 'الأفكار / الأسئلة المفتاحية' : 'Cues / Key Questions'}
              </div>
              <div
                className="col-span-8 p-2"
                style={{
                  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent ${gapPx - 1}px, rgba(148,163,184,0.45) ${gapPx - 1}px, rgba(148,163,184,0.45) ${gapPx}px)`,
                }}
              />
            </div>
            <div
              className="h-28 shrink-0 rounded-lg border p-2 text-[11px] font-bold"
              style={{ borderColor: `${color}50`, backgroundColor: `${accent}08`, color }}
            >
              {isAr ? 'الخلاصة النهائية للصفحة:' : 'Page Summary:'}
            </div>
          </div>
        ) : (
          <div
            className={`flex-1 min-h-0 w-full rounded-md ${
              surface === 'draft_workspace'
                ? 'border border-dashed border-slate-300 bg-slate-50/35'
                : surface === 'grid_graph'
                ? 'border border-slate-300/80'
                : ''
            }`}
            style={surfaceStyle}
          />
        )}
      </div>
    );
  }

  // ── Stage 3 Specialized Creative Blocks ──
  if (block.type === 'poetry_verses') {
    const lines = block.poetryLines || [];
    return (
      <div
        className="mb-4 p-4 rounded-xl border break-inside-avoid relative bg-white"
        dir={dir}
        style={{ borderColor: `${color}45`, backgroundColor: `${config.tintBg}99` }}
      >
        <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b" style={{ borderColor: `${accent}55` }}>
          <div className="flex items-center gap-2">
            {badge && <span className="text-[10px] font-extrabold px-2 py-0.5 rounded text-white" style={{ backgroundColor: accent }}>{badge}</span>}
            {block.title && <h4 className="font-extrabold text-sm" style={{ color }}>{block.title}</h4>}
          </div>
          {block.attribution && <span className="text-xs font-semibold text-slate-500">{block.attribution}</span>}
        </div>
        <div className="space-y-3" style={{ fontFamily: '"Amiri", Georgia, serif', fontSize: `${config.fontSizePt + 1}pt` }}>
          {lines.map((pl, idx) => (
            <div key={idx} className="space-y-0.5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
                <span className="font-bold text-slate-900">{pl.right}</span>
                <span className="text-xs opacity-60" style={{ color: accent }}>✦</span>
                <span className="font-bold text-slate-900">{pl.left}</span>
              </div>
              {pl.note && (
                <div className="text-[10px] text-center text-slate-500 font-sans">
                  {pl.note}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'dialogue_bubbles') {
    const lines = block.dialogueLines || [];
    return (
      <div
        className="mb-4 p-4 rounded-xl border border-slate-200 bg-white break-inside-avoid space-y-2.5"
        dir={dir}
        style={{ fontSize: `${config.fontSizePt}pt` }}
      >
        {(block.title || badge) && (
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
            {badge && <span className="text-[10px] font-extrabold px-2 py-0.5 rounded text-white" style={{ backgroundColor: color }}>{badge}</span>}
            {block.title && <h4 className="font-extrabold text-sm" style={{ color }}>{block.title}</h4>}
          </div>
        )}
        <div className="space-y-2">
          {lines.map((dl, idx) => {
            const isEnd = dl.side === 'end';
            return (
              <div key={idx} className={`flex flex-col ${isEnd ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] font-bold text-slate-500 mb-0.5 px-1">{dl.speaker}</span>
                <div
                  className="max-w-[82%] px-3.5 py-2 rounded-2xl border"
                  style={{
                    backgroundColor: isEnd ? `${accent}14` : `${color}10`,
                    borderColor: isEnd ? `${accent}45` : `${color}35`,
                  }}
                >
                  <div className="font-semibold text-slate-900 leading-snug">{dl.text}</div>
                  {dl.translation && (
                    <div className="text-[10px] text-slate-500 mt-1 border-t border-slate-200/70 pt-0.5">
                      {dl.translation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (block.type === 'timeline_flow') {
    const events = block.timelineEvents || [];
    return (
      <div className="mb-4 p-4 rounded-xl border border-slate-200 bg-white break-inside-avoid" dir={dir}>
        {(block.title || badge) && (
          <div className="flex items-center gap-2 pb-2 mb-3 border-b border-slate-200">
            {badge && <span className="text-[10px] font-extrabold px-2 py-0.5 rounded text-white" style={{ backgroundColor: color }}>{badge}</span>}
            {block.title && <h4 className="font-extrabold text-sm" style={{ color }}>{block.title}</h4>}
          </div>
        )}
        <div className="relative space-y-3 ps-5">
          <div className="absolute top-1 bottom-1 start-1.5 w-0.5" style={{ backgroundColor: `${color}45` }} />
          {events.map((ev, idx) => (
            <div key={idx} className="relative flex items-start gap-3">
              <span
                className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs shrink-0 absolute -start-[18px] top-1"
                style={{ backgroundColor: idx % 2 === 0 ? color : accent }}
              />
              <div className="flex-1 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono font-extrabold tabular-nums" style={{ color: accent }}>
                    {ev.date}
                  </span>
                  <span className="text-xs font-extrabold text-slate-900">{ev.title}</span>
                </div>
                {ev.detail && <p className="text-xs text-slate-600 mt-0.5 leading-snug">{ev.detail}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'math_steps') {
    const rows = block.mathStepRows || [];
    return (
      <div className="mb-4 rounded-xl border overflow-hidden break-inside-avoid bg-white" dir={dir} style={{ borderColor: `${color}40` }}>
        <div className="px-3.5 py-2 flex items-center gap-2 text-white text-xs font-extrabold" style={{ backgroundColor: color }}>
          {badge && <span className="px-1.5 py-0.5 rounded bg-white/20 text-[10px]">{badge}</span>}
          <span>{block.title || (isAr ? 'خطوات الحل المتراصة' : 'Aligned Steps')}</span>
        </div>
        <div className="divide-y divide-slate-200/80">
          {rows.map((ms, idx) => (
            <div key={idx} className="grid grid-cols-[1.3fr_1fr] items-center gap-3 px-3.5 py-2">
              <div className="font-mono font-bold text-slate-900 text-sm overflow-x-auto" dir="ltr">
                {ms.expr}
              </div>
              <div className="text-xs text-slate-600 border-s border-slate-200 ps-3">
                {ms.reason || ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'handwriting_trace') {
    const items = block.traceItems || [];
    return (
      <div className="mb-4 p-4 rounded-xl border border-slate-300 bg-white break-inside-avoid space-y-3" dir={dir}>
        <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
          {badge && <span className="text-[10px] font-extrabold px-2 py-0.5 rounded text-white" style={{ backgroundColor: accent }}>{badge}</span>}
          {block.title && <h4 className="font-extrabold text-sm" style={{ color }}>{block.title}</h4>}
        </div>
        {items.map((tr, idx) => {
          const reps = Math.max(1, Math.min(6, tr.repeats || 3));
          return (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold" style={{ color }}>{tr.text}</span>
                {tr.phonetic && <span className="font-mono text-[11px] text-slate-500" dir="ltr">{tr.phonetic}</span>}
              </div>
              {Array.from({ length: reps }).map((_, ri) => (
                <div
                  key={ri}
                  className="h-9 flex items-center px-3 border-b-2 border-t border-slate-300 relative"
                  style={{
                    backgroundImage: 'linear-gradient(to bottom, transparent 48%, rgba(148,163,184,0.45) 48%, rgba(148,163,184,0.45) 52%, transparent 52%)',
                  }}
                >
                  <span
                    className="font-bold text-xl tracking-wide select-none"
                    style={{
                      color: ri === 0 ? 'rgba(15,23,42,0.75)' : 'rgba(100,116,139,0.28)',
                      WebkitTextStroke: ri > 0 ? '0.6px rgba(71,85,105,0.45)' : undefined,
                    }}
                  >
                    {tr.text}
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    );
  }

  if (block.type === 'qr_media_card') {
    const kindLabel =
      block.qrKind === 'audio' ? (isAr ? 'مقطع صوتي' : 'Audio Track') :
      block.qrKind === 'worksheet' ? (isAr ? 'ملف تدريبات' : 'Worksheet') :
      block.qrKind === 'link' ? (isAr ? 'مرجع إلكتروني' : 'Web Reference') :
      (isAr ? 'شرح فيديو' : 'Video Lesson');
    return (
      <div
        className="mb-3.5 p-3.5 rounded-xl border flex items-center justify-between gap-4 break-inside-avoid"
        dir={dir}
        style={{ borderColor: `${color}40`, backgroundColor: `${color}08` }}
      >
        <div className="space-y-1 flex-1 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wide" style={{ color: accent }}>
            {kindLabel} · QR
          </div>
          {block.title && <div className="text-sm font-extrabold" style={{ color }}>{block.title}</div>}
          {block.qrLabel && <p className="text-xs text-slate-600 leading-snug">{block.qrLabel}</p>}
          {block.qrUrl && <div className="text-[10px] font-mono text-slate-500 truncate" dir="ltr">{block.qrUrl}</div>}
        </div>
        <div className="shrink-0 p-1.5 rounded-lg bg-white border border-slate-200">
          <BookletQrBadge value={block.qrUrl || 'https://example.com'} size={74} />
        </div>
      </div>
    );
  }

  if (block.type === 'labeled_diagram') {
    const pins = block.pins || [];
    return (
      <div className="mb-4 p-3.5 rounded-xl border border-slate-200 bg-white break-inside-avoid space-y-3" dir={dir}>
        {(block.title || badge) && (
          <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
            {badge && <span className="text-[10px] font-extrabold px-2 py-0.5 rounded text-white" style={{ backgroundColor: color }}>{badge}</span>}
            {block.title && <h4 className="font-extrabold text-sm" style={{ color }}>{block.title}</h4>}
          </div>
        )}
        <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 min-h-[160px] flex items-center justify-center">
          {isSafeImgUrl(block.imageUrl) ? (
            <img src={block.imageUrl} alt={block.title || 'Diagram'} referrerPolicy="no-referrer" className="w-full max-h-[260px] object-contain" />
          ) : (
            <div className="text-xs text-slate-400 p-8 text-center">
              {isAr ? 'ارفع صورة المخطط من لوحة الخصائص لظهور الدبابيس عليها' : 'Upload diagram image in inspector to display pins'}
            </div>
          )}
          {pins.map((pin, idx) => (
            <span
              key={idx}
              className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full text-white text-[11px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white tabular-nums"
              style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%`, backgroundColor: idx % 2 === 0 ? color : accent }}
            >
              {pin.num}
            </span>
          ))}
        </div>
        {pins.length > 0 && (
          <div className="grid grid-cols-2 gap-2 text-xs">
            {pins.map((pin, idx) => (
              <div key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                <span
                  className="w-5 h-5 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums mt-0.5"
                  style={{ backgroundColor: idx % 2 === 0 ? color : accent }}
                >
                  {pin.num}
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-slate-900">{pin.label}</div>
                  {pin.detail && <div className="text-[11px] text-slate-600 leading-snug">{pin.detail}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
        {block.imageCaption && <div className="text-[11px] text-center text-slate-500">{block.imageCaption}</div>}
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
        : qSkin === 'q_master_gold_ribbon'
        ? { border: `1.5px solid ${accent}85`, borderTop: `4px solid ${color}`, borderRadius: 8, padding: 14, backgroundColor: '#fffdf7', boxShadow: '0 3px 10px rgba(15,23,42,0.05)' }
        : qSkin === 'q_editorial_drop_index'
        ? { borderTop: `2px solid ${color}`, borderBottom: `1px solid #e2e8f0`, padding: '12px 6px', backgroundColor: 'transparent' }
        : qSkin === 'q_exam_bubble_row'
        ? { border: `1.5px solid ${color}60`, borderRadius: 8, padding: 12, backgroundColor: '#ffffff' }
        : qSkin === 'q_split_side_marks'
        ? { border: `1.5px solid ${color}50`, borderRadius: 8, overflow: 'hidden', backgroundColor: '#ffffff' }
        : qSkin === 'q_blueprint_spec_box'
        ? { border: `1.5px solid ${color}`, outline: `1px dashed ${accent}80`, outlineOffset: 2, borderRadius: 2, padding: 12, backgroundColor: '#f8fbff' }
        : qSkin === 'q_luxury_double_crest'
        ? { border: `3px double ${color}`, borderRadius: 10, padding: 14, backgroundColor: config.tintBg }
        : qSkin === 'q_emerald_check_strip'
        ? { border: `1px solid #cbd5e1`, borderInlineStart: `5px solid ${accent}`, borderRadius: 8, padding: 12, backgroundColor: '#f9fffc' }
        : qSkin === 'q_royal_badge_header'
        ? { border: `1.5px solid ${color}55`, borderRadius: 10, overflow: 'hidden', backgroundColor: '#ffffff' }
        : qSkin === 'q_english_worksheet_bar'
        ? { border: `1.5px solid ${color}40`, borderTop: `4px solid ${color}`, borderRadius: 8, padding: 12, backgroundColor: '#fbfdff' }
        : qSkin === 'q_arabic_calligraphy_idx'
        ? { border: `1.5px solid ${accent}80`, outline: `1px solid ${color}35`, outlineOffset: 2, borderRadius: 6, padding: 12, backgroundColor: '#fffdf8' }
        : qSkin === 'q_shaded_number_col'
        ? { border: `1px solid ${color}35`, borderRadius: 8, overflow: 'hidden', backgroundColor: '#ffffff' }
        : qSkin === 'q_compact_pill_free'
        ? { borderBottom: `1.5px dashed ${color}45`, paddingBottom: 10, backgroundColor: 'transparent' }
        : qSkin === 'q_modern_pill_index'
        ? { border: `1.5px solid ${color}35`, borderRadius: 14, padding: 13, backgroundColor: '#ffffff', boxShadow: '0 3px 12px rgba(10,37,88,0.05)' }
        : qSkin === 'q_clean_accent_top'
        ? { borderTop: `3.5px solid ${color}`, borderBottom: `1px solid ${color}20`, padding: '12px 6px', backgroundColor: '#ffffff' }
        : qSkin === 'q_dotted_answer_box'
        ? { border: `1.8px dotted ${color}80`, borderRadius: 10, padding: 12, backgroundColor: '#fafcff' }
        : qSkin === 'q_side_star_difficulty'
        ? { border: `1.5px solid ${accent}90`, borderInlineStart: `6px solid ${accent}`, borderRadius: 8, padding: 12, backgroundColor: '#fffdf7' }
        : qSkin === 'q_notebook_ruled_card'
        ? { border: `1px solid ${color}40`, borderRadius: 8, padding: 12, backgroundColor: '#ffffff', backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent 22px, ${color}12 22px, ${color}12 23px)` }
        : qSkin === 'q_royal_ribbon_crest'
        ? { border: `2px solid ${color}`, outline: `1px solid ${accent}`, outlineOffset: 2, borderRadius: 8, padding: 13, backgroundColor: config.tintBg }
        : qSkin === 'q_exam_grid_header'
        ? { border: `1.5px solid ${color}`, borderRadius: 4, overflow: 'hidden', backgroundColor: '#ffffff' }
        : qSkin === 'q_minimal_arabic_paren'
        ? { borderBottom: `1px solid #cbd5e1`, padding: '8px 4px', backgroundColor: 'transparent' }
        : qSkin === 'q_split_marks_badge'
        ? { border: `1px solid ${color}40`, borderInlineEnd: `5px solid ${color}`, borderRadius: 8, padding: 12, backgroundColor: '#ffffff' }
        : qSkin === 'q_soft_card_elevated'
        ? { border: `1px solid #e2e8f0`, borderRadius: 12, padding: 13, backgroundColor: '#ffffff', boxShadow: '0 6px 18px rgba(15,23,42,0.06)' }
        : qSkin === 'q_cobalt_index_bar'
        ? { border: '1px solid #bfdbfe', borderInlineStart: '6px solid #0B4CE6', borderRadius: 10, padding: 13, backgroundColor: '#f8fbff' }
        : qSkin === 'q_gold_exam_crest'
        ? { border: '1.5px solid #d97706', outline: '1px solid #f59e0b55', outlineOffset: 2, borderRadius: 8, padding: 13, backgroundColor: '#fffdf5' }
        : qSkin === 'q_dashed_worksheet_pro'
        ? { border: `1.8px dashed ${color}75`, borderRadius: 12, padding: 12, backgroundColor: '#fafcff' }
        : qSkin === 'q_twin_corner_marks'
        ? { borderTop: `2.5px solid ${color}`, borderBottom: `2.5px solid ${accent}`, padding: '12px 10px', backgroundColor: '#ffffff' }
        : qSkin === 'q_floating_badge_top'
        ? { border: `1.5px solid ${color}40`, borderTop: `4px solid ${color}`, borderRadius: 12, padding: 13, backgroundColor: '#ffffff' }
        : qSkin === 'q_striped_side_rail'
        ? { border: `1px solid ${color}30`, borderInlineStart: `7px solid ${accent}`, borderRadius: 8, padding: 12, background: `linear-gradient(90deg, ${config.tintBg}, #ffffff 35%)` }
        : qSkin === 'q_parchment_classic'
        ? { border: '1.5px solid #b4530965', borderRadius: 6, padding: 13, backgroundColor: '#fffbf0' }
        : qSkin === 'q_university_clean_num'
        ? { borderBottom: `1px solid ${color}30`, padding: '10px 4px', backgroundColor: 'transparent' }
        : qSkin === 'q_emerald_banner_q'
        ? { border: '1.5px solid #10b98165', borderTop: '4px solid #047857', borderRadius: 10, padding: 12, backgroundColor: '#f0fdf4' }
        : qSkin === 'q_crimson_challenge_q'
        ? { border: '1.5px solid #e11d4865', borderInlineStart: '6px solid #be123c', borderRadius: 10, padding: 12, backgroundColor: '#fff1f2' }
        : qSkin === 'q_indigo_grid_box'
        ? { border: '1px solid #818cf880', borderRadius: 10, padding: 12, backgroundColor: '#ffffff', backgroundImage: 'linear-gradient(#6366f112 1px, transparent 1px), linear-gradient(90deg, #6366f112 1px, transparent 1px)', backgroundSize: '14px 14px' }
        : qSkin === 'q_soft_tint_rounded'
        ? { border: `1px solid ${color}25`, borderRadius: 16, padding: 13, backgroundColor: config.tintBg }
        : qSkin === 'q_double_bottom_rule'
        ? { borderBottom: `3px double ${color}`, padding: '10px 4px', backgroundColor: 'transparent' }
        : qSkin === 'q_tech_notch_card'
        ? { border: `1.5px solid ${color}60`, borderRadius: 4, padding: 12, backgroundColor: '#f8fafc' }
        : qSkin === 'q_open_left_index'
        ? { borderInlineStart: `3px solid ${color}`, padding: '8px 12px', backgroundColor: 'transparent' }
        : qSkin === 'q_shadow_stack_card'
        ? { border: `1px solid ${color}35`, borderRadius: 12, padding: 13, backgroundColor: '#ffffff', boxShadow: `4px 4px 0 ${color}18` }
        : { border: `1px solid ${config.primaryColor}35`, borderRadius: 8, padding: 12, backgroundColor: '#ffffff' };

    const innerBody = (
      <>
        <SafeRichContent html={block.bodyHtml} dir={dir} />
        {block.diagram && renderDiagram(block)}
        {block.questionOptions && block.questionOptions.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
            {block.questionOptions.map((opt, idx) => {
              const highlightAns = config.editionMode === 'teacher' && opt.isCorrect;
              return (
                <div
                  key={opt.id || idx}
                  className={`flex items-baseline gap-1.5 leading-snug ${highlightAns ? 'px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-300' : ''}`}
                >
                  {qSkin === 'q_exam_bubble_row' ? (
                    <span
                      className="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 text-[10px] font-extrabold shrink-0"
                      style={{
                        borderColor: highlightAns ? '#059669' : color,
                        backgroundColor: highlightAns ? '#059669' : undefined,
                        color: highlightAns ? '#ffffff' : color,
                      }}
                    >
                      {isAr ? ['أ', 'ب', 'ج', 'د', 'هـ'][idx] || idx + 1 : ['A', 'B', 'C', 'D', 'E'][idx] || idx + 1}
                    </span>
                  ) : (
                    <span className="font-bold shrink-0 leading-snug" style={{ color: highlightAns ? '#059669' : color }}>
                      ({isAr ? ['أ', 'ب', 'ج', 'د', 'هـ'][idx] || idx + 1 : ['A', 'B', 'C', 'D', 'E'][idx] || idx + 1})
                    </span>
                  )}
                  <SafeRichContent html={opt.textHtml} dir={dir} className="uniform-option-text leading-snug min-w-0" />
                </div>
              );
            })}
          </div>
        )}
        {config.editionMode === 'teacher' && block.solutionHtml && (
          <div className="mt-2 p-2 rounded-lg bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950">
            <span className="font-extrabold text-emerald-800 me-1.5">
              {isAr ? 'الإجابة النموذجية:' : 'Model Answer:'}
            </span>
            <SafeRichContent html={block.solutionHtml} dir={dir} />
          </div>
        )}
        {config.editionMode !== 'teacher' &&
          renderWritingLines(
            qSkin === 'q_dotted_worksheet' ? Math.max(3, block.writingLines || 3) : block.writingLines || 0,
            block.drawingBoxHeightMm || 0,
            block.answerSpaceStyle || 'lined'
          )}
        {qSkin === 'q_split_answer' && !block.writingLines && (
          <div className="mt-2 pt-2 border-t border-dashed border-slate-300 text-xs text-slate-400">
            {isAr ? 'مساحة الحل والإجابة:' : 'Solution space:'}
            {renderWritingLines(3, 0, block.answerSpaceStyle || 'lined')}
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

    // Special Giant Editorial Drop Index Layout
    if (qSkin === 'q_editorial_drop_index') {
      return (
        <div className="mb-3.5 flex items-start gap-3.5 break-inside-avoid" style={qStyle} dir={dir}>
          <div className="shrink-0 leading-none font-extrabold tabular-nums pt-0.5" style={{ fontSize: '2rem', color: accent }}>
            {String(questionCounter || 1).padStart(2, '0')}
          </div>
          <div className="flex-1 min-w-0" style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
            {(block.title || (typeof block.questionMarks === 'number' && block.questionMarks > 0)) && (
              <div className="flex items-center justify-between gap-2 text-xs font-bold mb-1" style={{ color }}>
                <span>{block.title || block.questionTypeLabel || ''}</span>
                {typeof block.questionMarks === 'number' && block.questionMarks > 0 && (
                  <span className="font-mono tabular-nums">[{formatBookletNumber(block.questionMarks, config.numeralMode)} {isAr ? 'د' : 'pt'}]</span>
                )}
              </div>
            )}
            {innerBody}
          </div>
        </div>
      );
    }

    // Special Split Side Marks Rail Layout
    if (qSkin === 'q_split_side_marks') {
      return (
        <div className="mb-3.5 flex items-stretch break-inside-avoid" style={qStyle} dir={dir}>
          <div className="flex-1 p-3 min-w-0" style={{ fontSize: `${config.fontSizePt}pt`, lineHeight: config.lineHeight }}>
            <div className="flex items-center gap-2 font-bold text-xs mb-1.5" style={{ color }}>
              <span>{qNumTxt}</span>
              {block.title && <span className="opacity-85">· {block.title}</span>}
            </div>
            {innerBody}
          </div>
          <div
            className="w-16 shrink-0 border-s flex flex-col items-center justify-center gap-1 p-2 text-center"
            style={{ borderColor: `${color}35`, backgroundColor: `${color}08` }}
          >
            <span className="text-[9px] font-bold text-slate-500">{isAr ? 'الدرجة' : 'Score'}</span>
            <div className="text-xs font-mono font-extrabold tabular-nums" style={{ color }}>
              ___ / {formatBookletNumber(block.questionMarks || 1, config.numeralMode)}
            </div>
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
  const hasRibbon =
    skin === 'ribbon_header' ||
    skin === 'solid_banner' ||
    skin === 'gradient_pill_tab' ||
    skin === 'arched_header_box' ||
    skin === 'soft_gradient_top' ||
    skin === 'header_notch_card';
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
      {/* Box Header — Completely hidden if user left both badge & title empty! */}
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
            skin === 'gradient_pill_tab' || skin === 'soft_gradient_top'
              ? { background: `linear-gradient(135deg, ${color}, ${accent})` }
              : skin === 'arched_header_box'
              ? { backgroundColor: color, borderRadius: '16px 16px 0 0' }
              : skin === 'header_notch_card'
              ? { backgroundColor: color, borderEndEndRadius: 14, display: 'inline-flex', width: 'auto' }
              : skin === 'solid_banner' || skin === 'ribbon_header'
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
          config.editionMode === 'teacher' || (block.writingLines || 0) === 0 ? (
            <div className="mt-2 pt-2 border-t border-dashed border-slate-300">
              <SafeRichContent html={block.solutionHtml} dir={dir} />
            </div>
          ) : (
            <div className="mt-2 pt-2 border-t border-dashed border-slate-300">
              {renderWritingLines(block.writingLines || 3, block.drawingBoxHeightMm || 0, block.answerSpaceStyle || 'lined')}
            </div>
          )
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
                <div dir="ltr" className="py-1 px-2 text-slate-950 bg-slate-50 rounded">
                  <BookletKatex latex={fi.latex} />
                </div>
                {fi.note && <div className="text-[11px] text-slate-500 text-center">{fi.note}</div>}
              </div>
            ))}
          </div>
        )}

        {block.type === 'diagram_scene' && renderDiagram(block)}

        {block.type === 'image_figure' && isSafeImgUrl(block.imageUrl) && (() => {
          const figAlign =
            block.imageAlign === 'start'
              ? 'items-start'
              : block.imageAlign === 'end'
              ? 'items-end'
              : 'items-center';
          const bStyle = block.imageBorderStyle || 'hairline';
          const borderCls =
            bStyle === 'none'
              ? ''
              : bStyle === 'framed'
              ? 'border-2 border-slate-400 p-1.5 bg-white'
              : bStyle === 'shadow'
              ? 'border border-slate-200 p-1.5 bg-white shadow-lg'
              : bStyle === 'rounded_card'
              ? 'border border-blue-200 p-2 bg-[#F5F9FF] shadow-sm'
              : 'border border-slate-200 p-1 bg-white';
          const ox = block.imageOffsetX || 0;
          const oy = block.imageOffsetY || 0;
          return (
            <figure
              className={`my-1.5 flex flex-col ${figAlign} gap-1.5`}
              style={ox || oy ? { transform: `translate(${ox}px, ${oy}px)` } : undefined}
            >
              <img
                src={block.imageUrl}
                alt={block.imageCaption || block.title || 'Booklet figure'}
                referrerPolicy="no-referrer"
                style={{
                  width: `${Math.max(15, Math.min(100, block.imageScalePct || 80))}%`,
                  borderRadius: block.imageRadiusPx ?? 8,
                }}
                className={`${borderCls} object-contain max-h-96`}
              />
              {block.imageCaption && (
                <figcaption className="text-xs text-slate-500 text-center">{block.imageCaption}</figcaption>
              )}
            </figure>
          );
        })()}

        {(block.type === 'quick_exercise' || block.type === 'student_notes' || block.type === 'worked_example') &&
          renderWritingLines(block.writingLines || 0, block.drawingBoxHeightMm || 0, block.answerSpaceStyle || 'lined')}
      </div>
    </div>
  );
}

// ── Single Full-Resolution Booklet Page (A4 / B5 / A5 / 16:9 Slide) ──
export function BookletPageView({
  booklet,
  page,
  isDeckUnit = false,
  interactive,
}: {
  booklet: BookletRecord;
  page: BookletVirtualPage;
  isDeckUnit?: boolean;
  interactive?: BookletPageInteractiveProps;
}) {
  const { config } = booklet;
  const docDir: 'rtl' | 'ltr' = config.contentDir || (config.language === 'ar' ? 'rtl' : 'ltr');
  const dir: 'rtl' | 'ltr' = page.chapter?.dir || docDir;
  const isAr = dir === 'rtl';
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
    filter: config.inkSaverMode ? 'grayscale(1) contrast(1.12)' : undefined,
  };

  const spineWidthMm = computeSpineWidthMm(
    page.totalContentPages || 20,
    config.cover.paperWeightGsm || 80,
    config.bindingMode
  );

  // Real printing-press crop & bleed hairlines when enabled
  const renderCropMarks = () => {
    if (!config.showCropMarks || isDeckUnit) return null;
    const stroke = '#0f172a';
    return (
      <div className="absolute inset-0 pointer-events-none z-30" aria-hidden="true">
        <div className="absolute top-2.5 start-0 w-4 h-px" style={{ backgroundColor: stroke }} />
        <div className="absolute top-0 start-2.5 w-px h-4" style={{ backgroundColor: stroke }} />
        <div className="absolute top-2.5 end-0 w-4 h-px" style={{ backgroundColor: stroke }} />
        <div className="absolute top-0 end-2.5 w-px h-4" style={{ backgroundColor: stroke }} />
        <div className="absolute bottom-2.5 start-0 w-4 h-px" style={{ backgroundColor: stroke }} />
        <div className="absolute bottom-0 start-2.5 w-px h-4" style={{ backgroundColor: stroke }} />
        <div className="absolute bottom-2.5 end-0 w-4 h-px" style={{ backgroundColor: stroke }} />
        <div className="absolute bottom-0 end-2.5 w-px h-4" style={{ backgroundColor: stroke }} />
      </div>
    );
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

        <div className="relative z-10 max-w-lg mx-auto text-center space-y-4">
          {config.cover.backCoverNote && (
            <p className="text-sm leading-relaxed opacity-90">{config.cover.backCoverNote}</p>
          )}
          {config.cover.authorBio && (
            <div className="text-xs leading-relaxed opacity-85 border-t border-b border-current/15 py-3 px-4">
              {config.cover.authorBio}
            </div>
          )}
          <div className="text-sm font-bold">{config.cover.authorName}</div>
          {config.cover.seriesIndex && (
            <div className="text-xs opacity-80">{config.cover.seriesIndex}</div>
          )}
          {(config.cover.backPhone || config.cover.contactLine) && (
            <div className="text-xs opacity-85" dir="ltr">
              {[config.cover.backPhone, config.cover.contactLine, config.cover.backWebsite].filter(Boolean).join(' · ')}
            </div>
          )}
          {config.showSpineBadge !== false && (
            <div className="text-[11px] font-mono tabular-nums opacity-75">
              {isAr
                ? `ورق ${config.cover.paperWeightGsm || 80} جم · سمك الكعب التقديري: ${spineWidthMm} مم`
                : `${config.cover.paperWeightGsm || 80} gsm · Est. Spine: ${spineWidthMm} mm`}
              {config.cover.isbnOrCode ? ` · ${config.cover.isbnOrCode}` : ''}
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
        {renderCropMarks()}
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

  // Running Header & Footer helper (14 visually distinct styles + INDEPENDENT PER-LESSON headers!)
  const renderHeader = () => {
    if (!config.showRunningHeader || page.chapter?.hideRunningHeader) return null;
    const rs = config.runningStyleId;
    const teacherMeta =
      page.chapter?.runningHeaderSubtext?.trim() ||
      [config.headerTeacherName || config.cover.authorName, config.headerTeacherPhone, config.headerSocialHandle]
        .filter(Boolean)
        .join('  ·  ');
    // Strictly scoped to THIS lesson/chapter only — never leaks to other lessons like Word!
    const chapterTitle =
      page.chapter?.runningHeaderText?.trim() ||
      page.chapter?.title ||
      config.headerTextRight ||
      booklet.title;
    const subjectText = config.cover.subjectLabel || booklet.subject;

    if (rs === 'master_gradient_band') {
      return (
        <div
          className="relative z-10 flex items-center justify-between gap-3 px-4 py-2 mb-3 rounded-lg text-white text-xs"
          style={{ background: `linear-gradient(90deg, ${config.primaryColor}, ${config.secondaryColor})`, borderBottom: `3px solid ${config.accentColor}` }}
        >
          <div className="flex items-center gap-2 min-w-0 truncate">
            {subjectText && <span className="font-extrabold text-amber-200 shrink-0">{subjectText}</span>}
            <span className="opacity-50">|</span>
            <span className="font-bold truncate">{chapterTitle}</span>
          </div>
          <span className="text-[11px] font-semibold opacity-95 truncate max-w-[45%]">{teacherMeta || config.headerTextLeft || booklet.title}</span>
        </div>
      );
    }
    if (rs === 'crest_centered_rule') {
      return (
        <div className="relative z-10 mb-3 text-center">
          <div className="flex items-center justify-center gap-3 text-xs font-extrabold" style={{ color: config.primaryColor }}>
            <span className="h-[1px] flex-1" style={{ backgroundColor: `${config.primaryColor}40` }} />
            <span style={{ color: config.accentColor }}>◆</span>
            <span className="truncate max-w-[60%]">{[subjectText, chapterTitle].filter(Boolean).join(' · ')}</span>
            <span style={{ color: config.accentColor }}>◆</span>
            <span className="h-[1px] flex-1" style={{ backgroundColor: `${config.primaryColor}40` }} />
          </div>
          {teacherMeta && <div className="text-[10px] text-slate-500 mt-0.5 truncate">{teacherMeta}</div>}
        </div>
      );
    }
    if (rs === 'magazine_masthead_bar') {
      return (
        <div
          className="relative z-10 flex items-end justify-between gap-3 pb-1.5 mb-3"
          style={{ borderBottom: `3px solid ${config.primaryColor}` }}
        >
          <div className="min-w-0 truncate">
            <div className="text-[9px] font-bold tracking-widest uppercase" style={{ color: config.accentColor }}>
              {booklet.config.cover.seriesLabel || subjectText}
            </div>
            <div className="text-xs font-extrabold truncate" style={{ color: config.primaryColor }}>
              {chapterTitle}
            </div>
          </div>
          <span className="text-[11px] font-semibold text-slate-600 truncate max-w-[45%]">{teacherMeta || booklet.title}</span>
        </div>
      );
    }
    if (rs === 'dual_ribbon_folio') {
      return (
        <div className="relative z-10 flex items-center justify-between gap-2 mb-3 text-[11px] font-extrabold">
          <span
            className="px-3 py-1 text-white truncate max-w-[48%]"
            style={{ backgroundColor: config.primaryColor, clipPath: dir === 'rtl' ? 'polygon(0 0, 100% 0, 100% 100%, 10% 100%)' : 'polygon(0 0, 100% 0, 90% 100%, 0 100%)' }}
          >
            {subjectText} · {chapterTitle}
          </span>
          <span
            className="px-3 py-1 text-white truncate max-w-[46%]"
            style={{ backgroundColor: config.accentColor, clipPath: dir === 'rtl' ? 'polygon(0 0, 90% 0, 100% 100%, 0 100%)' : 'polygon(10% 0, 100% 0, 100% 100%, 0 100%)' }}
          >
            {teacherMeta || config.headerTextLeft || booklet.title}
          </span>
        </div>
      );
    }
    if (rs === 'clean_folio') {
      return <div className="relative z-10 mb-2 h-1" />;
    }

    const isTinted = rs === 'modern_bar';
    const isCentered = rs === 'classic_centered';
    const isOrnate = rs === 'ornate_divider';
    const isTech = rs === 'technical_spec';
    const isSerif = rs === 'academic_serif';
    const isDouble = rs === 'framed_pill_free';
    const isAccentBlock = rs === 'accent_block';
    return (
      <div
        className={`relative z-10 flex items-center ${isCentered ? 'justify-center gap-4' : 'justify-between gap-3'} pb-2 mb-3 text-xs ${
          isDouble ? 'border-y-2 py-1.5' : isTinted ? 'px-3 py-1.5 rounded-md' : 'border-b'
        } ${isTech ? 'font-mono border-b-2' : ''} ${isSerif ? 'italic font-serif' : ''}`}
        style={{
          borderColor: isDouble || isTech || isAccentBlock ? config.primaryColor : `${config.primaryColor}35`,
          backgroundColor: isTinted ? config.tintBg : undefined,
          color: config.primaryColor,
        }}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {config.showHeaderSubjectBadge !== false && subjectText && (
            <span
              className="px-2 py-0.5 rounded-sm text-[10px] font-extrabold text-white shrink-0"
              style={{ backgroundColor: isAccentBlock ? config.primaryColor : config.accentColor }}
            >
              {subjectText}
            </span>
          )}
          <span className="font-bold truncate">{chapterTitle}</span>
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
    const rs = config.runningStyleId;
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
    const isBand = rs === 'master_gradient_band';
    const isCentered = rs === 'classic_centered' || rs === 'crest_centered_rule' || rs === 'clean_folio';
    const isDouble = rs === 'framed_pill_free' || rs === 'magazine_masthead_bar';

    return (
      <div
        className={`relative z-10 mt-auto flex items-center gap-3 text-xs ${
          isCentered ? 'justify-center pt-2 border-t' : 'justify-between'
        } ${isBand ? 'px-4 py-1.5 rounded-lg text-white' : isDouble ? 'pt-2 border-t-2' : 'pt-2 border-t'}`}
        style={{
          background: isBand ? `linear-gradient(90deg, ${config.secondaryColor}, ${config.primaryColor})` : undefined,
          borderColor: isDouble ? config.primaryColor : `${config.primaryColor}30`,
          color: isBand ? '#ffffff' : '#475569',
        }}
      >
        {!isCentered && (
          <div className="flex items-center gap-2 min-w-0 truncate">
            {config.protection.qrVerificationEnabled && (
              <span className={`font-mono tabular-nums text-[10px] ${isBand ? 'text-amber-200' : 'text-slate-500'}`}>
                {verHash}
              </span>
            )}
            <span className="truncate text-[11px]">{footerContact}</span>
          </div>
        )}
        {!isCentered && config.protection.batchStampEnabled && config.protection.batchRecipientLabel && (
          <span className={`font-semibold truncate max-w-[160px] text-[10px] ${isBand ? 'text-white/90' : 'text-slate-600'}`}>
            {config.protection.batchRecipientLabel}
          </span>
        )}
        {config.showPageNumbers && (
          <BookletPageNumberBadge
            badgeId={config.pageNumberBadgeId}
            displayNumber={page.displayNumber}
            totalContentPages={page.totalContentPages}
            pageLabel={pageLabel}
            primary={isBand ? config.accentColor : config.primaryColor}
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
            {entries.map((entry, idx) => {
              const prevPart = idx > 0 ? entries[idx - 1].partTitle : undefined;
              const showPartHeader = Boolean(entry.partTitle && entry.partTitle !== prevPart);
              return (
                <React.Fragment key={entry.chapterId}>
                  {showPartHeader && (
                    <div
                      className={`text-xs font-extrabold pt-2 pb-1 border-b ${
                        tocStyle === 'two_column_clean' || tocStyle === 'chapter_cards' ? 'col-span-2' : ''
                      }`}
                      style={{ color: config.accentColor, borderColor: `${config.accentColor}40` }}
                    >
                      {entry.partTitle}
                    </div>
                  )}
                  <div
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
                </React.Fragment>
              );
            })}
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
                {isAr ? 'مقدمة الفصل وأهداف التعلم:' : 'Chapter Introduction & Objectives:'}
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

  // Auto-Generated Book Indexes: List of Figures, Formula Index, Glossary Index
  if (page.kind === 'list_of_figures' || page.kind === 'formula_index' || page.kind === 'glossary_index') {
    const entries = page.indexEntries || [];
    const headingTitle =
      page.kind === 'list_of_figures'
        ? (isAr ? 'فهرس الأشكال والرسوم والمخططات' : 'List of Figures & Diagrams')
        : page.kind === 'formula_index'
        ? (isAr ? 'فهرس القوانين والمعادلات' : 'Formula & Theorem Index')
        : (isAr ? 'مسرد المصطلحات والمفردات' : 'Glossary Index');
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
        {renderCropMarks()}
        <div className="relative z-10 flex-1 space-y-4">
          <div className="pb-2 border-b-2 flex items-end justify-between" style={{ borderColor: config.accentColor }}>
            <h2 className="text-xl font-extrabold" style={{ color: config.primaryColor }}>
              {headingTitle}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {entries.length}
            </span>
          </div>
          <div className={page.kind === 'glossary_index' ? 'grid grid-cols-2 gap-x-5 gap-y-2' : 'space-y-2'}>
            {entries.slice(0, 28).map((ie, idx) => (
              <div key={idx} className="flex items-baseline gap-2 text-xs py-1 border-b border-dotted border-slate-300">
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-slate-900">{ie.label}</span>
                  {ie.detail && (
                    <span className="text-slate-500 ms-1.5 truncate">
                      — {page.kind === 'formula_index' ? <BookletKatex latex={ie.detail} /> : ie.detail}
                    </span>
                  )}
                </div>
                <span className="font-extrabold tabular-nums shrink-0" style={{ color: config.primaryColor }}>
                  {formatBookletNumber(ie.pageNumber, config.numeralMode)}
                </span>
              </div>
            ))}
          </div>
        </div>
        {renderFooter()}
      </div>
    );
  }

  // Regular Content Page or Slide
  const singleFullSheet =
    page.blocks.length === 1 && (page.blocks[0].type === 'full_page_image' || page.blocks[0].type === 'blank_page')
      ? page.blocks[0]
      : null;
  const hideChrome = Boolean(singleFullSheet?.hideHeaderFooterOnPage);
  const isCornellSplit = !isDeckUnit && !singleFullSheet && page.chapter?.layoutMode === 'cornell_split';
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
      {!hideChrome &&
        (interactive?.onEditChapterHeader && page.chapter ? (
          <div
            onClick={(e) => {
              e.stopPropagation();
              interactive.onEditChapterHeader?.(page.chapter!.id);
            }}
            title={isAr ? 'اضغط لتعديل ترويسة هذا الدرس فقط (دون تغيير باقي الدروس)' : 'Click to edit this lesson header only'}
            className="relative z-20 cursor-pointer rounded-md hover:ring-1 hover:ring-[#0B4CE6]/70 transition-all"
          >
            {renderHeader()}
          </div>
        ) : (
          renderHeader()
        ))}
      {renderCropMarks()}

      {(() => {
        const chId = page.chapter?.id || booklet.chapters[0]?.id || '';
        const chDir = page.chapter?.dir || docDir;
        const renderBlockList = (blocksToRender: BookletBlock[]) => {
          if (!interactive) {
            return blocksToRender.map((blk) => {
              if (blk.type === 'question_item') qCounter += 1;
              return (
                <BookletBlockView
                  key={blk.id}
                  block={blk}
                  config={config}
                  chapterDir={chDir}
                  questionCounter={blk.type === 'question_item' ? qCounter : undefined}
                />
              );
            });
          }
          if (blocksToRender.length === 0 && interactive.renderEmptyPage) {
            return interactive.renderEmptyPage(chId);
          }
          return (
            <div
              onDragOver={(e) => {
                if (Array.from(e.dataTransfer?.types || []).includes('Files')) {
                  e.preventDefault();
                }
              }}
              onDrop={(e) => {
                const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
                if (files.length > 0 && interactive.onDropImageFile) {
                  e.preventDefault();
                  e.stopPropagation();
                  interactive.onDropImageFile(chId, files[0]);
                }
              }}
            >
              {interactive.renderInsertSlot?.(chId, null)}
              {blocksToRender.map((blk, bIdx) => {
                if (blk.type === 'question_item') qCounter += 1;
                const isSelected = interactive.selectedBlockId === blk.id;
                const isEditing = interactive.editingBlockId === blk.id;
                const isDragging = interactive.draggingBlockId === blk.id;
                const isDragOver = interactive.dragOverBlockId === blk.id && !isDragging;
                return (
                  <React.Fragment key={blk.id}>
                    <div
                      data-booklet-block-id={blk.id}
                      draggable={!isEditing && !!interactive.onDragStartBlock}
                      onDragStart={(e) => {
                        if (isEditing) return;
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', blk.id);
                        interactive.onDragStartBlock?.(chId, blk.id);
                      }}
                      onDragOver={(e) => {
                        if (Array.from(e.dataTransfer?.types || []).includes('Files')) {
                          e.preventDefault();
                          return;
                        }
                        if (!interactive.draggingBlockId) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        interactive.onDragOverBlock?.(chId, blk.id);
                      }}
                      onDrop={(e) => {
                        const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
                        if (files.length > 0 && interactive.onDropImageFile) {
                          e.preventDefault();
                          e.stopPropagation();
                          interactive.onDropImageFile(chId, files[0]);
                          return;
                        }
                        if (!interactive.draggingBlockId) return;
                        e.preventDefault();
                        e.stopPropagation();
                        interactive.onDropOnBlock?.(chId, blk.id);
                      }}
                      onDragEnd={() => interactive.onDragEndBlock?.()}
                      onClick={(e) => {
                        e.stopPropagation();
                        interactive.onSelectBlock?.(chId, blk.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        interactive.onStartEditBlock?.(chId, blk.id);
                      }}
                      className={`group/blk relative rounded-lg transition-all cursor-text ${
                        isDragging
                          ? 'opacity-40 scale-[0.99]'
                          : isDragOver
                          ? 'ring-2 ring-emerald-500 border-t-4 border-emerald-500 bg-emerald-50/40'
                          : isEditing
                          ? 'ring-2 ring-blue-600 ring-offset-2 bg-white/95 z-30'
                          : isSelected
                          ? 'ring-2 ring-blue-500/90 ring-offset-1 z-20'
                          : 'hover:ring-1 hover:ring-blue-400/70'
                      } ${blk.teacherOnly ? 'border border-dashed border-amber-500/70' : ''}`}
                    >
                      {isSelected && !isEditing && interactive.renderBlockToolbar && (
                        <div
                          className={`absolute end-0 z-40 ${bIdx === 0 ? 'top-1' : '-top-8'}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {interactive.renderBlockToolbar(blk, chId, bIdx, blocksToRender.length)}
                        </div>
                      )}
                      {blk.teacherOnly && (
                        <span className="absolute -top-2.5 start-2 z-30 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-bold">
                          {isAr ? 'للمعلم فقط' : 'Teacher Only'}
                        </span>
                      )}
                      {isEditing && interactive.renderInlineEditor ? (
                        <div onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
                          {interactive.renderInlineEditor(blk, chId)}
                        </div>
                      ) : (
                        <BookletBlockView
                          block={blk}
                          config={config}
                          chapterDir={chDir}
                          questionCounter={blk.type === 'question_item' ? qCounter : undefined}
                          forceShowTeacherOnly
                        />
                      )}
                    </div>
                    {interactive.renderInsertSlot?.(chId, blk.id)}
                  </React.Fragment>
                );
              })}
              {interactive.renderPageFooterAction?.(chId)}
            </div>
          );
        };

        return isCornellSplit ? (
          <div className="relative z-10 flex-1 grid grid-cols-[1fr_27%] gap-4 min-h-0">
            <div className="min-w-0">{renderBlockList(page.blocks)}</div>
            <aside className="border-s border-slate-300 ps-3 flex flex-col gap-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wide pb-1 border-b" style={{ color: config.accentColor, borderColor: `${config.accentColor}50` }}>
                {isAr ? 'ملاحظات وأفكار الهامش' : 'Margin Notes & Cues'}
              </div>
              {page.blocks.some((b) => b.sidebarNote?.trim()) ? (
                page.blocks
                  .filter((b) => b.sidebarNote?.trim())
                  .map((b) => (
                    <div key={b.id} className="text-[11px] leading-snug p-2 rounded border border-slate-200 bg-slate-50/80 text-slate-700">
                      {b.sidebarNote}
                    </div>
                  ))
              ) : (
                <div
                  className="flex-1 rounded border border-dashed border-slate-200"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, transparent 0px, transparent 21px, rgba(148,163,184,0.4) 21px, rgba(148,163,184,0.4) 22px)',
                  }}
                />
              )}
            </aside>
          </div>
        ) : (
          <div
            className={`relative z-10 flex-1 ${singleFullSheet ? 'min-h-0 flex flex-col' : ''} ${
              !isDeckUnit && !singleFullSheet && config.contentColumns === 2 ? 'columns-2 gap-5' : ''
            }`}
          >
            {renderBlockList(page.blocks)}
          </div>
        );
      })()}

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
