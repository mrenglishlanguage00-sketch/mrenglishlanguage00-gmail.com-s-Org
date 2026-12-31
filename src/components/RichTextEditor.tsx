import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  Bold,
  ChevronDown,
  Code,
  Compass,
  FlaskConical,
  Highlighter,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Redo2,
  RemoveFormatting,
  Sigma,
  Strikethrough,
  Subscript,
  Superscript,
  Table as TableIcon,
  Underline,
  Undo2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatAngleDisplayText, toArabicIndicDigits, toWesternDigits } from '../lib/geometryEngine';
import { SafeRichContent } from './SafeRichContent';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  compact?: boolean;
  dir?: 'rtl' | 'ltr';
}

const MATH_SYMBOLS = [
  { label: 'كسر a/b', tex: '\\frac{a}{b}' },
  { label: 'جذر √', tex: '\\sqrt{x}' },
  { label: 'تكامل ∫', tex: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'مجموع ∑', tex: '\\sum_{i=1}^{n} x_i' },
  { label: 'أس x²', tex: 'x^{2}' },
  { label: 'نهاية lim', tex: '\\lim_{x \\to 0}' },
  { label: '±', tex: '\\pm' },
  { label: '≤', tex: '\\leq' },
  { label: '≥', tex: '\\geq' },
  { label: '≠', tex: '\\neq' },
  { label: 'π', tex: '\\pi' },
  { label: 'θ', tex: '\\theta' },
  { label: '→', tex: '\\rightarrow' },
  { label: '⇌', tex: '\\rightleftharpoons' },
  { label: 'H₂O', tex: '\\text{H}_2\\text{O}' },
];

const QUICK_MATH_GLYPHS_AR = ['°', '∠', '△', '⊥', '∥', '≅', '∼', '±', '≈', '≠', '≤', '≥', '√', '²', '³', 'ط'];
const QUICK_MATH_GLYPHS_EN = ['°', '∠', '△', '⊥', '∥', '≅', '∼', '±', '≈', '≠', '≤', '≥', '√', '²', '³', 'π'];

const SCIENTIFIC_RICH_SNIPPETS: Array<{ label: string; html: string }> = [
  { label: 'H₂O', html: 'H<sub>2</sub>O' },
  { label: 'CO₂', html: 'CO<sub>2</sub>' },
  { label: 'H₂SO₄', html: 'H<sub>2</sub>SO<sub>4</sub>' },
  { label: 'SO₄²⁻', html: 'SO<sub>4</sub><sup>2−</sup>' },
  { label: 'NO₃⁻', html: 'NO<sub>3</sub><sup>−</sup>' },
  { label: 'NH₄⁺', html: 'NH<sub>4</sub><sup>+</sup>' },
  { label: 'Fe³⁺', html: 'Fe<sup>3+</sup>' },
  { label: 'Ca²⁺', html: 'Ca<sup>2+</sup>' },
  { label: 'e⁻', html: 'e<sup>−</sup>' },
  { label: '10⁻⁶', html: '10<sup>−6</sup>' },
  { label: 'x²', html: 'x<sup>2</sup>' },
  { label: 'xₙ', html: 'x<sub>n</sub>' },
  { label: 'ΔH°', html: 'ΔH°' },
  { label: '⇌', html: ' ⇌ ' },
  { label: '⟶', html: ' ⟶ ' },
];

const TEXT_COLOR_SWATCHES = [
  { color: '#0f172a', labelAr: 'أسود رسمي', labelEn: 'Official Ink' },
  { color: '#1d4ed8', labelAr: 'أزرق أكاديمي', labelEn: 'Academic Blue' },
  { color: '#b91c1c', labelAr: 'أحمر تنبيهي', labelEn: 'Crimson' },
  { color: '#047857', labelAr: 'أخضر علمي', labelEn: 'Emerald' },
  { color: '#6d28d9', labelAr: 'بنفسجي', labelEn: 'Violet' },
  { color: '#b45309', labelAr: 'عنبر داكن', labelEn: 'Amber' },
];

const HIGHLIGHT_SWATCHES = [
  { color: '#fef08a', labelAr: 'تمييز أصفر', labelEn: 'Yellow Highlight' },
  { color: '#bfdbfe', labelAr: 'تمييز أزرق', labelEn: 'Blue Highlight' },
  { color: '#bbf7d0', labelAr: 'تمييز أخضر', labelEn: 'Green Highlight' },
  { color: '#fecdd3', labelAr: 'تمييز وردي', labelEn: 'Rose Highlight' },
  { color: 'transparent', labelAr: 'إزالة التظليل', labelEn: 'No Highlight' },
];

const FONT_SIZE_PT_STEPS = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32, 36];

const FONT_SIZE_OPTIONS = [
  { value: '8pt', labelAr: '8 pt (متناهي الصغر)', labelEn: '8 pt' },
  { value: '9pt', labelAr: '9 pt (دقيق)', labelEn: '9 pt' },
  { value: '10pt', labelAr: '10 pt (صغير)', labelEn: '10 pt' },
  { value: '11pt', labelAr: '11 pt (عادي)', labelEn: '11 pt' },
  { value: '12pt', labelAr: '12 pt (مقروء)', labelEn: '12 pt' },
  { value: '13pt', labelAr: '13 pt (واضح)', labelEn: '13 pt' },
  { value: '14pt', labelAr: '14 pt (الافتراضي)', labelEn: '14 pt (Default)' },
  { value: '16pt', labelAr: '16 pt (كبير)', labelEn: '16 pt' },
  { value: '18pt', labelAr: '18 pt (عنوان فرعي)', labelEn: '18 pt' },
  { value: '20pt', labelAr: '20 pt (عنوان)', labelEn: '20 pt' },
  { value: '22pt', labelAr: '22 pt (عنوان رئيسي)', labelEn: '22 pt' },
  { value: '24pt', labelAr: '24 pt (بارز)', labelEn: '24 pt' },
  { value: '28pt', labelAr: '28 pt (كبير جداً)', labelEn: '28 pt' },
  { value: '32pt', labelAr: '32 pt (لافت)', labelEn: '32 pt' },
  { value: '36pt', labelAr: '36 pt (ضخم)', labelEn: '36 pt' },
];

const FONT_FAMILY_OPTIONS = [
  { value: 'IBM Plex Sans Arabic, sans-serif', label: 'IBM Plex Arabic' },
  { value: 'Amiri, serif', label: 'Amiri (نسخ رسمي)' },
  { value: 'Cairo, sans-serif', label: 'Cairo (كايرو)' },
  { value: 'Tajawal, sans-serif', label: 'Tajawal (تجوال)' },
  { value: 'Readex Pro, sans-serif', label: 'Readex Pro' },
  { value: 'Times New Roman, serif', label: 'Times New Roman' },
  { value: 'Arial, sans-serif', label: 'Arial' },
  { value: 'JetBrains Mono, monospace', label: 'Monospace (Code)' },
];

const UNDERLINE_STYLES: Array<{
  value: 'solid' | 'double' | 'dashed' | 'dotted' | 'wavy';
  labelAr: string;
  labelEn: string;
}> = [
  { value: 'solid', labelAr: 'خط مفرد متصل', labelEn: 'Single Solid' },
  { value: 'double', labelAr: 'خط مزدوج', labelEn: 'Double' },
  { value: 'dashed', labelAr: 'خط متقطع', labelEn: 'Dashed' },
  { value: 'dotted', labelAr: 'خط منقط', labelEn: 'Dotted' },
  { value: 'wavy', labelAr: 'خط متموج', labelEn: 'Wavy' },
];

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

type TableBorderPreset = 'full_grid' | 'outer_only' | 'dashed' | 'horizontal_minimal' | 'striped';

interface TableCellDraft {
  text: string;
  bg: string;
  fg: string;
}

const TABLE_CELL_BG_SWATCHES = ['', '#eff6ff', '#ecfdf5', '#fef3c7', '#fee2e2', '#f3e8ff', '#f1f5f9'];

const BLOCK_TAG_NAMES = new Set([
  'P',
  'DIV',
  'LI',
  'UL',
  'OL',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TD',
  'TH',
  'BLOCKQUOTE',
  'PRE',
  'H1',
  'H2',
  'H3',
  'H4',
  'HR',
]);

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeightClass = 'min-h-[140px]',
  compact = false,
  dir,
}: RichTextEditorProps) {
  const { language, uploadImage, notify } = useApp();
  const isAr = language === 'ar';
  const editorDir: 'rtl' | 'ltr' = dir || (isAr ? 'rtl' : 'ltr');
  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [showMathDrawer, setShowMathDrawer] = useState(false);
  const [latexInput, setLatexInput] = useState('\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');
  const [showTableDrawer, setShowTableDrawer] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableHasHeader, setTableHasHeader] = useState(true);
  const [tableBorderPreset, setTableBorderPreset] = useState<TableBorderPreset>('full_grid');
  const [tableBorderColor, setTableBorderColor] = useState('#334155');
  const [tableHeaderBg, setTableHeaderBg] = useState('#eff6ff');
  const [tableHeaderFg, setTableHeaderFg] = useState('#0f172a');
  const [tableActiveCell, setTableActiveCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [tableGrid, setTableGrid] = useState<TableCellDraft[][]>(() =>
    Array.from({ length: 3 }, (_, r) =>
      Array.from({ length: 3 }, (__, c) => ({
        text: r === 0 ? (editorDir === 'rtl' ? `عنوان ${c + 1}` : `Header ${c + 1}`) : '',
        bg: '',
        fg: '',
      }))
    )
  );
  const [showSymbolDrawer, setShowSymbolDrawer] = useState(false);
  const [showUnderlineDrawer, setShowUnderlineDrawer] = useState(false);
  const [underlineStyle, setUnderlineStyle] = useState<'solid' | 'double' | 'dashed' | 'dotted' | 'wavy'>('solid');
  const [underlineThickness, setUnderlineThickness] = useState<'1px' | '2px' | '3px'>('2px');
  const [underlineColor, setUnderlineColor] = useState<string>('#1d4ed8');
  const [symbolLang, setSymbolLang] = useState<'ar' | 'en'>(editorDir === 'ltr' ? 'en' : 'ar');
  const [degreeValueInput, setDegreeValueInput] = useState(editorDir === 'ltr' ? '50' : '٥٠');
  const [activeFontSize, setActiveFontSize] = useState<string>('14pt');
  const [activeFontFamily, setActiveFontFamily] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (dir === 'ltr') {
      setSymbolLang('en');
      setDegreeValueInput((v) => (v === '٥٠' ? '50' : toWesternDigits(v)));
    } else if (dir === 'rtl') {
      setSymbolLang('ar');
      setDegreeValueInput((v) => (v === '50' ? '٥٠' : toArabicIndicDigits(v)));
    }
  }, [dir]);

  const sanitizeHtmlForEditor = (rawHtml: string): string => {
    if (!rawHtml || typeof DOMParser === 'undefined') return '';
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    doc
      .querySelectorAll('script, iframe, object, embed, svg, math, link, style, meta, base, form')
      .forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (
          name.startsWith('on') ||
          name === 'srcdoc' ||
          name === 'formaction' ||
          name === 'xlink:href' ||
          name === 'action' ||
          name === 'background' ||
          name === 'poster' ||
          val.startsWith('javascript:') ||
          val.startsWith('vbscript:') ||
          val.startsWith('data:text/html')
        ) {
          el.removeAttribute(attr.name);
        } else if (name === 'href') {
          const rawHref = attr.value.trim();
          const safeHref =
            rawHref.startsWith('https://') ||
            rawHref.startsWith('http://') ||
            rawHref.startsWith('/');
          if (!safeHref) el.removeAttribute(attr.name);
        } else if (name === 'style') {
          if (
            val.includes('expression(') ||
            val.includes('url(') ||
            val.includes('@import') ||
            val.includes('-moz-binding') ||
            val.includes('behavior:')
          ) {
            el.removeAttribute(attr.name);
          }
        } else if (name === 'dir' && val !== 'rtl' && val !== 'ltr') {
          el.removeAttribute(attr.name);
        }
      }
      if (el.tagName.toLowerCase() === 'img') {
        const src = (el.getAttribute('src') || '').trim();
        const safeImg =
          src.startsWith('/api/uploads/') ||
          src.startsWith('/assets/') ||
          src.startsWith('https://');
        if (!safeImg) el.remove();
      }
    });
    return doc.body.innerHTML;
  };

  useEffect(() => {
    if (!editorRef.current) return;
    const clean = sanitizeHtmlForEditor(value || '');
    if (editorRef.current.innerHTML !== clean) {
      editorRef.current.innerHTML = clean;
    }
  }, [value]);

  const syncToolbarFromNode = (node: Node | null) => {
    const root = editorRef.current;
    if (!root || !node) {
      setActiveFontSize('14pt');
      setActiveFontFamily('');
      return;
    }
    let cur: Node | null = node;
    let foundSize = '';
    let foundFamily = '';
    while (cur && cur !== root) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        const el = cur as HTMLElement;
        if (!foundSize && el.style.fontSize) {
          foundSize = el.style.fontSize.trim();
        }
        if (!foundFamily && el.style.fontFamily) {
          foundFamily = el.style.fontFamily.replace(/['"]/g, '').trim();
        }
      }
      cur = cur.parentNode;
    }
    setActiveFontSize(foundSize || '14pt');
    if (foundFamily) {
      const matched = FONT_FAMILY_OPTIONS.find(
        (opt) => opt.value.toLowerCase().split(',')[0].trim() === foundFamily.toLowerCase().split(',')[0].trim()
      );
      setActiveFontFamily(matched ? matched.value : '');
    } else {
      setActiveFontFamily('');
    }
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      const cloned = sel.getRangeAt(0).cloneRange();
      savedRangeRef.current = cloned;
      syncToolbarFromNode(cloned.startContainer);
    }
  };

  const restoreSelection = () => {
    const root = editorRef.current;
    if (!root) return;
    root.focus();
    const sel = window.getSelection();
    if (!sel) return;
    if (savedRangeRef.current && root.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
      return;
    }
    if (sel.rangeCount === 0 || !root.contains(sel.anchorNode)) {
      const fallback = document.createRange();
      fallback.selectNodeContents(root);
      fallback.collapse(false);
      sel.removeAllRanges();
      sel.addRange(fallback);
      savedRangeRef.current = fallback.cloneRange();
    }
  };

  const emitChange = () => {
    if (!editorRef.current) return;
    onChange(sanitizeHtmlForEditor(editorRef.current.innerHTML));
  };

  const exec = (command: string, val?: string) => {
    restoreSelection();
    document.execCommand(command, false, val);
    saveSelection();
    emitChange();
  };

  /**
   * Applies precise CSS inline styles (font-family, font-size, font-weight, color,
   * background-color, custom underline style/thickness/color) onto phrasing <span> runs
   * inside each block—never wrapping block tags (<p>, <div>, <li>, <td>) in <span>
   * (which DOMParser would split/strip) and clearing conflicting nested style declarations.
   */
  const applyInlineStyle = (styles: Record<string, string>) => {
    restoreSelection();
    const sel = window.getSelection();
    const root = editorRef.current;
    if (!sel || sel.rangeCount === 0 || !root) return;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;

    const styleKeys = Object.keys(styles);

    const makeStyledSpan = (): HTMLSpanElement => {
      const sp = document.createElement('span');
      Object.entries(styles).forEach(([k, v]) => {
        sp.style.setProperty(k, v);
      });
      return sp;
    };

    const stripConflictingDescendantStyles = (container: Node) => {
      if (container.nodeType === Node.ELEMENT_NODE || container.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
        const elems = Array.from((container as Element | DocumentFragment).querySelectorAll('*'));
        elems.forEach((rawEl) => {
          const el = rawEl as HTMLElement;
          if (el.hasAttribute('data-latex')) return;
          styleKeys.forEach((k) => el.style.removeProperty(k));
          if (el.tagName === 'FONT') {
            if (styles['font-size']) el.removeAttribute('size');
            if (styles['font-family']) el.removeAttribute('face');
            if (styles.color) el.removeAttribute('color');
          }
          if (el.getAttribute('style')?.trim() === '') {
            el.removeAttribute('style');
          }
        });
        // Unwrap bare <span> / <font> shells that have zero attributes left
        elems.forEach((rawEl) => {
          if ((rawEl.tagName === 'SPAN' || rawEl.tagName === 'FONT') && rawEl.attributes.length === 0 && rawEl.parentNode) {
            const parent = rawEl.parentNode;
            while (rawEl.firstChild) {
              parent.insertBefore(rawEl.firstChild, rawEl);
            }
            parent.removeChild(rawEl);
          }
        });
      }
    };

    const containsBlockTag = (node: Node): boolean => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (BLOCK_TAG_NAMES.has((node as HTMLElement).tagName)) return true;
      }
      for (const child of Array.from(node.childNodes)) {
        if (containsBlockTag(child)) return true;
      }
      return false;
    };

    const applyStylesInsideTree = (container: ParentNode): Node[] => {
      const children = Array.from(container.childNodes);
      const insertedTopNodes: Node[] = [];
      let inlineBuffer: Node[] = [];

      const flushInlineBuffer = () => {
        if (inlineBuffer.length === 0) return;
        const hasVisibleContent = inlineBuffer.some((n) => {
          if (n.nodeType === Node.TEXT_NODE) return (n.textContent || '').length > 0;
          return true;
        });
        if (!hasVisibleContent) {
          inlineBuffer = [];
          return;
        }
        const onlyWhitespace = inlineBuffer.every(
          (n) => n.nodeType === Node.TEXT_NODE && !(n.textContent || '').trim()
        );
        if (onlyWhitespace && inlineBuffer.some((n) => n.previousSibling && n.nextSibling)) {
          inlineBuffer = [];
          return;
        }
        const anchorBefore = inlineBuffer[0];
        const span = makeStyledSpan();
        container.insertBefore(span, anchorBefore);
        inlineBuffer.forEach((n) => span.appendChild(n));
        insertedTopNodes.push(span);
        inlineBuffer = [];
      };

      children.forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE && BLOCK_TAG_NAMES.has((child as HTMLElement).tagName)) {
          flushInlineBuffer();
          const blockEl = child as HTMLElement;
          // If the block has no block children of its own, style its inline runs
          const childHasNestedBlock = Array.from(blockEl.childNodes).some(
            (c) => c.nodeType === Node.ELEMENT_NODE && BLOCK_TAG_NAMES.has((c as HTMLElement).tagName)
          );
          if (childHasNestedBlock) {
            applyStylesInsideTree(blockEl);
          } else {
            applyStylesInsideTree(blockEl);
            // Also keep font properties on empty block elements (<p><br/></p>)
            if (!blockEl.textContent?.trim()) {
              Object.entries(styles).forEach(([k, v]) => {
                if (k === 'font-size' || k === 'font-family' || k === 'color' || k === 'font-weight') {
                  blockEl.style.setProperty(k, v);
                }
              });
            }
          }
          insertedTopNodes.push(blockEl);
        } else {
          inlineBuffer.push(child);
        }
      });
      flushInlineBuffer();
      return insertedTopNodes;
    };

    if (!range.collapsed) {
      const contents = range.extractContents();
      stripConflictingDescendantStyles(contents);

      if (!containsBlockTag(contents)) {
        const span = makeStyledSpan();
        span.appendChild(contents);
        range.insertNode(span);
        const nextRange = document.createRange();
        nextRange.selectNodeContents(span);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();
      } else {
        const styledNodes = applyStylesInsideTree(contents);
        const firstStyled = styledNodes[0] || contents.firstChild;
        const lastStyled = styledNodes[styledNodes.length - 1] || contents.lastChild;
        range.insertNode(contents);

        // Remove empty wrapper paragraphs left behind by extractContents() when selecting whole blocks
        Array.from(root.querySelectorAll('p, div')).forEach((blk) => {
          if (blk !== root && blk.childNodes.length === 0) {
            blk.remove();
          }
        });

        if (firstStyled && lastStyled && root.contains(firstStyled) && root.contains(lastStyled)) {
          const nextRange = document.createRange();
          nextRange.setStartBefore(firstStyled);
          nextRange.setEndAfter(lastStyled);
          sel.removeAllRanges();
          sel.addRange(nextRange);
          savedRangeRef.current = nextRange.cloneRange();
        }
      }

      if (styles['font-size']) setActiveFontSize(styles['font-size']);
      if (styles['font-family']) setActiveFontFamily(styles['font-family']);
      emitChange();
      return;
    }

    // Collapsed caret: if already inside an empty \u200B typing placeholder span, update it in place
    let anchorEl: HTMLElement | null =
      range.startContainer.nodeType === Node.ELEMENT_NODE
        ? (range.startContainer as HTMLElement)
        : range.startContainer.parentElement;
    if (
      anchorEl &&
      anchorEl !== root &&
      anchorEl.tagName === 'SPAN' &&
      (anchorEl.textContent || '') === '\u200B'
    ) {
      Object.entries(styles).forEach(([k, v]) => anchorEl!.style.setProperty(k, v));
      if (styles['font-size']) setActiveFontSize(styles['font-size']);
      if (styles['font-family']) setActiveFontFamily(styles['font-family']);
      emitChange();
      return;
    }

    // Collapsed caret: insert styled text node placeholder so user immediately types with chosen format
    const span = makeStyledSpan();
    const marker = document.createTextNode('\u200B');
    span.appendChild(marker);
    range.insertNode(span);
    const caretRange = document.createRange();
    caretRange.setStart(marker, 1);
    caretRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(caretRange);
    savedRangeRef.current = caretRange.cloneRange();
    if (styles['font-size']) setActiveFontSize(styles['font-size']);
    if (styles['font-family']) setActiveFontFamily(styles['font-family']);
    emitChange();
  };

  const stepFontSize = (direction: -1 | 1) => {
    const parsed = parseFloat(activeFontSize || '14');
    const currentPt = Number.isFinite(parsed) ? parsed : 14;
    let nextPt = currentPt;
    if (direction > 0) {
      nextPt = FONT_SIZE_PT_STEPS.find((s) => s > currentPt + 0.2) ?? FONT_SIZE_PT_STEPS[FONT_SIZE_PT_STEPS.length - 1];
    } else {
      const smaller = FONT_SIZE_PT_STEPS.filter((s) => s < currentPt - 0.2);
      nextPt = smaller.length > 0 ? smaller[smaller.length - 1] : FONT_SIZE_PT_STEPS[0];
    }
    applyInlineStyle({ 'font-size': `${nextPt}pt` });
  };

  const applyCustomUnderline = (
    nextStyle = underlineStyle,
    nextThick = underlineThickness,
    nextColor = underlineColor
  ) => {
    applyInlineStyle({
      'text-decoration-line': 'underline',
      'text-decoration-style': nextStyle,
      'text-decoration-thickness': nextThick,
      'text-decoration-color': nextColor,
      'text-underline-offset': '3px',
    });
  };

  const insertHtmlAtCursor = (html: string) => {
    const cleanHtml = sanitizeHtmlForEditor(html);
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = cleanHtml;
      const frag = document.createDocumentFragment();
      let lastNode: Node | null = null;
      while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
      }
      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else if (editorRef.current) {
      editorRef.current.insertAdjacentHTML('beforeend', cleanHtml);
    }
    saveSelection();
    emitChange();
  };

  const setBlockDirection = (dir: 'rtl' | 'ltr') => {
    restoreSelection();
    const root = editorRef.current;
    if (!root) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    let node: Node | null = sel.anchorNode;
    const blockTags = new Set(['P', 'DIV', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'TD', 'TH']);
    let targetBlock: HTMLElement | null = null;
    while (node && node !== root) {
      if (node.nodeType === Node.ELEMENT_NODE && blockTags.has((node as HTMLElement).tagName)) {
        targetBlock = node as HTMLElement;
        break;
      }
      node = node.parentNode;
    }

    if (!targetBlock) {
      document.execCommand('formatBlock', false, 'p');
      const nextSel = window.getSelection();
      let cur = nextSel?.anchorNode || null;
      while (cur && cur !== root) {
        if (cur.nodeType === Node.ELEMENT_NODE && blockTags.has((cur as HTMLElement).tagName)) {
          targetBlock = cur as HTMLElement;
          break;
        }
        cur = cur.parentNode;
      }
    }

    if (targetBlock && targetBlock !== root) {
      targetBlock.setAttribute('dir', dir);
      targetBlock.style.textAlign = dir === 'rtl' ? 'right' : 'left';
    } else {
      const fallback = dir === 'rtl' ? '<p dir="rtl" style="text-align:right;"><br/></p>' : '<p dir="ltr" style="text-align:left;"><br/></p>';
      insertHtmlAtCursor(fallback);
      return;
    }
    saveSelection();
    emitChange();
  };

  const insertInlineDirectionSpan = (dir: 'rtl' | 'ltr') => {
    restoreSelection();
    const sel = window.getSelection();
    const selectedText = sel && !sel.isCollapsed ? sel.toString() : '';
    if (selectedText.trim()) {
      const formatted =
        dir === 'ltr' ? toWesternDigits(selectedText) : toArabicIndicDigits(selectedText);
      insertHtmlAtCursor(`<bdi dir="${dir}">${escapeHtmlText(formatted)}</bdi>&#8203;`);
      return;
    }

    const sample = dir === 'ltr' ? 'text' : 'نص';
    const cleanHtml = `<bdi dir="${dir}">${sample}</bdi>`;
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const bdi = document.createElement('bdi');
      bdi.setAttribute('dir', dir);
      bdi.textContent = sample;
      const spaceAfter = document.createTextNode('\u200B');
      const frag = document.createDocumentFragment();
      frag.appendChild(bdi);
      frag.appendChild(spaceAfter);
      range.insertNode(frag);

      const innerRange = document.createRange();
      innerRange.selectNodeContents(bdi);
      sel.removeAllRanges();
      sel.addRange(innerRange);
      savedRangeRef.current = innerRange.cloneRange();
      emitChange();
      return;
    }
    insertHtmlAtCursor(cleanHtml);
  };

  const buildSmartDegreeHtml = (rawExpr: string, mode: 'ar' | 'en'): string => {
    const cleaned = rawExpr.trim().replace(/°+$/g, '').trim();
    if (!cleaned) {
      return mode === 'ar'
        ? '<bdi dir="rtl">\u200F°\u200F</bdi>'
        : '<bdi dir="ltr">°</bdi>';
    }
    if (mode === 'ar') {
      const formatted = formatAngleDisplayText(`${cleaned}°`, 'arabic_indic', true);
      return `<bdi dir="rtl">${escapeHtmlText(formatted)}</bdi>`;
    }
    const formatted = formatAngleDisplayText(`${cleaned}°`, 'western', false);
    return `<bdi dir="ltr">${escapeHtmlText(formatted)}</bdi>`;
  };

  const handleSmartFormatSelectionOrInsert = (mode: 'ar' | 'en') => {
    restoreSelection();
    const sel = window.getSelection();
    const selected = sel && !sel.isCollapsed ? sel.toString().trim() : '';
    const source = selected || degreeValueInput || (mode === 'ar' ? '٥٠' : '50');
    const html = buildSmartDegreeHtml(source, mode);
    insertHtmlAtCursor(`${html} `);
  };

  const handleInsertSmartGlyph = (glyph: string) => {
    if (glyph === '°') {
      if (symbolLang === 'ar') {
        insertHtmlAtCursor('<bdi dir="rtl">°\u200F</bdi>');
      } else {
        insertHtmlAtCursor('<bdi dir="ltr">°</bdi>');
      }
      return;
    }
    if (symbolLang === 'en') {
      insertHtmlAtCursor(`<bdi dir="ltr">${escapeHtmlText(glyph)}</bdi>`);
    } else {
      insertHtmlAtCursor(escapeHtmlText(glyph));
    }
  };

  const handleInsertLatex = () => {
    if (!latexInput.trim()) return;
    const escapedAttr = escapeHtmlText(latexInput);
    const escapedText = latexInput
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    insertHtmlAtCursor(
      `&nbsp;<span data-latex="${escapedAttr}" contenteditable="false" style="background:#e2e8f0;padding:2px 6px;border-radius:4px;font-family:monospace;direction:ltr;display:inline-block;">${escapedText}</span>&nbsp;`
    );
    setShowMathDrawer(false);
  };

  const resizeTableDraft = (nextR: number, nextC: number) => {
    const r = Math.max(1, Math.min(10, nextR));
    const c = Math.max(1, Math.min(8, nextC));
    setTableRows(r);
    setTableCols(c);
    setTableGrid((prev) =>
      Array.from({ length: r }, (_, ri) =>
        Array.from({ length: c }, (__, ci) => {
          const existing = prev[ri]?.[ci];
          if (existing) return existing;
          return {
            text: ri === 0 && tableHasHeader ? (editorDir === 'rtl' ? `العمود ${ci + 1}` : `Col ${ci + 1}`) : '',
            bg: '',
            fg: '',
          };
        })
      )
    );
  };

  const handleInsertTable = () => {
    const r = Math.max(1, Math.min(10, tableRows));
    const c = Math.max(1, Math.min(8, tableCols));
    const bCol = /^#[0-9a-fA-F]{3,8}$/.test(tableBorderColor) ? tableBorderColor : '#334155';
    const outerBorder =
      tableBorderPreset === 'dashed'
        ? `1.5px dashed ${bCol}`
        : tableBorderPreset === 'horizontal_minimal'
        ? `none`
        : `1.5px solid ${bCol}`;
    const tblStyle = `width:100%;border-collapse:collapse;margin:0.5rem 0;${
      tableBorderPreset === 'horizontal_minimal'
        ? `border-top:2px solid ${bCol};border-bottom:2px solid ${bCol};`
        : `border:${outerBorder};`
    }`;

    let html = `<table data-custom-table="true" data-border-style="${tableBorderPreset}" data-border-color="${bCol}" style="${tblStyle}"><tbody>`;
    for (let i = 0; i < r; i++) {
      html += '<tr>';
      for (let j = 0; j < c; j++) {
        const cell = tableGrid[i]?.[j] || { text: '', bg: '', fg: '' };
        const isHdr = tableHasHeader && i === 0;
        const tag = isHdr ? 'th' : 'td';
        const defaultStripedBg = tableBorderPreset === 'striped' && !isHdr && i % 2 === 1 ? '#f8fafc' : '';
        const bg = cell.bg || (isHdr ? tableHeaderBg : defaultStripedBg);
        const fg = cell.fg || (isHdr ? tableHeaderFg : '#0f172a');
        let cellBorder = `1px solid ${bCol}`;
        if (tableBorderPreset === 'outer_only') {
          cellBorder = isHdr ? `0 0 1.5px 0;border-bottom:1.5px solid ${bCol}` : 'none';
        } else if (tableBorderPreset === 'dashed') {
          cellBorder = `1px dashed ${bCol}`;
        } else if (tableBorderPreset === 'horizontal_minimal') {
          cellBorder = `none;border-bottom:${isHdr ? `1.5px solid ${bCol}` : `1px solid ${bCol}`}`;
        }
        const styleParts = [
          tableBorderPreset === 'outer_only'
            ? isHdr
              ? `border-bottom:1.5px solid ${bCol}`
              : 'border:none'
            : tableBorderPreset === 'horizontal_minimal'
            ? `border:none;border-bottom:${isHdr ? `1.5px solid ${bCol}` : `1px solid ${bCol}`}`
            : `border:${cellBorder}`,
          'padding:6px 8px',
          'text-align:center',
          bg ? `background-color:${bg}` : '',
          fg ? `color:${fg}` : '',
          isHdr ? 'font-weight:700' : '',
        ]
          .filter(Boolean)
          .join(';');
        const content = cell.text.trim() ? escapeHtmlText(cell.text) : '&nbsp;';
        html += `<${tag} style="${styleParts}">${content}</${tag}>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table><p><br/></p>';
    insertHtmlAtCursor(html);
    setShowTableDrawer(false);
  };

  const uploadAndInsertImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const url = await uploadImage(file, 'question');
      insertHtmlAtCursor(`<img src="${url}" alt="Illustration" />`);
      notify(isAr ? 'تم إدراج الصورة بنجاح' : 'Image inserted', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadAndInsertImageFile(file);
    e.target.value = '';
  };

  const btnCls =
    'p-1.5 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600';

  const textBtnCls =
    'px-2 py-1 rounded text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1';

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
      {/* Visual Formatting Toolbar (MS Word-Grade Typography + Scientific Sub/Super + Custom Underline) */}
      <div className="flex flex-wrap items-center gap-1 p-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80">
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('undo')} className={btnCls} title={isAr ? 'تراجع' : 'Undo'}>
          <Undo2 className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('redo')} className={btnCls} title={isAr ? 'إعادة' : 'Redo'}>
          <Redo2 className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('bold')} className={btnCls} title={isAr ? 'غامق (Ctrl+B)' : 'Bold'}>
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('italic')} className={btnCls} title={isAr ? 'مائل (Ctrl+I)' : 'Italic'}>
          <Italic className="w-4 h-4" />
        </button>

        {/* Underline + Custom Word-Style Underline Options Popover Trigger */}
        <div className="inline-flex items-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('underline')}
            className="p-1.5 rounded-s text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isAr ? 'تحته خط (Ctrl+U)' : 'Underline'}
          >
            <Underline className="w-4 h-4" style={{ textDecorationColor: underlineColor }} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => {
              setShowUnderlineDrawer((v) => !v);
              setShowMathDrawer(false);
              setShowTableDrawer(false);
              setShowSymbolDrawer(false);
            }}
            className={`px-1 py-1.5 rounded-e border-s border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              showUnderlineDrawer ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700' : ''
            }`}
            title={isAr ? 'نمط ولون وسمك التسطير (كـ Word)' : 'Underline style, color & thickness'}
          >
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('strikeThrough')} className={btnCls} title={isAr ? 'يتوسطه خط' : 'Strikethrough'}>
          <Strikethrough className="w-4 h-4" />
        </button>

        {/* Subscript X₂ & Superscript X² — always prominent for Chemistry/Physics/Math */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('subscript')}
          className={`${btnCls} border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80`}
          title={isAr ? 'حرف/رقم منخفض أسفل السطر (مثل H₂O)' : 'Subscript (e.g. H₂O)'}
        >
          <Subscript className="w-4 h-4 text-teal-700 dark:text-teal-300" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('superscript')}
          className={`${btnCls} border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80`}
          title={isAr ? 'أس/شحنة أعلى السطر (مثل x² أو Fe³⁺)' : 'Superscript (e.g. x² or Fe³⁺)'}
        >
          <Superscript className="w-4 h-4 text-blue-700 dark:text-blue-300" />
        </button>

        <span className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Typography Controls: Font Family, Point Size (+ Quick A-/A+ Steppers), Weight */}
        {!compact && (
          <select
            aria-label={isAr ? 'نوع الخط' : 'Font Family'}
            value={activeFontFamily}
            onMouseDown={saveSelection}
            onChange={(e) => {
              const fontVal = e.target.value;
              if (fontVal) {
                applyInlineStyle({ 'font-family': fontVal });
              }
            }}
            className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            <option value="">{isAr ? 'نوع الخط' : 'Font Family'}</option>
            {FONT_FAMILY_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        )}

        <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => stepFontSize(-1)}
            className="px-1.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-e border-slate-200 dark:border-slate-700"
            title={isAr ? 'تصغير حجم الخط المحدد' : 'Decrease font size'}
          >
            A-
          </button>
          <select
            aria-label={isAr ? 'حجم الخط' : 'Font Size'}
            value={activeFontSize}
            onMouseDown={saveSelection}
            onChange={(e) => {
              const sz = e.target.value;
              if (sz) {
                applyInlineStyle({ 'font-size': sz });
              }
            }}
            className="text-xs px-1.5 py-1 bg-transparent text-slate-800 dark:text-slate-100 tabular-nums focus:outline-none"
          >
            <option value="">{isAr ? 'الحجم (pt)' : 'Size (pt)'}</option>
            {activeFontSize && !FONT_SIZE_OPTIONS.some((sz) => sz.value === activeFontSize) && (
              <option value={activeFontSize}>{activeFontSize}</option>
            )}
            {FONT_SIZE_OPTIONS.map((sz) => (
              <option key={sz.value} value={sz.value}>
                {isAr ? sz.labelAr : sz.labelEn}
              </option>
            ))}
          </select>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => stepFontSize(1)}
            className="px-1.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-s border-slate-200 dark:border-slate-700"
            title={isAr ? 'تكبير حجم الخط المحدد' : 'Increase font size'}
          >
            A+
          </button>
        </div>

        {!compact && (
          <select
            aria-label={isAr ? 'وزن الخط' : 'Font Weight'}
            onMouseDown={saveSelection}
            onChange={(e) => {
              const wt = e.target.value;
              if (wt) {
                applyInlineStyle({ 'font-weight': wt });
                e.target.value = '';
              }
            }}
            defaultValue=""
            className="text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            <option value="" disabled>{isAr ? 'الوزن' : 'Weight'}</option>
            <option value="400">{isAr ? 'عادي (400)' : 'Regular (400)'}</option>
            <option value="500">{isAr ? 'متوسط (500)' : 'Medium (500)'}</option>
            <option value="700">{isAr ? 'عريض (700)' : 'Bold (700)'}</option>
            <option value="800">{isAr ? 'سميك جداً (800)' : 'Extra Bold (800)'}</option>
          </select>
        )}

        <span className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Text Color Swatches + Custom Color Picker */}
        <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          {!compact &&
            TEXT_COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.color}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  saveSelection();
                }}
                onClick={() => applyInlineStyle({ color: sw.color })}
                title={isAr ? sw.labelAr : sw.labelEn}
                style={{ backgroundColor: sw.color }}
                className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600 hover:scale-110 transition-transform"
              />
            ))}
          <label className="cursor-pointer flex items-center gap-0.5 ps-0.5" title={isAr ? 'لون خط مخصص' : 'Custom Text Color'}>
            <span className="text-xs font-extrabold underline decoration-2 text-slate-700 dark:text-slate-200">A</span>
            <input
              type="color"
              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
              onMouseDown={saveSelection}
              onChange={(e) => applyInlineStyle({ color: e.target.value })}
            />
          </label>
        </div>

        {/* Highlight Color Picker */}
        <label className={`${btnCls} cursor-pointer flex items-center gap-1`} title={isAr ? 'تظليل النص' : 'Highlight'}>
          <Highlighter className="w-3.5 h-3.5" />
          <input
            type="color"
            defaultValue="#fef08a"
            className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
            onMouseDown={saveSelection}
            onChange={(e) => applyInlineStyle({ 'background-color': e.target.value })}
          />
        </label>

        <span className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyRight')} className={btnCls} title={isAr ? 'محاذاة لليمين' : 'Align Right'}>
          <AlignRight className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyCenter')} className={btnCls} title={isAr ? 'توسيط' : 'Center'}>
          <AlignCenter className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyLeft')} className={btnCls} title={isAr ? 'محاذاة لليسار' : 'Align Left'}>
          <AlignLeft className="w-4 h-4" />
        </button>
        {!compact && (
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyFull')} className={btnCls} title={isAr ? 'ضبط' : 'Justify'}>
            <AlignJustify className="w-4 h-4" />
          </button>
        )}

        <span className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Block & Inline Bidirectional (RTL / LTR) Controls */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => setBlockDirection('rtl')}
          className={textBtnCls}
          title={isAr ? 'تعيين اتجاه الفقرة الحالية من اليمين لليسار (RTL)' : 'Set paragraph direction RTL'}
        >
          <Pilcrow className="w-3.5 h-3.5 text-emerald-600" />
          <span>RTL</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => setBlockDirection('ltr')}
          className={textBtnCls}
          title={isAr ? 'تعيين اتجاه الفقرة الحالية من اليسار لليمين (LTR)' : 'Set paragraph direction LTR'}
        >
          <Pilcrow className="w-3.5 h-3.5 text-blue-600" />
          <span>LTR</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => insertInlineDirectionSpan('ltr')}
          className={`${textBtnCls} border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300`}
          title={isAr ? 'إدراج أو عزل مقطع إنجليزي/رياضي LTR داخل الفقرة العربية دون تخريب الترتيب' : 'Isolate inline LTR span inside paragraph'}
        >
          <ArrowLeftRight className="w-3 h-3" />
          <span>{isAr ? 'مقطع LTR' : 'Inline LTR'}</span>
        </button>
        {!compact && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => insertInlineDirectionSpan('rtl')}
            className={`${textBtnCls} border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300`}
            title={isAr ? 'إدراج أو عزل مقطع عربي RTL داخل فقرة إنجليزية' : 'Isolate inline RTL span inside paragraph'}
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span>{isAr ? 'مقطع RTL' : 'Inline RTL'}</span>
          </button>
        )}

        <span className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertUnorderedList')} className={btnCls} title={isAr ? 'قائمة نقطية' : 'Bullet List'}>
          <List className="w-4 h-4" />
        </button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertOrderedList')} className={btnCls} title={isAr ? 'قائمة مرقمة' : 'Numbered List'}>
          <ListOrdered className="w-4 h-4" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => {
            setShowTableDrawer((p) => !p);
            setShowMathDrawer(false);
            setShowSymbolDrawer(false);
            setShowUnderlineDrawer(false);
          }}
          className={`${textBtnCls} ${
            showTableDrawer
              ? 'bg-blue-700 text-white hover:bg-blue-800'
              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
          }`}
          title={isAr ? 'مصمم الجداول الملونة التفاعلي' : 'Visual Styled Table Designer'}
        >
          <TableIcon className="w-3.5 h-3.5" />
          <span>{isAr ? 'جدول' : 'Table'}</span>
        </button>

        {!compact && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => insertHtmlAtCursor('<pre dir="ltr"><code>// code block</code></pre><p><br/></p>')}
            className={btnCls}
            title={isAr ? 'مقطع برمجي' : 'Code Block'}
          >
            <Code className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => {
            setShowSymbolDrawer((p) => !p);
            setShowMathDrawer(false);
            setShowTableDrawer(false);
            setShowUnderlineDrawer(false);
          }}
          className={`${textBtnCls} ${
            showSymbolDrawer
              ? 'bg-blue-700 text-white hover:bg-blue-800'
              : 'text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
          }`}
          title={isAr ? 'درجات الزوايا، الصيغ الكيميائية، والأيونات الذكية' : 'Smart Degrees, Ions & Science Symbols'}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{isAr ? '°±∠ وصيغ علمية' : '°±∠ & Science'}</span>
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => {
            setShowMathDrawer((p) => !p);
            setShowTableDrawer(false);
            setShowSymbolDrawer(false);
            setShowUnderlineDrawer(false);
          }}
          className={`${btnCls} flex items-center gap-1 px-2 text-xs font-medium text-blue-700 dark:text-blue-300`}
          title={isAr ? 'إدراج معادلة KaTeX' : 'Insert KaTeX Formula'}
        >
          <Sigma className="w-4 h-4" />
          <span className="whitespace-nowrap">{isAr ? 'معادلة' : 'Math'}</span>
        </button>

        <button
          type="button"
          disabled={uploading}
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`${btnCls} flex items-center gap-1 px-2 text-xs font-medium`}
          title={isAr ? 'إدراج صورة داخل النص' : 'Insert Image'}
        >
          <ImagePlus className="w-4 h-4" />
          <span className="whitespace-nowrap">{uploading ? '...' : isAr ? 'صورة' : 'Image'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleImageFile}
        />

        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('removeFormat')} className={btnCls} title={isAr ? 'إزالة التنسيق' : 'Clear Formatting'}>
          <RemoveFormatting className="w-4 h-4" />
        </button>
      </div>

      {/* Custom MS Word-Style Underline & Highlight Designer Drawer */}
      {showUnderlineDrawer && (
        <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-indigo-50/50 dark:bg-slate-800/70 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              {isAr ? 'تخصيص خط التسطير (النمط، السُمك، واللون):' : 'Custom Underline Style, Thickness & Color:'}
            </span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyCustomUnderline()}
              className="px-3 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
            >
              {isAr ? 'تطبيق التسطير المخصص على المحدد' : 'Apply Underline'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {isAr ? 'النمط:' : 'Style:'}
            </span>
            {UNDERLINE_STYLES.map((st) => (
              <button
                key={st.value}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setUnderlineStyle(st.value);
                  applyCustomUnderline(st.value, underlineThickness, underlineColor);
                }}
                className={`px-2.5 py-1 rounded border font-semibold transition-colors ${
                  underlineStyle === st.value
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span
                  style={{
                    textDecorationLine: 'underline',
                    textDecorationStyle: st.value,
                    textDecorationThickness: '2px',
                    textDecorationColor: underlineStyle === st.value ? '#ffffff' : underlineColor,
                  }}
                >
                  {isAr ? st.labelAr : st.labelEn}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isAr ? 'السُمك:' : 'Thickness:'}
              </span>
              {(['1px', '2px', '3px'] as const).map((th) => (
                <button
                  key={th}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setUnderlineThickness(th);
                    applyCustomUnderline(underlineStyle, th, underlineColor);
                  }}
                  className={`px-2 py-0.5 rounded border font-bold tabular-nums ${
                    underlineThickness === th
                      ? 'bg-slate-900 dark:bg-blue-700 text-white border-slate-900'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {th}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isAr ? 'لون الخط السفلي:' : 'Line Color:'}
              </span>
              {['#0f172a', '#1d4ed8', '#b91c1c', '#047857', '#7c3aed', '#d97706'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setUnderlineColor(c);
                    applyCustomUnderline(underlineStyle, underlineThickness, c);
                  }}
                  style={{ backgroundColor: c }}
                  className={`w-4 h-4 rounded-full border-2 ${
                    underlineColor === c ? 'border-white ring-2 ring-blue-600 scale-110' : 'border-slate-300'
                  }`}
                />
              ))}
              <input
                type="color"
                value={underlineColor}
                onMouseDown={saveSelection}
                onChange={(e) => {
                  setUnderlineColor(e.target.value);
                  applyCustomUnderline(underlineStyle, underlineThickness, e.target.value);
                }}
                className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                title={isAr ? 'لون تسطير مخصص' : 'Custom underline color'}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isAr ? 'تظليل سريع:' : 'Quick Highlight:'}
              </span>
              {HIGHLIGHT_SWATCHES.map((hl) => (
                <button
                  key={hl.color}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyInlineStyle({ 'background-color': hl.color })}
                  title={isAr ? hl.labelAr : hl.labelEn}
                  style={{ backgroundColor: hl.color === 'transparent' ? '#ffffff' : hl.color }}
                  className="w-4 h-4 rounded border border-slate-300 dark:border-slate-600 text-xs font-bold flex items-center justify-center"
                >
                  {hl.color === 'transparent' ? '×' : ''}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Language-Aware Smart Degrees, Geometry & Chemical Ion Symbols Drawer */}
      {showSymbolDrawer && (
        <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100">
              <span>{isAr ? 'لغة الرموز والدرجات:' : 'Symbol Context Language:'}</span>
              <div className="inline-flex rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSymbolLang('ar');
                    setDegreeValueInput((v) => toArabicIndicDigits(v));
                  }}
                  className={`px-2 py-0.5 rounded font-bold whitespace-nowrap ${
                    symbolLang === 'ar'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'عربي (RTL — ° أعلى اليسار)' : 'Arabic RTL'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSymbolLang('en');
                    setDegreeValueInput((v) => toWesternDigits(v));
                  }}
                  className={`px-2 py-0.5 rounded font-bold whitespace-nowrap ${
                    symbolLang === 'en'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'إنجليزي (LTR — ° أعلى اليمين)' : 'English LTR'}
                </button>
              </div>
            </div>
            <span className="text-xs text-slate-500">
              {symbolLang === 'ar'
                ? 'مثال عربي منضبط: ٥٠°\u200F أو (٢س + ١٠)°\u200F'
                : 'LTR isolated example: 50° or (2x + 10)°'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              dir={symbolLang === 'ar' ? 'rtl' : 'ltr'}
              value={degreeValueInput}
              onChange={(e) => setDegreeValueInput(e.target.value)}
              placeholder={symbolLang === 'ar' ? 'مثال: ٥٠ أو ٢س + ١٠' : 'e.g. 50 or 2x + 10'}
              className="w-44 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSmartFormatSelectionOrInsert(symbolLang)}
              className="px-3 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
            >
              {isAr ? 'إدراج بعلامة الدرجة ° المنضبطة' : 'Insert Smart Degree °'}
            </button>
            {(symbolLang === 'ar' ? ['٣٠', '٤٥', '٦٠', '٩٠', '١٨٠'] : ['30', '45', '60', '90', '180']).map((presetDeg) => (
              <button
                key={presetDeg}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertHtmlAtCursor(`${buildSmartDegreeHtml(presetDeg, symbolLang)} `)}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold hover:border-blue-500"
              >
                {symbolLang === 'ar' ? `${presetDeg}°\u200F` : `${presetDeg}°`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(symbolLang === 'ar' ? QUICK_MATH_GLYPHS_AR : QUICK_MATH_GLYPHS_EN).map((g) => (
              <button
                key={g}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleInsertSmartGlyph(g)}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold hover:bg-blue-50 dark:hover:bg-slate-700"
              >
                {g}
              </button>
            ))}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                insertHtmlAtCursor(
                  symbolLang === 'ar'
                    ? 'ق (∠ أ ب جـ) = '
                    : '<bdi dir="ltr">m(&ang;ABC) = </bdi>'
                )
              }
              className="px-2 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-bold whitespace-nowrap"
            >
              {symbolLang === 'ar' ? 'ق (∠ أ ب جـ) =' : 'm(∠ABC) ='}
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                insertHtmlAtCursor(
                  symbolLang === 'ar'
                    ? '△ أ ب جـ ≅ △ د هـ و'
                    : '<bdi dir="ltr">△ABC ≅ △DEF</bdi>'
                )
              }
              className="px-2 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-bold whitespace-nowrap"
            >
              {symbolLang === 'ar' ? '△ أ ب جـ ≅ △ د هـ و' : '△ABC ≅ △DEF'}
            </button>
          </div>

          {/* Chemical Ions, Subscripts & Physics Powers Strip */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-teal-700 dark:text-teal-300 me-1">
              <FlaskConical className="w-3.5 h-3.5" />
              {isAr ? 'أيونات وصيغ علمية جاهزة (أعلى/أسفل السطر):' : 'Ready Sub/Sup Formulas:'}
            </span>
            {SCIENTIFIC_RICH_SNIPPETS.map((snip) => (
              <button
                key={snip.label}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertHtmlAtCursor(`<bdi dir="ltr">${snip.html}</bdi>&nbsp;`)}
                className="px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-200 font-semibold hover:bg-teal-100"
              >
                {snip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Inline KaTeX Math Drawer */}
      {showMathDrawer && (
        <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-blue-50/50 dark:bg-slate-800/50 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {MATH_SYMBOLS.map((sym) => (
              <button
                key={sym.label}
                type="button"
                onClick={() => setLatexInput((prev) => `${prev} ${sym.tex}`.trim())}
                className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800"
              >
                {sym.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              dir="ltr"
              value={latexInput}
              onChange={(e) => setLatexInput(e.target.value)}
              placeholder="e.g. \int_0^1 x^2 dx"
              className="flex-1 px-3 py-1.5 text-sm font-mono rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={handleInsertLatex}
              className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
            >
              {isAr ? 'إدراج المعادلة' : 'Insert Equation'}
            </button>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <span>{isAr ? 'معاينة:' : 'Preview:'}</span>
            <SafeRichContent html={`<span data-latex="${escapeHtmlText(latexInput)}"></span>`} />
          </div>
        </div>
      )}

      {/* Visual Interactive Table Designer Drawer */}
      {showTableDrawer && (
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 dark:text-white">
              {isAr ? 'مصمم الجدول التفاعلي (ألوان، إطارات، وخلايا حرة)' : 'Visual Table Designer (Frames, Colors & Live Grid)'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                <span>{isAr ? 'صفوف:' : 'Rows:'}</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={tableRows}
                  onChange={(e) => resizeTableDraft(Number(e.target.value) || 1, tableCols)}
                  className="w-14 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
                />
              </label>
              <label className="flex items-center gap-1">
                <span>{isAr ? 'أعمدة:' : 'Cols:'}</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={tableCols}
                  onChange={(e) => resizeTableDraft(tableRows, Number(e.target.value) || 1)}
                  className="w-14 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
                />
              </label>
              <label className="flex items-center gap-1 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={tableHasHeader}
                  onChange={(e) => setTableHasHeader(e.target.checked)}
                />
                <span>{isAr ? 'صف عنوان' : 'Header Row'}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300">{isAr ? 'الإطار:' : 'Frame:'}</span>
            {(
              [
                { id: 'full_grid', ar: 'شبكة كاملة', en: 'Full Grid' },
                { id: 'outer_only', ar: 'إطار خارجي فقط', en: 'Outer Frame' },
                { id: 'dashed', ar: 'متقطع', en: 'Dashed' },
                { id: 'horizontal_minimal', ar: 'أكاديمي أفقي', en: 'Minimal Academic' },
                { id: 'striped', ar: 'صفوف متبادلة', en: 'Zebra Striped' },
              ] as const
            ).map((bp) => (
              <button
                key={bp.id}
                type="button"
                onClick={() => setTableBorderPreset(bp.id)}
                className={`px-2 py-1 rounded border font-semibold ${
                  tableBorderPreset === bp.id
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                }`}
              >
                {isAr ? bp.ar : bp.en}
              </button>
            ))}
            <label className="flex items-center gap-1 ms-1">
              <span>{isAr ? 'لون الإطار:' : 'Border:'}</span>
              <input
                type="color"
                value={tableBorderColor}
                onChange={(e) => setTableBorderColor(e.target.value)}
                className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>
            {tableHasHeader && (
              <>
                <label className="flex items-center gap-1">
                  <span>{isAr ? 'خلفية الترويسة:' : 'Header Bg:'}</span>
                  <input
                    type="color"
                    value={tableHeaderBg}
                    onChange={(e) => setTableHeaderBg(e.target.value)}
                    className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span>{isAr ? 'خط الترويسة:' : 'Header Text:'}</span>
                  <input
                    type="color"
                    value={tableHeaderFg}
                    onChange={(e) => setTableHeaderFg(e.target.value)}
                    className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                  />
                </label>
              </>
            )}
          </div>

          {/* Active cell styling strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                {isAr
                  ? `تلوين الخلية المحددة (${tableActiveCell.r + 1}×${tableActiveCell.c + 1}):`
                  : `Active Cell (${tableActiveCell.r + 1}×${tableActiveCell.c + 1}) Fill:`}
              </span>
              {TABLE_CELL_BG_SWATCHES.map((sw) => (
                <button
                  key={sw || 'none'}
                  type="button"
                  onClick={() =>
                    setTableGrid((prev) =>
                      prev.map((row, ri) =>
                        ri === tableActiveCell.r
                          ? row.map((cell, ci) => (ci === tableActiveCell.c ? { ...cell, bg: sw } : cell))
                          : row
                      )
                    )
                  }
                  style={{ backgroundColor: sw || '#ffffff' }}
                  className="w-4 h-4 rounded border border-slate-300 text-xs font-bold flex items-center justify-center"
                >
                  {sw === '' ? '×' : ''}
                </button>
              ))}
              <label className="flex items-center gap-1 ms-1">
                <span>{isAr ? 'لون النص:' : 'Text:'}</span>
                <input
                  type="color"
                  value={tableGrid[tableActiveCell.r]?.[tableActiveCell.c]?.fg || '#0f172a'}
                  onChange={(e) => {
                    const col = e.target.value;
                    setTableGrid((prev) =>
                      prev.map((row, ri) =>
                        ri === tableActiveCell.r
                          ? row.map((cell, ci) => (ci === tableActiveCell.c ? { ...cell, fg: col } : cell))
                          : row
                      )
                    );
                  }}
                  className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleInsertTable}
              className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold whitespace-nowrap"
            >
              {isAr ? 'إدراج الجدول المصمّم' : 'Insert Styled Table'}
            </button>
          </div>

          {/* Live Interactive Editable Grid */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2">
            <table
              className="w-full border-collapse text-xs"
              style={{
                border: tableBorderPreset === 'horizontal_minimal' ? 'none' : `1.5px ${tableBorderPreset === 'dashed' ? 'dashed' : 'solid'} ${tableBorderColor}`,
              }}
            >
              <tbody>
                {tableGrid.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => {
                      const isHdr = tableHasHeader && ri === 0;
                      const isActive = tableActiveCell.r === ri && tableActiveCell.c === ci;
                      const bg =
                        cell.bg ||
                        (isHdr ? tableHeaderBg : tableBorderPreset === 'striped' && ri % 2 === 1 ? '#f8fafc' : '#ffffff');
                      const fg = cell.fg || (isHdr ? tableHeaderFg : '#0f172a');
                      return (
                        <td
                          key={ci}
                          onClick={() => setTableActiveCell({ r: ri, c: ci })}
                          style={{
                            backgroundColor: bg,
                            border:
                              tableBorderPreset === 'outer_only'
                                ? isHdr
                                  ? `1px solid ${tableBorderColor}`
                                  : 'none'
                                : tableBorderPreset === 'dashed'
                                ? `1px dashed ${tableBorderColor}`
                                : `1px solid ${tableBorderColor}`,
                          }}
                          className={`p-1 ${isActive ? 'ring-2 ring-inset ring-blue-600' : ''}`}
                        >
                          <input
                            type="text"
                            value={cell.text}
                            onFocus={() => setTableActiveCell({ r: ri, c: ci })}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTableGrid((prev) =>
                                prev.map((rArr, rIdx) =>
                                  rIdx === ri ? rArr.map((cObj, cIdx) => (cIdx === ci ? { ...cObj, text: val } : cObj)) : rArr
                                )
                              );
                            }}
                            placeholder={isHdr ? (isAr ? 'عنوان' : 'Header') : '...'}
                            style={{ color: fg }}
                            className={`w-full bg-transparent text-center px-1.5 py-1 focus:outline-none ${isHdr ? 'font-bold' : ''}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ContentEditable Surface */}
      <div
        ref={editorRef}
        dir={editorDir}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer?.types || []).includes('Files')) {
            e.preventDefault();
          }
        }}
        onDrop={(e) => {
          const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
          if (files.length === 0) return;
          e.preventDefault();
          e.stopPropagation();
          saveSelection();
          void uploadAndInsertImageFile(files[0]);
        }}
        onPaste={(e) => {
          const items = Array.from(e.clipboardData?.items || []);
          const imageItem = items.find((it) => it.kind === 'file' && it.type.startsWith('image/'));
          if (imageItem) {
            const imgFile = imageItem.getAsFile();
            if (imgFile) {
              e.preventDefault();
              saveSelection();
              void uploadAndInsertImageFile(imgFile);
              return;
            }
          }
          const html = e.clipboardData?.getData('text/html');
          const plain = e.clipboardData?.getData('text/plain') || '';
          if (!html && !plain) return;
          e.preventDefault();

          const sel = window.getSelection();
          if (!sel || sel.rangeCount === 0) return;

          const insertCleanFragment = (frag: DocumentFragment) => {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const lastNode = frag.lastChild;
            range.insertNode(frag);
            if (lastNode) {
              const nextRange = document.createRange();
              nextRange.setStartAfter(lastNode);
              nextRange.collapse(true);
              sel.removeAllRanges();
              sel.addRange(nextRange);
            }
            saveSelection();
            emitChange();
          };

          if (html && typeof DOMParser !== 'undefined') {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const forbiddenTags = new Set(['script', 'style', 'meta', 'link', 'title', 'head', 'xml', 'object', 'iframe']);
            const allowedTags = new Set([
              'p', 'div', 'span', 'bdi', 'b', 'strong', 'i', 'em', 'u', 's', 'strike',
              'sub', 'sup', 'br', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'code',
            ]);
            const dropInlineProps = [
              'font-size', 'font-family', 'line-height', 'margin', 'margin-top', 'margin-bottom',
              'margin-left', 'margin-right', 'padding', 'padding-top', 'padding-bottom',
              'padding-left', 'padding-right', 'background', 'background-color', 'color', 'letter-spacing',
            ];

            const cleanNode = (node: Node): Node | null => {
              if (node.nodeType === Node.TEXT_NODE) {
                return document.createTextNode(node.textContent || '');
              }
              if (node.nodeType !== Node.ELEMENT_NODE) return null;
              const el = node as HTMLElement;
              const tag = el.tagName.toLowerCase();
              if (forbiddenTags.has(tag)) return null;

              if (!allowedTags.has(tag)) {
                const wrapper = document.createDocumentFragment();
                Array.from(el.childNodes).forEach((ch) => {
                  const cleaned = cleanNode(ch);
                  if (cleaned) wrapper.appendChild(cleaned);
                });
                return wrapper;
              }

              const out = document.createElement(tag === 'font' ? 'span' : tag);
              if (tag === 'td' || tag === 'th') {
                const cs = el.getAttribute('colspan');
                const rs = el.getAttribute('rowspan');
                if (cs && /^\d+$/.test(cs)) out.setAttribute('colspan', cs);
                if (rs && /^\d+$/.test(rs)) out.setAttribute('rowspan', rs);
              }
              const rawStyle = el.getAttribute('style') || '';
              if (rawStyle) {
                const kept: string[] = [];
                rawStyle.split(';').forEach((decl) => {
                  const idx = decl.indexOf(':');
                  if (idx === -1) return;
                  const prop = decl.slice(0, idx).trim().toLowerCase();
                  const val = decl.slice(idx + 1).trim();
                  if (!prop || !val || prop.startsWith('mso-')) return;
                  if (dropInlineProps.includes(prop)) return;
                  if (prop === 'font-weight' && (val === 'normal' || val === '400')) return;
                  if (prop === 'font-style' && val === 'normal') return;
                  if (prop === 'text-align' || prop === 'font-weight' || prop === 'font-style' || prop === 'text-decoration' || prop === 'vertical-align') {
                    kept.push(`${prop}: ${val}`);
                  }
                });
                if (kept.length > 0) out.setAttribute('style', kept.join('; '));
              }

              Array.from(el.childNodes).forEach((ch) => {
                const cleaned = cleanNode(ch);
                if (cleaned) out.appendChild(cleaned);
              });

              if ((tag === 'span' || tag === 'font') && out.attributes.length === 0) {
                const unwrap = document.createDocumentFragment();
                while (out.firstChild) unwrap.appendChild(out.firstChild);
                return unwrap;
              }
              return out;
            };

            const frag = document.createDocumentFragment();
            Array.from(doc.body.childNodes).forEach((ch) => {
              const cleaned = cleanNode(ch);
              if (cleaned) frag.appendChild(cleaned);
            });
            insertCleanFragment(frag);
            return;
          }

          const frag = document.createDocumentFragment();
          const lines = plain.replace(/\r\n?/g, '\n').split('\n');
          lines.forEach((line, i) => {
            if (i > 0) frag.appendChild(document.createElement('br'));
            frag.appendChild(document.createTextNode(line));
          });
          insertCleanFragment(frag);
        }}
        onBlur={() => {
          saveSelection();
          emitChange();
        }}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        data-placeholder={placeholder}
        className={`rich-content rich-editor-surface p-3.5 ${minHeightClass} text-sm sm:text-base text-slate-900 dark:text-slate-100 focus:outline-none overflow-y-auto empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400`}
      />
    </div>
  );
}
