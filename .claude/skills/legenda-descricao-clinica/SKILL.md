---
name: legenda-descricao-clinica
description: Legenda, descrição, texto de cartão final e roteiro de fala com a orientação clínica oficial do Portal (S1 v9, ordem de 28/12/2026). Usar sempre que um vídeo, post ou página tiver texto de ajuda ou de crise.
---
Referências: `relatorios/ORDENS-DO-DR.md` (seções 23 e 26), `relatorios/REGRAS-FIXAS-ORDENS.md` (seção 10), `relatorios/PADRAO-QUALIDADE.md`.

## Orientação clínica (vale para vídeo, legenda, descrição e capa de todas as peças)
1. Dor forte no peito, falta de ar intensa, desmaio ou sintoma novo que não passa: **samu cento e noventa e dois ou pronto atendimento, agora** (descartar infarto primeiro).
2. Crise emocional intensa, risco para si ou para outros: **Pronto Atendimento Psiquiátrico (onde houver), UPA, SAMU 192 ou CVV 188**.
3. Crises que se repetem: **UBS ou CAPS**. Texto aprovado: "Procure a UBS; ela pode encaminhar ao CAPS quando for preciso".
4. Cartão final: "Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiátrico".

## Regras fixas
- Na fala: "samu cento e noventa e dois". Na tela: "SAMU 192". Números 188 e 192 sempre fixos, sem rolagem.
- Nunca pedir relato de saúde nos comentários. Usar "Salve este vídeo para lembrar" ou "Envie para alguém que pode precisar".
- Link: `drantoniofelipemedico.com.br` ou o artigo exato do Portal. YouTube com o link do Portal nas 2 primeiras linhas.
- Identificação padrão de 5 linhas (CRM, RQE, Atua em PAP e na APS, pós-graduações, NÃO ESPECIALISTA) conforme `IDENTIFICACAO_COMPLETA` em `backend/lib/conformidadeCfm.js`. A linha exata é a da ordem vigente; não alterar sem ordem escrita.
- Aviso de IA: "produzido com apoio de Inteligência Artificial". Nunca a palavra "sintético" no texto ao público; marcar o campo de conteúdo sintético no YouTube.
- Crédito: "Conteúdo do Portal de Saúde Mental Doutor Antônio Felipe Garabito" no card final.
- Nunca oferecer consulta, agendamento ou urgência artificial. Usar "Procure a UBS".
- Todo texto com número ou recomendação tem referência (PMID ou link oficial).

## Checagem antes de entregar
Grep por "consulta", "agende", "WhatsApp", "wa.me", "sintético" e "psiquiatra" como título. Achado: corrigir e registrar no relatório da conferência.
