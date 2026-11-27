/* PÁTIO CRM — ANALISTA FINANCEIRA: COMPONENTES & CARDS DE KPI (Caixa Diário, Forecast e DRE) */

function renderCardGestaoCaixaVeronica(caixaAberto, movimentosCaixa) {
  return `
    <div class="card card-p">
      <div class="entre" style="border-bottom:1px solid var(--aco-150);padding-bottom:10px;margin-bottom:14px;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-weight:700;font-size:16px;color:var(--aco-900);display:flex;align-items:center;gap:8px">
            💵 Gestão de Caixa Diário (Tesouraria & Turnos)
            <span class="selo ${caixaAberto ? 'selo-bom' : 'selo-neutro'}" style="font-size:11px">
              ${caixaAberto ? '● Caixa Aberto' : '○ Caixa Fechado'}
            </span>
          </div>
          <div class="mini">Abertura com saldo inicial, controle de entradas/saídas por forma de pagamento e conferência cega no fechamento.</div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${caixaAberto ? `
            <button class="btn btn-primario" onclick="abrirFolha(folhaLancamentoCaixaVeronica)" style="font-size:12.5px;font-weight:600">
              ➕ Lançar Movimentação
            </button>
            <button class="btn btn-perigo" onclick="abrirFolha(folhaFecharCaixaVeronica)" style="font-size:12.5px;font-weight:600">
              🔒 Fechar Caixa do Turno
            </button>
          ` : `
            <button class="btn btn-sucesso" onclick="abrirFolha(folhaAbrirCaixaVeronica)" style="font-size:13px;font-weight:700;padding:6px 16px">
              🔓 Abrir Caixa Diário Agora
            </button>
          `}
        </div>
      </div>

      ${caixaAberto ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:12px;margin-bottom:16px">
          <div style="background:var(--aco-50);border:1px solid var(--aco-200);border-radius:8px;padding:12px">
            <div class="mini" style="font-weight:600;color:var(--aco-600)">Operador / Turno</div>
            <div style="font-weight:700;font-size:15px;color:var(--aco-900)">${esc(caixaAberto.operador || 'Operador Principal')}</div>
            <div class="mini">Aberto em ${caixaAberto.dataAbertura ? dataBR(caixaAberto.dataAbertura.slice(0, 10)) : hoje()}</div>
          </div>
          <div style="background:var(--aco-50);border:1px solid var(--aco-200);border-radius:8px;padding:12px">
            <div class="mini" style="font-weight:600;color:var(--aco-600)">Saldo Inicial (Abertura)</div>
            <div style="font-weight:700;font-size:15px;color:var(--petroleo)" class="num">${brl(caixaAberto.saldoInicial || 0)}</div>
            <div class="mini">Fundo de troco inicial</div>
          </div>
          <div style="background:rgba(16, 185, 129, 0.05);border:1px solid rgba(16, 185, 129, 0.3);border-radius:8px;padding:12px">
            <div class="mini" style="font-weight:600;color:var(--verde)">Total de Entradas (+)</div>
            <div style="font-weight:700;font-size:15px;color:var(--verde)" class="num">+${brl(caixaAberto.totalEntradas || 0)}</div>
            <div class="mini">Receitas e suprimentos</div>
          </div>
          <div style="background:rgba(239, 68, 68, 0.05);border:1px solid rgba(239, 68, 68, 0.3);border-radius:8px;padding:12px">
            <div class="mini" style="font-weight:600;color:var(--tijolo)">Total de Saídas (−)</div>
            <div style="font-weight:700;font-size:15px;color:var(--tijolo)" class="num">-${brl(caixaAberto.totalSaidas || 0)}</div>
            <div class="mini">Despesas e sangrias</div>
          </div>
          <div style="background:rgba(37, 99, 235, 0.08);border:1px solid rgba(37, 99, 235, 0.3);border-radius:8px;padding:12px">
            <div class="mini" style="font-weight:600;color:var(--petroleo)">Saldo em Caixa Atual</div>
            <div style="font-weight:800;font-size:17px;color:#1d4ed8" class="num">${brl(caixaAberto.saldoAtual != null ? caixaAberto.saldoAtual : (typeof saldoCaixa === 'function' ? saldoCaixa() : 0))}</div>
            <div class="mini">Disponibilidade física/digital</div>
          </div>
        </div>
      ` : `
        <div style="background:var(--aco-50);border:1px dashed var(--aco-300);border-radius:8px;padding:24px;text-align:center;margin-bottom:14px">
          <div style="font-size:28px;margin-bottom:6px">🔒</div>
          <div style="font-weight:700;font-size:15px;color:var(--aco-800)">Nenhum Caixa Aberto no Momento</div>
          <div class="mini" style="max-width:460px;margin:4px auto 14px">Para registrar movimentações financeiras, recebimentos e despesas com conciliação por operador, abra o caixa informando o saldo inicial em dinheiro.</div>
          <button class="btn btn-sucesso" onclick="abrirFolha(folhaAbrirCaixaVeronica)">
            🔓 Abrir Caixa Diário Agora
          </button>
        </div>
      `}

      <!-- ÚLTIMOS LANÇAMENTOS DO CAIXA -->
      <div style="font-weight:700;font-size:13.5px;color:var(--aco-800);margin-bottom:8px">Últimas Movimentações Registradas:</div>
      <div class="tabela-responsiva">
        <table class="tabela">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Descrição</th>
              <th style="width:130px">Origem</th>
              <th>Forma Pgto</th>
              <th style="text-align:right">Valor</th>
              <th style="text-align:center">Data</th>
              <th style="text-align:center">Ação</th>
            </tr>
          </thead>
          <tbody>
            ${movimentosCaixa.length ? movimentosCaixa.map(m => {
              const isEnt = m.tipo === 'entrada' || m.tipo === 'receita' || m.tipo === 'suprimento';
              const isEstornado = Boolean(m.estornado);
              const isCompensatorio = Boolean(m.estornoDeId || m.subtipo === 'estorno');
              const podeEstornar = !isEstornado && !isCompensatorio;

              const rowStyle = isEstornado
                ? 'opacity:0.65;background:rgba(239, 68, 68, 0.04);'
                : isCompensatorio
                  ? 'background:rgba(245, 158, 11, 0.04);'
                  : '';

              return `
              <tr style="${rowStyle}">
                <td>
                  <span class="selo ${isEstornado ? 'selo-alerta' : isEnt ? 'selo-bom' : 'selo-alerta'}" style="font-size:10px">
                    ${isEstornado ? '⚠️ Estornado' : isEnt ? '▲ Entrada' : '▼ Saída'}
                  </span>
                </td>
                <td>
                  <div style="${isEstornado ? 'text-decoration:line-through;color:var(--aco-600)' : 'font-weight:700'}">
                    ${esc(m.desc || m.descricao || 'Movimentação')}
                  </div>
                  ${(m.osId || m.placa) ? `
                    <div style="display:flex;gap:4px;margin-top:2px;align-items:center;flex-wrap:wrap">
                      ${m.osId ? `<span class="selo" style="background:#e0e7ff;color:#3730a3;font-size:9.5px;padding:1px 5px">OS #${esc(m.osId)}</span>` : ''}
                      ${m.placa ? `<span class="selo mono" style="background:#fef3c7;color:#92400e;font-size:9.5px;padding:1px 5px">🚗 ${esc(m.placa)}</span>` : ''}
                    </div>
                  ` : ''}
                  <div class="mini">
                    ${(m.naturezaOperacao === 'sangria' || m.subtipo === 'sangria') ? `<span class="selo" style="background:#fee2e2;color:#991b1b;border:1px solid #fecaca;font-size:9.5px;padding:1px 5px;font-weight:700;margin-right:3px">🏦 Sangria</span>` : ''}
                    ${(m.naturezaOperacao === 'suprimento' || m.subtipo === 'suprimento') ? `<span class="selo" style="background:#e0e7ff;color:#3730a3;border:1px solid #c7d2fe;font-size:9.5px;padding:1px 5px;font-weight:700;margin-right:3px">🪙 Suprimento</span>` : ''}
                    ${esc(m.cat || m.categoria || 'Geral')}
                  </div>
                  ${isEstornado ? `
                    <div class="mini" style="color:var(--tijolo);font-weight:700;margin-top:2px">
                      ⚠️ ESTORNADO: ${esc(m.motivoEstorno || 'Estornado')}
                    </div>
                  ` : ''}
                  ${isCompensatorio ? `
                    <div class="mini" style="color:#d97706;font-weight:600;margin-top:2px">
                      ↩️ Compensatório de estorno
                    </div>
                  ` : ''}
                </td>
                <td>
                  ${m.origem === 'whatsapp' ? `
                    <div>
                      <span class="selo" style="background:#dcfce7;color:#166534;border:1px solid #bbf7d0;font-size:10px;font-weight:700">
                        📱 WhatsApp
                      </span>
                      ${m.autorNumero ? `
                        <div class="mini mono" style="font-size:9.5px;color:var(--aco-600);margin-top:1px">
                          ${esc(m.autorNumero)}
                        </div>
                      ` : ''}
                    </div>
                  ` : `
                    <div>
                      <span class="selo" style="background:var(--aco-100);color:var(--aco-700);font-size:10px">
                        💻 Web
                      </span>
                    </div>
                  `}
                </td>
                <td>
                  ${typeof renderBadgeMeioPagamento === 'function'
                    ? renderBadgeMeioPagamento(m.forma || m.formaPagamento)
                    : `<span class="mono">${esc((m.forma || m.formaPagamento || 'dinheiro').toUpperCase())}</span>`}
                </td>
                <td style="text-align:right;font-weight:700;color:${isEstornado ? 'var(--aco-500)' : isEnt ? 'var(--verde)' : 'var(--tijolo)'}" class="num">
                  <span style="${isEstornado ? 'text-decoration:line-through' : ''}">
                    ${isEnt ? '+' : '-'}${brl(m.valor)}
                  </span>
                </td>
                <td style="text-align:center" class="mono">${dataBR(m.data || hoje())}</td>
                <td style="text-align:center">
                  ${podeEstornar ? `
                    <button class="btn btn-secundario btn-pequeno"
                            onclick="solicitarEstornoMovimento('${m.id}')"
                            title="Estornar movimentação"
                            style="font-size:10.5px;padding:2px 8px;color:var(--tijolo);border-color:rgba(239, 68, 68, 0.4)">
                      ↩️ Estornar
                    </button>
                  ` : `
                    <span class="mini" style="color:var(--aco-400)">—</span>
                  `}
                </td>
              </tr>`;
            }).join('') : `
              <tr><td colspan="7" style="text-align:center;padding:16px;color:var(--aco-400)">Nenhuma movimentação lançada recentemente.</td></tr>
            `}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

if (typeof window !== 'undefined') {
  window.renderCardGestaoCaixaVeronica = renderCardGestaoCaixaVeronica;
}
if (typeof globalThis !== 'undefined') {
  globalThis.renderCardGestaoCaixaVeronica = renderCardGestaoCaixaVeronica;
}
