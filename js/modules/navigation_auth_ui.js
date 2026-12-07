/* Submódulo de Autenticação, Onboarding e Sessão na UI: navigation_auth_ui.js */
/* Pátio-CRM — Submódulo extraído de js/modules/navigation.js (< 350 linhas) */

function renderOnboardingBanner() {
  if (S.cfg && S.cfg.onboardingConcluido) return '';

  const dadosOficinaOk = Boolean(S.cfg && S.cfg.empresa && (S.cfg.cnpj || S.cfg.fone));
  const veiculoOuClienteOk = Boolean((S.veiculos && S.veiculos.length > 0) || (S.clientes && S.clientes.length > 0));
  const osOk = Boolean(S.os && S.os.length > 0);
  const pecasOk = Boolean((S.pecas && S.pecas.length > 0) || (S.servicos && S.servicos.length > 0));

  const totalPassos = 4;
  const concluidos = [dadosOficinaOk, veiculoOuClienteOk, osOk, pecasOk].filter(Boolean).length;
  const pct = Math.round((concluidos / totalPassos) * 100);

  const temDemo = Boolean(
    (S.clientes && S.clientes.some(c => c._isDemo)) ||
    (S.veiculos && S.veiculos.some(v => v._isDemo)) ||
    (S.os && S.os.some(o => o._isDemo))
  );

  return `
  <div class="onboarding-banner" style="margin-bottom:16px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
      <div style="flex:1;min-width:280px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span style="background:var(--azul, #2563eb);color:#fff;font-weight:700;font-size:11px;padding:2px 8px;border-radius:10px">Guia de Implantação</span>
          <strong style="color:#fff;font-size:14px">Bem-vindo ao TorqOS!</strong>
        </div>
        <div class="mini" style="color:var(--aco-300);margin-bottom:10px">
          Complete os passos essenciais para ativar sua oficina ou explore o sistema com dados de teste.
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:8px;margin-bottom:12px">
          <div class="checklist-item">
            <span style="color:${dadosOficinaOk ? 'var(--verde)' : 'var(--aco-400)'};font-weight:bold">${dadosOficinaOk ? '✔' : '○'}</span>
            <span style="color:${dadosOficinaOk ? '#fff' : 'var(--aco-300)'}">1. Dados da Oficina</span>
          </div>
          <div class="checklist-item">
            <span style="color:${veiculoOuClienteOk ? 'var(--verde)' : 'var(--aco-400)'};font-weight:bold">${veiculoOuClienteOk ? '✔' : '○'}</span>
            <span style="color:${veiculoOuClienteOk ? '#fff' : 'var(--aco-300)'}">2. Primeiro Cliente/Frota</span>
          </div>
          <div class="checklist-item">
            <span style="color:${osOk ? 'var(--verde)' : 'var(--aco-400)'};font-weight:bold">${osOk ? '✔' : '○'}</span>
            <span style="color:${osOk ? '#fff' : 'var(--aco-300)'}">3. Primeira Ordem de Serviço</span>
          </div>
          <div class="checklist-item">
            <span style="color:${pecasOk ? 'var(--verde)' : 'var(--aco-400)'};font-weight:bold">${pecasOk ? '✔' : '○'}</span>
            <span style="color:${pecasOk ? '#fff' : 'var(--aco-300)'}">4. Tabela Peças/Serviços</span>
          </div>
        </div>

        <div style="background:rgba(255,255,255,0.1);height:6px;border-radius:3px;overflow:hidden;max-width:320px;margin-bottom:8px">
          <div style="background:var(--verde);width:${pct}%;height:100%;transition:width 0.3s"></div>
        </div>
        <div class="mini" style="color:var(--aco-300)">Progresso: ${pct}% concluído</div>
      </div>

      <div style="display:flex;flex-direction:column;gap:6px;align-self:center">
        ${!temDemo ? `
          <button class="btn btn-neutro btn-pequeno" data-act="carregar-demo" style="white-space:nowrap">
            ${ico('pecas', 14)} Carregar Dados de Exemplo
          </button>
        ` : `
          <button class="btn btn-perigo btn-pequeno" data-act="remover-demo" style="white-space:nowrap">
            Remover Dados de Exemplo
          </button>
        `}
        <button class="btn btn-primario btn-pequeno" data-act="concluir-onboarding" style="white-space:nowrap">
          Concluir Guia Inicial
        </button>
      </div>
    </div>
  </div>`;
}

/* ---------------- Gestão de Sessão, RBAC & Login White-Label ---------------- */
function toggleDropdownUsuario() {
  const el = document.getElementById('dropdown-usuario-menu');
  const btn = document.getElementById('btn-dropdown-usuario');
  if (el) {
    const abrir = el.style.display === 'none' || !el.style.display;
    el.style.display = abrir ? 'block' : 'none';
    if (btn && btn.setAttribute) btn.setAttribute('aria-expanded', abrir ? 'true' : 'false');
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.user-dropdown-wrap')) {
      const el = document.getElementById('dropdown-usuario-menu');
      const btn = document.getElementById('btn-dropdown-usuario');
      if (el) el.style.display = 'none';
      if (btn && btn.setAttribute) btn.setAttribute('aria-expanded', 'false');
    }
  });
}

function _sanitizarLogoUrlLogin(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^(https:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i.test(raw)) {
    return raw;
  }
  return '';
}

function abrirModalLogin() {
  const empresa = (S && S.cfg && S.cfg.empresa) || 'TorqOS';
  const rawLogo = (S && S.cfg && S.cfg.identidadeVisual && (S.cfg.identidadeVisual.logoUrl || S.cfg.identidadeVisual.logo)) || '';
  const logoSrc = _sanitizarLogoUrlLogin(rawLogo);

  const html = `
  <div class="login-modal-overlay" id="patio-login-overlay" role="dialog" aria-modal="true" aria-labelledby="login-modal-titulo" style="position:fixed;inset:0;background:rgba(15,23,42,0.85);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:999999;padding:16px">
    <div class="login-modal-card" style="background:#ffffff;border-radius:14px;box-shadow:0 25px 50px -12px rgba(0,0,0,0.25);width:100%;max-width:440px;overflow:hidden;border:1px solid #e2e8f0">

      <!-- Topo com Identidade White-Label -->
      <div style="background:linear-gradient(135deg, var(--brand-primary, #0f766e), #042f2e);padding:24px;text-align:center;color:#ffffff">
        <div style="width:56px;height:56px;border-radius:12px;background:#ffffff;display:inline-flex;align-items:center;justify-content:center;margin-bottom:10px;box-shadow:0 4px 10px rgba(0,0,0,0.15);overflow:hidden">
          ${logoSrc ? `<img src="${esc(logoSrc)}" alt="${esc(empresa)}" style="max-width:85%;max-height:85%;object-fit:contain">` : '<img src="/brand/logos/torqos-icon.svg" alt="TorqOS" style="width:38px;height:38px;object-fit:contain">'}
        </div>
        <h2 id="login-modal-titulo" style="margin:0 0 4px 0;font-size:19px;font-weight:800;letter-spacing:-0.02em">${esc(empresa)}</h2>
        <div style="font-size:12px;color:rgba(255,255,255,0.85);font-weight:500">Gestão de Oficina Pesada · Acesso Protegido</div>
      </div>

      <div style="padding:22px 24px">
        <form id="form-login-patio" method="post" onsubmit="event.preventDefault();submeterFormLogin()" style="display:flex;flex-direction:column;gap:12px">
          <div id="login-alerta-erro" role="alert" aria-live="assertive" style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:8px 12px;border-radius:6px;font-size:12.5px;font-weight:600"></div>

          <div>
            <label for="login-campo-user" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Usuário ou E-mail</label>
            <input type="text" id="login-campo-user" name="username" autocomplete="username" spellcheck="false" autocorrect="off" autocapitalize="none" enterkeyhint="next" class="campo-texto" placeholder="seu.email@oficina.com.br" style="width:100%;height:40px;font-size:13.5px;padding:0 12px;border:1px solid #cbd5e1;border-radius:6px" required autofocus>
          </div>

          <div>
            <label for="login-campo-pass" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Senha de Acesso</label>
            <div style="display:flex;gap:6px">
              <input type="password" id="login-campo-pass" name="password" autocomplete="current-password" enterkeyhint="done" maxlength="128" class="campo-texto" placeholder="••••••••••••" style="flex:1;height:40px;font-size:13.5px;padding:0 12px;border:1px solid #cbd5e1;border-radius:6px" required>
              <button type="button" class="btn btn-neutro btn-pequeno" onclick="toggleVisibilidadeSenha('login-campo-pass', this)" aria-label="Mostrar senha" aria-pressed="false" style="padding:0 12px">Mostrar</button>
            </div>
          </div>

          <button type="submit" id="btn-login-entrar" class="btn btn-primario" style="height:42px;font-size:14px;font-weight:700;margin-top:4px;display:flex;align-items:center;justify-content:center;gap:6px">
            <span>Entrar no Sistema</span> <span aria-hidden="true">➔</span>
          </button>
        </form>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:12.5px">
          <button type="button" onclick="abrirModalRecuperarSenha()" style="background:none;border:none;color:#2563eb;font-weight:600;cursor:pointer;padding:0;text-decoration:underline">Esqueci minha senha</button>
          <a href="/cadastro" style="color:#0f766e;font-weight:600;text-decoration:underline">Criar conta da oficina</a>
        </div>
      </div>
    </div>
  </div>
  `;

  let container = document.getElementById('modal-login-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'modal-login-container';
    document.body.appendChild(container);
  }
  container.innerHTML = html;
}

function fecharModalLogin() {
  const el = document.getElementById('modal-login-container');
  if (el) el.innerHTML = '';
}

async function submeterFormLogin() {
  const u = document.getElementById('login-campo-user')?.value || '';
  const p = document.getElementById('login-campo-pass')?.value || '';
  await fazerLogin(u, p);
}

async function fazerLogin(username, password) {
  const alerta = document.getElementById('login-alerta-erro');
  const btn = document.getElementById('btn-login-entrar');
  if (alerta) alerta.style.display = 'none';
  if (btn) { btn.disabled = true; btn.textContent = 'Autenticando...'; }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username: String(username || '').trim(), password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || data.error || 'Credenciais inválidas.');
    }

    if (typeof localStorage !== 'undefined') localStorage.removeItem('patio_auth_token');
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('patio_auth_token', data.token);
      if (data.user?.tenantId) sessionStorage.setItem('patio_tenant', data.user.tenantId);
      if (data.user?.username) sessionStorage.setItem('patio_user', data.user.username);
    }

    S.user = data.user;
    S.perfil = data.user.role;
    S.ui = S.ui || {};
    S.ui.perfilAtivo = data.user.role;

    fecharModalLogin();

    if (typeof torrar === 'function') {
      torrar(`Conectado como ${data.user.nome} (${data.user.cargo || data.user.role})`, 'sucesso');
    }

    if (data.user?.mustChangePassword && typeof abrirModalAlterarSenha === 'function') {
      abrirModalAlterarSenha({ obrigatoria: true });
      return;
    }

    if (typeof armazem !== 'undefined' && armazem.ler) {
      const fresh = await armazem.ler();
      if (fresh) {
        const ui = S.ui;
        S = fresh;
        S.ui = ui;
        S.user = data.user;
        S.perfil = data.user.role;
      }
    }
    if (typeof render === 'function') render();
  } catch (err) {
    if (alerta) {
      alerta.textContent = err.message;
      alerta.style.display = 'block';
    } else {
      alert(err.message);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Entrar no Sistema ➔'; }
  }
}

async function fazerLogout() {
  const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao() : {};
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers,
      credentials: 'same-origin'
    });
  } catch (_) {}

  if (typeof localStorage !== 'undefined') localStorage.removeItem('patio_auth_token');
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem('patio_auth_token');
    sessionStorage.removeItem('patio_tenant');
    sessionStorage.removeItem('patio_user');
  }
  if (typeof S !== 'undefined' && S) {
    S.user = null;
  }
  if (typeof window !== 'undefined') {
    window.__PATIO_USUARIOS_CACHE__ = null;
    window.__PATIO_AUDITORIA_CACHE__ = null;
  }
  if (typeof torrar === 'function') torrar('Sessão encerrada com sucesso.', 'neutro');
  abrirModalLogin();
}

const exportsAuthUi = {
  renderOnboardingBanner,
  toggleDropdownUsuario,
  abrirModalLogin,
  fecharModalLogin,
  submeterFormLogin,
  fazerLogin,
  fazerLogout
};
if (typeof window !== 'undefined') Object.assign(window, exportsAuthUi);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsAuthUi);
