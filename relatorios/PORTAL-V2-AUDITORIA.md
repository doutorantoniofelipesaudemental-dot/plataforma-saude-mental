# Portal v2 · Fase 1 · Auditoria (PARCIAL, 03/12/2026)

Ordem: 02/12 21:05 (ORDEM-PORTAL-V2-20261202.md). Somente leitura. Nada alterado em public/.

## Feito
- **Inventário de páginas:** 22 HTML estáticos em `public/` (15 na raiz + 7 em `public/pilares/`).
- **Capas (CAPAS-INVENTARIO.csv):** 469 linhas. Todas com `capa_atual = a-verificar`. Status: 251 arquivado, 218 rascunho. Nenhuma capa foi verificada visualmente ainda.
- **Links internos em public/ (checagem local):**
  - 281 referências `/artigo/<slug>`: rota dinâmica servida pelo app, com conteúdo no MongoDB. Não validável offline (MONGODB_URI não usado aqui).
  - 1 quebrado: `public/podcast.html` -> `/podcast/feed.xml`. Verificar se é rota de API ou arquivo ausente.
- **Identificação:** trocada para terceira pessoa (PR #346, portão aprovado). Em public/, 19 páginas já alinhadas.

## Não feito (pendente da fase 1)
- **Lighthouse atual** (desempenho, acessibilidade, SEO): requer o site no ar ou servidor local e navegador. Não rodado.
- **Problemas de acessibilidade** (WCAG 2.2 AA): não auditados.
- **Proposta visual com 2 direções** (PORTAL-V2-PROPOSTA.md) e telas de exemplo (home, artigo, eixo): não iniciadas.
- **Capturas antes/depois** em relatorios/PORTAL-ANTES-DEPOIS/: não geradas.

## Parada
Pela ordem, a fase 1 termina com o Dr. escolhendo a direção visual. Nada da fase 2 foi feito.

## Lighthouse (04/12/2026, mobile, npx lighthouse@12)
- Home 97/100/100/100 (desempenho/acessibilidade/boas práticas/SEO), artigo 98/100/100/100, mentoria 100/100/100/100. CLS 0 nas três.
- JSON em relatorios/logs/lighthouse-*-20261204.json.
