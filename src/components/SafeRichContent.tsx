import React, { useEffect, useRef } from 'react';
import katex from 'katex';

function KatexFormula({ latex, displayMode = false }: { latex: string; displayMode?: boolean }) {
  const spanRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!spanRef.current) return;
    try {
      katex.render(latex, spanRef.current, {
        throwOnError: false,
        displayMode,
        trust: false,
        strict: false,
      });
    } catch {
      spanRef.current.textContent = latex;
    }
  }, [latex, displayMode]);

  return (
    <span
      ref={spanRef}
      dir="ltr"
      className="inline-block align-middle mx-1 px-0.5 text-inherit"
    />
  );
}

function isSafeMediaUrl(url: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/uploads/') || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const ALLOWED_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'font-family',
  'font-size',
  'text-align',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-decoration-line',
  'text-decoration-style',
  'text-decoration-color',
  'text-decoration-thickness',
  'text-underline-offset',
  'line-height',
  'vertical-align',
  'border',
  'border-top',
  'border-bottom',
  'border-left',
  'border-right',
  'border-width',
  'border-style',
  'border-color',
  'border-collapse',
  'padding',
  'width',
]);

function parseSafeStyle(styleAttr: string | null): React.CSSProperties {
  if (!styleAttr || styleAttr.length > 800) return {};
  const result: Record<string, string> = {};
  const declarations = styleAttr.split(';');
  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
    if (
      !val ||
      val.length > 140 ||
      /[<>\\]/.test(val) ||
      /url\(|expression\(|javascript:|vbscript:|behavior:|@import|-moz-binding/i.test(val)
    ) {
      continue;
    }
    const camel = prop.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    result[camel] = val;
  }
  return result as React.CSSProperties;
}

function renderDomNode(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent || '')
      .replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
      .replace(/[\u00A0\u200B]+/g, ' ')
      .replace(/مسسئول/g, 'مسؤول')
      .replace(/\bgreat\s+eat\s+cities\b/gi, 'great cities')
      .replace(/(^|\s)\.\s+(?=(?:_{2,}|\.{3,}))/g, '$1');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  // KaTeX formula node
  const latex = el.getAttribute('data-latex');
  if (latex !== null) {
    return <KatexFormula key={key} latex={latex.slice(0, 2000)} displayMode={el.getAttribute('data-display') === 'true'} />;
  }

  if (tag === 'br') return <br key={key} />;
  if (tag === 'hr') return <hr key={key} className="my-2 border-slate-300 dark:border-slate-700" />;

  if (tag === 'img') {
    const src = el.getAttribute('src');
    if (!isSafeMediaUrl(src)) return null;
    const alt = el.getAttribute('alt') || 'Exam visual asset';
    return (
      <img
        key={key}
        src={src!}
        alt={alt}
        referrerPolicy="no-referrer"
        className="max-w-full max-h-64 rounded border border-slate-200 dark:border-slate-700 my-2 object-contain inline-block"
      />
    );
  }

  const children = Array.from(el.childNodes).map((child, idx) => renderDomNode(child, `${key}-${idx}`));
  const style = parseSafeStyle(el.getAttribute('style'));

  // Map safe HTML tags strictly to React elements
  const allowedTags = new Set([
    'p',
    'div',
    'span',
    'bdi',
    'b',
    'strong',
    'i',
    'em',
    'u',
    's',
    'strike',
    'sub',
    'sup',
    'ul',
    'ol',
    'li',
    'blockquote',
    'pre',
    'code',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'h1',
    'h2',
    'h3',
    'h4',
    'font',
  ]);

  if (!allowedTags.has(tag)) {
    return <span key={key}>{children}</span>;
  }

  const rawDir = el.getAttribute('dir')?.trim().toLowerCase();
  const safeDir = rawDir === 'rtl' || rawDir === 'ltr' ? rawDir : undefined;

  // Handle legacy <font color="..." face="..." size="..."> from contentEditable execCommand
  if (tag === 'font') {
    const color = el.getAttribute('color');
    if (color && !/url\(|javascript:|expression\(/i.test(color)) {
      style.color = color;
    }
    const face = el.getAttribute('face');
    if (face && !/[<>\\]|url\(|javascript:/i.test(face)) {
      style.fontFamily = face;
    }
    const sizeAttr = el.getAttribute('size');
    if (sizeAttr) {
      const legacySizeMap: Record<string, string> = {
        '1': '9pt',
        '2': '10.5pt',
        '3': '12pt',
        '4': '14pt',
        '5': '18pt',
        '6': '24pt',
        '7': '32pt',
      };
      if (legacySizeMap[sizeAttr.trim()]) {
        style.fontSize = legacySizeMap[sizeAttr.trim()];
      }
    }
    return (
      <span key={key} dir={safeDir} style={style}>
        {children}
      </span>
    );
  }

  const elementProps: Record<string, unknown> = { key, style };
  if (safeDir) {
    elementProps.dir = safeDir;
  }
  if (tag === 'table') {
    const customTable = el.getAttribute('data-custom-table');
    if (customTable === 'true') elementProps['data-custom-table'] = 'true';
    const bStyle = el.getAttribute('data-border-style');
    if (bStyle && /^(full_grid|outer_only|dashed|horizontal_minimal|striped)$/.test(bStyle)) {
      elementProps['data-border-style'] = bStyle;
    }
    const bColor = el.getAttribute('data-border-color');
    if (bColor && /^#[0-9a-fA-F]{3,8}$/.test(bColor.trim())) {
      elementProps['data-border-color'] = bColor.trim();
    }
  }
  if (tag === 'td' || tag === 'th') {
    const colSpan = Number(el.getAttribute('colspan'));
    const rowSpan = Number(el.getAttribute('rowspan'));
    if (Number.isInteger(colSpan) && colSpan > 1 && colSpan <= 20) {
      elementProps.colSpan = colSpan;
    }
    if (Number.isInteger(rowSpan) && rowSpan > 1 && rowSpan <= 20) {
      elementProps.rowSpan = rowSpan;
    }
  }

  return React.createElement(tag, elementProps, ...children);
}

function trimTrailingEmptyHtml(raw: string): string {
  return raw
    .replace(/&amp;(?:nbsp|#160|#xA0);/gi, ' ')
    .replace(/&(?:nbsp|#160|#xA0);/gi, ' ')
    .replace(/[\u00A0\u200B]+/g, ' ')
    .replace(/مسسئول/g, 'مسؤول')
    .replace(/\bgreat\s+eat\s+cities\b/gi, 'great cities')
    .replace(/(?:\s|<br\s*\/?>|<p[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>|<div[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/div>)+$/gi, '')
    .replace(/^(?:\s|<br\s*\/?>|<p[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>)+/gi, '')
    .trim();
}

export function SafeRichContent({
  html,
  className = '',
  dir,
}: {
  html: string;
  className?: string;
  dir?: 'rtl' | 'ltr';
}) {
  if (!html) return null;
  const cleanedHtml = trimTrailingEmptyHtml(html);
  if (!cleanedHtml) return null;

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return (
      <div dir={dir} className={`rich-content ${className}`}>
        {cleanedHtml.replace(/<[^>]+>/g, ' ')}
      </div>
    );
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanedHtml, 'text/html');
  const nodes = Array.from(doc.body.childNodes).map((node, idx) => renderDomNode(node, `n-${idx}`));

  const hasCustomLeading = /\bleading-/.test(className);
  return (
    <div dir={dir} className={`rich-content ${hasCustomLeading ? '' : 'leading-relaxed'} ${className}`}>
      {nodes}
    </div>
  );
}
