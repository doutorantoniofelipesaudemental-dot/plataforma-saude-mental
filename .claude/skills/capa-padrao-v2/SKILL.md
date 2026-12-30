---
name: capa-padrao-v2
description: Capa de vídeo e de artigo no padrão v2 (foto clara, caixa azul-marinho, fio dourado, rótulo curto oficial do tema), com regras de sensibilidade por tema. Usar ao criar ou revisar qualquer capa.
---
Referências: `.claude/agents/14-capista-e-titulos.md` (regra de sensibilidade das capas), `backend/lib/capaRegras.js`, `scripts/capas/`.

## Padrão v2
- Foto clara, caixa azul-marinho, fio dourado, rótulo curto oficial do tema.
- Título em no máximo 4 linhas; nunca com reticências. Se não couber, reduzir a fonte (mínimo 40 px); se nem assim couber, a capa não sai.
- Texto sempre feito por código (nunca texto gerado por IA dentro da imagem).
- Acento correto em "Antônio" e em todos os textos (exceto endereços, @, e-mail e nomes técnicos).

## Sensibilidade
- Proibidos em qualquer capa: mar, farol, penhasco, tempestade, pessoas nas pedras, silhuetas de pessoas, porta com mochila de criança, cama com lençol escuro, cenas lúdicas.
- Temas de suicídio, violência, abuso, assédio, luto, morte e crise: somente fundos neutros e calmos (janela com luz da manhã, plantas, mãos com xícara, livros, cozinha vazia). A lista está em `backend/lib/capaRegras.js`.
- Título sensacionalista ou com promessa é vetado (revisor-ético confere).

## Limites
- No máximo 10 capas por tema em cada lote.
- Capas não usam crédito do Higgsfield.
- Capa só vai ao ar depois da aprovação do Dr. (merge-seguro e publicação são dele).
