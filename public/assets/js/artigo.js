/* =========================================================================
   Página de artigo. O slug vem do caminho (/artigo/<slug>) ou de ?slug=.
   ========================================================================= */
(function () {
  'use strict';

  const { api, esc, formatarData, cartaoArtigo } = window.Site;

  const BASE_URL = 'https://www.drantoniofelipemedico.com.br';

  // Índice "Neste artigo": uma entrada por seção (h2), só com 3 ou mais seções.
  // Gera id para o h2 quando ele não tem, sem repetir ids já existentes.
  function montarIndiceArtigo(corpo) {
    const titulos = Array.from(corpo.querySelectorAll('h2'));
    if (titulos.length < 3) return;
    const usados = new Set(Array.from(corpo.querySelectorAll('[id]')).map((el) => el.id));
    const itens = titulos.map((h, i) => {
      const texto = h.textContent.trim();
      if (!h.id) {
        const base = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
          .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'secao-' + (i + 1);
        let id = base;
        let n = 2;
        while (usados.has(id)) id = base + '-' + n++;
        h.id = id;
      }
      usados.add(h.id);
      return '<li><a href="#' + h.id + '">' + esc(texto) + '</a></li>';
    });
    const nav = document.createElement('nav');
    nav.className = 'artigo-indice';
    nav.setAttribute('aria-labelledby', 'artigo-indice-titulo');
    nav.innerHTML = '<p class="artigo-indice__titulo" id="artigo-indice-titulo">Neste artigo</p><ol>' + itens.join('') + '</ol>';
    corpo.insertAdjacentElement('beforebegin', nav);
  }

  const cabecalho = document.getElementById('artigo-cabecalho');
  const conteudo = document.getElementById('artigo-conteudo');
  const secaoRelacionados = document.getElementById('secao-relacionados');
  const listaRelacionados = document.getElementById('relacionados');

  /** og:image e JSON-LD pedem URL absoluta; a capa local (capaSite) vem como caminho relativo. */
  function capaAbsolutaCliente(artigo) {
    const c = artigo.capaSite || artigo.imagemCapa;
    return c && c.startsWith('/') ? 'https://www.drantoniofelipemedico.com.br' + c : c;
  }

  /** Atualiza meta tags OpenGraph, canonical e o card JSON-LD com os dados reais do artigo. */
  function atualizarMetadados(artigo, slug) {
    const url = `${BASE_URL}/artigo/${encodeURIComponent(slug)}`;

    const ogTitle = document.getElementById('meta-og-title');
    if (ogTitle) ogTitle.setAttribute('content', artigo.titulo);

    const ogDescription = document.getElementById('meta-og-description');
    if (ogDescription) ogDescription.setAttribute('content', artigo.resumo);

    const ogUrl = document.getElementById('meta-og-url');
    if (ogUrl) ogUrl.setAttribute('content', url);

    const canonical = document.getElementById('link-canonical');
    if (canonical) canonical.setAttribute('href', url);

    if ((artigo.capaSite || artigo.imagemCapa)) {
      const ogImage = document.createElement('meta');
      ogImage.setAttribute('property', 'og:image');
      ogImage.setAttribute('content', capaAbsolutaCliente(artigo));
      document.head.appendChild(ogImage);
    }

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': ['MedicalWebPage', 'Article'],
      headline: artigo.titulo,
      description: artigo.resumo,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      url,
      inLanguage: 'pt-BR',
      datePublished: artigo.publicadoEm,
      dateModified: artigo.atualizadoEm || artigo.publicadoEm,
      image: capaAbsolutaCliente(artigo) || undefined,
      about: artigo.categoria && artigo.categoria !== 'Geral' ? { '@type': 'MedicalCondition', name: artigo.categoria } : undefined,
      author: {
        '@type': 'Person',
        name: artigo.autor || 'Dr. Antônio Felipe',
        jobTitle: 'Médico — Especialista em Medicina de Família e Comunidade',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Portal de Saúde Mental Doutor Antônio Felipe Garabito',
        url: BASE_URL,
      },
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }

  function obterSlug() {
    const partes = location.pathname.split('/').filter(Boolean);
    if (partes[0] === 'artigo' && partes[1]) return decodeURIComponent(partes[1]);
    return new URLSearchParams(location.search).get('slug') || '';
  }

  function mostrarErro(titulo, texto) {
    cabecalho.innerHTML = `<h1>${esc(titulo)}</h1>`;
    conteudo.setAttribute('aria-busy', 'false');
    conteudo.innerHTML = `
      <p>${esc(texto)}</p>
      <p><a class="botao botao--primario" href="/blog">Ver todos os artigos</a></p>`;
  }

  /** Links externos dentro do corpo do artigo abrem em nova aba com rel seguro. */
  function endurecerLinksExternos() {
    conteudo.querySelectorAll('a[href^="http"]').forEach((link) => {
      if (link.hostname !== location.hostname) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    });
  }

  // Player de narração fixo (ordem 35D, fatia 3): quando o bloco original
  // sai da tela, ele vira uma barra fixa no rodapé; uma sentinela no lugar
  // dele mantém o layout. Só melhora a página: sem JS, o player segue no lugar.
  function ativarPlayerFixo() {
    const bloco = document.querySelector('.artigo-narracao:not(.artigo-narracao--indisponivel)');
    if (!bloco || !bloco.querySelector('audio')) return;
    const sentinela = document.createElement('div');
    sentinela.setAttribute('aria-hidden', 'true');
    bloco.before(sentinela);
    let pendente = false;
    const atualizar = () => {
      pendente = false;
      const passou = sentinela.getBoundingClientRect().top < 0;
      if (passou === bloco.classList.contains('artigo-narracao--fixa')) return;
      bloco.classList.toggle('artigo-narracao--fixa', passou);
      document.body.classList.toggle('tem-player-fixo', passou);
      sentinela.style.height = passou ? `${bloco.offsetHeight}px` : '0px';
    };
    const agendar = () => {
      if (!pendente) { pendente = true; requestAnimationFrame(atualizar); }
    };
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar, { passive: true });
    atualizar();
  }

  function exibirRelacionados(relacionados) {
    if (relacionados && relacionados.length > 0) {
      listaRelacionados.innerHTML = relacionados.map(cartaoArtigo).join('');
      secaoRelacionados.hidden = false;
    }
  }

  async function carregar() {
    const slug = obterSlug();

    if (!slug) {
      mostrarErro('Artigo não encontrado', 'O endereço acessado não aponta para um artigo válido.');
      return;
    }

    // O servidor (backend/lib/renderizarArtigo.js) já preenche cabeçalho e
    // corpo quando consegue consultar o banco — marca <article data-ssr="1">
    // nesse caso. Aqui só reforçamos o hardening de links e buscamos os
    // relacionados (que não vêm pré-renderizados), sem re-montar nada nem
    // mostrar skeleton — evita o layout shift de trocar o HTML inteiro.
    const artigoEl = document.querySelector('article');
    if (artigoEl?.dataset.ssr === '1') {
      endurecerLinksExternos();
      try {
        const { relacionados } = await api(`/artigos/${encodeURIComponent(slug)}`);
        exibirRelacionados(relacionados);
      } catch (err) {
        console.warn('[artigo] falha ao carregar relacionados:', err.message);
      }
      return;
    }

    try {
      const { artigo, relacionados } = await api(`/artigos/${encodeURIComponent(slug)}`);

      document.title = `${artigo.titulo} — Saúde Mental · Doutor Antônio Felipe`;
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', artigo.resumo);
      atualizarMetadados(artigo, slug);

      // Capa gerada (Vercel Blob) — só renderiza quando o artigo tiver uma.
      const capaHtml = (artigo.capaSite || artigo.imagemCapa)
        ? `<div class="artigo-capa">
             <img src="${esc((artigo.capaSite || artigo.imagemCapa))}" alt="Capa do artigo: ${esc(artigo.titulo)}" width="1200" height="630" loading="eager">
           </div>`
        : '';

      // Narração TTS do artigo completo — quando não há áudio, mostra o
      // fallback com botão de "solicitar narração" em vez de sumir.
      const urlAudio = artigo.audioNarracaoUrl;
      const estadoAudio = artigo.narracaoEstado;
      const narracaoHtml = urlAudio
        ? `<div class="artigo-narracao">
             <p class="artigo-narracao__rotulo" id="rotulo-narracao">
               <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v4a1 1 0 0 0 1 1h3l4 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M16 8.2a4.2 4.2 0 0 1 0 7.6"/><path d="M18.6 5.6a7.8 7.8 0 0 1 0 12.8"/></svg>
               Ouvir o artigo completo
             </p>
             <audio controls preload="none" src="${esc(urlAudio)}" aria-labelledby="rotulo-narracao" aria-describedby="aviso-narracao">
               Seu navegador não suporta áudio incorporado.
               <a href="${esc(urlAudio)}">Baixar o áudio da narração</a>.
             </audio>
             <p class="artigo-narracao__aviso" id="aviso-narracao">Narração em voz sintética.</p>
           </div>`
        : `<div class="artigo-narracao artigo-narracao--indisponivel">
             <p class="artigo-narracao__rotulo">
               <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v4a1 1 0 0 0 1 1h3l4 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>
               ${estadoAudio === 'desatualizada' ? 'A narração está sendo atualizada para a versão atual do texto.' : 'Narração em áudio indisponível para este artigo.'}
             </p>
             ${estadoAudio === 'desatualizada' ? '' : `<button type="button" class="botao botao--vazado botao--pequeno" data-solicitar-narracao="${esc(artigo.slug)}">
               Solicitar narração em áudio
             </button>`}
           </div>`;

      cabecalho.innerHTML = `
        <a href="/blog" style="display:inline-flex;align-items:center;gap:.4rem;font-size:.9rem;text-decoration:none;color:var(--tinta-fraca);margin-bottom:.5rem;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>
          Todos os artigos
        </a>
        <div><span class="selo">${esc(artigo.categoria)}</span></div>
        <h1>${esc(artigo.titulo)}</h1>
        <p class="texto-apoio" style="font-size:1.12rem;">${esc(artigo.resumo)}</p>
        <div class="artigo-meta" style="margin-top:1.25rem;">
          <span>${esc(artigo.autor || 'Dr. Antônio Felipe')}</span>
          <span aria-hidden="true">•</span>
          <time datetime="${esc(artigo.publicadoEm)}">${esc(formatarData(artigo.publicadoEm))}</time>
          <span aria-hidden="true">•</span>
          <span>${esc(artigo.tempoLeitura || 4)} min de leitura</span>
        </div>${
          artigo.reescrita && artigo.reescrita.importadaEm
            ? `
        <p class="artigo-meta" style="margin-top:.5rem;"><span>Atualizado em <time datetime="${esc(artigo.reescrita.importadaEm)}">${esc(formatarData(artigo.reescrita.importadaEm))}</time></span></p>`
            : ''
        }
        ${capaHtml}
        ${narracaoHtml}`;
      ativarPlayerFixo();

      conteudo.setAttribute('aria-busy', 'false');
      // O conteúdo é HTML escrito pela clínica pelas rotas administrativas
      // autenticadas — não é entrada de usuário anônimo.
      // Relatos da Prática: nota no início e "Para entender"/apoio no fim, gerados pelo servidor (não alteram o texto).
      const bloco = artigo.relatoHtml;
      if (bloco) conteudo.insertAdjacentHTML('beforebegin', bloco.nota);
      conteudo.innerHTML = artigo.conteudo;
      montarIndiceArtigo(conteudo);
      if (bloco) conteudo.insertAdjacentHTML('afterend', bloco.paraEntender + bloco.apoio);
      // Caixa de canais de apoio nos textos de violência (mesma regra de backend/lib/caixaViolencia.js; fora do texto narrado)
      const textoPuro = String(artigo.conteudo).replace(/<[^>]+>/g, ' ');
      const reViol = /(viol[êe]ncia dom[ée]stica|viol[êe]ncia contra a mulher|viol[êe]ncia no namoro|abuso sexual|abuso f[ií]sico|maus-tratos|relacionamento abusivo|Maria da Penha|viol[êe]ncia (?:f[ií]sica|psicol[óo]gica|sexual))/gi;
      const nViol = (textoPuro.match(reViol) || []).length;
      const temaViolencia = nViol >= 3 || (nViol >= 1 && new RegExp(reViol.source, 'i').test(artigo.titulo || ''));
      if (temaViolencia && !(/Ligue 180/i.test(textoPuro) && /190/.test(textoPuro) && /Disque 100/i.test(textoPuro))) {
        const caixa = document.createElement('aside');
        caixa.className = 'aviso-legal caixa-violencia';
        caixa.setAttribute('data-caixa-violencia', '');
        caixa.setAttribute('aria-label', 'Onde buscar ajuda em situação de violência');
        caixa.style.marginTop = '2rem';
        caixa.innerHTML = '<p><strong>Precisa de ajuda agora?</strong></p><ul>' + [
          'Ligue 180: Central de Atendimento à Mulher (violência contra a mulher; ligação gratuita, 24h)',
          '190: emergência policial, se houver risco imediato',
          'Disque 100: violações de direitos humanos, inclusive contra crianças, adolescentes e pessoas idosas (ligação gratuita, 24h)',
          'CVV 188: apoio emocional (ligação gratuita, 24h)',
          'SAMU 192: emergência de saúde',
        ].map((i) => '<li>' + i + '</li>').join('') + '</ul>';
        conteudo.insertAdjacentElement('afterend', caixa);
      }
      // Aviso de protocolos locais (textos clínicos; mesma regra de backend/lib/avisoProtocolos.js; não entra no texto narrado)
      const profissional = ['Médicos & Enfermeiros', 'Residentes & Estudantes', 'Pós-Graduação & Concursos'].includes(artigo.categoria);
      const clinico = profissional || /Manejo Clínico/i.test(artigo.conteudo) || /\b\d+(?:[.,]\d+)?\s?(?:mg|mcg|µg|mEq\/L|mmol\/L)\b/i.test(artigo.conteudo);
      if (clinico && !/^Relatos/i.test(artigo.categoria || '') && !/^relato-/.test(slug) && !/protocolos hospitalares/i.test(artigo.conteudo)) {
        const aviso = document.createElement('aside');
        aviso.className = 'aviso-legal aviso-protocolos';
        aviso.setAttribute('data-aviso-protocolos', '');
        aviso.style.marginTop = '2rem';
        aviso.innerHTML = '<p>Orientação geral: respeitam-se sempre os protocolos hospitalares, do Pronto Atendimento (PA) e da rede de saúde locais.</p>';
        conteudo.insertAdjacentElement('afterend', aviso);
      }
      // <script> inserido via innerHTML não executa — sem recriá-los, a
      // ferramenta interativa embutida ficaria inerte neste caminho de fallback.
      conteudo.querySelectorAll('script').forEach((antigo) => {
        const novo = document.createElement('script');
        novo.textContent = antigo.textContent;
        antigo.replaceWith(novo);
      });

      endurecerLinksExternos();
      exibirRelacionados(relacionados);
    } catch (err) {
      if (err.status === 404) {
        mostrarErro(
          'Artigo não encontrado',
          'Este artigo pode ter sido removido ou o endereço está incorreto.'
        );
      } else if (err.status === 503) {
        mostrarErro(
          'Serviço indisponível',
          'Não conseguimos carregar o artigo agora. Tente novamente em alguns instantes.'
        );
      } else {
        mostrarErro(
          'Não foi possível carregar o artigo',
          'Verifique sua conexão e tente recarregar a página.'
        );
      }
      console.warn('[artigo]', err.message);
    }
  }

  carregar();
})();
