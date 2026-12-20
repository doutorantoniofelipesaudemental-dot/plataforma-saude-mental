/**
 * Entrada de Reel na fila redes_v2 (ordem do Dr. Antônio, 16/12/2026).
 * Um Reel não tem imagens: a checagem é do vídeo (sha256 do MP4 aprovado) e da URL pública da GitHub Release.
 * Funções puras: sem banco e sem rede.
 */
const { ehVideoDaRelease } = require('./roteamento');
const { checarEticaCfm } = require('../checagensAprovacao');

/**
 * Separa o texto do post do que é controle interno do pacote (ordem do Dr., 20/12/2026):
 * "Post · ...", "Status: ...", cabeçalhos (#, ---) saem; "Hashtags:" some e as hashtags ficam sem rótulo;
 * "Texto alternativo:" vira `alt`, que vai no campo próprio (não na legenda).
 */
function partesDoPacote(texto) {
  let alt = null;
  const corpo = [];
  for (const bruta of String(texto || '').split(/\r?\n/)) {
    const t = bruta.trim();
    if (/^Texto alternativo:/i.test(t)) { alt = t.replace(/^Texto alternativo:\s*/i, '').trim() || null; continue; }
    if (/^(Status:|Post\s*·|#{1,6}\s|-{3,}$)/i.test(t)) continue;
    if (/^Hashtags:/i.test(t)) { corpo.push(t.replace(/^Hashtags:\s*/i, '')); continue; }
    corpo.push(bruta.trimEnd());
  }
  const legenda = corpo.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { legenda, alt };
}

/** Legenda do pacote, sem linhas internas (ver partesDoPacote). */
function legendaDoPacote(texto) {
  return partesDoPacote(texto).legenda;
}

/** Texto alternativo do pacote (ou null). */
function altDoPacote(texto) {
  return partesDoPacote(texto).alt;
}

/** Documento de redes_v2 para um Reel, a partir do meta.json do pacote. */
function montarEntradaReel(meta, legenda, alt = null) {
  return {
    _id: meta.id,
    tipo: 'reel',
    slug: meta.slug,
    titulo: meta.titulo || null,
    status: 'aprovado-checagem',
    dataSugerida: new Date(meta.dataSugerida),
    legenda,
    alts: alt ? [alt] : [],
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
  else {
    if (/^(Hashtags:|Texto alternativo:|Status:|Post\s*·)/im.test(post.legenda)) p.push('legenda com linha interna (Hashtags:, Texto alternativo:, Status: ou Post ·)');
    for (const f of checarEticaCfm(post.legenda, { contexto: 'social' }).falhas) p.push(`legenda: ${f}`);
  }
  return p;
}

module.exports = { legendaDoPacote, altDoPacote, partesDoPacote, montarEntradaReel, problemasReel };
