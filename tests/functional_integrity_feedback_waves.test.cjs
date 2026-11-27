'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Onda A — Motor visual de retorno diagnóstico e navegador real de período', () => {
  let modalHtml = '';
  const ctx = vm.createContext({
    S: {
      ui: {},
      cfg: { empresa: { cnpj: '12.345.678/0001-90' }, certificadoA1Nome: 'oficina.pfx' }
    },
    hoje: () => '2026-11-27',
    render: () => {},
    torrar: () => {},
    abrirModalGenerico: html => { modalHtml = html; },
    fecharModalGenerico: () => {}
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.runInContext(read('js/modules/ui_feedback_modal.js'), ctx);

  const diag = ctx.obterDiagnosticoIntegracoes();
  assert.equal(diag.cnpjValido, true);
  assert.equal(diag.certificadoA1, true);
  assert.equal(diag.provedorFiscal, false);

  ctx.abrirTelaRetornoOperacao({
    titulo: 'Busca SEFAZ DF-e',
    status: 'simulacao',
    mensagem: 'Ambiente homologação sem certificado ICP-Brasil ativo.',
    requisitos: [
      { label: 'CNPJ Emitente', ok: diag.cnpjValido, detalhe: diag.cnpj },
      { label: 'Provedor Focus NF-e', ok: diag.provedorFiscal, detalhe: 'Token ausente' }
    ]
  });
  assert.match(modalHtml, /Busca SEFAZ DF-e/);
  assert.match(modalHtml, /Configurado/);
  assert.match(modalHtml, /Pendente/);

  assert.equal(ctx.obterRotuloMesUi('compras'), 'Novembro / 2026');
  ctx.alterarMesUi('compras', -1);
  assert.equal(ctx.obterMesUi('compras'), '2026-10');
  assert.equal(ctx.obterRotuloMesUi('compras'), 'Outubro / 2026');

  const filtrados = ctx.filtrarPorMesUi(
    [{ id: 1, data: '2026-10-15' }, { id: 2, data: '2026-11-02' }],
    'data',
    'compras'
  );
  assert.equal(filtrados.length, 1);
  assert.equal(filtrados[0].id, 1);

  ctx.resetarMesUi('compras');
  assert.equal(ctx.obterMesUi('compras'), '2026-11');
});

test('Onda A — Interceptor global de autenticação injeta JWT e x-tenant-id apenas em /api/*', async () => {
  const chamadas = [];
  const ctx = vm.createContext({
    S: { cfg: {} },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: {
      getItem: k => (k === 'patio_auth_token' ? 'jwt-teste-123' : (k === 'patio_tenant' ? 'oficina-molas' : null)),
      setItem: () => {},
      removeItem: () => {}
    },
    location: { origin: 'http://localhost:3000', pathname: '/' },
    fetch: async (url, init = {}) => {
      chamadas.push({ url, init });
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    },
    Headers,
    URL,
    setInterval: () => 1,
    clearInterval: () => {}
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.runInContext(read('js/modules/app_sync_auth.js'), ctx);
  ctx.instalarInterceptorFetchAuth();

  await ctx.fetch('/api/fiscal/nfe/buscar-xml-destinatario', { method: 'POST' });
  await ctx.fetch('/api/auth/login', { method: 'POST' });
  await ctx.fetch('https://brasilapi.com.br/api/cnpj/v1/12345678000190');

  assert.equal(chamadas.length, 3);
  const hFiscal = new Headers(chamadas[0].init.headers);
  assert.equal(hFiscal.get('Authorization'), 'Bearer jwt-teste-123');
  assert.equal(hFiscal.get('x-tenant-id'), 'oficina-molas');
  assert.equal(chamadas[0].init.credentials, 'same-origin');

  const hLogin = new Headers(chamadas[1].init.headers || {});
  assert.equal(hLogin.get('Authorization'), null);

  const hExterno = new Headers(chamadas[2].init.headers || {});
  assert.equal(hExterno.get('Authorization'), null);
});

test('Onda A — Busca de XML emitido contra CNPJ retorna diagnóstico transparente e abre tela de retorno', async () => {
  const distService = require('../services/fiscal/nfeDistributionService');
  const state = { config: { empresa: { cnpj: '12.345.678/0001-90' } }, xmlsDestinatario: [] };

  const res = distService.buscarXmlsDestinatario(state);
  assert.equal(res.modoIntegracao, 'simulacao_homologacao');
  assert.equal(res.certificadoA1Configurado, false);
  assert.equal(res.provedorFocusConfigurado, false);
  assert.ok(res.avisoIntegracao.length > 20);

  const retornos = [];
  const ctx = vm.createContext({
    S: { ui: { subAbaCompras: 'xml' }, compras: [], pecas: [], contas: [], cfg: {} },
    hoje: () => '2026-11-27',
    dataBR: v => v,
    brl: v => `R$ ${Number(v || 0).toFixed(2)}`,
    brlCurto: v => `R$ ${Number(v || 0).toFixed(2)}`,
    esc: v => String(v ?? ''),
    ico: () => '',
    render: () => {},
    torrar: () => {},
    abrirTelaRetornoOperacao: opts => retornos.push(opts),
    obterDiagnosticoIntegracoes: () => ({ cnpjValido: false, certificadoA1: false, provedorFiscal: false }),
    fetch: async () => ({
      ok: false,
      status: 400,
      json: async () => ({ code: 'CNPJ_NAO_CONFIGURADO', error: 'CNPJ não configurado.' })
    })
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;

  vm.runInContext(read('js/compras.js'), ctx);
  const htmlXmlTab = ctx.viewCompras();
  assert.match(htmlXmlTab, /HISTÓRICO XML SEFAZ/i);
  assert.match(htmlXmlTab, /Módulo de histórico XML SEFAZ indisponível|XML/i);
  ctx.S.ui.subAbaCompras = 'pedidos';
  assert.match(ctx.viewCompras(), /PEDIDOS DE COMPRA/i);

  await ctx.buscarXmlsEmitidosContraCnpj();
  assert.ok(retornos.length >= 2);
  assert.equal(retornos[retornos.length - 1].status, 'pendente');
});

test('Onda B — Eventos órfãos, bridge Bootstrap DOM e abas/botões reparados', () => {
  const eventsSrc = read('js/modules/events.js');
  for (const act of ['rp', 'rmv', 'rct', 'rasc-fat', 'busca-picker', 'camp', 'regra', 'api-cfg', 'filtro-patio', 'fechar-modal-generico-btn', 'ver-rentabilidade-detalhe', 'abrir-modal-despacho-inteligente']) {
    assert.ok(eventsSrc.includes(act), `events.js deve tratar ${act}`);
  }
  assert.match(eventsSrc, /data-bs-dismiss/);
  assert.match(eventsSrc, /data-bs-toggle/);

  assert.match(read('js/modules/events_estoque_compras.js'), /arquivo-ocr/);
  assert.match(read('js/modules/estoque_catalogo_ui.js'), /abrirFolha\(folhaPeca/);
  assert.match(read('js/modules/estoque_catalogo_ui.js'), /exportarCSV\('pecas'\)/);
  assert.match(read('js/vendas.js'), /abrirModalNovaDevolucao/);
  assert.match(read('js/financeiro.js'), /rawAba === 'extrato'/);
  assert.match(read('js/modules/monday_board.js'), /abrirAcaoQuadroPatio/);
});

test('Onda C — Zero Math.random em integrações, zero datas fixas e retornos reais em Config/Pix/Zap', () => {
  const cfgSrc = read('js/modules/agent_config_tabs.js');
  assert.match(cfgSrc, /viewPlanoContas/);
  assert.match(cfgSrc, /salvarConfigOperacoesForm/);
  assert.match(cfgSrc, /salvarConfigFiscalForm/);
  assert.ok(!cfgSrc.includes('14/11/2027'), 'Validade fictícia 14/11/2027 deve ser removida');

  const pixSrc = read('js/modules/financeiro_pix_hub.js');
  assert.match(pixSrc, /executarAcaoHubRecebimentos/);
  assert.ok(!pixSrc.includes('Comprovante bancário autenticado pela CIP'), 'Toast falso da CIP deve ser removido');

  const intSrc = read('js/modules/integrations.js');
  assert.ok(!intSrc.includes('Math.random'), 'integrations.js não deve gerar score/IE aleatórios');

  const zapSrc = read('js/modules/whatsapp_cobranca_campanhas.js');
  assert.match(zapSrc, /dispararCobrancaEmMassa/);

  for (const rel of ['js/compras.js', 'js/vendas.js', 'js/modules/cadastros_fiscal_nfe.js', 'js/modules/relatorios_conteudo_views.js']) {
    const content = read(rel);
    assert.ok(!content.includes('Outubro 2026') && !content.includes('Outubro / 2026'), `${rel} não deve ter período fixo Outubro 2026`);
  }
});
