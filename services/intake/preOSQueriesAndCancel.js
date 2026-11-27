'use strict';

/**
 * Consultas e cancelamento auditado de Pré-OS.
 * Submódulo extraído de services/preOSEngine.js (< 100 linhas).
 */

function cancelarPreOS({
  tenantId,
  preOSId,
  motivo = 'Cancelada pelo operador',
  state,
  actorId = 'operador',
  registrarAuditoria
}) {
  if (!tenantId || typeof tenantId !== 'string') {
    throw new Error('tenantId é obrigatório para cancelar Pré-OS.');
  }
  state.preOS = Array.isArray(state.preOS) ? state.preOS : [];

  const preOS = state.preOS.find(p => p.id === preOSId && p.tenantId === tenantId);
  if (!preOS) {
    return { ok: false, status: 404, error: 'Pré-OS não encontrada para este tenant.' };
  }

  if (preOS.status === 'convertida') {
    return { ok: false, status: 400, error: 'Não é possível cancelar uma Pré-OS já convertida em OS.' };
  }

  preOS.status = 'cancelada';
  preOS.motivoCancelamento = motivo;
  preOS.canceledAt = new Date().toISOString();
  preOS.canceledBy = actorId;

  if (typeof registrarAuditoria === 'function') {
    registrarAuditoria(state, {
      acao: 'cancelar_pre_os',
      preOSId: preOS.id,
      placa: preOS.placa,
      motivo,
      usuario: actorId
    });
  }

  return {
    ok: true,
    preOS
  };
}

function listarPreOS({ tenantId, state, status = null, placa = null }) {
  if (!tenantId) return [];
  const lista = Array.isArray(state?.preOS) ? state.preOS : [];
  return lista.filter(p => {
    if (p.tenantId !== tenantId) return false;
    if (status && p.status !== status) return false;
    if (placa) {
      const pL = placa.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const itemPL = (p.placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (itemPL !== pL) return false;
    }
    return true;
  });
}

function consultarPreOS({ tenantId, preOSId, state }) {
  if (!tenantId) return null;
  const lista = Array.isArray(state?.preOS) ? state.preOS : [];
  return lista.find(p => p.id === preOSId && p.tenantId === tenantId) || null;
}

module.exports = {
  cancelarPreOS,
  listarPreOS,
  consultarPreOS
};
