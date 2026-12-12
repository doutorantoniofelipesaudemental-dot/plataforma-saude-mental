/**
 * Troca SÓ o título de 2 artigos para "pessoa idosa" (ordens de 11/12/2026 20:50 e 20:55). Slugs e demais campos não mudam.
 *   depressao-no-idoso: "Depressão no idoso não é..." → "Depressão na pessoa idosa não é..."
 *   envelhecimento-ativo-isolamento-social: "Saúde mental na terceira idade: ..." → "Saúde mental da pessoa idosa: ..."
 *
 *   node --env-file=.env backend/scripts/tituloPessoaIdosa.js            dry-run (lê a API pública; não grava)
 *   node --env-file=.env backend/scripts/tituloPessoaIdosa.js --aplicar   grava no banco (backup antes em backups/titulo-pessoa-idosa-AAAAMMDD-HHMM/)
 *
 * Só o Dr. roda --aplicar. Aborta se o título atual não for exatamente o esperado.
 * Depois de gravar, as capas desses 2 artigos precisam ser refeitas (fora deste script).
 */
const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const RAIZ = path.resolve(__dirname, '../..');
const aplicar = process.argv.includes('--aplicar');

const ALTERACOES = [
  {
    slug: 'depressao-no-idoso',
    de: 'Depressão no idoso não é "coisa da idade": como ela aparece, por que passa despercebida e o tratamento que funciona',
    para: 'Depressão na pessoa idosa não é "coisa da idade": como ela aparece, por que passa despercebida e o tratamento que funciona',
  },
  {
    slug: 'envelhecimento-ativo-isolamento-social',
    de: 'Saúde mental na terceira idade: isolamento social e preservação emocional',
    para: 'Saúde mental da pessoa idosa: isolamento social e preservação emocional',
  },
];

/** Devolve o novo título. Lança erro se o título de partida não for exatamente o esperado. */
function transformarTitulo(tituloAtual, alteracao) {
  if (tituloAtual !== alteracao.de) throw new Error(`título de ${alteracao.slug} diferente do esperado`);
  return alteracao.para;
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

async function dryRun() {
  const linhas = [];
  for (const alt of ALTERACOES) {
    const doc = await obterApi(alt.slug);
    if (!doc) throw new Error(`artigo ${alt.slug} não encontrado na API pública`);
    const novo = transformarTitulo(doc.titulo, alt);
    linhas.push({ slug: alt.slug, de: alt.de, para: novo });
  }
  return linhas;
}

async function principal() {
  const previa = await dryRun();
  console.log(JSON.stringify({ modo: aplicar ? 'APLICAR' : 'DRY-RUN', alteracoes: previa }, null, 2));
  if (!aplicar) return;

  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'drsaudemental', serverSelectionTimeoutMS: 10000 });
  try {
    const col = mongoose.connection.db.collection('artigos');
    const atuais = [];
    for (const alt of ALTERACOES) {
      const atual = await col.findOne({ slug: alt.slug });
      if (!atual) throw new Error(`artigo ${alt.slug} não encontrado no banco`);
      transformarTitulo(atual.titulo, alt);
      atuais.push(atual);
    }

    const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12).replace(/^(\d{8})(\d{4})$/, '$1-$2');
    const dir = path.join(RAIZ, 'backups', `titulo-pessoa-idosa-${ts}`);
    fs.mkdirSync(dir, { recursive: true });
    for (const atual of atuais) fs.writeFileSync(path.join(dir, `${atual.slug}.json`), JSON.stringify(atual, null, 2));
    for (const atual of atuais) {
      if (JSON.parse(fs.readFileSync(path.join(dir, `${atual.slug}.json`), 'utf8')).slug !== atual.slug) throw new Error('backup não confere');
    }
    console.log(`backup ok: ${dir}`);

    for (const alt of ALTERACOES) {
      const atual = atuais.find((x) => x.slug === alt.slug);
      const r = await col.updateOne({ slug: alt.slug, titulo: atual.titulo }, { $set: { titulo: alt.para, atualizadoEm: new Date() } });
      if (r.modifiedCount !== 1) throw new Error(`gravação não aplicada em ${alt.slug} (modificados: ${r.modifiedCount})`);
    }
    console.log(`gravados: ${ALTERACOES.length} artigos (só o título).`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) principal().catch((e) => { console.error('ERRO:', e.message); process.exit(2); });

module.exports = { transformarTitulo, ALTERACOES };
