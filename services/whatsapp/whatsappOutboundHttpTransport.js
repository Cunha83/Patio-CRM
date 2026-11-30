'use strict';

/**
 * services/whatsapp/whatsappOutboundHttpTransport.js
 * Transporte HTTP real para Evolution API e Meta WhatsApp Cloud API.
 */

function _normalizarDestino(tel) {
  const digits = String(tel || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.startsWith('55') || digits.length >= 12 ? digits : `55${digits}`;
}

async function enviarMensagemViaGatewayHttp(config = {}, item = {}, { fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== 'function') {
    return { ok: false, httpStatus: 0, erro: 'Cliente HTTP fetch indisponível no runtime.' };
  }

  const baseUrl = String(config.baseUrl || '').replace(/\/+$/, '');
  const apiKey = String(config.apiKey || '').trim();
  const destino = _normalizarDestino(item.telefoneDestino);
  const texto = String(item.mensagemTexto || '');

  if (!baseUrl || !apiKey) {
    return { ok: false, httpStatus: 0, erro: 'Gateway WhatsApp sem baseUrl ou apiKey configurada.' };
  }
  if (!destino || !texto) {
    return { ok: false, httpStatus: 400, erro: 'Destinatário ou texto da mensagem ausente.' };
  }

  const provedor = String(config.provedor || 'evolution_api').toLowerCase();
  const ehMetaCloud = provedor === 'meta_cloud_api' || provedor === 'cloud_api';

  let url;
  let headers;
  let payload;

  if (ehMetaCloud) {
    const phoneNumberId = encodeURIComponent(config.phoneNumberId || config.instanceName || 'me');
    url = `${baseUrl}/v20.0/${phoneNumberId}/messages`;
    headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };
    payload = { messaging_product: 'whatsapp', to: destino, type: 'text', text: { body: texto } };
  } else {
    const inst = encodeURIComponent(config.instanceName || 'default');
    url = `${baseUrl}/message/sendText/${inst}`;
    headers = { 'Content-Type': 'application/json', apikey: apiKey };
    payload = { number: destino, text: texto };
  }

  try {
    const resp = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return {
        ok: false,
        httpStatus: resp.status,
        erro: data.message || data.error?.message || `Gateway respondeu HTTP ${resp.status}`
      };
    }
    const providerMessageId = data?.key?.id || data?.messages?.[0]?.id || data?.id || null;
    return { ok: true, httpStatus: resp.status, providerMessageId };
  } catch (err) {
    return { ok: false, httpStatus: 0, erro: err.message || 'Falha de rede no gateway WhatsApp' };
  }
}

async function processarFilaOutboundRealWhatsApp(state, { fetchImpl = globalThis.fetch, timestamp } = {}) {
  if (!state) throw new Error('Estado da aplicação não informado');
  state.whatsappOutboundQueue = Array.isArray(state.whatsappOutboundQueue) ? state.whatsappOutboundQueue : [];

  const cfg = state.whatsappGatewayConfig || {};
  const elegiveis = state.whatsappOutboundQueue.filter(i => i.status === 'pendente' || i.status === 'aguardando_retry');
  if (!cfg.apiKey || !cfg.baseUrl || cfg.ativo === false) {
    return {
      modoEnvio: 'pendente_configuracao',
      totalProcessados: 0,
      enviadosCount: 0,
      aguardandoRetryCount: 0,
      deadLetterCount: 0,
      pendentesConfiguracaoCount: elegiveis.length,
      erro: 'Gateway WhatsApp sem baseUrl ou apiKey configurada.'
    };
  }

  const maxRetries = Math.max(1, Number(cfg.maxTentativasRetry) || 3);
  let enviadosCount = 0;
  let aguardandoRetryCount = 0;
  let deadLetterCount = 0;

  for (const item of elegiveis) {
    item.tentativas = (item.tentativas || 0) + 1;
    const res = await enviarMensagemViaGatewayHttp(cfg, item, { fetchImpl });
    if (res.ok) {
      item.status = 'enviado';
      item.enviadoEm = timestamp || new Date().toISOString();
      item.providerMessageId = res.providerMessageId;
      delete item.erroUltimaTentativa;
      enviadosCount++;
    } else if (item.tentativas >= maxRetries) {
      item.status = 'dead_letter_falha_permanente';
      item.erroUltimaTentativa = res.erro || `Excedido limite de ${maxRetries} tentativas`;
      item.falhaFinalEm = timestamp || new Date().toISOString();
      deadLetterCount++;
    } else {
      item.status = 'aguardando_retry';
      item.erroUltimaTentativa = res.erro || 'Falha temporária no envio HTTP';
      aguardandoRetryCount++;
    }
  }

  return {
    modoEnvio: 'http_real',
    totalProcessados: enviadosCount + aguardandoRetryCount + deadLetterCount,
    enviadosCount,
    aguardandoRetryCount,
    deadLetterCount
  };
}

module.exports = {
  enviarMensagemViaGatewayHttp,
  processarFilaOutboundRealWhatsApp
};
