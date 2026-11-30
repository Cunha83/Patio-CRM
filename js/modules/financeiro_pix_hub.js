/* =====================================================================
   PÁTIO CRM — HUB DE RECEBIMENTOS: PIX, BOLETOS, CARTÃO & RÉGUA
===================================================================== */

function blocoHubRecebimentos() {
  const subAba = S.ui.subAbaHubRec || 'pix';
  const cfg = S.cfg || {};
  const pixCfg = (cfg.pix && typeof cfg.pix === 'object') ? cfg.pix : {
    contaDestino: '', chavePix: cfg.chavePix || '', tipoChave: 'cnpj',
    multaPercent: 2.00, jurosPercent: 1.00, diasCarencia: 1
  };
  const webhookAtivo = Boolean(cfg.webhookUrl && (pixCfg.chavePix || cfg.chavePix));
  const transacoes = Array.isArray(S.pix_transacoes) ? S.pix_transacoes : [];
  const contasCaixa = Array.isArray(S.contasCaixa) ? S.contasCaixa : [];

  return `
  <!-- FRENTE 4: SUB-ABAS DO HUB DE RECEBIMENTOS -->
  <div class="folder-tabs" style="margin-bottom:14px">
    <button class="folder-tab ${subAba === 'pix' ? 'ativo' : ''}" onclick="S.ui.subAbaHubRec='pix';render()"><span style="font-weight:700">⚡ PIX INSTANTÂNEO</span></button>
    <button class="folder-tab ${subAba === 'pix_cfg' ? 'ativo' : ''}" onclick="S.ui.subAbaHubRec='pix_cfg';render()"><span>⚙️ CONFIGURAÇÕES PIX</span></button>
    <button class="folder-tab ${subAba === 'boletos' ? 'ativo' : ''}" onclick="S.ui.subAbaHubRec='boletos';render()"><span>📄 BOLETOS BANCÁRIOS</span></button>
    <button class="folder-tab ${subAba === 'cartao' ? 'ativo' : ''}" onclick="S.ui.subAbaHubRec='cartao';render()"><span>💳 CARTÃO DE CRÉDITO</span></button>
    <button class="folder-tab ${subAba === 'regua' ? 'ativo' : ''}" onclick="S.ui.subAbaHubRec='regua';render()"><span>📲 RÉGUA DE COBRANÇA WHATSAPP</span></button>
  </div>

  ${subAba === 'pix' ? `
    <!-- TELA 1: PIX INSTANTÂNEO -->
    <div style="background:linear-gradient(135deg, #0f766e 0%, #115e59 100%);color:#fff;padding:20px;border-radius:10px;margin-bottom:16px;box-shadow:0 4px 12px rgba(15,118,110,0.2)">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
        <div>
          <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,0.15);padding:4px 10px;border-radius:20px;font-size:12px;font-weight:700;margin-bottom:8px">⚡ LIQUIDAÇÃO EM SEGUNDOS</div>
          <h2 style="margin:0 0 6px 0;font-size:20px;font-weight:800">Recebimento Pix com Conciliação Automática</h2>
          <p style="margin:0;font-size:13.5px;opacity:0.9">Gere QR Codes dinâmicos com identificador de OS/Venda. O Pátio baixa automaticamente as contas a receber assim que o cliente paga.</p>
        </div>
        <button class="btn" onclick="abrirModalGeradorPixRapido()" style="background:#ffffff;color:#0f766e;font-weight:800;padding:10px 18px;border-radius:8px;border:none;box-shadow:0 2px 6px rgba(0,0,0,0.15);cursor:pointer">+ Cobrar via Pix Agora</button>
      </div>
    </div>

    <!-- Tabela de Cobranças Pix Recentes -->
    <div class="card" style="padding:0;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 1px 3px rgba(0,0,0,0.05)">
      <div style="padding:14px 18px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:0;font-size:14px;font-weight:700;color:#0f172a">Últimos Recebimentos & QR Codes Gerados</h3>
        <span class="selo ${webhookAtivo ? 'selo-bom' : 'selo-alerta'}" style="font-size:11px">${webhookAtivo ? 'Webhook Configurado' : 'Webhook Pendente'}</span>
      </div>
      <div class="tabela-responsiva">
        <table class="tabela-densa">
          <thead>
            <tr>
              <th style="width:110px">ID / Transação</th>
              <th>Cliente / Devedor</th>
              <th style="width:110px;text-align:center">Venda / OS</th>
              <th style="width:130px">Data / Hora</th>
              <th style="width:130px;text-align:right">Valor</th>
              <th style="width:120px;text-align:center">Status</th>
              <th style="width:140px;text-align:center">Ações</th>
            </tr>
          </thead>
          <tbody>
            ${transacoes.length ? transacoes.map(t => {
              const pago = String(t.status || '').toUpperCase() === 'PAGO';
              return `<tr>
                <td class="mono"><b>#${esc(t.txid || t.id || '')}</b></td>
                <td><b>${esc(t.cliente || 'Cliente não informado')}</b></td>
                <td style="text-align:center"><span class="mono" style="font-weight:700;color:#2563eb">${t.osId ? '#' + esc(t.osId) : '—'}</span></td>
                <td>${esc(String(t.pagoEm || t.criadoEm || '').slice(0, 16).replace('T', ' '))}</td>
                <td style="text-align:right;font-weight:700;color:#0f172a" class="mono">${brl(t.valor || 0)}</td>
                <td style="text-align:center"><span class="badge-vivid ${pago ? 'badge-sucesso' : 'badge-alerta'}">${pago ? 'Recebido' : 'Aguardando'}</span></td>
                <td style="text-align:center"><button type="button" class="btn btn-neutro" onclick="executarAcaoHubRecebimentos('comprovante')" style="padding:4px 8px;font-size:11px">Comprovante</button></td>
              </tr>`;
            }).join('') : `<tr><td colspan="7" style="text-align:center;padding:28px;color:#64748b">Nenhuma cobrança Pix gerada nesta oficina. Use <b>+ Cobrar via Pix Agora</b> para iniciar.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  ` : (subAba === 'pix_cfg' ? `
    <!-- TELA 2: CONFIGURAÇÕES PIX COM CONTA DESTINO E JUROS/MULTA -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(360px, 1fr));gap:16px">
      <!-- Card Formulário Conta Bancária Destino -->
      <div class="card" style="border:1px solid #cbd5e1;padding:20px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
          <div style="font-size:22px">🏦</div>
          <div><h3 style="margin:0;font-size:15px;font-weight:700;color:#0f172a">Conta Bancária (Destino)</h3><div style="font-size:12px;color:#64748b">Conta caixa onde os recebimentos Pix serão creditados</div></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Conta Caixa Vinculada:</label>
            <select id="pix_conta_destino" class="campo" style="width:100%;height:38px;font-size:13px;font-weight:600">
              ${contasCaixa.length ? contasCaixa.map(c => `<option value="${esc(c.id || c.nome)}" ${pixCfg.contaDestino === (c.id || c.nome) ? 'selected' : ''}>${esc(c.nome)}${c.cc ? ' — ' + esc(c.cc) : ''}</option>`).join('') : '<option value="">Nenhuma conta cadastrada — cadastre em Configurações > Contas Caixa</option>'}
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Tipo de Chave Pix:</label>
            <select id="pix_tipo_chave" class="campo" style="width:100%;height:38px;font-size:13px">
              <option value="cnpj" ${(pixCfg.tipoChave || 'cnpj') === 'cnpj' ? 'selected' : ''}>CNPJ da Empresa</option>
              <option value="celular" ${pixCfg.tipoChave === 'celular' ? 'selected' : ''}>Celular / WhatsApp</option>
              <option value="email" ${pixCfg.tipoChave === 'email' ? 'selected' : ''}>E-mail Comercial</option>
              <option value="evp" ${pixCfg.tipoChave === 'evp' ? 'selected' : ''}>Chave Aleatória (EVP)</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Chave Pix Cadastrada no Banco:</label>
            <input type="text" id="pix_chave" class="campo-texto" value="${esc(pixCfg.chavePix || '')}" placeholder="Informe a chave Pix da oficina" style="width:100%;height:38px;font-size:13px;font-weight:700">
          </div>
        </div>
      </div>

      <!-- Card Juros e Multa para Cobranças Vencidas -->
      <div class="card" style="border:1px solid #cbd5e1;padding:20px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
          <div style="font-size:22px">⚖️</div>
          <div><h3 style="margin:0;font-size:15px;font-weight:700;color:#0f172a">Juros e Multa por Atraso</h3><div style="font-size:12px;color:#64748b">Cálculo automático de encargos nos QR Codes de cobranças vencidas</div></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Percentual da Multa (%):</label>
            <div style="display:flex;align-items:center;gap:8px">
              <input type="number" id="pix_multa" class="campo-texto" step="0.01" min="0" max="10" value="${pixCfg.multaPercent || 2.00}" style="width:120px;height:38px;font-size:14px;font-weight:700">
              <span style="font-size:12.5px;color:#64748b">% aplicada uma única vez no primeiro dia após o vencimento</span>
            </div>
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Percentual de Juros (% ao mês):</label>
            <div style="display:flex;align-items:center;gap:8px">
              <input type="number" id="pix_juros" class="campo-texto" step="0.01" min="0" max="15" value="${pixCfg.jurosPercent || 1.00}" style="width:120px;height:38px;font-size:14px;font-weight:700">
              <span style="font-size:12.5px;color:#64748b">% proporcional calculada por dia de atraso (pro-rata die)</span>
            </div>
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Dias de Carência / Tolerância:</label>
            <input type="number" id="pix_carencia" class="campo-texto" min="0" max="10" value="${pixCfg.diasCarencia || 1}" style="width:120px;height:38px;font-size:13px">
            <span style="font-size:11.5px;color:#64748b;display:block;margin-top:2px">Dias sem cobrança de juros após o vencimento</span>
          </div>
          <div style="margin-top:8px">
            <button class="btn btn-primario" onclick="salvarConfiguracaoPix()" style="font-weight:700;padding:10px 18px">Salvar Parâmetros Pix</button>
          </div>
        </div>
      </div>
    </div>
  ` : (subAba === 'boletos' ? `
    <!-- TELA 3: BOLETOS BANCÁRIOS (BOLETO FÁCIL VS BOLETO DO BANCO) -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:16px;margin-bottom:16px">
      <!-- Modalidade 1: Boleto Fácil -->
      <div class="card" style="border:2px solid #2563eb;padding:20px;border-radius:10px;background:#f8fafc">
        <div style="display:inline-block;padding:2px 8px;background:#dbeafe;color:#1e40af;font-size:11px;font-weight:800;border-radius:4px;margin-bottom:8px">SEM BUROCRACIA BANCÁRIA</div>
        <h3 style="margin:0 0 8px 0;font-size:17px;font-weight:700;color:#0f172a">Boleto Fácil Integrado</h3>
        <p style="font-size:13px;color:#64748b;line-height:1.5;margin:0 0 14px 0">Emita boletos na hora sem precisar de arquivo de remessa/retorno nem convênio homologado com o gerente do banco. Você só paga taxa se o cliente pagar o boleto.</p>
        <ul style="font-size:12.5px;color:#334155;margin:0 0 16px 0;padding-left:18px">
          <li>Taxa fixa de R$ 2,49 apenas por boleto liquidado</li>
          <li>Liquidação automática em D+1 na sua conta bancária</li>
          <li>Segunda via automática enviada por WhatsApp</li>
        </ul>
        <button type="button" class="btn btn-primario" onclick="executarAcaoHubRecebimentos('boleto_facil')" style="width:100%;font-weight:700">Ativar Emissão Rápida</button>
      </div>

      <!-- Modalidade 2: Boleto do Banco Tradicional -->
      <div class="card" style="border:1px solid #cbd5e1;padding:20px;border-radius:10px">
        <div style="display:inline-block;padding:2px 8px;background:#f1f5f9;color:#475569;font-size:11px;font-weight:800;border-radius:4px;margin-bottom:8px">CONVÊNIO HOMOLOGADO</div>
        <h3 style="margin:0 0 8px 0;font-size:17px;font-weight:700;color:#0f172a">Boleto do Banco (CNAB 240/400)</h3>
        <p style="font-size:13px;color:#64748b;line-height:1.5;margin:0 0 14px 0">Utilize o convênio direto de cobrança da sua conta corrente bancária (Itaú, Bradesco, Santander, Sicoob, Banco do Brasil) com envio e leitura de arquivos de remessa e retorno.</p>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-secundario" onclick="executarAcaoHubRecebimentos('cnab_remessa')" style="flex:1;font-size:12px">Gerar Remessa CNAB</button>
          <button type="button" class="btn btn-neutro" onclick="executarAcaoHubRecebimentos('cnab_retorno')" style="flex:1;font-size:12px">Ler Retorno</button>
        </div>
      </div>
    </div>
  ` : (subAba === 'cartao' ? `
    <!-- TELA 4: CARTÃO DE CRÉDITO -->
    <div class="card" style="padding:20px;border:1px solid #cbd5e1">
      <h3 style="margin:0 0 8px 0;font-size:16px;font-weight:700;color:#0f172a">Cobrança por Cartão & Link de Pagamento</h3>
      <p style="margin:0 0 16px 0;font-size:13px;color:#64748b">Envie links de pagamento por WhatsApp para o transportador pagar a manutenção com cartão de crédito em até 12x.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(260px, 1fr));gap:14px">
        <div style="background:#f8fafc;padding:14px;border-radius:8px;border:1px solid #e2e8f0"><div style="font-weight:700;font-size:13.5px;color:#0f172a">Link de Pagamento Online</div><div style="font-size:12px;color:#64748b;margin:4px 0 10px 0">Seguro, com antifraude e aprovação em tempo real</div><button type="button" class="btn btn-primario" onclick="executarAcaoHubRecebimentos('link_pgto')" style="font-size:12px">Gerar Link de Venda</button></div>
        <div style="background:#f8fafc;padding:14px;border-radius:8px;border:1px solid #e2e8f0"><div style="font-weight:700;font-size:13.5px;color:#0f172a">Maquininhas TEF / Balcão</div><div style="font-size:12px;color:#64748b;margin:4px 0 10px 0">Integração direta com o caixa do Pátio</div><button type="button" class="btn btn-secundario" onclick="executarAcaoHubRecebimentos('tef')" style="font-size:12px">Testar Terminal</button></div>
      </div>
    </div>
  ` : `
    <!-- TELA 5: RÉGUA DE COBRANÇA WHATSAPP -->
    <div class="card" style="padding:20px;border:1px solid #cbd5e1">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
        <div>
          <h3 style="margin:0 0 4px 0;font-size:16px;font-weight:700;color:#0f172a">Régua de Cobrança Automática via WhatsApp</h3>
          <div style="font-size:13px;color:#64748b">Disparo inteligente de lembretes antes, no dia e após o vencimento com link Pix e cálculo de juros</div>
        </div>
        <button class="btn btn-primario" onclick="executarReguaCobrancaAgora()" style="font-weight:700">⚡ Disparar Régua do Dia Agora</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${[
          ['⏳', 'Lembrete Preventivo (3 dias antes do vencimento)', 'Mensagem cordial com a chave Pix e cópia do boleto'],
          ['📅', 'Aviso no Dia do Vencimento', 'Lembrete pontual para evitar cobrança de juros e multas'],
          ['⚠️', 'Cobrança de Atraso (+1 e +5 dias vencido)', 'Recálculo automático com acréscimo de multa e juros ao mês']
        ].map(([ic, t, d]) => `<div style="display:flex;align-items:center;gap:12px;padding:12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0"><span style="font-size:20px">${ic}</span><div style="flex:1"><div style="font-weight:700;font-size:13px;color:#0f172a">${t}</div><div style="font-size:12px;color:#64748b">${d}</div></div><span class="badge-vivid badge-sucesso">Ativo</span></div>`).join('')}
      </div>
    </div>
  `)))}
  `;
}

function abrirModalGeradorPixRapido() {
  if (typeof abrirModalGenerico !== 'function') return;
  abrirModalGenerico(`<div style="padding:20px;max-width:440px;width:100%;background:#ffffff;border-radius:10px">
    <h3 style="margin:0 0 12px 0;font-size:16px;font-weight:700;color:#0f172a">Gerar Cobrança Pix</h3>
    <div style="display:flex;flex-direction:column;gap:12px">
      <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Cliente / Razão Social:</label><input type="text" id="pix_rapido_cliente" class="campo-texto" placeholder="Razão social ou nome" style="width:100%;height:36px;font-size:13px"></div>
      <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Telefone / WhatsApp do Cliente:</label><input type="text" id="pix_rapido_fone" class="campo-texto" placeholder="(00) 00000-0000" style="width:100%;height:36px;font-size:13px"></div>
      <div><label style="font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:4px">Valor da Cobrança (R$):</label><input type="number" id="pix_rapido_valor" class="campo-texto" min="1" step="0.01" value="1500.00" style="width:100%;height:36px;font-size:14px;font-weight:700"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px"><button class="btn btn-neutro" onclick="fecharModalGenerico()">Cancelar</button><button class="btn btn-primario" onclick="confirmarGeracaoPixRapido()">Gerar QR Code & Enviar</button></div>
    </div>
  </div>`);
}

async function confirmarGeracaoPixRapido() {
  const cli = document.getElementById('pix_rapido_cliente')?.value || 'Cliente';
  const fone = document.getElementById('pix_rapido_fone')?.value || '';
  const val = Number(document.getElementById('pix_rapido_valor')?.value || 100);
  if (typeof fecharModalGenerico === 'function') fecharModalGenerico();
  try {
    const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
    const resp = await fetch('/api/financeiro/pix/gerar', { method: 'POST', headers, body: JSON.stringify({ osId: 'AVULSO', valor: val, cliente: cli, descricao: 'Cobrança Pix ' + cli }) });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.success) throw new Error(data.error || `Falha HTTP ${resp.status} ao gerar cobrança Pix.`);
    S.pix_transacoes = Array.isArray(S.pix_transacoes) ? S.pix_transacoes : [];
    S.pix_transacoes.unshift({ txid: data.txid, osId: 'AVULSO', valor: data.valor, cliente: cli, status: 'PENDENTE', criadoEm: new Date().toISOString(), pixCopiaECola: data.pixCopiaECola });
    if (typeof render === 'function') render();
    if (typeof abrirModalGenerico === 'function') {
      abrirModalGenerico(`<div style="padding:20px;max-width:460px;width:100%;background:#fff;border-radius:10px">
        <div class="entre" style="margin-bottom:10px"><h3 style="margin:0;font-size:16px">Pix Gerado · ${esc(data.txid)}</h3><button type="button" class="btn-fechar" onclick="fecharModalGenerico()">×</button></div>
        ${data.qrCodeDataUrl ? `<img src="${data.qrCodeDataUrl}" alt="QR Code Pix" style="width:180px;height:180px;display:block;margin:8px auto 12px;border:1px solid #e2e8f0;border-radius:8px">` : ''}
        <div style="font-size:13px;font-weight:700;text-align:center;margin-bottom:8px">${brl(data.valor || val)} — ${esc(cli)}</div>
        <textarea readonly style="width:100%;height:68px;font-family:monospace;font-size:11px;padding:8px;border:1px solid #cbd5e1;border-radius:6px">${esc(data.pixCopiaECola || '')}</textarea>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
          ${fone ? `<button type="button" class="btn btn-sucesso" onclick="enviarPixWhatsApp('${esc(cli)}',${Number(data.valor || val)},'${esc(fone)}','${esc(data.pixCopiaECola || '')}')">Enviar no WhatsApp</button>` : ''}
          <button type="button" class="btn btn-primario" onclick="fecharModalGenerico()">Fechar</button>
        </div>
      </div>`);
    } else if (typeof torrar === 'function') torrar('QR Code Dinâmico Pix gerado com sucesso!', 'sucesso');
  } catch (err) {
    if (typeof abrirTelaRetornoOperacao === 'function') abrirTelaRetornoOperacao({ titulo: 'Erro ao Gerar Pix', status: 'erro', mensagem: err.message });
    else if (typeof torrar === 'function') torrar(err.message, 'erro');
  }
}

function enviarPixWhatsApp(cliente, valor, fone, copiaCola = '') {
  const chave = (S.cfg && ((S.cfg.pix && S.cfg.pix.chavePix) || S.cfg.chavePix)) || '';
  if (!chave && !copiaCola) {
    if (typeof torrar === 'function') torrar('Configure a chave Pix em Configurações Pix antes de cobrar.', 'alerta');
    return;
  }
  const oficina = (S.cfg && (typeof S.cfg.empresa === 'string' ? S.cfg.empresa : S.cfg.empresa?.nome)) || 'Oficina';
  const dadosPgto = copiaCola ? `Pix Copia e Cola:\n${copiaCola}` : `Chave Pix: ${chave}`;
  const msg = encodeURIComponent(`Olá, ${cliente}! Segue a cobrança Pix de ${oficina} no valor de R$ ${Number(valor).toFixed(2)}.\n\n${dadosPgto}\n\nFavor enviar o comprovante após o pagamento.`);
  if (typeof window !== 'undefined' && window.open) window.open(`https://wa.me/55${String(fone).replace(/\D/g, '')}?text=${msg}`, '_blank');
}

function salvarConfiguracaoPix() {
  if (!S.cfg) S.cfg = {};
  if (!S.cfg.pix || typeof S.cfg.pix !== 'object') S.cfg.pix = {};
  S.cfg.pix.contaDestino = document.getElementById('pix_conta_destino')?.value || '';
  S.cfg.pix.tipoChave = document.getElementById('pix_tipo_chave')?.value || 'cnpj';
  S.cfg.pix.chavePix = String(document.getElementById('pix_chave')?.value || '').trim();
  S.cfg.chavePix = S.cfg.pix.chavePix;
  S.cfg.pix.multaPercent = Number(document.getElementById('pix_multa')?.value || 2.00);
  S.cfg.pix.jurosPercent = Number(document.getElementById('pix_juros')?.value || 1.00);
  S.cfg.pix.diasCarencia = Number(document.getElementById('pix_carencia')?.value || 1);
  if (typeof salvarLocal === 'function') salvarLocal();
  else if (typeof salvar === 'function') salvar();
  if (typeof torrar === 'function') torrar('Configurações de Pix, Juros e Multa salvas com sucesso!', 'sucesso');
}

const MAPA_HUB_RECEB = {
  comprovante: ['Comprovante de Liquidação Pix', 'A consulta de autenticação SPI/BACEN exige webhook bancário ativo na conta recebedora.'],
  boleto_facil: ['Emissão Rápida de Boletos', 'Para registrar boletos híbridos com QR Code, configure o token da API bancária em Cadastros > APIs.'],
  cnab_remessa: ['Remessa Bancária CNAB 240/400', 'A geração de remessa exige convênio bancário, carteira e agência/conta cadastrados.'],
  cnab_retorno: ['Conciliação de Retorno (.RET)', 'Para processar baixas de arquivo .RET, configure o convênio CNAB ou utilize a aba Conciliação Bancária.'],
  link_pgto: ['Link de Pagamento Cartão', 'A geração de link externo exige credencial de adquirente (Stone, Rede, Cielo ou Asaas) configurada.'],
  tef: ['Diagnóstico de Terminal TEF / PinPad', 'Nenhum agente TEF local respondeu nesta estação. Configure o IP/porta do PinPad nas integrações.']
};
function executarAcaoHubRecebimentos(acao) {
  const info = MAPA_HUB_RECEB[acao] || ['Hub de Recebimentos', 'Verifique as credenciais bancárias do módulo.'];
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  const metodoDireto = acao === 'boleto_facil' ? 'boleto' : (acao === 'link_pgto' ? 'cartao' : null);
  const acoes = metodoDireto
    ? [{ label: acao === 'boleto_facil' ? 'Emitir Boleto Registrado' : 'Gerar Link Cartão (Asaas)', onclick: `emitirCobrancaGatewayHub('${metodoDireto}')`, estilo: 'btn-primario' }, { label: 'Configurar APIs e Bancos', onclick: "irParaConfiguracaoModulo('api')", estilo: 'btn-secundario' }]
    : [{ label: 'Configurar APIs e Bancos', onclick: "irParaConfiguracaoModulo('api')", estilo: 'btn-primario' }];
  if (typeof abrirTelaRetornoOperacao === 'function') {
    return abrirTelaRetornoOperacao({
      titulo: info[0], status: diag.bancoPix ? 'alerta' : 'pendente', mensagem: info[1],
      requisitos: [
        { label: 'CNPJ do Favorecido', ok: Boolean(diag.cnpjValido), detalhe: diag.cnpj || 'Configure em Parâmetros da Oficina' },
        { label: 'Chave Pix / Conta Recebedora', ok: Boolean(diag.bancoPix), detalhe: diag.bancoPix ? 'Chave cadastrada localmente' : 'Cadastre uma chave Pix no Hub' },
        { label: 'Credencial Gateway / CNAB / TEF', ok: false, detalhe: 'Homologação bancária pendente em Cadastros > APIs' }
      ],
      acoes
    });
  }
  if (typeof torrar === 'function') torrar(info[1], 'aviso');
}
async function emitirCobrancaGatewayHub(metodo = 'boleto') {
  const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
  const cli = (Array.isArray(S.clientes) && S.clientes[0]) || { nome: 'Cliente Balcão', documento: S.cfg?.cnpj || '', email: S.cfg?.email || '' };
  try {
    const r = await fetch('/api/financeiro/cobrancas/emitir', { method: 'POST', headers, body: JSON.stringify({ paymentMethod: metodo, valor: 100, cliente: cli, descricao: 'Cobrança Hub Financeiro' }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.success) throw new Error(d.error || `Gateway retornou HTTP ${r.status}`);
    if (typeof abrirTelaRetornoOperacao === 'function') abrirTelaRetornoOperacao({ titulo: `Cobrança ${metodo.toUpperCase()} Emitida`, status: 'sucesso', mensagem: d.cobranca?.boletoUrl || d.cobranca?.invoiceUrl || `ID ${d.cobranca?.chargeId}` });
  } catch (err) {
    if (typeof abrirTelaRetornoOperacao === 'function') abrirTelaRetornoOperacao({ titulo: `Emissão ${metodo.toUpperCase()} Pendente`, status: 'pendente', mensagem: err.message });
    else if (typeof torrar === 'function') torrar(err.message, 'alerta');
  }
}
async function executarReguaCobrancaAgora() {
  const hojeIso = typeof hoje === 'function' ? hoje() : new Date().toISOString().slice(0, 10);
  const elegiveis = ((typeof S !== 'undefined' && S && S.contas) || []).filter(c => c.tipo === 'receber' && !c.pago && c.venc && c.venc <= hojeIso);
  const diag = typeof obterDiagnosticoIntegracoes === 'function' ? obterDiagnosticoIntegracoes() : {};
  let disparoSrv = null, erroSrv = '';
  if (typeof fetch === 'function') {
    try {
      const headers = typeof obterHeadersRequisicao === 'function' ? obterHeadersRequisicao({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
      const r = await fetch('/api/financeiro/cobranca-ativa/disparar-regua', { method: 'POST', headers, body: JSON.stringify({ dataReferencia: hojeIso }) });
      const data = await r.json().catch(() => ({}));
      if (r.ok && data.success) disparoSrv = data;
      else erroSrv = data.error || `HTTP ${r.status}`;
    } catch (e) { erroSrv = e.message; }
  }
  if (typeof abrirTelaRetornoOperacao === 'function') {
    const cobrados = disparoSrv ? Number(disparoSrv.totalClientesCobrados || 0) : 0;
    return abrirTelaRetornoOperacao({
      titulo: 'Execução da Régua de Cobrança',
      status: erroSrv ? 'alerta' : (cobrados > 0 ? 'sucesso' : (diag.whatsappApi ? 'info' : 'pendente')),
      mensagem: erroSrv
        ? `Falha ao acionar disparo no servidor (${erroSrv}). ${elegiveis.length} título(s) vencido(s) apurado(s) localmente.`
        : `${elegiveis.length} título(s) vencido(s)/no dia apurado(s). ${cobrados} cobrança(s) enfileirada(s) no gateway WhatsApp.`,
      requisitos: [
        { label: 'Títulos Elegíveis em Aberto', ok: elegiveis.length > 0, detalhe: `${elegiveis.length} título(s) localizado(s)` },
        { label: 'Gateway WhatsApp Conectado', ok: Boolean(diag.whatsappApi), detalhe: diag.whatsappApi ? 'Configurado' : 'Token/sessão WhatsApp pendente' }
      ],
      acoes: [{ label: 'Abrir Central WhatsApp', onclick: "irParaConfiguracaoModulo('whatsapp')", estilo: 'btn-primario' }]
    });
  }
  if (typeof torrar === 'function') torrar(`${elegiveis.length} título(s) apurado(s) na régua.`, 'neutro');
}
const exportsHubReceb = {
  blocoHubRecebimentos, abrirModalGeradorPixRapido, confirmarGeracaoPixRapido,
  enviarPixWhatsApp, salvarConfiguracaoPix, executarReguaCobrancaAgora,
  executarAcaoHubRecebimentos, emitirCobrancaGatewayHub
};
if (typeof window !== 'undefined') Object.assign(window, exportsHubReceb);
if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsHubReceb);
