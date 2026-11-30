/**
 * Módulo: cadastros_config_integracoes.js
 * Pátio-CRM — Configurações Gerais: Boletos, Réguas de Cobrança, Contas Caixa, Usuários e APIs
 * Arquitetura Modular (< 350 linhas).
 */

const BANCOS_BOLETO_OPCOES = [
  ['001', '001 - Banco do Brasil'], ['237', '237 - Bradesco'], ['341', '341 - Itaú Unibanco'],
  ['033', '033 - Santander'], ['756', '756 - Sicoob'], ['077', '077 - Banco Inter'],
  ['748', '748 - Sicredi'], ['ASAAS', 'Asaas / Gateway Pix-Boleto'], ['OUTRO', 'Outro Banco / Adquirente']
];

const BOLETO_TEXT_FIELDS = [
  ['cfg_bol_agencia', 'agencia', 'Agência (com DV)', '1234-5', 'text'],
  ['cfg_bol_conta', 'conta', 'Conta Corrente', '56789-0', 'text'],
  ['cfg_bol_convenio', 'convenio', 'Convênio / Cedente', 'Código do convênio', 'text'],
  ['cfg_bol_carteira', 'carteira', 'Carteira', '17', 'text'],
  ['cfg_bol_nosso_num', 'nossoNumeroInicial', 'Próximo Nosso Número', '1', 'number'],
  ['cfg_bol_multa', 'multaPct', 'Multa Atraso (%)', '2', 'number'],
  ['cfg_bol_juros', 'jurosMesPct', 'Juros ao Mês (%)', '1', 'number'],
  ['cfg_bol_protesto', 'diasProtesto', 'Dias p/ Protesto (0 = não)', '0', 'number']
];

function _garantirBoletosCfg() {
  if (typeof S === 'undefined' || !S) return {};
  S.cfg = S.cfg || {};
  S.cfg.boletos = Object.assign({
    bancoCodigo: '001', agencia: '', conta: '', carteira: '17', convenio: '',
    nossoNumeroInicial: 1, especie: 'DM', padraoCnab: 'CNAB 240',
    multaPct: 2, jurosMesPct: 1, diasProtesto: 0, hibridoPix: true,
    instrucoes: 'Não receber após o vencimento sem atualização de encargos. Contato financeiro Pátio-CRM.'
  }, S.cfg.boletos || {});
  return S.cfg.boletos;
}

function _garantirCobrancaCfg() {
  if (typeof S === 'undefined' || !S) return { regua: [], cfg: {} };
  S.cfg = S.cfg || {};
  if (!Array.isArray(S.cfg.reguaCobranca)) {
    S.cfg.reguaCobranca = [
      { dias: -3, canal: 'whatsapp', msg: 'Lembrete: sua fatura de {valor} vence em {vencimento}.' },
      { dias: 0, canal: 'whatsapp', msg: 'Sua cobrança de {valor} vence hoje ({vencimento}).' },
      { dias: 3, canal: 'whatsapp', msg: 'Aviso de atraso: título de {valor} vencido em {vencimento}.' }
    ];
  }
  S.cfg.cobrancaCfg = Object.assign({
    ativa: true, canalPadrao: 'whatsapp', horarioDisparo: '09:00', bloquearAposDias: 15, incluirPixNoAviso: true
  }, S.cfg.cobrancaCfg || {});
  return { regua: S.cfg.reguaCobranca, cfg: S.cfg.cobrancaCfg };
}

function _garantirApiCfg() {
  if (typeof S === 'undefined' || !S) return { whatsapp: {}, serasa: {}, placas: {}, fiscal: {} };
  S.cfg = S.cfg || {};
  const i = S.cfg.integracoes || {};
  S.cfg.integracoes = { whatsapp: i.whatsapp || {}, serasa: i.serasa || {}, placas: i.placas || {}, fiscal: i.fiscal || {} };
  return S.cfg.integracoes;
}

function atualizarBoletosCampo(campo, valor) {
  const b = _garantirBoletosCfg();
  b[campo] = valor;
}

function viewBoletos() {
  const b = _garantirBoletosCfg();
  return `
  <div class="card card-p" style="max-width:900px;margin:0 auto">
    <div class="entre" style="margin-bottom:16px;border-bottom:1px solid var(--borda-suave);padding-bottom:12px;gap:10px;flex-wrap:wrap">
      <div>
        <h3 style="font-weight:700;font-size:16px;margin:0">Parametrização Bancária & Emissão de Boletos</h3>
        <div class="mini">Convênio CNAB 240/400, Carteira, Boleto Híbrido (Pix) e Encargos Financeiros.</div>
      </div>
      <button type="button" class="btn btn-secundario btn-pequeno" onclick="diagnosticarHomologacaoBoleto()">Diagnosticar Homologação</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px">
      <div><label class="mini">Banco / Gateway</label>
        <select id="cfg_bol_banco" class="campo" onchange="atualizarBoletosCampo('bancoCodigo',this.value)" style="width:100%">
          ${BANCOS_BOLETO_OPCOES.map(([v, r]) => `<option value="${v}" ${b.bancoCodigo === v ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>
      ${BOLETO_TEXT_FIELDS.map(([id, key, rot, ph, tp]) => `
        <div><label class="mini">${rot}</label>
          <input type="${tp}" id="${id}" class="campo-texto" ${tp === 'number' ? 'min="0" step="0.1"' : ''} value="${esc(b[key] ?? '')}" placeholder="${ph}" oninput="atualizarBoletosCampo('${key}',${tp === 'number' ? '+this.value' : 'this.value'})" style="width:100%">
        </div>`).join('')}
      <div><label class="mini">Padrão Remessa</label>
        <select id="cfg_bol_cnab" class="campo" onchange="atualizarBoletosCampo('padraoCnab',this.value)" style="width:100%">
          <option value="CNAB 240" ${b.padraoCnab === 'CNAB 240' ? 'selected' : ''}>CNAB 240 (Pix + Código Barras)</option>
          <option value="CNAB 400" ${b.padraoCnab === 'CNAB 400' ? 'selected' : ''}>CNAB 400 (Legado)</option>
        </select>
      </div>
      <div><label class="mini">Espécie Documento</label>
        <select id="cfg_bol_especie" class="campo" onchange="atualizarBoletosCampo('especie',this.value)" style="width:100%">
          <option value="DM" ${b.especie === 'DM' ? 'selected' : ''}>DM - Duplicata Mercantil</option>
          <option value="DS" ${b.especie === 'DS' ? 'selected' : ''}>DS - Duplicata de Serviço</option>
        </select>
      </div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:12px">
      <input type="checkbox" id="cfg_bol_hibrido" ${b.hibridoPix ? 'checked' : ''} onchange="atualizarBoletosCampo('hibridoPix',this.checked)">
      <span style="font-size:13px;font-weight:600">Habilitar Boleto Híbrido (QR Code Pix dinâmico impresso no boleto)</span>
    </label>
    <div style="margin-bottom:14px"><label class="mini">Instruções Impressas no Boleto</label>
      <textarea id="cfg_bol_instrucoes" class="campo-texto" rows="2" oninput="atualizarBoletosCampo('instrucoes',this.value)" style="width:100%">${esc(b.instrucoes || '')}</textarea>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--borda-suave);padding-top:12px">
      <button type="button" class="btn btn-primario" onclick="salvarConfigBoletosForm()">Salvar Configurações de Boletos</button>
    </div>
  </div>`;
}

function diagnosticarHomologacaoBoleto() {
  const b = _garantirBoletosCfg();
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  const convenioOk = Boolean(b.agencia && b.conta && b.convenio);
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Diagnóstico de Homologação de Boletos',
      status: (diag.cnpjValido && convenioOk) ? 'alerta' : 'pendente',
      mensagem: convenioOk
        ? 'Dados bancários gravados localmente. Para registro online automático, vincule as credenciais mTLS / API do banco nas integrações.'
        : 'Preencha Agência, Conta Corrente e Código do Convênio para habilitar a emissão CNAB/Boleto.',
      requisitos: [
        { label: 'CNPJ do Cedente', ok: Boolean(diag.cnpjValido), detalhe: diag.cnpj || 'Pendente em Geral & Empresa' },
        { label: 'Agência, Conta e Convênio', ok: convenioOk, detalhe: convenioOk ? `Banco ${b.bancoCodigo} · Ag ${b.agencia} · Convênio ${b.convenio}` : 'Campos bancários incompletos' },
        { label: 'Chave Pix (Boleto Híbrido)', ok: Boolean(diag.bancoPix), detalhe: diag.bancoPix ? 'Chave Pix configurada' : 'Pendente no Hub Pix / Geral' }
      ],
      acoes: [{ label: 'Configurar APIs Bancárias', onclick: "irParaConfiguracaoModulo('configuracoes','abaCfg','api')", estilo: 'btn-secundario' }]
    });
  }
}

function salvarConfigBoletosForm() {
  const b = _garantirBoletosCfg();
  const g = id => typeof document !== 'undefined' ? document.getElementById(id) : null;
  BOLETO_TEXT_FIELDS.forEach(([id, key, , , tp]) => {
    const el = g(id);
    if (el) b[key] = tp === 'number' ? Math.max(key === 'nossoNumeroInicial' ? 1 : 0, Number(el.value) || 0) : el.value.trim();
  });
  if (g('cfg_bol_banco')) b.bancoCodigo = g('cfg_bol_banco').value;
  if (g('cfg_bol_cnab')) b.padraoCnab = g('cfg_bol_cnab').value;
  if (g('cfg_bol_especie')) b.especie = g('cfg_bol_especie').value;
  if (g('cfg_bol_hibrido')) b.hibridoPix = Boolean(g('cfg_bol_hibrido').checked);
  if (g('cfg_bol_instrucoes')) b.instrucoes = g('cfg_bol_instrucoes').value;
  S.cfg.pix = Object.assign(S.cfg.pix || {}, { multaPct: b.multaPct, jurosMesPct: b.jurosMesPct });
  if (typeof salvar === 'function') salvar();
  return diagnosticarHomologacaoBoleto();
}

function atualizarCobrancaCfgCampo(campo, valor) { _garantirCobrancaCfg().cfg[campo] = valor; }

function atualizarGatilhoCobranca(idx, campo, valor) {
  const { regua } = _garantirCobrancaCfg();
  if (!regua[idx]) return;
  regua[idx][campo] = campo === 'dias' ? (Number(valor) || 0) : String(valor || '');
}

function adicionarGatilhoCobranca() {
  _garantirCobrancaCfg().regua.push({ dias: 0, canal: 'whatsapp', msg: 'Lembrete de cobrança: título de {valor} com vencimento em {vencimento}.' });
  if (typeof render === 'function') render();
}

function removerGatilhoCobranca(idx) {
  _garantirCobrancaCfg().regua.splice(idx, 1);
  if (typeof render === 'function') render();
}

function viewCobrancas() {
  const { regua, cfg } = _garantirCobrancaCfg();
  return `
  <div class="card card-p" style="max-width:920px;margin:0 auto">
    <div class="entre" style="margin-bottom:14px;border-bottom:1px solid var(--borda-suave);padding-bottom:12px;gap:10px;flex-wrap:wrap">
      <div><h3 style="font-weight:700;font-size:16px;margin:0">Régua de Cobrança Automatizada (WhatsApp / E-mail)</h3><div class="mini">Dias negativos = antes do vencimento · Variáveis: {cliente}, {valor}, {vencimento}.</div></div>
      <button type="button" class="btn btn-secundario btn-pequeno" onclick="if(typeof executarReguaCobrancaAgora==='function')executarReguaCobrancaAgora()">Apurar Fila Agora</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-bottom:14px;padding:12px;background:var(--bg-subtle);border-radius:var(--raio-sm);border:1px solid var(--borda-suave)">
      <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600"><input type="checkbox" id="cfg_cob_ativa" ${cfg.ativa ? 'checked' : ''} onchange="atualizarCobrancaCfgCampo('ativa',this.checked)"> Régua Automática Ativa</label>
      <div><label class="mini">Canal Principal</label><select id="cfg_cob_canal" class="campo" onchange="atualizarCobrancaCfgCampo('canalPadrao',this.value)" style="width:100%"><option value="whatsapp" ${cfg.canalPadrao === 'whatsapp' ? 'selected' : ''}>WhatsApp</option><option value="email" ${cfg.canalPadrao === 'email' ? 'selected' : ''}>E-mail</option><option value="ambos" ${cfg.canalPadrao === 'ambos' ? 'selected' : ''}>WhatsApp + E-mail</option></select></div>
      <div><label class="mini">Horário Disparo</label><input type="time" id="cfg_cob_hora" class="campo-texto" value="${esc(cfg.horarioDisparo || '09:00')}" onchange="atualizarCobrancaCfgCampo('horarioDisparo',this.value)" style="width:100%"></div>
      <div><label class="mini">Bloqueio Frotas (Dias)</label><input type="number" id="cfg_cob_bloq" class="campo-texto" min="0" value="${Number(cfg.bloquearAposDias || 15)}" onchange="atualizarCobrancaCfgCampo('bloquearAposDias',+this.value)" style="width:100%"></div>
    </div>
    <table class="tabela-densa">
      <thead><tr><th style="width:110px">Dias Venc.</th><th style="width:130px">Canal</th><th>Mensagem / Gatilho</th><th style="width:44px"></th></tr></thead>
      <tbody>${regua.map((r, i) => `
        <tr>
          <td><input type="number" class="campo-texto" value="${Number(r.dias || 0)}" onchange="atualizarGatilhoCobranca(${i},'dias',this.value)" style="width:100%"></td>
          <td><select class="campo" onchange="atualizarGatilhoCobranca(${i},'canal',this.value)" style="width:100%"><option value="whatsapp" ${(r.canal || 'whatsapp') === 'whatsapp' ? 'selected' : ''}>WhatsApp</option><option value="email" ${r.canal === 'email' ? 'selected' : ''}>E-mail</option></select></td>
          <td><input type="text" class="campo-texto" value="${esc(r.msg || '')}" onchange="atualizarGatilhoCobranca(${i},'msg',this.value)" style="width:100%"></td>
          <td><button type="button" class="btn-icone-perigo" onclick="removerGatilhoCobranca(${i})" title="Remover gatilho">${ico('lixo', 14) || 'X'}</button></td>
        </tr>`).join('')}</tbody>
    </table>
    <div class="entre" style="margin-top:14px;border-top:1px solid var(--borda-suave);padding-top:12px">
      <button type="button" class="btn btn-secundario" onclick="adicionarGatilhoCobranca()">+ Adicionar Gatilho</button>
      <button type="button" class="btn btn-primario" onclick="salvarConfigCobrancasForm()">Salvar Régua de Cobrança</button>
    </div>
  </div>`;
}

function salvarConfigCobrancasForm() {
  const { regua, cfg } = _garantirCobrancaCfg();
  if (typeof salvar === 'function') salvar();
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Régua de Cobrança Salva', status: diag.whatsappApi ? 'sucesso' : 'alerta',
      mensagem: `${regua.length} gatilho(s) salvo(s) (${cfg.ativa ? 'Régua ativa' : 'Régua pausada'}, canal ${cfg.canalPadrao}).`,
      requisitos: [
        { label: 'Gatilhos Configurados', ok: regua.length > 0, detalhe: `${regua.length} etapa(s) na régua` },
        { label: 'Gateway WhatsApp Conectado', ok: Boolean(diag.whatsappApi), detalhe: diag.whatsappApi ? 'Token/sessão ativa' : 'Conecte o gateway para envios automáticos' }
      ]
    });
  }
  if (typeof torrar === 'function') torrar('Régua de cobrança salva!', 'sucesso');
}

function adicionarItemListaSimples(pathKey) {
  if (typeof S === 'undefined' || !S) return;
  S.cfg = S.cfg || {};
  S.cfg[pathKey] = Array.isArray(S.cfg[pathKey]) ? S.cfg[pathKey] : [];
  const el = typeof document !== 'undefined' ? document.getElementById(`novo_item_${pathKey}`) : null;
  const v = String((el && el.value) || '').trim();
  if (!v) return;
  S.cfg[pathKey].push(pathKey === 'contasCaixa' ? { id: `cx_${Date.now()}`, nome: v } : v);
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
}

function renderSimplesLista(lista, objPath, itemName) {
  const pathKey = String(objPath || '').replace(/^S\.cfg\./, '') || 'contasCaixa';
  if (typeof S !== 'undefined' && S) { S.cfg = S.cfg || {}; if (!Array.isArray(S.cfg[pathKey])) S.cfg[pathKey] = Array.isArray(lista) ? lista : []; }
  const items = Array.isArray(lista) ? lista : [];
  return `<div class="card card-p" style="max-width:640px;margin:0 auto">
    <div style="margin-bottom:12px;font-weight:600">${esc(itemName)}s cadastrados:</div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">${items.map((x, i) => `<div style="display:flex;gap:8px"><input type="text" class="campo-texto" value="${esc(x.nome || x)}" style="flex:1" onchange="const L=S.cfg['${pathKey}'];if(typeof L[${i}]==='string'){L[${i}]=this.value}else if(L[${i}]){L[${i}].nome=this.value}"><button type="button" class="btn-icone-perigo" onclick="S.cfg['${pathKey}'].splice(${i},1);render()" title="Remover">${ico('lixo', 14) || 'X'}</button></div>`).join('')}</div>
    <div style="display:flex;gap:8px"><input type="text" class="campo-texto" id="novo_item_${esc(pathKey)}" placeholder="Adicionar novo..." style="flex:1"><button type="button" class="btn btn-secundario" onclick="adicionarItemListaSimples('${esc(pathKey)}')">Adicionar</button></div>
    <div style="margin-top:20px;border-top:1px solid var(--borda-suave);padding-top:12px;text-align:right"><button type="button" class="btn btn-primario" data-act="salvar-cfg">Salvar Lista</button></div>
  </div>`;
}

function viewContasCaixa() { return renderSimplesLista((S.cfg && S.cfg.contasCaixa) || [], 'S.cfg.contasCaixa', 'Conta/Banco'); }

function viewUsuarios() {
  if (typeof renderAbaUsuarios === 'function') {
    return renderAbaUsuarios();
  }
  return '<div class="card card-p" style="max-width:800px;margin:0 auto"><div class="mini">Módulo de gerenciamento de usuários indisponível no momento.</div></div>';
}

function atualizarApiCampo(grupo, campo, valor) {
  const valLimpo = String(valor || '').trim();
  if (grupo === 'fiscal') {
    if (typeof globalThis !== 'undefined') globalThis.__fiscalTokenPendente = valLimpo;
    return;
  }
  const i = _garantirApiCfg();
  i[grupo] = i[grupo] || {};
  i[grupo][campo] = valLimpo;
}

function _campoApi(rotulo, grupo, campo, valor, placeholder = '') {
  return `<div><label class="mini">${rotulo}</label><input type="password" class="campo-texto" oninput="atualizarApiCampo('${grupo}','${campo}',this.value)" value="${esc(valor || '')}" placeholder="${esc(placeholder)}" autocomplete="new-password" style="width:100%"></div>`;
}

function viewAPI() {
  const i = _garantirApiCfg();
  const tokenCofre = Boolean(S.cfg && S.cfg.fiscalCofre && S.cfg.fiscalCofre.hasProviderToken);
  return `
  <div class="card card-p" style="max-width:860px;margin:0 auto">
    <div style="margin-bottom:14px;border-bottom:1px solid var(--borda-suave);padding-bottom:10px">
      <h3 style="font-weight:700;font-size:16px;margin:0">Central de Integrações e APIs Externas</h3>
      <div class="mini">Credenciais reais da oficina para WhatsApp, Consulta de Placa, Serasa, Focus NF-e / SEFAZ e Webhook.</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;padding:12px;background:var(--bg-subtle);border-radius:8px">
      ${_campoApi('WhatsApp DeviceToken', 'whatsapp', 'deviceToken', i.whatsapp.deviceToken)}
      ${_campoApi('WhatsApp Bearer Token', 'whatsapp', 'bearerToken', i.whatsapp.bearerToken)}
      ${_campoApi('Token Provedor Fiscal (Focus NF-e / SEFAZ)', 'fiscal', 'apiKey', '', tokenCofre ? 'Token protegido no cofre do servidor (digite para alterar)' : 'Cole o token Focus NF-e')}
      ${_campoApi('API Key Consulta Veicular (CheckPlaca)', 'placas', 'apiKey', i.placas.apiKey)}
      ${_campoApi('Serasa Client ID', 'serasa', 'clientId', i.serasa.clientId)}
      ${_campoApi('Serasa Client Secret', 'serasa', 'clientSecret', i.serasa.clientSecret)}
      <div style="grid-column:span 2"><label class="mini">Webhook URL (Pix / Boletos)</label><input type="text" id="cfg_api_webhook_url" class="campo-texto" value="${esc(S.cfg.webhookUrl || '')}" placeholder="https://seu-dominio/api/pix/webhook" oninput="S.cfg.webhookUrl=this.value" style="width:100%"></div>
    </div>
    <div style="display:flex;justify-content:flex-end;border-top:1px solid var(--borda-suave);padding-top:12px">
      <button type="button" class="btn btn-primario" onclick="salvarConfigApiIntegracoesForm()">Salvar Credenciais de API</button>
    </div>
  </div>`;
}

async function salvarConfigApiIntegracoesForm() {
  _garantirApiCfg();
  delete S.cfg.provedorFiscalToken;
  delete S.cfg.senhaCertificado;
  if (S.cfg.integracoes && S.cfg.integracoes.fiscal) delete S.cfg.integracoes.fiscal.apiKey;
  const tokPendente = typeof globalThis !== 'undefined' ? String(globalThis.__fiscalTokenPendente || '').trim() : '';
  if (tokPendente && typeof fetch === 'function') {
    try {
      const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
      const r = await fetch('/api/fiscal/credenciais', { method: 'POST', headers, body: JSON.stringify({ provider: 'focus_nfe', providerToken: tokPendente }) });
      const data = await r.json().catch(() => ({}));
      S.cfg.fiscalCofre = Object.assign({}, S.cfg.fiscalCofre || {}, { hasProviderToken: Boolean(data?.hasProviderToken || r.ok), pendenteServidor: !r.ok });
    } catch (_) {
      S.cfg.fiscalCofre = Object.assign({}, S.cfg.fiscalCofre || {}, { pendenteServidor: true });
    }
    if (typeof globalThis !== 'undefined') globalThis.__fiscalTokenPendente = '';
  }
  if (typeof salvar === 'function') salvar();
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Credenciais de API Salvas', status: 'sucesso', mensagem: 'Credenciais de integração gravadas na configuração da oficina.',
      requisitos: [
        { label: 'WhatsApp Gateway', ok: Boolean(diag.whatsappApi), detalhe: diag.whatsappApi ? 'Configurado' : 'Pendente' },
        { label: 'Provedor Fiscal SEFAZ', ok: Boolean(diag.provedorFiscal), detalhe: diag.provedorFiscal ? 'Token protegido no cofre' : 'Pendente' },
        { label: 'Consulta Placa (CheckPlaca)', ok: Boolean(diag.apiPlacas), detalhe: diag.apiPlacas ? 'Token presente' : 'Pendente' },
        { label: 'Serasa Experian', ok: Boolean(diag.serasa), detalhe: diag.serasa ? 'Configurado' : 'Pendente' }
      ]
    });
  }
  if (typeof torrar === 'function') torrar('Credenciais salvas com sucesso!', 'sucesso');
}

const exportsConfigInteg = {
  viewBoletos, salvarConfigBoletosForm, diagnosticarHomologacaoBoleto, atualizarBoletosCampo,
  viewCobrancas, atualizarCobrancaCfgCampo, atualizarGatilhoCobranca,
  adicionarGatilhoCobranca, removerGatilhoCobranca, salvarConfigCobrancasForm,
  renderSimplesLista, adicionarItemListaSimples, viewContasCaixa, viewUsuarios,
  viewAPI, atualizarApiCampo, salvarConfigApiIntegracoesForm
};
if (typeof window !== 'undefined') Object.assign(window, exportsConfigInteg);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsConfigInteg);
