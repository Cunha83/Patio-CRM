/* =====================================================================
   PÁTIO CRM — MOTOR CAMALEÃO (WHITE-LABEL DYNAMIC THEME EXTRACTOR)
   Extrai paleta harmônica da logo corporativa com trava WCAG AA (>= 4.5:1)
   ===================================================================== */

(function () {
  'use strict';

  function rgbParaHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  }

  function hslParaHex(h, s, l) {
    h /= 360; s /= 100; l /= 100;
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    const toHex = x => {
      const hex = Math.round(x * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function hexParaRgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  function luminanciaRelativa(r, g, b) {
    const lin = c => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  function razaoContrasteHex(hexA, hexB) {
    const a = hexParaRgb(hexA);
    const b = hexParaRgb(hexB);
    if (!a || !b) return 1;
    const l1 = luminanciaRelativa(a[0], a[1], a[2]);
    const l2 = luminanciaRelativa(b[0], b[1], b[2]);
    const claro = Math.max(l1, l2);
    const escuro = Math.min(l1, l2);
    return (claro + 0.05) / (escuro + 0.05);
  }

  // Garante contraste mínimo WCAG AA (>= 4.55:1) contra texto branco (#ffffff)
  function calibrarCorPrimariaAcessivel(hexOriginal) {
    const rgb = hexParaRgb(hexOriginal);
    if (!rgb) return { primary: '#2563eb', hover: '#1d4ed8', light: '#eff6ff', onPrimary: '#ffffff' };
    const [h, s, lInicial] = rgbParaHsl(rgb[0], rgb[1], rgb[2]);
    let l = lInicial;
    let hexCalibrado = hexOriginal;
    while (l > 16 && razaoContrasteHex(hexCalibrado, '#ffffff') < 4.55) {
      l -= 2;
      hexCalibrado = hslParaHex(h, Math.max(45, s), l);
    }
    const hover = hslParaHex(h, Math.max(45, s), Math.max(12, l - 7));
    const light = hslParaHex(h, Math.min(45, Math.max(20, s)), 96);
    const onPrimary = razaoContrasteHex(hexCalibrado, '#ffffff') >= 4.5 ? '#ffffff' : '#0f172a';
    return { primary: hexCalibrado, hover, light, onPrimary };
  }

  function aplicarTemaCamaleao(paleta, sincronizarServidor = true) {
    if (!paleta || !paleta.primary) return;
    const seg = calibrarCorPrimariaAcessivel(paleta.primary);
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    if (root && root.style) {
      root.style.setProperty('--brand-primary', seg.primary);
      root.style.setProperty('--brand-primary-hover', paleta.primaryHover && razaoContrasteHex(paleta.primaryHover, seg.onPrimary) >= 4.5 ? paleta.primaryHover : seg.hover);
      root.style.setProperty('--brand-primary-light', paleta.primaryLight || seg.light);
      root.style.setProperty('--brand-on-primary', seg.onPrimary);
      root.style.setProperty('--brand-accent', paleta.accent || '#f59e0b');
      root.style.setProperty('--focus-ring', seg.primary);

      root.style.setProperty('--petroleo', seg.primary);
      root.style.setProperty('--petroleo-hover', seg.hover);
      root.style.setProperty('--petroleo-fraco', paleta.primaryLight || seg.light);
    }

    const paletaNormalizada = {
      primary: seg.primary,
      primaryHover: seg.hover,
      primaryLight: paleta.primaryLight || seg.light,
      onPrimary: seg.onPrimary,
      accent: paleta.accent || '#f59e0b'
    };

    try {
      localStorage.setItem('patio_brand_theme', JSON.stringify(paletaNormalizada));
    } catch (_) { /* noop */ }

    if (typeof S !== 'undefined' && S && S.cfg) {
      S.cfg.identidadeVisual = S.cfg.identidadeVisual || {};
      S.cfg.identidadeVisual.paleta = paletaNormalizada;
    }

    if (sincronizarServidor && typeof fetch === 'function') {
      try {
        fetch('/api/tenant/theme', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paletaNormalizada)
        }).catch(() => {});
      } catch (_) { /* noop */ }
    }
  }

  function restaurarTemaSalvo() {
    try {
      const salvo = localStorage.getItem('patio_brand_theme');
      if (salvo) {
        const paleta = JSON.parse(salvo);
        aplicarTemaCamaleao(paleta, false);
      }
    } catch (_) { /* noop */ }

    if (typeof S !== 'undefined' && S && S.cfg && S.cfg.identidadeVisual && S.cfg.identidadeVisual.paleta) {
      aplicarTemaCamaleao(S.cfg.identidadeVisual.paleta, false);
      return S.cfg.identidadeVisual.paleta;
    }

    if (typeof fetch === 'function') {
      fetch('/api/tenant/theme')
        .then(r => r.json())
        .then(d => {
          if (d && d.success && d.theme) {
            aplicarTemaCamaleao(d.theme, false);
          }
        })
        .catch(() => {});
    }

    const def = {
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryLight: '#eff6ff',
      accent: '#f59e0b'
    };
    aplicarTemaCamaleao(def, false);
    return def;
  }

  function resetarTemaPadrao() {
    const padrao = {
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryLight: '#eff6ff',
      accent: '#f59e0b'
    };
    aplicarTemaCamaleao(padrao);
    try { localStorage.removeItem('patio_brand_theme'); } catch (_) { /* noop */ }
    if (typeof torrar === 'function') torrar('Paleta padrão restaurada com sucesso!');
    if (typeof render === 'function') render();
    return padrao;
  }

  function extrairCoresDaLogo(fonteImagem, callback) {
    if (!fonteImagem) return;
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = function () {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        ctx.drawImage(img, 0, 0, size, size);

        const imgData = ctx.getImageData(0, 0, size, size).data;
        const buckets = {};

        for (let i = 0; i < imgData.length; i += 4) {
          const r = imgData[i], g = imgData[i + 1], b = imgData[i + 2], a = imgData[i + 3];
          if (a < 128) continue;
          if (r > 235 && g > 235 && b > 235) continue;
          if (r < 30 && g < 30 && b < 30) continue;
          if (Math.max(r, g, b) - Math.min(r, g, b) < 24) continue;

          const [h, s, l] = rgbParaHsl(r, g, b);
          const chave = `${Math.round(h / 15) * 15}`;
          if (!buckets[chave]) buckets[chave] = { count: 0, sumH: 0, sumS: 0, sumL: 0 };
          buckets[chave].count++;
          buckets[chave].sumH += h;
          buckets[chave].sumS += s;
          buckets[chave].sumL += l;
        }

        const ordenados = Object.values(buckets).sort((a, b) => b.count - a.count);
        if (ordenados.length === 0) {
          if (typeof callback === 'function') callback(null);
          return;
        }

        const prim = ordenados[0];
        const hPrim = Math.round(prim.sumH / prim.count);
        const sPrim = Math.max(65, Math.min(95, Math.round(prim.sumS / prim.count)));
        const lPrim = Math.max(40, Math.min(50, Math.round(prim.sumL / prim.count)));
        const seg = calibrarCorPrimariaAcessivel(hslParaHex(hPrim, sPrim, lPrim));

        let hexAccent = hslParaHex(hPrim, sPrim, lPrim);
        for (let j = 1; j < ordenados.length; j++) {
          const candid = ordenados[j];
          const hCand = Math.round(candid.sumH / candid.count);
          if (Math.abs(hCand - hPrim) > 40) {
            const sCand = Math.max(70, Math.min(95, Math.round(candid.sumS / candid.count)));
            const lCand = Math.max(45, Math.min(55, Math.round(candid.sumL / candid.count)));
            hexAccent = hslParaHex(hCand, sCand, lCand);
            break;
          }
        }

        const paleta = {
          primary: seg.primary,
          primaryHover: seg.hover,
          primaryLight: seg.light,
          onPrimary: seg.onPrimary,
          accent: hexAccent
        };

        aplicarTemaCamaleao(paleta);
        if (typeof callback === 'function') callback(paleta);
      } catch (err) {
        console.warn('[BrandTheme] Erro ao extrair cores da logo:', err);
        if (typeof callback === 'function') callback(null);
      }
    };
    img.src = fonteImagem;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', restaurarTemaSalvo);
    } else {
      restaurarTemaSalvo();
    }
  }

  const brandExports = {
    aplicarTemaCamaleao,
    restaurarTemaSalvo,
    resetarTemaPadrao,
    extrairCoresDaLogo,
    razaoContrasteHex,
    calibrarCorPrimariaAcessivel
  };
  if (typeof window !== 'undefined') window.BrandTheme = brandExports;
  if (typeof globalThis !== 'undefined') globalThis.BrandTheme = brandExports;
})();
