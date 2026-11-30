'use strict';

/**
 * Consultas, Contagem e Auditoria LGPD de Usuários
 * Submódulo extraído de lib/auth/userCrud.js (< 150 linhas)
 */

const crypto = require('crypto');
const { get, run, all } = require('../../db');

function formatRoleLabel(role) {
  const labels = {
    admin: 'Gerente Geral',
    tenant_admin: 'Administrador da Oficina',
    gerente: 'Gerente Operacional',
    vendedor: 'Consultor / Vendedor',
    atendente: 'Atendente',
    consultor: 'Consultor Técnico',
    caixa: 'Financeiro / Caixa',
    financeiro: 'Financeiro',
    mecanico: 'Mecânico / Operador de Box',
    estoquista: 'Estoquista',
    compras: 'Comprador'
  };
  return labels[role] || role;
}

async function userBelongsToTenant(userId, tenantId) {
  if (!userId || !tenantId) return false;
  const row = await get(
    'SELECT 1 as ok FROM memberships WHERE user_id = ? AND tenant_id = ? LIMIT 1',
    [userId, String(tenantId).trim()]
  );
  return Boolean(row);
}

async function countUsers() {
  const row = await get('SELECT COUNT(*) as total FROM users');
  return row ? row.total : 0;
}

async function recordTermsConsent({
  userId = null,
  tenantId = null,
  termsVersion = '1.0.0',
  privacyVersion = '1.0.0',
  ipAddress = '',
  userAgent = ''
}) {
  const id = `tc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  await run(
    `INSERT INTO terms_consents (id, user_id, tenant_id, terms_version, privacy_version, ip_address, user_agent, accepted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, tenantId, termsVersion, privacyVersion, ipAddress || '', userAgent || '', now]
  );
  return { id, acceptedAt: now };
}

async function listUsers(tenantId = null) {
  const scopedTenant = tenantId && tenantId !== '_platform_' ? String(tenantId).trim() : null;
  const rows = scopedTenant
    ? await all(
      `SELECT DISTINCT u.id, u.username, u.name, u.phone, u.status,
              u.failed_login_attempts, u.locked_until, u.must_change_password,
              u.created_at, u.updated_at
       FROM users u
       INNER JOIN memberships m ON m.user_id = u.id
       WHERE m.tenant_id = ?
       ORDER BY u.created_at ASC`,
      [scopedTenant]
    )
    : await all(
      `SELECT id, username, name, phone, status, failed_login_attempts, locked_until,
              must_change_password, created_at, updated_at
       FROM users
       ORDER BY created_at ASC`
    );

  const result = [];
  for (const r of (rows || [])) {
    const memRows = scopedTenant
      ? await all('SELECT * FROM memberships WHERE user_id = ? AND tenant_id = ?', [r.id, scopedTenant])
      : await all('SELECT * FROM memberships WHERE user_id = ?', [r.id]);
    const memberships = (memRows || []).map(m => ({
      tenantId: m.tenant_id,
      role: m.role,
      permissions: JSON.parse(m.permissions_json || '[]')
    }));
    const role = memberships[0]?.role || 'vendedor';
    result.push({
      id: r.id,
      username: r.username,
      nome: r.name || r.username,
      cargo: formatRoleLabel(role),
      role,
      status: r.status || 'active',
      ativo: r.status === 'active',
      lockedUntil: r.locked_until || null,
      failedLoginAttempts: r.failed_login_attempts || 0,
      mustChangePassword: !!r.must_change_password,
      phone: r.phone || '',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      memberships
    });
  }
  return result;
}

module.exports = {
  formatRoleLabel,
  userBelongsToTenant,
  countUsers,
  recordTermsConsent,
  listUsers
};
