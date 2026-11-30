/* Submódulo de Identidade Visual, Motor Camaleão e Integrações API: agent_config_brand.js */
/* Pátio-CRM — Submódulo extraído de js/modules/agent_config.js (< 350 linhas) */

/* =====================================================================
   PÁTIO CRM — SUPER-MENU DE CONFIGURAÇÕES ENTERPRISE (12 ABAS)
===================================================================== */

const ABAS_CONFIGURACOES = [
  { id: 'geral', label: 'GERAL', icon: '🏢' },
  { id: 'plano_contas', label: 'PLANO DE CONTAS', icon: '📊' },
  { id: 'contas_caixa', label: 'CONTAS CAIXA', icon: '🏦' },
  { id: 'operacoes', label: 'OPERAÇÕES', icon: '🚛' },
  { id: 'formas_pgto', label: 'FORMAS PGTO', icon: '💳' },
  { id: 'boletos', label: 'BOLETOS', icon: '📄' },
  { id: 'cobrancas', label: 'COBRANÇAS', icon: '📲' },
  { id: 'fiscal', label: 'FISCAL', icon: '🧾' },
  { id: 'dados_tributarios', label: 'DADOS TRIBUTÁRIOS', icon: '⚖️' },
  { id: 'contabil', label: 'CONTÁBIL', icon: '📑' },
  { id: 'usuarios', label: 'USUÁRIOS', icon: '👥' },
  { id: 'api', label: 'API', icon: '🔌' }
];

function setAbaConfiguracoes(abaId) {
  S.ui.abaCfg = abaId;
  render();
}

function processarUploadLogoCamaleao(input) {
  const file = input.files && input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64 = e.target.result;
    
    // Extrai paleta usando motor camaleão
    if (typeof extrairPaletaDaImagem === 'function') {
      extrairPaletaDaImagem(base64, (paleta) => {
        S.cfg = S.cfg || {};
        S.cfg.identidadeVisual = S.cfg.identidadeVisual || {};
        S.cfg.identidadeVisual.logo = base64;
        S.cfg.identidadeVisual.logoUrl = base64;
        S.cfg.identidadeVisual.paleta = paleta;

        if (typeof aplicarTemaDinamico === 'function') {
          aplicarTemaDinamico(paleta);
        }
        if (typeof salvar === 'function') salvar(); else if (typeof salvarLocal === 'function') salvarLocal();
        render();
        torrar('✨ Logotipo processado! Cores Camaleão extraídas e aplicadas em tempo real.', 'sucesso');
      });
    } else {
      S.cfg = S.cfg || {};
      S.cfg.identidadeVisual = S.cfg.identidadeVisual || {};
      S.cfg.identidadeVisual.logo = base64;
      if (typeof salvar === 'function') salvar(); else if (typeof salvarLocal === 'function') salvarLocal();
      render();
      torrar('Logotipo salvo com sucesso!', 'sucesso');
    }
  };
  reader.readAsDataURL(file);
}

function atualizarCorManual(varName, cor) {
  document.documentElement.style.setProperty(varName, cor);
  S.cfg = S.cfg || {};
  S.cfg.identidadeVisual = S.cfg.identidadeVisual || {};
  S.cfg.identidadeVisual.coresManuais = S.cfg.identidadeVisual.coresManuais || {};
  S.cfg.identidadeVisual.coresManuais[varName] = cor;
  
  if (varName === '--brand-primary') {
    document.documentElement.style.setProperty('--brand-primary-hover', cor);
  }
  if (typeof salvar === 'function') salvar(); else if (typeof salvarLocal === 'function') salvarLocal();
  torrar(`Cor ${varName} atualizada para ${cor}`, 'neutro');
}

function restaurarCoresPadrao() {
  const defaultPrimary = '#0f766e';
  const defaultAccent = '#f59e0b';
  document.documentElement.style.setProperty('--brand-primary', defaultPrimary);
  document.documentElement.style.setProperty('--brand-primary-hover', '#115e59');
  document.documentElement.style.setProperty('--brand-primary-light', '#f0fdfa');
  document.documentElement.style.setProperty('--brand-accent', defaultAccent);
  
  if (S.cfg && S.cfg.identidadeVisual) {
    delete S.cfg.identidadeVisual.coresManuais;
    delete S.cfg.identidadeVisual.paleta;
  }
  if (typeof salvar === 'function') salvar(); else if (typeof salvarLocal === 'function') salvarLocal();
  render();
  torrar('Paleta restaurada para o padrão Pátio CRM!', 'sucesso');
}

function salvarConfigGeralForm() {
  S.cfg = S.cfg || {};
  S.cfg.empresa = document.getElementById('cfg_empresa_nome')?.value || S.cfg.empresa;
  S.cfg.razaoSocial = document.getElementById('cfg_razao_social')?.value || S.cfg.razaoSocial;
  S.cfg.cnpj = document.getElementById('cfg_cnpj')?.value || S.cfg.cnpj;
  S.cfg.ie = document.getElementById('cfg_ie')?.value || S.cfg.ie;
  S.cfg.fone = document.getElementById('cfg_fone')?.value || S.cfg.fone;
  S.cfg.endereco = document.getElementById('cfg_endereco')?.value || S.cfg.endereco;
  S.cfg.email = document.getElementById('cfg_email')?.value || S.cfg.email;
  S.cfg.chavePix = document.getElementById('cfg_chave_pix')?.value || S.cfg.chavePix;

  const mkEl = document.getElementById('cfg_markup_padrao');
  if (mkEl) {
    const mkVal = Math.max(0, +mkEl.value || 0);
    S.cfg.markupPadrao = mkVal;
    if (typeof S.cfg.empresa === 'object') S.cfg.empresa.markupPadrao = mkVal;
    if (S.empresa) S.empresa.markupPadrao = mkVal;
  }

  if (typeof salvar === 'function') salvar(); else if (typeof salvarLocal === 'function') salvarLocal();
  torrar('Configurações gerais salvas com sucesso!', 'sucesso');
}


function renderAbaIntegracoesApi() {
  const apiHtml = typeof viewAPI === 'function' ? viewAPI() : '';
  return `
    <div style="display:flex;flex-direction:column;gap:16px">
      ${apiHtml}
      <div class="card card-p" style="max-width:860px;margin:0 auto;width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div>
          <b style="font-size:14px">Assistente Operacional & Configuração de Voz (Verônica)</b>
          <div class="mini">Ajuste o timbre de voz, personalidade e envio de briefings operacionais.</div>
        </div>
        <button type="button" class="btn btn-primario" onclick="abrirConfiguracoesAgente()">Abrir Painel de Voz</button>
      </div>
    </div>`;
}

if (typeof window !== 'undefined') {
  window.ABAS_CONFIGURACOES = ABAS_CONFIGURACOES;
  window.setAbaConfiguracoes = setAbaConfiguracoes;
  window.processarUploadLogoCamaleao = processarUploadLogoCamaleao;
  window.atualizarCorManual = atualizarCorManual;
  window.restaurarCoresPadrao = restaurarCoresPadrao;
  window.salvarConfigGeralForm = salvarConfigGeralForm;
  window.renderAbaIntegracoesApi = renderAbaIntegracoesApi;
}
if (typeof globalThis !== 'undefined') {
  globalThis.ABAS_CONFIGURACOES = ABAS_CONFIGURACOES;
  globalThis.setAbaConfiguracoes = setAbaConfiguracoes;
  globalThis.processarUploadLogoCamaleao = processarUploadLogoCamaleao;
  globalThis.atualizarCorManual = atualizarCorManual;
  globalThis.restaurarCoresPadrao = restaurarCoresPadrao;
  globalThis.salvarConfigGeralForm = salvarConfigGeralForm;
  globalThis.renderAbaIntegracoesApi = renderAbaIntegracoesApi;
}
