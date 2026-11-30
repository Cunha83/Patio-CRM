/**
 * Módulo: ui_feedback_modal.js
 * Pátio-CRM — Telas de Retorno Diagnóstico, Navegador de Período e Ações de Toolbar
 * Arquitetura Modular (< 350 linhas).
 */

(function (global) {
  'use strict';

  const MESES_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  function _esc(v) {
    if (typeof esc === 'function') return esc(v);
    return String(v == null ? '' : v).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  function obterDiagnosticoIntegracoes() {
    const cfg = (typeof S !== 'undefined' && S && S.cfg) ? S.cfg : {};
    const emp = (cfg.empresa && typeof cfg.empresa === 'object' ? cfg.empresa : null) ||
      (typeof S !== 'undefined' && S && (S.empresa || (S.config && S.config.empresa) || S.emitente)) || {};
    const cnpjLimpo = String(emp.cnpj || emp.doc || cfg.cnpj || '').replace(/\D/g, '');
    const intg = cfg.integracoes || {};
    const cofre = cfg.fiscalCofre || {};
    const zapApi = (typeof S !== 'undefined' && S && S.zap && S.zap.api) || {};

    return {
      cnpjValido: cnpjLimpo.length === 14,
      cnpj: cnpjLimpo,
      certificadoA1: Boolean(cofre.hasCertA1 || cfg.certificadoA1Nome || cfg.certificadoA1Arquivo),
      certificadoNome: cfg.certificadoA1Nome || '',
      provedorFiscal: Boolean(cofre.hasProviderToken || (intg.fiscal && intg.fiscal.apiKey) || cfg.provedorFiscalToken),
      apiPlacas: Boolean(intg.placas && intg.placas.apiKey),
      serasa: Boolean(intg.serasa && intg.serasa.clientId && intg.serasa.clientSecret),
      whatsappApi: Boolean((intg.whatsapp && intg.whatsapp.deviceToken) || zapApi.url),
      bancoPix: Boolean((cfg.pix && cfg.pix.chavePix) || cfg.chavePix || cfg.pixChave)
    };
  }

  function _classeSeloStatus(st) {
    if (st === 'sucesso') return { cls: 'selo-bom', label: 'Concluído' };
    if (st === 'simulacao') return { cls: 'selo-alerta', label: 'Modo Homologação / Simulado' };
    if (st === 'pendente' || st === 'alerta') return { cls: 'selo-alerta', label: 'Pendência de Configuração' };
    if (st === 'erro') return { cls: 'selo-perigo', label: 'Não Executado / Erro' };
    return { cls: 'selo-info', label: 'Status da Operação' };
  }

  function abrirTelaRetornoOperacao(opts = {}) {
    const badge = _classeSeloStatus(opts.status || 'info');
    const labelStatus = opts.statusLabel || badge.label;
    const reqs = Array.isArray(opts.requisitos) ? opts.requisitos : [];
    const detalhes = Array.isArray(opts.detalhes) ? opts.detalhes : [];
    const acoes = Array.isArray(opts.acoes) ? opts.acoes : [];

    const acoesHtml = acoes.map(a => {
      const clickAttr = _esc(a.onclick || '');
      const clsAttr = _esc(a.estilo || 'btn-secundario');
      const labelTxt = _esc(a.label || '');
      return `<button type="button" class="btn ${clsAttr} btn-pequeno" onclick="${clickAttr}">${labelTxt}</button>`;
    }).join('');
    const html = `
      <div class="card card-p" style="max-width:760px;margin:0 auto">
        <div class="entre" style="border-bottom:1px solid var(--borda-suave);padding-bottom:12px;margin-bottom:14px;gap:12px;flex-wrap:wrap">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <span class="selo ${badge.cls}">${_esc(labelStatus)}</span>
              ${opts.subtitulo ? `<span class="mini">${_esc(opts.subtitulo)}</span>` : ''}
            </div>
            <h3 style="margin:0;font-size:17px;color:var(--texto-principal)">${_esc(opts.titulo || 'Retorno da Operação')}</h3>
          </div>
          <button type="button" class="btn-fechar" onclick="if(typeof fecharModalGenerico==='function')fecharModalGenerico()" aria-label="Fechar janela">×</button>
        </div>

        ${opts.mensagem ? `
          <div class="alert ${opts.status === 'erro' ? 'alert-danger' : (opts.status === 'sucesso' ? 'alert-success' : (opts.status === 'info' || opts.status === 'carregando' ? 'alert-info' : 'alert-warning'))}" style="margin-bottom:14px">
            ${_esc(opts.mensagem)}
          </div>
        ` : ''}

        ${reqs.length > 0 ? `
          <div style="margin-bottom:14px">
            <div class="rotulo" style="margin-bottom:6px">Diagnóstico de Requisitos e Integrações</div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${reqs.map(r => `
                <div class="entre" style="padding:8px 11px;border:1px solid var(--borda-suave);border-radius:var(--raio-sm);background:var(--bg-subtle)">
                  <div>
                    <div style="font-weight:600;font-size:13px;color:var(--texto-principal)">${_esc(r.label)}</div>
                    ${r.detalhe ? `<div class="mini">${_esc(r.detalhe)}</div>` : ''}
                  </div>
                  <span class="selo ${r.ok ? 'selo-bom' : 'selo-alerta'}">${r.ok ? 'Configurado' : 'Pendente'}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${detalhes.length > 0 ? `
          <ul style="margin:0 0 14px 18px;padding:0;font-size:13px;color:var(--texto-secundario);line-height:1.55">
            ${detalhes.map(d => `<li>${_esc(d)}</li>`).join('')}
          </ul>
        ` : ''}

        ${opts.tabelaHtml ? `<div style="margin-bottom:14px">${opts.tabelaHtml}</div>` : ''}

        <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--borda-suave)">
          ${acoesHtml}
          <button type="button" class="btn btn-neutro btn-pequeno" onclick="if(typeof fecharModalGenerico==='function')fecharModalGenerico()">Fechar</button>
        </div>
      </div>`;

    if (typeof abrirModalGenerico === 'function') {
      abrirModalGenerico(html);
    } else if (typeof abrirFolha === 'function') {
      abrirFolha(() => html);
    } else if (typeof torrar === 'function') {
      torrar(opts.mensagem || opts.titulo || 'Retorno disponível', opts.status === 'erro' ? 'erro' : 'neutro');
    }
    return html;
  }

  function irParaConfiguracaoModulo(viewDestino, subAbaKey, subAbaVal) {
    if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
    if (typeof S !== 'undefined' && S) {
      S.ui = S.ui || {};
      if (viewDestino) S.ui.view = viewDestino;
      if (subAbaKey && subAbaVal) S.ui[subAbaKey] = subAbaVal;
    }
    if (typeof render === 'function') render();
  }

  function _mesAtualIso() {
    const base = typeof hoje === 'function' ? hoje() : new Date().toISOString().slice(0, 10);
    return String(base).slice(0, 7);
  }

  function obterMesUi(chave) {
    if (typeof S !== 'undefined' && S && S.ui && S.ui['mes_' + chave]) {
      return S.ui['mes_' + chave];
    }
    return _mesAtualIso();
  }

  function alterarMesUi(chave, delta) {
    if (typeof S === 'undefined' || !S) return _mesAtualIso();
    S.ui = S.ui || {};
    const atual = obterMesUi(chave);
    const [anoStr, mesStr] = atual.split('-');
    const dt = new Date(Number(anoStr) || 2026, (Number(mesStr) || 1) - 1 + Number(delta || 0), 1);
    const novo = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    S.ui['mes_' + chave] = novo;
    S.ui['mesAtivo_' + chave] = true;
    if (typeof render === 'function') render();
    if (typeof torrar === 'function') torrar(`Período: ${obterRotuloMesUi(chave)}`, 'neutro');
    return novo;
  }

  function resetarMesUi(chave) {
    if (typeof S !== 'undefined' && S) {
      S.ui = S.ui || {};
      delete S.ui['mes_' + chave];
      S.ui['mesAtivo_' + chave] = false;
    }
    if (typeof render === 'function') render();
    if (typeof torrar === 'function') torrar(`Período atual (${obterRotuloMesUi(chave)})`, 'neutro');
  }

  function obterRotuloMesUi(chave) {
    const ym = obterMesUi(chave);
    const [anoStr, mesStr] = ym.split('-');
    const idx = Math.max(0, Math.min(11, (Number(mesStr) || 1) - 1));
    return `${MESES_PT[idx]} / ${anoStr}`;
  }

  function filtrarPorMesUi(lista, campoData, chave) {
    if (!Array.isArray(lista)) return [];
    if (typeof S === 'undefined' || !S || !S.ui || !S.ui['mesAtivo_' + chave]) return lista;
    const ym = obterMesUi(chave);
    return lista.filter(item => {
      const d = String((item && item[campoData]) || '').slice(0, 7);
      return !d || d === ym;
    });
  }

  function abrirAcaoQuadroPatio(acao) {
    if (acao === 'nova-visao') {
      if (typeof S !== 'undefined' && S) {
        S.ui = S.ui || {};
        S.ui.patioModoCompacto = !S.ui.patioModoCompacto;
      }
      if (typeof render === 'function') render();
      if (typeof torrar === 'function') torrar('Alternada visualização do quadro de pátio.', 'neutro');
      return;
    }
    if (acao === 'agrupar') {
      abrirTelaRetornoOperacao({
        titulo: 'Agrupamento do Quadro de Pátio',
        status: 'info',
        statusLabel: 'Organização de Visão',
        mensagem: 'Selecione como agrupar as ordens de serviço no quadro:',
        acoes: [
          { label: 'Por Status', onclick: "S.ui.agruparPatio='status';fecharModalGenerico();render()", estilo: 'btn-primario' },
          { label: 'Por Box', onclick: "S.ui.agruparPatio='box';fecharModalGenerico();render()", estilo: 'btn-secundario' },
          { label: 'Por Mecânico', onclick: "S.ui.agruparPatio='mecanico';fecharModalGenerico();render()", estilo: 'btn-secundario' }
        ]
      });
      return;
    }
    abrirTelaRetornoOperacao({
      titulo: 'Filtrar Quadro de Serviços',
      status: 'info',
      statusLabel: 'Filtro Rápido',
      mensagem: 'Escolha a situação das ordens de serviço a exibir:',
      acoes: [
        { label: 'Todas', onclick: "S.ui.filtro='todos';fecharModalGenerico();render()", estilo: 'btn-primario' },
        { label: 'Em Execução', onclick: "S.ui.filtro='executando';fecharModalGenerico();render()", estilo: 'btn-secundario' },
        { label: 'Aguard. Peça', onclick: "S.ui.filtro='peca';fecharModalGenerico();render()", estilo: 'btn-secundario' },
        { label: 'Finalizadas', onclick: "S.ui.filtro='finalizada';fecharModalGenerico();render()", estilo: 'btn-secundario' }
      ]
    });
  }

  const api = {
    obterDiagnosticoIntegracoes,
    abrirTelaRetornoOperacao,
    irParaConfiguracaoModulo,
    obterMesUi,
    alterarMesUi,
    resetarMesUi,
    obterRotuloMesUi,
    filtrarPorMesUi,
    abrirAcaoQuadroPatio
  };

  Object.assign(global, api);
  if (typeof window !== 'undefined') Object.assign(window, api);
})(typeof window !== 'undefined' ? window : globalThis);
