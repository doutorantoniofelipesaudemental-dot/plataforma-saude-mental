const path = require('path');
const express = require('express');

const db = require('./lib/db');
const Artigo = require('./models/Artigo');
const { renderizarArtigoHtml } = require('./lib/renderizarArtigo');
const { listarArtigos, listarTemas } = require('./lib/listarArtigos');
const { renderizarBlogHtml } = require('./lib/renderizarBlog');
const { listarPostsRecentes, renderizarInstagramHtml } = require('./lib/renderizarInstagram');
const { gerarSitemapArtigosXml, gerarSitemapIndexXml, gerarSitemapPaginasXml } = require('./lib/sitemap');
const agendamentosRouter = require('./routes/agendamentos');
const contatoRouter = require('./routes/contato');
const capturaRouter = require('./routes/captura');
const artigosRouter = require('./routes/artigos');
const midiaRouter = require('./routes/midia');
const carrosselRouter = require('./routes/carrossel');
const adminRouter = require('./routes/admin');
const cronRouter = require('./routes/cron');
const redesV2 = require('./routes/redesV2');
const esRouter = require('./routes/es'); // piloto ES, desligado por padrão (ES_PILOTO_ATIVO)

const app = express();
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Na Vercel o app roda atrás de proxy; sem isso req.ip vem sempre do proxy.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));

// Cabeçalhos de segurança básicos (evita dependência extra tipo helmet).
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

/* ---------------------------------- API ---------------------------------- */

app.get('/api/health', async (req, res) => {
  const resposta = {
    ok: true,
    servico: 'Portal de Saúde Mental Doutor Antônio Felipe Garabito',
    ambiente: process.env.VERCEL ? 'vercel' : 'local',
    banco: 'desconectado',
  };

  if (!db.isConfigured()) {
    resposta.banco = 'nao-configurado';
    return res.json(resposta);
  }

  try {
    await db.connect();
    resposta.banco = 'conectado';
  } catch (err) {
    resposta.ok = false;
    resposta.banco = 'erro';
    resposta.detalhe = err.message;
    return res.status(503).json(resposta);
  }
  res.json(resposta);
});

app.use('/api/agendamentos', agendamentosRouter);
app.use('/api/contato', contatoRouter);
app.use('/api/captura-email', capturaRouter);
app.use('/api/artigos', artigosRouter);
// Mesmo prefixo de artigosRouter: as rotas de mídia (PUT .../midia/audio e
// .../midia/capa) usadas pelo backend Python de automação vivem sob
// /api/artigos/:slug/midia/*.
app.use('/api/artigos', midiaRouter);
app.use('/api/carrossel', carrosselRouter);
app.use('/api/admin', adminRouter);
app.use('/api/cron', cronRouter);
app.use('/api/redes-v2', redesV2.api);
app.use('/es', esRouter);
app.get('/redes/previa', ...redesV2.pagina);

// Qualquer outra rota sob /api é 404 em JSON — nunca cai no HTML do site.
app.use('/api', (req, res) => {
  res.status(404).json({ erro: 'Endpoint não encontrado.' });
});

/* -------------------------------- Site ----------------------------------- */
// As duas rotas de SSR abaixo precisam vir ANTES do express.static: com
// `extensions: ['html']`, o static shadowia /blog (existe public/blog.html)
// e serviria o shell sem nunca chegar nos handlers — foi exatamente o bug
// que fez o SSR do blog cair sempre no fallback em produção.

/**
 * Pré-renderiza a primeira página da listagem (respeitando ?categoria/
 * ?busca/?pagina) para que crawlers sem JS vejam os links dos artigos em vez
 * de um grid de skeleton vazio. Sem banco configurado ou qualquer erro na
 * consulta, cai para o shell estático de sempre e o client-side assume a
 * listagem inteira, como sempre.
 */
app.get('/blog', async (req, res) => {
  const shellEstatico = () => res.sendFile(path.join(PUBLIC_DIR, 'blog.html'));

  if (!db.isConfigured()) return shellEstatico();

  try {
    await db.connect();
    const [{ itens, paginacao, tema, formato, busca }, filtros] = await Promise.all([
      listarArtigos(req.query),
      listarTemas(),
    ]);

    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(renderizarBlogHtml({ itens, paginacao, tema, formato, busca, filtros }));
  } catch (err) {
    console.error('[blog] falha ao pré-renderizar, caindo para o shell estático:', err.message);
    shellEstatico();
  }
});

/** Link da bio do Instagram: artigos dos posts mais recentes da fila (ver lib/renderizarInstagram.js). */
app.get('/instagram', async (req, res) => {
  const shellEstatico = () => res.sendFile(path.join(PUBLIC_DIR, 'instagram.html'));
  if (!db.isConfigured()) return shellEstatico();
  try {
    await db.connect();
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(renderizarInstagramHtml(await listarPostsRecentes()));
  } catch (err) {
    console.error('[instagram] falha ao pré-renderizar, caindo para o shell estático:', err.message);
    shellEstatico();
  }
});

/**
 * Pré-renderiza meta tags OpenGraph/canonical/JSON-LD para bots de preview e
 * crawlers, que não executam o JS que hoje monta o conteúdo do artigo.
 * O corpo do artigo continua vindo do client-side via /api/artigos/:slug —
 * aqui só o <head> muda. Sem banco configurado, artigo não encontrado, ou
 * qualquer erro na consulta, cai para o shell estático de sempre e o
 * client-side assume a renderização (inclusive a tela de "não encontrado").
 */
/**
 * Forma antiga `artigo.html?slug=X` (links dos kits e de antes): mantém a URL, mas slug inexistente ou não publicado
 * responde 404 de verdade (antes respondia 200 com o shell estático para qualquer slug).
 * Sem slug, sem banco ou erro de consulta: segue para o shell estático, como antes.
 */
app.get('/artigo.html', async (req, res) => {
  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
  const shellEstatico = () => res.sendFile(path.join(PUBLIC_DIR, 'artigo.html'));
  if (!slug || !db.isConfigured()) return shellEstatico();
  try {
    await db.connect();
    const existe = await Artigo.exists({ slug, publicado: true });
    if (!existe) return res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
    return shellEstatico();
  } catch (err) {
    console.error('[artigo.html] falha ao conferir o slug, caindo para o shell estático:', err.message);
    return shellEstatico();
  }
});

app.get('/artigo/:slug', async (req, res) => {
  const shellEstatico = () => res.sendFile(path.join(PUBLIC_DIR, 'artigo.html'));

  if (!db.isConfigured()) return shellEstatico();

  try {
    await db.connect();
    const artigo = await Artigo.findOne({ slug: req.params.slug, publicado: true })
      .select('titulo slug resumo conteudo categoria autor imagemCapa audioNarracaoUrl tempoLeitura publicadoEm atualizadoEm reescrita narracao')
      .lean();

    // Slug inexistente ou ainda não publicado: 404 de verdade (nada de soft 404 com status 200).
    if (!artigo) return res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));

    res.set('Content-Type', 'text/html; charset=utf-8');
    let revisao = null;
    try {
      const { COLECAO, lerRevisao } = require('./lib/revisaoRepo');
      revisao = await lerRevisao(require('mongoose').connection.db.collection(COLECAO), artigo.slug);
    } catch (e) {
      console.error('[artigo] status de revisão indisponível, mantendo pendente:', e.message);
    }
    res.send(renderizarArtigoHtml({ ...artigo, revisao }));
  } catch (err) {
    console.error('[artigo] falha ao pré-renderizar, caindo para o shell estático:', err.message);
    shellEstatico();
  }
});

/**
 * Sitemap dos artigos + índice — gerados direto do MongoDB a cada request,
 * então artigo novo aparece sozinho, sem precisar de rebuild/redeploy.
 * Em produção a Vercel só chega a rotear aqui por causa das entradas
 * dedicadas em vercel.json (sem isso, cairia no catch-all de index.html).
 */
app.get('/sitemap-artigos.xml', async (req, res) => {
  if (!db.isConfigured()) return res.status(503).send('Sitemap indisponível: banco não configurado.');
  try {
    await db.connect();
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.send(await gerarSitemapArtigosXml());
  } catch (err) {
    console.error('[sitemap] falha ao gerar sitemap-artigos.xml:', err.message);
    res.status(500).send('Não foi possível gerar o sitemap.');
  }
});

app.get('/podcast/feed.xml', async (req, res) => {
  if (!db.isConfigured()) return res.status(503).send('Feed indisponível: banco não configurado.');
  try {
    await db.connect();
    const { episodiosDe, montarFeed, CANAL } = require('./lib/podcast');
    const artigos = await Artigo.find({ publicado: true }, { slug: 1, titulo: 1, resumo: 1, publicado: 1, publicadoEm: 1, narracao: 1 }).lean();
    const episodios = episodiosDe(artigos, { base: 'https://www.drantoniofelipemedico.com.br' });
    res.set('Content-Type', 'application/rss+xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=900');
    res.send(montarFeed({ canal: CANAL, episodios }));
  } catch (err) {
    console.error('[podcast] falha ao gerar o feed:', err.message);
    res.status(500).send('Não foi possível gerar o feed.');
  }
});

app.get('/sitemap-paginas.xml', (req, res) => {
  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.send(gerarSitemapPaginasXml());
});

app.get('/mentoria', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'mentoria.html')));
app.get('/linkedin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'linkedin.html')));
app.get('/onde-me-acompanhar', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'onde-me-acompanhar.html')));
app.get('/youtube', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'youtube.html')));

app.get('/sitemap-index.xml', async (req, res) => {
  if (!db.isConfigured()) return res.status(503).send('Sitemap indisponível: banco não configurado.');
  try {
    await db.connect();
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.send(await gerarSitemapIndexXml());
  } catch (err) {
    console.error('[sitemap] falha ao gerar sitemap-index.xml:', err.message);
    res.status(500).send('Não foi possível gerar o sitemap.');
  }
});

// Em produção na Vercel os estáticos são servidos pela CDN (ver vercel.json);
// isto aqui atende o desenvolvimento local e serve de fallback para o resto.
app.use(
  express.static(PUBLIC_DIR, {
    extensions: ['html'],
    maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0,
  })
);

app.get('/admin', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));

// Rota desconhecida: 404 de verdade, com link para a home e para /links (antes devolvia a home com status 200 = soft 404).
app.use((req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
});

/* ----------------------------- Erros gerais ------------------------------ */

app.use((err, req, res, next) => {
  console.error('[erro não tratado]', err);
  if (res.headersSent) return next(err);
  if (req.path.startsWith('/api')) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
  res.status(500).send('Erro interno no servidor.');
});

module.exports = app;

if (!process.env.VERCEL && require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`\n  Portal de Saúde Mental Doutor Antônio Felipe Garabito`);
    console.log(`  Site:  http://localhost:${PORT}`);
    console.log(`  API:   http://localhost:${PORT}/api/health`);
    console.log(`  Banco: ${db.isConfigured() ? 'MONGODB_URI definida' : 'MONGODB_URI ausente'}\n`);
  });
}
