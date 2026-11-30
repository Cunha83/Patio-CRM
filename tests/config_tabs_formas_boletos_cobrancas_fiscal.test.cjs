'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function criarSandboxConfig(cfgInicial = {}) {
  const salvos = [];
  const retornos = [];
  const chamadasFetch = [];
  const elements = {};
  const ctx = vm.createContext({
    S: { ui: {}, cfg: cfgInicial },
    salvamentos: salvos,
    retornos,
    hoje: () => '2026-11-27',
    esc: v => String(v == null ? '' : v).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])),
    ico: () => '',
    brl: v => `R$ ${Number(v || 0).toFixed(2)}`,
    salvar: () => salvos.push(JSON.parse(JSON.stringify(ctx.S.cfg))),
    salvarLocal: () => salvos.push(JSON.parse(JSON.stringify(ctx.S.cfg))),
    render: () => {},
    torrar: () => {},
    abrirTelaRetornoOperacao: opts => retornos.push(opts),
    obterDiagnosticoIntegracoes: () => ({
      cnpjValido: true, cnpj: '12345678000190',
      certificadoA1: Boolean((ctx.S.cfg.fiscalCofre && ctx.S.cfg.fiscalCofre.hasCertA1) || ctx.S.cfg.certificadoA1Nome),
      certificadoNome: ctx.S.cfg.certificadoA1Nome || '',
      provedorFiscal: Boolean(ctx.S.cfg.fiscalCofre && ctx.S.cfg.fiscalCofre.hasProviderToken),
      whatsappApi: Boolean(ctx.S.cfg.integracoes && ctx.S.cfg.integracoes.whatsapp && ctx.S.cfg.integracoes.whatsapp.deviceToken),
      bancoPix: Boolean(ctx.S.cfg.chavePix),
      apiPlacas: false,
      serasa: false
    }),
    irParaConfiguracaoModulo: () => {},
    viewPlanoContas: () => '<div class="card card-p">Plano de Contas</div>',
    folhaConfigAssistente: () => {},
    abrirConfiguracoesAgente: () => {},
    popularSelectVozesModal: () => {},
    aoMudarVozInline: () => {},
    selecionarSugestaoNome: () => {},
    atualizarGeneroSelecionado: () => {},
    executarTesteModalVoz: () => {},
    salvarConfigAssistenteModal: () => {},
    gerarEVisualizarBriefing: () => {},
    getComputedStyle: () => ({ getPropertyValue: () => '#0f766e' }),
    fetch: async (url, init = {}) => {
      chamadasFetch.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({ hasProviderToken: true, hasCertPassword: true, hasCertA1: false })
      };
    },
    chamadasFetch,
    document: {
      documentElement: {},
      getElementById: id => elements[id] || null
    },
    setElements: map => Object.assign(elements, map)
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;

  for (const mod of [
    'js/modules/cadastros_formas_pgto.js',
    'js/modules/cadastros_config_integracoes.js',
    'js/modules/cadastros_fiscal_regras.js',
    'js/modules/agent_config_brand.js',
    'js/modules/agent_config_tabs.js',
    'js/modules/agent_config.js'
  ]) {
    vm.runInContext(read(mod), ctx);
  }
  return ctx;
}

test('Todas as 12 abas do Super-Menu de Configurações renderizam sem fallback "em desenvolvimento"', () => {
  const ctx = criarSandboxConfig({ empresa: 'Oficina Teste' });
  assert.equal(ctx.ABAS_CONFIGURACOES.length, 12);

  for (const aba of ctx.ABAS_CONFIGURACOES) {
    const html = ctx.renderConteudoAbaConfiguracoes(aba.id);
    assert.ok(typeof html === 'string' && html.length > 40, `Aba ${aba.id} deve retornar HTML válido`);
    assert.ok(!html.includes('Aba em desenvolvimento'), `Aba ${aba.id} não deve estar em desenvolvimento`);
  }
});

test('Formas de Pagamento — Cadastro, toggle e renderOptionsFormasPgto funcionam com S.cfg.formasPgto indefinido', () => {
  const ctx = criarSandboxConfig({});
  const html = ctx.viewFormasPgto();
  assert.match(html, /Formas de Pagamento Aceitas/);
  assert.match(html, /adicionarFormaPagamentoCfg/);

  ctx.setElements({
    nova_forma_nome: { value: 'Cartão BNDES' },
    nova_forma_tipo: { value: 'credito' },
    nova_forma_prazo: { value: '45' },
    nova_forma_taxa: { value: '3.2' }
  });
  ctx.adicionarFormaPagamentoCfg();
  assert.ok(ctx.S.cfg.formasPgto.some(f => f.nome === 'Cartão BNDES' && f.prazoDias === 45 && f.taxaPct === 3.2));

  const idx = ctx.S.cfg.formasPgto.findIndex(f => f.nome === 'Cartão BNDES');
  assert.match(ctx.renderOptionsFormasPgto('Cartão BNDES'), /value="Cartão BNDES" selected/);

  ctx.alternarStatusFormaPgtoCfg(idx);
  assert.equal(ctx.S.cfg.formasPgto[idx].ativo, false);
  assert.ok(!ctx.renderOptionsFormasPgto('Pix').includes('Cartão BNDES'));

  ctx.removerFormaPagamentoCfg(idx);
  assert.ok(!ctx.S.cfg.formasPgto.some(f => f.nome === 'Cartão BNDES'));
});

test('Boletos & Cobranças — Parametrização bancária e régua funcionam com objetos vazios e gravam retorno', () => {
  const ctx = criarSandboxConfig({ chavePix: 'pix@oficina.com.br' });
  const htmlBol = ctx.viewBoletos();
  assert.match(htmlBol, /Parametrização Bancária/);

  ctx.setElements({
    cfg_bol_banco: { value: '756' },
    cfg_bol_agencia: { value: '3010' },
    cfg_bol_conta: { value: '12345-6' },
    cfg_bol_convenio: { value: '998877' },
    cfg_bol_cnab: { value: 'CNAB 240' },
    cfg_bol_multa: { value: '2.5' },
    cfg_bol_juros: { value: '1.5' },
    cfg_bol_hibrido: { checked: true }
  });
  ctx.salvarConfigBoletosForm();
  assert.equal(ctx.S.cfg.boletos.bancoCodigo, '756');
  assert.equal(ctx.S.cfg.boletos.convenio, '998877');
  assert.equal(ctx.S.cfg.pix.multaPct, 2.5);
  assert.match(ctx.retornos[ctx.retornos.length - 1].titulo, /Homologação de Boletos/);

  const htmlCob = ctx.viewCobrancas();
  assert.match(htmlCob, /Régua de Cobrança Automatizada/);
  const qtdAntes = ctx.S.cfg.reguaCobranca.length;
  ctx.adicionarGatilhoCobranca();
  assert.equal(ctx.S.cfg.reguaCobranca.length, qtdAntes + 1);
  ctx.removerGatilhoCobranca(0);
  assert.equal(ctx.S.cfg.reguaCobranca.length, qtdAntes);
  ctx.salvarConfigCobrancasForm();
  assert.match(ctx.retornos[ctx.retornos.length - 1].titulo, /Régua de Cobrança Salva/);
});

test('Fiscal, Contábil e APIs — Persistência completa sem crash com estado mínimo e zero chave falsa', async () => {
  const ctx = criarSandboxConfig({});
  assert.match(ctx.renderAbaFiscalConfig(), /Senha do Certificado A1/);
  ctx.setElements({
    cfg_fisc_ambiente: { value: 'Produção' },
    cfg_fisc_serie: { value: '2' },
    cfg_fisc_numero: { value: '450' },
    cfg_fisc_senha_cert: { value: 'segredo-a1' },
    cfg_fisc_cfop: { value: '5405' },
    cfg_fisc_token: { value: 'focus_tok_real' }
  });
  await ctx.salvarConfigFiscalForm();
  assert.equal(ctx.S.cfg.ambienteNfe, 'Produção');
  assert.equal(ctx.S.cfg.numeroNfe, 450);
  assert.equal(ctx.S.cfg.senhaCertificado, undefined);
  assert.equal(ctx.S.cfg.cfopPadrao, '5405');
  assert.equal(ctx.S.cfg.provedorFiscalToken, undefined);
  assert.equal(ctx.S.cfg.fiscalCofre.hasProviderToken, true);
  assert.equal(ctx.S.cfg.fiscalCofre.hasCertPassword, true);
  assert.ok(ctx.chamadasFetch.some(c => c.url === '/api/fiscal/credenciais' && JSON.parse(c.init.body).providerToken === 'focus_tok_real'));

  assert.match(ctx.viewContabil(), /Escritório de Contabilidade/);
  ctx.setElements({
    cfg_cont_escritorio: { value: 'Contábil Forte Ltda' },
    cfg_cont_crc: { value: 'SP-999111/O-0' },
    cfg_cont_envio_auto: { checked: true }
  });
  ctx.salvarConfigContabilForm();
  assert.equal(ctx.S.cfg.contabil.escritorio, 'Contábil Forte Ltda');
  assert.equal(ctx.S.cfg.contabil.envioAutomatico, true);

  const htmlApi = ctx.renderAbaIntegracoesApi();
  assert.ok(!htmlApi.includes('patio_live_sk_948293847291847298374928'), 'Chave fictícia deve ser removida');
  assert.match(htmlApi, /Focus NF-e/);
});
