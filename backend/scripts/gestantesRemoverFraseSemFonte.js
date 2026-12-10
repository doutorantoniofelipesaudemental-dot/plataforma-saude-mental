/**
 * Remove, no artigo "depressao-pos-parto-ansiedade-perinatal", a frase sem fonte da ordem de 09/12/2026 (item 3, 18:00):
 *  1) a PRIMEIRA frase do parágrafo "Ansiedade também é frequente..." (com a nota 4);
 *  2) a referência Dennis CL (2017), que não sustenta a afirmação;
 *  3) renumera a nota 5 para 4 (a frase sobre antidepressivos fica).
 *
 *   node --env-file=.env backend/scripts/gestantesRemoverFraseSemFonte.js            dry-run (lê a API pública; não grava)
 *   node --env-file=.env backend/scripts/gestantesRemoverFraseSemFonte.js --aplicar   grava no banco (backup antes em backups/gestantes-AAAAMMDD-HHMM/)
 *
 * Aborta se qualquer trecho não aparecer exatamente como esperado. Não mexe em mais nada do texto.
 * Após gravar: a narração desse artigo muda de texto; a marcação de narração pendente (§D) é decisão do Dr. e não é feita aqui.
 */
const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const SLUG = 'depressao-pos-parto-ansiedade-perinatal';
const RAIZ = path.resolve(__dirname, '../..');
const aplicar = process.argv.includes('--aplicar');

const FRASE_INICIO = 'Ansiedade também é frequente: atinge cerca de uma em cada cinco gestantes e muitas mulheres no pós-parto<sup>4</sup>.';
const REF_DENNIS = /<li>Dennis CL, Falah-Hassani K, Shiri R\.[\s\S]*?<\/li>\s*/;

function contar(texto, trecho) {
  return texto.split(trecho).length - 1;
}

/** Aplica as três edições. Lança erro se o texto de partida não for o esperado. */
function transformar(conteudo) {
  if (contar(conteudo, FRASE_INICIO) !== 1) throw new Error('frase sem fonte não encontrada exatamente uma vez');
  if (contar(conteudo, '<sup>5</sup>') !== 1) throw new Error('nota 5 esperada exatamente uma vez');
  if (contar(conteudo, '<sup>4</sup>') !== 1) throw new Error('nota 4 esperada exatamente uma vez (só a da frase removida)');
  const refs = conteudo.match(new RegExp(REF_DENNIS.source, 'g')) || [];
  if (refs.length !== 1) throw new Error('referência Dennis CL 2017 esperada exatamente uma vez');

  let novo = conteudo.replace(FRASE_INICIO + ' ', '').replace(FRASE_INICIO, '');
  novo = novo.replace(REF_DENNIS, '');
  novo = novo.replace('<sup>5</sup>', '<sup>4</sup>');
  if (contar(novo, FRASE_INICIO) !== 0 || contar(novo, '<sup>5</sup>') !== 0) throw new Error('transformação incompleta');
  return novo;
}

function obterApi(slug) {
  return new Promise((ok, no) => {
    https.get(`https://www.drantoniofelipemedico.com.br/api/artigos/${slug}`, (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => { try { ok(JSON.parse(d).artigo); } catch (e) { no(e); } });
    }).on('error', no);
  });
}

(async () => {
  const doc = await obterApi(SLUG);
  if (!doc || !doc.conteudo) throw new Error('artigo não encontrado na API pública');
  const novo = transformar(doc.conteudo);
  console.log(JSON.stringify({
    modo: aplicar ? 'APLICAR' : 'DRY-RUN',
    slug: SLUG,
    caracteresAntes: doc.conteudo.length,
    caracteresDepois: novo.length,
    removido: [FRASE_INICIO, 'referência Dennis CL 2017', 'nota 5 → 4'],
  }, null, 2));
  if (!aplicar) return;

  // --aplicar: única etapa que grava. Lê o banco com MONGODB_URI (do .env local), faz backup e atualiza.
  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'drsaudemental', serverSelectionTimeoutMS: 10000 });
  try {
    const col = mongoose.connection.db.collection('artigos');
    const atual = await col.findOne({ slug: SLUG });
    if (!atual) throw new Error('artigo não encontrado no banco');
    transformar(atual.conteudo); // mesma checagem sobre o texto do banco

    const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12).replace(/^(\d{8})(\d{4})$/, '$1-$2');
    const dir = path.join(RAIZ, 'backups', `gestantes-${ts}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${SLUG}.json`), JSON.stringify(atual, null, 2));
    if (JSON.parse(fs.readFileSync(path.join(dir, `${SLUG}.json`), 'utf8')).slug !== SLUG) throw new Error('backup não confere');
    console.log(`backup ok: ${dir}`);

    const r = await col.updateOne({ slug: SLUG, conteudo: atual.conteudo }, { $set: { conteudo: transformar(atual.conteudo), atualizadoEm: new Date() } });
    if (r.modifiedCount !== 1) throw new Error(`gravação não aplicada (modificados: ${r.modifiedCount})`);
    console.log('gravado: 1 artigo.');
  } finally {
    await mongoose.disconnect();
  }
})().catch((e) => { console.error('ERRO:', e.message); process.exit(2); });
