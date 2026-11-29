/* =====================================================================
   PÁTIO CRM — RENDERIZADOR PRINCIPAL DO PÁTIO, CARDS E BOXES
   Módulo Modular (< 350 linhas)
   ===================================================================== */

function isPerfilMecanico() {
  const u = (typeof S !== 'undefined' && S && ((S.user && S.user.role) || S.perfil || (S.usuarioAtual && S.usuarioAtual.perfil))) || '';
  if (u === 'mecanico' || u === 'mecânico') return true;
  if (u && u !== 'mecanico' && u !== 'admin') return false;
  const perfil = typeof S !== 'undefined' && S && S.ui && S.ui.perfilAtivo;
  return perfil === 'mecanico';
}

function renderBadgesOperacionaisPatio(o) {
  if (!o) return '';
  const badges = [];
  const safeEsc = typeof esc === 'function' ? esc : (s => String(s || ''));

  if (o.box || o.boxId) {
    const boxId = o.box || o.boxId;
    const b = (typeof S !== 'undefined' && Array.isArray(S.boxes)) ? S.boxes.find(x => x.id === boxId) : null;
    const boxNome = b ? b.nome.split('—')[0].trim() : String(boxId).toUpperCase();
    badges.push(`<span class="selo selo-box-badge" style="font-weight:700">${safeEsc(boxNome)}</span>`);
  }

  if (o.mecanico) {
    badges.push(`<span class="selo selo-bom selo-mecanico-badge">${safeEsc(o.mecanico)}</span>`);
  }

  if (o.etapaPatio === 'pausado_gargalo' || o.st === 'peca') {
    const motivo = o.motivoPausa ? `: ${safeEsc(o.motivoPausa)}` : '';
    badges.push(`<span class="selo selo-perigo selo-gargalo" style="font-weight:700">GARGALO${motivo}</span>`);
  }

  if (o.statusChecklist === 'aprovado' || (o.checklistTecnico && o.checklistTecnico.status === 'aprovado')) {
    badges.push(`<span class="selo selo-bom selo-vistoria-ok">🛡️ Vistoria OK</span>`);
  } else if (o.statusChecklist === 'reprovado_critico' || (o.checklistTecnico && o.checklistTecnico.status === 'reprovado_critico')) {
    badges.push(`<span class="selo selo-perigo selo-vistoria-falha">⚠️ Falha Vistoria</span>`);
  }

  if (o.isRetornoGarantia) {
    const osOrigemTxt = o.osOrigemGarantiaId ? ` (OS #${o.osOrigemGarantiaId})` : '';
    badges.push(`<span class="selo selo-alerta selo-garantia" style="font-weight:700">🔄 Garantia${osOrigemTxt}</span>`);
  }

  if (o.statusLiberacaoPatio === 'liberado_garantia') {
    badges.push(`<span class="selo selo-bom selo-liberado-garantia">🛡️ Liberado (Garantia)</span>`);
  }

  if (Array.isArray(o.pecasUtilizadas) && o.pecasUtilizadas.length > 0) {
    badges.push(`<span class="selo selo-neutro selo-pecas-badge">${o.pecasUtilizadas.length} peça(s)</span>`);
  }

  return badges.length > 0 ? `<div class="badges-operacionais-patio" style="display:inline-flex;gap:4px;flex-wrap:wrap;margin:3px 0">${badges.join('')}</div>` : '';
}

function radarGargalosPatioHtml() {
  if (typeof window !== 'undefined' && window.radarGargalosPatioHtml && window.radarGargalosPatioHtml !== radarGargalosPatioHtml) {
    return window.radarGargalosPatioHtml();
  }
  const osLista = (typeof S !== 'undefined' && Array.isArray(S.os)) ? S.os : [];
  const boxes = (typeof S !== 'undefined' && Array.isArray(S.boxes)) ? S.boxes : [];
  const ocupadosSet = new Set();
  const bloqueadosPecaSet = new Set();
  osLista.forEach(o => {
    const bId = o.box || o.boxId;
    if (bId && o.st !== 'finalizada') {
      ocupadosSet.add(bId);
      if (o.etapaPatio === 'pausado_gargalo' || o.st === 'peca') bloqueadosPecaSet.add(bId);
    }
  });
  const totalBoxes = boxes.length;
  const bloqueadosPeca = bloqueadosPecaSet.size;
  const ocupadosExec = ocupadosSet.size - bloqueadosPeca;
  const livres = Math.max(0, totalBoxes - ocupadosSet.size);

  return `
  <div class="card card-p" style="margin-bottom:14px;background:var(--bg-subtle);border:1px solid var(--borda-suave);padding:12px 16px">
    <div class="entre" style="flex-wrap:wrap;gap:8px">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-weight:700;font-size:13.5px;color:var(--aco-900)">Radar Operacional de Boxes & Gargalos de Pátio</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <span class="selo selo-neutro">Total: ${totalBoxes} boxes</span>
        <span class="selo selo-bom">${livres} Livre(s)</span>
        <span class="selo selo-info">${ocupadosExec} Em Execução</span>
        <span class="selo ${bloqueadosPeca > 0 ? 'selo-perigo' : 'selo-neutro'}">${bloqueadosPeca} Bloqueado(s) Peça</span>
      </div>
    </div>
  </div>`;
}

function resolverVisaoPatioPadrao() {
  if (typeof S !== 'undefined' && S.ui && S.ui.visaoPatio) return S.ui.visaoPatio;
  if (isPerfilMecanico()) return 'boxes';
  if (typeof window !== 'undefined' && Number(window.innerWidth) > 0 && Number(window.innerWidth) <= 840) return 'boxes';
  return 'monday';
}

function viewPatio() {
  const osLista = (typeof S !== 'undefined' && S.os) || [];
  const visao = resolverVisaoPatioPadrao();
  const filtro = (typeof S !== 'undefined' && S.ui && S.ui.filtro) || 'todos';
  const buscaRaw = (typeof S !== 'undefined' && S.ui && S.ui.buscaPlaca) || '';
  const buscaPlaca = buscaRaw.trim().toUpperCase();
  const safeEsc = typeof esc === 'function' ? esc : (s => String(s || ''));
  const safeIco = typeof ico === 'function' ? ico : () => '';

  let filtradas = osLista;
  if (filtro !== 'todos') {
    filtradas = filtradas.filter(o => o.st === filtro);
  }
  if (buscaPlaca) {
    filtradas = filtradas.filter(o => {
      const v = typeof V === 'function' ? V(o.vei) : (o.veiculo || {});
      const c = typeof C === 'function' ? C(o.cli) : (o.cliente || {});
      const p = (v && v.placa) || o.placa || '';
      const m = (v && v.modelo) || o.modelo || '';
      const n = (c && c.nome) || o.clienteNome || '';
      return p.toUpperCase().includes(buscaPlaca) || m.toUpperCase().includes(buscaPlaca) || n.toUpperCase().includes(buscaPlaca) || String(o.num || '').includes(buscaPlaca);
    });
  }

  if (visao === 'monday' && typeof renderPatioBoardView === 'function') {
    const boardHtml = renderPatioBoardView(filtradas, visao);
    if (boardHtml) {
      return `
        ${typeof radarGargalosPatioHtml === 'function' ? radarGargalosPatioHtml() : ''}
        ${boardHtml}
      `;
    }
  }

  const contagens = {
    todos: osLista.length,
    fila: osLista.filter(o => o.st === 'fila').length,
    aprovacao: osLista.filter(o => o.st === 'aprovacao').length,
    executando: osLista.filter(o => o.st === 'executando').length,
    peca: osLista.filter(o => o.st === 'peca').length,
    finalizada: osLista.filter(o => o.st === 'finalizada').length
  };

  const chips = [
    { id: 'todos', label: 'Todos' },
    { id: 'fila', label: 'Na Fila' },
    { id: 'aprovacao', label: 'Aguard. Aprovação' },
    { id: 'executando', label: 'Em Execução' },
    { id: 'peca', label: 'Parados p/ Peça' },
    { id: 'finalizada', label: 'Finalizadas' }
  ];

  const boxes = (typeof S !== 'undefined' && S.boxes) || [];
  const boxesComOS = boxes.map(b => ({
    box: b,
    os: filtradas.filter(o => (o.box === b.id || o.boxId === b.id) && o.st !== 'finalizada')
  }));
  const semBox = filtradas.filter(o => !o.box && !o.boxId && o.st !== 'finalizada');

  return `
  ${typeof radarGargalosPatioHtml === 'function' ? radarGargalosPatioHtml() : ''}

  <div class="monday-toolbar">
    <div class="monday-toolbar-left">
      <div class="patio-view-switcher" role="tablist" aria-label="Modo de visualização do pátio">
        <button type="button" role="tab" aria-selected="${visao === 'monday' ? 'true' : 'false'}" class="monday-view-tab ${visao === 'monday' ? 'active' : ''}" onclick="if(!S.ui)S.ui={};S.ui.visaoPatio='monday';render()">
          ${safeIco('lista', 14)} <span>Quadro Agrupado</span>
        </button>
        <button type="button" role="tab" aria-selected="${visao === 'boxes' ? 'true' : 'false'}" class="monday-view-tab ${visao === 'boxes' ? 'active' : ''}" onclick="if(!S.ui)S.ui={};S.ui.visaoPatio='boxes';render()">
          ${safeIco('patio', 14)} <span>Boxes Físicos</span>
        </button>
      </div>
      <label class="monday-search-box" for="patio-boxes-search-input">
        <span aria-hidden="true" style="color:var(--aco-500)">⌕</span>
        <input type="text" id="patio-boxes-search-input" data-act="busca-placa" value="${safeEsc(buscaRaw)}" placeholder="Filtrar placa, modelo ou frota..." aria-label="Filtrar placa, modelo ou frota">
      </label>
    </div>
    <div class="chips" role="group" aria-label="Filtrar por estágio">
      ${chips.map(c => `
        <button type="button" class="chip ${filtro === c.id ? 'ativo' : ''}" aria-pressed="${filtro === c.id ? 'true' : 'false'}" data-act="filtro-patio" data-filtro="${c.id}">
          <span>${c.label}</span> <span class="n">${contagens[c.id]}</span>
        </button>`).join('')}
    </div>
  </div>

  <div class="kpis" style="margin-bottom:16px">
    <div class="kpi bom">
      <div class="r">${safeIco('check', 14)} Em Atendimento</div>
      <div class="v">${contagens.executando}</div>
      <div class="d">Veículos em serviço nos boxes</div>
    </div>
    <div class="kpi ${contagens.peca > 0 ? 'alerta' : 'bom'}">
      <div class="r">${safeIco('pecas', 14)} Parados p/ Peça</div>
      <div class="v">${contagens.peca}</div>
      <div class="d">Aguardando peças do almoxarifado</div>
    </div>
    <div class="kpi neutro">
      <div class="r">${safeIco('relogio', 14)} Na Fila</div>
      <div class="v">${contagens.fila}</div>
      <div class="d">Aguardando alocação de baia</div>
    </div>
    <div class="kpi bom">
      <div class="r">${safeIco('os', 14)} Boxes Livres</div>
      <div class="v">${boxes.filter(b => !osLista.some(o => (o.box === b.id || o.boxId === b.id) && o.st !== 'finalizada')).length}</div>
      <div class="d">Prontos para novo atendimento</div>
    </div>
  </div>

  <div class="patio-grid">
    <div class="col-boxes">
      <h2 style="font-size:15px;font-weight:700;color:var(--aco-800);margin-bottom:12px">Boxes do Pátio</h2>
      <div class="patio">
        ${boxesComOS.map(item => {
          if (item.os.length === 0) return cardLivre(item.box);
          return item.os.map(o => cardOS(o, item.box)).join('');
        }).join('')}
      </div>
    </div>

    ${semBox.length > 0 ? `
    <div class="col-fila" style="margin-top:20px">
      <h2 style="font-size:15px;font-weight:700;color:var(--aco-800);margin-bottom:12px">Veículos Aguardando Box (${semBox.length})</h2>
      <div class="patio">
        ${semBox.map(o => cardOS(o, null)).join('')}
      </div>
    </div>` : ''}
  </div>`;
}

function cardOS(o, b) {
  const v = (typeof V === 'function') ? V(o.vei) : { placa: '—', modelo: '—' };
  const c = (typeof C === 'function') ? C(o.cli) : { nome: '—' };
  const total = (typeof totOS === 'function') ? totOS(o) : 0;
  const stInfo = (typeof ST !== 'undefined' && ST[o.st]) ? ST[o.st] : { r: 'Na Fila', c: 'var(--aco-300)' };
  const qtdItens = (o.servicos ? o.servicos.length : 0) + (o.pecas ? o.pecas.length : 0);
  const safeEsc = typeof esc === 'function' ? esc : (s => String(s || ''));
  const safeBrl = typeof brl === 'function' ? brl : (n => 'R$ ' + Number(n || 0).toFixed(2));
  const safeIco = typeof ico === 'function' ? ico : () => '';

  return `
  <article class="box card" tabindex="0" role="button" aria-label="Abrir OS ${safeEsc(o.num)} veículo ${safeEsc(v.placa)}" data-act="abrir-os" data-id="${o.id}" data-st="${o.st}">
    <div class="box-topo">
      <div class="tag-box">
        ${safeEsc(b ? b.nome.split('—')[0].trim() : 'PÁTIO')}
        <small>${safeEsc(b ? (b.tipo || 'Geral') : 'Livre')}</small>
      </div>
      <div style="min-width:0;flex:1">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="placa">${safeEsc(v.placa)}</span>
          <span class="selo" data-st="${o.st}">${stInfo.r}</span>
          ${renderBadgesOperacionaisPatio(o)}
        </div>
        <div class="modelo">${safeEsc(v.marca ? v.marca + ' ' : '')}${safeEsc(v.modelo)}</div>
        <div class="cliente" title="${safeEsc(c.nome)}">${safeEsc(c.fantasia || c.nome)}</div>
      </div>
    </div>

    ${o.queixa ? `<div class="mini" style="margin-top:10px;color:var(--aco-600);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden"><b>Queixa:</b> ${safeEsc(o.queixa)}</div>` : ''}

    <div class="box-rodape" style="flex-wrap:wrap;gap:6px">
      <span class="mini" style="display:flex;align-items:center;gap:4px">
        ${safeIco('relogio', 12)} OS ${o.num} · ${qtdItens} itens
      </span>
      ${!isPerfilMecanico() ? `<div class="val">${safeBrl(total)}</div>` : ''}
    </div>

    <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--aco-200);display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap" onclick="event.stopPropagation()">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        ${(o.etapaPatio === 'pausado_gargalo' || o.st === 'peca') ? `
          <button type="button" class="btn btn-sucesso btn-acao-rapida-patio" data-act="retomar-os-gargalo" data-id="${o.id}" title="Peça chegou: retomar">
            Retomar / Peça Chegou
          </button>` : ''}
        <button type="button" class="btn btn-secundario btn-acao-rapida-patio" data-act="copiar-aviso-os" data-id="${o.id}">
          Copiar Aviso
        </button>
        <button type="button" class="btn btn-secundario btn-acao-rapida-patio" data-act="historico-placa-os" data-os-id="${safeEsc(o.id)}" data-placa="${safeEsc(v.placa)}">
          Histórico Placa
        </button>
        ${o.statusChecklist !== 'aprovado' && o.st !== 'finalizada' ? `
          <button type="button" class="btn btn-sucesso btn-acao-rapida-patio" data-act="aprovar-checklist-os" data-id="${o.id}">
            Checklist OK
          </button>` : ''}
      </div>
    </div>
  </article>`;
}

function cardLivre(b) {
  const safeEsc = typeof esc === 'function' ? esc : (s => String(s || ''));
  const safeIco = typeof ico === 'function' ? ico : () => '';
  return `
  <div class="box card" data-st="livre" style="border:1.5px dashed var(--aco-300);background:var(--bg-subtle)">
    <div class="box-topo">
      <div class="tag-box" style="background:var(--aco-600)">
        ${safeEsc(b.nome.split('—')[0].trim())}
        <small>${safeEsc(b.tipo || 'Geral')}</small>
      </div>
      <div style="min-width:0;flex:1">
        <div style="font-weight:700;color:var(--aco-700);font-size:14px;margin-top:2px">Box Disponível</div>
        <div class="mini" style="color:var(--aco-500)">Pronto para receber caminhão</div>
      </div>
    </div>
    <div style="margin-top:16px;text-align:right">
      <button type="button" class="btn btn-secundario btn-acao-rapida-patio" data-act="nova-os" data-box="${b.id}">
        ${safeIco('mais', 12)} Ocupar Box
      </button>
    </div>
  </div>`;
}

if (typeof window !== 'undefined') {
  window.isPerfilMecanico = isPerfilMecanico;
  window.renderBadgesOperacionaisPatio = renderBadgesOperacionaisPatio;
  window.radarGargalosPatioHtml = radarGargalosPatioHtml;
  window.viewPatio = viewPatio;
  window.cardOS = cardOS;
  window.cardLivre = cardLivre;
}
if (typeof globalThis !== 'undefined') {
  globalThis.isPerfilMecanico = isPerfilMecanico;
  globalThis.renderBadgesOperacionaisPatio = renderBadgesOperacionaisPatio;
  globalThis.radarGargalosPatioHtml = radarGargalosPatioHtml;
  globalThis.viewPatio = viewPatio;
  globalThis.cardOS = cardOS;
  globalThis.cardLivre = cardLivre;
}
