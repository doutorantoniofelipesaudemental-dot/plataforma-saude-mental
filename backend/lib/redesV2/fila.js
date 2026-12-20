/**
 * Fila NOVA de redes no banco (coleções redes_v2, redes_v2_img, redes_v2_log, redes_v2_relatorios).
 * - enviarParaBanco: sobe os posts aprovados na checagem (conteudo/redes-v2/) com as imagens e os hashes;
 * - publicarDevidos: publica 1 post por execução, SEM pedir autorização, mas só se TUDO bater de novo
 *   (status aprovado-checagem, hash de cada imagem, sem marca d'água, texto do site no ar, auditoria do texto,
 *   freio REDES_PUBLICACAO_ATIVA). Qualquer divergência → não publica e registra no log.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const { redesAtivas } = require('../freioRedes');
const { checarTexto } = require('../auditoriaTexto');
const { checarEticaCfm, checarImagemSemMarcaDagua } = require('../checagensAprovacao');
const { rotaDaMidia } = require('./roteamento');
const { problemasReel, montarEntradaReel, partesDoPacote } = require('./reelEntrada');

const RAIZ = path.resolve(__dirname, '../../..');
const BASE_SITE = () => process.env.SITE_BASE_URL || 'https://www.drantoniofelipemedico.com.br';
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const col = (n) => mongoose.connection.db.collection(n);
const bufferDe = (b) => (b && b.buffer ? Buffer.from(b.buffer) : Buffer.from(b));

async function log(nivel, postId, mensagem, extra = {}) {
  await col('redes_v2_log').insertOne({ em: new Date(), nivel, postId, mensagem, ...extra });
}

async function enviarParaBanco(dirBase = path.join(RAIZ, 'conteudo/redes-v2')) {
  const r = { enviados: 0, ignorados: 0, falhas: [] };
  for (const nome of fs.readdirSync(dirBase)) {
    const dir = path.join(dirBase, nome);
    if (nome === 'revisar' || !fs.existsSync(path.join(dir, 'meta.json'))) continue;
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    if (meta.status !== 'aprovado-checagem') { r.ignorados += 1; continue; }
    const existente = await col('redes_v2').findOne({ _id: meta.id }, { projection: { status: 1 } });
    if (existente && existente.status === 'publicado') { r.ignorados += 1; continue; }
    if (meta.tipo === 'reel') {
      // Reel: sem imagens. Confere o sha256 do MP4 local (se informado) e grava a entrada.
      const partes = partesDoPacote(fs.readFileSync(path.join(dir, 'legenda.txt'), 'utf8'));
      const doc = montarEntradaReel(meta, partes.legenda, partes.alt);
      if (meta.videoLocal && sha(fs.readFileSync(meta.videoLocal)) !== doc.checagem.videoSha256) { r.falhas.push(`${meta.id}: vídeo local diferente do checado`); continue; }
      await col('redes_v2').replaceOne({ _id: doc._id }, { ...doc, enviadoEm: new Date() }, { upsert: true });
      r.enviados += 1;
      continue;
    }
    const imagens = [];
    let divergiu = false;
    for (let i = 0; i < meta.checagem.hashes.length; i += 1) {
      const buf = fs.readFileSync(path.join(dir, `tela-${i + 1}.png`));
      if (sha(buf) !== meta.checagem.hashes[i]) { r.falhas.push(`${meta.id}: imagem ${i + 1} diferente da checada`); divergiu = true; break; }
      imagens.push(buf);
    }
    if (divergiu) continue;
    const legenda = fs.readFileSync(path.join(dir, 'legenda.txt'), 'utf8');
    const alts = fs.readFileSync(path.join(dir, 'alt.txt'), 'utf8').split('\n').map((l) => l.replace(/^\d+\.\s*/, ''));
    await col('redes_v2').replaceOne({ _id: meta.id }, { _id: meta.id, ...meta, dataSugerida: new Date(meta.dataSugerida), legenda, alts, status: 'aprovado-checagem', enviadoEm: new Date() }, { upsert: true });
    await col('redes_v2_img').deleteMany({ postId: meta.id });
    await col('redes_v2_img').insertMany(imagens.map((data, i) => ({ postId: meta.id, n: i + 1, hash: meta.checagem.hashes[i], data })));
    r.enviados += 1;
  }
  return r;
}

async function imagemPublica(id, n) {
  const d = await col('redes_v2_img').findOne({ postId: id, n: +n });
  return d ? { buffer: bufferDe(d.data), hash: d.hash } : null;
}

/** Confere tudo de novo antes de publicar. Devolve a lista de problemas (vazia = pode publicar). */
async function conferir(post) {
  const problemas = [];
  if (post.status !== 'aprovado-checagem') problemas.push(`status ${post.status} (esperado aprovado-checagem)`);
  // Reel: a checagem é do vídeo (URL da Release + sha256), não de imagens. Status e legenda já entram abaixo.
  if (post.tipo === 'reel') problemas.push(...problemasReel(post).filter((f) => !f.startsWith('status ') && !f.startsWith('legenda:')));
  const imgs = post.tipo === 'reel' ? [] : await col('redes_v2_img').find({ postId: post._id }).sort({ n: 1 }).toArray();
  if (imgs.length !== post.checagem.hashes.length) problemas.push('quantidade de imagens diferente da checada');
  for (const im of imgs) {
    const buf = bufferDe(im.data);
    if (sha(buf) !== post.checagem.hashes[im.n - 1]) { problemas.push(`imagem ${im.n}: hash diferente do checado`); continue; }
    const m = await checarImagemSemMarcaDagua(buf);
    if (!m.ok) problemas.push(`imagem ${im.n}: marca d'água/ruído (${m.falhas.join('; ')})`);
  }
  const art = await col('artigos').findOne({ slug: post.slug });
  if (!art || !art.publicado) problemas.push('texto de origem ainda não está no ar no site');
  else {
    for (const f of checarTexto({ origem: 'mongo', slug: art.slug, titulo: art.titulo, resumo: art.resumo, tempoLeitura: art.tempoLeitura, corpo: art.conteudo })) problemas.push(`auditoria do texto: ${f.msg}`);
  }
  for (const f of checarEticaCfm(post.legenda, { contexto: 'social' }).falhas) problemas.push(`legenda: ${f}`);
  return problemas;
}

/**
 * Trava atômica: só uma execução consegue mudar o post de "aprovado-checagem" para "publicando" (e só se ainda não tem ID da Meta).
 * Driver novo devolve o documento (ou null); o antigo devolve { value }. Aceita os dois.
 */
async function travarPost(colecao, id) {
  const r = await colecao.findOneAndUpdate({ _id: id, status: 'aprovado-checagem', instagramId: null }, { $set: { status: 'publicando', publicandoDesde: new Date() } });
  return Boolean(r && (r.value !== undefined ? r.value : r));
}

async function publicarDevidos({ agora = new Date(), simular = false, apenasId } = {}) {
  if (!redesAtivas()) return { publicado: false, motivo: 'REDES_PUBLICACAO_ATIVA=false (freio de emergência)' };
  // posts adiados por falha (adiadoAte no futuro) só voltam no dia seguinte
  const devidos = await col('redes_v2').find({ status: 'aprovado-checagem', dataSugerida: { $lte: agora }, $or: [{ adiadoAte: { $exists: false } }, { adiadoAte: null }, { adiadoAte: { $lte: agora } }], ...(apenasId ? { _id: apenasId } : {}) }).toArray();
  if (!devidos.length) return { publicado: false, motivo: 'nenhum post devido' };
  // Token recusado pela Meta: não tenta de novo com ele (a pausa sai sozinha quando um token novo é configurado).
  if (!simular) {
    const pausa = await require('../tokenInstagram').estadoPausa();
    if (pausa) { await log('bloqueado', null, `Instagram pausado por token inválido: ${pausa.motivo}`); return { publicado: false, motivo: `Instagram pausado por token inválido (desde ${new Date(pausa.desde).toISOString().slice(0, 10)}): ${pausa.motivo}` }; }
  }
  // critério de engajamento: entre os devidos, o texto mais lido primeiro (empate: o mais antigo)
  const lidosDocs = await col('artigos').find({ slug: { $in: devidos.map((d) => d.slug) } }, { projection: { slug: 1, visualizacoes: 1 } }).toArray();
  const lidos = new Map(lidosDocs.map((a) => [a.slug, a.visualizacoes || 0]));
  devidos.sort((a, b) => (lidos.get(b.slug) || 0) - (lidos.get(a.slug) || 0) || a.dataSugerida - b.dataSugerida);
  const bloqueados = [];
  const roteados = [];
  const config = (await col('redes_v2_config').findOne({ _id: 'instagram' })) || {};
  for (const post of devidos) {
    const problemas = await conferir(post);
    if (problemas.length) { bloqueados.push({ id: post._id, problemas }); if (!simular) await log('bloqueado', post._id, problemas.join(' | ')); continue; }
    const rota = rotaDaMidia(post, config);
    if (rota.via === 'bloqueado') { bloqueados.push({ id: post._id, problemas: [rota.motivo] }); if (!simular) await log('bloqueado', post._id, rota.motivo); continue; }
    if (rota.via === 'manual') {
      // passou na conferência, mas esta mídia não vai pela Meta Graph: sai da fila automática e entra na fila manual (arquivos: npm run redes:fila-manual)
      roteados.push({ id: post._id, tipo: rota.tipo, motivo: rota.motivo });
      if (!simular) { await col('redes_v2').updateOne({ _id: post._id }, { $set: { status: 'fila-manual', roteadoEm: new Date(), rota: rota.tipo } }); await log('fila-manual', post._id, rota.motivo); }
      continue;
    }
    const imagensUrls = post.checagem.hashes.map((_, i) => `${BASE_SITE()}/api/redes-v2/img/${post._id}/${i + 1}.png`);
    if (simular) return { publicado: false, simulado: true, publicaria: post._id, tipo: rota.tipo, imagensUrls, bloqueados, roteados };
    if (!(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_ACCOUNT_ID)) { await log('bloqueado', post._id, 'sem credencial do Instagram'); return { publicado: false, motivo: 'sem credencial do Instagram', bloqueados }; }
    // trava atômica: um post nunca é publicado duas vezes (outra execução ou tentativa vê "publicando" e não o pega)
    if (!(await travarPost(col('redes_v2'), post._id))) { await log('bloqueado', post._id, 'já em publicação ou já publicado (trava)'); continue; }
    let publicadoNaMeta = false;
    try {
      const sp = require('../socialPublisher');
      const r = rota.tipo === 'reel'
        ? await sp.publicarReelNoInstagram({ arquivo: null, videoUrl: post.videoUrl, legenda: post.legenda })
        : rota.tipo === 'imagem-unica'
          ? await sp.publicarNoInstagram({ imagemUrl: imagensUrls[0], legenda: post.legenda })
          : await sp.publicarCarrosselNoInstagram({ imagensUrls, legenda: post.legenda, alts: post.alts });
      publicadoNaMeta = true;
      await col('redes_v2').updateOne({ _id: post._id }, { $set: { status: 'publicado', publicadoEm: new Date(), instagramId: r.id || null, permalink: r.permalink || null } });
      await log('publicado', post._id, `Instagram ${r.id || ''}`);
      // conferência pós-publicação (só leitura). Reel não tem conferência de imagens: ok fica null e a nota vai no registro.
      let verificacao = null;
      if (rota.tipo === 'reel') verificacao = { ok: null, nota: 'Reel: sem conferência automática de imagens; conferir o post no perfil' };
      else { try { verificacao = await sp.conferirPublicacaoInstagram(r.id, imagensUrls.length); } catch (e2) { verificacao = { ok: false, falhas: [e2.message] }; } }
      await col('redes_v2').updateOne({ _id: post._id }, { $set: { verificacao: { ...verificacao, em: new Date() } } });
      if (verificacao.ok === false) await log('alerta', post._id, `publicado (${r.id}), mas a conferência pós-publicação falhou: ${(verificacao.falhas || []).join('; ')}`);
      return { publicado: true, id: post._id, tipo: rota.tipo, instagramId: r.id || null, verificacao, bloqueados, roteados };
    } catch (e) {
      if (publicadoNaMeta) { await log('alerta', post._id, `publicado na Meta, mas falhou ao registrar: ${e.message}`); return { publicado: true, id: post._id, aviso: e.message, bloqueados, roteados }; }
      // nada foi publicado (a validação dos containers ou a Meta falhou antes do media_publish): volta para a fila, adia para o dia seguinte e alerta
      const adiadoAte = new Date(agora.getTime() + 20 * 3600e3);
      await col('redes_v2').updateOne({ _id: post._id }, { $set: { status: 'aprovado-checagem', adiadoAte, ultimoErro: String(e.message).slice(0, 300) }, $inc: { falhas: 1 }, $unset: { publicandoDesde: '' } });
      await log('erro', post._id, e.message);
      await log('alerta', post._id, `NÃO publicado; adiado para ${adiadoAte.toISOString().slice(0, 10)}: ${String(e.message).slice(0, 200)}`);
      return { publicado: false, motivo: `erro ao publicar (adiado para o dia seguinte): ${e.message}`, id: post._id, bloqueados, roteados };
    }
  }
  return { publicado: false, motivo: roteados.length && !bloqueados.length ? 'posts devidos foram para a fila manual (carrossel/Reel/Story)' : 'todos os posts devidos foram bloqueados na conferência', bloqueados, roteados };
}

async function previaHtml({ dias = 14, agora = new Date() } = {}) {
  const ate = new Date(agora.getTime() + dias * 86400e3);
  const posts = await col('redes_v2').find({ dataSugerida: { $lte: ate } }, { projection: { legenda: 1, slug: 1, titulo: 1, status: 1, dataSugerida: 1, publico: 1, telas: 1 } }).sort({ dataSugerida: 1 }).limit(40).toArray();
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cartoes = posts.map((p) => `<article><img src="/api/redes-v2/img/${esc(p._id)}/1.png" alt="Capa de ${esc(p.titulo)}" loading="lazy" width="270"><div><p class="d">${new Date(p.dataSugerida).toLocaleString('pt-BR', { timeZone: 'America/Bahia', dateStyle: 'full', timeStyle: 'short' })}</p><h2>${esc(p.titulo)}</h2><p>${esc(p.publico)} · ${p.telas} telas · <b class="s-${esc(p.status)}">${esc(p.status)}</b></p><pre>${esc(p.legenda.split('\n').slice(0, 6).join('\n'))}…</pre></div></article>`).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prévia das redes</title><style>body{font:16px/1.5 system-ui;margin:0;background:#0b1f3a;color:#fff;padding:16px}h1{font-size:1.2rem}article{display:flex;gap:16px;background:#13315c;border-radius:12px;padding:12px;margin:12px 0}img{border-radius:8px;height:auto}.d{color:#d4af37;margin:0}h2{font-size:1rem;margin:.2rem 0}pre{white-space:pre-wrap;font:inherit;color:#d8e1f0}.s-publicado{color:#7fdc9b}.s-aprovado-checagem{color:#d4af37}</style></head><body><h1>Prévia — próximos ${dias} dias (só para acompanhar, não para aprovar)</h1>${cartoes || '<p>Nada na fila.</p>'}</body></html>`;
}

module.exports = { travarPost, enviarParaBanco, publicarDevidos, conferir, imagemPublica, previaHtml, log };
