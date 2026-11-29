/* =====================================================================
   PÁTIO CRM — VISÃO DE QUADRO AGRUPADO DE SERVIÇOS (PRECISION INDUSTRIAL)
   Submódulo extraído de js/modules/patio_render.js (< 350 linhas)
   ===================================================================== */

function renderPatioBoardView(filtradas = [], visao = 'monday') {
  if (typeof renderMondayBoard !== 'function' && (typeof MondayBoard === 'undefined' || !MondayBoard.renderMondayBoard)) {
    return '';
  }
  const fnBoard = typeof renderMondayBoard === 'function' ? renderMondayBoard : MondayBoard.renderMondayBoard;
  const safeEsc = typeof esc === 'function' ? esc : (s => String(s || ''));
  const safeIco = typeof ico === 'function' ? ico : () => '';
  const isMec = typeof isPerfilMecanico === 'function' ? isPerfilMecanico() : false;

  const mapOSToBoard = (o) => {
    const v = typeof V === 'function' ? V(o.vei) : (o.veiculo || {});
    const c = typeof C === 'function' ? C(o.cli) : (o.cliente || {});
    const b = typeof B === 'function' ? B(o.box) : (o.boxObj || {});
    const total = typeof totOS === 'function' ? totOS(o) : (Number(o.total) || 0);

    let stLabel = 'Na Fila';
    let stColor = '#2563eb';
    if (o.etapaPatio === 'pausado_gargalo' || o.st === 'peca') {
      stLabel = 'Pausado / Peça';
      stColor = '#b91c1c';
    } else if (o.etapaPatio === 'em_execucao' || o.st === 'executando') {
      stLabel = 'Em Execução';
      stColor = '#047857';
    } else if (o.etapaPatio === 'pronto_retirada' || o.st === 'finalizada') {
      stLabel = 'Pronto / Concluído';
      stColor = '#059669';
    } else if (o.st === 'aprovacao') {
      stLabel = 'Orçamento / Aprovação';
      stColor = '#92400e';
    }

    const stChk = o.statusChecklist || (o.checklistTecnico && o.checklistTecnico.status);
    const vistoriaClasse = stChk === 'aprovado' ? 'selo-bom' : (stChk === 'reprovado_critico' ? 'selo-perigo' : 'selo-neutro');
    const vistoriaTxt = stChk === 'aprovado' ? 'Vistoria OK' : (stChk === 'reprovado_critico' ? 'Falha Crítica' : 'Inspecionar');

    return {
      id: o.id,
      raw: o,
      osInfo: `
        <div style="display:flex;align-items:center;gap:8px">
          <span class="placa">${safeEsc((v && v.placa) || o.placa || 'SEM-PLACA')}</span>
          <div>
            <div style="font-weight:700;color:var(--texto-principal)">OS #${safeEsc(o.num || o.id)}</div>
            <div class="mini">${safeEsc((v && v.modelo) || 'Linha Pesada')}</div>
          </div>
        </div>`,
      cliente: `
        <span class="monday-chip monday-chip-blue" title="${safeEsc((c && c.nome) || 'Cliente')}">
          <span>${safeEsc((c && (c.fantasia || c.nome)) || 'Cliente Particular')}</span>
        </span>`,
      box: (b && b.nome) ? `
        <span class="monday-chip">
          <span class="mono" style="font-weight:700">${safeEsc(b.nome.split('—')[0].trim())}</span>
        </span>` : '<span class="mini">Pátio Livre</span>',
      mecanico: (o.mecanico || o.mec) ? `
        <span class="monday-chip monday-chip-amber">
          <span>${safeEsc(o.mecanico || o.mec)}</span>
        </span>` : '<span class="mini">—</span>',
      status: { label: stLabel, color: stColor },
      checklist: `
        <button type="button" class="selo ${vistoriaClasse} btn-acao-rapida-patio" data-act="aprovar-checklist-os" data-id="${safeEsc(o.id)}" title="Abrir inspeção técnica de suspensão e freios">
          ${vistoriaTxt}
        </button>`,
      total: total,
      whatsapp: (c && c.fone) || '',
      acoes: `
        <div style="display:inline-flex;gap:6px;align-items:center">
          <button type="button" class="btn btn-primario btn-acao-rapida-patio" data-act="abrir-os" data-id="${safeEsc(o.id)}" title="Abrir Folha da OS">
            Abrir OS
          </button>
          ${(o.etapaPatio === 'pausado_gargalo' || o.st === 'peca') ? `
            <button type="button" class="btn btn-sucesso btn-acao-rapida-patio" data-act="retomar-os-gargalo" data-id="${safeEsc(o.id)}" aria-label="Retomar OS ${safeEsc(o.num || o.id)}" title="Peça chegou: retomar execução">Retomar</button>
          ` : `
            <button type="button" class="btn btn-secundario btn-acao-rapida-patio" data-act="pausar-os-gargalo" data-id="${safeEsc(o.id)}" aria-label="Pausar OS ${safeEsc(o.num || o.id)} por gargalo" title="Sinalizar parada por peça ou gargalo" style="color:var(--tijolo-texto)">Pausar</button>
          `}
          <button type="button" class="btn btn-secundario btn-acao-rapida-patio" data-act="copiar-aviso-os" data-id="${safeEsc(o.id)}" aria-label="Copiar aviso WhatsApp da OS ${safeEsc(o.num || o.id)}" title="Copiar aviso para WhatsApp">
            ${safeIco('zap', 13) || 'WhatsApp'}
          </button>
        </div>`
    };
  };

  const osEntrada = filtradas.filter(o => o.st === 'fila' || o.st === 'aprovacao' || (!o.box && o.st !== 'finalizada'));
  const osExecucao = filtradas.filter(o => (o.st === 'executando' || o.etapaPatio === 'em_execucao') && o.etapaPatio !== 'pausado_gargalo');
  const osGargalo = filtradas.filter(o => o.st === 'peca' || o.etapaPatio === 'pausado_gargalo');
  const osFinalizadas = filtradas.filter(o => o.st === 'finalizada' || o.etapaPatio === 'pronto_retirada');

  const columns = [
    { key: 'osInfo', label: 'Veículo & OS', width: '210px' },
    { key: 'cliente', label: 'Cliente / Frota', width: '170px' },
    { key: 'box', label: 'Baia / Box', width: '115px' },
    { key: 'mecanico', label: 'Mecânico', width: '130px' },
    { key: 'status', label: 'Situação da OS', type: 'status', width: '155px', aggregator: 'distribution' },
    { key: 'checklist', label: 'Vistoria Técnica', width: '130px' },
    ...(!isMec ? [{ key: 'total', label: 'Total Estimado', type: 'money', width: '130px', aggregator: 'sum' }] : []),
    { key: 'whatsapp', label: 'Contato Frota', type: 'phone', width: '150px', flag: '🇧🇷' },
    { key: 'acoes', label: 'Ações Rápidas', type: 'actions', width: '205px', align: 'center' }
  ];

  const groups = [
    {
      id: 'execucao',
      title: 'Em Atendimento nos Boxes (Chão de Fábrica)',
      color: 'var(--verde-texto)',
      items: osExecucao.map(mapOSToBoard),
      addLabel: '+ Nova OS no Box',
      onAdd: "document.querySelector('[data-act=nova-os]')?.click() || (typeof abrirModalNovaOS==='function'&&abrirModalNovaOS())"
    },
    {
      id: 'gargalos',
      title: 'Atenção Operacional & Parados por Peça',
      color: 'var(--tijolo-texto)',
      items: osGargalo.map(mapOSToBoard)
    },
    {
      id: 'entrada',
      title: 'Triagem, Fila & Aguardando Aprovação',
      color: 'var(--brand-primary)',
      items: osEntrada.map(mapOSToBoard),
      addLabel: '+ Nova Entrada de Veículo',
      onAdd: "document.querySelector('[data-act=nova-os]')?.click() || (typeof abrirModalNovaOS==='function'&&abrirModalNovaOS())"
    },
    {
      id: 'prontos',
      title: 'Vistoria Concluída & Prontos para Entrega',
      color: 'var(--aco-700)',
      items: osFinalizadas.map(mapOSToBoard)
    }
  ];

  return fnBoard({
    title: 'Pátio Operacional & Boxes de Oficina',
    badge: `${filtradas.length} veículo(s)`,
    views: [
      { id: 'monday', label: 'Quadro Agrupado', icon: safeIco('lista', 14) },
      { id: 'boxes', label: 'Boxes Físicos', icon: safeIco('patio', 14) }
    ],
    activeView: visao,
    onViewChange: `(function(v){if(!S.ui)S.ui={};S.ui.visaoPatio=v;if(typeof render==='function')render();})`,
    onSearch: `(function(v){if(!S.ui)S.ui={};S.ui.buscaPlaca=v;if(typeof render==='function')render();})`,
    searchValue: safeEsc((typeof S !== 'undefined' && S?.ui?.buscaPlaca) || ''),
    embedded: true,
    selectable: false,
    groups: groups,
    columns: columns
  });
}

if (typeof window !== 'undefined') window.renderPatioBoardView = renderPatioBoardView;
if (typeof globalThis !== 'undefined') globalThis.renderPatioBoardView = renderPatioBoardView;
