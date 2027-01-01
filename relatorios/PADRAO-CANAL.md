# PADRÃO DO CANAL (fonte única dos comandos /gancho, /titulo, /legenda, /descricao, /capa, /trailer, /checar-cfm e /pauta)

Todos os comandos LEEM este arquivo. Nenhum comando copia o texto daqui para dentro de si. Ordem do Dr. de 30/12/2026 23:50 (seção 32 de `relatorios/ORDENS-DO-DR.md`).

## 1. Bloco de identificação (5 linhas, sem "na")
```
Dr. Antônio Felipe — Médico — CRM-BA 41322
Especialista em Medicina de Família e Comunidade — RQE 26638
Atua em Pronto Atendimento Psiquiátrico (PAP) e Atenção Primária à Saúde (APS)
Pós-graduação em Psiquiatria, Saúde Mental, Atenção Psicossocial, Terapia Cognitivo-Comportamental, Neuropsicologia e Medicina do Trabalho
NÃO ESPECIALISTA
```
Fonte de código: `backend/lib/identificacaoCfm.js` (`IDENTIFICACAO_COMPLETA`). Se divergir, este bloco segue o código.

## 2. Linha de crise (obrigatória em legenda, descrição e cartão final)
- `Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiátrico (onde houver)`
- Sinais físicos (dor forte no peito, falta de ar intensa, desmaio, sintoma novo que não passa): **SAMU 192 ou pronto atendimento, agora**.
- Crises que se repetem: UBS ou CAPS.

## 3. Aviso de IA (texto exato)
`Conteúdo produzido com apoio de ferramentas de inteligência artificial, com revisão e responsabilidade médica final do Dr. Antônio Felipe (Resolução CFM 2.454/2026).`

## 4. Aviso educativo
`Conteúdo educativo, não substitui consulta. Orientação geral: respeitam-se sempre os protocolos hospitalares, do Pronto Atendimento (PA) e da rede de saúde locais.`

## 5. Links do Portal
- Portal: https://www.drantoniofelipemedico.com.br
- Artigo: https://www.drantoniofelipemedico.com.br/artigo/<slug>
- Instagram oficial: https://instagram.com/doutor.antoniofelipe.smental
- Contato institucional (só e-mail): mailto:doutor.antoniofelipe.saudemental@gmail.com?subject=Contato%20mentoria%20e%20consultoria

## 6. Regras CFM (Resolução 2.336/2023) em TODOS os comandos
- Conteúdo educativo. Sem sensacionalismo, sem promessa de resultado, sem apelo ao medo, sem autopromoção.
- O Dr. NÃO é especialista: nunca "trato ansiedade/depressão", nunca oferta de consulta, agendamento ou atendimento.
- Nunca identificar paciente. Nunca pedir relato de saúde nos comentários (usar "Salve este vídeo para lembrar" ou "Envie para alguém que pode precisar").
- Suicídio e autolesão: sem método, sem local; sempre CVV 188 · SAMU 192.
- "Antônio" com acento em todo texto; "Antonio" sem acento só em URL, @, e-mail e nomes técnicos.
- Nunca "psiquiatra" como título do Dr.; nunca #psiquiatria.

## 7. Pontos de conferência
- Sem linha de crise, sem identificação ou sem aviso de IA = reprovado.
- Sem o aviso educativo, em peça com conduta, dose ou protocolo = reprovado.
- Gancho e título sem caça-clique: nada de "você não vai acreditar" ou medo.
