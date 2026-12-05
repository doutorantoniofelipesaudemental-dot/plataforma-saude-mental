# Portal v2 · Fase 1 · Proposta visual (04/12/2026)

Parada obrigatória: aguardando o Dr. escolher a direção (A ou B). Nada foi alterado em `public/` nem no app.

## Lighthouse atual (mobile, via `npx lighthouse@12`, sem instalação global)
| Página | Desempenho | Acessibilidade | Boas práticas | SEO | CLS |
|---|---|---|---|---|---|
| Home (`/`) | 97 | 100 | 100 | 100 | 0 |
| Artigo (`/artigo/atraso-de-fala-quando-procurar`) | 98 | 100 | 100 | 100 | 0 |
| Mentoria (`/mentoria`) | 100 | 100 | 100 | 100 | 0 |

JSON bruto em `relatorios/logs/lighthouse-*-20261204.json`. Meta da ordem (≥ 90) atendida nas três.

## Capturas do estado atual (antes)
`relatorios/PORTAL-ANTES-DEPOIS/`: `antes-home-celular.png`, `antes-home-computador.png`, `antes-artigo-celular.png`, `antes-artigo-computador.png`.

## Duas direções visuais
Base comum: identidade da série "Saúde Mental com Clareza" (tons quentes, Salvador, família 3D). Mesma estrutura de conteúdo nas duas (cabeçalho, rodapé com identificação e CVV, selo de eixo, "Para entender" com PMID, enquete anônima, narração no topo do artigo).

### A · Acolhimento quente
- Paleta: fundo areia `#FBF6EE`, texto verde-escuro `#1E3A34`, acento terracota `#9A4A2E`, cartões `#F3EADB`.
- Tipografia: serifada (Georgia) nos títulos, sans do sistema no corpo.
- Tom: mais próximo do site atual, mais calmo e humano; menos contraste de cor.
- Telas: `relatorios/PORTAL-V2-PROPOSTA/direcao-A-home.png`, `direcao-A-artigo.png`, `direcao-A-eixo.png`.

### B · Clareza moderna
- Paleta: fundo branco, texto azul-petróleo `#17324D`, acento âmbar `#E8A317` (botão com texto escuro), cartões `#EEF4F8`.
- Tipografia: sans (Arial) em tudo, títulos em peso forte; leitura mais direta.
- Tom: mais visual e de vídeo curto; destaque da semana com narração.
- Telas: `relatorios/PORTAL-V2-PROPOSTA/direcao-B-home.png`, `direcao-B-artigo.png`, `direcao-B-eixo.png`.

## Checagens feitas nos mockups
- Identificação de 5 linhas com "NÃO ESPECIALISTA" no rodapé de todas as telas, na ordem de 02/12 (3ª pessoa).
- "Em crise: CVV 188 · SAMU 192" visível; aviso de IA e de protocolos locais no rodapé.
- Nenhum botão de consulta, agendamento ou mensageria; "Mentoria e consultoria" leva ao contato por e-mail na fase 3.
- Contraste: NÃO medido ainda por ferramenta. Antes da fase 2, calcular a razão dos pares de texto (meta AAA/AA 4,5:1) e registrar aqui.

## Limitações desta fase
- Mockups estáticos em 1366×768 (desktop). O rodapé cobre parte dos cartões de baixo nas telas da home; é do mockup, não da página final.
- Sem versão de celular das propostas; entra na fase 2, depois da escolha.
- Capas, marca oficial (`.tmp/marca-portal`) e a/b de cores ainda não aplicados.

## Próximo passo (aguarda o Dr.)
Escolher A ou B. Depois a fase 2 (sistema visual) entra em worktree + PR, com capturas antes/depois em `relatorios/PORTAL-ANTES-DEPOIS/`.
