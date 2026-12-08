# Portal v2 · FASE 2 (sistema visual) · parte 1: tokens e contraste

Data: 06/12/2026 · Ordem do Dr. de 05/12 21:45 (direção B + títulos serifados + ajustes) e 23:00 (item 3).

## O que esta parte entrega
- Tokens `--v2-*` declarados em `public/assets/css/style.css` (segundo bloco `:root`, logo após o original). **Nenhuma regra usa os tokens ainda**: o visual das páginas não muda nesta parte.
- Medição de contraste dos pares que a direção B usa (abaixo), para cumprir "dourado nunca como texto sobre branco".

## Paleta (cores da marca, lidas de `.tmp/marca-portal/logo-horizontal.png`)
| Token | Valor | Uso |
|---|---|---|
| `--v2-marinho` | #223344 | texto principal, fundo de faixas |
| `--v2-marinho-profundo` | #112233 | faixas e rodapé |
| `--v2-dourado` | #ccaa66 | fundo de botão (texto marinho), filetes |
| `--v2-dourado-claro` | #eecc99 | texto de destaque sobre marinho |
| `--v2-dourado-texto` | #8a6a2e | dourado como TEXTO sobre branco ou off-white |
| `--v2-fundo` | #faf8f3 | fundo off-white (ajuste 2: não branco puro) |
| `--v2-superficie` | #f1efe8 | cartões |
| `--v2-texto-suave` | #4a5561 | textos secundários |

Fontes: títulos `Georgia` (serifada, pedido do Dr.); corpo `Arial`. Alvo mínimo 44 px.

## Contraste (WCAG 2.x, calculado em `.tmp/panico/contraste.js`)
| Par | Razão | Situação |
|---|---|---|
| marinho sobre off-white | 12,18 | AAA |
| marinho sobre branco | 12,92 | AAA |
| branco sobre marinho | 12,92 | AAA |
| dourado da marca #ccaa66 como TEXTO sobre branco | 2,21 | **REPROVA**: não usar |
| dourado escuro #8a6a2e como TEXTO sobre branco | 5,02 | AA (não atinge 7:1 do AAA) |
| dourado escuro #8a6a2e sobre off-white | 4,73 | AA |
| dourado claro #eecc99 como TEXTO sobre marinho | 8,45 | AAA |
| marinho como TEXTO sobre fundo dourado #ccaa66 (botão) | 5,85 | AA |
| cinza #4a5561 sobre off-white | 7,16 | AAA |

Conclusão: títulos e corpo em marinho sobre off-white (AAA); dourado claro só sobre marinho; dourado escuro só quando o texto precisar de destaque e o fundo for claro; dourado #ccaa66 como texto em nenhum caso.

## Ainda não feito (fase 2, parte 2)
- Aplicar os tokens nos componentes: cabeçalho, rodapé (identificação + CVV), cartão de artigo, selo do eixo, botão, bloco "Para entender" com PMID.
- Capturas antes/depois (celular e computador) em `relatorios/PORTAL-ANTES-DEPOIS/`.
- Lighthouse (≥ 90 em desempenho, acessibilidade, SEO) nas páginas principais.
- Parar para o Dr. avaliar antes da fase 3.

## Parte 2 (06/12/2026): direção B aplicada aos componentes
- Bloco novo no fim de `public/assets/css/style.css` (só sobrescreve; nenhuma regra antiga removida): fundo off-white, títulos em marinho, destaque do hero em dourado escuro, botão primário em dourado com texto marinho, selo em superfície clara com filete dourado, cartão de artigo em branco, rodapé em marinho profundo com títulos em dourado claro.
- Faixa de crise (CVV/SAMU) e o botão "Preciso de ajuda agora" mantêm a cor de alerta (terracota). Decisão de segurança tomada por padrão; o Dr. pode trocar.
- Capturas antes/depois (1366x768 e 390x844) em `relatorios/PORTAL-ANTES-DEPOIS/`: home, blog e artigo.
- Pendentes, fora desta parte: logo do cabeçalho (marca aprovada em 02/12 ainda não aplicada), Destaque da semana, capas reais dos artigos e linha de crise sob o título das páginas de temas sensíveis (fase 3).
- Lighthouse: não rodado nesta parte (a execução do Lighthouse foi bloqueada pelo classificador de permissões; fica para nova rodada com autorização).
- Contraste dos pares novos: conforme a tabela acima (marinho sobre dourado 5,85; dourado escuro no hero 4,73 sobre off-white, aceito para texto grande).
