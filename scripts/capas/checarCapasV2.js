// Checagem de rotina (ordem do Dr., 20/12/2026 12:05, item 3): artigo publicado sem capa v2.
// Somente leitura: lista os slugs publicados que não estão em backend/lib/capasV2.json.
// Gerar a capa e abrir PR é feito à parte (gerar-lote). Uso: node scripts/capas/checarCapasV2.js [--json]

const path = require('path');

const BASE = 'https://www.drantoniofelipemedico.com.br';

// Função pura (testável): devolve os slugs publicados que ainda não têm capa v2.
function faltandoCapaV2(slugsPublicados, slugsCapasV2) {
  const v2 = new Set(slugsCapasV2);
  return [...new Set(slugsPublicados)].filter((s) => !v2.has(s));
}

async function listarPublicados(fetchFn = fetch, base = BASE, limite = 24) {
  const slugs = [];
  let pagina = 1;
  for (;;) {
    const r = await fetchFn(`${base}/api/artigos?limite=${limite}&pagina=${pagina}`);
    if (!r.ok) throw new Error(`API respondeu ${r.status} na página ${pagina}`);
    const j = await r.json();
    const itens = Array.isArray(j.itens) ? j.itens : [];
    for (const a of itens) if (a && a.slug) slugs.push(a.slug);
    const total = j.paginacao?.paginas || 0;
    if (!itens.length || pagina >= total) break;
    pagina += 1;
  }
  return slugs;
}

async function main() {
  const json = process.argv.includes('--json');
  const { slugs: capasV2 } = require(path.join(__dirname, '..', '..', 'backend', 'lib', 'capasV2.json'));
  const publicados = await listarPublicados();
  const faltando = faltandoCapaV2(publicados, capasV2);
  const resultado = { publicados: publicados.length, capasV2: capasV2.length, faltando };
  if (json) console.log(JSON.stringify(resultado, null, 2));
  else {
    console.log(`publicados: ${resultado.publicados} · capas v2: ${resultado.capasV2} · sem capa v2: ${faltando.length}`);
    for (const s of faltando) console.log(`  - ${s}`);
  }
  process.exitCode = 0;
}

module.exports = { faltandoCapaV2, listarPublicados };

if (require.main === module) {
  main().catch((e) => {
    console.error('checarCapasV2:', e.message);
    process.exitCode = 1;
  });
}
