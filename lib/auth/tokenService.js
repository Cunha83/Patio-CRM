'use strict';

const crypto = require('crypto');
const { DEFAULT_INSECURE_SECRETS } = require('./identityCrypto');

const FORBIDDEN_SECRETS = new Set([
  ...DEFAULT_INSECURE_SECRETS,
  'patio_crm_jwt_secret_key_2026_super_secure',
  'your_auth_secret_here',
  'changeme',
  'dev-secret'
]);

let ephemeralDevSecret = null;

function getAuthSecret() {
  const envSecret = String(process.env.AUTH_SECRET || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    if (!envSecret || envSecret.length < 32 || FORBIDDEN_SECRETS.has(envSecret.toLowerCase())) {
      throw new Error(
        'Segurança: AUTH_SECRET obrigatório em produção com mínimo de 32 caracteres aleatórios.'
      );
    }
    return envSecret;
  }

  if (envSecret && !FORBIDDEN_SECRETS.has(envSecret.toLowerCase())) {
    return envSecret;
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

function assertProductionAuthSecret() {
  if (process.env.NODE_ENV === 'production') {
    getAuthSecret();
  }
  return true;
}

function getDefaultTokenTtlSeconds() {
  const raw = Number(process.env.AUTH_TOKEN_TTL_SECONDS);
  if (Number.isFinite(raw) && raw > 0) {
    return Math.min(86400, Math.max(300, Math.floor(raw)));
  }
  return 8 * 3600; // 8 horas por padrão
}

const BASE_ROLES = {
  admin: {
    role: 'admin',
    nome: 'Gerente Geral',
    cargo: 'Gerente Geral',
    permissions: ['*']
  },
  vendedor: {
    role: 'vendedor',
    nome: 'Consultor de Vendas',
    cargo: 'Consultor / Vendedor',
    permissions: [
      'os:read', 'os:write', 'patio:read', 'patio:write',
      'sales:read', 'sales:write', 'client:read', 'client:write',
      'inventory:read', 'quotation:read', 'quotation:write'
    ]
  },
  caixa: {
    role: 'caixa',
    nome: 'Operador Financeiro',
    cargo: 'Financeiro / Caixa',
    permissions: [
      'dashboard:read', 'financial:read', 'financial:write',
      'pix:read', 'pix:write', 'purchase:read', 'purchase:write',
      'sales:read', 'fiscal:read', 'fiscal:write'
    ]
  },
  mecanico: {
    role: 'mecanico',
    nome: 'Mecânico de Pátio',
    cargo: 'Mecânico / Operador de Box',
    permissions: [
      'patio:read', 'patio:write', 'os:read', 'os:write',
      'labor:write', 'inventory:read'
    ]
  }
};

function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  let base64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

function generateToken(payload, expiresInSeconds = getDefaultTokenTtlSeconds()) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const nowMs = Date.now();
  const now = Math.floor(nowMs / 1000);
  const ttl = Math.max(1, Math.floor(Number(expiresInSeconds) || getDefaultTokenTtlSeconds()));
  const jti = (payload && payload.jti) || ('ses_' + crypto.randomBytes(16).toString('hex'));

  const fullPayload = {
    ...payload,
    jti,
    iss: 'patio-crm',
    iat: now,
    iatMs: nowMs,
    exp: now + ttl
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const data = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto
    .createHmac('sha256', getAuthSecret())
    .update(data)
    .digest('base64url');

  return `${data}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;

  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, signature] = parts;
  if (!encodedHeader || !encodedPayload || !signature) return null;

  let header;
  try {
    header = JSON.parse(base64UrlDecode(encodedHeader));
  } catch (_) {
    return null;
  }
  if (!header || header.alg !== 'HS256' || header.typ !== 'JWT') {
    return null;
  }

  let secret;
  try {
    secret = getAuthSecret();
  } catch (_) {
    return null;
  }

  const data = `${encodedHeader}.${encodedPayload}`;
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expSigBuf = Buffer.from(expectedSignature);

  if (sigBuf.length !== expSigBuf.length || !crypto.timingSafeEqual(sigBuf, expSigBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    if (!payload || typeof payload !== 'object') return null;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= now) {
      return null;
    }
    if (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || payload.nbf > now)) {
      return null;
    }
    return payload;
  } catch (_) {
    return null;
  }
}

module.exports = {
  FORBIDDEN_SECRETS,
  BASE_ROLES,
  getAuthSecret,
  assertProductionAuthSecret,
  getDefaultTokenTtlSeconds,
  generateToken,
  verifyToken,
  base64UrlEncode,
  base64UrlDecode
};
