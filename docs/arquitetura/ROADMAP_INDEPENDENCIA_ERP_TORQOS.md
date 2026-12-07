# Roadmap de Independência ERP Completa — **TorqOS**

> **Objetivo Estratégico:** Tornar o **TorqOS** um **ERP Operacional e Fiscal completo e independente** para oficinas mecânicas de linha pesada (caminhões, carretas, cavalos mecânicos, ônibus e frotas), eliminando a necessidade de contratar ERPs genéricos em paralelo (Bling, Omie, ContaAzul, Tiny).

---

## Entregas Implementadas (Ondas 1 a 4)

### Onda 1 — Emissão Fiscal Completa & Matriz Tributária de Autopeças Pesadas
- **NFC-e (Modelo 65) para Balcão / PDV:** suporte completo no motor de cálculo, revisão fiscal (`services/fiscal/review.js`) — permitindo consumidor final identificado ou não identificado — e transmissão SEFAZ via adaptador real (`services/fiscal/fiscalProviderAdapter.js`).
- **Geração Fiscal Direta de Vendas PDV:** endpoint `POST /api/fiscal/vendas/:id` e ação no frontend para emitir NFC-e (65) ou NF-e (55) com idempotência por venda.
- **NF-e (Modelo 55) de Devolução / Garantia:** suporte à finalidade `4` com referência obrigatória de chave de 44 dígitos (`notas_referenciadas`).
- **Matriz Tributária Pesada Ampliada:** suporte a CSOSN `101/102/103/201/202/300/400/500/900` (Simples Nacional), CST `00/10/20/40/41/60/90` (Regime Normal), ICMS-ST/IPI opt-in (`stIpiValidado`), PIS/COFINS monofásico de autopeças e campos IBS/CBS da Reforma Tributária (`reformaEmissaoAtiva`).

### Onda 2 — Compliance SEFAZ & Pacote Mensal do Contador (`.zip`)
- **Inutilização de Numeração:** persistência auditável (`fiscal_inutilizacoes`), endpoints `GET/POST /api/fiscal/inutilizacoes` e transmissão para NF-e 55 e NFC-e 65.
- **Manifestação do Destinatário (DF-e):** persistência auditável (`fiscal_manifestacoes`) e endpoints `GET/POST /api/fiscal/nfe/manifestar` (`ciencia`, `confirmacao`, `desconhecimento`, `nao_realizada`).
- **Pacote Mensal do Contador em 1 Clique (`.zip` nativo sem dependências):** endpoint `GET /api/fiscal/pacote-contador?competencia=YYYY-MM` agrupando XMLs emitidos verificados por SHA-256, eventos (CC-e, cancelamentos, inutilizações, manifestações), XMLs recebidos de entrada, `inventario_bloco_h.csv` (Custo Médio Ponderado × saldo físico), `resumo_mensal_contador.csv` e `resumo_fiscal.json`.

### Onda 3 — Integração na Central Fiscal do Frontend
- Novo módulo modular `js/modules/cadastros_fiscal_erp_actions.js` integrado a `cadastros_fiscal_nfe.js` e `cadastros_fiscal.js`:
  - Seletor de modelo (`55` NF-e / `65` NFC-e) e origem (OS ou Venda PDV) no modal de emissão.
  - Modal próprio para Inutilização de faixa numérica SEFAZ.
  - Download direto do `.zip` oficial do servidor para a contabilidade.

### Onda 4 — Posicionamento Comercial & Marca
- Atualização de `PRODUCT.md`, Landing Page (`/site`), `/precos`, Brand Book (`/marca`) e kit de redes sociais (`docs/marca/PERFIL_REDES_SOCIAIS.md`) refletindo a autonomia ERP operacional + fiscal do TorqOS, mantendo conectores API/Webhooks opcionais para grandes grupos.

---

## Onda 5 — Evoluções Futuras Opcionais (Pós-Independência)
1. **Assinatura XMLDSig Direta (Sem Provedor Intermediário):** transmissão SOAP/REST direta às SEFAZ estaduais usando o Certificado A1 já custodiado em `fiscal_settings` (reduzindo dependência de gateway fiscal externo).
2. **Conciliação TEF / Cartões e Open Finance Nativo:** importação automática de recebíveis de maquininhas e extratos via Open Finance.
3. **Consolidação Multi-Filial (Grupo de Oficinas):** DRE consolidada, transferência de peças entre matriz/filial com CFOP dedicado e permissões cross-tenant gerenciais.
4. **Série Contábil Acessória:** geração assistida de pré-arquivos Bloco H / Sintegra para escritórios contábeis que operem fora do pacote XML + CSV padrão.
