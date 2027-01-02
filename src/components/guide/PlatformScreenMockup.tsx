import React from 'react';
import {
  CheckCircle2,
  Lock,
  QrCode,
  ShieldCheck,
  Upload,
  FileText,
  BookOpen,
  Compass,
  Cpu,
  FlaskConical,
  Calculator,
  Layers,
  Clock,
  AlertCircle,
  Search,
  Settings,
  Users,
  BarChart3,
  Globe2,
  GripVertical,
  Copy,
  Scissors,
  Palette,
  Printer,
  Download,
  Sparkles,
} from 'lucide-react';
import bookletStudioShot from '../../assets/images/guide_booklet_studio_1798750461137.jpg';
import questionEditorShot from '../../assets/images/guide_question_editor_1798750460082.jpg';

export type GuideScreenKey =
  | 'landing_home'
  | 'register_form'
  | 'id_upload'
  | 'pending_approval'
  | 'rejected_banned'
  | 'login_reset'
  | 'dashboard_overview'
  | 'stats_bloom'
  | 'folders_grid'
  | 'create_folder'
  | 'folder_workspace'
  | 'bulk_import'
  | 'question_editor_real'
  | 'question_types'
  | 'math_katex'
  | 'mcq_images'
  | 'passage_case'
  | 'rubric_answer'
  | 'question_bank'
  | 'a4_designer'
  | 'header_student_boxes'
  | 'frames_numbering'
  | 'watermark_qr'
  | 'version_generator'
  | 'anti_streak'
  | 'answer_key_export'
  | 'booklet_studio_real'
  | 'booklet_covers'
  | 'booklet_inline'
  | 'booklet_lesson_header'
  | 'booklet_multilang'
  | 'booklet_drag_clip'
  | 'booklet_styles'
  | 'booklet_formats'
  | 'libraries_store'
  | 'plane_geometry'
  | 'algebra_lab'
  | 'physics_lab'
  | 'chemistry_lab'
  | 'upcoming_labs'
  | 'omr_sheet'
  | 'omr_results'
  | 'teacher_settings'
  | 'security_isolation'
  | 'admin_queue'
  | 'admin_teachers'
  | 'admin_audit';

interface PinProps {
  n: number;
  color: string;
  className?: string;
}

const Pin: React.FC<PinProps> = ({ n, color, className = '' }) => (
  <span
    style={{ backgroundColor: color }}
    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black text-white shadow-md ring-2 ring-white shrink-0 tabular-nums ${className}`}
  >
    {n}
  </span>
);

const WindowChrome: React.FC<{
  url: string;
  color: string;
  children: React.ReactNode;
}> = ({ url, color, children }) => (
  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[0_10px_28px_-14px_rgba(10,37,88,0.28)]">
    <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
      <div className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
      </div>
      <div className="flex-1 max-w-[260px] truncate rounded-md bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-mono text-slate-500 text-center border border-slate-200/80 dark:border-slate-700" dir="ltr">
        {url}
      </div>
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
    </div>
    <div className="p-3 bg-[#F5F9FF] dark:bg-[#0B1528] text-[10px] text-slate-800 dark:text-slate-100">
      {children}
    </div>
  </div>
);

export const PlatformScreenMockup: React.FC<{
  screen: GuideScreenKey;
  color: string;
  isAr: boolean;
}> = ({ screen, color, isAr }) => {
  const dir = isAr ? 'rtl' : 'ltr';

  if (screen === 'question_editor_real') {
    return (
      <WindowChrome url="exam-store.app / editor" color={color}>
        <div className="relative rounded-lg overflow-hidden border border-slate-200">
          <img src={questionEditorShot} alt="Question editor" className="w-full h-auto block object-cover" />
          <Pin n={1} color={color} className="absolute top-3 start-4" />
          <Pin n={2} color={color} className="absolute top-1/3 start-1/2" />
          <Pin n={3} color={color} className="absolute bottom-6 start-8" />
          <Pin n={4} color={color} className="absolute top-12 end-6" />
        </div>
      </WindowChrome>
    );
  }

  if (screen === 'booklet_studio_real') {
    return (
      <WindowChrome url="exam-store.app / booklets-studio" color={color}>
        <div className="relative rounded-lg overflow-hidden border border-slate-200">
          <img src={bookletStudioShot} alt="Booklet studio" className="w-full h-auto block object-cover" />
          <Pin n={1} color={color} className="absolute top-2 start-1/4" />
          <Pin n={2} color={color} className="absolute top-1/4 start-1/2" />
          <Pin n={3} color={color} className="absolute bottom-3 start-1/3" />
        </div>
      </WindowChrome>
    );
  }

  return (
    <WindowChrome url={`exam-store.app / ${screen.replace(/_/g, '-')}`} color={color}>
      <div dir={dir} className="space-y-2.5">
        {screen === 'landing_home' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-blue-100 dark:border-slate-700">
              <div className="flex items-center gap-1.5 font-black text-[#0A2558] dark:text-white">
                <Pin n={1} color={color} />
                <span>Exam Store</span>
              </div>
              <div className="flex items-center gap-1.5 text-[9px] font-bold">
                <span className="text-slate-500">{isAr ? 'الدليل' : 'Guide'}</span>
                <span className="text-slate-500">{isAr ? 'المكتبات' : 'Labs'}</span>
                <span className="px-2 py-0.5 rounded bg-[#0B4CE6] text-white inline-flex items-center gap-1">
                  <Pin n={2} color={color} className="h-4 w-4 text-[9px]" />
                  {isAr ? 'دخول / تسجيل' : 'Sign In'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-7 bg-white dark:bg-slate-900 rounded-lg p-2.5 border border-blue-100 dark:border-slate-700 space-y-1.5">
                <div className="text-[11px] font-black text-[#0A2558] dark:text-white">
                  {isAr ? 'منصة الملازم والامتحانات المتكاملة' : 'Booklets & Official Exams Suite'}
                </div>
                <div className="text-[9px] text-slate-500 leading-relaxed">
                  {isAr ? 'صمّم ملازمك الرسمية، أنشئ امتحانات A4 متكافئة، وفعّل مكتبات تخصصك.' : 'Design printable booklets, balanced A4 exams, and modular labs.'}
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="px-2 py-1 rounded bg-[#0B4CE6] text-white font-bold text-[9px] inline-flex items-center gap-1">
                    <Pin n={3} color={color} className="h-4 w-4 text-[9px]" />
                    {isAr ? 'إنشاء حساب معلم' : 'Register'}
                  </span>
                  <span className="px-2 py-1 rounded border border-blue-200 text-[#0B4CE6] font-bold text-[9px]">
                    {isAr ? 'تصفح الدليل' : 'Open Guide'}
                  </span>
                </div>
              </div>
              <div className="col-span-5 bg-gradient-to-br from-[#0A2558] to-[#0B4CE6] rounded-lg p-2.5 text-white flex flex-col justify-between">
                <div className="flex justify-between items-center text-[9px] font-bold">
                  <span>{isAr ? 'كتاب تفاعلي 3D' : '3D Book'}</span>
                  <Pin n={4} color="#F59E0B" className="h-4 w-4 text-[9px]" />
                </div>
                <div className="h-10 rounded bg-white/15 border border-white/20 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-sky-200" />
                </div>
              </div>
            </div>
          </div>
        )}

        {screen === 'register_form' && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between font-black text-[#0A2558] dark:text-white border-b border-slate-100 pb-1.5">
              <span>{isAr ? 'إنشاء حساب معلم جديد' : 'Teacher Registration'}</span>
              <Pin n={1} color={color} />
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[9px]">
              <div className="rounded border border-blue-200 bg-blue-50/40 px-2 py-1.5 font-bold flex items-center justify-between">
                <span>{isAr ? 'الاسم رباعي بالعربية' : 'Full Legal Name'}</span>
                <Pin n={2} color={color} className="h-4 w-4 text-[9px]" />
              </div>
              <div className="rounded border border-slate-200 px-2 py-1.5 text-slate-500">
                {isAr ? 'رقم الهاتف المحمول' : 'Phone Number'}
              </div>
              <div className="rounded border border-slate-200 px-2 py-1.5 text-slate-500">
                {isAr ? 'البريد الإلكتروني' : 'Email Address'}
              </div>
              <div className="rounded border border-slate-200 px-2 py-1.5 text-slate-500">
                {isAr ? 'الجهة الأكاديمية / المدرسة' : 'Institution / School'}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50/80 px-2.5 py-1.5 text-[9px] font-bold text-amber-900">
              <span>{isAr ? 'تحقق بشري: 7 + 5 = [ 12 ]' : 'Human Check: 7 + 5 = [ 12 ]'}</span>
              <Pin n={3} color={color} className="h-4 w-4 text-[9px]" />
            </div>
            <div className="rounded-lg bg-[#0B4CE6] text-white py-1.5 text-center font-black flex items-center justify-center gap-1.5">
              <Pin n={4} color="#0F172A" className="h-4 w-4 text-[9px]" />
              {isAr ? 'إرسال طلب التفعيل' : 'Submit Application'}
            </div>
          </div>
        )}

        {screen === 'id_upload' && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-2 font-black text-[#0A2558] dark:text-white">
              <Pin n={1} color={color} />
              <span>{isAr ? 'رفع صورة الهوية أو إثبات الصفة' : 'Identity Document Upload'}</span>
            </div>
            <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 dark:bg-blue-950/30 p-4 text-center space-y-1.5">
              <Upload className="w-6 h-6 mx-auto text-[#0B4CE6]" />
              <div className="font-bold text-[#0A2558] dark:text-white">
                {isAr ? 'اسحب الصورة هنا أو اضغط للاختيار' : 'Drag image here or browse'}
              </div>
              <div className="text-[9px] text-slate-500">PNG · JPEG · WEBP (≤ 5 MB)</div>
            </div>
            <div className="flex items-center justify-between text-[9px] rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-emerald-800 font-bold">
              <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> {isAr ? 'مخزنة في حاوية خاصة بالإدارة فقط' : 'Private Admin-Only Bucket'}</span>
              <Pin n={2} color="#059669" className="h-4 w-4 text-[9px]" />
            </div>
          </div>
        )}

        {(screen === 'pending_approval' || screen === 'rejected_banned' || screen === 'login_reset') && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-700 space-y-2.5">
            {screen === 'pending_approval' && (
              <>
                <div className="flex items-center gap-2 font-black text-amber-700">
                  <Clock className="w-4 h-4" />
                  <span>{isAr ? 'طلبك قيد المراجعة الإدارية' : 'Application Under Review'}</span>
                  <Pin n={1} color={color} />
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[9px] font-bold">
                  <div className="rounded bg-emerald-50 border border-emerald-200 py-1.5 text-emerald-700">✓ {isAr ? 'تم الإرسال' : 'Sent'}</div>
                  <div className="rounded bg-amber-50 border border-amber-300 py-1.5 text-amber-800">● {isAr ? 'جاري الفحص' : 'Reviewing'}</div>
                  <div className="rounded bg-slate-100 border border-slate-200 py-1.5 text-slate-400">○ {isAr ? 'التفعيل' : 'Active'}</div>
                </div>
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-500">{isAr ? 'اضغط لتحديث حالة طلبك' : 'Refresh status anytime'}</span>
                  <span className="px-2 py-1 rounded bg-[#0B4CE6] text-white font-bold inline-flex items-center gap-1">
                    <Pin n={2} color={color} className="h-4 w-4 text-[9px]" />
                    {isAr ? 'تحديث الحالة' : 'Check Status'}
                  </span>
                </div>
              </>
            )}
            {screen === 'rejected_banned' && (
              <>
                <div className="flex items-center gap-2 font-black text-rose-700">
                  <AlertCircle className="w-4 h-4" />
                  <span>{isAr ? 'حالة الحساب: مرفوض / مقيّد' : 'Status: Rejected / Suspended'}</span>
                  <Pin n={1} color={color} />
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2 text-[9px] text-rose-800">
                  <strong>{isAr ? 'سبب الإدارة:' : 'Admin Note:'}</strong> {isAr ? 'يرجى إعادة رفع صورة هوية واضحة.' : 'Please re-upload a clear ID document.'}
                </div>
                <div className="text-[9px] text-slate-500 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> {isAr ? 'تبقى كافة بياناتك محفوظة بأمان ولا تُحذف.' : 'All your saved work remains protected.'}
                </div>
              </>
            )}
            {screen === 'login_reset' && (
              <>
                <div className="font-black text-[#0A2558] dark:text-white flex items-center justify-between">
                  <span>{isAr ? 'تسجيل الدخول الموحد' : 'Unified Sign In'}</span>
                  <Pin n={1} color={color} />
                </div>
                <div className="rounded border border-slate-200 px-2 py-1.5 text-slate-500">teacher@school.edu</div>
                <div className="rounded border border-slate-200 px-2 py-1.5 text-slate-500">••••••••••</div>
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-[#0B4CE6] font-bold">{isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}</span>
                  <span className="px-3 py-1 rounded bg-[#0B4CE6] text-white font-bold">{isAr ? 'دخول' : 'Sign In'}</span>
                </div>
              </>
            )}
          </div>
        )}

        {(screen === 'dashboard_overview' || screen === 'stats_bloom') && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg bg-white dark:bg-slate-900 border border-blue-100 p-2">
                <Pin n={1} color={color} className="h-4 w-4 text-[9px] mb-1" />
                <div className="text-sm font-black text-[#0A2558] dark:text-white">12</div>
                <div className="text-[9px] text-slate-500">{isAr ? 'مجلد امتحان' : 'Exams'}</div>
              </div>
              <div className="rounded-lg bg-white dark:bg-slate-900 border border-blue-100 p-2">
                <div className="text-sm font-black text-emerald-700">248</div>
                <div className="text-[9px] text-slate-500">{isAr ? 'سؤال بالبنك' : 'Bank Qs'}</div>
              </div>
              <div className="rounded-lg bg-white dark:bg-slate-900 border border-blue-100 p-2">
                <div className="text-sm font-black text-[#0B4CE6]">4</div>
                <div className="text-[9px] text-slate-500">{isAr ? 'مذكرات محفوظة' : 'Booklets'}</div>
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-blue-100 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between font-bold text-[#0A2558] dark:text-white">
                <span className="flex items-center gap-1"><BarChart3 className="w-3.5 h-3.5 text-emerald-600" /> {isAr ? 'توزيع الصعوبة وتصنيف بلوم' : 'Difficulty & Bloom Taxonomy'}</span>
                <Pin n={2} color={color} className="h-4 w-4 text-[9px]" />
              </div>
              {[
                { lbl: isAr ? 'سهل' : 'Easy', pct: 35, cls: 'bg-emerald-500' },
                { lbl: isAr ? 'متوسط' : 'Medium', pct: 45, cls: 'bg-amber-500' },
                { lbl: isAr ? 'صعب' : 'Hard', pct: 20, cls: 'bg-rose-500' },
              ].map((b) => (
                <div key={b.lbl} className="flex items-center gap-2 text-[9px]">
                  <span className="w-10 font-bold">{b.lbl}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${b.cls}`} style={{ width: `${b.pct}%` }} />
                  </div>
                  <span className="tabular-nums font-bold">{b.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {(screen === 'folders_grid' || screen === 'create_folder' || screen === 'folder_workspace' || screen === 'bulk_import') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-emerald-200">
              <span className="font-black text-[#0A2558] dark:text-white flex items-center gap-1">
                <Pin n={1} color={color} className="h-4 w-4 text-[9px]" />
                {screen === 'bulk_import' ? (isAr ? 'استيراد Excel / CSV جماعي' : 'Bulk CSV/Excel Import') : isAr ? 'مجلدات الامتحانات' : 'Exam Folders'}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">
                {screen === 'bulk_import' ? (isAr ? 'استيراد 40 سؤالاً' : 'Import 40 Qs') : (isAr ? '+ امتحان جديد' : '+ New Exam')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { name: isAr ? 'امتحان الفيزياء — نهائي' : 'Physics Final', marks: '40 / 40', c: '#0B4CE6' },
                { name: isAr ? 'English Midterm' : 'English Midterm', marks: '28 / 30', c: '#059669' },
              ].map((f, i) => (
                <div key={i} className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 p-2 space-y-1">
                  <div className="h-1.5 w-10 rounded-full" style={{ backgroundColor: f.c }} />
                  <div className="font-black text-[10px] truncate">{f.name}</div>
                  <div className="flex items-center justify-between text-[9px] text-slate-500">
                    <span>{f.marks}</span>
                    {i === 0 && <Pin n={2} color={color} className="h-4 w-4 text-[9px]" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(screen === 'question_types' || screen === 'math_katex' || screen === 'mcq_images' || screen === 'passage_case' || screen === 'rubric_answer' || screen === 'question_bank') && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-2.5 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between font-black text-[#0A2558] dark:text-white border-b border-slate-100 pb-1">
              <span className="flex items-center gap-1.5">
                <Pin n={1} color={color} className="h-4 w-4 text-[9px]" />
                {screen === 'math_katex'
                  ? 'KaTeX'
                  : screen === 'passage_case'
                  ? isAr ? 'قطعة فهم + أسئلة فرعية' : 'Passage & Sub-Questions'
                  : screen === 'question_bank'
                  ? isAr ? 'بنك الأسئلة العام' : 'Question Bank'
                  : isAr ? 'محرر الأسئلة المتقدم' : 'Question Editor'}
              </span>
              <span className="text-[9px] font-bold text-[#0B4CE6]">26+ {isAr ? 'نوع' : 'Types'}</span>
            </div>
            {screen === 'math_katex' ? (
              <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-2.5 text-center font-serif text-sm text-[#0A2558]" dir="ltr">
                x = (−b ± √(b² − 4ac)) / 2a
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                <div className="rounded border border-emerald-300 bg-emerald-50 p-1.5 font-bold text-emerald-800">✓ {isAr ? 'أ) الإجابة الصحيحة + صورة' : 'A) Correct Option + Img'}</div>
                <div className="rounded border border-slate-200 p-1.5 text-slate-600">{isAr ? 'ب) اختيار ثانٍ' : 'B) Option B'}</div>
              </div>
            )}
            <div className="flex items-center justify-between text-[9px] pt-1 border-t border-slate-100">
              <span className="text-slate-500">{isAr ? 'نموذج الإجابة ومعيار التصحيح إلزامي' : 'Mandatory Model Answer & Rubric'}</span>
              <Pin n={2} color="#059669" className="h-4 w-4 text-[9px]" />
            </div>
          </div>
        )}

        {(screen === 'a4_designer' || screen === 'header_student_boxes' || screen === 'frames_numbering' || screen === 'watermark_qr') && (
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-5 bg-white dark:bg-slate-900 rounded-lg p-2 border border-amber-200 space-y-1.5 text-[9px]">
              <div className="font-black text-amber-800 flex items-center gap-1"><Settings className="w-3 h-3" /> {isAr ? 'أدوات القالب' : 'Controls'}</div>
              <div className="rounded bg-amber-50 px-1.5 py-1 flex items-center justify-between"><span>{isAr ? 'مربعات الترويسة' : 'Header Boxes'}</span><Pin n={1} color={color} className="h-4 w-4 text-[9px]" /></div>
              <div className="rounded bg-slate-50 px-1.5 py-1">{isAr ? 'بيانات الطالب' : 'Student Fields'}</div>
              <div className="rounded bg-slate-50 px-1.5 py-1">{isAr ? 'الإطار + العلامة المائية' : 'Frame & Watermark'}</div>
            </div>
            <div className="col-span-7 bg-white rounded-lg p-2 border-2 border-double border-[#0A2558] space-y-1.5 text-[#0A2558]">
              <div className="flex justify-between text-[8px] font-black border-b border-slate-300 pb-1">
                <span>{isAr ? 'المادة: رياضيات' : 'Math'}</span>
                <span>{isAr ? 'الورقة A4' : 'A4'}</span>
                <QrCode className="w-3.5 h-3.5" />
              </div>
              <div className="h-3 rounded border border-slate-200 bg-slate-50" />
              <div className="h-3 rounded border border-slate-200" />
              <div className="flex items-center justify-between pt-1 text-[8px] font-bold">
                <span>{isAr ? 'صفحة 1 من 3' : 'Page 1 of 3'}</span>
                <Pin n={2} color={color} className="h-4 w-4 text-[9px]" />
              </div>
            </div>
          </div>
        )}

        {(screen === 'version_generator' || screen === 'anti_streak' || screen === 'answer_key_export') && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5 text-center text-[9px] font-black">
              {['نموذج أ', 'نموذج ب', 'نموذج ج'].map((v, i) => (
                <div key={v} className="rounded-lg bg-white dark:bg-slate-900 border border-violet-200 p-2">
                  <div className="text-violet-700 dark:text-violet-300">{isAr ? v : `Form ${String.fromCharCode(65 + i)}`}</div>
                  <div className="text-[8px] text-slate-500 mt-0.5">40 {isAr ? 'درجة' : 'pts'} · ✓</div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-lg bg-violet-50 border border-violet-200 px-2.5 py-1.5 text-[9px] font-bold text-violet-900">
              <span>{isAr ? 'Anti-Streak: منع 3 إجابات متتالية بنفس الرمز' : 'Anti-Streak Guard Active'}</span>
              <span className="inline-flex items-center gap-1"><Printer className="w-3 h-3" /> PDF / DOCX</span>
            </div>
          </div>
        )}

        {(screen === 'booklet_covers' || screen === 'booklet_inline' || screen === 'booklet_lesson_header' || screen === 'booklet_multilang' || screen === 'booklet_drag_clip' || screen === 'booklet_styles' || screen === 'booklet_formats') && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 bg-white dark:bg-slate-900 rounded-lg px-2 py-1.5 border border-teal-200 text-[9px] font-bold">
              <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-300"><Globe2 className="w-3 h-3" /> RTL ↔ LTR · Unit / الفصل / Unità</span>
              <span className="inline-flex items-center gap-1.5 text-slate-600"><GripVertical className="w-3 h-3" /><Copy className="w-3 h-3" /><Scissors className="w-3 h-3" /><Palette className="w-3 h-3 text-teal-600" /></span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center text-[9px] font-bold">
              <div className="rounded-lg bg-white border border-teal-200 p-2 text-teal-800">164<div className="text-[8px] text-slate-500">{isAr ? 'غلاف' : 'Covers'}</div></div>
              <div className="rounded-lg bg-white border border-teal-200 p-2 text-teal-800">30 / 40<div className="text-[8px] text-slate-500">{isAr ? 'شرح / أسئلة' : 'Boxes / Qs'}</div></div>
              <div className="rounded-lg bg-white border border-teal-200 p-2 text-teal-800">40 / 26<div className="text-[8px] text-slate-500">{isAr ? 'إطار / ترقيم' : 'Frames'}</div></div>
            </div>
            <div className="rounded-lg bg-teal-50/80 border border-teal-200 px-2.5 py-1.5 text-[9px] text-teal-900 font-bold flex items-center justify-between">
              <span>{isAr ? 'رأس صفحة مستقل لكل درس + لصق الصور مباشرة Ctrl+V' : 'Per-lesson header + Ctrl+V image paste'}</span>
              <Pin n={1} color={color} className="h-4 w-4 text-[9px]" />
            </div>
          </div>
        )}

        {(screen === 'libraries_store' || screen === 'plane_geometry' || screen === 'algebra_lab' || screen === 'physics_lab' || screen === 'chemistry_lab' || screen === 'upcoming_labs') && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center text-[9px] font-bold">
            {[
              { icon: Compass, lbl: isAr ? 'الهندسة' : 'Geometry', cnt: '430+' },
              { icon: Calculator, lbl: isAr ? 'الجبر' : 'Algebra', cnt: '75+' },
              { icon: Cpu, lbl: isAr ? 'الفيزياء' : 'Physics', cnt: '97+' },
              { icon: FlaskConical, lbl: isAr ? 'الكيمياء' : 'Chemistry', cnt: '63+' },
            ].map((lab, i) => (
              <div key={i} className="rounded-lg bg-white dark:bg-slate-900 border border-rose-200 p-2 flex flex-col items-center gap-1">
                <lab.icon className="w-4 h-4 text-rose-600" />
                <span>{lab.lbl}</span>
                <span className="text-[8px] text-slate-500 tabular-nums">{lab.cnt}</span>
              </div>
            ))}
          </div>
        )}

        {(screen === 'omr_sheet' || screen === 'omr_results') && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-2.5 border border-indigo-200 flex items-center justify-between gap-3">
            <div className="grid grid-cols-4 gap-1">
              {Array.from({ length: 12 }).map((_, i) => (
                <span key={i} className={`h-3 w-3 rounded-full border ${i === 1 || i === 6 || i === 11 ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300'}`} />
              ))}
            </div>
            <div className="flex-1 text-[9px] font-bold text-indigo-900 dark:text-indigo-200">
              {isAr ? 'ورقة إجابة فقاعية مرتبطة برمز QR لنفس النموذج' : 'Version-linked OMR bubble sheet synced by QR'}
            </div>
            <Pin n={1} color={color} className="h-4 w-4 text-[9px]" />
          </div>
        )}

        {(screen === 'teacher_settings' || screen === 'security_isolation') && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-2.5 border border-orange-200 space-y-1.5 text-[9px]">
            <div className="flex items-center justify-between font-black text-orange-800 dark:text-orange-300">
              <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> {isAr ? 'عزل كامل لبيانات كل معلم + نسخ احتياطية' : 'Strict Data Isolation & Backups'}</span>
              <Pin n={1} color={color} className="h-4 w-4 text-[9px]" />
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 font-bold">JSON Backup</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-bold">Light / Dark</span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">RLS Active</span>
            </div>
          </div>
        )}

        {(screen === 'admin_queue' || screen === 'admin_teachers' || screen === 'admin_audit') && (
          <div className="bg-white dark:bg-slate-900 rounded-lg p-2.5 border border-slate-300 dark:border-slate-700 space-y-1.5 text-[9px]">
            <div className="flex items-center justify-between font-black text-slate-900 dark:text-white">
              <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {isAr ? 'لوحة الإدارة والتدقيق الأمني' : 'Platform Admin & Audit Logs'}</span>
              <Pin n={1} color={color} className="h-4 w-4 text-[9px]" />
            </div>
            <div className="flex items-center justify-between rounded bg-slate-50 dark:bg-slate-800 px-2 py-1">
              <span>{isAr ? 'د. أحمد محمد — فحص الهوية' : 'Applicant ID Verification'}</span>
              <span className="flex items-center gap-1 font-bold">
                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white">{isAr ? 'قبول' : 'Approve'}</span>
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white">{isAr ? 'رفض' : 'Reject'}</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-500">
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-600" /> {isAr ? 'منح باقات + تفعيل المكتبات + سجل Audit' : 'Grants + Libraries + Audit Logs'}</span>
              <span className="inline-flex items-center gap-1"><Sparkles className="w-3 h-3 text-amber-500" /><Download className="w-3 h-3" /><FileText className="w-3 h-3" /><Layers className="w-3 h-3" /><Search className="w-3 h-3" /></span>
            </div>
          </div>
        )}
      </div>
    </WindowChrome>
  );
};
