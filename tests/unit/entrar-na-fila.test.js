const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '../../scripts/youtube/entrarNaFila.js');
const PUB = path.join(__dirname, '../../scripts/youtube/publicarYoutube.js');

function montar({ capitulos } = {}) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'fila-raiz-'));
  fs.mkdirSync(path.join(raiz, 'relatorios/youtube'), { recursive: true });
  fs.writeFileSync(path.join(raiz, 'relatorios/youtube/fila.json'), JSON.stringify({ itens: [] }), 'utf8');
  const pacote = path.join(raiz, 'carrosseis-instagram/youtube/teste-pacote');
  fs.mkdirSync(path.join(pacote, 'arquivos'), { recursive: true });
  fs.writeFileSync(path.join(pacote, 'arquivos/video.mp4'), Buffer.from('video-de-teste'));
  fs.writeFileSync(path.join(pacote, 'arquivos/legenda.srt'), '1\n00:00:00,000 --> 00:00:02,000\nTeste\n', 'utf8');
  const caps = capitulos || [{ inicio: '0:00', titulo: 'Abertura' }, { inicio: '0:30', titulo: 'Sinais' }, { inicio: '1:05', titulo: 'Tratamento' }];
  const descricao = [
    'Conteúdo do Portal de Saúde Mental Doutor Antônio Felipe Garabito', '',
    'Artigo: https://www.drantoniofelipemedico.com.br/artigo/teste', '',
    'Conteúdo produzido com apoio de Inteligência Artificial.', '',
    'Dr. Antônio Felipe — Médico — CRM-BA 41322', 'Aviso (Resolução CFM 2.454/2026): conteúdo com IA.', '',
    'Capítulos:', ...caps.map((c) => `${c.inicio} ${c.titulo}`), '',
    'Em crise: CVV 188 · SAMU 192.',
  ].join('\n');
  fs.writeFileSync(path.join(pacote, 'meta.json'), JSON.stringify({
    titulo: 'Título de teste', descricao, tags: ['teste'], slug: 'teste-pacote',
    artigo: 'https://www.drantoniofelipemedico.com.br/artigo/teste', playlist: 'Teste',
    publicarEm: '2026-11-30T08:00:00-03:00', privacidadeInicial: 'private',
    arquivos: { video: 'arquivos/video.mp4', legenda: 'arquivos/legenda.srt' }, capitulos: caps,
  }), 'utf8');
  return { raiz, pacote };
}

function rodar(raiz, pacote, extra = []) {
  // upload fixado numa segunda: a trava de slot usa o dia atual (quinta bloqueia), o que tornava o teste dependente da data
  // MONGODB_URI vazio: o teste não acessa o banco (a checagem de artigo publicado bloqueia com "falha de conexão")
  return spawnSync(process.execPath, [SCRIPT, `--pacote=${pacote}`, '--upload=2026-12-07T10:00:00-03:00', ...extra], {
    env: { ...process.env, DRS_RAIZ: raiz, MONGODB_URI: '' }, encoding: 'utf8', timeout: 20000,
  });
}
const lerFila = (raiz) => JSON.parse(fs.readFileSync(path.join(raiz, 'relatorios/youtube/fila.json'), 'utf8'));

// Ordem 55B (01/01/2027): a entrada usa as mesmas checagens do publicador. Sem texto publicado no banco, nada entra na fila.
// Sem banco no teste, o pacote completo é bloqueado (falha de conexão) e nada é gravado.
test('dry-run bloqueia pacote sem texto publicado no banco e não grava', () => {
  const { raiz, pacote } = montar();
  const r = rodar(raiz, pacote);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /não foi possível conferir o artigo no banco/);
  assert.equal(lerFila(raiz).itens.length, 0);
});

test('bloqueia pacote sem a frase de aviso de IA na descrição', () => {
  const { raiz, pacote } = montar();
  const m = JSON.parse(fs.readFileSync(path.join(pacote, 'meta.json'), 'utf8'));
  m.descricao = m.descricao.replace('Conteúdo produzido com apoio de Inteligência Artificial.', '');
  fs.writeFileSync(path.join(pacote, 'meta.json'), JSON.stringify(m), 'utf8');
  const r = rodar(raiz, pacote);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /frase de aviso de IA ausente/);
});

test('bloqueia capítulos com menos de 10 s e não começa em 0:00', () => {
  const { raiz, pacote } = montar({ capitulos: [{ inicio: '0:05', titulo: 'A' }, { inicio: '0:10', titulo: 'B' }, { inicio: '0:30', titulo: 'C' }] });
  const r = rodar(raiz, pacote);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /não começa em 0:00/);
  assert.match(r.stdout, /menos de 10 s/);
});

test('--aplicar é bloqueado sem texto publicado e a fila fica igual', () => {
  const { raiz, pacote } = montar();
  const r = rodar(raiz, pacote, ['--aplicar']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /BLOQUEADO/);
  assert.equal(lerFila(raiz).itens.length, 0);
});

// O caminho feliz (backup, aplicar, conferir, não duplicar) exige artigo publicado no banco: não roda offline.
// Ele foi conferido em execução real com um slug publicado (ver PR); aqui só se prova que o bloqueio não grava nada.
test('backup e aplicar sem texto publicado não gravam na fila nem criam backup', () => {
  const { raiz, pacote } = montar();
  assert.equal(rodar(raiz, pacote, ['--backup']).status, 1);
  assert.equal(rodar(raiz, pacote, ['--aplicar']).status, 1);
  assert.equal(lerFila(raiz).itens.length, 0);
  assert.equal(fs.existsSync(path.join(raiz, 'backups/youtube-fila')), false);
});

test('publicador encerra a conexão com o banco quando nada está devido', () => {
  const src = fs.readFileSync(PUB, 'utf8');
  const i = src.indexOf("log('nada devido agora.')");
  assert.ok(i > 0, 'trecho "nada devido agora" não encontrado');
  const trecho = src.slice(i - 80, i + 80);
  assert.match(trecho, /mongoose\.disconnect\(\)/);
});

// Ordem 55A (02/01/2027): o slug é o do artigo; o id é único por vídeo. Dois vídeos do mesmo artigo não colidem.
test('dois pacotes com o mesmo slug de artigo geram ids diferentes (id por vídeo, não por artigo)', () => {
  const { raiz, pacote } = montar();
  const pacote2 = path.join(path.dirname(pacote), 'teste-pacote-2');
  fs.cpSync(pacote, pacote2, { recursive: true });
  const id1 = (rodar(raiz, pacote).stdout.match(/"id": "([^"]+)"/) || [])[1];
  const id2 = (rodar(raiz, pacote2).stdout.match(/"id": "([^"]+)"/) || [])[1];
  assert.equal(id1, 'longo-teste-pacote');
  assert.equal(id2, 'longo-teste-pacote-2');
  assert.notEqual(id1, id2);
});
