'use strict';

const express = require('express');
const router = express.Router();
const {
  identityRegistry,
  recordSecurityAudit
} = require('../lib/serverContext');
const userRepository = require('../lib/auth/userRepository');
const tokenService = require('../lib/auth/tokenService');
const sessionStore = require('../lib/auth/sessionStore');
const { passwordResetLimiter } = require('../lib/auth/authRateLimiters');
const { hasConfiguredMailTransport, createPasswordResetMailer } = require('../lib/mail/passwordResetMailer');

router.post('/api/auth/change-password', async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const userContext = req.securityContext;

  if (!userContext || !userContext.actorId) {
    return res.status(401).json({ error: 'Requer autenticação prévia.' });
  }

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'currentPassword e newPassword são obrigatórios.' });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'A nova senha deve ser diferente da senha atual.' });
  }

  const username = userContext.actorId.toLowerCase();
  const clientIp = req.ip || req.connection?.remoteAddress || '';

  try {
    const authCheck = await userRepository.authenticateUser(username, currentPassword);
    if (!authCheck.success) {
      return res.status(authCheck.locked ? 423 : 401).json({
        error: authCheck.locked ? authCheck.error : 'Senha atual incorreta.'
      });
    }

    const isTest = process.env.NODE_ENV !== 'production';
    await userRepository.updatePassword(authCheck.user.id, newPassword, { allowWeakInTest: isTest });
    await sessionStore.revokeAllUserSessions(authCheck.user.id);
    await identityRegistry.syncUser(username);

    await recordSecurityAudit({
      tenantId: userContext.tenantId,
      actorId: username,
      action: 'PASSWORD_CHANGED',
      entity: 'user',
      entityId: authCheck.user.id,
      ipAddress: clientIp
    });

    const primaryRole = authCheck.user.role || authCheck.user.memberships?.[0]?.role || userContext.role || 'atendente';
    const primaryTenant = authCheck.user.memberships?.[0]?.tenantId || userContext.tenantId || 'default';
    const permissoes = authCheck.user.memberships?.[0]?.permissions ||
      userRepository.ROLE_PERMISSIONS[primaryRole] ||
      userContext.permissions ||
      ['os:read'];

    const newToken = tokenService.generateToken({
      userId: authCheck.user.id,
      username,
      nome: authCheck.user.name || username,
      cargo: tokenService.BASE_ROLES[primaryRole]?.cargo || primaryRole,
      role: primaryRole,
      tenantId: primaryTenant,
      permissoes
    });
    const decoded = tokenService.verifyToken(newToken);
    if (decoded && decoded.jti) {
      await sessionStore.createSession({
        tokenId: decoded.jti,
        userId: authCheck.user.id,
        tenantId: primaryTenant,
        expiresAt: new Date(decoded.exp * 1000).toISOString()
      });
      res.setHeader(
        'Set-Cookie',
        sessionStore.buildSessionCookieHeader(newToken, {
          secure: sessionStore.isSecureRequest(req),
          maxAgeSeconds: Math.max(60, decoded.exp - decoded.iat)
        })
      );
    }

    return res.json({
      success: true,
      token: newToken,
      message: 'Senha alterada com sucesso. Sessões anteriores foram encerradas.'
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

let passwordResetDeliveryAdapter = null;
function setPasswordResetDeliveryAdapter(adapter) {
  passwordResetDeliveryAdapter = adapter;
}

router.post('/api/auth/recuperar-senha', passwordResetLimiter, async (req, res) => {
  const { username, email } = req.body || {};
  const identifier = username || email;
  if (!identifier) {
    return res.status(400).json({ error: 'Informe o e-mail ou nome de usuário.' });
  }

  const clientIp = req.ip || req.connection?.remoteAddress || '';
  const activeAdapter = passwordResetDeliveryAdapter ||
    (hasConfiguredMailTransport() ? createPasswordResetMailer() : null);

  try {
    if (!activeAdapter) {
      return res.status(200).json({
        success: false,
        status: 'delivery_channel_not_configured',
        message: 'Nenhum provedor de e-mail (SMTP) ou mensageria está configurado nesta instância do Pátio CRM. Para recuperação de acesso, solicite a redefinição diretamente a um Administrador da Oficina no painel administrativo.',
        procedure: 'administrative_reset_required'
      });
    }

    const tokenInfo = await userRepository.createPasswordResetToken(identifier);
    if (tokenInfo) {
      await recordSecurityAudit({
        actorId: String(identifier).toLowerCase(),
        action: 'PASSWORD_RESET_REQUESTED',
        entity: 'user',
        entityId: tokenInfo.userId,
        ipAddress: clientIp
      });

      if (typeof activeAdapter.sendResetLink === 'function') {
        try {
          await activeAdapter.sendResetLink({
            identifier,
            userId: tokenInfo.userId,
            token: tokenInfo.token,
            expiresAt: tokenInfo.expiresAt
          });
        } catch (deliveryErr) {
          console.warn('[AUTH] Falha no envio de e-mail de recuperação:', deliveryErr.message);
          return res.status(502).json({
            success: false,
            status: 'delivery_failed',
            message: 'Não foi possível enviar o e-mail de recuperação no momento. Tente novamente ou acione o Administrador.'
          });
        }
      }
    }

    return res.json({
      success: true,
      message: 'Se a conta existir, as instruções de recuperação foram enviadas ao canal cadastrado.'
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

router.post('/api/auth/resetar-senha', passwordResetLimiter, async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'token e newPassword são obrigatórios.' });
  }

  const clientIp = req.ip || req.connection?.remoteAddress || '';
  const isTest = process.env.NODE_ENV !== 'production';

  try {
    const result = await userRepository.resetPasswordWithToken(token, newPassword, { allowWeakInTest: isTest });
    await sessionStore.revokeAllUserSessions(result.userId);
    await identityRegistry.syncUser(result.username);

    await recordSecurityAudit({
      actorId: result.username,
      action: 'PASSWORD_RESET_COMPLETED',
      entity: 'user',
      entityId: result.userId,
      ipAddress: clientIp
    });

    return res.json({ success: true, message: 'Senha redefinida com sucesso. Faça login com a nova senha.' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

module.exports = router;
module.exports.setPasswordResetDeliveryAdapter = setPasswordResetDeliveryAdapter;
