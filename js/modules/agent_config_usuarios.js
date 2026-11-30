/* Submódulo de Listagem de Funcionários, RBAC e Trilha de Auditoria: agent_config_usuarios.js */
/* Pátio-CRM — Extraído de js/modules/agent_config.js (< 240 linhas) */

const ROLE_BADGES_MAP = {
  admin: { label: '👑 Gerente Geral', bg: '#dbeafe', color: '#1e40af' },
  tenant_admin: { label: '👑 Admin da Oficina', bg: '#dbeafe', color: '#1e40af' },
  gerente: { label: '🧭 Gerente Operacional', bg: '#e0e7ff', color: '#3730a3' },
  vendedor: { label: '💼 Consultor / Vendedor', bg: '#dcfce7', color: '#166534' },
  atendente: { label: '🎧 Atendente', bg: '#ecfdf5', color: '#065f46' },
  consultor: { label: '📋 Consultor Técnico', bg: '#d1fae5', color: '#065f46' },
  caixa: { label: '💳 Financeiro / Caixa', bg: '#fef3c7', color: '#92400e' },
  financeiro: { label: '💰 Financeiro', bg: '#fef3c7', color: '#92400e' },
  mecanico: { label: '🔧 Mecânico / Box', bg: '#fee2e2', color: '#991b1b' },
  estoquista: { label: '📦 Estoquista', bg: '#f3e8ff', color: '#6b21a8' },
  compras: { label: '🛒 Compras', bg: '#fce7f3', color: '#9d174d' }
};

function renderAbaUsuarios() {
  const usuariosCache = Array.isArray(window.__PATIO_USUARIOS_CACHE__) ? window.__PATIO_USUARIOS_CACHE__ : null;
  const erroAcesso = window.__PATIO_USUARIOS_ERRO__ || '';

  if (!window.__PATIO_USUARIOS_CARREGANDO__) {
    window.__PATIO_USUARIOS_CARREGANDO__ = true;
    fetch('/api/usuarios', {
      credentials: 'same-origin',
      headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao() : {}
    })
      .then(async r => ({ ok: r.ok, status: r.status, body: await r.json().catch(() => null) }))
      .then(({ ok, status, body }) => {
        window.__PATIO_USUARIOS_CARREGANDO__ = false;
        if (ok && body && Array.isArray(body.usuarios)) {
          window.__PATIO_USUARIOS_CACHE__ = body.usuarios;
          window.__PATIO_USUARIOS_ERRO__ = '';
          const container = document.getElementById('tabela-usuarios-tbody');
          if (container) container.innerHTML = renderLinhasUsuarios(body.usuarios);
        } else {
          window.__PATIO_USUARIOS_ERRO__ = status === 403
            ? 'Acesso restrito a administradores da oficina.'
            : (body?.error || 'Não foi possível carregar os usuários.');
          const container = document.getElementById('tabela-usuarios-tbody');
          if (container) container.innerHTML = renderLinhasUsuarios([]);
        }
      })
      .catch(() => { window.__PATIO_USUARIOS_CARREGANDO__ = false; });
  }

  if (!window.__PATIO_AUDITORIA_CARREGANDO__) {
    window.__PATIO_AUDITORIA_CARREGANDO__ = true;
    fetch('/api/auditoria', {
      credentials: 'same-origin',
      headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao() : {}
    })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        window.__PATIO_AUDITORIA_CARREGANDO__ = false;
        if (d && Array.isArray(d.auditoria)) {
          window.__PATIO_AUDITORIA_CACHE__ = d.auditoria;
          const audContainer = document.getElementById('tabela-auditoria-tbody');
          if (audContainer) audContainer.innerHTML = renderLinhasAuditoria(d.auditoria);
        }
      })
      .catch(() => { window.__PATIO_AUDITORIA_CARREGANDO__ = false; });
  }

  const auditLogs = window.__PATIO_AUDITORIA_CACHE__ || (Array.isArray(S.auditoria) ? S.auditoria : []);
  const usuarios = usuariosCache || [];

  return `
    <div style="display:flex;flex-direction:column;gap:18px">
      <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
        <div class="entre" style="margin-bottom:14px;gap:10px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700;color:#0f172a">👥 Usuários & Controle de Acesso por Perfil (RBAC)</h3>
            <div style="font-size:12.5px;color:#64748b">Funcionários reais da oficina cadastrados no SQLite com isolamento por tenant e política forte de senhas</div>
          </div>
          <button type="button" class="btn btn-primario" onclick="abrirModalNovoUsuario()" style="display:inline-flex;align-items:center;gap:6px;font-weight:700">
            ${ico('mais', 14)} <span>Novo Funcionário</span>
          </button>
        </div>
        ${erroAcesso ? `<div style="margin-bottom:12px;padding:10px 12px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12.5px;font-weight:600">${esc(erroAcesso)}</div>` : ''}
        <table class="tabela-densa">
          <thead>
            <tr>
              <th>Nome do Funcionário</th>
              <th>Login / E-mail</th>
              <th>Perfil de Acesso</th>
              <th>Status</th>
              <th style="text-align:center">Ações</th>
            </tr>
          </thead>
          <tbody id="tabela-usuarios-tbody">
            ${usuariosCache === null && !erroAcesso
              ? '<tr><td colspan="5" style="text-align:center;padding:16px;color:#64748b">Carregando usuários autenticados...</td></tr>'
              : renderLinhasUsuarios(usuarios)}
          </tbody>
        </table>
      </div>

      <div class="card" style="padding:20px;border:1px solid #cbd5e1;background:#ffffff;border-radius:10px">
        <div class="entre" style="margin-bottom:12px">
          <div>
            <h3 style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:#0f172a">🛡️ Trilha de Auditoria & Segurança Operacional</h3>
            <div style="font-size:12px;color:#64748b">Registro isolado por oficina de logins, bloqueios, alterações de senha e exclusões</div>
          </div>
          <button type="button" class="btn btn-neutro btn-pequeno" onclick="window.__PATIO_AUDITORIA_CARREGANDO__=false;render()">Atualizar Logs</button>
        </div>
        <table class="tabela-densa" style="font-size:12px">
          <thead>
            <tr style="background:#f8fafc">
              <th style="width:140px">Data/Hora</th>
              <th>Usuário</th>
              <th>Ação Executada</th>
              <th>Entidade</th>
              <th>Detalhes</th>
            </tr>
          </thead>
          <tbody id="tabela-auditoria-tbody">
            ${renderLinhasAuditoria(auditLogs)}
          </tbody>
        </table>
      </div>
    </div>`;
}

function renderLinhasUsuarios(lista) {
  if (!Array.isArray(lista) || lista.length === 0) {
    return '<tr><td colspan="5" style="text-align:center;padding:16px;color:#94a3b8">Nenhum usuário cadastrado para esta oficina.</td></tr>';
  }

  return lista.map(u => {
    const roleKey = u.role || 'vendedor';
    const badge = ROLE_BADGES_MAP[roleKey];
    const badgeHtml = badge
      ? `<span class="badge-vivid" style="background:${badge.bg};color:${badge.color}">${badge.label}</span>`
      : `<span class="badge-vivid">${esc(roleKey)}</span>`;
    const isAtivo = u.status === 'active' || u.ativo === true;
    const isLocked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date());
    const lockedTag = isLocked ? '<div style="font-size:10.5px;color:#b45309;font-weight:700;margin-top:2px">🔒 Bloqueado por tentativas</div>' : '';

    return `
    <tr>
      <td><b>${esc(u.nome || u.name || u.username)}</b>${u.mustChangePassword ? '<div style="font-size:10.5px;color:#2563eb;font-weight:600">Troca de senha pendente</div>' : ''}</td>
      <td>${esc(u.username || u.email || '—')}</td>
      <td>${badgeHtml}</td>
      <td>
        <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:${isAtivo ? 'var(--verde)' : '#ef4444'}">
          <span style="width:6px;height:6px;border-radius:50%;background:${isAtivo ? 'var(--verde)' : '#ef4444'}"></span>
          <span>${isAtivo ? 'Ativo' : 'Inativo'}</span>
        </span>
        ${lockedTag}
      </td>
      <td style="text-align:center;white-space:nowrap">
        <button type="button" class="btn btn-neutro btn-pequeno" onclick="abrirModalEditarUsuario('${esc(u.id)}')">Editar / Senha</button>
        ${isLocked ? `<button type="button" class="btn btn-secundario btn-pequeno" onclick="desbloquearUsuario('${esc(u.id)}')">Desbloquear</button>` : ''}
        <button type="button" class="btn btn-neutro btn-pequeno" onclick="alternarStatusUsuario('${esc(u.id)}', '${isAtivo ? 'inactive' : 'active'}')">
          ${isAtivo ? 'Desativar' : 'Ativar'}
        </button>
      </td>
    </tr>`;
  }).join('');
}

function renderLinhasAuditoria(logs) {
  if (!Array.isArray(logs) || logs.length === 0) {
    return '<tr><td colspan="5" style="text-align:center;padding:16px;color:#94a3b8">Nenhum evento registrado ainda.</td></tr>';
  }
  return logs.slice(0, 15).map(l => {
    const dataHora = (l.timestamp || l.data || '').replace('T', ' ').slice(0, 19) || '—';
    const detStr = typeof l.detalhes === 'object' ? JSON.stringify(l.detalhes) : (l.detalhes || l.obs || '—');
    return `
    <tr>
      <td style="font-family:monospace;font-size:11px;color:#64748b">${esc(dataHora)}</td>
      <td><b>${esc(l.usuario || l.actor_id || 'sistema')}</b></td>
      <td><span class="badge-vivid badge-sucesso" style="font-size:10.5px">${esc(l.acao || l.tipo || 'AÇÃO')}</span></td>
      <td>${esc(l.entidade || '—')}</td>
      <td style="font-size:11px;color:#475569;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(detStr)}">${esc(detStr)}</td>
    </tr>`;
  }).join('');
}

async function alternarStatusUsuario(id, novoStatus) {
  try {
    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: novoStatus })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Erro ao alterar status.');
    if (typeof torrar === 'function') torrar('Status do funcionário atualizado!', 'sucesso');
    window.__PATIO_USUARIOS_CARREGANDO__ = false;
    window.__PATIO_USUARIOS_CACHE__ = null;
    if (typeof render === 'function') render();
  } catch (err) {
    alert(err.message);
  }
}

async function desbloquearUsuario(id) {
  try {
    const res = await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unlock: true })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Erro ao desbloquear conta.');
    if (typeof torrar === 'function') torrar('Conta desbloqueada com sucesso!', 'sucesso');
    window.__PATIO_USUARIOS_CARREGANDO__ = false;
    window.__PATIO_USUARIOS_CACHE__ = null;
    if (typeof render === 'function') render();
  } catch (err) {
    alert(err.message);
  }
}

const exportsUsuariosUi = {
  renderAbaUsuarios,
  renderLinhasUsuarios,
  renderLinhasAuditoria,
  alternarStatusUsuario,
  desbloquearUsuario
};
if (typeof window !== 'undefined') Object.assign(window, exportsUsuariosUi);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsUsuariosUi);
