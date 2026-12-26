import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  EyeOff,
  FileCheck2,
  FileDown,
  FileText,
  ImagePlus,
  LayoutGrid,
  Maximize2,
  Plus,
  Printer,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { A4ExamRenderer } from '../../components/A4PaperRenderer';
import { PresetThumbnail } from '../../components/PresetThumbnail';
import { RichTextEditor } from '../../components/RichTextEditor';
import { useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import { buildExamBarcodeCode } from '../../lib/barcode';
import { exportExamVersionToDocx } from '../../lib/docxExport';
import { exportA4ContainerToPdf } from '../../lib/pdfExport';
import { ACADEMIC_PRESETS, buildTemplateFromPreset } from '../../lib/templatePresets';
import type {
  AcademicPresetKey,
  AnswerLinesMode,
  BorderFrameStyle,
  ExamFolder,
  ExamTemplateConfig,
  HeaderAccentTone,
  HeaderBox,
  HeaderLayoutStyle,
  PageNumberStyle,
  PaperGradingMode,
  Question,
  QuestionNumberStyle,
  SectionDividerStyle,
  StudentField,
  TeacherCustomTemplate,
  WatermarkStyle,
} from '../../types/exam';

type DesignerTab = 'forms' | 'header' | 'paper' | 'security';

export function TemplateDesignerPage({
  exam,
  questions,
  onBack,
  onUpdated,
}: {
  exam: ExamFolder;
  questions: Question[];
  onBack: () => void;
  onUpdated: (exam: ExamFolder) => void;
}) {
  const { user, language, dialect, apiFetch, uploadImage, notify } = useApp();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [activeTab, setActiveTab] = useState<DesignerTab>('forms');
  const [tpl, setTpl] = useState<ExamTemplateConfig>(exam.template);
  const [examLang, setExamLang] = useState<'ar' | 'en'>(exam.language);
  const [presetFilter, setPresetFilter] = useState<'all' | 'ar' | 'en'>('all');
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<
    'all' | 'essentials' | 'classic_official' | 'modern_minimal' | 'booklets_structured'
  >('all');
  const [bookletFilter, setBookletFilter] = useState<'all' | 'in_paper' | 'external_sheet'>('all');
  const [headerLayoutFilter, setHeaderLayoutFilter] = useState<'all' | HeaderLayoutStyle>('all');
  const [presetSearch, setPresetSearch] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const designerPreviewRef = useRef<HTMLDivElement | null>(null);
  const [customTemplates, setCustomTemplates] = useState<TeacherCustomTemplate[]>([]);
  const [customTplName, setCustomTplName] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ templates: TeacherCustomTemplate[] }>('/api/custom-templates')
      .then((res) => {
        if (active) setCustomTemplates(res.templates || []);
      })
      .catch(() => {
        if (active) setCustomTemplates([]);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleSaveAsCustomTemplate = async () => {
    const name = customTplName.trim();
    if (!name) {
      notify(isAr ? 'اكتب اسماً للقالب المخصص أولاً.' : 'Enter a template name first.', 'error');
      return;
    }
    setSavingCustom(true);
    try {
      const res = await apiFetch<{ template: TeacherCustomTemplate }>('/api/custom-templates', {
        method: 'POST',
        body: JSON.stringify({ name, language: examLang, template: tpl }),
      });
      setCustomTemplates((prev) => [res.template, ...prev]);
      setCustomTplName('');
      notify(isAr ? 'تم حفظ القالب في مكتبتك الشخصية للاستخدام في أي امتحان.' : 'Saved custom template!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save custom template failed', 'error');
    } finally {
      setSavingCustom(false);
    }
  };

  const handleDeleteCustomTemplate = async (id: string) => {
    try {
      await apiFetch(`/api/custom-templates/${id}`, { method: 'DELETE' });
      setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
      notify(isAr ? 'تم حذف القالب المخصص.' : 'Custom template deleted.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const applyPreset = (presetKey: AcademicPresetKey) => {
    const built = buildTemplateFromPreset(presetKey, {
      teacherName: user?.fullName || '',
      institution: user?.institution || tpl.institutionName,
      subject: exam.subject,
      gradeLevel: exam.gradeLevel,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
      examTitle: tpl.examTitle || exam.title,
      logoUrl: tpl.logoUrl,
    });
    setExamLang(built.language);
    setTpl(built.template);
    notify(
      isAr ? 'تم تطبيق القالب الأكاديمي الجاهز بنجاح' : 'Academic preset applied',
      'success'
    );
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, 'logo');
      setTpl((p) => ({ ...p, logoUrl: url }));
      notify(isAr ? 'تم رفع شعار المؤسسة' : 'Institution logo uploaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleWatermarkImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, 'logo');
      setTpl((p) => ({ ...p, showWatermark: true, watermarkImageUrl: url }));
      notify(isAr ? 'تم رفع صورة العلامة المائية' : 'Watermark image uploaded', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const examDir: 'rtl' | 'ltr' = examLang === 'en' ? 'ltr' : 'rtl';
  const examIsAr = examLang === 'ar';

  const addHeaderBox = () => {
    const newBox: HeaderBox = {
      id: `hb_${Date.now()}`,
      side: examIsAr ? 'right' : 'left',
      label: examIsAr ? 'بيان جديد' : 'Label',
      value: '',
    };
    setTpl((p) => ({ ...p, headerBoxes: [...p.headerBoxes, newBox] }));
  };

  const addStudentField = (presetLabel?: string) => {
    const isBoxed = presetLabel ? /جلوس|سري|seat|secret/i.test(presetLabel) : false;
    const newField: StudentField = {
      id: `sf_${Date.now()}`,
      label: presetLabel || (examIsAr ? 'حقل جديد' : 'Field'),
      valueMode: isBoxed ? 'blank_boxes' : 'blank_dots',
      width: isBoxed ? 'third' : 'half',
    };
    setTpl((p) => ({ ...p, showStudentBlock: true, studentFields: [...p.studentFields, newField] }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiFetch<{ exam: ExamFolder }>(`/api/exams/${exam.id}`, {
        method: 'PUT',
        body: JSON.stringify({ template: tpl, language: examLang }),
      });
      onUpdated(res.exam);
      notify(isAr ? 'تم حفظ تصميم القالب الرسمي بنجاح' : 'Official template saved', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const draftExam: ExamFolder = {
    ...exam,
    language: examLang,
    template: tpl,
  };

  const gradingMode: PaperGradingMode = tpl.paperGradingMode === 'external_sheet' ? 'external_sheet' : 'in_paper';
  const isExternalSheet = gradingMode === 'external_sheet';

  const filteredPresets = ACADEMIC_PRESETS.filter((p) => {
    if (presetFilter !== 'all' && p.language !== presetFilter) return false;
    if (presetCategoryFilter !== 'all' && p.category !== presetCategoryFilter) return false;
    if (headerLayoutFilter !== 'all' && p.headerLayout && p.headerLayout !== headerLayoutFilter) return false;
    const isExtKey =
      p.paperGradingMode === 'external_sheet' ||
      p.key.startsWith('external_sheet') ||
      p.key === 'crest_framed_external_ltr' ||
      p.descAr.includes('كراسة خارجية') ||
      p.descEn.toLowerCase().includes('external');
    if (bookletFilter === 'external_sheet' && !isExtKey) return false;
    if (bookletFilter === 'in_paper' && isExtKey) return false;
    const q = presetSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.titleAr.toLowerCase().includes(q) ||
      p.titleEn.toLowerCase().includes(q) ||
      p.descAr.toLowerCase().includes(q) ||
      p.descEn.toLowerCase().includes(q)
    );
  });

  const tabs: Array<{ id: DesignerTab; labelFusha: string; labelEg: string; labelEn: string; icon: React.ReactNode }> = [
    { id: 'forms', labelFusha: 'القوالب والنظام', labelEg: 'الفورمات والنظام', labelEn: 'Forms & Mode', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'header', labelFusha: 'الترويسة والطالب', labelEg: 'الترويسة وبيانات الطالب', labelEn: 'Header & Student', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'paper', labelFusha: 'تنسيق الورقة', labelEg: 'تنسيق الورقة A4', labelEn: 'Paper Format', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'security', labelFusha: 'الحماية والتذييل', labelEg: 'الحماية والتذييل', labelEn: 'Security & Footer', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Open Architectural Command Header */}
      <div className="no-print pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <BackIcon className="w-4 h-4" />
            <span>{pickDialect(dialect, 'العودة للمجلد', 'رجوع للمجلد', 'Back to Folder')}</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(dialect, 'مصمم القالب الرسمي للامتحان الورقي A4', 'مصمم ورقة الامتحان الرسمية A4', 'Official A4 Exam Template Designer')}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              {exam.title} ·{' '}
              {isExternalSheet
                ? pickDialect(dialect, 'ورقة أسئلة فقط (كراسة إجابة خارجية)', 'ورقة أسئلة بس (كراسة إجابة منفصلة)', 'Questions-Only (External Answer Sheet)')
                : pickDialect(dialect, 'التصحيح في نفس الورقة', 'التصحيح في نفس الورقة', 'In-Paper Grading')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportingDocx}
            onClick={async () => {
              setExportingDocx(true);
              try {
                await exportExamVersionToDocx(draftExam, null, questions, false);
                notify(isAr ? 'تم تصدير ملف Word (.docx) بدقة عالية بنجاح' : 'Word (.docx) exported', 'success');
              } catch (err) {
                notify(err instanceof Error ? err.message : 'DOCX export failed', 'error');
              } finally {
                setExportingDocx(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-indigo-300 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4" />
            <span>{exportingDocx ? '...' : isAr ? 'تصدير Word (.docx)' : 'Export Word (.docx)'}</span>
          </button>
          <button
            type="button"
            disabled={exportingPdf}
            onClick={async () => {
              setExportingPdf(true);
              try {
                await exportA4ContainerToPdf(designerPreviewRef.current, `${exam.title}_template_preview`, { dpi: 300 });
                notify(isAr ? 'تم تنزيل معاينة A4 بدقة 300 DPI بنجاح' : 'Downloaded 300 DPI A4 PDF', 'success');
              } catch (err) {
                notify(err instanceof Error ? err.message : 'PDF export failed', 'error');
              } finally {
                setExportingPdf(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4" />
            <span>{exportingPdf ? '...' : isAr ? 'PDF (300 DPI)' : 'PDF (300 DPI)'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>{isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const p = user?.preferences;
              if (!p) {
                notify(isAr ? 'لم يتم حفظ تفضيلات افتراضية في الإعدادات بعد' : 'No default preferences saved yet', 'info');
                return;
              }
              setTpl((prev) => ({
                ...prev,
                fontFamily: p.defaultFontFamily || prev.fontFamily,
                fontSizePt: p.defaultFontSizePt || prev.fontSizePt,
                layoutColumns: p.defaultLayoutColumns || prev.layoutColumns,
                answerLinesMode: p.defaultAnswerLinesMode || prev.answerLinesMode,
                headerLayout: p.defaultHeaderLayout || prev.headerLayout,
                paperGradingMode: p.defaultPaperGradingMode || prev.paperGradingMode,
                headerAccentTone: p.defaultHeaderAccentTone || prev.headerAccentTone,
                sectionDividerStyle: p.defaultSectionDividerStyle || prev.sectionDividerStyle,
                questionNumberStyle: p.defaultQuestionNumberStyle || prev.questionNumberStyle,
                pageMarginMm: p.defaultPageMarginMm ?? prev.pageMarginMm,
                borderStyle: p.defaultBorderStyle || prev.borderStyle,
                pageNumberStyle: p.defaultPageNumberStyle || prev.pageNumberStyle,
                institutionName: p.defaultInstitutionName || prev.institutionName,
                logoUrl: p.defaultLogoUrl || prev.logoUrl,
                showWatermark: p.defaultShowWatermark ?? prev.showWatermark,
                footerRight: p.defaultFooterRight ?? prev.footerRight,
                footerCenter: p.defaultFooterCenter ?? prev.footerCenter,
                footerLeft: p.defaultFooterLeft ?? prev.footerLeft,
              }));
              notify(
                isAr
                  ? 'تم تطبيق إعداداتك الافتراضية على هذا الامتحان — اضغط «حفظ القالب» لاعتمادها'
                  : 'Default preferences applied — click Save Template to keep',
                'success'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 hover:bg-amber-100 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'تطبيق إعداداتي الافتراضية' : 'Apply My Defaults'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? '...' : isAr ? 'حفظ القالب' : 'Save Template'}</span>
          </button>
        </div>
      </div>

      {/* Full-Screen Split: Controls + Live A4 Multi-Page Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left/Right Controls Panel */}
        <div className="no-print xl:col-span-6 space-y-4">
          {/* Unified Architectural Tabs & Quick Sheet Controls */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden shadow-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 bg-slate-50/80 dark:bg-slate-950/70">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-3 text-xs font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-900'
                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {tab.icon}
                    <span>{pickDialect(dialect, tab.labelFusha, tab.labelEg, tab.labelEn)}</span>
                  </button>
                );
              })}
            </div>

            {/* Always-Accessible Quick Control Strip */}
            <div className="p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  {pickDialect(dialect, 'التحكم السريع بالورقة A4', 'التحكم السريع في الورقة A4', 'Quick Sheet Controls')}
                </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTpl((p) => ({ ...p, paperGradingMode: 'in_paper' }))}
                  className={`px-2 py-1 rounded-md font-semibold border whitespace-nowrap shrink-0 ${
                    !isExternalSheet
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'تصحيح بالورقة' : 'In-Paper'}
                </button>
                <button
                  type="button"
                  onClick={() => setTpl((p) => ({ ...p, paperGradingMode: 'external_sheet' }))}
                  className={`px-2 py-1 rounded-md font-semibold border whitespace-nowrap shrink-0 ${
                    isExternalSheet
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAr ? 'كراسة خارجية' : 'External Sheet'}
                </button>
                <button
                  type="button"
                  onClick={() => setTpl((p) => ({ ...p, layoutColumns: p.layoutColumns === 2 ? 1 : 2 }))}
                  className={`px-2 py-1 rounded-md font-semibold border whitespace-nowrap shrink-0 ${
                    tpl.layoutColumns === 2
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tpl.layoutColumns === 2 ? (isAr ? 'عمودان' : '2 Cols') : isAr ? 'عمود ١' : '1 Col'}
                </button>
                <button
                  type="button"
                  onClick={() => setExamLang((l) => (l === 'ar' ? 'en' : 'ar'))}
                  className="px-2 py-1 rounded-md font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {examLang === 'en' ? 'LTR' : 'RTL'}
                </button>
                <button
                  type="button"
                  onClick={() => setTpl((p) => ({ ...p, hideMasterCopyBadge: !p.hideMasterCopyBadge }))}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold border whitespace-nowrap shrink-0 ${
                    tpl.hideMasterCopyBadge
                      ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                  title={isAr ? 'إظهار أو إخفاء كلمة النسخة الأساسية دون التأثير على نموذج أ/ب' : 'Toggle Master Copy badge'}
                >
                  <EyeOff className="w-3 h-3" />
                  <span>{tpl.hideMasterCopyBadge ? (isAr ? 'النسخة الأساسية: مخفية' : 'Master Hidden') : isAr ? 'إخفاء النسخة الأساسية' : 'Hide Master'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold border border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>{isAr ? 'تصفح القوالب بالمعاينة' : 'Visual Gallery'}</span>
                </button>
              </div>
            </div>

            {/* Quick Questions-per-Page Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold">
                  {isAr ? 'عدد الأسئلة في كل صفحة:' : 'Questions per page:'}
                </span>
                <span className="tabular-nums font-medium text-blue-700 dark:text-blue-300">
                  {tpl.maxQuestionsPerPage === null
                    ? isAr
                      ? 'تلقائي ذكي'
                      : 'Smart Auto'
                    : isAr
                    ? `${tpl.maxQuestionsPerPage} أسئلة / ورقة`
                    : `${tpl.maxQuestionsPerPage} / page`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setTpl((p) => ({ ...p, maxQuestionsPerPage: null }))}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold border whitespace-nowrap shrink-0 ${
                    tpl.maxQuestionsPerPage === null
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'تلقائي ذكي' : 'Smart Fit'}
                </button>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTpl((p) => ({ ...p, maxQuestionsPerPage: n }))}
                    className={`w-8 py-1 rounded-md text-xs font-bold border tabular-nums whitespace-nowrap shrink-0 ${
                      tpl.maxQuestionsPerPage === n
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Smart Multi-Page Summary */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate font-medium">
                {pickDialect(
                  dialect,
                  'الصفحة ١ فقط: الترويسة وبيانات الطالب · الصفحة الأخيرة فقط: التمنيات والتوقيعات',
                  'الصفحة الأولى بس: الترويسة والبيانات · الأخيرة بس: التمنيات والتوقيعات',
                  'Page 1 Only: Header & Student Box · Last Page Only: Wishes & Signatures'
                )}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className="text-blue-700 dark:text-blue-400 font-semibold hover:underline whitespace-nowrap shrink-0"
              >
                {pickDialect(dialect, 'تخصيص التذييل', 'ظبّط التذييل', 'Customize')}
              </button>
            </div>
            </div>
          </div>

          {/* TAB 1: FORMS LIBRARY & PAPER GRADING MODE */}
          {activeTab === 'forms' && (
            <div className="space-y-4">
              {/* Grading Mode Switcher (In-Paper vs External Sheet) */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
                  <FileCheck2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <h2>{isAr ? 'نظام التصحيح وتوزيع الإجابات بالورقة' : 'Paper Grading & Answer Sheet Mode'}</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setTpl((p) => ({ ...p, paperGradingMode: 'in_paper' }))}
                    className={`p-3 rounded-xl border text-start transition-colors space-y-1 ${
                      !isExternalSheet
                        ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 text-slate-950 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-bold">{isAr ? 'التصحيح في نفس الورقة' : 'In-Paper Grading'}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                      {isAr
                        ? 'تشمل أسطر الإجابة وصناديق الرسم وجدول تجميع الدرجات ومربعات التصحيح.'
                        : 'Includes writing lines, drawing boxes, examiner tally grid, and score boxes.'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTpl((p) => ({ ...p, paperGradingMode: 'external_sheet' }))}
                    className={`p-3 rounded-xl border text-start transition-colors space-y-1 ${
                      isExternalSheet
                        ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 text-slate-950 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-bold">{isAr ? 'كراسة إجابة خارجية / أسئلة فقط' : 'External Answer Booklet'}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                      {isAr
                        ? 'تُخفي تلقائياً أسطر الإجابة الفارغة وجدول الرصد لطباعة ورق الأسئلة المكثف فقط.'
                        : 'Auto-omits blank answer spaces and examiner score grids for clean question-only booklets.'}
                    </div>
                  </button>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 text-xs cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(tpl.hideQuestionMarks)}
                      onChange={(e) => setTpl((p) => ({ ...p, hideQuestionMarks: e.target.checked }))}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>
                      {isAr
                        ? 'إخفاء درجة كل سؤال داخل الورقة (يُترك التوزيع في نموذج الإجابة فقط)'
                        : 'Hide individual question marks on the printed sheet'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(tpl.showBloomLevel)}
                      onChange={(e) => setTpl((p) => ({ ...p, showBloomLevel: e.target.checked }))}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>
                      {isAr
                        ? 'إظهار مستوى بلوم المعرفي بجانب كل سؤال على الورقة (تذكر، فهم، تطبيق...)'
                        : 'Show Bloom cognitive level tag beside each question'}
                    </span>
                  </label>
                </div>
              </div>

              {/* Official Academic Presets Library */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-blue-700 dark:text-blue-400">
                    <Sparkles className="w-4 h-4" />
                    <h2 className="tabular-nums">
                      {isAr
                        ? `مكتبة الفورمات الرسمية (${filteredPresets.length} / ${ACADEMIC_PRESETS.length})`
                        : `Official Form Library (${filteredPresets.length} / ${ACADEMIC_PRESETS.length})`}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGalleryOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>{isAr ? 'معرض القوالب المكبّر' : 'Open Template Gallery'}</span>
                    </button>
                    <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                      {(['all', 'ar', 'en'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setPresetFilter(f)}
                          className={`px-2 py-1 rounded font-semibold whitespace-nowrap shrink-0 ${
                            presetFilter === f ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs' : 'text-slate-500'
                          }`}
                        >
                          {f === 'all' ? (isAr ? 'الكل' : 'All') : f === 'ar' ? (isAr ? 'عربي RTL' : 'Arabic RTL') : 'English LTR'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Booklet Mode Segmented Filter */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-500 me-1">
                    {isAr ? 'نوع الكراسة:' : 'Booklet:'}
                  </span>
                  {(
                    [
                      { id: 'all', ar: 'جميع الأنظمة', en: 'All Modes' },
                      { id: 'in_paper', ar: 'إجابة داخل الورقة', en: 'In-Paper Sheet' },
                      { id: 'external_sheet', ar: 'كراسة إجابة منفصلة (أسئلة فقط)', en: 'Separate Answer Booklet' },
                    ] as const
                  ).map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => setBookletFilter(bm.id)}
                      className={`px-2.5 py-1 rounded border font-semibold whitespace-nowrap shrink-0 ${
                        bookletFilter === bm.id
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? bm.ar : bm.en}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1 text-xs">
                  {(
                    [
                      { id: 'all', ar: 'كل الفئات', en: 'All' },
                      { id: 'essentials', ar: 'الأساسيات الشائعة', en: 'Essentials' },
                      { id: 'classic_official', ar: 'رسمية وكلاسيكية', en: 'Official' },
                      { id: 'modern_minimal', ar: 'عصرية ومبسّطة', en: 'Modern' },
                      { id: 'booklets_structured', ar: 'كراسات وتظليل ومزدوجة', en: 'Booklets & 2-Up' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPresetCategoryFilter(cat.id)}
                      className={`px-2 py-1 rounded border font-semibold whitespace-nowrap shrink-0 ${
                        presetCategoryFilter === cat.id
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? cat.ar : cat.en}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => setPresetSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث في الأشكال الرسمية...' : 'Search official formats...'}
                    className="w-full ps-8 pe-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pe-1">
                  {filteredPresets.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => applyPreset(preset.key)}
                      className="text-start p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors flex items-start gap-2.5"
                    >
                      <PresetThumbnail presetKey={preset.key} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          {isAr ? preset.titleAr : preset.titleEn}
                        </div>
                        <div className="text-xs text-slate-500 leading-snug line-clamp-2">
                          {isAr ? preset.descAr : preset.descEn}
                        </div>
                      </div>
                    </button>
                  ))}
                  {filteredPresets.length === 0 && (
                    <div className="col-span-full py-6 text-center text-xs text-slate-500">
                      {isAr ? 'لا توجد فورمات مطابقة لبحثك.' : 'No matching official forms found.'}
                    </div>
                  )}
                </div>

                {/* Teacher Saved Custom Templates */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <BookmarkPlus className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isAr ? 'قوالبي الخاصة المحفوظة (حفظ وتطبيق سريع)' : 'My Saved Custom Templates'}</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customTplName}
                      onChange={(e) => setCustomTplName(e.target.value)}
                      placeholder={isAr ? 'اسم القالب (مثال: فورم الاختبار النهائي المعتمد)...' : 'Template name...'}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingCustom}
                      onClick={handleSaveAsCustomTemplate}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold shrink-0 whitespace-nowrap"
                    >
                      {savingCustom ? '...' : isAr ? 'حفظ كقالب خاص' : 'Save Custom'}
                    </button>
                  </div>
                  {customTemplates.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {customTemplates.map((ct) => (
                        <div
                          key={ct.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setExamLang(ct.language);
                              setTpl(JSON.parse(JSON.stringify(ct.template)));
                              notify(isAr ? `تم تطبيق «${ct.name}»` : `Applied "${ct.name}"`, 'success');
                            }}
                            className="flex items-center gap-2 text-start flex-1 min-w-0"
                          >
                            <PresetThumbnail templateOverride={ct.template} languageOverride={ct.language} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{ct.name}</div>
                              <div className="text-xs text-slate-500">
                                {ct.language === 'en' ? 'LTR' : 'RTL'} · {isAr ? 'اضغط للتطبيق' : 'Click to apply'}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomTemplate(ct.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                            title={isAr ? 'حذف' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HEADER DESIGN, ACCENT TONE, LOGO & STUDENT BOXES */}
          {activeTab === 'header' && (
            <div className="space-y-4">
              {/* Basic Identity & Logo */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-sm font-bold">{isAr ? 'هوية الترويسة والشعار والنمط البصري' : 'Header Style, Accent Tone & Identity'}</h2>

                <div className="space-y-3 text-xs">
                  <label className="space-y-1 block">
                    <span className="font-semibold">{isAr ? 'اتجاه ورقة الامتحان' : 'Paper Direction'}</span>
                    <select
                      value={examLang}
                      onChange={(e) => setExamLang(e.target.value === 'en' ? 'en' : 'ar')}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="ar">العربية (RTL)</option>
                      <option value="en">English (LTR)</option>
                    </select>
                  </label>

                  {/* Visual Header Layout Gallery */}
                  <div className="space-y-1.5">
                    <span className="font-semibold block">
                      {isAr ? 'اختر شكل الترويسة بالضغط المباشر' : 'Visual Header Layout Picker'}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'three_column', ar: 'ثلاثية الأعمدة', en: '3-Column', diagram: '3col' },
                          { id: 'boxed_table', ar: 'جدول مؤطر', en: 'Boxed Grid', diagram: 'boxed' },
                          { id: 'banner_top', ar: 'شريط داكن', en: 'Dark Banner', diagram: 'banner' },
                          { id: 'split_emblem', ar: 'شعار متقابل', en: 'Split Emblem', diagram: 'split' },
                          { id: 'sidebar_stripe', ar: 'شريط جانبي', en: 'Sidebar Stripe', diagram: 'sidebar' },
                          { id: 'oxford_ledger', ar: 'سجل أكاديمي', en: 'Ledger', diagram: 'ledger' },
                          { id: 'crest_centered_framed', ar: 'شعار مؤطّر', en: 'Framed Crest', diagram: 'crest' },
                          { id: 'dual_corner_cards', ar: 'بطاقتان', en: 'Dual Cards', diagram: 'dual' },
                          { id: 'certificate_ribbon_bar', ar: 'شريط شهادات', en: 'Ribbon Bar', diagram: 'ribbon' },
                          { id: 'schedule_grid_header', ar: 'شبكة جدولية', en: 'Schedule Grid', diagram: 'schedule' },
                          { id: 'compact_two_up_bar', ar: 'شريط مدمج', en: 'Compact Bar', diagram: 'compact' },
                          { id: 'minimal_academic', ar: 'رأس مبسّط', en: 'Minimal Header', diagram: 'minimal' },
                          { id: 'ministry_crest_ledger', ar: 'سجل رسمي متكامل', en: 'Official Ledger', diagram: 'ministry_crest' },
                          { id: 'university_senate', ar: 'مجلس جامعي مزدوج', en: 'University Senate', diagram: 'senate' },
                          { id: 'bilingual_split_bar', ar: 'شريط ثنائي متقابل', en: 'Bilingual Split', diagram: 'bilingual' },
                          { id: 'clean_rubric_grid', ar: 'شبكة تقييم نظيفة', en: 'Rubric Scorecard', diagram: 'rubric' },
                          { id: 'sovereign_crest_bar', ar: 'الترويسة السيادية المبتكرة', en: 'Sovereign Dossier', diagram: 'sovereign' },
                          { id: 'cambridge_editorial', ar: 'كامبريدج التحريري', en: 'Cambridge Editorial', diagram: 'cambridge' },
                          { id: 'arabic_ministry_royal', ar: 'الملكية العربية المذهّبة', en: 'Royal Arabic', diagram: 'royal_ar' },
                          { id: 'stem_lab_blueprint', ar: 'مخطط المختبر STEM', en: 'STEM Blueprint', diagram: 'stem_bp' },
                          { id: 'bilingual_dual_crest', ar: 'الشعار المزدوج AR/EN', en: 'Bilingual Dual', diagram: 'dual_crest' },
                        ] as const
                      ).map((hl) => {
                        const selected = (tpl.headerLayout || 'three_column') === hl.id;
                        return (
                          <button
                            key={hl.id}
                            type="button"
                            onClick={() => setTpl((p) => ({ ...p, headerLayout: hl.id as HeaderLayoutStyle }))}
                            className={`p-2 rounded-lg border text-start transition-colors space-y-1.5 ${
                              selected
                                ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-700'
                                : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                            }`}
                          >
                            {/* Micro Header Diagram */}
                            <div className="h-7 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 p-1 flex flex-col justify-center overflow-hidden">
                              {hl.diagram === '3col' && (
                                <div className="grid grid-cols-3 gap-0.5 items-center">
                                  <div className="space-y-0.5"><div className="h-1 bg-slate-400 rounded-xs" /><div className="h-1 bg-slate-300 rounded-xs w-4/5" /></div>
                                  <div className="h-3.5 w-3.5 mx-auto rounded-full border border-slate-700 bg-slate-100" />
                                  <div className="space-y-0.5"><div className="h-1 bg-slate-400 rounded-xs" /><div className="h-1 bg-slate-300 rounded-xs w-4/5" /></div>
                                </div>
                              )}
                              {hl.diagram === 'boxed' && (
                                <div className="grid grid-cols-3 border border-slate-700 h-full">
                                  <div className="border-e border-slate-500 bg-slate-100" />
                                  <div className="border-e border-slate-500" />
                                  <div className="bg-slate-100" />
                                </div>
                              )}
                              {hl.diagram === 'banner' && (
                                <div className="space-y-0.5">
                                  <div className="h-2.5 bg-slate-900 rounded-xs" />
                                  <div className="h-1 bg-slate-300 w-3/4 mx-auto" />
                                </div>
                              )}
                              {hl.diagram === 'split' && (
                                <div className="flex items-center justify-between px-0.5">
                                  <div className="h-3 w-3 rounded-full bg-slate-700" />
                                  <div className="h-1.5 w-8 bg-slate-800 rounded-xs" />
                                  <div className="h-3 w-3 border border-slate-700" />
                                </div>
                              )}
                              {hl.diagram === 'sidebar' && (
                                <div className="flex h-full gap-1 items-center">
                                  <div className="w-2 h-full bg-slate-900 rounded-xs" />
                                  <div className="flex-1 space-y-0.5"><div className="h-1.5 bg-slate-700 w-4/5" /><div className="h-1 bg-slate-300 w-3/5" /></div>
                                </div>
                              )}
                              {hl.diagram === 'ledger' && (
                                <div className="space-y-0.5">
                                  <div className="h-1 bg-slate-800 w-1/2 mx-auto" />
                                  <div className="border-t border-dotted border-slate-500 pt-0.5 flex justify-between">
                                    <span className="h-1 w-4 bg-slate-400" /><span className="h-1 w-4 bg-slate-400" />
                                  </div>
                                </div>
                              )}
                              {hl.diagram === 'crest' && (
                                <div className="border border-slate-700 h-full flex flex-col items-center justify-center gap-0.5">
                                  <div className="h-2 w-2 rounded-full bg-slate-800" />
                                  <div className="h-1 w-8 bg-slate-700" />
                                </div>
                              )}
                              {hl.diagram === 'dual' && (
                                <div className="grid grid-cols-2 gap-1 h-full">
                                  <div className="border border-slate-600 rounded-xs" />
                                  <div className="border border-slate-600 rounded-xs" />
                                </div>
                              )}
                              {hl.diagram === 'ribbon' && (
                                <div className="space-y-0.5">
                                  <div className="h-1.5 bg-blue-900" />
                                  <div className="h-1 bg-slate-300 w-2/3 mx-auto" />
                                  <div className="h-0.5 bg-blue-900" />
                                </div>
                              )}
                              {hl.diagram === 'schedule' && (
                                <div className="grid grid-cols-2 grid-rows-2 gap-px bg-slate-400 p-px h-full">
                                  <div className="bg-white" /><div className="bg-white" /><div className="bg-white" /><div className="bg-white" />
                                </div>
                              )}
                              {hl.diagram === 'compact' && (
                                <div className="h-2 bg-slate-200 border border-slate-500 rounded-xs my-auto" />
                              )}
                              {hl.diagram === 'minimal' && (
                                <div className="flex justify-between items-center border-b border-slate-600 pb-0.5">
                                  <div className="h-1.5 w-6 bg-slate-700" /><div className="h-1.5 w-4 bg-slate-400" />
                                </div>
                              )}
                              {hl.diagram === 'ministry_crest' && (
                                <div className="border border-slate-700 h-full flex flex-col justify-between p-0.5">
                                  <div className="flex justify-between items-center">
                                    <span className="h-1 w-5 bg-slate-700" /><span className="h-2 w-2 rounded-full border border-slate-800" /><span className="h-1 w-5 bg-slate-700" />
                                  </div>
                                  <div className="h-1 bg-slate-300 w-full" />
                                </div>
                              )}
                              {hl.diagram === 'senate' && (
                                <div className="border-y-2 border-slate-800 h-full flex flex-col justify-center items-center gap-0.5">
                                  <div className="h-1 w-10 bg-slate-800" />
                                  <div className="h-1 w-6 bg-slate-400" />
                                </div>
                              )}
                              {hl.diagram === 'bilingual' && (
                                <div className="h-full flex flex-col justify-between">
                                  <div className="h-2 bg-slate-900 flex justify-between items-center px-1"><span className="h-0.5 w-3 bg-white" /><span className="h-0.5 w-3 bg-white" /></div>
                                  <div className="h-1.5 bg-slate-200 border border-slate-400" />
                                </div>
                              )}
                              {hl.diagram === 'rubric' && (
                                <div className="grid grid-cols-4 gap-0.5 h-full items-center">
                                  <div className="col-span-3 space-y-0.5"><div className="h-1.5 bg-slate-800 w-4/5" /><div className="h-1 bg-slate-300 w-3/5" /></div>
                                  <div className="h-full border border-slate-600 bg-slate-100" />
                                </div>
                              )}
                              {hl.diagram === 'sovereign' && (
                                <div className="border border-slate-800 h-full flex flex-col justify-between overflow-hidden">
                                  <div className="h-1.5 bg-blue-950 flex items-center justify-between px-0.5">
                                    <span className="h-0.5 w-4 bg-white/80" /><span className="h-0.5 w-2 bg-white/80" />
                                  </div>
                                  <div className="flex items-center justify-between px-0.5 gap-0.5">
                                    <span className="h-1 w-6 bg-slate-900" /><span className="h-1.5 w-3 border border-slate-500 bg-slate-100" />
                                  </div>
                                  <div className="h-[2px] border-t border-slate-300 bg-slate-100" />
                                </div>
                              )}
                              {hl.diagram === 'cambridge' && (
                                <div className="h-full flex flex-col justify-between p-0.5">
                                  <div className="h-[2px] bg-slate-900 w-full" />
                                  <div className="flex justify-between items-center">
                                    <span className="h-1.5 w-8 bg-slate-800" /><span className="h-2 w-2 rounded-full bg-slate-300" />
                                  </div>
                                  <div className="h-px bg-slate-400 w-full" />
                                </div>
                              )}
                              {hl.diagram === 'royal_ar' && (
                                <div className="h-full border border-amber-700 bg-amber-50/40 flex flex-col justify-center items-center gap-0.5">
                                  <div className="h-1 w-8 bg-amber-800" />
                                  <div className="h-0.5 w-10 bg-emerald-800" />
                                </div>
                              )}
                              {hl.diagram === 'stem_bp' && (
                                <div className="h-full border border-cyan-700 bg-cyan-50/50 grid grid-cols-3 gap-0.5 p-0.5">
                                  <div className="col-span-2 bg-cyan-900/20" /><div className="border border-cyan-800" />
                                </div>
                              )}
                              {hl.diagram === 'dual_crest' && (
                                <div className="h-full border border-slate-700 flex items-center justify-between px-1">
                                  <span className="h-2.5 w-2.5 rounded-full border border-slate-700" />
                                  <span className="h-1.5 w-8 bg-slate-800" />
                                  <span className="h-2.5 w-2.5 rounded-full border border-slate-700" />
                                </div>
                              )}
                            </div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {isAr ? hl.ar : hl.en}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Header Accent Tone */}
                <div className="space-y-1.5 text-xs">
                  <span className="font-medium block">{isAr ? 'درجة اللون الأكاديمي للترويسة والجدول' : 'Header & Accent Print Tone'}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'classic_ink', ar: 'حبر أسود رسمي', en: 'Classic Ink', swatch: 'bg-slate-900' },
                        { id: 'navy_academic', ar: 'كحلي جامعي', en: 'Navy Academic', swatch: 'bg-blue-950' },
                        { id: 'emerald_heritage', ar: 'أخضر تراثي', en: 'Emerald Heritage', swatch: 'bg-emerald-950' },
                      ] as const
                    ).map((tone) => (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => setTpl((p) => ({ ...p, headerAccentTone: tone.id as HeaderAccentTone }))}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-start transition-colors ${
                          (tpl.headerAccentTone || 'classic_ink') === tone.id
                            ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 font-bold text-slate-950 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${tone.swatch}`} />
                        <span className="truncate">{isAr ? tone.ar : tone.en}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between gap-2 font-semibold cursor-pointer">
                      <span>{isAr ? 'اسم المؤسسة / الجهة التعليمية' : 'Institution Name'}</span>
                      <input
                        type="checkbox"
                        checked={tpl.showInstitutionName !== false}
                        onChange={(e) => setTpl((p) => ({ ...p, showInstitutionName: e.target.checked }))}
                        className="w-3.5 h-3.5 accent-blue-700"
                      />
                    </label>
                    <input
                      type="text"
                      dir={examDir}
                      disabled={tpl.showInstitutionName === false}
                      value={tpl.institutionName}
                      onChange={(e) => setTpl((p) => ({ ...p, institutionName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between gap-2 font-semibold cursor-pointer">
                      <span>{isAr ? 'عنوان الامتحان الرسمي' : 'Official Exam Title'}</span>
                      <input
                        type="checkbox"
                        checked={tpl.showExamTitle !== false}
                        onChange={(e) => setTpl((p) => ({ ...p, showExamTitle: e.target.checked }))}
                        className="w-3.5 h-3.5 accent-blue-700"
                      />
                    </label>
                    <input
                      type="text"
                      dir={examDir}
                      disabled={tpl.showExamTitle === false}
                      value={tpl.examTitle}
                      onChange={(e) => setTpl((p) => ({ ...p, examTitle: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-end">
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between gap-2 font-semibold cursor-pointer">
                      <span>{isAr ? 'وسم السرية / سطر الترويسة الفرعي' : 'Confidentiality / Subtitle Line'}</span>
                      <input
                        type="checkbox"
                        checked={tpl.showConfidentialityLabel !== false}
                        onChange={(e) => setTpl((p) => ({ ...p, showConfidentialityLabel: e.target.checked }))}
                        className="w-3.5 h-3.5 accent-blue-700"
                      />
                    </label>
                    <input
                      type="text"
                      dir={examDir}
                      disabled={tpl.showConfidentialityLabel === false}
                      value={tpl.confidentialityLabel}
                      onChange={(e) => setTpl((p) => ({ ...p, confidentialityLabel: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-50"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpl.showVersionBadge !== false}
                        onChange={(e) => setTpl((p) => ({ ...p, showVersionBadge: e.target.checked }))}
                        className="w-3.5 h-3.5 accent-blue-700"
                      />
                      <span>{isAr ? 'إظهار شارة النموذج (أ/ب أو النسخة الأساسية)' : 'Show Form / Version Badge'}</span>
                    </label>

                    {tpl.showVersionBadge !== false && (
                      <div className="ps-5 space-y-2 border-s-2 border-slate-200 dark:border-slate-700">
                        <label className="flex items-center gap-2 font-medium cursor-pointer text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={Boolean(tpl.hideMasterCopyBadge)}
                            onChange={(e) => setTpl((p) => ({ ...p, hideMasterCopyBadge: e.target.checked }))}
                            className="w-3.5 h-3.5 accent-amber-600"
                          />
                          <span>
                            {isAr
                              ? 'إخفاء عبارة «النسخة الأساسية» على النسخة الأصلية (تظهر نماذج أ / ب فقط)'
                              : 'Hide "Master Copy" label on master sheet (keep Form A/B)'}
                          </span>
                        </label>
                        {!tpl.hideMasterCopyBadge && (
                          <input
                            type="text"
                            dir={examDir}
                            value={tpl.customMasterBadgeText || ''}
                            onChange={(e) => setTpl((p) => ({ ...p, customMasterBadgeText: e.target.value }))}
                            placeholder={
                              examIsAr
                                ? 'نص بديل اختياري لشارة النسخة (مثال: اختبار الفصل الأول)...'
                                : 'Optional custom master badge text...'
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {tpl.logoUrl && (
                          <img
                            src={tpl.logoUrl}
                            alt="Logo"
                            className="h-9 w-9 object-contain rounded border border-slate-200 bg-white p-0.5"
                          />
                        )}
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{isAr ? (tpl.logoUrl ? 'تغيير الشعار' : 'رفع الشعار') : 'Upload Logo'}</span>
                          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoUpload} />
                        </label>
                      </div>
                      {tpl.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setTpl((p) => ({ ...p, logoUrl: '' }))}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حذف الشعار' : 'Remove'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Header Boxes */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold">{isAr ? 'مربعات الترويسة المرنة' : 'Flexible Header Boxes'}</h2>
                    <p className="text-xs text-slate-500">
                      {isAr ? 'أضف أو عدّل أي مربع (المادة، الزمن، المعلم، الشعبة...)' : 'Add or remove any header metadata box freely.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addHeaderBox}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة خانة' : 'Add Box'}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {tpl.headerBoxes.map((box) => (
                    <div key={box.id} className="grid grid-cols-12 gap-2 items-center">
                      <select
                        value={box.side}
                        onChange={(e) =>
                          setTpl((p) => ({
                            ...p,
                            headerBoxes: p.headerBoxes.map((b) =>
                              b.id === box.id ? { ...b, side: e.target.value as HeaderBox['side'] } : b
                            ),
                          }))
                        }
                        className="col-span-3 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="right">{isAr ? 'يمين' : 'Right'}</option>
                        <option value="center">{isAr ? 'وسط' : 'Center'}</option>
                        <option value="left">{isAr ? 'يسار' : 'Left'}</option>
                      </select>
                      <input
                        type="text"
                        dir={examDir}
                        value={box.label}
                        onChange={(e) =>
                          setTpl((p) => ({
                            ...p,
                            headerBoxes: p.headerBoxes.map((b) => (b.id === box.id ? { ...b, label: e.target.value } : b)),
                          }))
                        }
                        placeholder={examIsAr ? 'العنوان' : 'Label'}
                        className="col-span-4 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        dir={examDir}
                        value={box.value}
                        onChange={(e) =>
                          setTpl((p) => ({
                            ...p,
                            headerBoxes: p.headerBoxes.map((b) => (b.id === box.id ? { ...b, value: e.target.value } : b)),
                          }))
                        }
                        placeholder={examIsAr ? 'القيمة' : 'Value'}
                        className="col-span-4 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setTpl((p) => ({ ...p, headerBoxes: p.headerBoxes.filter((b) => b.id !== box.id) }))
                        }
                        className="col-span-1 p-1 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Student Data Fields + Seat Box Controls */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tpl.showStudentBlock}
                      onChange={(e) => setTpl((p) => ({ ...p, showStudentBlock: e.target.checked }))}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'ترويسة بيانات الطالب وأرقام الجلوس' : 'Student Info & Seat Number Boxes'}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => addStudentField()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إضافة خانة' : 'Add Field'}</span>
                  </button>
                </div>

                {tpl.showStudentBlock && (
                  <>
                    <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                      <label className="space-y-1">
                        <span className="font-semibold">{isAr ? 'حجم مربعات رقم الجلوس' : 'Seat Box Size'}</span>
                        <select
                          value={tpl.studentBoxSize || 'large'}
                          onChange={(e) =>
                            setTpl((p) => ({
                              ...p,
                              studentBoxSize: e.target.value === 'standard' ? 'standard' : 'large',
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="large">{isAr ? 'كبير مريح للكتابة (مربعات متصلة)' : 'Large Writable (Connected Strip)'}</option>
                          <option value="standard">{isAr ? 'متوسط قياسي (مربعات متصلة)' : 'Standard Compact (Connected Strip)'}</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">{isAr ? 'عدد خانات / مربعات الجلوس' : 'Digit Box Count'}</span>
                        <select
                          value={String(tpl.studentBoxCount ?? 6)}
                          onChange={(e) => setTpl((p) => ({ ...p, studentBoxCount: Number(e.target.value) }))}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                        >
                          {[4, 5, 6, 7, 8].map((n) => (
                            <option key={n} value={String(n)}>
                              {isAr ? `${n} مربعات واضحة` : `${n} Digit Boxes`}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(examIsAr
                        ? ['اسم الطالب', 'رقم الجلوس', 'الرقم السري', 'الشعبة', 'القاعة', 'التاريخ']
                        : ['Student Name', 'Seat No.', 'Secret No.', 'Section', 'Hall', 'Date']
                      ).map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => addStudentField(suggestion)}
                          className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          + {suggestion}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      {tpl.studentFields.map((field) => (
                        <div key={field.id} className="grid grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            dir={examDir}
                            value={field.label}
                            onChange={(e) =>
                              setTpl((p) => ({
                                ...p,
                                studentFields: p.studentFields.map((f) =>
                                  f.id === field.id ? { ...f, label: e.target.value } : f
                                ),
                              }))
                            }
                            className="col-span-5 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <select
                            value={field.valueMode}
                            onChange={(e) =>
                              setTpl((p) => ({
                                ...p,
                                studentFields: p.studentFields.map((f) =>
                                  f.id === field.id
                                    ? { ...f, valueMode: e.target.value as StudentField['valueMode'] }
                                    : f
                                ),
                              }))
                            }
                            className="col-span-4 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="blank_dots">{isAr ? 'نقاط فارغة' : 'Dotted Line'}</option>
                            <option value="blank_boxes">{isAr ? 'مربعات أرقام كبيرة' : 'Digit Boxes'}</option>
                            <option value="prefilled">{isAr ? 'قيمة مكتوبة' : 'Prefilled'}</option>
                          </select>
                          <select
                            value={field.width}
                            onChange={(e) =>
                              setTpl((p) => ({
                                ...p,
                                studentFields: p.studentFields.map((f) =>
                                  f.id === field.id ? { ...f, width: e.target.value as StudentField['width'] } : f
                                ),
                              }))
                            }
                            className="col-span-2 px-1.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="half">1/2</option>
                            <option value="third">1/3</option>
                            <option value="full">1/1</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setTpl((p) => ({
                                ...p,
                                studentFields: p.studentFields.filter((f) => f.id !== field.id),
                              }))
                            }
                            className="col-span-1 p-1 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PAPER FORMATTING, SECTION DIVIDERS, ANSWER LINES & INSTRUCTIONS */}
          {activeTab === 'paper' && (
            <div className="space-y-4">
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-sm font-bold">{isAr ? 'الإطار والأعمدة والخطوط وفواصل الأقسام' : 'Frames, Columns, Section Dividers & Grading'}</h2>

                {/* Visual Border Frame Gallery (All 18 Printable Frames) */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إطار الورقة الرسمي (١٨ إطاراً بالمعاينة المباشرة)' : 'Official Paper Border Frame (18 Visual Frames)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pe-1">
                    {(
                      [
                        { id: 'classic_double', ar: 'مزدوج كلاسيكي', en: 'Classic Double', frameCls: 'border-2 border-slate-900 ring-1 ring-slate-700 ring-offset-1' },
                        { id: 'academic_single', ar: 'أكاديمي مفرد', en: 'Academic Single', frameCls: 'border border-slate-800' },
                        { id: 'engraved_double', ar: 'منقوش مزدوج', en: 'Engraved Double', frameCls: 'border-[3px] border-double border-slate-900' },
                        { id: 'inner_hairline_box', ar: 'صندوق داخلي دقيق', en: 'Inner Hairline', frameCls: 'border border-slate-700 outline outline-1 outline-slate-400 -outline-offset-4' },
                        { id: 'editorial_rule_sides', ar: 'خطوط تحرير جانبية', en: 'Editorial Sides', frameCls: 'border-x-2 border-slate-800' },
                        { id: 'side_accent_bar', ar: 'شريط جانبي طولي', en: 'Side Accent Bar', frameCls: 'border border-slate-300 relative' },
                        { id: 'harvard_classic_inset', ar: 'جامعي مزدوج', en: 'University Inset', frameCls: 'border-2 border-slate-900 outline outline-1 outline-slate-500 -outline-offset-4' },
                        { id: 'minimal_footer_rule', ar: 'خط ختامي نظيف', en: 'Footer Rule', frameCls: 'border-b-2 border-slate-900' },
                        { id: 'ornate_official', ar: 'رسمي مزخرف', en: 'Ornate Official', frameCls: 'border-2 border-dashed border-slate-800' },
                        { id: 'royal_double_box', ar: 'الشهادات المزدوج', en: 'Royal Double Box', frameCls: 'border-[3px] border-double border-slate-950' },
                        { id: 'ribbon_frame', ar: 'شريطي مزدوج', en: 'Ribbon Frame', frameCls: 'border-y-2 border-x border-slate-900' },
                        { id: 'corner_brackets', ar: 'أقواس زوايا', en: 'Corner Brackets', frameCls: 'border border-dotted border-slate-500' },
                        { id: 'header_rule_double', ar: 'علوي مزدوج', en: 'Double Top Rule', frameCls: 'border-t-[3px] border-double border-slate-900' },
                        { id: 'dotted_worksheet', ar: 'منقط أوراق عمل', en: 'Dotted Worksheet', frameCls: 'border border-dashed border-slate-700 rounded-md' },
                        { id: 'shadow_official', ar: 'ظل طباعي رسمي', en: 'Crisp Shadow', frameCls: 'border border-slate-900 shadow-[2px_2px_0_#0f172a]' },
                        { id: 'top_bottom_accent', ar: 'علوي وسفلي فقط', en: 'Top & Bottom', frameCls: 'border-y-2 border-slate-900' },
                        { id: 'modern_corner', ar: 'حديث بزوايا', en: 'Modern Corner', frameCls: 'border-2 border-slate-700 rounded-md' },
                        { id: 'minimal_none', ar: 'بدون إطار', en: 'Borderless', frameCls: 'border border-slate-200 border-dashed' },
                      ] as const
                    ).map((b) => {
                      const active = tpl.borderStyle === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setTpl((p) => ({ ...p, borderStyle: b.id as BorderFrameStyle }))}
                          className={`p-2 rounded-lg border text-start transition-colors flex items-center gap-2 ${
                            active
                              ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-700'
                              : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                          }`}
                        >
                          <div className="w-6 h-8 bg-white p-0.5 shrink-0 flex items-center justify-center">
                            <div className={`w-full h-full bg-white ${b.frameCls} flex items-center justify-center overflow-hidden`}>
                              {b.id === 'side_accent_bar' ? (
                                <div className="w-full h-full flex">
                                  <span className="w-1 h-full bg-slate-900 shrink-0" />
                                  <span className="flex-1" />
                                </div>
                              ) : (
                                <div className="w-3 space-y-0.5">
                                  <div className="h-0.5 bg-slate-400" />
                                  <div className="h-0.5 bg-slate-300 w-2/3" />
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">
                            {isAr ? b.ar : b.en}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">

                  <label className="space-y-1">
                    <span>{isAr ? 'نمط فواصل الأقسام الرئيسية' : 'Section Divider Style'}</span>
                    <select
                      value={tpl.sectionDividerStyle || 'underline'}
                      onChange={(e) => setTpl((p) => ({ ...p, sectionDividerStyle: e.target.value as SectionDividerStyle }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="underline">{isAr ? 'خط أكاديمي سفلي' : 'Classic Underline'}</option>
                      <option value="band">{isAr ? 'شريط مظلّل كامل العرض' : 'Shaded Header Band'}</option>
                      <option value="boxed">{isAr ? 'إطار مستطيل مستقل للقسم' : 'Boxed Section Card'}</option>
                      <option value="minimal">{isAr ? 'فاصل مبسّط هادئ' : 'Minimal Clean'}</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'نظام أعمدة الأسئلة' : 'Question Columns'}</span>
                    <select
                      value={String(tpl.layoutColumns || 1)}
                      onChange={(e) => setTpl((p) => ({ ...p, layoutColumns: e.target.value === '2' ? 2 : 1 }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="1">{isAr ? 'عمود واحد (القياسي)' : 'Single Column (Standard)'}</option>
                      <option value="2">{isAr ? 'عمودان (توفير الورق للاختياري)' : 'Two Columns (Compact MCQ)'}</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'ترقيم الأسئلة' : 'Question Numbering'}</span>
                    <select
                      value={tpl.questionNumberStyle || 's_colon'}
                      onChange={(e) => setTpl((p) => ({ ...p, questionNumberStyle: e.target.value as QuestionNumberStyle }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="s_colon">{isAr ? 'س1: / Q1.' : 'Q1. / س1:'}</option>
                      <option value="q_dot">{isAr ? 'س (1): / Q1.' : 'Q1. / س (1):'}</option>
                      <option value="paren">(1) (2) (3)</option>
                      <option value="dot">1. 2. 3.</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'شكل ترقيم الصفحات' : 'Page Number Style'}</span>
                    <select
                      value={tpl.pageNumberStyle}
                      onChange={(e) => setTpl((p) => ({ ...p, pageNumberStyle: e.target.value as PageNumberStyle }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="arabic_of">{isAr ? 'صفحة 1 من 3' : 'Arabic: صفحة 1 من 3'}</option>
                      <option value="english_of">Page 1 of 3</option>
                      <option value="dashes">- 1 -</option>
                      <option value="parentheses">(1)</option>
                      <option value="simple">1 / 3</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'الخط الطباعي وحجمه' : 'Paper Font & Size'}</span>
                    <div className="flex gap-1.5">
                      <select
                        value={tpl.fontFamily}
                        onChange={(e) =>
                          setTpl((p) => ({ ...p, fontFamily: e.target.value as ExamTemplateConfig['fontFamily'] }))
                        }
                        className="flex-1 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="ibm_plex">IBM Plex</option>
                        <option value="amiri">Amiri نسخ</option>
                        <option value="plus_jakarta">Plus Jakarta</option>
                      </select>
                      <select
                        value={String(tpl.fontSizePt || 14)}
                        onChange={(e) => setTpl((p) => ({ ...p, fontSizePt: Number(e.target.value) }))}
                        className="w-20 px-1.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      >
                        {[9, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 18, 20].map((pt) => (
                          <option key={pt} value={String(pt)}>
                            {pt}pt
                          </option>
                        ))}
                      </select>
                    </div>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'توزيع الأسئلة بالصفحة' : 'Questions per Page'}</span>
                    <select
                      value={tpl.maxQuestionsPerPage === null ? 'auto' : String(tpl.maxQuestionsPerPage)}
                      onChange={(e) =>
                        setTpl((p) => ({
                          ...p,
                          maxQuestionsPerPage: e.target.value === 'auto' ? null : Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="auto">{isAr ? 'تلقائي ذكي حسب ارتفاع السؤال' : 'Smart Automatic'}</option>
                      <option value="1">{isAr ? 'سؤال واحد في كل صفحة' : '1 question per page'}</option>
                      <option value="2">{isAr ? 'سؤالان في كل صفحة' : '2 questions per page'}</option>
                      <option value="3">{isAr ? '3 أسئلة في كل صفحة' : '3 questions per page'}</option>
                      <option value="4">{isAr ? '4 أسئلة في كل صفحة' : '4 questions per page'}</option>
                      <option value="5">{isAr ? '5 أسئلة في كل صفحة' : '5 questions per page'}</option>
                      <option value="6">{isAr ? '6 أسئلة في كل صفحة' : '6 questions per page'}</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'هوامش الورقة A4' : 'A4 Page Margins'}</span>
                    <select
                      value={tpl.pageMarginMm || 'normal'}
                      onChange={(e) =>
                        setTpl((p) => ({ ...p, pageMarginMm: e.target.value as 'narrow' | 'normal' | 'wide' }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="narrow">{isAr ? 'ضيقة (7 مم)' : 'Narrow (7 mm)'}</option>
                      <option value="normal">{isAr ? 'قياسية (10 مم)' : 'Standard (10 mm)'}</option>
                      <option value="wide">{isAr ? 'واسعة (14 مم)' : 'Wide (14 mm)'}</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'حجم الأشكال الهندسية بالورقة' : 'Geometry Figure Print Size'}</span>
                    <select
                      value={tpl.geometryPrintSize || 'medium'}
                      onChange={(e) =>
                        setTpl((p) => ({ ...p, geometryPrintSize: e.target.value as 'compact' | 'medium' | 'wide' }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="compact">{isAr ? 'مدمج (230px)' : 'Compact (230px)'}</option>
                      <option value="medium">{isAr ? 'متوسط (300px)' : 'Medium (300px)'}</option>
                      <option value="wide">{isAr ? 'عريض (390px)' : 'Wide (390px)'}</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span>{isAr ? 'نمط مساحات الإجابة بالورقة' : 'In-Sheet Answer Workspace'}</span>
                    <select
                      disabled={isExternalSheet}
                      value={tpl.answerLinesMode || 'default'}
                      onChange={(e) => setTpl((p) => ({ ...p, answerLinesMode: e.target.value as AnswerLinesMode }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-50"
                    >
                      <option value="default">{isAr ? 'تلقائي حسب كل سؤال' : 'Per-Question Default'}</option>
                      <option value="generous_lined">{isAr ? 'أسطر مسطّرة تلقائية (كراسة إجابة)' : 'Ruled Writing Lines'}</option>
                      <option value="grid_graph">{isAr ? 'شبكة رسم بياني (امتحان عملي)' : 'Millimeter Graph Grid'}</option>
                      <option value="rubric_table">{isAr ? 'جدول معايير تقييم (شفوي/أداء)' : 'Scoring Rubric Table'}</option>
                    </select>
                  </label>
                </div>

                {isExternalSheet && (
                  <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    {isAr
                      ? 'وضع «كراسة إجابة خارجية» مفعّل حالياً: يتم إخفاء أسطر الإجابة الفارغة وجدول تجميع الدرجات تلقائياً.'
                      : 'External Answer Booklet mode is active: blank answer spaces and examiner score tally grids are auto-hidden.'}
                  </div>
                )}

                {/* Examiner Marks Grid & Placement */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={isExternalSheet}
                        checked={!isExternalSheet && Boolean(tpl.showExaminerMarksGrid)}
                        onChange={(e) => setTpl((p) => ({ ...p, showExaminerMarksGrid: e.target.checked }))}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>{isAr ? 'جدول تجميع الدرجات (مرآة التصحيح)' : 'Examiner Marks Grid'}</span>
                    </label>

                    {!isExternalSheet && tpl.showExaminerMarksGrid && (
                      <select
                        value={tpl.marksGridPlacement || 'top'}
                        onChange={(e) =>
                          setTpl((p) => ({
                            ...p,
                            marksGridPlacement: e.target.value === 'bottom' ? 'bottom' : 'top',
                          }))
                        }
                        className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="top">{isAr ? 'موضع الجدول: أعلى الصفحة الأولى' : 'Place: Top of Page 1'}</option>
                        <option value="bottom">{isAr ? 'موضع الجدول: أسفل آخر ورقة' : 'Place: Bottom of Final Page'}</option>
                      </select>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(tpl.showQuestionMarkBox)}
                        onChange={(e) => setTpl((p) => ({ ...p, showQuestionMarkBox: e.target.checked }))}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>{isAr ? 'صندوق تصحيح [ / ] بجانب كل سؤال' : 'Margin Score Box [ / ]'}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(tpl.halfPageTwoUp)}
                        onChange={(e) => setTpl((p) => ({ ...p, halfPageTwoUp: e.target.checked }))}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>{isAr ? 'خط قص توفير الورق للاختبار القصير' : 'Paper-Saving Quiz Cut Line'}</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Optional Instructions */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tpl.showInstructions}
                    onChange={(e) => setTpl((p) => ({ ...p, showInstructions: e.target.checked }))}
                    className="w-4 h-4 accent-blue-700"
                  />
                  <span>{isAr ? 'تعليمات الامتحان قبل الأسئلة' : 'Pre-Exam Instructions Block'}</span>
                </label>
                {tpl.showInstructions && (
                  <RichTextEditor
                    compact
                    dir={examDir}
                    minHeightClass="min-h-[80px]"
                    value={tpl.instructionsHtml}
                    onChange={(html) => setTpl((p) => ({ ...p, instructionsHtml: html }))}
                  />
                )}
              </div>

              {/* Optional Constants & Equations Reference Strip */}
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(tpl.showConstantsStrip)}
                      onChange={(e) => setTpl((p) => ({ ...p, showConstantsStrip: e.target.checked }))}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'شريط الثوابت والمعادلات بالصفحة الأولى (للفيزياء والهندسة والعلوم)' : 'Page-1 Constants & Equations Strip (STEM)'}</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setTpl((p) => ({
                          ...p,
                          showConstantsStrip: true,
                          constantsStripTitle: 'ثوابت ومعادلات مساعدة (عند الحاجة):',
                          constantsStripText:
                            'g = 9.8 m/s²   |   c = 3×10⁸ m/s   |   e = 1.6×10⁻¹⁹ C   |   k = 9×10⁹ N·m²/C²\nV = I · R   |   P = V · I = I² · R   |   F = k · Δx   |   π ≈ 3.1416',
                        }))
                      }
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {isAr ? '+ ثوابت الفيزياء' : '+ Physics AR'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTpl((p) => ({
                          ...p,
                          showConstantsStrip: true,
                          constantsStripTitle: 'علاقات وقوانين هندسية مساعدة:',
                          constantsStripText:
                            'مجموع زوايا المثلث = ١٨٠°   |   مجموع زوايا المضلع = (ن − ٢) × ١٨٠°   |   فيثاغورس: أ² + ب² = جـ²\nمحيط الدائرة = ٢ π نق   |   مساحة الدائرة = π نق²   |   مساحة المثلث = ½ × القاعدة × الارتفاع',
                        }))
                      }
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {isAr ? '+ قوانين الهندسة' : '+ Geometry AR'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTpl((p) => ({
                          ...p,
                          showConstantsStrip: true,
                          constantsStripTitle: 'Reference Constants & Formulae:',
                          constantsStripText:
                            'g = 9.8 m/s²   |   c = 3×10⁸ m/s   |   e = 1.6×10⁻¹⁹ C   |   k = 9×10⁹ N·m²/C²\nV = I · R   |   P = V · I = I² · R   |   F = k · Δx   |   π ≈ 3.1416',
                        }))
                      }
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      + Physics EN
                    </button>
                  </div>
                </div>
                {tpl.showConstantsStrip && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      dir={examDir}
                      value={tpl.constantsStripTitle || ''}
                      onChange={(e) => setTpl((p) => ({ ...p, constantsStripTitle: e.target.value }))}
                      placeholder={examIsAr ? 'عنوان الشريط (مثلاً: ثوابت ومعادلات مساعدة:)' : 'Strip heading'}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                    />
                    <textarea
                      rows={3}
                      dir={examDir}
                      value={tpl.constantsStripText || ''}
                      onChange={(e) => setTpl((p) => ({ ...p, constantsStripText: e.target.value }))}
                      placeholder={examIsAr ? 'اكتب الثوابت أو المعادلات المساعدة في سطور...' : 'Enter constants or reference equations line by line...'}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY, WATERMARK STUDIO, QR & FOOTER */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <h2 className="text-sm font-bold">{isAr ? 'حماية السرية والعلامة المائية والتذييل' : 'Confidentiality, Watermark Designer & Footer'}</h2>

                <div className="space-y-2.5 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-emerald-700 dark:text-emerald-300 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(tpl.antiCopyProtection)}
                      onChange={(e) => setTpl((p) => ({ ...p, antiCopyProtection: e.target.checked }))}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{isAr ? 'حماية الورقة من النسخ واللصق + بصمة تتبع' : 'Anti-Copy Protection & Trace Stamp'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-blue-700 dark:text-blue-300 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(tpl.sealedExamMode)}
                      onChange={(e) =>
                        setTpl((p) => ({
                          ...p,
                          sealedExamMode: e.target.checked,
                          antiCopyProtection: e.target.checked ? true : p.antiCopyProtection,
                        }))
                      }
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>{isAr ? 'ختم السرية المشدد (Sealed Exam)' : 'Sealed Exam Mode'}</span>
                  </label>
                </div>

                {/* Watermark, QR & Exam Barcode Studio */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpl.showWatermark}
                        onChange={(e) => setTpl((p) => ({ ...p, showWatermark: e.target.checked }))}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>{isAr ? 'مصمم العلامة المائية' : 'Watermark Designer'}</span>
                    </label>
                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpl.showQrCode}
                        onChange={(e) => setTpl((p) => ({ ...p, showQrCode: e.target.checked }))}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>{isAr ? 'رمز QR لكل نموذج' : 'Version QR Code'}</span>
                    </label>
                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpl.showBarcode !== false}
                        onChange={(e) => setTpl((p) => ({ ...p, showBarcode: e.target.checked }))}
                        className="w-4 h-4 accent-blue-700"
                      />
                      <span>{isAr ? 'باركود التحقق للامتحان' : 'Exam Verification Barcode'}</span>
                    </label>
                  </div>

                  {(tpl.showBarcode !== false || tpl.showQrCode) && (
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <label className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {isAr ? 'شكل الباركود في الترويسة:' : 'Header Barcode Style:'}
                        </span>
                        <select
                          value={tpl.barcodeStyle || 'square'}
                          onChange={(e) =>
                            setTpl((p) => ({
                              ...p,
                              barcodeStyle: e.target.value === 'linear' ? 'linear' : 'square',
                            }))
                          }
                          className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        >
                          <option value="square">{isAr ? 'باركود مربع ذكي 2D (موصى به)' : 'Square 2D Barcode (Recommended)'}</option>
                          <option value="linear">{isAr ? 'باركود شريطي أفقي Code-128' : 'Linear Code-128 Barcode'}</option>
                        </select>
                      </label>

                      {tpl.showBarcode !== false && (
                        <>
                          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-semibold">
                              {isAr ? 'كود الباركود التلقائي الفريد لهذا الامتحان:' : 'Unique Exam Barcode Token:'}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-200 tabular-nums">
                              {buildExamBarcodeCode(exam.id, undefined, undefined, tpl.barcodeCustomLabel)}
                            </span>
                          </div>
                          <input
                            type="text"
                            dir="ltr"
                            value={tpl.barcodeCustomLabel || ''}
                            onChange={(e) => setTpl((p) => ({ ...p, barcodeCustomLabel: e.target.value }))}
                            placeholder={
                              isAr
                                ? 'كود باركود مخصص اختياري (مثال: PHYS-2026-MID) — اتركه فارغاً للكود المرتبط تلقائياً بالامتحان'
                                : 'Optional custom barcode text (leave blank for automatic exam-bound code)'
                            }
                            className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                          />
                        </>
                      )}
                    </div>
                  )}

                  {tpl.showWatermark && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={tpl.watermarkStyle || 'diagonal'}
                          onChange={(e) => setTpl((p) => ({ ...p, watermarkStyle: e.target.value as WatermarkStyle }))}
                          className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="diagonal">{isAr ? 'مائل في المنتصف' : 'Diagonal Center'}</option>
                          <option value="horizontal">{isAr ? 'أفقي في المنتصف' : 'Horizontal Center'}</option>
                          <option value="tiled_grid">{isAr ? 'شبكة متكررة (حماية قصوى)' : 'Tiled Security Grid'}</option>
                          <option value="corner_stamp">{isAr ? 'ختم جانبي دائري' : 'Circular Corner Stamp'}</option>
                        </select>
                        <label className="flex items-center gap-2 px-2">
                          <span className="shrink-0">{isAr ? 'الشفافية:' : 'Opacity:'}</span>
                          <input
                            type="range"
                            min={0.03}
                            max={0.22}
                            step={0.01}
                            value={tpl.watermarkOpacity ?? 0.06}
                            onChange={(e) => setTpl((p) => ({ ...p, watermarkOpacity: Number(e.target.value) }))}
                            className="w-full accent-blue-700"
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        dir={examDir}
                        value={tpl.watermarkText}
                        onChange={(e) => setTpl((p) => ({ ...p, watermarkText: e.target.value }))}
                        placeholder={examIsAr ? 'نص العلامة المائية (اتركه فارغاً لاستخدام اسم النموذج تلقائياً)' : 'Watermark text (blank = form label)'}
                        className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />

                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{isAr ? 'أو استخدام صورة / شعار كعلامة مائية' : 'Or Use Watermark Image'}</span>
                          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleWatermarkImageUpload} />
                        </label>
                        {tpl.watermarkImageUrl && (
                          <button
                            type="button"
                            onClick={() => setTpl((p) => ({ ...p, watermarkImageUrl: '' }))}
                            className="text-red-600 hover:underline"
                          >
                            {isAr ? 'استخدام النص بدلاً من الصورة' : 'Clear Image'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Smart Multi-Page Placement Rules */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {isAr ? 'القواعد الذكية للصفحة الأولى والورقة الأخيرة' : 'Smart First & Final Page Placement'}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'الترويسة العلوية ومربع بيانات الطالب والتعليمات تظهر في الصفحة الأولى فقط تلقائياً.'
                      : 'Top exam header, student block, and instructions appear on Page 1 only by default.'}
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={tpl.showFooterSignaturesOnLastPageOnly !== false}
                      onChange={(e) =>
                        setTpl((p) => ({ ...p, showFooterSignaturesOnLastPageOnly: e.target.checked }))
                      }
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>
                      {isAr
                        ? 'إظهار عبارة التوفيق والتوقيعات في الورقة الأخيرة فقط (ذكي)'
                        : 'Show wishes & examiner signatures on final page only (smart)'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={tpl.showClosingWishesOnLastPage !== false}
                      onChange={(e) => setTpl((p) => ({ ...p, showClosingWishesOnLastPage: e.target.checked }))}
                      className="w-4 h-4 accent-blue-700"
                    />
                    <span>
                      {isAr
                        ? 'إظهار سطر انتهاء الأسئلة والتمنيات أسفل آخر سؤال بالورقة الأخيرة'
                        : 'Show end-of-questions closing banner after final question'}
                    </span>
                  </label>
                  {tpl.showClosingWishesOnLastPage !== false && (
                    <input
                      type="text"
                      dir={examDir}
                      value={tpl.closingWishesText || ''}
                      onChange={(e) => setTpl((p) => ({ ...p, closingWishesText: e.target.value }))}
                      placeholder={
                        examIsAr
                          ? 'نص الختام المخصص (اتركه فارغاً للنص التلقائي الذكي)...'
                          : 'Custom closing text (blank = automatic smart line)...'
                      }
                      className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  )}
                </div>

                {/* Footer 3 slots */}
                <div className="space-y-1.5 text-xs">
                  <span className="font-semibold block">{isAr ? 'خانات التذييل الرسمي الثلاث' : 'Three-Slot Paper Footer'}</span>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      dir={examDir}
                      value={tpl.footerRight}
                      onChange={(e) => setTpl((p) => ({ ...p, footerRight: e.target.value }))}
                      placeholder={examIsAr ? 'تذييل يمين' : 'Footer Right'}
                      className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      dir={examDir}
                      value={tpl.footerCenter}
                      onChange={(e) => setTpl((p) => ({ ...p, footerCenter: e.target.value }))}
                      placeholder={examIsAr ? 'تذييل وسط' : 'Footer Center'}
                      className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      dir={examDir}
                      value={tpl.footerLeft}
                      onChange={(e) => setTpl((p) => ({ ...p, footerLeft: e.target.value }))}
                      placeholder={examIsAr ? 'تذييل يسار' : 'Footer Left'}
                      className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Multi-Page A4 Preview */}
        <div className="xl:col-span-6 xl:sticky xl:top-20 max-h-[calc(100vh-6rem)] overflow-y-auto bg-slate-200/70 dark:bg-slate-900 p-4 sm:p-6 rounded-xl border border-slate-300 dark:border-slate-800 overflow-x-auto">
          <div className="no-print text-xs font-semibold text-slate-600 dark:text-slate-400 mb-3 flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>{isAr ? 'معاينة حية لورق الطباعة الرسمي A4 (210 × 297 مم)' : 'Live Official A4 Paper Preview (210 × 297 mm)'}</span>
            <span>
              {examLang === 'en' ? 'LTR' : 'RTL'} ·{' '}
              {isExternalSheet ? (isAr ? 'كراسة خارجية' : 'External Sheet') : isAr ? 'التصحيح بالورقة' : 'In-Paper'}
            </span>
          </div>
          <div ref={designerPreviewRef} className="w-full min-w-0">
            <A4ExamRenderer exam={draftExam} questions={questions} />
          </div>
        </div>
      </div>

      {/* Visual Template Studio Gallery Modal */}
      {galleryOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-[1360px] max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-950/50">
              <div>
                <h2 className="text-base font-extrabold text-slate-950 dark:text-white tabular-nums">
                  {isAr
                    ? `معرض القوالب الرسمية المرئي (${filteredPresets.length} / ${ACADEMIC_PRESETS.length})`
                    : `Visual Official Template Gallery (${filteredPresets.length} / ${ACADEMIC_PRESETS.length})`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'اختر أي فورم بالمعاينة المباشرة أو صفِّ حسب اللغة ونوع الكراسة ونمط الترويسة'
                    : 'Filter by language, booklet mode, category, or header architecture and apply with one click'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <div className="relative md:col-span-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={presetSearch}
                    onChange={(e) => setPresetSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث باسم القالب أو المرحلة أو النظام...' : 'Search by preset name or style...'}
                    className="w-full ps-8 pe-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <select
                  value={presetFilter}
                  onChange={(e) => setPresetFilter(e.target.value as 'all' | 'ar' | 'en')}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  <option value="all">{isAr ? 'كل اللغات (عربي + إنجليزي)' : 'All Languages (RTL + LTR)'}</option>
                  <option value="ar">{isAr ? 'القوالب العربية فقط (RTL)' : 'Arabic Templates (RTL)'}</option>
                  <option value="en">{isAr ? 'القوالب الإنجليزية فقط (LTR)' : 'English Templates (LTR)'}</option>
                </select>
                <select
                  value={headerLayoutFilter}
                  onChange={(e) => setHeaderLayoutFilter(e.target.value as 'all' | HeaderLayoutStyle)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                >
                  <option value="all">{isAr ? 'كل أشكال الترويسات (٢١ نمطاً)' : 'All Header Styles (21)'}</option>
                  <option value="cambridge_editorial">{isAr ? 'كامبريدج التحريري (جديد LTR)' : 'Cambridge Editorial (New LTR)'}</option>
                  <option value="arabic_ministry_royal">{isAr ? 'الملكية العربية المذهّبة (جديد RTL)' : 'Royal Arabic Ministry (New RTL)'}</option>
                  <option value="stem_lab_blueprint">{isAr ? 'مخطط المختبر STEM (جديد)' : 'STEM Lab Blueprint (New)'}</option>
                  <option value="bilingual_dual_crest">{isAr ? 'الشعار المزدوج ثنائي اللغة (جديد)' : 'Bilingual Dual Crest (New)'}</option>
                  <option value="sovereign_crest_bar">{isAr ? 'الترويسة السيادية المبتكرة' : 'Sovereign Dossier'}</option>
                  <option value="ministry_crest_ledger">{isAr ? 'سجل رسمي متكامل' : 'Official Ledger'}</option>
                  <option value="university_senate">{isAr ? 'مجلس جامعي مزدوج' : 'University Senate'}</option>
                  <option value="bilingual_split_bar">{isAr ? 'شريط ثنائي متقابل' : 'Bilingual Split'}</option>
                  <option value="clean_rubric_grid">{isAr ? 'شبكة تقييم نظيفة' : 'Rubric Scorecard'}</option>
                  <option value="three_column">{isAr ? 'ثلاثية الأعمدة' : '3-Column Classic'}</option>
                  <option value="boxed_table">{isAr ? 'جدول مؤطر' : 'Boxed Grid'}</option>
                  <option value="banner_top">{isAr ? 'شريط داكن' : 'Dark Banner'}</option>
                  <option value="split_emblem">{isAr ? 'شعار متقابل' : 'Split Emblem'}</option>
                  <option value="sidebar_stripe">{isAr ? 'شريط جانبي' : 'Sidebar Stripe'}</option>
                  <option value="oxford_ledger">{isAr ? 'سجل أكاديمي' : 'Ledger'}</option>
                  <option value="crest_centered_framed">{isAr ? 'شعار مؤطر' : 'Framed Crest'}</option>
                  <option value="dual_corner_cards">{isAr ? 'بطاقتان' : 'Dual Cards'}</option>
                  <option value="certificate_ribbon_bar">{isAr ? 'شريط شهادات' : 'Ribbon Bar'}</option>
                  <option value="schedule_grid_header">{isAr ? 'شبكة جدولية' : 'Schedule Grid'}</option>
                  <option value="compact_two_up_bar">{isAr ? 'شريط مدمج' : 'Compact Bar'}</option>
                  <option value="minimal_academic">{isAr ? 'رأس مبسّط' : 'Minimal Header'}</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', ar: 'كل الفئات', en: 'All' },
                      { id: 'essentials', ar: 'الأساسيات', en: 'Essentials' },
                      { id: 'classic_official', ar: 'رسمية وكلاسيكية', en: 'Official' },
                      { id: 'modern_minimal', ar: 'عصرية', en: 'Modern' },
                      { id: 'booklets_structured', ar: 'كراسات وتظليل ومزدوجة', en: 'Booklets & 2-Up' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPresetCategoryFilter(cat.id)}
                      className={`px-2.5 py-1 rounded border font-semibold whitespace-nowrap shrink-0 ${
                        presetCategoryFilter === cat.id
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? cat.ar : cat.en}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', ar: 'كل الأنظمة', en: 'All Modes' },
                      { id: 'in_paper', ar: 'تصحيح داخل الورقة', en: 'In-Paper' },
                      { id: 'external_sheet', ar: 'كراسة إجابة منفصلة', en: 'External Booklet' },
                    ] as const
                  ).map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => setBookletFilter(bm.id)}
                      className={`px-2.5 py-1 rounded border font-semibold whitespace-nowrap shrink-0 ${
                        bookletFilter === bm.id
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? bm.ar : bm.en}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredPresets.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    applyPreset(preset.key);
                    setGalleryOpen(false);
                  }}
                  className="text-start p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-700 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/25 transition-colors flex items-start gap-3 group"
                >
                  <div className="shrink-0 scale-110 origin-top">
                    <PresetThumbnail presetKey={preset.key} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="text-xs font-extrabold text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 leading-snug">
                      {isAr ? preset.titleAr : preset.titleEn}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                      {isAr ? preset.descAr : preset.descEn}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 pt-0.5 text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {preset.language === 'en' ? 'LTR' : 'RTL'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {preset.layoutColumns === 2 ? (isAr ? 'عمودان' : '2 Cols') : isAr ? 'عمود ١' : '1 Col'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {preset.paperGradingMode === 'external_sheet'
                          ? isAr
                            ? 'كراسة منفصلة'
                            : 'External Sheet'
                          : isAr
                          ? 'بالورقة'
                          : 'In-Paper'}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
              {filteredPresets.length === 0 && (
                <div className="col-span-full py-12 text-center text-sm text-slate-500">
                  {isAr ? 'لا توجد قوالب مطابقة لمعايير التصفية الحالية.' : 'No presets match the selected filters.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
