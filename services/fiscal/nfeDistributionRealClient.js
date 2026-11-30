'use strict';

/**
 * services/fiscal/nfeDistributionRealClient.js
 * Consulta real de NF-es emitidas contra o CNPJ via Focus NF-e (/v2/nfes_recebidas).
 */

async function consultarNfesRecebidasFocusReal({
  cnpj,
  token,
  ambiente = 'homologacao',
  versao = 0,
  fetchImpl = globalThis.fetch
} = {}) {
  const cnpjLimpo = String(cnpj || '').replace(/\D/g, '');
  if (cnpjLimpo.length !== 14) {
    const err = new Error('CNPJ inválido para consulta DF-e real.');
    err.status = 400;
    err.code = 'CNPJ_INVALIDO';
    throw err;
  }
  const tok = String(token || '').trim();
  if (!tok) {
    const err = new Error('Token Focus NF-e não configurado.');
    err.status = 503;
    err.code = 'FISCAL_TOKEN_MISSING';
    throw err;
  }
  if (typeof fetchImpl !== 'function') {
    const err = new Error('fetch indisponível para consulta Focus NF-e.');
    err.status = 500;
    throw err;
  }

  const baseUrl = ambiente === 'producao'
    ? 'https://api.focusnfe.com.br'
    : 'https://homologacao.focusnfe.com.br';
  const query = new URLSearchParams({ cnpj: cnpjLimpo });
  if (Number(versao) > 0) query.set('versao', String(Number(versao)));

  const resp = await fetchImpl(`${baseUrl}/v2/nfes_recebidas?${query.toString()}`, {
    method: 'GET',
    redirect: 'error',
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
    headers: {
      Authorization: 'Basic ' + Buffer.from(tok + ':').toString('base64'),
      Accept: 'application/json'
    }
  });

  if (!resp.ok) {
    const err = new Error(`Provedor Focus NF-e recusou consulta DF-e (HTTP ${resp.status}).`);
    err.status = resp.status >= 500 ? 502 : resp.status;
    err.code = 'FOCUS_DFE_HTTP_ERROR';
    throw err;
  }

  const data = await resp.json().catch(() => []);
  const listaBruta = Array.isArray(data) ? data : (Array.isArray(data?.notas) ? data.notas : []);
  const agora = new Date().toISOString();

  const notasNormalizadas = listaBruta.map(n => {
    const chave = String(n.chave_nfe || n.chave || '').replace(/^NFe/i, '');
    const numero = String(n.numero || (chave.length === 44 ? chave.slice(25, 34) : 'S/N'));
    const serie = String(n.serie || (chave.length === 44 ? Number(chave.slice(22, 25)) : '1'));
    return {
      id: 'xml_' + (chave ? chave.slice(-12) : numero),
      chave,
      numero,
      serie,
      modelo: '55',
      fornecedorNome: n.nome_emitente || n.emitente?.nome || 'Fornecedor',
      fornecedorCnpj: String(n.documento_emitente || n.cnpj_emitente || '').replace(/\D/g, ''),
      fornecedorUf: n.uf_emitente || '',
      destinatarioCnpj: cnpjLimpo,
      emissao: String(n.data_emissao || agora).slice(0, 10),
      valorTotal: Number(n.valor_total || n.valor || 0),
      itens: Array.isArray(n.itens) ? n.itens : [],
      xmlPath: n.caminho_xml || n.caminho_xml_nota_fiscal || null,
      versaoFocus: n.versao || null,
      importado: false,
      importadoEm: null,
      capturadoEm: agora
    };
  });

  return {
    ok: true,
    cnpjConsultado: cnpjLimpo,
    ambiente,
    notas: notasNormalizadas
  };
}

module.exports = {
  consultarNfesRecebidasFocusReal
};
