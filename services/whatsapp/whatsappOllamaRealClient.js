'use strict';

/**
 * services/whatsapp/whatsappOllamaRealClient.js
 * Cliente HTTP real para Ollama /api/chat com Tool Calling JSON e fallback determinístico.
 */

const {
  TOOLS_CATALOGO_PATIO_CRM,
  rotearMensagemComNluParaSkill
} = require('./whatsappLocalLlmNluService');

function _montarSystemPromptOllama() {
  return `Você é o roteador NLU do Pátio-CRM (oficina mecânica linha pesada).
Classifique a mensagem do usuário em EXATAMENTE uma skill e acaoEspecifica do catálogo abaixo e retorne apenas JSON válido no formato:
{"skillAlvo":"...","acaoEspecifica":"...","confianca":0.95,"entidadesExtraidas":{"placa":"","kmEntrada":0,"valorMonetario":0}}
Catálogo permitido: ${JSON.stringify(TOOLS_CATALOGO_PATIO_CRM)}`;
}

async function consultarOllamaNluReal(cfg = {}, mensagem = '', { fetchImpl = globalThis.fetch } = {}) {
  const baseUrl = String(cfg.ollamaBaseUrl || process.env.OLLAMA_BASE_URL || '').replace(/\/+$/, '');
  if (!baseUrl) {
    return { ok: false, erro: 'OLLAMA_BASE_URL não configurado.' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, erro: 'fetch indisponível no runtime.' };
  }

  const t0 = Date.now();
  const timeoutMs = Number(cfg.timeoutMs) || 4000;
  try {
    const resp = await fetchImpl(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: cfg.modeloOllama || process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b',
        stream: false,
        format: 'json',
        options: { temperature: Number(cfg.temperatura ?? 0.1) },
        messages: [
          { role: 'system', content: _montarSystemPromptOllama() },
          { role: 'user', content: String(mensagem || '') }
        ]
      }),
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined
    });

    if (!resp.ok) {
      return { ok: false, erro: `Ollama respondeu HTTP ${resp.status}`, latenciaMs: Date.now() - t0 };
    }

    const body = await resp.json().catch(() => null);
    const content = body?.message?.content || body?.response || '';
    const parsed = typeof content === 'object' ? content : JSON.parse(String(content));
    const skillsPermitidas = Object.keys(TOOLS_CATALOGO_PATIO_CRM);
    if (!parsed || !skillsPermitidas.includes(parsed.skillAlvo)) {
      return { ok: false, erro: 'Resposta do Ollama fora do catálogo de skills.', latenciaMs: Date.now() - t0 };
    }

    return {
      ok: true,
      latenciaMs: Date.now() - t0,
      respostaLlm: {
        skillAlvo: parsed.skillAlvo,
        acaoEspecifica: parsed.acaoEspecifica || TOOLS_CATALOGO_PATIO_CRM[parsed.skillAlvo][0],
        confianca: Number(parsed.confianca ?? 0.85),
        entidadesExtraidas: parsed.entidadesExtraidas && typeof parsed.entidadesExtraidas === 'object' ? parsed.entidadesExtraidas : {}
      }
    };
  } catch (err) {
    return { ok: false, erro: err.message || 'Falha ao consultar Ollama', latenciaMs: Date.now() - t0 };
  }
}

async function interpretarEExecutarNluAsync(state, payload = {}, { fetchImpl = globalThis.fetch } = {}) {
  const cfg = state?.whatsappNluConfig || {};
  const deveConsultarOllama = !payload.respostaLlmSimulada &&
    !payload.simularFalhaOllama &&
    !payload.anexoExtrato &&
    cfg.ativo !== false &&
    Boolean(cfg.ollamaBaseUrl || process.env.OLLAMA_BASE_URL);

  if (!deveConsultarOllama) {
    return rotearMensagemComNluParaSkill(state, payload);
  }

  const resOllama = await consultarOllamaNluReal(cfg, payload.mensagem || '', { fetchImpl });
  const enrichedPayload = resOllama.ok
    ? { ...payload, respostaLlmSimulada: resOllama.respostaLlm }
    : { ...payload, simularFalhaOllama: true, erroOllama: resOllama.erro };

  const exec = rotearMensagemComNluParaSkill(state, enrichedPayload);
  return {
    ...exec,
    consultaOllamaReal: { tentada: true, sucesso: resOllama.ok, erro: resOllama.erro || null, latenciaMs: resOllama.latenciaMs }
  };
}

module.exports = {
  consultarOllamaNluReal,
  interpretarEExecutarNluAsync
};
