import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type { BannedDeviceRecord, ThreatEventRecord, ThreatSeverity } from '../src/types/exam.ts';
import {
  clearSessionCookie,
  computeUserAgentHash,
  extractClientDeviceToken,
  getRequestClientIp,
} from './auth.ts';
import { loadDb, saveDb, type DatabaseState } from './db.ts';
import { sanitizePlainString } from './sanitize.ts';

export interface DeviceIdentity {
  deviceId: string;
  ipAddress: string;
  userAgent: string;
  uaHash: string;
  clientToken: string;
}

const DEVICE_SCORE_WINDOW_MS = 30 * 60 * 1000;
const AUTO_BAN_THRESHOLD = 100;
const deviceScores = new Map<string, { score: number; windowStart: number }>();

export function extractDeviceIdentity(req: Request): DeviceIdentity {
  const ipAddress = getRequestClientIp(req);
  const userAgent = sanitizePlainString(String(req.headers['user-agent'] || 'unknown'), 260) || 'unknown';
  const uaHash = computeUserAgentHash(req);
  const clientToken = extractClientDeviceToken(req);

  const seedInput = clientToken ? `${clientToken}|${uaHash}` : `${ipAddress}|${uaHash}`;
  const digest = crypto.createHash('sha256').update(seedInput).digest('hex').slice(0, 20);

  return {
    deviceId: `dev_${digest}`,
    ipAddress,
    userAgent,
    uaHash,
    clientToken,
  };
}

function isBanExpired(ban: BannedDeviceRecord): boolean {
  if (!ban.expiresAt) return false;
  const exp = Date.parse(ban.expiresAt);
  return Number.isFinite(exp) && exp <= Date.now();
}

export function findActiveBanForRequest(
  db: DatabaseState,
  identity: DeviceIdentity
): BannedDeviceRecord | null {
  const list = db.bannedDevices || [];
  for (const ban of list) {
    if (isBanExpired(ban)) continue;
    if (ban.deviceId === identity.deviceId) return ban;
    if (identity.clientToken && ban.deviceId === identity.clientToken) return ban;
    if (
      ban.bannedBy === 'admin' &&
      ban.ipAddress &&
      ban.ipAddress !== 'unknown' &&
      ban.ipAddress !== '127.0.0.1' &&
      ban.ipAddress !== '::1' &&
      ban.ipAddress === identity.ipAddress
    ) {
      return ban;
    }
    if (
      ban.bannedBy === 'admin' &&
      ban.ipAddress &&
      (ban.ipAddress === '127.0.0.1' || ban.ipAddress === '::1') &&
      ban.deviceId.startsWith('ip_') &&
      ban.ipAddress === identity.ipAddress
    ) {
      return ban;
    }
  }
  return null;
}

function pruneExpiredBans(db: DatabaseState): boolean {
  const before = (db.bannedDevices || []).length;
  db.bannedDevices = (db.bannedDevices || []).filter((b) => !isBanExpired(b));
  return db.bannedDevices.length !== before;
}

function getOrIncrementScore(deviceId: string, points: number): number {
  const now = Date.now();
  const prev = deviceScores.get(deviceId);
  if (!prev || now - prev.windowStart > DEVICE_SCORE_WINDOW_MS) {
    const next = { score: points, windowStart: now };
    deviceScores.set(deviceId, next);
    return next.score;
  }
  prev.score += points;
  return prev.score;
}

export function banDeviceInDb(
  db: DatabaseState,
  params: {
    deviceId: string;
    ipAddress: string;
    userAgent: string;
    reason: string;
    triggerCategory: string;
    threatScore: number;
    actorUserId?: string;
    actorEmail?: string;
    bannedBy: 'auto_shield' | 'admin';
    durationHours?: number;
  }
): BannedDeviceRecord {
  if (!Array.isArray(db.bannedDevices)) db.bannedDevices = [];
  const now = new Date().toISOString();
  const expiresAt =
    params.durationHours && params.durationHours > 0
      ? new Date(Date.now() + params.durationHours * 3600 * 1000).toISOString()
      : null;

  const existingIdx = db.bannedDevices.findIndex((b) => b.deviceId === params.deviceId);
  const record: BannedDeviceRecord = {
    id: existingIdx >= 0 ? db.bannedDevices[existingIdx].id : `ban_${crypto.randomBytes(6).toString('hex')}`,
    deviceId: sanitizePlainString(params.deviceId, 80),
    ipAddress: sanitizePlainString(params.ipAddress, 64) || 'unknown',
    userAgent: sanitizePlainString(params.userAgent, 260) || 'unknown',
    reason: sanitizePlainString(params.reason, 300),
    triggerCategory: sanitizePlainString(params.triggerCategory, 80),
    threatScore: Math.max(0, Math.round(params.threatScore)),
    actorUserId: params.actorUserId ? sanitizePlainString(params.actorUserId, 60) : undefined,
    actorEmail: params.actorEmail ? sanitizePlainString(params.actorEmail, 160) : undefined,
    bannedBy: params.bannedBy,
    expiresAt,
    blockedAttemptsCount: existingIdx >= 0 ? db.bannedDevices[existingIdx].blockedAttemptsCount : 0,
    createdAt: existingIdx >= 0 ? db.bannedDevices[existingIdx].createdAt : now,
    lastSeenAt: now,
  };

  if (existingIdx >= 0) {
    db.bannedDevices[existingIdx] = record;
  } else {
    db.bannedDevices.unshift(record);
    if (db.bannedDevices.length > 500) {
      db.bannedDevices = db.bannedDevices.slice(0, 500);
    }
  }
  return record;
}

export function recordSecurityIncident(
  req: Request,
  opts: {
    category: string;
    severity: ThreatSeverity;
    points: number;
    details: string;
    actorUserId?: string;
    actorEmail?: string;
    actorRole?: 'teacher' | 'admin';
    forceBan?: boolean;
    banDurationHours?: number;
    terminateUserSessions?: boolean;
  }
): {
  identity: DeviceIdentity;
  cumulativeScore: number;
  banned: boolean;
  banRecord?: BannedDeviceRecord;
} {
  const identity = extractDeviceIdentity(req);
  const db = loadDb();
  pruneExpiredBans(db);

  // Never auto-ban an active verified administrator session
  const canAutoBan = opts.actorRole !== 'admin';
  const cumulativeScore = getOrIncrementScore(identity.deviceId, Math.max(0, opts.points));
  const shouldBan = canAutoBan && (Boolean(opts.forceBan) || cumulativeScore >= AUTO_BAN_THRESHOLD);

  let actionTaken: ThreatEventRecord['actionTaken'] = 'logged';
  let banRecord: BannedDeviceRecord | undefined;

  if ((opts.terminateUserSessions || shouldBan) && opts.actorUserId && canAutoBan) {
    const uIdx = db.users.findIndex((u) => u.id === opts.actorUserId);
    if (uIdx !== -1 && db.users[uIdx].role !== 'admin') {
      db.users[uIdx].sessionVersion = (db.users[uIdx].sessionVersion ?? 1) + 1;
      if (shouldBan) {
        db.users[uIdx].status = 'banned';
        db.users[uIdx].statusReason = `حظر تلقائي من درع الحماية: ${sanitizePlainString(opts.details, 180)}`;
      }
      actionTaken = 'terminated_session';
    }
  }

  if (shouldBan) {
    actionTaken = 'device_banned';
    banRecord = banDeviceInDb(db, {
      deviceId: identity.deviceId,
      ipAddress: identity.ipAddress,
      userAgent: identity.userAgent,
      reason: opts.details,
      triggerCategory: opts.category,
      threatScore: cumulativeScore,
      actorUserId: opts.actorUserId,
      actorEmail: opts.actorEmail,
      bannedBy: 'auto_shield',
      durationHours: opts.banDurationHours,
    });
  }

  if (!Array.isArray(db.threatEvents)) db.threatEvents = [];
  const evt: ThreatEventRecord = {
    id: `thr_${crypto.randomBytes(6).toString('hex')}`,
    deviceId: identity.deviceId,
    ipAddress: identity.ipAddress,
    userAgent: identity.userAgent,
    actorUserId: opts.actorUserId,
    actorEmail: opts.actorEmail,
    category: sanitizePlainString(opts.category, 80),
    severity: opts.severity,
    pointsAdded: opts.points,
    cumulativeScore,
    path: sanitizePlainString(req.originalUrl || req.path || '/', 200),
    method: sanitizePlainString(req.method || 'GET', 16),
    details: sanitizePlainString(opts.details, 280),
    actionTaken,
    createdAt: new Date().toISOString(),
  };
  db.threatEvents.unshift(evt);
  if (db.threatEvents.length > 400) {
    db.threatEvents = db.threatEvents.slice(0, 400);
  }

  db.auditLogs.unshift({
    id: `audit_${crypto.randomBytes(6).toString('hex')}`,
    actorId: opts.actorUserId || identity.deviceId,
    actorEmail: opts.actorEmail || identity.ipAddress,
    action: shouldBan ? 'SHIELD_DEVICE_BANNED' : `SHIELD_${opts.category}`,
    targetType: 'security_shield',
    targetId: identity.deviceId,
    details: `[${opts.severity.toUpperCase()} +${opts.points}=${cumulativeScore}] ${sanitizePlainString(opts.details, 220)}`,
    createdAt: evt.createdAt,
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }

  saveDb(db);
  return { identity, cumulativeScore, banned: shouldBan, banRecord };
}

/**
 * Early Gate Middleware: Immediately rejects and terminates any request coming from a banned device.
 */
export function deviceBanGateMiddleware(req: Request, res: Response, next: NextFunction): void {
  const identity = extractDeviceIdentity(req);
  const db = loadDb();
  const pruned = pruneExpiredBans(db);
  const activeBan = findActiveBanForRequest(db, identity);

  if (!activeBan) {
    if (pruned) saveDb(db);
    next();
    return;
  }

  activeBan.blockedAttemptsCount = (activeBan.blockedAttemptsCount || 0) + 1;
  activeBan.lastSeenAt = new Date().toISOString();
  saveDb(db);

  clearSessionCookie(res);
  res.status(403).json({
    error: 'تم حظر هذا الجهاز من الوصول إلى المنصة بواسطة درع الحماية الفعّال.',
    errorEn: 'Access terminated: this device is banned by Active Security Shield.',
    code: 'DEVICE_BANNED',
    deviceId: activeBan.deviceId,
    banReason: activeBan.reason,
    bannedAt: activeBan.createdAt,
    expiresAt: activeBan.expiresAt,
  });
}

const HONEYPOT_PATH_PATTERNS = [
  /\/\.env/i,
  /\/\.git/i,
  /\/wp-admin/i,
  /\/wp-login/i,
  /\/phpmyadmin/i,
  /\/\.data\/examstore\.json/i,
  /\/etc\/passwd/i,
  /\.\.[/\\]/,
  /%2e%2e[/\\%]/i,
  /\/server\/(auth|db)\.ts/i,
];

const INJECTION_PROBE_PATTERNS = [
  /<script[\s>]/i,
  /union\s+(all\s+)?select\s+/i,
  /\$\{jndi:/i,
  /__proto__/i,
  /constructor\s*\[\s*['"]?prototype/i,
];

const SCANNER_UA_PATTERNS = [
  /sqlmap/i,
  /nikto/i,
  /acunetix/i,
  /nessus/i,
  /masscan/i,
  /dirbuster/i,
  /gobuster/i,
  /nuclei/i,
];

/**
 * Layer-2 Intrusion Trap Middleware: Detects vulnerability scanners, traversal probes,
 * honeypot paths, and raw query/path injection attempts, immediately banning the offending device.
 */
export function intrusionTrapMiddleware(req: Request, res: Response, next: NextFunction): void {
  const fullUrl = String(req.originalUrl || req.url || '');
  const ua = String(req.headers['user-agent'] || '');

  let matchedReason = '';
  for (const rx of HONEYPOT_PATH_PATTERNS) {
    if (rx.test(fullUrl)) {
      matchedReason = `Sensitive path or traversal probe blocked (${sanitizePlainString(fullUrl, 120)})`;
      break;
    }
  }
  if (!matchedReason) {
    for (const rx of INJECTION_PROBE_PATTERNS) {
      if (rx.test(fullUrl)) {
        matchedReason = `Malicious URI payload signature blocked (${sanitizePlainString(fullUrl, 120)})`;
        break;
      }
    }
  }
  if (!matchedReason) {
    for (const rx of SCANNER_UA_PATTERNS) {
      if (rx.test(ua)) {
        matchedReason = `Automated offensive scanner signature blocked (${sanitizePlainString(ua, 100)})`;
        break;
      }
    }
  }

  if (!matchedReason) {
    next();
    return;
  }

  const incident = recordSecurityIncident(req, {
    category: 'INTRUSION_PROBE',
    severity: 'critical',
    points: 120,
    details: matchedReason,
    forceBan: true,
    terminateUserSessions: true,
  });

  clearSessionCookie(res);
  res.status(403).json({
    error: 'تم رصد محاولة اختراق وإنهاء الجلسة وحظر الجهاز فوراً.',
    errorEn: 'Intrusion attempt detected. Session terminated and device permanently banned.',
    code: 'DEVICE_BANNED',
    deviceId: incident.identity.deviceId,
    banReason: matchedReason,
  });
}

export function scanImageBufferForPolyglotSignatures(buf: Buffer): string | null {
  const headSlice = buf.subarray(0, Math.min(buf.length, 16384)).toString('utf8').toLowerCase();
  const tailSlice =
    buf.length > 16384
      ? buf.subarray(Math.max(0, buf.length - 4096)).toString('utf8').toLowerCase()
      : '';
  const combined = `${headSlice} ${tailSlice}`;
  if (combined.includes('<script')) return 'Embedded <script> tag inside image upload';
  if (combined.includes('<?php')) return 'Embedded PHP payload inside image upload';
  if (combined.includes('<svg') && combined.includes('onload')) return 'Embedded SVG event payload inside image upload';
  return null;
}

export function clearThreatScoreForDevice(deviceId: string): void {
  deviceScores.delete(deviceId);
}

const examReadBurstMap = new Map<string, { count: number; windowStart: number; strikes: number }>();

/**
 * Exam Data-Exfiltration Guard:
 * Allows normal teacher browsing freely, throttles abnormally rapid automated scraping bursts (429),
 * and only triggers a temporary auto-shield cooldown after repeated sustained scraping strikes.
 */
export function checkExamDataBurst(
  req: Request,
  user: { id: string; email: string; role: 'teacher' | 'admin' },
  kind: 'read' | 'export'
): { blocked: boolean; retryAfterSec?: number } {
  if (user.role === 'admin') return { blocked: false };
  const identity = extractDeviceIdentity(req);
  const key = `${user.id}:${identity.deviceId}:${kind}`;
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxPerMin = kind === 'export' ? 25 : 140;

  let entry = examReadBurstMap.get(key);
  if (!entry || now - entry.windowStart > windowMs) {
    entry = { count: 1, windowStart: now, strikes: entry ? Math.max(0, entry.strikes - 0.5) : 0 };
    examReadBurstMap.set(key, entry);
    return { blocked: false };
  }

  entry.count += 1;
  if (entry.count <= maxPerMin) {
    return { blocked: false };
  }

  entry.strikes += 1;
  const retryAfterSec = Math.max(5, Math.ceil((entry.windowStart + windowMs - now) / 1000));
  if (entry.strikes >= 4) {
    recordSecurityIncident(req, {
      category: 'EXAM_SCRAPING_BURST',
      severity: 'high',
      points: 100,
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      details: `Sustained automated exam ${kind} scraping detected (${entry.count}/min across multiple bursts).`,
      forceBan: true,
      banDurationHours: 24,
      terminateUserSessions: false,
    });
  } else if (entry.count === maxPerMin + 1) {
    recordSecurityIncident(req, {
      category: 'EXAM_READ_RATE_WARNING',
      severity: 'medium',
      points: 15,
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      details: `Temporary throttle applied for rapid exam ${kind} velocity (${entry.count}/min).`,
      forceBan: false,
      terminateUserSessions: false,
    });
  }
  return { blocked: true, retryAfterSec };
}

