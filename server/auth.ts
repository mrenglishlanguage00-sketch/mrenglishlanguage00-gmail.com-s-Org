import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const SECRET_FILE = path.resolve(DATA_DIR, '.session_secret');
let cachedFallbackSecret: string | null = null;

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  if (cachedFallbackSecret) return cachedFallbackSecret;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) {
        cachedFallbackSecret = existing;
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    cachedFallbackSecret = generated;
    return generated;
  } catch {
    cachedFallbackSecret = crypto.randomBytes(32).toString('hex');
    return cachedFallbackSecret;
  }
}

export function getSessionSecretDiagnostics(): {
  source: 'env' | 'local_file' | 'ephemeral';
  productionReady: boolean;
} {
  if (process.env.SESSION_SECRET?.trim()) {
    return { source: 'env', productionReady: process.env.SESSION_SECRET.trim().length >= 32 };
  }
  if (fs.existsSync(SECRET_FILE)) {
    return { source: 'local_file', productionReady: process.env.NODE_ENV !== 'production' };
  }
  return { source: 'ephemeral', productionReady: false };
}

export function generateSecureOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpToken(
  email: string,
  purpose: 'password_reset' | 'email_verify',
  code: string
): string {
  const normalized = `${email.trim().toLowerCase()}::${purpose}::${code.trim()}`;
  return crypto.createHmac('sha256', getSessionSecret()).update(normalized).digest('hex');
}

export function verifyOtpHash(
  email: string,
  purpose: 'password_reset' | 'email_verify',
  candidateCode: string,
  expectedHash: string
): boolean {
  if (!/^\d{6}$/.test(String(candidateCode || '').trim())) return false;
  const computed = hashOtpToken(email, purpose, candidateCode);
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(String(expectedHash || ''), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function verifyTurnstileToken(token?: string, remoteIp?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true; // Optional unless configured in environment
  const cleaned = String(token || '').trim();
  if (!cleaned) return false;
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', cleaned);
    if (remoteIp && remoteIp !== 'unknown') form.set('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export function hashPassword(password: string): string {
  if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
    throw new Error('Invalid password length.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || password.length === 0 || password.length > 128) return false;
  if (typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex || !/^[0-9a-fA-F]{128}$/.test(keyHex)) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface SessionPayload {
  userId: string;
  role: 'teacher' | 'admin';
  email: string;
  ver?: number;
  uaHash?: string;
  dfp?: string;
  exp: number;
}

export function extractClientDeviceToken(req: Request): string {
  const raw = req.headers['x-device-fingerprint'];
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (typeof val !== 'string') return '';
  const cleaned = val.trim();
  if (!/^[a-zA-Z0-9_-]{12,80}$/.test(cleaned)) return '';
  return cleaned;
}

export function computeUserAgentHash(req: Request): string {
  const ua = String(req.headers['user-agent'] || '').trim().slice(0, 400);
  return crypto.createHash('sha256').update(ua || 'unknown-ua').digest('hex').slice(0, 16);
}

export function computeDeviceTokenHash(deviceToken: string): string {
  return crypto.createHash('sha256').update(deviceToken).digest('hex').slice(0, 16);
}

export function buildSessionContextBinding(req: Request): { uaHash: string; dfp?: string } {
  const uaHash = computeUserAgentHash(req);
  const token = extractClientDeviceToken(req);
  return token ? { uaHash, dfp: computeDeviceTokenHash(token) } : { uaHash };
}

export function isSessionContextValid(payload: SessionPayload, req: Request): boolean {
  if (payload.uaHash) {
    const reqUaHash = computeUserAgentHash(req);
    const a = Buffer.from(payload.uaHash, 'utf8');
    const b = Buffer.from(reqUaHash, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
  }
  if (payload.dfp) {
    const reqToken = extractClientDeviceToken(req);
    if (reqToken) {
      const reqDfp = computeDeviceTokenHash(reqToken);
      const a = Buffer.from(payload.dfp, 'utf8');
      const b = Buffer.from(reqDfp, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return false;
      }
    }
  }
  return true;
}

export function signSessionToken(
  payload: Omit<SessionPayload, 'exp'>,
  ttlMs = 1000 * 60 * 60 * 24 * 7
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    ver: payload.ver ?? 1,
    exp: Date.now() + ttlMs,
  };
  const data = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (!parsed.userId || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').map((c) => c.trim());
    const found = cookies.find((c) => c.startsWith('examstore_session='));
    if (found) {
      return decodeURIComponent(found.split('=').slice(1).join('='));
    }
  }
  return null;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie('examstore_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie('examstore_session', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
}

/**
 * Validates that an entered full name consists of at least 4 distinct Arabic words.
 */
export function validateQuadrupleArabicName(name: string): boolean {
  if (typeof name !== 'string' || name.length > 160) return false;
  const cleaned = name.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned.length > 160) return false;
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length < 4) return false;
  const arabicWordRegex = /^[\u0621-\u064A\u0671-\u06D3]{2,}$/;
  return parts.every((part) => arabicWordRegex.test(part));
}

export function createHumanChallenge(): { question: string; token: string } {
  const a = crypto.randomInt(4, 19);
  const b = crypto.randomInt(2, 12);
  const answer = String(a + b);
  const expiresAt = Date.now() + 1000 * 60 * 15;
  const payload = Buffer.from(JSON.stringify({ answer, expiresAt })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return {
    question: `${a} + ${b}`,
    token: `${payload}.${sig}`,
  };
}

export function verifyHumanChallenge(token: string, userAnswer: string): boolean {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      answer: string;
      expiresAt: number;
    };
    if (parsed.expiresAt < Date.now()) return false;
    return parsed.answer === String(userAnswer).trim();
  } catch {
    return false;
  }
}

export function computeVersionIntegrityDigest(examId: string, versionLabel: string, seed: number): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${examId}::${versionLabel}::${seed}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
}

export function csrfOriginGuard(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (hasBearer) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin === 'null') {
    res.status(403).json({ error: 'Null origin is not permitted.' });
    return;
  }
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
      res.status(403).json({ error: 'Request origin mismatch.' });
      return;
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  if (referer && host) {
    try {
      const refererHost = new URL(referer).host;
      if (refererHost !== host) {
        res.status(403).json({ error: 'Request referer mismatch.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request referer.' });
      return;
    }
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest' && req.headers['sec-fetch-site'] !== 'cross-site') {
    next();
    return;
  }
  res.status(403).json({ error: 'Request origin verification failed.' });
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: 'تم تجاوز الحد المسموح من المحاولات. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.every((ts) => now - ts >= windowMs)) hits.delete(k);
      }
    }
    next();
  };
}

interface LoginAttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCKOUT_MS = 10 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;
const failedLoginAttempts = new Map<string, LoginAttemptRecord>();

export function getRequestClientIp(req: Request): string {
  return (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown'
  );
}

function makeLoginAttemptKey(ip: string, email: string): string {
  return `${ip}::${email.trim().toLowerCase()}`;
}

export function checkLoginBlock(ip: string, email: string): { blocked: boolean; retryAfterSec: number } {
  const key = makeLoginAttemptKey(ip, email);
  const rec = failedLoginAttempts.get(key);
  if (!rec) return { blocked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (rec.lockedUntil > now) {
    return { blocked: true, retryAfterSec: Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000)) };
  }
  if (now - rec.firstAttemptAt > LOGIN_WINDOW_MS) {
    failedLoginAttempts.delete(key);
  }
  return { blocked: false, retryAfterSec: 0 };
}

export function recordFailedLogin(
  ip: string,
  email: string
): { lockedNow: boolean; count: number; retryAfterSec: number } {
  const key = makeLoginAttemptKey(ip, email);
  const now = Date.now();
  const prev = failedLoginAttempts.get(key);

  let next: LoginAttemptRecord;
  if (!prev || now - prev.firstAttemptAt > LOGIN_WINDOW_MS) {
    next = { count: 1, firstAttemptAt: now, lockedUntil: 0 };
  } else {
    next = {
      count: prev.count + 1,
      firstAttemptAt: prev.firstAttemptAt,
      lockedUntil: prev.lockedUntil,
    };
  }

  let lockedNow = false;
  if (next.count >= LOGIN_MAX_FAILURES) {
    next.lockedUntil = now + LOGIN_LOCKOUT_MS;
    lockedNow = true;
  }

  failedLoginAttempts.set(key, next);
  if (failedLoginAttempts.size > 2000) {
    for (const [k, v] of failedLoginAttempts.entries()) {
      if (v.lockedUntil <= now && now - v.firstAttemptAt > LOGIN_WINDOW_MS) {
        failedLoginAttempts.delete(k);
      }
    }
  }

  return {
    lockedNow,
    count: next.count,
    retryAfterSec: next.lockedUntil > now ? Math.max(1, Math.ceil((next.lockedUntil - now) / 1000)) : 0,
  };
}

export function clearFailedLogins(ip: string, email: string): void {
  failedLoginAttempts.delete(makeLoginAttemptKey(ip, email));
}

export function getActiveSecurityLocks(): Array<{
  email: string;
  ip: string;
  count: number;
  lockedUntil: string;
  remainingSec: number;
}> {
  const now = Date.now();
  const out: Array<{
    email: string;
    ip: string;
    count: number;
    lockedUntil: string;
    remainingSec: number;
  }> = [];

  for (const [key, rec] of failedLoginAttempts.entries()) {
    if (rec.lockedUntil > now) {
      const sepIdx = key.indexOf('::');
      const ip = sepIdx >= 0 ? key.slice(0, sepIdx) : 'unknown';
      const email = sepIdx >= 0 ? key.slice(sepIdx + 2) : key;
      out.push({
        email,
        ip,
        count: rec.count,
        lockedUntil: new Date(rec.lockedUntil).toISOString(),
        remainingSec: Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000)),
      });
    } else if (now - rec.firstAttemptAt > LOGIN_WINDOW_MS) {
      failedLoginAttempts.delete(key);
    }
  }

  return out;
}

export interface EncryptedBackupEnvelope {
  format: 'examstore_encrypted_backup_v1';
  algorithm: 'aes-256-gcm';
  kdf: 'scrypt';
  salt: string;
  iv: string;
  tag: string;
  ciphertext: string;
  createdAt: string;
}

export function encryptJsonWithPassphrase(payload: unknown, passphrase: string): EncryptedBackupEnvelope {
  if (!passphrase || passphrase.length < 8 || passphrase.length > 128) {
    throw new Error('Passphrase must be between 8 and 128 characters long.');
  }
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    format: 'examstore_encrypted_backup_v1',
    algorithm: 'aes-256-gcm',
    kdf: 'scrypt',
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
    createdAt: new Date().toISOString(),
  };
}

export function decryptJsonWithPassphrase(envelope: unknown, passphrase: string): Record<string, unknown> {
  if (!passphrase || passphrase.length < 8 || passphrase.length > 128) {
    throw new Error('Passphrase must be between 8 and 128 characters long.');
  }
  if (!envelope || typeof envelope !== 'object') {
    throw new Error('Invalid encrypted backup envelope.');
  }
  const env = envelope as Partial<EncryptedBackupEnvelope>;
  if (
    env.format !== 'examstore_encrypted_backup_v1' ||
    env.algorithm !== 'aes-256-gcm' ||
    !env.salt ||
    !env.iv ||
    !env.tag ||
    !env.ciphertext
  ) {
    throw new Error('Unsupported or corrupted encrypted backup format.');
  }

  const salt = Buffer.from(env.salt, 'base64');
  const iv = Buffer.from(env.iv, 'base64');
  const tag = Buffer.from(env.tag, 'base64');
  const ciphertext = Buffer.from(env.ciphertext, 'base64');

  const key = crypto.scryptSync(passphrase, salt, 32);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const parsed = JSON.parse(decrypted) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Decrypted payload is not a valid snapshot.');
  }
  return parsed;
}

interface CachedJwksEntry {
  fetchedAt: number;
  keys: Array<Record<string, unknown> & { kid?: string; alg?: string; kty?: string; crv?: string }>;
}

const jwksCache = new Map<string, CachedJwksEntry>();
const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;

async function fetchJwksKeys(jwksUrl: string, forceRefresh = false) {
  const now = Date.now();
  const cached = jwksCache.get(jwksUrl);
  if (!forceRefresh && cached && now - cached.fetchedAt < JWKS_CACHE_TTL_MS) {
    return cached.keys;
  }
  const res = await fetch(jwksUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`JWKS HTTP ${res.status}`);
  }
  const json = (await res.json()) as { keys?: CachedJwksEntry['keys'] };
  const keys = Array.isArray(json.keys) ? json.keys : [];
  jwksCache.set(jwksUrl, { fetchedAt: now, keys });
  return keys;
}

export async function verifySupabaseAccessTokenViaJwks(
  token: string,
  jwksUrl: string,
  expectedIssuer?: string
): Promise<{ sub: string; email?: string; role?: string; exp: number } | null> {
  if (!token || !jwksUrl) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      sub?: string;
      email?: string;
      role?: string;
      exp?: number;
      iss?: string;
    };

    if (!payload.sub || !payload.exp || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    if (expectedIssuer && payload.iss && !payload.iss.startsWith(expectedIssuer)) {
      return null;
    }

    let keys = await fetchJwksKeys(jwksUrl, false);
    let jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
    if (!jwk && header.kid) {
      keys = await fetchJwksKeys(jwksUrl, true);
      jwk = keys.find((k) => k.kid === header.kid);
    }
    if (!jwk) return null;

    const publicKey = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
    const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8');
    const signature = Buffer.from(parts[2], 'base64url');

    const alg = String(header.alg || jwk.alg || 'ES256').toUpperCase();
    const hashAlg = alg.endsWith('384') ? 'sha384' : alg.endsWith('512') ? 'sha512' : 'sha256';
    const isEc = jwk.kty === 'EC' || alg.startsWith('ES');

    const valid = isEc
      ? crypto.verify(hashAlg, signingInput, { key: publicKey, dsaEncoding: 'ieee-p1363' }, signature)
      : crypto.verify(hashAlg, signingInput, publicKey, signature);

    if (!valid) return null;
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}



