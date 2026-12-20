/**
 * Entrada dos Reels da série na fila redes_v2 (ordem do Dr. Antônio, 16/12/2026).
 *   node backend/scripts/redes/entrarReelsSerie.js --pasta=<pacotes>            -> dry-run (padrão, só leitura)
 *   node backend/scripts/redes/entrarReelsSerie.js --pasta=<pacotes> --backup   -> copia as entradas atuais para backups/ (SHA-256)
 *   node backend/scripts/redes/entrarReelsSerie.js --pasta=<pacotes> --aplicar  -> grava (exige backup de hoje)
 * Cada pacote: <pasta>/<cap>/meta.json (tipo "reel") + legenda.txt. Sem imagens; a checagem é do vídeo.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const db = require('../../lib/db');
const { enviarParaBanco } = require('../../lib/redesV2/fila');
const { partesDoPacote, montarEntradaReel, problemasReel } = require('../../lib/redesV2/reelEntrada');

// Backups e pacotes ficam na pasta principal (ignorados pelo Git), não na worktree.
const RAIZ = process.env.DRS_RAIZ || 'C:/DRSAUDEMENTAL';
const args = process.argv.slice(2);
const opt = (nome, padrao) => { const a = args.find((x) => x.startsWith(`--${nome}=`)); return a ? a.split('=').slice(1).join('=') : padrao; };
const pasta = path.resolve(opt('pasta', path.join(RAIZ, '.tmp/estreia-serie-reels')));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const brt = (iso) => new Date(new Date(iso).getTime() - 3 * 3600e3).toISOString().replace('T', ' ').slice(0, 16) + ' BRT';

function pacotes() {
  return fs.readdirSync(pasta).map((n) => path.join(pasta, n)).filter((d) => fs.existsSync(path.join(d, 'meta.json')))
    .map((d) => {
      const meta = JSON.parse(fs.readFileSync(path.join(d, 'meta.json'), 'utf8'));
      const partes = partesDoPacote(fs.readFileSync(path.join(d, 'legenda.txt'), 'utf8'));
      return { dir: d, meta, doc: montarEntradaReel(meta, partes.legenda, partes.alt) };
    })
    .filter((x) => x.meta.tipo === 'reel');
}

async function dryRun() {
  const col = (n) => db.connection ? db.connection.db.collection(n) : require('mongoose').connection.db.collection(n);
  let ok = true;
  console.log('ENTRADA DE REELS (dry-run; nada gravado)\n');
  for (const { meta, doc, dir } of pacotes()) {
    const problemas = problemasReel(doc);
    const art = await col('artigos').findOne({ slug: doc.slug }, { projection: { publicado: 1 } });
    if (!art || art.publicado !== true) problemas.push('texto de origem não está publicado no site');
    if (meta.videoLocal && sha(meta.videoLocal) !== doc.checagem.videoSha256) problemas.push('vídeo local diferente do checado');
    const atual = await col('redes_v2').findOne({ _id: doc._id }, { projection: { status: 1 } });
    if (atual && atual.status === 'publicado') problemas.push('já publicado (não regrava)');
    if (problemas.length) ok = false;
    console.log(`${doc._id}\n  rede: Instagram Reels\n  data/hora: ${brt(doc.dataSugerida)}\n  vídeo: ${doc.videoUrl}\n  hash vídeo: ${doc.checagem.videoSha256.slice(0, 12)}\n  pasta: ${path.relative(RAIZ, dir) || dir}\n  problemas: ${problemas.length ? problemas.join(' | ') : 'nenhum'}\n`);
  }
  console.log(ok ? 'DRY-RUN OK: todas as entradas passam.' : 'DRY-RUN COM PROBLEMAS: nada será gravado.');
  return ok;
}

async function backup() {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, ''); // AAAAMMDDHHMM (UTC)
  const dest = path.join(RAIZ, 'backups', `redes-v2-reels-${stamp}`);
  fs.mkdirSync(dest, { recursive: true });
  const ids = pacotes().map((x) => x.doc._id);
  const col = require('mongoose').connection.db.collection('redes_v2');
  const docs = await col.find({ _id: { $in: ids } }).toArray();
  const arq = path.join(dest, 'redes_v2-reels.json');
  fs.writeFileSync(arq, JSON.stringify(docs, null, 2), 'utf8');
  const lido = JSON.parse(fs.readFileSync(arq, 'utf8')).length;
  fs.writeFileSync(path.join(dest, 'SHA256.txt'), `${sha(arq)}  redes_v2-reels.json\n`, 'utf8');
  console.log(`BACKUP: ${docs.length} entrada(s) atual(is) de ${ids.length} em ${path.relative(RAIZ, dest)} (arquivo abre: ${lido} registros)`);
  return dest;
}

function backupDeHoje() {
  const hoje = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const base = path.join(RAIZ, 'backups');
  return fs.existsSync(base) && fs.readdirSync(base).some((n) => n.startsWith(`redes-v2-reels-${hoje}`));
}

(async () => {
  await db.connect();
  const modo = args.includes('--aplicar') ? 'aplicar' : args.includes('--backup') ? 'backup' : 'dry-run';
  if (modo === 'dry-run') { const ok = await dryRun(); process.exit(ok ? 0 : 1); }
  if (modo === 'backup') { await backup(); process.exit(0); }
  if (!backupDeHoje()) { console.log('ABORTADO: sem backup de hoje. Rode com --backup antes.'); process.exit(3); }
  const ok = await dryRun();
  if (!ok) { console.log('ABORTADO: dry-run com problemas.'); process.exit(1); }
  console.log(JSON.stringify(await enviarParaBanco(pasta), null, 2));
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(2); });
