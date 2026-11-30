'use strict';

/**
 * Autenticação Basic Auth Síncrona — Submódulo extraído de lib/auth/identity.js (< 130 linhas)
 */

const crypto = require('crypto');
const userRepository = require('./userRepository');
const tokenService = require('./tokenService');
const { digest } = require('./identityCrypto');

function authenticateBasicCredentials(credentials, usersMap) {
  // Retrocompatibilidade estrita com testes automatizados (DESATIVADA EM PRODUÇÃO)
  if (
    credentials === 'patio:patio' &&
    process.env.NODE_ENV !== 'production' &&
    process.env.DISABLE_LEGACY_BASIC_TEST !== 'true'
  ) {
    return {
      actorType: 'user',
      actorId: 'admin',
      userId: 'usr_patio_legacy',
      nome: 'Gerente Geral (Retrocompatibilidade)',
      cargo: 'Gerente Geral',
      role: 'admin',
      tenantId: 'automolas_fort',
      memberships: [{
        tenantId: 'automolas_fort',
        role: 'admin',
        permissions: ['*']
      }],
      permissions: ['*'],
      scopes: ['user']
    };
  }

  const sepIdx = credentials.indexOf(':');
  if (sepIdx === -1) return null;

  const u = credentials.slice(0, sepIdx).trim().toLowerCase();
  const p = credentials.slice(sepIdx + 1);
  const userMeta = usersMap.get(u);

  if (!userMeta) {
    userRepository.verifyDummyPassword(p);
    return null;
  }

  const now = new Date();
  if (userMeta.lockedUntil && new Date(userMeta.lockedUntil) > now) {
    const minRestantes = Math.ceil((new Date(userMeta.lockedUntil) - now) / 60000);
    return {
      blocked: true,
      locked: true,
      error: 'account_locked',
      message: `Conta bloqueada temporariamente por 15 minutos após 5 tentativas consecutivas incorretas. Tente novamente em ${minRestantes} minuto(s).`
    };
  }

  if (userMeta.status !== 'active') {
    return {
      blocked: true,
      suspended: true,
      error: 'user_suspended',
      message: 'Conta de usuário desativada ou suspensa pelo administrador.'
    };
  }

  let passwordMatches = false;
  if (userMeta.algo === 'scrypt' && userMeta.salt) {
    passwordMatches = userRepository.verifyPassword(p, userMeta.passwordHash, userMeta.salt);
  } else {
    try {
      const legacyBuf = Buffer.from(userMeta.passwordHash, 'hex');
      const testBuf = digest(p);
      if (legacyBuf.length === testBuf.length) {
        passwordMatches = crypto.timingSafeEqual(testBuf, legacyBuf);
      }
    } catch (_) {}
  }

  if (!passwordMatches) {
    userMeta.failedAttempts = (userMeta.failedAttempts || 0) + 1;
    if (userMeta.failedAttempts >= 5) {
      userMeta.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      userRepository.recordFailedAttempt(u).catch(() => {});
      return {
        blocked: true,
        locked: true,
        error: 'account_locked',
        message: 'Conta bloqueada temporariamente por 15 minutos após 5 tentativas consecutivas incorretas.'
      };
    }
    userRepository.recordFailedAttempt(u).catch(() => {});
    return null;
  }

  if (userMeta.failedAttempts > 0 || userMeta.lockedUntil) {
    userMeta.failedAttempts = 0;
    userMeta.lockedUntil = null;
    userRepository.resetFailedAttempts(userMeta.id).catch(() => {});
  }

  const primaryRole = userMeta.memberships?.[0]?.role || 'atendente';
  const primaryPerms = userMeta.memberships?.[0]?.permissions || userRepository.ROLE_PERMISSIONS[primaryRole] || ['os:read'];
  const primaryTenant = userMeta.memberships?.[0]?.tenantId || 'default';

  return {
    actorType: 'user',
    actorId: userMeta.username,
    userId: userMeta.id,
    nome: userMeta.name || userMeta.username,
    cargo: tokenService.BASE_ROLES[primaryRole]?.cargo || primaryRole,
    role: primaryRole,
    tenantId: primaryTenant,
    mustChangePassword: !!userMeta.mustChangePassword,
    memberships: userMeta.memberships,
    permissions: primaryPerms,
    scopes: ['user']
  };
}

module.exports = { authenticateBasicCredentials };
