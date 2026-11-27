'use strict';

/**
 * Liquidação de títulos e liberação excepcional de saída de OS via WhatsApp.
 * Submódulo extraído de whatsappPendingConfirmations.js (< 120 linhas).
 */

const financialEngine = require('../../financialEngine');
const financialAnalystService = require('../../financialAnalystService');

async function executarLiquidacaoTituloPendente({ tenantState, tenantKey, pendente, senderNorm, agoraIso, auditarSeguranca }) {
  const resOp = financialAnalystService.liquidarTituloFinanceiro(tenantState, {
    tenantId: tenantKey,
    id: pendente.tituloId,
    meioPagamento: pendente.formaPagamento,
    operador: senderNorm,
    origem: 'whatsapp',
    canal: 'whatsapp',
    autorNumero: senderNorm,
    confirmadoEm: agoraIso
  });

  if (!resOp.ok) {
    return { resOp, msgSucesso: `⚠️ Não foi possível liquidar o título: ${resOp.error}` };
  }

  const tit = resOp.titulo;
  const isReceber = tit.tipo === 'receber';
  const msgSucesso = `✅ *Título Liquidado com Sucesso!*\n\n• Título: #${tit.id} (${isReceber ? 'Recebimento' : 'Pagamento'})\n• Descrição: ${tit.desc || tit.descricao || '-'}\n• Valor: ${financialEngine.formatarMoeda(tit.valor)}\n• Forma: ${String(tit.meioLiquidacao || pendente.formaPagamento).toUpperCase()}\n• Saldo Atual do Caixa: ${financialEngine.formatarMoeda(resOp.saldoCaixaAtual || 0)}`;

  await auditarSeguranca({
    tenantKey,
    senderNorm,
    action: 'financeiro:titulo:liquidar',
    entity: 'contas_financeiras',
    entityId: tit.id,
    details: {
      tituloId: tit.id,
      tipo: tit.tipo,
      valor: tit.valor,
      meioPagamento: tit.meioLiquidacao,
      movimentoId: resOp.movimentacao?.id,
      saldoCaixaAtual: resOp.saldoCaixaAtual
    }
  });

  return { resOp, msgSucesso };
}

async function executarLiberacaoSaidaOSPendente({ tenantState, tenantKey, pendente, senderNorm, auditarSeguranca }) {
  const resOp = financialAnalystService.validarOuAutorizarSaidaPatioOS(tenantState, {
    osId: pendente.osId,
    forcarLiberacao: true,
    justificativa: pendente.justificativa,
    operador: {
      perfil: pendente.perfil?.role || 'dono',
      nome: `WhatsApp (${senderNorm})`,
      numero: senderNorm
    }
  });

  if (!resOp.ok || !resOp.autorizado) {
    return { resOp, msgSucesso: `⚠️ Não foi possível autorizar a liberação da OS: ${resOp.error || resOp.message}` };
  }

  const msgSucesso = `🔓 *Liberação Excepcional de Pátio Concedida!*\n\n• OS: #${resOp.osId}\n• Status: Liberado em Exceção\n• Saldo Pendente: ${financialEngine.formatarMoeda(resOp.saldoRestante || 0)}\n• Justificativa: ${pendente.justificativa}\n• Autorizado por: ${resOp.liberacaoExcepcional?.autorizadoPor}`;

  await auditarSeguranca({
    tenantKey,
    senderNorm,
    action: 'financeiro:os:liberar_saida_excepcional',
    entity: 'ordem_servico',
    entityId: String(resOp.osId),
    details: {
      osId: resOp.osId,
      saldoPendenteNaSaida: resOp.saldoRestante,
      justificativa: pendente.justificativa,
      perfil: pendente.perfil?.role || 'dono',
      autorizadoPor: `WhatsApp (${senderNorm})`
    }
  });

  return { resOp, msgSucesso };
}

module.exports = {
  executarLiquidacaoTituloPendente,
  executarLiberacaoSaidaOSPendente
};
