# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Recepção, Orçamentistas e Gerência Operacional (Desktop):** Controlam abertura e faturamento de Ordens de Serviço (OS), alocação de boxes/valetas, cotações e compras de peças pesadas, conciliação de caixa diário, borderôs de frotistas e DRE gerencial.
- **Mecânicos de Linha Pesada e Chefes de Oficina (Celular, Tablet e WhatsApp):** Atuam no chão de fábrica longe do computador fixo; realizam apontamento de horas, pausas por gargalo (`aguardando peça`), requisição ao almoxarifado, evidências técnicas e checklists obrigatórios de segurança (suspensão e freios) via WhatsApp ou Terminal de Box.
- **Portaria e Pátio (Tablet, Celular e Modo TV):** Realizam triagem rápida de entrada (incluindo conjuntos articulados cavalo + carretas), monitoram ocupação das baias em tela cheia no pátio e validam a trava de liberação na saída.
- **Gestores de Frota Externos (Web Mobile e Desktop):** Acompanham dossiês técnicos por placa, aprovam orçamentos parcial ou integralmente por centro de custo em portal externo (`aprovacao.html`) e conciliam borderôs/boletos.

## Product Purpose

O Pátio-CRM elimina gargalos físicos de baias paradas, perdas financeiras por falta de rastreio de peças/serviços e riscos operacionais em oficinas especializadas em **linha pesada** (caminhões, carretas, cavalos mecânicos, ônibus e semirreboques). O sucesso do produto é medido pelo giro produtivo dos boxes, conformidade técnica sem retrabalho em garantia, conciliação exata entre chão de oficina e tesouraria, e aprovação ágil pelo frotista.

## Positioning

**TorqOS** (base técnica Pátio-CRM) é um **ERP Operacional e Fiscal Especialista completo** (**Web SPA + Bot Autônomo WhatsApp + Motor de Voz Verônica**) construído especificamente para a realidade da mecânica pesada — dispensando ERPs genéricos paralelos (Bling, Omie, ContaAzul) com controle físico de colisão de boxes, entrada de veículos articulados por eixo, checklist técnico bloqueante de suspensão/freios, rastreio automático de garantia de 90 dias expurgado de comissões, emissor fiscal completo (NF-e 55, NFC-e 65 PDV, NFS-e, devolução, inutilização, manifestação DF-e e pacote `.zip` mensal para o contador) e tesouraria operacional auditada. Para grandes grupos corporativos, mantém camada opcional de exportação e API/Webhooks para integração com Totvs, Sankhya ou sistemas contábeis externos.

## Operating Context

- Ambientes com alta pressão operacional, ruído, poeira/graxa no chão de oficina e uso simultâneo entre escritório climatizado (telas largas), tablets/celulares sob luz variável no pátio e painéis de TV à distância.
- Documentos e rituais críticos do dia a dia: Ordem de Serviço (OS), espelho de orçamento parcial por centro de custo, DANFE/XML de compra de peças pesadas, checklist de torque de grampos de mola/embuchamento/freios a ar, borderô de faturamento B2B, boletim diário de caixa e termo de liberação de portaria.

## Capabilities and Constraints

- **Arquitetura Modular Estrita:** SPA em JavaScript modular sem bundler pesado e backend Node.js/Express + SQLite WAL (`<= 350` linhas por módulo, zero cliques mortos validados por suíte automatizada).
- **Escopo Fiscal e Contábil Delimitado:** Foco em controle operacional de chão de oficina, almoxarifado pesado (CMP e curva ABC), pré-fechamento fiscal B2B, recepção/importação de XML e tesouraria híbrida auditada para alimentar a contabilidade externa.
- **Governança e Travas Operacionais (HTTP 409 / RBAC):** Imutabilidade de caixa fechado, estornos exclusivamente compensatórios com perfil gestor/dono, trava de colisão física de box, trava de checklist reprovado e trava financeira/administrativa na portaria.
- **Impressão Operacional A4:** Espelhos de OS, orçamentos, vendas balcão, laudos e borderôs renderizados em área exclusiva de impressão limpa (`#print-area-exclusiva`).
- **Personalização Multi-Tenant:** Suporte a identidade da oficina (logotipo e adaptação dinâmica de cor primária via Motor Camaleão).
- **Idioma:** Português do Brasil (`pt-BR`) com terminologia real de oficina pesada e frotas.

## Brand Commitments

- **Voz e Postura:** Direta, técnica, confiável e orientada à ação operacional — sem jargões vazios de marketing em telas de trabalho e sem mascarar falhas ou integrações ausentes (diagnóstico transparente em vez de mocks silenciosos).

## Evidence on Hand

- Base funcional completa em produção local/homologação (`server.js`, `index.html`, 13 folhas modulares em `css/`, módulos operacionais em `js/modules/` e portais públicos em `public/`).
- Documentação operacional e contratos em `docs/` (`docs/operacao/PILOTO_WHATSAPP_FINANCEIRO.md`, `docs/INTEGRACAO_ERP.md`) e mais de 746 testes automatizados em `tests/`.
- Ausências que não devem ser fabricadas: não inventar depoimentos de clientes, certificações externas inexistentes, nem prometer escrituração contábil/SPED completa fora do escopo operacional.

## Product Principles

1. **Chão de Oficina em Primeiro Lugar:** Cada fluxo deve respeitar quem opera com pressa — leitura imediata de placa, box, status, gargalo de peça e saldo.
2. **Verdade Auditável Sem Silêncio:** Saldos, estornos, comissões, travas de segurança e retornos de integração exibem estado real e rastreável; nada falha ou simula sucesso em silêncio.
3. **Fronteira Clara com a Contabilidade:** Dominar profundamente a operação física, o estoque pesado e a tesouraria diária, entregando dados limpos aos ERPs contábeis.
4. **Continuidade Web + WhatsApp + Voz:** A mesma regra de negócio, permissão RBAC e trilha de auditoria governa ações feitas no painel web, no WhatsApp do mecânico ou por comando de voz.

## Accessibility & Inclusion

- Contraste mínimo WCAG AA (`4.5:1` para texto normal e indicadores numéricos/financeiros) para leitura rápida em monitores de balcão, celulares no pátio e Modo TV.
- Navegação por teclado preservada (`:focus-visible` nítido), suporte a `prefers-reduced-motion` e alvos de toque adequados (`>= 40px` em dispositivos `pointer: coarse`) para operação em tablets/celulares no box e na portaria.
