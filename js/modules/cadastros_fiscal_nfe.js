/**
 * Módulo: cadastros_fiscal_nfe.js
 * Pátio-CRM — Central Fiscal: NF-e, NFC-e, NFS-e, MDF-e, Transmissão SEFAZ e Certificados A1
 * Arquitetura Modular (< 350 linhas).
 */

function viewCentralFiscal() {
  if (!Array.isArray(S.documentosFiscais)) {
    S.documentosFiscais = [];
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

  const abasFiscais = [
    ['nfe', 'doc', 'NF-E (MOD 55)'], ['nfce', 'carrinho', 'NFC-E (MOD 65)'], ['nfse', 'livro', 'NFS-E (SERVIÇOS)'],
    ['mdfe', 'caminhao', 'MDF-E'], ['eventos', 'relatorios', 'NF EVENTOS (CC-E)'], ['recebidas', 'caixa', 'RECEBIDAS (ENTRADA)'],
    ['xml_destinatario', 'doc', 'XMLS RECEBIDOS (CONTRA CNPJ)'], ['configuracoes', 'cfg', 'CONFIGURAÇÕES SEFAZ']
  ];
  return `
  <div class="folder-tabs" style="margin-bottom:14px">
    ${abasFiscais.map(([k, ic, lbl]) => `<button class="folder-tab ${subAbaFiscal === k ? 'ativo' : ''}" onclick="S.ui.subAbaFiscal='${k}';render()">${ico(ic, 14)} <span>${lbl}</span></button>`).join('')}
  </div>

  ${subAbaFiscal === 'configuracoes' ? (typeof viewFiscal === 'function' ? viewFiscal() : '') : subAbaFiscal === 'xml_destinatario' ? (typeof viewFiscalXmlDistribuicao === 'function' ? viewFiscalXmlDistribuicao() : '') : `
    <div class="barra-acoes-lote">
      <div class="barra-acoes-grupo">
        <button class="btn btn-primario" onclick="abrirModalNovaNFe()">${ico('mais', 14)} + Nova ${subAbaFiscal.toUpperCase()}</button>
        <button class="btn btn-secundario" onclick="sincronizarDocumentosFiscaisServidor()" title="Carregar documentos reais do servidor">${ico('relogio', 14)} Sincronizar</button>
        <button class="btn btn-secundario" onclick="consultarStatusSefazReal()" title="Verificar conexão real SEFAZ e Certificado A1">${ico('check', 14)} Status SEFAZ</button>
        <button class="btn btn-neutro" onclick="acaoFiscal('cancelar')" style="color:var(--tijolo-texto)">${ico('lixo', 14)} Cancelar</button>
        <button class="btn btn-neutro" onclick="acaoFiscal('inutilizar')">${ico('relogio', 14)} Inutilizar</button>
        <button class="btn btn-neutro" onclick="acaoFiscal('whatsapp')" style="color:var(--verde-texto)">${ico('zap', 14)} WhatsApp</button>
        <button class="btn btn-neutro" onclick="window.print()">${ico('impressora', 14)} Imprimir DANFE</button>
        <select class="campo" onchange="acaoFiscalUtilitario(this.value);this.selectedIndex=0;" style="width:auto;height:34px;font-size:12.5px">
          <option value="">Utilitários ▾</option><option value="zip">Exportar Lote XML/JSON do Mês</option>
          <option value="cce">Emitir Carta de Correção (CC-e)</option><option value="sefaz">Consultar Chave no Portal Nacional</option><option value="contador">Pacote para Contabilidade</option>
        </select>
      </div>
      <div class="navegador-periodo">
        <button type="button" class="btn-periodo-nav" onclick="if(typeof alterarMesUi==='function')alterarMesUi('fiscal',-1)">◀</button>
        <span class="periodo-label">${esc(rotuloMes)}</span>
        <button type="button" class="btn-periodo-nav" onclick="if(typeof alterarMesUi==='function')alterarMesUi('fiscal',1)">▶</button>
        <button type="button" onclick="if(typeof resetarMesUi==='function')resetarMesUi('fiscal')">Todos</button>
      </div>
    </div>
    <div style="margin-bottom:12px"><input type="text" class="campo-texto" placeholder="Buscar por Nº NF-e, Razão Social, CNPJ/CPF, CFOP ou Pedido/OS..." value="${esc(S.ui.buscaFiscal || '')}" oninput="S.ui.buscaFiscal=this.value;render()" style="width:100%;max-width:540px;height:38px"></div>
    <div class="card" style="padding:0;overflow:hidden"><div class="tabela-responsiva"><table class="tabela-densa">
      <thead><tr><th style="width:36px;text-align:center"><input type="checkbox" onchange="document.querySelectorAll('.chk-fiscal').forEach(c=>c.checked=this.checked)"></th><th style="width:130px">NF-e</th><th>Destinatário</th><th style="width:70px;text-align:center">Série</th><th>CFOP</th><th style="width:110px;text-align:center">Venda / OS</th><th style="width:130px">Emissão</th><th style="width:120px;text-align:right">Total (R$)</th><th style="width:120px;text-align:center">Situação</th><th style="width:130px;text-align:center">Ações</th></tr></thead>
      <tbody>
        ${filtrados.length === 0 ? `<tr><td colspan="10" style="text-align:center;padding:36px;color:var(--texto-suave)">Nenhum documento fiscal encontrado nesta categoria.</td></tr>` : filtrados.map(d => {
          const sit = d.situacao || 'Autorizada';
          const badgeClass = sit === 'Autorizada' ? 'badge-sucesso' : (sit === 'Cancelada' ? 'badge-perigo' : 'badge-alerta');
          return `<tr>
            <td style="text-align:center"><input type="checkbox" class="chk-fiscal" value="${d.id || d.numero}" data-fone="${d.destFone || ''}" data-dest="${esc(d.destNome)}" data-num="${d.numero}"></td>
            <td class="mono"><b>#${esc(d.numero)}</b>${d.modelo ? `<div class="mini">Mod ${esc(d.modelo)}</div>` : ''}</td>
            <td><b>${esc(d.destNome)}</b>${d.destDoc ? `<div class="mini mono">${esc(d.destDoc)}</div>` : ''}</td>
            <td style="text-align:center">${esc(d.serie || '1')}</td><td><span class="selo">${esc(d.cfop || '5102')}</span></td>
            <td style="text-align:center">${d.vendaCod ? `<a href="javascript:void(0)" onclick="S.ui.view='vendas';render()">#${esc(d.vendaCod)}</a>` : '—'}</td>
            <td>${esc(d.emissao || hoje())}</td><td style="text-align:right;font-weight:700" class="mono">${brl(d.total || 0)}</td>
            <td style="text-align:center"><span class="badge-vivid ${badgeClass}">${sit}</span></td>
            <td style="text-align:center"><div style="display:inline-flex;gap:4px"><button class="btn btn-secundario btn-pequeno" onclick="imprimirDanfe('${d.id || d.numero}')">${ico('impressora', 12)} PDF</button>${d.destFone ? `<button class="btn btn-sucesso btn-pequeno" onclick="enviarNfeWhatsApp('${d.numero}','${d.destFone}','${esc(d.destNome)}')">${ico('zap', 12)}</button>` : ''}</div></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table></div></div>
  `}`;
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
  if (typeof FileReader === 'function') {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const idx = raw.indexOf('base64,');
      if (typeof globalThis !== 'undefined') globalThis.__certA1PendenteBase64 = idx >= 0 ? raw.slice(idx + 7) : raw;
    };
    reader.readAsDataURL(file);
  }
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: 'Certificado Digital A1 Carregado',
      status: 'pendente',
      mensagem: `Arquivo "${file.name}" (${Math.round(file.size / 1024)} KB) pronto para envio ao cofre do servidor. Informe a senha e clique em Salvar Parâmetros Fiscais para criptografar no servidor.`,
      acoes: [{ label: 'Verificar Status SEFAZ', onclick: 'consultarStatusSefazReal()', estilo: 'btn-primario' }]
    });
  }
}

function abrirModalNovaNFe() {
  const proximoNumero = (S.cfg && S.cfg.numeroNfe) || 1;
  const vendasOpts = (Array.isArray(S.vendas) ? S.vendas : []).slice(0, 30).map(v => `<option value="venda:${esc(v.id)}">Venda #${esc(v.codigo || v.num || v.id)}</option>`).join('');
  const osOpts = (Array.isArray(S.os) ? S.os : []).slice(0, 30).map(o => `<option value="${esc(o.id)}">OS #${esc(o.num || o.id)} (${esc(o.placa || 'Sem placa')})</option>`).join('');
  abrirModalGenerico(`<div style="padding:20px;max-width:540px;width:100%;background:#fff;border-radius:10px"><h3 style="margin:0 0 12px 0;font-size:16px">Emissão Fiscal (NF-e 55 / NFC-e 65) — Rascunho</h3><div style="display:flex;flex-direction:column;gap:12px"><div><label class="rotulo">Modelo Fiscal:</label><select id="nfe_modelo" class="campo"><option value="55">55 — NF-e (Peças / Frotista)</option><option value="65">65 — NFC-e (Balcão / PDV)</option></select></div><div><label class="rotulo">Origem da Nota Fiscal:</label><select id="nfe_origem" class="campo">${vendasOpts}${osOpts}<option value="avulsa">Emissão Avulsa</option></select></div><div class="grid-2"><div><label class="rotulo">Série:</label><input type="text" class="campo-texto" value="${esc((S.cfg && S.cfg.serieNfe) || '1')}" readonly style="width:100%"></div><div><label class="rotulo">Próximo Nº:</label><input type="text" class="campo-texto" value="${proximoNumero}" readonly style="width:100%"></div></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px"><button class="btn btn-neutro" onclick="fecharModalGenerico()">Cancelar</button><button class="btn btn-primario" onclick="transmitirNFe(${proximoNumero})">Gerar Rascunho & Verificar SEFAZ</button></div></div></div>`);
}

async function sincronizarDocumentosFiscaisServidor() {
  const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao() : {};
  const r = await fetch('/api/fiscal/documentos', { headers, credentials: 'same-origin' });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { if (typeof torrar === 'function') torrar(data.error || 'Erro ao carregar documentos fiscais.', 'erro'); return []; }
  const mapSituacao = { autorizado: 'Autorizada', cancelado: 'Cancelada', rejeitado: 'Rejeitada', processando: 'Processando', transmitindo: 'Transmitindo', rascunho: 'Rascunho' };
  const lista = (data.documentos || []).map(d => ({
    id: d.id, numero: String(d.numero || 'Rascunho'), serie: String(d.serie || '1'), modelo: d.modelo || '55',
    tipo: d.modelo === 'NFS-e' ? 'nfse' : (d.modelo === '65' ? 'nfce' : 'nfe'), chave: d.chaveAcesso || '',
    destNome: d.destinatario?.nome || 'Destinatário pendente', destDoc: d.destinatario?.documento || '',
    cfop: d.itens?.[0]?.fiscalInput?.cfop || '5102', vendaCod: d.osId ? 'OS-' + d.osId : '',
    emissao: String(d.updatedAt || d.createdAt || '').slice(0, 16).replace('T', ' '),
    total: Number(d.totais?.valorTotalDocumento || 0), situacao: mapSituacao[d.status] || d.status || 'Rascunho',
    protocolo: d.protocoloAutorizacao || '', danfeUrl: d.danfeUrl || '', xmlOficial: d.xmlOficial || '', _backend: true
  }));
  S.documentosFiscais = lista;
  if (typeof salvarLocal === 'function') salvarLocal();
  if (typeof render === 'function') render();
  return lista;
}

async function transmitirNFe(num) {
  const origem = typeof document !== 'undefined' ? (document.getElementById('nfe_origem')?.value || 'avulsa') : 'avulsa';
  const modelo = typeof document !== 'undefined' ? (document.getElementById('nfe_modelo')?.value || '55') : '55';
  if (String(origem).startsWith('venda:') && typeof gerarNotaDeVendaPdv === 'function') {
    return gerarNotaDeVendaPdv(String(origem).slice(6), modelo);
  }
  const ehOs = Array.isArray(S.os) && S.os.some(o => String(o.id) === String(origem));
  const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
  if (ehOs && typeof fetch === 'function') {
    try {
      const r = await fetch('/api/fiscal/os/' + encodeURIComponent(origem), { method: 'POST', headers, credentials: 'same-origin' });
      const data = await r.json().catch(() => ({}));
      if (r.ok) {
        await sincronizarDocumentosFiscaisServidor();
        if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
        if (typeof abrirTelaRetornoOperacao === 'function') {
          return abrirTelaRetornoOperacao({
            titulo: 'Rascunho(s) Fiscal(is) Gerado(s) no Servidor', status: 'sucesso',
            mensagem: 'Documentos fiscais preparados a partir da OS. Revise e transmita pelo Emissor Fiscal.',
            acoes: [{ label: 'Abrir Emissor Fiscal', onclick: "fecharModalGenerico();document.querySelector('#patio-fiscal .launcher')?.click()", estilo: 'btn-primario' }]
          });
        }
        return;
      }
      if (typeof abrirTelaRetornoOperacao === 'function') {
        return abrirTelaRetornoOperacao({
          titulo: 'Pendência para Geração Fiscal da OS', status: 'alerta',
          mensagem: data.error || `Servidor recusou geração fiscal (HTTP ${r.status}).`,
          acoes: [{ label: 'Configurar SEFAZ', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' }]
        });
      }
      return;
    } catch (e) { if (typeof torrar === 'function') torrar('Erro de rede ao preparar NF-e: ' + e.message, 'erro'); return; }
  }
  if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: `NF-e #${num} — Emissão Avulsa / Diagnóstico`, status: 'pendente',
      mensagem: 'Para emissão avulsa com classificação tributária completa ou transmissão à SEFAZ, utilize o Emissor Fiscal completo.',
      acoes: [{ label: 'Abrir Emissor Fiscal', onclick: "fecharModalGenerico();document.querySelector('#patio-fiscal .launcher')?.click()", estilo: 'btn-primario' }, { label: 'Ver Diagnóstico SEFAZ', onclick: 'consultarStatusSefazReal()', estilo: 'btn-secundario' }]
    });
  }
}

async function acaoFiscal(acao) {
  if (acao === 'inutilizar' && typeof abrirModalInutilizacaoFiscal === 'function') { abrirModalInutilizacaoFiscal(); return; }
  const selecionados = Array.from(document.querySelectorAll('.chk-fiscal:checked'));
  if (!selecionados.length) { torrar('Selecione uma nota fiscal na tabela para executar a ação.', 'alerta'); return; }
  if (acao === 'whatsapp') { enviarNfeWhatsApp(selecionados[0].dataset.num || '101', selecionados[0].dataset.fone || '', selecionados[0].dataset.dest || 'Cliente'); return; }
  const docId = selecionados[0].value;
  const docObj = (S.documentosFiscais || []).find(d => String(d.id || d.numero) === String(docId));
  if (acao === 'cancelar' && docObj && docObj._backend && typeof fetch === 'function') {
    const just = typeof prompt === 'function' ? prompt('Informe a justificativa do cancelamento (mínimo 15 caracteres):', '') : '';
    if (!just || just.trim().length < 15) { torrar('Justificativa deve ter ao menos 15 caracteres.', 'alerta'); return; }
    const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
    const r = await fetch(`/api/fiscal/documentos/${encodeURIComponent(docObj.id)}/cancelar`, { method: 'POST', headers, credentials: 'same-origin', body: JSON.stringify({ justificativa: just.trim() }) });
    const data = await r.json().catch(() => ({}));
    if (r.ok) await sincronizarDocumentosFiscaisServidor();
    if (typeof abrirTelaRetornoOperacao === 'function') {
      return abrirTelaRetornoOperacao({ titulo: r.ok ? 'Cancelamento Registrado' : 'Falha no Cancelamento SEFAZ', status: r.ok ? 'sucesso' : 'erro', mensagem: data.error || data.motivoStatusSefaz || 'Evento processado no servidor.' });
    }
    return;
  }
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: acao === 'cancelar' ? 'Cancelamento de NF-e via SEFAZ' : 'Inutilização de Numeração SEFAZ', status: 'pendente',
      mensagem: 'Eventos fiscais oficiais exigem documento transmitido no servidor, token Focus NF-e e Certificado A1 configurados.',
      acoes: [{ label: 'Verificar Status SEFAZ', onclick: 'consultarStatusSefazReal()', estilo: 'btn-primario' }]
    });
  }
}

async function acaoFiscalUtilitario(val) {
  if (!val) return;
  if (val === 'sefaz') { window.open('https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx', '_blank'); return; }
  if (val === 'zip' || val === 'contador') { if (typeof baixarPacoteContadorZip === 'function') return baixarPacoteContadorZip(); return; }
  const sel = document.querySelector('.chk-fiscal:checked');
  const docObj = sel && (S.documentosFiscais || []).find(d => String(d.id || d.numero) === String(sel.value));
  if (val === 'cce' && docObj && docObj._backend && typeof fetch === 'function') {
    const corr = typeof prompt === 'function' ? prompt('Texto da Carta de Correção (CC-e):', '') : '';
    if (!corr || corr.trim().length < 15) { torrar('Informe o texto da correção (mínimo 15 caracteres).', 'alerta'); return; }
    const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
    const r = await fetch(`/api/fiscal/documentos/${encodeURIComponent(docObj.id)}/cce`, { method: 'POST', headers, credentials: 'same-origin', body: JSON.stringify({ correcao: corr.trim() }) });
    const data = await r.json().catch(() => ({}));
    if (typeof abrirTelaRetornoOperacao === 'function') return abrirTelaRetornoOperacao({ titulo: r.ok ? 'CC-e Enviada' : 'Falha na CC-e', status: r.ok ? 'sucesso' : 'erro', mensagem: data.error || data.motivoStatus || 'Retorno registrado.' });
    return;
  }
  if (typeof abrirTelaRetornoOperacao === 'function') {
    abrirTelaRetornoOperacao({
      titulo: 'Carta de Correção Eletrônica (CC-e)', status: 'pendente',
      mensagem: 'O envio de CC-e para a SEFAZ requer documento autorizado no servidor, Certificado Digital A1 e provedor Focus NF-e ativo.',
      acoes: [{ label: 'Configurar SEFAZ', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' }]
    });
  }
}

async function imprimirDanfe(docId) {
  const docObj = (S.documentosFiscais || []).find(d => String(d.id || d.numero) === String(docId));
  if (docObj && docObj._backend && docObj.danfeUrl && typeof fetch === 'function') {
    try {
      const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao() : {};
      const r = await fetch(`/api/fiscal/documentos/${encodeURIComponent(docObj.id)}/pdf`, { headers, credentials: 'same-origin' });
      if (r.ok) { const u = URL.createObjectURL(await r.blob()); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 30000); return; }
    } catch (_) {}
  }
  window.print();
}

function enviarNfeWhatsApp(num, fone, dest) {
  const msg = encodeURIComponent(`Olá, ${dest}! Segue a Nota Fiscal Nº ${num}.`);
  window.open(`https://wa.me/55${String(fone).replace(/\D/g, '')}?text=${msg}`, '_blank');
}

function viewFiscal() {
  const c = S.cfg || {}, cofre = c.fiscalCofre || {};
  const certOk = Boolean(cofre.hasCertA1 || c.certificadoA1Nome), senhaOk = Boolean(cofre.hasCertPassword);
  return `<div class="card card-p" style="max-width:800px;margin:0 auto">
    <div class="entre" style="margin-bottom:16px;border-bottom:1px solid var(--borda-suave);padding-bottom:12px">
      <h3 style="font-size:16px;margin:0">Configuração de Emissão Fiscal (NFe/NFCe)</h3>
      <button type="button" class="btn btn-secundario btn-pequeno" onclick="consultarStatusSefazReal()">Diagnosticar SEFAZ</button>
    </div>
    <div class="grid-2" style="margin-bottom:20px">
      <div><label class="mini">Ambiente Sefaz</label><select id="cfg_fisc_ambiente" class="campo-texto" data-act="cfg" data-c="ambienteNfe" style="width:100%"><option ${c.ambienteNfe==='Homologação (Teste)'?'selected':''}>Homologação (Teste)</option><option ${c.ambienteNfe==='Produção'?'selected':''}>Produção</option></select></div>
      <div><label class="mini">Série Padrão (NFe)</label><input id="cfg_fisc_serie" type="text" class="campo-texto" data-act="cfg" data-c="serieNfe" value="${esc(c.serieNfe||'1')}" style="width:100%"></div>
      <div><label class="mini">Próximo Número NFe</label><input id="cfg_fisc_numero" type="number" class="campo-texto" data-act="cfg" data-c="numeroNfe" value="${c.numeroNfe||1}" style="width:100%"></div>
      <div><label class="mini">CFOP Padrão de Venda</label><input id="cfg_fisc_cfop" type="text" class="campo-texto" data-act="cfg" data-c="cfopPadrao" value="${esc(c.cfopPadrao||'5102')}" style="width:100%"></div>
    </div>
    <div style="font-weight:700;font-size:14px;margin-bottom:10px">Certificado Digital (A1):</div>
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="padding:18px;border:2px dashed var(--aco-300);border-radius:8px;text-align:center;flex:1;min-width:220px;background:var(--bg-subtle)">
        <div class="mini">${c.certificadoA1Nome ? `Arquivo: <b>${esc(c.certificadoA1Nome)}</b>` : (cofre.hasCertA1 ? 'Certificado custodiado no cofre' : 'Selecione seu arquivo .pfx ou .p12')}</div>
        <input type="file" id="input-cert-a1-pfx" accept=".pfx,.p12" style="display:none" onchange="selecionarCertificadoA1(this)">
        <button type="button" class="btn btn-secundario btn-pequeno" style="margin-top:8px" onclick="document.getElementById('input-cert-a1-pfx').click()">Selecionar Arquivo (.pfx)</button>
      </div>
      <div style="flex:1;min-width:220px">
        <label class="mini">Senha do Certificado (enviada ao cofre):</label>
        <input type="password" id="cfg_fisc_senha_cert" class="campo-texto" value="" placeholder="${senhaOk ? 'Senha protegida no cofre (digite para alterar)' : 'Informe a senha do certificado A1'}" autocomplete="new-password" style="width:100%;margin-bottom:8px">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="selo ${(certOk && senhaOk) ? 'selo-bom' : 'selo-alerta'}">${(certOk && senhaOk) ? 'Custodiado no Cofre' : 'Pendente (.pfx / senha)'}</span><button type="button" class="btn btn-primario btn-pequeno" onclick="if(typeof salvarConfigFiscalForm==='function')salvarConfigFiscalForm()">Salvar no Cofre Fiscal</button></div>
      </div>
    </div>
  </div>`;
}

const exportsCadFiscalNFe = {
  viewCentralFiscal, patioFiscalAvailable: true, abrirModalNovaNFe, transmitirNFe,
  sincronizarDocumentosFiscaisServidor, acaoFiscal, acaoFiscalUtilitario, imprimirDanfe,
  enviarNfeWhatsApp, viewFiscal, consultarStatusSefazReal, selecionarCertificadoA1
};
if (typeof window !== 'undefined') Object.assign(window, exportsCadFiscalNFe);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsCadFiscalNFe);
