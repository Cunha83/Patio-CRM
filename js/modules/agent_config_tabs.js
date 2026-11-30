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
                <div><div style="font-size:12px;font-weight:700;color:#0f172a">Cor Primária (Header/Bordas)</div><div style="font-size:11px;color:#64748b">${corPrimariaAtual}</div></div>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <input type="color" id="cfg_picker_accent" value="${corAccentAtual}" onchange="atualizarCorManual('--brand-accent', this.value)" style="width:34px;height:34px;border:none;border-radius:6px;cursor:pointer">
                <div><div style="font-size:12px;font-weight:700;color:#0f172a">Cor Secundária (Accent / Destaques)</div><div style="font-size:11px;color:#64748b">${corAccentAtual}</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Dados Cadastrais da Empresa -->
      <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
        <h3 style="margin:0 0 14px 0;font-size:16px;font-weight:700;color:#0f172a">🏢 Dados da Empresa & Cabeçalho de Impressão</h3>
        ${(() => {
          const nomeEmpresa = typeof cfg.empresa === 'string' ? cfg.empresa : (cfg.empresa?.nome || '');
          return `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Nome Fantasia:</label>
            <input type="text" id="cfg_empresa_nome" class="campo-texto" value="${esc(nomeEmpresa)}" placeholder="Nome fantasia da oficina" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Razão Social:</label>
            <input type="text" id="cfg_razao_social" class="campo-texto" value="${esc(cfg.razaoSocial || '')}" placeholder="Razão social registrada no CNPJ" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">CNPJ:</label>
            <input type="text" id="cfg_cnpj" class="campo-texto" value="${esc(cfg.cnpj || '')}" placeholder="00.000.000/0001-00" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Inscrição Estadual (IE):</label>
            <input type="text" id="cfg_ie" class="campo-texto" value="${esc(cfg.ie || '')}" placeholder="Inscrição Estadual ou ISENTO" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Telefone / WhatsApp Comercial:</label>
            <input type="text" id="cfg_fone" class="campo-texto" value="${esc(cfg.fone || '')}" placeholder="(00) 00000-0000" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">E-mail Comercial:</label>
            <input type="text" id="cfg_email" class="campo-texto" value="${esc(cfg.email || '')}" placeholder="contato@suaoficina.com.br" style="width:100%;height:36px;font-size:13px">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Markup Padrão da Empresa (% Margem):</label>
            <input type="number" id="cfg_markup_padrao" class="campo-texto" value="${cfg.markupPadrao !== undefined ? cfg.markupPadrao : (cfg.empresa?.markupPadrao || 40)}" min="0" step="5" style="width:100%;height:36px;font-size:13px;font-weight:700" title="Margem sugerida para preço de venda sobre o custo de reposição">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Endereço Completo (Pátio / Oficina):</label>
            <input type="text" id="cfg_endereco" class="campo-texto" value="${esc(cfg.endereco || '')}" placeholder="Logradouro, número, bairro, cidade/UF" style="width:100%;height:36px;font-size:13px">
          </div>
        </div>`;
        })()}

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
  if (typeof viewPlanoContas === 'function') return viewPlanoContas();
  return `<div class="card" style="padding:20px"><div class="entre"><div><h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700">Estrutura do Plano de Contas</h3><div class="mini">Centros de custo e classificação para DRE e conciliação bancária</div></div><button type="button" class="btn btn-primario" onclick="if(typeof abrirFolhaPlanoConta==='function')abrirFolhaPlanoConta()">+ Nova Conta</button></div></div>`;
}

function renderAbaContasCaixa() {
  const contas = Array.isArray(S.contasCaixa) ? S.contasCaixa : [];

  return `
    <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
      <div class="entre" style="margin-bottom:14px">
        <div>
          <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700;color:#0f172a">🏦 Contas Bancárias & Caixas Físicos</h3>
          <div style="font-size:12.5px;color:#64748b">Contas ativas para conciliação bancária, Pix e depósitos</div>
        </div>
        <button class="btn btn-primario" data-act="nova-conta-caixa" onclick="abrirModalNovaContaCaixa()">+ Nova Conta Caixa</button>
      </div>

      ${contas.length ? `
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
      ` : `
        <div style="padding:28px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;color:#64748b">
          Nenhuma conta bancária ou caixa físico cadastrado nesta oficina. Clique em <b>+ Nova Conta Caixa</b> para iniciar.
        </div>
      `}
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
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Garantia Padrão na OS (Meses):</label>
          <input type="number" id="cfg_op_garantia_meses" class="campo-texto" value="${Number(cfg.garantiaMeses || 3)}" min="0" max="60" style="width:100%;height:36px;font-size:13px">
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Prazo Padrão Faturamento (Dias):</label>
          <input type="number" id="cfg_op_prazo_padrao" class="campo-texto" value="${Number(cfg.prazoPadrao || 28)}" min="0" max="180" style="width:100%;height:36px;font-size:13px">
        </div>
        <div style="grid-column:span 2">
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Termo de Garantia Padrão Impresso na OS:</label>
          <textarea id="cfg_op_termo_garantia" class="campo-texto" rows="2" style="width:100%;font-size:13px">${esc(cfg.termoGarantia || '')}</textarea>
        </div>
      </div>
      <div style="margin-top:16px;display:flex;justify-content:flex-end">
        <button type="button" class="btn btn-primario" onclick="salvarConfigOperacoesForm()">Salvar Parâmetros</button>
      </div>
    </div>`;
}

function salvarConfigOperacoesForm() {
  S.cfg = S.cfg || {};
  const g = id => typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (g('cfg_op_qtd_boxes')) S.cfg.qtdBoxes = Math.max(1, Math.min(30, Number(g('cfg_op_qtd_boxes').value) || 8));
  if (g('cfg_op_comissao_padrao')) S.cfg.comissaoPadrao = Math.max(0, Math.min(100, Number(g('cfg_op_comissao_padrao').value) || 0));
  if (g('cfg_op_exigir_checklist')) S.cfg.exigirChecklist = Boolean(g('cfg_op_exigir_checklist').checked);
  if (g('cfg_op_bloquear_saida')) S.cfg.bloquearSaidaSemFinanceiro = Boolean(g('cfg_op_bloquear_saida').checked);
  if (g('cfg_op_garantia_meses')) S.cfg.garantiaMeses = Math.max(0, Number(g('cfg_op_garantia_meses').value) || 0);
  if (g('cfg_op_prazo_padrao')) S.cfg.prazoPadrao = Math.max(0, Number(g('cfg_op_prazo_padrao').value) || 0);
  if (g('cfg_op_termo_garantia')) S.cfg.termoGarantia = g('cfg_op_termo_garantia').value;
  if (typeof salvar === 'function') salvar();
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Parâmetros Operacionais Salvos',
      status: 'sucesso',
      mensagem: 'As regras operacionais do pátio foram gravadas na base da oficina.',
      detalhes: [
        `Boxes ativos no pátio: ${S.cfg.qtdBoxes || 8}`,
        `Comissão padrão de mecânicos: ${S.cfg.comissaoPadrao ?? 20}%`,
        `Garantia padrão OS: ${S.cfg.garantiaMeses ?? 3} meses · Prazo: ${S.cfg.prazoPadrao ?? 28}d`,
        `Checklist entrada: ${S.cfg.exigirChecklist !== false ? 'Sim' : 'Não'} · Bloqueio saída: ${S.cfg.bloquearSaidaSemFinanceiro !== false ? 'Ativo' : 'Desativado'}`
      ]
    });
  }
  if (typeof torrar === 'function') torrar('Parâmetros operacionais salvos!', 'sucesso');
}

function renderAbaFiscalConfig() {
  const cfg = S.cfg || {};
  const cofre = cfg.fiscalCofre || {};
  const amb = cfg.ambienteNfe || 'Homologação (Teste)';
  const certNome = cfg.certificadoA1Nome || '';
  const certOk = Boolean(cofre.hasCertA1 || certNome);
  const phSenha = cofre.hasCertPassword ? 'Senha protegida no cofre do servidor (digite para alterar)' : 'Informe a senha do certificado A1';
  const phToken = cofre.hasProviderToken ? 'Token protegido no cofre do servidor (digite para alterar)' : 'Cole o token do provedor Focus NF-e';
  return `
    <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
      <div class="entre" style="margin-bottom:14px;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0;font-size:16px;font-weight:700;color:#0f172a">Configuração Fiscal & Certificado Digital A1</h3>
        <button type="button" class="btn btn-neutro btn-pequeno" onclick="irParaConfiguracaoModulo('fiscal','subAbaFiscal','xml_destinatario')">Abrir Central Fiscal / XMLs</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Ambiente de Emissão SEFAZ:</label>
          <select id="cfg_fisc_ambiente" class="campo" style="width:100%;height:36px;font-size:13px">
            <option value="Produção" ${amb === 'Produção' ? 'selected' : ''}>1 - Produção (Notas Oficiais com Valor Jurídico)</option>
            <option value="Homologação (Teste)" ${amb !== 'Produção' ? 'selected' : ''}>2 - Homologação / Testes</option>
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Certificado Digital A1 (.pfx / .p12):</label>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input type="file" id="input-cfg-cert-a1" accept=".pfx,.p12" style="font-size:12px" onchange="if(typeof selecionarCertificadoA1==='function')selecionarCertificadoA1(this)">
            <span class="selo ${certOk ? 'selo-bom' : 'selo-alerta'}">${certNome ? 'Anexado: ' + esc(certNome) : (cofre.hasCertA1 ? 'Custodiado no cofre' : 'Certificado A1 Pendente (.pfx)')}</span>
          </div>
        </div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Senha do Certificado A1:</label><input type="password" id="cfg_fisc_senha_cert" class="campo-texto" value="" placeholder="${esc(phSenha)}" autocomplete="new-password" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Token Provedor Fiscal (Focus NF-e / SEFAZ):</label><input type="password" id="cfg_fisc_token" class="campo-texto" value="" placeholder="${esc(phToken)}" autocomplete="new-password" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Série NF-e (Mod. 55):</label><input type="text" id="cfg_fisc_serie" class="campo-texto" value="${esc(cfg.serieNfe || '1')}" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Próximo Número NF-e:</label><input type="number" id="cfg_fisc_numero" class="campo-texto" value="${Number(cfg.numeroNfe || 1)}" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Série NFC-e (Mod. 65):</label><input type="text" id="cfg_fisc_serie_nfce" class="campo-texto" value="${esc(cfg.serieNfce || '1')}" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Próximo Número NFC-e:</label><input type="number" id="cfg_fisc_numero_nfce" class="campo-texto" value="${Number(cfg.numeroNfce || 1)}" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">CFOP Padrão Venda (Peças):</label><input type="text" id="cfg_fisc_cfop" class="campo-texto" value="${esc(cfg.cfopPadrao || '5102')}" style="width:100%;height:36px;font-size:13px"></div>
        <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">CFOP Padrão Serviço (ISS):</label><input type="text" id="cfg_fisc_cfop_serv" class="campo-texto" value="${esc(cfg.cfopServico || '5933')}" style="width:100%;height:36px;font-size:13px"></div>
      </div>
      <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="btn btn-secundario" onclick="if(typeof consultarStatusSefazReal==='function')consultarStatusSefazReal()">Diagnosticar SEFAZ</button>
        <button type="button" class="btn btn-primario" onclick="salvarConfigFiscalForm()">Salvar Parâmetros Fiscais</button>
      </div>
    </div>`;
}

async function salvarConfigFiscalForm() {
  S.cfg = S.cfg || {};
  const g = id => typeof document !== 'undefined' ? document.getElementById(id) : null;
  if (g('cfg_fisc_ambiente')) S.cfg.ambienteNfe = g('cfg_fisc_ambiente').value;
  if (g('cfg_fisc_serie')) S.cfg.serieNfe = String(g('cfg_fisc_serie').value || '1').trim();
  if (g('cfg_fisc_numero')) S.cfg.numeroNfe = Math.max(1, Number(g('cfg_fisc_numero').value) || 1);
  if (g('cfg_fisc_serie_nfce')) S.cfg.serieNfce = String(g('cfg_fisc_serie_nfce').value || '1').trim();
  if (g('cfg_fisc_numero_nfce')) S.cfg.numeroNfce = Math.max(1, Number(g('cfg_fisc_numero_nfce').value) || 1);
  if (g('cfg_fisc_cfop')) S.cfg.cfopPadrao = String(g('cfg_fisc_cfop').value || '5102').trim();
  if (g('cfg_fisc_cfop_serv')) S.cfg.cfopServico = String(g('cfg_fisc_cfop_serv').value || '5933').trim();

  const senhaDigitada = g('cfg_fisc_senha_cert') ? String(g('cfg_fisc_senha_cert').value || '') : '';
  const tokenDigitado = g('cfg_fisc_token') ? String(g('cfg_fisc_token').value || '').trim() : '';
  const certBase64 = typeof globalThis !== 'undefined' ? globalThis.__certA1PendenteBase64 : null;

  delete S.cfg.senhaCertificado;
  delete S.cfg.provedorFiscalToken;
  if (S.cfg.integracoes && S.cfg.integracoes.fiscal) delete S.cfg.integracoes.fiscal.apiKey;

  const credPayload = {};
  if (tokenDigitado) { credPayload.provider = 'focus_nfe'; credPayload.providerToken = tokenDigitado; }
  if (certBase64) credPayload.certA1Base64 = certBase64;
  if (senhaDigitada) credPayload.certPassword = senhaDigitada;

  let srv = null, resOk = false, erroServidor = '';
  if (Object.keys(credPayload).length > 0 && typeof fetch === 'function') {
    try {
      const headers = typeof obterHeadersRequisicao === 'function'
        ? obterHeadersRequisicao({ 'Content-Type': 'application/json' })
        : { 'Content-Type': 'application/json' };
      const r = await fetch('/api/fiscal/credenciais', { method: 'POST', headers, body: JSON.stringify(credPayload) });
      const data = await r.json().catch(() => ({}));
      if (r.ok) { resOk = true; srv = data; } else { erroServidor = data.error || `HTTP ${r.status}`; }
    } catch (err) { erroServidor = err.message; }
    S.cfg.fiscalCofre = Object.assign({}, S.cfg.fiscalCofre || {}, {
      hasCertA1: Boolean(srv?.hasCertA1 || S.cfg.fiscalCofre?.hasCertA1 || certBase64 || S.cfg.certificadoA1Nome),
      hasCertPassword: Boolean(srv?.hasCertPassword || S.cfg.fiscalCofre?.hasCertPassword || (resOk && senhaDigitada)),
      hasProviderToken: Boolean(srv?.hasProviderToken || S.cfg.fiscalCofre?.hasProviderToken || (resOk && tokenDigitado)),
      pendenteServidor: !resOk
    });
    if (typeof globalThis !== 'undefined') globalThis.__certA1PendenteBase64 = null;
    if (g('cfg_fisc_senha_cert')) g('cfg_fisc_senha_cert').value = '';
    if (g('cfg_fisc_token')) g('cfg_fisc_token').value = '';
  }

  if (typeof salvar === 'function') salvar();
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  const cofre = S.cfg.fiscalCofre || {};
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Parâmetros Fiscais Salvos',
      status: erroServidor ? 'alerta' : ((diag.certificadoA1 && diag.provedorFiscal) ? 'sucesso' : 'alerta'),
      mensagem: erroServidor
        ? `Parâmetros gravados, mas o cofre fiscal do servidor retornou: ${erroServidor}`
        : `Ambiente "${S.cfg.ambienteNfe}" gravado (NF-e Série ${S.cfg.serieNfe} Nº ${S.cfg.numeroNfe}, CFOP ${S.cfg.cfopPadrao}).`,
      requisitos: [
        { label: 'CNPJ do Emitente', ok: Boolean(diag.cnpjValido), detalhe: diag.cnpj || 'Pendente nos dados da empresa' },
        { label: 'Certificado Digital A1 (.pfx)', ok: Boolean(cofre.hasCertA1 || diag.certificadoA1), detalhe: cofre.hasCertA1 ? 'Custodiado no cofre do servidor' : (diag.certificadoNome || 'Anexe o arquivo .pfx acima') },
        { label: 'Provedor Fiscal SEFAZ (Focus NF-e)', ok: Boolean(cofre.hasProviderToken || diag.provedorFiscal), detalhe: cofre.hasProviderToken ? 'Token protegido no cofre do servidor' : 'Token pendente acima ou em APIs' }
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
