'use strict';

/**
 * Pátio CRM — Armazenamento Durável e Cache de Revogação de Sessões
 * Combina tabela SQLite `user_sessions` com lookup 100% síncrono em memória
 * para que o middleware de autenticação nunca dependa de I/O assíncrono por requisição.
 */

const { run, all } = require('../../db');

const COOKIE_NAME_SECURE = '__Host-patio_session';
const COOKIE_NAME_LOCAL = 'patio_session';

const revokedTokenIds = new Set();
const activeUserTokenIds = new Map(); // userId -> Set<tokenId>
const userRevokedBeforeMs = new Map(); // userId -> epochMs

async function createSession({ tokenId, userId, tenantId, expiresAt }) {
  if (!tokenId || !userId || !tenantId || !expiresAt) return;
  const tid = String(tokenId).trim();
  const uid = String(userId);
  revokedTokenIds.delete(tid);
  if (!activeUserTokenIds.has(uid)) activeUserTokenIds.set(uid, new Set());
  activeUserTokenIds.get(uid).add(tid);

  const now = new Date().toISOString();
  try {
    await run(
      `INSERT OR REPLACE INTO user_sessions (token_id, user_id, tenant_id, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, NULL)`,
      [tid, uid, String(tenantId), now, String(expiresAt)]
    );
  } catch (_) {}
}

async function revokeSession(tokenId) {
  if (!tokenId) return;
  const tid = String(tokenId).trim();
  if (!tid) return;
  revokedTokenIds.add(tid);
  for (const set of activeUserTokenIds.values()) {
    set.delete(tid);
  }
  const now = new Date().toISOString();
  try {
    await run(
      'UPDATE user_sessions SET revoked_at = COALESCE(revoked_at, ?) WHERE token_id = ?',
      [now, tid]
    );
  } catch (_) {}
}

async function revokeAllUserSessions(userId) {
  if (!userId) return;
  const uid = String(userId);
  const cutoffMs = Date.now();
  const prev = userRevokedBeforeMs.get(uid) || 0;
  userRevokedBeforeMs.set(uid, Math.max(cutoffMs, prev));

  const cachedTokens = activeUserTokenIds.get(uid);
  if (cachedTokens) {
    for (const tid of cachedTokens) {
      revokedTokenIds.add(tid);
    }
    cachedTokens.clear();
  }

  const now = new Date().toISOString();
  try {
    const rows = await all(
      'SELECT token_id FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL',
      [uid]
    );
    for (const r of rows || []) {
      if (r && r.token_id) revokedTokenIds.add(String(r.token_id));
    }
    await run(
      'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL',
      [now, uid]
    );
  } catch (_) {}
}

async function loadRevocationsFromDB() {
  const nowIso = new Date().toISOString();
  try {
    const rows = await all(
      'SELECT token_id FROM user_sessions WHERE revoked_at IS NOT NULL AND expires_at > ?',
      [nowIso]
    );
    for (const r of rows || []) {
      if (r && r.token_id) revokedTokenIds.add(String(r.token_id));
    }
    return (rows || []).length;
  } catch (_) {
    return 0;
  }
}

function isSessionRevoked(payload) {
  if (!payload || typeof payload !== 'object') return true;
  const tid = payload.jti ? String(payload.jti) : '';
  if (tid && revokedTokenIds.has(tid)) {
    return true;
  }
  const uid = payload.userId !== undefined && payload.userId !== null
    ? String(payload.userId)
    : (payload.id !== undefined && payload.id !== null ? String(payload.id) : '');

  if (uid && tid && activeUserTokenIds.get(uid)?.has(tid)) {
    return false;
  }

  if (uid && userRevokedBeforeMs.has(uid)) {
    const cutoffMs = userRevokedBeforeMs.get(uid);
    if (typeof payload.iatMs === 'number') {
      if (payload.iatMs <= cutoffMs) return true;
    } else if (typeof payload.iat !== 'number' || payload.iat * 1000 <= cutoffMs) {
      return true;
    }
  }
  return false;
}

function clearMemoryCache() {
  revokedTokenIds.clear();
  activeUserTokenIds.clear();
  userRevokedBeforeMs.clear();
}

function isSecureRequest(req) {
  if (!req) return false;
  if (req.secure) return true;
  const xfProto = req.headers && req.headers['x-forwarded-proto'];
  if (typeof xfProto === 'string') {
    return xfProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return false;
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch (_) {
        out[key] = val;
      }
    }
  }
  return out;
}

function extractSessionCookie(req) {
  const raw = req && req.headers ? req.headers.cookie : '';
  if (!raw) return '';
  const cookies = parseCookies(raw);
  return cookies[COOKIE_NAME_SECURE] || cookies[COOKIE_NAME_LOCAL] || '';
}

function buildSessionCookieHeader(token, { secure = false, maxAgeSeconds = 8 * 3600 } = {}) {
  const name = secure ? COOKIE_NAME_SECURE : COOKIE_NAME_LOCAL;
  const age = Math.max(60, Math.floor(Number(maxAgeSeconds) || 8 * 3600));
  const parts = [
    `${name}=${encodeURIComponent(String(token || ''))}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${age}`
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function buildClearSessionCookieHeader({ secure = false } = {}) {
  const headers = [
    `${COOKIE_NAME_LOCAL}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
  ];
  if (secure) {
    headers.push(`${COOKIE_NAME_SECURE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure`);
  }
  return headers;
}

module.exports = {
  COOKIE_NAME_SECURE,
  COOKIE_NAME_LOCAL,
  createSession,
  revokeSession,
  revokeAllUserSessions,
  loadRevocationsFromDB,
  isSessionRevoked,
  clearMemoryCache,
  isSecureRequest,
  extractSessionCookie,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader
};
