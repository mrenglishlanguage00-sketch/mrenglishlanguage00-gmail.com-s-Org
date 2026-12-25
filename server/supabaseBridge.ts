import crypto from 'crypto';
import type {
  AddonLibrary,
  AuditLog,
  BannedDeviceRecord,
  Plan,
  PlatformSettings,
  ThreatEventRecord,
} from '../src/types/exam.ts';
import { getMailerDiagnostics } from './mailer.ts';

export interface SupabaseSyncCounts {
  plans: number;
  libraries: number;
  users: number;
  exams: number;
  questionBanks: number;
  questions: number;
  versions: number;
  submissions: number;
}

export interface SupabaseBridgeDiagnostics {
  configured: boolean;
  urlValid: boolean;
  keyFormat: 'modern_secret' | 'legacy_service_role' | 'none';
  jwksUrl: string;
  bucketsReady: boolean;
  lastCloudSyncAt: string | null;
  lastCloudSyncError: string | null;
  syncedCounts: SupabaseSyncCounts | null;
}

export interface SupabaseSyncResult {
  ok: boolean;
  syncedAt: string;
  bucketsEnsured: boolean;
  counts?: SupabaseSyncCounts;
  warning?: string;
  error?: string;
}

export interface SupabaseLiveVerificationReport {
  ok: boolean;
  checkedAt: string;
  configured: boolean;
  keyFormat: 'modern_secret' | 'legacy_service_role' | 'none';
  jwksReachable: boolean;
  jwksAlgorithms: string[];
  buckets: Array<{ id: string; isPrivate: boolean; exists: boolean }>;
  tables: Array<{ table: string; accessible: boolean; count: number | null; error?: string }>;
  snapshotPresent: boolean;
  snapshotUpdatedAt: string | null;
  error?: string;
}

let cachedBucketsReady = false;
let cachedLastSyncAt: string | null = null;
let cachedLastSyncError: string | null = null;
let cachedSyncedCounts: SupabaseSyncCounts | null = null;
let pendingSyncTimer: ReturnType<typeof setTimeout> | null = null;

export function isValidSupabaseUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveSupabaseCredentials(): {
  url: string;
  serviceKey: string;
  anonKey: string;
  jwksUrl: string;
  keyFormat: 'modern_secret' | 'legacy_service_role' | 'none';
  configured: boolean;
  urlValid: boolean;
} {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();

  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    serviceKey
  ).trim();

  const jwksUrl = (
    process.env.SUPABASE_JWKS_URL ||
    (url ? `${url}/auth/v1/.well-known/jwks.json` : '')
  ).trim();

  const keyFormat: 'modern_secret' | 'legacy_service_role' | 'none' = !serviceKey
    ? 'none'
    : serviceKey.startsWith('sb_secret_')
    ? 'modern_secret'
    : 'legacy_service_role';

  const urlValid = isValidSupabaseUrl(url);
  return {
    url,
    serviceKey,
    anonKey,
    jwksUrl,
    keyFormat,
    urlValid,
    configured: Boolean(url && serviceKey && urlValid),
  };
}

function makeServiceHeaders(serviceKey: string, contentType?: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  return headers;
}

function sanitizeObjectKey(key: string): string | null {
  const cleaned = String(key || '').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.includes('..') || !/^[a-zA-Z0-9/._-]+$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function toDeterministicUuid(rawId: string): string {
  const trimmed = String(rawId || '').trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  const hash = crypto.createHash('sha256').update(`examstore:${trimmed}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export async function ensureSupabaseStorageBuckets(): Promise<boolean> {
  const creds = resolveSupabaseCredentials();
  if (!creds.configured) {
    cachedBucketsReady = false;
    return false;
  }

  try {
    const listRes = await fetch(`${creds.url}/storage/v1/bucket`, {
      method: 'GET',
      headers: makeServiceHeaders(creds.serviceKey),
      signal: AbortSignal.timeout(6000),
    });
    if (!listRes.ok) {
      cachedBucketsReady = false;
      return false;
    }

    const existing = (await listRes.json().catch(() => [])) as Array<{ id?: string; name?: string }>;
    const existingNames = new Set(
      Array.isArray(existing) ? existing.map((b) => String(b.id || b.name || '')) : []
    );

    const requiredBuckets = ['teacher-ids', 'exam-assets'] as const;
    for (const bucketId of requiredBuckets) {
      if (!existingNames.has(bucketId)) {
        const createRes = await fetch(`${creds.url}/storage/v1/bucket`, {
          method: 'POST',
          headers: makeServiceHeaders(creds.serviceKey, 'application/json'),
          body: JSON.stringify({
            id: bucketId,
            name: bucketId,
            public: false,
            file_size_limit: 5 * 1024 * 1024,
            allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'],
          }),
          signal: AbortSignal.timeout(6000),
        });
        if (!createRes.ok && createRes.status !== 409) {
          cachedBucketsReady = false;
          return false;
        }
      }
    }

    cachedBucketsReady = true;
    return true;
  } catch {
    cachedBucketsReady = false;
    return false;
  }
}

export async function uploadBinaryToSupabaseStorage(
  bucket: 'teacher-ids' | 'exam-assets',
  objectKey: string,
  buffer: Buffer,
  mimeType: string
): Promise<{ uploaded: boolean; error?: string }> {
  const creds = resolveSupabaseCredentials();
  if (!creds.configured) return { uploaded: false, error: 'Supabase not configured.' };
  const safeKey = sanitizeObjectKey(objectKey);
  if (!safeKey) return { uploaded: false, error: 'Invalid storage object key.' };

  try {
    if (!cachedBucketsReady) {
      await ensureSupabaseStorageBuckets();
    }
    const encodedPath = safeKey.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(`${creds.url}/storage/v1/object/${bucket}/${encodedPath}`, {
      method: 'POST',
      headers: {
        ...makeServiceHeaders(creds.serviceKey, mimeType),
        'x-upsert': 'true',
      },
      body: new Uint8Array(buffer),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { uploaded: false, error: `Storage HTTP ${res.status}: ${txt.slice(0, 120)}` };
    }
    return { uploaded: true };
  } catch (err) {
    return {
      uploaded: false,
      error: err instanceof Error ? err.message : 'Storage upload error.',
    };
  }
}

export async function downloadBinaryFromSupabaseStorage(
  bucket: 'teacher-ids' | 'exam-assets',
  objectKey: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const creds = resolveSupabaseCredentials();
  if (!creds.configured) return null;
  const safeKey = sanitizeObjectKey(objectKey);
  if (!safeKey) return null;

  try {
    const encodedPath = safeKey.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(`${creds.url}/storage/v1/object/${bucket}/${encodedPath}`, {
      method: 'GET',
      headers: makeServiceHeaders(creds.serviceKey),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    const contentType = res.headers.get('content-type') || 'application/octet-stream';
    return { buffer: Buffer.from(arr), contentType };
  } catch {
    return null;
  }
}

async function postgrestUpsert(
  creds: { url: string; serviceKey: string },
  table: string,
  rows: unknown[],
  onConflict = 'id'
): Promise<{ ok: boolean; status: number; detail?: string }> {
  if (rows.length === 0) return { ok: true, status: 200 };
  const res = await fetch(
    `${creds.url}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
    {
      method: 'POST',
      headers: {
        ...makeServiceHeaders(creds.serviceKey, 'application/json'),
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(rows),
      signal: AbortSignal.timeout(10000),
    }
  );
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    return { ok: false, status: res.status, detail: txt.slice(0, 180) };
  }
  return { ok: true, status: res.status };
}

export async function verifySupabaseCloudConnection(): Promise<SupabaseLiveVerificationReport> {
  const creds = resolveSupabaseCredentials();
  const checkedAt = new Date().toISOString();
  if (!creds.configured) {
    return {
      ok: false,
      checkedAt,
      configured: false,
      keyFormat: creds.keyFormat,
      jwksReachable: false,
      jwksAlgorithms: [],
      buckets: [
        { id: 'teacher-ids', exists: false, isPrivate: false },
        { id: 'exam-assets', exists: false, isPrivate: false },
      ],
      tables: [],
      snapshotPresent: false,
      snapshotUpdatedAt: null,
      error: 'Supabase URL or Service/Secret Key is missing in environment.',
    };
  }

  let jwksReachable = false;
  const jwksAlgorithms: string[] = [];
  try {
    const jRes = await fetch(creds.jwksUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (jRes.ok) {
      const data = (await jRes.json().catch(() => ({}))) as { keys?: Array<{ alg?: string; kty?: string }> };
      if (Array.isArray(data.keys) && data.keys.length > 0) {
        jwksReachable = true;
        for (const k of data.keys) {
          if (k.alg) jwksAlgorithms.push(k.alg);
        }
      }
    }
  } catch {
    jwksReachable = false;
  }

  const bucketMap = new Map<string, boolean>();
  try {
    const bRes = await fetch(`${creds.url}/storage/v1/bucket`, {
      method: 'GET',
      headers: makeServiceHeaders(creds.serviceKey),
      signal: AbortSignal.timeout(6000),
    });
    if (bRes.ok) {
      const list = (await bRes.json().catch(() => [])) as Array<{ id?: string; public?: boolean }>;
      for (const b of list) {
        if (b.id) bucketMap.set(b.id, Boolean(b.public));
      }
    }
  } catch {
    // handled below
  }

  const buckets = (['teacher-ids', 'exam-assets'] as const).map((id) => ({
    id,
    exists: bucketMap.has(id),
    isPrivate: bucketMap.has(id) && bucketMap.get(id) === false,
  }));
  cachedBucketsReady = buckets.every((b) => b.exists && b.isPrivate);

  const tablesToCheck = [
    'profiles',
    'teachers',
    'plans',
    'addon_libraries',
    'settings',
    'question_banks',
    'exams',
    'questions',
    'exam_versions',
    'exam_exports',
    'custom_templates',
    'geometry_shapes',
    'physics_shapes',
    'chemistry_shapes',
    'algebra_shapes',
    'booklets',
    'booklet_exports',
    'graded_submissions',
    'purchases',
    'banned_devices',
    'threat_events',
    'audit_logs',
    'app_cloud_snapshots',
  ];

  const tables = await Promise.all(
    tablesToCheck.map(async (table) => {
      try {
        const res = await fetch(`${creds.url}/rest/v1/${table}?select=*&limit=1`, {
          method: 'HEAD',
          headers: {
            ...makeServiceHeaders(creds.serviceKey),
            Prefer: 'count=exact',
          },
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) {
          return { table, accessible: false, count: null, error: `HTTP ${res.status}` };
        }
        const range = res.headers.get('content-range') || '';
        const slashIdx = range.indexOf('/');
        const countStr = slashIdx >= 0 ? range.slice(slashIdx + 1) : '';
        const count = /^\d+$/.test(countStr) ? Number(countStr) : null;
        return { table, accessible: true, count };
      } catch (err) {
        return {
          table,
          accessible: false,
          count: null,
          error: err instanceof Error ? err.message : 'Request failed',
        };
      }
    })
  );

  let snapshotPresent = false;
  let snapshotUpdatedAt: string | null = null;
  try {
    const snapRes = await fetch(
      `${creds.url}/rest/v1/app_cloud_snapshots?id=eq.primary&select=id,updated_at&limit=1`,
      {
        method: 'GET',
        headers: makeServiceHeaders(creds.serviceKey),
        signal: AbortSignal.timeout(6000),
      }
    );
    if (snapRes.ok) {
      const rows = (await snapRes.json().catch(() => [])) as Array<{ updated_at?: string }>;
      if (Array.isArray(rows) && rows[0]) {
        snapshotPresent = true;
        snapshotUpdatedAt = rows[0].updated_at || null;
      }
    }
  } catch {
    snapshotPresent = false;
  }

  return {
    ok: jwksReachable && cachedBucketsReady && tables.every((t) => t.accessible),
    checkedAt,
    configured: true,
    keyFormat: creds.keyFormat,
    jwksReachable,
    jwksAlgorithms,
    buckets,
    tables,
    snapshotPresent,
    snapshotUpdatedAt,
  };
}

export async function pullSnapshotFromSupabase(): Promise<{
  ok: boolean;
  snapshot?: Record<string, unknown>;
  updatedAt?: string;
  error?: string;
}> {
  const creds = resolveSupabaseCredentials();
  if (!creds.configured) {
    return { ok: false, error: 'Supabase credentials are not configured.' };
  }
  try {
    const res = await fetch(
      `${creds.url}/rest/v1/app_cloud_snapshots?id=eq.primary&select=payload,updated_at&limit=1`,
      {
        method: 'GET',
        headers: makeServiceHeaders(creds.serviceKey),
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, error: `HTTP ${res.status}: ${txt.slice(0, 140)}` };
    }
    const rows = (await res.json().catch(() => [])) as Array<{
      payload?: Record<string, unknown>;
      updated_at?: string;
    }>;
    if (!Array.isArray(rows) || !rows[0]?.payload) {
      return { ok: false, error: 'لا توجد لقطة سحابية محفوظة في app_cloud_snapshots بعد.' };
    }
    return {
      ok: true,
      snapshot: rows[0].payload,
      updatedAt: rows[0].updated_at,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Cloud pull failed.' };
  }
}

export async function syncSnapshotToSupabase(params: {
  plans: Plan[];
  libraries: AddonLibrary[];
  settings: PlatformSettings;
  sanitizedSnapshot: Record<string, unknown>;
  counts: SupabaseSyncCounts;
  bannedDevices?: BannedDeviceRecord[];
  threatEvents?: ThreatEventRecord[];
  auditLogs?: AuditLog[];
  actorEmail?: string;
}): Promise<SupabaseSyncResult> {
  const creds = resolveSupabaseCredentials();
  const now = new Date().toISOString();
  if (!creds.configured) {
    return {
      ok: false,
      syncedAt: now,
      bucketsEnsured: false,
      error: 'Supabase URL or Service/Secret key is not configured in environment.',
    };
  }

  try {
    const bucketsEnsured = await ensureSupabaseStorageBuckets();

    const planRows = params.plans.map((p) => ({
      id: p.id,
      name_ar: p.nameAr,
      name_en: p.nameEn,
      description_ar: p.descriptionAr,
      description_en: p.descriptionEn,
      price_monthly: p.priceMonthly,
      currency: p.currency || 'USD',
      max_exams: p.maxExams,
      max_questions: p.maxQuestions,
      max_question_banks: p.maxQuestionBanks ?? 10,
      max_versions_per_exam: p.maxVersionsPerExam,
      allow_docx_export: Boolean(p.allowDocxExport),
      allow_custom_watermark: Boolean(p.allowCustomWatermark),
      is_active: Boolean(p.isActive),
    }));

    const libraryRows = params.libraries.map((lib) => ({
      id: lib.id,
      slug: lib.slug,
      name_ar: lib.nameAr,
      name_en: lib.nameEn,
      tagline_ar: lib.taglineAr,
      tagline_en: lib.taglineEn,
      usage_guide_ar: lib.usageGuideAr,
      usage_guide_en: lib.usageGuideEn,
      category: lib.category,
      target_audience_ar: lib.targetAudienceAr,
      target_audience_en: lib.targetAudienceEn,
      icon_name: lib.iconName,
      is_available: Boolean(lib.isAvailable),
      is_free: Boolean(lib.isFree),
      price_monthly: lib.priceMonthly,
      version: lib.version,
      features_ar: lib.featuresAr || [],
      features_en: lib.featuresEn || [],
    }));

    const settingsRow = [
      {
        key: 'platform',
        value: params.settings,
        updated_at: now,
      },
    ];

    const snapshotRow = [
      {
        id: 'primary',
        schema_version: '1.5',
        payload: params.sanitizedSnapshot,
        updated_by: params.actorEmail || 'system',
        updated_at: now,
      },
    ];

    const banRows = (params.bannedDevices || []).slice(0, 100).map((b) => ({
      id: toDeterministicUuid(b.id || b.deviceId),
      device_id: b.deviceId,
      ip_address: b.ipAddress,
      user_agent: (b.userAgent || '').slice(0, 400),
      reason: (b.reason || '').slice(0, 400),
      trigger_category: b.triggerCategory || 'ADMIN_MANUAL_BAN',
      threat_score: Number(b.threatScore) || 100,
      banned_by: b.bannedBy || 'admin',
      created_at: b.createdAt || now,
      expires_at: b.expiresAt || null,
      blocked_attempts_count: Number(b.blockedAttemptsCount) || 0,
      last_seen_at: b.lastSeenAt || b.createdAt || now,
    }));

    const threatRows = (params.threatEvents || []).slice(0, 80).map((t) => ({
      id: toDeterministicUuid(t.id),
      device_id: t.deviceId,
      ip_address: t.ipAddress,
      user_agent: (t.userAgent || '').slice(0, 400),
      category: t.category,
      severity: ['low', 'medium', 'high', 'critical'].includes(t.severity) ? t.severity : 'medium',
      points_added: Number(t.pointsAdded) || 0,
      cumulative_score: Number(t.cumulativeScore) || 0,
      path: (t.path || '').slice(0, 260),
      method: (t.method || 'GET').slice(0, 16),
      actor_user_id: null,
      actor_email: t.actorEmail || null,
      details: (t.details || '').slice(0, 500),
      action_taken: t.actionTaken || 'logged',
      created_at: t.createdAt || now,
    }));

    const auditRows = (params.auditLogs || []).slice(0, 100).map((a) => ({
      id: toDeterministicUuid(a.id),
      actor_id: null,
      actor_email: a.actorEmail,
      action: a.action,
      target_type: a.targetType || 'system',
      target_id: a.targetId || '',
      details: (a.details || '').slice(0, 500),
      created_at: a.createdAt || now,
    }));

    const [pRes, lRes, sRes, snapRes, banRes, thrRes, audRes] = await Promise.all([
      postgrestUpsert(creds, 'plans', planRows, 'id'),
      postgrestUpsert(creds, 'addon_libraries', libraryRows, 'id'),
      postgrestUpsert(creds, 'settings', settingsRow, 'key'),
      postgrestUpsert(creds, 'app_cloud_snapshots', snapshotRow, 'id'),
      postgrestUpsert(creds, 'banned_devices', banRows, 'device_id'),
      postgrestUpsert(creds, 'threat_events', threatRows, 'id'),
      postgrestUpsert(creds, 'audit_logs', auditRows, 'id'),
    ]);

    if (!snapRes.ok) {
      const errMsg = `Snapshot sync HTTP ${snapRes.status}${snapRes.detail ? `: ${snapRes.detail}` : ''}`;
      cachedLastSyncError = errMsg;
      return { ok: false, syncedAt: now, bucketsEnsured, error: errMsg };
    }

    const catalogWarnings = [
      !pRes.ok ? `plans: ${pRes.detail || pRes.status}` : '',
      !lRes.ok ? `libraries: ${lRes.detail || lRes.status}` : '',
      !sRes.ok ? `settings: ${sRes.detail || sRes.status}` : '',
      !banRes.ok ? `banned_devices: ${banRes.detail || banRes.status}` : '',
      !thrRes.ok ? `threat_events: ${thrRes.detail || thrRes.status}` : '',
      !audRes.ok ? `audit_logs: ${audRes.detail || audRes.status}` : '',
    ].filter(Boolean);

    const warning = catalogWarnings.length > 0 ? catalogWarnings.join(' | ') : undefined;
    cachedLastSyncError = warning || null;
    cachedLastSyncAt = now;
    cachedSyncedCounts = params.counts;

    return {
      ok: true,
      syncedAt: now,
      bucketsEnsured,
      counts: params.counts,
      warning,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Supabase sync failed.';
    cachedLastSyncError = msg;
    return {
      ok: false,
      syncedAt: now,
      bucketsEnsured: cachedBucketsReady,
      error: msg,
    };
  }
}

export function scheduleSupabaseSync(buildPayload: () => {
  plans: Plan[];
  libraries: AddonLibrary[];
  settings: PlatformSettings;
  sanitizedSnapshot: Record<string, unknown>;
  counts: SupabaseSyncCounts;
  bannedDevices?: BannedDeviceRecord[];
  threatEvents?: ThreatEventRecord[];
  auditLogs?: AuditLog[];
}): void {
  const creds = resolveSupabaseCredentials();
  if (!creds.configured) return;

  if (pendingSyncTimer) {
    clearTimeout(pendingSyncTimer);
  }
  pendingSyncTimer = setTimeout(() => {
    pendingSyncTimer = null;
    try {
      const data = buildPayload();
      void syncSnapshotToSupabase({
        ...data,
        actorEmail: 'auto-write-through',
      });
    } catch {
      // ignore background write-through failure; local disk persistence remains authoritative
    }
  }, 2500);
}

export function getSupabaseBridgeDiagnostics(): SupabaseBridgeDiagnostics {
  const creds = resolveSupabaseCredentials();
  return {
    configured: creds.configured,
    urlValid: creds.urlValid,
    keyFormat: creds.keyFormat,
    jwksUrl: creds.jwksUrl,
    bucketsReady: cachedBucketsReady,
    lastCloudSyncAt: cachedLastSyncAt,
    lastCloudSyncError: cachedLastSyncError,
    syncedCounts: cachedSyncedCounts,
  };
}

export function getEnvironmentReadinessDiagnostics() {
  const supa = getSupabaseBridgeDiagnostics();
  const mailer = getMailerDiagnostics();
  return {
    supabaseConfigured: supa.configured,
    supabaseKeyFormat: supa.keyFormat,
    supabaseJwksUrl: supa.jwksUrl,
    supabaseBucketsReady: supa.bucketsReady,
    lastCloudSyncAt: supa.lastCloudSyncAt,
    lastCloudSyncError: supa.lastCloudSyncError,
    mailerConfigured: mailer.configured,
    mailerProvider: mailer.provider,
    turnstileConfigured: Boolean(
      process.env.TURNSTILE_SECRET_KEY?.trim() &&
        process.env.VITE_TURNSTILE_SITE_KEY?.trim()
    ),
  };
}
