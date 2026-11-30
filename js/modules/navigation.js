/**
 * Módulo Orquestrador e Fachada de Navegação: navigation.js
 * Pátio-CRM — Casca Executiva Enxuta (Sidebar Industrial, Topbar Unificada & Breadcrumb)
 * Arquitetura Modular (< 350 linhas).
 *
 * Submódulos especializados em js/modules/:
 * - navigation_busca.js: Omnibox e busca global
 * - navigation_actions.js: menu rápido (+ Novo) e modais rápidos
 * - navigation_auth_ui.js: banner de onboarding e modal de login
 */

function renderNav() {
  const role = (S.user && S.user.role) || S.perfil || 'admin';
  const v = (S.ui && S.ui.view) || 'patio';
  const perfil = (S.ui && S.ui.perfilAtivo) || role;

  const viewsPermitidasPorRole = {
    mecanico: ['operacao', 'patio', 'estoque'],
    vendedor: ['operacao', 'patio', 'vendas', 'mensagens', 'estoque', 'cadastros'],
    caixa: ['painel', 'vendas', 'compras', 'financeiro', 'fiscal', 'cadastros'],
    admin: ['operacao', 'patio', 'painel', 'vendas', 'mensagens', 'estoque', 'compras', 'financeiro', 'fiscal', 'cadastros', 'relatorios', 'configuracoes']
  };

  const roleEfetiva = role === 'admin' && (perfil === 'mecanico' || perfil === 'vendedor' || perfil === 'caixa') ? perfil : role;
  const allowed = viewsPermitidasPorRole[roleEfetiva] || viewsPermitidasPorRole.admin;
  if (S.ui && !allowed.includes(v)) {
    S.ui.view = allowed[0] || 'patio';
  }
  const viewAtiva = (S.ui && S.ui.view) || v;
  const fiscalDisponivel = typeof window !== 'undefined' && Boolean(window.patioFiscalAvailable);

  const grupos = [
    {
      titulo: 'Operação',
      itens: [
        { id: 'operacao', label: 'Operação em Tempo Real', icone: 'relogio', roles: ['admin', 'mecanico', 'vendedor'] },
        { id: 'patio', label: 'Pátio & Boxes', icone: 'patio', roles: ['admin', 'mecanico', 'vendedor'] }
      ]
    },
    {
      titulo: 'Comercial & CRM',
      itens: [
        { id: 'vendas', label: 'Vendas (Balcão & OS)', icone: 'carrinho', roles: ['admin', 'vendedor', 'caixa'] },
        { id: 'mensagens', label: 'WhatsApp & CRM', icone: 'zap', roles: ['admin', 'vendedor'] }
      ]
    },
    {
      titulo: 'Suprimentos',
      itens: [
        { id: 'estoque', label: 'Almoxarifado', icone: 'pecas', roles: ['admin', 'mecanico', 'vendedor'] },
        { id: 'compras', label: 'Compras & Entrada NF-e', icone: 'doc', roles: ['admin', 'caixa'] }
      ]
    },
    {
      titulo: 'Gestão',
      itens: [
        { id: 'painel', label: 'Painel & KPIs', icone: 'painel', roles: ['admin', 'caixa'] },
        { id: 'financeiro', label: 'Financeiro', icone: 'fin', roles: ['admin', 'caixa'] },
        { id: 'fiscal', label: 'Notas Fiscais', icone: 'relatorios', roles: ['admin', 'caixa'] },
        { id: 'relatorios', label: 'Relatórios & Backup', icone: 'relatorios', roles: ['admin'] }
      ]
    },
    {
      titulo: 'Configurações',
      itens: [
        { id: 'cadastros', label: 'Cadastros & Frotas', icone: 'cad', roles: ['admin', 'vendedor', 'caixa'] },
        { id: 'configuracoes', label: 'Configurações', icone: 'cfg', roles: ['admin'] }
      ]
    }
  ];

  const cfg = S.cfg || {};
  const logoSrc = (cfg.identidadeVisual && (cfg.identidadeVisual.logoUrl || cfg.identidadeVisual.logo)) || cfg.logoEmpresa;
  const empresaNome = cfg.empresa || 'PÁTIO DIESEL';
  const isDemo = Boolean(S._isDemo || (cfg.empresa && cfg.empresa.includes('Demonstração')));

  const seletorPerfilHtml = role === 'admin' ? `
  <div class="nav-perfil-wrap">
    <label for="nav-perfil-select" class="nav-perfil-label">Perfil de Trabalho</label>
    <select id="nav-perfil-select" class="nav-perfil-select" data-act="mudar-perfil">
      <option value="admin" ${perfil === 'admin' || perfil === 'todos' ? 'selected' : ''}>Gerente Geral (Tudo)</option>
      <option value="vendedor" ${perfil === 'vendedor' ? 'selected' : ''}>Consultor / Vendedor</option>
      <option value="caixa" ${perfil === 'caixa' ? 'selected' : ''}>Financeiro / Caixa</option>
      <option value="mecanico" ${perfil === 'mecanico' ? 'selected' : ''}>Mecânico / Box</option>
    </select>
  </div>` : `
  <div class="nav-perfil-fixo">
    ${ico('gente', 14)}
    <span>${role === 'mecanico' ? 'Mecânico de Pátio' : (role === 'vendedor' ? 'Consultor de Vendas' : 'Operador Caixa')}</span>
  </div>`;

  const html = `
  <div class="nav-marca">
    <div class="chapa nav-marca-logo">
      ${logoSrc ? `<img src="${esc(logoSrc)}" alt="Logo da oficina">` : ico('patio', 18)}
    </div>
    <div class="nav-marca-info">
      <div class="nav-marca-nome-row">
        <span class="nav-marca-nome">${esc(empresaNome)}</span>
        ${isDemo ? '<span class="badge-demo-nav">EXEMPLO</span>' : ''}
      </div>
      <div class="nav-marca-sub">Gestão de Oficina Pesada</div>
    </div>
  </div>

  ${seletorPerfilHtml}

  <div class="nav-links">
    ${grupos.map(g => {
      const visiveis = g.itens.filter(item => (item.id !== 'fiscal' || fiscalDisponivel) && (roleEfetiva === 'admin' || item.roles.includes(roleEfetiva)));
      if (visiveis.length === 0) return '';
      return `
        <div class="nav-grupo-titulo">${g.titulo}</div>
        ${visiveis.map(item => `
          <button type="button" class="nav-link ${viewAtiva === item.id ? 'ativo' : ''}" data-act="ir" data-v="${item.id}"${viewAtiva === item.id ? ' aria-current="page"' : ''}>
            ${ico(item.icone, 16)}
            <span>${item.label}</span>
          </button>
        `).join('')}
      `;
    }).join('')}
  </div>

  <div class="nav-rodape">
    <div class="mini nav-versao">Pátio CRM v2.5</div>
    <div id="status-salvo" class="nav-status-salvo">● Salvo localmente</div>
  </div>`;

  const navEl = document.getElementById('nav');
  if (navEl) {
    if (navEl.setAttribute) navEl.setAttribute('aria-label', 'Navegação principal');
    navEl.innerHTML = html;
  }
}

function renderDropdownNovoItens(role) {
  if (role === 'mecanico') {
    return `
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaOS()">
        ${ico('patio', 15)} <span>Nova Ordem de Serviço (OS)</span>
      </button>`;
  }
  if (role === 'vendedor') {
    return `
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaOS()">
        ${ico('patio', 15)} <span>Nova Ordem de Serviço (OS)</span>
      </button>
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaVenda()">
        ${ico('carrinho', 15)} <span>Nova Venda / Pedido</span>
      </button>
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovoCliente()">
        ${ico('gente', 15)} <span>Novo Cliente / Frota</span>
      </button>`;
  }
  if (role === 'caixa') {
    return `
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaVenda()">
        ${ico('carrinho', 15)} <span>Nova Venda / Pedido</span>
      </button>
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovoCliente()">
        ${ico('gente', 15)} <span>Novo Cliente / Frota</span>
      </button>
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaCompra()">
        ${ico('box', 15)} <span>Nova Compra / Entrada de Peças</span>
      </button>
      <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovoLancamento('pagar')">
        ${ico('grana', 15)} <span>Nova Despesa / Conta a Pagar</span>
      </button>`;
  }
  return `
    <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaOS()">
      ${ico('patio', 15)} <span>Nova Ordem de Serviço (OS)</span>
    </button>
    <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaVenda()">
      ${ico('carrinho', 15)} <span>Nova Venda / Pedido</span>
    </button>
    <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovoCliente()">
      ${ico('gente', 15)} <span>Novo Cliente / Frota</span>
    </button>
    <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovaCompra()">
      ${ico('box', 15)} <span>Nova Compra / Entrada de Peças</span>
    </button>
    <button type="button" class="dropdown-item" onclick="toggleDropdownNovo();abrirModalNovoLancamento('pagar')">
      ${ico('grana', 15)} <span>Nova Despesa / Conta a Pagar</span>
    </button>`;
}

function renderTopo(roleOverride) {
  const v = (S.ui && S.ui.view) || 'patio';
  const role = roleOverride || (S.user && S.user.role) || S.perfil || 'admin';

  const perfilBadges = {
    admin: { label: 'Gerente Geral', cor: '#2563eb' },
    vendedor: { label: 'Consultor', cor: '#10b981' },
    caixa: { label: 'Caixa', cor: '#f59e0b' },
    mecanico: { label: 'Mecânico', cor: '#ef4444' }
  };
  const badgeAtual = perfilBadges[role] || { label: 'Operador', cor: '#64748b' };

  const titulos = {
    operacao: { grupo: 'Operação', tit: 'Painel Operacional em Tempo Real', icone: 'relogio', novo: 'nova-os', novoLabel: '+ Nova OS' },
    patio: { grupo: 'Operação', tit: 'Pátio Operacional & Boxes', icone: 'patio', novo: 'nova-os', novoLabel: '+ Nova OS' },
    painel: { grupo: 'Gestão', tit: 'Painel Executivo & KPIs', icone: 'painel', novo: 'nova-os', novoLabel: '+ Nova OS' },
    estoque: { grupo: 'Suprimentos', tit: 'Catálogo de Produtos & Almoxarifado', icone: 'pecas', novo: 'novo-produto', novoLabel: '+ Novo Produto' },
    vendas: { grupo: 'Comercial & CRM', tit: 'Vendas & Ordens de Serviço', icone: 'carrinho', novo: 'nova-venda', novoLabel: '+ Nova Venda' },
    compras: { grupo: 'Suprimentos', tit: 'Compras & Entrada de Notas (XML)', icone: 'doc', novo: 'nova-compra', novoLabel: '+ Nova Compra' },
    financeiro: { grupo: 'Gestão', tit: 'Gestão Financeira & DRE Gerencial', icone: 'fin', novo: 'novo-lancamento', novoLabel: '+ Lançamento' },
    fiscal: { grupo: 'Gestão', tit: 'Central Fiscal (NF-e, NFC-e, NFS-e, MDF-e)', icone: 'relatorios', novo: 'fiscal-novo', novoLabel: '+ Novo Documento' },
    mensagens: { grupo: 'Comercial & CRM', tit: 'WhatsApp & Régua de Cobrança', icone: 'zap', novo: 'novo-disparo', novoLabel: '+ Nova Mensagem' },
    cadastros: { grupo: 'Configurações', tit: 'Cadastros Unificados & Frotas', icone: 'cad', novo: 'novo-cliente', novoLabel: '+ Novo Contato' },
    relatorios: { grupo: 'Gestão', tit: 'Relatórios & Exportações', icone: 'relatorios', novo: 'exportar-dados', novoLabel: 'Exportar Relatório' },
    configuracoes: { grupo: 'Configurações', tit: 'Configurações da Oficina', icone: 'cfg', novo: 'salvar-cfg', novoLabel: 'Salvar Configurações' }
  };

  const infoAtual = titulos[v] || { grupo: 'Sistema', tit: 'Pátio CRM', icone: 'patio', novo: 'nova-os', novoLabel: '+ Nova OS' };
  const cfg = S.cfg || {};
  const logoSrc = (cfg.identidadeVisual && (cfg.identidadeVisual.logoUrl || cfg.identidadeVisual.logo)) || cfg.logoEmpresa;
  const empresaNome = cfg.empresa || 'PÁTIO DIESEL';
  const isDemo = Boolean(S._isDemo || (cfg.empresa && cfg.empresa.includes('Demonstração')));
  const usuarioNome = (S.user && (S.user.nome || S.user.name)) || (cfg.usuarios && cfg.usuarios[0] && cfg.usuarios[0].nome) || 'Administrador';

  return `
  <header class="topbar-enterprise" id="topbar">
    <div class="topbar-mobile-brand">
      <div class="chapa nav-marca-logo">
        ${logoSrc ? `<img src="${esc(logoSrc)}" alt="Logo">` : ico('patio', 16)}
      </div>
      <span class="topbar-mobile-nome">${esc(empresaNome)}</span>
      ${isDemo ? '<span class="badge-demo-nav">EXEMPLO</span>' : ''}
    </div>

    <div class="busca-global-wrap">
      <span class="busca-global-ico">${ico('lupa', 15)}</span>
      <input type="text" id="campo-busca-global" class="busca-global-input"
             aria-label="Busca global"
             placeholder="Busca global ou em:vendas, em:compras, em:clientes, em:produtos..."
             oninput="aoDigitarBuscaGlobal(this.value)"
             onkeydown="if(event.key==='Enter'){executarBuscaGlobal(this.value)}"
             title="Prefixos: em:vendas, em:compras, em:clientes, em:produtos, em:nfe ou em:patio">
      <kbd class="busca-global-atalho">Ctrl+K</kbd>
      <div id="busca-global-popover" class="busca-global-popover" style="display:none"></div>
    </div>

    <div class="topbar-acoes">
      <button type="button" class="monday-btn-automations topbar-btn-automations" onclick="abrirCentroAutomacoes()">
        ${ico('raio', 14)}
        <span class="label-auto">Automações</span>
      </button>

      <div class="dropdown-novo-wrap">
        <button id="btn-dropdown-novo" class="btn btn-primario btn-pequeno" type="button"
                aria-haspopup="menu" aria-expanded="false" onclick="toggleDropdownNovo()">
          ${ico('mais', 14)} <span>Novo</span> ${ico('chevron_down', 12)}
        </button>
        <div id="dropdown-novo-menu" class="dropdown-novo-menu" role="menu">
          ${renderDropdownNovoItens(role)}
        </div>
      </div>

      <div class="user-dropdown-wrap">
        <button id="btn-dropdown-usuario" type="button" class="user-trigger-btn"
                aria-haspopup="menu" aria-expanded="false" onclick="toggleDropdownUsuario()">
          <span class="user-avatar">${esc(usuarioNome.charAt(0).toUpperCase())}</span>
          <span class="user-meta">
            <span class="user-nome">${esc(usuarioNome)}</span>
            <span class="user-cargo-row">
              <span class="user-status-dot" style="--role-cor:${badgeAtual.cor}"></span>
              <span>${esc(badgeAtual.label)}</span>
            </span>
          </span>
          <span class="user-chevron">${ico('chevron_down', 12)}</span>
        </button>

        <div id="dropdown-usuario-menu" class="user-dropdown-menu" role="menu" style="display:none">
          <div class="user-menu-header">
            <div class="user-menu-nome">${esc(usuarioNome)}</div>
            <div class="user-menu-sub">${esc(badgeAtual.label)} · ${esc(empresaNome)}</div>
          </div>
          ${role === 'admin' ? `
          <div style="padding:8px 14px;border-bottom:1px solid var(--borda-suave)">
            <label for="topbar-perfil-select" class="mini" style="display:block;font-weight:700;margin-bottom:4px">Visão de Perfil</label>
            <select id="topbar-perfil-select" class="campo-select" data-act="mudar-perfil" style="width:100%;padding:5px 8px;font-size:12px">
              <option value="admin" ${((S.ui && S.ui.perfilAtivo) || 'admin') === 'admin' || (S.ui && S.ui.perfilAtivo) === 'todos' ? 'selected' : ''}>Gerente Geral (Tudo)</option>
              <option value="vendedor" ${(S.ui && S.ui.perfilAtivo) === 'vendedor' ? 'selected' : ''}>Consultor / Vendedor</option>
              <option value="caixa" ${(S.ui && S.ui.perfilAtivo) === 'caixa' ? 'selected' : ''}>Financeiro / Caixa</option>
              <option value="mecanico" ${(S.ui && S.ui.perfilAtivo) === 'mecanico' ? 'selected' : ''}>Mecânico / Box</option>
            </select>
          </div>` : ''}
          <button type="button" class="dropdown-item" onclick="toggleDropdownUsuario();if(typeof abrirModalAlterarSenha==='function')abrirModalAlterarSenha()">
            ${ico('cadeado', 14)} <span>Alterar Minha Senha</span>
          </button>
          <button type="button" class="dropdown-item" onclick="toggleDropdownUsuario();abrirModalLogin()">
            ${ico('trocar', 14)} <span>Trocar Usuário / Login</span>
          </button>
          <button type="button" class="dropdown-item dropdown-item-perigo" onclick="toggleDropdownUsuario();fazerLogout()">
            ${ico('sair', 14)} <span>Sair da Sessão</span>
          </button>
        </div>
      </div>
    </div>
  </header>

  <div class="sub-header-contextual">
    <nav class="breadcrumb-nav" aria-label="Caminho da página">
      <span class="breadcrumb-grupo">${esc(infoAtual.grupo)}</span>
      <span class="breadcrumb-sep" aria-hidden="true">/</span>
      <h1 class="sub-header-titulo">${ico(infoAtual.icone, 16)}<span>${esc(infoAtual.tit)}</span></h1>
    </nav>
    <div class="sub-header-acoes">
      <button type="button" class="btn btn-ghost btn-pequeno" onclick="abrirTutorialModulo('${v}')">
        ${ico('livro', 14)} <span>Tutoriais</span>
      </button>
      <button type="button" class="btn btn-primario btn-pequeno" data-act="${infoAtual.novo}">
        ${ico('mais', 14)} <span>${esc(infoAtual.novoLabel)}</span>
      </button>
    </div>
  </div>`;
}

if (typeof window !== 'undefined') {
  window.renderNav = renderNav;
  window.renderTopo = renderTopo;
}
if (typeof globalThis !== 'undefined') {
  globalThis.renderNav = renderNav;
  globalThis.renderTopo = renderTopo;
}
