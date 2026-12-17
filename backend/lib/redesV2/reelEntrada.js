/**
 * Entrada de Reel na fila redes_v2 (ordem do Dr. Antônio, 16/12/2026).
 * Um Reel não tem imagens: a checagem é do vídeo (sha256 do MP4 aprovado) e da URL pública da GitHub Release.
 * Funções puras: sem banco e sem rede.
 */
const { ehVideoDaRelease } = require('./roteamento');
const { checarEticaCfm } = require('../checagensAprovacao');

/** Legenda do pacote: tira o cabeçalho interno "Post · ..." e as linhas em branco do começo. */
function legendaDoPacote(texto) {
  const linhas = String(texto || '').split(/\r?\n/);
  while (linhas.length && !linhas[0].trim()) linhas.shift();
  if (linhas.length && /^Post\s*·/.test(linhas[0].trim())) linhas.shift();
  return linhas.join('\n').replace(/^\s+/, '').trimEnd();
}

/** Documento de redes_v2 para um Reel, a partir do meta.json do pacote. */
function montarEntradaReel(meta, legenda) {
  return {
    _id: meta.id,
    tipo: 'reel',
    slug: meta.slug,
    titulo: meta.titulo || null,
    status: 'aprovado-checagem',
    dataSugerida: new Date(meta.dataSugerida),
    legenda,
    alts: [],
    videoUrl: meta.videoUrl,
    checagem: { hashes: [], videoSha256: meta.checagem && meta.checagem.videoSha256 },
    instagramId: null,
  };
}

/** Problemas que impedem publicar o Reel (lista vazia = pode seguir). */
function problemasReel(post) {
  const p = [];
  if (post.status !== 'aprovado-checagem') p.push(`status ${post.status} (esperado aprovado-checagem)`);
  if (!ehVideoDaRelease(post.videoUrl)) p.push('video_url não é a GitHub Release deste repositório');
  if (!/^[0-9a-f]{64}$/.test((post.checagem && post.checagem.videoSha256) || '')) p.push('hash do vídeo ausente (checagem.videoSha256)');
  if (!String(post.legenda || '').trim()) p.push('legenda vazia');
  else for (const f of checarEticaCfm(post.legenda, { contexto: 'social' }).falhas) p.push(`legenda: ${f}`);
  return p;
}

module.exports = { legendaDoPacote, montarEntradaReel, problemasReel };
