'use strict';

const express = require('express');
const router = express.Router();
const {
  identityRegistry,
  recordSecurityAudit
} = require('../lib/serverContext');
const userRepository = require('../lib/auth/userRepository');
const sessionStore = require('../lib/auth/sessionStore');
const { sanitizeObject } = require('../lib/security/logSanitizer');

const PLATFORM_ONLY_ROLES = new Set(['platform_admin', 'platform_support']);

function isAdminContext(ctx) {
  if (!ctx) return false;
  const perms = Array.isArray(ctx.permissions) ? ctx.permissions : [];
  return ctx.role === 'admin' ||
    ctx.role === 'tenant_admin' ||
    ctx.role === 'platform_admin' ||
    perms.includes('*') ||
    perms.includes('admin:settings');
}

function isPlatformAdmin(ctx) {
  if (!ctx) return false;
  const perms = Array.isArray(ctx.permissions) ? ctx.permissions : [];
  return ctx.role === 'platform_admin' || perms.includes('platform:manage');
}

router.get('/api/usuarios', async (req, res) => {
  if (!isAdminContext(req.securityContext)) {
    return res.status(403).json({ success: false, error: 'Acesso negado: requer privilégios de Administrador.' });
  }
  try {
    const scopeTenant = isPlatformAdmin(req.securityContext) ? null : req.securityContext.tenantId;
    const usuarios = await userRepository.listUsers(scopeTenant);
    return res.json({ success: true, usuarios });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Erro ao listar usuários.' });
  }
});

router.post('/api/usuarios', async (req, res) => {
  if (!isAdminContext(req.securityContext)) {
    return res.status(403).json({ success: false, error: 'Acesso negado: requer privilégios de Administrador.' });
  }

  const { username, email, nome, role, senha, password, phone, mustChangePassword } = req.body || {};
  const pass = senha || password;
  if (!username || !pass) {
    return res.status(400).json({ success: false, error: 'Usuário e senha são obrigatórios.' });
  }

  const cleanUser = String(username).trim().toLowerCase();
  const cleanRole = String(role || 'vendedor').trim();
  const tenantId = req.securityContext.tenantId;

  if (!userRepository.ROLE_PERMISSIONS[cleanRole]) {
    return res.status(400).json({ success: false, error: 'Perfil de acesso inválido.' });
  }
  if (PLATFORM_ONLY_ROLES.has(cleanRole) && !isPlatformAdmin(req.securityContext)) {
    return res.status(403).json({
      success: false,
      error: 'Acesso negado: apenas administradores da plataforma podem atribuir este perfil.'
    });
  }

  const isTest = process.env.NODE_ENV !== 'production';
  const rolePermissions = userRepository.ROLE_PERMISSIONS[cleanRole];

  try {
    const novoUser = await userRepository.createUser({
      username: cleanUser,
      email: email || cleanUser,
      name: nome ? String(nome).trim() : cleanUser,
      phone: phone ? String(phone).trim() : '',
      password: pass,
      role: cleanRole,
      tenantId,
      mustChangePassword: Boolean(mustChangePassword),
      allowWeakInTest: isTest,
      memberships: [
        { tenantId, role: cleanRole, permissions: rolePermissions }
      ]
    });

    await identityRegistry.syncUser(cleanUser);

    await recordSecurityAudit({
      tenantId,
      actorId: req.securityContext.actorId,
      action: 'USER_CREATED',
      entity: 'user',
      entityId: novoUser.id,
      details: { username: cleanUser, role: cleanRole, mustChangePassword: Boolean(mustChangePassword) }
    });

    return res.status(201).json({ success: true, user: novoUser });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/api/usuarios/:id', async (req, res) => {
  const ctx = req.securityContext;
  if (!isAdminContext(ctx)) {
    return res.status(403).json({ success: false, error: 'Acesso negado: requer privilégios de Administrador.' });
  }

  const { id } = req.params;
  const { nome, role, status, phone, senha, password, mustChangePassword, unlock } = req.body || {};
  const pass = senha || password;

  try {
    if (!isPlatformAdmin(ctx)) {
      const sameTenant = await userRepository.userBelongsToTenant(id, ctx.tenantId);
      if (!sameTenant) {
        return res.status(403).json({ success: false, error: 'Acesso negado: usuário não pertence à sua oficina.' });
      }
      if (role && PLATFORM_ONLY_ROLES.has(String(role).trim())) {
        return res.status(403).json({ success: false, error: 'Acesso negado: perfil restrito à plataforma.' });
      }
    }

    if (id === ctx.userId && status && status !== 'active') {
      return res.status(400).json({ success: false, error: 'Você não pode desativar sua própria conta.' });
    }

    const isTest = process.env.NODE_ENV !== 'production';
    const userAtualizado = await userRepository.updateUser(id, {
      name: nome,
      role,
      status,
      phone,
      password: pass,
      mustChangePassword,
      unlock: Boolean(unlock),
      tenantId: ctx.tenantId,
      allowWeakInTest: isTest
    });

    if (pass || role || (status && status !== 'active')) {
      await sessionStore.revokeAllUserSessions(id);
    }

    if (userAtualizado) {
      await identityRegistry.syncUser(userAtualizado.username);
    }

    await recordSecurityAudit({
      tenantId: ctx.tenantId,
      actorId: ctx.actorId,
      action: 'USER_UPDATED',
      entity: 'user',
      entityId: id,
      details: { role, status, unlock: Boolean(unlock), passwordChanged: Boolean(pass) }
    });

    return res.json({ success: true, user: userAtualizado });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/api/usuarios/:id', async (req, res) => {
  const ctx = req.securityContext;
  if (!isAdminContext(ctx)) {
    return res.status(403).json({ success: false, error: 'Acesso negado: requer privilégios de Administrador.' });
  }

  const { id } = req.params;
  if (id === ctx.userId) {
    return res.status(400).json({ success: false, error: 'Você não pode excluir ou desativar sua própria conta.' });
  }

  try {
    if (!isPlatformAdmin(ctx)) {
      const sameTenant = await userRepository.userBelongsToTenant(id, ctx.tenantId);
      if (!sameTenant) {
        return res.status(403).json({ success: false, error: 'Acesso negado: usuário não pertence à sua oficina.' });
      }
    }

    const target = await userRepository.getUserById(id);
    await userRepository.deleteUser(id);
    await sessionStore.revokeAllUserSessions(id);
    if (target) {
      await identityRegistry.syncUser(target.username);
    }

    await recordSecurityAudit({
      tenantId: ctx.tenantId,
      actorId: ctx.actorId,
      action: 'USER_DELETED',
      entity: 'user',
      entityId: id
    });
    return res.json({ success: true, message: 'Usuário desativado com sucesso.' });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

// ── Trilha de Auditoria (Admin isolado por Tenant) ───────────
router.get('/api/auditoria', async (req, res) => {
  const ctx = req.securityContext;
  if (!isAdminContext(ctx)) {
    return res.status(403).json({ success: false, error: 'Acesso negado: requer privilégios de Administrador.' });
  }
  try {
    const { all } = require('../db');
    const platform = isPlatformAdmin(ctx);
    const rows = platform
      ? await all('SELECT * FROM security_audit_log ORDER BY created_at DESC LIMIT 100')
      : await all(
        'SELECT * FROM security_audit_log WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100',
        [ctx.tenantId]
      );

    const logs = (rows || []).map(r => {
      let detalhes = {};
      try {
        detalhes = r.details_json ? sanitizeObject(JSON.parse(r.details_json)) : {};
      } catch (_) {}
      return {
        id: r.id,
        timestamp: r.created_at,
        data: r.created_at,
        usuario: r.actor_id,
        role: r.actor_id === 'admin' ? 'admin' : (r.actor_type || 'user'),
        acao: r.action,
        entidade: r.entity,
        detalhes
      };
    });
    return res.json({ success: true, total: logs.length, auditoria: logs });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Erro ao consultar auditoria.' });
  }
});

module.exports = router;
