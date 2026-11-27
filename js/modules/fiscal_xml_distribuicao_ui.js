/**
 * Módulo: fiscal_xml_distribuicao_ui.js
 * Pátio-CRM — Interface da Aba "XMLs Recebidos (Contra CNPJ)" no Módulo Fiscal SPA
 * Arquitetura Modular (< 250 linhas).
 */

(function (global) {
  'use strict';

  function _requisitosSefazXml(data = {}) {
    const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
    return [
      { label: 'CNPJ Ativo da Oficina', ok: diag.cnpjValido || Boolean(data.cnpjConsultado), detalhe: data.cnpjConsultado || diag.cnpj || 'Não configurado' },
      { label: 'Certificado Digital A1 (.pfx)', ok: Boolean(data.certificadoA1Configurado ?? diag.certificadoA1), detalhe: diag.certificadoNome || 'Necessário para captura oficial na Receita' },
      { label: 'Token Provedor Fiscal / SEFAZ', ok: Boolean(data.provedorFocusConfigurado ?? diag.provedorFiscal), detalhe: 'Provisionado no servidor via FISCAL_FOCUS_TOKENS' }
    ];
  }

  async function sincronizarXmlsSefazFrontend() {
    const retorno = typeof abrirTelaRetornoOperacao === 'function' ? abrirTelaRetornoOperacao : null;
    if (retorno) {
      retorno({
        titulo: 'Sincronização SEFAZ DF-e',
        status: 'carregando',
        statusLabel: 'Consultando SEFAZ',
        mensagem: 'Consultando documentos fiscais emitidos contra o CNPJ da oficina...'
      });
    }
    try {
      const r = await fetch('/api/fiscal/nfe/buscar-xml-destinatario', {
        method: 'POST',
        headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' }
      });
      const data = await r.json().catch(() => ({}));
      const requisitos = _requisitosSefazXml(data);

      if (!r.ok || !data.success) {
        if (retorno) {
          retorno({
            titulo: 'Sincronização SEFAZ Interrompida',
            status: data.code === 'CNPJ_NAO_CONFIGURADO' ? 'pendente' : 'erro',
            mensagem: data.error || 'Erro ao sincronizar XMLs na SEFAZ.',
            requisitos,
            acoes: [{ label: 'Configurar CNPJ & Certificado A1', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' }]
          });
        } else if (typeof torrar === 'function') {
          torrar(data.error || 'Erro ao sincronizar XMLs na SEFAZ.', 'erro');
        }
        return;
      }

      if (typeof S !== 'undefined' && S && Array.isArray(data.xmls)) S.fiscalXmlsRecebidos = data.xmls;
      if (typeof carregarEstado === 'function') await carregarEstado();
      if (typeof render === 'function') render();

      if (retorno) {
        retorno({
          titulo: `Sincronização Concluída — CNPJ ${data.cnpjConsultado || ''}`,
          status: data.modoIntegracao === 'simulacao_homologacao' ? 'simulacao' : 'sucesso',
          mensagem: data.avisoIntegracao || `${data.novosCapturados || 0} novo(s) XML(s) capturado(s).`,
          requisitos,
          detalhes: [`Total na fila de importação: ${(data.xmls || []).length} XML(s).`],
          acoes: [{ label: 'Configurar SEFAZ / Certificado A1', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-secundario' }]
        });
      } else if (typeof torrar === 'function') {
        torrar(`Sincronização concluída! ${data.novosCapturados || 0} novo(s) XML(s).`, 'sucesso');
      }
    } catch (_) {
      if (retorno) {
        retorno({
          titulo: 'Falha de Rede na Consulta SEFAZ',
          status: 'erro',
          mensagem: 'Não foi possível comunicar com o endpoint /api/fiscal/nfe/buscar-xml-destinatario.'
        });
      }
    }
  }

  async function importarXmlDiretoFrontend(chave) {
    const retorno = typeof abrirTelaRetornoOperacao === 'function' ? abrirTelaRetornoOperacao : null;
    try {
      const r = await fetch('/api/fiscal/nfe/importar-xml', {
        method: 'POST',
        headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chave })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.success) {
        if (retorno) {
          retorno({ titulo: 'Falha ao Importar XML', status: 'erro', mensagem: data.error || 'Erro ao importar XML para estoque e financeiro.' });
        }
        return;
      }
      if (typeof carregarEstado === 'function') await carregarEstado();
      if (typeof render === 'function') render();

      if (retorno) {
        const cmpList = Array.isArray(data.cmpAtualizados)
          ? data.cmpAtualizados.map(c => `${c.nome}: estoque ${c.estoqueAnterior} → ${c.novoEstoque} · CMP ${typeof brl === 'function' ? brl(c.novoCustoCMP) : c.novoCustoCMP}`)
          : [];
        retorno({
          titulo: `NF-e #${data.numero || ''} Importada com Sucesso`,
          status: 'sucesso',
          mensagem: data.mensagem || `Estoque atualizado (${data.itensImportados || 0} itens com recálculo de CMP) e título em Contas a Pagar gerado.`,
          detalhes: cmpList
        });
      } else if (typeof torrar === 'function') {
        torrar(`NF-e importada! ${data.itensImportados || 0} peças atualizadas.`, 'sucesso');
      }
    } catch (_) {
      if (retorno) retorno({ titulo: 'Erro de Rede', status: 'erro', mensagem: 'Falha ao importar XML selecionado.' });
    }
  }

  function viewFiscalXmlDistribuicao() {
    const cfg = (S.cfg && S.cfg.empresa) || S.empresa || (S.config && S.config.empresa) || S.emitente || S.cfg || {};
    const cnpj = (cfg.cnpj || cfg.doc || cfg.documento || (S.cfg && S.cfg.cnpj) || (S.empresa && S.empresa.cnpj) || '').replace(/\D/g, '');
    const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
    const xmls = S.fiscalXmlsRecebidos || [];

    return `
    <div class="card card-p" style="margin-bottom:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
        <div>
          <h3 style="margin:0 0 4px 0;font-size:16px">XMLs Recebidos (Manifestação / Distribuição DF-e)</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">
            <span class="selo ${cnpj ? 'selo-bom' : 'selo-perigo'}">CNPJ: ${cnpj || 'Não configurado'}</span>
            <span class="selo ${diag.certificadoA1 ? 'selo-bom' : 'selo-alerta'}">Certificado A1: ${diag.certificadoA1 ? 'Anexado' : 'Pendente'}</span>
            <span class="selo ${diag.provedorFiscal ? 'selo-bom' : 'selo-alerta'}">Provedor SEFAZ: ${diag.provedorFiscal ? 'Configurado' : 'Homologação Simulada'}</span>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secundario btn-pequeno" onclick="irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')">Configurar Certificado A1</button>
          <button type="button" class="btn btn-primario" onclick="sincronizarXmlsSefazFrontend()">
            ${ico('nuvem', 14)} Buscar XMLs Emitidos Contra o CNPJ (SEFAZ)
          </button>
        </div>
      </div>
    </div>

    ${!cnpj ? `
      <div class="alert alert-danger" style="margin-bottom:14px">
        <strong>CNPJ da Empresa Não Configurado:</strong> informe o CNPJ na aba <b>CONFIGURAÇÕES SEFAZ</b> ou em <b>Configurações &gt; Geral</b> para buscar notas emitidas contra a oficina.
      </div>
    ` : ''}

    <div class="card" style="padding:0;overflow:hidden">
      <div class="tabela-responsiva">
        <table class="tabela-densa">
          <thead>
            <tr>
              <th style="width:130px">NF-e / Série</th>
              <th>Fornecedor / Emitente</th>
              <th style="width:180px">Chave de Acesso</th>
              <th style="width:110px">Emissão</th>
              <th style="width:120px;text-align:right">Total (R$)</th>
              <th style="width:120px;text-align:center">Situação</th>
              <th style="width:230px;text-align:center">Ação</th>
            </tr>
          </thead>
          <tbody>
            ${xmls.length === 0 ? `
              <tr>
                <td colspan="7" style="text-align:center;padding:36px;color:var(--texto-suave)">
                  Nenhum XML de NF-e capturado ainda. Clique em <b>"Buscar XMLs Emitidos Contra o CNPJ (SEFAZ)"</b> para consultar.
                </td>
              </tr>
            ` : xmls.map(x => `
              <tr>
                <td style="font-weight:700">#${esc(x.numero)} <span class="mini">(${esc(x.serie)})</span></td>
                <td><div style="font-weight:600">${esc(x.fornecedorNome)}</div><div class="mini">CNPJ: ${esc(x.fornecedorCnpj)} · ${esc(x.fornecedorUf || 'BR')}</div></td>
                <td class="mono" style="font-size:11px" title="${esc(x.chave)}">${esc(x.chave.slice(0, 6))}...${esc(x.chave.slice(-8))}</td>
                <td>${esc(x.emissao || '-')}</td>
                <td style="text-align:right;font-weight:700" class="num">${brl(x.valorTotal)}</td>
                <td style="text-align:center"><span class="selo ${x.importado ? 'selo-bom' : 'selo-peca'}">${x.importado ? 'Importado' : 'Disponível'}</span></td>
                <td style="text-align:center">
                  ${x.importado
                    ? '<span class="mini" style="color:var(--verde-texto);font-weight:700">Integrado no Almoxarifado</span>'
                    : `<button type="button" class="btn btn-secundario btn-pequeno" onclick="importarXmlDiretoFrontend('${esc(x.chave)}')">Importar XML para Estoque &amp; Financeiro</button>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  const exportsFiscalXml = {
    sincronizarXmlsSefazFrontend,
    importarXmlDiretoFrontend,
    viewFiscalXmlDistribuicao
  };

  Object.assign(global, exportsFiscalXml);
  if (typeof window !== 'undefined') Object.assign(window, exportsFiscalXml);
})(typeof window !== 'undefined' ? window : globalThis);
