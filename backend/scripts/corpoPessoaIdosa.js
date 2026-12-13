/**
 * Troca a terminologia "pessoa idosa" no CORPO de 2 artigos (ordem de 11/12/2026 20:50 e 05:45 de 12/12).
 * Lei 14.423/2022: "pessoa idosa"; evitar "o idoso" como substantivo, "terceira idade".
 * Só o campo conteúdo. Slugs, títulos e demais campos não mudam. Cada trecho é conferido: se o texto de partida
 * não aparecer exatamente o número esperado de vezes, o script aborta sem gravar.
 *
 *   node --env-file=.env backend/scripts/corpoPessoaIdosa.js            dry-run (lê a API pública; mostra antes e depois; não grava)
 *   node --env-file=.env backend/scripts/corpoPessoaIdosa.js --aplicar   grava no banco (backup antes em backups/corpo-pessoa-idosa-AAAAMMDD-HHMM/)
 *
 * Só o Dr. roda --aplicar. Depois de gravar, as capas e o cache de narração (hash) desses artigos devem ser conferidos.
 */
const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const RAIZ = path.resolve(__dirname, '../..');
const aplicar = process.argv.includes('--aplicar');

// de → para, com o número de ocorrências esperado no conteúdo (HTML).
const ALTERACOES = [
  {
    slug: 'depressao-no-idoso',
    trechos: [
      { de: 'quando um idoso fica mais quieto', para: 'quando uma pessoa idosa fica mais quieta', n: 1 },
      { de: 'nos idosos, a depressão afeta', para: 'nas pessoas idosas, a depressão afeta', n: 1 },
      { de: 'Como a depressão aparece no idoso', para: 'Como a depressão aparece na pessoa idosa', n: 1 },
      { de: 'muitos idosos cresceram ouvindo', para: 'muitas pessoas idosas cresceram ouvindo', n: 1 },
      { de: 'entre os idosos', para: 'entre as pessoas idosas', n: 1 },
      { de: 'se o idoso disser que a vida', para: 'se a pessoa idosa disser que a vida', n: 1 },
      { de: 'Na terceira idade, falas sobre morrer', para: 'Nessa fase da vida, falas sobre morrer', n: 1 },
    ],
  },
  {
    slug: 'envelhecimento-ativo-isolamento-social',
    trechos: [
      { de: 'isolamento social na terceira idade como algo esperado', para: 'isolamento social de pessoas idosas como algo esperado', n: 1 },
      { de: 'Termômetro de Isolamento e Bem-Estar na Terceira Idade', para: 'Termômetro de Isolamento e Bem-Estar da Pessoa Idosa', n: 1 },
      { de: 'declínio cognitivo na terceira idade', para: 'declínio cognitivo em pessoas idosas', n: 1 },
      { de: 'a saúde emocional na terceira idade merece', para: 'a saúde emocional da pessoa idosa merece', n: 1 },
      { de: 'saúde mental e isolamento social na terceira idade', para: 'saúde mental e isolamento social em pessoas idosas', n: 1 },
    ],
  },
];

function obterApi(slug) {
  return new Promise((ok, no) => {
    https.get(`https://www.drantoniofelipemedico.com.br/api/artigos/${slug}`, (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => { try { ok(JSON.parse(d).artigo); } catch (e) { no(e); } });
    }).on('error', no);
  });
}

function contar(texto, trecho) {
  return texto.split(trecho).length - 1;
}

/** Aplica os trechos ao conteúdo. Lança erro se a contagem não bater. Devolve { novo, relatorio }. */
function transformarConteudo(conteudo, alt) {
  let novo = conteudo;
  const relatorio = [];
  for (const t of alt.trechos) {
    const n = contar(novo, t.de);
    if (n !== t.n) throw new Error(`${alt.slug}: "${t.de}" aparece ${n} vez(es), esperado ${t.n}`);
    const i = novo.indexOf(t.de);
    relatorio.push({
      antes: novo.slice(Math.max(0, i - 60), i + t.de.length + 40).replace(/\s+/g, ' '),
      de: t.de,
      para: t.para,
    });
    novo = novo.split(t.de).join(t.para);
  }
  return { novo, relatorio };
}

async function dryRun() {
  const resultado = [];
  for (const alt of ALTERACOES) {
    const doc = await obterApi(alt.slug);
    if (!doc || !doc.conteudo) throw new Error(`artigo ${alt.slug} sem conteúdo na API pública`);
    const { novo, relatorio } = transformarConteudo(doc.conteudo, alt);
    resultado.push({ slug: alt.slug, trechos: relatorio, tamanhoAntes: doc.conteudo.length, tamanhoDepois: novo.length, conteudoNovo: novo });
  }
  return resultado;
}

async function principal() {
  const previa = await dryRun();
  const resumo = previa.map(({ conteudoNovo, ...r }) => r);
  console.log(JSON.stringify({ modo: aplicar ? 'APLICAR' : 'DRY-RUN', alteracoes: resumo }, null, 2));
  if (!aplicar) return;

  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'drsaudemental', serverSelectionTimeoutMS: 10000 });
  try {
    const col = mongoose.connection.db.collection('artigos');
    const atuais = [];
    for (const alt of ALTERACOES) {
      const atual = await col.findOne({ slug: alt.slug });
      if (!atual) throw new Error(`artigo ${alt.slug} não encontrado no banco`);
      transformarConteudo(atual.conteudo, alt);
      atuais.push(atual);
    }

    const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12).replace(/^(\d{8})(\d{4})$/, '$1-$2');
    const dir = path.join(RAIZ, 'backups', `corpo-pessoa-idosa-${ts}`);
    fs.mkdirSync(dir, { recursive: true });
    for (const atual of atuais) fs.writeFileSync(path.join(dir, `${atual.slug}.json`), JSON.stringify(atual, null, 2));
    for (const atual of atuais) {
      if (JSON.parse(fs.readFileSync(path.join(dir, `${atual.slug}.json`), 'utf8')).slug !== atual.slug) throw new Error('backup não confere');
    }
    console.log(`backup ok: ${dir}`);

    for (const alt of ALTERACOES) {
      const atual = atuais.find((x) => x.slug === alt.slug);
      const { novo } = transformarConteudo(atual.conteudo, alt);
      const r = await col.updateOne({ slug: alt.slug, conteudo: atual.conteudo }, { $set: { conteudo: novo, atualizadoEm: new Date() } });
      if (r.modifiedCount !== 1) throw new Error(`gravação não aplicada em ${alt.slug} (modificados: ${r.modifiedCount})`);
    }
    console.log(`gravados: ${ALTERACOES.length} artigos (só o corpo).`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) principal().catch((e) => { console.error('ERRO:', e.message); process.exit(2); });

module.exports = { transformarConteudo, ALTERACOES };
