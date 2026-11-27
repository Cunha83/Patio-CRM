/* =====================================================================
   PÁTIO CRM — MÓDULO DE COMPRAS & ENTRADA DE NOTAS (XML SEFAZ)
   Fachada Modular (< 350 linhas).
===================================================================== */

function viewCompras() {
  if (!S.compras || S.compras.length === 0) {
    S.compras = [
      { id: 'c201', codigo: 'C-201', fornecedorNome: 'Suspentech Indústria de Peças para Suspensão Pesada', fornecedorDoc: '05.123.456/0001-88', num: '18492', serie: '1', data: hoje(), situacao: 'Concluída', total: 12450.00, temFinanceiroPendente: false, itens: [{ cod: 'MOL-SC-01', nome: 'Mola Parabólica Scania Dianteira', qtd: 6, valor: 1450.00 }, { cod: 'PIN-03', nome: 'Pino de Mola Scania 30mm Cementado', qtd: 12, valor: 125.00 }] },
      { id: 'c202', codigo: 'C-202', fornecedorNome: 'Fras-le Componentes de Fricção e Freios S.A.', fornecedorDoc: '88.765.432/0001-99', num: '94201', serie: '1', data: hoje(), situacao: 'Concluída', total: 8790.00, temFinanceiroPendente: true, itens: [{ cod: 'LON-FH-01', nome: 'Jogo Lona Freio Volvo FH/FM Standard', qtd: 10, valor: 520.00 }, { cod: 'REM-02', nome: 'Rebites de Alumínio para Lona Pacote 500un', qtd: 4, valor: 95.00 }] },
      { id: 'c203', codigo: 'C-203', fornecedorNome: 'Cindumel Molas e Peças Automotivas', fornecedorDoc: '61.222.333/0001-44', num: '10542', serie: '2', data: hoje(), situacao: 'Pendente', total: 6400.00, temFinanceiroPendente: true, itens: [{ cod: 'LAM-05', nome: 'Lâmina Mestra Traseira Mercedes Axor', qtd: 4, valor: 850.00 }, { cod: 'ABR-08', nome: 'Grampo / Abraçadeira de Mola Aço 1045', qtd: 8, valor: 150.00 }] }
    ];
  }

  const compras = S.compras || [];
  const filtro = S.ui.filtroCompras || 'todas';
  const busca = (S.ui.buscaCompras || '').toLowerCase().trim();
  const subAbaCompras = S.ui.subAbaCompras || 'compras';

  let filtradas = typeof filtrarPorMesUi === 'function' ? filtrarPorMesUi(compras, 'data', 'compras') : compras;
  if (filtro !== 'todas') {
    filtradas = filtradas.filter(c => (c.situacao || 'Concluída').toLowerCase() === filtro.toLowerCase());
  }
  if (busca) {
    filtradas = filtradas.filter(c =>
      (c.codigo || c.id || '').toLowerCase().includes(busca) ||
      (c.fornecedorNome || '').toLowerCase().includes(busca) ||
      (c.num || '').toLowerCase().includes(busca)
    );
  }

  const totalMes = filtradas.reduce((acc, c) => acc + (Number(c.total) || 0), 0);
  const pendentes = filtradas.filter(c => ['pendente', 'em espera'].includes((c.situacao || 'Concluída').toLowerCase())).length;
  const concluidas = filtradas.filter(c => ['concluída', 'finalizada'].includes((c.situacao || 'Concluída').toLowerCase())).length;
  const rotuloMes = typeof obterRotuloMesUi === 'function' ? obterRotuloMesUi('compras') : hoje().slice(0, 7);

  let corpoAba = '';
  if (subAbaCompras === 'pedidos') {
    corpoAba = typeof viewPedidosCompra === 'function'
      ? viewPedidosCompra()
      : '<div class="card card-p">Módulo de pedidos de compra indisponível.</div>';
  } else if (subAbaCompras === 'xml') {
    corpoAba = typeof viewFiscalXmlDistribuicao === 'function'
      ? viewFiscalXmlDistribuicao()
      : '<div class="card card-p">Módulo de histórico XML SEFAZ indisponível.</div>';
  } else {
    corpoAba = `
      <div class="barra-acoes-lote">
        <div class="barra-acoes-grupo">
          <input type="file" id="xml-compra-input" accept=".xml,text/xml" style="display:none" onchange="processarXMLCompra(this.files[0])">
          <button class="btn btn-primario" data-act="nova-compra" onclick="abrirModalNovaCompra()" style="font-weight:700;display:inline-flex;align-items:center;gap:6px">
            ${ico('mais', 14)} + Nova Nota de Entrada
          </button>
          <button class="btn btn-neutro" onclick="document.getElementById('xml-compra-input').click()" title="Importar XML SEFAZ da NF-e do Fornecedor">
            ${ico('upload', 14)} Carregar XML (NF-e)
          </button>
          <button class="btn btn-primario" onclick="buscarXmlsEmitidosContraCnpj()" style="background:#0284c7;border-color:#0369a1" title="Buscar XMLs emitidos contra o CNPJ da empresa na SEFAZ">
            ${ico('nuvem', 14)} Buscar XMLs Emitidos Contra o CNPJ (SEFAZ)
          </button>
          <button class="btn btn-neutro" onclick="acaoEmLoteCompras('duplicar')">${ico('doc', 14)} Duplicar</button>
          <button class="btn btn-neutro" onclick="acaoEmLoteCompras('imprimir')">${ico('impressora', 14)} Imprimir</button>
          <button class="btn btn-neutro" onclick="acaoEmLoteCompras('excluir')" style="color:var(--tijolo-texto)">${ico('lixo', 14)} Excluir</button>
        </div>

        <div class="navegador-periodo">
          <button type="button" class="btn-periodo-nav" onclick="if(typeof alterarMesUi==='function')alterarMesUi('compras',-1)" title="Mês anterior">◀</button>
          <span class="periodo-label">${esc(rotuloMes)}</span>
          <button type="button" class="btn-periodo-nav" onclick="if(typeof alterarMesUi==='function')alterarMesUi('compras',1)" title="Próximo mês">▶</button>
          <button type="button" onclick="if(typeof resetarMesUi==='function')resetarMesUi('compras')" title="Mostrar todos os períodos">Todos</button>
        </div>
      </div>

      <div class="entre" style="margin-bottom:12px;flex-wrap:wrap;gap:10px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <input type="text" class="campo-texto" placeholder="Buscar por Fornecedor, Nº da Nota ou Código..."
                 value="${esc(S.ui.buscaCompras || '')}" oninput="S.ui.buscaCompras=this.value;render()" style="width:340px;height:36px">
          <div class="chips" style="display:inline-flex;gap:4px">
            <button class="chip ${filtro === 'todas' ? 'ativo' : ''}" onclick="S.ui.filtroCompras='todas';render()">Todas (${compras.length})</button>
            <button class="chip ${filtro === 'pendente' ? 'ativo' : ''}" onclick="S.ui.filtroCompras='pendente';render()">Pendentes (${pendentes})</button>
            <button class="chip ${filtro === 'concluída' ? 'ativo' : ''}" onclick="S.ui.filtroCompras='concluída';render()">Concluídas (${concluidas})</button>
          </div>
        </div>
      </div>

      <div class="card" style="padding:0;overflow:hidden">
        <div class="tabela-responsiva">
          <table class="tabela-densa">
            <thead>
              <tr>
                <th style="width:36px;text-align:center"><input type="checkbox" onchange="document.querySelectorAll('.chk-compra').forEach(c=>c.checked=this.checked)"></th>
                <th style="width:110px">Cód</th>
                <th>Fornecedor</th>
                <th style="width:130px">Nota Fiscal</th>
                <th style="width:110px">Data</th>
                <th style="width:120px;text-align:center">Situação</th>
                <th style="width:130px;text-align:right">Total (R$)</th>
                <th style="width:140px;text-align:center">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${filtradas.length === 0 ? `
                <tr><td colspan="8" style="text-align:center;padding:32px;color:var(--texto-suave)">Nenhuma compra encontrada neste filtro/período.</td></tr>
              ` : filtradas.map(c => {
                const sit = c.situacao || 'Concluída';
                const isConcluida = sit.toLowerCase() === 'concluída' || sit.toLowerCase() === 'finalizada';
                return `
                <tr>
                  <td style="text-align:center"><input type="checkbox" class="chk-compra" value="${c.id}"></td>
                  <td class="mono"><b>#${esc(c.codigo || c.id || '')}</b></td>
                  <td><div style="font-weight:700">${esc(c.fornecedorNome || 'Fornecedor Avulso')}</div>${c.fornecedorDoc ? `<div class="mini mono">CNPJ: ${esc(c.fornecedorDoc)}</div>` : ''}</td>
                  <td class="mono" style="font-weight:700">${esc(c.num ? 'NF-e ' + c.num : 'Sem Nota')}</td>
                  <td>${dataBR(c.data || hoje())}</td>
                  <td style="text-align:center"><span class="badge-vivid ${isConcluida ? 'badge-sucesso' : 'badge-alerta'}">${isConcluida ? 'Concluída' : 'Pendente'}</span></td>
                  <td style="text-align:right;font-weight:700" class="mono">${brl(c.total || 0)}</td>
                  <td style="text-align:center">
                    <div style="display:inline-flex;gap:4px">
                      <button class="btn btn-secundario btn-pequeno" onclick="abrirDetalhesCompra('${c.id}')">${ico('doc', 12)} Ver</button>
                      ${!isConcluida ? `<button class="btn btn-sucesso btn-pequeno" onclick="darEntradaEstoqueCompra('${c.id}')">${ico('check', 12)} Entrada</button>` : ''}
                      <button class="btn-icone-perigo" onclick="excluirCompra('${c.id}')" title="Excluir">${ico('lixo', 14)}</button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  return `
  <div class="kpis" style="margin-bottom:14px">
    <div class="kpi bom"><div class="r">${ico('caixa', 14)} Compras no Período</div><div class="v">${brlCurto(totalMes)}</div><div class="d">${filtradas.length} compras</div></div>
    <div class="kpi ${pendentes > 0 ? 'alerta' : 'bom'}"><div class="r">${ico('relogio', 14)} Pendentes</div><div class="v">${pendentes}</div><div class="d">Aguardando conferência</div></div>
    <div class="kpi bom"><div class="r">${ico('check', 14)} Concluídas</div><div class="v">${concluidas}</div><div class="d">Estoque atualizado</div></div>
    <div class="kpi neutro"><div class="r">${ico('cad', 14)} Fornecedores</div><div class="v">${(S.fornecedores || []).length || 8}</div><div class="d">Cadastrados</div></div>
  </div>

  <div class="folder-tabs">
    <button class="folder-tab ${subAbaCompras === 'compras' ? 'ativo' : ''}" onclick="S.ui.subAbaCompras='compras';render()">${ico('caixa', 15)} <span>COMPRAS & ENTRADA DE NOTAS</span></button>
    <button class="folder-tab ${subAbaCompras === 'pedidos' ? 'ativo' : ''}" onclick="S.ui.subAbaCompras='pedidos';render()">${ico('doc', 15)} <span>PEDIDOS DE COMPRA</span></button>
    <button class="folder-tab ${subAbaCompras === 'xml' ? 'ativo' : ''}" onclick="S.ui.subAbaCompras='xml';render()">${ico('upload', 15)} <span>HISTÓRICO XML SEFAZ</span></button>
  </div>

  ${corpoAba}`;
}

function acaoEmLoteCompras(acao) {
  const selecionados = Array.from(document.querySelectorAll('.chk-compra:checked')).map(el => el.value);
  if (selecionados.length === 0) {
    torrar('Selecione ao menos uma compra para a ação.', 'alerta');
    return;
  }
  if (acao === 'excluir') {
    if (confirm(`Deseja realmente excluir as ${selecionados.length} compras selecionadas?`)) {
      S.compras = (S.compras || []).filter(c => !selecionados.includes(c.id));
      salvarLocal(); render();
      torrar(`${selecionados.length} compras excluídas com sucesso.`, 'sucesso');
    }
  } else if (acao === 'duplicar') {
    const original = (S.compras || []).find(c => c.id === selecionados[0]);
    if (original) {
      const copia = JSON.parse(JSON.stringify(original));
      copia.id = 'c' + Date.now().toString().slice(-4);
      copia.codigo = 'C-' + Math.floor(100 + Math.random() * 900);
      copia.data = hoje(); copia.situacao = 'Pendente'; copia.temFinanceiroPendente = true;
      S.compras.unshift(copia); salvarLocal(); render();
      torrar(`Compra #${original.codigo || original.id} duplicada com sucesso!`, 'sucesso');
    }
  } else if (acao === 'imprimir') {
    window.print();
  }
}

async function buscarXmlsEmitidosContraCnpj() {
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  const retorno = typeof abrirTelaRetornoOperacao === 'function' ? abrirTelaRetornoOperacao : null;

  if (retorno) {
    retorno({
      titulo: 'Consulta DF-e — XMLs Emitidos Contra o CNPJ',
      status: 'carregando',
      statusLabel: 'Consultando SEFAZ',
      mensagem: 'Consultando notas fiscais emitidas contra o CNPJ da oficina e validando credenciais...'
    });
  }

  try {
    const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
    const res = await fetch('/api/fiscal/nfe/buscar-xml-destinatario', { method: 'POST', headers, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));

    const requisitos = [
      { label: 'CNPJ da Oficina Ativa', ok: diag.cnpjValido || Boolean(data.cnpjConsultado), detalhe: data.cnpjConsultado || diag.cnpj || 'Não informado em Configurações / Emitente' },
      { label: 'Certificado Digital A1 (.pfx)', ok: Boolean(data.certificadoA1Configurado ?? diag.certificadoA1), detalhe: diag.certificadoNome || 'Necessário para autenticação mTLS na Receita Federal' },
      { label: 'Provedor SEFAZ DF-e (Focus NF-e / Token)', ok: Boolean(data.provedorFocusConfigurado ?? diag.provedorFiscal), detalhe: 'Requer FISCAL_FOCUS_TOKENS no servidor ou chave fiscal configurada' }
    ];

    if (!res.ok || !data.success) {
      if (retorno) {
        retorno({
          titulo: 'Consulta SEFAZ DF-e Não Concluída',
          status: data.code === 'CNPJ_NAO_CONFIGURADO' ? 'pendente' : 'erro',
          mensagem: data.error || 'Não foi possível consultar os XMLs emitidos contra o CNPJ.',
          requisitos,
          acoes: [
            { label: 'Configurar Emitente & Certificado A1', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' },
            { label: 'Abrir Dados da Oficina', onclick: "irParaConfiguracaoModulo('configuracoes','abaConfig','geral')", estilo: 'btn-secundario' }
          ]
        });
      }
      return;
    }

    S.fiscalXmlsRecebidos = data.xmls || S.fiscalXmlsRecebidos || [];
    const xmls = S.fiscalXmlsRecebidos;
    const tabelaHtml = xmls.length === 0 ? '' : `
      <div class="tabela-responsiva" style="max-height:240px;overflow-y:auto;border:1px solid var(--borda-suave);border-radius:6px">
        <table class="tabela-densa">
          <thead><tr><th>NF-e</th><th>Fornecedor</th><th style="text-align:right">Total</th><th style="text-align:center">Ação</th></tr></thead>
          <tbody>${xmls.map(x => `
            <tr>
              <td class="mono"><b>#${esc(x.numero)}</b></td>
              <td>${esc(x.fornecedorNome)}</td>
              <td class="mono" style="text-align:right">${brl(x.valorTotal)}</td>
              <td style="text-align:center">${x.importado ? '<span class="selo selo-bom">Importado</span>' : `<button type="button" class="btn btn-primario btn-pequeno" onclick="importarXmlDiretoFrontend('${esc(x.chave)}')">Importar p/ Estoque</button>`}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    if (typeof render === 'function') render();
    if (retorno) {
      retorno({
        titulo: `Retorno SEFAZ DF-e — CNPJ ${data.cnpjConsultado || diag.cnpj}`,
        status: data.modoIntegracao === 'simulacao_homologacao' ? 'simulacao' : 'sucesso',
        mensagem: data.avisoIntegracao || `Consulta concluída: ${data.novosCapturados || 0} novo(s) XML(s) na fila (${xmls.length} no total).`,
        requisitos,
        tabelaHtml,
        acoes: [
          { label: 'Abrir Aba Histórico XML SEFAZ', onclick: "fecharModalGenerico();S.ui.subAbaCompras='xml';render()", estilo: 'btn-primario' },
          { label: 'Configurar Certificado / SEFAZ', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-secundario' }
        ]
      });
    }
  } catch (_) {
    if (retorno) {
      retorno({
        titulo: 'Falha de Comunicação com o Serviço SEFAZ',
        status: 'erro',
        mensagem: 'O servidor backend não respondeu ou sua sessão expirou. Verifique se você está autenticado e tente novamente.',
        acoes: [{ label: 'Trocar / Reautenticar Usuário', onclick: "fecharModalGenerico();if(typeof abrirModalLogin==='function')abrirModalLogin()", estilo: 'btn-primario' }]
      });
    }
  }
}

if (typeof window !== 'undefined') {
  window.viewCompras = viewCompras;
  window.acaoEmLoteCompras = acaoEmLoteCompras;
  window.buscarXmlsEmitidosContraCnpj = buscarXmlsEmitidosContraCnpj;
  window.processarXMLCompra = typeof processarXMLCompra !== 'undefined' ? processarXMLCompra : (window.processarXMLCompra || null);
  window.processarXmlNfe = window.processarXMLCompra;
  window.abrirModalNovaCompra = typeof abrirModalNovaCompra !== 'undefined' ? abrirModalNovaCompra : (window.abrirModalNovaCompra || null);
  window.folhaNovaCompra = typeof folhaNovaCompra !== 'undefined' ? folhaNovaCompra : (window.folhaNovaCompra || null);
  window.adicionarItemRascCompra = typeof adicionarItemRascCompra !== 'undefined' ? adicionarItemRascCompra : (window.adicionarItemRascCompra || null);
  window.atualizarItemRascCompra = typeof atualizarItemRascCompra !== 'undefined' ? atualizarItemRascCompra : (window.atualizarItemRascCompra || null);
  window.salvarNovaCompraConfirmada = typeof salvarNovaCompraConfirmada !== 'undefined' ? salvarNovaCompraConfirmada : (window.salvarNovaCompraConfirmada || null);
  window.abrirDetalhesCompra = typeof abrirDetalhesCompra !== 'undefined' ? abrirDetalhesCompra : (window.abrirDetalhesCompra || null);
  window.excluirCompra = typeof excluirCompra !== 'undefined' ? excluirCompra : (window.excluirCompra || null);
  window.darEntradaEstoqueCompra = typeof darEntradaEstoqueCompra !== 'undefined' ? darEntradaEstoqueCompra : (window.darEntradaEstoqueCompra || null);
}
if (typeof globalThis !== 'undefined') {
  globalThis.viewCompras = viewCompras;
  globalThis.acaoEmLoteCompras = acaoEmLoteCompras;
  globalThis.buscarXmlsEmitidosContraCnpj = buscarXmlsEmitidosContraCnpj;
}
