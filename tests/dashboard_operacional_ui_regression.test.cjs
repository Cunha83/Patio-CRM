'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const operationalSummaryService = require('../services/operationalSummaryService');

const rootDir = path.resolve(__dirname, '..');

test('Regressão UI — Aba Operação em Tempo Real carrega envelope { success, painel } sem loop infinito e inicializa 4 gráficos', async () => {
  const sampleState = {
    os: [
      {
        id: 'os_op_1',
        num: 501,
        vei: 'v_1',
        cli: 'c_1',
        box: 'b1',
        mec: 'Mestre João',
        st: 'executando',
        abertura: '2026-11-28T08:00:00.000Z',
        criadoEm: '2026-11-28T08:00:00.000Z',
        prev: '2026-11-28',
        horaPrev: '17:30',
        servicos: [{ nome: 'Revisão diferencial', qtd: 1, valor: 1800 }],
        pecas: [{ id: 'p_1', nome: 'Kit rolamento', qtd: 2, valor: 600, custo: 350 }]
      }
    ],
    veiculos: [{ id: 'v_1', placa: 'OPR5A01', modelo: 'Scania R450', cli: 'c_1' }],
    clientes: [{ id: 'c_1', nome: 'Expresso Rodoviário' }],
    boxes: [{ id: 'b1', nome: 'Box 01' }, { id: 'b2', nome: 'Box 02' }],
    pecas: [{ id: 'p_1', nome: 'Kit rolamento', qtd: 10, custo: 350, preco: 600 }],
    operationalEvents: [
      { id: 'ev_1', tenantId: 'default', prioridade: 'P1', severidade: 'critico', status: 'aberto', titulo: 'Prazo crítico', mensagem: 'Verificar entrega' }
    ],
    ui: { view: 'operacao' }
  };

  const realBackendEnvelope = {
    success: true,
    painel: operationalSummaryService.gerarPainelOperacionalCompleto({
      tenantId: 'default',
      state: sampleState,
      dataReferencia: '2026-11-28',
      horaReferencia: '14:00'
    })
  };

  let fetchCalls = 0;
  let scheduledRetry = 0;
  const createdCharts = [];
  const elements = new Map();

  function makeEl(id) {
    return {
      id,
      innerHTML: '',
      classList: { add: () => {}, remove: () => {}, contains: () => false, toggle: () => false },
      getContext: () => ({}),
      querySelector: () => null
    };
  }
  ['app', 'view-conteudo', 'chart-boxes-op', 'chart-estagios-op', 'chart-entregas-op', 'chart-produtividade-op'].forEach(id => {
    elements.set(id, makeEl(id));
  });

  const sandbox = {
    S: sampleState,
    brl: (v) => 'R$ ' + Number(v || 0).toFixed(2),
    esc: (s) => String(s ?? ''),
    ico: () => '',
    hoje: () => '2026-11-28',
    emAberto: () => [],
    diasEntre: () => 0,
    soma: () => 0,
    totOS: () => 3000,
    renderNav: () => {},
    renderTopo: () => '<header></header>',
    renderOnboardingBanner: () => '',
    obterHeadersRequisicao: (h) => h || {},
    fetch: async () => {
      fetchCalls++;
      return { ok: true, status: 200, json: async () => realBackendEnvelope };
    },
    Chart: class MockChart {
      constructor(ctx, cfg) {
        createdCharts.push(cfg);
      }
      destroy() {}
    },
    AbortController: class { constructor() { this.signal = {}; } abort() {} },
    setTimeout: (fn, ms) => {
      if (ms < 1000) scheduledRetry++;
      return 1;
    },
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    document: {
      activeElement: null,
      body: makeEl('body'),
      documentElement: makeEl('html'),
      getElementById: (id) => elements.get(id) || null,
      addEventListener: () => {},
      createElement: (tag) => makeEl(tag)
    },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const files = [
    'js/modules/dashboard_charts.js',
    'js/modules/dashboard_metrics.js',
    'js/modules/dashboard_boxes_gargalos.js',
    'js/modules/dashboard_alertas_entregas.js',
    'js/modules/dashboard_veiculos_tabela.js',
    'js/dashboard_operacional.js'
  ];
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(rootDir, f), 'utf8'), sandbox, { filename: f });
  }

  await sandbox.carregarPainelOperacional({ silencioso: false });

  assert.equal(fetchCalls, 1, 'Deve buscar /api/operacao/painel apenas uma vez');
  assert.ok(sandbox._painel, 'window._painel deve ser preenchido a partir de { success: true, painel }');
  assert.equal(sandbox._painel.veiculos.length, 1, 'Deve carregar veículo ativo do envelope');
  assert.equal(scheduledRetry, 0, 'Não deve reagendar re-fetch imediato (<1s) após carregar com sucesso');

  const html = sandbox.viewDashboardOperacional();
  assert.ok(html.includes('OPR5A01'), 'HTML deve exibir a placa do caminhão ativo');
  assert.ok(html.includes('OS #501'), 'Card de box e entrega devem exibir OS #501 (sem undefined)');
  assert.ok(html.includes('17:30'), 'Lista de entregas previstas deve exibir horário 17:30');
  assert.ok(html.includes('R$ 3000.00'), 'Painel de rentabilidade deve calcular faturamento estimado das OS ativas');
  assert.equal(createdCharts.length, 4, 'Todos os 4 gráficos Chart.js do painel operacional devem ser instanciados');
});
