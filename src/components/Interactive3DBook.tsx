import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  FileCheck2,
  Layers,
  Sparkles,
  QrCode,
  CheckCircle2,
  Award,
  Atom,
  Globe2,
  Play,
  Pause,
} from 'lucide-react';

interface Interactive3DBookProps {
  language: 'ar' | 'en' | 'ar_egyptian';
  isRtl: boolean;
  onExplore?: () => void;
  onOpenGuide?: () => void;
}

interface BookSheet {
  id: string;
  labelAr: string;
  labelEn: string;
  tagAr: string;
  tagEn: string;
  front: React.ReactNode;
  back: React.ReactNode;
}

export function Floating3DOrnaments({
  variant = 'hero',
}: {
  variant?: 'hero' | 'showcase' | 'dark';
}) {
  const isDark = variant === 'dark';
  const strokeTone = isDark
    ? 'border-sky-300/25 bg-sky-400/10'
    : 'border-blue-300/40 bg-white/45 dark:border-blue-400/20 dark:bg-blue-500/10';
  const solidAccent = isDark
    ? 'from-sky-400/30 via-blue-500/20 to-indigo-500/10'
    : 'from-[#0B4CE6]/20 via-sky-300/25 to-white/60 dark:from-blue-500/25 dark:via-sky-500/10 dark:to-transparent';

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Floating translucent 3D diamond prism (top-end) */}
      <div
        className={`perspective-stage absolute ${
          variant === 'hero' ? 'top-14 end-[6%]' : 'top-10 start-[4%]'
        } hidden md:block`}
      >
        <div
          className={`animate-float-3d-slow preserve-3d relative h-16 w-16 rounded-2xl border ${strokeTone} bg-gradient-to-br ${solidAccent} shadow-[0_20px_45px_-12px_rgba(11,76,230,0.35)] backdrop-blur-md`}
        >
          <div className="absolute inset-2 rounded-xl border border-white/50 dark:border-white/15" />
          <div
            className="absolute -inset-1 rounded-2xl border border-sky-400/25"
            style={{ transform: 'translateZ(-14px) rotate(18deg)' }}
          />
        </div>
      </div>

      {/* Tilted orbital halo ring */}
      <div
        className={`perspective-stage absolute ${
          variant === 'hero'
            ? 'bottom-20 start-[4%] h-28 w-28'
            : 'bottom-12 end-[5%] h-32 w-32'
        } hidden lg:flex items-center justify-center`}
      >
        <div className="animate-orbit-tilt preserve-3d relative h-full w-full">
          <div
            className={`absolute inset-0 rounded-full border-2 ${
              isDark
                ? 'border-sky-300/25'
                : 'border-[#0B4CE6]/20 dark:border-sky-400/25'
            }`}
          />
          <div
            className={`absolute inset-3 rounded-full border border-dashed ${
              isDark
                ? 'border-amber-300/30'
                : 'border-amber-400/40 dark:border-amber-300/25'
            }`}
          />
          <div className="absolute top-0 start-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-sky-300 to-[#0B4CE6] shadow-[0_0_16px_rgba(11,76,230,0.6)]" />
        </div>
      </div>

      {/* Floating layered 3D page tile */}
      <div
        className={`perspective-stage absolute ${
          variant === 'hero' ? 'top-[42%] start-[3%]' : 'top-[22%] end-[3%]'
        } hidden xl:block`}
      >
        <div className="animate-float-3d-reverse preserve-3d relative h-14 w-12">
          <div
            className={`absolute inset-0 rounded-xl border ${strokeTone} backdrop-blur-sm`}
            style={{ transform: 'translateZ(-10px) rotate(-14deg)' }}
          />
          <div
            className={`absolute inset-0 rounded-xl border ${strokeTone} bg-gradient-to-br ${solidAccent} shadow-[0_14px_30px_-10px_rgba(11,76,230,0.3)] backdrop-blur-md flex flex-col justify-center gap-1.5 px-2.5`}
            style={{ transform: 'translateZ(6px) rotate(-6deg)' }}
          >
            <div className="h-1 w-full rounded-full bg-[#0B4CE6]/45 dark:bg-sky-300/40" />
            <div className="h-1 w-3/4 rounded-full bg-sky-500/35 dark:bg-sky-400/30" />
            <div className="h-1 w-5/6 rounded-full bg-[#0B4CE6]/25 dark:bg-sky-300/20" />
          </div>
        </div>
      </div>

      {/* Small amber star-prism accent */}
      <div
        className={`perspective-stage absolute ${
          variant === 'hero' ? 'bottom-[34%] end-[4%]' : 'top-[62%] start-[6%]'
        } hidden lg:block`}
      >
        <div className="animate-float-3d-slow preserve-3d h-10 w-10 rounded-xl border border-amber-300/50 bg-gradient-to-br from-amber-300/30 via-white/50 to-orange-200/20 dark:from-amber-400/20 dark:via-slate-800/30 dark:to-transparent shadow-[0_12px_28px_-8px_rgba(245,158,11,0.35)] backdrop-blur-md flex items-center justify-center">
          <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-300" />
        </div>
      </div>

      {/* Subtle architectural concentric ring */}
      <svg
        className={`absolute ${
          variant === 'hero' ? '-bottom-16 -end-16' : '-top-20 -start-20'
        } h-64 w-64 ${
          isDark ? 'text-sky-400/[0.08]' : 'text-[#0B4CE6]/[0.06] dark:text-sky-400/[0.08]'
        }`}
        viewBox="0 0 240 240"
        fill="none"
      >
        <circle cx="120" cy="120" r="105" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
        <circle cx="120" cy="120" r="78" stroke="currentColor" strokeWidth="1.2" />
        <polygon
          points="120,30 198,75 198,165 120,210 42,165 42,75"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

export const Interactive3DBook: React.FC<Interactive3DBookProps> = ({
  language,
  isRtl,
  onExplore,
  onOpenGuide,
}) => {
  const isEn = language === 'en';
  const isEgy = language === 'ar_egyptian';
  const [flippedCount, setFlippedCount] = useState(1);
  const [autoPlay, setAutoPlay] = useState(true);
  const [tilt, setTilt] = useState({ rx: 7, ry: -10 });
  const stageRef = useRef<HTMLDivElement>(null);

  const sheets: BookSheet[] = [
    {
      id: 'cover',
      labelAr: 'الغلاف الرسمي الفاخر',
      labelEn: 'Luxury Cover',
      tagAr: 'مكتبة الملازم',
      tagEn: 'Booklets',
      front: (
        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[inherit] bg-gradient-to-br from-[#0A2558] via-[#0B4CE6] to-[#1268FB] p-6 text-white">
          <div
            className="pointer-events-none absolute -top-16 -end-16 h-48 w-48 rounded-full border-[22px] border-white/10"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-10 -start-10 h-32 w-32 rotate-45 rounded-3xl border border-sky-200/20 bg-white/5"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between text-[11px] font-bold tracking-wide text-sky-100">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              {isEn ? 'EXAM STORE EDITION' : 'إصدار إجزام ستور'}
            </span>
            <span className="tabular-nums opacity-85">2026</span>
          </div>

          <div className="relative my-auto py-4">
            <div className="mb-3 inline-flex items-center gap-1.5 border border-amber-300/45 bg-amber-300/15 px-2.5 py-1 text-[10px] font-extrabold text-amber-200 rounded-md">
              <Award className="h-3 w-3" />
              {isEn ? 'PRINT-READY A4 SUITE' : 'منظومة طباعة A4 متكاملة'}
            </div>
            <h4 className="text-2xl font-black leading-[1.2] tracking-tight sm:text-[26px]">
              {isEn
                ? 'Smart Booklets & Official Exams'
                : 'الملازم الذكية والامتحانات الرسمية'}
            </h4>
            <p className="mt-2.5 text-xs leading-relaxed text-sky-100/90">
              {isEn
                ? 'Evolving modular libraries for booklets, stems, languages, question banks, and A4 grading keys.'
                : 'مكتبات متخصصة ومتجددة باستمرار: ملازم فاخرة، امتحانات، بنوك أسئلة، ومفاتيح تصحيح.'}
            </p>
          </div>

          <div className="relative flex items-end justify-between border-t border-white/20 pt-3.5">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-sky-200/80">
                {isEn ? 'ALL SUBJECTS' : 'جميع المواد'}
              </div>
              <div className="text-xs font-extrabold">
                {isEn ? 'STEM • Languages • Humanities' : 'علمي • لغات • أدبي وثقافي'}
              </div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/15">
              <QrCode className="h-4.5 w-4.5 text-white" />
            </div>
          </div>
        </div>
      ),
      back: (
        <div className="flex h-full w-full flex-col justify-between bg-[#F7FAFF] p-5 text-[#0A2558]">
          <div className="flex items-center justify-between border-b border-blue-200/80 pb-2 text-[10px] font-bold text-[#0B4CE6]">
            <span>{isEn ? 'MODULAR LIBRARIES' : 'المكتبات المتجددة'}</span>
            <span className="tabular-nums">01</span>
          </div>
          <div className="my-auto space-y-2.5">
            <h5 className="text-sm font-black text-[#0A2558]">
              {isEn ? 'One Workspace, Endless Libraries' : 'بيئة واحدة، مكتبات لا تتوقف'}
            </h5>
            {[
              { icon: BookOpen, ar: 'مكتبة الملازم والكتب', en: 'Booklet & Book Studio', ready: true },
              { icon: FileCheck2, ar: 'محرك الامتحانات الرسمية A4', en: 'Official A4 Exam Engine', ready: true },
              { icon: Layers, ar: 'بنك الأسئلة الذكي', en: 'Smart Question Bank', ready: true },
              { icon: Atom, ar: 'مكتبات علمية وتخصصية قادمة', en: 'New Specialized Libraries', ready: false },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-blue-100 bg-white px-3 py-2 shadow-sm"
              >
                <span className="flex items-center gap-2 text-[11px] font-bold text-[#0A2558]">
                  <item.icon className="h-3.5 w-3.5 text-[#0B4CE6]" />
                  {isEn ? item.en : item.ar}
                </span>
                <span
                  className={`text-[9px] font-extrabold ${
                    item.ready ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {item.ready ? (isEn ? 'Live' : 'نشط') : isEn ? 'Soon' : 'قريباً'}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-[9px] font-semibold text-slate-400">
            <span>{isEn ? 'Modular Platform' : 'منصة معيارية متطورة'}</span>
            <span className="tabular-nums">A4 · 300 DPI</span>
          </div>
        </div>
      ),
    },
    {
      id: 'arabic-booklet',
      labelAr: 'صفحة ملزمة عربية مزخرفة',
      labelEn: 'Arabic Booklet Spread',
      tagAr: 'ملازم الشرح',
      tagEn: 'Study Notes',
      front: (
        <div
          dir="rtl"
          className="relative flex h-full w-full flex-col justify-between bg-white p-5 text-[#0A2558]"
        >
          <div className="rounded-xl border-2 border-[#0B4CE6]/25 p-3.5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between rounded-lg bg-gradient-to-l from-[#0A2558] to-[#0B4CE6] px-3 py-1.5 text-[10px] font-extrabold text-white">
                <span>الفصل الأول: قوانين الحركة</span>
                <span>الفيزياء</span>
              </div>
              <div className="mt-3 rounded-lg border border-blue-200 bg-[#F4F8FF] p-2.5">
                <div className="text-[10px] font-black text-[#0B4CE6]">مربع شرح منسّق</div>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-600">
                  يتناسب التسارع طردياً مع محصلة القوى المؤثرة وعكسياً مع الكتلة.
                </p>
                <div className="mt-1.5 inline-block rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#0A2558] border border-blue-100" dir="ltr">
                  F = m · a
                </div>
              </div>
              <div className="mt-2.5 space-y-1.5">
                <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 py-2">
                  <div className="text-[9px] font-extrabold text-amber-800">مثال تطبيقي محلول</div>
                  <div className="mt-1 h-1.5 w-4/5 rounded bg-amber-200/80" />
                  <div className="mt-1 h-1.5 w-3/5 rounded bg-amber-200/60" />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-md border border-slate-200 p-1.5 text-center text-[9px] font-bold text-slate-600">
                    (أ) 4 m/s²
                  </div>
                  <div className="rounded-md border border-emerald-300 bg-emerald-50 p-1.5 text-center text-[9px] font-bold text-emerald-700">
                    (ب) 6 m/s² ✓
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-blue-100 pt-2 text-[9px] font-bold text-slate-500">
              <span>إعداد الأستاذ / قسم الفيزياء</span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0B4CE6] text-white tabular-nums">
                ٢
              </span>
            </div>
          </div>
        </div>
      ),
      back: (
        <div
          dir="ltr"
          className="relative flex h-full w-full flex-col justify-between bg-[#FBFCFF] p-5 text-[#0A2558]"
        >
          <div className="rounded-xl border border-indigo-200/80 p-3.5 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b-2 border-[#0B4CE6] pb-1.5">
                <span className="text-[10px] font-black text-[#0B4CE6] flex items-center gap-1">
                  <Globe2 className="h-3.5 w-3.5" />
                  UNIT 03 · VOCABULARY
                </span>
                <span className="text-[9px] font-bold text-slate-400">Grade 12</span>
              </div>
              <div className="mt-3 space-y-2">
                {[
                  { w: 'Resilient', m: 'able to recover quickly' },
                  { w: 'Eloquent', m: 'fluent & persuasive' },
                  { w: 'Coherent', m: 'logical & consistent' },
                ].map((v, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-white border border-blue-100 px-2.5 py-1.5"
                  >
                    <span className="text-[10px] font-black text-[#0A2558]">{v.w}</span>
                    <span className="text-[9px] text-slate-500">{v.m}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg bg-indigo-50 border border-indigo-100 p-2.5">
                <div className="text-[9px] font-black text-indigo-700">Grammar Spotlight</div>
                <p className="mt-1 text-[9px] text-slate-600">
                  Adaptive toolbar switches cleanly between Language, STEM, and Humanities modes.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[9px] font-bold text-slate-500">
              <span>Language Smart Mode</span>
              <span className="tabular-nums text-[#0B4CE6]">Page 03</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'exam-a4',
      labelAr: 'ورقة امتحان رسمية ونماذج متكافئة',
      labelEn: 'Official Exam Paper',
      tagAr: 'الامتحانات A4',
      tagEn: 'A4 Exams',
      front: (
        <div
          dir="rtl"
          className="flex h-full w-full flex-col justify-between bg-white p-5 text-[#0A2558]"
        >
          <div className="h-full rounded-xl border border-slate-300 p-3.5 flex flex-col justify-between">
            <div>
              <div className="grid grid-cols-3 gap-1 border-b border-double border-slate-400 pb-2 text-center text-[8px] font-bold">
                <div className="text-start">المادة: كيمياء</div>
                <div className="font-black text-[#0B4CE6]">نموذج (أ)</div>
                <div className="text-end">الزمن: ساعتان</div>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-md border border-slate-200 bg-slate-50 p-1.5 text-[8px] font-bold text-slate-600">
                <span className="col-span-2">اسم الطالب: .....................</span>
                <span className="text-end">الدرجة: / ٤٠</span>
              </div>
              <div className="mt-3 space-y-2">
                {[1, 2, 3].map((q) => (
                  <div key={q} className="rounded-lg border border-blue-100 bg-[#F9FBFF] p-2">
                    <div className="flex items-center justify-between text-[9px] font-extrabold text-[#0A2558]">
                      <span>س{q}: اختر الإجابة الصحيحة من البدائل:</span>
                      <span className="text-[#0B4CE6] tabular-nums">(2)</span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-1">
                      {['أ', 'ب', 'ج', 'د'].map((opt) => (
                        <div
                          key={opt}
                          className="h-3.5 rounded border border-slate-200 bg-white flex items-center justify-center text-[8px] text-slate-500"
                        >
                          {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="text-[8px] font-bold text-slate-500">خوارزمية منع الأنماط مفعلة</span>
              <span className="flex items-center gap-1 text-[8px] font-black text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> متكافئ
              </span>
            </div>
          </div>
        </div>
      ),
      back: (
        <div className="flex h-full w-full flex-col justify-between bg-[#0A1E46] p-5 text-white">
          <div className="flex items-center justify-between border-b border-white/15 pb-2 text-[10px] font-bold text-sky-300">
            <span>{isEn ? 'ANSWER KEY & QR' : 'مفتاح الإجابة و QR'}</span>
            <span className="tabular-nums">V-A · V-B</span>
          </div>
          <div className="my-auto space-y-2.5">
            <div className="grid grid-cols-5 gap-1.5 text-center">
              {['1:B', '2:D', '3:A', '4:C', '5:B', '6:A', '7:D', '8:C', '9:B', '10:A'].map(
                (ans) => (
                  <div
                    key={ans}
                    className="rounded-lg border border-sky-400/25 bg-white/10 py-1.5 text-[9px] font-extrabold tabular-nums text-sky-100"
                  >
                    {ans}
                  </div>
                ),
              )}
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-center">
              <div className="text-[11px] font-black text-emerald-200">
                {isEn ? 'Ready for PDF & Print' : 'جاهز للطباعة والتصدير الفوري'}
              </div>
              <div className="mt-1 text-[9px] text-emerald-100/80">
                {isEn
                  ? 'Automatic pagination, answer keys & more libraries coming'
                  : 'ترقيم تلقائي، مفاتيح إجابة، ومكتبات جديدة باستمرار'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between text-[9px] text-sky-200/70">
            <span>EXAM STORE</span>
            <span>Seed #94A2</span>
          </div>
        </div>
      ),
    },
  ];

  const totalSheets = sheets.length;

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setFlippedCount((prev) => (prev >= totalSheets ? 0 : prev + 1));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [autoPlay, totalSheets]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-10, Math.min(14, 6 - py * 14)),
      ry: Math.max(-16, Math.min(16, (isRtl ? 8 : -8) + px * 18)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 6, ry: isRtl ? 8 : -8 });
  };

  const goNext = () => {
    setAutoPlay(false);
    setFlippedCount((prev) => (prev >= totalSheets ? 0 : prev + 1));
  };

  const goPrev = () => {
    setAutoPlay(false);
    setFlippedCount((prev) => (prev <= 0 ? totalSheets : prev - 1));
  };

  const activeSheet = sheets[Math.min(flippedCount, totalSheets - 1)];

  return (
    <div className="flex flex-col items-center gap-6">
      {/* 3D Interactive Book Stage */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="perspective-stage relative flex w-full max-w-[680px] items-center justify-center py-6 sm:py-10"
        style={{ perspective: '1650px' }}
      >
        {/* Ambient pedestal glow */}
        <div
          className="pointer-events-none absolute bottom-4 h-16 w-4/5 rounded-full bg-[#0B4CE6]/20 blur-2xl dark:bg-sky-500/20"
          aria-hidden="true"
        />

        <div
          dir="ltr"
          className="preserve-3d relative h-[330px] w-[260px] sm:h-[385px] sm:w-[300px] md:h-[410px] md:w-[325px] transition-transform duration-300 ease-out"
          style={{
            transform: `translateX(${flippedCount > 0 ? '42%' : '0%'}) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {/* Hardcover back plate + stacked paper edge */}
          <div
            className="absolute inset-0 rounded-e-2xl rounded-s-md bg-gradient-to-br from-[#071A40] to-[#0B4CE6] shadow-[0_32px_60px_-20px_rgba(10,37,88,0.5)]"
            style={{ transform: 'translateZ(-18px)' }}
          />
          <div
            className="absolute inset-y-1 end-0 w-4 rounded-e-md bg-gradient-to-r from-slate-200 via-white to-slate-300"
            style={{ transform: 'rotateY(90deg) translateZ(160px) translateX(8px)', display: 'none' }}
          />
          {/* Subtle page stack thickness on right */}
          <div
            className="pointer-events-none absolute inset-y-2 end-[-8px] w-2.5 rounded-e-sm bg-[repeating-linear-gradient(90deg,#e2e8f0_0px,#f8fafc_1px,#cbd5e1_2px)] shadow-md"
            style={{ transform: 'translateZ(-6px)' }}
          />
          {/* 10 Color-Coded Chapter Index Tabs peeking out along the edge */}
          <div
            className="pointer-events-none absolute inset-y-3 end-[-18px] flex w-3 flex-col justify-between gap-[2px]"
            style={{ transform: 'translateZ(-4px)' }}
            aria-hidden="true"
          >
            {[
              '#DC2626',
              '#059669',
              '#0B4CE6',
              '#D97706',
              '#7C3AED',
              '#0D9488',
              '#E11D48',
              '#4F46E5',
              '#EA580C',
              '#0F172A',
            ].map((tabColor, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-e-[3px] shadow-sm ring-1 ring-white/40"
                style={{ backgroundColor: tabColor }}
              />
            ))}
          </div>
          {/* Book spine */}
          <div
            className="pointer-events-none absolute inset-y-0 -start-3 w-4 rounded-s-md bg-gradient-to-r from-[#061533] via-[#0B3AA8] to-[#071A40] shadow-inner"
            style={{ transform: 'rotateY(-90deg) translateZ(2px)' }}
          />

          {/* Base last inside page */}
          <div
            className="absolute inset-0 overflow-hidden rounded-e-2xl rounded-s-sm border border-blue-100 bg-white shadow-inner"
            style={{ transform: 'translateZ(-2px)' }}
          >
            <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#F5F9FF] via-white to-sky-50 p-6 text-center text-[#0A2558]">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B4CE6] text-white shadow-[0_12px_24px_-8px_rgba(11,76,230,0.55)]">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="text-base font-black">
                {isEn ? 'Explore the Full Studio' : 'استكشف الاستوديو الكامل'}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 max-w-[200px]">
                {isEn
                  ? '40+ ornate page frames, smart subject modes & evolving libraries.'
                  : 'أكثر من ٤٠ إطاراً رسمياً، وضع ذكي لكل مادة، ومكتبات متجددة باستمرار.'}
              </p>
              <div className="mt-4 flex flex-col gap-2 w-full max-w-[190px]">
                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={onOpenGuide}
                    className="rounded-full bg-[#0B4CE6] px-4 py-2 text-xs font-extrabold text-white shadow-md hover:bg-[#083AB3] transition-colors cursor-pointer"
                  >
                    {isEn ? 'Open 108-Page Guide' : 'افتح الدليل (108 صفحة)'}
                  </button>
                )}
                {onExplore && (
                  <button
                    type="button"
                    onClick={onExplore}
                    className="rounded-full border border-[#0B4CE6]/30 bg-white px-4 py-1.5 text-xs font-extrabold text-[#0B4CE6] shadow-sm hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    {isEn ? 'Open Platform' : 'ابدأ الآن'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Interactive flipping sheets */}
          {sheets.map((sheet, idx) => {
            const isFlipped = idx < flippedCount;
            const zIndex = isFlipped ? idx + 1 : totalSheets - idx + 1;
            const zOffset = isFlipped ? idx * 1.5 : (totalSheets - idx) * 2;
            return (
              <div
                key={sheet.id}
                onClick={goNext}
                className="preserve-3d absolute inset-0 origin-left cursor-pointer rounded-e-2xl rounded-s-sm transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  zIndex,
                  transform: `translateZ(${zOffset}px) rotateY(${isFlipped ? -168 : 0}deg)`,
                }}
              >
                {/* Front Face */}
                <div className="backface-hidden absolute inset-0 overflow-hidden rounded-e-2xl rounded-s-sm border border-blue-200/70 bg-white shadow-[0_12px_28px_-14px_rgba(10,37,88,0.28)]">
                  {sheet.front}
                  {/* Subtle spine shadow gradient */}
                  <div className="pointer-events-none absolute inset-y-0 start-0 w-7 bg-gradient-to-r from-black/15 to-transparent" />
                </div>

                {/* Back Face */}
                <div
                  className="backface-hidden absolute inset-0 overflow-hidden rounded-s-2xl rounded-e-sm border border-blue-200/70 bg-white shadow-[0_12px_28px_-14px_rgba(10,37,88,0.25)]"
                  style={{ transform: 'rotateY(180deg)' }}
                >
                  {sheet.back}
                  <div className="pointer-events-none absolute inset-y-0 end-0 w-7 bg-gradient-to-l from-black/15 to-transparent" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clean Single-Line Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-full border border-blue-100/90 bg-white/90 px-3.5 py-2 shadow-[0_12px_30px_-14px_rgba(11,76,230,0.25)] backdrop-blur-md dark:border-blue-900/50 dark:bg-[#0B1528]/90">
        <button
          type="button"
          onClick={goPrev}
          aria-label={isEn ? 'Previous page' : 'الصفحة السابقة'}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-blue-100 bg-[#F5F9FF] text-[#0A2558] hover:bg-[#0B4CE6] hover:text-white transition-colors dark:border-blue-800 dark:bg-[#10203C] dark:text-sky-100 cursor-pointer"
        >
          {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-2 px-2">
          <span className="text-xs font-extrabold text-[#0A2558] dark:text-white whitespace-nowrap">
            {isEn
              ? activeSheet.labelEn
              : isEgy
                ? activeSheet.labelAr
                : activeSheet.labelAr}
          </span>
          <span className="text-[11px] font-bold text-[#0B4CE6] dark:text-sky-300 tabular-nums whitespace-nowrap">
            {flippedCount}/{totalSheets}
          </span>
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label={isEn ? 'Next page' : 'الصفحة التالية'}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-blue-100 bg-[#F5F9FF] text-[#0A2558] hover:bg-[#0B4CE6] hover:text-white transition-colors dark:border-blue-800 dark:bg-[#10203C] dark:text-sky-100 cursor-pointer"
        >
          {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          className="flex h-8 items-center gap-1 rounded-full border border-blue-100 bg-[#F5F9FF] px-3 text-[11px] font-bold text-[#0B4CE6] hover:bg-blue-50 transition-colors dark:border-blue-800 dark:bg-[#10203C] dark:text-sky-300 cursor-pointer whitespace-nowrap"
        >
          {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {autoPlay
            ? isEn
              ? 'Auto'
              : 'تلقائي'
            : isEn
              ? 'Paused'
              : 'متوقف'}
        </button>

        {onOpenGuide && (
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex h-8 items-center gap-1.5 rounded-full bg-[#0B4CE6] px-3.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#083AB3] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {isEn ? 'Full Guide (108 pp.)' : 'الدليل الكامل (108 صفحة)'}
          </button>
        )}
      </div>
    </div>
  );
};
