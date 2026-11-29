/* =====================================================================
   PÁTIO CRM — RADAR OPERACIONAL DE BOXES E GARGALOS DE PÁTIO
   Submódulo extraído de js/modules/patio_render.js (< 350 linhas)
   ===================================================================== */

function radarGargalosPatioHtml() {
  const osLista = (typeof S !== 'undefined' && Array.isArray(S.os)) ? S.os : [];
  const boxes = (typeof S !== 'undefined' && Array.isArray(S.boxes)) ? S.boxes : [];
  const safeEsc = typeof esc === 'function' ? esc : (s => String(s || ''));

  const ocupadosSet = new Set();
  const bloqueadosPecaSet = new Set();

  osLista.forEach(o => {
    const bId = o.box || o.boxId;
    if (bId && o.st !== 'finalizada') {
      ocupadosSet.add(bId);
      if (o.etapaPatio === 'pausado_gargalo' || o.st === 'peca') {
        bloqueadosPecaSet.add(bId);
      }
    }
  });

  const totalBoxes = boxes.length;
  const bloqueadosPeca = bloqueadosPecaSet.size;
  const ocupadosExec = ocupadosSet.size - bloqueadosPeca;
  const livres = Math.max(0, totalBoxes - ocupadosSet.size);

  const osGargalos = osLista.filter(o => o.st !== 'finalizada' && (o.etapaPatio === 'pausado_gargalo' || o.st === 'peca'));
  const osProntasRetidas = osLista.filter(o => (o.etapaPatio === 'pronto_retirada' || o.st === 'finalizada') && o.statusLiberacaoPatio === 'retido_pendente');

  return `
  <div class="card card-p" style="margin-bottom:14px;background:var(--bg-subtle);border:1px solid var(--borda-suave);padding:12px 16px">
    <div class="entre" style="flex-wrap:wrap;gap:8px${(osGargalos.length > 0 || osProntasRetidas.length > 0) ? ';border-bottom:1px solid var(--borda-suave);padding-bottom:8px;margin-bottom:10px' : ''}">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-weight:700;font-size:13.5px;color:var(--aco-900)">Radar Operacional de Boxes & Gargalos de Pátio</span>
        ${(osGargalos.length === 0 && osProntasRetidas.length === 0) ? `<span class="mini" style="color:var(--verde-texto);font-weight:600">· Fluxo equilibrado</span>` : ''}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="selo selo-neutro" data-act="filtro-patio" data-filtro="todos" title="Exibir todas as OS">Total: ${totalBoxes} boxes</button>
        <span class="selo selo-bom">${livres} Livre(s)</span>
        <button type="button" class="selo selo-info" data-act="filtro-patio" data-filtro="executando" title="Filtrar veículos em execução">${ocupadosExec} Em Execução</button>
        <button type="button" class="selo ${bloqueadosPeca > 0 ? 'selo-perigo' : 'selo-neutro'}" data-act="filtro-patio" data-filtro="peca" title="Filtrar veículos parados por peça">${bloqueadosPeca} Bloqueado(s) Peça</button>
      </div>
    </div>
    ${(osGargalos.length > 0 || osProntasRetidas.length > 0) ? `
      <div class="grid-2" style="gap:10px">
        ${osGargalos.length > 0 ? `
          <div style="background:var(--tijolo-fraco);border:1px solid var(--tijolo-borda);border-radius:var(--raio-sm);padding:8px 12px">
            <div class="entre" style="margin-bottom:4px">
              <span style="font-weight:700;font-size:12px;color:var(--tijolo-texto)">Gargalos de Peça (${osGargalos.length})</span>
              <button type="button" class="btn-link" data-act="filtro-patio" data-filtro="peca" style="font-size:11.5px;color:var(--tijolo-texto)">Filtrar gargalos</button>
            </div>
            <div class="mini" style="color:var(--tijolo-texto);display:flex;gap:6px;flex-wrap:wrap">
              ${osGargalos.slice(0, 3).map(o => `<button type="button" class="btn-link" data-act="abrir-os" data-id="${safeEsc(o.id)}" style="color:var(--tijolo-texto);font-size:11.5px;padding:0">OS #${safeEsc(o.num || o.id)} (${safeEsc(o.motivoPausa || 'Aguardando Peças')})</button>`).join(' · ')}
              ${osGargalos.length > 3 ? `<span>e mais ${osGargalos.length - 3}...</span>` : ''}
            </div>
          </div>` : ''}
        ${osProntasRetidas.length > 0 ? `
          <div style="background:var(--sinal-fraco);border:1px solid var(--sinal-borda);border-radius:var(--raio-sm);padding:8px 12px">
            <div style="font-weight:700;font-size:12px;color:var(--sinal-texto);margin-bottom:4px">Mecânica Pronta / Retida no Financeiro (${osProntasRetidas.length})</div>
            <div class="mini" style="color:var(--sinal-texto);display:flex;gap:6px;flex-wrap:wrap">
              ${osProntasRetidas.slice(0, 3).map(o => `<button type="button" class="btn-link" data-act="abrir-os" data-id="${safeEsc(o.id)}" style="color:var(--sinal-texto);font-size:11.5px;padding:0">OS #${safeEsc(o.num || o.id)}</button>`).join(' · ')}
              ${osProntasRetidas.length > 3 ? `<span>e mais ${osProntasRetidas.length - 3}...</span>` : ''}
            </div>
          </div>` : ''}
      </div>` : ''}
  </div>`;
}

if (typeof window !== 'undefined') window.radarGargalosPatioHtml = radarGargalosPatioHtml;
if (typeof globalThis !== 'undefined') globalThis.radarGargalosPatioHtml = radarGargalosPatioHtml;
