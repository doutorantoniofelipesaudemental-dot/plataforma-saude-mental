/**
 * Publica o branch atual SÓ depois de o portão aprovar (ordem de 21/10/2026).
 *   node scripts/publicarBranch.js            roda o portão; se APROVADO, faz push e abre (ou atualiza) o PR
 *   node scripts/publicarBranch.js --so-portao roda o portão e mostra o resultado, sem push nem PR
 * Regra: push e PR nunca acontecem sem "PORTÃO APROVADO" no resultado E código de saída 0.
 * Falha de infraestrutura (DNS, banco fora, rede caiu): espera 5 min e repete o portão até 2 vezes.
 * Se persistir, registra "falha de infraestrutura" e NÃO abre PR.
 * Queda do processo do portão (crash ou código de saída anormal, sem relatório e sem teste reprovado) (ordem de 31/10/2026):
 * repete UMA vez. Teste reprovado nunca repete. Cair duas vezes: "não publicado", com a saída completa em relatorios/logs/.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { lerSincronia } = require('./lib/branchSincronizado');
const { adquirirTrava, liberarTrava } = require('./trava-portao');
const { decidirRemoverWorktree } = require('./lib/worktreeLimpo');
const { prepararDependencias } = require('./lib/dependencias');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..');

// Regra de 28/10/2026: após publicar, remove os OUTROS worktrees do mesmo branch se estiverem limpos e iguais ao remoto.
// O worktree em que este comando roda não é removido aqui (não dá para apagar a pasta em uso); o merge-seguro e o pronto-para-merge cuidam dele.
function removerOutrosWorktrees(branch) {
  const git = (...a) => spawnSync('git', a, { cwd: RAIZ, encoding: 'utf8' });
  const norm = (p) => String(p).split(String.fromCharCode(92)).join('/').replace(/\/+$/, '').toLowerCase();
  const blocos = (git('worktree', 'list', '--porcelain').stdout || '').split(/\n\s*\n/);
  const remoto = (git('rev-parse', `origin/${branch}`).stdout || '').trim();
  for (const bloco of blocos) {
    const caminho = ((bloco.match(/^worktree (.+)$/m) || [])[1] || '').trim();
    const ramo = (bloco.match(/^branch refs\/heads\/(.+)$/m) || [])[1];
    if (!caminho || ramo !== branch || norm(caminho) === norm(RAIZ)) continue;
    const sujo = (spawnSync('git', ['status', '--porcelain'], { cwd: caminho, encoding: 'utf8' }).stdout || '').trim() !== '';
    const headLocal = (spawnSync('git', ['rev-parse', 'HEAD'], { cwd: caminho, encoding: 'utf8' }).stdout || '').trim();
    const dec = decidirRemoverWorktree({ caminho, arvoreLimpa: !sujo, headLocal, headRemoto: remoto });
    // Regra de 28/10/2026 (ensaio): não remove worktree automaticamente (pode estar em uso). Só avisa com o comando exato.
    if (dec.remover) console.log(`Worktree mantido (limpo e igual ao remoto; remover à mão quando não estiver em uso): git worktree remove "${caminho}"`);
    else console.log(`Worktree mantido: ${dec.motivo}`);
  }
}
const ESPERA_MS = 5 * 60 * 1000;
const MAXIMO_REPETICOES = 2;
const MAXIMO_QUEDAS = 1;
const REGEX_APROVADO = /PORTÃO APROVADO · relatório: (.+)$/m;
const REGEX_RELATORIO = /PORTÃO (?:APROVADO|REPROVADO) · relatório: (.+)$/m;
const REGEX_INFRA = /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|getaddrinfo|rede caiu|falha de conexão/i;
// Lição de 30/10/2026: um erro de carregamento (Node sem relatório) saía só com as últimas linhas da pilha ("at Module.load",
// "Node.js v26.8.1"), sem a mensagem. Agora a primeira linha de erro é extraída da saída completa e reportada.
const REGEX_ERRO = /^(\w*Error(?: \[[A-Z_]+\])?: .*)$/m;
const REGEX_NODE_CRASH = /^Node\.js v\d+/m;
// Teste reprovado (node --test: "# fail N" ou "not ok"). Teste reprovado nunca é queda do processo.
const REGEX_TESTE_REPROVADO = /^# fail [1-9]|^not ok /m;

// Função pura: o portão terminou com erro sem gerar relatório (crash do Node, erro de módulo, sintaxe).
// Devolve a mensagem do erro, ou null se o portão gerou relatório ou saiu sem erro.
function resumirFalhaSemRelatorio(saida, codigo) {
  const texto = String(saida || '');
  if (codigo === 0 || REGEX_RELATORIO.test(texto)) return null;
  const erro = texto.match(REGEX_ERRO);
  if (!erro && !REGEX_NODE_CRASH.test(texto)) return null;
  return { mensagem: erro ? erro[1].trim() : 'erro sem mensagem (ver relatorios/logs/portao-falha-*.log)' };
}

// Função pura: queda do processo do portão = código diferente de 0, sem relatório e sem teste reprovado.
function ehQueda(saida, codigo) {
  const texto = String(saida || '');
  if (codigo === 0) return false;
  if (REGEX_RELATORIO.test(texto) || REGEX_TESTE_REPROVADO.test(texto)) return false;
  return true;
}

// Função pura: decide pela saída e pelo código de saída. Só aprova com as duas condições.
function decidirPelaSaida(saida, codigo) {
  const texto = String(saida || '');
  const achado = texto.match(REGEX_APROVADO);
  if (codigo === 0 && achado && !/PORTÃO REPROVADO/.test(texto)) {
    return { aprovado: true, relatorio: achado[1].trim(), motivo: 'portão aprovado' };
  }
  const infra = REGEX_INFRA.test(texto);
  const relatorio = texto.match(REGEX_RELATORIO);
  const semRelatorio = resumirFalhaSemRelatorio(texto, codigo);
  const queda = ehQueda(texto, codigo);
  const motivoQueda = semRelatorio
    ? `portão terminou com erro antes do relatório: ${semRelatorio.mensagem}`
    : `portão caiu sem relatório (código ${codigo})`;
  return {
    aprovado: false,
    relatorio: relatorio ? relatorio[1].trim() : null,
    infra,
    queda,
    falhaSemRelatorio: semRelatorio ? semRelatorio.mensagem : null,
    motivo: infra ? 'falha de infraestrutura' : queda ? motivoQueda : 'portão reprovado (ver o relatório)',
  };
}

// Função pura: a sequência completa. Dependências entram como parâmetro (testável sem rede nem git).
async function publicar({ rodarPortao, empurrar, abrirOuAtualizarPR, esperar = async () => {}, log = () => {} }) {
  let ultima = null;
  let esperasInfra = 0;
  let quedas = 0;
  let tentativas = 0;
  for (;;) {
    tentativas++;
    const { saida, codigo } = await rodarPortao();
    ultima = decidirPelaSaida(saida, codigo);
    log(`Tentativa ${tentativas} do portão: ${ultima.aprovado ? `aprovado (${ultima.relatorio})` : ultima.motivo}`);
    if (ultima.aprovado) {
      await empurrar();
      const pr = await abrirOuAtualizarPR();
      return { publicado: true, pr, relatorio: ultima.relatorio, motivo: ultima.motivo, tentativas };
    }
    if (ultima.infra) {
      if (esperasInfra >= MAXIMO_REPETICOES) break;
      esperasInfra++;
      log(`Falha de infraestrutura na tentativa ${tentativas}. Espero 5 min e repito.`);
      await esperar(ESPERA_MS);
      continue;
    }
    if (ultima.queda) {
      if (quedas >= MAXIMO_QUEDAS) break;
      quedas++;
      log(`Queda do portão na tentativa ${tentativas}. Repito uma vez.`);
      continue;
    }
    break;
  }
  log(`NÃO publicado após ${tentativas} tentativa(s): ${ultima.motivo}${ultima.relatorio ? ` (relatório: ${ultima.relatorio})` : ''}`);
  return { publicado: false, motivo: ultima.motivo, relatorio: ultima.relatorio, tentativas };
}

// Lado real: git, gh e o portão. Usado só pela linha de comando.
// Só o npm, no Windows, precisa de shell (é npm.cmd). git e gh rodam sem shell: com shell, o texto do
// título e do corpo do PR é colado sem aspas e o gh lê parte dele como opção (falhou em 21/10/2026).
function precisaShell(cmd, plataforma) {
  return cmd === 'npm' && plataforma === 'win32';
}

function executar(cmd, args, opcoes = {}) {
  const r = spawnSync(cmd, args, { cwd: RAIZ, encoding: 'utf8', shell: precisaShell(cmd, process.platform), ...opcoes });
  return { saida: `${r.stdout || ''}${r.stderr || ''}`, codigo: r.status };
}

function branchAtual() {
  return executar('git', ['rev-parse', '--abbrev-ref', 'HEAD']).saida.trim();
}

function rodarPortaoReal() {
  const r = executar('npm', ['run', 'portao'], { maxBuffer: 64 * 1024 * 1024 });
  const falha = resumirFalhaSemRelatorio(r.saida, r.codigo);
  if (falha || ehQueda(r.saida, r.codigo)) {
    // Saída completa guardada para diagnóstico (relatorios/logs é ignorado pelo Git); o terminal mostra a mensagem.
    const pasta = path.join(RAIZ, 'relatorios', 'logs');
    fs.mkdirSync(pasta, { recursive: true });
    const arq = path.join(pasta, `portao-falha-${new Date().toISOString().replace(/[:.]/g, '-')}.log`);
    fs.writeFileSync(arq, r.saida, 'utf8');
    const mensagem = falha ? falha.mensagem : `queda do processo (código ${r.codigo})`;
    process.stdout.write(`PORTÃO SEM RELATÓRIO: ${mensagem}\nSaída completa: ${path.relative(RAIZ, arq)}\n`);
  }
  process.stdout.write(r.saida.split('\n').slice(-6).join('\n') + '\n');
  return r;
}

function empurrarReal(branch) {
  const r = executar('git', ['push', '-u', 'origin', branch]);
  if (r.codigo !== 0) throw new Error(`push falhou: ${r.saida.slice(-300)}`);
}

function abrirOuAtualizarPRReal(branch) {
  const lista = executar('gh', ['pr', 'list', '--head', branch, '--state', 'open', '--json', 'number', '--jq', '.[0].number']);
  const numero = lista.saida.trim();
  if (numero) return `PR #${numero} (já existia; atualizado pelo push)`;
  const assunto = executar('git', ['log', '-1', '--format=%s']).saida.trim();
  const corpo = 'Publicado por scripts/publicarBranch.js somente após o portão APROVADO.\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)';
  const novo = executar('gh', ['pr', 'create', '--base', 'main', '--head', branch, '--title', assunto, '--body', corpo]);
  if (novo.codigo !== 0) throw new Error(`gh pr create falhou: ${novo.saida.slice(-300)}`);
  return novo.saida.trim().split('\n').pop();
}

module.exports = { decidirPelaSaida, resumirFalhaSemRelatorio, ehQueda, publicar, precisaShell, ESPERA_MS, MAXIMO_REPETICOES, MAXIMO_QUEDAS };

if (require.main === module) {
  (async () => {
    const soPortao = process.argv.includes('--so-portao');
    const branch = branchAtual();
    // Lição de 23/10/2026: local e remoto no mesmo commit antes de qualquer portão (evita aprovar código velho).
    const sincronia = lerSincronia(RAIZ);
    if (!sincronia.ok) { console.log(`NÃO APROVADO: ${sincronia.motivo}`); process.exitCode = 1; return; }
    // Um portão por vez (ordem de 23/10/2026): trava com PID e hora na pasta principal do repositório.
    const trava = adquirirTrava();
    if (!trava.ok) { console.log(`NÃO APROVADO: ${trava.motivo}. Espere o outro portão terminar.`); process.exitCode = 1; return; }
    if (trava.aviso) console.log(trava.aviso);
    process.on('exit', () => liberarTrava());
    console.log(`Branch: ${branch}. Rodando o portão antes de qualquer push.`);
    // Regra de 28/10/2026: npm ci sozinho onde falta node_modules (worktree novo), antes do portão. Atalho não é seguido.
    try {
      for (const p of prepararDependencias(RAIZ)) console.log(`Dependências ${path.relative(RAIZ, p.dir) || '.'}: ${p.acao}${p.motivo ? ` (${p.motivo})` : ''}`);
    } catch (e) { console.log(`NÃO APROVADO: ${e.message}`); process.exitCode = 1; return; }
    if (soPortao) {
      const r = rodarPortaoReal();
      const d = decidirPelaSaida(r.saida, r.codigo);
      console.log(d.aprovado ? `APROVADO: ${d.relatorio}` : `NÃO APROVADO: ${d.motivo}`);
      process.exitCode = d.aprovado ? 0 : 1;
      return;
    }
    const res = await publicar({
      rodarPortao: async () => rodarPortaoReal(),
      empurrar: async () => empurrarReal(branch),
      abrirOuAtualizarPR: async () => abrirOuAtualizarPRReal(branch),
      esperar: (ms) => new Promise((ok) => setTimeout(ok, ms)),
      log: (m) => console.log(m),
    });
    if (res.publicado) {
      console.log(`Publicado: ${res.pr}`);
      removerOutrosWorktrees(branch);
    }
    else process.exitCode = 1;
  })().catch((e) => { console.error('ERRO:', e.message.slice(0, 300)); process.exitCode = 1; });
}
