---
name: montagem-fila-videos
description: Montagem da fila de publicação dos vídeos do Portal (longas de quarta 20:15, versões curtas de sábado, 2 minutos seg/qua/sex e ter/qui/sáb). Usar ao preparar um vídeo para a fila, nunca para publicar.
---
Referências: `relatorios/REGRAS-FIXAS-ORDENS.md` (seções 3, 6 e 7), `relatorios/ORDENS-DO-DR.md` (seções 14, 26 e 27), `relatorios/FILA-LONGAS.md`.

## Calendário vigente (horário de Brasília)
- Longa: quarta 20:15, só YouTube. Playlist "Saúde Mental com Clareza".
- Versão curta da longa: sábado seguinte 12:15 (Instagram e YouTube Shorts).
- "Saúde Mental em 2 Minutos": seg, qua, sex 20:15. "Inspiração para a Mente em 2 Minutos": ter, qui, sáb.
- Domingo sem publicação. Reveillon sem publicação (31/12 e 01/01).
- Uma minissérie por semana; a seguinte deve estar pronta e aprovada uma semana antes.

## Passos
1. Confirmar que o arquivo final está em `.tmp/final/<video>/<video>-final.mp4` e que a versão é a registrada (VERSOES.md, quando existir).
2. Conferência completa (skill `conferencia-video`) e texto com a orientação clínica (skill `legenda-descricao-clinica`).
3. Capa no padrão v2 (skill `capa-padrao-v2`).
4. Três aprovações, nesta ordem: conferente, chat, e aprovação escrita do Dr. em `relatorios/ORDENS-DO-DR.md` citando o arquivo final. Sem as três, nada entra na fila.
5. Montar o pedido de fila com data e hora, título, descrição, capa, playlist e legendas `.srt`, em `relatorios/` ou na pasta da fila.
6. Depois de cada publicação, conferir se o vídeo está no ar e registrar o link no HANDOFF.

## Regras
- Freios: `REDES_PUBLICACAO_ATIVA` (Instagram) e `YOUTUBE_PUBLICACAO_ATIVA` (YouTube) são lidos na Vercel; não ligar nem desligar sem ordem do Dr.
- Se a fila automática falhar, deixar o pacote pronto em `PARA-O-DR/` e avisar por rascunho "DECISÃO DO DR." no Gmail. Nunca enviar.
- Nada é publicado sem o portão e as 3 aprovações. Merge é sempre `npm run merge-seguro -- <PR>`, feito pelo Dr.
