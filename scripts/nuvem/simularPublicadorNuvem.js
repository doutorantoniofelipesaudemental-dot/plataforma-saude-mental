/**
 * PUBLICADOR NA NUVEM — SOMENTE SIMULAÇÃO (PR 1 de 2).
 *   node scripts/nuvem/simularPublicadorNuvem.js            -> simula (padrão)
 *   node scripts/nuvem/simularPublicadorNuvem.js --aplicar  -> recusado nesta versão
 * Lê publicacao-nuvem/fila.json (versionada, sem segredos), calcula o hash local
 * dos arquivos e imprime o plano. Não publica, não agenda, não lê .env nem chaves.
 * Não há cron: o workflow é só manual (workflow_dispatch).
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { planejarFila } = require('./planoPublicacao');

const RAIZ = path.resolve(__dirname, '..', '..');
const FILA = path.join(RAIZ, 'publicacao-nuvem', 'fila.json');

function sha256Arquivo(caminho) {
  if (!caminho || !fs.existsSync(caminho)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(caminho)).digest('hex');
}

function main(argv = process.argv.slice(2)) {
  if (argv.includes('--aplicar')) {
    console.error('RECUSADO: --aplicar não existe nesta versão. A subida real entra em PR próprio, depois do R2 pronto e de ordem escrita do Dr.');
    return 3;
  }
  if (!fs.existsSync(FILA)) {
    console.log('Fila vazia: publicacao-nuvem/fila.json não existe.');
    return 0;
  }
  const fila = JSON.parse(fs.readFileSync(FILA, 'utf8'));
  const hashes = {};
  for (const it of fila.itens || []) {
    hashes[it.id] = sha256Arquivo(it.arquivo ? path.join(RAIZ, it.arquivo) : null);
  }
  const ambiente = {
    YOUTUBE_PUBLICACAO_ATIVA: process.env.YOUTUBE_PUBLICACAO_ATIVA,
    REDES_PUBLICACAO_ATIVA: process.env.REDES_PUBLICACAO_ATIVA,
  };
  const r = planejarFila(fila, { hashes, ambiente });
  console.log(`SIMULAÇÃO (nada foi publicado). Itens: ${r.total} · prontos: ${r.prontos}`);
  for (const p of r.planos) {
    console.log(`- ${p.id}: ${p.situacao}${p.motivos.length ? ' — ' + p.motivos.join('; ') : ''}`);
  }
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { main, sha256Arquivo };
