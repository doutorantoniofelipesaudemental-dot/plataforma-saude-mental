---
name: descricao
description: Comando /descricao [peça]. Escreve a descrição do YouTube de uma peça longa ou curta, com resumo, capítulos com minutagem, os 3 ou 4 artigos do Portal com link (na ordem do vídeo), linha de crise, identificação e aviso de IA. Usar ao preparar um vídeo para a fila.
---
Antes de escrever, leia `relatorios/PADRAO-CANAL.md` (seções 1 a 6) e `relatorios/ORDENS-DO-DR.md` (seção 31: artigo principal e lista de artigos).

Regras da seção 31:
- Artigo principal = o artigo do primeiro capítulo (primeira linha da tabela cena > artigo > ciência do roteiro). Ele vai no `meta.slug` do pacote e libera o portão.
- Liste TODOS os artigos usados, com título e link, na ordem em que aparecem: "Capítulo 1: ...", "Capítulo 2: ...".
- Se a tabela do roteiro não existir, diga isso na saída e liste só os artigos que a peça de fato cita. Nunca invente artigo.

Estrutura:
1. Resumo (2 a 3 linhas, sem promessa).
2. Capítulos com minutagem (mm:ss), se houver.
3. Artigos do Portal, com link.
4. Linha de crise.
5. Identificação (5 linhas) e aviso de IA.
6. Aviso educativo.

Antes de entregar, rode `/checar-cfm`. Saída: só a descrição pronta, mais uma linha "Artigos: <n> (fonte: tabela | cita no vídeo)".
