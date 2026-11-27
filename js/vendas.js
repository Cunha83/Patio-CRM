/**
 * Módulo Orquestrador e Fachada: vendas.js
 * Pátio-CRM — Módulo de Vendas (Produtos, Serviços Diretos & Devoluções de Balcão)
 * Arquitetura Modular (< 350 linhas).
 */

function abrirModalNovaDevolucao() {
  const vendasOpts = (S.vendas || []).map(v => `<option value="${esc(v.id)}">#${esc(v.codigo || v.id)} — ${esc(v.clienteNome || 'Cliente')} (${brl(v.total || 0)})</option>`).join('');
  abrirModalGenerico(`
    <div style="padding:20px;max-width:520px;width:100%;background:var(--bg-surface,#fff);border-radius:10px">
      <h3 style="margin:0 0 12px 0;font-size:16px">Registrar Devolução de Balcão</h3>
      <div style="display:flex;flex-direction:column;gap:12px">
        <div>
          <label class="rotulo">Venda de Origem:</label>
          <select id="dev_venda_id" class="campo">${vendasOpts || '<option value="">Sem vendas registradas</option>'}</select>
        </div>
        <div>
          <label class="rotulo">Valor Devolvido (R$):</label>
          <input type="number" id="dev_valor" class="campo-texto" step="0.01" min="0" placeholder="0.00" style="width:100%">
        </div>
        <div>
          <label class="rotulo">Motivo da Devolução / Garantia:</label>
          <input type="text" id="dev_motivo" class="campo-texto" placeholder="Ex: Peça incompatível com o modelo do eixo" style="width:100%">
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
          <button type="button" class="btn btn-neutro" onclick="fecharModalGenerico()">Cancelar</button>
          <button type="button" class="btn btn-primario" onclick="salvarNovaDevolucao()">Confirmar Devolução</button>
        </div>
      </div>
    </div>`);
}

function salvarNovaDevolucao() {
  const vendaId = document.getElementById('dev_venda_id')?.value || '';
  const valor = Math.max(0, Number(document.getElementById('dev_valor')?.value || 0));
  const motivo = (document.getElementById('dev_motivo')?.value || '').trim() || 'Devolução balcão';
  const vOrig = (S.vendas || []).find(v => v.id === vendaId);
  S.devolucoes = S.devolucoes || [];
  S.devolucoes.unshift({
    id: 'dev_' + Date.now(),
    vendaId,
    codigoVenda: vOrig ? (vOrig.codigo || vOrig.id) : 'Avulsa',
    clienteNome: vOrig ? (vOrig.clienteNome || 'Cliente Balcão') : 'Cliente Balcão',
    data: hoje(),
    valor: valor || (vOrig ? Number(vOrig.total || 0) : 0),
    motivo
  });
  if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: 'Devolução Registrada',
      status: 'sucesso',
      mensagem: `Devolução vinculada a #${S.devolucoes[0].codigoVenda} salva com sucesso (${motivo}).`
    });
  }
}

function viewVendas() {
  if (!S.vendas || S.vendas.length === 0) {
    S.vendas = [
      { id: 'v101', codigo: 'V-101', clienteNome: 'Transportes Rodoviários Silva Ltda', clienteDoc: '12.345.678/0001-90', clienteFone: '11988887777', vendedorNome: 'Marcos Diesel', data: hoje(), prev: hoje(), tipo: 'Balcão / OS', situacao: 'Finalizada', total: 4850.00, temFinanceiroPendente: true, temAnexoNfe: true, itens: [{ cod: 'MOL-01', nome: 'Feixe de Molas Scania R440 Traseiro Reforçado', qtd: 2, valor: 2100.00 }, { cod: 'BUC-04', nome: 'Bucha de Bronze do Eixo Tensor', qtd: 4, valor: 162.50 }] },
      { id: 'v102', codigo: 'V-102', clienteNome: 'Expresso Rodoviário Cordeiro', clienteDoc: '98.765.432/0001-10', clienteFone: '19999881122', vendedorNome: 'Roberto Molas', data: hoje(), prev: hoje(), tipo: 'Peças Balcão', situacao: 'Entregue', total: 3200.00, temFinanceiroPendente: false, temAnexoNfe: true, itens: [{ cod: 'FRE-02', nome: 'Jogo de Lonas de Freio Master Volvo FH', qtd: 4, valor: 450.00 }, { cod: 'TAM-01', nome: 'Tambor de Freio Dianteiro Volvo', qtd: 2, valor: 700.00 }] },
      { id: 'v103', codigo: 'V-103', clienteNome: 'Logística Brasul Frotas', clienteDoc: '33.444.555/0001-22', clienteFone: '11977776655', vendedorNome: 'Marcos Diesel', data: hoje(), prev: hoje(), tipo: 'Ordem de Serviço', situacao: 'Em espera', total: 5400.00, temFinanceiroPendente: true, temAnexoNfe: false, itens: [{ cod: 'EMB-01', nome: 'Kit Embreagem Sachs 430mm Mercedes Actros', qtd: 1, valor: 4200.00 }, { cod: 'SRV-02', nome: 'Mão de Obra Troca de Embreagem Pesada', qtd: 1, valor: 1200.00 }] }
    ];
  }

  const vendas = S.vendas || [];
  const filtro = S.ui.filtroVendas || 'todas';
  const busca = (S.ui.buscaVendas || '').toLowerCase().trim();
  const subAbaVendas = S.ui.subAbaVendas || 'vendas';
  const rotuloMes = typeof obterRotuloMesUi === 'function' ? obterRotuloMesUi('vendas') : hoje().slice(0, 7);

  let filtradas = typeof filtrarPorMesUi === 'function' ? filtrarPorMesUi(vendas, 'data', 'vendas') : vendas;
  if (filtro !== 'todas') {
    filtradas = filtradas.filter(v => (v.situacao || 'Finalizada').toLowerCase() === filtro.toLowerCase());
  }
  if (busca) {
    filtradas = filtradas.filter(v =>
      (v.codigo || '').toLowerCase().includes(busca) || (v.clienteNome || '').toLowerCase().includes(busca) ||
      (v.vendedorNome || '').toLowerCase().includes(busca) || (v.id || '').toLowerCase().includes(busca)
    );
  }

  const totalFaturado = filtradas.reduce((acc, v) => acc + (Number(v.total) || 0), 0);
  const totalHoje = filtradas.filter(v => v.data === hoje()).reduce((acc, v) => acc + (Number(v.total) || 0), 0);
  const ticketMedio = filtradas.length > 0 ? (totalFaturado / filtradas.length) : 0;
  const emEspera = filtradas.filter(v => (v.situacao || 'Finalizada') === 'Em espera').length;
  const devolucoes = S.devolucoes || [];

  const conteudoTabela = subAbaVendas === 'devolucoes' ? `
    <div class="barra-acoes-lote">
      <div class="barra-acoes-grupo">
        <button type="button" class="btn btn-primario" onclick="abrirModalNovaDevolucao()">${ico('mais', 14)} Registrar Devolução</button>
      </div>
    </div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="tabela-responsiva">
        <table class="tabela-densa">
          <thead><tr><th>Venda Origem</th><th>Cliente</th><th>Data</th><th>Motivo</th><th style="text-align:right">Valor Devolvido</th></tr></thead>
          <tbody>
            ${devolucoes.length === 0
              ? '<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--texto-suave)">Nenhuma devolução de balcão registrada.</td></tr>'
              : devolucoes.map(d => `
                <tr>
                  <td class="mono"><b>#${esc(d.codigoVenda || 'Avulsa')}</b></td>
                  <td>${esc(d.clienteNome)}</td>
                  <td>${dataBR(d.data || hoje())}</td>
                  <td>${esc(d.motivo)}</td>
                  <td class="mono" style="text-align:right;font-weight:700;color:var(--tijolo-texto)">${brl(d.valor || 0)}</td>
                </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>` : `
    <div class="barra-acoes-lote">
      <div class="barra-acoes-grupo">
        <button class="btn btn-primario" onclick="abrirModalNovaVenda()">${ico('mais', 14)} Nova Venda</button>
        <button class="btn btn-neutro" onclick="acaoEmLoteVendas('duplicar')">${ico('doc', 14)} Duplicar</button>
        <button class="btn btn-neutro" onclick="acaoEmLoteVendas('nfe')">${ico('relatorios', 14)} Gerar XML/NF</button>
        <button class="btn btn-neutro" onclick="acaoEmLoteVendas('whatsapp')" style="color:var(--verde-texto)">${ico('zap', 14)} WhatsApp</button>
        <button class="btn btn-neutro" onclick="acaoEmLoteVendas('imprimir')">${ico('imprimir', 14)} Imprimir</button>
        <button class="btn btn-neutro" onclick="acaoEmLoteVendas('excluir')" style="color:var(--tijolo-texto)">${ico('lixo', 14)} Excluir</button>
      </div>
      <div class="barra-acoes-grupo">
        <div class="navegador-periodo">
          <button type="button" onclick="if(typeof alterarMesUi==='function')alterarMesUi('vendas',-1)">&lt;</button>
          <span class="periodo-label">${esc(rotuloMes)}</span>
          <button type="button" onclick="if(typeof alterarMesUi==='function')alterarMesUi('vendas',1)">&gt;</button>
        </div>
        <button type="button" class="btn btn-neutro btn-pequeno" onclick="if(typeof resetarMesUi==='function')resetarMesUi('vendas')">Todos</button>
      </div>
    </div>

    <div class="entre" style="margin-bottom:12px;flex-wrap:wrap;gap:10px">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;flex:1">
        <input type="text" class="campo-texto" placeholder="Buscar por Cliente, Código ou Vendedor..." value="${esc(S.ui.buscaVendas || '')}" oninput="S.ui.buscaVendas=this.value;render()" style="max-width:400px;width:100%;height:36px">
        <div class="chips" style="display:inline-flex;gap:4px">
          <button class="chip ${filtro === 'todas' ? 'ativo' : ''}" onclick="S.ui.filtroVendas='todas';render()">Todas (${vendas.length})</button>
          <button class="chip ${filtro === 'finalizada' ? 'ativo' : ''}" onclick="S.ui.filtroVendas='finalizada';render()">Finalizadas</button>
          <button class="chip ${filtro === 'em espera' ? 'ativo' : ''}" onclick="S.ui.filtroVendas='em espera';render()">Em espera (${emEspera})</button>
          <button class="chip ${filtro === 'entregue' ? 'ativo' : ''}" onclick="S.ui.filtroVendas='entregue';render()">Entregues</button>
        </div>
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <div class="tabela-responsiva">
        <table class="tabela-densa">
          <thead>
            <tr>
              <th style="width:36px;text-align:center"><input type="checkbox" onchange="document.querySelectorAll('.chk-venda').forEach(c=>c.checked=this.checked)"></th>
              <th style="width:110px">Cód</th><th>Cliente / Razão Social</th><th>Vendedor / Mecânico</th>
              <th style="width:100px">Data</th><th style="width:100px">Entrega</th><th style="width:110px">Tipo</th>
              <th style="width:120px;text-align:center">Situação</th><th style="width:130px;text-align:right">Total</th><th style="width:160px;text-align:center">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${filtradas.length === 0 ? `
              <tr><td colspan="10" style="text-align:center;padding:32px;color:var(--texto-suave)">Nenhuma venda encontrada. Clique em <b>"Nova Venda"</b> para registrar.</td></tr>
            ` : filtradas.map(v => {
              const sit = v.situacao || 'Finalizada';
              const badgeClass = sit === 'Finalizada' ? 'badge-info' : (sit === 'Entregue' ? 'badge-sucesso' : 'badge-alerta');
              return `
              <tr>
                <td style="text-align:center"><input type="checkbox" class="chk-venda" value="${v.id}"></td>
                <td class="mono"><b>#${esc(v.codigo || v.id || '')}</b></td>
                <td><div style="font-weight:700">${esc(v.clienteNome || 'Cliente Balcão')}</div>${v.clienteDoc ? `<div class="mini mono">${esc(v.clienteDoc)}</div>` : ''}</td>
                <td>${esc(v.vendedorNome || '—')}</td>
                <td>${dataBR(v.data || hoje())}</td>
                <td>${dataBR(v.prev || v.data || hoje())}</td>
                <td><span class="selo">${esc(v.tipo || 'Balcão')}</span></td>
                <td style="text-align:center"><span class="badge-vivid ${badgeClass}">${sit}</span></td>
                <td style="text-align:right;font-weight:700" class="num">${brl(v.total || 0)}</td>
                <td style="text-align:center">
                  <div style="display:inline-flex;gap:4px">
                    <button class="btn btn-neutro btn-pequeno" onclick="enviarVendaWhatsApp('${v.id}')" title="Enviar no WhatsApp">${ico('zap', 12)}</button>
                    <button class="btn btn-secundario btn-pequeno" onclick="abrirDetalhesVenda('${v.id}')">${ico('doc', 12)} Ver</button>
                    ${sit === 'Em espera' ? `<button class="btn btn-sucesso btn-pequeno" onclick="faturarVendaEmEspera('${v.id}')">${ico('check', 12)}</button>` : ''}
                    <button class="btn-icone-perigo" onclick="excluirVenda('${v.id}')" title="Excluir">${ico('lixo', 14)}</button>
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  return `
  <div class="kpis" style="margin-bottom:14px">
    <div class="kpi bom"><div class="r">${ico('grana', 14)} Faturamento</div><div class="v">${brlCurto(totalFaturado)}</div><div class="d">${filtradas.length} vendas</div></div>
    <div class="kpi bom"><div class="r">${ico('check', 14)} Vendas Hoje</div><div class="v">${brlCurto(totalHoje)}</div><div class="d">Movimento do dia</div></div>
    <div class="kpi neutro"><div class="r">${ico('cartao', 14)} Ticket Médio</div><div class="v">${brlCurto(ticketMedio)}</div><div class="d">Por pedido</div></div>
    <div class="kpi ${emEspera > 0 ? 'alerta' : 'bom'}"><div class="r">${ico('relogio', 14)} Em Espera</div><div class="v">${emEspera}</div><div class="d">Pendentes de faturamento</div></div>
  </div>

  <div class="folder-tabs">
    <button class="folder-tab ${subAbaVendas === 'vendas' ? 'ativo' : ''}" onclick="S.ui.subAbaVendas='vendas';render()">${ico('carrinho', 15)} <span>VENDAS / ORDENS DE SERVIÇO</span></button>
    <button class="folder-tab ${subAbaVendas === 'devolucoes' ? 'ativo' : ''}" onclick="S.ui.subAbaVendas='devolucoes';render()">${ico('relogio', 15)} <span>DEVOLUÇÕES DE BALCÃO (${devolucoes.length})</span></button>
  </div>

  ${conteudoTabela}`;
}

(function (global) {
  'use strict';
  const funcoesVendas = [
    'viewVendas', 'abrirModalNovaVenda', 'folhaNovaVenda', 'adicionarItemRascVenda',
    'atualizarItemRascVenda', 'salvarNovaVendaConfirmada', 'abrirDetalhesVenda',
    'excluirVenda', 'faturarVendaEmEspera', 'enviarVendaWhatsApp', 'acaoEmLoteVendas',
    'abrirModalNovaDevolucao', 'salvarNovaDevolucao'
  ];
  funcoesVendas.forEach((nomeFn) => {
    if (typeof global[nomeFn] === 'function') {
      if (typeof window !== 'undefined') window[nomeFn] = global[nomeFn];
      if (typeof globalThis !== 'undefined') globalThis[nomeFn] = global[nomeFn];
    }
  });
  if (typeof window !== 'undefined') Object.assign(window, { viewVendas, abrirModalNovaDevolucao, salvarNovaDevolucao });
  if (typeof globalThis !== 'undefined') Object.assign(globalThis, { viewVendas, abrirModalNovaDevolucao, salvarNovaDevolucao });
})(typeof window !== 'undefined' ? window : globalThis);
