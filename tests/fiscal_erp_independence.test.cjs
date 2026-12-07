'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const express = require('express');

const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'torqos-erp-indep-'));
process.env.DB_PATH = path.join(rootDir, 'db.sqlite');
process.env.BACKUP_DIR = path.join(rootDir, 'backups');
process.env.UPLOAD_DIR = path.join(rootDir, 'uploads');
process.env.FISCAL_TEST_ADAPTER = 'enabled';
process.env.FISCAL_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

const db = require('../db');
const { getDefaultState, persistState } = require('../lib/repository/stateRepository');
const fiscalConfigService = require('../services/fiscal/fiscalConfigService');
const fiscalLifecycleService = require('../services/fiscal/fiscalLifecycleService');
const review = require('../services/fiscal/review');
const { createFiscalRouter } = require('../services/fiscal/router');

test('Independência ERP TorqOS — NFC-e 65, Venda PDV, Devolução/ST, Inutilização, Manifestação e Pacote .ZIP', { timeout: 30000 }, async (t) => {
  await db.initDB();
  t.after(async () => {
    await db.closeDB().catch(() => {});
    fs.rmSync(rootDir, { recursive: true, force: true });
  });

  const tenantId = 'tenant_torqos_erp_1';
  const cnpj = '12345678000195';

  const regra55 = {
    tipo: 'documento',
    modelo: '55',
    versao: 'erp-v2',
    validadoPor: 'test',
    vigenteDesde: '2020-01-01',
    vigenteAte: '2099-01-01',
    reformaValidada: true,
    reformaEmissaoAtiva: true,
    stIpiValidado: true,
    numeracaoValidada: true,
    cnpj,
    uf: 'GO',
    municipio: '5208707',
    regime: 'simples_nacional',
    campos: {
      natureza_operacao: 'Devolucao de mercadoria / Garantia',
      tipo_documento: 1,
      finalidade_emissao: 4,
      chave_nfe_referenciada: '52260912345678000195550010000001231000000123',
      local_destino: 1,
      consumidor_final: 1,
      presenca_comprador: 1,
      modalidade_frete: 9
    }
  };

  const regra65 = {
    tipo: 'documento',
    modelo: '65',
    versao: 'erp-v2',
    validadoPor: 'test',
    vigenteDesde: '2020-01-01',
    vigenteAte: '2099-01-01',
    reformaValidada: true,
    numeracaoValidada: true,
    cnpj,
    uf: 'GO',
    municipio: '5208707',
    regime: 'simples_nacional',
    campos: {
      natureza_operacao: 'Venda ao consumidor final PDV',
      consumidor_final: 1,
      presenca_comprador: 1,
      modalidade_frete: 9
    }
  };

  await fiscalConfigService.saveFiscalConfig(tenantId, {
    ambiente: 'homologacao',
    provider: 'mock_homologacao',
    providerToken: 'mock-token-erp',
    certPassword: 'cert-pass-erp',
    cnpj,
    razaoSocial: 'TorqOS Auto Molas Pesadas Ltda',
    inscricaoEstadual: '101234567',
    inscricaoMunicipal: '554433',
    regimeTributario: 'simples_nacional',
    cnaePrincipal: '4520-0/01',
    codigoMunicipioIbge: '5208707',
    uf: 'GO',
    nfeSerie: 1,
    nfceSerie: 2,
    nfceProximoNumero: 50,
    regrasTributarias: [regra55, regra65]
  });

  await persistState(
    { tenantId, actorId: 'admin', role: 'tenant_admin', permissions: ['*'] },
    {
      ...getDefaultState(tenantId),
      clientes: [{ id: 'cli1', nome: 'Transportadora Cerrado', doc: '11222333000181' }],
      vendas: [
        {
          id: 'vnd_pdv_01',
          codigo: 'V-101',
          cliId: 'cli1',
          cliNome: 'Consumidor Balcão',
          itens: [{ cod: 'P001', nome: 'Grampo Mola 7/8', qtd: 2, preco: 120, ncm: '73201000', cfop: '5102' }]
        }
      ],
      pecas: [
        { id: 'P001', codigo: 'P001', nome: 'Grampo Mola 7/8', ncm: '73201000', unidade: 'UN', qtd: 18, custoMedio: 68.5 },
        { id: 'P002', codigo: 'P002', nome: 'Cuíca Freio 30/30', ncm: '87083090', unidade: 'UN', qtd: 6, custoMedio: 195.0 }
      ],
      fiscalXmlsRecebidos: [
        { chave: '52260900112233000199550010000007771000000777', numero: '777', xml: '<nfeProc><NFe/></nfeProc>' }
      ]
    }
  );

  await t.test('1. NFC-e (65) sem destinatário completo e transmissão autorizada', async () => {
    const draft = await fiscalLifecycleService.criarRascunhoDocumentoFiscal({
      tenantId,
      modelo: '65',
      origemTipo: 'venda',
      origemId: 'pdv_avulso_1',
      destinatario: {},
      itens: [{
        codigoInterno: 'P001',
        descricao: 'Filtro Lubrificante Linha Pesada',
        quantidade: 1,
        valorUnitario: 95,
        unidade: 'UN',
        ncm: '84212300',
        cfop: '5102',
        origem: '0',
        csosn: '500',
        cstPIS: '06',
        cstCOFINS: '06',
        aliquotaICMS: 0,
        aliquotaPIS: 0,
        aliquotaCOFINS: 0,
        aliquotaCBS: 0,
        aliquotaIBS: 0
      }],
      idempotencyKey: 'nfce_balcao_01'
    });
    assert.equal(draft.modelo, '65');
    assert.equal(draft.serie, '2');

    const rev = await review.reviewDocument({ documentId: draft.id, tenantId, actorId: 'admin' });
    assert.equal(rev.ok, true);

    const tr = await fiscalLifecycleService.transmitirDocumentoFiscal({ documentId: draft.id, tenantId, usuario: 'admin' });
    assert.equal(tr.ok, true);
    assert.equal(tr.status, 'autorizado');
    assert.equal(tr.documento.chaveAcesso.slice(20, 22), '65');
  });

  await t.test('2. NF-e 55 Devolução com chave referenciada, CSOSN 500, ICMS-ST e IBS/CBS', async () => {
    const devDraft = await fiscalLifecycleService.criarRascunhoDocumentoFiscal({
      tenantId,
      modelo: '55',
      destinatario: {
        documento: '11222333000181',
        nome: 'Fornecedor Eixos Brasil Ltda',
        indicadorIE: '1',
        logradouro: 'Av Perimetral',
        numero: '100',
        bairro: 'Distrito Industrial',
        municipio: 'Goiânia',
        codigoMunicipio: '5208707',
        uf: 'GO',
        cep: '74000000'
      },
      itens: [{
        codigoInterno: 'P002',
        descricao: 'Cuíca Freio 30/30',
        quantidade: 1,
        valorUnitario: 200,
        unidade: 'UN',
        ncm: '87083090',
        cfop: '5411',
        origem: '0',
        csosn: '500',
        mvaST: 40,
        aliquotaICMSST: 19,
        cstPIS: '06',
        cstCOFINS: '06',
        aliquotaICMS: 0,
        aliquotaPIS: 0,
        aliquotaCOFINS: 0,
        aliquotaCBS: 0.9,
        aliquotaIBS: 0.1
      }],
      idempotencyKey: 'nfe_devolucao_01'
    });

    const docObj = await fiscalLifecycleService.obterDocumentoFiscalPorId(devDraft.id, tenantId);
    const payload = review.buildPayload(docObj, await fiscalConfigService.getFiscalConfig(tenantId));
    assert.equal(payload.finalidade_emissao, 4);
    assert.equal(payload.notas_referenciadas[0].chave_nfe, regra55.campos.chave_nfe_referenciada);
    assert.ok(payload.items[0].icms_valor_st > 0);
    assert.ok(payload.items[0].cbs_valor > 0);

    await review.reviewDocument({ documentId: devDraft.id, tenantId, actorId: 'admin' });
    const tr = await fiscalLifecycleService.transmitirDocumentoFiscal({ documentId: devDraft.id, tenantId, usuario: 'admin' });
    assert.equal(tr.ok, true);
  });

  await t.test('3. Rotas REST /vendas/:id, /inutilizacoes, /nfe/manifestar e /pacote-contador (.zip)', async () => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.securityContext = { actorType: 'user', actorId: 'gerente_erp', role: 'tenant_admin', tenantId, permissions: ['*'] };
      next();
    });
    app.use('/api/fiscal', createFiscalRouter());
    const srv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });

    try {
      const base = `http://127.0.0.1:${srv.address().port}/api/fiscal`;

      const resVenda = await fetch(`${base}/vendas/vnd_pdv_01`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelo: '65' })
      });
      assert.equal(resVenda.status, 201);
      const docVenda = await resVenda.json();
      assert.equal(docVenda.modelo, '65');
      assert.equal(docVenda.origemTipo, 'venda');

      const resInut = await fetch(`${base}/inutilizacoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelo: '65',
          serie: '2',
          numeroInicial: 45,
          numeroFinal: 49,
          justificativa: 'Inutilização por falha de energia durante emissão no balcão'
        })
      });
      assert.equal(resInut.status, 200);
      const inutData = await resInut.json();
      assert.equal(inutData.ok, true);
      assert.ok(inutData.inutilizacao.protocolo);

      const resListInut = await fetch(`${base}/inutilizacoes`);
      const listInutJson = await resListInut.json();
      assert.equal(listInutJson.inutilizacoes.length, 1);

      const resManif = await fetch(`${base}/nfe/manifestar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chaveAcesso: '52260900112233000199550010000007771000000777',
          tipo: 'confirmacao'
        })
      });
      assert.equal(resManif.status, 200);
      const manifData = await resManif.json();
      assert.equal(manifData.ok, true);
      assert.equal(manifData.manifestacao.tipoManifesto, 'confirmacao');

      const comp = new Date().toISOString().slice(0, 7);
      const resPkgJson = await fetch(`${base}/pacote-contador?competencia=${comp}&formato=json`);
      assert.equal(resPkgJson.status, 200);
      const pkgJson = await resPkgJson.json();
      assert.equal(pkgJson.ok, true);
      assert.ok(pkgJson.documentosEmitidos >= 3);
      assert.equal(pkgJson.inutilizacoes, 1);
      assert.equal(pkgJson.manifestacoes, 1);
      assert.equal(pkgJson.xmlsRecebidos, 1);
      assert.equal(pkgJson.valorInventarioEstoque, 2403);

      const resZip = await fetch(`${base}/pacote-contador?competencia=${comp}`);
      assert.equal(resZip.status, 200);
      assert.ok(resZip.headers.get('content-type').includes('application/zip'));
      const zipBuf = Buffer.from(await resZip.arrayBuffer());
      assert.equal(zipBuf.subarray(0, 4).toString('binary'), 'PK\x03\x04');
      assert.ok(zipBuf.includes(Buffer.from('resumo_fiscal.json')));
      assert.ok(zipBuf.includes(Buffer.from('inventario_bloco_h.csv')));
      assert.ok(zipBuf.includes(Buffer.from('resumo_mensal_contador.csv')));
      assert.ok(zipBuf.includes(Buffer.from('xmls_emitidos/')));
      assert.ok(zipBuf.includes(Buffer.from('xmls_recebidos/')));
    } finally {
      await new Promise(r => srv.close(r));
    }
  });
});
