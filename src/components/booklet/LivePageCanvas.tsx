import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Columns2,
  Copy,
  Cpu,
  Database,
  Edit3,
  FolderInput,
  Globe,
  GripVertical,
  FilePlus2,
  FileText,
  Heading,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Scissors,
  Sigma,
  SlidersHorizontal,
  Square,
  Table2,
  Trash2,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BookletBlockView, BookletPageView, type BookletPageInteractiveProps } from '../BookletRenderer';
import { RichTextEditor } from '../RichTextEditor';
import type { BookletVirtualPage } from '../../lib/bookletEngine';
import {
  BOOKLET_BLOCK_META,
  BOOKLET_BOX_STYLES,
  BOOKLET_CONTENT_LANGUAGE_PRESETS,
  BOOKLET_HEADING_STYLES,
  BOOKLET_IMAGE_TEXT_LAYOUTS,
  BOOKLET_PAGE_FRAMES,
  BOOKLET_PAGE_NUMBER_BADGES,
  BOOKLET_QUESTION_BOX_STYLES,
  BOOKLET_UNIT_NUMBER_STYLES,
  BOOKLET_UNIT_TERM_PRESETS,
  createEmptyBlock,
  formatChapterNumberLabel,
} from '../../lib/bookletPresets';
import {
  makeConclusionBlock,
  makeIntroBlock,
  WHOLE_PAGE_TEMPLATES,
  type BookletAnalytics,
  type PageDensityLevel,
} from '../../lib/bookletEngineAlgorithms';
import type {
  BookletBlock,
  BookletBlockType,
  BookletBoxStyleId,
  BookletChapter,
  BookletDesignConfig,
  BookletHeadingStyleId,
  BookletImageTextLayout,
  BookletPageFrameId,
  BookletPageNumberBadgeId,
  BookletQuestionBoxStyleId,
  BookletRecord,
} from '../../types/booklet';

interface LivePageCanvasProps {
  booklet: BookletRecord;
  pages: BookletVirtualPage[];
  analytics: BookletAnalytics;
  isAr: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onOpenDesignTab: () => void;
  onOpenQuestionBank: (chapterId: string, afterBlockId: string | null) => void;
  onOpenDiagramPicker: (chapterId: string, afterBlockId: string | null) => void;
  onOpenAlgorithms: () => void;
  onInsertBlock: (chapterId: string, afterBlockId: string | null, block: BookletBlock) => void;
  onUpdateBlock: (chapterId: string, blockId: string, patch: Partial<BookletBlock>) => void;
  onDeleteBlock: (chapterId: string, blockId: string) => void;
  onDuplicateBlock: (chapterId: string, blockId: string) => void;
  onMoveBlock: (chapterId: string, blockId: string, dir: -1 | 1) => void;
  onMoveBlockToChapter?: (fromChapterId: string, blockId: string, toChapterId: string, beforeBlockId?: string | null) => void;
  onInsertWholePageTemplate: (templateId: string, afterChapterId?: string) => void;
  onAddChapter: () => void;
  onUpdateChapter: (chapterId: string, patch: Partial<BookletChapter>) => void;
  onUpdateConfig?: (patch: Partial<BookletDesignConfig>) => void;
  onUploadImage: (file: File) => Promise<string>;
  selectedBlockId: string;
  onSelectBlockId: (chapterId: string, blockId: string) => void;
  notify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const DENSITY_DOT: Record<PageDensityLevel, string> = {
  empty: 'bg-slate-300',
  light: 'bg-amber-400',
  balanced: 'bg-emerald-500',
  dense: 'bg-orange-500',
  overflow_risk: 'bg-red-500',
};

const QUICK_INSERT_ITEMS: Array<{
  id: string;
  labelAr: string;
  labelEn: string;
  hintAr: string;
  icon: React.ComponentType<{ className?: string }>;
  makeBlock: (lang: 'ar' | 'en') => BookletBlock;
}> = [
  {
    id: 'plain_text',
    labelAr: 'شرح مباشر',
    labelEn: 'Plain Text',
    hintAr: 'كتابة على الصفحة مباشرة بدون مربع',
    icon: FileText,
    makeBlock: (lang) => ({
      ...createEmptyBlock('text', lang),
      frameless: true,
      roleTag: 'explanation',
      title: '',
      bodyHtml:
        lang === 'ar'
          ? '<p>اكتب الشرح هنا مباشرة على الصفحة...</p>'
          : '<p>Write explanation directly on the page...</p>',
    }),
  },
  {
    id: 'boxed_expl',
    labelAr: 'مربع شرح',
    labelEn: 'Framed Box',
    hintAr: 'شرح داخل مربع منسق',
    icon: Square,
    makeBlock: (lang) => ({
      ...createEmptyBlock('definition', lang),
      frameless: false,
      roleTag: 'explanation',
      title: lang === 'ar' ? 'شرح مهم' : 'Key Explanation',
      badgeText: lang === 'ar' ? 'شرح' : 'Explain',
      bodyHtml:
        lang === 'ar'
          ? '<p>اكتب محتوى مربع الشرح هنا...</p>'
          : '<p>Write inside the framed box here...</p>',
    }),
  },
  {
    id: 'heading',
    labelAr: 'عنوان',
    labelEn: 'Heading',
    hintAr: 'عنوان درس أو فقرة',
    icon: Heading,
    makeBlock: (lang) => ({
      ...createEmptyBlock('heading', lang),
      title: lang === 'ar' ? 'عنوان فرعي جديد' : 'New Subheading',
    }),
  },
  {
    id: 'intro',
    labelAr: 'مقدمة',
    labelEn: 'Intro',
    hintAr: 'مقدمة جاهزة للملزمة أو الوحدة',
    icon: BookOpen,
    makeBlock: (lang) => makeIntroBlock(lang, false),
  },
  {
    id: 'conclusion',
    labelAr: 'خاتمة',
    labelEn: 'Conclusion',
    hintAr: 'خاتمة وكلمة ختامية',
    icon: Layers,
    makeBlock: (lang) => makeConclusionBlock(lang, false),
  },
  {
    id: 'mcq_q',
    labelAr: 'سؤال اختر',
    labelEn: 'MCQ',
    hintAr: 'سؤال اختيار من متعدد',
    icon: HelpCircle,
    makeBlock: (lang) => ({
      ...createEmptyBlock('question_item', lang),
      roleTag: 'question',
      title: lang === 'ar' ? 'سؤال اختيار من متعدد' : 'Multiple Choice',
      questionTypeLabel: lang === 'ar' ? 'اختر' : 'MCQ',
      questionMarks: 1,
      bodyHtml: lang === 'ar' ? '<p>اختر الإجابة الصحيحة مما يلي:</p>' : '<p>Choose the correct answer:</p>',
      questionOptions: [
        { id: `o_${Date.now()}_1`, textHtml: lang === 'ar' ? 'الاختيار الأول' : 'Option A', isCorrect: true },
        { id: `o_${Date.now()}_2`, textHtml: lang === 'ar' ? 'الاختيار الثاني' : 'Option B', isCorrect: false },
        { id: `o_${Date.now()}_3`, textHtml: lang === 'ar' ? 'الاختيار الثالث' : 'Option C', isCorrect: false },
        { id: `o_${Date.now()}_4`, textHtml: lang === 'ar' ? 'الاختيار الرابع' : 'Option D', isCorrect: false },
      ],
      solutionHtml: lang === 'ar' ? '<p>أ</p>' : '<p>A</p>',
    }),
  },
  {
    id: 'essay_q',
    labelAr: 'سؤال مقالي',
    labelEn: 'Essay Q',
    hintAr: 'سؤال بأسطر إجابة للطالب',
    icon: Edit3,
    makeBlock: (lang) => ({
      ...createEmptyBlock('question_item', lang),
      roleTag: 'question',
      title: lang === 'ar' ? 'سؤال مقالي' : 'Essay Question',
      questionMarks: 5,
      writingLines: 4,
      bodyHtml: lang === 'ar' ? '<p>اكتب السؤال المقالي هنا...</p>' : '<p>Write essay question here...</p>',
      solutionHtml: lang === 'ar' ? '<p>الإجابة النموذجية...</p>' : '<p>Model answer...</p>',
    }),
  },
  {
    id: 'law_formula',
    labelAr: 'قانون',
    labelEn: 'Formula',
    hintAr: 'معادلة أو قانون رياضي',
    icon: Sigma,
    makeBlock: (lang) => createEmptyBlock('law_formula', lang),
  },
  {
    id: 'tip_note',
    labelAr: 'ملحوظة',
    labelEn: 'Tip',
    hintAr: 'تنبيه أو ملحوظة هامة',
    icon: Info,
    makeBlock: (lang) => createEmptyBlock('tip_note', lang),
  },
  {
    id: 'table',
    labelAr: 'جدول',
    labelEn: 'Table',
    hintAr: 'جدول مقارنة منظم',
    icon: Table2,
    makeBlock: (lang) => createEmptyBlock('comparison_table', lang),
  },
  {
    id: 'image',
    labelAr: 'صورة',
    labelEn: 'Image',
    hintAr: 'إدراج صورة أو شكل توضيحي',
    icon: ImageIcon,
    makeBlock: (lang) => createEmptyBlock('image_figure', lang),
  },
];

type SubjectAuthorProfile = 'all' | 'language' | 'stem' | 'humanities';

function detectSubjectProfile(cat?: string): SubjectAuthorProfile {
  if (!cat) return 'all';
  if (['math', 'physics', 'chemistry', 'biology', 'computer', 'technical', 'medical', 'commerce'].includes(cat)) {
    return 'stem';
  }
  if (['arabic', 'english', 'languages'].includes(cat)) {
    return 'language';
  }
  if (['humanities', 'islamic', 'arts_culture', 'law_philosophy'].includes(cat)) {
    return 'humanities';
  }
  return 'all';
}

const PROFILE_EXTRA_ITEMS: Record<
  Exclude<SubjectAuthorProfile, 'all'>,
  Array<{
    id: string;
    labelAr: string;
    labelEn: string;
    makeBlock: (lang: 'ar' | 'en') => BookletBlock;
  }>
> = {
  language: [
    { id: 'vocab', labelAr: 'جدول مفردات', labelEn: 'Vocabulary', makeBlock: (l) => createEmptyBlock('vocabulary_table', l) },
    { id: 'grammar', labelAr: 'قاعدة نحوية', labelEn: 'Grammar Rule', makeBlock: (l) => createEmptyBlock('grammar_rule', l) },
    { id: 'poetry', labelAr: 'أبيات / نص أدبي', labelEn: 'Poetry / Verse', makeBlock: (l) => createEmptyBlock('poetry_verses', l) },
    { id: 'dialogue', labelAr: 'حوار ومحادثة', labelEn: 'Dialogue', makeBlock: (l) => createEmptyBlock('dialogue_bubbles', l) },
    { id: 'quote_l', labelAr: 'اقتباس / شاهد', labelEn: 'Quote', makeBlock: (l) => createEmptyBlock('quote_verse', l) },
  ],
  stem: [
    { id: 'worked_ex', labelAr: 'مثال محلول', labelEn: 'Worked Ex.', makeBlock: (l) => createEmptyBlock('worked_example', l) },
    { id: 'math_steps', labelAr: 'خطوات الحل', labelEn: 'Step-by-Step', makeBlock: (l) => createEmptyBlock('math_steps', l) },
    { id: 'formula_sheet', labelAr: 'ورقة قوانين', labelEn: 'Formula Sheet', makeBlock: (l) => createEmptyBlock('formula_sheet', l) },
    { id: 'labeled_diag', labelAr: 'مخطط ببيانات', labelEn: 'Labeled Fig.', makeBlock: (l) => createEmptyBlock('labeled_diagram', l) },
  ],
  humanities: [
    { id: 'timeline', labelAr: 'خط زمني', labelEn: 'Timeline', makeBlock: (l) => createEmptyBlock('timeline_flow', l) },
    { id: 'quote_h', labelAr: 'نص / مقولة', labelEn: 'Source Quote', makeBlock: (l) => createEmptyBlock('quote_verse', l) },
    { id: 'summary_h', labelAr: 'ملخص فصل', labelEn: 'Summary', makeBlock: (l) => createEmptyBlock('summary', l) },
    { id: 'mind_steps', labelAr: 'خريطة أفكار', labelEn: 'Mind Steps', makeBlock: (l) => createEmptyBlock('mind_steps', l) },
  ],
};

export function LivePageCanvas({
  booklet,
  pages,
  analytics,
  isAr,
  canUndo,
  canRedo,
  undoCount,
  onUndo,
  onRedo,
  onOpenDesignTab,
  onOpenQuestionBank,
  onOpenDiagramPicker,
  onOpenAlgorithms,
  onInsertBlock,
  onUpdateBlock,
  onDeleteBlock,
  onDuplicateBlock,
  onMoveBlock,
  onMoveBlockToChapter,
  onInsertWholePageTemplate,
  onAddChapter,
  onUpdateChapter,
  onUpdateConfig,
  onUploadImage,
  selectedBlockId,
  onSelectBlockId,
  notify,
}: LivePageCanvasProps) {
  const dir = isAr ? 'rtl' : 'ltr';
  const docDir: 'rtl' | 'ltr' = booklet.config.contentDir || (booklet.language === 'ar' ? 'rtl' : 'ltr');
  const activeUnitTerm =
    booklet.config.unitTermLabel !== undefined
      ? booklet.config.unitTermLabel.trim()
      : docDir === 'ltr'
      ? 'Unit'
      : 'الفصل';
  const readSavedPageIdx = (bookletId: string): number | null => {
    try {
      const raw = window.localStorage.getItem(`es_booklet_page_idx_v1:${bookletId}`);
      if (raw === null) return null;
      const n = Number(raw);
      return Number.isInteger(n) && n >= 0 ? n : null;
    } catch {
      return null;
    }
  };
  const [pageIdx, setPageIdx] = useState<number>(() => {
    const saved = readSavedPageIdx(booklet.id);
    if (saved !== null) return Math.min(saved, Math.max(0, pages.length - 1));
    const firstContent = pages.findIndex((p) => p.kind === 'content');
    return firstContent >= 0 ? firstContent : 0;
  });
  const [styleBarOpen, setStyleBarOpen] = useState<boolean>(false);
  const [insertRibbonOpen, setInsertRibbonOpen] = useState<boolean>(false);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [showInlineMeta, setShowInlineMeta] = useState<boolean>(false);
  const [headerEditOpen, setHeaderEditOpen] = useState<boolean>(false);
  const [langBarOpen, setLangBarOpen] = useState<boolean>(false);
  const [styleGalleryTab, setStyleGalleryTab] = useState<'boxes' | 'questions' | 'frames' | 'headings' | 'badges'>('boxes');
  const [clipboardBlock, setClipboardBlock] = useState<{
    block: BookletBlock;
    mode: 'copy' | 'cut';
    sourceChapterId: string;
  } | null>(null);
  const [draggingBlock, setDraggingBlock] = useState<{ chapterId: string; blockId: string } | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string>('');
  const [moveMenuOpenId, setMoveMenuOpenId] = useState<string>('');
  const [authorProfile, setAuthorProfile] = useState<SubjectAuthorProfile>(() =>
    detectSubjectProfile(booklet.category)
  );
  const lastBookletIdRef = useRef<string>(booklet.id);
  const [spreadMode, setSpreadMode] = useState(false);
  const [zoom, setZoom] = useState<number>(() =>
    booklet.config.format === 'slides_16_9' ? 0.76 : booklet.config.format === 'a5_pocket' ? 1.05 : 0.96
  );
  const [editingBlockId, setEditingBlockId] = useState<string>('');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [showAllTypesMenu, setShowAllTypesMenu] = useState(false);
  const [showPageTemplateMenu, setShowPageTemplateMenu] = useState(false);
  const [insertPopoverSlot, setInsertPopoverSlot] = useState<string | null>(null);
  const [pageInputVal, setPageInputVal] = useState<string>('');
  const [allTypesGroup, setAllTypesGroup] = useState<'content' | 'study' | 'practice' | 'media'>('content');
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [bulkPasteFrameless, setBulkPasteFrameless] = useState(true);
  const [showZoomMenu, setShowZoomMenu] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageUploadRef = useRef<HTMLInputElement>(null);

  // Smooth Ctrl+Wheel zooming inside the live booklet stage (35% .. 250%)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => Math.max(0.35, Math.min(2.5, Number((z + delta).toFixed(2)))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const parseBulkTextToBlocks = (raw: string): BookletBlock[] => {
    const normalized = raw.replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];
    const chunks = normalized
      .split(/\n{2,}/)
      .map((c) => c.trim())
      .filter(Boolean);
    const results: BookletBlock[] = [];
    for (const chunk of chunks) {
      const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
      const first = lines[0] || '';
      const isHeading =
        lines.length === 1 &&
        (/^(#{1,3}\s+|الوحدة|الفصل|الدرس|Unit\s+\d+|Chapter\s+\d+|Lesson\s+\d+)/i.test(first) ||
          (first.length <= 58 && first.endsWith(':')));
      const isQuestion = /^(س\s*\d+|سؤال|Q\s*\d+|\d+[\)\.\-]\s+)/i.test(first);
      if (isHeading) {
        const blk = createEmptyBlock('heading', isAr ? 'ar' : 'en');
        blk.title = first.replace(/^#{1,3}\s+/, '').replace(/:$/, '').trim();
        blk.bodyHtml = '';
        results.push(blk);
      } else if (isQuestion) {
        const blk = createEmptyBlock('question_item', isAr ? 'ar' : 'en');
        blk.title = isAr ? 'سؤال' : 'Question';
        blk.bodyHtml = lines.map((l) => `<p>${l.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('');
        results.push(blk);
      } else {
        const hasBullets = lines.every((l) => /^([-•*]\s+)/.test(l));
        const blk = createEmptyBlock('text', isAr ? 'ar' : 'en');
        blk.frameless = bulkPasteFrameless;
        blk.hideDefaultBadge = true;
        blk.title = '';
        blk.bodyHtml = hasBullets
          ? `<ul>${lines.map((l) => `<li>${l.replace(/^[-•*]\s+/, '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</li>`).join('')}</ul>`
          : lines.map((l) => `<p>${l.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('');
        results.push(blk);
      }
    }
    return results;
  };

  const handleApplyBulkPaste = () => {
    const targetChId =
      selectedRef?.chapter.id ||
      (activePage?.kind === 'content' ? activePage.chapter?.id : undefined) ||
      booklet.chapters[0]?.id;
    if (!targetChId) return;
    const parsed = parseBulkTextToBlocks(bulkPasteText);
    if (parsed.length === 0) {
      notify(isAr ? 'اكتب أو الصق نصاً أولاً ليتم تحويله.' : 'Paste some text first.', 'info');
      return;
    }
    let afterId: string | null = selectedRef?.block.id || null;
    for (const blk of parsed) {
      onInsertBlock(targetChId, afterId, blk);
      afterId = blk.id;
    }
    setBulkPasteText('');
    setBulkPasteOpen(false);
    notify(
      isAr
        ? `تم إدراج ${parsed.length} عنصر من النص بنجاح في الصفحة!`
        : `Inserted ${parsed.length} blocks onto page!`,
      'success'
    );
  };

  // Restore saved page index when switching booklets
  useEffect(() => {
    if (lastBookletIdRef.current === booklet.id) return;
    lastBookletIdRef.current = booklet.id;
    setAuthorProfile(detectSubjectProfile(booklet.category));
    const saved = readSavedPageIdx(booklet.id);
    if (saved !== null) {
      setPageIdx(Math.min(saved, Math.max(0, pages.length - 1)));
    } else {
      const firstContent = pages.findIndex((p) => p.kind === 'content');
      setPageIdx(firstContent >= 0 ? firstContent : 0);
    }
  }, [booklet.id, pages]);

  // Clamp page index whenever page count shrinks
  useEffect(() => {
    if (pageIdx >= pages.length) setPageIdx(Math.max(0, pages.length - 1));
  }, [pages.length, pageIdx]);

  // Persist current page index so F5 keeps user on the exact same page
  useEffect(() => {
    try {
      window.localStorage.setItem(`es_booklet_page_idx_v1:${booklet.id}`, String(pageIdx));
    } catch {
      // ignore storage quota errors
    }
  }, [booklet.id, pageIdx]);

  // Keep page counter input synced
  useEffect(() => {
    setPageInputVal(String(pageIdx + 1));
  }, [pageIdx]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Escape to exit inline editing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === 'Escape') {
        setEditingBlockId('');
        setInsertPopoverSlot(null);
        setShowAllTypesMenu(false);
        setShowPageTemplateMenu(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !isTextField) {
        e.preventDefault();
        if (canUndo) onUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isTextField) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z' && !isTextField)
      ) {
        e.preventDefault();
        if (canRedo) onRedo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canUndo, canRedo, onUndo, onRedo]);

  // Global Ctrl+V screenshot/image paste directly onto current booklet page (when not inside a text input!)
  useEffect(() => {
    const onPasteGlobal = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isTextField) return;
      const chId = pages[pageIdx]?.chapter?.id || booklet.chapters[0]?.id;
      if (!chId) return;
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find((it) => it.kind === 'file' && it.type.startsWith('image/'));
      if (imgItem) {
        const file = imgItem.getAsFile();
        if (!file) return;
        e.preventDefault();
        try {
          const url = await onUploadImage(file);
          const curPg = pages[pageIdx];
          const afterId =
            curPg?.kind === 'content' && curPg.blocks.length > 0
              ? curPg.blocks[curPg.blocks.length - 1].id
              : null;
          const imgBlk: BookletBlock = {
            ...createEmptyBlock('image_figure', booklet.language),
            title: '',
            hideDefaultBadge: true,
            imageUrl: url,
            imageScalePct: 75,
            imageCaption: '',
            bodyHtml: '',
          };
          onInsertBlock(chId, afterId, imgBlk);
          onSelectBlockId(chId, imgBlk.id);
          notify(isAr ? 'تم لصق الصورة مباشرة في الصفحة' : 'Image pasted onto page', 'success');
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Image paste failed', 'error');
        }
        return;
      }
      if (clipboardBlock) {
        e.preventDefault();
        const cloned: BookletBlock = {
          ...JSON.parse(JSON.stringify(clipboardBlock.block)),
          id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        };
        const curPg = pages[pageIdx];
        const afterId =
          curPg?.kind === 'content' && curPg.blocks.length > 0
            ? curPg.blocks[curPg.blocks.length - 1].id
            : null;
        onInsertBlock(chId, afterId, cloned);
        onSelectBlockId(chId, cloned.id);
        if (clipboardBlock.mode === 'cut') {
          onDeleteBlock(clipboardBlock.sourceChapterId, clipboardBlock.block.id);
          setClipboardBlock(null);
        }
        notify(isAr ? 'تم لصق العنصر في الصفحة' : 'Block pasted', 'success');
      }
    };
    window.addEventListener('paste', onPasteGlobal);
    return () => window.removeEventListener('paste', onPasteGlobal);
  }, [pages, pageIdx, booklet.chapters, booklet.language, clipboardBlock, onUploadImage, onInsertBlock, onSelectBlockId, onDeleteBlock, isAr, notify]);

  const activePage = pages[pageIdx] || pages[0];
  const partnerPage =
    spreadMode && pageIdx + 1 < pages.length ? pages[pageIdx + 1] : undefined;

  const targetChapterId =
    activePage?.chapter?.id || booklet.chapters[0]?.id || '';

  // Find selected block across all chapters
  const selectedRef = useMemo(() => {
    for (const ch of booklet.chapters) {
      const idx = ch.blocks.findIndex((b) => b.id === selectedBlockId);
      if (idx >= 0) return { chapter: ch, block: ch.blocks[idx], idx };
    }
    return null;
  }, [booklet.chapters, selectedBlockId]);

  const jumpToPage = (nextIdx: number) => {
    const safe = Math.max(0, Math.min(pages.length - 1, nextIdx));
    setPageIdx(safe);
    setInsertPopoverSlot(null);
    stageRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFitWidth = () => {
    const w = stageRef.current?.clientWidth || 900;
    const pagePx = booklet.config.format === 'slides_16_9' ? 1120 : booklet.config.format === 'a5_pocket' ? 560 : 794;
    const needed = spreadMode ? pagePx * 2 + 28 : pagePx + 48;
    setZoom(Math.max(0.38, Math.min(1.15, Number(((w - 24) / needed).toFixed(2)))));
  };

  const handleQuickInsert = (
    item: (typeof QUICK_INSERT_ITEMS)[number],
    chapterIdOverride?: string,
    afterBlockId?: string | null
  ) => {
    let chId = chapterIdOverride || targetChapterId;
    if (!chId) {
      onAddChapter();
      return;
    }
    // If user is currently viewing cover/TOC/back_cover, insert into first/last content chapter and jump there!
    if (!chapterIdOverride && activePage?.kind !== 'content') {
      const targetIdx =
        item.id === 'conclusion'
          ? pages.map((p) => p.kind).lastIndexOf('content')
          : pages.findIndex((p) => p.kind === 'content');
      if (item.id === 'conclusion' && booklet.chapters.length > 0) {
        chId = booklet.chapters[booklet.chapters.length - 1].id;
      } else if (booklet.chapters.length > 0) {
        chId = booklet.chapters[0].id;
      }
      if (targetIdx >= 0) setPageIdx(targetIdx);
    }
    const blk = item.makeBlock(booklet.language);
    const effectiveAfter =
      afterBlockId !== undefined
        ? afterBlockId
        : activePage?.kind === 'content' && activePage.blocks.length > 0
        ? activePage.blocks[activePage.blocks.length - 1].id
        : null;
    onInsertBlock(chId, effectiveAfter, blk);
    onSelectBlockId(chId, blk.id);
    setEditingBlockId(blk.id);
    setInspectorOpen(true);
    setInsertPopoverSlot(null);
  };

  const handleInsertBlockType = (type: BookletBlockType) => {
    const chId = targetChapterId || booklet.chapters[0]?.id;
    if (!chId) return;
    const blk = createEmptyBlock(type, booklet.language);
    const afterId =
      activePage?.kind === 'content' && activePage.blocks.length > 0
        ? activePage.blocks[activePage.blocks.length - 1].id
        : null;
    onInsertBlock(chId, afterId, blk);
    onSelectBlockId(chId, blk.id);
    setEditingBlockId(blk.id);
    setInspectorOpen(true);
    setShowAllTypesMenu(false);
    if (activePage?.kind !== 'content') {
      const firstC = pages.findIndex((p) => p.kind === 'content');
      if (firstC >= 0) setPageIdx(firstC);
    }
  };

  const handleCopyBlock = (chId: string, blk: BookletBlock, mode: 'copy' | 'cut') => {
    setClipboardBlock({
      block: JSON.parse(JSON.stringify(blk)),
      mode,
      sourceChapterId: chId,
    });
    notify(
      mode === 'cut'
        ? isAr
          ? 'تم قص العنصر — اضغط «لصق هنا» أو Ctrl+V في أي صفحة أو وحدة أخرى'
          : 'Cut! Click Paste or press Ctrl+V on any page'
        : isAr
        ? 'تم نسخ العنصر — اضغط «لصق هنا» أو Ctrl+V في أي مكان'
        : 'Copied! Click Paste or press Ctrl+V anywhere',
      'info'
    );
  };

  const handlePasteClipboard = (targetChId: string, afterBlockId: string | null) => {
    if (!clipboardBlock) return;
    const cloned: BookletBlock = {
      ...JSON.parse(JSON.stringify(clipboardBlock.block)),
      id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    onInsertBlock(targetChId, afterBlockId, cloned);
    onSelectBlockId(targetChId, cloned.id);
    if (clipboardBlock.mode === 'cut') {
      onDeleteBlock(clipboardBlock.sourceChapterId, clipboardBlock.block.id);
      setClipboardBlock(null);
    }
    notify(isAr ? 'تم لصق العنصر بنجاح' : 'Block pasted', 'success');
  };

  const handleDropImageFile = async (chId: string, file: File) => {
    try {
      const url = await onUploadImage(file);
      const afterId =
        activePage?.kind === 'content' && activePage.blocks.length > 0
          ? activePage.blocks[activePage.blocks.length - 1].id
          : null;
      const imgBlk: BookletBlock = {
        ...createEmptyBlock('image_figure', booklet.language),
        title: '',
        hideDefaultBadge: true,
        imageUrl: url,
        imageScalePct: 75,
        imageCaption: '',
        bodyHtml: '',
      };
      onInsertBlock(chId, afterId, imgBlk);
      onSelectBlockId(chId, imgBlk.id);
      notify(isAr ? 'تم إدراج الصورة داخل الصفحة' : 'Image inserted', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed', 'error');
    }
  };

  const buildInteractiveProps = (): BookletPageInteractiveProps => ({
    selectedBlockId,
    editingBlockId,
    draggingBlockId: draggingBlock?.blockId,
    dragOverBlockId,
    onDragStartBlock: (chId, blkId) => setDraggingBlock({ chapterId: chId, blockId: blkId }),
    onDragOverBlock: (_chId, blkId) => setDragOverBlockId(blkId),
    onDragEndBlock: () => {
      setDraggingBlock(null);
      setDragOverBlockId('');
    },
    onDropOnBlock: (targetChId, targetBlkId) => {
      if (!draggingBlock) return;
      if (draggingBlock.blockId === targetBlkId && draggingBlock.chapterId === targetChId) {
        setDraggingBlock(null);
        setDragOverBlockId('');
        return;
      }
      if (onMoveBlockToChapter) {
        onMoveBlockToChapter(draggingBlock.chapterId, draggingBlock.blockId, targetChId, targetBlkId);
        notify(isAr ? 'تم نقل العنصر إلى الموضع الجديد' : 'Moved block', 'success');
      } else if (draggingBlock.chapterId === targetChId) {
        const ch = booklet.chapters.find((c) => c.id === targetChId);
        if (ch) {
          const fromIdx = ch.blocks.findIndex((b) => b.id === draggingBlock.blockId);
          const toIdx = ch.blocks.findIndex((b) => b.id === targetBlkId);
          if (fromIdx >= 0 && toIdx >= 0) {
            onMoveBlock(targetChId, draggingBlock.blockId, toIdx > fromIdx ? 1 : -1);
          }
        }
      }
      setDraggingBlock(null);
      setDragOverBlockId('');
    },
    onDropImageFile: handleDropImageFile,
    onSelectBlock: (chId, blkId) => {
      onSelectBlockId(chId, blkId);
      setInsertPopoverSlot(null);
      setMoveMenuOpenId('');
    },
    onStartEditBlock: (chId, blkId) => {
      onSelectBlockId(chId, blkId);
      setEditingBlockId(blkId);
    },
    renderBlockToolbar: (blk, chId, idx, total) => {
      const effectiveBlkDir: 'rtl' | 'ltr' =
        blk.dir && blk.dir !== 'auto'
          ? blk.dir
          : activePage?.chapter?.dir || docDir;
      return (
        <div
          dir={dir}
          className="relative flex flex-wrap items-center gap-0.5 px-1.5 py-1 rounded-xl bg-slate-900 text-white shadow-xl border border-slate-700 text-[11px] whitespace-nowrap"
        >
          <span
            className="p-1 text-slate-400 cursor-grab active:cursor-grabbing"
            title={isAr ? 'اسحب العنصر لتغيير مكانه في الصفحة' : 'Drag to reorder'}
          >
            <GripVertical className="w-3.5 h-3.5" />
          </span>
          <button
            type="button"
            onClick={() => setEditingBlockId(blk.id)}
            className="px-2 py-0.5 rounded-lg bg-blue-600 hover:bg-blue-500 font-bold inline-flex items-center gap-1"
            title={isAr ? 'اكتب مباشرة داخل الصفحة' : 'Edit inline'}
          >
            <Edit3 className="w-3 h-3" />
            <span>{isAr ? 'تحرير' : 'Edit'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateBlock(chId, blk.id, {
                dir: effectiveBlkDir === 'rtl' ? 'ltr' : 'rtl',
              })
            }
            className="px-1.5 py-0.5 rounded-lg bg-slate-700 hover:bg-sky-600 font-bold inline-flex items-center gap-0.5"
            title={isAr ? 'تبديل اتجاه هذا العنصر (RTL ↔ LTR)' : 'Flip block direction'}
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span>{effectiveBlkDir.toUpperCase()}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateBlock(chId, blk.id, { frameless: !blk.frameless })
            }
            className={`px-2 py-0.5 rounded-lg font-bold inline-flex items-center gap-1 ${
              blk.frameless ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-700 hover:bg-slate-600'
            }`}
            title={
              blk.frameless
                ? isAr
                  ? 'تحويل إلى مربع منسّق'
                  : 'Wrap inside box'
                : isAr
                ? 'كتابة مباشرة على الصفحة بدون مربع'
                : 'Make plain on page'
            }
          >
            <Square className="w-3 h-3" />
            <span>{blk.frameless ? (isAr ? 'داخل مربع' : 'Box') : isAr ? 'بدون مربع' : 'Plain'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopyBlock(chId, blk, 'copy')}
            className="p-1 rounded-lg hover:bg-slate-700"
            title={isAr ? 'نسخ العنصر للصقه في أي مكان' : 'Copy block'}
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => handleCopyBlock(chId, blk, 'cut')}
            className="p-1 rounded-lg hover:bg-amber-600"
            title={isAr ? 'قص العنصر لنقله لمكان آخر' : 'Cut block'}
          >
            <Scissors className="w-3 h-3" />
          </button>
          {onMoveBlockToChapter && booklet.chapters.length > 1 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoveMenuOpenId((prev) => (prev === blk.id ? '' : blk.id))}
                className="p-1 rounded-lg hover:bg-indigo-600"
                title={isAr ? 'نقل إلى وحدة/درس آخر' : 'Move to another chapter'}
              >
                <FolderInput className="w-3 h-3" />
              </button>
              {moveMenuOpenId === blk.id && (
                <div className="absolute top-7 end-0 z-50 min-w-[180px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 text-slate-800 dark:text-slate-100">
                  <div className="px-2 py-1 text-[10px] font-extrabold text-slate-500">
                    {isAr ? 'نقل إلى:' : 'Move to:'}
                  </div>
                  {booklet.chapters.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      disabled={c.id === chId}
                      onClick={() => {
                        onMoveBlockToChapter(chId, blk.id, c.id, null);
                        setMoveMenuOpenId('');
                        notify(isAr ? `تم نقل العنصر إلى ${c.numberLabel || c.title}` : `Moved to ${c.title}`, 'success');
                      }}
                      className="w-full text-start px-2 py-1.5 rounded-lg text-[11px] font-bold hover:bg-blue-50 dark:hover:bg-slate-800 disabled:opacity-40 truncate"
                    >
                      {c.numberLabel ? `${c.numberLabel}: ` : ''}{c.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => onMoveBlock(chId, blk.id, -1)}
            className="p-1 rounded-lg hover:bg-slate-700 disabled:opacity-35"
            title={isAr ? 'تحريك لأعلى' : 'Move up'}
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={idx >= total - 1}
            onClick={() => onMoveBlock(chId, blk.id, 1)}
            className="p-1 rounded-lg hover:bg-slate-700 disabled:opacity-35"
            title={isAr ? 'تحريك لأسفل' : 'Move down'}
          >
            <ArrowDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            className="p-1 rounded-lg hover:bg-slate-700"
            title={isAr ? 'خصائص ومقاس العنصر' : 'Properties'}
          >
            <SlidersHorizontal className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              onDeleteBlock(chId, blk.id);
              if (editingBlockId === blk.id) setEditingBlockId('');
            }}
            className="p-1 rounded-lg hover:bg-red-600 text-red-300 hover:text-white"
            title={isAr ? 'حذف' : 'Delete'}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      );
    },
    onEditChapterHeader: () => {
      setHeaderEditOpen(true);
    },
    renderPageFooterAction: (chId) => (
      <div
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="mt-4 pt-3 border-t border-dashed border-slate-300/80 flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-85 hover:opacity-100 transition-opacity"
      >
        <button
          type="button"
          onClick={() => {
            const targetId = chId || booklet.chapters[0]?.id;
            if (!targetId) {
              onAddChapter();
              return;
            }
            const blk: BookletBlock = {
              ...createEmptyBlock('text', booklet.language),
              frameless: true,
              hideDefaultBadge: true,
              roleTag: 'explanation',
              title: '',
              badgeText: '',
              bodyHtml: '',
            };
            const afterId =
              activePage?.kind === 'content' && activePage.blocks.length > 0
                ? activePage.blocks[activePage.blocks.length - 1].id
                : null;
            onInsertBlock(targetId, afterId, blk);
            onSelectBlockId(targetId, blk.id);
            setEditingBlockId(blk.id);
            setShowInlineMeta(false);
          }}
          className="flex-1 min-w-[200px] text-start px-3 py-2 rounded-lg text-slate-500 hover:text-[#0A2558] hover:bg-blue-50/70 transition-colors cursor-text font-medium"
        >
          {isAr
            ? 'اضغط هنا للكتابة الحرة مباشرة على الصفحة بالكيبورد...'
            : 'Click here to type freely directly on the page...'}
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              const targetId = chId || booklet.chapters[0]?.id;
              if (!targetId) {
                onAddChapter();
                return;
              }
              const blk: BookletBlock = {
                ...createEmptyBlock('definition', booklet.language),
                frameless: false,
                hideDefaultBadge: true,
                roleTag: 'explanation',
                title: '',
                badgeText: '',
                bodyHtml: '',
              };
              const afterId =
                activePage?.kind === 'content' && activePage.blocks.length > 0
                  ? activePage.blocks[activePage.blocks.length - 1].id
                  : null;
              onInsertBlock(targetId, afterId, blk);
              onSelectBlockId(targetId, blk.id);
              setEditingBlockId(blk.id);
              setShowInlineMeta(false);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/80 text-[#0B4CE6] hover:bg-blue-100 font-bold"
          >
            {isAr ? '+ مربع بدون عنوان' : '+ Clean Box'}
          </button>
          <button
            type="button"
            onClick={() => {
              const targetId = chId || booklet.chapters[0]?.id;
              if (!targetId) {
                onAddChapter();
                return;
              }
              const blk: BookletBlock = {
                ...createEmptyBlock('question_item', booklet.language),
                roleTag: 'question',
                title: '',
                badgeText: '',
                hideDefaultBadge: true,
                questionMarks: 2,
                writingLines: 3,
                bodyHtml: '',
                solutionHtml: '',
              };
              const afterId =
                activePage?.kind === 'content' && activePage.blocks.length > 0
                  ? activePage.blocks[activePage.blocks.length - 1].id
                  : null;
              onInsertBlock(targetId, afterId, blk);
              onSelectBlockId(targetId, blk.id);
              setEditingBlockId(blk.id);
              setShowInlineMeta(false);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100 font-bold"
          >
            {isAr ? '+ سؤال' : '+ Question'}
          </button>
          {clipboardBlock && (
            <button
              type="button"
              onClick={() => {
                const afterId =
                  activePage?.kind === 'content' && activePage.blocks.length > 0
                    ? activePage.blocks[activePage.blocks.length - 1].id
                    : null;
                handlePasteClipboard(chId || booklet.chapters[0]?.id, afterId);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold inline-flex items-center gap-1"
            >
              <ClipboardPaste className="w-3 h-3" />
              <span>{isAr ? (clipboardBlock.mode === 'cut' ? 'نقل/لصق هنا' : 'لصق هنا') : 'Paste Here'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddChapter()}
            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 font-bold"
            title={isAr ? 'إنشاء قسم جديد برأس صفحة مستقل عن الدروس السابقة' : 'Create a new unit/lesson with its own independent header'}
          >
            {isAr ? `+ ${activeUnitTerm || 'درس'} جديد` : `+ New ${activeUnitTerm || 'Unit'}`}
          </button>
        </div>
      </div>
    ),
    renderInlineEditor: (blk, chId) => (
      <div
        dir={dir}
        className={`rounded-xl transition-all space-y-2 text-slate-900 ${
          blk.frameless
            ? 'p-2 bg-white/95 ring-2 ring-[#0B4CE6]/45'
            : 'p-3 bg-white border-2 border-[#0B4CE6] shadow-lg'
        }`}
      >
        {/* Slim 1-Line Distraction-Free Controls (NO forced Title/Badge clutter!) */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-blue-100 text-[11px]">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdateBlock(chId, blk.id, { frameless: !blk.frameless })}
              className={`px-2 py-1 rounded-lg border font-bold transition-colors ${
                blk.frameless
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-blue-200 bg-blue-50 text-[#0B4CE6]'
              }`}
            >
              {blk.frameless
                ? isAr
                  ? 'حر على الصفحة'
                  : 'Direct on Page'
                : isAr
                ? 'داخل مربع'
                : 'Boxed'}
            </button>
            {!blk.frameless && blk.type !== 'heading' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateBlock(chId, blk.id, {
                    hideDefaultBadge: !blk.hideDefaultBadge,
                    badgeText: !blk.hideDefaultBadge ? '' : blk.badgeText,
                  })
                }
                className={`px-2 py-1 rounded-lg border font-bold ${
                  blk.hideDefaultBadge
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
                title={isAr ? 'إزالة الوسم التلقائي (تعريف/شرح) والكتابة بحرية' : 'Toggle automatic label'}
              >
                {blk.hideDefaultBadge
                  ? isAr
                    ? 'بدون وسم تلقائي'
                    : 'No Auto Label'
                  : isAr
                  ? 'إخفاء «تعريف/شرح»'
                  : 'Hide Label'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowInlineMeta((v) => !v)}
              className={`px-2 py-1 rounded-lg border font-bold ${
                showInlineMeta
                  ? 'border-[#0B4CE6] bg-blue-50 text-[#0B4CE6]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'
              }`}
            >
              {showInlineMeta
                ? isAr
                  ? 'إخفاء العنوان الاختياري'
                  : 'Hide Title'
                : isAr
                ? '+ عنوان / وسم (اختياري)'
                : '+ Optional Title'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStyleBarOpen(true);
                setStyleGalleryTab(blk.type === 'question_item' ? 'questions' : 'boxes');
              }}
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[#0A2558] hover:border-[#0B4CE6] font-bold inline-flex items-center gap-1"
            >
              <Palette className="w-3 h-3 text-[#0B4CE6]" />
              <span>{isAr ? 'شكل المربع' : 'Box Style'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingBlockId('');
              setShowInlineMeta(false);
            }}
            className="px-3 py-1 rounded-lg bg-[#0B4CE6] hover:bg-[#083AB3] text-white font-bold inline-flex items-center gap-1 shadow-xs"
          >
            <Check className="w-3 h-3" />
            <span>{isAr ? 'تم' : 'Done'}</span>
          </button>
        </div>

        {/* Optional Title & Badge — ONLY displayed when teacher asks for them */}
        {(showInlineMeta || blk.type === 'heading') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
            <input
              type="text"
              value={blk.title || ''}
              onChange={(e) => onUpdateBlock(chId, blk.id, { title: e.target.value })}
              placeholder={isAr ? 'عنوان اختياري (اتركه فارغاً لو مش محتاجه)...' : 'Optional title...'}
              className="px-2.5 py-1.5 rounded-lg border border-blue-200 text-xs font-bold bg-[#F8FBFF] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B4CE6]/30"
            />
            {!blk.frameless && blk.type !== 'heading' && (
              <input
                type="text"
                value={blk.badgeText || ''}
                onChange={(e) =>
                  onUpdateBlock(chId, blk.id, {
                    badgeText: e.target.value,
                    hideDefaultBadge: e.target.value.trim() === '',
                  })
                }
                placeholder={isAr ? 'وسم اختياري (مثال: ملاحظة / فكرة)...' : 'Optional badge...'}
                className="px-2.5 py-1.5 rounded-lg border border-blue-200 text-xs bg-[#F8FBFF] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B4CE6]/30"
              />
            )}
          </div>
        )}

        {blk.type !== 'heading' && blk.type !== 'blank_page' && (
          <RichTextEditor
            value={blk.qaQuestionHtml || blk.bodyHtml}
            onChange={(html) =>
              onUpdateBlock(
                chId,
                blk.id,
                blk.type === 'solved_qa_pair' ? { qaQuestionHtml: html, bodyHtml: html } : { bodyHtml: html }
              )
            }
            dir={
              blk.dir && blk.dir !== 'auto'
                ? blk.dir
                : activePage?.chapter?.dir || docDir
            }
            compact
            minHeightClass="min-h-[155px]"
            placeholder={
              (blk.dir && blk.dir !== 'auto' ? blk.dir : activePage?.chapter?.dir || docDir) === 'ltr'
                ? 'Type comfortably here... Press Enter for a new paragraph or paste an image.'
                : 'اكتب هنا بكل سهولة... اضغط Enter لفقرة جديدة أو الصق صورة مباشرة بـ Ctrl+V.'
            }
          />
        )}

        {blk.type === 'question_item' && blk.questionOptions && blk.questionOptions.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-slate-200">
            <div className="text-[11px] font-bold text-slate-600">
              {isAr ? 'الاختيارات:' : 'Choices:'}
            </div>
            {blk.questionOptions.map((opt, oIdx) => (
              <div key={opt.id || oIdx} className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name={`inline_correct_${blk.id}`}
                  checked={Boolean(opt.isCorrect)}
                  onChange={() =>
                    onUpdateBlock(chId, blk.id, {
                      questionOptions: blk.questionOptions!.map((x, j) => ({
                        ...x,
                        isCorrect: j === oIdx,
                      })),
                    })
                  }
                  className="accent-emerald-600"
                  title={isAr ? 'إجابة صحيحة' : 'Correct'}
                />
                <input
                  type="text"
                  value={(opt.textHtml || '').replace(/<[^>]+>/g, '')}
                  onChange={(e) =>
                    onUpdateBlock(chId, blk.id, {
                      questionOptions: blk.questionOptions!.map((x, j) =>
                        j === oIdx ? { ...x, textHtml: e.target.value } : x
                      ),
                    })
                  }
                  className="flex-1 px-2 py-1 rounded border border-slate-300 text-xs bg-white text-slate-900"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    renderInsertSlot: (chId, afterBlockId) => {
      const slotKey = `${chId}::${afterBlockId ?? 'START'}`;
      const isOpen = insertPopoverSlot === slotKey;
      return (
        <div
          dir={dir}
          className="relative group/slot h-3 my-0.5 flex items-center justify-center z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`absolute inset-x-0 h-[1.5px] transition-opacity ${
              isOpen ? 'bg-blue-600 opacity-100' : 'bg-blue-400 opacity-0 group-hover/slot:opacity-70'
            }`}
          />
          <button
            type="button"
            onClick={() => setInsertPopoverSlot(isOpen ? null : slotKey)}
            className={`relative px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 transition-all shadow-sm ${
              isOpen
                ? 'bg-blue-700 text-white opacity-100'
                : 'bg-blue-600 text-white opacity-0 group-hover/slot:opacity-100 hover:bg-blue-700'
            }`}
          >
            <Plus className="w-3 h-3" />
            <span>{isAr ? 'إضافة هنا' : 'Insert here'}</span>
          </button>
          {isOpen && (
            <div className="absolute top-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 w-[320px] p-2.5 rounded-xl bg-white border border-slate-300 shadow-2xl grid grid-cols-2 gap-1.5 text-slate-900">
              {QUICK_INSERT_ITEMS.slice(0, 8).map((it) => {
                const Icon = it.icon;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => handleQuickInsert(it, chId, afterBlockId)}
                    className="p-2 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-start flex items-center gap-2 text-[11px] font-bold"
                  >
                    <Icon className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                    <span className="truncate">{isAr ? it.labelAr : it.labelEn}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setInsertPopoverSlot(null);
                  onOpenQuestionBank(chId, afterBlockId);
                }}
                className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-start flex items-center gap-2 text-[11px] font-bold"
              >
                <Database className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? 'بنك الأسئلة' : 'Question Bank'}</span>
              </button>
              <button
                type="button"
                onClick={() => setInsertPopoverSlot(null)}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-center text-[11px] font-bold"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          )}
        </div>
      );
    },
    renderEmptyPage: (chId) => (
      <div
        dir={dir}
        className="my-12 p-8 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80 text-center space-y-4 text-slate-800"
      >
        <FileText className="w-9 h-9 mx-auto text-slate-400" />
        <div className="space-y-1">
          <p className="font-extrabold text-sm">
            {isAr ? 'هذه الصفحة جاهزة للكتابة!' : 'This page is ready to write on!'}
          </p>
          <p className="text-xs text-slate-500">
            {isAr
              ? 'اختر كيف تريد أن تبدأ الكتابة على هذه الصفحة:'
              : 'Choose how to start writing on this page:'}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {QUICK_INSERT_ITEMS.slice(0, 6).map((it) => {
            const Icon = it.icon;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => handleQuickInsert(it, chId, null)}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:border-blue-600 hover:bg-blue-50 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Icon className="w-3.5 h-3.5 text-blue-700" />
                <span>{isAr ? it.labelAr : it.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>
    ),
  });

  const interactiveProps = buildInteractiveProps();

  const handleInspectorImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedRef) return;
    try {
      const url = await onUploadImage(file);
      onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, { imageUrl: url });
      notify(isAr ? 'تم رفع الصورة داخل الصفحة' : 'Image uploaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div dir={dir} className="space-y-3">
      {/* ── Top Authoring & Page Flip Bar ── */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
        {/* Undo / Redo + Page Flip */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              className="px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 inline-flex items-center gap-1"
              title={isAr ? `تراجع (${undoCount})` : `Undo (${undoCount})`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              className="px-2.5 py-1.5 border-s border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              title={isAr ? 'إعادة' : 'Redo'}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 px-1.5 py-1">
            <button
              type="button"
              disabled={pageIdx <= 0}
              onClick={() => jumpToPage(pageIdx - (spreadMode ? 2 : 1))}
              className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
              title={isAr ? 'الصفحة السابقة' : 'Previous Page'}
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <span className="text-[11px] font-bold text-slate-500 px-1">{isAr ? 'صفحة' : 'Page'}</span>
            <input
              type="number"
              min={1}
              max={pages.length}
              value={pageInputVal}
              onChange={(e) => setPageInputVal(e.target.value)}
              onBlur={() => {
                const n = Number(pageInputVal);
                if (Number.isFinite(n) && n >= 1) jumpToPage(n - 1);
                else setPageInputVal(String(pageIdx + 1));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const n = Number(pageInputVal);
                  if (Number.isFinite(n) && n >= 1) jumpToPage(n - 1);
                }
              }}
              className="w-12 text-center py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums text-xs"
            />
            <span className="text-[11px] font-mono font-bold text-slate-500 px-1 tabular-nums">
              / {pages.length}
            </span>
            <button
              type="button"
              disabled={pageIdx >= pages.length - 1}
              onClick={() => jumpToPage(pageIdx + (spreadMode ? 2 : 1))}
              className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
              title={isAr ? 'الصفحة التالية' : 'Next Page'}
            >
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSpreadMode((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 ${
              spreadMode
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            title={isAr ? 'عرض صفحتين متقابلتين كالكتاب المفتوح' : 'Two-page book spread'}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>{spreadMode ? (isAr ? 'كتاب مفتوح' : 'Spread') : isAr ? 'صفحة واحدة' : 'Single'}</span>
          </button>

          {/* + New Page Templates Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowPageTemplateMenu((v) => !v);
                setShowAllTypesMenu(false);
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>{isAr ? '+ صفحة جديدة' : '+ New Page'}</span>
            </button>
            {showPageTemplateMenu && (
              <div className="absolute top-10 start-0 z-50 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1">
                <div className="px-2 py-1 text-[11px] font-bold text-slate-500 border-b border-slate-100 dark:border-slate-800">
                  {isAr ? 'اختر نوع الصفحة لإضافتها فوراً:' : 'Pick a page blueprint:'}
                </div>
                {WHOLE_PAGE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onInsertWholePageTemplate(tpl.id, activePage?.chapter?.id);
                      setShowPageTemplateMenu(false);
                    }}
                    className="w-full text-start px-2.5 py-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                  >
                    <div className="font-bold text-xs text-slate-900 dark:text-white">
                      {isAr ? tpl.labelAr : tpl.labelEn}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {isAr ? tpl.descAr : tpl.descEn}
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onAddChapter();
                    setShowPageTemplateMenu(false);
                  }}
                  className="w-full text-start px-2.5 py-2 rounded-xl border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-blue-700 dark:text-blue-400"
                >
                  {isAr ? '+ إضافة فصل / وحدة جديدة' : '+ Add New Chapter'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Compact Toggles: Insert Ribbon · Live Style · Focus Mode · Zoom · Inspector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setInsertRibbonOpen((v) => !v);
              if (focusMode) setFocusMode(false);
            }}
            className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 transition-colors ${
              insertRibbonOpen && !focusMode
                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            title={isAr ? 'إظهار أو إخفاء شريط الإضافات السريعة' : 'Toggle Quick Insert Ribbon'}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'أدوات الإضافة' : 'Insert'}</span>
          </button>

          {onUpdateConfig && (
            <button
              type="button"
              onClick={() => {
                setLangBarOpen((v) => !v);
                if (focusMode) setFocusMode(false);
              }}
              className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 transition-colors ${
                langBarOpen && !focusMode
                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
              title={isAr ? 'لغة الكتاب واتجاه الكتابة ومسمى الوحدات (Unit / الفصل / الباب / Unità)' : 'Book Language, Direction & Unit Terminology'}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>
                {docDir.toUpperCase()} · {activeUnitTerm || (isAr ? 'مسمى' : 'Term')}
              </span>
            </button>
          )}

          {onUpdateConfig && (
            <button
              type="button"
              onClick={() => {
                setStyleBarOpen((v) => !v);
                if (focusMode) setFocusMode(false);
              }}
              className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 transition-colors ${
                styleBarOpen && !focusMode
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
              title={isAr ? 'إظهار أو إخفاء شريط المظهر السريع' : 'Toggle Live Styling Bar'}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{isAr ? 'المظهر' : 'Style'}</span>
            </button>
          )}

          <div className="relative flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-1.5 py-1 tabular-nums">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title={isAr ? 'تصغير' : 'Zoom out'}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowZoomMenu((v) => !v)}
              className="font-mono font-bold text-[11px] px-1.5 hover:text-blue-700 cursor-pointer"
              title={isAr ? 'اختر نسبة التكبير (حتى 250%) أو Ctrl+Scroll' : 'Choose zoom up to 250%'}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title={isAr ? 'تكبير حتى 250%' : 'Zoom in up to 250%'}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {showZoomMenu && (
              <div className="absolute top-10 end-0 z-50 w-36 rounded-xl border border-blue-100 dark:border-blue-800 bg-white dark:bg-slate-900 shadow-2xl p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    handleFitWidth();
                    setShowZoomMenu(false);
                  }}
                  className="w-full text-start px-2.5 py-1.5 rounded-lg text-[11px] font-bold hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {isAr ? 'ملاءمة العرض' : 'Fit Width'}
                </button>
                {[0.75, 1, 1.25, 1.5, 1.75, 2, 2.5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setZoom(lvl);
                      setShowZoomMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer ${
                      Math.abs(zoom - lvl) < 0.04
                        ? 'bg-[#0B4CE6] text-white'
                        : 'hover:bg-blue-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{Math.round(lvl * 100)}%</span>
                    {lvl === 2.5 && <span className="text-[9px]">{isAr ? 'أقصى' : 'MAX'}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setBulkPasteOpen(true)}
            className="px-2.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
            title={isAr ? 'لصق ذكي لنص كامل وتحويله لعناوين وفقرات وأسئلة تلقائياً' : 'Smart bulk text paste'}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isAr ? 'لصق ذكي' : 'Bulk Paste'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFocusMode((v) => {
                const next = !v;
                if (next) {
                  setInsertRibbonOpen(false);
                  setStyleBarOpen(false);
                  setInspectorOpen(false);
                }
                return next;
              });
            }}
            className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 transition-colors ${
              focusMode
                ? 'border-indigo-600 bg-indigo-700 text-white shadow-sm'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            title={isAr ? 'وضع التركيز لعرض الورقة بوضوح كامل' : 'Focus Mode'}
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isAr ? (focusMode ? 'إظهار الأشرطة' : 'تركيز') : (focusMode ? 'Exit Focus' : 'Focus')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAlgorithms}
            className="px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold inline-flex items-center gap-1.5"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isAr ? 'الخوارزميات' : 'Algorithms'}</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 ${
              inspectorOpen
                ? 'border-blue-600 bg-blue-700 text-white'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isAr ? 'خصائص' : 'Inspector'}</span>
          </button>
        </div>
      </div>

      {/* ── Collapsible Language, Direction (RTL/LTR) & Structural Unit Terminology Bar ── */}
      {langBarOpen && !focusMode && onUpdateConfig && (
        <div className="rounded-2xl bg-white/95 dark:bg-[#0B1528]/95 border border-sky-200 dark:border-sky-900/50 px-3.5 py-2.5 space-y-2 text-[11px] view-enter-slide shadow-[0_10px_28px_-16px_rgba(11,76,230,0.2)]">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5">
              <span className="font-extrabold text-[#0A2558] dark:text-sky-200 whitespace-nowrap">
                {isAr ? 'لغة الكتاب:' : 'Book Language:'}
              </span>
              <select
                value={
                  BOOKLET_CONTENT_LANGUAGE_PRESETS.find(
                    (p) => p.nativeLabel === booklet.config.contentLanguageLabel || p.label === booklet.config.contentLanguageLabel
                  )?.id || ''
                }
                onChange={(e) => {
                  const preset = BOOKLET_CONTENT_LANGUAGE_PRESETS.find((p) => p.id === e.target.value);
                  if (!preset) return;
                  onUpdateConfig({
                    contentLanguageLabel: preset.nativeLabel,
                    contentDir: preset.dir,
                    unitTermLabel: preset.defaultUnitTerm,
                    unitNumberStyle: preset.defaultNumberStyle,
                    numeralMode: preset.numeralMode,
                    fontFamily: preset.recommendedFont,
                  });
                  notify(
                    isAr
                      ? `تم ضبط اللغة: ${preset.nativeLabel} (${preset.dir.toUpperCase()})`
                      : `Language set: ${preset.nativeLabel}`,
                    'success'
                  );
                }}
                className="px-2 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-[#F8FBFF] dark:bg-slate-900 font-bold"
              >
                <option value="">{booklet.config.contentLanguageLabel || (isAr ? 'اختر لغة / أي لغة' : 'Select language')}</option>
                {BOOKLET_CONTENT_LANGUAGE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </label>

            <input
              type="text"
              value={booklet.config.contentLanguageLabel || ''}
              onChange={(e) => onUpdateConfig({ contentLanguageLabel: e.target.value })}
              placeholder={isAr ? 'أو اكتب أي لغة...' : 'Custom language...'}
              className="w-32 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
            />

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900 font-extrabold">
              <button
                type="button"
                onClick={() => onUpdateConfig({ contentDir: 'rtl' })}
                className={`px-2 py-0.5 rounded-md ${docDir === 'rtl' ? 'bg-[#0B4CE6] text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                RTL (يمين ← يسار)
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ contentDir: 'ltr' })}
                className={`px-2 py-0.5 rounded-md ${docDir === 'ltr' ? 'bg-[#0B4CE6] text-white' : 'text-slate-600 dark:text-slate-300'}`}
              >
                LTR (Left → Right)
              </button>
            </div>

            <label className="flex items-center gap-1.5">
              <span className="font-extrabold text-[#0A2558] dark:text-sky-200 whitespace-nowrap">
                {isAr ? 'مسمى الوحدة:' : 'Unit Term:'}
              </span>
              <input
                type="text"
                list="booklet-unit-term-list"
                value={booklet.config.unitTermLabel ?? activeUnitTerm}
                onChange={(e) => onUpdateConfig({ unitTermLabel: e.target.value })}
                placeholder={isAr ? 'الفصل / Unit / الباب / Unità...' : 'Unit / Chapter / Lesson...'}
                className="w-32 px-2 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-[#F8FBFF] dark:bg-slate-900 font-bold"
              />
              <datalist id="booklet-unit-term-list">
                {BOOKLET_UNIT_TERM_PRESETS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </datalist>
            </label>

            <select
              value={booklet.config.unitNumberStyle || 'western'}
              onChange={(e) =>
                onUpdateConfig({
                  unitNumberStyle: e.target.value as BookletDesignConfig['unitNumberStyle'],
                })
              }
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
              title={isAr ? 'شكل ترقيم الوحدات/الفصول' : 'Numbering style'}
            >
              {BOOKLET_UNIT_NUMBER_STYLES.map((ns) => (
                <option key={ns.id} value={ns.id}>{isAr ? ns.labelAr : ns.labelEn}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                booklet.chapters.forEach((ch, idx) => {
                  onUpdateChapter(ch.id, {
                    numberLabel: formatChapterNumberLabel(idx + 1, booklet.config, ch.unitTermOverride),
                  });
                });
                notify(
                  isAr
                    ? `تم تحديث مسميات جميع الوحدات (${booklet.chapters.length})`
                    : 'Updated all unit labels',
                  'success'
                );
              }}
              className="px-2.5 py-1 rounded-lg bg-[#0B4CE6] hover:bg-[#083AB3] text-white font-bold whitespace-nowrap"
            >
              {isAr ? 'تطبيق التسمية على الكل' : 'Apply to All'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-sky-100/80 dark:border-sky-900/40">
            <span className="text-[10px] font-bold text-slate-500 me-1">
              {isAr ? 'اختصارات سريعة:' : 'Quick presets:'}
            </span>
            {['الفصل', 'الوحدة', 'الباب', 'الدرس', 'المحور', 'المحاضرة', 'Unit', 'Chapter', 'Module', 'Lesson', 'Unità', 'Unité', 'Kapitel', 'Unidad'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  const isLatin = /^[A-Za-zÀ-ÿ]/.test(term);
                  onUpdateConfig({
                    unitTermLabel: term,
                    ...(isLatin && docDir === 'rtl' ? {} : {}),
                  });
                  if (activePage?.chapter) {
                    const chIdx = booklet.chapters.findIndex((c) => c.id === activePage.chapter!.id);
                    onUpdateChapter(activePage.chapter.id, {
                      unitTermOverride: term,
                      numberLabel: formatChapterNumberLabel(
                        chIdx >= 0 ? chIdx + 1 : 1,
                        { ...booklet.config, unitTermLabel: term },
                        term
                      ),
                    });
                  }
                }}
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold transition-colors ${
                  activeUnitTerm === term
                    ? 'border-[#0B4CE6] bg-blue-50 text-[#0B4CE6]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-300'
                }`}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Collapsible Subject-Aware Direct Insert Ribbon (Hidden by default for unobstructed writing!) ── */}
      {insertRibbonOpen && !focusMode && (
      <div className="rounded-2xl bg-white/95 dark:bg-[#0B1528]/95 border border-blue-100/90 dark:border-blue-900/40 px-3 py-2.5 space-y-2 text-[11px] view-enter-slide shadow-[0_10px_28px_-16px_rgba(11,76,230,0.2)]">
        {/* Subject-Aware Smart Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100/70 dark:border-blue-900/40">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-extrabold text-[#0A2558] dark:text-sky-200 px-1 shrink-0">
              {isAr ? 'وضع المادة الذكي:' : 'Subject Mode:'}
            </span>
            {(
              [
                ['language', isAr ? 'لغات (عربي/EN)' : 'Languages'],
                ['stem', isAr ? 'علمي ورياضيات' : 'STEM & Math'],
                ['humanities', isAr ? 'أدبي وثقافي' : 'Humanities'],
                ['all', isAr ? 'الكل' : 'All Tools'],
              ] as Array<[SubjectAuthorProfile, string]>
            ).map(([pid, label]) => (
              <button
                key={pid}
                type="button"
                onClick={() => setAuthorProfile(pid)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors whitespace-nowrap ${
                  authorProfile === pid
                    ? 'bg-[#0B4CE6] text-white shadow-xs'
                    : 'bg-[#F5F9FF] dark:bg-[#0F1C36] text-slate-600 dark:text-slate-300 border border-blue-100 dark:border-blue-900/50 hover:text-[#0B4CE6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {authorProfile === 'stem'
              ? isAr
                ? 'أدوات القوانين والمخططات مفعّلة (تدعم الشرح بالعربي أو الإنجليزي)'
                : 'Formula & diagram tools active (AR or EN)'
              : authorProfile === 'language'
              ? isAr
                ? 'أدوات اللغات والمفردات والأدب فقط بدون تشويش علمي'
                : 'Clean language, vocab & literature tools'
              : authorProfile === 'humanities'
              ? isAr
                ? 'أدوات الخط الزمني والمقارنات والاقتباسات مفعّلة'
                : 'Timeline, quote & comparison tools active'
              : isAr
              ? 'جميع الأدوات ظاهرة'
              : 'Showing all tools'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-extrabold text-slate-500 px-1.5 shrink-0">
          {isAr ? 'أضف في الصفحة:' : 'Add to page:'}
        </span>
        {QUICK_INSERT_ITEMS.filter((it) => {
          if (authorProfile === 'language' && it.id === 'law_formula') return false;
          if (authorProfile === 'humanities' && it.id === 'law_formula') return false;
          return true;
        }).map((it) => {
          const Icon = it.icon;
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => handleQuickInsert(it)}
              title={isAr ? it.hintAr : it.labelEn}
              className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 transition-colors ${
                it.id === 'plain_text'
                  ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100'
                  : it.id === 'boxed_expl'
                  ? 'border-blue-300 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-[#0B4CE6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isAr ? it.labelAr : it.labelEn}</span>
            </button>
          );
        })}

        {authorProfile !== 'all' &&
          PROFILE_EXTRA_ITEMS[authorProfile].map((extra) => (
            <button
              key={extra.id}
              type="button"
              onClick={() => {
                const chId = targetChapterId || booklet.chapters[0]?.id;
                if (!chId) {
                  onAddChapter();
                  return;
                }
                const blk = extra.makeBlock(booklet.language);
                const afterId =
                  activePage?.kind === 'content' && activePage.blocks.length > 0
                    ? activePage.blocks[activePage.blocks.length - 1].id
                    : null;
                onInsertBlock(chId, afterId, blk);
                onSelectBlockId(chId, blk.id);
                setEditingBlockId(blk.id);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/80 dark:bg-sky-950/40 text-[#0A2558] dark:text-sky-200 hover:border-[#0B4CE6] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3 text-[#0B4CE6] dark:text-sky-400" />
              <span>{isAr ? extra.labelAr : extra.labelEn}</span>
            </button>
          ))}

        <button
          type="button"
          onClick={() => onOpenQuestionBank(targetChapterId, null)}
          className="px-2.5 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 font-bold inline-flex items-center gap-1"
        >
          <Database className="w-3.5 h-3.5" />
          <span>{isAr ? 'بنك الأسئلة' : 'Bank'}</span>
        </button>

        {(authorProfile === 'stem' || authorProfile === 'all') && (
          <button
            type="button"
            onClick={() => onOpenDiagramPicker(targetChapterId, null)}
            className="px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 text-[#0B4CE6] dark:text-sky-300 font-bold inline-flex items-center gap-1"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>{isAr ? 'رسم علمي' : 'Diagram'}</span>
          </button>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowAllTypesMenu((v) => !v);
              setShowPageTemplateMenu(false);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'كل الأنواع (37)' : 'All 37'}</span>
          </button>
          {showAllTypesMenu && (
            <div className="absolute top-9 end-0 z-50 w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 space-y-2.5">
              <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-[10px] font-bold">
                {(
                  [
                    ['content', isAr ? 'شرح' : 'Content'],
                    ['study', isAr ? 'مذاكرة' : 'Study'],
                    ['practice', isAr ? 'أسئلة' : 'Practice'],
                    ['media', isAr ? 'وسائط' : 'Media'],
                  ] as const
                ).map(([g, label]) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setAllTypesGroup(g)}
                    className={`flex-1 py-1 rounded-lg ${
                      allTypesGroup === g
                        ? 'bg-white dark:bg-slate-900 text-blue-700 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="max-h-60 overflow-y-auto grid grid-cols-2 gap-1.5">
                {(Object.keys(BOOKLET_BLOCK_META) as BookletBlockType[])
                  .filter((k) => BOOKLET_BLOCK_META[k].group === allTypesGroup)
                  .map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleInsertBlockType(k)}
                      className="px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-start text-[11px] font-bold"
                    >
                      {isAr ? BOOKLET_BLOCK_META[k].labelAr : BOOKLET_BLOCK_META[k].labelEn}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
        </div>
      </div>
      )}

      {/* ── Live Visual Miniature Style Sample Gallery (NOT plain text dropdowns!) ── */}
      {onUpdateConfig && styleBarOpen && !focusMode && (
        <div className="rounded-2xl bg-white/95 dark:bg-[#0B1528]/95 border border-blue-100/90 dark:border-blue-900/40 px-3.5 py-3 text-[11px] space-y-2.5 view-enter-slide shadow-[0_12px_30px_-18px_rgba(11,76,230,0.22)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['boxes', isAr ? `مربعات الشرح (${BOOKLET_BOX_STYLES.length})` : `Boxes (${BOOKLET_BOX_STYLES.length})`],
                  ['questions', isAr ? `مربعات الأسئلة (${BOOKLET_QUESTION_BOX_STYLES.length})` : `Questions (${BOOKLET_QUESTION_BOX_STYLES.length})`],
                  ['frames', isAr ? `إطارات الصفحات (${BOOKLET_PAGE_FRAMES.length})` : `Frames (${BOOKLET_PAGE_FRAMES.length})`],
                  ['headings', isAr ? `العناوين (${BOOKLET_HEADING_STYLES.length})` : `Headings (${BOOKLET_HEADING_STYLES.length})`],
                  ['badges', isAr ? `أرقام الصفحات (${BOOKLET_PAGE_NUMBER_BADGES.length})` : `Badges (${BOOKLET_PAGE_NUMBER_BADGES.length})`],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setStyleGalleryTab(tabId)}
                  className={`px-2.5 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
                    styleGalleryTab === tabId
                      ? 'bg-[#0B4CE6] text-white shadow-xs'
                      : 'bg-[#F5F9FF] dark:bg-[#0F1C36] text-[#0A2558] dark:text-slate-200 border border-blue-100 dark:border-blue-900/50 hover:border-[#0B4CE6]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenDesignTab}
                className="px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-[#0B4CE6] dark:text-sky-300 font-bold hover:bg-blue-100 inline-flex items-center gap-1"
              >
                <LayoutTemplate className="w-3 h-3" />
                <span>{isAr ? 'معرض الأغلفة والقوالب الكامل' : 'Full Gallery'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStyleBarOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-stretch gap-2 overflow-x-auto pb-1.5 pt-0.5">
            {styleGalleryTab === 'boxes' &&
              BOOKLET_BOX_STYLES.map((x) => {
                const isSelectedGlobal = booklet.config.boxStyleId === x.id;
                const isSelectedBlk = selectedRef?.block.boxStyleOverride === x.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => {
                      if (selectedRef && selectedRef.block.type !== 'question_item') {
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          boxStyleOverride: x.id,
                          frameless: false,
                        });
                      } else {
                        onUpdateConfig({ boxStyleId: x.id });
                      }
                    }}
                    className={`shrink-0 w-36 rounded-xl border p-2 text-start transition-all bg-white dark:bg-slate-950 ${
                      isSelectedBlk || isSelectedGlobal
                        ? 'border-[#0B4CE6] ring-2 ring-[#0B4CE6]/25 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:border-[#0B4CE6]/70'
                    }`}
                    title={isAr ? 'اضغط لتطبيقه فوراً على المربع المحدد (أو كل الملزمة)' : 'Apply immediately'}
                  >
                    <div className="pointer-events-none scale-[0.82] origin-top-start -mb-3">
                      <BookletBlockView
                        block={{
                          id: `pv_${x.id}`,
                          type: 'definition',
                          title: '',
                          badgeText: '',
                          hideDefaultBadge: true,
                          bodyHtml: `<p>${isAr ? 'عينة نص شرح' : 'Sample note'}</p>`,
                          boxStyleOverride: x.id,
                        }}
                        config={{ ...booklet.config, fontSizePt: 9, lineHeight: 1.25 }}
                      />
                    </div>
                    <div className="mt-1 text-[10px] font-bold text-[#0A2558] dark:text-slate-200 truncate">
                      {isAr ? x.labelAr : x.labelEn}
                    </div>
                  </button>
                );
              })}

            {styleGalleryTab === 'questions' &&
              BOOKLET_QUESTION_BOX_STYLES.map((x) => {
                const isSelectedGlobal = booklet.config.questionBoxStyleId === x.id;
                const isSelectedBlk = selectedRef?.block.questionBoxOverride === x.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => {
                      if (selectedRef && selectedRef.block.type === 'question_item') {
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          questionBoxOverride: x.id,
                          frameless: false,
                        });
                      } else {
                        onUpdateConfig({ questionBoxStyleId: x.id });
                      }
                    }}
                    className={`shrink-0 w-40 rounded-xl border p-2 text-start transition-all bg-white dark:bg-slate-950 ${
                      isSelectedBlk || isSelectedGlobal
                        ? 'border-[#0B4CE6] ring-2 ring-[#0B4CE6]/25 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:border-[#0B4CE6]/70'
                    }`}
                  >
                    <div className="pointer-events-none scale-[0.76] origin-top-start -mb-4">
                      <BookletBlockView
                        block={{
                          id: `pvq_${x.id}`,
                          type: 'question_item',
                          title: '',
                          bodyHtml: `<p>${isAr ? 'اختر الإجابة:' : 'Sample Q:'}</p>`,
                          questionMarks: 2,
                          questionBoxOverride: x.id,
                        }}
                        questionCounter={1}
                        config={{ ...booklet.config, fontSizePt: 9, lineHeight: 1.2 }}
                      />
                    </div>
                    <div className="mt-1 text-[10px] font-bold text-[#0A2558] dark:text-slate-200 truncate">
                      {isAr ? x.labelAr : x.labelEn}
                    </div>
                  </button>
                );
              })}

            {styleGalleryTab === 'frames' &&
              BOOKLET_PAGE_FRAMES.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => onUpdateConfig({ frameId: x.id })}
                  className={`shrink-0 px-3 py-2 rounded-xl border font-bold text-[11px] whitespace-nowrap transition-all ${
                    booklet.config.frameId === x.id
                      ? 'border-[#0B4CE6] bg-[#0B4CE6] text-white shadow-xs'
                      : 'border-blue-100 dark:border-slate-700 bg-[#F8FBFF] dark:bg-slate-950 text-[#0A2558] dark:text-slate-200 hover:border-[#0B4CE6]'
                  }`}
                >
                  {isAr ? x.labelAr : x.labelEn}
                </button>
              ))}

            {styleGalleryTab === 'headings' &&
              BOOKLET_HEADING_STYLES.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => onUpdateConfig({ headingStyleId: x.id })}
                  className={`shrink-0 px-3 py-2 rounded-xl border font-bold text-[11px] whitespace-nowrap transition-all ${
                    booklet.config.headingStyleId === x.id
                      ? 'border-[#0B4CE6] bg-[#0B4CE6] text-white shadow-xs'
                      : 'border-blue-100 dark:border-slate-700 bg-[#F8FBFF] dark:bg-slate-950 text-[#0A2558] dark:text-slate-200 hover:border-[#0B4CE6]'
                  }`}
                >
                  {isAr ? x.labelAr : x.labelEn}
                </button>
              ))}

            {styleGalleryTab === 'badges' &&
              BOOKLET_PAGE_NUMBER_BADGES.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => onUpdateConfig({ pageNumberBadgeId: x.id })}
                  className={`shrink-0 px-3 py-2 rounded-xl border font-bold text-[11px] whitespace-nowrap transition-all ${
                    booklet.config.pageNumberBadgeId === x.id
                      ? 'border-[#0B4CE6] bg-[#0B4CE6] text-white shadow-xs'
                      : 'border-blue-100 dark:border-slate-700 bg-[#F8FBFF] dark:bg-slate-950 text-[#0A2558] dark:text-slate-200 hover:border-[#0B4CE6]'
                  }`}
                >
                  {isAr ? x.labelAr : x.labelEn}
                </button>
              ))}
          </div>
          {selectedRef && (styleGalleryTab === 'boxes' || styleGalleryTab === 'questions') && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-blue-100/70 dark:border-blue-900/40 text-[10px] text-slate-500">
              <span>
                {isAr
                  ? 'أي اختيار هنا يُطبّق فوراً على العنصر المحدد فقط — أو اضغط لتطبيقه على الملزمة كاملة:'
                  : 'Click applies to selected block only — or apply to the entire booklet:'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (styleGalleryTab === 'boxes' && selectedRef.block.boxStyleOverride) {
                    onUpdateConfig({ boxStyleId: selectedRef.block.boxStyleOverride });
                    notify(isAr ? 'تم تطبيق شكل المربع على الملزمة كاملة' : 'Applied to whole booklet', 'success');
                  } else if (styleGalleryTab === 'questions' && selectedRef.block.questionBoxOverride) {
                    onUpdateConfig({ questionBoxStyleId: selectedRef.block.questionBoxOverride });
                    notify(isAr ? 'تم تطبيق شكل السؤال على الملزمة كاملة' : 'Applied to whole booklet', 'success');
                  }
                }}
                className="font-bold text-[#0B4CE6] hover:underline"
              >
                {isAr ? 'تعميم على الملزمة بالكامل' : 'Apply to Entire Booklet'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Main Live Stage: ACTUAL Booklet Page + Collapsible Precision Inspector ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div
          ref={stageRef}
          className={`${
            inspectorOpen ? 'xl:col-span-8 2xl:col-span-9' : 'xl:col-span-12'
          } rounded-2xl bg-slate-200/80 dark:bg-slate-950 border border-slate-300/80 dark:border-slate-800 overflow-auto ${
            focusMode ? 'max-h-[86vh] min-h-[76vh]' : 'max-h-[80vh] min-h-[660px]'
          } p-5 sm:p-7 flex flex-col items-center gap-4 transition-all`}
          onClick={() => setInsertPopoverSlot(null)}
        >
          {/* Context helper bar for non-content pages (cover / TOC / divider / back cover) */}
          {activePage && activePage.kind !== 'content' && (
            <div className="w-full max-w-2xl px-4 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {activePage.kind === 'cover'
                  ? isAr
                    ? 'أنت الآن تشاهد الغلاف الأمامي — يمكنك تعديل الغلاف أو الانتقال لصفحات المحتوى.'
                    : 'Viewing Front Cover.'
                  : activePage.kind === 'toc'
                  ? isAr
                    ? 'فهرس المحتويات يتم تحديثه وتوزيع أرقام صفحاته تلقائياً.'
                    : 'Table of Contents updates automatically.'
                  : activePage.kind === 'chapter_divider'
                  ? isAr
                    ? 'صفحة فاصل الفصل — عدّل اسم الفصل أو انتقل للصفحة التالية للكتابة.'
                    : 'Chapter divider page.'
                  : activePage.kind === 'back_cover'
                  ? isAr
                    ? 'الغلاف الخلفي ببيانات التحقق والكعب.'
                    : 'Back cover page.'
                  : isAr
                  ? 'صفحة مولّدة تلقائياً من محتوى الملزمة.'
                  : 'Auto-generated booklet page.'}
              </span>
              <div className="flex items-center gap-2">
                {(activePage.kind === 'cover' || activePage.kind === 'back_cover') && (
                  <button
                    type="button"
                    onClick={onOpenDesignTab}
                    className="px-2.5 py-1 rounded-lg bg-blue-700 text-white font-bold inline-flex items-center gap-1"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تعديل الغلاف' : 'Edit Cover'}</span>
                  </button>
                )}
                {activePage.kind === 'chapter_divider' && activePage.chapter && (
                  <input
                    type="text"
                    value={activePage.chapter.title}
                    onChange={(e) =>
                      onUpdateChapter(activePage.chapter!.id, { title: e.target.value })
                    }
                    className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                  />
                )}
                {pageIdx < pages.length - 1 && (
                  <button
                    type="button"
                    onClick={() => jumpToPage(pageIdx + 1)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold"
                  >
                    {isAr ? 'الصفحة التالية' : 'Next Page'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Independent Per-Lesson Running Header + Unit Term + Direction Strip */}
          {activePage && activePage.kind === 'content' && activePage.chapter && (
            <div className="w-full max-w-[820px] rounded-xl bg-white/95 dark:bg-[#0B1528]/95 border border-blue-100/90 dark:border-blue-900/50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] shadow-xs">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <input
                  type="text"
                  value={activePage.chapter.numberLabel || ''}
                  onChange={(e) =>
                    onUpdateChapter(activePage.chapter!.id, {
                      numberLabel: e.target.value,
                    })
                  }
                  placeholder={isAr ? 'مثال: Unit 1 / الباب ١' : 'e.g. Unit 1 / Ch 1'}
                  className="w-28 px-2 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-[#0F1C36] font-extrabold text-[#0B4CE6] dark:text-sky-300 focus:outline-none focus:ring-2 focus:ring-[#0B4CE6]/30"
                  title={isAr ? 'تسمية هذه الوحدة أو الفصل (Unit / الباب / الدرس / Unità...)' : 'Unit/Chapter label'}
                />
                <input
                  type="text"
                  value={activePage.chapter.runningHeaderText ?? activePage.chapter.title}
                  onChange={(e) =>
                    onUpdateChapter(activePage.chapter!.id, {
                      runningHeaderText: e.target.value,
                    })
                  }
                  onFocus={() => setHeaderEditOpen(true)}
                  placeholder={isAr ? 'عنوان الترويسة لهذا القسم فقط...' : 'Running header for this section only...'}
                  className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-[#F8FBFF] dark:bg-[#0F1C36] font-bold text-[#0A2558] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4CE6]/30"
                />
                {headerEditOpen && (
                  <input
                    type="text"
                    value={activePage.chapter.runningHeaderSubtext || ''}
                    onChange={(e) =>
                      onUpdateChapter(activePage.chapter!.id, {
                        runningHeaderSubtext: e.target.value,
                      })
                    }
                    placeholder={isAr ? 'نص جانبي اختياري...' : 'Side subtext (optional)...'}
                    className="min-w-[140px] px-2.5 py-1 rounded-lg border border-blue-100 dark:border-blue-900 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0B4CE6]/30"
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const curDir = activePage.chapter!.dir || docDir;
                    onUpdateChapter(activePage.chapter!.id, {
                      dir: curDir === 'rtl' ? 'ltr' : 'rtl',
                    });
                  }}
                  className="px-2 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/40 font-extrabold text-[#0A2558] dark:text-sky-200 whitespace-nowrap"
                  title={isAr ? 'تبديل اتجاه الكتابة لهذا الفصل فقط (RTL / LTR)' : 'Toggle chapter writing direction'}
                >
                  {(activePage.chapter.dir || docDir) === 'rtl' ? 'RTL' : 'LTR'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateChapter(activePage.chapter!.id, {
                      hideRunningHeader: !activePage.chapter!.hideRunningHeader,
                    })
                  }
                  className={`px-2 py-1 rounded-lg border font-bold whitespace-nowrap ${
                    activePage.chapter.hideRunningHeader
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#0B4CE6]'
                  }`}
                >
                  {activePage.chapter.hideRunningHeader
                    ? isAr
                      ? 'إظهار الترويسة'
                      : 'Show Header'
                    : isAr
                    ? 'إخفاء هنا'
                    : 'Hide Here'}
                </button>
              </div>
            </div>
          )}

          {/* Live Rendered Paper(s) */}
          <div
            data-booklet-scale="true"
            style={{ zoom }}
            className={spreadMode ? 'flex items-start gap-6' : 'flex flex-col items-center'}
          >
            {activePage && (
              <BookletPageView
                booklet={booklet}
                page={activePage}
                interactive={activePage.kind === 'content' ? interactiveProps : undefined}
              />
            )}
            {partnerPage && (
              <BookletPageView
                booklet={booklet}
                page={partnerPage}
                interactive={partnerPage.kind === 'content' ? interactiveProps : undefined}
              />
            )}
          </div>
        </div>

        {/* ── Collapsible Right Precision Block Inspector ── */}
        {inspectorOpen && (
          <aside className="xl:col-span-4 2xl:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4 max-h-[76vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h3 className="font-extrabold text-sm text-slate-950 dark:text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>{isAr ? 'خصائص العنصر المحدد' : 'Block Inspector'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!selectedRef ? (
              <div className="py-10 text-center space-y-2 text-slate-500">
                <Square className="w-7 h-7 mx-auto opacity-40" />
                <p className="font-bold">
                  {isAr ? 'اضغط على أي عنصر في الصفحة لتعديله' : 'Click any block on the page to customize it'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    {isAr
                      ? BOOKLET_BLOCK_META[selectedRef.block.type].labelAr
                      : BOOKLET_BLOCK_META[selectedRef.block.type].labelEn}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingBlockId(selectedRef.block.id)}
                    className="px-2.5 py-1 rounded-lg bg-blue-700 text-white font-bold inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{isAr ? 'تحرير النص' : 'Edit Text'}</span>
                  </button>
                </div>

                {/* Plain on page vs Inside Box toggle */}
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 grid grid-cols-2 gap-1 font-bold">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, { frameless: true })
                    }
                    className={`py-2 rounded-lg text-[11px] ${
                      selectedRef.block.frameless
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isAr ? 'مباشرة على الصفحة' : 'Plain on Page'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, { frameless: false })
                    }
                    className={`py-2 rounded-lg text-[11px] ${
                      !selectedRef.block.frameless
                        ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isAr ? 'داخل مربع / إطار' : 'Inside Box'}
                  </button>
                </div>

                {/* Per-Block Direction + Width + Placement */}
                <div className="space-y-2 p-2.5 rounded-xl bg-sky-50/70 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px]">
                      {isAr ? 'اتجاه العنصر:' : 'Direction:'}
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[10px] font-extrabold">
                      {(['auto', 'rtl', 'ltr'] as const).map((dv) => (
                        <button
                          key={dv}
                          type="button"
                          onClick={() =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, { dir: dv })
                          }
                          className={`px-2 py-0.5 rounded ${
                            (selectedRef.block.dir || 'auto') === dv
                              ? 'bg-[#0B4CE6] text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {dv === 'auto' ? (isAr ? 'تلقائي' : 'Auto') : dv.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px]">
                      {isAr ? 'عرض العنصر:' : 'Width:'}
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[10px] font-extrabold">
                      {([100, 66, 50, 33] as const).map((wp) => (
                        <button
                          key={wp}
                          type="button"
                          onClick={() =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, { widthPct: wp })
                          }
                          className={`px-2 py-0.5 rounded ${
                            (selectedRef.block.widthPct || 100) === wp
                              ? 'bg-[#0B4CE6] text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {wp}%
                        </button>
                      ))}
                    </div>
                  </div>
                  {(selectedRef.block.widthPct || 100) < 100 && (
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px]">
                        {isAr ? 'الموقع:' : 'Position:'}
                      </span>
                      <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[10px] font-extrabold">
                        {(['start', 'center', 'end'] as const).map((al) => (
                          <button
                            key={al}
                            type="button"
                            onClick={() =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, { alignSelf: al })
                            }
                            className={`px-2 py-0.5 rounded ${
                              (selectedRef.block.alignSelf || 'start') === al
                                ? 'bg-[#0B4CE6] text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {al === 'start' ? (isAr ? 'بداية' : 'Start') : al === 'center' ? (isAr ? 'وسط' : 'Center') : (isAr ? 'نهاية' : 'End')}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Role Tag */}
                <label className="block space-y-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    {isAr ? 'وظيفة العنصر' : 'Section Role'}
                  </span>
                  <select
                    value={selectedRef.block.roleTag || 'custom'}
                    onChange={(e) =>
                      onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                        roleTag: e.target.value as BookletBlock['roleTag'],
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                  >
                    <option value="explanation">{isAr ? 'شرح ومحتوى تعليمي' : 'Explanation'}</option>
                    <option value="intro">{isAr ? 'مقدمة' : 'Introduction'}</option>
                    <option value="question">{isAr ? 'سؤال / تدريب' : 'Question / Drill'}</option>
                    <option value="activity">{isAr ? 'نشاط / تطبيق' : 'Activity'}</option>
                    <option value="conclusion">{isAr ? 'خاتمة' : 'Conclusion'}</option>
                    <option value="custom">{isAr ? 'مخصص' : 'Custom'}</option>
                  </select>
                </label>

                {/* Title & Badge */}
                <div className="grid grid-cols-1 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? 'العنوان' : 'Title'}
                    </span>
                    <input
                      type="text"
                      value={selectedRef.block.title || ''}
                      onChange={(e) =>
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          title: e.target.value,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </label>
                  {!selectedRef.block.frameless && (
                    <div className="space-y-1.5">
                      <label className="space-y-1 block">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {isAr ? 'وسم المربع (اختياري)' : 'Badge (Optional)'}
                        </span>
                        <input
                          type="text"
                          value={selectedRef.block.badgeText || ''}
                          placeholder={isAr ? 'اتركه فارغاً بدون وسم' : 'Leave empty for none'}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              badgeText: e.target.value,
                              hideDefaultBadge: e.target.value.trim() === '',
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!selectedRef.block.hideDefaultBadge}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              hideDefaultBadge: e.target.checked,
                              badgeText: e.target.checked ? '' : selectedRef.block.badgeText,
                            })
                          }
                        />
                        {isAr ? 'إخفاء الوسم التلقائي (تعريف/شرح)' : 'Hide default badge'}
                      </label>
                    </div>
                  )}
                </div>

                {/* Box Skin / Question Skin */}
                {!selectedRef.block.frameless && selectedRef.block.type !== 'question_item' && (
                  <label className="block space-y-1">
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? 'نمط إطار المربع' : 'Box Frame Style'}
                    </span>
                    <select
                      value={selectedRef.block.boxStyleOverride || ''}
                      onChange={(e) =>
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          boxStyleOverride: (e.target.value || undefined) as BookletBoxStyleId | undefined,
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="">{isAr ? 'افتراضي الملزمة' : 'Default Booklet Skin'}</option>
                      {BOOKLET_BOX_STYLES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {isAr ? s.labelAr : s.labelEn}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {selectedRef.block.type === 'question_item' && (
                  <div className="space-y-2">
                    {!selectedRef.block.frameless && (
                      <label className="block space-y-1">
                        <span className="font-bold text-slate-600 dark:text-slate-300">
                          {isAr ? 'نمط مربع السؤال' : 'Question Frame'}
                        </span>
                        <select
                          value={selectedRef.block.questionBoxOverride || ''}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              questionBoxOverride: (e.target.value || undefined) as BookletQuestionBoxStyleId | undefined,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="">{isAr ? 'افتراضي الملزمة' : 'Default Question Skin'}</option>
                          {BOOKLET_QUESTION_BOX_STYLES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {isAr ? s.labelAr : s.labelEn}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="font-semibold">{isAr ? 'الدرجات' : 'Marks'}</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={selectedRef.block.questionMarks ?? 1}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              questionMarks: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">{isAr ? 'أسطر الإجابة' : 'Lines'}</span>
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={selectedRef.block.writingLines ?? 0}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              writingLines: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* Typography & Alignment */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="font-extrabold text-slate-700 dark:text-slate-200">
                    {isAr ? 'الخط والمحاذاة' : 'Typography & Align'}
                  </div>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ['right', AlignRight],
                        ['center', AlignCenter],
                        ['left', AlignLeft],
                        ['justify', AlignJustify],
                      ] as const
                    ).map(([al, Icon]) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customTextAlign: al,
                          })
                        }
                        className={`flex-1 py-1.5 rounded-lg border flex justify-center ${
                          selectedRef.block.customTextAlign === al
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="font-semibold tabular-nums">
                        {isAr ? 'الحجم (pt)' : 'Size (pt)'}
                      </span>
                      <input
                        type="number"
                        min={8}
                        max={28}
                        step={0.5}
                        value={selectedRef.block.customFontSizePt ?? booklet.config.fontSizePt}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customFontSizePt: Number(e.target.value) || booklet.config.fontSizePt,
                          })
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold tabular-nums">
                        {isAr ? 'تباعد الأسطر' : 'Line Height'}
                      </span>
                      <input
                        type="number"
                        min={1.1}
                        max={2.4}
                        step={0.05}
                        value={selectedRef.block.customLineHeight ?? booklet.config.lineHeight}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customLineHeight: Number(e.target.value) || booklet.config.lineHeight,
                          })
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                  </div>
                </div>

                {/* Colors, Border & Spacing */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-700 dark:text-slate-200">
                      {isAr ? 'الألوان والحدود والمسافات' : 'Colors, Border & Spacing'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          customBgColor: undefined,
                          customBorderColor: undefined,
                          customBorderStyle: undefined,
                          customBorderWidthPx: undefined,
                          customRadiusPx: undefined,
                          customPaddingPx: undefined,
                          customMarginTopMm: undefined,
                          customMarginBottomMm: undefined,
                          customTextColor: undefined,
                          customShadow: undefined,
                          customFontSizePt: undefined,
                          customLineHeight: undefined,
                          customTextAlign: undefined,
                        })
                      }
                      className="text-[10px] font-bold text-slate-500 hover:text-blue-700 inline-flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isAr ? 'استعادة' : 'Reset'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1 text-center">
                      <span className="text-[10px] font-bold block">{isAr ? 'خلفية' : 'Fill'}</span>
                      <input
                        type="color"
                        value={selectedRef.block.customBgColor || '#ffffff'}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customBgColor: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded cursor-pointer border border-slate-300"
                      />
                    </label>
                    <label className="space-y-1 text-center">
                      <span className="text-[10px] font-bold block">{isAr ? 'إطار' : 'Border'}</span>
                      <input
                        type="color"
                        value={selectedRef.block.customBorderColor || '#cbd5e1'}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customBorderColor: e.target.value,
                            customBorderStyle: selectedRef.block.customBorderStyle || 'solid',
                            customBorderWidthPx: selectedRef.block.customBorderWidthPx ?? 1,
                          })
                        }
                        className="w-full h-8 rounded cursor-pointer border border-slate-300"
                      />
                    </label>
                    <label className="space-y-1 text-center">
                      <span className="text-[10px] font-bold block">{isAr ? 'النص' : 'Text'}</span>
                      <input
                        type="color"
                        value={selectedRef.block.customTextColor || '#0f172a'}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customTextColor: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded cursor-pointer border border-slate-300"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold">{isAr ? 'نوع الحد' : 'Border Style'}</span>
                      <select
                        value={selectedRef.block.customBorderStyle || ''}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customBorderStyle: (e.target.value || undefined) as BookletBlock['customBorderStyle'],
                          })
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="">{isAr ? 'افتراضي' : 'Default'}</option>
                        <option value="solid">{isAr ? 'متصل' : 'Solid'}</option>
                        <option value="dashed">{isAr ? 'متقطع' : 'Dashed'}</option>
                        <option value="dotted">{isAr ? 'منقط' : 'Dotted'}</option>
                        <option value="double">{isAr ? 'مزدوج' : 'Double'}</option>
                        <option value="none">{isAr ? 'بدون' : 'None'}</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold">{isAr ? 'الظل' : 'Shadow'}</span>
                      <select
                        value={selectedRef.block.customShadow || 'none'}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customShadow: e.target.value as BookletBlock['customShadow'],
                          })
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="none">{isAr ? 'بدون ظل' : 'None'}</option>
                        <option value="soft">{isAr ? 'ناعم' : 'Soft'}</option>
                        <option value="crisp">{isAr ? 'بارز' : 'Crisp'}</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold">{isAr ? 'حشو داخلي (px)' : 'Padding (px)'}</span>
                      <input
                        type="number"
                        min={0}
                        max={36}
                        value={selectedRef.block.customPaddingPx ?? 0}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customPaddingPx: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] font-bold">{isAr ? 'استدارة (px)' : 'Radius (px)'}</span>
                      <input
                        type="number"
                        min={0}
                        max={28}
                        value={selectedRef.block.customRadiusPx ?? 8}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            customRadiusPx: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </label>
                  </div>
                </div>

                {/* Image attachment inside ANY text/figure block */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-700 dark:text-slate-200">
                      {isAr ? 'صورة مرفقة' : 'Attached Image'}
                    </span>
                    <button
                      type="button"
                      onClick={() => imageUploadRef.current?.click()}
                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{isAr ? 'رفع' : 'Upload'}</span>
                    </button>
                    <input
                      ref={imageUploadRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleInspectorImagePick}
                    />
                  </div>
                  {selectedRef.block.imageUrl && (
                    <div className="space-y-3 rounded-xl border border-blue-100 dark:border-blue-900/50 bg-[#F5F9FF]/70 dark:bg-slate-800/40 p-2.5">
                      {/* Layout Placement (Top / Bottom / Side Right / Side Left / Wrap / Split) */}
                      <div className="space-y-1">
                        <span className="text-[10.5px] font-extrabold text-[#0A2558] dark:text-sky-200">
                          {isAr ? 'مكان الصورة بالنسبة للنص' : 'Image position vs text'}
                        </span>
                        <div className="grid grid-cols-2 gap-1">
                          {BOOKLET_IMAGE_TEXT_LAYOUTS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                  imageTextLayout: opt.id as BookletImageTextLayout,
                                })
                              }
                              className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition cursor-pointer ${
                                (selectedRef.block.imageTextLayout || 'top') === opt.id
                                  ? 'border-[#0B4CE6] bg-[#0B4CE6] text-white'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                              }`}
                            >
                              {isAr ? opt.labelAr : opt.labelEn}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Width & Align */}
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="flex justify-between text-[10px] font-bold">
                            <span>{isAr ? 'عرض الصورة' : 'Width'}</span>
                            <span className="font-mono text-[#0B4CE6]">{selectedRef.block.imageScalePct || 40}%</span>
                          </span>
                          <input
                            type="range"
                            min={15}
                            max={100}
                            step={5}
                            value={selectedRef.block.imageScalePct || 40}
                            onChange={(e) =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                imageScalePct: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-700"
                          />
                        </label>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold">{isAr ? 'المحاذاة' : 'Align'}</span>
                          <div className="grid grid-cols-3 gap-1">
                            {(['start', 'center', 'end'] as const).map((al) => (
                              <button
                                key={al}
                                type="button"
                                onClick={() =>
                                  onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                    imageAlign: al,
                                  })
                                }
                                className={`py-1 rounded border text-[10px] font-bold cursor-pointer ${
                                  (selectedRef.block.imageAlign || 'center') === al
                                    ? 'border-[#0B4CE6] bg-blue-100 dark:bg-blue-950/60 text-[#0B4CE6] dark:text-sky-200'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                                }`}
                              >
                                {al === 'start'
                                  ? isAr
                                    ? 'يمين'
                                    : 'L'
                                  : al === 'end'
                                  ? isAr
                                    ? 'يسار'
                                    : 'R'
                                  : isAr
                                  ? 'وسط'
                                  : 'C'}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Free X / Y Position Nudge Pad */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span>{isAr ? 'تحريك حر للصورة (X / Y)' : 'Free position nudge'}</span>
                          <span className="font-mono text-slate-500">
                            {selectedRef.block.imageOffsetX || 0}px, {selectedRef.block.imageOffsetY || 0}px
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                imageOffsetX: Math.max(-120, (selectedRef.block.imageOffsetX || 0) - 10),
                              })
                            }
                            className="py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold hover:border-blue-500 cursor-pointer"
                            title={isAr ? 'يسار' : 'Left'}
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                imageOffsetY: Math.max(-60, (selectedRef.block.imageOffsetY || 0) - 8),
                              })
                            }
                            className="py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold hover:border-blue-500 cursor-pointer"
                            title={isAr ? 'أعلى' : 'Up'}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                imageOffsetX: 0,
                                imageOffsetY: 0,
                              })
                            }
                            className="py-1 rounded border border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[10px] font-bold cursor-pointer"
                            title={isAr ? 'تصفير الموضع' : 'Reset'}
                          >
                            0
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                imageOffsetY: Math.min(60, (selectedRef.block.imageOffsetY || 0) + 8),
                              })
                            }
                            className="py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold hover:border-blue-500 cursor-pointer"
                            title={isAr ? 'أسفل' : 'Down'}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                                imageOffsetX: Math.min(120, (selectedRef.block.imageOffsetX || 0) + 10),
                              })
                            }
                            className="py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold hover:border-blue-500 cursor-pointer"
                            title={isAr ? 'يمين' : 'Right'}
                          >
                            →
                          </button>
                        </div>
                      </div>

                      {/* Frame Style & Caption */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={selectedRef.block.imageBorderStyle || 'hairline'}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              imageBorderStyle: e.target.value as BookletBlock['imageBorderStyle'],
                            })
                          }
                          className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold"
                        >
                          <option value="none">{isAr ? 'بدون إطار' : 'No border'}</option>
                          <option value="hairline">{isAr ? 'إطار رفيع' : 'Hairline'}</option>
                          <option value="framed">{isAr ? 'إطار سميك' : 'Thick frame'}</option>
                          <option value="shadow">{isAr ? 'بظل ناعم' : 'Drop shadow'}</option>
                          <option value="rounded_card">{isAr ? 'بطاقة ملونة' : 'Tinted card'}</option>
                        </select>
                        <input
                          type="number"
                          min={0}
                          max={28}
                          value={selectedRef.block.imageRadiusPx ?? 8}
                          onChange={(e) =>
                            onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                              imageRadiusPx: Math.max(0, Math.min(28, Number(e.target.value) || 0)),
                            })
                          }
                          placeholder={isAr ? 'الاستدارة px' : 'Radius px'}
                          className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-mono"
                        />
                      </div>

                      <input
                        type="text"
                        value={selectedRef.block.imageCaption || ''}
                        onChange={(e) =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            imageCaption: e.target.value,
                          })
                        }
                        placeholder={isAr ? 'تعليق أسفل الصورة (اختياري)...' : 'Caption under image...'}
                        className="w-full h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px]"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                            imageUrl: undefined,
                            imageOffsetX: 0,
                            imageOffsetY: 0,
                          })
                        }
                        className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        {isAr ? 'إزالة الصورة' : 'Remove image'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Page flow toggles */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedRef.block.startNewPageBefore)}
                      onChange={(e) =>
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          startNewPageBefore: e.target.checked,
                        })
                      }
                      className="accent-blue-700"
                    />
                    <span>{isAr ? 'بدء صفحة جديدة قبل هذا العنصر' : 'Start new page before'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedRef.block.keepTogether)}
                      onChange={(e) =>
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          keepTogether: e.target.checked,
                        })
                      }
                      className="accent-blue-700"
                    />
                    <span>{isAr ? 'منع انقسام العنصر بين صفحتين' : 'Keep together'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedRef.block.teacherOnly)}
                      onChange={(e) =>
                        onUpdateBlock(selectedRef.chapter.id, selectedRef.block.id, {
                          teacherOnly: e.target.checked,
                        })
                      }
                      className="accent-amber-600"
                    />
                    <span>{isAr ? 'يظهر في نسخة المعلم فقط' : 'Teacher edition only'}</span>
                  </label>
                </div>

                {/* Quick delete */}
                <button
                  type="button"
                  onClick={() => {
                    onDeleteBlock(selectedRef.chapter.id, selectedRef.block.id);
                    if (editingBlockId === selectedRef.block.id) setEditingBlockId('');
                  }}
                  className="w-full py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حذف العنصر من الصفحة' : 'Delete block'}</span>
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* ── Bottom Page Thumbnail Navigator (Hidden in Focus Mode for maximal clarity) ── */}
      {!focusMode && (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5 flex items-center gap-2 overflow-x-auto">
        {pages.map((pg, idx) => {
          const isCur = idx === pageIdx || (spreadMode && idx === pageIdx + 1);
          const density = analytics.pageDensity[idx];
          const label =
            pg.kind === 'cover'
              ? isAr
                ? 'غلاف'
                : 'Cov'
              : pg.kind === 'back_cover'
              ? isAr
                ? 'ظهر'
                : 'Back'
              : pg.kind === 'toc'
              ? isAr
                ? 'فهرس'
                : 'TOC'
              : pg.kind === 'chapter_divider'
              ? isAr
                ? 'فاصل'
                : 'Div'
              : pg.kind === 'answer_appendix'
              ? isAr
                ? 'إجابة'
                : 'Key'
              : String(pg.displayNumber || idx + 1);
          return (
            <button
              key={pg.id}
              type="button"
              onClick={() => jumpToPage(idx)}
              className={`shrink-0 w-14 h-16 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all tabular-nums ${
                isCur
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 shadow-sm ring-1 ring-blue-500'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300 hover:border-blue-400'
              }`}
            >
              <span className="font-mono text-xs font-extrabold">{label}</span>
              <span className={`w-2 h-2 rounded-full ${density ? DENSITY_DOT[density.level] : 'bg-slate-300'}`} />
            </button>
          );
        })}
      </div>
      )}

      {/* ── Smart Bulk Paste Modal (Convert pasted chapters/lessons/questions into blocks instantly) ── */}
      {bulkPasteOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBulkPasteOpen(false)}
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-[#0A2558] dark:text-white flex items-center gap-2">
                  <ClipboardPaste className="w-5 h-5 text-emerald-600" />
                  <span>{isAr ? 'اللصق الذكي لنص كامل' : 'Smart Bulk Document Paste'}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {isAr
                    ? 'الصق أي درس أو فصل كامل (فصل سطر فارغ بين كل فقرة). سيكتشف المحرك العناوين والنقاط والأسئلة المرقّمة تلقائياً ويدرجها فوراً!'
                    : 'Paste a full lesson separated by blank lines. Headings, bullets, and numbered questions are detected automatically.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkPasteOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              value={bulkPasteText}
              onChange={(e) => setBulkPasteText(e.target.value)}
              rows={9}
              placeholder={
                isAr
                  ? 'مثال:\n\nالفصل الأول: قوانين الحركة\n\nيتحرك الجسم بسرعة منتظمة عندما تكون محصلة القوى صفراً.\n\n1. احسب التسارع إذا تغيرت السرعة من 0 إلى 20 خلال 4 ثوانٍ؟'
                  : 'Example:\n\nUnit 1: Motion\n\nAn object moves at constant velocity when net force is zero.\n\n1. Calculate acceleration if velocity changes from 0 to 20 in 4s.'
              }
              className="w-full rounded-xl border border-blue-200 dark:border-slate-700 bg-[#F9FBFF] dark:bg-slate-950 p-3 text-xs sm:text-sm leading-relaxed outline-none focus:border-[#0B4CE6] focus:ring-2 focus:ring-[#0B4CE6]/15"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bulkPasteFrameless}
                  onChange={(e) => setBulkPasteFrameless(e.target.checked)}
                  className="accent-blue-700"
                />
                <span>
                  {isAr
                    ? 'كتابة الفقرات مباشرة على الصفحة بدون إطارات'
                    : 'Place paragraphs directly on page without boxes'}
                </span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                  {parseBulkTextToBlocks(bulkPasteText).length}{' '}
                  {isAr ? 'عنصر مكتشف' : 'detected blocks'}
                </span>
                <button
                  type="button"
                  onClick={handleApplyBulkPaste}
                  className="px-4 py-2 rounded-xl bg-[#0B4CE6] hover:bg-[#083AB3] text-white text-xs font-black shadow-sm cursor-pointer"
                >
                  {isAr ? 'إدراج الكل الآن' : 'Insert All Blocks'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
