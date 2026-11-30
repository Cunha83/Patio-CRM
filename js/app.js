/**
 * Módulo Orquestrador e Controller Principal: app.js
 * Pátio-CRM — Controller Principal da Aplicação SPA
 * Arquitetura Modular (< 220 linhas).
 *
 * Submódulos especializados em js/modules/:
 * - app_modals_sheets.js: modais genéricos, folhas laterais e notificações
 * - app_sync_auth.js: sincronização contínua com backend e autenticação de sessão
 * - app_onboarding_tour.js: configurações da oficina, tour guiado e gráficos do painel
 */

function navegarPara(v) {
  if (!v) return;
  if (!S.ui) S.ui = {};
  S.ui.view = v;
  if (typeof fecharFolha === 'function') fecharFolha();
  const renderFn = (typeof globalThis !== 'undefined' && typeof globalThis.render === 'function')
    ? globalThis.render
    : (typeof window !== 'undefined' && typeof window.render === 'function' ? window.render : render);
  if (typeof renderFn === 'function') renderFn();
}

function render() {
  if (typeof renderNav === 'function') renderNav();
  const v = (S && S.ui && S.ui.view) || 'patio';
  let conteudo = '';

  if (v === 'operacao') conteudo = typeof viewDashboardOperacional === 'function' ? `<div id="view-conteudo">${viewDashboardOperacional()}</div>` : '<div class="card card-p">Carregando painel operacional...</div>';
  else if (v === 'patio') conteudo = typeof viewPatio === 'function' ? viewPatio() : '';
  else if (v === 'painel') conteudo = typeof viewPainelInicial === 'function' ? viewPainelInicial() : '';
  else if (v === 'estoque') conteudo = typeof viewEstoque === 'function' ? viewEstoque() : '';
  else if (v === 'vendas') conteudo = typeof viewVendas === 'function' ? viewVendas() : '<div class="card card-p">Carregando vendas...</div>';
  else if (v === 'compras') conteudo = typeof viewCompras === 'function' ? viewCompras() : '<div class="card card-p">Carregando compras...</div>';
  else if (v === 'financeiro') conteudo = typeof viewFinanceiro === 'function' ? viewFinanceiro() : '';
  else if (v === 'fiscal') conteudo = typeof viewCentralFiscal === 'function' ? viewCentralFiscal() : (typeof viewFiscal === 'function' ? viewFiscal() : '<div class="card card-p">Módulo fiscal</div>');
  else if (v === 'mensagens') conteudo = typeof viewMensagens === 'function' ? viewMensagens() : '';
  else if (v === 'cadastros') conteudo = typeof viewCadastros === 'function' ? viewCadastros() : '';
  else if (v === 'relatorios') conteudo = typeof viewRelatorios === 'function' ? viewRelatorios() : '';
  else if (v === 'configuracoes') conteudo = typeof viewConfiguracoes === 'function' ? viewConfiguracoes() : '';

  if (typeof document !== 'undefined') {
    const appEl = document.getElementById('app');
    if (appEl) {
      let focoSel = null;
      let selStart = null;
      let selEnd = null;
      const ae = document.activeElement;
      if (ae && typeof appEl.contains === 'function' && appEl.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        if (ae.id) focoSel = '#' + ae.id;
        else if (ae.dataset && ae.dataset.act) focoSel = `[data-act="${ae.dataset.act}"]`;
        else if (ae.classList && ae.classList.contains('monday-search-input')) focoSel = '.monday-search-input';
        if (typeof ae.selectionStart === 'number') {
          selStart = ae.selectionStart;
          selEnd = ae.selectionEnd;
        }
      }
      const topo = typeof renderTopo === 'function' ? renderTopo() : '';
      const banner = typeof renderOnboardingBanner === 'function' ? renderOnboardingBanner() : '';
      appEl.innerHTML = topo + `<main id="main-content" class="wrap">${banner}${conteudo}</main>`;
      if (focoSel && typeof appEl.querySelector === 'function') {
        const novoInput = appEl.querySelector(focoSel);
        if (novoInput && typeof novoInput.focus === 'function') {
          try { novoInput.focus({ preventScroll: true }); } catch (_) { /* noop */ }
          if (selStart !== null && typeof novoInput.setSelectionRange === 'function') {
            try { novoInput.setSelectionRange(selStart, selEnd); } catch (_) { /* noop */ }
          }
        }
      }
    }
  }

  if (v === 'operacao') {
    if (typeof carregarPainelOperacional === 'function' && typeof window !== 'undefined' && !window._painel && !window._painelCarregando && !window._painelErro) {
      setTimeout(() => carregarPainelOperacional({ silencioso: false }), 20);
    } else if (typeof inicializarGraficosOperacionais === 'function' && typeof window !== 'undefined' && window._painel) {
      setTimeout(() => inicializarGraficosOperacionais(window._painel), 60);
    }
  }
  if (v === 'painel' && typeof renderGraficosPainel === 'function') {
    setTimeout(renderGraficosPainel, 100);
  }
  if (v === 'financeiro' && (!S.ui.abaFin || S.ui.abaFin === 'dashboard') && typeof renderGraficosFinanceiro === 'function') {
    setTimeout(renderGraficosFinanceiro, 60);
  }
  if (v === 'configuracoes' && typeof popularSelectVozesModal === 'function') {
    setTimeout(() => popularSelectVozesModal('cfg-ass-voz-inline'), 60);
  }
}

function viewPainelInicial() {
  const dH = hoje();
  const rec = emAberto('receber');
  const pag = emAberto('pagar');

  const recHoje = rec.filter(c => c.venc === dH);
  const pagHoje = pag.filter(c => c.venc === dH);
  const recSemana = rec.filter(c => { const diff = diasEntre(dH, c.venc); return diff >= 0 && diff <= 7; });
  const pagSemana = pag.filter(c => { const diff = diasEntre(dH, c.venc); return diff >= 0 && diff <= 7; });

  const totalRecHoje = soma(recHoje, c => c.valor);
  const totalPagHoje = soma(pagHoje, c => c.valor);
  const totalRecSemana = soma(recSemana, c => c.valor);
  const totalPagSemana = soma(pagSemana, c => c.valor);

  const recAtrasados = rec.filter(c => diasEntre(dH, c.venc) < 0);
  const pagAtrasados = pag.filter(c => diasEntre(dH, c.venc) < 0);
  const osOrcamento = (S.os || []).filter(o => o.st === 'diagnostico' || o.st === 'fila' || !o.st);
  const conciliacoesPendentes = (S.extrato || []).filter(e => !e.conciliado).length;

  const totalVendasDiretas = (S.vendas || []).reduce((acc, v) => acc + (Number(v.total) || 0), 0);
  const totalOSFaturadas = (S.os || []).filter(o => o.st === 'finalizada').reduce((acc, o) => acc + totOS(o), 0);
  const receitaBruta = totalVendasDiretas + totalOSFaturadas;
  const custosPecas = (S.compras || []).reduce((acc, c) => acc + (Number(c.total) || 0), 0);
  const despesasOperacionais = soma(pag.filter(c => c.st === 'paga'), c => c.valor);
  const lucroLiquido = receitaBruta - custosPecas - despesasOperacionais;

  return `
  <div class="grid-4" style="margin-bottom:18px">
    <div class="card card-p" style="border:1px solid var(--verde-borda);background:var(--bg-surface)">
      <div class="entre" style="margin-bottom:6px"><span class="mini" style="font-weight:700;color:var(--verde-texto);text-transform:uppercase">Contas a Receber Hoje</span>${ico('grana', 16)}</div>
      <div style="font-size:24px;font-weight:800;color:var(--verde-texto);font-family:var(--mono);font-variant-numeric:tabular-nums">${brl(totalRecHoje)}</div>
      <div class="entre" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--aco-150)"><span class="mini">${recHoje.length} título(s) hoje</span><button type="button" class="btn-link" onclick="S.ui.view='financeiro';S.ui.abaFin='receber';render()" style="color:var(--verde-texto);font-size:11.5px">Mais detalhes »</button></div>
    </div>
    <div class="card card-p" style="border:1px solid var(--tijolo-borda);background:var(--bg-surface)">
      <div class="entre" style="margin-bottom:6px"><span class="mini" style="font-weight:700;color:var(--tijolo-texto);text-transform:uppercase">Contas a Pagar Hoje</span>${ico('cartao', 16)}</div>
      <div style="font-size:24px;font-weight:800;color:var(--tijolo-texto);font-family:var(--mono);font-variant-numeric:tabular-nums">${brl(totalPagHoje)}</div>
      <div class="entre" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--aco-150)"><span class="mini">${pagHoje.length} compromisso(s)</span><button type="button" class="btn-link" onclick="S.ui.view='financeiro';S.ui.abaFin='pagar';render()" style="color:var(--tijolo-texto);font-size:11.5px">Mais detalhes »</button></div>
    </div>
    <div class="card card-p" style="border:1px solid var(--verde-borda);background:var(--bg-surface)">
      <div class="entre" style="margin-bottom:6px"><span class="mini" style="font-weight:700;color:var(--verde-texto);text-transform:uppercase">A Receber na Semana</span>${ico('doc', 16)}</div>
      <div style="font-size:24px;font-weight:800;color:var(--verde-texto);font-family:var(--mono);font-variant-numeric:tabular-nums">${brl(totalRecSemana)}</div>
      <div class="entre" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--aco-150)"><span class="mini">${recSemana.length} título(s)</span><button type="button" class="btn-link" onclick="S.ui.view='financeiro';S.ui.abaFin='receber';render()" style="color:var(--verde-texto);font-size:11.5px">Mais detalhes »</button></div>
    </div>
    <div class="card card-p" style="border:1px solid var(--tijolo-borda);background:var(--bg-surface)">
      <div class="entre" style="margin-bottom:6px"><span class="mini" style="font-weight:700;color:var(--tijolo-texto);text-transform:uppercase">A Pagar na Semana</span>${ico('caixa', 16)}</div>
      <div style="font-size:24px;font-weight:800;color:var(--tijolo-texto);font-family:var(--mono);font-variant-numeric:tabular-nums">${brl(totalPagSemana)}</div>
      <div class="entre" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--aco-150)"><span class="mini">${pagSemana.length} título(s)</span><button type="button" class="btn-link" onclick="S.ui.view='financeiro';S.ui.abaFin='pagar';render()" style="color:var(--tijolo-texto);font-size:11.5px">Mais detalhes »</button></div>
    </div>
  </div>

  <div class="grid-2" style="gap:16px;margin-bottom:18px">
    <div style="display:flex;flex-direction:column;gap:14px">
      <div class="card card-p">
        <div class="entre" style="margin-bottom:12px;border-bottom:1px solid var(--borda-suave);padding-bottom:8px">
          <div style="font-weight:700;font-size:14px;display:flex;align-items:center;gap:6px">${ico('alerta', 16)}<span>Quadro de Avisos & Pendências</span></div>
          <span class="badge-vivid badge-alerta">${recAtrasados.length + pagAtrasados.length + osOrcamento.length} itens</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:var(--azul-fraco);border-radius:6px;border:1px solid var(--azul-borda)">
            <div><div style="font-weight:600;font-size:13px;color:var(--aco-900)">Conciliações Bancárias / Pix Pendentes</div><div class="mini" style="color:var(--azul-texto)">${conciliacoesPendentes} item(ns) a conferir</div></div>
            <button type="button" class="btn-link" onclick="S.ui.view='financeiro';S.ui.abaFin='extrato';render()" style="color:var(--azul-texto);font-size:12px">Detalhar</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:var(--tijolo-fraco);border-radius:6px;border:1px solid var(--tijolo-borda)">
            <div><div style="font-weight:600;font-size:13px;color:var(--aco-900)">Contas a Receber Atrasadas</div><div class="mini" style="color:var(--tijolo-texto);font-weight:600">${recAtrasados.length} clientes</div></div>
            <button type="button" class="btn-link" onclick="S.ui.view='financeiro';S.ui.abaFin='receber';render()" style="color:var(--tijolo-texto);font-size:12px">Detalhar</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:var(--verde-fraco);border-radius:6px;border:1px solid var(--verde-borda)">
            <div><div style="font-weight:600;font-size:13px;color:var(--aco-900)">OSs em Orçamento no Pátio</div><div class="mini" style="color:var(--verde-texto)">${osOrcamento.length} veículo(s)</div></div>
            <button type="button" class="btn-link" onclick="S.ui.view='patio';render()" style="color:var(--verde-texto);font-size:12px">Detalhar</button>
          </div>
        </div>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:14px">
      <div class="card card-p">
        <div class="entre" style="margin-bottom:10px">
          <div><div style="font-weight:700;font-size:15px">Vendas por Categoria</div><div class="mini" style="color:#64748b">Distribuição de receita da oficina</div></div>
        </div>
        <div style="height:210px;position:relative"><canvas id="grafico-vendas-categoria"></canvas></div>
      </div>
      <div class="card card-p" style="background:#fff;border:1px solid var(--borda-forte)">
        <div class="entre" style="margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:8px">
          <div style="font-weight:700;font-size:14px">Resultado Consolidado</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div style="background:#f8fafc;padding:8px 12px;border-radius:6px;border:1px solid #e2e8f0"><div class="mini">Receita Bruta</div><div style="font-size:16px;font-weight:700;color:#10b981;font-family:var(--mono)">${brl(receitaBruta)}</div></div>
          <div style="background:#f8fafc;padding:8px 12px;border-radius:6px;border:1px solid #e2e8f0"><div class="mini">Lucro Líquido Real</div><div style="font-size:16px;font-weight:800;color:${lucroLiquido >= 0 ? '#10b981' : '#ef4444'};font-family:var(--mono)">${brl(lucroLiquido)}</div></div>
        </div>
      </div>
    </div>
  </div>`;
}

async function boot() {
  const salvo = await armazem.ler();
  S = salvo && Array.isArray(salvo.os)
    ? salvo
    : (typeof estadoVazioInicial === 'function' ? estadoVazioInicial() : sementes());
  if (S.cfg && typeof normalizarPlanoDeContas === 'function') {
    S.cfg.planoDeContas = normalizarPlanoDeContas(S.cfg.planoDeContas);
  }

  S.ui = Object.assign({
    view: 'patio',
    filtro: 'todos',
    perfilAtivo: 'todos',
    abaFin: 'dashboard',
    abaOS: 'servicos',
    abaCad: 'hub',
    abaZap: 'cobranca'
  }, S.ui || {});

  if (typeof verificarAutenticacaoAtiva === 'function') {
    await verificarAutenticacaoAtiva();
  }

  render();

  if (typeof iniciarPollingSincronizacao === 'function') {
    iniciarPollingSincronizacao(5000);
  }
}
if (typeof window !== 'undefined') {
  boot();
}

// Exportações explícitas para o ecossistema SPA e testes Node VM
(function (global) {
  'use strict';
  const funcoesLocais = { boot, render, navegarPara, viewPainelInicial };
  Object.assign(global, funcoesLocais);
  if (typeof window !== 'undefined') Object.assign(window, funcoesLocais);
  if (typeof globalThis !== 'undefined') Object.assign(globalThis, funcoesLocais);

  const funcoesApp = [
    'boot', 'render', 'navegarPara', 'viewPainelInicial', 'blocoTitulosPainel', 'renderGraficosPainel',
    'viewConfiguracoes', 'abrirFolha', 'renderFolha', 'voltarFolha', 'fecharFolha', 'abrirModalGenerico', 'fecharModalGenerico'
  ];
  funcoesApp.forEach((nome) => {
    if (typeof global[nome] === 'function') {
      if (typeof window !== 'undefined') window[nome] = global[nome];
      if (typeof globalThis !== 'undefined') globalThis[nome] = global[nome];
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
