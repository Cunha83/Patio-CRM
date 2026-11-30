'use strict';

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const {
  salvarEstado,
  identityRegistry,
  recordSecurityAudit
} = require('../lib/serverContext');
const { getDefaultState } = require('../lib/repository/stateRepository');
const userRepository = require('../lib/auth/userRepository');
const subscriptionService = require('../services/subscriptionService');
const billingService = require('../services/billing/billingService');
const saasTelemetry = require('../services/billing/saasTelemetryService');
const { BILLING_CONFIG } = require('../services/billing/billingConfig');
const tokenService = require('../lib/auth/tokenService');
const sessionStore = require('../lib/auth/sessionStore');
const { loginLimiter, signupLimiter } = require('../lib/auth/authRateLimiters');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function issueSessionAndCookie(req, res, { userId, username, nome, cargo, role, tenantId, permissoes }) {
  const token = tokenService.generateToken({
    userId,
    username,
    nome,
    cargo,
    role,
    tenantId,
    permissoes
  });
  const decoded = tokenService.verifyToken(token);
  if (decoded && decoded.jti) {
    await sessionStore.createSession({
      tokenId: decoded.jti,
      userId,
      tenantId,
      expiresAt: new Date(decoded.exp * 1000).toISOString()
    });
    const maxAgeSeconds = Math.max(60, (decoded.exp || 0) - (decoded.iat || 0));
    res.setHeader(
      'Set-Cookie',
      sessionStore.buildSessionCookieHeader(token, {
        secure: sessionStore.isSecureRequest(req),
        maxAgeSeconds
      })
    );
  }
  return token;
}

router.post('/api/auth/signup', signupLimiter, async (req, res) => {
  const {
    nome, empresa, whatsapp, email, senha,
    utm_source, utm_medium, utm_campaign, utm_content, referralCode, aceitouTermos
  } = req.body || {};

  if (!nome || !empresa || !email || !senha) {
    return res.status(400).json({ error: 'Campos obrigatórios: nome, empresa, email, senha.' });
  }

  const cleanNome = String(nome).trim();
  const cleanEmpresa = String(empresa).trim();
  const cleanWhatsapp = whatsapp ? String(whatsapp).trim().slice(0, 30) : '';
  const userEmail = String(email).trim().toLowerCase();

  if (cleanNome.length < 2 || cleanNome.length > 120 || cleanEmpresa.length < 2 || cleanEmpresa.length > 120) {
    return res.status(400).json({ error: 'Nome e empresa devem ter entre 2 e 120 caracteres.' });
  }
  if (!EMAIL_REGEX.test(userEmail) || userEmail.length > 160) {
    return res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
  }
  if (process.env.NODE_ENV === 'production' && aceitouTermos !== true) {
    return res.status(400).json({ error: 'É necessário aceitar os Termos de Uso e a Política de Privacidade.' });
  }

  const isTest = process.env.NODE_ENV !== 'production';
  const pwCheck = userRepository.validatePasswordPolicy(senha, { allowWeakInTest: isTest });
  if (!pwCheck.valid) {
    return res.status(400).json({ error: `Senha inválida: ${pwCheck.errors.join(' ')}` });
  }

  try {
    const existingUser = await userRepository.getUserByUsername(userEmail);
    if (existingUser) {
      return res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
    }

    const slugBase = cleanEmpresa.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '_')
      .slice(0, 20) || 'oficina';
    const tenantSlug = `oficina_${slugBase}_${crypto.randomBytes(3).toString('hex')}`;

    const newState = getDefaultState(tenantSlug);
    newState.cfg.empresa = cleanEmpresa;
    if (cleanWhatsapp) newState.cfg.fone = cleanWhatsapp;
    newState.cfg.contatoResponsavel = cleanNome;

    const trialDays = BILLING_CONFIG.trial.durationDays;
    const now = new Date();
    const trialEnds = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

    newState.subscription = {
      tenantId: tenantSlug,
      plan: 'trial',
      status: 'trialing',
      startedAt: now.toISOString(),
      trialEndsAt: trialEnds.toISOString(),
      billingCycle: 'mensal',
      features: [...subscriptionService.PLANOS_FEATURES.pro]
    };

    const perms = userRepository.ROLE_PERMISSIONS.tenant_admin;
    const userRecord = await userRepository.createUser({
      username: userEmail,
      email: userEmail,
      name: cleanNome,
      phone: cleanWhatsapp,
      password: senha,
      role: 'tenant_admin',
      tenantId: tenantSlug,
      allowWeakInTest: isTest,
      memberships: [{ tenantId: tenantSlug, role: 'tenant_admin', permissions: perms }]
    });

    await salvarEstado({
      securityContext: { tenantId: tenantSlug, role: 'admin', permissions: ['*'], channel: 'internal' }
    }, newState);

    if (aceitouTermos) {
      await userRepository.recordTermsConsent({
        userId: userRecord.id,
        tenantId: tenantSlug,
        termsVersion: req.body.termsVersion || '1.0',
        privacyVersion: req.body.privacyVersion || '1.0',
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.headers['user-agent']
      });
    }

    await identityRegistry.syncUser(userEmail);

    await billingService.getOrCreateBillingCustomer({
      tenantId: tenantSlug,
      legalName: cleanEmpresa,
      email: userEmail,
      phone: cleanWhatsapp
    });
    await billingService.initializeSubscription({
      tenantId: tenantSlug,
      plan: 'pro',
      status: 'trialing',
      startedAt: now.toISOString()
    });

    saasTelemetry.recordTenantSignup(tenantSlug, {
      utmSource: utm_source,
      utmMedium: utm_medium,
      utmCampaign: utm_campaign,
      utmContent: utm_content,
      referralCode
    });

    const token = await issueSessionAndCookie(req, res, {
      userId: userRecord.id,
      username: userEmail,
      nome: cleanNome,
      cargo: 'Administrador da Oficina',
      role: 'tenant_admin',
      tenantId: tenantSlug,
      permissoes: perms
    });

    return res.status(201).json({
      ok: true,
      tenantId: tenantSlug,
      token,
      user: { id: userRecord.id, username: userEmail, name: cleanNome, role: 'tenant_admin', tenantId: tenantSlug },
      subscription: newState.subscription,
      redirect: '/#onboarding'
    });
  } catch (err) {
    console.error('[API /api/auth/signup POST] Erro ao provisionar tenant:', err.message);
    return res.status(500).json({ error: 'Não foi possível concluir o cadastro no momento.' });
  }
});

router.post('/api/auth/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Credenciais ausentes: username e password são obrigatórios.' });
  }

  const cleanUser = String(username).trim().toLowerCase();
  const clientIp = req.ip || req.connection?.remoteAddress || '';

  try {
    const authRes = await userRepository.authenticateUser(cleanUser, password);
    if (!authRes.success) {
      await recordSecurityAudit({
        actorId: cleanUser,
        action: authRes.locked ? 'USER_LOCKED_OUT' : 'USER_LOGIN_FAILED',
        entity: 'user',
        entityId: cleanUser,
        ipAddress: clientIp,
        details: { attempts: authRes.attempts, locked: authRes.locked }
      });

      const statusCode = authRes.locked ? 423 : 401;
      return res.status(statusCode).json({
        error: authRes.locked ? 'account_locked' : 'invalid_credentials',
        message: authRes.error
      });
    }

    const { user } = authRes;
    const primaryRole = user.role || user.memberships?.[0]?.role || 'atendente';
    const primaryTenant = user.memberships?.[0]?.tenantId || 'default';
    const permissoes = user.memberships?.[0]?.permissions ||
      userRepository.ROLE_PERMISSIONS[primaryRole] ||
      tokenService.BASE_ROLES[primaryRole]?.permissions ||
      ['os:read'];
    const cargo = tokenService.BASE_ROLES[primaryRole]?.cargo || primaryRole;

    await recordSecurityAudit({
      tenantId: primaryTenant,
      actorId: user.username,
      action: 'USER_LOGIN_SUCCESS',
      entity: 'user',
      entityId: user.id,
      ipAddress: clientIp
    });

    await identityRegistry.syncUser(user.username);

    const token = await issueSessionAndCookie(req, res, {
      userId: user.id,
      username: user.username,
      nome: user.name || user.username,
      cargo,
      role: primaryRole,
      tenantId: primaryTenant,
      permissoes
    });

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name || user.username,
        nome: user.name || user.username,
        cargo,
        role: primaryRole,
        tenantId: primaryTenant,
        permissoes,
        mustChangePassword: Boolean(user.mustChangePassword),
        memberships: user.memberships
      }
    });
  } catch (err) {
    console.error('[API /api/auth/login POST] Erro:', err.message);
    return res.status(500).json({ error: 'Erro interno ao autenticar usuário.' });
  }
});

router.get('/api/auth/me', async (req, res) => {
  if (!req.securityContext || !req.securityContext.actorId) {
    return res.status(401).json({ success: false, error: 'Requer autenticação prévia.' });
  }
  const ctx = req.securityContext;
  const role = ctx.role || 'atendente';
  const cargo = ctx.cargo || tokenService.BASE_ROLES[role]?.cargo || role;
  return res.json({
    success: true,
    user: {
      id: ctx.userId || ctx.actorId,
      username: ctx.actorId,
      nome: ctx.nome || ctx.actorId,
      name: ctx.nome || ctx.actorId,
      cargo,
      role,
      tenantId: ctx.tenantId,
      mustChangePassword: Boolean(ctx.mustChangePassword),
      permissoes: ctx.permissions || userRepository.ROLE_PERMISSIONS[role] || ['os:read']
    }
  });
});

router.post('/api/auth/logout', async (req, res) => {
  if (req.securityContext?.jti) {
    await sessionStore.revokeSession(req.securityContext.jti);
  }
  res.setHeader(
    'Set-Cookie',
    sessionStore.buildClearSessionCookieHeader({ secure: sessionStore.isSecureRequest(req) })
  );
  res.setHeader('Clear-Site-Data', '"cookies", "storage", "cache"');

  if (req.securityContext?.actorId) {
    await recordSecurityAudit({
      tenantId: req.securityContext.tenantId,
      actorId: req.securityContext.actorId,
      action: 'USER_LOGOUT',
      entity: 'user',
      entityId: req.securityContext.userId
    });
  }
  return res.json({ success: true, message: 'Sessão encerrada com sucesso.' });
});

module.exports = router;
