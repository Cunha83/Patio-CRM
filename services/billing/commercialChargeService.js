'use strict';

/**
 * services/billing/commercialChargeService.js
 * Emissão comercial de cobranças registradas (Boleto, Cartão e Pix) via Asaas.
 */

const { AsaasProviderAdapter } = require('./paymentAsaasAdapter');

const METODOS_SUPORTADOS = new Set(['boleto', 'cartao', 'pix']);

function _erroComercial(message, code, status = 400) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

async function emitirCobrancaComercialAsaas({
  tenantId = 'default',
  paymentMethod = 'boleto',
  valor,
  vencimento,
  cliente = {},
  descricao = '',
  referenciaId = '',
  apiKey = process.env.ASAAS_API_KEY || '',
  isSandbox,
  fetchImpl
} = {}) {
  const metodo = String(paymentMethod || 'boleto').toLowerCase().trim();
  if (!METODOS_SUPORTADOS.has(metodo)) {
    throw _erroComercial('Método de cobrança inválido. Use boleto, cartao ou pix.', 'INVALID_PAYMENT_METHOD', 400);
  }

  const valorNum = Math.round((Number(valor) || 0) * 100) / 100;
  if (!(valorNum > 0)) {
    throw _erroComercial('Valor da cobrança deve ser maior que zero.', 'INVALID_CHARGE_AMOUNT', 400);
  }

  const keyLimpa = String(apiKey || '').trim();
  if (!keyLimpa || keyLimpa === 'sua_chave_asaas_aqui') {
    throw _erroComercial(
      'Gateway Asaas não configurado nesta instalação (ASAAS_API_KEY ausente). Configure a credencial no servidor.',
      'ASAAS_NOT_CONFIGURED',
      503
    );
  }

  const adapter = new AsaasProviderAdapter({
    apiKey: keyLimpa,
    isSandbox: isSandbox !== undefined ? isSandbox : (process.env.ASAAS_ENV !== 'production'),
    fetchImpl
  });

  const dueDate = String(vencimento || new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 10)).slice(0, 10);
  let asaasCustomerId = cliente.providerCustomerId || '';

  if (!asaasCustomerId) {
    const email = String(cliente.email || '').trim();
    const legalName = String(cliente.nome || cliente.legalName || 'Cliente Oficina').trim();
    const doc = String(cliente.documento || cliente.cpfCnpj || cliente.cnpj || '').replace(/\D/g, '');
    if (!email && !doc) {
      throw _erroComercial('Informe e-mail ou CPF/CNPJ do cliente para emissão registrada.', 'CUSTOMER_IDENTIFICATION_REQUIRED', 400);
    }
    const created = await adapter.createCustomer({
      tenantId,
      legalName,
      document: doc || undefined,
      email: email || `financeiro+${doc || tenantId}@oficina.local`,
      phone: cliente.telefone || cliente.fone
    });
    asaasCustomerId = created.customerId;
  }

  const billingType = metodo === 'boleto' ? 'BOLETO' : (metodo === 'pix' ? 'PIX' : 'CREDIT_CARD');
  const paymentRes = await adapter.apiRequest('/payments', {
    method: 'POST',
    body: {
      customer: asaasCustomerId,
      billingType,
      value: valorNum,
      dueDate,
      description: String(descricao || `Cobrança Pátio CRM (${referenciaId || tenantId})`).slice(0, 250),
      externalReference: String(referenciaId || tenantId)
    }
  });

  let pixCopiaECola = null;
  let qrCodeBase64 = null;
  if (metodo === 'pix' && paymentRes?.id) {
    const pixQr = await adapter.apiRequest(`/payments/${paymentRes.id}/pixQrCode`, { method: 'GET' });
    pixCopiaECola = pixQr?.payload || null;
    qrCodeBase64 = pixQr?.encodedImage || null;
  }

  return {
    ok: true,
    provider: 'asaas',
    chargeId: paymentRes.id,
    customerId: asaasCustomerId,
    paymentMethod: metodo,
    valor: valorNum,
    vencimento: paymentRes.dueDate || dueDate,
    status: paymentRes.status || 'PENDING',
    boletoUrl: paymentRes.bankSlipUrl || null,
    linhaDigitavel: paymentRes.identificationField || null,
    codigoBarras: paymentRes.barCode || null,
    invoiceUrl: paymentRes.invoiceUrl || null,
    pixCopiaECola,
    qrCodeBase64
  };
}

module.exports = {
  emitirCobrancaComercialAsaas
};
