---
name: checar-cfm
description: Comando /checar-cfm [arquivo]. Revisa título, legenda, descrição, capa e roteiro contra o padrão do canal e a orientação clínica, lista os erros com a correção. Rodar ANTES de pedir OK do chat. Usar em qualquer texto de peça do canal.
---
Antes de checar, leia `relatorios/PADRAO-CANAL.md` por inteiro.

1. Leia o arquivo indicado (ou o texto colado). Não leia o `.env` nem segredos.
2. Rode a checagem determinística primeiro, para não gastar leitura: `node -e` com `backend/lib/conformidadeCfm.js` (`faltasConformidade`) sobre o texto. Registre o resultado.
3. Confira manualmente o que o código não cobre:
   - linha de crise exata (seção 2), com "Pronto Atendimento Psiquiátrico (onde houver)";
   - identificação de 5 linhas (seção 1), sem "na" no texto de crise;
   - aviso de IA exato (seção 3) e aviso educativo (seção 4);
   - "Antônio" com acento; nenhuma oferta de consulta; nenhum "psiquiatra" como título; sem #psiquiatria;
   - sensacionalismo, promessa, apelo ao medo ou pedido de relato nos comentários;
   - suicídio ou autolesão sem método e sem local, com CVV 188 · SAMU 192.
4. Saída: tabela com item, situação (OK ou ERRO) e correção proposta. Se houver ERRO, a peça NÃO segue para o chat até corrigida. Terminar com: "REPROVADO" ou "APROVADO PARA O CHAT (aprovação do Dr. ainda necessária)".

Nunca aprovar sozinho texto com dose, conduta ou diagnóstico: marcar para o revisor-ético e para o Dr.
