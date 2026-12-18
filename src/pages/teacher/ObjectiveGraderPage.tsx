import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Crosshair,
  Download,
  Edit3,
  Eye,
  FileWarning,
  Info,
  Keyboard,
  PlusCircle,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { pickDialect } from '../../i18n/translations';
import {
  analyzeCanonicalOmrSheet,
  decodeOmrQrFromCanvas,
  detectCornerFiducials,
  extractObjectiveGradingStructure,
  gradeObjectiveSubmission,
  warpPerspectiveToCanonicalA4,
  type ItemAuditOverride,
  type NormalizedCornerPoints,
  type OmrFullScanReport,
  type OmrRowScanAudit,
} from '../../lib/omrGrader';
import {
  OMR_CANONICAL_H,
  OMR_CANONICAL_W,
  OMR_FIDUCIALS_MM,
  OMR_PX_PER_MM,
} from '../../lib/omrLayout';
import type { ExamFolder, ExamVersion, GradedSubmission } from '../../types/exam';

export function ObjectiveGraderPage({
  exam,
  savedVersions,
  onBack,
  onGoToGenerator,
}: {
  exam: ExamFolder;
  savedVersions: ExamVersion[];
  onBack: () => void;
  onGoToGenerator: () => void;
}) {
  const { language, dialect, apiFetch, notify } = useApp();
  const isAr = language === 'ar';
  const isExamRtl = exam.language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [selectedVersionId, setSelectedVersionId] = useState<string>(savedVersions[0]?.id || '');
  const [graderMode, setGraderMode] = useState<'quick_tap' | 'omr_scan'>('omr_scan');

  const [studentName, setStudentName] = useState('');
  const [studentSeatNo, setStudentSeatNo] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [manualEssayScore, setManualEssayScore] = useState<number>(0);
  const [essayPending, setEssayPending] = useState<boolean>(false);
  const [activeItemIdx, setActiveItemIdx] = useState<number>(0);

  // High-Precision OMR Scan & Audit State
  const [scanPageIndex, setScanPageIndex] = useState<number>(0);
  const [rawImageUrl, setRawImageUrl] = useState<string>('');
  const [scanReport, setScanReport] = useState<OmrFullScanReport | null>(null);
  const [rowAudits, setRowAudits] = useState<Record<string, OmrRowScanAudit>>({});
  const [resolvedFlags, setResolvedFlags] = useState<Record<string, boolean>>({});
  const [cornerPoints, setCornerPoints] = useState<NormalizedCornerPoints | null>(null);
  const [showCornerEditor, setShowCornerEditor] = useState<boolean>(false);
  const [draggingCorner, setDraggingCorner] = useState<keyof NormalizedCornerPoints | null>(null);
  const [showOverlayView, setShowOverlayView] = useState<boolean>(true);
  const [qrMismatchExam, setQrMismatchExam] = useState<boolean>(false);
  const [scanning, setScanning] = useState(false);

  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cornerStageRef = useRef<HTMLDivElement | null>(null);

  const [submissions, setSubmissions] = useState<GradedSubmission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [saving, setSaving] = useState(false);

  // Delayed Essay Grading, Filters & Audit Slip State
  const [gradebookFilter, setGradebookFilter] = useState<'all' | 'pending_manual' | 'flagged'>('all');
  const [gradebookSearch, setGradebookSearch] = useState('');
  const [editingEssaySubId, setEditingEssaySubId] = useState<string | null>(null);
  const [editingEssayScore, setEditingEssayScore] = useState<number>(0);
  const [savingEssayPatch, setSavingEssayPatch] = useState(false);
  const [inspectSubmission, setInspectSubmission] = useState<GradedSubmission | null>(null);

  const activeVersion = useMemo(
    () => savedVersions.find((v) => v.id === selectedVersionId) || savedVersions[0] || null,
    [savedVersions, selectedVersionId]
  );

  const structure = useMemo(() => {
    if (!activeVersion) return null;
    return extractObjectiveGradingStructure(activeVersion, exam.language);
  }, [activeVersion, exam.language]);

  const itemAuditMap = useMemo<Record<string, ItemAuditOverride>>(() => {
    const out: Record<string, ItemAuditOverride> = {};
    Object.values(rowAudits).forEach((audit) => {
      if (
        audit.status === 'flagged_x' ||
        audit.status === 'flagged_multi' ||
        audit.status === 'flagged_ambiguous'
      ) {
        if (!resolvedFlags[audit.key]) {
          out[audit.key] = {
            status: audit.status,
            flagReason: isAr ? audit.flagReasonAr : audit.flagReasonEn,
            confidence: audit.confidence,
          };
        } else {
          out[audit.key] = {
            status: 'manual_resolved',
            flagReason: isAr ? audit.flagReasonAr : audit.flagReasonEn,
            confidence: 1,
          };
        }
      } else if (audit.status === 'confident') {
        out[audit.key] = {
          confidence: audit.confidence,
        };
      }
    });
    return out;
  }, [rowAudits, resolvedFlags, isAr]);

  const unresolvedFlaggedAudits = useMemo(() => {
    return Object.values(rowAudits).filter(
      (a) =>
        (a.status === 'flagged_x' || a.status === 'flagged_multi' || a.status === 'flagged_ambiguous') &&
        !resolvedFlags[a.key]
    );
  }, [rowAudits, resolvedFlags]);

  const liveResult = useMemo(() => {
    if (!structure) return null;
    return gradeObjectiveSubmission(
      structure,
      selectedAnswers,
      essayPending ? 0 : manualEssayScore,
      itemAuditMap
    );
  }, [structure, selectedAnswers, manualEssayScore, essayPending, itemAuditMap]);

  const loadSubmissions = useCallback(async () => {
    setLoadingSubs(true);
    try {
      const res = await apiFetch<{ submissions: GradedSubmission[] }>(
        `/api/submissions?examId=${encodeURIComponent(exam.id)}`
      );
      setSubmissions(res.submissions || []);
    } catch {
      setSubmissions([]);
    } finally {
      setLoadingSubs(false);
    }
  }, [apiFetch, exam.id]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const resetCurrentPaper = () => {
    setStudentName('');
    setStudentSeatNo('');
    setSelectedAnswers({});
    setManualEssayScore(0);
    setEssayPending(false);
    setActiveItemIdx(0);
    setRawImageUrl('');
    setScanReport(null);
    setRowAudits({});
    setResolvedFlags({});
    setCornerPoints(null);
    setShowCornerEditor(false);
    setQrMismatchExam(false);
  };

  // Fast keyboard navigation inside Quick Tap mode (keys 1-6 or A-D)
  useEffect(() => {
    if (graderMode !== 'quick_tap' || !structure || structure.objectiveItems.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const item = structure.objectiveItems[activeItemIdx];
      if (!item) return;

      const key = e.key.toUpperCase();
      let pickIdx = -1;
      if (['1', '2', '3', '4', '5', '6'].includes(key)) {
        pickIdx = Number(key) - 1;
      } else if (['A', 'B', 'C', 'D', 'E', 'F'].includes(key)) {
        pickIdx = key.charCodeAt(0) - 65;
      } else if (key === 'T' && item.kind === 'true_false') {
        pickIdx = 0;
      } else if (key === 'F' && item.kind === 'true_false') {
        pickIdx = 1;
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveItemIdx((prev) => Math.min(structure.objectiveItems.length - 1, prev + 1));
        return;
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveItemIdx((prev) => Math.max(0, prev - 1));
        return;
      }

      if (pickIdx >= 0 && pickIdx < item.optionLabels.length) {
        e.preventDefault();
        const label = item.optionLabels[pickIdx];
        setSelectedAnswers((prev) => ({ ...prev, [item.key]: label }));
        if (activeItemIdx < structure.objectiveItems.length - 1) {
          setActiveItemIdx((prev) => prev + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [graderMode, structure, activeItemIdx]);

  const executeOmrPipeline = useCallback(
    (
      srcCanvas: HTMLCanvasElement,
      targetStructure: NonNullable<typeof structure>,
      pageIdx: number,
      overrideCorners?: NormalizedCornerPoints
    ) => {
      setScanning(true);
      try {
        // 1. Auto-read QR metadata from image
        const qr = decodeOmrQrFromCanvas(srcCanvas);
        let activeStruct = targetStructure;
        let activeVer = activeVersion;

        if (qr?.examId && qr.examId !== exam.id) {
          setQrMismatchExam(true);
          notify(
            isAr
              ? 'تحذير حرج: رمز QR المطبوع على هذه الورقة يخص امتحاناً مختلفاً!'
              : 'Critical Warning: Printed QR code belongs to a different exam!',
            'error'
          );
        } else {
          setQrMismatchExam(false);
        }

        // Auto-switch Form version if QR decoded a matching version in this exam
        if (qr?.version && savedVersions.length > 0 && qr.version !== activeVersion?.versionLabel) {
          const matchedVer = savedVersions.find((v) => v.versionLabel === qr.version);
          if (matchedVer) {
            setSelectedVersionId(matchedVer.id);
            activeVer = matchedVer;
            activeStruct = extractObjectiveGradingStructure(matchedVer, exam.language);
            notify(
              isAr
                ? `تم التعرف تلقائياً من رمز QR على نموذج (${matchedVer.versionLabel})`
                : `Auto-matched Form (${matchedVer.versionLabel}) from printed QR`,
              'info'
            );
          }
        }

        const effectivePageIdx =
          typeof qr?.page === 'number' && qr.page >= 1 && qr.page <= activeStruct.layout.pages.length
            ? qr.page - 1
            : pageIdx;
        if (effectivePageIdx !== scanPageIndex) {
          setScanPageIndex(effectivePageIdx);
        }

        // 2. Detect 4 corner concentric fiducial targets (or apply manual corners)
        const fidResult = overrideCorners
          ? { fiducials: overrideCorners, confidence: 1 }
          : detectCornerFiducials(srcCanvas);
        setCornerPoints(fidResult.fiducials);

        // 3. Perspective warp onto canonical 1260x1782 A4 frame (6 px/mm)
        const rectifiedCanvas = warpPerspectiveToCanonicalA4(srcCanvas, fidResult.fiducials);

        // 4. Analyze bubbles, detect X-marks/cross-outs/multi-marks, and decode Seat ID
        const report = analyzeCanonicalOmrSheet(
          rectifiedCanvas,
          activeStruct.layout,
          effectivePageIdx,
          qr,
          fidResult.fiducials,
          fidResult.confidence
        );

        setScanReport(report);
        setRowAudits((prev) => ({ ...prev, ...report.rowAudits }));

        // Clear resolved flags only for newly scanned rows on this page
        setResolvedFlags((prev) => {
          const next = { ...prev };
          Object.keys(report.rowAudits).forEach((k) => {
            delete next[k];
          });
          return next;
        });

        // Merge detected confident answers (flagged rows stay EMPTY so they are never auto-credited)
        setSelectedAnswers((prev) => {
          const next = { ...prev };
          Object.keys(report.rowAudits).forEach((k) => {
            if (report.detectedAnswers[k]) {
              next[k] = report.detectedAnswers[k];
            } else {
              delete next[k];
            }
          });
          return next;
        });

        if (report.detectedSeatNo && !studentSeatNo.trim()) {
          setStudentSeatNo(report.detectedSeatNo);
        }

        const flaggedCount = report.flaggedRows.length;
        const confidentCount = Object.keys(report.detectedAnswers).length;
        if (flaggedCount > 0) {
          notify(
            isAr
              ? `تم قراءة ${confidentCount} سؤال بدقة، ورُصد ${flaggedCount} سؤال بعلامة (X) أو شطب/تظليل مزدوج — يُرجى مراجعتها يدوياً.`
              : `Read ${confidentCount} clean items, and held ${flaggedCount} item(s) with X/multi/ambiguous marks for teacher review.`,
            'error'
          );
        } else {
          notify(
            isAr
              ? `تم فحص الورقة بدقة عالية (ثقة المحاذاة ${Math.round(report.alignmentConfidence * 100)}%) — تم التقاط ${confidentCount} إجابة نظيفة.`
              : `Sheet scanned cleanly (${Math.round(report.alignmentConfidence * 100)}% alignment) — ${confidentCount} confident responses.`,
            'success'
          );
        }

        if (fidResult.confidence < 0.5 && !overrideCorners) {
          setShowCornerEditor(true);
        }
        void activeVer;
      } finally {
        setScanning(false);
      }
    },
    [activeVersion, exam.id, exam.language, isAr, notify, savedVersions, scanPageIndex, studentSeatNo]
  );

  const loadImageFileIntoOmr = useCallback(
    (file: File) => {
      if (!structure) return;
      setScanning(true);
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        setRawImageUrl(dataUrl);
        const img = new Image();
        img.onload = () => {
          const canvas = rawCanvasRef.current || document.createElement('canvas');
          rawCanvasRef.current = canvas;
          const maxW = 1800;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            executeOmrPipeline(canvas, structure, scanPageIndex);
          } else {
            setScanning(false);
          }
        };
        img.onerror = () => {
          setScanning(false);
          notify(isAr ? 'تعذر تحميل ملف الصورة' : 'Failed to load image file', 'error');
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [executeOmrPipeline, isAr, notify, scanPageIndex, structure]
  );

  const handleOmrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadImageFileIntoOmr(file);
    e.target.value = '';
  };

  // Support Ctrl+V paste directly in OMR scan mode
  useEffect(() => {
    if (graderMode !== 'omr_scan') return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            loadImageFileIntoOmr(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [graderMode, loadImageFileIntoOmr]);

  // Dragging 4 manual alignment corners
  const handleCornerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingCorner || !cornerStageRef.current) return;
    const rect = cornerStageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    setCornerPoints((prev) => (prev ? { ...prev, [draggingCorner]: { x: nx, y: ny } } : prev));
  };

  const handleSelectOption = (itemKey: string, label: string, isMulti: boolean, idx: number) => {
    setActiveItemIdx(idx);
    setSelectedAnswers((prev) => {
      if (!isMulti) {
        return { ...prev, [itemKey]: prev[itemKey] === label ? '' : label };
      }
      const existing = (prev[itemKey] || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const next = existing.includes(label)
        ? existing.filter((x) => x !== label)
        : [...existing, label];
      return { ...prev, [itemKey]: next.join(',') };
    });
    if (rowAudits[itemKey]) {
      setResolvedFlags((prev) => ({ ...prev, [itemKey]: true }));
    }
  };

  const handleResolveFlagAsBlank = (itemKey: string, idx: number) => {
    setActiveItemIdx(idx);
    setSelectedAnswers((prev) => {
      const next = { ...prev };
      delete next[itemKey];
      return next;
    });
    setResolvedFlags((prev) => ({ ...prev, [itemKey]: true }));
  };

  const handleSaveSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVersion || !structure || !liveResult) return;
    if (!studentName.trim()) {
      notify(isAr ? 'يرجى إدخال اسم الطالب' : 'Student name is required', 'error');
      return;
    }
    if (unresolvedFlaggedAudits.length > 0) {
      notify(
        isAr
          ? `لا يمكن الحفظ قبل مراجعة وحسم (${unresolvedFlaggedAudits.length}) سؤالاً يحتوي على علامة X أو تظليل مزدوج.`
          : `Resolve all ${unresolvedFlaggedAudits.length} flagged X / multi-mark item(s) before saving.`,
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const totalFlaggedInSession = Object.values(rowAudits).filter(
        (a) => a.status === 'flagged_x' || a.status === 'flagged_multi' || a.status === 'flagged_ambiguous'
      ).length;

      const res = await apiFetch<{ submission: GradedSubmission }>('/api/submissions', {
        method: 'POST',
        body: JSON.stringify({
          examId: exam.id,
          versionId: activeVersion.id,
          versionLabel: activeVersion.versionLabel,
          studentName: studentName.trim(),
          studentSeatNo: studentSeatNo.trim(),
          objectiveScore: liveResult.objectiveScore,
          objectiveMax: structure.objectiveMaxMarks,
          manualEssayScore:
            structure.essayMaxMarks === 0 || essayPending
              ? 0
              : Math.max(0, Math.min(structure.essayMaxMarks, Number(manualEssayScore) || 0)),
          manualEssayMax: structure.essayMaxMarks,
          totalScore: liveResult.totalScore,
          totalMax: liveResult.totalMax,
          percentage: liveResult.percentage,
          answers: selectedAnswers,
          itemResults: liveResult.itemResults,
          gradedByMode: graderMode,
          flaggedReviewCount: totalFlaggedInSession,
          essayStatus:
            structure.essayMaxMarks === 0
              ? 'not_applicable'
              : essayPending
              ? 'pending_manual'
              : 'graded',
        }),
      });

      setSubmissions((prev) => [res.submission, ...prev]);
      resetCurrentPaper();
      notify(
        isAr
          ? `تم حفظ نتيجة ${res.submission.studentName}: ${res.submission.totalScore} / ${res.submission.totalMax}`
          : `Saved ${res.submission.studentName}: ${res.submission.totalScore} / ${res.submission.totalMax}`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    try {
      await apiFetch(`/api/submissions/${id}`, { method: 'DELETE' });
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
      if (inspectSubmission?.id === id) setInspectSubmission(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleSaveDelayedEssayScore = async (sub: GradedSubmission) => {
    setSavingEssayPatch(true);
    try {
      const clamped = Math.max(0, Math.min(sub.manualEssayMax || 0, Number(editingEssayScore) || 0));
      const res = await apiFetch<{ submission: GradedSubmission }>(`/api/submissions/${sub.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          manualEssayScore: clamped,
          essayStatus: 'graded',
        }),
      });
      setSubmissions((prev) => prev.map((item) => (item.id === sub.id ? res.submission : item)));
      if (inspectSubmission?.id === sub.id) setInspectSubmission(res.submission);
      setEditingEssaySubId(null);
      notify(
        isAr
          ? `تم تحديث درجة المقالي (${res.submission.manualEssayScore}/${res.submission.manualEssayMax}) والمجموع النهائي ${res.submission.totalScore}/${res.submission.totalMax}`
          : `Updated essay score (${res.submission.manualEssayScore}/${res.submission.manualEssayMax}) -> Total ${res.submission.totalScore}/${res.submission.totalMax}`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setSavingEssayPatch(false);
    }
  };

  const handleRunCalibrationDemo = async () => {
    if (!activeVersion || !structure) return;
    setScanning(true);
    try {
      const canvas = rawCanvasRef.current || document.createElement('canvas');
      rawCanvasRef.current = canvas;
      canvas.width = OMR_CANONICAL_W;
      canvas.height = OMR_CANONICAL_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setScanning(false);
        return;
      }

      // 1. Crisp A4 white sheet
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 2. Concentric 4-corner fiducial targets matching A4BubbleSheetRenderer
      const mm = OMR_PX_PER_MM;
      const drawFiducial = (pt: { x: number; y: number }) => {
        const cx = pt.x * mm;
        const cy = pt.y * mm;
        const outer = 7 * mm;
        const mid = 5 * mm;
        const inner = 3 * mm;
        ctx.fillStyle = '#020617';
        ctx.fillRect(cx - outer / 2, cy - outer / 2, outer, outer);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - mid / 2, cy - mid / 2, mid, mid);
        ctx.fillStyle = '#020617';
        ctx.fillRect(cx - inner / 2, cy - inner / 2, inner, inner);
      };
      drawFiducial(OMR_FIDUCIALS_MM.tl);
      drawFiducial(OMR_FIDUCIALS_MM.tr);
      drawFiducial(OMR_FIDUCIALS_MM.bl);
      drawFiducial(OMR_FIDUCIALS_MM.br);

      // 3. Real QR Code payload matching printed Bubble Sheet
      const qrPayload = JSON.stringify({
        type: 'OMR_BUBBLE_SHEET',
        examId: exam.id,
        version: activeVersion.versionLabel,
        seed: activeVersion.seed,
        page: scanPageIndex + 1,
        totalPages: structure.layout.pages.length,
      });
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, qrPayload, { width: Math.round(24 * mm), margin: 1 });
      const qrX = (isExamRtl ? 20 : 162) * mm;
      const qrY = 18 * mm;
      ctx.drawImage(qrCanvas, qrX, qrY, 24 * mm, 24 * mm);

      // 4. Student Seat Grid bubbles (shade '20260415' on Page 1)
      const demoSeat = '20260415';
      if (scanPageIndex === 0) {
        structure.layout.seatBubbles.forEach((colDigits, colIdx) => {
          const targetDigit = Number(demoSeat[colIdx] ?? -1);
          colDigits.forEach((b) => {
            const cx = b.cxMm * mm;
            const cy = b.cyMm * mm;
            const r = b.rMm * mm;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            if (b.digit === targetDigit) {
              ctx.beginPath();
              ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
              ctx.fillStyle = '#0f172a';
              ctx.fill();
            }
          });
        });
      }

      // 5. Render bubbles for the active page & inject clean + intentional X + multi-mark tests
      const pageRows = structure.layout.objectiveRows.filter((r) => r.pageIndex === scanPageIndex);
      pageRows.forEach((row, rIdx) => {
        row.bubbles.forEach((b) => {
          ctx.beginPath();
          ctx.arc(b.cxMm * mm, b.cyMm * mm, b.rMm * mm, 0, Math.PI * 2);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });

        const correctOptIdx = Math.max(
          0,
          row.bubbles.findIndex((b) => row.correctLabels.includes(b.label))
        );

        if (rIdx === 1 && row.bubbles.length >= 2) {
          // Deliberate X-mark (cross-out) without shading full interior -> triggers flagged_x
          const b = row.bubbles[correctOptIdx];
          const cx = b.cxMm * mm;
          const cy = b.cyMm * mm;
          const d = b.rMm * mm * 0.78;
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(cx - d, cy - d);
          ctx.lineTo(cx + d, cy + d);
          ctx.moveTo(cx + d, cy - d);
          ctx.lineTo(cx - d, cy + d);
          ctx.stroke();
        } else if (rIdx === 2 && row.bubbles.length >= 2) {
          // Deliberate double shading -> triggers flagged_multi
          [0, 1].forEach((optI) => {
            const b = row.bubbles[optI];
            ctx.beginPath();
            ctx.arc(b.cxMm * mm, b.cyMm * mm, b.rMm * mm * 0.88, 0, Math.PI * 2);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
          });
        } else if (row.bubbles.length > 0) {
          const pickIdx = rIdx === 3 && row.bubbles.length > 1 ? (correctOptIdx + 1) % row.bubbles.length : correctOptIdx;
          const b = row.bubbles[pickIdx];
          ctx.beginPath();
          ctx.arc(b.cxMm * mm, b.cyMm * mm, b.rMm * mm * 0.88, 0, Math.PI * 2);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
        }
      });

      setRawImageUrl(canvas.toDataURL('image/png'));
      if (!studentName.trim()) {
        setStudentName(isAr ? 'طالب معايرة OMR تجريبي' : 'OMR Calibration Student');
      }
      setStudentSeatNo('');
      executeOmrPipeline(canvas, structure, scanPageIndex);
    } catch (err) {
      setScanning(false);
      notify(err instanceof Error ? err.message : 'Calibration error', 'error');
    }
  };

  const handleExportResultsCsv = () => {
    if (submissions.length === 0) return;
    const headers = [
      'Student Name',
      'Seat No',
      'Form',
      'Objective Score',
      'Objective Max',
      'Manual Essay Score',
      'Essay Max',
      'Essay Status',
      'Total Score',
      'Total Max',
      'Percentage %',
      'Manual OMR Flags Reviewed',
      'Mode',
      'Graded At',
    ];
    const escCsv = (val: string | number) => {
      const s = String(val ?? '');
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const rows = submissions.map((s) => [
      escCsv(s.studentName),
      escCsv(s.studentSeatNo),
      escCsv(s.versionLabel),
      s.objectiveScore,
      s.objectiveMax,
      s.manualEssayScore,
      s.manualEssayMax,
      escCsv(s.essayStatus || 'not_applicable'),
      s.totalScore,
      s.totalMax,
      s.percentage,
      s.flaggedReviewCount || 0,
      escCsv(s.gradedByMode),
      escCsv(s.createdAt),
    ]);
    const csv = '\uFEFF' + [headers.map(escCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam.title.replace(/\s+/g, '_')}_grades.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compute analytics across saved submissions
  const analytics = useMemo(() => {
    if (submissions.length === 0) return null;
    const avgPct =
      Math.round((submissions.reduce((sum, s) => sum + s.percentage, 0) / submissions.length) * 10) / 10;
    const highest = Math.max(...submissions.map((s) => s.totalScore));
    const passCount = submissions.filter((s) => s.percentage >= 50).length;
    const passRate = Math.round((passCount / submissions.length) * 100);

    const questionStats = new Map<string, { numLabel: string; total: number; wrong: number }>();
    submissions.forEach((s) => {
      s.itemResults.forEach((ir) => {
        const cur = questionStats.get(ir.numLabel) || { numLabel: ir.numLabel, total: 0, wrong: 0 };
        cur.total += 1;
        if (!ir.isCorrect) cur.wrong += 1;
        questionStats.set(ir.numLabel, cur);
      });
    });

    const mostMissed = Array.from(questionStats.values())
      .map((st) => ({
        ...st,
        errorPct: Math.round((st.wrong / Math.max(1, st.total)) * 100),
      }))
      .sort((a, b) => b.errorPct - a.errorPct)
      .slice(0, 6);

    return { avgPct, highest, passRate, mostMissed };
  }, [submissions]);

  const pendingEssayCount = useMemo(
    () => submissions.filter((s) => s.essayStatus === 'pending_manual').length,
    [submissions]
  );

  const flaggedSubCount = useMemo(
    () => submissions.filter((s) => (s.flaggedReviewCount || 0) > 0).length,
    [submissions]
  );

  const filteredSubmissions = useMemo(() => {
    const q = gradebookSearch.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (gradebookFilter === 'pending_manual' && sub.essayStatus !== 'pending_manual') return false;
      if (gradebookFilter === 'flagged' && (sub.flaggedReviewCount || 0) === 0) return false;
      if (q) {
        const hay = `${sub.studentName} ${sub.studentSeatNo} ${sub.versionLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, gradebookFilter, gradebookSearch]);

  return (
    <div className="space-y-6 pb-16">
      <div className={inspectSubmission ? 'space-y-6 print:hidden' : 'space-y-6'}>
      {/* Open Architectural Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <BackIcon className="w-4 h-4" />
            <span>{pickDialect(dialect, 'العودة للمجلد', 'رجوع للمجلد', 'Back to Folder')}</span>
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              {pickDialect(
                dialect,
                'التصحيح البصري الدقيق للبابل شيت والأسئلة الاختيارية',
                'التصحيح البصري الدقيق للبابل شيت والأسئلة الاختيارية',
                'Precision Optical OMR & Objective Auto-Grader'
              )}
            </h1>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{exam.title}</div>
          </div>
        </div>

        {submissions.length > 0 && (
          <button
            type="button"
            onClick={handleExportResultsCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{pickDialect(dialect, 'تصدير كشف الدرجات (Excel / CSV)', 'نزّل كشف الدرجات (Excel / CSV)', 'Export Gradebook CSV')}</span>
          </button>
        )}
      </div>

      {/* Zero-Guess Precision Architectural Strip */}
      <div className="border-s-2 border-blue-700 dark:border-blue-400 ps-4 py-1 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700 dark:text-blue-400" />
        <div className="space-y-1 leading-relaxed">
          <div className="font-bold text-slate-950 dark:text-white">
            {pickDialect(
              dialect,
              'ضمان دقة الدرجات (صفر تخمين): الأسئلة المشطوبة أو المعلّمة بـ (X) تُحوَّل للمراجعة اليدوية فوراً',
              'دقة درجات ١٠٠٪ (من غير تخمين): أي سؤال مشطوب أو عليه (X) بيتحوّل لمراجعتك فوراً',
              'Zero-Guess Precision Policy: X-Marks, Cross-Outs & Double Shading Are Held for Teacher Review'
            )}
          </div>
          <div>
            {isAr
              ? 'يعتمد المصحح على ضبط الزوايا الأربع هندسياً وقراءة رمز QR تلقائياً. أي سؤال يضع فيه الطالب علامة (X) أو يشطب دائرة أو يظلل أكثر من خيار لا يُحتسب تلقائياً بل يُعرض للمعلم مع صورة مكبّرة لحسمه. أما الأسئلة المقالية فتُستثنى تماماً وتُصحح يدوياً من كراسة المقالي المنفصلة.'
              : 'Uses 4-corner perspective rectification and QR form matching. Any bubble with an X-mark, cross-out, or multiple shades is never guessed—it surfaces a zoomed crop for manual decision. Essay items are strictly excluded for separate manual grading.'}
          </div>
        </div>
      </div>

      {savedVersions.length === 0 ? (
        <div className="p-12 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-4">
          <ScanLine className="w-10 h-10 mx-auto text-slate-400" />
          <div className="space-y-1">
            <h2 className="text-base font-bold">
              {isAr ? 'قم بتوليد نماذج الامتحان أولاً لبدء التصحيح الآلي' : 'Generate Exam Forms First'}
            </h2>
            <p className="text-xs text-slate-500">
              {isAr
                ? 'لضمان تطابق مفاتيح الإجابة مع نموذج كل طالب (أ، ب، ج...)، افتح مولّد النماذج وأنشئ نماذجك أولاً.'
                : 'Generate at least one exam form so the auto-grader can match each student paper against its exact key.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToGenerator}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-700 text-white"
          >
            <span>{isAr ? 'الانتقال إلى مولّد النماذج' : 'Open Version Generator'}</span>
          </button>
        </div>
      ) : activeVersion && structure && liveResult && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Grader Workbench */}
          <form
            onSubmit={handleSaveSubmission}
            className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5"
          >
            {/* Select Version + Grader Mode */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold">{isAr ? 'نموذج الطالب:' : 'Student Form:'}</span>
                {savedVersions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVersionId(v.id);
                      setSelectedAnswers({});
                      setRowAudits({});
                      setResolvedFlags({});
                      setScanReport(null);
                      setActiveItemIdx(0);
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                      v.id === activeVersion.id
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAr ? `نموذج (${v.versionLabel})` : `Form (${v.versionLabel})`}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setGraderMode('omr_scan')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold ${
                    graderMode === 'omr_scan'
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مسح ورقة البابل شيت OMR' : 'Optical OMR Scan'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGraderMode('quick_tap')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold ${
                    graderMode === 'quick_tap'
                      ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>{isAr ? 'نقر سريع / كيبورد' : 'Fast Tap / Keys'}</span>
                </button>
              </div>
            </div>

            {/* Student Name & Seat */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">{isAr ? 'اسم الطالب *' : 'Student Name *'}</span>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={isAr ? 'مثال: أحمد محمد علي' : 'e.g. Omar Hassan'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold flex items-center justify-between">
                  <span>{isAr ? 'رقم الجلوس / الرقم الجامعي' : 'Seat / Student ID'}</span>
                  {scanReport?.detectedSeatNo && (
                    <span className="text-[10px] font-normal text-blue-700 dark:text-blue-400">
                      {scanReport.seatUncertainDigits > 0
                        ? isAr
                          ? 'مقروء آلياً — راجع (?)'
                          : 'Auto-read — check (?)'
                        : isAr
                        ? 'مقروء من البابل شيت'
                        : 'Auto-read from sheet'}
                    </span>
                  )}
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={studentSeatNo}
                  onChange={(e) => setStudentSeatNo(e.target.value)}
                  placeholder="e.g. 20260415"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
            </div>

            {/* OMR Image Upload / Optical Alignment & Visual Audit Panel */}
            {graderMode === 'omr_scan' && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold">
                      {isAr
                        ? 'ارفع صورة ورقة البابل شيت أو الصقها (Ctrl+V) أو صوّرها بالكاميرا'
                        : 'Upload, Paste (Ctrl+V), or Capture Filled OMR Bubble Sheet'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isAr
                        ? 'يتم التعرف على النموذج من QR ومحاذاة الزوايا الأربع وفحص علامات X والشطب تلقائياً.'
                        : 'Auto-detects form QR, rectifies 4 corners, and isolates X-marks or multi-shaded rows.'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {structure.layout.pages.length > 1 && (
                      <select
                        value={scanPageIndex}
                        onChange={(e) => setScanPageIndex(Number(e.target.value))}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        {structure.layout.pages.map((pg) => (
                          <option key={pg.pageIndex} value={pg.pageIndex}>
                            {isAr ? `صفحة التظليل ${pg.pageNumber} من ${pg.totalPages}` : `OMR Page ${pg.pageNumber}/${pg.totalPages}`}
                          </option>
                        ))}
                      </select>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white cursor-pointer whitespace-nowrap shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{scanning ? (isAr ? 'جاري الفحص...' : 'Scanning...') : isAr ? 'اختيار صورة / كاميرا' : 'Upload / Camera'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleOmrImageUpload}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={scanning || structure.objectiveItems.length === 0}
                      onClick={handleRunCalibrationDemo}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                      title={isAr ? 'توليد ورقة بابل شيت مظللة قياسياً + علامة X وتظليل مزدوج لاختبار دقة الفحص فوراً' : 'Generate synthetic filled sheet with X-mark & multi-mark to test OMR precision'}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{isAr ? 'محاكاة ورقة فحص OMR' : 'Run OMR Calibration Test'}</span>
                    </button>
                  </div>
                </div>

                {/* QR & Alignment Diagnostics Bar */}
                {scanReport && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                        <QrCode className="w-3.5 h-3.5 text-blue-600" />
                        {scanReport.qrPayload?.version
                          ? isAr
                            ? `QR: نموذج (${scanReport.qrPayload.version})`
                            : `QR: Form (${scanReport.qrPayload.version})`
                          : isAr
                          ? 'لم يُرصد QR واضح (المطابقة حسب النموذج المحدد)'
                          : 'No QR read (using selected Form)'}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          scanReport.alignmentConfidence >= 0.7
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {isAr
                          ? `دقة محاذاة الزوايا الأربع: ${Math.round(scanReport.alignmentConfidence * 100)}%`
                          : `4-Corner Alignment: ${Math.round(scanReport.alignmentConfidence * 100)}%`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowOverlayView((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{showOverlayView ? (isAr ? 'الصورة الأصلية' : 'Original Photo') : isAr ? 'معاينة التدقيق' : 'Audit Overlay'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCornerEditor((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-semibold ${
                          showCornerEditor
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900'
                        }`}
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>{isAr ? 'ضبط الزوايا يدوياً' : 'Adjust 4 Corners'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {qrMismatchExam && (
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs text-red-900 dark:text-red-200 flex items-center gap-2 font-bold">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>
                      {isAr
                        ? 'تنبيه أمني: رمز QR في الصورة لا يطابق هذا الامتحان — تأكد من رفع الورقة الصحيحة!'
                        : 'QR Mismatch: This sheet belongs to a different exam folder!'}
                    </span>
                  </div>
                )}

                {/* Interactive 4-Corner Draggable Alignment Calibration OR Audit Overlay Preview */}
                {showCornerEditor && rawImageUrl && cornerPoints ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800">
                      <span>
                        {isAr
                          ? 'اسحب الدوائر الأربع (TL, TR, BL, BR) فوق مربعات الزوايا السوداء في الورقة ثم اضغط إعادة المسح.'
                          : 'Drag the 4 corner targets onto the black corner squares, then click Re-Scan.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (rawCanvasRef.current && structure && cornerPoints) {
                            executeOmrPipeline(rawCanvasRef.current, structure, scanPageIndex, cornerPoints);
                            setShowCornerEditor(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-700 text-white font-bold shrink-0"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{isAr ? 'إعادة المسح بالزوايا المضبوطة' : 'Re-Scan Aligned'}</span>
                      </button>
                    </div>
                    <div
                      ref={cornerStageRef}
                      onPointerMove={handleCornerPointerMove}
                      onPointerUp={() => setDraggingCorner(null)}
                      onPointerLeave={() => setDraggingCorner(null)}
                      className="relative max-w-md mx-auto select-none touch-none border border-slate-300 dark:border-slate-700 rounded overflow-hidden bg-white"
                    >
                      <img src={rawImageUrl} alt="Corner Calibration" className="w-full h-auto block pointer-events-none" />
                      {(['tl', 'tr', 'bl', 'br'] as const).map((key) => {
                        const pt = cornerPoints[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onPointerDown={(e) => {
                              e.preventDefault();
                              setDraggingCorner(key);
                            }}
                            style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-blue-600 bg-blue-500/35 text-[9px] font-bold text-white flex items-center justify-center cursor-move shadow"
                          >
                            {key.toUpperCase()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (scanReport?.overlayPreviewDataUrl || rawImageUrl) && (
                  <div className="space-y-1.5">
                    <img
                      src={
                        showOverlayView && scanReport?.overlayPreviewDataUrl
                          ? scanReport.overlayPreviewDataUrl
                          : rawImageUrl
                      }
                      alt="Scanned Bubble Sheet"
                      className="max-h-72 mx-auto rounded border border-slate-300 dark:border-slate-700 object-contain bg-white"
                    />
                    {showOverlayView && scanReport?.overlayPreviewDataUrl && (
                      <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] text-slate-500">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {isAr ? 'أخضر: إجابة نظيفة صحيحة' : 'Green: Clean Correct'}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-red-700 dark:text-red-400">
                          {isAr ? 'أحمر: إجابة نظيفة خاطئة' : 'Red: Clean Wrong'}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          {isAr ? 'برتقالي (X): علامة X / شطب / تعدد — مراجعة يدوية' : 'Amber (X): X-Mark / Multi — Manual Review'}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Mandatory Manual Audit Alert Banner when X-marks / Multi-marks Detected */}
            {unresolvedFlaggedAudits.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-2 text-xs text-amber-950 dark:text-amber-200">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {isAr
                      ? `مطلوب حسم المعلم يدوياً لـ (${unresolvedFlaggedAudits.length}) سؤال — لا يُسمح بالتخمين الآلي`
                      : `Manual Teacher Review Required for ${unresolvedFlaggedAudits.length} Item(s)`}
                  </span>
                </div>
                <div className="leading-relaxed">
                  {isAr
                    ? `الأسئلة التالية تحتوي على علامة (X) أو شطب أو تظليل أكثر من دائرة أو أثر مسح غير مكتمل: (${unresolvedFlaggedAudits
                        .map((a) => `س${a.numLabel}`)
                        .join('، ')}). راجع الصورة المكبّرة لكل سؤال أدناه واختر الإجابة المعتمدة أو اعتبره ملغى.`
                    : `Questions (${unresolvedFlaggedAudits
                        .map((a) => `Q${a.numLabel}`)
                        .join(', ')}) contain X-marks, cross-outs, or ambiguous shading. Inspect the zoomed crop on each row below before saving.`}
                </div>
              </div>
            )}

            {/* Keyboard shortcut hint */}
            {graderMode === 'quick_tap' && structure.objectiveItems.length > 0 && (
              <div className="text-[11px] text-slate-500 flex items-center justify-between bg-slate-50 dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <span>
                  {isAr
                    ? 'اختصار فائق السرعة: اضغط المفاتيح (1، 2، 3، 4) أو (A, B, C, D) من الكيبورد وسينتقل المؤشر للسؤال التالي تلقائياً!'
                    : 'Pro speed tip: press keys (1-4) or (A-D) to pick an answer and auto-advance to the next question.'}
                </span>
              </div>
            )}

            {/* Objective Items Rapid Selector & Audit Inspector */}
            {structure.objectiveItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                {isAr
                  ? 'هذا الامتحان لا يحتوي على أسئلة موضوعية (اختياري أو صح/خطأ) — جميع أسئلته مقالية للتصحيح البشري.'
                  : 'This exam has no objective questions — all items are subjective/essay for human grading.'}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pe-1">
                {structure.objectiveItems.map((item, idx) => {
                  const selectedRaw = selectedAnswers[item.key] || '';
                  const selectedTokens = selectedRaw
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const resItem = liveResult.itemResults[idx];
                  const audit = rowAudits[item.key];
                  const isFlagged =
                    audit &&
                    (audit.status === 'flagged_x' ||
                      audit.status === 'flagged_multi' ||
                      audit.status === 'flagged_ambiguous') &&
                    !resolvedFlags[item.key];
                  const isResolved = audit && resolvedFlags[item.key];
                  const isActiveRow = idx === activeItemIdx && graderMode === 'quick_tap';

                  return (
                    <div
                      key={item.key}
                      onClick={() => setActiveItemIdx(idx)}
                      className={`p-3 rounded-lg border transition-colors space-y-2 ${
                        isFlagged
                          ? 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/25'
                          : isActiveRow
                          ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-slate-950 dark:text-white tabular-nums">
                              {isExamRtl ? `س${item.numLabel}` : `Q${item.numLabel}`}
                            </span>
                            {isFlagged && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                                <FileWarning className="w-3.5 h-3.5" />
                                <span>{isAr ? 'مراجعة يدوية (X / تعدد)' : 'Manual Audit Required'}</span>
                              </span>
                            )}
                            {isResolved && (
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                                {isAr ? 'تم حسمه يدوياً' : 'Manually Resolved'}
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500 truncate">{item.stemPreview}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.optionLabels.map((lbl) => {
                            const isPicked = selectedTokens.includes(lbl);
                            const isCorrectLbl = item.correctLabels.includes(lbl);
                            let btnClass =
                              'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';
                            if (isPicked && isCorrectLbl) {
                              btnClass = 'bg-emerald-600 text-white border-emerald-600';
                            } else if (isPicked && !isCorrectLbl) {
                              btnClass = 'bg-red-600 text-white border-red-600';
                            }
                            return (
                              <button
                                key={lbl}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectOption(item.key, lbl, item.kind === 'mcq_multi', idx);
                                }}
                                className={`min-w-8 h-8 px-2 rounded-lg border text-xs font-bold transition-colors ${btnClass}`}
                              >
                                {lbl}
                              </button>
                            );
                          })}

                          <span className="text-[11px] font-mono w-14 text-end tabular-nums text-slate-500">
                            {resItem ? `${resItem.marksEarned}/${item.marks}` : `0/${item.marks}`}
                          </span>
                        </div>
                      </div>

                      {/* Zoomed Row Crop & Explicit Flag Reason for X-marks / Multi-marks */}
                      {audit && (isFlagged || audit.status === 'flagged_x' || audit.status === 'flagged_multi' || audit.status === 'flagged_ambiguous') && (
                        <div className="pt-2 border-t border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                          <div className="space-y-1 flex-1 min-w-[200px]">
                            <div className="font-semibold text-amber-900 dark:text-amber-200">
                              {isAr ? audit.flagReasonAr : audit.flagReasonEn}
                            </div>
                            {isFlagged && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleResolveFlagAsBlank(item.key, idx);
                                }}
                                className="px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 font-semibold hover:bg-amber-100"
                              >
                                {isAr ? 'اعتماد السؤال فارغاً / ملغى (0 درجة)' : 'Confirm Blank / Cancelled (0 pts)'}
                              </button>
                            )}
                          </div>
                          {audit.rowCropDataUrl && (
                            <img
                              src={audit.rowCropDataUrl}
                              alt={`Row ${item.numLabel} crop`}
                              className="h-10 rounded border border-amber-300 dark:border-amber-700 bg-white object-contain"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Separate Essay Manual Score Section + Live Total */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {isAr ? 'درجة الأسئلة الموضوعية (آلياً):' : 'Objective Auto Score:'}{' '}
                    <strong className="text-slate-950 dark:text-white tabular-nums">
                      {liveResult.objectiveScore} / {structure.objectiveMaxMarks}
                    </strong>
                  </div>

                  {structure.essayMaxMarks > 0 && (
                    <div className="space-y-1.5 text-xs">
                      <div className="text-[11px] text-slate-500">
                        {isAr
                          ? `الأسئلة المقالية (${structure.layout.essayRows
                              .map((r) => `س${r.numLabel}`)
                              .join('، ')}) — تُصحح يدوياً من كراسة المقالي المنفصلة:`
                          : `Essay Questions (${structure.layout.essayRows
                              .map((r) => `Q${r.numLabel}`)
                              .join(', ')}) — Human Scoring:`}
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2">
                          <span className="font-semibold">
                            {isAr
                              ? `درجة المقالي (من ${structure.essayMaxMarks}):`
                              : `Manual Essay Score (max ${structure.essayMaxMarks}):`}
                          </span>
                          <input
                            type="number"
                            disabled={essayPending}
                            min={0}
                            max={structure.essayMaxMarks}
                            step={0.5}
                            value={essayPending ? 0 : manualEssayScore}
                            onChange={(e) => setManualEssayScore(Number(e.target.value))}
                            className="w-20 px-2 py-1 text-sm font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums disabled:opacity-50"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={essayPending}
                            onChange={(e) => setEssayPending(e.target.checked)}
                          />
                          <span>{isAr ? 'حفظ درجة البابل شيت الآن والمقالي يُصحح لاحقاً' : 'Save OMR now, grade essay later'}</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-end tabular-nums">
                    <div className="text-[11px] text-slate-500">{isAr ? 'المجموع النهائي' : 'Total Score'}</div>
                    <div className="text-xl font-bold text-blue-700 dark:text-blue-400">
                      {liveResult.totalScore} / {liveResult.totalMax}{' '}
                      <span className="text-xs font-semibold">({liveResult.percentage}%)</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving || unresolvedFlaggedAudits.length > 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>
                      {saving
                        ? '...'
                        : unresolvedFlaggedAudits.length > 0
                        ? isAr
                          ? `راجع (${unresolvedFlaggedAudits.length}) معلق أولاً`
                          : `Review (${unresolvedFlaggedAudits.length}) Flagged`
                        : isAr
                        ? 'حفظ الدرجة للطالب'
                        : 'Save Student Grade'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Right Column: Analytics & Saved Gradebook */}
          <div className="lg:col-span-5 space-y-5">
            {/* Unified Hairline Summary KPI Ledger */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 overflow-hidden">
              <div className="p-4">
                <div className="text-[11px] text-slate-500 font-semibold">{pickDialect(dialect, 'عدد المصححين', 'عدد المصححين', 'Graded')}</div>
                <div className="text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums mt-1">{submissions.length}</div>
              </div>
              <div className="p-4">
                <div className="text-[11px] text-slate-500 font-semibold">{pickDialect(dialect, 'المتوسط العام', 'المتوسط العام', 'Average')}</div>
                <div className="text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums mt-1">
                  {analytics ? `${analytics.avgPct}%` : '—'}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[11px] text-slate-500 font-semibold">{pickDialect(dialect, 'نسبة النجاح', 'نسبة النجاح', 'Pass Rate')}</div>
                <div className="text-2xl font-extrabold tabular-nums mt-1 text-emerald-600 dark:text-emerald-400">
                  {analytics ? `${analytics.passRate}%` : '—'}
                </div>
              </div>
            </div>

            {/* Most Missed Questions Analysis */}
            {analytics && analytics.mostMissed.length > 0 && (
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <h2>{isAr ? 'تحليل الأسئلة الأكثر خطأً لدى الطلاب' : 'Most Missed Objective Items'}</h2>
                </div>
                <div className="space-y-2 text-xs">
                  {analytics.mostMissed.map((m) => (
                    <div key={m.numLabel} className="space-y-1">
                      <div className="flex justify-between tabular-nums">
                        <span className="font-semibold">
                          {isExamRtl ? `سؤال ${m.numLabel}` : `Question ${m.numLabel}`}
                        </span>
                        <span className="text-slate-500">
                          {m.errorPct}% {isAr ? 'خطأ' : 'missed'} ({m.wrong}/{m.total})
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded"
                          style={{ width: `${m.errorPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Saved Submissions Table & Delayed Essay Grading */}
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{isAr ? 'سجل درجات الطلاب المصححين' : 'Graded Student Records'}</span>
                </h2>
                {submissions.length > 0 && (
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {isAr
                      ? `معلق للمقالي: ${pendingEssayCount} · مراجعة X: ${flaggedSubCount}`
                      : `Pending essay: ${pendingEssayCount} · X audited: ${flaggedSubCount}`}
                  </span>
                )}
              </div>

              {submissions.length > 0 && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                    <input
                      type="search"
                      value={gradebookSearch}
                      onChange={(e) => setGradebookSearch(e.target.value)}
                      placeholder={isAr ? 'ابحث باسم الطالب أو رقم الجلوس أو النموذج...' : 'Search by student, seat, or form...'}
                      className="w-full ps-8 pe-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {(
                      [
                        ['all', isAr ? `الكل (${submissions.length})` : `All (${submissions.length})`],
                        ['pending_manual', isAr ? `بانتظار المقالي (${pendingEssayCount})` : `Pending Essay (${pendingEssayCount})`],
                        ['flagged', isAr ? `روجع X (${flaggedSubCount})` : `Audited X (${flaggedSubCount})`],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setGradebookFilter(key)}
                        className={`px-2.5 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                          gradebookFilter === key
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loadingSubs ? (
                <div className="h-24 bg-slate-100 dark:bg-slate-800/70 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500">
                  {isAr ? 'جاري تحميل السجلات...' : 'Loading records...'}
                </div>
              ) : submissions.length === 0 ? (
                <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                  {isAr ? 'لم يتم تصحيح أي ورقة طالب بعد.' : 'No graded papers saved yet.'}
                </div>
              ) : filteredSubmissions.length === 0 ? (
                <div className="text-xs text-slate-500 py-5 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                  {isAr ? 'لا توجد نتائج مطابقة للبحث أو التصفية.' : 'No matching student records.'}
                </div>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pe-1">
                  {filteredSubmissions.map((sub) => {
                    const isEditingEssay = editingEssaySubId === sub.id;
                    return (
                      <div
                        key={sub.id}
                        className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              {sub.studentName}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {isAr ? `نموذج (${sub.versionLabel})` : `Form (${sub.versionLabel})`}
                              {sub.studentSeatNo ? ` · #${sub.studentSeatNo}` : ''}
                              {sub.essayStatus === 'pending_manual' && (
                                <span className="text-amber-700 dark:text-amber-400 font-semibold">
                                  {' · '}
                                  {isAr ? 'بانتظار رصد المقالي' : 'Essay pending'}
                                </span>
                              )}
                              {sub.essayStatus === 'graded' && sub.manualEssayMax > 0 && (
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  {' · '}
                                  {isAr ? `مقالي ${sub.manualEssayScore}/${sub.manualEssayMax}` : `Essay ${sub.manualEssayScore}/${sub.manualEssayMax}`}
                                </span>
                              )}
                              {(sub.flaggedReviewCount || 0) > 0 && (
                                <span>
                                  {' · '}
                                  {isAr ? `روجع ${sub.flaggedReviewCount} X` : `${sub.flaggedReviewCount} audited`}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <div className="text-end">
                              <div className="font-bold text-blue-700 dark:text-blue-400">
                                {sub.totalScore} / {sub.totalMax}
                              </div>
                              <div className="text-[10px] text-slate-500">{sub.percentage}%</div>
                            </div>
                            {sub.manualEssayMax > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingEssay) {
                                    setEditingEssaySubId(null);
                                  } else {
                                    setEditingEssaySubId(sub.id);
                                    setEditingEssayScore(sub.manualEssayScore || 0);
                                  }
                                }}
                                className={`px-2 py-1 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                  sub.essayStatus === 'pending_manual'
                                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                                title={isAr ? 'رصد أو تعديل درجة المقالي' : 'Grade / Edit Essay Score'}
                              >
                                <span className="inline-flex items-center gap-1">
                                  <Edit3 className="w-3 h-3" />
                                  <span>
                                    {sub.essayStatus === 'pending_manual'
                                      ? isAr
                                        ? 'رصد المقالي'
                                        : 'Grade Essay'
                                      : isAr
                                      ? 'تعديل المقالي'
                                      : 'Edit Essay'}
                                  </span>
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setInspectSubmission(sub)}
                              className="p-1 text-slate-500 hover:text-blue-700 dark:hover:text-blue-400"
                              title={isAr ? 'كشف تفاصيل الإجابات والطباعة' : 'Inspect & Print Slip'}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubmission(sub.id)}
                              className="p-1 text-slate-400 hover:text-red-600"
                              title={isAr ? 'حذف السجل' : 'Delete Record'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Delayed Manual Essay Inline Editor */}
                        {isEditingEssay && sub.manualEssayMax > 0 && (
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {isAr ? `درجة المقالي (من ${sub.manualEssayMax}):` : `Essay Score (max ${sub.manualEssayMax}):`}
                              </span>
                              <input
                                type="number"
                                min={0}
                                max={sub.manualEssayMax}
                                step={0.5}
                                value={editingEssayScore}
                                onChange={(e) => setEditingEssayScore(Number(e.target.value))}
                                className="w-20 px-2 py-1 text-xs font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={savingEssayPatch}
                                onClick={() => handleSaveDelayedEssayScore(sub)}
                                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold disabled:opacity-50"
                              >
                                {savingEssayPatch ? '...' : isAr ? 'حفظ الدرجة' : 'Save Score'}
                              </button>
                              <button
                                type="button"
                                disabled={savingEssayPatch}
                                onClick={() => setEditingEssaySubId(null)}
                                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-semibold"
                              >
                                {isAr ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Printable Student Grade Slip & Detailed OMR Item Audit Modal */}
      {inspectSubmission && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4 print:static print:bg-white print:p-0"
          onClick={() => setInspectSubmission(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 print:max-h-none print:overflow-visible print:shadow-none print:border-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {exam.title} · {isAr ? `نموذج (${inspectSubmission.versionLabel})` : `Form (${inspectSubmission.versionLabel})`}
                </div>
                <h3 className="text-lg font-bold text-slate-950 dark:text-white mt-0.5">
                  {inspectSubmission.studentName}
                  {inspectSubmission.studentSeatNo ? ` · #${inspectSubmission.studentSeatNo}` : ''}
                </h3>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                  {inspectSubmission.gradedByMode === 'omr_scan'
                    ? isAr
                      ? 'تم التصحيح عبر المسح البصري OMR'
                      : 'Graded via Optical OMR Scan'
                    : isAr
                    ? 'تم التصحيح عبر النقر السريع'
                    : 'Graded via Fast Tap'}
                  {' · '}
                  {new Date(inspectSubmission.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? 'طباعة تقرير الطالب' : 'Print Report'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectSubmission(null)}
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">{isAr ? 'درجة الموضوعي' : 'Objective Score'}</div>
                <div className="text-lg font-bold mt-0.5">
                  {inspectSubmission.objectiveScore} / {inspectSubmission.objectiveMax}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">{isAr ? 'درجة المقالي' : 'Essay Score'}</div>
                <div className="text-lg font-bold mt-0.5">
                  {inspectSubmission.manualEssayMax > 0
                    ? `${inspectSubmission.manualEssayScore} / ${inspectSubmission.manualEssayMax}`
                    : isAr
                    ? 'لا يوجد'
                    : 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">{isAr ? 'المجموع النهائي' : 'Total Score'}</div>
                <div className="text-lg font-bold text-blue-700 dark:text-blue-400 mt-0.5">
                  {inspectSubmission.totalScore} / {inspectSubmission.totalMax}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">{isAr ? 'النسبة المئوية' : 'Percentage'}</div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {inspectSubmission.percentage}%
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="p-2.5 text-start">{isAr ? 'السؤال' : 'Item'}</th>
                    <th className="p-2.5 text-start">{isAr ? 'إجابة الطالب' : 'Student Answer'}</th>
                    <th className="p-2.5 text-start">{isAr ? 'مفتاح الإجابة' : 'Answer Key'}</th>
                    <th className="p-2.5 text-start">{isAr ? 'حالة الفحص' : 'Audit Status'}</th>
                    <th className="p-2.5 text-end">{isAr ? 'الدرجة' : 'Score'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {inspectSubmission.itemResults.map((ir) => (
                    <tr key={ir.key} className={ir.isCorrect ? '' : 'bg-red-50/40 dark:bg-red-950/15'}>
                      <td className="p-2.5 font-bold">{isExamRtl ? `س${ir.numLabel}` : `Q${ir.numLabel}`}</td>
                      <td className="p-2.5 font-semibold">{ir.selectedLabel}</td>
                      <td className="p-2.5 font-semibold text-emerald-700 dark:text-emerald-400">{ir.correctLabel}</td>
                      <td className="p-2.5 text-[11px]">
                        {ir.status === 'manual_resolved'
                          ? isAr
                            ? 'تم حسمه يدوياً'
                            : 'Manually Resolved'
                          : ir.status === 'flagged_x' || ir.status === 'flagged_multi' || ir.status === 'flagged_ambiguous'
                          ? ir.flagReason || (isAr ? 'مراجعة X' : 'Flagged')
                          : ir.status === 'blank'
                          ? isAr
                            ? 'فارغ'
                            : 'Blank'
                          : ir.isCorrect
                          ? isAr
                            ? 'صحيح'
                            : 'Correct'
                          : isAr
                          ? 'خطأ'
                          : 'Wrong'}
                      </td>
                      <td className="p-2.5 text-end font-mono font-bold">
                        {ir.marksEarned} / {ir.marksMax}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
