---
name: conferencia-video
description: Conferência de vídeo antes de entregar ao chat e ao Dr. Roda o conferidor (scripts/conferir-video.js), compara com as referências e registra o resultado. Usar depois de todo render, antes de qualquer entrega.
---
Referências: `relatorios/PADRAO-QUALIDADE.md` (lista única de conferência), `relatorios/ESTILO-DR.md`, `scripts/conferir-video.js`.

## Ordem (não pular etapas)
1. **Conferidor determinístico** após o render: `node scripts/conferir-video.js <arquivo>`. Reprova: frase proibida, selo de série errado, duração fora da faixa, loudness fora de -14 ± 1 LUFS, true peak acima de -2, card sem `www.drantoniofelipemedico.com.br`. Salvar a saída em `relatorios/logs/` e ler só o resumo.
2. **Folha de contato** lado a lado com pelo menos 2 vídeos de `GUIA-VIDEOS/referencias-estilo/` e, nos vídeos de 2 minutos, com o original da `GUIA-VIDEOS`. Registrar o que foi aplicado e o que ficou abaixo da referência. Abaixo do nível: não entregar; refazer.
3. **Revisão ética** pelo `11-revisor-ético` (CFM 2.336/2023 e 2.454/2026, safe messaging, telefones de ajuda).
4. **Revisão com som** (quando disponível): assistir ao vídeo final com som e listar erros de fala, sincronia, texto na tela e orientação clínica. Não substitui as aprovações do Dr.
5. **Relatório** em `relatorios/` com o resultado de cada etapa, e entrega ao chat.

## Regras
- O conferente só confere; quem corrige é o produtor, e a correção volta ao passo 1.
- Nenhum vídeo entra na fila sem as 3 aprovações: chat, aprovação escrita do Dr. citando o arquivo final e, depois, a fila.
- Regra da lista congelada: melhoria nova entra no vídeo seguinte. Erro científico, ético ou de telefone de ajuda se corrige sempre antes.
