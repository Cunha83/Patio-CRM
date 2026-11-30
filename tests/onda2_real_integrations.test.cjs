'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const vm = require('node:vm');
const express = require('express');

const { initDB } = require('../db');
const { mutateTenantState } = require('../lib/serverContext');
const userRepository = require('../lib/auth/userRepository');
const pixRouter = require('../routes/coreLoop_pix.routes');
const authPasswordRouter = require('../routes/auth_password.routes');
const { processarFilaOutboundRealWhatsApp } = require('../services/whatsapp/whatsappOutboundHttpTransport');
const { consultarOllamaNluReal, interpretarEExecutarNluAsync } = require('../services/whatsapp/whatsappOllamaRealClient');
const {
  transcreverAudioRealHttp,
  extrairTextoImagemRealHttp,
  verificarSaudeProvedoresMultimodais
} = require('../services/whatsapp/whatsappMultimodalRealClient');
const {
  hasConfiguredMailTransport,
  enviarViaSmtpNativo,
  createPasswordResetMailer
} = require('../lib/mail/passwordResetMailer');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Onda 2 — Pix gera qrCodeDataUrl real e Hub Pix consome /api/financeiro/pix/gerar', async () => {
  await initDB();
  await mutateTenantState('tenant_onda2_pix', d => {
    d.cfg = { empresa: 'Oficina Pix Real', cidade: 'Curitiba', pix: { chavePix: '11222333000181' } };
    d.pix_transacoes = [];
  });

  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.securityContext = { tenantId: 'tenant_onda2_pix', actorId: 'op', actorType: 'user', role: 'admin', permissions: ['*'] };
    next();
  });
  app.use(pixRouter);

  const srv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const resp = await fetch(`${base}/api/financeiro/pix/gerar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ osId: '77', valor: 450, cliente: 'Transp Real' })
    });
    assert.equal(resp.status, 200);
    const body = await resp.json();
    assert.equal(body.success, true);
    assert.ok(String(body.qrCodeDataUrl || '').startsWith('data:image/png;base64,'));

    // Hub Pix frontend consome /api/financeiro/pix/gerar e grava S.pix_transacoes
    let modalHtml = '';
    const els = {
      pix_rapido_cliente: { value: 'Transp Real' },
      pix_rapido_fone: { value: '' },
      pix_rapido_valor: { value: '450' }
    };
    const ctx = vm.createContext({
      S: { ui: {}, cfg: { empresa: 'Oficina Pix Real', pix: { chavePix: '11222333000181' } }, pix_transacoes: [] },
      hoje: () => '2026-11-30',
      brl: v => `R$ ${Number(v || 0).toFixed(2)}`,
      esc: v => String(v ?? ''),
      ico: () => '',
      render: () => {},
      torrar: () => {},
      fecharModalGenerico: () => {},
      abrirModalGenerico: h => { modalHtml = h; },
      document: { getElementById: id => els[id] || null },
      fetch: (u, opt) => fetch(`${base}${u}`, opt)
    });
    ctx.window = ctx;
    ctx.globalThis = ctx;
    vm.runInContext(read('js/modules/financeiro_pix_hub.js'), ctx);

    await ctx.confirmarGeracaoPixRapido();
    assert.equal(ctx.S.pix_transacoes.length, 1);
    assert.equal(ctx.S.pix_transacoes[0].valor, 450);
    assert.ok(modalHtml.includes('data:image/png;base64,'));
  } finally {
    await new Promise(r => srv.close(r));
  }
});

test('Onda 2 — Central Fiscal UI sincroniza /api/fiscal/documentos e gera rascunho de OS em /api/fiscal/os/:id', async () => {
  const chamadas = [];
  const retornos = [];
  const els = { nfe_origem: { value: 'os_88' } };
  const ctx = vm.createContext({
    S: { ui: {}, cfg: {}, os: [{ id: 'os_88', num: '88', placa: 'ABC1D23' }], vendas: [], documentosFiscais: [] },
    hoje: () => '2026-11-30',
    dataBR: v => v,
    brl: v => `R$ ${Number(v || 0).toFixed(2)}`,
    esc: v => String(v ?? ''),
    ico: () => '',
    render: () => {},
    salvar: () => {},
    salvarLocal: () => {},
    torrar: () => {},
    fecharModalGenerico: () => {},
    abrirTelaRetornoOperacao: o => retornos.push(o),
    document: { getElementById: id => els[id] || null, querySelectorAll: () => [] },
    fetch: async (url, opt = {}) => {
      chamadas.push({ url, method: opt.method || 'GET' });
      if (url === '/api/fiscal/os/os_88') {
        return { ok: true, status: 200, json: async () => ({ documentos: [{ id: 'fisc_88' }] }) };
      }
      if (url === '/api/fiscal/documentos') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            documentos: [{
              id: 'fisc_88', modelo: '55', serie: '1', numero: 12, status: 'rascunho', osId: 'os_88',
              destinatario: { nome: 'Transportadora Sul', documento: '11222333000181' },
              totais: { valorTotalDocumento: 1850 }, updatedAt: '2026-11-30T14:00:00Z'
            }]
          })
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInContext(read('js/modules/cadastros_fiscal_nfe.js'), ctx);

  await ctx.transmitirNFe(1);
  assert.ok(chamadas.some(c => c.url === '/api/fiscal/os/os_88' && c.method === 'POST'));
  assert.ok(chamadas.some(c => c.url === '/api/fiscal/documentos' && c.method === 'GET'));
  assert.equal(ctx.S.documentosFiscais.length, 1);
  assert.equal(ctx.S.documentosFiscais[0]._backend, true);
  assert.equal(ctx.S.documentosFiscais[0].destNome, 'Transportadora Sul');
  assert.equal(retornos[retornos.length - 1].status, 'sucesso');
});

test('Onda 2 — WhatsApp Outbound HTTP Transport (Evolution + Meta Cloud + Retry/Dead-Letter + Pendente Config)', async () => {
  const stSemCfg = {
    whatsappGatewayConfig: {},
    whatsappOutboundQueue: [{ id: 'm1', telefoneDestino: '85999991111', mensagemTexto: 'Oi', status: 'pendente', tentativas: 0 }]
  };
  const resSem = await processarFilaOutboundRealWhatsApp(stSemCfg);
  assert.equal(resSem.modoEnvio, 'pendente_configuracao');
  assert.equal(resSem.enviadosCount, 0);
  assert.equal(stSemCfg.whatsappOutboundQueue[0].status, 'pendente');

  const reqs = [];
  const fetchMock = async (url, opt) => {
    reqs.push({ url, headers: opt.headers, body: JSON.parse(opt.body) });
    if (url.includes('fail')) return { ok: false, status: 500, json: async () => ({ message: 'Erro Gateway' }) };
    return { ok: true, status: 200, json: async () => ({ key: { id: 'wamid_123' } }) };
  };

  // Evolution API sucesso
  const stEvo = {
    whatsappGatewayConfig: { provedor: 'evolution_api', baseUrl: 'http://evo.local:8080', instanceName: 'oficina1', apiKey: 'key_evo', maxTentativasRetry: 2, ativo: true },
    whatsappOutboundQueue: [{ id: 'm2', telefoneDestino: '85999992222', mensagemTexto: 'OS pronta', status: 'pendente', tentativas: 0 }]
  };
  const resEvo = await processarFilaOutboundRealWhatsApp(stEvo, { fetchImpl: fetchMock });
  assert.equal(resEvo.enviadosCount, 1);
  assert.equal(stEvo.whatsappOutboundQueue[0].status, 'enviado');
  assert.equal(stEvo.whatsappOutboundQueue[0].providerMessageId, 'wamid_123');
  assert.ok(reqs[0].url.endsWith('/message/sendText/oficina1'));
  assert.equal(reqs[0].body.number, '5585999992222');

  // Meta Cloud API falha -> retry -> dead letter
  const stMeta = {
    whatsappGatewayConfig: { provedor: 'meta_cloud_api', baseUrl: 'https://fail.graph.local', phoneNumberId: '9988', apiKey: 'tok_meta', maxTentativasRetry: 2, ativo: true },
    whatsappOutboundQueue: [{ id: 'm3', telefoneDestino: '5585999993333', mensagemTexto: 'Cobrança', status: 'pendente', tentativas: 0 }]
  };
  const r1 = await processarFilaOutboundRealWhatsApp(stMeta, { fetchImpl: fetchMock });
  assert.equal(r1.aguardandoRetryCount, 1);
  assert.equal(stMeta.whatsappOutboundQueue[0].status, 'aguardando_retry');
  const r2 = await processarFilaOutboundRealWhatsApp(stMeta, { fetchImpl: fetchMock });
  assert.equal(r2.deadLetterCount, 1);
  assert.equal(stMeta.whatsappOutboundQueue[0].status, 'dead_letter_falha_permanente');
});

test('Onda 2 — Ollama NLU Real Client e Multimodal Real Client (Whisper + Vision/Tesseract + Health Probe)', async () => {
  const resNlu = await consultarOllamaNluReal(
    { ollamaBaseUrl: 'http://ollama.local:11434', modeloOllama: 'qwen2.5-coder:7b' },
    'Fechar caixa de hoje',
    {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ message: { content: JSON.stringify({ skillAlvo: 'SKILL_ANALISTA_FINANCEIRO', acaoEspecifica: 'fechamento_caixa_diario', confianca: 0.94, entidadesExtraidas: {} }) } })
      })
    }
  );
  assert.equal(resNlu.ok, true);
  assert.equal(resNlu.respostaLlm.skillAlvo, 'SKILL_ANALISTA_FINANCEIRO');

  // Fallback determinístico quando Ollama falha
  const stNlu = { whatsappNluConfig: { ollamaBaseUrl: 'http://ollama.local:11434', ativo: true }, clientes: [], veiculos: [], os: [], patioBoxes: [{ id: 'b1', status: 'livre' }] };
  const execFallback = await interpretarEExecutarNluAsync(
    stNlu,
    { mensagem: 'quanto fica o orçamento de feixe de molas', perfilRemetente: 'cliente' },
    { fetchImpl: async () => { throw new Error('ECONNREFUSED'); } }
  );
  assert.equal(execFallback.consultaOllamaReal.sucesso, false);
  assert.equal(execFallback.interpretacaoNlu.skillAlvo, 'SKILL_ORCAMENTISTA_TECNICO');

  // Multimodal áudio Whisper real
  const aud = await transcreverAudioRealHttp(
    { audioProvider: 'whisper_local', whisperBaseUrl: 'http://whisper.local:8000' },
    { audioBase64: Buffer.from('OGG_BYTES').toString('base64'), mimeType: 'audio/ogg' },
    { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ text: 'triagem placa XYZ9K88 km 120000' }) }) }
  );
  assert.equal(aud.textoTranscrito, 'triagem placa XYZ9K88 km 120000');

  // Rejeita sem fabricar texto hardcoded quando provedor ausente
  await assert.rejects(
    () => transcreverAudioRealHttp({ audioProvider: 'whisper_local', whisperBaseUrl: '' }, { audioBase64: 'QQ==' }, { fetchImpl: async () => ({ ok: false, status: 503 }) }),
    err => err.code === 'AUDIO_PROVIDER_UNAVAILABLE' && err.status === 502
  );

  // Vision OCR + fallback ocrLocalFn
  const ocr = await extrairTextoImagemRealHttp(
    { visionBaseUrl: 'http://ollama.local:11434' },
    { imagemBase64: Buffer.from('IMG').toString('base64'), tipoDocumento: 'comprovante_pagamento_pix' },
    { fetchImpl: async () => ({ ok: false, status: 500 }), ocrLocalFn: async () => 'PIX txid PIX123456789 R$ 350,00' }
  );
  assert.equal(ocr.provedor, 'ocr_local');
  assert.ok(ocr.textoBrutoOcr.includes('PIX123456789'));

  // Health probe ao vivo
  const saude = await verificarSaudeProvedoresMultimodais(
    { whisperBaseUrl: 'http://whisper.local:8000', visionBaseUrl: 'http://ollama.local:11434' },
    { fetchImpl: async (u) => ({ ok: u.includes('whisper') }) }
  );
  assert.equal(saude.verificadoAoVivo, true);
  assert.equal(saude.whisperPronto, true);
  assert.equal(saude.visionPronto, false);
});

test('Onda 2 — Recuperação de Senha com SMTP Nativo TCP e API HTTP (sem vazar resetToken)', async () => {
  await initDB();
  // 1. Servidor SMTP TCP efêmero local
  const recebidos = [];
  const smtpServer = net.createServer(sock => {
    let inData = false;
    let dataBuf = '';
    sock.write('220 localhost ESMTP PatioTest\r\n');
    sock.on('data', chunk => {
      const txt = chunk.toString('utf8');
      if (inData) {
        dataBuf += txt;
        if (dataBuf.includes('\r\n.\r\n') || dataBuf.endsWith('\r\n.')) {
          inData = false;
          recebidos.push(dataBuf);
          sock.write('250 2.0.0 OK queued\r\n');
        }
        return;
      }
      const upper = txt.trim().toUpperCase();
      if (upper.startsWith('EHLO')) sock.write('250-localhost\r\n250 OK\r\n');
      else if (upper.startsWith('MAIL FROM')) sock.write('250 OK\r\n');
      else if (upper.startsWith('RCPT TO')) sock.write('250 OK\r\n');
      else if (upper === 'DATA') { inData = true; sock.write('354 Start mail input\r\n'); }
      else if (upper === 'QUIT') sock.write('221 Bye\r\n');
      else sock.write('250 OK\r\n');
    });
  });
  await new Promise(r => smtpServer.listen(0, '127.0.0.1', r));
  const smtpPort = smtpServer.address().port;

  try {
    assert.equal(hasConfiguredMailTransport({}), false);
    assert.equal(hasConfiguredMailTransport({ SMTP_HOST: '127.0.0.1', MAIL_FROM: 'noreply@oficina.local' }), true);

    const smtpRes = await enviarViaSmtpNativo({
      host: '127.0.0.1',
      port: smtpPort,
      from: 'noreply@oficina.local',
      to: 'gestor@oficina.local',
      subject: 'Teste Reset',
      text: 'Link: http://localhost:3000/?resetToken=abc'
    });
    assert.equal(smtpRes.ok, true);
    assert.equal(recebidos.length, 1);
    assert.ok(recebidos[0].includes('resetToken=abc'));

    // 2. Rota HTTP /api/auth/recuperar-senha usando MAIL_WEBHOOK_URL (sem expor resetToken)
    const emailUsuario = `reset_onda2_${Date.now()}@oficina.com.br`;
    await userRepository.createUser({
      username: emailUsuario,
      password: 'SenhaForte#2026',
      role: 'tenant_admin',
      tenantId: 'tenant_reset_o2',
      memberships: [{ tenantId: 'tenant_reset_o2', role: 'tenant_admin' }]
    });

    const app = express();
    app.use(express.json());
    app.use(authPasswordRouter);
    const httpSrv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
    const base = `http://127.0.0.1:${httpSrv.address().port}`;

    // Sobe webhook receptor local de e-mail
    const enviosHttp = [];
    const mailHook = express();
    mailHook.use(express.json());
    mailHook.post('/send', (req, res) => { enviosHttp.push(req.body); res.json({ ok: true }); });
    const hookSrv = await new Promise(r => { const s = mailHook.listen(0, '127.0.0.1', () => r(s)); });
    const prevHook = process.env.MAIL_WEBHOOK_URL;
    const prevFrom = process.env.MAIL_FROM;
    process.env.MAIL_WEBHOOK_URL = `http://127.0.0.1:${hookSrv.address().port}/send`;
    process.env.MAIL_FROM = 'noreply@patio.local';

    try {
      const rRec = await fetch(`${base}/api/auth/recuperar-senha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailUsuario })
      });
      assert.equal(rRec.status, 200);
      const bodyRec = await rRec.json();
      assert.equal(bodyRec.success, true);
      assert.equal(bodyRec.resetToken, undefined);
      assert.equal(enviosHttp.length, 1);
      assert.ok(enviosHttp[0].resetUrl.includes('resetToken='));

      // Se o webhook falhar -> 502 delivery_failed
      process.env.MAIL_WEBHOOK_URL = 'http://127.0.0.1:1/unreachable';
      const rFail = await fetch(`${base}/api/auth/recuperar-senha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailUsuario })
      });
      assert.equal(rFail.status, 502);
      const bodyFail = await rFail.json();
      assert.equal(bodyFail.status, 'delivery_failed');

      // Resend via createPasswordResetMailer com fetchImpl
      const mailer = createPasswordResetMailer({
        env: { MAIL_PROVIDER: 'resend', MAIL_API_KEY: 're_test', MAIL_FROM: 'noreply@patio.local', APP_BASE_URL: 'https://app.patio.local' },
        fetchImpl: async (u) => { assert.equal(u, 'https://api.resend.com/emails'); return { ok: true, status: 200 }; }
      });
      const resResend = await mailer.sendResetLink({ identifier: emailUsuario, token: 'tok_r1', expiresAt: '2026-11-30T15:00:00Z' });
      assert.equal(resResend.transport, 'resend');
    } finally {
      if (prevHook !== undefined) process.env.MAIL_WEBHOOK_URL = prevHook; else delete process.env.MAIL_WEBHOOK_URL;
      if (prevFrom !== undefined) process.env.MAIL_FROM = prevFrom; else delete process.env.MAIL_FROM;
      await new Promise(r => httpSrv.close(r));
      await new Promise(r => hookSrv.close(r));
    }
  } finally {
    await new Promise(r => smtpServer.close(r));
  }
});
