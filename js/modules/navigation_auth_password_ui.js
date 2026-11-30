/* Submódulo de Troca/Recuperação de Senha e Indicador de Força: navigation_auth_password_ui.js */
/* Pátio-CRM — UI acessível e segura conforme padrões OWASP / Modern Web (< 220 linhas) */

function toggleVisibilidadeSenha(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const mostrar = input.type === 'password';
  input.type = mostrar ? 'text' : 'password';
  if (btnEl) {
    btnEl.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
    btnEl.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
    btnEl.textContent = mostrar ? 'Ocultar' : 'Mostrar';
  }
}

function avaliarForcaSenha(senha) {
  const s = String(senha || '');
  const criterios = [
    { id: 'len', label: 'Mínimo 12 caracteres', ok: s.length >= 12 && s.length <= 128 },
    { id: 'upper', label: 'Letra maiúscula (A-Z)', ok: /[A-Z]/.test(s) },
    { id: 'lower', label: 'Letra minúscula (a-z)', ok: /[a-z]/.test(s) },
    { id: 'num', label: 'Número (0-9)', ok: /[0-9]/.test(s) },
    { id: 'spec', label: 'Caractere especial (!@#$...)', ok: /[^A-Za-z0-9]/.test(s) }
  ];
  return {
    ok: criterios.every(c => c.ok),
    criterios
  };
}

function atualizarIndicadorSenhaUi(senha, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const { criterios } = avaliarForcaSenha(senha);
  el.innerHTML = criterios.map(c =>
    `<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 7px;border-radius:999px;background:${c.ok ? '#dcfce7' : '#f1f5f9'};color:${c.ok ? '#166534' : '#475569'};font-weight:600">${c.ok ? '✔' : '○'} ${esc(c.label)}</span>`
  ).join('');
}

function abrirModalAlterarSenha({ obrigatoria = false } = {}) {
  const modalHtml = `
  <div class="folha-card" style="max-width:480px;margin:20px auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #cbd5e1;box-shadow:0 20px 25px -5px rgba(0,0,0,0.12)">
    <div class="entre" style="margin-bottom:14px;border-bottom:1px solid #e2e8f0;padding-bottom:10px">
      <h3 style="margin:0;font-size:17px;font-weight:700;color:#0f172a">
        ${obrigatoria ? '🔒 Troca de Senha Obrigatória' : '🔑 Alterar Minha Senha'}
      </h3>
      ${obrigatoria ? '' : '<button type="button" class="btn-fechar" onclick="fecharFolha()" aria-label="Fechar" style="background:none;border:none;font-size:18px;cursor:pointer">✕</button>'}
    </div>
    ${obrigatoria ? '<div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;padding:10px 12px;border-radius:8px;font-size:12.5px;margin-bottom:12px">Por segurança, defina uma nova senha forte pessoal antes de continuar utilizando o sistema.</div>' : ''}
    <form id="form-alterar-senha" onsubmit="event.preventDefault();submeterAlterarSenhaForm(${obrigatoria ? 'true' : 'false'})" style="display:flex;flex-direction:column;gap:12px">
      <div id="alterar-senha-erro" role="alert" style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:8px 12px;border-radius:6px;font-size:12.5px;font-weight:600"></div>
      <div>
        <label for="chg-pass-current" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Senha Atual</label>
        <div style="display:flex;gap:6px">
          <input type="password" id="chg-pass-current" name="current-password" autocomplete="current-password" enterkeyhint="next" class="campo-texto" style="flex:1;height:38px;font-size:13px" required>
          <button type="button" class="btn btn-neutro btn-pequeno" onclick="toggleVisibilidadeSenha('chg-pass-current', this)" aria-label="Mostrar senha" aria-pressed="false">Mostrar</button>
        </div>
      </div>
      <div>
        <label for="chg-pass-new" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Nova Senha Forte</label>
        <div style="display:flex;gap:6px">
          <input type="password" id="chg-pass-new" name="new-password" autocomplete="new-password" minlength="12" maxlength="128" enterkeyhint="done" oninput="atualizarIndicadorSenhaUi(this.value, 'chg-pass-meter')" class="campo-texto" style="flex:1;height:38px;font-size:13px" required>
          <button type="button" class="btn btn-neutro btn-pequeno" onclick="toggleVisibilidadeSenha('chg-pass-new', this)" aria-label="Mostrar senha" aria-pressed="false">Mostrar</button>
        </div>
        <div id="chg-pass-meter" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"></div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
        ${obrigatoria
          ? '<button type="button" class="btn btn-neutro" onclick="fecharFolha();fazerLogout()">Sair</button>'
          : '<button type="button" class="btn btn-neutro" onclick="fecharFolha()">Cancelar</button>'}
        <button type="submit" id="btn-submit-alterar-senha" class="btn btn-primario" style="font-weight:700">Atualizar Senha</button>
      </div>
    </form>
  </div>`;

  if (typeof abrirFolha === 'function') {
    abrirFolha(modalHtml);
    atualizarIndicadorSenhaUi('', 'chg-pass-meter');
  }
}

async function submeterAlterarSenhaForm(obrigatoria) {
  const currentPassword = document.getElementById('chg-pass-current')?.value || '';
  const newPassword = document.getElementById('chg-pass-new')?.value || '';
  const alerta = document.getElementById('alterar-senha-erro');
  const btn = document.getElementById('btn-submit-alterar-senha');
  if (alerta) alerta.style.display = 'none';
  if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }

  try {
    const headers = typeof obterHeadersRequisicao === 'function'
      ? obterHeadersRequisicao({ 'Content-Type': 'application/json' })
      : { 'Content-Type': 'application/json' };
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || data.message || 'Não foi possível alterar a senha.');
    }
    if (data.token && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('patio_auth_token', data.token);
    }
    if (S && S.user) S.user.mustChangePassword = false;
    if (typeof fecharFolha === 'function') fecharFolha();
    if (typeof torrar === 'function') torrar('Senha atualizada com segurança!', 'sucesso');
    if (obrigatoria && typeof render === 'function') render();
  } catch (err) {
    if (alerta) {
      alerta.textContent = err.message;
      alerta.style.display = 'block';
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Atualizar Senha'; }
  }
}

function abrirModalRecuperarSenha() {
  const html = `
  <div class="folha-card" style="max-width:460px;margin:20px auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #cbd5e1;box-shadow:0 20px 25px -5px rgba(0,0,0,0.12)">
    <div class="entre" style="margin-bottom:14px;border-bottom:1px solid #e2e8f0;padding-bottom:10px">
      <h3 style="margin:0;font-size:17px;font-weight:700;color:#0f172a">🔐 Recuperação de Senha</h3>
      <button type="button" class="btn-fechar" onclick="fecharFolha()" aria-label="Fechar" style="background:none;border:none;font-size:18px;cursor:pointer">✕</button>
    </div>
    <form id="form-recuperar-senha" onsubmit="event.preventDefault();submeterRecuperarSenhaForm()" style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px">
      <div id="rec-senha-feedback" role="status" style="display:none;padding:9px 12px;border-radius:6px;font-size:12.5px"></div>
      <div>
        <label for="rec-campo-identificador" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">E-mail ou Usuário</label>
        <input type="text" id="rec-campo-identificador" name="username" autocomplete="username" spellcheck="false" autocorrect="off" autocapitalize="none" enterkeyhint="done" class="campo-texto" style="width:100%;height:38px;font-size:13px" required>
      </div>
      <button type="submit" id="btn-rec-solicitar" class="btn btn-primario" style="font-weight:700">Enviar Instruções de Recuperação</button>
    </form>
    <div style="border-top:1px solid #e2e8f0;padding-top:14px">
      <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:8px">Já possui o código de redefinição?</div>
      <form id="form-reset-token" onsubmit="event.preventDefault();submeterResetarSenhaTokenForm()" style="display:flex;flex-direction:column;gap:10px">
        <div>
          <label for="rec-campo-token" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Código / Token recebido</label>
          <input type="text" id="rec-campo-token" name="token" autocomplete="one-time-code" spellcheck="false" class="campo-texto" style="width:100%;height:36px;font-size:12.5px" required>
        </div>
        <div>
          <label for="rec-campo-nova-senha" style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px">Nova Senha Forte (mín. 12 caracteres)</label>
          <div style="display:flex;gap:6px">
            <input type="password" id="rec-campo-nova-senha" name="new-password" autocomplete="new-password" minlength="12" maxlength="128" oninput="atualizarIndicadorSenhaUi(this.value, 'rec-pass-meter')" class="campo-texto" style="flex:1;height:36px;font-size:13px" required>
            <button type="button" class="btn btn-neutro btn-pequeno" onclick="toggleVisibilidadeSenha('rec-campo-nova-senha', this)" aria-label="Mostrar senha" aria-pressed="false">Mostrar</button>
          </div>
          <div id="rec-pass-meter" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div>
        </div>
        <button type="submit" id="btn-rec-confirmar" class="btn btn-secundario" style="font-weight:700">Redefinir Senha</button>
      </form>
    </div>
  </div>`;
  if (typeof abrirFolha === 'function') abrirFolha(html);
}

async function submeterRecuperarSenhaForm() {
  const identifier = document.getElementById('rec-campo-identificador')?.value?.trim() || '';
  const fb = document.getElementById('rec-senha-feedback');
  const btn = document.getElementById('btn-rec-solicitar');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/auth/recuperar-senha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username: identifier })
    });
    const data = await res.json();
    if (fb) {
      fb.style.display = 'block';
      fb.style.background = res.ok && data.success ? '#eff6ff' : '#fffbeb';
      fb.style.border = res.ok && data.success ? '1px solid #bfdbfe' : '1px solid #fde68a';
      fb.style.color = res.ok && data.success ? '#1e40af' : '#92400e';
      fb.textContent = data.message || data.error || 'Solicitação processada.';
    }
  } catch (err) {
    if (fb) {
      fb.style.display = 'block';
      fb.style.background = '#fef2f2';
      fb.style.border = '1px solid #fecaca';
      fb.style.color = '#991b1b';
      fb.textContent = err.message;
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function submeterResetarSenhaTokenForm() {
  const token = document.getElementById('rec-campo-token')?.value?.trim() || '';
  const newPassword = document.getElementById('rec-campo-nova-senha')?.value || '';
  const fb = document.getElementById('rec-senha-feedback');
  const btn = document.getElementById('btn-rec-confirmar');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/auth/resetar-senha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ token, newPassword })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Falha ao redefinir senha.');
    if (typeof fecharFolha === 'function') fecharFolha();
    if (typeof torrar === 'function') torrar('Senha redefinida! Faça login com a nova senha.', 'sucesso');
  } catch (err) {
    if (fb) {
      fb.style.display = 'block';
      fb.style.background = '#fef2f2';
      fb.style.border = '1px solid #fecaca';
      fb.style.color = '#991b1b';
      fb.textContent = err.message;
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

const exportsPasswordUi = {
  toggleVisibilidadeSenha,
  avaliarForcaSenha,
  atualizarIndicadorSenhaUi,
  abrirModalAlterarSenha,
  submeterAlterarSenhaForm,
  abrirModalRecuperarSenha,
  submeterRecuperarSenhaForm,
  submeterResetarSenhaTokenForm
};
if (typeof window !== 'undefined') Object.assign(window, exportsPasswordUi);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsPasswordUi);
