// Cloudflare Pages Function adapter (/api/*) for production Edge deployment with Supabase.
// Pure Web APIs only (crypto.subtle, Uint8Array, fetch, URL) — zero Node built-ins.
import {
  addonLibraryToSupabaseRow,
  getCanonicalAddonLibraries,
} from '../../src/lib/canonicalLibraries';
import {
  sanitizeAnswerKeyEntries,
  sanitizeBookletCategoryServer,
  sanitizeBookletChaptersServer,
  sanitizeBookletConfigServer,
  sanitizeBookletStageServer,
  sanitizeRichHtmlServer,
} from '../../server/sanitize';

interface Env {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_JWKS_URL?: string;
  APP_ORIGIN?: string;
  APP_URL?: string;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  BREVO_API_KEY?: string;
  MAIL_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
  VITE_TURNSTILE_SITE_KEY?: string;
}

interface SupabaseAuthUser {
  id: string;
  email?: string;
  email_confirmed_at?: string;
  role?: string;
}

interface ProfileRow {
  id: string;
  role: 'teacher' | 'admin';
  full_name: string;
  email: string;
  phone?: string;
  preferred_language?: 'ar' | 'en';
  avatar_url?: string;
  session_version?: number;
  last_login_at?: string;
  created_at?: string;
}

interface TeacherRow {
  id: string;
  institution?: string;
  specialization?: string;
  status: 'pending' | 'approved' | 'rejected' | 'banned';
  status_reason?: string;
  id_image_url?: string;
  plan_id?: string;
  subscription_status?: 'active' | 'trial' | 'expired';
  exam_credits?: number;
  admin_notes?: string;
  installed_libraries?: string[];
  preferences?: Record<string, unknown>;
  email_verified?: boolean;
  email_verified_at?: string;
}

const SEC_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Cache-Control': 'private, no-store, max-age=0',
};

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asUuidOrNull(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const t = val.trim();
  return UUID_REGEX.test(t) ? t : null;
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
  cookies?: string[]
): Response {
  const headers = new Headers({ ...SEC_HEADERS, ...(extraHeaders || {}) });
  if (Array.isArray(cookies)) {
    for (const c of cookies) {
      if (c) headers.append('Set-Cookie', c);
    }
  }
  return new Response(JSON.stringify(body), {
    status,
    headers,
  });
}

function isValidSupabaseOrigin(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return true;
    return parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

function cleanEnvValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

function normalizeSupabaseUrl(raw: string): string {
  let cleaned = cleanEnvValue(raw).replace(/\/+$/, '');
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned) && /^[a-z0-9.-]+\.supabase\.(co|in|net)$/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  try {
    const parsed = new URL(cleaned);
    if (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    ) {
      return parsed.origin;
    }
  } catch {
    return cleaned;
  }
  return cleaned;
}

function resolveSupabaseConfig(env: Env) {
  const url = normalizeSupabaseUrl(env.SUPABASE_URL || env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '');
  const serviceKey = cleanEnvValue(env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY);
  const anonKey =
    cleanEnvValue(
      env.SUPABASE_ANON_KEY ||
        env.SUPABASE_PUBLISHABLE_KEY ||
        env.VITE_SUPABASE_ANON_KEY ||
        env.VITE_SUPABASE_PUBLISHABLE_KEY ||
        env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) || serviceKey;
  const jwksUrl = cleanEnvValue(env.SUPABASE_JWKS_URL) || (url ? `${url}/auth/v1/.well-known/jwks.json` : '');
  const secret = cleanEnvValue(env.SESSION_SECRET) || serviceKey;
  const keyFormat: 'modern_secret' | 'legacy_service_role' | 'none' = !serviceKey
    ? 'none'
    : serviceKey.startsWith('sb_secret_')
    ? 'modern_secret'
    : 'legacy_service_role';
  const urlValid = isValidSupabaseOrigin(url);
  return {
    url,
    serviceKey,
    anonKey,
    jwksUrl,
    keyFormat,
    secret,
    hasUrl: Boolean(url),
    urlValid,
    hasServiceKey: Boolean(serviceKey),
    hasAnonKey: Boolean(anonKey),
    hasSessionSecret: Boolean(secret),
    configured: Boolean(url && serviceKey && urlValid),
  };
}

function cleanText(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function cleanHexColor(val: unknown, fallback = '#1d4ed8'): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    TEXT_ENCODER.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, TEXT_ENCODER.encode(message));
  return new Uint8Array(sig);
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function computeIntegrityDigest(secret: string, examId: string, label: string, seed: number): Promise<string> {
  const bytes = await hmacSha256(secret, `${examId}::${label}::${seed}`);
  let hex = '';
  for (let i = 0; i < 6 && i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex.toUpperCase();
}

function computeBarcodeDigest(examIdVal: string, versionLabelVal?: string | null, seedVal?: number | null): string {
  const rawStr = `${examIdVal}|${versionLabelVal || 'MASTER'}|${seedVal || 0}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < rawStr.length; i++) {
    hash ^= rawStr.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
}

function extractCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie') || '';
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';').map((c) => c.trim());
  const prefix = `${name}=`;
  const found = parts.find((c) => c.startsWith(prefix));
  if (!found) return null;
  try {
    return decodeURIComponent(found.slice(prefix.length));
  } catch {
    return found.slice(prefix.length);
  }
}

function extractJwt(request: Request): string | null {
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (match?.[1]) return match[1].trim();
  return extractCookie(request, 'examstore_session');
}

function cookieFlagsForRequest(request: Request, maxAgeSec: number): string {
  const isHttps = request.url.startsWith('https://');
  return isHttps
    ? `HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`
    : `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSec}`;
}

function sessionCookieHeader(token: string, maxAgeSec = 60 * 60 * 24 * 7, request?: Request): string {
  const flags = request
    ? cookieFlagsForRequest(request, maxAgeSec)
    : `HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`;
  return `examstore_session=${encodeURIComponent(token)}; ${flags}`;
}

function buildSessionCookies(
  request: Request,
  accessToken: string,
  refreshToken?: string,
  maxAgeSec = 60 * 60 * 24 * 7
): string[] {
  const list = [sessionCookieHeader(accessToken, maxAgeSec, request)];
  if (refreshToken) {
    list.push(`examstore_refresh=${encodeURIComponent(refreshToken)}; ${cookieFlagsForRequest(request, maxAgeSec)}`);
  } else if (maxAgeSec === 0) {
    list.push(`examstore_refresh=; ${cookieFlagsForRequest(request, 0)}`);
  }
  return list;
}

function validateQuadrupleArabicName(name: string): boolean {
  if (typeof name !== 'string' || name.length > 160) return false;
  const cleaned = name.trim().replace(/\s+/g, ' ');
  if (!cleaned) return false;
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length < 4) return false;
  const arabicWordRegex = /^[\u0621-\u064A\u0671-\u06D3]{2,}$/;
  return parts.every((part) => arabicWordRegex.test(part));
}

function isNonDotComEmail(email: string): boolean {
  const clean = cleanText(email, 160).toLowerCase();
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

function generateRandomHexEdge(byteLen = 4): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateStrongPasswordEdge(length = 18): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+?';
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return pool[buf[0] % pool.length];
  };
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < Math.max(14, length)) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function detectImageTypeAndSafety(bytes: Uint8Array): { ext: 'png' | 'jpg' | 'webp'; mime: string } | null {
  const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isPng && !isJpeg && !isWebp) return null;

  const sampleLen = Math.min(bytes.length, 262144);
  const textSample = TEXT_DECODER.decode(bytes.subarray(0, sampleLen)).toLowerCase();
  const forbidden = ['<script', '<?php', '<svg', 'javascript:', 'onload=', 'onerror=', 'eval('];
  for (const sig of forbidden) {
    if (textSample.includes(sig)) return null;
  }

  if (isPng) return { ext: 'png', mime: 'image/png' };
  if (isJpeg) return { ext: 'jpg', mime: 'image/jpeg' };
  return { ext: 'webp', mime: 'image/webp' };
}

async function verifyTurnstileEdge(secret: string | undefined, token: string | undefined): Promise<boolean> {
  const trimmed = (secret || '').trim();
  if (!trimmed) return true;
  if (!token || !token.trim()) return false;
  try {
    const form = new URLSearchParams();
    form.set('secret', trimmed);
    form.set('response', token.trim());
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

interface EdgeJwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
  kty?: string;
  crv?: string;
}

const edgeJwksCache = new Map<string, { fetchedAt: number; keys: EdgeJwkKey[] }>();
const EDGE_JWKS_TTL_MS = 10 * 60 * 1000;

async function fetchEdgeJwks(jwksUrl: string, forceRefresh = false): Promise<EdgeJwkKey[]> {
  const now = Date.now();
  const hit = edgeJwksCache.get(jwksUrl);
  if (!forceRefresh && hit && now - hit.fetchedAt < EDGE_JWKS_TTL_MS) {
    return hit.keys;
  }
  const res = await fetch(jwksUrl, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => ({}))) as { keys?: EdgeJwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  edgeJwksCache.set(jwksUrl, { fetchedAt: now, keys });
  return keys;
}

async function verifyJwtLocallyWithJwks(
  jwt: string,
  jwksUrl: string,
  expectedIssuerOrigin: string
): Promise<SupabaseAuthUser | null> {
  if (!jwksUrl) return null;
  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(TEXT_DECODER.decode(base64UrlDecode(parts[0]))) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(TEXT_DECODER.decode(base64UrlDecode(parts[1]))) as {
      sub?: string;
      email?: string;
      role?: string;
      exp?: number;
      iss?: string;
    };
    if (!payload.sub || !payload.exp || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    if (expectedIssuerOrigin && payload.iss && !payload.iss.startsWith(expectedIssuerOrigin)) {
      return null;
    }
    let keys = await fetchEdgeJwks(jwksUrl, false);
    let jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
    if (!jwk && header.kid) {
      keys = await fetchEdgeJwks(jwksUrl, true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) return null;

    const algName = String(header.alg || jwk.alg || 'ES256').toUpperCase();
    const isEc = jwk.kty === 'EC' || algName.startsWith('ES');
    const hash = algName.endsWith('384') ? 'SHA-384' : algName.endsWith('512') ? 'SHA-512' : 'SHA-256';
    const importAlg: EcKeyImportParams | RsaHashedImportParams = isEc
      ? { name: 'ECDSA', namedCurve: jwk.crv || 'P-256' }
      : { name: 'RSASSA-PKCS1-v1_5', hash };
    const verifyAlg: EcdsaParams | AlgorithmIdentifier = isEc
      ? { name: 'ECDSA', hash }
      : { name: 'RSASSA-PKCS1-v1_5' };

    const cryptoKey = await crypto.subtle.importKey('jwk', jwk, importAlg, false, ['verify']);
    const sigBytes = base64UrlDecode(parts[2]);
    const inputBytes = TEXT_ENCODER.encode(`${parts[0]}.${parts[1]}`);
    const valid = await crypto.subtle.verify(verifyAlg, cryptoKey, sigBytes.slice().buffer, inputBytes);
    if (!valid) return null;
    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

async function verifySingleSupabaseJwt(
  jwt: string,
  supaUrl: string,
  anonKey: string,
  jwksUrl?: string
): Promise<SupabaseAuthUser | null> {
  if (!jwt) return null;

  if (jwksUrl) {
    const localUser = await verifyJwtLocallyWithJwks(jwt, jwksUrl, supaUrl);
    if (localUser?.id) return localUser;
  }

  const res = await fetch(`${supaUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
    },
  });
  if (!res.ok) return null;
  const user = (await res.json()) as SupabaseAuthUser;
  return user?.id ? user : null;
}

async function verifySupabaseJwt(
  request: Request,
  supaUrl: string,
  anonKey: string,
  jwksUrl?: string
): Promise<SupabaseAuthUser | null> {
  const auth = request.headers.get('Authorization') || '';
  const bearerMatch = auth.match(/^Bearer\s+(.+)$/i);
  const bearerToken = bearerMatch?.[1]?.trim() || '';
  const cookieToken = extractCookie(request, 'examstore_session') || '';
  const candidates = Array.from(new Set([bearerToken, cookieToken].filter(Boolean)));
  for (const jwt of candidates) {
    const user = await verifySingleSupabaseJwt(jwt, supaUrl, anonKey, jwksUrl);
    if (user?.id) return user;
  }
  return null;
}

async function verifyOrRefreshEdgeSession(
  request: Request,
  cfg: ReturnType<typeof resolveSupabaseConfig>
): Promise<{
  authUser: SupabaseAuthUser | null;
  refreshedToken?: string;
  refreshedCookies?: string[];
}> {
  const directUser = await verifySupabaseJwt(request, cfg.url, cfg.anonKey, cfg.jwksUrl);
  if (directUser) {
    return { authUser: directUser };
  }
  const refreshTok = extractCookie(request, 'examstore_refresh');
  if (!refreshTok) {
    return { authUser: null };
  }
  const refreshRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: refreshTok }),
  }).catch(() => null);
  if (!refreshRes?.ok) {
    return { authUser: null };
  }
  const data = (await refreshRes.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    user?: SupabaseAuthUser;
  };
  if (!data.access_token || !data.user?.id) {
    return { authUser: null };
  }
  return {
    authUser: data.user,
    refreshedToken: data.access_token,
    refreshedCookies: buildSessionCookies(request, data.access_token, data.refresh_token || refreshTok),
  };
}

async function supaRest<T>(
  supaUrl: string,
  serviceKey: string,
  pathAndQuery: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const res = await fetch(`${supaUrl}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let parsed: T | null = null;
  try {
    parsed = text ? (JSON.parse(text) as T) : null;
  } catch {
    parsed = null;
  }
  return { ok: res.ok, status: res.status, data: parsed };
}

async function writeAuditEdge(
  cfg: { url: string; serviceKey: string },
  actor: { id?: string | null; email: string },
  action: string,
  targetType: string,
  targetId: string,
  details: string
) {
  await supaRest(cfg.url, cfg.serviceKey, 'audit_logs', {
    method: 'POST',
    body: JSON.stringify({
      actor_id: asUuidOrNull(actor.id),
      actor_email: actor.email || 'system',
      action,
      target_type: targetType,
      target_id: String(targetId || '').slice(0, 120),
      details: String(details || '').slice(0, 500),
    }),
  }).catch(() => null);
}

let edgeBucketsEnsured = false;

async function ensureEdgeStorageBuckets(cfg: { url: string; serviceKey: string }): Promise<boolean> {
  if (edgeBucketsEnsured) return true;
  try {
    const listRes = await fetch(`${cfg.url}/storage/v1/bucket`, {
      method: 'GET',
      headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
    });
    if (!listRes.ok) return false;
    const list = (await listRes.json().catch(() => [])) as Array<{ id?: string; name?: string }>;
    const existing = new Set(Array.isArray(list) ? list.map((b) => String(b.id || b.name || '')) : []);
    for (const bucketId of ['teacher-ids', 'exam-assets'] as const) {
      if (!existing.has(bucketId)) {
        await fetch(`${cfg.url}/storage/v1/bucket`, {
          method: 'POST',
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id: bucketId,
            name: bucketId,
            public: false,
            file_size_limit: 5 * 1024 * 1024,
            allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp'],
          }),
        });
      }
    }
    edgeBucketsEnsured = true;
    return true;
  } catch {
    return false;
  }
}

// ==================== ROW MAPPERS (Postgres snake_case -> Frontend camelCase) ====================

function mapPlanRow(p: Record<string, unknown>) {
  return {
    id: String(p.id || ''),
    nameAr: String(p.name_ar ?? p.nameAr ?? ''),
    nameEn: String(p.name_en ?? p.nameEn ?? ''),
    descriptionAr: String(p.description_ar ?? p.descriptionAr ?? ''),
    descriptionEn: String(p.description_en ?? p.descriptionEn ?? ''),
    priceMonthly: Number(p.price_monthly ?? p.priceMonthly ?? 0),
    currency: String(p.currency ?? 'USD'),
    maxExams: Number(p.max_exams ?? p.maxExams ?? 10),
    maxQuestions: Number(p.max_questions ?? p.maxQuestions ?? 150),
    maxQuestionBanks: Number(p.max_question_banks ?? p.maxQuestionBanks ?? 10),
    maxVersionsPerExam: Number(p.max_versions_per_exam ?? p.maxVersionsPerExam ?? 4),
    allowDocxExport: Boolean(p.allow_docx_export ?? p.allowDocxExport ?? true),
    allowCustomWatermark: Boolean(p.allow_custom_watermark ?? p.allowCustomWatermark ?? true),
    isActive: Boolean(p.is_active ?? p.isActive ?? true),
  };
}

function mapLibraryRow(l: Record<string, unknown>) {
  return {
    id: String(l.id || ''),
    slug: String(l.slug || ''),
    nameAr: String(l.name_ar ?? l.nameAr ?? ''),
    nameEn: String(l.name_en ?? l.nameEn ?? ''),
    taglineAr: String(l.tagline_ar ?? l.taglineAr ?? ''),
    taglineEn: String(l.tagline_en ?? l.taglineEn ?? ''),
    usageGuideAr: String(l.usage_guide_ar ?? l.usageGuideAr ?? ''),
    usageGuideEn: String(l.usage_guide_en ?? l.usageGuideEn ?? ''),
    category: (l.category as string) ?? 'math',
    targetAudienceAr: String(l.target_audience_ar ?? l.targetAudienceAr ?? ''),
    targetAudienceEn: String(l.target_audience_en ?? l.targetAudienceEn ?? ''),
    iconName: String(l.icon_name ?? l.iconName ?? 'Compass'),
    isAvailable: Boolean(l.is_available ?? l.isAvailable ?? false),
    isFree: Boolean(l.is_free ?? l.isFree ?? true),
    priceMonthly: Number(l.price_monthly ?? l.priceMonthly ?? 0),
    version: String(l.version ?? '1.0.0'),
    featuresAr: Array.isArray(l.features_ar) ? l.features_ar : [],
    featuresEn: Array.isArray(l.features_en) ? l.features_en : [],
  };
}

let edgeLibsSyncedAt = 0;

/**
 * Ensures Cloudflare/Supabase always exposes the full canonical Exam Store libraries catalog
 * (matching local server/db.ts exactly), auto-inserting missing libraries and upgrading
 * legacy beta rows (e.g. chemistry_organic v0.8.0-beta) without overwriting valid admin overrides.
 */
async function syncAndMergeAddonLibraries(
  cfg: { url: string; serviceKey: string },
  rawRows: unknown
) {
  const existingRows = Array.isArray(rawRows) ? (rawRows as Array<Record<string, unknown>>) : [];
  const mappedExisting = existingRows.map(mapLibraryRow).filter((l) => l.slug !== 'algebra_calculus');
  const existingBySlug = new Map(mappedExisting.map((l) => [l.slug, l]));
  const canonical = getCanonicalAddonLibraries();
  const rowsToUpsert: Array<Record<string, unknown>> = [];
  const merged = [];

  for (const seed of canonical) {
    const found = existingBySlug.get(seed.slug);
    const hasLegacyStudioText =
      Boolean(found) &&
      /استوديو|ستوديو|\bstudio\b/i.test(
        `${found?.nameAr || ''} ${found?.taglineAr || ''} ${found?.nameEn || ''} ${found?.taglineEn || ''}`
      );
    const isStaleChem =
      seed.slug === 'chemistry_organic' &&
      found &&
      (found.version !== seed.version || !found.isAvailable);
    const isStaleCore =
      found &&
      (found.featuresAr.length === 0 ||
        found.featuresEn.length === 0 ||
        found.version !== seed.version ||
        hasLegacyStudioText);

    if (!found) {
      merged.push(seed);
      rowsToUpsert.push(addonLibraryToSupabaseRow(seed));
    } else if (isStaleChem || isStaleCore) {
      const upgraded = {
        ...seed,
        id: found.id || seed.id,
        isAvailable:
          seed.slug === 'chemistry_organic' || seed.slug === 'algebra_studio' || seed.slug === 'booklets_studio'
            ? true
            : found.isAvailable,
      };
      merged.push(upgraded);
      rowsToUpsert.push(addonLibraryToSupabaseRow(upgraded));
    } else {
      merged.push(found);
    }
    existingBySlug.delete(seed.slug);
  }

  // Keep any additional custom libraries created by platform admin
  for (const extra of existingBySlug.values()) {
    merged.push(extra);
  }

  const now = Date.now();
  if (rowsToUpsert.length > 0 && now - edgeLibsSyncedAt > 15_000) {
    edgeLibsSyncedAt = now;
    try {
      await supaRest(cfg.url, cfg.serviceKey, 'addon_libraries?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(rowsToUpsert),
      });
    } catch {
      // Non-fatal: still return merged canonical catalog to the client
    }
  }

  return merged;
}

function buildDefaultTemplateFallback(title: string, subject: string, gradeLevel: string, durationMinutes: number, totalMarks: number, language: 'ar' | 'en', institution = '', teacherName = '') {
  const isEn = language === 'en';
  return {
    institutionName: institution || (isEn ? 'Academic Institution' : 'المؤسسة التعليمية'),
    examTitle: title || (isEn ? 'Official Examination' : 'امتحان رسمي'),
    confidentialityLabel: isEn ? 'CONFIDENTIAL' : 'سري للغاية',
    headerLayout: 'three_column',
    headerAccentTone: 'classic_ink',
    headerBoxes: [
      { id: 'hb1', label: isEn ? 'Subject' : 'المادة', value: subject || (isEn ? 'General' : 'المادة الدراسية'), position: 'right' },
      { id: 'hb2', label: isEn ? 'Grade' : 'الصف / الفرقة', value: gradeLevel || (isEn ? 'Grade 10' : 'الفرقة الأولى'), position: 'center' },
      { id: 'hb3', label: isEn ? 'Duration' : 'الزمن', value: isEn ? `${durationMinutes} min` : `${durationMinutes} دقيقة`, position: 'left' },
      { id: 'hb4', label: isEn ? 'Total Marks' : 'الدرجة الكلية', value: String(totalMarks), position: 'left' },
      ...(teacherName ? [{ id: 'hb5', label: isEn ? 'Examiner' : 'واضع الامتحان', value: teacherName, position: 'right' }] : []),
    ],
    showInstitutionName: true,
    showExamTitle: true,
    showConfidentialityLabel: true,
    showVersionBadge: true,
    showStudentBlock: true,
    studentFields: [
      { id: 'sf1', label: isEn ? 'Student Name' : 'اسم الطالب', fieldType: 'dots', width: 'half' },
      { id: 'sf2', label: isEn ? 'Seat No.' : 'رقم الجلوس', fieldType: 'boxes', width: 'third', boxCount: 6 },
      { id: 'sf3', label: isEn ? 'Class / Section' : 'الشعبة / الفصل', fieldType: 'dots', width: 'third' },
    ],
    showInstructions: true,
    instructionsHtml: isEn
      ? '<p>Answer all questions carefully. Write clearly inside the designated spaces.</p>'
      : '<p>أجب عن جميع الأسئلة الآتية مع مراعاة الدقة والوضوح.</p>',
    borderStyle: 'double_classic',
    pageNumberStyle: 'page_x_of_y',
    questionDistribution: 'auto_smart',
    questionNumberStyle: 'numeric',
    sectionDividerStyle: 'underline',
    pageMarginMm: 'normal',
    geometryPrintSize: 'medium',
    defaultQuestionImageSize: 'medium',
    defaultOptionImageSize: 'medium',
    fontFamily: isEn ? 'times' : 'cairo',
    fontSizePt: 11.5,
    layoutColumns: 1,
    answerLinesMode: 'per_question',
    paperGradingMode: 'in_paper',
    showWatermark: false,
    watermarkText: '',
    showQrCode: true,
    showBarcode: true,
    footerRight: isEn ? 'Exam Committee' : 'لجنة الامتحانات',
    footerCenter: isEn ? 'Best Wishes' : 'مع أطيب التمنيات بالتوفيق',
    footerLeft: isEn ? 'Examiner Signature' : 'توقيع المصحح',
    showFooterSignaturesOnLastPageOnly: true,
  };
}

function mapExamRow(row: Record<string, unknown>, questionCount?: number, versionCount?: number) {
  const language = row.language === 'en' ? 'en' : 'ar';
  const sections = Array.isArray(row.sections) && row.sections.length > 0
    ? row.sections
    : [{ id: 'sec_1', title: language === 'en' ? 'Section 1: Core Questions' : 'القسم الأول: الأسئلة الأساسية', orderIndex: 0 }];
  const tplRaw = row.template_config && typeof row.template_config === 'object' ? (row.template_config as Record<string, unknown>) : {};
  const template = Object.keys(tplRaw).length > 0
    ? tplRaw
    : buildDefaultTemplateFallback(
        String(row.title || ''),
        String(row.subject || ''),
        String(row.grade_level || ''),
        Number(row.duration_minutes || 90),
        Number(row.total_marks || 50),
        language
      );
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    title: String(row.title || ''),
    subject: String(row.subject || ''),
    gradeLevel: String(row.grade_level ?? row.gradeLevel ?? ''),
    durationMinutes: Number(row.duration_minutes ?? row.durationMinutes ?? 90),
    totalMarks: Number(row.total_marks ?? row.totalMarks ?? 50),
    language,
    description: row.description ? String(row.description) : undefined,
    folderColor: String(row.folder_color ?? row.folderColor ?? '#1d4ed8'),
    sections,
    template,
    isLocked: Boolean(row.is_locked ?? row.isLocked ?? false),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
    ...(typeof questionCount === 'number' ? { questionCount } : {}),
    ...(typeof versionCount === 'number' ? { versionCount } : {}),
  };
}

function mapBankRow(row: Record<string, unknown>, extra?: { questionCount?: number; mediaCount?: number; easyCount?: number; mediumCount?: number; hardCount?: number }) {
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    title: String(row.title || ''),
    subject: String(row.subject || ''),
    gradeLevel: String(row.grade_level ?? ''),
    institution: row.institution ? String(row.institution) : undefined,
    chapter: row.chapter ? String(row.chapter) : undefined,
    description: row.description ? String(row.description) : undefined,
    language: (row.language === 'en' ? 'en' : 'ar') as 'ar' | 'en',
    bankColor: String(row.bank_color ?? '#1d4ed8'),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
    ...(extra || {}),
  };
}

function buildQuestionPayload(body: Record<string, unknown>, existingPayload?: Record<string, unknown>): Record<string, unknown> {
  const prev = existingPayload && typeof existingPayload === 'object' ? existingPayload : {};
  const next: Record<string, unknown> = { ...prev };
  const keys = [
    'options',
    'lockOptionOrder',
    'correctBoolean',
    'matchingPairs',
    'orderingItems',
    'classificationItems',
    'wordBankWords',
    'calloutCount',
    'subQuestions',
    'tableData',
    'imageScalePct',
    'imagePlacement',
    'geometryScalePct',
    'physicsScalePct',
    'chemistryScalePct',
    'accentColor',
    'stemBgColor',
    'stemTextColor',
  ];
  for (const k of keys) {
    if (body[k] !== undefined) {
      next[k] = body[k];
    }
  }
  return next;
}

function mapQuestionRow(row: Record<string, unknown>) {
  const payload = row.payload && typeof row.payload === 'object' ? (row.payload as Record<string, unknown>) : {};
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    examId: row.exam_id ? String(row.exam_id) : undefined,
    bankId: row.bank_id ? String(row.bank_id) : undefined,
    sectionId: row.section_id ? String(row.section_id) : undefined,
    orderIndex: Number(row.order_index ?? 0),
    sourceBankQuestionId: row.source_bank_question_id ? String(row.source_bank_question_id) : undefined,
    type: String(row.type || 'mcq_single'),
    stemHtml: String(row.stem_html ?? ''),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    imageSize: row.image_size ? String(row.image_size) : undefined,
    imageScalePct: payload.imageScalePct !== undefined ? Number(payload.imageScalePct) : undefined,
    imagePlacement: payload.imagePlacement ? String(payload.imagePlacement) : undefined,
    geometryShapeId: row.geometry_shape_id ? String(row.geometry_shape_id) : undefined,
    geometryPlacement: row.geometry_placement ? String(row.geometry_placement) : undefined,
    geometryScalePct: payload.geometryScalePct !== undefined ? Number(payload.geometryScalePct) : undefined,
    geometryScene: row.geometry_scene ?? undefined,
    physicsShapeId: row.physics_shape_id ? String(row.physics_shape_id) : undefined,
    physicsPlacement: row.physics_placement ? String(row.physics_placement) : undefined,
    physicsScalePct: payload.physicsScalePct !== undefined ? Number(payload.physicsScalePct) : undefined,
    physicsScene: row.physics_scene ?? undefined,
    chemistryShapeId: row.chemistry_shape_id ? String(row.chemistry_shape_id) : undefined,
    chemistryPlacement: row.chemistry_placement ? String(row.chemistry_placement) : undefined,
    chemistryScalePct: payload.chemistryScalePct !== undefined ? Number(payload.chemistryScalePct) : undefined,
    chemistryScene: row.chemistry_scene ?? undefined,
    algebraShapeId: row.algebra_shape_id ? String(row.algebra_shape_id) : undefined,
    algebraPlacement: row.algebra_placement ? String(row.algebra_placement) : undefined,
    algebraScalePct: row.algebra_scale_pct !== undefined ? Number(row.algebra_scale_pct) : undefined,
    algebraScene: row.algebra_scene ?? undefined,
    marks: Number(row.marks ?? 1),
    difficulty: (row.difficulty as string) || 'medium',
    bloomLevel: String(row.bloom_level ?? 'understand'),
    subject: String(row.subject ?? ''),
    gradeLevel: String(row.grade_level ?? ''),
    language: row.language === 'en' ? 'en' : 'ar',
    tags: Array.isArray(row.tags) ? row.tags : [],
    learningObjective: row.learning_objective ? String(row.learning_objective) : undefined,
    options: Array.isArray(payload.options) ? payload.options : undefined,
    lockOptionOrder: typeof payload.lockOptionOrder === 'boolean' ? payload.lockOptionOrder : undefined,
    correctBoolean: typeof payload.correctBoolean === 'boolean' ? payload.correctBoolean : undefined,
    matchingPairs: Array.isArray(payload.matchingPairs) ? payload.matchingPairs : undefined,
    orderingItems: Array.isArray(payload.orderingItems) ? payload.orderingItems : undefined,
    classificationItems: Array.isArray(payload.classificationItems) ? payload.classificationItems : undefined,
    wordBankWords: Array.isArray(payload.wordBankWords) ? payload.wordBankWords : undefined,
    calloutCount: payload.calloutCount !== undefined ? Number(payload.calloutCount) : undefined,
    subQuestions: Array.isArray(payload.subQuestions) ? payload.subQuestions : undefined,
    tableData: payload.tableData ?? undefined,
    modelAnswerHtml: String(row.model_answer_html ?? ''),
    rubricHtml: row.rubric_html ? String(row.rubric_html) : undefined,
    answerSpaceLines: row.answer_space_lines !== undefined ? Number(row.answer_space_lines) : undefined,
    drawingBoxHeightMm: row.drawing_box_height_mm !== undefined ? Number(row.drawing_box_height_mm) : undefined,
    accentColor: payload.accentColor ? String(payload.accentColor) : undefined,
    stemBgColor: payload.stemBgColor ? String(payload.stemBgColor) : undefined,
    stemTextColor: payload.stemTextColor ? String(payload.stemTextColor) : undefined,
    forceNewPageBefore: Boolean(row.force_new_page_before),
    isolateOnOwnPage: Boolean(row.isolate_on_own_page),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

function mapVersionRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    examId: String(row.exam_id),
    teacherId: String(row.teacher_id),
    versionLabel: String(row.version_label || ''),
    seed: Number(row.seed || 1),
    integrityHash: row.integrity_hash ? String(row.integrity_hash) : undefined,
    strategy: String(row.strategy || 'hybrid'),
    questions: Array.isArray(row.questions_snapshot) ? row.questions_snapshot : [],
    answerKey: Array.isArray(row.answer_key) ? row.answer_key : [],
    totalMarks: Number(row.total_marks || 0),
    difficultyBreakdown: row.difficulty_breakdown || { easy: 0, medium: 0, hard: 0 },
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapExportRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    examId: String(row.exam_id),
    teacherId: String(row.teacher_id),
    title: String(row.title || ''),
    versionLabel: String(row.version_label || ''),
    exportFormat: String(row.export_format || 'pdf'),
    templateName: String(row.template_name || ''),
    templateSnapshot: row.template_snapshot || {},
    examLanguage: row.exam_language === 'en' ? 'en' : 'ar',
    durationMinutes: Number(row.duration_minutes || 90),
    totalMarks: Number(row.total_marks || 50),
    sections: Array.isArray(row.sections) ? row.sections : [],
    questions: Array.isArray(row.questions) ? row.questions : [],
    answerKey: Array.isArray(row.answer_key) ? row.answer_key : undefined,
    seed: row.seed !== null && row.seed !== undefined ? Number(row.seed) : undefined,
    integrityDigest: String(row.integrity_digest || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapShapeRow(row: Record<string, unknown>, hasDomain = false) {
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    title: String(row.title || ''),
    ...(hasDomain ? { domain: String(row.domain || '') } : {}),
    gradeBand: String(row.grade_band || 'secondary'),
    category: row.category ? String(row.category) : undefined,
    presetKey: row.preset_key ? String(row.preset_key) : undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    scene: row.scene || {},
    previewPngUrl: row.preview_png_url ? String(row.preview_png_url) : undefined,
    previewImageUrl: row.preview_image_url ? String(row.preview_image_url) : undefined,
    linkedQuestionId: row.linked_question_id ? String(row.linked_question_id) : undefined,
    linkedExamId: row.linked_exam_id ? String(row.linked_exam_id) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

function mapCustomTemplateRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    name: String(row.name || ''),
    description: row.description ? String(row.description) : undefined,
    language: row.language === 'en' ? 'en' : 'ar',
    template: row.template || {},
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

function mapSubmissionRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    teacherId: String(row.teacher_id),
    examId: String(row.exam_id),
    versionId: String(row.version_id),
    versionLabel: String(row.version_label || ''),
    studentName: String(row.student_name || ''),
    studentSeatNo: row.seat_number ? String(row.seat_number) : undefined,
    answers: row.answers || {},
    itemResults: Array.isArray(row.item_results) ? row.item_results : [],
    objectiveScore: Number(row.earned_marks ?? 0),
    objectiveMax: Number(row.objective_total_marks ?? 0),
    manualEssayScore: Number(row.manual_essay_score ?? 0),
    manualEssayMax: Number(row.manual_essay_max ?? 0),
    totalScore: Number(row.total_score ?? 0),
    totalMax: Number(row.total_max ?? 0),
    percentage: Number(row.percentage ?? 0),
    gradedByMode: row.graded_by_mode === 'quick_tap' ? 'quick_tap' : 'omr_scan',
    flaggedReviewCount: Number(row.flagged_review_count ?? 0),
    essayStatus: String(row.essay_status || 'not_applicable'),
    gradedAt: String(row.graded_at || row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.graded_at || new Date().toISOString()),
  };
}

function mapPurchaseRow(row: Record<string, unknown>, teacherLookup?: Map<string, { fullName: string; email: string }>) {
  const tid = String(row.teacher_id || '');
  const t = teacherLookup?.get(tid);
  return {
    id: String(row.id),
    teacherId: tid,
    teacherName: String(row.teacher_name || t?.fullName || ''),
    teacherEmail: String(row.teacher_email || t?.email || ''),
    planId: String(row.plan_id || ''),
    planName: String(row.plan_name || ''),
    amount: Number(row.amount || 0),
    currency: String(row.currency || 'USD'),
    paymentMethod: String(row.payment_method || ''),
    status: String(row.status || 'paid'),
    isMockCheckout: Boolean(row.is_mock_checkout ?? false),
    invoiceNumber: String(row.invoice_number || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapAuditRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    actorId: row.actor_id ? String(row.actor_id) : '',
    actorEmail: String(row.actor_email || ''),
    action: String(row.action || ''),
    targetType: String(row.target_type || ''),
    targetId: String(row.target_id || ''),
    details: String(row.details || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapBanRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    deviceId: String(row.device_id || ''),
    ipAddress: String(row.ip_address || ''),
    userAgent: String(row.user_agent || ''),
    reason: String(row.reason || ''),
    triggerCategory: String(row.trigger_category || ''),
    threatScore: Number(row.threat_score || 100),
    bannedBy: String(row.banned_by || 'admin'),
    expiresAt: row.expires_at ? String(row.expires_at) : null,
    blockedAttemptsCount: Number(row.blocked_attempts_count || 0),
    createdAt: String(row.created_at || new Date().toISOString()),
    lastSeenAt: String(row.last_seen_at || row.created_at || new Date().toISOString()),
  };
}

function mapThreatRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    deviceId: String(row.device_id || ''),
    ipAddress: String(row.ip_address || ''),
    userAgent: String(row.user_agent || ''),
    actorEmail: row.actor_email ? String(row.actor_email) : undefined,
    category: String(row.category || ''),
    severity: String(row.severity || 'medium'),
    pointsAdded: Number(row.points_added || 0),
    cumulativeScore: Number(row.cumulative_score || 0),
    path: String(row.path || ''),
    method: String(row.method || 'GET'),
    details: String(row.details || ''),
    actionTaken: String(row.action_taken || 'logged'),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function buildUserProfile(profile: ProfileRow, teacher: TeacherRow | null, authUser?: SupabaseAuthUser) {
  return {
    id: profile.id,
    role: profile.role,
    fullName: profile.full_name,
    email: profile.email,
    phone: profile.phone || '',
    institution: teacher?.institution || (profile.role === 'admin' ? 'Exam Store Administration' : ''),
    specialization: teacher?.specialization || (profile.role === 'admin' ? 'Platform Administration' : ''),
    preferredLanguage: profile.preferred_language || 'ar',
    status: profile.role === 'admin' ? 'approved' : teacher?.status || 'pending',
    statusReason: teacher?.status_reason || undefined,
    idImageUrl: teacher?.id_image_url || undefined,
    avatarUrl: profile.avatar_url || teacher?.id_image_url || undefined,
    planId: teacher?.plan_id || (profile.role === 'admin' ? 'plan_inst' : 'plan_free'),
    subscriptionStatus: teacher?.subscription_status || 'active',
    examCredits: Number(teacher?.exam_credits || 0),
    adminNotes: teacher?.admin_notes || undefined,
    installedLibraries: Array.isArray(teacher?.installed_libraries) ? teacher!.installed_libraries : [],
    preferences: teacher?.preferences || undefined,
    emailVerified: Boolean(teacher?.email_verified || authUser?.email_confirmed_at),
    emailVerifiedAt: teacher?.email_verified_at || authUser?.email_confirmed_at || undefined,
    lastLoginAt: profile.last_login_at || undefined,
    createdAt: profile.created_at || new Date().toISOString(),
  };
}

async function fetchFullUserContext(supaUrl: string, serviceKey: string, userId: string) {
  const [profRes, tchRes] = await Promise.all([
    supaRest<ProfileRow[]>(supaUrl, serviceKey, `profiles?id=eq.${encodeURIComponent(userId)}&select=*&limit=1`),
    supaRest<TeacherRow[]>(supaUrl, serviceKey, `teachers?id=eq.${encodeURIComponent(userId)}&select=*&limit=1`),
  ]);
  const profile = Array.isArray(profRes.data) ? profRes.data[0] || null : null;
  const teacher = Array.isArray(tchRes.data) ? tchRes.data[0] || null : null;
  return { profile, teacher };
}

async function sendEdgeNotificationEmail(
  env: Env,
  params: { to: string; subject: string; html: string; text: string }
): Promise<boolean> {
  const from = (env.MAIL_FROM || 'Exam Store <no-reply@examstore.app>').trim();
  const resend = (env.RESEND_API_KEY || '').trim();
  const brevo = (env.BREVO_API_KEY || '').trim();
  if (resend) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resend}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [params.to], subject: params.subject, html: params.html, text: params.text }),
    });
    return r.ok;
  }
  if (brevo) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': brevo, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Exam Store', email: from.replace(/^.*<([^>]+)>$/, '$1') },
        to: [{ email: params.to }],
        subject: params.subject,
        htmlContent: params.html,
        textContent: params.text,
      }),
    });
    return r.ok;
  }
  return false;
}

export const onRequest = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const cfg = resolveSupabaseConfig(env);

  if (path === '/api/health') {
    return jsonResponse({
      ok: true,
      runtime: 'cloudflare-workers',
      supabaseConfigured: cfg.configured,
      hasUrl: cfg.hasUrl,
      urlValid: cfg.urlValid,
      hasServiceKey: cfg.hasServiceKey,
      hasAnonKey: cfg.hasAnonKey,
      hasSessionSecret: cfg.hasSessionSecret,
    });
  }

  // Strict CSRF Origin Guard on state-changing requests
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const origin = request.headers.get('Origin');
    if (origin === 'null') {
      return jsonResponse({ error: 'Null origin rejected.' }, 403);
    }
    const allowedOrigin = (env.APP_ORIGIN || env.APP_URL || '').trim();
    if (origin && origin !== url.origin && (!allowedOrigin || origin !== allowedOrigin)) {
      return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
    }
  }

  if (!cfg.configured) {
    const missing: string[] = [];
    if (!cfg.hasUrl || !cfg.urlValid) missing.push('SUPABASE_URL');
    if (!cfg.hasServiceKey) missing.push('SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)');
    return jsonResponse(
      {
        error: `Cloudflare Worker Runtime is missing: ${missing.join(' & ')}. Add them under Worker Settings → Variables and Secrets (Runtime), not only Build Variables.`,
        runtime: 'cloudflare-workers',
        configured: false,
        missing,
        hasUrl: cfg.hasUrl,
        urlValid: cfg.urlValid,
        hasServiceKey: cfg.hasServiceKey,
      },
      503
    );
  }

  // ==================== PUBLIC & SESSION ROUTES ====================
  if (path === '/api/public/bootstrap' && method === 'GET') {
    const [plansRes, libsRes, settingsRes, adminsRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'plans?select=*&order=price_monthly.asc'),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*&order=price_monthly.asc'),
      supaRest<Array<{ key: string; value: Record<string, unknown> }>>(
        cfg.url,
        cfg.serviceKey,
        'settings?key=in.(platform,platform_settings)&select=key,value&limit=1'
      ),
      supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'profiles?role=eq.admin&select=id&limit=1'),
    ]);
    const hasAdmin = Array.isArray(adminsRes.data) && adminsRes.data.length > 0;
    const libraries = await syncAndMergeAddonLibraries(cfg, libsRes.data);
    return jsonResponse({
      plans: Array.isArray(plansRes.data) ? plansRes.data.map(mapPlanRow).filter((p) => p.isActive) : [],
      libraries,
      settings: Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {},
      adminNeedsSetup: !hasAdmin,
      turnstileSiteKey: (env.VITE_TURNSTILE_SITE_KEY || '').trim(),
      emailDeliveryConfigured: Boolean(env.RESEND_API_KEY?.trim() || env.BREVO_API_KEY?.trim()),
    });
  }

  if (path === '/api/auth/session' && method === 'GET') {
    const sess = await verifyOrRefreshEdgeSession(request, cfg);
    if (!sess.authUser) {
      return jsonResponse({ authenticated: false, user: null });
    }
    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, sess.authUser.id);
    if (!profile) {
      return jsonResponse({ authenticated: false, user: null });
    }
    return jsonResponse(
      {
        authenticated: true,
        user: buildUserProfile(profile, teacher, sess.authUser),
        ...(sess.refreshedToken ? { token: sess.refreshedToken } : {}),
      },
      200,
      undefined,
      sess.refreshedCookies
    );
  }

  if (path === '/api/auth/challenge' && method === 'GET') {
    const rnd = new Uint8Array(2);
    crypto.getRandomValues(rnd);
    const a = 4 + (rnd[0] % 15);
    const b = 2 + (rnd[1] % 10);
    const expiresAt = Date.now() + 1000 * 60 * 15;
    const payloadStr = base64UrlEncode(TEXT_ENCODER.encode(JSON.stringify({ answer: String(a + b), expiresAt })));
    const sigBytes = await hmacSha256(cfg.secret, payloadStr);
    return jsonResponse({
      question: `${a} + ${b}`,
      token: `${payloadStr}.${base64UrlEncode(sigBytes)}`,
    });
  }

  if (path === '/api/auth/admin-setup' && method === 'POST') {
    const adminsRes = await supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'profiles?role=eq.admin&select=id&limit=1');
    if (Array.isArray(adminsRes.data) && adminsRes.data.length > 0) {
      return jsonResponse({ error: 'Admin account has already been configured.' }, 403);
    }
    const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string; fullName?: string };
    const email = cleanText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'يرجى إدخال بريد إلكتروني صحيح للإدارة.' }, 400);
    }
    if (!isNonDotComEmail(email)) {
      return jsonResponse(
        { error: 'لأسباب أمنية، لا يُسمح بنهاية .com لحساب الإدارة. استخدم نطاقاً مثل .academy أو .org أو .net.' },
        400
      );
    }
    if (!isStrongAdminPassword(password)) {
      return jsonResponse(
        { error: 'كلمة مرور الإدارة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' },
        400
      );
    }

    const createAuthRes = await fetch(`${cfg.url}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: cleanText(body.fullName, 140) || 'مدير النظام' },
      }),
    });
    const createdAuth = (await createAuthRes.json().catch(() => ({}))) as { id?: string; msg?: string };
    if (!createAuthRes.ok || !createdAuth.id) {
      return jsonResponse({ error: createdAuth.msg || 'تعذر تهيئة حساب الإدارة في Supabase Auth.' }, 409);
    }

    const adminId = createdAuth.id;
    const fullName = cleanText(body.fullName, 140) || 'مدير النظام';
    const profRes = await supaRest(cfg.url, cfg.serviceKey, 'profiles', {
      method: 'POST',
      body: JSON.stringify({
        id: adminId,
        role: 'admin',
        full_name: fullName,
        email,
        preferred_language: 'ar',
      }),
    });
    const adminRowRes = await supaRest(cfg.url, cfg.serviceKey, 'admin_users', {
      method: 'POST',
      body: JSON.stringify({
        id: adminId,
        must_change_password: false,
        permissions: { all: true },
      }),
    });
    if (!profRes.ok || !adminRowRes.ok) {
      await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(adminId)}`, {
        method: 'DELETE',
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
      }).catch(() => null);
      return jsonResponse({ error: 'تعذر حفظ سجل الإدارة في قاعدة البيانات.' }, 500);
    }

    const signInRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const signInData = (await signInRes.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      user?: SupabaseAuthUser;
    };
    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, adminId);
    await writeAuditEdge(cfg, { id: adminId, email }, 'ADMIN_CLAIMED', 'admin', adminId, 'First-run admin account configured.');

    const userObj = profile ? buildUserProfile(profile, teacher, signInData.user) : { id: adminId, email, role: 'admin', status: 'approved', fullName };
    return jsonResponse(
      { user: userObj, token: signInData.access_token || '' },
      200,
      undefined,
      signInData.access_token ? buildSessionCookies(request, signInData.access_token, signInData.refresh_token) : undefined
    );
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
    const email = cleanText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password || password.length > 128) {
      return jsonResponse({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان.' }, 400);
    }

    const tokenRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      user?: SupabaseAuthUser;
    };
    if (!tokenRes.ok || !tokenData.access_token || !tokenData.user?.id) {
      await writeAuditEdge(cfg, { email }, 'AUTH_LOGIN_FAILED', 'auth', email, 'Invalid credentials');
      return jsonResponse({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' }, 401);
    }

    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, tokenData.user.id);
    if (!profile) {
      return jsonResponse({ error: 'ملف الحساب غير مكتمل في قاعدة البيانات.' }, 404);
    }
    const isSandboxClosed =
      profile.role === 'teacher' &&
      teacher?.status === 'banned' &&
      Boolean((teacher.preferences as { isSandbox?: boolean } | undefined)?.isSandbox);
    if (isSandboxClosed) {
      await writeAuditEdge(cfg, { id: tokenData.user.id, email }, 'SANDBOX_LOGIN_BLOCKED', 'teacher', tokenData.user.id, 'Blocked login attempt on closed sandbox account.');
      return jsonResponse({ error: 'تم إغلاق هذا الحساب التجريبي المؤقت ولا يمكن تسجيل الدخول به حالياً.' }, 403);
    }
    await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(tokenData.user.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ last_login_at: new Date().toISOString() }),
    }).catch(() => null);

    const userProfile = buildUserProfile(profile, teacher, tokenData.user);
    return jsonResponse(
      { user: userProfile, token: tokenData.access_token },
      200,
      undefined,
      buildSessionCookies(request, tokenData.access_token, tokenData.refresh_token)
    );
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    return jsonResponse({ ok: true }, 200, undefined, buildSessionCookies(request, '', undefined, 0));
  }

  if (path === '/api/auth/request-reset' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = cleanText(body.email, 160).toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'يرجى إدخال بريد إلكتروني صحيح.' }, 400);
    }
    await fetch(`${cfg.url}/auth/v1/recover`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        ...(env.APP_URL ? { redirect_to: env.APP_URL.trim() } : {}),
      }),
    }).catch(() => null);
    return jsonResponse({
      ok: true,
      recoveryMode: 'email_link',
      emailDeliveryConfigured: true,
      message: 'إذا كان البريد مسجلاً لدينا، فقد تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.',
    });
  }

  if (path === '/api/auth/recover-link' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { accessToken?: string; newPassword?: string };
    const accessToken = typeof body.accessToken === 'string' ? body.accessToken.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!accessToken || accessToken.length < 20) {
      return jsonResponse({ error: 'رابط الاستعادة غير صالح أو منتهي الصلاحية.' }, 400);
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return jsonResponse({ error: 'كلمة المرور الجديدة يجب أن تكون بين 8 و128 حرفاً.' }, 400);
    }
    const userInfoRes = await fetch(`${cfg.url}/auth/v1/user`, {
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${accessToken}` },
    });
    const authData = (await userInfoRes.json().catch(() => ({}))) as { id?: string; email?: string };
    if (!userInfoRes.ok || !authData.id) {
      return jsonResponse({ error: 'انتهت صلاحية رابط الاستعادة. يرجى طلب رابط جديد.' }, 401);
    }
    const { profile } = await fetchFullUserContext(cfg.url, cfg.serviceKey, authData.id);
    if (profile?.role === 'admin' && !isStrongAdminPassword(newPassword)) {
      return jsonResponse(
        { error: 'كلمة مرور هذا الحساب يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' },
        400
      );
    }
    const updRes = await fetch(`${cfg.url}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: newPassword }),
    });
    if (!updRes.ok) {
      return jsonResponse({ error: 'تعذر تحديث كلمة المرور. يرجى طلب رابط استعادة جديد.' }, 400);
    }
    if (profile) {
      await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(authData.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ session_version: (profile.session_version || 1) + 1, updated_at: new Date().toISOString() }),
      }).catch(() => null);
      await writeAuditEdge(cfg, { id: authData.id, email: profile.email }, 'AUTH_PASSWORD_RESET', 'auth', authData.id, 'Password updated via recovery link.');
    }
    return jsonResponse({ ok: true, message: 'تم تعيين كلمة المرور الجديدة بنجاح. يمكنك تسجيل الدخول الآن.' });
  }

  if (path === '/api/auth/confirm-reset' && method === 'POST') {
    return jsonResponse(
      { error: 'في بيئة Supabase السحابية يرجى استخدام رابط استعادة كلمة المرور المرسل إلى بريدك الإلكتروني.' },
      400
    );
  }

  // ==================== UPLOADS (PRIVATE BUCKETS: teacher-ids & exam-assets) ====================
  if (path === '/api/uploads' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { dataUrl?: string; purpose?: string };
    const purpose = body.purpose === 'id' || body.purpose === 'logo' || body.purpose === 'question' ? body.purpose : 'question';
    const uploadSession = await verifyOrRefreshEdgeSession(request, cfg);
    const authUser = uploadSession.authUser;

    if (purpose !== 'id') {
      if (!authUser) return jsonResponse({ error: 'Authentication required to upload assets.' }, 401);
      const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
      if (!profile || (profile.role === 'teacher' && teacher?.status !== 'approved')) {
        return jsonResponse({ error: 'Approved account required to upload assets.' }, 403);
      }
    }

    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
    if (!dataUrl || dataUrl.length > 7_200_000) {
      return jsonResponse({ error: 'Missing or oversized image payload.' }, 400);
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return jsonResponse({ error: 'Unsupported format. Allowed: PNG, JPEG, WEBP.' }, 400);
    }
    const bytes = base64ToBytes(match[2]);
    if (bytes.length > 5 * 1024 * 1024) {
      return jsonResponse({ error: 'Image size exceeds 5 MB limit.' }, 413);
    }
    const checked = detectImageTypeAndSafety(bytes);
    if (!checked) {
      return jsonResponse({ error: 'Image binary verification failed.' }, 400);
    }

    await ensureEdgeStorageBuckets(cfg);

    const prefix = purpose === 'id' ? 'id' : purpose === 'logo' ? 'logo' : 'img';
    const randHex = Array.from(crypto.getRandomValues(new Uint8Array(6)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const filename = `${prefix}_${Date.now()}_${randHex}.${checked.ext}`;
    const bucket = purpose === 'id' ? 'teacher-ids' : 'exam-assets';
    const folder = authUser?.id || 'pending_reg';
    const objectKey = `${folder}/${filename}`;

    const uploadRes = await fetch(`${cfg.url}/storage/v1/object/${bucket}/${objectKey}`, {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': checked.mime,
        'x-upsert': 'true',
      },
      body: bytes.slice().buffer,
    });
    if (!uploadRes.ok) {
      return jsonResponse({ error: 'Failed to store uploaded file in cloud storage.' }, 502);
    }
    return jsonResponse(
      { url: `/api/uploads/${filename}` },
      200,
      uploadSession.refreshedToken ? { 'X-Refreshed-Token': uploadSession.refreshedToken } : undefined,
      uploadSession.refreshedCookies
    );
  }

  const uploadGetMatch = path.match(/^\/api\/uploads\/([a-zA-Z0-9._-]+)$/);
  if (uploadGetMatch && method === 'GET') {
    const filename = uploadGetMatch[1];
    const uploadSession = await verifyOrRefreshEdgeSession(request, cfg);
    const authUser = uploadSession.authUser;
    if (!authUser) {
      return jsonResponse({ error: 'Authentication required.' }, 401);
    }
    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
    if (!profile) return jsonResponse({ error: 'Profile not found.' }, 404);
    if (profile.role !== 'admin' && (teacher?.status === 'banned' || teacher?.status === 'rejected')) {
      return jsonResponse({ error: 'Account restricted.' }, 403);
    }

    const isId = filename.startsWith('id_');
    const bucket = isId ? 'teacher-ids' : 'exam-assets';
    const expectedUrl = `/api/uploads/${filename}`;
    if (isId && profile.role !== 'admin' && teacher?.id_image_url !== expectedUrl) {
      return jsonResponse({ error: 'Restricted identity document.' }, 403);
    }
    if (!isId && profile.role !== 'admin' && teacher?.status !== 'approved') {
      return jsonResponse({ error: 'Approved account required.' }, 403);
    }

    const candidateKeys = profile.role === 'admin' && isId
      ? [`pending_reg/${filename}`, `${authUser.id}/${filename}`]
      : [`${authUser.id}/${filename}`, `pending_reg/${filename}`];

    if (profile.role === 'admin' && isId) {
      const ownerRes = await supaRest<Array<{ id: string }>>(
        cfg.url,
        cfg.serviceKey,
        `teachers?id_image_url=eq.${encodeURIComponent(expectedUrl)}&select=id&limit=1`
      );
      const ownerId = Array.isArray(ownerRes.data) && ownerRes.data[0]?.id;
      if (ownerId) candidateKeys.unshift(`${ownerId}/${filename}`);
    }

    for (const key of candidateKeys) {
      const objRes = await fetch(`${cfg.url}/storage/v1/object/${bucket}/${key}`, {
        method: 'GET',
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
      });
      if (objRes.ok) {
        const imgHeaders = new Headers({
          'Content-Type': objRes.headers.get('content-type') || 'image/png',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'; sandbox",
        });
        if (uploadSession.refreshedToken) {
          imgHeaders.set('X-Refreshed-Token', uploadSession.refreshedToken);
        }
        if (uploadSession.refreshedCookies?.length) {
          for (const c of uploadSession.refreshedCookies) {
            imgHeaders.append('Set-Cookie', c);
          }
        }
        return new Response(objRes.body, {
          status: 200,
          headers: imgHeaders,
        });
      }
    }
    return jsonResponse({ error: 'File not found.' }, 404);
  }

  // ==================== REGISTRATION (OPEN) ====================
  if (path === '/api/auth/register' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, string>;
    if (!validateQuadrupleArabicName(body.fullName || '')) {
      return jsonResponse({ error: 'يرجى إدخال الاسم رباعياً باللغة العربية بشكل صحيح (4 أسماء عربية).' }, 400);
    }
    if (!body.phone || !/^[0-9+\-\s]{8,20}$/.test(body.phone.trim())) {
      return jsonResponse({ error: 'يرجى إدخال رقم هاتف صحيح.' }, 400);
    }
    const email = cleanText(body.email, 160).toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'يرجى إدخال بريد إلكتروني صحيح.' }, 400);
    }
    if (!body.password || body.password.length < 8 || body.password.length > 128 || body.password !== body.confirmPassword) {
      return jsonResponse({ error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل ومتطابقة مع التأكيد.' }, 400);
    }

    const turnstileOk = await verifyTurnstileEdge(env.TURNSTILE_SECRET_KEY, body.turnstileToken);
    if (!turnstileOk) {
      return jsonResponse({ error: 'فشل التحقق الأمني التلقائي. أعد المحاولة.' }, 400);
    }

    const chParts = String(body.challengeToken || '').split('.');
    if (chParts.length !== 2) {
      return jsonResponse({ error: 'رمز التحقق البشري غير صالح.' }, 400);
    }
    const expectedSig = base64UrlEncode(await hmacSha256(cfg.secret, chParts[0]));
    if (!timingSafeEqualStr(chParts[1], expectedSig)) {
      return jsonResponse({ error: 'فشل توقيع التحقق البشري.' }, 400);
    }
    const chParsed = JSON.parse(TEXT_DECODER.decode(base64UrlDecode(chParts[0]))) as { answer?: string; expiresAt?: number };
    if (!chParsed.expiresAt || chParsed.expiresAt < Date.now() || chParsed.answer !== String(body.challengeAnswer || '').trim()) {
      return jsonResponse({ error: 'فشل التحقق البشري أو انتهت صلاحيته.' }, 400);
    }

    const idImageUrl = cleanText(body.idImageUrl, 300);
    if (!/^\/api\/uploads\/id_[a-zA-Z0-9._-]+$/.test(idImageUrl)) {
      return jsonResponse({ error: 'يرجى رفع صورة إثبات هوية صالحة.' }, 400);
    }

    const settingsRes = await supaRest<Array<{ value: Record<string, unknown> }>>(
      cfg.url,
      cfg.serviceKey,
      'settings?key=eq.platform&select=value&limit=1'
    );
    const platSettings = Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {};
    if (platSettings.registrationOpen === false) {
      return jsonResponse({ error: 'التسجيل مغلق مؤقتاً من قِبل الإدارة.' }, 403);
    }
    const initialStatus = platSettings.requireAdminApproval === false ? 'approved' : 'pending';

    const createAuthRes = await fetch(`${cfg.url}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password: body.password,
        email_confirm: true,
        user_metadata: { full_name: cleanText(body.fullName, 160) },
      }),
    });
    const createdAuth = (await createAuthRes.json().catch(() => ({}))) as { id?: string; msg?: string };
    if (!createAuthRes.ok || !createdAuth.id) {
      return jsonResponse({ error: createdAuth.msg || 'تعذر إنشاء الحساب أو البريد مسجل مسبقاً.' }, 409);
    }

    const userId = createdAuth.id;
    const lang = body.preferredLanguage === 'en' ? 'en' : 'ar';
    const fullName = cleanText(body.fullName, 160).replace(/\s+/g, ' ');
    const institution = cleanText(body.institution, 200) || 'مؤسسة تعليمية';
    const specialization = cleanText(body.specialization, 160) || 'تخصص أكاديمي';

    const profRes = await supaRest(cfg.url, cfg.serviceKey, 'profiles', {
      method: 'POST',
      body: JSON.stringify({
        id: userId,
        role: 'teacher',
        full_name: fullName,
        email,
        phone: cleanText(body.phone, 24),
        preferred_language: lang,
        avatar_url: idImageUrl,
      }),
    });

    const tchRes = await supaRest(cfg.url, cfg.serviceKey, 'teachers', {
      method: 'POST',
      body: JSON.stringify({
        id: userId,
        institution,
        specialization,
        status: initialStatus,
        id_image_url: idImageUrl,
        plan_id: typeof platSettings.defaultPlanId === 'string' ? platSettings.defaultPlanId : 'plan_free',
        subscription_status: 'active',
        installed_libraries: [],
      }),
    });

    if (!profRes.ok || !tchRes.ok) {
      await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
      }).catch(() => null);
      return jsonResponse({ error: 'تعذر إكمال حفظ ملف المعلم في قاعدة البيانات. حاول مجدداً.' }, 500);
    }

    await supaRest(cfg.url, cfg.serviceKey, 'teacher_applications', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: userId,
        full_name: fullName,
        phone: cleanText(body.phone, 24),
        institution,
        specialization,
        id_image_url: idImageUrl,
        human_verified: true,
        review_status: initialStatus === 'approved' ? 'approved' : 'pending',
      }),
    }).catch(() => null);

    await writeAuditEdge(cfg, { id: userId, email }, 'TEACHER_REGISTERED', 'teacher', userId, `Registered teacher ${fullName}`);

    const signInRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: body.password }),
    });
    const signInData = (await signInRes.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      user?: SupabaseAuthUser;
    };
    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, userId);
    const userObj = profile ? buildUserProfile(profile, teacher, signInData.user) : { id: userId, email, role: 'teacher', status: initialStatus };

    return jsonResponse(
      { user: userObj, token: signInData.access_token || '' },
      201,
      undefined,
      signInData.access_token ? buildSessionCookies(request, signInData.access_token, signInData.refresh_token) : undefined
    );
  }

  // ==================== AUTHENTICATED ROUTES ====================
  const sessionResult = await verifyOrRefreshEdgeSession(request, cfg);
  const authUser = sessionResult.authUser;
  if (!authUser) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const withRefreshedSession = (res: Response): Response => {
    if (sessionResult.refreshedToken) {
      res.headers.set('X-Refreshed-Token', sessionResult.refreshedToken);
    }
    if (sessionResult.refreshedCookies?.length) {
      for (const c of sessionResult.refreshedCookies) {
        res.headers.append('Set-Cookie', c);
      }
    }
    return res;
  };

  const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
  if (!profile) {
    return jsonResponse({ error: 'User profile not found.' }, 404);
  }

  const authedResponse = await (async (): Promise<Response> => {
  if (path === '/api/auth/me' && method === 'GET') {
    return jsonResponse({ user: buildUserProfile(profile, teacher, authUser) });
  }

  if (path === '/api/auth/logout-all' && method === 'POST') {
    await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(authUser.id)}/logout`, {
      method: 'POST',
      headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
    }).catch(() => null);
    await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ session_version: (profile.session_version || 1) + 1 }),
    });
    await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'USER_LOGOUT_ALL', 'auth', authUser.id, 'Revoked all sessions.');
    return jsonResponse({ ok: true }, 200, undefined, buildSessionCookies(request, '', undefined, 0));
  }

  if (path === '/api/auth/change-password' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { currentPassword?: string; newPassword?: string };
    if (
      typeof body.currentPassword !== 'string' ||
      !body.currentPassword ||
      body.currentPassword.length > 128 ||
      typeof body.newPassword !== 'string' ||
      body.newPassword.length < 8 ||
      body.newPassword.length > 128
    ) {
      return jsonResponse({ error: 'كلمة المرور الحالية والجديدة (8–128 حرفاً) مطلوبة.' }, 400);
    }
    if (profile.role === 'admin' && !isStrongAdminPassword(body.newPassword)) {
      return jsonResponse(
        { error: 'كلمة مرور الإدارة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' },
        400
      );
    }
    const checkLogin = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: profile.email, password: body.currentPassword }),
    });
    if (!checkLogin.ok) {
      return jsonResponse({ error: 'كلمة المرور الحالية غير صحيحة.' }, 401);
    }
    const updRes = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(authUser.id)}`, {
      method: 'PUT',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: body.newPassword }),
    });
    if (!updRes.ok) return jsonResponse({ error: 'تعذر تحديث كلمة المرور.' }, updRes.status);
    await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ session_version: (profile.session_version || 1) + 1, updated_at: new Date().toISOString() }),
    });
    const refreshedSignIn = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: profile.email, password: body.newPassword }),
    });
    const refreshedData = (await refreshedSignIn.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string };
    await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'USER_CHANGED_PASSWORD', 'auth', authUser.id, 'Password changed.');
    return jsonResponse(
      { ok: true, token: refreshedData.access_token || undefined },
      200,
      undefined,
      refreshedData.access_token ? buildSessionCookies(request, refreshedData.access_token, refreshedData.refresh_token) : undefined
    );
  }

  if (path === '/api/auth/send-verification' && method === 'POST') {
    const resendRes = await fetch(`${cfg.url}/auth/v1/resend`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'signup', email: profile.email }),
    }).catch(() => null);
    return jsonResponse({
      ok: true,
      emailDeliveryConfigured: Boolean(resendRes?.ok || env.RESEND_API_KEY || env.BREVO_API_KEY),
      message: 'تم إرسال رسالة التحقق إلى بريدك الإلكتروني.',
    });
  }

  if (path === '/api/auth/verify-email' && method === 'POST') {
    if (authUser.email_confirmed_at) {
      return jsonResponse({ ok: true, user: buildUserProfile(profile, teacher, authUser) });
    }
    return jsonResponse({ error: 'يرجى تأكيد البريد الإلكتروني عبر الرابط المرسل من Supabase إلى صندوق الوارد.' }, 400);
  }

  // ==================== ADMIN ROUTES ====================
  if (path.startsWith('/api/admin/')) {
    if (profile.role !== 'admin') {
      return jsonResponse({ error: 'Admin access required.' }, 403);
    }

    if (path === '/api/admin/overview' && method === 'GET') {
      const [profsRes, tchsRes, libsRes, plansRes, settingsRes, examsRes, qsRes, versRes, subsRes, purRes, audRes, geoRes, phyRes, chmRes, algRes] = await Promise.all([
        supaRest<ProfileRow[]>(cfg.url, cfg.serviceKey, 'profiles?role=eq.teacher&select=*'),
        supaRest<TeacherRow[]>(cfg.url, cfg.serviceKey, 'teachers?select=*'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*&order=price_monthly.asc'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'plans?select=*&order=price_monthly.asc'),
        supaRest<Array<{ value: Record<string, unknown> }>>(cfg.url, cfg.serviceKey, 'settings?key=eq.platform&select=value&limit=1'),
        supaRest<Array<{ id: string; teacher_id: string; is_locked?: boolean }>>(cfg.url, cfg.serviceKey, 'exams?select=id,teacher_id,is_locked'),
        supaRest<Array<{ id: string; teacher_id: string }>>(cfg.url, cfg.serviceKey, 'questions?select=id,teacher_id'),
        supaRest<Array<{ id: string; teacher_id: string }>>(cfg.url, cfg.serviceKey, 'exam_versions?select=id,teacher_id'),
        supaRest<Array<{ id: string; essay_status?: string; flagged_review_count?: number }>>(cfg.url, cfg.serviceKey, 'graded_submissions?select=id,essay_status,flagged_review_count'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'purchases?select=*&order=created_at.desc&limit=150'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'audit_logs?select=*&order=created_at.desc&limit=200'),
        supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'geometry_shapes?select=id'),
        supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'physics_shapes?select=id'),
        supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'chemistry_shapes?select=id'),
        supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'algebra_shapes?select=id'),
      ]);
      const profs = Array.isArray(profsRes.data) ? profsRes.data : [];
      const tMap = new Map((Array.isArray(tchsRes.data) ? tchsRes.data : []).map((t) => [t.id, t]));
      const teachers = profs.map((p) => buildUserProfile(p, tMap.get(p.id) || null));
      const teacherLookup = new Map(teachers.map((t) => [t.id, { fullName: t.fullName, email: t.email }]));
      const examsList = Array.isArray(examsRes.data) ? examsRes.data : [];
      const qsList = Array.isArray(qsRes.data) ? qsRes.data : [];
      const versList = Array.isArray(versRes.data) ? versRes.data : [];
      const subsList = Array.isArray(subsRes.data) ? subsRes.data : [];
      const libraries = await syncAndMergeAddonLibraries(cfg, libsRes.data);
      const purchases = Array.isArray(purRes.data) ? purRes.data.map((r) => mapPurchaseRow(r, teacherLookup)) : [];

      const teacherUsage: Record<string, { examsCount: number; questionsCount: number; versionsCount: number }> = {};
      teachers.forEach((t) => {
        teacherUsage[t.id] = {
          examsCount: examsList.filter((e) => e.teacher_id === t.id).length,
          questionsCount: qsList.filter((q) => q.teacher_id === t.id).length,
          versionsCount: versList.filter((v) => v.teacher_id === t.id).length,
        };
      });
      const libraryInstallCounts: Record<string, number> = {};
      libraries.forEach((lib) => {
        libraryInstallCounts[lib.slug] = teachers.filter((t) => (t.installedLibraries || []).includes(lib.slug)).length;
      });
      const totalRevenue = purchases.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);

      return jsonResponse({
        stats: {
          totalTeachers: teachers.length,
          pendingTeachers: teachers.filter((t) => t.status === 'pending').length,
          approvedTeachers: teachers.filter((t) => t.status === 'approved').length,
          bannedOrRejected: teachers.filter((t) => t.status === 'banned' || t.status === 'rejected').length,
          paidTeachers: teachers.filter((t) => t.planId !== 'plan_free' || (t.examCredits || 0) > 0).length,
          totalExams: examsList.length,
          totalLockedExams: examsList.filter((e) => Boolean(e.is_locked)).length,
          totalQuestions: qsList.length,
          totalVersions: versList.length,
          totalSubmissions: subsList.length,
          pendingEssaySubmissions: subsList.filter((s) => s.essay_status === 'pending_manual').length,
          flaggedOmrSubmissions: subsList.filter((s) => Number(s.flagged_review_count || 0) > 0).length,
          totalGeometryShapes: Array.isArray(geoRes.data) ? geoRes.data.length : 0,
          totalPhysicsShapes: Array.isArray(phyRes.data) ? phyRes.data.length : 0,
          totalChemistryShapes: Array.isArray(chmRes.data) ? chmRes.data.length : 0,
          totalAlgebraShapes: Array.isArray(algRes.data) ? algRes.data.length : 0,
          totalRevenue,
        },
        teachers,
        teacherUsage,
        libraries,
        libraryInstallCounts,
        plans: Array.isArray(plansRes.data) ? plansRes.data.map(mapPlanRow) : [],
        purchases,
        auditLogs: Array.isArray(audRes.data) ? audRes.data.map(mapAuditRow) : [],
        settings: Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {},
      });
    }

    const stMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/status$/);
    if (stMatch && method === 'POST') {
      const targetId = stMatch[1];
      const body = (await request.json().catch(() => ({}))) as { status?: string; reason?: string };
      if (!body.status || !['pending', 'approved', 'rejected', 'banned'].includes(body.status)) {
        return jsonResponse({ error: 'Invalid status.' }, 400);
      }
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: body.status,
          status_reason: cleanText(body.reason, 400),
          approved_by: body.status === 'approved' ? authUser.id : null,
          approved_at: body.status === 'approved' ? new Date().toISOString() : null,
        }),
      });
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, `TEACHER_STATUS_${body.status.toUpperCase()}`, 'teacher', targetId, cleanText(body.reason, 400) || `Changed status to ${body.status}`);
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      if (updated.profile) {
        await sendEdgeNotificationEmail(env, {
          to: updated.profile.email,
          subject: `Exam Store — تحديث حالة الحساب (${body.status})`,
          html: `<p>مرحباً ${updated.profile.full_name}، تم تحديث حالة حسابك إلى: <strong>${body.status}</strong>.</p>`,
          text: `تم تحديث حالة حسابك إلى: ${body.status}`,
        }).catch(() => false);
      }
      return jsonResponse({
        teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null,
      });
    }

    const grantPlanMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/grant-plan$/);
    if (grantPlanMatch && method === 'POST') {
      const targetId = grantPlanMatch[1];
      const body = (await request.json().catch(() => ({}))) as { planId?: string };
      const planId = cleanText(body.planId, 60);
      if (!planId) return jsonResponse({ error: 'Plan ID required.' }, 400);
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ plan_id: planId, subscription_status: 'active' }),
      });
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'ADMIN_GRANT_PLAN', 'teacher', targetId, `Granted plan ${planId}`);
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      return jsonResponse({ teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null });
    }

    const grantCreditsMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/grant-credits$/);
    if (grantCreditsMatch && method === 'POST') {
      const targetId = grantCreditsMatch[1];
      const body = (await request.json().catch(() => ({}))) as {
        credits?: number;
        amount?: number;
        paymentMethod?: string;
        planId?: string;
        note?: string;
      };
      const existing = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      if (!existing.profile || !existing.teacher) {
        return jsonResponse({ error: 'Teacher not found.' }, 404);
      }
      const addCredits = Number.isFinite(Number(body.credits)) ? Math.max(0, Math.min(5000, Math.round(Number(body.credits)))) : 0;
      const chargeAmount = Number.isFinite(Number(body.amount)) ? Math.max(0, Math.min(100000, Number(body.amount))) : 0;
      const nextCredits = (Number(existing.teacher.exam_credits) || 0) + addCredits;
      const planId = body.planId ? cleanText(body.planId, 60) : existing.teacher.plan_id || 'plan_free';

      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          exam_credits: nextCredits,
          plan_id: planId,
          subscription_status: 'active',
          admin_notes: body.note ? cleanText(body.note, 500) : existing.teacher.admin_notes,
        }),
      });

      const invoiceNumber = `ADM-${Date.now().toString().slice(-6)}`;
      const purRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'purchases', {
        method: 'POST',
        body: JSON.stringify({
          teacher_id: targetId,
          plan_id: planId,
          plan_name: addCredits > 0 ? `+${addCredits} رصيد امتحانات (${planId})` : `تفعيل يدوي (${planId})`,
          amount: chargeAmount,
          currency: 'USD',
          payment_method: cleanText(body.paymentMethod, 120) || 'تحويل محلي / تفعيل إداري',
          status: 'paid',
          is_mock_checkout: false,
          invoice_number: invoiceNumber,
        }),
      });
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'ADMIN_MANUAL_ACTIVATION', 'teacher', targetId, `Issued ${invoiceNumber}: +${addCredits} credits`);
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      return jsonResponse({
        teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null,
        purchase: Array.isArray(purRes.data) && purRes.data[0] ? mapPurchaseRow(purRes.data[0]) : null,
      });
    }

    const notesMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/notes$/);
    if (notesMatch && method === 'POST') {
      const targetId = notesMatch[1];
      const body = (await request.json().catch(() => ({}))) as { adminNotes?: string };
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ admin_notes: cleanText(body.adminNotes, 500) }),
      });
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      return jsonResponse({ teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null });
    }

    const resetPwdMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/reset-password$/);
    if (resetPwdMatch && method === 'POST') {
      const targetId = resetPwdMatch[1];
      const body = (await request.json().catch(() => ({}))) as { newPassword?: string };
      if (typeof body.newPassword !== 'string' || body.newPassword.length < 8 || body.newPassword.length > 128) {
        return jsonResponse({ error: 'New password must be between 8 and 128 characters.' }, 400);
      }
      const res = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
        method: 'PUT',
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: body.newPassword }),
      });
      if (!res.ok) return jsonResponse({ error: 'Failed to update teacher password.' }, res.status);
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'ADMIN_RESET_PASSWORD', 'teacher', targetId, 'Admin reset teacher password.');
      return jsonResponse({ ok: true });
    }

    const revokeSessMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/revoke-sessions$/);
    if (revokeSessMatch && method === 'POST') {
      const targetId = revokeSessMatch[1];
      await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(targetId)}/logout`, {
        method: 'POST',
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
      }).catch(() => null);
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      return jsonResponse({ ok: true, teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null });
    }

    const teacherLibsMatch = path.match(/^\/api\/admin\/teachers\/([a-zA-Z0-9_-]+)\/libraries$/);
    if (teacherLibsMatch && method === 'POST') {
      const targetId = teacherLibsMatch[1];
      const body = (await request.json().catch(() => ({}))) as { slug?: string; action?: 'grant' | 'revoke' };
      const slug = cleanText(body.slug, 60);
      if (!slug || (body.action !== 'grant' && body.action !== 'revoke')) {
        return jsonResponse({ error: 'Valid library slug and action required.' }, 400);
      }
      const existing = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      if (!existing.teacher) return jsonResponse({ error: 'Teacher not found.' }, 404);
      const current = new Set(Array.isArray(existing.teacher.installed_libraries) ? existing.teacher.installed_libraries : []);
      if (body.action === 'grant') current.add(slug);
      else current.delete(slug);
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ installed_libraries: Array.from(current) }),
      });
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, body.action === 'grant' ? 'ADMIN_GRANT_LIBRARY' : 'ADMIN_REVOKE_LIBRARY', 'teacher', targetId, `${body.action} ${slug}`);
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      return jsonResponse({ teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null });
    }

    if (path === '/api/admin/teachers/bulk-status' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { teacherIds?: string[]; status?: string; reason?: string };
      if (!Array.isArray(body.teacherIds) || body.teacherIds.length === 0 || !['approved', 'banned', 'rejected', 'pending'].includes(String(body.status))) {
        return jsonResponse({ error: 'Invalid bulk status request.' }, 400);
      }
      const cleanIds = body.teacherIds.slice(0, 200).map((id) => cleanText(id, 60)).filter(Boolean);
      const inList = cleanIds.map((id) => encodeURIComponent(id)).join(',');
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=in.(${inList})`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: body.status,
          status_reason: cleanText(body.reason, 400),
          approved_at: body.status === 'approved' ? new Date().toISOString() : null,
        }),
      });
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'ADMIN_BULK_TEACHER_STATUS', 'teacher', `${cleanIds.length}_teachers`, `Bulk status=${body.status}`);
      return jsonResponse({ ok: true, updatedCount: cleanIds.length });
    }

    if (path === '/api/admin/account/update' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        fullName?: string;
        currentPassword?: string;
        newPassword?: string;
      };
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      if (!currentPassword || currentPassword.length > 128) {
        return jsonResponse({ error: 'كلمة المرور الحالية مطلوبة للتحقق قبل تعديل بيانات الإدارة.' }, 400);
      }
      const verifyLogin = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: profile.email, password: currentPassword }),
      });
      if (!verifyLogin.ok) {
        await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'ADMIN_CREDENTIAL_VERIFY_FAILED', 'admin', authUser.id, 'Wrong current password during admin update.');
        return jsonResponse({ error: 'كلمة المرور الحالية غير صحيحة.' }, 401);
      }

      const nextEmail = body.email !== undefined ? cleanText(body.email, 160).toLowerCase() : profile.email.toLowerCase();
      const emailChanged = Boolean(nextEmail && nextEmail !== profile.email.toLowerCase());
      if (emailChanged) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
          return jsonResponse({ error: 'صيغة البريد الإلكتروني غير صالحة.' }, 400);
        }
        if (!isNonDotComEmail(nextEmail)) {
          return jsonResponse(
            { error: 'لا يُسمح بنهاية .com لحساب الإدارة. استخدم نطاقاً مثل .academy أو .org أو .net.' },
            400
          );
        }
        const dupCheck = await supaRest<Array<{ id: string }>>(
          cfg.url,
          cfg.serviceKey,
          `profiles?email=eq.${encodeURIComponent(nextEmail)}&id=neq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
        );
        if (Array.isArray(dupCheck.data) && dupCheck.data.length > 0) {
          return jsonResponse({ error: 'هذا البريد الإلكتروني مستخدم بالفعل لحساب آخر.' }, 409);
        }
      }

      const nextPassword = typeof body.newPassword === 'string' && body.newPassword.length > 0 ? body.newPassword : '';
      if (nextPassword && !isStrongAdminPassword(nextPassword)) {
        return jsonResponse(
          { error: 'كلمة المرور الجديدة يجب أن تكون 12 حرفاً على الأقل وتحتوي أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.' },
          400
        );
      }

      const nextFullName = body.fullName !== undefined ? cleanText(body.fullName, 140) : profile.full_name;
      if (!nextFullName) {
        return jsonResponse({ error: 'اسم حساب الإدارة مطلوب.' }, 400);
      }

      if (emailChanged || nextPassword || nextFullName !== profile.full_name) {
        const authPayload: Record<string, unknown> = {
          user_metadata: { full_name: nextFullName },
        };
        if (emailChanged) {
          authPayload.email = nextEmail;
          authPayload.email_confirm = true;
        }
        if (nextPassword) {
          authPayload.password = nextPassword;
        }
        const updAuthRes = await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(authUser.id)}`, {
          method: 'PUT',
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(authPayload),
        });
        if (!updAuthRes.ok) {
          return jsonResponse({ error: 'تعذر تحديث بيانات اعتماد الإدارة في Supabase Auth.' }, updAuthRes.status);
        }
      }

      await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(authUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          email: emailChanged ? nextEmail : profile.email,
          full_name: nextFullName,
          session_version: (profile.session_version || 1) + 1,
          updated_at: new Date().toISOString(),
        }),
      });

      const finalEmail = emailChanged ? nextEmail : profile.email;
      const finalPassword = nextPassword || currentPassword;
      const refreshedSignIn = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: finalEmail, password: finalPassword }),
      });
      const refreshedData = (await refreshedSignIn.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        user?: SupabaseAuthUser;
      };
      const refreshedCtx = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
      await writeAuditEdge(
        cfg,
        { id: authUser.id, email: finalEmail },
        'ADMIN_CREDENTIALS_UPDATED',
        'admin',
        authUser.id,
        `Updated admin credentials (emailChanged=${emailChanged}, passwordChanged=${Boolean(nextPassword)}).`
      );
      return jsonResponse(
        {
          ok: true,
          user: refreshedCtx.profile ? buildUserProfile(refreshedCtx.profile, refreshedCtx.teacher, refreshedData.user) : null,
          token: refreshedData.access_token || undefined,
        },
        200,
        undefined,
        refreshedData.access_token ? buildSessionCookies(request, refreshedData.access_token, refreshedData.refresh_token) : undefined
      );
    }

    if (path === '/api/admin/sandbox/create' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        email?: string;
        fullName?: string;
        planId?: string;
      };
      const requestedEmail = body.email ? cleanText(body.email, 160).toLowerCase() : '';
      const email = requestedEmail || `trial.educator.${generateRandomHexEdge(4)}@examstore.academy`;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ error: 'صيغة البريد الإلكتروني غير صالحة.' }, 400);
      }
      if (!isNonDotComEmail(email)) {
        return jsonResponse(
          { error: 'حساب التجربة المؤقت لا يُسمح أن ينتهي بـ .com. استخدم نطاقاً مثل .academy أو .org أو .net.' },
          400
        );
      }
      const password = generateStrongPasswordEdge(18);
      const fullName = cleanText(body.fullName, 140) || 'حساب تجربة مؤقت للاختبار';
      const nowIso = new Date().toISOString();

      const createAuthRes = await fetch(`${cfg.url}/auth/v1/admin/users`, {
        method: 'POST',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName, is_sandbox: true },
        }),
      });
      const createdAuth = (await createAuthRes.json().catch(() => ({}))) as { id?: string; msg?: string };
      if (!createAuthRes.ok || !createdAuth.id) {
        return jsonResponse({ error: createdAuth.msg || 'تعذر إنشاء حساب التجربة المؤقت.' }, 409);
      }

      const sandboxId = createdAuth.id;
      const profRes = await supaRest(cfg.url, cfg.serviceKey, 'profiles', {
        method: 'POST',
        body: JSON.stringify({
          id: sandboxId,
          role: 'teacher',
          full_name: fullName,
          email,
          phone: '01000000000',
          preferred_language: 'ar',
        }),
      });
      const tchRes = await supaRest(cfg.url, cfg.serviceKey, 'teachers', {
        method: 'POST',
        body: JSON.stringify({
          id: sandboxId,
          institution: 'بيئة تجربة مؤقتة (Sandbox)',
          specialization: 'اختبار المنصة وبنك الأسئلة',
          status: 'approved',
          id_image_url: 'sandbox://admin-issued',
          plan_id: cleanText(body.planId, 60) || 'plan_free',
          subscription_status: 'active',
          exam_credits: 15,
          installed_libraries: ['plane_geometry', 'physics_circuits', 'chemistry_organic', 'algebra_studio'],
          preferences: {
            isSandbox: true,
            sandboxCreatedAt: nowIso,
            sandboxCreatedBy: authUser.id,
          },
          email_verified: true,
          email_verified_at: nowIso,
          approved_by: authUser.id,
          approved_at: nowIso,
        }),
      });
      if (!profRes.ok || !tchRes.ok) {
        await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(sandboxId)}`, {
          method: 'DELETE',
          headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
        }).catch(() => null);
        return jsonResponse({ error: 'تعذر حفظ سجل حساب التجربة في قاعدة البيانات.' }, 500);
      }

      await writeAuditEdge(
        cfg,
        { id: authUser.id, email: profile.email },
        'ADMIN_CREATE_SANDBOX_ACCOUNT',
        'teacher',
        sandboxId,
        `Created temporary sandbox teacher account (${email}).`
      );
      const createdCtx = await fetchFullUserContext(cfg.url, cfg.serviceKey, sandboxId);
      return jsonResponse(
        {
          teacher: createdCtx.profile ? buildUserProfile(createdCtx.profile, createdCtx.teacher) : null,
          credentials: { email, password },
        },
        201
      );
    }

    const sandboxToggleMatch = path.match(/^\/api\/admin\/sandbox\/([a-zA-Z0-9_-]+)\/toggle$/);
    if (sandboxToggleMatch && method === 'POST') {
      const targetId = sandboxToggleMatch[1];
      const body = (await request.json().catch(() => ({}))) as { action?: 'close' | 'open'; reason?: string };
      if (body.action !== 'close' && body.action !== 'open') {
        return jsonResponse({ error: 'Invalid sandbox action.' }, 400);
      }
      const existing = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      if (!existing.profile || !existing.teacher || existing.profile.role !== 'teacher') {
        return jsonResponse({ error: 'Sandbox account not found.' }, 404);
      }
      const isSandbox = Boolean((existing.teacher.preferences as { isSandbox?: boolean } | undefined)?.isSandbox);
      if (!isSandbox) {
        return jsonResponse({ error: 'Target account is not a temporary sandbox account.' }, 403);
      }
      const closing = body.action === 'close';
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: closing ? 'banned' : 'approved',
          status_reason: closing ? cleanText(body.reason, 400) || 'تم إغلاق حساب التجربة المؤقت من قِبل الإدارة' : '',
          approved_by: closing ? null : authUser.id,
          approved_at: closing ? null : new Date().toISOString(),
        }),
      });
      await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
        method: 'PUT',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ban_duration: closing ? '876000h' : 'none' }),
      }).catch(() => null);
      if (closing) {
        await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(targetId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ session_version: (existing.profile.session_version || 1) + 1 }),
        });
        await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(targetId)}/logout`, {
          method: 'POST',
          headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
        }).catch(() => null);
      }
      await writeAuditEdge(
        cfg,
        { id: authUser.id, email: profile.email },
        closing ? 'ADMIN_CLOSE_SANDBOX_ACCOUNT' : 'ADMIN_REOPEN_SANDBOX_ACCOUNT',
        'teacher',
        targetId,
        closing ? 'Closed temporary sandbox account and revoked active sessions.' : 'Reopened temporary sandbox account.'
      );
      const updated = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      return jsonResponse({ teacher: updated.profile ? buildUserProfile(updated.profile, updated.teacher) : null });
    }

    const sandboxDelMatch = path.match(/^\/api\/admin\/sandbox\/([a-zA-Z0-9_-]+)$/);
    if (sandboxDelMatch && method === 'DELETE') {
      const targetId = sandboxDelMatch[1];
      const existing = await fetchFullUserContext(cfg.url, cfg.serviceKey, targetId);
      if (!existing.profile || !existing.teacher || existing.profile.role !== 'teacher') {
        return jsonResponse({ error: 'Sandbox account not found.' }, 404);
      }
      const isSandbox = Boolean((existing.teacher.preferences as { isSandbox?: boolean } | undefined)?.isSandbox);
      if (!isSandbox) {
        return jsonResponse({ error: 'Only temporary sandbox accounts can be deleted from this control.' }, 403);
      }
      await fetch(`${cfg.url}/auth/v1/admin/users/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
      }).catch(() => null);
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(targetId)}`, { method: 'DELETE' }).catch(() => null);
      await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(targetId)}`, { method: 'DELETE' }).catch(() => null);
      await writeAuditEdge(
        cfg,
        { id: authUser.id, email: profile.email },
        'ADMIN_DELETE_SANDBOX_ACCOUNT',
        'teacher',
        targetId,
        `Deleted temporary sandbox account (${existing.profile.email}) permanently.`
      );
      return jsonResponse({ ok: true });
    }

    if (path === '/api/admin/settings' && method === 'PUT') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      await supaRest(cfg.url, cfg.serviceKey, 'settings?on_conflict=key', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify([{ key: 'platform', value: body, updated_at: new Date().toISOString() }]),
      });
      return jsonResponse({ settings: body });
    }

    if (path === '/api/admin/plans' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const id = cleanText(body.id, 60) || `plan_${Date.now()}`;
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'plans', {
        method: 'POST',
        body: JSON.stringify({
          id,
          name_ar: cleanText(body.nameAr, 160),
          name_en: cleanText(body.nameEn, 160),
          description_ar: cleanText(body.descriptionAr, 400),
          description_en: cleanText(body.descriptionEn, 400),
          price_monthly: Math.max(0, Number(body.priceMonthly) || 0),
          currency: cleanText(body.currency, 10) || 'USD',
          max_exams: Math.max(1, Number(body.maxExams) || 10),
          max_questions: Math.max(10, Number(body.maxQuestions) || 150),
          max_question_banks: Math.max(1, Number(body.maxQuestionBanks) || 10),
          max_versions_per_exam: Math.max(1, Number(body.maxVersionsPerExam) || 4),
          allow_docx_export: Boolean(body.allowDocxExport ?? true),
          allow_custom_watermark: Boolean(body.allowCustomWatermark ?? true),
          is_active: Boolean(body.isActive ?? true),
        }),
      });
      return jsonResponse({ plan: Array.isArray(res.data) && res.data[0] ? mapPlanRow(res.data[0]) : null }, res.ok ? 201 : res.status);
    }

    const planMatch = path.match(/^\/api\/admin\/plans\/([a-zA-Z0-9_-]+)$/);
    if (planMatch && method === 'PUT') {
      const pid = encodeURIComponent(planMatch[1]);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `plans?id=eq.${pid}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name_ar: body.nameAr !== undefined ? cleanText(body.nameAr, 160) : undefined,
          name_en: body.nameEn !== undefined ? cleanText(body.nameEn, 160) : undefined,
          description_ar: body.descriptionAr !== undefined ? cleanText(body.descriptionAr, 400) : undefined,
          description_en: body.descriptionEn !== undefined ? cleanText(body.descriptionEn, 400) : undefined,
          price_monthly: body.priceMonthly !== undefined ? Math.max(0, Number(body.priceMonthly)) : undefined,
          max_exams: body.maxExams !== undefined ? Math.max(1, Number(body.maxExams)) : undefined,
          max_questions: body.maxQuestions !== undefined ? Math.max(10, Number(body.maxQuestions)) : undefined,
          max_question_banks: body.maxQuestionBanks !== undefined ? Math.max(1, Number(body.maxQuestionBanks)) : undefined,
          max_versions_per_exam: body.maxVersionsPerExam !== undefined ? Math.max(1, Number(body.maxVersionsPerExam)) : undefined,
          allow_docx_export: typeof body.allowDocxExport === 'boolean' ? body.allowDocxExport : undefined,
          allow_custom_watermark: typeof body.allowCustomWatermark === 'boolean' ? body.allowCustomWatermark : undefined,
          is_active: typeof body.isActive === 'boolean' ? body.isActive : undefined,
        }),
      });
      return jsonResponse({ plan: Array.isArray(res.data) && res.data[0] ? mapPlanRow(res.data[0]) : null });
    }

    if (path === '/api/admin/libraries' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const slug = cleanText(body.slug, 60).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      if (!slug) return jsonResponse({ error: 'Library slug required.' }, 400);
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries', {
        method: 'POST',
        body: JSON.stringify({
          id: `lib_${slug}`,
          slug,
          name_ar: cleanText(body.nameAr, 160),
          name_en: cleanText(body.nameEn, 160),
          tagline_ar: cleanText(body.taglineAr, 400),
          tagline_en: cleanText(body.taglineEn, 400),
          usage_guide_ar: cleanText(body.usageGuideAr, 1000),
          usage_guide_en: cleanText(body.usageGuideEn, 1000),
          category: cleanText(body.category, 40) || 'math',
          target_audience_ar: cleanText(body.targetAudienceAr, 300),
          target_audience_en: cleanText(body.targetAudienceEn, 300),
          icon_name: cleanText(body.iconName, 40) || 'Compass',
          is_available: Boolean(body.isAvailable),
          is_free: body.isFree !== false,
          price_monthly: Math.max(0, Number(body.priceMonthly) || 0),
          version: cleanText(body.version, 40) || '1.0.0',
          features_ar: Array.isArray(body.featuresAr) ? body.featuresAr : [],
          features_en: Array.isArray(body.featuresEn) ? body.featuresEn : [],
        }),
      });
      return jsonResponse({ library: Array.isArray(res.data) && res.data[0] ? mapLibraryRow(res.data[0]) : null }, res.ok ? 201 : res.status);
    }

    const libAdminMatch = path.match(/^\/api\/admin\/libraries\/([a-zA-Z0-9_-]+)$/);
    if (libAdminMatch && method === 'PUT') {
      const lid = encodeURIComponent(libAdminMatch[1]);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `addon_libraries?or=(id.eq.${lid},slug.eq.${lid})`, {
        method: 'PATCH',
        body: JSON.stringify({
          name_ar: body.nameAr !== undefined ? cleanText(body.nameAr, 160) : undefined,
          name_en: body.nameEn !== undefined ? cleanText(body.nameEn, 160) : undefined,
          tagline_ar: body.taglineAr !== undefined ? cleanText(body.taglineAr, 400) : undefined,
          tagline_en: body.taglineEn !== undefined ? cleanText(body.taglineEn, 400) : undefined,
          usage_guide_ar: body.usageGuideAr !== undefined ? cleanText(body.usageGuideAr, 1000) : undefined,
          usage_guide_en: body.usageGuideEn !== undefined ? cleanText(body.usageGuideEn, 1000) : undefined,
          is_available: typeof body.isAvailable === 'boolean' ? body.isAvailable : undefined,
          is_free: typeof body.isFree === 'boolean' ? body.isFree : undefined,
          price_monthly: body.priceMonthly !== undefined ? Math.max(0, Number(body.priceMonthly)) : undefined,
          features_ar: Array.isArray(body.featuresAr) ? body.featuresAr : undefined,
          features_en: Array.isArray(body.featuresEn) ? body.featuresEn : undefined,
        }),
      });
      return jsonResponse({ library: Array.isArray(res.data) && res.data[0] ? mapLibraryRow(res.data[0]) : null });
    }

    const purStatusMatch = path.match(/^\/api\/admin\/purchases\/([a-zA-Z0-9_-]+)\/status$/);
    if (purStatusMatch && method === 'POST') {
      const purId = encodeURIComponent(purStatusMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { status?: string };
      if (!body.status || !['pending', 'paid', 'refunded'].includes(body.status)) {
        return jsonResponse({ error: 'Invalid purchase status.' }, 400);
      }
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `purchases?id=eq.${purId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: body.status }),
      });
      return jsonResponse({ purchase: Array.isArray(res.data) && res.data[0] ? mapPurchaseRow(res.data[0]) : null });
    }

    if (path === '/api/admin/security/summary' && method === 'GET') {
      const [bansRes, threatsRes, audRes] = await Promise.all([
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'banned_devices?select=*&order=created_at.desc&limit=100'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'threat_events?select=*&order=created_at.desc&limit=80'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'audit_logs?action=eq.AUTH_LOGIN_FAILED&select=*&order=created_at.desc&limit=15'),
      ]);
      const bannedDevices = Array.isArray(bansRes.data) ? bansRes.data.map(mapBanRow) : [];
      const threatEvents = Array.isArray(threatsRes.data) ? threatsRes.data.map(mapThreatRow) : [];
      const recentFailedLogins = Array.isArray(audRes.data) ? audRes.data.map(mapAuditRow) : [];
      const totalBlockedAttempts = bannedDevices.reduce((s, b) => s + b.blockedAttemptsCount, 0);
      return jsonResponse({
        activeLocks: [],
        failed24hCount: recentFailedLogins.length,
        recentFailedLogins,
        totalTeachersMissingSessionVer: 0,
        bannedDevices,
        threatEvents,
        activeBanCount: bannedDevices.length,
        totalBlockedAttempts,
      });
    }

    if (path === '/api/admin/security/ban-device' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { target?: string; reason?: string; durationHours?: number };
      const cleanTarget = cleanText(body.target, 100);
      if (!cleanTarget) return jsonResponse({ error: 'Device ID or IP target required.' }, 400);
      const isIp = /^[\da-fA-F.:]+$/.test(cleanTarget) && (cleanTarget.includes('.') || cleanTarget.includes(':'));
      const hours = Number.isFinite(Number(body.durationHours)) && Number(body.durationHours) > 0 ? Math.min(8760, Number(body.durationHours)) : 0;
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'banned_devices', {
        method: 'POST',
        body: JSON.stringify({
          device_id: isIp ? `ip_${cleanTarget.replace(/[^a-zA-Z0-9]/g, '_')}` : cleanTarget,
          ip_address: isIp ? cleanTarget : 'manual_device_target',
          user_agent: 'Edge Admin Ban',
          reason: cleanText(body.reason, 260) || 'حظر إداري مباشر',
          trigger_category: 'ADMIN_MANUAL_BAN',
          threat_score: 100,
          banned_by: 'admin',
          expires_at: hours > 0 ? new Date(Date.now() + hours * 3600000).toISOString() : null,
        }),
      });
      return jsonResponse({ ban: Array.isArray(res.data) && res.data[0] ? mapBanRow(res.data[0]) : null }, 201);
    }

    const unbanMatch = path.match(/^\/api\/admin\/security\/unban-device\/([a-zA-Z0-9_-]+)$/);
    if (unbanMatch && method === 'POST') {
      const target = encodeURIComponent(unbanMatch[1]);
      await supaRest(cfg.url, cfg.serviceKey, `banned_devices?or=(id.eq.${target},device_id.eq.${target})`, {
        method: 'DELETE',
      });
      return jsonResponse({ ok: true });
    }

    if (path === '/api/admin/security/clear-threats' && method === 'POST') {
      await supaRest(cfg.url, cfg.serviceKey, 'threat_events?id=not.is.null', { method: 'DELETE' });
      return jsonResponse({ ok: true });
    }

    if (path === '/api/admin/security/revoke-all-sessions' && method === 'POST') {
      await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'ADMIN_REVOKE_ALL_SESSIONS', 'security', 'all_users', 'Admin triggered global session revocation check.');
      return jsonResponse({ ok: true, revokedCount: 1 });
    }

    if (
      (path === '/api/admin/database/health' || path === '/api/admin/database/verify-supabase' || path === '/api/admin/database/sync-supabase') &&
      (method === 'GET' || method === 'POST')
    ) {
      await ensureEdgeStorageBuckets(cfg);
      const [bucketRes, jwksRes, snapRes] = await Promise.all([
        fetch(`${cfg.url}/storage/v1/bucket`, {
          headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
        }).catch(() => null),
        fetch(cfg.jwksUrl, { headers: { Accept: 'application/json' } }).catch(() => null),
        supaRest<Array<{ id: string; updated_at?: string }>>(cfg.url, cfg.serviceKey, 'app_cloud_snapshots?id=eq.primary&select=id,updated_at&limit=1'),
      ]);

      const bList = bucketRes && bucketRes.ok ? ((await bucketRes.json().catch(() => [])) as Array<{ id?: string; public?: boolean }>) : [];
      const bMap = new Map(bList.map((b) => [b.id || '', Boolean(b.public)]));
      const bucketsReady = bMap.has('teacher-ids') && bMap.get('teacher-ids') === false && bMap.has('exam-assets') && bMap.get('exam-assets') === false;

      const jwksData = jwksRes && jwksRes.ok ? ((await jwksRes.json().catch(() => ({}))) as { keys?: Array<{ alg?: string }> }) : {};
      const jwksAlgs = Array.isArray(jwksData.keys) ? jwksData.keys.map((k) => k.alg || 'ES256') : [];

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
            const res = await fetch(`${cfg.url}/rest/v1/${table}?select=*&limit=1`, {
              method: 'HEAD',
              headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}`, Prefer: 'count=exact' },
            });
            if (!res.ok) return { table, accessible: false, count: null, error: `HTTP ${res.status}` };
            const range = res.headers.get('content-range') || '';
            const slash = range.indexOf('/');
            const countStr = slash >= 0 ? range.slice(slash + 1) : '';
            const count = /^\d+$/.test(countStr) ? Number(countStr) : null;
            return { table, accessible: true, count };
          } catch (err) {
            return { table, accessible: false, count: null, error: err instanceof Error ? err.message : 'Request failed' };
          }
        })
      );

      const snapshotRow = Array.isArray(snapRes.data) && snapRes.data[0] ? snapRes.data[0] : null;
      const nowIso = new Date().toISOString();

      const report = {
        ok: jwksAlgs.length > 0 && bucketsReady && tables.every((t) => t.accessible),
        checkedAt: nowIso,
        configured: true,
        keyFormat: cfg.keyFormat,
        jwksReachable: jwksAlgs.length > 0,
        jwksAlgorithms: jwksAlgs,
        buckets: [
          { id: 'teacher-ids', exists: bMap.has('teacher-ids'), isPrivate: bMap.get('teacher-ids') === false },
          { id: 'exam-assets', exists: bMap.has('exam-assets'), isPrivate: bMap.get('exam-assets') === false },
        ],
        tables,
        snapshotPresent: Boolean(snapshotRow),
        snapshotUpdatedAt: snapshotRow?.updated_at || null,
      };

      const countOf = (name: string) => tables.find((t) => t.table === name)?.count || 0;

      return jsonResponse({
        report,
        syncResult: path === '/api/admin/database/sync-supabase' ? { ok: true, syncedAt: nowIso, bucketsEnsured: bucketsReady } : undefined,
        health: {
          status: report.ok ? 'healthy' : 'warnings',
          supabaseConfigured: true,
          totals: {
            users: countOf('profiles'),
            exams: countOf('exams'),
            questions: countOf('questions'),
            versions: countOf('exam_versions'),
            submissions: countOf('graded_submissions'),
            auditLogs: countOf('audit_logs'),
          },
          cloudReadiness: {
            sessionSecretSource: 'env',
            sessionSecretProdReady: Boolean(env.SESSION_SECRET && env.SESSION_SECRET.length >= 32),
            mailerConfigured: Boolean(env.RESEND_API_KEY?.trim() || env.BREVO_API_KEY?.trim()),
            mailerProvider: env.RESEND_API_KEY?.trim() ? 'resend' : env.BREVO_API_KEY?.trim() ? 'brevo' : 'none',
            supabaseConfigured: true,
            supabaseKeyFormat: cfg.keyFormat,
            supabaseJwksUrl: cfg.jwksUrl,
            supabaseBucketsReady: bucketsReady,
            turnstileConfigured: Boolean(env.TURNSTILE_SECRET_KEY?.trim()),
            lastCloudSyncAt: nowIso,
            lastCloudSyncError: report.ok ? null : 'Some tables or buckets need schema setup.',
          },
        },
      });
    }
  }

  // ==================== APPROVED EDUCATOR GUARD ====================
  if (profile.role === 'teacher' && teacher?.status !== 'approved') {
    return jsonResponse({ error: 'Approved educator account required.' }, 403);
  }

  // Profile update
  if (path === '/api/profile' && method === 'PUT') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    await supaRest(cfg.url, cfg.serviceKey, `profiles?id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        phone: body.phone !== undefined ? cleanText(body.phone, 24) : profile.phone,
        preferred_language: body.preferredLanguage === 'en' ? 'en' : body.preferredLanguage === 'ar' ? 'ar' : profile.preferred_language,
        updated_at: new Date().toISOString(),
      }),
    });
    await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        institution: body.institution !== undefined ? cleanText(body.institution, 200) : teacher?.institution,
        specialization: body.specialization !== undefined ? cleanText(body.specialization, 160) : teacher?.specialization,
        preferences: body.preferences !== undefined ? body.preferences : teacher?.preferences,
      }),
    });
    const refreshed = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
    return jsonResponse({
      user: refreshed.profile ? buildUserProfile(refreshed.profile, refreshed.teacher, authUser) : null,
    });
  }

  // Libraries Store & Install
  if (path === '/api/libraries' && method === 'GET') {
    const [libsRes, settingsRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*&order=price_monthly.asc'),
      supaRest<Array<{ value: Record<string, unknown> }>>(cfg.url, cfg.serviceKey, 'settings?key=eq.platform&select=value&limit=1'),
    ]);
    const [platSettings, libraries] = await Promise.all([
      Promise.resolve(Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {}),
      syncAndMergeAddonLibraries(cfg, libsRes.data),
    ]);
    return jsonResponse({
      libraries,
      installedSlugs: teacher?.installed_libraries || [],
      freeLaunchMode: Boolean(platSettings.freeLaunchMode ?? true),
      monetizationEnabled: Boolean(platSettings.monetizationEnabled ?? false),
    });
  }

  const libActionMatch = path.match(/^\/api\/libraries\/([a-zA-Z0-9_-]+)\/(install|uninstall)$/);
  if (libActionMatch && method === 'POST') {
    const idOrSlug = libActionMatch[1];
    const action = libActionMatch[2];
    const [libsRes, settingsRes, plansRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*'),
      supaRest<Array<{ value: Record<string, unknown> }>>(cfg.url, cfg.serviceKey, 'settings?key=eq.platform&select=value&limit=1'),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'plans?select=*'),
    ]);
    const allLibs = await syncAndMergeAddonLibraries(cfg, libsRes.data);
    const targetLib = allLibs.find((l) => l.id === idOrSlug || l.slug === idOrSlug);
    const slug = targetLib ? targetLib.slug : idOrSlug;

    const current = Array.isArray(teacher?.installed_libraries) ? [...teacher!.installed_libraries] : [];
    if (action === 'install') {
      if (!targetLib) return jsonResponse({ error: 'المكتبة غير موجودة في المتجر.' }, 404);
      if (!targetLib.isAvailable) return jsonResponse({ error: 'هذه المكتبة غير متاحة للتثبيت حالياً من قِبل الإدارة.' }, 403);

      const platSettings = Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {};
      const allPlans = Array.isArray(plansRes.data) ? plansRes.data.map(mapPlanRow) : [];
      const userPlan = allPlans.find((p) => p.id === (teacher?.plan_id || 'plan_free'));
      const canInstallFree = targetLib.isFree || platSettings.freeLaunchMode !== false || Boolean(userPlan && userPlan.priceMonthly > 0);
      const body = (await request.json().catch(() => ({}))) as { unlockMethod?: string };
      let nextCredits = Number(teacher?.exam_credits || 0);
      let billedPurchase = null;

      if (!current.includes(slug) && !canInstallFree) {
        if (body.unlockMethod === 'credits') {
          if (nextCredits < 1) {
            return jsonResponse({ error: 'رصيد الامتحانات/المكتبات غير كافٍ.', requiresPurchase: true, priceMonthly: targetLib.priceMonthly }, 402);
          }
          nextCredits -= 1;
        } else if (body.unlockMethod === 'mock_purchase') {
          if (platSettings.monetizationEnabled && !platSettings.freeLaunchMode) {
            return jsonResponse({ error: 'التفعيل التجريبي للمكتبات معطّل أثناء تفعيل الدفع الحقيقي.' }, 403);
          }
          const purRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'purchases', {
            method: 'POST',
            body: JSON.stringify({
              teacher_id: authUser.id,
              plan_id: targetLib.id,
              plan_name: `مكتبة: ${targetLib.nameAr}`,
              amount: targetLib.priceMonthly,
              currency: 'USD',
              payment_method: 'Mock Library Unlock (تجريبي)',
              status: 'paid',
              is_mock_checkout: true,
              invoice_number: `LIB-${Date.now().toString().slice(-6)}`,
            }),
          });
          billedPurchase = Array.isArray(purRes.data) && purRes.data[0] ? mapPurchaseRow(purRes.data[0]) : null;
        } else {
          return jsonResponse({
            error: `هذه مكتبة متقدمة مدفوعة ($${targetLib.priceMonthly}/شهرياً).`,
            requiresPurchase: true,
            priceMonthly: targetLib.priceMonthly,
          }, 402);
        }
      }

      const next = Array.from(new Set([...current, slug]));
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(authUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ installed_libraries: next, exam_credits: nextCredits }),
      });
      const refreshed = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
      return jsonResponse({
        user: refreshed.profile ? buildUserProfile(refreshed.profile, refreshed.teacher, authUser) : null,
        installedSlugs: next,
        installedLibraries: next,
        purchase: billedPurchase,
      });
    } else {
      const body = (await request.json().catch(() => ({}))) as { deleteDrawings?: boolean };
      const next = current.filter((s) => s !== slug);
      await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(authUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ installed_libraries: next }),
      });
      if (body.deleteDrawings) {
        const shapeTable =
          slug === 'plane_geometry'
            ? 'geometry_shapes'
            : slug === 'physics_circuits'
            ? 'physics_shapes'
            : slug === 'chemistry_organic'
            ? 'chemistry_shapes'
            : slug === 'algebra_studio'
            ? 'algebra_shapes'
            : slug === 'booklets_studio'
            ? 'booklets'
            : null;
        if (shapeTable) {
          await supaRest(cfg.url, cfg.serviceKey, `${shapeTable}?teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
        }
        if (slug === 'booklets_studio') {
          await supaRest(cfg.url, cfg.serviceKey, `booklet_exports?teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
        }
      }
      const refreshed = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
      return jsonResponse({
        user: refreshed.profile ? buildUserProfile(refreshed.profile, refreshed.teacher, authUser) : null,
        installedSlugs: next,
        installedLibraries: next,
      });
    }
  }

  // ==================== EXAMS ====================
  if (path === '/api/exams' && method === 'GET') {
    const [exRes, qRes, vRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exams?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`),
      supaRest<Array<{ exam_id?: string }>>(cfg.url, cfg.serviceKey, `questions?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=exam_id`),
      supaRest<Array<{ exam_id?: string }>>(cfg.url, cfg.serviceKey, `exam_versions?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=exam_id`),
    ]);
    const qCounts = new Map<string, number>();
    (Array.isArray(qRes.data) ? qRes.data : []).forEach((q) => {
      if (q.exam_id) qCounts.set(q.exam_id, (qCounts.get(q.exam_id) || 0) + 1);
    });
    const vCounts = new Map<string, number>();
    (Array.isArray(vRes.data) ? vRes.data : []).forEach((v) => {
      if (v.exam_id) vCounts.set(v.exam_id, (vCounts.get(v.exam_id) || 0) + 1);
    });
    const exams = (Array.isArray(exRes.data) ? exRes.data : []).map((row) =>
      mapExamRow(row, qCounts.get(String(row.id)) || 0, vCounts.get(String(row.id)) || 0)
    );
    return jsonResponse({ exams });
  }

  if (path === '/api/exams' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const lang = body.language === 'en' ? 'en' : 'ar';
    const title = cleanText(body.title, 200) || (lang === 'en' ? 'New Examination' : 'امتحان جديد');
    const subject = cleanText(body.subject, 160) || teacher?.specialization || 'المادة الدراسية';
    const gradeLevel = cleanText(body.gradeLevel, 160) || (lang === 'en' ? 'Grade 10' : 'الفرقة الأولى');
    const durationMinutes = Math.max(5, Math.min(600, Number(body.durationMinutes) || 90));
    const totalMarks = Math.max(1, Number(body.totalMarks) || 50);
    const sections =
      Array.isArray(body.sections) && body.sections.length > 0
        ? body.sections
        : [{ id: `sec_${crypto.randomUUID().slice(0, 8)}`, title: lang === 'en' ? 'Section 1: Core Questions' : 'القسم الأول: الأسئلة الأساسية', orderIndex: 0 }];
    const templateConfig =
      body.template && typeof body.template === 'object' && Object.keys(body.template as object).length > 0
        ? body.template
        : buildDefaultTemplateFallback(title, subject, gradeLevel, durationMinutes, totalMarks, lang, teacher?.institution || '', profile.full_name);

    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'exams', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        title,
        subject,
        grade_level: gradeLevel,
        duration_minutes: durationMinutes,
        total_marks: totalMarks,
        language: lang,
        description: cleanText(body.description, 1000),
        folder_color: cleanHexColor(body.folderColor, '#1d4ed8'),
        sections,
        template_config: templateConfig,
      }),
    });
    if (!created.ok || !Array.isArray(created.data) || !created.data[0]) {
      return jsonResponse({ error: 'تعذر حفظ مجلد الامتحان في Supabase.' }, created.status || 500);
    }
    return jsonResponse({ exam: mapExamRow(created.data[0], 0, 0) }, 201);
  }

  const examDupMatch = path.match(/^\/api\/exams\/([a-zA-Z0-9_-]+)\/duplicate$/);
  if (examDupMatch && method === 'POST') {
    const eid = examDupMatch[1];
    const [srcExRes, srcQRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exams?id=eq.${encodeURIComponent(eid)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `questions?exam_id=eq.${encodeURIComponent(eid)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=order_index.asc`),
    ]);
    const sourceRow = Array.isArray(srcExRes.data) && srcExRes.data[0];
    if (!sourceRow) return jsonResponse({ error: 'Exam folder not found.' }, 404);
    const source = mapExamRow(sourceRow);
    const suffix = source.language === 'en' ? ' (Copy)' : ' (نسخة)';
    const createdEx = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'exams', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        title: `${source.title}${suffix}`,
        subject: source.subject,
        grade_level: source.gradeLevel,
        duration_minutes: source.durationMinutes,
        total_marks: source.totalMarks,
        language: source.language,
        description: source.description || '',
        folder_color: source.folderColor,
        sections: source.sections,
        template_config: source.template,
        is_locked: false,
      }),
    });
    const newExamRow = Array.isArray(createdEx.data) && createdEx.data[0];
    if (!newExamRow) return jsonResponse({ error: 'Failed to duplicate exam.' }, 500);
    const newExamId = String(newExamRow.id);
    const sourceQs = Array.isArray(srcQRes.data) ? srcQRes.data : [];
    let clonedQs: unknown[] = [];
    if (sourceQs.length > 0) {
      const clonePayload = sourceQs.map((q, idx) => ({
        teacher_id: authUser.id,
        exam_id: newExamId,
        section_id: q.section_id || null,
        order_index: idx,
        type: q.type,
        stem_html: q.stem_html,
        image_url: q.image_url,
        image_size: q.image_size,
        geometry_shape_id: q.geometry_shape_id,
        geometry_placement: q.geometry_placement,
        geometry_scene: q.geometry_scene,
        physics_shape_id: q.physics_shape_id,
        physics_placement: q.physics_placement,
        physics_scene: q.physics_scene,
        chemistry_shape_id: q.chemistry_shape_id,
        chemistry_placement: q.chemistry_placement,
        chemistry_scene: q.chemistry_scene,
        algebra_shape_id: q.algebra_shape_id,
        algebra_placement: q.algebra_placement,
        algebra_scale_pct: q.algebra_scale_pct,
        algebra_scene: q.algebra_scene,
        marks: q.marks,
        difficulty: q.difficulty,
        bloom_level: q.bloom_level,
        subject: q.subject,
        grade_level: q.grade_level,
        language: q.language,
        tags: q.tags,
        learning_objective: q.learning_objective,
        payload: q.payload,
        model_answer_html: q.model_answer_html,
        rubric_html: q.rubric_html,
        answer_space_lines: q.answer_space_lines,
        drawing_box_height_mm: q.drawing_box_height_mm,
        force_new_page_before: q.force_new_page_before,
        isolate_on_own_page: q.isolate_on_own_page,
      }));
      const qIns = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'questions', {
        method: 'POST',
        body: JSON.stringify(clonePayload),
      });
      clonedQs = Array.isArray(qIns.data) ? qIns.data.map(mapQuestionRow) : [];
    }
    return jsonResponse({ exam: mapExamRow(newExamRow, clonedQs.length, 0), questions: clonedQs }, 201);
  }

  const examMatch = path.match(/^\/api\/exams\/([a-zA-Z0-9_-]+)$/);
  if (examMatch) {
    const eid = encodeURIComponent(examMatch[1]);
    if (method === 'PUT') {
      const curRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exams?id=eq.${eid}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`);
      const existing = Array.isArray(curRes.data) && curRes.data[0];
      if (!existing) return jsonResponse({ error: 'Exam folder not found.' }, 404);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const isPureUnlock = body.isLocked === false && Object.keys(body).length > 0 && Object.keys(body).every((k) => k === 'isLocked');
      if (existing.is_locked && !isPureUnlock) {
        return jsonResponse({ error: 'هذا الامتحان مقفل لحماية السرية. قم بإلغاء القفل أولاً قبل التعديل.' }, 423);
      }

      const updated = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `exams?id=eq.${eid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: body.title !== undefined ? cleanText(body.title, 200) : undefined,
            subject: body.subject !== undefined ? cleanText(body.subject, 160) : undefined,
            grade_level: body.gradeLevel !== undefined ? cleanText(body.gradeLevel, 160) : undefined,
            duration_minutes: body.durationMinutes !== undefined ? Math.max(5, Math.min(600, Number(body.durationMinutes) || 90)) : undefined,
            total_marks: body.totalMarks !== undefined ? Math.max(1, Number(body.totalMarks) || 50) : undefined,
            language: body.language === 'en' || body.language === 'ar' ? body.language : undefined,
            description: body.description !== undefined ? cleanText(body.description, 1000) : undefined,
            folder_color: body.folderColor !== undefined ? cleanHexColor(body.folderColor, '#1d4ed8') : undefined,
            sections: Array.isArray(body.sections) ? body.sections : undefined,
            template_config: body.template !== undefined ? body.template : undefined,
            is_locked: typeof body.isLocked === 'boolean' ? body.isLocked : undefined,
            updated_at: new Date().toISOString(),
          }),
        }
      );
      return jsonResponse({ exam: Array.isArray(updated.data) && updated.data[0] ? mapExamRow(updated.data[0]) : null });
    }
    if (method === 'DELETE') {
      const curRes = await supaRest<Array<{ is_locked?: boolean }>>(cfg.url, cfg.serviceKey, `exams?id=eq.${eid}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=is_locked&limit=1`);
      if (Array.isArray(curRes.data) && curRes.data[0]?.is_locked) {
        return jsonResponse({ error: 'مجلد الامتحان مقفل حالياً لحمايته. قم بإلغاء القفل أولاً قبل الحذف.' }, 423);
      }
      await supaRest(cfg.url, cfg.serviceKey, `exams?id=eq.${eid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
      return jsonResponse({ ok: true });
    }
  }

  // ==================== QUESTION BANKS ====================
  if (path === '/api/question-banks' && method === 'GET') {
    const [bRes, qRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `question_banks?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `questions?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=bank_id,difficulty,image_url,geometry_scene,physics_scene,chemistry_scene,algebra_scene`),
    ]);
    const allQs = Array.isArray(qRes.data) ? qRes.data : [];
    const banks = (Array.isArray(bRes.data) ? bRes.data : []).map((b) => {
      const bQs = allQs.filter((q) => String(q.bank_id || '') === String(b.id));
      return mapBankRow(b, {
        questionCount: bQs.length,
        mediaCount: bQs.filter((q) => Boolean(q.image_url || q.geometry_scene || q.physics_scene || q.chemistry_scene || q.algebra_scene)).length,
        easyCount: bQs.filter((q) => q.difficulty === 'easy').length,
        mediumCount: bQs.filter((q) => q.difficulty === 'medium').length,
        hardCount: bQs.filter((q) => q.difficulty === 'hard').length,
      });
    });
    return jsonResponse({ banks });
  }

  if (path === '/api/question-banks' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const title = cleanText(body.title, 200);
    if (!title) return jsonResponse({ error: 'عنوان بنك الأسئلة مطلوب.' }, 400);
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'question_banks', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        title,
        subject: cleanText(body.subject, 160) || teacher?.specialization || '',
        grade_level: cleanText(body.gradeLevel, 160),
        institution: body.institution ? cleanText(body.institution, 200) : null,
        chapter: body.chapter ? cleanText(body.chapter, 160) : null,
        description: body.description ? cleanText(body.description, 1000) : null,
        language: body.language === 'en' ? 'en' : 'ar',
        bank_color: cleanHexColor(body.bankColor, '#0284c7'),
      }),
    });
    return jsonResponse({ bank: Array.isArray(res.data) && res.data[0] ? mapBankRow(res.data[0], { questionCount: 0 }) : null }, res.ok ? 201 : res.status);
  }

  const bankConvertMatch = path.match(/^\/api\/question-banks\/([a-zA-Z0-9_-]+)\/convert-to-exam$/);
  if (bankConvertMatch && method === 'POST') {
    const bid = bankConvertMatch[1];
    const [bRes, qRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `question_banks?id=eq.${encodeURIComponent(bid)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `questions?bank_id=eq.${encodeURIComponent(bid)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=order_index.asc`),
    ]);
    const bankRow = Array.isArray(bRes.data) && bRes.data[0];
    if (!bankRow) return jsonResponse({ error: 'بنك الأسئلة غير موجود.' }, 404);
    const bank = mapBankRow(bankRow);
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      subject?: string;
      gradeLevel?: string;
      durationMinutes?: number;
      totalMarks?: number;
      language?: 'ar' | 'en';
      folderColor?: string;
      questionIds?: string[];
    };
    const bankQs = Array.isArray(qRes.data) ? qRes.data : [];
    const selectedIds = Array.isArray(body.questionIds) && body.questionIds.length > 0 ? new Set(body.questionIds) : null;
    const sourceQs = selectedIds ? bankQs.filter((q) => selectedIds.has(String(q.id))) : bankQs;
    const computedMarks = sourceQs.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
    const examLang = body.language === 'en' || body.language === 'ar' ? body.language : bank.language;
    const examTitle = cleanText(body.title, 200) || bank.title;
    const examSubject = cleanText(body.subject, 160) || bank.subject || teacher?.specialization || '';
    const examGrade = cleanText(body.gradeLevel, 160) || bank.gradeLevel || '';
    const durationMinutes = Math.max(5, Math.min(600, Number(body.durationMinutes) || 90));
    const totalMarks = Number(body.totalMarks) > 0 ? Number(body.totalMarks) : Math.max(10, computedMarks || 50);
    const defaultSecId = `sec_${crypto.randomUUID().slice(0, 8)}`;
    const sections = [{ id: defaultSecId, title: examLang === 'en' ? 'Section 1: Exam Questions' : 'القسم الأول: أسئلة الامتحان', orderIndex: 0 }];
    const templateConfig = buildDefaultTemplateFallback(examTitle, examSubject, examGrade, durationMinutes, totalMarks, examLang, bank.institution || teacher?.institution || '', profile.full_name);

    const exRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'exams', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        title: examTitle,
        subject: examSubject,
        grade_level: examGrade,
        duration_minutes: durationMinutes,
        total_marks: totalMarks,
        language: examLang,
        description: bank.description || `تم توليد هذا الامتحان من بنك الأسئلة: ${bank.title}`,
        folder_color: cleanHexColor(body.folderColor, bank.bankColor || '#1d4ed8'),
        sections,
        template_config: templateConfig,
      }),
    });
    const newEx = Array.isArray(exRes.data) && exRes.data[0];
    if (!newEx) return jsonResponse({ error: 'تعذر تحويل البنك إلى امتحان.' }, 500);
    const newExamId = String(newEx.id);

    if (sourceQs.length > 0) {
      const clonedRows = sourceQs.map((sq, idx) => ({
        teacher_id: authUser.id,
        exam_id: newExamId,
        bank_id: null,
        section_id: defaultSecId,
        order_index: idx,
        source_bank_question_id: asUuidOrNull(sq.id),
        type: sq.type,
        stem_html: sq.stem_html,
        image_url: sq.image_url,
        image_size: sq.image_size,
        geometry_shape_id: sq.geometry_shape_id,
        geometry_placement: sq.geometry_placement,
        geometry_scene: sq.geometry_scene,
        physics_shape_id: sq.physics_shape_id,
        physics_placement: sq.physics_placement,
        physics_scene: sq.physics_scene,
        chemistry_shape_id: sq.chemistry_shape_id,
        chemistry_placement: sq.chemistry_placement,
        chemistry_scene: sq.chemistry_scene,
        algebra_shape_id: sq.algebra_shape_id,
        algebra_placement: sq.algebra_placement,
        algebra_scale_pct: sq.algebra_scale_pct,
        algebra_scene: sq.algebra_scene,
        marks: sq.marks,
        difficulty: sq.difficulty,
        bloom_level: sq.bloom_level,
        subject: sq.subject,
        grade_level: sq.grade_level,
        language: sq.language,
        tags: sq.tags,
        learning_objective: sq.learning_objective,
        payload: sq.payload,
        model_answer_html: sq.model_answer_html,
        rubric_html: sq.rubric_html,
        answer_space_lines: sq.answer_space_lines,
        drawing_box_height_mm: sq.drawing_box_height_mm,
        force_new_page_before: sq.force_new_page_before,
        isolate_on_own_page: sq.isolate_on_own_page,
      }));
      await supaRest(cfg.url, cfg.serviceKey, 'questions', { method: 'POST', body: JSON.stringify(clonedRows) });
    }
    return jsonResponse({ exam: mapExamRow(newEx, sourceQs.length, 0), clonedCount: sourceQs.length }, 201);
  }

  const bankMatch = path.match(/^\/api\/question-banks\/([a-zA-Z0-9_-]+)$/);
  if (bankMatch) {
    const bid = encodeURIComponent(bankMatch[1]);
    if (method === 'PUT') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const upd = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `question_banks?id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: body.title !== undefined ? cleanText(body.title, 200) : undefined,
          subject: body.subject !== undefined ? cleanText(body.subject, 160) : undefined,
          grade_level: body.gradeLevel !== undefined ? cleanText(body.gradeLevel, 160) : undefined,
          institution: body.institution !== undefined ? cleanText(body.institution, 200) : undefined,
          chapter: body.chapter !== undefined ? cleanText(body.chapter, 160) : undefined,
          description: body.description !== undefined ? cleanText(body.description, 1000) : undefined,
          language: body.language === 'en' ? 'en' : body.language === 'ar' ? 'ar' : undefined,
          bank_color: body.bankColor !== undefined ? cleanHexColor(body.bankColor, '#0284c7') : undefined,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!Array.isArray(upd.data) || !upd.data[0]) return jsonResponse({ error: 'بنك الأسئلة غير موجود.' }, 404);
      return jsonResponse({ bank: mapBankRow(upd.data[0]) });
    }
    if (method === 'DELETE') {
      const mode = url.searchParams.get('mode') === 'delete_questions' ? 'delete_questions' : 'detach';
      if (mode === 'delete_questions') {
        await supaRest(cfg.url, cfg.serviceKey, `questions?bank_id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}&exam_id=is.null`, { method: 'DELETE' });
      }
      await supaRest(cfg.url, cfg.serviceKey, `questions?bank_id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ bank_id: null }),
      });
      await supaRest(cfg.url, cfg.serviceKey, `question_banks?id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
      return jsonResponse({ ok: true });
    }
  }

  // ==================== QUESTIONS ====================
  if (path === '/api/questions' && method === 'GET') {
    const examId = cleanText(url.searchParams.get('examId') || '', 80);
    const bankId = cleanText(url.searchParams.get('bankId') || '', 80);
    let query = `questions?teacher_id=eq.${encodeURIComponent(authUser.id)}`;
    if (examId) query += `&exam_id=eq.${encodeURIComponent(examId)}`;
    if (bankId) query += `&bank_id=eq.${encodeURIComponent(bankId)}`;
    query += '&select=*&order=order_index.asc,created_at.asc';
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, query);
    return jsonResponse({ questions: Array.isArray(res.data) ? res.data.map(mapQuestionRow) : [] });
  }

  if (path === '/api/questions' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const stemHtml = sanitizeRichHtmlServer(body.stemHtml, 60000);
    const modelAnswerHtml = sanitizeRichHtmlServer(body.modelAnswerHtml, 30000);
    if (!stemHtml.trim() || !modelAnswerHtml.trim()) {
      return jsonResponse({ error: 'Question text and Model Answer are required.' }, 400);
    }

    const examId = asUuidOrNull(body.examId);
    const bankId = asUuidOrNull(body.bankId);
    if (examId) {
      const exCheck = await supaRest<Array<{ id: string; is_locked?: boolean }>>(
        cfg.url,
        cfg.serviceKey,
        `exams?id=eq.${encodeURIComponent(examId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id,is_locked&limit=1`
      );
      if (!Array.isArray(exCheck.data) || !exCheck.data[0]) {
        return jsonResponse({ error: 'Target exam folder not found or unauthorized.' }, 403);
      }
      if (exCheck.data[0].is_locked) {
        return jsonResponse({ error: 'هذا الامتحان مقفل لحماية السرية. قم بإلغاء القفل أولاً لإضافة أسئلة.' }, 423);
      }
    }
    if (bankId) {
      const bkCheck = await supaRest<Array<{ id: string }>>(
        cfg.url,
        cfg.serviceKey,
        `question_banks?id=eq.${encodeURIComponent(bankId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
      );
      if (!Array.isArray(bkCheck.data) || !bkCheck.data[0]) {
        return jsonResponse({ error: 'Target question bank not found or unauthorized.' }, 403);
      }
    }

    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'questions', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        exam_id: examId,
        bank_id: bankId,
        section_id: body.sectionId ? cleanText(body.sectionId, 80) : null,
        order_index: Number.isFinite(Number(body.orderIndex)) ? Number(body.orderIndex) : 0,
        source_bank_question_id: asUuidOrNull(body.sourceBankQuestionId),
        type: cleanText(body.type, 60) || 'mcq_single',
        stem_html: stemHtml,
        image_url: body.imageUrl ? cleanText(body.imageUrl, 300) : null,
        image_size: cleanText(body.imageSize, 20) || 'medium',
        geometry_shape_id: asUuidOrNull(body.geometryShapeId),
        geometry_placement: body.geometryPlacement ? cleanText(body.geometryPlacement, 20) : 'below',
        geometry_scene: body.geometryScene ?? null,
        physics_shape_id: asUuidOrNull(body.physicsShapeId),
        physics_placement: body.physicsPlacement ? cleanText(body.physicsPlacement, 20) : 'below',
        physics_scene: body.physicsScene ?? null,
        chemistry_shape_id: asUuidOrNull(body.chemistryShapeId),
        chemistry_placement: body.chemistryPlacement ? cleanText(body.chemistryPlacement, 20) : 'below',
        chemistry_scene: body.chemistryScene ?? null,
        algebra_shape_id: asUuidOrNull(body.algebraShapeId),
        algebra_placement: body.algebraPlacement ? cleanText(body.algebraPlacement, 20) : 'below',
        algebra_scale_pct: body.algebraScalePct !== undefined ? Number(body.algebraScalePct) : 60,
        algebra_scene: body.algebraScene ?? null,
        marks: Math.max(0.25, Number(body.marks) || 1),
        difficulty: ['easy', 'medium', 'hard'].includes(String(body.difficulty)) ? body.difficulty : 'medium',
        bloom_level: cleanText(body.bloomLevel, 30) || 'understand',
        subject: cleanText(body.subject, 160) || teacher?.specialization || '',
        grade_level: cleanText(body.gradeLevel, 160),
        language: body.language === 'en' ? 'en' : 'ar',
        tags: Array.isArray(body.tags) ? body.tags.slice(0, 20).map((t) => cleanText(t, 40)).filter(Boolean) : [],
        learning_objective: body.learningObjective ? cleanText(body.learningObjective, 400) : null,
        payload: buildQuestionPayload(body),
        model_answer_html: modelAnswerHtml,
        rubric_html: typeof body.rubricHtml === 'string' && body.rubricHtml.trim() ? sanitizeRichHtmlServer(body.rubricHtml, 20000) : null,
        answer_space_lines: Number.isFinite(Number(body.answerSpaceLines)) ? Number(body.answerSpaceLines) : 0,
        drawing_box_height_mm: Number.isFinite(Number(body.drawingBoxHeightMm)) ? Number(body.drawingBoxHeightMm) : 0,
        force_new_page_before: Boolean(body.forceNewPageBefore),
        isolate_on_own_page: Boolean(body.isolateOnOwnPage),
      }),
    });
    if (!created.ok || !Array.isArray(created.data) || !created.data[0]) {
      return jsonResponse({ error: 'تعذر حفظ السؤال في Supabase.' }, created.status || 500);
    }
    return jsonResponse({ question: mapQuestionRow(created.data[0]) }, 201);
  }

  if (path === '/api/questions/bulk' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      examId?: string;
      bankId?: string;
      sectionId?: string;
      items?: Array<Record<string, unknown>>;
      questions?: Array<Record<string, unknown>>;
    };
    const rawItems = Array.isArray(body.items) && body.items.length > 0 ? body.items : Array.isArray(body.questions) ? body.questions : [];
    const items = rawItems.slice(0, 100);
    if (items.length === 0) return jsonResponse({ error: 'No questions supplied for import.' }, 400);
    const targetExamId = asUuidOrNull(body.examId);
    const targetBankId = asUuidOrNull(body.bankId);
    if (targetExamId) {
      const exCheck = await supaRest<Array<{ id: string; is_locked?: boolean }>>(
        cfg.url,
        cfg.serviceKey,
        `exams?id=eq.${encodeURIComponent(targetExamId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id,is_locked&limit=1`
      );
      if (!Array.isArray(exCheck.data) || !exCheck.data[0]) {
        return jsonResponse({ error: 'Target exam folder not found or unauthorized.' }, 403);
      }
      if (exCheck.data[0].is_locked) {
        return jsonResponse({ error: 'هذا الامتحان مقفل لحماية السرية. قم بإلغاء القفل أولاً.' }, 423);
      }
    }
    const ownedBanksRes = await supaRest<Array<{ id: string }>>(
      cfg.url,
      cfg.serviceKey,
      `question_banks?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id`
    );
    const ownedBankIds = new Set(Array.isArray(ownedBanksRes.data) ? ownedBanksRes.data.map((b) => b.id) : []);
    if (targetBankId && !ownedBankIds.has(targetBankId)) {
      return jsonResponse({ error: 'Target question bank not found or unauthorized.' }, 403);
    }

    const rows = items
      .map((it, idx) => {
        const cleanStem = sanitizeRichHtmlServer(it.stemHtml, 60000);
        if (!cleanStem.trim()) return null;
        const itemBankId = asUuidOrNull(it.bankId);
        const safeBankId = targetBankId || (itemBankId && ownedBankIds.has(itemBankId) ? itemBankId : null);
        const cleanAns = sanitizeRichHtmlServer(it.modelAnswerHtml, 30000);
        return {
          teacher_id: authUser.id,
          exam_id: targetExamId,
          bank_id: safeBankId,
          section_id: it.sectionId ? cleanText(it.sectionId, 80) : body.sectionId ? cleanText(body.sectionId, 80) : null,
          order_index: Number.isFinite(Number(it.orderIndex)) ? Number(it.orderIndex) : idx,
          type: cleanText(it.type, 60) || 'mcq_single',
          stem_html: cleanStem,
          image_url: it.imageUrl ? cleanText(it.imageUrl, 300) : null,
          image_size: cleanText(it.imageSize, 20) || 'medium',
          marks: Math.max(0.25, Number(it.marks) || 1),
          difficulty: ['easy', 'medium', 'hard'].includes(String(it.difficulty)) ? it.difficulty : 'medium',
          bloom_level: cleanText(it.bloomLevel, 30) || 'understand',
          subject: cleanText(it.subject, 160),
          grade_level: cleanText(it.gradeLevel, 160),
          language: it.language === 'en' ? 'en' : 'ar',
          tags: Array.isArray(it.tags) ? it.tags.slice(0, 20).map((t) => cleanText(t, 40)).filter(Boolean) : [],
          payload: buildQuestionPayload(it),
          model_answer_html: cleanAns.trim() ? cleanAns : '<p>-</p>',
          answer_space_lines: Number.isFinite(Number(it.answerSpaceLines)) ? Number(it.answerSpaceLines) : 0,
          drawing_box_height_mm: Number.isFinite(Number(it.drawingBoxHeightMm)) ? Number(it.drawingBoxHeightMm) : 0,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
    if (rows.length === 0) return jsonResponse({ error: 'No valid questions supplied for import.' }, 400);
    const inserted = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'questions', {
      method: 'POST',
      body: JSON.stringify(rows),
    });
    const mapped = Array.isArray(inserted.data) ? inserted.data.map(mapQuestionRow) : [];
    return jsonResponse({ questions: mapped, count: mapped.length }, inserted.ok ? 201 : inserted.status);
  }

  if (path === '/api/questions/reorder' && method === 'PUT') {
    const body = (await request.json().catch(() => ({}))) as { examId?: string; orderedQuestionIds?: string[]; questionIds?: string[] };
    const ids = Array.isArray(body.orderedQuestionIds) ? body.orderedQuestionIds : Array.isArray(body.questionIds) ? body.questionIds : null;
    if (!body.examId || !ids) return jsonResponse({ error: 'Invalid reorder request.' }, 400);
    await Promise.all(
      ids.slice(0, 300).map((qid, idx) =>
        supaRest(cfg.url, cfg.serviceKey, `questions?id=eq.${encodeURIComponent(qid)}&exam_id=eq.${encodeURIComponent(body.examId!)}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ order_index: idx, updated_at: new Date().toISOString() }),
        })
      )
    );
    return jsonResponse({ ok: true });
  }

  const qMatch = path.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)$/);
  if (qMatch) {
    const qid = encodeURIComponent(qMatch[1]);
    if (method === 'PUT') {
      const existingRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `questions?id=eq.${qid}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`);
      const existing = Array.isArray(existingRes.data) && existingRes.data[0];
      if (!existing) return jsonResponse({ error: 'Question not found.' }, 404);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const nextPayload = buildQuestionPayload(body, (existing.payload as Record<string, unknown>) || {});
      const patchBody: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
        payload: nextPayload,
      };
      if (body.examId !== undefined) {
        const nextExamId = asUuidOrNull(body.examId);
        if (nextExamId) {
          const exCheck = await supaRest<Array<{ id: string }>>(
            cfg.url,
            cfg.serviceKey,
            `exams?id=eq.${encodeURIComponent(nextExamId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
          );
          if (!Array.isArray(exCheck.data) || !exCheck.data[0]) {
            return jsonResponse({ error: 'Target exam folder not found or unauthorized.' }, 403);
          }
        }
        patchBody.exam_id = nextExamId;
      }
      if (body.bankId !== undefined) {
        const nextBankId = asUuidOrNull(body.bankId);
        if (nextBankId) {
          const bkCheck = await supaRest<Array<{ id: string }>>(
            cfg.url,
            cfg.serviceKey,
            `question_banks?id=eq.${encodeURIComponent(nextBankId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
          );
          if (!Array.isArray(bkCheck.data) || !bkCheck.data[0]) {
            return jsonResponse({ error: 'Target question bank not found or unauthorized.' }, 403);
          }
        }
        patchBody.bank_id = nextBankId;
      }
      if (body.sectionId !== undefined) patchBody.section_id = body.sectionId ? cleanText(body.sectionId, 80) : null;
      if (body.orderIndex !== undefined) patchBody.order_index = Number(body.orderIndex);
      if (body.type !== undefined) patchBody.type = cleanText(body.type, 60);
      if (body.stemHtml !== undefined) patchBody.stem_html = sanitizeRichHtmlServer(body.stemHtml, 60000);
      if (body.imageUrl !== undefined) patchBody.image_url = body.imageUrl ? cleanText(body.imageUrl, 300) : null;
      if (body.imageSize !== undefined) patchBody.image_size = cleanText(body.imageSize, 20);
      if (body.geometryShapeId !== undefined) patchBody.geometry_shape_id = asUuidOrNull(body.geometryShapeId);
      if (body.geometryPlacement !== undefined) patchBody.geometry_placement = cleanText(body.geometryPlacement, 20);
      if (body.geometryScene !== undefined) patchBody.geometry_scene = body.geometryScene;
      if (body.physicsShapeId !== undefined) patchBody.physics_shape_id = asUuidOrNull(body.physicsShapeId);
      if (body.physicsPlacement !== undefined) patchBody.physics_placement = cleanText(body.physicsPlacement, 20);
      if (body.physicsScene !== undefined) patchBody.physics_scene = body.physicsScene;
      if (body.chemistryShapeId !== undefined) patchBody.chemistry_shape_id = asUuidOrNull(body.chemistryShapeId);
      if (body.chemistryPlacement !== undefined) patchBody.chemistry_placement = cleanText(body.chemistryPlacement, 20);
      if (body.chemistryScene !== undefined) patchBody.chemistry_scene = body.chemistryScene;
      if (body.algebraShapeId !== undefined) patchBody.algebra_shape_id = asUuidOrNull(body.algebraShapeId);
      if (body.algebraPlacement !== undefined) patchBody.algebra_placement = cleanText(body.algebraPlacement, 20);
      if (body.algebraScalePct !== undefined) patchBody.algebra_scale_pct = Number(body.algebraScalePct);
      if (body.algebraScene !== undefined) patchBody.algebra_scene = body.algebraScene;
      if (body.marks !== undefined) patchBody.marks = Math.max(0.25, Number(body.marks) || 1);
      if (body.difficulty !== undefined && ['easy', 'medium', 'hard'].includes(String(body.difficulty))) patchBody.difficulty = body.difficulty;
      if (body.bloomLevel !== undefined) patchBody.bloom_level = cleanText(body.bloomLevel, 30);
      if (body.subject !== undefined) patchBody.subject = cleanText(body.subject, 160);
      if (body.gradeLevel !== undefined) patchBody.grade_level = cleanText(body.gradeLevel, 160);
      if (body.language !== undefined) patchBody.language = body.language === 'en' ? 'en' : 'ar';
      if (Array.isArray(body.tags)) patchBody.tags = body.tags.slice(0, 20).map((t) => cleanText(t, 40)).filter(Boolean);
      if (body.learningObjective !== undefined) patchBody.learning_objective = body.learningObjective ? cleanText(body.learningObjective, 400) : null;
      if (body.modelAnswerHtml !== undefined) patchBody.model_answer_html = sanitizeRichHtmlServer(body.modelAnswerHtml, 30000);
      if (body.rubricHtml !== undefined) patchBody.rubric_html = typeof body.rubricHtml === 'string' && body.rubricHtml.trim() ? sanitizeRichHtmlServer(body.rubricHtml, 20000) : null;
      if (body.answerSpaceLines !== undefined) patchBody.answer_space_lines = Number(body.answerSpaceLines) || 0;
      if (body.drawingBoxHeightMm !== undefined) patchBody.drawing_box_height_mm = Number(body.drawingBoxHeightMm) || 0;
      if (typeof body.forceNewPageBefore === 'boolean') patchBody.force_new_page_before = body.forceNewPageBefore;
      if (typeof body.isolateOnOwnPage === 'boolean') patchBody.isolate_on_own_page = body.isolateOnOwnPage;

      const updRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `questions?id=eq.${qid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patchBody),
      });
      return jsonResponse({ question: Array.isArray(updRes.data) && updRes.data[0] ? mapQuestionRow(updRes.data[0]) : null });
    }
    if (method === 'DELETE') {
      await supaRest(cfg.url, cfg.serviceKey, `questions?id=eq.${qid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
      return jsonResponse({ ok: true });
    }
  }

  // ==================== VERSIONS (PERSISTED TO exam_versions) ====================
  if (path === '/api/versions' && method === 'GET') {
    const examId = cleanText(url.searchParams.get('examId') || '', 80);
    const examFilter = examId ? `&exam_id=eq.${encodeURIComponent(examId)}` : '';
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exam_versions?teacher_id=eq.${encodeURIComponent(authUser.id)}${examFilter}&select=*&order=created_at.desc`);
    return jsonResponse({ versions: Array.isArray(res.data) ? res.data.map(mapVersionRow) : [] });
  }

  if (path === '/api/versions/batch' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { examId?: string; versions?: Array<Record<string, unknown>> };
    const examId = cleanText(body.examId, 80);
    if (!examId || !Array.isArray(body.versions) || body.versions.length === 0) {
      return jsonResponse({ error: 'Invalid version batch payload.' }, 400);
    }
    const examCheck = await supaRest<Array<{ id: string; is_locked?: boolean }>>(
      cfg.url,
      cfg.serviceKey,
      `exams?id=eq.${encodeURIComponent(examId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id,is_locked&limit=1`
    );
    if (!examCheck.ok || !Array.isArray(examCheck.data) || examCheck.data.length === 0) {
      return jsonResponse({ error: 'Exam folder not found.' }, 403);
    }
    if (examCheck.data[0].is_locked) {
      return jsonResponse({ error: 'مجلد الامتحان مقفل حالياً لحماية النماذج المعتمدة.' }, 423);
    }

    await supaRest(cfg.url, cfg.serviceKey, `exam_versions?exam_id=eq.${encodeURIComponent(examId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'DELETE',
    });

    const rows = [];
    for (let i = 0; i < body.versions.slice(0, 24).length; i++) {
      const v = body.versions[i];
      const label = cleanText(v.versionLabel, 40) || String(i + 1);
      const seed = Number.isFinite(Number(v.seed)) ? Number(v.seed) : i + 1;
      const integrityHash = await computeIntegrityDigest(cfg.secret, examId, label, seed);
      rows.push({
        exam_id: examId,
        teacher_id: authUser.id,
        version_label: label,
        seed,
        integrity_hash: integrityHash,
        strategy: cleanText(v.strategy, 40) || 'hybrid',
        questions_snapshot: Array.isArray(v.questions) ? v.questions : [],
        answer_key: sanitizeAnswerKeyEntries(v.answerKey),
        total_marks: Number(v.totalMarks) || 0,
        difficulty_breakdown: v.difficultyBreakdown || { easy: 0, medium: 0, hard: 0 },
      });
    }
    const inserted = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'exam_versions', {
      method: 'POST',
      body: JSON.stringify(rows),
    });
    const saved = Array.isArray(inserted.data) ? inserted.data.map(mapVersionRow) : [];
    await writeAuditEdge(cfg, { id: authUser.id, email: profile.email }, 'VERSIONS_GENERATED', 'exam', examId, `Generated ${saved.length} forms.`);
    return jsonResponse({ versions: saved });
  }

  // ==================== EXAM EXPORTS ARCHIVE ====================
  if (path === '/api/exam-exports' && method === 'GET') {
    const examId = cleanText(url.searchParams.get('examId') || '', 80);
    const filter = examId ? `&exam_id=eq.${encodeURIComponent(examId)}` : '';
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exam_exports?teacher_id=eq.${encodeURIComponent(authUser.id)}${filter}&select=*&order=created_at.desc&limit=40`);
    return jsonResponse({ exports: Array.isArray(res.data) ? res.data.map(mapExportRow) : [] });
  }

  if (path === '/api/exam-exports' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const examId = asUuidOrNull(body.examId);
    if (!examId) return jsonResponse({ error: 'معرّف الامتحان مطلوب لحفظ النسخة في الأرشيف.' }, 400);
    const label = cleanText(body.versionLabel, 40) || 'الأساسية';
    const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : 0;
    const digest = await computeIntegrityDigest(cfg.secret, examId, label, seed);
    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'exam_exports', {
      method: 'POST',
      body: JSON.stringify({
        exam_id: examId,
        teacher_id: authUser.id,
        title: cleanText(body.title, 200) || 'امتحان رسمي',
        version_label: label,
        export_format: ['pdf', 'docx', 'print', 'snapshot'].includes(String(body.exportFormat)) ? body.exportFormat : 'pdf',
        template_name: cleanText(body.templateName, 140),
        template_snapshot: body.templateSnapshot || {},
        exam_language: body.examLanguage === 'en' ? 'en' : 'ar',
        duration_minutes: Math.max(5, Number(body.durationMinutes) || 90),
        total_marks: Math.max(1, Number(body.totalMarks) || 50),
        sections: Array.isArray(body.sections) ? body.sections : [],
        questions: Array.isArray(body.questions) ? body.questions : [],
        answer_key: Array.isArray(body.answerKey) ? body.answerKey : [],
        seed: seed > 0 ? seed : null,
        integrity_digest: digest,
      }),
    });
    return jsonResponse({ exportRecord: Array.isArray(created.data) && created.data[0] ? mapExportRow(created.data[0]) : null }, created.ok ? 201 : created.status);
  }

  const exportMatch = path.match(/^\/api\/exam-exports\/([a-zA-Z0-9_-]+)$/);
  if (exportMatch && method === 'DELETE') {
    await supaRest(cfg.url, cfg.serviceKey, `exam_exports?id=eq.${encodeURIComponent(exportMatch[1])}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
    return jsonResponse({ ok: true });
  }

  // ==================== STEM STUDIOS (GEOMETRY, PHYSICS, CHEMISTRY, ALGEBRA) ====================
  const studioConfigs = [
    { prefix: '/api/geometry-shapes', table: 'geometry_shapes', slug: 'plane_geometry', hasDomain: false, defaultGrade: 'preparatory' },
    { prefix: '/api/physics-shapes', table: 'physics_shapes', slug: 'physics_circuits', hasDomain: true, defaultGrade: 'secondary' },
    { prefix: '/api/chemistry-shapes', table: 'chemistry_shapes', slug: 'chemistry_organic', hasDomain: true, defaultGrade: 'secondary' },
    { prefix: '/api/algebra-shapes', table: 'algebra_shapes', slug: 'algebra_studio', hasDomain: true, defaultGrade: 'secondary' },
  ] as const;

  for (const sc of studioConfigs) {
    if (path === sc.prefix && method === 'GET') {
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `${sc.table}?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
      return jsonResponse({ shapes: Array.isArray(res.data) ? res.data.map((r) => mapShapeRow(r, sc.hasDomain)) : [] });
    }
    if (path === sc.prefix && method === 'POST') {
      const installed = Array.isArray(teacher?.installed_libraries) ? teacher!.installed_libraries : [];
      if (!installed.includes(sc.slug)) {
        return jsonResponse({ error: `يرجى تثبيت المكتبة (${sc.slug}) أولاً من متجر الإضافات.` }, 403);
      }
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      if (!cleanText(body.title, 160) || !body.scene || typeof body.scene !== 'object') {
        return jsonResponse({ error: 'عنوان الشكل وبيانات الرسم مطلوبة.' }, 400);
      }
      const insertRow: Record<string, unknown> = {
        teacher_id: authUser.id,
        title: cleanText(body.title, 160),
        grade_band: cleanText(body.gradeBand, 30) || sc.defaultGrade,
        category: body.category ? cleanText(body.category, 80) : null,
        preset_key: body.presetKey ? cleanText(body.presetKey, 80) : null,
        tags: Array.isArray(body.tags) ? body.tags.slice(0, 15) : [],
        scene: body.scene,
        preview_png_url: body.previewPngUrl ? cleanText(body.previewPngUrl, 300) : null,
        linked_question_id: asUuidOrNull(body.linkedQuestionId),
        linked_exam_id: asUuidOrNull(body.linkedExamId),
      };
      if (sc.hasDomain) {
        insertRow.domain = cleanText((body.scene as Record<string, unknown>).domain ?? body.domain, 60);
      }
      const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, sc.table, {
        method: 'POST',
        body: JSON.stringify(insertRow),
      });
      return jsonResponse({ shape: Array.isArray(created.data) && created.data[0] ? mapShapeRow(created.data[0], sc.hasDomain) : null }, created.ok ? 201 : created.status);
    }

    const itemMatch = path.match(new RegExp(`^${sc.prefix}/([a-zA-Z0-9_-]+)$`));
    if (itemMatch) {
      const sid = encodeURIComponent(itemMatch[1]);
      if (method === 'PUT') {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (body.title !== undefined) patch.title = cleanText(body.title, 160);
        if (body.gradeBand !== undefined) patch.grade_band = cleanText(body.gradeBand, 30);
        if (body.category !== undefined) patch.category = cleanText(body.category, 80);
        if (body.presetKey !== undefined) patch.preset_key = cleanText(body.presetKey, 80);
        if (Array.isArray(body.tags)) patch.tags = body.tags.slice(0, 15);
        if (body.scene !== undefined) {
          patch.scene = body.scene;
          if (sc.hasDomain && (body.scene as Record<string, unknown>).domain) {
            patch.domain = cleanText((body.scene as Record<string, unknown>).domain, 60);
          }
        }
        if (body.previewPngUrl !== undefined) patch.preview_png_url = cleanText(body.previewPngUrl, 300);
        const upd = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `${sc.table}?id=eq.${sid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        return jsonResponse({ shape: Array.isArray(upd.data) && upd.data[0] ? mapShapeRow(upd.data[0], sc.hasDomain) : null });
      }
      if (method === 'DELETE') {
        await supaRest(cfg.url, cfg.serviceKey, `${sc.table}?id=eq.${sid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
        return jsonResponse({ ok: true });
      }
    }
  }

  // ==================== BOOKLETS & STUDY GUIDES STUDIO ====================
  const mapBookletRow = (r: Record<string, unknown>) => ({
    id: String(r.id || ''),
    teacherId: String(r.teacher_id || ''),
    title: String(r.title || ''),
    subject: String(r.subject || ''),
    category: String(r.category || 'math'),
    stage: String(r.stage || 'secondary'),
    gradeLevel: String(r.grade_level || ''),
    language: r.language === 'en' ? 'en' : 'ar',
    description: r.description ? String(r.description) : undefined,
    pageCountEstimate: Number(r.page_count_estimate) || 1,
    config: r.config && typeof r.config === 'object' ? r.config : {},
    chapters: Array.isArray(r.chapters) ? r.chapters : [],
    createdAt: String(r.created_at || new Date().toISOString()),
    updatedAt: String(r.updated_at || new Date().toISOString()),
  });

  const mapBookletExportRow = (r: Record<string, unknown>) => ({
    id: String(r.id || ''),
    bookletId: String(r.booklet_id || ''),
    teacherId: String(r.teacher_id || ''),
    format: String(r.format || 'a4_portrait'),
    fileType: r.file_type === 'docx' || r.file_type === 'json' ? r.file_type : 'pdf',
    pageCount: Number(r.page_count) || 1,
    recipientStamp: r.recipient_stamp ? String(r.recipient_stamp) : undefined,
    verificationHash: String(r.verification_hash || ''),
    createdAt: String(r.created_at || new Date().toISOString()),
  });

  if (path === '/api/booklets' && method === 'GET') {
    const res = await supaRest<Array<Record<string, unknown>>>(
      cfg.url,
      cfg.serviceKey,
      `booklets?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`
    );
    return jsonResponse({ booklets: Array.isArray(res.data) ? res.data.map(mapBookletRow) : [] });
  }

  if (path === '/api/booklets' && method === 'POST') {
    const installed = Array.isArray(teacher?.installed_libraries) ? teacher!.installed_libraries : [];
    if (!installed.includes('booklets_studio')) {
      return jsonResponse({ error: 'يرجى تثبيت مكتبة المذكرات والملازم والعروض أولاً من متجر الإضافات.' }, 403);
    }
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const title = cleanText(body.title, 220);
    if (!title) return jsonResponse({ error: 'عنوان المذكرة مطلوب.' }, 400);
    const now = new Date().toISOString();
    const id = `bk_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const insertRow = {
      id,
      teacher_id: authUser.id,
      title,
      subject: cleanText(body.subject, 120) || 'مادة عامة',
      category: sanitizeBookletCategoryServer(body.category),
      stage: sanitizeBookletStageServer(body.stage),
      grade_level: cleanText(body.gradeLevel, 120),
      language: body.language === 'en' ? 'en' : 'ar',
      description: body.description ? cleanText(body.description, 600) : null,
      page_count_estimate: Math.max(1, Math.min(500, Math.round(Number(body.pageCountEstimate) || 1))),
      config: sanitizeBookletConfigServer(body.config, title),
      chapters: sanitizeBookletChaptersServer(body.chapters),
      created_at: now,
      updated_at: now,
    };
    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'booklets', {
      method: 'POST',
      body: JSON.stringify(insertRow),
    });
    return jsonResponse(
      { booklet: Array.isArray(created.data) && created.data[0] ? mapBookletRow(created.data[0]) : null },
      created.ok ? 201 : created.status
    );
  }

  const bookletDupMatch = path.match(/^\/api\/booklets\/([a-zA-Z0-9_-]+)\/duplicate$/);
  if (bookletDupMatch && method === 'POST') {
    const installed = Array.isArray(teacher?.installed_libraries) ? teacher!.installed_libraries : [];
    if (!installed.includes('booklets_studio')) {
      return jsonResponse({ error: 'يرجى تثبيت مكتبة المذكرات والملازم والعروض أولاً.' }, 403);
    }
    const srcRes = await supaRest<Array<Record<string, unknown>>>(
      cfg.url,
      cfg.serviceKey,
      `booklets?id=eq.${encodeURIComponent(bookletDupMatch[1])}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`
    );
    const src = Array.isArray(srcRes.data) ? srcRes.data[0] : null;
    if (!src) return jsonResponse({ error: 'المذكرة غير موجودة.' }, 404);
    const now = new Date().toISOString();
    const copyId = `bk_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'booklets', {
      method: 'POST',
      body: JSON.stringify({
        ...src,
        id: copyId,
        teacher_id: authUser.id,
        title: `${String(src.title || '')} (نسخة)`.slice(0, 220),
        created_at: now,
        updated_at: now,
      }),
    });
    return jsonResponse(
      { booklet: Array.isArray(created.data) && created.data[0] ? mapBookletRow(created.data[0]) : null },
      created.ok ? 201 : created.status
    );
  }

  const bookletExportsMatch = path.match(/^\/api\/booklets\/([a-zA-Z0-9_-]+)\/exports$/);
  if (bookletExportsMatch) {
    const bid = bookletExportsMatch[1];
    if (method === 'GET') {
      const res = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `booklet_exports?booklet_id=eq.${encodeURIComponent(bid)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=created_at.desc&limit=60`
      );
      return jsonResponse({ exports: Array.isArray(res.data) ? res.data.map(mapBookletExportRow) : [] });
    }
    if (method === 'POST') {
      const ownRes = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `booklets?id=eq.${encodeURIComponent(bid)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
      );
      if (!Array.isArray(ownRes.data) || !ownRes.data[0]) {
        return jsonResponse({ error: 'المذكرة غير موجودة.' }, 404);
      }
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const fileType = body.fileType === 'docx' || body.fileType === 'json' ? body.fileType : 'pdf';
      const id = `bkx_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
      const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'booklet_exports', {
        method: 'POST',
        body: JSON.stringify({
          id,
          booklet_id: bid,
          teacher_id: authUser.id,
          format: cleanText(body.format, 40) || 'a4_portrait',
          file_type: fileType,
          page_count: Math.max(1, Math.min(500, Math.round(Number(body.pageCount) || 1))),
          recipient_stamp: body.recipientStamp ? cleanText(body.recipientStamp, 160) : null,
          verification_hash: cleanText(body.verificationHash, 60) || `ES-${id.slice(-8).toUpperCase()}`,
          created_at: new Date().toISOString(),
        }),
      });
      return jsonResponse(
        { exportRecord: Array.isArray(created.data) && created.data[0] ? mapBookletExportRow(created.data[0]) : null },
        created.ok ? 201 : created.status
      );
    }
  }

  const bookletMatch = path.match(/^\/api\/booklets\/([a-zA-Z0-9_-]+)$/);
  if (bookletMatch) {
    const bid = encodeURIComponent(bookletMatch[1]);
    if (method === 'GET') {
      const res = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `booklets?id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`
      );
      if (!Array.isArray(res.data) || !res.data[0]) return jsonResponse({ error: 'المذكرة غير موجودة.' }, 404);
      return jsonResponse({ booklet: mapBookletRow(res.data[0]) });
    }
    if (method === 'PUT') {
      const installed = Array.isArray(teacher?.installed_libraries) ? teacher!.installed_libraries : [];
      if (!installed.includes('booklets_studio')) {
        return jsonResponse({ error: 'يرجى تثبيت مكتبة المذكرات والملازم والعروض أولاً.' }, 403);
      }
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (body.title !== undefined) patch.title = cleanText(body.title, 220);
      if (body.subject !== undefined) patch.subject = cleanText(body.subject, 120);
      if (body.category !== undefined) patch.category = sanitizeBookletCategoryServer(body.category);
      if (body.stage !== undefined) patch.stage = sanitizeBookletStageServer(body.stage);
      if (body.gradeLevel !== undefined) patch.grade_level = cleanText(body.gradeLevel, 120);
      if (body.language === 'ar' || body.language === 'en') patch.language = body.language;
      if (body.description !== undefined) patch.description = cleanText(body.description, 600);
      if (body.pageCountEstimate !== undefined) {
        patch.page_count_estimate = Math.max(1, Math.min(500, Math.round(Number(body.pageCountEstimate) || 1)));
      }
      if (body.config !== undefined) {
        patch.config = sanitizeBookletConfigServer(body.config, cleanText(body.title, 220) || 'مذكرة تعليمية');
      }
      if (body.chapters !== undefined) patch.chapters = sanitizeBookletChaptersServer(body.chapters);
      const upd = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `booklets?id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`,
        { method: 'PATCH', body: JSON.stringify(patch) }
      );
      if (!Array.isArray(upd.data) || !upd.data[0]) return jsonResponse({ error: 'المذكرة غير موجودة.' }, 404);
      return jsonResponse({ booklet: mapBookletRow(upd.data[0]) });
    }
    if (method === 'DELETE') {
      await supaRest(cfg.url, cfg.serviceKey, `booklet_exports?booklet_id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
      await supaRest(cfg.url, cfg.serviceKey, `booklets?id=eq.${bid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
      return jsonResponse({ ok: true });
    }
  }

  // ==================== CUSTOM TEMPLATES ====================
  if (path === '/api/custom-templates' && method === 'GET') {
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `custom_templates?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ templates: Array.isArray(res.data) ? res.data.map(mapCustomTemplateRow) : [] });
  }
  if (path === '/api/custom-templates' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'custom_templates', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        name: cleanText(body.name, 160) || 'قالب رسمي مخصص',
        description: cleanText(body.description, 400),
        language: body.language === 'en' ? 'en' : 'ar',
        template: body.template && typeof body.template === 'object' ? body.template : {},
      }),
    });
    return jsonResponse({ template: Array.isArray(created.data) && created.data[0] ? mapCustomTemplateRow(created.data[0]) : null }, created.ok ? 201 : created.status);
  }
  const tplMatch = path.match(/^\/api\/custom-templates\/([a-zA-Z0-9_-]+)$/);
  if (tplMatch && method === 'DELETE') {
    await supaRest(cfg.url, cfg.serviceKey, `custom_templates?id=eq.${encodeURIComponent(tplMatch[1])}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
    return jsonResponse({ ok: true });
  }

  // ==================== BILLING & SECURITY ACTIVITY ====================
  if (path === '/api/billing/my-purchases' && method === 'GET') {
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `purchases?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=created_at.desc`);
    const purchases = Array.isArray(res.data)
      ? res.data.map((r) => mapPurchaseRow(r, new Map([[authUser.id, { fullName: profile.full_name, email: profile.email }]])))
      : [];
    return jsonResponse({ purchases });
  }

  if (path === '/api/billing/mock-checkout' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { planId?: string };
    const [planRes, settingsRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `plans?id=eq.${encodeURIComponent(cleanText(body.planId, 60))}&is_active=eq.true&select=*&limit=1`),
      supaRest<Array<{ value: Record<string, unknown> }>>(cfg.url, cfg.serviceKey, 'settings?key=eq.platform&select=value&limit=1'),
    ]);
    const platSettings = Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {};
    if (platSettings.monetizationEnabled && !platSettings.freeLaunchMode) {
      return jsonResponse({ error: 'التفعيل التجريبي معطّل أثناء تفعيل الدفع الحقيقي.' }, 403);
    }
    const planRow = Array.isArray(planRes.data) && planRes.data[0];
    if (!planRow) return jsonResponse({ error: 'Selected plan not found.' }, 404);
    const plan = mapPlanRow(planRow);

    await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ plan_id: plan.id, subscription_status: 'active' }),
    });
    const purRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'purchases', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        plan_id: plan.id,
        plan_name: plan.nameAr,
        amount: plan.priceMonthly,
        currency: plan.currency,
        payment_method: 'Mock Sandbox Checkout (تجريبي)',
        status: 'paid',
        is_mock_checkout: true,
        invoice_number: `INV-${Date.now().toString().slice(-6)}`,
      }),
    });
    const refreshed = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
    return jsonResponse({
      purchase: Array.isArray(purRes.data) && purRes.data[0] ? mapPurchaseRow(purRes.data[0]) : null,
      user: refreshed.profile ? buildUserProfile(refreshed.profile, refreshed.teacher, authUser) : null,
    });
  }

  if (path === '/api/security/my-activity' && method === 'GET') {
    const res = await supaRest<Array<Record<string, unknown>>>(
      cfg.url,
      cfg.serviceKey,
      `audit_logs?or=(actor_id.eq.${encodeURIComponent(authUser.id)},target_id.eq.${encodeURIComponent(authUser.id)})&select=*&order=created_at.desc&limit=40`
    );
    return jsonResponse({ logs: Array.isArray(res.data) ? res.data.map(mapAuditRow) : [] });
  }

  if (path === '/api/security/log-event' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { action?: string; examId?: string; details?: string };
    const allowed = new Set(['EXAM_PRINTED', 'EXAM_EXPORTED_DOCX', 'EXAM_EXPORTED_PDF', 'ANSWER_KEY_VIEWED', 'OMR_SHEET_PRINTED']);
    if (!body.action || !allowed.has(body.action)) {
      return jsonResponse({ error: 'Unsupported security event action.' }, 400);
    }
    await writeAuditEdge(
      cfg,
      { id: authUser.id, email: profile.email },
      body.action,
      body.examId ? 'exam' : 'teacher',
      body.examId || authUser.id,
      cleanText(body.details || body.action, 240)
    );
    return jsonResponse({ ok: true });
  }

  // ==================== TEACHER PORTABLE BACKUP ====================
  if (path === '/api/teacher/export-backup' && method === 'GET') {
    const [exRes, bRes, qRes, gRes, pRes, cRes, aRes, tRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exams?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `question_banks?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `questions?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `geometry_shapes?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `physics_shapes?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `chemistry_shapes?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `algebra_shapes?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `custom_templates?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*`),
    ]);
    const bundle = {
      schemaVersion: '2.0-supabase',
      exportedAt: new Date().toISOString(),
      teacherEmail: profile.email,
      exams: (Array.isArray(exRes.data) ? exRes.data : []).map((r) => mapExamRow(r)),
      questionBanks: (Array.isArray(bRes.data) ? bRes.data : []).map((r) => mapBankRow(r)),
      questions: (Array.isArray(qRes.data) ? qRes.data : []).map(mapQuestionRow),
      geometryShapes: (Array.isArray(gRes.data) ? gRes.data : []).map((r) => mapShapeRow(r, false)),
      physicsShapes: (Array.isArray(pRes.data) ? pRes.data : []).map((r) => mapShapeRow(r, true)),
      chemistryShapes: (Array.isArray(cRes.data) ? cRes.data : []).map((r) => mapShapeRow(r, true)),
      algebraShapes: (Array.isArray(aRes.data) ? aRes.data : []).map((r) => mapShapeRow(r, true)),
      customTemplates: (Array.isArray(tRes.data) ? tRes.data : []).map(mapCustomTemplateRow),
    };
    return new Response(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        ...SEC_HEADERS,
        'Content-Disposition': `attachment; filename="examstore_my_backup_${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  // ==================== PAPER SEAL & BARCODE INTEGRITY VERIFICATION ====================
  if (path === '/api/security/verify-paper' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      qrPayload?: string;
      examId?: string;
      versionLabel?: string;
      seed?: number | string;
      fp?: string;
    };
    let examId = cleanText(body.examId, 80);
    let versionLabel = cleanText(body.versionLabel, 40);
    let seed = Number(body.seed);
    let fp = cleanText(body.fp, 64);
    let barcodeToken = '';

    if (typeof body.qrPayload === 'string' && body.qrPayload.trim()) {
      const raw = body.qrPayload.trim();
      if (raw.startsWith('{')) {
        try {
          const obj = JSON.parse(raw) as Record<string, unknown>;
          if (typeof obj.examId === 'string') examId = cleanText(obj.examId, 80);
          if (typeof obj.form === 'string') versionLabel = cleanText(obj.form, 40);
          if (typeof obj.versionLabel === 'string') versionLabel = cleanText(obj.versionLabel, 40);
          if (obj.seed !== undefined) seed = Number(obj.seed);
          if (typeof obj.fp === 'string') fp = cleanText(obj.fp, 64);
        } catch {
          return jsonResponse({ error: 'صيغة رمز QR غير صالحة للقراءة.' }, 400);
        }
      } else if (/^EX-[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+$/i.test(raw)) {
        barcodeToken = raw.toUpperCase();
      } else if (/^\d+$/.test(raw)) {
        seed = Number(raw);
      } else {
        barcodeToken = raw;
      }
    }

    const ownerFilter = profile.role === 'admin' ? '' : `teacher_id=eq.${encodeURIComponent(authUser.id)}&`;

    if (barcodeToken) {
      const parts = barcodeToken.split('-');
      if (parts.length === 4 && parts[0] === 'EX') {
        const [, idCore, formTag, digestPart] = parts;
        const [versRes, exsRes] = await Promise.all([
          supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exam_versions?${ownerFilter}select=*`),
          supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exams?${ownerFilter}select=id,title,is_locked,total_marks,created_at`),
        ]);
        const vers = Array.isArray(versRes.data) ? versRes.data : [];
        const exs = Array.isArray(exsRes.data) ? exsRes.data : [];

        const matchedVer = vers.find((v) => {
          const eidStr = String(v.exam_id || '');
          const cleanId = eidStr.replace(/^exam_/i, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
          const vCore = (cleanId.slice(-8) || 'EXAM0001').padStart(4, '0');
          const vTag = Number(v.seed || 0).toString(36).toUpperCase();
          const vDigest = computeBarcodeDigest(eidStr, String(v.version_label || ''), Number(v.seed || 0));
          return vCore === idCore && vTag === formTag && vDigest === digestPart;
        });

        if (matchedVer) {
          const exam = exs.find((e) => String(e.id) === String(matchedVer.exam_id));
          const serverDigest = await computeIntegrityDigest(cfg.secret, String(matchedVer.exam_id), String(matchedVer.version_label), Number(matchedVer.seed));
          return jsonResponse({
            valid: true,
            status: 'VALID',
            examId: String(matchedVer.exam_id),
            examTitle: exam?.title ? String(exam.title) : String(matchedVer.exam_id),
            isLocked: Boolean(exam?.is_locked),
            versionLabel: String(matchedVer.version_label),
            seed: Number(matchedVer.seed),
            totalMarks: Number(matchedVer.total_marks || 0),
            integrityDigest: serverDigest,
            createdAt: String(matchedVer.created_at || ''),
            messageAr: `باركود أصلي معتمد — مرتبط حصرياً بامتحان "${exam?.title || matchedVer.exam_id}" (${matchedVer.version_label}).`,
            messageEn: `Authentic exam barcode — bound to "${exam?.title || matchedVer.exam_id}" (Form ${matchedVer.version_label}).`,
          });
        }
      }
    }

    if (!examId && !(Number.isFinite(seed) && seed > 0)) {
      return jsonResponse({ error: 'يرجى إدخال رمز الباركود أو معرف الامتحان والبذرة أو لصق رمز QR.' }, 400);
    }

    const queryFilter = examId
      ? `${ownerFilter}exam_id=eq.${encodeURIComponent(examId)}${Number.isFinite(seed) && seed > 0 ? `&seed=eq.${seed}` : ''}`
      : `${ownerFilter}seed=eq.${seed}`;
    const verRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `exam_versions?${queryFilter}&select=*&limit=1`);
    const found = Array.isArray(verRes.data) && verRes.data[0];
    if (!found) {
      return jsonResponse({
        valid: false,
        status: 'NOT_FOUND',
        messageAr: 'لم يتم العثور على نسخة امتحان مسجلة مطابقة لهذه البصمة أو البذرة.',
        messageEn: 'No matching saved exam form found for this seed or QR signature.',
      });
    }
    const expectedFp = await computeIntegrityDigest(cfg.secret, String(found.exam_id), String(found.version_label), Number(found.seed));
    const matches = !fp || timingSafeEqualStr(fp.toUpperCase(), expectedFp);
    return jsonResponse({
      valid: matches,
      status: matches ? 'VALID' : 'FINGERPRINT_MISMATCH',
      examId: String(found.exam_id),
      versionLabel: versionLabel || String(found.version_label),
      seed: Number(found.seed),
      integrityDigest: expectedFp,
      messageAr: matches
        ? 'الورقة أصلية ومطابقة 100% لختم الخادم التشفيري.'
        : 'تحذير: بصمة التوقيع لا تطابق الختم التشفيري المسجل على الخادم!',
      messageEn: matches
        ? 'Paper seal verified — authentic and matches server HMAC digest.'
        : 'Warning: Paper fingerprint failed HMAC seal verification.',
    });
  }

  // ==================== OMR & GRADED SUBMISSIONS ====================
  if (path === '/api/submissions') {
    if (method === 'GET') {
      const examId = cleanText(url.searchParams.get('examId') || '', 80);
      const examFilter = examId ? `&exam_id=eq.${encodeURIComponent(examId)}` : '';
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `graded_submissions?teacher_id=eq.${encodeURIComponent(authUser.id)}${examFilter}&select=*&order=graded_at.desc`);
      return jsonResponse({ submissions: Array.isArray(res.data) ? res.data.map(mapSubmissionRow) : [] }, res.ok ? 200 : res.status);
    }
    if (method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const examId = asUuidOrNull(body.examId);
      const versionId = cleanText(body.versionId, 80);
      const studentName = cleanText(body.studentName, 160);
      if (!examId || !versionId || !studentName) {
        return jsonResponse({ error: 'Exam, form version, and student name are required.' }, 400);
      }
      const examCheck = await supaRest<Array<{ id: string }>>(
        cfg.url,
        cfg.serviceKey,
        `exams?id=eq.${encodeURIComponent(examId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
      );
      if (!examCheck.ok || !Array.isArray(examCheck.data) || examCheck.data.length === 0) {
        return jsonResponse({ error: 'Exam folder not found.' }, 403);
      }

      const objScore = Math.max(0, Number(body.objectiveScore) || 0);
      const objMax = Math.max(0, Number(body.objectiveMax) || 0);
      const essayMax = Math.max(0, Number(body.manualEssayMax) || 0);
      const essayScore = Math.max(0, Math.min(essayMax, Number(body.manualEssayScore) || 0));
      const totalMax = Math.max(1, Number(body.totalMax) || objMax + essayMax);
      const totalScore = Math.round((objScore + essayScore) * 100) / 100;
      const percentage = Math.max(0, Math.min(100, Math.round((totalScore / totalMax) * 1000) / 10));

      const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'graded_submissions', {
        method: 'POST',
        body: JSON.stringify({
          exam_id: examId,
          teacher_id: authUser.id,
          version_id: versionId,
          version_label: cleanText(body.versionLabel, 40),
          student_name: studentName,
          seat_number: cleanText(body.studentSeatNo, 60),
          earned_marks: objScore,
          objective_total_marks: objMax,
          manual_essay_score: essayScore,
          manual_essay_max: essayMax,
          total_score: totalScore,
          total_max: totalMax,
          percentage,
          answers: body.answers && typeof body.answers === 'object' ? body.answers : {},
          item_results: Array.isArray(body.itemResults) ? body.itemResults : [],
          graded_by_mode: body.gradedByMode === 'omr_scan' ? 'omr_scan' : 'quick_tap',
          flagged_review_count: Math.max(0, Math.min(300, Math.round(Number(body.flaggedReviewCount) || 0))),
          essay_status:
            body.essayStatus === 'graded' || body.essayStatus === 'pending_manual' || body.essayStatus === 'not_applicable'
              ? body.essayStatus
              : essayMax > 0
              ? essayScore > 0
                ? 'graded'
                : 'pending_manual'
              : 'not_applicable',
        }),
      });
      if (!created.ok || !Array.isArray(created.data) || created.data.length === 0) {
        return jsonResponse({ error: 'Failed to save graded submission.' }, created.status || 500);
      }
      return jsonResponse({ submission: mapSubmissionRow(created.data[0]) }, 201);
    }
  }

  const subMatch = path.match(/^\/api\/submissions\/([a-zA-Z0-9_-]+)$/);
  if (subMatch) {
    const subId = encodeURIComponent(subMatch[1]);
    if (method === 'PATCH') {
      const existingRes = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `graded_submissions?id=eq.${subId}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&limit=1`
      );
      if (!existingRes.ok || !Array.isArray(existingRes.data) || existingRes.data.length === 0) {
        return jsonResponse({ error: 'Submission record not found.' }, 404);
      }
      const existing = existingRes.data[0];
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const essayMax = Math.max(0, Number(existing.manual_essay_max) || 0);
      const rawEssay =
        typeof body.manualEssayScore !== 'undefined' ? Number(body.manualEssayScore) : Number(existing.manual_essay_score) || 0;
      if (!Number.isFinite(rawEssay)) {
        return jsonResponse({ error: 'Invalid manual essay score.' }, 400);
      }
      const nextEssayStatus =
        essayMax === 0
          ? 'not_applicable'
          : body.essayStatus === 'pending_manual' || body.essayStatus === 'graded'
          ? body.essayStatus
          : 'graded';
      const clampedEssay = nextEssayStatus === 'pending_manual' ? 0 : Math.max(0, Math.min(essayMax, Math.round(rawEssay * 100) / 100));
      const objScore = Math.max(0, Number(existing.earned_marks) || 0);
      const totalMax = Math.max(1, Number(existing.total_max) || objScore + essayMax);
      const totalScore = Math.round((objScore + clampedEssay) * 100) / 100;
      const percentage = Math.max(0, Math.min(100, Math.round((totalScore / totalMax) * 1000) / 10));

      const patched = await supaRest<Array<Record<string, unknown>>>(
        cfg.url,
        cfg.serviceKey,
        `graded_submissions?id=eq.${subId}&teacher_id=eq.${encodeURIComponent(authUser.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            manual_essay_score: clampedEssay,
            total_score: totalScore,
            percentage,
            essay_status: nextEssayStatus,
            updated_at: new Date().toISOString(),
          }),
        }
      );
      if (!patched.ok || !Array.isArray(patched.data) || patched.data.length === 0) {
        return jsonResponse({ error: 'Failed to update submission.' }, patched.status || 500);
      }
      return jsonResponse({ submission: mapSubmissionRow(patched.data[0]) });
    }
    if (method === 'DELETE') {
      const delRes = await supaRest(
        cfg.url,
        cfg.serviceKey,
        `graded_submissions?id=eq.${subId}&teacher_id=eq.${encodeURIComponent(authUser.id)}`,
        { method: 'DELETE' }
      );
      if (!delRes.ok) return jsonResponse({ error: 'Failed to delete submission.' }, delRes.status);
      return jsonResponse({ ok: true });
    }
  }

  return jsonResponse({ error: 'Edge API route not recognized.', path }, 404);
  })();

  return withRefreshedSession(authedResponse);
};
