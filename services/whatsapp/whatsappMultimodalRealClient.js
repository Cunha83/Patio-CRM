'use strict';

/**
 * services/whatsapp/whatsappMultimodalRealClient.js
 * Clientes reais HTTP/SDK para transcrição de áudio (Whisper/Gemini),
 * extração OCR/Visão (Ollama Vision/Gemini/Tesseract) e probe ao vivo.
 */

function _limparBase64(b64, fallbackMime) {
  const raw = String(b64 || '').trim();
  const match = raw.match(/^data:([^;]+);base64,(.+)$/i);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: fallbackMime, base64: raw };
}

function _criarErro(code, message, status = 502) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

async function transcreverAudioRealHttp(cfg = {}, { audioBase64, mimeType = 'audio/ogg' } = {}, { fetchImpl = globalThis.fetch, aiClient = null } = {}) {
  const { mimeType: mimeFinal, base64: cleanB64 } = _limparBase64(audioBase64, mimeType);
  if (!cleanB64) {
    throw _criarErro('AUDIO_BASE64_EMPTY', 'Conteúdo de áudio ausente para transcrição.', 400);
  }

  const audioProvider = String(cfg.audioProvider || 'whisper_local').toLowerCase();
  const whisperBaseUrl = String(cfg.whisperBaseUrl || process.env.WHISPER_BASE_URL || '').replace(/\/+$/, '');

  if ((audioProvider === 'gemini' || !whisperBaseUrl) && aiClient?.models?.generateContent) {
    const resp = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType: mimeFinal, data: cleanB64 } },
          { text: 'Transcreva exatamente em português do Brasil o áudio falado pelo operador da oficina mecânica. Retorne apenas o texto transcrito.' }
        ]
      }]
    });
    const texto = String(resp?.text || '').trim();
    if (!texto) throw _criarErro('AUDIO_PROVIDER_UNAVAILABLE', 'Transcrição Gemini retornou texto vazio.', 502);
    return { textoTranscrito: texto, provedor: 'gemini' };
  }

  if (!whisperBaseUrl || typeof fetchImpl !== 'function' || typeof FormData === 'undefined' || typeof Blob === 'undefined') {
    throw _criarErro('AUDIO_PROVIDER_UNAVAILABLE', 'Nenhum provedor de transcrição (Whisper/Gemini) configurado ou disponível.', 502);
  }

  const form = new FormData();
  const buf = Buffer.from(cleanB64, 'base64');
  const ext = mimeFinal.includes('mp3') ? 'mp3' : (mimeFinal.includes('wav') ? 'wav' : 'ogg');
  form.append('file', new Blob([buf], { type: mimeFinal }), `audio.${ext}`);
  form.append('model', cfg.whisperModel || 'whisper-1');
  form.append('language', 'pt');

  let resp;
  try {
    resp = await fetchImpl(`${whisperBaseUrl}/v1/audio/transcriptions`, {
      method: 'POST',
      body: form,
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
    });
  } catch (err) {
    throw _criarErro('AUDIO_PROVIDER_UNAVAILABLE', `Falha ao conectar no servidor Whisper: ${err.message}`, 502);
  }

  if (!resp.ok) {
    throw _criarErro('AUDIO_PROVIDER_UNAVAILABLE', `Servidor Whisper respondeu HTTP ${resp.status}`, 502);
  }

  const data = await resp.json().catch(() => ({}));
  const texto = String(data?.text || data?.transcript || '').trim();
  if (!texto) {
    throw _criarErro('AUDIO_TRANSCRIPTION_FAILED', 'Transcrição Whisper retornou vazia.', 422);
  }
  return { textoTranscrito: texto, provedor: cfg.audioProvider || 'whisper_local' };
}

async function extrairTextoImagemRealHttp(cfg = {}, { imagemBase64, mimeType = 'image/jpeg', tipoDocumento = 'documento' } = {}, { fetchImpl = globalThis.fetch, aiClient = null, ocrLocalFn = null } = {}) {
  const { mimeType: mimeFinal, base64: cleanB64 } = _limparBase64(imagemBase64, mimeType);
  if (!cleanB64) {
    throw _criarErro('IMAGE_BASE64_EMPTY', 'Conteúdo da imagem ausente para OCR.', 400);
  }

  const visionBaseUrl = String(cfg.visionBaseUrl || process.env.OLLAMA_BASE_URL || '').replace(/\/+$/, '');
  const promptOcr = `Extraia fielmente todo o texto visível nesta imagem (${tipoDocumento}), incluindo placa, quilometragem, txid, valores em R$ e números de nota fiscal.`;

  if (visionBaseUrl && typeof fetchImpl === 'function') {
    try {
      const resp = await fetchImpl(`${visionBaseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: cfg.visionModel || 'llava:7b',
          prompt: promptOcr,
          images: [cleanB64],
          stream: false
        }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined
      });
      if (resp.ok) {
        const data = await resp.json().catch(() => ({}));
        const txt = String(data?.response || '').trim();
        if (txt) return { textoBrutoOcr: txt, provedor: cfg.visionProvider || 'vision_llm_local' };
      }
    } catch (_) { /* prossegue para fallback Gemini / Tesseract */ }
  }

  if (aiClient?.models?.generateContent) {
    try {
      const resp = await aiClient.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType: mimeFinal, data: cleanB64 } },
            { text: promptOcr }
          ]
        }]
      });
      const txt = String(resp?.text || '').trim();
      if (txt) return { textoBrutoOcr: txt, provedor: 'gemini_vision' };
    } catch (_) { /* prossegue para OCR local */ }
  }

  try {
    const buf = Buffer.from(cleanB64, 'base64');
    if (typeof ocrLocalFn === 'function') {
      const txt = String((await ocrLocalFn(buf)) || '').trim();
      if (txt) return { textoBrutoOcr: txt, provedor: 'ocr_local' };
    } else {
      const Tesseract = require('tesseract.js');
      const result = await Tesseract.recognize(buf, 'por');
      const txt = String(result?.data?.text || '').trim();
      if (txt) return { textoBrutoOcr: txt, provedor: 'tesseract_local' };
    }
  } catch (err) {
    throw _criarErro('VISION_OCR_FAILED', `Nenhum motor de Visão/OCR conseguiu extrair texto: ${err.message}`, 502);
  }

  throw _criarErro('VISION_OCR_FAILED', 'Nenhum texto reconhecido na imagem pelos motores de Visão/OCR.', 502);
}

async function verificarSaudeProvedoresMultimodais(cfg = {}, { fetchImpl = globalThis.fetch, aiClient = null } = {}) {
  const whisperBaseUrl = String(cfg.whisperBaseUrl || process.env.WHISPER_BASE_URL || '').replace(/\/+$/, '');
  const visionBaseUrl = String(cfg.visionBaseUrl || process.env.OLLAMA_BASE_URL || '').replace(/\/+$/, '');
  const t0 = Date.now();

  let whisperPronto = Boolean(aiClient && String(cfg.audioProvider || '').toLowerCase() === 'gemini');
  let visionPronto = Boolean(aiClient);

  const probe = async (url) => {
    if (!url || typeof fetchImpl !== 'function') return false;
    try {
      const r = await fetchImpl(url, {
        method: 'GET',
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(1500) : undefined
      });
      return r.ok;
    } catch (_) {
      return false;
    }
  };

  const [wOk, vOk] = await Promise.all([
    whisperBaseUrl ? probe(`${whisperBaseUrl}/health`) : Promise.resolve(false),
    visionBaseUrl ? probe(`${visionBaseUrl}/api/tags`) : Promise.resolve(false)
  ]);

  if (wOk) whisperPronto = true;
  if (vOk) visionPronto = true;

  return {
    whisperPronto,
    visionPronto,
    latenciaMediaMs: Date.now() - t0,
    verificadoAoVivo: true,
    checadoEm: new Date().toISOString()
  };
}

module.exports = {
  transcreverAudioRealHttp,
  extrairTextoImagemRealHttp,
  verificarSaudeProvedoresMultimodais
};
