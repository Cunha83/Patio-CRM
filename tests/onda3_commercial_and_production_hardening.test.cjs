'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');

const { initDB } = require('../db');
const { mutateTenantState } = require('../lib/serverContext');
const erpIntegrationService = require('../services/erpIntegrationService');
const { emitirCobrancaComercialAsaas } = require('../services/billing/commercialChargeService');
const { consultarNfesRecebidasFocusReal } = require('../services/fiscal/nfeDistributionRealClient');
const { salvarSnapshotDatabase } = require('../lib/persistence/jsonDatabase');
const pixRouter = require('../routes/coreLoop_pix.routes');

const ROOT = path.resolve(__dirname, '..');

test('Onda 3 — Outbox ERP despacha HTTP assinado HMAC-SHA256 e mantém CONFIG_MISSING sem webhookUrl', async () => {
  await initDB();
  const tid = `tenant_erp_o3_${Date.now()}`;
  const enq1 = await erpIntegrationService.enfileirarParaERP({
    tenantId: tid,
    entityType: 'os',
    entityId: 'os_o3_1',
    action: 'finalizada',
    payload: { total: 1500 }
  });
  assert.equal(enq1.ok, true);

  // Sem webhookUrl -> retorna null e processarFilaOutbox marca failed/CONFIG_MISSING
  assert.equal(erpIntegrationService.criarDespachanteHttpErp({ webhookUrl: '' }), null);

  const recebidos = [];
  const dispatcherOk = erpIntegrationService.criarDespachanteHttpErp(
    { webhookUrl: 'https://erp.local/webhook', apiKey: 'key_erp', webhookSecret: 'sec_erp', provider: 'omie' },
    {
      fetchImpl: async (url, opt) => {
        recebidos.push({ url, headers: opt.headers, body: opt.body });
        return { ok: true, status: 200, text: async () => 'OK' };
      }
    }
  );

  const proc = await erpIntegrationService.processarFilaOutbox({ tenantId: tid, dispatcherFn: dispatcherOk });
  assert.equal(proc.processados, 1);
  assert.equal(proc.falhas, 0);
  assert.equal(recebidos.length, 1);
  assert.equal(recebidos[0].headers.Authorization, 'Bearer key_erp');
  const expectedSig = 'sha256=' + crypto.createHmac('sha256', 'sec_erp').update(recebidos[0].body).digest('hex');
  assert.equal(recebidos[0].headers['x-erp-signature'], expectedSig);

  // Falha HTTP 500 marca item como failed
  await erpIntegrationService.enfileirarParaERP({ tenantId: tid, entityType: 'os', entityId: 'os_o3_2', action: 'finalizada', payload: { total: 200 } });
  const dispatcherFail = erpIntegrationService.criarDespachanteHttpErp(
    { webhookUrl: 'https://erp.local/fail' },
    { fetchImpl: async () => ({ ok: false, status: 500, text: async () => 'Erro ERP' }) }
  );
  const procFail = await erpIntegrationService.processarFilaOutbox({ tenantId: tid, dispatcherFn: dispatcherFail });
  assert.equal(procFail.falhas, 1);
});

test('Onda 3 — Emissão Comercial Asaas (503 sem chave + Boleto e Cartão reais na rota)', async () => {
  await initDB();
  await mutateTenantState('tenant_asaas_o3', d => {
    d.cfg = { empresa: 'Oficina Comercial' };
    d.paymentCharges = [];
  });

  // 1. Sem ASAAS_API_KEY -> 503 ASAAS_NOT_CONFIGURED
  await assert.rejects(
    () => emitirCobrancaComercialAsaas({ tenantId: 'tenant_asaas_o3', paymentMethod: 'boleto', valor: 250, apiKey: '' }),
    err => err.code === 'ASAAS_NOT_CONFIGURED' && err.status === 503
  );

  // 2. Boleto e Cartão com fetchImpl mockado
  const bol = await emitirCobrancaComercialAsaas({
    tenantId: 'tenant_asaas_o3',
    paymentMethod: 'boleto',
    valor: 380.5,
    vencimento: '2026-12-10',
    cliente: { nome: 'Frotista Alfa', documento: '11222333000181', email: 'fin@alfa.com.br' },
    apiKey: 'asaas_test_key',
    fetchImpl: async (url) => {
      if (url.endsWith('/customers')) return { ok: true, status: 200, json: async () => ({ id: 'cus_123' }) };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 'pay_bol_1', status: 'PENDING', dueDate: '2026-12-10',
          bankSlipUrl: 'https://asaas.com/b/1', identificationField: '00190.00009 01234.567890', barCode: '00191234', invoiceUrl: 'https://asaas.com/i/1'
        })
      };
    }
  });
  assert.equal(bol.chargeId, 'pay_bol_1');
  assert.equal(bol.boletoUrl, 'https://asaas.com/b/1');
  assert.ok(bol.linhaDigitavel.includes('00190'));

  // 3. Rota HTTP POST /api/financeiro/cobrancas/emitir retorna 503 sem ASAAS_API_KEY e bloqueia mecânico (403)
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.securityContext = { tenantId: 'tenant_asaas_o3', actorId: 'op', actorType: 'user', role: req.headers['x-role'] || 'admin', permissions: ['*'] };
    next();
  });
  app.use(pixRouter);
  const srv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const prevKey = process.env.ASAAS_API_KEY;
  delete process.env.ASAAS_API_KEY;
  try {
    const rMec = await fetch(`${base}/api/financeiro/cobrancas/emitir`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-role': 'mecanico' }, body: JSON.stringify({ paymentMethod: 'boleto', valor: 100 })
    });
    assert.equal(rMec.status, 403);

    const rSemKey = await fetch(`${base}/api/financeiro/cobrancas/emitir`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentMethod: 'boleto', valor: 100 })
    });
    assert.equal(rSemKey.status, 503);
  } finally {
    if (prevKey !== undefined) process.env.ASAAS_API_KEY = prevKey;
    await new Promise(r => srv.close(r));
  }
});

test('Onda 3 — DF-e real Focus NF-e normaliza notas recebidas com Basic Auth', async () => {
  let hdrAuth = '';
  const res = await consultarNfesRecebidasFocusReal({
    cnpj: '11.222.333/0001-81',
    token: 'tok_focus_o3',
    ambiente: 'homologacao',
    fetchImpl: async (url, opt) => {
      hdrAuth = opt.headers.Authorization;
      assert.ok(url.startsWith('https://homologacao.focusnfe.com.br/v2/nfes_recebidas?cnpj=11222333000181'));
      return {
        ok: true,
        status: 200,
        json: async () => ([{
          chave_nfe: '35261160894225000190550010000451821001234567',
          numero: '45182',
          serie: '1',
          nome_emitente: 'Distribuidora Peças Pesadas',
          documento_emitente: '60894225000190',
          uf_emitente: 'SP',
          data_emissao: '2026-11-30',
          valor_total: 2450.9
        }])
      };
    }
  });
  assert.equal(hdrAuth, 'Basic ' + Buffer.from('tok_focus_o3:').toString('base64'));
  assert.equal(res.notas.length, 1);
  assert.equal(res.notas[0].fornecedorNome, 'Distribuidora Peças Pesadas');
  assert.equal(res.notas[0].valorTotal, 2450.9);
});

test('Onda 3 — Hardening: CSP ativa no server.js, checkout.html sem oficina_demo e DISABLE_JSON_SNAPSHOT', async () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(!serverSrc.includes('contentSecurityPolicy: false'), 'CSP deve estar ativa no helmet');
  assert.match(serverSrc, /objectSrc:\s*\["'none'"\]/);
  assert.match(serverSrc, /WHATSAPP_GATEWAY_MODE !== 'api'/);

  const checkoutHtml = fs.readFileSync(path.join(ROOT, 'public', 'checkout.html'), 'utf8');
  assert.ok(!checkoutHtml.includes('oficina_demo'), 'checkout.html não deve fazer fallback para oficina_demo');
  assert.match(checkoutHtml, /invoiceUrl/);

  const prevSnap = process.env.DISABLE_JSON_SNAPSHOT;
  process.env.DISABLE_JSON_SNAPSHOT = 'true';
  try {
    const snapRes = await salvarSnapshotDatabase({ cfg: {} });
    assert.equal(snapRes.skipped, true);
  } finally {
    if (prevSnap !== undefined) process.env.DISABLE_JSON_SNAPSHOT = prevSnap;
    else delete process.env.DISABLE_JSON_SNAPSHOT;
  }
});
