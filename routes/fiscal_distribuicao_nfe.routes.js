'use strict';

/**
 * routes/fiscal_distribuicao_nfe.routes.js
 * Pátio-CRM — Endpoints REST para Distribuição DF-e e Importação de XMLs contra CNPJ Ativo
 * Arquitetura Modular (< 150 linhas).
 */

const express = require('express');
const router = express.Router();

const {
  getOrLoadState,
  mutateTenantState,
  extractTenantId,
  requirePermission
} = require('../lib/serverContext');

const nfeDistributionService = require('../services/fiscal/nfeDistributionService');
const fiscalConfigService = require('../services/fiscal/fiscalConfigService');
const { consultarNfesRecebidasFocusReal } = require('../services/fiscal/nfeDistributionRealClient');

// 1. Consultar/Sincronizar XMLs emitidos contra o CNPJ na SEFAZ
router.post('/api/fiscal/nfe/buscar-xml-destinatario', requirePermission('fiscal:write', 'purchase:write'), async (req, res) => {
  try {
    const tenantId = extractTenantId(req);
    const conf = await fiscalConfigService.getFiscalConfig(tenantId).catch(() => null);
    const snap = await getOrLoadState(req);
    const cnpjAtivo = nfeDistributionService.obterCnpjEmpresaAtiva(snap, tenantId) ||
      nfeDistributionService.normalizarCnpj(conf?.cnpj);

    let resultado = null;
    if (conf?.providerToken && cnpjAtivo && req.body?.forcarSimulado !== true) {
      const realRes = await consultarNfesRecebidasFocusReal({
        cnpj: cnpjAtivo,
        token: conf.providerToken,
        ambiente: conf.ambiente || 'homologacao'
      });
      const saveRes = await mutateTenantState(req, (draft) => {
        draft.fiscalXmlsRecebidos = Array.isArray(draft.fiscalXmlsRecebidos) ? draft.fiscalXmlsRecebidos : [];
        let novos = 0;
        for (const n of realRes.notas) {
          const existe = draft.fiscalXmlsRecebidos.some(x => (n.chave && x.chave === n.chave) || (x.numero === n.numero && x.fornecedorCnpj === n.fornecedorCnpj));
          if (!existe) {
            draft.fiscalXmlsRecebidos.unshift(n);
            novos++;
          }
        }
        resultado = {
          success: true,
          sucesso: true,
          cnpjConsultado: cnpjAtivo,
          novosCapturados: novos,
          totalRecebidos: draft.fiscalXmlsRecebidos.length,
          xmls: draft.fiscalXmlsRecebidos,
          modoIntegracao: 'focus_nfe_real',
          certificadoA1Configurado: Boolean(conf.certA1Base64 || snap?.cfg?.certificadoA1Nome),
          provedorFocusConfigurado: true
        };
      });
      if (!saveRes || !saveRes.ok) {
        return res.status(saveRes?.status || 500).json({ success: false, error: saveRes?.error || 'Falha ao persistir XMLs recebidos.' });
      }
      return res.json({ success: true, ...resultado });
    }

    const saveRes = await mutateTenantState(req, (draft) => {
      resultado = nfeDistributionService.buscarXmlsDestinatario(draft, {
        tenantId,
        ...req.body
      });
    });

    if (!saveRes || !saveRes.ok) {
      return res.status(saveRes?.status || 500).json({ success: false, error: saveRes?.error || 'Falha ao sincronizar XMLs de notas fiscais.' });
    }

    res.json({ success: true, ...resultado });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code || 'FISCAL_XML_ERROR', error: err.message });
  }
});

// 2. Listar XMLs recebidos já capturados para a empresa ativa
router.get('/api/fiscal/nfe/xml-recebidos', requirePermission('fiscal:read', 'purchase:read'), async (req, res) => {
  try {
    const tenantId = extractTenantId(req);
    const state = await getOrLoadState(req);
    const resultado = nfeDistributionService.listarXmlsRecebidos(state, { tenantId });
    res.json({ success: true, ...resultado });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

// 3. Importar XML para Estoque (CMP) e Financeiro (Contas a Pagar)
router.post('/api/fiscal/nfe/importar-xml', requirePermission('fiscal:write', 'purchase:write'), async (req, res) => {
  try {
    const tenantId = extractTenantId(req);
    const { chave, id, numero } = req.body || {};
    const alvo = chave || id || numero;

    if (!alvo) {
      return res.status(400).json({ success: false, error: 'Chave de acesso ou identificador do XML é obrigatório para importação.' });
    }

    let resultado = null;
    const saveRes = await mutateTenantState(req, (draft) => {
      resultado = nfeDistributionService.importarXmlParaEstoqueEFinanceiro(draft, alvo, {
        tenantId,
        ...req.body
      });
    });

    if (!saveRes || !saveRes.ok) {
      return res.status(saveRes?.status || 500).json({ success: false, error: saveRes?.error || 'Falha ao importar XML para estoque e financeiro.' });
    }

    res.json({ success: true, ...resultado });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code || 'IMPORT_XML_ERROR', error: err.message });
  }
});

module.exports = router;
