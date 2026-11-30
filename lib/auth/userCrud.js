'use strict';

const crypto = require('crypto');
const { get, run, all, transaction } = require('../../db');
const {
  hashPassword,
  verifyPassword,
  verifyDummyPassword,
  validatePasswordPolicy,
  updatePassword
} = require('./passwordService');
const { ROLE_PERMISSIONS } = require('./roles');
const userQueries = require('./userQueries');

const ALLOWED_ROLES = new Set([...Object.keys(ROLE_PERMISSIONS), 'operador']);
const ALLOWED_STATUSES = new Set(['active', 'inactive', 'suspended']);

function resolveRolePermissions(role, explicitPermissions = null) {
  if (Array.isArray(explicitPermissions) && explicitPermissions.length > 0) {
    return explicitPermissions;
  }
  if (ROLE_PERMISSIONS[role]) {
    return ROLE_PERMISSIONS[role];
  }
  return ['os:read', 'patio:read'];
}

function assertValidRole(role) {
  if (!role || !ALLOWED_ROLES.has(role)) {
    throw new Error(`Perfil de acesso inválido: "${role}".`);
  }
}

async function createUser({
  username,
  password,
  email = '',
  fullName = '',
  name = '',
  phone = '',
  status = 'active',
  mustChangePassword = false,
  role = 'atendente',
  tenantId = null,
  memberships = [],
  allowWeakInTest = false
}) {
  if (!username || typeof username !== 'string' || !username.trim()) {
    throw new Error('Nome de usuário / e-mail é obrigatório.');
  }
  const cleanUsername = username.trim().toLowerCase();
  if (!ALLOWED_STATUSES.has(status)) {
    throw new Error('Status de usuário inválido.');
  }
  assertValidRole(role);

  const policy = validatePasswordPolicy(password, { allowWeakInTest });
  if (!policy.valid) {
    throw new Error(policy.errors.join(' '));
  }

  const existing = await get('SELECT id FROM users WHERE lower(username) = ?', [cleanUsername]);
  if (existing) {
    throw new Error(`Usuário "${cleanUsername}" já cadastrado.`);
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  const displayName = String(name || fullName || cleanUsername).trim();

  await run(`INSERT INTO users (
    id, username, password_hash, password_salt, password_algo,
    name, phone, status, failed_login_attempts, locked_until, must_change_password,
    created_at, updated_at
  ) VALUES (?, ?, ?, ?, 'scrypt', ?, ?, ?, 0, NULL, ?, ?, ?)`, [
    userId, cleanUsername, passwordHash, salt,
    displayName, String(phone || '').trim(), status,
    mustChangePassword ? 1 : 0, now, now
  ]);

  const allMemberships = [...memberships];
  if (tenantId && !allMemberships.some(m => m.tenantId === tenantId)) {
    allMemberships.push({
      tenantId,
      role,
      permissions: resolveRolePermissions(role)
    });
  }

  for (const m of allMemberships) {
    const r = m.role || 'atendente';
    assertValidRole(r);
    const perms = resolveRolePermissions(r, m.permissions);
    const memId = `mem_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    await run(
      `INSERT INTO memberships (id, user_id, tenant_id, role, permissions_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [memId, userId, String(m.tenantId).trim(), r, JSON.stringify(perms), now]
    );
  }

  return await getUserById(userId);
}

async function getUserById(id) {
  const row = await get('SELECT * FROM users WHERE id = ?', [id]);
  if (!row) return null;

  const memRows = await all('SELECT * FROM memberships WHERE user_id = ?', [id]);
  const memberships = (memRows || []).map(m => ({
    id: m.id,
    tenantId: m.tenant_id,
    role: m.role,
    permissions: JSON.parse(m.permissions_json || '[]'),
    createdAt: m.created_at
  }));

  return {
    id: row.id,
    username: row.username,
    name: row.name,
    phone: row.phone,
    status: row.status,
    role: memberships[0]?.role || 'atendente',
    failedLoginAttempts: row.failed_login_attempts,
    lockedUntil: row.locked_until,
    mustChangePassword: !!row.must_change_password,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    memberships
  };
}

async function getUserByUsername(username) {
  if (!username) return null;
  const cleanUsername = String(username).trim().toLowerCase();
  const row = await get('SELECT id FROM users WHERE lower(username) = ?', [cleanUsername]);
  if (!row) return null;
  return await getUserById(row.id);
}

async function authenticateUser(username, password) {
  if (!username || !password) {
    return { success: false, locked: false, error: 'Credenciais ausentes.' };
  }
  const cleanUsername = String(username).trim().toLowerCase();
  const row = await get('SELECT * FROM users WHERE lower(username) = ?', [cleanUsername]);
  if (!row) {
    verifyDummyPassword(password);
    return { success: false, locked: false, error: 'Credenciais inválidas.' };
  }

  const now = new Date();
  if (row.locked_until && new Date(row.locked_until) > now) {
    const minRestantes = Math.ceil((new Date(row.locked_until) - now) / 60000);
    return {
      success: false,
      locked: true,
      error: `Conta bloqueada temporariamente por múltiplas tentativas. Tente novamente em ${minRestantes} minuto(s).`
    };
  }

  if (row.status !== 'active') {
    verifyDummyPassword(password);
    return { success: false, locked: false, error: 'Conta de usuário desativada ou suspensa pelo administrador.' };
  }

  const isValid = verifyPassword(password, row.password_hash, row.password_salt);
  if (!isValid) {
    const attempts = (row.failed_login_attempts || 0) + 1;
    let lockTime = null;
    const isLocked = attempts >= 5;
    if (isLocked) {
      lockTime = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    }
    await run('UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?', [
      attempts, lockTime, new Date().toISOString(), row.id
    ]);
    return {
      success: false,
      locked: isLocked,
      attempts,
      error: isLocked
        ? 'Conta bloqueada temporariamente por 15 minutos após 5 tentativas consecutivas incorretas.'
        : 'Credenciais inválidas.'
    };
  }

  if (row.failed_login_attempts > 0 || row.locked_until) {
    await run('UPDATE users SET failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?', [
      new Date().toISOString(), row.id
    ]);
  }

  const user = await getUserById(row.id);
  return { success: true, locked: false, user };
}

async function addMembership({ userId, tenantId, role = 'atendente', permissions = null }) {
  if (!userId || !tenantId) throw new Error('userId e tenantId são obrigatórios.');
  assertValidRole(role);
  const perms = resolveRolePermissions(role, permissions);
  const now = new Date().toISOString();
  const memId = `mem_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  await run(
    `INSERT OR REPLACE INTO memberships (id, user_id, tenant_id, role, permissions_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [memId, userId, tenantId.trim(), role, JSON.stringify(perms), now]
  );
}

async function updateUser(
  id,
  {
    name,
    role,
    status,
    phone,
    password,
    mustChangePassword,
    unlock = false,
    tenantId = null,
    allowWeakInTest = false
  } = {}
) {
  const user = await getUserById(id);
  if (!user) throw new Error('Usuário não encontrado.');

  if (status !== undefined && !ALLOWED_STATUSES.has(status)) {
    throw new Error('Status de usuário inválido.');
  }
  if (role !== undefined) {
    assertValidRole(role);
  }

  const now = new Date().toISOString();
  if (name !== undefined || phone !== undefined || status !== undefined || mustChangePassword !== undefined || unlock) {
    await run(
      `UPDATE users SET
        name = COALESCE(?, name),
        phone = COALESCE(?, phone),
        status = COALESCE(?, status),
        must_change_password = COALESCE(?, must_change_password),
        failed_login_attempts = CASE WHEN ? = 1 THEN 0 ELSE failed_login_attempts END,
        locked_until = CASE WHEN ? = 1 THEN NULL ELSE locked_until END,
        updated_at = ?
       WHERE id = ?`,
      [
        name !== undefined ? String(name).trim() : null,
        phone !== undefined ? String(phone).trim() : null,
        status !== undefined ? status : null,
        mustChangePassword !== undefined ? (mustChangePassword ? 1 : 0) : null,
        unlock ? 1 : 0,
        unlock ? 1 : 0,
        now,
        id
      ]
    );
  }

  if (password) {
    await updatePassword(id, password, {
      allowWeakInTest,
      mustChangePassword: Boolean(mustChangePassword)
    });
  }

  if (role) {
    const targetTenant = tenantId || user.memberships?.[0]?.tenantId || 'automolas_fort';
    const perms = resolveRolePermissions(role);
    await transaction(async () => {
      await run('DELETE FROM memberships WHERE user_id = ? AND tenant_id = ?', [id, targetTenant]);
      const memId = `mem_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      await run(
        `INSERT INTO memberships (id, user_id, tenant_id, role, permissions_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [memId, id, targetTenant, role, JSON.stringify(perms), now]
      );
    });
  }

  return await getUserById(id);
}

async function deleteUser(id) {
  const user = await getUserById(id);
  if (!user) throw new Error('Usuário não encontrado.');
  await run('UPDATE users SET status = ?, updated_at = ? WHERE id = ?', ['inactive', new Date().toISOString(), id]);
  return { success: true, id };
}

module.exports = {
  ALLOWED_ROLES,
  ALLOWED_STATUSES,
  createUser,
  getUserById,
  getUserByUsername,
  authenticateUser,
  addMembership,
  updateUser,
  deleteUser,
  ...userQueries
};
