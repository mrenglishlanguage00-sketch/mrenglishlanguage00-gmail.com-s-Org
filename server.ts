import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  AcademicPresetKey,
  AddonLibrary,
  AlgebraDiagramRecord,
  ChemistryDiagramRecord,
  ExamExportRecord,
  ExamFolder,
  ExamTemplateConfig,
  ExamVersion,
  GradedSubmission,
  PhysicsDiagramRecord,
  PlaneGeometryShapeRecord,
  Purchase,
  Question,
  QuestionBank,
  QuestionImageSize,
  TeacherCustomTemplate,
  TeacherPreferences,
  UserProfile,
} from './src/types/exam.ts';
import type { BookletExportRecord, BookletRecord } from './src/types/booklet.ts';
import { buildDefaultBookletLibrarySettings } from './src/lib/bookletPresets.ts';
import {
  buildDefaultAlgebraLibrarySettings,
  buildDefaultChemistryLibrarySettings,
  buildDefaultPhysicsLibrarySettings,
  buildDefaultPlaneGeometrySettings,
  buildDefaultPreferencesForTeacher,
  buildTemplateFromPreset,
} from './src/lib/templatePresets.ts';
import {
  buildSessionContextBinding,
  checkLoginBlock,
  clearFailedLogins,
  clearSessionCookie,
  computeVersionIntegrityDigest,
  createHumanChallenge,
  createRateLimiter,
  csrfOriginGuard,
  decryptJsonWithPassphrase,
  encryptJsonWithPassphrase,
  extractTokenFromRequest,
  generateSecureOtpCode,
  getActiveSecurityLocks,
  getRequestClientIp,
  hashOtpToken,
  hashPassword,
  isSessionContextValid,
  recordFailedLogin,
  setSessionCookie,
  signSessionToken,
  validateQuadrupleArabicName,
  verifyHumanChallenge,
  verifyOtpHash,
  verifyPassword,
  verifySessionToken,
  verifyTurnstileToken,
} from './server/auth.ts';
import {
  getMailerDiagnostics,
  sendAccountStatusNotificationEmail,
  sendEmailVerificationOtpEmail,
  sendPasswordResetOtpEmail,
} from './server/mailer.ts';
import {
  downloadBinaryFromSupabaseStorage,
  ensureSupabaseStorageBuckets,
  pullSnapshotFromSupabase,
  resolveSupabaseCredentials,
  syncSnapshotToSupabase,
  uploadBinaryToSupabaseStorage,
  verifySupabaseCloudConnection,
} from './server/supabaseBridge.ts';
import {
  banDeviceInDb,
  clearThreatScoreForDevice,
  checkExamDataBurst,
  deviceBanGateMiddleware,
  extractDeviceIdentity,
  intrusionTrapMiddleware,
  recordSecurityIncident,
  scanImageBufferForPolyglotSignatures,
} from './server/securityShield.ts';
import {
  createDatabaseBackup,
  createSanitizedDbSnapshot,
  createTeacherExportBundle,
  ensureDataDirs,
  inspectDatabaseHealth,
  loadDb,
  readServerBackupFile,
  repairDatabaseIntegrity,
  restoreDatabaseFromSnapshot,
  revokeAllUserSessions,
  sanitizeUser,
  saveDb,
  seedStarterExamForTeacher,
  stripPrototypeKeys,
  type StoredUser,
} from './server/db.ts';
import {
  sanitizeAlgebraSceneServer,
  sanitizeAnswerKeyEntries,
  sanitizeBookletCategoryServer,
  sanitizeBookletChaptersServer,
  sanitizeBookletConfigServer,
  sanitizeBookletStageServer,
  sanitizeChemistrySceneServer,
  sanitizeExamTemplateInput,
  sanitizeGeometrySceneServer,
  sanitizeMediaUrl,
  sanitizePhysicsSceneServer,
  sanitizePlainString,
  sanitizeQuestionImageSize,
  sanitizeQuestionUpdates,
  sanitizeSubmissionPayload,
} from './server/sanitize.ts';

dotenv.config();

const PORT = 3000;
const app = express();
const UPLOADS_DIR = ensureDataDirs();

app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));

// Strip prototype-pollution keys (__proto__, constructor, prototype) from all JSON bodies and query params
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripPrototypeKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripPrototypeKeys(req.query);
  }
  next();
});

// Baseline Security Headers (iframe-compatible for preview environment)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});

app.use('/api', (_req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
});

// Active Intrusion Defense & Persistent Device Banning Gate (Layers 1 & 2)
app.use(intrusionTrapMiddleware);
app.use('/api', deviceBanGateMiddleware);

app.use(
  [
    '/api/auth',
    '/api/admin',
    '/api/security',
    '/api/exams',
    '/api/question-banks',
    '/api/questions',
    '/api/versions',
    '/api/exam-exports',
    '/api/submissions',
    '/api/profile',
    '/api/teacher',
    '/api/custom-templates',
    '/api/geometry-shapes',
    '/api/physics-shapes',
    '/api/chemistry-shapes',
    '/api/algebra-shapes',
    '/api/booklets',
    '/api/billing',
  ],
  (_req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    next();
  }
);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

function isNonDotComEmail(email: string): boolean {
  const clean = sanitizePlainString(email, 160).toLowerCase();
  if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return false;
  return !clean.endsWith('.com');
}

function isStrongAdminPassword(password: string): boolean {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) return false;
  return (
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function generateStrongPasswordNode(length = 18): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+?';
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => pool[crypto.randomInt(0, pool.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < Math.max(14, length)) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// Serve uploaded images safely with path confinement, authenticated owner/admin enforcement & Supabase Storage fallback
app.get('/api/uploads/:filename', async (req, res) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const requester = getAuthenticatedUser(req);
  if (!requester) {
    res.status(401).json({ error: 'Authentication required to access uploaded assets.' });
    return;
  }
  if (requester.role !== 'admin' && (requester.status === 'banned' || requester.status === 'rejected')) {
    res.status(403).json({ error: 'Account access restricted.' });
    return;
  }
  const db = loadDb();
  const expectedUrl = `/api/uploads/${rawName}`;
  const ownerId = db.uploadOwners?.[rawName];
  if (rawName.startsWith('id_')) {
    if (requester.role !== 'admin' && requester.idImageUrl !== expectedUrl && ownerId !== requester.id) {
      recordSecurityIncident(req, {
        category: 'ID_DOCUMENT_THEFT_ATTEMPT',
        severity: 'high',
        points: 55,
        actorUserId: requester.id,
        actorEmail: requester.email,
        actorRole: requester.role,
        details: `Unauthorized attempt to read another educator ID document (${rawName}).`,
      });
      res.status(403).json({ error: 'Restricted identity document.' });
      return;
    }
  } else if (requester.role !== 'admin') {
    if (requester.status !== 'approved') {
      res.status(403).json({ error: 'Approved account required to access exam assets.' });
      return;
    }
    const ownsExplicit = ownerId === requester.id;
    const ownsByLegacyRef =
      !ownerId &&
      (requester.preferences?.defaultLogoUrl === expectedUrl ||
        db.exams.some(
          (e) =>
            e.teacherId === requester.id &&
            (e.template.logoUrl === expectedUrl || e.template.watermarkImageUrl === expectedUrl)
        ) ||
        db.questions.some(
          (q) =>
            q.teacherId === requester.id &&
            (q.imageUrl === expectedUrl || q.options?.some((o) => o.imageUrl === expectedUrl))
        ));
    if (!ownsExplicit && !ownsByLegacyRef) {
      recordSecurityIncident(req, {
        category: 'ASSET_IDOR_ATTEMPT',
        severity: 'medium',
        points: 35,
        actorUserId: requester.id,
        actorEmail: requester.email,
        actorRole: requester.role,
        details: `Unauthorized access attempt to uploaded asset (${rawName}).`,
      });
      res.status(403).json({ error: 'Restricted uploaded asset.' });
      return;
    }
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");

  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
    res.sendFile(resolved);
    return;
  }

  if (resolveSupabaseCredentials().configured) {
    const bucket = rawName.startsWith('id_') ? 'teacher-ids' : 'exam-assets';
    const candidateKeys = Array.from(
      new Set([
        ownerId ? `${ownerId}/${rawName}` : '',
        `${requester.id}/${rawName}`,
        `pending_reg/${rawName}`,
        rawName,
      ].filter(Boolean))
    );
    for (const key of candidateKeys) {
      const cloudFile = await downloadBinaryFromSupabaseStorage(bucket, key);
      if (cloudFile) {
        res.setHeader('Content-Type', cloudFile.contentType);
        res.send(cloudFile.buffer);
        return;
      }
    }
  }

  res.status(404).json({ error: 'File not found.' });
});

const apiLimiter = createRateLimiter(300, 5 * 60 * 1000);
const authLimiter = createRateLimiter(20, 10 * 60 * 1000);
const uploadLimiter = createRateLimiter(25, 15 * 60 * 1000);
const idUploadLimiter = createRateLimiter(8, 15 * 60 * 1000);

// Apply global API rate limiter, strict exam-protection headers & origin guard to API requests
app.use('/api', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});
app.use('/api', apiLimiter);
app.use('/api', csrfOriginGuard);

// Auth helpers with cryptographic session-context binding
function getAuthenticatedUser(req: express.Request): StoredUser | null {
  const token = extractTokenFromRequest(req);
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const db = loadDb();
  const user = db.users.find((u) => u.id === payload.userId) || null;
  if (!user) return null;
  if ((payload.ver ?? 1) !== (user.sessionVersion ?? 1)) return null;
  if (!isSessionContextValid(payload, req)) {
    // Reject the mismatched token safely WITHOUT banning the legitimate teacher's device/account
    // (browser updates, cleared storage, incognito windows, or proxy headers can alter UA/device tokens).
    recordSecurityIncident(req, {
      category: 'SESSION_CONTEXT_REFRESH',
      severity: 'low',
      points: 0,
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      details: `Session token cleared due to changed browser/device context for ${user.email}; re-login requested without ban.`,
      forceBan: false,
      terminateUserSessions: false,
    });
    return null;
  }
  return user;
}

function appendAudit(actor: { id: string; email: string }, action: string, targetType: string, targetId: string, details: string) {
  const db = loadDb();
  db.auditLogs.unshift({
    id: `audit_${crypto.randomBytes(6).toString('hex')}`,
    actorId: actor.id,
    actorEmail: actor.email,
    action,
    targetType,
    targetId,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
  saveDb(db);
}

const applyIdUploadRateLimit: express.RequestHandler = (req, res, next) => {
  const purpose = (req.body as { purpose?: string } | undefined)?.purpose;
  if (purpose === 'id' && !getAuthenticatedUser(req)) {
    idUploadLimiter(req, res, next);
    return;
  }
  next();
};

// Safe base64 image upload (PNG, JPEG, WEBP) with rate-limiting, role/purpose authorization, magic-byte inspection & Supabase Storage sync
app.post('/api/uploads', uploadLimiter, applyIdUploadRateLimit, async (req, res) => {
  const { dataUrl, purpose } = req.body as { dataUrl?: string; purpose?: string };
  const normalizedPurpose = purpose === 'id' || purpose === 'logo' || purpose === 'question' ? purpose : 'question';

  let uploadActorId = 'pending_reg';
  if (normalizedPurpose === 'id') {
    const db = loadDb();
    const requester = getAuthenticatedUser(req);
    if (!db.settings.registrationOpen && !requester) {
      res.status(403).json({ error: 'Registration uploads are disabled.' });
      return;
    }
    if (requester) uploadActorId = requester.id;
  } else {
    const requester = getAuthenticatedUser(req);
    if (!requester) {
      res.status(401).json({ error: 'Authentication required to upload media assets.' });
      return;
    }
    if (requester.role === 'teacher' && requester.status !== 'approved') {
      res.status(403).json({ error: 'Approved account required to upload media assets.' });
      return;
    }
    uploadActorId = requester.id;
  }

  if (!dataUrl || typeof dataUrl !== 'string' || dataUrl.length > 7_200_000) {
    res.status(400).json({ error: 'Missing or oversized image payload.' });
    return;
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Unsupported image format. Allowed: PNG, JPEG, WEBP.' });
    return;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 5 * 1024 * 1024) {
    res.status(413).json({ error: 'Image size exceeds 5 MB limit.' });
    return;
  }

  // Magic-byte verification
  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp = buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';

  let ext = '';
  let mimeType = 'image/png';
  if (isPng) {
    ext = 'png';
    mimeType = 'image/png';
  } else if (isJpeg) {
    ext = 'jpg';
    mimeType = 'image/jpeg';
  } else if (isWebp) {
    ext = 'webp';
    mimeType = 'image/webp';
  } else {
    res.status(400).json({ error: 'Image binary header verification failed.' });
    return;
  }

  const polyglotHit = scanImageBufferForPolyglotSignatures(buffer);
  if (polyglotHit) {
    const actor = getAuthenticatedUser(req);
    recordSecurityIncident(req, {
      category: 'MALICIOUS_UPLOAD_THEFT_ATTEMPT',
      severity: 'critical',
      points: 110,
      actorUserId: actor?.id,
      actorEmail: actor?.email,
      actorRole: actor?.role,
      details: polyglotHit,
      forceBan: actor?.role !== 'admin',
      terminateUserSessions: actor?.role !== 'admin',
    });
    res.status(403).json({
      error: 'تم رفض الملف وحظر الجهاز لاحتواء الرفع على حمولة برمجية خطرة.',
      code: 'DEVICE_BANNED',
    });
    return;
  }

  const safePrefix = normalizedPurpose === 'id' ? 'id' : normalizedPurpose === 'logo' ? 'logo' : 'img';
  const filename = `${safePrefix}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(targetPath, buffer, { mode: 0o600 });

  let storageBackend: 'local' | 'local+supabase' = 'local';
  if (resolveSupabaseCredentials().configured) {
    const bucket = normalizedPurpose === 'id' ? 'teacher-ids' : 'exam-assets';
    const supaRes = await uploadBinaryToSupabaseStorage(bucket, `${uploadActorId}/${filename}`, buffer, mimeType);
    if (supaRes.uploaded) {
      storageBackend = 'local+supabase';
    }
  }

  const db = loadDb();
  if (!db.uploadOwners) db.uploadOwners = {};
  db.uploadOwners[filename] = uploadActorId;
  saveDb(db);
  res.json({ url: `/api/uploads/${filename}`, storageBackend });
});

// Public settings & plans
app.get('/api/public/bootstrap', (_req, res) => {
  const db = loadDb();
  const hasAdminEnv = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const hasAdminUser = db.users.some((u) => u.role === 'admin');
  res.json({
    plans: db.plans.filter((p) => p.isActive),
    settings: db.settings,
    adminNeedsSetup: !hasAdminEnv && !hasAdminUser,
    turnstileSiteKey: (process.env.VITE_TURNSTILE_SITE_KEY || '').trim(),
    emailDeliveryConfigured: getMailerDiagnostics().configured,
  });
});

app.get('/api/auth/challenge', (_req, res) => {
  res.json(createHumanChallenge());
});

// First-run Admin claim route (locks itself permanently once claimed or when ADMIN_PASSCODE env var is set)
app.post('/api/auth/admin-setup', authLimiter, (req, res) => {
  const db = loadDb();
  if (process.env.ADMIN_PASSCODE?.trim() || db.users.some((u) => u.role === 'admin')) {
    res.status(403).json({ error: 'Admin account has already been configured.' });
    return;
  }
  const { email, password, fullName } = req.body as { email?: string; password?: string; fullName?: string };
  const normalizedEmail = sanitizePlainString(email, 160).toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح للإدارة.' });
    return;
  }
  if (!isNonDotComEmail(normalizedEmail)) {
    res.status(400).json({ error: 'لأسباب أمنية، لا يُسمح بنهاية .com لحساب الإدارة. استخدم نطاقاً مثل .academy أو .org أو .net.' });
    return;
  }
  if (typeof password !== 'string' || !isStrongAdminPassword(password)) {
    res.status(400).json({ error: 'كلمة مرور الإدارة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' });
    return;
  }
  const adminUser: StoredUser = {
    id: `admin_${crypto.randomBytes(6).toString('hex')}`,
    role: 'admin',
    fullName: sanitizePlainString(fullName, 140) || 'مدير النظام',
    email: normalizedEmail,
    phone: '',
    institution: 'Exam Store Administration',
    specialization: 'System Administration',
    preferredLanguage: 'ar',
    status: 'approved',
    planId: 'plan_inst',
    subscriptionStatus: 'active',
    passwordHash: hashPassword(password),
    sessionVersion: 1,
    createdAt: new Date().toISOString(),
  };
  db.users.push(adminUser);
  saveDb(db);
  appendAudit({ id: adminUser.id, email: adminUser.email }, 'ADMIN_CLAIMED', 'admin', adminUser.id, 'First-run admin account configured.');

  const token = signSessionToken({
    userId: adminUser.id,
    role: 'admin',
    email: adminUser.email,
    ver: 1,
    ...buildSessionContextBinding(req),
  });
  setSessionCookie(res, token);
  res.json({ user: sanitizeUser(adminUser), token });
});

// Teacher registration
app.post('/api/auth/register', authLimiter, async (req, res) => {
  const db = loadDb();
  if (!db.settings.registrationOpen) {
    res.status(403).json({ error: 'Registration is currently closed by administration.' });
    return;
  }
  const {
    fullName,
    phone,
    email,
    password,
    confirmPassword,
    institution,
    specialization,
    preferredLanguage,
    idImageUrl,
    challengeToken,
    challengeAnswer,
    turnstileToken,
  } = req.body as Record<string, string>;

  if (!validateQuadrupleArabicName(fullName || '')) {
    res.status(400).json({ error: 'يرجى إدخال الاسم رباعياً باللغة العربية بشكل صحيح (4 أسماء عربية واضحة).' });
    return;
  }
  if (!phone || !/^[0-9+\-\s]{8,20}$/.test(phone.trim())) {
    res.status(400).json({ error: 'يرجى إدخال رقم هاتف صحيح.' });
    return;
  }
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'كلمة المرور يجب أن تكون بين 8 و128 حرفاً.' });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ error: 'كلمة المرور وتأكيد كلمة المرور غير متطابقتين.' });
    return;
  }
  const turnstileOk = await verifyTurnstileToken(turnstileToken, getRequestClientIp(req));
  if (!turnstileOk) {
    res.status(400).json({ error: 'تعذر التحقق الأمني التلقائي (Turnstile). يرجى المحاولة مرة أخرى.' });
    return;
  }
  if (!verifyHumanChallenge(challengeToken || '', challengeAnswer || '')) {
    res.status(400).json({ error: 'فشل التحقق البشري. يرجى حل المسألة بشكل صحيح.' });
    return;
  }
  const safeIdImageUrl = sanitizeMediaUrl(idImageUrl);
  if (!safeIdImageUrl || !/^\/api\/uploads\/id_[a-zA-Z0-9._-]+$/.test(safeIdImageUrl)) {
    res.status(400).json({ error: 'يرجى رفع صورة شخصية أو بطاقة إثبات هوية صالحة للمراجعة.' });
    return;
  }
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'هذا البريد الإلكتروني مسجل مسبقاً.' });
    return;
  }

  const cleanInstitution = sanitizePlainString(institution, 200) || 'مؤسسة تعليمية';
  const cleanSpecialization = sanitizePlainString(specialization, 160) || 'تخصص أكاديمي';
  const cleanFullName = sanitizePlainString(fullName, 160).replace(/\s+/g, ' ');
  const initialStatus = db.settings.requireAdminApproval ? 'pending' : 'approved';
  const now = new Date().toISOString();
  const newTeacher: StoredUser = {
    id: `tch_${crypto.randomBytes(6).toString('hex')}`,
    role: 'teacher',
    fullName: cleanFullName,
    email: normalizedEmail,
    phone: sanitizePlainString(phone, 24),
    institution: cleanInstitution,
    specialization: cleanSpecialization,
    preferredLanguage: preferredLanguage === 'en' ? 'en' : 'ar',
    status: initialStatus,
    idImageUrl: safeIdImageUrl,
    avatarUrl: safeIdImageUrl,
    planId: db.settings.defaultPlanId || 'plan_free',
    subscriptionStatus: 'active',
    emailVerified: false,
    preferences: buildDefaultPreferencesForTeacher(
      preferredLanguage === 'en' ? 'en' : 'ar',
      cleanInstitution,
      cleanFullName
    ),
    passwordHash: hashPassword(password),
    sessionVersion: 1,
    createdAt: now,
  };

  db.users.push(newTeacher);
  const idFilename = safeIdImageUrl.split('/').pop();
  if (idFilename) {
    if (!db.uploadOwners) db.uploadOwners = {};
    db.uploadOwners[idFilename] = newTeacher.id;
  }
  if (initialStatus === 'approved') {
    seedStarterExamForTeacher(db, newTeacher);
  }

  const verifyOtp = generateSecureOtpCode();
  if (!Array.isArray(db.authTokens)) db.authTokens = [];
  db.authTokens.push({
    id: `tok_${crypto.randomBytes(8).toString('hex')}`,
    userId: newTeacher.id,
    email: normalizedEmail,
    purpose: 'email_verify',
    tokenHash: hashOtpToken(normalizedEmail, 'email_verify', verifyOtp),
    attempts: 0,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    createdAt: now,
  });

  saveDb(db);
  appendAudit({ id: newTeacher.id, email: newTeacher.email }, 'TEACHER_REGISTERED', 'teacher', newTeacher.id, `Registered with status: ${initialStatus}`);
  if (getMailerDiagnostics().configured) {
    void sendEmailVerificationOtpEmail({
      to: normalizedEmail,
      fullName: cleanFullName,
      otpCode: verifyOtp,
      lang: newTeacher.preferredLanguage,
    });
  }

  const token = signSessionToken({
    userId: newTeacher.id,
    role: 'teacher',
    email: newTeacher.email,
    ver: 1,
    ...buildSessionContextBinding(req),
  });
  setSessionCookie(res, token);
  res.status(201).json({
    user: sanitizeUser(newTeacher),
    token,
    verificationEmailSent: getMailerDiagnostics().configured,
  });
});

// Login (Teacher & Admin)
app.post('/api/auth/login', authLimiter, (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  const normalizedEmail = sanitizePlainString(email, 160).toLowerCase();
  if (!normalizedEmail || typeof password !== 'string' || password.length === 0 || password.length > 128) {
    res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان.' });
    return;
  }

  const clientIp = getRequestClientIp(req);
  const blockStatus = checkLoginBlock(clientIp, normalizedEmail);
  if (blockStatus.blocked) {
    res.setHeader('Retry-After', String(blockStatus.retryAfterSec));
    res.status(429).json({
      error: `تم تعليق محاولات الدخول مؤقتاً بسبب تكرار المحاولات الخاطئة. حاول مرة أخرى بعد ${blockStatus.retryAfterSec} ثانية.`,
    });
    return;
  }

  const db = loadDb();
  const envAdminPass = process.env.ADMIN_PASSCODE?.trim();
  const envAdminEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@examstore.local').toLowerCase();

  // Check env-configured admin credentials first using fixed-length HMAC comparison
  if (envAdminPass && normalizedEmail === envAdminEmail) {
    const hmacKey = crypto.randomBytes(32);
    const passDigest = crypto.createHmac('sha256', hmacKey).update(password).digest();
    const envDigest = crypto.createHmac('sha256', hmacKey).update(envAdminPass).digest();
    if (crypto.timingSafeEqual(passDigest, envDigest)) {
      clearFailedLogins(clientIp, normalizedEmail);
      let adminUser = db.users.find((u) => u.role === 'admin' && u.email === envAdminEmail);
      if (!adminUser) {
        adminUser = {
          id: 'admin_env_primary',
          role: 'admin',
          fullName: 'مدير النظام',
          email: envAdminEmail,
          phone: '',
          institution: 'Exam Store Administration',
          specialization: 'System Administration',
          preferredLanguage: 'ar',
          status: 'approved',
          planId: 'plan_inst',
          subscriptionStatus: 'active',
          passwordHash: '',
          sessionVersion: 1,
          createdAt: new Date().toISOString(),
        };
        db.users.push(adminUser);
      }
      adminUser.lastLoginAt = new Date().toISOString();
      if (typeof adminUser.sessionVersion !== 'number') adminUser.sessionVersion = 1;
      saveDb(db);
      const token = signSessionToken({
        userId: adminUser.id,
        role: 'admin',
        email: adminUser.email,
        ver: adminUser.sessionVersion,
        ...buildSessionContextBinding(req),
      });
      setSessionCookie(res, token);
      appendAudit({ id: adminUser.id, email: adminUser.email }, 'ADMIN_LOGIN', 'auth', adminUser.id, 'Administrator signed in.');
      res.json({ user: sanitizeUser(adminUser), token });
      return;
    }
    const failInfo = recordFailedLogin(clientIp, normalizedEmail);
    if (failInfo.count >= 8) {
      recordSecurityIncident(req, {
        category: 'ADMIN_BRUTE_FORCE_ATTEMPT',
        severity: 'critical',
        points: 100,
        actorEmail: normalizedEmail,
        details: `Repeated failed admin login attempts (${failInfo.count}) triggered Active Shield ban.`,
        forceBan: true,
      });
    }
    appendAudit(
      { id: 'anonymous', email: normalizedEmail },
      'AUTH_LOGIN_FAILED',
      'auth',
      envAdminEmail,
      `Failed admin login attempt (#${failInfo.count}${failInfo.lockedNow ? ', account locked temporarily' : ''}).`
    );
    res.status(failInfo.lockedNow ? 429 : 401).json({
      error: failInfo.lockedNow
        ? `تم قفل المحاولات مؤقتاً لمدة ${failInfo.retryAfterSec} ثانية لحماية الحساب.`
        : 'بيانات الدخول غير صحيحة.',
    });
    return;
  }

  const userIdx = db.users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
  const user = userIdx >= 0 ? db.users[userIdx] : null;
  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    const failInfo = recordFailedLogin(clientIp, normalizedEmail);
    if (failInfo.count >= 12) {
      recordSecurityIncident(req, {
        category: 'BRUTE_FORCE_THEFT_ATTEMPT',
        severity: 'high',
        points: 100,
        actorUserId: user?.id,
        actorEmail: normalizedEmail,
        details: `Excessive failed login attempts (${failInfo.count}) for ${normalizedEmail}; temporary 1-hour device lock applied.`,
        forceBan: true,
        banDurationHours: 1,
        terminateUserSessions: false,
      });
    }
    appendAudit(
      { id: user?.id || 'anonymous', email: normalizedEmail },
      'AUTH_LOGIN_FAILED',
      'auth',
      user?.id || normalizedEmail,
      `Failed login attempt (#${failInfo.count}${failInfo.lockedNow ? ', locked temporarily' : ''}).`
    );
    res.status(failInfo.lockedNow ? 429 : 401).json({
      error: failInfo.lockedNow
        ? `تم قفل محاولات الدخول مؤقتاً لمدة ${failInfo.retryAfterSec} ثانية لحماية الحساب.`
        : 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    });
    return;
  }

  clearFailedLogins(clientIp, normalizedEmail);
  if (user.role === 'teacher' && user.status === 'banned' && user.preferences?.isSandbox) {
    appendAudit({ id: user.id, email: user.email }, 'SANDBOX_LOGIN_BLOCKED', 'teacher', user.id, 'Blocked login attempt on closed sandbox account.');
    res.status(403).json({ error: 'تم إغلاق هذا الحساب التجريبي المؤقت ولا يمكن تسجيل الدخول به حالياً.' });
    return;
  }
  if (typeof user.sessionVersion !== 'number') user.sessionVersion = 1;
  user.lastLoginAt = new Date().toISOString();
  saveDb(db);

  const token = signSessionToken({
    userId: user.id,
    role: user.role,
    email: user.email,
    ver: user.sessionVersion,
    ...buildSessionContextBinding(req),
  });
  setSessionCookie(res, token);
  appendAudit({ id: user.id, email: user.email }, user.role === 'admin' ? 'ADMIN_LOGIN' : 'TEACHER_LOGIN', 'auth', user.id, 'Account signed in successfully.');
  res.json({ user: sanitizeUser(user), token });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/session', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.json({ authenticated: false, user: null });
    return;
  }
  res.json({ authenticated: true, user: sanitizeUser(user) });
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

app.post('/api/auth/change-password', authLimiter, (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    newPassword.length < 8 ||
    newPassword.length > 128 ||
    currentPassword.length > 128
  ) {
    res.status(400).json({ error: 'كلمة المرور الحالية والجديدة (8–128 حرفاً) مطلوبة.' });
    return;
  }
  if (user.role === 'admin' && !isStrongAdminPassword(newPassword)) {
    res.status(400).json({ error: 'كلمة مرور الإدارة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' });
    return;
  }
  if (!user.passwordHash || !verifyPassword(currentPassword, user.passwordHash)) {
    res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  db.users[idx].passwordHash = hashPassword(newPassword);
  db.users[idx].sessionVersion = (db.users[idx].sessionVersion ?? 1) + 1;
  saveDb(db);
  const newToken = signSessionToken({
    userId: db.users[idx].id,
    role: db.users[idx].role,
    email: db.users[idx].email,
    ver: db.users[idx].sessionVersion,
    ...buildSessionContextBinding(req),
  });
  setSessionCookie(res, newToken);
  appendAudit({ id: user.id, email: user.email }, 'USER_CHANGED_PASSWORD', 'auth', user.id, 'Changed account password and rotated session version.');
  res.json({ ok: true, token: newToken });
});

app.post('/api/auth/logout-all', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === user.id);
  if (idx !== -1) {
    db.users[idx].sessionVersion = (db.users[idx].sessionVersion ?? 1) + 1;
    saveDb(db);
    appendAudit({ id: user.id, email: user.email }, 'USER_LOGOUT_ALL', 'auth', user.id, 'Revoked all active sessions.');
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/request-reset', authLimiter, async (req, res) => {
  const { email } = req.body as { email?: string };
  const normalizedEmail = sanitizePlainString(email, 160).toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
    return;
  }

  const mailerDiag = getMailerDiagnostics();
  const db = loadDb();
  const targetUser = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (targetUser && targetUser.passwordHash) {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    if (!Array.isArray(db.authTokens)) db.authTokens = [];
    for (const t of db.authTokens) {
      if (t.email === normalizedEmail && t.purpose === 'password_reset' && !t.consumedAt) {
        t.consumedAt = nowIso;
      }
    }
    const otpCode = generateSecureOtpCode();
    db.authTokens.push({
      id: `tok_${crypto.randomBytes(8).toString('hex')}`,
      userId: targetUser.id,
      email: normalizedEmail,
      purpose: 'password_reset',
      tokenHash: hashOtpToken(normalizedEmail, 'password_reset', otpCode),
      attempts: 0,
      expiresAt: new Date(nowMs + 15 * 60 * 1000).toISOString(),
      createdAt: nowIso,
    });
    saveDb(db);
    appendAudit({ id: targetUser.id, email: normalizedEmail }, 'AUTH_RESET_REQUESTED', 'auth', targetUser.id, 'Issued 15-minute OTP password reset challenge.');
    if (mailerDiag.configured) {
      await sendPasswordResetOtpEmail({
        to: normalizedEmail,
        fullName: targetUser.fullName,
        otpCode,
        lang: targetUser.preferredLanguage,
      });
    }
  }

  // Never disclose whether account exists
  res.json({
    ok: true,
    recoveryMode: 'otp',
    emailDeliveryConfigured: mailerDiag.configured,
    message: mailerDiag.configured
      ? 'إذا كان هذا البريد مسجلاً لدينا، فقد تم إرسال رمز تحقق مكون من 6 أرقام صالح لمدة 15 دقيقة.'
      : 'تم تسجيل طلب الاستعادة. نظراً لعدم ربط مزود البريد (Resend/Brevo) في البيئة الحالية، يرجى التواصل مع الدعم الفني لتعيين كلمة مرور مؤقتة.',
  });
});

app.post('/api/auth/confirm-reset', authLimiter, (req, res) => {
  const { email, code, newPassword } = req.body as {
    email?: string;
    code?: string;
    newPassword?: string;
  };
  const normalizedEmail = sanitizePlainString(email, 160).toLowerCase();
  const cleanCode = String(code || '').trim();
  if (!normalizedEmail || !/^\d{6}$/.test(cleanCode) || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني، رمز التحقق من 6 أرقام، وكلمة مرور جديدة (8–128 حرفاً).' });
    return;
  }

  const db = loadDb();
  const nowMs = Date.now();
  const token = (db.authTokens || [])
    .filter((t) => t.email === normalizedEmail && t.purpose === 'password_reset' && !t.consumedAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  if (!token || Date.parse(token.expiresAt) < nowMs) {
    res.status(400).json({ error: 'رمز التحقق غير صالح أو انتهت صلاحيته. اطلب رمزاً جديداً.' });
    return;
  }

  if (token.attempts >= 5) {
    token.consumedAt = new Date(nowMs).toISOString();
    saveDb(db);
    res.status(429).json({ error: 'تم تجاوز الحد الأقصى لمحاولات التحقق. اطلب رمزاً جديداً.' });
    return;
  }

  if (!verifyOtpHash(normalizedEmail, 'password_reset', cleanCode, token.tokenHash)) {
    token.attempts += 1;
    saveDb(db);
    res.status(400).json({ error: 'رمز التحقق غير صحيح.' });
    return;
  }

  const userIdx = db.users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
  if (userIdx === -1) {
    res.status(404).json({ error: 'تعذر العثور على الحساب.' });
    return;
  }

  token.consumedAt = new Date(nowMs).toISOString();
  db.users[userIdx].passwordHash = hashPassword(newPassword);
  db.users[userIdx].sessionVersion = (db.users[userIdx].sessionVersion ?? 1) + 1;
  saveDb(db);
  clearFailedLogins(getRequestClientIp(req), normalizedEmail);
  appendAudit({ id: db.users[userIdx].id, email: normalizedEmail }, 'AUTH_PASSWORD_RESET_COMPLETED', 'auth', db.users[userIdx].id, 'Completed OTP password reset and rotated session version.');

  res.json({
    ok: true,
    message: 'تم تحديث كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
  });
});

app.post('/api/auth/send-verification', authLimiter, async (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.emailVerified) {
    res.json({ ok: true, alreadyVerified: true, message: 'البريد الإلكتروني مؤكّد بالفعل.' });
    return;
  }
  const mailerDiag = getMailerDiagnostics();
  const db = loadDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const normalizedEmail = user.email.toLowerCase();
  if (!Array.isArray(db.authTokens)) db.authTokens = [];
  for (const t of db.authTokens) {
    if (t.email === normalizedEmail && t.purpose === 'email_verify' && !t.consumedAt) {
      t.consumedAt = nowIso;
    }
  }
  const otpCode = generateSecureOtpCode();
  db.authTokens.push({
    id: `tok_${crypto.randomBytes(8).toString('hex')}`,
    userId: user.id,
    email: normalizedEmail,
    purpose: 'email_verify',
    tokenHash: hashOtpToken(normalizedEmail, 'email_verify', otpCode),
    attempts: 0,
    expiresAt: new Date(nowMs + 15 * 60 * 1000).toISOString(),
    createdAt: nowIso,
  });
  saveDb(db);

  let delivered = false;
  if (mailerDiag.configured) {
    const sendRes = await sendEmailVerificationOtpEmail({
      to: normalizedEmail,
      fullName: user.fullName,
      otpCode,
      lang: user.preferredLanguage,
    });
    delivered = sendRes.delivered;
  }

  res.json({
    ok: true,
    delivered,
    emailDeliveryConfigured: mailerDiag.configured,
    message: delivered
      ? 'تم إرسال رمز تأكيد البريد الإلكتروني (6 أرقام) إلى بريدك.'
      : 'تعذر الإرسال التلقائي لأن مزود البريد (RESEND_API_KEY / BREVO_API_KEY) غير مفعّل في البيئة الحالية.',
  });
});

app.post('/api/auth/verify-email', authLimiter, (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const { code } = req.body as { code?: string };
  const cleanCode = String(code || '').trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    res.status(400).json({ error: 'يرجى إدخال رمز التحقق المكون من 6 أرقام.' });
    return;
  }
  const db = loadDb();
  const normalizedEmail = user.email.toLowerCase();
  const nowMs = Date.now();
  const token = (db.authTokens || [])
    .filter((t) => t.email === normalizedEmail && t.purpose === 'email_verify' && !t.consumedAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  if (!token || Date.parse(token.expiresAt) < nowMs) {
    res.status(400).json({ error: 'انتهت صلاحية رمز التحقق أو لا يوجد رمز نشط.' });
    return;
  }
  if (token.attempts >= 5) {
    token.consumedAt = new Date(nowMs).toISOString();
    saveDb(db);
    res.status(429).json({ error: 'تم استنفاد المحاولات المتاحة. اطلب رمزاً جديداً.' });
    return;
  }
  if (!verifyOtpHash(normalizedEmail, 'email_verify', cleanCode, token.tokenHash)) {
    token.attempts += 1;
    saveDb(db);
    res.status(400).json({ error: 'رمز التأكيد غير صحيح.' });
    return;
  }
  const userIdx = db.users.findIndex((u) => u.id === user.id);
  if (userIdx === -1) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const nowIso = new Date(nowMs).toISOString();
  token.consumedAt = nowIso;
  db.users[userIdx].emailVerified = true;
  db.users[userIdx].emailVerifiedAt = nowIso;
  saveDb(db);
  appendAudit({ id: user.id, email: normalizedEmail }, 'USER_EMAIL_VERIFIED', 'auth', user.id, 'Confirmed educator email ownership via OTP.');
  res.json({ ok: true, user: sanitizeUser(db.users[userIdx]) });
});

// Middleware for approved teachers & admins
function requireApprovedTeacher(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.role === 'teacher' && user.status !== 'approved') {
    res.status(403).json({ error: `Account is ${user.status}. Approval required.` });
    return;
  }
  (req as express.Request & { currentUser: StoredUser }).currentUser = user;
  next();
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    if (user && user.role !== 'admin') {
      recordSecurityIncident(req, {
        category: 'PRIVILEGE_ESCALATION_ATTEMPT',
        severity: 'high',
        points: 50,
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        details: `Non-admin account attempted unauthorized access to admin endpoint (${req.path}).`,
      });
    }
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  (req as express.Request & { currentUser: StoredUser }).currentUser = user;
  next();
}

// Teacher Workspace Routes (Folders, Questions, Versions, Profile, Billing)
app.get('/api/exams', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const exams = db.exams
    .filter((e) => e.teacherId === user.id)
    .map((e) => ({
      ...e,
      questionCount: db.questions.filter((q) => q.examId === e.id).length,
      versionCount: db.versions.filter((v) => v.examId === e.id).length,
    }));
  const readBurst = checkExamDataBurst(req, user, 'read');
  if (readBurst.blocked) {
    res.setHeader('Retry-After', String(readBurst.retryAfterSec || 30));
    res.status(429).json({ error: 'تم إبطاء الطلبات مؤقتاً لحماية الامتحانات من السحب الآلي.' });
    return;
  }
  res.json({ exams });
});

app.post('/api/exams', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const plan = db.plans.find((p) => p.id === user.planId);
  const currentExams = db.exams.filter((e) => e.teacherId === user.id).length;
  if (plan && currentExams >= plan.maxExams) {
    res.status(403).json({ error: 'Exam folder quota reached for your current plan.' });
    return;
  }

  const body = req.body as Partial<ExamFolder> & {
    customTemplateId?: string;
    presetKey?: AcademicPresetKey;
    paperGradingMode?: 'in_paper' | 'external_sheet';
  };
  const now = new Date().toISOString();
  const examId = `exam_${crypto.randomBytes(6).toString('hex')}`;
  const defaultSecId = `sec_${crypto.randomBytes(4).toString('hex')}`;
  const prefs = user.preferences;
  const fallbackPreset =
    body.language === 'en' ? 'english_international' : db.settings.defaultPresetKey || 'arabic_school';
  const chosenPresetKey = (body.presetKey || prefs?.presetKey || fallbackPreset) as AcademicPresetKey;
  const presetBuilt = buildTemplateFromPreset(chosenPresetKey, {
    teacherName: user.fullName,
    institution: prefs?.defaultInstitutionName || user.institution,
    subject: (body.subject || '').trim() || user.specialization,
    gradeLevel: (body.gradeLevel || '').trim() || (body.language === 'en' ? 'Grade 10' : 'الفرقة الأولى'),
    durationMinutes: Number(body.durationMinutes) || 90,
    totalMarks: Number(body.totalMarks) || 50,
    examTitle: (body.title || '').trim() || (body.language === 'en' ? 'Official Examination' : 'امتحان رسمي'),
    logoUrl: prefs?.defaultLogoUrl,
  });

  const requestedCustomId = body.customTemplateId || prefs?.customTemplateId;
  const savedCustomTpl = requestedCustomId
    ? db.customTemplates.find((ct) => ct.id === requestedCustomId && ct.teacherId === user.id)
    : undefined;

  const requestedGradingMode =
    body.paperGradingMode === 'in_paper' || body.paperGradingMode === 'external_sheet'
      ? body.paperGradingMode
      : undefined;

  const hasExplicitPreset = Boolean(body.presetKey);

  const mergedTemplate: ExamTemplateConfig = body.template || (savedCustomTpl
    ? {
        ...JSON.parse(JSON.stringify(savedCustomTpl.template)),
        examTitle: (body.title || '').trim() || savedCustomTpl.template.examTitle,
        ...(requestedGradingMode ? { paperGradingMode: requestedGradingMode } : {}),
      }
    : hasExplicitPreset
    ? {
        ...presetBuilt.template,
        institutionName: prefs?.defaultInstitutionName || presetBuilt.template.institutionName,
        logoUrl: prefs?.defaultLogoUrl || presetBuilt.template.logoUrl,
        ...(requestedGradingMode ? { paperGradingMode: requestedGradingMode } : {}),
      }
    : {
        ...presetBuilt.template,
        institutionName: prefs?.defaultInstitutionName || presetBuilt.template.institutionName,
        confidentialityLabel: prefs?.defaultConfidentialityLabel || presetBuilt.template.confidentialityLabel,
        logoUrl: prefs?.defaultLogoUrl || presetBuilt.template.logoUrl,
        headerLayout: prefs?.defaultHeaderLayout || presetBuilt.template.headerLayout,
        headerAccentTone: prefs?.defaultHeaderAccentTone || presetBuilt.template.headerAccentTone || 'classic_ink',
        questionNumberStyle: prefs?.defaultQuestionNumberStyle || presetBuilt.template.questionNumberStyle,
        sectionDividerStyle: prefs?.defaultSectionDividerStyle || presetBuilt.template.sectionDividerStyle || 'underline',
        pageMarginMm: prefs?.defaultPageMarginMm || presetBuilt.template.pageMarginMm || 'normal',
        geometryPrintSize: prefs?.defaultGeometryPrintSize || presetBuilt.template.geometryPrintSize || 'medium',
        defaultQuestionImageSize:
          prefs?.defaultQuestionImageSize || presetBuilt.template.defaultQuestionImageSize || 'medium',
        defaultOptionImageSize:
          prefs?.defaultOptionImageSize || presetBuilt.template.defaultOptionImageSize || 'medium',
        borderStyle: prefs?.defaultBorderStyle || presetBuilt.template.borderStyle,
        pageNumberStyle: prefs?.defaultPageNumberStyle || presetBuilt.template.pageNumberStyle,
        fontFamily: prefs?.defaultFontFamily || presetBuilt.template.fontFamily,
        fontSizePt: prefs?.defaultFontSizePt || presetBuilt.template.fontSizePt,
        layoutColumns: prefs?.defaultLayoutColumns || presetBuilt.template.layoutColumns,
        answerLinesMode: prefs?.defaultAnswerLinesMode || presetBuilt.template.answerLinesMode,
        paperGradingMode:
          requestedGradingMode ||
          prefs?.defaultPaperGradingMode ||
          db.settings.defaultPaperGradingMode ||
          presetBuilt.template.paperGradingMode ||
          'in_paper',
        hideQuestionMarks: prefs?.defaultHideQuestionMarks ?? presetBuilt.template.hideQuestionMarks ?? false,
        showBloomLevel: prefs?.defaultShowBloomLevel ?? presetBuilt.template.showBloomLevel ?? false,
        showInstitutionName: prefs?.defaultShowInstitutionName ?? presetBuilt.template.showInstitutionName ?? true,
        showExamTitle: prefs?.defaultShowExamTitle ?? presetBuilt.template.showExamTitle ?? true,
        showConfidentialityLabel:
          prefs?.defaultShowConfidentialityLabel ?? presetBuilt.template.showConfidentialityLabel ?? true,
        showVersionBadge: prefs?.defaultShowVersionBadge ?? presetBuilt.template.showVersionBadge ?? true,
        marksGridPlacement: prefs?.defaultMarksGridPlacement || presetBuilt.template.marksGridPlacement || 'top',
        studentBoxCount: prefs?.defaultStudentBoxCount ?? presetBuilt.template.studentBoxCount ?? 6,
        studentBoxSize: prefs?.defaultStudentBoxSize || presetBuilt.template.studentBoxSize || 'large',
        showExaminerMarksGrid: prefs?.defaultShowExaminerMarksGrid ?? presetBuilt.template.showExaminerMarksGrid,
        showQuestionMarkBox: prefs?.defaultShowQuestionMarkBox ?? presetBuilt.template.showQuestionMarkBox,
        antiCopyProtection: Boolean(
          (prefs?.defaultAntiCopyProtection ?? presetBuilt.template.antiCopyProtection) ||
            prefs?.defaultSealedExamMode
        ),
        sealedExamMode: Boolean(prefs?.defaultSealedExamMode ?? presetBuilt.template.sealedExamMode),
        showStudentBlock: prefs?.defaultShowStudentBlock ?? presetBuilt.template.showStudentBlock,
        showQrCode: prefs?.defaultShowQrCode ?? presetBuilt.template.showQrCode,
        showBarcode: prefs?.defaultShowBarcode ?? presetBuilt.template.showBarcode ?? true,
        showWatermark: prefs?.defaultShowWatermark ?? presetBuilt.template.showWatermark,
        footerRight: prefs?.defaultFooterRight || presetBuilt.template.footerRight,
        footerCenter: prefs?.defaultFooterCenter || presetBuilt.template.footerCenter,
        footerLeft: prefs?.defaultFooterLeft || presetBuilt.template.footerLeft,
        showFooterSignaturesOnLastPageOnly:
          prefs?.defaultShowFooterLastPageOnly ?? presetBuilt.template.showFooterSignaturesOnLastPageOnly ?? true,
        studentFields: prefs?.defaultStudentFields && prefs.defaultStudentFields.length > 0
          ? prefs.defaultStudentFields
          : presetBuilt.template.studentFields,
      });

  const sanitizedTemplate = sanitizeExamTemplateInput(
    body.template || mergedTemplate,
    presetBuilt.template
  );

  const resolvedLanguage = body.language || prefs?.defaultExamLanguage || presetBuilt.language;
  const parsedDuration = Number(body.durationMinutes);
  const parsedTotalMarks = Number(body.totalMarks);

  const newExam: ExamFolder = {
    id: examId,
    teacherId: user.id,
    title: sanitizePlainString(body.title, 200) || (resolvedLanguage === 'en' ? 'New Examination' : 'امتحان جديد'),
    subject: sanitizePlainString(body.subject, 160) || user.specialization || 'المادة الدراسية',
    gradeLevel: sanitizePlainString(body.gradeLevel, 120) || (resolvedLanguage === 'en' ? 'Grade 10' : 'الفرقة الأولى'),
    durationMinutes: Number.isFinite(parsedDuration) ? Math.max(5, Math.min(600, parsedDuration)) : 90,
    totalMarks: Number.isFinite(parsedTotalMarks) ? Math.max(1, Math.min(5000, parsedTotalMarks)) : 50,
    language: resolvedLanguage === 'en' ? 'en' : 'ar',
    description: sanitizePlainString(body.description, 1000),
    folderColor:
      typeof body.folderColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.folderColor.trim())
        ? body.folderColor.trim()
        : '#1d4ed8',
    sections:
      Array.isArray(body.sections) && body.sections.length > 0
        ? body.sections.slice(0, 20).map((sec, idx) => ({
            id: sanitizePlainString(sec?.id, 40) || `sec_${idx + 1}`,
            title: sanitizePlainString(sec?.title, 160) || `Section ${idx + 1}`,
            instructions: sec?.instructions ? sanitizePlainString(sec.instructions, 500) : undefined,
            orderIndex: idx,
          }))
        : [{ id: defaultSecId, title: resolvedLanguage === 'en' ? 'Section 1: Core Questions' : 'القسم الأول: الأسئلة الأساسية', orderIndex: 0 }],
    template: sanitizedTemplate,
    isLocked: false,
    createdAt: now,
    updatedAt: now,
  };

  db.exams.unshift(newExam);
  saveDb(db);
  res.status(201).json({ exam: newExam });
});

app.put('/api/exams/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.exams.findIndex((e) => e.id === req.params.id && e.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Exam folder not found.' });
    return;
  }
  const existing = db.exams[idx];
  const updates = (req.body || {}) as Partial<ExamFolder>;
  const isPureUnlock =
    updates.isLocked === false &&
    Object.keys(updates).length > 0 &&
    Object.keys(updates).every((k) => k === 'isLocked');
  if (existing.isLocked && !isPureUnlock) {
    res.status(423).json({
      error: 'هذا الامتحان مقفل لحماية السرية. قم بإلغاء القفل أولاً قبل التعديل.',
    });
    return;
  }

  const nextDuration = Number(updates.durationMinutes);
  const nextMarks = Number(updates.totalMarks);
  const updated: ExamFolder = {
    ...existing,
    title: updates.title !== undefined ? sanitizePlainString(updates.title, 200) || existing.title : existing.title,
    subject: updates.subject !== undefined ? sanitizePlainString(updates.subject, 160) : existing.subject,
    gradeLevel: updates.gradeLevel !== undefined ? sanitizePlainString(updates.gradeLevel, 120) : existing.gradeLevel,
    durationMinutes:
      updates.durationMinutes !== undefined && Number.isFinite(nextDuration)
        ? Math.max(5, Math.min(600, nextDuration))
        : existing.durationMinutes,
    totalMarks:
      updates.totalMarks !== undefined && Number.isFinite(nextMarks)
        ? Math.max(1, Math.min(5000, nextMarks))
        : existing.totalMarks,
    language: updates.language === 'ar' || updates.language === 'en' ? updates.language : existing.language,
    description: updates.description !== undefined ? sanitizePlainString(updates.description, 1000) : existing.description,
    folderColor:
      typeof updates.folderColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(updates.folderColor.trim())
        ? updates.folderColor.trim()
        : existing.folderColor,
    sections: Array.isArray(updates.sections)
      ? updates.sections.slice(0, 20).map((sec, sIdx) => ({
          id: sanitizePlainString(sec?.id, 40) || `sec_${sIdx + 1}`,
          title: sanitizePlainString(sec?.title, 160) || `Section ${sIdx + 1}`,
          instructions: sec?.instructions ? sanitizePlainString(sec.instructions, 500) : undefined,
          orderIndex: sIdx,
        }))
      : existing.sections,
    template:
      updates.template !== undefined
        ? sanitizeExamTemplateInput(updates.template, existing.template)
        : existing.template,
    isLocked: typeof updates.isLocked === 'boolean' ? updates.isLocked : existing.isLocked,
    id: existing.id,
    teacherId: existing.teacherId,
    updatedAt: new Date().toISOString(),
  };
  db.exams[idx] = updated;
  saveDb(db);
  if (typeof updates.isLocked === 'boolean' && updates.isLocked !== existing.isLocked) {
    appendAudit(
      { id: user.id, email: user.email },
      updates.isLocked ? 'EXAM_LOCKED' : 'EXAM_UNLOCKED',
      'exam',
      existing.id,
      `${updates.isLocked ? 'Locked' : 'Unlocked'} exam folder: ${existing.title}`
    );
  }
  res.json({ exam: updated });
});

app.delete('/api/exams/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const target = db.exams.find((e) => e.id === req.params.id && e.teacherId === user.id);
  if (!target) {
    res.status(404).json({ error: 'Exam folder not found.' });
    return;
  }
  if (target.isLocked) {
    res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً لحمايته. قم بإلغاء القفل أولاً قبل الحذف.' });
    return;
  }
  db.exams = db.exams.filter((e) => e.id !== req.params.id);
  db.questions = db.questions.filter((q) => q.examId !== req.params.id);
  db.versions = db.versions.filter((v) => v.examId !== req.params.id);
  db.examExports = (db.examExports || []).filter((ex) => ex.examId !== req.params.id);
  db.submissions = db.submissions.filter((s) => s.examId !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/exams/:id/duplicate', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const source = db.exams.find((e) => e.id === req.params.id && e.teacherId === user.id);
  if (!source) {
    res.status(404).json({ error: 'Exam folder not found.' });
    return;
  }

  const plan = db.plans.find((p) => p.id === user.planId);
  const currentExams = db.exams.filter((e) => e.teacherId === user.id).length;
  if (plan && currentExams >= plan.maxExams) {
    res.status(403).json({ error: 'Exam folder quota reached for your current plan.' });
    return;
  }

  const now = new Date().toISOString();
  const newExamId = `exam_${crypto.randomBytes(6).toString('hex')}`;
  const sectionMap = new Map<string, string>();
  const clonedSections = source.sections.map((s) => {
    const nextSecId = `sec_${crypto.randomBytes(4).toString('hex')}`;
    sectionMap.set(s.id, nextSecId);
    return { ...s, id: nextSecId };
  });

  const copySuffix = source.language === 'en' ? ' (Copy)' : ' (نسخة)';
  const clonedExam: ExamFolder = {
    ...JSON.parse(JSON.stringify(source)),
    id: newExamId,
    title: `${source.title}${copySuffix}`,
    sections: clonedSections,
    isLocked: false,
    createdAt: now,
    updatedAt: now,
  };

  const sourceQuestions = db.questions
    .filter((q) => q.examId === source.id && q.teacherId === user.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const currentQuestionsCount = db.questions.filter((q) => q.teacherId === user.id).length;
  if (plan && currentQuestionsCount + sourceQuestions.length > plan.maxQuestions) {
    res.status(403).json({
      error: `Question bank quota reached (${currentQuestionsCount}/${plan.maxQuestions}). Duplicating this exam adds ${sourceQuestions.length} questions.`,
    });
    return;
  }

  const clonedQuestions: Question[] = sourceQuestions.map((q, idx) => ({
    ...JSON.parse(JSON.stringify(q)),
    id: `q_${crypto.randomBytes(6).toString('hex')}`,
    examId: newExamId,
    sectionId: q.sectionId ? sectionMap.get(q.sectionId) || clonedSections[0]?.id : undefined,
    orderIndex: idx,
    createdAt: now,
    updatedAt: now,
  }));

  db.exams.unshift(clonedExam);
  db.questions.push(...clonedQuestions);
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'EXAM_DUPLICATED', 'exam', newExamId, `Duplicated ${source.title} (${clonedQuestions.length} questions).`);
  res.status(201).json({ exam: clonedExam, questions: clonedQuestions });
});

// Questions routes
// Dedicated Multi-Bank Question Management Routes
app.get('/api/question-banks', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const banks = (db.questionBanks || [])
    .filter((b) => b.teacherId === user.id)
    .map((b) => {
      const bQuestions = db.questions.filter((q) => q.teacherId === user.id && q.bankId === b.id);
      return {
        ...b,
        questionCount: bQuestions.length,
        mediaCount: bQuestions.filter((q) => Boolean(q.imageUrl || q.geometryScene || q.physicsScene)).length,
        easyCount: bQuestions.filter((q) => q.difficulty === 'easy').length,
        mediumCount: bQuestions.filter((q) => q.difficulty === 'medium').length,
        hardCount: bQuestions.filter((q) => q.difficulty === 'hard').length,
      };
    });
  res.json({ banks });
});

app.post('/api/question-banks', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  if (!Array.isArray(db.questionBanks)) db.questionBanks = [];
  const plan = db.plans.find((p) => p.id === user.planId);
  const currentBanks = db.questionBanks.filter((b) => b.teacherId === user.id).length;
  const maxBanks = plan?.maxQuestionBanks ?? 10;
  if (!db.settings.freeLaunchMode && plan && currentBanks >= maxBanks) {
    res.status(403).json({ error: 'تم الوصول إلى الحد الأقصى لعدد بنوك الأسئلة في باقتك الحالية.' });
    return;
  }

  const body = (req.body || {}) as Partial<QuestionBank>;
  const title = sanitizePlainString(body.title, 200);
  if (!title) {
    res.status(400).json({ error: 'عنوان بنك الأسئلة مطلوب.' });
    return;
  }

  const now = new Date().toISOString();
  const bank: QuestionBank = {
    id: `bank_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title,
    subject: sanitizePlainString(body.subject, 160) || user.specialization || '',
    gradeLevel: sanitizePlainString(body.gradeLevel, 120) || '',
    institution: body.institution ? sanitizePlainString(body.institution, 200) : undefined,
    chapter: body.chapter ? sanitizePlainString(body.chapter, 160) : undefined,
    description: body.description ? sanitizePlainString(body.description, 1000) : undefined,
    language: body.language === 'en' ? 'en' : 'ar',
    bankColor:
      typeof body.bankColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.bankColor.trim())
        ? body.bankColor.trim()
        : '#0284c7',
    createdAt: now,
    updatedAt: now,
  };

  db.questionBanks.unshift(bank);
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'CREATE_QUESTION_BANK', 'question_bank', bank.id, `Created bank ${bank.title}`);
  res.status(201).json({ bank: { ...bank, questionCount: 0 } });
});

app.put('/api/question-banks/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  if (!Array.isArray(db.questionBanks)) db.questionBanks = [];
  const idx = db.questionBanks.findIndex((b) => b.id === req.params.id && b.teacherId === user.id);
  if (idx === -1) {
    const existsOther = db.questionBanks.some((b) => b.id === req.params.id);
    if (existsOther) {
      recordSecurityIncident(req, {
        category: 'IDOR_CROSS_TENANT_ATTEMPT',
        severity: 'high',
        points: 45,
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        details: `Attempted to modify another educator question bank (${req.params.id}).`,
      });
    }
    res.status(404).json({ error: 'بنك الأسئلة غير موجود.' });
    return;
  }

  const existing = db.questionBanks[idx];
  const body = (req.body || {}) as Partial<QuestionBank>;
  const nextTitle = body.title !== undefined ? sanitizePlainString(body.title, 200) : existing.title;
  if (!nextTitle) {
    res.status(400).json({ error: 'عنوان بنك الأسئلة لا يمكن أن يكون فارغاً.' });
    return;
  }

  const updated: QuestionBank = {
    ...existing,
    title: nextTitle,
    subject: body.subject !== undefined ? sanitizePlainString(body.subject, 160) : existing.subject,
    gradeLevel: body.gradeLevel !== undefined ? sanitizePlainString(body.gradeLevel, 120) : existing.gradeLevel,
    institution: body.institution !== undefined ? sanitizePlainString(body.institution, 200) || undefined : existing.institution,
    chapter: body.chapter !== undefined ? sanitizePlainString(body.chapter, 160) || undefined : existing.chapter,
    description: body.description !== undefined ? sanitizePlainString(body.description, 1000) || undefined : existing.description,
    language: body.language === 'en' ? 'en' : body.language === 'ar' ? 'ar' : existing.language,
    bankColor:
      typeof body.bankColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.bankColor.trim())
        ? body.bankColor.trim()
        : existing.bankColor,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.questionBanks[idx] = updated;
  saveDb(db);
  res.json({ bank: updated });
});

app.delete('/api/question-banks/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  if (!Array.isArray(db.questionBanks)) db.questionBanks = [];
  const bank = db.questionBanks.find((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!bank) {
    res.status(404).json({ error: 'بنك الأسئلة غير موجود.' });
    return;
  }

  const mode = req.query.mode === 'delete_questions' ? 'delete_questions' : 'detach';
  if (mode === 'delete_questions') {
    db.questions = db.questions.filter((q) => {
      if (q.teacherId === user.id && q.bankId === bank.id && !q.examId) return false;
      if (q.teacherId === user.id && q.bankId === bank.id && q.examId) {
        q.bankId = undefined;
      }
      return true;
    });
  } else {
    db.questions.forEach((q) => {
      if (q.teacherId === user.id && q.bankId === bank.id) {
        q.bankId = undefined;
      }
    });
  }

  db.questionBanks = db.questionBanks.filter((b) => b.id !== bank.id);
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'DELETE_QUESTION_BANK', 'question_bank', bank.id, `Deleted bank ${bank.title} (${mode}).`);
  res.json({ ok: true });
});

app.post('/api/question-banks/:id/convert-to-exam', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const bank = (db.questionBanks || []).find((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!bank) {
    res.status(404).json({ error: 'بنك الأسئلة غير موجود.' });
    return;
  }

  const plan = db.plans.find((p) => p.id === user.planId);
  const currentExams = db.exams.filter((e) => e.teacherId === user.id).length;
  if (!db.settings.freeLaunchMode && plan && currentExams >= plan.maxExams) {
    res.status(403).json({ error: 'تم الوصول إلى الحد الأقصى لعدد الامتحانات في باقتك الحالية.' });
    return;
  }

  const bankQuestions = db.questions
    .filter((q) => q.teacherId === user.id && q.bankId === bank.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const body = (req.body || {}) as {
    title?: string;
    subject?: string;
    gradeLevel?: string;
    durationMinutes?: number;
    totalMarks?: number;
    language?: 'ar' | 'en';
    folderColor?: string;
    questionIds?: string[];
  };

  const selectedIds = Array.isArray(body.questionIds) && body.questionIds.length > 0 ? new Set(body.questionIds) : null;
  const sourceQuestions = selectedIds
    ? bankQuestions.filter((q) => selectedIds.has(q.id))
    : bankQuestions;

  const computedMarks = sourceQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
  const examLang = body.language === 'en' || body.language === 'ar' ? body.language : bank.language;
  const examTitle = sanitizePlainString(body.title, 200) || bank.title;
  const examSubject = sanitizePlainString(body.subject, 160) || bank.subject || user.specialization;
  const examGrade = sanitizePlainString(body.gradeLevel, 120) || bank.gradeLevel || '';
  const durationMinutes = Number.isFinite(Number(body.durationMinutes))
    ? Math.max(5, Math.min(600, Number(body.durationMinutes)))
    : 90;
  const totalMarks =
    Number.isFinite(Number(body.totalMarks)) && Number(body.totalMarks) > 0
      ? Number(body.totalMarks)
      : Math.max(10, computedMarks || 50);

  const prefs = user.preferences;
  const presetBuilt = buildTemplateFromPreset(
    (prefs?.presetKey || (examLang === 'en' ? 'english_international' : db.settings.defaultPresetKey || 'arabic_school')) as AcademicPresetKey,
    {
      teacherName: user.fullName,
      institution: bank.institution || prefs?.defaultInstitutionName || user.institution,
      subject: examSubject,
      gradeLevel: examGrade,
      durationMinutes,
      totalMarks,
      examTitle,
      logoUrl: prefs?.defaultLogoUrl,
    }
  );

  const now = new Date().toISOString();
  const examId = `exam_${crypto.randomBytes(6).toString('hex')}`;
  const defaultSecId = `sec_${crypto.randomBytes(4).toString('hex')}`;

  const examTemplate: ExamTemplateConfig = sanitizeExamTemplateInput(
    {
      ...presetBuilt.template,
      institutionName: bank.institution || prefs?.defaultInstitutionName || presetBuilt.template.institutionName,
      confidentialityLabel: prefs?.defaultConfidentialityLabel || presetBuilt.template.confidentialityLabel,
      logoUrl: prefs?.defaultLogoUrl || presetBuilt.template.logoUrl,
      headerLayout: prefs?.defaultHeaderLayout || presetBuilt.template.headerLayout,
      headerAccentTone: prefs?.defaultHeaderAccentTone || presetBuilt.template.headerAccentTone,
      questionNumberStyle: prefs?.defaultQuestionNumberStyle || presetBuilt.template.questionNumberStyle,
      sectionDividerStyle: prefs?.defaultSectionDividerStyle || presetBuilt.template.sectionDividerStyle,
      pageMarginMm: prefs?.defaultPageMarginMm || presetBuilt.template.pageMarginMm,
      geometryPrintSize: prefs?.defaultGeometryPrintSize || presetBuilt.template.geometryPrintSize,
      defaultQuestionImageSize: prefs?.defaultQuestionImageSize || 'medium',
      defaultOptionImageSize: prefs?.defaultOptionImageSize || 'medium',
      borderStyle: prefs?.defaultBorderStyle || presetBuilt.template.borderStyle,
      pageNumberStyle: prefs?.defaultPageNumberStyle || presetBuilt.template.pageNumberStyle,
      fontFamily: prefs?.defaultFontFamily || presetBuilt.template.fontFamily,
      fontSizePt: prefs?.defaultFontSizePt || presetBuilt.template.fontSizePt,
      layoutColumns: prefs?.defaultLayoutColumns || presetBuilt.template.layoutColumns,
      answerLinesMode: prefs?.defaultAnswerLinesMode || presetBuilt.template.answerLinesMode,
      paperGradingMode: prefs?.defaultPaperGradingMode || db.settings.defaultPaperGradingMode || 'in_paper',
      hideQuestionMarks: prefs?.defaultHideQuestionMarks ?? presetBuilt.template.hideQuestionMarks ?? false,
      marksGridPlacement: prefs?.defaultMarksGridPlacement || presetBuilt.template.marksGridPlacement || 'top',
      studentBoxCount: prefs?.defaultStudentBoxCount ?? presetBuilt.template.studentBoxCount ?? 6,
      studentBoxSize: prefs?.defaultStudentBoxSize || presetBuilt.template.studentBoxSize || 'large',
      showExaminerMarksGrid: prefs?.defaultShowExaminerMarksGrid ?? presetBuilt.template.showExaminerMarksGrid,
      showQuestionMarkBox: prefs?.defaultShowQuestionMarkBox ?? presetBuilt.template.showQuestionMarkBox,
      antiCopyProtection: Boolean(prefs?.defaultAntiCopyProtection ?? presetBuilt.template.antiCopyProtection),
      sealedExamMode: Boolean(prefs?.defaultSealedExamMode ?? presetBuilt.template.sealedExamMode),
      showStudentBlock: prefs?.defaultShowStudentBlock ?? presetBuilt.template.showStudentBlock,
      showQrCode: prefs?.defaultShowQrCode ?? presetBuilt.template.showQrCode,
      showWatermark: prefs?.defaultShowWatermark ?? presetBuilt.template.showWatermark,
      footerRight: prefs?.defaultFooterRight || presetBuilt.template.footerRight,
      footerCenter: prefs?.defaultFooterCenter || presetBuilt.template.footerCenter,
      footerLeft: prefs?.defaultFooterLeft || presetBuilt.template.footerLeft,
      showFooterSignaturesOnLastPageOnly: prefs?.defaultShowFooterLastPageOnly ?? true,
      studentFields:
        prefs?.defaultStudentFields && prefs.defaultStudentFields.length > 0
          ? prefs.defaultStudentFields
          : presetBuilt.template.studentFields,
    },
    presetBuilt.template
  );

  const newExam: ExamFolder = {
    id: examId,
    teacherId: user.id,
    title: examTitle,
    subject: examSubject,
    gradeLevel: examGrade,
    durationMinutes,
    totalMarks,
    language: examLang,
    description: bank.description || `تم توليد هذا الامتحان من بنك الأسئلة: ${bank.title}`,
    folderColor:
      typeof body.folderColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.folderColor.trim())
        ? body.folderColor.trim()
        : bank.bankColor || '#1d4ed8',
    sections: [
      {
        id: defaultSecId,
        title: examLang === 'en' ? 'Section 1: Exam Questions' : 'القسم الأول: أسئلة الامتحان',
        orderIndex: 0,
      },
    ],
    template: examTemplate,
    createdAt: now,
    updatedAt: now,
  };

  db.exams.unshift(newExam);

  sourceQuestions.forEach((sq, idx) => {
    const cloned: Question = {
      ...JSON.parse(JSON.stringify(sq)),
      id: `q_${crypto.randomBytes(6).toString('hex')}`,
      teacherId: user.id,
      examId,
      bankId: undefined,
      sectionId: defaultSecId,
      orderIndex: idx,
      createdAt: now,
      updatedAt: now,
    };
    db.questions.push(cloned);
  });

  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'CONVERT_BANK_TO_EXAM',
    'exam',
    examId,
    `Converted bank ${bank.title} (${sourceQuestions.length} questions) into exam ${newExam.title}.`
  );
  res.status(201).json({
    exam: { ...newExam, questionCount: sourceQuestions.length, versionCount: 0 },
    clonedCount: sourceQuestions.length,
  });
});

app.get('/api/questions', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const examId = req.query.examId as string | undefined;
  const bankId = req.query.bankId as string | undefined;
  const burst = checkExamDataBurst(req, user, 'read');
  if (burst.blocked) {
    res.setHeader('Retry-After', String(burst.retryAfterSec || 30));
    res.status(429).json({ error: 'تم إبطاء الطلبات مؤقتاً لحماية بنك الأسئلة من السحب الآلي.' });
    return;
  }
  const db = loadDb();
  let list = db.questions.filter((q) => q.teacherId === user.id);
  if (examId) {
    list = list.filter((q) => q.examId === examId);
  }
  if (bankId) {
    list = list.filter((q) => q.bankId === bankId);
  }
  list.sort((a, b) => a.orderIndex - b.orderIndex);
  res.json({ questions: list });
});

app.post('/api/questions', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const plan = db.plans.find((p) => p.id === user.planId);
  const currentQCount = db.questions.filter((q) => q.teacherId === user.id).length;
  if (plan && currentQCount >= plan.maxQuestions) {
    res.status(403).json({ error: 'Question bank quota reached for your plan.' });
    return;
  }

  const body = req.body as Partial<Question>;
  if (!body.stemHtml || !body.modelAnswerHtml) {
    res.status(400).json({ error: 'Question text and Model Answer are required.' });
    return;
  }
  const requireBank = user.preferences?.requireBankSelection !== false;
  if (requireBank && !body.examId && !body.bankId) {
    res.status(400).json({
      error: 'يجب تحديد بنك أسئلة محدد (أو مجلد امتحان) لحفظ السؤال بداخله — لا يمكن ترك السؤال بدون بنك.',
    });
    return;
  }

  let validatedSectionId: string | undefined = undefined;
  if (body.examId) {
    const targetExam = db.exams.find((e) => e.id === body.examId && e.teacherId === user.id);
    if (!targetExam) {
      const existsOther = db.exams.some((e) => e.id === body.examId);
      if (existsOther) {
        recordSecurityIncident(req, {
          category: 'IDOR_CROSS_TENANT_ATTEMPT',
          severity: 'high',
          points: 45,
          actorUserId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          details: `Attempted to insert question into another educator exam (${body.examId}).`,
        });
      }
      res.status(403).json({ error: 'Target exam folder not found or unauthorized.' });
      return;
    }
    if (targetExam.isLocked) {
      res.status(423).json({ error: 'هذا الامتحان مقفل لحماية السرية. قم بإلغاء القفل أولاً لإضافة أسئلة.' });
      return;
    }
    if (body.sectionId) {
      if (targetExam.sections.some((s) => s.id === body.sectionId)) {
        validatedSectionId = body.sectionId;
      } else {
        validatedSectionId = targetExam.sections[0]?.id;
      }
    }
  }
  if (body.bankId) {
    const ownsBank = (db.questionBanks || []).some((b) => b.id === body.bankId && b.teacherId === user.id);
    if (!ownsBank) {
      const existsOther = (db.questionBanks || []).some((b) => b.id === body.bankId);
      if (existsOther) {
        recordSecurityIncident(req, {
          category: 'IDOR_CROSS_TENANT_ATTEMPT',
          severity: 'high',
          points: 45,
          actorUserId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          details: `Attempted to insert question into another educator question bank (${body.bankId}).`,
        });
      }
      res.status(403).json({ error: 'بنك الأسئلة المحدد غير موجود أو غير تابع لحسابك.' });
      return;
    }
  }
  if (body.geometryShapeId) {
    const ownsShape = db.geometryShapes.some(
      (s) => s.id === body.geometryShapeId && s.teacherId === user.id
    );
    if (!ownsShape) {
      res.status(403).json({ error: 'الشكل الهندسي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  if (body.physicsShapeId) {
    const ownsPhysics = (db.physicsShapes || []).some(
      (s) => s.id === body.physicsShapeId && s.teacherId === user.id
    );
    if (!ownsPhysics) {
      res.status(403).json({ error: 'المخطط الفيزيائي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  if (body.chemistryShapeId) {
    const ownsChem = (db.chemistryShapes || []).some(
      (s) => s.id === body.chemistryShapeId && s.teacherId === user.id
    );
    if (!ownsChem) {
      res.status(403).json({ error: 'الشكل الكيميائي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  if (body.algebraShapeId) {
    const ownsAlg = (db.algebraShapes || []).some(
      (s) => s.id === body.algebraShapeId && s.teacherId === user.id
    );
    if (!ownsAlg) {
      res.status(403).json({ error: 'الشكل الرياضي المحدد غير تابع لحسابك.' });
      return;
    }
  }

  const cleanFields = sanitizeQuestionUpdates(body);
  if (body.examId) {
    cleanFields.sectionId = validatedSectionId;
  }
  if (!cleanFields.stemHtml?.trim() || !cleanFields.modelAnswerHtml?.trim()) {
    res.status(400).json({ error: 'Valid question text and model answer are required.' });
    return;
  }

  const now = new Date().toISOString();
  const newQuestion: Question = {
    id: `q_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    examId: cleanFields.examId,
    bankId: cleanFields.bankId,
    sectionId: cleanFields.sectionId,
    orderIndex:
      cleanFields.orderIndex !== undefined
        ? cleanFields.orderIndex
        : cleanFields.examId
        ? db.questions.filter((q) => q.examId === cleanFields.examId && q.teacherId === user.id).length
        : cleanFields.bankId
        ? db.questions.filter((q) => q.bankId === cleanFields.bankId && q.teacherId === user.id).length
        : db.questions.filter((q) => q.teacherId === user.id).length,
    type: cleanFields.type || 'mcq_single',
    stemHtml: cleanFields.stemHtml,
    imageUrl: cleanFields.imageUrl,
    imageSize: cleanFields.imageSize,
    geometryShapeId: cleanFields.geometryShapeId,
    geometryPlacement: cleanFields.geometryPlacement,
    geometryScalePct: cleanFields.geometryScalePct,
    geometryScene: cleanFields.geometryScene,
    physicsShapeId: cleanFields.physicsShapeId,
    physicsPlacement: cleanFields.physicsPlacement,
    physicsScalePct: cleanFields.physicsScalePct,
    physicsScene: cleanFields.physicsScene,
    chemistryShapeId: cleanFields.chemistryShapeId,
    chemistryPlacement: cleanFields.chemistryPlacement,
    chemistryScalePct: cleanFields.chemistryScalePct,
    chemistryScene: cleanFields.chemistryScene,
    algebraShapeId: cleanFields.algebraShapeId,
    algebraPlacement: cleanFields.algebraPlacement,
    algebraScalePct: cleanFields.algebraScalePct,
    algebraScene: cleanFields.algebraScene,
    marks: cleanFields.marks || 1,
    difficulty: cleanFields.difficulty || 'medium',
    bloomLevel: cleanFields.bloomLevel || 'understand',
    subject: cleanFields.subject || user.specialization || '',
    gradeLevel: cleanFields.gradeLevel || '',
    language: cleanFields.language || 'ar',
    tags: cleanFields.tags || [],
    learningObjective: cleanFields.learningObjective,
    options: cleanFields.options,
    lockOptionOrder:
      typeof cleanFields.lockOptionOrder === 'boolean' ? cleanFields.lockOptionOrder : undefined,
    correctBoolean: cleanFields.correctBoolean,
    matchingPairs: cleanFields.matchingPairs,
    orderingItems: cleanFields.orderingItems,
    classificationItems: cleanFields.classificationItems,
    wordBankWords: cleanFields.wordBankWords,
    calloutCount: cleanFields.calloutCount,
    subQuestions: cleanFields.subQuestions,
    modelAnswerHtml: cleanFields.modelAnswerHtml,
    rubricHtml: cleanFields.rubricHtml,
    answerSpaceLines: cleanFields.answerSpaceLines,
    drawingBoxHeightMm: cleanFields.drawingBoxHeightMm,
    forceNewPageBefore: Boolean(cleanFields.forceNewPageBefore),
    isolateOnOwnPage: Boolean(cleanFields.isolateOnOwnPage),
    createdAt: now,
    updatedAt: now,
  };

  db.questions.push(newQuestion);
  saveDb(db);
  res.status(201).json({ question: newQuestion });
});

app.post('/api/questions/bulk', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { examId, bankId, sectionId, items, questions: legacyQuestions } = req.body as {
    examId?: string;
    bankId?: string;
    sectionId?: string;
    items?: Array<Partial<Question>>;
    questions?: Array<Partial<Question>>;
  };

  const incomingItems = Array.isArray(items) && items.length > 0
    ? items
    : Array.isArray(legacyQuestions) && legacyQuestions.length > 0
    ? legacyQuestions
    : [];

  if (incomingItems.length === 0) {
    res.status(400).json({ error: 'No questions supplied for import.' });
    return;
  }

  const db = loadDb();
  let targetExamSections: Set<string> | null = null;
  if (examId) {
    const targetExam = db.exams.find((e) => e.id === examId && e.teacherId === user.id);
    if (!targetExam) {
      res.status(403).json({ error: 'Target exam folder not found.' });
      return;
    }
    if (targetExam.isLocked) {
      res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً.' });
      return;
    }
    targetExamSections = new Set(targetExam.sections.map((s) => s.id));
  }

  const ownedBankIds = new Set(
    (db.questionBanks || []).filter((b) => b.teacherId === user.id).map((b) => b.id)
  );
  if (bankId && !ownedBankIds.has(bankId)) {
    res.status(403).json({ error: 'بنك الأسئلة الهدف غير تابع لحسابك.' });
    return;
  }
  const requireBank = user.preferences?.requireBankSelection !== false;
  if (requireBank && !examId && !bankId) {
    const allHaveBank = incomingItems.every((item) => item?.bankId && ownedBankIds.has(String(item.bankId)));
    if (!allHaveBank) {
      res.status(400).json({
        error: 'يجب تحديد بنك أسئلة محدد (أو مجلد امتحان) للاستيراد الجماعي للأسئلة.',
      });
      return;
    }
  }

  const plan = db.plans.find((p) => p.id === user.planId);
  const currentQCount = db.questions.filter((q) => q.teacherId === user.id).length;
  if (plan && currentQCount + incomingItems.length > plan.maxQuestions) {
    res.status(403).json({ error: 'Bulk import exceeds your plan question quota.' });
    return;
  }

  const ownedShapeIds = new Set(
    db.geometryShapes.filter((s) => s.teacherId === user.id).map((s) => s.id)
  );
  const ownedPhysicsIds = new Set(
    (db.physicsShapes || []).filter((s) => s.teacherId === user.id).map((s) => s.id)
  );
  const ownedChemIds = new Set(
    (db.chemistryShapes || []).filter((s) => s.teacherId === user.id).map((s) => s.id)
  );
  const ownedAlgIds = new Set(
    (db.algebraShapes || []).filter((s) => s.teacherId === user.id).map((s) => s.id)
  );
  const now = new Date().toISOString();
  let nextOrder = examId
    ? db.questions.filter((q) => q.examId === examId && q.teacherId === user.id).length
    : bankId
    ? db.questions.filter((q) => q.bankId === bankId && q.teacherId === user.id).length
    : db.questions.filter((q) => q.teacherId === user.id).length;
  const created: Question[] = [];

  for (const rawItem of incomingItems.slice(0, 100)) {
    const clean = sanitizeQuestionUpdates(rawItem || {});
    if (!clean.stemHtml?.trim() || !clean.modelAnswerHtml?.trim()) continue;
    const requestedSecId = clean.sectionId || sectionId;
    const resolvedSecId =
      requestedSecId && targetExamSections && targetExamSections.has(requestedSecId)
        ? requestedSecId
        : undefined;
    const verifiedShapeId =
      clean.geometryShapeId && ownedShapeIds.has(clean.geometryShapeId) ? clean.geometryShapeId : undefined;
    const verifiedPhysicsShapeId =
      clean.physicsShapeId && ownedPhysicsIds.has(clean.physicsShapeId) ? clean.physicsShapeId : undefined;
    const verifiedChemistryShapeId =
      clean.chemistryShapeId && ownedChemIds.has(clean.chemistryShapeId) ? clean.chemistryShapeId : undefined;
    const verifiedAlgebraShapeId =
      clean.algebraShapeId && ownedAlgIds.has(clean.algebraShapeId) ? clean.algebraShapeId : undefined;
    const resolvedBankId =
      bankId
        ? bankId
        : !examId && clean.bankId && ownedBankIds.has(clean.bankId)
        ? clean.bankId
        : undefined;

    const q: Question = {
      id: `q_${crypto.randomBytes(6).toString('hex')}`,
      teacherId: user.id,
      examId: examId || undefined,
      bankId: resolvedBankId,
      sectionId: resolvedSecId,
      orderIndex: nextOrder++,
      type: clean.type || 'mcq_single',
      stemHtml: clean.stemHtml,
      imageUrl: clean.imageUrl,
      imageSize: clean.imageSize,
      geometryShapeId: verifiedShapeId,
      geometryPlacement: clean.geometryPlacement,
      geometryScalePct: clean.geometryScalePct,
      geometryScene: clean.geometryScene,
      physicsShapeId: verifiedPhysicsShapeId,
      physicsPlacement: clean.physicsPlacement,
      physicsScalePct: clean.physicsScalePct,
      physicsScene: clean.physicsScene,
      chemistryShapeId: verifiedChemistryShapeId,
      chemistryPlacement: clean.chemistryPlacement,
      chemistryScalePct: clean.chemistryScalePct,
      chemistryScene: clean.chemistryScene,
      algebraShapeId: verifiedAlgebraShapeId,
      algebraPlacement: clean.algebraPlacement,
      algebraScalePct: clean.algebraScalePct,
      algebraScene: clean.algebraScene,
      marks: clean.marks || 1,
      difficulty: clean.difficulty || 'medium',
      bloomLevel: clean.bloomLevel || 'understand',
      subject: clean.subject || user.specialization || '',
      gradeLevel: clean.gradeLevel || '',
      language: clean.language || 'ar',
      tags: clean.tags || [],
      learningObjective: clean.learningObjective,
      options: clean.options,
      lockOptionOrder:
        typeof clean.lockOptionOrder === 'boolean' ? clean.lockOptionOrder : undefined,
      correctBoolean: clean.correctBoolean,
      matchingPairs: clean.matchingPairs,
      orderingItems: clean.orderingItems,
      classificationItems: clean.classificationItems,
      wordBankWords: clean.wordBankWords,
      calloutCount: clean.calloutCount,
      subQuestions: clean.subQuestions,
      modelAnswerHtml: clean.modelAnswerHtml,
      rubricHtml: clean.rubricHtml,
      answerSpaceLines: clean.answerSpaceLines,
      drawingBoxHeightMm: clean.drawingBoxHeightMm,
      forceNewPageBefore: Boolean(clean.forceNewPageBefore),
      isolateOnOwnPage: Boolean(clean.isolateOnOwnPage),
      createdAt: now,
      updatedAt: now,
    };
    db.questions.push(q);
    created.push(q);
  }

  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'BULK_QUESTIONS_IMPORTED', 'question', examId || bankId || 'bank', `Imported ${created.length} questions.`);
  res.status(201).json({ questions: created, count: created.length });
});

app.put('/api/questions/reorder', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { examId, orderedQuestionIds, questionIds } = req.body as {
    examId?: string;
    orderedQuestionIds?: string[];
    questionIds?: string[];
  };
  const ids = Array.isArray(orderedQuestionIds)
    ? orderedQuestionIds
    : Array.isArray(questionIds)
    ? questionIds
    : null;
  if (!examId || !ids) {
    res.status(400).json({ error: 'Invalid reorder request.' });
    return;
  }
  const db = loadDb();
  const exam = db.exams.find((e) => e.id === examId && e.teacherId === user.id);
  if (!exam) {
    res.status(404).json({ error: 'Exam folder not found.' });
    return;
  }
  if (exam.isLocked) {
    res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً. قم بإلغاء القفل قبل إعادة الترتيب.' });
    return;
  }

  const orderMap = new Map<string, number>();
  ids.slice(0, 500).forEach((id, idx) => {
    if (typeof id === 'string') orderMap.set(id, idx);
  });

  db.questions.forEach((q) => {
    if (q.examId === examId && q.teacherId === user.id && orderMap.has(q.id)) {
      q.orderIndex = orderMap.get(q.id)!;
      q.updatedAt = new Date().toISOString();
    }
  });
  saveDb(db);
  res.json({ ok: true });
});

app.put('/api/questions/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.questions.findIndex((q) => q.id === req.params.id && q.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Question not found.' });
    return;
  }
  const existing = db.questions[idx];
  if (existing.examId) {
    const parentExam = db.exams.find((e) => e.id === existing.examId);
    if (parentExam?.isLocked) {
      res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً. قم بإلغاء القفل قبل تعديل الأسئلة.' });
      return;
    }
  }
  const updates = req.body as Partial<Question>;
  if (updates.examId && updates.examId !== existing.examId) {
    const nextExam = db.exams.find((e) => e.id === updates.examId && e.teacherId === user.id);
    if (!nextExam) {
      res.status(403).json({ error: 'Target exam folder not found or unauthorized.' });
      return;
    }
    if (nextExam.isLocked) {
      res.status(423).json({ error: 'مجلد الامتحان الهدف مقفل حالياً.' });
      return;
    }
  }
  if (updates.bankId && updates.bankId !== existing.bankId) {
    const ownsBank = (db.questionBanks || []).some((b) => b.id === updates.bankId && b.teacherId === user.id);
    if (!ownsBank) {
      const existsOther = (db.questionBanks || []).some((b) => b.id === updates.bankId);
      if (existsOther) {
        recordSecurityIncident(req, {
          category: 'IDOR_CROSS_TENANT_ATTEMPT',
          severity: 'high',
          points: 45,
          actorUserId: user.id,
          actorEmail: user.email,
          actorRole: user.role,
          details: `Attempted to reassign question into another educator question bank (${updates.bankId}).`,
        });
      }
      res.status(403).json({ error: 'بنك الأسئلة الهدف غير تابع لحسابك.' });
      return;
    }
  }
  if (updates.geometryShapeId) {
    const ownsShape = db.geometryShapes.some(
      (s) => s.id === updates.geometryShapeId && s.teacherId === user.id
    );
    if (!ownsShape) {
      res.status(403).json({ error: 'الشكل الهندسي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  if (updates.physicsShapeId) {
    const ownsPhysics = (db.physicsShapes || []).some(
      (s) => s.id === updates.physicsShapeId && s.teacherId === user.id
    );
    if (!ownsPhysics) {
      res.status(403).json({ error: 'المخطط الفيزيائي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  if (updates.chemistryShapeId) {
    const ownsChem = (db.chemistryShapes || []).some(
      (s) => s.id === updates.chemistryShapeId && s.teacherId === user.id
    );
    if (!ownsChem) {
      res.status(403).json({ error: 'الشكل الكيميائي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  if (updates.algebraShapeId) {
    const ownsAlg = (db.algebraShapes || []).some(
      (s) => s.id === updates.algebraShapeId && s.teacherId === user.id
    );
    if (!ownsAlg) {
      res.status(403).json({ error: 'الشكل الرياضي المحدد غير تابع لحسابك.' });
      return;
    }
  }
  const safeUpdates = sanitizeQuestionUpdates(updates || {});
  const updated: Question = {
    ...existing,
    ...safeUpdates,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.questions[idx] = updated;
  saveDb(db);
  res.json({ question: updated });
});

app.delete('/api/questions/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const existing = db.questions.find((q) => q.id === req.params.id && q.teacherId === user.id);
  if (!existing) {
    res.status(404).json({ error: 'Question not found.' });
    return;
  }
  if (existing.examId) {
    const parentExam = db.exams.find((e) => e.id === existing.examId);
    if (parentExam?.isLocked) {
      res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً. قم بإلغاء القفل قبل الحذف.' });
      return;
    }
  }
  db.questions = db.questions.filter((q) => q.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// Objective Auto-Graded Student Submissions
app.get('/api/submissions', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const examId = req.query.examId as string | undefined;
  const db = loadDb();
  let list = db.submissions.filter((s) => s.teacherId === user.id);
  if (examId) list = list.filter((s) => s.examId === examId);
  res.json({ submissions: list });
});

app.post('/api/submissions', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const body = req.body as Partial<GradedSubmission>;
  if (!body.examId || !body.versionId || !body.studentName?.trim()) {
    res.status(400).json({ error: 'Exam, form version, and student name are required.' });
    return;
  }
  const db = loadDb();
  const ownsExam = db.exams.some((e) => e.id === body.examId && e.teacherId === user.id);
  if (!ownsExam) {
    res.status(403).json({ error: 'Exam folder not found.' });
    return;
  }
  if (
    body.versionId !== 'master' &&
    !db.versions.some((v) => v.id === body.versionId && v.examId === body.examId && v.teacherId === user.id)
  ) {
    res.status(403).json({ error: 'Referenced exam version does not belong to this exam.' });
    return;
  }

  const clampNum = (v: unknown, max: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(max, Math.round(n * 100) / 100));
  };
  const cleanSub = sanitizeSubmissionPayload(body.answers, body.itemResults);
  const submission: GradedSubmission = {
    id: `sub_${crypto.randomBytes(6).toString('hex')}`,
    examId: body.examId,
    teacherId: user.id,
    versionId: sanitizePlainString(body.versionId, 60),
    versionLabel: sanitizePlainString(body.versionLabel, 40),
    studentName: sanitizePlainString(body.studentName, 160),
    studentSeatNo: sanitizePlainString(body.studentSeatNo, 60),
    objectiveScore: clampNum(body.objectiveScore, 10000),
    objectiveMax: clampNum(body.objectiveMax, 10000),
    manualEssayScore: clampNum(body.manualEssayScore, 10000),
    manualEssayMax: clampNum(body.manualEssayMax, 10000),
    totalScore: clampNum(body.totalScore, 10000),
    totalMax: clampNum(body.totalMax, 10000),
    percentage: clampNum(body.percentage, 100),
    answers: cleanSub.answers,
    itemResults: cleanSub.itemResults,
    gradedByMode: body.gradedByMode === 'omr_scan' ? 'omr_scan' : 'quick_tap',
    flaggedReviewCount: Number.isFinite(Number(body.flaggedReviewCount))
      ? Math.max(0, Math.min(300, Math.round(Number(body.flaggedReviewCount))))
      : 0,
    essayStatus:
      body.essayStatus === 'graded' || body.essayStatus === 'pending_manual' || body.essayStatus === 'not_applicable'
        ? body.essayStatus
        : Number(body.manualEssayMax) > 0
        ? Number(body.manualEssayScore) > 0
          ? 'graded'
          : 'pending_manual'
        : 'not_applicable',
    createdAt: new Date().toISOString(),
  };

  db.submissions.unshift(submission);
  saveDb(db);
  res.status(201).json({ submission });
});

app.patch('/api/submissions/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const body = req.body as {
    manualEssayScore?: number;
    essayStatus?: 'graded' | 'pending_manual' | 'not_applicable';
    studentName?: string;
    studentSeatNo?: string;
  };
  const db = loadDb();
  const idx = db.submissions.findIndex((s) => s.id === req.params.id && s.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Submission record not found.' });
    return;
  }

  const existing = db.submissions[idx];
  const essayMax = Math.max(0, Number(existing.manualEssayMax) || 0);
  let nextEssayScore = existing.manualEssayScore || 0;
  if (typeof body.manualEssayScore !== 'undefined') {
    const parsed = Number(body.manualEssayScore);
    if (!Number.isFinite(parsed)) {
      res.status(400).json({ error: 'Invalid manual essay score.' });
      return;
    }
    nextEssayScore = Math.max(0, Math.min(essayMax, Math.round(parsed * 100) / 100));
  }

  const nextEssayStatus: GradedSubmission['essayStatus'] =
    essayMax === 0
      ? 'not_applicable'
      : body.essayStatus === 'pending_manual' || body.essayStatus === 'graded'
      ? body.essayStatus
      : 'graded';

  const effectiveEssay = nextEssayStatus === 'pending_manual' ? 0 : nextEssayScore;
  const objScore = Math.max(0, Number(existing.objectiveScore) || 0);
  const totalMax = Math.max(1, Number(existing.totalMax) || objScore + essayMax);
  const totalScore = Math.round((objScore + effectiveEssay) * 100) / 100;
  const percentage = Math.max(0, Math.min(100, Math.round((totalScore / totalMax) * 1000) / 10));

  const updated: GradedSubmission = {
    ...existing,
    studentName:
      typeof body.studentName === 'string' && body.studentName.trim()
        ? sanitizePlainString(body.studentName, 160)
        : existing.studentName,
    studentSeatNo:
      typeof body.studentSeatNo === 'string'
        ? sanitizePlainString(body.studentSeatNo, 60)
        : existing.studentSeatNo,
    manualEssayScore: effectiveEssay,
    totalScore,
    percentage,
    essayStatus: nextEssayStatus,
  };

  db.submissions[idx] = updated;
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'SUBMISSION_ESSAY_GRADED',
    'submission',
    updated.id,
    `Essay score ${updated.manualEssayScore}/${essayMax} (${updated.essayStatus})`
  );
  res.json({ submission: updated });
});

app.delete('/api/submissions/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const existing = db.submissions.find((s) => s.id === req.params.id && s.teacherId === user.id);
  if (!existing) {
    res.status(404).json({ error: 'Submission record not found.' });
    return;
  }
  db.submissions = db.submissions.filter((s) => s.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// Saved Versions routes
app.get('/api/versions', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const examId = req.query.examId as string | undefined;
  const db = loadDb();
  let list = db.versions.filter((v) => v.teacherId === user.id);
  if (examId) list = list.filter((v) => v.examId === examId);
  res.json({ versions: list });
});

app.post('/api/versions/batch', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { examId, versions } = req.body as { examId?: string; versions?: ExamVersion[] };
  if (typeof examId !== 'string' || !examId.trim() || !Array.isArray(versions) || versions.length === 0) {
    res.status(400).json({ error: 'Valid examId and non-empty versions array are required.' });
    return;
  }
  if (versions.length > 24) {
    res.status(400).json({ error: 'Maximum 24 versions per batch.' });
    return;
  }
  const db = loadDb();
  const targetExam = db.exams.find((e) => e.id === examId && e.teacherId === user.id);
  if (!targetExam) {
    res.status(403).json({ error: 'Exam not found.' });
    return;
  }
  if (targetExam.isLocked) {
    res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً لحماية النماذج المعتمدة. قم بإلغاء القفل أولاً.' });
    return;
  }
  const plan = db.plans.find((p) => p.id === user.planId);
  if (plan && versions.length > plan.maxVersionsPerExam) {
    res.status(403).json({ error: `Your plan allows up to ${plan.maxVersionsPerExam} versions per exam.` });
    return;
  }

  db.versions = db.versions.filter((v) => v.examId !== examId || v.teacherId !== user.id);
  const now = new Date().toISOString();
  const sanitizedVersions: ExamVersion[] = versions.map((v, vIdx) => {
    const cleanQuestions = Array.isArray(v?.questions)
      ? v.questions.slice(0, 200).map((q, qIdx) => {
          const clean = sanitizeQuestionUpdates(q || {});
          return {
            id: sanitizePlainString(q?.id, 60) || `q_${vIdx}_${qIdx}`,
            teacherId: user.id,
            examId,
            sectionId: clean.sectionId,
            orderIndex: clean.orderIndex ?? qIdx,
            type: clean.type || 'mcq_single',
            stemHtml: clean.stemHtml || '',
            imageUrl: clean.imageUrl,
            geometryShapeId: clean.geometryShapeId,
            geometryPlacement: clean.geometryPlacement,
            geometryScene: clean.geometryScene,
            physicsShapeId: clean.physicsShapeId,
            physicsPlacement: clean.physicsPlacement,
            physicsScene: clean.physicsScene,
            marks: clean.marks || 1,
            difficulty: clean.difficulty || 'medium',
            bloomLevel: clean.bloomLevel || 'understand',
            subject: clean.subject || '',
            gradeLevel: clean.gradeLevel || '',
            language: clean.language || targetExam.language,
            tags: clean.tags || [],
            learningObjective: clean.learningObjective,
            options: clean.options,
            correctBoolean: clean.correctBoolean,
            matchingPairs: clean.matchingPairs,
            orderingItems: clean.orderingItems,
            classificationItems: clean.classificationItems,
            subQuestions: clean.subQuestions,
            modelAnswerHtml: clean.modelAnswerHtml || '',
            rubricHtml: clean.rubricHtml,
            answerSpaceLines: clean.answerSpaceLines,
            drawingBoxHeightMm: clean.drawingBoxHeightMm,
            forceNewPageBefore: Boolean(clean.forceNewPageBefore),
            isolateOnOwnPage: Boolean(clean.isolateOnOwnPage),
            createdAt: sanitizePlainString(q?.createdAt, 40) || now,
            updatedAt: now,
          };
        })
      : [];
    const computedBreakdown: Record<'easy' | 'medium' | 'hard', number> = {
      easy: 0,
      medium: 0,
      hard: 0,
    };
    cleanQuestions.forEach((cq) => {
      computedBreakdown[cq.difficulty] = (computedBreakdown[cq.difficulty] || 0) + 1;
    });
    const computedTotalMarks = cleanQuestions.reduce((sum, cq) => sum + (Number(cq.marks) || 0), 0);
    const versionLabel = sanitizePlainString(v?.versionLabel, 40) || String(vIdx + 1);
    const seed = Number.isFinite(Number(v?.seed)) ? Number(v.seed) : vIdx + 1;
    return {
      id: sanitizePlainString(v?.id, 60) || `ver_${crypto.randomBytes(5).toString('hex')}`,
      examId,
      teacherId: user.id,
      versionLabel,
      seed,
      integrityHash: computeVersionIntegrityDigest(examId, versionLabel, seed),
      strategy:
        v?.strategy === 'shuffle_questions' ||
        v?.strategy === 'shuffle_options' ||
        v?.strategy === 'parallel_bank' ||
        v?.strategy === 'hybrid'
          ? v.strategy
          : 'hybrid',
      questions: cleanQuestions,
      answerKey: sanitizeAnswerKeyEntries(v?.answerKey),
      totalMarks: computedTotalMarks > 0 ? Math.round(computedTotalMarks * 100) / 100 : targetExam.totalMarks,
      difficultyBreakdown: computedBreakdown,
      createdAt: sanitizePlainString(v?.createdAt, 40) || now,
    };
  });
  db.versions.push(...sanitizedVersions);
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'VERSIONS_GENERATED', 'exam', examId, `Generated ${sanitizedVersions.length} forms.`);
  res.json({ versions: sanitizedVersions });
});

// Exported A4 Paper Archive inside Exam Folders (Read-only snapshot of exact exported template + paper)
app.get('/api/exam-exports', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const examId = typeof req.query.examId === 'string' ? req.query.examId.trim() : undefined;
  const db = loadDb();
  let list = (db.examExports || []).filter((ex) => ex.teacherId === user.id);
  if (examId) {
    const ownsExam = db.exams.some((e) => e.id === examId && e.teacherId === user.id);
    if (!ownsExam && db.exams.some((e) => e.id === examId)) {
      recordSecurityIncident(req, {
        category: 'IDOR_CROSS_TENANT_ATTEMPT',
        severity: 'high',
        points: 45,
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        details: `Attempted to read exported paper archive of another educator exam (${examId}).`,
      });
      res.status(403).json({ error: 'غير مصرح بالوصول إلى أرشيف هذا الامتحان.' });
      return;
    }
    list = list.filter((ex) => ex.examId === examId);
  }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ exports: list });
});

app.post('/api/exam-exports', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const burst = checkExamDataBurst(req, user, 'export');
  if (burst.blocked) {
    res.setHeader('Retry-After', String(burst.retryAfterSec || 30));
    res.status(429).json({ error: 'تم إبطاء عمليات التصدير مؤقتاً لحماية الأوراق الامتحانية.' });
    return;
  }
  const body = (req.body || {}) as Partial<ExamExportRecord>;
  const examId = sanitizePlainString(body.examId, 60);
  if (!examId) {
    res.status(400).json({ error: 'معرّف الامتحان مطلوب لحفظ النسخة في الأرشيف.' });
    return;
  }
  const db = loadDb();
  const targetExam = db.exams.find((e) => e.id === examId && e.teacherId === user.id);
  if (!targetExam) {
    if (db.exams.some((e) => e.id === examId)) {
      recordSecurityIncident(req, {
        category: 'IDOR_CROSS_TENANT_ATTEMPT',
        severity: 'high',
        points: 45,
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        details: `Attempted to archive export into another educator exam (${examId}).`,
      });
    }
    res.status(403).json({ error: 'مجلد الامتحان غير موجود أو غير تابع لحسابك.' });
    return;
  }

  const now = new Date().toISOString();
  const cleanQuestions: Question[] = Array.isArray(body.questions)
    ? body.questions.slice(0, 220).map((q, qIdx) => {
        const clean = sanitizeQuestionUpdates(q || {});
        return {
          id: sanitizePlainString(q?.id, 60) || `q_exp_${qIdx}`,
          teacherId: user.id,
          examId,
          sectionId: clean.sectionId,
          orderIndex: clean.orderIndex ?? qIdx,
          type: clean.type || 'mcq_single',
          stemHtml: clean.stemHtml || '',
          imageUrl: clean.imageUrl,
          imageSize: clean.imageSize,
          imageScalePct: clean.imageScalePct,
          imagePlacement: clean.imagePlacement,
          geometryShapeId: clean.geometryShapeId,
          geometryPlacement: clean.geometryPlacement,
          geometryScalePct: clean.geometryScalePct,
          geometryScene: clean.geometryScene,
          physicsShapeId: clean.physicsShapeId,
          physicsPlacement: clean.physicsPlacement,
          physicsScalePct: clean.physicsScalePct,
          physicsScene: clean.physicsScene,
          chemistryShapeId: clean.chemistryShapeId,
          chemistryPlacement: clean.chemistryPlacement,
          chemistryScalePct: clean.chemistryScalePct,
          chemistryScene: clean.chemistryScene,
          algebraShapeId: clean.algebraShapeId,
          algebraPlacement: clean.algebraPlacement,
          algebraScalePct: clean.algebraScalePct,
          algebraScene: clean.algebraScene,
          marks: clean.marks || 1,
          difficulty: clean.difficulty || 'medium',
          bloomLevel: clean.bloomLevel || 'understand',
          subject: clean.subject || targetExam.subject,
          gradeLevel: clean.gradeLevel || targetExam.gradeLevel,
          language: clean.language || targetExam.language,
          tags: clean.tags || [],
          learningObjective: clean.learningObjective,
          options: clean.options,
          correctBoolean: clean.correctBoolean,
          matchingPairs: clean.matchingPairs,
          orderingItems: clean.orderingItems,
          classificationItems: clean.classificationItems,
          wordBankWords: clean.wordBankWords,
          calloutCount: clean.calloutCount,
          subQuestions: clean.subQuestions,
          modelAnswerHtml: clean.modelAnswerHtml || '',
          rubricHtml: clean.rubricHtml,
          answerSpaceLines: clean.answerSpaceLines,
          drawingBoxHeightMm: clean.drawingBoxHeightMm,
          accentColor: clean.accentColor,
          stemBgColor: clean.stemBgColor,
          stemTextColor: clean.stemTextColor,
          forceNewPageBefore: Boolean(clean.forceNewPageBefore),
          isolateOnOwnPage: Boolean(clean.isolateOnOwnPage),
          createdAt: sanitizePlainString(q?.createdAt, 40) || now,
          updatedAt: now,
        };
      })
    : db.questions.filter((q) => q.examId === examId && q.teacherId === user.id).sort((a, b) => a.orderIndex - b.orderIndex);

  const cleanSections =
    Array.isArray(body.sections) && body.sections.length > 0
      ? body.sections.slice(0, 20).map((sec, sIdx) => ({
          id: sanitizePlainString(sec?.id, 40) || `sec_${sIdx + 1}`,
          title: sanitizePlainString(sec?.title, 160) || `Section ${sIdx + 1}`,
          instructions: sec?.instructions ? sanitizePlainString(sec.instructions, 500) : undefined,
          orderIndex: sIdx,
        }))
      : targetExam.sections;

  const exportFormat: ExamExportRecord['exportFormat'] =
    body.exportFormat === 'pdf' || body.exportFormat === 'docx' || body.exportFormat === 'print'
      ? body.exportFormat
      : 'snapshot';
  const versionLabel = sanitizePlainString(body.versionLabel, 40) || (targetExam.language === 'en' ? 'Master' : 'الأساسية');
  const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : 0;
  const computedTotalMarks = cleanQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);

  const record: ExamExportRecord = {
    id: `exp_${crypto.randomBytes(6).toString('hex')}`,
    examId,
    teacherId: user.id,
    title: sanitizePlainString(body.title, 200) || targetExam.title,
    versionLabel,
    exportFormat,
    templateName: sanitizePlainString(body.templateName, 140) || targetExam.template.headerLayout || 'three_column',
    templateSnapshot: sanitizeExamTemplateInput(body.templateSnapshot, targetExam.template),
    examLanguage: body.examLanguage === 'en' || body.examLanguage === 'ar' ? body.examLanguage : targetExam.language,
    durationMinutes: Number.isFinite(Number(body.durationMinutes))
      ? Math.max(5, Math.min(600, Number(body.durationMinutes)))
      : targetExam.durationMinutes,
    totalMarks:
      Number.isFinite(Number(body.totalMarks)) && Number(body.totalMarks) > 0
        ? Number(body.totalMarks)
        : computedTotalMarks || targetExam.totalMarks,
    sections: cleanSections,
    questions: cleanQuestions,
    answerKey: Array.isArray(body.answerKey) ? sanitizeAnswerKeyEntries(body.answerKey) : undefined,
    seed: seed > 0 ? seed : undefined,
    integrityDigest: computeVersionIntegrityDigest(examId, versionLabel, seed),
    createdAt: now,
  };

  if (!Array.isArray(db.examExports)) db.examExports = [];
  db.examExports.unshift(record);
  const perExam = db.examExports.filter((ex) => ex.examId === examId && ex.teacherId === user.id);
  if (perExam.length > 40) {
    const keepIds = new Set(perExam.slice(0, 40).map((ex) => ex.id));
    db.examExports = db.examExports.filter((ex) => ex.examId !== examId || keepIds.has(ex.id));
  }
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'EXAM_EXPORT_ARCHIVED',
    'exam_export',
    record.id,
    `Archived ${record.exportFormat.toUpperCase()} snapshot (${record.versionLabel}) for "${targetExam.title}"`
  );
  res.status(201).json({ exportRecord: record });
});

app.delete('/api/exam-exports/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const target = (db.examExports || []).find((ex) => ex.id === req.params.id && ex.teacherId === user.id);
  if (!target) {
    res.status(404).json({ error: 'سجل النسخة المصدّرة غير موجود.' });
    return;
  }
  const parentExam = db.exams.find((e) => e.id === target.examId);
  if (parentExam?.isLocked) {
    res.status(423).json({ error: 'مجلد الامتحان مقفل حالياً لحمايته. قم بإلغاء القفل قبل حذف السجلات.' });
    return;
  }
  db.examExports = (db.examExports || []).filter((ex) => ex.id !== target.id);
  saveDb(db);
  res.json({ ok: true });
});

// Teacher profile, smart presets & security activity log
app.put('/api/profile', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  const { institution, specialization, preferredLanguage, phone, preferences } = req.body as Partial<UserProfile> & {
    preferences?: TeacherPreferences;
  };
  if (institution !== undefined) db.users[idx].institution = sanitizePlainString(institution, 200);
  if (specialization !== undefined) db.users[idx].specialization = sanitizePlainString(specialization, 160);
  if (preferredLanguage === 'ar' || preferredLanguage === 'en') db.users[idx].preferredLanguage = preferredLanguage;
  if (phone !== undefined) db.users[idx].phone = sanitizePlainString(phone, 24);
  if (preferences !== undefined && preferences && typeof preferences === 'object') {
    const prevPrefs =
      db.users[idx].preferences ||
      buildDefaultPreferencesForTeacher(db.users[idx].preferredLanguage, db.users[idx].institution, db.users[idx].fullName);
    const cleanedTplFields = sanitizeExamTemplateInput(
      {
        institutionName: preferences.defaultInstitutionName,
        logoUrl: preferences.defaultLogoUrl,
        confidentialityLabel: preferences.defaultConfidentialityLabel,
        showInstitutionName: preferences.defaultShowInstitutionName,
        showExamTitle: preferences.defaultShowExamTitle,
        showConfidentialityLabel: preferences.defaultShowConfidentialityLabel,
        showVersionBadge: preferences.defaultShowVersionBadge,
        headerLayout: preferences.defaultHeaderLayout,
        headerAccentTone: preferences.defaultHeaderAccentTone,
        questionNumberStyle: preferences.defaultQuestionNumberStyle,
        sectionDividerStyle: preferences.defaultSectionDividerStyle,
        pageMarginMm: preferences.defaultPageMarginMm,
        geometryPrintSize: preferences.defaultGeometryPrintSize,
        defaultQuestionImageSize: preferences.defaultQuestionImageSize,
        defaultOptionImageSize: preferences.defaultOptionImageSize,
        borderStyle: preferences.defaultBorderStyle,
        pageNumberStyle: preferences.defaultPageNumberStyle,
        fontFamily: preferences.defaultFontFamily,
        fontSizePt: preferences.defaultFontSizePt,
        layoutColumns: preferences.defaultLayoutColumns,
        answerLinesMode: preferences.defaultAnswerLinesMode,
        paperGradingMode: preferences.defaultPaperGradingMode,
        hideQuestionMarks: preferences.defaultHideQuestionMarks,
        showBloomLevel: preferences.defaultShowBloomLevel,
        marksGridPlacement: preferences.defaultMarksGridPlacement,
        studentBoxCount: preferences.defaultStudentBoxCount,
        studentBoxSize: preferences.defaultStudentBoxSize,
        showExaminerMarksGrid: preferences.defaultShowExaminerMarksGrid,
        showQuestionMarkBox: preferences.defaultShowQuestionMarkBox,
        antiCopyProtection: preferences.defaultAntiCopyProtection,
        sealedExamMode: preferences.defaultSealedExamMode,
        showStudentBlock: preferences.defaultShowStudentBlock,
        showQrCode: preferences.defaultShowQrCode,
        showBarcode: preferences.defaultShowBarcode,
        showWatermark: preferences.defaultShowWatermark,
        footerRight: preferences.defaultFooterRight,
        footerCenter: preferences.defaultFooterCenter,
        footerLeft: preferences.defaultFooterLeft,
        showFooterSignaturesOnLastPageOnly: preferences.defaultShowFooterLastPageOnly,
        headerBoxes: preferences.defaultHeaderBoxes,
        studentFields: preferences.defaultStudentFields,
      },
      buildTemplateFromPreset(preferences.presetKey || prevPrefs.presetKey, {
        teacherName: db.users[idx].fullName,
        institution: db.users[idx].institution,
      }).template
    );
    const sanitizedQuestionType =
      typeof preferences.defaultQuestionType === 'string' &&
      sanitizeQuestionUpdates({ type: preferences.defaultQuestionType }).type
        ? preferences.defaultQuestionType
        : prevPrefs.defaultQuestionType || 'mcq_single';
    const sanitizedBloom =
      typeof preferences.defaultBloomLevel === 'string' &&
      sanitizeQuestionUpdates({ bloomLevel: preferences.defaultBloomLevel }).bloomLevel
        ? preferences.defaultBloomLevel
        : prevPrefs.defaultBloomLevel || 'understand';
    const sanitizedDifficulty =
      preferences.defaultDifficulty === 'easy' ||
      preferences.defaultDifficulty === 'medium' ||
      preferences.defaultDifficulty === 'hard'
        ? preferences.defaultDifficulty
        : prevPrefs.defaultDifficulty || 'medium';
    db.users[idx].preferences = {
      ...prevPrefs,
      defaultExamLanguage:
        preferences.defaultExamLanguage === 'en' || preferences.defaultExamLanguage === 'ar'
          ? preferences.defaultExamLanguage
          : prevPrefs.defaultExamLanguage,
      presetKey: preferences.presetKey || prevPrefs.presetKey,
      customTemplateId: preferences.customTemplateId ? sanitizePlainString(preferences.customTemplateId, 60) : undefined,
      defaultInstitutionName: cleanedTplFields.institutionName,
      defaultLogoUrl: cleanedTplFields.logoUrl,
      defaultConfidentialityLabel: cleanedTplFields.confidentialityLabel,
      defaultHeaderLayout: cleanedTplFields.headerLayout || 'three_column',
      defaultHeaderAccentTone: cleanedTplFields.headerAccentTone || 'classic_ink',
      defaultQuestionNumberStyle: cleanedTplFields.questionNumberStyle || 's_colon',
      defaultSectionDividerStyle: cleanedTplFields.sectionDividerStyle || 'underline',
      defaultPageMarginMm: cleanedTplFields.pageMarginMm || 'normal',
      defaultGeometryPrintSize: cleanedTplFields.geometryPrintSize || 'medium',
      defaultQuestionImageSize:
        sanitizeQuestionImageSize(preferences.defaultQuestionImageSize) ||
        prevPrefs.defaultQuestionImageSize ||
        'medium',
      defaultOptionImageSize:
        sanitizeQuestionImageSize(preferences.defaultOptionImageSize) ||
        prevPrefs.defaultOptionImageSize ||
        'medium',
      defaultQuestionType: sanitizedQuestionType,
      defaultBloomLevel: sanitizedBloom,
      defaultDifficulty: sanitizedDifficulty,
      autoSyncMcqModelAnswer:
        preferences.autoSyncMcqModelAnswer !== undefined
          ? Boolean(preferences.autoSyncMcqModelAnswer)
          : prevPrefs.autoSyncMcqModelAnswer ?? true,
      requireBankSelection:
        preferences.requireBankSelection !== undefined
          ? Boolean(preferences.requireBankSelection)
          : prevPrefs.requireBankSelection ?? true,
      defaultMcqOptionCount:
        preferences.defaultMcqOptionCount === 3 ||
        preferences.defaultMcqOptionCount === 4 ||
        preferences.defaultMcqOptionCount === 5
          ? preferences.defaultMcqOptionCount
          : prevPrefs.defaultMcqOptionCount ?? 4,
      defaultMarksPerQuestion:
        preferences.defaultMarksPerQuestion !== undefined && Number.isFinite(Number(preferences.defaultMarksPerQuestion))
          ? Math.max(0.25, Math.min(100, Number(preferences.defaultMarksPerQuestion)))
          : prevPrefs.defaultMarksPerQuestion ?? 2,
      defaultAnswerSpaceLines:
        preferences.defaultAnswerSpaceLines !== undefined && Number.isFinite(Number(preferences.defaultAnswerSpaceLines))
          ? Math.max(0, Math.min(20, Math.round(Number(preferences.defaultAnswerSpaceLines))))
          : prevPrefs.defaultAnswerSpaceLines ?? 0,
      defaultNumeralStyle:
        preferences.defaultNumeralStyle === 'arabic_indic' || preferences.defaultNumeralStyle === 'western'
          ? preferences.defaultNumeralStyle
          : prevPrefs.defaultNumeralStyle ?? (db.users[idx].preferredLanguage === 'en' ? 'western' : 'arabic_indic'),
      defaultContentDir:
        preferences.defaultContentDir === 'auto' ||
        preferences.defaultContentDir === 'rtl' ||
        preferences.defaultContentDir === 'ltr'
          ? preferences.defaultContentDir
          : prevPrefs.defaultContentDir ?? 'auto',
      defaultTranslationDirection:
        preferences.defaultTranslationDirection === 'auto' ||
        preferences.defaultTranslationDirection === 'en_to_ar' ||
        preferences.defaultTranslationDirection === 'ar_to_en'
          ? preferences.defaultTranslationDirection
          : prevPrefs.defaultTranslationDirection ?? 'auto',
      defaultBorderStyle: cleanedTplFields.borderStyle,
      defaultPageNumberStyle: cleanedTplFields.pageNumberStyle,
      defaultFontFamily: cleanedTplFields.fontFamily,
      defaultFontSizePt: cleanedTplFields.fontSizePt,
      defaultLayoutColumns: cleanedTplFields.layoutColumns || 1,
      defaultAnswerLinesMode: cleanedTplFields.answerLinesMode || 'default',
      defaultPaperGradingMode: cleanedTplFields.paperGradingMode || 'in_paper',
      defaultHideQuestionMarks: Boolean(cleanedTplFields.hideQuestionMarks),
      defaultShowBloomLevel: Boolean(cleanedTplFields.showBloomLevel),
      defaultShowInstitutionName: cleanedTplFields.showInstitutionName ?? true,
      defaultShowExamTitle: cleanedTplFields.showExamTitle ?? true,
      defaultShowConfidentialityLabel: cleanedTplFields.showConfidentialityLabel ?? true,
      defaultShowVersionBadge: cleanedTplFields.showVersionBadge ?? true,
      defaultMarksGridPlacement: cleanedTplFields.marksGridPlacement || 'top',
      defaultStudentBoxCount: cleanedTplFields.studentBoxCount ?? 6,
      defaultStudentBoxSize: cleanedTplFields.studentBoxSize || 'large',
      defaultShowExaminerMarksGrid: Boolean(cleanedTplFields.showExaminerMarksGrid),
      defaultShowQuestionMarkBox: Boolean(cleanedTplFields.showQuestionMarkBox),
      defaultAntiCopyProtection: Boolean(cleanedTplFields.antiCopyProtection),
      defaultSealedExamMode: Boolean(cleanedTplFields.sealedExamMode),
      defaultShowStudentBlock: cleanedTplFields.showStudentBlock,
      defaultShowQrCode: cleanedTplFields.showQrCode,
      defaultShowBarcode: cleanedTplFields.showBarcode ?? true,
      defaultShowWatermark: cleanedTplFields.showWatermark,
      defaultFooterRight: cleanedTplFields.footerRight,
      defaultFooterCenter: cleanedTplFields.footerCenter,
      defaultFooterLeft: cleanedTplFields.footerLeft,
      defaultShowFooterLastPageOnly: cleanedTplFields.showFooterSignaturesOnLastPageOnly ?? true,
      defaultHeaderBoxes: cleanedTplFields.headerBoxes,
      defaultStudentFields: cleanedTplFields.studentFields,
      librarySettings: preferences.librarySettings ?? prevPrefs.librarySettings,
    };
  }
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'PROFILE_PRESETS_UPDATED', 'teacher', user.id, 'Updated educator profile & default exam preferences.');
  res.json({ user: sanitizeUser(db.users[idx]) });
});

app.get('/api/security/my-activity', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const logs = db.auditLogs.filter((l) => l.actorId === user.id || l.targetId === user.id).slice(0, 40);
  res.json({ logs });
});

const ALLOWED_SECURITY_LOG_ACTIONS = new Set([
  'EXAM_PRINTED',
  'EXAM_EXPORTED_DOCX',
  'EXAM_EXPORTED_PDF',
  'ANSWER_KEY_VIEWED',
  'OMR_SHEET_PRINTED',
]);

app.post('/api/security/log-event', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { action, examId, details } = req.body as {
    action?: string;
    examId?: string;
    details?: string;
  };
  if (!action || !ALLOWED_SECURITY_LOG_ACTIONS.has(action)) {
    res.status(400).json({ error: 'Unsupported security event action.' });
    return;
  }
  const db = loadDb();
  if (examId) {
    const ownsExam = db.exams.some((e) => e.id === examId && e.teacherId === user.id);
    if (!ownsExam) {
      res.status(403).json({ error: 'Exam not found or unauthorized.' });
      return;
    }
  }
  const cleanDetails = sanitizePlainString(details || action, 240);
  appendAudit({ id: user.id, email: user.email }, action, examId ? 'exam' : 'teacher', examId || user.id, cleanDetails);
  res.json({ ok: true });
});

// Paper Seal & QR Integrity Verification (Teacher / Admin)
app.post('/api/security/verify-paper', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { qrPayload, examId: bodyExamId, versionLabel: bodyLabel, seed: bodySeed, fp: bodyFp } = req.body as {
    qrPayload?: string;
    examId?: string;
    versionLabel?: string;
    seed?: number | string;
    fp?: string;
  };

  let parsedExamId = sanitizePlainString(bodyExamId, 80);
  let parsedLabel = sanitizePlainString(bodyLabel, 40);
  let parsedSeed = Number(bodySeed);
  let parsedFp = sanitizePlainString(bodyFp, 64);
  let hasJsonPayload = false;
  let parsedBarcodeToken = '';

  const computeBarcodeDigest = (examIdVal: string, versionLabelVal?: string | null, seedVal?: number | null) => {
    const rawStr = `${examIdVal}|${versionLabelVal || 'MASTER'}|${seedVal || 0}`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < rawStr.length; i++) {
      hash ^= rawStr.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
  };

  if (typeof qrPayload === 'string' && qrPayload.trim()) {
    const raw = qrPayload.trim();
    if (raw.startsWith('{')) {
      hasJsonPayload = true;
      try {
        const obj = JSON.parse(raw) as Record<string, unknown>;
        if (typeof obj.examId === 'string') parsedExamId = sanitizePlainString(obj.examId, 80);
        if (typeof obj.form === 'string') parsedLabel = sanitizePlainString(obj.form, 40);
        if (typeof obj.versionLabel === 'string') parsedLabel = sanitizePlainString(obj.versionLabel, 40);
        if (obj.seed !== undefined) parsedSeed = Number(obj.seed);
        if (typeof obj.fp === 'string') parsedFp = sanitizePlainString(obj.fp, 64);
      } catch {
        res.status(400).json({ error: 'صيغة رمز QR غير صالحة للقراءة.' });
        return;
      }
    } else if (/^EX-[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+$/i.test(raw)) {
      parsedBarcodeToken = raw.toUpperCase();
    } else if (/^\d+$/.test(raw)) {
      parsedSeed = Number(raw);
    } else {
      parsedBarcodeToken = raw;
      parsedLabel = sanitizePlainString(raw, 40);
    }
  }

  const db = loadDb();

  // Direct Code-128 Exam Barcode verification (EX-<idCore>-<seed36|MST>-<digest4> or custom barcode label)
  if (parsedBarcodeToken) {
    const parts = parsedBarcodeToken.split('-');
    const isStandardExBarcode = parts.length === 4 && parts[0] === 'EX';
    if (isStandardExBarcode) {
      const [, idCore, formTag, digestPart] = parts;
      const accessibleVersions = db.versions.filter((v) => user.role === 'admin' || v.teacherId === user.id);
      const accessibleExams = db.exams.filter((e) => user.role === 'admin' || e.teacherId === user.id);

      const matchedVer = accessibleVersions.find((v) => {
        const cleanId = v.examId.replace(/^exam_/i, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        const vCore = (cleanId.slice(-8) || 'EXAM0001').padStart(4, '0');
        const vTag = v.seed.toString(36).toUpperCase();
        const vDigest = computeBarcodeDigest(v.examId, v.versionLabel, v.seed);
        return vCore === idCore && vTag === formTag && vDigest === digestPart;
      });

      if (matchedVer) {
        const exam = accessibleExams.find((e) => e.id === matchedVer.examId);
        const serverDigest = computeVersionIntegrityDigest(matchedVer.examId, matchedVer.versionLabel, matchedVer.seed);
        appendAudit(
          { id: user.id, email: user.email },
          'PAPER_BARCODE_VERIFIED',
          'exam',
          matchedVer.examId,
          `Verified Code-128 barcode ${parsedBarcodeToken} for Form (${matchedVer.versionLabel})`
        );
        res.json({
          valid: true,
          status: 'VALID',
          examId: matchedVer.examId,
          examTitle: exam?.title || matchedVer.examId,
          isLocked: Boolean(exam?.isLocked),
          versionLabel: matchedVer.versionLabel,
          seed: matchedVer.seed,
          questionCount: matchedVer.questions.length,
          totalMarks: matchedVer.totalMarks,
          integrityDigest: serverDigest,
          createdAt: matchedVer.createdAt,
          messageAr: `باركود أصلي معتمد — مرتبط حصرياً بامتحان "${exam?.title || matchedVer.examId}" (${matchedVer.versionLabel}).`,
          messageEn: `Authentic exam barcode — bound exclusively to "${exam?.title || matchedVer.examId}" (Form ${matchedVer.versionLabel}).`,
        });
        return;
      }

      if (formTag === 'MST') {
        const matchedExam = accessibleExams.find((e) => {
          const cleanId = e.id.replace(/^exam_/i, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
          const eCore = (cleanId.slice(-8) || 'EXAM0001').padStart(4, '0');
          const eDigest = computeBarcodeDigest(e.id, 'MASTER', 0);
          return eCore === idCore && eDigest === digestPart;
        });
        if (matchedExam) {
          const examQuestions = db.questions.filter((q) => q.examId === matchedExam.id);
          const serverDigest = computeVersionIntegrityDigest(matchedExam.id, 'MASTER', 0);
          appendAudit(
            { id: user.id, email: user.email },
            'PAPER_BARCODE_VERIFIED',
            'exam',
            matchedExam.id,
            `Verified Master Code-128 barcode ${parsedBarcodeToken}`
          );
          res.json({
            valid: true,
            status: 'VALID',
            examId: matchedExam.id,
            examTitle: matchedExam.title,
            isLocked: Boolean(matchedExam.isLocked),
            versionLabel: 'MASTER',
            seed: 0,
            questionCount: examQuestions.length,
            totalMarks: matchedExam.totalMarks,
            integrityDigest: serverDigest,
            createdAt: matchedExam.createdAt,
            messageAr: `باركود أصلي معتمد — يطابق النسخة الأساسية لامتحان "${matchedExam.title}".`,
            messageEn: `Authentic exam barcode — matches Master Copy of "${matchedExam.title}".`,
          });
          return;
        }
      }
    } else {
      const accessibleExams = db.exams.filter(
        (e) =>
          (user.role === 'admin' || e.teacherId === user.id) &&
          e.template?.barcodeCustomLabel &&
          e.template.barcodeCustomLabel.trim().toLowerCase() === parsedBarcodeToken.toLowerCase()
      );
      if (accessibleExams.length > 0) {
        const matchedExam = accessibleExams[0];
        const examQuestions = db.questions.filter((q) => q.examId === matchedExam.id);
        const serverDigest = computeVersionIntegrityDigest(matchedExam.id, 'MASTER', 0);
        res.json({
          valid: true,
          status: 'VALID',
          examId: matchedExam.id,
          examTitle: matchedExam.title,
          isLocked: Boolean(matchedExam.isLocked),
          versionLabel: 'MASTER',
          seed: 0,
          questionCount: examQuestions.length,
          totalMarks: matchedExam.totalMarks,
          integrityDigest: serverDigest,
          createdAt: matchedExam.createdAt,
          messageAr: `باركود الامتحان المخصص مطابق لامتحان "${matchedExam.title}".`,
          messageEn: `Custom exam barcode matches "${matchedExam.title}".`,
        });
        return;
      }
    }
  }

  const hasValidSeed = Number.isFinite(parsedSeed) && parsedSeed > 0;
  if (!parsedExamId && !hasValidSeed) {
    res.status(400).json({
      error: 'يرجى إدخال رمز الباركود أو معرف الامتحان مع البذرة أو لصق رمز QR كاملاً للتحقق الدقيق.',
    });
    return;
  }

  const candidateVersions = db.versions.filter((v) => {
    if (user.role !== 'admin' && v.teacherId !== user.id) return false;
    if (parsedExamId) {
      if (v.examId !== parsedExamId) return false;
      if (hasValidSeed) return v.seed === parsedSeed;
      if (parsedLabel) return v.versionLabel === parsedLabel;
      return false;
    }
    return hasValidSeed && v.seed === parsedSeed;
  });

  if (candidateVersions.length === 0) {
    res.json({
      valid: false,
      status: 'NOT_FOUND',
      messageAr: 'لم يتم العثور على نسخة امتحان مسجلة مطابقة لهذه البصمة أو الباركود.',
      messageEn: 'No matching saved exam form found for this seed, barcode, or QR signature.',
    });
    return;
  }

  const matched = candidateVersions[0];
  const exam = db.exams.find((e) => e.id === matched.examId);
  const serverDigest = computeVersionIntegrityDigest(matched.examId, matched.versionLabel, matched.seed);
  const expectedLegacyFp = `${matched.seed.toString(36).toUpperCase()}-${matched.examId.slice(-4).toUpperCase()}`;

  if (hasJsonPayload && !parsedFp) {
    appendAudit(
      { id: user.id, email: user.email },
      'PAPER_SEAL_VERIFIED',
      'exam',
      matched.examId,
      `Verification failed: JSON QR payload omitted fingerprint fp for Form (${matched.versionLabel}) seed=#${matched.seed}`
    );
    res.json({
      valid: false,
      status: 'FINGERPRINT_MISSING',
      examId: matched.examId,
      examTitle: exam?.title || matched.examId,
      isLocked: Boolean(exam?.isLocked),
      versionLabel: matched.versionLabel,
      seed: matched.seed,
      questionCount: matched.questions.length,
      totalMarks: matched.totalMarks,
      integrityDigest: serverDigest,
      createdAt: matched.createdAt,
      messageAr: 'رمز QR مفقود التوقيع الأمني (fp) — تعذر تأكيد أصالة الورقة.',
      messageEn: 'QR payload is missing the security fingerprint (fp) — authenticity cannot be confirmed.',
    });
    return;
  }

  const compareFixed = (a: string, b: string) => {
    const hKey = crypto.randomBytes(16);
    return crypto.timingSafeEqual(
      crypto.createHmac('sha256', hKey).update(a).digest(),
      crypto.createHmac('sha256', hKey).update(b).digest()
    );
  };
  const fpValid =
    !parsedFp
      ? !hasJsonPayload
      : compareFixed(parsedFp, serverDigest) || compareFixed(parsedFp, expectedLegacyFp);

  appendAudit(
    { id: user.id, email: user.email },
    'PAPER_SEAL_VERIFIED',
    'exam',
    matched.examId,
    `Verified Form (${matched.versionLabel}) seed=#${matched.seed} [fpValid=${fpValid}]`
  );

  res.json({
    valid: fpValid,
    status: fpValid ? 'VALID' : 'FINGERPRINT_MISMATCH',
    examId: matched.examId,
    examTitle: exam?.title || matched.examId,
    isLocked: Boolean(exam?.isLocked),
    versionLabel: matched.versionLabel,
    seed: matched.seed,
    questionCount: matched.questions.length,
    totalMarks: matched.totalMarks,
    integrityDigest: serverDigest,
    createdAt: matched.createdAt,
    messageAr: fpValid
      ? `وثيقة أصلية معتمدة — تطابق تام مع النموذج (${matched.versionLabel}) والبذرة #${matched.seed}.`
      : 'تم العثور على النموذج لكن رمز البصمة الأمنية غير متطابق — يُشتبه بتعديل يدوي.',
    messageEn: fpValid
      ? `Authentic verified form — matches Form (${matched.versionLabel}) with seed #${matched.seed}.`
      : 'Form found, but security fingerprint does not match — possible tampering.',
  });
});

// Teacher Portable Backup & Restore (Strictly Teacher-Isolated)
app.get('/api/teacher/export-backup', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const bundle = createTeacherExportBundle(db, user.id);
  appendAudit(
    { id: user.id, email: user.email },
    'TEACHER_BACKUP_EXPORTED',
    'teacher',
    user.id,
    `Exported portable backup (${(bundle.exams as unknown[]).length} exams, ${(bundle.questions as unknown[]).length} questions).`
  );
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="examstore_my_backup_${new Date().toISOString().slice(0, 10)}.json"`);
  res.send(JSON.stringify(bundle, null, 2));
});

app.post('/api/teacher/import-backup', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const body = (req.body || {}) as Record<string, unknown>;
  const rawExams = Array.isArray(body.exams) ? (body.exams as Partial<ExamFolder>[]) : [];
  const rawBanks = Array.isArray(body.questionBanks) ? (body.questionBanks as Partial<QuestionBank>[]) : [];
  const rawQuestions = Array.isArray(body.questions) ? (body.questions as Partial<Question>[]) : [];
  const rawShapes = Array.isArray(body.geometryShapes) ? (body.geometryShapes as Partial<PlaneGeometryShapeRecord>[]) : [];
  const rawPhysicsShapes = Array.isArray(body.physicsShapes) ? (body.physicsShapes as Partial<PhysicsDiagramRecord>[]) : [];
  const rawChemistryShapes = Array.isArray(body.chemistryShapes) ? (body.chemistryShapes as Partial<ChemistryDiagramRecord>[]) : [];
  const rawAlgebraShapes = Array.isArray(body.algebraShapes) ? (body.algebraShapes as Partial<AlgebraDiagramRecord>[]) : [];
  const rawTemplates = Array.isArray(body.customTemplates) ? (body.customTemplates as Partial<TeacherCustomTemplate>[]) : [];

  if (rawExams.length === 0 && rawBanks.length === 0 && rawQuestions.length === 0 && rawShapes.length === 0 && rawPhysicsShapes.length === 0 && rawChemistryShapes.length === 0 && rawAlgebraShapes.length === 0 && rawTemplates.length === 0) {
    res.status(400).json({ error: 'ملف النسخة الاحتياطية لا يحتوي على بيانات صالحة للاستيراد.' });
    return;
  }

  const db = loadDb();
  if (!Array.isArray(db.questionBanks)) db.questionBanks = [];
  const plan = db.plans.find((p) => p.id === user.planId);
  const currentExams = db.exams.filter((e) => e.teacherId === user.id).length;
  const currentQuestions = db.questions.filter((q) => q.teacherId === user.id).length;

  if (plan && currentExams + rawExams.length > plan.maxExams) {
    res.status(403).json({ error: 'استيراد المجلدات يتجاوز الحد الأقصى المسموح في باقتك الحالية.' });
    return;
  }
  if (plan && currentQuestions + rawQuestions.length > plan.maxQuestions) {
    res.status(403).json({ error: 'استيراد الأسئلة يتجاوز الحد الأقصى لبنك الأسئلة في باقتك.' });
    return;
  }

  const now = new Date().toISOString();
  const shapeIdMap = new Map<string, string>();
  const physicsShapeIdMap = new Map<string, string>();
  const chemistryShapeIdMap = new Map<string, string>();
  const algebraShapeIdMap = new Map<string, string>();
  const examIdMap = new Map<string, string>();
  const bankIdMap = new Map<string, string>();
  const sectionIdMap = new Map<string, string>();

  for (const rb of rawBanks.slice(0, 80)) {
    const cleanTitle = sanitizePlainString(rb?.title, 200);
    if (!cleanTitle) continue;
    const nextBankId = `bank_${crypto.randomBytes(6).toString('hex')}`;
    if (typeof rb?.id === 'string') bankIdMap.set(rb.id, nextBankId);
    db.questionBanks.unshift({
      id: nextBankId,
      teacherId: user.id,
      title: cleanTitle,
      subject: sanitizePlainString(rb?.subject, 160) || user.specialization || '',
      gradeLevel: sanitizePlainString(rb?.gradeLevel, 120) || '',
      institution: rb?.institution ? sanitizePlainString(rb.institution, 200) : undefined,
      chapter: rb?.chapter ? sanitizePlainString(rb.chapter, 160) : undefined,
      description: rb?.description ? sanitizePlainString(rb.description, 1000) : undefined,
      language: rb?.language === 'en' ? 'en' : 'ar',
      bankColor:
        typeof rb?.bankColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(rb.bankColor.trim())
          ? rb.bankColor.trim()
          : '#0284c7',
      createdAt: now,
      updatedAt: now,
    });
  }

  let importedShapes = 0;
  for (const s of rawShapes.slice(0, 120)) {
    const cleanScene = sanitizeGeometrySceneServer(s?.scene);
    if (!cleanScene) continue;
    const nextShapeId = `geo_${crypto.randomBytes(6).toString('hex')}`;
    if (typeof s?.id === 'string') shapeIdMap.set(s.id, nextShapeId);
    const rec: PlaneGeometryShapeRecord = {
      id: nextShapeId,
      teacherId: user.id,
      title: sanitizePlainString(s?.title, 160) || 'Imported Geometry Figure',
      gradeBand:
        s?.gradeBand === 'primary' || s?.gradeBand === 'preparatory' || s?.gradeBand === 'secondary' || s?.gradeBand === 'general'
          ? s.gradeBand
          : 'preparatory',
      presetKey: s?.presetKey ? sanitizePlainString(s.presetKey, 80) : undefined,
      tags: Array.isArray(s?.tags) ? s.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
      scene: cleanScene,
      previewPngUrl: s?.previewPngUrl ? sanitizeMediaUrl(s.previewPngUrl) || undefined : undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.geometryShapes.unshift(rec);
    importedShapes++;
  }

  let importedPhysicsShapes = 0;
  if (!Array.isArray(db.physicsShapes)) db.physicsShapes = [];
  for (const ps of rawPhysicsShapes.slice(0, 120)) {
    const cleanScene = sanitizePhysicsSceneServer(ps?.scene);
    if (!cleanScene) continue;
    const nextId = `phy_${crypto.randomBytes(6).toString('hex')}`;
    if (typeof ps?.id === 'string') physicsShapeIdMap.set(ps.id, nextId);
    const rec: PhysicsDiagramRecord = {
      id: nextId,
      teacherId: user.id,
      title: sanitizePlainString(ps?.title, 160) || 'Imported Physics Schematic',
      domain: cleanScene.domain,
      gradeBand:
        ps?.gradeBand === 'preparatory' || ps?.gradeBand === 'secondary' || ps?.gradeBand === 'university' || ps?.gradeBand === 'general'
          ? ps.gradeBand
          : 'secondary',
      category: ps?.category ? sanitizePlainString(ps.category, 80) : undefined,
      presetKey: ps?.presetKey ? sanitizePlainString(ps.presetKey, 80) : undefined,
      tags: Array.isArray(ps?.tags) ? ps.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
      scene: cleanScene,
      previewPngUrl: ps?.previewPngUrl ? sanitizeMediaUrl(ps.previewPngUrl) || undefined : undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.physicsShapes.unshift(rec);
    importedPhysicsShapes++;
  }

  let importedChemistryShapes = 0;
  if (!Array.isArray(db.chemistryShapes)) db.chemistryShapes = [];
  for (const cs of rawChemistryShapes.slice(0, 120)) {
    const cleanScene = sanitizeChemistrySceneServer(cs?.scene);
    if (!cleanScene) continue;
    const nextId = `chm_${crypto.randomBytes(6).toString('hex')}`;
    if (typeof cs?.id === 'string') chemistryShapeIdMap.set(cs.id, nextId);
    const rec: ChemistryDiagramRecord = {
      id: nextId,
      teacherId: user.id,
      title: sanitizePlainString(cs?.title, 160) || 'Imported Chemistry Structure',
      domain: cleanScene.domain,
      gradeBand:
        cs?.gradeBand === 'preparatory' || cs?.gradeBand === 'secondary' || cs?.gradeBand === 'university' || cs?.gradeBand === 'general'
          ? cs.gradeBand
          : 'secondary',
      category: cs?.category ? sanitizePlainString(cs.category, 80) : undefined,
      presetKey: cs?.presetKey ? sanitizePlainString(cs.presetKey, 80) : undefined,
      tags: Array.isArray(cs?.tags) ? cs.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
      scene: cleanScene,
      previewPngUrl: cs?.previewPngUrl ? sanitizeMediaUrl(cs.previewPngUrl) || undefined : undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.chemistryShapes.unshift(rec);
    importedChemistryShapes++;
  }

  let importedAlgebraShapes = 0;
  if (!Array.isArray(db.algebraShapes)) db.algebraShapes = [];
  for (const als of rawAlgebraShapes.slice(0, 120)) {
    const cleanScene = sanitizeAlgebraSceneServer(als?.scene);
    if (!cleanScene) continue;
    const nextId = `alg_${crypto.randomBytes(6).toString('hex')}`;
    if (typeof als?.id === 'string') algebraShapeIdMap.set(als.id, nextId);
    const rec: AlgebraDiagramRecord = {
      id: nextId,
      teacherId: user.id,
      title: sanitizePlainString(als?.title, 160) || 'Imported Math Graph',
      domain: cleanScene.domain,
      gradeBand:
        als?.gradeBand === 'preparatory' || als?.gradeBand === 'secondary' || als?.gradeBand === 'university' || als?.gradeBand === 'general'
          ? als.gradeBand
          : 'secondary',
      category: als?.category ? sanitizePlainString(als.category, 80) : undefined,
      presetKey: als?.presetKey ? sanitizePlainString(als.presetKey, 80) : undefined,
      tags: Array.isArray(als?.tags) ? als.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
      scene: cleanScene,
      previewPngUrl: als?.previewPngUrl ? sanitizeMediaUrl(als.previewPngUrl) || undefined : undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.algebraShapes.unshift(rec);
    importedAlgebraShapes++;
  }

  const fallbackTpl = buildTemplateFromPreset('arabic_school', {
    teacherName: user.fullName,
    institution: user.institution,
  }).template;

  let importedExams = 0;
  for (const ex of rawExams.slice(0, 80)) {
    const nextExamId = `exam_${crypto.randomBytes(6).toString('hex')}`;
    if (typeof ex?.id === 'string') examIdMap.set(ex.id, nextExamId);
    const sections =
      Array.isArray(ex?.sections) && ex.sections.length > 0
        ? ex.sections.slice(0, 20).map((sec, idx) => {
            const nextSecId = `sec_${crypto.randomBytes(4).toString('hex')}`;
            if (typeof sec?.id === 'string') sectionIdMap.set(sec.id, nextSecId);
            return {
              id: nextSecId,
              title: sanitizePlainString(sec?.title, 160) || `Section ${idx + 1}`,
              instructions: sec?.instructions ? sanitizePlainString(sec.instructions, 500) : undefined,
              orderIndex: idx,
            };
          })
        : [{ id: `sec_${crypto.randomBytes(4).toString('hex')}`, title: 'القسم الأول', orderIndex: 0 }];

    const examRec: ExamFolder = {
      id: nextExamId,
      teacherId: user.id,
      title: sanitizePlainString(ex?.title, 200) || 'امتحان مستورد',
      subject: sanitizePlainString(ex?.subject, 160) || user.specialization || '',
      gradeLevel: sanitizePlainString(ex?.gradeLevel, 120) || '',
      durationMinutes: Number.isFinite(Number(ex?.durationMinutes)) ? Math.max(5, Math.min(600, Number(ex?.durationMinutes))) : 90,
      totalMarks: Number.isFinite(Number(ex?.totalMarks)) ? Math.max(1, Math.min(5000, Number(ex?.totalMarks))) : 50,
      language: ex?.language === 'en' ? 'en' : 'ar',
      description: sanitizePlainString(ex?.description, 1000),
      folderColor:
        typeof ex?.folderColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(ex.folderColor.trim())
          ? ex.folderColor.trim()
          : '#1d4ed8',
      sections,
      template: sanitizeExamTemplateInput(ex?.template, fallbackTpl),
      isLocked: false,
      createdAt: now,
      updatedAt: now,
    };
    db.exams.unshift(examRec);
    importedExams++;
  }

  let importedQuestions = 0;
  for (const rq of rawQuestions.slice(0, 400)) {
    const clean = sanitizeQuestionUpdates(rq || {});
    if (!clean.stemHtml?.trim() || !clean.modelAnswerHtml?.trim()) continue;
    const mappedExamId = rq?.examId && examIdMap.has(rq.examId) ? examIdMap.get(rq.examId) : undefined;
    const mappedBankId = rq?.bankId && bankIdMap.has(rq.bankId) ? bankIdMap.get(rq.bankId) : undefined;
    const mappedSectionId = rq?.sectionId && sectionIdMap.has(rq.sectionId) ? sectionIdMap.get(rq.sectionId) : undefined;
    const mappedShapeId = clean.geometryShapeId && shapeIdMap.has(clean.geometryShapeId)
      ? shapeIdMap.get(clean.geometryShapeId)
      : undefined;
    const mappedPhysicsShapeId = clean.physicsShapeId && physicsShapeIdMap.has(clean.physicsShapeId)
      ? physicsShapeIdMap.get(clean.physicsShapeId)
      : undefined;
    const mappedChemistryShapeId = clean.chemistryShapeId && chemistryShapeIdMap.has(clean.chemistryShapeId)
      ? chemistryShapeIdMap.get(clean.chemistryShapeId)
      : undefined;
    const mappedAlgebraShapeId = clean.algebraShapeId && algebraShapeIdMap.has(clean.algebraShapeId)
      ? algebraShapeIdMap.get(clean.algebraShapeId)
      : undefined;

    const qRec: Question = {
      id: `q_${crypto.randomBytes(6).toString('hex')}`,
      teacherId: user.id,
      examId: mappedExamId,
      bankId: mappedBankId,
      sectionId: mappedSectionId,
      orderIndex: clean.orderIndex ?? importedQuestions,
      type: clean.type || 'mcq_single',
      stemHtml: clean.stemHtml,
      imageUrl: clean.imageUrl,
      imageSize: clean.imageSize,
      geometryShapeId: mappedShapeId,
      geometryPlacement: clean.geometryPlacement,
      geometryScalePct: clean.geometryScalePct,
      geometryScene: clean.geometryScene,
      physicsShapeId: mappedPhysicsShapeId,
      physicsPlacement: clean.physicsPlacement,
      physicsScalePct: clean.physicsScalePct,
      physicsScene: clean.physicsScene,
      chemistryShapeId: mappedChemistryShapeId,
      chemistryPlacement: clean.chemistryPlacement,
      chemistryScalePct: clean.chemistryScalePct,
      chemistryScene: clean.chemistryScene,
      algebraShapeId: mappedAlgebraShapeId,
      algebraPlacement: clean.algebraPlacement,
      algebraScalePct: clean.algebraScalePct,
      algebraScene: clean.algebraScene,
      marks: clean.marks || 1,
      difficulty: clean.difficulty || 'medium',
      bloomLevel: clean.bloomLevel || 'understand',
      subject: clean.subject || user.specialization || '',
      gradeLevel: clean.gradeLevel || '',
      language: clean.language || 'ar',
      tags: clean.tags || [],
      learningObjective: clean.learningObjective,
      options: clean.options,
      correctBoolean: clean.correctBoolean,
      matchingPairs: clean.matchingPairs,
      orderingItems: clean.orderingItems,
      classificationItems: clean.classificationItems,
      subQuestions: clean.subQuestions,
      modelAnswerHtml: clean.modelAnswerHtml,
      rubricHtml: clean.rubricHtml,
      answerSpaceLines: clean.answerSpaceLines,
      drawingBoxHeightMm: clean.drawingBoxHeightMm,
      forceNewPageBefore: Boolean(clean.forceNewPageBefore),
      isolateOnOwnPage: Boolean(clean.isolateOnOwnPage),
      createdAt: now,
      updatedAt: now,
    };
    db.questions.push(qRec);
    importedQuestions++;
  }

  let importedTemplates = 0;
  for (const ct of rawTemplates.slice(0, 30)) {
    if (!ct?.name || !ct?.template) continue;
    db.customTemplates.unshift({
      id: `ctpl_${crypto.randomBytes(6).toString('hex')}`,
      teacherId: user.id,
      name: sanitizePlainString(ct.name, 140),
      description: sanitizePlainString(ct.description, 400),
      language: ct.language === 'en' ? 'en' : 'ar',
      template: sanitizeExamTemplateInput(ct.template, fallbackTpl),
      createdAt: now,
      updatedAt: now,
    });
    importedTemplates++;
  }

  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'TEACHER_BACKUP_IMPORTED',
    'teacher',
    user.id,
    `Imported backup: exams=${importedExams}, questions=${importedQuestions}, shapes=${importedShapes}, templates=${importedTemplates}.`
  );
  res.json({
    ok: true,
    importedExams,
    importedQuestions,
    importedShapes,
    importedPhysicsShapes,
    importedChemistryShapes,
    importedTemplates,
  });
});

app.get('/api/billing/my-purchases', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const purchases = db.purchases.filter((p) => p.teacherId === user.id);
  res.json({ purchases });
});

app.post('/api/billing/mock-checkout', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { planId } = req.body as { planId?: string };
  const db = loadDb();
  if (db.settings.monetizationEnabled && !db.settings.freeLaunchMode) {
    res.status(403).json({
      error: 'التفعيل التجريبي معطّل أثناء تفعيل الدفع الحقيقي. تواصل مع الإدارة لتفعيل الباقة أو شحن الرصيد.',
    });
    return;
  }
  const plan = db.plans.find((p) => p.id === planId && p.isActive);
  if (!plan) {
    res.status(404).json({ error: 'Selected plan not found.' });
    return;
  }
  const uIdx = db.users.findIndex((u) => u.id === user.id);
  if (uIdx !== -1) {
    db.users[uIdx].planId = plan.id;
    db.users[uIdx].subscriptionStatus = 'active';
  }
  const purchase: Purchase = {
    id: `pur_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    teacherName: user.fullName,
    teacherEmail: user.email,
    planId: plan.id,
    planName: plan.nameAr,
    amount: plan.priceMonthly,
    currency: plan.currency,
    paymentMethod: 'Mock Sandbox Checkout (تجريبي)',
    status: 'paid',
    isMockCheckout: true,
    invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
  };
  db.purchases.unshift(purchase);
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'PLAN_SUBSCRIBED_MOCK', 'purchase', purchase.id, `Subscribed to ${plan.id} via mock checkout.`);
  res.json({ purchase, user: sanitizeUser(db.users[uIdx]) });
});

// ======================== ADD-ON LIBRARIES MARKETPLACE & PLANE GEOMETRY STUDIO ========================
app.get('/api/libraries', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  res.json({
    libraries: db.libraries,
    installedSlugs: user.installedLibraries || [],
    freeLaunchMode: Boolean(db.settings.freeLaunchMode),
    monetizationEnabled: Boolean(db.settings.monetizationEnabled),
  });
});

app.post('/api/libraries/:id/install', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const lib = db.libraries.find((l) => l.id === req.params.id || l.slug === req.params.id);
  if (!lib) {
    res.status(404).json({ error: 'المكتبة غير موجودة في المتجر.' });
    return;
  }
  if (!lib.isAvailable) {
    res.status(403).json({ error: 'هذه المكتبة غير متاحة للتثبيت حالياً من قِبل الإدارة.' });
    return;
  }
  const uIdx = db.users.findIndex((u) => u.id === user.id);
  if (uIdx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }

  const unlockMethod = (req.body as { unlockMethod?: 'free' | 'credits' | 'mock_purchase' } | undefined)?.unlockMethod;
  const currentInstalled = new Set(db.users[uIdx].installedLibraries || []);
  const alreadyInstalled = currentInstalled.has(lib.slug);
  const teacherPlan = db.plans.find((p) => p.id === db.users[uIdx].planId);
  const hasPaidPlan = Boolean(teacherPlan && teacherPlan.priceMonthly > 0);
  const canInstallFree = lib.isFree || Boolean(db.settings.freeLaunchMode) || hasPaidPlan;

  let billedPurchase: Purchase | undefined;
  if (!alreadyInstalled && !canInstallFree) {
    if (unlockMethod === 'credits') {
      const credits = db.users[uIdx].examCredits || 0;
      if (credits < 1) {
        res.status(402).json({
          error: 'رصيد الامتحانات/المكتبات غير كافٍ. اشحن رصيدك أو استخدم التفعيل التجريبي.',
          requiresPurchase: true,
          priceMonthly: lib.priceMonthly,
        });
        return;
      }
      db.users[uIdx].examCredits = credits - 1;
    } else if (unlockMethod === 'mock_purchase') {
      if (db.settings.monetizationEnabled && !db.settings.freeLaunchMode) {
        res.status(403).json({
          error: 'التفعيل التجريبي للمكتبات معطّل أثناء تفعيل الدفع الحقيقي. تواصل مع الإدارة أو استخدم رصيدك.',
        });
        return;
      }
      billedPurchase = {
        id: `pur_${crypto.randomBytes(6).toString('hex')}`,
        teacherId: user.id,
        teacherName: user.fullName,
        teacherEmail: user.email,
        planId: lib.id,
        planName: `مكتبة: ${lib.nameAr}`,
        amount: lib.priceMonthly,
        currency: 'USD',
        paymentMethod: 'Mock Library Unlock (تجريبي)',
        status: 'paid',
        isMockCheckout: true,
        invoiceNumber: `LIB-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
      };
      db.purchases.unshift(billedPurchase);
    } else {
      res.status(402).json({
        error: `هذه مكتبة متقدمة مدفوعة ($${lib.priceMonthly}/شهرياً). اختر التفعيل بالرصيد أو الدفع التجريبي أو اطلب منحتها من الإدارة.`,
        requiresPurchase: true,
        priceMonthly: lib.priceMonthly,
      });
      return;
    }
  }

  currentInstalled.add(lib.slug);
  db.users[uIdx].installedLibraries = Array.from(currentInstalled);
  if (lib.slug === 'plane_geometry' || lib.slug === 'physics_circuits' || lib.slug === 'chemistry_organic' || lib.slug === 'algebra_studio' || lib.slug === 'booklets_studio') {
    const existingPrefs =
      db.users[uIdx].preferences ||
      buildDefaultPreferencesForTeacher(
        db.users[uIdx].preferredLanguage,
        db.users[uIdx].institution,
        db.users[uIdx].fullName
      );
    const nextLibSettings = { ...(existingPrefs.librarySettings || {}) };
    if (lib.slug === 'plane_geometry') {
      nextLibSettings.plane_geometry =
        nextLibSettings.plane_geometry ||
        buildDefaultPlaneGeometrySettings(db.users[uIdx].preferredLanguage);
    }
    if (lib.slug === 'physics_circuits') {
      nextLibSettings.physics_circuits =
        nextLibSettings.physics_circuits ||
        buildDefaultPhysicsLibrarySettings(db.users[uIdx].preferredLanguage);
    }
    if (lib.slug === 'chemistry_organic') {
      nextLibSettings.chemistry_organic =
        nextLibSettings.chemistry_organic ||
        buildDefaultChemistryLibrarySettings(db.users[uIdx].preferredLanguage);
    }
    if (lib.slug === 'algebra_studio') {
      nextLibSettings.algebra_studio =
        nextLibSettings.algebra_studio ||
        buildDefaultAlgebraLibrarySettings(db.users[uIdx].preferredLanguage);
    }
    if (lib.slug === 'booklets_studio') {
      nextLibSettings.booklets_studio =
        nextLibSettings.booklets_studio ||
        buildDefaultBookletLibrarySettings(db.users[uIdx].preferredLanguage, db.users[uIdx].fullName);
    }
    db.users[uIdx].preferences = {
      ...existingPrefs,
      librarySettings: nextLibSettings,
    };
  }
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'LIBRARY_INSTALLED',
    'library',
    lib.slug,
    `Installed library: ${lib.nameEn}${unlockMethod ? ` via ${unlockMethod}` : ''}`
  );
  res.json({
    user: sanitizeUser(db.users[uIdx]),
    installedSlugs: db.users[uIdx].installedLibraries,
    purchase: billedPurchase,
  });
});

app.post('/api/libraries/:id/uninstall', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const lib = db.libraries.find((l) => l.id === req.params.id || l.slug === req.params.id);
  const slugToRemove = lib ? lib.slug : req.params.id;
  const uIdx = db.users.findIndex((u) => u.id === user.id);
  if (uIdx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  const deleteDrawings = Boolean((req.body as { deleteDrawings?: boolean } | undefined)?.deleteDrawings);
  let deletedDrawingsCount = 0;

  db.users[uIdx].installedLibraries = (db.users[uIdx].installedLibraries || []).filter((s) => s !== slugToRemove);
  if (slugToRemove === 'plane_geometry') {
    if (db.users[uIdx].preferences?.librarySettings?.plane_geometry) {
      const nextLibSettings = { ...db.users[uIdx].preferences.librarySettings };
      delete nextLibSettings.plane_geometry;
      db.users[uIdx].preferences = {
        ...db.users[uIdx].preferences,
        librarySettings: nextLibSettings,
      };
    }
    if (deleteDrawings) {
      const beforeLen = db.geometryShapes.length;
      db.geometryShapes = db.geometryShapes.filter((s) => s.teacherId !== user.id);
      deletedDrawingsCount = beforeLen - db.geometryShapes.length;
    }
  } else if (slugToRemove === 'physics_circuits') {
    if (db.users[uIdx].preferences?.librarySettings?.physics_circuits) {
      const nextLibSettings = { ...db.users[uIdx].preferences.librarySettings };
      delete nextLibSettings.physics_circuits;
      db.users[uIdx].preferences = {
        ...db.users[uIdx].preferences,
        librarySettings: nextLibSettings,
      };
    }
    if (deleteDrawings) {
      const prevList = db.physicsShapes || [];
      const beforeLen = prevList.length;
      db.physicsShapes = prevList.filter((s) => s.teacherId !== user.id);
      deletedDrawingsCount = beforeLen - db.physicsShapes.length;
    }
  } else if (slugToRemove === 'chemistry_organic') {
    if (db.users[uIdx].preferences?.librarySettings?.chemistry_organic) {
      const nextLibSettings = { ...db.users[uIdx].preferences.librarySettings };
      delete nextLibSettings.chemistry_organic;
      db.users[uIdx].preferences = {
        ...db.users[uIdx].preferences,
        librarySettings: nextLibSettings,
      };
    }
    if (deleteDrawings) {
      const prevList = db.chemistryShapes || [];
      const beforeLen = prevList.length;
      db.chemistryShapes = prevList.filter((s) => s.teacherId !== user.id);
      deletedDrawingsCount = beforeLen - db.chemistryShapes.length;
    }
  } else if (slugToRemove === 'algebra_studio') {
    if (db.users[uIdx].preferences?.librarySettings?.algebra_studio) {
      const nextLibSettings = { ...db.users[uIdx].preferences.librarySettings };
      delete nextLibSettings.algebra_studio;
      db.users[uIdx].preferences = {
        ...db.users[uIdx].preferences,
        librarySettings: nextLibSettings,
      };
    }
    if (deleteDrawings) {
      const prevList = db.algebraShapes || [];
      const beforeLen = prevList.length;
      db.algebraShapes = prevList.filter((s) => s.teacherId !== user.id);
      deletedDrawingsCount = beforeLen - db.algebraShapes.length;
    }
  } else if (slugToRemove === 'booklets_studio') {
    if (db.users[uIdx].preferences?.librarySettings?.booklets_studio) {
      const nextLibSettings = { ...db.users[uIdx].preferences.librarySettings };
      delete nextLibSettings.booklets_studio;
      db.users[uIdx].preferences = {
        ...db.users[uIdx].preferences,
        librarySettings: nextLibSettings,
      };
    }
    if (deleteDrawings) {
      const prevList = db.booklets || [];
      const beforeLen = prevList.length;
      db.booklets = prevList.filter((b) => b.teacherId !== user.id);
      db.bookletExports = (db.bookletExports || []).filter((ex) => ex.teacherId !== user.id);
      deletedDrawingsCount = beforeLen - db.booklets.length;
    }
  }
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'LIBRARY_UNINSTALLED',
    'library',
    slugToRemove,
    `Uninstalled library: ${slugToRemove}${deleteDrawings ? ` (deleted ${deletedDrawingsCount} saved drawings)` : ''}`
  );
  res.json({
    user: sanitizeUser(db.users[uIdx]),
    installedSlugs: db.users[uIdx].installedLibraries,
    deletedDrawingsCount,
  });
});

function requireInstalledPlaneGeometry(user: StoredUser, db: ReturnType<typeof loadDb>): string | null {
  const lib = db.libraries.find((l) => l.slug === 'plane_geometry');
  if (!lib || !lib.isAvailable) {
    return 'مكتبة الهندسة المستوية معطّلة مؤقتاً من قِبل إدارة المنصة.';
  }
  if (!(user.installedLibraries || []).includes('plane_geometry')) {
    return 'يرجى تثبيت مكتبة الهندسة المستوية أولاً من متجر الإضافات والمكتبات.';
  }
  return null;
}

app.get('/api/geometry-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const shapes = db.geometryShapes
    .filter((s) => s.teacherId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ shapes });
});

app.post('/api/geometry-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledPlaneGeometry(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const body = req.body as Partial<PlaneGeometryShapeRecord>;
  const cleanScene = sanitizeGeometrySceneServer(body.scene);
  if (!body.title?.trim() || !cleanScene) {
    res.status(400).json({ error: 'عنوان الشكل وبيانات الرسم مطلوبة.' });
    return;
  }
  const now = new Date().toISOString();
  const record: PlaneGeometryShapeRecord = {
    id: `geo_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title: sanitizePlainString(body.title, 160),
    gradeBand:
      body.gradeBand === 'primary' ||
      body.gradeBand === 'preparatory' ||
      body.gradeBand === 'secondary' ||
      body.gradeBand === 'general'
        ? body.gradeBand
        : 'preparatory',
    presetKey: body.presetKey ? sanitizePlainString(body.presetKey, 80) : undefined,
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
    scene: cleanScene,
    previewPngUrl: body.previewPngUrl ? sanitizeMediaUrl(body.previewPngUrl) || undefined : undefined,
    linkedQuestionId: body.linkedQuestionId ? sanitizePlainString(body.linkedQuestionId, 60) : undefined,
    createdAt: now,
    updatedAt: now,
  };
  db.geometryShapes.unshift(record);
  saveDb(db);
  res.status(201).json({ shape: record });
});

app.put('/api/geometry-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledPlaneGeometry(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const idx = db.geometryShapes.findIndex((s) => s.id === req.params.id && s.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'الشكل الهندسي غير موجود.' });
    return;
  }
  const updates = (req.body || {}) as Partial<PlaneGeometryShapeRecord>;
  const existing = db.geometryShapes[idx];
  const updated: PlaneGeometryShapeRecord = {
    ...existing,
    title: updates.title !== undefined ? sanitizePlainString(updates.title, 160) || existing.title : existing.title,
    gradeBand:
      updates.gradeBand === 'primary' ||
      updates.gradeBand === 'preparatory' ||
      updates.gradeBand === 'secondary' ||
      updates.gradeBand === 'general'
        ? updates.gradeBand
        : existing.gradeBand,
    presetKey: updates.presetKey !== undefined ? sanitizePlainString(updates.presetKey, 80) : existing.presetKey,
    tags: Array.isArray(updates.tags)
      ? updates.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean)
      : existing.tags,
    scene: updates.scene !== undefined ? sanitizeGeometrySceneServer(updates.scene) || existing.scene : existing.scene,
    previewPngUrl:
      updates.previewPngUrl !== undefined
        ? sanitizeMediaUrl(updates.previewPngUrl) || existing.previewPngUrl
        : existing.previewPngUrl,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.geometryShapes[idx] = updated;
  saveDb(db);
  res.json({ shape: updated });
});

app.delete('/api/geometry-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const exists = db.geometryShapes.some((s) => s.id === req.params.id && s.teacherId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'الشكل الهندسي غير موجود.' });
    return;
  }
  db.geometryShapes = db.geometryShapes.filter((s) => !(s.id === req.params.id && s.teacherId === user.id));
  saveDb(db);
  res.json({ ok: true });
});

// ======================== PHYSICS CIRCUITS & OPTICS STUDIO ROUTES ========================
function requireInstalledPhysicsStudio(user: StoredUser, db: ReturnType<typeof loadDb>): string | null {
  const lib = db.libraries.find((l) => l.slug === 'physics_circuits');
  if (!lib || !lib.isAvailable) {
    return 'مكتبة الفيزياء والدوائر الكهربائية معطّلة مؤقتاً من قِبل إدارة المنصة.';
  }
  if (!(user.installedLibraries || []).includes('physics_circuits')) {
    return 'يرجى تثبيت مكتبة الفيزياء والدوائر الكهربائية أولاً من متجر الإضافات.';
  }
  return null;
}

app.get('/api/physics-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const shapes = (db.physicsShapes || [])
    .filter((s) => s.teacherId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ shapes });
});

app.post('/api/physics-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledPhysicsStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const body = (req.body || {}) as Partial<PhysicsDiagramRecord>;
  const cleanScene = sanitizePhysicsSceneServer(body.scene);
  if (!body.title?.trim() || !cleanScene) {
    res.status(400).json({ error: 'عنوان المخطط وبيانات الدائرة الفيزيائية مطلوبة.' });
    return;
  }
  const now = new Date().toISOString();
  const record: PhysicsDiagramRecord = {
    id: `phy_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title: sanitizePlainString(body.title, 160),
    domain: cleanScene.domain,
    gradeBand:
      body.gradeBand === 'preparatory' ||
      body.gradeBand === 'secondary' ||
      body.gradeBand === 'university' ||
      body.gradeBand === 'general'
        ? body.gradeBand
        : 'secondary',
    category: body.category ? sanitizePlainString(body.category, 80) : undefined,
    presetKey: body.presetKey ? sanitizePlainString(body.presetKey, 80) : undefined,
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
    scene: cleanScene,
    previewPngUrl: body.previewPngUrl ? sanitizeMediaUrl(body.previewPngUrl) || undefined : undefined,
    linkedQuestionId: body.linkedQuestionId ? sanitizePlainString(body.linkedQuestionId, 60) : undefined,
    createdAt: now,
    updatedAt: now,
  };
  if (!Array.isArray(db.physicsShapes)) db.physicsShapes = [];
  db.physicsShapes.unshift(record);
  saveDb(db);
  res.status(201).json({ shape: record });
});

app.put('/api/physics-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledPhysicsStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  if (!Array.isArray(db.physicsShapes)) db.physicsShapes = [];
  const idx = db.physicsShapes.findIndex((s) => s.id === req.params.id && s.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'المخطط الفيزيائي غير موجود.' });
    return;
  }
  const updates = (req.body || {}) as Partial<PhysicsDiagramRecord>;
  const existing = db.physicsShapes[idx];
  const nextScene = updates.scene !== undefined ? sanitizePhysicsSceneServer(updates.scene) || existing.scene : existing.scene;
  const updated: PhysicsDiagramRecord = {
    ...existing,
    title: updates.title !== undefined ? sanitizePlainString(updates.title, 160) || existing.title : existing.title,
    domain: nextScene.domain,
    gradeBand:
      updates.gradeBand === 'preparatory' ||
      updates.gradeBand === 'secondary' ||
      updates.gradeBand === 'university' ||
      updates.gradeBand === 'general'
        ? updates.gradeBand
        : existing.gradeBand,
    category: updates.category !== undefined ? sanitizePlainString(updates.category, 80) : existing.category,
    presetKey: updates.presetKey !== undefined ? sanitizePlainString(updates.presetKey, 80) : existing.presetKey,
    tags: Array.isArray(updates.tags)
      ? updates.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean)
      : existing.tags,
    scene: nextScene,
    previewPngUrl:
      updates.previewPngUrl !== undefined
        ? sanitizeMediaUrl(updates.previewPngUrl) || existing.previewPngUrl
        : existing.previewPngUrl,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.physicsShapes[idx] = updated;
  saveDb(db);
  res.json({ shape: updated });
});

app.delete('/api/physics-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const prevList = db.physicsShapes || [];
  const exists = prevList.some((s) => s.id === req.params.id && s.teacherId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'المخطط الفيزيائي غير موجود.' });
    return;
  }
  db.physicsShapes = prevList.filter((s) => !(s.id === req.params.id && s.teacherId === user.id));
  saveDb(db);
  res.json({ ok: true });
});

// ======================== CHEMISTRY & MOLECULAR STRUCTURES STUDIO ROUTES ========================
function requireInstalledChemistryStudio(user: StoredUser, db: ReturnType<typeof loadDb>): string | null {
  const lib = db.libraries.find((l) => l.slug === 'chemistry_organic');
  if (!lib || !lib.isAvailable) {
    return 'مكتبة الكيمياء العضوية معطّلة مؤقتاً من قِبل إدارة المنصة.';
  }
  if (!(user.installedLibraries || []).includes('chemistry_organic')) {
    return 'يرجى تثبيت مكتبة الكيمياء العضوية والمعادلات أولاً من متجر الإضافات.';
  }
  return null;
}

app.get('/api/chemistry-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const shapes = (db.chemistryShapes || [])
    .filter((s) => s.teacherId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ shapes });
});

app.post('/api/chemistry-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledChemistryStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const body = (req.body || {}) as Partial<ChemistryDiagramRecord>;
  const cleanScene = sanitizeChemistrySceneServer(body.scene);
  if (!body.title?.trim() || !cleanScene) {
    res.status(400).json({ error: 'عنوان الشكل الكيميائي وبيانات الرسم مطلوبة.' });
    return;
  }
  const now = new Date().toISOString();
  const record: ChemistryDiagramRecord = {
    id: `chm_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title: sanitizePlainString(body.title, 160),
    domain: cleanScene.domain,
    gradeBand:
      body.gradeBand === 'preparatory' ||
      body.gradeBand === 'secondary' ||
      body.gradeBand === 'university' ||
      body.gradeBand === 'general'
        ? body.gradeBand
        : 'secondary',
    category: body.category ? sanitizePlainString(body.category, 80) : undefined,
    presetKey: body.presetKey ? sanitizePlainString(body.presetKey, 80) : undefined,
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
    scene: cleanScene,
    previewPngUrl: body.previewPngUrl ? sanitizeMediaUrl(body.previewPngUrl) || undefined : undefined,
    linkedQuestionId: body.linkedQuestionId ? sanitizePlainString(body.linkedQuestionId, 60) : undefined,
    createdAt: now,
    updatedAt: now,
  };
  if (!Array.isArray(db.chemistryShapes)) db.chemistryShapes = [];
  db.chemistryShapes.unshift(record);
  saveDb(db);
  res.status(201).json({ shape: record });
});

app.put('/api/chemistry-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledChemistryStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  if (!Array.isArray(db.chemistryShapes)) db.chemistryShapes = [];
  const idx = db.chemistryShapes.findIndex((s) => s.id === req.params.id && s.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'الشكل الكيميائي غير موجود.' });
    return;
  }
  const updates = (req.body || {}) as Partial<ChemistryDiagramRecord>;
  const existing = db.chemistryShapes[idx];
  const nextScene =
    updates.scene !== undefined ? sanitizeChemistrySceneServer(updates.scene) || existing.scene : existing.scene;
  const updated: ChemistryDiagramRecord = {
    ...existing,
    title: updates.title !== undefined ? sanitizePlainString(updates.title, 160) || existing.title : existing.title,
    domain: nextScene.domain,
    gradeBand:
      updates.gradeBand === 'preparatory' ||
      updates.gradeBand === 'secondary' ||
      updates.gradeBand === 'university' ||
      updates.gradeBand === 'general'
        ? updates.gradeBand
        : existing.gradeBand,
    category: updates.category !== undefined ? sanitizePlainString(updates.category, 80) : existing.category,
    presetKey: updates.presetKey !== undefined ? sanitizePlainString(updates.presetKey, 80) : existing.presetKey,
    tags: Array.isArray(updates.tags)
      ? updates.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean)
      : existing.tags,
    scene: nextScene,
    previewPngUrl:
      updates.previewPngUrl !== undefined
        ? sanitizeMediaUrl(updates.previewPngUrl) || existing.previewPngUrl
        : existing.previewPngUrl,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.chemistryShapes[idx] = updated;
  saveDb(db);
  res.json({ shape: updated });
});

app.delete('/api/chemistry-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const prevList = db.chemistryShapes || [];
  const exists = prevList.some((s) => s.id === req.params.id && s.teacherId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'الشكل الكيميائي غير موجود.' });
    return;
  }
  db.chemistryShapes = prevList.filter((s) => !(s.id === req.params.id && s.teacherId === user.id));
  saveDb(db);
  res.json({ ok: true });
});

// ======================== PURE ALGEBRA STUDIO ROUTES ========================
function requireInstalledAlgebraStudio(user: StoredUser, db: ReturnType<typeof loadDb>): string | null {
  const lib = db.libraries.find((l) => l.slug === 'algebra_studio');
  if (!lib || !lib.isAvailable) {
    return 'مكتبة الجبر الشاملة معطّلة مؤقتاً من قِبل إدارة المنصة.';
  }
  if (!(user.installedLibraries || []).includes('algebra_studio')) {
    return 'يرجى تثبيت مكتبة الجبر الشاملة أولاً من متجر الإضافات.';
  }
  return null;
}

app.get('/api/algebra-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const shapes = (db.algebraShapes || [])
    .filter((s) => s.teacherId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ shapes });
});

app.post('/api/algebra-shapes', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledAlgebraStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const body = (req.body || {}) as Partial<AlgebraDiagramRecord>;
  const cleanScene = sanitizeAlgebraSceneServer(body.scene);
  if (!body.title?.trim() || !cleanScene) {
    res.status(400).json({ error: 'عنوان الشكل الرياضي وبيانات الرسم مطلوبة.' });
    return;
  }
  const now = new Date().toISOString();
  const record: AlgebraDiagramRecord = {
    id: `alg_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title: sanitizePlainString(body.title, 160),
    domain: cleanScene.domain,
    gradeBand:
      body.gradeBand === 'preparatory' ||
      body.gradeBand === 'secondary' ||
      body.gradeBand === 'university' ||
      body.gradeBand === 'general'
        ? body.gradeBand
        : 'secondary',
    category: body.category ? sanitizePlainString(body.category, 80) : undefined,
    presetKey: body.presetKey ? sanitizePlainString(body.presetKey, 80) : undefined,
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean) : [],
    scene: cleanScene,
    previewPngUrl: body.previewPngUrl ? sanitizeMediaUrl(body.previewPngUrl) || undefined : undefined,
    linkedQuestionId: body.linkedQuestionId ? sanitizePlainString(body.linkedQuestionId, 60) : undefined,
    createdAt: now,
    updatedAt: now,
  };
  if (!Array.isArray(db.algebraShapes)) db.algebraShapes = [];
  db.algebraShapes.unshift(record);
  saveDb(db);
  res.status(201).json({ shape: record });
});

app.put('/api/algebra-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledAlgebraStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  if (!Array.isArray(db.algebraShapes)) db.algebraShapes = [];
  const idx = db.algebraShapes.findIndex((s) => s.id === req.params.id && s.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'الشكل الرياضي غير موجود.' });
    return;
  }
  const updates = (req.body || {}) as Partial<AlgebraDiagramRecord>;
  const existing = db.algebraShapes[idx];
  const nextScene =
    updates.scene !== undefined ? sanitizeAlgebraSceneServer(updates.scene) || existing.scene : existing.scene;
  const updated: AlgebraDiagramRecord = {
    ...existing,
    title: updates.title !== undefined ? sanitizePlainString(updates.title, 160) || existing.title : existing.title,
    domain: nextScene.domain,
    gradeBand:
      updates.gradeBand === 'preparatory' ||
      updates.gradeBand === 'secondary' ||
      updates.gradeBand === 'university' ||
      updates.gradeBand === 'general'
        ? updates.gradeBand
        : existing.gradeBand,
    category: updates.category !== undefined ? sanitizePlainString(updates.category, 80) : existing.category,
    presetKey: updates.presetKey !== undefined ? sanitizePlainString(updates.presetKey, 80) : existing.presetKey,
    tags: Array.isArray(updates.tags)
      ? updates.tags.slice(0, 15).map((t) => sanitizePlainString(t, 40)).filter(Boolean)
      : existing.tags,
    scene: nextScene,
    previewPngUrl:
      updates.previewPngUrl !== undefined
        ? sanitizeMediaUrl(updates.previewPngUrl) || existing.previewPngUrl
        : existing.previewPngUrl,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.algebraShapes[idx] = updated;
  saveDb(db);
  res.json({ shape: updated });
});

app.delete('/api/algebra-shapes/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const prevList = db.algebraShapes || [];
  const exists = prevList.some((s) => s.id === req.params.id && s.teacherId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'الشكل الرياضي غير موجود.' });
    return;
  }
  db.algebraShapes = prevList.filter((s) => !(s.id === req.params.id && s.teacherId === user.id));
  saveDb(db);
  res.json({ ok: true });
});

// ======================== BOOKLETS & STUDY GUIDES STUDIO ROUTES ========================
function requireInstalledBookletsStudio(user: StoredUser, db: ReturnType<typeof loadDb>): string | null {
  const lib = db.libraries.find((l) => l.slug === 'booklets_studio');
  if (!lib || !lib.isAvailable) {
    return 'مكتبة المذكرات والملازم والعروض معطّلة مؤقتاً من قِبل إدارة المنصة.';
  }
  if (!(user.installedLibraries || []).includes('booklets_studio')) {
    return 'يرجى تثبيت مكتبة المذكرات والملازم والعروض أولاً من متجر الإضافات.';
  }
  return null;
}

app.get('/api/booklets', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const booklets = (db.booklets || [])
    .filter((b) => b.teacherId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ booklets });
});

app.get('/api/booklets/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const booklet = (db.booklets || []).find((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!booklet) {
    res.status(404).json({ error: 'المذكرة غير موجودة.' });
    return;
  }
  res.json({ booklet });
});

app.post('/api/booklets', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledBookletsStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const body = (req.body || {}) as Partial<BookletRecord>;
  const cleanTitle = sanitizePlainString(body.title, 220);
  if (!cleanTitle) {
    res.status(400).json({ error: 'عنوان المذكرة مطلوب.' });
    return;
  }
  const teacherBookletsCount = (db.booklets || []).filter((b) => b.teacherId === user.id).length;
  if (teacherBookletsCount >= 120) {
    res.status(400).json({ error: 'تم الوصول للحد الأقصى لعدد المذكرات المحفوظة (120).' });
    return;
  }
  const now = new Date().toISOString();
  const record: BookletRecord = {
    id: `bk_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title: cleanTitle,
    subject: sanitizePlainString(body.subject, 120) || 'مادة عامة',
    category: sanitizeBookletCategoryServer(body.category),
    stage: sanitizeBookletStageServer(body.stage),
    gradeLevel: sanitizePlainString(body.gradeLevel, 120),
    language: body.language === 'en' ? 'en' : 'ar',
    description: body.description ? sanitizePlainString(body.description, 600) : undefined,
    pageCountEstimate: Number.isFinite(Number(body.pageCountEstimate))
      ? Math.max(1, Math.min(500, Math.round(Number(body.pageCountEstimate))))
      : 1,
    config: sanitizeBookletConfigServer(body.config, cleanTitle),
    chapters: sanitizeBookletChaptersServer(body.chapters),
    createdAt: now,
    updatedAt: now,
  };
  if (!Array.isArray(db.booklets)) db.booklets = [];
  db.booklets.unshift(record);
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'BOOKLET_CREATED',
    'booklet',
    record.id,
    `Created booklet: ${record.title}`
  );
  res.status(201).json({ booklet: record });
});

app.put('/api/booklets/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledBookletsStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  if (!Array.isArray(db.booklets)) db.booklets = [];
  const idx = db.booklets.findIndex((b) => b.id === req.params.id && b.teacherId === user.id);
  if (idx === -1) {
    res.status(404).json({ error: 'المذكرة غير موجودة.' });
    return;
  }
  const existing = db.booklets[idx];
  const updates = (req.body || {}) as Partial<BookletRecord>;
  const nextTitle =
    updates.title !== undefined ? sanitizePlainString(updates.title, 220) || existing.title : existing.title;
  const updated: BookletRecord = {
    ...existing,
    title: nextTitle,
    subject: updates.subject !== undefined ? sanitizePlainString(updates.subject, 120) : existing.subject,
    category: updates.category !== undefined ? sanitizeBookletCategoryServer(updates.category) : existing.category,
    stage: updates.stage !== undefined ? sanitizeBookletStageServer(updates.stage) : existing.stage,
    gradeLevel:
      updates.gradeLevel !== undefined ? sanitizePlainString(updates.gradeLevel, 120) : existing.gradeLevel,
    language: updates.language === 'en' ? 'en' : updates.language === 'ar' ? 'ar' : existing.language,
    description:
      updates.description !== undefined ? sanitizePlainString(updates.description, 600) : existing.description,
    pageCountEstimate:
      updates.pageCountEstimate !== undefined && Number.isFinite(Number(updates.pageCountEstimate))
        ? Math.max(1, Math.min(500, Math.round(Number(updates.pageCountEstimate))))
        : existing.pageCountEstimate,
    config: updates.config !== undefined ? sanitizeBookletConfigServer(updates.config, nextTitle) : existing.config,
    chapters: updates.chapters !== undefined ? sanitizeBookletChaptersServer(updates.chapters) : existing.chapters,
    id: existing.id,
    teacherId: existing.teacherId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.booklets[idx] = updated;
  saveDb(db);
  res.json({ booklet: updated });
});

app.post('/api/booklets/:id/duplicate', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const accessError = requireInstalledBookletsStudio(user, db);
  if (accessError) {
    res.status(403).json({ error: accessError });
    return;
  }
  const source = (db.booklets || []).find((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!source) {
    res.status(404).json({ error: 'المذكرة غير موجودة.' });
    return;
  }
  const now = new Date().toISOString();
  const copy: BookletRecord = {
    ...JSON.parse(JSON.stringify(source)),
    id: `bk_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    title: `${source.title} (نسخة)`.slice(0, 220),
    createdAt: now,
    updatedAt: now,
  };
  copy.config.protection.serialCode = `BK-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${new Date().getFullYear().toString().slice(-2)}`;
  if (!Array.isArray(db.booklets)) db.booklets = [];
  db.booklets.unshift(copy);
  saveDb(db);
  res.status(201).json({ booklet: copy });
});

app.delete('/api/booklets/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const prevList = db.booklets || [];
  const exists = prevList.some((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'المذكرة غير موجودة.' });
    return;
  }
  db.booklets = prevList.filter((b) => !(b.id === req.params.id && b.teacherId === user.id));
  db.bookletExports = (db.bookletExports || []).filter((e) => !(e.bookletId === req.params.id && e.teacherId === user.id));
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'BOOKLET_DELETED',
    'booklet',
    req.params.id,
    'Deleted booklet and associated export logs'
  );
  res.json({ ok: true });
});

app.get('/api/booklets/:id/exports', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const owns = (db.booklets || []).some((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!owns) {
    res.status(404).json({ error: 'المذكرة غير موجودة.' });
    return;
  }
  const exportsList = (db.bookletExports || [])
    .filter((e) => e.bookletId === req.params.id && e.teacherId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 60);
  res.json({ exports: exportsList });
});

app.post('/api/booklets/:id/exports', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const booklet = (db.booklets || []).find((b) => b.id === req.params.id && b.teacherId === user.id);
  if (!booklet) {
    res.status(404).json({ error: 'المذكرة غير موجودة.' });
    return;
  }
  const body = (req.body || {}) as Partial<BookletExportRecord>;
  const fileType = body.fileType === 'docx' || body.fileType === 'json' ? body.fileType : 'pdf';
  const allowedFormats = new Set(['a4_portrait', 'a5_pocket', 'b5_textbook', 'slides_16_9', 'handout_2up', 'handout_4up']);
  const format = typeof body.format === 'string' && allowedFormats.has(body.format) ? body.format : booklet.config.format;
  const rec: BookletExportRecord = {
    id: `bkx_${crypto.randomBytes(6).toString('hex')}`,
    bookletId: booklet.id,
    teacherId: user.id,
    format: format as BookletExportRecord['format'],
    fileType,
    pageCount: Number.isFinite(Number(body.pageCount)) ? Math.max(1, Math.min(500, Math.round(Number(body.pageCount)))) : 1,
    recipientStamp: body.recipientStamp ? sanitizePlainString(body.recipientStamp, 160) : undefined,
    verificationHash: sanitizePlainString(body.verificationHash, 60) || `ES-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };
  if (!Array.isArray(db.bookletExports)) db.bookletExports = [];
  db.bookletExports.unshift(rec);
  if (db.bookletExports.length > 1000) db.bookletExports = db.bookletExports.slice(0, 1000);
  saveDb(db);
  appendAudit(
    { id: user.id, email: user.email },
    'BOOKLET_EXPORTED',
    'booklet',
    booklet.id,
    `Exported ${fileType.toUpperCase()} (${format}, ${rec.pageCount} pages, hash=${rec.verificationHash})`
  );
  res.status(201).json({ exportRecord: rec });
});

// Teacher Custom Saved Official A4 Templates
app.get('/api/custom-templates', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const templates = db.customTemplates
    .filter((t) => t.teacherId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ templates });
});

app.post('/api/custom-templates', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const body = req.body as Partial<TeacherCustomTemplate>;
  if (!body.name?.trim() || !body.template) {
    res.status(400).json({ error: 'اسم القالب وإعداداته مطلوبة.' });
    return;
  }
  const db = loadDb();
  const now = new Date().toISOString();
  const fallbackTpl = buildTemplateFromPreset('arabic_school', {
    teacherName: user.fullName,
    institution: user.institution,
  }).template;
  const record: TeacherCustomTemplate = {
    id: `ctpl_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: user.id,
    name: sanitizePlainString(body.name, 140),
    description: sanitizePlainString(body.description, 400),
    language: body.language === 'en' ? 'en' : 'ar',
    template: sanitizeExamTemplateInput(body.template, fallbackTpl),
    createdAt: now,
    updatedAt: now,
  };
  db.customTemplates.unshift(record);
  saveDb(db);
  appendAudit({ id: user.id, email: user.email }, 'CUSTOM_TEMPLATE_SAVED', 'custom_template', record.id, `Saved custom template: ${record.name}`);
  res.status(201).json({ template: record });
});

app.delete('/api/custom-templates/:id', requireApprovedTeacher, (req, res) => {
  const user = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const exists = db.customTemplates.some((t) => t.id === req.params.id && t.teacherId === user.id);
  if (!exists) {
    res.status(404).json({ error: 'القالب المخصص غير موجود.' });
    return;
  }
  db.customTemplates = db.customTemplates.filter((t) => !(t.id === req.params.id && t.teacherId === user.id));
  saveDb(db);
  res.json({ ok: true });
});

// ======================== ADMIN ROUTES ========================
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = loadDb();
  const teachers = db.users.filter((u) => u.role === 'teacher').map(sanitizeUser);
  const totalRevenue = db.purchases.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const teacherUsage: Record<string, { examsCount: number; questionsCount: number; versionsCount: number }> = {};
  teachers.forEach((t) => {
    teacherUsage[t.id] = {
      examsCount: db.exams.filter((e) => e.teacherId === t.id).length,
      questionsCount: db.questions.filter((q) => q.teacherId === t.id).length,
      versionsCount: db.versions.filter((v) => v.teacherId === t.id).length,
    };
  });
  const libraryInstallCounts: Record<string, number> = {};
  db.libraries.forEach((lib) => {
    libraryInstallCounts[lib.slug] = teachers.filter((t) => (t.installedLibraries || []).includes(lib.slug)).length;
  });
  res.json({
    stats: {
      totalTeachers: teachers.length,
      pendingTeachers: teachers.filter((t) => t.status === 'pending').length,
      approvedTeachers: teachers.filter((t) => t.status === 'approved').length,
      bannedOrRejected: teachers.filter((t) => t.status === 'banned' || t.status === 'rejected').length,
      paidTeachers: teachers.filter((t) => t.planId !== 'plan_free' || (t.examCredits || 0) > 0).length,
      totalExams: db.exams.length,
      totalLockedExams: db.exams.filter((e) => e.isLocked).length,
      totalQuestions: db.questions.length,
      totalVersions: db.versions.length,
      totalSubmissions: db.submissions.length,
      pendingEssaySubmissions: db.submissions.filter((s) => s.essayStatus === 'pending_manual').length,
      flaggedOmrSubmissions: db.submissions.filter((s) => (s.flaggedReviewCount || 0) > 0).length,
      totalGeometryShapes: db.geometryShapes.length,
      totalPhysicsShapes: (db.physicsShapes || []).length,
      totalChemistryShapes: (db.chemistryShapes || []).length,
      totalAlgebraShapes: (db.algebraShapes || []).length,
      totalRevenue,
    },
    teachers,
    teacherUsage,
    libraries: db.libraries,
    libraryInstallCounts,
    plans: db.plans,
    purchases: db.purchases,
    auditLogs: db.auditLogs,
    settings: db.settings,
  });
});

app.post('/api/admin/teachers/:id/status', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { status, reason } = req.body as { status?: UserProfile['status']; reason?: string };
  if (!status || !['pending', 'approved', 'rejected', 'banned'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  db.users[idx].status = status;
  db.users[idx].statusReason = sanitizePlainString(reason, 400);
  if (status === 'banned' || status === 'rejected') {
    db.users[idx].sessionVersion = (db.users[idx].sessionVersion ?? 1) + 1;
  }
  if (status === 'approved') {
    seedStarterExamForTeacher(db, db.users[idx]);
  }
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, `TEACHER_STATUS_${status.toUpperCase()}`, 'teacher', db.users[idx].id, reason || `Changed status to ${status}`);
  if (getMailerDiagnostics().configured) {
    void sendAccountStatusNotificationEmail({
      to: db.users[idx].email,
      fullName: db.users[idx].fullName,
      status,
      reason: db.users[idx].statusReason,
      lang: db.users[idx].preferredLanguage,
    });
  }
  res.json({ teacher: sanitizeUser(db.users[idx]) });
});

app.post('/api/admin/teachers/:id/grant-plan', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { planId } = req.body as { planId?: string };
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  const plan = db.plans.find((p) => p.id === planId);
  if (idx === -1 || !plan) {
    res.status(404).json({ error: 'Teacher or plan not found.' });
    return;
  }
  db.users[idx].planId = plan.id;
  db.users[idx].subscriptionStatus = 'active';
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_GRANT_PLAN', 'teacher', db.users[idx].id, `Granted plan ${plan.id}`);
  res.json({ teacher: sanitizeUser(db.users[idx]) });
});

app.post('/api/admin/teachers/:id/grant-credits', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { credits, amount, paymentMethod, planId, note } = req.body as {
    credits?: number;
    amount?: number;
    paymentMethod?: string;
    planId?: string;
    note?: string;
  };
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  const rawCredits = Number(credits);
  const rawAmount = Number(amount);
  const addCredits = Number.isFinite(rawCredits) ? Math.max(0, Math.min(5000, Math.round(rawCredits))) : 0;
  const chargeAmount = Number.isFinite(rawAmount) ? Math.max(0, Math.min(100000, rawAmount)) : 0;
  const targetTeacher = db.users[idx];

  targetTeacher.examCredits = (targetTeacher.examCredits || 0) + addCredits;
  let grantedPlanName = addCredits > 0 ? `+${addCredits} رصيد امتحانات` : 'تفعيل يدوي';
  if (planId) {
    const plan = db.plans.find((p) => p.id === planId);
    if (plan) {
      targetTeacher.planId = plan.id;
      targetTeacher.subscriptionStatus = 'active';
      grantedPlanName = addCredits > 0 ? `${plan.nameAr} (+${addCredits} رصيد)` : plan.nameAr;
    }
  }
  if (note) {
    targetTeacher.adminNotes = sanitizePlainString(note, 500);
  }

  const purchase: Purchase = {
    id: `pur_${crypto.randomBytes(6).toString('hex')}`,
    teacherId: targetTeacher.id,
    teacherName: targetTeacher.fullName,
    teacherEmail: targetTeacher.email,
    planId: planId || targetTeacher.planId,
    planName: grantedPlanName,
    amount: chargeAmount,
    currency: 'USD',
    paymentMethod: sanitizePlainString(paymentMethod, 120) || 'تحويل محلي / تفعيل إداري',
    status: 'paid',
    isMockCheckout: false,
    invoiceNumber: `ADM-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
  };

  db.purchases.unshift(purchase);
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_MANUAL_ACTIVATION',
    'teacher',
    targetTeacher.id,
    `Issued ${purchase.invoiceNumber}: ${grantedPlanName} ($${chargeAmount}) via ${purchase.paymentMethod}`
  );
  res.json({ teacher: sanitizeUser(targetTeacher), purchase });
});

app.post('/api/admin/teachers/:id/notes', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { adminNotes } = req.body as { adminNotes?: string };
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  db.users[idx].adminNotes = sanitizePlainString(adminNotes, 500);
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_UPDATE_NOTE', 'teacher', db.users[idx].id, 'Updated admin note on teacher profile.');
  res.json({ teacher: sanitizeUser(db.users[idx]) });
});

app.post('/api/admin/teachers/:id/reset-password', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { newPassword } = req.body as { newPassword?: string };
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  db.users[idx].passwordHash = hashPassword(newPassword);
  db.users[idx].sessionVersion = (db.users[idx].sessionVersion ?? 1) + 1;
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_RESET_PASSWORD', 'teacher', db.users[idx].id, 'Reset teacher password and revoked existing sessions.');
  res.json({ ok: true });
});

app.post('/api/admin/teachers/:id/revoke-sessions', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  db.users[idx].sessionVersion = (db.users[idx].sessionVersion ?? 1) + 1;
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_REVOKE_SESSIONS', 'teacher', db.users[idx].id, 'Forced session logout across all devices.');
  res.json({ ok: true, teacher: sanitizeUser(db.users[idx]) });
});

app.post('/api/admin/teachers/:id/libraries', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { slug, action } = req.body as { slug?: string; action?: 'grant' | 'revoke' };
  const cleanSlug = sanitizePlainString(slug, 60);
  if (!cleanSlug || (action !== 'grant' && action !== 'revoke')) {
    res.status(400).json({ error: 'Valid library slug and action (grant/revoke) required.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }
  const libExists = db.libraries.some((l) => l.slug === cleanSlug);
  if (!libExists) {
    res.status(404).json({ error: 'Library not found.' });
    return;
  }
  const current = new Set(db.users[idx].installedLibraries || []);
  if (action === 'grant') {
    current.add(cleanSlug);
    if (cleanSlug === 'plane_geometry' || cleanSlug === 'physics_circuits' || cleanSlug === 'chemistry_organic' || cleanSlug === 'algebra_studio' || cleanSlug === 'booklets_studio') {
      const existingPrefs =
        db.users[idx].preferences ||
        buildDefaultPreferencesForTeacher(
          db.users[idx].preferredLanguage,
          db.users[idx].institution,
          db.users[idx].fullName
        );
      const nextLibSettings = { ...(existingPrefs.librarySettings || {}) };
      if (cleanSlug === 'plane_geometry') {
        nextLibSettings.plane_geometry =
          nextLibSettings.plane_geometry ||
          buildDefaultPlaneGeometrySettings(db.users[idx].preferredLanguage);
      }
      if (cleanSlug === 'physics_circuits') {
        nextLibSettings.physics_circuits =
          nextLibSettings.physics_circuits ||
          buildDefaultPhysicsLibrarySettings(db.users[idx].preferredLanguage);
      }
      if (cleanSlug === 'chemistry_organic') {
        nextLibSettings.chemistry_organic =
          nextLibSettings.chemistry_organic ||
          buildDefaultChemistryLibrarySettings(db.users[idx].preferredLanguage);
      }
      if (cleanSlug === 'algebra_studio') {
        nextLibSettings.algebra_studio =
          nextLibSettings.algebra_studio ||
          buildDefaultAlgebraLibrarySettings(db.users[idx].preferredLanguage);
      }
      if (cleanSlug === 'booklets_studio') {
        nextLibSettings.booklets_studio =
          nextLibSettings.booklets_studio ||
          buildDefaultBookletLibrarySettings(db.users[idx].preferredLanguage, db.users[idx].fullName);
      }
      db.users[idx].preferences = {
        ...existingPrefs,
        librarySettings: nextLibSettings,
      };
    }
  } else {
    current.delete(cleanSlug);
  }
  db.users[idx].installedLibraries = Array.from(current);
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    action === 'grant' ? 'ADMIN_GRANT_LIBRARY' : 'ADMIN_REVOKE_LIBRARY',
    'teacher',
    db.users[idx].id,
    `${action === 'grant' ? 'Granted' : 'Revoked'} library ${cleanSlug}`
  );
  res.json({ teacher: sanitizeUser(db.users[idx]) });
});

app.post('/api/admin/account/update', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { email, fullName, currentPassword, newPassword } = (req.body || {}) as {
    email?: string;
    fullName?: string;
    currentPassword?: string;
    newPassword?: string;
  };
  if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > 128) {
    res.status(400).json({ error: 'كلمة المرور الحالية مطلوبة للتحقق قبل تعديل بيانات الإدارة.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === admin.id && u.role === 'admin');
  if (idx === -1) {
    res.status(404).json({ error: 'Admin user not found.' });
    return;
  }
  const currentAdmin = db.users[idx];
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const validCurrent = currentAdmin.passwordHash
    ? verifyPassword(currentPassword, currentAdmin.passwordHash)
    : Boolean(envPass && currentPassword === envPass);
  if (!validCurrent) {
    appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_CREDENTIAL_VERIFY_FAILED', 'admin', admin.id, 'Wrong current password during admin update.');
    res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
    return;
  }

  const nextEmail = email !== undefined ? sanitizePlainString(email, 160).toLowerCase() : currentAdmin.email.toLowerCase();
  const emailChanged = Boolean(nextEmail && nextEmail !== currentAdmin.email.toLowerCase());
  if (emailChanged) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صالحة.' });
      return;
    }
    if (!isNonDotComEmail(nextEmail)) {
      res.status(400).json({ error: 'لا يُسمح بنهاية .com لحساب الإدارة. استخدم نطاقاً مثل .academy أو .org أو .net.' });
      return;
    }
    if (db.users.some((u) => u.id !== currentAdmin.id && u.email.toLowerCase() === nextEmail)) {
      res.status(409).json({ error: 'هذا البريد الإلكتروني مستخدم بالفعل لحساب آخر.' });
      return;
    }
  }

  const cleanNewPassword = typeof newPassword === 'string' && newPassword.length > 0 ? newPassword : '';
  if (cleanNewPassword && !isStrongAdminPassword(cleanNewPassword)) {
    res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' });
    return;
  }

  const nextFullName = fullName !== undefined ? sanitizePlainString(fullName, 140) : currentAdmin.fullName;
  if (!nextFullName) {
    res.status(400).json({ error: 'اسم حساب الإدارة مطلوب.' });
    return;
  }

  if (emailChanged) currentAdmin.email = nextEmail;
  currentAdmin.fullName = nextFullName;
  if (cleanNewPassword) currentAdmin.passwordHash = hashPassword(cleanNewPassword);
  currentAdmin.sessionVersion = (currentAdmin.sessionVersion ?? 1) + 1;
  saveDb(db);

  const newToken = signSessionToken({
    userId: currentAdmin.id,
    role: 'admin',
    email: currentAdmin.email,
    ver: currentAdmin.sessionVersion,
    ...buildSessionContextBinding(req),
  });
  setSessionCookie(res, newToken);
  appendAudit(
    { id: currentAdmin.id, email: currentAdmin.email },
    'ADMIN_CREDENTIALS_UPDATED',
    'admin',
    currentAdmin.id,
    `Updated admin credentials (emailChanged=${emailChanged}, passwordChanged=${Boolean(cleanNewPassword)}).`
  );
  res.json({ ok: true, user: sanitizeUser(currentAdmin), token: newToken });
});

app.post('/api/admin/sandbox/create', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { email: reqEmail, fullName, planId } = (req.body || {}) as {
    email?: string;
    fullName?: string;
    planId?: string;
  };
  const email = reqEmail
    ? sanitizePlainString(reqEmail, 160).toLowerCase()
    : `trial.educator.${crypto.randomBytes(4).toString('hex')}@examstore.academy`;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صالحة.' });
    return;
  }
  if (!isNonDotComEmail(email)) {
    res.status(400).json({ error: 'حساب التجربة المؤقت لا يُسمح أن ينتهي بـ .com. استخدم نطاقاً مثل .academy أو .org أو .net.' });
    return;
  }
  const db = loadDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'هذا البريد الإلكتروني مستخدم بالفعل.' });
    return;
  }
  const password = generateStrongPasswordNode(18);
  const cleanName = sanitizePlainString(fullName, 140) || 'حساب تجربة مؤقت للاختبار';
  const nowIso = new Date().toISOString();
  const basePrefs = buildDefaultPreferencesForTeacher('ar', 'بيئة تجربة مؤقتة (Sandbox)', cleanName);
  const sandboxUser: StoredUser = {
    id: `tch_sbx_${crypto.randomBytes(6).toString('hex')}`,
    role: 'teacher',
    fullName: cleanName,
    email,
    phone: '01000000000',
    institution: 'بيئة تجربة مؤقتة (Sandbox)',
    specialization: 'اختبار المنصة وبنك الأسئلة',
    preferredLanguage: 'ar',
    status: 'approved',
    idImageUrl: 'sandbox://admin-issued',
    planId: sanitizePlainString(planId, 60) || 'plan_free',
    subscriptionStatus: 'active',
    examCredits: 15,
    installedLibraries: ['plane_geometry', 'physics_circuits', 'chemistry_organic', 'algebra_studio'],
    preferences: {
      ...basePrefs,
      isSandbox: true,
      sandboxCreatedAt: nowIso,
      sandboxCreatedBy: admin.id,
    },
    emailVerified: true,
    emailVerifiedAt: nowIso,
    passwordHash: hashPassword(password),
    sessionVersion: 1,
    createdAt: nowIso,
  };
  db.users.push(sandboxUser);
  seedStarterExamForTeacher(db, sandboxUser);
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_CREATE_SANDBOX_ACCOUNT', 'teacher', sandboxUser.id, `Created temporary sandbox teacher (${email}).`);
  res.status(201).json({ teacher: sanitizeUser(sandboxUser), credentials: { email, password } });
});

app.post('/api/admin/sandbox/:id/toggle', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { action, reason } = (req.body || {}) as { action?: 'close' | 'open'; reason?: string };
  if (action !== 'close' && action !== 'open') {
    res.status(400).json({ error: 'Invalid sandbox action.' });
    return;
  }
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1 || !db.users[idx].preferences?.isSandbox) {
    res.status(404).json({ error: 'Sandbox account not found.' });
    return;
  }
  const closing = action === 'close';
  db.users[idx].status = closing ? 'banned' : 'approved';
  db.users[idx].statusReason = closing ? sanitizePlainString(reason, 400) || 'تم إغلاق حساب التجربة المؤقت من قِبل الإدارة' : '';
  if (closing) {
    db.users[idx].sessionVersion = (db.users[idx].sessionVersion ?? 1) + 1;
  }
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    closing ? 'ADMIN_CLOSE_SANDBOX_ACCOUNT' : 'ADMIN_REOPEN_SANDBOX_ACCOUNT',
    'teacher',
    db.users[idx].id,
    closing ? 'Closed temporary sandbox account and revoked active sessions.' : 'Reopened temporary sandbox account.'
  );
  res.json({ teacher: sanitizeUser(db.users[idx]) });
});

app.delete('/api/admin/sandbox/:id', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1 || !db.users[idx].preferences?.isSandbox) {
    res.status(404).json({ error: 'Sandbox account not found.' });
    return;
  }
  const target = db.users[idx];
  db.users.splice(idx, 1);
  db.exams = db.exams.filter((e) => e.teacherId !== target.id);
  db.questionBanks = db.questionBanks.filter((b) => b.teacherId !== target.id);
  db.questions = db.questions.filter((q) => q.teacherId !== target.id);
  db.versions = db.versions.filter((v) => v.teacherId !== target.id);
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_DELETE_SANDBOX_ACCOUNT', 'teacher', target.id, `Deleted temporary sandbox account (${target.email}) permanently.`);
  res.json({ ok: true });
});

app.put('/api/admin/plans/:id', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.plans.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Plan not found.' });
    return;
  }
  const existing = db.plans[idx];
  const u = (req.body || {}) as Record<string, unknown>;
  db.plans[idx] = {
    ...existing,
    nameAr: u.nameAr !== undefined ? sanitizePlainString(u.nameAr, 120) || existing.nameAr : existing.nameAr,
    nameEn: u.nameEn !== undefined ? sanitizePlainString(u.nameEn, 120) || existing.nameEn : existing.nameEn,
    descriptionAr:
      u.descriptionAr !== undefined ? sanitizePlainString(u.descriptionAr, 400) : existing.descriptionAr,
    descriptionEn:
      u.descriptionEn !== undefined ? sanitizePlainString(u.descriptionEn, 400) : existing.descriptionEn,
    priceMonthly:
      u.priceMonthly !== undefined && Number.isFinite(Number(u.priceMonthly))
        ? Math.max(0, Number(u.priceMonthly))
        : existing.priceMonthly,
    currency: u.currency !== undefined ? sanitizePlainString(u.currency, 12) || existing.currency : existing.currency,
    maxExams:
      u.maxExams !== undefined && Number.isFinite(Number(u.maxExams))
        ? Math.max(1, Math.round(Number(u.maxExams)))
        : existing.maxExams,
    maxQuestions:
      u.maxQuestions !== undefined && Number.isFinite(Number(u.maxQuestions))
        ? Math.max(1, Math.round(Number(u.maxQuestions)))
        : existing.maxQuestions,
    maxQuestionBanks:
      u.maxQuestionBanks !== undefined && Number.isFinite(Number(u.maxQuestionBanks))
        ? Math.max(1, Math.round(Number(u.maxQuestionBanks)))
        : existing.maxQuestionBanks ?? 10,
    maxVersionsPerExam:
      u.maxVersionsPerExam !== undefined && Number.isFinite(Number(u.maxVersionsPerExam))
        ? Math.max(1, Math.min(24, Math.round(Number(u.maxVersionsPerExam))))
        : existing.maxVersionsPerExam,
    allowDocxExport: typeof u.allowDocxExport === 'boolean' ? u.allowDocxExport : existing.allowDocxExport,
    allowCustomWatermark:
      typeof u.allowCustomWatermark === 'boolean' ? u.allowCustomWatermark : existing.allowCustomWatermark,
    isActive: typeof u.isActive === 'boolean' ? u.isActive : existing.isActive,
    id: existing.id,
  };
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_UPDATE_PLAN', 'plan', db.plans[idx].id, 'Updated plan limits/pricing.');
  res.json({ plan: db.plans[idx] });
});

app.post('/api/admin/plans', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const u = (req.body || {}) as Record<string, unknown>;
  const nameAr = sanitizePlainString(u.nameAr, 120);
  const nameEn = sanitizePlainString(u.nameEn, 120);
  if (!nameAr || !nameEn) {
    res.status(400).json({ error: 'Plan Arabic and English names are required.' });
    return;
  }
  const db = loadDb();
  const plan = {
    id: `plan_${crypto.randomBytes(4).toString('hex')}`,
    nameAr,
    nameEn,
    descriptionAr: sanitizePlainString(u.descriptionAr, 400),
    descriptionEn: sanitizePlainString(u.descriptionEn, 400),
    priceMonthly: Number.isFinite(Number(u.priceMonthly)) ? Math.max(0, Number(u.priceMonthly)) : 0,
    currency: sanitizePlainString(u.currency, 12) || 'USD',
    maxExams: Number.isFinite(Number(u.maxExams)) ? Math.max(1, Math.round(Number(u.maxExams))) : 25,
    maxQuestions: Number.isFinite(Number(u.maxQuestions)) ? Math.max(1, Math.round(Number(u.maxQuestions))) : 500,
    maxQuestionBanks: Number.isFinite(Number(u.maxQuestionBanks)) ? Math.max(1, Math.round(Number(u.maxQuestionBanks))) : 20,
    maxVersionsPerExam: Number.isFinite(Number(u.maxVersionsPerExam))
      ? Math.max(1, Math.min(24, Math.round(Number(u.maxVersionsPerExam))))
      : 6,
    allowDocxExport: u.allowDocxExport !== false,
    allowCustomWatermark: u.allowCustomWatermark !== false,
    isActive: u.isActive !== false,
  };
  db.plans.push(plan);
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_CREATE_PLAN', 'plan', plan.id, `Created plan ${plan.nameEn}`);
  res.status(201).json({ plan });
});

app.post('/api/admin/purchases/:id/status', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { status } = req.body as { status?: 'paid' | 'pending' | 'refunded' };
  if (status !== 'paid' && status !== 'pending' && status !== 'refunded') {
    res.status(400).json({ error: 'Invalid invoice status.' });
    return;
  }
  const db = loadDb();
  const idx = db.purchases.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Purchase not found.' });
    return;
  }
  db.purchases[idx].status = status;
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_UPDATE_PURCHASE_STATUS',
    'purchase',
    db.purchases[idx].id,
    `Invoice ${db.purchases[idx].invoiceNumber} marked as ${status}.`
  );
  res.json({ purchase: db.purchases[idx] });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const s = (req.body || {}) as Record<string, unknown>;
  const existing = db.settings;
  db.settings = {
    ...existing,
    platformName: s.platformName !== undefined ? sanitizePlainString(s.platformName, 120) || existing.platformName : existing.platformName,
    registrationOpen: typeof s.registrationOpen === 'boolean' ? s.registrationOpen : existing.registrationOpen,
    requireAdminApproval:
      typeof s.requireAdminApproval === 'boolean' ? s.requireAdminApproval : existing.requireAdminApproval,
    defaultPlanId: s.defaultPlanId !== undefined ? sanitizePlainString(s.defaultPlanId, 60) || existing.defaultPlanId : existing.defaultPlanId,
    defaultPresetKey:
      s.defaultPresetKey !== undefined ? (sanitizePlainString(s.defaultPresetKey, 80) as typeof existing.defaultPresetKey) : existing.defaultPresetKey,
    defaultPaperGradingMode:
      s.defaultPaperGradingMode === 'in_paper' || s.defaultPaperGradingMode === 'external_sheet'
        ? s.defaultPaperGradingMode
        : existing.defaultPaperGradingMode || 'in_paper',
    maintenanceBannerAr:
      s.maintenanceBannerAr !== undefined ? sanitizePlainString(s.maintenanceBannerAr, 400) : existing.maintenanceBannerAr,
    maintenanceBannerEn:
      s.maintenanceBannerEn !== undefined ? sanitizePlainString(s.maintenanceBannerEn, 400) : existing.maintenanceBannerEn,
    monetizationEnabled:
      typeof s.monetizationEnabled === 'boolean' ? s.monetizationEnabled : existing.monetizationEnabled,
    freeLaunchMode: typeof s.freeLaunchMode === 'boolean' ? s.freeLaunchMode : existing.freeLaunchMode,
    payPerExamPrice:
      s.payPerExamPrice !== undefined && Number.isFinite(Number(s.payPerExamPrice))
        ? Math.max(0, Number(s.payPerExamPrice))
        : existing.payPerExamPrice,
  };
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_UPDATE_SETTINGS', 'settings', 'platform', 'Updated platform settings.');
  res.json({ settings: db.settings });
});

app.post('/api/admin/libraries', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const body = (req.body || {}) as Partial<AddonLibrary>;
  const rawSlug = sanitizePlainString(body.slug, 60).toLowerCase().replace(/[^a-z0-9_]/g, '_');
  const nameAr = sanitizePlainString(body.nameAr, 160);
  const nameEn = sanitizePlainString(body.nameEn, 160);
  if (!rawSlug || !nameAr || !nameEn) {
    res.status(400).json({ error: 'Library slug, Arabic name, and English name are required.' });
    return;
  }
  const db = loadDb();
  if (db.libraries.some((l) => l.slug === rawSlug)) {
    res.status(409).json({ error: 'Library slug already exists.' });
    return;
  }
  const lib: AddonLibrary = {
    id: `lib_${rawSlug}`,
    slug: rawSlug,
    nameAr,
    nameEn,
    taglineAr: sanitizePlainString(body.taglineAr, 400),
    taglineEn: sanitizePlainString(body.taglineEn, 400),
    usageGuideAr: sanitizePlainString(body.usageGuideAr, 1000),
    usageGuideEn: sanitizePlainString(body.usageGuideEn, 1000),
    category:
      body.category === 'math' || body.category === 'science' || body.category === 'languages' || body.category === 'publishing'
        ? body.category
        : 'math',
    targetAudienceAr: sanitizePlainString(body.targetAudienceAr, 300) || 'المعلمون والأكاديميون',
    targetAudienceEn: sanitizePlainString(body.targetAudienceEn, 300) || 'Educators & Faculty',
    iconName:
      body.iconName === 'Box' || body.iconName === 'FlaskConical' || body.iconName === 'Cpu' || body.iconName === 'Sparkles'
        ? body.iconName
        : 'Compass',
    isAvailable: Boolean(body.isAvailable),
    isFree: body.isFree !== false,
    priceMonthly: Number.isFinite(Number(body.priceMonthly)) ? Math.max(0, Number(body.priceMonthly)) : 0,
    version: sanitizePlainString(body.version, 40) || '0.1.0-draft',
    featuresAr: Array.isArray(body.featuresAr) ? body.featuresAr.slice(0, 15).map((f) => sanitizePlainString(f, 160)).filter(Boolean) : [],
    featuresEn: Array.isArray(body.featuresEn) ? body.featuresEn.slice(0, 15).map((f) => sanitizePlainString(f, 160)).filter(Boolean) : [],
  };
  db.libraries.push(lib);
  saveDb(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_CREATE_LIBRARY', 'library', lib.slug, `Created library catalog item ${lib.nameEn}`);
  res.status(201).json({ library: lib });
});

app.put('/api/admin/libraries/:id', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const idx = db.libraries.findIndex((l) => l.id === req.params.id || l.slug === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Library not found.' });
    return;
  }
  const updates = (req.body || {}) as Partial<AddonLibrary>;
  const existing = db.libraries[idx];
  db.libraries[idx] = {
    ...existing,
    nameAr: updates.nameAr !== undefined ? sanitizePlainString(updates.nameAr, 160) || existing.nameAr : existing.nameAr,
    nameEn: updates.nameEn !== undefined ? sanitizePlainString(updates.nameEn, 160) || existing.nameEn : existing.nameEn,
    taglineAr:
      updates.taglineAr !== undefined ? sanitizePlainString(updates.taglineAr, 400) : existing.taglineAr,
    taglineEn:
      updates.taglineEn !== undefined ? sanitizePlainString(updates.taglineEn, 400) : existing.taglineEn,
    usageGuideAr:
      updates.usageGuideAr !== undefined ? sanitizePlainString(updates.usageGuideAr, 1000) : existing.usageGuideAr,
    usageGuideEn:
      updates.usageGuideEn !== undefined ? sanitizePlainString(updates.usageGuideEn, 1000) : existing.usageGuideEn,
    targetAudienceAr:
      updates.targetAudienceAr !== undefined ? sanitizePlainString(updates.targetAudienceAr, 300) : existing.targetAudienceAr,
    targetAudienceEn:
      updates.targetAudienceEn !== undefined ? sanitizePlainString(updates.targetAudienceEn, 300) : existing.targetAudienceEn,
    version: updates.version !== undefined ? sanitizePlainString(updates.version, 40) : existing.version,
    isAvailable: typeof updates.isAvailable === 'boolean' ? updates.isAvailable : existing.isAvailable,
    isFree: typeof updates.isFree === 'boolean' ? updates.isFree : existing.isFree,
    priceMonthly:
      updates.priceMonthly !== undefined && Number.isFinite(Number(updates.priceMonthly))
        ? Math.max(0, Number(updates.priceMonthly))
        : existing.priceMonthly,
    featuresAr: Array.isArray(updates.featuresAr)
      ? updates.featuresAr.slice(0, 15).map((f) => sanitizePlainString(f, 160)).filter(Boolean)
      : existing.featuresAr,
    featuresEn: Array.isArray(updates.featuresEn)
      ? updates.featuresEn.slice(0, 15).map((f) => sanitizePlainString(f, 160)).filter(Boolean)
      : existing.featuresEn,
    id: existing.id,
    slug: existing.slug,
  };
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_UPDATE_LIBRARY',
    'library',
    db.libraries[idx].slug,
    `Updated add-on library ${db.libraries[idx].nameEn} (available=${db.libraries[idx].isAvailable}, free=${db.libraries[idx].isFree}).`
  );
  res.json({ library: db.libraries[idx] });
});

// Admin Database Health, Integrity Repair, Cloud Sync, Backup & Sanitized Export
app.get('/api/admin/database/health', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ health: inspectDatabaseHealth(db) });
});

app.post('/api/admin/database/sync-supabase', requireAdmin, async (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const syncResult = await syncSnapshotToSupabase({
    plans: db.plans,
    libraries: db.libraries,
    settings: db.settings,
    sanitizedSnapshot: createSanitizedDbSnapshot(db),
    bannedDevices: db.bannedDevices || [],
    threatEvents: db.threatEvents || [],
    auditLogs: db.auditLogs || [],
    counts: {
      plans: db.plans.length,
      libraries: db.libraries.length,
      users: db.users.length,
      exams: db.exams.length,
      questionBanks: (db.questionBanks || []).length,
      questions: db.questions.length,
      versions: db.versions.length,
      submissions: db.submissions.length,
    },
    actorEmail: admin.email,
  });
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_SUPABASE_SYNC',
    'database',
    'supabase',
    syncResult.ok
      ? `Synced snapshot & catalogs to Supabase (${syncResult.syncedAt}, buckets=${syncResult.bucketsEnsured}).`
      : `Supabase sync failed: ${syncResult.error || 'Unknown error'}`
  );
  res.status(syncResult.ok ? 200 : 502).json({ syncResult, health: inspectDatabaseHealth(db) });
});

app.post('/api/admin/database/verify-supabase', requireAdmin, async (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const report = await verifySupabaseCloudConnection();
  const db = loadDb();
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_SUPABASE_VERIFY',
    'database',
    'supabase',
    report.ok
      ? `Verified live Supabase schema (${report.tables.filter((t) => t.accessible).length}/${report.tables.length} tables, JWKS=${report.jwksAlgorithms.join(',') || 'none'}).`
      : `Supabase verification issues: ${report.error || 'Some tables/buckets failed check'}`
  );
  res.json({ report, health: inspectDatabaseHealth(db) });
});

app.post('/api/admin/database/pull-supabase', requireAdmin, async (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const pulled = await pullSnapshotFromSupabase();
  if (!pulled.ok || !pulled.snapshot) {
    res.status(404).json({ error: pulled.error || 'تعذر سحب اللقطة السحابية من Supabase.' });
    return;
  }
  const db = loadDb();
  const result = restoreDatabaseFromSnapshot(db, pulled.snapshot, admin.id);
  const updatedDb = loadDb();
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_SUPABASE_PULL_RESTORE',
    'database',
    'supabase',
    `Pulled & restored cloud snapshot (updatedAt=${pulled.updatedAt || 'unknown'}, safety=${result.safetyBackupFilename}, exams=${result.restoredExams}, questions=${result.restoredQuestions}).`
  );
  res.json({ result, updatedAt: pulled.updatedAt, health: inspectDatabaseHealth(updatedDb) });
});

app.post('/api/admin/database/backup', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const backup = createDatabaseBackup(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_DB_BACKUP', 'database', backup.filename, `Created DB snapshot (${backup.sizeBytes} bytes).`);
  res.json({ backup, health: inspectDatabaseHealth(db) });
});

app.post('/api/admin/database/repair', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const report = repairDatabaseIntegrity(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DB_REPAIR',
    'database',
    'examstore',
    `Integrity repair: detached=${report.detachedQuestions}, removedVersions=${report.removedVersions}, normalizedUsers=${report.normalizedUsers}, reordered=${report.repairedOrderCount}, prunedUploads=${report.prunedStaleUploads}`
  );
  res.json({ report, health: inspectDatabaseHealth(db) });
});

app.get('/api/admin/database/export', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const snapshot = createSanitizedDbSnapshot(db);
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_DB_EXPORT', 'database', 'examstore', 'Downloaded sanitized JSON database snapshot.');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="examstore_snapshot_${new Date().toISOString().slice(0, 10)}.json"`);
  res.send(JSON.stringify(snapshot, null, 2));
});

app.get('/api/admin/database/backups/:filename', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const filename = String(req.params.filename || '');
  if (!/^examstore_backup_[a-zA-Z0-9._-]+\.json$/.test(filename)) {
    res.status(400).json({ error: 'Invalid backup filename.' });
    return;
  }
  const snapshot = readServerBackupFile(filename);
  if (!snapshot) {
    res.status(404).json({ error: 'Backup snapshot not found.' });
    return;
  }
  appendAudit({ id: admin.id, email: admin.email }, 'ADMIN_DB_BACKUP_DOWNLOADED', 'database', filename, `Downloaded server backup ${filename}.`);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(JSON.stringify(snapshot, null, 2));
});

app.post('/api/admin/database/backups/:filename/restore', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const filename = String(req.params.filename || '');
  if (!/^examstore_backup_[a-zA-Z0-9._-]+\.json$/.test(filename)) {
    res.status(400).json({ error: 'Invalid backup filename.' });
    return;
  }
  const snapshot = readServerBackupFile(filename);
  if (!snapshot) {
    res.status(404).json({ error: 'Backup snapshot not found.' });
    return;
  }
  const db = loadDb();
  const result = restoreDatabaseFromSnapshot(db, snapshot, admin.id);
  const updatedDb = loadDb();
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DB_RESTORE',
    'database',
    filename,
    `Restored from server backup ${filename} (safety=${result.safetyBackupFilename}, exams=${result.restoredExams}, questions=${result.restoredQuestions}).`
  );
  res.json({ result, health: inspectDatabaseHealth(updatedDb) });
});

app.post('/api/admin/database/restore', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { snapshot } = req.body as { snapshot?: Record<string, unknown> };
  if (!snapshot || typeof snapshot !== 'object' || (!Array.isArray(snapshot.users) && !Array.isArray(snapshot.exams))) {
    res.status(400).json({ error: 'Invalid database snapshot JSON format.' });
    return;
  }
  const db = loadDb();
  const result = restoreDatabaseFromSnapshot(db, snapshot, admin.id);
  const updatedDb = loadDb();
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DB_RESTORE',
    'database',
    'uploaded_snapshot',
    `Restored uploaded JSON snapshot (safety=${result.safetyBackupFilename}, exams=${result.restoredExams}, questions=${result.restoredQuestions}).`
  );
  res.json({ result, health: inspectDatabaseHealth(updatedDb) });
});

// Admin Security Governance, Active Shield & Device Banning
app.get('/api/admin/security/summary', requireAdmin, (_req, res) => {
  const db = loadDb();
  const activeLocks = getActiveSecurityLocks();
  const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
  const recentFailedLogins = db.auditLogs
    .filter((l) => l.action === 'AUTH_LOGIN_FAILED')
    .slice(0, 15);
  const failed24hCount = db.auditLogs.filter(
    (l) => l.action === 'AUTH_LOGIN_FAILED' && new Date(l.createdAt).getTime() >= cutoff24h
  ).length;
  const bannedDevices = (db.bannedDevices || []).slice(0, 100);
  const threatEvents = (db.threatEvents || []).slice(0, 80);
  const totalBlockedAttempts = bannedDevices.reduce((sum, b) => sum + (b.blockedAttemptsCount || 0), 0);
  res.json({
    activeLocks,
    failed24hCount,
    recentFailedLogins,
    totalTeachersMissingSessionVer: db.users.filter((u) => typeof u.sessionVersion !== 'number').length,
    bannedDevices,
    threatEvents,
    activeBanCount: bannedDevices.length,
    totalBlockedAttempts,
  });
});

app.post('/api/admin/security/ban-device', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { target, reason, durationHours } = req.body as {
    target?: string;
    reason?: string;
    durationHours?: number;
  };
  const cleanTarget = sanitizePlainString(target, 100);
  if (!cleanTarget) {
    res.status(400).json({ error: 'يرجى تحديد معرّف الجهاز (Device ID) أو عنوان IP المراد حظره.' });
    return;
  }
  const currentIdentity = extractDeviceIdentity(req);
  if (cleanTarget === currentIdentity.deviceId) {
    res.status(400).json({ error: 'لا يمكنك حظر جهاز الإدارة الحالي لتجنب إغلاق جلستك.' });
    return;
  }
  const isIp = /^[\da-fA-F.:]+$/.test(cleanTarget) && (cleanTarget.includes('.') || cleanTarget.includes(':'));
  const db = loadDb();
  const cleanReason = sanitizePlainString(reason, 260) || 'حظر إداري مباشر من لوحة درع الحماية';
  const hours = Number.isFinite(Number(durationHours)) && Number(durationHours) > 0 ? Math.min(8760, Number(durationHours)) : 0;

  const ban = banDeviceInDb(db, {
    deviceId: isIp ? `ip_${cleanTarget.replace(/[^a-zA-Z0-9]/g, '_')}` : cleanTarget,
    ipAddress: isIp ? cleanTarget : 'manual_device_target',
    userAgent: 'Admin Manual Ban',
    reason: cleanReason,
    triggerCategory: 'ADMIN_MANUAL_BAN',
    threatScore: 100,
    bannedBy: 'admin',
    durationHours: hours,
  });

  // Also revoke any matching teacher user sessions referenced by recent threat events
  const linkedUserIds = new Set(
    (db.threatEvents || [])
      .filter((t) => t.deviceId === ban.deviceId || t.ipAddress === cleanTarget)
      .map((t) => t.actorUserId)
      .filter(Boolean) as string[]
  );
  for (const u of db.users) {
    if (u.role !== 'admin' && linkedUserIds.has(u.id)) {
      u.sessionVersion = (u.sessionVersion ?? 1) + 1;
    }
  }

  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DEVICE_BANNED',
    'security_shield',
    ban.deviceId,
    `Banned device/IP ${cleanTarget}${hours > 0 ? ` for ${hours}h` : ' permanently'}: ${cleanReason}`
  );
  res.status(201).json({ ban });
});

app.post('/api/admin/security/unban-device/:id', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const target = (db.bannedDevices || []).find((b) => b.id === req.params.id || b.deviceId === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'سجل الحظر غير موجود.' });
    return;
  }
  db.bannedDevices = (db.bannedDevices || []).filter((b) => b.id !== target.id);
  clearThreatScoreForDevice(target.deviceId);
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DEVICE_UNBANNED',
    'security_shield',
    target.deviceId,
    `Removed ban for device ${target.deviceId} (${target.ipAddress}).`
  );
  res.json({ ok: true });
});

app.post('/api/admin/security/clear-threats', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const count = (db.threatEvents || []).length;
  db.threatEvents = [];
  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_THREATS_CLEARED',
    'security_shield',
    'threat_feed',
    `Archived/cleared ${count} historical threat telemetry events.`
  );
  res.json({ ok: true, cleared: count });
});

app.post('/api/admin/security/revoke-all-sessions', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const db = loadDb();
  const revokedCount = revokeAllUserSessions(db, admin.id);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_REVOKE_ALL_SESSIONS',
    'security',
    'all_users',
    `Revoked active session tokens for ${revokedCount} account(s).`
  );
  res.json({ ok: true, revokedCount });
});

app.post('/api/admin/teachers/bulk-status', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { teacherIds, status, reason } = req.body as {
    teacherIds?: string[];
    status?: 'approved' | 'banned' | 'rejected' | 'pending';
    reason?: string;
  };
  if (!Array.isArray(teacherIds) || teacherIds.length === 0) {
    res.status(400).json({ error: 'Select at least one teacher account.' });
    return;
  }
  if (status !== 'approved' && status !== 'banned' && status !== 'rejected' && status !== 'pending') {
    res.status(400).json({ error: 'Invalid target account status.' });
    return;
  }
  const cleanIds = new Set(teacherIds.slice(0, 200).map((id) => sanitizePlainString(id, 60)).filter(Boolean));
  const cleanReason = sanitizePlainString(reason, 400);
  const db = loadDb();
  let updatedCount = 0;

  for (const u of db.users) {
    if (u.role !== 'teacher' || !cleanIds.has(u.id)) continue;
    u.status = status;
    u.statusReason = status === 'rejected' || status === 'banned' ? cleanReason || u.statusReason : undefined;
    if (status === 'banned' || status === 'rejected') {
      u.sessionVersion = (u.sessionVersion ?? 1) + 1;
    }
    if (status === 'approved') {
      seedStarterExamForTeacher(db, u);
    }
    updatedCount++;
  }

  saveDb(db);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_BULK_TEACHER_STATUS',
    'teacher',
    `${updatedCount}_teachers`,
    `Bulk updated ${updatedCount} teacher(s) to status=${status}${cleanReason ? ` (${cleanReason})` : ''}.`
  );
  res.json({ ok: true, updatedCount });
});

app.post('/api/admin/database/export-encrypted', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { passphrase } = req.body as { passphrase?: string };
  if (typeof passphrase !== 'string' || passphrase.length < 8 || passphrase.length > 128) {
    res.status(400).json({ error: 'كلمة مرور التشفير يجب أن تكون بين 8 و128 حرفاً.' });
    return;
  }
  const db = loadDb();
  const snapshot = createSanitizedDbSnapshot(db);
  const envelope = encryptJsonWithPassphrase(snapshot, passphrase);
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DB_EXPORT_ENCRYPTED',
    'database',
    'examstore',
    'Downloaded AES-256-GCM encrypted database snapshot.'
  );
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="examstore_encrypted_${new Date().toISOString().slice(0, 10)}.enc.json"`
  );
  res.send(JSON.stringify(envelope, null, 2));
});

app.post('/api/admin/database/restore-encrypted', requireAdmin, (req, res) => {
  const admin = (req as express.Request & { currentUser: StoredUser }).currentUser;
  const { envelope, passphrase } = req.body as { envelope?: unknown; passphrase?: string };
  if (typeof passphrase !== 'string' || passphrase.length < 8 || passphrase.length > 128) {
    res.status(400).json({ error: 'كلمة مرور فك التشفير مطلوبة (8–128 حرفاً).' });
    return;
  }
  let decrypted: Record<string, unknown>;
  try {
    decrypted = decryptJsonWithPassphrase(envelope, passphrase);
  } catch {
    res.status(400).json({ error: 'تعذر فك تشفير النسخة: كلمة المرور غير صحيحة أو الملف تالف.' });
    return;
  }

  if (!Array.isArray(decrypted.users) && !Array.isArray(decrypted.exams)) {
    res.status(400).json({ error: 'Invalid encrypted snapshot content.' });
    return;
  }

  const db = loadDb();
  const result = restoreDatabaseFromSnapshot(db, decrypted, admin.id);
  const updatedDb = loadDb();
  appendAudit(
    { id: admin.id, email: admin.email },
    'ADMIN_DB_RESTORE_ENCRYPTED',
    'database',
    'encrypted_snapshot',
    `Restored AES-256 encrypted snapshot (safety=${result.safetyBackupFilename}, exams=${result.restoredExams}, questions=${result.restoredQuestions}).`
  );
  res.json({ result, health: inspectDatabaseHealth(updatedDb) });
});

async function startServer() {
  app.get('/favicon.ico', (_req, res) => {
    const iconCandidates = [
      path.resolve(process.cwd(), 'public/assets/aistudio/image_23b4a220.png'),
      path.resolve(process.cwd(), 'dist/assets/aistudio/image_23b4a220.png'),
    ];
    const found = iconCandidates.find((p) => fs.existsSync(p));
    if (found) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(found);
      return;
    }
    res.status(204).end();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Exam Store server listening on http://localhost:${PORT}`);
    const supa = resolveSupabaseCredentials();
    if (supa.configured) {
      const localDbPath = path.resolve(process.cwd(), '.data', 'examstore.json');
      const hadLocalDb = fs.existsSync(localDbPath);
      void (async () => {
        try {
          const bucketsOk = await ensureSupabaseStorageBuckets();
          console.log(`Supabase bridge connected (buckets=${bucketsOk ? 'ready' : 'pending'})`);
          if (!hadLocalDb) {
            const pulled = await pullSnapshotFromSupabase();
            if (pulled.ok && pulled.snapshot) {
              const db = loadDb();
              restoreDatabaseFromSnapshot(db, pulled.snapshot, 'system_bootstrap');
              console.log(`Restored initial state from Supabase cloud snapshot (${pulled.updatedAt || 'latest'})`);
            }
          }
        } catch {
          // Non-fatal: server remains operational offline
        }
      })();
    }
  });
}

startServer();
