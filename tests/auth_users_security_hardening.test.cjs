'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const crypto = require('crypto');
const { spawn } = require('child_process');

const rootDir = path.resolve(__dirname, '..');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'patio-sec-hardening-'));
process.env.DB_PATH = path.join(tempDir, 'sec_unit.db');
process.env.NODE_ENV = 'test';

const { initDB, run, get, all, closeDB } = require('../db');
const tokenService = require('../lib/auth/tokenService');
const sessionStore = require('../lib/auth/sessionStore');
const userRepository = require('../lib/auth/userRepository');
const { IdentityRegistry } = require('../lib/auth/identity');
const { createAuthMiddleware } = require('../lib/auth/context');
const { getState } = require('../lib/repository/stateRepository');

test('Hardening de Segurança: Usuários, Login, Senhas, JWT, Sessões e Segredos', async (t) => {
  await initDB();

  t.after(async () => {
    sessionStore.clearMemoryCache();
    await closeDB().catch(() => {});
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
  });

  await t.test('1. tokenService: fail-closed em produção sem AUTH_SECRET forte, rejeita alg:none/sem exp e aplica TTL <= 8h', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.AUTH_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.AUTH_SECRET;
      assert.throws(() => tokenService.getAuthSecret(), /AUTH_SECRET obrigatório/);

      process.env.AUTH_SECRET = 'patio_crm_jwt_secret_key_2026_super_secure';
      assert.throws(() => tokenService.getAuthSecret(), /AUTH_SECRET obrigatório/);

      process.env.AUTH_SECRET = 'curta_demais_123';
      assert.throws(() => tokenService.getAuthSecret(), /AUTH_SECRET obrigatório/);

      process.env.AUTH_SECRET = crypto.randomBytes(32).toString('hex');
      const token = tokenService.generateToken({
        userId: 'u1',
        username: 'admin@oficina.com.br',
        role: 'tenant_admin',
        tenantId: 'oficina_1'
      });
      const payload = tokenService.verifyToken(token);
      assert.ok(payload);
      assert.ok(payload.jti && payload.jti.startsWith('ses_'));
      assert.ok((payload.exp - payload.iat) <= 8 * 3600);

      // Rejeita token com alg: none
      const parts = token.split('.');
      const noneHdr = tokenService.base64UrlEncode(JSON.stringify({ alg: 'none', typ: 'JWT' }));
      assert.equal(tokenService.verifyToken(`${noneHdr}.${parts[1]}.`), null);

      // Rejeita payload sem exp mesmo com assinatura válida
      const h = tokenService.base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
      const pNoExp = tokenService.base64UrlEncode(JSON.stringify({ userId: 'u1', role: 'admin', tenantId: 'oficina_1', iat: Math.floor(Date.now() / 1000) }));
      const sig = crypto.createHmac('sha256', process.env.AUTH_SECRET).update(`${h}.${pNoExp}`).digest('base64url');
      assert.equal(tokenService.verifyToken(`${h}.${pNoExp}.${sig}`), null);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevSecret === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = prevSecret;
    }
  });

  await t.test('2. passwordService: updatePassword e resetPasswordWithToken impõem política estrita e limite de tamanho', async () => {
    const uname = `pw_strict_${Date.now()}@oficina.com.br`;
    const created = await userRepository.createUser({
      username: uname,
      password: 'SenhaForte#2026Inicial',
      role: 'atendente',
      tenantId: 'oficina_pw',
      allowWeakInTest: false
    });

    await assert.rejects(
      () => userRepository.updatePassword(created.id, '123', { allowWeakInTest: false }),
      /12 caracteres/
    );
    await assert.rejects(
      () => userRepository.updatePassword(created.id, 'A'.repeat(130) + 'a1!', { allowWeakInTest: false }),
      /128 caracteres/
    );

    const resetInfo = await userRepository.createPasswordResetToken(uname);
    assert.ok(resetInfo && resetInfo.token);
    await assert.rejects(
      () => userRepository.resetPasswordWithToken(resetInfo.token, 'admin123', { allowWeakInTest: false }),
      /12 caracteres/
    );
  });

  await t.test('3. userCrud & identity: sem backdoor patio:patio ou seed em produção, sem enumeração, bloqueia inativos', async () => {
    const tenantId = `t_unit_${Date.now()}`;
    const uname = `usr_inativo_${Date.now()}@oficina.com.br`;
    const pw = 'SenhaSuperForte#2026';
    const usr = await userRepository.createUser({
      username: uname,
      password: pw,
      role: 'vendedor',
      tenantId,
      allowWeakInTest: false
    });

    // Anti-enumeração: usuário inexistente e senha incorreta retornam mesma mensagem genérica
    const missingAuth = await userRepository.authenticateUser(`inexistente_${Date.now()}@x.com`, pw);
    const wrongPwAuth = await userRepository.authenticateUser(uname, 'OutraSenhaErrada#999');
    assert.equal(missingAuth.success, false);
    assert.equal(wrongPwAuth.success, false);
    assert.equal(missingAuth.error, 'Credenciais inválidas.');
    assert.equal(wrongPwAuth.error, 'Credenciais inválidas.');

    // Fuzzy prefix não cruza usuários (admin@x não loga com "usr_inativo_...")
    const prefix = uname.split('@')[0];
    assert.equal(await userRepository.getUserByUsername(prefix), null);

    // Desativação via deleteUser bloqueia tanto authenticateUser quanto IdentityRegistry (Basic e Bearer)
    await userRepository.deleteUser(usr.id);
    const inactiveAuth = await userRepository.authenticateUser(uname, pw);
    assert.equal(inactiveAuth.success, false);

    const reg = new IdentityRegistry();
    await reg.loadFromDB();
    const tok = tokenService.generateToken({
      userId: usr.id,
      username: uname,
      role: 'vendedor',
      tenantId,
      permissoes: userRepository.ROLE_PERMISSIONS.vendedor
    });
    const bearerBlocked = reg.authenticate({ headers: { authorization: `Bearer ${tok}` } });
    assert.equal(bearerBlocked.blocked, true);
    assert.equal(bearerBlocked.error, 'user_suspended');

    const basicBlocked = reg.authenticate({
      headers: { authorization: 'Basic ' + Buffer.from(`${uname}:${pw}`).toString('base64') }
    });
    assert.equal(basicBlocked.blocked, true);
    assert.equal(basicBlocked.error, 'user_suspended');

    // Produção: patio:patio rejeitado e seedBaseUsers ignorado
    const prevEnv = process.env.NODE_ENV;
    const prevSec = process.env.AUTH_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      process.env.AUTH_SECRET = crypto.randomBytes(32).toString('hex');
      const prodReg = new IdentityRegistry();
      const legacyAuth = prodReg.authenticate({
        headers: { authorization: 'Basic ' + Buffer.from('patio:patio').toString('base64') }
      });
      assert.equal(legacyAuth, null, 'Basic patio:patio DEVE ser bloqueado em produção');
      const seedRes = await userRepository.seedBaseUsers('oficina_prod_no_seed');
      assert.equal(seedRes.skipped, true);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevSec === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = prevSec;
    }
  });

  await t.test('4. context.js: tenant_admin com permissions:["*"] da oficina A é barrado com 403 na oficina B', async () => {
    const mw = createAuthMiddleware({
      authenticate: () => ({
        actorType: 'user',
        actorId: 'admin_a@oficina.com.br',
        userId: 'u_a',
        role: 'tenant_admin',
        tenantId: 'oficina_a',
        permissions: ['*'],
        memberships: [{ tenantId: 'oficina_a', role: 'tenant_admin', permissions: ['*'] }]
      })
    }, { defaultSingleTenantId: 'default' });

    let status = 200;
    let nextCalled = false;
    await mw(
      { path: '/api/estado', method: 'GET', headers: { host: 'localhost', 'x-tenant-id': 'oficina_b' } },
      { setHeader() {}, status(s) { status = s; return this; }, json() { return this; } },
      () => { nextCalled = true; }
    );
    assert.equal(nextCalled, false);
    assert.equal(status, 403);
  });

  await t.test('5. E2E HTTP: Cookie HttpOnly, revogação no logout/troca de senha, isolamento /api/usuarios e /api/auditoria e anti-escalação', async () => {
    const e2eTemp = fs.mkdtempSync(path.join(os.tmpdir(), 'patio-sec-e2e-'));
    const probe = net.createServer();
    probe.listen(0, '127.0.0.1');
    await new Promise(r => probe.once('listening', r));
    const port = probe.address().port;
    await new Promise(r => probe.close(r));

    let logs = '';
    const child = spawn(process.execPath, ['server.js'], {
      cwd: rootDir,
      windowsHide: true,
      env: {
        ...process.env,
        PORT: String(port),
        HOST: '127.0.0.1',
        NODE_ENV: 'test',
        DISABLE_INTEGRATIONS: 'true',
        DB_PATH: path.join(e2eTemp, 'e2e.db'),
        UPLOAD_DIR: path.join(e2eTemp, 'uploads'),
        AUTH_SECRET: crypto.randomBytes(32).toString('hex')
      }
    });
    child.stdout.on('data', d => { logs += d.toString(); });
    child.stderr.on('data', d => { logs += d.toString(); });

    const baseUrl = `http://127.0.0.1:${port}`;
    try {
      let ready = false;
      for (let i = 0; i < 200; i++) {
        if (child.exitCode !== null) throw new Error('Servidor encerrou: ' + logs);
        try {
          const r = await fetch(`${baseUrl}/ready`);
          if (r.ok) { ready = true; break; }
        } catch (_) {}
        await new Promise(r => setTimeout(r, 150));
      }
      assert.ok(ready, 'Servidor deve inicializar');

      // 5.1 Signup Oficina A e Oficina B
      const sA = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: 'Gestor Alfa',
          empresa: 'Oficina Alfa LTDA',
          whatsapp: '62999990001',
          email: 'alfa@oficina.com.br',
          senha: 'SenhaForte#Alfa2026',
          aceitouTermos: true
        })
      });
      assert.equal(sA.status, 201);
      const dataA = await sA.json();
      assert.ok(dataA.tenantId && dataA.token);

      // E-mail duplicado -> 409 sem criar tenant órfão
      const dupRes = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: 'Duplicado',
          empresa: 'Oficina Orfa',
          whatsapp: '62999990009',
          email: 'alfa@oficina.com.br',
          senha: 'SenhaForte#Orfa2026',
          aceitouTermos: true
        })
      });
      assert.equal(dupRes.status, 409);

      const sB = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: 'Gestor Beta',
          empresa: 'Oficina Beta LTDA',
          whatsapp: '62999990002',
          email: 'beta@oficina.com.br',
          senha: 'SenhaForte#Beta2026',
          aceitouTermos: true
        })
      });
      assert.equal(sB.status, 201);
      const dataB = await sB.json();

      // 5.2 Login emite JWT + cookie HttpOnly SameSite=Lax
      const loginA = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'alfa@oficina.com.br', password: 'SenhaForte#Alfa2026' })
      });
      assert.equal(loginA.status, 200);
      const setCookie = loginA.headers.get('set-cookie') || '';
      assert.ok(setCookie.includes('patio_session='), 'Deve setar cookie de sessão');
      assert.ok(setCookie.includes('HttpOnly'), 'Cookie deve ser HttpOnly');
      assert.ok(setCookie.includes('SameSite=Lax'), 'Cookie deve ter SameSite=Lax');
      const loginAData = await loginA.json();
      const tokenA = loginAData.token;

      // Autenticação via Cookie HttpOnly sem Authorization header funciona
      const cookieVal = setCookie.split(';')[0];
      const meCookie = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookieVal } });
      assert.equal(meCookie.status, 200);

      // 5.3 Tenant A cria funcionário comum e NÃO pode escalar para platform_admin
      const escRes = await fetch(`${baseUrl}/api/usuarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({
          nome: 'Hacker',
          username: 'hacker@oficina.com.br',
          role: 'platform_admin',
          senha: 'SenhaForte#Hacker2026'
        })
      });
      assert.equal(escRes.status, 403, 'Tenant admin não pode criar platform_admin');

      const createOp = await fetch(`${baseUrl}/api/usuarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({
          nome: 'Vendedor Alfa',
          username: 'vendedor_a@oficina.com.br',
          role: 'vendedor',
          senha: 'SenhaForte#Vendedor2026'
        })
      });
      assert.equal(createOp.status, 201);
      const opData = await createOp.json();

      // 5.4 Isolamento estrito em GET /api/usuarios, PUT/DELETE cross-tenant e GET /api/auditoria
      const listB = await fetch(`${baseUrl}/api/usuarios`, {
        headers: { Authorization: `Bearer ${dataB.token}` }
      });
      assert.equal(listB.status, 200);
      const usersB = (await listB.json()).usuarios;
      assert.ok(usersB.every(u => u.username === 'beta@oficina.com.br'), 'Tenant B não pode ver usuários de Tenant A');

      const crossPut = await fetch(`${baseUrl}/api/usuarios/${opData.user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataB.token}` },
        body: JSON.stringify({ nome: 'Alterado Indevidamente' })
      });
      assert.equal(crossPut.status, 403, 'Tenant B não pode alterar usuário do Tenant A');

      const auditB = await fetch(`${baseUrl}/api/auditoria`, {
        headers: { Authorization: `Bearer ${dataB.token}` }
      });
      assert.equal(auditB.status, 200);
      const logsB = (await auditB.json()).auditoria;
      assert.ok(logsB.every(l => l.usuario !== 'alfa@oficina.com.br'), 'Auditoria de B não pode vazar eventos de A');

      // 5.5 PUT /api/usuarios/:id com troca de senha funciona e revoga sessão antiga do alvo
      const loginVendedor = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'vendedor_a@oficina.com.br', password: 'SenhaForte#Vendedor2026' })
      });
      const vendedorToken = (await loginVendedor.json()).token;

      const adminResetOp = await fetch(`${baseUrl}/api/usuarios/${opData.user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ senha: 'NovaSenhaForte#Vendedor2026' })
      });
      assert.equal(adminResetOp.status, 200);

      const oldVendedorMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${vendedorToken}` }
      });
      assert.equal(oldVendedorMe.status, 401, 'Troca de senha pelo admin deve revogar tokens anteriores do funcionário');

      // 5.6 POST /api/auth/change-password revoga token anterior e emite novo token
      const chgRes = await fetch(`${baseUrl}/api/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ currentPassword: 'SenhaForte#Alfa2026', newPassword: 'SenhaNova#Alfa2026Ultra' })
      });
      assert.equal(chgRes.status, 200);
      const chgData = await chgRes.json();
      assert.ok(chgData.token);

      const oldTokenAMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${tokenA}` }
      });
      assert.equal(oldTokenAMe.status, 401, 'Token anterior à troca de senha deve retornar 401');

      const newTokenAMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${chgData.token}` }
      });
      assert.equal(newTokenAMe.status, 200);

      // 5.7 POST /api/auth/logout revoga imediatamente o JWT e envia Clear-Site-Data
      const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${chgData.token}` }
      });
      assert.equal(logoutRes.status, 200);
      assert.ok((logoutRes.headers.get('clear-site-data') || '').includes('storage'));

      const afterLogoutMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${chgData.token}` }
      });
      assert.equal(afterLogoutMe.status, 401, 'JWT revogado no logout NÃO pode mais autenticar');
    } finally {
      try { child.kill('SIGINT'); } catch (_) {}
      await new Promise(r => setTimeout(r, 200));
      try { fs.rmSync(e2eTemp, { recursive: true, force: true }); } catch (_) {}
    }
  });

  await t.test('6. Higiene estática do Frontend: sem credenciais hardcoded e com atributos modernos de autofill/segurança', () => {
    const loginUi = fs.readFileSync(path.join(rootDir, 'js', 'modules', 'navigation_auth_ui.js'), 'utf8');
    for (const forbidden of ['admin123', 'vendedor123', 'caixa123', 'mecanico123', 'loginRapido']) {
      assert.equal(loginUi.includes(forbidden), false, `navigation_auth_ui.js não deve conter "${forbidden}"`);
    }
    assert.ok(loginUi.includes('autocomplete="username"'));
    assert.ok(loginUi.includes('autocomplete="current-password"'));
    assert.ok(loginUi.includes('spellcheck="false"'));

    const cadastroHtml = fs.readFileSync(path.join(rootDir, 'public', 'cadastro.html'), 'utf8');
    assert.ok(cadastroHtml.includes('autocomplete="new-password"'));
    assert.ok(cadastroHtml.includes('autocomplete="username"'));
    assert.equal(/id="aceitouTermos"[^>]*checked/i.test(cadastroHtml), false, 'Checkbox LGPD não deve vir pré-marcado');
  });
});
