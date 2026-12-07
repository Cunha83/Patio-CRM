/* Interações do Brand Book TorqOS (/marca) — Copiar HEX, Temas e Bios */
(function () {
  'use strict';

  function showToast(msg) {
    const toast = document.getElementById('brand-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(label ? `${label} copiado: ${text}` : 'Copiado para a área de transferência.');
    } catch (_) {
      showToast('Não foi possível copiar automaticamente.');
    }
  }

  function setupAdaptiveNav() {
    const header = document.getElementById('site-header');
    const inner = document.getElementById('header-inner');
    const menu = document.getElementById('site-menu');
    const toggleBtn = document.getElementById('menu-toggle');
    if (!header || !inner || !menu || !toggleBtn) return;
    const hasPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

    function sync() {
      header.classList.add('is-wide');
      menu.removeAttribute('popover');
      const fits = inner.scrollWidth <= inner.clientWidth + 2;
      if (!fits) {
        header.classList.remove('is-wide');
        if (hasPopover) menu.setAttribute('popover', 'auto');
        else menu.hidden = toggleBtn.getAttribute('aria-expanded') !== 'true';
      } else {
        menu.hidden = false;
      }
    }

    if (!hasPopover) {
      toggleBtn.addEventListener('click', () => {
        const next = toggleBtn.getAttribute('aria-expanded') !== 'true';
        toggleBtn.setAttribute('aria-expanded', String(next));
        menu.hidden = !next;
      });
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => window.requestAnimationFrame(sync)).observe(header);
    } else {
      window.addEventListener('resize', sync);
    }
    sync();
  }

  function setupThemeButtons() {
    const btns = document.querySelectorAll('[data-set-theme]');
    const logos = document.querySelectorAll('img[data-theme-logo]');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-set-theme');
        if (!theme) return;
        document.documentElement.setAttribute('data-theme', theme);
        const logoSrc = theme === 'light-patio'
          ? '/brand/logos/torqos-logo-light.svg'
          : '/brand/logos/torqos-logo-dark.svg';
        logos.forEach((img) => { img.src = logoSrc; });
        btns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });
  }

  function setupCopyActions() {
    document.querySelectorAll('[data-copy-value]').forEach((el) => {
      el.addEventListener('click', () => {
        const val = el.getAttribute('data-copy-value');
        const label = el.getAttribute('data-copy-label') || 'Valor';
        if (val) copyText(val, label);
      });
    });

    document.querySelectorAll('[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-copy-target');
        const target = targetId ? document.getElementById(targetId) : null;
        if (target) copyText(target.textContent.trim(), 'Texto de perfil');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupAdaptiveNav();
    setupThemeButtons();
    setupCopyActions();
  });
})();
