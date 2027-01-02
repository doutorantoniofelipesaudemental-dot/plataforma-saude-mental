/**
 * Trava diária das tarefas DrSM-* (plantão, 19/10/2026). Feita pelo agendar-tarefas-windows.ps1:
 *   node --env-file=.env scripts/travaDiaria.js <NomeDaTarefa> <script.js> [args]
 * Roda o comando; se ele já deu certo hoje (dia de Salvador), não roda de novo.
 * A trava só é gravada quando o comando termina com código 0 E fez algo (ver deveGravarTrava).
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RAIZ = path.resolve(__dirname, '..');
const PASTA = path.join(RAIZ, 'relatorios/logs-agendador');
// Publicador sem item vencido: sai com código 0 e não fez nada. Não pode travar o dia, senão o horário
// seguinte (quando o item vence) é pulado. Caso do Short do cap. 1, 18/12/2026: run de 17:37 travou o dia.
const SEM_TRABALHO = /nada devido agora/;

function deveGravarTrava(status, saida) {
  return status === 0 && !SEM_TRABALHO.test(saida || '');
}

function main(argv) {
  // As tarefas do Agendador rodam sem --env-file: carrega o .env aqui para o processo filho herdar as variáveis
  // (sem isso, montarFila.js caía com "uri ... got undefined" e saía com código 2). Ausente = segue sem erro.
  try { process.loadEnvFile(path.join(RAIZ, '.env')); } catch { /* sem .env: o próprio comando decide */ }
  const [tarefa, ...comando] = argv;

  if (!tarefa || !comando.length) {
    console.error('uso: node scripts/travaDiaria.js <NomeDaTarefa> <script.js> [args]');
    return 2;
  }

  const arquivo = path.join(PASTA, `${tarefa}.dia`);
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const jaFeitoHoje = () => {
    try { return fs.readFileSync(arquivo, 'utf8').trim() === hoje; } catch { return false; }
  };

  if (jaFeitoHoje()) {
    console.log(`${tarefa}: já deu certo hoje (${hoje}). Nada feito.`);
    return 0;
  }

  const r = spawnSync(process.execPath, comando, { cwd: RAIZ, encoding: 'utf8' });
  // Repassa a saída para o log do Agendador (antes era herdada direto; agora é lida para decidir a trava).
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (deveGravarTrava(r.status, r.stdout)) {
    fs.mkdirSync(PASTA, { recursive: true });
    fs.writeFileSync(arquivo, hoje, 'utf8');
  }
  return r.status ?? 1;
}

module.exports = { deveGravarTrava, SEM_TRABALHO };

if (require.main === module) process.exitCode = main(process.argv.slice(2));
