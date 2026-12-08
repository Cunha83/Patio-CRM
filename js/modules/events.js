/**
 * Módulo Orquestrador e Roteador DOM: events.js
 * TorqOS — Roteamento Centralizado de Eventos (Click, Input, Change, Keydown)
 * Arquitetura Modular (< 350 linhas).
 */

function aplicarRascunhoGenerico(a, el, isChange) {
  if (a === 'rp') {
    S.ui.rascPeca = S.ui.rascPeca || {};
    S.ui.rascPeca[el.dataset.c] = el.value;
    return true;
  }
  if (a === 'rmv') {
    S.ui.rascMov = S.ui.rascMov || {};
    S.ui.rascMov[el.dataset.c] = el.value;
    if (isChange && el.dataset.c === 'tipo' && typeof renderFolha === 'function') renderFolha();
    return true;
  }
  if (a === 'rct') {
    S.ui.rascConta = S.ui.rascConta || {};
    S.ui.rascConta[el.dataset.c] = el.value;
    return true;
  }
  if (a === 'rasc-fat') {
    S.ui.rascFaturar = S.ui.rascFaturar || {};
    S.ui.rascFaturar[el.dataset.c] = el.value;
    return true;
  }
  if (a === 'busca-picker') {
    S.ui.busca = el.value;
    if (typeof renderFolha === 'function') renderFolha();
    return true;
  }
  if (a === 'camp') {
    S.ui.camp = S.ui.camp || {};
    S.ui.camp[el.dataset.c] = el.value;
    if (isChange && el.dataset.c === 'seg' && typeof render === 'function') render();
    return true;
  }
  if (a === 'regra') {
    const r = (S.zap && S.zap.regua ? S.zap.regua : []).find(x => String(x.id) === String(el.dataset.i));
    if (r) {
      r[el.dataset.c] = el.dataset.c === 'quando' ? (+el.value || 0) : el.value;
      if (isChange && typeof salvar === 'function') salvar();
    }
    return true;
  }
  if (a === 'api-cfg') {
    S.zap = S.zap || {};
    S.zap.api = S.zap.api || {};
    S.zap.api[el.dataset.c] = el.value;
    if (isChange && typeof salvar === 'function') salvar();
    return true;
  }
  return false;
}

function tratarBridgeBootstrapDOM(e) {
  const dismissBtn = e.target.closest && e.target.closest('[data-bs-dismiss="modal"]');
  if (dismissBtn) {
    const modal = dismissBtn.closest('.modal');
    if (modal) {
      modal.classList.remove('show', 'd-block');
      modal.style.display = 'none';
    } else if (typeof fecharModalGenerico === 'function') {
      fecharModalGenerico();
    }
    return true;
  }

  const tabLink = e.target.closest && e.target.closest('[data-bs-toggle="tab"]');
  if (tabLink) {
    e.preventDefault();
    const sel = tabLink.getAttribute('href') || tabLink.getAttribute('data-bs-target') || '';
    const navTabs = tabLink.closest('.nav-tabs');
    if (navTabs) {
      navTabs.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      tabLink.classList.add('active');
    }
    if (sel.startsWith('#')) {
      const targetPane = document.getElementById(sel.slice(1));
      const parentContent = targetPane && targetPane.closest('.tab-content');
      if (parentContent) {
        parentContent.querySelectorAll(':scope > .tab-pane').forEach(p => p.classList.remove('show', 'active'));
      }
      if (targetPane) targetPane.classList.add('show', 'active');
    }
    return true;
  }
  return false;
}

function tratarAcoesUiAvulsas(a, b) {
  if (a === 'fechar-modal-generico-btn') {
    const modal = b.closest && b.closest('.modal');
    if (modal) {
      modal.classList.remove('show', 'd-block');
      modal.style.display = 'none';
    } else if (typeof fecharModalGenerico === 'function') {
      fecharModalGenerico();
    }
    return true;
  }
  if (a === 'filtro-patio') {
    S.ui.filtro = b.dataset.filtro || b.dataset.f || 'todos';
    if (typeof render === 'function') render();
    return true;
  }
  if (a === 'ver-rentabilidade-detalhe') {
    S.ui.view = 'financeiro';
    S.ui.abaFin = 'dre';
    if (typeof render === 'function') render();
    return true;
  }
  if (a === 'abrir-modal-despacho-inteligente') {
    const boxId = (b.dataset && b.dataset.boxId) || '';
    const osId = (b.dataset && b.dataset.osId) || '';
    const mecs = (typeof S !== 'undefined' && Array.isArray(S.mecanicos)) ? S.mecanicos : [];
    const fnEsc = typeof esc === 'function' ? esc : (x => String(x || ''));
    const tabelaHtml = mecs.length === 0
      ? '<div class="alert alert-warning">Nenhum mecânico cadastrado em Cadastros &gt; Colaboradores.</div>'
      : `<div class="tabela-responsiva"><table class="tabela-densa"><thead><tr><th>Mecânico</th><th>Função / Especialidade</th><th style="text-align:center">Ação</th></tr></thead><tbody>${mecs.map(m => `<tr><td><b>${fnEsc(m.nome)}</b></td><td>${fnEsc(m.funcao || m.cargo || 'Mecânico')}</td><td style="text-align:center"><button type="button" class="btn btn-primario btn-pequeno" onclick="fecharModalGenerico();if(typeof executarDespachoInteligenteAction==='function')executarDespachoInteligenteAction('${fnEsc(m.id)}','${fnEsc(boxId)}','${fnEsc(osId)}')">Despachar</button></td></tr>`).join('')}</tbody></table></div>`;
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({
        titulo: `Despacho Inteligente — Box ${boxId || 'Selecionado'}`,
        status: 'info',
        statusLabel: 'Alocação por Especialidade',
        mensagem: osId ? `Selecione o mecânico para assumir a OS vinculada ao box:` : 'Nenhuma OS vinculada a este box no momento; selecione um mecânico para pré-alocação:',
        tabelaHtml
      });
    }
    return true;
  }
  return false;
}

// 1. ROTEAMENTO DE CLIQUES
document.addEventListener('click', e => {
  if (tratarBridgeBootstrapDOM(e)) return;
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (tratarAcoesUiAvulsas(a, b)) return;
  const o = typeof OSatual === 'function' ? OSatual() : null;

  if (typeof tratarEventosPatioOS === 'function' && tratarEventosPatioOS(a, b, e, o)) return;
  if (typeof tratarEventosPatioBoxes === 'function' && tratarEventosPatioBoxes(a, b, e, o)) return;
  if (typeof tratarEventosEstoqueCompras === 'function' && tratarEventosEstoqueCompras(a, b, e, o)) return;
  if (typeof tratarEventosFinanceiroCaixa === 'function' && tratarEventosFinanceiroCaixa(a, b, e, o)) return;
  if (typeof tratarEventosFinanceiroBordero === 'function' && tratarEventosFinanceiroBordero(a, b, e, o)) return;
  if (typeof tratarEventosWhatsAppVoz === 'function' && tratarEventosWhatsAppVoz(a, b, e, o)) return;
  if (typeof tratarEventosCadastros === 'function' && tratarEventosCadastros(a, b, e, o)) return;
  if (typeof tratarEventosSistemaConfig === 'function' && tratarEventosSistemaConfig(a, b, e, o)) return;
});

// 2. ROTEAMENTO DE INPUTS REATIVOS
document.addEventListener('input', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, o = typeof OSatual === 'function' ? OSatual() : null;
  if (aplicarRascunhoGenerico(a, el, false)) return;
  const deb = typeof debounceSearch === 'function' ? debounceSearch : (fn => fn());

  if (a === 'busca') { S.ui.busca = el.value; renderFolha(); }
  if (a === 'busca-placa') { deb(() => { S.ui.buscaPlaca = el.value; render(); }); }
  if (a === 'busca-os') { deb(() => { S.ui.buscaOS = el.value; render(); }); }
  if (a === 'busca-cli') { deb(() => { S.ui.buscaCli = el.value; render(); }); }
  if (a === 'busca-peca') { deb(() => { S.ui.buscaPeca = el.value; render(); }); }
  if (a === 'busca-fin') { deb(() => { S.ui.buscaFin = el.value; render(); }); }
  if (a === 'busca-zap') { deb(() => { S.ui.buscaZap = el.value; render(); }); }
  if (a === 'busca-historico') { deb(() => { S.ui.buscaHistorico = el.value; render(); }); }
  if (a === 'busca-vendas') { deb(() => { S.ui.buscaVendas = el.value; render(); }); }
  if (a === 'rasc') { S.ui.rascunho = S.ui.rascunho || {}; S.ui.rascunho[el.dataset.c] = el.value; }
  if (a === 'rasc-v' || a === 'rasc-vei') { S.ui.rascVeiculo = S.ui.rascVeiculo || {}; S.ui.rascVeiculo[el.dataset.c] = el.value; }
  if (a === 'rasc-p') { S.ui.rascPeca = S.ui.rascPeca || {}; S.ui.rascPeca[el.dataset.c] = el.value; }
  if (a === 'rasc-c') { S.ui.rascCad = S.ui.rascCad || {}; S.ui.rascCad[el.dataset.c] = el.value; }
  if (a === 'camp-txt') { S.ui.camp = S.ui.camp || {}; S.ui.camp.texto = el.value; render(); }
  if (a === 'camp-nome') { S.ui.camp = S.ui.camp || {}; S.ui.camp.nome = el.value; }
  if (a === 'camp-seg') { S.ui.camp = S.ui.camp || {}; S.ui.camp.seg = el.value; render(); }
  if (a === 'regra-txt') { const r = (S.zap.regua || []).find(x => x.id === el.dataset.i); if (r) { r.texto = el.value; salvar(); } }
  if (a === 'regra-quando') { const r = (S.zap.regua || []).find(x => x.id === el.dataset.i); if (r) { r.quando = +el.value; salvar(); } }
  if (a === 'campo-os' && o) { o[el.dataset.c] = el.value; salvar(); }
  if (a === 'desc-os' && o) { o.desc = Math.max(0, +el.value || 0); salvar(); renderFolha(); }
  if (a === 'km-os' && o) { o.km = Math.max(0, +el.value || 0); salvar(); }
  if (a === 'val-item' && o) { const item = (o[el.dataset.t] || []).find(x => x.id === el.dataset.i); if (item) { item.valor = Math.max(0, +el.value || 0); salvar(); } }
  if (a === 'campo-peca') { const p = typeof P === 'function' ? P(S.ui.pecaAberta) : null; if (p) { p[el.dataset.c] = el.dataset.tipo === 'number' ? (+el.value || 0) : el.value; salvar(); } }
});

// 3. ROTEAMENTO DE MUTAÇÕES CHANGE
document.addEventListener('change', e => {
  if (e.target && (e.target.id === 'cfg-input-logo' || e.target.id === 'cfg-input-institucional')) {
    if (typeof tratarChangeSistemaConfig === 'function' && tratarChangeSistemaConfig('', e.target, e, null)) return;
  }

  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act;
  if (aplicarRascunhoGenerico(a, el, true)) return;
  const o = typeof OSatual === 'function' ? OSatual() : null;

  if (typeof tratarChangePatioOS === 'function' && tratarChangePatioOS(a, el, e, o)) return;
  if (typeof tratarChangePatioBoxes === 'function' && tratarChangePatioBoxes(a, el, e, o)) return;
  if (typeof tratarChangeEstoqueCompras === 'function' && tratarChangeEstoqueCompras(a, el, e, o)) return;
  if (typeof tratarChangeFinanceiroCaixa === 'function' && tratarChangeFinanceiroCaixa(a, el, e, o)) return;
  if (typeof tratarChangeFinanceiroBordero === 'function' && tratarChangeFinanceiroBordero(a, el, e, o)) return;
  if (typeof tratarChangeWhatsAppVoz === 'function' && tratarChangeWhatsAppVoz(a, el, e, o)) return;
  if (typeof tratarChangeSistemaConfig === 'function' && tratarChangeSistemaConfig(a, el, e, o)) return;
});

// 4. ATALHOS GLOBAIS E FECHAMENTO
document.getElementById('vidro')?.addEventListener('click', fecharFolha);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && typeof folhaAtual !== 'undefined' && folhaAtual) fecharFolha();
  if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset && e.target.dataset.act) {
    e.preventDefault();
    e.target.click();
  }
  if (e.target && (e.target.type === 'number' || e.target.classList.contains('num')) && (e.key === '-' || e.key === 'Subtract')) {
    e.preventDefault();
  }
});

// 5. EXPORTAÇÕES PÚBLICAS
(function (global) {
  'use strict';
  const exportsEvents = ['pedirConfirmacao', 'copiar', 'caiuNoTextarea', 'textoOrcamento', 'debounceSearch', 'lerArquivosXML'];
  exportsEvents.forEach(fn => {
    if (typeof global[fn] === 'function') {
      if (typeof window !== 'undefined') window[fn] = global[fn];
      if (typeof globalThis !== 'undefined') globalThis[fn] = global[fn];
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
