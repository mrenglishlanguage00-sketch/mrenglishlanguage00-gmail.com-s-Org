import type {
  AlgebraAnnotation,
  AlgebraBalanceConfig,
  AlgebraBarItem,
  AlgebraBellCurveConfig,
  AlgebraComplexNumber,
  AlgebraDiagramMode,
  AlgebraDomain,
  AlgebraFunctionCurve,
  AlgebraFunctionTableConfig,
  AlgebraInequalityRegion,
  AlgebraMatrixBlock,
  AlgebraNumberLineInterval,
  AlgebraNumberLineJump,
  AlgebraParameter,
  AlgebraPoint,
  AlgebraScene,
  AlgebraSegment,
  AlgebraVennConfig,
  AnswerKeyEntry,
  BloomLevel,
  BorderFrameStyle,
  ChemistryApparatusKind,
  ChemistryArrowKind,
  ChemistryBondOrder,
  ChemistryDomain,
  ChemistryScene,
  ExamTemplateConfig,
  GeometryScene,
  GradedItemResult,
  PhysicsDomain,
  PhysicsElementKind,
  PhysicsScene,
  Question,
  QuestionImageSize,
  QuestionOption,
  QuestionType,
  SubQuestion,
} from '../src/types/exam.ts';
import type {
  BookletAnswerSpaceStyle,
  BookletBindingMode,
  BookletBlock,
  BookletBlockType,
  BookletBoxStyleId,
  BookletChapter,
  BookletCoverConfig,
  BookletDesignConfig,
  BookletDiagramRef,
  BookletDividerStyleId,
  BookletFormat,
  BookletImageTextLayout,
  BookletPageFrameId,
  BookletPageNumberBadgeId,
  BookletPageSurface,
  BookletProtectionConfig,
  BookletQuestionBoxStyleId,
  BookletRunningStyleId,
  BookletStageBand,
  BookletSubjectCategory,
  BookletTocStyleId,
} from '../src/types/booklet.ts';

export function sanitizePlainString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function sanitizeMediaUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2000) return '';
  if (trimmed.includes('..') || /[\r\n\0]/.test(trimmed)) return '';
  if (/^\/api\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed)) return trimmed;
  if (/^\/assets\/[a-zA-Z0-9/._-]+$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // reject invalid URLs
  }
  return '';
}

export function sanitizeRichHtmlServer(raw: unknown, maxLength = 40000): string {
  if (typeof raw !== 'string') return '';
  let out = raw.slice(0, maxLength);

  // Multi-pass loop so nested/split obfuscation patterns cannot re-assemble valid tags/attributes
  for (let pass = 0; pass < 3; pass++) {
    const prev = out;
    // Strip HTML comments to prevent comment-splitting bypasses
    out = out.replace(/<!--[\s\S]*?-->/g, '');
    // Strip dangerous block/executable tags and their contents
    out = out.replace(
      /<\s*(script|iframe|object|embed|svg|math|style|noscript|template|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ''
    );
    // Strip remaining unclosed/self-closing dangerous tags
    out = out.replace(
      /<\s*\/?\s*(script|iframe|object|embed|svg|math|style|link|meta|base|form|input|textarea|button|select|option|applet|frame|frameset)[^>]*>/gi,
      ''
    );
    // Strip all inline event handlers even if separated by / instead of whitespace (e.g. <img/onerror=...>)
    out = out.replace(/([\s/])on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi, '$1');
    // Strip dangerous attributes regardless of space or slash delimiter
    out = out.replace(/([\s/])(srcdoc|formaction|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*)/gi, '$1');
    if (out === prev) break;
  }

  // Neutralize javascript:, vbscript:, data:text/html, and unsafe CSS expressions/urls/@import
  out = out.replace(/(javascript|vbscript)\s*:/gi, 'blocked:');
  out = out.replace(/data\s*:\s*text\/html/gi, 'blocked:text/html');
  out = out.replace(/expression\s*\(/gi, 'blocked(');
  out = out.replace(/@import\b/gi, 'blocked-import');
  out = out.replace(/url\s*\([^)]*\)/gi, 'none');
  out = out.replace(/(-moz-binding|behavior)\s*:/gi, 'blocked:');
  // Strip unsafe CSS layout-hijacking properties inside style="..." while preserving colors/borders/tables
  out = out.replace(/(^|[\s/])style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (_m, sep, s1, s2) => {
    const rawStyle = String(s1 ?? s2 ?? '');
    const safeDecls = rawStyle
      .split(';')
      .map((decl) => decl.trim())
      .filter((decl) => {
        if (!decl) return false;
        const colonIdx = decl.indexOf(':');
        if (colonIdx <= 0) return false;
        const prop = decl.slice(0, colonIdx).trim().toLowerCase();
        const val = decl.slice(colonIdx + 1).trim().toLowerCase();
        if (prop === 'position' || prop === 'z-index' || prop === 'content' || prop === 'behavior') return false;
        if (val.includes('javascript:') || val.includes('expression(') || val.includes('url(')) return false;
        return true;
      });
    return safeDecls.length > 0 ? `${sep}style="${safeDecls.join('; ')}"` : String(sep);
  });

  // Restrict dir attributes strictly to rtl or ltr (handling space or slash delimiter)
  out = out.replace(/([\s/])dir\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (_m, sep, d1, d2, d3) => {
    const val = String(d1 ?? d2 ?? d3 ?? '').trim().toLowerCase();
    if (val === 'rtl' || val === 'ltr') return `${sep}dir="${val}"`;
    return String(sep);
  });

  const decodeEntitiesAndStripCtrl = (str: string) =>
    str
      .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16) || 32))
      .replace(/&#(\d+);?/g, (_m, dec) => String.fromCharCode(parseInt(dec, 10) || 32))
      .replace(/[\u0000-\u0020\u007F]/g, '');

  // Sanitize <a href="..."> to safe schemes only
  out = out.replace(/<a\b([^>]*)>/gi, (full, attrs: string) => {
    const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (!hrefMatch) return full;
    const rawHref = (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? '').trim();
    const normalized = decodeEntitiesAndStripCtrl(rawHref).toLowerCase();
    const isSafeHref =
      normalized.startsWith('https://') ||
      normalized.startsWith('mailto:') ||
      normalized.startsWith('#') ||
      (normalized.startsWith('/') && !normalized.startsWith('//'));
    if (!isSafeHref) {
      return full.replace(/\bhref\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, 'href="#"');
    }
    return full;
  });

  // Sanitize <img src="..."> values so unsafe URIs cannot persist
  out = out.replace(/<img\b([^>]*)>/gi, (full, attrs: string) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawSrc = srcMatch ? (srcMatch[1] ?? srcMatch[2] ?? srcMatch[3] ?? '') : '';
    const normalizedSrc = decodeEntitiesAndStripCtrl(rawSrc);
    const safeSrc = sanitizeMediaUrl(normalizedSrc);
    if (!safeSrc) return '';
    return full.replace(/\bsrc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, `src="${safeSrc}"`);
  });

  return out;
}

function sanitizeColorString(color: unknown, fallback = '#0f172a'): string {
  if (typeof color !== 'string') return fallback;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(trimmed)) {
    return trimmed;
  }
  if (trimmed === 'none' || trimmed === 'transparent') return trimmed;
  return fallback;
}

export function sanitizeGeometrySceneServer(raw: unknown): GeometryScene | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<GeometryScene>;
  const width = Number.isFinite(Number(s.width)) ? Math.max(120, Math.min(1200, Number(s.width))) : 480;
  const height = Number.isFinite(Number(s.height)) ? Math.max(100, Math.min(900, Number(s.height))) : 300;
  const numeralMode = s.numeralMode === 'western' ? 'western' : 'arabic_indic';

  const points = Array.isArray(s.points)
    ? s.points.slice(0, 80).map((p) => ({
        id: sanitizePlainString(p?.id, 40) || 'pt',
        label: sanitizePlainString(p?.label, 24),
        x: Number.isFinite(Number(p?.x)) ? Number(p.x) : 0,
        y: Number.isFinite(Number(p?.y)) ? Number(p.y) : 0,
        labelDx: Number.isFinite(Number(p?.labelDx)) ? Number(p.labelDx) : undefined,
        labelDy: Number.isFinite(Number(p?.labelDy)) ? Number(p.labelDy) : undefined,
        hidden: Boolean(p?.hidden),
        hideLabel: Boolean(p?.hideLabel),
      }))
    : [];

  const segments = Array.isArray(s.segments)
    ? s.segments.slice(0, 120).map((seg) => ({
        id: sanitizePlainString(seg?.id, 40) || 'seg',
        fromId: sanitizePlainString(seg?.fromId, 40),
        toId: sanitizePlainString(seg?.toId, 40),
        label: seg?.label !== undefined ? sanitizePlainString(seg.label, 80) : undefined,
        showAutoLength: Boolean(seg?.showAutoLength),
        style: seg?.style === 'dashed' ? ('dashed' as const) : ('solid' as const),
        ticks: ([0, 1, 2, 3].includes(Number(seg?.ticks)) ? Number(seg.ticks) : 0) as 0 | 1 | 2 | 3,
        parallelArrows: ([0, 1, 2].includes(Number(seg?.parallelArrows)) ? Number(seg.parallelArrows) : 0) as 0 | 1 | 2,
        arrowStart: Boolean(seg?.arrowStart),
        arrowEnd: Boolean(seg?.arrowEnd),
        color: sanitizeColorString(seg?.color, '#0f172a'),
        flipLabelSide: Boolean(seg?.flipLabelSide),
        labelOffsetPx: Number.isFinite(Number(seg?.labelOffsetPx))
          ? Math.max(6, Math.min(60, Number(seg.labelOffsetPx)))
          : undefined,
        labelDx: Number.isFinite(Number(seg?.labelDx))
          ? Math.max(-240, Math.min(240, Number(seg.labelDx)))
          : undefined,
        labelDy: Number.isFinite(Number(seg?.labelDy))
          ? Math.max(-240, Math.min(240, Number(seg.labelDy)))
          : undefined,
        hideLabel: Boolean(seg?.hideLabel),
      }))
    : [];

  const circles = Array.isArray(s.circles)
    ? s.circles.slice(0, 30).map((c) => ({
        id: sanitizePlainString(c?.id, 40) || 'cir',
        centerId: sanitizePlainString(c?.centerId, 40),
        radius: Number.isFinite(Number(c?.radius)) ? Math.max(5, Math.min(300, Number(c.radius))) : 50,
        label: c?.label !== undefined ? sanitizePlainString(c.label, 80) : undefined,
        style: c?.style === 'dashed' ? ('dashed' as const) : ('solid' as const),
        color: sanitizeColorString(c?.color, '#0f172a'),
        fillColor: c?.fillColor ? sanitizeColorString(c.fillColor, 'none') : undefined,
        labelDx: Number.isFinite(Number(c?.labelDx))
          ? Math.max(-240, Math.min(240, Number(c.labelDx)))
          : undefined,
        labelDy: Number.isFinite(Number(c?.labelDy))
          ? Math.max(-240, Math.min(240, Number(c.labelDy)))
          : undefined,
        hideLabel: Boolean(c?.hideLabel),
      }))
    : [];

  const angles = Array.isArray(s.angles)
    ? s.angles.slice(0, 60).map((a) => ({
        id: sanitizePlainString(a?.id, 40) || 'ang',
        aId: sanitizePlainString(a?.aId, 40),
        vertexId: sanitizePlainString(a?.vertexId, 40),
        cId: sanitizePlainString(a?.cId, 40),
        label: a?.label !== undefined ? sanitizePlainString(a.label, 80) : undefined,
        showAutoMeasure: Boolean(a?.showAutoMeasure),
        isRight: Boolean(a?.isRight),
        color: sanitizeColorString(a?.color, '#0f172a'),
        labelDx: Number.isFinite(Number(a?.labelDx))
          ? Math.max(-240, Math.min(240, Number(a.labelDx)))
          : undefined,
        labelDy: Number.isFinite(Number(a?.labelDy))
          ? Math.max(-240, Math.min(240, Number(a.labelDy)))
          : undefined,
        hideLabel: Boolean(a?.hideLabel),
      }))
    : [];

  const fills = Array.isArray(s.fills)
    ? s.fills.slice(0, 30).map((f) => ({
        id: sanitizePlainString(f?.id, 40) || 'fill',
        pointIds: Array.isArray(f?.pointIds) ? f.pointIds.slice(0, 24).map((id) => sanitizePlainString(id, 40)) : [],
        fillColor: sanitizeColorString(f?.fillColor, 'rgba(29, 78, 216, 0.12)'),
      }))
    : undefined;

  const labels = Array.isArray(s.labels)
    ? s.labels.slice(0, 60).map((l) => ({
        id: sanitizePlainString(l?.id, 40) || 'lbl',
        x: Number.isFinite(Number(l?.x)) ? Number(l.x) : 0,
        y: Number.isFinite(Number(l?.y)) ? Number(l.y) : 0,
        text: sanitizePlainString(l?.text, 300),
        color: sanitizeColorString(l?.color, '#0f172a'),
        fontSize: Number.isFinite(Number(l?.fontSize)) ? Math.max(8, Math.min(28, Number(l.fontSize))) : undefined,
        fontWeight: l?.fontWeight === 'normal' ? ('normal' as const) : l?.fontWeight === 'bold' ? ('bold' as const) : undefined,
        boxStyle:
          l?.boxStyle === 'solid' || l?.boxStyle === 'dashed' || l?.boxStyle === 'none' ? l.boxStyle : undefined,
        borderColor: l?.borderColor ? sanitizeColorString(l.borderColor, '#0f172a') : undefined,
        bgColor: l?.bgColor ? sanitizeColorString(l.bgColor, 'transparent') : undefined,
        borderRadius: Number.isFinite(Number(l?.borderRadius))
          ? Math.max(0, Math.min(20, Number(l.borderRadius)))
          : undefined,
        padding: Number.isFinite(Number(l?.padding)) ? Math.max(2, Math.min(20, Number(l.padding))) : undefined,
      }))
    : [];

  return {
    presetKey: s.presetKey ? sanitizePlainString(s.presetKey, 80) : undefined,
    width,
    height,
    showGrid: Boolean(s.showGrid),
    showAxes: Boolean(s.showAxes),
    numeralMode,
    unitLabel: sanitizePlainString(s.unitLabel, 24) || (numeralMode === 'arabic_indic' ? 'سم' : 'cm'),
    scaleUnitPerPx: Number.isFinite(Number(s.scaleUnitPerPx))
      ? Math.max(0.002, Math.min(2, Number(s.scaleUnitPerPx)))
      : 0.04,
    vertexStyle:
      s.vertexStyle === 'subtle' || s.vertexStyle === 'hidden' ? s.vertexStyle : 'normal',
    points,
    segments,
    circles,
    angles,
    fills,
    labels,
  };
}

const ALLOWED_PHYSICS_DOMAINS = new Set<PhysicsDomain>([
  'dc_circuits',
  'ac_kirchhoff_bridges',
  'logic_gates',
  'optics_rays',
  'mechanics_forces',
  'em_waves',
]);

const ALLOWED_PHYSICS_ELEMENT_KINDS = new Set<PhysicsElementKind>([
  'wire',
  'resistor',
  'variable_resistor',
  'battery',
  'ac_source',
  'switch_open',
  'switch_closed',
  'bulb',
  'ammeter',
  'voltmeter',
  'galvanometer',
  'capacitor',
  'inductor',
  'diode',
  'led',
  'ground',
  'logic_and',
  'logic_or',
  'logic_not',
  'logic_nand',
  'logic_nor',
  'logic_xor',
  'lens_convex',
  'lens_concave',
  'mirror_concave',
  'mirror_convex',
  'mirror_plane',
  'prism',
  'optical_axis',
  'ray_incident',
  'ray_virtual',
  'object_arrow',
  'image_arrow',
  'pulley',
  'mass_block',
  'spring',
  'inclined_plane',
  'vector_force',
  'solenoid',
  'magnetic_field_in',
  'magnetic_field_out',
  'wave_sine',
  'transformer',
  'fuse',
  'pendulum',
]);

export function sanitizePhysicsSceneServer(raw: unknown): PhysicsScene | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<PhysicsScene>;
  const width = Number.isFinite(Number(s.width)) ? Math.max(160, Math.min(1200, Number(s.width))) : 540;
  const height = Number.isFinite(Number(s.height)) ? Math.max(120, Math.min(900, Number(s.height))) : 340;
  const numeralMode = s.numeralMode === 'western' ? 'western' : 'arabic_indic';
  const domain =
    typeof s.domain === 'string' && ALLOWED_PHYSICS_DOMAINS.has(s.domain as PhysicsDomain)
      ? (s.domain as PhysicsDomain)
      : 'dc_circuits';
  const notationStandard = s.notationStandard === 'ieee' ? 'ieee' : 'iec';

  const nodes = Array.isArray(s.nodes)
    ? s.nodes.slice(0, 120).map((n, idx) => ({
        id: sanitizePlainString(n?.id, 40) || `n_${idx + 1}`,
        x: Number.isFinite(Number(n?.x)) ? Math.max(0, Math.min(width, Number(n.x))) : 0,
        y: Number.isFinite(Number(n?.y)) ? Math.max(0, Math.min(height, Number(n.y))) : 0,
        label: n?.label !== undefined ? sanitizePlainString(n.label, 32) : undefined,
        labelDx: Number.isFinite(Number(n?.labelDx)) ? Math.max(-240, Math.min(240, Number(n.labelDx))) : undefined,
        labelDy: Number.isFinite(Number(n?.labelDy)) ? Math.max(-240, Math.min(240, Number(n.labelDy))) : undefined,
        showDot: Boolean(n?.showDot),
        hideLabel: Boolean(n?.hideLabel),
      }))
    : [];

  const elements = Array.isArray(s.elements)
    ? s.elements.slice(0, 150).map((el, idx) => ({
        id: sanitizePlainString(el?.id, 40) || `el_${idx + 1}`,
        kind:
          typeof el?.kind === 'string' && ALLOWED_PHYSICS_ELEMENT_KINDS.has(el.kind as PhysicsElementKind)
            ? (el.kind as PhysicsElementKind)
            : 'wire',
        fromId: sanitizePlainString(el?.fromId, 40),
        toId: sanitizePlainString(el?.toId, 40),
        label: el?.label !== undefined ? sanitizePlainString(el.label, 48) : undefined,
        value:
          el?.value !== undefined && Number.isFinite(Number(el.value))
            ? Math.max(-1e6, Math.min(1e6, Number(el.value)))
            : undefined,
        unit: el?.unit !== undefined ? sanitizePlainString(el.unit, 24) : undefined,
        color: el?.color ? sanitizeColorString(el.color, '#0f172a') : undefined,
        style: el?.style === 'dashed' ? ('dashed' as const) : el?.style === 'solid' ? ('solid' as const) : undefined,
        arrowDirection:
          el?.arrowDirection === 'forward' || el?.arrowDirection === 'reverse' || el?.arrowDirection === 'none'
            ? el.arrowDirection
            : undefined,
        arrowLabel: el?.arrowLabel !== undefined ? sanitizePlainString(el.arrowLabel, 24) : undefined,
        flip: Boolean(el?.flip),
        scale:
          el?.scale !== undefined && Number.isFinite(Number(el.scale))
            ? Math.max(0.4, Math.min(2.5, Number(el.scale)))
            : undefined,
        labelDx:
          el?.labelDx !== undefined && Number.isFinite(Number(el.labelDx))
            ? Math.max(-240, Math.min(240, Number(el.labelDx)))
            : undefined,
        labelDy:
          el?.labelDy !== undefined && Number.isFinite(Number(el.labelDy))
            ? Math.max(-240, Math.min(240, Number(el.labelDy)))
            : undefined,
        hideLabel: Boolean(el?.hideLabel),
      }))
    : [];

  const annotations = Array.isArray(s.annotations)
    ? s.annotations.slice(0, 80).map((a, idx) => ({
        id: sanitizePlainString(a?.id, 40) || `ann_${idx + 1}`,
        x: Number.isFinite(Number(a?.x)) ? Math.max(0, Math.min(width, Number(a.x))) : 0,
        y: Number.isFinite(Number(a?.y)) ? Math.max(0, Math.min(height, Number(a.y))) : 0,
        text: sanitizePlainString(a?.text, 300),
        color: a?.color ? sanitizeColorString(a.color, '#0f172a') : undefined,
        fontSize:
          a?.fontSize !== undefined && Number.isFinite(Number(a.fontSize))
            ? Math.max(8, Math.min(28, Number(a.fontSize)))
            : undefined,
        fontWeight: a?.fontWeight === 'normal' ? ('normal' as const) : a?.fontWeight === 'bold' ? ('bold' as const) : undefined,
        style:
          a?.style === 'badge' || a?.style === 'formula' || a?.style === 'plain' ? a.style : 'plain',
        boxStyle:
          a?.boxStyle === 'solid' || a?.boxStyle === 'dashed' || a?.boxStyle === 'none' ? a.boxStyle : undefined,
        borderColor: a?.borderColor ? sanitizeColorString(a.borderColor, '#0f172a') : undefined,
        bgColor: a?.bgColor ? sanitizeColorString(a.bgColor, 'transparent') : undefined,
        borderRadius:
          a?.borderRadius !== undefined && Number.isFinite(Number(a.borderRadius))
            ? Math.max(0, Math.min(20, Number(a.borderRadius)))
            : undefined,
        padding:
          a?.padding !== undefined && Number.isFinite(Number(a.padding))
            ? Math.max(2, Math.min(20, Number(a.padding)))
            : undefined,
        align: a?.align === 'start' || a?.align === 'end' || a?.align === 'center' ? a.align : undefined,
      }))
    : [];

  return {
    presetKey: s.presetKey ? sanitizePlainString(s.presetKey, 80) : undefined,
    domain,
    notationStandard,
    width,
    height,
    numeralMode,
    showGrid: Boolean(s.showGrid),
    showNodeDots: Boolean(s.showNodeDots),
    showValues: s.showValues !== false,
    showCurrentArrows: s.showCurrentArrows !== false,
    nodes,
    elements,
    annotations,
  };
}

const ALLOWED_CHEMISTRY_DOMAINS = new Set<ChemistryDomain>([
  'organic_structures',
  'reactions_stoichiometry',
  'electrochemistry_labs',
  'atomic_bonding',
  'thermodynamics_kinetics',
]);

const ALLOWED_CHEMISTRY_BOND_ORDERS = new Set<ChemistryBondOrder>([
  'single',
  'double',
  'triple',
  'aromatic',
  'dashed',
  'wedge',
  'dative',
  'ionic',
]);

const ALLOWED_CHEMISTRY_ARROW_KINDS = new Set<ChemistryArrowKind>([
  'forward',
  'equilibrium',
  'resonance',
  'retrosynthesis',
  'no_reaction',
]);

const ALLOWED_CHEMISTRY_APPARATUS_KINDS = new Set<ChemistryApparatusKind>([
  'beaker',
  'erlenmeyer',
  'burette',
  'round_flask',
  'galvanic_cell',
  'burner',
  'bohr_atom',
  'enthalpy_curve',
  'electrolysis_cell',
  'distillation_unit',
  'test_tube_rack',
  'ph_meter_setup',
]);

export function sanitizeChemistrySceneServer(raw: unknown): ChemistryScene | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<ChemistryScene>;
  const width = Number.isFinite(Number(s.width)) ? Math.max(160, Math.min(1200, Number(s.width))) : 560;
  const height = Number.isFinite(Number(s.height)) ? Math.max(120, Math.min(900, Number(s.height))) : 340;
  const numeralMode = s.numeralMode === 'western' ? 'western' : 'arabic_indic';
  const domain =
    typeof s.domain === 'string' && ALLOWED_CHEMISTRY_DOMAINS.has(s.domain as ChemistryDomain)
      ? (s.domain as ChemistryDomain)
      : 'organic_structures';

  const atoms = Array.isArray(s.atoms)
    ? s.atoms.slice(0, 140).map((a, idx) => ({
        id: sanitizePlainString(a?.id, 40) || `at_${idx + 1}`,
        label: sanitizePlainString(a?.label, 40) || 'C',
        x: Number.isFinite(Number(a?.x)) ? Math.max(0, Math.min(width, Number(a.x))) : 0,
        y: Number.isFinite(Number(a?.y)) ? Math.max(0, Math.min(height, Number(a.y))) : 0,
        charge: a?.charge !== undefined ? sanitizePlainString(a.charge, 16) : undefined,
        valence:
          a?.valence !== undefined && Number.isFinite(Number(a.valence))
            ? Math.max(0, Math.min(8, Math.round(Number(a.valence))))
            : undefined,
        hiddenCarbon: Boolean(a?.hiddenCarbon),
        color: a?.color ? sanitizeColorString(a.color, '#0f172a') : undefined,
        labelDx:
          a?.labelDx !== undefined && Number.isFinite(Number(a.labelDx))
            ? Math.max(-160, Math.min(160, Number(a.labelDx)))
            : undefined,
        labelDy:
          a?.labelDy !== undefined && Number.isFinite(Number(a.labelDy))
            ? Math.max(-160, Math.min(160, Number(a.labelDy)))
            : undefined,
        hideLabel: Boolean(a?.hideLabel),
      }))
    : [];

  const bonds = Array.isArray(s.bonds)
    ? s.bonds.slice(0, 180).map((b, idx) => ({
        id: sanitizePlainString(b?.id, 40) || `bd_${idx + 1}`,
        fromId: sanitizePlainString(b?.fromId, 40),
        toId: sanitizePlainString(b?.toId, 40),
        order:
          typeof b?.order === 'string' && ALLOWED_CHEMISTRY_BOND_ORDERS.has(b.order as ChemistryBondOrder)
            ? (b.order as ChemistryBondOrder)
            : 'single',
        color: b?.color ? sanitizeColorString(b.color, '#0f172a') : undefined,
        label: b?.label !== undefined ? sanitizePlainString(b.label, 32) : undefined,
        labelDx:
          b?.labelDx !== undefined && Number.isFinite(Number(b.labelDx))
            ? Math.max(-200, Math.min(200, Number(b.labelDx)))
            : undefined,
        labelDy:
          b?.labelDy !== undefined && Number.isFinite(Number(b.labelDy))
            ? Math.max(-200, Math.min(200, Number(b.labelDy)))
            : undefined,
        hideLabel: Boolean(b?.hideLabel),
      }))
    : [];

  const arrows = Array.isArray(s.arrows)
    ? s.arrows.slice(0, 40).map((ar, idx) => ({
        id: sanitizePlainString(ar?.id, 40) || `arr_${idx + 1}`,
        x1: Number.isFinite(Number(ar?.x1)) ? Math.max(0, Math.min(width, Number(ar.x1))) : 0,
        y1: Number.isFinite(Number(ar?.y1)) ? Math.max(0, Math.min(height, Number(ar.y1))) : 0,
        x2: Number.isFinite(Number(ar?.x2)) ? Math.max(0, Math.min(width, Number(ar.x2))) : 80,
        y2: Number.isFinite(Number(ar?.y2)) ? Math.max(0, Math.min(height, Number(ar.y2))) : 0,
        kind:
          typeof ar?.kind === 'string' && ALLOWED_CHEMISTRY_ARROW_KINDS.has(ar.kind as ChemistryArrowKind)
            ? (ar.kind as ChemistryArrowKind)
            : 'forward',
        aboveText: ar?.aboveText !== undefined ? sanitizePlainString(ar.aboveText, 80) : undefined,
        belowText: ar?.belowText !== undefined ? sanitizePlainString(ar.belowText, 80) : undefined,
        aboveDx:
          ar?.aboveDx !== undefined && Number.isFinite(Number(ar.aboveDx))
            ? Math.max(-200, Math.min(200, Number(ar.aboveDx)))
            : undefined,
        aboveDy:
          ar?.aboveDy !== undefined && Number.isFinite(Number(ar.aboveDy))
            ? Math.max(-200, Math.min(200, Number(ar.aboveDy)))
            : undefined,
        belowDx:
          ar?.belowDx !== undefined && Number.isFinite(Number(ar.belowDx))
            ? Math.max(-200, Math.min(200, Number(ar.belowDx)))
            : undefined,
        belowDy:
          ar?.belowDy !== undefined && Number.isFinite(Number(ar.belowDy))
            ? Math.max(-200, Math.min(200, Number(ar.belowDy)))
            : undefined,
        hideLabels: Boolean(ar?.hideLabels),
        color: ar?.color ? sanitizeColorString(ar.color, '#0f172a') : undefined,
      }))
    : [];

  const apparatus = Array.isArray(s.apparatus)
    ? s.apparatus.slice(0, 30).map((ap, idx) => ({
        id: sanitizePlainString(ap?.id, 40) || `app_${idx + 1}`,
        kind:
          typeof ap?.kind === 'string' && ALLOWED_CHEMISTRY_APPARATUS_KINDS.has(ap.kind as ChemistryApparatusKind)
            ? (ap.kind as ChemistryApparatusKind)
            : 'beaker',
        x: Number.isFinite(Number(ap?.x)) ? Math.max(0, Math.min(width, Number(ap.x))) : 0,
        y: Number.isFinite(Number(ap?.y)) ? Math.max(0, Math.min(height, Number(ap.y))) : 0,
        scale:
          ap?.scale !== undefined && Number.isFinite(Number(ap.scale))
            ? Math.max(0.4, Math.min(2.4, Number(ap.scale)))
            : undefined,
        label: ap?.label !== undefined ? sanitizePlainString(ap.label, 80) : undefined,
        subLabel: ap?.subLabel !== undefined ? sanitizePlainString(ap.subLabel, 80) : undefined,
        color: ap?.color ? sanitizeColorString(ap.color, '#0f172a') : undefined,
        liquidColor: ap?.liquidColor ? sanitizeColorString(ap.liquidColor, '#38bdf8') : undefined,
        atomicNumber:
          ap?.atomicNumber !== undefined && Number.isFinite(Number(ap.atomicNumber))
            ? Math.max(1, Math.min(36, Math.round(Number(ap.atomicNumber))))
            : undefined,
        labelDx:
          ap?.labelDx !== undefined && Number.isFinite(Number(ap.labelDx))
            ? Math.max(-200, Math.min(200, Number(ap.labelDx)))
            : undefined,
        labelDy:
          ap?.labelDy !== undefined && Number.isFinite(Number(ap.labelDy))
            ? Math.max(-200, Math.min(200, Number(ap.labelDy)))
            : undefined,
        hideLabel: Boolean(ap?.hideLabel),
      }))
    : [];

  const annotations = Array.isArray(s.annotations)
    ? s.annotations.slice(0, 80).map((an, idx) => ({
        id: sanitizePlainString(an?.id, 40) || `can_${idx + 1}`,
        x: Number.isFinite(Number(an?.x)) ? Math.max(0, Math.min(width, Number(an.x))) : 0,
        y: Number.isFinite(Number(an?.y)) ? Math.max(0, Math.min(height, Number(an.y))) : 0,
        text: sanitizePlainString(an?.text, 300),
        color: an?.color ? sanitizeColorString(an.color, '#0f172a') : undefined,
        fontSize:
          an?.fontSize !== undefined && Number.isFinite(Number(an.fontSize))
            ? Math.max(8, Math.min(28, Number(an.fontSize)))
            : undefined,
        fontWeight: an?.fontWeight === 'normal' ? ('normal' as const) : an?.fontWeight === 'bold' ? ('bold' as const) : undefined,
        boxStyle:
          an?.boxStyle === 'solid' || an?.boxStyle === 'dashed' || an?.boxStyle === 'none' ? an.boxStyle : undefined,
        borderColor: an?.borderColor ? sanitizeColorString(an.borderColor, '#0f172a') : undefined,
        bgColor: an?.bgColor ? sanitizeColorString(an.bgColor, 'transparent') : undefined,
        borderRadius:
          an?.borderRadius !== undefined && Number.isFinite(Number(an.borderRadius))
            ? Math.max(0, Math.min(20, Number(an.borderRadius)))
            : undefined,
        padding:
          an?.padding !== undefined && Number.isFinite(Number(an.padding))
            ? Math.max(2, Math.min(20, Number(an.padding)))
            : undefined,
      }))
    : [];

  return {
    presetKey: s.presetKey ? sanitizePlainString(s.presetKey, 80) : undefined,
    domain,
    width,
    height,
    numeralMode,
    showGrid: Boolean(s.showGrid),
    showImplicitCarbons: Boolean(s.showImplicitCarbons),
    showBondAngles: Boolean(s.showBondAngles),
    atoms,
    bonds,
    arrows,
    apparatus,
    annotations,
  };
}

const ALLOWED_ALGEBRA_DOMAINS = new Set<AlgebraDomain>([
  'foundations_arithmetic',
  'linear_equations_systems',
  'inequalities_intervals',
  'polynomials_functions',
  'complex_numbers_argand',
  'matrices_determinants',
  'sequences_conics',
]);

const LEGACY_ALGEBRA_DOMAIN_MAP: Record<string, AlgebraDomain> = {
  functions_graphs: 'polynomials_functions',
  calculus_tangents: 'polynomials_functions',
  inequalities_systems: 'inequalities_intervals',
  number_lines_intervals: 'inequalities_intervals',
  statistics_probability: 'foundations_arithmetic',
  matrices_vectors: 'matrices_determinants',
};

const ALLOWED_ALGEBRA_MODES = new Set<AlgebraDiagramMode>([
  'cartesian',
  'number_line',
  'argand_plane',
  'balance_scale',
  'matrix_panel',
  'function_table',
  'venn',
  'chart',
]);

const ALLOWED_VENN_REGIONS = new Set(['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC', 'U']);

export function sanitizeAlgebraSceneServer(raw: unknown): AlgebraScene | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Record<string, unknown>;
  const width = Math.max(240, Math.min(960, Number(s.width) || 540));
  const height = Math.max(180, Math.min(720, Number(s.height) || 340));
  const rawDomain = typeof s.domain === 'string' ? s.domain : '';
  const domain: AlgebraDomain = ALLOWED_ALGEBRA_DOMAINS.has(rawDomain as AlgebraDomain)
    ? (rawDomain as AlgebraDomain)
    : LEGACY_ALGEBRA_DOMAIN_MAP[rawDomain] || 'polynomials_functions';
  const mode: AlgebraDiagramMode =
    typeof s.mode === 'string' && ALLOWED_ALGEBRA_MODES.has(s.mode as AlgebraDiagramMode)
      ? (s.mode as AlgebraDiagramMode)
      : 'cartesian';
  const numeralMode = s.numeralMode === 'western' ? 'western' : 'arabic_indic';
  const axisLang: 'ar' | 'en' = s.axisLang === 'en' ? 'en' : 'ar';

  const rawXMin = Number.isFinite(Number(s.xMin)) ? Number(s.xMin) : -6;
  const rawXMax = Number.isFinite(Number(s.xMax)) ? Number(s.xMax) : 6;
  const xMin = Math.max(-1000, Math.min(999, rawXMin));
  const xMax = Math.max(xMin + 0.1, Math.min(1000, rawXMax));

  const rawYMin = Number.isFinite(Number(s.yMin)) ? Number(s.yMin) : -5;
  const rawYMax = Number.isFinite(Number(s.yMax)) ? Number(s.yMax) : 5;
  const yMin = Math.max(-1000, Math.min(999, rawYMin));
  const yMax = Math.max(yMin + 0.1, Math.min(1000, rawYMax));

  const stepX = Math.max(0.05, Math.min(500, Number(s.stepX) || 1));
  const stepY = Math.max(0.05, Math.min(500, Number(s.stepY) || 1));

  const clampNum = (v: unknown, fb = 0, min = -1000, max = 1000) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
  };

  const functions: AlgebraFunctionCurve[] = Array.isArray(s.functions)
    ? s.functions.slice(0, 12).map((c: any, idx: number) => ({
        id: sanitizePlainString(c?.id || `fn_${idx}`, 48),
        expression: sanitizePlainString(c?.expression || 'x^2', 160),
        label: c?.label ? sanitizePlainString(c.label, 80) : undefined,
        color: sanitizeColorString(c?.color, '#1d4ed8'),
        style: c?.style === 'dashed' ? 'dashed' : 'solid',
        domainMin:
          c?.domainMin !== undefined && Number.isFinite(Number(c.domainMin))
            ? clampNum(c.domainMin)
            : undefined,
        domainMax:
          c?.domainMax !== undefined && Number.isFinite(Number(c.domainMax))
            ? clampNum(c.domainMax)
            : undefined,
        fillToAxis:
          c?.fillToAxis === 'above' || c?.fillToAxis === 'below' ? c.fillToAxis : 'none',
        fillFromX:
          c?.fillFromX !== undefined && Number.isFinite(Number(c.fillFromX))
            ? clampNum(c.fillFromX)
            : undefined,
        fillToX:
          c?.fillToX !== undefined && Number.isFinite(Number(c.fillToX))
            ? clampNum(c.fillToX)
            : undefined,
        fillColor: c?.fillColor ? sanitizeColorString(c.fillColor, '#3b82f6') : undefined,
        showRoots: Boolean(c?.showRoots),
        showExtrema: Boolean(c?.showExtrema),
        tangentAtX:
          c?.tangentAtX !== undefined && Number.isFinite(Number(c.tangentAtX))
            ? clampNum(c.tangentAtX)
            : undefined,
        tangentColor: c?.tangentColor ? sanitizeColorString(c.tangentColor, '#dc2626') : undefined,
        labelDx:
          c?.labelDx !== undefined && Number.isFinite(Number(c.labelDx))
            ? clampNum(c.labelDx, 0, -240, 240)
            : undefined,
        labelDy:
          c?.labelDy !== undefined && Number.isFinite(Number(c.labelDy))
            ? clampNum(c.labelDy, 0, -240, 240)
            : undefined,
        hideLabel: Boolean(c?.hideLabel),
      }))
    : [];

  const points: AlgebraPoint[] = Array.isArray(s.points)
    ? s.points.slice(0, 40).map((p: any, idx: number) => ({
        id: sanitizePlainString(p?.id || `pt_${idx}`, 48),
        x: clampNum(p?.x, 0),
        y: clampNum(p?.y, 0),
        label: p?.label ? sanitizePlainString(p.label, 60) : undefined,
        kind:
          p?.kind === 'open' || p?.kind === 'root' || p?.kind === 'vertex' || p?.kind === 'origin'
            ? p.kind
            : 'solid',
        color: p?.color ? sanitizeColorString(p.color, '#0f172a') : undefined,
        showCoords: Boolean(p?.showCoords),
        labelDx:
          p?.labelDx !== undefined && Number.isFinite(Number(p.labelDx))
            ? clampNum(p.labelDx, 0, -200, 200)
            : undefined,
        labelDy:
          p?.labelDy !== undefined && Number.isFinite(Number(p.labelDy))
            ? clampNum(p.labelDy, 0, -200, 200)
            : undefined,
        hideLabel: Boolean(p?.hideLabel),
      }))
    : [];

  const segments: AlgebraSegment[] = Array.isArray(s.segments)
    ? s.segments.slice(0, 30).map((sg: any, idx: number) => ({
        id: sanitizePlainString(sg?.id || `seg_${idx}`, 48),
        x1: clampNum(sg?.x1, 0),
        y1: clampNum(sg?.y1, 0),
        x2: clampNum(sg?.x2, 1),
        y2: clampNum(sg?.y2, 1),
        style:
          sg?.style === 'dashed' ||
          sg?.style === 'ray' ||
          sg?.style === 'vector' ||
          sg?.style === 'asymptote'
            ? sg.style
            : 'solid',
        color: sg?.color ? sanitizeColorString(sg.color, '#0f172a') : undefined,
        label: sg?.label ? sanitizePlainString(sg.label, 60) : undefined,
        arrowEnd: Boolean(sg?.arrowEnd),
        labelDx:
          sg?.labelDx !== undefined && Number.isFinite(Number(sg.labelDx))
            ? clampNum(sg.labelDx, 0, -240, 240)
            : undefined,
        labelDy:
          sg?.labelDy !== undefined && Number.isFinite(Number(sg.labelDy))
            ? clampNum(sg.labelDy, 0, -240, 240)
            : undefined,
        hideLabel: Boolean(sg?.hideLabel),
      }))
    : [];

  const intervals: AlgebraNumberLineInterval[] = Array.isArray(s.intervals)
    ? s.intervals.slice(0, 12).map((iv: any, idx: number) => ({
        id: sanitizePlainString(iv?.id || `nl_${idx}`, 48),
        from:
          iv?.from === null || iv?.from === undefined || !Number.isFinite(Number(iv.from))
            ? null
            : clampNum(iv.from, -2),
        to:
          iv?.to === null || iv?.to === undefined || !Number.isFinite(Number(iv.to))
            ? null
            : clampNum(iv.to, 3),
        fromInclusive: Boolean(iv?.fromInclusive),
        toInclusive: Boolean(iv?.toInclusive),
        yOffset:
          iv?.yOffset !== undefined && Number.isFinite(Number(iv.yOffset))
            ? clampNum(iv.yOffset, 0, -160, 160)
            : undefined,
        color: iv?.color ? sanitizeColorString(iv.color, '#1d4ed8') : undefined,
        label: iv?.label ? sanitizePlainString(iv.label, 60) : undefined,
      }))
    : [];

  const inequalities: AlgebraInequalityRegion[] | undefined = Array.isArray(s.inequalities)
    ? s.inequalities.slice(0, 8).map((ineq: any, idx: number) => ({
        id: sanitizePlainString(ineq?.id || `ineq_${idx}`, 48),
        expression: sanitizePlainString(ineq?.expression || 'x', 160),
        relation:
          ineq?.relation === 'lt' ||
          ineq?.relation === 'lte' ||
          ineq?.relation === 'gt' ||
          ineq?.relation === 'gte'
            ? ineq.relation
            : 'gte',
        color: ineq?.color ? sanitizeColorString(ineq.color, '#2563eb') : undefined,
        label: ineq?.label ? sanitizePlainString(ineq.label, 60) : undefined,
      }))
    : undefined;

  const venn: AlgebraVennConfig | undefined =
    s.venn && typeof s.venn === 'object'
      ? {
          sets: (s.venn as any).sets === 3 ? 3 : 2,
          universalLabel: sanitizePlainString((s.venn as any).universalLabel || 'ش', 24),
          labelA: sanitizePlainString((s.venn as any).labelA || 'س', 24),
          labelB: sanitizePlainString((s.venn as any).labelB || 'ص', 24),
          labelC: (s.venn as any).labelC ? sanitizePlainString((s.venn as any).labelC, 24) : undefined,
          regionTextU: (s.venn as any).regionTextU ? sanitizePlainString((s.venn as any).regionTextU, 40) : undefined,
          regionTextA: (s.venn as any).regionTextA ? sanitizePlainString((s.venn as any).regionTextA, 40) : undefined,
          regionTextB: (s.venn as any).regionTextB ? sanitizePlainString((s.venn as any).regionTextB, 40) : undefined,
          regionTextAB: (s.venn as any).regionTextAB ? sanitizePlainString((s.venn as any).regionTextAB, 40) : undefined,
          regionTextC: (s.venn as any).regionTextC ? sanitizePlainString((s.venn as any).regionTextC, 40) : undefined,
          regionTextAC: (s.venn as any).regionTextAC ? sanitizePlainString((s.venn as any).regionTextAC, 40) : undefined,
          regionTextBC: (s.venn as any).regionTextBC ? sanitizePlainString((s.venn as any).regionTextBC, 40) : undefined,
          regionTextABC: (s.venn as any).regionTextABC ? sanitizePlainString((s.venn as any).regionTextABC, 40) : undefined,
          shadedRegions: Array.isArray((s.venn as any).shadedRegions)
            ? ((s.venn as any).shadedRegions as unknown[])
                .filter((r): r is 'A' | 'B' | 'C' | 'AB' | 'AC' | 'BC' | 'ABC' | 'U' =>
                  typeof r === 'string' && ALLOWED_VENN_REGIONS.has(r)
                )
                .slice(0, 8)
            : undefined,
          accentColor: (s.venn as any).accentColor
            ? sanitizeColorString((s.venn as any).accentColor, '#1d4ed8')
            : undefined,
        }
      : undefined;

  const chartBars: AlgebraBarItem[] | undefined = Array.isArray(s.chartBars)
    ? s.chartBars.slice(0, 16).map((b: any, idx: number) => ({
        id: sanitizePlainString(b?.id || `bar_${idx}`, 48),
        label: sanitizePlainString(b?.label || `${idx + 1}`, 40),
        value: Math.max(-10000, Math.min(10000, Number(b?.value) || 0)),
        color: b?.color ? sanitizeColorString(b.color, '#2563eb') : undefined,
      }))
    : undefined;

  const bellCurve: AlgebraBellCurveConfig | undefined =
    s.bellCurve && typeof s.bellCurve === 'object'
      ? {
          mean: clampNum((s.bellCurve as any).mean, 0, -500, 500),
          stdDev: Math.max(0.1, Math.min(200, Number((s.bellCurve as any).stdDev) || 1)),
          shadeFromZ:
            (s.bellCurve as any).shadeFromZ !== undefined &&
            Number.isFinite(Number((s.bellCurve as any).shadeFromZ))
              ? clampNum((s.bellCurve as any).shadeFromZ, -1, -5, 5)
              : undefined,
          shadeToZ:
            (s.bellCurve as any).shadeToZ !== undefined &&
            Number.isFinite(Number((s.bellCurve as any).shadeToZ))
              ? clampNum((s.bellCurve as any).shadeToZ, 1, -5, 5)
              : undefined,
          showStdMarkers: Boolean((s.bellCurve as any).showStdMarkers),
          label: (s.bellCurve as any).label ? sanitizePlainString((s.bellCurve as any).label, 60) : undefined,
        }
      : undefined;

  const sanitizeMatrixRows = (rawRows: unknown): string[][] =>
    Array.isArray(rawRows)
      ? rawRows.slice(0, 5).map((r: any) =>
          Array.isArray(r)
            ? r.slice(0, 5).map((cell: any) => sanitizePlainString(String(cell ?? ''), 24))
            : []
        )
      : [['1', '0'], ['0', '1']];

  const numberLineJumps: AlgebraNumberLineJump[] | undefined = Array.isArray(s.numberLineJumps)
    ? s.numberLineJumps.slice(0, 12).map((jp: any, idx: number) => ({
        id: sanitizePlainString(jp?.id || `jp_${idx}`, 48),
        from: clampNum(jp?.from, 0),
        to: clampNum(jp?.to, 3),
        label: jp?.label ? sanitizePlainString(jp.label, 40) : undefined,
        color: jp?.color ? sanitizeColorString(jp.color, '#1d4ed8') : undefined,
        arcDirection: jp?.arcDirection === 'down' ? 'down' : 'up',
      }))
    : undefined;

  const complexNumbers: AlgebraComplexNumber[] | undefined = Array.isArray(s.complexNumbers)
    ? s.complexNumbers.slice(0, 16).map((cn: any, idx: number) => ({
        id: sanitizePlainString(cn?.id || `cx_${idx}`, 48),
        re: clampNum(cn?.re, 1),
        im: clampNum(cn?.im, 1),
        label: cn?.label ? sanitizePlainString(cn.label, 60) : undefined,
        color: cn?.color ? sanitizeColorString(cn.color, '#1d4ed8') : undefined,
        showPolar: Boolean(cn?.showPolar),
        showProjections: cn?.showProjections !== false,
        showConjugate: Boolean(cn?.showConjugate),
        dashed: Boolean(cn?.dashed),
        labelDx:
          cn?.labelDx !== undefined && Number.isFinite(Number(cn.labelDx))
            ? clampNum(cn.labelDx, 0, -240, 240)
            : undefined,
        labelDy:
          cn?.labelDy !== undefined && Number.isFinite(Number(cn.labelDy))
            ? clampNum(cn.labelDy, 0, -240, 240)
            : undefined,
        hideLabel: Boolean(cn?.hideLabel),
      }))
    : undefined;

  const argandCircleRadius =
    s.argandCircleRadius !== undefined && Number.isFinite(Number(s.argandCircleRadius))
      ? Math.max(0.2, Math.min(500, Number(s.argandCircleRadius)))
      : undefined;

  const balanceScale: AlgebraBalanceConfig | undefined =
    s.balanceScale && typeof s.balanceScale === 'object'
      ? {
          unknownSymbol: sanitizePlainString((s.balanceScale as any).unknownSymbol || 'س', 8) || 'س',
          leftXCount: clampNum((s.balanceScale as any).leftXCount, 2, 0, 12),
          leftConst: clampNum((s.balanceScale as any).leftConst, 3, -100, 100),
          rightXCount: clampNum((s.balanceScale as any).rightXCount, 0, 0, 12),
          rightConst: clampNum((s.balanceScale as any).rightConst, 11, -100, 100),
          leftLabel: (s.balanceScale as any).leftLabel
            ? sanitizePlainString((s.balanceScale as any).leftLabel, 60)
            : undefined,
          rightLabel: (s.balanceScale as any).rightLabel
            ? sanitizePlainString((s.balanceScale as any).rightLabel, 60)
            : undefined,
          tilt:
            (s.balanceScale as any).tilt === 'left_heavy' ||
            (s.balanceScale as any).tilt === 'right_heavy'
              ? (s.balanceScale as any).tilt
              : 'balanced',
          accentColor: (s.balanceScale as any).accentColor
            ? sanitizeColorString((s.balanceScale as any).accentColor, '#1d4ed8')
            : undefined,
        }
      : undefined;

  const functionTable: AlgebraFunctionTableConfig | undefined =
    s.functionTable && typeof s.functionTable === 'object'
      ? {
          title: (s.functionTable as any).title
            ? sanitizePlainString((s.functionTable as any).title, 80)
            : undefined,
          ruleLabel: (s.functionTable as any).ruleLabel
            ? sanitizePlainString((s.functionTable as any).ruleLabel, 80)
            : undefined,
          inputHeader: sanitizePlainString((s.functionTable as any).inputHeader || 'س', 32),
          outputHeader: sanitizePlainString((s.functionTable as any).outputHeader || 'ص', 32),
          rows: Array.isArray((s.functionTable as any).rows)
            ? (s.functionTable as any).rows.slice(0, 10).map((rw: any) => ({
                input: sanitizePlainString(String(rw?.input ?? ''), 32),
                output: sanitizePlainString(String(rw?.output ?? ''), 32),
              }))
            : [],
          accentColor: (s.functionTable as any).accentColor
            ? sanitizeColorString((s.functionTable as any).accentColor, '#1d4ed8')
            : undefined,
        }
      : undefined;

  const matrix: AlgebraMatrixBlock | undefined =
    s.matrix && typeof s.matrix === 'object'
      ? {
          id: sanitizePlainString((s.matrix as any).id || 'mat_1', 48),
          title: (s.matrix as any).title ? sanitizePlainString((s.matrix as any).title, 48) : undefined,
          leftLabel: (s.matrix as any).leftLabel
            ? sanitizePlainString((s.matrix as any).leftLabel, 24)
            : undefined,
          scalarLeft: (s.matrix as any).scalarLeft
            ? sanitizePlainString((s.matrix as any).scalarLeft, 16)
            : undefined,
          brackets:
            (s.matrix as any).brackets === 'determinant' ||
            (s.matrix as any).brackets === 'round' ||
            (s.matrix as any).brackets === 'augmented'
              ? (s.matrix as any).brackets
              : 'square',
          rows: sanitizeMatrixRows((s.matrix as any).rows),
          operatorRight: (s.matrix as any).operatorRight
            ? sanitizePlainString((s.matrix as any).operatorRight, 12)
            : undefined,
          secondRows: Array.isArray((s.matrix as any).secondRows)
            ? sanitizeMatrixRows((s.matrix as any).secondRows)
            : undefined,
          resultLabel: (s.matrix as any).resultLabel
            ? sanitizePlainString((s.matrix as any).resultLabel, 40)
            : undefined,
          resultRows: Array.isArray((s.matrix as any).resultRows)
            ? sanitizeMatrixRows((s.matrix as any).resultRows)
            : undefined,
        }
      : undefined;

  const annotations: AlgebraAnnotation[] = Array.isArray(s.annotations)
    ? s.annotations.slice(0, 24).map((an: any, idx: number) => ({
        id: sanitizePlainString(an?.id || `ann_${idx}`, 48),
        x: Math.max(-1000, Math.min(1000, Number(an?.x) || 0)),
        y: Math.max(-1000, Math.min(1000, Number(an?.y) || 0)),
        text: sanitizePlainString(an?.text || '', 120),
        color: an?.color ? sanitizeColorString(an.color, '#0f172a') : undefined,
        fontSize:
          an?.fontSize !== undefined && Number.isFinite(Number(an.fontSize))
            ? Math.max(8, Math.min(28, Number(an.fontSize)))
            : undefined,
        fontWeight: an?.fontWeight === 'bold' ? 'bold' : 'normal',
        boxStyle:
          an?.boxStyle === 'solid' || an?.boxStyle === 'dashed' ? an.boxStyle : 'none',
        borderColor: an?.borderColor ? sanitizeColorString(an.borderColor, '#94a3b8') : undefined,
        bgColor: an?.bgColor ? sanitizeColorString(an.bgColor, '#ffffff') : undefined,
      }))
    : [];

  const parameters: AlgebraParameter[] | undefined = Array.isArray(s.parameters)
    ? s.parameters.slice(0, 8).map((pr: any, idx: number) => {
        const min = clampNum(pr?.min, -10, -500, 500);
        const max = Math.max(min + 0.1, clampNum(pr?.max, 10, -500, 500));
        const step = Math.max(0.01, Math.min(50, Number(pr?.step) || 0.5));
        const rawVal = clampNum(pr?.value, 1, min, max);
        return {
          id: sanitizePlainString(pr?.id || `par_${idx}`, 48),
          symbolAr: sanitizePlainString(pr?.symbolAr || 'أ', 8) || 'أ',
          symbolEn: sanitizePlainString(pr?.symbolEn || 'a', 8).replace(/[^a-zA-Z]/g, '') || 'a',
          value: rawVal,
          min,
          max,
          step,
        };
      })
    : undefined;

  return {
    presetKey: s.presetKey ? sanitizePlainString(s.presetKey, 80) : undefined,
    domain,
    mode,
    width,
    height,
    numeralMode,
    axisLang,
    xMin,
    xMax,
    yMin,
    yMax,
    stepX,
    stepY,
    showGrid: s.showGrid !== false,
    showAxes: s.showAxes !== false,
    showAxisNumbers: s.showAxisNumbers !== false,
    xAxisLabel: s.xAxisLabel ? sanitizePlainString(s.xAxisLabel, 40) : undefined,
    yAxisLabel: s.yAxisLabel ? sanitizePlainString(s.yAxisLabel, 60) : undefined,
    parameters,
    functions,
    points,
    segments,
    intervals,
    numberLineJumps,
    inequalities,
    complexNumbers,
    argandCircleRadius,
    argandPolygonConnect: Boolean(s.argandPolygonConnect),
    balanceScale,
    functionTable,
    venn,
    chartBars,
    chartKind:
      s.chartKind === 'histogram' || s.chartKind === 'bell_curve' ? s.chartKind : 'bar',
    bellCurve,
    matrix,
    annotations,
  };
}

const ALLOWED_HEADER_LAYOUTS = new Set([
  'three_column',
  'boxed_table',
  'banner_top',
  'minimal_academic',
  'split_emblem',
  'sidebar_stripe',
  'oxford_ledger',
  'compact_two_up_bar',
  'crest_centered_framed',
  'dual_corner_cards',
  'certificate_ribbon_bar',
  'schedule_grid_header',
  'ministry_crest_ledger',
  'university_senate',
  'bilingual_split_bar',
  'clean_rubric_grid',
  'sovereign_crest_bar',
  'cambridge_editorial',
  'arabic_ministry_royal',
  'stem_lab_blueprint',
  'bilingual_dual_crest',
]);

const ALLOWED_BORDER_STYLES = new Set<BorderFrameStyle>([
  'classic_double',
  'academic_single',
  'modern_corner',
  'ornate_official',
  'top_bottom_accent',
  'shadow_official',
  'royal_double_box',
  'corner_brackets',
  'header_rule_double',
  'ribbon_frame',
  'dotted_worksheet',
  'minimal_none',
  'engraved_double',
  'inner_hairline_box',
  'editorial_rule_sides',
  'side_accent_bar',
  'harvard_classic_inset',
  'minimal_footer_rule',
]);

const ALLOWED_QUESTION_TYPES = new Set<QuestionType>([
  'mcq_single',
  'mcq_multi',
  'mcq_justify',
  'true_false',
  'true_false_justify',
  'fill_blank',
  'word_bank_fill',
  'cloze_passage',
  'error_correction',
  'find_mistake',
  'scientific_term',
  'cause_effect',
  'rewrite_transform',
  'matching',
  'ordering',
  'classification',
  'short_answer',
  'short_essay',
  'long_essay',
  'definition',
  'case_study',
  'reading_passage',
  'grammar_parsing',
  'poetry_rhetoric',
  'dialogue_completion',
  'translation',
  'mathematics',
  'proof_geometry',
  'graph_plot',
  'word_problem',
  'equations',
  'diagram_label',
  'map_chart_label',
  'image_based',
  'listening_prompt',
  'coding',
  'regular_table',
  'data_table',
  'table_completion',
  'assertion_reason',
  'comparison',
  'bloom_application',
  'bloom_analysis',
  'bloom_synthesis',
  'bloom_evaluation',
  'venn_diagram',
  'timeline_order',
  'situation_response',
  'punctuation_fix',
  'sentence_combining',
]);

const ALLOWED_BLOOM_LEVELS = new Set<BloomLevel>([
  'remember',
  'understand',
  'apply',
  'analyze',
  'evaluate',
  'create',
]);

const ALLOWED_PAGE_NUMBER_STYLES = new Set([
  'arabic_of',
  'english_of',
  'dashes',
  'parentheses',
  'simple',
]);

const ALLOWED_IMAGE_SIZES = new Set<QuestionImageSize>(['large', 'medium', 'compact', 'tiny']);

export function sanitizeQuestionImageSize(val: unknown): QuestionImageSize | undefined {
  if (typeof val === 'string' && ALLOWED_IMAGE_SIZES.has(val as QuestionImageSize)) {
    return val as QuestionImageSize;
  }
  return undefined;
}

export function sanitizeExamTemplateInput(
  raw: unknown,
  fallback: ExamTemplateConfig
): ExamTemplateConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const t = raw as Partial<ExamTemplateConfig>;
  return {
    ...fallback,
    examTitle: t.examTitle !== undefined ? sanitizePlainString(t.examTitle, 240) : fallback.examTitle,
    institutionName:
      t.institutionName !== undefined ? sanitizePlainString(t.institutionName, 240) : fallback.institutionName,
    confidentialityLabel:
      t.confidentialityLabel !== undefined
        ? sanitizePlainString(t.confidentialityLabel, 140)
        : fallback.confidentialityLabel,
    showInstitutionName:
      t.showInstitutionName !== undefined
        ? Boolean(t.showInstitutionName)
        : fallback.showInstitutionName ?? true,
    showExamTitle: t.showExamTitle !== undefined ? Boolean(t.showExamTitle) : fallback.showExamTitle ?? true,
    showConfidentialityLabel:
      t.showConfidentialityLabel !== undefined
        ? Boolean(t.showConfidentialityLabel)
        : fallback.showConfidentialityLabel ?? true,
    showVersionBadge:
      t.showVersionBadge !== undefined ? Boolean(t.showVersionBadge) : fallback.showVersionBadge ?? true,
    hideMasterCopyBadge:
      t.hideMasterCopyBadge !== undefined
        ? Boolean(t.hideMasterCopyBadge)
        : fallback.hideMasterCopyBadge ?? false,
    customMasterBadgeText:
      t.customMasterBadgeText !== undefined
        ? sanitizePlainString(t.customMasterBadgeText, 60)
        : fallback.customMasterBadgeText,
    logoUrl: t.logoUrl !== undefined ? sanitizeMediaUrl(t.logoUrl) : fallback.logoUrl,
    headerLayout:
      typeof t.headerLayout === 'string' && ALLOWED_HEADER_LAYOUTS.has(t.headerLayout)
        ? t.headerLayout
        : fallback.headerLayout,
    headerAccentTone:
      t.headerAccentTone === 'classic_ink' ||
      t.headerAccentTone === 'navy_academic' ||
      t.headerAccentTone === 'emerald_heritage'
        ? t.headerAccentTone
        : fallback.headerAccentTone,
    layoutColumns: t.layoutColumns === 2 ? 2 : 1,
    questionNumberStyle:
      t.questionNumberStyle === 's_colon' ||
      t.questionNumberStyle === 'q_dot' ||
      t.questionNumberStyle === 'paren' ||
      t.questionNumberStyle === 'dot'
        ? t.questionNumberStyle
        : fallback.questionNumberStyle,
    sectionDividerStyle:
      t.sectionDividerStyle === 'band' ||
      t.sectionDividerStyle === 'underline' ||
      t.sectionDividerStyle === 'boxed' ||
      t.sectionDividerStyle === 'minimal'
        ? t.sectionDividerStyle
        : fallback.sectionDividerStyle,
    headerBoxes: Array.isArray(t.headerBoxes)
      ? t.headerBoxes.slice(0, 12).map((b, i) => ({
          id: sanitizePlainString(b?.id, 40) || `hb_${i}`,
          side: b?.side === 'right' || b?.side === 'center' || b?.side === 'left' ? b.side : 'right',
          label: sanitizePlainString(b?.label, 80),
          value: sanitizePlainString(b?.value, 160),
        }))
      : fallback.headerBoxes,
    showStudentBlock: t.showStudentBlock !== undefined ? Boolean(t.showStudentBlock) : fallback.showStudentBlock,
    studentFields: Array.isArray(t.studentFields)
      ? t.studentFields.slice(0, 12).map((f, i) => ({
          id: sanitizePlainString(f?.id, 40) || `sf_${i}`,
          label: sanitizePlainString(f?.label, 80),
          valueMode:
            f?.valueMode === 'blank_dots' || f?.valueMode === 'blank_boxes' || f?.valueMode === 'prefilled'
              ? f.valueMode
              : 'blank_dots',
          prefilledValue:
            f?.prefilledValue !== undefined ? sanitizePlainString(f.prefilledValue, 140) : undefined,
          width: f?.width === 'third' || f?.width === 'half' || f?.width === 'full' ? f.width : 'half',
        }))
      : fallback.studentFields,
    studentBoxCount:
      t.studentBoxCount !== undefined && Number.isFinite(Number(t.studentBoxCount))
        ? Math.max(4, Math.min(8, Math.round(Number(t.studentBoxCount))))
        : fallback.studentBoxCount ?? 6,
    studentBoxSize:
      t.studentBoxSize === 'standard' || t.studentBoxSize === 'large'
        ? t.studentBoxSize
        : fallback.studentBoxSize ?? 'large',
    showInstructions: t.showInstructions !== undefined ? Boolean(t.showInstructions) : fallback.showInstructions,
    instructionsHtml:
      t.instructionsHtml !== undefined
        ? sanitizeRichHtmlServer(t.instructionsHtml, 8000)
        : fallback.instructionsHtml,
    showConstantsStrip:
      t.showConstantsStrip !== undefined ? Boolean(t.showConstantsStrip) : fallback.showConstantsStrip,
    constantsStripTitle:
      t.constantsStripTitle !== undefined
        ? sanitizePlainString(t.constantsStripTitle, 140)
        : fallback.constantsStripTitle,
    constantsStripText:
      t.constantsStripText !== undefined
        ? sanitizePlainString(t.constantsStripText, 800)
        : fallback.constantsStripText,
    borderStyle:
      typeof t.borderStyle === 'string' && ALLOWED_BORDER_STYLES.has(t.borderStyle as BorderFrameStyle)
        ? (t.borderStyle as BorderFrameStyle)
        : fallback.borderStyle,
    pageNumberStyle:
      typeof t.pageNumberStyle === 'string' && ALLOWED_PAGE_NUMBER_STYLES.has(t.pageNumberStyle)
        ? t.pageNumberStyle
        : fallback.pageNumberStyle,
    showWatermark: t.showWatermark !== undefined ? Boolean(t.showWatermark) : fallback.showWatermark,
    watermarkText:
      t.watermarkText !== undefined ? sanitizePlainString(t.watermarkText, 100) : fallback.watermarkText,
    watermarkImageUrl:
      t.watermarkImageUrl !== undefined ? sanitizeMediaUrl(t.watermarkImageUrl) : fallback.watermarkImageUrl,
    watermarkStyle:
      t.watermarkStyle === 'diagonal' ||
      t.watermarkStyle === 'horizontal' ||
      t.watermarkStyle === 'tiled_grid' ||
      t.watermarkStyle === 'corner_stamp'
        ? t.watermarkStyle
        : fallback.watermarkStyle,
    watermarkOpacity:
      t.watermarkOpacity !== undefined && Number.isFinite(Number(t.watermarkOpacity))
        ? Math.max(0.02, Math.min(0.4, Number(t.watermarkOpacity)))
        : fallback.watermarkOpacity,
    showQrCode: t.showQrCode !== undefined ? Boolean(t.showQrCode) : fallback.showQrCode,
    showBarcode: t.showBarcode !== undefined ? Boolean(t.showBarcode) : fallback.showBarcode ?? true,
    barcodeStyle:
      t.barcodeStyle === 'linear' || t.barcodeStyle === 'square'
        ? t.barcodeStyle
        : fallback.barcodeStyle ?? 'square',
    barcodeCustomLabel:
      t.barcodeCustomLabel !== undefined
        ? sanitizePlainString(t.barcodeCustomLabel, 36).replace(/[^\x20-\x7E]/g, '')
        : fallback.barcodeCustomLabel,
    paperGradingMode:
      t.paperGradingMode === 'in_paper' || t.paperGradingMode === 'external_sheet'
        ? t.paperGradingMode
        : fallback.paperGradingMode ?? 'in_paper',
    hideQuestionMarks:
      t.hideQuestionMarks !== undefined ? Boolean(t.hideQuestionMarks) : fallback.hideQuestionMarks,
    showBloomLevel:
      t.showBloomLevel !== undefined ? Boolean(t.showBloomLevel) : fallback.showBloomLevel ?? false,
    marksGridPlacement:
      t.marksGridPlacement === 'top' || t.marksGridPlacement === 'bottom'
        ? t.marksGridPlacement
        : fallback.marksGridPlacement ?? 'top',
    showExaminerMarksGrid:
      t.showExaminerMarksGrid !== undefined ? Boolean(t.showExaminerMarksGrid) : fallback.showExaminerMarksGrid,
    showQuestionMarkBox:
      t.showQuestionMarkBox !== undefined ? Boolean(t.showQuestionMarkBox) : fallback.showQuestionMarkBox,
    antiCopyProtection:
      t.antiCopyProtection !== undefined ? Boolean(t.antiCopyProtection) : fallback.antiCopyProtection,
    sealedExamMode: t.sealedExamMode !== undefined ? Boolean(t.sealedExamMode) : fallback.sealedExamMode,
    halfPageTwoUp: t.halfPageTwoUp !== undefined ? Boolean(t.halfPageTwoUp) : fallback.halfPageTwoUp,
    answerLinesMode:
      t.answerLinesMode === 'default' ||
      t.answerLinesMode === 'generous_lined' ||
      t.answerLinesMode === 'grid_graph' ||
      t.answerLinesMode === 'rubric_table'
        ? t.answerLinesMode
        : fallback.answerLinesMode,
    pageMarginMm:
      t.pageMarginMm === 'narrow' || t.pageMarginMm === 'wide' || t.pageMarginMm === 'normal'
        ? t.pageMarginMm
        : fallback.pageMarginMm,
    geometryPrintSize:
      t.geometryPrintSize === 'compact' || t.geometryPrintSize === 'wide' || t.geometryPrintSize === 'medium'
        ? t.geometryPrintSize
        : fallback.geometryPrintSize,
    defaultQuestionImageSize:
      sanitizeQuestionImageSize(t.defaultQuestionImageSize) ?? fallback.defaultQuestionImageSize ?? 'medium',
    defaultOptionImageSize:
      sanitizeQuestionImageSize(t.defaultOptionImageSize) ?? fallback.defaultOptionImageSize ?? 'medium',
    fontFamily:
      t.fontFamily === 'ibm_plex' || t.fontFamily === 'amiri' || t.fontFamily === 'plus_jakarta'
        ? t.fontFamily
        : fallback.fontFamily,
    fontSizePt:
      t.fontSizePt !== undefined && Number.isFinite(Number(t.fontSizePt))
        ? Math.max(8, Math.min(18, Number(t.fontSizePt)))
        : fallback.fontSizePt,
    maxQuestionsPerPage:
      t.maxQuestionsPerPage === null
        ? null
        : t.maxQuestionsPerPage !== undefined && Number.isFinite(Number(t.maxQuestionsPerPage))
        ? Math.max(1, Math.min(20, Math.round(Number(t.maxQuestionsPerPage))))
        : fallback.maxQuestionsPerPage,
    footerRight: t.footerRight !== undefined ? sanitizePlainString(t.footerRight, 140) : fallback.footerRight,
    footerCenter: t.footerCenter !== undefined ? sanitizePlainString(t.footerCenter, 140) : fallback.footerCenter,
    footerLeft: t.footerLeft !== undefined ? sanitizePlainString(t.footerLeft, 140) : fallback.footerLeft,
    showFooterSignaturesOnLastPageOnly:
      t.showFooterSignaturesOnLastPageOnly !== undefined
        ? Boolean(t.showFooterSignaturesOnLastPageOnly)
        : fallback.showFooterSignaturesOnLastPageOnly ?? true,
    showClosingWishesOnLastPage:
      t.showClosingWishesOnLastPage !== undefined
        ? Boolean(t.showClosingWishesOnLastPage)
        : fallback.showClosingWishesOnLastPage ?? true,
    closingWishesText:
      t.closingWishesText !== undefined ? sanitizePlainString(t.closingWishesText, 160) : fallback.closingWishesText,
  };
}

function sanitizeMediaPlacement(val: unknown): 'below' | 'right' | 'left' | 'center' | undefined {
  if (val === 'below' || val === 'right' || val === 'left' || val === 'center') return val;
  return undefined;
}

function sanitizeGeometryOrMediaPlacement(val: unknown) {
  if (
    val === 'below' ||
    val === 'side_end' ||
    val === 'side_start' ||
    val === 'right' ||
    val === 'left' ||
    val === 'center'
  ) {
    return val;
  }
  return undefined;
}

function sanitizeImageScalePct(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const n = Number(val);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(15, Math.min(100, Math.round(n)));
}

function sanitizeQuestionOptions(raw: unknown): QuestionOption[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.slice(0, 10).map((opt, idx) => ({
    id: sanitizePlainString(opt?.id, 40) || `opt_${idx + 1}`,
    textHtml: sanitizeRichHtmlServer(opt?.textHtml || '', 8000),
    imageUrl: opt?.imageUrl ? sanitizeMediaUrl(opt.imageUrl) || undefined : undefined,
    imageSize: opt?.imageUrl ? sanitizeQuestionImageSize(opt?.imageSize) : undefined,
    imageScalePct: opt?.imageUrl ? sanitizeImageScalePct(opt?.imageScalePct) : undefined,
    imagePlacement: opt?.imageUrl ? sanitizeMediaPlacement(opt?.imagePlacement) : undefined,
    isCorrect: Boolean(opt?.isCorrect),
  }));
}

function sanitizeSubQuestions(raw: unknown): SubQuestion[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.slice(0, 25).map((sq, idx) => {
    const rawType = sq?.type;
    const safeType =
      typeof rawType === 'string' &&
      rawType !== 'reading_passage' &&
      rawType !== 'case_study' &&
      ALLOWED_QUESTION_TYPES.has(rawType as QuestionType)
        ? (rawType as SubQuestion['type'])
        : 'short_essay';
    return {
      id: sanitizePlainString(sq?.id, 40) || `sq_${idx + 1}`,
      type: safeType,
      stemHtml: sanitizeRichHtmlServer(sq?.stemHtml || '', 15000),
      imageUrl: sq?.imageUrl ? sanitizeMediaUrl(sq.imageUrl) || undefined : undefined,
      imageSize: sq?.imageUrl ? sanitizeQuestionImageSize(sq?.imageSize) : undefined,
      imageScalePct: sq?.imageUrl ? sanitizeImageScalePct(sq?.imageScalePct) : undefined,
      imagePlacement: sq?.imageUrl ? sanitizeMediaPlacement(sq?.imagePlacement) : undefined,
      marks: Number.isFinite(Number(sq?.marks)) ? Math.max(0.25, Math.min(500, Number(sq.marks))) : 1,
      options: sanitizeQuestionOptions(sq?.options),
      lockOptionOrder: typeof sq?.lockOptionOrder === 'boolean' ? sq.lockOptionOrder : undefined,
      correctBoolean: typeof sq?.correctBoolean === 'boolean' ? sq.correctBoolean : undefined,
      matchingPairs: Array.isArray(sq?.matchingPairs)
        ? sq.matchingPairs.slice(0, 20).map((mp: { id?: unknown; promptHtml?: unknown; matchHtml?: unknown }, mIdx: number) => ({
            id: sanitizePlainString(mp?.id, 40) || `mp_${mIdx + 1}`,
            promptHtml: sanitizeRichHtmlServer(mp?.promptHtml || '', 4000),
            matchHtml: sanitizeRichHtmlServer(mp?.matchHtml || '', 4000),
          }))
        : undefined,
      orderingItems: Array.isArray(sq?.orderingItems)
        ? sq.orderingItems.slice(0, 20).map((x: unknown) => sanitizePlainString(x, 300)).filter(Boolean)
        : undefined,
      classificationItems: Array.isArray(sq?.classificationItems)
        ? sq.classificationItems.slice(0, 30).map((ci: { id?: unknown; itemHtml?: unknown; category?: unknown }, cIdx: number) => ({
            id: sanitizePlainString(ci?.id, 40) || `ci_${cIdx + 1}`,
            itemHtml: sanitizeRichHtmlServer(ci?.itemHtml || '', 4000),
            category: sanitizePlainString(ci?.category, 80),
          }))
        : undefined,
      wordBankWords: Array.isArray(sq?.wordBankWords)
        ? sq.wordBankWords.slice(0, 24).map((w: unknown) => sanitizePlainString(w, 80)).filter(Boolean)
        : undefined,
      answerSpaceLines:
        sq?.answerSpaceLines !== undefined && Number.isFinite(Number(sq.answerSpaceLines))
          ? Math.max(0, Math.min(30, Math.round(Number(sq.answerSpaceLines))))
          : undefined,
      drawingBoxHeightMm:
        sq?.drawingBoxHeightMm !== undefined && Number.isFinite(Number(sq.drawingBoxHeightMm))
          ? Math.max(0, Math.min(200, Math.round(Number(sq.drawingBoxHeightMm))))
          : undefined,
      modelAnswerHtml: sanitizeRichHtmlServer(sq?.modelAnswerHtml || '', 15000),
      rubricHtml: sq?.rubricHtml ? sanitizeRichHtmlServer(sq.rubricHtml, 8000) : undefined,
    };
  });
}

export function sanitizeQuestionUpdates(body: Partial<Question>): Partial<Question> {
  const out: Partial<Question> = {};
  if (body.examId !== undefined) out.examId = body.examId ? sanitizePlainString(body.examId, 60) : undefined;
  if (body.bankId !== undefined) out.bankId = body.bankId ? sanitizePlainString(body.bankId, 60) : undefined;
  if (body.sectionId !== undefined) out.sectionId = body.sectionId ? sanitizePlainString(body.sectionId, 60) : undefined;
  if (body.orderIndex !== undefined && Number.isFinite(Number(body.orderIndex))) {
    out.orderIndex = Math.max(0, Math.min(5000, Math.round(Number(body.orderIndex))));
  }
  if (typeof body.type === 'string' && ALLOWED_QUESTION_TYPES.has(body.type as QuestionType)) {
    out.type = body.type as QuestionType;
  }
  if (body.stemHtml !== undefined) out.stemHtml = sanitizeRichHtmlServer(body.stemHtml, 40000);
  if (body.imageUrl !== undefined) out.imageUrl = sanitizeMediaUrl(body.imageUrl) || undefined;
  if (body.imageSize !== undefined) out.imageSize = sanitizeQuestionImageSize(body.imageSize);
  if (body.imageScalePct !== undefined) out.imageScalePct = sanitizeImageScalePct(body.imageScalePct);
  if (body.imagePlacement !== undefined) out.imagePlacement = sanitizeMediaPlacement(body.imagePlacement);
  if (body.geometryShapeId !== undefined) {
    out.geometryShapeId = body.geometryShapeId ? sanitizePlainString(body.geometryShapeId, 60) : undefined;
  }
  const geoPlacement = sanitizeGeometryOrMediaPlacement(body.geometryPlacement);
  if (geoPlacement) out.geometryPlacement = geoPlacement;
  if (body.geometryScalePct !== undefined) out.geometryScalePct = sanitizeImageScalePct(body.geometryScalePct);
  if (body.geometryScene !== undefined) {
    out.geometryScene = sanitizeGeometrySceneServer(body.geometryScene);
  }
  if (body.physicsShapeId !== undefined) {
    out.physicsShapeId = body.physicsShapeId ? sanitizePlainString(body.physicsShapeId, 60) : undefined;
  }
  const phyPlacement = sanitizeGeometryOrMediaPlacement(body.physicsPlacement);
  if (phyPlacement) out.physicsPlacement = phyPlacement;
  if (body.physicsScalePct !== undefined) out.physicsScalePct = sanitizeImageScalePct(body.physicsScalePct);
  if (body.physicsScene !== undefined) {
    out.physicsScene = sanitizePhysicsSceneServer(body.physicsScene);
  }
  if (body.chemistryShapeId !== undefined) {
    out.chemistryShapeId = body.chemistryShapeId ? sanitizePlainString(body.chemistryShapeId, 60) : undefined;
  }
  const chemPlacement = sanitizeGeometryOrMediaPlacement(body.chemistryPlacement);
  if (chemPlacement) out.chemistryPlacement = chemPlacement;
  if (body.chemistryScalePct !== undefined) out.chemistryScalePct = sanitizeImageScalePct(body.chemistryScalePct);
  if (body.chemistryScene !== undefined) {
    out.chemistryScene = sanitizeChemistrySceneServer(body.chemistryScene);
  }
  if (body.algebraShapeId !== undefined) {
    out.algebraShapeId = body.algebraShapeId ? sanitizePlainString(body.algebraShapeId, 60) : undefined;
  }
  const algPlacement = sanitizeGeometryOrMediaPlacement(body.algebraPlacement);
  if (algPlacement) out.algebraPlacement = algPlacement;
  if (body.algebraScalePct !== undefined) out.algebraScalePct = sanitizeImageScalePct(body.algebraScalePct);
  if (body.algebraScene !== undefined) {
    out.algebraScene = sanitizeAlgebraSceneServer(body.algebraScene);
  }
  if (body.marks !== undefined && Number.isFinite(Number(body.marks))) {
    out.marks = Math.max(0.25, Math.min(1000, Number(body.marks)));
  }
  if (body.difficulty === 'easy' || body.difficulty === 'medium' || body.difficulty === 'hard') {
    out.difficulty = body.difficulty;
  }
  if (typeof body.bloomLevel === 'string' && ALLOWED_BLOOM_LEVELS.has(body.bloomLevel as BloomLevel)) {
    out.bloomLevel = body.bloomLevel as BloomLevel;
  }
  if (body.subject !== undefined) out.subject = sanitizePlainString(body.subject, 160);
  if (body.gradeLevel !== undefined) out.gradeLevel = sanitizePlainString(body.gradeLevel, 120);
  if (body.language === 'ar' || body.language === 'en') out.language = body.language;
  if (Array.isArray(body.tags)) {
    out.tags = body.tags.slice(0, 20).map((t) => sanitizePlainString(t, 40)).filter(Boolean);
  }
  if (body.learningObjective !== undefined) {
    out.learningObjective = sanitizePlainString(body.learningObjective, 300);
  }
  if (body.options !== undefined) out.options = sanitizeQuestionOptions(body.options);
  if (typeof body.lockOptionOrder === 'boolean') out.lockOptionOrder = body.lockOptionOrder;
  if (typeof body.correctBoolean === 'boolean') out.correctBoolean = body.correctBoolean;
  if (Array.isArray(body.matchingPairs)) {
    out.matchingPairs = body.matchingPairs.slice(0, 20).map((mp, idx) => ({
      id: sanitizePlainString(mp?.id, 40) || `mp_${idx + 1}`,
      promptHtml: sanitizeRichHtmlServer(mp?.promptHtml || '', 4000),
      matchHtml: sanitizeRichHtmlServer(mp?.matchHtml || '', 4000),
    }));
  }
  if (Array.isArray(body.orderingItems)) {
    out.orderingItems = body.orderingItems.slice(0, 20).map((x) => sanitizePlainString(x, 300)).filter(Boolean);
  }
  if (Array.isArray(body.classificationItems)) {
    out.classificationItems = body.classificationItems.slice(0, 30).map((ci, idx) => ({
      id: sanitizePlainString(ci?.id, 40) || `ci_${idx + 1}`,
      itemHtml: sanitizeRichHtmlServer(ci?.itemHtml || '', 4000),
      category: sanitizePlainString(ci?.category, 80),
    }));
  }
  if (Array.isArray(body.wordBankWords)) {
    out.wordBankWords = body.wordBankWords
      .slice(0, 24)
      .map((w) => sanitizePlainString(w, 80))
      .filter(Boolean);
  }
  if (body.calloutCount !== undefined && Number.isFinite(Number(body.calloutCount))) {
    out.calloutCount = Math.max(0, Math.min(20, Math.round(Number(body.calloutCount))));
  }
  if (body.subQuestions !== undefined) out.subQuestions = sanitizeSubQuestions(body.subQuestions);
  if (body.modelAnswerHtml !== undefined) out.modelAnswerHtml = sanitizeRichHtmlServer(body.modelAnswerHtml, 40000);
  if (body.rubricHtml !== undefined) out.rubricHtml = sanitizeRichHtmlServer(body.rubricHtml, 15000);
  if (body.answerSpaceLines !== undefined && Number.isFinite(Number(body.answerSpaceLines))) {
    out.answerSpaceLines = Math.max(0, Math.min(30, Math.round(Number(body.answerSpaceLines))));
  }
  if (body.drawingBoxHeightMm !== undefined && Number.isFinite(Number(body.drawingBoxHeightMm))) {
    out.drawingBoxHeightMm = Math.max(0, Math.min(250, Math.round(Number(body.drawingBoxHeightMm))));
  }
  if (body.accentColor !== undefined) {
    out.accentColor = body.accentColor ? sanitizeColorString(body.accentColor, '#1d4ed8') : undefined;
  }
  if (body.stemBgColor !== undefined) {
    out.stemBgColor = body.stemBgColor ? sanitizeColorString(body.stemBgColor, '#ffffff') : undefined;
  }
  if (body.stemTextColor !== undefined) {
    out.stemTextColor = body.stemTextColor ? sanitizeColorString(body.stemTextColor, '#0f172a') : undefined;
  }
  if (typeof body.forceNewPageBefore === 'boolean') out.forceNewPageBefore = body.forceNewPageBefore;
  if (typeof body.isolateOnOwnPage === 'boolean') out.isolateOnOwnPage = body.isolateOnOwnPage;
  if (body.contentDir === 'auto' || body.contentDir === 'rtl' || body.contentDir === 'ltr') {
    out.contentDir = body.contentDir;
  }
  if (
    body.translationDirection === 'auto' ||
    body.translationDirection === 'en_to_ar' ||
    body.translationDirection === 'ar_to_en'
  ) {
    out.translationDirection = body.translationDirection;
  }
  if (body.vennLabels && typeof body.vennLabels === 'object') {
    const vl = body.vennLabels as { left?: unknown; middle?: unknown; right?: unknown };
    out.vennLabels = {
      left: sanitizePlainString(vl.left, 80),
      middle: vl.middle ? sanitizePlainString(vl.middle, 80) : undefined,
      right: sanitizePlainString(vl.right, 80),
    };
  }
  if (body.timelineCount !== undefined && Number.isFinite(Number(body.timelineCount))) {
    out.timelineCount = Math.max(3, Math.min(6, Math.round(Number(body.timelineCount))));
  }
  return out;
}

export function sanitizeAnswerKeyEntries(raw: unknown): AnswerKeyEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 250).map((item, idx) => {
    const a = (item && typeof item === 'object' ? item : {}) as Partial<AnswerKeyEntry>;
    return {
      questionNumber:
        Number.isFinite(Number(a.questionNumber)) && Number(a.questionNumber) > 0
          ? Math.round(Number(a.questionNumber))
          : idx + 1,
      questionId: sanitizePlainString(a.questionId, 60) || `q_${idx + 1}`,
      type:
        typeof a.type === 'string' && ALLOWED_QUESTION_TYPES.has(a.type as QuestionType)
          ? (a.type as QuestionType)
          : 'mcq_single',
      marks: Number.isFinite(Number(a.marks)) ? Math.max(0, Math.min(1000, Number(a.marks))) : 1,
      correctLabel: a.correctLabel !== undefined ? sanitizePlainString(a.correctLabel, 40) : undefined,
      modelAnswerHtml: sanitizeRichHtmlServer(a.modelAnswerHtml || '', 40000),
      rubricHtml: a.rubricHtml ? sanitizeRichHtmlServer(a.rubricHtml, 15000) : undefined,
      subAnswers: Array.isArray(a.subAnswers)
        ? a.subAnswers.slice(0, 30).map((sub, sIdx) => ({
            subNumber: sanitizePlainString(sub?.subNumber, 20) || String(sIdx + 1),
            correctLabel: sub?.correctLabel !== undefined ? sanitizePlainString(sub.correctLabel, 40) : undefined,
            modelAnswerHtml: sanitizeRichHtmlServer(sub?.modelAnswerHtml || '', 15000),
            marks: Number.isFinite(Number(sub?.marks)) ? Math.max(0, Math.min(500, Number(sub.marks))) : 1,
          }))
        : undefined,
    };
  });
}

export function sanitizeSubmissionPayload(
  rawAnswers: unknown,
  rawResults: unknown
): { answers: Record<string, string>; itemResults: GradedItemResult[] } {
  const answers: Record<string, string> = {};
  if (rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers)) {
    const entries = Object.entries(rawAnswers as Record<string, unknown>).slice(0, 300);
    for (const [k, v] of entries) {
      const cleanKey = sanitizePlainString(k, 80);
      if (cleanKey) {
        answers[cleanKey] = sanitizePlainString(String(v ?? ''), 200);
      }
    }
  }
  const ALLOWED_STATUSES = new Set([
    'correct',
    'wrong',
    'blank',
    'flagged_x',
    'flagged_multi',
    'flagged_ambiguous',
    'manual_resolved',
  ]);
  const itemResults: GradedItemResult[] = Array.isArray(rawResults)
    ? rawResults.slice(0, 300).map((r, idx) => {
        const item = (r && typeof r === 'object' ? r : {}) as Partial<GradedItemResult>;
        return {
          key: sanitizePlainString(item.key, 80) || `item_${idx + 1}`,
          numLabel: sanitizePlainString(item.numLabel, 40) || String(idx + 1),
          selectedLabel: sanitizePlainString(item.selectedLabel, 80),
          correctLabel: sanitizePlainString(item.correctLabel, 80),
          isCorrect: Boolean(item.isCorrect),
          marksEarned: Number.isFinite(Number(item.marksEarned)) ? Math.max(0, Math.min(1000, Number(item.marksEarned))) : 0,
          marksMax: Number.isFinite(Number(item.marksMax)) ? Math.max(0, Math.min(1000, Number(item.marksMax))) : 0,
          status:
            typeof item.status === 'string' && ALLOWED_STATUSES.has(item.status)
              ? (item.status as GradedItemResult['status'])
              : undefined,
          flagReason: item.flagReason ? sanitizePlainString(item.flagReason, 160) : undefined,
          confidence: Number.isFinite(Number(item.confidence))
            ? Math.max(0, Math.min(1, Math.round(Number(item.confidence) * 1000) / 1000))
            : undefined,
        };
      })
    : [];
  return { answers, itemResults };
}

// ==================== BOOKLETS STUDIO SANITIZATION ====================
const ALLOWED_BOOKLET_FORMATS = new Set<BookletFormat>([
  'a4_portrait',
  'a5_pocket',
  'b5_textbook',
  'slides_16_9',
  'handout_2up',
  'handout_4up',
]);
const ALLOWED_BOOKLET_BINDINGS = new Set<BookletBindingMode>(['spiral', 'staple', 'perfect', 'digital']);
const ALLOWED_BOOKLET_CATEGORIES = new Set<BookletSubjectCategory>([
  'all',
  'math',
  'physics',
  'chemistry',
  'biology',
  'arabic',
  'english',
  'languages',
  'humanities',
  'islamic',
  'computer',
  'commerce',
  'technical',
  'medical',
  'university',
  'arts_culture',
  'law_philosophy',
  'general_studies',
  'primary_kids',
]);
const ALLOWED_BOOKLET_STAGES = new Set<BookletStageBand>([
  'primary',
  'preparatory',
  'secondary',
  'university',
  'vocational',
  'adult_training',
  'general',
]);
const ALLOWED_BOOKLET_BLOCK_TYPES = new Set<BookletBlockType>([
  'heading',
  'text',
  'definition',
  'law_formula',
  'tip_note',
  'warning',
  'worked_example',
  'quick_exercise',
  'summary',
  'comparison_table',
  'mind_steps',
  'question_item',
  'vocabulary_table',
  'code_lab',
  'quote_verse',
  'diagram_scene',
  'image_figure',
  'student_notes',
  'flashcard_grid',
  'grammar_rule',
  'checklist_goals',
  'chapter_divider',
  'bilingual_glossary',
  'formula_sheet',
  'full_page_image',
  'magazine_article',
  'solved_qa_pair',
  'unit_cover_card',
  'blank_page',
  'poetry_verses',
  'dialogue_bubbles',
  'timeline_flow',
  'math_steps',
  'handwriting_trace',
  'qr_media_card',
  'labeled_diagram',
  'page_break',
]);
const ALLOWED_BOOKLET_PAGE_SURFACES = new Set<BookletPageSurface>([
  'pure_blank',
  'lined',
  'grid_graph',
  'dot_grid',
  'cornell_notes',
  'draft_workspace',
  'custom_image',
]);
const ALLOWED_BOOKLET_ANSWER_STYLES = new Set<BookletAnswerSpaceStyle>([
  'lined',
  'grid',
  'dotted',
  'blank_box',
]);
const ALLOWED_BOOKLET_BOX_STYLES = new Set<BookletBoxStyleId>([
  'editorial_hairline',
  'classic_double',
  'modern_tinted',
  'blueprint_grid',
  'bracket_frame',
  'ribbon_header',
  'floating_tab',
  'minimal_underline',
  'academic_rule',
  'shadow_paper',
  'ornate_corner',
  'solid_banner',
]);
const ALLOWED_BOOKLET_Q_BOX_STYLES = new Set<BookletQuestionBoxStyleId>([
  'q_classic_numbered',
  'q_card_hairline',
  'q_split_answer',
  'q_exam_badge',
  'q_dotted_worksheet',
  'q_minimal_clean',
  'q_two_column_grid',
  'q_flash_drill',
  'q_stapled_card',
  'q_floating_ribbon_num',
  'q_hex_badge',
  'q_ticket_stub',
  'q_vertical_spine_num',
  'q_folded_corner_tag',
  'q_spiral_margin',
  'q_stamp_framed',
  'q_dual_ring_medallion',
  'q_textbook_callout',
  'q_master_gold_ribbon',
  'q_editorial_drop_index',
  'q_exam_bubble_row',
  'q_split_side_marks',
  'q_blueprint_spec_box',
  'q_luxury_double_crest',
]);
const ALLOWED_BOOKLET_FRAMES = new Set<BookletPageFrameId>([
  'none',
  'thin_hairline',
  'classic_double',
  'royal_ornate',
  'modern_corners',
  'blueprint_ticks',
  'editorial_top_bottom',
  'islamic_arch',
  'side_spine_bar',
  'dotted_frame',
  'academic_triple',
  'rounded_soft',
  'minimal_offset',
  'technical_grid',
  'islamic_geometric',
  'corner_medallions',
  'spiral_margin',
  'vintage_bookplate',
  'blueprint_coordinates',
  'botanical_corners',
  'ribbon_spine',
  'diploma_engraved',
  'grand_calligraphy_border',
  'oxford_folio_frame',
  'scientific_double_rule',
  'editorial_magazine_edge',
  'art_deco_corners',
  'master_revision_rail',
  'imperial_arabesque',
  'laurel_academic_frame',
  'mosaic_border_band',
  'textbook_studio_frame',
]);
const ALLOWED_BOOKLET_PAGE_NUM_BADGES = new Set<BookletPageNumberBadgeId>([
  'classic_plain',
  'ribbon_banner',
  'shield_crest',
  'folded_corner',
  'double_circle',
  'hex_tech',
  'ticket_notch',
  'arch_medallion',
  'stacked_fraction',
  'ornate_star',
  'blueprint_tag',
  'side_tab',
  'laurel_crest',
  'royal_diamond_seal',
  'arabesque_rosette',
  'open_book_folio',
  'bookmark_dangle',
  'compass_star',
  'vintage_scroll',
  'swiss_vertical_bar',
]);
const ALLOWED_BOOKLET_HEADING_STYLES = new Set<string>([
  'underline_accent',
  'editorial_ribbon',
  'numbered_medallion',
  'royal_double_rule',
  'arch_crest',
  'magazine_kicker',
  'bookmark_flag',
  'blueprint_spec',
  'gradient_banner',
  'shaded_bar',
]);
const ALLOWED_BOOKLET_IMG_TEXT_LAYOUTS = new Set<BookletImageTextLayout>([
  'top',
  'bottom',
  'wrap_right',
  'wrap_left',
  'split_50_50',
  'magazine_card',
]);
const ALLOWED_BOOKLET_RUNNING_STYLES = new Set<BookletRunningStyleId>([
  'classic_centered',
  'editorial_split',
  'modern_bar',
  'minimal_hairline',
  'accent_block',
  'academic_serif',
  'technical_spec',
  'framed_pill_free',
  'ornate_divider',
  'clean_folio',
  'master_gradient_band',
  'crest_centered_rule',
  'magazine_masthead_bar',
  'dual_ribbon_folio',
]);
const ALLOWED_BOOKLET_TOC_STYLES = new Set<BookletTocStyleId>([
  'dotted_classic',
  'editorial_numbered',
  'two_column_clean',
  'chapter_cards',
  'ruled_ledger',
  'modern_sidebar',
  'timeline_vertical',
  'compact_syllabus',
  'academic_roman',
  'bold_magazine',
]);
const ALLOWED_BOOKLET_DIVIDER_STYLES = new Set<BookletDividerStyleId>([
  'full_accent_hero',
  'editorial_minimal',
  'split_geometry',
  'classic_ornate_band',
  'numbered_giant',
  'technical_blueprint',
  'ribbon_centered',
  'clean_half_tint',
]);
const ALLOWED_BOOKLET_FONTS = new Set<BookletDesignConfig['fontFamily']>([
  'ibm_plex',
  'amiri',
  'readex',
  'cairo_safe',
  'mono_tech',
]);

function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : fallback;
}

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function sanitizeBookletCategoryServer(val: unknown): BookletSubjectCategory {
  return typeof val === 'string' && ALLOWED_BOOKLET_CATEGORIES.has(val as BookletSubjectCategory)
    ? (val as BookletSubjectCategory)
    : 'math';
}

export function sanitizeBookletStageServer(val: unknown): BookletStageBand {
  return typeof val === 'string' && ALLOWED_BOOKLET_STAGES.has(val as BookletStageBand)
    ? (val as BookletStageBand)
    : 'secondary';
}

function sanitizeBookletDiagramRef(raw: unknown): BookletDiagramRef | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const kind = obj.kind;
  let cleanScene: BookletDiagramRef['scene'] | null = null;
  if (kind === 'geometry') cleanScene = sanitizeGeometrySceneServer(obj.scene) ?? null;
  else if (kind === 'physics') cleanScene = sanitizePhysicsSceneServer(obj.scene) ?? null;
  else if (kind === 'chemistry') cleanScene = sanitizeChemistrySceneServer(obj.scene) ?? null;
  else if (kind === 'algebra') cleanScene = sanitizeAlgebraSceneServer(obj.scene) ?? null;
  else return undefined;

  if (!cleanScene) return undefined;
  return {
    kind,
    shapeId: obj.shapeId ? sanitizePlainString(obj.shapeId, 80) : undefined,
    title: obj.title ? sanitizePlainString(obj.title, 160) : undefined,
    scene: cleanScene,
    scalePct: clampFinite(obj.scalePct, 40, 140, 100),
  };
}

export function sanitizeBookletBlockServer(raw: unknown, idx = 0): BookletBlock {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Partial<BookletBlock>;
  const type: BookletBlockType =
    typeof b.type === 'string' && ALLOWED_BOOKLET_BLOCK_TYPES.has(b.type as BookletBlockType)
      ? (b.type as BookletBlockType)
      : 'text';

  const cleanOptions: QuestionOption[] | undefined = Array.isArray(b.questionOptions)
    ? b.questionOptions.slice(0, 12).map((opt, oIdx) => {
        const o = (opt && typeof opt === 'object' ? opt : {}) as Partial<QuestionOption>;
        return {
          id: sanitizePlainString(o.id, 60) || `opt_${oIdx + 1}`,
          textHtml: sanitizeRichHtmlServer(o.textHtml || '', 15000),
          imageUrl: o.imageUrl ? sanitizeMediaUrl(o.imageUrl) || undefined : undefined,
          imageSize: sanitizeQuestionImageSize(o.imageSize),
          isCorrect: Boolean(o.isCorrect),
        };
      })
    : undefined;

  const cleanTableHeaders = Array.isArray(b.tableHeaders)
    ? b.tableHeaders.slice(0, 8).map((h) => sanitizePlainString(h, 120))
    : undefined;

  const cleanTableRows = Array.isArray(b.tableRows)
    ? b.tableRows.slice(0, 50).map((row) => ({
        cells: Array.isArray(row?.cells)
          ? row.cells.slice(0, 8).map((c) => sanitizePlainString(c, 500))
          : [],
      }))
    : undefined;

  const cleanSteps = Array.isArray(b.steps)
    ? b.steps.slice(0, 30).map((st) => ({
        title: sanitizePlainString(st?.title, 180),
        detail: sanitizePlainString(st?.detail, 600),
      }))
    : undefined;

  const cleanVocabRows = Array.isArray(b.vocabRows)
    ? b.vocabRows.slice(0, 100).map((vr) => ({
        term: sanitizePlainString(vr?.term, 140),
        pronunciation: vr?.pronunciation ? sanitizePlainString(vr.pronunciation, 140) : undefined,
        meaning: sanitizePlainString(vr?.meaning, 280),
        example: vr?.example ? sanitizePlainString(vr.example, 360) : undefined,
      }))
    : undefined;

  const cleanFlashcards = Array.isArray(b.flashcards)
    ? b.flashcards.slice(0, 32).map((fc) => ({
        front: sanitizePlainString(fc?.front, 240),
        back: sanitizePlainString(fc?.back, 400),
      }))
    : undefined;

  const cleanChecklistItems = Array.isArray(b.checklistItems)
    ? b.checklistItems.slice(0, 40).map((item) => sanitizePlainString(item, 240)).filter(Boolean)
    : undefined;

  const cleanFormulaItems = Array.isArray(b.formulaItems)
    ? b.formulaItems.slice(0, 24).map((fi) => ({
        label: sanitizePlainString(fi?.label, 140),
        latex: sanitizePlainString(fi?.latex, 500),
        note: fi?.note ? sanitizePlainString(fi.note, 220) : undefined,
      }))
    : undefined;

  const cleanPoetryLines = Array.isArray(b.poetryLines)
    ? b.poetryLines.slice(0, 40).map((pl) => ({
        right: sanitizePlainString(pl?.right, 220),
        left: sanitizePlainString(pl?.left, 220),
        note: pl?.note ? sanitizePlainString(pl.note, 260) : undefined,
      }))
    : undefined;

  const cleanDialogueLines = Array.isArray(b.dialogueLines)
    ? b.dialogueLines.slice(0, 40).map((dl) => ({
        speaker: sanitizePlainString(dl?.speaker, 80),
        text: sanitizePlainString(dl?.text, 500),
        translation: dl?.translation ? sanitizePlainString(dl.translation, 400) : undefined,
        side: (dl?.side === 'end' ? 'end' : 'start') as 'start' | 'end',
      }))
    : undefined;

  const cleanTimelineEvents = Array.isArray(b.timelineEvents)
    ? b.timelineEvents.slice(0, 30).map((ev) => ({
        date: sanitizePlainString(ev?.date, 60),
        title: sanitizePlainString(ev?.title, 180),
        detail: sanitizePlainString(ev?.detail, 400),
      }))
    : undefined;

  const cleanMathStepRows = Array.isArray(b.mathStepRows)
    ? b.mathStepRows.slice(0, 30).map((ms) => ({
        expr: sanitizePlainString(ms?.expr, 400),
        reason: ms?.reason ? sanitizePlainString(ms.reason, 220) : undefined,
      }))
    : undefined;

  const cleanTraceItems = Array.isArray(b.traceItems)
    ? b.traceItems.slice(0, 20).map((tr) => ({
        text: sanitizePlainString(tr?.text, 120),
        phonetic: tr?.phonetic ? sanitizePlainString(tr.phonetic, 100) : undefined,
        repeats: Math.round(clampFinite(tr?.repeats, 1, 8, 4)),
      }))
    : undefined;

  const cleanPins = Array.isArray(b.pins)
    ? b.pins.slice(0, 24).map((p, pIdx) => ({
        num: Math.round(clampFinite(p?.num, 1, 99, pIdx + 1)),
        xPct: clampFinite(p?.xPct, 2, 98, 50),
        yPct: clampFinite(p?.yPct, 2, 98, 50),
        label: sanitizePlainString(p?.label, 120),
        detail: p?.detail ? sanitizePlainString(p.detail, 260) : undefined,
      }))
    : undefined;

  let cleanQrUrl: string | undefined;
  if (typeof b.qrUrl === 'string' && b.qrUrl.trim()) {
    const trimmed = b.qrUrl.trim().slice(0, 500);
    if (/^https?:\/\//i.test(trimmed)) cleanQrUrl = trimmed;
  }

  return {
    id: sanitizePlainString(b.id, 80) || `blk_${idx + 1}`,
    type,
    title: b.title !== undefined ? sanitizePlainString(b.title, 220) : undefined,
    badgeText: b.badgeText !== undefined ? sanitizePlainString(b.badgeText, 80) : undefined,
    bodyHtml: sanitizeRichHtmlServer(b.bodyHtml || '', 60000),
    solutionHtml: b.solutionHtml !== undefined ? sanitizeRichHtmlServer(b.solutionHtml || '', 40000) : undefined,
    formulaLatex: b.formulaLatex !== undefined ? sanitizePlainString(b.formulaLatex, 1500) : undefined,
    accentColor: b.accentColor ? sanitizeHexColor(b.accentColor, '#1D4ED8') : undefined,
    boxStyleOverride:
      typeof b.boxStyleOverride === 'string' && ALLOWED_BOOKLET_BOX_STYLES.has(b.boxStyleOverride as BookletBoxStyleId)
        ? (b.boxStyleOverride as BookletBoxStyleId)
        : undefined,
    questionBoxOverride:
      typeof b.questionBoxOverride === 'string' &&
      ALLOWED_BOOKLET_Q_BOX_STYLES.has(b.questionBoxOverride as BookletQuestionBoxStyleId)
        ? (b.questionBoxOverride as BookletQuestionBoxStyleId)
        : undefined,
    sourceQuestionId: b.sourceQuestionId ? sanitizePlainString(b.sourceQuestionId, 80) : undefined,
    questionMarks: b.questionMarks !== undefined ? clampFinite(b.questionMarks, 0, 500, 1) : undefined,
    questionOptions: cleanOptions,
    questionTypeLabel: b.questionTypeLabel ? sanitizePlainString(b.questionTypeLabel, 80) : undefined,
    tableHeaders: cleanTableHeaders,
    tableRows: cleanTableRows,
    steps: cleanSteps,
    vocabRows: cleanVocabRows,
    codeLanguage: b.codeLanguage ? sanitizePlainString(b.codeLanguage, 40) : undefined,
    codeSnippet: b.codeSnippet !== undefined ? String(b.codeSnippet).slice(0, 20000) : undefined,
    codeOutput: b.codeOutput !== undefined ? String(b.codeOutput).slice(0, 6000) : undefined,
    attribution: b.attribution ? sanitizePlainString(b.attribution, 200) : undefined,
    imageUrl: b.imageUrl ? sanitizeMediaUrl(b.imageUrl) || undefined : undefined,
    imageCaption: b.imageCaption ? sanitizePlainString(b.imageCaption, 300) : undefined,
    imageScalePct: b.imageScalePct !== undefined ? clampFinite(b.imageScalePct, 20, 100, 80) : undefined,
    diagram: sanitizeBookletDiagramRef(b.diagram),
    writingLines: b.writingLines !== undefined ? Math.round(clampFinite(b.writingLines, 0, 30, 0)) : undefined,
    drawingBoxHeightMm:
      b.drawingBoxHeightMm !== undefined ? Math.round(clampFinite(b.drawingBoxHeightMm, 0, 180, 0)) : undefined,
    keepTogether: Boolean(b.keepTogether),
    startNewPageBefore: Boolean(b.startNewPageBefore),
    columns: b.columns === 2 ? 2 : 1,
    flashcards: cleanFlashcards,
    grammarPattern: b.grammarPattern !== undefined ? sanitizePlainString(b.grammarPattern, 320) : undefined,
    checklistItems: cleanChecklistItems,
    formulaItems: cleanFormulaItems,
    imageTextLayout:
      typeof b.imageTextLayout === 'string' &&
      ALLOWED_BOOKLET_IMG_TEXT_LAYOUTS.has(b.imageTextLayout as BookletImageTextLayout)
        ? (b.imageTextLayout as BookletImageTextLayout)
        : undefined,
    dropCap: b.dropCap ? true : undefined,
    secondaryImageUrl: b.secondaryImageUrl ? sanitizeMediaUrl(b.secondaryImageUrl) || undefined : undefined,
    qaQuestionHtml: b.qaQuestionHtml !== undefined ? sanitizeRichHtmlServer(b.qaQuestionHtml || '', 30000) : undefined,
    qaAnswerHtml: b.qaAnswerHtml !== undefined ? sanitizeRichHtmlServer(b.qaAnswerHtml || '', 40000) : undefined,
    fullPageFit: b.fullPageFit === 'cover' || b.fullPageFit === 'contain' ? b.fullPageFit : undefined,
    hideHeaderFooterOnPage: b.hideHeaderFooterOnPage ? true : undefined,
    linkedLibrarySlug: b.linkedLibrarySlug ? sanitizePlainString(b.linkedLibrarySlug, 60) : undefined,
    linkedAssetTitle: b.linkedAssetTitle ? sanitizePlainString(b.linkedAssetTitle, 160) : undefined,
    pageSurface:
      typeof b.pageSurface === 'string' && ALLOWED_BOOKLET_PAGE_SURFACES.has(b.pageSurface as BookletPageSurface)
        ? (b.pageSurface as BookletPageSurface)
        : undefined,
    lineSpacingMm: b.lineSpacingMm !== undefined ? clampFinite(b.lineSpacingMm, 5, 16, 8) : undefined,
    repeatCount: b.repeatCount !== undefined ? Math.round(clampFinite(b.repeatCount, 1, 10, 1)) : undefined,
    answerSpaceStyle:
      typeof b.answerSpaceStyle === 'string' &&
      ALLOWED_BOOKLET_ANSWER_STYLES.has(b.answerSpaceStyle as BookletAnswerSpaceStyle)
        ? (b.answerSpaceStyle as BookletAnswerSpaceStyle)
        : undefined,
    sidebarNote: b.sidebarNote !== undefined ? sanitizePlainString(b.sidebarNote, 500) : undefined,
    poetryLines: cleanPoetryLines,
    dialogueLines: cleanDialogueLines,
    timelineEvents: cleanTimelineEvents,
    mathStepRows: cleanMathStepRows,
    traceItems: cleanTraceItems,
    qrUrl: cleanQrUrl,
    qrLabel: b.qrLabel !== undefined ? sanitizePlainString(b.qrLabel, 180) : undefined,
    qrKind:
      b.qrKind === 'video' || b.qrKind === 'audio' || b.qrKind === 'worksheet' || b.qrKind === 'link'
        ? b.qrKind
        : undefined,
    pins: cleanPins,
    frameless: b.frameless ? true : undefined,
    roleTag:
      b.roleTag === 'intro' ||
      b.roleTag === 'conclusion' ||
      b.roleTag === 'explanation' ||
      b.roleTag === 'question' ||
      b.roleTag === 'activity' ||
      b.roleTag === 'custom'
        ? b.roleTag
        : undefined,
    customBgColor: b.customBgColor ? sanitizeHexColor(b.customBgColor, '#FFFFFF') : undefined,
    customBorderColor: b.customBorderColor ? sanitizeHexColor(b.customBorderColor, '#CBD5E1') : undefined,
    customBorderStyle:
      b.customBorderStyle === 'solid' ||
      b.customBorderStyle === 'dashed' ||
      b.customBorderStyle === 'dotted' ||
      b.customBorderStyle === 'double' ||
      b.customBorderStyle === 'none'
        ? b.customBorderStyle
        : undefined,
    customBorderWidthPx:
      b.customBorderWidthPx !== undefined ? Math.round(clampFinite(b.customBorderWidthPx, 0, 6, 1)) : undefined,
    customRadiusPx: b.customRadiusPx !== undefined ? Math.round(clampFinite(b.customRadiusPx, 0, 28, 8)) : undefined,
    customPaddingPx: b.customPaddingPx !== undefined ? Math.round(clampFinite(b.customPaddingPx, 0, 36, 12)) : undefined,
    customMarginTopMm:
      b.customMarginTopMm !== undefined ? clampFinite(b.customMarginTopMm, 0, 24, 0) : undefined,
    customMarginBottomMm:
      b.customMarginBottomMm !== undefined ? clampFinite(b.customMarginBottomMm, 0, 24, 3) : undefined,
    customFontSizePt: b.customFontSizePt !== undefined ? clampFinite(b.customFontSizePt, 8, 28, 11) : undefined,
    customLineHeight: b.customLineHeight !== undefined ? clampFinite(b.customLineHeight, 1.1, 2.4, 1.55) : undefined,
    customTextAlign:
      b.customTextAlign === 'right' ||
      b.customTextAlign === 'center' ||
      b.customTextAlign === 'left' ||
      b.customTextAlign === 'justify'
        ? b.customTextAlign
        : undefined,
    customTextColor: b.customTextColor ? sanitizeHexColor(b.customTextColor, '#0F172A') : undefined,
    customShadow:
      b.customShadow === 'none' || b.customShadow === 'soft' || b.customShadow === 'crisp'
        ? b.customShadow
        : undefined,
    teacherOnly: b.teacherOnly ? true : undefined,
    keepWithNext: b.keepWithNext ? true : undefined,
    pageBreakAfter: b.pageBreakAfter ? true : undefined,
  };
}

export function sanitizeBookletChaptersServer(rawChapters: unknown): BookletChapter[] {
  if (!Array.isArray(rawChapters)) return [];
  return rawChapters.slice(0, 60).map((rawCh, idx) => {
    const ch = (rawCh && typeof rawCh === 'object' ? rawCh : {}) as Partial<BookletChapter>;
    return {
      id: sanitizePlainString(ch.id, 80) || `ch_${idx + 1}`,
      orderIndex: Number.isFinite(Number(ch.orderIndex)) ? Math.max(0, Math.min(500, Math.round(Number(ch.orderIndex)))) : idx,
      partTitle: ch.partTitle !== undefined ? sanitizePlainString(ch.partTitle, 140) || undefined : undefined,
      numberLabel: ch.numberLabel !== undefined ? sanitizePlainString(ch.numberLabel, 40) : undefined,
      title: sanitizePlainString(ch.title, 220) || `الفصل ${idx + 1}`,
      subtitle: ch.subtitle !== undefined ? sanitizePlainString(ch.subtitle, 300) : undefined,
      objectivesHtml: ch.objectivesHtml !== undefined ? sanitizeRichHtmlServer(ch.objectivesHtml || '', 20000) : undefined,
      showDividerPage: Boolean(ch.showDividerPage),
      layoutMode: ch.layoutMode === 'cornell_split' ? 'cornell_split' : 'full',
      accentColor: ch.accentColor ? sanitizeHexColor(ch.accentColor, '#1D4ED8') : undefined,
      hidden: Boolean(ch.hidden),
      blocks: Array.isArray(ch.blocks)
        ? ch.blocks.slice(0, 120).map((blk, bIdx) => sanitizeBookletBlockServer(blk, bIdx))
        : [],
    };
  });
}

export function sanitizeBookletConfigServer(rawConfig: unknown, fallbackTitle = 'مذكرة تعليمية'): BookletDesignConfig {
  const c = (rawConfig && typeof rawConfig === 'object' ? rawConfig : {}) as Partial<BookletDesignConfig>;
  const rawCover = (c.cover && typeof c.cover === 'object' ? c.cover : {}) as Partial<BookletCoverConfig>;
  const rawProt = (c.protection && typeof c.protection === 'object' ? c.protection : {}) as Partial<BookletProtectionConfig>;

  const cover: BookletCoverConfig = {
    templateId: sanitizePlainString(rawCover.templateId, 80) || 'cov_math_1',
    customCoverImageUrl: rawCover.customCoverImageUrl ? sanitizeMediaUrl(rawCover.customCoverImageUrl) || undefined : undefined,
    customBackCoverImageUrl: rawCover.customBackCoverImageUrl
      ? sanitizeMediaUrl(rawCover.customBackCoverImageUrl) || undefined
      : undefined,
    logoUrl: rawCover.logoUrl ? sanitizeMediaUrl(rawCover.logoUrl) || undefined : undefined,
    seriesLabel: rawCover.seriesLabel ? sanitizePlainString(rawCover.seriesLabel, 120) : undefined,
    institutionName: rawCover.institutionName ? sanitizePlainString(rawCover.institutionName, 180) : undefined,
    title: sanitizePlainString(rawCover.title, 220) || sanitizePlainString(fallbackTitle, 220),
    subtitle: rawCover.subtitle ? sanitizePlainString(rawCover.subtitle, 280) : undefined,
    subjectLabel: rawCover.subjectLabel ? sanitizePlainString(rawCover.subjectLabel, 120) : undefined,
    gradeLabel: rawCover.gradeLabel ? sanitizePlainString(rawCover.gradeLabel, 120) : undefined,
    termLabel: rawCover.termLabel ? sanitizePlainString(rawCover.termLabel, 120) : undefined,
    authorName: rawCover.authorName ? sanitizePlainString(rawCover.authorName, 160) : undefined,
    authorTitle: rawCover.authorTitle ? sanitizePlainString(rawCover.authorTitle, 160) : undefined,
    contactLine: rawCover.contactLine ? sanitizePlainString(rawCover.contactLine, 200) : undefined,
    editionLabel: rawCover.editionLabel ? sanitizePlainString(rawCover.editionLabel, 80) : undefined,
    yearLabel: rawCover.yearLabel ? sanitizePlainString(rawCover.yearLabel, 40) : undefined,
    showBackCover: Boolean(rawCover.showBackCover),
    backCoverNote: rawCover.backCoverNote ? sanitizePlainString(rawCover.backCoverNote, 500) : undefined,
    showBarcodeOrQrOnBack: rawCover.showBarcodeOrQrOnBack !== false,
    authorBio: rawCover.authorBio ? sanitizePlainString(rawCover.authorBio, 500) : undefined,
    seriesIndex: rawCover.seriesIndex ? sanitizePlainString(rawCover.seriesIndex, 100) : undefined,
    isbnOrCode: rawCover.isbnOrCode ? sanitizePlainString(rawCover.isbnOrCode, 60) : undefined,
    backPhone: rawCover.backPhone ? sanitizePlainString(rawCover.backPhone, 60) : undefined,
    backWebsite: rawCover.backWebsite ? sanitizePlainString(rawCover.backWebsite, 120) : undefined,
    paperWeightGsm:
      rawCover.paperWeightGsm === 70 ||
      rawCover.paperWeightGsm === 80 ||
      rawCover.paperWeightGsm === 100 ||
      rawCover.paperWeightGsm === 120
        ? rawCover.paperWeightGsm
        : 80,
  };

  const protection: BookletProtectionConfig = {
    watermarkEnabled: rawProt.watermarkEnabled !== false,
    watermarkText: sanitizePlainString(rawProt.watermarkText, 120),
    watermarkOpacity: clampFinite(rawProt.watermarkOpacity, 0.04, 0.28, 0.08),
    watermarkStyle:
      rawProt.watermarkStyle === 'tiled' || rawProt.watermarkStyle === 'footer_stamp'
        ? rawProt.watermarkStyle
        : 'diagonal',
    batchStampEnabled: Boolean(rawProt.batchStampEnabled),
    batchRecipientLabel: rawProt.batchRecipientLabel ? sanitizePlainString(rawProt.batchRecipientLabel, 160) : undefined,
    qrVerificationEnabled: rawProt.qrVerificationEnabled !== false,
    copyrightFooter: sanitizePlainString(rawProt.copyrightFooter, 220),
    serialCode: sanitizePlainString(rawProt.serialCode, 40) || 'BK-0000',
    disableScreenCopy: Boolean(rawProt.disableScreenCopy),
    allowPrintExport: rawProt.allowPrintExport !== false,
  };

  return {
    format:
      typeof c.format === 'string' && ALLOWED_BOOKLET_FORMATS.has(c.format as BookletFormat)
        ? (c.format as BookletFormat)
        : 'a4_portrait',
    bindingMode:
      typeof c.bindingMode === 'string' && ALLOWED_BOOKLET_BINDINGS.has(c.bindingMode as BookletBindingMode)
        ? (c.bindingMode as BookletBindingMode)
        : 'spiral',
    language: c.language === 'en' ? 'en' : 'ar',
    themeId: sanitizePlainString(c.themeId, 80) || 'thm_editorial_royal',
    primaryColor: sanitizeHexColor(c.primaryColor, '#0F172A'),
    secondaryColor: sanitizeHexColor(c.secondaryColor, '#1D4ED8'),
    accentColor: sanitizeHexColor(c.accentColor, '#B45309'),
    tintBg: sanitizeHexColor(c.tintBg, '#F8FAFC'),
    fontFamily:
      typeof c.fontFamily === 'string' && ALLOWED_BOOKLET_FONTS.has(c.fontFamily as BookletDesignConfig['fontFamily'])
        ? (c.fontFamily as BookletDesignConfig['fontFamily'])
        : 'ibm_plex',
    fontSizePt: clampFinite(c.fontSizePt, 9, 15, 11),
    lineHeight: clampFinite(c.lineHeight, 1.3, 1.9, 1.6),
    marginMm: clampFinite(c.marginMm, 10, 26, 15),
    gutterExtraMm: clampFinite(c.gutterExtraMm, 0, 14, 6),
    alternatingMargins: c.alternatingMargins !== false,
    contentColumns: c.contentColumns === 2 ? 2 : 1,
    frameId:
      typeof c.frameId === 'string' && ALLOWED_BOOKLET_FRAMES.has(c.frameId as BookletPageFrameId)
        ? (c.frameId as BookletPageFrameId)
        : 'thin_hairline',
    boxStyleId:
      typeof c.boxStyleId === 'string' && ALLOWED_BOOKLET_BOX_STYLES.has(c.boxStyleId as BookletBoxStyleId)
        ? (c.boxStyleId as BookletBoxStyleId)
        : 'editorial_hairline',
    questionBoxStyleId:
      typeof c.questionBoxStyleId === 'string' &&
      ALLOWED_BOOKLET_Q_BOX_STYLES.has(c.questionBoxStyleId as BookletQuestionBoxStyleId)
        ? (c.questionBoxStyleId as BookletQuestionBoxStyleId)
        : 'q_classic_numbered',
    runningStyleId:
      typeof c.runningStyleId === 'string' &&
      ALLOWED_BOOKLET_RUNNING_STYLES.has(c.runningStyleId as BookletRunningStyleId)
        ? (c.runningStyleId as BookletRunningStyleId)
        : 'editorial_split',
    tocStyleId:
      typeof c.tocStyleId === 'string' && ALLOWED_BOOKLET_TOC_STYLES.has(c.tocStyleId as BookletTocStyleId)
        ? (c.tocStyleId as BookletTocStyleId)
        : 'dotted_classic',
    dividerStyleId:
      typeof c.dividerStyleId === 'string' &&
      ALLOWED_BOOKLET_DIVIDER_STYLES.has(c.dividerStyleId as BookletDividerStyleId)
        ? (c.dividerStyleId as BookletDividerStyleId)
        : 'editorial_minimal',
    showCover: c.showCover !== false,
    showToc: c.showToc !== false,
    showAnswerAppendix: c.showAnswerAppendix !== false,
    showRunningHeader: c.showRunningHeader !== false,
    showRunningFooter: c.showRunningFooter !== false,
    showPageNumbers: c.showPageNumbers !== false,
    pageNumberFormat:
      c.pageNumberFormat === 'plain' || c.pageNumberFormat === 'dash' || c.pageNumberFormat === 'parens'
        ? c.pageNumberFormat
        : 'of_total',
    pageNumberBadgeId:
      typeof c.pageNumberBadgeId === 'string' &&
      ALLOWED_BOOKLET_PAGE_NUM_BADGES.has(c.pageNumberBadgeId as BookletPageNumberBadgeId)
        ? (c.pageNumberBadgeId as BookletPageNumberBadgeId)
        : 'classic_plain',
    headingStyleId:
      typeof c.headingStyleId === 'string' && ALLOWED_BOOKLET_HEADING_STYLES.has(c.headingStyleId)
        ? (c.headingStyleId as BookletDesignConfig['headingStyleId'])
        : 'editorial_ribbon',
    pageTextureUrl: c.pageTextureUrl ? sanitizeMediaUrl(c.pageTextureUrl) || undefined : undefined,
    pageTextureOpacity:
      c.pageTextureOpacity !== undefined ? clampFinite(c.pageTextureOpacity, 0.02, 0.35, 0.08) : undefined,
    headerTeacherName: c.headerTeacherName !== undefined ? sanitizePlainString(c.headerTeacherName, 140) : undefined,
    headerTeacherPhone: c.headerTeacherPhone !== undefined ? sanitizePlainString(c.headerTeacherPhone, 60) : undefined,
    headerSocialHandle: c.headerSocialHandle !== undefined ? sanitizePlainString(c.headerSocialHandle, 100) : undefined,
    showHeaderSubjectBadge: c.showHeaderSubjectBadge !== undefined ? Boolean(c.showHeaderSubjectBadge) : undefined,
    preventOrphanHeadings: c.preventOrphanHeadings !== undefined ? Boolean(c.preventOrphanHeadings) : true,
    headerTextLeft: c.headerTextLeft !== undefined ? sanitizePlainString(c.headerTextLeft, 160) : undefined,
    headerTextRight: c.headerTextRight !== undefined ? sanitizePlainString(c.headerTextRight, 160) : undefined,
    footerTextCenter: c.footerTextCenter !== undefined ? sanitizePlainString(c.footerTextCenter, 200) : undefined,
    numeralMode: c.numeralMode === 'western' ? 'western' : 'arabic_indic',
    editionMode: c.editionMode === 'teacher' ? 'teacher' : 'student',
    inkSaverMode: Boolean(c.inkSaverMode),
    showCropMarks: Boolean(c.showCropMarks),
    bleedMm: c.bleedMm !== undefined ? clampFinite(c.bleedMm, 0, 5, 3) : 3,
    showListOfFigures: Boolean(c.showListOfFigures),
    showFormulaIndex: Boolean(c.showFormulaIndex),
    showGlossaryIndex: Boolean(c.showGlossaryIndex),
    showSpineBadge: c.showSpineBadge !== false,
    cover,
    protection,
  };
}

