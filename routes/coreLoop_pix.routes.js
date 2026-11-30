'use strict';

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const QRCode = require('qrcode');
const {
  getOrLoadState,
  mutateTenantState,
  extractTenantId,
  requirePermission
} = require('../lib/serverContext');
const { salvarSnapshotDatabase } = require('../lib/persistence/jsonDatabase');
const { emitirCobrancaComercialAsaas } = require('../services/billing/commercialChargeService');

/* ── Utilitários Pix EMV (BR Code) ─────────────────────────── */
function calcularCRC16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= (str.charCodeAt(i) << 8);
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function formatarTLV(id, valor) {
  const v = String(valor ?? '');
  const len = String(Buffer.byteLength(v, 'utf8')).padStart(2, '0');
  return `${id}${len}${v}`;
}

function gerarPayloadPix({ chavePix, nomeRecebedor, cidadeRecebedor, valor, txid, descricao }) {
  const chaveNorm = String(chavePix || 'financeiro@oficina.local').trim();
  const nomeNorm = String(nomeRecebedor || 'PATIO CRM OFICINA')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, 25);
  const cidadeNorm = String(cidadeRecebedor || 'BRASIL')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, 15);
  const txidNorm = String(txid || '***').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';
  const valNorm = (Number(valor) > 0) ? Number(valor).toFixed(2) : null;

  let merchantInfo = formatarTLV('00', 'br.gov.bcb.pix') + formatarTLV('01', chaveNorm);
  if (descricao) {
    merchantInfo += formatarTLV('02', String(descricao).slice(0, 40));
  }

  let raw = '';
  raw += formatarTLV('00', '01');
  raw += formatarTLV('26', merchantInfo);
  raw += formatarTLV('52', '0000');
  raw += formatarTLV('53', '986');
  if (valNorm) {
    raw += formatarTLV('54', valNorm);
  }
  raw += formatarTLV('58', 'BR');
  raw += formatarTLV('59', nomeNorm);
  raw += formatarTLV('60', cidadeNorm);
  raw += formatarTLV('62', formatarTLV('05', txidNorm));
  raw += '6304';

  const crc = calcularCRC16(raw);
  return raw + crc;
}

function _compararSeguro(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (!bufA.length || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function validarWebhookPix(req, state) {
  const segredo = (state?.cfg?.pix && state.cfg.pix.webhookSecret) || process.env.PIX_WEBHOOK_SECRET || '';
  if (!segredo) {
    if (process.env.NODE_ENV === 'production') {
      return { ok: false, status: 503, code: 'PIX_WEBHOOK_SECRET_NOT_CONFIGURED', error: 'Segredo de webhook Pix não configurado no servidor.' };
    }
    return { ok: true };
  }

  const tokenHdr = req.headers['x-webhook-token'];
  if (tokenHdr && _compararSeguro(String(tokenHdr).trim(), String(segredo).trim())) {
    return { ok: true };
  }

  const sigHdr = req.headers['x-webhook-signature'] || req.headers['x-pix-signature'];
  if (sigHdr) {
    const raw = req.rawBody || JSON.stringify(req.body || {});
    const esperado = crypto.createHmac('sha256', String(segredo)).update(String(raw)).digest('hex');
    const recebido = String(sigHdr).replace(/^sha256=/i, '').trim().toLowerCase();
    if (_compararSeguro(recebido, esperado)) {
      return { ok: true };
    }
  }

  return { ok: false, status: 401, code: 'WEBHOOK_SIGNATURE_INVALID', error: 'Assinatura de webhook Pix ausente ou inválida.' };
}

/* ── 1. White-Label: GET & POST /api/tenant/theme ──────────── */

router.post('/api/financeiro/pix/gerar', async (req, res) => {
  try {
    if (req.securityContext?.role === 'mecanico') {
      return res.status(403).json({ success: false, error: 'Acesso negado: perfil de mecânico não possui acesso ao financeiro.' });
    }
    const { osId, valor, descricao, cliente } = req.body || {};
    const state = await getOrLoadState(req);

    const cfg = state.cfg || {};
    const chavePix = (typeof cfg.chavePix === 'string' && cfg.chavePix.trim()) ||
      (cfg.pix && typeof cfg.pix === 'object' && typeof cfg.pix.chavePix === 'string' && cfg.pix.chavePix.trim()) ||
      (typeof cfg.pix === 'string' && cfg.pix.trim()) ||
      'financeiro@oficina.local';
    const empresaNome = (typeof cfg.empresa === 'string' ? cfg.empresa : cfg.empresa?.nome) || 'PATIO CRM OFICINA';
    const cidadeRecebedor = cfg.cidade || (cfg.empresa && cfg.empresa.cidade) || 'BRASIL';

    const txid = 'OS' + String(osId || '0').replace(/\D/g, '').slice(-8) + Date.now().toString(36).toUpperCase().slice(-6);
    const pixCopiaECola = gerarPayloadPix({
      chavePix,
      nomeRecebedor: empresaNome,
      cidadeRecebedor,
      valor: Number(valor) || 0,
      txid,
      descricao: descricao || `Pagamento OS #${osId}`
    });

    // Salva transação pendente no estado
    await mutateTenantState(req, (draft) => {
      draft.pix_transacoes = Array.isArray(draft.pix_transacoes) ? draft.pix_transacoes : [];
      draft.pix_transacoes.push({
        txid,
        osId,
        valor: Number(valor) || 0,
        cliente: cliente || '',
        status: 'PENDENTE',
        criadoEm: new Date().toISOString()
      });
    });

    let qrCodeDataUrl = null;
    try {
      qrCodeDataUrl = await QRCode.toDataURL(pixCopiaECola, { width: 240, margin: 1 });
    } catch (_) {
      qrCodeDataUrl = null;
    }

    res.json({
      success: true,
      txid,
      pixCopiaECola,
      qrCodeDataUrl,
      chavePix,
      valor: Number(valor) || 0
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post(['/api/webhooks/pix', '/webhooks/pix'], async (req, res) => {
  try {
    const { txid, valor, pagoEm } = req.body || {};
    if (!txid) {
      return res.status(400).json({ success: false, error: 'txid é obrigatório.' });
    }

    const currentState = await getOrLoadState(req);
    const validacao = validarWebhookPix(req, currentState);
    if (!validacao.ok) {
      return res.status(validacao.status).json({ success: false, code: validacao.code, error: validacao.error });
    }

    let conciliado = null;
    let duplicateSkipped = false;

    const saveRes = await mutateTenantState(req, (draft) => {
      draft.pix_transacoes = Array.isArray(draft.pix_transacoes) ? draft.pix_transacoes : [];
      draft.os = Array.isArray(draft.os) ? draft.os : [];
      draft.contas = Array.isArray(draft.contas) ? draft.contas : [];
      draft.movimentos = Array.isArray(draft.movimentos) ? draft.movimentos : [];

      const tx = draft.pix_transacoes.find(t => t.txid === txid);
      const jaLiquidado = (tx && tx.status === 'PAGO') || draft.movimentos.some(m => m.txid === txid);
      if (jaLiquidado) {
        duplicateSkipped = true;
        conciliado = { txid, osId: tx?.osId || null, valor: tx?.valor || 0, status: 'PAGO' };
        return;
      }

      if (tx) {
        tx.status = 'PAGO';
        tx.pagoEm = pagoEm || new Date().toISOString();
      }

      const osId = tx ? tx.osId : null;
      let targetOS = null;
      if (osId) {
        targetOS = draft.os.find(o => o.id === osId || String(o.num) === String(osId));
      } else {
        targetOS = draft.os.find(o => o.txid === txid);
      }

      const vlrPago = Number(valor || (tx ? tx.valor : (targetOS ? targetOS.total : 0))) || 0;
      const pagoIso = pagoEm || new Date().toISOString();

      if (targetOS) {
        targetOS.pago = true;
        targetOS.formaPgto = 'pix';
        targetOS.saldoPendente = 0;
        targetOS.txid = txid;
      }

      // Cria Conta a Receber Quitada no schema canônico
      const contaReceber = {
        id: 'rec_' + Date.now(),
        tipo: 'receber',
        desc: `Recebimento Pix OS #${targetOS ? (targetOS.num || targetOS.id) : txid}`,
        parte: targetOS ? targetOS.cliente : (tx ? tx.cliente : 'Cliente'),
        valor: vlrPago,
        venc: pagoIso.slice(0, 10),
        pago: true,
        dataPgto: pagoIso.slice(0, 10),
        pagoEm: pagoIso,
        formaPgto: 'pix',
        cat: 'Ordem de Serviço',
        txid
      };
      draft.contas.push(contaReceber);

      // Registra entrada no Caixa
      const movCaixa = {
        id: 'mov_' + Date.now(),
        tipo: 'entrada',
        valor: vlrPago,
        desc: `Recebimento Pix OS #${targetOS ? (targetOS.num || targetOS.id) : txid}`,
        data: pagoIso,
        cat: 'OS',
        txid
      };
      draft.movimentos.push(movCaixa);

      conciliado = { txid, osId: targetOS ? targetOS.id : null, valor: vlrPago, status: 'PAGO' };
    });

    if (!saveRes || !saveRes.ok) {
      return res.status(saveRes?.status || 500).json({ success: false, error: saveRes?.error || 'Erro ao processar webhook Pix.' });
    }

    if (duplicateSkipped) {
      return res.json({
        success: true,
        duplicateSkipped: true,
        message: 'Pagamento Pix já conciliado anteriormente (idempotência).',
        conciliado
      });
    }

    res.json({
      success: true,
      message: 'Pagamento Pix conciliado e liquidado com sucesso!',
      conciliado
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ── 8. Elo 5: Emissão Comercial (Boleto / Cartão / Pix Asaas) ── */
router.post('/api/financeiro/cobrancas/emitir', requirePermission('financial:write'), async (req, res) => {
  try {
    if (req.securityContext?.role === 'mecanico') {
      return res.status(403).json({ success: false, error: 'Acesso negado ao módulo financeiro.' });
    }
    const tenantId = extractTenantId(req);
    const state = await getOrLoadState(req);
    const asaasCfg = state?.cfg?.integracoes?.asaas || {};
    const { paymentMethod, valor, vencimento, cliente, descricao, referenciaId } = req.body || {};

    const cobranca = await emitirCobrancaComercialAsaas({
      tenantId,
      paymentMethod,
      valor,
      vencimento,
      cliente,
      descricao,
      referenciaId,
      apiKey: asaasCfg.apiKey || process.env.ASAAS_API_KEY
    });

    await mutateTenantState(req, (draft) => {
      draft.paymentCharges = Array.isArray(draft.paymentCharges) ? draft.paymentCharges : [];
      draft.paymentCharges.unshift({
        id: cobranca.chargeId,
        provider: cobranca.provider,
        paymentMethod: cobranca.paymentMethod,
        valorCobrar: cobranca.valor,
        vencimento: cobranca.vencimento,
        status: 'ativa',
        boletoUrl: cobranca.boletoUrl,
        linhaDigitavel: cobranca.linhaDigitavel,
        invoiceUrl: cobranca.invoiceUrl,
        referenciaId: referenciaId || null,
        criadoEm: new Date().toISOString()
      });
    });

    res.json({ success: true, cobranca });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code || 'COMMERCIAL_CHARGE_ERROR', error: err.message });
  }
});

module.exports = router;
