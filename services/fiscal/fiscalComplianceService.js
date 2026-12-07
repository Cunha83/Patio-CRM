'use strict';

const crypto = require('crypto');
const { get, run, all, transaction } = require('../../db');
const { getFiscalConfig } = require('./fiscalConfigService');
const { getFiscalProviderAdapter } = require('./fiscalProviderAdapter');
const { ensureTransmissionAllowed } = require('./transmission');

async function inutilizarFaixaNumeracao({
  tenantId,
  modelo = '55',
  serie = '1',
  numeroInicial,
  numeroFinal,
  justificativa,
  usuario = 'operador'
}) {
  if (!tenantId) throw new Error('TenantId é obrigatório.');
  ensureTransmissionAllowed();

  const mod = String(modelo || '55').trim();
  const ser = String(serie || '1').trim();
  const ni = Number(numeroInicial);
  const nf = Number(numeroFinal);
  if (!['55', '65'].includes(mod)) throw new Error('Inutilização disponível apenas para modelos 55 e 65.');
  if (!Number.isSafeInteger(ni) || !Number.isSafeInteger(nf) || ni < 1 || ni > nf) {
    throw new Error('Faixa numérica inválida: informe inteiros positivos com número inicial <= final.');
  }
  if (typeof justificativa !== 'string' || justificativa.trim().length < 15 || justificativa.trim().length > 255) {
    throw new Error('Justificativa deve ter entre 15 e 255 caracteres.');
  }

  const config = await getFiscalConfig(tenantId);
  const ambiente = config.ambiente || 'homologacao';
  const adapter = getFiscalProviderAdapter(config.provider, config.providerToken, ambiente);
  if (typeof adapter.inutilizarNumeracao !== 'function') {
    throw new Error('Provedor fiscal atual não suporta inutilização.');
  }

  const inutId = `inut_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  await run(
    `INSERT INTO fiscal_inutilizacoes (
      id, tenant_id, modelo, serie, numero_inicial, numero_final, ambiente,
      justificativa, status, detalhes_json, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'processando', ?, ?, ?)`,
    [inutId, tenantId, mod, ser, ni, nf, ambiente, justificativa.trim(), JSON.stringify({}), usuario, now]
  );

  const result = await adapter.inutilizarNumeracao({
    modelo: mod,
    serie: ser,
    numeroInicial: ni,
    numeroFinal: nf,
    justificativa: justificativa.trim(),
    config
  });

  const statusFinal = result.ok ? 'autorizado' : 'rejeitado';
  const xml = result.xml || null;
  const xmlSha256 = xml ? (result.xmlSha256 || crypto.createHash('sha256').update(xml).digest('hex')) : null;

  await transaction(async () => {
    await run(
      `UPDATE fiscal_inutilizacoes
       SET status = ?, protocolo = ?, xml_oficial = ?, xml_sha256 = ?, detalhes_json = ?
       WHERE id = ? AND tenant_id = ?`,
      [statusFinal, result.protocolo || null, xml, xmlSha256, JSON.stringify(result), inutId, tenantId]
    );
    await run(
      `INSERT INTO security_audit_log (
        id, tenant_id, actor_id, actor_type, action, entity, entity_id, details_json, created_at
      ) VALUES (?, ?, ?, 'user', 'FISCAL_INUTILIZACAO', 'fiscal_inutilizacao', ?, ?, ?)`,
      [crypto.randomUUID(), tenantId, usuario, inutId, JSON.stringify({ modelo: mod, serie: ser, ni, nf, statusFinal }), new Date().toISOString()]
    );
  });

  const row = await get('SELECT * FROM fiscal_inutilizacoes WHERE id = ? AND tenant_id = ?', [inutId, tenantId]);
  return { ok: statusFinal === 'autorizado', status: statusFinal, inutilizacao: formatInutilizacao(row) };
}

async function listarInutilizacoes({ tenantId, competencia = null }) {
  if (!tenantId) throw new Error('TenantId é obrigatório.');
  const rows = competencia
    ? await all('SELECT * FROM fiscal_inutilizacoes WHERE tenant_id = ? AND substr(created_at, 1, 7) = ? ORDER BY created_at DESC', [tenantId, competencia])
    : await all('SELECT * FROM fiscal_inutilizacoes WHERE tenant_id = ? ORDER BY created_at DESC', [tenantId]);
  return rows.map(formatInutilizacao);
}

async function manifestarNotaDestinatario({
  tenantId,
  chaveAcesso,
  tipo = 'ciencia',
  justificativa = '',
  usuario = 'operador'
}) {
  if (!tenantId) throw new Error('TenantId é obrigatório.');
  ensureTransmissionAllowed();

  const chave = String(chaveAcesso || '').replace(/\D/g, '');
  if (!/^\d{44}$/.test(chave)) throw new Error('Chave de acesso de 44 dígitos inválida.');
  if (!['ciencia', 'confirmacao', 'desconhecimento', 'nao_realizada'].includes(tipo)) {
    throw new Error('Tipo de manifestação inválido.');
  }
  if (tipo === 'nao_realizada' && (typeof justificativa !== 'string' || justificativa.trim().length < 15 || justificativa.trim().length > 255)) {
    throw new Error('Operação não realizada exige justificativa de 15 a 255 caracteres.');
  }

  const config = await getFiscalConfig(tenantId);
  const ambiente = config.ambiente || 'homologacao';
  const adapter = getFiscalProviderAdapter(config.provider, config.providerToken, ambiente);
  if (typeof adapter.manifestarDestinatario !== 'function') {
    throw new Error('Provedor fiscal atual não suporta manifestação do destinatário.');
  }

  const manifId = `manif_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  await run(
    `INSERT INTO fiscal_manifestacoes (
      id, tenant_id, chave_acesso, tipo_manifesto, justificativa, ambiente, status, detalhes_json, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'processando', ?, ?, ?)`,
    [manifId, tenantId, chave, tipo, justificativa ? justificativa.trim() : null, ambiente, JSON.stringify({}), usuario, now]
  );

  const result = await adapter.manifestarDestinatario({
    chaveAcesso: chave,
    tipo,
    justificativa: justificativa ? justificativa.trim() : '',
    config
  });

  const statusFinal = result.ok ? 'autorizado' : 'processando';
  const xml = result.xml || null;
  const xmlSha256 = xml ? (result.xmlSha256 || crypto.createHash('sha256').update(xml).digest('hex')) : null;

  await transaction(async () => {
    await run(
      `UPDATE fiscal_manifestacoes
       SET status = ?, protocolo = ?, xml_oficial = ?, xml_sha256 = ?, detalhes_json = ?
       WHERE id = ? AND tenant_id = ?`,
      [statusFinal, result.protocolo || null, xml, xmlSha256, JSON.stringify(result), manifId, tenantId]
    );
    await run(
      `INSERT INTO security_audit_log (
        id, tenant_id, actor_id, actor_type, action, entity, entity_id, details_json, created_at
      ) VALUES (?, ?, ?, 'user', 'FISCAL_MANIFESTACAO', 'fiscal_manifestacao', ?, ?, ?)`,
      [crypto.randomUUID(), tenantId, usuario, manifId, JSON.stringify({ chaveAcesso: chave, tipo, statusFinal }), new Date().toISOString()]
    );
  });

  const row = await get('SELECT * FROM fiscal_manifestacoes WHERE id = ? AND tenant_id = ?', [manifId, tenantId]);
  return { ok: statusFinal === 'autorizado', status: statusFinal, manifestacao: formatManifestacao(row) };
}

async function listarManifestacoes({ tenantId }) {
  if (!tenantId) throw new Error('TenantId é obrigatório.');
  const rows = await all('SELECT * FROM fiscal_manifestacoes WHERE tenant_id = ? ORDER BY created_at DESC', [tenantId]);
  return rows.map(formatManifestacao);
}

function formatInutilizacao(row) {
  if (!row) return null;
  return {
    id: row.id,
    modelo: row.modelo,
    serie: row.serie,
    numeroInicial: row.numero_inicial,
    numeroFinal: row.numero_final,
    ambiente: row.ambiente,
    justificativa: row.justificativa,
    protocolo: row.protocolo,
    status: row.status,
    xmlOficial: row.xml_oficial,
    xmlSha256: row.xml_sha256,
    createdBy: row.created_by,
    createdAt: row.created_at
  };
}

function formatManifestacao(row) {
  if (!row) return null;
  return {
    id: row.id,
    chaveAcesso: row.chave_acesso,
    tipoManifesto: row.tipo_manifesto,
    justificativa: row.justificativa,
    ambiente: row.ambiente,
    protocolo: row.protocolo,
    status: row.status,
    xmlOficial: row.xml_oficial,
    xmlSha256: row.xml_sha256,
    createdBy: row.created_by,
    createdAt: row.created_at
  };
}

module.exports = {
  inutilizarFaixaNumeracao,
  listarInutilizacoes,
  manifestarNotaDestinatario,
  listarManifestacoes
};
