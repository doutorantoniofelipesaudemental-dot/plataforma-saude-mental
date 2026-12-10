// Capa do site: usa public/artigos/<slug>/capa.jpg quando o arquivo existe no deploy;
// senão, mantém a URL salva em imagemCapa (Vercel Blob). Não altera o banco.
// Capas v2 (formato 09/12/2026, rótulos curtos): lista em capasV2.json; o ?v=2 evita cache antigo.
const fs = require('fs');
const path = require('path');
const { slugs: SLUGS_V2 } = require('./capasV2.json');

const RAIZ = path.join(__dirname, '..', '..', 'public');
const V2 = new Set(SLUGS_V2);

function capaPublica(artigo) {
  if (!artigo || !artigo.slug) return artigo?.imagemCapa || '';
  const local = path.join(RAIZ, 'artigos', artigo.slug, 'capa.jpg');
  try {
    if (fs.existsSync(local)) return '/artigos/' + artigo.slug + '/capa.jpg' + (V2.has(artigo.slug) ? '?v=2' : '');
  } catch { /* cai na URL atual */ }
  return artigo.imagemCapa || '';
}

module.exports = { capaPublica };
