// Cloudflare Pages Function adapter (/api/*) for production Edge deployment with Supabase.
// Pure Web APIs only (crypto.subtle, Uint8Array, fetch) — zero Node built-ins.

interface Env {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_JWKS_URL?: string;
  APP_ORIGIN?: string;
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
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Cache-Control': 'private, no-store',
};

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...SEC_HEADERS, ...(extraHeaders || {}) },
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

function resolveSupabaseConfig(env: Env) {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || '').trim();
  const anonKey = (
    env.SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    serviceKey
  ).trim();
  const jwksUrl = (env.SUPABASE_JWKS_URL || (url ? `${url}/auth/v1/.well-known/jwks.json` : '')).trim();
  const secret = (env.SESSION_SECRET || serviceKey || '').trim();
  const keyFormat: 'modern_secret' | 'legacy_service_role' | 'none' = !serviceKey
    ? 'none'
    : serviceKey.startsWith('sb_secret_')
    ? 'modern_secret'
    : 'legacy_service_role';
  return {
    url,
    serviceKey,
    anonKey,
    jwksUrl,
    keyFormat,
    secret,
    configured: Boolean(url && serviceKey && isValidSupabaseOrigin(url)),
  };
}

function cleanText(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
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

function extractJwt(request: Request): string | null {
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (match?.[1]) return match[1].trim();
  const cookieHeader = request.headers.get('Cookie') || '';
  if (cookieHeader) {
    const parts = cookieHeader.split(';').map((c) => c.trim());
    const found = parts.find((c) => c.startsWith('examstore_session='));
    if (found) {
      return decodeURIComponent(found.split('=').slice(1).join('='));
    }
  }
  return null;
}

function sessionCookieHeader(token: string, maxAgeSec = 60 * 60 * 24 * 7): string {
  return `examstore_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`;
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

async function verifySupabaseJwt(
  request: Request,
  supaUrl: string,
  anonKey: string,
  jwksUrl?: string
): Promise<SupabaseAuthUser | null> {
  const jwt = extractJwt(request);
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

function mapPlanRow(p: Record<string, unknown>) {
  return {
    id: p.id,
    nameAr: p.name_ar ?? p.nameAr,
    nameEn: p.name_en ?? p.nameEn,
    descriptionAr: p.description_ar ?? p.descriptionAr,
    descriptionEn: p.description_en ?? p.descriptionEn,
    priceMonthly: Number(p.price_monthly ?? p.priceMonthly ?? 0),
    currency: p.currency ?? 'USD',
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
    id: l.id,
    slug: l.slug,
    nameAr: l.name_ar ?? l.nameAr,
    nameEn: l.name_en ?? l.nameEn,
    taglineAr: l.tagline_ar ?? l.taglineAr,
    taglineEn: l.tagline_en ?? l.taglineEn,
    usageGuideAr: l.usage_guide_ar ?? l.usageGuideAr,
    usageGuideEn: l.usage_guide_en ?? l.usageGuideEn,
    category: l.category ?? 'math',
    targetAudienceAr: l.target_audience_ar ?? l.targetAudienceAr,
    targetAudienceEn: l.target_audience_en ?? l.targetAudienceEn,
    iconName: l.icon_name ?? l.iconName ?? 'Compass',
    isAvailable: Boolean(l.is_available ?? l.isAvailable ?? false),
    isFree: Boolean(l.is_free ?? l.isFree ?? true),
    priceMonthly: Number(l.price_monthly ?? l.priceMonthly ?? 0),
    version: String(l.version ?? '1.0.0'),
    featuresAr: Array.isArray(l.features_ar) ? l.features_ar : [],
    featuresEn: Array.isArray(l.features_en) ? l.features_en : [],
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
      runtime: 'cloudflare-pages',
      supabaseConfigured: cfg.configured,
    });
  }

  // Strict CSRF Origin Guard on state-changing requests
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const origin = request.headers.get('Origin');
    if (origin === 'null') {
      return jsonResponse({ error: 'Null origin rejected.' }, 403);
    }
    if (origin && origin !== url.origin && (!env.APP_ORIGIN || origin !== env.APP_ORIGIN)) {
      return jsonResponse({ error: 'Cross-origin request rejected.' }, 403);
    }
  }

  if (!cfg.configured) {
    return jsonResponse(
      {
        error:
          'Cloudflare Pages Edge API requires valid SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) bindings.',
        runtime: 'cloudflare-pages',
        configured: false,
      },
      503
    );
  }

  // ==================== PUBLIC ROUTES ====================
  if (path === '/api/public/bootstrap' && method === 'GET') {
    const [plansRes, libsRes, settingsRes] = await Promise.all([
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'plans?select=*&order=price_monthly.asc'),
      supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*&order=price_monthly.asc'),
      supaRest<Array<{ key: string; value: Record<string, unknown> }>>(
        cfg.url,
        cfg.serviceKey,
        "settings?key=in.(platform,platform_settings)&select=key,value&limit=1"
      ),
    ]);
    return jsonResponse({
      plans: Array.isArray(plansRes.data) ? plansRes.data.map(mapPlanRow).filter((p) => p.isActive) : [],
      libraries: Array.isArray(libsRes.data) ? libsRes.data.map(mapLibraryRow) : [],
      settings: Array.isArray(settingsRes.data) && settingsRes.data[0]?.value ? settingsRes.data[0].value : {},
      turnstileSiteKey: (env.VITE_TURNSTILE_SITE_KEY || '').trim(),
      emailDeliveryConfigured: Boolean(env.RESEND_API_KEY?.trim() || env.BREVO_API_KEY?.trim()),
    });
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
      user?: SupabaseAuthUser;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenData.access_token || !tokenData.user?.id) {
      return jsonResponse({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' }, 401);
    }

    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, tokenData.user.id);
    if (!profile) {
      return jsonResponse({ error: 'ملف الحساب غير مكتمل في قاعدة البيانات.' }, 404);
    }
    const userProfile = buildUserProfile(profile, teacher, tokenData.user);
    return jsonResponse(
      { user: userProfile, token: tokenData.access_token },
      200,
      { 'Set-Cookie': sessionCookieHeader(tokenData.access_token) }
    );
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    return jsonResponse({ ok: true }, 200, { 'Set-Cookie': sessionCookieHeader('', 0) });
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
      body: JSON.stringify({ email }),
    }).catch(() => null);
    return jsonResponse({
      ok: true,
      emailDeliveryConfigured: true,
      message: 'إذا كان البريد مسجلاً لدينا، فقد تم إرسال تعليمات استعادة كلمة المرور إلى بريدك الإلكتروني.',
    });
  }

  // ==================== UPLOADS (PRIVATE BUCKETS: teacher-ids & exam-assets) ====================
  if (path === '/api/uploads' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { dataUrl?: string; purpose?: string };
    const purpose = body.purpose === 'id' || body.purpose === 'logo' || body.purpose === 'question' ? body.purpose : 'question';
    const authUser = await verifySupabaseJwt(request, cfg.url, cfg.anonKey, cfg.jwksUrl);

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
    return jsonResponse({ url: `/api/uploads/${filename}` });
  }

  const uploadGetMatch = path.match(/^\/api\/uploads\/([a-zA-Z0-9._-]+)$/);
  if (uploadGetMatch && method === 'GET') {
    const filename = uploadGetMatch[1];
    const authUser = await verifySupabaseJwt(request, cfg.url, cfg.anonKey, cfg.jwksUrl);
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

    // If admin reads a teacher ID, resolve the teacher owner's folder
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
        return new Response(objRes.body, {
          status: 200,
          headers: {
            'Content-Type': objRes.headers.get('content-type') || 'image/png',
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
            'Content-Security-Policy': "default-src 'none'; sandbox",
          },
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

    // Verify signed math challenge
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
        email_confirm: false,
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

    await supaRest(cfg.url, cfg.serviceKey, 'profiles', {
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

    await supaRest(cfg.url, cfg.serviceKey, 'teachers', {
      method: 'POST',
      body: JSON.stringify({
        id: userId,
        institution,
        specialization,
        status: 'pending',
        id_image_url: idImageUrl,
        plan_id: 'plan_free',
        subscription_status: 'active',
        email_verified: false,
      }),
    });

    const signInRes = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: body.password }),
    });
    const signInData = (await signInRes.json().catch(() => ({}))) as { access_token?: string };
    const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, userId);
    const userObj = profile ? buildUserProfile(profile, teacher) : { id: userId, email, role: 'teacher', status: 'pending' };

    return jsonResponse(
      { user: userObj, token: signInData.access_token || '' },
      201,
      signInData.access_token ? { 'Set-Cookie': sessionCookieHeader(signInData.access_token) } : undefined
    );
  }

  // ==================== AUTHENTICATED ROUTES ====================
  const authUser = await verifySupabaseJwt(request, cfg.url, cfg.anonKey, cfg.jwksUrl);
  if (!authUser) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const { profile, teacher } = await fetchFullUserContext(cfg.url, cfg.serviceKey, authUser.id);
  if (!profile) {
    return jsonResponse({ error: 'User profile not found.' }, 404);
  }

  if (path === '/api/auth/me' && method === 'GET') {
    return jsonResponse({ user: buildUserProfile(profile, teacher, authUser) });
  }

  if (path === '/api/auth/change-password' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { newPassword?: string };
    if (!body.newPassword || body.newPassword.length < 8 || body.newPassword.length > 128) {
      return jsonResponse({ error: 'كلمة المرور الجديدة يجب أن تكون بين 8 و128 حرفاً.' }, 400);
    }
    const jwt = extractJwt(request)!;
    const updRes = await fetch(`${cfg.url}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: body.newPassword }),
    });
    if (!updRes.ok) return jsonResponse({ error: 'تعذر تحديث كلمة المرور.' }, updRes.status);
    return jsonResponse({ ok: true });
  }

  // ==================== ADMIN ROUTES ====================
  if (path.startsWith('/api/admin/')) {
    if (profile.role !== 'admin') {
      return jsonResponse({ error: 'Admin access required.' }, 403);
    }

    if (path === '/api/admin/overview' && method === 'GET') {
      const [profsRes, tchsRes, libsRes, plansRes, settingsRes, examsRes, qsRes, versRes, subsRes, purRes, audRes] = await Promise.all([
        supaRest<ProfileRow[]>(cfg.url, cfg.serviceKey, 'profiles?role=eq.teacher&select=*'),
        supaRest<TeacherRow[]>(cfg.url, cfg.serviceKey, 'teachers?select=*'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*&order=price_monthly.asc'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'plans?select=*&order=price_monthly.asc'),
        supaRest<Array<{ value: Record<string, unknown> }>>(cfg.url, cfg.serviceKey, "settings?key=eq.platform&select=value&limit=1"),
        supaRest<Array<{ id: string; teacher_id: string }>>(cfg.url, cfg.serviceKey, 'exams?select=id,teacher_id'),
        supaRest<Array<{ id: string; teacher_id: string }>>(cfg.url, cfg.serviceKey, 'questions?select=id,teacher_id'),
        supaRest<Array<{ id: string; teacher_id: string }>>(cfg.url, cfg.serviceKey, 'exam_versions?select=id,teacher_id'),
        supaRest<Array<{ id: string }>>(cfg.url, cfg.serviceKey, 'graded_submissions?select=id'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'purchases?select=*&order=created_at.desc&limit=100'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'audit_logs?select=*&order=created_at.desc&limit=200'),
      ]);
      const profs = Array.isArray(profsRes.data) ? profsRes.data : [];
      const tMap = new Map((Array.isArray(tchsRes.data) ? tchsRes.data : []).map((t) => [t.id, t]));
      const teachers = profs.map((p) => buildUserProfile(p, tMap.get(p.id) || null));
      const purchases = Array.isArray(purRes.data) ? purRes.data : [];
      const totalRevenue = purchases
        .filter((p) => p.status === 'paid')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      return jsonResponse({
        stats: {
          totalTeachers: teachers.length,
          pendingTeachers: teachers.filter((t) => t.status === 'pending').length,
          approvedTeachers: teachers.filter((t) => t.status === 'approved').length,
          bannedOrRejected: teachers.filter((t) => t.status === 'banned' || t.status === 'rejected').length,
          paidTeachers: teachers.filter((t) => t.planId !== 'plan_free' || (t.examCredits || 0) > 0).length,
          totalExams: Array.isArray(examsRes.data) ? examsRes.data.length : 0,
          totalQuestions: Array.isArray(qsRes.data) ? qsRes.data.length : 0,
          totalVersions: Array.isArray(versRes.data) ? versRes.data.length : 0,
          totalSubmissions: Array.isArray(subsRes.data) ? subsRes.data.length : 0,
          totalRevenue,
        },
        teachers,
        libraries: Array.isArray(libsRes.data) ? libsRes.data.map(mapLibraryRow) : [],
        plans: Array.isArray(plansRes.data) ? plansRes.data.map(mapPlanRow) : [],
        purchases,
        auditLogs: Array.isArray(audRes.data) ? audRes.data : [],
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
          approved_at: body.status === 'approved' ? new Date().toISOString() : null,
        }),
      });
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
      const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, `addon_libraries?id=eq.${lid}`, {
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
      return jsonResponse({ purchase: Array.isArray(res.data) ? res.data[0] : null });
    }

    if (path === '/api/admin/security/summary' && method === 'GET') {
      const [bansRes, threatsRes, audRes] = await Promise.all([
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'banned_devices?select=*&order=created_at.desc&limit=100'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'threat_events?select=*&order=created_at.desc&limit=80'),
        supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'audit_logs?action=eq.AUTH_LOGIN_FAILED&select=*&order=created_at.desc&limit=15'),
      ]);
      const bannedDevices = Array.isArray(bansRes.data) ? bansRes.data : [];
      const threatEvents = Array.isArray(threatsRes.data) ? threatsRes.data : [];
      const totalBlockedAttempts = bannedDevices.reduce((s, b) => s + (Number(b.blocked_attempts_count) || 0), 0);
      return jsonResponse({
        activeLocks: [],
        failed24hCount: Array.isArray(audRes.data) ? audRes.data.length : 0,
        recentFailedLogins: Array.isArray(audRes.data) ? audRes.data : [],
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
      return jsonResponse({ ban: Array.isArray(res.data) ? res.data[0] : null }, 201);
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

    if ((path === '/api/admin/database/health' || path === '/api/admin/database/verify-supabase') && (method === 'GET' || method === 'POST')) {
      const bucketRes = await fetch(`${cfg.url}/storage/v1/bucket`, {
        headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
      }).catch(() => null);
      const bList = bucketRes && bucketRes.ok ? ((await bucketRes.json().catch(() => [])) as Array<{ id?: string; public?: boolean }>) : [];
      const bMap = new Map(bList.map((b) => [b.id || '', Boolean(b.public)]));
      const bucketsReady = bMap.has('teacher-ids') && bMap.get('teacher-ids') === false && bMap.has('exam-assets') && bMap.get('exam-assets') === false;

      return jsonResponse({
        report: {
          ok: bucketsReady,
          checkedAt: new Date().toISOString(),
          configured: true,
          keyFormat: cfg.keyFormat,
          jwksReachable: Boolean(cfg.jwksUrl),
          jwksAlgorithms: ['ES256'],
          buckets: [
            { id: 'teacher-ids', exists: bMap.has('teacher-ids'), isPrivate: bMap.get('teacher-ids') === false },
            { id: 'exam-assets', exists: bMap.has('exam-assets'), isPrivate: bMap.get('exam-assets') === false },
          ],
          tables: [],
          snapshotPresent: false,
          snapshotUpdatedAt: null,
        },
        health: {
          supabaseConfigured: true,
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
            lastCloudSyncAt: new Date().toISOString(),
            lastCloudSyncError: null,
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
    const libsRes = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'addon_libraries?select=*&order=price_monthly.asc');
    return jsonResponse({
      libraries: Array.isArray(libsRes.data) ? libsRes.data.map(mapLibraryRow) : [],
      installedSlugs: teacher?.installed_libraries || [],
    });
  }

  const libActionMatch = path.match(/^\/api\/libraries\/([a-zA-Z0-9_-]+)\/(install|uninstall)$/);
  if (libActionMatch && method === 'POST') {
    const slug = libActionMatch[1];
    const action = libActionMatch[2];
    const current = Array.isArray(teacher?.installed_libraries) ? [...teacher!.installed_libraries] : [];
    const next = action === 'install' ? Array.from(new Set([...current, slug])) : current.filter((s) => s !== slug);
    await supaRest(cfg.url, cfg.serviceKey, `teachers?id=eq.${encodeURIComponent(authUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ installed_libraries: next }),
    });
    return jsonResponse({ installedLibraries: next });
  }

  // Exams
  if (path === '/api/exams' && method === 'GET') {
    const res = await supaRest(cfg.url, cfg.serviceKey, `exams?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ exams: Array.isArray(res.data) ? res.data : [] });
  }
  if (path === '/api/exams' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'exams', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        title: cleanText(body.title, 200) || 'امتحان جديد',
        subject: cleanText(body.subject, 160),
        grade_level: cleanText(body.gradeLevel, 160),
        duration_minutes: Math.max(5, Math.min(600, Number(body.durationMinutes) || 90)),
        total_marks: Math.max(1, Number(body.totalMarks) || 50),
        language: body.language === 'en' ? 'en' : 'ar',
        description: cleanText(body.description, 1000),
        folder_color: cleanText(body.folderColor, 30) || '#1d4ed8',
        template_config: body.template && typeof body.template === 'object' ? body.template : {},
      }),
    });
    return jsonResponse({ exam: Array.isArray(created.data) ? created.data[0] : null }, created.ok ? 201 : created.status);
  }

  const examMatch = path.match(/^\/api\/exams\/([a-zA-Z0-9_-]+)$/);
  if (examMatch) {
    const eid = encodeURIComponent(examMatch[1]);
    if (method === 'PUT') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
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
            duration_minutes: body.durationMinutes !== undefined ? Number(body.durationMinutes) : undefined,
            total_marks: body.totalMarks !== undefined ? Number(body.totalMarks) : undefined,
            template_config: body.template !== undefined ? body.template : undefined,
            is_locked: typeof body.isLocked === 'boolean' ? body.isLocked : undefined,
            updated_at: new Date().toISOString(),
          }),
        }
      );
      return jsonResponse({ exam: Array.isArray(updated.data) ? updated.data[0] : null });
    }
    if (method === 'DELETE') {
      await supaRest(cfg.url, cfg.serviceKey, `exams?id=eq.${eid}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
      return jsonResponse({ ok: true });
    }
  }

  // Question Banks
  if (path === '/api/question-banks' && method === 'GET') {
    const res = await supaRest(cfg.url, cfg.serviceKey, `question_banks?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ banks: Array.isArray(res.data) ? res.data : [] }, res.ok ? 200 : res.status);
  }
  if (path === '/api/question-banks' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const res = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'question_banks', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        title: cleanText(body.title, 200) || 'بنك أسئلة',
        subject: cleanText(body.subject, 160),
        grade_level: cleanText(body.gradeLevel, 160),
        institution: cleanText(body.institution, 200),
        chapter: cleanText(body.chapter, 160),
        description: cleanText(body.description, 1000),
        language: body.language === 'en' ? 'en' : 'ar',
        bank_color: cleanText(body.bankColor, 30) || '#1d4ed8',
      }),
    });
    return jsonResponse({ bank: Array.isArray(res.data) ? res.data[0] : null }, res.ok ? 201 : res.status);
  }
  const bankMatch = path.match(/^\/api\/question-banks\/([a-zA-Z0-9_-]+)$/);
  if (bankMatch && method === 'DELETE') {
    await supaRest(cfg.url, cfg.serviceKey, `question_banks?id=eq.${encodeURIComponent(bankMatch[1])}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
    return jsonResponse({ ok: true });
  }

  // Questions & Bulk Import
  if (path === '/api/questions' && method === 'GET') {
    const res = await supaRest(cfg.url, cfg.serviceKey, `questions?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ questions: Array.isArray(res.data) ? res.data : [] });
  }
  if (path === '/api/questions' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const created = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'questions', {
      method: 'POST',
      body: JSON.stringify({
        teacher_id: authUser.id,
        bank_id: body.bankId ? cleanText(body.bankId, 80) : null,
        type: cleanText(body.type, 60) || 'mcq_single',
        stem_html: typeof body.stemHtml === 'string' ? body.stemHtml.slice(0, 40000) : '',
        image_url: body.imageUrl ? cleanText(body.imageUrl, 300) : null,
        image_size: cleanText(body.imageSize, 20) || 'medium',
        marks: Math.max(0.25, Number(body.marks) || 1),
        difficulty: ['easy', 'medium', 'hard'].includes(String(body.difficulty)) ? body.difficulty : 'medium',
        bloom_level: cleanText(body.bloomLevel, 30) || 'understand',
        subject: cleanText(body.subject, 160),
        grade_level: cleanText(body.gradeLevel, 160),
        language: body.language === 'en' ? 'en' : 'ar',
        payload: {
          options: body.options || [],
          correctBoolean: body.correctBoolean,
          matchingPairs: body.matchingPairs,
          orderingItems: body.orderingItems,
          classificationItems: body.classificationItems,
          wordBankWords: body.wordBankWords,
          subQuestions: body.subQuestions,
        },
        model_answer_html: typeof body.modelAnswerHtml === 'string' ? body.modelAnswerHtml.slice(0, 20000) : '',
      }),
    });
    return jsonResponse({ question: Array.isArray(created.data) ? created.data[0] : null }, created.ok ? 201 : created.status);
  }
  if (path === '/api/questions/bulk' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as {
      examId?: string;
      bankId?: string;
      items?: Array<Record<string, unknown>>;
    };
    const items = Array.isArray(body.items) ? body.items.slice(0, 100) : [];
    if (items.length === 0) {
      return jsonResponse({ error: 'No questions supplied for import.' }, 400);
    }
    const targetBankId = body.bankId ? cleanText(body.bankId, 80) : null;
    const rows = items
      .filter((it) => typeof it.stemHtml === 'string' && String(it.stemHtml).trim())
      .map((it) => ({
        teacher_id: authUser.id,
        bank_id: targetBankId || (it.bankId ? cleanText(it.bankId, 80) : null),
        type: cleanText(it.type, 60) || 'mcq_single',
        stem_html: String(it.stemHtml).slice(0, 40000),
        marks: Math.max(0.25, Number(it.marks) || 1),
        difficulty: ['easy', 'medium', 'hard'].includes(String(it.difficulty)) ? it.difficulty : 'medium',
        bloom_level: cleanText(it.bloomLevel, 30) || 'understand',
        subject: cleanText(it.subject, 160),
        grade_level: cleanText(it.gradeLevel, 160),
        language: it.language === 'en' ? 'en' : 'ar',
        payload: {
          options: it.options || [],
          correctBoolean: it.correctBoolean,
        },
        model_answer_html: typeof it.modelAnswerHtml === 'string' ? it.modelAnswerHtml.slice(0, 20000) : '',
      }));
    const inserted = await supaRest<Array<Record<string, unknown>>>(cfg.url, cfg.serviceKey, 'questions', {
      method: 'POST',
      body: JSON.stringify(rows),
    });
    return jsonResponse(
      { questions: Array.isArray(inserted.data) ? inserted.data : [] },
      inserted.ok ? 201 : inserted.status
    );
  }
  const qMatch = path.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)$/);
  if (qMatch && method === 'DELETE') {
    await supaRest(cfg.url, cfg.serviceKey, `questions?id=eq.${encodeURIComponent(qMatch[1])}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
    return jsonResponse({ ok: true });
  }

  // Versions + Batch with HMAC Integrity Digest
  if (path === '/api/versions' && method === 'GET') {
    const examId = cleanText(url.searchParams.get('examId') || '', 80);
    const examFilter = examId ? `&exam_id=eq.${encodeURIComponent(examId)}` : '';
    const res = await supaRest(cfg.url, cfg.serviceKey, `exam_versions?teacher_id=eq.${encodeURIComponent(authUser.id)}${examFilter}&select=*&order=created_at.desc`);
    return jsonResponse({ versions: Array.isArray(res.data) ? res.data : [] });
  }
  if (path === '/api/versions/batch' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as { examId?: string; versions?: Array<Record<string, unknown>> };
    const examId = cleanText(body.examId, 80);
    if (!examId || !Array.isArray(body.versions)) {
      return jsonResponse({ error: 'Invalid version batch payload.' }, 400);
    }
    const examCheck = await supaRest<Array<{ id: string }>>(
      cfg.url,
      cfg.serviceKey,
      `exams?id=eq.${encodeURIComponent(examId)}&teacher_id=eq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
    );
    if (!examCheck.ok || !Array.isArray(examCheck.data) || examCheck.data.length === 0) {
      return jsonResponse({ error: 'Exam folder not found.' }, 403);
    }
    const saved = [];
    for (let i = 0; i < body.versions.length; i++) {
      const v = body.versions[i];
      const label = cleanText(v.versionLabel, 40) || String(i + 1);
      const seed = Number.isFinite(Number(v.seed)) ? Number(v.seed) : i + 1;
      const integrityHash = await computeIntegrityDigest(cfg.secret, examId, label, seed);
      saved.push({
        id: cleanText(v.id, 60) || crypto.randomUUID(),
        examId,
        teacherId: authUser.id,
        versionLabel: label,
        seed,
        integrityHash,
        strategy: cleanText(v.strategy, 40) || 'hybrid',
        totalMarks: Number(v.totalMarks) || 0,
        difficultyBreakdown: v.difficultyBreakdown || { easy: 0, medium: 0, hard: 0 },
        questions: Array.isArray(v.questions) ? v.questions : [],
        answerKey: Array.isArray(v.answerKey) ? v.answerKey : [],
        createdAt: new Date().toISOString(),
      });
    }
    return jsonResponse({ versions: saved });
  }

  // Geometry, Physics & Custom Templates
  if (path === '/api/geometry-shapes' && method === 'GET') {
    const res = await supaRest(cfg.url, cfg.serviceKey, `geometry_shapes?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ shapes: Array.isArray(res.data) ? res.data : [] }, res.ok ? 200 : res.status);
  }
  if (path === '/api/physics-shapes' && method === 'GET') {
    const res = await supaRest(cfg.url, cfg.serviceKey, `physics_shapes?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ shapes: Array.isArray(res.data) ? res.data : [] }, res.ok ? 200 : res.status);
  }
  if (path === '/api/custom-templates' && method === 'GET') {
    const res = await supaRest(cfg.url, cfg.serviceKey, `custom_templates?teacher_id=eq.${encodeURIComponent(authUser.id)}&select=*&order=updated_at.desc`);
    return jsonResponse({ templates: Array.isArray(res.data) ? res.data : [] }, res.ok ? 200 : res.status);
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
    return jsonResponse({ template: Array.isArray(created.data) ? created.data[0] : null }, created.ok ? 201 : created.status);
  }
  const tplMatch = path.match(/^\/api\/custom-templates\/([a-zA-Z0-9_-]+)$/);
  if (tplMatch && method === 'DELETE') {
    await supaRest(cfg.url, cfg.serviceKey, `custom_templates?id=eq.${encodeURIComponent(tplMatch[1])}&teacher_id=eq.${encodeURIComponent(authUser.id)}`, { method: 'DELETE' });
    return jsonResponse({ ok: true });
  }

  // Paper Seal & QR Integrity Verification (HMAC-SHA256)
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

    if (typeof body.qrPayload === 'string' && body.qrPayload.trim().startsWith('{')) {
      try {
        const obj = JSON.parse(body.qrPayload.trim()) as Record<string, unknown>;
        if (typeof obj.examId === 'string') examId = cleanText(obj.examId, 80);
        if (typeof obj.form === 'string') versionLabel = cleanText(obj.form, 40);
        if (typeof obj.versionLabel === 'string') versionLabel = cleanText(obj.versionLabel, 40);
        if (obj.seed !== undefined) seed = Number(obj.seed);
        if (typeof obj.fp === 'string') fp = cleanText(obj.fp, 64);
      } catch {
        return jsonResponse({ error: 'صيغة رمز QR غير صالحة للقراءة.' }, 400);
      }
    }
    if (!examId && !(Number.isFinite(seed) && seed > 0)) {
      return jsonResponse({ error: 'يرجى إدخال معرف الامتحان والبذرة أو لصق رمز QR.' }, 400);
    }
    const ownerFilter = profile.role === 'admin' ? '' : `teacher_id=eq.${encodeURIComponent(authUser.id)}&`;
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
    const expectedFp = await computeIntegrityDigest(
      cfg.secret,
      String(found.exam_id),
      String(found.version_label),
      Number(found.seed)
    );
    const matches = !fp || timingSafeEqualStr(fp.toUpperCase(), expectedFp);
    return jsonResponse({
      valid: matches,
      status: matches ? 'AUTHENTIC' : 'TAMPERED',
      expectedFingerprint: expectedFp,
      versionLabel: versionLabel || found.version_label,
      messageAr: matches
        ? 'الورقة أصلية ومطابقة 100% لختم الخادم التشفيري.'
        : 'تحذير: بصمة التوقيع لا تطابق الختم التشفيري المسجل على الخادم!',
      messageEn: matches
        ? 'Paper seal verified — authentic and matches server HMAC digest.'
        : 'Warning: Paper fingerprint failed HMAC seal verification.',
    });
  }

  // OMR & Graded Submissions
  if (path === '/api/submissions') {
    if (method === 'GET') {
      const examId = cleanText(url.searchParams.get('examId') || '', 80);
      const examFilter = examId ? `&exam_id=eq.${encodeURIComponent(examId)}` : '';
      const res = await supaRest(cfg.url, cfg.serviceKey, `graded_submissions?teacher_id=eq.${encodeURIComponent(authUser.id)}${examFilter}&select=*&order=graded_at.desc`);
      return jsonResponse({ submissions: Array.isArray(res.data) ? res.data : [] }, res.ok ? 200 : res.status);
    }
    if (method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const examId = cleanText(body.examId, 80);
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
      return jsonResponse({ submission: created.data[0] }, 201);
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
      return jsonResponse({ submission: patched.data[0] });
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
};
