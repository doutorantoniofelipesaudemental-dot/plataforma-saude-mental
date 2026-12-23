// Gera public/onde-me-acompanhar.html (padrão visual, cabeçalho e rodapé de public/linkedin.html) e as capas dos eixos.
// Canais vêm de config/marca.json: Spotify, Facebook e LinkedIn só aparecem com endereço válido. Sem script de terceiros.
// Uso: node scripts/gerarLandingAcompanhar.js
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { EIXOS_OFICIAIS } = require('./plano-diretor/pilares');
const { CAPAS } = require('./plano-diretor/capasEixos');

const RAIZ = path.resolve(__dirname, '..');
const ler = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n');
const escapar = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TITULO = 'Onde me acompanhar: canais de saúde mental · Dr. Antônio Felipe';
const DESCRICAO = 'Os canais do Portal de Saúde Mental Doutor Antônio Felipe Garabito: YouTube, Instagram, podcast e artigos por tema, com linguagem simples.';
const URL_PAGINA = 'https://www.drantoniofelipemedico.com.br/onde-me-acompanhar';
const INSTAGRAM = 'https://instagram.com/doutor.antoniofelipe.smental';

function canais(marca) {
  const externo = (url, rotulo) => ({ url, rotulo, externo: true });
  return [
    { nome: 'YouTube', texto: 'Vídeos que explicam, com calma, o que é, como reconhecer e quando buscar ajuda.', links: [externo(marca.YOUTUBE_CANAL_URL, 'Ir para o canal no YouTube'), { url: '/youtube', rotulo: 'Ver as playlists por tema' }] },
    { nome: 'Instagram', texto: 'Conteúdos educativos curtos no perfil oficial.', links: [externo(INSTAGRAM, 'Ir para o perfil no Instagram'), { url: '/instagram', rotulo: 'Ver os artigos citados no Instagram' }] },
    { nome: 'Podcast e áudio', texto: 'Para ouvir: episódios do Portal e narração dos artigos.', links: [{ url: '/podcast', rotulo: 'Ouvir o podcast no Portal' }, ...(marca.SPOTIFY_SHOW_URL ? [externo(marca.SPOTIFY_SHOW_URL, 'Ouvir no Spotify')] : [])] },
    { nome: 'Profissionais e empresas', texto: 'Textos para profissionais de saúde, gestores e RH.', links: [{ url: '/linkedin', rotulo: 'Página para profissionais e empresas' }, ...(marca.LINKEDIN_PERFIL_PERSONALIZADO ? [externo(marca.LINKEDIN_PERFIL_URL, 'Perfil no LinkedIn')] : [])] },
    ...(marca.FACEBOOK_URL ? [{ nome: 'Facebook', texto: 'Um caminho a mais para chegar ao Portal.', links: [externo(marca.FACEBOOK_URL, 'Ir para a página no Facebook')] }] : []),
  ];
}

function botao(l, vazado) {
  const attrs = l.externo ? ' target="_blank" rel="noopener noreferrer"' : '';
  const aviso = l.externo ? ' <span class="so-leitor">(abre em nova aba)</span>' : '';
  return `<a class="botao${vazado ? ' botao--vazado' : ''}" href="${escapar(l.url)}"${attrs}>${escapar(l.rotulo)}${aviso}</a>`;
}

function gerar(origem, marca) {
  const head = origem.slice(0, origem.indexOf('<main id="conteudo">'));
  const foot = origem.slice(origem.indexOf('<footer class="rodape">'));
  const meta = (html, re, valor) => { if (!re.test(html)) throw new Error(`marcação não encontrada: ${re}`); return html.replace(re, (_, a, b) => a + valor + b); };
  let h = head;
  h = meta(h, /(<title>)[^<]*(<\/title>)/, TITULO);
  for (const nome of ['name="description"', 'property="og:description"']) h = meta(h, new RegExp(`(<meta ${nome} content=")[^"]*(")`), DESCRICAO);
  h = meta(h, /(<meta property="og:title" content=")[^"]*(")/, TITULO);
  h = meta(h, /(<link rel="canonical" href=")[^"]*(")/, URL_PAGINA);
  h = meta(h, /(<meta property="og:url" content=")[^"]*(")/, URL_PAGINA);
  h = h.replace(/og-linkedin\.png/g, 'og-cover.png').replace(/\s*<meta property="og:image:(?:width|height|alt)"[^>]*>/g, '');
  h = h.replace('</style>', `  .so-leitor { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
  .eixo { padding:0; overflow:hidden; }
  .eixo img { display:block; width:100%; height:auto; }
  .eixo h3 { margin:0; font-size:1.05rem; }
  .eixo h3 a { display:flex; align-items:center; min-height:44px; padding:.75rem 1.25rem; }
</style>`);

  const cartoes = canais(marca).map((c) => `        <article class="cartao">
          <h3>${escapar(c.nome)}</h3>
          <p class="apoio">${escapar(c.texto)}</p>
          <div class="acoes">${c.links.map((l, i) => botao(l, i > 0)).join('')}</div>
        </article>`).join('\n');

  const eixos = EIXOS_OFICIAIS.map((nome, i) => `        <article class="cartao eixo">
          <img src="/assets/img/eixos/eixo-${i + 1}.webp" width="1200" height="675" loading="lazy" decoding="async" alt="${escapar(CAPAS[i])}">
          <h3><a href="/pilares/eixo-${i + 1}.html">${escapar(nome)}</a></h3>
        </article>`).join('\n');

  const main = `<main id="conteudo">
  <section>
    <div class="container">
      <p class="etiqueta">Canais oficiais · conteúdo educativo</p>
      <h1>Onde me acompanhar</h1>
      <p class="apoio" style="margin-top:1rem;">Escolha o jeito que combina com você: vídeo, texto ou áudio. Todos os canais são do Portal de Saúde Mental Doutor Antônio Felipe Garabito.</p>
      <p class="aviso-saude" role="note">Conteúdo educativo: não substitui consulta, diagnóstico ou tratamento. Condutas, fluxos e protocolos seguem sempre as regras do serviço, do Pronto Atendimento e da rede de saúde locais.</p>
    </div>
  </section>

  <section class="faixa" aria-labelledby="t-canais">
    <div class="container">
      <h2 id="t-canais">Canais</h2>
      <div class="grade grade--2">
${cartoes}
      </div>
    </div>
  </section>

  <section aria-labelledby="t-temas">
    <div class="container">
      <h2 id="t-temas">Artigos por tema</h2>
      <p class="apoio">Cada tema reúne os artigos do Portal. As imagens são ilustrações criadas com IA. <a href="/blog">Ver todos os artigos</a>.</p>
      <div class="grade grade--2">
${eixos}
      </div>
    </div>
  </section>

  <section>
    <div class="container">
      <p class="emergencia" role="note"><strong>Precisa de apoio agora?</strong> Ligue para o <a href="tel:188">CVV 188</a> (24 horas, gratuito) ou para o <a href="tel:192">SAMU 192</a>. Para cuidado de casos individuais, procure a UBS ou o CAPS. Esta página não atende urgências.</p>
    </div>
  </section>
</main>

`;
  // Página de autoavaliação: sem script de terceiros (o snippet do Vercel Analytics da origem não é copiado).
  return (h + main + foot).replace(/<script>window\.va=[\s\S]*?<\/script>\s*<script defer src="\/_vercel\/insights\/script\.js"><\/script>\s*/, '');
}

if (require.main === module) {
  const marca = JSON.parse(ler('config/marca.json'));
  fs.writeFileSync(path.join(RAIZ, 'public', 'onde-me-acompanhar.html'), gerar(ler('public/linkedin.html'), marca), 'utf8');
  console.log('ok public/onde-me-acompanhar.html');
}
module.exports = { gerar, canais };
