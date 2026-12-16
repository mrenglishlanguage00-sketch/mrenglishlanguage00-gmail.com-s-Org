import { buildTemplateFromPreset } from '../lib/templatePresets';
import type { AcademicPresetKey, AppLanguage, ExamTemplateConfig } from '../types/exam';

export function PresetThumbnail({
  presetKey,
  templateOverride,
  languageOverride,
}: {
  presetKey?: AcademicPresetKey;
  templateOverride?: ExamTemplateConfig;
  languageOverride?: AppLanguage;
}) {
  const built = presetKey
    ? buildTemplateFromPreset(presetKey, { teacherName: '...', institution: '...' })
    : null;
  const tpl = templateOverride || built?.template;
  const lang = languageOverride || built?.language || 'ar';
  if (!tpl) return null;

  const isLtr = lang === 'en';
  const isExternalSheet = tpl.paperGradingMode === 'external_sheet';
  const toneBarBg =
    tpl.headerAccentTone === 'navy_academic'
      ? 'bg-blue-900'
      : tpl.headerAccentTone === 'emerald_heritage'
      ? 'bg-emerald-900'
      : 'bg-slate-800';
  const toneDotBg =
    tpl.headerAccentTone === 'navy_academic'
      ? 'bg-blue-700'
      : tpl.headerAccentTone === 'emerald_heritage'
      ? 'bg-emerald-700'
      : 'bg-blue-600/80';

  const borderCls =
    tpl.borderStyle === 'royal_double_box' || tpl.borderStyle === 'ornate_official'
      ? 'border-[2.5px] border-double border-slate-900 ring-1 ring-inset ring-slate-400/50'
      : tpl.borderStyle === 'engraved_double' || tpl.borderStyle === 'harvard_classic_inset'
      ? 'border-2 border-slate-900 ring-1 ring-inset ring-slate-700'
      : tpl.borderStyle === 'inner_hairline_box'
      ? 'border border-slate-900 outline outline-1 outline-slate-400 outline-offset-[-2px]'
      : tpl.borderStyle === 'editorial_rule_sides'
      ? 'border-y-2 border-x border-slate-800'
      : tpl.borderStyle === 'side_accent_bar'
      ? 'border border-slate-300 border-s-[3px] border-s-slate-900'
      : tpl.borderStyle === 'minimal_footer_rule'
      ? 'border-t-2 border-b border-slate-900'
      : tpl.borderStyle === 'classic_double'
      ? 'border-2 border-slate-700'
      : tpl.borderStyle === 'shadow_official'
      ? 'border border-slate-800 shadow-[2px_2px_0_#94a3b8]'
      : tpl.borderStyle === 'modern_corner'
      ? 'border-2 border-blue-800/70 rounded-xs'
      : tpl.borderStyle === 'top_bottom_accent'
      ? 'border-y-2 border-slate-800'
      : tpl.borderStyle === 'corner_brackets'
      ? 'border border-slate-300 relative'
      : tpl.borderStyle === 'header_rule_double'
      ? 'border-t-2 border-double border-slate-900 border-b border-slate-400'
      : tpl.borderStyle === 'ribbon_frame'
      ? 'border border-slate-900 ring-1 ring-slate-400/70 ring-offset-1'
      : tpl.borderStyle === 'dotted_worksheet'
      ? 'border border-dashed border-slate-700 rounded-xs'
      : tpl.borderStyle === 'minimal_none'
      ? 'border border-slate-200'
      : 'border border-slate-600';

  return (
    <div
      dir={isLtr ? 'ltr' : 'rtl'}
      className="relative w-14 h-[74px] bg-white border border-slate-300 rounded-sm shadow-xs p-1 shrink-0 flex flex-col justify-between overflow-hidden"
    >
      <div className={`flex-1 p-0.5 flex flex-col gap-0.5 ${borderCls}`}>
        {tpl.borderStyle === 'corner_brackets' && (
          <>
            <span className="absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-slate-900" />
            <span className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-slate-900" />
            <span className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b border-l border-slate-900" />
            <span className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-slate-900" />
          </>
        )}

        {/* Mini Header */}
        {tpl.headerLayout === 'banner_top' ? (
          <div className={`h-2.5 ${toneBarBg} rounded-[1px] flex items-center justify-between px-0.5`}>
            <div className="w-3 h-1 bg-white/75 rounded-[1px]" />
            <div className="w-1.5 h-1.5 rounded-full bg-blue-300" />
          </div>
        ) : tpl.headerLayout === 'boxed_table' ? (
          <div className="border border-slate-500 h-3 grid grid-cols-3 divide-x divide-slate-300">
            <div className="bg-slate-200" />
            <div className="bg-slate-100" />
            <div className="bg-slate-200" />
          </div>
        ) : tpl.headerLayout === 'minimal_academic' ? (
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5">
            <div className="w-5 h-1 bg-slate-600 rounded-[1px]" />
            <div className="w-3 h-1 bg-slate-300 rounded-[1px]" />
          </div>
        ) : tpl.headerLayout === 'split_emblem' ? (
          <div className="flex items-center justify-between border-b border-slate-600 pb-0.5">
            <div className={`w-2 h-2 ${toneDotBg} rounded-[1px]`} />
            <div className="w-4 h-1 bg-slate-700 rounded-[1px]" />
            <div className="w-2 h-1.5 border border-slate-700" />
          </div>
        ) : tpl.headerLayout === 'sidebar_stripe' ? (
          <div className="grid grid-cols-4 border border-slate-600 h-3">
            <div className={`col-span-1 ${toneBarBg}`} />
            <div className="col-span-3 bg-slate-50 flex items-center px-0.5">
              <div className="w-5 h-1 bg-slate-500 rounded-[1px]" />
            </div>
          </div>
        ) : tpl.headerLayout === 'oxford_ledger' ? (
          <div className="space-y-0.5 border-b border-slate-700 pb-0.5">
            <div className="flex justify-between">
              <div className="w-3 h-0.5 bg-slate-500" />
              <div className="w-2 h-0.5 bg-slate-400" />
            </div>
            <div className="w-7 h-1 mx-auto bg-slate-800 rounded-[1px]" />
          </div>
        ) : tpl.headerLayout === 'compact_two_up_bar' ? (
          <div className="border-y border-slate-800 py-[1px] flex items-center justify-between">
            <div className="w-6 h-0.5 bg-slate-700" />
            <div className="w-2 h-1 bg-slate-400" />
          </div>
        ) : tpl.headerLayout === 'crest_centered_framed' ? (
          <div className="border border-slate-700 p-0.5 flex flex-col items-center gap-[1px]">
            <div className={`w-2 h-2 rounded-full ${toneDotBg}`} />
            <div className="w-6 h-0.5 bg-slate-800" />
          </div>
        ) : tpl.headerLayout === 'dual_corner_cards' ? (
          <div className="flex items-stretch justify-between gap-0.5 pb-0.5 border-b border-slate-500">
            <div className="w-3 h-2.5 border border-slate-600 bg-slate-100" />
            <div className="flex-1 flex items-center justify-center">
              <div className="w-3 h-1 bg-slate-800" />
            </div>
            <div className="w-3 h-2.5 border border-slate-600 bg-slate-100" />
          </div>
        ) : tpl.headerLayout === 'certificate_ribbon_bar' ? (
          <div className="space-y-0.5">
            <div className={`h-1 ${toneBarBg}`} />
            <div className="flex justify-between items-center px-0.5">
              <div className="w-4 h-1 bg-slate-700" />
              <div className="w-2 h-1 border border-slate-600" />
            </div>
          </div>
        ) : tpl.headerLayout === 'schedule_grid_header' ? (
          <div className="border border-slate-800">
            <div className={`h-1.5 ${toneBarBg}`} />
            <div className="grid grid-cols-2 divide-x divide-slate-400 h-1.5 bg-slate-100" />
          </div>
        ) : tpl.headerLayout === 'ministry_crest_ledger' ? (
          <div className="border border-slate-800">
            <div className="flex items-center justify-between px-0.5 py-[1px] bg-slate-50">
              <div className="w-2.5 h-0.5 bg-slate-600" />
              <div className={`w-2 h-2 rounded-full ${toneDotBg}`} />
              <div className="w-2 h-1 bg-slate-700" />
            </div>
            <div className="border-t border-slate-600 grid grid-cols-3 divide-x divide-slate-300 h-1 bg-white" />
          </div>
        ) : tpl.headerLayout === 'university_senate' ? (
          <div className="border-y-2 border-double border-slate-800 py-[1px] flex items-center justify-between px-0.5">
            <div className="w-2.5 h-1 bg-slate-400" />
            <div className="w-4 h-1 bg-slate-900" />
            <div className="w-2 h-1.5 border border-slate-700" />
          </div>
        ) : tpl.headerLayout === 'bilingual_split_bar' ? (
          <div className="space-y-[1px]">
            <div className={`h-1.5 ${toneBarBg} flex items-center justify-between px-0.5`}>
              <div className="w-2.5 h-0.5 bg-white/80" />
              <div className="w-2.5 h-0.5 bg-white/80" />
            </div>
            <div className="h-1 bg-slate-100 border border-slate-300" />
          </div>
        ) : tpl.headerLayout === 'clean_rubric_grid' ? (
          <div className="flex items-stretch gap-0.5 border border-slate-700 p-[1px]">
            <div className="flex-1 bg-slate-50 flex flex-col justify-center gap-[1px] px-0.5">
              <div className="w-4 h-0.5 bg-slate-800" />
              <div className="w-3 h-0.5 bg-slate-400" />
            </div>
            <div className={`w-3 ${toneBarBg}`} />
          </div>
        ) : tpl.headerLayout === 'sovereign_crest_bar' ? (
          <div className="border border-slate-800 bg-white">
            <div className={`h-1 ${toneBarBg} flex items-center justify-between px-0.5`}>
              <div className="w-3 h-[1px] bg-white/80" />
              <div className="w-1.5 h-[1px] bg-white/80" />
            </div>
            <div className="flex items-stretch justify-between px-0.5 py-[1px] gap-0.5">
              <div className="flex-1 flex items-center gap-0.5">
                <div className={`w-1.5 h-1.5 ${toneDotBg} rounded-[1px]`} />
                <div className="w-4 h-0.5 bg-slate-900" />
              </div>
              <div className="w-3 h-1.5 border border-slate-500 bg-slate-100" />
            </div>
            <div className="border-t border-slate-300 grid grid-cols-3 divide-x divide-slate-200 h-[2px]" />
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-400 pb-0.5">
            <div className="w-3 h-1.5 bg-slate-300 rounded-[1px]" />
            <div className={`w-2.5 h-2.5 rounded-full ${toneDotBg}`} />
            <div className="w-3 h-1.5 bg-slate-300 rounded-[1px]" />
          </div>
        )}

        {/* Mini Student / Examiner Grid */}
        {!isExternalSheet && tpl.showExaminerMarksGrid && (
          <div className="grid grid-cols-4 gap-[1px] border border-slate-400 p-[1px]">
            <div className="h-1 bg-slate-300" />
            <div className="h-1 bg-slate-300" />
            <div className="h-1 bg-slate-300" />
            <div className="h-1 bg-slate-400" />
          </div>
        )}

        {/* Mini Body Questions */}
        <div
          className={`flex-1 pt-0.5 ${
            tpl.layoutColumns === 2 ? 'grid grid-cols-2 gap-1' : 'flex flex-col gap-1'
          }`}
        >
          <div className="space-y-0.5">
            <div className="h-1 w-full bg-slate-700/70 rounded-[1px]" />
            {!isExternalSheet && tpl.answerLinesMode === 'grid_graph' ? (
              <div className="h-3.5 border border-slate-300 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:3px_3px]" />
            ) : !isExternalSheet && tpl.answerLinesMode === 'generous_lined' ? (
              <div className="space-y-0.5">
                <div className="h-[1px] bg-slate-300" />
                <div className="h-[1px] bg-slate-300" />
              </div>
            ) : !isExternalSheet && tpl.answerLinesMode === 'rubric_table' ? (
              <div className="h-2.5 border border-slate-400 grid grid-cols-3 divide-x divide-slate-300" />
            ) : (
              <div className="h-1 w-4/5 bg-slate-300 rounded-[1px]" />
            )}
          </div>
          <div className="space-y-0.5">
            <div className="h-1 w-11/12 bg-slate-700/70 rounded-[1px]" />
            <div className="h-1 w-3/4 bg-slate-300 rounded-[1px]" />
          </div>
          {isExternalSheet && (
            <div className="space-y-0.5">
              <div className="h-1 w-10/12 bg-slate-700/70 rounded-[1px]" />
              <div className="h-1 w-2/3 bg-slate-300 rounded-[1px]" />
            </div>
          )}
        </div>

        {/* 2-up half page cut indicator */}
        {tpl.halfPageTwoUp && (
          <div className="border-t border-dashed border-blue-500 pt-0.5 flex items-center justify-center">
            <div className="w-6 h-0.5 bg-blue-500/40 rounded" />
          </div>
        )}
      </div>
    </div>
  );
}
