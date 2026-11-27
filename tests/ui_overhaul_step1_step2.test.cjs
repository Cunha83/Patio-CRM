'use strict';

/**
 * Testes TDD — UI Overhaul Steps 1 & 2 (Precision Industrial Command OS)
 * Verifica fundação de tokens/superfícies, compat-bridge sem dependências externas
 * e a casca executiva enxuta (sidebar acessível, topbar unificada, breadcrumb contextual).
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.resolve(__dirname, '..');

function readRel(rel) {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8');
}

test('Step 1 — Fundação Precision Industrial & Compat Bridge (CSS)', () => {
  const varsCss = readRel('css/variables.css');
  const compCss = readRel('css/components.css');
  const bridgeCss = readRel('css/compat-bridge.css');
  const voiceCss = readRel('css/voice-drawer.css');
  const styleCss = readRel('style.css');
  const indexHtml = readRel('index.html');

  assert.ok(styleCss.includes("css/compat-bridge.css"), 'style.css deve importar css/compat-bridge.css');
  assert.ok(indexHtml.includes('href="css/compat-bridge.css"'), 'index.html deve pré-carregar css/compat-bridge.css');

  for (const token of ['--bg-canvas', '--bg-surface', '--bg-subtle', '--texto-suave', '--focus-ring', '::selection', 'forced-colors', '.mini', '.campo', '.grid-2', '.grid-3', '.grid-4', '.visually-hidden']) {
    assert.ok(varsCss.includes(token), `variables.css deve definir ${token}`);
  }

  for (const cls of ['.selo-bom', '.selo-alerta', '.selo-neutro', '.btn-link', '.btn-neutro', '.btn-ghost', '.btn-pequeno', 'prefers-reduced-motion: no-preference']) {
    assert.ok(compCss.includes(cls), `components.css deve definir ${cls}`);
  }

  for (const bCls of [
    '.form-control', '.form-control-sm', '.form-select', '.form-label',
    '.btn-primary', '.btn-secondary', '.btn-success', '.btn-danger', '.btn-sm', '.btn-outline-secondary',
    '.d-flex', '.justify-content-between', '.align-items-center', '.row', '.col-md-3', '.col-md-6',
    '.table', '.table-sm', '.table-responsive', '.badge', '.text-muted', '.mb-2', '.mb-3', '.p-3',
    '.border', '.rounded', '.bg-light', '.alert', '.modal-dialog', '.fas'
  ]) {
    assert.ok(bridgeCss.includes(bCls), `compat-bridge.css deve mapear ${bCls}`);
  }

  assert.ok(!/^\.btn-perigo\s*\{/m.test(voiceCss), 'voice-drawer.css não deve sobrescrever .btn-perigo globalmente');
  assert.ok(!/^\.btn-neutro\s*\{/m.test(voiceCss), 'voice-drawer.css não deve sobrescrever .btn-neutro globalmente');
});

test('Step 2 — Casca Executiva Enxuta (Sidebar, Topbar Unificada & Breadcrumb)', () => {
  const iconsJs = readRel('js/icons.js');
  const baseCss = readRel('css/base-layout.css');
  const navCss = readRel('css/enterprise-nav.css');
  const respCss = readRel('css/responsive.css');

  for (const key of ['lupa:', 'raio:', 'trocar:', 'sair:', 'chevron_down:', 'aria-hidden="true"']) {
    assert.ok(iconsJs.includes(key), `js/icons.js deve incluir ${key}`);
  }

  assert.ok(baseCss.includes('.nav-grupo-titulo') && baseCss.includes('#94a3b8'), 'Sidebar deve elevar contraste de .nav-grupo-titulo');
  assert.ok(navCss.includes('background: var(--bg-surface)') && navCss.includes('.breadcrumb-nav'), 'Topbar unificada deve usar superfície clara e breadcrumb');
  assert.ok(respCss.includes('.topbar-mobile-brand') && respCss.includes('.busca-global-wrap'), 'responsive.css deve adaptar shell em <= 840px');

  const navEl = { innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const sandbox = {
    window: null,
    globalThis: null,
    console,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Math,
    document: {
      addEventListener: () => {},
      getElementById: (id) => (id === 'nav' ? navEl : null)
    },
    esc: (s) => (s ? String(s).replace(/</g, '&lt;') : ''),
    S: {
      cfg: { empresa: 'Auto Molas Fort', usuarios: [{ nome: 'Thiago' }] },
      user: { role: 'admin', nome: 'Thiago' },
      ui: { view: 'patio', perfilAtivo: 'admin' }
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);

  for (const f of ['js/icons.js', 'js/modules/navigation_actions.js', 'js/modules/navigation.js']) {
    vm.runInContext(readRel(f), ctx, { filename: f });
  }

  ctx.renderNav();
  assert.equal(navEl.attrs['aria-label'], 'Navegação principal', '#nav deve possuir aria-label');
  assert.ok(navEl.innerHTML.includes('aria-current="page"'), 'Item ativo na sidebar deve marcar aria-current="page"');
  assert.ok(navEl.innerHTML.includes('Auto Molas Fort'), 'Sidebar deve renderizar marca da empresa');

  const topoAdmin = ctx.renderTopo('admin');
  assert.ok(topoAdmin.includes('class="topbar-mobile-brand"'), 'Topbar deve restringir marca duplicada ao modo mobile');
  assert.ok(topoAdmin.includes('id="campo-busca-global"'), 'Topbar deve incluir omnibox global');
  assert.ok(topoAdmin.includes('class="breadcrumb-nav"'), 'Sub-header deve exibir breadcrumb contextual');
  assert.ok(topoAdmin.includes('<h1 class="sub-header-titulo">'), 'Breadcrumb deve usar um h1 semântico principal');
  assert.ok(
    topoAdmin.includes('Operação') && (topoAdmin.includes('Pátio Operacional &amp; Boxes') || topoAdmin.includes('Pátio Operacional & Boxes')),
    'Breadcrumb deve exibir grupo e título da visão ativa'
  );
  assert.ok(!/[👑💼💳🔧⚡🔄🚪]/.test(navEl.innerHTML + topoAdmin), 'Chrome executivo não deve usar emojis estruturais');

  const topoCaixa = ctx.renderTopo('caixa');
  assert.ok(topoCaixa.includes('abrirModalNovaCompra()'), 'Menu + Novo de caixa deve manter Nova Compra');
});
