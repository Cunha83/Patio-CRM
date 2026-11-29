/* =====================================================================
   PÁTIO CRM — MOTOR REUTILIZÁVEL DE QUADROS AGRUPADOS (PRECISION INDUSTRIAL)
   Renderiza grids densos, grupos expansíveis acessíveis via teclado, selos
   WCAG AA (>= 4.5:1), chips relacionais e rodapés agregadores automáticos.
===================================================================== */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MondayBoard = factory();
    root.renderMondayBoard = root.MondayBoard.renderMondayBoard;
    root.toggleMondayGroup = root.MondayBoard.toggleMondayGroup;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  function resolverTomPill(color, label) {
    const c = String(color || '').toLowerCase();
    const l = String(label || '').toLowerCase();
    if (c.includes('00c875') || c.includes('00a35c') || c.includes('10b981') || c.includes('047857') || l.includes('execu') || l.includes('conclu') || l.includes('pronto') || l.includes('ativo')) {
      return 'pill-verde';
    }
    if (c.includes('e2445c') || c.includes('ef4444') || c.includes('b91c1c') || l.includes('gargalo') || l.includes('peça') || l.includes('peca') || l.includes('falha')) {
      return 'pill-vermelho';
    }
    if (c.includes('fdab3d') || c.includes('f59e0b') || c.includes('92400e') || l.includes('aprova') || l.includes('orçamento')) {
      return 'pill-ambar';
    }
    if (c.includes('a25ddc') || c.includes('8b5cf6') || c.includes('6d28d9')) {
      return 'pill-ardosia';
    }
    if (c.includes('64748b') || c.includes('94a3b8') || l.includes('inativo')) {
      return 'pill-neutro';
    }
    return '';
  }

  function toggleMondayGroup(groupId) {
    if (typeof S !== 'undefined' && S && S.ui) {
      if (!S.ui.mondayGroupsCollapsed) S.ui.mondayGroupsCollapsed = {};
      S.ui.mondayGroupsCollapsed[groupId] = !S.ui.mondayGroupsCollapsed[groupId];
    }
    if (typeof document !== 'undefined') {
      const el = document.getElementById('m-group-' + groupId);
      if (el) {
        const colapsado = el.classList.toggle('collapsed');
        const btn = el.querySelector('.monday-group-title');
        if (btn && btn.setAttribute) btn.setAttribute('aria-expanded', colapsado ? 'false' : 'true');
      }
    }
  }

  function renderCell(col, item, groupColor) {
    const val = item[col.key];
    const type = col.type || 'text';

    if (type === 'status') {
      const label = val?.label || val || '—';
      const color = val?.color || col.colorMap?.[val] || groupColor || '#2563eb';
      const tom = resolverTomPill(color, label);
      return `<div class="monday-status-pill ${tom}" data-pill-color="${color}" title="${label}">${label}</div>`;
    }

    if (type === 'chip') {
      if (!val) return '<span style="color:var(--aco-500)">—</span>';
      const chipLabel = val.label || val;
      const chipIcon = val.icon || col.icon || '';
      const chipClass = val.class || col.chipClass || 'monday-chip-blue';
      return `<span class="monday-chip ${chipClass}">${chipIcon ? `<span aria-hidden="true">${chipIcon}</span>` : ''}<span>${chipLabel}</span></span>`;
    }

    if (type === 'money') {
      const num = Number(val) || 0;
      const formatted = num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      return `<span class="mono" style="font-weight:700;font-variant-numeric:tabular-nums">${formatted}</span>`;
    }

    if (type === 'progress') {
      const pct = Math.max(0, Math.min(100, Number(val) || 0));
      const fillCol = pct >= 80 ? 'var(--verde)' : (pct >= 40 ? 'var(--brand-primary)' : 'var(--sinal)');
      return `
        <div class="monday-progress-cell">
          <div class="monday-progress-track">
            <div class="monday-progress-fill" style="width:${pct}%;background:${fillCol}"></div>
          </div>
          <span class="mono" style="font-size:11px;font-weight:600;min-width:32px">${pct}%</span>
        </div>`;
    }

    if (type === 'stars') {
      const count = Math.max(0, Math.min(5, Math.round(Number(val) || 0)));
      let stars = '';
      for (let i = 1; i <= 5; i++) stars += i <= count ? '★' : '☆';
      return `<span class="monday-stars" title="${count} de 5 estrelas">${stars} <span style="font-size:11px;color:var(--aco-500);margin-left:4px">(${count})</span></span>`;
    }

    if (type === 'phone') {
      if (!val) return '<span style="color:var(--aco-500)">—</span>';
      const limpo = String(val).replace(/\D/g, '');
      const foneWa = (limpo.length >= 12 && limpo.startsWith('55')) ? limpo : `55${limpo}`;
      const flag = col.flag || '🇧🇷';
      return `
        <a class="monday-phone-pill" href="https://wa.me/${foneWa}" target="_blank" rel="noopener" title="Chamar no WhatsApp">
          <span class="monday-flag" aria-hidden="true">${flag}</span>
          <span>${val}</span>
        </a>`;
    }

    if (type === 'actions') {
      if (typeof col.render === 'function') return col.render(item);
      return val !== undefined && val !== null ? String(val) : '';
    }

    if (typeof col.render === 'function') return col.render(item);
    return `<span>${val !== undefined && val !== null ? val : '—'}</span>`;
  }

  function renderFooter(columns, items, groupColor) {
    if (!items || items.length === 0) return '';
    const footerItems = [];

    columns.forEach(col => {
      if (col.aggregator === 'sum') {
        const total = items.reduce((acc, curr) => acc + (Number(curr[col.key]) || 0), 0);
        const formatted = col.type === 'money'
          ? total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
          : total.toLocaleString('pt-BR');
        footerItems.push(`
          <div class="monday-footer-item">
            <span>${col.label}:</span>
            <span class="monday-footer-value">${formatted}</span>
            <span style="font-size:10px;text-transform:uppercase;color:var(--aco-500)">Soma</span>
          </div>`);
      } else if (col.aggregator === 'avg') {
        const total = items.reduce((acc, curr) => acc + (Number(curr[col.key]) || 0), 0);
        const avg = items.length ? (total / items.length) : 0;
        const formatted = col.type === 'progress' ? avg.toFixed(1) + '%' : avg.toFixed(1);
        footerItems.push(`
          <div class="monday-footer-item">
            <span>${col.label}:</span>
            <span class="monday-footer-value">${formatted}</span>
            <span style="font-size:10px;text-transform:uppercase;color:var(--aco-500)">Média</span>
          </div>`);
      } else if (col.aggregator === 'distribution' && col.type === 'status') {
        const dist = {};
        items.forEach(it => {
          const st = it[col.key]?.label || it[col.key] || 'Indefinido';
          dist[st] = (dist[st] || 0) + 1;
        });
        const segments = Object.keys(dist).map(st => {
          const pct = ((dist[st] / items.length) * 100).toFixed(1);
          const color = col.colorMap?.[st] || groupColor || 'var(--brand-primary)';
          return `<div style="width:${pct}%;background:${color}" title="${st}: ${dist[st]} (${pct}%)"></div>`;
        }).join('');

        footerItems.push(`
          <div class="monday-footer-item">
            <span style="margin-right:4px">${col.label}:</span>
            <div class="monday-distribution-bar">${segments}</div>
          </div>`);
      }
    });

    if (footerItems.length === 0) {
      footerItems.push(`
        <div class="monday-footer-item">
          <span>Total de itens:</span>
          <span class="monday-footer-value">${items.length}</span>
        </div>`);
    }

    return `<div class="monday-footer-row">${footerItems.join('')}</div>`;
  }

  function renderGroup(group, columns, isCollapsed, selectable = true) {
    const { id, title, color = '#047857', items = [], addLabel = '+ Adicionar' } = group;
    const collapsedClass = isCollapsed ? 'collapsed' : '';
    const extraCols = selectable ? 2 : 1;

    return `
      <div class="monday-group ${collapsedClass}" id="m-group-${id}">
        <div class="monday-group-header">
          <button type="button" class="monday-group-title" aria-expanded="${isCollapsed ? 'false' : 'true'}" onclick="toggleMondayGroup('${id}')">
            <span class="monday-chevron" style="color:${color}" aria-hidden="true">▼</span>
            <span class="monday-group-name" style="color:${color}">${title}</span>
            <span class="monday-group-count">${items.length}</span>
          </button>
        </div>

        <div class="monday-table-container">
          <table class="monday-table">
            <thead>
              <tr>
                <th class="monday-th monday-row-indicator" style="background:${color};width:4px" aria-hidden="true"></th>
                ${selectable ? `
                  <th class="monday-th" style="width:38px;text-align:center">
                    <input type="checkbox" class="monday-check-input" aria-label="Selecionar todos do grupo ${title}">
                  </th>` : ''}
                ${columns.map(c => `
                  <th class="monday-th" scope="col" style="${c.width ? `width:${c.width};min-width:${c.width}` : ''}">
                    ${c.label}
                  </th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${items.length === 0 ? `
                <tr>
                  <td colspan="${columns.length + extraCols}" style="padding:18px;text-align:center;color:var(--aco-500);font-size:13px">
                    Nenhum veículo neste estágio.
                  </td>
                </tr>
              ` : items.map((item, idx) => `
                <tr class="monday-row" data-id="${item.id || idx}">
                  <td class="monday-row-indicator" style="background:${color}" aria-hidden="true"></td>
                  ${selectable ? `
                    <td class="monday-cell" style="text-align:center">
                      <input type="checkbox" class="monday-check-input" data-check="${item.id || idx}" aria-label="Selecionar registro ${item.id || (idx + 1)}">
                    </td>` : ''}
                  ${columns.map(col => `
                    <td class="monday-cell" style="${col.align ? `text-align:${col.align};` : ''}${col.width ? `width:${col.width};` : ''}">
                      ${renderCell(col, item, color)}
                    </td>`).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        ${group.onAdd ? `
          <button type="button" class="monday-add-row" onclick="${group.onAdd}">
            <span style="font-size:14px;margin-right:6px" aria-hidden="true">+</span>
            <span>${addLabel.replace(/^\+\s*/, '')}</span>
          </button>` : ''}

        ${renderFooter(columns, items, color)}
      </div>`;
  }

  function renderMondayBoard(options) {
    const {
      title = 'Quadro de Serviços',
      badge = '',
      views = [{ id: 'table', label: 'Tabela Principal', icon: '' }],
      activeView = 'table',
      onViewChange = '',
      newButtonLabel = '+ Novo Item',
      onNewItem = '',
      onSearch = '',
      searchValue = '',
      onAutomationsClick = 'abrirCentroAutomacoes()',
      groups = [],
      columns = [],
      extraTools = '',
      embedded = false,
      selectable = true
    } = options;

    const collapsedState = (typeof S !== 'undefined' && S && S.ui && S.ui.mondayGroupsCollapsed) || {};

    return `
      <div class="monday-board-wrapper">
        ${!embedded ? `
          <div class="monday-board-header">
            <div class="monday-board-title">
              <h1>${title}</h1>
              ${badge ? `<span class="selo selo-info">${badge}</span>` : ''}
            </div>
            <div class="monday-board-meta">
              <button type="button" class="monday-btn-automations" onclick="${onAutomationsClick}">
                <span>Automações</span>
              </button>
              ${extraTools}
            </div>
          </div>

          <div class="monday-views-bar" role="tablist" aria-label="Modos de visualização">
            ${views.map(v => `
              <button type="button" role="tab" aria-selected="${v.id === activeView ? 'true' : 'false'}" class="monday-view-tab ${v.id === activeView ? 'active' : ''}"
                      onclick="${onViewChange ? `${onViewChange}('${v.id}')` : ''}">
                ${v.icon ? `<span aria-hidden="true">${v.icon}</span>` : ''}
                <span>${v.label}</span>
              </button>`).join('')}
          </div>
        ` : ''}

        <div class="monday-toolbar">
          <div class="monday-toolbar-left">
            ${embedded ? `
              <div class="patio-view-switcher" role="tablist" aria-label="Modo de visualização do pátio">
                ${views.map(v => `
                  <button type="button" role="tab" aria-selected="${v.id === activeView ? 'true' : 'false'}" class="monday-view-tab ${v.id === activeView ? 'active' : ''}"
                          onclick="${onViewChange ? `${onViewChange}('${v.id}')` : ''}">
                    ${v.icon ? `<span aria-hidden="true">${v.icon}</span>` : ''}
                    <span>${v.label}</span>
                  </button>`).join('')}
              </div>
              ${badge ? `<span class="selo selo-neutro">${badge}</span>` : ''}
            ` : (onNewItem ? `
              <button type="button" class="monday-btn-new" onclick="${onNewItem}">
                <span>${newButtonLabel}</span>
              </button>` : '')}

            <label class="monday-search-box" for="monday-search-input">
              <span aria-hidden="true" style="color:var(--aco-500);font-size:13px">⌕</span>
              <input type="text" id="monday-search-input" class="monday-search-input"
                     aria-label="Pesquisar placa, modelo, cliente ou OS"
                     placeholder="Filtrar placa, caminhão ou frota..."
                     value="${searchValue}"
                     oninput="${onSearch ? `${onSearch}(this.value)` : ''}">
            </label>
          </div>

          <div class="monday-toolbar-right">
            <button type="button" class="monday-tool-btn" title="Filtrar por situação da OS" onclick="if(typeof abrirAcaoQuadroPatio==='function')abrirAcaoQuadroPatio('filtrar')">
              <span>Filtrar Situação</span>
            </button>
            <button type="button" class="monday-tool-btn" title="Resumo por grupo operacional" onclick="if(typeof abrirAcaoQuadroPatio==='function')abrirAcaoQuadroPatio('agrupar')">
              <span>Resumo Grupos</span>
            </button>
            ${embedded ? extraTools : ''}
          </div>
        </div>

        <div class="monday-groups-container">
          ${groups.map(g => renderGroup(g, columns, !!collapsedState[g.id], selectable)).join('')}
        </div>
      </div>`;
  }

  return { renderMondayBoard, toggleMondayGroup, renderCell, renderGroup, renderFooter };
}));
