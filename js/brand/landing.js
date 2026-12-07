/* Interações da Landing Page TorqOS — Navbar Adaptativa, Simulador de Baia, Vitrine e Temas */
(function () {
  'use strict';

  const BAYS = {
    b1: {
      plate: 'RTA4E21',
      vehicle: 'Scania R450 Highline 6x2',
      os: 'OS #4821 · Suspensão & Feixe de Molas',
      statusClass: 'is-exec',
      statusLabel: 'Em Execução · Box Livre de Colisão',
      detail: 'Mecânico: João Carlos · 2h14 apontadas · Custo real atualizado'
    },
    b2: {
      plate: 'BZD9A14',
      vehicle: 'Carreta Randon 3 Eixos Graneleira',
      os: 'OS #4824 · Freios Pneumáticos & Cuícas',
      statusClass: 'is-peca',
      statusLabel: 'Aguardando Peça · Alerta de Gargalo',
      detail: 'Solicitação de compra enviada ao almoxarifado · Saldo reservado'
    },
    b3: {
      plate: 'MKT2F88',
      vehicle: 'Volvo FH 540 Globetrotter',
      os: 'OS #4829 · Orçamento Frota Transportadora Sul',
      statusClass: 'is-aprov',
      statusLabel: 'Aguardando Aprovação Digital',
      detail: 'Link público enviado via WhatsApp · Piso de margem validado'
    }
  };

  const OPS_TABS = {
    patio: {
      img: '/brand/images/social-post-patio.png',
      alt: 'Baias numeradas de oficina pesada organizadas com caminhões alinhados',
      title: 'Pátio e Boxes Físicos com Bloqueio Real de Colisão',
      desc: 'Gerencie baias numeradas por comprimento e tipo de conjunto (cavalo + carreta). O sistema impede dupla alocação no mesmo box e exibe tempo de permanência e gargalos de peça no Modo TV.',
      bullets: [
        'Recepção articulada por placa do cavalo e carretas acopladas',
        'Checklist técnico de freios, direção e suspensão com trava de segurança',
        'Controle de retornos em garantia de 90 dias expurgados da comissão'
      ]
    },
    veronica: {
      img: '/brand/images/social-post-veronica.png',
      alt: 'Profissional de oficina pesada falando comando de voz no smartphone ao lado de eixo e suspensão',
      title: 'Assistente de Voz Verônica & WhatsApp Autônomo',
      desc: 'No meio da graxa, o chefe de pátio ou mecânico fala comandos por voz para abrir OS, apontar peças ou consultar faturamento. Pelo WhatsApp, frotistas recebem status e boletim executivo automático.',
      bullets: [
        'Comandos determinísticos rápidos e fallback multimodal contextual',
        'Confirmação em 2 etapas para operações críticas no caixa ou estoque',
        'Régua de pós-venda automática D+2, D+7 e D+30 integrada à agenda'
      ]
    },
    estoque: {
      img: '/brand/images/hero-oficina-torqos.png',
      alt: 'Chefe de oficina inspecionando caminhao pesado com tablet industrial na baia',
      title: 'Almoxarifado Pesado com Custo Médio Ponderado e XML',
      desc: 'Importe notas XML de fornecedores sem digitar item por item, faça reserva física automática por OS e proteja a margem do orçamento calculando piso mínimo sobre peças e hora técnica.',
      bullets: [
        'Saldo separado entre disponível, reservado na OS e físico na prateleira',
        'Curva ABC automática de giro de feixes, pinos, lonas e válvulas',
        'Bloqueio configurável contra descontos abaixo da margem alvo'
      ]
    },
    frotas: {
      img: '/brand/images/social-post-frotas.png',
      alt: 'Frota de caminhões pesados alinhados ao amanhecer no pátio de manutenção',
      title: 'Portal Digital do Frotista e Histórico por Placa',
      desc: 'Cada transportadora recebe link exclusivo com fotos da avaria, diagnóstico por eixo e botão de aprovação digital com registro de auditoria. Zero dúvida sobre o que foi autorizado.',
      bullets: [
        'Tabela diferenciada e condição de faturamento acordada por frotista',
        'Alertas preventivos por quilometragem e vencimento de revisões',
        'Prontuário completo da placa com laudos e garantias anteriores'
      ]
    },
    financeiro: {
      img: '/brand/images/og-cover-torqos.png',
      alt: 'Painel de telemetria industrial, emissor fiscal e tesouraria do TorqOS',
      title: 'Emissor Fiscal Completo, Tesouraria & Pacote do Contador',
      desc: 'Emita NF-e (55), NFC-e no balcão (65), NFS-e e notas de devolução/garantia sem pagar outro ERP. Feche o caixa diário, emita boletos/Pix, concilie OFX/CNAB e baixe o .zip mensal pronto para o seu contador.',
      bullets: [
        'NF-e (55), NFC-e PDV (65), NFS-e, CC-e, inutilização e manifestação DF-e',
        'Pacote mensal .zip do contador com XMLs validados por SHA-256 e inventário Bloco H',
        'Caixa diário, QR Pix, borderô B2B e conectores API/Webhooks opcionais'
      ]
    }
  };

  function setupAdaptiveNav() {
    const header = document.getElementById('site-header');
    const inner = document.getElementById('header-inner');
    const menu = document.getElementById('site-menu');
    const toggleBtn = document.getElementById('menu-toggle');
    if (!header || !inner || !menu || !toggleBtn) return;

    const hasPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

    function syncLayout() {
      const wasOpen = hasPopover && menu.matches(':popover-open');
      if (wasOpen) menu.hidePopover();

      header.classList.add('is-wide');
      menu.removeAttribute('popover');
      const fits = inner.scrollWidth <= inner.clientWidth + 2;

      if (!fits) {
        header.classList.remove('is-wide');
        if (hasPopover) {
          menu.setAttribute('popover', 'auto');
          if (wasOpen) menu.showPopover();
        } else {
          menu.hidden = !toggleBtn.getAttribute('aria-expanded') || toggleBtn.getAttribute('aria-expanded') !== 'true';
        }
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

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (!header.classList.contains('is-wide') && hasPopover && menu.matches(':popover-open')) {
          menu.hidePopover();
        }
      });
    });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => window.requestAnimationFrame(syncLayout));
      ro.observe(header);
    } else {
      window.addEventListener('resize', syncLayout);
    }
    syncLayout();
  }

  function setupBaySimulator() {
    const tabs = document.querySelectorAll('[data-bay-tab]');
    const plateEl = document.getElementById('bay-plate');
    const vehicleEl = document.getElementById('bay-vehicle');
    const osEl = document.getElementById('bay-os');
    const statusEl = document.getElementById('bay-status');
    const detailEl = document.getElementById('bay-detail');
    if (!tabs.length || !plateEl || !vehicleEl || !osEl || !statusEl || !detailEl) return;

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-bay-tab');
        const data = BAYS[id];
        if (!data) return;

        tabs.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        plateEl.textContent = data.plate;
        vehicleEl.textContent = data.vehicle;
        osEl.textContent = data.os;
        statusEl.className = 'bay-status-pill ' + data.statusClass;
        statusEl.textContent = data.statusLabel;
        detailEl.textContent = data.detail;
      });
    });
  }

  function setupOpsShowcase() {
    const tabs = document.querySelectorAll('[data-ops-tab]');
    const img = document.getElementById('ops-img');
    const title = document.getElementById('ops-title');
    const desc = document.getElementById('ops-desc');
    const bullets = document.getElementById('ops-bullets');
    if (!tabs.length || !img || !title || !desc || !bullets) return;

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-ops-tab');
        const item = OPS_TABS[key];
        if (!item) return;

        tabs.forEach((t) => t.setAttribute('aria-selected', String(t === btn)));
        img.src = item.img;
        img.alt = item.alt;
        title.textContent = item.title;
        desc.textContent = item.desc;
        bullets.textContent = '';
        item.bullets.forEach((text) => {
          const li = document.createElement('li');
          li.textContent = text;
          bullets.appendChild(li);
        });
      });
    });
  }

  function setupThemeSwitcher() {
    const buttons = document.querySelectorAll('[data-set-theme]');
    const logos = document.querySelectorAll('img[data-theme-logo]');
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-set-theme');
        if (!theme) return;
        document.documentElement.setAttribute('data-theme', theme);
        const logoSrc = theme === 'light-patio'
          ? '/brand/logos/torqos-logo-light.svg'
          : '/brand/logos/torqos-logo-dark.svg';
        logos.forEach((img) => { img.src = logoSrc; });
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupAdaptiveNav();
    setupBaySimulator();
    setupOpsShowcase();
    setupThemeSwitcher();
  });
})();
