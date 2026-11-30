'use strict';

/**
 * routes/whatsapp_multimodal_ia.routes.js
 *
 * Endpoints REST:
 * 1. POST /api/whatsapp/multimodal/configurar
 * 2. POST /api/whatsapp/multimodal/processar-audio
 * 3. POST /api/whatsapp/multimodal/processar-imagem-ocr
 * 4. GET  /api/whatsapp/multimodal/telemetria
 *
 * Teto Modular: <= 190 linhas
 */

const express = require('express');
const router = express.Router();
const {
  getOrLoadState,
  mutateTenantState,
  requirePermission,
  getAiClient
} = require('../lib/serverContext');

const {
  configurarProvedoresMultimodaisWhatsApp,
  transcreverAudioEExecutarSkillWhatsApp,
  processarImagemOcrWhatsApp,
  obterTelemetriaMultimodalWhatsApp
} = require('../services/whatsapp/whatsappMultimodalAudioVisionService');

const {
  transcreverAudioRealHttp,
  extrairTextoImagemRealHttp,
  verificarSaudeProvedoresMultimodais
} = require('../services/whatsapp/whatsappMultimodalRealClient');

// 1. Configurar provedores multimodais (Whisper ASR e Visão OCR)
router.post('/api/whatsapp/multimodal/configurar', requirePermission('whatsapp:admin'), async (req, res) => {
  try {
    let config = null;
    await mutateTenantState(req, draft => {
      config = configurarProvedoresMultimodaisWhatsApp(draft, req.body);
    });
    res.json({ success: true, config });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code || 'CONFIG_MULTIMODAL_ERROR', error: err.message });
  }
});

// 2. Processar Áudio/Voz: transcrição ASR real e disparo do Motor NLU
router.post('/api/whatsapp/multimodal/processar-audio', async (req, res) => {
  try {
    const body = req.body || {};
    let textoTranscrito = body.textoTranscrito;
    if (!textoTranscrito && !body.transcricaoMock && !body.mensagem && body.audioBase64) {
      const snap = await getOrLoadState(req);
      const trans = await transcreverAudioRealHttp(snap?.whatsappMultimodalConfig || {}, body, { aiClient: getAiClient() });
      textoTranscrito = trans.textoTranscrito;
    }

    let result = null;
    await mutateTenantState(req, draft => {
      const payload = {
        ...body,
        ...(textoTranscrito ? { textoTranscrito } : {}),
        perfilRemetente: req.user?.role || body.perfilRemetente || 'cliente',
        telefoneRemetente: body.telefoneRemetente || body.remetente || '5585999990000'
      };
      result = transcreverAudioEExecutarSkillWhatsApp(draft, payload);
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code || 'AUDIO_PROCESS_ERROR', error: err.message });
  }
});

// 3. Processar Imagem/Foto OCR: PIX, DANFE, Portaria e Peça Condenada
router.post('/api/whatsapp/multimodal/processar-imagem-ocr', async (req, res) => {
  try {
    const body = req.body || {};
    let textoBrutoOcr = body.textoBrutoOcr;
    if (!textoBrutoOcr && !body.dadosExtraidosOcr && !body.mensagem && body.imagemBase64) {
      const snap = await getOrLoadState(req);
      const ext = await extrairTextoImagemRealHttp(snap?.whatsappMultimodalConfig || {}, body, { aiClient: getAiClient() });
      textoBrutoOcr = ext.textoBrutoOcr;
    }

    let result = null;
    await mutateTenantState(req, draft => {
      const payload = {
        ...body,
        ...(textoBrutoOcr ? { textoBrutoOcr } : {}),
        perfilRemetente: req.user?.role || body.perfilRemetente || 'cliente',
        telefoneRemetente: body.telefoneRemetente || body.remetente || '5585999990000'
      };
      result = processarImagemOcrWhatsApp(draft, payload);
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code || 'OCR_PROCESS_ERROR', error: err.message });
  }
});

// 4. Telemetria e status operacional dos motores multimodais
router.get('/api/whatsapp/multimodal/telemetria', async (req, res) => {
  try {
    const state = await getOrLoadState(req);
    const telemetria = obterTelemetriaMultimodalWhatsApp(state);
    if (req.query.live === 'true') {
      const live = await verificarSaudeProvedoresMultimodais(state?.whatsappMultimodalConfig || {}, { aiClient: getAiClient() });
      Object.assign(telemetria, live);
    }
    res.json({ success: true, telemetria });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, code: 'TELEMETRIA_MULTIMODAL_ERROR', error: err.message });
  }
});

module.exports = router;

