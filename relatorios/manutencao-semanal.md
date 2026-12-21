# Manutenção semanal — 21/12/2026

Worktree: `chore/manutencao-20261221` · sem push, PR ou merge.

## Feito
- **Portão completo** (`npm run portao`): APROVADO → `relatorios/portao-20261221-1739.md`. Auditoria geral OK, tripla checagem 0 itens/0 falhas, endpoints YouTube OK, build OK, unitários OK, e2e 31/31.

## Bloqueado (ambiente da worktree)
A worktree não tem `.env` nem os arquivos ignorados do estado (`relatorios/ESTADO-GERAL.md`, `relatorios/youtube/fila.json`, `relatorios/linkedin/fila.json`, `relatorios/narracao-progresso.md`). Por isso:
1. **rotina-semanal**: falhou — `ERRO: The uri parameter to openUri() must be a string, got "undefined"` (MongoDB sem URI). Nada gravado em `relatorios/rotina-AAAAMMDD.md`.
2. **Órfãs do Blob (grupos c/d)**: dry-run falhou — `ERRO: ADMIN_TOKEN ausente no .env`. Nada removido.
3. **youtube-reprovados**: não executado — `relatorios/youtube/fila.json` ausente na worktree (e script de correção depende do estado da pasta principal).
4. **lote-narracao**: não executado — depende de MongoDB e de `relatorios/narracao-progresso.md` (ausente). EBUSY não foi testado.
5. **agendar-linkedin**: não executado — não há como confirmar sessão do Chrome nesta worktree e a fila `relatorios/linkedin/fila.json` está ausente. Nenhuma tentativa de login.
6. **Conferências com data futura**: nenhuma identificada. As conferências 19/10 e 26/10 são de datas passadas (hoje 21/12/2026).

Observação: o portão reportou auditoria "ok", mas sem `.env` as checagens que dependem do banco podem não ter rodado de fato. Não tratar a auditoria como completa até a rotina rodar com o `.env` da pasta principal.

## Para destravar (decisão/ação do Dr. Antônio)
- Rodar a rotina na pasta principal, onde estão `.env` e o estado: `npm run rotina-semanal` (em `C:\DRSAUDEMENTAL`), e depois `npm run blob:orfas -- --dry-run`.
- Ou autorizar que esta sessão leia o estado da pasta principal (hoje bloqueado pelas permissões de diretório).

## Aguardando decisão
- Nada aprovado, publicado ou removido nesta execução.

STATUS: PARAR rotina-semanal, órfãs do Blob, reprovados do YouTube, narrações e LinkedIn não executados: worktree sem .env e sem estado ignorado (MongoDB/ADMIN_TOKEN ausentes). Portão completo APROVADO.
