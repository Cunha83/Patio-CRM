'use strict';

const crypto = require('crypto');
const { isValidTenantId } = require('../repository/stateRepository');
const { metrics } = require('../metrics');

function createAuthMiddleware(registry, options = {}) {
  const defaultSingleTenantId = options.defaultSingleTenantId || process.env.DEFAULT_SINGLE_TENANT_ID || null;
  const exactPublicPaths = new Set([
    '/', '/index.html', '/ready', '/health', '/style.css', '/favicon.ico'
  ]);
  const defaultPublicPrefixes = [
    '/aprovacao/', '/aprovacao.html', '/api/aprovacao/', '/orcamento/', '/api/orcamento/',
    '/api/webhooks/pix', '/webhooks/pix', '/health', '/ready',
    '/site', '/landing', '/marca', '/brand/',
    '/precos', '/cadastro', '/checkout', '/assinatura', '/termos', '/privacidade',
    '/webhooks/billing', '/api/public/', '/api/auth/signup',
    '/api/auth/login', '/api/auth/recuperar-senha', '/api/auth/resetar-senha',
    '/api/billing/checkout', '/api/billing/pix/qr/',
    '/video-motion', '/motion/', '/vendor/',
    '/js/', '/style.css', '/css/', '/favicon.ico'
  ];
  const publicPathPrefixes = options.publicPathPrefixes || defaultPublicPrefixes;

  return async function requireSecurityContext(req, res, next) {
    if (res && typeof res.setHeader === 'function') {
      res.setHeader('Vary', 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site');
    }

    const p = req.path || '';
    if (exactPublicPaths.has(p)) return next();
    if (req.method === 'GET' && p === '/api/tenant/theme') return next();
    if (publicPathPrefixes.some(prefix => p === prefix || p === prefix.slice(0, -1) || p.startsWith(prefix))) {
      return next();
    }
    if (registry && registry.initializationPromise) {
      await registry.initializationPromise;
    }
    const t0 = performance.now();
    const auth = registry.authenticate(req);

    if (auth && auth.blocked) {
      metrics.recordAuth({
        latencyMs: performance.now() - t0,
        success: false,
        errorType: auth.error || '403_blocked',
        tenantId: req.headers ? req.headers['x-tenant-id'] : null
      });
      const statusCode = auth.locked ? 423 : 403;
      return res.status(statusCode).json({ error: auth.error, message: auth.message });
    }

    if (!auth) {
      metrics.recordAuth({
        latencyMs: performance.now() - t0,
        success: false,
        errorType: '401_missing_or_invalid_credentials',
        tenantId: req.headers ? req.headers['x-tenant-id'] : null
      });
      const acceptHdr = String((req.headers && req.headers.accept) || '');
      const isApiOrJson = p.startsWith('/api/') || acceptHdr.includes('application/json');
      if (!isApiOrJson && res && typeof res.setHeader === 'function') {
        res.setHeader('WWW-Authenticate', 'Basic realm="Patio CRM", charset="UTF-8"');
      }
      if (res && typeof res.status === 'function') {
        return res.status(401).json({ error: 'Credenciais ausentes ou inválidas.' });
      }
      return;
    }

    // ── BLOQUEIO DE OPERAÇÕES SE TROCA DE SENHA FOR OBRIGATÓRIA ──
    if (auth.mustChangePassword) {
      const allowedPaths = ['/api/auth/change-password', '/api/auth/logout', '/api/auth/me'];
      if (req.path && !allowedPaths.includes(req.path)) {
        return res.status(403).json({
          error: 'password_change_required',
          message: 'Alteração de senha obrigatória antes de prosseguir com outras operações.'
        });
      }
    }

    // CSRF / Origem em métodos com efeitos colaterais
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      if (req.headers['sec-fetch-site'] === 'cross-site') {
        metrics.recordAuth({
          latencyMs: performance.now() - t0,
          success: false,
          errorType: '403_cross_site_request',
          tenantId: req.headers ? req.headers['x-tenant-id'] : null,
          actorId: auth.actorId
        });
        return res.status(403).json({ error: 'Origem não permitida.' });
      }
      if (req.headers.origin && req.headers.host) {
        try {
          if (new URL(req.headers.origin).host !== req.headers.host) {
            metrics.recordAuth({
              latencyMs: performance.now() - t0,
              success: false,
              errorType: '403_origin_mismatch',
              tenantId: req.headers ? req.headers['x-tenant-id'] : null,
              actorId: auth.actorId
            });
            return res.status(403).json({ error: 'Origem não permitida.' });
          }
        } catch (_) {
          metrics.recordAuth({
            latencyMs: performance.now() - t0,
            success: false,
            errorType: '403_invalid_origin_url',
            tenantId: req.headers ? req.headers['x-tenant-id'] : null,
            actorId: auth.actorId
          });
          return res.status(403).json({ error: 'Origem não permitida.' });
        }
      }
    }

    // ── ROTAS DE PLATAFORMA SAAS (REAL SOLUÇÕES) ──
    if (req.path && req.path.startsWith('/api/platform/')) {
      const isPlatformUser = (auth.actorType === 'api_key' && auth.scopes.includes('*')) ||
        (auth.actorType === 'user' && auth.memberships.some(m => ['platform_admin', 'platform_support'].includes(m.role)));

      if (!isPlatformUser) {
        metrics.recordAuth({
          latencyMs: performance.now() - t0,
          success: false,
          errorType: '403_platform_unauthorized',
          actorId: auth.actorId
        });
        return res.status(403).json({ error: 'Acesso negado: requer privilégios de plataforma SaaS (Real Soluções).' });
      }

      const platformMembership = auth.actorType === 'user'
        ? auth.memberships.find(m => ['platform_admin', 'platform_support'].includes(m.role)) || { role: 'platform_admin' }
        : { role: 'platform_admin' };

      const reqId = req.headers['x-request-id'] || (`req_${Date.now()}_` + crypto.randomBytes(4).toString('hex'));
      req.id = reqId;
      if (res && res.setHeader) res.setHeader('x-request-id', reqId);

      req.securityContext = {
        tenantId: '_platform_',
        actorId: auth.actorId,
        actorType: auth.actorType,
        userId: auth.userId || auth.actorId,
        role: platformMembership.role || 'platform_admin',
        permissions: platformMembership.role === 'platform_admin'
          ? ['platform:read', 'platform:manage', '*']
          : (platformMembership.permissions || ['platform:read', 'platform:support']),
        jti: auth.jti || null,
        mustChangePassword: !!auth.mustChangePassword,
        requestId: reqId,
        channel: 'http'
      };
      const supportAction = req.path === '/api/platform/support/impersonate' || /^\/api\/platform\/support\/sessions\/[^/]+\/close$/.test(req.path);
      const required = ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? 'platform:read' : (supportAction ? 'platform:support' : 'platform:manage');
      if (!req.securityContext.permissions.includes('*') && !req.securityContext.permissions.includes(required)) {
        return res.status(403).json({ error: 'Permissão de plataforma insuficiente.' });
      }
      return next();
    }

    // Resolução do Tenant Solicitado
    let requestedTenant = req.headers['x-tenant-id'];
    if (typeof requestedTenant === 'string') requestedTenant = requestedTenant.trim();

    if (!requestedTenant && req.query) {
      const qTenant = req.query.tenant || req.query.tenantId;
      if (typeof qTenant === 'string' && qTenant.trim()) {
        requestedTenant = qTenant.trim();
      }
    }

    if (!requestedTenant) {
      const isStaticAsset = req.path && (req.path.startsWith('/js/') || req.path.startsWith('/css/') || req.path === '/style.css' || req.path === '/favicon.ico');
      if (auth.actorType === 'user' && isValidTenantId(auth.tenantId)) {
        requestedTenant = auth.tenantId;
      } else if (auth.actorType === 'user' && Array.isArray(auth.memberships) && auth.memberships.length === 1 && isValidTenantId(auth.memberships[0].tenantId)) {
        requestedTenant = auth.memberships[0].tenantId;
      } else if (isStaticAsset && auth.actorType === 'user' && Array.isArray(auth.memberships) && auth.memberships.length >= 1) {
        requestedTenant = auth.memberships[0].tenantId;
      } else if (defaultSingleTenantId) {
        requestedTenant = defaultSingleTenantId;
      } else if (auth.actorType === 'api_key' && auth.tenantId) {
        requestedTenant = auth.tenantId;
      } else {
        metrics.recordAuth({
          latencyMs: performance.now() - t0,
          success: false,
          errorType: '403_missing_tenant',
          actorId: auth.actorId
        });
        return res.status(403).json({ error: 'Acesso negado: identificador de tenant ausente.' });
      }
    }

    if (!isValidTenantId(requestedTenant)) {
      metrics.recordAuth({
        latencyMs: performance.now() - t0,
        success: false,
        errorType: '403_invalid_tenant_id',
        tenantId: requestedTenant,
        actorId: auth.actorId
      });
      return res.status(403).json({ error: 'Acesso negado: identificador de tenant inválido.' });
    }

    // Validação de Associação (Membership / Tenant Binding)
    let isAuthorized = false;
    let permissions = [];
    let role = 'guest';
    let supportSessionData = null;

    // Checagem de Support Session (Impersonation Auditado)
    const supportSessionId = req.headers ? req.headers['x-support-session'] : null;
    if (supportSessionId) {
      try {
        const { getActiveSupportSession } = require('../../services/billing/platformAdminService');
        const session = getActiveSupportSession(supportSessionId);
        if (session && session.tenantId === requestedTenant) {
          const callerId = (auth.actorId || auth.username || '').toLowerCase();
          const isSessionOperator = callerId && callerId === (session.operator || '').toLowerCase();
          const isPlatformCaller = auth.actorType === 'api_key' ||
            (Array.isArray(auth.memberships) && auth.memberships.some(m => ['platform_admin', 'platform_support'].includes(m.role)));

          if (isSessionOperator || isPlatformCaller) {
            isAuthorized = true;
            role = 'platform_support';
            permissions = ['*'];
            supportSessionData = session;
          }
        }
      } catch (_) {}
    }

    if (!isAuthorized && auth.actorType === 'api_key') {
      if (auth.tenantId === requestedTenant || auth.scopes.includes('*')) {
        isAuthorized = true;
        permissions = auth.permissions;
        role = 'service_admin';
      }
    } else if (!isAuthorized && auth.actorType === 'user') {
      let membership = Array.isArray(auth.memberships) ? auth.memberships.find(m => String(m.tenantId) === String(requestedTenant)) : null;
      if (!membership && auth.tenantId && String(auth.tenantId) === String(requestedTenant)) {
        membership = {
          tenantId: requestedTenant,
          role: auth.role || 'atendente',
          permissions: auth.permissions || ['os:read']
        };
      }
      if (
        !membership &&
        Array.isArray(auth.memberships) &&
        auth.memberships.some(m => m.role === 'platform_admin' || (Array.isArray(m.permissions) && m.permissions.includes('platform:manage')))
      ) {
        membership = auth.memberships.find(m => m.role === 'platform_admin') || auth.memberships[0];
      }
      const hasExplicitTenantHeader = req.headers && (req.headers['x-tenant-id'] || req.headers['X-Tenant-Id']);
      if (!membership && !hasExplicitTenantHeader && (requestedTenant === 'default' || requestedTenant === 'automolas_fort')) {
        const defaultMembership = auth.memberships?.[0];
        if (defaultMembership && (!defaultMembership.tenantId || defaultMembership.tenantId === 'default' || defaultMembership.tenantId === 'automolas_fort')) {
          membership = defaultMembership;
        } else if (!auth.memberships || auth.memberships.length === 0) {
          membership = {
            role: auth.role || 'atendente',
            permissions: auth.permissions || ['os:read']
          };
        }
      }
      if (membership) {
        isAuthorized = true;
        role = membership.role || auth.role || 'atendente';
        permissions = membership.permissions || auth.permissions || ['os:read'];
        if (role === 'admin' || role === 'tenant_admin' || auth.role === 'admin') {
          permissions = ['*'];
        }
      }
    }

    if (!isAuthorized) {
      metrics.recordAuth({
        latencyMs: performance.now() - t0,
        success: false,
        errorType: '403_unauthorized_tenant',
        tenantId: requestedTenant,
        actorId: auth.actorId
      });
      return res.status(403).json({ error: 'Acesso negado: tenant não autorizado para esta identidade.' });
    }

    metrics.recordAuth({
      latencyMs: performance.now() - t0,
      success: true,
      tenantId: requestedTenant,
      actorId: auth.actorId,
      role
    });

    const reqId = req.headers['x-request-id'] || (`req_${Date.now()}_` + crypto.randomBytes(4).toString('hex'));
    req.id = reqId;
    if (res && res.setHeader) res.setHeader('x-request-id', reqId);

    req.securityContext = {
      tenantId: requestedTenant,
      actorId: auth.actorId,
      actorType: auth.actorType,
      userId: auth.userId || auth.actorId,
      nome: auth.nome || auth.actorId,
      cargo: auth.cargo || role,
      role,
      permissions,
      jti: auth.jti || null,
      mustChangePassword: !!auth.mustChangePassword,
      requestId: reqId,
      channel: 'http',
      supportSession: supportSessionData,
      warningBanner: supportSessionData?.warningBanner || null
    };

    next();
  };
}

module.exports = {
  createAuthMiddleware
};
