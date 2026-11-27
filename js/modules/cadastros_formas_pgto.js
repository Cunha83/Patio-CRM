/**
 * Módulo: cadastros_formas_pgto.js
 * Pátio-CRM — Gestão de Formas de Pagamento Aceitas (PDV, OS e Financeiro)
 * Arquitetura Modular (< 350 linhas).
 */

const FORMAS_PGTO_PADRAO = [
  { id: 'fp_dinheiro', nome: 'Dinheiro', tipo: 'dinheiro', prazoDias: 0, taxaPct: 0, ativo: true },
  { id: 'fp_pix', nome: 'Pix', tipo: 'pix', prazoDias: 0, taxaPct: 0, ativo: true },
  { id: 'fp_credito', nome: 'Cartão de Crédito', tipo: 'credito', prazoDias: 30, taxaPct: 2.99, ativo: true },
  { id: 'fp_debito', nome: 'Cartão de Débito', tipo: 'debito', prazoDias: 1, taxaPct: 1.49, ativo: true },
  { id: 'fp_boleto', nome: 'Boleto', tipo: 'boleto', prazoDias: 28, taxaPct: 0, ativo: true },
  { id: 'fp_transf', nome: 'Transferência', tipo: 'transferencia', prazoDias: 0, taxaPct: 0, ativo: true },
  { id: 'fp_faturado', nome: 'Faturado Frotas (28d)', tipo: 'prazo', prazoDias: 28, taxaPct: 0, ativo: true }
];

const TIPOS_FORMA_PGTO = [
  ['dinheiro', 'Dinheiro'],
  ['pix', 'Pix'],
  ['credito', 'Cartão de Crédito'],
  ['debito', 'Cartão de Débito'],
  ['boleto', 'Boleto Faturado'],
  ['transferencia', 'Transferência / TED'],
  ['prazo', 'Carteira / Frotista a Prazo']
];

function _escFp(v) {
  return typeof esc === 'function' ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[m]);
}

function _inferirTipoForma(nome) {
  const s = String(nome || '').toLowerCase();
  if (s.includes('pix')) return 'pix';
  if (s.includes('créd') || s.includes('cred')) return 'credito';
  if (s.includes('déb') || s.includes('deb')) return 'debito';
  if (s.includes('cart')) return 'credito';
  if (s.includes('boleto')) return 'boleto';
  if (s.includes('transf') || s.includes('ted') || s.includes('doc')) return 'transferencia';
  if (s.includes('fatur') || s.includes('prazo')) return 'prazo';
  return 'dinheiro';
}

function _normalizarItemForma(item, idx) {
  if (typeof item === 'string') {
    const nome = item.trim();
    if (!nome) return null;
    const tipo = _inferirTipoForma(nome);
    return { id: `fp_${idx + 1}`, nome, tipo, prazoDias: tipo === 'boleto' || tipo === 'prazo' ? 28 : 0, taxaPct: 0, ativo: true };
  }
  if (!item || typeof item !== 'object') return null;
  const nome = String(item.nome || item.label || '').trim();
  if (!nome) return null;
  return {
    id: item.id || `fp_${idx + 1}`,
    nome,
    tipo: item.tipo || _inferirTipoForma(nome),
    prazoDias: Math.max(0, Number(item.prazoDias || 0)),
    taxaPct: Math.max(0, Number(item.taxaPct || 0)),
    ativo: item.ativo !== false
  };
}

function obterFormasPagamentoCfg() {
  if (typeof S === 'undefined' || !S) return FORMAS_PGTO_PADRAO.map(x => ({ ...x }));
  S.cfg = S.cfg || {};
  if (!Array.isArray(S.cfg.formasPgto)) {
    S.cfg.formasPgto = FORMAS_PGTO_PADRAO.map(x => ({ ...x }));
    return S.cfg.formasPgto;
  }
  const norm = S.cfg.formasPgto.map((it, idx) => _normalizarItemForma(it, idx)).filter(Boolean);
  S.cfg.formasPgto = norm;
  return norm;
}

function renderOptionsFormasPgto(selecionada) {
  const ativas = obterFormasPagamentoCfg().filter(f => f.ativo !== false);
  const lista = ativas.length ? ativas : FORMAS_PGTO_PADRAO;
  const atual = String(selecionada || '');
  let html = lista.map(f => `<option value="${_escFp(f.nome)}" ${atual === f.nome ? 'selected' : ''}>${_escFp(f.nome)}</option>`).join('');
  if (atual && !lista.some(f => f.nome === atual)) {
    html = `<option value="${_escFp(atual)}" selected>${_escFp(atual)}</option>` + html;
  }
  return html;
}

function viewFormasPgto() {
  const lista = obterFormasPagamentoCfg();
  return `
  <div class="card card-p" style="max-width:920px;margin:0 auto">
    <div class="entre" style="margin-bottom:14px;border-bottom:1px solid var(--borda-suave);padding-bottom:12px;gap:10px;flex-wrap:wrap">
      <div>
        <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700">Formas de Pagamento Aceitas</h3>
        <div class="mini">Condições de recebimento exibidas no PDV (Nova Venda), Ordens de Serviço e Caixa.</div>
      </div>
      <button type="button" class="btn btn-neutro btn-pequeno" onclick="restaurarFormasPagamentoPadrao()">Restaurar Padrões</button>
    </div>

    <div class="tabela-responsiva" style="margin-bottom:16px">
      <table class="tabela-densa">
        <thead>
          <tr>
            <th>Nome Exibido</th>
            <th style="width:185px">Modalidade</th>
            <th style="width:105px">Prazo (Dias)</th>
            <th style="width:105px">Taxa (%)</th>
            <th style="width:95px;text-align:center">Status</th>
            <th style="width:155px;text-align:right">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${lista.length ? lista.map((f, i) => `
            <tr>
              <td><input type="text" class="campo-texto" value="${_escFp(f.nome)}" onchange="atualizarFormaPgtoCfg(${i},'nome',this.value)" style="width:100%"></td>
              <td>
                <select class="campo" onchange="atualizarFormaPgtoCfg(${i},'tipo',this.value)" style="width:100%">
                  ${TIPOS_FORMA_PGTO.map(([val, rot]) => `<option value="${val}" ${f.tipo === val ? 'selected' : ''}>${rot}</option>`).join('')}
                </select>
              </td>
              <td><input type="number" class="campo-texto" min="0" max="365" value="${Number(f.prazoDias || 0)}" onchange="atualizarFormaPgtoCfg(${i},'prazoDias',this.value)" style="width:100%"></td>
              <td><input type="number" class="campo-texto" min="0" max="99" step="0.01" value="${Number(f.taxaPct || 0)}" onchange="atualizarFormaPgtoCfg(${i},'taxaPct',this.value)" style="width:100%"></td>
              <td style="text-align:center"><span class="selo ${f.ativo !== false ? 'selo-bom' : 'selo-alerta'}">${f.ativo !== false ? 'Ativa' : 'Inativa'}</span></td>
              <td style="text-align:right;white-space:nowrap">
                <button type="button" class="btn btn-neutro btn-pequeno" onclick="alternarStatusFormaPgtoCfg(${i})">${f.ativo !== false ? 'Inativar' : 'Ativar'}</button>
                <button type="button" class="btn btn-neutro btn-pequeno" onclick="removerFormaPagamentoCfg(${i})" style="color:var(--tijolo-texto)">Excluir</button>
              </td>
            </tr>
          `).join('') : '<tr><td colspan="6" style="text-align:center;padding:18px;color:var(--texto-suave)">Nenhuma forma cadastrada. Adicione abaixo ou restaure o padrão.</td></tr>'}
        </tbody>
      </table>
    </div>

    <div style="background:var(--bg-subtle);border:1px solid var(--borda-suave);border-radius:var(--raio-sm);padding:12px;margin-bottom:14px">
      <div class="rotulo" style="margin-bottom:8px">Nova Forma de Pagamento</div>
      <div style="display:grid;grid-template-columns:2fr 1.5fr 1fr 1fr auto;gap:8px;align-items:end">
        <div><label class="mini">Descrição</label><input type="text" id="nova_forma_nome" class="campo-texto" placeholder="Ex: Cartão BNDES / Crediário 45d" style="width:100%"></div>
        <div><label class="mini">Modalidade</label>
          <select id="nova_forma_tipo" class="campo" style="width:100%">
            ${TIPOS_FORMA_PGTO.map(([val, rot]) => `<option value="${val}">${rot}</option>`).join('')}
          </select>
        </div>
        <div><label class="mini">Prazo (Dias)</label><input type="number" id="nova_forma_prazo" class="campo-texto" value="0" min="0" max="365" style="width:100%"></div>
        <div><label class="mini">Taxa (%)</label><input type="number" id="nova_forma_taxa" class="campo-texto" value="0" min="0" max="99" step="0.01" style="width:100%"></div>
        <button type="button" class="btn btn-secundario" onclick="adicionarFormaPagamentoCfg()">+ Adicionar</button>
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--borda-suave);padding-top:12px">
      <button type="button" class="btn btn-primario" onclick="salvarFormasPagamentoCfg()">Salvar Formas de Pagamento</button>
    </div>
  </div>`;
}

function adicionarFormaPagamentoCfg() {
  const nomeEl = typeof document !== 'undefined' ? document.getElementById('nova_forma_nome') : null;
  const tipoEl = typeof document !== 'undefined' ? document.getElementById('nova_forma_tipo') : null;
  const prazoEl = typeof document !== 'undefined' ? document.getElementById('nova_forma_prazo') : null;
  const taxaEl = typeof document !== 'undefined' ? document.getElementById('nova_forma_taxa') : null;
  const nome = String((nomeEl && nomeEl.value) || '').trim();
  if (!nome) {
    if (typeof torrar === 'function') torrar('Informe o nome da forma de pagamento.', 'erro');
    return;
  }
  const lista = obterFormasPagamentoCfg();
  if (lista.some(f => f.nome.toLowerCase() === nome.toLowerCase())) {
    if (typeof torrar === 'function') torrar('Já existe uma forma de pagamento com este nome.', 'alerta');
    return;
  }
  lista.push({
    id: `fp_${Date.now()}`,
    nome,
    tipo: (tipoEl && tipoEl.value) || _inferirTipoForma(nome),
    prazoDias: Math.max(0, Number(prazoEl && prazoEl.value) || 0),
    taxaPct: Math.max(0, Number(taxaEl && taxaEl.value) || 0),
    ativo: true
  });
  S.cfg.formasPgto = lista;
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
  if (typeof torrar === 'function') torrar(`Forma "${nome}" cadastrada!`, 'sucesso');
}

function atualizarFormaPgtoCfg(idx, campo, valor) {
  const lista = obterFormasPagamentoCfg();
  if (!lista[idx]) return;
  if (campo === 'prazoDias' || campo === 'taxaPct') {
    lista[idx][campo] = Math.max(0, Number(valor) || 0);
  } else {
    lista[idx][campo] = String(valor || '').trim();
  }
  S.cfg.formasPgto = lista;
}

function alternarStatusFormaPgtoCfg(idx) {
  const lista = obterFormasPagamentoCfg();
  if (!lista[idx]) return;
  lista[idx].ativo = lista[idx].ativo === false;
  S.cfg.formasPgto = lista;
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
}

function removerFormaPagamentoCfg(idx) {
  const lista = obterFormasPagamentoCfg();
  if (!lista[idx]) return;
  const removida = lista.splice(idx, 1)[0];
  S.cfg.formasPgto = lista;
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
  if (typeof torrar === 'function') torrar(`Forma "${removida.nome}" removida.`, 'neutro');
}

function restaurarFormasPagamentoPadrao() {
  if (typeof S === 'undefined' || !S) return;
  S.cfg = S.cfg || {};
  S.cfg.formasPgto = FORMAS_PGTO_PADRAO.map(x => ({ ...x }));
  if (typeof salvar === 'function') salvar();
  if (typeof render === 'function') render();
  if (typeof torrar === 'function') torrar('Formas de pagamento padrão restauradas!', 'sucesso');
}

function salvarFormasPagamentoCfg() {
  const lista = obterFormasPagamentoCfg().filter(f => f.nome);
  S.cfg.formasPgto = lista;
  if (typeof salvar === 'function') salvar();
  const ativas = lista.filter(f => f.ativo !== false);
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: 'Formas de Pagamento Salvas',
      status: 'sucesso',
      mensagem: `${lista.length} forma(s) salva(s) (${ativas.length} ativa(s) para seleção imediata em Vendas e OS).`,
      detalhes: ativas.map(f => `${f.nome} · ${f.prazoDias}d · Taxa ${Number(f.taxaPct || 0).toFixed(2)}%`)
    });
  }
  if (typeof torrar === 'function') torrar('Formas de pagamento salvas!', 'sucesso');
}

const exportsFormasPgto = {
  obterFormasPagamentoCfg, renderOptionsFormasPgto, viewFormasPgto,
  adicionarFormaPagamentoCfg, atualizarFormaPgtoCfg, alternarStatusFormaPgtoCfg,
  removerFormaPagamentoCfg, restaurarFormasPagamentoPadrao, salvarFormasPagamentoCfg
};
if (typeof window !== 'undefined') Object.assign(window, exportsFormasPgto);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsFormasPgto);
