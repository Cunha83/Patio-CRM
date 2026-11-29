/**
 * Módulo: app_modals_sheets.js
 * Pátio-CRM — Gerenciador de Modais, Folhas Laterais, Pilha de Retorno, Focus Trap e Toasts
 * Arquitetura Modular (< 350 linhas).
 */

(function (global) {
  'use strict';

  const _pilhaFolhas = [];
  let _ultimoElementoFocado = null;

  function sincronizarAcessibilidadeFolha(folha, aberta) {
    if (!folha) return;
    if (aberta) {
      if (typeof folha.removeAttribute === 'function') {
        folha.removeAttribute('aria-hidden');
        folha.removeAttribute('inert');
      }
      folha.inert = false;
      if (typeof folha.querySelector === 'function') {
        const heading = folha.querySelector('h1, h2, h3, h4');
        if (heading) {
          if (!heading.id) heading.id = 'folha-titulo-ativo';
          if (typeof folha.setAttribute === 'function') {
            folha.setAttribute('aria-labelledby', heading.id);
          }
        }
      }
    } else {
      if (typeof folha.setAttribute === 'function') {
        folha.setAttribute('aria-hidden', 'true');
        folha.setAttribute('inert', '');
      }
      folha.inert = true;
    }
  }

  function focarPrimeiroControleFolha(folha) {
    if (!folha || typeof folha.querySelector !== 'function') return;
    const alvo = folha.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not(.btn-fechar):not([disabled]), button.btn-fechar');
    if (alvo && typeof alvo.focus === 'function') {
      try { alvo.focus({ preventScroll: true }); } catch (_) { try { alvo.focus(); } catch (_e) { /* noop */ } }
    }
  }

  function abrirFolha(fn, opcoes) {
    const empilhar = !opcoes || opcoes.empilhar !== false;
    if (empilhar && typeof folhaAtual !== 'undefined' && folhaAtual && folhaAtual !== fn) {
      _pilhaFolhas.push(folhaAtual);
    } else if (typeof document !== 'undefined' && document.activeElement && document.activeElement !== document.body) {
      _ultimoElementoFocado = document.activeElement;
    }
    folhaAtual = fn;
    renderFolha();
    const vidro = document.getElementById('vidro');
    const folha = document.getElementById('folha');
    if (vidro) vidro.classList.add('on');
    if (folha) {
      folha.classList.add('on');
      sincronizarAcessibilidadeFolha(folha, true);
      focarPrimeiroControleFolha(folha);
    }
  }

  function renderFolha() {
    const folha = document.getElementById('folha');
    if (folha && folhaAtual) {
      let focoId = null;
      let selStart = null;
      let selEnd = null;
      if (typeof document !== 'undefined' && document.activeElement && typeof folha.contains === 'function' && folha.contains(document.activeElement)) {
        const ae = document.activeElement;
        focoId = ae.id || (ae.dataset && ae.dataset.act ? `[data-act="${ae.dataset.act}"]${ae.dataset.c ? `[data-c="${ae.dataset.c}"]` : ''}` : null);
        if (typeof ae.selectionStart === 'number') {
          selStart = ae.selectionStart;
          selEnd = ae.selectionEnd;
        }
      }
      folha.innerHTML = typeof folhaAtual === 'function' ? folhaAtual() : folhaAtual;
      sincronizarAcessibilidadeFolha(folha, true);
      if (focoId && typeof folha.querySelector === 'function') {
        const restaurado = focoId.startsWith('[') ? folha.querySelector(focoId) : document.getElementById(focoId);
        if (restaurado && typeof restaurado.focus === 'function') {
          try { restaurado.focus({ preventScroll: true }); } catch (_) { /* noop */ }
          if (selStart !== null && typeof restaurado.setSelectionRange === 'function') {
            try { restaurado.setSelectionRange(selStart, selEnd); } catch (_) { /* noop */ }
          }
        }
      }
    }
  }

  function voltarFolha() {
    if (_pilhaFolhas.length > 0) {
      const anterior = _pilhaFolhas.pop();
      abrirFolha(anterior, { empilhar: false });
      return;
    }
    fecharFolha();
  }

  function fecharFolha() {
    _pilhaFolhas.length = 0;
    const vidro = document.getElementById('vidro');
    const folha = document.getElementById('folha');
    if (vidro) vidro.classList.remove('on');
    if (folha) {
      folha.classList.remove('on');
      folha.classList.remove('folha-assistente');
      folha.innerHTML = '';
      sincronizarAcessibilidadeFolha(folha, false);
    }
    folhaAtual = null;
    if (_ultimoElementoFocado && typeof _ultimoElementoFocado.focus === 'function') {
      try { _ultimoElementoFocado.focus({ preventScroll: true }); } catch (_) { /* noop */ }
      _ultimoElementoFocado = null;
    }
  }

  function abrirModalGenerico(html) {
    abrirFolha(typeof html === 'function' ? html : () => html);
  }

  function fecharModalGenerico() {
    fecharFolha();
  }

  function exibirToastGenerico(msg, tipo = 'info') {
    if (typeof torrar === 'function') {
      torrar(msg, tipo);
    }
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const folha = document.getElementById('folha');
      if (!folha || !folha.classList || !folha.classList.contains('on') || typeof folha.querySelectorAll !== 'function') return;
      const focaveis = Array.from(folha.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    });
  }

  const exportsFolha = {
    abrirFolha, renderFolha, voltarFolha, fecharFolha,
    abrirModalGenerico, fecharModalGenerico, exibirToastGenerico
  };
  Object.assign(global, exportsFolha);
  if (typeof window !== 'undefined') Object.assign(window, exportsFolha);
  if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsFolha);
})(typeof window !== 'undefined' ? window : globalThis);
