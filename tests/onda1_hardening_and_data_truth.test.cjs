'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const express = require('express');

const { initDB, get } = require('../db');
const { mutateTenantState, setCurrentState } = require('../lib/serverContext');
const pixRouter = require('../routes/coreLoop_pix.routes');
const { createFiscalRouter } = require('../services/fiscal/router');
const nfeDistributionService = require('../services/fiscal/nfeDistributionService');
const boletoEngine = require('../services/billing/boletoEngine');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function criarAppComTenant(tenantId = 'tenant_onda1', role = 'admin') {
  const app = express();
  app.use(express.json({
    verify: (req, res, buf) => { req.rawBody = buf ? buf.toString() : ''; }
  }));
  app.use((req, res, next) => {
    req.securityContext = {
      tenantId,
      actorId: 'tester_onda1',
      actorType: 'user',
      role,
      permissions: ['*']
    };
    next();
  });
  app.use(pixRouter);
  app.use('/api/fiscal', createFiscalRouter());
  return app;
}

test('Onda 1 — Webhook Pix valida HMAC/Segredo, corrige chave objeto e grava tipo receber com idempotência', async (t) => {
  await initDB();
  await mutateTenantState('tenant_onda1', draft => {
    draft.cfg = {
      empresa: 'Oficina Real Teste',
      cidade: 'Curitiba',
      pix: { chavePix: '11222333000181', webhookSecret: 'segredo-pix-onda1' }
    };
    draft.os = [{ id: 'os_onda1', num: '501', cliente: 'Frota Sul', total: 950, pago: false }];
    draft.contas = [];
    draft.movimentos = [];
    draft.pix_transacoes = [];
  });

  const app = criarAppComTenant('tenant_onda1', 'admin');
  const srv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;

  try {
    // 1. POST /api/financeiro/pix/gerar com S.cfg.pix sendo objeto não vaza [object Object]
    const resGerar = await fetch(`${base}/api/financeiro/pix/gerar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ osId: 'os_onda1', valor: 950, cliente: 'Frota Sul' })
    });
    assert.equal(resGerar.status, 200);
    const gerarData = await resGerar.json();
    assert.equal(gerarData.chavePix, '11222333000181');
    assert.ok(!gerarData.pixCopiaECola.includes('[object Object]'));
    assert.ok(gerarData.pixCopiaECola.includes('11222333000181'));

    const bodyWebhook = JSON.stringify({ txid: gerarData.txid, status: 'PAGO', valor: 950 });

    // 2. Sem assinatura quando há segredo -> 401
    const resSemSig = await fetch(`${base}/api/webhooks/pix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyWebhook
    });
    assert.equal(resSemSig.status, 401);

    // 3. Em produção sem segredo -> 503 fail-closed
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.PIX_WEBHOOK_SECRET;
    await mutateTenantState('tenant_onda1', d => { delete d.cfg.pix.webhookSecret; });
    delete process.env.PIX_WEBHOOK_SECRET;
    process.env.NODE_ENV = 'production';
    const resProdSemSegredo = await fetch(`${base}/api/webhooks/pix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyWebhook
    });
    assert.equal(resProdSemSegredo.status, 503);
    process.env.NODE_ENV = prevEnv;
    if (prevSecret !== undefined) process.env.PIX_WEBHOOK_SECRET = prevSecret;
    await mutateTenantState('tenant_onda1', d => { d.cfg.pix.webhookSecret = 'segredo-pix-onda1'; });

    // 4. Assinatura HMAC-SHA256 válida -> 200, tipo 'receber', dataPgto e idempotência
    const sig = crypto.createHmac('sha256', 'segredo-pix-onda1').update(bodyWebhook).digest('hex');
    const resValido = await fetch(`${base}/api/webhooks/pix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-signature': `sha256=${sig}` },
      body: bodyWebhook
    });
    assert.equal(resValido.status, 200);
    const dataValido = await resValido.json();
    assert.equal(dataValido.success, true);

    const row = await get('SELECT value FROM kv WHERE key = ?', ['tenant:tenant_onda1:state']);
    const st = JSON.parse(row.value);
    assert.equal(st.contas.length, 1);
    assert.equal(st.contas[0].tipo, 'receber');
    assert.ok(st.contas[0].dataPgto);
    assert.equal(st.movimentos.length, 1);

    // 5. Reenvio idempotente não duplica lançamento
    const resDup = await fetch(`${base}/api/webhooks/pix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-signature': `sha256=${sig}` },
      body: bodyWebhook
    });
    assert.equal(resDup.status, 200);
    const dataDup = await resDup.json();
    assert.equal(dataDup.duplicateSkipped, true);
    const row2 = await get('SELECT value FROM kv WHERE key = ?', ['tenant:tenant_onda1:state']);
    assert.equal(JSON.parse(row2.value).contas.length, 1);
  } finally {
    await new Promise(r => srv.close(r));
  }
});

test('Onda 1 — Cofre POST /api/fiscal/credenciais exige FISCAL_ENCRYPTION_KEY e não vaza segredos', async () => {
  await initDB();
  const prevKey = process.env.FISCAL_ENCRYPTION_KEY;
  const appAdmin = criarAppComTenant('tenant_cofre', 'admin');
  const srv = await new Promise(r => { const s = appAdmin.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;

  try {
    delete process.env.FISCAL_ENCRYPTION_KEY;
    const resSemKey = await fetch(`${base}/api/fiscal/credenciais`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerToken: 'tok_secreto' })
    });
    assert.equal(resSemKey.status, 503);

    process.env.FISCAL_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const resOk = await fetch(`${base}/api/fiscal/credenciais`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: 'focus_nfe',
        providerToken: 'focus_real_xyz',
        certA1Base64: Buffer.from('PFX-BINARIO-TESTE').toString('base64'),
        certPassword: 'senha-super-secreta'
      })
    });
    assert.equal(resOk.status, 200);
    const pub = await resOk.json();
    assert.equal(pub.hasProviderToken, true);
    assert.equal(pub.hasCertA1, true);
    assert.equal(pub.hasCertPassword, true);
    assert.equal(pub.providerToken, undefined);
    assert.equal(pub.certPassword, undefined);
    assert.equal(pub.certA1Base64, undefined);
  } finally {
    if (prevKey !== undefined) process.env.FISCAL_ENCRYPTION_KEY = prevKey;
    else delete process.env.FISCAL_ENCRYPTION_KEY;
    await new Promise(r => srv.close(r));
  }
});

test('Onda 1 — DF-e consolida contas a pagar em state.contas e telas vazias não injetam dados fictícios', () => {
  const st = { config: { empresa: { cnpj: '11.222.333/0001-81' } }, contas: [], contasPagar: [], pecas: [] };
  const busca = nfeDistributionService.buscarXmlsDestinatario(st);
  const imp = nfeDistributionService.importarXmlParaEstoqueEFinanceiro(st, busca.xmls[0].id);
  assert.equal(imp.success, true);
  assert.equal(st.contasPagar.length, 1);
  assert.equal(st.contas.length, 1);
  assert.equal(st.contas[0].tipo, 'pagar');
  assert.equal(st.contas[0].pago, false);

  // Boleto multi-tenant neutro sem dados hardcoded de oficina específica
  const bolPix = boletoEngine.gerarPayloadPixHibrido({ valor: 100, txid: 'T1' });
  assert.ok(!bolPix.payload.includes('molasfort'));
  assert.ok(!bolPix.payload.includes('AUTO MOLAS FORT'));

  // Renderização limpa em estado vazio no frontend
  const ctx = vm.createContext({
    S: { ui: { subAbaHubRec: 'pix', subAbaFiscal: 'nfe' }, cfg: {}, contasCaixa: [], pix_transacoes: [], documentosFiscais: [] },
    hoje: () => '2026-11-30',
    dataBR: v => v,
    brl: v => `R$ ${Number(v || 0).toFixed(2)}`,
    esc: v => String(v ?? ''),
    ico: () => '',
    render: () => {},
    torrar: () => {},
    getComputedStyle: () => ({ getPropertyValue: () => '#2563eb' }),
    document: { documentElement: {}, getElementById: () => null, querySelectorAll: () => [] }
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.runInContext(read('js/modules/financeiro_pix_hub.js'), ctx);
  vm.runInContext(read('js/modules/cadastros_fiscal_nfe.js'), ctx);
  vm.runInContext(read('js/modules/agent_config_tabs.js'), ctx);

  const htmlPix = ctx.blocoHubRecebimentos();
  assert.ok(!htmlPix.includes('#PIX-9821'));
  assert.ok(!htmlPix.includes('12.345.678/0001-90'));
  assert.ok(!htmlPix.includes('Webhook Conectado'));

  const htmlFiscal = ctx.viewCentralFiscal();
  assert.ok(!htmlFiscal.includes('nf101'));
  assert.ok(!htmlFiscal.includes('Transportes Rodoviários Silva'));
  assert.equal(ctx.S.documentosFiscais.length, 0);

  const htmlGeral = ctx.renderAbaGeral();
  assert.ok(!htmlGeral.includes('Auto Molas Fort'));
  assert.ok(!htmlGeral.includes('12.345.678/0001-90'));

  const htmlCaixas = ctx.renderAbaContasCaixa();
  assert.ok(!htmlCaixas.includes('84190'));
  assert.equal(ctx.S.contasCaixa.length, 0);
});
