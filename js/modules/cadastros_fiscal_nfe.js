/**
 * Módulo: cadastros_fiscal_nfe.js
 * Pátio-CRM — Central Fiscal: NF-e, NFC-e, NFS-e, MDF-e, Transmissão SEFAZ e Certificados A1
 * Arquitetura Modular (< 350 linhas).
 */

function viewCentralFiscal() {
  if (!S.documentosFiscais || S.documentosFiscais.length === 0) {
    S.documentosFiscais = [
      { id: 'nf101', numero: '000.001.428', serie: '1', modelo: '55', tipo: 'nfe', chave: '35261012345678000190550010000014281001234567', destNome: 'Transportes Rodoviários Silva Ltda', destDoc: '12.345.678/0001-90', destFone: '11988887777', cfop: '5102 - Venda de mercadoria adquirida de terceiros', vendaId: 'v101', vendaCod: 'V-101', emissao: hoje() + ' 09:42', total: 4850.00, situacao: 'Autorizada', protocolo: '135260098765432' },
      { id: 'nf102', numero: '000.001.429', serie: '1', modelo: '55', tipo: 'nfe', chave: '35261098765432000110550010000014291009876543', destNome: 'Expresso Rodoviário Cordeiro S.A.', destDoc: '98.765.432/0001-10', destFone: '19999881122', cfop: '5102 - Venda de mercadoria adquirida de terceiros', vendaId: 'v102', vendaCod: 'V-102', emissao: hoje() + ' 11:15', total: 3200.00, situacao: 'Autorizada', protocolo: '135260098765433' },
      { id: 'nf103', numero: '000.000.854', serie: '1', modelo: 'NFS-e', tipo: 'nfse', chave: 'NFS-SP-2026-000854', destNome: 'Logística Brasul Frotas e Cargas', destDoc: '33.444.555/0001-22', destFone: '11977776655', cfop: '5933 - Prestação de serviço tributado pelo ISSQN', vendaId: 'v103', vendaCod: 'OS-103', emissao: hoje() + ' 14:05', total: 1200.00, situacao: 'Autorizada', protocolo: '98452-PMSP' },
      { id: 'nf104', numero: '000.000.312', serie: '1', modelo: '65', tipo: 'nfce', chave: '35261012345678000190650010000003121004567890', destNome: 'Consumidor Final Balcão Peças', destDoc: '321.654.987-00', destFone: '', cfop: '5102 - Venda balcão consumidor', vendaId: '', vendaCod: 'V-098', emissao: hoje() + ' 15:30', total: 450.00, situacao: 'Autorizada', protocolo: '135260098765435' },
      { id: 'nf105', numero: '000.000.119', serie: '1', modelo: '58', tipo: 'mdfe', chave: '35261012345678000190580010000001191007890123', destNome: 'Manifesto de Cargas Pátio Diesel - SP/PR', destDoc: '12.345.678/0001-90', destFone: '', cfop: '5353 - Prestação de transporte', vendaId: '', vendaCod: 'MDF-119', emissao: hoje() + ' 08:00', total: 18500.00, situacao: 'Autorizada', protocolo: '135260098765436' }
    ];
  }

  const subAbaFiscal = S.ui.subAbaFiscal || 'nfe';
  const documentos = typeof filtrarPorMesUi === 'function' ? filtrarPorMesUi(S.documentosFiscais || [], 'emissao', 'fiscal') : (S.documentosFiscais || []);
  const busca = (S.ui.buscaFiscal || '').toLowerCase().trim();

  let filtrados = documentos;
  if (subAbaFiscal === 'nfe') filtrados = filtrados.filter(d => d.tipo === 'nfe' || d.modelo === '55');
  else if (subAbaFiscal === 'nfce') filtrados = filtrados.filter(d => d.tipo === 'nfce' || d.modelo === '65');
  else if (subAbaFiscal === 'nfse') filtrados = filtrados.filter(d => d.tipo === 'nfse' || d.modelo === 'NFS-e');
  else if (subAbaFiscal === 'mdfe') filtrados = filtrados.filter(d => d.tipo === 'mdfe' || d.modelo === '58');
  else if (subAbaFiscal === 'eventos') filtrados = [];
  else if (subAbaFiscal === 'recebidas') {
    filtrados = (S.compras || []).map(c => ({
      numero: c.num || 'S/N', serie: c.serie || '1', destNome: c.fornecedorNome || 'Fornecedor',
      destDoc: c.fornecedorDoc || '', cfop: '1102 - Compra para comercialização',
      vendaCod: c.codigo || c.id, emissao: dataBR(c.data || hoje()), total: c.total || 0, situacao: 'Autorizada'
    }));
  }

  if (busca && subAbaFiscal !== 'configuracoes') {
    filtrados = filtrados.filter(d =>
      (d.numero || '').toLowerCase().includes(busca) || (d.destNome || '').toLowerCase().includes(busca) ||
      (d.destDoc || '').toLowerCase().includes(busca) || (d.vendaCod || '').toLowerCase().includes(busca) ||
      (d.cfop || '').toLowerCase().includes(busca)
    );
  }
  const rotuloMes = typeof obterRotuloMesUi === 'function' ? obterRotuloMesUi('fiscal') : hoje().slice(0, 7);

  return `
  <div class="folder-tabs" style="margin-bottom:14px">
    <button class="folder-tab ${subAbaFiscal === 'nfe' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='nfe';render()">${ico('doc', 14)} <span>NF-E (MOD 55)</span></button>
    <button class="folder-tab ${subAbaFiscal === 'nfce' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='nfce';render()">${ico('carrinho', 14)} <span>NFC-E (MOD 65)</span></button>
    <button class="folder-tab ${subAbaFiscal === 'nfse' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='nfse';render()">${ico('livro', 14)} <span>NFS-E (SERVIÇOS)</span></button>
    <button class="folder-tab ${subAbaFiscal === 'mdfe' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='mdfe';render()">${ico('caminhao', 14)} <span>MDF-E</span></button>
    <button class="folder-tab ${subAbaFiscal === 'eventos' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='eventos';render()">${ico('relatorios', 14)} <span>NF EVENTOS (CC-E)</span></button>
    <button class="folder-tab ${subAbaFiscal === 'recebidas' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='recebidas';render()">${ico('caixa', 14)} <span>RECEBIDAS (ENTRADA)</span></button>
    <button class="folder-tab ${subAbaFiscal === 'xml_destinatario' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='xml_destinatario';render()">${ico('doc', 14)} <span>XMLS RECEBIDOS (CONTRA CNPJ)</span></button>
    <button class="folder-tab ${subAbaFiscal === 'configuracoes' ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='configuracoes';render()">${ico('cfg', 14)} <span>CONFIGURAÇÕES SEFAZ</span></button>
  </div>

  ${subAbaFiscal === 'configuracoes' ? (typeof viewFiscal === 'function' ? viewFiscal() : '') : subAbaFiscal === 'xml_destinatario' ? (typeof viewFiscalXmlDistribuicao === 'function' ? viewFiscalXmlDistribuicao() : '') : `
    <div class="barra-acoes-lote">
      <div class="barra-acoes-grupo">
        <button class="btn btn-primario" onclick="abrirModalNovaNFe()">${ico('mais', 14)} + Nova ${subAbaFiscal.toUpperCase()}</button>
        <button class="btn btn-secundario" onclick="consultarStatusSefazReal()" title="Verificar conexão real SEFAZ e Certificado A1">${ico('check', 14)} Status SEFAZ</button>
        <button class="btn btn-neutro" onclick="acaoFiscal('cancelar')" style="color:var(--tijolo-texto)">${ico('lixo', 14)} Cancelar</button>
        <button class="btn btn-neutro" onclick="acaoFiscal('inutilizar')">${ico('relogio', 14)} Inutilizar</button>
        <button class="btn btn-neutro" onclick="acaoFiscal('whatsapp')" style="color:var(--verde-texto)">${ico('zap', 14)} WhatsApp</button>
        <button class="btn btn-neutro" onclick="window.print()">${ico('impressora', 14)} Imprimir DANFE</button>
        <select class="campo" onchange="acaoFiscalUtilitario(this.value);this.selectedIndex=0;" style="width:auto;height:34px;font-size:12.5px">
          <option value="">Utilitários ▾</option>
          <option value="zip">Exportar Lote XML/JSON do Mês</option>
          <option value="cce">Emitir Carta de Correção (CC-e)</option>
          <option value="sefaz">Consultar Chave no Portal Nacional</option>
          <option value="contador">Pacote para Contabilidade</option>
        </select>
      </div>

      <div class="navegador-periodo">
        <button type="button" class="btn-periodo-nav" onclick="if(typeof alterarMesUi==='function')alterarMesUi('fiscal',-1)">◀</button>
        <span class="periodo-label">${esc(rotuloMes)}</span>
        <button type="button" class="btn-periodo-nav" onclick="if(typeof alterarMesUi==='function')alterarMesUi('fiscal',1)">▶</button>
        <button type="button" onclick="if(typeof resetarMesUi==='function')resetarMesUi('fiscal')">Todos</button>
      </div>
    </div>

    <div style="margin-bottom:12px">
      <input type="text" class="campo-texto" placeholder="Buscar por Nº NF-e, Razão Social, CNPJ/CPF, CFOP ou Pedido/OS..."
             value="${esc(S.ui.buscaFiscal || '')}" oninput="S.ui.buscaFiscal=this.value;render()" style="width:100%;max-width:540px;height:38px">
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <div class="tabela-responsiva">
        <table class="tabela-densa">
          <thead>
            <tr>
              <th style="width:36px;text-align:center"><input type="checkbox" onchange="document.querySelectorAll('.chk-fiscal').forEach(c=>c.checked=this.checked)"></th>
              <th style="width:130px">NF-e</th><th>Destinatário</th><th style="width:70px;text-align:center">Série</th>
              <th>CFOP</th><th style="width:110px;text-align:center">Venda / OS</th><th style="width:130px">Emissão</th>
              <th style="width:120px;text-align:right">Total (R$)</th><th style="width:120px;text-align:center">Situação</th><th style="width:130px;text-align:center">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${filtrados.length === 0 ? `
              <tr><td colspan="10" style="text-align:center;padding:36px;color:var(--texto-suave)">Nenhum documento fiscal encontrado nesta categoria.</td></tr>
            ` : filtrados.map(d => {
              const sit = d.situacao || 'Autorizada';
              const badgeClass = sit === 'Autorizada' ? 'badge-sucesso' : (sit === 'Cancelada' ? 'badge-perigo' : 'badge-alerta');
              return `
              <tr>
                <td style="text-align:center"><input type="checkbox" class="chk-fiscal" value="${d.id || d.numero}" data-fone="${d.destFone || ''}" data-dest="${esc(d.destNome)}" data-num="${d.numero}"></td>
                <td class="mono"><b>#${esc(d.numero)}</b>${d.modelo ? `<div class="mini">Mod ${esc(d.modelo)}</div>` : ''}</td>
                <td><b>${esc(d.destNome)}</b>${d.destDoc ? `<div class="mini mono">${esc(d.destDoc)}</div>` : ''}</td>
                <td style="text-align:center">${esc(d.serie || '1')}</td>
                <td><span class="selo">${esc(d.cfop || '5102')}</span></td>
                <td style="text-align:center">${d.vendaCod ? `<a href="javascript:void(0)" onclick="S.ui.view='vendas';render()">#${esc(d.vendaCod)}</a>` : '—'}</td>
                <td>${esc(d.emissao || hoje())}</td>
                <td style="text-align:right;font-weight:700" class="mono">${brl(d.total || 0)}</td>
                <td style="text-align:center"><span class="badge-vivid ${badgeClass}">${sit}</span></td>
                <td style="text-align:center">
                  <div style="display:inline-flex;gap:4px">
                    <button class="btn btn-secundario btn-pequeno" onclick="imprimirDanfe('${d.id || d.numero}')">${ico('impressora', 12)} PDF</button>
                    ${d.destFone ? `<button class="btn btn-sucesso btn-pequeno" onclick="enviarNfeWhatsApp('${d.numero}','${d.destFone}','${esc(d.destNome)}')">${ico('zap', 12)}</button>` : ''}
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `}
  `;
}

async function consultarStatusSefazReal() {
  const retorno = typeof abrirTelaRetornoOperacao === 'function' ? abrirTelaRetornoOperacao : null;
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  let cfgSrv = null;
  try {
    const r = await fetch('/api/fiscal/config', { headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao() : {} });
    if (r.ok) cfgSrv = await r.json();
  } catch (_) {}

  const okProd = Boolean(diag.cnpjValido && diag.certificadoA1 && (diag.provedorFiscal || (cfgSrv && cfgSrv.hasProviderToken)));
  if (retorno) {
    retorno({
      titulo: 'Diagnóstico de Conexão SEFAZ & Provedor Fiscal',
      status: okProd ? 'sucesso' : 'pendente',
      statusLabel: okProd ? 'Pronto p/ Transmissão' : 'Configuração Pendente',
      mensagem: okProd
        ? 'Credenciais fiscais, CNPJ e Certificado A1 localizados.'
        : 'A transmissão oficial na SEFAZ exige CNPJ, Certificado Digital A1 (.pfx) e token Focus NF-e ativo no servidor.',
      requisitos: [
        { label: 'CNPJ Emitente', ok: diag.cnpjValido || Boolean(cfgSrv && cfgSrv.cnpj), detalhe: (cfgSrv && cfgSrv.cnpj) || diag.cnpj || 'Não configurado' },
        { label: 'Certificado Digital A1 (.pfx)', ok: diag.certificadoA1, detalhe: diag.certificadoNome || 'Arquivo .pfx e senha pendentes' },
        { label: 'Token Provedor (Focus NF-e no servidor)', ok: Boolean((cfgSrv && cfgSrv.hasProviderToken) || diag.provedorFiscal), detalhe: (cfgSrv && cfgSrv.ambiente) || 'Homologação' }
      ],
      acoes: [
        { label: 'Configurar SEFAZ & Certificado A1', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' },
        { label: 'Abrir Central XMLs Oficiais', onclick: "fecharModalGenerico();document.querySelector('#patio-fiscal .launcher')?.click()", estilo: 'btn-secundario' }
      ]
    });
  }
}

function selecionarCertificadoA1(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  if (!/\.(pfx|p12)$/i.test(file.name)) {
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({ titulo: 'Formato Inválido', status: 'erro', mensagem: 'Selecione um arquivo de Certificado Digital A1 (.pfx ou .p12).' });
    }
    return;
  }
  S.cfg = S.cfg || {};
  S.cfg.certificadoA1Nome = file.name;
  S.cfg.certificadoA1Tamanho = file.size;
  S.cfg.certificadoA1CarregadoEm = new Date().toISOString();
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: 'Certificado Digital A1 Vinculado',
      status: S.cfg.senhaCertificado ? 'simulacao' : 'pendente',
      mensagem: `Arquivo "${file.name}" (${Math.round(file.size / 1024)} KB) selecionado. Para emissão real em produção, informe também a senha e cadastre o token Focus NF-e no servidor.`,
      acoes: [{ label: 'Verificar Status SEFAZ', onclick: 'consultarStatusSefazReal()', estilo: 'btn-primario' }]
    });
  }
}

function abrirModalNovaNFe() {
  const proximoNumero = (S.cfg && S.cfg.numeroNfe) || 1430;
  abrirModalGenerico(`
    <div style="padding:20px;max-width:540px;width:100%;background:#ffffff;border-radius:10px">
      <h3 style="margin:0 0 12px 0;font-size:16px">Emissão de NF-e (Modelo 55) — Rascunho</h3>
      <div style="display:flex;flex-direction:column;gap:12px">
        <div>
          <label class="rotulo">Origem da Nota Fiscal:</label>
          <select id="nfe_origem" class="campo"><option value="v101">Venda Balcão #V-101</option><option value="avulsa">Emissão Avulsa</option></select>
        </div>
        <div class="grid-2">
          <div><label class="rotulo">Série:</label><input type="text" class="campo-texto" value="1" readonly style="width:100%"></div>
          <div><label class="rotulo">Número NF-e:</label><input type="text" class="campo-texto" value="${proximoNumero}" readonly style="width:100%"></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
          <button class="btn btn-neutro" onclick="fecharModalGenerico()">Cancelar</button>
          <button class="btn btn-primario" onclick="transmitirNFe(${proximoNumero})">Gerar Rascunho & Verificar SEFAZ</button>
        </div>
      </div>
    </div>`);
}

function transmitirNFe(num) {
  S.documentosFiscais = S.documentosFiscais || [];
  S.documentosFiscais.unshift({
    id: 'nf' + Date.now(), numero: '000.001.' + num, serie: '1', modelo: '55', tipo: 'nfe',
    destNome: 'Cliente Balcão', cfop: '5102', vendaCod: 'V-' + num,
    emissao: hoje() + ' ' + new Date().toLocaleTimeString().slice(0, 5), total: 0, situacao: 'Rascunho Local'
  });
  if (S.cfg) S.cfg.numeroNfe = num + 1;
  if (typeof salvarLocal === 'function') salvarLocal();
  if (typeof render === 'function') render();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: `NF-e #${num} Registrada como Rascunho Local`,
      status: 'pendente',
      mensagem: 'Documento salvo localmente como rascunho. A transmissão oficial à SEFAZ requer Certificado A1 + Token Focus NF-e no servidor.',
      acoes: [{ label: 'Ver Diagnóstico SEFAZ', onclick: 'consultarStatusSefazReal()', estilo: 'btn-primario' }]
    });
  }
}

function acaoFiscal(acao) {
  const selecionados = Array.from(document.querySelectorAll('.chk-fiscal:checked'));
  if (!selecionados.length) {
    torrar('Selecione uma nota fiscal na tabela para executar a ação.', 'alerta');
    return;
  }
  if (acao === 'whatsapp') {
    enviarNfeWhatsApp(selecionados[0].dataset.num || '101', selecionados[0].dataset.fone || '11988887777', selecionados[0].dataset.dest || 'Cliente');
    return;
  }
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: acao === 'cancelar' ? 'Cancelamento de NF-e via SEFAZ' : 'Inutilização de Numeração SEFAZ',
      status: 'pendente',
      mensagem: 'Eventos fiscais oficiais exigem token do provedor Focus NF-e e Certificado A1 configurados na instalação.',
      acoes: [{ label: 'Verificar Status SEFAZ', onclick: 'consultarStatusSefazReal()', estilo: 'btn-primario' }]
    });
  }
}

function acaoFiscalUtilitario(val) {
  if (!val) return;
  if (val === 'sefaz') { window.open('https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx', '_blank'); return; }
  if (val === 'zip' || val === 'contador') {
    const blob = new Blob([JSON.stringify(S.documentosFiscais || [], null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `lote-fiscal-${hoje()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({ titulo: 'Exportação Fiscal Gerada', status: 'sucesso', mensagem: `Lote com ${(S.documentosFiscais || []).length} documento(s) baixado para conferência contábil.` });
    }
    return;
  }
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: 'Carta de Correção Eletrônica (CC-e)',
      status: 'pendente',
      mensagem: 'O envio de CC-e para a SEFAZ requer Certificado Digital A1 e provedor Focus NF-e ativo.',
      acoes: [{ label: 'Configurar SEFAZ', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' }]
    });
  }
}

function imprimirDanfe() { window.print(); }

function enviarNfeWhatsApp(num, fone, dest) {
  const msg = encodeURIComponent(`Olá, ${dest}! Segue a Nota Fiscal Nº ${num}.`);
  window.open(`https://wa.me/55${String(fone).replace(/\D/g, '')}?text=${msg}`, '_blank');
}

function viewFiscal() {
  const c = S.cfg || {};
  return `
  <div class="card card-p" style="max-width:800px;margin:0 auto">
    <div class="entre" style="margin-bottom:16px;border-bottom:1px solid var(--borda-suave);padding-bottom:12px">
      <h3 style="font-size:16px;margin:0">Configuração de Emissão Fiscal (NFe/NFCe)</h3>
      <button type="button" class="btn btn-secundario btn-pequeno" onclick="consultarStatusSefazReal()">Diagnosticar SEFAZ</button>
    </div>
    <div class="grid-2" style="margin-bottom:20px">
      <div><label class="mini">Ambiente Sefaz</label>
        <select class="campo-texto" data-act="cfg" data-c="ambienteNfe" style="width:100%">
          <option ${c.ambienteNfe==='Homologação (Teste)'?'selected':''}>Homologação (Teste)</option>
          <option ${c.ambienteNfe==='Produção'?'selected':''}>Produção</option>
        </select>
      </div>
      <div><label class="mini">Série Padrão (NFe)</label><input type="text" class="campo-texto" data-act="cfg" data-c="serieNfe" value="${esc(c.serieNfe||'1')}" style="width:100%"></div>
      <div><label class="mini">Próximo Número NFe</label><input type="number" class="campo-texto" data-act="cfg" data-c="numeroNfe" value="${c.numeroNfe||1}" style="width:100%"></div>
      <div><label class="mini">CFOP Padrão de Venda</label><input type="text" class="campo-texto" data-act="cfg" data-c="cfopPadrao" value="${esc(c.cfopPadrao||'5102')}" style="width:100%"></div>
    </div>
    <div style="font-weight:700;font-size:14px;margin-bottom:10px">Certificado Digital (A1):</div>
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="padding:18px;border:2px dashed var(--aco-300);border-radius:8px;text-align:center;flex:1;min-width:220px;background:var(--bg-subtle)">
        <div class="mini">${c.certificadoA1Nome ? `Arquivo: <b>${esc(c.certificadoA1Nome)}</b>` : 'Selecione seu arquivo .pfx ou .p12'}</div>
        <input type="file" id="input-cert-a1-pfx" accept=".pfx,.p12" style="display:none" onchange="selecionarCertificadoA1(this)">
        <button type="button" class="btn btn-secundario btn-pequeno" style="margin-top:8px" onclick="document.getElementById('input-cert-a1-pfx').click()">Selecionar Arquivo (.pfx)</button>
      </div>
      <div style="flex:1;min-width:220px">
        <label class="mini">Senha do Certificado:</label>
        <input type="password" class="campo-texto" data-act="cfg" data-c="senhaCertificado" value="${esc(c.senhaCertificado||'')}" style="width:100%;margin-bottom:8px">
        <span class="selo ${(c.senhaCertificado && c.certificadoA1Nome) ? 'selo-bom' : 'selo-alerta'}">${(c.senhaCertificado && c.certificadoA1Nome) ? 'Certificado Anexado' : 'Pendente (.pfx / senha)'}</span>
      </div>
    </div>
  </div>`;
}

const exportsCadFiscalNFe = {
  viewCentralFiscal, patioFiscalAvailable: true, abrirModalNovaNFe, transmitirNFe,
  acaoFiscal, acaoFiscalUtilitario, imprimirDanfe, enviarNfeWhatsApp, viewFiscal,
  consultarStatusSefazReal, selecionarCertificadoA1
};
if (typeof window !== 'undefined') Object.assign(window, exportsCadFiscalNFe);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsCadFiscalNFe);
