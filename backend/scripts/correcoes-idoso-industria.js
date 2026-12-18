/**
 * Correções de 18/12/2026 (ordem 20:00, item 1). Dry-run por padrão.
 *   node backend/scripts/correcoes-idoso-industria.js            -> só mostra o plano (leitura)
 *   node backend/scripts/correcoes-idoso-industria.js --aplicar  -> grava (SOMENTE o Dr. Antônio, após aprovação)
 * Antes de gravar: backup em backups/correcoes-idoso-industria-AAAAMMDD-HHMM/ (JSON dos 3 documentos).
 * A narração NÃO é alterada aqui: o campo de status "pendente" de narração (CLAUDE.md §D) precisa de decisão do Dr.
 */
const fs = require('node:fs');
const path = require('node:path');
const db = require('../lib/db');
const { planejarCorrecao } = require('../lib/correcoesArtigos');

const SLUGS = ['saude-mental-idoso', 'saude-mental-idoso-consulta', 'saude-mental-industria-chao-fabrica'];
const RAIZ = path.resolve(__dirname, '..', '..');

function carimbo() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

async function main() {
  const aplicar = process.argv.includes('--aplicar');
  await db.connect();
  const col = require('mongoose').connection.db.collection('artigos');
  const docs = await col.find({ slug: { $in: SLUGS } }).toArray();

  if (docs.length !== SLUGS.length) {
    console.log(`ABORTADO: encontrados ${docs.length} de ${SLUGS.length} artigos.`);
    process.exitCode = 1;
    return;
  }

  const planos = docs.map((d) => planejarCorrecao(d));
  console.log(JSON.stringify({ modo: aplicar ? 'APLICAR' : 'DRY-RUN', planos: planos.map(({ slug, mudancas, pendencias, narracaoDesatualizada }) => ({ slug, mudancas: mudancas.map((m) => ({ campo: m.campo, de: m.de, para: m.para, trocas: m.trocas })), pendencias, narracaoDesatualizada })) }, null, 2));

  if (!aplicar) {
    console.log('DRY-RUN: nada gravado. Para gravar, o Dr. Antônio roda com --aplicar após aprovar o plano.');
    return;
  }

  const pasta = path.join(RAIZ, 'backups', `correcoes-idoso-industria-${carimbo()}`);
  fs.mkdirSync(pasta, { recursive: true });
  fs.writeFileSync(path.join(pasta, 'antes.json'), JSON.stringify(docs, null, 2));
  const lidos = JSON.parse(fs.readFileSync(path.join(pasta, 'antes.json'), 'utf8'));
  if (lidos.length !== SLUGS.length) throw new Error('backup não confere; nada gravado');

  for (const p of planos) {
    if (Object.keys(p.set).length === 0) continue;
    await col.updateOne({ slug: p.slug }, { $set: p.set });
    console.log(`gravado: ${p.slug} (${Object.keys(p.set).join(', ')})`);
  }
  console.log(`backup: ${pasta}`);
}

main()
  .catch((e) => {
    console.error('ERRO:', e.message);
    process.exitCode = 1;
  })
  .finally(() => require('mongoose').connection.close().catch(() => {}));
