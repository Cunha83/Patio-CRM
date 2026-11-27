'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const express = require('express');
const { ROLE_PERMISSIONS } = require('../lib/auth/roles');

const rootDir = path.resolve(__dirname, '..');

function criarSandboxSync(fetchMock) {
  const storage = new Map([
    ['patio_auth_token', 'tok_jwt_test'],
    ['patio_tenant', 'automolas_fort']
  ]);
  const apiStorage = {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  };
  const win = {
    location: { search: '' },
    localStorage: apiStorage,
    sessionStorage: apiStorage,
    document: {
      visibilityState: 'visible',
      getElementById: () => null,
      createElement: () => ({ style: {}, setAttribute: () => {}, appendChild: () => {}, remove: () => {} }),
      body: { appendChild: () => {} }
    },
    addEventListener: () => {},
    setTimeout: () => {},
    clearTimeout: () => {},
    setInterval: () => {},
    S: { versao: 1, os: [], veiculos: [], ui: {} },
    pendingLocalSave: false,
    folhaAtual: null,
    localGeneration: 0,
    CHAVE: 'patio_automolas_fort_v1_v1',
    armazem: { base: {} },
    PatioSync: { clone: o => JSON.parse(JSON.stringify(o)) },
    fetch: fetchMock,
    render: () => {}
  };
  win.window = win;
  win.globalThis = win;
  return vm.createContext(win);
}

async function withRouteServer(router, ctxFactory, fn) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.securityContext = ctxFactory(req);
    next();
  });
  app.use(router);
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(base);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('Onda 1 — Auth headers unificados e polling autenticado', async () => {
  const calls = [];
  const fetchMock = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (url === '/api/versao') {
      return { ok: true, json: async () => ({ versao: 2, totalOS: 1, totalVei: 0 }) };
    }
    if (url === '/api/estado') {
      return { ok: true, json: async () => ({ versao: 2, os: [{ id: 'os1' }], veiculos: [] }) };
    }
    return { ok: false, status: 404 };
  };

  const ctx = criarSandboxSync(fetchMock);
  vm.runInContext(fs.readFileSync(path.join(rootDir, 'js/modules/state_sync.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(rootDir, 'js/modules/app_sync_auth.js'), 'utf8'), ctx);

  const headers = ctx.obterHeadersRequisicao({ 'Content-Type': 'application/json' });
  assert.equal(headers['x-tenant-id'], 'automolas_fort', 'x-tenant-id deve permanecer após carregar app_sync_auth.js');
  const authVal = headers['authorization'] || headers['Authorization'];
  assert.equal(authVal, 'Bearer tok_jwt_test', 'Bearer token deve ser preservado');

  await ctx.checarAtualizacoesServidor();
  const vCall = calls.find(c => c.url === '/api/versao');
  const eCall = calls.find(c => c.url === '/api/estado');
  assert.ok(vCall && vCall.opts.headers, '/api/versao deve enviar headers');
  assert.equal(vCall.opts.headers['x-tenant-id'], 'automolas_fort');
  assert.equal(vCall.opts.headers['authorization'] || vCall.opts.headers['Authorization'], 'Bearer tok_jwt_test');
  assert.ok(eCall && eCall.opts.headers, '/api/estado deve enviar headers');
  assert.equal(eCall.opts.headers['x-tenant-id'], 'automolas_fort');
});

test('Onda 1 — RBAC bloqueia role restrita em rotas de backup, fiscal XML e compras', async () => {
  const { initDB } = require('../db');
  await initDB();

  const ctxFromReq = req => {
    const role = req.headers['x-role'] || 'mecanico';
    return {
      tenantId: 'default',
      actorId: `user_${role}`,
      role,
      permissions: ROLE_PERMISSIONS[role] || []
    };
  };

  await withRouteServer(require('../routes/ops_backup_auditoria.routes'), ctxFromReq, async base => {
    const rMec = await fetch(`${base}/api/ops/backups/historico`, { headers: { 'x-role': 'mecanico' } });
    assert.equal(rMec.status, 403, 'Mecânico não pode acessar histórico de backups');
    const rAdm = await fetch(`${base}/api/ops/backups/historico`, { headers: { 'x-role': 'admin' } });
    assert.equal(rAdm.status, 200, 'Admin pode acessar histórico de backups');
  });

  await withRouteServer(require('../routes/fiscal_distribuicao_nfe.routes'), ctxFromReq, async base => {
    const rMec = await fetch(`${base}/api/fiscal/nfe/xml-recebidos`, { headers: { 'x-role': 'mecanico' } });
    assert.equal(rMec.status, 403, 'Mecânico não pode acessar XMLs fiscais');
    const rAdm = await fetch(`${base}/api/fiscal/nfe/xml-recebidos`, { headers: { 'x-role': 'admin' } });
    assert.equal(rAdm.status, 200, 'Admin pode acessar XMLs fiscais');
  });

  await withRouteServer(require('../routes/coreLoop_operations.routes'), ctxFromReq, async base => {
    const rMecCompra = await fetch(`${base}/api/compras`, {
      method: 'POST',
      headers: { 'x-role': 'mecanico', 'Content-Type': 'application/json' },
      body: JSON.stringify({ itens: [{ produtoId: 'p1', qtd: 1, custo: 10 }] })
    });
    assert.equal(rMecCompra.status, 403, 'Mecânico não pode lançar compras');

    const rMecEst = await fetch(`${base}/api/estoque/movimentar`, {
      method: 'POST',
      headers: { 'x-role': 'mecanico', 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo: 'AJUSTE', produtoId: 'p1', qtd: 5 })
    });
    assert.equal(rMecEst.status, 403, 'Mecânico não pode movimentar estoque');
  });
});

test('Onda 1 — Consulta de placa possui AbortSignal.timeout', () => {
  const code = fs.readFileSync(path.join(rootDir, 'routes/veiculos_consulta_placa.routes.js'), 'utf8');
  assert.ok(code.includes('AbortSignal.timeout('), 'Fetch externo deve usar AbortSignal.timeout');
});

test('Onda 2 — Zero mocks residuais em js/app.js e db.js <= 350 linhas', () => {
  const appCode = fs.readFileSync(path.join(rootDir, 'js/app.js'), 'utf8');
  assert.equal(appCode.includes('|| 2;'), false, 'conciliacoesPendentes não deve usar fallback || 2');
  assert.equal(appCode.includes('|| 72;'), false, 'taxaOcupacao morta com || 72 deve ser removida');

  const dbLines = fs.readFileSync(path.join(rootDir, 'db.js'), 'utf8').split(/\r?\n/).length;
  assert.ok(dbLines <= 350, `db.js deve ter <= 350 linhas (atual: ${dbLines})`);
});

test('Onda 3 — Hotpath getStateVersionSummary e snapshot assíncrono em jsonDatabase.js', async () => {
  const repo = require('../lib/repository/stateRepository');
  assert.equal(typeof repo.getStateVersionSummary, 'function', 'stateRepository deve exportar getStateVersionSummary');

  const jsonDbCode = fs.readFileSync(path.join(rootDir, 'lib/persistence/jsonDatabase.js'), 'utf8');
  assert.equal(jsonDbCode.includes('fs.writeFileSync'), false, 'jsonDatabase.js não deve usar writeFileSync bloqueante');
  assert.equal(jsonDbCode.includes('fs.renameSync'), false, 'jsonDatabase.js não deve usar renameSync bloqueante');
});
