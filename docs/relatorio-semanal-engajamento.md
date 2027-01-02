# Relatório semanal de engajamento (formato)

Ordem do Dr. de 20/12/2026 (23:55, item 4). Documento de formato. Nenhuma automação de resposta a comentários ou DMs: o relatório só lê números e sugere pauta.

## Quando e quem
- Domingo, gerado pelo chat a partir de dados exportados por Windsor ou Supermetrics.
- Fontes: Instagram, YouTube (Studio), LinkedIn e Spotify, quando houver CSV ou conector.
- Sem dado de uma fonte: escrever "sem dado". Nunca estimar número.

## Seções (nesta ordem, uma página)
1. **Resumo da semana**: 3 linhas. Peças publicadas, alcance total, alcance de não seguidores.
2. **Top 5 posts** por alcance de não seguidores: rede, data, tema, formato (Reel, Short, carrossel), alcance, visualizações completas, salvamentos e compartilhamentos.
3. **Temas**: alcance médio por tema (eixo do Portal). Mínimo de 2 peças por tema para comparar; abaixo disso, marcar "amostra pequena".
4. **Horários**: horário de publicação e alcance médio por faixa (manhã, almoço, noite). Só comparar horários da mesma rede.
5. **Alcance de não seguidores**: percentual do alcance total que veio de quem não segue a conta. É o indicador principal de crescimento.
6. **Sinais de segurança**: denúncias, comentários que pedem atendimento individual, perguntas clínicas em comentários. Só listar; a resposta é do Dr.
7. **Próximos ajustes de pauta**: até 3 sugestões, cada uma com tema, motivo (dado da semana) e fonte. Sugestão nunca altera texto aprovado.
8. **Fontes e limites**: qual exportação foi usada, data e o que ficou "sem dado".

## Regras
- Só leitura. Nenhum post, resposta, DM ou agendamento sai daqui.
- Métricas de comentário e mensagem de pacientes não entram no relatório.
- Nomes de pessoas que comentam não são registrados.
- Arquivo gerado em `relatorios/engajamento/AAAA-MM-DD.md` (fora do Git, como os demais relatórios de estado).

## Entrada esperada (CSV exportado)
| coluna | exemplo |
|---|---|
| rede | instagram |
| data | 2026-12-22 |
| peca | cap1-serie |
| formato | reel |
| tema | cuidadores-e-trabalho |
| horario | 19:00 |
| alcance_total | 1200 |
| alcance_nao_seguidores | 870 |
| visualizacoes_completas | 340 |
| salvamentos | 18 |
| compartilhamentos | 9 |
