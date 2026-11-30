'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const vm = require('vm');
const crypto = require('crypto');
const { spawn } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const demoDataService = require('../services/demoDataService');

function loadFrontendModule(ctx, relPath) {
  const code = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

test('Integridade de Exclusão de Vendas e Zeramento Completo da Base Operacional', async (t) => {
  await t.test('1. viewVendas, viewCompras, viewContatosUnificados e viewEstoque não re-injetam dados fictícios quando vazios', () => {
    const ctx = vm.createContext({
      console,
      S: {
        os: [],
        vendas: [],
        devolucoes: [],
        compras: [],
        clientes: [],
        fornecedores: [],
        transportadores: [],
        pecas: [],
        servicos: [],
        suppliers: [],
        ui: {}
      },
      hoje: () => '2026-11-30',
      dataBR: (d) => d || '',
      brl: (v) => `R$ ${Number(v || 0).toFixed(2)}`,
      brlCurto: (v) => `R$ ${Number(v || 0).toFixed(0)}`,
      esc: (s) => String(s ?? ''),
      ico: () => '<i></i>',
      render: () => {},
      salvar: () => {},
      torrar: () => {},
      confirm: () => true,
      pedirConfirmacao: (_k, _m, fn) => fn(),
      document: {
        querySelectorAll: () => [],
        getElementById: () => null
      }
    });
    ctx.window = ctx;
    ctx.globalThis = ctx;

    loadFrontendModule(ctx, 'js/vendas.js');
    loadFrontendModule(ctx, 'js/modules/vendas_lote_acoes.js');
    loadFrontendModule(ctx, 'js/compras.js');
    loadFrontendModule(ctx, 'js/modules/cadastros_contatos_unificados.js');
    loadFrontendModule(ctx, 'js/modules/estoque_catalogo_ui.js');

    const htmlVendas = ctx.viewVendas();
    assert.equal(ctx.S.vendas.length, 0, 'viewVendas não pode recriar v101/v102/v103 quando vazio');
    assert.ok(htmlVendas.includes('Nenhuma venda encontrada'));

    ctx.viewCompras();
    assert.equal(ctx.S.compras.length, 0, 'viewCompras não pode recriar c201/c202/c203 quando vazio');

    ctx.viewContatosUnificados('clientes');
    assert.equal(ctx.S.clientes.length, 0, 'viewContatosUnificados não pode recriar cli1..cli3');
    assert.equal(ctx.S.fornecedores.length, 0, 'viewContatosUnificados não pode recriar for1..for3');
    assert.equal(ctx.S.transportadores.length, 0, 'viewContatosUnificados não pode recriar tra1..tra2');

    ctx.viewEstoque();
    assert.equal(ctx.S.pecas.length, 0, 'viewEstoque não pode recriar p1..p7');
    assert.equal(ctx.S.servicos.length, 0, 'viewEstoque não pode recriar srv1..srv5');
  });

  await t.test('2. Excluir as 3 vendas (individual e em lote) chama salvar() sem ReferenceError e não reaparece após render()', () => {
    let salvamentos = 0;
    const checkboxes = [{ value: 'v101' }, { value: 'v102' }, { value: 'v103' }];
    const ctx = vm.createContext({
      console,
      S: {
        vendas: [
          { id: 'v101', codigo: 'V-101', total: 100, data: '2026-11-30' },
          { id: 'v102', codigo: 'V-102', total: 200, data: '2026-11-30' },
          { id: 'v103', codigo: 'V-103', total: 300, data: '2026-11-30' }
        ],
        devolucoes: [],
        ui: {}
      },
      hoje: () => '2026-11-30',
      dataBR: (d) => d || '',
      brl: (v) => `R$ ${Number(v || 0).toFixed(2)}`,
      brlCurto: (v) => `R$ ${Number(v || 0).toFixed(0)}`,
      esc: (s) => String(s ?? ''),
      ico: () => '',
      salvar: () => { salvamentos++; },
      torrar: () => {},
      confirm: () => true,
      pedirConfirmacao: (_k, _m, fn) => fn(),
      document: {
        querySelectorAll: (sel) => (sel === '.chk-venda:checked' ? checkboxes : []),
        getElementById: () => null
      }
    });
    ctx.window = ctx;
    ctx.globalThis = ctx;
    ctx.render = () => { ctx.viewVendas(); };

    loadFrontendModule(ctx, 'js/vendas.js');
    loadFrontendModule(ctx, 'js/modules/vendas_lote_acoes.js');

    // Exclusão em lote das 3 vendas
    assert.doesNotThrow(() => ctx.acaoEmLoteVendas('excluir'));
    assert.equal(salvamentos, 1, 'acaoEmLoteVendas("excluir") deve chamar salvar()');
    assert.equal(ctx.S.vendas.length, 0, 'As 3 vendas devem permanecer excluídas após render()');

    // Testa também exclusão individual sequencial de 3 vendas
    ctx.S.vendas = [
      { id: 'a1', codigo: 'V-1', total: 10 },
      { id: 'a2', codigo: 'V-2', total: 20 },
      { id: 'a3', codigo: 'V-3', total: 30 }
    ];
    ctx.excluirVenda('a1');
    ctx.excluirVenda('a2');
    ctx.excluirVenda('a3');
    assert.equal(salvamentos, 4);
    assert.equal(ctx.S.vendas.length, 0, 'Todas as vendas individuais devem permanecer excluídas após render()');
  });

  await t.test('3. demoDataService.zerarBaseOperacional limpa todas as coleções operacionais e zera saldos mantendo cfg/usuarios', () => {
    const state = {
      cfg: { empresa: 'Auto Molas Real' },
      usuarios: [{ id: 'u1', username: 'admin' }],
      subscription: { status: 'active' },
      os: [{ id: 'os1' }],
      vendas: [{ id: 'v101' }, { id: 'v102' }, { id: 'v103' }],
      devolucoes: [{ id: 'd1' }],
      compras: [{ id: 'c201' }],
      clientes: [{ id: 'cli1' }],
      veiculos: [{ id: 'vei1' }],
      pecas: [{ id: 'p1' }],
      servicos: [{ id: 's1' }],
      fornecedores: [{ id: 'f1' }],
      transportadores: [{ id: 't1' }],
      suppliers: [{ id: 'sup1' }],
      contas: [{ id: 'cnt1' }],
      contasReceber: [{ id: 'cr1' }],
      contasPagar: [{ id: 'cp1' }],
      movimentos: [{ id: 'm1' }],
      lancamentosCaixa: [{ id: 'lc1' }],
      extrato: [{ id: 'e1' }],
      borderos: [{ id: 'b1' }],
      caixa: { saldo: 5000, entradas: 6000, saidas: 1000, aberto: true },
      financeiro: { faturamentoTotal: 5000, custosTotal: 1000, margemOperacional: 4000 }
    };

    const res = demoDataService.zerarBaseOperacional({ tenantId: 'oficina_real', state });
    assert.equal(res.ok, true);
    assert.equal(res.sucesso, true);

    for (const col of [
      'os', 'vendas', 'devolucoes', 'compras', 'clientes', 'veiculos', 'pecas', 'servicos',
      'fornecedores', 'transportadores', 'suppliers', 'contas', 'contasReceber', 'contasPagar',
      'movimentos', 'lancamentosCaixa', 'extrato', 'borderos'
    ]) {
      assert.equal(state[col].length, 0, `Coleção ${col} deve estar vazia após zerarBaseOperacional`);
    }

    assert.equal(state.caixa.saldo, 0);
    assert.equal(state.financeiro.faturamentoTotal, 0);
    assert.equal(state.cfg.empresa, 'Auto Molas Real');
    assert.equal(state.usuarios.length, 1);
    assert.equal(state.subscription.status, 'active');
  });

  await t.test('4. E2E HTTP: exclusão de vendas e POST /api/onboarding/zerar-base persistem no SQLite e sobrevivem ao GET /api/estado', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'patio-wipe-e2e-'));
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
        DB_PATH: path.join(tempDir, 'wipe.db'),
        UPLOAD_DIR: path.join(tempDir, 'uploads'),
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

      const signup = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: 'Gestor Teste',
          empresa: 'Oficina Teste Real',
          whatsapp: '62999990000',
          email: 'gestor_wipe@oficina.com.br',
          senha: 'SenhaForte#Wipe2026',
          aceitouTermos: true
        })
      });
      assert.equal(signup.status, 201);
      const { token } = await signup.json();
      const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

      const estado1 = await (await fetch(`${baseUrl}/api/estado`, { headers: authHeaders })).json();
      estado1.vendas = [
        { id: 'v101', codigo: 'V-101', total: 4850 },
        { id: 'v102', codigo: 'V-102', total: 3200 },
        { id: 'v103', codigo: 'V-103', total: 5400 }
      ];
      estado1.compras = [{ id: 'c201', codigo: 'C-201', total: 12450 }];
      estado1.fornecedores = [{ id: 'for1', nome: 'Fornecedor Teste' }];
      estado1.contas = [{ id: 'cnt1', tipo: 'receber', valor: 500 }];

      const post1 = await fetch(`${baseUrl}/api/estado`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(estado1)
      });
      assert.equal(post1.status, 200);
      const post1Json = await post1.json();

      // Exclui as 3 vendas e salva no servidor
      const estadoSemVendas = { ...post1Json.state, vendas: [] };
      const post2 = await fetch(`${baseUrl}/api/estado`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(estadoSemVendas)
      });
      assert.equal(post2.status, 200);

      const aposExclusao = await (await fetch(`${baseUrl}/api/estado`, { headers: authHeaders })).json();
      assert.equal((aposExclusao.vendas || []).length, 0, 'Vendas excluídas não podem reaparecer no servidor');
      assert.equal((aposExclusao.compras || []).length, 1, 'Demais dados preservados antes do zeramento');

      // Agora zera toda a base operacional via endpoint
      const zerarRes = await fetch(`${baseUrl}/api/onboarding/zerar-base`, {
        method: 'POST',
        headers: authHeaders
      });
      assert.equal(zerarRes.status, 200);
      const zerarJson = await zerarRes.json();
      assert.equal(zerarJson.ok, true);

      const estadoZerado = await (await fetch(`${baseUrl}/api/estado`, { headers: authHeaders })).json();
      assert.equal((estadoZerado.vendas || []).length, 0);
      assert.equal((estadoZerado.compras || []).length, 0);
      assert.equal((estadoZerado.fornecedores || []).length, 0);
      assert.equal((estadoZerado.contas || []).length, 0);
      assert.equal(estadoZerado.cfg.empresa, 'Oficina Teste Real', 'Configuração da empresa preservada');
    } finally {
      try { child.kill('SIGINT'); } catch (_) {}
      await new Promise(r => setTimeout(r, 200));
      try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
    }
  });
});
