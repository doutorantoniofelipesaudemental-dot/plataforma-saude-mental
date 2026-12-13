/**
 * Troca a frase de ansiedade no artigo "depressao-pos-parto-ansiedade-perinatal" por uma versão com a fonte da nota 4
 * (ordem de 12/12/2026 23:15). A nota 4 é Dennis CL, Falah-Hassani K, Shiri R. Br J Psychiatry 2017;210(5):315-323,
 * DOI 10.1192/bjp.bp.116.187179. Não remove a referência nem altera a nota 5.
 *
 * Substitui SÓ a frase da nota 4 (a sentença seguinte, com a nota 5, fica).
 *
 *   node --env-file=.env backend/scripts/gestantesFraseComFonte.js            dry-run (lê a API pública; não grava)
 *   node --env-file=.env backend/scripts/gestantesFraseComFonte.js --aplicar   grava no banco (backup antes em backups/gestantes-frase-AAAAMMDD-HHMM/)
 *
 * Só o Dr. roda --aplicar. Aborta se qualquer trecho não aparecer exatamente como esperado.
 * PMID 28302701: NÃO conferido na PubMed no momento da escrita deste script; confirmar antes do --aplicar.
 * Após gravar: a narração desse artigo muda de texto; a marcação de narração pendente (§D) é decisão do Dr.
 */
const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const SLUG = 'depressao-pos-parto-ansiedade-perinatal';
const RAIZ = path.resolve(__dirname, '../..');
const aplicar = process.argv.includes('--aplicar');

const FRASE_ATUAL = 'Ansiedade também é frequente: atinge cerca de uma em cada cinco gestantes e muitas mulheres no pós-parto<sup>4</sup>.';
const FRASE_NOVA = 'Sintomas de ansiedade também são frequentes: atingem cerca de uma em cada cinco gestantes e cerca de 15% das mulheres nos primeiros seis meses após o parto<sup>4</sup>.';
const REF_DENNIS = 'Dennis CL, Falah-Hassani K, Shiri R.';

function contar(texto, trecho) {
  return texto.split(trecho).length - 1;
}

/** Troca a frase. Lança erro se algum trecho não estiver exatamente como esperado. */
function transformar(conteudo) {
  if (contar(conteudo, FRASE_ATUAL) !== 1) throw new Error('frase atual não encontrada exatamente uma vez');
  if (contar(conteudo, '<sup>4</sup>') !== 1) throw new Error('nota 4 esperada exatamente uma vez');
  if (contar(conteudo, '<sup>5</sup>') !== 1) throw new Error('nota 5 esperada exatamente uma vez');
  if (contar(conteudo, REF_DENNIS) !== 1) throw new Error('referência Dennis CL 2017 esperada exatamente uma vez');
  const novo = conteudo.replace(FRASE_ATUAL, FRASE_NOVA);
  if (contar(novo, FRASE_NOVA) !== 1) throw new Error('transformação incompleta');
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
    antes: FRASE_ATUAL,
    depois: FRASE_NOVA,
    caracteresAntes: doc.conteudo.length,
    caracteresDepois: novo.length,
  }, null, 2));
  if (!aplicar) return;

  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'drsaudemental', serverSelectionTimeoutMS: 10000 });
  try {
    const col = mongoose.connection.db.collection('artigos');
    const atual = await col.findOne({ slug: SLUG });
    if (!atual) throw new Error('artigo não encontrado no banco');
    transformar(atual.conteudo);

    const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12).replace(/^(\d{8})(\d{4})$/, '$1-$2');
    const dir = path.join(RAIZ, 'backups', `gestantes-frase-${ts}`);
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
