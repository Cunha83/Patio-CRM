'use strict';

/**
 * services/erp/erpHttpDispatcher.js
 * Despachante HTTP assinado (HMAC-SHA256 + idempotencyKey) e worker para fila Outbox ERP.
 */

const crypto = require('crypto');

function resolverConfigErpDispatcher(state = null, env = process.env) {
  const erpCfg = state?.cfg?.erp || state?.cfg?.integracoes?.erp || {};
  return {
    webhookUrl: String(erpCfg.webhookUrl || env.ERP_WEBHOOK_URL || '').trim(),
    apiKey: String(erpCfg.apiKey || env.ERP_API_KEY || '').trim(),
    webhookSecret: String(erpCfg.webhookSecret || env.ERP_WEBHOOK_SECRET || '').trim(),
    provider: String(erpCfg.provider || env.ERP_PROVIDER || 'webhook_erp').trim(),
    timeoutMs: Math.max(1000, Number(erpCfg.timeoutMs || env.ERP_TIMEOUT_MS || 10000))
  };
}

function criarDespachanteHttpErp(config = {}, { fetchImpl = globalThis.fetch } = {}) {
  const webhookUrl = String(config.webhookUrl || '').trim();
  if (!webhookUrl) return null;

  return async function dispatcherFn(item) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('Cliente HTTP fetch indisponível no runtime para despacho ERP.');
    }

    const bodyObj = {
      schemaVersion: '1.0.0',
      provider: config.provider || 'webhook_erp',
      eventId: item.id,
      idempotencyKey: item.idempotencyKey || `idemp_${item.id}`,
      tenantId: item.tenantId,
      entityType: item.entityType,
      entityId: item.entityId,
      action: item.action,
      payload: item.payload,
      sentAt: new Date().toISOString()
    };
    const bodyStr = JSON.stringify(bodyObj);

    const headers = {
      'Content-Type': 'application/json',
      'x-idempotency-key': bodyObj.idempotencyKey
    };
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }
    if (config.webhookSecret) {
      const sig = crypto.createHmac('sha256', String(config.webhookSecret)).update(bodyStr).digest('hex');
      headers['x-erp-signature'] = `sha256=${sig}`;
    }

    const timeoutMs = Math.max(1000, Number(config.timeoutMs) || 10000);
    const resp = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers,
      body: bodyStr,
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '');
      throw new Error(`ERP webhook HTTP ${resp.status}${errBody ? ': ' + errBody.slice(0, 200) : ''}`);
    }
    return { ok: true, status: resp.status };
  };
}

function iniciarWorkerOutboxErp({ intervalMs = 60000, processarFn, env = process.env } = {}) {
  if (typeof processarFn !== 'function') {
    throw new Error('processarFn é obrigatório para iniciar worker Outbox ERP.');
  }
  const ms = Math.max(5000, Number(intervalMs) || 60000);
  let rodando = false;

  const timer = setInterval(async () => {
    if (rodando) return;
    rodando = true;
    try {
      await processarFn({ env });
    } catch (err) {
      console.warn('[ERP Outbox Worker] Falha no ciclo periódico:', err.message);
    } finally {
      rodando = false;
    }
  }, ms);

  if (typeof timer.unref === 'function') timer.unref();

  return {
    stop() {
      clearInterval(timer);
    }
  };
}

module.exports = {
  resolverConfigErpDispatcher,
  criarDespachanteHttpErp,
  iniciarWorkerOutboxErp
};
