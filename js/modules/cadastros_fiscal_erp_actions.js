/**
 * Módulo: cadastros_fiscal_erp_actions.js
 * TorqOS — Ações ERP Fiscais no Frontend (NFC-e Venda PDV, Inutilização, Manifestação DF-e e Pacote Contador .ZIP)
 * Teto Modular: <= 350 linhas.
 */

function _hdrsFiscalErp(json = false) {
  const base = json ? { 'Content-Type': 'application/json' } : {};
  return typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao(base) : base;
}

async function gerarNotaDeVendaPdv(vendaId, modelo = '65') {
  if (!vendaId || typeof fetch !== 'function') return null;
  try {
    const r = await fetch(`/api/fiscal/vendas/${encodeURIComponent(vendaId)}`, {
      method: 'POST',
      headers: _hdrsFiscalErp(true),
      credentials: 'same-origin',
      body: JSON.stringify({ modelo: modelo === '55' ? '55' : '65' })
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok) {
      if (typeof sincronizarDocumentosFiscaisServidor === 'function') await sincronizarDocumentosFiscaisServidor();
      if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
      if (typeof abrirTelaRetornoOperacao === 'function') {
        abrirTelaRetornoOperacao({
          titulo: `Rascunho ${modelo === '55' ? 'NF-e (55)' : 'NFC-e (65)'} Criado`,
          status: 'sucesso',
          mensagem: 'Documento fiscal preparado no servidor a partir da venda PDV. Revise e transmita na Central Fiscal.',
          acoes: [{ label: 'Ver Central Fiscal', onclick: 'fecharModalGenerico()', estilo: 'btn-primario' }]
        });
      }
      return data;
    }
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({
        titulo: 'Pendência ao Gerar Nota da Venda',
        status: 'alerta',
        mensagem: data.error || `Servidor retornou HTTP ${r.status}.`,
        acoes: [{ label: 'Configurar SEFAZ', onclick: "irParaConfiguracaoModulo('fiscal','subAbaFiscal','configuracoes')", estilo: 'btn-primario' }]
      });
    }
  } catch (err) {
    if (typeof torrar === 'function') torrar('Erro de rede ao gerar nota da venda: ' + err.message, 'erro');
  }
  return null;
}

function abrirModalInutilizacaoFiscal() {
  if (typeof abrirModalGenerico !== 'function') return;
  const seriePadrao = (S && S.cfg && S.cfg.serieNfe) || '1';
  abrirModalGenerico(`<div style="padding:20px;max-width:520px;width:100%;background:#ffffff;border-radius:10px">
    <h3 style="margin:0 0 12px 0;font-size:16px">Inutilizar Numeração SEFAZ (NF-e 55 / NFC-e 65)</h3>
    <div style="display:flex;flex-direction:column;gap:10px">
      <div class="grid-2">
        <div><label class="rotulo">Modelo</label><select id="inut_modelo" class="campo"><option value="55">55 — NF-e</option><option value="65">65 — NFC-e (PDV)</option></select></div>
        <div><label class="rotulo">Série</label><input id="inut_serie" type="text" class="campo-texto" value="${esc(seriePadrao)}" style="width:100%"></div>
      </div>
      <div class="grid-2">
        <div><label class="rotulo">Número Inicial</label><input id="inut_inicio" type="number" min="1" class="campo-texto" placeholder="Ex: 10" style="width:100%"></div>
        <div><label class="rotulo">Número Final</label><input id="inut_fim" type="number" min="1" class="campo-texto" placeholder="Ex: 12" style="width:100%"></div>
      </div>
      <div><label class="rotulo">Justificativa Legal (mínimo 15 caracteres)</label><textarea id="inut_justificativa" class="campo-texto" rows="3" placeholder="Ex: Salto acidental de numeração durante manutenção do sistema." style="width:100%"></textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="btn btn-neutro" onclick="fecharModalGenerico()">Cancelar</button>
        <button type="button" class="btn btn-primario" onclick="enviarInutilizacaoFiscal()">Inutilizar Faixa na SEFAZ</button>
      </div>
    </div>
  </div>`);
}

async function enviarInutilizacaoFiscal() {
  const modelo = document.getElementById('inut_modelo')?.value || '55';
  const serie = document.getElementById('inut_serie')?.value || '1';
  const numeroInicial = Number(document.getElementById('inut_inicio')?.value);
  const numeroFinal = Number(document.getElementById('inut_fim')?.value || numeroInicial);
  const justificativa = (document.getElementById('inut_justificativa')?.value || '').trim();

  if (!numeroInicial || numeroInicial < 1 || numeroFinal < numeroInicial) {
    if (typeof torrar === 'function') torrar('Informe uma faixa numérica válida.', 'alerta');
    return;
  }
  if (justificativa.length < 15) {
    if (typeof torrar === 'function') torrar('Justificativa deve ter no mínimo 15 caracteres.', 'alerta');
    return;
  }
  try {
    const r = await fetch('/api/fiscal/inutilizacoes', {
      method: 'POST',
      headers: _hdrsFiscalErp(true),
      credentials: 'same-origin',
      body: JSON.stringify({ modelo, serie, numeroInicial, numeroFinal, justificativa })
    });
    const data = await r.json().catch(() => ({}));
    if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({
        titulo: r.ok ? 'Inutilização Registrada' : 'Falha na Inutilização',
        status: r.ok ? 'sucesso' : 'erro',
        mensagem: data.error || `Protocolo: ${data.inutilizacao?.protocolo || 'Registrado no servidor.'}`
      });
    }
  } catch (err) {
    if (typeof torrar === 'function') torrar('Erro ao inutilizar numeração: ' + err.message, 'erro');
  }
}

async function manifestarXmlDestinatario(chaveAcesso, tipo = 'ciencia', justificativa = '') {
  if (!chaveAcesso || typeof fetch !== 'function') return null;
  if (tipo === 'nao_realizada' && !justificativa && typeof prompt === 'function') {
    justificativa = prompt('Informe a justificativa de operação não realizada (mín. 15 chars):', '') || '';
  }
  try {
    const r = await fetch('/api/fiscal/nfe/manifestar', {
      method: 'POST',
      headers: _hdrsFiscalErp(true),
      credentials: 'same-origin',
      body: JSON.stringify({ chaveAcesso, tipo, justificativa })
    });
    const data = await r.json().catch(() => ({}));
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({
        titulo: r.ok ? 'Manifestação do Destinatário Enviada' : 'Falha na Manifestação',
        status: r.ok ? 'sucesso' : 'erro',
        mensagem: data.error || `Evento ${tipo} registrado (${data.manifestacao?.protocolo || 'sem protocolo'}).`
      });
    }
    return data;
  } catch (err) {
    if (typeof torrar === 'function') torrar('Erro ao manifestar XML: ' + err.message, 'erro');
    return null;
  }
}

async function baixarPacoteContadorZip(competencia = null) {
  const comp = competencia || (typeof obterRotuloMesUi === 'function' ? obterRotuloMesUi('fiscal') : '') || hoje().slice(0, 7);
  const compParam = /^\d{4}-\d{2}$/.test(comp) ? comp : hoje().slice(0, 7);
  if (typeof fetch !== 'function') return;
  try {
    const r = await fetch(`/api/fiscal/pacote-contador?competencia=${encodeURIComponent(compParam)}`, {
      headers: _hdrsFiscalErp(false),
      credentials: 'same-origin'
    });
    if (!r.ok) {
      const errJson = await r.json().catch(() => ({}));
      if (typeof torrar === 'function') torrar(errJson.error || `Erro ao gerar pacote (.zip) HTTP ${r.status}.`, 'erro');
      return;
    }
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pacote-contador-torqos-${compParam}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    if (typeof abrirTelaRetornoOperacao === 'function') {
      abrirTelaRetornoOperacao({
        titulo: 'Pacote Mensal do Contador (.ZIP) Gerado',
        status: 'sucesso',
        mensagem: `Arquivo pacote-contador-torqos-${compParam}.zip baixado com XMLs emitidos, recebidos, eventos, inventário Bloco H e resumo contábil.`
      });
    }
  } catch (err) {
    if (typeof torrar === 'function') torrar('Erro ao baixar pacote do contador: ' + err.message, 'erro');
  }
}

const exportsFiscalErpActions = {
  gerarNotaDeVendaPdv,
  abrirModalInutilizacaoFiscal,
  enviarInutilizacaoFiscal,
  manifestarXmlDestinatario,
  baixarPacoteContadorZip
};
if (typeof window !== 'undefined') Object.assign(window, exportsFiscalErpActions);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsFiscalErpActions);
