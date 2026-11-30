'use strict';

const crypto = require('crypto');
const userRepository = require('./userRepository');
const tokenService = require('./tokenService');
const sessionStore = require('./sessionStore');
const { DEFAULT_INSECURE_SECRETS, digest, safeCompare } = require('./identityCrypto');
const { authenticateBasicCredentials } = require('./identityBasicAuth');

class IdentityRegistry {
  constructor(options = {}) {
    this.allowWeakInTest = !!options.allowWeakInTest;
    this.apiKeys = new Map();
    this.users = new Map();
  }

  validateEntropy(secret, fieldName = 'Credencial') {
    if (this.allowWeakInTest) return;
    const s = String(secret || '').trim();
    if (!s || s.length < 12 || DEFAULT_INSECURE_SECRETS.has(s.toLowerCase())) {
      throw new Error(`${fieldName} rejeitada: credencial fraca ou padrão detectada. Forneça uma chave segura com no mínimo 12 caracteres.`);
    }
  }

  registerApiKey({ key, tenantId, name, scopes = ['*'] }) {
    this.validateEntropy(key, 'API Key');
    if (!tenantId || typeof tenantId !== 'string') {
      throw new Error('API Key deve ter um tenantId explícito vinculado.');
    }
    const hash = digest(key).toString('hex');
    const scopeList = Array.isArray(scopes) ? scopes : [scopes];
    this.apiKeys.set(hash, {
      keyHash: hash,
      tenantId: tenantId.trim(),
      name: name || `key_${tenantId}`,
      scopes: scopeList,
      permissions: scopeList.includes('*')
        ? userRepository.ROLE_PERMISSIONS.admin
        : scopeList
    });
  }

  registerUser({
    username,
    password,
    passwordHash = null,
    salt = null,
    memberships = [],
    id = null,
    name = '',
    status = 'active',
    mustChangePassword = false
  }) {
    if (!username || typeof username !== 'string') {
      throw new Error('Usuário deve ter um username válido.');
    }
    const cleanUsername = username.trim().toLowerCase();

    let finalHash = passwordHash;
    let finalSalt = salt;

    if (!finalHash) {
      this.validateEntropy(password, 'Senha de usuário');
      finalSalt = crypto.randomBytes(16).toString('hex');
      finalHash = userRepository.hashPassword(password, finalSalt);
    }

    const formattedMemberships = memberships.map(m => {
      const role = m.role || 'atendente';
      return {
        tenantId: m.tenantId.trim(),
        role,
        permissions: m.permissions || userRepository.ROLE_PERMISSIONS[role] || ['os:read']
      };
    });

    this.users.set(cleanUsername, {
      id: id || `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      username: cleanUsername,
      name: name || cleanUsername,
      passwordHash: finalHash,
      salt: finalSalt,
      algo: 'scrypt',
      status: status || 'active',
      mustChangePassword: !!mustChangePassword,
      memberships: formattedMemberships
    });
  }

  async loadFromDB() {
    this.initializationPromise = (async () => {
      try {
        const { all } = require('../../db');
        await sessionStore.loadRevocationsFromDB();
        const userRows = await all('SELECT * FROM users');
        if (!userRows || userRows.length === 0) return 0;

        for (const u of userRows) {
          const memRows = await all('SELECT * FROM memberships WHERE user_id = ?', [u.id]);
          const memberships = (memRows || []).map(m => ({
            tenantId: m.tenant_id,
            role: m.role,
            permissions: JSON.parse(m.permissions_json || '[]')
          }));

          this.users.set(u.username.toLowerCase(), {
            id: u.id,
            username: u.username.toLowerCase(),
            name: u.name || u.username,
            passwordHash: u.password_hash,
            salt: u.password_salt,
            algo: u.password_algo || 'scrypt',
            mustChangePassword: !!u.must_change_password,
            status: u.status || 'active',
            failedAttempts: u.failed_login_attempts || 0,
            lockedUntil: u.locked_until || null,
            memberships
          });
        }
        return userRows.length;
      } catch (err) {
        console.warn('[IdentityRegistry] Aviso ao carregar usuários do SQLite:', err.message);
        return 0;
      }
    })();
    return this.initializationPromise;
  }

  async syncUser(username) {
    if (!username) return null;
    try {
      const cleanUsername = String(username).trim().toLowerCase();
      const { get, all } = require('../../db');
      const u = await get('SELECT * FROM users WHERE lower(username) = ?', [cleanUsername]);
      if (!u) {
        this.users.delete(cleanUsername);
        return null;
      }
      const memRows = await all('SELECT * FROM memberships WHERE user_id = ?', [u.id]);
      const memberships = (memRows || []).map(m => ({
        tenantId: m.tenant_id,
        role: m.role,
        permissions: JSON.parse(m.permissions_json || '[]')
      }));
      const userMeta = {
        id: u.id,
        username: cleanUsername,
        name: u.name || u.username,
        passwordHash: u.password_hash,
        salt: u.password_salt,
        algo: u.password_algo || 'scrypt',
        mustChangePassword: !!u.must_change_password,
        status: u.status || 'active',
        failedAttempts: u.failed_login_attempts || 0,
        lockedUntil: u.locked_until || null,
        memberships
      };
      this.users.set(cleanUsername, userMeta);
      return userMeta;
    } catch (err) {
      console.warn('[IdentityRegistry] Erro ao sincronizar usuário:', err.message);
      return null;
    }
  }

  invalidateUser(username) {
    if (!username) return;
    this.users.delete(String(username).trim().toLowerCase());
  }

  _authenticateJwtToken(token) {
    const payload = tokenService.verifyToken(token);
    if (!payload) return null;
    if (sessionStore.isSessionRevoked(payload)) return null;
    if (!payload.role || !payload.tenantId) return null;

    const cleanUser = String(payload.username || payload.actorId || '').trim().toLowerCase();
    const userMeta = cleanUser ? this.users.get(cleanUser) : null;

    if (userMeta) {
      const now = new Date();
      if (userMeta.lockedUntil && new Date(userMeta.lockedUntil) > now) {
        const minRestantes = Math.ceil((new Date(userMeta.lockedUntil) - now) / 60000);
        return {
          blocked: true,
          locked: true,
          error: 'account_locked',
          message: `Conta bloqueada temporariamente. Tente novamente em ${minRestantes} minuto(s).`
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
    }

    const activeMemberships = userMeta && Array.isArray(userMeta.memberships) && userMeta.memberships.length > 0
      ? userMeta.memberships
      : [{
        tenantId: payload.tenantId,
        role: payload.role,
        permissions: payload.permissoes || payload.permissions || userRepository.ROLE_PERMISSIONS[payload.role] || ['os:read']
      }];

    const matchingMem = activeMemberships.find(m => m.tenantId === payload.tenantId) ||
      (activeMemberships.some(m => m.role === 'platform_admin') ? activeMemberships[0] : null);
    if (!matchingMem) return null;

    const role = matchingMem.role || payload.role;
    const perms = matchingMem.permissions || payload.permissoes || payload.permissions ||
      userRepository.ROLE_PERMISSIONS[role] || ['os:read'];

    return {
      actorType: 'user',
      actorId: payload.username || payload.actorId,
      userId: userMeta?.id || payload.userId || payload.id,
      nome: userMeta?.name || payload.nome || payload.username,
      cargo: payload.cargo || tokenService.BASE_ROLES[role]?.cargo || role,
      role,
      tenantId: payload.tenantId,
      jti: payload.jti || null,
      mustChangePassword: userMeta ? !!userMeta.mustChangePassword : !!payload.mustChangePassword,
      memberships: activeMemberships,
      permissions: perms,
      scopes: ['user']
    };
  }

  authenticate(req) {
    const reqApiKey = req.headers ? req.headers['x-api-key'] : null;
    if (typeof reqApiKey === 'string' && reqApiKey.length > 0) {
      const hash = digest(reqApiKey).toString('hex');
      for (const [registeredHash, keyMeta] of this.apiKeys) {
        if (crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(registeredHash))) {
          return {
            actorType: 'api_key',
            actorId: keyMeta.name,
            tenantId: keyMeta.tenantId,
            scopes: keyMeta.scopes,
            permissions: keyMeta.permissions,
            memberships: [{ tenantId: keyMeta.tenantId, role: 'service_admin', permissions: keyMeta.permissions }]
          };
        }
      }
    }

    const authHeader = req.headers ? (req.headers.authorization || '') : '';
    const matchBearer = /^Bearer\s+(.+)$/i.exec(authHeader);
    if (matchBearer) {
      return this._authenticateJwtToken(matchBearer[1].trim());
    }

    const cookieToken = sessionStore.extractSessionCookie(req);
    if (cookieToken) {
      const cookieAuth = this._authenticateJwtToken(cookieToken);
      if (cookieAuth) return cookieAuth;
    }

    const matchBasic = /^Basic\s+(.+)$/i.exec(authHeader);
    if (matchBasic) {
      try {
        const credentials = Buffer.from(matchBasic[1], 'base64').toString('utf8');
        return authenticateBasicCredentials(credentials, this.users);
      } catch (_) {}
    }

    return null;
  }
}

module.exports = {
  IdentityRegistry,
  safeCompare,
  digest
};
