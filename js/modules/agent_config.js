/**
 * Módulo Orquestrador e Fachada de Configurações: agent_config.js
 * Pátio-CRM — Configurações Gerais da Oficina, Assistente IA e Usuários
 * Arquitetura Modular (< 350 linhas).
 *
 * Submódulos especializados em js/modules/:
 * - agent_config_modal.js: drawer de configuração do assistente
 * - agent_config_voice_tts.js: catálogo de vozes e síntese de fala
 * - agent_config_actions.js: sincronização de configurações e briefings
 * - agent_config_brand.js: identidade visual, motor camaleão e integrações
 * - agent_config_tabs.js: abas gerais (geral, plano de contas, caixas, fiscal)
 * - agent_config_usuarios.js: gestão de usuários RBAC e trilha de auditoria
 */

function renderConteudoAbaConfiguracoes(aba) {
  if (aba === 'geral' && typeof renderAbaGeral === 'function') return renderAbaGeral();
  if (aba === 'plano_contas' && typeof renderAbaPlanoContas === 'function') return renderAbaPlanoContas();
  if (aba === 'contas_caixa' && typeof renderAbaContasCaixa === 'function') return renderAbaContasCaixa();
  if (aba === 'operacoes' && typeof renderAbaOperacoes === 'function') return renderAbaOperacoes();
  if (aba === 'formas_pgto' && typeof viewFormasPgto === 'function') return viewFormasPgto();
  if (aba === 'boletos' && typeof viewBoletos === 'function') return viewBoletos();
  if (aba === 'cobrancas' && typeof viewCobrancas === 'function') return viewCobrancas();
  if (aba === 'fiscal' && typeof renderAbaFiscalConfig === 'function') return renderAbaFiscalConfig();
  if (aba === 'dados_tributarios') {
    const sub = (typeof S !== 'undefined' && S.ui && S.ui.subAbaTributario) || 'geral';
    const nav = `<div class="folder-tabs" style="margin-bottom:12px">
      <button type="button" class="folder-tab ${sub === 'geral' ? 'ativo' : ''}" onclick="S.ui.subAbaTributario='geral';render()">Dados Tributários & IVA Dual</button>
      <button type="button" class="folder-tab ${sub === 'regras' ? 'ativo' : ''}" onclick="S.ui.subAbaTributario='regras';render()">Matriz de Regras CFOP</button>
      <button type="button" class="folder-tab ${sub === 'simulador' ? 'ativo' : ''}" onclick="S.ui.subAbaTributario='simulador';render()">Simulador Reforma</button>
    </div>`;
    if (sub === 'regras' && typeof viewRegrasTributarias === 'function') return nav + viewRegrasTributarias();
    if (sub === 'simulador' && typeof viewSimuladorFiscal === 'function') return nav + viewSimuladorFiscal();
    if (typeof viewTributario === 'function') return nav + viewTributario();
  }
  if (aba === 'contabil' && typeof viewContabil === 'function') return viewContabil();
  if (aba === 'usuarios' && typeof renderAbaUsuarios === 'function') return renderAbaUsuarios();
  if (aba === 'api' && typeof renderAbaIntegracoesApi === 'function') return renderAbaIntegracoesApi();
  return '<div class="card card-p">Módulo de configuração não carregado.</div>';
}

function viewSuperMenuConfiguracoes() {
  const abaAtiva = S.ui.abaCfg || 'geral';

  return `
  <!-- SUPER-MENU DE CONFIGURAÇÕES ENTERPRISE (12 ABAS) -->
  <div class="folder-tabs" style="margin-bottom:16px;overflow-x:auto;white-space:nowrap;padding-bottom:4px">
    ${ABAS_CONFIGURACOES.map(a => `
      <button class="folder-tab ${abaAtiva === a.id ? 'ativo' : ''}" onclick="setAbaConfiguracoes('${a.id}')" style="display:inline-flex;align-items:center;gap:6px">
        <span>${a.icon}</span>
        <span style="font-weight:700">${a.label}</span>
      </button>
    `).join('')}
  </div>

  <div id="conteudo_aba_configuracoes">
    ${renderConteudoAbaConfiguracoes(abaAtiva)}
  </div>`;
}

if (typeof window !== 'undefined') {
  window.renderConteudoAbaConfiguracoes = renderConteudoAbaConfiguracoes;
  window.viewSuperMenuConfiguracoes = viewSuperMenuConfiguracoes;
  if (typeof folhaConfigAssistente === 'function') window.folhaConfigAssistente = folhaConfigAssistente;
  if (typeof abrirConfiguracoesAgente === 'function') window.abrirConfiguracoesAgente = abrirConfiguracoesAgente;
  if (typeof popularSelectVozesModal === 'function') window.popularSelectVozesModal = popularSelectVozesModal;
  if (typeof aoMudarVozInline === 'function') window.aoMudarVozInline = aoMudarVozInline;
  if (typeof selecionarSugestaoNome === 'function') window.selecionarSugestaoNome = selecionarSugestaoNome;
  if (typeof atualizarGeneroSelecionado === 'function') window.atualizarGeneroSelecionado = atualizarGeneroSelecionado;
  if (typeof executarTesteModalVoz === 'function') window.executarTesteModalVoz = executarTesteModalVoz;
  if (typeof salvarConfigAssistenteModal === 'function') window.salvarConfigAssistenteModal = salvarConfigAssistenteModal;
  if (typeof gerarEVisualizarBriefing === 'function') window.gerarEVisualizarBriefing = gerarEVisualizarBriefing;
  if (typeof setAbaConfiguracoes === 'function') window.setAbaConfiguracoes = setAbaConfiguracoes;
  if (typeof processarUploadLogoCamaleao === 'function') window.processarUploadLogoCamaleao = processarUploadLogoCamaleao;
  if (typeof atualizarCorManual === 'function') window.atualizarCorManual = atualizarCorManual;
  if (typeof restaurarCoresPadrao === 'function') window.restaurarCoresPadrao = restaurarCoresPadrao;
  if (typeof salvarConfigGeralForm === 'function') window.salvarConfigGeralForm = salvarConfigGeralForm;
}
if (typeof globalThis !== 'undefined') {
  globalThis.renderConteudoAbaConfiguracoes = renderConteudoAbaConfiguracoes;
  globalThis.viewSuperMenuConfiguracoes = viewSuperMenuConfiguracoes;
}
