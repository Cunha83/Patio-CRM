---
name: TorqOS — Precision Industrial
brand:
  commercialName: TorqOS
  tagline: "Força de pátio. Precisão de sistema."
  secondaryTagline: "Do box ao caixa, sem colisão."
  description: Sistema operacional visual, tático e comercial para gestão de oficinas mecânicas de linha pesada (caminhões, carretas, cavalos mecânicos, ônibus e frotas).
description: Identidade visual unificada entre aplicativo operacional, landing page comercial, Brand Book interativo (/marca) e comunicação em redes sociais.
colors:
  cobalto-operacional: "#2563eb"
  cobalto-hover: "#1d4ed8"
  cobalto-superficie: "#eff6ff"
  ambar-sinalizacao: "#f59e0b"
  ambar-hover: "#d97706"
  ambar-superficie: "#fffbeb"
  ambar-texto: "#92400e"
  verde-liberacao: "#10b981"
  verde-hover: "#059669"
  verde-superficie: "#ecfdf5"
  verde-texto: "#047857"
  vermelho-bloqueio: "#ef4444"
  vermelho-hover: "#dc2626"
  vermelho-superficie: "#fef2f2"
  vermelho-texto: "#b91c1c"
  ardosia-aprovacao: "#8b5cf6"
  ardosia-superficie: "#f5f3ff"
  ardosia-texto: "#6d28d9"
  aco-900: "#0f172a"
  aco-800: "#1e293b"
  aco-700: "#334155"
  aco-600: "#475569"
  aco-500: "#64748b"
  aco-400: "#94a3b8"
  aco-300: "#cbd5e1"
  aco-200: "#e2e8f0"
  aco-150: "#f1f5f9"
  aco-100: "#f8fafc"
  canvas-patio: "#f4f6f9"
  superficie-pura: "#ffffff"
  cromo-noturno: "#0b1220"
typography:
  display:
    fontFamily: "'Saira', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Saira', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Barlow', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'Barlow', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Barlow', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0.04em"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, 'SF Mono', Consolas, monospace"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  pill: "999px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "20px"
  space-6: "24px"
components:
  button-primary:
    backgroundColor: "{colors.cobalto-operacional}"
    textColor: "{colors.superficie-pura}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-primary-hover:
    backgroundColor: "{colors.cobalto-hover}"
    textColor: "{colors.superficie-pura}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-secondary:
    backgroundColor: "{colors.superficie-pura}"
    textColor: "{colors.aco-700}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-danger:
    backgroundColor: "{colors.vermelho-hover}"
    textColor: "{colors.superficie-pura}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  input-field:
    backgroundColor: "{colors.superficie-pura}"
    textColor: "{colors.aco-900}"
    rounded: "{rounded.sm}"
    padding: "8px 11px"
  chip-filter:
    backgroundColor: "{colors.superficie-pura}"
    textColor: "{colors.aco-700}"
    rounded: "{rounded.pill}"
    padding: "6px 13px"
  card-box:
    backgroundColor: "{colors.superficie-pura}"
    textColor: "{colors.aco-900}"
    rounded: "{rounded.md}"
    padding: "15px 15px 13px 18px"
---

# Design System: TorqOS — Precision Industrial

## Brand Identity & Assets

- **Nome Comercial:** **TorqOS** (une *Torque* — força mecânica pesada — com *OS*, Ordem de Serviço e Sistema Operacional).
- **Taglines:** *"Força de pátio. Precisão de sistema."* · *"Do box ao caixa, sem colisão."*
- **Logotipos Vetoriais (`public/brand/logos/`):**
  - `torqos-icon.svg` (emblema hexagonal chanfrado com barra em T e entalhe de calibração âmbar)
  - `favicon.svg` (ícone otimizado sobre placa `#0B1220`)
  - `torqos-logo-dark.svg` / `torqos-logo-light.svg` (assinaturas horizontais sem dependência de fonte externa)
  - `torqos-logo-mono-white.svg` / `torqos-logo-mono-dark.svg` (versões monocromáticas para uniforme, adesivo e impressão térmica)
- **Tipografia Self-Hosted (`public/brand/fonts/*.woff2`, OFL, 100% compatível com CSP `font-src 'self'`):**
  - Display: **Saira** (700, 800) · Corpo/UI: **Barlow** (400–700) · Dados/Placas/OS: **JetBrains Mono** (500, 700)
- **Temas Oficiais (`public/brand/brand-tokens.css`):** `dark-industrial`, `light-patio`, `modo-tv`, `high-contrast`, coexistindo com o **Motor Camaleão White-Label** dentro da oficina cliente.
- **Pacote de Imagens (`public/brand/images/`):** `hero-oficina-torqos.png`, `logo-emblem-3d.png`, `social-avatar.png`, `social-banner-wide.png`, `og-cover-torqos.png`, `social-post-patio.png`, `social-post-veronica.png`, `social-post-frotas.png`.
- **Superfícies Públicas:** `/site` (e `/landing`) para Landing Page comercial, `/marca` para Brand Book interativo, e [docs/marca/PERFIL_REDES_SOCIAIS.md](docs/marca/PERFIL_REDES_SOCIAIS.md) para perfis e campanhas.

## Overview

**Creative North Star: "O Painel Tático de Pátio"**

O sistema visual do **TorqOS** (base técnica do Pátio-CRM) opera como o console tático de uma oficina de linha pesada: cada superfície existe para informar instantaneamente onde está cada caminhão, qual baia está travada por peça, quanto entrou no caixa e o que aguarda liberação na portaria. A estética é instrumental, densa na medida certa e sóbria — priorizando contraste nítido entre cromo escuro de navegação e bancada clara de trabalho, leitura numérica tabular imediata e sinalização semântica sem ambiguidade.

A linguagem rejeita explicitamente clichês visuais de templates SaaS gerados por IA: gradientes roxo-azul decorativos, brilhos cromáticos difusos (`dark glow` de offset zero), pílulas decorativas de *eyebrow* acima de títulos gigantes, cartões aninhados dentro de cartões sem função estrutural e textos secundários em cinza lavado ilegível sob luz de galpão. Quando uma cor saturada aparece na tela, ela carrega significado operacional real — ação primária da marca, execução liberada, gargalo de peça, aguardo de aprovação ou bloqueio de segurança.

O mesmo vocabulário tático adapta-se a quatro cenas reais de operação: o monitor largo da recepção/gerência, o celular ou tablet sob toque rápido no box e na portaria, o painel escuro à distância do Modo TV no pátio e a folha A4 limpa de impressão documental.

**Key Characteristics:**
- Contraste arquitetural entre navegação em cromo escuro e área operacional clara em aço frio.
- Sinalização semântica de leitura instantânea com pares fundo/texto calibrados para WCAG AA (`>= 4.5:1`).
- Tipografia nativa de zero latência combinada a fonte monoespaçada tabular para placas, OS, horas e valores monetários.
- Componentes táteis e diretos, com alvos ampliados automaticamente em telas de toque (`pointer: coarse`).
- Suporte nativo ao Motor Camaleão White-Label sem comprometer a semântica de alerta e bloqueio.

## Colors

A paleta combina uma espinha dorsal neutra de aço temperado com cinco sinais cromáticos funcionais de alto contraste, permitindo que a cor primária se adapte à marca da oficina (Motor Camaleão) enquanto as cores operacionais preservam significado invariável.

### Primary
- **Azul Cobalto Operacional** (`--brand-primary`, default `#2563eb`; hover `#1d4ed8`; superfície leve `#eff6ff`): Aciona o comando principal de cada tela, marca abas/filtros ativos e define o anel de foco acessível. Pode ser substituído dinamicamente pela cor extraída do logotipo da oficina via `BrandTheme`.

### Secondary
- **Âmbar Sinalização** (`--sinal` / `--brand-accent`, `#f59e0b`; superfície `#fffbeb`; texto acessível `#92400e`): Sinaliza gargalos operacionais de pátio (`aguardando peça`), alertas preventivos de estoque mínimo, vencimentos próximos e avisos de atenção.
- **Verde Liberação** (`--verde`, `#10b981`; hover `#059669`; superfície `#ecfdf5`; texto acessível `#047857`): Confirma OS finalizada, checklist técnico aprovado, veículo liberado na portaria, título quitado e sincronização ativa.

### Tertiary
- **Vermelho Bloqueio** (`--tijolo`, `#ef4444`; hover `#dc2626`; superfície `#fef2f2`; texto acessível `#b91c1c`): Reservado para bloqueios críticos de segurança (checklist reprovado), inadimplência, estornos, exclusões destrutivas e falhas de validação.
- **Ardósia Aprovação** (`--ardosia`, `#8b5cf6`; superfície `#f5f3ff`; texto acessível `#6d28d9`): Identifica etapas comerciais pendentes de terceiro (`aguardando aprovação` do frotista) e atalhos da Central de Automações.

### Neutral
- **Cromo Noturno e Aço Profundo** (`--bg-chrome` `#0b1220`, `--aco-900` `#0f172a`, `--aco-800` `#1e293b`): Estrutura da barra lateral fixa, cabeçalhos de contraste máximo, texto principal e fundo do Modo TV de oficina.
- **Aço Médio e Texto Técnico** (`--aco-700` `#334155`, `--aco-600` `#475569`, `--aco-500` `#64748b`): Rótulos de formulário, cabeçalhos de tabela densa, metadados secundários e ícones de apoio.
- **Bordas e Divisores de Aço** (`--aco-400` `#94a3b8`, `--aco-300` `#cbd5e1`, `--aco-200` `#e2e8f0`): Contornos de inputs, linhas divisórias de tabelas e delimitação estrutural de cartões.
- **Bancada e Superfícies Claras** (`--canvas-patio` `#f4f6f9`, `--aco-150` `#f1f5f9`, `--aco-100` `#f8fafc`, `--superficie-pura` `#ffffff`): Plano de fundo da aplicação, faixas contextuais de sub-header, fundos de abas e cartões operacionais.

### Named Rules
**The Tactical Signal Rule.** Cores saturadas nunca são usadas como ornamento de fundo: verde significa liberado/quitado, âmbar significa gargalo/atenção, vermelho significa bloqueio/risco e violeta significa aguardo de aprovação externa.
**The Camaleão Safety Rule.** A personalização White-Label altera apenas a família `--brand-primary` (`--petroleo`); tokens de segurança (`--verde`, `--sinal`, `--tijolo`) e textos de contraste permanecem imutáveis.

## Typography

**Display Font:** Pilha nativa do sistema (`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`)
**Body Font:** Pilha nativa do sistema (`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`)
**Label/Mono Font:** Pilha monoespaçada técnica (`ui-monospace, "SF Mono", "Roboto Mono", Menlo, monospace`)

**Character:** Direta, instantânea ao carregar (zero *flash* de webfont externa) e rigorosamente escaneável; a combinação da sans-serif de interface com a monoespaçada tabular confere precisão de instrumento industrial a placas, códigos de peça e cifras financeiras.

### Hierarchy
- **Display** (800, `26px` no desktop e `34px` no Modo TV, line-height `1.15`, tracking `-0.02em`): Indicadores críticos de topo de painel e contadores executivos de pátio.
- **Headline** (700, `20px`–`24px`, line-height `1.25`, tracking `-0.02em`): Títulos principais de quadros, KPIs financeiros consolidados e cabeçalhos de modais/folhas.
- **Title** (700, `15px`, line-height `1.3`, tracking `-0.01em`): Título contextual da faixa de sub-header, nomes de grupos de serviço e cabeçalhos de seção de cartão.
- **Body** (400–600, `13px`–`14px`, line-height `1.5`): Conteúdo padrão da aplicação, células de tabela densa (`13px`), campos de formulário (`13.5px`) e descrições operacionais.
- **Label** (700, `11px`–`12px`, line-height `1.35`, tracking `0.04em`, caixa alta em cabeçalhos de coluna e grupos): Cabeçalhos `th` de tabelas, rótulos de campo (`.rotulo`, `12px` sem caixa alta) e selos de status.
- **Mono / Tabular** (700–800, `13px`–`14px`, `font-variant-numeric: tabular-nums`, tracking `-0.02em`): Placas Mercosul/antigas (`.placa`), números de OS, contadores de chips, saldos de estoque e valores em R$.

### Named Rules
**The Tabular Money & Plate Rule.** Toda placa veicular, código de OS, cronômetro de box, quantidade de peça e valor monetário deve usar `font-variant-numeric: tabular-nums` (e `--mono` quando identificador técnico) para alinhamento vertical perfeito em listas e tabelas.

## Layout

A estrutura espacial separa comando global fixo e área útil densa:
- **Casca Desktop (`> 840px`):** Barra lateral esquerda fixa de `240px` (`padding-left: 240px` no `body`), topbar superior `sticky` de `54px` com busca global (`Ctrl+K`) e ações rápidas (`+ Novo`, Automações, Perfil), seguida pela faixa `.sub-header-contextual` com *breadcrumb* integrado.
- **Container Operacional (`.wrap`):** Largura máxima de `1280px` centralizada com padding `18px 20px 36px` (`14px 12px 28px` no mobile), preservando densidade confortável em tabelas largas com rolagem horizontal isolada (`.tabela-responsiva`).
- **Grades Padrão:** Ritmo espacial em múltiplos de `4px` (`4px` a `24px`); KPIs em grade responsiva de 2 a 4/6 colunas (`gap: 12px`) e grid de boxes do pátio em 1 coluna (`< 600px`), 2 colunas (`>= 600px`) e 3 colunas (`>= 960px`, `gap: 14px`).
- **Adaptação Chão de Oficina (`<= 840px` e `<= 480px`):** A sidebar converte-se em barra inferior fixa (`64px + safe-area-inset-bottom`) com rolagem horizontal *scroll-snap*; a busca global assume linha própria na topbar; em `<= 480px`, `.grid-2`, `.grid-3` e `.grid-4` colapsam para `1fr` e botões assumem altura mínima de `38px` (`40px` para ícones em `pointer: coarse`).
- **Modos Especiais:** O Modo TV (`body.modo-painel-tv` / `body.fullscreen-patio-mode`) oculta toda a navegação, expande `.wrap` a `100vw` sobre fundo escuro (`#0b1120`) e amplia KPIs para `34px`; o `@media print` oculta 100% do cromo interativo e imprime apenas `#print-area-exclusiva` em A4 retrato (`margin: 10mm`).

## Elevation & Depth

A profundidade baseia-se em camadas estruturais de contraste tonal (canvas `#f4f6f9` → faixa sutil `#f8fafc` → superfície branca `#ffffff` contornada por borda de aço `#e2e8f0`) combinadas a sombras frias contidas em azul-ardósia escuro (`rgba(15, 23, 42, ...)`). Superfícies em repouso mantêm relevo mínimo; sombras mais pronunciadas reservam-se à resposta de estado (`:hover`), menus flutuantes e folhas modais sobrepostas com desfoque de vidro (`.vidro` com `backdrop-filter: blur(6px)`).

### Shadow Vocabulary
- **Micro Relevo** (`--sombra-xs`: `0 1px 2px rgba(15, 23, 42, 0.05)`): Topbar fixa, barras de ações em lote, botões secundários e abas selecionadas.
- **Repouso de Cartão** (`--sombra`: `0 1px 3px rgba(15, 23, 42, 0.07), 0 1px 2px -1px rgba(15, 23, 42, 0.05)`): Cartões operacionais, cards de KPI e cards de baia em repouso.
- **Elevação Interativa / Menu** (`--sombra-md`: `0 6px 14px -3px rgba(15, 23, 42, 0.09), 0 2px 6px -2px rgba(15, 23, 42, 0.05)`): Estado `:hover` de cards de pátio/KPIs, popovers de busca global e menus dropdown.
- **Folha Modal Soberana** (`0 25px 50px -12px rgba(15, 23, 42, 0.32)` sobre `.vidro` `rgba(11, 17, 32, 0.62)`): Gavetas e modais deslizantes (`.folha`) de edição de OS, PDV e configurações.

### Named Rules
**The Cold-Slate Shadow Rule.** Sombras usam exclusivamente tinta neutra fria (`rgba(15, 23, 42, ...)`); halos neon e `box-shadow` coloridos difusos de offset zero são proibidos.
**The Single Container Rule.** Dados dentro de um `.card` organizam-se por espaçamento, tipografia e linhas divisórias (`1px solid #e2e8f0`), evitando empilhar cartões com sombra dentro de outros cartões.

## Shapes

A geometria equilibra rigor mecânico e conforto tátil:
- **Controles e Inputs (`6px`):** Botões, inputs, selects, busca global e gatilhos da topbar usam cantos precisos de `6px` (`5px` em placas veiculares e micro-botões), transmitindo firmeza instrumental.
- **Cartões e Baias (`10px`):** Cards de conteúdo, KPIs e boxes de oficina usam raio intermediário de `10px` com borda contínua de `1px`.
- **Folhas e Painéis Flutuantes (`12px`–`16px`):** A `.folha` usa `16px 16px 0 0` como *bottom-sheet* no celular e `12px` centralizado no desktop (`width: min(840px, 94vw)`).
- **Pílulas Semânticas (`999px`):** Reservadas exclusivamente para filtros `.chip` e selos de status `.selo` para diferenciá-los visualmente de botões clicáveis de ação.

## Components

Componentes são táteis, diretos e confiantes — desenhados para resposta imediata sob clique ou toque rápido.

### Buttons
- **Shape:** Cantos técnicos (`6px`), tipografia `13px` semibold (`600`), alinhamento inline-flex com ícone `6px`.
- **Primary (`.btn-primario`):** Fundo `--brand-primary`, texto branco, borda `--brand-primary-hover` e chanfro inferior tátil (`inset 0 -1px 0 rgba(15, 23, 42, 0.2)`), padding `7px 14px`.
- **Hover / Focus / Active:** Escurecimento para `--brand-primary-hover`, compressão sutil `:active` (`scale: 0.985` sob `prefers-reduced-motion: no-preference`) e anel `:focus-visible` de `2px solid` com `outline-offset: 2px`.
- **Secondary / Danger / Ghost / Icon:** `.btn-secundario` em fundo branco e borda `--borda-media`; `.btn-perigo` para ações destrutivas; `.btn-ghost` transparente; `.btn-icone` / `.btn-micro` expandem automaticamente para `40x40px` em telas de toque (`pointer: coarse`).

### Chips
- **Style:** Formato pílula (`999px`), fundo branco, texto `--aco-700`, borda `--borda-media` e contador numérico monoespaçado interno (`.chip .n`).
- **State:** Quando ativo (`aria-pressed="true"`), assume fundo sólido `--brand-primary` com texto branco.

### Cards / Containers
- **Corner Style:** Raio padrão de `10px` (`12px` em KPIs de painel operacional).
- **Background:** Branco puro (`--bg-surface`) sobre o canvas `#f4f6f9`.
- **Shadow Strategy:** Sombra fria mínima em repouso (`--sombra`), elevando para `--sombra-md` apenas em cards clicáveis.
- **Border:** `1px solid` `--borda-suave` (`#e2e8f0`).
- **Internal Padding:** `18px` em `.card-p` (`15px 16px` em KPIs; `12px` em telas `<= 480px`).

### Inputs / Fields
- **Style:** Borda `1px solid` `--aco-300`, fundo branco, raio `6px`, fonte `13.5px`, precedido por `.rotulo` (`12px`, peso `600`, cor `--texto-secundario`).
- **Focus:** Borda `--focus-ring`, `outline: 2px solid var(--focus-ring)` e halo suave de `3px` (`--focus-ring-soft`).

### Navigation
- **Desktop Sidebar (`.nav`):** Largura fixa `240px` em gradiente escuro sóbrio (`#070b14` → `#0f172a`), grupos em caixa alta `10px`, links `13px` semibold com estado ativo destacado em azul translúcido e anel interno sutil.
- **Topbar & Sub-Header:** `.topbar-enterprise` clara com busca global centralizada e `.sub-header-contextual` logo abaixo com *breadcrumb* de seção; abas internas em `.abas` segmentadas ou `.folder-tabs` estilo pasta.
- **Mobile (`<= 840px`):** Barra inferior fixa com ícones empilhados e *scroll-snap* horizontal.

### Placa Veicular e Card de Baia (Signature Component)
- **Identidade de Oficina Pesada:** O card `.box` combina a etiqueta escura monoespaçada da baia física (`.tag-box`, ex.: `BOX-01`), o selo físico de placa veicular (`.placa` em fonte monoespaçada peso `800`, fundo branco e borda `1.5px solid #94a3b8`), cliente/modelo, selo de status (`.selo` com ponto pulsante apenas em execução ativa) e totalizador financeiro tabular no rodapé.

## Do's and Don'ts

### Do:
- **Do** usar tokens CSS de `css/variables.css` (`--aco-*`, `--brand-primary`, `--verde-*`, `--sinal-*`, `--tijolo-*`) em qualquer novo módulo, inclusive em páginas públicas e modais.
- **Do** garantir razão de contraste mínima WCAG AA (`>= 4.5:1`) em todos os selos, botões (incluindo estado `:hover`), subtítulos e rodapés.
- **Do** aplicar `.mono` ou `.num` (`font-variant-numeric: tabular-nums`) em placas, contadores, quantidades de estoque, CNPJs e valores financeiros.
- **Do** preservar alvos de toque mínimos (`>= 40px`) para controles de chão de fábrica em dispositivos móveis e respeitar `prefers-reduced-motion`.
- **Do** manter a hierarquia semântica contínua de cabeçalhos (`h1` → `h2` → `h3`) e `aria-label` / `<label>` explícitos em todos os campos e botões de ícone.

### Don't:
- **Don't** aplicar barras grossas unilaterais (`border-left: 3px/4px` ou `border-top: 3px`) colidindo com cantos arredondados; prefira fundo tonal sutil, borda completa de `1px`, ponto indicador interno ou barra em canto reto.
- **Don't** usar `box-shadow` colorido de offset zero (`dark glow`), gradientes neon SaaS ou curvas elásticas exageradas (`bounce-easing`).
- **Don't** bloquear o zoom de acessibilidade no mobile com `maximum-scale=1` ou `user-scalable=no`.
- **Don't** inserir *eyebrow chips* ou *kickers* em caixa alta espaçada imediatamente acima de títulos `h1` em páginas públicas e modais.
- **Don't** aninhar `.card` com borda e sombra dentro de outro `.card` quando um divisor simples (`border-top`) ou espaçamento resolve a hierarquia.
