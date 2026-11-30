/* Submódulo de Modais de Criação e Edição de Funcionários: agent_config_usuarios_modals.js */
/* Pátio-CRM — Extraído de js/modules/agent_config_usuarios.js (< 220 linhas) */

const ROLE_OPTIONS_OFICINA = [
  ['vendedor', '💼 Consultor / Vendedor'],
  ['atendente', '🎧 Atendente'],
  ['consultor', '📋 Consultor Técnico'],
  ['caixa', '💳 Financeiro / Caixa'],
  ['financeiro', '💰 Financeiro Completo'],
  ['mecanico', '🔧 Mecânico / Box'],
  ['estoquista', '📦 Estoquista'],
  ['compras', '🛒 Compras'],
  ['gerente', '🧭 Gerente Operacional'],
  ['admin', '👑 Gerente Geral (Admin)'],
  ['tenant_admin', '👑 Administrador da Oficina']
];

function _opcoesSelectPerfil(roleSelecionado) {
  return ROLE_OPTIONS_OFICINA.map(([val, lbl]) =>
    `<option value="${val}" ${val === roleSelecionado ? 'selected' : ''}>${lbl}</option>`
  ).join('');
}

function abrirModalNovoUsuario() {
  const modalHtml = `
  <div class="folha-card" style="max-width:540px;margin:20px auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #cbd5e1;box-shadow:0 20px 25px -5px rgba(0,0,0,0.1)">
    <div class="entre" style="margin-bottom:16px;border-bottom:1px solid #e2e8f0;padding-bottom:12px">
      <h3 style="margin:0;font-size:17px;font-weight:700;color:#0f172a">👥 Cadastrar Novo Funcionário</h3>
      <button type="button" class="btn-fechar" onclick="fecharFolha()" aria-label="Fechar" style="background:none;border:none;font-size:18px;cursor:pointer">✕</button>
    </div>
    <form onsubmit="event.preventDefault();salvarNovoUsuarioForm()" style="display:flex;flex-direction:column;gap:12px">
      <div>
        <label for="novo-usr-nome" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Nome Completo</label>
        <input type="text" id="novo-usr-nome" name="name" autocomplete="name" enterkeyhint="next" class="campo-texto" placeholder="Ex: Lucas Mendes" style="width:100%;height:36px;font-size:13px" required>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <div>
          <label for="novo-usr-login" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Login ou E-mail</label>
          <input type="text" id="novo-usr-login" name="username" autocomplete="username" spellcheck="false" autocorrect="off" autocapitalize="none" enterkeyhint="next" class="campo-texto" placeholder="lucas@oficina.com.br" style="width:100%;height:36px;font-size:13px" required>
        </div>
        <div>
          <label for="novo-usr-role" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Perfil de Acesso (RBAC)</label>
          <select id="novo-usr-role" class="campo-select" style="width:100%;height:36px;font-size:13px" required>${_opcoesSelectPerfil('vendedor')}</select>
        </div>
      </div>
      <div>
        <label for="novo-usr-pass" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Senha Inicial Forte</label>
        <div style="display:flex;gap:6px">
          <input type="password" id="novo-usr-pass" name="new-password" autocomplete="new-password" minlength="12" maxlength="128" enterkeyhint="done" oninput="atualizarIndicadorSenhaUi(this.value, 'novo-usr-pass-meter')" class="campo-texto" placeholder="Mínimo 12 caracteres fortes" style="flex:1;height:36px;font-size:13px" required>
          <button type="button" class="btn btn-neutro btn-pequeno" onclick="toggleVisibilidadeSenha('novo-usr-pass', this)" aria-label="Mostrar senha" aria-pressed="false">Mostrar</button>
        </div>
        <div id="novo-usr-pass-meter" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div>
      </div>
      <label for="novo-usr-must-change" style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:#334155;cursor:pointer">
        <input type="checkbox" id="novo-usr-must-change" checked style="width:16px;height:16px">
        <span>Exigir que o funcionário defina sua própria senha no próximo login</span>
      </label>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
        <button type="button" class="btn btn-neutro" onclick="fecharFolha()">Cancelar</button>
        <button type="submit" id="btn-salvar-novo-usr" class="btn btn-primario" style="font-weight:700">Salvar Funcionário</button>
      </div>
    </form>
  </div>`;
  if (typeof abrirFolha === 'function') {
    abrirFolha(modalHtml);
    if (typeof atualizarIndicadorSenhaUi === 'function') atualizarIndicadorSenhaUi('', 'novo-usr-pass-meter');
  }
}

async function salvarNovoUsuarioForm() {
  const nome = document.getElementById('novo-usr-nome')?.value?.trim();
  const username = document.getElementById('novo-usr-login')?.value?.trim();
  const role = document.getElementById('novo-usr-role')?.value;
  const senha = document.getElementById('novo-usr-pass')?.value;
  const mustChangePassword = Boolean(document.getElementById('novo-usr-must-change')?.checked);
  const btn = document.getElementById('btn-salvar-novo-usr');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/usuarios', {
      method: 'POST',
      credentials: 'same-origin',
      headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, username, role, senha, mustChangePassword })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Erro ao criar funcionário.');
    if (typeof torrar === 'function') torrar(`Funcionário ${nome} cadastrado com sucesso!`, 'sucesso');
    if (typeof fecharFolha === 'function') fecharFolha();
    window.__PATIO_USUARIOS_CARREGANDO__ = false;
    window.__PATIO_USUARIOS_CACHE__ = null;
    if (typeof render === 'function') render();
  } catch (err) {
    alert(err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function abrirModalEditarUsuario(id) {
  const lista = Array.isArray(window.__PATIO_USUARIOS_CACHE__) ? window.__PATIO_USUARIOS_CACHE__ : [];
  const u = lista.find(item => item.id === id);
  if (!u) return;
  const modalHtml = `
  <div class="folha-card" style="max-width:520px;margin:20px auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #cbd5e1">
    <div class="entre" style="margin-bottom:14px;border-bottom:1px solid #e2e8f0;padding-bottom:10px">
      <h3 style="margin:0;font-size:17px;font-weight:700;color:#0f172a">✏️ Editar Usuário · ${esc(u.username)}</h3>
      <button type="button" class="btn-fechar" onclick="fecharFolha()" aria-label="Fechar" style="background:none;border:none;font-size:18px;cursor:pointer">✕</button>
    </div>
    <form onsubmit="event.preventDefault();salvarEdicaoUsuarioForm('${esc(u.id)}')" style="display:flex;flex-direction:column;gap:12px">
      <div>
        <label for="edit-usr-nome" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Nome Completo</label>
        <input type="text" id="edit-usr-nome" name="name" autocomplete="name" class="campo-texto" value="${esc(u.nome || u.name || '')}" style="width:100%;height:36px;font-size:13px" required>
      </div>
      <div>
        <label for="edit-usr-role" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Perfil de Acesso (RBAC)</label>
        <select id="edit-usr-role" class="campo-select" style="width:100%;height:36px;font-size:13px">${_opcoesSelectPerfil(u.role)}</select>
      </div>
      <div>
        <label for="edit-usr-pass" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Nova Senha (deixe em branco para manter a atual)</label>
        <div style="display:flex;gap:6px">
          <input type="password" id="edit-usr-pass" name="new-password" autocomplete="new-password" maxlength="128" oninput="atualizarIndicadorSenhaUi(this.value, 'edit-usr-pass-meter')" class="campo-texto" placeholder="Mínimo 12 caracteres se desejar redefinir" style="flex:1;height:36px;font-size:13px">
          <button type="button" class="btn btn-neutro btn-pequeno" onclick="toggleVisibilidadeSenha('edit-usr-pass', this)" aria-label="Mostrar senha" aria-pressed="false">Mostrar</button>
        </div>
        <div id="edit-usr-pass-meter" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div>
      </div>
      <label for="edit-usr-must-change" style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:#334155;cursor:pointer">
        <input type="checkbox" id="edit-usr-must-change" ${u.mustChangePassword ? 'checked' : ''} style="width:16px;height:16px">
        <span>Exigir troca de senha no próximo acesso</span>
      </label>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
        <button type="button" class="btn btn-neutro" onclick="fecharFolha()">Cancelar</button>
        <button type="submit" id="btn-salvar-edit-usr" class="btn btn-primario" style="font-weight:700">Salvar Alterações</button>
      </div>
    </form>
  </div>`;
  if (typeof abrirFolha === 'function') abrirFolha(modalHtml);
}

async function salvarEdicaoUsuarioForm(id) {
  const nome = document.getElementById('edit-usr-nome')?.value?.trim();
  const role = document.getElementById('edit-usr-role')?.value;
  const senha = document.getElementById('edit-usr-pass')?.value || '';
  const mustChangePassword = Boolean(document.getElementById('edit-usr-must-change')?.checked);
  const btn = document.getElementById('btn-salvar-edit-usr');
  if (btn) btn.disabled = true;
  try {
    const payload = { nome, role, mustChangePassword };
    if (senha) payload.senha = senha;
    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Erro ao atualizar usuário.');
    if (typeof torrar === 'function') torrar('Usuário atualizado com sucesso!', 'sucesso');
    if (typeof fecharFolha === 'function') fecharFolha();
    window.__PATIO_USUARIOS_CARREGANDO__ = false;
    window.__PATIO_USUARIOS_CACHE__ = null;
    if (typeof render === 'function') render();
  } catch (err) {
    alert(err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

const exportsUsuariosModals = {
  abrirModalNovoUsuario,
  salvarNovoUsuarioForm,
  abrirModalEditarUsuario,
  salvarEdicaoUsuarioForm
};
if (typeof window !== 'undefined') Object.assign(window, exportsUsuariosModals);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsUsuariosModals);
