/* Submódulo de Renderização de Abas Gerais de Configurações: agent_config_tabs.js */
/* Pátio-CRM — Submódulo extraído de js/modules/agent_config.js (< 350 linhas) */

function renderAbaGeral() {
  const cfg = S.cfg || {};
  const idVisual = cfg.identidadeVisual || {};
  const corPrimariaAtual = getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim() || '#0f766e';
  const corAccentAtual = getComputedStyle(document.documentElement).getPropertyValue('--brand-accent').trim() || '#f59e0b';
    return `
    <div style="display:flex;flex-direction:column;gap:18px">
      <!-- Motor Camaleão & Identidade White-Label -->
      <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
        <div class="entre" style="margin-bottom:14px;border-bottom:1px solid #e2e8f0;padding-bottom:10px">
          <div>
            <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700;color:#0f172a">🎨 Motor Camaleão — Identidade White-Label</h3>
            <div style="font-size:12.5px;color:#64748b">Faça o upload do logo da sua oficina para extrair as cores dominantes via HTML5 Canvas</div>
          </div>
          <button class="btn btn-neutro" onclick="restaurarCoresPadrao()" style="font-size:11.5px;padding:6px 12px">
            Restaurar Cores Padrão
          </button>
        </div>

        <div style="display:grid;grid-template-columns:160px 1fr;gap:20px;align-items:center">
          <!-- Preview da Logo -->
          <div style="width:160px;height:90px;background:#f8fafc;border:2px dashed #cbd5e1;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:8px">
            ${idVisual.logo || idVisual.logoUrl 
              ? `<img src="${idVisual.logo || idVisual.logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain">` 
              : `<span style="font-size:12px;color:#94a3b8;text-align:center">Sem logotipo</span>`}
          </div>

          <div>
            <label class="btn btn-primario" style="cursor:pointer;display:inline-flex;align-items:center;gap:8px;font-size:13px;padding:8px 16px;font-weight:700">
              <span>📷 Fazer Upload da Logo (PNG / JPG / SVG)</span>
              <input type="file" accept="image/png,image/jpeg,image/svg+xml" onchange="processarUploadLogoCamaleao(this)" style="display:none">
            </label>
            <div style="font-size:11.5px;color:#64748b;margin-top:8px">
              O sistema ignora fundos brancos/cinzas e detecta automaticamente a <b>Cor Primária</b> e <b>Secundária (Accent)</b>.
            </div>

            <!-- Fallback Color Pickers Manuais -->
            <div style="display:flex;gap:18px;margin-top:14px;align-items:center;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px">
                <input type="color" id="cfg_picker_primaria" value="${corPrimariaAtual}" onchange="atualizarCorManual('--brand-primary', this.value)" style="width:34px;height:34px;border:none;border-radius:6px;cursor:pointer">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#0f172a">Cor Primária (Header/Bordas)</div>
                  <div style="font-size:11px;color:#64748b">${corPrimariaAtual}</div>
                </div>
              </div>

              <div style="display:flex;align-items:center;gap:8px">
                <input type="color" id="cfg_picker_accent" value="${corAccentAtual}" onchange="atualizarCorManual('--brand-accent', this.value)" style="width:34px;height:34px;border:none;border-radius:6px;cursor:pointer">
                <div>
                  <div style="font-size:12px;font-weight:700;color:#0f172a">Cor Secundária (Accent / Destaques)</div>
                  <div style="font-size:11px;color:#64748b">${corAccentAtual}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Dados Cadastrais da Empresa -->
      <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
        <h3 style="margin:0 0 14px 0;font-size:16px;font-weight:700;color:#0f172a">🏢 Dados da Empresa & Cabeçalho de Impressão</h3>
        
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Nome Fantasia:</label>
            <input type="text" id="cfg_empresa_nome" class="campo-texto" value="${esc(cfg.empresa || 'Auto Molas Fort')}" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Razão Social:</label>
            <input type="text" id="cfg_razao_social" class="campo-texto" value="${esc(cfg.razaoSocial || 'Auto Molas Fortaleza Suspensões Ltda')}" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">CNPJ:</label>
            <input type="text" id="cfg_cnpj" class="campo-texto" value="${esc(cfg.cnpj || '12.345.678/0001-90')}" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Inscrição Estadual (IE):</label>
            <input type="text" id="cfg_ie" class="campo-texto" value="${esc(cfg.ie || '06.123.456-7')}" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Telefone / WhatsApp Comercial:</label>
            <input type="text" id="cfg_fone" class="campo-texto" value="${esc(cfg.fone || '(85) 3456-7890 / (85) 99876-5432')}" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">E-mail Comercial:</label>
            <input type="text" id="cfg_email" class="campo-texto" value="${esc(cfg.email || 'contato@automolasfort.com.br')}" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Markup Padrão da Empresa (% Margem):</label>
            <input type="number" id="cfg_markup_padrao" class="campo-texto" value="${cfg.markupPadrao !== undefined ? cfg.markupPadrao : (cfg.empresa?.markupPadrao || 40)}" min="0" step="5" style="width:100%;height:36px;font-size:13px;font-weight:700" title="Margem sugerida para preço de venda sobre o custo de reposição">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Endereço Completo (Pátio / Oficina):</label>
            <input type="text" id="cfg_endereco" class="campo-texto" value="${esc(cfg.endereco || 'Rodovia BR-116, Km 14, Nº 4500 - Distrito Industrial')}" style="width:100%;height:36px;font-size:13px">
          </div>
        </div>

        <div style="margin-top:16px;display:flex;justify-content:flex-end">
          <button class="btn btn-primario" onclick="salvarConfigGeralForm()" style="font-weight:700;padding:10px 20px">
            Salvar Dados da Oficina
          </button>
        </div>
      </div>

      <!-- Gestão Permanente da Base de Dados -->
      ${typeof viewPainelGestaoBancoDados === 'function' ? viewPainelGestaoBancoDados() : ''}
    </div>`;
}

function renderAbaPlanoContas() {
  if (typeof viewPlanoContas === 'function') {
    return viewPlanoContas();
  }
  return `
    <div class="card" style="padding:20px">
      <div class="entre">
        <div>
          <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700">Estrutura do Plano de Contas</h3>
          <div class="mini">Centros de custo e classificação para DRE e conciliação bancária</div>
        </div>
        <button type="button" class="btn btn-primario" onclick="if(typeof abrirFolhaPlanoConta==='function')abrirFolhaPlanoConta()">+ Nova Conta</button>
      </div>
    </div>`;
}

function renderAbaContasCaixa() {
  const cfg = S.cfg || {};
  if (!S.contasCaixa || !S.contasCaixa.length) {
    S.contasCaixa = [
      { id: 'cx_1', tipo: 'banco', nome: 'Banco Bradesco S.A.', subtitulo: 'Conta Principal', ag: '2341', cc: '98765-4', saldo: 84190.00 },
      { id: 'cx_2', tipo: 'banco', nome: 'Banco Itaú Unibanco', subtitulo: 'Conta Secundária', ag: '0450', cc: '33412-1', saldo: 42600.00 },
      { id: 'cx_3', tipo: 'caixa', nome: 'Caixa Físico do Pátio', subtitulo: 'Caixa Balcão', ag: '—', cc: 'Dinheiro', saldo: 4250.00 }
    ];
  }
  const contas = S.contasCaixa;

  return `
    <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
      <div class="entre" style="margin-bottom:14px">
        <div>
          <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700;color:#0f172a">🏦 Contas Bancárias & Caixas Físicos</h3>
          <div style="font-size:12.5px;color:#64748b">Contas ativas para conciliação bancária, Pix e depósitos</div>
        </div>
        <button class="btn btn-primario" data-act="nova-conta-caixa" onclick="abrirModalNovaContaCaixa()">+ Nova Conta Caixa</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(240px, 1fr));gap:14px">
        ${contas.map(c => `
          <div style="background:#f8fafc;padding:16px;border-radius:8px;border:1px solid #e2e8f0">
            <div style="font-size:11px;font-weight:800;color:${c.tipo === 'banco' ? '#2563eb' : '#64748b'};text-transform:uppercase">${esc(c.subtitulo || (c.tipo === 'banco' ? 'Conta Bancária' : 'Caixa Físico'))}</div>
            <div style="font-size:16px;font-weight:800;color:#0f172a;margin:4px 0">${esc(c.nome)}</div>
            <div style="font-size:12px;color:#64748b">${c.ag && c.ag !== '—' ? 'Ag: ' + esc(c.ag) + ' · ' : ''}${esc(c.cc || '')}</div>
            <div style="font-size:18px;font-weight:800;color:#10b981;margin-top:10px">${typeof brl === 'function' ? brl(c.saldo || 0) : 'R$ ' + Number(c.saldo || 0).toFixed(2)}</div>
          </div>
        `).join('')}
      </div>
    </div>`;
}

function renderAbaOperacoes() {
  const cfg = S.cfg || {};
  const qtdBoxes = Number(cfg.qtdBoxes || 8);
  const comissao = cfg.comissaoPadrao !== undefined ? Number(cfg.comissaoPadrao) : 20;
  const exigirChecklist = cfg.exigirChecklist !== false;
  const bloquearSaida = cfg.bloquearSaidaSemFinanceiro !== false;
  return `
    <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
      <h3 style="margin:0 0 14px 0;font-size:16px;font-weight:700;color:#0f172a">Parâmetros de Operação do Pátio & Oficina</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Quantidade de Boxes de Manutenção:</label>
          <input type="number" id="cfg_op_qtd_boxes" class="campo-texto" value="${qtdBoxes}" min="1" max="30" style="width:100%;height:36px;font-size:13px">
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Comissão Padrão de Mecânicos (%):</label>
          <input type="number" id="cfg_op_comissao_padrao" class="campo-texto" value="${comissao}" min="0" max="100" style="width:100%;height:36px;font-size:13px">
        </div>
        <div style="grid-column:span 2">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" id="cfg_op_exigir_checklist" ${exigirChecklist ? 'checked' : ''} style="width:18px;height:18px">
            <span style="font-size:13px;font-weight:600;color:#0f172a">Exigir Checklist de Entrada (Nível combustível, estepe, tacógrafo, ferramentas)</span>
          </label>
        </div>
        <div style="grid-column:span 2">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" id="cfg_op_bloquear_saida" ${bloquearSaida ? 'checked' : ''} style="width:18px;height:18px">
            <span style="font-size:13px;font-weight:600;color:#0f172a">Bloquear saída do veículo sem liquidação ou faturamento aprovado pelo Financeiro</span>
          </label>
        </div>
      </div>
      <div style="margin-top:16px;display:flex;justify-content:flex-end">
        <button type="button" class="btn btn-primario" onclick="salvarConfigOperacoesForm()">Salvar Parâmetros</button>
      </div>
    </div>`;
}

function salvarConfigOperacoesForm() {
  S.cfg = S.cfg || {};
  const boxesEl = document.getElementById('cfg_op_qtd_boxes');
  const comEl = document.getElementById('cfg_op_comissao_padrao');
  const chkEl = document.getElementById('cfg_op_exigir_checklist');
  const bloqEl = document.getElementById('cfg_op_bloquear_saida');
  if (boxesEl) S.cfg.qtdBoxes = Math.max(1, Math.min(30, Number(boxesEl.value) || 8));
  if (comEl) S.cfg.comissaoPadrao = Math.max(0, Math.min(100, Number(comEl.value) || 0));
  if (chkEl) S.cfg.exigirChecklist = Boolean(chkEl.checked);
  if (bloqEl) S.cfg.bloquearSaidaSemFinanceiro = Boolean(bloqEl.checked);
  if (typeof salvar === 'function') salvar();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Parâmetros Operacionais Salvos',
      status: 'sucesso',
      mensagem: 'As regras operacionais do pátio foram gravadas na base da oficina.',
      detalhes: [
        `Boxes ativos no pátio: ${S.cfg.qtdBoxes || 8}`,
        `Comissão padrão de mecânicos: ${S.cfg.comissaoPadrao ?? 20}%`,
        `Checklist obrigatório na entrada: ${S.cfg.exigirChecklist !== false ? 'Sim' : 'Não'}`,
        `Bloqueio financeiro na saída: ${S.cfg.bloquearSaidaSemFinanceiro !== false ? 'Ativo' : 'Desativado'}`
      ]
    });
  }
  if (typeof torrar === 'function') torrar('Parâmetros operacionais salvos!', 'sucesso');
}

function renderAbaFiscalConfig() {
  const cfg = S.cfg || {};
  const amb = cfg.ambienteNfe || 'Homologação (Teste)';
  const certNome = cfg.certificadoA1Nome || '';
  return `
    <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
      <h3 style="margin:0 0 14px 0;font-size:16px;font-weight:700;color:#0f172a">Configuração Fiscal & Certificado Digital A1</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Ambiente de Emissão:</label>
          <select id="cfg_fisc_ambiente" class="campo" style="width:100%;height:36px;font-size:13px">
            <option value="Produção" ${amb === 'Produção' ? 'selected' : ''}>1 - Produção (Notas Oficiais com Valor Jurídico)</option>
            <option value="Homologação (Teste)" ${amb !== 'Produção' ? 'selected' : ''}>2 - Homologação / Testes</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Certificado Digital A1 (.pfx):</label>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input type="file" id="input-cfg-cert-a1" accept=".pfx,.p12" style="font-size:12px" onchange="if(typeof selecionarCertificadoA1==='function')selecionarCertificadoA1(this)">
            <span class="selo ${certNome ? 'selo-bom' : 'selo-alerta'}">${certNome ? 'Anexado: ' + esc(certNome) : 'Certificado A1 Pendente (.pfx)'}</span>
          </div>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Série NF-e:</label>
          <input type="text" id="cfg_fisc_serie" class="campo-texto" value="${esc(cfg.serieNfe || '1')}" style="width:100%;height:36px;font-size:13px">
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Próximo Número NF-e:</label>
          <input type="number" id="cfg_fisc_numero" class="campo-texto" value="${Number(cfg.numeroNfe || 1)}" style="width:100%;height:36px;font-size:13px">
        </div>
      </div>
      <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="btn btn-secundario" onclick="if(typeof consultarStatusSefazReal==='function')consultarStatusSefazReal()">Diagnosticar SEFAZ</button>
        <button type="button" class="btn btn-primario" onclick="salvarConfigFiscalForm()">Salvar Parâmetros Fiscais</button>
      </div>
    </div>`;
}

function salvarConfigFiscalForm() {
  S.cfg = S.cfg || {};
  const ambEl = document.getElementById('cfg_fisc_ambiente');
  const serEl = document.getElementById('cfg_fisc_serie');
  const numEl = document.getElementById('cfg_fisc_numero');
  if (ambEl) S.cfg.ambienteNfe = ambEl.value;
  if (serEl) S.cfg.serieNfe = String(serEl.value || '1').trim();
  if (numEl) S.cfg.numeroNfe = Math.max(1, Number(numEl.value) || 1);
  if (typeof salvar === 'function') salvar();
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Parâmetros Fiscais Salvos',
      status: (diag.certificadoA1 && diag.provedorFiscal) ? 'sucesso' : 'alerta',
      mensagem: `Ambiente "${S.cfg.ambienteNfe}" gravado (Série ${S.cfg.serieNfe}, Próx. Nº ${S.cfg.numeroNfe}). Confira abaixo o status do Certificado A1 e integrador SEFAZ.`,
      requisitos: [
        { label: 'CNPJ do Emitente', ok: Boolean(diag.cnpjValido), detalhe: diag.cnpj || 'Pendente nos dados da empresa' },
        { label: 'Certificado Digital A1 (.pfx)', ok: Boolean(diag.certificadoA1), detalhe: diag.certificadoNome || 'Anexe o arquivo .pfx acima' },
        { label: 'Provedor Fiscal SEFAZ (Focus NF-e)', ok: Boolean(diag.provedorFiscal), detalhe: diag.provedorFiscal ? 'Token configurado' : 'Token pendente em Cadastros > APIs' }
      ]
    });
  }
  if (typeof torrar === 'function') torrar('Configurações fiscais salvas!', 'sucesso');
}

const exportsAgentCfgTabs = {
  renderAbaGeral, renderAbaPlanoContas, renderAbaContasCaixa,
  renderAbaOperacoes, renderAbaFiscalConfig,
  salvarConfigOperacoesForm, salvarConfigFiscalForm
};
if (typeof window !== 'undefined') Object.assign(window, exportsAgentCfgTabs);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsAgentCfgTabs);
if (typeof globalThis !== 'undefined') {
  globalThis.renderAbaGeral = renderAbaGeral;
  globalThis.renderAbaPlanoContas = renderAbaPlanoContas;
  globalThis.renderAbaContasCaixa = renderAbaContasCaixa;
  globalThis.renderAbaOperacoes = renderAbaOperacoes;
  globalThis.renderAbaFiscalConfig = renderAbaFiscalConfig;
}
