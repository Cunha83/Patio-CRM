'use strict';

const { getState } = require('../../lib/repository/stateRepository');
const lifecycle = require('./fiscalLifecycleService');
const compliance = require('./fiscalComplianceService');
const accountantPkg = require('./fiscalAccountantPackageService');

function mountErpFiscalExtras(router, wrap) {
  router.post('/vendas/:id', wrap(async (req, res) => {
    const state = await getState(req.securityContext.tenantId);
    const venda = (state.vendas || []).find(v => String(v.id) === req.params.id || String(v.codigo) === req.params.id);
    if (!venda) return res.status(404).json({ error: 'Venda não encontrada.' });
    const cliente = (state.clientes || []).find(c => String(c.id) === String(venda.cliId || venda.clienteId)) || {};
    const modelo = req.body?.modelo === '55' ? '55' : '65';
    const doc = await lifecycle.gerarDocumentoFiscalDeVenda({
      tenantId: req.securityContext.tenantId,
      venda,
      cliente,
      modelo
    });
    res.status(201).json(doc);
  }));

  router.get('/inutilizacoes', wrap(async (req, res) => {
    const lista = await compliance.listarInutilizacoes({
      tenantId: req.securityContext.tenantId,
      competencia: req.query.competencia || null
    });
    res.json({ ok: true, inutilizacoes: lista });
  }));

  router.post('/inutilizacoes', wrap(async (req, res) => {
    const result = await compliance.inutilizarFaixaNumeracao({
      tenantId: req.securityContext.tenantId,
      modelo: req.body?.modelo || '55',
      serie: req.body?.serie || '1',
      numeroInicial: req.body?.numeroInicial,
      numeroFinal: req.body?.numeroFinal,
      justificativa: req.body?.justificativa,
      usuario: req.securityContext.actorId
    });
    res.json(result);
  }));

  router.get('/nfe/manifestacoes', wrap(async (req, res) => {
    const lista = await compliance.listarManifestacoes({ tenantId: req.securityContext.tenantId });
    res.json({ ok: true, manifestacoes: lista });
  }));

  router.post('/nfe/manifestar', wrap(async (req, res) => {
    const result = await compliance.manifestarNotaDestinatario({
      tenantId: req.securityContext.tenantId,
      chaveAcesso: req.body?.chaveAcesso,
      tipo: req.body?.tipo || 'ciencia',
      justificativa: req.body?.justificativa || '',
      usuario: req.securityContext.actorId
    });
    res.json(result);
  }));

  router.get('/pacote-contador', wrap(async (req, res) => {
    const tenantId = req.securityContext.tenantId;
    const state = await getState(tenantId);
    const pkg = await accountantPkg.gerarPacoteContadorMensal({
      tenantId,
      competencia: req.query.competencia || null,
      state
    });
    if (req.query.formato === 'json') {
      return res.json({ ok: true, ...pkg.summary, filename: pkg.filename });
    }
    res.setHeader('Content-Disposition', `attachment; filename="${pkg.filename}"`);
    res.type('application/zip').send(pkg.buffer);
  }));
}

module.exports = { mountErpFiscalExtras };
